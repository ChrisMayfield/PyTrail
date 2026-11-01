---
id: tuples
title: Tuples
week: 5
---

A tuple groups a few values together, and lets a function return more than one.

## Tuples
id: tuple-basics
type: predict

A tuple is like a list that can't be changed.
You can index it, take its length, and loop over it, but assigning to an element, as in `point[0] = 5`, raises a `TypeError`.
Because tuples can't change, they are good for small fixed groups of values, like coordinates.

### Task
After this code runs, what is the value of each expression?

### Code
```python
point = (3, 4)
x, y = point
```

### Items
```python
point[0]
point[-1]
len(point)
x + y
point + (5,)
type(point)
```

### Hint
Tuples are indexed from 0, like lists and strings. `+` on two tuples makes a new, longer tuple.

### Toolbox
```python
point = (3, 4)
x, y = point
point[0]       # 3
```
Make, index, and unpack a tuple.

## Return two values
id: return-tuple
type: write
require: return

A **tuple** groups a fixed number of values, written with commas and usually parentheses: `(3, 4)`.
A function can return several values at once as a tuple, and the caller can **unpack** the tuple into separate variables:

```python
def first_last(word):
    return word[0], word[-1]


start, end = first_last("Dukes")   # start is "D", end is "s"
```

### Task
Write a function named `split_time` that takes a number of seconds and returns a tuple of the whole minutes and the leftover seconds. Then call it with `200`, and unpack the result into variables named `m` and `s`.

### Solution
```python
def split_time(seconds):
    return seconds // 60, seconds % 60


m, s = split_time(200)
```

### Check
```python
expect("split_time(125)", split_time(125), (2, 5))
expect("split_time(60)", split_time(60), (1, 0))
expect("m", m, 3)
expect("s", s, 20)
```

### Hint
Compute the minutes and seconds with `//` and `%`, and put a comma between the two values after `return`. To unpack, put two variable names on the left of `=`.

### Toolbox
```python
def split_time(seconds):
    return seconds // 60, seconds % 60


m, s = split_time(200)
```
Return a tuple and unpack it.

### Terms
- **tuple**: a fixed group of values, such as `(3, 4)`.
- **unpack**: assign the values in a tuple to several variables at once, as in `x, y = point`.
