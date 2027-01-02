# PyTrail: the IDE

The PyTrail IDE (<https://pytrail.org/ide.html>) is a page for writing and running whole programs.
It works like a small version of [Thonny](https://thonny.org/), but in a browser, so it needs no installation and runs on a Chromebook.
For how the code works, see [Whole programs](internals.md#whole-programs) and [Inside the IDE](internals.md#inside-the-ide).

## How it works for students

- **Workspaces:** each is a separate set of files, such as one for each week, assignment, or quiz.
  The menu in the Files pane switches, creates, renames, and deletes them.
  The first visit makes "My files" with an empty `main.py`; any other workspace starts empty.
- **Labs:** the button on a [lab's](labs.md) page makes a workspace for it, with the starter code and tests, and the Files pane links back to the instructions.
  The workspace has the lab's id as its name (Ex: `road-trip`), which is a better folder name than the title, and a "Lab" label in the menu.
- **Files:** New makes a file, and Open (or dropping files on the page) copies files from the computer, asking before it replaces any.
  The ⋮ menu saves, renames, downloads, or deletes a file.
  The workspace menu's **Download workspace (.zip)** is for submitting a lab, and has only that workspace's files.
  Text files such as `.csv` sit beside the code, and files that a program writes appear in the list.
  If a program doesn't close a file, what it wrote is saved when the program ends, crashes, or is stopped.
- **Trash:** deleted files and workspaces go here, and stay until the student restores them, deletes them forever, or empties the Trash.
  If their space is needed for new work, the oldest are deleted.
  The Trash is at the end of the workspace menu, unless it's empty.
  What was deleted in one step is restored in one step: a file is listed with its workspace (Ex: `Week 5/trip.py`), and a workspace is one item (Ex: "Week 5 (3 files)").
  Files can't be edited or run there.
  Restoring a file makes its workspace again if it's gone, and if a name is taken, the restored file or workspace is a copy (Ex: `trip_copy.py`, "Week 5 copy").
  The Trash has no dates or older versions, and isn't in backups.
- **Run** (`F5` or `Ctrl+Enter`) clears the shell and Globals, and then runs the current file.
  There is no time limit.
  While a program is running, the Run button says **Stop**, which ends it (or use `Shift+F5`, or `Ctrl+C` if no text is selected).
  Until then, nothing else can start: Test and Debug are disabled, and so are the keys for all three.
  The code can't be edited, either, though other files can be opened.
  If a student tries to, a note next to the cursor says to stop the program, for a few seconds.
  This is the same for tests, and for code typed in the shell.
- **Shell:** works before any program has run, and afterward has the program's variables and functions, even if it crashed or was stopped.
  `input()` is typed here too, in blue.
  **Reset** clears the shell and all the variables.
- **Commands:** `%Run hello.py`, `%Test hello.py`, and `%Debug hello.py`, typed in the shell, open that file and do the same as the buttons.
  The `.py` is optional, and with no name they use the current file.
  While debugging, only `%Stop` works.
  Running a file in any way adds its command to the shell's history, so the up arrow and then Enter runs it again.
- **Command-line arguments:** `%Run hello.py 2` runs `hello.py` with `sys.argv` set to `["hello.py", "2"]`, and `%Debug` does the same.
  Quotes keep words together (Ex: `%Run hello.py "Ada Lovelace"`).
  The buttons give a program no arguments, so `sys.argv` has only the file's name.
- **Tabs:** dragging a tab moves it, and so do `Shift+←` and `Shift+→` on the tab.
  `Alt+PageDown` and `Alt+PageUp` show the next and previous tab, and go around at the ends.
  (Browsers keep `Ctrl+PageDown` and `Ctrl+Tab` for their own tabs.)
- **Moving the cursor:** `Alt+E` moves it to the editor, and `Alt+S` to the shell, or to the input of a program that is waiting for some.
  If that pane is hidden, it's shown again.
- **Errors** show Python's traceback, with a link to each line, and then, for some errors, a hint in plain language.
- **Globals** lists the variables, functions, classes, and imported names that exist after a program or shell command ends, or so far, while a program waits for `input()` or `sleep()`.
  They look as they would in Python: `x: int = 5`, or `add(a: int, b: int) -> int`.
  A variable's type is that of its current value, and a function has type hints only if the student wrote them.
  The spacing is standard, however it was typed.
  When a value changes, it's highlighted for a moment.
- **Debug** (`F7` or `Ctrl+Alt+Enter`) runs the current file one line at a time.
  It pauses before the first line, and the button becomes **Step**, which runs the line that is highlighted and pauses before the next one.
  It goes into functions, and opens other files as needed.
  While a program is paused:
  - **Locals**, under Globals, shows the variables of the current function.
    Globals shows those of the file that is highlighted, and names that file if it isn't the one being debugged.
  - When a function is about to return, there is one more step, and Locals shows the value.
    If the function had no return statement, it shows `None` and says so.
  - The shell can use the same variables, and change them.
    As in Python, assigning a new name inside a function makes a local variable, unless there's a `global` statement for it.
- **Test** (`F6` or `Ctrl+Shift+Enter`) runs the tests for the current file, as pytest does.
  For an assert that fails, it shows the values that were compared, such as `assert 3 == 4`.
  Any other error fails the test, too.
  An error while the file is loading, such as from calling `test_add()` at the bottom, is reported before any tests run.
  What a test prints is shown only if it fails, or if it calls `input()`, as with `pytest -s`.
- **Finding the tests:** if the current file has none, Test looks for another file with a name that pytest would find.
  For `trip.py`, that is `test_trip.py` or `trip_test.py`.
  If neither has any tests, it looks for a text file of [examples](#examples-of-a-program), `test_trip.txt` or `trip_test.txt`, and runs the program once for each one.
  The shell says which file it used, and the current file stays open.
  If the current file has the examples, Test runs the program that they are for.
  For each one that fails, there is a link to the line in the test or example, and then the reason.
  (An example has a reason only if the two lines don't make it clear.)
- **Saving:** a file is saved when the student saves or runs it, and not as they type.
  - An asterisk after the name in a tab means that the file has unsaved changes.
    Undoing them all removes it.
  - `Ctrl+S` saves the current file, and so does **Save file** in the file's ⋮ menu, or in the ☰ menu on a phone.
  - Run, Test, and Debug first save every file in the workspace, since a program can import another file.
    So does **Download workspace (.zip)**, so that nobody submits an old version.
    Code typed in the shell doesn't save anything, and uses what was saved.
  - Closing the tab of a file with unsaved changes asks whether to save them.
  - The browser also keeps a safety copy of the unsaved text, so leaving the page or switching workspaces doesn't ask, and the text is there on coming back, with its asterisk.
  - A backup has only saved files, so the Your data page says if any have unsaved changes.
- **Syncing:** if the student is signed in with Google, saved files are synced with other devices (see [sync.md](sync.md)).
  If a file changed on two devices, both versions are kept, and a line under the toolbar names the copy until the student clicks **OK**.
- **Reopening the page** also restores the workspace, tabs, cursors, layout of the panes, and shell history, but not the variables or the shell's output.
  If the browser can't store the work, a message under the toolbar says why, and closing the page or switching workspaces asks first.
- **Panes:** Files, Globals, and Shell can each be on the left or right of the editor, or below it.
  Dragging a pane's title moves it, and the places where it can go are outlined.
  The dots beside the title open a menu that does the same, for the keyboard.
  Panes on the same side share its height, and those below the editor are side by side.
  Locals stays with Globals.
- **Sizes:** dragging a divider changes the size of what is beside it.
  The arrows in the middle of a divider hide everything on that side, and bring it back.
  The divider below the editor can go down, which hides what is there, or up, which hides the editor, so the shell can fill the window.
  Running a program or its tests shows the shell again, and opening a file shows the editor.
  Moving a pane to another side returns both sides to their usual sizes.
  On a phone, the panes can't be moved, and Files and Globals are in the ☰ menu, with Help, each with an icon.
  They open over the editor, and a tap outside closes them.
- **The account menu** is the same as on the other pages (see [design.md](design.md#how-it-works-for-students)), with one more item: **Reset layout**, which returns the panes to their original places and sizes, and shows any that are hidden.
- **Help** (the **?** button, or in the ☰ menu on a phone) has a short introduction, and then topics that open with a click: keyboard and mouse, files and workspaces, using the shell, testing and debugging, and the main differences from Python.
  They start closed so that the rest fits on a phone with little scrolling, since the shortcuts are no use there.
  Below them is where the files are saved, and that they can be backed up or moved on the Your data page (see [design.md](design.md#how-it-works-for-students)).
- **Indy**, in the corner, goes back to PyTrail's start page.

## Examples of a program

Before students learn about functions, they can't write tests in Python.
They can test a program that uses `input()` and `print()` with a text file, such as `test_trip.txt` for `trip.py`.
It looks like the shell when the program runs, with what the user types in double brackets:

```text
# A short trip
Miles: [[120]]
Speed: [[60]]
Hours: 2.0

# Not moving
Miles: [[10]]
Speed: [[0]]
Please enter a speed above 0.
```

- Each example starts with a title, a line that starts with `#` and a space.
  A title with nothing under it is a comment.
- The program runs from the beginning for each example, with its input from the example.
  Everything that the shell would show is compared, including the prompts.
  Spaces at the end of a line, and blank lines at the end, don't matter.
- An example fails if the program crashes, or asks for more input than the example has.
- A line of output can't start with `#` and a space, or have a list of lists at the end (Ex: `[[1, 2], [3, 4]]`), since those would look like a title and input.
- The editor shows the titles and the input in color, but only in files with these names, since other text files are data.

## For teachers

- **Files are only in that browser, on that computer,** unless the student [signs in with Google](sync.md).
  Students should download their work to submit it or keep it, and can use Download backup and Upload backup, on the Your data page, to move it to another browser.
  Clearing the browser's data, or closing a private window, erases it.
  Lab computers may do this when a student logs out.
- **There is no exam mode.** Students can see their other workspaces, the levels, and the rest of the web, so an exam needs its own proctoring, such as screen recording.
- **It needs the internet** to load, since Skulpt, CodeMirror, and the fonts come from CDNs.
  Once everything has loaded, programs run in the browser without it.
- **IDE work isn't graded or tracked.** It's separate from the levels' progress, isn't in the progress file, and is kept when a student erases only the level progress.
  That includes the [labs](labs.md).

## What it can't do

Python runs with Skulpt, so some of the language is missing or different (see [Python in the browser](internals.md#python-in-the-browser)):

- There is no `match`, `:=`, `nonlocal`, or `eval()`.
  Nor is there `{**a}` for dictionaries (`a | b` works), `f"{x=}"`, `f"{n:_}"`, or an f-string with its own kind of quotes inside the braces.
  The error says so, and usually what to use instead.
- `super()` works only in a method whose first parameter is named `self`, so not in a class method (`cls`).
- Only some modules are available.
  Missing ones include `dataclasses` and `os`, and any that could reach the page or the internet, such as `turtle` and `urllib`.
- `datetime` can't read a date from text, with `strptime()` or `fromisoformat()`.
- `typing` has only names for hints, which nothing checks.
  It doesn't have `NamedTuple`, `TypedDict`, or `Protocol`.
- `statistics` has only averages (Ex: `mean`, `median`, `mode`) and measures of spread (Ex: `stdev`, `variance`).
- `sys.stderr` prints in the same place as `print()`, and looks the same.
- `pytest` has only `approx`, `raises`, `fail`, and `mark.parametrize`.
  The only fixture is `capsys`, with `readouterr()`, so that tests can check what a function prints.
  If the function calls `input()`, the shell shows the output too.
- The last digit of some `math` functions, such as `log10()` and `sin()`, can be different, because the browser calculates them.
- A few of the less common error messages have other wording than Python's, and there are no "Did you mean" suggestions.
- `help()` shows a signature and docstring, but its wording isn't always the same as in Python.
  For a class, it leaves out the methods that every class has.
- Names of variables and functions can't have accented letters (`café = 1`), though strings can.
- `random.seed()` with a string gives a different sequence of numbers than in Python.
  With a number, it's the same.
- Step goes into `__str__()` and `__repr__()` for `print()`, `str()`, `repr()`, and f-strings, but not for the values in a list or other container (Ex: `print([a, b])`).
  It doesn't go into `__eq__()` and other methods that Python calls for an operator or a built-in, a function that `sorted()` calls (`key=`), or the body of a class.
  It runs them all at once.
  It also doesn't stop at an `except` line, only at the lines inside, and it stops only once at a line with `with` or a list comprehension.
  Generators don't show what they return, and neither does a `lambda`.
- After `except ValueError as error:`, the variable `error` still exists.
  Python deletes it.
- One huge operation, such as `"x" * 10**9`, can freeze the page.
  The files are saved before each run.
- Opening a file again shows what was written to it, even if it hasn't been closed.
  In Python, the text may be missing.
- Files total at most about 2 MB, so they can't use up the space that the levels' progress needs.

## Design decisions

These were settled by the author (Chris Mayfield) while it was built.
The plans are in [plan05.md](../plans/plan05.md) and, for the debugger, [plan07.md](../plans/plan07.md).

- **A debugger with one kind of step:** no breakpoints, step over, step out, watch expressions, or call stack, so a beginner can run code one line at a time without learning what they mean.
- **Simple on purpose:** no folders, packages, turtle graphics, find and replace, or linting.
- **Workspaces are flat,** so every import is a file in the same list.
- **Run, Test, and Debug are about the current file,** so it's always clear which code ran.
  Test can use the tests in another file, but only one with a matching name, and it says so.
- **The pane is called Globals,** not Variables, because it lists functions and imports too, and Locals is separate.
- **No duplicate controls:** each action has one button.
  New, Open, and the workspace menu are in the Files pane, since they're about files.
  That also leaves room for the toolbar to fit on one row of a phone.
- **Run and Stop are one button,** since only one of them is useful at a time, and so are Debug and Step.
  Just after its label changes, a button ignores clicks, so that a double click on Run doesn't stop the program, and one Step too many doesn't start over.
  The label doesn't change for code that ends within 0.1 seconds, so that it doesn't flicker.
- **One button is filled:** the one that a student most likely wants next, which is Run, or Stop while a program runs, or Step while debugging.
  The others have only a colored icon, or on a phone, no icon.
  Run, Test, and Stop are green, yellow, and red, as in a traffic light.
  Debug is purple, PyTrail's own color.
  Step is blue, to look different from the rest, and so are the values that it changes, since yellow marks the current line.
  The color is never the only clue, since each button has a label.
- **The editor and shell stand out from the panes beside them:** they're white next to off-white, or in the dark theme, darker.
- **One program at a time:** students stop a program before they start another one or edit the code.
  Otherwise, a key pressed by accident would end a program that is waiting for input, and the code on the screen might not be the code that is running.
  While debugging, the highlighted line would also be wrong after an edit.
- **`Shift+F5` stops a program,** as in VS Code.
  When nothing is running, it does nothing, since the browser would reload the page.
  `Ctrl+C` works too, as in a terminal, because many Chromebooks have no function keys.
- **Arrows on the dividers,** as in Overleaf, instead of buttons to maximize and restore: one kind of button hides any pane, and it stays where the pane was.
- **The editor stays in the middle,** and the other panes move around it, since Chromebooks have more room beside the code than below it.
  Nothing goes above the editor, where it would separate the code from the buttons that run it.
- **Reset, not Clear:** an empty shell with old variables still in it would be confusing.
  Stop doesn't reset anything, so that students can look at the variables after they stop an infinite loop.
- **Files are saved on purpose,** as in Thonny and most other editors, so a mistake such as replacing a whole file with a space isn't saved until the student saves or runs it.
  Version 2.1 and earlier saved everything as it was typed.
  The safety copy is there because a warning isn't enough: phones often skip it, and a tab that is discarded never shows one.
  There is no Save button, to leave room on the toolbar.
- **Nothing is overwritten without asking,** including files opened from the computer.
  If syncing finds two versions of a file, it keeps both instead of asking.
