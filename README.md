# PyTrail

*Build your Python skills, one level at a time.*

**[pytrail.org](https://pytrail.org)** is a self-paced tutorial and practice site for the basic building
blocks of Python, for students in a first programming course (CS1) and anyone learning on their own. It
has 150 short **levels** in 20 chapters, from `x = 123` to nested data. Each level has a short lesson, a
task, and the vocabulary that quiz and exam questions use.

Each finished level adds a code example to the **Toolbox**, a reference page grouped by chapter. Students
can go in order, jump around, or come back to review before an exam. There are no accounts: progress stays
in the student's browser.

The **[PyTrail IDE](https://pytrail.org/ide)** is a page for writing and running whole programs, with files, a
shell, a debugger, and a test runner. It needs no installation, so it works on Chromebooks. See [docs/ide.md](docs/ide.md).

## For teachers

You can send students to [pytrail.org](https://pytrail.org) with nothing to set up. The chapters follow
the order of [CS 149](https://w3.cs.jmu.edu/cs149), the Python CS1 course at James Madison University,
where PyTrail was developed in Fall 2026, but the lessons don't assume any one course.

To give credit, have students download their **progress file** and submit it to Gradescope, where the
autograder in `grader/` scores achievement and effort, and points out anything unusual. See
[docs/grading.md](docs/grading.md) for how it works, how to set it up, and how to follow students' progress.

To adapt PyTrail to your course, fork this repository, edit the Markdown files in `levels/`, and publish
the `app/` folder on any web server. Remove the GoatCounter line from `index.html` and `ide.html`, or change it to
your own account. [docs/levels.md](docs/levels.md) explains the format.

## Quick start

The app is static (HTML, CSS, and JavaScript), so it needs no server code. Python runs in the browser with
[Skulpt](https://skulpt.org/). To try it on your computer:

```sh
python -m http.server -d app            # then open http://localhost:8000/
```

In VS Code, the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer)
extension works too: **Go Live** opens `app/`.

To change the levels or the app, you also need:

- **Python 3**, with the packages in `requirements.txt`.
- **Node.js 22 or later**, for the Skulpt tests and the browser checks. Without Node, the Skulpt tests are
  skipped.
- **Google Chrome or Chromium**, for the browser checks only.
- **An internet connection.** The app loads CodeMirror, Skulpt, and fonts from CDNs, and the tests
  download Skulpt into `.cache/` (ignored by git) the first time.

Run these commands from the root of the repository:

```sh
pip install -r requirements.txt
python build.py                         # after editing levels/*.md, CHANGELOG.md, or the app
pytest                                  # levels, IDE, contrast, and autograder tests
ruff check .                            # style of the Python files
node tests/check_browser.mjs            # solve every level through the real app in headless Chrome
node tests/check_browser.mjs --sample   # the same, and remake grader/pytrail.json
node tests/check_ide.mjs                # use the IDE in headless Chrome
```

To review the levels quickly, open any level and press `.` and `,` to move forward and back (see
[design.md](docs/design.md#how-it-works-for-students) for the other shortcuts). The app saves progress in
the browser's `localStorage`, so use a private window for a fresh start.

## Deployment

Each push to `main` runs the tests and both browser checks, and if they pass, publishes `app/` to
[pytrail.org](https://pytrail.org) with GitHub Pages, along with a freshly built
[autograder](https://pytrail.org/autograder_pytrail.zip). Pull requests run the same checks without
publishing. See `.github/workflows/deploy.yml`.

## Files

| File | What it is |
| --- | --- |
| `levels/*.md` | The levels, one file per chapter, in order of file name. **Edit these.** |
| `levels/released.txt` | Every level id ever built, so none can disappear unnoticed. |
| `build.py` | Builds `app/levels.js` and `grader/levels.json` from `levels/`, computing the Predict answers with real Python. Also updates `released.txt`, the hashes in the pages, and the list of ids in `docs/grading.md`. |
| `app/` | The website: only the files that are published. |
| `app/index.html`, `app/style.css`, `app/app.js` | The app. |
| `app/common.js` | What the app's pages share: small helpers, the code editor, and the light/dark button. |
| `app/python.js` | Runs and checks Python with Skulpt, in the browser and in Node. |
| `app/fixes.js` | Corrects what Skulpt gets wrong about Python. |
| `app/errors.js` | Gives errors the names, wording, and lines that they have in Python. |
| `app/modules.js` | The modules added to Skulpt's library, such as `csv`, `json`, and `pytest`. |
| `app/ide.html`, `app/ide.css`, `app/ide.js` | The IDE: workspaces of files, an editor with tabs, the program's global names, a shell, a debugger, and a test runner. |
| `app/session.js` | Runs whole programs for the IDE, with a shell that shares their variables. |
| `app/levels.js` | Generated by `build.py`; don't edit. |
| `grader/` | The Gradescope autograder, its settings, the list of levels it scores, and a sample progress file. |
| `tests/test_levels.py`, `tests/check_levels.js` | Every solution passes in real Python and in Skulpt, and an empty answer and each `### Wrong` answer fail; also tests `build.py` and `python.js`'s own rules. |
| `tests/test_ide.py`, `tests/check_ide.js`, `tests/operators.py` | Whole programs print the same output, write the same files, and report errors in the same places as in real Python, and tests pass or fail as in real pytest; also tests the shell and Stop. |
| `tests/test_grader.py` | The autograder's scoring, on variations of the sample. |
| `tests/test_contrast.py` | Color contrast in both themes. |
| `tests/conftest.py` | Downloads Skulpt for the tests that use it. |
| `tests/check_browser.mjs` | Checks that every level rejects a wrong answer and accepts its solution, through the app in headless Chrome, and then checks the app's other features one at a time (each prints a line saying what it checked). |
| `tests/check_ide.mjs` | Uses the IDE in headless Chrome the way a student would. |
| `tests/chrome.mjs` | Starts headless Chrome for both browser checks, which can run at the same time. |
| `CHANGELOG.md` | What's new in each version, for students; `build.py` puts it in `levels.js` for the "What's new" page. |

## Documentation

| File | Read it to... |
| --- | --- |
| [`TODO.md`](TODO.md) | see where the project stands, the roadmap to 2.0, and the topics to add and cut |
| [`docs/design.md`](docs/design.md) | learn how the app works for students, and why it was designed that way |
| [`docs/ide.md`](docs/ide.md) | learn how the IDE works, what it can't do, and what to know before using it in a course |
| [`docs/objectives.md`](docs/objectives.md) | see what students should be able to do after each group of chapters |
| [`docs/levels.md`](docs/levels.md) | write or change levels, and match them to what a course teaches |
| [`docs/internals.md`](docs/internals.md) | change the app itself, or understand how it runs Python |
| [`docs/pyodide.md`](docs/pyodide.md) | see why PyTrail uses Skulpt instead of Pyodide, and when to reconsider |
| [`docs/grading.md`](docs/grading.md) | understand the progress file, or set up the Gradescope autograder |
| [`docs/archive.md`](docs/archive.md) | find a retired level, so it can be restored |

The plans are kept as a record of how decisions were made. The first four were written while PyTrail was part
of the CS 149 course repository, which is private, so some of the files they mention aren't here:

| File | What it planned |
| --- | --- |
| [`plans/plan1.md`](plans/plan1.md) | the original design |
| [`plans/plan2.md`](plans/plan2.md) | new levels for gaps found in the homework and quizzes |
| [`plans/plan3.md`](plans/plan3.md) | changes from testing Chapters 9–20 on a phone |
| [`plans/plan4.md`](plans/plan4.md) | changes from reviewing every toolbox |
| [`plans/plan5.md`](plans/plan5.md) | the IDE |
| [`plans/plan6.md`](plans/plan6.md) | making the interpreter work more like Python, for 1.7 |
| [`plans/plan7.md`](plans/plan7.md) | a debugger for the IDE |
| [`plans/plan8.md`](plans/plan8.md) | removing the week numbers, and choosing which levels count and for how many points, for 1.11 (in progress) |

## Releases

[`CHANGELOG.md`](CHANGELOG.md) says what's new, for students, in the format of
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Each commit that students would notice adds a
line under `[Unreleased]`, written for students ("Show me now finishes the level"), with the details for
teachers and developers kept in the commit and the docs. A release moves those lines under a heading such
as `## [1.4.0] - 2026-11-07`, newest first (the middle number for new features or levels, the last for
fixes; 2.0.0 is saved for a big expansion). `build.py` turns the released versions into the app's
"What's new" page (`#/changelog`), and the newest one becomes `APP_VERSION`; it stops if the headings are
out of order.

## License

PyTrail is released under the [MIT License](LICENSE).
