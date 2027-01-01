/* The IDE: files saved in the browser, an editor with tabs, and a shell. Programs run through session.js. */
"use strict";

const STORE = "pytrail-ide";    // the list of workspaces and the layout of the panes; see docs/internals.md
const FORMAT = 1;               // of what is saved
const MAX_SAVED = 2000000;      // characters in all workspaces, so there's room left for the levels' progress
const SAVE_MS = 500;            // how long after the last change to save
const MAX_WAIT_MS = 5000;       // how long to wait at most, while changes keep coming
const DRAW_MS = 50;             // how often new output is drawn
const BUSY_MS = 100;            // how long code runs before the page shows it, so that quick code doesn't flicker
const SWAP_MS = 300;            // how long a button ignores clicks after its label changes
const MAX_LINES = 2000;         // lines kept in the shell
const MAX_WIDTH = 5000;         // characters shown of one line of output
const MAX_HISTORY = 50;         // shell commands kept
const BIG_FILE = 50000;         // characters in a file before the editor draws only the lines on the screen
const MAX_OPEN = 1000000;       // bytes in a file opened from the computer
// Modules that a student's file is most likely to hide by having the same name
const MODULES = ["collections", "copy", "csv", "datetime", "json", "math", "operator", "pytest", "random", "re", "statistics", "string", "sys", "time", "typing"];

/* ---------- saved files ---------- */

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}

const FIRST_SPACE = "My files";   // the workspace made on the first visit, which has an empty main.py
const emptySpace = () => ({ files: {}, tabs: [], active: null, cursors: {}, history: [] });

/** Add a workspace to a list of them, and return its id. */
function addSpace(spaces, name) {
  let id = Date.now().toString(36);
  while (spaces.some(s => s.id === id)) id += "x";
  spaces.push({ id, name });
  return id;
}

const index = read(STORE) || { format: FORMAT, current: null, spaces: [], panes: {} };
if (!index.spaces.some(s => s.id === index.current)) index.current = index.spaces.length ? index.spaces[0].id : addSpace(index.spaces, FIRST_SPACE);
const keyOf = id => `${STORE}:${id}`;
const spaceKey = () => keyOf(index.current);
const files = {};              // the current workspace's; always this object, since the session reads and writes it
const space = { files };

/** Put the saved form of a workspace into space and files. */
function fillSpace(saved) {
  for (const name of Object.keys(files)) delete files[name];
  Object.assign(files, saved.files);
  Object.assign(space, saved, { files });
}

const spaceName = () => (index.spaces.find(s => s.id === index.current) || { name: "" }).name;

/** Load the current workspace. A new one has no files, except for the first. */
function loadSpace() {
  const first = { files: { "main.py": "" }, tabs: ["main.py"], active: "main.py" };
  fillSpace(Object.assign(emptySpace(), read(spaceKey()) || (spaceName() === FIRST_SPACE ? first : {})));
}
loadSpace();

let unsaved = false, saveTimer = null, waitingSince = 0;

function showStatus(text, bad = false) {
  const status = $("#save-status");
  if (status.textContent !== text) status.textContent = text;
  status.classList.toggle("bad", bad);
}

/** Save soon: after a pause in the changes, or if there isn't one, every few seconds. */
function changed() {
  if (!unsaved) waitingSince = Date.now();
  unsaved = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, Math.max(0, Math.min(SAVE_MS, waitingSince + MAX_WAIT_MS - Date.now())));
}

/** Save now, if anything has changed. Returns false if it couldn't be saved. */
function save() {
  clearTimeout(saveTimer);
  if (!unsaved) return true;
  waitingSince = Date.now();   // if this fails, don't try again at every key
  keepCursor();
  const text = JSON.stringify(space);
  try {
    let size = text.length;
    for (const { id } of index.spaces) if (id !== index.current) size += (localStorage.getItem(keyOf(id)) || "").length;
    if (size > MAX_SAVED) {
      showStatus("Not saved: your files are too big. Delete some to make room.", true);
      return false;
    }
    localStorage.setItem(spaceKey(), text);
    localStorage.setItem(STORE, JSON.stringify(index));
    unsaved = false;
    showStatus("Saved");
    return true;
  } catch (e) {
    showStatus("Not saved: the browser's storage is full or turned off.", true);
    return false;
  }
}

addEventListener("beforeunload", e => { if (!save()) e.preventDefault(); });   // the browser asks before leaving
addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); });

// Another browser tab saved something, so show its version instead of overwriting it later. Each tab keeps its
// own current workspace and its own open files.
addEventListener("storage", e => {
  if (!e.newValue) return;
  const theirs = read(e.key);
  if (e.key === STORE && theirs) {
    index.spaces = theirs.spaces;
    if (index.spaces.some(s => s.id === index.current)) drawFiles();
    else {   // it was deleted
      unsaved = false;
      switchTo(index.spaces[0].id, false);
    }
  }
  if (e.key !== spaceKey() || !theirs) return;
  clearTimeout(saveTimer);
  unsaved = false;
  const { tabs, active, cursors } = space;
  fillSpace(Object.assign(emptySpace(), theirs, { tabs, active, cursors }));
  for (const name of Object.keys(docs)) {
    if (!(name in files)) delete docs[name];
    else syncDoc(name);
  }
  space.tabs = space.tabs.filter(name => name in files);
  openFile(space.active in files ? space.active : space.tabs[0] || null, false);
  clearTimeout(saveTimer);   // showing their version isn't a change
  unsaved = false;
});

/* ---------- the editor and its tabs ---------- */

const docs = {};   // a CodeMirror document for each file that has been opened, which keeps its undo history
const isPython = name => name.endsWith(".py");
const EXAMPLES = /^(?:test_(.+)|(.+)_test)\.txt$/;   // the name of a file of examples, which has the name of the program
const modeOf = name => (isPython(name) ? "python" : EXAMPLES.test(name) ? "examples" : "text/plain");

