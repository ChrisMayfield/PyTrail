# Changelog

What's new in PyTrail, for students.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and `docs/development.md` says how to add to it.

## [Unreleased]

### Added

- In the IDE, `Shift+F5` stops a program, and `Ctrl+C` works outside of the shell too.

### Changed

- In the IDE, you need to stop a program before you can run another one or edit the code.

## [1.13.0] - 2026-12-29

### Added

- Eight labs, which are longer programs to write in the IDE: "Road trip" (after Chapter 2), "Campground" (4), "What day is tomorrow?" (6), "Step counter" (8), "Secret messages" (11), "Dice game" (14), "Sign-up sheet" (16), and "Bike share" (19).
  They are listed with the levels and in your toolbox, and the search finds them, too.
- In the IDE, **Test** can check a program that uses `input()` and `print()`.
  For `trip.py`, make a file named `test_trip.txt` that shows what the program should do.
  The IDE's help has an example.
- In the IDE, tests can use pytest's `capsys` to check what a function prints.
- In the IDE, **Test** finds the tests for the current file in another file.
  For `trip.py`, that file is `test_trip.py`.

### Changed

- In the IDE's light theme, the editor and the shell are white, and the panes beside them are off-white, so that your code stands out.
- The IDE's help stays in place when you open a topic.
- After you finish every level, the button at the top of your toolbox opens a random level to review, instead of always the first one.
- "Handy list functions" and "Sets of values" each have one more expression.

### Removed

- Chapter 20 (Final review), because the labs replace it.
  PyTrail now has 143 levels in 19 chapters.

## [1.12.0] - 2026-12-28

### Added

- A new type of level, where you put lines of code in order and indent them, by clicking or dragging.

### Changed

- 11 levels now ask you to put lines of code in order: "Letter grades", "Find the largest", "Search a string", "Use up the counts", "Loop until done", "First repeated word", "Skip the bad data", "Count the long words", "Group into lists", "Every pair once", and "Row totals".
- 4 levels now ask you to click parts of the code, instead of predicting what it does: "Mixed types", "Nested ifs", "Local and global", and "Catch an error".

## [1.11.0] - 2026-12-28

### Added

- The IDE's help shows the version of PyTrail, with a link to "What's new".

### Changed

- The IDE's help is shorter.
  Click a topic, such as **Shortcuts**, to open it.
- Chapters no longer show a week number, since not every course teaches the topics in the same weeks.

## [1.10.0] - 2026-12-28

### Added

- In the IDE's shell, `%Run` and `%Debug` can give your program command-line arguments.
  For example, with `%Run hello.py 2`, `sys.argv` is `["hello.py", "2"]`.
- In the IDE's debugger, **Step** goes into `__str__()` and `__repr__()` when `print()`, `str()`, `repr()`, or an f-string calls them.
  You can also stop them, and they can use `input()`.

### Fixed

- `super()` works in a class that has a `__str__()` or `__repr__()`.
  Before, `super().__init__()` could fail with an `AttributeError`, and `super().__str__()` with a `RecursionError`.
- An f-string uses the `__str__()` of your own subclass of `str` or `int`.

## [1.9.0] - 2026-12-28

### Added

- The IDE has a debugger.
  **Debug** (`F7`) pauses your program before each line, and **Step** runs that line.
  While it's paused, you can see each function's local variables, and use or change them in the shell.
  You can also see what each function returns.
- The IDE's Globals pane highlights values for a moment when they change.
  It also shows a program's names each time it waits for `input()` or `sleep()`, instead of only when it ends.
- In the IDE's shell, `%Run hello.py`, `%Test hello.py`, and `%Debug hello.py` do the same as the buttons.
  To run a program again, press the up arrow and then Enter.

### Changed

- The IDE's Run button becomes Stop while a program is running, and running a program clears Globals right away.
- In the IDE, `F6` runs the tests, and a test can use `input()`.
- The button for the light or dark theme is at the right end of the toolbar, as it is in the IDE.

### Fixed

- In the IDE, you can stop a file that has many short tests, and each result appears as soon as it's ready.
- `in` and `+=` work with a generator, or a class with its own `__contains__()`, that takes over 0.1 seconds.
  Before, `in` was always `True`.
- A function that uses `yield` can have a parameter called `name`, and can use its parameters in a list comprehension.

## [1.8.0] - 2026-12-27

### Added

- In the IDE, **Download zip file** and **Upload zip file** (under **?**) move all of your workspaces to another browser.
- The arrows on the IDE's dividers hide a pane and bring it back, so the editor or the shell can fill the window.
- **Erase all files** (under **?**) deletes everything in the IDE, if you want to start over.

### Changed

