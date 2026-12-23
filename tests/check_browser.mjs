/* Solve every level through the real app in headless Chrome (after checking that a wrong answer to each
 * is rejected), and then check the app's other features one at a time; each check prints a line saying
 * what it checked, and any that fail make the exit code 1.
 *
 * Usage: node tests/check_browser.mjs [--sample]
 *
 * Needs Node 22 or later (for the built-in fetch and WebSocket), Python 3 (to serve app/), and
 * Google Chrome or Chromium. With --sample, it also exports a progress file and saves it as
 * grader/pytrail.json, the sample the autograder tests use. Headless Chrome never has focus,
 * so the app's clock doesn't run; the sample gets made-up active times before it is exported.
 */
import { spawn, execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SAMPLE = process.argv.includes("--sample");
const HTTP_PORT = 8149, CDP_PORT = 9333;
const CHROME_WAIT = 60000;   // how long to wait for Chrome to start, in ms
const sleep = ms => new Promise(r => setTimeout(r, ms));

function findChrome() {
  for (const name of ["google-chrome", "chromium", "chromium-browser"]) {
    try { execSync(`command -v ${name}`, { stdio: "ignore" }); return name; } catch { /* try the next one */ }
  }
  const mac = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  try { execSync(`test -x "${mac}"`); return mac; } catch { /* not a Mac */ }
  throw new Error("Couldn't find Chrome or Chromium");
}

// Something else on these ports would be tested instead, without any error, so stop if they are taken
for (const port of [HTTP_PORT, CDP_PORT]) {
  try {
    await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(500) });
    console.log(`ERROR: port ${port} is already in use; stop whatever is using it, and try again.`);
    process.exit(2);
  } catch { /* free, as it should be */ }
}

const profile = mkdtempSync(join(tmpdir(), "pytrail-chrome-"));
const server = spawn("python3", ["-m", "http.server", String(HTTP_PORT), "--bind", "127.0.0.1"], { cwd: join(ROOT, "app"), stdio: "ignore" });
const chrome = spawn(findChrome(), ["--headless=new", `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`,
  "--window-size=1280,900", "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
let chromeErrors = "";   // the end of what Chrome printed, to report if it doesn't start
chrome.stderr.on("data", data => { chromeErrors = (chromeErrors + data).slice(-4000); });

let ws, cleaned = false;
function cleanUp() {
  if (cleaned) return;
  cleaned = true;
  if (ws) ws.close();
  chrome.kill();
  server.kill();
  setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500);
}

// Stop the server and Chrome even if the check is interrupted: by Ctrl-C or another signal, or by its
// output being piped into a program that exits early (Ex: head), which makes the next write fail with
// EPIPE. Without this, both keep running, and the next check finds their ports in use.
function stop(code) {
  cleanUp();
  setTimeout(() => process.exit(code), 600);   // after the profile is removed
}
for (const [signal, code] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129]]) process.on(signal, () => stop(code));
process.stdout.on("error", e => { if (e.code === "EPIPE") stop(1); else throw e; });
process.on("exit", () => { chrome.kill(); server.kill(); });   // a last resort, if Node exits any other way

