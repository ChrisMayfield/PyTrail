# Changelog

What's new in PyTrail, for students.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and `docs/development.md` says how to add to it.

## [Unreleased]

## [2.2.0] - 2027-01-02

### Added

- Sign in with Google to sync your work between devices.
- In the IDE, `Alt+PgDn` and `Alt+PgUp` switch tabs.
- In the IDE, `Alt+E` moves the cursor to the editor, and `Alt+S` to the shell.
- Your data and What's new have a button that goes back to where you were.

### Changed

- On a phone, the IDE's ☰ menu has icons.
- The IDE saves a file when you run it or press `Ctrl+S`, not as you type, and an asterisk marks unsaved changes.
- PyTrail asks for your name and email sooner, in case you're taking a course.

### Fixed

- PyTrail is safer to use with files and programs from other people.

## [2.1.0] - 2027-01-01

### Added

- On the new "Your data" page, you can see, download, upload, or erase your work.
- One backup file has your progress in the levels and your files in the IDE.
- In the IDE, deleted files and workspaces go to a Trash, where you can restore them.
- A new page has the privacy policy and terms of use.

### Changed

- Dark mode, What's new, and the IDE's Reset layout are in a new menu at the top right.
- You can download a progress file without a name or email, and upload one that has a different email.
- In the IDE, the menus for files and workspaces have clearer labels.

### Fixed

- Progress is no longer lost when PyTrail is open in two tabs.
- The IDE saves your code even while you type without a pause.

## [2.0.0] - 2026-12-30

### Added

- Four chapters with 30 levels, about classes, inheritance, functions as objects, and recursion, for 200 levels in all.
- Four labs, "Subtitles", "Compare two texts", "Transit cards", and "Folder sizes", for 12 labs in all.
- In the IDE, you can move Files, Globals, and Shell to the left, right, or bottom.
- Each lab has a difficulty rating, and buttons for the previous and next lab.
- The IDE's help explains what workspaces and the shell are for.

### Changed

- The difficulty ratings of 12 levels better match how hard the levels are.

### Fixed

- A `RecursionError` in a level has the same message as in Python.

## [1.14.0] - 2026-12-29

### Added

- 27 levels, about default values, `zip()`, sets, testing, files, errors, `Counter`, grids, and more.
- In the IDE, `Shift+F5` stops a program, and `Ctrl+C` works outside of the shell too.
- `vars()` works with an object, and `zip()` can have `strict=True`.

### Changed

- Errors and grids have their own chapters, and "Nested data" is now "Working with data".
- "A whole program" and "A set comprehension" are now levels where you put lines in order.
- Most levels where you put lines in order have more lines that don't belong.
- The "Dice game" lab is now after Chapter 13, and "Sign-up sheet" is after Chapter 17.
- In the IDE, you need to stop a program before you run another one or edit the code.
- `id()` and printed objects show an address in memory, as in Python.

### Fixed

- `break` and `continue` work correctly inside `try` and `with` blocks.
- Objects with an `__eq__()` method work correctly with `!=` and sets.
- `exit(0)` no longer prints `0`.
- A `Counter` prints the largest counts first.

## [1.13.0] - 2026-12-29

### Added

- Eight labs, which are longer programs to write in the IDE.
- In the IDE, **Test** can check what a program prints, using examples in a text file.
- In the IDE, **Test** finds the tests for the current file in another file, such as `test_trip.py` for `trip.py`.
- In the IDE, tests can use pytest's `capsys` to check what a function prints.

### Changed

- In the IDE's light theme, the editor and the shell are white, so that your code stands out.
- The IDE's help stays in place when you open a topic.
- After you finish every level, the button at the top of the Toolbox opens a random level to review.

### Removed

- Chapter 20 (Final review), because the labs replace it, which leaves 143 levels in 19 chapters.

## [1.12.0] - 2026-12-28

### Added

- A new type of level, where you put lines of code in order and indent them (Parsons problems).

### Changed

- 11 levels now ask you to put lines of code in order, such as "Letter grades" and "Find the largest".
- 4 levels now ask you to click parts of the code: "Mixed types", "Nested ifs", "Local and global", and "Catch an error".

## [1.11.0] - 2026-12-28

### Added

- The IDE's help shows the version of PyTrail, with a link to "What's new".
- Teachers can choose which chapters and levels the autograder counts, and for how many points.

### Changed

- The IDE's help is shorter, with topics that you click to open.
- Chapters no longer show a week number, since courses differ.

## [1.10.0] - 2026-12-28

### Added

