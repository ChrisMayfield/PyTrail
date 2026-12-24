# PyTrail: plan for the toolbox review

**Status:** done, in five commits, each reviewed before it was committed, and released as 1.5.0. The
author (Chris Mayfield) reviewed every level's toolbox on 2026-11-23, and this plan covers the changes
from that review.

Every batch runs `python build.py` and `pytest`, rebuilds `autograder_pytrail.zip` if the levels'
version changed, adds lines under `[Unreleased]` in [CHANGELOG.md](../CHANGELOG.md), and checks each
changed level against [Writing good levels](../docs/levels.md#writing-good-levels). Levels are named by number and
id, since Batch 2 renumbers Chapter 5.

## Findings

- **The duplicate instruction** isn't in the levels: `predictSpace()` in `app.js` labels every Items list
  "After this code runs, what is the value of each expression?", under a Task that usually says the same.
  Eleven levels have that Task (9.5 among them), and the label repeats it.
- **End-of-line comments.** 73 groups of commented lines (in 68 code blocks) don't follow the rule of two
  spaces, or two after the longest line of an aligned group. Most are toolboxes that use four spaces.
  A Fill level's `Code` is drawn with wide blanks, so its comments are aligned as the app shows them, not
  as the source shows them; only its `Solution` should follow the rule.
- **Double blank lines** are in three toolboxes: 5.4 (`trace-calls`), 6.4 (`return-tuple`), and 9.1
  (`hints-fill`).
- **`in`** is first used in 8.5 (`list-functions`, the `x in nums` row of its table) and 9.5 (`is-none`),
  but *membership* is defined in 11.3 (`count-vowels`), and the operator itself never is.
- **Nested loops** first appear in 16.9 (`count-long-words`, a loop over the words of each line), but are
  defined in 19.2 (`nested-loops`). 13.8 (`break-continue`) also mentions them, before either.
- **Infinite loop** is defined in 13.4 (`while-goal`), as a mistake; 13.9 (`while-true-break`) is where a
  loop runs forever on purpose.
- **Single quotes.** `build.py` makes each cell of a trace table, and each Items answer, with `repr`, so
  string values show as `'pie'` in the model row and in Show me. A failed check's message (`expect` in
  `python.js`) does the same, and six comments in lessons and toolboxes show a value in single quotes
  (Ex: `str(7)  # '7'`).

## Batch 1: platform and sweeps

1. **No duplicate instruction.** The label above the Items becomes "Expression and value" for every level
   (as it already is for levels without `Code`), so the Task gives the instruction once.
2. **Comment spacing.** Fix the 73 groups with a one-off script, and look over the diff by hand. Add the
   rule to Writing good levels, and a test in `test_levels.py` that checks every `python` block except a
   Fill level's `Code`.
3. **Single blank lines in toolboxes**, in the three levels above, with a test so no more appear.
4. **Double quotes for values.** Show a string value in double quotes, unless it contains a double quote
   (then as Python shows it), in trace tables, in Show me for Items, in the messages of failed checks,
   and in the comments that show a value. Keep single quotes wherever Python prints them: printed
   output (including a printed list, or `repr(line)`), `<class 'int'>`, and the messages of real errors.
   Answers in single quotes are still accepted.
5. **Show me by chapter in the autograder.** Each chapter line adds the levels shown, when there are any:
   `5. Functions: 6 of 8 (2 with Show me)`. Update `test_grader.py` and [grading.md](../docs/grading.md).

## Batch 2: Chapters 2–7

6. **2.4 (`escape-sequences`):** bold **tab** in the lesson, and add it to Terms under *newline*:
   "the character `\t`, which moves to the next tab stop."
7. **5.2 and 5.3: swap them,** so 5.2 is `return-vs-print` (reading) and 5.3 is `def-double` (writing),
   in keeping with reading before writing. Make their toolboxes specific:
   ```python
   # 5.2 return-vs-print: Return a value so the caller can use it.
   def shout(word):
       print(word + "!")  # shows it, and returns None
   def twice(word):
       return word * 2    # gives it back to the caller
   ```
   ```python
   # 5.3 def-double: Turn examples into a function.
   # >>> double(4)
   # 8
   def double(n):  # one argument, so one parameter
       return n * 2
   ```
   (The real toolboxes have a blank line between the functions; this plan leaves it out to save space.)
8. **5.4 (`trace-calls`):** a toolbox that numbers the order things run:
   ```python
   def greet(name):
       print("Hello,", name)  # 2. runs only when called
       return len(name)       # 3. goes back to the call

   def main():
       n = greet("Ada")       # 1. jumps to greet; 4. n is 3

   main()                     # nothing runs until this call
   ```
9. **5.6 (`local-global`):** show both kinds:
   ```python
   count = 10      # global

   def reset():
       count = 0   # local: a different variable
   ```
10. **5.7 (`docstring-fill`):** five blanks, for each parameter's name and type, and the return type
    (`Returns` stays filled in). The Task says that both parameters are floats, since Chapter 5 has no type hints. This makes it
    Intermediate.
