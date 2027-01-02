/* The IDE's files as they are saved in the browser, and as zip files. It has nothing about the page, so that pages
 * other than the IDE can use it. It uses labs.js and sync.js. */
"use strict";

const IDE_STORE = "pytrail-ide";    // the list of workspaces and the layout of the panes; see docs/internals.md
const IDE_FORMAT = 1;               // of what is saved
const MAX_UNZIPPED = 10000000;      // bytes in one file of a zip, more than all of a browser's storage for PyTrail
const MAX_SAVED = 2000000;          // characters in all workspaces, so there's room left for the levels' progress
const FIRST_SPACE = "My files";     // the workspace made on the first visit, which has an empty main.py

/* ---------- workspaces ---------- */

/** A random id, such as for a browser. It has nothing about the device. */
function randomId() {
  const bytes = new Uint8Array(6);
  (window.crypto || {}).getRandomValues ? crypto.getRandomValues(bytes) : bytes.forEach((_, i) => { bytes[i] = Math.random() * 256; });
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}

/** The list of workspaces and the layout, as they were last saved, or what they are before the first visit. */
const savedIndex = () => read(IDE_STORE) || { format: IDE_FORMAT, current: null, spaces: [], panes: {} };

// drafts has the text of files with unsaved changes, as a safety copy; only the IDE uses it
const emptySpace = () => ({ files: {}, drafts: {}, tabs: [], active: null, cursors: {}, history: [] });

/** Add a workspace to a list of them, and return its id. */
function addSpace(spaces, name) {
  let id = Date.now().toString(36);
  while (spaces.some(s => s.id === id)) id += "x";
  spaces.push({ id, name });
  return id;
}

const keyOf = id => `${IDE_STORE}:${id}`;
const savedSpace = id => Object.assign(emptySpace(), read(keyOf(id)));
const sizeOf = id => sizeOfKey(keyOf(id));

/** How many files in the IDE have changes that the student hasn't saved. */
const countDrafts = () => savedIndex().spaces.reduce((sum, { id }) => sum + Object.keys(savedSpace(id).drafts).length, 0);

/** How many characters are saved under a key, which is none if the browser's storage is turned off. */
function sizeOfKey(key) {
  try { return (localStorage.getItem(key) || "").length; } catch (e) { return 0; }
}

/** Save text in localStorage, or with null, remove it. */
function store(key, text) {
  if (text === null) localStorage.removeItem(key);
  else localStorage.setItem(key, text);
}

/**
 * Erase every workspace, and start over as on the first visit, or reset the layout, or both. If the IDE is open in
 * another tab, its storage event does the same there. So the new list of workspaces is saved first, and isn't just
 * removed, and a layout that was reset is null until the IDE saves one.
 */
function eraseIde({ files, layout }) {
  const index = read(IDE_STORE);
  if (!index) return;
  if (files) {
    index.spaces = [];
    index.current = addSpace(index.spaces, FIRST_SPACE);
  }
  if (layout) index.panes = null;
  localStorage.setItem(IDE_STORE, JSON.stringify(index));
  if (!files) return;
  for (const key of Object.keys(localStorage)) if (key.startsWith(`${IDE_STORE}:`) && key !== keyOf(index.current)) localStorage.removeItem(key);
}

/** Whether a workspace that doesn't say what it's for, such as from a zip file, has the name and a file of a lab. */
const isCopy = (lab, name, files) => name === lab.id && Object.keys(lab.files).some(file => file in files);

/* ---------- the Trash ---------- */

/* The Trash is saved like a workspace, but it isn't in the list of them, so it isn't in backups. A deleted file's name has
 * its workspace's folder first, as in a backup (Ex: Week 5/trip.py). A deleted workspace is one item, whose name is only the
 * folder (Ex: Week 5/), and instead of text it has the workspace's { name, lab, files }. The oldest items come first. If
 * there are none, nothing is saved. */
const TRASH = "trash";

