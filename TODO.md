# Python Refresher: status and next steps

Built in October 2026, during Week 10 of Fall 2026. All 125 levels are written and tested, and the
autograder is published as `website/docs/graders/autograder_refresher.zip`. What remains:

1. **Publish the app on the course website.** The app needs only `index.html`, `app.js`, `python.js`,
   `style.css`, and `levels.js`. The PDF handouts are published as symlinks under `website/docs/`, so one
   option is a folder such as `website/docs/refresher/` of symlinks to those five files, linked from a study
   guide or the navigation. Check with `cd website && zensical serve` that Zensical serves `index.html`
   as is.
2. **Create the Gradescope assignment** (see [`docs/grading.md`](docs/grading.md#gradescope)), with
   instructions for downloading the progress file and renaming it back to `python-refresher.json` if the
   browser added ` (1)`.
3. **Set the minimum scores** to reach by each deadline (see the table in
   [`docs/grading.md`](docs/grading.md#minimum-scores)), and tell students to resubmit each time.
4. **Pilot it:** have a TA or a few students play it from start to finish, time them, and fix any levels
   where they stall. An experienced student should finish in an hour or two.
