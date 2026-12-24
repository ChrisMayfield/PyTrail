# PyTrail: internals

How the app's code is organized, and how it runs Python.

## Inside the app

- `common.js` has what the app's pages share: `$`, `esc`, and `inline`, `makeEditor()` (CodeMirror with PyTrail's
  settings), `download()`, `closeFromBackdrop()` for dialogs, Indy's picture, and the light/dark button. It loads
  before `app.js` or `ide.js`.
- `CHAPTERS` (from `levels.js`) is flattened into `LEVELS`, with `BY_ID` for lookups by id.
- The light/dark choice, if the student made one, is `"light"` or `"dark"` in `localStorage` under
  `pytrail-theme`; a tiny script in `index.html` applies it before the page is drawn. Reset
  progress removes it too.
- Progress is one JSON object in `localStorage` under the key `pytrail`. It has `install` (a
  random id for the browser), `student`, `current` (the level last opened), `days` (dates with activity),
  `active_ms`, and `levels`: one record per level opened, with `first_seen`, `finished`, `result`
  (`"solved"`, `"shown"`, or null), `hint`, `shown`, `active_ms`, `tries`, `misses` (different wrong
  answers, for Show me), `pasted` (see Pastes below), the last 20 `attempts`, a `draft` of the answer on
  the level's screen with `draftType`, the type of level it was saved for (the progress file carries the
  draft, so loading it restores the answers), and `load` if the record came from a loaded file. `loads` lists those files' sources, `emails` the history of the
  email (`setStudent()` records each change), and `asked` whether the Progress dialog has asked for a name
  and email (it does once, after `ASK_AFTER` finished levels). See [grading.md](grading.md#the-progress-file).
- **Active time** grows by a second whenever the tab is visible and focused and the student has typed,
  clicked, or scrolled in the last 60 seconds.
- **Routes** are hashes: `#/start`, `#/toolbox`, `#/changelog` (What's new), and `#/level/<id>`.
- Each type of level has a "workspace" function (`writeSpace`, `fillSpace`, `predictSpace`, `clickSpace`,
  `chooseSpace`; a Predict level with a trace table uses `traceSpace`) that draws it and returns `check()`, `answer()` (the text recorded in an attempt), and
  `reveal()` (for Show me), plus `state()`, `restore()`, and `blank` for the Clear button; each calls
  `edited()` when the student changes the answer. `doCheck()` records attempts and results, and
  `showFeedback()` shows them.
- Constants at the top of `app.js`: `SALT` (must match the autograder), `SHOW_AFTER`, `ASK_AFTER`,
  `IDLE_MS`, `MAX_ATTEMPTS`, `MAX_ANSWER`, `WIDE_CHARS`, and `FORMAT`, the version of the saved progress
  (now 2; see `unaliasLoads()`). `migrate()` brings saved progress up to date when it is loaded: it fills
  in any missing fields and moves the records of renamed levels to their new ids (from each level's
  `formerly`). A change to the saved format adds a step there and raises `FORMAT`. A saved draft is
  discarded if its level has changed type, and ignored where it no longer fits (Ex: fewer blanks).
- **Pastes:** `countPasted()` adds up the characters (not spaces) pasted or dropped into an unfinished
  level's answer, and any single edit that adds `TYPED_AT_ONCE` (20) or more at once, which is how a phone
  keyboard's clipboard inserts text, with no paste event. The autograder flags levels answered mostly by
  pasting ([grading.md](grading.md#the-autograder)).
- **Versions:** the app has three, which change for different reasons. `APP_VERSION` (Ex: `1.4.0`) is
  the newest release in `CHANGELOG.md`, which `build.py` copies into `levels.js` along with the changelog
  as HTML (`CHANGELOG`) for the "What's new" page; it's for people. `FORMAT` (above) is the version of the
  saved progress, and changes only when `migrate()` needs a new step. And `build.py` gives the levels a
  version, as `LEVELS_VERSION` in `levels.js` and `version` in `grader/levels.json`. It's a hash of the autograder's list of levels (each one's id, title, chapter,
  week, type, starter code, and former ids), so it changes when what is scored changes, but not for a
  change to a lesson, hint, solution, or check. It also adds a hash
  of each file to its link in each page (`PAGES` in `build.py`) (`app.js?v=...`), so that browsers load the new version after a
  change instead of a cached one; run `python build.py` after changing a script or
  stylesheet (`pytest` checks).
- **CodeMirror on phones** uses its default input for phones, which edits a `contenteditable` element
  instead of a hidden textarea. On Android, Chrome's "Select all" (from the long-press menu) shows the code
  highlighted but doesn't change the page's selection, so CodeMirror never sees it: Backspace deletes one
  character, and typing adds to the end. Nothing in the page can see that selection, so the Clear button is
  the way around it. CodeMirror's textarea input does handle "Select all", but on a phone it weakens the
  keyboard's suggestions and loses long-press selection of a word, so the app keeps the default.
- External libraries, pinned: CodeMirror 5.65.16 from cdnjs (in `index.html`), and Skulpt 1.2.0 from
  jsDelivr (loaded by `python.js` on first use).

## Python in the browser

`python.js` wraps Skulpt 1.2.0. Every run starts with three hidden lines that install the app's own
`open()` and `FileNotFoundError` (line numbers in error messages are adjusted to match the student's
code), and the app adds these modules to Skulpt's library:

- `_check`: `expect` and `printed`, for checks.
- `_open`: in-memory files. Skulpt can't write files, and in a browser its own `open()` reads from the
  web page, so all reading and writing (modes `r`, `w`, and `a`) goes through the app.
- `sys`: Skulpt's own, plus the `exit()` it lacks.
- `json`: `loads` and `load`, using the browser's `JSON.parse`. Skulpt has no `json` module.
- `csv`: only `reader` (with `delimiter`), written in Python, for files with one line per row (a quoted
  field can hold commas and `""`, but not a newline). `test_levels.py` checks that it prints the same rows
  as Python's.
- `pytest`: `approx`, `raises`, `fail`, and `mark.parametrize`, since Skulpt has no `pytest`. The levels use
  only `approx`, and run asserts directly rather than through a test runner.
- `_tests`: helpers for the IDE's test runner (see [Whole programs](#whole-programs)).

Before running the code, `check()` applies the level's `require` and `forbid`, and `boolIf()` rejects an if
statement that returns `True` or `False` where the condition itself could be returned (see
[levels.md](levels.md)). A program may call `exit()`, but not where a check's asserts run after it, since they
would be skipped.

Skulpt's other gaps, which levels avoid:

- No `nonlocal`, `help()`, `eval()`, `OSError`, `csv.DictReader`, or `f"{x=}"`.
- Some floats print differently from CPython: `0.1 + 0.2` shows `0.3`, and `round(2.675, 2)` gives
  `2.68`. Predict answers come from real Python, so they're right, but Write checks shouldn't depend on
  such values.
- Its syntax error messages are vague ("bad input"), so the app reports `SyntaxError on line N` with its
  own hint instead.

A variable annotation with a subscript, such as `counts: dict[str, int] = {}`, fails in Skulpt, so
`allowSubscripts()` in `python.js` makes `dict[str, int]` mean the same as `dict` (and so on for `list`,
`set`, and `tuple`).

`python.js` also fixes three bugs in Skulpt:

- `fixCompiled()`: Skulpt pauses a running program every 100 ms so the page can respond, and a function that
  was paused could lose its return value, with no error. Also, an error that passed through a `with` or `try`
  statement was listed twice in the traceback.
- `scopeComprehensions()`: a list, set, or dict comprehension changed any variable outside it that had the
  same name. Its variables are now renamed after the program is parsed.

Code runs with a 3-second time limit and stops after 500 lines of output, so infinite loops are caught.

## Whole programs

`session.js` runs whole programs for the IDE. `createSession()` returns `run(name)`, `test(name)`,
`shell(code)`, `stop()`, and `globals()`. It has no page code, so `test_ide.py` can run it in Node and compare
it with real Python. It differs from `Py.run()`, which the levels use:

- **No time limit.** `drive()` waits whenever Skulpt pauses the program (for `input()`, `sleep()`, or every
  100 ms), and Stop abandons the program there. Skulpt can't pause code that it calls itself, such as
  `__str__` or a sort key, so a loop that never ends there is an error after 5 seconds (`BLOCKED_MS`).
- **The shell** runs its code with the main module's own dictionary of variables (`$d`), which exists even
  if the program crashed. Skulpt's `retainGlobals` setting isn't used, since it mixes the variables of
  imported files into the program's.
- **Open files:** a file's text is saved when it is closed or flushed, and `guard()` saves the rest (`save_all()` in
  `_open`) however the code ends. Opening a file first saves what was written to that name, because Python closes a
  file once nothing refers to it (Ex: when a function returns), and Skulpt can't tell when that is.
- **Built-ins:** `open()`, `FileNotFoundError`, `OSError`, and `ModuleNotFoundError` are added to Skulpt's
  built-ins, so files that the program imports have them too, and there are no hidden lines in front.
- **Errors** come with a traceback in Python's order, as data for the page to show, and a hint.
- **Tests:** `test(name)` runs a file's tests as pytest does, with no fixtures or plugins. To show what an
  assert compared, `rewriteAsserts()` changes the parsed file so that `assert a == b` calls a helper that
  remembers both values. Any error fails the test, and an error while loading the file is reported the same way,
  but then no tests run. What a test prints is kept, and shown only if it fails, and `input()` is an error.
- **Globals:** `globals()` groups the main module's names for the Globals pane. Skulpt doesn't record where a
  name came from, so the `from ... import` lines are found in the code, and a name counts as imported only
  while it still has the module's value. Showing a value may call a student's `__repr__`, so its output is
  hidden and it has 0.2 seconds; long values are cut off (`MAX_VALUE`). Skulpt doesn't keep type hints either,
  so `functionHeaders()` finds each function's signature in the code.

## Inside the IDE

See [ide.md](ide.md) for how it works for students.

`ide.html` is a page of its own, which doesn't load the levels or read their progress. `ide.js` has:

- **Saved files**, in `localStorage`. `pytrail-ide` has the `format` (`FORMAT`), the list of workspaces
  (`spaces`, each with an `id` and a `name`), the `current` one, and the sizes of any `panes`
  that were changed (`resetLayout()` forgets them).
  `pytrail-ide:<id>` has one workspace: its `files` (each name and its text), open `tabs`, the `active` file,
  `cursors`, and shell `history`. It's saved half a second after a change, before each run, and when the page
  is hidden or closed. Nothing is saved past `MAX_SAVED` characters, since the levels' progress shares the
  browser's limit of about 5 MB. `save()` returns whether it worked, so that closing the page or switching
  workspaces can ask first if work would be lost.
- **Two browser tabs:** when one saves, a `storage` event updates the other, so neither overwrites the
  other's work with an old copy. Each keeps its own current workspace and open files, and moves to another
  workspace if its own is deleted.
- **Workspaces:** `switchTo()` stops the program, saves, and replaces the contents of `files`, which is always
  the same object, since the session reads and writes it. A new workspace has no files, except the one
  made on the first visit (`FIRST_SPACE`).
- **Moving files:** Open and drag and drop accept only text (`openFromComputer()`), and change names to ones
  that could be typed in the IDE. `makeZip()` writes a zip without compression, so it needs no library.
- **The editor:** one CodeMirror with a document (`docs`) for each open file, which keeps its own undo history.
- **The shell:** output is collected and drawn every `DRAW_MS`, and only the last `MAX_LINES` lines are kept (and
  the first `MAX_WIDTH` characters of each), so a program that prints forever doesn't slow the page down. `needsMore()` decides whether Enter runs a
  command or starts a new line.
- **Stop and Reset:** Stop ends the code that is running and keeps its variables, so it's enabled only while
  something runs. Reset (`resetShell()`) also clears the shell and the variables. There is no button to clear
  only the text, since an empty shell with old variables would be confusing.
