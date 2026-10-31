---
id: slices
title: Slicing and string methods
week: 10
---

Slices and string methods take text apart and put it back together.

## Slices
id: slices-predict
type: predict

A **slice** takes part of a string or a list: `word[start:stop:step]`.
It works just like `range(start, stop, step)`: from `start` up to, but not including, `stop`.
Leave out `start` to begin at the beginning, and leave out `stop` to go to the end.
A step of `-1` goes backward.

Slices never raise an `IndexError`. A stop past the end just stops at the end, and an empty range gives an empty string.

### Task
What does each expression evaluate to? Include the quotes.

### Code
```python
word = "python"
```

### Items
```python
word[1:4]
word[:2]
word[3:]
word[-3:]
word[::2]
word[::-1]
word[2:100]
word[4:2]
```

### Hint
Number the letters from 0: p=0, y=1, t=2, h=3, o=4, n=5. The stop index isn't included.

### Toolbox
```python
word[1:4]     # characters 1, 2, 3
word[:2]      # the first two
word[-3:]     # the last three
word[::-1]    # backward
```
Slice a string or a list.

### Terms
- **slice**: part of a string or list, written `[start:stop:step]`.

## Split a line into fields
id: slices-split
type: write
require: split, strip, for

Text from a file usually needs cleaning up. Three string methods do most of the work:

- `text.strip()` returns a copy without the spaces (and newline) at each end.
- `text.split(",")` returns a list of the pieces between the commas. With no argument, `split()` splits at any spaces.
- `", ".join(items)` does the opposite: it glues a list of strings together with `", "` between them.

### Task
`line` holds fields separated by commas, with extra spaces. Make a list named `fields` of the pieces, each one stripped of spaces. Use `split`, a for loop, and `strip`.

### Given
```python
line = "  Ada Lovelace , 1815 ,London\n"
```

### Solution
```python
fields = []
for piece in line.split(","):
    fields.append(piece.strip())
```

### Check
```python
expect("fields", fields, ["Ada Lovelace", "1815", "London"])
```

### Check
```python
line = "a,b"
...
expect('fields when line is "a,b"', fields, ["a", "b"])
```

### Hint
Loop over `line.split(",")`, and append `piece.strip()` for each piece.

### Toolbox
```python
fields = []
for piece in line.split(","):
    fields.append(piece.strip())
```
Split a line and clean up each piece.

### Terms
- **delimiter**: the character that separates fields, such as the comma in `"a,b,c"`.

## More string methods
id: slices-methods
type: predict

Strings have many more methods. These come up often:

| Expression | Result |
| --- | --- |
| `sub in text` | whether `sub` appears anywhere in `text` |
| `text.startswith(sub)`, `text.endswith(sub)` | whether it starts or ends with `sub` |
| `text.find(sub)` | the index of the first `sub`, or `-1` if it isn't there |
| `text.count(sub)` | how many times `sub` appears |
| `text.replace(old, new)` | a copy with every `old` replaced by `new` |
| `text.lower()`, `text.upper()` | a lowercase or uppercase copy |

String comparisons are case-sensitive, so to compare ignoring case, convert both sides with `lower()` first.

### Task
After this code runs, what is the value of each expression?

### Code
```python
text = "Hello, World"
```

### Items
```python
"World" in text
"world" in text
text.startswith("Hell")
text.find("o")
text.find("z")
text.count("l")
text.replace("l", "L")
text.lower() == "hello, world"
```

### Hint
`in` is case-sensitive. `find` counts from 0, and gives `-1` when it can't find the text.

### Toolbox
```python
if "cat" in text.lower():
    ...
text.replace("old", "new")
```
Search and change text with string methods.

## Join a list into a string
id: slices-join
type: write
lines: 1
require: join

`join` is the opposite of `split`: it glues a list of strings into one string.
The string you call it on goes **between** the pieces:

```python
"-".join(["a", "b", "c"])     # 'a-b-c'
"".join(["a", "b", "c"])      # 'abc'
```

### Task
Assign to `line` a string of the words in `words`, separated by a comma and a space.

### Given
```python
words = ["red", "green", "blue"]
```

### Solution
```python
line = ", ".join(words)
```

### Check
```python
expect("line", line, "red, green, blue")
```

### Check
```python
words = ["solo"]
...
expect('line when words is ["solo"]', line, "solo")
```

### Hint
Call `join` on the separator `", "`, with the list as the argument.

### Toolbox
```python
line = ", ".join(words)
```
Join a list of strings.

## Initials
id: slices-initials
type: write
require: split, upper

`split()` with no argument breaks text into words, and `upper()` returns an uppercase copy.

### Task
Write a function named `initials` that takes a full name and returns its initials in uppercase. For example, `initials("ada king lovelace")` returns `"AKL"`.

### Solution
```python
def initials(full_name: str) -> str:
    result = ""
    for name in full_name.split():
        result += name[0]
    return result.upper()
```

### Check
```python
expect('initials("ada king lovelace")', initials("ada king lovelace"), "AKL")
expect('initials("Grace Hopper")', initials("Grace Hopper"), "GH")
expect('initials("  alan   turing ")', initials("  alan   turing "), "AT")
```

### Hint
Loop over `full_name.split()`, and add the first character `name[0]` of each word to a result string. Make it uppercase at the end.

### Toolbox
```python
for name in full_name.split():
    result += name[0]
```
Split text into words.

## Strings don't change
id: slices-immutable
type: predict

Strings are **immutable**: no method can change a string.
Methods like `upper()` and `strip()` **return a new string**, and the original stays as it was.
So `line.strip()` on its own line does nothing useful; you have to assign the result: `line = line.strip()`.

### Task
After this code runs, what is the value of each expression?

### Code
```python
name = "  ada  "
name.strip()
name.upper()
shout = name.strip().upper()
```

### Items
```python
name
shout
len(name)
```

### Hint
The second and third lines make new strings, but nothing keeps them.

### Toolbox
```python
line = line.strip()    # keep the new string
```
String methods return a new string.

### Terms
- **immutable**: unable to be changed; strings, numbers, and tuples are immutable.

## Lists do change
id: slices-alias
type: predict

Lists are **mutable**, and that matters when a list is passed to a function.
The parameter refers to the **same list** as the argument, so `append` inside the function changes the caller's list.
But assigning a new list to the parameter only changes what the local name refers to; the caller's list is untouched.
Two names for one list are called **aliases**.

### Task
After this code runs, what is the value of each expression?

### Code
```python
def add_cheer(items: list[str]) -> None:
    items.append("hooray")


def reset(items: list[str]) -> None:
    items = []


cheers = ["hip"]
add_cheer(cheers)
reset(cheers)
same = cheers
same.append("hip")
```

### Items
```python
cheers
len(same)
```

### Hint
`add_cheer` changes the list in place. `reset` only makes its local `items` refer to a new list. `same` is another name for `cheers`.

### Toolbox
```python
def add_cheer(items: list[str]) -> None:
    items.append("hooray")    # changes the caller's list
```
A function can change a list passed to it.

### Terms
- **alias**: another name for the same object, such as two variables that refer to one list.
