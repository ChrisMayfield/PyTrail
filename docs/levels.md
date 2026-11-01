# PyTrail: writing levels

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
id: filter-odds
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

A chapter's `week` is the week of the course it reviews (an integer), and the text after the front matter
is a one-sentence introduction shown in the toolbox.

A level's id describes the level itself (lowercase words and hyphens, such as `filter-odds`), not where it
is, so levels and chapters can be moved and reordered freely. Ids must be unique across all chapters.

Every level needs `### Task`, `### Hint`, and `### Toolbox`; `### Terms` is optional. The rest depends
on `type`:

| `type` | Sections | How it is checked |
| --- | --- | --- |
| `write` | `Solution`, and `Check` and/or `Output`; optional `Given`, `Starter`, `Input`, `Files` | The student's code runs after `Given` (with `Input` fed to `input()`); its output must match `Output`, and each `Check` must pass. |
| `fill` | `Code` with `___` blanks, `Solution` (the completed code); optional `Given`, `Files`, `Check`/`Output` | With checks, the completed code is run like a Write level. Without them, each blank must match the solution (ignoring spaces and quote style). |
| `predict` | `Code`, and optionally `Items` (one expression per line) | With `Items`, the student types each expression's value (its `repr`, or the name of the error it raises). Without, they type what `Code` prints; if that includes a tab, a **Copy a tab** button lets them paste one. |
| `click` | `Code` with `{{text|n}}` marks, and one `Step` per question | Step *n*'s answer is every mark whose list includes *n* (`{{x|1,3}}`). Mark distractors with `0`; only marked text is clickable. |
| `choose` | One `Question` each, ending in `- [x]` / `- [ ]` options | Exactly one `[x]` per question. |

Settings: `lines: 1` makes a one-line editor where Enter checks; `require:` and `forbid:` list things the
code must or must not use (a word such as `for` matches whole words outside strings and comments; anything
else, such as `.2f`, matches as text; `f"|f'` means either one).

`### Files` lists files for the level, each as a `` `name`: `` line followed by a code block; they are
shown to the student above the editor, and the code can read and write them.

Predict answers are compared after removing spaces outside of quotes and treating `"..."` like `'...'`.
A type may be typed as `int` instead of `<class 'int'>`, and a set or dictionary may be typed in any order.

## Checks

A `### Check` block runs after the student's code (and after `Given`). Use
`expect(label, actual, expected)`, which also requires the same type, so `8.0` doesn't pass for `8`, and
explains a `None` as a probable missing `return`. `printed()` returns what the program has printed so far.

To try the student's code on other inputs, put a line containing only `...` where their code goes; the
lines above it replace `Given`. The student's code is indented to match the `...`, so it can go inside a
`try` block (the testing chapter uses this to check that the student's asserts fail on a buggy function).
Lines like `# input: text` replace the level's `Input` for that check, one line of input each.

```python
nums = [2, 4]
...
expect("odds when nums is [2, 4]", odds, [])
```

After changing levels, run `python build.py` and `pytest`; for a new kind of level or a change to
`app.js`, also run `node check_browser.mjs`. Then rebuild the autograder (see
[grading.md](grading.md#gradescope)); `pytest` fails until you do.

## Matching the course

Levels should use the idioms students saw in class, up to the week of their chapter. As of Fall 2026:

- `break`, `continue`, and `while True` first appear in the While chapter (Week 9), and `try`/`except`
  in File I/O (Week 10); earlier levels don't use them. No `readlines()`, and no comprehensions
  before Week 11.
- Dictionaries count with `if key in counts: ... else: ...` in Week 8; `get()` and looping over a
  dictionary wait for Week 11. Sets use only `set()`, `add`, `in`, and `len`.
- Files are opened in a `with` statement as `file` (never `f`), without `encoding=`.
- From Week 7, functions have type hints (`int`, `float`, `str`, `bool`, `None`, `list[int]`,
  `dict[str, int]`, `set[str]`, `tuple`); variables don't. Chapters 1–8 use no type hints.
- Tests use `assert f(x) == expected`, `assert f(x)`, and `assert not f(x)`, never `== True`.

Checks themselves may use anything, since students never see them.

## Changing released levels

Saved progress and progress files refer to levels by id, so once students have started:

- **Rewording a level, fixing its checks, or moving it** (within or between chapters) is always safe. A
  student who has finished a level keeps it, even if its checks become stricter.
- **Renaming a level** needs `formerly: old-id` under its heading. The app moves a student's saved record to
  the new id, and the autograder and Progress → Load accept the old id in older files. Keep the `formerly:`
  line for good.
- **Removing a level:** add `retired` after its id in `levels/released.txt`. It stops counting, and students'
  records of it are ignored.
- **Adding a level** needs nothing special, but it slightly lowers everyone's score until they finish it.

`levels/released.txt` lists every level id that `build.py` has ever built, and only grows. The build (and
`pytest`) fails if one of those ids disappears without a `formerly:` or `retired`. A level that was never
published can simply be deleted, along with its line in `released.txt`.
