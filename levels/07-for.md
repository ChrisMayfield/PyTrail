---
id: lists
title: Lists and for loops
week: 6
---

A list holds many values, and a for loop does something with each of them.

## List indexes
id: list-indexes
type: predict

A **list** holds values in order, in square brackets: `[8, 3, 5, 1]`.
Each value is an **element**.
Indexing works the same way as for strings: the first element is at index `0`, and `-1` is the last.
`len()` returns the number of elements.
An empty list, `[]`, has no elements, and like an empty string, it is falsy: `if nums:` runs its body only when `nums` has elements.

### Task
What does each expression evaluate to? If an expression causes an error, enter the name of the error.

### Code
```python
nums = [8, 3, 5, 1]
empty = []
```

### Items
```python
len(nums)
nums[0]
nums[-1]
nums[2]
nums[len(nums) - 1]
nums[4]
len(empty)
not empty
```

### Hint
The list has 4 elements, so the indexes go from `0` to `3`. `not` flips whether a value is truthy or falsy.

### Toolbox
```python
nums[0]          # first element
nums[-1]         # last element
len(nums)        # number of elements
```
Index into a list.

### Terms
- **list**: an ordered collection of values in square brackets, which can be changed.
- **element**: one of the values in a list.

## Loop over a list
id: for-each
type: write
require: for

A **sequence** is an ordered collection of values, such as a list, a tuple, or a string.
A **for loop** runs its body once for each element of a sequence.
Each time, the **loop variable** refers to the next element.
Each run of the body is one **iteration**:

```python
for name in ["Ada", "Grace"]:
    print(f"Hi, {name}")
```

The same kind of loop works on any sequence, such as a tuple or a string.
Pick a loop variable name that describes one element, such as `name` for a list of names.

### Task
Use a for loop to print each element of `fruits` on its own line.

### Given
```python
fruits = ["apple", "kiwi", "fig"]
```

### Output
```text
apple
kiwi
fig
```

### Solution
```python
for fruit in fruits:
    print(fruit)
```

### Check
```python
fruits = ["pear"]
...
expect("the output", printed(), "pear\n")
```

### Hint
A for loop assigns each element of the list to the loop variable in turn. What should the body do with it?

### Toolbox
```python
for fruit in fruits:
    print(fruit)
```
Do something with each element.

### Terms
- **sequence**: an ordered collection, such as a list, a tuple, or a string, that you can index and loop over.
- **for loop**: a loop that runs its body once for each element of a sequence.
- **loop variable**: the variable that refers to the current element in a for loop.
- **iteration**: one run of a loop's body.

## Find the largest
id: find-largest
type: write
require: for
forbid: max

To find the largest value yourself, keep track of the **best so far**.
Start with the first element, not with 0, so that the code works even when every number is negative.
Then compare each element with the best so far.

In real code you would just write `max(nums)`, but this pattern is the basis of many other searches, such as finding the longest word.

### Task
Without using `max()`, use a for loop to assign the largest value in `nums` to a variable named `largest`. You may assume `nums` is not empty.

### Given
```python
nums = [4, 9, 2, 7]
```

### Solution
```python
largest = nums[0]
for n in nums:
    if n > largest:
        largest = n
```

### Check
```python
expect("largest", largest, 9)
```

### Check
```python
nums = [-5, -2, -9]
...
expect("largest when nums is [-5, -2, -9]", largest, -2)
```

### Check
```python
nums = [3]
...
expect("largest when nums is [3]", largest, 3)
```

### Wrong
```python
largest = 0
for n in nums:
    if n > largest:
        largest = n
```

### Hint
Start with the first element as the largest so far. In the loop, replace it whenever an element is bigger.

### Toolbox
```python
largest = nums[0]
for n in nums:
    if n > largest:
        largest = n
```
Keep the best so far (or use `max(nums)`).

### Terms
- **best so far**: a variable that holds the best element seen so far in a loop.

## Add them up
id: accumulate-sum
type: write
require: for
forbid: sum

An **accumulator** is a variable that collects a result as a loop runs.
**Initialize** it before the loop, and update it in the body:

