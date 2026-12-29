# PyTrail: plan to remove the weeks and choose what counts

**Status:** finished, and released as 1.11.0 on December 28, 2026.
Part of the [roadmap to 2.0](plan11.md#the-roadmap-to-20).

## Context

Each chapter has a `week:`, the week when CS 149 taught its topics in Fall 2026.
PyTrail is meant for other courses too, and for people learning on their own:

- The numbers mean nothing to them, and will go out of date in CS 149 as the order of topics changes.
- The chapters planned for 2.0 aren't taught in CS 149, so they have no week.
- Nothing depends on the weeks: chapters are ordered by file name, and scoring counts levels.

The autograder has a similar problem.
It always counts every level, so a course that skips a chapter can't leave it out.
It also gives 1 point per level and the rest of 200 for effort, so with 200 levels, effort would be worth nothing.

## Decisions

| Topic | Decision |
| --- | --- |
| Weeks | Removed everywhere. Chapter numbers and titles take their place. |
| Which levels count | Each teacher can choose whole chapters, individual levels, or both. Everything counts by default. |
| What each part is worth | Each teacher can also set the points for achievement and for effort. |
| Where to choose | `settings.json`, a small file in the autograder's zip. It's optional, and so is everything in it, but the zip comes with one as a starting point. |
| Achievement | By default, 1 point for each level that counts, as now. |
| Effort | By default, a fourth of achievement. It's a third now (50 points for 150 levels). |

### Points

These are the defaults.
Effort is rounded up to a whole number, so the total is too:

| Levels that count | Achievement | Effort | Total |
| --- | --- | --- | --- |
| 90 | 90 | 23 | 113 |
| 150 | 150 | 38 | 188 |
| 200 | 200 | 50 | 250 |

The goal is 250 points in version 2.0: 200 for the levels and 50 for effort.
Until then, the total for 150 levels is 188 instead of 200, which doesn't matter between semesters.

A teacher who wants another total sets the points, and the levels share them.
For example, with 80 points for achievement and 20 for effort, finishing half of the levels earns 50, however many levels count.
Show me is still worth half of a level.

### `settings.json`

The one in the zip has the defaults, so it does the same as having no file:

```json
{
  "achievement": "auto",
  "effort": "auto",
  "count": "all",
  "except": []
}
```

A course that counts only some of the levels, for 100 points in all, might use:

```json
{
  "achievement": 80,
  "effort": 20,
  "count": ["values", "io", "expr", "read-comprehension"],
  "except": ["float-roundoff"]
}
```

- `achievement` and `effort` are each a number of points, or `"auto"`, which is the default.
  For effort, `"auto"` is a fourth of the points for achievement, even if those were set.
  Effort can be 0, for a course that doesn't want it.
- `count` is a list of ids, or `"all"`, which is the default.
  A chapter's id counts all of its levels, and a level's id counts only that one.
  `except` leaves out chapters or levels, and is usually empty.
- Ids don't change when chapters and levels are added or moved, but numbers do.
  A renamed level's old id still works.
- A setting left out has its default.
  A mistake stops the autograder with a message that names it, instead of quietly grading something else: a setting that doesn't exist (Ex: `"efort"`), points that aren't a number or are negative, an id that doesn't exist, a list that leaves nothing to count, or a file that isn't valid JSON.
  The teacher sees it when testing the autograder, so the message has to show up on Gradescope.
- `grading.md` needs a list of the ids, since teachers don't see them in the app.
  `build.py` writes it.
- A course can have a separate assignment for each week or unit, each with its own copy of the zip and its own `count`.
  Students submit the same progress file to each one.

## Commits

### 1. Remove the week numbers

- **Levels and build:** remove `week:` from each `levels/*.md`, and from `build.py`, `levels.js`, and `grader/levels.json`.
- **App:** remove "Week N" from the search results, the Levels panel, the banner above each level, and the toolbox.
  Change "week by week" on the start page.
- **Autograder:** the first line of the achievement feedback says how many levels count, without "from Weeks 2–12".
- **Docs:** in `levels.md`, the rules about what a level may use name chapters instead of weeks (and so does the front matter example).
  Also `design.md`, `internals.md`, and the README if needed.
- **Pace table:** in `grading.md`, list chapters instead of weeks.
  `test_grader.py` checks it by week now.
  The next commit removes the table.

### 2. Make effort a fourth of achievement

- `grader/test_pytrail.py` computes the points for effort from the points for achievement, not from a fixed total.
- `grading.md` explains the points.
  Its pace table goes by CS 149's quizzes, so replace it with advice for any course, and remove its test.

### 3. Set the points in `settings.json`

- Add `grader/settings.json` with the points, and add it to `ADDITIONAL_FILES`, which puts it in the zip.
- `grader/test_pytrail.py` reads it, checks it, and divides the points for achievement among the levels.
- `test_grader.py` tests the defaults, no file, some settings left out, other points, no points for effort, and each kind of mistake.
- `grading.md` explains the points, and how to put the edited file back in the zip.

### 4. Choose the chapters and levels that count

- `build.py` adds each chapter's id to `grader/levels.json`, which has only its title now.
- `settings.json` gets `count` and `except`, and `grader/test_pytrail.py` keeps only the levels that count.
- The feedback lists only the chapters with levels that count, with their usual numbers.
  It numbers them from 1 now, which would be wrong if one were skipped.
  If only part of a chapter counts, it says which levels do.
- The file checks (such as levels finished too fast) also look only at the levels that count, as they do now.
- `test_grader.py` tests every level, some chapters, a chapter skipped in the middle, single levels added and left out, a renamed level's old id, and an id that doesn't exist.
- `test_levels.py` checks that no chapter has the same id as a level.
  None do now.
- `grading.md` explains these settings, and lists the ids.

### 5. Release 1.11.0

- Move the changelog's lines to a new heading, and update `TODO.md` and this plan's status.

## After releasing

No course is using the autograder between semesters, so nothing has to be done for each release.
Before the spring semester, teachers need the autograder from 2.0, since removing `week` (and adding levels) changes the levels' version.
A student with an older progress file will be asked to reload the app and download it again.
No one loses progress, and the format of the progress file doesn't change.

## Left out

- Parsons problems, chapter exercises, and new topics, which are later releases in the roadmap.
- Hiding chapters or levels in the app.
  A course can tell its students which ones to do.
- A page on pytrail.org that makes the zip from a list of checkboxes.
  It would be easier for teachers than editing a file.

## Verification

- `python build.py`, `pytest`, `ruff check .`, and `node tests/check_browser.mjs`.
- `grep -rni week app grader levels docs build.py` finds only words that belong, such as the IDE's advice about workspaces, and nothing about the course's schedule.
- Grade the sample file before and after, with everything counted: achievement is the same, and effort is 38/50 of what it was.
- Build the zip, and try it on Gradescope as it is, without `settings.json`, with other points and a few chapters and levels, and with a mistake in the file.
