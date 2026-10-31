# Python Refresher

A client-side review app for CS 149 (Python CS1 at JMU). It has about 120 short **levels**, in chapters that
cover the building blocks of Weeks 2–12, from `x = 123` to nested data. Each level has a short lesson,
a task, and the vocabulary that quiz and exam questions use.

Students work through it on the side, at their own pace: some finish in one sitting, and others come back
to it before each quiz or the final. Each finished level adds a code example to a **toolbox**, a reference
page grouped by chapter. Progress stays in the student's browser until they download a progress file and
submit it to Gradescope, where an autograder scores effort and achievement for participation credit.

The app is static (HTML, CSS, and JavaScript, with no server or build step needed to run it). Python runs
in the browser with Skulpt, the same interpreter as the Canvas computer quizzes.

## Quick start

You need:

- **Python 3** with `markdown`, `pytest`, `ruff`, and `jmu_pytest_utils` (the repo's usual virtual
  environment has them all).
- **Node.js 22 or later**, for the Skulpt tests and the browser check. Without Node, the Skulpt tests are
  skipped.
- **Google Chrome or Chromium**, for the browser check only.
- **An internet connection.** The app loads CodeMirror, Skulpt, and fonts from CDNs, and the tests
  download Skulpt into `.cache/` (ignored by git) the first time.

```sh
python -m http.server                   # then open http://localhost:8000/ to try the app
python build.py                         # after editing levels/*.md: rebuild levels.js and grader/levels.json
pytest                                  # from here or the repo root: levels, contrast, and autograder tests
ruff check .                            # the Python files follow the repo's ruff.toml
node check_browser.mjs                  # solve every level through the real app in headless Chrome
node check_browser.mjs --sample         # the same, and remake grader/python-refresher.json
```

To review the levels quickly, open the app, go to any level, and press `]` and `[` to move forward and back
(`Alt+]` and `Alt+[` while typing). The app saves progress in the browser's `localStorage`, so use a
private window for a fresh start.

## Files

| File | What it is |
| --- | --- |
| `levels/*.md` | The levels, one Markdown file per chapter, in order of file name. **Edit these.** |
| `build.py` | Turns `levels/` into `levels.js` (computing every Predict answer by running the code with real Python) and `grader/levels.json`. |
| `levels.js` | Generated; don't edit. Rebuild with `python build.py` after changing a chapter. |
| `index.html`, `style.css` | The page and its styles. |
| `app.js` | The app: routing, the five kinds of level, saved progress, active time, the toolbox, and the progress file. |
| `python.js` | Runs and checks code with Skulpt, and supplies what Skulpt lacks. Also loaded by Node for the tests. |
| `test_levels.py` | Checks every Write and Fill solution with real Python and with Skulpt, that an empty answer fails, that every Predict item has an answer, and that error messages report the right line. |
| `check_levels.js` | The Node half of `test_levels.py`; it runs `python.js` on every solution. |
| `check_browser.mjs` | Solves every level through the real app in headless Chrome (not run by pytest). |
| `test_contrast.py` | Checks the color contrast of `style.css` in both themes. |
| `grader/` | The Gradescope autograder: `test_python_refresher.py`, the `levels.json` it scores, and a sample progress file. |
| `test_grader.py` | Checks the autograder's scoring on variations of the sample, and that Python computes the same checksum as the app. |

## Documentation

| File | Read it to... |
| --- | --- |
| [`TODO.md`](TODO.md) | see where the project stands and what is left to do |
| [`docs/design.md`](docs/design.md) | learn how the app works for students, and why it was designed that way |
| [`docs/levels.md`](docs/levels.md) | write or change levels, and match them to what the course teaches |
| [`docs/internals.md`](docs/internals.md) | change the app itself, or understand how it runs Python |
| [`docs/grading.md`](docs/grading.md) | understand the progress file, or rebuild and publish the Gradescope autograder |
| [`../review-game-plan.md`](../review-game-plan.md) | read the original design plan, kept as a record of how the decisions were made |
