---
id: files
title: Files
week: 10
---

Programs read data from files and write their results to files.

## Read a file
id: files-count
type: write
require: with, open, for
forbid: readlines

To read a text file, open it in a `with` statement, which closes the file for you when the block ends.
A for loop over the **file object** gives you one **line** at a time, as a string that ends with a newline `"\n"`:

```python
with open("scores.txt") as file:
    for line in file:
        print(repr(line))    # 'Ada,95\n'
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
        ...
```
Read a file line by line.

### Terms
- **file object**: what `open` returns; looping over it gives the lines of the file.
- **with statement**: a block that closes the file automatically when it ends.

## Read the fields
id: files-parse
type: write
require: open, strip, split

Each line of a data file usually holds several fields.
Strip the newline off the line, split it at the delimiter, and convert any numbers with `int()` or `float()`.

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
For each line, `fields = line.strip().split(",")`. The name is `fields[0]`, and the score is `int(fields[1])`.

### Toolbox
```python
for line in file:
    fields = line.strip().split(",")
    name = fields[0]
    score = int(fields[1])
```
Split each line into fields.

## Write a file
id: files-write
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

## Count the long words
id: files-long-words
type: write
require: open, split

This one puts the chapter together: open a file, read it line by line, split the lines into words, and count.

### Task
Write a function named `count_long_words` that takes the name of a file and returns how many words in the file have more than 3 letters. Words are separated by spaces, and may be on several lines.

### Files
`fox.txt`:
```text
the quick brown fox
jumps over the lazy dog
```

`empty.txt`:
```text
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

### Check
```python
expect('count_long_words("fox.txt")', count_long_words("fox.txt"), 5)
expect('count_long_words("empty.txt")', count_long_words("empty.txt"), 0)
```

### Hint
Loop over the lines of the file, and inside that, loop over `line.split()`. Count the words with `len(word) > 3`.

### Toolbox
```python
with open(path) as file:
    for line in file:
        for word in line.split():
            ...
```
Read a file word by word.
