/* PyTrail: levels come from levels.js (built by build.py), Python runs through
 * python.js, and common.js has what the app's pages share. */
"use strict";

const APP = "pytrail";
const STORE = "pytrail";
const SALT = "cs149:pytrail:v1";   // must match the autograder
const SHOW_AFTER = 3;        // different wrong answers before "Show me" appears
const IDLE_MS = 60000;       // the clock stops after this long without typing, clicking, or scrolling
const WIDE_TOOL = 40;        // characters in a toolbox line that won't fit half of a printed page
const MAX_ATTEMPTS = 20;     // attempts kept per level
const MAX_ANSWER = 2000;     // characters kept per answer
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAVE_MS = 500;         // how long after the last key to save an answer that is being typed
const ASK_AFTER = 3;         // finished levels before a message says, once, where the work is saved
const WIDE_CHARS = 10;       // characters of code past the editor's edge before the task goes under the lesson

const LEVELS = [];
CHAPTERS.forEach((chapter, ci) => chapter.levels.forEach((level, li) => {
  level.chapter = chapter;
  level.ci = ci;
  level.li = li;
  level.n = LEVELS.length;
  LEVELS.push(level);
}));
const BY_ID = Object.fromEntries(LEVELS.map(level => [level.id, level]));
// Renamed levels list their old ids, so saved progress and progress files can follow them
const RENAMED = Object.fromEntries(LEVELS.flatMap(level => (level.formerly || []).map(old => [old, level.id])));
const FORMAT = 3;   // of the saved progress; migrate() brings older saves up to date

const PRAISE = ["Nice work!", "That's it!", "Exactly right.", "Well done!", "Correct!", "You've got it."];

/* ---------- saved progress ---------- */

const iso = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");
const today = () => Sync.dayOf(Date.now());

function freshState() {
  return { app: APP, format: FORMAT, install: randomId(), created: iso(), student: { name: "", email: "" }, student_at: 0, current: null, current_at: 0, levels: {}, days: [], active_ms: 0, loads: [], emails: [], asked: false, erased: 0, account: "" };
}

/**
 * An email address in the form used for comparing: trimmed and lowercase. (@jmu.edu and @dukes.jmu.edu
 * stay different, since faculty have one and students the other.)
 */
const sameEmail = email => String(email || "").trim().toLowerCase();

/**
 * Undo a rewrite made before format 2, which saved the source of a loaded file with @jmu.edu changed to
 * @dukes.jmu.edu. A source x@dukes.jmu.edu goes back to x@jmu.edu when the student's own emails include
 * x@jmu.edu and never x@dukes.jmu.edu, which can't happen for a student who always used @dukes.jmu.edu.
 */
function unaliasLoads(loads, emails) {
  const own = new Set(emails.map(sameEmail));
  for (const source of loads) {
    const m = /^(.+)@dukes\.jmu\.edu$/.exec(String(source && source.email || ""));
    if (m && own.has(`${m[1]}@jmu.edu`) && !own.has(source.email)) source.email = `${m[1]}@jmu.edu`;
  }
}

/**
 * Bring saved progress up to date: fill in any missing fields, and move the records of renamed levels
 * to their new ids. A future change to the saved format adds a step here and raises FORMAT.
 */
function migrate(saved) {
  const from = Number.isInteger(saved.format) ? saved.format : 1;
  saved = Object.assign(freshState(), saved);
  if (from < 2) unaliasLoads(saved.loads, [saved.student && saved.student.email, ...saved.emails.map(e => e.email)]);
  saved.student = Object.assign({ name: "", email: "" }, saved.student);
  for (const [old, id] of Object.entries(RENAMED)) {
    if (saved.levels[old] && !saved.levels[id]) saved.levels[id] = saved.levels[old];
    delete saved.levels[old];
  }
  if (RENAMED[saved.current]) saved.current = RENAMED[saved.current];
  if (from < 3) for (const r of Object.values(saved.levels)) r.draft_at = 0;   // when the answer was edited, which wasn't saved
  saved.format = FORMAT;
  return saved;
}

let stored = false;      // whether this page has read or written its progress in localStorage
let storedText = null;   // what it last read or wrote, to notice when another tab writes something else
let storedMs = 0;        // the total active time in that

function loadState() {
  try {
    const text = localStorage.getItem(STORE), saved = JSON.parse(text);
    if (saved && saved.app === APP) {
      stored = true;
      storedText = text;
      storedMs = saved.active_ms || 0;
      return migrate(saved);
    }
  } catch (e) { /* no saved progress */ }
  return freshState();
}

let state = loadState();

let saveTimer = null;

/** Save soon, while an answer is being typed. */
function saveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, SAVE_MS);
}

function save() {
  clearTimeout(saveTimer);
  try {
    const text = localStorage.getItem(STORE);
    // Progress that vanished since this page last read or wrote it was cleared outside the app
    // (Ex: the browser's site data was cleared), so start over instead of writing it back
    if (stored && text === null) {
      state = freshState();
      stored = false;
      return;
    }
    if (text !== storedText) mergeStored(text);   // another tab wrote it
    const merged = JSON.stringify(state);
    localStorage.setItem(STORE, merged);
    stored = true;
    storedText = merged;
    storedMs = state.active_ms;
    noteChange();
  } catch (e) { /* private window or storage full */ }
}

/** The saved progress without the times that change every second, which aren't worth syncing by themselves. */
const withoutTimes = text => (text || "").replace(/"active_ms":\d+/g, "");
const countFinished = () => Object.values(state.levels).filter(r => r.finished).length;
let noted = withoutTimes(storedText), notedFinished = countFinished();

/** If someone is signed in, sync after a change, and sooner if a level was finished. */
function noteChange() {
  if (!Google.account()) return;
  const text = withoutTimes(storedText), finished = countFinished();
  if (text !== noted) Google.changed(finished > notedFinished);
  noted = text;
  notedFinished = finished;
}

/** Merge what another tab saved into this one's progress, or if it signed in or out, show what it has now instead. */
function mergeStored(text) {
  let saved = null;
  try { saved = JSON.parse(text); } catch (e) { /* not progress */ }
  if (!saved || saved.app !== APP) return;
  const theirs = migrate(saved);
  if (theirs.account === state.account) {
    state.install = theirs.install;
    mergeIn(theirs, storedMs);
  } else {
    state = theirs;
    setTimeout(startAgain, 0);
  }
  stored = true;
  storedText = text;
  storedMs = theirs.active_ms;
}

/**
 * Merge another copy of the progress into this one. Each level's record stays the same object, since the level on the
 * screen is using it. The page is redrawn afterward, because this may run in the middle of drawing it.
 */
function mergeIn(theirs, base) {
  const shown = current.level && state.levels[current.level.id], draft = shown && JSON.stringify(shown.draft);
  const student = JSON.stringify(state.student);
  const merged = Sync.mergeProgress(state, theirs, base), { levels } = state;
  for (const id of Object.keys(levels)) {
    if (!merged.levels[id]) delete levels[id];   // it was erased
  }
  for (const [id, record] of Object.entries(merged.levels)) {
    if (!levels[id]) levels[id] = {};
    for (const key of Object.keys(levels[id])) if (!(key in record)) delete levels[id][key];
    Object.assign(levels[id], record);
  }
  Object.assign(state, merged, { levels });
  const isNew = shown && (state.levels[current.level.id] !== shown || JSON.stringify(shown.draft) !== draft);
  const level = current.level, newStudent = JSON.stringify(state.student) !== student;
  setTimeout(() => redraw(isNew && level, newStudent), 0);
}

/** Draw the page again after all of the progress was replaced. */
function startAgain() {
  if (dialog.open) dialog.close();
  view.innerHTML = "";   // so that drawing the page doesn't save the old name and email
  route();
}

/** Show progress from another tab. The level, if given, is one whose answer changed there, and it's drawn again. */
function redraw(level, newStudent) {
  renderMeter();
  if ($("#level-stats")) $("#level-stats").innerHTML = statsHtml();
  if ($("#f-name") && newStudent) showStudent();   // otherwise, leaving the fields would bring the old ones back
  if ($("#start-button")) renderStart();
  if (!current.level) return;
  if (level === current.level) {
    const top = window.scrollY;
    renderLevel(level);
    window.scrollTo(0, top);
  } else {
    renderRecord(current.level);
    showProgress(current.level);
  }
}

addEventListener("storage", e => {
  if (e.key === STORE && e.newValue && e.newValue !== storedText) mergeStored(e.newValue);
  if (e.key === SYNC_STORE) drawGoogle();
  if (e.key && e.key.startsWith(IDE_STORE) && $("#ide-stats")) $("#ide-stats").innerHTML = ideStatsHtml();
});

/** Set a level's draft, the answer on its screen, and when it was changed. */
function setDraft(r, draft) {
  r.draft = draft;
  r.draft_at = Date.now();
  editedHere = r;
}

// The record whose answer was edited since the student last came to this page. Another device's answer doesn't replace
// that one while the student is typing, even if its clock is ahead
let editedHere = null;
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") editedHere = null; });

/** The saved record for a level, made the first time the level is opened. */
function rec(id) {
  if (!state.levels[id]) {
    state.levels[id] = { first_seen: iso(), finished: null, result: null, hint: false, shown: false, active_ms: 0, tries: 0, misses: 0, attempts: [], draft: null, draft_at: 0, pasted: 0 };
  }
  return state.levels[id];
}

// A level's difficulty (0–3, from build.py) is shown with the symbols of ski trails
const RATINGS = ["Beginner", "Intermediate", "Advanced", "Expert"];
const ratingIcon = (n, labeled = true) => `<span class="rating r${n}" ${labeled ? `role="img" aria-label="${RATINGS[n]}" title="${RATINGS[n]}"` : 'aria-hidden="true"'}>${"<i></i>".repeat(n === 3 ? 2 : 1)}</span>`;
const resultOf = id => (state.levels[id] && state.levels[id].result) || null;

function counts() {
  let solved = 0, shown = 0, hinted = 0, attempts = 0;
  for (const level of LEVELS) {
    const r = state.levels[level.id];
    if (!r) continue;
    attempts += r.tries;
    if (r.result === "solved") { solved++; if (r.hint) hinted++; }
    if (r.result === "shown") shown++;
  }
  return { solved, shown, hinted, attempts, unfinished: LEVELS.length - solved - shown };
}

/* ---------- active time ---------- */

let lastActivity = Date.now();
for (const type of ["keydown", "pointerdown", "input", "wheel", "touchstart"]) {
  addEventListener(type, () => { lastActivity = Date.now(); }, { passive: true, capture: true });
}
let ticks = 0;
setInterval(() => {
  if (document.visibilityState !== "visible" || !document.hasFocus() || Date.now() - lastActivity > IDLE_MS) return;
  if (location.hash.startsWith("#/lab/")) return;   // labs aren't tracked
  state.active_ms += 1000;
  if (!state.days.includes(today())) state.days.push(today());
  if (current.level) rec(current.level.id).active_ms += 1000;
  if (++ticks % 10 === 0) save();
}, 1000);
addEventListener("pagehide", save);

// Characters (not counting spaces, tabs, and newlines) pasted or dropped into a level's answer before it was
// finished, for the autograder's file checks. Spaces don't count, so the Copy a tab button doesn't either.
function countPasted(target, text) {
  const level = current.level;
  if (!level || !target.closest || !target.closest("#workspace")) return;
  const r = rec(level.id);
  if (r.finished) return;
  r.pasted = (r.pasted || 0) + text.replace(/\s/g, "").length;
  save();
}
for (const type of ["paste", "drop"]) {
  addEventListener(type, e => {
    const data = e.clipboardData || e.dataTransfer;
    if (data) countPasted(e.target, data.getData("text/plain"));
  }, { capture: true });
}
// A phone keyboard's clipboard (Ex: Gboard's) inserts its text as if it were typed, with no paste event, so
// an edit that adds TYPED_AT_ONCE or more characters at once counts as pasted too. Typing adds a character,
// or a word from the keyboard's suggestions; while a word is being composed, each event carries the whole
// word so far, so only what it adds counts.
const TYPED_AT_ONCE = 20;
let composed = "";
addEventListener("compositionstart", () => { composed = ""; }, { capture: true });
addEventListener("input", e => {
  if (!e.inputType || !e.inputType.startsWith("insert") || /FromPaste|FromDrop/.test(e.inputType)) return;
  let added = (e.data || "").replace(/\s/g, "");
  if (e.inputType === "insertCompositionText") {
    const before = composed;
    composed = added;
    added = added.startsWith(before) ? added.slice(before.length) : added;
  }
  if (added.length >= TYPED_AT_ONCE) countPasted(e.target, added);
}, { capture: true });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") save(); });

/* ---------- small helpers ---------- */

/** Whether a key event comes from a place the student types in, where keys like / and . are text. */
const isTyping = e => !!(e.target.closest && e.target.closest("input, textarea, .CodeMirror"));

const unticked = s => s.replace(/`/g, "");   // a term or meaning without its code marks, for searching
const plain = html => { const d = document.createElement("div"); d.innerHTML = html; return d.textContent.trim(); };
const pick = list => list[Math.floor(Math.random() * list.length)];
const sameAnswer = (a, b) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();

/** How many different wrong answers are in a list of attempts. */
function distinctMisses(attempts) {
  const wrong = [];
  for (const a of attempts) if (!a.ok && !wrong.some(w => sameAnswer(w, a.answer))) wrong.push(a.answer);
  return wrong.length;
}

/**
 * A level's draft (the answer on its screen) from a progress file, for the level as it is now: the file's
 * own draft if it fits, or else one rebuilt from the last attempt, whose answer has the same shape for
 * most types of level. Click levels keep no draft.
 */
function fileDraft(level, lv, attempts) {
  const text = level.type === "write" || (level.type === "predict" && !level.items && !level.table);
  const fits = d => (text ? typeof d === "string"
    : level.type === "choose" ? Array.isArray(d) && d.length === level.questions.length && d.every(v => v === null || Number.isInteger(v))
      : level.type === "arrange" ? placeLines(level, d) !== null
        : level.type === "fill" || level.type === "predict" ? Array.isArray(d) && d.every(v => typeof v === "string") : false);
  if (fits(lv.draft)) return lv.draft;
  const last = attempts[attempts.length - 1];
  if (!last || typeof last.answer !== "string") return null;
  if (level.type === "arrange") {   // null if it was typed, before the level's type changed
    const lines = last.answer.startsWith(level.starter) ? last.answer.slice(level.starter.length).split("\n").filter(l => l.trim()) : null;
    return fits(lines) ? lines : null;
  }
  if (text) return last.answer;
  try {
    const values = JSON.parse(last.answer);
    if (level.type === "choose") {   // the attempt has the text of each choice, and the draft its index
      const draft = level.questions.map((q, qi) => {
        const i = q.options.findIndex(o => plain(o) === (values || [])[qi]);
        return i < 0 ? null : i;
      });
      return fits(draft) ? draft : null;
    }
    return fits(values) ? values : null;
  } catch (e) {
    return null;
  }
}

const KEYWORDS = new Set(("False None True and as assert break class continue def del elif else except finally for from " +
  "global if import in is lambda nonlocal not or pass raise return try while with yield").split(" "));
const BUILTINS = new Set(("print input int float str bool len range list dict set tuple type sum min max abs round " +
  "sorted open help enumerate zip isinstance reversed").split(" "));
const TOKEN = /(#[^\n]*)|((?:[rRbBfF]{1,2})?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;

/** Python source as HTML with syntax colors. */
function highlight(code) {
  let out = "", last = 0, m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(code))) {
    out += esc(code.slice(last, m.index));
    const t = m[0];
    if (m[1]) out += `<span class="t-com">${esc(t)}</span>`;
    else if (m[2]) out += `<span class="t-str">${esc(t)}</span>`;
    else if (m[3]) out += `<span class="t-num">${esc(t)}</span>`;
    else if (KEYWORDS.has(t)) out += `<span class="t-kw">${esc(t)}</span>`;
    else if (BUILTINS.has(t)) out += `<span class="t-fn">${esc(t)}</span>`;
    else out += esc(t);
    last = TOKEN.lastIndex;
  }
  return out + esc(code.slice(last));
}

/** Color the Python code blocks in HTML that came from Markdown. */
function colorCode(root) {
  for (const code of root.querySelectorAll("pre code")) {
    if (!code.classList.contains("language-text")) code.innerHTML = highlight(code.textContent);
  }
}

const codeBlock = code => `<pre><code>${highlight(code)}</code></pre>`;

function minutes(ms) {
  const m = Math.round(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

/* ---------- routing ---------- */

const view = $("#view");
const current = { level: null, space: null, edited: null };

/** Tell the level's Clear button that the student changed the answer (so it's Clear again, not Undo clear). */
function edited() {
  if (current.edited) current.edited();
}

function firstUnfinished() {
  return LEVELS.find(level => !resultOf(level.id)) || LEVELS[0];
}

// Where Your data and What's new link back to, as { href, name }: the last other page, which may be the IDE
let backTo = /\/ide\.html$/.test(document.referrer.split(/[?#]/)[0]) ? { href: "ide.html", name: "the IDE" } : null;

/**
 * A button, beside the page's title, that goes back to where the student was, or if that isn't known, to the last level they
 * opened.
 */
function backLink() {
  const level = BY_ID[state.current], { href, name } = backTo || (level ? { href: `#/level/${level.id}`, name: level.title } : {});
  return href ? `<a class="btn small back-link" href="${href}" title="Back to ${esc(name)}" aria-label="Back to ${esc(name)}">← Back</a>` : "";
}

