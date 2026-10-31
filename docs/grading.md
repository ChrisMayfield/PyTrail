# Python Refresher: grading

What the progress file holds, and how the Gradescope autograder scores it.

## The progress file

**Progress → Download progress file** saves `python-refresher.json`. The name is fixed because the
autograder requires it, and the eID is inside the file. It has:

- `app`, `version`, `student` (`name`, `eid`), `install`, `created`, and `exported`.
- `total_levels` and a `summary`: `solved`, `hinted`, `shown`, `unfinished`, `attempts`,
  `active_minutes`, and `days_played`.
- `days`: the dates the student was active.
- `levels`: one entry per level opened, with `result` (`solved`, `shown`, or `unfinished`), `hint`,
  `shown`, `first_seen`, `finished`, `active_seconds`, `tries`, and the last 20 `attempts`. Each attempt
  has `t` (the level's active seconds at the time), `answer` (up to 2,000 characters), `ok`, and `error`
  (the error's name, or `Wrong`) if it was wrong.
- `checksum`: the first 16 hex digits of the SHA-256 of `cs149:python-refresher:v1` followed by the rest
  of the file as compact JSON. It shows whether the file was edited by hand; a student who reads
  `app.js` could forge it, which is acceptable for participation credit. In Python:

```python
data = json.load(file)
claimed = data.pop("checksum")
text = "cs149:python-refresher:v1" + json.dumps(data, separators=(",", ":"), ensure_ascii=False)
assert hashlib.sha256(text.encode()).hexdigest()[:16] == claimed
```

## The autograder

The autograder in `grader/` scores a progress file out of 200 points (`TOTAL`):

- **Achievement (1 point per level, so 125 now):** 1 point for each level solved (with or without a hint),
  0.5 for a level finished with Show me, and 0 otherwise. This is fixed, so it's easy for students to follow.
- **Effort (the rest of the 200, so 75 now):** the same share of these points as the share of the levels
  with at least one attempt and 10 seconds of active time. If levels are added or removed, effort's points
  shrink or grow to keep the total at 200.
- **File checks (0 points):** lists anything unusual for the instructor to look at: a checksum that doesn't
  match (the file was edited), an eID that isn't the submitter's, more than a quarter of the finished
  levels done in under 5 seconds, more than half the finished levels shown, or times out of order.
  Students see this list too.

Students also see how many levels of each chapter they've finished.

The weights and thresholds are constants at the top of `grader/test_python_refresher.py`.

The autograder always scores every level. Students resubmit their progress file periodically (for example,
before each quiz) to one Gradescope assignment, so faculty can follow their progress, and the course sets a
minimum score to reach by each deadline. A student who solves a level and works on it earns 200 divided by the
number of levels for it (1.6 points with the current 125 levels), so these are the scores for finishing
everything taught so far. `test_grader.py` checks that this table matches the current levels, so update it
when levels are added or removed:

| Before | Weeks | Levels through then | Score if all are solved |
| --- | --- | --- | --- |
| Quiz 1 | 2–3 | 16 | 25.6 |
| Quiz 2 | 4–5 | 34 | 54.4 |
| Quiz 3 | 6–8 | 64 | 102.4 |
| Quiz 4 | 9–10 | 97 | 155.2 |
| Quiz 5 | 11–12 | 125 | 200 |

The scores shown on Gradescope are a student's latest submission; earlier submissions stay in its history.

The autograder works with the repo's [generic autograder](../../../generic/README.md): give the Gradescope
assignment a title that starts with `Refresher ` (for example, "Refresher Python Refresher"), so that it
downloads `website/docs/graders/autograder_refresher.zip`. The submission must be named exactly
`python-refresher.json`; Gradescope rejects anything else, such as `python-refresher (1).json`.

To rebuild and republish the autograder after changing the levels or the scoring, from
`apps/python-refresher/`:

    python build.py
    cd grader && jmu_pytest_utils build && mv autograder_grader.zip ../../../website/docs/graders/autograder_refresher.zip

The zip goes live when the change is pushed to `main`. `jmu_pytest_utils build` names the zip after its
folder, hence the rename. Adding levels lowers everyone's score a little until they finish the new ones (and leaves less for
effort), and removing levels raises it.

`grader/python-refresher.json` is a sample exported by the app itself (`node check_browser.mjs --sample`),
so its checksum is real. `test_grader.py` scores only the levels the sample contains, so the sample needn't
be remade when levels are added, but remaking it keeps it complete.

To try the built autograder offline, unzip it into an empty folder with a progress file named
`python-refresher.json` and run `bash run_autograder`, which writes `results.json`. If the computer has an
`/autograder/submission_metadata.json` (left over from testing other autograders), the eID check compares
against the user in it.
