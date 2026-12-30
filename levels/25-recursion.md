---
id: recursion
title: Recursion
---

A function can solve a problem by calling itself to solve a smaller version of the same problem.

## A function that calls itself
id: recursion-parts
type: click
difficulty: beginner

Suppose that you're in a long line, and want to know how many people are ahead of you.
You could ask the person in front of you the same question, and add 1 to their answer.
They could do the same thing, and so on, until the question reaches the first person, who knows that the answer is 0.

Solving a problem this way is called **recursion**, and a function that calls itself is a *recursive* function.
Every recursive function needs two parts:

- A **base case** is a problem so small that the function knows the answer right away.
- A **recursive call** is where the function calls itself, to solve a smaller problem.

### Task
This function multiplies the integers from `1` to `n`.
For example, `factorial(4)` is 4 × 3 × 2 × 1, which is `24`.

### Code
```python
def factorial(n: int) -> int:
    if {{n == 0|3}}:
        return {{1|2}}
    return {{n|0}} * {{factorial(n - 1)|1}}

print({{factorial(4)|4}})
```

### Step
Click the *recursive call*.

### Step
Click the answer to the smallest problem.

### Step
Click the condition that checks for the *base case*.

### Step
Click the call that isn't recursive.

### Hint
The function has two `return` statements, one for each part.
Which one can return a value without calling a function?

### Toolbox
```python
def factorial(n: int) -> int:
    if n == 0:                   # base case
        return 1
    return n * factorial(n - 1)  # recursive call
```
The two parts of a recursive function.

### Terms
- **recursion**: solving a problem with a function that calls itself to solve a smaller version of the problem.
- **base case**: a problem so small that a recursive function can solve it without calling itself.
- **recursive call**: a call to a function from inside the same function.

## Follow the calls
id: trace-recursion
type: predict

A recursive call works like any other call.
The function that makes the call waits until the call returns, and then goes on from the same place.

Each call also has its own parameters and local variables.
So when `n` is `1` in one call, `n` is still `2` in the call that is waiting.

For example, this is how Python evaluates `factorial(3)`, the function from [the previous level](level:recursion-parts):

```text
factorial(3)
3 * factorial(2)
3 * (2 * factorial(1))
3 * (2 * (1 * factorial(0)))
3 * (2 * (1 * 1))
6
```

The calls go down to the base case, and then their answers come back up:

```text
factorial(3)   ↓   ↑   3 * 2 = 6
factorial(2)   ↓   ↑   2 * 1 = 2
factorial(1)   ↓   ↑   1 * 1 = 1
factorial(0)   └───┘   1 (base case)
```

### Task
What does this program print?

### Code
```python
def dive(n: int) -> None:
    if n == 0:
        print("bottom")
    else:
        print("down", n)
        dive(n - 1)
        print("up", n)

dive(2)
```

### Hint
After a recursive call returns, the function that was waiting still has one more line to run.
What is the value of `n` in that function?

### Toolbox
```python
def dive(n: int) -> None:
    if n > 0:
        print("down", n)  # before the smaller problem
        dive(n - 1)
        print("up", n)    # after the smaller problem
```
Code after a recursive call runs on the way back up.