/** What to save for the Trash, without the oldest files if it's larger than the room for it, or null if it's empty. */
function trashText(trash, room = Infinity) {
  let over = JSON.stringify(trash).length - room;
  for (const [name, text] of Object.entries(trash.files)) {
    if (over <= 0) break;
    over -= JSON.stringify({ [name]: text }).length;
    delete trash.files[name];
  }
  return Object.keys(trash.files).length ? JSON.stringify(trash) : null;
}

/** Make the Trash smaller, if necessary, to leave room for the workspaces. */
function trimTrash(room) {
  if (sizeOf(TRASH) > room) store(keyOf(TRASH), trashText(savedSpace(TRASH), room));
}

/** Add items to the Trash, replacing any with the same names. Returns false if they can't be saved. */
function addToTrash(items) {
  const trash = savedSpace(TRASH);
  for (const name in items) delete trash.files[name];   // so that the new ones are last
  Object.assign(trash.files, items);
  try { store(keyOf(TRASH), trashText(trash)); } catch (e) { return false; }
  return true;
}

/** What to write to restore a file to its workspace, which is made again if it's gone; and the file's name. */
function restoredFile(index, path, text) {
  const slash = path.indexOf("/"), folder = path.slice(0, slash).slice(0, 40), old = path.slice(slash + 1);
  const found = findFolder(index.spaces, folder), others = found ? savedSpace(found).files : {};
  const name = others[old] === text ? old
    : Sync.freeName(Object.keys(others), n => Sync.copyOfFile(old, n));
  const { writes } = mergeBackup(index, new Map([[folder, { [name]: text }]]));
  return { name, writes, id: findFolder(JSON.parse(writes.at(-1)[1]).spaces, folder) };
}

/** What to write to restore a workspace, as a new one; and its name. */
function restoredSpace(index, { name: old, lab, files }) {
  const spaces = [...index.spaces], name = Sync.freeName([TRASH, ...spaces.map(s => s.name)], n => Sync.copyOfSpace(old, n));
  const id = addSpace(spaces, name), text = JSON.stringify({ ...emptySpace(), files });
  if (lab && !spaces.some(s => s.lab === lab)) spaces.at(-1).lab = lab;
  if (index.spaces.reduce((sum, s) => sum + sizeOf(s.id), text.length) > MAX_SAVED) throw new Error("There isn't enough room.");
  return { name, id, writes: [[keyOf(id), text], [IDE_STORE, JSON.stringify({ ...index, spaces })]] };
}

/**
 * Move a file or a workspace out of the Trash. Returns the new list of workspaces, the id of the one that was restored or
 * has the file, and the restored name, which is different if the old one is taken. Throws an Error, and changes nothing,
 * if there isn't enough room.
 */
function restoreFromTrash(index, path) {
  const trash = savedSpace(TRASH), before = JSON.stringify(trash), item = trash.files[path];
  delete trash.files[path];
  store(keyOf(TRASH), trashText(trash));
  try {
    const { name, id, writes } = typeof item === "string" ? restoredFile(index, path, item) : restoredSpace(index, item);
    writeBackup(writes);
    return { spaces: read(IDE_STORE).spaces, id, name };
  } catch (e) {
    store(keyOf(TRASH), before);
    throw e;
  }
}

/* ---------- syncing with Google Drive ---------- */

/** The IDE's files in this browser, in the form that Sync.mergeSpaces() takes. */
function ideCopy() {
  const { spaces } = savedIndex();
  return { spaces: spaces.map(({ id, name, lab }) => ({ id, name, ...(lab && { lab }), files: savedSpace(id).files })), trash: savedSpace(TRASH).files };
}

/**
 * Merge another copy of the IDE's files into this browser's. The base is as in Sync.mergeSpaces(). If the IDE is open in
 * another tab, its storage event shows the changes. Returns the copies made of files that changed in both places, and the
 * new ids of workspaces, as Sync.mergeSpaces() does. Throws an Error, and changes nothing, if there isn't enough room.
 */
