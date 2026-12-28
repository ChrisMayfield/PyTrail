# PyTrail: status and next steps

Built during Week 10 of Fall 2026, extended to cover the gaps found in the homework and quizzes (see
[plan2.md](plans/plan2.md)), revised after testing every level on a phone (see
[plan3.md](plans/plan3.md)), and revised again after a review of every toolbox (see
[plan4.md](plans/plan4.md), released as 1.5.0). All 150 levels, in 20 chapters, are written and tested,
and CS 149 used the app in Fall 2026. It has been piloted from start to finish, and the issues found were
fixed. PyTrail then moved from the course's repository to its own (see the [README](README.md)).

The [IDE](docs/ide.md) is new in 1.6 (see [plan5.md](plans/plan5.md)).

The interpreter works more like Python in 1.7 (see [plan6.md](plans/plan6.md)).

In 1.8, the IDE can hide its panes, move every workspace to another browser, and fit better on a phone.

In 1.9, the IDE has a debugger (see [plan7.md](plans/plan7.md)).

Nothing else is planned. The sections below are ideas for a future revision.

## Ideas for the IDE

- **Exam mode:** hide other workspaces and the links to the levels during a quiz or exam.
- **Host everything on pytrail.org:** CodeMirror, Skulpt, and the fonts come from CDNs, which a lockdown browser
  or a school's network may block.

## Remove the week numbers

Each chapter has a `week:`, the week when CS 149 taught its topics in Fall 2026. Consider removing it, and
using chapter numbers instead.

**Why:**

- The numbers will go out of date, since future semesters are likely to change the order of topics.
- They mean nothing to students at other schools, or to anyone learning on their own.
- Nothing depends on them: chapters are ordered by file name, and scoring counts levels, not weeks.
- The [objectives](docs/objectives.md) are already grouped by chapter.

**What would change:**

- **App:** the search results, the Levels panel, the banner above each level, and the toolbox show "Week N",
  and the start page says to follow PyTrail "week by week".
- **Build:** `week:` in each `levels/*.md`, and `build.py`, which copies it into `levels.js` and
  `grader/levels.json`.
- **Autograder:** the first line of the achievement feedback ("levels from Weeks 2–12").
- **Docs:** the pace table in [grading.md](docs/grading.md#suggested-pace), which `test_grader.py` checks by
  week, and the rules in [levels.md](docs/levels.md#matching-the-course) and [design.md](docs/design.md) for
  what a level may use, which should name chapters.

**Before releasing it:** `week` is part of the levels' version, so removing it changes the version. Teachers
would need the new autograder, and students with an older progress file would be asked to reload the app and
download it again. No one would lose progress or credit, but it's best done between semesters.

## Topics to add

Building blocks of CS1 Python that no level covers yet, found by comparing the levels with the course's
homework and labs. PyTrail stays at 150 levels, so each new level needs a
[topic to cut](#topics-to-cut); the topics that fit as a question or item in an existing level have been
added that way.

**Worth considering:**

1. **Default parameter values in your own functions.** Keyword arguments appear only for `print`. Used in
   one of the course's review labs, but not in the objectives.
2. **Copying a list with `nums[:]` or `list(nums)`.** No level shows a copy, since `copy-list` (which
   practiced copying with a loop) was retired; `list-aliasing` shows why a copy matters, and a slicing
   level could show these as the everyday way.
3. **`zip()` for parallel lists.** Common in Python, but the course loops over the indexes
   (`parallel-lists`), so at most a mention.

**Probably leave out** (not in the [objectives](docs/objectives.md), or not something the app can practice):

- Conditional expressions (`"even" if n % 2 == 0 else "odd"`).
- `raise` and `finally`.
- `lambda` and `*args`.
- `global`; `local-global` covers scope without it.
- The debugger and VS Code, which the levels can't practice. (The IDE has a simple debugger.)
- Set operations such as union and intersection; the course uses only `set()`, `add`, `in`, and `len`.

## Topics to cut

Strongest first. Check that a level is still a near-duplicate before cutting it, since the levels may
have changed since this list was made. A level that is removed outright goes in
[docs/archive.md](docs/archive.md).

1. **Drop `first-repeat` (Sets) or `review-unique` (Review).** Both keep a set of the values already seen,
   as does `input-until-repeat`. `review-unique` contains the pattern of `first-repeat`, plus building a
   list.
2. **Merge `random-basics` into `roll-until-six` (While).** The lesson on the `random` module would move
   into `roll-until-six`. But that level uses only `randint`, so `choice` would no longer be
   practiced, and `shuffle` and `seed` would no longer be explained.
3. **Merge `mixed-types` into `type-conversion` (Expressions).** They overlap, as both evaluate
   expressions like `"Age: " + 19` and `int("3")`. But `mixed-types` was added on purpose to fill a gap
   found in the homework and quizzes (see [plans/plan2.md](plans/plan2.md)), so the merged level
   would have to keep its "find each operand's type first" idea.

Not to cut: `split-fields` (Slicing) and `parse-fields` (Files) look alike, but `parse-fields` adds
reading a file, a week later in the course.
