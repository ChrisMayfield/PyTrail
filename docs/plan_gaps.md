# PyTrail: plan for the gaps

**Status:** done in November 2026, in seven commits on the `pytrail-gaps` branch. The plan below is as
written, except for these changes made along the way:

- `import-math` moved to chapter 2 (named "Input, output, and modules"), after `read-int` defines
  function calls and arguments; chapter 1 has 6 levels and chapter 2 has 7.
- The chapter files were renamed: `02-basic-io.md`, `07-for.md`, `08-lists.md`, `09-type-hints.md`,
  and `11-strings.md`.
- `compare-containers` went to Sets (chapter 14) instead of Testing, since it needs dictionaries and
  sets: Testing has 7 levels and Sets 6.
- `tuple-basics` now defines a tuple, `tuple-immutable` comes before `tuple-unpack`, and "expression"
  and "immutable" are each defined once, in their first chapter.
- `use-up-counts` also has its `def` line as starter code, and the two new Review levels come first
  in their chapter.

In November 2026, the levels were compared with the homework (HW1–5, PA1–4), this semester's quizzes
(1–4, with retakes), the practice quizzes in `claude/practice-quizzes.md`, and the F24 final (without
recursion, which the course no longer covers). This plan covers every gap found, as a new level or as a
change to a level that exists, and converts a few Write levels to Fill to balance the types.

Limits: at most 150 levels, at most 10 in a chapter, and at most 20 chapters. The result is **150
levels in 20 chapters**: 26 new levels, and 1 retired by merging two levels. Three chapters are split:

- Values becomes "Values and variables" and "Input, output, and modules".
- Functions becomes "Functions" and "Tuples", like the chapters for sets, files, and dictionaries.
- Lists becomes "Lists and loops" and "Changing lists".