function mergeIde(theirs, base) {
  const index = savedIndex(), mine = ideCopy();
  const unsaved = Object.fromEntries(mine.spaces.map(({ id }) => [id, Object.keys(savedSpace(id).drafts)]));
  // The blank workspace made on the first visit isn't worth adding to an account that has others
  const isBlank = ({ id, name, files }) => name === FIRST_SPACE && !unsaved[id].length && !Object.values(files).some(text => text.trim());
  const spaces = base || !theirs.spaces.length ? mine.spaces : mine.spaces.filter(space => !isBlank(space));
  const merged = Sync.mergeSpaces(base, { ...mine, spaces }, theirs, { unsaved, labs: LABS });

  const oldIds = Object.fromEntries(Object.entries(merged.ids).map(([old, id]) => [id, old]));
  /** A workspace with other files, and what it has open. Its drafts stay, since files with unsaved text are always kept. */
  const withFiles = (old, files) => {
    const tabs = old.tabs.filter(name => name in files);
    return { ...old, files, tabs, active: old.active in files ? old.active : tabs[0] || null };
  };
  const writes = merged.spaces.map(({ id, files }) => [keyOf(id), JSON.stringify(withFiles(savedSpace(oldIds[id] || id), files))]);
  const room = MAX_SAVED - writes.reduce((sum, [, text]) => sum + text.length, 0);
  if (room < 0) throw new Error("There isn't enough room in this browser for your IDE files from both places. Delete some files, and try again.");
  writes.push([keyOf(TRASH), trashText(withFiles(savedSpace(TRASH), merged.trash), room)]);
  const current = merged.ids[index.current] || index.current, isThere = current === TRASH || merged.spaces.some(s => s.id === current);
  const list = merged.spaces.map(({ id, name, lab }) => ({ id, name, ...(lab && { lab }) }));
  if (list.length) writes.push([IDE_STORE, JSON.stringify({ ...index, spaces: list, current: isThere ? current : list[0].id })]);
  for (const { id } of mine.spaces) if (!list.some(s => s.id === id)) writes.push([keyOf(id), null]);
  writeBackup(writes.filter(([key, text]) => localStorage.getItem(key) !== text), "The browser's storage is full or turned off.");
  return { copies: merged.copies, ids: merged.ids };
}

/** The IDE's file in Drive, for Google.sync(), with a function that merges another copy into this browser's. */
const ideFiles = merge => ({
  name: "ide.json",
  format: IDE_FORMAT,
  body: () => ({ app: "pytrail", format: IDE_FORMAT, ...ideCopy() }),
  baseOf: data => Sync.baseOf(data),
  merge,
});

/* ---------- zip files ---------- */

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

function crc32(data) {
  let crc = 0xFFFFFFFF;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
}

/**
 * Make a zip file, without compression, from an object that maps paths to text. A path that ends with a slash is
 * an empty folder. Each file has a header and then its data, and the end of the zip lists them all:
 * https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT
 */
function makeZip(contents, now = new Date()) {
  const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
  const date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  const encoder = new TextEncoder(), parts = [], listing = [];
  let offset = 0, listed = 0;
  // Each field is [how many bytes, value], with the lowest byte first
  const pack = fields => Uint8Array.from(fields.flatMap(([size, value]) => Array.from({ length: size }, (_, i) => value >>> (8 * i) & 255)));
  for (const [name, text] of Object.entries(contents)) {
    const path = encoder.encode(name), data = encoder.encode(text);
    // The version needed, a flag for UTF-8 names, no compression, and what is the same in both headers
    const shared = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, crc32(data)], [4, data.length], [4, data.length], [2, path.length], [2, 0]];
    const header = pack([[4, 0x04034B50], ...shared]);
    const entry = pack([[4, 0x02014B50], [2, 20], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]);
    parts.push(header, path, data);
    listing.push(entry, path);
    offset += header.length + path.length + data.length;
    listed += entry.length + path.length;
  }
  const count = Object.keys(contents).length;
  return new Blob([...parts, ...listing, pack([[4, 0x06054B50], [2, 0], [2, 0], [2, count], [2, count], [4, listed], [4, offset], [2, 0]])]);
}

