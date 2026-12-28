# PyTrail: status and next steps

Built during Week 10 of Fall 2026, extended to cover the gaps found in the homework and quizzes (see
[plan2.md](plans/plan2.md)), revised after testing every level on a phone (see
[plan3.md](plans/plan3.md)), and revised again after a review of every toolbox (see
[plan4.md](plans/plan4.md), released as 1.5.0). All 150 levels, in 20 chapters, are written and tested,
and CS 149 used the app in Fall 2026. It has been piloted from start to finish, and the issues found were
fixed. PyTrail then moved from the course's repository to its own (see the [README](README.md)).

Version 1.6 added the [IDE](docs/ide.md) (see [plan5.md](plans/plan5.md)), 1.7 made the interpreter work more like
Python (see [plan6.md](plans/plan6.md)), and 1.9 added a debugger to the IDE (see [plan7.md](plans/plan7.md)).

The next goal is version 2.0, which makes PyTrail useful to more CS1 courses than CS 149. It's planned for before the
Spring 2027 semester starts.

## Roadmap to 2.0

Each release is useful on its own, and the version numbers may change. A large one gets its own plan just before it
starts, since what we learn from one release will change the next. Until then, its decisions are kept here.

| Release | What it does | Plan |
| --- | --- | --- |
| 1.10 | In the IDE, fix [`super().__init__()`](#fix-first-super__init__) and add [command-line arguments](#command-line-arguments) | none needed |
| 1.11 | Remove the week numbers, and let teachers choose which chapters and levels count | [plan8.md](plans/plan8.md) |
| 1.12 | Add a type of level for [Parsons problems](#parsons-problems), and convert some levels to it | not written |
| 1.13 | Add [chapter exercises](#chapter-exercises), and then retire Chapter 20 | not written |
| 2.0 | Add the [new topics and chapters](#new-topics), and more Parsons problems, up to 200 levels | not written |

- **Why this order:** the new chapters have no week in CS 149, so the week numbers go first. Parsons problems come
  before the new chapters, so that those can be written with them from the start. Chapter 20 stays until the exercises
  can replace it.
- **When:** all of these come before the semester starts, so levels can be retired and the autograder can change along
  the way. During a semester, don't retire levels, since a course's autograder may still count them.
- **The limit of 150 levels** holds until 2.0. Then it becomes 200 in `CLAUDE.md`, `docs/design.md`, and
  `docs/archive.md`. The limit of 10 levels per chapter (from [plan2.md](plans/plan2.md)) may also have to change,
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

These are estimates. One of the three cuts may already be covered by retiring Chapter 20 (`review-unique`).

## Fix first: `super().__init__()`

In 1.9.0, `super().__init__(name)` crashes if the parent class has a `__str__` or `__repr__` that uses an attribute
that `__init__` sets. Skulpt calls that method before `__init__` has run, so the student sees `'Cat' object has no
attribute 'name'`. The same code works in Python, and `Animal.__init__(self, name)` works in both. It affects the IDE
now, and the Inheritance chapter needs it.

```python
class Animal:
    def __init__(self, name):
        self.name = name

    def __repr__(self):
        return f"Animal({self.name})"

class Cat(Animal):
    def __init__(self, name, age):
        super().__init__(name)
        self.age = age

print(Cat("Tom", 3))
```

## Command-line arguments

Let `%Run hello.py 2` run the program with `sys.argv` set to `["hello.py", "2"]`, as in Thonny. Now, `sys.argv` is
always an empty list, and the shell says that `%Run` takes only one file name.

- `%Debug hello.py 2` does the same. `%Test` still takes only a file name.
- `sys.argv[0]` is the file's name however the program is run, so the Run and Debug buttons give `["hello.py"]`.
- Every argument is a string. Quotes keep words together, as in a terminal (Ex: `%Run hello.py "Ada Lovelace"`).
- The shell's history keeps the whole command, so the up arrow and then Enter runs it again with the same arguments.
- Arguments need a file name before them, since `%Run 2` means a file named `2.py`.

The changes are in `runMagic()` and `launch()` in `app/ide.js`, and in `run()` and `debug()` in `app/session.js`, with
tests in `test_ide.py` and `check_ide.mjs`. Also update `docs/ide.md`, the **?** help, and the changelog.

## Parsons problems

A new type of level, in which the student puts lines of code in order.

**Why:** students need more practice with algorithmic thinking, and with composing the steps of a solution. That is
often lost when they focus on syntax.

**Decided:**

- At least 15% of the levels (30 of 200), and at least one in each chapter. A rough split is 10 converted levels, 14
  new ones in the existing chapters, and 6 of the 30 levels in the new chapters.
- Don't break what works, or add Parsons problems for their own sake. Each one should be about planning a solution.
  If a chapter has no good one, look for a better problem before forcing it.

**Levels to consider converting:** Write levels with long solutions, where the order of the steps is the point and the
syntax is practiced elsewhere. Some to look at first are `roll-until-six`, `while-true-break`, `input-until-repeat`,
`skip-bad-data`, `group-lists`, `row-totals`, `csv-records`, and `warm-cities`.

**To decide in the plan:**

- Whether to check the order of the lines, or run the program as a Write level does. Running it accepts any order that
  works, and could use the checks that a converted level already has.
- Whether students also indent the lines, and whether some problems have extra lines that don't belong.
- How it works on a phone and with only a keyboard.
- What happens to the saved answer of a level that is converted. Its id and the student's credit must stay.

## Chapter exercises

Each chapter ends with an optional exercise, challenge problem, or project, about as long as a CS 149 homework or
programming assignment. Students complete it in the IDE, not as a level.

**Decided:**

- **They replace Chapter 20.** They are cumulative, so students choose the right tools from earlier chapters without
  hints, which was the purpose of the final review.
- **Feedback, not grades:** they come with tests or another automatic check, mainly for people learning on their own.

**Ideas:**

- **Toolbox by chapter:** a chapter would end with its own toolbox, and then the exercise. The toolbox page already has
  a drawer for each chapter.
- **A button that opens the IDE** and makes a workspace for that chapter, with starter code and test code. The IDE's
  Test button could then give the feedback. Using the button again must not replace the student's work.

**To decide in the plan:** where the exercises are kept in the repository and how they are tested, whether PyTrail
remembers which are finished, and which Chapter 20 levels are worth moving to another chapter. The others go in
[docs/archive.md](docs/archive.md).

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
- The `global` statement, as an item in `local-global`, not a level.

**What Skulpt needs:** these topics already run, except for `dataclasses`, which it doesn't have, and the
[bug above](#fix-first-super__init__). The [objectives](docs/objectives.md) also need sections for the new chapters.

## Possible future topics

Not planned for 2.0:

- **Searching and sorting** (binary search, sorting algorithms, counting steps): usually taught in CS2.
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
3. **Merge `mixed-types` into `type-conversion` (Expressions).** They overlap, as both evaluate
   expressions like `"Age: " + 19` and `int("3")`. But `mixed-types` was added on purpose to fill a gap
   found in the homework and quizzes (see [plans/plan2.md](plans/plan2.md)), so the merged level
   would have to keep its "find each operand's type first" idea.

Not to cut: `split-fields` (Slicing) and `parse-fields` (Files) look alike, but `parse-fields` adds
reading a file, a week later in the course.