PyTrail hasn't been announced to students yet, so chapters can be renumbered freely. Update the
assignment page in the same push (see [Commits](#commits)).

## Chapters

"Now" is the number of levels in the chapter today (for a new chapter, the chapter it comes from).

| # | Chapter | Week | Now | Plan | New levels |
| --- | --- | --- | --- | --- | --- |
| 1 | Values and variables | 2 | 9 | 6 | name the parts |
| 2 | Input, output, and modules *(from 1)* | 2 | — | 7 | escape sequences, format specifiers |
| 3 | Expressions | 3 | 7 | 9 | round-off, mixed types, a whole program |
| 4 | Decisions | 4 | 8 | 9 | from a rule to a condition |
| 5 | Functions | 5 | 10 | 8 | — |
| 6 | Tuples *(from 5)* | 5 | — | 4 | unpacking, tuples can't change |
| 7 | Lists and loops | 6 | 10 | 9 | fill in the range, parallel lists, the first time |
| 8 | Changing lists *(from 7)* | 6 | — | 6 | trace list changes, copy before you change |
| 9 | Type hints | 7 | 4 | 4 | — |
| 10 | Testing | 7 | 4 | 8 | import from a module, a test function, reach this line, comparing containers |
| 11 | Characters | 8 | 8 | 9 | a flag variable |
| 12 | Counting | 8 | 4 | 5 | use up the counts |
| 13 | While loops | 9 | 10 | 10 | while over indexes (and break/continue merged) |
| 14 | Sets | 9 | 5 | 5 | — |
| 15 | Slicing and string methods | 10 | 9 | 9 | — |
| 16 | Files | 10 | 9 | 9 | — |
| 17 | Dictionaries | 11 | 6 | 8 | totals by group, loop over pairs |
| 18 | Comprehensions | 11 | 7 | 7 | — |
| 19 | Nested data | 12 | 9 | 10 | every pair once |
| 20 | Review | 12 | 6 | 8 | name the parts of a module, values and errors with containers |
| | **Total** | | **125** | **150** | |

## Level types

| Type | Now | Share | Plan | Share |
| --- | --- | --- | --- | --- |
| Write | 66 | 53% | 66 | 44% |
| Predict | 34 | 27% | 41 | 27% |
| Choose | 13 | 10% | 17 | 11% |
| Click | 6 | 5% | 9 | 6% |
| Fill | 6 | 5% | 17 | 11% |
| **Total** | **125** | | **150** | |

Write stays the largest type, since writing code is what the quizzes and the final grade most. Of the 26
new levels, 7 are Write; 6 existing Write levels become Fill (see the next section).

## Converting Write levels

A Write level was converted when its chapter already has a Write level with the same pattern, so the
new idea is a detail that a blank can isolate, or when the point is remembering how to call something
(a module's functions, a new syntax) rather than designing code:

| Level | Chapter | Why | Blanks |
| --- | --- | --- | --- |
| `reverse-string` | Characters | 5 other Write levels there loop over characters and build a result; the only new idea is which side the character goes on | `result = ___ + ___` |
| `helper-function` | Characters | the loop is the same as `count-vowels`; the new idea is calling the helper on the right value | `if ___(___):` |
| `file-not-found` | Files | the counting loop repeats `read-file`; the new idea is where `try` and `except` go | `try`, `except FileNotFoundError`, the return value |
| `random-basics` | While loops | remembering the module's functions and arguments | `import ___`, `random.___(1, 6)`, `random.___(colors)` |
| `json-load` | Nested data | remembering `json.load` and following the path into the data | `json.___(file)`, the keys and indexes |
| `dict-comprehension` | Comprehensions | 3 other comprehension levels are Write; the new idea is the `key: value` at the front | `{___: ___ for w in words}` |

The new `flag-variable` level is a Fill as well, with blanks for where the flag is set.

Kept as Write: the first level for each pattern (accumulate, filter, find the largest, tally, read a
file, nested loops), every level that writes a whole function from a description (the exam format), and
all of Review.

No Write level converts well to Click, which asks students to find the parts of code that match a term,
not to produce code. The plan adds 3 new Click levels instead (6 to 9).

Related fix: `with-fill` (Files) is `write-file`'s solution with blanks, right before it. Change
`with-fill` to read a file into a list, so that `write-file` is the first time students write one.

## Typing

How much each level asks students to type, measured from `levels.js`: for Write, the characters of the
solution not counting indentation or a starter; for Fill, the characters in the blanks; for Predict, the
characters of the answers (a type counted as `int`, not `<class 'int'>`). Choose and Click levels need no
typing, so they're measured in questions or steps.

| Type | Levels | Median | Range | Longest |
| --- | --- | --- | --- | --- |
| Write | 66 | 78 characters, 4 lines | 7–207 characters, 1–8 lines | `warm-cities` 207, `csv-records` 206, `group-lists` 190, `review-word-counts` 181, `most-common` 165 |
| Predict | 34 | 22 characters, 6 items | 1–93 characters | `range-enumerate` 93, `read-comprehension` 81, `dict-methods` 52, `char-tests` 52 |
| Fill | 6 | 16 characters, 3 blanks | 10–20 characters | `hints-fill` 20 |
| Choose | 13 | 4 questions | 3–5 | 5 each: `name-the-error`, `in-place-or-new`, `for-or-while`, `assert-basics` |
| Click | 6 | 2–3 steps | 1–4 | `function-parts` 4 |

Write levels grow steadily, as they should: chapters 1–7 average under 50 characters a level, and
Dictionaries, Nested data, and Review about 90–145. Even the longest is 8 lines, about the size of a
quiz question, so no level needs to be cut. Two things are worth trimming, mostly for students on
phones, where typing code is slow:

- **Long headers.** Type hints for nested containers are a third of some solutions:
  `def warm_cities(cities: dict[str, list[dict]], state: str) -> list[str]:` is 72 of `warm-cities`'
  207 characters, and `group-lists`' header is 61 of 190. Give these two levels their `def` line as a
  `### Starter`, since headers are practiced from Type hints on, and Review still asks for whole
  functions. Leave the shorter headers (Ex: `def read_scores(path: str) -> list[dict]:`) to the student.
- **`range-enumerate`**, the longest Predict level, has 7 items, 5 of them lists of numbers. Replace two
  of those with `len(range(...))` items (see chapter 7), which cover how many times a loop runs.

Keep new levels within the current ranges: a Write level up to about 150 characters and 8 lines, a
Predict level up to about 50 characters of answers, and 3–5 questions in a Choose level.

## Changes by chapter

Sources: HW = homework, PA = programming assignment, Q = quiz, PQ = practice quiz, F24 = F24 final.

### 1. Values and variables

Keeps `assign-variable`, `value-types`, `augmented-assignment`, `pep8-style`, and `error-kinds`.

- New `name-the-parts` (click): in a short program, click each variable, expression, statement, comment,
  string literal, and keyword. (PQ1, PQ2, F24 terminology)
- `pep8-style`: add a question on named constants (`KM_PER_MILE = 1.60934`, UPPER_CASE, never
  reassigned). (HW5.2, PA4)
- `error-kinds`: add the fourth kind, a **logic error** (runs, but gives a wrong answer, Ex:
  `a + b + c / 3`), to the lesson and two questions. (HW2.5, HW3.5, the planted bugs in PA2 and PA4)

### 2. Input, output, and modules

Moves `read-int`, `fstring-hello`, `print-sep-end`, and `import-math` from 1, and `format-price` from 3
(HW2 already uses f-strings and `.2f`). `import-math` comes last, after `read-int` defines function
calls and arguments.

- New `escape-sequences` (predict): the output and `len` of strings with `\n`, `\t`, `\"`, and `\\`.
  (HW1.5–1.6, HW3.4, PA3; Q1 Q6)
- New `format-specifiers` (choose): which specifier shows `1,234,567`, `007`, `3.1`, or `4` (`:,`,
  `:03d`, `.1f`, `.0f`). A Choose level, so Skulpt's support for them doesn't matter. (HW3.2, HW3.5,
  HW5.2, HW5.3)

### 3. Expressions

- New `float-roundoff` (predict): `0.1 + 0.2`, `0.1 + 0.2 == 0.3`, and rounding before comparing.
  Predict answers come from real Python (Skulpt shows `0.3`).
- New `mixed-types` (predict): with `m = 6`, `n = "3"`, and `p = 2.0`, the value of each mixed
  expression, or the name of its error. The format the quizzes use most. (Q1 Q3–4, PQ1)
- New `whole-program` (write, with Input and Output): read an int, use `//` and `%`, and print two
  exact lines, one with `:.2f`. (Q1 Q7, its largest question; PQ1)
- `operator-precedence`: add items like `1234 // 10 % 10` (the digits of a number). (HW3.6, HW5.3)

### 4. Decisions

- New `rule-to-condition` (choose): pick the condition for a sentence ("50 pounds or less and ...");
  the wrong choices swap `and` and `or`, `<` and `<=`, or rewrite `not (...)` wrongly (De Morgan's
  laws). (Q2 Q2, every version and the retake; PQ2)
- `condition-mistakes`: add a question on a broader `elif` placed before a narrower one. (Q2 retake)

### 5. Functions

Keeps `function-parts`, `def-double`, `return-vs-print`, `trace-calls`, `return-boolean`,
`local-global`, `docstring-fill`, and `main-block`.

- `local-global`: add code that calls a function without storing its result, and then prints the
  function's local variable (`NameError`), next to `days = f(...)`. (Q2 Q4, every version; F24)

### 6. Tuples

Moves `tuple-basics` and `return-tuple` from 5.

- New `tuple-unpack` (fill): unpack a coordinate into `x, y`, and swap two variables with
  `a, b = b, a`. Comes before `return-tuple`, which then only adds returning. (Week 5 objectives)
- New `tuple-immutable` (choose): which statements raise an error on a tuple (item assignment,
  `append`) and which make a new tuple (`+`), and why a fixed group like an `(x, y)` point is a tuple.
  (Week 5 objectives)

### 7. Lists and loops

Keeps `list-indexes`, `range-enumerate`, `for-each`, `accumulate-sum`, `loop-indexes`, and
`find-largest`.

- New `fill-range` (fill): fill in `range()`'s arguments to produce given output, Ex: `range(20, 0, -5)`.
  (Q3 Q2a, every version)
- New `parallel-lists` (write): `names[i]` goes with `scores[i]`. (PA1 and PA3, both options of each)
- New `first-time` (fill): record the turn when a goal is first reached (`first = -1`) while the loop
  still finishes. (PA1, both options)
- `range-enumerate`: replace two of its `list(range(...))` items with `len(range(...))` items, which ask
  how many times a loop runs. This also makes it shorter (see [Typing](#typing)). (Q3 Q2b, PQ3, PQ4)

### 8. Changing lists

Moves `in-place-or-new`, `list-functions`, `double-in-place`, and `filter-odds` from 7.

- New `trace-list-changes` (predict): the list after each of `append`, item assignment, `insert`,
  `pop(1)`, `remove` (the first match only), and `sort`. (Q3 Q3, every version)
- New `copy-list` (write): return a changed copy and leave the argument alone, copying with a loop.
  (PA1, PA2; F24 `double_positives`)

### 9. Type hints

No changes.

### 10. Testing

- New `import-module` (choose): `import shapes` versus `from shapes import area`, and that a module's
  top-level code runs when it is imported, but its main block doesn't. (F24, PQ4)
- New `test-function` (write): `def test_...():` with an ordinary case, an edge case, and a case where a
  loop runs several times, checked against buggy versions as `edge-cases` is. (PA2, PA4; Q4, PQ4)
- New `reach-this-line` (click): click the calls that make line N of a function run. Introduces
  **statement coverage**. (Q3 Q6, every version)
- New `compare-containers` (predict): when order matters for `==` (lists, dictionaries, sets, and a
  tuple compared with a list). (The PA2 and PA4 tests)

### 11. Characters

- New `flag-variable` (fill): `found = False`, set in the loop and used after it; contrast with
  returning early in `search-digit`. (PA3, both options; PA4)
- Convert `reverse-string` and `helper-function` to Fill (see above).

### 12. Counting

- New `use-up-counts` (write): `can_spell(word, tiles)`, subtracting from a tally. (PA2, both options)
- `missing-keys`: add `counts[v] = 1` versus `counts[v] += 1`. (Q3 retake)

### 13. While loops

- Merge `break-for` and `continue-skip` into one Predict level, `break-continue` (with
  `formerly: break-for`; retire `continue-skip` in `levels/released.txt`).
- New `while-indexes` (fill): `i = 0`, `while i < len(nums)`, and `i += 1`, to build a new list. (PQ3,
  F24)
- Convert `random-basics` to Fill (see above).

### 14–15. Sets, and Slicing and string methods

No changes.

### 16. Files

- Convert `file-not-found` to Fill, and change `with-fill` to read a file (see above).

### 17. Dictionaries

- New `totals-by-group` (write): add a field into a per-key total across records. (F24)
- New `loop-pairs` (predict): `for row, col in points:`, `(1, 2) in points`, and `sorted(d.items())`.
  (PA4)

### 18. Comprehensions

- Convert `dict-comprehension` to Fill (see above).

### 19. Nested data

- New `every-pair` (predict): the pairs from `for i in range(n):` with `for j in range(i + 1, n):`.
  (PA4)
- Convert `json-load` to Fill (see above).

### 20. Review

Everything here is taught in earlier chapters.

- New `review-parts` (click): name the parts of a whole module: docstring, parameter, argument, method
  call, keyword, and literal. (F24 terminology)
- New `review-values` (predict): values and errors with a list, a dictionary, and a set
  (`ratings[len(ratings)]`, indexing a set, `[0] * 3`). (Q3 Q1, every version; PQ3)

## Commits

Do this work on its own branch, `pytrail-gaps`, and merge it into `main` once all seven commits are
done, so the published app doesn't change partway through. Stage each commit's changes for review, and
commit only after they've been reviewed.

Make the changes in seven commits, so each one can be reviewed on its own. Every commit should leave
`pytest` passing, which means each one that adds, removes, or moves levels also updates the pace tables
in [grading.md](grading.md#suggested-pace) and `website/docs/review/pytrail.md` (`test_grader.py`
checks both against the levels) and rebuilds the autograder. For each commit:

1. Edit the levels, then run `python build.py` and `pytest`.
2. Rebuild the autograder (see [grading.md](grading.md#gradescope)), and update the pace tables.
3. Run `node check_browser.mjs` (needed for a new kind of level or a change to `app.js`, and a good
   check after converting levels to another type).

The commits, in order:

1. **Split chapters, no new levels.** Make the new chapter files for Input, output, and modules, Tuples, and
   Changing lists, move the existing levels into them (and `format-price` into chapter 2), and
   renumber the files. Moving levels is safe for saved progress. This is the commit that changes every
   chapter number on the assignment page, so the later ones only change counts.
2. **Convert Write levels to Fill.** The six levels in [Converting Write levels](#converting-write-levels),
   and the new reading program for `with-fill`. A saved draft of the old type is discarded.
3. **Change existing levels.** The added questions and items in `pep8-style`, `error-kinds`,
   `operator-precedence`, `condition-mistakes`, `local-global`, `range-enumerate`, and `missing-keys`,
   the starter headers in [Typing](#typing), and the merge of `break-for` and `continue-skip` into
   `break-continue` (with `formerly:` and `retired` in `levels/released.txt`).
4. **New levels in chapters 1–4** (7): `name-the-parts`, `escape-sequences`, `format-specifiers`,
   `float-roundoff`, `mixed-types`, `whole-program`, `rule-to-condition`.
5. **New levels in chapters 5–8** (7): `tuple-unpack`, `tuple-immutable`, `fill-range`, `parallel-lists`,
   `first-time`, `trace-list-changes`, `copy-list`. Functions itself gets none.
6. **New levels in chapters 9–12** (6): `import-module`, `test-function`, `reach-this-line`,
   `compare-containers`, `flag-variable`, `use-up-counts`.
7. **New levels in chapters 13–20** (6): `while-indexes`, `totals-by-group`, `loop-pairs`, `every-pair`,
   `review-parts`, `review-values`. Also update the level counts in the [README](../README.md) and
   [TODO](../TODO.md) (125 levels), and remove the "Fill the gaps" item from the TODO.

Commits 4–7 add 26 levels in all. If the testing levels in commit 6 need a change to the app or to
`python.js` (for example, to check a student's `def test_...():`), make that change in its own commit
first.
