# Plan: Python Refresher, a review app for CS 149

> This is the original design plan, written and updated while the app was built (October 2026), and kept
> as a record of the decisions and why they were made. Details here may be out of date. For the current
> state of the app and how it works, start with the [README](../README.md); what is left to do is in
> [TODO.md](../TODO.md).
>
> The app was called *Python Refresher* until October 31, 2026, when it was renamed *PyTrail*; this plan
> keeps the old name.

Last updated 2026-10-30, when all 17 chapters had been built in `python-refresher/`.

## Goal

A client-side, self-paced app that reviews the building blocks of the whole course (Weeks 2–12), so that
when students solve a real problem they don't stop to remember how to loop over indexes, add to a list or
dict, or make a random number. Like CSS Diner and RegexLearn, each level pairs a little tutorial with a
task. It is a resource students use on the side: some will finish in one sitting, some will work through it
over several weeks, and some will come back to it before the final. An experienced student should finish
in an hour or two; others may take longer.

Progress is exported as a JSON file and submitted to Gradescope, where an autograder scores both effort
and achievement.

What sets it apart from `apps/python-practice.html` (Parsons problems, which reorder complete programs):
students **type** small pieces of code and **read** code to predict what it does, and every level teaches the
**words** that quizzes and exams use ("argument", "return", "in place", "filter", "accumulate").

## Name

**Python Refresher** (decided 2026-10-30). The name says that students are coming back to material they
have seen, not starting from scratch, and it speaks to students and faculty who don't think of themselves
as gamers. Its id in file names and storage is `python-refresher`, which is not a package on PyPI. The
toolbox stays as the reward: each chapter fills one drawer, and the drawers together become a reference
page of every idiom, which students can open at any time. A small snake named Indy (from indentation)
appears in the success messages, kept light so the app doesn't feel like a children's game.

## Level types

Every level has the same frame: a title, a short explanation (3–6 sentences, with the new vocabulary in
bold), one or two examples, the task, and a hint. There are five task types, chosen so that the answer can
be checked in the browser.

| Type | Student does | Checked by | Example |
| --- | --- | --- | --- |
| **Write** | Types one to a few lines of code | Running it in the browser, then running hidden checks (asserts) against 2–3 setups so a hard-coded answer fails | "Make a new list `odds` with only the odd numbers in `nums`." |
| **Predict** | Types the value, type, or output of some code | Comparing with the output of actually running the snippet | `7 // 2` → `3`; `type(7 / 7)` → `float` |
| **Click** | Clicks the tokens or lines that match a term | Set of correct token ids | "Click every **argument**." / "Click the loop's **update**." |
| **Choose** | Picks one answer from 3–4 | Answer key | "Which error does `int("ten")` raise?" |
| **Fill** | Fills blanks in a given program | Running the completed program and its checks | `for ___ in range(___):` |

Write and Predict are the bulk, with Click/Choose/Fill used where they teach vocabulary or a discrimination
better than typing would. Instructions are phrased in exam language on purpose, e.g. "Write a function
named `count_odd` that takes a list of integers as a parameter and returns how many are odd" rather than
"Count the odd numbers." From the Week 7 chapter on, function levels show type hints, as the PAs do.

## Draft level list

