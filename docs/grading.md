# PyTrail: grading

What the progress file holds, and how the Gradescope autograder scores it.

## The progress file

**Progress → Download progress file** saves `pytrail.json`. The name is fixed because the
autograder requires it, and the student's email is inside the file. It has:

- `app`, `version` (of the levels, from `build.py`), `student` (`name`, `email`), `install`, `created`, and
  `exported`.
- `total_levels` and a `summary`: `solved`, `hinted`, `shown`, `unfinished`, `attempts`,
  `active_minutes`, and `days_played`.
- `days`: the dates the student was active.
- `loads`: the sources of any progress files loaded into this browser, each with `email`, `install` (browser
  id), and `at` (when). Levels taken from a loaded file have `load`, an index into this list, pointing to
  where the level was really done (if A's file was loaded into B's, and B's into C's, A's levels still point
  to A).
- `emails`: each email the student has used, with when (`at`), so a level done in this browser (without
  a `load`) can be credited to the email that was set when it was finished.
- `levels`: one entry per level opened, with `result` (`solved`, `shown`, or `unfinished`), `hint`,
  `shown`, `first_seen`, `finished`, `active_seconds`, `tries`, `pasted`, the last 20 `attempts`, and
  `draft`, the answer on the level's screen (up to 2,000 characters), if there is one.
  `pasted` counts the characters (not spaces, tabs, or newlines) pasted or dropped into the level's answer
  before it was finished, including any single edit that adds 20 or more at once, which is how a phone
  keyboard's clipboard inserts text (without a paste event). Files saved before November 7, 2026 missed
  pastes from a phone's keyboard. Each attempt has `t` (the level's active seconds at the time), `answer`
  (up to 2,000 characters), `ok`, and `error` (the error's name, or `Wrong`) if it was wrong.
- `checksum`: the first 16 hex digits of the SHA-256 of `cs149:pytrail:v1` followed by the rest
  of the file as compact JSON. It shows whether the file was edited by hand; a student who reads
  `app.js` could forge it, which is acceptable for participation credit. In Python:

```python
data = json.load(file)
claimed = data.pop("checksum")
text = "cs149:pytrail:v1" + json.dumps(data, separators=(",", ":"), ensure_ascii=False)
assert hashlib.sha256(text.encode()).hexdigest()[:16] == claimed
```

## The autograder

`grader/test_pytrail.py` scores a progress file out of 200 points:

- **Achievement:** 1 point for each level solved (with or without a hint), and 0.5 for a level finished
  with Show me. With 150 levels, that is 150 points.
- **Effort:** the rest of the 200 (50 points with 150 levels), times the share of levels with at least
  one attempt and 10 seconds of active time.
- **File checks (0 points):** anything unusual, for the instructor to look at. Students see these too,
  along with how many levels of each chapter they've finished, and how many of those with Show me. The
  checks are:
  - an edited file (the checksum doesn't match);
  - an email that isn't the submitter's Gradescope email;
  - more than a quarter of the finished levels done in under 5 seconds, or more than half finished with
    Show me;
  - finished levels whose correct answer has at least 40 typed characters, more than 10 for each second of
    active time on the level (the time includes reading the lesson, so this is the slowest the answer could
    have been typed). Whitespace, a Write level's starter code, and levels answered by clicking (Click and
    Choose) don't count. This works on any progress file;
  - finished levels whose answer was mostly pasted: at least 20 characters pasted, and at least half as many
    as the correct answer has typed characters. Since whitespace doesn't count, pasting from the **Copy a
    tab** button doesn't either;
  - times out of order;
  - levels loaded from a file belonging to someone else (or with no email);
  - levels finished while the email was someone else's (for example, two students sharing a browser; a
    fixed typo in an email shows up here too).

  Emails are compared ignoring case. @jmu.edu and @dukes.jmu.edu are different, since faculty have one and
  students the other.

The points and thresholds are constants at the top of the file. Neither typing check is hard to get
around (type the answer in slowly, or wait before checking), so like the checksum they are for
participation credit, not proof. `levels.json` gives each level's `type`, and a Write level's `starter`,
for the typing check. Adding levels keeps achievement at 1 point
per level and takes the extra points from effort, so the total is always 200.

### Suggested pace

In CS 149, students keep their progress file in their course git repository, and submit it to Gradescope
when their instructor asks (for example, before Quiz 5 and before the final); Gradescope keeps the earlier
submissions, so faculty can follow a student's progress. A level that is solved and worked on is
worth 200 ÷ (number of levels) in all, so these are the scores for finishing every level taught before
each quiz:

| Before | Chapters | Levels | Total | Score |
| --- | --- | --- | --- | --- |
| Quiz 1 | 1–3 | 23 | 23 | 31 |
| Quiz 2 | 4–6 | 21 | 44 | 59 |
| Quiz 3 | 7–12 | 41 | 85 | 113 |
| Quiz 4 | 13–16 | 33 | 118 | 157 |
| Quiz 5 | 17–20 | 32 | 150 | 200 |

Use the table as guidance for students, not as required minimums. `test_grader.py` fails if it no longer
matches the levels.

### Gradescope

Download [autograder_pytrail.zip](https://pytrail.org/autograder_pytrail.zip), create a programming
assignment on Gradescope, and upload the zip as its autograder. The submission must be named exactly
`pytrail.json`; Gradescope rejects anything else, such as `pytrail (1).json`.

The zip is rebuilt each time the website is deployed, so it always matches the levels there. Download and
upload it again after the levels change in a way the autograder sees (adding, removing, renaming, or
moving a level, or changing a title or a Write level's starter code), or the grader itself changes. A
change to a lesson, hint, solution, or check doesn't matter, since it doesn't change `grader/levels.json`.
If a student's file has a different `version` from the autograder's levels, the feedback asks them to
reload the app and download the file again.

To build the zip yourself (for example, for your own version of PyTrail), run these commands from the root
of the repository. `jmu_pytest_utils build` names the zip after its folder, hence the rename:

    python build.py
    cd grader && jmu_pytest_utils build && mv autograder_grader.zip ../autograder_pytrail.zip

### Instructions for students

Copy these instructions into your assignment, and change them to fit your course:

> PyTrail saves your progress only in the browser you are using. Download a progress file regularly, so that
> you don't lose your work and can use another computer.
>
> **To save your progress:**
>
> 1. Open [pytrail.org](https://pytrail.org), and click **Progress**.
> 2. Enter your name, and the same email address that you use for Gradescope.
> 3. Click **Download progress file**, and keep the file somewhere safe, replacing the old one.
>
> **To continue on another computer:**
>
> 1. Copy `pytrail.json` to that computer.
> 2. In PyTrail, click **Progress**, and enter the same email address as before.
> 3. Click **Load a progress file**, and choose `pytrail.json`.
>
> **To submit your progress:** upload `pytrail.json` to Gradescope. The file must have exactly that name. If
> your browser named it `pytrail (1).json` or similar, rename it first. You can submit again whenever you
> have made more progress.

### Testing the autograder

`grader/pytrail.json` is a sample made by the app itself (`node tests/check_browser.mjs --sample`), so
its checksum is real. `test_grader.py` scores only the levels in it, so it needn't be remade for every new
level.

To try the zip offline, unzip it into an empty folder with a `pytrail.json`, and run
`bash run_autograder`, which writes `results.json`. If the computer has an
`/autograder/submission_metadata.json` (left over from testing other autograders), the email check uses the
user in it.