try {
  // Chrome usually starts in a second or two, but can take much longer on a busy GitHub runner
  let page;
  const deadline = Date.now() + CHROME_WAIT;
  while (!page && Date.now() < deadline && chrome.exitCode === null && chrome.signalCode === null) {
    try {
      const response = await fetch(`http://127.0.0.1:${CDP_PORT}/json`, { signal: AbortSignal.timeout(5000) });
      page = (await response.json()).find(t => t.type === "page");
    } catch { /* not ready yet */ }
    if (!page) await sleep(250);
  }
  if (!page) {
    const why = Date.now() < deadline ? "it exited early" : `no answer after ${CHROME_WAIT / 1000} seconds`;
    throw new Error(`Chrome didn't start (${why}). It printed:\n${chromeErrors.trim() || "(nothing)"}`);
  }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") console.log("Page error:", m.params.exceptionDetails.exception?.description);
  });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "evaluation failed");
    return r.result.result.value;
  };
  const go = async hash => { await send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html${hash}` }); await sleep(250); };
  await send("Runtime.enable");

  await go("");
  for (let i = 0; i < 60; i++) {
    try { if (await js("typeof LEVELS !== 'undefined'")) break; } catch { /* still loading */ }
    await sleep(250);
  }
  const ids = await js("LEVELS.map(l => l.id)");
  const fails = [];
  for (const levelId of ids) {
    await go("#/level/" + levelId);
    const L = `BY_ID[${JSON.stringify(levelId)}]`;
    const type = await js(`${L}.type`);
    // A wrong answer first, which must be rejected. It goes straight to the level's own check, so it isn't
    // recorded as an attempt.
    const wrong = await js(`(async () => {
      const L = ${L}, space = current.space;
      if (L.type === "write") document.querySelector(".CodeMirror").CodeMirror.setValue((L.starter ? startCode(L.starter) : "") + "pass");
      if (L.type === "fill" || L.type === "predict") {
        document.querySelectorAll(".blank, .item input, .cell, #answer").forEach(b => { b.value = "zzz"; b.dispatchEvent(new Event("input")); });
      }
      if (L.type === "choose") L.questions.forEach((q, qi) => document.querySelectorAll(".question")[qi].querySelectorAll(".option")[q.answer === 0 ? 1 : 0].click());
      if (L.type === "click") {
        const marks = [...L.code.matchAll(MARK)];
        const k = marks.findIndex(m => !m[2].split(",").map(Number).includes(1));
        if (k < 0) return "no wrong part to click";
        document.querySelector('.tok[data-k="' + k + '"]').click();
      }
      const result = await space.check();
      space.restore(space.blank);
      return result.ok ? "passed" : result.skip ? "skipped: " + result.message : "";
    })()`);
    if (wrong) fails.push(`${levelId}: a wrong answer was ${wrong}`);
    if (type === "write") await js(`document.querySelector(".CodeMirror").CodeMirror.setValue(${L}.solution)`);
    if (type === "fill") await js(`document.querySelectorAll(".blank").forEach((b, i) => { b.value = ${L}.blanks[i]; b.dispatchEvent(new Event("input")); })`);
    if (type === "predict") {
      await js(`(() => { const L = ${L};
        if (L.items) document.querySelectorAll(".item input").forEach((b, i) => { b.value = L.items[i].answer; b.dispatchEvent(new Event("input")); });
        else if (L.table) {
          const answers = L.table.rows.slice(1).flatMap(row => row.values);
          document.querySelectorAll(".cell").forEach((b, i) => { b.value = answers[i]; b.dispatchEvent(new Event("input")); });
        }
        else { const a = document.querySelector("#answer"); a.value = L.output; a.dispatchEvent(new Event("input")); } })()`);
    }
    if (type === "choose") await js(`${L}.questions.forEach((q, qi) => document.querySelectorAll(".question")[qi].querySelectorAll(".option")[q.answer].click())`);
    if (type === "click") {
      const steps = await js(`${L}.steps.length`);
      for (let s = 1; s <= steps; s++) {
        await js(`[...${L}.code.matchAll(MARK)].forEach((m, k) => {
          if (m[2].split(",").map(Number).includes(${s})) document.querySelector('.tok[data-k="' + k + '"]').click(); })`);
        if (s < steps) { await js(`document.querySelector("#check-button").click()`); await sleep(150); }
      }
    }
    await js(`document.querySelector("#check-button").click()`);
    for (let i = 0; i < 40 && await js(`document.querySelector("#check-button").disabled`); i++) await sleep(150);
    if (await js(`resultOf(${JSON.stringify(levelId)})`) !== "solved") {
      fails.push(`${levelId}: ${await js(`document.querySelector("#feedback").textContent.trim()`)}`);
    } else if (type === "click" && await js(`rec(${JSON.stringify(levelId)}).tries`) !== 1) {
      fails.push(`${levelId}: solving it with no mistakes counted ${await js(`rec(${JSON.stringify(levelId)}).tries`)} attempts, not 1`);
    }
  }
  console.log(`Rejected a wrong answer to, and then solved, ${ids.length - fails.length} of ${ids.length} levels in the browser.`);
  for (const f of fails) console.log("  FAILED", f);

  // Loading a progress file into a fresh browser brings back each level's answer, from the file's drafts
  // or, for a file made before drafts were saved, from the last attempts
  const lost = await js(`(async () => {
    const saved = state, data = await exportData(), lost = [];
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    for (const old of [false, true]) {
      const file = JSON.parse(JSON.stringify(data));
      if (old) for (const lv of Object.values(file.levels)) delete lv.draft;
      state = freshState();
      importData(file);
      for (const level of LEVELS) {
        if (level.type === "click" || !saved.levels[level.id]) continue;
        if (!same(state.levels[level.id].draft, saved.levels[level.id].draft)) lost.push((old ? "old file: " : "") + level.id);
      }
    }
    state = saved;
    if (LEVELS.filter(l => l.type !== "click" && hasDraft(saved.levels[l.id], l.type)).length < 100) lost.push("(too few answers to check)");
    return lost;
  })()`);
  console.log(lost.length ? `Answers not restored by loading the progress file: ${lost.join(", ")}` : "Loading the progress file restored every answer.");
  if (lost.length) fails.push("loading a progress file");

  // The email-change warning, in the cases students run into (the email is saved when the field is left)
  const warnings = await js(`(async () => {
    const saved = state, wrong = [];
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const finish = (k, at, extra = {}) => LEVELS.slice(0, k).forEach(l => Object.assign(rec(l.id), { finished: at, result: "solved" }, extra));
    const warned = async (value, leave = false) => {
      const e = document.querySelector("#f-email");
      e.value = value;
      e.dispatchEvent(new Event("input"));
      const shown = !document.querySelector("#email-warning").hidden;
      if (leave) e.dispatchEvent(new Event("change"));
      return shown;
    };
    const close = async () => { if (dialog.open) { dialog.close(); await wait(20); } };   // saves the fields
    const reopen = async () => { await close(); openProgress(); };
    const expect = (name, got, want) => { if (got !== want) wrong.push(name + (want ? ": no warning" : ": unexpected warning")); };
    const A = "ada@dukes.jmu.edu", T0 = "2026-11-01T10:00:00Z", T1 = "2026-11-02T10:00:00Z";

    await close();
    state = freshState();
    await reopen();
    expect("first email", await warned(A, true), false);

    await close();
    state = freshState();
    state.student = { name: "Ada", email: A };
    state.emails = [{ email: A, at: T0 }];
    finish(5, T1);
    await reopen();
    expect("levels finished in this browser", await warned(A + "f"), true);
    expect("back to the same email", await warned(A), false);
    expect("emptied field", await warned(""), true);
    await warned("", true);
    if (state.student.email !== "") wrong.push("emptied field: the email wasn't removed");
    await reopen();
    await warned(A, true);   // entered again
    await reopen();
    await warned(A + "f", true);
    await reopen();
    await warned(A, true);   // changed and changed back
    await reopen();
    expect("changed and changed back", await warned(A + "f"), true);

    await close();
    state = freshState();
    state.student = { name: "Ada", email: A };
    state.loads = [{ email: A, install: "phone", at: T0 }];
    finish(5, T1, { load: 0 });
    await reopen();
    expect("levels loaded from a file", await warned(A + "f"), true);

    // Progress saved before format 2, when a loaded file's @jmu.edu was saved as @dukes.jmu.edu
    await close();
    state = migrate({ format: 1, student: { name: "Chris", email: "chris@jmu.edu" }, emails: [{ email: "chris@jmu.edu", at: T0 }],
      loads: [{ email: "chris@dukes.jmu.edu", install: "phone", at: T0 }], levels: {} });
    finish(5, T1, { load: 0 });
    await reopen();
    expect("levels loaded before format 2", await warned("chris@jmu.edu" + "f"), true);

    await close();
    state = saved;
    return wrong;
  })()`);
  console.log(warnings.length ? `Email-change warning wrong for: ${warnings.join(", ")}` : "The email-change warning shows when it should.");
  if (warnings.length) fails.push("the email-change warning");

  // Clear empties the answer (a Write level goes back to its starter code), Undo clear brings it back, and
  // changing the answer after a Clear makes the button Clear again
  const clearing = [];
  for (const levelId of ["find-largest", "group-lists", "hints-fill", "value-types", "append-file", "trace-while", "pep8-style", "function-parts"]) {
    await go("#/level/" + levelId);
    clearing.push(...await js(`(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const wrong = [], space = current.space, button = document.querySelector("#clear-button"), L = BY_ID[${JSON.stringify(levelId)}];
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      // Answer something, the way a student would
      const answer = () => {
        if (L.type === "write") document.querySelector(".CodeMirror").CodeMirror.replaceRange("x = 1", { line: 99 });
        else if (L.type === "choose") document.querySelector(".question .option").click();
        else if (L.type === "click") document.querySelector(".tok").click();
        else {
          const box = document.querySelector(".blank, .item input, .cell, #answer");
          box.value += "x";
          box.dispatchEvent(new Event("input"));
        }
      };
      answer();
      const answered = space.state();
      if (same(answered, space.blank)) wrong.push("answering didn't change anything");
      button.click(); await wait(20);
      if (!same(space.state(), space.blank) || button.textContent !== "Undo clear") wrong.push("Clear");
      button.click(); await wait(20);
      if (!same(space.state(), answered) || button.textContent !== "Clear") wrong.push("Undo clear");
      button.click(); await wait(20);
      answer();
      if (button.textContent !== "Clear") wrong.push("answering after Clear");
      if (L.type === "write" && L.starter && !same(space.blank, startCode(L.starter))) wrong.push("not back to the starter code");
      return wrong.map(w => ${JSON.stringify(levelId)} + ": " + w);
    })()`));
  }
  console.log(clearing.length ? `Clear wrong for: ${clearing.join(", ")}` : "Clear and Undo clear work for every type of level.");
  if (clearing.length) fails.push("the Clear button");

  // On an unfinished level, Show me finishes it as shown (and a Click level's lists every step's answer).
  // A second click hides the answer, with any answers outlined in the workspace, and a third shows it again.
  const showing = [];
  for (const levelId of ["find-largest", "function-parts", "pep8-style"]) {
    await go("#/level/" + levelId);
    showing.push(...await js(`(async () => {
      const wrong = [], id = ${JSON.stringify(levelId)}, saved = state;
      state = freshState();
      Object.assign(rec(id), { tries: 3, misses: 3 });   // as after three different wrong answers
      route();
      await new Promise(r => setTimeout(r, 100));
      const box = document.querySelector("#reveal"), button = document.querySelector("#show-button");
      const outlined = () => document.querySelectorAll("#workspace .tok.target, #workspace .option.answer").length;
      if (button.hidden) wrong.push("no Show me after three wrong answers");
      button.click();
      if (box.hidden) wrong.push("first click doesn't show the answer");
      if (resultOf(id) !== "shown") wrong.push("not finished as shown");
      if (!/counts as half credit/.test(document.querySelector("#feedback").textContent)) wrong.push("no feedback");
      if (BY_ID[id].type !== "write" && !outlined()) wrong.push("no outlined answer");
      if (BY_ID[id].type === "click" && document.querySelectorAll("#reveal .step-answers li").length !== BY_ID[id].steps.length) {
        wrong.push("not every step's answer");
      }
      button.click();
      if (!box.hidden) wrong.push("second click doesn't hide the answer");
      if (outlined()) wrong.push("the outline stays");
      if (resultOf(id) !== "shown") wrong.push("hiding the answer changed the record");
      button.click();
      if (box.hidden) wrong.push("third click doesn't show it again");
      state = saved;
      route();
      return wrong.map(w => id + ": " + w);
    })()`));
  }
  console.log(showing.length ? `Show me wrong for: ${showing.join(", ")}` : "Show me finishes the level as shown, and opens and closes the answer.");
  if (showing.length) fails.push("the Show me button");

  // A Click level counts a wrong step as an attempt, and the whole task as one more
  await go("#/level/function-parts");
  const clickTries = await js(`(async () => {
    const id = "function-parts", L = BY_ID[id], saved = state;
    state = freshState();
    route();
    await new Promise(r => setTimeout(r, 100));
    const marks = [...L.code.matchAll(MARK)].map(m => m[2].split(",").map(Number));
    const click = k => document.querySelector('.tok[data-k="' + k + '"]').click();
    click(marks.findIndex(steps => !steps.includes(1)));   // a wrong part for step 1
    await doCheck();
    current.space.restore([]);
    for (let s = 1; s <= L.steps.length; s++) {
      marks.forEach((steps, k) => { if (steps.includes(s)) click(k); });
      await doCheck();
    }
    const tries = rec(id).tries, result = resultOf(id);
    state = saved;
    route();
    return result === "solved" ? tries : result;
  })()`);
  console.log(clickTries === 2 ? "A Click level counts a wrong step and the whole task as attempts."
    : `A Click level with one wrong step counted ${clickTries} attempts, not 2.`);
  if (clickTries !== 2) fails.push("attempts on a Click level");

  // Clear my answers, in a toolbox drawer, erases the chapter's saved answers after asking, and keeps the records
  await go("#/toolbox");
  const clearedChapter = await js(`(async () => {
    const wrong = [], chapter = CHAPTERS[0], box = document.querySelector('.drawer-clear[data-ci="0"]');
    const before = answered(chapter).length, finished = chapter.levels.filter(l => resultOf(l.id)).length;
    if (!box || !before) return ["no Clear my answers in chapter 1"];
    box.querySelector(".clear-ask").click();
    if (box.querySelector(".confirm").hidden) wrong.push("it didn't ask first");
    if (answered(chapter).length !== before) wrong.push("asking cleared something");
    box.querySelector(".clear-yes").click();
    if (answered(chapter).length) wrong.push("answers are left");
    if (chapter.levels.filter(l => resultOf(l.id)).length !== finished) wrong.push("finished levels changed");
    return wrong;
  })()`);
  console.log(clearedChapter.length ? `Clear my answers wrong: ${clearedChapter.join(", ")}` : "Clear my answers clears a chapter's answers, and keeps its records.");
  if (clearedChapter.length) fails.push("Clear my answers");

  // A vocabulary term leads to the level that defines it: first in the search, and from the toolbox's glossary
  const vocab = await js(`(async () => {
    const wrong = [];
    openList(true);
    const box = document.querySelector("#level-search");
    box.value = "accumulator";
    box.dispatchEvent(new Event("input"));
    await new Promise(r => setTimeout(r, 100));
    const first = document.querySelector("#list-body .result");
    if (!first || !first.classList.contains("definition") || first.getAttribute("href") !== "#/level/accumulate-sum") wrong.push("search");
    // Part of a term finds it too: a later word, or a short whole word
    const firstTerm = q => definitions(q).map(t => t.term)[0];
    if (firstTerm("hint") !== "type hint") wrong.push("a later word of a term");
    if (firstTerm("if") !== "if statement") wrong.push("a short whole word");
    if (firstTerm("for") !== "for loop") wrong.push("a whole word before part of one");
    // A term with code in it, such as the in operator, shows the code in code font, without backticks
    box.value = "in";
    box.dispatchEvent(new Event("input"));
    await new Promise(r => setTimeout(r, 100));
    const listed = document.querySelector("#list-body");
    if (listed.textContent.includes("\`")) wrong.push("backticks in the search");
    if (![...listed.querySelectorAll(".definition strong code")].some(c => c.textContent === "in")) wrong.push("code in a term");
    closeList();
    location.hash = "#/toolbox";
    await new Promise(r => setTimeout(r, 200));
    const link = [...document.querySelectorAll(".glossary dt a")].find(a => a.textContent === "accumulator");
    if (!link || link.getAttribute("href") !== "#/level/accumulate-sum") wrong.push("glossary");
    if (document.querySelector(".drawers").textContent.includes("\`")) wrong.push("backticks in the glossary");
    return wrong;
  })()`);
  console.log(vocab.length ? `Vocabulary links wrong: ${vocab.join(", ")}` : "A vocabulary term leads to its level, from the search and the glossary.");
  if (vocab.length) fails.push("vocabulary links");

  // Expand all and Collapse all open and close every chapter of the toolbox
  await go("#/toolbox");
  const drawers = await js(`(() => {
    const open = () => document.querySelectorAll(".drawer-card.open").length, all = document.querySelectorAll(".drawer-card").length;
    document.querySelector("#expand-all").click();
    const expanded = open();
    document.querySelector("#collapse-all").click();
    return expanded === all && open() === 0 && document.querySelectorAll('.drawer-toggle[aria-expanded="true"]').length === 0;
  })()`);
  console.log(drawers ? "Expand all and Collapse all open and close every chapter." : "Expand all or Collapse all is wrong.");
  if (!drawers) fails.push("Expand all and Collapse all");

  // Printed output: a list's strings typed in double quotes are wrong, with feedback that says why, and
  // elsewhere a double quote is real text that must match
  const quoting = [];
  for (const [levelId, typed, ok, noted] of [
    ["append-file", `["one", "two"]\n["three"]`, false, true],
    ["append-file", `['one', 'two']\n['three']`, true, false],
    ["append-file", `["one", "two"]\n["four"]`, false, false],
    ["escape-sequences", null, false, false],   // the expected output with She said 'yes' instead of "yes"
  ]) {
    await go("#/level/" + levelId);
    const got = await js(`(async () => {
      const L = BY_ID[${JSON.stringify(levelId)}];
      const typed = ${JSON.stringify(typed)} ?? L.output.replace('"yes"', "'yes'");
      const a = document.querySelector("#answer");
      a.value = typed;
      a.dispatchEvent(new Event("input"));
      const result = await current.space.check();
      return { ok: !!result.ok, noted: /single quotes/.test(result.message || "") };
    })()`);
    if (got.ok !== ok || got.noted !== noted) quoting.push(`${levelId} with ${JSON.stringify(typed)}`);
  }
  console.log(quoting.length ? `Quotes in printed output wrong for: ${quoting.join(", ")}` : "Quotes in printed output are handled.");
  if (quoting.length) fails.push("quotes in printed output");

  if (SAMPLE) {
    const data = await js(`(async () => {
      state.student = { name: "Ada Lovelace", email: "lovelaam@dukes.jmu.edu" };
      let k = 0;
      for (const r of Object.values(state.levels)) {
        r.active_ms = (40 + (k++ * 7) % 90) * 1000;
        r.attempts.forEach((a, i) => { a.t = Math.round(r.active_ms / 1000) - (r.attempts.length - 1 - i) * 5; });
      }
      state.active_ms = Object.values(state.levels).reduce((sum, r) => sum + r.active_ms, 0);
      state.days = ["2026-11-02", "2026-11-04", "2026-11-09"];
      return await exportData();
    })()`);
    writeFileSync(join(ROOT, "grader", "pytrail.json"), JSON.stringify(data, null, 1));
    console.log("Saved grader/pytrail.json");
  }

  // Pasting from a phone keyboard's clipboard: an edit that adds many characters at once counts as pasted,
  // while typing, even a long word composed a letter at a time, doesn't (after the sample, which it changes)
  await js(`delete state.levels["count-long-words"]`);
  await go("#/level/count-long-words");
  const pasting = await js(`(async () => {
    const box = document.querySelector(".CodeMirror textarea"), r = () => state.levels["count-long-words"];
    box.focus();
    document.execCommand("insertText", false, "x");
    const typed = r().pasted;
    box.dispatchEvent(new CompositionEvent("compositionstart"));
    let word = "";
    for (const ch of "a_very_long_variable_name") {
      word += ch;
      box.dispatchEvent(new InputEvent("input", { inputType: "insertCompositionText", data: word }));
    }
    box.dispatchEvent(new CompositionEvent("compositionend", { data: word }));
    const composed = r().pasted;
    const code = "with open(path) as file: return len(file.read().split())";
    document.execCommand("insertText", false, code);
    return { typed, composed, pasted: r().pasted };
  })()`);
  const pasteOk = pasting.typed === 0 && pasting.composed === 0 && pasting.pasted === 51;
  console.log(pasteOk ? "Text from a keyboard's clipboard counts as pasted, and typing doesn't."
    : `Pasting from a keyboard counted wrong: ${JSON.stringify(pasting)}`);
  if (!pasteOk) fails.push("pasting from a keyboard");
  process.exitCode = fails.length ? 1 : 0;
} catch (e) {
  console.log("ERROR:", e.message);
  process.exitCode = 2;
} finally {
  cleanUp();
}