- Run, Test, and Stop are in the center of the IDE's toolbar.
- The IDE's New and Open buttons are in the Files pane.
- On a phone, the IDE's toolbar fits on one row, with Files, Globals, Help, and the theme in the ☰ menu.
  Tapping outside of Files or Globals closes it.
- Indy, in the corner of the IDE, takes you back to PyTrail's start page.

## [1.7.0] - 2026-12-27

### Added

- `help()` shows what a function, type, or module does, including your own functions with docstrings.
- The `json` module can write JSON, with `json.dumps()` and `json.dump()`, and its errors say where the mistake is.
- The `csv` module has `writer`, `DictReader`, and `DictWriter`.
- The `statistics` module (Ex: `mean()`, `median()`, `stdev()`), and the names in `typing` for type hints.
- More functions: `math.comb()`, `dist()`, `isqrt()`, `lcm()`, and `prod()`; `random.choices()`; and `time.perf_counter()`.
- More string methods, such as `removeprefix()`, `removesuffix()`, and `translate()`.

### Fixed

- Decimals print and round exactly as in Python: `0.1 + 0.2` shows `0.30000000000000004`, `round(2.675, 2)` is `2.67`, and `f"{4.25:.1f}"` is `4.2`.
- Large integers work in every calculation (Ex: `2**40 >> 3`, `-10**17 // 7`), and so do `&`, `|`, and `^` with negative numbers.
  `0**-1` is an error.
- `random.seed()` with a number gives the same "random" numbers as in Python, so your output can match a sample.
- Accented letters, and letters of other alphabets, count as letters: `"Zoë".isalpha()` is `True`, and `"élan".title()` is `"Élan"`.
- `json.loads()` keeps `1.0` as a float, every digit of a large integer, and the order of the keys.
- An exception class of your own can set its message with `super().__init__(message)`.
- `math` functions raise an error for numbers they can't use: `math.log2(0)` and `math.asin(2)` are a `ValueError`.
- Error messages in the IDE have the same wording as in Python, such as `can only concatenate str (not "int") to str`.
- An error for a bracket or quote that is never closed has the line where it starts, both in the levels and in the IDE.
- For syntax that PyTrail can't run, such as `match` or `{**a, "b": 2}`, the error says so and what to use instead.
- `f"{'\n'.join(words)}"` works.
- `except LookupError` and `except ArithmeticError` work.
- Using a format such as `:.2f` with `None` or a list is a `TypeError`, as in Python, and so is `abs("a")`.
- All type hints on variables work, including `name: str` with no value and `count: int | None = None`.
- An extra line of spaces at the end of what your program prints no longer fails a level's check.
- In a list of Predict questions, Enter moves to the next empty box, even when the one after it is filled in.
- The IDE no longer blames PyTrail when your own program raises `NotImplementedError`.

## [1.6.0] - 2026-12-24

### Added

