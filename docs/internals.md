# Python Refresher: internals

How the app's code is organized, and how it runs Python.

## Inside the app

- `CHAPTERS` (from `levels.js`) is flattened into `LEVELS`, with `BY_ID` for lookups by id.
- Progress is one JSON object in `localStorage` under the key `python-refresher`. It has `install` (a
  random id for the browser), `student`, `current` (the level last opened), `days` (dates with activity),
  `active_ms`, and `levels`: one record per level opened, with `first_seen`, `finished`, `result`
  (`"solved"`, `"shown"`, or null), `hint`, `shown`, `active_ms`, `tries`, `misses` (different wrong
  answers, for Show me), the last 20 `attempts`, and a `draft` of the student's unfinished answer.
- **Active time** grows by a second whenever the tab is visible and focused and the student has typed,
  clicked, or scrolled in the last 60 seconds.
- **Routes** are hashes: `#/start`, `#/toolbox`, and `#/level/<id>`.
- Each type of level has a "workspace" function (`writeSpace`, `fillSpace`, `predictSpace`, `clickSpace`,
  `chooseSpace`) that draws it and returns `check()`, `answer()` (the text recorded in an attempt), and
  `reveal()` (for Show me). `doCheck()` records attempts and results, and `showFeedback()` shows them.
- Constants at the top of `app.js`: `VERSION` (written into progress files; update it when you release
  changes), `SALT` (must match the autograder), `SHOW_AFTER`, `IDLE_MS`, `MAX_ATTEMPTS`, and `MAX_ANSWER`.
- External libraries, pinned: CodeMirror 5.65.16 from cdnjs (in `index.html`), and Skulpt 1.2.0 from
  jsDelivr (loaded by `python.js` on first use).

## Python in the browser

`python.js` wraps Skulpt 1.2.0. Every run starts with three hidden lines that install the app's own
`open()` and `FileNotFoundError` (line numbers in error messages are adjusted to match the student's
code), and the app adds these modules to Skulpt's library:

- `_check`: `expect` and `printed`, for checks.
- `_open`: in-memory files. Skulpt can't write files, and in a browser its own `open()` reads from the
  web page, so all reading and writing (modes `r`, `w`, and `a`) goes through the app.
- `json`: `loads` and `load`, using the browser's `JSON.parse`. Skulpt has no `json` module.

Skulpt's other gaps, which levels avoid:

- No `help()`, `eval()`, `csv` module, `OSError`, or `f"{x=}"`.
- A variable annotation with a subscript, such as `counts: dict[str, int] = {}`, fails. Annotations on
  function parameters work.
- Some floats print differently from CPython: `0.1 + 0.2` shows `0.3`, and `round(2.675, 2)` gives
  `2.68`. Predict answers come from real Python, so they're right, but Write checks shouldn't depend on
  such values.
- Its syntax error messages are vague ("bad input"), so the app reports `SyntaxError on line N` with its
  own hint instead.

Code runs with a 3-second time limit and stops after 500 lines of output, so infinite loops are caught.