// Colors for a file of examples, by the same rules as parseExamples() in session.js: titles, and what the user types
CodeMirror.defineMode("examples", () => ({
  startState: () => ({ isTyped: false }),
  copyState: state => ({ ...state }),
  token(stream, state) {
    const line = stream.string;
    if (state.isTyped) {
      const end = line.trimEnd().length - 2;
      if (stream.pos < end) {
        stream.pos = end;
        return "typed";
      }
      state.isTyped = false;
      stream.skipToEnd();
      return "mark";
    }
    if (stream.sol() && stream.match(/^# +\S.*$/)) return "title";
    const at = line.search(/\[\[.*\]\]\s*$/);
    if (stream.pos === at) {
      state.isTyped = true;
      stream.pos += 2;
      return "mark";
    }
    if (stream.pos < at) stream.pos = at;
    else stream.skipToEnd();
    return null;
  },
}));

const editor = makeEditor($("#code"), "", {
  onChange: text => {
    if (space.active === null || files[space.active] === text) return;
    files[space.active] = text;
    showStatus("");
    changed();
  },
});
editor.addKeyMap({ "Ctrl-/": cm => cm.toggleComment({ indent: true }), "Cmd-/": cm => cm.toggleComment({ indent: true }) });
editor.on("cursorActivity", () => changed());

/** Remember the place in the current file. */
function keepCursor() {
  if (space.active === null || editor.getDoc() !== docs[space.active]) return;
  const { line, ch } = editor.getCursor();
  space.cursors[space.active] = { line, ch, top: Math.round(editor.getScrollInfo().top) };
}

/** Show the text that a program or another tab gave a file, if it has been opened. */
function syncDoc(name) {
  const doc = docs[name];
  if (!doc || doc.getValue() === files[name]) return;
  const cursor = doc.getCursor();
  doc.setValue(files[name]);
  doc.setCursor(cursor);
}

/** Show a file, opening a tab for it if needed; null shows none. */
function openFile(name, focus = true) {
  keepCursor();
  editor.clearError();
  space.active = name;
  $("#code").hidden = name === null;
  $("#no-file").hidden = name !== null;
  $("#no-file").textContent = Object.keys(files).length ? "Open a file from the list, or make a new one." : "This workspace is empty. Use New or Open in the Files pane to add files.";
  if (name !== null) {
    if (!space.tabs.includes(name)) space.tabs.push(name);
    const fresh = !docs[name];
    if (fresh) docs[name] = CodeMirror.Doc(files[name], modeOf(name));
    if (editor.getDoc() !== docs[name]) editor.swapDoc(docs[name]);
    editor.setOption("viewportMargin", files[name].length > BIG_FILE ? 10 : Infinity);
    const place = space.cursors[name];
    if (fresh && place) {
      editor.setCursor(place.line, place.ch, { scroll: false });
      editor.scrollTo(0, place.top);
    }
    editor.refresh();
    if (focus) editor.focus();
  }
  if (focus) showPane(null);
  drawFiles();
  changed();
}

function closeTab(name) {
  const at = space.tabs.indexOf(name);
  space.tabs.splice(at, 1);
  if (name === space.active) openFile(space.tabs[Math.min(at, space.tabs.length - 1)] ?? null);
  else drawFiles();
  changed();
}

/** Go to a line of a file, from a link in a traceback. */
function goTo(name, line) {
  if (!(name in files)) return;
  setHidden("editor", false);
  openFile(name);
  editor.setCursor(line - 1, 0);
  editor.scrollIntoView(null, 80);
  editor.markError(line);
}

/** Draw the list of files and the tabs. */
function drawFiles() {
  const names = Object.keys(files).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  $("#file-list").innerHTML = names.map(name => `<li class="${name === space.active ? "current" : ""}">
    <button class="file-name" type="button" data-open="${esc(name)}" title="${esc(name)}">${esc(name)}</button>
    <button class="file-more" type="button" data-more="${esc(name)}" aria-haspopup="menu" aria-label="More for ${esc(name)}">⋮</button></li>`).join("");
  $("#tabs").innerHTML = space.tabs.map(name => `<div class="tab${name === space.active ? " current" : ""}" data-tab="${esc(name)}">
    <button class="tab-name" type="button" data-open="${esc(name)}"${name === space.active ? ' aria-current="true"' : ""}>${esc(name)}</button>
    <button class="tab-close" type="button" data-close="${esc(name)}" aria-label="Close ${esc(name)}" title="Close">×</button></div>`).join("");
  const current = $("#tabs .current");
  if (current) current.scrollIntoView({ block: "nearest", inline: "nearest" });
  drawButtons();
  const lab = currentLab();
  $("#lab-link").hidden = !lab;
  if (lab) $("#lab-link").href = `./#/lab/${lab.id}`;
  $("#space-name").textContent = spaceName();
  $("#space-button").title = `Workspace: ${spaceName()}`;   // the whole name, in case it's cut off
  document.title = `${spaceName()} - PyTrail IDE`;
}

/** Move a tab to another place in the row. */
function moveTab(name, to) {
  const from = space.tabs.indexOf(name);
  if (from < 0 || to < 0 || to >= space.tabs.length || to === from) return;
  space.tabs.splice(to, 0, ...space.tabs.splice(from, 1));
  drawFiles();
  changed();
}

// Dragging a tab moves it past each neighbor once the pointer is over the neighbor's far half, so tabs of
// different widths don't flicker back and forth. With touch, dragging scrolls the row of tabs instead.
const tabRow = $("#tabs");
let dragged = null;   // { name, x, moving }: the tab under the pointer, and where it was pressed

tabRow.addEventListener("pointerdown", e => {
  const name = e.target.closest(".tab-name");
  if (name && e.button === 0 && e.pointerType !== "touch") dragged = { name: name.dataset.open, x: e.clientX, moving: false };
});
tabRow.addEventListener("pointermove", e => {
  if (!dragged) return;
  if (!dragged.moving) {
    if (Math.abs(e.clientX - dragged.x) < 6) return;   // still a click
    dragged.moving = true;
    tabRow.setPointerCapture(e.pointerId);             // which also keeps the end of the drag from being a click
    tabRow.classList.add("moving");
  }
  const at = space.tabs.indexOf(dragged.name);
  const middles = [...tabRow.children].map(tab => { const { left, width } = tab.getBoundingClientRect(); return left + width / 2; });
  let to = at;
  while (to + 1 < middles.length && e.clientX > middles[to + 1]) to++;
  while (to > 0 && e.clientX < middles[to - 1]) to--;
  moveTab(dragged.name, to);
  const tab = tabRow.children[space.tabs.indexOf(dragged.name)];
  if (tab) tab.classList.add("moving");
});
for (const type of ["pointerup", "pointercancel"]) {
  addEventListener(type, () => {
    if (dragged && dragged.moving) {
      tabRow.classList.remove("moving");
      drawFiles();
    }
    dragged = null;
  });
}
tabRow.addEventListener("keydown", e => {
  const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
  const name = e.target.dataset.open;
  if (!step || !e.shiftKey || !name) return;
  e.preventDefault();
  moveTab(name, space.tabs.indexOf(name) + step);
  $(`[data-open="${CSS.escape(name)}"]`, tabRow).focus();
});

/* ---------- making, renaming, and deleting files ---------- */

const dialog = $("#dialog");
closeFromBackdrop(dialog);

/**
 * Ask for a name, or just for confirmation if there's no label. Resolves to the name (or true), or to null if
 * canceled. check(text) returns { error } to refuse a name, or { note } to say something about it. With stem,
 * a file name's extension isn't selected, so that typing replaces only the part before it. With only, there's
 * no Cancel button.
 */
function ask({ title, text = "", label = "", value = "", stem = false, button, danger = false, only = false, check = () => ({}) }) {
  dialog.innerHTML = `<form method="dialog" class="dialog-body">
    <h2>${esc(title)}</h2>
    ${text ? `<p>${inline(text)}</p>` : ""}
    ${label ? `<div class="field"><label for="ask-name">${esc(label)}</label>
      <input id="ask-name" type="text" value="${esc(value)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="ask-note">
      <span class="help" id="ask-note" role="status"></span></div>` : ""}
    <div class="row"><button class="btn ${danger ? "danger" : "primary"}" id="ask-yes" value="yes">${esc(button)}</button>
      <button class="btn" id="ask-no" type="button"${only ? " hidden" : ""}>Cancel</button></div>
  </form>`;
  const input = $("#ask-name", dialog), yes = $("#ask-yes", dialog);
  const look = () => {
    const { error, note } = check(input.value);
    $("#ask-note", dialog).textContent = error || note || "";
    yes.disabled = error !== undefined;
  };
  $("#ask-no", dialog).addEventListener("click", () => dialog.close());
  dialog.returnValue = "";
  dialog.showModal();
  if (input) {
    input.addEventListener("input", look);
    look();
    input.focus();
    input.setSelectionRange(0, stem && value.lastIndexOf(".") > 0 ? value.lastIndexOf(".") : value.length);
  }
  return new Promise(resolve => dialog.addEventListener("close", () => {
    resolve(dialog.returnValue === "yes" ? (input ? input.value : true) : null);
  }, { once: true }));
}

/** Close the dialog if it is open, and wait until that is over, since ask() would take its close event as an answer. */
async function closeDialog() {
  if (!dialog.open) return;
  await new Promise(resolve => {
    dialog.addEventListener("close", resolve, { once: true });
    dialog.close();
  });
}

/** A file name as typed, with .py added if it has no extension. */
const fullName = typed => (typed.trim() && !typed.includes(".") ? typed.trim() + ".py" : typed.trim());

/** What is wrong with a new file name, if anything. */
function checkName(typed, old = null) {
  const name = fullName(typed);
  if (!name) return { error: "" };
  if (!/^\w[\w.-]*$/.test(name) || /[^\x20-\x7e]/.test(name) || name.endsWith(".")) return { error: "Use only letters, digits, underscores, hyphens, and periods." };
  if (name.length > 60) return { error: "That name is too long." };
  if (name !== old && Object.keys(files).some(other => other !== old && other.toLowerCase() === name.toLowerCase())) return { error: `There is already a file named ${name}.` };
  if (isPython(name) && MODULES.includes(name.slice(0, -3))) return { note: `With this name, your programs can't import Python's own ${name.slice(0, -3)} module.` };
  return name === typed.trim() ? {} : { note: `The file will be named ${name}.` };
}

async function newFile() {
  const typed = await ask({ title: "New file", label: "Name (Ex: hello.py)", button: "Create", check: checkName });
  if (typed === null) return;
  const name = fullName(typed);
  files[name] = "";
  setHidden("editor", false);
  openFile(name);
  save();
}

async function renameFile(old) {
  const typed = await ask({ title: "Rename file", label: "New name", value: old, stem: true, button: "Rename", check: text => checkName(text, old) });
  const name = typed === null ? old : fullName(typed);
  if (name === old || !(old in files)) return;
  keepCursor();
  files[name] = files[old];
  space.cursors[name] = space.cursors[old];
  if (docs[old]) {
    docs[name] = docs[old];
    if (modeOf(name) !== modeOf(old)) delete docs[name];   // reopened below, with the right colors
  }
  for (const part of [files, space.cursors, docs]) delete part[old];
  space.tabs = space.tabs.map(tab => (tab === old ? name : tab));
  if (space.active === old) openFile(name);
  else drawFiles();
  changed();
  save();
}

async function deleteFile(name) {
  if (!await ask({ title: "Delete file", text: `Delete \`${name}\`? This can't be undone.`, button: "Delete", danger: true })) return;
  for (const part of [files, space.cursors, docs]) delete part[name];
  if (space.tabs.includes(name)) closeTab(name);
  drawFiles();
  changed();
  save();
}

$("#new-button").addEventListener("click", newFile);

/* ---------- opening and downloading files ---------- */

/** Add files from the computer to the workspace, asking before replacing any. */
async function openFromComputer(list) {
  const opened = {}, refused = [];
  for (const file of list) {
    // A name with spaces or accents changes to one that could be typed, and imported
    const fixed = file.name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.-]/g, "_").replace(/^[.-]+/, "");
    let name = fixed;
    for (let n = 2; name in opened; n++) name = fixed.replace(/(\.[^.]*)?$/, `_${n}$1`);   // Ex: a b.txt and a_b.txt
    let text = null;
    try { if (file.size <= MAX_OPEN) text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()); } catch (e) { /* a folder, or not text */ }
    if (!name || text === null || text.includes("\0")) refused.push(file.name);
    else opened[name] = text.replace(/\r\n?/g, "\n");
  }
  if (refused.length) {
    await ask({ title: "Some files can't be opened", text: `The IDE opens only text files, up to 1 MB: ${refused.map(name => `\`${name}\``).join(", ")}`, button: "OK", only: true });
  }
  const clash = Object.keys(opened).filter(name => name in files);
  if (clash.length && !await ask({
    title: clash.length > 1 ? "Replace files" : "Replace file",
    text: `This workspace already has ${clash.map(name => `\`${name}\``).join(", ")}. Replace ${clash.length > 1 ? "them" : "it"}? This can't be undone.`,
    button: "Replace",
    danger: true,
  })) return;
  const names = Object.keys(opened);
  if (!names.length) return;
  Object.assign(files, opened);
  names.forEach(syncDoc);
  for (const name of names) if (!space.tabs.includes(name)) space.tabs.push(name);
  setHidden("editor", false);
  openFile(names[0]);
  save();
}

$("#open-button").addEventListener("click", () => $("#open-input").click());
$("#open-input").addEventListener("change", e => {
  const list = [...e.target.files];
  e.target.value = "";   // so opening the same file again still counts as a change
  openFromComputer(list);
});

// Dropping works anywhere on the page. These come first, or CodeMirror would insert a file's text in the editor.
const hasFiles = e => e.dataTransfer && e.dataTransfer.types.includes("Files");
document.addEventListener("dragover", e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  e.stopPropagation();
  $("#drop-here").hidden = dialog.open;
}, { capture: true });
document.addEventListener("dragleave", e => { if (!e.relatedTarget) $("#drop-here").hidden = true; });
document.addEventListener("drop", e => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  e.stopPropagation();
  $("#drop-here").hidden = true;
  if (!dialog.open) openFromComputer([...e.dataTransfer.files]);
}, { capture: true });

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

