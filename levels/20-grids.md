---
id: grids
title: Grids and nested loops
---

A grid has rows and columns, and a loop inside another loop goes through all of them.

## Lists of lists
id: list-of-lists
type: predict

A list can hold other lists, which is a natural way to store a grid or a table.
Containers inside containers are called **nested data**.
Index a list of lists one step at a time, from the left: `grid[r]` is row `r` (a list), and `grid[r][c]` is the element at column `c` of that row.

### Task
After this code runs, what is the value of each expression?

### Code
```python
grid = [[1, 2, 3],
        [4, 5, 6]]
```

### Items
```python
grid[1]
grid[1][2]
grid[0][-1]
len(grid)
len(grid[0])
grid[1][0] + grid[0][1]
```

### Hint
`grid` has 2 rows, and each row has 3 elements.
The first index picks the row.

### Toolbox
```python
grid[row][col]
```
Index into a list of lists.

### Terms
- **nested data**: containers inside containers, such as a list of lists or a list of dictionaries.

## Loops inside loops
id: nested-loops
type: predict

In a [*nested loop*](level:count-long-words), such as one that reads a file word by word, the **inner loop** runs all the way through, from start to finish, for each iteration of the **outer loop**.
So if the outer loop runs 4 times and the inner loop runs 5 times, the inner body runs 4 × 5 = 20 times.
A `break` in the inner loop leaves only the inner loop, and the outer loop goes on.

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
`i` stays at `0` while `j` goes through `0` and `1`; then `i` becomes `1`, and `j` starts over.

### Toolbox
```python
for row in range(rows):
    for col in range(cols):
        ...
```
Nested loops: the inner loop runs fully each time.

### Terms
- **inner loop**: in nested loops, the loop inside, which runs all the way through on each iteration of the outer loop.
- **outer loop**: in nested loops, the loop whose body holds the other one.

## Every pair once
id: every-pair
type: arrange

To compare each element with every other one, use nested loops over the indexes.
Starting the inner loop at `i + 1` visits each pair only once, and never pairs an element with itself.
For example, this code prints `Ada Bo`, `Ada Cy`, and `Bo Cy`:

```python
names = ["Ada", "Bo", "Cy"]
for i in range(len(names)):
    for j in range(i + 1, len(names)):
        print(names[i], names[j])
```

### Task
Arrange the lines to finish the function `has_pair`, which takes a list of integers and a target, and returns `True` if elements at two different indexes add up to the target, and `False` otherwise.

### Starter
```python
def has_pair(nums: list[int], target: int) -> bool:
```

### Solution
```python
def has_pair(nums: list[int], target: int) -> bool:
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return True
    return False
```

### Extra
```python
for j in range(len(nums)):
if i + j == target:
```

### Check
```python
expect("has_pair([2, 7, 5], 12)", has_pair([2, 7, 5], 12), True)
expect("has_pair([2, 7, 5], 10)", has_pair([2, 7, 5], 10), False)
expect("has_pair([3, 1, 3], 6)", has_pair([3, 1, 3], 6), True)
expect("has_pair([], 0)", has_pair([], 0), False)
```

### Wrong
```python
def has_pair(nums: list[int], target: int) -> bool:
    for i in range(len(nums)):
        for j in range(len(nums)):
            if nums[i] + nums[j] == target:
                return True
    return False
```

### Wrong
```python
def has_pair(nums: list[int], target: int) -> bool:
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return True
        return False
```

### Wrong
```python
def has_pair(nums: list[int], target: int) -> bool:
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if i + j == target:
                return True
    return False
```

### Hint
Follow `has_pair([2, 7, 5], 10)` through your code.
Does it ever add an element to itself?
When do you know that no pair works?

### Toolbox
```python
for i in range(len(items)):
    for j in range(i + 1, len(items)):
        ...  # items[i] and items[j]
```
Visit every pair once.

## Row totals
id: row-totals
type: arrange

To compute something for each row of a table, put one loop inside another: the outer loop goes through the rows, and the inner loop goes through the values in one row.
Anything that should start over for each row, like a running total, is initialized inside the outer loop.

### Task
Arrange the lines to finish the function `row_totals`, which takes a list of lists of integers and returns a list of the total of each row, in order.

### Starter
```python
def row_totals(grid: list[list[int]]) -> list[int]:
```

### Solution
```python
def row_totals(grid: list[list[int]]) -> list[int]:
    totals = []
    for row in grid:
        total = 0
        for value in row:
            total += value
        totals.append(total)
    return totals
```

### Extra
```python
total += row
totals.append(value)
```

### Check
```python
expect("row_totals([[1, 2, 3], [4, 5, 6]])", row_totals([[1, 2, 3], [4, 5, 6]]), [6, 15])
expect("row_totals([[7]])", row_totals([[7]]), [7])
expect("row_totals([[], [1, -1]])", row_totals([[], [1, -1]]), [0, 0])
expect("row_totals([])", row_totals([]), [])
```

### Wrong
```python
def row_totals(grid: list[list[int]]) -> list[int]:
    totals = []
    total = 0
    for row in grid:
        for value in row:
            total += value
        totals.append(total)
    return totals
```

### Wrong
```python
def row_totals(grid: list[list[int]]) -> list[int]:
    totals = []
    for row in grid:
        total = 0
        for value in row:
            total += row
        totals.append(total)
    return totals
```

### Wrong
```python
def row_totals(grid: list[list[int]]) -> list[int]:
    totals = []
    for row in grid:
        total = 0
        for value in row:
            total += value
        totals.append(value)
    return totals
```

### Hint
Which lines should run once, which should run once for each row, and which should run once for each value?

### Toolbox
```python
for row in grid:
    total = 0
    for value in row:
        total += value
    totals.append(total)
```
Compute a result for each row.
