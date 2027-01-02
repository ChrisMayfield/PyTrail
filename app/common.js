/* Shared by PyTrail's pages: small helpers, the code editor, downloads, questions, menus, the account menu, and the status of
 * syncing. Load it after CodeMirror and before the page's own script. */
"use strict";

const APP_VERSION = document.body.dataset.version;   // build.py sets it in each page, from CHANGELOG.md

const INDY = `<svg viewBox="0 0 48 48" aria-hidden="true"><title>Indy, your trail guide</title>
  <g fill="none" stroke-linecap="round">
    <path d="M8 40 C8 35.5 40 35.5 40 39" stroke="var(--snake-dark)" stroke-width="5.5"/>
    <path d="M8 40 C8 35.5 40 35.5 40 39" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="0.1 4" stroke-dashoffset="2"/>
    <path d="M13 34 C13 30.5 26 29.5 30 31" stroke="var(--snake-dark)" stroke-width="5"/>
    <path d="M13 34 C13 30.5 26 29.5 30 31" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="0.1 4" stroke-dashoffset="2"/>
    <path d="M40 39 C40 36.5 37 35 35 34" stroke="var(--snake)" stroke-width="5.2"/>
    <path d="M40 39 C40 36.5 37 35 35 34" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="0.1 4" stroke-dashoffset="2"/>
    <path d="M38 45.2 C42 44.8 44.5 44 46.5 42" stroke="var(--snake)" stroke-width="3"/>
    <path d="M38 45.2 C28 46.8 9 46 8 40" stroke="var(--snake)" stroke-width="5.5"/>
    <path d="M38 45.2 C28 46.8 9 46 8 40" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="0.1 4" stroke-dashoffset="2"/>
    <path d="M35 34 C35 38.5 13 38.5 13 34" stroke="var(--snake)" stroke-width="5"/>
    <path d="M35 34 C35 38.5 13 38.5 13 34" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="0.1 4" stroke-dashoffset="2"/>
    <path d="M30 31 C35 27 18 24 22 16 C24 12 27 13 27 13" stroke="var(--snake)" stroke-width="5"/>
    <path d="M30 31 C35 27 18 24 22 16 C24 12 27 13 27 13" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="0.1 4" stroke-dashoffset="2"/>
  </g>
  <ellipse cx="27" cy="11" rx="7" ry="5.5" fill="var(--snake)"/>
  <circle cx="29" cy="9.5" r="2.1" fill="#fff"/><circle cx="29.6" cy="9.6" r="1.1" fill="#1D1A24"/>
  <path d="M33.5 12.5 l3.4 1.3 m-3.4 -1.3 l2.3 2.6" stroke="var(--bad)" stroke-width="1.2" stroke-linecap="round" fill="none"/>
</svg>`;

const CLOSE_X = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2"
  stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;

/* ---------- small helpers ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;   // Ex: "1 level" or "2 levels"

/**
 * Text with `code` in backticks, as HTML. The checks mark values with \x02 and \x03 instead, since a value
 * may hold a backtick; those keep every space (Ex: two spaces between words).
 */
