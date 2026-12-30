/* Shared by PyTrail's pages: small helpers, the code editor, downloads, and the light/dark button. Load it
 * after CodeMirror and before the page's own script. */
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

/**
 * Set up a button that erases something. Erasing takes typing a word, not just a second click, so it can't happen
 * by accident. The elements' ids are the prefix and then -button, -confirm, -word, -yes, and -no.
 */
function confirmErase(prefix, root, erase) {
  const [button, confirm, word, yes, no] = ["button", "confirm", "word", "yes", "no"].map(part => $(`#${prefix}-${part}`, root));
  const typed = () => word.value.trim().toLowerCase() === "erase";
  button.addEventListener("click", () => {
    confirm.hidden = false;
    word.focus();
  });
  word.addEventListener("input", () => { yes.disabled = !typed(); });
  word.addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    e.preventDefault();   // Enter would submit the form, which closes the dialog
    if (typed()) yes.click();
  });
  no.addEventListener("click", () => {
    confirm.hidden = true;
    word.value = "";
    yes.disabled = true;
  });
  yes.addEventListener("click", () => { if (typed()) erase(); });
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

/* ---------- theme ---------- */

// The page follows the system's light or dark setting until the student picks one with this button
const THEME = "pytrail-theme";
const SUN = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
  <circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>`;
const MOON = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
  <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>`;
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function isDark() {
  const chosen = document.documentElement.dataset.theme;
  return chosen ? chosen === "dark" : systemDark.matches;
}

function paintThemeButton() {
  const button = $("#theme-button");
  const label = isDark() ? "Switch to the light theme" : "Switch to the dark theme";
  button.innerHTML = isDark() ? SUN : MOON;
  button.title = label;
  button.setAttribute("aria-label", label);
}

$("#theme-button").addEventListener("click", () => {
  const theme = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME, theme); } catch (e) { /* the choice lasts until the page is closed */ }
  paintThemeButton();
});
systemDark.addEventListener("change", paintThemeButton);
paintThemeButton();

/* ---------- labs ---------- */

// Each page's tab has a name, so that a lab's links between the two return to the same tab instead of opening more.
// This is when the page is shown, not only loaded, since the Back button can bring back a page as it was.
addEventListener("pageshow", () => { window.name = document.body.classList.contains("ide") ? "pytrail-ide" : "pytrail-app"; });
