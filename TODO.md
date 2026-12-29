# PyTrail: ideas for the future

None of these are planned. When a [plan](docs/README.md#plans) takes up an idea, move what is here into the plan, so
that nothing is in both places. The current plan is [plan11.md](plans/plan11.md), for versions 1.14 and 2.0.

## Topics

None of these have to be added. They are only topics that might be relevant for PyTrail, with what we know about each one.

- **Searching and sorting** (binary search, sorting algorithms, counting steps): usually taught in CS2.
- **Binary and hexadecimal** (converting between bases, bitwise operators): usually taught in a computer systems course.
  These work in Skulpt.
- **`doctest`:** examples in a function's docstring. Skulpt doesn't have it, and it can't test programs that use
  `input()` (see [plan10.md](plans/plan10.md#why-not-doctest)).
- **Regular expressions:** Skulpt's `re` has no `sub()` or `fullmatch()`.
- **Generators:** these work in Skulpt.
- **`match` and `:=`:** Skulpt can't run either one (see [pyodide.md](docs/pyodide.md)).
- **`datetime`:** dates, `timedelta`, and `strftime()` work in Skulpt, but reading a date from text (`strptime()` and
  `fromisoformat()`) doesn't. A level can't check today's date, which changes.
- **`pprint` and other modules:** Skulpt has no `pprint`. It has `itertools`.
- **Dataclasses:** Skulpt doesn't have the module, and PyTrail removes the type hints that a dataclass needs
  (`removeHints()` in `app/fixes.js`).
- **`*args` and `**kwargs`:** these work in Skulpt.
- **Decorators:** these follow naturally after `*args` and `**kwargs`.

## Turtle graphics

Turtle graphics would be mixed into the chapters, not have a chapter of their own. The most valuable places are early,
to see the order of the steps and what a loop does, and later, to show that several turtles are separate objects. Skulpt
has a `turtle` module, but it hasn't been tested in PyTrail, and the tests run Skulpt in Node, which has nothing to draw
on. The IDE leaves turtle graphics out on purpose now (see [its design](docs/ide.md#design-decisions)).

PyTrail will have 200 levels, its limit, so turtle graphics would extend or replace levels like these:

| Idea | Levels |
| --- | --- |
| The order of steps | `import-math`, and the new Arrange level in Chapter 2 |
| Functions | `def-double`, and the new Arrange level in Chapter 5 |
| Loops | `for-each`, `fill-range`, `while-goal`, `random-basics` |
| Nested loops and grids | `nested-loops`, and the new level about changing a grid |
| Objects and methods | the new levels in Chapter 22 about attributes, two names for one object, and a list of objects |
| Recursion | the new level in Chapter 25 that traces the calls (Ex: a tree) |

A lab that draws pixel art would also be possible.

## Ideas for the IDE

- **Exam mode:** hide other workspaces and the links to the levels during a quiz or exam.
- **Host everything on pytrail.org:** CodeMirror, Skulpt, and the fonts come from CDNs, which a lockdown browser
  or a school's network may block.
- **Sync with Google Drive:** keep a copy of everything in `localStorage` (the levels' progress and the IDE's files) in
  the student's own Google Drive. Moving to another computer would be automatic, and the files would be backed up. Now,
  students download and load a progress file, and a zip file from the IDE. It would have to be optional, since PyTrail
  has no accounts, and it would need a way to merge changes from two computers.

## Levels that could be cut

Nothing has to be cut. If a new level needs room, look at these first, and check that they are still near-duplicates,
since the levels may have changed since this list was made. A level that is removed outright goes in
[docs/archive.md](docs/archive.md).

1. **Merge `random-basics` into `roll-until-six` (While).** The lesson on the `random` module would move
   into `roll-until-six`. But that level uses only `randint`, so `choice` would no longer be
   practiced, and `shuffle` and `seed` would no longer be explained.
2. **Merge `mixed-types` into `type-conversion` (Expressions).** They overlap, as both have expressions like `"Age: " +
   19` and `int("3")`, though `mixed-types` is now a Click level about the type of each result, and the only Click level
   in its chapter. It was added on purpose to fill a gap found in the homework and quizzes (see
   [plans/plan02.md](plans/plan02.md)), so the merged level would have to keep its "find each operand's type first"
   idea.

Not to cut: `split-fields` (Slicing) and `parse-fields` (Files) look alike, but `parse-fields` adds
reading a file, in the next chapter.
