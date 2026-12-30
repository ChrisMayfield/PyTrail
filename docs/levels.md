# PyTrail: writing levels

A chapter file starts with front matter, and each level is a `##` section.
The `key: value` lines right under the heading are the level's settings, the text before the first `###` is its lesson, and the `###` sections hold everything else.

````markdown
---
id: lists
title: Lists and for loops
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

The text after the front matter is a one-sentence introduction to the chapter, shown in the toolbox and above the chapter's first level.
Chapters are in the order of their file names.

A level's id describes the level itself (lowercase words and hyphens, such as `filter-odds`), not where it is, so levels and chapters can be moved and reordered freely.
Ids must be unique across all chapters.

As in PyTrail's other Markdown files, put one sentence on each line.
A setting, a term, and a choice in a question each have to be on one line, even if they are long, because `build.py` reads them that way.

Every level needs `### Task`, `### Hint`, and `### Toolbox`; `### Terms` is optional.
The rest depends on `type`:

| `type` | Sections | How it is checked |
| --- | --- | --- |
| `write` | `Solution`, and `Check` and/or `Output`; optional `Given`, `Starter`, `Input`, `Files`, `Wrong` | The student's code runs after `Given` (with `Input` fed to `input()`); its output must match `Output`, and each `Check` must pass. |
| `fill` | `Code` with `___` blanks, `Solution` (the completed code); optional `Given`, `Files`, `Check`/`Output`, `Wrong` | With checks, the completed code is run like a Write level. Without them, each blank must match the solution (ignoring spaces and quote style). Outside the blanks, `Solution` must match `Code` except in runs of spaces, so comments can line up in both, even though the app draws each blank wider than `___`. |
| `predict` | `Code`, and optionally `Items` (one expression per line) or `Table` (variable names, separated by commas) | With `Items`, the student types each expression's value (its `repr`, but with strings in double quotes, as `build.py`'s `show_value` writes it; or the name of the error it raises). With `Table`, they fill in a trace table of those variables, with a row for each step of the first loop in `Code` that isn't indented: for a `while` loop, a row before the loop and one after each step; for a `for` loop, one after each step, since the loop variable has no value before it. The first row is filled in as a model, and there are at most 8 rows. `build.py` traces the code in real Python for the answers. Without either, they type what `Code` prints; if that includes a tab, a **Copy a tab** button lets them paste one. |
| `click` | `Code` with `{{text|n}}` marks, and one `Step` per question | Step *n*'s answer is every mark whose list includes *n* (`{{x|1,3}}`). Mark distractors with `0`; only marked text is clickable. |
| `choose` | One `Question` each, ending in `- [x]` / `- [ ]` options | Exactly one `[x]` per question. |
| `arrange` | `Solution`, and `Check` and/or `Output`; optional `Extra`, `Given`, `Starter`, `Input`, `Files`, `Wrong` | A Parsons problem: the student puts the lines of `Solution` (after any `Starter`) in order, and indents them. `Extra` has lines that don't belong, and the app says how many there are. The program runs like a Write level's, so any order that works is right. `build.py` mixes up the lines, the same way each time. |

Settings: `lines: 1` makes a one-line editor where Enter checks; `require:` and `forbid:` list things the code must or must not use (a word such as `for` matches whole words outside strings and comments; anything else, such as `.2f`, matches as text; `f"|f'` means either one).
Put a pattern that has a comma in backticks (Ex: `` `count=5, mark` ``).
`difficulty:` overrides the level's rating (see [Difficulty](#difficulty)).

Every Write, Fill, and Arrange level also rejects an if statement that only returns `True` or `False`, followed by a return of the other (in an `else` or right after the `if`), and `return True if ... else False`; the student is asked to return the condition itself.
An `if` inside a loop is left to the level's checks, since there the usual mistake is returning `False` before the loop is done, which "return the condition" wouldn't fix.

