---
id: tests
title: Testing with assert
week: 7
---

An assert statement checks that a function gives the result you expect.

## What assert does
id: assert-basics
type: choose

An **assert statement** checks a condition: `assert double(5) == 10`.
If the condition is `True`, nothing happens and the program goes on.
If the condition is `False`, Python raises an `AssertionError`.
A **test** is a function full of asserts, which `pytest` runs and reports on.

The **expected value** (the `10`) must come from working out the answer yourself, by hand, from the problem.
If you copy it from what your function returns, the test only checks that the function does what it already does, bugs and all.

### Task
Choose the correct answer to each question.

### Question
What happens when `assert total == 10` runs and `total` is `10`?
- [x] Nothing; the program continues with the next line
- [ ] It prints `True`
- [ ] It raises an `AssertionError`

### Question
What happens when `assert total == 10` runs and `total` is `9`?
- [ ] It prints `False`
- [x] It raises an `AssertionError`
- [ ] It changes `total` to `10`

### Question
Which is the best way to test that `is_even(4)` returns `True`?
- [x] `assert is_even(4)`
- [ ] `assert is_even(4) == True`
- [ ] `assert True`

### Question
Which is the best way to test that `is_even(7)` returns `False`?
- [ ] `assert is_even(7) == False`
- [x] `assert not is_even(7)`
- [ ] `assert is_even(7) != True`

### Question
Where should the expected value in a test come from?
- [ ] Run the function, and copy what it returns
- [x] Work it out by hand from the description of the problem
- [ ] Use any value; the test only checks that the function runs

### Hint
An assert is silent when it passes. For Booleans, `assert x` and `assert not x` read better than comparing with `True` or `False`.

### Toolbox
```python
assert double(5) == 10
assert is_even(4)
assert not is_even(7)
```
Check results with assert.

### Terms
- **assert statement**: a statement that raises an `AssertionError` if its condition is false.
- **test**: a function of asserts that checks another function's results.
- **expected value**: the correct answer, worked out by hand, that a test compares against.

## Write an assert
id: write-assert
type: write
lines: 1
require: assert, double

### Task
Write an assert statement that checks that `double(5)` returns `10`.

### Given
```python
def double(n: int) -> int:
    return n * 2
```

### Solution
```python
assert double(5) == 10
```

### Check
```python
def double(n: int) -> int:
    return n * 3


try:
    ...
except AssertionError:
    pass
else:
    raise AssertionError("Your assert should fail when double is wrong, but it passed.")
```

### Hint
`assert`, then the call, then `==`, then the expected value.

### Toolbox
```python
assert double(5) == 10
```
Assert that a call returns the expected value.

## Which tests fail?
id: failing-asserts
type: click

A failing test means the function has a bug, as long as the expected value is right.
To decide whether an assert passes, trace the call by hand and compare the result with the expected value.

### Task
This function has a bug: its `return` is indented one level too far, so it is inside the loop.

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
Click every assert that **fails**.

### Hint
The function returns at the end of the first time through the loop. If the loop never runs, the function reaches its end without a return. What does a function return then?

### Toolbox
```python
for n in nums:
    ...
return count      # after the loop
```
Trace each test by hand.

## Test the edge cases
id: edge-cases
type: write
require: assert, count_evens

An **edge case** is an input at the edge of what the function handles, where bugs like to hide: an empty list or string, a single element, no matches at all, or all matches.
Good tests cover the ordinary cases and the edge cases.

### Task
`count_evens` returns how many numbers in a list are even. Write two asserts: one that checks the result for an **empty list**, and one for a list that has **no even numbers**.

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

### Hint
What should `count_evens([])` return? What about `count_evens([1, 3])`?

### Toolbox
```python
assert count_evens([]) == 0
assert count_evens([1, 3, 5]) == 0
```
Test the edge cases.

### Terms
- **edge case**: an unusual input, such as an empty list, where a function is most likely to go wrong.