- In the IDE's shell, `%Run` and `%Debug` can give your program command-line arguments, such as `%Run hello.py 2`.
- In the IDE's debugger, **Step** goes into `__str__()` and `__repr__()`.

### Fixed

- `super()` works in a class that has a `__str__()` or `__repr__()`.
- An f-string uses the `__str__()` of your own subclass of `str` or `int`.

## [1.9.0] - 2026-12-28

### Added

- The IDE has a debugger, which runs your program one line at a time and shows its variables.
- The IDE's Globals pane highlights values when they change, and is updated while a program waits.
- In the IDE's shell, `%Run`, `%Test`, and `%Debug` do the same as the buttons.

### Changed

- The IDE's **Run** button becomes **Stop** while a program is running, and running a program clears Globals right away.
- In the IDE, `F6` runs the tests, and a test can use `input()`.
- The button for the light or dark theme is at the right end of the toolbar.

### Fixed

- In the IDE, you can stop a file that has many short tests, and each result appears as soon as it's ready.
- `in` and `+=` give the right result with a slow generator, or a slow `__contains__()` method.
- A function that uses `yield` can have a parameter called `name`, and can use its parameters in a list comprehension.

## [1.8.0] - 2026-12-27

### Added

- In the IDE's help, **Download zip file** and **Upload zip file** move all of your workspaces to another browser.
- In the IDE's help, **Erase all files** deletes everything in the IDE.
- The arrows on the IDE's dividers hide a pane and bring it back.

### Changed

- **Run**, **Test**, and **Stop** are in the center of the IDE's toolbar, and **New** and **Open** are in the Files pane.
- On a phone, the IDE's toolbar fits on one row, with the rest in the ☰ menu.
- Indy, in the corner of the IDE, takes you back to PyTrail's start page.

## [1.7.0] - 2026-12-27

### Added

- `help()` shows what a function, type, or module does, including your own functions with docstrings.
- The `json` module can write JSON, and its errors say where the mistake is.
- The `csv` module has `writer`, `DictReader`, and `DictWriter`.
- The `statistics` module, and the names in `typing` for type hints.
- More functions in `math`, `random`, and `time`, such as `math.lcm()` and `random.choices()`.
- More string methods, such as `removeprefix()` and `translate()`.

### Fixed

- Decimals print and round exactly as in Python: `0.1 + 0.2` shows `0.30000000000000004`.
- Large integers work in every calculation, and so do `&`, `|`, and `^` with negative numbers.
- `random.seed()` with a number gives the same "random" numbers as in Python.
- Accented letters, and letters of other alphabets, count as letters: `"Zoë".isalpha()` is `True`.
- `json.loads()` keeps decimals such as `1.0`, every digit of a large integer, and the order of the keys.
- More mistakes are errors, as in Python, such as `0**-1`, `math.log2(0)`, and `abs("a")`.
- More code works, such as `except LookupError`, `name: str` with no value, and `"\n"` inside the braces of an f-string.
- An exception class of your own can set its message with `super().__init__(message)`.
- Error messages in the IDE have the same wording as in Python.
- An error for a bracket or quote that is never closed has the line where it starts.
- For syntax that PyTrail can't run, such as `match`, the error says what to use instead.
- An extra line of spaces at the end of what your program prints no longer fails a level's check.
- In a list of Predict questions, `Enter` moves to the next empty box.

## [1.6.0] - 2026-12-24

### Added

