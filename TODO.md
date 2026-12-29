# PyTrail: status and next steps

Built during Week 10 of Fall 2026, extended to cover the gaps found in the homework and quizzes (see
[plan02.md](plans/plan02.md)), revised after testing every level on a phone (see
[plan03.md](plans/plan03.md)), and revised again after a review of every toolbox (see
[plan04.md](plans/plan04.md), released as 1.5.0). All 150 levels, in 20 chapters, are written and tested,
and CS 149 used the app in Fall 2026. It has been piloted from start to finish, and the issues found were
fixed. PyTrail then moved from the course's repository to its own (see the [README](README.md)).

Version 1.6 added the [IDE](docs/ide.md) (see [plan05.md](plans/plan05.md)), 1.7 made the interpreter work more like
Python (see [plan06.md](plans/plan06.md)), 1.9 added a debugger to the IDE (see [plan07.md](plans/plan07.md)), 1.10
added command-line arguments, 1.11 removed the week numbers and let teachers choose what counts (see
[plan08.md](plans/plan08.md)), and 1.12 added Arrange levels, for Parsons problems (see [plan09.md](plans/plan09.md)).

The next goal is version 2.0, which makes PyTrail useful to more CS1 courses than CS 149. It's planned for before the
Spring 2027 semester starts.

## Roadmap to 2.0

Each release is useful on its own, and the version numbers may change. A large one gets its own plan just before it
starts, since what we learn from one release will change the next. Until then, its decisions are kept here.