This is the original outline. The built levels in `python-refresher/levels/` supersede it where they differ
(for example, `get()` moved to Week 11, and the Week 7–10 chapters follow the course's own idioms).

Sixteen chapters (drawers), about 85 levels, in course order; Weeks 1 and 7 are tools weeks, so only type
hints appear from Week 7. Levels are numbered by chapter here; in the app every level has a stable id such
as `lists-filter-odds`, so levels can be added or reordered after students have started.

### 1. Values and variables (Week 2)
1. **Write** — Store `123` in a variable named `x`. *(variable, assignment, value)*
2. **Predict** — Type of `3`, `3.0`, `"3"`, `True`. *(int, float, str, bool)*
3. **Write** — Read a number with `input()` and convert it to an `int`. *(function call, argument, return value)*
4. **Write** — Print `Hello, Ada!` with an f-string, given `name`. *(f-string, placeholder)*
5. **Write** — `import math` and compute the square root of `n`. *(module, import, dot notation)*
6. **Choose** — Is this problem caught before the code runs, while it runs, or by `ruff`? *(SyntaxError, runtime error, style violation)*

### 2. Expressions (Week 3)
1. **Predict** — `/`, `//`, `%`, `**` on small numbers. *(operator, operand, floor division, remainder)*
2. **Write** — Convert `total_seconds` into `minutes` and `seconds`. *(expression)*
3. **Predict** — String concatenation, repetition, and indexing (`word[0]`, `word[-1]`). *(index, concatenate)*
4. **Choose** — Which error? `"3" + 4`, `int("hi")`, `10 / 0`, `"abc"[5]`. *(TypeError, ValueError, ZeroDivisionError, IndexError)*
5. **Write** — Print a price rounded to 2 decimals with an f-string format spec. *(format spec)*

### 3. Decisions (Week 4)
1. **Predict** — Comparisons and `and`/`or`/`not`, including precedence and short-circuiting. *(boolean expression, comparison operator, logical operator)*
2. **Write** — Set `kind` to `"even"` or `"odd"` with `if`/`else`. *(condition, branch)*
3. **Write** — Assign a letter grade with an `if`/`elif`/`else` chain. *(elif, mutually exclusive)*
4. **Write** — A condition that is true when `n` is between 1 and 10 inclusive. *(chained comparison)*
5. **Predict** — Which line prints in a nested `if`? *(nested condition)*
6. **Click** — Click every value Python treats as false: `0`, `""`, `[]`, `"0"`, `None`, `" "`. *(truthy, falsy)*

### 4. Functions and tuples (Week 5)
1. **Click** — In a short program, click the function name, the **parameters**, the **arguments**, and the return value. *(define vs call, parameter vs argument)*
2. **Write** — Define `double` from example calls: `double(4)` → `8`, `double(-1)` → `-2`. *(def, return)*
3. **Predict** — What does `result` hold when the function prints instead of returning? *(return vs print, None)*
4. **Predict** — Trace a program where one function calls another: what prints, in what order? *(call, control flow)*
5. **Write** — `is_even(n)` that returns a boolean without an `if`. *(boolean return)*
6. **Write** — Return two values as a tuple, then unpack them into two variables. *(tuple, unpack)*
7. **Predict** — Local vs global: what prints after a function assigns to a variable with the same name? *(scope, local, global)*
8. **Fill** — A docstring with `Args:` and `Returns:` for a given function. *(docstring)*
9. **Fill** — Put test calls under `if __name__ == "__main__":`. *(main block)*

### 5. Lists and for loops (Week 6)
1. **Predict** — `len`, indexing, and negative indexes on a list. *(list, element, index, length)*
2. **Predict** — `list(range(2, 10, 3))`, and how many times a loop runs. *(range, start/stop/step)*
3. **Write** — Print each element of a list on its own line. *(iterate, loop variable)*
4. **Write** — Add up a list with an accumulator. *(accumulator, initialize)*
5. **Write** — Count how many elements are negative. *(counter)*
6. **Write** — Loop over the **indexes**: print `0: apple`, `1: kiwi`, … *(index vs element)*
7. **Write** — Make a new list `odds` with only the odd numbers in `nums`. *(filter, append)*
8. **Choose** — `nums.sort()` vs `sorted(nums)`, `append` vs `+`, `remove` vs `pop`: which changes the list **in place**? *(mutate, in place, new list)*
9. **Write** — Find the largest value without `max`, then with `max`. *(built-in function)*

### 6. Type hints (Week 7)
1. **Fill** — Add type hints to `def average(nums):` so it takes a list of floats and returns a float. *(type hint, annotation)*
2. **Choose** — Which signature matches this description and these example calls? *(signature)*

### 7. Strings and characters (Week 8)
1. **Predict** — What does `for ch in "hi!":` loop over? *(character, string as a sequence)*
2. **Write** — Count the vowels with `in "aeiou"`. *(membership)*
3. **Write** — Build a new string one character at a time (reverse a word). *(build up a result)*
4. **Write** — `remove_vowels(text: str) -> str` that returns the string without vowels. *(drawer level)*

### 8. Counting with dictionaries (Week 8)
1. **Write** — Create a dict, look up a value by key, and change a value. *(key, value, look up)*
2. **Write** — Tally the letters of a word into a dict. *(tally, `in` on keys)*
3. **Predict** — What happens when you look up a missing key? `d["x"]` vs `d.get("x", 0)`. *(KeyError, default)*

### 9. Testing with assert (Week 8)
1. **Predict** — What happens when an `assert` is false? When it is true? *(assert, AssertionError)*
2. **Write** — Write an `assert` that checks `add(2, 3)` is `5`. *(test, expected value)*
3. **Click** — Given a function with a bug and four asserts, click the ones that fail. *(failing test)*
4. **Write** — Write asserts for the edge cases of `count_odd`: an empty list and a list with no odd numbers. *(edge case)*

### 10. While loops and random numbers (Week 9)
1. **Click** — Click the **initialization**, **condition**, and **update** of a while loop. *(three parts of a loop)*
2. **Predict** — How many times does this while loop run? What if the update is missing? *(infinite loop)*
3. **Write** — Keep asking for input until it is a positive number (simulated input). *(input validation)*
4. **Write** — Roll a die with `random.randint`, and pick a random word with `random.choice`. *(random, inclusive range)*
5. **Write** — Roll until you get a 6, counting the rolls. *(unknown number of iterations)*
6. **Choose** — For or while? Four short scenarios. *(definite vs indefinite loop)*

### 11. Sets (Week 9)
1. **Write** — Remove duplicates from a list with a set; how many distinct values? *(set, duplicate)*
2. **Write** — Add to a set and test membership with `in`. *(membership)*
3. **Write** — Use a `seen` set to find the first repeated word. *(drawer level)*

### 12. Slicing and string methods (Week 10)
1. **Predict** — `s[1:4]`, `s[:3]`, `s[-2:]`, `s[::-1]`, and the same on a list. *(slice; start/stop/step mirrors `range`)*
2. **Write** — `strip`, `split`, `join` to clean up `"  Ada, Grace , Alan "`. *(method, delimiter)*
3. **Write** — Case methods: compare two words ignoring case. *(`lower`, `upper`)*
4. **Predict** — After `s.upper()`, what is `s`? *(immutable, returns a new string)*
5. **Predict** — After a function appends to a list parameter, what is the caller's list? *(mutable, alias)*

### 13. Files (Week 10)
1. **Write** — Read a file line by line with `with open(...) as file:` and count the lines. *(open, file object, line)*
2. **Write** — Strip and split each line into fields. *(newline, field)*
3. **Write** — Write three lines to a file, remembering the `"\n"`. *(write mode)*
4. **Write** — Drawer level: return how many words in a file are longer than 3 letters.

### 14. Dictionaries in depth (Week 11)
1. **Write** — Loop over `keys()`, `values()`, and `items()`. *(item, key-value pair)*
2. **Choose** — Set or dictionary? Membership only vs looking up associated data. *(look up vs test presence)*
3. **Write** — Find the key with the largest value. *(items)*
4. **Write** — Group words into a dict of lists by first letter. *(group, `setdefault` or `if key not in`)*
5. **Write** — Remove a key with `pop`, and update one dict from another. *(dict methods)*

### 15. Comprehensions (Week 11)
1. **Predict** — Read a list comprehension: what list does it make? *(comprehension, expression, iteration, condition)*
2. **Write** — Rewrite Chapter 5's filter loop (`odds`) as a list comprehension. *(filter)*
3. **Write** — Transform: a list of word lengths. *(map)*
4. **Write** — A set comprehension of first letters. *(set comprehension)*
5. **Write** — A dict comprehension from words to their lengths. *(dict comprehension)*

### 16. Nested data (Week 12)
1. **Predict** — Index into a list of lists: `grid[1][2]`. *(nested list, row, column)*
2. **Predict** — Index into a list of dicts: `people[1]["name"]`. *(record)*
3. **Write** — Loop over a list of dicts, keep the ones that match, and collect one field. *(filter and project)*
4. **Write** — Append to a list inside a dict of lists. *(dict of lists)*
5. **Write** — Load JSON text and navigate it: `data["results"][0]["title"]`. *(JSON)*
6. **Write** — Drawer level: about as hard as the old "skyscrapers" question (two levels of nesting, a filter, a projection).

### 17. Final review (mixed)
1–6. **Write** — Six short exam-style problems with no tutorial and no chapter label, mixing the tools above
(e.g., keep only the odd numbers, remove the vowels, tally words from a file, find the busiest day in a
list of dicts). Mixing topics forces students to choose the tool themselves, which is what the final asks.

## App design

**Layout** (borrowing from CSS Diner): the left side is the stage — the code, editor, and output — and the
right side has the level's explanation, the task, the hint, and a level picker grouped by chapter with a
mark on each level showing how it was finished (solved, solved with hint, shown). A progress bar and the
toolbox (drawers filling as chapters are finished) sit at the top. Light and dark themes; JMU purple and
gold to match the Parsons app, so the two feel like siblings.

**Coming back:** students can jump to any level at any time, so a student reviewing for the final can go
straight to Chapter 14. The toolbox page lists every idiom from finished chapters as a reference. Solved
levels can be replayed as practice without changing their recorded result.

**Fun without pressure:** a short success animation and a one-line reaction from Indy on each level, drawers
filling up, and the complete toolbox at the end. No timers, lives, or penalties shown during play.

**Feedback:** run output appears in a terminal panel; each hidden check shows as a ✓ or ✗ line in plain
language ("`odds` should be `[1, 3]` when `nums` is `[1, 2, 3]`, but it was `[1, 2, 3]`"). Python errors are
translated the way the Parsons app does (NameError → "Python reached line 2 before that name had a value").

**Hints and "show me":** the hint is available at any time. Checking the same answer twice in a row counts as one attempt. After 3 different wrong answers, a "Show me" button
appears; it reveals a model answer, which the student must then type or enter to move on (so they still
practice it). The level is recorded as *shown* rather than *solved*.

**Running Python:** **Skulpt 1.2.0**, the same interpreter the Parsons app and the Canvas computer quizzes
use, so students see the same behavior they'll see on a quiz. It is small, fast to load, and stops infinite
loops and runaway printing on its own (Pyodide cannot interrupt a loop without reloading). A spike on
2026-10-30 found that it handles f-string format specs, type hints (including `list[float]`), reading files,
`random`, `math`, comprehensions, and dict methods. Its gaps and how the app covers them:

- **No `json` module:** the app supplies a `json.loads` built on the browser's `JSON.parse`.
- **No writing to files:** the app replaces `open()` so `"w"` and `"a"` modes write to in-memory files
  (`print(..., file=f)` works too); reading goes through Skulpt's own `read` hook.
- **No `help()`, `eval()`, `csv`, or `f"{x=}"`:** levels don't use them; `help()` is taught with a picture
  of its output.
- **Floats print differently** (`0.1 + 0.2` shows `0.3`, `round(2.675, 2)` gives `2.68`): Predict answers are
  computed with real Python at build time, and Write checks avoid comparing such floats.

**Editor:** a single-line input for one-liners (Enter submits), and CodeMirror 5 (from cdnjs, with Python
mode) for multi-line levels: auto-indent, Tab = 4 spaces, syntax colors.

**Progress:** stored in `localStorage` by level id, never by position. The Parsons app stores progress by
position and had to shift everyone's saved progress when a set was inserted in front; ids avoid that, so
chapters can be released and levels added while students are already playing. Nothing leaves the
browser except the file the student exports. A note on the start page warns that clearing browser data, or
switching to another computer, starts over; students can import a previous export to restore progress
on another machine.

## What the export records

The start page asks for the student's name and JMU eID (it can be skipped then, but export asks for it
if it is missing). The export button downloads `python-refresher.json` (the eID is inside it; the autograder needs a fixed name):

