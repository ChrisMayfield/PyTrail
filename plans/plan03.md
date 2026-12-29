# PyTrail: plan for the phone review of Chapters 9–20

**Status:** done, on the `pytrail-plan3` branch, one commit per numbered item, each reviewed before it
was committed. All 27 items are done, with these changes made along the way:

- Item 1 also changed how the name and email are saved (when a field is left, not as they are typed),
  added a warning for changing or removing an email with finished levels, and made @jmu.edu and
  @dukes.jmu.edu different addresses in the app and the autograder.
- Item 2 couldn't be fixed: on Android, Chrome's "Select all" doesn't change the page's selection, so
  CodeMirror never sees it, and CodeMirror's textarea input (which handles it) is worse for typing on a
  phone. Instead, every level got a Clear button (the level part of item 20, done early). Show me now also
  hides the answer when clicked again.
- Item 4 kept double quotes wrong, as before, but with feedback that says Python prints the strings in a
  list with single quotes, instead of just which line is wrong.
- Item 5's links show the level's chapter and title as a tooltip, not its number (the app doesn't show
  level numbers). Its own commit made the levels' version a hash of what the autograder scores, so editing
  a lesson no longer needs the autograder rebuilt.
- Item 7 also left out 9.4 (`count-negatives`), whose point is writing the type hints.
- Item 9 also left an if inside a loop to the level's checks, instead of the rule from item 3.
- Item 10's trace tables work for while and for loops, and 13.2 was converted to one in the same
  commit, since it's the reason for the widget.
- Item 23 added two levels instead of one, `letter-codes` (`ord` and `chr`, Chapter 11) and `is-none`
  (`is None` and `str | None`, Chapter 9), and retired `remove-vowels` to make room.
- Item 24 reordered Chapters 10, 11, 13, 15, 16, and 18, so that reading and Fill levels come before the
  Write levels on the same idea, and moved the definitions of *break statement*, *with statement*, and
  *file object* to the levels that now come first.
- Item 25's rules come from reading each level as a beginner would, not from the phone data, which was a
  systematic test of the app rather than a real attempt. Only Write levels can be rated Advanced or Expert,
  three levels set `difficulty:`, and the rating shows in the level header and the Levels panel's tooltips,
  with a key on the start page.
- After item 26, a redesigned start page (a mountain banner, sections, and Indy as the guide), "Difficulty:"
  before each level's symbol, and "half credit" for Show me went into their own commit, part of 1.4.0.
- Item 27 split the versions at commits: 1.1.0 ends with the new levels early on Nov 1, and 1.2.0 starts
  with the phone fixes that afternoon. The footer is new, since the app had none.

The author (Chris Mayfield) tested all 150 levels on a phone. Chapters 1–8 were revised earlier; this plan
covers the content changes, bug fixes, and platform changes found in Chapters 9–20, followed by a final
review of the whole trail.

Every commit that changes a level also runs `python build.py` and `pytest`, rebuilds
`autograder_pytrail.zip`, and updates the docs it affects. Reordering waits until Phase 5, so the level
numbers below stay valid until then; commits also name each level by its id.

## Findings

- **Imported answers don't show.** `importData()` in `app.js` sets `draft: null` on every record it takes
  from a loaded file. The editors fill themselves from `draft`, so the stats come across but the answers
  don't. The answers are only in each level's `attempts`, which nothing uses to fill the editors.