`### Wrong` (as many as needed) holds a likely mistake that the level's checks must catch, as code (a Fill level's is completed code, like its `Solution`, and the level must have a `Check` or `Output`).
The app never uses it; `test_levels.py` checks that each one fails, in real Python and in Skulpt, so a check that would catch the mistake can't be removed by accident.
Use it where one check, or the data in one, is what catches the mistake (Ex: `t <= 0` for `t < 0` is caught only by a list with a `0` in it).
Leave out a mistake that every check catches (such as one that raises an error on any input), and what `require`, `forbid`, or the rule about returning `True` or `False` already reject.
Every level also gets a generic wrong answer in `check_browser.mjs`.

`### Files` lists files for the level, each as a `` `name`: `` line followed by a code block; they are shown to the student above the editor, and the code can read and write them.

Predict answers are compared after removing spaces outside of quotes and treating `"..."` like `'...'`.
A type may be typed as `int` instead of `<class 'int'>`, and a set or dictionary may be typed in any order.
Printed output must match exactly, except for spaces at the ends of lines and blank lines at the end.
When the only difference is strings typed in double quotes on a line where Python printed a list, dictionary, set, or tuple, the feedback says that Python prints them in single quotes, instead of just which line is wrong.

## Choosing a type

The learning objective decides the type of a level: what should the student be able to *do*?

| If the objective is to... | Use |
| --- | --- |
| write code from a description | Write |
| recall one part of a pattern, such as a keyword or a method's name | Fill |
| evaluate an expression, or follow what a program does | Predict |
| recognize the parts of some code, or say which lines run | Click |
| tell ideas apart, or decide which one fits | Choose |
| plan a solution, where the order or the indentation of the steps is the point | Arrange |

After that, give each chapter a variety of types.

## Difficulty

Each level shows a rating after its title, with the symbols of ski trails: 🟢 Beginner, 🟦 Intermediate, ◆ Advanced, and ◆◆ Expert.
`build.py` rates every level by these rules, from what the student has to read, evaluate, or write:

| Type | Intermediate if... |
| --- | --- |
| Choose | at least half of its questions show a program with a loop, `if`, function, or class, to trace or debug |
| Click | the code has an `if` or `try` (a step asks which lines run or which test fails) |
| Fill | it has 4 or more blanks, or 3 in code with a loop or `if` |
| Predict | it has 7 or more expressions, an answer that is an error, 3 or more lines of output, or a trace table; its code has a loop, `if`, function, class, or comprehension; or its code and expressions have 13 or more operators, calls, indexes, and attributes |
| Arrange | the solution has a loop, `if`, `try`, comprehension, or class, or 6 or more lines to place |
| Write | the solution has a loop, `if`, comprehension, or class, 4 or more lines, or 60 or more characters |

Only Arrange and Write levels go higher.
Nested blocks are a loop, `if`, or `try` inside another one, not counting an `elif` or a `with`.
An Arrange level is Advanced with nested blocks and 5 or more lines to place, or with blocks nested three deep.
A Write level is Advanced with nested blocks or a recursive function, and Expert with 6 or more lines, not counting `def` and `class` lines.
Lines and characters don't count a `### Starter` line, and a run of spaces counts as one character.
Most levels should be Beginner or Intermediate.

Where the rules miss what makes a level hard for a beginner, set the rating with `difficulty:` and one of `beginner`, `intermediate`, `advanced`, or `expert` (Ex: `boolean-expressions`, whose string comparisons surprise beginners).
The tests fail if the setting gives the same rating as the rules, so that each one is there for a reason.
The rating doesn't affect scoring.

## Checks

A `### Check` block runs after the student's code (and after `Given`).
Use `expect(label, actual, expected)`, which also requires the same type, so `8.0` doesn't pass for `8`, and explains a `None` as a probable missing `return` and a string in place of a number as a missing `int()` or `float()`.
The values in its message, and the label when it's an expression (Ex: `capitalize_words("go  JMU dukes")`), are shown in code font.
For printed output, use `expect_output(label, expected)` (Ex: `expect_output("the output for 7 books", "Full boxes: 0\n")`), which names the first wrong line, without quotes, as a Write level's `Output` does.
Use `""` to require that nothing is printed; otherwise extra output is fine, since prompts such as `input("Age? ")` are correct.
`printed()` returns what the program has printed so far.

To try the student's code on other inputs, put a line containing only `...` where their code goes; the lines above it replace `Given`.
The student's code is indented to match the `...`, so it can go inside a `try` block (the testing chapter uses this to check that the student's asserts fail on a buggy function).
Lines like `# input: text` replace the level's `Input` for that check, one line of input each.

