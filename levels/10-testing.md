---
id: tests
title: Testing with assert
---

An assert statement checks that a function gives the result you expect.

## What assert does
id: assert-basics
type: choose

An **assert statement** checks a condition: `assert square(3) == 9`.
If the condition is `True`, nothing happens and the program goes on.
If the condition is `False`, Python raises an **`AssertionError`**.
A **test** is a function full of asserts, which `pytest` runs and reports on.

The **expected value** (the `9`) must come from working out the answer yourself, by hand, from the problem.
If you copy it from what your function returns, the test only checks that the function does what it already does, bugs and all.

### Task
Choose the correct answer to each question.

### Question
Where should the expected value in a test come from?
- [ ] Use any value; the test only checks that the function runs
- [ ] Run the function, and copy what it returns
- [x] Work it out by hand from the description of the problem

### Question
What happens when `assert total == 10` runs and `total` is `9`?
- [ ] It prints `False`
- [x] It raises an `AssertionError`
- [ ] It changes `total` to `10`

### Question
Which is the best way to test that `is_even(7)` returns `False`?
- [x] `assert not is_even(7)`
- [ ] `assert is_even(7) == False`
- [ ] `assert is_even(7) != True`

### Question
What happens when `assert total == 10` runs and `total` is `10`?
- [ ] It prints `True`
- [x] Nothing; the program continues with the next line
- [ ] It raises an `AssertionError`

### Question
Which is the best way to test that `is_even(4)` returns `True`?
- [ ] `assert True`
- [ ] `assert is_even(4) == True`
- [x] `assert is_even(4)`

### Hint
An assert is silent when it passes.
For Booleans, `assert x` and `assert not x` read better than comparing with `True` or `False`.

### Toolbox
```python
assert double(5) == 10
assert is_even(4)
assert not is_even(7)
```
Check results with assert.

### Terms
- **assert statement**: a statement that raises an `AssertionError` if its condition is `False`.
- **`AssertionError`**: an error that means an assert statement's condition didn't hold.
- **test**: a function of asserts that checks another function's results.
- **expected value**: the correct answer, worked out by hand, that a test compares against.

## Which tests fail?
id: failing-asserts
type: click

A failing test means the function has a bug, as long as the expected value is right.
To decide whether an assert passes, trace the call by hand and compare the result with the expected value.

### Task
This function has a bug: its `return` is indented too far, so it is inside the loop.

### Code
```python
def count_evens(nums: list[int]) -> int:
    count = 0
    for n in nums:
        if n % 2 == 0:
            count += 1
        return count

{{assert count_evens([]) == 0|1}}
{{assert count_evens([2]) == 1|0}}
{{assert count_evens([1, 2]) == 1|1}}
{{assert count_evens([3]) == 0|0}}
{{assert count_evens([4, 6]) == 2|1}}
```

### Step
Click every assert that *fails*.

### Hint
The function returns at the end of the first time through the loop.
If the loop never runs, the function reaches its end without a return.
What does a function return then?

### Toolbox
```python
for n in nums:
    ...
return count  # after the loop
```
Trace each test by hand.

## Write an assert
id: write-assert
type: write
require: assert, double, average, approx

To write a test, read the problem, choose an input, and work out by hand what the function should return.
Then write that as an assert, with the call on the left of `==` and the expected value on the right.

Don't run the function to find the expected value: a test that copies the function's answer can't catch its bugs.

A function that returns a `float` can be off by a tiny [round-off error](level:float-roundoff), so don't compare its result with `==` alone.
Instead, import `approx` from `pytest`, and compare with it, which allows a tiny difference:

```python
from pytest import approx

assert ratio(1, 3) == approx(0.3333333)
```

### Task
Write at least three assert statements, which check that:

1. `double(5)` returns `10`.
2. `double` returns the right answer for another input of your choice.
3. `average(0.1, 0.2)` returns `0.15`, using `approx`.

### Given
```python
def double(n: int) -> int:
    return n * 2


def average(a: float, b: float) -> float:
    return (a + b) / 2
```

### Solution
```python
from pytest import approx

assert double(5) == 10
assert double(-3) == -6
assert average(0.1, 0.2) == approx(0.15)
```

### Check
```python
def double(n: int) -> int:
    if n == 5:
        return 10
    return n * 2 + 1


def average(a: float, b: float) -> float:
    return (a + b) / 2


try:
    ...
except AssertionError:
    pass
else:
    raise AssertionError("Your asserts pass when double is right only for 5. Check double with a second input, too.")
```

### Check
```python
def double(n: int) -> int:
    if n == 5:
        return 11
    return n * 2


def average(a: float, b: float) -> float:
    return (a + b) / 2


try:
    ...
except AssertionError:
    pass
else:
    raise AssertionError("Your asserts pass when double(5) is wrong. Check double(5), as the task says.")
```

### Check
```python
def double(n: int) -> int:
    return n * 2


def average(a: float, b: float) -> float:
    if a == 0.1 and b == 0.2:
        return 0.2
    return (a + b) / 2


try:
    ...
except AssertionError:
    pass
else:
    raise AssertionError("Your asserts pass when average(0.1, 0.2) is wrong. Check that call, as the task says.")
```

