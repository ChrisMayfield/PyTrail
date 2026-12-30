# PyTrail

*Build your Python skills, one level at a time.*

**[pytrail.org](https://pytrail.org)** is a free, self-paced tutorial and practice site for the basic building blocks of Python.
It's for students in a first programming course (CS1), and anyone learning on their own.

- **200 short levels** in 25 chapters go from `x = 123` to classes and recursion.
  Each one has a short lesson, a task that is checked right away, and the vocabulary that quiz and exam questions use.
  Students read and trace code as well as write it.
- **A toolbox** collects a code example from each finished level, as a reference page to review before an exam.
- **An [IDE](https://pytrail.org/ide)** runs whole programs, with files, a shell, a debugger, and a test runner.
- **Labs** put the ideas together in longer programs, which students write and test in the IDE.
- **Nothing to install, and no accounts.** Python runs in the browser, even on a Chromebook, and students' work stays in their browser.

## Using PyTrail in your course

**Send students to [pytrail.org](https://pytrail.org).** There is nothing to set up.
Chapters 1 to 21 follow the order of [CS 149](https://w3.cs.jmu.edu/cs149) at James Madison University, where PyTrail was developed, but the lessons don't assume any one course.
See the [learning objectives](docs/objectives.md) for what each chapter covers.

**Give credit, if you like.** Students download a progress file and submit it to Gradescope, where an [autograder](docs/grading.md) scores achievement and effort.
You choose which chapters and levels count, and for how many points, so you can have one assignment for the semester or one for each week.
The autograder is built with [jmu_pytest_utils](https://github.com/JMU-CS/jmu_pytest_utils), a pytest plugin that you can also use to write autograders for your own assignments.

**Make it your own.** The levels are Markdown files, so you can [write or change them](docs/levels.md) without touching the code, and [publish your own version](docs/development.md#making-your-own-version) on any web server.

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
| [`app/`](app) | the website, including `levels.js` and `labs.js`, which `build.py` makes from those folders |
| [`grader/`](grader) | the Gradescope autograder |
| [`tests/`](tests) | tests of the levels, the labs, the app, the IDE, and the autograder |
| [`docs/`](docs) | how everything works, and why; [start here](docs/README.md) |

[docs/development.md](docs/development.md) explains how to build and test your changes.

## What's next

PyTrail was first used in Fall 2026.
Version 2.0, planned for Spring 2027, adds topics that other CS1 courses teach, such as recursion and classes.
See the [plan](plans/plan11.md) for the details, the [changelog](CHANGELOG.md) for what's new, and [TODO.md](TODO.md) for ideas that aren't planned yet.

Questions, ideas, and corrections are welcome as [issues](https://github.com/ChrisMayfield/PyTrail/issues).

## License

PyTrail is released under the [MIT License](LICENSE).
