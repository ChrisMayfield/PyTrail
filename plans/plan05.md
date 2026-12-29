# PyTrail: plan for the IDE

**Status:** done, on the `pytrail-ide` branch, with each commit reviewed before it was made, and released as
1.6.0. These changes were made along the way:

- Bugs that also affected the levels were fixed: in Skulpt, functions that paused lost their return value, and
  a comprehension could change another variable of the same name; in PyTrail's `open()`, a closed file could
  still be used.
- Run and Test clear the shell first, what a student types for `input()` is blue, and tabs can be dragged.
- Only the first workspace starts with a `main.py`. Opening a file always asks before replacing another.
- New and Open moved to the toolbar, and the workspace menu to the Files pane. The Globals pane is the full
  height.
- Reset replaced the shell's Clear button, and Reset layout was added to the help.
- An error while loading a file of tests is reported as a failure, with the values that an assert compared.
- The page isn't marked "beta".
- The browser checks for the IDE are in their own file, `tests/check_ide.mjs`.

See [ide.md](../docs/ide.md) for how it works now.

## Context

PyTrail's editor and interpreter only run short answers to levels. Students also need a place to write whole
programs: during quizzes and exams, and on Chromebooks, which can't run Thonny. Version 1.6 adds a simple,
Thonny-like IDE as a separate page, so that people can test it while 2.0 is built in other sessions.

**Settled so far:** Skulpt and CodeMirror stay. Files live in `localStorage`, in flat, named **workspaces**
(Ex: one per week, assignment, or quiz) with no folders or packages. Students can download one file or a
whole workspace as a zip. Exam support (hiding other work or links) waits for a later version.

## What students see

A new page, **pytrail.org/ide** (`app/ide.html`), linked from PyTrail's header and start page.

```
┌───────────────────────────────────────────────────────────────────────┐
│ Indy PyTrail IDE  [Week 5 ▾]   ▶ Run  ■ Stop  ✓ Test    Saved   ? ☾   │
├────────────┬───────────────────────────────────────┬──────────────────┤
│ FILES    + │ main.py ×  test_main.py ×             │ GLOBALS          │
│ main.py  ⋮ │ 1  def double(n):                     │ Variables        │
│ test_ma… ⋮ │ 2      return 2 * n                   │   x      5       │
│ data.csv ⋮ │ 3                                     │ Functions        │
│            │ 4  x = 5                              │   double(n)      │
│            │ 5  name = input("What's your name? ") │ Imported         │
│            │                                       │   math           │
│            ├───────────────────────────────────────┴──────────────────┤
│ Open…      │ SHELL                                              Clear │
│ Download   │ >>> %Run main.py                                         │
│            │ What's your name? Ada                                    │
│            │ >>> double(x)                                            │
│            │ 10                                                       │
└────────────┴──────────────────────────────────────────────────────────┘
```

- **Workspaces:** the menu switches, creates, renames, and deletes them. Deleting asks first. The first visit
  creates "My files" with an empty `main.py`.
- **Files:** new, rename, delete, download, and Open (several files from the computer, or drag and drop).
  Text files such as `.csv`, `.txt`, and `.json` sit beside the code. Files that a program writes appear here.
- **Editor:** tabs, with separate undo for each file. `Ctrl+/` comments out lines.
- **Run** (`F5` or `Ctrl+Enter`, since Chromebooks have no F keys): saves, clears the old variables, and runs
  the current file. There is no time limit; **Stop** ends an infinite loop.
- **Shell:** works before any program has run, and shares the program's variables and functions afterward,
  even if it crashed or was stopped. It echoes expressions, accepts multi-line blocks, and recalls history
  with ↑ and ↓. `input()` is typed here too.
- **Errors:** a traceback with every file and line, each a link to that line, then PyTrail's plain-language
  hint.
- **Globals:** the names that exist after the program ends, updated after each run and shell command. A section
  appears only when it has something in it:
  - **Variables:** each name and value, with the type as a tooltip. This comes first, since it's used most.
  - **Functions:** those defined in the program, with their parameters (Ex: `double(n)`). Classes, if any,
    get their own section.
  - **Imported:** modules, and names from `from ... import` (Ex: `sqrt`, from `math`).

  The pane is called Globals because, without a debugger, it can't show a function's local variables. That
  matches the vocabulary of the `local-global` level. Before the first run, it says "Run your program to see
  the names it creates."