/**
 * Read a zip file, including one made by another program. Returns a Map from each path to its bytes, or to null if
 * it's too big to be one of PyTrail's files.
 */
async function readZip(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer()), view = new DataView(bytes.buffer), found = new Map();
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054B50) end--;   // a comment may follow it
  if (end < 0) throw new Error("not a zip file");
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left--) {
    if (view.getUint32(at, true) !== 0x02014B50) throw new Error("a damaged zip file");
    const [crc, packed, size] = [16, 20, 24].map(i => view.getUint32(at + i, true));
    const [method, nameSize, extraSize, noteSize] = [10, 28, 30, 32].map(i => view.getUint16(at + i, true));
    const start = view.getUint32(at + 42, true);
    const path = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameSize)).replace(/\\/g, "/");
    at += 46 + nameSize + extraSize + noteSize;
    if (size > MAX_UNZIPPED) {
      found.set(path, null);
      continue;
    }
    const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
    let data = bytes.subarray(from, from + packed);
    if (method === 8) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    if (crc32(data) !== crc) throw new Error("damaged, encrypted, or another kind of compression");
    found.set(path, data);
  }
  return found;
}

/* ---------- moving every workspace to another browser ---------- */

const BACKUP = "pytrail-backup";       // the name of the zip, which has a folder for each workspace
const PROGRESS_FILE = "pytrail.json";  // and the levels' progress

