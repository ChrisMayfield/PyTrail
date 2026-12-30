---
id: errors
title: Errors and exceptions
---

Some errors aren't mistakes in the code, such as a missing file, and a program can handle them instead of crashing.

## Catch an error
id: try-except
type: click
difficulty: intermediate

A **try statement** lets a program handle an error instead of crashing.
Python runs the code in the `try` block.
If that code raises the exception named in `except`, Python skips the rest of the `try` block and jumps straight to the `except` block.
Then Python carries on after the whole statement.
If nothing goes wrong, the `except` block is skipped.

```python
try:
    age = int(text)
except ValueError:
    age = 0
```

Name the specific exception you expect, such as `ValueError`, so that other mistakes, like a typo that causes a `NameError`, are still reported.

### Task
This program runs several times, and the user enters something different each time.

### Code
```python
text = {{input("Number: ")|0}}
try:
    {{n = int(text)|1}}
    {{print("ok", n)|3}}
except ValueError:
    {{print("bad", text)|2}}
{{print("done")|2,3}}
```

### Step
When the user enters `3.5`, click the code that raises the `ValueError`.

### Step
When the user enters `x`, click every *print statement* that runs.

### Step
When the user enters `12`, click every *print statement* that runs.

### Hint
When `int()` fails, Python skips the rest of the `try` block.
The last line isn't inside either block.

### Toolbox
```python
try:
    n = int(text)
except ValueError:
    n = 0
```
Handle an error instead of crashing.

### Terms
- **try statement**: a statement that runs a block and, if a named exception occurs, runs an `except` block instead of crashing.

## A missing file
id: file-not-found
type: fill
require: except FileNotFoundError

Opening a file that doesn't exist raises a **`FileNotFoundError`**.
Programs that read a file named by the user should catch this error and respond in a helpful way, instead of crashing.

### Task
Fill in the blanks so that `count_lines` returns how many lines a file has, or `-1` if the file doesn't exist.

### Files
`scores.txt`:
```text
Ada,95
Alan,88
Grace,100
```

### Code
```python
def count_lines(path: str) -> int:
    ___:
        count = 0
        with open(path) as file:
            for line in file:
                count += 1
        return count
    ___ ___:
        return ___
```

### Solution
```python
def count_lines(path: str) -> int:
    try:
        count = 0
        with open(path) as file:
            for line in file:
                count += 1
        return count
    except FileNotFoundError:
        return -1
```

### Check
```python
expect('count_lines("scores.txt")', count_lines("scores.txt"), 3)
expect('count_lines("missing.txt")', count_lines("missing.txt"), -1)
```

### Hint
The lines that might fail go in the first block, and what to do when they fail goes in the second.
Which error does `open` raise for a missing file?

### Toolbox
```python
try:
    with open(path) as file:
        ...
except FileNotFoundError:
    ...
```
Handle a file that doesn't exist.

### Terms
- **`FileNotFoundError`**: an error that means no file has the name given to `open`.

## Skip the bad data
id: skip-bad-data
type: arrange

Real data files have mistakes in them: blank lines, typos, a word where a number should be.
Catching the `ValueError` from `int()` lets a program skip the bad lines and use the good ones.
A block can't be empty, so a block with nothing to do holds a **pass statement**, such as a function you haven't written yet:

```python
def save_report(path: str) -> None:
    pass
```

### Task
Each line of `numbers.txt` should hold a whole number, but some don't.
Arrange the lines to finish the function `total`, which takes the name of a file and returns the sum of the numbers in it, skipping any line that `int()` can't convert.

### Files
`numbers.txt`:
```text
10
20
twelve

5
```

### Starter
```python
def total(path: str) -> int:
```

### Solution
```python
def total(path: str) -> int:
    result = 0
    with open(path) as file:
        for line in file:
            try:
                result += int(line)
            except ValueError:
                pass
    return result
```

### Extra
```python
except FileNotFoundError:
result = int(line)
```

### Check
```python
expect('total("numbers.txt")', total("numbers.txt"), 35)
```

### Wrong
```python
def total(path: str) -> int:
    result = 0
    with open(path) as file:
        try:
            for line in file:
                result += int(line)
        except ValueError:
            pass
    return result
```

### Wrong
```python
def total(path: str) -> int:
    result = 0
    with open(path) as file:
        for line in file:
            try:
                result += int(line)
            except FileNotFoundError:
                pass
    return result
```

