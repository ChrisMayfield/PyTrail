# PyTrail: plan for a debugger in the IDE

**Status:** done, on the `pytrail-debugger` branch, to be released as 1.9.0.
These things changed along the way:

- The Run button's label changes only after 0.1 seconds for programs too, not just for shell commands.
- Skulpt also paused too late in a `while` loop, so both kinds of loop have a pause of their own.
- Step visits a `with` line, or one with a list comprehension, only once.
  Python's own tracing visits them again.
- After trying it, Chris asked for return values, highlighted changes, and colored buttons with icons, so they were added.

## Context

Beginners can run a program in the IDE, but can't watch it run.
The Globals pane shows only what's left at the end, and never a function's local variables.
This adds a debugger with one control, **Step**: no breakpoints, step over, step out, watch expressions, or call stack.

It's less work than it looks.
Skulpt's compiler can already pause before each statement (`Sk.debugging` and `Sk.breakpoints`), and `drive()` in `app/session.js` already waits whenever a program pauses.
I tried it in Node with the Skulpt that PyTrail uses, without changing any files.
These all worked:

- stepping through functions, recursion, closures, generators, `try`, and imported files
- reading a paused function's locals, and changing them from shell code, so the program continues with the new values
- running 2,000 steps in under 0.1 seconds

So **the shell while debugging is included**.

## Decisions

| Topic | Decision |
| --- | --- |
| Buttons | **Run, Test, Debug**. While anything runs, Run becomes **Stop**. While debugging, Debug becomes **Step**. |
| Keys | Run `F5` or `Ctrl+Enter`; Test `F6` or `Ctrl+Shift+Enter`; Debug and Step `F7` or `Ctrl+Alt+Enter`. |
| Editor | Read-only while debugging. Typing shows "Stop the program to edit." in the toolbar. |
| Globals and shell | Use the highlighted file's globals. The title names the file if it isn't the main program: "Globals (helper.py)". |
| Branch | A new branch, `pytrail-debugger`, released as 1.9.0. |

## How it behaves

- **Debug** saves, clears the shell, shows `%Debug main.py`, and pauses before the first line.
  Each **Step** runs until the next line in one of the student's files.
  Library code is never shown.
- **Loops:** a `for` or `while` line is highlighted before every pass, and once more when the loop ends, as in Python.
- **Skipped:** docstrings, `global`, and hints with no value (`x: int`), since nothing happens there.
- **The current line** is highlighted in its own color, and scrolled into view.
  Its file opens in a tab if needed.
  At the end, the editor returns to the file being debugged, unless there's an error to show.
- **Locals**, under Globals, appears when debugging starts and goes away when it ends.
  The two share the height equally, and each scrolls.
  At the top level it says "Not in a function."
  If Globals was hidden, it's shown.
- **Shell:** available at each pause.
  It sees locals first, and then globals.
  Assigning to a local or a global at the top level changes the program.
  As in Python, a new name inside a function is a new local, which goes away when the function returns.
  Functions called from the shell run without stepping.
  An error there doesn't end the program.
- **`input()` and `sleep()`:** Step does nothing until they finish.
- **Stop** ends everything, including a shell command.
  The globals are kept, as they are now.
- **Accidental clicks:** since buttons change places, a click within 0.3 seconds of Run and Stop trading places is ignored, and so is one just after Step turns back into Debug.
  Otherwise, double-clicking Run would stop the program, and one Step too many would start over and clear the output.

### Commands in the shell

`%Run`, `%Test`, and `%Debug`, which the shell already shows (or will), can also be typed.

- **`%Test hello.py`** opens `hello.py` in the editor and then does what the button does, but the focus stays in the shell.
  As with other names in the IDE, `%Test hello` means `hello.py`.
  With no name, it uses the current file.
  Capital letters don't matter in the command (`%run` works).
- **`%Stop`** ends debugging, like the button.
  The prompt is hidden while a program runs, so it's only useful at a pause.
  At any other time it says "No program is running."
- **While debugging**, the other three are refused: "Stop the program first, with %Stop or the Stop button."
  The program stays paused.
- **Mistakes** are explained in the shell, without clearing it or losing any variables: a file that doesn't exist ("There is no file named helo.py in this workspace."), one that isn't Python, no file open, extra words, or an unknown command, which lists the four that work.
- **History:** a run, test, or debug session is added however it was started, so after clicking Run, Up and then Enter runs the program again.
  As now, the same command twice in a row is kept once.
  `%Stop` isn't added, so that after stopping, Up gives `%Debug main.py`.
- **A hidden editor** stays hidden for `%Run` and `%Test`, as it does with the keys.
  Debug always shows it, since that's where the current line is.

**Limits to document:** Step runs these without going inside, because Skulpt can't pause there: `__str__`, `__eq__`, `__add__`, `__lt__`, a `sorted()` key, and the body of a class.
An `except` line isn't highlighted, only the lines inside it.

## Commits

Chris reviews each one before it's made.
Each includes its tests, docs, **?** help, `python build.py` output, and changelog line.
Nothing is staged, and nothing is pushed without being asked.

### 1. Fix generators with a parameter called `name`

These bugs are in the released version, and I found them while testing.
`def g(name): yield name` is a `NameError`, and so is any other parameter whose name Skulpt changes (Ex: `length`).
A parameter that a comprehension or an inner function uses is an error, too.
Fix them in `app/fixes.js` first, since the debugger reads the same variables.
This commit also adds this plan as `plans/plan07.md`.