/** A workspace's name, changed if necessary to one that a file or folder can have on any computer. */
const safeName = name => name.replace(/[\\/:*?"<>|]|\.+$/g, "-");

/** The workspaces' folders in the zip: a Map from each name to the workspace's id. */
function backupFolders(spaces) {
  const folders = new Map(), used = new Set([PROGRESS_FILE]);
  for (const { id, name } of spaces) {
    let folder = safeName(name);
    for (let n = 2; used.has(folder.toLowerCase()); n++) folder = `${safeName(name)} (${n})`;   // Ex: a/b and a-b
    used.add(folder.toLowerCase());
    folders.set(folder, id);
  }
  return folders;
}

/** The id of the workspace with a folder's name, if there is one. */
function findFolder(spaces, folder) {
  const match = [...backupFolders(spaces)].find(([other]) => other.toLowerCase() === safeName(folder).toLowerCase());
  return match && match[1];
}

/** The IDE's part of what goes in the zip, for makeZip(). */
function backupContents(spaces) {
  const contents = {};
  for (const [folder, id] of backupFolders(spaces)) {
    const saved = Object.entries(savedSpace(id).files);
    if (!saved.length) contents[`${folder}/`] = "";
    for (const [name, text] of saved) contents[`${folder}/${name}`] = text;
  }
  return contents;
}

/** The levels' progress from the text of a file, or null if it's something else. */
function asProgress(text) {
  try {
    const data = JSON.parse(text);
    return data && data.app === "pytrail" && data.levels && typeof data.levels === "object" ? data : null;
  } catch (e) { return null; }
}

/**
 * Read a zip that came from PyTrail: a backup, or any other zip of text files. Returns the files added, as a
 * Map from each folder's name to an object with the text of its files, how many there are (count), the paths skipped
 * because they aren't text, and the levels' progress, or null. Throws an Error for the student if there is nothing.
 */
async function readBackup(file) {
  let entries;
  try {
    entries = [...await readZip(file)].filter(([path]) => !/(^|\/)(__MACOSX\/|\._|\.DS_Store$)/.test(path));   // added by a Mac
  } catch (e) {
    throw new Error("That file couldn't be read. Choose a file that you downloaded from PyTrail.");
  }
  // The zip may have been unzipped, and then zipped again with the folder that it was in
  if (new Set(entries.map(([path]) => path.split("/")[0])).size === 1) {
    const inside = entries.map(([path, data]) => [path.replace(/^[^/]*\//, ""), data]).filter(([path]) => path);
    const hasProgress = inside.some(([path, data]) => path === PROGRESS_FILE && data && asProgress(new TextDecoder().decode(data)));
    const isNamed = /^pytrail-(backup|ide)/.test(entries[0][0]) && inside.every(([path]) => path.includes("/"));   // only workspaces
    if (hasProgress || isNamed) entries = inside;
  }

  const added = new Map(), skipped = [];   // added has the new files for each folder
  let count = 0, progress = null;
  const addTo = folder => added.get(folder) || added.set(folder, {}).get(folder);
  // Files that aren't in a folder go in a workspace with the zip's name
  const zipName = file.name.replace(/( ?\(\d+\))?\.zip$/i, "");
  for (const [path, data] of entries) {
    const slash = path.indexOf("/"), folder = slash < 0 ? zipName : path.slice(0, slash), name = path.slice(slash + 1);
    if (!name) addTo(folder);
    if (!name || name.endsWith("/")) continue;
    try {
      if (!data || (data.length > MAX_SAVED && path !== PROGRESS_FILE)) throw new Error("too big");
      const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data);
      if (path === PROGRESS_FILE && (progress = asProgress(text))) continue;
      addTo(folder)[name] = text;
      count++;
    } catch (e) { skipped.push(path); }
  }
  if (!added.size && !progress) throw new Error(skipped.length ? "That zip file has no text files." : "That zip file is empty.");
  return { added, count, skipped, progress };
}

/**
 * Work out what the workspaces would be with more files, without changing anything: what to write in localStorage, and
 * the files that would be replaced by different ones (not counting empty files), along with any unsaved text in them. The
 * files added are in a Map from each folder's name to an object, as from readBackup(). Throws an Error if there isn't
 * enough room.
 */
function mergeBackup(index, added) {
  const spaces = [...index.spaces], merged = new Map(), replaced = [];
  for (const [folder, texts] of added) {
    const wanted = (folder.trim() || FIRST_SPACE).slice(0, 40);
    const match = findFolder(spaces, wanted), id = match || addSpace(spaces, wanted);
    const old = merged.get(id) || savedSpace(id), { name } = spaces.find(s => s.id === id);
    const lab = !match && LABS.find(l => isCopy(l, name, texts) && !spaces.some(s => s.lab === l.id));
    if (lab) spaces.find(s => s.id === id).lab = lab.id;
    const drafts = { ...old.drafts };
    for (const file in texts) {
      if (old.files[file] === texts[file]) continue;
      if (((old.files[file] || "") + (drafts[file] || "")).trim()) replaced.push(`${name}/${file}`);
      delete drafts[file];   // or else the IDE would show the old text, and save it over the new file
    }
    merged.set(id, { ...old, files: { ...old.files, ...texts }, drafts });
  }
  const writes = [...merged].map(([id, saved]) => [keyOf(id), JSON.stringify(saved)]);
  let size = writes.reduce((sum, [, text]) => sum + text.length, 0);
  for (const { id } of spaces) if (!merged.has(id)) size += sizeOf(id);
  if (size > MAX_SAVED) throw new Error("Nothing was uploaded, because there isn't enough room for all of the files.");
  if (size + sizeOf(TRASH) > MAX_SAVED) writes.unshift([keyOf(TRASH), trashText(savedSpace(TRASH), MAX_SAVED - size)]);
  writes.push([IDE_STORE, JSON.stringify({ ...index, spaces })]);
  return { writes, replaced };
}

/** Write what mergeBackup() returned. If there isn't enough room, puts back what was there, and throws an Error. */
function writeBackup(writes, message = "Nothing was uploaded, because the browser's storage is full or turned off.") {
  const before = [];
  try {
    for (const [key, text] of writes) {
      before.push([key, localStorage.getItem(key)]);
      store(key, text);
    }
  } catch (e) {
    for (const [key, text] of before.reverse()) try { store(key, text); } catch (e2) { /* the storage is turned off */ }
    throw new Error(message);
  }
}
