# PyTrail: plan for closer Python

**Status:** done, with each commit reviewed before it was made. Commit F went into 1.6.0, and the rest is on the
`pytrail-python` branch, finished on 2026-12-27 but not yet released as 1.7. These things changed along the way:

- J corrects a message when the error is created, so `print(error)` shows Python's wording too. It's in a file of its
  own, `app/errors.js`, and explains most syntax errors as Python does, not only brackets and quotes.
- H also fixed `super().__init__(message)` in a student's own exception, which Skulpt ignored.
- K also covers names with accented letters, `yield from`, and other rare syntax. `"\n"` works inside an f-string's
  braces, and importing a module that Skulpt lacks is a `ModuleNotFoundError`.
- It took about 2,300 more lines of JavaScript and 34 KB of compressed download, which is 3 times the estimate below.

In the final test, all 285 runs of the homework solutions matched Python, both in Node and in the real page in Chrome,
and so did all 92 tests. Besides the limits below, these differences remain, and no solution needs them: the order of a
set, the wording of a few rare errors, `"\N{...}"` in a string, `del` of a global that doesn't exist, a class inside a
function that uses the function's variables in its body, and calling a generator function with keyword arguments.

## Context

Before releasing the IDE (see [plan5.md](plan5.md)), we tried a semester of CS 149 homework in it: 36 small
programs (HW1 to HW6) and both options of each programming assignment (PA1 to PA4, 7 in all). The IDE handled
all of them, but the comparison with real Python found gaps in the interpreter. Most of them also affect the levels,
which run the same Python.

**Settled so far:**

- 1.6 is the IDE, and 1.7 is an interpreter that works more like Python. Keeping them apart makes both changelogs
  easier to follow, and lets the IDE and the interpreter improve separately.
- Skulpt stays. The fixes are made from outside it, as the earlier ones were.
- 1.7 should be released before students do homework in the IDE. If it can't be, commit A (decimals) moves into 1.6.

## What I tested

I ran the sample solutions, not the autograders, and compared each one with Python 3.14.

| Test | Result |
| --- | --- |
| Every solution in the real page in Chrome, with its input typed in the shell | All 43 ran, with no page errors. Only PA3's output differed, because of `random.seed()`. |
| About 150 runs in Node, with the autograders' inputs, edge cases, and mistakes | The differences are in the list below. |
| The sample test files for PA2 and PA4, with the Test button | All passed, as in pytest. |
| Asserts from the HW5, HW6, and PA autograders that don't need `jmu_pytest_utils` or fixtures | All passed. |
| The programs to fix on the practice pages | The same errors on the same lines, except HW5.5 (item 4). |
| The shell examples in the course's pages and labs | The same, apart from items on the list, the order of a set, and GUI libraries. |
| About 530 snippets of what a first course might use | The source of most of the list. |

How often ordinary calculations print differently:

| Calculation | Different |
| --- | --- |
| HW2.2: `round(total / number, 2)`, for 1 to 60 items and $1 to $200 | 2.6% |
| HW2.3: area or circumference, for a radius of 0.1 to 100.0 | 23% |
| HW2.5: miles to kilometers, for 0.1 to 500.0 miles | 10% |
| HW6.5: an average with `:.1f`, for 1 to 20 games | 3% |
| Dividing two integers without rounding | 36% |

## What to fix

1. **Decimals print wrong digits.** Skulpt keeps 16 significant digits, but some numbers need 17, and others need fewer.
   `0.07` prints `0.07000000000000001`, `0.1 + 0.2` prints `0.3`, and `round(5 * 1.60934, 2)` prints
   `8.050000000000001`. `round()` itself is also wrong for some values: `round(2.675, 2)` gives `2.68`.
2. **Exact ties round up.** `f"{4.25:.1f}"` gives `4.3`, but Python rounds to the even digit, `4.2`.
3. **`random.seed()` gives a different sequence.** The PA3 pages say that students' output will match the sample.
4. **Formatting `None` or a list is the wrong error.** `f"{None:.2f}"` is a `NotImplementedError` that blames PyTrail.
   In Python it's a `TypeError`, which the HW5.5 page tells students to expect.
5. **`help()` is missing.** The HW4 and HW5 pages use it.
6. **Accented letters aren't letters.** `"Zoë".isalpha()` is `False`, so PA3 rejects the name, and `"élan".title()`
   gives `éLan`.
7. **A file that's never closed is empty.** Python saves it when the program ends.
8. **Some type hints crash.** `x: str` with no value is an internal JavaScript error, and `x: int | None = None` is a
   `TypeError`. Hints on parameters work.
9. **Some integer math is silently wrong.** `2**40 >> 3` gives `0`, and `&`, `|`, and `^` are also wrong past 32 bits.
   `//` and `%` are wrong for large negative numbers, and `0**-1` gives `0` instead of an error.
10. **JSON:** `1.0` loads as `1`, large integers lose digits, and keys such as `"2"` change order. `dumps`, `dump`, and
    `JSONDecodeError` are missing.
11. **CSV:** `writer`, `DictReader`, and `DictWriter` are missing. The final project's claims name all three.
12. **`math`:** `log2(0)` gives `-inf` instead of an error (HW2.6). `isqrt`, `prod`, `comb`, `lcm`, `dist`, and `cbrt`
    are missing.
13. **Other missing functions:** `random.choices`, `time.perf_counter`, `file.flush`, `sys.stderr`, and the string
    methods `removeprefix`, `removesuffix`, `isdecimal`, `casefold`, `isprintable`, and `translate`.
14. **Unsupported syntax has confusing errors.** `{**a, "b": 2}` is an internal JavaScript error. Reusing the same
    quotes inside an f-string, which Python 3.12 allows, is only "invalid syntax".