### Wrong
```python
def total(path: str) -> int:
    result = 0
    with open(path) as file:
        for line in file:
            try:
                result = int(line)
            except ValueError:
                pass
    return result
```

### Hint
An error skips the rest of the `try` block.
When `int()` can't convert `twelve`, how much should be skipped, and what should still run?

### Toolbox
```python
for line in file:
    try:
        total += int(line)
    except ValueError:
        pass
```
Skip lines that aren't numbers.

### Terms
- **pass statement**: a statement that does nothing, used where Python needs a statement but there's nothing to do.

## Which except runs?
id: which-except
type: click
difficulty: intermediate

The code in a `try` block may be able to fail in several ways.
A `try` statement can have an `except` block for each type of error, so that the program can respond to each one differently.

When an error is raised, Python looks at the `except` lines from top to bottom, and runs the block of the *first* one that matches.
At most one of the blocks runs, as with `if` and `elif`.
If none of them match, the program stops with the error, as if there were no `try`.

To handle two types of errors in the same way, list them in parentheses: `except (KeyError, IndexError):`.

### Task
This program runs several times, and the user enters a different item each time.

### Code
```python
prices = {"tea": "3", "cake": "free", "water": "0"}
item = input("Item: ")
try:
    price = {{int(prices[item])|1}}
    count = {{12 // price|0}}
    {{print("You can buy", count)|2}}
except KeyError:
    {{print("Not on the menu")|4}}
except ValueError:
    {{print("Not a number")|0}}
except ZeroDivisionError:
    {{print("No charge")|3}}
{{print("Thank you")|2,3,4}}
```

### Step
Click the expression that raises an error when the user enters `cake`.

### Step
Now click only *print statements*: every one that runs when the user enters `tea`.

### Step
Click every *print statement* that runs when the user enters `water`.

### Step
Click every *print statement* that runs when the user enters `soup`.

### Hint
Look up each item in `prices`, and follow its value through the `try` block until something fails.
The last line isn't in any of the blocks.

### Toolbox
```python
try:
    price = int(prices[item])
except KeyError:    # item isn't a key
    price = 0
except ValueError:  # its value isn't a number
    price = -1
```
Handle each type of error in its own way.

## Finally
id: finally-block
type: predict

Some code has to run no matter what, such as code that saves a file or stops a timer.
Put that code in a **`finally` block**, at the end of a `try` statement:

```python
try:
    play(song)
except ValueError:
    print("Can't play that")
finally:
    print("Turning off the speaker")
```

The `finally` block runs last, whether or not there was an error.
It runs even if the `try` block or an `except` block has a `return` statement, just before the function returns to its caller.
It also runs when no `except` matches the error, before the program stops.

You rarely need `finally` to close a file, because a `with` statement does that for you.

### Task
What does this program print?

### Code
```python
def half(text: str) -> int:
    try:
        print("start")
        return int(text) // 2
    except ValueError:
        print("oops")
        return 0
    finally:
        print("end")


print(half("8"))
print(half("x"))
```

### Hint
Each call to `half` prints two or three lines before the main program prints the return value.

### Toolbox
```python
try:
    ...
except ValueError:
    ...
finally:
    ...  # runs last, no matter what
```
Run code whether or not there was an error.

### Terms
- **`finally` block**: the last block of a `try` statement, which runs whether or not there was an error.

## Raise an error
id: raise-error
type: write
require: raise, ValueError

When a function gets an argument that makes no sense, it's better to stop with a clear error than to return a wrong answer.
A **raise statement** causes an exception on purpose, with a message that says what is wrong:

```python
def withdraw(balance: int, amount: int) -> int:
    if amount > balance:
        raise ValueError("not enough money")
    return balance - amount
```

Like `return`, a raise statement ends the call right away.
But the exception goes to the caller, which can handle it with a `try` statement, and `as` gives the exception a name, so the program can print its message:

```python
try:
    balance = withdraw(balance, 50)
except ValueError as error:
    print("Sorry,", error)  # Sorry, not enough money
```

