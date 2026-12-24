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
import { join } from "node:path";
import { sleep, startChrome } from "./chrome.mjs";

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

const KEYS = { Enter: 13, Tab: 9, Escape: 27, F5: 116, ArrowUp: 38, ArrowDown: 40, "/": 191, s: 83, a: 65, c: 67, Backspace: 8 };
const CTRL = 2, SHIFT = 8;
async function press(key, modifiers = 0) {
  const code = key.length === 1 && key !== "/" ? "Key" + key.toUpperCase() : key === "/" ? "Slash" : key;
  const info = { key, code, modifiers, windowsVirtualKeyCode: KEYS[key] };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...info });
  if (key === "Enter" && !modifiers) await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...info });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...info });
}
const type = text => send("Input.insertText", { text });
const click = selector => js(`document.querySelector(${JSON.stringify(selector)}).click()`);
async function waitFor(expr, what = expr) {
  for (let i = 0; i < 150; i++) {
    if (await js(expr)) return;
    await sleep(40);
  }
  throw new Error("waited too long for: " + what);
}
const idle = async () => { await waitFor("!session.isRunning() && $('#stop-button').disabled", "the program to end"); };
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
  await waitFor("$('#save-status').textContent === 'Saved'");
  check("Typing saves the file.", await js("read(spaceKey()).files['main.py']"), "print('Hi')\nx = 5");
  await press("Enter", CTRL);
  await sleep(30);
  await idle();
  check("Ctrl+Enter runs the file.", await output(), [">>> %Run main.py", "Hi"]);
  check("The shell shares the program's variables.", await shell("x * 2"), [">>> x * 2", "10"]);

  // The globals pane
  const names = () => js("[...document.querySelectorAll('#globals h3, #globals li')].map(e => e.textContent.replace(/\\s+/g, ' ').trim())");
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
  check("The toolbar fits on one row in a narrow window.", await js("$('.ide-top').offsetHeight < 60"), true);
  await send("Emulation.clearDeviceMetricsOverride");

  // Resizing each pane, and resetting the layout from the help
  const sizes = () => js("[$('.files-pane').offsetWidth, $('.globals-pane').offsetWidth, $('.shell-pane').offsetHeight]");
  const defaults = await sizes();
  await js(`for (const [name, key] of [["files", "ArrowRight"], ["globals", "ArrowLeft"], ["shell", "ArrowUp"]]) {
    $("#" + name + "-splitter").dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  }`);
  check("The dividers change the panes' sizes.", await sizes(), defaults.map(size => size + 20));
  await click("#help-button");
  await js("$('#layout-button').scrollIntoView()");
  await click("#layout-button");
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
  await click("#stop-button");
  await idle();
  check("Stop ends an endless loop, which prints only so many lines.", [lines <= 2001, (await output()).at(-1)], [true, "Stopped."]);
  await reset();
  await setCode("input('? ')");
  await pressRun();
  await waitFor("!stdin.hidden");
  await setCode("print('again')");
  await pressRun();
  await sleep(100);
  await idle();
  check("Running again stops a program that is waiting, and clears the shell.", await output(), [">>> %Run main.py", "again"]);

  await setCode("while True:\n    print('ab' * 5000, end='')");
  await pressRun();
  await sleep(500);
  const unfinished = await js("tail.dataset.text.length");
  await click("#stop-button");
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

  // Reset, after a program ends and while one is running
  await setCode("x = 5\nwhile True:\n    pass");
  await press("Enter", CTRL);
  await sleep(200);
  const wasRunning = await js("session.isRunning()");
  await reset();
  check("Reset stops the program, and clears the shell and the globals.",
    [wasRunning, await js("[session.isRunning(), out.childElementCount, $('#globals').textContent, $('#stop-button').disabled]"), await names()],
    [true, [false, 0, "Run your program to see the names it creates.", true], []]);
  await shell("x");
  check("The shell works after Reset, without the old variables.", (await output()).includes("NameError: name 'x' is not defined"), true);
  await shell("y = 1");
  check("New names appear after Reset.", await names(), ["Variables", "y: int = 1"]);
  check("Reset keeps the files and the shell's history.", await js("[files[space.active].startsWith('x = 5'), space.history.length > 3]"), [true, true]);

  // Tests
  await reset();
  await setCode("def double(n):\n    print('n is', n)\n    return n * 2\n\ndef test_good():\n    assert double(2) == 4\n\ndef test_bad():\n    assert double(3) == 7\n");
  await press("Enter", CTRL + SHIFT);
  await sleep(30);
  await idle();
  check("Test shows which tests pass, and why the others fail.", await output(), [">>> %Test main.py", "✓ test_good", "✗ test_bad",
    '  File "main.py", line 9', "    assert double(3) == 7", "    assert 6 == 7", "It printed:", "  n is 3", "1 failed, 1 passed"]);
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

  // Files
  await click("#new-button");
  await type("helper");
  await press("Enter");
  await waitFor("space.active === 'helper.py'");
  await type("SIZE = 3");
  check("New makes a file, adds .py, and opens it.", await js("[space.tabs, files['helper.py'], editor.hasFocus()]"), [["main.py", "helper.py"], "SIZE = 3", true]);
  await click("#new-button");
  await type("a_name");
  const [boxLeft, boxY, edge] = await js("(() => { const r = $('#ask-name').getBoundingClientRect(); return [r.left + 30, r.top + r.height / 2, dialog.getBoundingClientRect().left]; })()");
  const pointer = (type, x, buttons) => send("Input.dispatchMouseEvent", { type, x, y: boxY, button: "left", buttons, clickCount: 1 });
  const stillOpen = async (from, to) => {
    await pointer("mousePressed", from, 1);
    await pointer("mouseMoved", to, 1);
    await pointer("mouseReleased", to, 0);
    return js("dialog.open");
  };
  check("Selecting text past the edge of a dialog doesn't close it, but a click outside does.",
    [await stillOpen(boxLeft, edge - 40), await stillOpen(edge - 40, edge - 40)], [true, false]);
  check("Bad names are refused.", await js(`["", "a/b", "main", "MAIN.py", "é", ".py", "ok"].map(n => checkName(n).error !== undefined)`),
    [true, true, true, true, true, true, false]);
  await click('#tabs [data-open="main.py"]');
  check("One file can import another, and write files.",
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
  await click('#menu button');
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
    const mouse = (type, x, buttons) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons, clickCount: 1 });
    await mouse("mousePressed", x1, 1);
    for (let i = 1; i <= 8; i++) await mouse("mouseMoved", x1 + (x2 - x1) * i / 8 + Math.sign(x2 - x1) * i, 1);
    await mouse("mouseReleased", x2 + Math.sign(x2 - x1) * 8, 0);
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
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: cx, y: cy, button: "left", buttons: 1, clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: cx + 2, y: cy, button: "left", clickCount: 1 });
  check("A click on a tab still opens it.", (await order())[2], "c.py");
  await js("for (const name of ['c.py', 'a_long_name.py']) { closeTab(name); delete files[name]; } moveTab('main.py', 0)");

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
  check("Ctrl+/ comments lines, and undo stays within a file.", [commented, await js("[editor.getValue(), files['tools.py']]")],
    ["# a = 1\n# b = 2", ["a = 1\nb = 2", "# new\nSIZE = 3"]]);

  // Reopening
  await setCode(Array.from({ length: 200 }, (_, i) => `x${i} = ${i}`).join("\n"));
  await js("editor.setCursor(150, 2); editor.scrollIntoView({ line: 150, ch: 0 }, 50)");
  await js("$('#files-splitter').focus()");
  await js("$('#files-splitter').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))");
  const look = `(() => { const { line, ch } = editor.getCursor(); return { files, tabs: space.tabs, active: space.active, history: space.history,
    line, ch, top: Math.round(editor.getScrollInfo().top), width: filesPane.offsetWidth }; })()`;
  const before = await js(look);
  await open();
  const after = await js(look);
  check("Reopening the page restores the files, tabs, cursor, scrolling, history, and panes.", after, before);
  check("Reopening restored something worth restoring.", [before.top > 500, before.history.length > 1, before.width], [true, true, defaults[0] + 20]);
  check("The levels' progress is unchanged.", await js("localStorage.getItem('pytrail')"), progress);

  // Another tab saves the same workspace
  check("Changes saved in another tab appear.", await js(`(() => {
    const theirs = JSON.parse(localStorage.getItem(spaceKey()));
    theirs.files["main.py"] = "print('theirs')";
    theirs.files["extra.py"] = "";
    delete theirs.files["tools.py"];
    const newValue = JSON.stringify(theirs);
    localStorage.setItem(spaceKey(), newValue);
    dispatchEvent(new StorageEvent("storage", { key: spaceKey(), newValue }));
    return [editor.getValue(), Object.keys(files).sort(), space.tabs, unsaved];
  })()`), ["print('theirs')", ["extra.py", "main.py"], ["main.py"], false]);

  // Too much to save
  check("Files that are too big to save show a warning.", await js(`(() => {
    files["big.txt"] = "x".repeat(MAX_SAVED);
    unsaved = true;
    save();
    const warned = [$("#save-status").textContent.startsWith("Not saved"), "big.txt" in read(spaceKey()).files];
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
  check("They're saved once there's room.", await js("[$('#save-status').textContent, index.spaces.length]"), ["Saved", spaces]);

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
  await click('#menu button:nth-child(2)');
  await arrive("dropped.py");
  check("Download saves one file.", readFileSync(join(scratch, "dropped.py"), "utf-8"), "dropped = 1\n");
  await js("index.spaces[0].name = 'Week 1/2: é'; downloadAll()");
  await arrive("Week 1-2- é.zip");
  const unzip = "import json, sys, time, zipfile\nz = zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\n"
    + "assert abs(time.mktime(z.infolist()[0].date_time + (0, 0, -1)) - time.time()) < 100\n"
    + "print(json.dumps({n: z.read(n).decode() for n in z.namelist()}))";
  check("The zip holds every file, and Python can read it.",
    JSON.parse(execFileSync("python3", ["-I", "-c", unzip, join(scratch, "Week 1-2- é.zip")], { encoding: "utf-8" })), await js("files"));

  // Workspaces
  const menuItem = async label => {
    await click("#space-button");
    await js(`[...menu.querySelectorAll("button")].find(b => b.textContent.startsWith(${JSON.stringify(label)})).click()`);
  };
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
  check("Switching stops the program, and brings back the other files.", await js("[session.isRunning(), files]"), [false, { ...firstFiles, "main.py": firstFiles["main.py"], "dropped.py": "secret = 1" }]);
  await menuItem("Quiz 3");
  await waitFor("spaceName() === 'Quiz 3'");
  await menuItem("Rename");
  await type("Quiz 03");
  await press("Enter");
  await waitFor("spaceName() === 'Quiz 03'");
  await open();
  check("Reopening the page returns to the same workspace.", await js("[spaceName(), document.title, editor.getValue()]"), ["Quiz 03", "Quiz 03 - PyTrail IDE", "while True:\n    pass"]);

  // Another tab deletes this workspace, and then this tab deletes the last one
  const gone = await js("spaceKey()");
  await js(`(() => {
    const theirs = JSON.parse(localStorage.getItem(STORE));
    theirs.spaces = theirs.spaces.filter(s => s.id !== index.current);
    theirs.current = theirs.spaces[0].id;
    localStorage.removeItem(spaceKey());
    const newValue = JSON.stringify(theirs);
    localStorage.setItem(STORE, newValue);
    editor.setValue("not saved yet");
    dispatchEvent(new StorageEvent("storage", { key: STORE, newValue }));
  })()`);
  await waitFor("spaceName().startsWith('Week 1')");
  await sleep(600);
  check("A workspace deleted in another tab stays deleted.", await js(`[localStorage.getItem(${JSON.stringify(gone)}), index.spaces.length]`), [null, 1]);
  await menuItem("Delete");
  await click("#ask-yes");
  await waitFor("spaceName() === 'My files'");
  check("Deleting the last workspace starts a new one.", await js("[files, index.spaces.length, Object.keys(localStorage).filter(k => k.startsWith(STORE)).length]"), [{ "main.py": "" }, 1, 2]);
  check("The levels' progress is still unchanged.", await js("localStorage.getItem('pytrail')"), progress);

  if (SHOTS) {
    for (const name of ["Week 1", "Week 2", "Quiz 3"]) await js(`switchTo(addSpace(index.spaces, ${JSON.stringify(name)}))`);
    await js("Object.assign(files, { 'main.py': '', 'scores.csv': '', 'test_main.py': '' }); openFile('test_main.py')");
    await click('[data-open="main.py"]');
    await runCode('"""Average some scores."""\n\nimport math\nfrom random import randint\n\n\ndef average(scores: list[float]) -> float:\n    total = 0\n    for score in scores:\n        total += score\n    return total / len(scores)\n\n\nscores = [88, 92.5, 71]\nprint("Average:", average(scores))\n');
    await js("void session.shell('name = input(\"Name? \")')"); await waitFor("!stdin.hidden"); await type("Ada Lovelace"); await press("Enter"); await sleep(100);
    await js("shellInput.focus()"); await type("average([1, 2])"); await press("Enter"); await sleep(100); await idle();
    await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 660, deviceScaleFactor: 1, mobile: false });
    for (const theme of ["light", "dark"]) {
      await js(`document.documentElement.dataset.theme = "${theme}"`);
      await sleep(200);
      await click("#space-button");
      await shot(theme);
      await js("closeMenu()");
    }
    await click("#help-button"); await sleep(150); await shot("help"); await js("$('#layout-button').scrollIntoView()"); await sleep(50); await shot("help-end"); await js("dialog.close()");
    await click("#new-button"); await type("random"); await sleep(100); await shot("new"); await js("dialog.close()");
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 780, deviceScaleFactor: 1, mobile: true });
    await sleep(200); await shot("phone");
    await click("#files-button"); await sleep(100); await shot("phone-files"); await click("#globals-button"); await sleep(100); await shot("phone-globals");
  }
  await send("Emulation.clearDeviceMetricsOverride");

  // From the levels: the IDE button, and Reset progress, which keeps the IDE's files
  await js("save()");
  const ideStorage = () => js("JSON.stringify(Object.entries(localStorage).filter(([key]) => key.startsWith('pytrail-ide')).sort())");
  await chrome.go("index.html#/start");
  await waitFor("document.querySelector('#start-button')");
  const savedFiles = await ideStorage();
  await click("#progress-button");
  await js("$('#reset-button').click(); $('#reset-word').value = 'erase'; $('#reset-word').dispatchEvent(new Event('input')); $('#reset-yes').click()");
  check("Reset progress keeps the IDE's files.", [await ideStorage(), savedFiles.length > 100, await js("Object.keys(state.levels).length")], [savedFiles, true, 0]);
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
  await click("header a[href='ide.html']");
  await waitFor("location.pathname === '/ide.html' && document.querySelector('#run-button')");
  check("The IDE button opens the IDE.", await js("document.title.endsWith('PyTrail IDE')"), true);
  check("The page had no errors.", chrome.errors, []);
  process.exitCode = fails ? 1 : 0;
} catch (e) {
  console.log("ERROR:", e.message);
  process.exitCode = 2;
} finally {
  chrome.stop();
  rmSync(scratch, { recursive: true, force: true });
}