function route() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [page, id] = hash.split("/");
  if ($("#f-name")) readStudent();   // leaving Your data, perhaps without leaving the field first
  const from = current.level, lab = page === "lab" && LABS.find(l => l.id === id);
  current.level = null;
  current.space = null;
  closeList();
  document.body.classList.remove("show-credit");   // only two pages have the footer
  const names = { level: BY_ID[id] && BY_ID[id].title, lab: lab && lab.title, toolbox: "the toolbox", start: "the start page" };
  if (names[page]) backTo = { href: `#/${hash}`, name: names[page] };
  if (page === "level" && BY_ID[id]) {
    state.current = id;
    state.current_at = Date.now();
    renderLevel(BY_ID[id], from);
    remindOnce();
  }
  else if (lab) renderLab(lab);
  else if (page === "toolbox") renderToolbox();
  else if (page === "changelog") renderChangelog();
  else if (page === "data") {
    renderData();
    if (id) setTimeout(openGoogle, 0, id);   // from the account menu, after scrolling to the top
  }
  else if (page === "start" || (!state.current && !Object.keys(state.levels).length)) renderStart();
  else location.replace("#/level/" + (BY_ID[state.current] ? state.current : firstUnfinished().id));
  renderMeter();
  window.scrollTo(0, 0);
}

function go(level) {
  location.hash = "#/level/" + level.id;
}

/* ---------- header ---------- */

function renderMeter() {
  const c = counts();
  const pct = n => (100 * n / LEVELS.length).toFixed(2) + "%";
  $(".bar .solved").style.width = pct(c.solved);
  $(".bar .shown").style.width = pct(c.shown);
  const done = c.solved + c.shown;
  $("#meter-text").textContent = `${done} of ${LEVELS.length} levels`;
  $(".meter").title = `${Math.round(100 * done / LEVELS.length)}% finished`;
}

const labsAfter = chapter => LABS.filter(lab => lab.after === chapter.id);

/** A link to a lab, which looks like the numbers of the levels. The title is only in the tooltip, unless it's named. */
function labTile(lab, named = false) {
  const here = location.hash === `#/lab/${lab.id}`;
  return `<a class="lab-tile" href="#/lab/${lab.id}" title="${esc(`${lab.title} (${RATINGS[lab.difficulty]}): ${plain(inline(lab.card))}`)}"
    aria-label="Lab: ${esc(lab.title)} (${RATINGS[lab.difficulty]})" ${here ? 'aria-current="page"' : ""}>${named ? `Lab: ${esc(lab.title)}` : "Lab"}</a>`;
}

/** Links to the levels of a chapter, by number, and to any labs that come after it. */
function dots(chapter, active) {
  return chapter.levels.map((level, i) => {
    const r = resultOf(level.id);
    const label = `${level.title} (${RATINGS[level.difficulty]}${r ? `, ${r}` : ""})`;
    return `<a class="dot ${r || ""}" href="#/level/${level.id}" title="${esc(label)}" aria-label="${esc(label)}"
      ${level === active ? 'aria-current="page"' : ""}>${i + 1}</a>`;
  }).join("") + labsAfter(chapter).map(lab => labTile(lab)).join("");
}

/* ---------- level list ---------- */

const list = $("#level-list");
const scrim = $("#scrim");

function chapterRows() {
  return CHAPTERS.map((chapter, ci) => {
    const done = chapter.levels.filter(level => resultOf(level.id)).length;
    return `<div class="chapter-row">
      <h3>${ci + 1}. ${esc(chapter.title)} <span>${done}/${chapter.levels.length}</span></h3>
      <div class="chapter-dots">${dots(chapter, current.level)}</div>
    </div>`;
  }).join("");
}

const MAX_DEFINITIONS = 3;   // more would push the levels below the fold on a phone

/**
 * The vocabulary terms that match a query, best first: the whole term; a whole word of it, first or later
 * ("if" finds "if statement"); and, once the query has 3 letters, the start of a word, first or later
 * ("hint" finds "type hint", "accum" finds "accumulator"). Ties go in the order of the levels.
 */
function definitions(query) {
  const q = query.toLowerCase().replace(/\s+/g, " ");
  const all = LEVELS.flatMap(level => (level.terms || []).map(t => ({ ...t, level })));
  const rank = t => {
    const term = unticked(t.term).toLowerCase(), words = term.split(/\W+/);
    if (term === q) return 0;
    if (term.startsWith(q + " ") || words[0] === q) return 1;
    if (new RegExp(`\\W${escapeRegExp(q)}(\\W|$)`).test(term)) return 2;
    if (q.length < 3) return -1;
    if (term.startsWith(q)) return 3;
    return new RegExp(`\\W${escapeRegExp(q)}`).test(term) ? 4 : -1;
  };
  return all.map(t => ({ t, r: rank(t) })).filter(x => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.t.level.n - b.t.level.n).map(x => x.t);
}

function resultRows(query) {
  const found = search(query);
  // A vocabulary term comes first, with its meaning and where it's defined
  const terms = definitions(query);
  const more = terms.length - MAX_DEFINITIONS;
  const defined = terms.slice(0, MAX_DEFINITIONS).map(t => `<li><a class="result definition" href="#/level/${t.level.id}">
      <span class="eyebrow">Vocabulary</span>
      <span><strong>${inline(t.term)}</strong>: ${inline(t.meaning)}</span>
      <span class="where">Defined in Chapter ${t.level.ci + 1}: ${esc(t.level.title)}</span></a></li>`).join("");
  if (!found.length && !defined) return `<p class="note-small">No levels or labs match “${esc(query)}”.</p>`;
  return `${defined ? `<ol class="results definitions">${defined}</ol>` : ""}
    ${more > 0 ? `<p class="note-small more-terms">${more} more ${more === 1 ? "term contains" : "terms contain"} “${esc(query)}”; add a word to narrow it down.</p>` : ""}
    <ol class="results">${found.map(({ level, lab, snippet }) => lab ? `<li><a class="result" href="#/lab/${lab.id}">
      <span class="result-title"><span class="lab-word">Lab:</span> ${highlightWords(lab.title, query)}</span>
      <span class="where">After Chapter ${level.ci + 1}: ${esc(level.chapter.title)}</span>
      ${snippet ? `<span class="snippet">${snippet}</span>` : ""}</a></li>` : `<li><a class="result" href="#/level/${level.id}">
      <span class="result-title">${resultOf(level.id) ? '<span class="check" aria-label="finished">✓</span> ' : ""}${highlightWords(level.title, query)}</span>
      <span class="where">${level.ci + 1}. ${esc(level.chapter.title)}</span>
      ${snippet ? `<span class="snippet">${snippet}</span>` : ""}</a></li>`).join("")}</ol>`;
}

function openList(focusSearch = false) {
  list.innerHTML = `<div class="panel-title"><h2>Levels and labs</h2>
    <button class="close-x" id="list-close" type="button" aria-label="Close" title="Close">${CLOSE_X}</button></div>
    <input type="search" id="level-search" class="search" placeholder="Search (Ex: enumerate, tally, accumulator)"
      aria-label="Search the levels and labs" autocomplete="off" spellcheck="false">
    <div id="list-body">${chapterRows()}</div>`;
  list.hidden = false;
  scrim.hidden = false;
  $("#list-close", list).addEventListener("click", closeList);
  const box = $("#level-search", list);
  box.addEventListener("input", () => {
    const query = box.value.trim();
    $("#list-body", list).innerHTML = query ? resultRows(query) : chapterRows();
  });
  box.addEventListener("keydown", e => {
    const first = $(".result", list);
    if (e.key === "Enter" && first) {
      e.preventDefault();
      first.click();
    }
  });
  const here = list.querySelector('[aria-current="page"]') || list.querySelector(".dot");
  if (here) here.scrollIntoView({ block: "nearest" });   // show where the student is in the list
  // The search box gets the focus, except when a tap opens the list on a touch screen, where the keyboard
  // would cover the list
  if (focusSearch || !window.matchMedia("(pointer: coarse)").matches) box.focus({ preventScroll: true });
  else if (here) here.focus();
}

function closeList() {
  list.hidden = true;
  scrim.hidden = true;
}

$("#levels-button").addEventListener("click", () => (list.hidden ? openList() : closeList()));
scrim.addEventListener("click", closeList);
list.addEventListener("click", e => { if (e.target.closest(".dot, .lab-tile, .result")) closeList(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !list.hidden) closeList(); });

/* ---------- search ---------- */

// Where a word is found decides how well a level ranks: a title or vocabulary term beats a mention in a lesson
const FIELDS = [["title", 8], ["terms", 5], ["chapter", 3], ["toolbox", 3], ["task", 2], ["meanings", 1], ["lesson", 1]];
const EXCERPTED = ["terms", "toolbox", "task", "meanings", "lesson"];   // the fields an excerpt can come from
let searchIndex = null;

function getIndex() {
  if (!searchIndex) {
    const lowered = text => Object.fromEntries(Object.entries(text).map(([k, v]) => [k, v.toLowerCase()]));
    searchIndex = LEVELS.map(level => {
      const text = {
        title: level.title,
        terms: (level.terms || []).map(t => unticked(t.term)).join(" · "),
        meanings: (level.terms || []).map(t => unticked(`${t.term}: ${t.meaning}`)).join(" · "),
        chapter: level.chapter.title,
        toolbox: plain(level.toolbox),
        task: plain(level.task),
        lesson: plain(level.lesson),
      };
      return { level, text, lower: lowered(text) };
    });
    for (const lab of LABS) {   // each goes with the last level before it, and "lab" and "labs" find them all
      const text = { title: `${lab.title} lab labs`, terms: "", meanings: "", chapter: "", toolbox: "", task: plain(inline(lab.card)), lesson: plain(lab.text) };
      searchIndex.push({ level: CHAPTERS.find(c => c.id === lab.after).levels.at(-1), lab, text, lower: lowered(text) });
    }
  }
  return searchIndex;
}

const wordsOf = query => query.toLowerCase().split(/\s+/).filter(Boolean);
const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** HTML of some text, with the words of the query marked. */
function highlightWords(text, query) {
  const words = wordsOf(query).map(escapeRegExp);
  if (!words.length) return esc(text);
  // Split around the matches (the odd pieces) before escaping, so a match can't land inside &quot; or &lt;
  return text.split(new RegExp(`(${words.join("|")})`, "gi"))
    .map((piece, i) => (i % 2 ? `<mark>${esc(piece)}</mark>` : esc(piece))).join("");
}

/** The levels and labs that contain every word of the query, best first, each with an excerpt around a match. */
function search(query) {
  const words = wordsOf(query);
  const found = [];
  for (const entry of getIndex()) {
    let score = 0;
    for (const word of words) {
      let best = 0;
      for (const [field, weight] of FIELDS) {
        const at = entry.lower[field].indexOf(word);
        if (at < 0) continue;
        const startsWord = at === 0 || /\W/.test(entry.lower[field][at - 1]);
        best = Math.max(best, weight * (startsWord ? 2 : 1));
      }
      if (!best) { score = 0; break; }
      score += best;
    }
    if (!score) continue;
    if (words.length > 1) {   // the whole phrase, in the best field that has it
      const phrase = words.join(" ");
      const field = FIELDS.find(([name]) => entry.lower[name].includes(phrase));
      if (field) score += 4 * field[1];
    }
    let snippet = "";
    for (const field of EXCERPTED) {
      const at = entry.lower[field].indexOf(words[0]);
      if (at < 0) continue;
      const start = Math.max(0, at - 40), end = Math.min(entry.text[field].length, at + words[0].length + 60);
      snippet = (start ? "…" : "") + highlightWords(entry.text[field].slice(start, end), query) + (end < entry.text[field].length ? "…" : "");
      break;
    }
    found.push({ level: entry.level, lab: entry.lab, score, snippet });
  }
  return found.sort((a, b) => b.score - a.score || a.level.n - b.level.n).slice(0, 25);
}

// / opens the search, or Alt+/ while typing (by key position, since Alt changes the character on a Mac)
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || dialog.open) return;
  if (e.altKey ? e.code === "Slash" : e.key === "/" && !isTyping(e)) {
    e.preventDefault();
    if (list.hidden) openList(true); else $("#level-search", list).focus();
  }
});

/* ---------- name and email (on the Your data page, and in two dialogs) ---------- */

function studentFields() {
  return `<div class="fields">
    <div class="field"><label for="f-name">Your name <span class="saved-mark" hidden>✓ Saved</span></label>
      <input id="f-name" autocomplete="name" value="${esc(state.student.name)}">
      <span class="help">Never shared unless you submit your progress file.</span></div>
    <div class="field"><label for="f-email">Email <span class="saved-mark" hidden>✓ Saved</span></label>
      <input id="f-email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" value="${esc(state.student.email)}">
      <span class="help">Use the address that your course uses, such as the one for Gradescope or Canvas.</span></div>
    <p class="gold-note" id="email-warning" aria-live="polite" hidden></p>
  </div>`;
}

/**
 * How many finished levels belong to this email, as the autograder sees them: a level uploaded from a file
 * belongs to that file's email, and a level finished in this browser to the email set when it was
 * finished (the last change at or before then), so an email that was changed and changed back still
 * counts the levels from before.
 */
function finishedAs(email) {
  if (!email) return 0;
  const history = state.emails.filter(e => e.at).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  let n = 0;
  for (const r of Object.values(state.levels)) {
    if (!r.finished) continue;
    if (Number.isInteger(r.load)) {
      if (state.loads[r.load] && sameEmail(state.loads[r.load].email) === sameEmail(email)) n++;
      continue;
    }
    let then = "";
    for (const change of history) if (change.at <= r.finished) then = change.email;
    if (then === email) n++;
  }
  return n;
}

/** Warn before an email that already has finished levels is changed, since the change can't be hidden. */
function warnEmail() {
  const old = shownStudent.email;
  const typed = sameEmail($("#f-email").value);
  const n = typed !== old ? shownStudent.finished : 0;
  const warning = $("#email-warning");
  warning.hidden = !n;
  if (!n) return;
  // The change is saved when the field is left, so the warning says what it does and how to undo it
  const done = `You finished ${plural(n, "level")} as ${old}.`;
  warning.textContent = typed
    ? `${done} With a new email, your instructor will see that the email changed. To undo the change, enter ${old} again.`
    : `${done} Without an email, your instructor can't tell whose progress file it is. ` +
      "This browser still remembers the emails you have entered. To erase them, choose Level progress under Start over.";
}

/** Save the name and email fields, which may be empty. If the email isn't valid, returns false, and keeps the old one. */
function readStudent() {
  const name = $("#f-name").value.trim(), email = sameEmail($("#f-email").value);
  const bad = email !== "" && !EMAIL.test(email);
  $("#f-email").setAttribute("aria-invalid", String(bad));
  setStudent(name, bad ? state.student.email : email);
  save();
  return !bad;
}

let shownStudent = null;   // the name and email when the fields were shown

const missingStudent = () => ["name", "email"].filter(key => !state.student[key]);

/** Say what is wrong with the name or email, next to the fields. */
function showStudentError(text) {
  const warning = $("#email-warning");
  warning.textContent = text;
  warning.hidden = false;
}

const BAD_EMAIL = "That email address isn't valid. Correct or remove the address first.";

/**
 * Show the name and email, and save them when a field is left, not as they are typed, so the email's history doesn't
 * fill up with half-typed addresses.
 */
function setUpStudent() {
  showStudent();
  for (const field of document.querySelectorAll("#f-name, #f-email")) {
    field.addEventListener("input", warnEmail);
    field.addEventListener("change", () => {
      readStudent();
      markSaved();
    });
  }
}

/**
 * Before downloading progress without a name or email, show the fields in a dialog. Returns whether to download. The
 * fields are moved there and back, not copied, so that the page never has two of them.
 */
