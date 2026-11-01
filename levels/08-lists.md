---
id: changing
title: Changing lists
week: 6
---

Change a list in place, or build a new one, with assignment, methods, and functions.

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

### Hint
Assigning to the loop variable doesn't change the list. Loop over the indexes instead, and assign to the element at each index.

### Toolbox
```python
for i in range(len(nums)):
    nums[i] = nums[i] * 2
```
Change every element in place.

## Keep only the odds
id: filter-odds
type: write
require: for, append

To **filter** a list, make a new empty list, loop over the old list, and **append** each element that passes the test.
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
Start with an empty list. Inside the loop, append only the numbers that leave a remainder of 1 when divided by 2.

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
id: in-place-or-new
type: choose

Lists are **mutable**: some operations change a list **in place**, and others leave the list unchanged and make a new value.

- In place: `nums.append(x)`, `nums.sort()`, `nums.remove(x)`, `nums.pop()`, `nums[i] = x`
- New value: `sorted(nums)`, `nums + [x]`, `len(nums)`

Methods that change a list in place, such as `sort()`, return `None`.
`pop()` is the exception: it removes the last element and also returns it.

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
Which statement changes the list `nums` in place?
- [ ] `len(nums)`
- [ ] `sorted(nums)`
- [ ] `nums + [4]`
- [x] `nums.sort()`

### Hint
Methods called on the list itself, like `nums.sort()`, change the list. Functions that take the list as an argument, like `sorted(nums)`, give back something new.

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

## Handy list functions
id: list-functions
type: predict

Many common list tasks already have a built-in function or method:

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
`sorted` makes a new list, so `nums` is unchanged. `index` finds the first match.

### Toolbox
```python
total = sum(nums)
if x in nums:
    where = nums.index(x)
```
Built-in functions and methods for lists.
