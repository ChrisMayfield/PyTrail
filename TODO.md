# Python Refresher: status and next steps

Built in October 2026 (Fall 2026, during Week 10) in the commits on the `python-refresher` branch, from
`e59b478` to the present. All 125 levels are written and tested, and the autograder is built and published
in `website/docs/graders/` on that branch. What remains:

1. **Merge the `python-refresher` branch into `main` and push.** That deploys `autograder_refresher.zip`
   with the website. Nothing else on the website has changed yet.
2. **Publish the app on the course website.** This hasn't been decided or done yet. The app needs only
   `index.html`, `app.js`, `python.js`, `style.css`, and `levels.js`. The website's PDF handouts are
   published as symlinks under `website/docs/`, so one option is a folder such as
   `website/docs/refresher/` holding symlinks to those five files, with a link from a study guide or the
   navigation. It hasn't been checked whether Zensical copies an `index.html` page as is, so preview the
   site with `cd website && zensical serve` before pushing.
3. **Create the Gradescope assignment** (see [`docs/grading.md`](docs/grading.md)): a title
   starting with `Refresher `, the generic autograder, and instructions telling students how to download
   the progress file and to rename it back to `python-refresher.json` if their browser added ` (1)`.
4. **Raise `MAX_WEEK`** in `grader/test_python_refresher.py` before each quiz, then rebuild and republish. It is 10 now
   (97 levels). For Quiz 5 (Wed/Thu, Nov 18–19, 2026, covering Weeks 11–12), set it to 12 (all 125).
5. **Pilot it:** have a TA or a few students play it from start to finish, time them, and fix any levels
   where they stall. The goal is for an experienced student to finish in an hour or two.
