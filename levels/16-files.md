---
id: files
title: File I/O
---

Programs read data from files and write their results to files.

## Fill in a with statement
id: with-fill
type: fill

Reading or writing a file always takes the same steps: `open` it with a **mode**, give the **file object** that `open` returns a name in a **`with` statement**, and use the file object inside the block.
The `with` statement closes the file for you when the block ends.
The mode `"r"` reads the file; it's what `open` uses when you leave the mode out.

### Task
Fill in the blanks so that the program makes a list named `colors` of the lines in `colors.txt`, without their newlines.

### Files
`colors.txt`:
```text
red
green
blue
```

### Code
```python
colors = []
with ___("colors.txt", "r") as ___:
    for line in file:
        colors.append(line.___())
```

### Solution
```python
colors = []
with open("colors.txt", "r") as file:
    for line in file:
        colors.append(line.strip())
```

### Check
```python
expect("colors", colors, ["red", "green", "blue"])
```

### Hint
Which function opens a file? The loop shows what the file object must be called. Which string method removes the newline at the end of a line?

### Toolbox
```python
with open("colors.txt", "r") as file:  # mode "r"; file is the file object
    ...                                # the file closes when the block ends
```
The parts of a with statement.

### Terms
- **mode**: how `open` opens a file, given as its second argument, such as `"r"` to read.
- **file object**: what `open` returns; looping over it gives the lines of the file.
- **with statement**: a block that closes the file automatically when it ends.

## Read a file
id: read-file
type: write
require: with, open, for
forbid: readlines

To read a text file, open it in a `with` statement.
A for loop over the file object gives you one *line* at a time, as a string that ends with a newline `"\n"`:

```python
with open("scores.txt") as file:
    for line in file:
        print(repr(line))  # 'Ada,95\n'
```

### Task
Count the lines in `scores.txt`, and store the count in a variable named `count`.

### Files
`scores.txt`:
```text
Ada,95
Alan,88
Grace,100
```

### Solution
```python
count = 0
with open("scores.txt") as file:
    for line in file:
        count += 1
```

### Check
```python
expect("count", count, 3)
```

### Hint
Start a counter at 0, then add 1 for each line in the file.

### Toolbox
```python
with open("scores.txt") as file:
    for line in file:
        print(repr(line))  # 'Ada,95\n': each line ends with a newline
```
Read a file line by line.

## Read the fields
id: parse-fields
type: write
require: open, strip, split

Each line of a data file usually holds several fields.
Strip the newline off the line, [split it at the delimiter](level:split-fields), and convert any numbers with `int()` or `float()`.

### Task
Each line of `scores.txt` holds a name and a score. Make a list named `names` of the names, in order, and add up the scores in a variable named `total`.

### Files
`scores.txt`:
```text
Ada,95
Alan,88
Grace,100
```

### Solution
```python
names = []
total = 0
with open("scores.txt") as file:
    for line in file:
        fields = line.strip().split(",")
        names.append(fields[0])
        total += int(fields[1])
```

### Check
```python
expect("names", names, ["Ada", "Alan", "Grace"])
expect("total", total, 283)
```

### Hint
Strip each line and split it at the comma. The first field is the name, and the second is the score, which still needs converting to a number.

### Toolbox
```python
for line in file:
    fields = line.strip().split(",")
    name = fields[0]
    score = int(fields[1])
```
Split each line into fields.

## Write a file
id: write-file
type: write
require: open, write

Open a file in **write mode** with `open(name, "w")`.
Write mode creates the file, or erases it if it already exists.
`file.write(text)` writes exactly the text you give it, with no newline added, so end each line with `"\n"` yourself.
**Append mode**, `"a"`, adds to the end of the file instead of erasing it.

### Task
Write each color in `colors` to a file named `colors.txt`, one per line.

### Given
```python
colors = ["red", "green", "blue"]
```

### Solution
```python
with open("colors.txt", "w") as file:
    for color in colors:
        file.write(color + "\n")
```