```json
{
  "app": "python-refresher",
  "version": "2026.11.03",
  "student": {"name": "Ada Lovelace", "eid": "lovelaam"},
  "install": "b7e2c9f041d3",
  "exported": "2026-11-12T14:03:00Z",
  "summary": {"solved": 61, "hinted": 9, "shown": 4, "unfinished": 11, "attempts": 212,
              "active_minutes": 104, "days_played": 5},
  "levels": {
    "lists-filter-odds": {
      "result": "solved",
      "hint": false,
      "first_seen": "2026-11-02T19:10:04Z",
      "finished": "2026-11-02T19:13:41Z",
      "active_seconds": 151,
      "attempts": [
        {"t": 38, "answer": "odds = []\nfor n in nums:\n    if n % 2:\n        odds += n", "ok": false, "error": "TypeError"},
        {"t": 151, "answer": "odds = []\nfor n in nums:\n    if n % 2:\n        odds.append(n)", "ok": true}
      ]
    }
  },
  "checksum": "4f09a1e2c7b35d18"
}
```

- **Time** is *active* time: the clock runs only while the tab is visible and the student has typed or
  clicked in the last 60 seconds, so a tab left open overnight does not count. `t` is the active second
  of the level at which the attempt was made.
- **Attempts** keep the answer text of every submission (capped at, say, the last 20 per level and
  2,000 characters each), so the file stays small but shows how the student got there.