const BYTES = "application/octet-stream";   // so that the browser keeps the file's own extension
const downloadFile = name => download(name, files[name], BYTES);
/** A workspace's name, changed if necessary to one that a file or folder can have on any computer. */
const safeName = name => name.replace(/[\\/:*?"<>|]|\.+$/g, "-");
const downloadAll = () => download(`${safeName(spaceName())}.zip`, makeZip(Object.fromEntries(Object.entries(files).map(([name, text]) => [name.replace(/[/\\]/g, "_"), text]))), "application/zip");

/* ---------- moving every workspace to another browser ---------- */

const MAX_LISTED = 10;          // files named when asking whether to replace them
const BACKUP = "pytrail-ide";   // the name of the zip, which has a folder for each workspace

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

/** The saved form of any workspace. The current one may have changes that aren't saved yet. */
const savedSpace = id => (id === index.current ? space : Object.assign(emptySpace(), read(keyOf(id))));

function downloadBackup() {
  const contents = {};
  for (const [folder, id] of backupFolders(index.spaces)) {
    const saved = Object.entries(savedSpace(id).files);
    if (!saved.length) contents[`${folder}/`] = "";
    for (const [name, text] of saved) contents[`${folder}/${name}`] = text;
  }
  download(`${BACKUP}.zip`, makeZip(contents), "application/zip");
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

/**
 * Work out what the workspaces would be with more files, without changing anything: the list of spaces, the merged
 * ones by id, what to write in localStorage, and the files that would be replaced by different ones.
 */
function mergeBackup(added) {
  keepCursor();
  const spaces = [...index.spaces], merged = new Map([[index.current, space]]), replaced = [];
  for (const [folder, texts] of added) {
    const wanted = (folder.trim() || FIRST_SPACE).slice(0, 40);
    const match = [...backupFolders(spaces)].find(([other]) => other.toLowerCase() === safeName(wanted).toLowerCase());
    const id = match ? match[1] : addSpace(spaces, wanted);
    const old = merged.get(id) || savedSpace(id), { name } = spaces.find(s => s.id === id);
    const lab = !match && LABS.find(l => isCopy(l, name, texts) && !spaces.some(s => s.lab === l.id));
    if (lab) spaces.find(s => s.id === id).lab = lab.id;
    for (const file in texts) if (file in old.files && old.files[file] !== texts[file]) replaced.push(`${name}/${file}`);
    merged.set(id, { ...old, files: { ...old.files, ...texts } });
  }
  const writes = [...merged].map(([id, saved]) => [keyOf(id), JSON.stringify(saved)]);
  let size = writes.reduce((sum, [, text]) => sum + text.length, 0);
  for (const { id } of spaces) if (!merged.has(id)) size += (localStorage.getItem(keyOf(id)) || "").length;
  if (size > MAX_SAVED) throw new Error("Nothing was uploaded, because there isn't enough room for all of the files.");
  writes.push([STORE, JSON.stringify({ ...index, spaces })]);
  return { spaces, merged, writes, replaced };
}

/**
 * Add the files in a zip to the workspaces with the same names as its folders, making any that don't exist. Files
 * with the same names are replaced, after asking, and all others are kept. Returns a message that says what was
 * added, or null if canceled. Throws an Error with a message for the student if it can't be done.
 */
async function uploadBackup(file) {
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

  const { replaced } = mergeBackup(added);   // before asking, in case there isn't enough room
  if (replaced.length) {
    await closeDialog();
    const more = replaced.length - MAX_LISTED;
    if (!await ask({
      title: replaced.length > 1 ? "Replace files" : "Replace file",
      text: `The zip file has ${replaced.length > 1 ? "different versions of files" : "a different version of a file"} that you already have: ${replaced.slice(0, MAX_LISTED).map(path => `\`${path}\``).join(", ")}${more > 0 ? `, and ${more} more` : ""}. Replace ${replaced.length > 1 ? "them" : "it"}? This can't be undone.`,
      button: "Replace",
      danger: true,
    })) return null;
  }
  const { spaces, merged, writes } = mergeBackup(added);   // again, since a program may have written a file by now
  try {
    for (const [key, text] of writes) localStorage.setItem(key, text);
  } catch (e) {
    throw new Error("The files couldn't be saved, because the browser's storage is full or turned off.");
  }
  index.spaces = spaces;
  Object.assign(files, merged.get(index.current).files);
  Object.keys(files).forEach(syncDoc);
  drawFiles();
  if (space.active === null) openFile(null);   // its message depends on whether there are files
  changed();
  save();
  return `✓ Uploaded ${plural(count, "file")} in ${plural(added.size, "workspace")}.${skipped.length ? ` Skipped, since the IDE has only text files: ${skipped.join(", ")}` : ""}`;
}

/** Erase everything that the IDE has saved, and start over as on the first visit. */
async function eraseAll() {
  dialog.close();
  const id = addSpace(index.spaces, FIRST_SPACE);
  await switchTo(id, false);
  index.spaces = index.spaces.filter(s => s.id === id);
  for (const key of Object.keys(localStorage)) if (key.startsWith(`${STORE}:`) && key !== keyOf(id)) localStorage.removeItem(key);
  resetLayout();
  save();
}

/* ---------- workspaces ---------- */

/**
 * Show another workspace. With keep false, unsaved changes to this one are dropped, since it was deleted.
 * Otherwise, if they can't be saved, this asks first, and returns false if the student stays.
 */
async function switchTo(id, keep = true) {
  turns++;   // cancels a run that is waiting for another program to stop
  session.stop();
  await last;
  if (keep && !save() && !await ask({
    title: "Changes not saved",
    text: `Your latest changes to \`${spaceName()}\` couldn't be saved, so switching now would lose them. To keep them, cancel, and then download your files or delete the ones you don't need.`,
    button: "Switch anyway",
    danger: true,
  })) return false;
  clearTimeout(saveTimer);
  unsaved = false;
  session.reset();
  startSeen();
  drawGlobals();
  index.current = id;
  for (const name of Object.keys(docs)) delete docs[name];
  space.active = null;
  loadSpace();
  clearShell();
  recalled = null;
  shellInput.setValue("");
  openFile(space.active in files ? space.active : space.tabs[0] || null);
  save();
  return true;
}

function checkSpace(typed, old = null) {
  const name = typed.trim();
  if (!name) return { error: "" };
  if (name.length > 40) return { error: "That name is too long." };
  return index.spaces.some(s => s.id !== old && s.name.toLowerCase() === name.toLowerCase()) ? { error: `There is already a workspace named ${name}.` } : {};
}

async function newWorkspace() {
  const name = await ask({ title: "New workspace", text: "A workspace has its own set of files, such as for one week, assignment, or quiz.", label: "Name (Ex: Week 5)", button: "Create", check: checkSpace });
  if (name === null) return;
  const id = addSpace(index.spaces, name.trim());
  if (!await switchTo(id)) index.spaces = index.spaces.filter(s => s.id !== id);
}

async function renameWorkspace() {
  const id = index.current;
  const name = await ask({ title: "Rename workspace", label: "New name", value: spaceName(), button: "Rename", check: text => checkSpace(text, id) });
  const found = index.spaces.find(s => s.id === id);
  if (name === null || !found) return;
  found.name = name.trim();
  drawFiles();
  changed();
  save();
}

async function deleteWorkspace() {
  const id = index.current, count = Object.keys(files).length;
  if (!await ask({
    title: "Delete workspace",
    text: `Delete \`${spaceName()}\` and ${count === 1 ? "its file" : `all ${count} of its files`}? This can't be undone. To keep a copy, cancel and download it first.`,
    button: "Delete",
    danger: true,
  })) return;
  const others = index.spaces.filter(s => s.id !== id);
  const next = others.length ? others[0].id : addSpace(others, FIRST_SPACE);
  index.spaces.push(...others.filter(s => !index.spaces.includes(s)));
  await switchTo(next, false);
  index.spaces = index.spaces.filter(s => s.id !== id);
  try { localStorage.removeItem(keyOf(id)); } catch (e) { /* it was never saved */ }
  changed();
  save();
}

/** The lab that the current workspace is for, if any. */
function currentLab() {
  const { lab } = index.spaces.find(s => s.id === index.current) || {};
  return LABS.find(l => l.id === lab);
}

/** Whether a workspace that doesn't say what it's for, such as from a zip file, has the name and a file of a lab. */
const isCopy = (lab, name, files) => name === lab.id && Object.keys(lab.files).some(file => file in files);

function findLabSpace(lab) {
  return index.spaces.find(s => s.lab === lab.id) || index.spaces.find(s => !s.lab && isCopy(lab, s.name, savedSpace(s.id).files));
}

/** Show a lab's workspace, making it the first time. Files that are missing are put back, but none are replaced. */
async function openLab(id) {
  const lab = LABS.find(l => l.id === id);
  if (!lab) return;
  await closeDialog();
  let found = findLabSpace(lab);
  const isNew = !found;
  if (isNew) {
    let name = id;
    for (let n = 2; checkSpace(name).error; n++) name = `${id}-${n}`;
    const made = addSpace(index.spaces, name);
    found = index.spaces.find(s => s.id === made);
  }
  found.lab = id;
  if (found.id !== index.current && !await switchTo(found.id)) {
    if (isNew) index.spaces = index.spaces.filter(s => s.id !== found.id);
    return;
  }
  for (const [name, text] of Object.entries(lab.files)) {
    if (name in files) continue;
    files[name] = text;
    syncDoc(name);   // it may still have the text from before it was deleted
  }
  if (isNew) space.tabs = [lab.main, lab.test];
  openFile(space.active in files ? space.active : lab.main);
  save();
}

/** Open the lab in the page's address (Ex: ide.html#road-trip), and clear that, so that reloading doesn't do it again. */
function openLinkedLab() {
  const id = location.hash.slice(1);
  if (!id) return;
  history.replaceState(null, "", location.pathname + location.search);
  openLab(id);
}
addEventListener("hashchange", openLinkedLab);

function openSpaceMenu(button) {
  const sorted = [...index.spaces].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  openMenu(button, [
    ...sorted.map(({ id, name, lab }) => ({ label: name, tag: lab && "Lab", checked: id === index.current, act: () => { if (id !== index.current) switchTo(id); } })),
    null,
    { label: "New workspace…", act: newWorkspace },
    { label: "Rename…", act: renameWorkspace },
    { label: "Download all files (.zip)", act: downloadAll },
    { label: "Delete…", act: deleteWorkspace },
  ]);
}

/* ---------- menus ---------- */

const menu = $("#menu");
let menuFor = null;   // the button that opened the menu

function closeMenu() {
  if (menu.hidden) return;
  menu.hidden = true;
  if (menu.contains(document.activeElement) && menuFor.isConnected) menuFor.focus();
}

/** Open a menu under a button. Each item is { label, act, checked }, or null for a line between items. */
function openMenu(button, items) {
  menuFor = button;
  menu.innerHTML = "";
  for (const item of items) {
    if (!item) {
      menu.append(document.createElement("hr"));
      continue;
    }
    const choice = document.createElement("button");
    choice.type = "button";
    choice.textContent = item.label;
    if (item.tag) choice.innerHTML = `<span class="tagged">${esc(item.label)}</span> <span class="tag">${esc(item.tag)}</span>`;
    choice.setAttribute("role", item.checked === undefined ? "menuitem" : "menuitemradio");
    if (item.checked !== undefined) choice.setAttribute("aria-checked", String(item.checked));
    choice.addEventListener("click", () => { closeMenu(); item.act(); });
    menu.append(choice);
  }
  menu.hidden = false;
  const at = button.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(at.left, innerWidth - menu.offsetWidth - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(at.bottom, innerHeight - menu.offsetHeight - 8))}px`;
  (menu.querySelector('[aria-checked="true"]') || menu.querySelector("button")).focus();
}

menu.addEventListener("keydown", e => {
  const items = [...menu.querySelectorAll("button")], step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
  if (step) {
    e.preventDefault();
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  } else if (e.key === "Escape" || e.key === "Tab") {
    e.preventDefault();
    closeMenu();
  }
});

document.addEventListener("click", e => {
  const button = e.target.closest("#space-button, #menu-button, [data-move], [data-open], [data-more], [data-close], [data-line]");
  const again = !menu.hidden && button === menuFor;   // a second click on the button closes its menu
  if (!menu.contains(e.target)) closeMenu();
  // On a small screen, a click outside the open pane closes it, except in what the pane itself opened
  if (!e.target.closest(".files-pane, .globals-pane, .menu, dialog, #debug-button")) showPane(null);
  if (!button || again || justMoved) return;
  const { open, more, close, line, file } = button.dataset;
  if (open) {
    setHidden("editor", false);
    openFile(open);
  } else if (close) closeTab(close);
  else if (line) goTo(file, Number(line));
  else if (more) {
    openMenu(button, [
      { label: "Rename…", act: () => renameFile(more) },
      { label: "Download", act: () => downloadFile(more) },
      { label: "Delete…", act: () => deleteFile(more) },
    ]);
  } else if (button.dataset.move) openMoveMenu(button);
  else if (button.id === "menu-button") {
    openMenu(button, [
      { label: "Files", act: () => showPane("files") },
      { label: debugged ? "Globals and locals" : "Globals", act: () => showPane("globals") },
      null,
      { label: "Help", act: openHelp },
      { label: isDark() ? "Light theme" : "Dark theme", act: () => $("#theme-button").click() },
    ]);
  } else openSpaceMenu(button);
});

/* ---------- the shell's output ---------- */

const shell = $("#shell"), out = $("#shell-out"), tail = $("#shell-tail");
let waiting = "";       // output that isn't drawn yet
let drawTimer = null;

const atEnd = () => { shell.scrollTop = shell.scrollHeight; };
const clip = line => (line.length > MAX_WIDTH ? line.slice(0, MAX_WIDTH) + "…" : line);

function addLine(text, className = "") {
  const div = document.createElement("div");
  div.className = className;
  div.textContent = text;
  out.append(div);
  return div;
}

/** Draw the output so far. A line that isn't finished stays in front of the input. */
function draw() {
  clearTimeout(drawTimer);
  drawTimer = null;
  if (waiting) {
    const lines = (tail.dataset.text || "").concat(waiting).split("\n");
    waiting = "";
    const unfinished = lines.pop().slice(0, MAX_WIDTH + 1);   // no more than clip() needs, or it could fill the memory
    tail.dataset.text = unfinished;
    tail.textContent = clip(unfinished);
    const box = document.createDocumentFragment();
    for (const line of lines.slice(-MAX_LINES)) {
      const div = document.createElement("div");
      div.textContent = clip(line);
      box.append(div);
    }
    out.append(box);
  }
  while (out.childElementCount > MAX_LINES) out.firstChild.remove();
  atEnd();
}

function print(text) {
  waiting += text;
  if (drawTimer === null) drawTimer = setTimeout(draw, DRAW_MS);
}

/** Finish a line of output that has no newline, so that what comes next starts on its own line. */
function endLine() {
  draw();
  if (tail.dataset.text) print("\n");
  draw();
}

/** Show an error, and with mark, highlight its line in the editor. */
function showError(error, mark = true) {
  if (error.frames.length) addLine("Traceback (most recent call last):", "error");
  showFrames(error.frames, mark);
  showMessage(error);
}

/** Show what an error says. In a test, it lines up with the link to the file. */
function showMessage({ name, message, hint }, inTest = false) {
  const text = name + (message ? ": " + clip(message) : "");
  addLine(inTest ? text.replace(/^/gm, "  ") : text, "error");
  if (hint) addLine("", inTest ? "hint in-test" : "hint").innerHTML = inline(hint);
}

/** Show the lines of a traceback, and with mark, highlight the last one in the editor. They are red, except in a test. */
function showFrames(frames, mark = true, className = "error") {
  for (const { file, line, text, omitted } of frames) {
    if (omitted) {
      addLine(`  … ${omitted} more calls …`, className);
      continue;
    }
    const row = addLine("  ", className);
    const where = `File "${file || "<shell>"}", line ${line}`;
    if (file) row.insertAdjacentHTML("beforeend", `<button class="link" type="button" data-file="${esc(file)}" data-line="${line}">${esc(where)}</button>`);
    else row.append(where);
    if (text) addLine("    " + clip(text), className);
  }
  const last = frames[frames.length - 1];
  if (mark && last && last.file === space.active) editor.markError(last.line);
}

/** Show a command as if it was typed at the prompt. */
function addCommand(command) {
  command.split("\n").forEach((line, i) => addLine((i ? "... " : ">>> ") + line, "command"));
}

function clearShell() {
  draw();
  out.textContent = "";
}

/* ---------- the globals and locals panes ---------- */

/**
 * List names from the session by kind, as they would look in Python, or show a message if there are none. The rows
 * that aren't in before, a Set of rows, are highlighted for a moment. Returns the Set of the rows that are there now.
 */
function drawNames(list, found, message, before = null) {
  const now = new Set();
  const mark = row => {
    now.add(row);
    return before && !before.has(row) ? row.replace("<li", '<li class="new"') : row;
  };
  const typeName = text => `<span class="type">${esc(text)}</span>`;
  const section = (title, kind, rows) => (rows.length ? `<h3>${title}</h3><ul class="${kind}">${rows.map(mark).join("")}</ul>` : "");
  const html = found ? [
    section("Variables", "variables", found.variables.map(({ name, value, type }) => `<li><b>${esc(name)}</b>: ${typeName(type)} = ${esc(value)}</li>`)),
    section("Functions", "functions", found.functions.map(({ name, signature }) => `<li><b>${esc(name)}</b>${signature.map(([text, isType]) => (isType ? typeName(text) : esc(text))).join("")}</li>`)),
    section("Classes", "classes", found.classes.map(({ name }) => `<li><b>${esc(name)}</b></li>`)),
    section("Imported", "imported", found.imported.map(({ name, note }) => `<li><b>${esc(name)}</b> <span class="note">${esc(note)}</span></li>`)),
    section("Return value", "returned", found.returned ? [returnedRow(found.returned)] : []),
  ].join("") : "";
  list.innerHTML = html || `<p>${message}</p>`;
  const news = list.querySelectorAll(".new");
  if (news.length) news[news.length - 1].scrollIntoView({ block: "nearest" });
  return now;
}

/** What a function is about to return. */
function returnedRow({ value, type, isImplicit }) {
  if (type === "None") return `<li><b>None</b>${isImplicit ? ' <span class="note">no return statement</span>' : ""}</li>`;
  return `<li>${esc(value)} <span class="note">${esc(type)}</span></li>`;
}

// The rows that were last shown for each file's globals and each call's locals, to highlight what changes. Without
// debugging, there is only one list of globals, and it isn't highlighted the first time, since all of it is new.
let seen;
const startSeen = (main = null) => { seen = { main, file: main, call: null, rows: new Map() }; };
startSeen();

/** Show the names that the program and the shell have created, or while debugging, the ones that the current line can use. */
function drawGlobals() {
  const found = session.globals(), local = session.locals();
  const draw = (list, key, ...rest) => {
    seen.rows.set(key, drawNames(list, ...rest, seen.rows.get(key) || (seen.main === null ? null : new Set())));
  };
  draw($("#globals"), seen.file, found, found ? "No names have been created." : "Run your program to see the names it creates.");
  if (seen.call === null) drawNames($("#locals"), null, "Not in a function.");
  else draw($("#locals"), seen.call, local, "No names have been created.");
}

let namesTimer = null, namesShown = 0;

/** Show a program's names while it waits for input() or sleep(), but not too often, in case it sleeps in a fast loop. */
function showNamesSoon() {
  if (debugged || namesTimer !== null) return;   // when debugging, they were just shown, for the line that is waiting
  namesTimer = setTimeout(() => {
    namesTimer = null;
    namesShown = performance.now();
    if (session.globals()) drawGlobals();   // there are none while a test file is loading
  }, Math.max(0, namesShown + BUSY_MS - performance.now()));
}

/* ---------- running programs ---------- */

const stdin = $("#stdin");
let answer = null;   // gives a line to the program that is waiting for one

const session = createSession({
  files,
  onOutput: print,
  onInput: () => new Promise(resolve => {
    draw();
    showBusy(true);
    answer = resolve;
    stdin.value = "";
    stdin.hidden = false;
    stdin.focus();
    atEnd();
  }),
  onWait: showNamesSoon,
  onFileWrite: name => {
    const isNew = !$(`#file-list [data-open="${CSS.escape(name)}"]`);
    syncDoc(name);
    if (isNew) drawFiles();
    changed();
  },
});

