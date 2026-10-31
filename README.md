# Python Refresher

A client-side review app for CS 149: short levels, each with a little lesson and a task, covering the
building blocks of the course. Students' progress stays in their browser until they download a progress
file and submit it to Gradescope. The design and the decisions behind it are in
[`../review-game-plan.md`](../review-game-plan.md).

To try it locally, serve this folder (`python -m http.server`) and open <http://localhost:8000/>.
Python runs in the browser with Skulpt 1.2.0, the interpreter the Canvas computer quizzes use; CodeMirror,
Skulpt, and the fonts load from CDNs.

## Files

| File | What it is |
| --- | --- |
| `levels/*.md` | The levels, one Markdown file per chapter, in order of file name. **Edit these.** |
| `build.py` | Turns `levels/` into `levels.js`, computing every Predict answer by running the code. |
| `levels.js` | Generated; don't edit. Rebuild with `python build.py` after changing a chapter. |
| `test_levels.py` | Runs every Write and Fill solution with real Python and with Skulpt (in Node), and checks that an empty answer fails. Run `pytest` here or from the repo root. |
| `test_contrast.py` | Checks that every text color in `style.css` has at least 4.5:1 contrast with each background it appears on (3:1 for the progress bar, outlines, and field edges), in both themes. |
| `grader/` | The Gradescope autograder: `test_python_refresher.py`, the `levels.json` it scores (written by `build.py`), and a sample progress file exported by the app. |
| `test_grader.py` | Checks the autograder's scoring on variations of the sample, and that Python computes the same checksum as the app. |
| `check_levels.js` | The Node half of those tests; it downloads Skulpt into `.cache/` the first time. |
| `python.js` | Runs and checks code with Skulpt; adds `json.loads` and writable files, which Skulpt lacks. |
| `app.js`, `index.html`, `style.css` | The app. In `style.css`, purple marks the task and the student's answers (task box, Check, selections, the current level), and gold marks help and rewards (Hint, Show me, the toolbox); everything else is neutral. |

## Writing a chapter

A chapter file starts with front matter, and each level is a `##` section. The `key: value` lines right
under the heading are the level's settings, the text before the first `###` is its lesson, and the `###`
sections hold everything else.

````markdown
---
id: lists
title: Lists and for loops
week: 6
---

## Keep only the odds
id: lists-filter
type: write
require: for, append

Lesson text, with the new **vocabulary** in bold.

### Task
Make a new list named `odds` ...

### Given
```python
nums = [3, 8, 5, 12, 7]
```

### Solution
```python
...
```

### Check
```python
expect("odds", odds, [3, 5, 7])
```

### Hint
...

### Toolbox
```python
...
```
One-line caption for the reference page.

### Terms
- **filter**: make a new list of only the elements that pass a test.
````

Level ids start with the chapter id and **must never change** once students have started, because saved
progress and the autograder use them. Titles and wording can change freely.

Every level needs `### Task`, `### Hint`, and `### Toolbox`; `### Terms` is optional. The rest depends
on `type`:

| `type` | Sections | How it is checked |
| --- | --- | --- |
| `write` | `Solution`, and `Check` and/or `Output`; optional `Given`, `Starter`, `Input`, `Files` | The student's code runs after `Given` (with `Input` fed to `input()`); its output must match `Output`, and each `Check` must pass. |
| `fill` | `Code` with `___` blanks, `Solution` (the completed code); optional `Check`/`Output` | With checks, the completed code is run like a Write level. Without them, each blank must match the solution (ignoring spaces and quote style). |
| `predict` | `Code`, and optionally `Items` (one expression per line) | With `Items`, the student types each expression's value (`repr`, or the error's name). Without, they type what `Code` prints. |
| `click` | `Code` with `{{text|n}}` marks, and one `Step` per question | Step *n*'s answer is every mark whose list includes *n*. Mark distractors with `0`; only marked text is clickable. |
| `choose` | One `Question` each, ending in `- [x]` / `- [ ]` options | Exactly one `[x]` per question. |

Settings: `lines: 1` makes a one-line editor where Enter checks; `require:` and `forbid:` list things the
code must or must not use (a word such as `for` matches whole words outside strings and comments; anything
else, such as `.2f`, matches as text; `f"|f'` means either one).

### Checks

A `### Check` block runs after the student's code (and after `Given`). Use
`expect(label, actual, expected)`, which also requires the same type, so `8.0` doesn't pass for `8`, and
explains a `None` as a probable missing `return`. `printed()` returns what the program has printed so far.

To try the student's code on other inputs, put a line containing only `...` where their code goes; the
lines above it replace `Given`:

