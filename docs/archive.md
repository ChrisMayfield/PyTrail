# PyTrail: retired levels

PyTrail is kept at 150 levels, so a new level usually means removing or merging an old one. This file
keeps the levels that were removed outright, in the same Markdown as `levels/*.md`, so that one can be
restored by pasting it back into a chapter and removing `retired` after its id in `levels/released.txt`.
Levels that were merged into another level (such as `break-for` and `continue-skip`, which became
`break-continue`) live on in that level and aren't kept here.

The levels to look at first the next time one has to go are in [TODO.md](../TODO.md#topics-to-cut).

## Retired levels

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
