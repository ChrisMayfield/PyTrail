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

The autograder in `grader/` scores a progress file out of 10 points:

- **Achievement (6 points):** each level counts 1 if solved (with or without a hint), 0.5 if finished with
  Show me, and 0 otherwise, out of the levels being scored.
- **Effort (4 points):** the share of the scored levels with at least one attempt and 10 seconds of active
  time.
- **File checks (0 points):** lists anything unusual for the instructor to look at: a checksum that doesn't
  match (the file was edited), an eID that isn't the submitter's, more than a quarter of the finished
  levels done in under 5 seconds, more than half the finished levels shown, or times out of order.
  Students see this list too.

Students also see how many levels of each chapter they've finished.

The weights and thresholds are constants at the top of `grader/test_python_refresher.py`. `MAX_WEEK` sets
the last week whose chapters are scored (levels from later chapters are ignored): through Week 3 that is
15 levels, through Week 5 34, through Week 8 63, through Week 10 93, and through Week 12 (with the final
review) all 118. The course uses one Gradescope assignment and one `autograder_refresher.zip`, raising
`MAX_WEEK` and republishing before each quiz. Each submission is graded by the autograder published at the
time, so earlier scores stay as they were unless the assignment is regraded on Gradescope.

The autograder works with the repo's [generic autograder](../../../generic/README.md): give the Gradescope
assignment a title that starts with `Refresher ` (for example, "Refresher Python Refresher"), so that it
downloads `website/docs/graders/autograder_refresher.zip`. The submission must be named exactly
`python-refresher.json`; Gradescope rejects anything else, such as `python-refresher (1).json`.

To rebuild and republish the autograder after changing `MAX_WEEK` or the levels, from
`apps/python-refresher/`:

    python build.py
    cd grader && jmu_pytest_utils build && mv autograder_grader.zip ../../../website/docs/graders/autograder_refresher.zip

The zip goes live when the change is pushed to `main`. `jmu_pytest_utils build` names the zip after its
folder, hence the rename. Adding levels lowers everyone's score until they finish the new ones, unless
`MAX_WEEK` excludes them.

`grader/python-refresher.json` is a sample exported by the app itself (`node check_browser.mjs --sample`),
so its checksum is real. `test_grader.py` scores only the levels the sample contains, so the sample needn't
be remade when levels are added, but remaking it keeps it complete.

To try the built autograder offline, unzip it into an empty folder with a progress file named
`python-refresher.json` and run `bash run_autograder`, which writes `results.json`. If the computer has an
`/autograder/submission_metadata.json` (left over from testing other autograders), the eID check compares
against the user in it.
