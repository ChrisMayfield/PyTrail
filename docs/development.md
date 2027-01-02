# PyTrail: development

How to build, test, and publish PyTrail, and what each file is for.
For how the code works, see [internals.md](internals.md).

## Setup

The app itself needs nothing installed.
Any web server can show it, such as `python -m http.server -d app`, or the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension in VS Code.
To change the levels or the app, you also need:

- **Python 3**, with the packages in `requirements.txt`.
  One of them is [jmu_pytest_utils](https://github.com/JMU-CS/jmu_pytest_utils), which builds and runs the autograder.
- **Node.js 22 or later**, for the Skulpt tests and the browser checks.
  Without Node, the Skulpt tests are skipped.
- **Google Chrome or Chromium**, for the browser checks only.
- **An internet connection.** The app loads CodeMirror, Skulpt, and fonts from CDNs, and the tests download Skulpt into `.cache/` (ignored by git) the first time.

## Building and testing

Run these commands from the root of the repository:

```sh
pip install -r requirements.txt
python build.py                         # after editing levels/, labs/, CHANGELOG.md, or anything in app/
pytest                                  # levels, labs, IDE, contrast, and autograder tests
pytest tests/test_grader.py             # the tests in one file
pytest tests/test_levels.py -k filter-odds     # the tests of one level
ruff check .                            # style of the Python files
node tests/check_browser.mjs            # after changing the app: solve every level in headless Chrome
node tests/check_browser.mjs --sample   # the same, and remake grader/pytrail.json (see grading.md)
node tests/check_browser.mjs --quick    # solve only Chapter 1, and then check the app's other features
node tests/check_ide.mjs                # after changing the IDE, or what it shares with the levels
node tests/check_google.mjs             # after changing sign-in, syncing, or the format of what is saved
```

In the Markdown files, put one sentence on each line, however long it is.
Then a diff shows which sentences changed, without the noise of lines that only wrapped in a new place.

Don't edit what `build.py` writes, but commit it along with the change that caused it.
The checks on GitHub fail if it wasn't run, and in most cases, so does `pytest`.

To review the levels quickly, open any level and press `.` and `,` to move forward and back (see [design.md](design.md#how-it-works-for-students) for the other shortcuts).
The app saves progress in the browser's `localStorage`, so use a private window for a fresh start.

Before changing anything that students have already used, such as a level's id or the format of the saved progress, read [Changing released levels](levels.md#changing-released-levels) and "Things that must not break" in [CLAUDE.md](../CLAUDE.md).
That file is a summary for Claude Code, which helped write PyTrail, but its rules apply to everyone.

## Files

| File | What it is |
| --- | --- |
| `levels/*.md` | The levels, one file per chapter, in order of file name. **Edit these.** |
| `levels/released.txt` | Every level id ever built, so none can disappear unnoticed. |
| `labs/` | The labs, one folder each. [labs.md](labs.md) explains the format. **Edit these.** |
| `CHANGELOG.md` | What's new in each version, for students. |
| `docs/logo.svg`, `docs/logo.png` | Indy, with a transparent background, for use outside of the app. The SVG can be any size, and the PNG is the app logo in the Google Cloud project, 120 by 120 pixels. |
| `build.py` | Builds `app/levels.js` and `grader/levels.json` from `levels/`, and `app/labs.js` from `labs/`, computing the Predict answers with real Python. Also updates `released.txt`, the version and hashes in the pages, and the list of ids in [grading.md](grading.md#ids). |
| `requirements.txt`, `pytest.ini`, `ruff.toml` | The Python packages to install, and the settings for the tests and the style checks. |
| `.github/workflows/deploy.yml` | Runs the checks on GitHub, and [publishes](#publishing) the website. |

**The website**, in `app/`, which has only the files that are published.
It has no framework or bundler, so the browser loads these files as they are:

| File | What it is |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The app. |
| `ide.html`, `ide.css`, `ide.js` | The IDE: workspaces of files, an editor with tabs, the program's global names, a shell, a debugger, and a test runner. |
| `privacy.html` | What PyTrail saves and shares, and the terms of use. |
| `common.js` | What the app's pages share: small helpers, the code editor, dialogs, menus, and the account menu. |
| `storage.js` | The IDE's files as they are saved in the browser, and reading and writing them as zip files. |
| `sync.js` | Merges work that was saved in two places: progress, such as in two browser tabs, and the IDE's files. |
| `google.js` | Signs in with Google, and syncs files with the student's Google Drive (see [sync.md](sync.md)). |
| `python.js` | Runs and checks Python with Skulpt, in the browser and in Node. |
| `session.js` | Runs whole programs for the IDE, with a shell that shares their variables. |
| `fixes.js` | Corrects what Skulpt gets wrong about Python. |
| `errors.js` | Gives errors the names, wording, and lines that they have in Python. |
| `goatcounter.js` | Counts visits. It's a copy of GoatCounter's script; don't edit. |
| `modules.js` | The modules added to Skulpt's library, such as `csv`, `json`, and `pytest`. |
| `levels.js`, `labs.js` | Generated by `build.py`; don't edit. |

**The autograder**, in `grader/`:

| File | What it is |
| --- | --- |
| `test_pytrail.py` | Scores a progress file. |
| `compare.py` | For teachers: finds what a whole class's progress files share (see [Comparing a whole class](grading.md#comparing-a-whole-class)). |
| `settings.json` | What teachers can change (see [Settings](grading.md#settings)). |
| `levels.json` | The levels it can score. Generated by `build.py`; don't edit. |
| `pytrail.json` | A sample progress file, for the tests. |

**The tests**, in `tests/`:

| File | What it checks |
| --- | --- |
| `test_levels.py`, `check_levels.js` | Every solution passes in real Python and in Skulpt, and an empty answer and each `### Wrong` answer fail. Also tests `build.py` and `python.js`'s own rules. |
| `test_labs.py` | Every lab's solution passes its tests, in real Python and in Skulpt, and its starter code and wrong versions fail. |
| `test_ide.py`, `check_ide.js`, `operators.py` | Whole programs print the same output, write the same files, and report errors in the same places as in real Python, and tests pass or fail as in real pytest. Also tests the shell and Stop. |
| `test_grader.py` | The autograder's settings and scoring, on variations of the sample. |
| `test_compare.py` | What `compare.py` finds in made-up submissions, and what it ignores. |
| `test_sync.py`, `check_sync.js` | Merging progress loses nothing, and gives the same result in either order. Merging the IDE's files loses no new text, and two devices end up with the same files. |
| `test_contrast.py` | Color contrast in both themes. |
| `check_browser.mjs` | Every level rejects a wrong answer and accepts its solution, through the app in headless Chrome. Then it checks the app's other features one at a time. |
| `check_ide.mjs` | The IDE works in headless Chrome, used the way a student would. |
| `check_google.mjs` | Signing in, syncing two devices, signing out, and disconnecting in headless Chrome, with a stand-in for Google. |
| `conftest.py` | Downloads Skulpt for the tests that use it. |
| `load_skulpt.js` | Loads Skulpt and the app's fixes for it in Node, for the tests that run Python there. |
| `chrome.mjs` | Starts headless Chrome for the browser checks, which can run at the same time. |

## Publishing

Each push to `main` runs the tests and the browser checks, and if they pass, publishes `app/` to [pytrail.org](https://pytrail.org) with GitHub Pages, along with a freshly built [autograder](https://pytrail.org/autograder_pytrail.zip).
Pull requests run the same checks without publishing.
See [deploy.yml](../.github/workflows/deploy.yml).

## Making your own version

Fork the repository, and edit the levels ([levels.md](levels.md) explains the format).
Then publish the `app/` folder on any web server, or turn on GitHub Pages for your fork, with GitHub Actions as its source.
You will also want to:

- Remove the GoatCounter line from `index.html`, `ide.html`, and `privacy.html`, which counts visits, or change it to your own account.
- Make your own Google client ID, if you want students to be able to sign in (see [sync.md](sync.md#for-forks)).
- Change the author's name and the links in the footer of `index.html`, and in `privacy.html`, which also has to match what your version does.
- [Build your own autograder](grading.md#gradescope) if you add, remove, or move levels, since it has a list of them.

## Releases

[CHANGELOG.md](../CHANGELOG.md) says what's new, for students, in the format of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Each commit that students would notice adds a line under `[Unreleased]`, written for students ("Show me now finishes the level"), with the details for teachers and developers kept in the commit and the docs.
Keep each one to a short sentence if possible, without explaining how to use the feature, which is what the IDE's help and the levels are for.

To make a release:

1. Move those lines under a heading such as `## [1.4.0] - 2026-11-07`, newest first.
   The middle number is for new features or levels, and the last is for fixes.
   The first is for a big expansion, such as the new chapters and labs in 2.0.0.
2. Run `python build.py`.
   It turns the released versions into the app's "What's new" page, and puts the newest number in the pages.
   It stops if the headings are out of order.
3. Update the status of the release's plan, [TODO.md](../TODO.md) if any of its ideas are done, and anything in [the README](../README.md) that has changed.
4. Run all of the checks, commit, and push.
