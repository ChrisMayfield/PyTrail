---
id: comps
title: Comprehensions
---

A comprehension builds a list, set, or dictionary in a single line.

## Read a comprehension
id: read-comprehension
type: predict
difficulty: intermediate

A **list comprehension** is a short way to write the "build a new list in a loop" pattern:

```python
[expression for item in collection if condition]
```

The comprehension means: for each `item` in the `collection` that passes the `condition`, put the value of the `expression` in a new list.
The `if` part is optional.
With curly braces, the same idea makes a **set comprehension**, and `{key: value for ...}` makes a **dictionary comprehension**.

### Task
What does each expression evaluate to?

### Code
```python
nums = [1, 2, 3, 4]
words = ["hi", "hey", "yo"]
```

### Items
```python
[n * 10 for n in nums]
[n for n in nums if n > 2]
[w.upper() for w in words]
[len(w) for w in words if w.startswith("h")]
{len(w) for w in words}
{w: len(w) for w in words}
```

### Hint
Read each comprehension starting at the `for`: for each item, if it passes the test, compute the expression at the front.

### Toolbox
```python
[expr for item in items if test]
{expr for item in items}
{key: value for item in items}
```
List, set, and dictionary comprehensions.

### Terms
- **list comprehension**: an expression like `[n * 2 for n in nums]` that builds a new list.
- **set comprehension**: like a list comprehension, but in curly braces, so it builds a set.
- **dictionary comprehension**: `{key: value for ...}`, building a dictionary.

## Rewrite a loop
id: comprehension-fill
type: fill

Every comprehension can be written as a loop, and many short loops can be written as a comprehension.
Match up the parts: the expression that is appended goes at the front, then the `for`, then the condition of the `if`.

```python
evens_squared = []
for n in nums:
    if n % 2 == 0:
        evens_squared.append(n * n)
```

### Task
Fill in the blanks so that the comprehension makes the same list as the loop above.

### Given
```python
nums = [1, 2, 3, 4, 5, 6]
```

### Code
```python
evens_squared = [___ for n in nums if ___]
```

### Solution
```python
evens_squared = [n * n for n in nums if n % 2 == 0]
```

### Check
```python
expect("evens_squared", evens_squared, [4, 16, 36])
```

### Check
```python
nums = [3, 10]
...
expect("evens_squared when nums is [3, 10]", evens_squared, [100])
```

### Hint
The first blank is what the loop appends.
The second blank is the loop's if condition.

### Toolbox
```python
[n * n for n in nums if n % 2 == 0]
```
Turn a filtering loop into a comprehension.

## Keep the odds again
id: comprehension-filter
type: write
lines: 1
require: for
forbid: append

Back in the lists chapter, you [filtered a list](level:filter-odds) with a loop and `append`.
A comprehension with an `if` does the same in one line.

### Task
Using a list comprehension, make a new list named `odds` with only the odd numbers from `nums`, in order.

### Given
```python
nums = [3, 8, 5, 12, 7]
```

### Solution
```python
odds = [n for n in nums if n % 2 == 1]
```

### Check
```python
expect("odds", odds, [3, 5, 7])
```

### Check
```python
nums = [2, 4]
...
expect("odds when nums is [2, 4]", odds, [])
```

### Hint
Read the comprehension like a loop: for each number, if it's odd, keep the number itself.

### Toolbox
```python
odds = [n for n in nums if n % 2 == 1]
```
Filter with a comprehension.

## Transform every element
id: comprehension-map
type: write
lines: 1
require: for
forbid: append

Without an `if`, a comprehension **transforms** every element: it computes a new value from each element, so the new list is as long as the old one:

```python
[w.upper() for w in ["hi", "yo"]]  # ["HI", "YO"]
```

### Task
Using a list comprehension, make a list named `lengths` of the length of each word in `words`, in order.

### Given
```python
words = ["to", "be", "or", "not"]
```

### Solution
```python
lengths = [len(w) for w in words]
```

### Check
```python
expect("lengths", lengths, [2, 2, 2, 3])
```

### Check
```python
words = []
...
expect("lengths when words is empty", lengths, [])
```

### Hint
There's no test this time.
The expression at the front is what you want for each word.

### Toolbox
```python
lengths = [len(w) for w in words]
```
Transform every element.

### Terms
- **transform**: compute a new value from each element, keeping one result per element.

## A set comprehension
id: set-comprehension
type: arrange

A set comprehension looks like a list comprehension, but in curly braces.
Like any set, it keeps one copy of each value, in no particular order:

```python
{len(w) for w in ["to", "be", "or", "not"]}  # {2, 3}
```

Use one when you want the different values that an expression gives, such as all the word lengths that appear.
Since the result is a set, you can then [combine it with another set](level:set-operators).

### Task
Arrange the lines to finish the function `new_words`, which takes a text and a list of words that a reader already knows, in lowercase.
It returns a sorted list of the other words in the text, also in lowercase, without duplicates.
For example, `new_words("The cat saw the dog", ["the", "saw"])` returns `["cat", "dog"]`.

### Starter
```python
def new_words(text: str, known: list[str]) -> list[str]:
```

### Solution
```python
def new_words(text: str, known: list[str]) -> list[str]:
    words = text.split()
    found = {w.lower() for w in words}
    unknown = found - set(known)
    return sorted(unknown)
```

### Extra
```python
found = [w.lower() for w in words]
unknown = set(known) - found
```

### Check
```python
expect('new_words("The cat saw the dog", ["the", "saw"])', new_words("The cat saw the dog", ["the", "saw"]), ["cat", "dog"])
expect('new_words("Go go GO", ["stop"])', new_words("Go go GO", ["stop"]), ["go"])
expect('new_words("", ["the"])', new_words("", ["the"]), [])
```

