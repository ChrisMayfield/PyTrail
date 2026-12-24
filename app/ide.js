/* The IDE: files saved in the browser, an editor with tabs, and a shell. Programs run through session.js. */
"use strict";

const STORE = "pytrail-ide";    // the list of workspaces and the sizes of the panes; see docs/internals.md
const FORMAT = 1;               // of what is saved
const MAX_SAVED = 2000000;      // characters in all workspaces, so there's room left for the levels' progress
const SAVE_MS = 500;            // how long after the last change to save
const DRAW_MS = 50;             // how often new output is drawn
const MAX_LINES = 2000;         // lines kept in the shell
const MAX_WIDTH = 5000;         // characters shown of one line of output
const MAX_HISTORY = 50;         // shell commands kept
const BIG_FILE = 50000;         // characters in a file before the editor draws only the lines on the screen
const MAX_OPEN = 1000000;       // characters in a file opened from the computer
// Modules a student's file could hide by having the same name
const MODULES = ["collections", "copy", "csv", "datetime", "json", "math", "operator", "pytest", "random", "re", "string", "sys", "time"];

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

let unsaved = false, saveTimer = null;

function showStatus(text, bad = false) {
  const status = $("#save-status");
  if (status.textContent !== text) status.textContent = text;
  status.classList.toggle("bad", bad);
}

/** Save soon, unless a save is already on the way. */
function changed() {
  unsaved = true;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, SAVE_MS);
}