stdin.addEventListener("keydown", e => {
  if (e.key !== "Enter" || e.isComposing) return;
  e.preventDefault();
  const line = stdin.value, give = answer;
  stdin.hidden = true;
  answer = null;
  draw();
  const row = addLine(tail.dataset.text || "");   // the prompt, which this finishes
  tail.dataset.text = tail.textContent = "";
  row.insertAdjacentHTML("beforeend", `<span class="typed">${esc(line)}</span>`);
  atEnd();
  give(line);
});

let last = Promise.resolve();   // settled when the code that is running ends
let turns = 0;

/**
 * Stop whatever is running, then run something else, with a clear shell if asked. If this is called again before
 * the last program has stopped, only the newest runs. finish(result) shows more at the end if it worked.
 */
async function execute(command, start, clear = false, finish = () => {}) {
  const turn = ++turns;
  session.stop();
  await last;
  if (turn !== turns) return;
  let done;
  last = new Promise(resolve => { done = resolve; });
  if (clear) {
    clearShell();
    startSeen();
    $("#globals").innerHTML = "";   // as if Reset was clicked first; the new names are shown when it waits or ends
  }
  addCommand(command);
  editor.clearError();
  setActive(true);
  showRunning(true);
  let typing = false;
  try {
    const result = await start();
    clearTimeout(namesTimer);
    namesTimer = null;
    // Where the focus is about to be lost, or is on Stop, which is about to be Run
    typing = !stdin.hidden || document.activeElement === document.body || (result.status === "stopped" && document.activeElement === runButton);
    stdin.hidden = true;
    answer = null;
    endLine();
    if (result.status === "stopped") addLine("Stopped.", "note");
    if (result.error) showError(result.error);
    else if (result.status === "ok") finish(result);
    Object.assign(seen, { file: seen.main, call: null });   // it may have ended in another file
    drawGlobals();
  } finally {   // even if something above fails, or nothing else could run
    setActive(false);
    showRunning(false);
    if (typing) shellInput.focus();
    atEnd();
    done();
  }
}

/** Start over with an empty shell and no variables, stopping the program if it's running. */
async function resetShell() {
  const turn = ++turns;
  session.stop();
  await last;
  if (turn !== turns) return;   // something else was started, which begins with no variables anyway
  session.reset();
  startSeen();
  drawGlobals();
  clearShell();
  editor.clearError();
  shellInput.focus();
}

