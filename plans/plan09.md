# PyTrail: plan to add Parsons problems (1.12)

**Status:** finished, and released as 1.12.0 on December 28, 2026. Part of the
[roadmap to 2.0](../TODO.md#roadmap-to-20). These things changed along the way:

- Most lessons still show a complete example, since a clear lesson matters more than hiding the structure of the answer.
- After a review of a colleague's app for Parsons problems, a syntax error in an Arrange level gets a specific hint, and
  faint guides show the blocks.
- If the mixed-up lines come out in the solution's order, `build.py` mixes them again instead of stopping.

## Context

Students need more practice with algorithmic thinking: composing the steps of a solution, without getting stuck on
syntax. A Parsons problem gives them the lines, and they work out the order and the indentation.

It's also a chance to rebalance the levels. Of the 150, 63 are Write and 45 are Predict, but only 9 are Click. Some of
the Write levels are really about the order of the steps, and some of the Predict levels about recognizing which code
does what. Those change type, with the same objective and id.

## Decisions

| Topic | Decision |
| --- | --- |
| Name | `type: arrange`, or an Arrange level. The docs say that these are Parsons problems. |
| What students work out | The order and the indentation. Some levels also have an extra line that doesn't belong, and the page says how many. |
| Checking | Run the arranged program with the level's checks, like a Write level. Any order that works is right. |
| Moving lines | Tap or click, then buttons or keys. With a mouse, lines can also be dragged. |
| Saved work | A converted level keeps its id, credit, and attempts. Only the old draft on its screen is dropped, which already happens when a level changes type. `FORMAT` doesn't change. |
| Number of levels | Stays at 150. This release changes the type of 15 levels and adds none. |

## Balance of the levels

The learning objective decides the type of a level, and variety within each chapter comes second. A level changes type
only if the new type practices its objective at least as well. That gives 15 changes: 10 Write levels and 1 Predict
level become Arrange, and 4 Predict levels become Click.

This is each chapter after the changes, with the old number in parentheses where it differs:

| Chapter | Write | Fill | Predict | Click | Choose | Arrange |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Values | 2 | 0 | 1 | 1 | 2 | 0 |
| 2 Input, output | 4 | 0 | 2 | 0 | 1 | 0 |
| 3 Expressions | 2 | 0 | 5 (6) | 1 (0) | 2 | 0 |
| 4 Decisions | 2 (3) | 0 | 2 (3) | 2 (1) | 2 | 1 |
| 5 Functions | 2 | 2 | 2 (3) | 2 (1) | 0 | 0 |
| 6 Tuples | 1 | 1 | 1 | 0 | 1 | 0 |
| 7 Lists, for loops | 4 (5) | 2 | 3 | 0 | 0 | 1 |
| 8 Changing lists | 2 | 0 | 2 | 0 | 1 | 0 |
| 9 Type hints | 2 | 1 | 1 | 0 | 1 | 0 |
| 10 Testing | 3 | 0 | 0 | 2 | 2 | 0 |
| 11 Strings | 3 (4) | 3 | 2 | 0 | 0 | 1 |
| 12 Counting | 2 (3) | 0 | 1 | 1 | 0 | 1 |
| 13 While loops | 3 (4) | 1 | 2 | 1 | 1 | 1 |
| 14 Sets | 2 (3) | 0 | 2 | 0 | 1 | 1 |
| 15 Slicing | 3 | 1 | 4 | 1 | 0 | 0 |
| 16 File I/O | 3 (5) | 2 | 1 (2) | 1 (0) | 0 | 2 |
| 17 Dictionaries | 2 (3) | 0 | 4 | 0 | 1 | 1 |
| 18 Comprehensions | 3 | 2 | 1 | 0 | 1 | 0 |
| 19 Nested data | 3 (4) | 1 | 3 (4) | 0 | 1 | 2 |
| 20 Final review (retires in 1.13) | 5 | 0 | 1 | 1 | 0 | 0 |
| **Total** | **53 (63)** | **16** | **40 (45)** | **13 (9)** | **17** | **11 (0)** |

### To Arrange

The order or the indentation is the point, and the solution has several lines.

| Level | Was | The mistake to avoid | Extra line |
| --- | --- | --- | --- |
| `elif-letter-grade` | Write | starting a second if statement | `if score >= 80:` |
| `find-largest` | Write | starting at 0 | `largest = 0` |
| `search-digit` | Write | returning `False` inside the loop | `else:` |
| `use-up-counts` | Write | not checking for a count of 0 | `if ch not in counts:` |
| `while-true-break` | Write | adding the word before testing it | none |
| `first-repeat` | Write | adding the word before testing it | none |
| `skip-bad-data` | Write | putting the loop inside the `try` | none |
| `count-long-words` | Write | looping over a line's characters | `for word in line:` |
| `group-lists` | Write | adding the first word twice | `groups[letter] = [word]` |
| `row-totals` | Write | not starting over for each row | none |
| `every-pair` | Predict | pairing an element with itself | `for j in range(len(nums)):` |

- `every-pair` only prints the pairs now. It becomes a function that uses the pattern: whether any two numbers in a
  list add up to a target.
- Each mistake becomes a `### Wrong`, unless the level has it already. `require` and `forbid` go, since the lines
  settle what is used. Lessons that show the whole structure of the answer (`while-true-break`, `group-lists`,
  `elif-letter-grade`, `every-pair`) are shortened to a fragment or a description.

### To Click

The objective is to recognize something in the code, or to say which lines run.

| Level | Was | The steps, roughly |
| --- | --- | --- |
| `mixed-types` | Predict | click every expression that is a `float`, then a `str`, then a `TypeError`. This keeps its idea of finding the operands' types first, and overlaps less with `type-conversion`. |
| `nested-if` | Predict | click the line that prints for given values of `temp` and `raining`, and the conditions that are checked |
| `local-global` | Predict | click where each local and each global variable is assigned, and the line with a `NameError` |
| `try-except` | Predict | click the lines that run for `"12"`, then for `"x"`, and the line that raises the error |

`build.py` works out the answers to Predict levels, but a Click level's are marked by hand, so each one needs to be
confirmed by running the code in Python.

### What stays, and why

- **Most Predict levels:** the objective is the value of an expression (precedence, indexes, slices, methods), or
  following a loop. Arranging lines or clicking wouldn't practice that.
- **`most-common` was the closest call.** It would make a good Arrange level, but it's one of only two trace tables,
  and the trace is what shows how ties work.
- **Write levels from the list in `TODO.md`:** `roll-until-six` is the only one that writes `randint`, and
  `csv-records` the only one that uses `csv`. `input-until-repeat` lets students write a `while True` loop in Chapter
  14 after arranging one in Chapter 13. `warm-cities` is Chapter 19's final problem.
- **What is lost:** no other Write level needs `elif`, and the only other one for "best so far" is
  `review-busiest-day`, in Chapter 20. That was accepted.

### What is left for 2.0

The changes can't reach every chapter. [TODO.md](../TODO.md#types-of-levels) lists the chapters that still have no level
of some type, to guide the new levels.

## How it works for students

- **Two lists:** "Your program", with line numbers and any starter code fixed at the top, and below it "Lines to use"
  (Ex: "1 of these is extra").
- **Adding:** click or tap a line to put it after the selected line, or at the end. It's indented like the line above
  it, or one more after a colon, as in the editor. It's then selected, so the next one goes after it.
- **Changing:** buttons move the selected line up or down, indent it less or more, or put it back.
- **Keyboard:** Tab and the up and down arrows go between lines, and Enter adds or selects one. While a line is
  selected, the arrows move and indent it, Delete puts it back, and Esc ends the selection. Screen readers hear the
  line's new place.
- **Mouse:** drag a line into the program, within it, or back out. How far right it's dropped sets the indentation.
- **Check:** with nothing placed, or lines left over when none are extra, it says so and doesn't count an attempt.
  Otherwise the program runs, and an error marks its line in red. For a syntax error, the hint is about order and
  indentation, since every line is right by itself.
- **Show me, Hint, and Clear** work as they do now.

## Implementation

**`build.py`**
- Add `arrange` to `TYPES` and `ADD`, and a section `### Extra` with the extra lines. `add_arrange()` calls
  `add_runnable()`, and also requires a `Check` or `Output`.
- It writes `pieces` (the solution's lines after `Starter`, plus the extras, without indentation) and `extras` (how
  many). `lines` is already a setting. The pieces are ordered by a hash of the level's id and the line, so the order
  is the same in every build. The build stops if that is the solution's order.
- `rate()`: Beginner with no blocks, Advanced with nested blocks and 6 or more lines to place, otherwise Intermediate.

**`app/app.js`, `app/style.css`**
- `arrangeSpace()`, in `SPACES`, has the same methods as the other workspaces, and checks with
  `Py.check(level, code)`.
- The draft is a list of the placed lines with their indentation, so it survives a change in the order of `pieces`
  (Ex: `["total = 0", "for n in nums:", "    total += n"]`). A draft with a line that the level no longer has is
  ignored.
- `answer()` is the whole program as text, so attempts are readable. `fileDraft()` rebuilds a draft from it, and gives
  none for an old Write answer that doesn't match the pieces.
- Dragging uses pointer events, for a mouse only. The browser's own drag and drop would set off the `drop` listener
  that counts pasted text.
- On a phone, each indent is drawn narrower, and the buttons are big enough to tap. Colors use the existing variables.

**`app/python.js`:** the different hint for a syntax error in an Arrange level.

**`grader/test_pytrail.py`:** `pasted_answers()` skips types that aren't typed. Otherwise a student who pasted part of
an answer before its level was converted could be flagged. `typed()` already gives 0 for a new type.

**Tests**
- `test_levels.py`: Arrange levels join `RUNNABLE`, so solutions and `### Wrong` answers run in Python and Skulpt.
  Also test `pieces`, the ratings, and that every extra line is used in a `### Wrong`.
- `check_browser.mjs`: solve and reject every Arrange level; add lines by click, by keyboard, and by mouse; the draft
  after a reload; a Write draft and progress file from before the conversion; Clear and Show me. It uses
  `find-largest` and `group-lists` as its examples of Write levels, so use `filter-odds` and `tally-letters` instead.
- `test_grader.py`: a converted level with pasted text. Make `grader/pytrail.json` again with `--sample`.

**Docs:** `levels.md` (how to choose a type from the objective; the new type, its ratings, and rules for good ones: an
extra line is valid Python and a real mistake, the lesson doesn't show the structure, and a `### Wrong` never loops
forever, which would hang `pytest`), `design.md`, `internals.md`, `objectives.md`, `CLAUDE.md` (the list of plans),
`CHANGELOG.md`, and `TODO.md`.

## Commits

Each one is reviewed before it's committed, on `main`.

1. **Plan:** `plans/plan09.md`, and the decisions and the gaps that are left in `TODO.md`.
2. **Arrange levels, by click and keyboard:** everything above except dragging, with `row-totals` converted to try it.
3. **Dragging with a mouse.**
4. **Convert the levels in Chapters 4–14** (6 levels).
5. **Convert the rest, in Chapters 16–19** (4 levels).
6. **Change the 4 Predict levels to Click.** This doesn't depend on the others.
7. **Release 1.12.0:** the changelog, `TODO.md`, and this plan's status.

Teachers need the new autograder after this release, as they will after each one before 2.0.

## Left out

- New levels of any type, which come with 2.0.
- Dragging with a finger, and hints that point at the first wrong line (any order that works is right, so there may be
  no one "wrong" line).

## Verification

- `python build.py`, `pytest`, `ruff check .`, `node tests/check_browser.mjs`, and `node tests/check_ide.mjs` (the IDE
  shares `python.js`).
- By hand, at `http://localhost:8000/`: solve `row-totals` with only a mouse, only the keyboard, and only taps at a
  phone's width, in both themes. Try `count-long-words` on a real phone, since it has the deepest indentation.
- In 1.11, finish a Write level and a Predict level that change type, and then open them in the new version: the
  credit and attempts are still there. Do the same by loading a progress file from 1.11.