15. **Modules:** `typing` and `statistics` are missing.
16. **Error messages differ from Python's.** Many have older wording, such as `cannot concatenate 'str' and 'int'
    objects`. An unclosed bracket is reported on a later line, `max([])` blames `min()`, and `abs("a")` can't be caught
    with `except TypeError`.

## Version 1.6

On the `pytrail-ide` branch, before it is merged:

| Commit | Items | What it entails |
| --- | --- | --- |
| **F. Save open files** | 7 | `_open` keeps a list of the files open for writing, and `session.js` saves them when a program ends, crashes, or is stopped. Also adds `flush()`. Opening a file again first saves what was written to it, since Python would have closed a file that a function left open. |
| **Known differences** | | `ide.md` and the **?** help mention `random.seed()` and rounding, until 1.7 fixes them. |

Neither needs a line in the changelog, since the IDE is new in 1.6. The code review, merge, and release are for another
session.

## Version 1.7

On a new branch, `pytrail-python`, made from `main` after 1.6 is released, so that the two versions' `[Unreleased]`
lines don't mix.

| Commit | Items | What it entails |
| --- | --- | --- |
| **Split `python.js`** | | No change in behavior. `app/fixes.js` gets what corrects Skulpt (`fixCompiled()`, `scopeComprehensions()`, `allowSubscripts()`), and `app/modules.js` gets the modules added to it. `python.js` keeps running and checking programs. |
| **A. Decimals** | 1, 2 | Replace how a float becomes text, and `round()`. Round ties to even in f-strings, `format()`, and `%`. |
| **B. Integers** | 9 | Correct `//`, `%`, shifts, and bit operations for large integers, and `0**-1`. |
| **C. Random** | 3 | Python's algorithms for `seed`, `choice`, `randint`, `randrange`, `shuffle`, `sample`, and `uniform`. |
| **D. Strings** | 6 | Unicode letters in `isalpha`, `isalnum`, `islower`, `isupper`, `istitle`, and `title`. |
| **E. Type hints** | 8 | Remove the hints on variables after a program is parsed, so they never run. The Globals pane reads hints from the code, so it isn't affected. |
| **G. `help()` and wrong errors** | 4, 5, part of 16 | `help()` shows a signature and docstring, which Skulpt has for most built-ins and `session.js` can find for students' functions. Formatting `None` and `abs("a")` become a `TypeError`. |
| **H. JSON and CSV** | 10, 11 | A JSON parser and writer of our own, with `indent` and Python's messages, and the rest of `csv`. |
| **I. Small additions** | 12, 13, 15 | Each is a few lines, apart from `translate` and `statistics` (`mean`, `median`, `mode`, and `stdev`). `typing` only has to define names that hints use. |
| **J. Error messages** | 16 | Python's wording for about 15 common errors, and the line of the bracket or quote that was never closed. |
| **K. Unsupported syntax** | 14 | Say that PyTrail can't run it, instead of an internal error, with a hint for quotes inside an f-string. |

**Notes from the prototype.** I tried A and C outside the app. Every homework calculation above then matched Python,
as did 201 seeds and the output of PA3. The prototype didn't cover `sample`, and it isn't ready to use:

- It replaced JavaScript's own `Number.prototype.toFixed`, which the page also uses. The real fix has to apply only to
  Python's formatting.
- Its `shuffle` works only on a list, and its `randrange` has no step.
- A few results of `math.log10` still differ in the last digit, because the browser calculates them differently.

**Limits that will remain:**

- `random.seed("text")` gives a different sequence, since Python hashes the text first.
- J changes the error that is displayed, but `print(error)` in an `except` block mostly keeps Skulpt's wording.
- `help()` won't match Python's text exactly.

**Size:** about 600 to 800 more lines, or roughly 10 KB of compressed download, compared with 234 KB for Skulpt. JSON
grows from 21 lines to about 150, and CSV from 40 to about 100. These are estimates. A module is compiled only when a
program imports it.

## Left out

- **`tkinter`**, needed only by PA4's ungraded `play_soduckyou.py`. The course's site has a browser version of the game.
- **`match`, `:=`, `nonlocal`, `eval()`, and pytest fixtures.**
- **`f"{x=}"`, `f"{n:_}"`, `{**a}`, and reused quotes in an f-string.** Most need changes to Skulpt's parser. K gives
  them better errors.
- **`re.sub`, `dataclasses`, `os.path`, and `datetime.strptime`.** I found no student work that needs them.
- **"Did you mean" suggestions** in error messages.
- **`input()` inside `__str__` or a sort key**, which Skulpt can't pause.
- **Building a very long string one character at a time.** Skulpt keeps every version, about 200 MB for 20,000
  characters. Homework strings are far shorter.
- **`ruff`.** The course's pages ask for it starting in Week 2, so students still need it outside the IDE.

## Commits and review

Chris reviews and approves each commit before it is made, as in [plan5.md](plan5.md#commits-and-review). Each one
includes its tests, its changes to the docs and the **?** help, and a line in the changelog if students would notice.

- **Tests:** the snippets that showed each problem go in `tests/test_ide.py`, which compares them with real Python. The
  homework solutions stay out of this repository, since it's public.
- **Levels:** everything but F also changes the Python that the levels use, so each commit runs all of the checks. In
  C, check the levels in `levels/13-while.md` that call `random.seed()`.
- **Test tools:** when its output goes to a pipe, `tests/check_ide.js` can lose everything after 64 KB. Fix this in A,
  before adding more tests.
- **Homework:** after G and at the end, run the solutions in the IDE again.
