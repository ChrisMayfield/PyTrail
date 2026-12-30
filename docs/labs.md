# PyTrail: the labs

Labs are longer programs that students write in the [IDE](ide.md), after every few chapters.
The levels practice one idea at a time; a lab puts them together.
They are optional.
Students can open any of them at any time, even if they haven't finished the levels before it, and PyTrail doesn't keep track of which ones they finish.

| After chapter | Lab | Rating | What students write |
| --- | --- | --- | --- |
| 2 | [Road trip](../labs/road-trip/lab.md) | 🟢 | a program that estimates the gas for a trip |
| 4 | [Campground](../labs/campground/lab.md) | 🟢 | a program that follows several rules to calculate a bill |
| 6 | [What day is tomorrow?](../labs/tomorrow/lab.md) | 🟦 | functions about dates that call each other |
| 8 | [Step counter](../labs/step-counter/lab.md) | 🟦 | functions that answer questions about a list |
| 11 | [Secret messages](../labs/secret-messages/lab.md) | ◆ | functions that encrypt and decrypt, and tests of their own |
| 13 | [Dice game](../labs/dice-game/lab.md) | ◆ | functions that score five dice, and a game that uses them |
| 15 | [Subtitles](../labs/subtitles/lab.md) | 🟦 | functions that take apart lines of text and shift their times |
| 17 | [Sign-up sheet](../labs/sign-up-sheet/lab.md) | ◆ | functions that read a messy file and write a clean one |
| 19 | [Compare two texts](../labs/compare-texts/lab.md) | 🟦 | functions that count the words in two files and compare them |
| 21 | [Bike share](../labs/bike-share/lab.md) | ◆ | functions that make a report from a CSV file and a JSON file |
| 23 | [Transit cards](../labs/transit-cards/lab.md) | ◆◆ | classes for a bus and for several kinds of cards |
| 25 | [Folder sizes](../labs/folder-sizes/lab.md) | ◆◆ | recursive functions that look through folders inside of folders |

## How it works for students

- **Finding one:** in the Levels panel and on each level's page, a blue tile comes after the numbers of the chapter's levels.
  The tile says only "Lab", so that it's not much larger than the numbers, and its tooltip has the title and the rating.
  The search finds labs, too.
  In the toolbox, each lab is a card after the last chapter that it needs.
  Finishing the last level of that chapter also links to it, with its title.
- **Its page** has the rating and the instructions.
  **Previous** and **Next** go between the labs, since the ones on the levels skip over them.
  **Open in IDE** opens another tab, so that the two can be side by side, and makes a workspace with the starter code and some tests.
  Using the button again returns to that workspace, and puts back any files that are missing, but never replaces one.
  **Lab instructions** in the Files pane goes back to the page.
- **Test** checks the program (see [Finding the tests](ide.md#how-it-works-for-students)).
  Before Chapter 5, the tests are [examples](ide.md#examples-of-a-program) of what the shell should show, and after that, they are functions that pytest can run.
  When all of them pass, the shell suggests adding more.
- **More tests:** the ones that come with a lab cover only the basic requirements.
  The instructions end with ideas for what else to check, and students can add to the same file.
- **Starting over:** delete the workspace, and use the button again.

## Difficulty

Each lab shows a rating, with the same symbols as the levels: 🟢 Beginner, 🟦 Intermediate, ◆ Advanced, and ◆◆ Expert.
Every lab is longer than any level, so the rules for [rating the levels](levels.md#difficulty) don't work here.
The labs are rated against each other instead, by how much a student has to plan:

| Rating | What the student writes |
| --- | --- |
| 🟢 Beginner | one program that runs from top to bottom, with every step in the instructions |
| 🟦 Intermediate | short functions with one main idea each, like a series of levels |
| ◆ Advanced | functions with several steps or special cases, such as scoring a game, checking messy data, or combining two files |
| ◆◆ Expert | parts that need a plan of their own, such as classes that work together, or several recursive functions |

A lab isn't harder only because it comes later, since its rating assumes that the student has finished the chapters before it.
Set the rating with `difficulty:`, and keep at least two labs at each one.

## For teachers

- **To grade a lab,** have students choose **Download all files (.zip)** in the workspace menu of the IDE, and submit that zip file to an autograder of your own (Ex: on Gradescope).
  The zip has every file in the workspace, so you can grade the tests that they wrote, too.
  PyTrail doesn't have an autograder for labs.
- **Write your own tests for the autograder.** The provided tests cover only the basics, and students can read and change them.
  Yours can check anything in the instructions, which describe every requirement, so that no test is a surprise.
  For ideas, see the cases under "Write your own tests" at the end of each lab.
- **The names to test** are in the instructions, and in the starter code in the lab's `files/` folder.
- **The app never shows the solutions.** They are only in PyTrail's repository on GitHub, in each lab's `solution/` folder, so a student who knows where to look could find them there.

## Writing a lab

Each lab is a folder in `labs/`, named for its id (Ex: `labs/road-trip/`):

| Path | What it has |
| --- | --- |
| `lab.md` | the title, chapter, rating, and card, and then the instructions |
| `files/` | what the student gets, exactly as they get it, including one file of tests |
| `solution/` | finished versions of the files that students change |
| `wrong/` | folders of versions that don't meet the basic requirements, each named for its mistake |

`lab.md` starts like a chapter does.
`after` is the id of the last chapter that the lab needs, `difficulty` is its [rating](#difficulty), and `card` is the sentence in the toolbox:

```text
---
title: Road trip
after: io
difficulty: beginner
card: Estimate how much gas a trip needs, what it costs, and what each person pays.
---
```

The file of tests is named for the file that it tests: `test_steps.py` for `steps.py`, or `test_road_trip.txt` for `road_trip.py`.

A code block that starts with ` ```shell ` shows what the program looks like when it runs. It has the same `[[...]]` marks as a file of examples, and what is inside them is shown in blue, without the brackets.

Run `python build.py`, which writes `app/labs.js`, and then `pytest tests/test_labs.py`.
The tests check, in real Python and in Skulpt, that the solution passes, and that the starter code and every wrong version fail.

**Rules**

- Use only what is taught by the end of the lab's chapter.
  That includes the starter code, the tests that students are asked to add to, and at least one good solution.
- Make it about as much as a student can write in one or two class periods.
  Later labs can be longer.
- Divide it into parts, from easy to hard, that can each be tested before going on.
- Say what the program should do, but not which tools to use.
  Choosing them is part of the problem.
- Avoid the word "it," unless what it means is obvious.
  Name the thing instead.
- Show an example for each part, such as one of the tests, and explain why the answer is right.
- Ask only for what an autograder could check.
- Describe every requirement, including special cases such as ties and empty lists, even if the tests don't check it.
- End with **Write your own tests**, and questions about what the provided tests leave out.
- Give each likely mistake a wrong version, so that you know the tests would catch it.

**Ids are permanent,** like those of the levels.
Students' workspaces are saved with them.