async function askStudent() {
  const missing = missingStudent();
  if (!missing.length) return true;
  const fields = $(".fields", view), place = document.createElement("div");
  dialog.innerHTML = `<form method="dialog" class="dialog-body" novalidate>
    <div class="panel-title"><h2>Add your ${missing.join(" and ")}</h2>
      <button class="close-x" id="student-close" type="button" aria-label="Close" title="Close">${CLOSE_X}</button></div>
    <p>If this file is for a course, your instructor may not be able to tell that the file is yours without your ${missing.join(" and ")}.</p>
    <div id="student-place"></div>
    <div class="row">
      <button class="btn primary" value="yes">Download</button>
      <button class="btn" id="student-skip" type="button">Download without ${missing.length > 1 ? "them" : `your ${missing[0]}`}</button>
    </div>
  </form>`;
  fields.replaceWith(place);
  $("#student-place", dialog).replaceWith(fields);
  $("#student-close", dialog).addEventListener("click", () => dialog.close());
  $("#student-skip", dialog).addEventListener("click", () => dialog.close("yes"));
  $("form", dialog).addEventListener("submit", e => {
    const ok = readStudent();
    markSaved();
    if (ok && !missingStudent().length) return;
    e.preventDefault();
    showStudentError(ok ? `Enter your ${missingStudent().join(" and ")}, or choose the other button.` : BAD_EMAIL);
  });
  dialog.returnValue = "";
  dialog.showModal();
  $(`#f-${missing[0]}`).focus();
  return new Promise(resolve => dialog.addEventListener("close", () => {
    if (place.isConnected) readStudent();   // or the student left the page, which already did
    place.replaceWith(fields);
    dialog.innerHTML = "";
    if (fields.isConnected) warnEmail();
    resolve(dialog.returnValue === "yes");
  }, { once: true }));
}

/** Mark a field "✓ Saved" once it is entered or changed and then saved, but not just for being there. */
function markSaved() {
  for (const [id, key] of [["#f-name", "name"], ["#f-email", "email"]]) {
    const input = $(id), value = state.student[key];
    const changed = value.toLowerCase() !== shownStudent[key].toLowerCase();
    const saved = changed && !!value && input.value.trim().toLowerCase() === value.toLowerCase();
    input.closest(".field").classList.toggle("saved", saved);
    $(".saved-mark", input.closest(".field")).hidden = !saved;
  }
}

/** Put the saved name and email in the fields. */
function showStudent() {
  $("#f-name").value = state.student.name;
  $("#f-email").value = state.student.email;
  // Counted once, since leaving the email field saves it (and changes its history)
  shownStudent = { ...state.student, finished: finishedAs(state.student.email) };
}

/** Set the student's name and email, recording each change of email and when it happened. */
function setStudent(name, email) {
  const last = state.emails[state.emails.length - 1];
  // An email saved while it was being typed, before any level was finished with it, is replaced, not kept
  const unused = last && !Object.values(state.levels).some(r => r.finished && r.finished >= last.at);
  if (name !== state.student.name || email !== state.student.email) state.student_at = Date.now();
  if (email !== state.student.email) {
    if (unused && email) Object.assign(last, { email, at: iso() });
    else state.emails.push({ email, at: iso() });
  }
  state.student = { name, email };
}

/* ---------- start page ---------- */

function renderStart() {
  document.body.classList.add("show-credit");
  const started = Object.keys(state.levels).length > 0;
  // Continue where the student was, if that level is unfinished, or else at the first unfinished level
  const next = started && BY_ID[state.current] && !resultOf(state.current) ? BY_ID[state.current] : firstUnfinished();
  const signs = [[176, 186], [272, 152], [344, 116], [398, 82]].map(([x, y], n) =>
    `<g transform="translate(${x} ${y})"><path d="M0 0 V18" stroke="var(--peak-low)" stroke-width="2"/>
      <rect x="-11" y="-20" width="22" height="20" rx="4" fill="var(--snow)" stroke="var(--peak-low)" stroke-width="1.5"/>
      ${["<circle cx='0' cy='-10' r='5.5' fill='var(--ok)'/>",
         "<rect x='-5' y='-15' width='10' height='10' fill='var(--blue-run)'/>",
         "<rect x='-4' y='-14' width='8' height='8' fill='#1F1B24' transform='rotate(45 0 -10)'/>",
         "<rect x='-7.5' y='-12.5' width='5' height='5' fill='#1F1B24' transform='rotate(45 -5 -10)'/><rect x='2.5' y='-12.5' width='5' height='5' fill='#1F1B24' transform='rotate(45 5 -10)'/>"][n]}</g>`).join("");
  view.innerHTML = `<div class="start">
    <section class="card hero-card">
      <svg class="scene" viewBox="0 0 720 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <rect width="720" height="220" fill="var(--sky)"/>
        <circle cx="612" cy="58" r="24" fill="var(--gold)"/>
        <path d="M0 150 L70 95 L130 125 L200 70 L280 120 L350 85 L420 130 L500 90 L580 125 L650 80 L720 115 V220 H0 Z" fill="var(--peak-far)"/>
        <path d="M150 220 L300 120 L360 95 L420 40 L470 85 L520 110 L620 160 L720 180 V220 Z" fill="var(--peak-near)"/>
        <path d="M420 40 L448 65 L438 61 L429 70 L418 62 L406 69 L393 65 Z" fill="var(--snow)"/>
        <path d="M0 220 V170 L90 140 L170 165 L240 150 L330 220 Z" fill="var(--peak-low)"/>
        <path d="M0 202 C150 188 300 198 420 192 C540 186 640 197 720 189 V220 H0 Z" fill="var(--snow)"/>
        <path d="M96 208 C170 204 214 196 250 182 S322 168 312 150 S360 128 380 112 S382 90 404 72 L419 46"
          fill="none" stroke="var(--gold-strong)" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 8"/>
        <path d="M420 41 V16" stroke="var(--peak-low)" stroke-width="2"/><path d="M421 16 L438 22 L421 28 Z" fill="var(--gold)"/>
        ${signs}
      </svg>
      <div class="hero">${INDY}<div class="hero-text"><h1>PyTrail</h1>
        <p class="tagline">Build your Python skills, one level at a time.</p>
        <p class="version-line">Version ${APP_VERSION} · <a href="#/changelog">What's new</a></p></div>
        <button class="btn primary" id="start-button">${started ? `Continue: ${esc(next.title)}` : "Get started"}</button></div>
    </section>
    <section class="card prose">
      <p><strong>PyTrail</strong> is a self-paced tutorial and practice site for the basic building blocks of Python.
      Follow PyTrail in a course or on your own, and come back whenever you need a refresher.
      Our mascot <strong class="indy-name">Indy</strong> (named for <em>indentation</em>) will be your guide along the trail.</p>
    </section>
    <section class="card">
      <h2>How PyTrail works</h2>
      <ol class="steps">
        <li><b>Learn</b> Each level covers one idea, in a short explanation. Pay attention to the <strong>vocabulary</strong>, the language that quiz and exam questions use.</li>
        <li><b>Practice</b> Then comes a small task: <strong>read</strong> code and predict the result, <strong>write</strong> a line or two, or put lines in order. Try as often as you like.</li>
        <li><b>Collect</b> Finishing a level adds a tool to your <strong>Toolbox</strong>, a reference page of everything you've practiced. Go in order or jump around.</li>
      </ol>
    </section>
    <section class="card">
      <h2>Trail ratings</h2>
      <p class="section-lead">Like a hiking trail or ski run, each level and lab is marked with a difficulty rating. The labs are rated against each other, since all of them are longer than a level.</p>
      <ul class="ratings">
        ${["Read code, or write a line or two.", "Trace branches, or write a short loop.",
           "Write longer code, with blocks inside blocks.", "Put several ideas together in one program."]
          .map((what, n) => `<li>${ratingIcon(n, false)}<b>${RATINGS[n]}</b><span>${what}</span></li>`).join("")}
      </ul>
    </section>
    <section class="card">
      <h2>Good to know</h2>
      <div class="notes">
        <div><h3>Getting help</h3><p>When you're stuck on a task, ask for a <strong>Hint</strong>. After a few tries, <strong>Show me</strong> reveals an answer,
          and the level counts as half credit. To look up a word or a topic, search in <strong>Levels</strong>, or browse the reference pages in your <strong>Toolbox</strong>.</p></div>
        <div><h3>Your progress</h3><p>Your progress is saved ${Google.account() ? "in this browser and your Google account" : "in this browser only"}. On the <a href="#/data"><strong>Your data</strong></a> page, which is in the menu at the top right,
          you can see what is saved, move to another computer, or download a progress file to submit to a course.</p></div>
        <div><h3>Writing programs</h3><p>The <a href="ide.html"><strong>PyTrail IDE</strong></a> is a place to write longer programs, for a class or just for fun. Type your code, press <strong>Run</strong> or <strong>Test</strong>,
          and see what happens. For something to write, try one of the <strong>labs</strong>. There's nothing to install, and your programs are saved ${Google.account() ? "in this browser and your Google account" : "in this browser"}.</p></div>
        <div><h3>Keyboard shortcuts</h3><ul class="keys-list">
          <li><kbd>Ctrl</kbd>+<kbd>Enter</kbd> checks your answer</li>
          <li><kbd>,</kbd> and <kbd>.</kbd> go to the previous and next level or lab</li>
          <li><kbd>/</kbd> opens the levels search panel</li>
          <li>While you're typing, add <kbd>Alt</kbd> (Ex: <kbd>Alt</kbd>+<kbd>/</kbd>)</li></ul></div>
      </div>
    </section>
  </div>`;
  $("#start-button").addEventListener("click", () => go(next));
}

/* ---------- what's new ---------- */

function renderChangelog() {
  document.body.classList.add("show-credit");
  // The changelog's rating symbols are drawn as on the levels, not as emoji, and kept with their names
  const symbols = { "🟢": 0, "🟦": 1, "◆◆": 3, "◆": 2 };
  view.innerHTML = `<div class="start changelog">
    <section class="card prose">
      <div class="back-row"><h1>What's new</h1>${backLink()}</div>
      <p class="section-lead">You're using PyTrail ${APP_VERSION}. Here's what changed in each version, newest first.</p>
      ${CHANGELOG.replace(/(🟢|🟦|◆◆|◆)\s+(\w+)/g, (_, s, word) => `<span class="nowrap">${ratingIcon(symbols[s], false)} ${word}</span>`)}
    </section>
  </div>`;
}

/* ---------- a level ---------- */

let busy = false;

/** A banner on the first level of each chapter; coming from the chapter before, it says how that one went. */
function chapterBanner(level, from) {
  if (level.li !== 0) return "";
  let note = "";
  if (from && from.ci === level.ci - 1) {
    const left = from.chapter.levels.filter(l => !resultOf(l.id)).length;
    note = left
      ? `You have ${plural(left, "level")} left in “${esc(from.chapter.title)}”. You can come back to ${left === 1 ? "it" : "them"} anytime from Levels.`
      : `You finished every level of “${esc(from.chapter.title)}”.`;
  }
  return `<div class="new-chapter pop" role="status">
    <div class="eyebrow">New chapter</div>
    <p class="new-chapter-title">Chapter ${level.ci + 1}: ${esc(level.chapter.title)}</p>
    ${level.chapter.intro}
    ${note ? `<p class="note-small">${note}</p>` : ""}
  </div>`;
}

function renderLevel(level, from = null) {
  const opened = rec(level.id);
  if (opened.draftType !== level.type) {   // a draft for another type of level is no use
    opened.draft = null;
    opened.draftType = level.type;
  }
  save();
  const r = rec(level.id);   // not the same one if the level was just erased in another tab
  current.level = level;
  const chapter = level.chapter;
  const prev = LEVELS[level.n - 1], next = LEVELS[level.n + 1];
  const terms = level.terms && level.terms.length
    ? `<div class="terms"><div class="eyebrow">Vocabulary</div><dl>${level.terms.map(t =>
      `<div><dt>${inline(t.term)}</dt>: <dd>${inline(t.meaning)}</dd></div>`).join("")}</dl></div>`
    : "";
  view.innerHTML = `<div class="play">
    <section class="card lesson">
      ${chapterBanner(level, from)}
      <div class="eyebrow">Chapter ${level.ci + 1} · ${esc(chapter.title)}</div>
      <div class="chapter-dots">${dots(chapter, level)}</div>
      <div class="title-row"><h1>${esc(level.title)}</h1>
        <span class="difficulty">Difficulty: ${ratingIcon(level.difficulty)}</span></div>
      <div class="prose">${level.lesson}</div>
      ${terms}
    </section>
    <section class="card work">
      <div class="task prose"><div class="eyebrow">Your task</div>${level.task}</div>
      <div id="workspace" class="work"></div>
      <div class="controls">
        <button class="btn primary" id="check-button" type="button">Check</button>
        <button class="btn" id="hint-button" type="button">Hint</button>
        <button class="btn show" id="show-button" type="button" hidden>Show me</button>
        <button class="btn quiet" id="clear-button" type="button">Clear</button>
        <span class="keys"><kbd>Ctrl</kbd>+<kbd>Enter</kbd> to check</span>
      </div>
      <div id="feedback" aria-live="polite"></div>
      <div class="hint-box prose" id="hint-box" hidden><div class="eyebrow">Hint</div>${level.hint}</div>
      <div class="reveal prose" id="reveal" hidden></div>
      <div class="terminal" id="terminal" hidden><div class="label">Your output</div><pre></pre></div>
      <div class="record" id="record"></div>
      ${pager("level", prev, next)}
    </section>
  </div>`;
  colorCode(view);
  const space = SPACES[level.type](level, r, $("#workspace"));
  // Clear empties the answer (a Write level goes back to its starter code), and then offers Undo clear until
  // the answer is changed again. It's also the way to empty the code editor on Android phones, where
  // Chrome's "Select all" doesn't select the code (see docs/internals.md).
  const clear = $("#clear-button");
  let cleared = null, restoring = false;
  const label = () => { clear.textContent = cleared === null ? "Clear" : "Undo clear"; };
  clear.addEventListener("click", () => {
    restoring = true;
    if (cleared !== null) {
      space.restore(cleared);
      cleared = null;
    } else if (JSON.stringify(space.state()) !== JSON.stringify(space.blank)) {
      cleared = space.state();
      space.restore(space.blank);
    }
    restoring = false;
    label();
    space.focus();
  });
  current.edited = () => {
    if (restoring || cleared === null) return;
    cleared = null;
    label();
  };
  current.space = space;
  $("#check-button").addEventListener("click", doCheck);
  $("#hint-button").addEventListener("click", () => {
    const box = $("#hint-box");
    box.hidden = !box.hidden;
    if (!box.hidden && !r.finished && !r.hint) { r.hint = true; save(); }
    renderRecord(level);
  });
  // Show me opens the answer, and a second click closes it (and the answers outlined in the workspace)
  $("#show-button").addEventListener("click", () => {
    const box = $("#reveal");
    if (!box.hidden) {
      box.hidden = true;
      $("#workspace").querySelectorAll(".tok.target, .option.answer").forEach(t => t.classList.remove("target", "answer"));
      return;
    }
    box.innerHTML = `<div class="eyebrow">Show me</div>${space.reveal()}`;
    colorCode(box);
    box.hidden = false;
    // Showing the answer finishes the level, as shown, so the student needn't copy it in for credit
    if (!r.finished) {
      r.shown = true;
      r.finished = iso();
      r.result = "shown";
      save();
      showFeedback(level, { ok: true, shown: true }, false, true, false);
      showProgress(level);
    }
    renderRecord(level);
  });
  renderRecord(level);
  space.focus();
}

/** Once a student has finished a few levels, say where the work is saved, unless they have been to Your data already. */
function remindOnce() {
  const c = counts(), finished = c.solved + c.shown;
  if (state.asked || finished < ASK_AFTER) return;
  state.asked = true;
  save();
  dialog.innerHTML = `<form method="dialog" class="dialog-body" novalidate>
    <div class="panel-title"><h2>Keep your work safe</h2>
      <button class="close-x" type="button" aria-label="Close" title="Close">${CLOSE_X}</button></div>
    <p>You've finished ${plural(finished, "level")}! Your progress is saved only in this browser. To keep a copy, download a backup${Google.isAvailable ? " or sign in with Google" : ""} on the
      <strong>Your data</strong> page, which is always in the menu at the top right.</p>
    <p><strong>Are you taking a course?</strong> Enter your name and email now, so that your instructor can tell that your work is yours.</p>
    ${studentFields()}
    <div class="row">
      <button class="btn primary" value="close">Continue</button>
      <button class="btn" id="remind-go" type="button">Go to Your data</button>
    </div>
  </form>`;
  setUpStudent();
  $(".close-x", dialog).addEventListener("click", () => dialog.close());
  $("#remind-go", dialog).addEventListener("click", () => { location.hash = "#/data"; });
  $("form", dialog).addEventListener("submit", e => {
    if (readStudent()) return;
    e.preventDefault();
    showStudentError(BAD_EMAIL);
  });
  dialog.addEventListener("close", () => {
    if (dialog.contains($("#f-name"))) readStudent();   // or Your data is open, with its own fields
    dialog.innerHTML = "";
  }, { once: true });
  dialog.showModal();
}