```python
product = 1
for n in nums:
    product = product * n
```

### Task
Without using `sum()`, use a for loop and an accumulator to assign the sum of the numbers in `nums` to a variable named `total`.

### Given
```python
nums = [4, 8, 15]
```

### Solution
```python
total = 0
for n in nums:
    total = total + n
```

### Check
```python
expect("total", total, 27)
```

### Check
```python
nums = [-2, 2, 5]
...
expect("total when nums is [-2, 2, 5]", total, 5)
```

### Check
```python
nums = []
...
expect("total when nums is empty", total, 0)
```

### Hint
Start the total at 0 before the loop. Inside the loop, add each element to it.

### Toolbox
```python
total = 0
for n in nums:
    total += n
```
Accumulate a sum (or use `sum(nums)`).

### Terms
- **accumulator**: a variable that builds up a result over the iterations of a loop.
- **initialize**: give a variable its first value, before a loop uses it.

## Ranges
id: range-basics
type: predict
formerly: range-enumerate

`range(start, stop, step)` produces a **range**, a sequence of integers from `start` up to, but *not including*, `stop`.
If you leave out `start`, the range starts at `0`, and if you leave out `step`, the step is `1`.
A negative step counts down.

A range is mostly used to control a for loop, but you can see its numbers by turning it into a list:

```python
list(range(3, 8))        # [3, 4, 5, 6, 7]
list(range(3, 8, 2))     # [3, 5, 7]
list(range(8, 3, -2))    # [8, 6, 4]
```

`len(range(...))` is how many times a loop over that range will run.

### Task
What does each expression evaluate to?

### Items
```python
list(range(5))
list(range(2, 10, 3))
len(range(10, 20))
len(range(1, 10, 3))
len(range(20, 0, -5))
```

### Hint
The stop value is never included. With a step of 3, add 3 each time until you reach the stop.

### Toolbox
```python
range(5)            # 0, 1, 2, 3, 4
range(2, 6)         # 2, 3, 4, 5
range(10, 0, -2)    # 10, 8, 6, 4, 2
```
Count with a range.

### Terms
- **range**: a sequence of integers from a start up to (not including) a stop.

## Choose a range
id: fill-range
type: fill

To choose the arguments of `range`, start from the values you want the loop to produce:

- **start** is the first value.
- **stop** is one step past the last value, because the stop is never included.
- **step** is the difference between one value and the next (negative to count down).

For example, to produce 5, 10, 15, and 20, start at `5`, stop at `25` (one step past `20`), and step by `5`:

```python
range(5, 25, 5)    # 5, 10, 15, 20
```

### Task
Fill in the blanks so that the program prints the expected output.

### Code
```python
for i in range(___, ___, ___):
    print(i)
print()
for n in range(___, ___, ___):
    print(n * 2)
```

### Output
```text
1
4
7
10

40
30
20
10
```

### Solution
```python
for i in range(1, 11, 3):
    print(i)
print()
for n in range(20, 0, -5):
    print(n * 2)
```

### Hint
The first loop counts up by 3. In the second loop, the values of `n` are half of what is printed, and they count down.

### Toolbox
```python
range(20, 0, -5)    # 20, 15, 10, 5
```
Choose a range from the values you want.

## Number the elements
id: enumerate-pairs
type: predict

The built-in function **enumerate** pairs each element of a sequence with its index, as tuples of `(index, element)`.
A for loop can unpack each pair into two loop variables:

```python
colors = ["red", "blue"]
for i, color in enumerate(colors):
    print(i, color)
```

```text
0 red
1 blue
```

Like indexes, the numbers start at `0`.
To start at a different number, give it as a second argument: `enumerate(colors, 1)` pairs `1` with `"red"` and `2` with `"blue"`.

### Task
What does each expression evaluate to?

### Items
```python
list(enumerate(["a", "b"]))
list(enumerate("hi", 1))
```

### Hint
`enumerate` makes tuples of a number and an element. Its second argument is the number to start at.

