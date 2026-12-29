---
id: errors
title: Errors and exceptions
---

Some errors aren't mistakes in the code, such as a missing file, and a program can handle them instead of crashing.

## Catch an error
id: try-except
type: click
difficulty: intermediate

A **try statement** lets a program handle an error instead of crashing.
Python runs the code in the `try` block.
If that code raises the exception named in `except`, Python skips the rest of the `try` block and jumps straight to the `except` block.
Then Python carries on after the whole statement.
If nothing goes wrong, the `except` block is skipped.

```python
try:
    age = int(text)
except ValueError:
    age = 0
```

Name the specific exception you expect, such as `ValueError`, so that other mistakes, like a typo that causes a `NameError`, are still reported.

### Task
This program runs several times, and the user enters something different each time.

### Code
```python
text = {{input("Number: ")|0}}
try:
    {{n = int(text)|1}}
    {{print("ok", n)|3}}
except ValueError:
    {{print("bad", text)|2}}
{{print("done")|2,3}}
```

### Step
When the user enters `3.5`, click the code that raises the `ValueError`.

### Step
When the user enters `x`, click every *print statement* that runs.

### Step
When the user enters `12`, click every *print statement* that runs.

### Hint
When `int()` fails, Python skips the rest of the `try` block.
The last line isn't inside either block.

### Toolbox
```python
try:
    n = int(text)
except ValueError:
    n = 0
```
Handle an error instead of crashing.

### Terms
- **try statement**: a statement that runs a block and, if a named exception occurs, runs an `except` block instead of crashing.

## A missing file
id: file-not-found
type: fill
require: except FileNotFoundError

Opening a file that doesn't exist raises a **`FileNotFoundError`**.
Programs that read a file named by the user should catch this error and respond in a helpful way, instead of crashing.

### Task
Fill in the blanks so that `count_lines` returns how many lines a file has, or `-1` if the file doesn't exist.

### Files
`scores.txt`:
```text
Ada,95
Alan,88
Grace,100
```

### Code
```python
def count_lines(path: str) -> int:
    ___:
        count = 0
        with open(path) as file:
            for line in file:
                count += 1
        return count
    ___ ___:
        return ___
```

### Solution
```python
def count_lines(path: str) -> int:
    try:
        count = 0
        with open(path) as file:
            for line in file:
                count += 1
        return count
    except FileNotFoundError:
        return -1
```

### Check
```python
expect('count_lines("scores.txt")', count_lines("scores.txt"), 3)
expect('count_lines("missing.txt")', count_lines("missing.txt"), -1)
```

### Hint
The lines that might fail go in the first block, and what to do when they fail goes in the second.
Which error does `open` raise for a missing file?

### Toolbox
```python
try:
    with open(path) as file:
        ...
except FileNotFoundError:
    ...
```
Handle a file that doesn't exist.

### Terms
- **`FileNotFoundError`**: an error that means no file has the name given to `open`.

## Skip the bad data
id: skip-bad-data
type: arrange

Real data files have mistakes in them: blank lines, typos, a word where a number should be.
Catching the `ValueError` from `int()` lets a program skip the bad lines and use the good ones.
A block can't be empty, so a block with nothing to do holds a **pass statement**, such as a function you haven't written yet:

```python
def save_report(path: str) -> None:
    pass
```

### Task
Each line of `numbers.txt` should hold a whole number, but some don't.
Arrange the lines to finish the function `total`, which takes the name of a file and returns the sum of the numbers in it, skipping any line that `int()` can't convert.

### Files
`numbers.txt`:
```text
10
20
twelve

5
```

### Starter
```python
def total(path: str) -> int:
```

### Solution
```python
def total(path: str) -> int:
    result = 0
    with open(path) as file:
        for line in file:
            try:
                result += int(line)
            except ValueError:
                pass
    return result
```

### Extra
```python
except FileNotFoundError:
result = int(line)
```

### Check
```python
expect('total("numbers.txt")', total("numbers.txt"), 35)
```

### Wrong
```python
def total(path: str) -> int:
    result = 0
    with open(path) as file:
        try:
            for line in file:
                result += int(line)
        except ValueError:
            pass
    return result
```

### Wrong
```python
def total(path: str) -> int:
    result = 0
    with open(path) as file:
        for line in file:
            try:
                result += int(line)
            except FileNotFoundError:
                pass
    return result
```

### Wrong
```python
def total(path: str) -> int:
    result = 0
    with open(path) as file:
        for line in file:
            try:
                result = int(line)
            except ValueError:
                pass
    return result
```

### Hint
An error skips the rest of the `try` block.
When `int()` can't convert `twelve`, how much should be skipped, and what should still run?

### Toolbox
```python
for line in file:
    try:
        total += int(line)
    except ValueError:
        pass
```
Skip lines that aren't numbers.

### Terms
- **pass statement**: a statement that does nothing, used where Python needs a statement but there's nothing to do.
