# PyTrail: internals

How the app's code is organized, and how it runs Python.
[development.md](development.md#files) lists the files.

## Inside the app

- `common.js` has what the app's pages share: `$`, `esc`, `inline`, and `plural`, `makeEditor()` (CodeMirror with PyTrail's settings), `download()`, `ask()` and `closeFromBackdrop()` for dialogs, Indy's picture, `openMenu()` for menus, the account menu, the theme, the status of syncing (`drawSync()`), and `countBrowser()` (see below).
  It loads before `app.js` or `ide.js`.
- **Labs** are in `LABS` (from `labs.js`), which both pages load.
  The links between a lab's instructions and its workspace have a named `target`, and each page sets its `window.name` to match, so that they return to the same tabs.
  This works only if one of the tabs opened the other, since a browser doesn't let a page find or show an unrelated tab.
- `CHAPTERS` (from `levels.js`) is flattened into `LEVELS`, with `BY_ID` for lookups by id.
- The light/dark choice, if the student made one, is `"light"` or `"dark"` in `localStorage` under `pytrail-theme`; a tiny script in each page applies it before the page is drawn.
- Progress is one JSON object in `localStorage` under the key `pytrail`.
  It has `install` (a random id for the browser), `student`, `current` (the level last opened), `days` (dates with activity), `active_ms`, and `levels`: one record per level opened, with `first_seen`, `finished`, `result` (`"solved"`, `"shown"`, or null), `hint`, `shown`, `active_ms`, `tries`, `misses` (different wrong answers, for Show me), `pasted` (see Pastes below), the last 20 `attempts`, a `draft` of the answer on the level's screen with `draft_at`, when it was last edited, and `draftType`, the type of level it was saved for (the progress file carries the draft, so uploading it restores the answers), and `load` if the record came from an uploaded file.
  `loads` lists those files' sources, `emails` the history of the email (`setStudent()` records each change), `account` the id of the Google account that the progress belongs to, or an empty string, and `asked` whether the student has been to Your data, or has seen the message about it (`remindOnce()`, after `ASK_AFTER` finished levels).
  See [grading.md](grading.md#the-progress-file).
- **Saving:** `save()` runs right after most changes, half a second after the last key while an answer is being typed (`saveSoon()`), and every 10 seconds while the clock is running.
- **Two browser tabs:** when one saves, a `storage` event tells the others, and `mergeStored()` merges what was saved into their own progress.
  `save()` also merges first if `localStorage` has something that this page didn't write, in case the event hasn't arrived.
  If the answer on the screen changed in the other tab, the level is drawn again.
  If the other tab signed in or out (its `account` is different), this one shows that progress instead of merging.
  Erasing the level progress saves fresh progress with the time in `erased`, so that other tabs drop what they had.
- **Merging:** `mergeProgress()` in `sync.js` gives the same result in either order, and merging again changes nothing.
  For each level, solved is better than shown, which is better than unfinished; then the earlier finish is better, or for an unfinished level, more attempts.
  The better record is kept whole, except that the answer on the screen is the one that was edited last, so use `setDraft()` to change a draft.
- **Merging the IDE's files:** `mergeSpaces()` in `sync.js` is for syncing with Google Drive (see [sync.md](sync.md)), and `mergeIde()` in `storage.js` uses it to change what is saved.
  It compares two copies with the last one that both had, of which `baseOf()` keeps only a hash of each file.
  A file that changed in one place is replaced, renamed, or deleted in the other, and a file that changed in both keeps this browser's version, with the other one in a copy such as `trip_copy.py`.
  If the last copy isn't known, nothing is deleted.
  Unlike with progress, the order matters, since it decides which version keeps the name.
- **Erasing the IDE's files or layout** is done by the levels page (`eraseIde()` in `storage.js`).
  An open IDE tab ignores removals, so the new list of workspaces, with one that is empty, is what makes it switch, and `panes` is null if the layout was reset.
- **Active time** grows by a second whenever the tab is visible and focused and the student has typed, clicked, or scrolled in the last 60 seconds.
  It doesn't grow on a lab's page, or in the IDE, which has no clock.
- **Links back:** `route()` keeps the last page that wasn't Your data or What's new in `backTo`, for the Back button beside the title of those two (`backLink()`).
  A student who comes from the IDE is recognized by `document.referrer`.
- **Name and email:** the fields are on Your data and in the message from `remindOnce()`, and `askStudent()` moves them into a dialog and back, so that the page never has two with the same id.
- **Routes** are hashes: `#/start`, `#/toolbox`, `#/changelog` (What's new), `#/data` (Your data), `#/level/<id>`, and `#/lab/<id>`.
- Each type of level has a "workspace" function (`writeSpace`, `fillSpace`, `predictSpace`, `clickSpace`, `chooseSpace`, `arrangeSpace`; a Predict level with a trace table uses `traceSpace`, and one with a list of expressions uses `itemsSpace`) that draws it and returns `check()`, `answer()` (the text recorded in an attempt), and `reveal()` (for Show me), plus `state()`, `restore()`, and `blank` for the Clear button; each calls `edited()` when the student changes the answer.
  The ones with boxes to type in (Fill, trace tables, and lists of expressions) share `boxSpace()`, which saves, restores, and grades the boxes.
  `doCheck()` records attempts and results, and `showFeedback()` shows them.
- **Arrange levels:** `build.py` writes the mixed-up lines as `pieces`, without indentation, and the number of `extras`.
  The draft is the lines placed so far, as they would be typed, so it doesn't depend on the order of `pieces`.
  `placeLines()` matches a draft with the pieces, and returns null if a line isn't one of them, such as in an answer from when the level was a Write level.
  An attempt has the whole program, with the starter code.
  Dragging uses pointer events, since the browser's own drag and drop would count as a paste.
- Constants at the top of `app.js`: `SALT` (must match the autograder), `SHOW_AFTER`, `ASK_AFTER`, `SAVE_MS`, `IDLE_MS`, `WIDE_TOOL`, `MAX_ATTEMPTS`, `MAX_ANSWER`, `WIDE_CHARS`, and `FORMAT`, the version of the saved progress (now 3).
  `migrate()` brings saved progress up to date when it is loaded: it fills in any missing fields and moves the records of renamed levels to their new ids (from each level's `formerly`).
  A change to the saved format adds a step there and raises `FORMAT`.
  Format 2 undid a rewrite of emails (see `unaliasLoads()`), and format 3 added the times that merging needs: `draft_at`, `student_at`, `current_at`, and `erased`, all in milliseconds.
  A saved draft is discarded if its level has changed type (the rest of the record stays), and ignored where it no longer fits (Ex: fewer blanks).
- **Pastes:** `countPasted()` adds up a level's `pasted` characters (see [grading.md](grading.md#the-progress-file)).
  An edit that adds `TYPED_AT_ONCE` characters or more counts as a paste.
- **Versions:** the app has three, which change for different reasons.
  `APP_VERSION` (Ex: `1.4.0`) is the newest release in `CHANGELOG.md`, which `build.py` writes in each page as the body's `data-version`, and `common.js` reads; it's for people.
  (The changelog itself goes in `levels.js` as HTML, as `CHANGELOG`, for the "What's new" page.)
  `FORMAT` (above) is the version of the saved progress, and changes only when `migrate()` needs a new step.
  And `build.py` gives the levels a version, as `LEVELS_VERSION` in `levels.js` and `version` in `grader/levels.json`.
  It's a hash of the autograder's list of levels (each one's id, title, chapter, type, starter code, and former ids), so it changes when what is scored changes, but not for a change to a lesson, hint, solution, or check.
- **Cached files:** `build.py` also adds a hash of each script and stylesheet to its link in each page (Ex: `app.js?v=...`), so that browsers load the new version after a change.
  Run it after changing one (`pytest` checks).
- **CodeMirror on phones** uses its default input for phones, which edits a `contenteditable` element instead of a hidden textarea.
  On Android, Chrome's "Select all" (from the long-press menu) shows the code highlighted but doesn't change the page's selection, so CodeMirror never sees it: Backspace deletes one character, and typing adds to the end.
  Nothing in the page can see that selection, so the Clear button is the way around it.
  CodeMirror's textarea input does handle "Select all", but on a phone it weakens the keyboard's suggestions and loses long-press selection of a word, so the app keeps the default.
- External libraries, pinned: CodeMirror 5.65.16 from cdnjs (in both pages), and Skulpt 1.2.0 from jsDelivr (loaded by `python.js` when the page opens).
  Each has an `integrity` hash, so that the browser refuses a file that has changed; update the hash along with the version.
  Google's sign-in library can't have one, since Google changes it.
  Both pages and `privacy.html` also load GoatCounter, which counts visits to pytrail.org.
  `goatcounter.js` is a copy of <https://gc.zgo.at/count.js> from January 2027, since its newest fixed version (v5) doesn't have `no_session` (see below).
- **Files from other people:** a student may upload a progress file that someone edited, or run a program that someone else wrote.
  Any JavaScript in them could read the student's work and the key for Google Drive, so:
  - `importData()` uses only values of the right kind, since anyone can compute the checksum.
    Use `esc()` or `inline()` for any text that goes in the page's HTML.
  - `blockJavaScript()` in `modules.js` removes the parts of Skulpt that can run JavaScript or reach the page, such as `jseval()` and the `document` module, and only `.py` files can be imported.
    Skulpt isn't a sandbox, so this covers only the ways we know of.
- **Counting browsers:** GoatCounter forgets each visitor after 8 hours, so `countBrowser()` in `common.js` also sends the event `browser-active` once in each calendar month, and saves the month as `pytrail-month` in `localStorage`.
  It sends no ids, and erasing keeps the month, so that the browser isn't counted again.
  The event has `no_session`, because GoatCounter recognizes a visitor by IP address and browser version, and would count identical computers on one school's network only once.
  `countAccount()` sends `account-new` after the first sync of a Google account that had no PyTrail files when the student signed in.
  So signing out and in again doesn't count, but an account whose files were deleted from Drive counts again.
  To read either one, set GoatCounter's dashboard to one month, since a longer range counts the same browser more than once.
- **Privacy:** `privacy.html` says what PyTrail saves and shares, so change it along with anything that is sent or loaded from another site.
  It also has the terms of use, at `privacy.html#terms`, since Google asks for a link to both before it verifies a site for signing in.

## Python in the browser

`python.js` wraps Skulpt 1.2.0.
When it loads Skulpt, `fixes.js` and `errors.js` correct some of what Skulpt gets wrong, and `modules.js` adds to its library; they apply to the levels and the IDE.
In the levels, every run starts with three hidden lines that install the app's own `open()` and `FileNotFoundError` (line numbers in error messages are adjusted to match the student's code), and `addModules()` in `modules.js` adds these to Skulpt's library:

- `_check`: `expect`, `expect_output`, and `printed`, for checks.
- `_open`: in-memory files.
  Skulpt can't write files, and in a browser its own `open()` reads from the web page, so all reading and writing (modes `r`, `w`, and `a`) goes through the app.
- `sys`: Skulpt's own, plus `exit()`, and `stderr`, which is the same as `stdout`.
- `math`: Skulpt's own, with a table of the numbers that each function allows, since it gave `nan` or infinity for some errors (Ex: `asin(2)` and `log2(0)`).
  It also adds `cbrt`, `comb`, `dist`, `isqrt`, `lcm`, `perm`, and `prod`.
- `time`: Skulpt's own, plus `perf_counter()`, `monotonic()`, and `process_time()`, which are all the same clock.
- `statistics`: averages and measures of spread, calculated exactly and rounded once, as in Python.
  `hypot()` and `dist()` share that code.
- `typing`: names for hints, so that importing them works.
  Skulpt looks for `collections.abc` in a module named `abc`, so that has the same names.
- `collections`: Skulpt's own, with Python's errors for a `namedtuple`, and a `Counter` that prints the largest counts first.
- `random`: replaces Skulpt's, whose numbers were different from Python's for the same seed.
  It's written in Python, with the same algorithms as Python's own, and `_random` has the generator, which was already the same one.
  Python hashes a seed that is a string with SHA-512, so those sequences still differ.
  `random` and `statistics` import `math` as `_math`, so that a student's `math.py` doesn't break them, and `from random import *` doesn't import `math`.
- `json`: `loads`, `load`, `dumps`, `dump`, and `JSONDecodeError`, since Skulpt has no `json` module.
  `_jsonjs` has the parser and the writer.
  The browser's `JSON.parse` won't do, because it can't tell `1.0` from `1`, changes large integers, and moves keys such as `"2"` to the front.
  `loads` has no options (Ex: `object_hook`).
- `csv`: `reader`, `writer`, `DictReader`, and `DictWriter`, written in Python.
  `Sniffer`, `QUOTE_NONE`, and dialects other than `excel` and `excel-tab` are missing.
  `writer` ends its rows with `\r\n`, as in Python, so `open()` changes that to `\n` when reading, unless it has `newline=""`.
- `pytest`: `approx`, `raises`, `fail`, and `mark.parametrize`, since Skulpt has no `pytest`.
  The levels use only `approx` and `raises`, and run asserts directly rather than through a test runner.
- `_tests`: helpers for the IDE's test runner (see [Whole programs](#whole-programs)).

Before running the code, `check()` applies the level's `require` and `forbid`, and `boolIf()` rejects an if statement that returns `True` or `False` where the condition itself could be returned (see [levels.md](levels.md)).
A program may call `exit()`, but not where a check's asserts run after it, since they would be skipped.

Levels avoid Skulpt's other gaps.
[ide.md](ide.md#what-it-cant-do) lists the ones that students may notice, and these also matter when writing levels:

- The last digit of some `math` functions (Ex: `log10()` and `sin()`) can differ, because the browser calculates them.
  Predict answers come from real Python, so they're right, but Write checks shouldn't depend on such values.
- For a syntax error, the levels say only `SyntaxError on line N`, with their own hint.
  In an Arrange level, `arrangeHint()` in `python.js` chooses the hint from Python's message.
  The IDE shows Python's message.

Skulpt can't run some type hints on variables, such as `x: str` with no value, or `x: int | None = None`.
Python doesn't run them, so `removeHints()` in `fixes.js` removes them after a program is parsed.
(Skulpt already ignores the ones in a `def` line.)
And `allowSubscripts()` makes `dict[str, int]` mean the same as `dict`, and so on for `list`, `set`, and `tuple`, so that a type can have a name (Ex: `Grid = list[list[int]]`).

`fixes.js` also fixes these bugs in Skulpt.
Some of the fixes edit each program's syntax tree after it is parsed (`changeTree()`), or the JavaScript that it is compiled to (`changeCompiled()`).

- `fixCompiled()`: Skulpt pauses a running program every 100 ms so the page can respond, and a function that was paused could lose its return value, with no error.
  Also, an error that passed through a `with` or `try` statement was listed twice in the traceback.
  And `super()` called the object's `__repr__()` or `__str__()`, which failed if it used an attribute that `__init__()` hadn't set yet, or if it called `super()` too.
- `fixJumps()`: after `break` or `continue` left a `try`, its `except` still applied, so an error later in the program went back into the loop.
  And in a `try` with a `finally`, or in a `with`, the rest of the block ran before the program left it.
- `fixIds()`: `id()` counted up from 0, and an object printed without its address.
  Now an id looks like an address, and each run starts in a new place.
  `is` and `id()` agree with each other, but equal numbers or strings are always the same object, which isn't always so in Python.
- `fixEquality()`: `!=` ignored a class's `__eq__()`, and a class with `__eq__()` but no `__hash__()` could go in a set.
- `fixGenerators()`: a generator function failed if it had a parameter with a name that JavaScript uses (Ex: `name` or `length`), or one that a comprehension or an inner function used.
- `scopeComprehensions()`: a list, set, or dict comprehension changed any variable outside it that had the same name.
  Its variables are now renamed after the program is parsed.
- `fixFloats()`: floats were shown with 16 digits, though some need 17 (`0.1 + 0.2` printed `0.3`), and exact ties rounded up instead of to the even digit.
  `floatRepr()` and `formatFloat()` replace how a float becomes text, for `print()`, f-strings, `format()`, and `%`; and `scaled()` does all of the rounding, exactly, with a `BigInt`.
  JavaScript's own `toFixed()` isn't changed, since the page uses it.
  Also, `1 // 0.1` was `10.0` instead of `9.0`.
- `fixInts()`: `&`, `|`, `^`, `~`, and `>>` were wrong past 32 bits (and for many negative numbers), `//` and `%` were wrong for large negative numbers, and `0**-1` was `0` instead of an error.
- `fixLetters()`: `isalpha()`, `title()`, and the other string methods about letters knew only A to Z, so `"Zoë".isalpha()` was `False`.
- `addStringMethods()`: `casefold`, `isdecimal`, `isidentifier`, `isprintable`, `maketrans`, `removeprefix`, `removesuffix`, and `translate`.
  `casefold` handles `ß` and Greek, but not a few rare letters.
- `fixExceptions()`: Skulpt ignored `super().__init__(message)` in a student's own exception, so `print(error)` showed the arguments that the exception was made with.
- `fixWrongErrors()`: a format for something that has none (Ex: `f"{None:.2f}"`) and `abs("a")` are a `TypeError`, as in Python, instead of a `NotImplementedError` and an error that `except` couldn't catch.
- `fixBuiltins()`: adds `vars()` with an object, and `strict=True` for `zip()`, and `exit(0)` no longer prints `0`.
- `addHelp()`: Skulpt has no `help()`, though it has the signatures and docstrings of most built-ins.
  In the IDE, the signature of a student's function comes from the code, through `Sk.pytrail.signature` (see `functionHeaders()` in `session.js`), so it has type hints.
  The levels show only the parameters.
- `fixSum()`: since Python 3.12, `sum()` keeps track of the round-off errors of floats, so `sum([0.1] * 10)` is `1.0`.

`errors.js` gives errors the names, wording, and lines that they have in Python:

- `fixTypes()` adds the exceptions that Skulpt lacks (Ex: `ModuleNotFoundError`), and corrects what the others are a kind of, so that `except LookupError` catches an `IndexError`.
- `rewordErrors()` changes the message of an error as Skulpt creates it, so that `print(error)` shows Python's wording too.
  To change more messages, add them to `MESSAGES`.
  An error that a program creates is left alone, and so are the messages of `assert` and `sys.exit()`.
- `describeValues()` does the same for messages that need to say more than Skulpt's do, such as the type of a value.
- `explainSyntax()` finds why Skulpt couldn't read a program.
  It splits the program into tokens, and looks at the place where Skulpt stopped, for the usual mistakes: a bracket or quote that's never closed, a missing colon or comma, indentation, and `=` for `==`.
  It runs only after an error, so it can't break a program that works.
  If there are two mistakes, it chooses the one that Python does: after any mistake but an unexpected indent, Python looks ahead for some others, such as a quote that's never closed.

Skulpt also can't run some syntax that is right in Python.
The error then says "PyTrail can't run ...", and usually what to use instead, both in the IDE and in the levels.
`unsupported()` has the syntax that Skulpt can't parse, and `findUnsupported()` has what it parses but can't compile (it also makes `...` work, by changing it to `Ellipsis`).
For anything else that Skulpt fails to compile, the error says only that PyTrail can't run part of the file, and the browser's console has the JavaScript error.
`removeMissingModules()` removes the modules (about 200) that are in Skulpt's library only to say that they're missing, so that importing one is a `ModuleNotFoundError`.

In the levels, code runs with a 3-second time limit and stops after 500 lines of output, so infinite loops are caught.

## Whole programs

`session.js` runs whole programs for the IDE.
`createSession()` returns `run()`, `test()`, `examples()`, `debug()`, `step()`, `shell()`, `stop()`, `reset()`, `globals()`, `locals()`, `isRunning()`, and `isPaused()`.
It has no page code, so `test_ide.py` can run it in Node and compare it with real Python.
It differs from `Py.run()`, which the levels use:

- **No time limit.** `drive()` waits whenever Skulpt pauses the program (for `input()`, `sleep()`, or every 100 ms), and Stop abandons the program there.
  Skulpt can't pause most code that it calls itself, such as `__eq__` or a sort key, so a loop that never ends there is an error after 5 seconds (`BLOCKED_MS`).
- **The shell** runs its code with the main module's own dictionary of variables (`$d`), which exists even if the program crashed.
  Skulpt's `retainGlobals` setting isn't used, since it mixes the variables of imported files into the program's.
- **Open files:** a file's text is saved when it is closed or flushed, and `guard()` saves the rest (`save_all()` in `_open`) however the code ends.
  Opening a file first saves what was written to that name, because Python closes a file once nothing refers to it (Ex: when a function returns), and Skulpt can't tell when that is.
- **Built-ins:** `open()` and `FileNotFoundError` are added to Skulpt's built-ins, so files that the program imports have them too, and there are no hidden lines in front.
- **Errors** come with a traceback in Python's order, as data for the page to show, and sometimes a hint.
- **Tests:** `test()` runs a file's tests as pytest does, with no plugins.
  The only fixture is `capsys`, which takes what the test has printed so far (`takePrinted()`), so a failure shows only what is printed after that.
  After `capture()`, output is kept for `capsys` even if the shell shows it too, because the test called `input()`.
  To show what an assert compared, `rewriteAsserts()` changes the parsed file so that `assert a == b` calls a helper that remembers both values.
- **Examples:** `examples()` runs a file from the beginning for each example in the text from `parseExamples()`.
  `input()` gets its lines from there, and both those and the output go in `example.shown`, which `compareOutput()` checks.
  If there are no more lines, `drive()` ends the program with `NoInput`, which an `except` can't catch.
- **Debugging:** `debug()` pauses before each line of the student's files, until `step()`.
  With `Sk.debugging`, Skulpt compiles a call to `Sk.breakpoints()` before each statement, and suspends the program if that returns true.
  (It must always be set, since by default Skulpt pauses everywhere.)
  `addDebugging()` turns this on only for the student's files, and:
  - pauses at the top of each pass of a loop, since Skulpt does it too late, after getting the next item or testing the condition
  - skips lines where nothing happens (Ex: a docstring)
  - pauses before each return, by changing `return x` to `return __pytrail_return__(x)`, and ending a function that has no return with `return __pytrail_end__()`
- **What can't pause:** Skulpt can't pause code that it calls itself, so Step runs it without stopping.
  The exceptions are `__str__` and `__repr__`, which `pauseInText()` in `fixes.js` calls first for `print()`, `str()`, `repr()`, and f-strings (but not for the values in a list, whose own repr calls theirs).
  It changes `f"{x}"` in the parsed program to `f"{__pytrail_format__(x)}"`, since compiled code can pause only in a call.
  Skulpt also used a pause as if it was a value in two places, which `finishOperators()` in `fixes.js` corrects.
  `operators.py` has a case for each operator and built-in that can call a student's code.
- **A paused program:** `frame` is what Skulpt saved of the innermost call, including its variables, which are in up to four objects (`places()`).
  Skulpt reads them back when the program continues, so changing one there changes the program.
  `frameVariables()` makes them look like a module's variables, so that the shell can use them.
- **Globals:** `globals()` groups the names of the main module, or of the file where the program is paused, for the Globals pane.
  Skulpt doesn't record where a name came from, so the `from ... import` lines are found in the code, and a name counts as imported only while it still has the module's value.
  Showing a value may call a student's `__repr__`, so its output is hidden and it has 0.2 seconds; long values are cut off (`MAX_VALUE`).
  Skulpt doesn't keep type hints either, so `functionHeaders()` finds each function's signature in the code.

## Inside the IDE

See [ide.md](ide.md) for how it works for students.

`ide.html` is a page of its own, which doesn't load the levels or read their progress.
`storage.js` has the parts that don't need the page: reading saved workspaces, the Trash, merging files from Google Drive, and making and reading zip files.
The levels page uses it for backups, erasing, and syncing, and the IDE for its own files.

`ide.js` has:

- **Saved files**, in `localStorage`.
  `pytrail-ide` has the `format` (`IDE_FORMAT`), the list of workspaces (`spaces`, each with an `id` and a `name`, and the id of its `lab` if it's for one), the `current` one, and what was changed about the `panes` (see below).
  `pytrail-ide:<id>` has one workspace: its `files` (each name and its saved text), `drafts` (the text of files with unsaved changes), open `tabs`, the `active` file, `cursors`, and shell `history`.
  It's stored half a second after the last change (or every 5 seconds if the changes don't stop), before each run, and when the page is hidden or closed.
  In the code, "saving" a file means moving its text from `drafts` to `files` (`saveFiles()`), and programs, downloads, backups, and syncing use only `files`.
  Files from before version 2.2 have no `drafts`.
  Nothing is saved past `MAX_SAVED` characters, since the levels' progress shares the browser's limit of about 5 MB.
  `save()` returns whether it worked, so that closing the page or switching workspaces can ask first if work would be lost.
- **Two browser tabs:** when one saves, a `storage` event updates the other, so neither overwrites the other's work with an old copy.
  Each keeps its own current workspace and open files, and moves to another workspace if its own is deleted.
- **Workspaces:** `switchTo()` stops the program, saves, and replaces the contents of `files`, which is always the same object, since the session reads and writes it.
  A new workspace has no files, except the one made on the first visit (`FIRST_SPACE`).
- **The Trash** is saved like a workspace, as `pytrail-ide:trash`, but isn't in the list of them, so backups leave it out.
  `storage.js` has the functions that add and restore items (`addToTrash()`, `restoreFromTrash()`) and make room (`trimTrash()`).
  A deleted workspace is one item in its `files`, with an object (its `name`, `lab`, and `files`) instead of text.
  The items are in order, with the oldest first, and the key is removed when there are none.
  In the IDE, `inTrash()` makes the editor read-only, and disables running, the shell, New, and Open.
- **Labs:** `ide.html#road-trip` opens a lab (`openLab()`), when the page loads or when the hash changes, and then the hash is removed.
  If no workspace has that `lab`, one that is named for the lab's id and has one of its files is used, since a zip file doesn't say which lab a folder is for (`isCopy()`).
  Uploading a zip file checks this, too.
  When the lab's own file of tests passes, with at least as many tests as it came with, the shell suggests writing more.
  Nothing is saved about that.
- **Moving files:** Open and drag and drop accept only text (`openFromComputer()`), and change names to ones that could be typed in the IDE.
  `makeZip()` writes a zip without compression, so it needs no library.
- **Moving every workspace:** `backupContents()` lists what goes in the zip, with a folder for each workspace, whose name is changed if a folder can't have it (`backupFolders()`).
  `readBackup()` gets the files and the progress out of a zip, and `mergeBackup()` matches its folders to the workspaces the same way.
  `uploadFile()` in `app.js` checks everything and asks any questions before it saves, and `writeBackup()` puts back what was there if the browser's storage is full.
  The IDE takes no part in this: if it's open, its `storage` event shows the new files.
  `readZip()` also reads zips made by other programs, which are compressed and may have an outer folder (with any name, if the progress is in it).
  A file's text is kept exactly, unlike with Open.
- **Panes:** the files, globals, and shell are each in a dock (`left`, `right`, or `bottom`).
  `index.panes` has only what was changed: the `layout` (the panes in each dock, in order), each dock's size, the `shares` of panes in the same dock, and what is `hidden` (docks, or the `editor`).
  `fixPanes()` updates what was saved before version 2.0, when sizes and hiding were by pane.
  `movePane()` changes the layout, `placePanes()` moves the elements to match it, and `applyPanes()` sets the sizes, the `hide-` classes on the body, and which way each fold button points.
  While a title is dragged, `findSpots()` and `findTarget()` decide where the pane would go.
  On a small screen, `showPane()` opens the files or globals over the editor instead (the `show-` classes).
- **The editor:** one CodeMirror with a document (`docs`) for each open file, which keeps its own undo history.
- **Debugging:** `debugFile()` starts it, and `showPause()` runs at each pause.
  A shell command then goes to `reply()` instead of `execute()`, which would stop the program.
- **Highlighting changes:** `seen` has the rows that were last shown for each file's globals and each call's locals, so that `drawNames()` can find the new ones.
- **The shell:** output is collected and drawn every `DRAW_MS`, and only the last `MAX_LINES` lines are kept (and the first `MAX_WIDTH` characters of each), so a program that prints forever doesn't slow the page down.
  `needsMore()` decides whether Enter runs a command or starts a new line.