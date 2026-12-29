---
id: hints
title: Type hints
---

Type hints document what a function takes and returns, so an editor can catch mistakes.

## Add type hints
id: hints-fill
type: fill

A **type hint** says what type a parameter should be, or what type a function returns.
Write it after a colon for a parameter, and after `->` for the return value:

```python
def pizza_cost(diameter: float, toppings: int, delivery: bool) -> float:
```

Python itself ignores type hints; the program runs the same with or without them.
But an editor such as VS Code reads them and underlines code that passes the wrong type.
A function that only prints, and returns nothing, is marked `-> None`.
With type hints, the docstring doesn't need to repeat the types, so `Args:` and `Returns:` describe only what each value means.

### Task
Fill in the blanks with `int`, `float`, `str`, or `None`.
`total` is a `float`; work out the other types from the names and the code.

### Code
```python
def average(total: ___, count: ___) -> ___:
    """Return the average of count numbers that add up to total.

    Args:
        total: The sum of the numbers.
        count: How many numbers there are.

    Returns:
        The average.
    """
    return total / count


def greet(name: ___) -> ___:
    """Print a greeting.

    Args:
        name: Who to greet.
    """
    print(f"Hello, {name}!")
```

### Solution
```python
def average(total: float, count: int) -> float:
    """Return the average of count numbers that add up to total.

    Args:
        total: The sum of the numbers.
        count: How many numbers there are.

    Returns:
        The average.
    """
    return total / count


def greet(name: str) -> None:
    """Print a greeting.

    Args:
        name: Who to greet.
    """
    print(f"Hello, {name}!")
```

### Hint
A count is a whole number, and `/` always gives a `float`.
`greet` has no return statement.

### Toolbox
```python
def average(total: float, count: int) -> float:
    ...

def greet(name: str) -> None:
    ...
```
Type hints for parameters and return values.

### Terms
- **type hint**: a note such as `: int` or `-> str` that says what type a parameter or return value should be.

## Hints for containers
id: hints-containers
type: choose

For a list or a tuple, the hint also says what is inside it.
A list's elements all have the same type, so its hint names one type.
A tuple usually has a fixed number of elements, which may have different types, so its hint names the type of each element, in order:

| Hint | Means | Example |
| --- | --- | --- |
| `list[int]` | a list of integers | `[3, 1, 2]` |
| `list[str]` | a list of strings | `["hi", "yo"]` |
| `tuple[str, float]` | a string and a float | `("pi", 3.14)` |
| `tuple[int, int]` | two integers | `(3, 4)` |

A bare hint such as `list` or `tuple` is correct too, but it says only that the value is a list or a tuple.
The more specific hint also says what is inside it, so an editor can catch more mistakes, such as adding a number to one of the strings in a list of strings.

### Task
Choose the function header that matches each description.

### Question
`count_vowels("banana")` returns `3`.
- [ ] `def count_vowels(text: int) -> str:`
- [x] `def count_vowels(text: str) -> int:`
- [ ] `def count_vowels(text: str) -> str:`

### Question
`evens([1, 2, 4])` returns `[2, 4]`.
- [ ] `def evens(nums: int) -> int:`
- [ ] `def evens(nums: list[int]) -> int:`
- [x] `def evens(nums: list[int]) -> list[int]:`

### Question
`show_report(scores)` prints a table of the scores in a list of floats, and returns nothing.
- [x] `def show_report(scores: list[float]) -> None:`
- [ ] `def show_report(scores: list[float]) -> str:`
- [ ] `def show_report(scores: float) -> None:`

### Question
`longest(["hi", "hello"])` returns `("hello", 5)`, the longest word and its length.
- [x] `def longest(words: list[str]) -> tuple[str, int]:`
- [ ] `def longest(words: list[str]) -> tuple[int, str]:`
- [ ] `def longest(words: tuple[str, int]) -> list[str]:`

### Question
`initials(names)` returns a list of strings.
Which return type hint says the most about it?
- [ ] `-> list`
- [x] `-> list[str]`
- [ ] `-> str`

