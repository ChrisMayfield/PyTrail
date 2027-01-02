/* Use the IDE in headless Chrome the way a student would, with real key presses. Each check prints a line
 * saying what it checked, and any that fail make the exit code 1.
 *
 * Usage: node tests/check_ide.mjs [folder for screenshots]
 *
 * See chrome.mjs for what it needs. How programs run is checked in more detail by test_ide.py.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { ROOT, sleep, startChrome } from "./chrome.mjs";

const SHOTS = process.argv[2];
const chrome = await startChrome(8150, 9334);
const { js, send } = chrome;
let fails = 0;
const scratch = mkdtempSync(join(tmpdir(), "pytrail-files-"));   // for files the page opens and downloads

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function check(what, actual, expected = true) {
  if (same(actual, expected)) { console.log(what); return; }
  fails++;
  console.log(`FAILED: ${what}\n  expected ${JSON.stringify(expected)}\n  but got  ${JSON.stringify(actual)}`);
}

const KEYS = { Enter: 13, F5: 116, F6: 117, F7: 118, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, PageUp: 33, PageDown: 34, "/": 191 };
const ALT = 1, CTRL = 2, SHIFT = 8;
async function press(key, modifiers = 0) {
  const code = key === "/" ? "Slash" : /^[a-z]$/.test(key) ? `Key${key.toUpperCase()}` : key;
  const info = { key, code, modifiers, windowsVirtualKeyCode: KEYS[key] || key.toUpperCase().charCodeAt(0) };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...info });
  if (key === "Enter" && !modifiers) await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...info });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...info });
}
const mouse = (type, x, y, buttons) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 });
const type = text => send("Input.insertText", { text });
const click = selector => js(`document.querySelector(${JSON.stringify(selector)}).click()`);
async function waitFor(expr, what = expr) {
  for (let i = 0; i < 150; i++) {
    if (await js(expr)) return;
    await sleep(40);
  }
  throw new Error("waited too long for: " + what);
}
const idle = async () => { await waitFor("!session.isRunning() && !$('#globals').classList.contains('old')", "the program to end"); };
const output = () => js("[...out.children].map(e => e.textContent)");
const reset = async () => { await click("#reset-button"); await js("last"); await sleep(20); };
const clear = () => js("clearShell()");   // only the text, not the variables
const setCode = code => js(`editor.setValue(${JSON.stringify(code)})`);
const pressRun = async () => { await press("F5"); await sleep(30); };
async function runCode(code) {
  await reset();
  await setCode(code);
  await pressRun();
  await idle();
  return output();
}
async function shell(command) {
  await clear();
  await js("shellInput.focus()");
  await type(command);
  await press("Enter");
  await sleep(30);
  await idle();
  return output();
}
async function open() {
  await chrome.go("ide.html");
  await waitFor("typeof session === 'object' && typeof Sk !== 'undefined' && Sk.pytrail !== undefined", "the page to load");
}
async function shot(name) {
  if (!SHOTS) return;
  const { result } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(SHOTS, name + ".png"), Buffer.from(result.data, "base64"));
}

try {
  // As if the student had already used the levels
  await chrome.go("index.html");
  await waitFor("typeof state === 'object'");
  await js("state.student.name = 'Ada'; save()");
  const progress = await js("localStorage.getItem('pytrail')");
  await open();
  check("The first visit has an empty main.py, with the cursor in it.",
    await js("[Object.keys(files), editor.getValue(), editor.hasFocus()]"), [["main.py"], "", true]);

  await type("print('Hi')");
  await press("Enter");
  await type("x = 5");
  await waitFor("!pending");
  const stored = () => js("(({ files, drafts }) => [files['main.py'], drafts['main.py'] ?? null, $('#tabs .current .tab-name').textContent])(read(spaceKey()))");
  check("Typing doesn't save the file, but keeps a safety copy, and marks the tab.", await stored(), ["", "print('Hi')\nx = 5", "main.py* (not saved)"]);
  await press("Enter", CTRL);
  await sleep(30);
  await idle();
  check("Running the file saves it.", await stored(), ["print('Hi')\nx = 5", null, "main.py"]);
  check("Ctrl+Enter runs the file.", await output(), [">>> %Run main.py", "Hi"]);
  check("The shell shares the program's variables.", await shell("x * 2"), [">>> x * 2", "10"]);

  // The globals pane
  const texts = selector => js(`[...document.querySelectorAll('${selector}')].map(e => e.textContent.replace(/\\s+/g, ' ').trim())`);
  const names = () => texts("#globals h3, #globals li");
  check("The globals pane shows the program's variables.", await names(), ["Variables", "x: int = 5"]);
  await shell("import math");
  await shell("tag = '<b>'");
  await shell("def f(a:int,b = 2)->int: return a");
  check("It groups names by kind, and keeps up with the shell.", await names(), ["Variables", "x: int = 5", "tag: str = '<b>'", "Functions", "f(a: int, b=2) -> int", "Imported", "math"]);

  check("The files and globals panes are both the full height.",
    await js("['.files-pane', '.globals-pane'].map(s => $(s).getBoundingClientRect()).every(r => r.top === $('.ide-main').getBoundingClientRect().top && r.bottom === innerHeight)"), true);

  check("The panes' titles look the same.", await js(`new Set([...document.querySelectorAll(".pane-title")].map(e => {
    const { height, backgroundColor, paddingLeft } = getComputedStyle(e);
    return [height, backgroundColor, paddingLeft].join();
  })).size`), 1);

  // The toolbar, in a window just wide enough for the laptop layout
  await send("Emulation.setDeviceMetricsOverride", { width: 720, height: 660, deviceScaleFactor: 1, mobile: false });
  await sleep(50);
  check("The toolbar, and the buttons above the files, fit in a narrow window.",
    await js("[$('.ide-top').offsetHeight < 60, $('.files-pane').scrollWidth <= $('.files-pane').clientWidth]"), [true, true]);
  await send("Emulation.clearDeviceMetricsOverride");

  // Resizing each pane, and resetting the layout from the account menu
  const sizes = () => js("[$('.files-pane').offsetWidth, $('.globals-pane').offsetWidth, $('.shell-pane').offsetHeight]");
  const defaults = await sizes();
  await js(`for (const [name, key] of [["left", "ArrowRight"], ["right", "ArrowLeft"], ["bottom", "ArrowUp"]]) {
    $("#" + name + "-splitter").dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  }`);
  check("The dividers change the panes' sizes.", await sizes(), defaults.map(size => size + 20));
  await click("#help-button");
  const topics = () => js("[...document.querySelectorAll('.topics details')].map(d => d.open)");
  const closed = await topics();
  await click(".topics summary");
  check("Help's topics start closed, and a click opens one.",
    [closed, await topics()], [[false, false, false, false, false], [true, false, false, false, false]]);
  await js("dialog.close()");
  await click("#account-button");
  check("The account menu has Reset layout.", await js("menu.children[3].textContent"), "Reset layout");
  await js("menu.children[3].click()");
  await js("save()");
  check("Reset layout restores the panes' sizes, and saves that.",
    [await sizes(), await js("[dialog.open, JSON.parse(localStorage.getItem('pytrail-ide')).panes]")], [defaults, [false, {}]]);

  check("The globals have no tooltips, and a long signature isn't cut off.", await js(`(() => {
    const items = [...document.querySelectorAll("#globals li")], last = document.querySelector("#globals .functions li:last-child");
    last.append(", a long signature: dict[str, list[int]]".repeat(3));
    const fits = last.scrollWidth <= last.clientWidth;
    drawGlobals();
    return [items.some(e => e.title), fits];
  })()`), [false, true]);

  // A block typed in the shell: each Enter starts a new line until a blank one
  await clear();
  await js("shellInput.focus()");
  await type("for i in range(2):");
  await press("Enter");
  await type("print(i + x)");
  await press("Enter");
  await press("Enter");
  await sleep(30);
  await idle();
  check("The shell takes a block, and runs it after a blank line.", await output(),
    [">>> for i in range(2):", "...     print(i + x)", "5", "6"]);
  for (let i = 0; i < 6; i++) await press("ArrowUp");
  const older = await js("shellInput.getValue()");
  for (let i = 0; i < 6; i++) await press("ArrowDown");
  check("The arrow keys recall earlier commands.", [older, await js("shellInput.getValue()")], ["x * 2", ""]);
  check("needsMore() knows when a command is finished.", await js(`["f(1,", "f(1)", "x = '''a", "if x: y", "if x:", "if x:\\n  y",
    "if x:\\n  y\\n", "'a: ' # b:", "d = {1:\\n 2}", "@f", "x = '('", "a \\\\", "s[1:]"].map(needsMore)`),
  [true, false, true, false, true, true, false, false, false, true, false, true, false]);

  // Hiding panes with the buttons on the dividers
  const shown = () => js(`[".files-pane", ".globals-pane", ".shell-pane", "#code"].map(s => {
    const e = $(s);
    return e.offsetWidth > 0 && e.offsetHeight > 0 && getComputedStyle(e).visibility === "visible";
  })`);
  const label = id => js(`$("#${id}-fold").title`);
  await click("#left-fold");
  await click("#right-fold");
  const sides = [await shown(), await label("left"), await js("$('.work-pane').offsetWidth >= innerWidth - 40")];
  await click("#down-fold");
  check("The dividers' buttons hide the files, the globals, and the shell, so the editor fills the window.",
    [sides, await shown(), await js("$('#code').offsetHeight > innerHeight - 120")],
    [[[false, false, true, true], "Show the files", true], [false, false, false, true], true]);
  await shot("editor-only");
  await click("#up-fold");
  const middle = await shown();
  await click("#up-fold");
  check("The shell's divider goes back up, and then hides the editor.", [middle, await shown(), await label("down")],
    [[false, false, true, true], [false, false, true, false], "Show the editor"]);
  await shot("shell-only");
  await js("save()");
  await open();
  check("Hidden panes stay hidden after reopening the page.", await shown(), [false, false, true, false]);
  await click("#left-fold");
  await click("#right-fold");
  await click("#down-fold");
  check("The same buttons bring the panes back at their old sizes.", [await shown(), await sizes()], [[true, true, true, true], defaults]);
  await click("#down-fold");
  await pressRun();
  await idle();
  check("Running a program shows the shell.", await shown(), [true, true, true, true]);
  await click("#up-fold");
  await click('#file-list [data-open="main.py"]');
  check("Opening a file shows the editor.", await shown(), [true, true, true, true]);

  // Moving panes: by dragging a title, with the menu on its grip, and with what was saved before panes could move
  const docks = () => js("Object.fromEntries(DOCKS.map(side => [side, [...dockOf(side).querySelectorAll('[data-pane]')].map(e => e.dataset.pane).join()]))");
  const spotAt = (selector, across, down) => js(`(() => { const r = $(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.left + r.width * ${across}, r.top + r.height * ${down}]; })()`);
  const dragTitle = async (pane, to, { drop = true } = {}) => {
    const from = await spotAt(`[data-pane="${pane}"] h2`, 0.5, 0.5);
    await mouse("mousePressed", ...from, 1);
    await mouse("mouseMoved", from[0] + 10, from[1] + 10, 1);
    await mouse("mouseMoved", ...to, 1);
    if (drop) await mouse("mouseReleased", ...to, 0);
    await sleep(30);
  };
  await js("shellInput.focus()");
  await dragTitle("shell", await spotAt("#code", 0.1, 0.5), { drop: false });
  check("Dragging a title shows the three places it can go.", await js("[$('#drop-spots').hidden, document.querySelectorAll('.spot').length, document.querySelectorAll('.target').length]"), [false, 3, 1]);
  await shot("moving");
  await press("Escape");
  await mouse("mouseReleased", 5, 5, 0);
  check("Escape cancels the move.", [await docks(), await js("$('#drop-spots').hidden")], [{ left: "files", right: "globals", bottom: "shell" }, true]);
  await dragTitle("shell", await spotAt("#code", 0.5, 0.1));
  check("Nothing can go above the editor.", await docks(), { left: "files", right: "globals", bottom: "shell" });
  await dragTitle("shell", await spotAt("#right-dock", 0.5, 0.9));
  check("The shell can go under the globals, which leaves the editor the full height.",
    [await docks(), await shown(), await js("$('#code').getBoundingClientRect().bottom === innerHeight && $('#bottom-divider').hidden")],
    [{ left: "files", right: "globals,shell", bottom: "" }, [true, true, true, true], true]);
  check("The shell keeps the focus.", await js("shellInput.hasFocus()"), true);
  await shot("shell-right");
  const halves = () => js("['globals', 'shell'].map(name => paneOf(name).offsetHeight)");
  const [upper, lower] = await halves();
  await js("$('#right-dock .splitter').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))");
  check("The divider between two panes changes both.", await halves(), [upper - 20, lower + 20]);
  await js("save()");
  await open();
  check("Panes stay where they were moved after reopening the page.", [await docks(), await halves()], [{ left: "files", right: "globals,shell", bottom: "" }, [upper - 20, lower + 20]]);
  await click("#right-fold");
  const folded = [await shown(), await label("right")];
  await pressRun();
  await idle();
  check("A divider hides everything on its side, and running a program shows the shell there.", [folded, await shown()],
    [[[true, false, false, true], "Show the globals and shell"], [true, true, true, true]]);
  await dragTitle("shell", await spotAt("#right-dock", 0.5, 0.1));
  check("Dragging can change the order.", (await docks()).right, "shell,globals");
  await click('[data-move="files"]');
  const places = await js("[...menu.querySelectorAll('button')].map(b => [b.textContent, b.getAttribute('aria-checked')])");
  await press("ArrowDown"); await press("ArrowDown"); await press("Enter");
  await sleep(30);
  check("The menu on the dots moves a pane, too.", [places, await docks()],
    [[["Left of the editor", "true"], ["Right of the editor", "false"], ["Below the editor", "false"]], { left: "", right: "shell,globals", bottom: "files" }]);
  await dragTitle("globals", await spotAt("#bottom-dock", 0.9, 0.5));
  check("Panes below the editor are side by side.", [await docks(), await js("paneOf('files').offsetTop === paneOf('globals').offsetTop && paneOf('files').offsetWidth < innerWidth / 2")],
    [{ left: "", right: "shell", bottom: "files,globals" }, true]);
  await shot("side-by-side");
  await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 785, deviceScaleFactor: 1, mobile: true });
  await sleep(100);
  const phone = [await docks(), await shown()];
  await send("Emulation.clearDeviceMetricsOverride");
  await sleep(100);
  check("A phone has the usual layout, and a wide window gets the moved one back.", [phone, await docks()],
    [[{ left: "files", right: "globals", bottom: "shell" }, [false, false, true, true]], { left: "", right: "shell", bottom: "files,globals" }]);
  await js("index.panes = { files: 230, shell: 300, hidden: ['globals'] }; fixPanes(); placePanes()");
  check("Sizes and hidden panes from before panes could move are kept.", [await sizes(), await shown(), await js("index.panes")],
    [[230, 0, 300], [true, false, true, true], { hidden: ["right"], left: 230, bottom: 300 }]);
  await js("index.panes = { layout: { left: ['files', 'files'], right: [], bottom: ['shell'] } }; fixPanes(); placePanes()");
  check("A saved layout that isn't valid is ignored.", await docks(), { left: "files", right: "globals", bottom: "shell" });
  await js("resetLayout()");
  check("Resetting the layout puts every pane back.", [await docks(), await sizes()], [{ left: "files", right: "globals", bottom: "shell" }, defaults]);

  const centered = () => js("(() => { const { left, right } = $('.ide-buttons').getBoundingClientRect(); return Math.abs(left + right - innerWidth) < 4; })()");
  check("Run, Test, and Debug are centered.", await centered());

  // A phone the size of a Pixel 7a, with real taps
  for (const width of [412, 360]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 785, deviceScaleFactor: 1, mobile: true });
    await sleep(100);
    check(`The toolbar fits on one row of a phone (${width} pixels wide).`,
      await js("[$('.ide-top').offsetHeight < 60, document.documentElement.scrollWidth <= innerWidth]"), [true, true]);
    const gaps = await js(`(() => {
      const box = s => $(s).getBoundingClientRect();
      return [box("#run-button").left - box("#menu-button").right, box("#account-button").left - box("#debug-button").right];
    })()`);
    const spots = () => js("[...document.querySelectorAll('.ide-buttons .btn')].map(e => Math.round(e.getBoundingClientRect().left))");
    const quiet = await spots();
    await js("showProblem('Not saved: your files are too big. Delete some to make room.')");
    const warned = await spots(), fits = await js("document.documentElement.scrollWidth <= innerWidth && $('#save-problem').checkVisibility()");
    await shot("phone-problem");
    await js("showProblem()");
    check("Its buttons have equal gaps on both sides, and don't move when there is a message.",
      [Math.abs(gaps[0] - gaps[1]) < 3, warned, fits], [true, quiet, true]);
  }
  await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 785, deviceScaleFactor: 1, mobile: true });
  const tap = async (x, y) => { await mouse("mousePressed", x, y, 1); await mouse("mouseReleased", x, y, 0); await sleep(30); };
  const pane = async n => { await click("#menu-button"); await click(`#menu button:nth-child(${n})`); };
  const looks = [await js("isDark()")];
  for (let i = 0; i < 2; i++) {
    await click("#account-button");
    await click("#menu button:nth-child(3)");
    looks.push(await js("isDark()"));
  }
  await js("delete document.documentElement.dataset.theme; localStorage.removeItem('pytrail-theme')");
  await click("#menu-button");
  check("Each item of the ☰ menu has an icon.", await js("[...menu.querySelectorAll('button')].map(b => [b.textContent, b.querySelectorAll('svg').length])"), [["Save file", 1], ["Files", 1], ["Globals", 1], ["Help", 1]]);
  await shot("phone-menu");
  await js("closeMenu()");
  await pane(6);
  check("On a phone, the account menu has the theme, and the other menu has the help.", [looks[1] !== looks[0], looks[2] === looks[0], await js("dialog.open && $('h2', dialog).textContent === 'Help'")], [true, true, true]);
  await js("dialog.close()");
  const overlay = () => js("['files', 'globals'].filter(p => document.body.classList.contains(`show-${p}`))");
  for (const [n, name, x] of [[3, "files", 380], [4, "globals", 30]]) {
    await js("document.activeElement.blur()");
    await pane(n);
    const opened = await overlay();
    await shot(`phone-${name}`);
    await tap(x, 300);
    check(`On a phone, a tap outside of ${name} closes it, without moving to the editor.`,
      [opened, await overlay(), await js("editor.hasFocus()")], [[name], [], false]);
  }
  await pane(3);
  await click("#space-button");
  await js("closeMenu()");
  const during = await overlay();
  await click("#new-button");
  await click("#ask-no");
  check("The pane stays open while its menus and dialogs are used.", [during, await overlay()], [["files"], ["files"]]);
  await click('#file-list [data-open="main.py"]');
  check("Choosing a file closes the pane.", await overlay(), []);
  await send("Emulation.clearDeviceMetricsOverride");
  await sleep(50);

  // input() waits in the shell, after the prompt
  await reset();
  await setCode("name = input('Name? ')\nprint('Hi', name)\nprint('no newline', end='')");
  await pressRun();
  await waitFor("!stdin.hidden", "input()");
  check("input() shows its prompt and takes the focus.", await js("[tail.textContent, document.activeElement.id]"), ["Name? ", "stdin"]);
  await shot("input");
  await type("Ada");
  await press("Enter");
  await idle();
  check("input() gives the program what was typed, and shows it in another color.",
    [await output(), await js("[...document.querySelectorAll('#shell-out .typed')].map(e => e.textContent)"),
      await js("getComputedStyle($('#shell-out .typed')).color !== getComputedStyle(out).color")],
    [[">>> %Run main.py", "Name? Ada", "Hi Ada", "no newline"], ["Ada"], true]);

  // Stop, and running again while a program waits
  await reset();
  await setCode("n = 0\nwhile True:\n    n += 1\n    print(n)");
  await pressRun();
  await sleep(700);
  const lines = await js("out.childElementCount");
  await click("#run-button");
  await idle();
  check("Stop ends an endless loop, which prints only so many lines.", [lines <= 2001, (await output()).at(-1)], [true, "Stopped."]);
  await reset();
  await setCode("input('? ')");
  await pressRun();
  await waitFor("!stdin.hidden");

  // While a program runs, nothing else can start, and the code is read-only. This one is waiting for input().
  const ideButtons = () => js("[runButton, $('#test-button'), $('#debug-button')].map(b => b.textContent + (b.disabled ? ' (off)' : ''))");
  const running = ["Stop", "Test (off)", "Debug (off)"], resting = ["Run", "Test", "Debug"];
  await sleep(150);
  check("While a program runs, Test and Debug are disabled.", await ideButtons(), running);
  await js("$('#test-button').click(); $('#debug-button').click()");
  for (const [key, modifiers] of [["F5"], ["F6"], ["F7"], ["Enter", CTRL], ["Enter", CTRL + SHIFT], ["Enter", CTRL + ALT]]) await press(key, modifiers);
  await sleep(50);
  check("The keys for Run, Test, and Debug do nothing then.", [await output(), await js("[tail.textContent, session.isRunning(), session.isPaused()]")],
    [[">>> %Run main.py"], ["? ", true, false]]);
  const cannotEdit = async () => {
    const code = await js("editor.getValue()");
    await js("editor.focus(); editor.setCursor(0, 0)");
    await type("zzz");
    const said = [];
    for (const [key, modifiers] of [["Enter"], ["/", CTRL], ["z", CTRL]]) {
      await js("hideEditNote()");
      await press(key, modifiers);
      said.push(await js("editNote.textContent"));
    }
    return [await js("editor.getValue()") === code, ...new Set(said)];
  };
  const readOnly = [true, "Stop the program to edit."];
  check("The code can't be edited while a program runs, and a note says why.", await cannotEdit(), readOnly);
  await shot("read-only");
  if (SHOTS) { await js("document.documentElement.dataset.theme = 'dark'"); await sleep(100); await shot("read-only-dark"); await js("delete document.documentElement.dataset.theme"); }
  const noteFits = () => js(`(() => {
    const note = editNote.getBoundingClientRect(), pane = editor.getWrapperElement().getBoundingClientRect(), cursor = editor.cursorCoords(true, "window");
    return [note.height > 0, note.left >= pane.left && note.right <= pane.right && note.top >= pane.top && note.bottom <= pane.bottom,
      note.top >= cursor.bottom || note.bottom <= cursor.top];
  })()`);
  check("The note is in the pane, and doesn't cover the cursor's line.", await noteFits(), [true, true, true]);
  await js("shellInput.focus(); stdin.focus()");
  check("The note goes away when the focus leaves the code.", await js("editNote.offsetHeight"), 0);
  await js("editor.focus()");
  await press("Enter");
  await press("c", CTRL);
  await idle();
  check("Ctrl+C in the code stops the program, and then everything goes back.",
    [(await output()).at(-1), await ideButtons(), await js("[editor.getOption('readOnly'), editNote.textContent]")], ["Stopped.", resting, [false, ""]]);
  await setCode("def test_wait():\n    input('? ')");
  await press("F6");
  await waitFor("!stdin.hidden");
  await sleep(150);
  check("A test is the same.", [await ideButtons(), await cannotEdit()], [running, readOnly]);
  await js("editor.execCommand('selectAll')");
  await press("c", CTRL);
  await sleep(50);
  const goesOn = await js("session.isRunning()");
  await press("F5", SHIFT);
  await idle();
  check("Ctrl+C doesn't stop it when some code is selected, but Shift+F5 does.", [goesOn, (await output()).at(-1), await ideButtons()], [true, "Stopped.", resting]);
  // As if Skulpt never finishes loading
  await js("window.loadPython = Py.load; Py.load = () => new Promise(() => {})");
  await press("F5");
  await sleep(150);
  const loading = await ideButtons();
  await press("F5", SHIFT);
  await sleep(50);
  check("Stop works while Python is still loading.", [loading, (await output()).at(-1), await ideButtons(), await js("[session.isRunning(), editor.getOption('readOnly')]")],
    [running, "Stopped.", resting, [false, false]]);
  await js("session.stop(); Py.load = window.loadPython");
  await js("window.samePage = true");
  await press("F5", SHIFT);
  await sleep(200);
  check("Shift+F5 does nothing when no program is running, such as reloading the page.", await js("[window.samePage === true, session.isRunning()]"), [true, false]);
  await js("editor.focus()");
  await type("x");
  check("After a program stops, the code can be edited again.", await js("editor.getValue().includes('x')"), true);
  await js("shellInput.focus()");
  await type("input('? ')");
  await press("Enter");
  await waitFor("!stdin.hidden");
  await sleep(150);
  check("Code from the shell is the same.", [await ideButtons(), await js("editor.getOption('readOnly')")], [running, true]);
  await press("F5", SHIFT);
  await idle();
  await reset();

  // The debugger
  {
    await js("files['helper.py'] = 'SIZE = 3\\n\\ndef twice(n):\\n    total = n + n\\n    return total\\n'; drawFiles()");
    await setCode("import helper\n\ndef use(name):\n    size = helper.twice(len(name))\n    return size\n\nprint(use('Ada'))\nanswer = input('? ')\nprint(answer)");
    const labels = () => js("[runButton, $('#test-button'), $('#debug-button')].map(b => b.textContent)");
    const locals = () => js("$('#locals-pane').hidden").then(hidden => (hidden ? null : texts("#locals p, #locals li")));
    // Where it is paused: the file that is open, and the line that is highlighted
    const place = () => js("(() => { for (let i = 0; i < editor.lineCount(); i++) if (/current-line/.test(editor.lineInfo(i).bgClass)) return [space.active, i + 1]; return null; })()");
    const steps = async (n, how = () => press("F7")) => { for (let i = 0; i < n; i++) { await how(); await sleep(30); } };
    const startDebugging = async () => { await sleep(320); await press("F7"); await sleep(50); };   // buttons ignore a click just after a change
    await reset();
    const before = [await labels(), await locals()];
    await js("setHidden('right', true); editor.focus()");
    await press("F7");
    await sleep(50);
    const boxes = await js("[...document.querySelectorAll('.ide-buttons .btn')].map(b => { const { width, height } = b.getBoundingClientRect(), icon = b.querySelector('svg').getBoundingClientRect(); return [width, height, icon.width, icon.height].join(); })");
    check("The buttons are the same size, and so are their icons.", [new Set(boxes).size, boxes.length], [1, 3]);
    check("While debugging, Step is the filled button.", await js("[...document.querySelectorAll('.ide-buttons .filled')].map(b => b.id)"), ["debug-button"]);
    check("Debug pauses at the first line, and its button becomes Step.", [before, await labels(), await place(), await output()],
      [[["Run", "Test", "Debug"], null], ["Stop", "Test", "Step"], ["main.py", 1], [">>> %Debug main.py"]]);
    check("Locals appears under Globals, with the same height, even if Globals was hidden.",
      [await locals(), await js("(() => { const [a, b] = [...document.querySelectorAll('.names')].map(e => e.getBoundingClientRect()); return [Math.abs(a.height - b.height) < 9, a.bottom <= b.top, isHidden('right')]; })()")],
      [["Not in a function."], [true, true, false]]);
    await steps(1, () => click("#debug-button"));
    check("Step goes into an imported file, and opens it.", [await place(), await js("[$('#globals-title').textContent, editor.hasFocus()]")], [["helper.py", 1], ["Globals (helper.py)", true]]);
    await steps(3);
    check("It comes back to the first file.", [await place(), await js("$('#globals-title').textContent"), await names()],
      [["main.py", 7], "Globals", ["Functions", "use(name)", "Imported", "helper"]]);
    await steps(1, () => press("Enter", CTRL + ALT));
    const fresh = () => texts(".new");
    check("What a step created is highlighted, and fades.", [await fresh(), await js("getComputedStyle($('.new')).animationName")], [["name: str = 'Ada'"], "glow"]);
    check("Ctrl+Alt+Enter steps, too, and Locals has the parameter.", [await place(), await locals()], [["main.py", 4], ["name: str = 'Ada'"]]);
    await steps(1);
    await shot("debug");
    const typed = await js("editor.getValue()");
    await js("editor.focus()");
    await type("zzz");
    await press("Enter");
    check("The code can't be edited while debugging, and a note says why.",
      [await js("editor.getValue()") === typed, await js("editNote.textContent")], [true, "Stop the program to edit."]);

    // The shell, while paused
    const ask = async command => { await clear(); await js("shellInput.focus()"); await type(command); await press("Enter"); await sleep(60); return output(); };
    check("The shell has the paused function's variables, and stays ready.", [await ask("n + SIZE"), await js("shellInput.hasFocus()"), await place()], [[">>> n + SIZE", "6"], true, ["helper.py", 4]]);
    await ask("n = 10");
    check("The shell can change them, which is highlighted.", [await locals(), await fresh()], [["n: int = 10"], ["n: int = 10"]]);
    const oops = await ask("n / 0");
    check("An error in the shell doesn't end the program.", [oops.at(-1), await js("session.isPaused()"), await place()], ["ZeroDivisionError: division by zero", true, ["helper.py", 4]]);
    const refused = "Stop the program first, with %Stop or the Stop button.";
    check("The other commands are refused while debugging.", [(await ask("%Run main.py"))[1], (await ask("%Debug"))[1], await place()], [refused, refused, ["helper.py", 4]]);
    await clear();
    await steps(2);
    const returned = () => texts("#locals .returned li");
    check("Before a function returns, Locals shows the value.", [await place(), await returned()], [["helper.py", 5], ["20 int"]]);
    const calm = value => send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value }] });
    await calm("reduce");
    check("With less motion, the highlight stays instead of fading.", await js("(() => { const { animationName, backgroundColor } = getComputedStyle($('.new')); return [animationName, backgroundColor !== 'rgba(0, 0, 0, 0)']; })()"), ["none", true]);
    await shot("returned");
    if (SHOTS) { await js("document.documentElement.dataset.theme = 'dark'"); await sleep(100); await shot("returned-dark"); await js("delete document.documentElement.dataset.theme"); }
    await calm("");
    await steps(1);
    check("Back in the caller, only its new variable is highlighted.", [await place(), await returned(), await fresh()], [["main.py", 5], [], ["size: int = 20"]]);
    await steps(3);
    await waitFor("!stdin.hidden");
    await steps(2);
    check("Step waits for input().", [await output(), await place(), await js("document.activeElement.id")], [["20"], ["main.py", 8], "stdin"]);
    await type("ok");
    await press("Enter");
    await sleep(50);
    check("After input(), the next line is highlighted.", [await place(), await js("shellInput.hasFocus()")], [["main.py", 9], true]);
    await steps(1);
    await idle();
    check("At the end, the buttons and the editor go back.", [await labels(), await place(), await locals(), await js("[editor.getOption('readOnly'), editNote.textContent]"), (await output()).at(-1)],
      [["Run", "Test", "Debug"], null, null, [false, ""], "ok"]);
    await press("F7");
    await sleep(50);
    check("One step too many doesn't start over.", [await js("session.isRunning()"), (await output()).at(-1)], [false, "ok"]);

    // Highlighting what the shell changes, with no program running
    const freshAfter = async command => { await shell(command); return fresh(); };
    check("After debugging, what a shell command changes is highlighted.",
      [await freshAfter("answer = 5"), await freshAfter("answer = 5"), await freshAfter("size = answer")], [["answer: int = 5"], [], ["size: int = 5"]]);
    await sleep(320);
    await js("runFile()");
    await waitFor("!stdin.hidden");
    await type("ok");
    await press("Enter");
    await idle();
    check("After Run, what changed since input() is highlighted, and then what the shell changes.",
      [await fresh(), await freshAfter("answer = 5"), await freshAfter("print(answer)")], [["answer: str = 'ok'"], ["answer: int = 5"], []]);
    await reset();
    check("After Reset, too.", [await fresh(), await freshAfter("x = 1")], [[], ["x: int = 1"]]);

    // On a phone, stepping keeps the pane open, even when the file changes
    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 785, deviceScaleFactor: 1, mobile: true });
    await sleep(300);
    await press("F7");
    await sleep(50);
    const spot = () => js("[...document.querySelectorAll('.ide-buttons .btn')].map(e => Math.round(e.getBoundingClientRect().left))");
    const menuText = await js("(() => { $('#menu-button').click(); const text = menu.children[3].textContent; menu.children[3].click(); return text; })()");
    const spots = [await spot()];
    await steps(1, () => click("#debug-button"));
    await shot("debug-phone");
    check("On a phone, Globals and Locals stay open while stepping.",
      [menuText, await place(), await js("[document.body.classList.contains('show-globals'), $('.ide-top').offsetHeight < 60, document.documentElement.scrollWidth <= innerWidth]")],
      ["Globals and locals", ["helper.py", 1], [true, true, true]]);
    await sleep(320);
    await js("$('#menu-button').blur()");
    await click("#run-button");
    await idle();
    spots.push(await spot());
    check("The buttons don't move when their labels change.", spots[0], spots[1]);
    await js("showPane(null)");
    await send("Emulation.clearDeviceMetricsOverride");

    // The keys while paused in another file
    await startDebugging();
    await steps(1);
    await sleep(150);
    const paused = await ideButtons();
    await press("F5");
    await press("F6");
    await sleep(50);
    check("While debugging, Test is disabled, and F5 and F6 do nothing.", [paused, await place(), (await output()).length], [["Stop", "Test (off)", "Step"], ["helper.py", 1], 1]);
    await press("F5", SHIFT);
    await idle();
    check("Shift+F5 stops the debugger, too.", [(await output()).at(-1), await ideButtons()], ["Stopped.", resting]);
    await js("openFile('main.py')");

    // Doing other things while paused
    await startDebugging();
    await steps(1);
    await click('[data-open="main.py"]');
    const looking = [await place(), await js("editor.getOption('readOnly')")];
    await steps(1);
    check("Another file can be opened while paused, and Step returns to the current line.", [looking, await place()], [[null, true], ["helper.py", 3]]);
    await js("closeTab('helper.py')");
    await steps(1);
    check("Closing the tab of the current line does no harm.", await place(), ["main.py", 3]);
    await js("window.first = index.current; switchTo(addSpace(index.spaces, 'Other'))");
    await idle();
    check("Switching workspaces ends the program.", [await labels(), await locals(), await js("editor.getOption('readOnly')"), await js("files['helper.py'] === undefined")],
      [["Run", "Test", "Debug"], null, false, true]);
    await js("window.other = index.current; switchTo(first)");
    await js("index.spaces = index.spaces.filter(s => s.id !== other); localStorage.removeItem(keyOf(other)); save()");

    // Ending in other ways
    await sleep(320);
    await click("#debug-button");
    await sleep(50);
    await steps(1);
    const inHelper = await place();
    await ask("%Stop");
    await idle();
    check("%Stop ends it, and the editor returns to the file.", [inHelper, await output(), await js("[space.active, space.history.at(-1)]"), await labels()],
      [["helper.py", 1], [">>> %Stop", "Stopped."], ["main.py", "%Debug main.py"], ["Run", "Test", "Debug"]]);
    check("%Stop says when nothing is running.", [(await shell("%Stop"))[1], (await shell("%Stop now"))[1]], ["No program is running.", "%Stop doesn't take a file name."]);
    await ask("%debug helper");
    const other = await js("[session.isRunning(), space.active]");
    await sleep(320);
    await click("#run-button");
    await sleep(50);
    check("%Debug opens a file, and Stop ends it.", [other, await js("session.isRunning()")], [[true, "helper.py"], false]);
    await js("files['helper.py'] = 'def twice(n):\\n    return n / 0\\n'; syncDoc('helper.py'); openFile('main.py')");
    await startDebugging();
    await steps(6);
    await idle();
    check("After an error, its line is highlighted.", await js("[space.active, editor.lineInfo(1).bgClass, session.isRunning()]"), ["helper.py", "error-line", false]);
    await js("openFile('main.py')");
    await setCode("while True:\n    pass");
    await startDebugging();
    await js("shellInput.focus()"); await type("while True: pass"); await press("Enter"); await press("Enter"); await sleep(400);
    await click("#run-button");
    await idle();
    check("Stop ends a shell command, along with the program.", [(await output()).at(-1), await labels()], ["Stopped.", ["Run", "Test", "Debug"]]);
    await js("closeTab('helper.py'); delete files['helper.py']; delete docs['helper.py']; openFile('main.py')");
    await sleep(320);
  }

  // The Run button while tests run, which may each be too short to let the page respond
  await setCode("import time\n\ndef work():\n    end = time.time() + 0.04\n    while time.time() < end:\n        pass\n\n"
    + Array.from({ length: 40 }, (_, i) => `def test_${i}():\n    work()\n`).join("\n"));
  await sleep(320);
  await js("window.during = []; window.watch = new MutationObserver(() => during.push([runButton.textContent, out.childElementCount])); watch.observe(runButton, { childList: true })");
  await press("F6");
  await sleep(700);
  const midway = await js("[session.isRunning(), runButton.textContent, out.childElementCount > 3]");
  await click("#run-button");
  await idle();
  check("While tests run, Run becomes Stop, which works, and results appear as they finish.",
    [midway, await js("during.length && during[0][0]"), (await output()).at(-1), (await output()).length < 40], [[true, "Stop", true], "Stop", "Stopped.", true]);
  await js("watch.disconnect()");

  // Run clears Globals first
  await setCode("first = 1");
  await js("runFile()");
  await idle();
  const old = await names();
  await setCode("import time\nsecond = 1\nx = 5\nsecond = input()\nx = 6\ntime.sleep(0.6)\nx = 7");
  await sleep(320);
  await js("runFile()");
  await waitFor("!stdin.hidden");
  await sleep(150);
  const waiting = [await names(), await js("$('#globals').classList.contains('old')"), await js("$('#globals .new') === null")];
  await type("2");
  await press("Enter");
  await sleep(250);
  const sleeping = await names();
  await idle();
  const imported = ["Imported", "time"];
  check("Run clears Globals, and shows the new names, dimmed, while the program waits for input().", [old, waiting],
    [["Variables", "first: int = 1"], [["Variables", "second: int = 1", "x: int = 5", ...imported], true, true]]);
  check("Globals is updated during sleep(), and at the end.", [sleeping, await names(), await js("$('#globals').classList.contains('old')")],
    [["Variables", "second: str = '2'", "x: int = 6", ...imported], ["Variables", "second: str = '2'", "x: int = 7", ...imported], false]);

  // input() in a test
  await setCode("def test_ask():\n    print('Hello')\n    name = input('Name? ')\n    print('Hi', name)\n    assert name == 'Ada'\n\ndef test_quiet():\n    print('hidden')\n");
  await sleep(320);
  await press("F6");
  await waitFor("!stdin.hidden");
  check("A test can use input(), and what it printed is shown.", [await output(), await js("tail.textContent")], [[">>> %Test main.py", "Hello"], "Name? "]);
  await type("Ada");
  await press("Enter");
  await idle();
  check("The test gets what was typed, and the next one's output is still hidden.", await output(),
    [">>> %Test main.py", "Hello", "Name? Ada", "Hi Ada", "✓ test_ask", "✓ test_quiet", "2 passed"]);

  // The Run button while a program runs, with real clicks
  const button = () => js("(() => { const { left, width } = runButton.getBoundingClientRect(); return { label: runButton.textContent, left, width }; })()");
  await setCode("while True:\n    pass");
  await sleep(300);   // the button ignores clicks just after its label changes
  const ready = await button(), x = ready.left + ready.width / 2, y = await js("runButton.getBoundingClientRect().top + 10");
  const clickRun = async () => { await mouse("mousePressed", x, y, 1); await mouse("mouseReleased", x, y, 0); };
  await js("window.changing = new Promise(r => { new MutationObserver(r).observe(runButton, { childList: true }); }); 1");
  await clickRun();
  await js("changing.then(() => 1)");   // until the label changes
  await clickRun();
  await sleep(300);
  const stopping = await button();
  const still = await js("session.isRunning()");
  check("Run becomes Stop, in the same place, and a double click doesn't stop the program.",
    [ready.label, stopping, still], ["Run", { ...ready, label: "Stop" }, true]);
  await js("files['notes.txt'] = 'a'; openFile('notes.txt')");
  check("Stop works while another kind of file is open.", await js("[runButton.disabled, $('#test-button').disabled]"), [false, true]);
  await sleep(300);
  await clickRun();
  await idle();
  check("After Stop, the button is Run again, and the focus is in the shell.",
    [await js("[runButton.disabled, shellInput.hasFocus()]"), (await button()).label, (await output()).at(-1)], [[true, true], "Run", "Stopped."]);
  await js("closeTab('notes.txt'); delete files['notes.txt']; openFile('main.py')");
  await setCode("x = 1");
  await js("window.labels = []; new MutationObserver(() => labels.push(runButton.textContent)).observe(runButton, { childList: true })");
  await sleep(300);
  await js("runFile()");
  await idle();
  check("A quick program doesn't make the button flicker.", await js("labels"), []);

  await setCode("while True:\n    print('ab' * 5000, end='')");
  await pressRun();
  await sleep(500);
  const unfinished = await js("tail.dataset.text.length");
  await click("#run-button");
  await idle();
  check("A line that never ends doesn't fill the memory.", [unfinished, (await output()).at(-1)], [5001, "Stopped."]);

  // Errors
  const crash = await runCode("def f(n):\n    return 1 / n\n\nf(0)");
  check("An error shows a traceback.", crash, [">>> %Run main.py", "Traceback (most recent call last):", '  File "main.py", line 4',
    "    f(0)", '  File "main.py", line 2', "    return 1 / n", "ZeroDivisionError: division by zero"]);
  await shot("error");
  await js("document.querySelectorAll('#shell-out .link')[1].click()");
  check("Its links go to the line.", await js("[editor.getCursor().line, document.querySelectorAll('.error-line').length > 0]"), [1, true]);
  check("Output isn't treated as HTML.", (await runCode("print('<b>&amp;</b>')"))[1], "<b>&amp;</b>");
  // Outside of a method, self is the browser's window
  check("super() outside of a method is an error.", (await runCode("def f():\n    super()\n\ntry:\n    f()\nexcept RuntimeError as error:\n    print(error)"))[1],
    "super(): no arguments");

  // Reset, after a program ends and while one is running
  await setCode("x = 5\nwhile True:\n    pass");
  await press("Enter", CTRL);
  await sleep(200);
  const wasRunning = await js("session.isRunning()");
  await reset();
  check("Reset stops the program, and clears the shell and the globals.",
    [wasRunning, await js("[session.isRunning(), out.childElementCount, $('#globals').textContent, $('#run-button').textContent]"), await names()],
    [true, [false, 0, "Run your program to see the names it creates.", "Run"], []]);
  await shell("x");
  check("The shell works after Reset, without the old variables.", (await output()).includes("NameError: name 'x' is not defined"), true);
  await shell("y = 1");
  check("New names appear after Reset.", await names(), ["Variables", "y: int = 1"]);
  // Commands such as %Run
  await js("files['hello.py'] = 'print(1)\\n\\ndef test_one():\\n    pass'; files['notes.txt'] = ''; drawFiles()");
  const place = () => js("[space.active, shellInput.hasFocus()]");
  check("%Run opens a file and runs it, and the focus stays in the shell.",
    [await shell("%Run hello.py"), await place()], [[">>> %Run hello.py", "1"], ["hello.py", true]]);
  await js("openFile('main.py')");
  check("The commands don't need .py or capital letters, or a name for the current file.",
    [await shell("%test hello"), await place(), await shell("%RUN")],
    [[">>> %Test hello.py", "1", "✓ test_one", "1 passed"], ["hello.py", true], [">>> %Run hello.py", "1"]]);
  const mistakes = [];
  for (const command of ["%Run helo.py", "%Test notes.txt", "%Test hello.py 2", "%Run hello.py '2", "%Walk", "%"]) mistakes.push((await shell(command)).slice(1));
  check("The commands explain mistakes.", mistakes, [["There is no file named helo.py in this workspace."], ["notes.txt isn't a Python file."],
    ["%Test takes only one file name (Ex: %Test hello.py)."], ["There is a quote with no closing quote."], ["There is no %Walk command. Use %Run, %Test, %Debug, or %Stop."], ["There is no % command. Use %Run, %Test, %Debug, or %Stop."]]);
  await shell("kept = 1");
  await shell("%Run helo.py");
  check("A mistake keeps the variables, and can be corrected.", [(await names()).includes("kept: int = 1"), await js("space.history.at(-1)")], [true, "%Run helo.py"]);
  await js("[...space.tabs].forEach(closeTab)");
  check("With no file open, a command asks for a name.", (await shell("%Run"))[1], "No file is open. Add the name of a file (Ex: %Run hello.py).");
  await js("openFile('hello.py')");
  await click("#run-button");
  await sleep(30);
  await idle();
  await click("#run-button");
  await sleep(30);
  await idle();
  await clear();
  await js("shellInput.focus()");
  await press("ArrowUp");
  const last = await js("shellInput.getValue()");
  await press("Enter");
  await sleep(30);
  await idle();
  check("After clicking Run, Up and Enter run the program again.",
    [last, await output(), await js("space.history.slice(-2)")], ["%Run hello.py", [">>> %Run hello.py", "1"], ["%Run", "%Run hello.py"]]);
  await js("files['args.py'] = 'import sys\\nprint(sys.argv)'; openFile('args.py')");
  const typedArgs = `%Run args 2  "Ada Lovelace" 'say "hi"' x="1 2" ""`, shownArgs = `%Run args.py 2 "Ada Lovelace" 'say "hi"' x="1 2" ""`;
  const withArgs = await shell(typedArgs);
  await clear();
  await js("shellInput.focus()");
  await press("ArrowUp");
  await press("Enter");
  await sleep(30);
  await idle();
  const argv = `['args.py', '2', 'Ada Lovelace', 'say "hi"', 'x=1 2', '']`;
  check("%Run gives a program its arguments, and Up and Enter use them again.", [withArgs, await output()], [[`>>> ${shownArgs}`, argv], [`>>> ${shownArgs}`, argv]]);
  await click("#run-button");
  await sleep(30);
  await idle();
  check("The Run button gives a program no arguments.", await output(), [">>> %Run args.py", "['args.py']"]);
  await clear();
  await js("shellInput.focus()");
  await type("%Debug args.py 5");
  await press("Enter");
  await waitFor("session.isPaused()");
  for (let i = 0; i < 9 && await js("session.isPaused()"); i++) {
    await press("F7");
    await sleep(60);
  }
  await idle();
  check("%Debug takes arguments, too.", await output(), [">>> %Debug args.py 5", "['args.py', '5']"]);
  await js("closeTab('args.py'); delete files['args.py']");
  await js("closeTab('hello.py'); delete files['hello.py']; delete files['notes.txt']; openFile('main.py')");

  check("Reset keeps the files and the shell's history.", await js("[files[space.active].startsWith('x = 5'), space.history.length > 3]"), [true, true]);

  // Tests
  await reset();
  await setCode("def double(n):\n    print('n is', n)\n    return n * 2\n\ndef test_good():\n    assert double(2) == 4\n\ndef test_bad():\n    assert double(3) == 7\n");
  await press("F6");
  await sleep(30);
  await idle();
  const withF6 = await output();
  await press("Enter", CTRL + SHIFT);
  await sleep(30);
  await idle();
  check("F6 runs the tests, and so does Ctrl+Shift+Enter.", await output(), withF6);
  check("Test shows which tests pass, and why the others fail.", withF6, [">>> %Test main.py", "✓ test_good", "✗ test_bad",
    '  File "main.py", line 9', "    assert double(3) == 7", "    assert 6 == 7", "Output of the test:", "    n is 3", "1 failed, 1 passed"]);
  check("Only its name, the reason, and the total are red.", await js("[...out.children].filter(e => e.matches('.error, .failed')).map(e => e.textContent)"), ["✗ test_bad", "    assert 6 == 7", "1 failed, 1 passed"]);
  check("The line of the first failure is marked.", await js("editor.lineInfo(8).bgClass"), "error-line");
  await shot("tests");
  await setCode("def test_a():\n    assert 1 == 1");
  await click("#test-button");
  await sleep(30);
  await idle();
  check("The totals say when every test passes.", await output(), [">>> %Test main.py", "✓ test_a", "1 passed"]);
  check("Only the total is bold.", await js("[...out.children].slice(-2).map(e => getComputedStyle(e).fontWeight)"), ["400", "600"]);
  await setCode("def add(a, b):\n    return a + b\n\ndef test_add():\n    assert add(1, 2) == 4\n\ntest_add()");
  await click("#test-button");
  await sleep(30);
  await idle();
  const broken = await output();
  check("An error while loading the file is a failure, with the values.",
    [broken[1], broken.includes("    assert 3 == 4"), broken.at(-1)], ["✗ main.py", true, "1 error, so no tests ran"]);
  await shot("tests-loading");
  await setCode("x = 1");
  await click("#test-button");
  await sleep(30);
  await idle();
  check("A file without tests says how to name one.", (await output())[1].startsWith("This file has no tests."), true);

  // Tests in another file
  const test = async () => {
    await press("F6");
    await sleep(30);
    await idle();
    return output();
  };
  await setCode("def double(n):\n    return n * 3");
  await js("files['main_test.py'] = 'from main import double\\n\\ndef test_two():\\n    assert double(2) == 4\\n'");
  const other = [">>> %Test main.py", "Using main_test.py", "✗ test_two", '  File "main_test.py", line 4', "    assert double(2) == 4", "    assert 6 == 4", "1 failed"];
  check("Test finds the tests in another file, and stays in this one.", [await test(), await js("space.active")], [other, "main.py"]);
  await setCode("def double(n):\n    return n * 2");
  await js("files['test_main.py'] = files['main_test.py'].replace('two', 'first')");
  check("A name that starts with test_ comes first.", (await test()).slice(1), ["Using test_main.py", "✓ test_first", "1 passed"]);
  await js("files['test_main.py'] = files['main_test.py'] = ''; files['test_main.txt'] = '\\n'");
  check("An empty file of tests is passed over for one with examples, which can be empty too.", (await test())[2].startsWith("That file has no examples."), true);
  await js("delete files['test_main.py']; delete files['main_test.py']");

  // Examples
  await setCode("miles = float(input('Miles: '))\nprint('Hours:', miles / 60)");
  await js("files['test_main.txt'] = '# Short\\nMiles: [[120]]\\nHours: 2.0\\n\\n# Long\\nMiles: [[600]]\\nHours: 10\\n\\n# More\\nMiles: [[]]\\n'");
  check("Test runs a program with its examples, and shows the first line that is different.", (await test()).slice(0, 9), [">>> %Test main.py", "Using test_main.txt", "✓ Short",
    "✗ Long", '  File "test_main.txt", line 7', "    Expected: Hours: 10", "    Obtained: Hours: 10.0", "✗ More", '  File "main.py", line 1']);
  check("The totals count the examples, and nothing waits for input.", [(await output()).at(-1), await js("stdin.hidden")], ["2 failed, 1 passed", true]);
  const red = () => js("[...out.children].filter(e => e.matches('.error, .failed')).map(e => e.textContent)");
  check("Only the names, the reasons, and the total are red.", await red(),
    ["✗ Long", "✗ More", "  ValueError: could not convert string to float: ''", "2 failed, 1 passed"]);
  check("The labels don't look like the output, which lines up, and the lines are as tall as the others.", await js("(() => { const labels = [...document.querySelectorAll('#shell-out .label')]; return [labels.length, labels[0].offsetWidth === labels[1].offsetWidth && labels[0].parentElement.offsetHeight === labels[0].parentElement.previousSibling.offsetHeight, getComputedStyle(labels[0]).color !== getComputedStyle(labels[0].parentElement).color]; })()"), [2, true, true]);
  await shot("examples");
  await setCode("miles = float(input('Miles:'))\nprint('Hours:', miles / 60)");
  check("A reason is shown if the two lines look alike.", (await test()).slice(2, 7), ["✗ Short", '  File "test_main.txt", line 2', "    Expected: Miles: 120", "    Obtained: Miles:120",
    "    Only the spaces are different."]);
  await js("$('#shell-out .link').click()");
  check("The link goes to the line in the file of examples.", await js("[space.active, editor.getCursor().line]"), ["test_main.txt", 1]);
  check("A file of examples has colors for the titles and for what is typed.", await js("[...document.querySelectorAll('.code-pane .cm-title, .code-pane .cm-typed, .code-pane .cm-mark')].map(e => e.textContent)"),
    ["# Short", "[[", "120", "]]", "# Long", "[[", "600", "]]", "# More", "[[]]"]);
  await shot("examples-file");
  const fromExamples = await test();
  check("Test also works from the file of examples, which stays open.", [fromExamples.slice(0, 3), fromExamples.at(-1), await js("[space.active, $('#test-button').disabled, runButton.disabled]")],
    [[">>> %Test test_main.txt", "Using main.py", "✗ Short"], "3 failed", ["test_main.txt", false, true]]);
  const others = "['main_test.txt', 'test_other.txt', 'main.txt', 'test_.txt', 'constructor']";
  check("Only a file named for a program can be tested that way.", await js(`${others}.map(programFor)`), ["main.py", null, null, null, null]);
  await js("files['data.txt'] = files['test_main.txt']; openFile('data.txt')");
  check("Other text files have no colors, whatever is in them.", await js("document.querySelectorAll('.code-pane [class^=cm-]').length"), 0);
  await js("closeTab('data.txt'); closeTab('test_main.txt'); delete files['data.txt']; openFile('main.py')");
  await setCode("def test_a():\n    pass");
  check("If the file has tests, those run instead.", await test(), [">>> %Test main.py", "✓ test_a", "1 passed"]);
  await js("delete files['test_main.txt']; drawFiles()");

  // Opening a topic in Help
  await click("#help-button");
  const helpTop = () => js("Math.round(dialog.getBoundingClientRect().top)");
  const atFirst = [await helpTop(), await js("dialog.offsetHeight")];
  await js("document.querySelectorAll('.topics details').forEach(d => { d.open = true; })");
  check("Opening topics makes Help taller, but doesn't move it, and it still fits.",
    [await helpTop(), await js(`dialog.offsetHeight > ${atFirst[1]}`), await js("dialog.getBoundingClientRect().bottom < innerHeight")], [atFirst[0], true, true]);
  await shot("help-topics");
  await js("new Promise(done => { dialog.addEventListener('close', done, { once: true }); dialog.close(); }).then(() => 0)");   // or the next dialog gets the event

  // Files
  await click("#new-button");
  await type("helper");
  await press("Enter");
  await waitFor("space.active === 'helper.py'");
  await type("SIZE = 3");
  check("New makes a file, adds .py, and opens it.", await js("[space.tabs, files['helper.py'], editor.hasFocus()]"), [["main.py", "helper.py"], "", true]);
  await click("#new-button");
  await type("a_name");
  const [boxLeft, boxY, edge] = await js("(() => { const r = $('#ask-name').getBoundingClientRect(); return [r.left + 30, r.top + r.height / 2, dialog.getBoundingClientRect().left]; })()");
  const stillOpen = async (from, to) => {
    await mouse("mousePressed", from, boxY, 1);
    await mouse("mouseMoved", to, boxY, 1);
    await mouse("mouseReleased", to, boxY, 0);
    return js("dialog.open");
  };
  check("Selecting text past the edge of a dialog doesn't close it, but a click outside does.",
    [await stillOpen(boxLeft, edge - 40), await stillOpen(edge - 40, edge - 40)], [true, false]);
  check("Bad names are refused.", await js(`["", "a/b", "main", "MAIN.py", "é", ".py", "ok"].map(n => checkName(n).error !== undefined)`),
    [true, true, true, true, true, true, false]);
  await click('#tabs [data-open="main.py"]');
  check("One file can import another, even one with unsaved changes, and write files.",
    await runCode("import helper\nprint(helper.SIZE)\nwith open('out.txt', 'w') as f:\n    f.write('one\\n')"), [">>> %Run main.py", "3"]);
  await click('[data-open="out.txt"]');
  const first = await js("editor.getValue()");
  await click('#tabs [data-open="main.py"]');
  await js("editor.setValue(editor.getValue().replace('one', 'two'))");
  await pressRun();
  await idle();
  await click('#tabs [data-open="out.txt"]');
  check("A file that a program wrote is listed, and stays current in its tab.", [first, await js("editor.getValue()"), await js("$('#run-button').disabled")],
    ["one\n", "two\n", true]);

  await click('[data-more="helper.py"]');
  await click('#menu button:nth-child(2)');
  await type("tools");
  await press("Enter");
  await waitFor("'tools.py' in files");
  check("Rename keeps the text and the tab.", await js("[Object.keys(files).sort(), space.tabs, files['tools.py']]"),
    [["main.py", "out.txt", "tools.py"], ["main.py", "tools.py", "out.txt"], "SIZE = 3"]);
  await click('[data-more="out.txt"]');
  await click('#menu button:last-child');
  await click("#ask-no");
  await sleep(50);
  const kept = await js("'out.txt' in files");
  await click('[data-more="out.txt"]');
  await click('#menu button:last-child');
  await click("#ask-yes");
  await waitFor("!('out.txt' in files)");
  check("Delete asks first, and closes the tab.", [kept, await js("[space.tabs, space.active]")], [true, [["main.py", "tools.py"], "tools.py"]]);

  // Dragging a tab with the mouse
  const drag = async (from, to) => {
    const spot = name => js(`(() => { const r = $('#tabs [data-tab="${name}"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    const [x1, y] = await spot(from), [x2] = await spot(to);
    await mouse("mousePressed", x1, y, 1);
    for (let i = 1; i <= 8; i++) await mouse("mouseMoved", x1 + (x2 - x1) * i / 8 + Math.sign(x2 - x1) * i, y, 1);
    await mouse("mouseReleased", x2 + Math.sign(x2 - x1) * 8, y, 0);
  };
  await js("files['c.py'] = ''; files['a_long_name.py'] = ''; openFile('c.py'); openFile('a_long_name.py')");
  const order = () => js("[space.tabs, [...tabRow.children].map(t => t.dataset.tab), space.active]");
  await drag("main.py", "c.py");
  const right = ["tools.py", "c.py", "main.py", "a_long_name.py"];
  check("Dragging a tab moves it to the right.", await order(), [right, right, "a_long_name.py"]);
  await drag("a_long_name.py", "tools.py");
  const left = ["a_long_name.py", "tools.py", "c.py", "main.py"];
  check("Dragging a tab moves it to the left.", await order(), [left, left, "a_long_name.py"]);
  await js("$('#tabs [data-open=\"main.py\"]').focus()");
  await press("ArrowLeft", SHIFT);
  check("Shift and an arrow key move a tab, too.", (await order())[0], ["a_long_name.py", "tools.py", "main.py", "c.py"]);
  const [cx, cy] = await js(`(() => { const r = $('#tabs [data-open="c.py"]').getBoundingClientRect(); return [r.left + 20, r.top + 10]; })()`);
  await mouse("mousePressed", cx, cy, 1);
  await mouse("mouseReleased", cx + 2, cy, 0);
  check("A click on a tab still opens it.", (await order())[2], "c.py");
  const visited = [];
  for (const key of ["PageDown", "PageUp", "PageUp"]) {   // from the last tab, so the first two go around the ends
    await press(key, ALT);
    visited.push(await js("[space.active, editor.hasFocus()]"));
  }
  check("Alt+PageDown and Alt+PageUp switch tabs, and go around at the ends.", visited, [["a_long_name.py", true], ["c.py", true], ["main.py", true]]);
  await js("shellInput.focus()");
  await press("PageDown", ALT);
  check("They work from the shell, too, and don't move the tabs.", await order(), [["a_long_name.py", "tools.py", "main.py", "c.py"], ["a_long_name.py", "tools.py", "main.py", "c.py"], "c.py"]);

  // Moving the cursor between the editor and the shell, which also shows the one that is hidden
  {
    const places = [], focused = () => js("[editor.hasFocus(), shellInput.hasFocus(), isHidden('editor'), isHidden('bottom')]");
    await js("setHidden('bottom', true)");
    await press("s", ALT);
    places.push(await focused());
    await js("setHidden('editor', true)");
    await press("e", ALT);
    places.push(await focused());
    check("Alt+S moves the cursor to the shell, and Alt+E to the editor.", places, [[false, true, false, false], [true, false, false, false]]);
    const typed = await js(`['ß', 'Dead'].map((key, i) => {
      const e = new KeyboardEvent("keydown", { key, code: ["KeyS", "KeyE"][i], altKey: true, bubbles: true, cancelable: true });
      document.activeElement.dispatchEvent(e);
      return [e.defaultPrevented, shellInput.hasFocus(), editor.hasFocus()];
    })`);
    check("They work on a Mac, where Option changes the letter.", typed, [[true, true, false], [true, false, true]]);
    const before = await js("files[space.active]");
    await setCode("name = input('Name? ')");
    await press("Enter", CTRL);
    await waitFor("!stdin.hidden");
    await press("e", ALT);
    const away = await js("editor.hasFocus()");
    await press("s", ALT);
    check("Alt+S moves the cursor to the program's input, if it's waiting for some.", [away, await js("document.activeElement === stdin")], [true, true]);
    await js("session.stop()");
    await idle();
    await setCode(before);
  }
  await js("for (const name of ['c.py', 'a_long_name.py']) { closeTab(name); delete files[name]; } moveTab('main.py', 0)");

  // Saving, and closing a tab with unsaved changes
  {
    const marks = () => js("[...tabRow.querySelectorAll('.tab-name')].map(t => t.firstChild.data + (t.children.length ? '*' : ''))");
    const text = name => js(`[files["${name}"], textOf("${name}")]`);
    await js("for (const name of ['s.py', 't.py']) { files[name] = 'a = 1'; openFile(name); editor.setValue('a = 2'); } saveFiles(['main.py', 'tools.py'])");
    const both = await marks();
    await js("editor.undo()");
    const undone = await marks();
    await js("editor.redo()");
    await press("s", CTRL);
    check("Ctrl+S saves only the current file, and undoing every change removes the mark.", [both, undone, await marks(), await text("s.py"), await text("t.py")],
      [["main.py", "tools.py", "s.py*", "t.py*"], ["main.py", "tools.py", "s.py*", "t.py"], ["main.py", "tools.py", "s.py*", "t.py"], ["a = 1", "a = 2"], ["a = 2", "a = 2"]]);
    await open();
    await click('#tabs [data-open="s.py"]');
    check("After reloading, unsaved text is there, and still marked.", [await marks(), await js("editor.getValue()")], [["main.py", "tools.py", "s.py*", "t.py"], "a = 2"]);
    await shot("unsaved");
    const close = async answer => {
      await click('#tabs [data-close="s.py"]');
      await waitFor("dialog.open");
      const choices = await js("[...dialog.querySelectorAll('.row button')].map(b => b.textContent)");
      if (answer === "Save") await shot("save-changes");
      await js(`[...dialog.querySelectorAll(".row button")].find(b => b.textContent === ${JSON.stringify(answer)}).click()`);
      await sleep(50);
      return choices;
    };
    const choices = await close("Cancel");
    check("Closing a tab asks about unsaved changes, and Cancel keeps the tab.", [choices, await js("space.active"), await text("s.py")], [["Save", "Don't save", "Cancel"], "s.py", ["a = 1", "a = 2"]]);
    await close("Don't save");
    await click('#file-list [data-open="s.py"]');
    check("Don't save goes back to the saved file.", [await js("editor.getValue()"), await text("s.py"), await marks()], ["a = 1", ["a = 1", "a = 1"], ["main.py", "tools.py", "t.py", "s.py"]]);
    await js("editor.setValue('a = 3')");
    await close("Save");
    check("Save saves the file and closes the tab.", [await text("s.py"), await marks()], [["a = 3", "a = 3"], ["main.py", "tools.py", "t.py"]]);
    await js("openFile('t.py'); editor.setValue('a = 4'); menu.hidden || closeMenu()");
    await click('[data-more="t.py"]');
    await click("#menu button");
    check("The file's menu saves, too.", await text("t.py"), ["a = 4", "a = 4"]);

    // Code in the shell uses what was saved, and a file that it writes replaces the unsaved text
    await js("editor.setValue('a = 5')");
    await shell("import t");
    const imported = (await shell("t.a")).at(-1);
    await shell("with open('t.py', 'w') as f: f.write('a = 6')");
    await shell("");
    const written = [await text("t.py"), (await marks()).at(-1)];
    await js("editor.undo(); editor.undo()");   // the text written, and the emptying of the file before it
    check("The shell uses saved files, and Undo brings back unsaved text that it replaced.", [imported, written, await js("editor.getValue()")], ["4", [["a = 6", "a = 6"], "t.py"], "a = 5"]);

    // Text from Windows, in files that no one has changed, isn't an unsaved change
    await js("files['t.py'] = 'a = 1\\r\\nb = 2'; delete space.drafts['t.py']; syncDoc('t.py')");
    check("A file with other line endings isn't marked until it's changed.", await js("isUnsaved('t.py')"), false);

    // Full storage: the text stays marked, and the browser asks before closing
    const full = await js(`(() => {
      const own = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); };
      editor.setValue("a = 7");
      const ok = saveFiles(["t.py"]), leave = new Event("beforeunload", { cancelable: true });
      dispatchEvent(leave);
      const during = [ok, isUnsaved("t.py"), !$("#save-problem").hidden, leave.defaultPrevented];
      Storage.prototype.setItem = own;
      return [during, saveFiles(["t.py"]), isUnsaved("t.py"), $("#save-problem").hidden, read(spaceKey()).files["t.py"]];
    })()`);
    check("If storage is full, the file stays marked, a message says why, and the browser asks before closing.", full, [[false, true, true, true], true, false, true, "a = 7"]);

    // Saving fails, and then the student closes the tab without saving
    await js(`openFile("t.py"); window.realSet = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error("full"); };
      editor.setValue("a = 8"); saveFiles(["t.py"]); Storage.prototype.setItem = realSet; askToClose("t.py"); 0`);
    await waitFor("dialog.open");
    await js("dialog.querySelector('[value=other]').click()");
    await waitFor("!dialog.open && !space.tabs.includes('t.py')");
    check("After saving fails, Don't save still goes back to the last saved text.", await js("save(); [files['t.py'], read(spaceKey()).files['t.py'], isUnsaved('t.py')]"), ["a = 7", "a = 7", false]);
    await js("openFile('t.py'); 0");

    // What version 2.1 saved has no drafts
    await js(`(() => {
      const old = read(spaceKey());
      delete old.drafts;
      pending = false;
      clearTimeout(saveTimer);
      localStorage.setItem(spaceKey(), JSON.stringify(old));
    })()`);
    await open();
    check("Files saved by version 2.1 still open.", [await text("t.py"), await js("JSON.stringify(space.drafts)")], [["a = 7", "a = 7"], "{}"]);
    await js("for (const name of ['s.py', 't.py']) { if (space.tabs.includes(name)) closeTab(name); delete files[name]; } drawFiles()");
  }

  // Undo belongs to each file
  await click('#tabs [data-open="main.py"]');
  await setCode("a = 1\nb = 2");
  await js("editor.execCommand('selectAll'); editor.focus()");
  await press("/", CTRL);
  const commented = await js("editor.getValue()");
  await click('#tabs [data-open="tools.py"]');
  await js("editor.replaceRange('# new\\n', { line: 0, ch: 0 })");
  await click('#tabs [data-open="main.py"]');
  await js("editor.undo()");
  check("Ctrl+/ comments lines, and undo stays within a file.", [commented, await js("[editor.getValue(), textOf('tools.py')]")],
    ["# a = 1\n# b = 2", ["a = 1\nb = 2", "# new\nSIZE = 3"]]);

  // Reopening
  await setCode(Array.from({ length: 200 }, (_, i) => `x${i} = ${i}`).join("\n"));
  await js("editor.setCursor(150, 2); editor.scrollIntoView({ line: 150, ch: 0 }, 50)");
  await js("$('#left-splitter').focus()");
  await js("$('#left-splitter').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))");
  const look = `(() => { const { line, ch } = editor.getCursor(); return { files, drafts: space.drafts, tabs: space.tabs, active: space.active, history: space.history,
    line, ch, top: Math.round(editor.getScrollInfo().top), width: $('.files-pane').offsetWidth }; })()`;
  const before = await js(look);
  await open();
  const after = await js(look);
  check("Reopening the page restores the files, tabs, cursor, scrolling, history, and panes.", after, before);
  check("Reopening restored something worth restoring.", [before.top > 500, before.history.length > 1, before.width], [true, true, defaults[0] + 20]);

  // Another tab saves the same workspace
  check("Changes saved in another tab appear.", await js(`(() => {
    const theirs = JSON.parse(localStorage.getItem(spaceKey()));
    theirs.files["main.py"] = "print('theirs')";
    theirs.drafts = {};
    theirs.files["extra.py"] = "";
    delete theirs.files["tools.py"];
    const newValue = JSON.stringify(theirs);
    localStorage.setItem(spaceKey(), newValue);
    dispatchEvent(new StorageEvent("storage", { key: spaceKey(), newValue }));
    return [editor.getValue(), Object.keys(files).sort(), space.tabs, pending];
  })()`), ["print('theirs')", ["extra.py", "main.py"], ["main.py"], false]);

  // Too much to save
  check("Files that are too big to save show a warning.", await js(`(() => {
    files["big.txt"] = "x".repeat(MAX_SAVED);
    pending = true;
    save();
    const warned = [$("#save-problem").textContent.startsWith("Not saved"), "big.txt" in read(spaceKey()).files];
    const leave = new Event("beforeunload", { cancelable: true });
    dispatchEvent(leave);
    return [...warned, leave.defaultPrevented];
  })()`), [true, false, true]);
  const spaces = await js("index.spaces.length");
  await js("void switchTo(addSpace(index.spaces, 'Other'))");
  await waitFor("dialog.open");
  await click("#ask-no");
  await sleep(50);
  check("Switching workspaces asks before losing changes that couldn't be saved.",
    await js("[spaceName(), 'big.txt' in files]"), ["My files", true]);
  await js("delete files['big.txt']; index.spaces.pop(); save()");
  check("They're saved once there's room.", await js("[$('#save-problem').hidden, index.spaces.length]"), [true, spaces]);

  await click('#tabs [data-close="main.py"]');
  check("Closing the last tab leaves an empty editor.", await js("[space.active, $('#no-file').hidden, $('#run-button').disabled, 'main.py' in files]"), [null, false, true, true]);

  // Opening files from the computer
  const put = (name, data) => { writeFileSync(join(scratch, name), data); return join(scratch, name); };
  await js("files['main.py'] = ''; syncDoc('main.py')");   // even an empty file isn't replaced without asking
  const paths = [put("main.py", "print(open('my_data.csv').read())"), put("my data.csv", "\uFEFFa,b\r\n1,é\r\n"), put("photo.png", Buffer.from([137, 80, 78, 71, 0, 255]))];
  const { result: { root } } = await send("DOM.getDocument");
  const { result: { nodeId } } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: "#open-input" });
  await send("DOM.setFileInputFiles", { nodeId, files: paths });
  await waitFor("dialog.open");
  const refusal = await js("dialog.textContent.includes('photo.png')");
  await click("#ask-yes");
  await waitFor("dialog.open && dialog.textContent.includes('Replace')");
  const untouched = await js("files['main.py']");
  await click("#ask-yes");
  await waitFor("!dialog.open && 'my_data.csv' in files");
  check("Open refuses files that aren't text, asks before replacing a file, and fixes names.",
    [refusal, untouched, await js("[files['main.py'], files['my_data.csv'], space.active, 'photo.png' in files]")],
    [true, "", ["print(open('my_data.csv').read())", "a,b\n1,é\n", "main.py", false]]);
  await js("openFromComputer([new File(['one'], 'a b.txt'), new File(['two'], 'a_b.txt')])");
  check("Two files whose names become the same are both kept.", await js("[files['a_b.txt'], files['a_b_2.txt']]"), ["one", "two"]);
  await js("for (const name of ['a_b.txt', 'a_b_2.txt']) { closeTab(name); delete files[name]; }");
  await js(`(() => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File(["dropped = 1\\n"], "dropped.py"));
    $("#code .CodeMirror-scroll").dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true, cancelable: true }));
  })()`);
  await waitFor("space.active === 'dropped.py'");
  check("Files can be dropped on the page, even on the editor.", await js("[files['dropped.py'], files['main.py']]"), ["dropped = 1\n", "print(open('my_data.csv').read())"]);

  // Downloads, checked with Python's own zipfile
  await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: scratch });
  const arrive = async name => { for (let i = 0; i < 100 && !existsSync(join(scratch, name)); i++) await sleep(50); await sleep(100); };
  await click('[data-more="dropped.py"]');
  await click('#menu button:nth-child(3)');
  await arrive("dropped.py");
  check("Download saves one file.", readFileSync(join(scratch, "dropped.py"), "utf-8"), "dropped = 1\n");

  // Workspaces
  const menuItem = async label => {
    await click("#space-button");
    await js(`[...menu.querySelectorAll("button")].find(b => b.textContent.startsWith(${JSON.stringify(label)})).click()`);
  };
  await js("index.spaces[0].name = 'Week 1/2: é'");
  await menuItem("Download workspace");
  await arrive("Week 1-2- é.zip");
  const unzip = "import json, sys, zipfile\nz = zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({n: z.read(n).decode() for n in z.namelist()}))";
  const zipped = JSON.parse(execFileSync("python3", ["-I", "-c", unzip, join(scratch, "Week 1-2- é.zip")], { encoding: "utf-8" }));
  check("Download workspace makes a zip with every file, which Python can read.", zipped, await js("files"));
  const firstFiles = await js("({ ...files })");
  await runCode("secret = 1");
  await menuItem("New workspace");
  await type("Quiz 3");
  await press("Enter");
  await waitFor("spaceName() === 'Quiz 3' && $('#space-name').textContent === 'Quiz 3'");
  check("A new workspace starts empty.", await js("[files, space.history, out.childElementCount, space.active, $('#no-file').hidden, $('#globals').textContent]"),
    [{}, [], 0, null, false, "Run your program to see the names it creates."]);
  await click("#new-button");
  await type("main");
  await press("Enter");
  await waitFor("space.active === 'main.py'");
  check("It doesn't share variables with the last one.", (await shell("secret")).includes("NameError: name 'secret' is not defined"));
  await setCode("quiz = 3");
  await menuItem("New workspace");
  check("Workspace names must be different.", await js(`["quiz 3", " ", "Quiz 4"].map(n => checkSpace(n).error !== undefined)`), [true, true, false]);
  await js("dialog.close()");

  await setCode("while True:\n    pass");
  await pressRun();
  await menuItem("Week 1");
  await waitFor("spaceName().startsWith('Week 1')");
  check("Switching stops the program, and brings back the other files.", await js("[session.isRunning(), files]"), [false, { ...firstFiles, "dropped.py": "secret = 1" }]);
  await menuItem("Quiz 3");
  await waitFor("spaceName() === 'Quiz 3'");
  await menuItem("Rename");
  await type("Quiz 03");
  await press("Enter");
  await waitFor("spaceName() === 'Quiz 03'");
  await open();
  check("Reopening the page returns to the same workspace.", await js("[spaceName(), document.title, editor.getValue()]"), ["Quiz 03", "Quiz 03 - PyTrail IDE", "while True:\n    pass"]);

  // Typing without a pause
  const typing = await js(`(async () => {
    const text = editor.getValue(), saved = () => read(spaceKey()).drafts["main.py"], start = Date.now(), times = [];
    for (let i = 0, last = saved(); Date.now() - start < MAX_WAIT_MS + 1000; i++) {
      editor.setValue("x = " + i);
      await new Promise(r => setTimeout(r, 100));
      if (saved() !== last) times.push(Date.now() - start);
      last = saved();
    }
    editor.setValue(text);
    save();
    return [times.length, times[0] > SAVE_MS * 2, read(spaceKey()).files["main.py"] === text && saved() === undefined];
  })()`);
  check("The safety copy is updated every few seconds while typing without stopping.", typing, [1, true, true]);

  // Moving every workspace to another browser, and erasing them all
  let asked = "";   // the last question about replacing files
  const original = await js("JSON.stringify(localStorage)");   // to put back at the end
  await js("void switchTo(addSpace(index.spaces, 'Empty'))");
  await waitFor("spaceName() === 'Empty' && read(spaceKey())");
  await menuItem("Quiz 03");
  await waitFor("spaceName() === 'Quiz 03'");
  await js("files['data/out.txt'] = 'a\\r\\n'; drawFiles(); changed(); save()");
  const everything = () => js("Object.fromEntries(index.spaces.map(s => [s.name, spaceNow(s.id).files]))");
  const saved = await everything();
  // The Your data page, in a frame, as if it were another tab. So these also check that an open IDE updates itself.
  const data = code => js(`document.querySelector("#data-frame").contentWindow.eval(${JSON.stringify(code)})`);
  await js(`(() => {
    const frame = document.createElement("iframe");
    frame.id = "data-frame";
    frame.src = "index.html#/data";
    frame.style.cssText = "position: fixed; inset: 0; width: 100%; height: 100%; z-index: 50";
    document.body.append(frame);
  })()`);
  await waitFor("$('#data-frame').contentDocument.querySelector('#backup-button')");
  await data("setStudent('Ada', 'ada@example.edu'); showStudent(); save(); $('#backup-button').click()");   // or uploading would ask about the name
  await arrive("pytrail-backup.zip");
  const list = "import json, sys, time, zipfile\nz = zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\n"
    + "assert abs(time.mktime(z.infolist()[0].date_time + (0, 0, -1)) - time.time()) < 100\nprint(json.dumps(sorted(z.namelist())))";
  const backup = join(scratch, "pytrail-backup.zip");
  check("Download backup has the progress, and a folder for each workspace.",
    JSON.parse(execFileSync("python3", ["-I", "-c", list, backup], { encoding: "utf-8" })),
    ["pytrail.json", "Empty/", "Quiz 03/data/out.txt", "Quiz 03/main.py", ...Object.keys(saved["Week 1/2: é"]).map(n => `Week 1-2- é/${n}`)].sort());
  const upload = async (path, replace = null) => {   // replace is the button to click when it asks, if it should
    await data(`(() => {
      const bytes = Uint8Array.from(atob("${readFileSync(path, "base64")}"), c => c.charCodeAt(0)), transfer = new DataTransfer();
      transfer.items.add(new File([bytes], ${JSON.stringify(basename(path))}));
      $("#load-note").hidden = true;
      $("#upload-input").files = transfer.files;
      $("#upload-input").dispatchEvent(new Event("change"));
    })()`);
    const inFrame = selector => `$('#data-frame').contentDocument.querySelector('${selector}')`;
    if (replace) {
      await waitFor(inFrame("#ask-yes"), "the question about replacing files");
      asked = await data("dialog.textContent");
      if (SHOTS) await shot("upload-asks");
      await data(`$("${replace}").click()`);
      await sleep(50);
      if (replace === "#ask-no") return null;
    }
    await waitFor(`!${inFrame("#load-note")}.hidden`);
    await sleep(50);   // for the IDE's storage events
    return data("$('#load-note').textContent");
  };
  await js("files['main.py'] = 'changed'; files['mine.py'] = 'kept'; syncDoc('main.py'); changed(); save()");
  const unchanged = await everything();
  await upload(backup, "#ask-no");
  check("Upload asks before replacing files, naming only those that are different, and Cancel changes nothing.",
    [asked.includes("will replace yours, along with any unsaved changes: Quiz 03/main.py. This"), await everything()], [true, unchanged]);
  await upload(backup, "#ask-yes");
  check("Upload replaces files with the same names, and keeps the others.",
    [await everything(), await js("[editor.getValue(), read(spaceKey()).files['mine.py']]")],
    [{ ...saved, "Quiz 03": { ...saved["Quiz 03"], "mine.py": "kept" } }, [saved["Quiz 03"]["main.py"], "kept"]]);

  // Erasing everything in the IDE
  await js("files['main.py'] = 'not saved'; changed(); index.panes = { left: 300 }; placePanes()");
  const early = await js(`(async () => {
    const frame = $("#data-frame");
    const find = s => frame.contentDocument.querySelector(s), word = find("#erase-word"), early = [];
    early.push(find("#ide-stats").textContent);
    for (const id of ["files", "layout"]) find("#erase-" + id).click();
    find("#erase-button").click();
    for (const text of ["eras", "erase"]) {
      word.value = text;
      word.dispatchEvent(new Event("input"));
      early.push(find("#erase-yes").disabled);
    }
    find("#erase-yes").click();
    return early;
  })()`);
  await waitFor("spaceName() === 'My files' && index.spaces.length === 1");
  await js("save()");
  check("Your data counts the workspaces, and the size of the files.", /^3workspaces.*[1-9]\d* KBsaved data$/.test(early[0]), true);
  check("Erasing IDE files and the layout asks for a word, and then starts over, here too.",
    [early.slice(1), await everything(), await js("[Object.keys(localStorage).filter(k => k.startsWith(IDE_STORE)).length, localStorage.getItem('pytrail') !== null, index.panes]")],
    [[true, false], { "My files": { "main.py": "" } }, [2, true, {}]]);
  const message = await upload(backup);
  const moved = { "My files": { "main.py": "" }, "Week 1-2- é": saved["Week 1/2: é"], "Quiz 03": saved["Quiz 03"], Empty: {} };
  check("Upload brings back every workspace.", [await everything(), message.startsWith("✓ Uploaded")], [moved, true]);
  // As a Mac makes it: unzipped, and zipped again with compression, the outer folder, and extra files
  const rezip = "import sys, zipfile\na = zipfile.ZipFile(sys.argv[1])\nb = zipfile.ZipFile(sys.argv[2], 'w', zipfile.ZIP_DEFLATED)\n"
    + "b.writestr('pytrail-backup 2/', '')\nb.writestr('__MACOSX/pytrail-backup 2/._x', b'\\xff')\n"
    + "for n in a.namelist(): b.writestr('pytrail-backup 2/' + n, a.read(n))\n"
    + "b.writestr('pytrail-backup 2/Quiz 03/long.txt', 'word ' * 1000)\nb.writestr('pytrail-backup 2/Quiz 03/photo.png', b'\\x89PNG\\xff')\nb.close()";
  execFileSync("python3", ["-I", "-c", rezip, backup, join(scratch, "again.zip")]);
  const again = await upload(join(scratch, "again.zip"));
  moved["Quiz 03"]["long.txt"] = "word ".repeat(1000);
  check("Upload reads a zip made by another program, and says what it skipped.", [await everything(), again.includes("photo.png")], [moved, true]);
  await upload(join(scratch, "Week 1-2- é.zip"), "#ask-yes");   // it has an older dropped.py
  Object.assign(moved["Week 1-2- é"], zipped);
  check("Uploading the zip of one workspace adds to that workspace.", await everything(), moved);
  // The zip that the IDE made before there were backups, which had only the workspaces
  const justIde = "import sys, zipfile\na = zipfile.ZipFile(sys.argv[1])\nb = zipfile.ZipFile(sys.argv[2], 'w')\n"
    + "for n in a.namelist():\n    if n != 'pytrail.json': b.writestr(n, a.read(n))\nb.writestr('Old/notes.txt', 'hello')\nb.close()";
  execFileSync("python3", ["-I", "-c", justIde, backup, join(scratch, "pytrail-ide.zip")]);
  await upload(join(scratch, "pytrail-ide.zip"), "#ask-yes");   // it has the newer dropped.py
  moved["Week 1-2- é"]["dropped.py"] = "secret = 1";
  moved.Old = { "notes.txt": "hello" };
  check("Upload reads the IDE's zip from before backups.", await everything(), moved);
  check("Upload finds the progress in a folder with any name, but not in a workspace's.", await data(`(async () => {
    const look = async files => { const { progress, added } = await readBackup(new File([makeZip(files)], "My work.zip")); return [!!progress, [...added].map(([k, v]) => [k, Object.keys(v)])]; };
    const text = await progressText();
    return [await look({ "My work/pytrail.json": text, "My work/Week 5/main.py": "x" }), await look({ "Week 5/main.py": "x", "Week 5/pytrail.json": "{}" }), await look({ "Week 5/pytrail.json": text, "Week 6/main.py": "x" })];
  })()`), [[true, [["Week 5", ["main.py"]]]], [false, [["Week 5", ["main.py", "pytrail.json"]]]], [false, [["Week 5", ["pytrail.json"]], ["Week 6", ["main.py"]]]]]);
  const big = "import sys, zipfile\nz = zipfile.ZipFile(sys.argv[1], 'w')\nfor i in range(3): z.writestr(f'Big/{i}.txt', 'x' * 900000)\nz.close()";
  execFileSync("python3", ["-I", "-c", big, join(scratch, "big.zip")]);
  const tooBig = await upload(join(scratch, "big.zip"));
  check("An upload that's too big, or isn't from PyTrail, changes nothing.",
    [tooBig, await upload(join(scratch, "dropped.py")), await everything()],
    ["Nothing was uploaded, because there isn't enough room for all of the files.", "That file couldn't be read. Choose a file that you downloaded from PyTrail.", moved]);
  await js("$('#data-frame').remove()");
  await js(`clearTimeout(saveTimer); pending = false; localStorage.clear(); Object.assign(localStorage, ${original})`);
  await open();

  // Another tab deletes this workspace, and then this tab deletes the last one
  const gone = await js("spaceKey()");
  await js(`(() => {
    const theirs = JSON.parse(localStorage.getItem(IDE_STORE));
    theirs.spaces = theirs.spaces.filter(s => s.id !== index.current);
    theirs.current = theirs.spaces[0].id;
    localStorage.removeItem(spaceKey());
    const newValue = JSON.stringify(theirs);
    localStorage.setItem(IDE_STORE, newValue);
    editor.setValue("not saved yet");
    dispatchEvent(new StorageEvent("storage", { key: IDE_STORE, newValue }));
  })()`);
  await waitFor("spaceName().startsWith('Week 1')");
  await sleep(600);
  check("A workspace deleted in another tab stays deleted.", await js(`[localStorage.getItem(${JSON.stringify(gone)}), index.spaces.length]`), [null, 1]);
  await menuItem("Delete");
  await click("#ask-yes");
  await waitFor("spaceName() === 'My files'");
  check("Deleting the last workspace starts a new one.", await js("[files, index.spaces.length, Object.keys(localStorage).filter(k => k.startsWith(IDE_STORE)).sort().at(-1)]"), [{ "main.py": "" }, 1, "pytrail-ide:trash"]);

  // The Trash
  const fileMenu = async (name, label) => {
    await click(`[data-more="${name}"]`);
    await js(`[...menu.querySelectorAll("button")].find(b => b.textContent.startsWith(${JSON.stringify(label)})).click()`);
  };
  const yes = async () => { await click("#ask-yes"); await sleep(50); };
  const trash = () => js("savedSpace(TRASH).files");
  await js("localStorage.removeItem(keyOf(TRASH)); void switchTo(addSpace(index.spaces, 'Week 5'))");
  await waitFor("spaceName() === 'Week 5'");
  await js("Object.assign(files, { 'trip.py': 'x = 1', 'data.txt': 'a' }); openFile('trip.py'); save()");
  await click("#space-button");
  const noTrash = await js("[...menu.querySelectorAll('button')].at(-1).textContent");
  await js("closeMenu()");
  await fileMenu("trip.py", "Delete file");
  await yes();
  await js("files['trip.py'] = 'x = 2'; openFile('trip.py'); save()");
  const older5 = await trash();
  await fileMenu("trip.py", "Delete file");
  await yes();
  check("A deleted file goes to the Trash, and replaces an older one.", [noTrash, older5, await trash(), await js("Object.keys(files)")],
    ["Delete workspace…", { "Week 5/trip.py": "x = 1" }, { "Week 5/trip.py": "x = 2" }, ["data.txt"]]);
  await js("files['trip.py'] = 'x = 3'; drawFiles(); changed(); save()");
  await menuItem("Trash");
  await waitFor("spaceName() === 'Trash'");
  await click('#file-list [data-open="Week 5/trip.py"]');
  await js("editor.focus()");
  await type("typed");
  await press("F5");
  const locked = () => js("[editor.getValue(), active, $('#run-button').disabled, $('#test-button').disabled, $('#debug-button').disabled, $('#new-button').disabled, $('#open-button').disabled, $('#shell-input').hidden]");
  const lockedNow = await locked();
  await open();
  check("Files in the Trash can't be changed or run, even after reopening the page.", [lockedNow, await js("spaceName()"), await locked()],
    [["x = 2", false, true, true, true, true, true, true], "Trash", ["x = 2", false, true, true, true, true, true, true]]);
  if (SHOTS) { await click("#space-button"); await shot("trash"); await js("closeMenu()"); }
  check("The Trash isn't in backups.", await js("Object.keys(backupContents(index.spaces)).filter(path => path.includes('Trash') || path.includes('trip'))"), ["Week 5/trip.py"]);
  await fileMenu("Week 5/trip.py", "Restore");
  await waitFor("spaceName() === 'Week 5'");
  check("Restoring a file keeps the one with the same name, and the empty Trash is gone.",
    [await js("files"), await js("sizeOf(TRASH)"), (await output()).at(-1), await js("$('#shell-input').hidden || editor.getOption('readOnly')")],
    [{ "data.txt": "a", "trip.py": "x = 3", "trip_copy.py": "x = 2" }, 0, "Restored trip_copy.py to Week 5.", false]);

  await fileMenu("data.txt", "Delete file");
  await yes();
  await js("index.spaces.find(s => s.id === index.current).name = 'Week 5/6'; index.spaces.find(s => s.id === index.current).lab = 'no-such-lab'");
  await menuItem("Delete workspace");
  await yes();
  await waitFor("spaceName() === 'My files'");
  await menuItem("Trash");
  await waitFor("spaceName() === 'Trash'");
  await click('#file-list [data-open="Week 5-6/"]');
  const listed = await js("[[...document.querySelectorAll('#file-list .file-name')].map(e => e.textContent), editor.getValue()]");
  if (SHOTS) await shot("trash-workspace");
  await js("addSpace(index.spaces, 'week 5/6'); save()");
  await fileMenu("Week 5-6/", "Restore");
  await sleep(50);
  const back = await js("[spaceName(), index.spaces.filter(s => s.lab === 'no-such-lab').map(s => [s.name, savedSpace(s.id).files])]");
  check("A deleted workspace is one item in the Trash, and is restored in one step.", [listed, back, (await output()).at(-1)],
    [[["Week 5/6 (2 files)", "Week 5/data.txt"], "trip.py\ntrip_copy.py"],
      ["Trash", [["Week 5/6 copy", { "trip.py": "x = 3", "trip_copy.py": "x = 2" }]]], "Restored the workspace Week 5/6 copy."]);
  await js("addToTrash({ 'Gone/a.py': 'a', 'Gone/b.py': 'b' })");
  await js("fillSpace(savedSpace(TRASH)); drawFiles()");
  await fileMenu("Gone/a.py", "Restore");
  await sleep(50);
  check("Restoring a file makes its workspace again.", await js("savedSpace(index.spaces.find(s => s.name === 'Gone').id).files"), { "a.py": "a" });
  await fileMenu("Gone/b.py", "Delete forever");
  await yes();
  const left5 = await trash();
  await menuItem("Empty trash");
  await yes();
  await waitFor("spaceName() === 'My files'");
  check("Files can be deleted from the Trash, one or all.", [left5, await js("sizeOf(TRASH)")], [{ "Week 5/data.txt": "a" }, 0]);

  await js("for (const s of index.spaces) if (s.lab === 'no-such-lab') delete s.lab; changed(); save()");

  // A lab's label comes back, and when space is needed, the oldest files go first
  check("Restoring a lab's file brings back its label.", await js(`(() => {
    const lab = LABS[0];
    addToTrash({ [\`\${lab.id}/\${lab.main}\`]: "x = 1" });
    const { spaces, id } = restoreFromTrash({ ...index, spaces: index.spaces.filter(s => s.lab !== lab.id && s.name !== lab.id) }, lab.id + "/" + lab.main);
    store(keyOf(id), null);
    store(IDE_STORE, JSON.stringify(index));
    return spaces.find(s => s.id === id).lab === lab.id;
  })()`), true);
  check("New work replaces the oldest files in the Trash.", await js(`(() => {
    addToTrash({ "Old/a.txt": "a".repeat(900000) });
    addToTrash({ "Old/b.txt": "b".repeat(900000) });
    files["big.txt"] = "c".repeat(900000);
    changed();
    const saved = save(), names = Object.keys(savedSpace(TRASH).files);
    delete files["big.txt"];
    changed();
    save();
    return [saved, names];
  })()`), [true, ["Old/b.txt"]]);
  await menuItem("Trash");
  await waitFor("spaceName() === 'Trash'");
  await js(`(() => {
    localStorage.removeItem(keyOf(TRASH));
    dispatchEvent(new StorageEvent("storage", { key: keyOf(TRASH), newValue: null }));
  })()`);
  await waitFor("spaceName() === 'My files'");
  await js("save()");
  check("If another tab empties the Trash, it stays empty.", await js("sizeOf(TRASH)"), 0);
  check("The levels' progress is unchanged.", await js("localStorage.getItem('pytrail')"), progress);

  // Leaving from the menu, just after typing
  await js("openFile('main.py'); editor.setValue('typed = 1')");
  await click("#account-button");
  await js("void setTimeout(() => menu.querySelector('button').click())");
  await sleep(1000);
  const left6 = await js("[location.hash, !!document.querySelector('#ide-stats'), document.querySelector('.back-link').title, document.querySelector('#draft-note').textContent.split(',')[0]]");
  await open();
  check("Your data opens in the same tab without asking, and unsaved text is there on coming back.",
    [left6, await js("[files['main.py'], editor.getValue(), isUnsaved('main.py')]")], [["#/data", true, "Back to the IDE", "1 file in the IDE has unsaved changes"], ["", "typed = 1", true]]);
  await js("saveFiles()");

  // While the IDE waits for the Back button, another page replaces this file and adds a workspace
  await js("window.isSame = true");
  await js("void setTimeout(() => goToApp('#/data'))");
  await sleep(1000);
  await js("writeBackup(mergeBackup(read(IDE_STORE), new Map([[read(IDE_STORE).spaces[0].name, { 'main.py': 'newer = 2' }], ['Uploaded', { 'a.py': 'a' }]])).writes)");
  await js("void setTimeout(() => history.back())");
  await sleep(1500);
  await js("editor.replaceRange('# ', { line: 0, ch: 0 }); saveFiles()");
  const back6 = await js("[read(IDE_STORE).spaces.at(-1).name, savedSpace(index.current).files['main.py']]");
  console.log(`(The IDE was ${await js("!!window.isSame") ? "kept" : "loaded again"} by the Back button.)`);
  check("Going Back to the IDE keeps what was uploaded.", back6, ["Uploaded", "# newer = 2"]);
  await js("store(keyOf(index.spaces[1].id), null); index.spaces.pop(); changed(); save()");
  await js("editor.setValue(''); saveFiles()");

  if (SHOTS) {
    for (const name of ["Week 1", "Week 2", "Quiz 3"]) await js(`switchTo(addSpace(index.spaces, ${JSON.stringify(name)}))`);
    await js("Object.assign(files, { 'main.py': '', 'scores.csv': '', 'test_main.py': '' }); openFile('test_main.py')");
    await click('[data-open="main.py"]');
    await runCode('"""Average some scores."""\n\nimport math\nfrom random import randint\n\n\ndef average(scores: list[float]) -> float:\n    total = 0\n    for score in scores:\n        total += score\n    return total / len(scores)\n\n\nscores = [88, 92.5, 71]\nprint("Average:", average(scores))\n');
    await js("shellInput.focus()"); await type('name = input("Name? ")'); await press("Enter"); await waitFor("!stdin.hidden"); await type("Ada Lovelace"); await press("Enter"); await sleep(100);
    await js("shellInput.focus()"); await type("average([1, 2])"); await press("Enter"); await sleep(100); await idle();
    await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 660, deviceScaleFactor: 1, mobile: false });
    for (const theme of ["light", "dark"]) {
      await js(`document.documentElement.dataset.theme = "${theme}"`);
      await sleep(200);
      await click("#space-button");
      await shot(theme);
      await js("closeMenu()");
    }
    await click("#help-button"); await sleep(150); await shot("help"); await js("$('.topics').nextElementSibling.scrollIntoView()"); await sleep(50); await shot("help-end"); await js("dialog.close()");
    await click("#new-button"); await type("random"); await sleep(100); await shot("new"); await js("dialog.close()");
    await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 785, deviceScaleFactor: 1, mobile: true });
    await sleep(200); await shot("phone");
  }
  await send("Emulation.clearDeviceMetricsOverride");

  // Labs
  const solution = (id, name) => readFileSync(join(ROOT, "labs", id, "solution", name), "utf-8");
  const labState = () => js("[spaceName(), space.tabs, space.active, Object.keys(files).sort(), $('#lab-link').hidden, location.hash]");
  await open();
  const spacesBefore = await js("index.spaces.length");
  check("Another workspace has no link to a lab.", await js("$('#lab-link').hidden"), true);
  await js("location.hash = '#road-trip'");
  await waitFor("space.active === 'road_trip.py'");
  const TRIP = ["road-trip", ["road_trip.py", "test_road_trip.txt"], "road_trip.py", ["road_trip.py", "test_road_trip.txt"], false, ""];
  check("A link to a lab makes its workspace, and the link is used only once.", await labState(), TRIP);
  await js("last"); await sleep(100); await shot("lab-files");
  check("The starter code doesn't pass.", (await test()).at(-1), "3 failed");
  await setCode(solution("road-trip", "road_trip.py"));
  const passedTests = await test();
  check("The solution passes, and the shell suggests more tests.", passedTests.slice(-2), ["3 passed",
    "Your program meets the lab's basic requirements. What else could you check? Add examples of your own to test_road_trip.txt."]);
  await shot("lab-passed");
  await js("closeTab('test_road_trip.txt'); delete files['test_road_trip.txt']; files['mine.py'] = ''; location.hash = '#road-trip'");
  await waitFor("'test_road_trip.txt' in files");
  check("Opening it again puts back what is missing, and keeps the rest.",
    await js("[index.spaces.length, Object.keys(files).sort(), files['road_trip.py'].includes('import math'), files['test_road_trip.txt'].length]"),
    [spacesBefore + 1, ["mine.py", "road_trip.py", "test_road_trip.txt"], true, readFileSync(join(ROOT, "labs", "road-trip", "files", "test_road_trip.txt"), "utf-8").length]);
  await js("files['test_road_trip.txt'] = '# Short\\nMiles: [[1]]\\n'");
  await setCode("input('Miles: ')");
  check("Passing fewer tests than the lab came with isn't enough for that.", (await test()).at(-1), "1 passed");

  await js("save(); addSpace(index.spaces, 'step-counter'); location.hash = '#step-counter'");
  await waitFor("space.active === 'steps.py'");
  check("If the name is taken by something else, the new workspace has a number.", await js("spaceName()"), "step-counter-2");
  await setCode(solution("step-counter", "steps.py"));
  const passedPython = await test();
  check("Tests in Python get the same suggestion.", [passedPython.at(-2), passedPython.at(-1).endsWith("Add tests of your own to test_steps.py.")], ["12 passed", true]);
  await setCode(readFileSync(join(ROOT, "labs", "step-counter", "files", "steps.py"), "utf-8"));
  await test();
  check("A hint about a test lines up with the link to the file.", await js(`(() => {
    const left = e => { const range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect().left; };
    return Math.abs(left($("#shell-out .hint")) - left($("#shell-out .link"))) < 1;
  })()`), true);
  await shot("lab-failed");
  await js("delete index.spaces.find(s => s.name === 'road-trip').lab; changed(); save(); location.hash = '#road-trip'");
  await waitFor("space.active === 'road_trip.py'");
  check("A workspace from a zip file is found by its name and files.", await js("[index.spaces.length, spaceName(), currentLab().id]"), [spacesBefore + 3, "road-trip", "road-trip"]);
  await click("#space-button");
  check("The menu shows which workspaces are for labs.", await js("[...document.querySelectorAll('.menu button')].filter(b => b.querySelector('.tag')).map(b => b.textContent)"),
    ["road-trip Lab", "step-counter-2 Lab"]);
  await shot("lab-menu");
  await js("closeMenu()");
  check("A lab in a zip file gets its label if no other workspace is for that lab.", await js(`[["campground", "campground.py"], ["road-trip-2", "road_trip.py"], ["tomorrow", "other.py"]]
    .map(([name, file]) => JSON.parse(mergeBackup(index, new Map([[name, { [file]: "" }]])).writes.at(-1)[1]).spaces.at(-1).lab || null)`), ["campground", null, null]);
  await js(`window.realSet = Storage.prototype.setItem; $("#help-button").click(); changed();
    Storage.prototype.setItem = () => { throw new Error("full"); }; location.hash = "#step-counter"`);
  await waitFor("dialog.open && dialog.textContent.includes('Switch anyway')");
  await js("[...dialog.querySelectorAll('button')].find(b => b.textContent === 'Switch anyway').click()");
  await waitFor("spaceName() === 'step-counter-2'");
  check("A lab opens from Help even if the last changes can't be saved.", await js("spaceName()"), "step-counter-2");
  await js("Storage.prototype.setItem = realSet; save(); location.hash = '#road-trip'");
  await waitFor("spaceName() === 'road-trip'");
  await js("location.hash = '#no-such-lab'");
  await sleep(100);
  check("A link to a lab that doesn't exist does nothing.", await js("[spaceName(), location.hash]"), ["road-trip", ""]);
  check("The workspace links to the instructions.", await js("[$('#lab-link').getAttribute('href'), $('#lab-link').target, window.name]"),
    ["./#/lab/road-trip", "pytrail-app", "pytrail-ide"]);
  await js("save()");
  await chrome.go("index.html");
  await chrome.go("ide.html#step-counter");
  await waitFor("typeof session === 'object' && space.active === 'steps.py'");
  check("A link that also loads the IDE returns to the lab's workspace.", await js("[spaceName(), location.hash, index.spaces.filter(s => s.lab).map(s => s.lab)]"),
    ["step-counter-2", "", ["road-trip", "step-counter"]]);

  // From the levels: the IDE button, and erasing level progress, which keeps the IDE's files
  await js("save()");
  const ideStorage = () => js("JSON.stringify(Object.entries(localStorage).filter(([key]) => key.startsWith('pytrail-ide')).sort())");
  await chrome.go("index.html#/start");
  await waitFor("document.querySelector('#start-button')");
  const savedFiles = await ideStorage();
  await js("location.hash = '#/data'");
  await waitFor("document.querySelector('#erase-button')");
  await js("$('#erase-levels').click(); $('#erase-button').click(); $('#erase-word').value = 'erase'; $('#erase-word').dispatchEvent(new Event('input')); $('#erase-yes').click()");
  check("Erasing level progress keeps the IDE's files.", [await ideStorage(), savedFiles.length > 100, await js("Object.keys(state.levels).length")], [savedFiles, true, 0]);
  if (SHOTS) { await sleep(100); await shot("data"); }
  await js("location.hash = '#/start'");
  await waitFor("document.querySelector('#start-button')");
  if (SHOTS) {
    await sleep(100); await shot("start");
    await js("[...document.querySelectorAll('h2')].at(-1).scrollIntoView()"); await sleep(100); await shot("start-notes");
    await js("scrollTo(0, 0)");
  }
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 780, deviceScaleFactor: 1, mobile: true });
  await sleep(200);
  check("The header's buttons fit on a phone.", await js("$(\"header a[href='ide.html']\").getBoundingClientRect().right <= 360 - 8"), true);
  await shot("start-phone");
  await send("Emulation.clearDeviceMetricsOverride");
  await js("location.hash = '#/level/' + LEVELS[3].id");   // so there's a level to come back to
  await waitFor("state.current === LEVELS[3].id");
  await click("header a[href='ide.html']");
  await waitFor("location.pathname === '/ide.html' && document.querySelector('#run-button')");
  check("The IDE button opens the IDE.", await js("document.title.endsWith('PyTrail IDE')"), true);
  await click(".ide-top .brand");
  await waitFor("location.pathname === '/' && document.querySelector('#start-button')");
  check("Indy in the IDE goes back to the start page.", await js("location.hash"), "#/start");
  check("The page had no errors.", chrome.errors, []);
  process.exitCode = fails ? 1 : 0;
} catch (e) {
  console.log("ERROR:", e.message);
  process.exitCode = 2;
} finally {
  chrome.stop();
  rmSync(scratch, { recursive: true, force: true });
}