$("#reset-button").addEventListener("click", resetShell);

const runButton = $("#run-button");
const isRunnable = name => name !== null && isPython(name);
const isTestable = name => isRunnable(name) || programFor(name) !== null;
const isAllowed = (command, name) => (command === "%Test" ? isTestable : isRunnable)(name);
let active = false;     // whether anything is running, even if it's paused: nothing else can start, and the code is read-only
let stops = false;      // whether the Run button says Stop, which is only after a moment
let swapped = 0;        // when that last changed
let busyTimer = null;
let debugged = null;    // the file being debugged
let debugEnded = 0;     // when the last one ended
let stepTimer = null;
let replying = false;   // whether the shell is running code while the program is paused

// They are all drawn in a 16 by 16 box, so that they look the same size
const LINES = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  Run: '<path d="M3.5 1.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2a.8.8 0 0 0-1.2.7z"/>',
  Stop: '<rect x="1.8" y="1.8" width="12.4" height="12.4" rx="1.6"/>',
  Test: `<path ${LINES} stroke-width="2.6" d="M1.9 8.8l4.2 4.5L14.1 3"/>`,
  Debug: '<path d="M8 5.6c2.5 0 4 1.8 4 4.7s-1.6 4.9-4 4.9-4-2-4-4.9 1.5-4.7 4-4.7zM5.3 4.5a2.7 2.7 0 0 1 5.4 0z"/>'
    + `<path ${LINES} stroke-width="1.4" d="M4 7.9 1.5 6.2M3.8 10.4H.9M4.2 12.6l-2.5 1.9M12 7.9l2.5-1.7M12.2 10.4h2.9M11.8 12.6l2.5 1.9M6.2 2.2 5 .8M9.8 2.2 11 .8"/>`,
  Step: `<path ${LINES} stroke-width="2.6" d="M8 1.7v12M2.5 8.5 8 14l5.5-5.5"/>`,
};

/** Show a button's label, icon, and color. */
function drawButton(button, label, isFilled) {
  button.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${ICONS[label]}</svg>${label}`;
  button.className = `btn ${label.toLowerCase()}${isFilled ? " filled" : ""}`;
}

function drawButtons() {
  const debugButton = $("#debug-button");
  drawButton(debugButton, debugged ? "Step" : "Debug", debugged !== null);
  debugButton.title = `${debugged ? "Run the next line" : "Run the current file one line at a time"} (F7 or Ctrl+Alt+Enter)`;
  debugButton.disabled = !debugged && (stops || !isRunnable(space.active));
  drawButton(runButton, stops ? "Stop" : "Run", debugged === null);
  runButton.title = stops ? "Stop the program (Shift+F5 or Ctrl+C)" : "Run the current file (F5 or Ctrl+Enter)";
  drawButton($("#test-button"), "Test", false);
  $("#test-button").disabled = stops || !isTestable(space.active);
  runButton.disabled = !stops && !isRunnable(space.active);
}

/** Make the Run button say Stop, or Run again. */
function showStop(stop) {
  if (stops === stop) return;
  stops = stop;
  swapped = performance.now();
  drawButtons();
}

function showRunning(running) {
  clearTimeout(busyTimer);
  if (running) busyTimer = setTimeout(() => showStop(true), BUSY_MS);
  else showStop(false);
  showBusy(running);
}

/** Dim the names and hide the shell's prompt, or bring them back. */
function showBusy(busy) {
  for (const list of document.querySelectorAll(".name-list")) list.classList.toggle("old", busy);
  $("#shell-prompt").hidden = $("#shell-input").hidden = busy;
  if (!busy) shellInput.refresh();
  atEnd();
}

const editNote = document.createElement("p");   // says why the code can't be edited, next to the cursor
editNote.className = "edit-note";
editNote.setAttribute("role", "status");
document.body.append(editNote);
let editNoteTimer = null;

function hideEditNote() {
  clearTimeout(editNoteTimer);
  editNote.textContent = "";   // which hides it
}

/** Say why nothing happened, for a few seconds after the last try. */
function showEditNote() {
  clearTimeout(editNoteTimer);
  editNoteTimer = setTimeout(hideEditNote, 3000);
  editNote.textContent = "Stop the program to edit.";
  const { left, top, bottom } = editor.cursorCoords(true, "window"), pane = editor.getWrapperElement().getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = editNote, gap = 6;
  const y = bottom + gap + height <= pane.bottom ? bottom + gap : top - gap - height;   // below the line, or above the last one
  // The cursor may be scrolled out of view, but the note stays in the pane
  editNote.style.left = `${Math.max(pane.left + gap, Math.min(left, pane.right - width - gap))}px`;
  editNote.style.top = `${Math.max(pane.top + gap, Math.min(y, pane.bottom - height - gap))}px`;
}

editor.on("scroll", hideEditNote);
editor.on("blur", hideEditNote);

/** Make the code read-only while something runs, or let the student edit again. */
function setActive(on) {
  active = on;
  editor.setOption("readOnly", on);
  if (!on) hideEditNote();
}

editor.on("keydown", (cm, e) => {
  const edits = e.ctrlKey || e.metaKey ? ["v", "x", "y", "z", "/"].includes(e.key.toLowerCase())
    : e.key.length === 1 || ["Backspace", "Delete", "Enter", "Tab"].includes(e.key);
  if (active && edits) showEditNote();
});

/**
 * Show a file, save, and then run it, with a command from MAGIC. If something is running, this does nothing, since the
 * student has to stop it first. The words are the program's command-line arguments, as they were typed. The rest are for
 * execute().
 */
function launch(command, name, words, start, finish) {
  if (active || !isAllowed(command, name)) return;
  if (name !== space.active) openFile(name, false);
  const typed = [command, name, ...words].join(" ");
  remember(typed);
  save();
  reveal("shell");
  execute(typed, start, true, finish);
}

function runFile(name = space.active, words = []) {
  launch("%Run", name, words, () => session.run(name, words.map(unquote)));
}

/** Run a file one line at a time. It pauses before each line, until step() or Stop. */
function debugFile(name = space.active, words = []) {
  launch("%Debug", name, words, async () => {
    setDebugged(name);
    let result;
    try {
      result = await session.debug(name, showPause, words.map(unquote));
    } finally {
      setDebugged(null);
    }
    if (!result.error && name !== space.active && name in files) openFile(name, false);   // it may have ended in another file
    return result;
  });
}

/** Set up the page for debugging a file, or with null, put it back. */
function setDebugged(name) {
  debugged = name;
  if (name === null) {
    debugEnded = performance.now();
    clearTimeout(stepTimer);
    editor.markLine(null);
    $("#globals-title").textContent = "Globals";
  } else {
    startSeen(name);
    showStop(true);
    setHidden("editor", false);
    reveal("globals");
  }
  $("#locals-pane").hidden = name === null;
  drawButtons();
}

/** Show where a program is paused: the line that is about to run, and the names that it can use. */
function showPause({ file, line, call }) {
  clearTimeout(stepTimer);
  Object.assign(seen, { file, call });
  draw();
  editor.markLine(null);
  if (file in files) {
    if (file !== space.active) openFile(file, false);
    editor.clearError();
    editor.markLine(line);
    editor.scrollIntoView({ line: line - 1, ch: 0 }, 60);
  }
  $("#globals-title").innerHTML = file === debugged ? "Globals" : `Globals <span class="file">(${esc(file)})</span>`;
  showPaused();
}

/** Show the names that a paused program can use, and the shell's prompt. */
function showPaused() {
  drawGlobals();
  showBusy(false);
  if (document.activeElement === document.body) shellInput.focus();   // it was in the shell or input() before
}

/** Run the line where the program is paused. */
function step() {
  if (!session.isPaused() || replying) return;
  session.step();
  stepTimer = setTimeout(() => showBusy(true), BUSY_MS);
}

/** Start debugging, or step. One step too many, just after the program ends, doesn't start it over. */
function debugOrStep(e) {
  if (debugged) step();
  else if (!e.repeat && e.timeStamp - debugEnded >= SWAP_MS) debugFile();
}

/** Run a shell command while the program is paused, and leave it paused. */
async function reply(command) {
  replying = true;
  addCommand(command);
  showBusy(true);
  let result;
  try {
    result = await session.shell(command);
  } finally {
    replying = false;
  }
  if (result.status === "stopped") return;   // execute() shows it
  endLine();
  if (result.error) showError(result.error, false);
  showPaused();
}

$("#debug-button").addEventListener("click", debugOrStep);

const HAS_TESTS = /^(def test|class Test)/m;

/**
 * Find the tests for a Python file: the file itself if it has any, or else another with a name that pytest would look for,
 * such as test_hello.py or hello_test.py for hello.py. If there is none, it can be a text file with examples of what the
 * program does (Ex: test_hello.txt).
 */
function findTests(name) {
  if (HAS_TESTS.test(files[name])) return name;
  const stem = name.replace(/\.py$/, "");
  const found = [".py", ".txt"].flatMap(end => [`test_${stem}${end}`, `${stem}_test${end}`]).filter(other => other in files);
  return found.find(other => !isPython(other) || HAS_TESTS.test(files[other])) || found[0] || name;
}

/** The program that a file of examples is for (Ex: hello.py for test_hello.txt), or null if there is none. */
function programFor(name) {
  if (!EXAMPLES.test(name)) return null;
  const program = name.replace(EXAMPLES, "$1$2.py");
  return Object.hasOwn(files, program) ? program : null;
}

/**
 * Run the tests for the current file, without leaving it. Each one is shown as it finishes, and then how many passed. If
 * the file has examples, they are the tests, and the program is in another file.
 */
function testFile(name = space.active) {
  if (!isTestable(name)) return;
  let failed = 0, broken = false;
  const program = isRunnable(name) ? name : programFor(name);
  const file = program === name ? findTests(name) : name, isExamples = !isPython(file);
  const show = result => {
    endLine();
    const isFirst = failed === 0;
    if (result.error || result.difference) failed++;
    if (result.loading) broken = true;
    (isExamples ? showExample : showTest)(result, isFirst, file);
    atEnd();
  };
  const start = () => {
    if (file !== program) addLine(`Using ${program === name ? file : program}`, "note");
    return isExamples ? session.examples(program, files[file], show) : session.test(file, show);
  };
  launch("%Test", name, [], start, ({ count }) => {
    if (broken) {
      addLine("1 error, so no tests ran", "failed");
      return;
    }
    if (!count) {
      addLine("", "hint").innerHTML = inline(noTests(name, file));
      return;
    }
    const passed = count - failed;
    addLine([failed && `${failed} failed`, passed && `${passed} passed`].filter(Boolean).join(", "), failed ? "failed" : "passed total");
    const lab = currentLab();
    if (failed || !lab || file !== lab.test || count < lab.count) return;
    addLine("", "hint").innerHTML = inline(`Your program meets the lab's basic requirements. What else could you check? Add ${isExamples ? "examples" : "tests"} of your own to \`${file}\`.`);
  });
}