11. **6.1 (`tuple-basics`):** the lesson says that the commas make a tuple, and the parentheses are
    optional (`point = 3, 4` is the same as `point = (3, 4)`). Add `size = 5, 2` to the Code and `size` to
    the Items, in place of `point[0] + point[1]`. The toolbox swaps lines 2 and 3, and shows the optional
    parentheses:
    ```python
    point = (3, 4)
    point[0]        # 3
    x, y = point
    size = 5, 2     # also a tuple
    ```
    (Without the last line, the comment is two spaces after `point[0]`.)
12. **6.2 (`tuple-immutable`):** `point[0] = 5  # TypeError: does not support item assignment`, the end
    of the real message, which fits on a phone.
13. **6.3 (`tuple-unpack`):** the lesson's example drops the parentheses (`name, age = "Ada", 36`), and
    says that the right side of a swap, `y, x`, is a tuple made by the comma. Toolbox:
    `a, b = b, a  # swap: b, a makes a tuple`.
14. **7.9 (`first-time`):** `if first == -1 and total >= goal:`, in the Code, Solution, and toolbox, so
    the first blank is now `first == -1`.

## Batch 3: vocabulary

15. **`in` operator and membership.** 8.5 (`list-functions`) defines the **`in` operator** (whether a
    value is an element of a list, string, or other collection). 11.3 (`count-vowels`) keeps using `in`
    on strings, without a definition. 14.1 (`set-basics`) defines **membership**, which the chapter's
    title, "Sets and membership", already promises. (Your note suggested 11.3 for `in`, but 8.5 and 9.5
    use it first.)
16. **Off-by-one error** in 11.8 (`compare-neighbors`): looping over `range(len(word))` would make
    `i + 1` one past the end, an **off-by-one error**: a loop or index that goes one too far, or stops
    one too soon. Add it to Terms. (7.6, `fill-range`, would also fit, but there the mistake gives a
    wrong answer instead of an `IndexError`, which is harder to show.)
17. **12.4 (`missing-keys`):** remove *KeyError* from the Terms, and unbold it in the lesson.
18. **Infinite loop moves to 13.9 (`while-true-break`):** "`while True` is an **infinite loop** on
    purpose: its condition is never `False`, so only `break` ends it." 13.4 (`while-goal`) keeps saying
    the loop never stops, without the term.
19. **Nested loop moves to 16.9 (`count-long-words`),** whose lesson says that the loop over the words is
    inside the loop over the lines. 19.2 (`nested-loops`) keeps *inner loop*, *outer loop*, and the
    4 × 5 count, and links back to 16.9. 13.8's sentence about `break` in nested loops moves to 19.2.

## Batch 4: toolboxes that are too alike

20. **12.1 (`dict-lookup`) and 12.2 (`keys-values`):** 12.1 shows changing versus adding, and 12.2 names
    the parts.
    ```python
    ages["Ada"] = 37      # change: "Ada" is already a key
    ages["Grace"] = 85    # add: "Grace" is a new key
    ```
    ```python
    ages = {"Ada": 36, "Alan": 41}  # key: value pairs
    age = ages["Alan"]              # look up the value of a key
    ```
21. **13.2 (`trace-while`):** a trace table in the toolbox, as comments under the loop:
    ```python
    while n > 1:
        n = n // 2
        halvings += 1
    # n         20  10  5  2  1
    # halvings   0   1  2  3  4
    ```
    It fits on a phone in this form, with one row per variable; columns per variable would be wider.
22. **15.1 (`slice-basics`) and 15.2 (`slice-fill`):** 15.1 shows what slices do (the stop is left out,
    and no `IndexError`), with values for `word = "python"`. 15.2 shows the recipes for any length, with
    `n`:
    ```python
    word[1:4]    # "yth": stop isn't included
    word[2:100]  # "thon": no IndexError
    word[4:2]    # "": nothing
    ```
    ```python
    word[:n]     # the first n
    word[-n:]    # the last n
    word[::-1]   # backward
    ```
23. **16.1 (`with-fill`) and 16.2 (`read-file`):** 16.1 names the parts, and 16.2 shows what a line is.
    ```python
    with open("colors.txt", "r") as file:  # mode "r"; file is the file object
        ...                                # the file closes when the block ends
    ```
    ```python
    for line in file:
        print(repr(line))  # 'Ada,95\n': each line ends with a newline
    ```
24. **17.7 (`most-common`):** the Task becomes "Fill in the trace table. Which key is `best` at the end,
    when `"pie"` and `"jam"` tie?" (no "watch"). Its table shows double quotes after item 4.

## Release

After Batch 4, release the `[Unreleased]` lines as 1.5.0, and set this plan's status to done.

## Decisions

- **Double quotes everywhere** a value is shown, except where Python itself prints single quotes (item 4).
- **The start page keeps its header**, as it is.
- **5.2 and 5.3 swap** (item 7).