### Toolbox
```python
for i, x in enumerate(items):        # 0, 1, 2, ...
    ...
for n, x in enumerate(items, 1):     # 1, 2, 3, ...
    ...
```
Number the elements with enumerate.

### Terms
- **enumerate**: a built-in function that pairs each element of a sequence with its index.

## Loop over the indexes
id: loop-indexes
type: write
require: enumerate
forbid: range

When a loop needs each element's *index* as well as the element, `enumerate` gives it both:

```python
for i, score in enumerate(scores, 1):
    print(f"Score {i} is {score}")
```

When a loop works with two lists at once, or changes the elements of a list, it needs only the indexes.
Then loop over `range(len(...))`, which produces every index of the list, and use each index to get an element:

```python
for i in range(len(nums)):    # i is 0, 1, 2, ...
    ...
```

### Task
Use `enumerate` to print each index and element of `fruits` in the form shown below.

### Given
```python
fruits = ["apple", "kiwi", "fig"]
```

### Output
```text
0: apple
1: kiwi
2: fig
```

### Solution
```python
for i, fruit in enumerate(fruits):
    print(f"{i}: {fruit}")
```

### Check
```python
fruits = ["a", "b"]
...
expect("the output", printed(), "0: a\n1: b\n")
```

### Hint
Unpack each pair from `enumerate` into two loop variables, and print both.

### Toolbox
```python
for i, fruit in enumerate(fruits):
    print(i, fruit)
```
Loop over the indexes and elements together.

## The first time
id: first-time
type: fill
difficulty: intermediate

Sometimes a loop has to go through every element, but also remember *when* something first happened.
Start a variable at a value that can't be a real answer, such as `-1`, and change it only the first time.
After the loop, `-1` means it never happened.

### Task
In a game, each turn adds `points[turn]` to the total. Fill in the blanks so that `first` is the first turn (an index) when the total reaches `goal`, or `-1` if it never does. The loop still adds up every turn.

### Given
```python
points = [3, 5, 2, 6, 4]
goal = 10
```

### Code
```python
total = 0
first = -1
for turn in range(len(points)):
    total += points[turn]
    if total >= goal and ___:
        first = ___
```

### Solution
```python
total = 0
first = -1
for turn in range(len(points)):
    total += points[turn]
    if total >= goal and first == -1:
        first = turn
```

### Check
```python
expect("total", total, 20)
expect("first", first, 2)
```

### Check
```python
points = [1, 2]
goal = 10
...
expect("first when the goal is never reached", first, -1)
```

### Check
```python
points = [12, 1, 1]
goal = 10
...
expect("first when the goal is reached on turn 0", first, 0)
```

### Hint
Change `first` only if it hasn't changed yet. What is its value until then?

### Toolbox
```python
if total >= goal and first == -1:
    first = turn
```
Remember the first time, and keep looping.

## Parallel lists
id: parallel-lists
type: write
require: range, len

**Parallel lists** keep related data at the same indexes: `cities[2]` and `temps[2]` describe the same city.
To use both lists in a single for loop, go through the indexes, and use each index in both lists:

```python
for i in range(len(cities)):
    print(cities[i], temps[i])
```

### Task
`scores[i]` is the score of the student `names[i]`. Print the name of each student whose score is at least 70, one per line, in order.

### Given
```python
names = ["Ada", "Alan", "Grace", "Linus"]
scores = [95, 62, 88, 70]
```

### Output
```text
Ada
Grace
Linus
```

### Solution
```python
for i in range(len(names)):
    if scores[i] >= 70:
        print(names[i])
```

### Check
```python
names = ["Bo", "Cy"]
scores = [50, 100]
...
expect("the output for scores [50, 100]", printed(), "Cy\n")
```

### Wrong
```python
for i in range(len(names)):
    if scores[i] > 70:
        print(names[i])
```

### Hint
Loop over the indexes, so that `i` can index both lists. Test the score at index `i`, and print the name at the same index.

### Toolbox
```python
for i in range(len(names)):
    print(names[i], scores[i])
```
Loop over parallel lists by index.

### Terms
- **parallel lists**: lists whose elements at the same index belong together.