/** What to say if there is nothing to test, given the current file and the one that findTests() found for it. */
function noTests(name, file) {
  if (!isPython(file)) return `${file === name ? "This" : "That"} file has no examples. Each one starts with a title (Ex: \`# A short trip\`), and then has what the shell should show.`;
  const what = "A test is a function whose name starts with `test_` (Ex: `def test_double():`).";
  if (file !== name || name.startsWith("test_")) return `${file === name ? "This" : "That"} file has no tests. ${what}`;
  return `This file has no tests. ${what} The tests can be in this file, or in another one named \`test_${name}\`.`;
}

/** Show whether a program did what an example in a file says, and if it didn't, the first line that is different. */
function showExample({ name, error, difference }, mark, exampleFile) {
  addLine(`${error || difference ? "✗" : "✓"} ${name}`, error || difference ? "failed" : "passed");
  if (error) {
    showFrames(error.frames, mark, "");
    showMessage(error, true);
  }
  if (!difference) return;
  const { line, expected, found, reason } = difference;
  const show = (label, text) => {
    const row = addLine("    ");
    row.insertAdjacentHTML("beforeend", `<span class="label">${label}:</span> `);
    if (text) row.append(clip(text));
    else row.insertAdjacentHTML("beforeend", `<span class="label">${text === null ? "(nothing)" : "(a blank line)"}</span>`);
  };
  showFrames([{ file: exampleFile, line }], false, "");
  if (expected !== null || found !== null) {
    show("Expected", expected);
    show("Obtained", found);
  }
  if (reason) addLine(`    ${reason}`, "error");
}

/**
 * Show whether a test passed, and if it didn't, why. Only the first failure's line is marked in the editor. Red is only for
 * the test's name and the reason, so that they stand out from the code and the output.
 */
function showTest({ name, error, printed, loading }, mark) {
  addLine(`${error ? "✗" : "✓"} ${name}`, error ? "failed" : "passed");
  if (!error) return;
  showFrames(error.frames, mark, "");
  if (error.compared) addLine("    " + clip(error.compared), "error");   // lined up with the assert above it
  if (error.message || !error.compared) showMessage(error, true);
  else if (error.hint) addLine("", "hint in-test").innerHTML = inline(error.hint);
  if (loading && error.name !== "SyntaxError") {
    addLine("", "hint in-test").innerHTML = inline("This happened while loading the file, before any tests ran."
      + (error.name === "AssertionError" ? " Put each `assert` in a test function, and let the Test button call it." : ""));
  }
  if (printed) {
    addLine("Output of the test:", "note in-test");
    printed.replace(/\n$/, "").split("\n").forEach(line => addLine("    " + clip(line), "printed"));
  }
}

$("#test-button").addEventListener("click", () => testFile());
runButton.addEventListener("click", e => {
  // Meant for the other label (Ex: a double click on Run). A busy program can delay this, so use the time of the click.
  if (e.timeStamp - swapped < SWAP_MS) return;
  if (stops) session.stop();
  else runFile();
});

/* ---------- typing in the shell ---------- */

/**
 * Whether code typed in the shell needs another line: a bracket or a triple quote is still open, a line ends
 * with a backslash, or a block (Ex: a for loop) hasn't been ended with a blank line.
 */
function needsMore(code) {
  let depth = 0, quote = null, block = false, before = "";   // before is the last character that counts
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (quote) {
      if (ch === "\\") i++;
      else if (code.startsWith(quote, i)) { i += quote.length - 1; quote = null; }
      else if (ch === "\n" && quote.length === 1) quote = null;   // a mistake, which Python will report
    } else if (ch === "#") {
      while (i + 1 < code.length && code[i + 1] !== "\n") i++;
    } else if (ch === '"' || ch === "'") {
      quote = code.startsWith(ch.repeat(3), i) ? ch.repeat(3) : ch;
      i += quote.length - 1;
      before = ch;
    } else if ("([{".includes(ch)) { depth++; before = ch; }
    else if (")]}".includes(ch)) { depth--; before = ch; }
    else if (ch === "\n") {
      if (before === ":" && depth <= 0) block = true;
    } else if (ch.trim()) before = ch;
  }
  if (depth > 0 || (quote && quote.length === 3) || code.endsWith("\\")) return true;
  if (before === ":" || /^\s*@/.test(code)) block = true;
  return block && !/\n[ \t]*$/.test(code);
}

let recalled = null;   // where the shell is in its history, or null for a new command
let draft = "";        // the new command, while an older one is shown

/** Add a command to the history, which the up arrow goes back through. */
function remember(command) {
  recalled = null;
  if (!command || space.history.at(-1) === command) return;
  space.history = [...space.history, command].slice(-MAX_HISTORY);
  changed();
}

// The commands that aren't Python, which do the same as the buttons
const MAGIC = { "%Run": runFile, "%Test": testFile, "%Debug": debugFile, "%Stop": () => session.stop() };

