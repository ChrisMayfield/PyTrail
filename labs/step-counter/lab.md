---
title: Step counter
after: changing
difficulty: intermediate
card: Find the best day, the longest streak, and more in a list of daily steps.
---

Many people wear a fitness tracker, which counts the steps they walk each day.
After a few weeks, those counts can answer some interesting questions.
Which day was the best?
How long did it take to walk 100,000 steps?
How many days in a row were good ones?

In this lab, you will write four functions for a fitness app.
Each function takes a list of step counts, with one number for each day.
For example, `[3000, 9000, 4000]` means 3,000 steps on day 1, 9,000 on day 2, and 4,000 on day 3.

The file `steps.py` already has the definition and docstring of each function.
The file `test_steps.py` has tests, which use `assert` statements to say what each function should do.
Each part below explains one of those tests.

Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: The best day

`best_day(steps)` returns the number of the day with the most steps.
Days are numbered from 1.
If two days are tied, return the earlier one.
The list always has at least one day.

```python
assert best_day([3000, 9000, 4000]) == 2
```

The answer is 2 because the most steps, 9,000, were on day 2.

## Part 2: Reach a goal

`days_to_goal(steps, goal)` returns the number of days needed for the total number of steps to reach the goal.
If the total never reaches the goal, return `-1`.

```python
assert days_to_goal([3000, 9000, 4000], 10000) == 2
```

After day 1, the total is only 3,000.
After day 2, the total is 12,000, which is at least 10,000, so the answer is 2.

## Part 3: The longest streak

A streak is one or more days in a row that each have at least a certain number of steps.
`longest_streak(steps, goal)` returns the number of days in the longest streak, or `0` if no day reaches the goal.

```python
assert longest_streak([6000, 7000, 1000, 5000, 8000, 9000], 5000) == 3
```

This list has two streaks: the first 2 days, and the last 3 days.
The answer is 3 because the second streak is longer.

## Part 4: Missing days

If someone forgets to wear the tracker, the count for that day is `0`.
`fill_missing(steps)` replaces each `0` with the average of the other days (the ones that aren't `0`), rounded down to an integer.
If every day is `0`, the list stays the same.
This function changes the list, and doesn't return anything, so the test looks at the list afterward:

```python
steps = [3000, 0, 4001]
fill_missing(steps)
assert steps == [3000, 3500, 4001]
```

The average of 3,000 and 4,001 is 3,500.5, which is 3,500 when rounded down.

## Write your own tests

The tests in `test_steps.py` are only the basics.
A function can pass all of them and still have a mistake.

Add some tests of your own to the end of that file.
The easiest way is to copy a test that is already there.
Give the copy a new name that starts with `test_`, and then change the list and the expected answer.

Here are some cases that the tests don't check yet:

- What if the list has only one day?
  For some functions, what if the list is empty?
- What if the total is just one step less than the goal?
- What if the longest streak is in the middle of the list?
- What if several days in a row are missing?
