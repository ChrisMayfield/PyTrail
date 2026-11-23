# Changelog

What's new in PyTrail, for students. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the README says how to add to it.

## [Unreleased]

## [1.5.0] - 2026-11-23

### Added

- The autograder's feedback says how many levels of each chapter you finished with Show me.
- New vocabulary: *tab* (in "Escape sequences"), the *`in` operator* (in "Handy list functions"), and
  *off-by-one error* (in "Compare neighbors").

### Changed

- Strings are shown in double quotes, as in your code, in Show me, trace tables, and the messages of
  checks that fail. Single quotes are still accepted, and printed output still looks the way Python
  prints it.
- The instruction above a list of expressions is no longer shown twice.
- Comments in the code examples are spaced the same way throughout.
- "Return or print?" now comes before "Define a function from examples", so reading comes before
  writing.
- Toolbox examples in the Functions chapter are more specific to their levels, and show a global
  variable next to a local one.
- "Write a docstring" has a blank for each parameter's name and type.
- The Tuples chapter explains that the commas make a tuple, and the parentheses are optional.
- Vocabulary moved to the levels that first use it: *membership* to "Sets of values", *infinite loop* to
  "Loop until done", where the loop is infinite on purpose, and *nested loop* to "Count the long words".
  *KeyError* is no longer a vocabulary word, like the other errors.
- Toolbox examples for dictionaries, slices, and files are more specific to their levels, and "Trace a
  while loop" shows a trace table.
- "The most common" says what to look for in the trace table.

## [1.4.0] - 2026-11-07

### Added

- Each level shows its difficulty, with the symbols of hiking trails and ski runs: 🟢 Beginner,
  🟦 Intermediate, ◆ Advanced, and ◆◆ Expert.
- A new start page, with a trail up a mountain, how PyTrail works, what the difficulty ratings mean, and
  where to get help.
- **Clear my answers** in each chapter of the Toolbox, which empties that chapter's answer boxes but keeps
  your record of the levels you finished.
- **Expand all** and **Collapse all** in the Toolbox.
- Searching the vocabulary shows the definition, and each word leads to the level that teaches it, from
  the search and from the Toolbox.
- A "What's new" page (this one).
- Two levels: *Letters as numbers* (`ord` and `chr`) and *Nothing to return* (`is None`).

### Changed

- **Show me** now finishes the level, counting as half credit, so you don't have to copy the answer in.
  Click it again to hide the answer.
- A Click level counts one attempt for the whole task, plus one for each wrong click, so a correct click
  never counts against you.
- In Chapters 10, 11, 13, 15, 16, and 18, the levels that read or fill in code now come before the levels
  that write code on the same idea.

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

- Chapters 9–20 were revised after a review on a phone: clearer lessons, new examples, and fewer
  surprises in the checks.
- Write levels that ask for a function give you its first line (the `def` line with type hints), except
  where writing that line is the point of the level.

### Removed

- *A while loop over indexes*, since a for loop does that job better.

## [1.2.1] - 2026-11-07

### Fixed

- Loading a progress file brings back your answers, not just your record, and the totals update right away.
- Your name and email are saved when you leave a field or close the dialog, and changing the email warns
  you first.
- Every level has a **Clear** button, since selecting all the code and deleting it doesn't work on some
  phones.
- Returning `True` from an `if` and `False` otherwise gets a note: return the condition itself.
- Printed lists in double quotes get a note that Python prints strings in a list with single quotes.

## [1.2.0] - 2026-11-02

### Changed

- Chapters 1–8 were revised after a review on a phone: clearer wording, each word used in one sense, terms
  in bold only where they are defined, and links to the official Python documentation.
- *Boolean expressions* is now two levels, *Comparison operators* and *Logical operators*, and *Ranges* is
  now *Ranges* and *Number the elements*.
- Reset progress asks you to type "erase" instead of clicking twice.

### Removed

- *Copy before you change* and the review level *Keep the odd numbers*, to stay at 150 levels.

### Fixed

- Lines above and below the code editor on phones, long choices that widened the page, and inline code in
  the dark theme.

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
- After three levels, PyTrail asks once for your name and email, so your progress can count toward a
  course.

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

- The first version, as the Python Refresher: 118 levels in 17 chapters, each with a short lesson and a
  task to write, predict, click, choose, or fill in.
- The Toolbox, a reference page of everything you've practiced.
- A progress file to submit for credit.