## Down to the base case
id: count-digits
type: write
forbid: for, while, len, str(

To write a recursive function, answer two questions:

1. What is the smallest problem, and what is its answer?
2. If you had the answer to a slightly smaller problem, how would you use that answer?

For example, to find a power such as 2⁵, the smallest problem is 2⁰, which is `1`.
And if you knew 2⁴, you could multiply by 2 to get 2⁵:

```python
def power(base: int, exponent: int) -> int:
    if exponent == 0:
        return 1
    return base * power(base, exponent - 1)
```

You don't have to think about all of the calls at once.
Just assume that the recursive call returns the right answer to the smaller problem.

### Task
Write a recursive function named `count_digits` that takes an integer that isn't negative, and returns how many digits the integer has.
For example, `count_digits(4096)` returns `4`.
Don't use a loop, and don't convert the integer to a string.

### Starter
```python
def count_digits(n: int) -> int:
```

### Solution
```python
def count_digits(n: int) -> int:
    if n < 10:
        return 1
    return 1 + count_digits(n // 10)
```

### Check
```python
expect("count_digits(7)", count_digits(7), 1)
expect("count_digits(42)", count_digits(42), 2)
expect("count_digits(4096)", count_digits(4096), 4)
expect("count_digits(10)", count_digits(10), 2)
expect("count_digits(0)", count_digits(0), 1)
```

### Wrong
```python
def count_digits(n: int) -> int:
    if n == 0:
        return 0
    return 1 + count_digits(n // 10)
```

### Wrong
```python
def count_digits(n: int) -> int:
    if n <= 10:
        return 1
    return 1 + count_digits(n // 10)
```

### Hint
Which integers have only one digit?
To make the problem smaller, use an operator that removes the last digit: `4096` becomes `409`.

### Toolbox
```python
def count_digits(n: int) -> int:
    if n < 10:
        return 1
    return 1 + count_digits(n // 10)
```
Solve the smallest problem, and make the others smaller.

## When recursion goes wrong
id: recursion-mistakes
type: choose

If a recursive function never reaches a base case, the function keeps calling itself.
Python tracks every call that is waiting, so to avoid running out of memory, Python stops the program after about 1000 of them:

```text
RecursionError: maximum recursion depth exceeded
```

When you see a **`RecursionError`**, follow the first few calls by hand.
Is each problem smaller than the one before, and do the problems always end at a base case?

Not all mistakes in a recursive function cause this error, so check the results of the function too.

### Task
Each function has one mistake.
Which change fixes the function?

### Question
This program should print `10`, but stops with a `RecursionError`.

```python
def total(n: int) -> int:
    if n == 0:
        return 0
    return n + total(n)

print(total(4))
```
- [ ] Change `n == 0` to `n <= 0`
- [x] Change `total(n)` to `total(n - 1)`
- [ ] Change `total(n)` to `total(n + 1)`
- [ ] Change `return 0` to `return n`

### Question
This program should print `6`, but prints `None`.

```python
def halve(n: int) -> int:
    """Divide n by 2 until n is less than 10."""
    if n < 10:
        return n
    halve(n // 2)

print(halve(25))
```
- [ ] Change `return n` to `print(n)`
- [ ] Change `halve(n // 2)` to `n = halve(n // 2)`
- [ ] Change `n < 10` to `n <= 10`
- [x] Change `halve(n // 2)` to `return halve(n // 2)`

### Question
This program should print `9`, which is 5 + 3 + 1, but stops with a `RecursionError`.

```python
def every_other(n: int) -> int:
    if n == 0:
        return 0
    return n + every_other(n - 2)

print(every_other(5))
```
- [x] Change `n == 0` to `n <= 0`
- [ ] Change `n == 0` to `n == 1`
- [ ] Change `n - 2` to `n + 2`
- [ ] Change `return 0` to `return 1`

### Question
This program should print `8`, but stops with a `RecursionError`.

```python
def double_up(times: int) -> int:
    """Double the number 1 this many times."""
    return 2 * double_up(times - 1)
    if times == 0:
        return 1

print(double_up(3))
```
- [ ] Change `times == 0` to `times <= 0`
- [ ] Change `times - 1` to `times`
- [x] Move the `if` statement above the other `return` statement
- [ ] Change `return 1` to `return 0`

### Hint
Write down the argument of each call, such as 5, 3, 1, and see whether the function stops at the right one.
If the calls do end, check that every call returns its answer.

### Toolbox
- Is there a base case, before the recursive call?
- Is the argument of the recursive call smaller?
- Can the calls skip over the base case?
- Is the result of the recursive call returned?

Find the mistake in a recursive function.

### Terms
- **`RecursionError`**: an error that means too many calls are waiting, usually because a recursive function never reaches a base case.

## The first one and the rest
id: reverse-recursive
type: arrange

Recursion works for strings too, since a string is a first character followed by a shorter string.
In most cases, the smallest problem is the empty string.

For example, this function repeats each letter, so `stutter("hey")` returns `"hheeyy"`:

```python
def stutter(text: str) -> str:
    if text == "":
        return ""
    return text[0] * 2 + stutter(text[1:])
```

The slice `text[1:]` is everything after the first character.
For `"hey"`, the recursive call returns `"eeyy"`, and the function adds `"hh"` to the front.

### Task
Arrange the lines to finish the recursive function `backwards`, which returns the characters of a string in reverse order.
For example, `backwards("star")` returns `"rats"`.

### Starter
```python
def backwards(text: str) -> str:
```

### Solution
```python
def backwards(text: str) -> str:
    if text == "":
        return ""
    rest = backwards(text[1:])
    return rest + text[0]
```

### Extra
```python
rest = text[1:]
return text[0] + rest
```

### Check
```python
expect('backwards("star")', backwards("star"), "rats")
expect('backwards("a")', backwards("a"), "a")
expect('backwards("")', backwards(""), "")
```

### Wrong
```python
def backwards(text: str) -> str:
    if text == "":
        return ""
    rest = text[1:]
    return rest + text[0]
```

### Wrong
```python
def backwards(text: str) -> str:
    if text == "":
        return ""
    rest = backwards(text[1:])
    return text[0] + rest
```

### Hint
Suppose that the recursive call works, and turns `"tar"` into `"rat"`.
Where does the `"s"` go to make `"rats"`?

### Toolbox
```python
def backwards(text: str) -> str:
    if text == "":
        return ""
    return backwards(text[1:]) + text[0]
```
Split a string into its first character and the rest.

## Add up a list
id: sum-recursive
type: write
forbid: for, while, sum

A list can be split the same way as a string: `nums[0]` is the first element, and `nums[1:]` is a list of the rest.
If you split the list `[5]`, the rest is an empty list, so an empty list is usually the base case.

A loop is a simpler way to go through a list, but this kind of practice prepares you for problems that are hard to solve with loops.

### Task
Write a recursive function named `add_up` that takes a list of integers and returns their total.
The total of an empty list is `0`.
Don't use a loop or the function `sum`.

### Starter
```python
def add_up(nums: list[int]) -> int:
```

### Solution
```python
def add_up(nums: list[int]) -> int:
    if len(nums) == 0:
        return 0
    return nums[0] + add_up(nums[1:])
```

### Check
```python
nums = [5, 8, 2]
expect("add_up([5, 8, 2])", add_up(nums), 15)
expect("the list after the call", nums, [5, 8, 2])
expect("add_up([7])", add_up([7]), 7)
expect("add_up([])", add_up([]), 0)
expect("add_up([4, -4, 3])", add_up([4, -4, 3]), 3)
```

### Wrong
```python
def add_up(nums: list[int]) -> int:
    if len(nums) == 1:
        return nums[0]
    return nums[0] + add_up(nums[1:])
```

### Wrong
```python
def add_up(nums: list[int]) -> int:
    if len(nums) == 0:
        return 0
    return nums.pop() + add_up(nums)
```

### Hint
Suppose that you already know the total of `nums[1:]`.
What do you add to get the total of `nums`?

### Toolbox
```python
def add_up(nums: list[int]) -> int:
    if len(nums) == 0:
        return 0
    return nums[0] + add_up(nums[1:])
```
Split a list into its first element and the rest.

## Lists inside lists inside lists
id: sum-nested
type: arrange

To go through a [list of lists](level:list-of-lists), you can use two loops, one inside the other.
But what if some of the inner lists have lists inside them too, and you don't know how deep they go?

```python
data = [1, [2, 3], [4, [5, 6]]]
```

No number of nested loops works for every list like this one.
Recursion does, because an inner list is a smaller version of the same problem.

Use one loop for the elements of a list, and a recursive call for each element that is a list itself.
The call [`isinstance(item, list)`](level:subclass-inherits) tells you which elements those are.
A list that has no lists inside is the base case: the function doesn't call itself.

The folders on a computer have the same structure, since a folder can hold files and other folders.

### Task
Arrange the lines to finish the recursive function `add_all`, which returns the total of all the integers in a list, no matter how deep they are.
For example, `add_all([1, [2, 3], [4, [5, 6]]])` returns `21`.

### Starter
```python
def add_all(items: list) -> int:
```

### Solution
```python
def add_all(items: list) -> int:
    total = 0
    for item in items:
        if isinstance(item, list):
            total += add_all(item)
        else:
            total += item
    return total
```

### Extra
```python
total = add_all(item)
return add_all(item)
```

### Check
```python
expect("add_all([1, [2, 3], [4, [5, 6]]])", add_all([1, [2, 3], [4, [5, 6]]]), 21)
expect("add_all([5, 10])", add_all([5, 10]), 15)
expect("add_all([[[7]], 1])", add_all([[[7]], 1]), 8)
expect("add_all([[], []])", add_all([[], []]), 0)
```

### Wrong
```python
def add_all(items: list) -> int:
    total = 0
    for item in items:
        if isinstance(item, list):
            total = add_all(item)
        else:
            total += item
    return total
```

### Wrong
```python
def add_all(items: list) -> int:
    total = 0
    for item in items:
        if isinstance(item, list):
            return add_all(item)
        else:
            total += item
    return total
```

### Hint
Each element is either an integer or a list, and both kinds make the total larger.
How do you get the total of an inner list?

### Toolbox
```python
for item in items:
    if isinstance(item, list):
        total += add_all(item)  # an inner list
    else:
        total += item
```
Go through lists nested to any depth.

## Loop or recursion?
id: loop-or-recursion
type: choose

Any problem that you can solve with a loop can also be solved with recursion, and the other way around.
So choose the one that makes the code easier to understand:

- A loop fits data that is in a row, or steps that repeat.
- Recursion fits data that has smaller versions of itself inside, to any depth.

In Python, a loop is also faster, and has no limit on how many times it repeats.

### Task
Which one fits each job better?

### Question
Find the total size of a folder, including all the folders inside.
- [ ] A loop alone
- [x] Recursion

### Question
Find the average of a million temperatures in a list.
- [x] A loop alone
- [ ] Recursion

### Question
Keep asking the user for a password until the password is correct.
- [x] A loop alone
- [ ] Recursion

### Question
Print a comment and its replies, when each reply is a comment that can have replies too.
- [ ] A loop alone
- [x] Recursion

### Hint
Look for data that contains more data of the same kind.
How many waiting calls would each job need?

### Toolbox
- **loop**: go through a sequence, or repeat until something changes
- **recursion**: go through data that is nested to any depth

Choose between a loop and recursion.
