---
id: slices
title: Slicing and string methods
week: 10
---

Slices and string methods take text apart and put it back together.

## Slices
id: slice-basics
type: predict

A **slice** takes part of a string or a list: `word[start:stop:step]`.
It works just like `range(start, stop, step)`: from `start` up to, but not including, `stop`.
Leave out `start` to begin at the beginning, and leave out `stop` to go to the end.
A step of `-1` goes backward.

Slices never raise an `IndexError`. A stop past the end just stops at the end, and a slice that selects nothing gives an empty string.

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
Number the letters: `p` is at index `0`, `y` at `1`, `t` at `2`, `h` at `3`, `o` at `4`, and `n` at `5`. The stop index isn't included.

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

## Fill in the slices
id: slice-fill
type: fill

Now write the indexes and slices yourself.
Remember that the stop index isn't included, negative numbers count from the end, and a missing start or stop means "from the beginning" or "to the end."

### Task
Fill in each blank so that the variable gets the part of `word` shown in the comment. Your answers must work for any word, not just `"Dukes"`.

### Given
```python
word = "Dukes"
```

### Code
```python
first = word[___]        # "D"
first_three = word[___]  # "Duk"
last_two = word[___]    # "es"
backward = word[___]   # "sekuD"
```

### Solution
```python
first = word[0]         # "D"
first_three = word[:3]  # "Duk"
last_two = word[-2:]    # "es"
backward = word[::-1]   # "sekuD"
```

### Check
```python
expect("first", first, "D")
expect("first_three", first_three, "Duk")
expect("last_two", last_two, "es")
expect("backward", backward, "sekuD")
```

### Check
```python
word = "Python"
...
expect('first when word is "Python"', first, "P")
expect('first_three when word is "Python"', first_three, "Pyt")
expect('last_two when word is "Python"', last_two, "on")
expect('backward when word is "Python"', backward, "nohtyP")
```

### Wrong
```python
first = word[0]         # "D"
first_three = word[:3]  # "Duk"
last_two = word[-2]     # "es"
backward = word[::-1]   # "sekuD"
```

### Hint
The first character is an index, not a slice. For the last two, start at `-2` and leave out the stop.

### Toolbox
```python
word[0]       # first character
word[:3]      # first three
word[-2:]     # last two
word[::-1]    # backward
```
Write indexes and slices.

## Split a line into fields
id: split-fields
type: write
require: split, strip, for

Text from a file usually needs cleaning up. Three string methods do most of the work:

- `text.strip()` returns a copy without the spaces (and newline) at each end.
- `text.split(",")` returns a list of the pieces between the commas; the comma is the **delimiter**. With no argument, `split()` splits at any spaces.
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
Start with an empty list. `split` gives the pieces; strip each one before you append it.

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
id: string-methods
type: predict

Strings have [many more methods](https://docs.python.org/3/builtins/stdtypes.html#string-methods). These come up often:

| Expression | Result |
| --- | --- |
| `sub in text` | whether `sub` appears anywhere in `text` |
| `text.startswith(sub)`, `text.endswith(sub)` | whether `text` starts or ends with `sub` |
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

## Functions and methods
id: function-vs-method
type: click

There are two ways to call something in Python:

- A *function call* puts every argument in the parentheses: `abs(x)`, `round(price, 2)`.
- A **method call** names a value, then a dot, then the method: `text.strip()`. The method works on the value before the dot, and any other arguments go in the parentheses: `text.replace("a", "b")`.

Methods belong to a type: `strip` and `lower` are string methods, and `sort` is a list method.
Exam questions often say "call the method" or "use the function," so it helps to know which is which.

### Task
Look at this program.

### Code
```python
line = {{input()|2}}
words = {{line.split()|1}}
count = {{len(words)|2}}
first = {{words[0].upper()|1}}
{{print(first, count)|2}}
clean = {{" ".join(words)|1}}
{{words.append("end")|1}}
```

### Step
Click every *method* call.

### Step
Click every *function* call.

### Hint
Method calls have a dot right before the method's name. Function calls start with the function's name.

### Toolbox
```python
len(words)         # function call
line.split()       # method call
```
Function calls and method calls.

### Terms
- **method call**: calling a method on a value with dot notation, such as `text.strip()`.

## Join a list into a string
id: join-strings
type: write
lines: 1
require: join

`join` is the opposite of `split`: it glues a list of strings into one string.
The string you call `join` on goes *between* the pieces:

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

### Wrong
```python
line = ",".join(words)
```

### Hint
`join` is a method of the separator string, and the list is its argument.

### Toolbox
```python
line = ", ".join(words)
```
Join a list of strings.

## Initials
id: initials
type: write
require: split, upper

`split()` with no argument breaks text into words at every run of spaces, so extra spaces don't make empty words: `"  to   be ".split()` is `["to", "be"]`.
Each word is a string, so you can index it like any other string.

`upper()` returns an uppercase copy of a string. It works on a single letter, or on a whole string built up in a loop.

### Task
Write a function named `initials` that takes a full name and returns its initials in uppercase. For example, `initials("ada king lovelace")` returns `"AKL"`.

### Starter
```python
def initials(full_name: str) -> str:
```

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

### Wrong
```python
def initials(full_name: str) -> str:
    result = ""
    for name in full_name.split(" "):
        result += name[0]
    return result.upper()
```

### Hint
`split` gives the words. Build a result string from the first character of each word, and make it uppercase.

### Toolbox
```python
for name in full_name.split():
    result += name[0]
```
Split text into words.

## Strings don't change
id: strings-immutable
type: predict

Strings are [*immutable*, like tuples](level:tuple-immutable): no method can change a string.
Methods like `upper()` and `strip()` *return a new string*, and the original stays as it was.
So a statement like `line.strip()` by itself does nothing useful; you have to assign the result: `line = line.strip()`.

The same goes for a function that is given a string: it can't change the caller's string, so it must return a new one.

### Task
After this code runs, what is the value of each expression?

### Code
```python
def tidy(text: str) -> None:
    text = text.strip()


def tidied(text: str) -> str:
    return text.strip()


name = "  ada  "
tidy(name)
clean = tidied(name)
name.upper()
```

### Items
```python
name
clean
len(name)
```

### Hint
`tidy` only changes its own local `text`. `tidied` returns the new string, and `clean` keeps it. No line changes `name` itself.

### Toolbox
```python
line = line.strip()    # keep the new string
```
String methods return a new string.

## Lists do change
id: list-aliasing
type: predict

Unlike a string, a list is *mutable*: methods like `append` change it [in place](level:in-place-or-new).
That matters when a list is passed to a function.
The parameter refers to the *same list* as the argument, so `append` inside the function changes the caller's list.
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