```python
nums = [2, 4]
...
expect("odds when nums is [2, 4]", odds, [])
```

Skulpt has no `help()`, `eval()`, `csv`, or `f"{x=}"`, has no `FileNotFoundError` (the app supplies one) or `OSError`, can't run a variable annotation with a subscript
(`counts: dict[str, int] = {}`; the course doesn't annotate variables anyway), and prints some floats differently from CPython
(`0.1 + 0.2` shows `0.3`), so avoid those in Write checks. Predict answers come from real Python.

### Matching the course

Levels should use the idioms students saw in class, up to the week of their chapter. As of Fall 2026:

- `break`, `continue`, and `while True` first appear in the While chapter (Week 9), and `try`/`except`
  in the Files chapter (Week 10); earlier levels don't use them. No `readlines()`, and no comprehensions
  before Week 11.
- Dictionaries count with `if key in counts: ... else: ...`; `get()` and looping over a dictionary wait
  for Week 11. Sets use only `set()`, `add`, `in`, and `len`.
- Files are opened in a `with` statement as `file` (never `f`), without `encoding=`.
- From Week 7, functions have type hints (`int`, `float`, `str`, `bool`, `None`, `list[int]`,
  `dict[str, int]`, `set[str]`, `tuple`); variables don't.
- Tests use `assert f(x) == expected`, `assert f(x)`, and `assert not f(x)`, never `== True`.

Checks themselves may use anything, since students never see them; the testing chapter wraps the
student's asserts in `try` to make sure they fail on a buggy function. Files listed under `### Files` are
shown to the student above the editor.

## The progress file

An attempt is recorded each time the student checks an answer, except when it is the same answer (and the
same result) as the attempt just before it, so an accidental double submit doesn't count. "Show me" appears
after three *different* wrong answers.

**Progress → Download progress file** saves `python-refresher.json` with each level's result
(`solved`, `shown`, or `unfinished`), hint and Show me use, active seconds, the number of tries, and the
last 20 attempts with their answers. Active time counts only while the tab is visible and the student has
typed or clicked in the last minute. `checksum` is the first 16 hex digits of the SHA-256 of
`cs149:python-refresher:v1` followed by the rest of the file as compact JSON, so in Python:

```python
data = json.load(file)
claimed = data.pop("checksum")
text = "cs149:python-refresher:v1" + json.dumps(data, separators=(",", ":"), ensure_ascii=False)
assert hashlib.sha256(text.encode()).hexdigest()[:16] == claimed
```

## Grading on Gradescope

The autograder in `grader/` scores a progress file out of 10 points:

- **Achievement (6 points):** each level counts 1 if solved (with or without a hint), 0.5 if finished with
  Show me, and 0 otherwise, out of every level in `grader/levels.json`.
- **Effort (4 points):** the share of levels with at least one attempt and 10 seconds of active time.
- **File checks (0 points):** lists anything unusual for the instructor to look at: a checksum that doesn't
  match (the file was edited), an eID that isn't the submitter's, many levels finished in under 5 seconds,
  more than half the finished levels shown, or times out of order. Students see this list too.

The weights and thresholds are constants at the top of `grader/test_python_refresher.py`. `MAX_WEEK` sets
the last week whose chapters are scored (levels from later chapters are ignored), so the autograder can be
rebuilt as the course goes on, for example once per quiz: through Week 3 that is 15 levels, through
Week 5 34, through Week 8 63, through Week 10 93, and through Week 12 (with the final review) all 118.

The course uses one Gradescope assignment and one `autograder_refresher.zip`, raising `MAX_WEEK` and
republishing before each quiz. Each submission is graded by the autograder published at the time, so
earlier scores stay as they were unless the assignment is regraded on Gradescope.

It works with the [generic autograder](../../generic/README.md): give the Gradescope assignment a title
that starts with `Refresher ` (for example, "Refresher Python Refresher"), so that it downloads
`website/docs/graders/autograder_refresher.zip`. Students must submit the file named exactly
`python-refresher.json`; a browser that renames a second download to `python-refresher (1).json` will get it
rejected, so the instructions should say to rename it back.

After adding or changing levels, rebuild and republish the autograder, since `levels.json` decides what is
scored (adding levels lowers everyone's score until they finish the new ones):

    python build.py
    cd grader && jmu_pytest_utils build && mv autograder_grader.zip ../../../website/docs/graders/autograder_refresher.zip

The sample `grader/python-refresher.json` was exported by the app after solving every level, so its
checksum is a real one; `test_grader.py` only scores the levels it contains, so it needn't be remade when
levels are added.