- **`install`** is a random id made the first time the app runs in a browser. Two students' files with the
  same install id came from the same browser.
- **`checksum`** is a salted hash over the rest of the file, so editing the JSON by hand shows up in the
  autograder. A student who reads the JavaScript could still forge it; for participation points, that is an
  acceptable level of protection, and the attempt history is far harder to fake convincingly than a list of
  check marks.

## Grading

**Gradescope autograder** (`jmu_pytest_utils`, in the generic autograder setup) reads the one submitted
JSON and reports two scores plus flags. The weights and thresholds sit in a config block at the top, so
they can be tuned after seeing real data. A starting proposal for a 10-point assignment:

- **Achievement (6 points):** each level is worth 1 if solved (with or without the hint), 0.5 if shown,
  0 if unfinished; the total is divided by the number of levels.
- **Effort (4 points):** the fraction of levels the student genuinely engaged with, meaning at least one
  attempt and at least 15 seconds of active time. This rewards working through levels rather than sitting
  on them, so leaving the tab open cannot raise it.
- **Flags** (no points, shown to instructors only): a bad checksum, an eID that doesn't match the
  submitter, many levels finished in under 5 seconds, a "shown" rate above half, or timestamps out of order.

Students can resubmit as often as they like, so the assignment can be open all semester with a due date
before the final.

