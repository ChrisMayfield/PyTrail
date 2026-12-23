/* Use the IDE in headless Chrome the way a student would, with real key presses. Each check prints a line
 * saying what it checked, and any that fail make the exit code 1.
 *
 * Usage: node tests/check_ide.mjs [folder for screenshots]
 *
 * See chrome.mjs for what it needs. How programs run is checked in more detail by test_ide.py.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, startChrome } from "./chrome.mjs";

const SHOTS = process.argv[2];
const chrome = await startChrome(8150, 9334);
const { js, send } = chrome;
let fails = 0;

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
const clear = () => click("#clear-button");
const setCode = code => js(`editor.setValue(${JSON.stringify(code)})`);
const pressRun = async () => { await press("F5"); await sleep(30); };
async function runCode(code) {
  await clear();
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
  await press("ArrowUp");
  await press("ArrowUp");
  await press("ArrowUp");
  const older = await js("shellInput.getValue()");
  await press("ArrowDown");
  await press("ArrowDown");
  await press("ArrowDown");
  check("The arrow keys recall earlier commands.", [older, await js("shellInput.getValue()")], ["x * 2", ""]);
  check("needsMore() knows when a command is finished.", await js(`["f(1,", "f(1)", "x = '''a", "if x: y", "if x:", "if x:\\n  y",
    "if x:\\n  y\\n", "'a: ' # b:", "d = {1:\\n 2}", "@f", "x = '('", "a \\\\", "s[1:]"].map(needsMore)`),
  [true, false, true, false, true, true, false, false, false, true, false, true, false]);

  // input() waits in the shell, after the prompt
  await clear();
  await setCode("name = input('Name? ')\nprint('Hi', name)\nprint('no newline', end='')");
  await pressRun();
  await waitFor("!stdin.hidden", "input()");
  check("input() shows its prompt and takes the focus.", await js("[tail.textContent, document.activeElement.id]"), ["Name? ", "stdin"]);
  await shot("input");
  await type("Ada");
  await press("Enter");
  await idle();
  check("input() gives the program what was typed.", await output(), [">>> %Run main.py", "Name? Ada", "Hi Ada", "no newline"]);

  // Stop, and running again while a program waits
  await clear();
  await setCode("n = 0\nwhile True:\n    n += 1\n    print(n)");
  await pressRun();
  await sleep(700);
  const lines = await js("out.childElementCount");
  await click("#stop-button");
  await idle();
  check("Stop ends an endless loop, which prints only so many lines.", [lines <= 2001, (await output()).at(-1)], [true, "Stopped."]);
  await clear();
  await setCode("input('? ')");
  await pressRun();
  await waitFor("!stdin.hidden");
  await setCode("print('again')");
  await pressRun();
  await sleep(100);
  await idle();
  check("Running again stops a program that is waiting.", await output(), [">>> %Run main.py", "? ", "Stopped.", ">>> %Run main.py", "again"]);

  // Errors
  const crash = await runCode("def f(n):\n    return 1 / n\n\nf(0)");
  check("An error shows a traceback.", crash, [">>> %Run main.py", "Traceback (most recent call last):", '  File "main.py", line 4',
    "    f(0)", '  File "main.py", line 2', "    return 1 / n", "ZeroDivisionError: division by zero"]);
  await shot("error");
  await js("document.querySelectorAll('#shell-out .link')[1].click()");
  check("Its links go to the line.", await js("[editor.getCursor().line, document.querySelectorAll('.error-line').length > 0]"), [1, true]);
  check("Output isn't treated as HTML.", (await runCode("print('<b>&amp;</b>')"))[1], "<b>&amp;</b>");

  // Files
  await click("#new-button");
  await type("helper");
  await press("Enter");
  await waitFor("space.active === 'helper.py'");
  await type("SIZE = 3");
  check("New makes a file, adds .py, and opens it.", await js("[space.tabs, files['helper.py'], editor.hasFocus()]"), [["main.py", "helper.py"], "SIZE = 3", true]);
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
  await click('#file-menu button');
  await type("tools");
  await press("Enter");
  await waitFor("'tools.py' in files");
  check("Rename keeps the text and the tab.", await js("[Object.keys(files).sort(), space.tabs, files['tools.py']]"),
    [["main.py", "out.txt", "tools.py"], ["main.py", "tools.py", "out.txt"], "SIZE = 3"]);
  await click('[data-more="out.txt"]');
  await click('#file-menu button:last-child');
  await click("#ask-no");
  await sleep(50);
  const kept = await js("'out.txt' in files");
  await click('[data-more="out.txt"]');
  await click('#file-menu button:last-child');
  await click("#ask-yes");
  await waitFor("!('out.txt' in files)");
  check("Delete asks first, and closes the tab.", [kept, await js("[space.tabs, space.active]")], [true, [["main.py", "tools.py"], "tools.py"]]);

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
  check("Reopening restored something worth restoring.", [before.top > 500, before.history.length > 1, before.width], [true, true, 210]);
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
    delete files["big.txt"];
    save();
    return [...warned, $("#save-status").textContent];
  })()`), [true, false, "Saved"]);

  await click('#tabs [data-close="main.py"]');
  check("Closing the last tab leaves an empty editor.", await js("[space.active, $('#no-file').hidden, $('#run-button').disabled, 'main.py' in files]"), [null, false, true, true]);

  if (SHOTS) {
    await click('[data-open="main.py"]');
    await runCode('"""Average some scores."""\n\n\ndef average(scores):\n    total = 0\n    for score in scores:\n        total += score\n    return total / len(scores)\n\n\nscores = [88, 92.5, 71]\nprint("Average:", average(scores))\n');
    await js("shellInput.focus()"); await type("average([1, 2])"); await press("Enter"); await sleep(100); await idle();
    await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 660, deviceScaleFactor: 1, mobile: false });
    for (const theme of ["light", "dark"]) {
      await js(`document.documentElement.dataset.theme = "${theme}"`);
      await sleep(200);
      await shot(theme);
    }
    await click("#help-button"); await sleep(150); await shot("help"); await js("dialog.close()");
    await click("#new-button"); await type("random"); await sleep(100); await shot("new"); await js("dialog.close()");
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 780, deviceScaleFactor: 1, mobile: true });
    await sleep(200); await shot("phone");
    await click("#files-button"); await sleep(100); await shot("phone-files");
  }
  check("The page had no errors.", chrome.errors, []);
  process.exitCode = fails ? 1 : 0;
} catch (e) {
  console.log("ERROR:", e.message);
  process.exitCode = 2;
} finally {
  chrome.stop();
}