- The [PyTrail IDE](https://pytrail.org/ide.html), a place to write, run, and test longer programs, which are saved in your browser.
- `sys.exit()`, and type hints with brackets, such as `counts: dict[str, int] = {}`, work in the levels.

### Fixed

- A slow function no longer loses its return value.
- A comprehension no longer changes another variable that has the same name.
- Using a file after closing it is an error, as in Python.

## [1.5.1] - 2026-12-07

### Changed

- When the output is wrong, the message shows what the first wrong line should be, without quotes.
- When a check gets a string instead of a number, the message asks whether `int()` or `float()` is missing or in the wrong place.

### Fixed

- `Backspace` at the start of a line deletes a whole level of indentation.
- The messages of checks that fail show every space in a value.

## [1.5.0] - 2026-11-23

### Added

- New vocabulary: *tab*, the *`in` operator*, *off-by-one error*, and the names of common errors, such as `TypeError` and `KeyError`.
- The autograder's feedback says how many levels of each chapter you finished with **Show me**.

### Changed

- The Toolbox's examples are more specific to their levels.
- A few lessons and tasks were revised, and "Write a docstring" has more blanks.
- The Toolbox shows at most two columns, and prints its code without wrapping long lines.
- Some vocabulary moved to the first level that uses it (Ex: *nested loop* is now in "Count the long words").
- "Return or print?" now comes before "Define a function from examples".
- Strings are shown in double quotes, though single quotes are still accepted.

### Fixed

- The instruction above a list of expressions was shown twice.
- Vocabulary with code in it, such as the *`in` operator*, showed backticks around the code.

## [1.4.0] - 2026-11-07

### Added

- Each level shows its difficulty, with the symbols of hiking trails and ski runs: 🟢 Beginner, 🟦 Intermediate, ◆ Advanced, and ◆◆ Expert.
- A new start page, with a trail up a mountain and how PyTrail works.
- **Clear my answers** in each chapter of the Toolbox, which keeps your record of the levels you finished.
- **Expand all** and **Collapse all** in the Toolbox.
- Searching the vocabulary shows the definition, and each word leads to the level that teaches it.
- A "What's new" page (this one).
- Two levels: "Letters as numbers" (`ord()` and `chr()`) and "Nothing to return" (`is None`).

### Changed

- **Show me** now finishes the level, counting as half credit.
- A Click level counts one attempt, plus one for each wrong click, so a correct click never counts against you.
- In six chapters, the levels that read or fill in code now come before the levels that write code on the same idea.

### Removed

- "Remove the vowels", which repeated other levels about strings.

### Fixed

- Hiding the answer of a Choose level with **Show me** also removes the gold outlines.
- The start page's **Continue** button names the level it opens.

## [1.3.0] - 2026-11-07

### Added

- Trace tables: some Predict levels ask for the value of each variable after each step of a loop.
- Lessons link back to the earlier levels they build on, so you can review.
- `csv.reader()` works in PyTrail's Python.

### Changed

- Chapters 9–20 were revised: clearer lessons, new examples, and fewer surprises in the checks.
- Write levels that ask for a function give you its first line, unless writing that line is the point of the level.

### Removed

- "A while loop over indexes", since a for loop does that job better.

## [1.2.1] - 2026-11-07

### Fixed

- Loading a progress file brings back your answers, not just your record, and the totals update right away.
- Your name and email are saved when you leave a field or close the dialog, and changing the email warns you first.
- Every level has a **Clear** button, since selecting all the code and deleting it doesn't work on some phones.
- Returning `True` from an `if` and `False` otherwise gets a note: return the condition itself.
- Printed lists in double quotes get a note that Python prints strings in a list with single quotes.

## [1.2.0] - 2026-11-02

### Changed

- Chapters 1–8 were revised: clearer wording, and links to the official Python documentation.
- "Boolean expressions" is now two levels, "Comparison operators" and "Logical operators", and "Ranges" is now "Ranges" and "Number the elements".
- **Reset progress** asks you to type "erase" instead of clicking twice.

### Removed

- "Copy before you change" and the review level "Keep the odd numbers", to stay at 150 levels.

### Fixed

- Lines above and below the code editor on phones, long choices that widened the page, and inline code in the dark theme.

## [1.1.0] - 2026-11-01

### Added

- 26 new levels, for 150 levels in 20 chapters, covering more topics.
- A "New chapter" banner at the start of each chapter, and confetti when you finish one.
- A **Copy a tab** button for Predict levels whose output has a tab.

### Changed

- Six Write levels became Fill levels, so that you practice just the new idea.
- The search opens with `/` (or `Alt+/` while typing).
- The answer box gets the cursor only when it's on the screen, so phones don't scroll past the lesson.
- Hints point you to the next step instead of giving away the answer.

## [1.0.0] - 2026-10-31

### Added

- PyTrail, released on the website of a course at JMU (it was called the Python Refresher while it was built).
- After three levels, PyTrail asks once for your name and email, so your progress can count toward a course.

### Changed

- Simpler wording throughout, for every reader, including English learners.

## [0.2.0] - 2026-10-31

### Added

- Search the levels from the Levels panel.
- A light and dark theme.
- `,` and `.` go to the previous and next level.
- **Reset progress**, in the Progress dialog.
- 7 levels, for 125.

### Changed

- The Toolbox's chapters open and close.
- Loading a progress file adds it to your progress, and only your own file can be loaded.

## [0.1.0] - 2026-10-30

### Added

- The first version, as the Python Refresher: 118 levels in 17 chapters, each with a short lesson and a task to write, predict, click, choose, or fill in.
- The Toolbox, a reference page of everything you've practiced.
- A progress file to submit for credit.