```python
nums = [2, 4]
...
expect("odds when nums is [2, 4]", odds, [])
```

After changing levels, run `python build.py` and `pytest`; for a new kind of level or a change to `app.js`, also run `node tests/check_browser.mjs`.
For some changes, teachers also need the new autograder (see [grading.md](grading.md#gradescope)).

## Writing good levels

Check every new or changed level against these rules before you build it:

- **Don't show the answer.** The lesson and the Terms are on the screen while the student works, so neither may contain the solution or a line of it (Ex: a level that asks for `x = 123` must not define an assignment as "a statement like `x = 123`").
  Change the names, the values, or the operation in an example, so that the student has to transfer the idea.
  For Predict levels, the lesson shouldn't give the value of an item; for Fill levels, it shouldn't show the completed code.
  The Toolbox appears only after the level is finished, so it may show the answer.
- **Hints nudge.** A hint names the idea or the next step, not the code to type; Show me is there for that.
- **Choices make the student think.** A correct choice shouldn't repeat the lesson's wording, and the questions of a Choose level (and the steps of a Click level) shouldn't follow the order of the lesson.
  Vary the position of the correct choice.
- **Any course can use it.** Don't mention "the course" or "this course", one course's tools or settings (an editor, a linter's line length), or one school.
  General words such as "exam questions" are fine.
- **Say something.** Every level has at least a sentence or two of lesson, even when it only practices the ideas of the level before it.
- **Define a term once,** in the first level that uses it, in bold in the lesson and under Terms.
  Later levels can use the term without defining it again.
  List the Terms in the order the lesson defines them.
- **Link to the official documentation** where a student might want more than the level says (Ex: the full table of precedence, or every string method).
  Put the link on words already in the sentence (a bold term can be one), and use `https://docs.python.org/3/` URLs, which always show the current version.
  `build.py` makes every link to another site open in a new tab, and the app marks it with ↗.
- **Link to earlier levels** where a lesson builds on one, so a student can go back and review it: `[round-off error](level:float-roundoff)`.
  Use the level's id, which doesn't change when levels move.
  `build.py` makes it a link with the level's chapter and title as a tooltip, and stops if the id doesn't exist.
  Links work anywhere but in Terms, whose meanings are plain text.
  Put the link on words already in the sentence, as with the documentation, and say what the earlier level was about, since the app doesn't show level numbers.
- **Values in code font.** Write a Python value as code: the value of a condition is `True` or `False` (not "true" or "false"), and an index is `0`, not 0 or *0*.
  Ordinary counts and amounts can stay plain (Ex: "start the total at 0").
- **Double quotes for strings,** in code and in comments that show a value (Ex: `str(7)  # "7"`), except where Python itself prints single quotes: printed output (including a printed list or `repr`), and `<class 'int'>`.
  Answers and trace tables follow the same rule, and accept either kind of quote.
- **Two spaces before an end-of-line comment.** To line up the comments of several lines, put them two spaces after the longest line.
  A Fill level's `Code` is the exception, since the app draws its blanks wider than `___`, so line its comments up as they will look.
- **Blank lines.** Put two blank lines around functions and classes, as in a module.
  But in a short example with only one function, or one class with only one method, put one blank line before the code that uses it.
  An `if __name__ == "__main__":` block always has two.
  Toolboxes have single blank lines, even between functions.
  A Click level's code has them too, since its lines are taller.
  In an Arrange level, the app puts space above each function after the first (but not above a class's first method), so students don't place blank lines.
  `test_levels.py` checks the spacing and the blank lines.
- **One word, one meaning.** Don't use a word in two senses in the same level, because readers take the second use to mean the first (Ex: "What does the user type, and what type should it be?").
  Watch for words that are also Python terms or PyTrail's own: say *enter* for what a user does at the keyboard, and keep *type* for data types; keep *level* for PyTrail's levels, not for precedence, indentation, or nesting; keep *range* for `range` and *item* for a dictionary item; and say *argument*, not *input*, for what goes in a call's parentheses.
  When a level uses *test* for tests (Ex: helper functions are easy to test), say *check*, not *test*, for evaluating a condition.
- **Bold means vocabulary.** Use bold only for a term being defined, and for a short label at the start of a list item (Ex: `**Before it runs:**`) or a button's name.
  Use italics to emphasize anything else (Ex: "runs only the *first* branch"), including a term from an earlier level.
  A Click level's steps use only italics, since the current step is already shown in bold.
- **Keep the typing short,** especially for students on phones.
  Keep a Write level to about 150 characters and 8 lines of solution, a Predict level to about 50 characters of answers, and a Choose level to 3–5 questions.
  Give a Write level's `def` line as `### Starter` (with type hints from Chapter 9 on), so the student can focus on the body, and the type hints show what the task asks for, unless writing the `def` line is the skill (Ex: `def-double` and `test-function`).
- **Arrange the steps, not the syntax.** In an Arrange level, the hint shouldn't show the whole structure of the solution, and the lesson should leave something to plan.
  But a clear lesson matters more: show a complete example if a fragment would mislead (Ex: a `break` without its loop), or show a common bug and let students fix it.
  An `### Extra` line should be valid Python and a real mistake (Ex: `largest = 0` when finding the largest), not a typing error, and most levels should have two.
  A level with many lines, or with several that look alike, can have fewer.
  `test_levels.py` checks that each one is used in a `### Wrong`.
  Don't write a `### Wrong` that loops forever, since `pytest` has no time limit.
- **Mind the order.** A level may use only what the levels before it teach, as well as the idioms of its chapter (see the next section).

## Matching the course

Levels should use the idioms students saw in class by the time they reach the chapter.
These are the idioms of CS 149 as of Fall 2026:

- `break`, `continue`, and `while True` first appear in Chapter 13 (While loops), and `try`/`except` in Chapter 17 (Errors and exceptions); earlier levels don't use them.
  No `readlines()`, and no comprehensions before Chapter 19.
- Dictionaries count with `if key in counts: ... else: ...` in Chapter 12; `get()` and looping over a dictionary wait for Chapter 18, and `Counter` and `defaultdict` are only in its last level.
  Sets use only `set()`, `add`, `in`, and `len`, except in the two levels about other operators and methods (`set-operators` and `set-changes`), and in `set-comprehension`.
- Files are opened in a `with` statement as `file` (never `f`), without `encoding=`.
  A level with two files gives them longer names, such as `old_file` and `new_file`.
- From Chapter 9, functions have type hints (`int`, `float`, `str`, `bool`, `None`, `list[int]`, `tuple[str, int]`, `str | None`, and from Chapter 12 `dict[str, int]`); variables and test functions don't.
  Chapters 1–8 use no type hints.
- Classes first appear in Chapter 22, with type hints on their methods, including `-> None` on `__init__`.
  The type of `other` in `__eq__` is the class's name in quotes, since Python before 3.14 can't read the name there without them.
- `key=` and lambda expressions first appear in Chapter 24, and so does the type hint `Callable`.
- Tests use `assert f(x) == expected`, `assert f(x)`, and `assert not f(x)`, never `== True`.

Checks themselves may use anything, since students never see them.

## Changing released levels

Saved progress and progress files refer to levels by id, so once students have started:

- **Rewording a level, fixing its checks, or moving it** (within or between chapters) is always safe.
  A student who has finished a level keeps it, even if its checks become stricter.
- **Renaming a level** needs `formerly: old-id` under its heading.
  The app moves a student's saved record to the new id, and the autograder and Progress → Load accept the old id in older files.
  Keep the `formerly:` line for good.
- **Removing a level:** add `retired` after its id in `levels/released.txt`.
  It stops counting, and students' records of it are ignored.
  Unless it was merged into another level, move its Markdown to [archive.md](archive.md).
  [TODO.md](../TODO.md#levels-that-could-be-cut) lists the levels to look at first when a new level needs room.
- **Adding a level** needs nothing special, but it slightly lowers everyone's score until they finish it.

`levels/released.txt` lists every level id that `build.py` has ever built, and only grows.
The build (and `pytest`) fails if one of those ids disappears without a `formerly:` or `retired`.
A level that was never published can simply be deleted, along with its line in `released.txt`.
