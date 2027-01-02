# PyTrail: ideas for the future

None of these are planned.
When a [plan](plans/README.md) takes up an idea, move what is here into the plan, so that nothing is in both places.
The most recent plan is [plan12.md](plans/plan12.md), which was released in version 2.2.

## Topics

These topics might be relevant for PyTrail.

- **Searching and sorting** (binary search, sorting algorithms, counting steps): usually taught in CS2.
- **Binary and hexadecimal** (converting between bases, bitwise operators): usually taught in a computer systems course.
  These work in Skulpt.
- **`doctest`:** examples in a function's docstring.
  Skulpt doesn't have it, and it can't test programs that use `input()` (see [plan10.md](plans/plan10.md#why-not-doctest)).
- **Regular expressions:** Skulpt's `re` has no `sub()` or `fullmatch()`.
- **Generators:** these work in Skulpt.
- **`match` and `:=`:** Skulpt can't run either one (see [pyodide.md](docs/pyodide.md)).
- **`datetime`:** dates, `timedelta`, and `strftime()` work in Skulpt, but reading a date from text doesn't.
  A level can't check today's date, which changes.
- **`pprint` and other modules:** Skulpt has no `pprint`.
  It has `itertools`.
- **Dataclasses:** Skulpt doesn't have the module, and PyTrail removes the type hints that a dataclass needs (`removeHints()` in `app/fixes.js`).
- **`*args` and `**kwargs`:** these work in Skulpt.
- **Decorators:** these follow naturally after `*args` and `**kwargs`.

## Turtle graphics

Turtle graphics would be mixed into the chapters, not have a chapter of their own.
The most valuable places are early, to see the order of the steps and what a loop does, and later, to show that several turtles are separate objects.
Skulpt has a `turtle` module, but it hasn't been tested in PyTrail, and the tests run Skulpt in Node, which has nothing to draw on.
PyTrail also removes it, because it can load files from other sites (see `blockJavaScript()` in `app/modules.js`).
The IDE leaves turtle graphics out on purpose now (see [its design](docs/ide.md#design-decisions)).

PyTrail has 200 levels, its limit, so turtle graphics would extend or replace levels like these:

| Idea | Levels |
| --- | --- |
| The order of steps | `import-math`, `read-compute-print` |
| Functions | `def-double`, `compose-functions` |
| Loops | `for-each`, `fill-range`, `while-goal`, `random-basics` |
| Nested loops and grids | `nested-loops`, `new-grid` |
| Objects and methods | `object-attributes`, `object-aliases`, `search-objects` |
| Recursion | `trace-recursion` (Ex: draw a tree) |

A lab that draws pixel art would also be possible.

## Ideas for the IDE

- **Exam mode:** hide other workspaces and the links to the levels during a quiz or exam.
- **Host everything on pytrail.org:** CodeMirror, Skulpt, and the fonts come from CDNs, which a lockdown browser or a school's network may block.
- **Load without the internet:** a service worker would keep a copy of PyTrail in the browser, so that a page can be opened or reloaded offline.
  It needs everything hosted on pytrail.org first, and care that students don't stay on an old version.
- **Renew Google sign-ins without a click:** after version 2.2, a signed-in student clicks once per visit to resume syncing.
  A small backend could renew the sign-in, using the client secret and an encrypted cookie, with no database and without seeing any work.
  Decide after a semester of use, since it would be a service to run and a secret to protect (see [plan12.md](plans/plan12.md)).

## Docs and code that could be trimmed

None of this affects how PyTrail works.

- **Fixes to Skulpt in [docs/internals.md](docs/internals.md#python-in-the-browser):** this is the longest page, and some of the details about each fix could be comments in `app/fixes.js` instead.
  Compare the two first, so that no reasons are lost.
- **Your data in [docs/design.md](docs/design.md#how-it-works-for-students):** it describes almost every control, so it has to change whenever the page does.
  It could keep only the decisions and the reasons.
- **The message about files that changed on two devices:** it's both in the IDE and on the Your data page, and the IDE's may be enough.
  But then a student who clicks **Sync now** on Your data wouldn't hear about a copy until they open the IDE.

## Levels that could be cut

Nothing has to be cut.
If a new level needs room, look at these first, and check that they are still near-duplicates, since the levels may have changed since this list was made.
A level that is removed outright goes in [docs/archive.md](docs/archive.md).

1. **Merge `random-basics` into `roll-until-six` (While).** The lesson on the `random` module would move into `roll-until-six`.
   But that level uses only `randint`, so `choice` would no longer be practiced, and `shuffle` and `seed` would no longer be explained.
2. **Merge `mixed-types` into `type-conversion` (Expressions).** They overlap, as both have expressions like `"Age: " + 19` and `int("3")`, though `mixed-types` is now a Click level about the type of each result, and the only Click level in its chapter.
   It was added on purpose to fill a gap found in the homework and quizzes (see [plans/plan02.md](plans/plan02.md)), so the merged level would have to keep its "find each operand's type first" idea.

Not to cut: `split-fields` (Slicing) and `parse-fields` (Files) look alike, but `parse-fields` adds reading a file, in the next chapter.
