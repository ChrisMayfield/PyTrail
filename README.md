# PyTrail

*Build your Python skills, one level at a time.*

**[pytrail.org](https://pytrail.org)** is a free, self-paced tutorial and practice site for the basic building blocks of Python.
It's for students in a first programming course (CS1), and anyone learning on their own.

- **200 short levels** in 25 chapters go from `x = 123` to classes and recursion.
  Each one has a short lesson, a task that is checked right away, and the vocabulary that quiz and exam questions use.
  Students read and trace code as well as write it.
- **A toolbox** collects a code example from each finished level, as a reference page to review before an exam.
- **An [IDE](https://pytrail.org/ide.html)** runs whole programs, with files, a shell, a debugger, and a test runner.
- **Labs** put the ideas together in longer programs, which students write and test in the IDE.
- **Nothing to install, and no account needed.** Python runs in the browser, even on a Chromebook, and students' work stays in their browser.
  They can download a backup of everything, or [sign in with Google](docs/sync.md) to use more than one device.

## Using PyTrail in your course

**Send students to [pytrail.org](https://pytrail.org).** There is nothing to set up.
Chapters 1 to 21 follow the order of [CS 149](https://w3.cs.jmu.edu/cs149) at James Madison University, where PyTrail was developed, but the lessons don't assume any one course.
See the [learning objectives](docs/objectives.md) for what each chapter covers.

**Give credit, if you like.** Students download a progress file and submit it to Gradescope, where an [autograder](docs/grading.md) scores achievement and effort.
You choose which chapters and levels count, and for how many points, so you can have one assignment for the semester or one for each week.
A [script](docs/grading.md#comparing-a-whole-class) lists what several students' files have in common, such as levels finished at the same second.
The autograder is built with [jmu_pytest_utils](https://github.com/JMU-CS/jmu_pytest_utils), a pytest plugin that you can also use to write autograders for your own assignments.

**Make it your own.** Most of the site's content is in Markdown files, so you can write or change [levels](docs/levels.md) and [labs](docs/labs.md) without touching the app's code, and [publish your own version](docs/development.md#making-your-own-version) on any web server.

## Working with the source code

The website is static (HTML, CSS, and JavaScript, with no framework), and runs Python with [Skulpt](https://skulpt.org/).
To try it on your computer:

```sh
git clone https://github.com/ChrisMayfield/PyTrail.git
cd PyTrail
python -m http.server -d app      # then open http://localhost:8000/
```

| Folder | What it has |
| --- | --- |
| [`levels/`](levels) | the levels, with one Markdown file for each chapter |
| [`labs/`](labs) | the labs, with one folder for each |
| [`app/`](app) | the website ([what each file is for](docs/development.md#files)) |
| [`grader/`](grader) | the Gradescope autograder |
| [`tests/`](tests) | automated tests for developers, to run after changing anything above |
| [`docs/`](docs) | how everything works, and why; [start here](docs/README.md) |
| [`plans/`](plans) | how each large change was planned, kept as a record |

## What's next

PyTrail was first used in Fall 2026.
Version 2.0 added topics that other CS1 courses teach, such as recursion and classes, and 2.1 made work easier to back up and move.
Next is [optional sign-in with Google](docs/sync.md), to sync work between devices.
See the [changelog](CHANGELOG.md) for what's new, and [TODO.md](TODO.md) for ideas that aren't planned yet.

Questions, ideas, and corrections are welcome as [issues](https://github.com/ChrisMayfield/PyTrail/issues).

## License

PyTrail is released under the [MIT License](LICENSE).