Use `ValueError` when an argument has the right type but a value that doesn't work.
The level [Which error?](level:name-the-error) describes other common errors, and the Python documentation has [all of them](https://docs.python.org/3/builtins/exceptions.html#exception-hierarchy).

### Task
Write a function named `average` that takes a list of numbers and returns their average.
If the list is empty, the function raises a `ValueError` with the message `no numbers`.

### Starter
```python
def average(nums: list[float]) -> float:
```

### Solution
```python
def average(nums: list[float]) -> float:
    if len(nums) == 0:
        raise ValueError("no numbers")
    return sum(nums) / len(nums)
```

### Check
```python
expect("average([1.5, 2.5, 5.0])", average([1.5, 2.5, 5.0]), 3.0)
expect("average([-2.0, 2.0])", average([-2.0, 2.0]), 0.0)
```

### Check
```python
try:
    average([])
except ValueError as error:
    expect("the message of the error", str(error), "no numbers")
except ZeroDivisionError:
    raise AssertionError("average([]) divides by zero. Check for an empty list before that.")
else:
    raise AssertionError("average([]) should raise a ValueError, but there was no error.")
```

### Wrong
```python
def average(nums: list[float]) -> float:
    if sum(nums) == 0:
        raise ValueError("no numbers")
    return sum(nums) / len(nums)
```

### Wrong
```python
def average(nums: list[float]) -> float:
    result = sum(nums) / len(nums)
    if len(nums) == 0:
        raise ValueError("no numbers")
    return result
```

### Hint
Check for the problem first, before the code that would fail.
How can you tell that a list is empty?

### Toolbox
```python
if len(nums) == 0:
    raise ValueError("no numbers")
```
Raise an error when an argument makes no sense.

### Terms
- **raise statement**: a statement that causes an exception on purpose, as in `raise ValueError("too long")`.

## Test for an error
id: test-raises
type: write
require: def test_withdraw, assert, raises, ValueError

If a function is supposed to raise an error, a test should check that it does.
An `assert` can't do that, because the error would stop the test.
Instead, use `raises` from `pytest` in a `with` statement:

```python
from pytest import raises


def test_int():
    assert int("12") == 12
    with raises(ValueError):
        int("twelve")
```

The test passes only if the code in the block raises that type of error.
If nothing goes wrong in the block, the test fails.
The block ends at the error, so put only one call in each block.

### Task
The function below returns the new balance, and raises a `ValueError` if the amount is more than the balance.
Write a test function named `test_withdraw` that checks three things:

1. The result when the amount is less than the balance.
2. The result when the amount is *equal* to the balance.
3. The error when the amount is more than the balance.

### Given
```python
from pytest import raises


def withdraw(balance: int, amount: int) -> int:
    if amount > balance:
        raise ValueError("not enough money")
    return balance - amount
```

### Solution
```python
def test_withdraw():
    assert withdraw(50, 20) == 30
    assert withdraw(50, 50) == 0
    with raises(ValueError):
        withdraw(50, 51)
```

### Check
```python
try:
    test_withdraw()
except BaseException:
    raise AssertionError("Your test fails on a correct withdraw. Check each expected value by hand, and which call is in the with statement.")
```

### Check
```python
from pytest import raises


def withdraw(balance: int, amount: int) -> int:
    return balance - amount


...
try:
    test_withdraw()
except BaseException:
    pass
else:
    raise AssertionError("Your test should catch a withdraw that never raises an error. Did you test an amount that is more than the balance?")
```

### Check
```python
from pytest import raises


def withdraw(balance: int, amount: int) -> int:
    if amount >= balance:
        raise ValueError("not enough money")
    return balance - amount


...
try:
    test_withdraw()
except BaseException:
    pass
else:
    raise AssertionError("Your test should catch a withdraw that doesn't let you take out the whole balance. Did you test that?")
```

### Check
```python
from pytest import raises


def withdraw(balance: int, amount: int) -> int:
    if amount > balance:
        raise ValueError("not enough money")
    return 0


...
try:
    test_withdraw()
except BaseException:
    pass
else:
    raise AssertionError("Your test should catch a withdraw that always returns 0. Did you test an amount that is less than the balance?")
```

### Wrong
```python
def test_withdraw():
    assert withdraw(50, 20) == 30
    with raises(ValueError):
        withdraw(50, 51)
```

### Wrong
```python
def test_withdraw():
    assert withdraw(50, 20) == 30
    with raises(ValueError):
        withdraw(50, 50)
```

### Hint
Use `assert` for the first two, and a `with` statement for the third.
Work out each new balance by hand.

### Toolbox
```python
from pytest import raises

with raises(ValueError):
    withdraw(50, 51)
```
Test that a call raises an error.
