/* The IDE's files as they are saved in the browser, and as zip files. It has nothing about the page, so that pages
 * other than the IDE can use it. Load it after labs.js. */
"use strict";

const IDE_STORE = "pytrail-ide";    // the list of workspaces and the layout of the panes; see docs/internals.md
const IDE_FORMAT = 1;               // of what is saved
const MAX_SAVED = 2000000;          // characters in all workspaces, so there's room left for the levels' progress
const FIRST_SPACE = "My files";     // the workspace made on the first visit, which has an empty main.py

/* ---------- workspaces ---------- */

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}

const emptySpace = () => ({ files: {}, tabs: [], active: null, cursors: {}, history: [] });

/** Add a workspace to a list of them, and return its id. */
function addSpace(spaces, name) {
  let id = Date.now().toString(36);
  while (spaces.some(s => s.id === id)) id += "x";
  spaces.push({ id, name });
  return id;
}

const keyOf = id => `${IDE_STORE}:${id}`;
const savedSpace = id => Object.assign(emptySpace(), read(keyOf(id)));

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
 * it's too big to be one of the IDE's files.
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
    if (size > MAX_SAVED) {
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

const BACKUP = "pytrail-ide";   // the name of the zip, which has a folder for each workspace

/** A workspace's name, changed if necessary to one that a file or folder can have on any computer. */
const safeName = name => name.replace(/[\\/:*?"<>|]|\.+$/g, "-");

/** The workspaces' folders in the zip: a Map from each name to the workspace's id. */
function backupFolders(spaces) {
  const folders = new Map(), used = new Set();
  for (const { id, name } of spaces) {
    let folder = safeName(name);
    for (let n = 2; used.has(folder.toLowerCase()); n++) folder = `${safeName(name)} (${n})`;   // Ex: a/b and a-b
    used.add(folder.toLowerCase());
    folders.set(folder, id);
  }
  return folders;
}

/** What goes in the zip, for makeZip(). Like mergeBackup(), it can be given another way to get a workspace by its id. */
function backupContents(spaces, getSpace = savedSpace) {
  const contents = {};
  for (const [folder, id] of backupFolders(spaces)) {
    const saved = Object.entries(getSpace(id).files);
    if (!saved.length) contents[`${folder}/`] = "";
    for (const [name, text] of saved) contents[`${folder}/${name}`] = text;
  }
  return contents;
}

/**
 * Read the files in a zip that came from the IDE. Returns the files added, as a Map from each folder's name to an
 * object with the text of its files, how many there are (count), and the paths skipped because they aren't text.
 * Throws an Error with a message for the student if there are none.
 */
async function readBackup(file) {
  let entries;
  try {
    entries = [...await readZip(file)].filter(([path]) => !/(^|\/)(__MACOSX\/|\._|\.DS_Store$)/.test(path));   // added by a Mac
  } catch (e) {
    throw new Error("That file couldn't be read. Choose a zip file that you downloaded from the IDE.");
  }
  // The zip may have been unzipped, and then zipped again with the folder that it was in
  const inside = entries.map(([path, data]) => [path.replace(/^[^/]*\//, ""), data]).filter(([path]) => path);
  if (entries.every(([path]) => path.startsWith(BACKUP) && path.includes("/")) && inside.every(([path]) => path.includes("/"))) entries = inside;

  const added = new Map(), skipped = [];   // added has the new files for each folder
  let count = 0;
  const addTo = folder => added.get(folder) || added.set(folder, {}).get(folder);
  // Files that aren't in a folder came from downloading one workspace, which the zip is named for
  const zipName = file.name.replace(/( ?\(\d+\))?\.zip$/i, "");
  for (const [path, data] of entries) {
    const slash = path.indexOf("/"), folder = slash < 0 ? zipName : path.slice(0, slash), name = path.slice(slash + 1);
    if (!name) addTo(folder);
    if (!name || name.endsWith("/")) continue;
    try {
      if (!data) throw new Error("too big");
      const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data);
      addTo(folder)[name] = text;
      count++;
    } catch (e) { skipped.push(path); }
  }
  if (!added.size) throw new Error(skipped.length ? "That zip file has no text files." : "That zip file is empty.");
  return { added, count, skipped };
}

/**
 * Work out what the workspaces would be with more files, without changing anything: the list of spaces, the merged
 * ones by id, what to write in localStorage, and the files that would be replaced by different ones. The files added
 * are in a Map from each folder's name to an object, as from readBackup(). Throws an Error if there isn't enough room.
 */
function mergeBackup(index, added, getSpace = savedSpace) {
  const spaces = [...index.spaces], merged = new Map([[index.current, getSpace(index.current)]]), replaced = [];
  for (const [folder, texts] of added) {
    const wanted = (folder.trim() || FIRST_SPACE).slice(0, 40);
    const match = [...backupFolders(spaces)].find(([other]) => other.toLowerCase() === safeName(wanted).toLowerCase());
    const id = match ? match[1] : addSpace(spaces, wanted);
    const old = merged.get(id) || getSpace(id), { name } = spaces.find(s => s.id === id);
    const lab = !match && LABS.find(l => isCopy(l, name, texts) && !spaces.some(s => s.lab === l.id));
    if (lab) spaces.find(s => s.id === id).lab = lab.id;
    for (const file in texts) if (file in old.files && old.files[file] !== texts[file]) replaced.push(`${name}/${file}`);
    merged.set(id, { ...old, files: { ...old.files, ...texts } });
  }
  const writes = [...merged].map(([id, saved]) => [keyOf(id), JSON.stringify(saved)]);
  let size = writes.reduce((sum, [, text]) => sum + text.length, 0);
  for (const { id } of spaces) if (!merged.has(id)) size += (localStorage.getItem(keyOf(id)) || "").length;
  if (size > MAX_SAVED) throw new Error("Nothing was uploaded, because there isn't enough room for all of the files.");
  writes.push([IDE_STORE, JSON.stringify({ ...index, spaces })]);
  return { spaces, merged, writes, replaced };
}
