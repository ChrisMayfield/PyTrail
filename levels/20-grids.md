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

## Rows and cells
id: grid-cells
type: click
difficulty: intermediate

An element of a grid is called a **cell**.
When you use only one index, you get a whole row, and a for loop over a grid gives you one row at a time.

There is no shortcut for a whole *column*, because each of its cells is in a different list.
Instead, go through the rows, and use the same column index in each one:

```python
for row in grid:
    print(row[2])  # the cell in column 2 of each row
```

### Task
Look at this grid.

### Code
```python
grid = [
    [{{15|4}}, {{27|1}}, {{31|0}}],
    [{{42|0}}, {{53|1,4}}, {{64|2}}],
    [{{70|3}}, {{86|1,3}}, {{98|3,4}}],
]
```

### Step
Click every cell that is printed by `for row in grid: print(row[1])`.

### Step
Click the cell `grid[1][2]`.

### Step
Click every cell that is printed by `for n in grid[2]: print(n)`.

### Step
Click every cell that is printed by `for i in range(3): print(grid[i][i])`.

### Hint
Rows and columns are numbered from `0`.
The first index is the row, and the second index is the column.
For the last step, write down both indexes for each value of `i`.

### Toolbox
```python
grid[r]     # row r
grid[r][c]  # one cell
for row in grid:
    print(row[c])  # column c
```
Reach a row, a column, or a cell.

### Terms
- **cell**: one element of a grid, at a certain row and column.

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

## Make a game board
id: new-grid
type: write

Many games are played on a grid, such as tic-tac-toe, and a program changes one cell for each move.
To change a cell, assign to it with both indexes, as in `board[0][0] = "X"`.

Be careful when you make the grid.
`["-"] * 3` is a good way to make one row, but multiplying a list of rows doesn't copy the row:

```python
board = [["-"] * 3] * 3
board[0][0] = "X"
for row in board:
    print(row)
```

This program puts *one* X on the board, but prints three:

```text
['X', '-', '-']
['X', '-', '-']
['X', '-', '-']
```

There is only one row *object*, and `board` refers to that same list three times.
As when you [assign a list to another variable](level:copy-list-first), a change to the list shows up everywhere that the list is used.
To get separate rows, make each one with its own `["-"] * 3`.

### Task
Write a function named `new_board` that takes a number of rows and a number of columns, and returns a grid with `"-"` in every cell.
Each row must be a separate list, so that a game can change one cell at a time.

### Starter
```python
def new_board(rows: int, cols: int) -> list[list[str]]:
```

### Solution
```python
def new_board(rows: int, cols: int) -> list[list[str]]:
    board = []
    for r in range(rows):
        board.append(["-"] * cols)
    return board
```

### Check
```python
expect("new_board(2, 3)", new_board(2, 3), [["-", "-", "-"], ["-", "-", "-"]])
expect("new_board(3, 1)", new_board(3, 1), [["-"], ["-"], ["-"]])
```

### Check
```python
board = new_board(3, 2)
board[0][1] = "X"
expect('new_board(3, 2), after changing cell [0][1] to "X"', board, [["-", "X"], ["-", "-"], ["-", "-"]])
```

### Wrong
```python
def new_board(rows: int, cols: int) -> list[list[str]]:
    return [["-"] * cols] * rows
```

### Wrong
```python
def new_board(rows: int, cols: int) -> list[list[str]]:
    board = []
    row = ["-"] * cols
    for r in range(rows):
        board.append(row)
    return board
```

### Wrong
```python
def new_board(rows: int, cols: int) -> list[list[str]]:
    board = []
    for r in range(cols):
        board.append(["-"] * rows)
    return board
```

### Hint
Start with an empty list, and add one row at a time.
Where should the code that makes a row go, so that it runs once for each row?

### Toolbox
```python
grid = []
for r in range(rows):
    grid.append(["-"] * cols)  # a new row each time
grid[r][c] = "X"
```
Make a grid of separate rows, and change a cell.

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