### Hint
Look at the type of each argument, and the type of the value the function returns.
A `tuple[...]` hint lists the types of the elements in order, and a specific hint says more than a bare one.

### Toolbox
```python
def evens(nums: list[int]) -> list[int]:
def longest(words: list[str]) -> tuple[str, int]:
```
Type hints for lists and tuples.

## Calls that don't match
id: hints-mismatch
type: click
difficulty: intermediate

An editor compares every call with the function's type hints, and underlines an argument of the wrong type.
Python doesn't compare them, so what happens when the program runs depends on the code in the function.
The wrong type may cause a `TypeError`, or the function may give a wrong answer, or everything may seem fine.

An `int` is always allowed where the hint is `float`, because any integer can be used as a number with a decimal point.
The opposite isn't true: a `float` doesn't match the hint `int`.

### Task
Look at these functions, and the calls below them.

### Code
```python
def repeat(word: str, times: int) -> {{str|0}}:
    return word * times

def total(nums: list[int]) -> {{int|0}}:
    return sum(nums)

def half(number: float) -> {{int|1}}:
    return number / 2

{{repeat("ha", 3)|0}}
{{repeat("ha", "3")|2}}
{{repeat(3, "ha")|2,3}}
{{total([4, 8])|0}}
{{total(["4", "8"])|2}}
{{half(7)|0}}
{{half("7")|2}}
```

### Step
Click the *return type* that is wrong.

### Step
Click every call with an argument that *doesn't match* its type hint.

### Step
Click the call that doesn't match the type hints, but *runs without an error* anyway.

### Hint
What type does `/` always give?
For the last step, the order of a string and an integer doesn't matter to `*`.

### Toolbox
```python
def half(number: float) -> float:
    return number / 2

half(7)    # an int is fine for a float
half("7")  # an editor underlines "7"
```
Match the arguments to the type hints.

## Write a function with hints
id: hints-is-teen
type: write
require: : int, -> bool

From now on, the functions you write in this app should have type hints.

To write a header from a description, read it one piece at a time: the function's name, each parameter's name and type, and then the type of the value that comes back.
A function that answers a yes-or-no question returns a `bool`, and its name often starts with `is_` or `has_`:

```python
def has_vowel(word: str) -> bool:
```

The body can [return a condition directly](level:return-boolean), since a condition is already `True` or `False`.

### Task
Write a function named `is_teen` with type hints.
It takes an `int` parameter named `age`, and returns `True` if `age` is from 13 through 19, and `False` otherwise.

### Solution
```python
def is_teen(age: int) -> bool:
    return 13 <= age <= 19
```

### Check
```python
expect("is_teen(13)", is_teen(13), True)
expect("is_teen(19)", is_teen(19), True)
expect("is_teen(12)", is_teen(12), False)
expect("is_teen(20)", is_teen(20), False)
```

### Wrong
```python
def is_teen(age: int) -> bool:
    return 13 < age < 19
```

### Hint
Teens are 13 through 19.
A parameter's type goes after its name and a colon, and the return type goes after `->`.

### Toolbox
```python
def is_teen(age: int) -> bool:
    return 13 <= age <= 19
```
A function with type hints.

## Count the matches
id: count-negatives
type: write
require: : list[int], -> int, for

A **counter** is an [accumulator](level:accumulate-sum) that adds 1 each time something happens.
Put an if statement inside the loop to count only the elements that pass a test:

```python
count = 0
for score in scores:
    if score >= 90:
        count += 1
```

### Task
Write a function named `count_negatives` with type hints.
It takes a list of integers named `temps`, and returns how many of them are less than 0.
Use a for loop.

### Solution
```python
def count_negatives(temps: list[int]) -> int:
    count = 0
    for t in temps:
        if t < 0:
            count += 1
    return count
```