- **Quote style.** Of the Predict levels that ask for printed output, only 16.5 (`append-file`) prints a
  list or dictionary, where Python uses single quotes. The apostrophe in 2.4's output (`It's here`) is real
  text, so the two kinds of quotes can't be interchangeable everywhere.
- **Where 15.9 belongs.** [`learning-objectives.md`](https://w3.cs.jmu.edu/cs149/f26/about/objectives/) puts "strings
  are immutable … contrast this with lists, which can be changed in place, including when a list is passed
  into a function" in Week 10, which is Chapter 15. So 15.9 stays there, and 15.8 and 15.9 become a matched
  pair.
- **`csv`.** In the course materials, the only use of the `csv` module is `csv.reader` in the scavenger
  hunt, and the AI guidance calls `csv.DictReader` a tool the course doesn't use. So only `csv.reader` is
  implemented.
- **Write levels that define a function.** There are 29, and only 3 give the `def` line: 12.5
  (`use-up-counts`), 17.8 (`group-lists`), and 19.10 (`warm-cities`).

## Decisions

- **`def` lines:** every write-a-function level gives its `def` line, with type hints from Chapter 9 on,
  unless writing the `def` *is* the skill: 5.2 (`def-double`), 9.3 (`hints-is-teen`), 9.4
  (`count-negatives`, whose point is writing the type hints), and 10.7 (`test-function`). This includes the
  Chapter 20 review levels.
- **Quotes in 16.5:** double quotes inside a printed list are still wrong, but the feedback says that
  Python prints them with single quotes (at first they were to be accepted with a note).
- **Clearing answers keeps the credit.** Resetting the score is a separate thing, which Reset progress
  already does.

## Phase 1: bug fixes students will notice now

1. **Progress load.**
   - Move "Merged. X levels were updated from the file." above the six stat boxes, in the same bold green
     as "✓ Saved", and refresh the boxes right away.
   - Bring imported answers back: add each level's `draft` to the progress file, and for older files rebuild
     it from the last attempt where that's possible. Check that the grader and the checksum accept the new
     field.
2. **Mobile backspace.** Selecting all the text in the code editor and pressing Backspace doesn't clear it
   on a phone. This is likely CodeMirror 5's touch input mode; the fix needs confirming on a real phone.
3. **Return the condition directly.** One check for all levels rejects `if c: return True` followed by
   `else: return False` (or a bare `return False`), and the reverse, and explains why. A search loop like
   11.5's (`return True` inside the loop, `return False` after it) is still allowed, because its indentation
   differs.
4. **Quotes in 16.5.** Accept double quotes inside a printed list, with a note: "Python itself prints
   strings in a list with single quotes."

## Phase 2: tooling the content relies on

5. **Links between levels.** The syntax is `[round-off error](level:float-roundoff)`. `build.py` checks
   that the id exists, and the link shows the level's current number and title on hover, so links survive
   reordering.
6. **Wrong answers must fail.**
   - `check_browser.mjs` submits a generic wrong answer for every level and confirms it is rejected:
     empty or starter-only code, blanks filled with `x`, wrong Predict items, a wrong choice for each
     question, and a distractor on each Click step.
   - An optional `### Wrong` section holds targeted mistakes (such as the 9.3 `if`/`else` form), which
     `test_levels.py` and the browser check both confirm fail.
