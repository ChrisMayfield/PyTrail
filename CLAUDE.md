# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repository is

PyTrail (<https://pytrail.org>) is a static web app that teaches the building blocks of Python in 143 short levels, for students in a first programming course.
It also has an IDE, at `/ide`, for writing whole programs.
Read the page in `docs/` that covers your task before changing anything:

- `docs/development.md` for what each file is for, and how to make a release
- `docs/objectives.md` for the learning objectives that the levels are based on
- `docs/levels.md` to write or change levels: the Markdown format, how each type is checked, and the rules
- `docs/internals.md` to change the JavaScript in `app/`, including the gaps in Skulpt to avoid
- `docs/design.md` for how the app should behave for students, and the decisions already made
- `docs/labs.md` to write or change a lab: the folders, and the rules
- `docs/ide.md` for how the IDE should behave, and the decisions already made
- `docs/pyodide.md` before replacing or upgrading Skulpt: what was measured, and why it stayed
- `docs/grading.md` for the progress file and the Gradescope autograder
- `docs/archive.md` to retire a level or restore one; it keeps the Markdown of the retired levels

`plans/plan01.md` to `plan10.md` are historical records, and `plan11.md` is the current plan, for 1.14 and 2.0.
Don't update them to match the current code.
Read `plan06.md` (version 1.7) before changing how Python runs, for what was left out on purpose and why.

## Commands

Run these from the root:

```sh
pip install -r requirements.txt
python build.py                     # after editing levels/, labs/, CHANGELOG.md, or anything in app/
pytest                              # everything; or one file, e.g. pytest tests/test_grader.py
pytest tests/test_levels.py -k filter-odds     # the tests of one level
ruff check .
node tests/check_browser.mjs        # after changing the app, or adding a kind of level (needs Chrome)
node tests/check_ide.mjs            # after changing the IDE (ide.*, session.js) or what it shares with the levels
python -m http.server -d app        # try the app at http://localhost:8000/
```

## How it fits together

`build.py` reads `levels/*.md`, `labs/`, and `CHANGELOG.md`, and writes five generated things: `app/levels.js`, `app/labs.js`, `grader/levels.json`, the `?v=` hashes and version in `app/index.html` and `app/ide.html`, and the list of ids in `docs/grading.md`.
Never edit those by hand; run `python build.py` and commit its output with the change that caused it.
It also adds new ids to `levels/released.txt`.
`pytest` fails if any of these are out of date, except `levels.js` (GitHub checks that too).

Each push to `main` runs every check and then publishes `app/`, plus the autograder's zip, to pytrail.org (`.github/workflows/deploy.yml`), so put nothing in `app/` that isn't part of the website.
The app has no framework or bundler, and loads CodeMirror and Skulpt from CDNs.

## Things that must not break

Students have saved progress in their browsers and in downloaded files:

- **Level ids are permanent.** Rename one with `formerly: old-id`, and retire one by adding `retired` after its id in `levels/released.txt` and moving its Markdown to `docs/archive.md` (unless it was merged into another level).
  Never remove a published level's line from `released.txt`.
- **Lab ids are permanent** too: they are in the IDE's workspaces.
- **`SALT`** in `app/app.js` and `grader/test_pytrail.py` must match, and changing it would make every existing progress file look edited.
  It still says `cs149` for that reason.
- **The IDE's files:** students' programs are in `localStorage`, under `pytrail-ide` and `pytrail-ide:<id>`.
  Keep reading what is already saved there.
- **The saved format:** to change it, add a step to `migrate()` and raise `FORMAT` (see `docs/internals.md`).

## Conventions

- A chapter has 5 to 10 levels, or at most 9 if a lab comes after it, and there is a limit of 200 levels in all.
- Check new and edited levels against "Writing good levels" in `docs/levels.md`.
  The most common mistakes are lessons that show the answer, and wording that assumes one course or school.
- A change that students would notice adds a line, written for students, under `[Unreleased]` in `CHANGELOG.md`.
- Update the docs that a change affects in the same commit.
  `README.md` is a short introduction for CS1 instructors seeing PyTrail for the first time, so put details in `docs/`, and list a new page in `docs/README.md`.
- In Markdown files, put one sentence on each line, and don't wrap long lines, so that a diff shows which sentences changed.
- Python follows `ruff.toml`, with Google-style docstrings (optional in tests) and lines up to 100 characters.
  Match the style of the surrounding JavaScript, which has no linter.
- All text must have 4.5:1 contrast in both themes (`tests/test_contrast.py`).
