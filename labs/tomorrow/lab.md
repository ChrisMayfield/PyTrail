---
title: What day is tomorrow?
after: tuples
difficulty: intermediate
card: Write functions about dates, including leap years, that work together to find the next day.
---

Every phone knows what the date will be tomorrow, but the rules are not as simple as adding 1 to the day.
Months have different lengths, a year ends after December, and February has an extra day in some years.

In this lab, you will write four functions about dates.
Each one uses the function before it, so a hard problem turns into a few easier ones.
A date is a tuple of three integers: the year, the month (from 1 to 12), and the day.
For example, `(2027, 3, 14)` is March 14, 2027.
You can assume that every date is a real one.

The file `dates.py` already has the definition and docstring of each function.
The file `test_dates.py` has tests, which use `assert` statements to say what each function should do.
Each part below explains some of those tests.

Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: Leap years

A leap year has 366 days instead of 365.
`is_leap(year)` returns `True` if the year is a leap year, or `False` if not.
These are the rules:

- A year that is divisible by 4 is a leap year (Ex: 2028).
- However, a year that is divisible by 100 is not a leap year (Ex: 2100).
- However, a year that is divisible by 400 is a leap year after all (Ex: 2000).

```python
assert is_leap(2028)
assert not is_leap(2100)
```

The first test passes if the function returns `True`, and the second one passes if the function returns `False`.

## Part 2: Days in a month

`days_in_month(year, month)` returns the number of days in a month.
April, June, September, and November have 30 days.
February has 29 days in a leap year, and 28 days in any other year.
All of the other months have 31 days.

```python
assert days_in_month(2027, 4) == 30
assert days_in_month(2028, 2) == 29
```

The second answer is 29 because month 2 is February, and 2028 is a leap year.
Call your `is_leap` function to find that out, instead of repeating the rules.

## Part 3: The next day

`next_day(date)` takes a tuple, and returns another tuple with the date of the day after.

```python
assert next_day((2027, 3, 14)) == (2027, 3, 15)
assert next_day((2027, 4, 30)) == (2027, 5, 1)
```

April has only 30 days, so the day after April 30 is May 1.
The day after December 31 is January 1 of the next year.

## Part 4: Tell the user

`tomorrow_message(date)` takes today's date, and returns a sentence about tomorrow.
The function doesn't print anything.

```python
assert tomorrow_message((2027, 4, 30)) == "Tomorrow is May 1, 2027."
```

The tuple `MONTHS`, near the top of `dates.py`, has the names of the months.
Remember that the indexes of a tuple start at 0, but the months start at 1.

## Write your own tests

The tests in `test_dates.py` are only the basics.
A function can pass all of them and still have a mistake.

Add some tests of your own to the end of that file.
The easiest way is to copy a test that is already there.
Give the copy a new name that starts with `test_`, and then change the date and the expected answer.

Here are some cases that the tests don't check yet:

- What is the day after February 28 in the year 2100?
  What about the year 2000?
- What is the day after February 29?
- What is the day after the last day of each month that has 30 days?
- What does the message say on December 31?
