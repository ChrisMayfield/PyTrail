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
// Modules a student's file could hide by having the same name
const MODULES = ["collections", "copy", "csv", "datetime", "json", "math", "operator", "pytest", "random", "re", "string", "sys", "time"];

/* ---------- saved files ---------- */

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
}

function newSpace() {
  return { files: { "main.py": "" }, tabs: ["main.py"], active: "main.py", cursors: {}, history: [] };
}

let index = read(STORE);
if (!index) {
  const id = Date.now().toString(36);
  index = { format: FORMAT, current: id, spaces: [{ id, name: "My files" }], panes: {} };
}
const spaceKey = () => `${STORE}:${index.current}`;
const space = Object.assign(newSpace(), read(spaceKey()));
const files = space.files;   // always this same object, since the session reads and writes it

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

function save() {
  clearTimeout(saveTimer);
  if (!unsaved) return;
  keepCursor();
  const text = JSON.stringify(space);
  try {
    let size = text.length;
    for (const { id } of index.spaces) if (id !== index.current) size += (localStorage.getItem(`${STORE}:${id}`) || "").length;
    if (size > MAX_SAVED) {
      showStatus("Not saved: your files are too big. Delete some to make room.", true);
      return;
    }
    localStorage.setItem(spaceKey(), text);
    localStorage.setItem(STORE, JSON.stringify(index));
    unsaved = false;
    showStatus("Saved");
  } catch (e) {
    showStatus("Not saved: the browser's storage is full or turned off.", true);
  }
}

addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); });

// Another browser tab saved this workspace, so show its version instead of overwriting it later
addEventListener("storage", e => {
  if (e.key !== spaceKey() || !e.newValue) return;
  const theirs = read(e.key);
  if (!theirs) return;
  clearTimeout(saveTimer);
  unsaved = false;
  for (const name of Object.keys(files)) if (!(name in theirs.files)) delete files[name];
  Object.assign(files, theirs.files);
  space.history = theirs.history;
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
  document.body.classList.remove("show-files");
  $("#files-button").setAttribute("aria-expanded", "false");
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
  $("#tabs").innerHTML = space.tabs.map(name => `<div class="tab${name === space.active ? " current" : ""}">
    <button class="tab-name" type="button" data-open="${esc(name)}"${name === space.active ? ' aria-current="true"' : ""}>${esc(name)}</button>
    <button class="tab-close" type="button" data-close="${esc(name)}" aria-label="Close ${esc(name)}" title="Close">×</button></div>`).join("");
  const current = $("#tabs .current");
  if (current) current.scrollIntoView({ block: "nearest", inline: "nearest" });
  $("#run-button").disabled = space.active === null || !isPython(space.active);
}

/* ---------- making, renaming, and deleting files ---------- */

const dialog = $("#dialog");
dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });

/**
 * Ask for a name, or just for confirmation if there's no label. Resolves to the name (or true), or to null if
 * canceled. check(text) returns { error } to refuse a name, or { note } to say something about it.
 */
