# Python Refresher: design

How the app works for students, and the decisions behind it.

## How it works for students

- **Start page:** students enter their name and JMU eID (optional here, but required to download the
  progress file), then continue where they left off.
- **Levels:** the lesson and its vocabulary are on the left; the task is on the right. There are five
  types of levels (counts as of now):

  | Type | Count | The student... |
  | --- | --- | --- |
  | Write | 66 | writes a line or a few lines of code, which is run and checked |
  | Predict | 34 | reads code and types its output, or the value of each of several expressions |
  | Choose | 13 | picks one answer to each of several multiple-choice questions |
  | Click | 6 | clicks the parts of some code that match a term (Ex: every *argument*) |
  | Fill | 6 | fills in the blanks in some code |

- **Feedback:** wrong answers get specific messages, such as the name and line of a Python error followed
  by a plain-language hint, the result of a failed check ("`double(4)` should be 8, but it is 6"), which
  Predict items are wrong, or which blanks are wrong.
- **Hint** is always available. **Show me** appears after three *different* wrong answers; it reveals an
  answer, which the student must still enter themselves, and the level is then recorded as *shown* rather
  than *solved*. Once a level is finished, Show me can be used freely without changing the record.
- **Attempts:** each Check counts as an attempt, except checking the same answer as the attempt just
  before it (an accidental double submit).
- **Toolbox:** finished levels add their code example and vocabulary to the toolbox page, which can be
  printed. A chapter is a "drawer" that fills as its levels are finished.
- **Progress** shows the student's totals and active time, downloads the progress file, and loads a
  progress file on another computer (levels finished on either one are kept).
- **Keyboard:** `Ctrl+Enter` checks; `[` and `]` go to the previous and next level. `Enter` checks in a
  one-line editor or a blank, and moves to the next empty box (or checks) in a list of Predict items.
- **Indy**, a small green snake (named for indentation), appears in the success messages and the logo.

## Design decisions

These were settled with the course coordinator during development:

- **Name:** "Python Refresher" says that students are coming back to material, not starting from scratch,
  and it isn't a package name on PyPI. The id `python-refresher` is used for storage, the progress file,
  and the autograder.
- **Scope:** the levels review the whole course (Weeks 2–12), not just the first half, so the app is
  useful throughout the semester and before the final. Week 1 is a tools week, so it has no chapter; Week 7
  pairs the VS Code setup with type hints and testing, which each have a chapter. There is no fixed number of levels; more can be added where they're needed.
- **Course objectives first:** levels follow [`claude/learning-objectives.md`](../../../claude/learning-objectives.md)
  and general CS1 practice, not only the materials in this repository, since other instructors keep
  materials elsewhere. Each chapter uses only the constructs taught by its week (see
  [Matching the course](levels.md#matching-the-course)).
- **Vocabulary matters:** task wording follows exam wording ("Write a function named `x` that takes ...
  and returns ..."), and each level defines its new terms.
- **Skulpt, not Pyodide:** Skulpt is what students meet on the computer quizzes, it loads quickly, and it
  stops infinite loops without reloading the page. Its gaps are covered by the app (see
  [Python in the browser](internals.md#python-in-the-browser)).
- **Colors:** JMU purple marks the task and the student's answers (the task box, Check, selections, the
  current level); JMU gold marks help and rewards (Hint, Show me, the toolbox). Everything else is
  neutral. All text has at least 4.5:1 contrast in both light and dark themes (`test_contrast.py`).
- **Grading:** participation credit, so copying isn't a big concern. The autograder reports anything
  unusual about a file but doesn't take points off for it. See [Grading](grading.md).