- **Test:** runs the `test_` functions in the current file only, just as Run runs only the current file. If it
  has none, the shell says so and explains how to name a test. Otherwise, the shell shows ✓ or ✗ for each test, why it failed (Ex: `assert 6 == 8`), and the totals.
- **Saving:** half a second after typing stops, and on Run, `Ctrl+S`, switching files, and leaving the page.
  Reopening restores the workspace, tabs, cursors, scrolling, pane sizes, and shell history. As in Thonny,
  the running program, its variables, and the shell's output are not restored.
- **Small screens:** Files and Globals collapse behind buttons. It works on a phone, but is designed for
  laptops.

**Left out of 1.6:** a debugger, packages, folders, turtle and other graphics, find and replace, linting,
sharing, accounts, and exam mode.

## What I tested

I ran Skulpt 1.2.0 in Node, in memory. No files were changed.

| Need | Result |
| --- | --- |
| Shell linked to the program | Works, even after a crash. Skulpt's own `retainGlobals` leaks names from imported modules, so shell code will run directly in the main module's namespace instead. |
| `input()` that waits for typing | Works. The time spent waiting counts toward Skulpt's time limit, another reason to have none. |
| Stopping an infinite loop | Works, even inside a bare `except:`. |
| Importing the student's other files | Works, with the right file and line in errors. |
| `scores: dict[str, int] = {}` | Fails today; a small patch fixed it. |
| Speed | A loop of 1,000,000 additions took about 0.4 seconds. |

**Limits that remain:** no `match`, `:=`, `eval()`, `dataclasses`, `typing`, or `csv.DictReader`; syntax errors
are vague; and some floats print differently (`0.1 + 0.2` shows `0.3`). The **?** help will list these. One huge
operation (Ex: `"x" * 10**9`) can still freeze the page, but the code is saved before each run.

## Implementation

### 1. Share code with the levels (its own commit, no change in behavior)

- New `app/common.js`: move `makeEditor`, `unindent`, the theme button, `INDY`, `$`, `esc`, and `download`
  out of `app/app.js`. `makeEditor` takes an `onEnter` option instead of calling `doCheck` itself.
- `build.py`: stamp the `?v=` hashes in both pages, not just `INDEX`. Extend the matching test in
  `tests/test_levels.py`.

This is the main overlap with the 2.0 work, so it should reach `main` before those sessions change `app.js`.

### 2. Run programs: new `app/session.js`

This has no page code, so Node can test it. It reuses `Py.load()` and the modules in `app/python.js`.