const inline = s => s.split(/\x02([^\x03]*)\x03/).map((part, i) => (i % 2 ? `<code class="value">${esc(part)}</code>`
  : esc(part).replace(/`([^`]+)`/g, "<code>$1</code>"))).join("");

/** Save a file on the student's computer, from text or bytes. */
function download(name, data, type = "application/json") {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Close a dialog when its backdrop is clicked, but not at the end of a drag that began inside it (Ex: selecting text). */
function closeFromBackdrop(dialog) {
  let pressed = false;   // a click on the backdrop lands on the dialog itself; its content fills it everywhere else
  dialog.addEventListener("pointerdown", e => { pressed = e.target === dialog; });
  dialog.addEventListener("click", e => { if (pressed && e.target === dialog) dialog.close(); });
}

/* ---------- the code editor ---------- */

/** Backspace in the spaces that indent a line deletes back to the previous tab stop (one level). */
function unindent(cm) {
  if (cm.somethingSelected() || cm.listSelections().length > 1) return CodeMirror.Pass;
  const { line, ch } = cm.getCursor();
  if (ch === 0 || /[^ ]/.test(cm.getLine(line).slice(0, ch))) return CodeMirror.Pass;
  cm.replaceRange("", { line, ch: Math.floor((ch - 1) / 4) * 4 }, { line, ch });
}

/**
 * Make a Python editor inside an element.
 *
 * With oneLine, it has no line numbers, and Enter calls onEnter(editor) instead of starting a new line. onChange
 * gets the code after each change. The editor's markError(line) highlights a line until the next change, or
 * until clearError(). markLine(line) highlights the current line of a program that is paused, or none if it's null.
 */
function makeEditor(host, value, { oneLine = false, onChange = () => {}, onEnter = () => {} } = {}) {
  const cm = CodeMirror(host, {
    value,
    mode: "python",
    theme: "pytrail",
    lineNumbers: !oneLine,
    indentUnit: 4,
    tabSize: 4,
    indentWithTabs: false,
    matchBrackets: true,
    viewportMargin: Infinity,
    extraKeys: {
      Tab: c => (c.somethingSelected() ? c.indentSelection("add") : c.replaceSelection("    ", "end")),
      "Shift-Tab": "indentLess",
      Backspace: unindent,
      Enter: oneLine ? c => onEnter(c) : "newlineAndIndent",
    },
  });
  let marked = null, current = null;
  cm.markLine = line => {
    if (current) cm.removeLineClass(current, "background", "current-line");
    current = line === null ? null : cm.getLineHandle(line - 1);
    if (current) cm.addLineClass(current, "background", "current-line");
  };
  cm.clearError = () => {
    if (marked !== null) { cm.removeLineClass(marked, "background", "error-line"); marked = null; }
  };
  cm.on("change", () => {
    cm.clearError();
    onChange(cm.getValue());
  });
  cm.markError = line => {
    if (line === null || line === undefined) return;
    marked = cm.getLineHandle(line - 1);
    if (marked) cm.addLineClass(marked, "background", "error-line");
  };
  return cm;
}

/* ---------- questions ---------- */

/**
 * Ask for a name, or just for confirmation if there's no label. Resolves to the name (or true), or to null if
 * canceled. check(text) returns { error } to refuse a name, or { note } to say something about it. With stem,
 * a file name's extension isn't selected, so that typing replaces only the part before it. With only, there's
 * no Cancel button.
 */
function ask({ title, text = "", label = "", value = "", stem = false, button, other = "", danger = false, only = false, check = () => ({}) }) {
  dialog.innerHTML = `<form method="dialog" class="dialog-body">
    <h2>${esc(title)}</h2>
    ${text ? text.split("\n").map(part => `<p>${inline(part)}</p>`).join("") : ""}
    ${label ? `<div class="field"><label for="ask-name">${esc(label)}</label>
      <input id="ask-name" type="text" value="${esc(value)}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="ask-note">
      <span class="help" id="ask-note" role="status"></span></div>` : ""}
    <div class="row"><button class="btn ${danger ? "danger" : "primary"}" id="ask-yes" value="yes">${esc(button)}</button>
      ${other ? `<button class="btn" value="other">${esc(other)}</button>` : ""}
      <button class="btn" id="ask-no" type="button"${only ? " hidden" : ""}>Cancel</button></div>
  </form>`;
  const input = $("#ask-name", dialog), yes = $("#ask-yes", dialog);
  const look = () => {
    const { error, note } = check(input.value);
    $("#ask-note", dialog).textContent = error || note || "";
    yes.disabled = error !== undefined;
  };
  $("#ask-no", dialog).addEventListener("click", () => dialog.close());
  // Check the name again, since syncing may have added something with that name after it was typed
  if (input) $("form", dialog).addEventListener("submit", e => {
    look();
    if (e.submitter === yes && yes.disabled) e.preventDefault();
  });
  dialog.returnValue = "";
  dialog.showModal();
  if (input) {
    input.addEventListener("input", look);
    look();
    input.focus();
    input.setSelectionRange(0, stem && value.lastIndexOf(".") > 0 ? value.lastIndexOf(".") : value.length);
  }
  return new Promise(resolve => dialog.addEventListener("close", () => {
    resolve(dialog.returnValue === "yes" ? (input ? input.value : true) : dialog.returnValue === "other" ? false : null);
  }, { once: true }));
}

/* ---------- theme ---------- */

// The page follows the system's light or dark setting until the student picks one in the account menu
const THEME = "pytrail-theme";
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function isDark() {
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === "dark" : systemDark.matches;
}

function switchTheme() {
  const theme = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME, theme); } catch (e) { /* the choice lasts until the page is closed */ }
}

/* ---------- menus ---------- */

const menu = $("#menu");
let menuFor = null;       // the button that opened the menu
let reclicked = false;    // whether the click being handled was on that button, which only closes the menu

function closeMenu() {
  if (menu.hidden) return;
  menu.hidden = true;
  if (menu.contains(document.activeElement) && menuFor.isConnected) menuFor.focus();
}

/** Open a menu under a button. Each item is { label, act, checked, icon, tag, note }, or null for a line between items. */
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
    if (item.note) choice.insertAdjacentHTML("beforeend", `<span class="menu-note">${esc(item.note)}</span>`);
    if (item.icon) choice.insertAdjacentHTML("afterbegin", item.icon);
    choice.setAttribute("role", item.checked === undefined ? "menuitem" : "menuitemradio");
    if (item.checked !== undefined) choice.setAttribute("aria-checked", String(item.checked));
    choice.addEventListener("click", () => { closeMenu(); item.act(); });
    menu.append(choice);
  }
  menu.hidden = false;
  const at = button.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(at.left, document.documentElement.clientWidth - menu.offsetWidth - 8))}px`;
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

// Each page's own listener for clicks comes after this one
document.addEventListener("click", e => {
  reclicked = !menu.hidden && menuFor.contains(e.target);
  if (!menu.contains(e.target)) closeMenu();
  if (e.target.closest("#account-button") && !reclicked) openAccountMenu();
});

/* ---------- the account menu ---------- */

const lineIcon = shapes => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
const MENU_ICONS = {
  person: lineIcon('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'),
  signedIn: lineIcon('<g fill="currentColor" stroke="none"><circle cx="12" cy="7.5" r="4.7"/><path d="M3.5 21.5c.8-5 4.2-7.3 8.5-7.3s7.7 2.3 8.5 7.3z"/></g>'),
  data: lineIcon('<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'),
  sun: lineIcon('<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>'),
  moon: lineIcon('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
  panes: lineIcon('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M9 14h12"/>'),
  save: lineIcon('<path d="M4 5a1 1 0 0 1 1-1h11l4 4v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM8 4v5h7V4M8 20v-6h8v6"/>'),
  files: lineIcon('<path d="M3 18.5v-13a1 1 0 0 1 1-1h5l2.5 3H20a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>'),
  globals: lineIcon('<path d="M9 4H8a2 2 0 0 0-2 2v3.5L3.5 12 6 14.5V18a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v3.5l2.5 2.5-2.5 2.5V18a2 2 0 0 1-2 2h-1"/>'),
  help: lineIcon('<circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.8 2.8 0 1 1 4 2.6c-.9.4-1.3.9-1.3 1.9M12 17v.1"/>'),
  leave: lineIcon('<path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8M10 12h10M16.5 8l4 4-4 4"/>'),
  sync: lineIcon('<path d="M20 11a8 8 0 0 0-14.5-3.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14.5 3.5L20 15M20 20v-5h-5"/>'),
  sparkle: lineIcon('<path d="M11 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4"/>'),
};
const GOOGLE_LOGO = `<svg viewBox="0 0 48 48" aria-hidden="true">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
const inIde = document.body.classList.contains("ide");

/** Go to one of the app's pages, such as "#/data", in the same tab. The IDE keeps unsaved text when the student leaves. */
function goToApp(hash) {
  location.href = inIde ? `./${hash}` : hash;
}

function openAccountMenu() {
  const account = Google.account(), { kind } = Google.status();
  openMenu($("#account-button"), [
    ...(kind === "click" ? [{ label: "Resume syncing", icon: MENU_ICONS.sync, act: resumeSync }] : []),
    ...(kind === "error" ? [{ label: "Not synced", note: "See why on the Your data page", icon: MENU_ICONS.sync, act: () => goToApp("#/data/google") }] : []),
    ...(account ? [{ label: account.name || "Google account", note: account.email, icon: MENU_ICONS.signedIn, act: () => goToApp("#/data/google") }, null] : []),
    ...(!account && Google.isAvailable ? [{ label: "Sign in with Google", icon: GOOGLE_LOGO, act: () => goToApp("#/data/google") }, null] : []),
    { label: "Your data", icon: MENU_ICONS.data, act: () => goToApp("#/data") },
    { label: "What's new", icon: MENU_ICONS.sparkle, act: () => goToApp("#/changelog") },
    { label: isDark() ? "Light mode" : "Dark mode", icon: isDark() ? MENU_ICONS.sun : MENU_ICONS.moon, act: switchTheme },
    ...(inIde ? [{ label: "Reset layout", icon: MENU_ICONS.panes, act: resetLayout }] : []),
    ...(account ? [null, { label: "Sign out…", icon: MENU_ICONS.leave, act: () => goToApp("#/data/sign-out") }] : []),
  ]);
}

/** Show the account's picture in its button, or a filled person if it has none, or an outline if nobody is signed in. */
function drawAccountButton() {
  const button = $("#account-button"), account = Google.account();
  button.innerHTML = account ? MENU_ICONS.signedIn : MENU_ICONS.person;
  if (!account || !account.picture) return;
  const picture = new Image();
  picture.alt = "";
  picture.referrerPolicy = "no-referrer";   // Google's server refuses some requests that say where they're from
  picture.onload = () => button.replaceChildren(picture);
  picture.src = account.picture;
}

/* ---------- the status of syncing ---------- */

const SYNC_CLOSED = "pytrail-sync-closed";   // in sessionStorage, if the student closed the line about syncing
let resumeProblem = "";                      // why the last try to resume failed

/** Name the copies of files that changed on two devices, as a list of HTML. */
const copyNames = copies => copies.map(({ space, file, copy }) => `<code>${esc(file)}</code> and <code>${esc(copy)}</code> in ${esc(space)}`);

async function resumeSync() {
  resumeProblem = "";
  try { await Google.resume(); } catch (e) { resumeProblem = e.message; }
  drawSync();
}

/**
 * Show whether syncing needs attention: a mark on the account button, and if a click is needed at the start of a visit, a
 * line under the header until it's closed. In the IDE, also name the copies of files that changed on two devices.
 */
function drawSync() {
  const button = $("#account-button"), bar = $("#sync-bar"), { kind, text, isStart } = Google.status(), copies = inIde ? Google.copies() : [];
  const label = kind ? `Your data and settings. Not synced: ${text}` : "Your data and settings";
  button.classList.toggle("notice", !!kind);
  button.title = label;
  button.setAttribute("aria-label", label);
  let isClosed = false;
  try {
    if (!kind) sessionStorage.removeItem(SYNC_CLOSED);
    isClosed = !!sessionStorage.getItem(SYNC_CLOSED);
  } catch (e) { /* the browser's storage is turned off */ }
  if (kind !== "click") resumeProblem = "";
  const paused = kind === "click" && (resumeProblem || (isStart && !isClosed));
  const html = (paused ? `<p>${esc(resumeProblem || "Syncing is paused, because Google gives PyTrail access for only about an hour at a time. Your work is still saved in this browser.")}
      <button class="btn small" type="button" data-sync="resume">Resume syncing</button>
      <button class="close-x" type="button" data-sync="close" aria-label="Close" title="Close">${CLOSE_X}</button></p>` : "")
    + (copies.length ? `<p>${copies.length === 1 ? "A file" : "Some files"} changed on two devices, so you have both versions:
      ${copyNames(copies).join("; ")}.
      <button class="btn small" type="button" data-sync="copies">OK</button></p>` : "");
  if (bar.dataset.html === html) return;   // so that a button isn't replaced while it's being clicked
  bar.dataset.html = html;
  bar.innerHTML = html;
  bar.hidden = !html;
}

$("#sync-bar").addEventListener("click", e => {
  const button = e.target.closest("[data-sync]");
  if (!button) return;
  if (button.dataset.sync === "resume") resumeSync();
  if (button.dataset.sync === "copies") Google.clearCopies();
  if (button.dataset.sync === "close") {
    resumeProblem = "";
    try { sessionStorage.setItem(SYNC_CLOSED, "yes"); } catch (err) { /* it's closed until the next page */ }
  }
  drawSync();
});

/* ---------- counting ---------- */

const COUNTED = "pytrail-month";   // the last month when this browser was counted (Ex: 2027-01)

/**
 * Count this browser once in each calendar month, to estimate how many people use PyTrail. GoatCounter gets only the
 * event's name. Without no_session, it would count computers of the same kind on one school's network as one visitor.
 */
function countBrowser(now = new Date()) {
  const counter = window.goatcounter;
  if (!counter || !counter.count) return;   // blocked, or removed from a fork
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  try {
    if (counter.filter() || localStorage.getItem(COUNTED) === month) return;   // filter() is for localhost and others
    localStorage.setItem(COUNTED, month);
  } catch (e) { return; }   // it can't be remembered, so every page would count
  counter.count({ path: "browser-active", title: "Monthly active browsers", event: true, no_session: true });
}

/** Count a Google account the first time that it's used with PyTrail, which is when it has no files yet. */
function countAccount() {
  const counter = window.goatcounter;
  if (counter && counter.count && !counter.filter()) counter.count({ path: "account-new", title: "New Google accounts", event: true, no_session: true });
}

addEventListener("load", () => countBrowser());   // which waits for GoatCounter's script

/* ---------- labs ---------- */

// Each page's tab has a name, so that a lab's links between the two return to the same tab instead of opening more.
// This is when the page is shown, not only loaded, since the Back button can bring back a page as it was.
addEventListener("pageshow", () => { window.name = inIde ? "pytrail-ide" : "pytrail-app"; });