- The [PyTrail IDE](https://pytrail.org/ide), a place to write longer programs, for a class or just for fun.
  There's nothing to install, and your programs are saved in your browser.
  To open it, click **IDE** at the top of the page.
    - **Run** your program, and then keep using its variables and functions in the shell.
    - **Test** your functions, and see which tests pass and why the others fail.
    - The **Globals** pane shows the variables and functions that your program created.
    - Keep each week or assignment in its own workspace, and download your files to submit them.
- `sys.exit()`, and variables with type hints that have brackets, such as `counts: dict[str, int] = {}`, now work in the levels.

### Fixed

- A function that takes longer than a tenth of a second no longer loses its return value.
- A comprehension, such as `[i for i in nums]`, no longer changes another variable that has the same name.
- Using a file after closing it is an error, as in Python.

## [1.5.1] - 2026-12-07

### Changed

- When the output is wrong, the message names the first line that's wrong and shows what it should be, without quotes, since the quotes aren't part of the output.
- When a check gets a string where it expects a number, the message asks whether the call to `int()` or `float()` is missing or in the wrong place.

### Fixed

- Backspace in the spaces at the start of a line deletes a whole level of indentation (four spaces), not one space at a time.
- When a check fails, the values in its message are shown in code font with every space kept, so <code class="value">"Go  JMU Dukes"</code> (two spaces) no longer looks the same as <code class="value">"Go JMU Dukes"</code>.

## [1.5.0] - 2026-11-23

### Added

- New vocabulary: *tab*, the *`in` operator*, *off-by-one error*, and the names of common errors, such as `TypeError` and `KeyError`.
- The autograder's feedback says how many levels of each chapter you finished with **Show me**.

### Changed

- The Toolbox's examples are more specific to their levels, and the comments in every code example are spaced the same way.
- A few lessons and tasks were revised, such as how the commas make a tuple, and more blanks in *Write a docstring*.
- The Toolbox shows at most two columns, and prints its code without wrapping long lines.
- Some vocabulary moved to the first level that uses it (Ex: *nested loop* is now in *Count the long words*).
- *Return or print?* now comes before *Define a function from examples*, so reading comes before writing.
- Strings are shown in double quotes in **Show me**, trace tables, and the messages of checks that fail.
  Single quotes are still accepted.

### Fixed

- The instruction above a list of expressions was shown twice.
- Vocabulary with code in it, such as the *`in` operator*, showed backticks around the code.

## [1.4.0] - 2026-11-07

### Added

- Each level shows its difficulty, with the symbols of hiking trails and ski runs: 🟢 Beginner, 🟦 Intermediate, ◆ Advanced, and ◆◆ Expert.
- A new start page, with a trail up a mountain, how PyTrail works, what the difficulty ratings mean, and where to get help.
- **Clear my answers** in each chapter of the Toolbox, which empties that chapter's answer boxes but keeps your record of the levels you finished.
- **Expand all** and **Collapse all** in the Toolbox.
- Searching the vocabulary shows the definition, and each word leads to the level that teaches it, from the search and from the Toolbox.
- A "What's new" page (this one).
- Two levels: *Letters as numbers* (`ord` and `chr`) and *Nothing to return* (`is None`).

### Changed

- **Show me** now finishes the level, counting as half credit, so you don't have to copy the answer in.
  Click it again to hide the answer.
- A Click level counts one attempt for the whole task, plus one for each wrong click, so a correct click never counts against you.
- In Chapters 10, 11, 13, 15, 16, and 18, the levels that read or fill in code now come before the levels that write code on the same idea.

### Removed

- *Remove the vowels*, which repeated other levels in Chapter 11.

### Fixed

- Hiding the answer of a Choose level with **Show me** also removes the gold outlines.
- The start page's **Continue** button names the level it opens.

## [1.3.0] - 2026-11-07

### Added

- Trace tables: some Predict levels ask for the value of each variable after each step of a loop.
- Lessons link back to the earlier levels they build on, so you can review.
- `csv.reader` works in PyTrail's Python.

### Changed

- Chapters 9–20 were revised after a review on a phone: clearer lessons, new examples, and fewer surprises in the checks.
- Write levels that ask for a function give you its first line (the `def` line with type hints), except where writing that line is the point of the level.

### Removed

- *A while loop over indexes*, since a for loop does that job better.

## [1.2.1] - 2026-11-07

### Fixed

- Loading a progress file brings back your answers, not just your record, and the totals update right away.
- Your name and email are saved when you leave a field or close the dialog, and changing the email warns you first.
- Every level has a **Clear** button, since selecting all the code and deleting it doesn't work on some phones.
- Returning `True` from an `if` and `False` otherwise gets a note: return the condition itself.
- Printed lists in double quotes get a note that Python prints strings in a list with single quotes.

## [1.2.0] - 2026-11-02

### Changed

- Chapters 1–8 were revised after a review on a phone: clearer wording, each word used in one sense, terms in bold only where they are defined, and links to the official Python documentation.
- *Boolean expressions* is now two levels, *Comparison operators* and *Logical operators*, and *Ranges* is now *Ranges* and *Number the elements*.
- Reset progress asks you to type "erase" instead of clicking twice.

### Removed

- *Copy before you change* and the review level *Keep the odd numbers*, to stay at 150 levels.

### Fixed

- Lines above and below the code editor on phones, long choices that widened the page, and inline code in the dark theme.

## [1.1.0] - 2026-11-01

### Added

- 26 new levels, for 150 levels in 20 chapters, covering topics from the homework and quizzes.
- A "New chapter" banner at the start of each chapter, and confetti when you finish one.
- A **Copy a tab** button for Predict levels whose output has a tab.

### Changed

- Six Write levels became Fill levels, so that you practice just the new idea.
- The search opens with `/` (or `Alt`+`/` while typing).
- The answer box gets the cursor only when it's on the screen, so phones don't scroll past the lesson.
- Hints point you to the next step instead of giving away the answer.

## [1.0.0] - 2026-10-31

### Added

- PyTrail, released on the course website (it was called the Python Refresher while it was built).
- After three levels, PyTrail asks once for your name and email, so your progress can count toward a course.

### Changed

- Simpler wording throughout, for every reader, including English learners.

## [0.2.0] - 2026-10-31

### Added

- Search the levels from the **Levels** panel.
- A light and dark theme.
- `,` and `.` go to the previous and next level.
- Reset progress, in the Progress dialog.
- 7 levels, for 125.

### Changed

- The Toolbox's chapters open and close.
- Loading a progress file adds it to your progress, and only your own file can be loaded.

## [0.1.0] - 2026-10-30

### Added

- The first version, as the Python Refresher: 118 levels in 17 chapters, each with a short lesson and a task to write, predict, click, choose, or fill in.
- The Toolbox, a reference page of everything you've practiced.
- A progress file to submit for credit.