/** Save now, if anything has changed. Returns false if it couldn't be saved. */
function save() {
  clearTimeout(saveTimer);
  if (!unsaved) return true;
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
  $("#no-file").textContent = Object.keys(files).length ? "Open a file from the list, or make a new one." : "This workspace is empty. Use New or Open to add files.";
  if (name !== null) {
    if (!space.tabs.includes(name)) space.tabs.push(name);
    const fresh = !docs[name];
    if (fresh) docs[name] = CodeMirror.Doc(files[name], isPython(name) ? "python" : "text/plain");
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
  showPane(null);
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
  $("#run-button").disabled = $("#test-button").disabled = space.active === null || !isPython(space.active);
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
    if (isPython(name) !== isPython(old)) delete docs[name];   // reopened below, with the right colors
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

/**
 * Make a zip file, without compression, from an object that maps names to text. Each file has a header and then
 * its data, and the end of the zip lists them all: https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT
 */
function makeZip(contents, now = new Date()) {
  const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
  const date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
  const encoder = new TextEncoder(), parts = [], listing = [];
  let offset = 0, listed = 0;
  // Each field is [how many bytes, value], with the lowest byte first
  const pack = fields => Uint8Array.from(fields.flatMap(([size, value]) => Array.from({ length: size }, (_, i) => value >>> (8 * i) & 255)));
  for (const [name, text] of Object.entries(contents)) {
    const path = encoder.encode(name.replace(/[/\\]/g, "_")), data = encoder.encode(text);
    let crc = 0xFFFFFFFF;
    for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
    // The version needed, a flag for UTF-8 names, no compression, and what is the same in both headers
    const shared = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, ~crc], [4, data.length], [4, data.length], [2, path.length], [2, 0]];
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
const downloadAll = () => download(`${spaceName().replace(/[\\/:*?"<>|]/g, "-")}.zip`, makeZip(files), "application/zip");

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

function openSpaceMenu(button) {
  const sorted = [...index.spaces].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  openMenu(button, [
    ...sorted.map(({ id, name }) => ({ label: name, checked: id === index.current, act: () => { if (id !== index.current) switchTo(id); } })),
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
  const button = e.target.closest("#space-button, [data-open], [data-more], [data-close], [data-line]");
  const again = !menu.hidden && button === menuFor;   // a second click on the button closes its menu
  if (!menu.contains(e.target)) closeMenu();
  if (!button || again) return;
  const { open, more, close, line, file } = button.dataset;
  if (open) openFile(open);
  else if (close) closeTab(close);
  else if (line) goTo(file, Number(line));
  else if (more) {
    openMenu(button, [
      { label: "Rename…", act: () => renameFile(more) },
      { label: "Download", act: () => downloadFile(more) },
      { label: "Delete…", act: () => deleteFile(more) },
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

function showError(error) {
  if (error.frames.length) addLine("Traceback (most recent call last):", "error");
  showFrames(error.frames);
  showMessage(error);
}

function showMessage({ name, message, hint }) {
  addLine(name + (message ? ": " + clip(message) : ""), "error");
  if (hint) addLine("", "hint").innerHTML = inline(hint);
}

/** Show the lines of a traceback, and with mark, highlight the last one in the editor. */
function showFrames(frames, mark = true) {
  for (const { file, line, text, omitted } of frames) {
    if (omitted) {
      addLine(`  … ${omitted} more calls …`, "error");
      continue;
    }
    const row = addLine("  ", "error");
    const where = `File "${file || "<shell>"}", line ${line}`;
    if (file) row.insertAdjacentHTML("beforeend", `<button class="link" type="button" data-file="${esc(file)}" data-line="${line}">${esc(where)}</button>`);
    else row.append(where);
    if (text) addLine("    " + clip(text), "error");
  }
  const last = frames[frames.length - 1];
  if (mark && last && last.file === space.active) editor.markError(last.line);
}

function clearShell() {
  draw();
  out.textContent = "";
}

/* ---------- the globals pane ---------- */

/** List the names that the program and the shell have created, by kind, as they would look in Python. */
function drawGlobals() {
  const found = session.globals();
  const typeName = text => `<span class="type">${esc(text)}</span>`;
  const section = (title, kind, rows) => (rows.length ? `<h3>${title}</h3><ul class="${kind}">${rows.join("")}</ul>` : "");
  const html = found ? [
    section("Variables", "variables", found.variables.map(({ name, value, type }) => `<li><b>${esc(name)}</b>: ${typeName(type)} = ${esc(value)}</li>`)),
    section("Functions", "functions", found.functions.map(({ name, signature }) => `<li><b>${esc(name)}</b>${signature.map(([text, isType]) => (isType ? typeName(text) : esc(text))).join("")}</li>`)),
    section("Classes", "classes", found.classes.map(({ name }) => `<li><b>${esc(name)}</b></li>`)),
    section("Imported", "imported", found.imported.map(({ name, note }) => `<li><b>${esc(name)}</b> <span class="note">${esc(note)}</span></li>`)),
  ].join("") : "";
  $("#globals").innerHTML = html || `<p>${found ? "No names have been created." : "Run your program to see the names it creates."}</p>`;
}

/* ---------- running programs ---------- */

const stdin = $("#stdin");
let answer = null;   // gives a line to the program that is waiting for one

const session = createSession({
  files,
  onOutput: print,
  onInput: () => new Promise(resolve => {
    draw();
    answer = resolve;
    stdin.value = "";
    stdin.hidden = false;
    stdin.focus();
    atEnd();
  }),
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
 * the last program has stopped, only the newest runs. finish(result) shows more at the end.
 */
async function execute(command, start, clear = false, finish = () => {}) {
  const turn = ++turns;
  session.stop();
  await last;
  if (turn !== turns) return;
  let done;
  last = new Promise(resolve => { done = resolve; });
  if (clear) clearShell();
  command.split("\n").forEach((line, i) => addLine((i ? "... " : ">>> ") + line, "command"));
  editor.clearError();
  showRunning(true);
  let typing = false;
  try {
    const result = await start();
    typing = !stdin.hidden || document.activeElement === document.body;   // where the focus is about to be lost
    stdin.hidden = true;
    answer = null;
    endLine();
    if (result.status === "stopped") addLine("Stopped.", "note");
    if (result.error) showError(result.error);
    else if (result.status === "ok") finish(result);
    drawGlobals();
  } finally {   // even if something above fails, or nothing else could run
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
  drawGlobals();
  clearShell();
  editor.clearError();
  shellInput.focus();
}

$("#reset-button").addEventListener("click", resetShell);

function showRunning(running) {
  $("#stop-button").disabled = !running;
  $("#globals").classList.toggle("old", running);
  $("#shell-prompt").hidden = $("#shell-input").hidden = running;
  if (!running) shellInput.refresh();
  atEnd();
}

function runFile() {
  if ($("#run-button").disabled) return;
  const name = space.active;
  save();
  execute(`%Run ${name}`, () => session.run(name), true);
}

/** Run the tests in the current file, showing each one as it finishes, and then how many passed. */
function testFile() {
  if ($("#test-button").disabled) return;
  const name = space.active;
  let failed = 0, broken = false;
  save();
  execute(`%Test ${name}`, () => session.test(name, result => {
    endLine();
    if (result.error) failed++;
    if (result.loading) broken = true;
    showTest(result, failed === 1);
    atEnd();
  }), true, ({ count }) => {
    if (broken) {
      addLine("1 error, so no tests ran", "failed");
      return;
    }
    if (!count) {
      addLine("", "hint").innerHTML = inline("This file has no tests. A test is a function whose name starts with `test_` (Ex: `def test_double():`).");
      return;
    }
    const passed = count - failed;
    addLine([failed && `${failed} failed`, passed && `${passed} passed`].filter(Boolean).join(", "), failed ? "failed" : "passed total");
  });
}

/** Show whether a test passed, and if it didn't, why. Only the first failure's line is marked in the editor. */
function showTest({ name, error, printed, loading }, mark) {
  addLine(`${error ? "✗" : "✓"} ${name}`, error ? "failed" : "passed");
  if (!error) return;
  showFrames(error.frames, mark);
  if (error.compared) addLine("    " + clip(error.compared), "error");   // lined up with the assert above it
  if (error.message || !error.compared) showMessage(error);
  else if (error.hint) addLine("", "hint").innerHTML = inline(error.hint);
  if (loading && error.name !== "SyntaxError") {
    addLine("", "hint").innerHTML = inline("This happened while loading the file, before any tests ran."
      + (error.name === "AssertionError" ? " Put each `assert` in a test function, and let the Test button call it." : ""));
  }
  if (printed) {
    addLine("It printed:", "note");
    printed.replace(/\n$/, "").split("\n").forEach(line => addLine("  " + clip(line), "printed"));
  }
}

$("#test-button").addEventListener("click", testFile);
$("#run-button").addEventListener("click", runFile);
$("#stop-button").addEventListener("click", () => session.stop());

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

const shellInput = makeEditor($("#shell-input"), "", {
  oneLine: true,
  onEnter: cm => {
    const code = cm.getValue(), { line } = cm.getCursor();
    if (line < cm.lastLine() || needsMore(code)) {
      cm.execCommand("newlineAndIndent");
      atEnd();
      return;
    }
    cm.setValue("");
    recalled = null;
    const command = code.trimEnd();
    if (command && space.history[space.history.length - 1] !== command) {
      space.history = [...space.history, command].slice(-MAX_HISTORY);
      changed();
    }
    execute(command, () => session.shell(command));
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
  else if (!session.isRunning()) shellInput.focus();
});

/* ---------- keys, panes, and help ---------- */

document.addEventListener("keydown", e => {
  if (dialog.open) return;
  const ctrl = (e.ctrlKey || e.metaKey) && !e.altKey;
  if ((e.key === "F5" && !e.ctrlKey && !e.shiftKey) || (ctrl && !e.shiftKey && e.key === "Enter")) runFile();
  else if (ctrl && e.shiftKey && e.key === "Enter") testFile();
  else if (ctrl && !e.shiftKey && e.key.toLowerCase() === "s") {
    unsaved = true;   // so that "Saved" shows, even with nothing new
    showStatus("");
    save();
  } else if (e.ctrlKey && e.key === "c" && session.isRunning() && shell.contains(e.target) && stdin.selectionStart === stdin.selectionEnd && getSelection().isCollapsed) session.stop();
  else return;
  e.preventDefault();
  e.stopPropagation();
}, { capture: true });

/** Let a splitter change the size of a pane, by dragging it or with the arrow keys. */
function makeSplitter(splitter, name, measure, keys) {
  const set = size => {
    index.panes[name] = Math.round(size);
    applyPanes();
    changed();
  };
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

/** Set the panes' sizes. One that hasn't been changed has its default size, from ide.css. */
function applyPanes() {
  for (const name of ["files", "globals", "shell"]) {
    if (name in index.panes) document.body.style.setProperty(`--${name}`, `${index.panes[name]}px`);
    else document.body.style.removeProperty(`--${name}`);
  }
  editor.refresh();
}

function resetLayout() {
  index.panes = {};
  applyPanes();
  changed();
}

const filesPane = $(".files-pane"), shellPane = $(".shell-pane");
makeSplitter($("#files-splitter"), "files", { at: e => e.clientX, size: () => filesPane.offsetWidth }, { ArrowLeft: -20, ArrowRight: 20 });
makeSplitter($("#shell-splitter"), "shell", { at: e => innerHeight - e.clientY, size: () => shellPane.offsetHeight }, { ArrowUp: 20, ArrowDown: -20 });
makeSplitter($("#globals-splitter"), "globals", { at: e => innerWidth - e.clientX, size: () => $(".globals-pane").offsetWidth }, { ArrowLeft: 20, ArrowRight: -20 });

/** On a small screen, show the files or the globals over the editor, or neither (null). */
function showPane(name) {
  for (const pane of ["files", "globals"]) {
    document.body.classList.toggle(`show-${pane}`, pane === name);
    $(`#${pane}-button`).setAttribute("aria-expanded", String(pane === name));
  }
}
for (const pane of ["files", "globals"]) {
  $(`#${pane}-button`).addEventListener("click", () => showPane(document.body.classList.contains(`show-${pane}`) ? null : pane));
}

$("#help-button").addEventListener("click", () => {
  dialog.innerHTML = `<form method="dialog" class="dialog-body">
    <h2>PyTrail IDE</h2>
    <p>Write Python programs and run them in your browser. After a program ends, the Globals pane shows the names
      it created, and you can use them in the shell. A function's local variables aren't shown, since they're gone
      once the function returns. <b>Reset</b> clears the shell and all of these names, but not your files.</p>
    <dl class="shortcuts">
      <dt><kbd>F5</kbd> or <kbd>Ctrl+Enter</kbd></dt><dd>Run the current file</dd>
      <dt><kbd>Ctrl+Shift+Enter</kbd></dt><dd>Run the tests in the current file</dd>
      <dt><kbd>Ctrl+/</kbd></dt><dd>Comment or uncomment the selected lines</dd>
      <dt><kbd>Ctrl+S</kbd></dt><dd>Save now (it also saves as you type)</dd>
      <dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Earlier and later commands, in the shell</dd>
      <dt>Drag a tab</dt><dd>Move it (or <kbd>Shift+←</kbd> and <kbd>Shift+→</kbd> on the tab)</dd>
      <dt><kbd>Shift+Enter</kbd></dt><dd>Start a new line in the shell</dd>
      <dt>Drag a divider</dt><dd>Change the size of a pane (<b>Reset layout</b>, below, undoes this)</dd>
    </dl>
    <p><b>Test</b> calls each function in the current file whose name starts with <code>test_</code>, like pytest, and
      shows which ones pass. You can import <code>approx</code>, <code>raises</code>, and
      <code>mark.parametrize</code> from <code>pytest</code>, but it has no fixtures.</p>
    <p><b>Your files are saved only in this browser, on this computer.</b> Clearing the browser's data erases them,
      and so does closing a private window. To keep a copy, or to move them to another computer, download them from
      the workspace menu in the Files pane.</p>
    <p>PyTrail runs most of the Python in a first course, with some differences:</p>
    <ul>
      <li>There is no <code>match</code>, <code>:=</code>, <code>nonlocal</code>, <code>eval()</code>, or <code>help()</code>.</li>
      <li>Only some modules are available. Missing ones include <code>dataclasses</code>, <code>typing</code>, and
        <code>os</code>, and <code>csv</code> has only <code>reader</code>.</li>
      <li>Some decimals print or round differently: <code>0.1 + 0.2</code> shows <code>0.3</code>, and
        <code>round(2.675, 2)</code> gives <code>2.68</code>.</li>
      <li><code>random.seed()</code> works, but gives a different sequence of numbers.</li>
    </ul>
    <div class="row"><button class="btn primary" value="close">Close</button>
      <button class="btn" id="layout-button" value="layout" title="Return the panes to their original sizes">Reset layout</button></div>
  </form>`;
  $("#layout-button").addEventListener("click", resetLayout);
  dialog.showModal();
});

/* ---------- start ---------- */

for (const svg of document.querySelectorAll("[data-indy]")) svg.outerHTML = INDY;
applyPanes();
drawGlobals();
openFile(space.active in files ? space.active : space.tabs[0] || null);
showStatus("");
Py.load().catch(() => { /* reported when the student first runs something */ });
