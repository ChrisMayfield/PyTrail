---
id: comps
title: Comprehensions
week: 11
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
The first blank is what the loop appends. The second blank is the loop's if condition.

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
[w.upper() for w in ["hi", "yo"]]    # ['HI', 'YO']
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
There's no test this time. The expression at the front is what you want for each word.

### Toolbox
```python
lengths = [len(w) for w in words]
```
Transform every element.

### Terms
- **transform**: compute a new value from each element, keeping one result per element.

## A set comprehension
id: set-comprehension
type: write
lines: 1
require: for

A set comprehension looks like a list comprehension, but in curly braces.
Like any set, it keeps one copy of each value, in no particular order:

```python
{len(w) for w in ["to", "be", "or", "not"]}    # {2, 3}
```

Use one when you want the different values that an expression gives, such as all the word lengths that appear.

### Task
Using a set comprehension, make a set named `firsts` of the first letters of the words in `words`.

### Given
```python
words = ["apple", "avocado", "banana", "cherry", "blueberry"]
```

### Solution
```python
firsts = {w[0] for w in words}
```

### Check
```python
expect("firsts", firsts, {"a", "b", "c"})
```

### Hint
It's like a list comprehension, but in curly braces. The expression at the front is each word's first letter.

### Toolbox
```python
firsts = {w[0] for w in words}
```
Build a set in one line.

## A dictionary comprehension
id: dict-comprehension
type: fill

A dictionary comprehension is in curly braces, like a set comprehension, but in front of the `for` it has a key and a value, separated by a colon:

```python
{n: n * n for n in [1, 2, 3]}    # {1: 1, 2: 4, 3: 9}
```

Each element makes one key-value pair. If two elements make the same key, the last one wins.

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
The key goes before the colon, and the value after it. What is the key, and what is the value?

### Toolbox
```python
sizes = {w: len(w) for w in words}
```
Build a dictionary in one line.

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
