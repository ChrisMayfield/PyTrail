# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repository is

PyTrail (<https://pytrail.org>) is a static web app that teaches the building blocks of Python in 200 short levels, for students in a first programming course.
It also has an IDE, at `/ide.html`, for writing whole programs.

See @docs/development.md for the commands, the files, and how to make a release.
Before changing anything, also read the page in `docs/` that covers your task:

- `docs/objectives.md` for the learning objectives that the levels are based on
- `docs/levels.md` to write or change levels: the Markdown format, how each type is checked, and the rules
- `docs/internals.md` to change the JavaScript in `app/`, including the gaps in Skulpt to avoid
- `docs/design.md` for how the app should behave for students, and the decisions already made
- `docs/labs.md` to write or change a lab: the folders, and the rules
- `docs/ide.md` for how the IDE should behave, and the decisions already made
- `docs/pyodide.md` before replacing or upgrading Skulpt: what was measured, and why it stayed
- `docs/sync.md` for signing in with Google and syncing
- `docs/grading.md` for the progress file and the Gradescope autograder
- `docs/archive.md` to retire a level or restore one; it keeps the Markdown of the retired levels

`plans/plan01.md` to `plan11.md` are historical records.
Don't update them to match the current code.
Read `plan06.md` (version 1.7) before changing how Python runs, for what was left out on purpose and why.

## Things that must not break

Students have saved progress in their browsers and in downloaded files:

- **Level ids are permanent.** Rename one with `formerly: old-id`, and retire one by adding `retired` after its id in `levels/released.txt` and moving its Markdown to `docs/archive.md` (unless it was merged into another level).
  Never remove a published level's line from `released.txt`.
- **Lab ids are permanent** too: they are in the IDE's workspaces.
- **`SALT`** in `app/app.js` and `grader/test_pytrail.py` must match, and changing it would make every existing progress file look edited.
  It still says `cs149` for that reason.
- **The IDE's files:** students' programs are in `localStorage`, under `pytrail-ide` and `pytrail-ide:<id>`.
  Keep reading what is already saved there.
- **The Google Cloud project** in `app/google.js` owns the hidden folders with signed-in students' work.
  A client ID from another project couldn't open them.
- **The saved format:** to change it, add a step to `migrate()` and raise `FORMAT` (see `docs/internals.md`).

## Conventions

- A chapter has 5 to 10 levels, or at most 9 if a lab comes after it, and there is a limit of 200 levels in all.
- Check new and edited levels against "Writing good levels" in `docs/levels.md`.
  The most common mistakes are lessons that show the answer, and wording that assumes one course or school.
- Update the docs that a change affects in the same commit.
  `README.md` is a short introduction for CS1 instructors seeing PyTrail for the first time, so put details in `docs/`, and list a new page in `docs/README.md`.
- Python follows `ruff.toml`, with Google-style docstrings (optional in tests) and lines up to 100 characters.
  Match the style of the surrounding JavaScript, which has no linter.
- All text must have 4.5:1 contrast in both themes (`tests/test_contrast.py`).
