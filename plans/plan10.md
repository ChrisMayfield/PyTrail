# PyTrail: plan to add labs, and retire Chapter 20 (1.13)

**Status:** finished, and released as 1.13.0 on December 29, 2026. Part of the
[roadmap to 2.0](../TODO.md#roadmap-to-20). These things changed along the way:

- Labs are also in the Levels panel and on each level's page, as blue tiles after the numbers of the levels, and the
  search finds them.
- A lab's workspace has the lab's id as its name (Ex: `road-trip`, or `road-trip-2` if that is taken), and a "Lab" label
  in the menu.
- The Dice game rolls until the total reaches a goal, not until the player stops, so that tests can check it. For that
  lab, the IDE's tests now support `capsys`, the first of pytest's fixtures that they have.
- Test also works while a file of examples is open.
- The section about what the tests leave out is called "Write your own tests".
- Two facts were only in Chapter 20: repeating a list, and the error from using an index with a set. They moved to
  `list-functions` and `set-basics`.

## Context

The levels practice one idea at a time, in a few lines. Nothing in PyTrail asks students to put the ideas together in a
whole program. Chapter 20 (Final review) comes closest, but its problems are still one short function each.

Version 1.13 adds labs, which are longer programs that students write in the IDE. They are cumulative and don't say
which tools to use, so they replace Chapter 20.

They are for students who want to learn, whether on their own or in a course. An instructor could also use one in class.

## Decisions

| Topic | Decision |
| --- | --- |
| Name | Labs. It's short, like the names of the other folders, and many CS1 courses use the word for programs like these. |
| Number | About 8: one after Chapter 2, and then every 2 or 3 chapters, wherever a chapter makes sense to end with one. |
| Length | About what a student can write in one or two class periods. The later labs can be longer programs. |
| Instructions | A page in the app, written in Markdown and formatted like a level. The IDE opens in another tab, so that the two can be side by side. |
| Checking | The IDE's Test button. From Chapter 5 on, a lab has a file of tests. Before that, it has examples of what the program should print, since students haven't seen functions yet. |
| What the tests cover | The basic requirements, not everything. The instructions encourage students to write their own tests, and say what to look for. |
| Credit | None from PyTrail. A course that wants to grade a lab can have students submit it to Gradescope, with an autograder of its own that tests more. The app doesn't track labs, not even with a check mark for passing the tests, since students can edit the tests. The progress file, `FORMAT`, and the autograder's scoring don't change. |
| Solutions | Public, in this repository, like the levels'. Hiding them wouldn't stop anyone, since AI can solve any of these problems. |
| Chapter 20 | All 7 levels are retired. Three of its problems become parts of labs. |
| Number of levels | 143, until 2.0 adds more. |

## The labs

| After chapter | Lab | What the student writes | Main tools |
| --- | --- | --- | --- |
| 2 Input, output | Road trip | a program that reads the miles, miles per gallon, and price of gas, and prints the gallons and cost | `input()`, `float()`, f-strings, `math` |
| 4 Decisions | Campground | a program that computes the bill from several rules, such as weekend prices, extra people, and a free night each week | `if`, `elif`, logical operators, `//`, `%` |
| 6 Tuples | What day is tomorrow? | functions for leap years, the days in a month, and the next date as a tuple | functions that call each other, returning tuples |
| 8 Changing lists | Step counter | functions for a list of daily steps: the best day, the days to reach a goal, and the longest streak | loops, accumulators, changing a list |
| 11 Strings | Secret messages | a Caesar cipher, and tests of their own for it | type hints, `ord()`, `chr()`, building strings, `assert` |
| 14 Sets | Dice game | functions that score five dice, and a game that rolls until the player stops | tallies, sets, `while`, `random` |
| 16 File I/O | Sign-up sheet | a program that reads a messy file, skips bad lines, fixes the names, and writes a clean file | files, `try`, `split()`, slicing |
| 19 Nested data | Bike share | a report from a CSV file of rides and a JSON file of stations | dictionaries, comprehensions, nested data |

- **From Chapter 20:** `review-days-to-goal` goes in Step counter, `review-capitalize` in Sign-up sheet, and
  `review-busiest-day` in Bike share.
- **Rules:** each lab uses only what is taught by then, like the levels. It has several parts, from easy to hard,
  so that a student can test each one before going on. The instructions say what to do, but not which tools to use.
- **Tests:** the ones that come with it check each part with ordinary cases, enough to show that the basic requirements
  are met. The instructions end with a section, **Test it yourself**, about what they don't check (Ex: "What if the
  steps never reach the goal?"). The requirements themselves are complete, so that hidden tests are never a surprise.
- **New problems:** none of these is a CS 149 homework, programming assignment, or quiz problem, so students there get
  more practice instead of a repeat. (A word-guessing game, ticket prices, and a parking garage were dropped for that
  reason.)
- **The list can change** as they are written. If a chapter turns out to need its own, add one.

## How it works for students

- **Finding them:** in the toolbox, each lab is a card after the last chapter that it needs, with its title and
  a sentence about it. Finishing the last level of that chapter also links to
  it. Labs are optional, and never locked. They aren't printed with the toolbox.
- **Its page** has the instructions, which look like a level's, and a button, **Open in the IDE**. It's one column, so
  that it can be read in a narrow window beside the IDE.
- **Opening it:** the button opens the IDE in a new tab, or returns to the one that it opened before. The IDE makes a
  workspace named for the lab, with the starter code and the tests or examples. Using the button again returns to
  that workspace. It puts back any of the files that are missing, but never replaces one.
- **Going back:** in a lab's workspace, the Files pane has a link to its instructions, for a student who comes
  back to the IDE later.
- **Starting over:** delete the workspace, and use the button again.
- **Test finds the tests:** if the current file has none, Test looks for `test_steps.py` or `steps_test.py` for
  `steps.py`, and then for a file of examples, `test_steps.txt` or `steps_test.txt`. The current file stays open.
- **Test with examples:** Test runs the program once for each example. Each one passes or fails like a test. If it
  fails, the shell shows the first line that is different, and what it should be.
- **When all of them pass,** the shell says that the program meets the basic requirements, and suggests
  writing more tests. It doesn't say that the program is correct.
- **Writing more tests:** students can add to the file of tests or examples, or make their own.
- **Submitting it,** if a course asks for that: download the file from the IDE, as for any other program.

### Examples of a program

An examples file, such as `test_road_trip.txt`, looks like the shell when the program runs, with what the user types
in double brackets:

```text
# A short trip
Miles: [[120]]
Miles per gallon: [[30]]
Price per gallon: [[3.50]]
Gallons: 4.0
Cost: $14.00
```

- The program gets each input in turn, and what the shell would show is compared with the example, line by line. Spaces
  at the end of a line are ignored.
- A program that asks for more input than the example has fails, and the message says so.
- Teachers and students can write these files too, so `docs/ide.md` describes them.

### Why not doctest

Python's `doctest` module was considered for these examples, since it's a standard way to test. It doesn't fit programs
that use `input()`:

- **It can't type.** An example can't say what the user enters. If the input is sent some other way, it doesn't appear
  in the output, so a session that looks like `Miles: 120` would have to be written as `Miles: Miles per gallon: `, with
  all of the prompts on one line.
- **It tests expressions,** not programs. To test a whole program, the example would have to import it, which students
  haven't seen by Chapter 2.
- **Skulpt doesn't have it.** Its `doctest` only raises `NotImplementedError`, and so do four of the modules that
  `doctest` needs, so we would write our own version, and a lesson or two about it.

It does fit functions, where the examples go in the docstring, so it's listed in
[TODO.md](../TODO.md#possible-future-topics) as a possible topic after 2.0.

Checking the final values of variables, the other thing that `doctest` could do, is left out. The instructions would
have to say what to name each variable, and what the program prints already depends on them.

## Implementation

**`labs/`** is a new folder, with a folder for each lab (Ex: `labs/road-trip/`), named for its id:

- `lab.md`: the title, the `after:` chapter's id, the sentence for the card, and the instructions, in the same
  Markdown as the levels.
- `files/`: what the student gets, exactly as they get it.
- `solution/`: the finished versions of the files that students change.
- `wrong/`: a few versions that don't meet the basic requirements, each of which must fail.

**`build.py`** checks these and writes `app/labs.js`, which both pages load. The IDE doesn't load `levels.js`,
which is over 300 KB. The new file is added to `STAMPED`.

**`app/session.js`:** `examples(name, list, onTest)` runs the program once for each example, as `__main__`, with its
input taken from the example and its output captured. It reports each result as `test()` does.

**`app/ide.js`**
- `ide.html#road-trip` opens a lab, when the page loads or when the hash changes in a tab that is already open.
  Then the hash is removed, so that a reload doesn't do it again. It uses `switchTo()`, which stops a running program
  and saves.
- The links between the pages have a named `target`, so that each one returns to the same tab instead of opening more.
- The workspace has a `lab` field with the id, beside its `id` and `name` in `pytrail-ide`. If none has it (Ex:
  after uploading a zip file in another browser), a workspace with the same name and at least one of the files is used.
  If the name is taken by something else, the new one ends in "(2)". Saved workspaces without the field still work, so
  the IDE's `FORMAT` doesn't change.
- `testFile()` chooses between tests and examples. When every test in the lab's own test or examples file passes,
  and there are at least as many as it came with, the shell suggests writing more tests. Nothing is saved.

**`app/app.js`, `app/style.css`:** a page for each lab (`#/lab/road-trip`), the cards in the toolbox, the link
after a chapter, and a sentence on the start page.

**Chapter 20**
- Move its levels to `docs/archive.md`, mark them `retired` in `released.txt`, and delete `levels/20-review.md`. Say
  where each problem went.
- Students keep what they did, since records of levels that don't exist are ignored. Test a saved progress and a
  progress file from 1.12, including when the current level is in Chapter 20.
- The default total becomes 179 points (143 and 36). An old `settings.json` that lists `review` or its levels needs an
  edit, so `docs/grading.md` says so.
- Update the counts of 150 levels and 20 chapters. The limit in `CLAUDE.md` and `docs/design.md` stays at 150.

**Tests**
- `test_labs.py`: every solution passes in real Python (with pytest, or by running the examples) and in Skulpt. The
  starter code and each wrong version fail in both. Every file in `solution/` and
  `wrong/` replaces one in `files/`.
- `test_ide.py`: `examples()` with too much and too little input, prompts, an error, and an infinite loop that is
  stopped.
- `check_ide.mjs`: open a lab, solve it, open it again with changed, missing, and renamed files, and with its name
  already taken. `check_browser.mjs`: the pages and the cards.

**Docs:** a new page, `labs.md`, listed in `docs/README.md`. It says how to write one, and for teachers, how to grade
one: the names of the files and functions to test, what the tests that come with it leave out, and where the solutions
are. Also `ide.md`, `design.md`, `internals.md`, `development.md`, `objectives.md` (the last section, and planning a
larger program), `grading.md`, `archive.md`, `README.md`, `CLAUDE.md`, `CHANGELOG.md`, and `TODO.md`.

## Commits

Each one is reviewed before it's committed, on `main`.

1. **Plan:** this file, and the decisions in `TODO.md`. Plans 1 to 9 are renamed with two digits (Ex: `plan01.md`), so
   that they sort in order.
2. **Colors of the IDE:** in the light theme, the editor and shell become white, and the panes beside them off-white.
   The dark theme already has this emphasis, so it doesn't change.
3. **Test a program with examples,** in the IDE. It's useful without the labs.
4. **Labs,** with Road trip and Step counter, one of each kind.
5. **Three more:** Campground, What day is tomorrow?, and Secret messages.
6. **The last three:** Dice game, Sign-up sheet, and Bike share.
7. **Retire Chapter 20.**
8. **Release 1.13.0:** the changelog, `TODO.md`, and this plan's status.

Nothing is pushed until Chris says so, after all of these commits.

## Left out

- Points for labs, listing them in the progress file, or autograders for them.
- Solutions in the app. They are in the repository, for teachers and anyone who looks.
- `doctest`, and checking the values of variables (see [Why not doctest](#why-not-doctest)).
- Showing the instructions inside the IDE, since they have a tab of their own.
- Labs for the chapters that are new in 2.0, which come with those chapters.

## Verification

- `python build.py`, `pytest`, `ruff check .`, `node tests/check_browser.mjs`, `node tests/check_ide.mjs`, and the
  scripts in `~/pytrail-hw`, since `session.js` changes.
- By hand: do each lab from its instructions alone, without looking at the solution, and at least one on a phone. Check
  that a student could finish it in one or two class periods.