### Wrong
```python
from pytest import approx

assert double(5) == 10
assert average(0.1, 0.2) == approx(0.15)
```

### Hint
Start with `from pytest import approx`.
For the second check of `double`, pick another input and work out the answer by hand.
Then put `approx(...)` around the expected average.

### Toolbox
```python
from pytest import approx

assert double(5) == 10
assert ratio(1, 3) == approx(0.3333333)
```
Assert that a call returns the expected value, or close to it for a float.

## Reach every line
id: reach-this-line
type: click

Good tests make every line of a function run.
When every line runs in at least one test, the tests have **statement coverage**.

To find the lines a call reaches, trace it: a condition decides whether the lines under it run, and `return` ends the call right away, so the lines after it don't run for that call.

### Task
Look at this function and the calls below it.

### Code
```python
def describe(n: int) -> str:
    if n < 0:
        return "negative"
    elif n % 2 == 0:
        return "even"
    return "odd"

print({{describe(-4)|3}})
print({{describe(0)|1,2,3}})
print({{describe(7)|2}})
print({{describe(12)|1,2,3}})
print({{describe(-1)|3}})
```

### Step
Click every call that runs the line `return "even"`.

### Step
Click every call that runs the line `elif n % 2 == 0:`.

### Step
Click every call that could be removed on its own, and every line of `describe` would still run in one of the other calls.

### Hint
Trace each call.
For `describe(-4)`, the first `return` ends the call, so the `elif` line never runs.
For the last step, find the lines that only one call reaches.

### Toolbox
```python
assert describe(-4) == "negative"
assert describe(6) == "even"
assert describe(7) == "odd"
```
Test every branch, so every line runs.

### Terms
- **statement coverage**: tests that run every line of a function at least once.

## Test the edge cases
id: edge-cases
type: write
require: assert, count_evens

An **edge case** is an input at the edge of what the function handles, where bugs like to hide: an empty list or string, a single element, no matches at all, or all matches.
Good tests cover the ordinary cases and the edge cases.

### Task
`count_evens` returns how many numbers in a list are even.
Write two asserts: one that checks the result for an *empty list*, and one for a list that has *no even numbers*.

### Given
```python
def count_evens(nums: list[int]) -> int:
    count = 0
    for n in nums:
        if n % 2 == 0:
            count += 1
    return count
```

### Solution
```python
assert count_evens([]) == 0
assert count_evens([1, 3, 5]) == 0
```

### Check
```python
def count_evens(nums: list[int]) -> int:
    count = 0
    for n in nums:
        if n % 2 == 0:
            count += 1
        return count


try:
    ...
except AssertionError:
    pass
else:
    raise AssertionError("Your asserts should catch a count_evens whose return is inside the loop. Did you test an empty list?")
```

### Check
```python
def count_evens(nums: list[int]) -> int:
    return len(nums)


try:
    ...
except AssertionError:
    pass
else:
    raise AssertionError("Your asserts should catch a count_evens that counts every number. Did you test a list with no even numbers?")
```

### Wrong
```python
assert count_evens([2, 4]) == 2
```

### Hint
What should `count_evens([])` return?
What about `count_evens([1, 3])`?

### Toolbox
```python
assert count_evens([]) == 0
assert count_evens([1, 3, 5]) == 0
```
Test the edge cases.

### Terms
- **edge case**: an unusual input, such as an empty list, where a function is most likely to go wrong.

## Import what you test
id: import-module
type: choose

Tests usually live in a separate file, a module that imports the functions it tests.
There are two ways to import:

- `import shapes` loads the module `shapes.py`, and you reach what's inside it with dot notation.
- `from shapes import area` loads it too, and lets you use `area` without the module's name.

Importing a module runs all of its top-level code.
That's why code that should run only when the file itself is run goes in a main block.

### Task
In each question, `shapes.py` defines a function named `area`.

### Question
After `from shapes import area`, which call works?
- [ ] `shapes.area(2, 3)`
- [x] `area(2, 3)`
- [ ] `import.area(2, 3)`

### Question
`shapes.py` has `print("Loading shapes")` at the top level, and `print(area(2, 3))` in its main block.
What does `import shapes` print in another file?
- [ ] Nothing, because imported code doesn't run
- [x] `Loading shapes`, and nothing else
- [ ] `Loading shapes`, and then `6`

### Question
`test_shapes.py` tests the `area` function.
Which line lets its tests call `area(2, 3)`?
- [x] `from shapes import area`
- [ ] `import area`
- [ ] `from area import shapes`

### Question
After `import shapes`, which call works?
- [ ] `area(2, 3)`
- [ ] `shapes(area, 2, 3)`
- [x] `shapes.area(2, 3)`

### Hint
`import shapes` keeps the module's name in front of everything in it.
`from shapes import area` brings in just `area`.
A main block runs only when its own file is run.

### Toolbox
```python
import shapes            # then shapes.area(2, 3)
from shapes import area  # then area(2, 3)
```
Two ways to import.

