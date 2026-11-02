# PyTrail: retired levels

PyTrail is kept at 150 levels, so a new level usually means removing or merging an old one. This file
keeps the levels that were removed outright, in the same Markdown as `levels/*.md`, so that one can be
restored by pasting it back into a chapter and removing `retired` after its id in `levels/released.txt`.
Levels that were merged into another level (such as `break-for` and `continue-skip`, which became
`break-continue`) live on in that level and aren't kept here.

The [candidates](#candidates-to-cut) at the end are the levels to look at first the next time one has to go.

## Retired levels

### `review-keep-odds` (Review), retired November 2026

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

## Candidates to cut

Found in November 2026, strongest first. Check that a candidate is still a near-duplicate before cutting
it, since the levels may have changed since then.

1. **Drop `remove-vowels` (Strings).** Its lesson says it "puts together two earlier ideas", and it is
   `count-vowels` with `count += 1` changed to `result += ch`.
2. **Drop `first-repeat` (Sets) or `review-unique` (Review).** Both keep a set of the values already seen,
   as does `input-until-repeat`. `review-unique` contains the pattern of `first-repeat`, plus building a
   list.
3. **Merge `random-basics` into `roll-until-six` (While).** The lesson on the `random` module would move
   into `roll-until-six`. But that level uses only `randint`, so `choice`, `shuffle`, and `seed` would no
   longer be practiced.
4. **Merge `mixed-types` into `type-conversion` (Expressions).** They overlap, as both evaluate
   expressions like `"Age: " + 19` and `int("3")`. But `mixed-types` was added on purpose to fill a gap
   found in the homework and quizzes (see [plan_gaps.md](plan_gaps.md)), so the merged level would have
   to keep its "find each operand's type first" idea.

Not a candidate: `split-fields` (Slicing) and `parse-fields` (Files) look alike, but `parse-fields` adds
reading a file, a week later in the course.