| Release | What it does | Plan |
| --- | --- | --- |
| 1.10 (released) | In the IDE, fix `super().__init__()`, add command-line arguments, and let Step go into `__str__` and `__repr__` | none needed |
| 1.11 (released) | Remove the week numbers, and let teachers choose which chapters and levels count, and for how many points | [plan08.md](plans/plan08.md) |
| 1.12 (released) | Add Arrange levels, for [Parsons problems](#parsons-problems), and rebalance the [types of levels](#types-of-levels) | [plan09.md](plans/plan09.md) |
| 1.13 | Add [labs](#labs) to complete in the IDE, and then retire Chapter 20 | [plan10.md](plans/plan10.md) |
| 2.0 | Add the [new topics and chapters](#new-topics), and more Parsons problems, up to 200 levels | not written |

- **Why this order:** the new chapters have no week in CS 149, so the week numbers go first. Parsons problems come
  before the new chapters, so that those can be written with them from the start. Chapter 20 stays until the labs
  can replace it.
- **When:** all of these come before the semester starts, so levels can be retired and the autograder can change along
  the way. During a semester, don't retire levels, since a course's autograder may still count them.
- **The limit of 150 levels** holds until 2.0. Then it becomes 200 in `CLAUDE.md`, `docs/design.md`, and
  `docs/archive.md`. The limit of 10 levels per chapter (from [plan02.md](plans/plan02.md)) may also have to change,
  since Chapters 3, 7, and 19 are full.

### Room for new levels

| | Levels |
| --- | --- |
| Now | 150 |
| Retire Chapter 20 (7), and make the 3 cuts in [Topics to cut](#topics-to-cut) | −10 |
| Topics added to the existing chapters | +10 |
| Five new chapters | +30 |
| New Parsons problems in the existing chapters | +14 |
| Not yet assigned | +6 |
| **Total** | **200** |

These are estimates. One of the three cuts is already covered by retiring Chapter 20 (`review-unique`), so one more
level has to be cut, or one fewer added.

## Parsons problems

A new type of level, in which the student puts lines of code in order.

**Why:** students need more practice with algorithmic thinking, and with composing the steps of a solution. That is
often lost when they focus on syntax.

**Decided:**

- At least 15% of the levels (30 of 200), and at least one in each chapter: the 11 converted in 1.12, 14 new ones in the
  existing chapters, and about 6 of the 30 levels in the new chapters.
- Don't break what works, or add Parsons problems for their own sake. Each one should be about planning a solution.
  If a chapter has no good one, look for a better problem before forcing it.
- They are called Arrange levels in the app. Students set the order and the indentation, and some levels have an extra
  line. The program is run and checked, so any order that works is right. See [plan09.md](plans/plan09.md) for the rest.

## Types of levels

The learning objective decides the type of a level. After that, each chapter should have a variety of types. Version
1.12 changed the type of 15 levels, and [plan09.md](plans/plan09.md#balance-of-the-levels) has the number of each type
in each chapter. When adding levels to the existing chapters, start with the gaps that are left:

- **No Arrange level:** Chapters 1, 2, 3, 5, 6, 8, 9, 10, 15, and 18.
- **No Click level:** Chapters 2, 6, 7, 8, 9, 11, 14, 17, 18, and 19. Some ideas are the parts of a comprehension (18),
  and the lines that change a list in place (8).
- **No Choose level:** Chapters 5, 7, 11, 12, 15, and 16.

## Labs

After every few chapters, an optional lab: a longer program that a student could write in one or two class periods,
alone or in class. Students complete it in the IDE, not as a level.

**Decided:**

- **About 8 of them:** after Chapters 2, 4, 6, 8, 11, 14, 16, and 19. The new chapters in 2.0 will need a few more.
- **They replace Chapter 20.** They are cumulative, so students choose the right tools from earlier chapters without
  hints, which was the purpose of the final review. All 7 of its levels are retired.
- **Feedback, not grades:** the IDE's Test button checks the basic requirements, and students are encouraged to write
  their own tests. Nothing is tracked, not even which ones have passed, since students can edit the tests. A course can
  grade them with its own autograder and hidden tests.
- **The instructions are a page in the app,** and the IDE opens in another tab, so that they can be side by side.
- **Opening one makes a workspace** in the IDE, and opening it again never replaces the student's work.

See [plan10.md](plans/plan10.md) for the rest.

## New topics

Chosen because they are common in CS1 courses, even if CS 149 doesn't teach them. The new chapters are regular
chapters, not extras, since each course can choose which ones count.

**New chapters**, after Chapter 19:

| Chapter | Levels | Topics |
| --- | --- | --- |
| Functions as values | 5 | `sorted()` with `key=`, then `lambda`, then `map()` and `filter()` |
| Recursion | 7 | tracing, base cases, strings and lists, nested lists |
| Classes and objects | 9 | attributes, `__init__`, methods, `__str__`, `__eq__`, lists of objects |
| Inheritance | 5 | subclasses, `super()`, overriding a method, and dataclasses (which might fit better in Classes) |
| Binary and hexadecimal | 4 | converting between bases, and a few bitwise operators |

**Added to the existing chapters** (about 10 levels):

- Default values and keyword arguments in your own functions; keyword arguments appear only for `print` now.
- Conditional expressions (`"even" if n % 2 == 0 else "odd"`).
- Copying a list with `nums[:]` or `list(nums)`. `list-aliasing` shows why a copy matters, but no level shows one.
- `zip()` for parallel lists; `parallel-lists` loops over the indexes.
- `any()` and `all()`.
- Set operations, such as union and intersection.
- `raise` and `finally`.
- Changing a grid (a list of lists), including why `[[0] * 3] * 3` goes wrong.
- `Counter` and `defaultdict`.
- The `global` statement, as a step in `local-global`, not a level.

**What Skulpt needs:** these topics already run, except for `dataclasses`, which it doesn't have. The
[objectives](docs/objectives.md) also need sections for the new chapters.

## Possible future topics

Not planned for 2.0:

- **Searching and sorting** (binary search, sorting algorithms, counting steps): usually taught in CS2.
- **`doctest`:** examples in a function's docstring. Skulpt doesn't have it, and it can't test programs that use
  `input()` (see [plan10.md](plans/plan10.md#why-not-doctest)).
- **Regular expressions:** Skulpt's `re` has no `sub()` or `fullmatch()`.
- **Generators:** these work in Skulpt.
- **`match` and `:=`:** Skulpt can't run either one (see [pyodide.md](docs/pyodide.md)).
- **`pprint` and other modules:** Skulpt has no `pprint`. It has `datetime` and `itertools`.
- **`*args` and `**kwargs`:** these work in Skulpt.

## Ideas for the IDE

- **Exam mode:** hide other workspaces and the links to the levels during a quiz or exam.
- **Host everything on pytrail.org:** CodeMirror, Skulpt, and the fonts come from CDNs, which a lockdown browser
  or a school's network may block.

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
3. **Merge `mixed-types` into `type-conversion` (Expressions).** They overlap, as both have
   expressions like `"Age: " + 19` and `int("3")`, though `mixed-types` is now a Click level about the
   type of each result. It was added on purpose to fill a gap found in the homework and quizzes (see
   [plans/plan02.md](plans/plan02.md)), so the merged level would have to keep its "find each operand's type
   first" idea.

Not to cut: `split-fields` (Slicing) and `parse-fields` (Files) look alike, but `parse-fields` adds
reading a file, in the next chapter.