### 2. Combine Run and Stop, and reorder the buttons

- **`app/ide.html`, `app/ide.css`:** Run, Test, and later Debug.
  Remove `#stop-button`.
  Give the Run button a fixed width, so nothing moves when its label changes.
- **`app/ide.js`:** one `drawButtons()` sets the labels, titles, and `disabled`.
  Now `drawFiles()` disables Run for a file that isn't Python, which would also disable Stop.
  For a shell command, change to Stop only after 0.1 seconds, so it doesn't flicker.
  Add `F6`.
- **`tests/check_ide.mjs`:** `idle()` and about 6 other places use `#stop-button`.

### 3. `%Run` and `%Test` in the shell

All in `app/ide.js`, and useful even without the debugger:

- `runFile()` and `testFile()` take a file name, so the buttons, keys, and commands share the same code.
- The shell's `onEnter` sends anything that starts with `%` to a new `runCommand()`, which checks it and reports mistakes.
  No Python statement starts with `%`, so nothing else changes.
  File names go through `fullName()`.
- Move the code that adds to `space.history` into a function that both use.
- Add the commands to `docs/ide.md` and the **?** help.

`%Debug` and `%Stop` are added in commit 5, from the same list of commands.

### 4. Pausing and stepping in `app/session.js`

No page code, so it's tested in Node.

- **Compiling:** wrap `Sk.compile` to set `Sk.debugging` only for the student's files during a debug run.
  Library modules and ordinary runs don't change.
- **Loops:** Skulpt pauses after a `for` loop assigns its variable, which is a line too late.
  In the compiled code, replace `Sk.abstr.iternext(` after `/* --- for start --- */` with a function that pauses first.
  Ignore a loop's pause if it's in the same place, at the same depth, as the last one.
- **`debug(name, onPause)`** is like `run()`.
  `drive()` recognizes a pause (`Sk.debug` or `Sk.delay`), sets `main`, calls `onPause({ file, line })`, and waits for **`step()`** or Stop.
- **`Sk.breakpoints`** must always be set, since Skulpt's default pauses everywhere.
  It returns false for skipped lines, and while shell code or a `__repr__` runs.
- **Locals** come from the innermost paused function: `$tmps`, `$tmps.$free`, `$cell`, and `$loc`.
  Names go through `plainName()`, and values through `preview()`.
  Leave out any that contain `$` or have no value yet.
- **`shell(code)`** while paused runs with a `Proxy` over those four places and then the file's globals, and doesn't end the program.
  New names go in `$loc`, which lasts as long as the call.
- **`globals()`** takes the paused file's module instead of always using `main`.
  Add **`locals()`** and **`isPaused()`**.

### 5. The debugger in the page

- **`app/ide.html`, `app/ide.css`, `app/style.css`:** the Debug button, the Locals section, and a `current-line` color for both themes, added to `tests/test_contrast.py`.
  In the phone's ☰ menu, Globals opens both panes.
- **`app/common.js`:** `markLine()`, beside `markError()`.
- **`app/ide.js`:**
  - `debugFile()` uses `execute()`.
    When paused, a shell command must skip `execute()`, which would stop the program.
  - Add `%Debug` and `%Stop` to `runCommand()`, and refuse the other commands while paused.
  - `drawGlobals()` shares its code for rows with a new `drawLocals()`.
  - Dim the panes and hide the prompt only if a step takes over 0.1 seconds, so stepping doesn't flicker or lose focus.
- **Docs:** `docs/ide.md` (the "no debugger" decision, and the limits above), `docs/internals.md`, `README.md`, `TODO.md`, and the **?** help.

## Left out

- Editing while debugging, and changing the size of Locals.
- Debugging tests with the Test button.
  A student can call the test at the bottom of the file and use Debug.
- Showing the value that a function returns, or the attributes of an object.
  `self` looks like `<Dog object>`, as in Globals, but `self.name` works in the shell.

## Verification

- **`tests/test_ide.py`:** compare the lines that Step visits with real Python, using `sys.settrace`, for loops, recursion, closures, generators, `try`, `with`, and imports, allowing for the limits above.
  Also test:
  - locals, and changing them from the shell (parameters, closures, generators, and names like `name`)
  - shell errors, and Stop while paused, during `input()`, and during a shell command
  - an ordinary run after a debug run, and calling the debugged functions from the shell afterward
- **`tests/check_ide.mjs`:** the buttons and all six keys, the highlight moving to `helper.py` and back, Locals appearing and disappearing, the read-only editor, double clicks, and the toolbar on phones 360 and 412 pixels wide.
  Also the shell's commands: each one with and without a name, each mistake, being refused while paused, `%Stop`, and Up and then Enter after clicking Run.
  Existing checks of the history may need updating, since runs are now in it.
- **All checks:** `ruff check .`, `pytest`, `check_browser.mjs`, and `check_ide.mjs`.
- **Homework:** run the scripts in `~/pytrail-hw` again.
  Run's results must not change, and stepping to the end of each solution must give the same output as Run.
- **By hand:** `python -m http.server -d app`, then step through a program with an imported file.
  Check that `F6` and `F7` work in Chrome and Firefox, which have their own uses for them.