## Write a test function
id: test-function
type: write
require: def test_count_long, assert

Testing tools such as pytest look for functions whose names start with `test_`, run each one, and report any assert that fails.
A **test function** has no parameters and returns nothing; its body is a list of asserts:

```python
def test_double() -> None:
    assert double(0) == 0
    assert double(4) == 8
```

### Task
`count_long(words, size)` returns how many of the words have more than `size` letters.
Write a test function named `test_count_long` with at least three asserts: one for an empty list, one for a list with no long words, and one for a list that mixes long words with words of exactly `size` letters.

### Given
```python
def count_long(words: list[str], size: int) -> int:
    count = 0
    for word in words:
        if len(word) > size:
            count += 1
    return count
```

### Solution
```python
def test_count_long() -> None:
    assert count_long([], 3) == 0
    assert count_long(["hi", "cat"], 3) == 0
    assert count_long(["tree", "dog", "apple", "sun"], 3) == 2
```

### Check
```python
try:
    test_count_long()
except AssertionError:
    raise AssertionError("Your test fails on a correct count_long. Check each expected value by hand.")
```

### Check
```python
def count_long(words: list[str], size: int) -> int:
    count = 0
    for word in words:
        if len(word) >= size:
            count += 1
    return count


...
try:
    test_count_long()
except AssertionError:
    pass
else:
    raise AssertionError("Your test should catch a count_long that counts words of exactly size letters. Did you test one?")
```

### Check
```python
def count_long(words: list[str], size: int) -> int:
    count = 0
    for word in words:
        if len(word) > size:
            count += 1
        return count


...
try:
    test_count_long()
except AssertionError:
    pass
else:
    raise AssertionError("Your test should catch a count_long whose return is inside the loop. Did you test an empty list, and a list with several long words?")
```

### Check
```python
def count_long(words: list[str], size: int) -> int:
    return len(words)


...
try:
    test_count_long()
except AssertionError:
    pass
else:
    raise AssertionError("Your test should catch a count_long that counts every word. Did you test a list with no long words?")
```

### Wrong
```python
def test_count_long() -> None:
    assert count_long([], 3) == 0
    assert count_long(["hi", "tree", "apple"], 3) == 2
```

### Hint
The function's name starts with `test_`, it has no parameters, and its body is one assert for each case.
Work out each expected value by hand.

### Toolbox
```python
def test_double() -> None:
    assert double(0) == 0
    assert double(4) == 8
```
A test function for pytest.

### Terms
- **test function**: a function whose name starts with `test_`, holding asserts that a tool such as pytest runs.

## Test that a list didn't change
id: test-unchanged
type: arrange

A function that takes a list might [change the caller's list](level:copy-list-first) by mistake.
The value that the function returns can still be correct, so a test that checks only that value won't notice.

To find a mistake like this, a test needs to look at the list itself after the call.
That is possible only if the test has a variable that refers to the list.

### Task
`top_two(scores)` returns the two largest scores, from largest to smallest, and must not change the list.
Arrange the lines to finish the test, which checks both the result and the original list.

### Given
```python
def top_two(scores: list[int]) -> list[int]:
    ordered = sorted(scores, reverse=True)
    return [ordered[0], ordered[1]]
```

### Starter
```python
def test_top_two() -> None:
```

### Solution
```python
def test_top_two() -> None:
    scores = [70, 95, 80]
    result = top_two(scores)
    assert result == [95, 80]
    assert scores == [70, 95, 80]
```

### Extra
```python
scores = top_two(scores)
assert scores == [95, 80, 70]
```

### Check
```python
try:
    test_top_two()
except AssertionError:
    raise AssertionError("Your test fails on a correct top_two. What should the original list be after the call?")
```

### Check
```python
def top_two(scores: list[int]) -> list[int]:
    scores.sort(reverse=True)
    return [scores[0], scores[1]]


...
try:
    test_top_two()
except AssertionError:
    pass
else:
    raise AssertionError("Your test should catch a top_two that sorts the original list. When does your test check that list?")
```

### Check
```python
def top_two(scores: list[int]) -> list[int]:
    ordered = sorted(scores)
    return [ordered[0], ordered[1]]


...
try:
    test_top_two()
except AssertionError:
    pass
else:
    raise AssertionError("Your test should catch a top_two that returns the smallest scores.")
```

### Wrong
```python
def test_top_two() -> None:
    scores = [70, 95, 80]
    assert scores == [70, 95, 80]
    result = top_two(scores)
    assert result == [95, 80]
```

### Wrong
```python
def test_top_two() -> None:
    scores = [70, 95, 80]
    scores = top_two(scores)
    assert scores == [70, 95, 80]
```

### Wrong
```python
def test_top_two() -> None:
    scores = [70, 95, 80]
    result = top_two(scores)
    assert result == [95, 80]
    assert scores == [95, 80, 70]
```

### Hint
Which line could change the list?
Checking the list before that line doesn't prove anything.

### Toolbox
```python
nums = [3, 1, 2]
result = top_two(nums)
assert nums == [3, 1, 2]  # still the same
```
Test that a function leaves its argument alone.
