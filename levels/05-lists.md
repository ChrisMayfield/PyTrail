---
id: lists
title: Lists and for loops
week: 6
---

A list holds many values, and a for loop does something with each of them.

## List indexes
id: lists-index
type: predict

A **list** is a sequence of values in square brackets: `[8, 3, 5, 1]`.
Each value is an **element**.
Indexing works the same way as for strings: the first element is at index `0`, and `-1` is the last.
`len()` returns the number of elements.

### Task
What does each expression evaluate to? If it causes an error, type the name of the error.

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

## Ranges
id: lists-range
type: predict

`range(start, stop, step)` produces a sequence of integers from `start` up to, but **not including**, `stop`.
If you leave out `start`, it is 0, and if you leave out `step`, it is 1.
A negative step counts down.

`range` is mostly used to control for loops, but you can see the numbers by turning a range into a list.
`len(range(...))` is how many times a loop over that range will run.

### Task
What does each expression evaluate to?

### Items
```python
list(range(5))
list(range(2, 6))
list(range(2, 10, 3))
list(range(5, 0, -1))
len(range(10, 20))
```

### Hint
The stop value is never included. With a step of 3, add 3 each time until you reach the stop.

### Toolbox
```python
range(5)            # 0, 1, 2, 3, 4
range(2, 6)         # 2, 3, 4, 5
range(10, 0, -2)    # 10, 8, 6, 4, 2
```
Count with a range; the stop is not included.

### Terms
- **range**: a sequence of integers from a start up to (not including) a stop.

## Loop over a list
id: lists-print-each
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
`for fruit in fruits:`, then print the loop variable in the body.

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
id: lists-sum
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
Set `total = 0` before the loop. Inside the loop, add the loop variable to `total`.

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

## Count the matches
id: lists-count
type: write
require: for

A **counter** is an accumulator that adds 1 each time something happens.
Put an if statement inside the loop to count only the elements that pass a test.

### Task
Use a for loop to assign to a variable named `count` the number of elements in `temps` that are less than 0.

### Given
```python
temps = [12, -3, 0, -8, 5]
```

### Solution
```python
count = 0
for t in temps:
    if t < 0:
        count = count + 1
```

### Check
```python
expect("count", count, 2)
```

### Check
```python
temps = [1, 2, 3]
...
expect("count when temps is [1, 2, 3]", count, 0)
```

### Check
```python
temps = [-1]
...
expect("count when temps is [-1]", count, 1)
```

### Check
```python
temps = []
...
expect("count when temps is empty", count, 0)
```

### Hint
Start `count` at 0, and add 1 inside an if statement in the loop.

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

## Loop over the indexes
id: lists-indexes
type: write
require: range, len
forbid: enumerate

Sometimes you need each element's **index** as well as the element, for example to compare neighbors or to change the list.
Then loop over the indexes, with `range(len(...))`, and use the index to get the element:

```python
for i in range(len(nums)):
    print(i, nums[i])
```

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
`for i in range(len(fruits)):` makes `i` go 0, 1, 2. The element is `fruits[i]`.

### Toolbox
```python
for i in range(len(fruits)):
    print(i, fruits[i])
```
Loop over the indexes of a list.

## Change every element
id: lists-double
type: write
require: range, len

A for loop over the elements can't change the list: assigning to the loop variable only changes the variable.
To change the elements **in place**, loop over the indexes and assign to `nums[i]`:

```python
for i in range(len(prices)):
    prices[i] = prices[i] + 1
```