function renderRecord(level) {
  const r = rec(level.id);
  $("#show-button").hidden = !(r.finished || r.misses >= SHOW_AFTER);
  const parts = [];
  if (r.finished) {
    const how = r.result === "shown" ? "finished this level with Show me" : r.hint ? "solved this level with a hint" : "solved this level";
    parts.push(`You ${how}. Practicing it again won't change that.`);
  } else {
    if (r.tries) parts.push(`${plural(r.tries, "attempt")} so far`);
    // Only in records from before 1.4.0, when Show me didn't finish the level
    if (r.shown) parts.push("this level will count as half credit");
    else if (r.hint) parts.push("hint used");
  }
  $("#record").textContent = parts.length ? parts.join(" · ").replace(/^./, c => c.toUpperCase()) + (r.finished ? "" : ".") : "";
}

async function doCheck() {
  const level = current.level, space = current.space;
  if (!level || !space || busy) return;
  const r = rec(level.id);
  const button = $("#check-button");
  busy = true;
  button.disabled = true;
  button.textContent = "Checking…";
  let result;
  try {
    result = await space.check();
  } catch (e) {
    result = { ok: false, message: "Python couldn't be loaded. Check your internet connection and reload the page.", error: "Load", skip: true };
  } finally {
    busy = false;
    button.disabled = false;
    button.textContent = "Check";
  }
  if (current.level !== level) return;   // moved on while checking
  edited();   // a check, like an edit, ends the chance to undo a Clear
  const wasFinished = !!r.finished;
  let finishedNow = false;
  const answer = space.answer().slice(0, MAX_ANSWER);
  const last = r.attempts[r.attempts.length - 1];
  // Checking the same answer again right away (an accidental double submit) isn't another attempt
  const repeat = !!last && last.ok === !!result.ok && sameAnswer(last.answer, answer);
  // A Click level counts attempts for the whole task: a correct step isn't one, but a wrong step is, and so
  // is the check that finishes the last step
  if (!result.skip && !result.partial && !wasFinished && !repeat) {
    r.tries++;
    if (!result.ok && !r.attempts.some(a => !a.ok && sameAnswer(a.answer, answer))) r.misses++;
    const attempt = { t: Math.round(r.active_ms / 1000), answer, ok: !!result.ok };
    if (!result.ok) attempt.error = result.error || "Wrong";
    r.attempts.push(attempt);
    if (r.attempts.length > MAX_ATTEMPTS) r.attempts.shift();
    if (result.ok) {
      r.finished = iso();
      r.result = r.shown ? "shown" : "solved";
      finishedNow = true;
    }
    save();
  }
  showFeedback(level, result, wasFinished, finishedNow, repeat && !wasFinished);
  renderRecord(level);
  showProgress(level);
}

/** Update the progress bar and the level's chapter dots after it is finished. */
function showProgress(level) {
  renderMeter();
  $(".lesson .chapter-dots").innerHTML = dots(level.chapter, level);
}

function showFeedback(level, result, wasFinished, finishedNow, repeat) {
  const box = $("#feedback");
  const terminal = $("#terminal");
  if (result.output !== undefined && (result.output || level.output !== undefined)) {
    terminal.hidden = false;
    $("pre", terminal).textContent = result.output || "(nothing was printed)";
  } else {
    terminal.hidden = true;
  }
  if (!result.ok) {
    box.className = result.skip ? "feedback info" : "feedback bad";
    box.innerHTML = `<div class="msg"><p>${result.skip ? "" : "<strong>Not yet.</strong> "}${inline(result.message || "Try again.")}</p>
      ${repeat ? "<p class=\"note-small\">That's the same answer as last time, so it wasn't counted as a new attempt.</p>" : ""}</div>`;
    return;
  }
  if (result.partial) {
    box.className = "feedback ok";
    box.innerHTML = `<div class="msg"><p><strong class="ok-title">Right!</strong> ${inline(result.message || "")}</p></div>`;
    return;
  }
  const next = LEVELS[level.n + 1];
  const chapterDone = finishedNow && level.chapter.levels.every(l => resultOf(l.id));
  let note = "";
  if (wasFinished) note = "<p>Correct again. Your record for this level stays the same.</p>";
  else if (result.shown) note = "<p>This level is finished, and counts as half credit. Read the answer below, and come back later to try it from memory.</p>";
  else if (resultOf(level.id) === "shown") note = "<p>Done. Because you used Show me, this level counts as half credit. Come back later and try it from memory.</p>";
  box.className = "feedback ok pop";
  box.innerHTML = `${INDY}<div class="msg">
    <p><strong class="ok-title">${result.shown ? "Shown" : pick(PRAISE)}</strong></p>${note}
    ${finishedNow ? `<div class="tool-added"><div class="label">Added to your toolbox</div><div class="prose">${level.toolbox}</div></div>` : ""}
    ${chapterDone ? `<p><strong>You filled the “${esc(level.chapter.title)}” drawer.</strong> <a href="#/toolbox">See your toolbox</a>.</p>` : ""}
    <p>${next ? `<a class="btn primary" href="#/level/${next.id}">${next.chapter === level.chapter ? "Next level" : "Next chapter"}: ${esc(next.title)} →</a>`
    : `<a class="btn primary" href="#/toolbox">Open your toolbox →</a>`}</p>
    ${next && next.chapter === level.chapter ? "" : labsAfter(level.chapter).map(lab =>
      `<p>Ready for a longer program? ${labTile(lab, true)}</p>`).join("")}
  </div>`;
  colorCode(box);
  if (chapterDone) confetti();
  const link = $("a.btn.primary", box);
  if (link) link.focus({ preventScroll: true });
}

/** A short burst of confetti in JMU purple and gold and Indy's green, for finishing a chapter. */
function confetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  const colors = ["var(--accent)", "var(--gold)", "var(--snake)", "var(--gold-strong)"];
  for (let i = 0; i < 80; i++) {
    const piece = document.createElement("span");
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--drift", `${(Math.random() - 0.5) * 30}vw`);
    piece.style.setProperty("--spin", `${(Math.random() - 0.5) * 1440}deg`);
    piece.style.animationDelay = `${Math.random() * 0.6}s`;
    piece.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
    layer.append(piece);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 4000);
}

addEventListener("keydown", e => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && current.level) {
    e.preventDefault();
    doCheck();
  }
});

// , and . go to the previous and next level or lab (as on the course website), or Alt+, and Alt+. while typing
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || dialog.open) return;
  if (isTyping(e) && !e.altKey) return;
  const link = { Comma: $('.pager [aria-keyshortcuts=","]'), Period: $('.pager [aria-keyshortcuts="."]') }[e.code];
  if (link) {
    e.preventDefault();
    location.hash = link.hash;
  }
});

/* ---------- the six kinds of workspace ---------- */

/**
 * Put the cursor in a new level's answer, unless the answer starts below the screen (on a phone, where the
 * lesson comes first): focusing it there would scroll past the lesson and open the keyboard.
 */
function autoFocus(el, focus = () => el.focus({ preventScroll: true })) {
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY;   // where it is once the page is at the top
  if (top + Math.min(el.offsetHeight, 40) <= window.innerHeight) focus();
}

/** The output that the code of a Write, Fill, or Arrange level must print, if it has one. */
const expectedHtml = level => (level.output === undefined ? "" : `<div class="expected"><div class="label">Expected output</div>
  <pre><code class="language-text">${esc(level.output)}</code></pre></div>`);

/** The level's files, shown above the code (for Write, Fill, and Arrange levels). */
const filesHtml = level => Object.entries(level.files || {}).map(([name, text]) => `<div><div class="label">The file <code>${esc(name)}</code>${text ? "" : " (empty)"}</div>
  <pre><code class="language-text">${esc(text.replace(/\n$/, ""))}</code></pre></div>`).join("");

/**
 * Starter code with a new line after it, so the student can start typing: indented like the last line,
 * or one level deeper after a colon (Ex: under a def line).
 */
function startCode(starter) {
  if (!starter) return "";
  const last = starter.split("\n").pop();
  const indent = last.match(/^ */)[0] + (last.trimEnd().endsWith(":") ? "    " : "");
  return starter + "\n" + indent;
}

/** What a Write or Arrange level shows above the student's code: what is given, the files, the input, and the output. */
const setupHtml = level => `
    ${level.given ? `<div><div class="label">Given: this runs before your code</div>${codeBlock(level.given)}</div>` : ""}
    ${filesHtml(level)}
    ${level.input.length ? `<div><div class="label">Input: what the user types when your code calls input()</div><pre><code class="language-text">${esc(level.input.join("\n"))}</code></pre></div>` : ""}
    ${expectedHtml(level)}`;

function writeSpace(level, r, el) {
  const oneLine = level.lines === 1;
  el.innerHTML = `${setupHtml(level)}
    <div><div class="label">Your code${oneLine ? " (one line; press Enter to check)" : ""}</div><div class="editor${oneLine ? " one-line" : ""}" id="editor"></div></div>`;
  // A blank draft (Ex: the starter code was deleted) brings the starter code back
  const draft = typeof r.draft === "string" && r.draft.trim() ? r.draft : null;
  const cm = makeEditor($("#editor", el), draft ?? startCode(level.starter), {
    oneLine,
    onEnter: doCheck,
    onChange: value => {
      edited();
      setDraft(r, value);
      saveSoon();
    },
  });
  cm.setCursor(cm.lastLine(), cm.getLine(cm.lastLine()).length);   // after any starter code or draft
  // A few characters past the editor's edge just scroll, but code much wider than the editor puts the task
  // under the lesson for the rest of this level, like the layout on a phone (staying there, so the layout
  // doesn't flip back and forth). "update" comes after the editor measures the new text.
  const widen = () => {
    const play = $(".play"), info = cm.getScrollInfo();
    if (play && !play.classList.contains("wide") && info.width - info.clientWidth > WIDE_CHARS * cm.defaultCharWidth()) {
      play.classList.add("wide");
      cm.refresh();
    }
  };
  cm.on("update", widen);
  requestAnimationFrame(widen);   // a saved draft or starter code may be wide already
  return {
    state: () => cm.getValue(),
    restore: value => {
      cm.setValue(value);
      cm.setCursor(cm.lastLine(), cm.getLine(cm.lastLine()).length);
    },
    blank: startCode(level.starter),
    focus: () => autoFocus(cm.getWrapperElement(), () => cm.focus()),
    answer: () => cm.getValue(),
    async check() {
      const code = cm.getValue();
      if (!code.trim()) return { ok: false, skip: true, message: "Type your code first." };
      const result = await Py.check(level, code);
      if (result.line) cm.markError(result.line);
      return result;
    },
    reveal: () => `<div class="label">One correct answer</div>${codeBlock(level.solution)}
      <p>Make sure you understand each part.</p>`,
  };
}

/** The saved draft of a level with boxes to type in: the text of each one, or "" if it has none. */
const savedBoxes = (r, count) => Array.from({ length: count },
  (_, i) => (Array.isArray(r.draft) && typeof r.draft[i] === "string" ? r.draft[i] : ""));

/**
 * What the levels with boxes to type in have in common. The values are the text of each box, and mark(i, verdict)
 * shows whether box i is right, or nothing without a verdict. Enter goes to the next empty box, or checks after the
 * last one, unless enterChecks is true. Returns the parts of a workspace, and grade(judge, right), where
 * judge(value, i) returns a verdict, { ok }, and right is what to say after "2 of 3".
 */