Since this is participation credit, copying is not a big concern, and the autograder's flags are enough;
there is no separate script for comparing files.

## Files and authoring

```
apps/python-refresher/
    index.html        page shell (no build step)
    app.js            engine: rendering, checking, progress, export
    style.css
    levels/           source of truth: one Markdown file per chapter
    levels.js         generated from levels/ by build.py
    build.py          Markdown → levels.js, plus validation
    test_levels.py    pytest: every solution passes its own checks; every Predict answer matches CPython
    grader/           the Gradescope autograder and its test files (good, partial, and tampered exports)
```

Authoring levels in Markdown (front matter for id/type, fenced blocks for setup, solution, and checks) follows
the repo's habit of a Markdown source with a generated artifact (`reflection.py`, `catalog.py`), keeps
multi-line code readable, and lets you iterate on wording without touching JavaScript. `test_levels.py`
means answer keys are computed rather than typed, so a typo can't make a level unwinnable. The site would
publish the app with a symlink under `website/docs/`, the way handouts are published.

## Build order (as soon as possible)

Students are in Week 11 now, so the first release covers Weeks 2–10 and the last three chapters follow.

1. **Skulpt spike:** done 2026-10-30; Skulpt chosen (see *Running Python*).
2. **Engine and Chapters 1–5:** done 2026-10-30, in `python-refresher/` (36 levels; see its README).
   Ready for a round of review on look, feel, and difficulty.
3. **Chapters 6–13** (Weeks 7–10): written 2026-10-30, then 15 more levels added across Chapters 1–13 after
   a review against the learning objectives (83 levels in all). Next, **release 1** on the course site.
4. **Autograder:** done 2026-10-30 (`python-refresher/grader/`, published as `autograder_refresher.zip`);
   the Gradescope assignment still needs to be created.
5. **Chapters 14–17** (Weeks 11–12 and final review): written 2026-10-30, 118 levels in all. Raise `MAX_WEEK`
   to 12 in the autograder before Quiz 5.

The level list above is the outline; I'll draft each chapter's actual wording and examples as I build it,
and you can review the chapters in the running app rather than on paper.

## Decided

- Name: Python Refresher.
- Grading: 6 points achievement, 4 effort, half credit for shown levels; flags only, no similarity script.
- eID: asked on the start page, required at export.
