# PyTrail: plan for new topics and chapters (1.14 and 2.0)

**Status:** finished, and released as 1.14.0 on December 29, 2026, and 2.0.0 on December 30, 2026.
These things changed along the way:

- Each lab has a difficulty rating, and buttons for the previous and next lab (see [labs.md](../docs/labs.md#difficulty)).
- On a phone, the numbers of the longer chapters still wrap in the Levels panel, as they did in 1.14.
- Before the release, Chris added a review of the ratings, the changelog, the docs, and the code, and panels of the IDE that can be moved.

## Context

Version 2.0 makes PyTrail useful to more CS1 courses than CS 149, before the Spring 2027 semester.
It's the last part of the [roadmap](#the-roadmap-to-20).
PyTrail goes from 143 levels in 19 chapters and 8 labs to **200 levels, 25 chapters, and 12 labs**, in two releases:

- **1.14** adds topics and Parsons problems to the existing chapters, splits two that are full, and fixes some of the IDE: 170 levels in 21 chapters.
- **2.0** adds four new chapters and four labs.

## The roadmap to 2.0

This was in `TODO.md` until now.
Each release was planned just before it started, since what we learned from one changed the next.

| Release | What it does | Plan |
| --- | --- | --- |
| 1.10 | In the IDE, fix `super().__init__()`, add command-line arguments, and let Step go into `__str__` and `__repr__` | none needed |
| 1.11 | Remove the week numbers, and let teachers choose which chapters and levels count, and for how many points | [plan08.md](plan08.md) |
| 1.12 | Add Arrange levels, for Parsons problems, and rebalance the types of levels | [plan09.md](plan09.md) |
| 1.13 | Add labs to complete in the IDE, and then retire Chapter 20 | [plan10.md](plan10.md) |
| 1.14 | Add topics and Parsons problems to the existing chapters | this one |
| 2.0 | Add the new chapters and labs | this one |

- **Why this order:** the new chapters have no week in CS 149, so the week numbers went first.
  Parsons problems came before the new chapters, so that those could be written with them from the start.
  Chapter 20 stayed until the labs could replace it.
- **When:** all of these come before the semester starts, so levels can be retired and the autograder can change along the way.
  During a semester, don't retire levels, since a course's autograder may still count them.
- **The limit was 150 levels** until now, and 10 in a chapter (from [plan02.md](plan02.md)).
  It becomes 200 in 1.14.
- **How the topics were chosen:** they are common in CS1 courses, even if CS 149 doesn't teach them.
  The new chapters are regular chapters, not extras, since each course can choose which ones count.

## Decisions

| Topic | Decision |
| --- | --- |
| Number of levels | Exactly 200 in 2.0, so the autograder's default becomes 200 + 50 = 250 points. In 1.14 it is 170 + 43 = 213. |
| Size of a chapter | 5 to 10 levels, or at most 9 if a lab comes after it, so that the numbers fit on one line in the Levels panel. |
| Cuts | None. Nothing has to go to make room. |
| Labs | 12: one every 2 chapters, except for a gap of 3 over type hints and testing, which don't suit a lab. Dice game moves to Chapter 13, and Sign-up sheet to 17. |
| Parsons problems | For practice with algorithmic thinking and composing the steps of a solution, which is often lost when students focus on syntax. Many chapters, and roughly 15% of the levels. Neither is a requirement, so a level that isn't about planning a solution gets another type. |
| Order of the new chapters | Classes and inheritance first, since they matter more. Recursion is last, as in many CS1 textbooks. |
| "Functions as objects" | Better than "values": in Python a function is an object, and the chapter now comes after Classes and objects. |
| "Working with data" | The new name for Nested data. "JSON and CSV" would describe only 2 of its 7 levels, so its introduction names them instead. Its id stays `nested`. |
| `namedtuple` | A level at the end of Classes and objects, as a short alternative to writing a class. |
| `datetime` | No level. It's a library to look up more than a CS1 idea, and `today()` gives a different answer each day, which is hard to check. It already works in the IDE, except for reading dates from text. Listed as a possible future topic. |
| Binary and hexadecimal | A possible future topic, next to Searching and sorting. Both are usually taught after CS1. |
| Dataclasses, decorators | Possible future topics. |
| Turtle graphics | A later release, mixed into the chapters. For now, `TODO.md` only lists the levels that could use it. |

## Chapters

**Bold** chapters are new or split.
"Was" counts the same chapter's levels now.

| # | Chapter | Was | New | Changes | Lab after |
| --- | --- | --- | --- | --- | --- |
| 1 | Values and variables | 6 | 7 | + Arrange: swap two variables | |
| 2 | Input, output, and modules | 7 | 8 | + Arrange: read, compute, print | Road trip |
| 3 | Expressions | 10 | 10 | `whole-program` becomes Arrange | |
| 4 | Decisions and logic | 9 | 9 | | Campground |
| 5 | Functions | 8 | 10 | + Write: default values and keyword arguments; + Arrange: functions that call each other; `global` in `local-global` | |
| 6 | Tuples | 4 | 6 | + Click: pack or unpack; + Arrange: return two values in order | What day is tomorrow? |
| 7 | Lists and for loops | 10 | 9 | − `parallel-lists` | |
| 8 | Changing lists | 5 | 9 | + `parallel-lists`; + Write: `zip()`; + Write: copy a list; + Arrange: move an element | Step counter |
| 9 | Type hints | 5 | 7 | + Click: calls that don't match the hints; + Arrange: return a value or `None` | |
| 10 | Testing with assert | 7 | 8 | + Arrange: test that a list didn't change | |
| 11 | Strings and characters | 9 | 9 | | Secret messages |
| 12 | Counting with dictionaries | 5 | 6 | + Arrange: the first character that appears once | |
| 13 | While loops and random | 9 | 9 | | Dice game |
| 14 | Sets and membership | 6 | 8 | + Predict: union, intersection, difference; + Click: which lines change the set? | |
| 15 | Slicing and string methods | 9 | 9 | `nums[:]` in `slice-basics` | *Subtitles* |
| 16 | File I/O | 9 | 8 | − 3 levels to Chapter 17; + Choose: file modes; + Arrange: copy some of a file's lines to a new file | |
| 17 | **Errors and exceptions** (`errors`) | — | 7 | `try-except`, `file-not-found`, `skip-bad-data`; + Click: which `except` runs?; + Write: `raise`; + Write: test for an error with `pytest.raises`; + Predict: `finally` | Sign-up sheet |
| 18 | Dictionaries in depth | 8 | 9 | + Fill: `Counter` and `defaultdict` | |
| 19 | Comprehensions | 7 | 9 | + Write: conditional expressions; + Predict: `any()` and `all()`; `set-comprehension` becomes Arrange | *Compare two texts* |
| 20 | **Grids and nested loops** (`grids`) | — | 6 | `list-of-lists`, `nested-loops`, `every-pair`, `row-totals`; + Click: rows and cells; + Predict: change a grid, and `[[0] * 3] * 3` | |
| 21 | Working with data | 10 | 7 | the other 6 levels; + Arrange: combine two kinds of records | Bike share |
| | **Total in 1.14** | **143** | **170** | + 27 levels | 8 labs |
| 22 | **Classes and objects** | — | 10 | see below | |
| 23 | **Inheritance** | — | 6 | see below | *Transit cards* |
| 24 | **Functions as objects** | — | 6 | see below | |
| 25 | **Recursion** | — | 8 | see below | *Folder sizes* |
| | **Total in 2.0** | | **200** | + 30 levels | 12 labs |

| | Write | Fill | Predict | Click | Choose | Arrange |
| --- | --- | --- | --- | --- | --- | --- |
| 1.13 | 48 | 16 | 39 | 12 | 17 | 11 |
| 2.0 | 60 | 19 | 49 | 21 | 23 | 28 |

- **Gaps after 1.12,** which guided the types of the new levels: Chapters 1, 2, 3, 5, 6, 8, 9, 10, 15, and 18 had no Arrange level; 2, 6, 7, 8, 9, 11, 14, 17, 18, and 19 had no Click level; and 5, 7, 11, 12, 15, and 16 had no Choose level.
  (These are the old numbers of the chapters.)
- **Conditional expressions are in Chapter 19,** not 4, which is full because of its lab.
  The new level uses them in a comprehension, where they are the most useful.
- **Copying a list:** slices aren't taught until Chapter 15, so Chapter 8 uses `list(nums)`.
  The retired `copy-list` has a good lesson to start from, but its task didn't match, so this is a new level with a new id.
- **The titles, tasks, and types can change** as the levels are written, as long as the limits hold and 2.0 has 200.

### The new chapters

| Chapter | Levels |
| --- | --- |
| 22 Classes and objects | Click: parts of a class · Predict: attributes · Write: `__init__` · Write: a method · Predict: two names for one object · Fill: `__str__` · Write: `__eq__` · Choose: common mistakes (Ex: no `self`) · Arrange: search a list of objects · Write: `namedtuple` |
| 23 Inheritance | Predict: what a subclass inherits · Click: which method runs? · Arrange: `super().__init__()` · Write: override a method · Predict: a list of different kinds of objects · Choose: *is a* or *has a*? |
| 24 Functions as objects | Click: a function or a call? · Write: sort with `key=` · Fill: a `lambda` as the key · Predict: `map()` and `filter()` · Arrange: the top scores · Choose: `lambda`, `def`, or a comprehension? |
| 25 Recursion | Click: base case and recursive call · Predict: trace the calls · Write: count down to a base case · Choose: what goes wrong (Ex: `RecursionError`) · Arrange: reverse a string · Write: add up a list · Arrange: add up nested lists · Choose: a loop or recursion? |

### The new labs

All four are in 2.0.
*Italics* in the table above mark them.

- **Subtitles** (`subtitles`, after 15): fix a movie's subtitles that appear too early or too late.
  Take apart lines such as `00:01:15 Where are we?` with slices and string methods, shift each time by some seconds, and put the lines back together.
  The lines are in a list, since files come in the next chapter.
- **Compare two texts** (`compare-texts`, after 19): the words that two files share, the most common words in each, and how alike they are.
  Uses dictionaries, sets, and comprehensions.
- **Transit cards** (`transit-cards`, after 23): a class for a fare card, with subclasses for a student card and a day pass.
  This covers Chapters 22 and 23.
- **Folder sizes** (`folder-sizes`, after 25): total, search, and list folders inside folders (a nested dictionary), and sort the largest by a key.
  This covers Chapters 24 and 25.

Chris should check the new labs against the CS 149 homework, since plan 10 avoided repeating it.

**The labs that move** (in 1.14):

- **Dice game** goes from Chapter 14 to 13.
  It needs a `while` loop, `random`, and a tally.
  A straight can be found with a sorted list (Chapter 8) instead of a set.
  Only the solution and the versions in `wrong/` use a set, so those change, but the instructions, starter code, and tests don't.
- **Sign-up sheet** goes from Chapter 16 to 17, along with `try`.

Their ids stay the same, so students' workspaces still work.
Chapters 13 and 15 now have the limit of 9 levels, so the Parsons problems that would have made them 10 are replaced by new levels in Chapters 14 and 16.

## Changes to the IDE (1.14)

### While a program runs

Students stop a program before they start another one or edit the code.
This is the same for Run, Test, Debug, and code that they run in the shell.

| | Run / Stop | Test | Debug / Step | The code |
| --- | --- | --- | --- | --- |
| Nothing is running | Run | on | Debug | can be edited |
| After Run or Test | Stop | **disabled** | **disabled** | **read-only** |
| Debugging | Stop | **disabled** | Step | read-only |

- Everything goes back when the program ends or is stopped.
  Test and Debug are enabled only if the current file can be tested or debugged.
- **Keys:** `F5`, `F6`, and `F7` (and their `Ctrl` versions) don't start anything while a program is running.
  Today, they stop it and start over.
  `F7` still steps while debugging.
- **Read-only:** typing in the code shows "Stop the program to edit.", as it does now while debugging.
  Other files can still be opened to read.
- **No flicker:** the buttons change when Run becomes Stop, after 0.1 seconds.
  The keys and the editor don't wait.
- **Stop gets a shortcut, `Shift+F5`,** as in VS Code.
  Now, only `Ctrl+C` stops a program, and only in the shell.
  Make `Ctrl+C` work anywhere on the page too, if no text is selected (otherwise it copies), since many Chromebooks have no function keys.
  When nothing is running, `Shift+F5` does nothing, so that pressing it late doesn't reload the page.
- Opening a lab, changing workspaces, and Reset still stop the program, as they do now.
- **Where:** `launch()`, `execute()`, `drawButtons()`, `setDebugged()`, and the key handler in `app/ide.js`.
  Update the Stop button's tooltip, the Shortcuts in the IDE's help, `docs/ide.md`, and any check in `check_ide.mjs` that starts one program during another.

### Python

I ran about 60 short programs on these topics in Python 3.14 and in PyTrail's Skulpt.
Most match.
These don't:

| Problem | Affects | Fix |
| --- | --- | --- |
| `id()` counts up from 0, for as long as the page is open. It also keeps every object it has seen, so memory grows | the IDE, Chapter 22 | See below |
| An object prints as `<__main__.Dog object>`, without `at 0x...` | Chapter 22, before `__str__` | Show its `id()` in hexadecimal, as Python does |
| `a != b` is `True` for equal objects if the class defines only `__eq__` | Chapter 22 | `!=` uses the opposite of `__eq__`, unless there is a `__ne__` |
| An object with `__eq__` but no `__hash__` can go in a set | Chapter 22 | Raise Python's `TypeError` |
| A `namedtuple` with a missing argument has other wording in its error | Chapter 22 | Use Python's |
| `break` and `continue` in a `with`, or a `try` that has a `finally`, don't skip the rest of the block | Chapters 16 and 17 | Correct the compiled code |
| After `break` or `continue` leaves a `try`, a later error goes back to its `except` | Every chapter with `try` | Correct the compiled code |
| `Counter` prints in the wrong order | Chapter 18 | Order by count |

**How `id()` will work:** an id looks like an address in memory (a large multiple of 16), and the same object always has the same one.
Each Run or Reset starts from a new place, as a new Python process does, so students don't learn to expect certain numbers.
Ids are kept in a `WeakMap`, which doesn't keep the objects.
Two ids are equal exactly when `is` says that the objects are the same, including for small integers and strings.

These go in `app/fixes.js` (and `app/modules.js` for `collections`), with programs in `PROGRAMS` in `tests/test_ide.py`, or separate tests for ids, which can't match Python's exactly.
Sets can also print in another order than in Python, so no level depends on that.

## What happens to TODO.md

In the first commit, `TODO.md` becomes only a list of **ideas for the future**, with no status, history, or decisions about a release.
Plans hold those.
Everything in it has one place to go:

| Section now | Where it goes |
| --- | --- |
| Status and history at the top | `docs/README.md`, whose table already says what each plan did. Add the few facts that are only here (Ex: the pilot in Fall 2026). |
| Roadmap to 2.0, Room for new levels | This plan, as a short record of the releases and the reasons for their order |
| Parsons problems, Types of levels | This plan. The advice on choosing a type is already in `docs/levels.md`. |
| Labs, New topics | This plan |
| Possible future topics | Stays, with the additions below |
| Ideas for the IDE | Stays |
| Topics to cut | Stays, as "Levels that could be cut" if room is needed, with the reasons not to |

- **Added to the future topics:** binary and hexadecimal (after Searching and sorting), decorators (after `*args` and `**kwargs`), dataclasses, `datetime`, and turtle graphics, with the levels that could use them.
- **Links:** `docs/levels.md`, `docs/design.md`, `docs/archive.md`, `README.md`, and plans 8 to 10 link to sections that move, so point them to the new places.
  That is the only change to the old plans.
- **From then on,** an idea leaves `TODO.md` when a plan takes it up, so nothing is in both.
  `docs/development.md` says so.

### Turtle graphics later

The levels that could use turtle graphics are listed in [TODO.md](../TODO.md#turtle-graphics).
New levels on that list are written so that their idea doesn't depend on their example.

## Implementation

- **Levels:** `levels/*.md`, in the format of `docs/levels.md`.
  Files after `16` are renumbered with `git mv`.
  Every level keeps its id, so moving one is safe.
  Reword the lessons that depend on their place: `count-long-words` and `warm-cities` ("this chapter"), and any new link to a level that now comes later.
- **`build.py`:** `rate()` counts a class like a function when it rates Predict levels.
  Use `difficulty:` where the rules miss what makes recursion hard.
- **`tests/test_levels.py`:** a new test of the limits: 5 to 10 levels in a chapter, 9 with a lab, and at most 200 in all.
  Update the expected 143 points in `test_grader.py`.
- **Labs:** four folders in `labs/`, following `docs/labs.md`.
  Sign-up sheet changes to `after: errors`, and Dice game to `after: while`, with a solution that has no set.
- **Converted levels** (`whole-program`, `set-comprehension`) keep their credit, as in 1.12.
- **Autograder:** the code doesn't change, and no one uses `settings.json` yet, so the docs don't say how to update one.
- **Docs:** `CLAUDE.md`, `README.md`, `docs/design.md`, and `docs/archive.md` (the counts, and the limits, which change in 1.14); `docs/objectives.md` (new topics and chapter numbers); "Matching the course" in `docs/levels.md`; `docs/grading.md`, `docs/labs.md`, `docs/ide.md`, `docs/README.md`, and `CHANGELOG.md`.

## Commits

On `main`, each one reviewed by Chris before it's committed.
Nothing is pushed until Chris says so, at each release.

**Version 1.14**

1. **Plan:** `plans/plan11.md`, and `TODO.md` as a list of ideas.
2. **One sentence per line in the docs:** `README.md`, `CLAUDE.md`, `TODO.md`, `CHANGELOG.md`, `docs/`, and `plans/`.
   See [below](#one-sentence-per-line).
3. **One sentence per line in the levels and labs.**
4. **IDE while a program runs:** the buttons, the keys, read-only code, and a shortcut for Stop.
5. **Fix Python:** `id()`, classes, `finally`, and `collections`.
6. **Split the two chapters,** rename Nested data, move `parallel-lists` and the two labs, and add the test of the limits.
7. **New levels in Chapters 1–8,** and `whole-program`.
8. **New levels in Chapters 9–15.**
9. **New levels in Chapters 16–21,** and `set-comprehension`.
10. **Release 1.14.0.**

**Version 2.0**

11. **Classes and objects.**
12. **Inheritance.**
13. **Functions as objects.**
14. **Recursion.**
15. **Labs:** Subtitles, Compare two texts, Transit cards, and Folder sizes, one commit each.
16. **Release 2.0.0:** the counts in the docs, the changelog, and this plan's status.
    Just before the release, review all of `docs/objectives.md` against the final levels and labs, so that the list is accurate, with nothing missing and nothing extra.

Commits 6 to 9 are pushed together, since Tuples and the split chapters reach 5 levels only when they are all in.
The test of the smallest size is added in commit 9.
Teachers need the new autograder after each release.

### One sentence per line

When a paragraph is wrapped at a certain width, changing a few words moves the rest of its lines, and the diff hides what changed.
With one sentence on each line, a diff shows which sentences were changed, added, or removed.

- Only line breaks change in these commits, not words.
  To check that, the HTML of each page has to be the same before and after, not counting whitespace, and so does everything that `build.py` writes.
- Code blocks and tables stay as they are.
  A list item's later sentences are indented to line up with its first one.
- In the levels, each term, each choice of a question, and each setting has to stay on one line, because `build.py` reads them that way.
- `CLAUDE.md` and `docs/development.md` get the rule, so that new text follows it.

## Left out

- Everything that stays in `TODO.md`.
- `strptime()` and `fromisoformat()` in `datetime`.
  `docs/ide.md` will say that they are missing.
- Settings that choose chapters in the app.
  Teachers choose what counts in the autograder, as they do now.

## Verification

- After each commit: `python build.py`, `pytest`, `ruff check .`, and `node tests/check_browser.mjs`.
  Also `node tests/check_ide.mjs` after commits 4 and 5 and the labs.
- Check each new level against "Writing good levels" in `docs/levels.md`, and its text for "it" without a clear meaning.
- After commit 1: every link to `TODO.md` works, and each fact in the old file is in exactly one place.
- By hand, in the IDE: the buttons, the keys, and typing, pasting, and undo in the code, during a long program, one that waits for `input()`, a test, and debugging, and after Stop.
  Stop each one with `Shift+F5`, and with `Ctrl+C` in the code.
  Also `id()` before and after Reset, and `hex(id(x))` beside a printed object.
- By hand, in the app: the Levels panel on a computer and a phone, where no chapter's numbers should wrap.
  Do each new chapter and lab from its instructions alone.
- Load a progress file from 1.13 (including `whole-program` and `set-comprehension`), and check that all of its credit is still there.
  Score it with the new autograder: out of 213 points in 1.14, and 250 in 2.0.