function boxSpace(r, boxes, values, mark, enterChecks = false) {
  boxes.forEach((box, i) => {
    box.addEventListener("input", () => {
      values[i] = box.value;
      mark(i);
      setDraft(r, values.slice());
      saveSoon();
      edited();
    });
    box.addEventListener("keydown", e => {
      if (e.key !== "Enter" || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const next = !enterChecks && boxes.slice(i + 1).find(later => !later.value);
      if (next) next.focus(); else doCheck();
    });
  });
  return {
    state: () => values.slice(),
    restore: list => {
      boxes.forEach((box, i) => {
        values[i] = box.value = list[i];
        mark(i);
      });
      setDraft(r, values.slice());
      save();
    },
    blank: values.map(() => ""),
    focus: () => autoFocus(boxes.find(box => !box.value) || boxes[0]),
    answer: () => JSON.stringify(values),
    grade(judge, right) {
      const verdicts = values.map(judge), count = verdicts.filter(verdict => verdict.ok).length;
      verdicts.forEach((verdict, i) => mark(i, verdict));
      return count === boxes.length ? { ok: true } : { ok: false, error: "Wrong", message: `${count} of ${boxes.length} ${right}` };
    },
  };
}

/** The mark() of boxSpace() for boxes that turn green or red. */
const colorBox = boxes => (i, verdict) => {
  boxes[i].classList.toggle("ok", Boolean(verdict && verdict.ok));
  boxes[i].classList.toggle("bad", Boolean(verdict && !verdict.ok));
};

function fillSpace(level, r, el) {
  const values = savedBoxes(r, level.blanks.length);
  let k = 0;
  const html = highlight(level.code).replace(/___/g, () => {
    const i = k++;
    const width = Math.max(4, level.blanks[i].length + 2);
    return `<input class="blank" data-i="${i}" size="${width}" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Blank ${i + 1}" value="${esc(values[i])}">`;
  });
  el.innerHTML = `${level.given ? `<div><div class="label">Given: this runs first</div>${codeBlock(level.given)}</div>` : ""}
    ${filesHtml(level)}
    ${expectedHtml(level)}
    <div><div class="label">Fill in the blanks</div><pre><code>${html}</code></pre></div>`;
  const inputs = Array.from(el.querySelectorAll(".blank"));
  const norm = s => s.trim().replace(/\s+/g, " ").replace(/'/g, '"');
  const runs = level.checks.length > 0 || level.output !== undefined;
  const { grade, ...space } = boxSpace(r, inputs, values, colorBox(inputs), true);
  return {
    ...space,
    async check() {
      if (values.some(v => !v.trim())) return { ok: false, skip: true, message: "Fill in every blank first." };
      if (runs) {
        let i = 0;
        const code = level.code.replace(/___/g, () => values[i++]);
        return Py.check(level, code);
      }
      return grade((value, i) => ({ ok: norm(value) === norm(level.blanks[i]) }), "blanks are right. The wrong ones are marked in red.");
    },
    reveal: () => `<div class="label">The completed code</div>${codeBlock(level.solution)}<p>Make sure you see why each blank is right.</p>`,
  };
}

/**
 * A Predict level with a trace table: a row for each step of the loop, and one before a while loop (the
 * first filled in, as a model), and a column for each variable. The draft is the cells, row by row.
 */
function traceSpace(level, r, el) {
  const { names, rows } = level.table;
  const answers = rows.slice(1).flatMap(row => row.values);
  const values = savedBoxes(r, answers.length);
  const head = `<thead><tr><th scope="col">Step</th>${names.map(n => `<th scope="col"><code>${esc(n)}</code></th>`).join("")}</tr></thead>`;
  let k = 0;
  el.innerHTML = `<div><div class="label">Code</div>${codeBlock(level.code)}</div>
    <div><div class="label">Trace table</div><div class="trace-wrap"><table class="trace">
      ${head}
      <tbody>${rows.map((row, ri) => `<tr><th scope="row">${esc(row.label)}</th>${row.values.map((v, ci) => (ri === 0
        ? `<td><code>${esc(v)}</code></td>`
        : `<td><input class="cell" data-i="${k++}" autocomplete="off" autocapitalize="none" spellcheck="false"
            aria-label="${esc(names[ci])} ${esc(row.label)}" value="${esc(values[k - 1])}"></td>`)).join("")}</tr>`).join("")}</tbody>
    </table></div></div>`;
  const cells = Array.from(el.querySelectorAll(".cell"));
  const { grade, ...space } = boxSpace(r, cells, values, colorBox(cells));
  return {
    ...space,
    async check() {
      if (values.some(v => !v.trim())) return { ok: false, skip: true, message: "Fill in every cell first." };
      return grade((value, i) => judgeItem(value, answers[i]), "cells are right. The wrong ones are marked in red.");
    },
    reveal: () => `<div class="label">The trace table</div><div class="trace-wrap"><table class="trace">
      ${head}
      <tbody>${rows.map(row => `<tr><th scope="row">${esc(row.label)}</th>${row.values.map(v => `<td><code>${esc(v)}</code></td>`).join("")}</tr>`).join("")}</tbody>
      </table></div><p>Make sure you see why each value is right.</p>`,
  };
}

/**
 * Typed output with "double" quotes changed to 'single' quotes, but only on lines where Python printed a
 * list, dictionary, set, or tuple, whose strings it always shows in single quotes (as long as they have no
 * single quote in them). Elsewhere a double quote is real text, as in print('She said "yes"'). Output that
 * matches only this way is still wrong, but the feedback says why.
 */
function singleQuoted(typed, expected) {
  const want = expected.split("\n");
  return typed.split("\n").map((line, i) => (/^[[{(]/.test((want[i] || "").trim())
    ? line.replace(/"([^"'\\]*)"/g, "'$1'") : line)).join("\n");
}

/** An answer with the spaces outside of quotes removed, and strings in single quotes. */
function canonical(s) {
  s = s.trim();
  let out = "", i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < s.length && s[j] !== c) j += s[j] === "\\" ? 2 : 1;
      const body = s.slice(i + 1, j);
      out += c === '"' && !body.includes("'") ? `'${body}'` : s.slice(i, j + 1);
      i = j + 1;
    } else {
      if (!/\s/.test(c)) out += c;
      i++;
    }
  }
  return out;
}

/** Split a canonical answer at its top-level commas, outside of brackets and quotes. */
function topLevel(s) {
  const parts = [];
  let depth = 0, quote = null, start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === "\\") i++; else if (c === quote) quote = null; continue; }
    if (c === "'" || c === '"') quote = c;
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    else if (c === "," && depth === 0) { parts.push(s.slice(start, i)); start = i + 1; }
  }
  parts.push(s.slice(start));
  return parts.filter(p => p !== "");
}

/** Sets and dictionaries are equal in any order, so compare their elements sorted. */
function unordered(s) {
  return /^\{.*\}$/.test(s) ? topLevel(s.slice(1, -1)).sort().join(",") : null;
}

function judgeItem(given, answer) {
  const g = canonical(given), a = canonical(answer);
  if (unordered(a) !== null && unordered(a) === unordered(g)) return { ok: true };
  const cls = answer.match(/^<class '(\w+)'>$/);
  if (g === a || (cls && g === cls[1]) || (/^[A-Z]\w*Error$/.test(answer) && g.toLowerCase() === a.toLowerCase())) return { ok: true };
  let note = "";
  if (/^'.*'$/.test(a) && g === a.slice(1, -1)) note = "A string value needs quotes around it.";
  else if (g.toLowerCase() === a.toLowerCase()) note = "Check the capital letters.";
  else if (g !== "" && !isNaN(g) && !isNaN(a) && Number(g) === Number(a)) note = "Right number, but is it an int or a float?";
  return { ok: false, note };
}

/** A Predict level with a list of expressions, and a box for the value of each one. */
function itemsSpace(level, r, el) {
  const { items } = level;
  const values = savedBoxes(r, items.length);
  el.innerHTML = `${level.code ? `<div><div class="label">Code</div>${codeBlock(level.code)}</div>` : ""}
    <div><div class="label">Expression and value</div>
    <div class="items">${items.map((item, i) => `<div class="item">
      <code>${highlight(item.expr)}</code>
      <input data-i="${i}" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Value of ${esc(item.expr)}" value="${esc(values[i])}">
      <span class="mark" aria-hidden="true"></span>
      <div class="note" hidden></div>
    </div>`).join("")}</div></div>`;
  const rows = Array.from(el.querySelectorAll(".item"));
  function mark(i, verdict) {
    const symbol = $(".mark", rows[i]), note = $(".note", rows[i]);
    symbol.textContent = !verdict ? "" : verdict.ok ? "✓" : "✗";
    symbol.className = "mark" + (!verdict ? "" : verdict.ok ? " ok" : " bad");
    note.textContent = (verdict && verdict.note) || "";
    note.hidden = !note.textContent;
  }
  const { grade, ...space } = boxSpace(r, rows.map(row => $("input", row)), values, mark);
  return {
    ...space,
    async check() {
      if (values.some(v => !v.trim())) return { ok: false, skip: true, message: "Answer every item first." };
      return grade((value, i) => judgeItem(value, items[i].answer), "are right.");
    },
    reveal: () => `<div class="label">The answers</div><pre><code class="language-text">${items.map(item =>
      esc(`${item.expr}  →  ${item.answer}`)).join("\n")}</code></pre><p>Make sure you see why each one is right.</p>`,
  };
}

function predictSpace(level, r, el) {
  if (level.table) return traceSpace(level, r, el);
  if (level.items) return itemsSpace(level, r, el);
  let text = typeof r.draft === "string" ? r.draft : "";
  el.innerHTML = `<div><div class="label">Code</div>${codeBlock(level.code)}</div>
    <div><div class="answer-label"><label class="label" for="answer">What it prints, exactly</label>
      ${level.output.includes("\t") ? `<button class="btn small" id="copy-tab" type="button">Copy a tab</button><span class="note-small" id="tab-note" aria-live="polite"></span>` : ""}</div>
    <textarea id="answer" class="answer-box" rows="${level.output.split("\n").length + 1}" spellcheck="false" autocapitalize="none"></textarea></div>`;
  const box = $("#answer", el);
  // The Tab key moves to the next control, so a tab in the output is pasted instead
  $("#copy-tab", el)?.addEventListener("click", async () => {
    let copied = false;
    try {
      await navigator.clipboard.writeText("\t");
      copied = true;
    } catch (e) {   // the older way, for browsers that don't allow the clipboard API here
      const temp = document.createElement("textarea");
      temp.value = "\t";
      document.body.append(temp);
      temp.select();
      copied = document.execCommand("copy");
      temp.remove();
    }
    $("#tab-note", el).textContent = copied ? "Copied. Paste it where the tab goes." : "Your browser didn't allow copying.";
    box.focus();
  });
  box.value = text;
  box.addEventListener("input", () => { text = box.value; setDraft(r, text); saveSoon(); edited(); });
  return {
    state: () => text,
    restore: value => { text = box.value = value; setDraft(r, text); save(); },
    blank: "",
    focus: () => autoFocus(box),
    answer: () => text,
    async check() {
      if (!text.trim()) return { ok: false, skip: true, message: "Type the output first." };
      if (Py.sameOutput(text, level.output)) return { ok: true };
      if (Py.sameOutput(singleQuoted(text, level.output), level.output)) {
        return { ok: false, error: "Wrong", message: "Python prints the strings in a list (or a dictionary, set, or tuple) with single quotes." };
      }
      const want = level.output.split("\n"), got = text.replace(/\n+$/, "").split("\n");
      let line = 0;
      while (line < want.length && line < got.length && got[line].trimEnd() === want[line].trimEnd()) line++;
      const where = line < want.length && line < got.length ? `Line ${line + 1} isn't right.`
        : got.length < want.length ? `The first ${got.length} lines are right, but the program prints more.`
          : `The program prints only ${plural(want.length, "line")}.`;
      return { ok: false, error: "Wrong", message: where };
    },
    reveal: () => `<div class="label">The output</div><pre><code class="language-text">${esc(level.output)}</code></pre>
      <p>Trace the code again to see why it prints this.</p>`,
  };
}

const MARK = /\{\{(.+?)\|([\d,]+)\}\}/g;

function clickSpace(level, r, el) {
  const marks = [];
  let html = "", last = 0, m;
  MARK.lastIndex = 0;
  while ((m = MARK.exec(level.code))) {
    html += highlight(level.code.slice(last, m.index));
    const k = marks.length;
    marks.push({ text: m[1], steps: m[2].split(",").map(Number) });
    html += `<button type="button" class="tok" data-k="${k}" aria-pressed="false">${highlight(m[1])}</button>`;
    last = MARK.lastIndex;
  }
  html += highlight(level.code.slice(last));
  let step = 0;
  const picked = new Set();
  const inOrder = () => Array.from(picked).sort((a, b) => a - b);
  el.innerHTML = `<div class="clickable"><pre><code>${html}</code></pre></div>
    <ol class="step-list">${level.steps.map(s => `<li>${s.replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ol>`;
  const tokens = Array.from(el.querySelectorAll(".tok"));
  const lis = Array.from(el.querySelectorAll(".step-list li"));
  const paint = () => {
    lis.forEach((li, i) => { li.className = i < step ? "done" : i === step ? "current" : ""; });
    tokens.forEach((t, k) => {
      t.classList.toggle("picked", picked.has(k));
      t.setAttribute("aria-pressed", picked.has(k) ? "true" : "false");
    });
  };
  tokens.forEach((t, k) => t.addEventListener("click", () => {
    // The previous step's answer stays green until the next click (and for good once every step is done)
    if (step < level.steps.length) tokens.forEach(tok => tok.classList.remove("found"));
    if (picked.has(k)) picked.delete(k); else picked.add(k);
    t.classList.remove("target");
    paint();
    edited();
  }));
  paint();
  const targets = () => new Set(marks.map((mk, k) => (mk.steps.includes(step + 1) ? k : -1)).filter(k => k >= 0));
  return {
    // Clear unclicks the current step's picks; finished steps stay finished
    state: inOrder,
    restore: list => {
      picked.clear();
      list.forEach(k => picked.add(k));
      paint();
    },
    blank: [],
    focus: () => {},
    answer: () => `step ${step + 1}: ` + inOrder().map(k => marks[k].text).join(", "),
    async check() {
      if (!picked.size) return { ok: false, skip: true, message: "Click at least one part of the code first." };
      const want = targets();
      const right = Array.from(picked).filter(k => want.has(k)).length;
      const wrong = picked.size - right;
      if (!wrong && right === want.size) {
        tokens.forEach((t, k) => { if (want.has(k)) t.classList.add("found"); t.classList.remove("target"); });
        picked.clear();
        step++;
        paint();
        if (step < level.steps.length) return { ok: true, partial: true, message: "On to the next step." };
        return { ok: true };
      }
      const all = `there ${want.size === 1 ? "is" : "are"} ${want.size} to find`;
      return { ok: false, error: "Wrong", message: `You picked ${right} right and ${wrong} wrong, and ${all}.` };
    },
    // Every step's answer, with the current step's also outlined in gold in the code
    reveal: () => {
      const want = targets();
      tokens.forEach((t, k) => t.classList.toggle("target", want.has(k)));
      const answers = level.steps.map((s, i) => `<li>${s.replace(/^<p>|<\/p>$/g, "")} ${marks
        .filter(mk => mk.steps.includes(i + 1)).map(mk => `<code>${esc(mk.text)}</code>`).join(", ")}</li>`).join("");
      return `<ol class="step-answers">${answers}</ol>` + (step < level.steps.length
        ? "<p>The current step's answer is also outlined in gold.</p>" : "");
    },
  };
}

function chooseSpace(level, r, el) {
  const chosen = level.questions.map((q, i) => {
    const c = Array.isArray(r.draft) ? r.draft[i] : null;
    return Number.isInteger(c) && c < q.options.length ? c : null;
  });
  el.innerHTML = `<div class="questions">${level.questions.map((q, qi) => `<div class="question">
      <div class="prompt prose">${q.prompt}</div>
      <div class="options" role="group">${q.options.map((o, oi) => `<button type="button" class="option" data-o="${oi}"
        aria-pressed="${chosen[qi] === oi}"><span class="radio" aria-hidden="true"></span><span>${o}</span></button>`).join("")}</div>
    </div>`).join("")}</div>`;
  colorCode(el);
  const groups = Array.from(el.querySelectorAll(".question"));
  groups.forEach((g, qi) => g.querySelectorAll(".option").forEach(btn => btn.addEventListener("click", () => {
    chosen[qi] = +btn.dataset.o;
    g.querySelectorAll(".option").forEach(b => { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); b.classList.remove("ok", "bad"); });
    setDraft(r, chosen.slice());
    save();
    edited();
  })));
  return {
    state: () => chosen.slice(),
    restore: list => {
      groups.forEach((g, qi) => {
        chosen[qi] = list[qi];
        g.querySelectorAll(".option").forEach(b => {
          b.setAttribute("aria-pressed", +b.dataset.o === chosen[qi] ? "true" : "false");
          b.classList.remove("ok", "bad");
        });
      });
      setDraft(r, chosen.slice());
      save();
    },
    blank: chosen.map(() => null),
    focus: () => {},
    answer: () => JSON.stringify(chosen.map((c, qi) => (c === null ? null : plain(level.questions[qi].options[c])))),
    async check() {
      if (chosen.some(c => c === null)) return { ok: false, skip: true, message: "Answer every question first." };
      let right = 0;
      groups.forEach((g, qi) => {
        const ok = chosen[qi] === level.questions[qi].answer;
        if (ok) right++;
        g.querySelectorAll(".option").forEach(b => {
          b.classList.remove("ok", "bad");
          if (+b.dataset.o === chosen[qi]) b.classList.add(ok ? "ok" : "bad");
        });
      });
      if (right === groups.length) return { ok: true };
      return { ok: false, error: "Wrong", message: `${right} of ${groups.length} are right. The wrong choices are marked in red.` };
    },
    reveal: () => {
      groups.forEach((g, qi) => g.querySelectorAll(".option").forEach(b =>
        b.classList.toggle("answer", +b.dataset.o === level.questions[qi].answer)));
      return "<p>The right answers are outlined in gold.</p>";
    },
  };
}

const MAX_INDENT = 6;   // of a line in an Arrange level
const DRAG_PX = 5;      // how far the mouse moves with its button down before a click becomes a drag

/**
 * Match lines of code (Ex: from a draft) with the pieces of an Arrange level. Returns a list of {k, indent}, where k is
 * the index of the piece and 4 spaces are 1 indent, or null if any of the lines isn't one of the pieces.
 */
function placeLines(level, lines) {
  if (!Array.isArray(lines)) return null;
  const placed = [];
  for (const line of lines) {
    const text = String(line).trim();
    const k = level.pieces.findIndex((piece, i) => piece === text && !placed.some(p => p.k === i));
    if (k < 0) return null;
    placed.push({ k, indent: Math.min(MAX_INDENT, Math.floor(String(line).search(/\S/) / 4)) });
  }
  return placed;
}

/**
 * An Arrange level (a Parsons problem): the student builds a program from lines, choosing their order and
 * indentation. The draft is the lines placed so far, as they would be typed, but without the starter code.
 */
function arrangeSpace(level, r, el) {
  const pieces = level.pieces;
  const starter = level.starter ? level.starter.split("\n") : [];
  let placed = placeLines(level, r.draft) || [];
  let selected = null;    // the index in placed of the line that the buttons and arrow keys change
  let wrongLine = null;   // the line of the program with an error, until the next change
  const isDef = line => /^\s*def\b/.test(line), isClass = line => /^\s*class\b/.test(line);
  const gaps = Math.max(0, [...starter, ...pieces].filter(isDef).length - 1);
  const extra = level.extras ? ` (${level.extras} of these ${level.extras === 1 ? "is" : "are"} extra)` : "";
  const tool = (what, label, icon) => `<button type="button" class="btn line-tool" data-do="${what}" title="${label}" aria-label="${label}">${icon}</button>`;
  el.innerHTML = `${setupHtml(level)}
    <div>
      <div class="program-head"><div class="label" id="program-label">Your program</div>
        <div class="line-tools" role="group" aria-label="Change the selected line">
          ${tool("up", "Move up", "↑")}${tool("down", "Move down", "↓")}${tool("out", "Indent less", "←")}${tool("in", "Indent more", "→")}${tool("remove", "Take out", "✕")}
        </div></div>
      <ol class="program" aria-labelledby="program-label" style="--rows:${starter.length + pieces.length - level.extras + gaps / 2}"></ol>
    </div>
    <div class="pool-box"><div class="label" id="pool-label">Lines to use${extra}</div>
      <ul class="pool" aria-labelledby="pool-label"></ul></div>
    <p class="sr-only" id="arrange-status" aria-live="polite"></p>`;
  const program = $(".program", el), pool = $(".pool", el), tools = Array.from(el.querySelectorAll(".line-tool"));

  const lines = () => placed.map(p => "    ".repeat(p.indent) + pieces[p.k]);
  const unused = () => pieces.map((_, k) => k).filter(k => !placed.some(p => p.k === k));
  const buttons = () => Array.from(el.querySelectorAll(".piece"));
  const placedButton = i => $(`.program .piece[data-i="${i}"]`, el);
  const poolButton = k => $(`.pool .piece[data-k="${k}"]`, el);
  const say = text => { $("#arrange-status", el).textContent = text; };
  const where = i => `Line ${starter.length + i + 1}, indented ${placed[i].indent}`;

  function draw() {
    // Each function has space above it, which isn't a line of the program, unless it's first in the program or a class
    const all = [...starter, ...placed.map(p => pieces[p.k])];
    const hasGap = n => n > 1 && isDef(all[n - 1]) && !isClass(all[n - 2]);
    const row = (n, inside) => `<li class="row${n === wrongLine ? " bad" : ""}${hasGap(n) ? " gap" : ""}"><span class="line-no" aria-hidden="true">${n}</span>${inside}</li>`;
    program.innerHTML = starter.map((line, i) => row(i + 1, `<code class="fixed">${highlight(line)}</code>`)).join("")
      + placed.map((p, i) => row(starter.length + i + 1, `<button type="button" class="piece" data-i="${i}" style="--indent:${p.indent}"
          aria-pressed="${i === selected}" aria-label="${where(i)}: ${esc(pieces[p.k])}"><code>${highlight(pieces[p.k])}</code></button>`)).join("")
      + (placed.length ? "" : '<li class="empty">Click, tap, or drag a line below to add it here.</li>');
    const left = unused();
    pool.innerHTML = left.map(k => `<li><button type="button" class="piece" data-k="${k}"><code>${highlight(pieces[k])}</code></button></li>`).join("")
      || '<li class="empty">You have used every line.</li>';
    for (const button of tools) button.disabled = selected === null;
  }
  /** Draw the program again after the student changes it, and save it. */
  function changed() {
    wrongLine = null;
    draw();
    setDraft(r, lines());
    save();
    edited();
  }
  const focus = button => { if (button) button.focus({ preventScroll: true }); };

  /** Put a line in the program, and select it. */
  function insert(at, k, indent) {
    placed.splice(at, 0, { k, indent });
    selected = at;
    changed();
    say(`Added. ${where(at)}.`);
  }

  /** The indentation for a new line: like the line above it, or one more after a colon. */
  function indentAt(at) {
    const above = at > 0 ? lines()[at - 1] : starter.length ? starter[starter.length - 1] : "";
    return Math.min(MAX_INDENT, above.match(/^ */)[0].length / 4 + (above.trimEnd().endsWith(":") ? 1 : 0));
  }

  /** Put a line after the selected one, or at the end. */
  function add(k) {
    const at = selected === null ? placed.length : selected + 1;
    const next = unused()[unused().indexOf(k) + 1];
    insert(at, k, indentAt(at));
    // On to the next line to add, for anyone using the keyboard
    const left = unused();
    focus(left.length ? poolButton(next ?? left[left.length - 1]) : placedButton(at));
  }

  /** Move, indent, or take out the selected line. */
  function change(what) {
    if (selected === null) return;
    const line = placed[selected];
    if (what === "remove") {
      placed.splice(selected, 1);
      selected = null;
      changed();
      say("Taken out.");
      focus(poolButton(line.k));
      return;
    }
    if (what === "in" || what === "out") {
      const indent = line.indent + (what === "in" ? 1 : -1);
      if (indent < 0 || indent > MAX_INDENT) return;
      line.indent = indent;
    } else {
      const to = selected + (what === "up" ? -1 : 1);
      if (to < 0 || to >= placed.length) return;
      placed.splice(selected, 1);
      placed.splice(to, 0, line);
      selected = to;
    }
    changed();
    say(`${where(selected)}.`);
  }

  function select(i) {
    selected = i;
    const focused = document.activeElement && document.activeElement.dataset.i;
    draw();
    if (focused !== undefined) focus(placedButton(focused));
  }

  for (const button of tools) button.addEventListener("click", () => change(button.dataset.do));
  program.addEventListener("click", e => {
    const piece = e.target.closest(".piece");
    if (!piece) return;
    const i = +piece.dataset.i;
    select(i === selected ? null : i);
    focus(placedButton(i));
  });
  pool.addEventListener("click", e => {
    const piece = e.target.closest(".piece");
    if (piece) add(+piece.dataset.k);
  });
  // The arrow keys change the selected line, and otherwise go from line to line
  const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "out", ArrowRight: "in", Delete: "remove", Backspace: "remove" };
  el.addEventListener("keydown", e => {
    const piece = e.target.closest(".piece");
    if (!piece || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (selected !== null && piece.dataset.i === String(selected)) {
      if (e.key === "Escape") {
        e.preventDefault();
        select(null);
      } else if (KEYS[e.key]) {
        e.preventDefault();
        change(KEYS[e.key]);
        if (selected !== null) focus(placedButton(selected));
      }
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const all = buttons();
      focus(all[all.indexOf(piece) + (e.key === "ArrowUp" ? -1 : 1)]);
    }
  });

  /**
   * Drag a line with the mouse: into the program, within it, or back out to the lines to use. Dropping it anywhere
   * else, or pressing Escape, leaves it where it was. A new line is indented as if it were clicked, and then dragging
   * it left or right changes its indentation. Touch isn't included, since a finger that moves is usually scrolling.
   * The browser's own drag and drop isn't used, because its drop event would count the line as pasted text (see
   * countPasted).
   */
  el.addEventListener("pointerdown", e => {
    const piece = e.target.closest(".piece");
    if (!piece || e.pointerType !== "mouse" || e.button !== 0) return;
    const from = piece.dataset.i === undefined ? null : +piece.dataset.i;
    const k = from === null ? +piece.dataset.k : placed[from].k;
    const box = piece.getBoundingClientRect(), dx = e.clientX - box.left, dy = e.clientY - box.top;
    let ghost = null, marker = null, target = null;   // target is where it would go: {at, indent}, "out", or null
    const inside = (node, x, y) => {
      const b = node.getBoundingClientRect();
      return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
    };

    function start() {
      ghost = piece.cloneNode(true);   // follows the mouse
      ghost.classList.add("ghost");
      ghost.setAttribute("aria-hidden", "true");
      el.append(ghost);
      piece.classList.add("lifted");
      marker = document.createElement("li");   // a bar where the line would go
      marker.className = "row marker";
      marker.innerHTML = '<span class="line-no"></span><span class="bar"><span class="step"></span></span>';
      document.body.classList.add("dragging");
    }
    function move(ev) {
      if (!ghost) {
        if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < DRAG_PX) return;
        start();
      }
      ghost.style.left = `${ev.clientX - dx}px`;
      ghost.style.top = `${ev.clientY - dy}px`;
      target = null;
      if (inside(program, ev.clientX, ev.clientY)) {
        const others = Array.from(program.querySelectorAll(".piece")).filter(other => other !== piece);
        const middle = other => { const b = other.getBoundingClientRect(); return (b.top + b.bottom) / 2; };
        const at = others.filter(other => middle(other) < ev.clientY).length;
        program.insertBefore(marker, at < others.length ? others[at].parentNode : null);
        // The marker has the same columns as the program's lines, and the width of one indent to measure
        const left = $(".line-no", marker).getBoundingClientRect().right, step = $(".step", marker).offsetWidth;
        const indent = from === null ? indentAt(at) : Math.max(0, Math.min(MAX_INDENT, Math.round((ev.clientX - dx - left) / step)));
        marker.style.setProperty("--indent", indent);
        target = { at, indent };
      } else {
        marker.remove();
        if (from !== null && inside($(".pool-box", el), ev.clientX, ev.clientY)) target = "out";
      }
    }
    function end(drop) {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", escape, true);
      if (!ghost) return;   // it was a click
      ghost.remove();
      marker.remove();
      piece.classList.remove("lifted");
      document.body.classList.remove("dragging");
      // The button's release may also be a click, which would add or select a line
      const swallow = ev => { ev.preventDefault(); ev.stopPropagation(); };
      addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", swallow, true));
      if (!drop || !target || !el.isConnected) return;
      if (target === "out") {
        selected = from;
        change("remove");
      } else {
        if (from !== null) placed.splice(from, 1);
        insert(target.at, k, target.indent);
        focus(placedButton(target.at));
      }
    }
    const up = () => end(true), cancel = () => end(false);
    const escape = ev => {
      if (ev.key !== "Escape" || !ghost) return;
      ev.stopPropagation();
      cancel();
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", escape, true);
  });
  draw();

  const answer = () => [...starter, ...lines()].join("\n");
  return {
    state: lines,
    restore: list => {
      placed = placeLines(level, list) || [];
      selected = null;
      changed();
    },
    blank: [],
    focus: () => {},
    answer,
    async check() {
      const left = unused().length;
      if (!placed.length) return { ok: false, skip: true, message: "Add some lines to your program first." };
      if (left > level.extras) {
        const count = left === 1 ? "There is 1 left" : `There are ${left} left`;
        return { ok: false, skip: true, message: level.extras
          ? `Your program needs more lines. ${count}, and only ${level.extras} of them ${level.extras === 1 ? "is" : "are"} extra.`
          : `Use every line first. ${count}.` };
      }
      const result = await Py.check(level, answer());
      wrongLine = result.ok ? null : result.line || null;
      select(null);
      return result;
    },
    reveal: () => `<div class="label">One correct answer</div>${codeBlock(level.solution)}
      <p>Make sure you see why each line goes where it does.</p>`,
  };
}

const SPACES = { write: writeSpace, fill: fillSpace, predict: predictSpace, click: clickSpace, choose: chooseSpace, arrange: arrangeSpace };

/* ---------- labs ---------- */

/** The buttons that go to the previous and next level, or the previous and next lab. */
const pager = (kind, prev, next) => `<nav class="pager">
  ${prev ? `<a class="btn quiet" href="#/${kind}/${prev.id}" title="Previous ${kind} ( , )" aria-keyshortcuts=",">← Previous</a>` : "<span></span>"}
  ${next ? `<a class="btn" href="#/${kind}/${next.id}" title="Next ${kind} ( . )" aria-keyshortcuts=".">Next →</a>` : ""}
</nav>`;

const labCard = lab => `<section class="card lab-card">
  <h2><a href="#/lab/${lab.id}">Lab: ${esc(lab.title)}</a></h2> <p>${inline(lab.card)}</p>
</section>`;

function renderLab(lab) {
  const chapter = CHAPTERS.find(c => c.id === lab.after), number = CHAPTERS.indexOf(chapter) + 1, at = LABS.indexOf(lab);
  view.innerHTML = `<article class="card lab">
    <div class="eyebrow">Lab · After Chapter ${number}: ${esc(chapter.title)}</div>
    <div class="title-row"><h1>${esc(lab.title)}</h1>
      <span class="difficulty">Difficulty: ${ratingIcon(lab.difficulty)}</span></div>
    <div class="lab-open"><p class="note-small">A lab is a longer program that you write in the PyTrail IDE. Everything this lab needs is in <strong>Chapters 1–${number}</strong>.
      The IDE opens in another tab, so you can put the two side by side.</p>
      <a class="btn primary" id="lab-button" href="ide.html#${lab.id}" target="pytrail-ide">Open in IDE</a></div>
    <div class="prose">${lab.text}</div>
    ${pager("lab", LABS[at - 1], LABS[at + 1])}
  </article>`;
  colorCode(view);
}

/* ---------- toolbox ---------- */

/** The levels of a chapter with a saved answer, which Clear my answers can erase (their records stay). */
function answered(chapter) {
  return chapter.levels.filter(level => {
    const r = state.levels[level.id];
    if (!r || !hasDraft(r, level.type)) return false;
    return !(level.type === "write" && r.draft.trim() === startCode(level.starter).trim());   // only the starter code
  });
}

function renderToolbox() {
  const c = counts();
  const next = c.unfinished ? firstUnfinished() : pick(LEVELS);
  view.innerHTML = `<div class="toolbox-head">
      <div><h1>Your toolbox</h1>
      <p>Every level you finish adds a tool here. Use this page as a reference when you're solving problems,
      and to see what you still have left to practice. Click a chapter to open it.</p></div>
      <div class="row"><button class="btn" id="expand-all" type="button">Expand all</button>
      <button class="btn" id="collapse-all" type="button">Collapse all</button>
      <button class="btn" id="print-button" type="button">Print</button>
      <a class="btn primary" href="#/level/${next.id}">${c.unfinished ? "Keep going" : "Review a random level"} →</a></div>
    </div>
    <div class="drawers">${CHAPTERS.map((chapter, ci) => {
      const done = chapter.levels.filter(level => resultOf(level.id));
      const full = done.length === chapter.levels.length;
      const clearable = answered(chapter).length;
      const terms = done.flatMap(level => (level.terms || []).map(t => ({ ...t, level })));
      return `<section class="card drawer-card${full ? " full" : ""}">
        <h2 class="drawer-heading"><button class="drawer-toggle" type="button" aria-expanded="false" aria-controls="drawer-${ci}">
          <span class="chevron" aria-hidden="true"></span>
          <span class="drawer-head">
            <span class="drawer-main">
              <span class="drawer-title"><span class="drawer-name">${ci + 1}. ${esc(chapter.title)}</span>${full ? '<span class="badge">✓ Complete</span>' : ""}</span>
              <span class="drawer-intro">${plain(chapter.intro)}</span>
            </span>
            <span class="drawer-side">
              <span class="drawer-meta">${done.length} of ${chapter.levels.length} levels</span>
              <span class="mini-bar" aria-hidden="true"><span style="width:${(100 * done.length / chapter.levels.length).toFixed(1)}%"></span></span>
            </span>
          </span>
        </button></h2>
        <div class="drawer-body" id="drawer-${ci}">
        <div class="tools">${chapter.levels.map(level => resultOf(level.id)
          ? `<div class="tool done"><a class="tool-name" href="#/level/${level.id}"><span class="check">✓</span> ${esc(level.title)}</a>
              <div class="prose">${level.toolbox}</div></div>`
          : `<div class="tool locked"><a class="tool-name" href="#/level/${level.id}">${esc(level.title)}</a>
              <span>Not finished yet</span></div>`).join("")}</div>
        ${terms.length ? `<dl class="glossary">${terms.map(t => `<div><dt><a href="#/level/${t.level.id}" title="Defined in ${esc(t.level.title)}">${inline(t.term)}</a></dt>: <dd>${inline(t.meaning)}</dd></div>`).join("")}</dl>` : ""}
        ${clearable ? `<div class="drawer-clear" data-ci="${ci}">
          <button class="btn danger-outline small clear-ask" type="button">Clear my answers…</button>
          <div class="confirm" hidden><p>Clear your answers in the
            ${plural(clearable, "level")} of this chapter that have one? Your credit for finished levels stays.</p>
            <div class="row"><button class="btn small clear-yes" type="button">Clear them</button>
            <button class="btn quiet small clear-no" type="button">Cancel</button></div></div>
        </div>` : ""}
        </div>
      </section>${labsAfter(chapter).map(labCard).join("")}`;
    }).join("")}</div>`;
  colorCode(view);
  // A tool with a line too long for half of a printed page spans both columns there (see style.css)
  for (const tool of view.querySelectorAll(".tool.done")) {
    const lines = Array.from(tool.querySelectorAll("pre"), pre => pre.textContent.split("\n")).flat();
    tool.classList.toggle("wide", lines.some(line => line.length > WIDE_TOOL));
  }
  $("#print-button").addEventListener("click", () => window.print());
  // Clearing a chapter's answers asks first, since it affects levels the student isn't looking at
  for (const box of view.querySelectorAll(".drawer-clear")) {
    const ask = $(".clear-ask", box), confirm = $(".confirm", box);
    ask.addEventListener("click", () => { confirm.hidden = false; ask.hidden = true; $(".clear-no", box).focus(); });
    $(".clear-no", box).addEventListener("click", () => { confirm.hidden = true; ask.hidden = false; ask.focus(); });
    $(".clear-yes", box).addEventListener("click", () => {
      const levels = answered(CHAPTERS[+box.dataset.ci]);
      for (const level of levels) setDraft(state.levels[level.id], null);
      save();
      box.innerHTML = `<p class="cleared" role="status">✓ Cleared your answers in ${plural(levels.length, "level")}.</p>`;
    });
  }
  // Each chapter opens and closes, one at a time or all at once; style.css shows them all when printing
  const toggles = Array.from(view.querySelectorAll(".drawer-toggle"));
  const setOpen = (button, open) => {
    button.setAttribute("aria-expanded", String(open));
    button.closest(".drawer-card").classList.toggle("open", open);
  };
  for (const button of toggles) {
    button.addEventListener("click", () => setOpen(button, button.getAttribute("aria-expanded") !== "true"));
  }
  $("#expand-all").addEventListener("click", () => toggles.forEach(b => setOpen(b, true)));
  $("#collapse-all").addEventListener("click", () => toggles.forEach(b => setOpen(b, false)));
}

/* ---------- progress file ---------- */

async function checksum(data) {
  if (!(window.crypto && crypto.subtle)) return "unavailable";
  const bytes = new TextEncoder().encode(SALT + JSON.stringify(data));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

async function exportData() {
  const c = counts();
  const levels = {};
  for (const level of LEVELS) {
    const r = state.levels[level.id];
    if (!r) continue;
    levels[level.id] = {
      result: r.result || "unfinished",
      hint: r.hint,
      shown: r.shown,
      first_seen: r.first_seen,
      finished: r.finished,
      active_seconds: Math.round(r.active_ms / 1000),
      tries: r.tries,
      pasted: r.pasted || 0,
      attempts: r.attempts,
    };
    // The answer on the level's screen, so uploading the file on another computer brings it back
    if (r.draft !== null && r.draft !== undefined && r.draftType === level.type) {
      levels[level.id].draft = typeof r.draft === "string" ? r.draft.slice(0, MAX_ANSWER) : r.draft;
    }
    if (Number.isInteger(r.load)) levels[level.id].load = r.load;
  }
  const data = {
    app: APP,
    version: LEVELS_VERSION,
    student: { name: state.student.name, email: state.student.email, ...(Google.account() && { google: Google.account().email }) },
    install: state.install,
    created: state.created,
    exported: iso(),
    total_levels: LEVELS.length,
    summary: {
      solved: c.solved, hinted: c.hinted, shown: c.shown, unfinished: c.unfinished, attempts: c.attempts,
      active_minutes: Math.round(state.active_ms / 60000), days_played: state.days.length,
    },
    days: state.days.slice(),
    loads: state.loads.slice(),
    emails: state.emails.slice(),
    levels,
  };
  data.checksum = await checksum(data);
  return data;
}

const progressText = async () => JSON.stringify(await exportData(), null, 1);

/** Check that a progress file wasn't edited. Throws an Error with a message for the student if it was. */
async function checkFile(data) {
  if (!window.crypto || !crypto.subtle) return;   // a page served over plain http can't check
  const { checksum: claimed, ...rest } = data;
  if (claimed !== await checksum(rest)) throw new Error("This progress file was changed after it was downloaded, so it can't be uploaded.");
}

const MAX_LISTED = 10;   // files named when asking whether to replace them

/**
 * Upload a backup, a progress file, or any other zip of text files. Everything is checked first, so that a file that is
 * refused or canceled changes nothing. Returns a message that says what was added, or null if canceled. Throws an
 * Error with a message for the student if it can't be done.
 */
async function uploadFile(file) {
  const zipped = new TextDecoder().decode(await file.slice(0, 2).arrayBuffer()) === "PK";
  const { added, count, skipped, progress } = zipped ? await readBackup(file)
    : { added: new Map(), count: 0, skipped: [], progress: asProgress(await file.text()) };
  if (!zipped && !progress) throw new Error("That file couldn't be read. Choose a file that you downloaded from PyTrail.");
  if (progress) await checkFile(progress);
  const merge = () => mergeBackup(savedIndex(), added);
  const { replaced } = added.size ? merge() : { replaced: [] };   // before asking, in case there isn't enough room

  const questions = [], mine = sameEmail(state.student.email), theirs = progress ? sameEmail(progress.student && progress.student.email) : "";
  if (mine && theirs && theirs !== mine) {
    questions.push(`The progress in this file belongs to ${theirs}, but this browser has ${mine}. Levels from the file will stay marked as done by ${theirs}, which your instructor can see.`);
  }
  const missing = progress ? ["name", "email"].filter(key => !(progress.student && progress.student[key])) : [];
  if (missing.length) {
    questions.push(`The progress in this file has no ${missing.join(" or ")}. If you're taking a course, your instructor may not be able to tell that the levels are yours. ` +
      `To fix the file, cancel, add your ${missing.join(" and ")} on the computer where you downloaded the file, and download the file again.`);
  }
  if (replaced.length) {
    const many = replaced.length > 1, more = replaced.length - MAX_LISTED;
    questions.push(`The file has ${many ? "different versions of files" : "a different version of a file"} that you already have in the IDE, and will replace ${many ? "them" : "yours"}, along with any unsaved changes: ` +
      `${replaced.slice(0, MAX_LISTED).map(path => `\`${path}\``).join(", ")}${more > 0 ? `, and ${more} more` : ""}. This can't be undone.`);
  }
  if (questions.length && !await ask({ title: "Upload this file?", text: questions.join("\n"), button: "Upload", danger: replaced.length > 0 })) return null;

  if (added.size) {
    writeBackup(merge().writes);   // merged again, since the IDE may have saved something by now
    Google.changed(true, [IDE_FILES]);
  }
  const done = [];
  if (progress) done.push(`${plural(importData(progress), "level")} updated`);
  if (added.size) done.push(`${plural(count, "IDE file")} in ${plural(added.size, "workspace")}`);
  return `✓ Uploaded: ${done.join(", and ")}.${skipped.length ? ` Skipped, since the IDE has only text files: ${skipped.join(", ")}` : ""}`;
}