- `createSession({ files, onOutput, onInput, onFileWrite })` returns `run(name)`, `shell(code)`, `test(name)`,
  `stop()`, and `globals()` (grouped into the pane's sections).
- `open` and `FileNotFoundError` become builtins for a session, so imported files get them too and there are no
  hidden lines to subtract from line numbers.
- Shell code is compiled with `Sk.compile` and called with the main module's `$d`. Code that compiles inside
  parentheses is an expression, so its `repr` is printed unless it is `None`.
- Each run has its own token. Stop cancels a waiting `input()` or `sleep()`, and the old run can't resume.
- In `python.js`: allow subscripts on `list`, `dict`, `set`, and `tuple` in annotations, and split the general
  hints in `explain()` from the wording about levels.

### 3. Tests in the style of pytest

- Extend `PYTEST_PY` in `python.js`: keep `approx`, and add `raises` (with `match`) and
  `mark.parametrize`. No fixtures, plugins, or `pytest.main()`.
- The runner imports the test file, so `if __name__ == "__main__":` doesn't run, and calls each test
  separately.
- To show both values, one-line asserts that compare two things are rewritten before running, keeping their
  line numbers. Any other assert still passes or fails correctly, but shows only its source line.

### 4. The page: `app/ide.html`, `app/ide.css`, `app/ide.js`

- One CodeMirror instance, with a `Doc` per file. The colors come from `style.css`, so both themes work.
- **Storage:** `pytrail-ide` holds the format version, the list of workspaces, the current one, and pane sizes.
  `pytrail-ide:<id>` holds one workspace: files, tabs, cursors, and shell history. Student progress
  (`pytrail`) and `SALT` aren't touched.
- **Storage limits:** the browser allows about 5 MB, shared with level progress. The IDE stops at 2 MB with a
  clear message, so a runaway program can't keep progress from saving. A failed save shows "Not saved".
- **Two browser tabs:** a `storage` event reloads a workspace changed in another tab, so an old copy doesn't
  overwrite newer work.
- **Shell output:** drawn in batches, keeping the last 2,000 lines, so an endless `print` loop stays
  responsive.
- **File names:** letters, digits, `_`, `-`, and `.`, with `.py` added if there's no extension. A name that
  hides a module (Ex: `random.py`) gets a warning.
- **Zip:** a small uncompressed zip writer.
- **Reset progress** (in `app.js`) keeps IDE files, and its message will say so.

### 5. Docs and release

- New `docs/ide.md`; updates to `README.md`, `CLAUDE.md`, `docs/internals.md`, and `docs/design.md`; and this
  plan saved as `plans/plan05.md`, like the earlier ones.
- `CHANGELOG.md`: lines under `[Unreleased]`, moved to `[1.6.0]` when you decide to release. The IDE is marked
  "beta" on the page and in the changelog.

## Commits and review

**Chris reviews and approves each commit before it is made.** For each one, I will:

1. Make the change, with its tests and docs, and run the checks that apply.
2. Stop with the changes uncommitted, and give a summary, the test results, what to try by hand, and the
   proposed commit message.
3. Commit only after approval, and start the next one only after that. Approval covers that commit alone.

I won't push unless asked, since each push to `main` publishes the site.

| # | Commit | Try it by |
| --- | --- | --- |
| 1 | Move shared code to `common.js`; stamp hashes in more than one page | using the levels as usual; nothing should change |
| 2 | Add `session.js`: run, shell, `input()`, Stop, files, and tracebacks, with Node tests | reading the tests; there's no page yet |
| 3 | Add the IDE page: editor, tabs, Run, Stop, and shell, with files saved in one workspace | writing and running programs at `/ide.html` |
| 4 | Add workspaces, Open, downloads, and the zip | switching workspaces, and moving files in and out |
| 5 | Add the Globals pane | running programs with variables, functions, and imports |
| 6 | Add Test, with `raises`, `parametrize`, and assert details | running passing and failing tests |
| 7 | Link to the IDE from PyTrail, and finish the docs and changelog | reading the docs, and a last full check |

Until commit 7, nothing links to the page, so pushing earlier commits wouldn't show students unfinished work.
Each commit includes the browser checks for what it adds. When approved to start, I'll also save this review
preference to memory, so that later sessions follow it.

## Verification

- **New `tests/test_ide.py` and `tests/check_ide.js`** (Skulpt in Node): shell state after success, a crash, and
  Stop; `input()`; imports; reading and writing files; tracebacks; and passing, failing, and crashing tests.
  Sample programs must print the same output as real Python, and sample test files must get the same results as
  real pytest.
- **`tests/check_browser.mjs`**, new IDE section: type a program, run it, answer `input()`, use the shell, stop a
  loop, and run tests; reload and compare the restored state; switch workspaces; check the zip with Python's
  `zipfile`; and confirm that level progress is unchanged.
- **`tests/test_contrast.py`**: add the new color pairs, such as error text on the shell's background.
- Run `python build.py`, `pytest`, `ruff check .`, and `node tests/check_browser.mjs`, then try the page by hand
  in both themes and at Chromebook size (1366 × 768).

## Decisions from review

- The right pane has sections for variables, functions, and imports, instead of only variables.
- Test runs only the current file's tests.
- The name is "PyTrail IDE", at `/ide`.
- Every commit is reviewed and approved before it is made.
- Hosting CodeMirror, Skulpt, and the fonts on pytrail.org is left for later. Exams rely mainly on screen
  recording and proctoring, not a lockdown browser.