7. **`def` lines in write levels.** Give a `### Starter` with type hints to every write-a-function level
   except 5.2, 9.3, 9.4, and 10.7 (see [Decisions](#decisions)), and add the rule to "Writing good levels" in
   [levels.md](../docs/levels.md).

## Phase 3: content, Chapters 9–20

8. **Chapter 9.**
   - 9.2 (`hints-containers`): replace `set` and `dict` with `list[float]` and `tuple[str, int]`.
   - Explain the `dict[str, int]` hint at its first use (12.3, `tally-letters`), and `set[str]` at its first
     use in Chapter 14.
   - 9.4 (`count-negatives`): replace the "Here…" sentence with a counter example that differs from the
     task.
9. **Chapters 10–12.**
   - 10.2 (`write-assert`): link to 3.8 (`float-roundoff`).
   - 11.4 (`helper-function`): use a different helper in the lesson, not `is_vowel`.
10. **Trace table widget** (for 13.2). Predict levels can have a `### Table` section, with a column for
    each variable and rows labeled "before the loop", "after step 1", and so on. The student fills in the
    cells, and `build.py` checks the table by tracing the code in real Python.
11. **Chapter 13.**
    - 13.1 (`while-parts`): show an example loop, different from the task, before the numbered list, and
      move *infinite loop* to 13.4 (`while-goal`).
    - 13.2 (`trace-while`): model a trace table in the lesson; the task becomes the table.
    - Retire 13.3 (`while-indexes`) and move it to [archive.md](../docs/archive.md).
    - 13.5 (`validate-input`) and 13.7 (`roll-until-six`): start the variable at a value that fails the
      condition (`n = 0`, `die = 0`), so the loop body isn't written twice. `None` would need `is None`,
      which no level teaches yet, and `while True` comes in 13.8.
    - 13.6 (`random-basics`): a better motivation (games, simulations, shuffling a deck), with `randint`
      listed right after `random`.
    - 13.9 (`break-continue`): a while loop in the task, without `upper()`.
12. **Chapters 14 and 15.**
    - 14.1 (`set-basics`): show a set in curly braces before the warning about `{}`, and include one in the
      items.
    - 14.6 (`compare-containers`): fix the toolbox, which shows `assert`.
    - Audit all 150 toolbox snippets against their lessons, and list each change.
    - 15.8 (`strings-immutable`): a function that "doesn't change" a string; 15.9 (`list-aliasing`) becomes
      the follow-up, "lists do change." Link back to 6.2 (`tuple-immutable`) and 8.3 (`in-place-or-new`).
13. **Chapter 16.**
    - 16.3 (`with-fill`): rewrite "Every file program."
    - 16.5 (`append-file`): add `read()` to the lesson, with a motivating example.
14. **Chapter 17.**
    - 17.4 (`dict-methods`): define *view*, and say that `sorted(d)` gives a sorted *list of keys*, not a
      sorted dictionary.
    - 17.5 (`tally-get`): show the tally pattern from 12.3 (linked) before `get`.
    - 17.6 (`totals-by-group`): define *group* where it is first used.
    - 17.7 (`most-common`): link to 7.3 (`find-largest`), and make it a Predict level with a trace table
      (at first, a Fill level), so the tie shows up in the last row.
15. **`csv.reader`** in `python.js`, handling quoted fields with commas.
16. **Chapters 19 and 20.**
    - 19.7 (`filter-records`): drop "project" and focus on "collect", with a small data example.
    - 19.8 (`json-load`): define *web API*.
    - 19.9 (`csv-records`): call CSV a "text format", and teach `csv.reader`; a solution that splits the
      lines is still accepted.
    - 19.10 (`warm-cities`): drop "projection", and show the data again.
    - 20.1 (`review-parts`): define *keyword* earlier, in 5.1 (`function-parts`), where `def` and `return`
      are already in front of the student, and leave 20.1 with no lesson.
17. **Link sweep.** Look for cross-links in all 20 chapters, and list them in the commit message.

## Phase 4: platform features

18. **Show me finishes the level as "shown".** For Click levels it reveals every step. Update
    [design.md](../docs/design.md), and check that the grader's flags still make sense.
19. **Click attempts count per task.** A correct step doesn't count as an attempt; a wrong step does, and so
    does finishing the task.
20. **Clear my answers** for a level (on the level page) and for a chapter (in its toolbox drawer). This
    clears drafts only, so the credit stays.
21. **Vocabulary.**
    - Glossary terms in the toolbox link to the level that defines them.
    - Searching for a term pins "Defined in X.Y" at the top of the results.
22. **Toolbox:** Expand all and Collapse all buttons.

## Phase 5: final review

23. **Back to 150 levels.** Retiring 13.3 leaves 149. Propose one level from the
    [topics to add](../TODO.md#topics-to-add) (`is None` with `get()` fits well), and update `TODO.md`.
24. **Reorder chapters,** starting with 13 and 15, so that Fill levels come before Write levels on the same
    topic (Ex: 16.3 before 16.1 and 16.2). Propose the new order before changing anything.
25. **Difficulty ratings.** Ski-run symbols fit the trail theme: 🟢, 🟦, ◆, and ◆◆. A heuristic over the level
    type, the solution's length, and the constructs it uses sets each rating, which a `difficulty:` setting
    can override. The rating shows in the level
    header and the Levels panel.
26. **Paste from the keyboard.** The app counts a paste only from a `paste` or `drop` event, but an Android
    keyboard's clipboard (Ex: Gboard's) inserts its text as typing, with no `paste` event. Across the phone
    review, where most Write answers were pasted that way, only one level recorded a paste. Count any single
    edit that adds many characters at once as pasted as well, since typing adds a character or a word at a
    time.
27. **Changelog.** Write `CHANGELOG.md` in the format of
    [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), from the git history of `apps/pytrail`
    (which starts on 2026-10-30, under the name Python Refresher; `git log --follow` reaches it).
    - **Versions:** group the history into a few versions that would have made sense in hindsight, about
      one per plan or working session, split at commits rather than at midnight. See
      [Versions](#versions) for the proposed grouping.
    - **In the app:** `build.py` turns the changelog into a "What's new" page (`#/changelog`), linked from
      the start page and the footer with the current version number. Entries are written for students
      ("Show me now finishes the level"), with the details for faculty kept in the commits and docs.
    - **Going forward:** each commit that students would notice adds a line under `[Unreleased]`, and a
      release moves those lines under a new version and date. Add this to the README and
      [levels.md](../docs/levels.md#changing-released-levels). The app's version is separate from the levels'
      content hash (`LEVELS_VERSION`) and the saved-progress `FORMAT`; [internals.md](../docs/internals.md) says
      how the three differ.

## Versions

The proposed versions for the changelog (item 27). Versions up to 1.2.0 group the history in hindsight;
none had a number when it was released. Version 2.0.0 is saved for a future expansion of the app
beyond its 150 review levels.

| Version | When | What |
| --- | --- | --- |
| 0.1.0 | Oct 30, evening | The first build, as Python Refresher: 118 levels in 17 chapters, the autograder, and the docs. |
| 0.2.0 | Oct 31, morning | Rework before the rename: chapters rebalanced against the lessons, scoring out of 200, search, collapsible toolbox chapters, the light/dark toggle, Reset progress, and tracking loaded files. |
| 1.0.0 | Oct 31, afternoon | Renamed PyTrail, and released on the course website. |
| 1.1.0 | Oct 31, evening, to Nov 1, early | New levels for the gaps in the homework and quizzes, bringing it to 150 levels in 20 chapters ([plan02.md](plan02.md)). |
| 1.2.0 | Nov 1 and 2 | Revisions of Chapters 1–8 after the phone review. |
| 1.2.1 | This plan | Bug fixes (Phase 1). |
| 1.3.0 | This plan | Revisions of Chapters 9–20 (Phases 2–3). |
| 1.4.0 | This plan | New features and the final review (Phases 4–5). |