function ask({ title, text = "", label = "", value = "", button, danger = false, check = () => ({}) }) {
  dialog.innerHTML = `<form method="dialog" class="dialog-body">
    <h2>${esc(title)}</h2>
    ${text ? `<p>${inline(text)}</p>` : ""}
    ${label ? `<div class="field"><label for="ask-name">${esc(label)}</label>
      <input id="ask-name" type="text" value="${esc(value)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="ask-note">
      <span class="help" id="ask-note" role="status"></span></div>` : ""}
    <div class="row"><button class="btn ${danger ? "danger" : "primary"}" id="ask-yes" value="yes">${esc(button)}</button>
      <button class="btn" id="ask-no" type="button">Cancel</button></div>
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
    input.setSelectionRange(0, value.lastIndexOf(".") > 0 ? value.lastIndexOf(".") : value.length);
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
  const typed = await ask({ title: "Rename file", label: "New name", value: old, button: "Rename", check: text => checkName(text, old) });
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

const menu = $("#file-menu");
let menuFor = null;   // the button that opened the menu

function closeMenu() {
  if (menu.hidden) return;
  menu.hidden = true;
  if (menu.contains(document.activeElement) && menuFor.isConnected) menuFor.focus();
}

function openMenu(button) {
  const name = button.dataset.more;
  menuFor = button;
  menu.innerHTML = '<button type="button" role="menuitem">Rename…</button><button type="button" role="menuitem">Delete…</button>';
  const [rename, remove] = menu.children;
  rename.addEventListener("click", () => { closeMenu(); renameFile(name); });
  remove.addEventListener("click", () => { closeMenu(); deleteFile(name); });
  menu.hidden = false;
  const at = button.getBoundingClientRect();
  menu.style.left = `${Math.min(at.left, innerWidth - menu.offsetWidth - 8)}px`;
  menu.style.top = `${Math.min(at.bottom, innerHeight - menu.offsetHeight - 8)}px`;
  rename.focus();
}

menu.addEventListener("keydown", e => {
  const items = [...menu.children], step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
  if (step) {
    e.preventDefault();
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  } else if (e.key === "Escape" || e.key === "Tab") {
    e.preventDefault();
    closeMenu();
  }
});

document.addEventListener("click", e => {
  const button = e.target.closest("[data-open], [data-more], [data-close], [data-line]");
  if (!button || !button.dataset.more || !menu.hidden) closeMenu();
  if (!button) return;
  const { open, more, close, line, file } = button.dataset;
  if (open) openFile(open);
  else if (close) closeTab(close);
  else if (line) goTo(file, Number(line));
  else openMenu(button);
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
    const last = lines.pop();
    tail.dataset.text = last;
    tail.textContent = clip(last);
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

function showError({ name, message, frames, hint }) {
  if (frames.length) addLine("Traceback (most recent call last):", "error");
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
  addLine(name + (message ? ": " + clip(message) : ""), "error");
  if (hint) addLine("", "hint").innerHTML = inline(hint);
  const last = frames[frames.length - 1];
  if (last && last.file === space.active) editor.markError(last.line);
}

$("#clear-button").addEventListener("click", () => {
  draw();
  out.textContent = "";
  if (!session.isRunning()) shellInput.focus();
});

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
  print(line + "\n");
  draw();
  give(line);
});

let last = Promise.resolve();   // settled when the code that is running ends
let turns = 0;

/** Stop whatever is running, then run something else. If asked again before it starts, only the newest runs. */
async function execute(command, start) {
  const turn = ++turns;
  session.stop();
  await last;
  if (turn !== turns) return;
  let done;
  last = new Promise(resolve => { done = resolve; });
  command.split("\n").forEach((line, i) => addLine((i ? "... " : ">>> ") + line, "command"));
  editor.clearError();
  showRunning(true);
  const result = await start();
  const typing = !stdin.hidden || document.activeElement === document.body;   // where the focus is about to be lost
  stdin.hidden = true;
  answer = null;
  endLine();
  if (result.status === "stopped") addLine("Stopped.", "note");
  if (result.error) showError(result.error);
  showRunning(false);
  if (typing) shellInput.focus();
  atEnd();
  done();
}

function showRunning(running) {
  $("#stop-button").disabled = !running;
  $("#shell-prompt").hidden = $("#shell-input").hidden = running;
  if (!running) shellInput.refresh();
  atEnd();
}

function runFile() {
  if ($("#run-button").disabled) return;
  const name = space.active;
  save();
  execute(`%Run ${name}`, () => session.run(name));
}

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
  if ((e.key === "F5" && !e.ctrlKey && !e.shiftKey) || (ctrl && e.key === "Enter")) runFile();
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

function applyPanes() {
  for (const [name, size] of Object.entries(index.panes)) document.body.style.setProperty(`--${name}`, `${size}px`);
  editor.refresh();
}

const filesPane = $(".files-pane"), shellPane = $(".shell-pane");
makeSplitter($("#files-splitter"), "files", { at: e => e.clientX, size: () => filesPane.offsetWidth }, { ArrowLeft: -20, ArrowRight: 20 });
makeSplitter($("#shell-splitter"), "shell", { at: e => innerHeight - e.clientY, size: () => shellPane.offsetHeight }, { ArrowUp: 20, ArrowDown: -20 });

$("#files-button").addEventListener("click", () => {
  const open = document.body.classList.toggle("show-files");
  $("#files-button").setAttribute("aria-expanded", String(open));
});

$("#help-button").addEventListener("click", () => {
  dialog.innerHTML = `<form method="dialog" class="dialog-body">
    <h2>PyTrail IDE</h2>
    <p>Write Python programs and run them in your browser. After a program ends, use the shell to try out its
      variables and functions.</p>
    <dl class="shortcuts">
      <dt><kbd>F5</kbd> or <kbd>Ctrl+Enter</kbd></dt><dd>Run the current file</dd>
      <dt><kbd>Ctrl+/</kbd></dt><dd>Comment or uncomment the selected lines</dd>
      <dt><kbd>Ctrl+S</kbd></dt><dd>Save now (it also saves as you type)</dd>
      <dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Earlier and later commands, in the shell</dd>
      <dt><kbd>Shift+Enter</kbd></dt><dd>Start a new line in the shell</dd>
    </dl>
    <p><b>Your files are saved only in this browser, on this computer.</b> Clearing the browser's data erases them,
      and so does closing a private window.</p>
    <p>PyTrail runs most of the Python in a first course, with some differences:</p>
    <ul>
      <li>There is no <code>match</code>, <code>:=</code>, <code>nonlocal</code>, <code>eval()</code>, or <code>help()</code>.</li>
      <li>Only some modules are available. Missing ones include <code>dataclasses</code>, <code>typing</code>, and
        <code>os</code>, and <code>csv</code> has only <code>reader</code>.</li>
      <li>Some decimals print differently: <code>0.1 + 0.2</code> shows <code>0.3</code>.</li>
    </ul>
    <div class="row"><button class="btn primary" value="close">Close</button></div>
  </form>`;
  dialog.showModal();
});

/* ---------- start ---------- */

for (const svg of document.querySelectorAll("[data-indy]")) svg.outerHTML = INDY;
applyPanes();
openFile(space.active in files ? space.active : space.tabs[0] || null);
showStatus("");
Py.load().catch(() => { /* reported when the student first runs something */ });