// A word of a command, which may have quotes around all or part of it, as in a terminal (Ex: "Ada Lovelace")
const WORD = /(?:[^\s"']|"[^"]*"|'[^']*')+/g;
const unquote = word => word.replace(/"([^"]*)"|'([^']*)'/g, (_, double, single) => double ?? single);

/**
 * Run a command such as %Run hello.py, or say what is wrong with it. With no file name, it uses the current file. Any
 * other words are the program's command-line arguments.
 */
function runMagic(text) {
  const [typed, ...names] = text.match(WORD);
  const command = Object.keys(MAGIC).find(key => key.toLowerCase() === typed.toLowerCase());
  const name = names.length ? fullName(unquote(names[0])) : space.active;
  let problem = "";
  if (!command) problem = `There is no ${typed} command. Use ${Object.keys(MAGIC).join(", ").replace(/, (?=\S+$)/, ", or ")}.`;
  else if (command === "%Stop") {
    if (names.length) problem = "%Stop doesn't take a file name.";
    else if (!session.isPaused()) problem = "No program is running.";
  } else if (session.isPaused()) problem = "Stop the program first, with %Stop or the Stop button.";
  else if (/["']/.test(text.replace(WORD, ""))) problem = "There is a quote with no closing quote.";
  else if (command === "%Test" && names.length > 1) problem = "%Test takes only one file name (Ex: %Test hello.py).";
  else if (name === null) problem = `No file is open. Add the name of a file (Ex: ${command} hello.py).`;
  else if (!Object.hasOwn(files, name)) problem = `There is no file named ${name} in this workspace.`;
  else if (!isAllowed(command, name)) problem = `${name} isn't a Python file.`;
  if (!problem) {
    if (command === "%Stop") addCommand(command);   // but not to the history, where %Debug is more useful
    MAGIC[command](name, names.slice(1));
    return;
  }
  remember(text);   // so that it can be corrected
  addCommand(text);
  addLine(problem, "error");
  atEnd();
}

const shellInput = makeEditor($("#shell-input"), "", {
  oneLine: true,
  onEnter: cm => {
    const code = cm.getValue(), { line } = cm.getCursor(), isMagic = code.startsWith("%");
    if (!isMagic && (line < cm.lastLine() || needsMore(code))) {
      cm.execCommand("newlineAndIndent");
      atEnd();
      return;
    }
    cm.setValue("");
    const command = code.trimEnd();
    if (isMagic) {
      runMagic(command);
      return;
    }
    remember(command);
    if (session.isPaused()) reply(command);
    else execute(command, () => session.shell(command));
  },
});
shellInput.setOption("lineWrapping", true);
shellInput.getInputField().setAttribute("aria-label", "Python shell");

/** Show the command before (-1) or after (1) this one in the history. */
function recall(cm, step) {
  const { history } = space, at = (recalled ?? history.length) + step;
  if (at < 0 || at > history.length) return;
  if (recalled === null) draft = cm.getValue();
  recalled = at === history.length ? null : at;
  cm.setValue(recalled === null ? draft : history[at]);
  cm.setCursor(cm.lineCount(), 0);
  cm.execCommand("goDocEnd");
}
shellInput.addKeyMap({
  Up: cm => (cm.getCursor().line === 0 && !cm.somethingSelected() ? recall(cm, -1) : CodeMirror.Pass),
  Down: cm => (cm.getCursor().line === cm.lastLine() && !cm.somethingSelected() ? recall(cm, 1) : CodeMirror.Pass),
  "Shift-Enter": "newlineAndIndent",
});

// A click anywhere in the shell puts the cursor in its input, unless it selected some text to copy
shell.addEventListener("click", e => {
  if (e.target.closest("button, .CodeMirror") || !getSelection().isCollapsed) return;
  if (!stdin.hidden) stdin.focus();
  else if (!$("#shell-input").hidden) shellInput.focus();
});

/* ---------- keys, panes, and help ---------- */

/** Whether any text is selected where the focus is, which Ctrl+C should copy. */
function isSelected() {
  const box = [editor, shellInput].find(cm => cm.hasFocus());
  if (box) return box.somethingSelected();
  return document.activeElement === stdin ? stdin.selectionStart !== stdin.selectionEnd : !getSelection().isCollapsed;
}

document.addEventListener("keydown", e => {
  if (dialog.open) return;
  const held = e.ctrlKey || e.metaKey, ctrl = held && !e.altKey;
  const isKey = (name, shift = false, alt = false) => (e.key === name && !e.ctrlKey && !e.shiftKey)
    || (e.key === "Enter" && held && e.shiftKey === shift && e.altKey === alt);
  if (e.key === "F5" && e.shiftKey && !held) session.stop();   // if nothing is running, this still keeps the page from reloading
  else if (isKey("F5")) runFile();
  else if (isKey("F6", true)) testFile();
  else if (isKey("F7", false, true)) debugOrStep(e);
  else if (ctrl && !e.shiftKey && e.key.toLowerCase() === "s") {
    unsaved = true;   // so that "Saved" shows, even with nothing new
    showStatus("");
    save();
  } else if (e.ctrlKey && e.key === "c" && session.isRunning() && !isSelected()) session.stop();
  else return;
  e.preventDefault();
  e.stopPropagation();
}, { capture: true });

/* The files, globals, and shell are each in a dock: on the left or right of the editor, or below it. index.panes has what
 * the student changed: the layout (the panes in each dock, in order), the docks' sizes, the panes' shares of a dock, and
 * what is hidden (docks, or the editor). */
const DOCKS = ["left", "right", "bottom"];
const FIRST_LAYOUT = { left: ["files"], right: ["globals"], bottom: ["shell"] };
const PANES = Object.values(FIRST_LAYOUT).flat();
const small = matchMedia("(max-width: 700px)");   // the same width as in ide.css

const dockOf = side => $(`#${side}-dock`);
const paneElements = Object.fromEntries(PANES.map(name => [name, $(`[data-pane="${name}"]`)]));   // found once, since a pane leaves the page while it moves
const paneOf = name => paneElements[name];
const layout = () => (small.matches ? FIRST_LAYOUT : index.panes.layout || FIRST_LAYOUT);   // on a small screen, panes can't move
const sideOf = name => DOCKS.find(side => layout()[side].includes(name));

/** Update what was saved before panes could move, when sizes and hiding were by pane, and ignore a layout that isn't valid. */
function fixPanes() {
  const { panes } = index;
  for (const side of DOCKS) {
    const [old] = FIRST_LAYOUT[side];
    if (old in panes) panes[side] = panes[old];
    delete panes[old];
    if (panes.hidden) panes.hidden = panes.hidden.map(part => (part === old ? side : part));
  }
  const placed = DOCKS.flatMap(side => (panes.layout || FIRST_LAYOUT)[side] || []);
  if ([...placed].sort().join() !== [...PANES].sort().join() || DOCKS.some(side => panes.layout && !panes.layout[side])) delete panes.layout;
}

/** Let a splitter change a size, by dragging it or with the arrow keys. */
function makeSplitter(splitter, set, measure, keys) {
  splitter.addEventListener("pointerdown", e => {
    e.preventDefault();
    splitter.setPointerCapture(e.pointerId);
    splitter.classList.add("dragging");
  });
  splitter.addEventListener("pointermove", e => { if (splitter.classList.contains("dragging")) set(measure.at(e)); });
  for (const type of ["pointerup", "pointercancel"]) splitter.addEventListener(type, () => splitter.classList.remove("dragging"));
  splitter.addEventListener("keydown", e => {
    if (!keys[e.key]) return;
    e.preventDefault();
    set(measure.size() + keys[e.key]);
  });
}

function makeDockSplitter(side, at, keys) {
  const dock = dockOf(side), size = () => (side === "bottom" ? dock.offsetHeight : dock.offsetWidth);
  makeSplitter($(`#${side}-splitter`), value => {
    index.panes[side] = Math.round(value);
    applyPanes();
    changed();
  }, { at, size }, keys);
}
makeDockSplitter("left", e => e.clientX, { ArrowLeft: -20, ArrowRight: 20 });
makeDockSplitter("right", e => innerWidth - e.clientX, { ArrowLeft: 20, ArrowRight: -20 });
makeDockSplitter("bottom", e => innerHeight - e.clientY, { ArrowUp: 20, ArrowDown: -20 });

/** Make the divider between two panes in the same dock. */
function innerDivider(side, before, after) {
  const row = side === "bottom", divider = document.createElement("div");
  divider.className = `divider ${row ? "across" : "down"}`;
  divider.innerHTML = `<div class="splitter" role="separator" aria-orientation="${row ? "vertical" : "horizontal"}" aria-label="Size of the ${before}" tabindex="0"></div>`;
  const sizeOf = name => (row ? paneOf(name).offsetWidth : paneOf(name).offsetHeight);
  makeSplitter($(".splitter", divider), value => {
    const shares = Object.fromEntries(layout()[side].map(name => [name, sizeOf(name)]));
    const both = shares[before] + shares[after];
    shares[before] = Math.round(Math.max(80, Math.min(value, both - 80)));
    shares[after] = both - shares[before];
    index.panes.shares = { ...index.panes.shares, ...shares };
    applyPanes();
    changed();
  }, {
    at: e => (row ? e.clientX - paneOf(before).getBoundingClientRect().left : e.clientY - paneOf(before).getBoundingClientRect().top),
    size: () => sizeOf(before),
  }, row ? { ArrowLeft: -20, ArrowRight: 20 } : { ArrowUp: -20, ArrowDown: 20 });
  return divider;
}

/** Put each pane in its dock. */
function placePanes() {
  const focused = document.activeElement;
  for (const side of DOCKS) {
    const names = layout()[side];
    dockOf(side).replaceChildren(...names.flatMap((name, i) => (i ? [innerDivider(side, names[i - 1], name), paneOf(name)] : [paneOf(name)])));
    $(`#${side}-divider`).hidden = !names.length;
  }
  applyPanes();
  atEnd();   // moving an element scrolls it to the top, and takes the focus
  if (focused !== document.activeElement && focused.isConnected) focused.focus();
}
small.addEventListener("change", placePanes);

/** Move a pane to a dock, before the pane that is now at an index (not counting itself). */
function movePane(name, side, at = PANES.length) {
  const from = sideOf(name), next = Object.fromEntries(DOCKS.map(d => [d, layout()[d].filter(other => other !== name)]));
  next[side].splice(at, 0, name);
  if (from === side && next[side].join() === layout()[side].join()) return;
  const { panes } = index;
  panes.layout = next;
  // What was set for the old contents may not suit the new ones (Ex: the shell needs more width than the files)
  if (from !== side) for (const dock of [from, side]) delete panes[dock];
  for (const pane of [name, ...next[from], ...next[side]]) if (panes.shares) delete panes.shares[pane];
  panes.hidden = (panes.hidden || []).filter(part => part !== side && (part !== "editor" || next.bottom.length));
  placePanes();
  changed();
}

const isHidden = part => (index.panes.hidden || []).includes(part);

/** Hide a dock (left, right, or bottom) or the editor, or show it again. */
function setHidden(part, hide) {
  if (isHidden(part) === hide) return;
  const others = (index.panes.hidden || []).filter(name => name !== part);
  index.panes.hidden = hide ? [...others, part] : others;
  applyPanes();
  changed();
}

/** Make sure that a pane isn't hidden. */
const reveal = name => setHidden(sideOf(name), false);

// Each fold button points the way that its divider will move. The bottom divider has two: from the middle, it can go
// up, which hides the editor, or down, which hides what is below.
const FOLD = `<svg viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 2l3 3-3 3M5.5 2l3 3-3 3"/></svg>`;
for (const button of document.querySelectorAll(".fold")) {
  button.innerHTML = FOLD;
  button.addEventListener("click", () => {
    const { part, hide } = button.dataset;
    setHidden(part, hide === "true");
    if (button.hidden) $(".fold:not([hidden])", button.parentElement).focus();
    if (part === sideOf("shell")) atEnd();
  });
}

function drawFold(id, to, part, hide) {
  const names = part === "editor" ? [part] : layout()[part];
  const button = $(id), label = `${hide ? "Hide" : "Show"} the ${new Intl.ListFormat("en").format(names)}`;
  Object.assign(button.dataset, { to, part, hide });
  button.title = label;
  button.setAttribute("aria-label", label);
}

/** Set the sizes, and hide some parts. What hasn't been changed has its default size, from ide.css. */
function applyPanes() {
  const { panes } = index, setSize = (element, name, value) => {
    if (value === undefined) element.style.removeProperty(name);
    else element.style.setProperty(name, value);
  };
  for (const side of DOCKS) setSize(dockOf(side), "--size", side in panes ? `${panes[side]}px` : undefined);
  for (const name of PANES) setSize(paneOf(name), "--share", (panes.shares || {})[name]);
  const hidden = Object.fromEntries([...DOCKS, "editor"].map(part => [part, isHidden(part)]));
  for (const part in hidden) document.body.classList.toggle(`hide-${part}`, hidden[part]);
  drawFold("#left-fold", hidden.left ? "right" : "left", "left", !hidden.left);
  drawFold("#right-fold", hidden.right ? "left" : "right", "right", !hidden.right);
  drawFold("#up-fold", "up", hidden.bottom ? "bottom" : "editor", !hidden.bottom);
  drawFold("#down-fold", "down", hidden.editor ? "editor" : "bottom", !hidden.editor);
  $("#up-fold").hidden = hidden.editor;
  $("#down-fold").hidden = hidden.bottom;
  // A divider can't be dragged when there's nothing on one side of it
  $("#left-splitter").hidden = hidden.left;
  $("#right-splitter").hidden = hidden.right;
  $("#bottom-splitter").hidden = hidden.bottom || hidden.editor;
  editor.refresh();
  shellInput.refresh();
}

function resetLayout() {
  index.panes = {};
  placePanes();
  changed();
}

/* ---------- moving a pane by its title ---------- */

const GRIP = `<svg viewBox="0 0 8 14" aria-hidden="true" fill="currentColor">${[2, 7, 12].map(y => `<circle cx="2" cy="${y}" r="1.2"/><circle cx="6" cy="${y}" r="1.2"/>`).join("")}</svg>`;
for (const grip of document.querySelectorAll(".grip")) grip.innerHTML = GRIP;

let move = null;         // the pane being dragged: its name, where the drag began, and once it's moving, the spots
let justMoved = false;   // so that the end of a drag doesn't also click the grip

/** Find where a pane can be dropped: each dock, or if a dock is empty or hidden, that edge of the editor (which always works). */
function findSpots() {
  const box = $(".work-pane").getBoundingClientRect(), below = dockOf("bottom");
  const { left, top, width } = box, quarter = width / 4;
  const height = (below.offsetHeight && !isHidden("editor") ? below.getBoundingClientRect().top : box.bottom) - top;
  const edges = {
    left: new DOMRect(left, top, quarter, height),
    right: new DOMRect(box.right - quarter, top, quarter, height),
    bottom: new DOMRect(left + quarter, top + height * 0.65, width - 2 * quarter, height * 0.35),
  };
  const spots = DOCKS.map(side => {
    const isOpen = dockOf(side).offsetWidth > 0;
    return { side, isOpen, edge: edges[side], rect: isOpen ? dockOf(side).getBoundingClientRect() : edges[side] };
  });
  return spots.sort((a, b) => a.isOpen - b.isOpen);   // edges first, since they can be on top of a dock that fills the window
}

/** Find the spot under the pointer, the pane's place among the others there, and the part of the spot it would fill. */
function findTarget(e) {
  const isIn = rect => e.clientX >= rect.left && e.clientX < rect.right && e.clientY >= rect.top && e.clientY < rect.bottom;
  const spot = move.spots.find(({ rect }) => isIn(rect)) || move.spots.find(({ edge }) => isIn(edge));
  if (!spot) return null;
  const { side, isOpen, rect } = spot, others = layout()[side].filter(name => name !== move.name);
  if (!isOpen || !others.length) return { side, at: others.length, rect };
  const row = side === "bottom", count = others.length + 1;
  const at = others.filter(name => {
    const pane = paneOf(name).getBoundingClientRect();
    return row ? e.clientX > pane.left + pane.width / 2 : e.clientY > pane.top + pane.height / 2;
  }).length;
  const width = row ? rect.width / count : rect.width, height = row ? rect.height : rect.height / count;
  return { side, at, rect: new DOMRect(rect.left + (row ? at * width : 0), rect.top + (row ? 0 : at * height), width, height) };
}

function drawSpots() {
  const box = ({ left, top, width, height }, name) => `<div class="${name}" style="left: ${left}px; top: ${top}px; width: ${width}px; height: ${height}px"></div>`;
  $("#drop-spots").innerHTML = move.spots.map(spot => box(spot.rect, "spot")).join("") + (move.target ? box(move.target.rect, "target") : "");
}

function endMove(drop) {
  if (!move) return;
  const { name, spots, target } = move;
  move = null;
  if (!spots) return;   // it was only a click
  $("#drop-spots").hidden = true;
  document.body.classList.remove("moving-pane");
  justMoved = true;
  setTimeout(() => { justMoved = false; });
  if (drop && target) movePane(name, target.side, target.at);
}

for (const title of document.querySelectorAll(".dock .pane-title")) {
  title.addEventListener("mousedown", e => { if (!e.target.closest("button")) e.preventDefault(); });   // keep the focus where it was
  title.addEventListener("pointerdown", e => {
    if (e.button || small.matches || e.target.closest("button:not(.grip)")) return;
    move = { name: title.closest("[data-pane]").dataset.pane, title, id: e.pointerId, x: e.clientX, y: e.clientY };
  });
}
document.addEventListener("pointermove", e => {
  if (!move || e.pointerId !== move.id) return;
  if (!move.spots) {
    if (Math.hypot(e.clientX - move.x, e.clientY - move.y) < 6) return;
    closeMenu();
    move.title.setPointerCapture(e.pointerId);
    move.spots = findSpots();
    $("#drop-spots").hidden = false;
    document.body.classList.add("moving-pane");
  }
  move.target = findTarget(e);
  drawSpots();
});
document.addEventListener("pointerup", () => endMove(true));
document.addEventListener("pointercancel", () => endMove(false));
document.addEventListener("keydown", e => { if (e.key === "Escape") endMove(false); });

function openMoveMenu(button) {
  const { move: name } = button.dataset;
  const choices = { left: "Left of the editor", right: "Right of the editor", bottom: "Below the editor" };
  openMenu(button, Object.entries(choices).map(([side, label]) => ({
    label, checked: side === sideOf(name), act: () => { if (side !== sideOf(name)) movePane(name, side); },
  })));
}

/** On a small screen, show the files or the globals over the editor, or neither (null). */
function showPane(name) {
  for (const pane of ["files", "globals"]) {
    document.body.classList.toggle(`show-${pane}`, pane === name);
  }
}

function openHelp() {
  dialog.innerHTML = `<form method="dialog" class="dialog-body ide-help">
    <div class="panel-title"><h2>Help</h2>
      <button class="close-x" value="close" aria-label="Close" title="Close">${CLOSE_X}</button></div>
    <p class="load-note" id="upload-note" aria-live="polite" hidden></p>
    <p>Write Python programs and <b>Run</b> them in your browser. After a program ends, <b>Globals</b> shows the names it
      created, and you can use them in the shell.</p>
    <div class="topics">
      <details><summary>Keyboard and mouse</summary>
        <dl class="shortcuts">
          <dt><kbd>F5</kbd> or <kbd>Ctrl+Enter</kbd></dt><dd>Run the current file</dd>
          <dt><kbd>F6</kbd> or <kbd>Ctrl+Shift+Enter</kbd></dt><dd>Run its tests</dd>
          <dt><kbd>F7</kbd> or <kbd>Ctrl+Alt+Enter</kbd></dt><dd>Debug it, and then step</dd>
          <dt><kbd>Shift+F5</kbd> or <kbd>Ctrl+C</kbd></dt><dd>Stop the program</dd>
          <dt><kbd>Ctrl+/</kbd></dt><dd>Comment or uncomment the selected lines</dd>
          <dt><kbd>Ctrl+S</kbd></dt><dd>Save now (it also saves as you type)</dd>
          <dt>Drag a tab</dt><dd>Move it (or <kbd>Shift+←</kbd> and <kbd>Shift+→</kbd> on the tab)</dd>
          <dt>Drag a divider</dt><dd>Change the size of a pane</dd>
          <dt>Arrows on a divider</dt><dd>Hide what is beside it, or show it again</dd>
          <dt>Drag a pane's title<br>(or click the dots)</dt><dd>Move the pane to the left, right, or bottom</dd>
        </dl></details>
      <details><summary>Files and workspaces</summary>
        <p>A <b>workspace</b> is a separate set of files, such as one for each week or assignment. The menu under <b>Files</b>
          switches between workspaces, and makes, renames, or deletes them.</p>
        <p><b>New</b> makes a file, and <b>Open</b> copies files from your computer, or you can drop them on the page. The
          <b>⋮</b> menu renames, downloads, or deletes a file.</p>
        <p>A program can import or open any file in the same workspace, such as <code>open("scores.csv")</code>. Files that a
          program writes appear in the list, too.</p></details>
      <details><summary>Using the shell</summary>
        <p>Type Python code after <kbd>&gt;&gt;&gt;</kbd> and press <kbd>Enter</kbd> to run it. The shell shows the value of an
          expression, such as <code>2 + 3</code> or <code>add(2, 3)</code>. When a program asks for input, type your answer
          here, too.</p>
        <dl class="shortcuts">
          <dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Earlier and later commands</dd>
          <dt><kbd>Shift+Enter</kbd></dt><dd>Start a new line</dd>
          <dt><kbd>Enter</kbd> on a blank line</dt><dd>Finish a loop, function, or other block</dd>
          <dt><kbd>%Run hello.py</kbd></dt><dd>Run a file (or <kbd>%Test</kbd> or <kbd>%Debug</kbd>)</dd>
          <dt><kbd>%Run hello.py 2</kbd></dt><dd>Run a file with command-line arguments</dd>
          <dt><kbd>%Stop</kbd></dt><dd>Stop the program while debugging</dd>
        </dl>
        <p><b>Reset</b> clears the shell and all variables, but not your files.</p></details>
      <details><summary>Testing and debugging</summary>
        <p><b>Test</b> calls each function whose name starts with <code>test_</code>, like pytest, and shows which ones pass.
          The tests for <code>trip.py</code> can be in that file, or in <code>test_trip.py</code>.</p>
        <p>To test a program that uses <code>input()</code>, make a text file instead, named <code>test_trip.txt</code>. It has a
          title for each example, and then what the shell should show, with what you type in double brackets:</p>
        <pre><span class="cm-title"># A short trip</span>
Miles: <span class="cm-mark">[[</span><span class="cm-typed">120</span><span class="cm-mark">]]</span>
Hours: 2.0</pre>
        <p><b>Debug</b> pauses the program before each line, which is highlighted, and <b>Step</b> runs that line.
          <b>Locals</b> shows the variables of the current function, and what it is about to return. In the shell, you can use
          the program's variables and change them. Click <b>Stop</b> before you edit your code.</p></details>
      <details><summary>Differences from Python</summary>
        <p>PyTrail uses <a href="https://skulpt.org/" target="_blank" rel="noopener">Skulpt</a> to run Python in your browser.
          It can do most of what a first course needs, with these differences:</p>
        <ul>
          <li>There is no <code>match</code>, <code>:=</code>, <code>nonlocal</code>, or <code>eval()</code>.</li>
          <li>An f-string can't use <code>{x=}</code>, or its own kind of quotes in the braces.</li>
          <li>Some modules are missing, such as <code>dataclasses</code> and <code>os</code>.</li>
          <li><code>pytest</code> has only <code>approx</code>, <code>raises</code>, <code>fail</code>, and
            <code>mark.parametrize</code>. The only fixture is <code>capsys</code>.</li>
          <li>Some error messages have different wording.</li>
          <li>The last digit of some <code>math</code> functions, such as <code>sin()</code>, can be different.</li>
        </ul></details>
    </div>
    <div>
      <h3>Your files</h3>
      <p>Your files are only in this browser, and clearing its data erases them. To back them up or move them to another
        browser, download all of your workspaces here, and upload the zip file there. Uploading asks before replacing files.</p>
      <div class="row after-text">
        <button class="btn primary" id="backup-button" type="button">Download zip file</button>
        <button class="btn" id="upload-button" type="button">Upload zip file</button>
        <input type="file" id="upload-input" accept=".zip,application/zip" hidden>
      </div>
    </div>
    <div>
      <h3>Start over?</h3>
      <div class="row">
        <button class="btn" id="layout-button" value="layout" title="Return the panes to their original places and sizes">Reset layout</button>
        <button class="btn danger-outline" id="erase-button" type="button">Erase all files…</button>
      </div>
      <div class="confirm" id="erase-confirm" hidden>
        <p><strong>Erase everything in the IDE?</strong> This removes all of your workspaces and their files from this
          browser. It can't be undone. Your progress in the levels is kept. If you might need your files, download them first.</p>
        <div class="field">
          <label for="erase-word">To confirm, type <kbd>erase</kbd> below.</label>
          <input id="erase-word" type="text" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
        <div class="row">
          <button class="btn danger" id="erase-yes" type="button" disabled>Erase my files</button>
          <button class="btn" id="erase-no" type="button">Cancel</button>
        </div>
      </div>
    </div>
    <p class="help-foot">PyTrail ${APP_VERSION} · <a href="./#/changelog" target="_blank" rel="noopener">What's new</a></p>
  </form>`;
  $("#layout-button").addEventListener("click", resetLayout);
  $("#backup-button").addEventListener("click", downloadBackup);
  $("#upload-button").addEventListener("click", () => $("#upload-input").click());
  $("#upload-input").addEventListener("change", async e => {
    const file = e.target.files[0];
    e.target.value = "";   // so uploading the same file again still counts as a change
    if (!file) return;
    let text, ok = true;
    try { text = await uploadBackup(file); } catch (err) { text = err.message; ok = false; }
    if (!dialog.open) openHelp();   // it closed to ask about replacing files
    const note = $("#upload-note");
    if (!text || !note) return;
    note.textContent = text;
    note.className = `load-note ${ok ? "ok" : "bad"}`;
    note.hidden = false;
    note.scrollIntoView({ block: "center" });
  });
  confirmErase("erase", dialog, eraseAll);
  dialog.showModal();
}
$("#help-button").addEventListener("click", openHelp);

/* ---------- start ---------- */

for (const svg of document.querySelectorAll("[data-indy]")) svg.outerHTML = INDY;
fixPanes();
placePanes();
drawGlobals();
openFile(space.active in files ? space.active : space.tabs[0] || null);
showStatus("");
openLinkedLab();
Py.load().catch(() => { /* reported when the student first runs something */ });
