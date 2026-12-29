---
id: changing
title: Changing lists
---

Use two lists together, change a list in place, or build a new one.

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
`scores[i]` is the score of the student `names[i]`.
Print the name of each student whose score is at least 70, one per line, in order.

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
expect_output("the output for scores [50, 100]", "Cy\n")
```

### Wrong
```python
for i in range(len(names)):
    if scores[i] > 70:
        print(names[i])
```

### Hint
Loop over the indexes, so that `i` can index both lists.
Test the score at index `i`, and print the name at the same index.

### Toolbox
```python
for i in range(len(names)):
    print(names[i], scores[i])
```
Loop over parallel lists by index.

### Terms
- **parallel lists**: lists whose elements at the same index belong together.

## Change every element
id: double-in-place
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

### Wrong
```python
doubled = []
for i in range(len(nums)):
    doubled.append(nums[i] * 2)
nums = doubled
```

### Hint
Assigning to the loop variable doesn't change the list.
Loop over the indexes instead, and assign to the element at each index.

### Toolbox
```python
for i in range(len(nums)):
    nums[i] = nums[i] * 2
```
Change every element in place.

### Terms
- **in place**: changing the existing list rather than making a new one.

## Keep only the odds
id: filter-odds
type: write
require: for, append

Every piece of data in Python is an **object**, which has a type and a value.
A **method** is a function that belongs to an object.
To call it, write the object, a dot, and the method's name, with any arguments in parentheses: `names.append("Ada")` calls the list method `append`, which adds `"Ada"` to the end of `names`.

To **filter** a list, make a new empty list, loop over the old list, and **append** each element that passes the test:

```python
short = []
for word in words:
    if len(word) < 4:
        short.append(word)
```

### Task
Make a new list named `odds` that contains only the odd numbers from `nums`, in the same order.
Use a for loop and `append`, and don't change `nums`.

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
Start with an empty list.
Inside the loop, append only the numbers that leave a remainder of 1 when divided by 2.

### Toolbox
```python
odds = []
for n in nums:
    if n % 2 == 1:
        odds.append(n)
```
Filter: build a new list of the elements that pass a test.

### Terms
- **object**: a piece of data in Python, which has a type and a value.
- **method**: a function that belongs to an object, called with a dot after the object, as in `names.append("Ada")`.
- **filter**: make a new list of only the elements that pass a test.
- **append**: add an element to the end of a list, with `my_list.append(value)`.

## In place or new list?
id: in-place-or-new
type: choose

Lists are **mutable**: some operations change a list *in place*, and others leave the list unchanged and make a new value.

- In place: `nums.append(x)`, `nums.sort()`, `nums.remove(x)`, `nums.pop()`, `nums[i] = x`
- New value: `sorted(nums)`, `nums + [x]`, `len(nums)`

Methods that change a list in place, such as `sort()`, return `None`.
`pop()` is different: it removes the last element and also returns it.

Don't add or remove elements of a list in a for loop over that same list.
The loop moves through the list by index, so after a removal, the next element slides into the removed one's place, and the loop skips it.
To remove elements, build a new list of the ones to keep instead.

### Task
Choose the correct answer to each question.

### Question
What does `last = nums.pop()` do?
- [ ] Assigns the last element to `last` and leaves `nums` unchanged
- [x] Removes the last element of `nums` and assigns it to `last`
- [ ] Removes the last element of `nums` and assigns `None` to `last`

### Question
What does `nums[0] = 9` do?
- [x] Replaces the first element with 9
- [ ] Inserts 9 at the front, so the list gets longer
- [ ] Causes an error, because lists can't be changed

### Question
Which expression makes a new sorted list and leaves `nums` unchanged?
- [ ] `nums.append(4)`
- [x] `sorted(nums)`
- [ ] `nums.sort()`
- [ ] `nums.remove(4)`

### Question
What is the value of `result` after `result = nums.sort()`?
- [ ] The sorted list
- [ ] The original list
- [x] `None`

### Question
What is `nums` after this code runs?

```python
nums = [2, 4, 5, 6]
for n in nums:
    if n % 2 == 0:
        nums.remove(n)
```
- [ ] `[5]`
- [x] `[4, 5]`
- [ ] An error, because the list changed during the loop

### Hint
Methods called on the list itself, like `nums.sort()`, change the list.
Functions that take the list as an argument, like `sorted(nums)`, give back something new.
For the loop, trace the list and the index after each removal.

### Toolbox
```python
nums.append(x)     # add to the end
nums.sort()        # sort in place
nums.remove(x)     # remove the first x
last = nums.pop()  # remove and return the last
nums[i] = x        # replace an element
```
Change a list in place.

### Terms
- **mutable**: able to be changed after it is made, as lists can.

## Trace list changes
id: trace-list-changes
type: predict

Three more methods change a list in place:

- `insert(i, x)` puts `x` at index `i`, and moves the elements after it over by one.
- `remove(x)` removes the first element equal to `x`, and only the first.
- `pop(i)` removes the element at index `i` and returns it; `pop()` with no argument does the same for the last element.

To trace code that changes a list, write down the whole list after each statement.

### Task
What does this program print?

### Code
```python
items = [5, 3, 8]
items.append(items[0] - 3)
items[1] = 8
print(items)
items.insert(0, 4)
items.remove(8)
print(items)
popped = items.pop(1)
items.sort()
print(popped, items)
```

### Hint
Write the list after every statement.
`remove(8)` takes out only the first `8`, and `pop(1)` removes the element at index `1`.

### Toolbox
```python
items.insert(0, x)  # put x first
items.remove(x)     # the first x only
last = items.pop()  # remove and return the last
```
More ways to change a list in place.

## Handy list functions
id: list-functions
type: predict

Many common list tasks already have a [built-in function](https://docs.python.org/3/builtins/functions.html) or [method](https://docs.python.org/3/tutorial/datastructures.html#more-on-lists):

| Expression | Result |
| --- | --- |
| `sum(nums)`, `max(nums)`, `min(nums)` | the total, largest, and smallest |
| `sorted(nums)` | a new sorted list |
| `sorted(nums, reverse=True)` | a new list, sorted from largest to smallest |
| `x in nums` | whether `x` is an element |
| `nums.index(x)` | the index of the first `x` |
| `nums.count(x)` | how many times `x` appears |
| `[0] * 4` | a new list that repeats the elements: `[0, 0, 0, 0]` |

`x in nums` uses the **`in` operator**, which also works on strings and other collections.
`nums.index(x)` raises a `ValueError` if `x` isn't in the list, so check with `in` first.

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
sorted(nums, reverse=True)
nums
9 in nums
5 in nums
nums.index(9)
nums.count(9)
[1, 2] * 2
```

### Hint
`sorted` makes a new list, so `nums` is unchanged.
`index` finds the first match.
Multiplying a list repeats the elements, and doesn't change their values.

### Toolbox
```python
total = sum(nums)
if x in nums:
    where = nums.index(x)
zeros = [0] * 4  # [0, 0, 0, 0]
```
Built-in functions and methods for lists.

### Terms
- **`in` operator**: an operator that tells whether a value is an element of a list, string, or other collection, as in `x in nums`.