// What to use for a value in an uploaded file, which anyone could have changed: the value, if it's the right kind
const asNumber = value => (Number.isFinite(value) && value > 0 ? value : 0);
const asText = value => (typeof value === "string" ? value : "");
const asTime = value => (/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(asText(value)) && Date.parse(value) ? value : null);   // Date.parse() alone allows HTML
const asList = value => (Array.isArray(value) ? value : []);
const isObject = value => value !== null && typeof value === "object";

/** A level's attempts from an uploaded file. */
const asAttempts = value => asList(value).filter(isObject).slice(-MAX_ATTEMPTS).map(a => ({
  t: asNumber(a.t), answer: asText(a.answer).slice(0, MAX_ANSWER), ok: a.ok === true, ...(a.error && { error: asText(a.error) }),
}));

/** The index of a file's source in state.loads, adding it the first time. */
function loadIndex(source) {
  const email = sameEmail(asText(source.email)), install = asText(source.install);
  let i = state.loads.findIndex(l => l.email === email && l.install === install);
  if (i < 0) {
    state.loads.push({ email, install, at: asTime(source.at) || iso() });
    i = state.loads.length - 1;
  }
  return i;
}

/** Whether a record has an answer worth showing (not blank, and for the level's current type). */
const hasDraft = (r, type) => r.draftType === type && (typeof r.draft === "string" ? r.draft.trim() !== ""
  : Array.isArray(r.draft) && r.draft.some(v => v !== null && v !== ""));

