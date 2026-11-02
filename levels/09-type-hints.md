---
id: hints
title: Type hints
week: 7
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
Fill in the blanks with `int`, `float`, `str`, or `None`. `total` is a `float`; work out the other types from the names and the code.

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
A count is a whole number, and `/` always gives a `float`. `greet` has no return statement.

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

For a list, a set, or a dictionary, the hint also says what is inside it:

| Hint | Means |
| --- | --- |
| `list[int]` | a list of integers |
| `list[str]` | a list of strings |
| `set[str]` | a set of strings |
| `dict[str, int]` | a dictionary from string keys to integer values |
| `tuple` | a tuple |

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
`word_lengths(["hi", "hello"])` returns `{"hi": 2, "hello": 5}`.
- [ ] `def word_lengths(words: list[str]) -> list[int]:`
- [x] `def word_lengths(words: list[str]) -> dict[str, int]:`
- [ ] `def word_lengths(words: dict[str, int]) -> list[str]:`

### Hint
Look at the type of each argument, and the type of the value the function returns. In a `dict[...]` hint, the key type comes first.

### Toolbox
```python
def evens(nums: list[int]) -> list[int]:
def word_lengths(words: list[str]) -> dict[str, int]:
```
Type hints for containers.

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

The body can return a condition directly, since a condition is already `True` or `False`.

### Task
Write a function named `is_teen` with type hints. It takes an `int` parameter named `age`, and returns `True` if `age` is from 13 through 19, and `False` otherwise.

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

### Hint
Teens are 13 through 19. A parameter's type goes after its name and a colon, and the return type goes after `->`.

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

A **counter** is an accumulator that adds 1 each time something happens.
Put an if statement inside the loop to count only the elements that pass a test.
Here, write the counter inside a function with type hints.

### Task
Write a function named `count_negatives` with type hints. It takes a list of integers named `temps`, and returns how many of them are less than 0. Use a for loop.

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

### Hint
The parameter is a list of integers, and the function returns an integer. Count with a variable that starts at 0.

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