### Check
```python
with open("colors.txt") as file:
    text = file.read()
expect("the text of colors.txt", text, "red\ngreen\nblue\n")
```

### Check
```python
colors = ["gold"]
...
with open("colors.txt") as file:
    text = file.read()
expect('the text of colors.txt when colors is ["gold"]', text, "gold\n")
```

### Hint
Open the file with `"w"`, loop over the colors, and write each one followed by `"\n"`.

### Toolbox
```python
with open("colors.txt", "w") as file:
    file.write(color + "\n")
```
Write lines to a file.

### Terms
- **write mode**: opening a file with `"w"`, which erases it before writing.
- **append mode**: opening a file with `"a"`, which writes after what is already there.

## Append to a file
id: append-file
type: predict

Opening a file in write mode `"w"` erases whatever was in it.
Opening it in *append mode* `"a"` keeps what is there and adds to the end.
Append mode is how a program adds to a log, or saves results from several runs.

To check what a file holds, you don't always need its lines one at a time.
`file.read()` returns the whole file as one string, newlines and all, which is handy for counting its characters or searching all of it at once:

```python
with open("notes.txt") as file:
    text = file.read()
print(len(text))       # how many characters
print("todo" in text)  # whether "todo" appears anywhere
```

And since [`split()`](level:char-tests) splits at newlines as well as spaces, `text.split()` gives the words of the whole file.

### Task
What does this program print?

### Code
```python
with open("log.txt", "w") as file:
    file.write("one\n")
with open("log.txt", "a") as file:
    file.write("two\n")
with open("log.txt") as file:
    print(file.read().split())
with open("log.txt", "w") as file:
    file.write("three\n")
with open("log.txt") as file:
    print(file.read().split())
```

### Hint
The second `"w"` erases the file before it writes.

### Toolbox
```python
with open("log.txt", "a") as file:
    file.write("more\n")
```
Add to the end of a file.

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
When `int()` fails, Python skips the rest of the `try` block. The last line isn't inside either block.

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
The lines that might fail go in the first block, and what to do when they fail goes in the second. Which error does `open` raise for a missing file?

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
Each line of `numbers.txt` should hold a whole number, but some don't. Arrange the lines to finish the function `total`, which takes the name of a file and returns the sum of the numbers in it, skipping any line that `int()` can't convert.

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

### Hint
An error skips the rest of the `try` block. When `int()` can't convert `twelve`, how much should be skipped, and what should still run?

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

## Count the long words
id: count-long-words
type: arrange

This level puts the whole chapter together: open a file, read it line by line, split the lines into words, and count.
The loop over the words of a line goes inside the loop over the lines, which makes a **nested loop**.

### Task
Arrange the lines to finish the function `count_long_words`, which takes the name of a file and returns how many words in the file have more than 3 letters. Words are separated by spaces, and may be on several lines.

### Files
`fox.txt`:
```text
the quick brown fox
jumps over the lazy dog
```

`empty.txt`:
```text
```

### Starter
```python
def count_long_words(path: str) -> int:
```

### Solution
```python
def count_long_words(path: str) -> int:
    count = 0
    with open(path) as file:
        for line in file:
            for word in line.split():
                if len(word) > 3:
                    count += 1
    return count
```

### Extra
```python
for word in line:
```

### Check
```python
expect('count_long_words("fox.txt")', count_long_words("fox.txt"), 5)
expect('count_long_words("empty.txt")', count_long_words("empty.txt"), 0)
```

### Wrong
```python
def count_long_words(path: str) -> int:
    count = 0
    with open(path) as file:
        for line in file:
            for word in line:
                if len(word) > 3:
                    count += 1
    return count
```

### Hint
Which lines should run once, which should run once for each line of the file, and which should run once for each word? When you loop over a string, what do you get each time?

### Toolbox
```python
with open(path) as file:
    for line in file:
        for word in line.split():
            ...
```
Read a file word by word.

### Terms
- **nested loop**: a loop inside the body of another loop.