/**
 * Merge a progress file into the saved progress: for each level, keep whichever record is further along.
 * A record taken from the file is marked with where it came from (an index into state.loads): the file
 * itself, or, if the file had loaded it from somewhere else, that original source. The checksum doesn't prove that the
 * app wrote the file, so only values of the right kind are used, since some of them are shown on the page.
 */
function importData(data) {
  const student = isObject(data.student) ? { name: asText(data.student.name), email: sameEmail(asText(data.student.email)) } : { name: "", email: "" };
  const self = { email: student.email, install: data.install };
  const sources = JSON.parse(JSON.stringify(asList(data.loads)));
  // A file saved before format 2 may have its sources' @jmu.edu rewritten (see unaliasLoads)
  unaliasLoads(sources, [student.email, ...asList(data.emails).map(e => e && e.email)]);
  let taken = 0;
  for (const [saved, lv] of Object.entries(data.levels)) {
    const id = Object.hasOwn(RENAMED, saved) ? RENAMED[saved] : saved;
    if (!Object.hasOwn(BY_ID, id) || !isObject(lv)) continue;
    const mine = state.levels[id], attempts = asAttempts(lv.attempts);
    const theirs = {
      first_seen: asTime(lv.first_seen), finished: asTime(lv.finished), result: ["solved", "shown"].includes(lv.result) ? lv.result : null,
      hint: !!lv.hint, shown: !!lv.shown, active_ms: asNumber(lv.active_seconds) * 1000, tries: asNumber(lv.tries) || attempts.length,
      misses: distinctMisses(attempts), attempts, draft: fileDraft(BY_ID[id], lv, attempts), draftType: BY_ID[id].type,
      draft_at: Date.parse(lv.finished || lv.first_seen) || 0, pasted: asNumber(lv.pasted),
    };
    if (!mine || (!mine.finished && (theirs.finished || theirs.tries > mine.tries))) {
      theirs.load = loadIndex(Number.isInteger(lv.load) && isObject(sources[lv.load]) ? sources[lv.load] : self);
      state.levels[id] = theirs;
      taken++;
    } else if (!hasDraft(mine, BY_ID[id].type) && hasDraft(theirs, BY_ID[id].type)) {   // keep this browser's record, but show the file's answer
      setDraft(mine, theirs.draft);
      mine.draftType = theirs.draftType;
    }
  }
  for (const day of asList(data.days)) if (/^\d{4}-\d\d-\d\d$/.test(asText(day)) && !state.days.includes(day)) state.days.push(day);
  state.days.sort();
  if (data.summary) state.active_ms = Math.max(state.active_ms, asNumber(data.summary.active_minutes) * 60000);
  if (data.student && !state.student.email) setStudent(student.name || state.student.name, student.email);
  save();
  return taken;
}

const dialog = $("#dialog");

/* ---------- your data ---------- */

const statBox = (number, label) => `<div class="stat"><b>${esc(number)}</b><span>${label}</span></div>`;
const countBox = (n, word, rest = "") => statBox(n.toLocaleString(), `${word}${n === 1 ? "" : "s"}${rest}`);

/** The totals for the levels. */
function statsHtml() {
  const c = counts(), answers = LEVELS.filter(level => state.levels[level.id] && hasDraft(state.levels[level.id], level.type)).length;
  return statBox(c.solved, `solved${c.hinted ? ` (${c.hinted} with a hint)` : ""}`) + statBox(c.shown, "finished with Show me")
    + statBox(c.unfinished, "still to do") + countBox(c.attempts, "attempt") + statBox(minutes(state.active_ms), "active time")
    + countBox(state.days.length, "day", " worked") + countBox(answers, "saved answer") + statBox(savedSize([STORE]), "saved data");
}

/** The totals for the IDE, from what it has saved. */
function ideStatsHtml() {
  const { spaces } = savedIndex();
  const texts = spaces.flatMap(({ id }) => Object.values(savedSpace(id).files));
  const lines = texts.reduce((sum, text) => sum + text.split("\n").filter(line => line.trim()).length, 0);
  let keys = [];
  try { keys = Object.keys(localStorage).filter(key => key.startsWith(IDE_STORE)); } catch (e) { /* the browser's storage is turned off */ }
  return countBox(spaces.length, "workspace") + countBox(texts.length, "file") + countBox(lines, "line", " of text") + statBox(savedSize(keys), "saved data");
}

/** How much the browser has saved under some keys, such as "57 KB". */
function savedSize(keys) {
  const size = keys.reduce((sum, key) => sum + sizeOfKey(key), 0);
  return size < 1e6 ? `${Math.ceil(size / 1000)} KB` : `${(size / 1e6).toFixed(1)} MB`;
}

// What the student can erase: [id, name, what it includes]
const ERASABLE = [
  ["levels", "Level progress", "every level you've finished, your answers, attempts, and active time, your toolbox, and your name and email"],
  ["files", "IDE files", "all of your workspaces, including your labs, the Trash, and your shell commands"],
  ["layout", "IDE layout", "the places and sizes of the panes"],
  ["prefs", "Preferences", "light or dark mode"],
];

function renderData() {
  state.asked = true;   // no need for the message that says where this page is
  save();
  view.innerHTML = `<div class="start data">
    <section class="card">
      <div class="back-row"><h1>Your data</h1>${backLink()}</div>
      <p class="section-lead"><span id="where-saved"></span> For more, see <a href="privacy.html">Privacy and terms</a>.</p>
      <details><summary>What PyTrail saves</summary>
        <ul>
          <li><b>For each level you open:</b> when you opened and finished the level, the result, whether you used Hint or Show me, your last ${MAX_ATTEMPTS} attempts, your active time, how much text you pasted, and your latest answer</li>
          <li><b>For all of the levels:</b> the days you worked, your total active time, the level you opened last, your name and email, any earlier emails, and where your uploaded progress files came from</li>
          <li><b>For the IDE:</b> your workspaces and files, any unsaved changes, the Trash, the open tabs and the place of the cursor in each file, your latest shell commands, and the layout</li>
          <li><b>For this browser:</b> light or dark mode, if you chose one, and a random id, which shows which browser a progress file came from, and the last month when PyTrail counted this browser</li>
          ${Google.isAvailable ? "<li><b>If you sign in with Google:</b> your Google name, email, picture, and account number, a temporary key for PyTrail's folder in your Google Drive, and what was synced last</li>" : ""}
        </ul>
        <p>Your data stays in this browser unless you download a file${Google.isAvailable ? " or sign in with Google" : ""}.
          PyTrail also counts visits to its pages, and how many browsers are used each month, but sends nothing from this list.</p></details>
      <h3>Levels</h3>
      <div class="stats" id="level-stats">${statsHtml()}</div>
      <p class="note-small">Active time counts only while you are typing, clicking, or scrolling in the levels. These numbers don't include labs, or anything else you do in the IDE.</p>
      <h3>IDE</h3>
      <div class="stats" id="ide-stats">${ideStatsHtml()}</div>
    </section>
    ${Google.isAvailable ? '<section class="card" id="google-card"></section>' : ""}
    <section class="card">
      <h2>Submit to a course</h2>
      <p class="section-lead">If you're taking a course, your instructor may ask for your progress file, which has your results, attempts, and active time for each level.</p>
      ${studentFields()}
      <div class="row"><button class="btn primary" id="download-button" type="button">Download progress</button></div>
      <p class="note-small" id="google-note" hidden></p>
      <p class="note-small" id="download-note" aria-live="polite"></p>
    </section>
    <section class="card">
      <h2>Back up or move</h2>
      <p class="section-lead">A backup has all of your work: your progress in the levels, and your files in the IDE. To move to another computer, download a backup here, and upload the file there.</p>
      <p>Uploading happens only in your browser, and keeps the work that is already there. For each level, whichever record is further along is kept, and PyTrail asks before replacing any files.</p>
      <div class="row">
        <button class="btn primary" id="backup-button" type="button">Download backup</button>
        <button class="btn" id="upload-button" type="button">Upload backup</button>
        <input type="file" id="upload-input" accept=".zip,.json,application/zip,application/json" hidden>
      </div>
      <p class="gold-note" id="draft-note" hidden></p>
      <p class="gold-note" id="backup-note" aria-live="polite" hidden></p>
      <p class="load-note" id="load-note" aria-live="polite" hidden></p>
    </section>
    <section class="card">
      <h2>Start over</h2>
      <p>Choose what to erase<span id="erase-where"></span>. To keep a copy of your work, download a backup first.</p>
      <div class="choices">${ERASABLE.map(([id, name, what]) => `
        <label><input type="checkbox" id="erase-${id}"> <span><b>${name}:</b> ${what}</span></label>`).join("")}
      </div>
      <div class="row"><button class="btn danger-outline" id="erase-button" type="button" disabled>Erase…</button></div>
      <div class="confirm" id="erase-confirm" hidden>
        <p><strong id="erase-question"></strong> This can't be undone.</p>
        <div class="field">
          <label for="erase-word">To confirm, type <kbd>erase</kbd> below.</label>
          <input id="erase-word" type="text" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
        <div class="row">
          <button class="btn danger" id="erase-yes" type="button" disabled>Erase</button>
          <button class="btn" id="erase-no" type="button">Cancel</button>
        </div>
      </div>
      <p class="load-note ok" id="erase-note" aria-live="polite" hidden></p>
    </section>
  </div>`;
  setUpStudent();
  setUpGoogle();
  $("#download-button").addEventListener("click", async () => {
    $("#download-note").textContent = "";
    if (!readStudent()) {
      showStudentError(BAD_EMAIL);
      return;
    }
    markSaved();
    if (!await askStudent()) return;
    download(PROGRESS_FILE, await progressText());   // the autograder expects this name
    const missing = missingStudent();
    $("#download-note").textContent = missing.length ? `Downloaded without your ${missing.join(" or ")}.`
      : "Downloaded. If your course uses Gradescope, submit this file there.";
  });
  $("#backup-button").addEventListener("click", async () => {
    readStudent();   // an email that isn't valid stays as it was
    noteDrafts();   // the IDE may be open in another tab
    download(`${BACKUP}.zip`, makeZip({ [PROGRESS_FILE]: await progressText(), ...backupContents(savedIndex().spaces) }), "application/zip");
    const missing = missingStudent(), note = $("#backup-note"), words = missing.join(" and ");
    if (!note) return;   // left the page already
    note.hidden = !missing.length;
    note.innerHTML = `Downloaded, but the backup doesn't have your ${missing.join(" or ")}. If you're taking a course,
      <button class="text-link" type="button">add your ${words}</button>, and then download the backup again.`;
    $("button", note).addEventListener("click", () => $(`#f-${missing[0]}`).focus());
  });
  $("#upload-button").addEventListener("click", () => $("#upload-input").click());
  $("#upload-input").addEventListener("change", async e => {
    const file = e.target.files[0];
    e.target.value = "";   // so uploading the same file again still counts as a change
    if (!file) return;
    let text, ok = true;
    try { text = await uploadFile(file); } catch (err) { text = err.message; ok = false; }
    renderMeter();
    const note = $("#load-note");
    if (!text || !note) return;   // canceled, or left the page already
    $("#level-stats").innerHTML = statsHtml();
    $("#ide-stats").innerHTML = ideStatsHtml();
    showStudent();   // a file uploaded to a browser without a name and email brings them along
    warnEmail();
    note.textContent = text;
    note.className = `load-note ${ok ? "ok" : "bad"}`;
    note.hidden = false;
  });
  setUpErase();
  noteDrafts();
}

