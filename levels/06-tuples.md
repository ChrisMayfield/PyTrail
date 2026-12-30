---
id: tuples
title: Tuples
---

A tuple groups a few values together, so a function can return several values at once.

## Tuples
id: tuple-basics
type: predict

A **tuple** groups a fixed number of values, separated by commas.
The commas are what make a tuple: `3, 4` is a tuple, and the parentheses in `(3, 4)` are optional, though they make the tuple easier to see.
That's why a tuple of one value needs a comma, as in `(7,)`.
Like a string, a tuple has a length, and you can index it to get one of its values.
Tuples are good for small groups of values that belong together, such as the x and y of a point.

### Task
After this code runs, what is the value of each expression?

### Code
```python
point = (3, 4)
size = 5, 2
```

### Items
```python
point[0]
point[-1]
len(point)
size
point + (5,)
type(point)
```

### Hint
Tuples are indexed from `0`, like lists and strings.
`+` on two tuples makes a new, longer tuple.
Python always shows a tuple in parentheses, even one made without them.

### Toolbox
```python
point = (3, 4)
point[0]  # 3
x, y = point
size = 5, 2  # also a tuple
```
Make, index, and unpack a tuple.

### Terms
- **tuple**: a fixed group of values, such as `(3, 4)`.

## Tuples can't change
id: tuple-immutable
type: choose

Tuples are **immutable**: once a tuple is made, it can't change.
Assigning to one of its elements is an error, and tuples have no methods that add or remove elements.
Operators such as `+` don't change a tuple either; they make a new one.

Use a tuple for a fixed group of values that belong together.
For a collection that grows or changes, Python has lists, in the next chapter.

### Task
Choose the answer to each question.
In each one, `point = (3, 4)`.

### Question
What happens when `bigger = point + (5,)` runs?
- [ ] `point` becomes `(3, 4, 5)`
- [x] `bigger` is `(3, 4, 5)`, and `point` is still `(3, 4)`
- [ ] A `TypeError`, because tuples can't change

### Question
Which of these is the best fit for a tuple?
- [ ] The names of the students who sign up, one at a time
- [ ] The scores on a quiz, which will be sorted
- [x] The latitude and longitude of a city

### Question
What happens when `point[0] = 5` runs?
- [x] A `TypeError`
- [ ] `point` becomes `(5, 4)`
- [ ] An `IndexError`

### Question
What happens when `point.append(5)` runs?
- [ ] `point` becomes `(3, 4, 5)`
- [ ] It makes a new tuple, `(3, 4, 5)`
- [x] An error, because tuples have no `append` method

### Hint
A tuple never changes.
Anything that would change it is an error, and `+` makes a new tuple instead.

### Toolbox
```python
point = (3, 4)
point[0] = 5  # TypeError: does not support item assignment
```
Tuples are immutable.

### Terms
- **immutable**: unable to be changed after it is made; tuples, strings, and numbers are immutable.

## Unpack a tuple
id: tuple-unpack
type: fill

**Unpacking** assigns each value of a tuple to its own variable, in order: `name, age = "Ada", 36`.
There must be one variable on the left for each value on the right.

Python evaluates the whole right side of `=` before it assigns anything.
That's why unpacking can swap the values of two variables in one statement, [with no extra variable](level:swap-values): the commas on the right make a tuple of the old values, and then it's unpacked.

### Task
Fill in the blanks so that `x` and `y` get the two values in `point`, and then the values of `x` and `y` are swapped.

### Given
```python
point = (3, 4)
```

### Code
```python
___ = point
x, y = ___
```

### Solution
```python
x, y = point
x, y = y, x
```

### Check
```python
expect("x", x, 4)
expect("y", y, 3)
```

### Check
```python
point = (7, 1)
...
expect("x when point is (7, 1)", x, 1)
expect("y when point is (7, 1)", y, 7)
```

### Hint
Put one variable for each value on the left of `=`.
To swap, which tuple should be on the right?

### Toolbox
```python
x, y = point  # unpack
a, b = b, a   # swap: b, a is a tuple
```
Unpack a tuple, and swap two variables.

### Terms
- **unpack**: assign the values in a tuple to several variables at once, as in `x, y = point`.

## Return two values
id: return-tuple
type: write
require: return

A function can return several values at once as a tuple, and the caller can unpack the tuple into separate variables:

```python
def first_last(word):
    return word[0], word[-1]


# start is "D", end is "s"
start, end = first_last("Dukes")
```

### Task
Write a function named `split_time` that takes a number of seconds and returns a tuple of the whole minutes and the leftover seconds.
Then call it with `200`, and unpack the result into variables named `m` and `s`.

