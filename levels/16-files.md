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
Which function opens a file?
The loop shows what the file object must be called.
Which string method removes the newline at the end of a line?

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
Each line of `scores.txt` holds a name and a score.
Make a list named `names` of the names, in order, and add up the scores in a variable named `total`.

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
Strip each line and split it at the comma.
The first field is the name, and the second is the score, which still needs converting to a number.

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

## Choose the mode
id: file-modes
type: choose

The mode decides what happens as soon as `open` runs, before the program reads or writes anything:

| Mode | If the file exists | If the file doesn't exist |
| --- | --- | --- |
| `"r"` | starts at the beginning | raises an error |
| `"w"` | erases everything in it | makes an empty file |
| `"a"` | keeps everything in it | makes an empty file |

A file object also does only what its mode is for: one that was opened to read can't write, and one that was opened to write can't read.

### Task
Choose the answer to each question.

### Question
A thermometer runs a program every hour, which saves one more temperature in the same file.
Which mode should the program use?
- [ ] `"r"`
- [ ] `"w"`
- [x] `"a"`

### Question
A program runs `open("essay.txt", "w")`, and then crashes before it writes anything.
What is in `essay.txt`, which had 500 words before?
- [x] Nothing
- [ ] The same 500 words
- [ ] The 500 words, and then an empty line

### Question
What happens when this code runs, if `notes.txt` exists?

```python
with open("notes.txt") as file:
    file.write("Buy milk")
```
- [ ] The file has only `Buy milk`
- [x] An error, and the file doesn't change
- [ ] `Buy milk` is added at the end of the file

### Question
A game saves the player's settings, and only the latest settings matter.
Which mode should the program use to save them?
- [ ] `"r"`
- [x] `"w"`
- [ ] `"a"`

### Question
The name of a file is misspelled in a call to `open`.
In which mode does the program find out right away?
- [x] `"r"`
- [ ] `"w"`
- [ ] `"a"`

### Hint
Ask whether the old contents of the file are still needed.
When `open` has no second argument, the mode is `"r"`.

### Toolbox
```python
open(path)       # "r": read a file that exists
open(path, "w")  # erase the file, or make a new one
open(path, "a")  # add to the end, or make a new one
```
Choose the mode for a file.

## Copy some of the lines
id: copy-lines
type: arrange

A program can have two files open at the same time, such as one to read and another to write.
Put one `with` statement inside the other, and give the file objects different names.

A file object for writing stays open until its `with` block ends, so each call to `write` adds after the text that was written before.
Opening the file again is what erases it, or not, depending on the mode.

### Task
Arrange the lines to finish the function `copy_errors`, which takes the names of two files.
It copies the lines that start with `ERROR` from the first file to the second.
If the second file already exists, its old contents are replaced.

### Files
`log.txt`:
```text
OK: started
ERROR: no paper
OK: printed page 1
ERROR: low ink
```

### Starter
```python
def copy_errors(source: str, target: str) -> None:
```

### Solution
```python
def copy_errors(source: str, target: str) -> None:
    with open(source) as old_file:
        with open(target, "w") as new_file:
            for line in old_file:
                if line.startswith("ERROR"):
                    new_file.write(line)
```

### Extra
```python
with open(target, "a") as new_file:
new_file.write(line + "\n")
```

### Check
```python
copy_errors("log.txt", "errors.txt")
with open("errors.txt") as file:
    text = file.read()
expect("the text of errors.txt", text, "ERROR: no paper\nERROR: low ink\n")
```

### Check
```python
copy_errors("log.txt", "errors.txt")
copy_errors("log.txt", "errors.txt")
with open("errors.txt") as file:
    text = file.read()
expect("the text of errors.txt after calling copy_errors twice", text, "ERROR: no paper\nERROR: low ink\n")
```

### Wrong
```python
def copy_errors(source: str, target: str) -> None:
    with open(source) as old_file:
        with open(target, "a") as new_file:
            for line in old_file:
                if line.startswith("ERROR"):
                    new_file.write(line)
```

### Wrong
```python
def copy_errors(source: str, target: str) -> None:
    with open(source) as old_file:
        with open(target, "w") as new_file:
            for line in old_file:
                if line.startswith("ERROR"):
                    new_file.write(line + "\n")
```

### Wrong
```python
def copy_errors(source: str, target: str) -> None:
    with open(source) as old_file:
        for line in old_file:
            if line.startswith("ERROR"):
                with open(target, "w") as new_file:
                    new_file.write(line)
```

### Hint
How many times should each file be opened?
What is the last character of each line that the loop gets?

### Toolbox
```python
with open(source) as old_file:
    with open(target, "w") as new_file:
        for line in old_file:
            new_file.write(line)
```
Read one file while writing another.

## Count the long words
id: count-long-words
type: arrange

This level puts the whole chapter together: open a file, read it line by line, split the lines into words, and count.
The loop over the words of a line goes inside the loop over the lines, which makes a **nested loop**.

### Task
Arrange the lines to finish the function `count_long_words`, which takes the name of a file and returns how many words in the file have more than 3 letters.
Words are separated by spaces, and may be on several lines.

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
count += len(word)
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

### Wrong
```python
def count_long_words(path: str) -> int:
    count = 0
    with open(path) as file:
        for line in file:
            for word in line.split():
                if len(word) > 3:
                    count += len(word)
    return count
```

### Hint
Which lines should run once, which should run once for each line of the file, and which should run once for each word?
When you loop over a string, what do you get each time?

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