const unsavedFiles = n => `${plural(n, "file")} in the IDE ${n === 1 ? "has" : "have"} unsaved changes`;

/** Say that a backup has only saved files, if there are unsaved changes in the IDE. */
function noteDrafts() {
  const n = countDrafts(), note = $("#draft-note");
  note.hidden = !n;
  note.textContent = `${unsavedFiles(n)}, which won't be in the backup. To include the changes, save ${n === 1 ? "the file" : "the files"} in the IDE first.`;
}

/** The checkboxes and buttons under "Start over". */
function setUpErase() {
  const button = $("#erase-button"), confirm = $("#erase-confirm"), word = $("#erase-word"), yes = $("#erase-yes");
  const chosen = () => ERASABLE.filter(([id]) => $(`#erase-${id}`).checked);
  const names = () => {
    const list = chosen().map(([, name]) => name.replace(/^[LP]/, c => c.toLowerCase()));
    return list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")}, and ${list.at(-1)}`;
  };
  const typed = () => word.value.trim().toLowerCase() === "erase";
  const close = () => {
    confirm.hidden = true;
    word.value = "";
    yes.disabled = true;
  };
  const choose = () => {
    button.disabled = !chosen().length;
    $("#erase-question").textContent = `Erase your ${names()}?`;
    if (button.disabled) close();
  };
  for (const [id] of ERASABLE) $(`#erase-${id}`).addEventListener("change", choose);
  choose();   // some browsers keep the checkmarks when the page is reloaded
  button.addEventListener("click", () => {
    confirm.hidden = false;
    word.focus();
  });
  word.addEventListener("input", () => { yes.disabled = !typed(); });
  word.addEventListener("keydown", e => { if (e.key === "Enter" && typed()) yes.click(); });
  $("#erase-no").addEventListener("click", close);
  yes.addEventListener("click", () => {
    const erase = Object.fromEntries(chosen().map(([id]) => [id, true])), done = `✓ Erased your ${names()}.`;
    if (erase.levels) {
      state = { ...freshState(), account: state.account };
      state.erased = Date.now();   // so that other tabs drop what they have, too
      save();
    }
    if (erase.files || erase.layout) eraseIde(erase);
    // If nobody is signed in, erasing is only for this browser, so signing in later brings back what the account has
    if (!Google.account()) Google.forget([...(erase.levels ? [PROGRESS.name] : []), ...(erase.files ? [IDE_FILES.name] : [])]);
    if (erase.prefs) {
      try { localStorage.removeItem(THEME); } catch (e) { /* the browser's storage is turned off */ }
      delete document.documentElement.dataset.theme;
    }
    view.innerHTML = "";   // so that drawing the page again doesn't save the old name and email
    route();
    $("#erase-note").textContent = done;
    $("#erase-note").hidden = false;
    $("#erase-note").scrollIntoView({ block: "center" });
    if (Google.account() && (erase.levels || erase.files)) useGoogle(syncNow);   // so that the other devices erase it too
  });
}

closeFromBackdrop(dialog);

/* ---------- signing in with Google (on the Your data page) ---------- */

// The two files in Drive, for Google.sync(). A browser's install and account aren't part of the progress
const PROGRESS = {
  name: "progress.json",
  format: FORMAT,
  body() {
    save();
    const { install, account, ...rest } = state;
    return rest;
  },
  baseOf: data => data.active_ms || 0,
  merge(data, base) {
    save();   // which first merges anything that another tab saved
    const theirs = migrate(data), shown = current.level && state.levels[current.level.id];
    if (shown && shown === editedHere && theirs.levels[current.level.id]) {
      shown.draft_at = Math.max(shown.draft_at, (theirs.levels[current.level.id].draft_at || 0) + 1);
    }
    mergeIn(theirs, base);
    save();
  },
};
const IDE_FILES = ideFiles((data, base) => Google.addCopies(mergeIde(data, base).copies));
const PARTS = [PROGRESS, IDE_FILES];

let googleBusy = false, googleText = "", googleOk = true;   // what the card says below its buttons

function drawGoogle() {
  const card = $("#google-card"), account = Google.account();
  if (!$("#where-saved")) return;   // another page
  $("#where-saved").textContent = account ? "Everything you do in PyTrail is saved in this browser. Your progress and your saved files are also in your Google account."
    : "Everything you do in PyTrail is saved only in this browser. Clearing the browser's data erases your work, so download a backup now and then.";
  $("#erase-where").textContent = account ? " from this browser, your Google account, and your other devices" : " from this browser";
  $("#google-note").hidden = !account;
  if (account) $("#google-note").textContent = `The file will also have the address of your Google account, ${account.email}.`;
  if (!card) return;
  const synced = Google.syncedAt(), day = synced && Sync.dayOf(synced) === today() ? {} : { month: "long", day: "numeric" };
  const when = synced ? `Last synced ${new Date(synced).toLocaleString([], { ...day, hour: "numeric", minute: "2-digit" })}.` : "Not synced yet.";
  card.innerHTML = account ? `<h2>Google account</h2>
    <p>You are signed in as <b>${esc(account.name || account.email)}</b>${account.name ? ` (${esc(account.email)})` : ""}. ${when}</p>
    <div class="row">
      <button class="btn primary" type="button" data-google="sync">Sync now</button>
      <button class="btn" type="button" data-google="sign-out">Sign out…</button>
      <button class="btn" type="button" data-google="disconnect">Disconnect from Google…</button>
    </div>` : `<h2>Use PyTrail on more than one device</h2>
    <p>If you sign in, PyTrail keeps a copy of your work in your Google Drive, in a hidden folder. PyTrail can't see your other files. The author of PyTrail can't see your account or your work. Signing in is optional. When you come back to PyTrail later, you may need to click <b>Resume syncing</b>.</p>
    <div class="row"><button class="btn google" type="button" data-google="sign-in">${GOOGLE_LOGO} Sign in with Google</button></div>`;
  for (const button of card.querySelectorAll("button")) button.disabled = googleBusy;
  const { kind, text: problem } = Google.status();
  if (!googleText && !googleBusy && kind) {
    card.insertAdjacentHTML("beforeend", `<p class="gold-note">${kind === "click" ? "Syncing is paused, because PyTrail's access to your Google Drive lasts about an hour. To resume, click <b>Sync now</b>." : `Not synced: ${esc(problem)}`}</p>`);
  }
  card.insertAdjacentHTML("beforeend", `<p class="load-note ${googleBusy ? "" : googleOk ? "ok" : "bad"}" id="google-status" role="status"${googleText ? "" : " hidden"}>${inline(googleText)}</p>`);
  const copies = Google.copies();
  if (copies.length) {
    card.insertAdjacentHTML("beforeend", `<div class="gold-note"><p>${copies.length === 1 ? "A file" : "Some files"} in the IDE changed on two devices, so you have both versions:</p>
      <ul>${copyNames(copies).map(names => `<li>${names}</li>`).join("")}</ul>
      <button class="btn small" type="button" id="copies-ok">OK</button></div>`);
    $("#copies-ok").addEventListener("click", () => {
      Google.clearCopies();
      drawGoogle();
    });
  }
}

function setUpGoogle() {
  if (!googleBusy) googleText = "";   // from the last time this page was open
  drawGoogle();
  if (!Google.isAvailable) return;
  Google.load().catch(() => { /* reported when the student first signs in */ });
  const actions = { "sign-in": signIn, "sign-out": signOut, sync: syncNow, disconnect: disconnectGoogle };
  $("#google-card").addEventListener("click", e => {
    const button = e.target.closest("[data-google]");
    if (button) useGoogle(actions[button.dataset.google]);
  });
}

/** Do what the account menu asked for when it opened this page: go to the card, or start signing out. */
function openGoogle(part) {
  history.replaceState(null, "", "#/data");   // so that reloading the page doesn't ask again
  const button = $("#google-card [data-google]");
  if (!button) return;
  button.focus();
  if (part === "sign-out" && Google.account()) useGoogle(signOut);
}

/** Say what is happening, or what happened. */
function showGoogle(text, ok = true) {
  googleText = text;
  googleOk = ok;
  drawAccountButton();
  drawGoogle();
}

/**
 * Run one of the actions below, which returns what to say when it's done. It may throw an Error with a message for the
 * student.
 */
async function useGoogle(action) {
  if (googleBusy) return;
  googleBusy = true;
  showGoogle("");
  let text, ok = true;
  try { text = await action(); } catch (e) {
    text = e.message;
    ok = false;
  }
  googleBusy = false;
  showGoogle(text || "", ok);
  drawTotals();
}

/** Update the numbers on the page after syncing. */
function drawTotals() {
  renderMeter();
  if ($("#level-stats")) $("#level-stats").innerHTML = statsHtml();
  if ($("#ide-stats")) $("#ide-stats").innerHTML = ideStatsHtml();
  if ($("#draft-note")) noteDrafts();
}

const syncNow = async () => {
  showGoogle("Syncing…");
  await Google.renew();
  await syncAll();
  return "✓ Synced.";
};

/** Sync everything. If the files are gone from Drive, ask before saving them there again. */
async function syncAll() {
  save();
  try { await Google.sync(PARTS); } catch (e) {
    if (e.kind !== "gone" || !await ask({
      title: "Save your work in Google Drive again?",
      text: "PyTrail's files aren't in your Google Drive anymore. They were deleted from another device, or in the settings of Google Drive. Your work is still in this browser.",
      button: "Save again",
    })) throw e;
    Google.forget();
    await Google.sync(PARTS);
  }
}

/** Change whose progress this is, which makes other tabs show it instead of merging it with their own. */
function replaceState(changes) {
  save();
  state = { ...state, ...changes };
  save();
}

/** Erase the student's work from this browser, but not the theme or the layout. */
function clearWork(account) {
  replaceState({ ...freshState(), account });
  eraseIde({ files: true });
}

/** How much work is in some progress and a copy of the IDE's files, and whether there is any. */
function measure(progress, ide) {
  const records = Object.values(progress ? progress.levels : {}), spaces = ide ? ide.spaces : [];
  const finished = records.filter(r => r.finished).length, used = spaces.filter(s => Object.values(s.files).some(text => text.trim())).length;
  return {
    text: `${plural(finished, "finished level")} and ${plural(used, "workspace")}`,
    any: used > 0 || records.some(r => r.finished || r.tries || (r.draft ?? null) !== null) || !!ide && Object.keys(ide.trash).length > 0,
  };
}

async function signIn() {
  showGoogle("Waiting for Google…");
  const { account, access } = await Google.choose();
  showGoogle("Looking for your work in Google Drive…");
  const listed = await Google.list(access), found = {};
  for (const { name, format } of PARTS) {
    const file = listed.find(f => f.name === name);
    if (file) found[name] = await Google.download(file, format, access);
  }
  const progress = found[PROGRESS.name], ide = found[IDE_FILES.name], theirs = measure(progress, ide);
  const mine = measure(state, ideCopy()), drafts = countDrafts();
  let add = !progress;   // with no work here, the only thing to add is a name and email, if the account has none
  if (mine.any || drafts) {
    add = await ask({
      title: "Add the work in this browser to your account?",
      text: `This browser has ${mine.text}. ${theirs.any ? `Your account, ${account.email}, has ${theirs.text}.` : `Your account, ${account.email}, has no work in PyTrail yet.`}\n` +
        "If the work in this browser belongs to someone else, erase their work from this browser instead. Your account won't have any of their work.",
      button: "Add",
      other: "Erase from this browser…",
    });
    if (add === false && !await ask({
      title: "Erase the work in this browser?",
      text: `This erases ${mine.text}${drafts ? `, and ${unsavedFiles(drafts)}` : ""}. This can't be undone.`,
      button: "Erase and sign in",
      danger: true,
    })) add = null;
    if (add === null) return "";
  }
  if (Google.account()) throw new Google.Problem("You already signed in, in another tab.");
  Google.connect(account, access, !listed.length);
  // Erasing this browser before signing in wasn't meant for the account. This changes along with the account, so that another
  // tab never applies the old time to the account's progress
  const erased = progress && !Google.isSynced(PROGRESS.name) ? progress.erased || 0 : state.erased;
  if (add) replaceState({ account: account.id, erased });
  else {
    Google.forget();   // the last sync had the work that is erased now
    clearWork(account.id);
  }
  showGoogle("Syncing…");
  if (!add) startAgain();
  await syncAll();
  if (!state.student.name && account.name) {
    setStudent(account.name, state.student.email);
    await syncAll();
  }
  if ($("#f-name")) showStudent();
  return "✓ Signed in, and synced.";
}

async function signOut() {
  const drafts = countDrafts();
  if (!await ask({
    title: "Sign out?",
    text: `PyTrail will sync, and then erase your work from this browser. Your work stays in your Google account.${drafts ? `\n${unsavedFiles(drafts)}, which will be lost. To keep the changes, cancel, and save ${drafts === 1 ? "the file" : "the files"} in the IDE first.` : ""}\n` +
      "If other people use this computer, sign out of Google too.",
    button: "Sign out",
    danger: drafts > 0,
  })) return "";
  for (;;) {
    try {
      await syncNow();
      break;
    } catch (e) {
      const again = await ask({
        title: "Your work isn't synced",
        text: `${e.message}\nIf you sign out anyway, any work since the last sync will be lost. To keep a copy of your work, cancel, and download a backup.`,
        button: "Try again",
        other: "Sign out anyway",
      });
      if (again === null) throw e;
      if (!again) break;
    }
  }
  clearWork("");
  Google.disconnect(true);
  drawSync();
  startAgain();
  return "✓ Signed out, and erased your work from this browser.";
}

/** Ask whether to disconnect. Resolves to null if canceled, or to whether to delete the copy in Drive too. */
function askDisconnect() {
  dialog.innerHTML = `<form method="dialog" class="dialog-body">
    <h2>Disconnect from Google?</h2>
    <p>PyTrail will sync one last time, and then your work will be saved only in this browser. Your other devices stay signed in.</p>
    <div class="choices"><label><input type="checkbox" id="delete-drive"> <span><b>Also delete the copy in Google Drive.</b> Syncing will stop on all of your devices. To keep a copy of your work, download a backup first.</span></label></div>
    <div class="row"><button class="btn primary" value="yes">Disconnect</button>
      <button class="btn" type="button" id="disconnect-no">Cancel</button></div>
  </form>`;
  const box = $("#delete-drive", dialog);
  $("#disconnect-no", dialog).addEventListener("click", () => dialog.close());
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise(resolve => dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes" ? box.checked : null), { once: true }));
}

async function disconnectGoogle() {
  const deleting = await askDisconnect();
  if (deleting === null) return "";
  showGoogle("Syncing…");
  try {
    await Google.renew();
    save();
    await Google.sync(PARTS);
  } catch (e) {
    if (!await ask({
      title: "Disconnect without syncing?",
      text: `${e.message}\nThis browser may not have your latest work from your other devices${deleting ? ", and the copy in Google Drive will be deleted" : ""}.`,
      button: "Disconnect anyway",
      danger: deleting,
    })) throw e;
  }
  if (deleting) {
    showGoogle("Deleting the copy in Google Drive…");
    await Google.renew();   // if this fails, nothing is disconnected, and the message says why
    for (const file of await Google.list()) await Google.remove(file);
    await Google.revoke();
  }
  Google.disconnect(deleting);
  replaceState({ account: "" });
  return deleting ? "✓ Disconnected, and deleted the copy in Google Drive." : "✓ Disconnected. Your work is saved only in this browser now.";
}

/* ---------- start ---------- */

for (const svg of document.querySelectorAll("[data-indy]")) svg.outerHTML = INDY;
addEventListener("hashchange", () => { if (dialog.open) dialog.close(); closeMenu(); route(); });
addEventListener("pagehide", () => { if ($("#f-name")) readStudent(); });
route();
Google.start({
  parts: [PROGRESS],
  isBusy: () => false,
  onSync() {
    if (!googleBusy) drawGoogle();
    drawTotals();
  },
});
Py.load().catch(() => { /* reported when the student first checks */ });
