# PyTrail: grading

What the progress file holds, how the Gradescope autograder scores it, and how to set it up.
If you only want to use the autograder, start with [Gradescope](#gradescope), and then [Settings](#settings).

## The progress file

**Download progress**, on the Your data page, saves `pytrail.json`.
The name is fixed because the autograder requires it, and the student's email, if they entered one, is inside the file.
It has:

- `app`, `version` (of the levels, from `build.py`), `student` (`name`, `email`, and `google`, the address of the Google account if one was signed in), `install`, `created`, and `exported`.
- `total_levels` and a `summary`: `solved`, `hinted`, `shown`, `unfinished`, `attempts`, `active_minutes`, and `days_played`.
- `days`: the dates the student was active.
- `loads`: the sources of any progress files uploaded into this browser, each with `email`, `install` (browser id), and `at` (when).
  Levels taken from an uploaded file have `load`, an index into this list, pointing to where the level was really done (if A's file was uploaded into B's, and B's into C's, A's levels still point to A).
- `emails`: each email the student has used, with when (`at`), so a level done in this browser (without a `load`) can be credited to the email that was set when it was finished.
- `levels`: one entry per level opened, with `result` (`solved`, `shown`, or `unfinished`), `hint`, `shown`, `first_seen`, `finished`, `active_seconds`, `tries`, `pasted`, the last 20 `attempts`, and `draft`, the answer on the level's screen (up to 2,000 characters), if there is one.
  `pasted` counts the characters (not spaces, tabs, or newlines) pasted or dropped into the level's answer before it was finished, including any single edit that adds 20 or more at once, which is how a phone keyboard's clipboard inserts text (without a paste event).
  Each attempt has `t` (the level's active seconds at the time), `answer` (up to 2,000 characters), `ok`, and `error` (the error's name, or `Wrong`) if it was wrong.
- `checksum`: the first 16 hex digits of the SHA-256 of `cs149:pytrail:v1` followed by the rest of the file as compact JSON.
  It shows whether the file was edited by hand; a student who reads `app.js` could forge it, which is acceptable for participation credit.
  In Python:

```python
data = json.load(file)
claimed = data.pop("checksum")
text = "cs149:pytrail:v1" + json.dumps(data, separators=(",", ":"), ensure_ascii=False)
assert hashlib.sha256(text.encode()).hexdigest()[:16] == claimed
```

## The autograder

`grader/test_pytrail.py` scores a progress file.
By default, it's out of 250 points with 200 levels, and you can [change the points, and which levels count](#settings):

- **Achievement:** 1 point for each level solved (with or without a hint), and half as much for a level finished with Show me.
  With 200 levels, that is 200 points.
- **Effort:** a fourth of the points for achievement, rounded up (50 points with 200 levels), times the share of levels with at least one attempt and 10 seconds of active time.
- **File checks (0 points):** anything unusual, for the instructor to look at.
  Students see these too, along with how many levels of each chapter they've finished, and how many of those with Show me.
  The checks are:
  - an edited file (the checksum doesn't match);
  - an email that isn't the submitter's Gradescope email;
  - more than a quarter of the finished levels done in under 5 seconds, or more than half finished with Show me;
  - finished levels whose correct answer has at least 40 typed characters, more than 10 for each second of active time on the level (the time includes reading the lesson, so this is the slowest the answer could have been typed).
    Whitespace, a Write level's starter code, and levels answered by clicking (Click, Choose, and Arrange) don't count.
    This works on any progress file;
  - finished levels whose answer was mostly pasted: at least 20 characters pasted, and at least half as many as the correct answer has typed characters.
    Since whitespace doesn't count, pasting from the **Copy a tab** button doesn't either;
  - times out of order;
  - levels uploaded from a file belonging to someone else (or with no email);
  - levels finished while the email was someone else's (for example, two students sharing a browser; a fixed typo in an email shows up here too).

  The first line of the feedback shows both the email in the file and the submitter's Gradescope email.
  Emails are compared ignoring case.
  If the student was signed in with Google, it also shows that account, which is never a problem by itself, since many students use a personal one.
  @jmu.edu and @dukes.jmu.edu are different, since faculty have one and students the other.

The thresholds are constants at the top of the file.
Neither typing check is hard to get around (type the answer in slowly, or wait before checking), so like the checksum they are for participation credit, not proof.
`levels.json` gives each level's `type`, and a Write level's `starter`, for the typing check.

### Settings

The autograder's zip has a small file named `settings.json`.
You can edit it to change the points, or to choose which levels count:

```json
{
  "achievement": "auto",
  "effort": "auto",
  "count": "all",
  "except": []
}
```

- `achievement` is the points for solving every level that counts, which those levels share equally.
  `"auto"` is 1 point per level.
- `effort` is the points for working on every level.
  `"auto"` is a fourth of the points for achievement, rounded up.
  Use 0 if you don't want to count effort.
- `count` is a list of the [ids](#ids) of chapters and levels, or `"all"`.
  A chapter's id counts all of its levels.
- `except` is a list of the ids of chapters and levels to leave out.

For example, these settings count Chapters 1 to 3, except for one level, and one level from Chapter 19:

```json
{
  "achievement": 80,
  "effort": 20,
  "count": ["values", "io", "expr", "read-comprehension"],
  "except": ["float-roundoff"]
}
```

The feedback shows students which chapters and levels count, but the app doesn't.
Everything else that the autograder reports, such as levels finished too fast, is also only about the levels that count.

The points must be whole numbers, without quotes.
The example makes the assignment worth 100 points, and a student who has finished half of the levels that count has 50.
If you leave out a setting, or delete the file, the autograder uses the defaults above.

To change the settings:

1. Unzip `autograder_pytrail.zip`, and edit `settings.json` in any text editor.
2. Select all of the files, and zip them again.
   Zip the files themselves, not the folder that they are in.
3. Upload the new zip to Gradescope, and test it with a progress file of your own.
   If there is a mistake in the settings, the results say what it is, and nothing is graded.

When you download a newer version of the autograder, copy your `settings.json` into it.
Ids don't change when chapters and levels are added, moved, or renamed, but a level that was retired has to be taken out of the settings.

### Several assignments

A course can have an assignment for each week or unit.
Make a copy of the zip for each one, and list only that week's chapters or levels in its `count`.
Students keep one progress file, and submit the latest one to each assignment, where only the levels for that week are scored.

### Ids

These are the ids to use in `settings.json`:

<!-- ids, written by build.py -->

| Chapter | Id | Ids of its levels |
| --- | --- | --- |
| 1. Values and variables | `values` | `assign-variable`, `value-types`, `augmented-assignment`, `swap-values`, `name-the-parts`, `pep8-style`, `error-kinds` |
| 2. Input, output, and modules | `io` | `read-int`, `fstring-hello`, `print-sep-end`, `escape-sequences`, `format-price`, `format-specifiers`, `import-math`, `read-compute-print` |
| 3. Expressions | `expr` | `arithmetic-operators`, `operator-precedence`, `minutes-seconds`, `string-operators`, `name-the-error`, `type-conversion`, `help-docs`, `float-roundoff`, `mixed-types`, `whole-program` |
| 4. Decisions and logic | `logic` | `boolean-expressions`, `logical-operators`, `if-even-odd`, `elif-letter-grade`, `chained-comparison`, `rule-to-condition`, `nested-if`, `truthy-falsy`, `condition-mistakes` |
| 5. Functions | `func` | `function-parts`, `return-vs-print`, `def-double`, `trace-calls`, `return-boolean`, `compose-functions`, `local-global`, `default-values`, `docstring-fill`, `main-block` |
| 6. Tuples | `tuples` | `tuple-basics`, `tuple-immutable`, `tuple-unpack`, `return-tuple`, `pack-or-unpack`, `sort-three` |
| 7. Lists and for loops | `lists` | `list-indexes`, `for-each`, `find-largest`, `accumulate-sum`, `range-basics`, `fill-range`, `enumerate-pairs`, `loop-indexes`, `first-time` |
| 8. Changing lists | `changing` | `parallel-lists`, `double-in-place`, `filter-odds`, `in-place-or-new`, `copy-list-first`, `trace-list-changes`, `largest-to-front`, `list-functions`, `zip-lists` |
| 9. Type hints | `hints` | `hints-fill`, `hints-containers`, `hints-mismatch`, `hints-is-teen`, `count-negatives`, `is-none`, `best-or-none` |
| 10. Testing with assert | `tests` | `assert-basics`, `failing-asserts`, `write-assert`, `reach-this-line`, `edge-cases`, `import-module`, `test-function`, `test-unchanged` |
| 11. Strings and characters | `chars` | `loop-string`, `char-tests`, `count-vowels`, `helper-function`, `search-digit`, `flag-variable`, `reverse-string`, `compare-neighbors`, `letter-codes` |
| 12. Counting with dictionaries | `tally` | `dict-lookup`, `keys-values`, `tally-letters`, `first-unique`, `missing-keys`, `use-up-counts` |
| 13. While loops and random | `while` | `while-parts`, `trace-while`, `for-or-while`, `while-goal`, `validate-input`, `random-basics`, `roll-until-six`, `break-continue`, `while-true-break` |
| 14. Sets and membership | `sets` | `set-basics`, `list-or-set`, `count-distinct`, `set-operators`, `first-repeat`, `set-changes`, `input-until-repeat`, `compare-containers` |
| 15. Slicing and string methods | `slices` | `slice-basics`, `slice-fill`, `function-vs-method`, `string-methods`, `split-fields`, `join-strings`, `initials`, `strings-immutable`, `list-aliasing` |
| 16. File I/O | `files` | `with-fill`, `read-file`, `parse-fields`, `write-file`, `append-file`, `file-modes`, `copy-lines`, `count-long-words` |
| 17. Errors and exceptions | `errors` | `try-except`, `file-not-found`, `skip-bad-data`, `which-except`, `finally-block`, `raise-error`, `test-raises` |
| 18. Dictionaries in depth | `dicts` | `set-or-dict`, `loop-dict`, `loop-pairs`, `dict-methods`, `tally-get`, `totals-by-group`, `most-common`, `group-lists`, `counter-defaultdict` |
| 19. Comprehensions | `comps` | `read-comprehension`, `comprehension-fill`, `comprehension-filter`, `comprehension-map`, `set-comprehension`, `conditional-expression`, `dict-comprehension`, `any-all`, `loop-or-comprehension` |
| 20. Grids and nested loops | `grids` | `list-of-lists`, `grid-cells`, `nested-loops`, `every-pair`, `new-grid`, `row-totals` |
| 21. Working with data | `nested` | `list-of-dicts`, `nested-paths`, `filter-records`, `json-load`, `csv-records`, `join-records`, `warm-cities` |
| 22. Classes and objects | `classes` | `class-parts`, `object-attributes`, `write-init`, `write-method`, `str-method`, `object-aliases`, `eq-method`, `class-mistakes`, `search-objects`, `named-tuple` |
| 23. Inheritance | `inheritance` | `subclass-inherits`, `is-a-has-a`, `method-lookup`, `super-init`, `override-method`, `mixed-objects` |
| 24. Functions as objects | `function-objects` | `function-or-call`, `sort-by-key`, `lambda-key`, `map-filter`, `lambda-or-def`, `top-scores` |
| 25. Recursion | `recursion` | `recursion-parts`, `trace-recursion`, `count-digits`, `recursion-mistakes`, `reverse-recursive`, `sum-recursive`, `sum-nested`, `loop-or-recursion` |

<!-- end of ids -->

### Checking progress during the course

You can ask students to submit their progress file more than once (for example, before each exam).
Gradescope keeps the earlier submissions, so you can follow a student's progress.
The score is out of the points for every level that counts, so it starts low and grows.
With the default points, a level that is solved and worked on is worth about 1.25 in all, so a student who has finished the first 40 levels has about 50 points.
The toolbox shows how many levels each chapter has.

### Gradescope

Download [autograder_pytrail.zip](https://pytrail.org/autograder_pytrail.zip), create a programming assignment on Gradescope, and upload the zip as its autograder.
Set the assignment's autograder points to the total for achievement and effort, which is 250 unless you change the [settings](#settings) or the levels.
The submission must be named exactly `pytrail.json`; Gradescope rejects anything else, such as `pytrail (1).json`.

The zip is rebuilt each time the website is deployed, so it always matches the levels there.
Download and upload it again after the levels change in a way the autograder sees (adding, removing, renaming, or moving a level, or changing a title or a Write level's starter code), or the grader itself changes.
A change to a lesson, hint, solution, or check doesn't matter.
If a student's file has a different `version` from the autograder's levels, the feedback asks them to reload the app and download the file again.

To build the zip yourself (for example, for your own version of PyTrail), install the packages in `requirements.txt`, and run these commands from the root of the repository.
`jmu_pytest_utils build` names the zip after its folder, hence the rename:

    python build.py
    cd grader && jmu_pytest_utils build && mv autograder_grader.zip ../autograder_pytrail.zip

### Comparing a whole class

The autograder sees one submission at a time, so it can't notice two students with the same work.
To compare them all, download [compare.py](../grader/compare.py), which needs only Python:

1. On Gradescope, export the assignment's submissions, and unzip the file.
2. Run `python compare.py path/to/folder`.

It lists what appears under more than one student:

- **Same email:** in the file now, earlier, or in a file that was uploaded into PyTrail.
- **Same Google account:** signed in when the files were downloaded.
- **Same browser:** each browser has a random id, which is also kept for uploaded files.
- **Levels finished at the same times:** at least 5 levels, each at exactly the same second.
  This shows copied progress even if the name, email, and browser's id were changed.

These are reasons to look closer, not proof.
For example, students who share a computer may have the same browser.
Students are listed by their Gradescope emails if the export has `submission_metadata.yml`, and otherwise by folder.
Nothing is sent anywhere.

### Instructions for students

Copy these instructions into your assignment, and change them to fit your course:

> PyTrail saves your work only in the browser you are using, unless you sign in with Google.
> Sign in on the **Your data** page, or download a backup regularly, so that you don't lose your work and can use another computer.
>
> **To back up your work:**
>
> 1. Open [pytrail.org](https://pytrail.org), and choose **Your data** from the menu at the top right.
> 2. Enter your name, and the same email address that you use for Gradescope.
> 3. Click **Download backup**, and keep `pytrail-backup.zip` somewhere safe, replacing the old one.
>
> **To continue on another computer:**
>
> 1. Copy `pytrail-backup.zip` to that computer.
> 2. In PyTrail, open **Your data** there, click **Upload backup**, and choose the file.
>
> **To submit your progress:**
>
> 1. In **Your data**, check your name and email, and click **Download progress**.
> 2. Upload `pytrail.json` to Gradescope.
>    The file must have exactly that name.
>    If your browser named it `pytrail (1).json` or similar, rename it first.
>
> Submit `pytrail.json`, not the backup.
> You can submit again whenever you have made more progress.

### Testing the autograder

`grader/pytrail.json` is a sample made by the app itself (`node tests/check_browser.mjs --sample`), so its checksum is real.
`test_grader.py` scores only the levels in it, so it needn't be remade for every new level.
Keep the one from version 1.12, because `check_browser.mjs` uses it to test progress that has retired levels.

To try the zip offline, unzip it into an empty folder with a `pytrail.json`, and run `bash run_autograder`, which writes `results.json`.
If the computer has an `/autograder/submission_metadata.json` (left over from testing other autograders), the email check uses the user in it.