### Wrong
```python
def new_words(text: str, known: list[str]) -> list[str]:
    words = text.split()
    found = [w.lower() for w in words]
    unknown = found - set(known)
    return sorted(unknown)
```

### Wrong
```python
def new_words(text: str, known: list[str]) -> list[str]:
    words = text.split()
    found = {w.lower() for w in words}
    unknown = set(known) - found
    return sorted(unknown)
```

### Hint
What type does each variable have?
Which operator works on two sets, but not on a list and a set, and does the order of the two sets matter?

### Toolbox
```python
found = {w.lower() for w in words}
```
Build a set in one line.

## Choose a value in one line
id: conditional-expression
type: write
lines: 1
require: for, if, else
forbid: append

A **conditional expression** chooses between two values:

```python
kind = "even" if n % 2 == 0 else "odd"
```

If the condition is `True`, the value is the one on the left; otherwise, the value is the one after `else`.
Unlike an if statement, a conditional expression has a value, so it can go anywhere that a value can, such as in an f-string, in a call, or at the front of a comprehension.

In a comprehension, the two uses of `if` do different jobs.
An `if` at the *end* decides whether to keep an element, and has no `else`.
A conditional expression at the *front* decides what each element becomes, so the new list is as long as the old one.

### Task
Using a list comprehension, make a list named `results` that has `"pass"` for each score that is at least 70, and `"fail"` for each of the others, in order.

### Given
```python
scores = [95, 62, 70]
```

### Solution
```python
results = ["pass" if s >= 70 else "fail" for s in scores]
```

### Check
```python
expect("results", results, ["pass", "fail", "pass"])
```

### Check
```python
scores = []
...
expect("results when scores is empty", results, [])
```

### Wrong
```python
results = ["pass" if s > 70 else "fail" for s in scores]
```

### Hint
First, write the expression that gives the result for one score `s`.
Then put `for` and the list of scores after that expression.

### Toolbox
```python
bigger = a if a > b else b
["pass" if s >= 70 else "fail" for s in scores]
```
Choose between two values in an expression.

### Terms
- **conditional expression**: an expression that chooses one of two values, written `x if condition else y`.

## A dictionary comprehension
id: dict-comprehension
type: fill

A dictionary comprehension is in curly braces, like a set comprehension, but in front of the `for` it has a key and a value, separated by a colon:

```python
{n: n * n for n in [1, 2, 3]}  # {1: 1, 2: 4, 3: 9}
```

Each element makes one key-value pair.
If two elements make the same key, the last one wins.

### Task
Fill in the blanks so that the dictionary comprehension makes `sizes` map each word in `words` to its length.

### Given
```python
words = ["hi", "hello", "hey"]
```

### Code
```python
sizes = {___: ___ for w in words}
```

### Solution
```python
sizes = {w: len(w) for w in words}
```

### Check
```python
expect("sizes", sizes, {"hi": 2, "hello": 5, "hey": 3})
```

### Hint
The key goes before the colon, and the value after it.
What is the key, and what is the value?

### Toolbox
```python
sizes = {w: len(w) for w in words}
```
Build a dictionary in one line.

## Any or all?
id: any-all
type: predict

Two built-in functions answer a yes-or-no question about a whole collection:

- `any(...)` looks for a value that is `True`, and stops as soon as it finds one.
- `all(...)` looks for a value that is `False`, and stops as soon as it finds one.

To check a condition for every element, put `for` after the condition, as in a comprehension, but without the brackets:

```python
if any(age < 18 for age in ages):
    print("Someone needs a permission slip.")
```

This is called a **generator expression**.
It gives the function one value at a time, without building a list first, and works with functions such as `sum` and `max`, too.

### Task
What does each expression evaluate to?

### Code
```python
nums = [4, 7, 10]
words = ["hi", "Yo"]
```

### Items
```python
any(n > 8 for n in nums)
all(n > 8 for n in nums)
all(w != "yo" for w in words)
any(w == "yo" for w in words)
sum(n * 2 for n in nums)
any(n > 0 for n in [])
all(n > 0 for n in [])
```

### Hint
Two strings are equal only if their letters are the same case.
For an empty list, think about what each function looks for, and what it returns if it never finds that.

### Toolbox
```python
any(n < 0 for n in nums)  # is at least one negative?
all(n < 0 for n in nums)  # is every one negative?
```
Ask a question about a whole collection.

### Terms
- **generator expression**: like a list comprehension without the brackets, giving a function one value at a time instead of building a list.

## Loop or comprehension?
id: loop-or-comprehension
type: choose

A comprehension is clearer than a loop when it *builds a new collection* from another one, with at most a simple filter.
Use a loop when each element needs several steps, an `if`/`elif` chain, or an action such as `print` or `append` to another list, rather than a value to collect.
If a comprehension doesn't fit comfortably on one line, it's probably better as a loop.

### Task
Which fits each job better?

### Question
Print each name in a list, numbered from 1.
- [ ] A comprehension
- [x] A loop

### Question
Make a list of the names that start with `"A"`.
- [x] A comprehension
- [ ] A loop

### Question
Make a list of the squares of the numbers in `nums`.
- [x] A comprehension
- [ ] A loop

### Question
For each order, look up its price, add tax, apply a discount if it's over $50, and write a line to a receipt file.
- [ ] A comprehension
- [x] A loop

### Hint
Ask: is the goal a new list, set, or dictionary, with one simple expression per element?

### Toolbox
- **comprehension**: build a new collection, with a simple filter
- **loop**: several steps, branches, or actions for each element

Choose between a loop and a comprehension.