### Check
```python
expect("count_negatives([12, -3, 0, -8, 5])", count_negatives([12, -3, 0, -8, 5]), 2)
expect("count_negatives([1, 2, 3])", count_negatives([1, 2, 3]), 0)
expect("count_negatives([-1])", count_negatives([-1]), 1)
expect("count_negatives([])", count_negatives([]), 0)
```

### Wrong
```python
def count_negatives(temps: list[int]) -> int:
    count = 0
    for t in temps:
        if t <= 0:
            count += 1
    return count
```

### Hint
The parameter is a list of integers, and the function returns an integer.
Count with a variable that starts at 0.

### Toolbox
```python
count = 0
for t in temps:
    if t < 0:
        count += 1
```
Count the elements that pass a test.

### Terms
- **counter**: an accumulator that goes up by 1 each time something happens.

## Nothing to return
id: is-none
type: predict

Sometimes a function has no answer to give, such as the first vowel in `"sky"`.
Then it can return `None`, Python's value for "nothing", and its type hint says so with `|`, which means "or": `-> str | None` returns a string *or* `None`.

To check for `None`, use the **`is` operator** (or `is not`), which tells whether two values are the very same object:

```python
price = lookup_price("soup")
if price is None:
    print("Not on the menu")
```

There is only one `None`, so `is None` is the exact test (and the one style guides ask for); keep `==` for comparing values.

### Task
After this code runs, what is the value of each expression?

### Code
```python
def first_vowel(word: str) -> str | None:
    for ch in word:
        if ch in "aeiou":
            return ch
    return None


a = first_vowel("tree")
b = first_vowel("sky")
```

### Items
```python
a
b
a is None
b is None
a is not None
```

### Hint
`"tree"` has a vowel, and the loop returns the first one it finds.
`"sky"` has none, so the loop ends, and the function returns `None`.

### Toolbox
```python
def first_vowel(word: str) -> str | None:
    ...

if result is None:
    ...
```
Return a value or `None`, and check for `None` with `is`.

### Terms
- **`is` operator**: an operator that tells whether two values are the very same object, as in `x is None`.

## The largest even number
id: best-or-none
type: arrange

`None` is also useful as a starting value, when a loop looks for something that may not be there.
Until the loop finds the first one, `None` means "nothing yet."
If the loop never finds one, `None` is still the value at the end, and the function can return it.

Be careful with comparisons, though.
`None` isn't a number, so `5 > None` causes a `TypeError`.
Check for `None` first, and remember that [`or` stops early](level:logical-operators): if the left side is `True`, Python doesn't evaluate the right side.

### Task
Arrange the lines to finish the function `largest_even`, which takes a list of integers and returns the largest even number in the list, or `None` if there are no even numbers.

### Starter
```python
def largest_even(nums: list[int]) -> int | None:
```

### Solution
```python
def largest_even(nums: list[int]) -> int | None:
    best = None
    for n in nums:
        if n % 2 == 0:
            if best is None or n > best:
                best = n
    return best
```

### Extra
```python
best = 0
if n > best:
```

### Check
```python
expect("largest_even([3, 8, 4, 9])", largest_even([3, 8, 4, 9]), 8)
expect("largest_even([2, 6])", largest_even([2, 6]), 6)
expect("largest_even([-4, -2, -7])", largest_even([-4, -2, -7]), -2)
expect("largest_even([1, 5])", largest_even([1, 5]), None)
expect("largest_even([])", largest_even([]), None)
```

### Wrong
```python
def largest_even(nums: list[int]) -> int | None:
    best = 0
    for n in nums:
        if n % 2 == 0:
            if best is None or n > best:
                best = n
    return best
```

### Wrong
```python
def largest_even(nums: list[int]) -> int | None:
    best = None
    for n in nums:
        if n % 2 == 0:
            if n > best:
                best = n
    return best
```

### Hint
Follow `largest_even([1, 5])` and `largest_even([-4, -2])` through your code.
What should `best` be before the loop has found an even number?

### Toolbox
```python
best = None
for n in nums:
    if best is None or n > best:
        best = n
```
Start with `None` when there may be nothing to find.
