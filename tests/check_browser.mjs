/* Solve every level through the real app in headless Chrome (after checking that a wrong answer to each
 * is rejected), and then check the app's other features one at a time; each check prints a line saying
 * what it checked, and any that fail make the exit code 1.
 *
 * Usage: node tests/check_browser.mjs [--quick] [--sample]
 *
 * See chrome.mjs for what it needs. With --quick, it solves only the levels of Chapter 1. With --sample, it also exports a progress file and saves it as
 * grader/pytrail.json, the sample the autograder tests use. Headless Chrome never has focus, so the
 * app's clock doesn't run; the sample gets made-up active times before it is exported.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, sleep, startChrome } from "./chrome.mjs";

const SAMPLE = process.argv.includes("--sample");
const QUICK = process.argv.includes("--quick");   // since solving every level takes most of the time
const chrome = await startChrome(8149, 9333);

try {
  const { js, send } = chrome;
  const go = hash => chrome.go("index.html" + hash);

  await go("");
  for (let i = 0; i < 60; i++) {
    try { if (await js("typeof LEVELS !== 'undefined'")) break; } catch { /* still loading */ }
    await sleep(250);
  }
  const ids = await js(`LEVELS.filter(l => !${QUICK} || l.ci === 0).map(l => l.id)`);
  // The solution of an Arrange level as its lines to place (go() changes only the hash, so this stays defined)
  await js(`window.arranged = L => L.solution.slice(L.starter.length).split("\\n").filter(line => line.trim()); 0`);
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
      if (L.type === "arrange") space.restore(L.pieces);   // every line, in the wrong order, with no indentation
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
    if (type === "arrange") {   // click each line, and then the buttons until its indentation is right
      const placed = await js(`(() => { const L = ${L}, want = arranged(L);
        for (const line of want) {
          [...document.querySelectorAll(".pool .piece")].find(b => b.textContent === line.trim()).click();
          const extra = () => (current.space.state().at(-1).search(/\\S/) - line.search(/\\S/)) / 4;
          for (let i = 0; i < 9 && extra(); i++) document.querySelector('[data-do="' + (extra() > 0 ? "out" : "in") + '"]').click();
        }
        return JSON.stringify(current.space.state()) === JSON.stringify(want); })()`);
      if (!placed) fails.push(`${levelId}: clicking the lines didn't put them in order`);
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
    if (!${QUICK} && LEVELS.filter(l => l.type !== "click" && hasDraft(saved.levels[l.id], l.type)).length < 100) lost.push("(too few answers to check)");
    return lost;
  })()`);
  console.log(lost.length ? `Answers not restored by loading the progress file: ${lost.join(", ")}` : "Loading the progress file restored every answer.");
  if (lost.length) fails.push("loading a progress file");

  // Space above the second function (or method) of an Arrange level, which isn't a line of the program
  let spaced = true;
  for (const [id, expected] of [["compose-functions", "5|1,2,3,4,5,6,7,8"], ["super-init", "5|1,2,3,4,5,6"]]) {
    await go("#/level/" + id);
    const gaps = await js(`(() => {
      const L = BY_ID["${id}"];
      current.space.restore(arranged(L));
      const rows = [...document.querySelectorAll(".program .row")];
      const found = rows.map((row, i) => i && row.getBoundingClientRect().top - rows[i - 1].getBoundingClientRect().bottom > 10 ? i + 1 : 0).filter(Boolean);
      const numbers = rows.map(row => row.querySelector(".line-no").textContent).join();
      current.space.restore(current.space.blank);
      return found.join() + "|" + numbers;
    })()`);
    if (gaps !== expected) {
      spaced = false;
      console.log(`Wrong space between functions in ${id}: ${gaps}`);
    }
  }
  if (spaced) console.log("An Arrange level has space above its second function, but not above a class's first method.");
  else fails.push("the space between functions");

  // Progress from version 1.12, which had a Chapter 20 (retired since): the sample file, and the same progress saved in
  // the browser with one of those levels open
  const sample = readFileSync(join(ROOT, "grader", "pytrail.json"), "utf8");
  const older = await js(`(async () => {
    const saved = state, wrong = [], file = ${sample};
    const expect = (what, ok) => { if (!ok) wrong.push(what); };
    const retired = Object.keys(file.levels).filter(id => !BY_ID[id] && !RENAMED[id]);
    const finished = LEVELS.filter(level => file.levels[level.id]).length;
    expect("the sample, which should be from 1.12", retired.includes("review-parts"));
    state = freshState();
    await checkFile(file);
    expect("the number of levels loaded", importData(file) === finished && counts().solved === finished);
    expect("the retired levels, which were loaded", !retired.some(id => state.levels[id]));
    const old = JSON.parse(JSON.stringify(state));
    for (const id of retired) old.levels[id] = { ...old.levels["value-types"] };
    delete old.levels["read-file"];
    const next = LEVELS.find(level => !old.levels[level.id]).id;   // the first level that isn't finished
    state = migrate({ ...old, current: "review-parts" });
    expect("the totals", counts().solved === finished - 1 && counts().unfinished === LEVELS.length - finished + 1);
    for (const hash of ["", "#/level/review-parts"]) {
      history.replaceState(null, "", location.pathname + hash);
      route();
      for (let i = 0; i < 40 && !current.level; i++) await new Promise(r => setTimeout(r, 50));
      expect(\`the level that opens for "\${hash}"\`, location.hash === "#/level/" + next && (current.level || {}).id === next);
      state.current = "review-parts";
    }
    const data = await exportData();
    expect("the downloaded file", data.summary.solved === finished - 1 && !retired.some(id => data.levels[id]));
    state = saved;
    save();
    return wrong;
  })()`);
  console.log(older.length ? `Progress from 1.12: wrong for ${older.join(", ")}` : "Progress from 1.12 still works without the retired levels.");
  if (older.length) fails.push("progress from 1.12");

  // The email-change warning, in the cases students run into (the email is saved when the field is left)
  const warnings = await js(`(async () => {
    const saved = state, wrong = [];
    const finish = (k, at, extra = {}) => LEVELS.slice(0, k).forEach(l => Object.assign(rec(l.id), { finished: at, result: "solved" }, extra));
    const warned = async (value, leave = false) => {
      const e = document.querySelector("#f-email");
      e.value = value;
      e.dispatchEvent(new Event("input"));
      const shown = !document.querySelector("#email-warning").hidden;
      if (leave) e.dispatchEvent(new Event("change"));
      return shown;
    };
    const close = () => { if (document.querySelector("#f-name")) { readStudent(); view.innerHTML = ""; } };   // as when leaving the page
    const reopen = () => { close(); renderData(); };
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
  for (const levelId of ["filter-odds", "tally-letters", "row-totals", "hints-fill", "value-types", "append-file", "trace-while", "pep8-style", "function-parts"]) {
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
        else if (L.type === "arrange") (document.querySelector(".pool .piece") || document.querySelector(".program .piece")).click();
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
  for (const levelId of ["filter-odds", "row-totals", "function-parts", "pep8-style"]) {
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
      if (!["write", "arrange"].includes(BY_ID[id].type) && !outlined()) wrong.push("no outlined answer");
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

  // An Arrange level with only the keyboard: Tab and the arrows reach a line, Enter adds or selects it, and the
  // arrows, Delete, and Escape change it
  const arranging = [];
  const expectArranged = async (what, want, expr = "current.space.state()") => {
    const got = await js(expr);
    if (JSON.stringify(got) !== JSON.stringify(want)) arranging.push(`${what} (${JSON.stringify(got)})`);
  };
  const CODES = { Enter: 13, Escape: 27, Delete: 46, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
  const press = async (...keys) => {
    for (const key of keys) {
      const info = { key, code: key, windowsVirtualKeyCode: CODES[key] };
      await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...info });
      if (key === "Enter") await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...info });
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...info });
    }
  };
  await js(`window.savedState = state; state = freshState(); 0`);
  await go("#/level/row-totals");
  await js("route()");
  const focused = "document.activeElement.textContent";
  const [one, two, three] = await js(`BY_ID["row-totals"].pieces`);
  await js(`document.querySelector(".pool .piece").focus()`);
  await press("ArrowDown", "Enter");
  await expectArranged("Enter adds a line, indented under the def", ["    " + two]);
  await expectArranged("the focus goes to the next line", three, focused);
  await press("ArrowUp", "ArrowUp");
  await expectArranged("the arrows go from the lines to the program", two, focused);
  await press("ArrowRight", "ArrowRight", "ArrowLeft");
  await expectArranged("the arrows indent the selected line", ["        " + two]);
  await press("Escape", "ArrowDown", "Enter");
  await expectArranged("a line is added at the end, indented like the one above", ["        " + two, "        " + one]);
  await js(`document.querySelectorAll(".program .piece")[1].focus()`);
  await press("ArrowUp");
  await expectArranged("the arrows move the selected line", ["        " + one, "        " + two]);
  await expectArranged("the focus stays on the line that moved", one, focused);
  await press("Delete");
  await expectArranged("Delete takes out the selected line", ["        " + two]);
  await expectArranged("the focus follows the line that was taken out", one, focused);
  await expectArranged("the draft is saved", ["        " + two], `JSON.parse(localStorage.getItem("pytrail")).levels["row-totals"].draft`);
  await js("route()");
  await expectArranged("the draft comes back", ["        " + two]);
  // Dragging with the mouse: a new line is indented as if it were clicked, and dragging it sideways changes that
  const mouse = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  const spot = expr => js(`(() => { const b = ${expr}.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })()`);
  const inPool = text => `[...document.querySelectorAll(".pool .piece")].find(b => b.textContent === ${JSON.stringify(text)})`;
  const inProgram = i => `document.querySelectorAll(".program .piece")[${i}]`;
  /** Drag a line by its left edge to a row of the program (the starter code is row 0) and an indent, or to a point. */
  const drag = async (line, row, indent, { point = null, during = async () => {} } = {}) => {
    const [left, top] = await spot(line);
    const [, first, , bottom] = await spot(`document.querySelector(".program .row")`);
    const [, , column] = await spot(`document.querySelector(".program .line-no")`);
    const step = await js(`(() => { const s = document.createElement("span"); s.style.cssText = "display:inline-block;width:var(--step)";
      document.querySelector(".program").append(s); const w = s.offsetWidth; s.remove(); return w; })()`);
    const to = point || [column + indent * step + 3, first + (row + 0.5) * (bottom - first)];
    await mouse("mousePressed", left + 3, top + 8);
    await mouse("mouseMoved", left + 13, top + 18);
    await mouse("mouseMoved", ...to);
    await during();
    await mouse("mouseReleased", ...to);
    await sleep(20);
  };
  await js(`current.space.restore([]); document.querySelector(".program").scrollIntoView({ block: "center" })`);
  await drag(inPool(two), 1, 0);
  await expectArranged("dragging a line into the program", ["    " + two]);
  await drag(inPool(one), 2, 3);
  await expectArranged("dragging a line in after it", ["    " + two, "    " + one]);
  await drag(inProgram(1), 2, 3);
  await expectArranged("dragging a line sideways", ["    " + two, "            " + one]);
  await drag(inPool(three), 0, 0);
  await expectArranged("dragging a line in at the top", ["    " + three, "    " + two, "            " + one]);
  await drag(inProgram(0), 4, 2);
  await expectArranged("dragging a line to the end", ["    " + two, "            " + one, "        " + three]);
  await expectArranged("a line that was dragged is selected", [three], `[...document.querySelectorAll('.program [aria-pressed="true"]')].map(b => b.textContent)`);
  await drag(inProgram(1), 2, 1);
  await expectArranged("dragging a line to change only its indentation", ["    " + two, "    " + one, "        " + three]);
  await drag(inProgram(1), 0, 0, { point: [5, 400] });
  await expectArranged("dropping a line somewhere else", ["    " + two, "    " + one, "        " + three]);
  await drag(inProgram(1), 1, 0, { during: () => press("Escape") });
  await expectArranged("Escape during a drag", ["    " + two, "    " + one, "        " + three]);
  const [poolLeft, poolTop] = await spot(`document.querySelector(".pool")`);
  await drag(inProgram(1), 0, 0, { point: [poolLeft + 20, poolTop + 10] });
  await expectArranged("dragging a line back out", ["    " + two, "        " + three]);
  await expectArranged("nothing is left behind by dragging", 0, `document.querySelectorAll(".ghost, .marker, .lifted, body.dragging").length`);
  await expectArranged("dragging doesn't count as pasting", 0, `rec("row-totals").pasted`);
  const [clickLeft, clickTop] = await spot(inPool(one));
  await mouse("mousePressed", clickLeft + 9, clickTop + 9);
  await mouse("mouseReleased", clickLeft + 9, clickTop + 9);
  await expectArranged("a click after dragging still adds a line", 3, "current.space.state().length");
  await js(`(() => { const b = document.querySelector(".pool .piece"), fire = (type, x) => b.dispatchEvent(
    new PointerEvent(type, { pointerType: "touch", button: 0, clientX: x, clientY: 300, bubbles: true }));
    fire("pointerdown", 700); fire("pointermove", 800); })()`);
  await expectArranged("a finger scrolls instead of dragging", 0, `document.querySelectorAll(".ghost").length`);
  // Lines left over, or none used, isn't an attempt; and an error marks its line, counting the starter code
  await js("doCheck()");
  await expectArranged("a check with lines left over", [0, true], `[rec("row-totals").tries, /There are 6 left, and only 2 of them are extra/.test(document.querySelector("#feedback").textContent)]`);
  await js(`current.space.restore([]); doCheck()`);
  await expectArranged("a check with no lines", 0, `rec("row-totals").tries`);
  await js(`current.space.restore(["    totals = []", "    for row in grid:", "    total = 0", "        for value in row:",
    "            total += value", "        totals.append(total)", "    return totals"]); doCheck()`);
  await expectArranged("the line with an error", ["4"], `[...document.querySelectorAll(".program .bad .line-no")].map(n => n.textContent)`);
  // The wide lines scroll inside the program on a phone, instead of widening the page
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
  await sleep(100);
  await expectArranged("the page fits on a phone", true, "document.documentElement.scrollWidth <= 360");
  await send("Emulation.clearDeviceMetricsOverride");
  // A level finished before its type changed keeps its credit and attempts, and loses only the draft, whether it was
  // saved in this browser or comes from a progress file
  await js(`(() => {
    const code = BY_ID["row-totals"].solution.replace("total = 0", "total = 0  # start over");
    window.typed = { finished: "2026-11-01T10:00:00Z", result: "solved", tries: 2, draft: code,
      attempts: [{ t: 5, answer: "pass", ok: false, error: "Check" }, { t: 60, answer: code, ok: true }] };
    state = freshState();
    Object.assign(rec("row-totals"), JSON.parse(JSON.stringify(typed)), { draftType: "write" });
    route();
  })()`);
  const kept = `[state.levels["row-totals"].result, state.levels["row-totals"].attempts.length, current.space.state()]`;
  await expectArranged("a level finished as a Write level", ["solved", 2, []], kept);
  await js(`state = freshState(); importData({ student: {}, levels: { "row-totals": typed } }); route()`);
  await expectArranged("a file from before the change", ["solved", 2, []], kept);
  await js(`state = savedState; save(); route()`);
  console.log(arranging.length ? `An Arrange level is wrong: ${arranging.join("; ")}`
    : "An Arrange level works with only the keyboard or by dragging, keeps its draft, and keeps the credit of a level that changed type.");
  if (arranging.length) fails.push("Arrange levels");

  // A progress file that someone edited, with HTML everywhere, and with the right checksum
  const hostile = await js(`(async () => {
    const savedState = state, html = '<img src=x onerror="window.ranHtml = true"> 2001', levels = {};
    const fields = ["tries", "result", "first_seen", "finished", "active_seconds", "pasted", "hint", "draft", "attempts"];
    for (const [i, level] of LEVELS.entries()) levels[level.id] = { result: "solved", finished: "2026-11-01T10:00:00Z", tries: 1, [fields[i % fields.length]]: html };
    Object.assign(levels[LEVELS[9].id], { attempts: [null, { t: html, answer: html, ok: html, error: html }], draft: [html, html] });
    const file = { app: "pytrail", student: { name: html, email: "a@b.co" }, install: html, summary: { active_minutes: html }, days: [html, "2026-11-01"],
      loads: [null, { email: html, install: html, at: html }], emails: [html], levels: { ...levels, constructor: levels[LEVELS[0].id], [LEVELS[1].id]: null } };
    file.checksum = await checksum(file);
    state = freshState();
    const done = uploadFile(new File([JSON.stringify(file)], "pytrail.json"));
    let message;
    try { message = await done; } catch (e) { message = e.message; }
    for (const hash of ["#/data", "#/toolbox", "#/start", ...LEVELS.slice(0, 12).map(l => "#/level/" + l.id)]) {
      location.hash = hash;
      await new Promise(r => setTimeout(r, 30));
    }
    const wrong = Object.values(state.levels).filter(r => typeof r.tries !== "number" || typeof r.active_ms !== "number" || ![null, "solved", "shown"].includes(r.result)
      || [r.first_seen, r.finished].includes(html));
    const got = [message, window.ranHtml || false, wrong.length, state.days.includes(html), typeof state.active_ms];
    state = savedState;
    save();
    return JSON.stringify(got);
  })()`);
  const safe = JSON.stringify([`✓ Uploaded: ${await js("LEVELS.length - 1")} levels updated.`, false, 0, false, "number"]);
  console.log(hostile === safe ? "HTML in an edited progress file never runs." : `An edited progress file is wrong: ${hostile}`);
  if (hostile !== safe) fails.push("an edited progress file");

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
    // Unlock its drawer, with --quick
    for (const { id } of BY_ID["accumulate-sum"].chapter.levels) if (!resultOf(id)) Object.assign(rec(id), { finished: iso(), result: "solved" });
    route();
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

  // Only two pages have the footer, with the credit
  const footers = [];
  for (const hash of ["#/start", "#/toolbox", "#/changelog", "#/level/function-parts"]) {
    await go(hash);
    footers.push(await js(`document.querySelector(".foot").checkVisibility() ? document.querySelector(".foot").innerText.trim() : ""`));
  }
  const credit = "PyTrail is made by Chris Mayfield · GitHub · Privacy";
  const footersOk = JSON.stringify(footers) === JSON.stringify([credit, "", credit, ""]);
  console.log(footersOk ? "Each page has the right footer." : `The footers are wrong: ${JSON.stringify(footers)}`);
  if (!footersOk) fails.push("footers");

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

  // Enter in a list of Predict items skips the boxes that are filled in
  await go("#/level/" + await js("LEVELS.find(L => L.type === 'predict' && L.items && L.items.length > 2).id"));
  const enter = await js(`(() => {
    const boxes = [...document.querySelectorAll(".item input")];
    boxes.forEach((box, i) => { box.value = i === 1 ? "0" : ""; box.dispatchEvent(new Event("input")); });
    boxes[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    return boxes.indexOf(document.activeElement);
  })()`);
  console.log(enter === 2 ? "Enter moves to the next empty box." : `Enter moved to box ${enter}, not the next empty one.`);
  if (enter !== 2) fails.push("Enter in Predict items");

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

  // Labs: cards in the toolbox, a page for each, tiles after the levels of a chapter, and search results
  const labFails = [];
  const expectLab = (what, ok) => { if (!ok) labFails.push(what); };
  const labLinks = where => js(`[...document.querySelectorAll(${JSON.stringify(where)})].map(a => a.hash).join() === LABS.map(lab => '#/lab/' + lab.id).join()`);
  await go("#/toolbox");
  expectLab("the cards", await labLinks(".lab-card a"));
  expectLab("the card after Chapter 2", await js("document.querySelector('.lab-card').previousElementSibling.textContent.includes('2. Input')"));
  await js("openList()");
  expectLab("the tiles in the Levels panel", await labLinks("#level-list .lab-tile"));
  expectLab("the short names in the panel", await js("[...document.querySelectorAll('#level-list .lab-tile')].every((a, i) => a.textContent === 'Lab' && a.title === `${LABS[i].title} (${RATINGS[LABS[i].difficulty]}): ${LABS[i].card}`)"));
  const searchFor = text => js(`(() => { const box = $("#level-search"); box.value = ${JSON.stringify(text)}; box.dispatchEvent(new Event("input")); return [...document.querySelectorAll("#level-list .result")].map(a => a.hash); })()`);
  expectLab("a search for a title", (await searchFor("road trip"))[0] === "#/lab/road-trip");
  expectLab("a search of the instructions", (await searchFor("fitness tracker"))[0] === "#/lab/step-counter");
  expectLab("a search for all of them", await js("LABS.length") <= (await searchFor("labs")).filter(hash => hash.startsWith("#/lab/")).length);
  await js("document.querySelector('#level-list .result[href^=\"#/lab/\"]').click()");
  expectLab("closing the panel", await js("$('#level-list').hidden && location.hash.startsWith('#/lab/')"));
  for (const id of await js("LABS.map(lab => lab.id)")) {
    await go("#/lab/" + id);
    expectLab(`the page of ${id}`, await js(`document.querySelector("#lab-button").getAttribute("href") === "ide.html#${id}" && document.querySelectorAll(".lab .prose h2").length > 1`));
  }
  // Previous and Next go between the labs, or between the levels, and each end has only one of them
  const pagerLinks = () => js("[...document.querySelectorAll('.pager a')].map(a => a.textContent + a.hash).join()");
  const labIds = await js("LABS.map(lab => lab.id)"), levelIds = await js("LEVELS.map(level => level.id)");
  for (const [kind, ids] of [["lab", labIds], ["level", levelIds]]) {
    for (const at of [0, 1, ids.length - 1]) {
      await go(`#/${kind}/${ids[at]}`);
      const expected = [at > 0 && `← Previous#/${kind}/${ids[at - 1]}`, at < ids.length - 1 && `Next →#/${kind}/${ids[at + 1]}`].filter(Boolean).join();
      expectLab(`Previous and Next of ${ids[at]}`, await pagerLinks() === expected);
    }
  }
  const pressKey = code => js(`dispatchEvent(new KeyboardEvent("keydown", { code: "${code}" })); new Promise(done => setTimeout(() => done(location.hash), 100))`);
  await go("#/lab/" + labIds[0]);
  expectLab("the . key", await pressKey("Period") === "#/lab/" + labIds[1]);
  expectLab("the , key", await pressKey("Comma") === "#/lab/" + labIds[0]);
  expectLab("the , key at the first lab", await pressKey("Comma") === "#/lab/" + labIds[0]);
  expectLab("the ratings", await js("$('.lab .difficulty .rating').title === RATINGS[LABS[0].difficulty]"));
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
  for (const id of await js("LABS.map(lab => lab.id)")) {
    await go("#/lab/" + id);
    expectLab(`the width of ${id} on a phone`, await js("document.documentElement.scrollWidth") <= 360);
  }
  await send("Emulation.clearDeviceMetricsOverride");
  for (const [at, count] of [[-1, 1], [-2, 0]]) {
    await go("#/level/" + await js(`CHAPTERS[1].levels.at(${at}).id`));
    await js("showFeedback(current.level, { ok: true }, false, true, false)");
    expectLab(`the tile on the page of level ${at} of Chapter 2`, await js("[...document.querySelectorAll('.lesson .lab-tile')].map(a => a.textContent).join()") === "Lab");
    expectLab(`the link after level ${at} of Chapter 2`, await js("[...document.querySelectorAll('#feedback a[href=\"#/lab/road-trip\"]')].filter(a => a.textContent === 'Lab: Road trip').length") === count);
  }
  // The clock needs a page with the focus and a student who is active
  const clock = async hash => {
    await go(hash);
    await js("document.hasFocus = () => true; lastActivity = Date.now(); window.before = state.active_ms");
    await sleep(2200);
    return js("(() => { delete document.hasFocus; return state.active_ms - before; })()");
  };
  expectLab("the clock, which stops", await clock("#/lab/road-trip") === 0);
  expectLab("the clock, which runs in the toolbox", await clock("#/toolbox") > 0);
  await go("#/data");
  expectLab("the note in Your data", await js("view.textContent.includes(\"don't include labs\")"));
  const review = await js(`(() => {
    const saved = state.levels, hashes = new Set();
    state.levels = Object.fromEntries(LEVELS.map(level => [level.id, { ...rec(level.id), result: "solved" }]));
    for (let i = 0; i < 20; i++) { renderToolbox(); hashes.add($(".toolbox-head .btn.primary").hash); }
    const label = $(".toolbox-head .btn.primary").textContent;
    state.levels = saved; renderToolbox();
    return [label, hashes.size > 1 && [...hashes].every(hash => BY_ID[hash.slice(8)])];
  })()`);
  expectLab("the toolbox's button after the last level", review[0].startsWith("Review a random level") && review[1]);
  console.log(labFails.length ? `Labs: wrong for ${labFails.join(", ")}` : "The labs have cards, pages, tiles, and search results.");
  if (labFails.length) fails.push("labs");

  // Pasting from a phone keyboard's clipboard: an edit that adds many characters at once counts as pasted,
  // while typing, even a long word composed a letter at a time, doesn't (after the sample, which it changes)
  await js(`delete state.levels["tally-letters"]`);
  await go("#/level/tally-letters");
  const pasting = await js(`(async () => {
    const box = document.querySelector(".CodeMirror textarea"), r = () => state.levels["tally-letters"];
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
  // Two tabs: a frame is a second copy of the app, with the same localStorage, which tells each about the other's saves
  await go("#/level/arithmetic-operators");
  const tabs = await js(`(async () => {
    const wrong = [], expect = (what, ok) => { if (!ok) wrong.push(what); };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const onDisk = () => JSON.parse(localStorage.getItem(STORE));
    const frame = document.createElement("iframe");
    frame.style.cssText = "width: 1000px; height: 700px";
    const open = async hash => { frame.src = "index.html" + hash; document.body.append(frame); await new Promise(r => { frame.onload = r; }); await wait(300); };
    const there = code => frame.contentWindow.eval(code);
    state = freshState();
    save();
    const write = LEVELS.find(l => l.type === "write" && l.lines !== 1).id, fill = LEVELS.find(l => l.type === "fill").id;
    location.hash = "#/level/" + write;
    await wait(100);
    await open("#/level/" + fill);

    there('Object.assign(rec("value-types"), { result: "solved", finished: iso() }); save()');
    await wait(100);
    expect("a level finished in the other tab", resultOf("value-types") === "solved" && $("#meter-text").textContent.startsWith("1 of"));
    Object.assign(rec("swap-values"), { result: "solved", finished: iso() });
    save();
    expect("both levels saved", ["value-types", "swap-values"].every(id => onDisk().levels[id].result === "solved"));

    // A tab that didn't hear about a change still doesn't overwrite it
    const other = onDisk();
    other.levels["assign-variable"] = { ...rec("value-types") };
    localStorage.setItem(STORE, JSON.stringify(other));
    save();
    expect("a change that this tab wasn't told about", onDisk().levels["assign-variable"].result === "solved" && resultOf("assign-variable") === "solved");

    // The same level in both tabs: the other one shows the latest answer, and can still save its own
    frame.contentWindow.location.hash = "#/level/" + write;
    await wait(200);
    const cm = () => $(".CodeMirror").CodeMirror;
    cm().setValue("typed = 1");
    expect("waiting to save", onDisk().levels[write].draft !== "typed = 1");
    await wait(700);
    expect("the answer shown in the other tab", there('$(".CodeMirror").CodeMirror.getValue()') === "typed = 1");
    there('$(".CodeMirror").CodeMirror.setValue("typed = 2")');
    await wait(700);
    expect("the answer shown in this tab", cm().getValue() === "typed = 2");
    cm().setValue("typed = 3");
    save();
    expect("the record that the level uses", onDisk().levels[write].draft === "typed = 3");

    const installs = [state.install, there("state.install")];
    expect("one install", installs[0] === installs[1]);
    location.hash = "#/data";
    await wait(100);
    there('setStudent("Ada", "ada@example.edu"); save()');
    await wait(100);
    expect("the name on the open page", $("#f-name").value === "Ada");
    location.hash = "#/level/" + write;
    await wait(100);
    expect("the name after leaving the page", state.student.name === "Ada" && onDisk().student.email === "ada@example.edu");

    // Erasing in one tab erases the other
    frame.contentWindow.location.hash = "#/data";
    await wait(100);
    there('$("#erase-levels").click(); $("#erase-button").click(); $("#erase-word").value = "erase"; $("#erase-word").dispatchEvent(new Event("input")); $("#erase-yes").click()');
    await wait(200);
    save();
    expect("erasing", !counts().solved && !onDisk().student.name && !Object.values(onDisk().levels).some(r => r.finished || r.draft) && cm().getValue() !== "typed = 3");
    frame.remove();
    return wrong;
  })()`);
  console.log(tabs.length ? `Two tabs: wrong for ${tabs.join(", ")}` : "Two tabs share progress without overwriting each other.");
  if (tabs.length) fails.push("two tabs");

  // Your data, when the browser's storage is turned off
  await go("#/start");
  const blocked = await js(`(async () => {
    const own = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", { configurable: true, get() { throw new DOMException("blocked", "SecurityError"); } });
    location.hash = "#/data";
    await new Promise(r => setTimeout(r, 100));
    const works = !!$("#ide-stats") && !!$("#download-button") && sizeOf(TRASH) === 0;
    countBrowser();
    Object.defineProperty(window, "localStorage", own);
    return works;
  })()`);
  console.log(blocked ? "Your data opens even if the browser's storage is turned off." : "Your data doesn't open without storage.");
  if (!blocked) fails.push("blocked storage");

  // Counting browsers, with a stand-in for GoatCounter
  const counting = await js(`(() => {
    const wrong = [], sent = [], savedCounter = window.goatcounter, savedMonth = localStorage.getItem(COUNTED);
    const expect = (what, ok) => { if (!ok) wrong.push(what); };
    localStorage.removeItem(COUNTED);
    window.goatcounter = undefined;
    countBrowser();
    window.goatcounter = { filter: () => "localhost", count: vars => sent.push(vars) };
    countBrowser();
    expect("nothing is counted or saved if GoatCounter is blocked or off", !sent.length && localStorage.getItem(COUNTED) === null);
    window.goatcounter.filter = () => false;
    for (const day of [[2026, 11, 1], [2026, 11, 31, 23, 59], [2027, 0, 1], [2027, 0, 2]]) countBrowser(new Date(...day));
    expect("once in each month", sent.length === 2 && localStorage.getItem(COUNTED) === "2027-01");
    expect("only the event's name", sent.every(vars => JSON.stringify(vars) === '{"path":"browser-active","title":"Monthly active browsers","event":true,"no_session":true}'));
    window.goatcounter = savedCounter;
    if (savedMonth === null) localStorage.removeItem(COUNTED);
    else localStorage.setItem(COUNTED, savedMonth);
    return wrong;
  })()`);
  console.log(counting.length ? `Counting browsers: wrong for ${counting.join(", ")}` : "Each browser is counted once a month.");
  if (counting.length) fails.push("counting browsers");

  // The account menu and the Your data page
  await go("#/start");
  const data = await js(`(async () => {
    const wrong = [], saved = state, savedDownload = download, files = {}, onDisk = () => JSON.parse(localStorage.getItem(STORE));
    const wait = (ms = 60) => new Promise(r => setTimeout(r, ms));
    const expect = (what, ok) => { if (!ok) wrong.push(what); };
    const button = $("#account-button"), pick = n => menu.querySelectorAll("button")[n].click();
    const visit = async hash => { location.hash = hash; await wait(); };
    button.click();
    expect("the menu's items", [...menu.children].map(e => e.textContent).join() === "Your data,What's new," + (isDark() ? "Light" : "Dark") + " mode");
    button.click();
    expect("a second click closes the menu", menu.hidden);
    const before = isDark();
    for (const dark of [!before, before]) {
      button.click();
      pick(2);
      expect("the theme", isDark() === dark && menu.hidden);
    }
    delete document.documentElement.dataset.theme;
    localStorage.removeItem(THEME);

    // The message after a few levels, which shows once
    state = freshState();
    LEVELS.slice(0, ASK_AFTER).forEach(l => Object.assign(rec(l.id), { finished: iso(), result: "solved" }));
    save();
    await visit("#/level/" + LEVELS[ASK_AFTER].id);
    expect("the message about saving", dialog.open && dialog.textContent.includes("finished 3 levels"));
    const fill = (id, text) => { $(id).value = text; $(id).dispatchEvent(new Event("input")); };
    fill("#f-name", " Ada ");
    fill("#f-email", "ada@");
    $("form .primary", dialog).click();
    expect("an email that isn't valid, in the message", dialog.open && $("#email-warning").textContent.includes("isn't valid") && !state.student.email);
    fill("#f-email", "ada@example.edu");
    $("form .primary", dialog).click();
    await wait();
    expect("the name and email from the message", !dialog.open && !$("#f-name") && onDisk().student.name === "Ada" && onDisk().student.email === "ada@example.edu"
      && location.hash === "#/level/" + LEVELS[ASK_AFTER].id);
    setStudent("", "");
    state.asked = false;
    await visit("#/level/" + LEVELS[ASK_AFTER + 1].id);
    $("#remind-go").click();
    await wait();
    expect("its button", !dialog.open && location.hash === "#/data" && !!$("#level-stats") && document.querySelectorAll("#f-name").length === 1);
    const back = () => [$(".back-link").getAttribute("href"), $(".back-link").title];
    const level = LEVELS[ASK_AFTER + 1], toLevel = JSON.stringify(["#/level/" + level.id, "Back to " + level.title]);
    const links = [JSON.stringify(back()) === toLevel];
    await visit("#/changelog");
    links.push(JSON.stringify(back()) === toLevel);
    await visit("#/lab/" + LABS[0].id);
    await visit("#/data");
    links.push(back()[1] === "Back to " + LABS[0].title);
    $(".back-link").click();
    await wait();
    links.push(location.hash === "#/lab/" + LABS[0].id);
    expect("the Back buttons: " + links, links.every(Boolean));
    await visit("#/level/" + LEVELS[ASK_AFTER + 1].id);
    expect("the message shows once", !dialog.open);
    state.asked = false;
    button.click();
    pick(0);
    await wait();
    await visit("#/level/" + LEVELS[ASK_AFTER].id);
    expect("no message after visiting the page", !dialog.open);

    // Downloading without a name and email, and uploading in an empty browser
    await visit("#/data");
    window.download = (name, text) => { files[name] = text; };
    const inPlace = () => !dialog.open && view.contains($("#f-name")) && document.querySelectorAll("#f-name").length === 1;
    $("#download-button").click();
    await wait();
    expect("asking for a name and email", dialog.open && dialog.contains($("#f-name")) && $("h2", dialog).textContent === "Add your name and email");
    $("#student-close").click();
    await wait(200);
    expect("closing the question", inPlace() && !("pytrail.json" in files));
    $("#download-button").click();
    await wait();
    $("#student-skip").click();
    await wait(200);
    expect("a download without a name and email", inPlace() && "pytrail.json" in files && $("#download-note").textContent === "Downloaded without your name or email.");
    delete files["pytrail.json"];
    $("#download-button").click();
    await wait();
    fill("#f-name", "Grace");
    $("form .primary", dialog).click();
    expect("only a name", dialog.open && $("#email-warning").textContent.includes("Enter your email"));
    fill("#f-email", "grace@example.edu");
    $("form .primary", dialog).click();
    await wait(200);
    expect("a download from the question", inPlace() && JSON.parse(files["pytrail.json"]).student.email === "grace@example.edu" && $("#email-warning").hidden);
    $("#download-button").click();
    await wait();
    expect("no question with both", !dialog.open);
    $("#backup-button").click();
    await wait();
    expect("no note with both", $("#backup-note").hidden);
    setStudent("", "");
    showStudent();
    $("#backup-button").click();
    await wait();
    $("#backup-note button").click();
    expect("the note about a backup", !$("#backup-note").hidden && $("#backup-note").textContent.includes("doesn't have your name or email") && document.activeElement === $("#f-name"));
    $("#download-button").click();
    await wait();
    fill("#f-name", "Alan");
    await visit("#/start");
    expect("leaving with the question open", !dialog.open && !$("#f-name") && state.student.name === "Alan");
    await visit("#/data");
    setStudent("", "");
    showStudent();
    $("#f-email").value = "ada@";
    delete files["pytrail.json"];
    $("#download-button").click();
    await wait(200);
    expect("an email that isn't valid", !("pytrail.json" in files) && $("#f-email").getAttribute("aria-invalid") === "true" && !state.student.email);
    $("#f-name").value = "Ada";
    $("#f-email").value = "ada@example.edu";
    $("#download-button").click();
    await wait(200);
    expect("a download with both", $("#download-note").textContent.startsWith("Downloaded.") && JSON.parse(files["pytrail.json"]).student.name === "Ada");
    const ready = [$("#erase-button").disabled];
    for (const id of ["levels", "files", "prefs"]) $("#erase-" + id).click();
    ready.push($("#erase-button").disabled, $("#erase-question").textContent);
    $("#erase-files").click();
    switchTheme();
    $("#erase-button").click();
    for (const word of ["eras", "erase"]) {
      $("#erase-word").value = word;
      $("#erase-word").dispatchEvent(new Event("input"));
      ready.push($("#erase-yes").disabled);
    }
    expect("choosing what to erase", JSON.stringify(ready) === JSON.stringify([true, false, "Erase your level progress, IDE files, and preferences?", true, false]));
    $("#erase-yes").click();
    await wait();
    expect("erasing progress", !counts().solved && !state.student.name && $("#f-name").value === "" && $("#erase-note").textContent === "✓ Erased your level progress and preferences.");
    expect("erasing preferences", localStorage.getItem(THEME) === null && !document.documentElement.dataset.theme);
    await visit("#/start");
    expect("the name after erasing", !state.student.name);
    await visit("#/data");
    const transfer = new DataTransfer();
    transfer.items.add(new File([files["pytrail.json"]], "pytrail.json"));
    $("#upload-input").files = transfer.files;
    $("#upload-input").dispatchEvent(new Event("change"));
    await wait(200);
    expect("uploading", counts().solved === ASK_AFTER && $("#f-name").value === "Ada" && $("#load-note").classList.contains("ok"));

    // A backup with no name or email, a file with a different email, and files that are refused
    const upload = async (name, content, answer) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([content], name));
      $("#load-note").hidden = true;
      $("#upload-input").files = transfer.files;
      $("#upload-input").dispatchEvent(new Event("change"));
      await wait(150);
      const asked = dialog.open ? dialog.textContent : "";
      if (asked) $(answer).click();
      await wait(100);
      return [asked, $("#load-note").hidden ? "" : $("#load-note").textContent];
    };
    const own = files["pytrail.json"];
    state = freshState();
    Object.assign(rec("value-types"), { finished: iso(), result: "solved" });
    save();
    view.innerHTML = "";
    route();
    localStorage.setItem(IDE_STORE, JSON.stringify({ format: 1, current: "a", spaces: [{ id: "a", name: "Week 1" }], panes: {} }));
    localStorage.setItem(keyOf("a"), JSON.stringify({ ...emptySpace(), files: { "trip.py": "x = 1" } }));
    $("#backup-button").click();
    await wait(200);
    const backup = files["pytrail-backup.zip"];
    eraseIde({ files: true });
    state = freshState();
    state.student = { name: "Bob", email: "" };
    save();
    view.innerHTML = "";
    route();
    const [nameless, canceled] = await upload("pytrail-backup.zip", backup, "#ask-no");
    expect("asking about a file with no name or email", nameless.includes("has no name or email") && !canceled && !counts().solved);
    const [, done] = await upload("pytrail-backup.zip", backup, "#ask-yes");
    const space = read(IDE_STORE).spaces.find(s => s.name === "Week 1");
    expect("a backup's round trip", done === "✓ Uploaded: 1 level updated, and 1 IDE file in 1 workspace."
      && resultOf("value-types") === "solved" && savedSpace(space.id).files["trip.py"] === "x = 1");
    expect("the name in this browser", state.student.name === "Bob" && $("#f-name").value === "Bob");
    setStudent("Bob", "bob@example.edu");
    save();
    const unchanged = JSON.stringify(state.levels);
    const [whose, none] = await upload("pytrail.json", own, "#ask-no");
    expect("asking about a different email", whose.includes("ada@example.edu") && whose.includes("bob@example.edu") && !none && JSON.stringify(state.levels) === unchanged);
    await upload("pytrail.json", own, "#ask-yes");
    const marked = Object.values(state.levels).filter(r => Number.isInteger(r.load) && state.loads[r.load].email === "ada@example.edu").length;
    expect("levels from a different email", marked > 0 && state.student.email === "bob@example.edu");
    const edited = JSON.stringify({ ...JSON.parse(own), days: ["2026-01-01"] }), stored = localStorage.getItem(STORE), ideStored = localStorage.getItem(IDE_STORE);
    const zip = makeZip({ "pytrail.json": edited, "New/a.py": "1" });
    const refused = [await upload("pytrail.json", edited), await upload("b.zip", zip), await upload("c.json", "{}")].map(([, text]) => text);
    expect("refused files", refused[0].includes("was changed") && refused[1] === refused[0] && refused[2].includes("couldn't be read"));
    expect("a refused file changes nothing", localStorage.getItem(IDE_STORE) === ideStored && JSON.stringify(JSON.parse(stored).levels) === JSON.stringify(state.levels));

    // Erasing everything leaves only what a first visit makes
    const ide = localStorage.getItem(IDE_STORE), old = state.install;
    localStorage.setItem(IDE_STORE, JSON.stringify({ format: 1, current: "a", spaces: [{ id: "a", name: "Old" }, { id: "b", name: "Older" }], panes: { left: 300 } }));
    for (const id of ["a", "b"]) localStorage.setItem(keyOf(id), JSON.stringify({ ...emptySpace(), files: { "old.py": "x = 1" } }));
    switchTheme();
    for (const [id] of ERASABLE) $("#erase-" + id).click();
    $("#erase-word").value = "erase";
    $("#erase-word").dispatchEvent(new Event("input"));
    $("#erase-yes").click();
    await wait();
    const left = read(IDE_STORE);
    expect("erasing everything", Object.keys(localStorage).filter(key => key.startsWith("pytrail")).sort().join() === "pytrail,pytrail-ide"
      && left.spaces.length === 1 && left.spaces[0].name === FIRST_SPACE && left.panes === null
      && state.install !== old && !Object.keys(state.levels).length && !state.student.name);
    localStorage.removeItem(IDE_STORE);
    if (ide) localStorage.setItem(IDE_STORE, ide);

    // A name that is typed just before leaving is kept
    $("#f-name").value = "Grace";
    await visit("#/start");
    expect("leaving the page", state.student.name === "Grace");
    window.download = savedDownload;
    state = saved;
    save();
    return wrong;
  })()`);
  console.log(data.length ? `Your data: wrong for ${data.join(", ")}` : "The account menu and the Your data page work.");
  if (data.length) fails.push("your data");

  // A box saves half a second after typing stops, not at every key
  await go("#/level/" + await js("LEVELS.find(l => l.type === 'predict' && !l.items && !l.table).id"));
  const soon = await js(`(async () => {
    const onDisk = () => JSON.parse(localStorage.getItem(STORE)).levels[current.level.id].draft;
    const box = $("#answer");
    box.value = "42";
    box.dispatchEvent(new Event("input"));
    const before = onDisk();
    await new Promise(r => setTimeout(r, 700));
    return [before, onDisk()];
  })()`);
  const soonOk = soon[0] !== "42" && soon[1] === "42";
  console.log(soonOk ? "An answer is saved soon after typing stops." : `An answer was saved at the wrong time: ${JSON.stringify(soon)}`);
  if (!soonOk) fails.push("saving an answer");
  process.exitCode = fails.length ? 1 : 0;
} catch (e) {
  console.log("ERROR:", e.message);
  process.exitCode = 2;
} finally {
  chrome.stop();
}