### Task
Double every element of `nums`, changing the list in place (don't make a new list).

### Given
```python
nums = [3, 1, 4]
```

### Solution
```python
for i in range(len(nums)):
    nums[i] = nums[i] * 2
```

### Check
```python
expect("nums", nums, [6, 2, 8])
```

### Check
```python
nums = [1, -5]
original = nums
...
expect("nums when it starts as [1, -5]", nums, [2, -10])
expect("nums is still the same list (changed in place)", nums is original, True)
```

### Hint
Loop with `for i in range(len(nums)):`, and assign `nums[i] = nums[i] * 2`.

### Toolbox
```python
for i in range(len(nums)):
    nums[i] = nums[i] * 2
```
Change every element in place.

## Loops inside loops
id: lists-nested
type: predict

A loop can go inside another loop.
The **inner loop** runs all the way through, from start to finish, for each iteration of the **outer loop**.
So if the outer loop runs 3 times and the inner loop runs 2 times, the inner body runs 3 × 2 = 6 times.

### Task
What does this program print?

### Code
```python
for i in range(3):
    for j in range(2):
        print(i, j)
print("done")
```

### Hint
`i` stays at 0 while `j` goes through 0 and 1; then `i` becomes 1, and `j` starts over.

### Toolbox
```python
for row in range(rows):
    for col in range(cols):
        ...
```
Nested loops: the inner loop runs fully each time.

### Terms
- **nested loop**: a loop inside the body of another loop.

## Keep only the odds
id: lists-filter
type: write
require: for, append

To **filter** a list, make a new empty list, loop over the old one, and **append** each element that passes the test.
`append` is a list **method**: a function that belongs to the list and is called with dot notation.

```python
short = []
for word in words:
    if len(word) < 4:
        short.append(word)
```

### Task
Make a new list named `odds` that contains only the odd numbers from `nums`, in the same order. Use a for loop and `append`, and don't change `nums`.

### Given
```python
nums = [3, 8, 5, 12, 7]
```

### Solution
```python
odds = []
for n in nums:
    if n % 2 == 1:
        odds.append(n)
```

### Check
```python
expect("odds", odds, [3, 5, 7])
expect("nums", nums, [3, 8, 5, 12, 7])
```

### Check
```python
nums = [2, 4]
...
expect("odds when nums is [2, 4]", odds, [])
```

### Check
```python
nums = [1, -3, 0]
...
expect("odds when nums is [1, -3, 0]", odds, [1, -3])
```

### Hint
Start with `odds = []`. In the loop, `if n % 2 == 1:` then `odds.append(n)`.

### Toolbox
```python
odds = []
for n in nums:
    if n % 2 == 1:
        odds.append(n)
```
Filter: build a new list of the elements that pass a test.

### Terms
- **filter**: make a new list of only the elements that pass a test.
- **append**: add an element to the end of a list, with `my_list.append(value)`.
- **method**: a function that belongs to a value and is called with dot notation, as in `nums.append(4)`.

## In place or new list?
id: lists-in-place
type: choose

Lists are **mutable**: some operations change a list **in place**, and others leave it alone and make a new value.

- In place: `nums.append(x)`, `nums.sort()`, `nums.remove(x)`, `nums.pop()`, `nums[i] = x`
- New value: `sorted(nums)`, `nums + [x]`, `len(nums)`

Methods that change a list in place, such as `sort()`, return `None`.
`pop()` is the exception: it removes the last element and also returns it.

### Task
Choose the correct answer to each question.

### Question
Which statement changes the list `nums` in place?
- [x] `nums.sort()`
- [ ] `sorted(nums)`
- [ ] `nums + [4]`
- [ ] `len(nums)`

### Question
Which expression makes a new sorted list and leaves `nums` unchanged?
- [ ] `nums.sort()`
- [x] `sorted(nums)`
- [ ] `nums.append(4)`
- [ ] `nums.remove(4)`

### Question
What is the value of `result` after `result = nums.sort()`?
- [ ] The sorted list
- [ ] The original list
- [x] `None`

### Question
What does `last = nums.pop()` do?
- [x] Removes the last element of `nums` and assigns it to `last`
- [ ] Assigns the last element to `last` and leaves `nums` unchanged
- [ ] Removes the last element of `nums` and assigns `None` to `last`

### Question
What does `nums[0] = 9` do?
- [ ] Inserts 9 at the front, so the list gets longer
- [x] Replaces the first element with 9
- [ ] Causes an error, because lists can't be changed

### Hint
Methods called on the list itself, like `nums.sort()`, change it. Functions that take the list as an argument, like `sorted(nums)`, give back something new.

### Toolbox
```python
nums.append(x)    # add to the end
nums.sort()       # sort in place
nums.remove(x)    # remove the first x
last = nums.pop() # remove and return the last
nums[i] = x       # replace an element
```
Change a list in place.

### Terms
- **mutable**: able to be changed after it is made, as lists can.
- **in place**: changing the existing list rather than making a new one.

## Find the largest
id: lists-largest
type: write
require: for
forbid: max

To find the largest value yourself, keep track of the **best so far**.
Start with the first element, not with 0, so that it works even when every number is negative.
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
`largest = nums[0]` before the loop. In the loop, if an element is bigger than `largest`, assign it to `largest`.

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

## Handy list functions
id: lists-functions
type: predict

Many list jobs already have a built-in function or method:

| Expression | Result |
| --- | --- |
| `sum(nums)`, `max(nums)`, `min(nums)` | the total, largest, and smallest |
| `sorted(nums)` | a new sorted list |
| `x in nums` | whether `x` is an element |
| `nums.index(x)` | the index of the first `x` |
| `nums.count(x)` | how many times `x` appears |

### Task
After this code runs, what is the value of each expression?

### Code
```python
nums = [4, 9, 2, 9]
```

### Items
```python
sum(nums)
max(nums)
sorted(nums)
nums
9 in nums
5 in nums
nums.index(9)
nums.count(9)
```

### Hint
`sorted` makes a new list, so `nums` is unchanged. `index` finds the first one.

### Toolbox
```python
total = sum(nums)
if x in nums:
    where = nums.index(x)
```
Built-in functions and methods for lists.
