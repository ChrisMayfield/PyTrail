---
title: Dice game
after: while
difficulty: advanced
card: Roll five dice, find the matches and straights, and keep score until you reach a goal.
---

Many dice games work the same way: roll five dice, look for a pattern such as four of a kind, and score points for what you find.
People see these patterns right away, but a computer needs exact rules.

In this lab, you will write the functions for a game like that.
The dice are a list of five integers from 1 to 6, such as `[3, 5, 3, 3, 1]`.
The order of the dice doesn't matter for the score, and none of the functions should change the list.

The file `dice.py` already has the definition and docstring of each function.
The file `test_dice.py` has some tests.
Each part below explains one or two of those tests.
Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: Roll the dice

`roll_dice(count)` returns a list of random integers from 1 to 6.
The parameter is the number of dice to roll.
Call `random.randint` once for each die.

Nobody knows what random numbers will be, which makes a function like this one hard to test.
A **seed** solves that problem.
After `random.seed(1)`, the "random" numbers are the same every time, so there is only one right answer:

```python
random.seed(1)
assert roll_dice(5) == [2, 5, 1, 3, 1]
```

## Part 2: Count the matches

`tally(dice)` returns a dictionary with the number of times that each value was rolled.
Values that weren't rolled are not in the dictionary.

```python
assert tally([3, 5, 3, 3, 1]) == {3: 3, 5: 1, 1: 1}
```

There are three 3s, one 5, and one 1.

## Part 3: Find a straight

A straight is five different numbers in a row, in any order.
`is_straight(dice)` returns `True` if the five dice are a straight, or `False` if not.

```python
assert is_straight([4, 2, 5, 3, 1])
assert not is_straight([1, 2, 3, 4, 6])
```

The first list has all of the numbers from 1 to 5.
The second list has five different numbers, but they aren't in a row, because the 5 is missing.

## Part 4: Keep score

`score(dice)` returns the number of points for five dice.
Use the first line of this table that describes the dice:

| Dice | Points |
| --- | --- |
| Five of a kind | 50 |
| Straight | 40 |
| Four of a kind | 30 |
| Full house (three of one number, and two of another) | 25 |
| Three of a kind | 15 |
| Anything else | the highest number that was rolled |

```python
assert score([2, 6, 2, 6, 2]) == 25
assert score([4, 1, 4, 5, 1]) == 5
```

The first roll is a full house, with three 2s and two 6s.
The second roll has two pairs, which is not in the table, so the score is the highest number.

## Part 5: Play until you reach the goal

`play(goal)` rolls five dice again and again, and adds up the scores, until the total is at least the goal.
Use your other functions to roll the dice and find the score.
After each roll, print one line with the dice, the score, and the new total.
For example, after `random.seed(0)`, these are the lines that `play(35)` prints:

```text
[4, 4, 1, 3, 5] scores 5, for a total of 5
[4, 4, 3, 4, 3] scores 25, for a total of 30
[5, 2, 5, 2, 3] scores 5, for a total of 35
```

Return the number of rolls, which is `3` in this example.
If the goal is 0, print nothing, and return `0`.

The test for this part uses `capsys`, which is a tool from pytest that captures what a function prints.
The test can then compare the output with the lines above.

After the tests pass, click **Run**, and then play a few games in the shell (Ex: `play(100)`).

## Write your own tests

The tests in `test_dice.py` are only the basics.
Add some tests of your own to the end of that file.
Here are some cases that the tests don't check yet:

- What is the score of five 1s?
  What is the score of a straight that starts at 2?
- What if the dice of a full house are in another order?
- Is the list the same after the score is calculated?
- What if the goal is 1?
  How many rolls should the game take?

## Going further

Nothing in this section is required, but games are more fun with a decision to make.
Here is one idea: write another function that asks the player before each roll whether to stop.
A player who stops keeps the points, but if the score for a roll is less than 15, the player loses everything.