### Starter
```python
def split_time(seconds):
```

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
Compute the minutes and seconds with `//` and `%`, and put a comma between the two values after `return`.
To unpack, put two variable names on the left of `=`.

### Toolbox
```python
def split_time(seconds):
    return seconds // 60, seconds % 60

m, s = split_time(200)
```
Return a tuple and unpack it.

## Pack or unpack?
id: pack-or-unpack
type: click
difficulty: intermediate

Making a tuple from separate values is called **packing**, and it's the opposite of [unpacking](level:tuple-unpack).
Both use commas, so look at where the commas are:

- Commas between *values*, such as on the right side of `=` or after `return`, pack the values into a tuple.
- Commas between *variables* on the left side of `=` unpack a tuple.

One variable by itself on the left of `=` refers to the whole tuple.
The commas in a call or in a `def` line are different: they only separate the arguments or the parameters.

### Task
Look at this program.
The last line causes an error.

### Code
```python
def ends({{start, length|0}}):
    return {{start, start + length|2}}

{{point|1}} = {{8, 3|2}}
{{x, y|4}} = {{point|0}}
{{x, y|4}} = {{y, x|2}}
{{low, high|4}} = ends({{x, y|0}})
{{pair|1}} = ends({{5, 2|0}})
{{first|0}} = {{pair[0]|0}}
{{a, b, c|3}} = {{pair|0}}
```

### Step
Click every variable that is assigned a *whole tuple*.

### Step
Click every place where values are *packed* into a tuple.

### Step
Click the variables that cause a `ValueError`, because there aren't enough values for them.

### Step
Click every place where a tuple is *unpacked* into variables without an error.

### Hint
`ends` returns a tuple.
Is there one variable on the left of `=`, or are there several, separated by commas?
How many values does each tuple have?

### Toolbox
```python
point = 3, 4  # pack
x, y = point  # unpack
```
Pack values into a tuple, or unpack a tuple into variables.

### Terms
- **pack**: make a tuple from several values, as in `point = 3, 4`.

## Put three values in order
id: sort-three
type: arrange

Suppose that two variables might be in the wrong order.
To fix them, compare them, and [swap them](level:tuple-unpack) if the first is larger than the second.

One comparison is enough for two values, but not for three.
After one swap, a value may still be out of order with its new neighbor.
Many methods for sorting work this way: they compare two neighbors at a time, until every pair is in order.

### Task
Arrange the lines to finish the function `in_order`, which takes three numbers and returns a tuple of the same numbers, from smallest to largest.
For example, `in_order(7, 9, 2)` returns `(2, 7, 9)`.

### Starter
```python
def in_order(a, b, c):
```

### Solution
```python
def in_order(a, b, c):
    if a > b:
        a, b = b, a
    if b > c:
        b, c = c, b
    if a > b:
        a, b = b, a
    return a, b, c
```

### Extra
```python
if a > c:
```

### Check
```python
expect("in_order(7, 9, 2)", in_order(7, 9, 2), (2, 7, 9))
expect("in_order(1, 2, 3)", in_order(1, 2, 3), (1, 2, 3))
expect("in_order(1, 3, 2)", in_order(1, 3, 2), (1, 2, 3))
expect("in_order(2, 1, 3)", in_order(2, 1, 3), (1, 2, 3))
expect("in_order(3, 1, 2)", in_order(3, 1, 2), (1, 2, 3))
expect("in_order(3, 2, 1)", in_order(3, 2, 1), (1, 2, 3))
expect("in_order(5, 5, 4)", in_order(5, 5, 4), (4, 5, 5))
```

### Wrong
```python
def in_order(a, b, c):
    if a > b:
        a, b = b, a
    if a > b:
        a, b = b, a
    if b > c:
        b, c = c, b
    return a, b, c
```

### Wrong
```python
def in_order(a, b, c):
    if a > b:
        a, b = b, a
        if b > c:
            b, c = c, b
        if a > b:
            a, b = b, a
    return a, b, c
```

### Wrong
```python
def in_order(a, b, c):
    if a > b:
        a, b = b, a
    if b > c:
        b, c = c, b
    if a > c:
        a, b = b, a
    return a, b, c
```

### Hint
Try your order of the lines on `in_order(3, 2, 1)`, and write down `a`, `b`, and `c` after each `if` statement.
Where is the largest number after the first two?
Which two numbers might still be in the wrong order?

### Toolbox
```python
if a > b:
    a, b = b, a  # now a <= b
```
Put two values in order.
