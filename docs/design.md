# PyTrail: design

How the app works for students, and the decisions behind it.

## How it works for students

- **Start page:** a banner of a mountain whose trail climbs past the four difficulty signs, with one button, "Get started" (or "Continue: *level*" once there is progress).
  Below it come a sentence about PyTrail and three sections: how a level works (learn, practice, collect), the trail ratings, and notes on hints, saving progress, the IDE and labs, and keyboard shortcuts.
  It asks for nothing, so no one skips past a form.
- **Account menu:** a round button at the right end of the header, on every page, with Your data, What's new, and light or dark mode (and in the IDE, Reset layout), each with an icon.
  It also has Sign in with Google, or for a student who is signed in, the account, Sign out, and whether syncing needs attention (see [sync.md](sync.md#how-it-works-for-students)).
  The button then shows the account's picture, or a filled icon if it has none, and the outline is only for a student who isn't signed in.
- **A reminder:** after a student finishes three levels, the next level they open brings up a message, once, which says that their work is saved only in this browser, and where to download a backup or sign in.
  For students taking a course, it has the name and email fields, so that they are entered early without leaving the level.
  It doesn't show if they have been to that page already.
- **Name and email:** both are optional, and are on the Your data page, under "Submit to a course".
  **Download progress** asks for what is missing, in a dialog with the same fields, since the instructor may not be able to tell whose file it is, but the file can be downloaded without them.
  **Download backup** doesn't ask, since it's also for people who aren't in a course, but a gold note says what is missing, with a link to the field.
  Gold means something to notice, and red means an error.
  The wording fits any school: students are asked for the address that their course uses, which the autograder compares with their Gradescope account.
  Both are saved when a field or the page is left (the email only once it looks valid or is emptied), so the email's history has no half-typed addresses, and a green "✓ Saved" confirms it.
  Changing an email that already has finished levels shows a warning: the instructor will see the change.
  Emptying the field removes the email (for anyone who doesn't want it saved), with a warning that the instructor can't tell whose file it is without one, and that erasing the level progress also erases the emails the browser remembers.
- **Levels:** the lesson and its vocabulary are on the left; the task is on the right.
  There are six types of levels:

  | Type | The student... |
  | --- | --- |
  | Write | writes a line or a few lines of code, which is run and checked |
  | Predict | reads code and types its output, the value of each of several expressions, or the values in a trace table of a loop |
  | Choose | picks one answer to each of several multiple-choice questions |
  | Click | clicks the parts of some code that match a term (Ex: every *argument*) |
  | Fill | fills in the blanks in some code |
  | Arrange | puts lines of code in order and indents them (a Parsons problem); the program is run and checked |

  Each level shows its difficulty on the right of its title ("Difficulty: ◆"), with the symbols of ski trails, which the start page explains; the name is the symbol's tooltip, and the Levels panel shows it in each level's tooltip.
  See [levels.md](levels.md#difficulty) for how levels are rated, and [labs.md](labs.md#difficulty) for the labs.

- **Arrange levels** have two lists: "Your program", with line numbers and any starter code at the top, and "Lines to use", which says how many are extra.
  Clicking or tapping a line adds it after the selected line, or at the end, indented as the editor would (one more after a colon), and selects it.
  Buttons move the selected line up or down, indent it less or more, or take it out.
  With the keyboard, `Tab` and the up and down arrows go from line to line, `Enter` adds or selects one, the arrows then move and indent it, `Delete` takes it out, and `Esc` ends the selection.
  Faint guides show which lines are in the same block.
  An error marks its line in red, and the hint says what is wrong with its place or indentation (Ex: "Line 2 ends in a colon, so the line after it must be indented more").
  Each function after the first has space above it (except a class's first method), but not a line number, so students don't place blank lines.
  A check with more lines left over than the extra ones isn't an attempt.
  With a mouse, lines can also be dragged into the program, within it, and back out, and a bar shows where the line will go.
  A new line is indented as if it were clicked, and dragging it left or right in the program changes that.
  `Esc` cancels a drag.
- **Focus:** a new level puts the cursor in its answer box, so the student can start typing, unless the box is below the screen (on a phone, where the lesson comes first); focusing it there would scroll past the lesson and open the keyboard.
- **Chapters:** the first level of each chapter has a "New chapter" banner above the lesson, with the chapter's introduction.
  Coming from the chapter before it, the banner also says either that every level of that chapter is finished or how many are left.
  Finishing the last unfinished level of a chapter sets off a burst of confetti (skipped when the system asks for reduced motion).
- **Feedback:** wrong answers get specific messages, such as the name and line of a Python error followed by a plain-language hint, the result of a failed check ("`double(4)` should be 8, but it is 6"), which Predict items are wrong, or which blanks are wrong.
- **Clear:** every level has a Clear button, which empties the answer (a Write level goes back to its starter code; a Click level unclicks only the current step) and then becomes Undo clear until the answer is changed or checked.
  It's also the way to empty the code editor on Android phones, where Chrome's "Select all" doesn't select the code (see [internals.md](internals.md#inside-the-app)).
- **Hint** is always available.
  **Show me** appears after three *different* wrong answers.
  It reveals an answer (a Click level's for every step), and a second click hides it.
  The first time, it also finishes the level, recorded as *shown* rather than *solved*, so the student needn't copy the answer in for credit; the feedback suggests coming back later to try it from memory.
  Once a level is finished, Show me can be used freely without changing the record.
- **Attempts:** each Check counts as an attempt, except checking the same answer as the attempt just before it (an accidental double submit).
  A Click level counts attempts for the whole task: a correct step isn't an attempt, but a wrong step is, and so is the check that finishes the last step.
- **Toolbox:** its main button, **Keep going**, opens the first unfinished level.
  When every level is finished, it opens a random one to review instead.
  Finished levels add their code example and vocabulary to the toolbox page.
  Each chapter is a "drawer", collapsed by default so the page reads like a table of contents (with each chapter's intro, progress bar, and a badge when it's complete); clicking a chapter opens it, and Expand all and Collapse all open or close every chapter.
  Finished levels are marked in gold with a ✓.
  The examples are in two columns at most (one on a phone), so that long lines have room.
  Printing opens every chapter, with the code in a smaller font, and an example with a line longer than `WIDE_TOOL` (40 characters) spans both columns, so that no line wraps on letter or A4 paper.
  Each term in a drawer's glossary links to the level that defines it.
  A drawer whose levels have saved answers ends with **Clear my answers…**, which asks first, and then erases those answers (so the chapter can be worked through again) but keeps the levels' records and credit.
- **Your data** is a page with everything about the student's work in one place.
  Like What's new, it has a small **← Back** button beside the title, which goes to where the student was, such as a level or the IDE.
  - A list, closed at first, of exactly what PyTrail saves, and then totals for the levels (with active time, and a note that they don't include labs) and for the IDE.
    Both sets of totals end with the size of the saved data.
  - **Signing in with Google,** to sync with other devices (see [sync.md](sync.md)).
  - **Submit to a course:** the name, the email, and **Download progress**.
  - **Back up or move:** **Download backup** saves `pytrail-backup.zip`, with the progress file and a folder for each of the IDE's workspaces.
    **Upload backup** takes that file, a progress file, the zip of one workspace, or any other zip of text files (each folder is a workspace), and merges it with what is there.
    For each level, whichever record is further along is kept, and each level's answer comes along too (from the file's `draft`, or for an older file its last attempt), so the levels look the same on the new computer.
    Files in the IDE are added, after asking if any would replace a different version.
    Everything is checked before anything is saved, so a file that is refused or canceled changes nothing.
    A progress file must not have been edited (the checksum must match).
    If its email is different from the one in this browser, PyTrail says whose it is and asks first, since students may have more than one address.
    It also asks if the file has no name or no email, in case the student forgot to enter them before downloading it.
    Levels taken from a file stay marked with their source, and the app keeps a history of the email, so the autograder can point out work that came from someone else even if the email was changed (see [grading.md](grading.md)).
    If this browser has no email, the file's name and email are filled in.
  - **Start over:** one **Erase** button, with a checkbox for each thing it can erase: level progress, IDE files (with the Trash), the IDE's layout, and preferences (the light/dark choice).
    So a student can start from a clean slate, or keep some of it.
    None are checked at first, and it asks the student to type `erase`, so that a stray click or tap can't erase anything.
- "Download" and "Upload" are the words for files everywhere, including the autograder's feedback, never "Load" or "Save".
- **Search:** the Levels panel has a search box, which has the focus when the panel opens (except on touch screens, where it would open the keyboard).
  It looks through each level's title, vocabulary, chapter, toolbox example, task, vocabulary meanings, and lesson, and ranks a match in a title or vocabulary term above one in a lesson, so `enumerate` or `tally` finds the level that teaches it.
  Results show the chapter and an excerpt with the matching words marked.
  A search that matches a vocabulary term shows the term first, with its meaning and a link to the level that defines it: the whole term, a whole word of it ("if" finds *if statement*), or once the search has 3 letters, the start of any word ("hint" finds *type hint*).
  It shows at most 3, best first, and says how many more there are.
  It looks through the labs, too: their titles, summaries, and instructions.
- **IDE:** a button in the header, and a note on the start page, open the IDE, a separate page for writing whole programs (see [ide.md](ide.md)).
  Its name and Indy link back to the start page.
- **Labs:** longer programs to write in the IDE, after some of the chapters.
  Each has a page of instructions.
  [labs.md](labs.md#how-it-works-for-students) says how students find and use them.
- **Keyboard:** `Ctrl+Enter` checks; `,` and `.` go to the previous and next level or lab, as on the course website (`Alt+,` and `Alt+.` while typing); `/` opens the search (`Alt+/` while typing).
  `Enter` checks in a one-line editor or a blank, and moves to the next empty box (or checks) in a list of Predict items or a trace table.
- **Links** within PyTrail stay in the same tab, including to and from the IDE, so that the Back button works.
  The exception is a lab, whose instructions and workspace are in two connected tabs, so that students can see both.
  Links to other websites open a new tab, and are marked with ↗.
- **Footer:** only the start page and "What's new" have one, with the author's name, linked to the author's web page, so visitors know whom to contact, and links to the GitHub repository and the privacy page.
  Google requires the privacy link on the start page, and the Your data page has one too.
  Both pages also show the version, which on the start page is under the title, beside a link to What's new.
- **Indy**, a small green snake (named for indentation), appears in the success messages, the logo, and the start page, which introduces Indy as the student's guide; every picture of Indy has the tooltip "Indy, your trail guide".

## Design decisions

These were settled by the author (Chris Mayfield) during development:

- **Name:** PyTrail (called Python Refresher while it was built).
  The levels form a trail through the course: students follow it chapter by chapter, and come back along it before quizzes and the final.
  The tagline is "Build your Python skills, one level at a time."
  The id `pytrail` is used for storage, the progress file, and the autograder.
  (A small, unrelated `pytrail` package for movie trailers exists on PyPI; this is a web app, not a package, so the two don't collide.)
- **Scope:** the levels review the whole course, so the app is useful all semester and before the final.
  Installing tools has no chapter.
  The app doesn't say when to do each chapter, since courses go at different speeds.
  PyTrail has a limit of 200 levels, so a new level may have to replace one (see [Levels that could be cut](../TODO.md#levels-that-could-be-cut)).
- **Size of a chapter:** 5 to 10 levels, or at most 9 if a lab comes after it, so that the numbers fit on one line in the Levels panel.
- **Course objectives first:** levels follow the [learning objectives](objectives.md) and general CS1 practice, not only one instructor's materials.
  Each chapter uses only the constructs taught by then (see [Matching the course](levels.md#matching-the-course)).
- **Parsons problems run:** the app checks what an Arrange level's program does, not the order of its lines, so any order that works is right.
  Students set the indentation too, since that is part of the plan.
  Dragging is only for a mouse, and never needed, since on a phone it would conflict with scrolling.
- **Labs give feedback, not credit:** their tests cover the basic requirements, and students are encouraged to write more.
  They are for students who want to learn, so nothing is hidden or tracked.
  A check mark for passing the tests was tried and dropped, since students can edit the tests.
- **Vocabulary matters:** task wording follows exam wording ("Write a function named `x` that takes ... and returns ..."), and each level defines its new terms.
- **Skulpt, not Pyodide:** Skulpt is a small download that starts quickly even on a slow computer, and it's what students meet on the computer quizzes.
  Its gaps are covered by the app (see [Python in the browser](internals.md#python-in-the-browser)).
  We looked at this again in December 2026, and [pyodide.md](pyodide.md) has the measurements and when to reconsider.
- **Colors:** JMU purple marks the task and the student's answers (the task box, Check, selections, the current level); JMU gold marks help and rewards (Hint, Show me, the toolbox).
  Everything else is neutral, except the [IDE's buttons](ide.md#design-decisions).
  All text has at least 4.5:1 contrast in both light and dark themes (`test_contrast.py`).
  The app follows the system's light or dark setting until the student picks one in the account menu, which the browser remembers.
- **Grading:** participation credit, so copying isn't a big concern.
  The autograder reports anything unusual about a file but doesn't take points off for it.
  See [Grading](grading.md).
