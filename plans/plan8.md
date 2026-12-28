# PyTrail: plan to remove the weeks and choose what counts

**Status:** a draft, not started. To be released as 1.11.0, part of the
[roadmap to 2.0](../TODO.md#roadmap-to-20).

## Context

Each chapter has a `week:`, the week when CS 149 taught its topics in Fall 2026. PyTrail is meant for other courses
too, and for people learning on their own:

- The numbers mean nothing to them, and will go out of date in CS 149 as the order of topics changes.
- The chapters planned for 2.0 aren't taught in CS 149, so they have no week.
- Nothing depends on the weeks: chapters are ordered by file name, and scoring counts levels.

The autograder has a similar problem. It always counts every level, so a course that skips a chapter can't leave it out.
It also gives 1 point per level and the rest of 200 for effort, so with 200 levels, effort would be worth nothing.

## Decisions

| Topic | Decision |
| --- | --- |
| Weeks | Removed everywhere. Chapter numbers and titles take their place. |
| Which levels count | Each teacher can choose whole chapters, individual levels, or both. Everything counts by default. |
| Where to choose | `settings.json`, a small file in the autograder's zip. |
| Achievement | 1 point for each level that counts, as now. |
| Effort | A fourth of achievement. It's a third now (50 points for 150 levels). |

### Points

Effort is rounded up to a whole number, so the total is too:

| Levels that count | Achievement | Effort | Total |
| --- | --- | --- | --- |
| 90 | 90 | 23 | 113 |
| 150 | 150 | 38 | 188 |
| 200 | 200 | 50 | 250 |

The goal is 250 points in version 2.0: 200 for the levels and 50 for effort. Until then, the total for 150 levels is
188 instead of 200, which doesn't matter between semesters.

### `settings.json`

```json
{
  "count": ["values", "io", "expr", "read-comprehension"],
  "except": ["float-roundoff"]
}
```

- `count` is a list of ids, or `"all"`, which is the default. A chapter's id counts all of its levels, and a level's id
  counts only that one. `except` leaves out chapters or levels, and is usually empty.
- Ids don't change when chapters and levels are added or moved, but numbers do. A renamed level's old id still works.
- An id that doesn't exist stops the autograder with a message that names it, instead of quietly counting fewer levels.
  So does a list that leaves nothing to count.
- `grading.md` needs a list of the ids, since teachers don't see them in the app. `build.py` could write it.

## Commits

### 1. Remove the week numbers

- **Levels and build:** remove `week:` from each `levels/*.md`, and from `build.py`, `levels.js`, and
  `grader/levels.json`.
- **App:** remove "Week N" from the search results, the Levels panel, the banner above each level, and the toolbox.
  Change "week by week" on the start page.
- **Autograder:** the first line of the achievement feedback says how many levels count, without "from Weeks 2–12".
- **Docs:** in `levels.md`, the rules about what a level may use name chapters instead of weeks (and so does the front
  matter example). Also `design.md`, `internals.md`, and the README if needed.
- **Pace table:** in `grading.md`, list chapters instead of weeks. `test_grader.py` checks it by week now. Its scores
  change in the next commit, with the points for effort.

### 2. Choose the chapters and levels that count

- `build.py` adds each chapter's id to `grader/levels.json`, which has only its title now.
- `grader/test_pytrail.py` reads `settings.json`, keeps only the levels that count, and computes the points for
  effort from how many are left. The file also has to be added to `ADDITIONAL_FILES`.
- The feedback lists only the chapters with levels that count, with their usual numbers. It numbers them from 1 now,
  which would be wrong if one were skipped.
- The file checks (such as levels finished too fast) also look only at the levels that count, as they do now.
- `test_grader.py` tests everything, some chapters, a chapter skipped in the middle, single levels added and left out, a
  renamed level's old id, and an id that doesn't exist.
- `test_levels.py` checks that no chapter has the same id as a level. None do now.
- `grading.md` explains the setting, the points, and how to put the edited file back in the zip.

### 3. Release 1.11.0

- Move the changelog's lines to a new heading, and update `TODO.md` and this plan's status.

## After releasing

No course is using the autograder between semesters, so nothing has to be done for each release. Before the spring
semester, teachers need the autograder from 2.0, since removing `week` (and adding levels) changes the levels' version.
A student with an older progress file will be asked to reload the app and download it again. No one loses progress, and
the format of the progress file doesn't change.

## Left out

- Parsons problems, chapter exercises, and new topics, which are later releases in the roadmap.
- Hiding chapters or levels in the app. A course can tell its students which ones to do.
- A page on pytrail.org that makes the zip from a list of checkboxes. It would be easier for teachers than editing
  a file.

## Verification

- `python build.py`, `pytest`, `ruff check .`, and `node tests/check_browser.mjs`.
- `grep -rni week app grader levels docs build.py` finds only words that belong, such as the IDE's advice about
  workspaces, and nothing about the course's schedule.
- Grade the sample file before and after, with everything counted: achievement is the same, and effort is 38/50 of
  what it was.
- Build the zip, and try it on Gradescope with everything counted, and with a few chapters and levels.
