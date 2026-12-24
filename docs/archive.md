# PyTrail: retired levels

PyTrail is kept at 150 levels, so a new level usually means removing or merging an old one. This file
keeps the levels that were removed outright, in the same Markdown as `levels/*.md`, so that one can be
restored by pasting it back into a chapter and removing `retired` after its id in `levels/released.txt`.
Levels that were merged into another level (such as `break-for` and `continue-skip`, which became
`break-continue`) live on in that level and aren't kept here.

The levels to look at first the next time one has to go are in [TODO.md](../TODO.md#topics-to-cut).

## Retired levels

### `remove-vowels` (Strings and characters)

Retired to make room for `letter-codes` (`ord` and `chr`) in the same chapter. Its lesson said it "puts
together two earlier ideas", and it was `count-vowels` with `count += 1` changed to `result += ch`, the
first of the [topics to cut](../TODO.md#topics-to-cut).

````markdown
## Remove the vowels
id: remove-vowels
type: write
require: for

This level puts together two earlier ideas: [test each character](level:char-tests), and [build a new string](level:reverse-string) from the ones you keep.

### Task
Write a function named `remove_vowels` that takes a string and returns a new string with all the vowels (lowercase and uppercase) removed. Everything else, including spaces and punctuation, stays in order.

### Starter
```python
def remove_vowels(text: str) -> str:
```

### Solution
```python
def remove_vowels(text: str) -> str:
    result = ""
    for ch in text:
        if ch not in "aeiouAEIOU":
            result += ch
    return result
```

### Check
```python
expect('remove_vowels("banana")', remove_vowels("banana"), "bnn")
expect('remove_vowels("Python")', remove_vowels("Python"), "Pythn")
expect('remove_vowels("I love it!")', remove_vowels("I love it!"), " lv t!")
expect('remove_vowels("")', remove_vowels(""), "")
```

### Wrong
```python
def remove_vowels(text: str) -> str:
    result = ""
    for ch in text:
        if ch not in "aeiou":
            result += ch
    return result
```

### Hint
Build a new string, adding only the characters that aren't vowels, in either case.

### Toolbox
```python
result = ""
for ch in text:
    if ch not in "aeiouAEIOU":
        result += ch
```
Filter the characters of a string.
````

### `while-indexes` (While loops)

Retired because a while loop that steps through a list by index does the job of a for loop, the
anti-pattern that `for-or-while` teaches students to avoid ("Recognize when a `while` loop is the wrong tool
for a job a `for` loop should do," in the Week 9 objectives). It was added for the gaps found in the
homework and quizzes ([plan2.md](../plans/plan2.md)), after a Fall 2024 practice quiz used that pattern.

````markdown
## A while loop over indexes
id: while-indexes
type: fill

A while loop can step through a list by index, as `for i in range(len(nums))` does.
It needs the three parts of every while loop: initialize the index before the loop, test it in the condition, and update it at the end of the body.
Forget the update, and the loop never ends.

### Task
Fill in the blanks so that `doubled` is a new list of every positive number in `nums`, doubled, in order.

### Given
```python
nums = [3, -1, 0, 5]
```

### Code
```python
doubled = []
i = ___
while ___:
    if nums[i] > 0:
        doubled.append(nums[i] * 2)
    ___
```

### Solution
```python
doubled = []
i = 0
while i < len(nums):
    if nums[i] > 0:
        doubled.append(nums[i] * 2)
    i += 1
```

### Check
```python
expect("doubled", doubled, [6, 10])
expect("nums", nums, [3, -1, 0, 5])
```

### Check
```python
nums = []
...
expect("doubled when nums is []", doubled, [])
```

### Check
```python
nums = [-2, 7]
...
expect("doubled when nums is [-2, 7]", doubled, [14])
```

### Hint
Where does the first index start? Which indexes are valid? How does `i` get to the next index?

### Toolbox
```python
i = 0
while i < len(nums):
    ...
    i += 1
```
Loop over indexes with while.
````

### `copy-list` (Changing lists)

Retired to make room for splitting `range-enumerate` into `range-basics` and `enumerate-pairs`. Its main
idea, that a function's parameter refers to the caller's list, is also in `list-aliasing` (Slicing), and its
task, which copies a list with a loop and then changes one element, didn't match its lesson well.

````markdown
## Copy before you change
id: copy-list
type: write
require: for, append
forbid: copy(, list(, [:]

When a function's parameter refers to a list, it's the caller's list, not a copy.
So a function that changes the list in place, as `nums[i] = ...` does, changes the caller's list too.

When a function must leave its argument alone, it first makes a **copy**: a new list with the same elements.
Then it changes the copy and returns it.

### Task
Without using `list()`, `copy()`, or slicing, write a function named `clear_spot` that takes a list and an index, and returns a new list that is the same except that the element at that index is `0`. The list it was given must not change.

### Solution
```python
def clear_spot(nums, i):
    result = []
    for n in nums:
        result.append(n)
    result[i] = 0
    return result
```

### Check
```python
nums = [4, 7, 9]
expect("clear_spot([4, 7, 9], 1)", clear_spot(nums, 1), [4, 0, 9])
expect("the list after clear_spot(nums, 1)", nums, [4, 7, 9])
expect("clear_spot([5], 0)", clear_spot([5], 0), [0])
```

### Hint
Build a new list with the same elements, using a loop and `append`. Then change the new list, and return it.

### Toolbox
```python
copy = []
for x in items:
    copy.append(x)
```
Copy a list before changing it.

### Terms
- **copy**: a new list with the same elements, so that changing one doesn't change the other.
````

### `review-keep-odds` (Review)

Retired to make room for splitting `boolean-expressions` into comparison and logical operators. It was
the third level that filters the odd numbers from a list, after `filter-odds` (with a loop) and
`comprehension-filter` (with a comprehension), and it only wrapped the loop in a function.

````markdown
## Keep the odd numbers
id: review-keep-odds
type: write

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
Write a function named `keep_odds` that takes a list of integers and returns a new list of just the odd ones, in order. The original list must not change.

### Solution
```python
def keep_odds(nums: list[int]) -> list[int]:
    odds = []
    for n in nums:
        if n % 2 == 1:
            odds.append(n)
    return odds
```

### Check
```python
nums = [3, 8, 5, -7, 0]
expect("keep_odds([3, 8, 5, -7, 0])", keep_odds(nums), [3, 5, -7])
expect("the original list after keep_odds", nums, [3, 8, 5, -7, 0])
expect("keep_odds([2, 4])", keep_odds([2, 4]), [])
expect("keep_odds([])", keep_odds([]), [])
```

### Hint
This is a filter: a new list, a loop, and a test. A comprehension works too.

### Toolbox
```python
[n for n in nums if n % 2 == 1]
```
Filter a list.
````
