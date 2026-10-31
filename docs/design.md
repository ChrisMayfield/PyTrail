# PyTrail: design

How the app works for students, and the decisions behind it.

## How it works for students

- **Start page:** an explanation and one button, "Get started" (or "Continue: *level*" once there is
  progress). It asks for nothing, so no one skips past a form.
- **Name and email:** after a student finishes three levels, the next level they open brings up the Progress
  dialog once, asking for their name and email "so your progress can count toward your course" (and saying
  that anyone not taking a course can just close it). Closing it counts as an answer; after that, the
  message shows only when the student opens Progress with the fields blank, and the Progress button has a
  small dot until both are filled in. Email (not a JMU eID) works for anyone; JMU students are told to use
  their @dukes.jmu.edu address, which the autograder compares with their Gradescope account (treating
  @jmu.edu as the same). Downloading the progress file requires both.
- **Levels:** the lesson and its vocabulary are on the left; the task is on the right. There are five
  types of levels:

  | Type | The student... |
  | --- | --- |
  | Write | writes a line or a few lines of code, which is run and checked |
  | Predict | reads code and types its output, or the value of each of several expressions |
  | Choose | picks one answer to each of several multiple-choice questions |
  | Click | clicks the parts of some code that match a term (Ex: every *argument*) |
  | Fill | fills in the blanks in some code |

- **Feedback:** wrong answers get specific messages, such as the name and line of a Python error followed
  by a plain-language hint, the result of a failed check ("`double(4)` should be 8, but it is 6"), which
  Predict items are wrong, or which blanks are wrong.
- **Hint** is always available. **Show me** appears after three *different* wrong answers; it reveals an
  answer, which the student must still enter themselves, and the level is then recorded as *shown* rather
  than *solved*. Once a level is finished, Show me can be used freely without changing the record.
- **Attempts:** each Check counts as an attempt, except checking the same answer as the attempt just
  before it (an accidental double submit).
- **Toolbox:** finished levels add their code example and vocabulary to the toolbox page. Each chapter is
  a "drawer", collapsed by default so the page reads like a table of contents (with each chapter's intro,
  progress bar, and a badge when it's complete); clicking a chapter opens it. Finished levels are marked
  in gold with a ✓. Printing opens every chapter.
- **Progress** shows the student's totals and active time, downloads the progress file, and loads a
  progress file on another computer, merging it with what is there (for each level, whichever is
  further along is kept). It only loads the student's own file (the same email), unedited (the checksum matches),
  so progress can't be passed from one student to another. Levels taken from a loaded file stay marked
  with their source, so the autograder can point out progress that came from someone else's file, even if
  the email was changed afterward. The app also keeps a history of the email, so levels finished under
  one email still show that if the email is later changed to another. **Reset progress** erases
  everything the app has saved in the browser, after a confirmation that suggests downloading the progress
  file first.
- **Search:** the Levels panel has a search box (also opened with `/`, `s`, or `f`, as on the course
  website). It looks through each level's title, vocabulary, chapter, toolbox example, task, and lesson, and
  ranks a match in a title or vocabulary term above one in a lesson, so `enumerate` or `KeyError` finds the
  level that teaches it. Results show the chapter and an excerpt with the matching words marked.
- **Keyboard:** `Ctrl+Enter` checks; `,` and `.` go to the previous and next level, as on the course website. `Enter` checks in a
  one-line editor or a blank, and moves to the next empty box (or checks) in a list of Predict items.
- **Indy**, a small green snake (named for indentation), appears in the success messages and the logo.

## Design decisions

These were settled with the course coordinator during development:

- **Name:** PyTrail (called Python Refresher while it was built). The levels form a trail through the
  course: students follow it week by week, and come back along it before quizzes and the final. The tagline
  is "Build your Python skills, one level at a time." The id `pytrail` is used for storage, the progress
  file, and the autograder. (A small, unrelated `pytrail` package for movie trailers exists on PyPI; this is
  a web app, not a package, so the two don't collide.)
- **Scope:** the levels review the whole course (Weeks 2–12), so the app is useful all semester and before
  the final, at about 10 levels per week. Week 1 (tools) has no chapter. The number of levels isn't fixed.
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
  neutral. All text has at least 4.5:1 contrast in both light and dark themes (`test_contrast.py`). The
  app follows the system's light or dark setting until the student picks one with the sun/moon button in
  the header, which the browser remembers.
- **Grading:** participation credit, so copying isn't a big concern. The autograder reports anything
  unusual about a file but doesn't take points off for it. See [Grading](grading.md).
