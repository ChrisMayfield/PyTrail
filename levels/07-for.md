---
id: lists
title: Lists and for loops
week: 6
---

A list holds many values, and a for loop does something with each of them.

## List indexes
id: list-indexes
type: predict

A **list** is a sequence of values in square brackets: `[8, 3, 5, 1]`.
Each value is an **element**.
Indexing works the same way as for strings: the first element is at index `0`, and `-1` is the last.
`len()` returns the number of elements.

### Task
What does each expression evaluate to? If an expression causes an error, type the name of the error.

### Code
```python
nums = [8, 3, 5, 1]
```

### Items
```python
len(nums)
nums[0]
nums[-1]
nums[2]
nums[len(nums) - 1]
nums[4]
```

### Hint
The list has 4 elements, so the indexes go from 0 to 3.

### Toolbox
```python
nums[0]          # first element
nums[-1]         # last element
len(nums)        # number of elements
```
Index into a list.

### Terms
- **list**: a sequence of values in square brackets, which can be changed.
- **element**: one of the values in a list.

## Ranges and enumerate
id: range-enumerate
type: predict

`range(start, stop, step)` produces a sequence of integers from `start` up to, but **not including**, `stop`.
If you leave out `start`, the range starts at 0, and if you leave out `step`, the step is 1.
A negative step counts down.

`range` is mostly used to control for loops, but you can see the numbers by turning a range into a list.
`len(range(...))` is how many times a loop over that range will run.

`enumerate(items)` pairs each element with its index, as tuples `(index, element)`, starting from 0 (or from its second argument).
A loop can unpack each pair: `for i, fruit in enumerate(fruits):`.

### Task
What does each expression evaluate to?

### Items
```python
list(range(5))
list(range(2, 10, 3))
len(range(10, 20))
len(range(1, 10, 3))
len(range(20, 0, -5))
list(enumerate(["a", "b"]))
list(enumerate("hi", 1))
```

### Hint
The stop value is never included. With a step of 3, add 3 each time until you reach the stop. `enumerate` makes tuples of an index and an element.

### Toolbox
```python
range(5)            # 0, 1, 2, 3, 4
range(2, 6)         # 2, 3, 4, 5
range(10, 0, -2)    # 10, 8, 6, 4, 2
for i, x in enumerate(items):
```
Count with a range, or number the elements with enumerate.

### Terms
- **range**: a sequence of integers from a start up to (not including) a stop.
- **enumerate**: a built-in function that pairs each element of a sequence with its index.

## Loop over a list
id: for-each
type: write
require: for

A **for loop** runs its body once for each element of a sequence.
Each time, the **loop variable** refers to the next element.
Each run of the body is one **iteration**:

```python
for name in ["Ada", "Grace"]:
    print(f"Hi, {name}")
```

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
- **for loop**: a loop that runs its body once for each element of a sequence.
- **loop variable**: the variable that refers to the current element in a for loop.
- **iteration**: one run of a loop's body.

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

## Loop over the indexes
id: loop-indexes
type: write
require: range, len
forbid: enumerate

Sometimes you need each element's **index** as well as the element, for example to compare neighbors or to change the list.
Then loop over the indexes, with `range(len(...))`, and use the index to get the element:

```python
for i in range(len(scores)):
    print(f"Score {i + 1} is {scores[i]}")
```

`for i, n in enumerate(nums):` also gives you both, and reads well when you only need to look at the elements.
But to change elements by index, as in the next level, you need the `range(len(...))` form, so practice that form here.

### Task
Use `range` and `len` to loop over the indexes of `fruits`, and print each index and element in the form shown below.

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
for i in range(len(fruits)):
    print(f"{i}: {fruits[i]}")
```

### Check
```python
fruits = ["a", "b"]
...
expect("the output", printed(), "0: a\n1: b\n")
```

### Hint
Loop over the indexes with `range` and `len`, and use each index to get its element.

### Toolbox
```python
for i in range(len(fruits)):
    print(i, fruits[i])
```
Loop over the indexes of a list.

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
