---
id: tally
title: Counting with dictionaries
---

A dictionary maps keys to values, which makes it the natural way to count things.

## Look up and change
id: dict-lookup
type: write
require: ages["Alan"]|ages['Alan']

A **dictionary** stores **key**-**value** pairs, written `{key: value, ...}`.
You use the key to look up its value, the way you use an index for a list:

```python
prices = {"tea": 2, "cake": 4}
print(prices["tea"])  # 2
prices["tea"] = 3     # change a value
prices["pie"] = 5     # add a new key
```

Assigning to a key that isn't in the dictionary yet adds the key.

### Task
Assign Alan's age to a variable named `alan`, by looking it up in `ages`.
Then change Ada's age to `37`, and add `"Grace"` with the age `85`.

### Given
```python
ages = {"Ada": 36, "Alan": 41}
```

### Solution
```python
alan = ages["Alan"]
ages["Ada"] = 37
ages["Grace"] = 85
```

### Check
```python
expect("alan", alan, 41)
expect("ages", ages, {"Ada": 37, "Alan": 41, "Grace": 85})
```

### Hint
A lookup puts the key in square brackets after the dictionary's name.
Assigning to a key changes it if it's there, and adds it if it isn't.

### Toolbox
```python
ages["Ada"] = 37    # change: "Ada" is already a key
ages["Grace"] = 85  # add: "Grace" is a new key
```
Assigning to a key changes its value, or adds the key.

### Terms
- **dictionary**: a collection that maps each key to a value.
- **key**: what you look a value up by; each key appears only once.
- **value**: the data stored for a key.

## Keys and values
id: keys-values
type: click

Each entry in a dictionary is a **key-value pair**.
In `prices["tea"] = 2`, the string inside the square brackets is the key, and the value is on the right of `=`.
Square brackets after a dictionary's name, used in an expression, **look up** the value stored for a key.

### Task
Look at this program.

### Code
```python
ages = {}
ages[{{"Ada"|1}}] = {{36|2}}
ages[{{"Alan"|1}}] = {{41|2}}
{{oldest|0}} = {{ages["Alan"]|3}}
print({{oldest|0}}, {{len(ages)|0}})
```

### Step
Click every *key* that is added to the dictionary.

### Step
Click every *value* that is added to the dictionary.

### Step
Click the expression that *looks up* a value.

### Hint
Keys go inside the square brackets on the left of `=`.
A lookup uses square brackets on the right side of `=`.

### Toolbox
```python
ages = {"Ada": 36, "Alan": 41}  # key: value pairs
age = ages["Alan"]              # look up the value of a key
```
Keys, values, and lookups.

### Terms
- **key-value pair**: one entry in a dictionary: a key and the value stored for it.
- **look up**: get the value stored for a key, as in `ages["Ada"]`.

## Tally the letters
id: tally-letters
type: write
require: for, in
forbid: get, Counter

To **tally** (count) things with a dictionary, loop over them.
The first time you see a key, it isn't in the dictionary yet, so add it with a count of 1.
After that, add 1 to its count:

```python
if name in totals:
    totals[name] += 1
else:
    totals[name] = 1
```

`key in totals` checks the keys of a dictionary, not its values.

The type hint for a dictionary names the type of its keys and then the type of its values, so `dict[str, int]` maps strings to integers.

### Task
Write a function named `count_letters` that takes a string and returns a dictionary that maps each character in the string to the number of times that character appears.

### Starter
```python
def count_letters(word: str) -> dict[str, int]:
```

### Solution
```python
def count_letters(word: str) -> dict[str, int]:
    counts = {}
    for ch in word:
        if ch in counts:
            counts[ch] += 1
        else:
            counts[ch] = 1
    return counts
```

### Check
```python
expect('count_letters("banana")', count_letters("banana"), {"b": 1, "a": 3, "n": 2})
expect('count_letters("aaa")', count_letters("aaa"), {"a": 3})
expect('count_letters("")', count_letters(""), {})
```

### Wrong
```python
def count_letters(word: str) -> dict[str, int]:
    counts = {}
    for ch in word:
        counts[ch] = 1
    return counts
```

### Hint
Start with an empty dictionary.
In the loop, use the if/else pattern from the lesson, with each character as the key.

### Toolbox
```python
counts = {}
for ch in word:
    if ch in counts:
        counts[ch] += 1
    else:
        counts[ch] = 1
```
Tally with a dictionary.

### Terms
- **tally**: count how many times each value appears.

## The first letter that isn't repeated
id: first-unique
type: arrange

Some questions can't be answered while you are still counting.
When a loop is at the first letter of a word, there is no way to know whether the same letter comes up again later.

One solution is to go through the data twice.
The first time, tally everything, and don't decide anything.
The second time, use the finished tally to make each decision.

### Task
Arrange the lines to finish the function `first_unique`, which takes a word and returns the first letter that appears only once in the word.
If every letter is repeated, return the empty string `""`.
The given `count_letters` function goes through the word the first time.

### Given
```python
def count_letters(word: str) -> dict[str, int]:
    counts = {}
    for ch in word:
        if ch in counts:
            counts[ch] += 1
        else:
            counts[ch] = 1
    return counts
```

### Starter
```python
def first_unique(word: str) -> str:
```

### Solution
```python
def first_unique(word: str) -> str:
    counts = count_letters(word)
    for ch in word:
        if counts[ch] == 1:
            return ch
    return ""
```

### Extra
```python
if ch in counts:
return counts[ch]
```

### Check
```python
expect('first_unique("level")', first_unique("level"), "v")
expect('first_unique("hello")', first_unique("hello"), "h")
expect('first_unique("noon")', first_unique("noon"), "")
expect('first_unique("")', first_unique(""), "")
```

### Wrong
```python
def first_unique(word: str) -> str:
    counts = count_letters(word)
    for ch in word:
        if ch in counts:
            return ch
    return ""
```

### Wrong
```python
def first_unique(word: str) -> str:
    counts = count_letters(word)
    for ch in word:
        if counts[ch] == 1:
            return counts[ch]
    return ""
```

### Wrong
```python
def first_unique(word: str) -> str:
    counts = count_letters(word)
    for ch in word:
        if counts[ch] == 1:
            return ch
        return ""
```

### Hint
What are the keys and the values of `counts` for the word `"level"`?
The function should return a letter, not a number.

### Toolbox
```python
counts = count_letters(word)  # first, count everything
for ch in word:               # then, use the counts
    if counts[ch] == 1:
        ...
```
Go through the data twice: count, and then decide.

## Missing keys
id: missing-keys
type: predict

Looking up a key that isn't in a dictionary raises a **`KeyError`**, which is why the [tally pattern](level:tally-letters) checks with `in` first.
Remember that `in` checks only the keys.
Like an empty list, an empty dictionary, `{}`, is falsy.

### Task
After this code runs, what is the value of each expression?
If it causes an error, enter the name of the error.

### Code
```python
ages = {"Ada": 36, "Alan": 41}
votes = {"yes": 2, "no": 1}
votes["yes"] = 1
votes["no"] += 1
```

### Items
```python
ages["Ada"]
"Ada" in ages
36 in ages
len(ages)
ages["Grace"]
votes["yes"]
votes["no"]
not votes
```

### Hint
`36` is a value, not a key.
`"Grace"` was never added.
`= 1` replaces a value, but `+= 1` adds to it.

### Toolbox
```python
if key in ages:
    print(ages[key])
```
Check for a key before looking it up.

### Terms
- **`KeyError`**: an error that means a dictionary has no such key.

## Use up the counts
id: use-up-counts
type: arrange

A tally can also be used up: subtract 1 from a count each time you use one.
Before subtracting, make sure there is one left.
A count of 0 means they're all used up, and a missing key means there never were any.

### Task
Arrange the lines to finish the function `can_spell`, which takes a word and a string of letter tiles, and returns `True` if the word can be spelled with the tiles (each tile used at most once), or `False` if it can't.
The given `count_letters` function tallies the tiles.

### Given
```python
def count_letters(word: str) -> dict[str, int]:
    counts = {}
    for ch in word:
        if ch in counts:
            counts[ch] += 1
        else:
            counts[ch] = 1
    return counts
```

### Starter
```python
def can_spell(word: str, tiles: str) -> bool:
```

### Solution
```python
def can_spell(word: str, tiles: str) -> bool:
    counts = count_letters(tiles)
    for ch in word:
        if ch not in counts or counts[ch] == 0:
            return False
        counts[ch] -= 1
    return True
```

### Extra
```python
if ch not in counts:
if counts[ch] == 0:
```

### Check
```python
expect('can_spell("cat", "tac")', can_spell("cat", "tac"), True)
expect('can_spell("book", "bok")', can_spell("book", "bok"), False)
expect('can_spell("dog", "cat")', can_spell("dog", "cat"), False)
expect('can_spell("aa", "aab")', can_spell("aa", "aab"), True)
expect('can_spell("", "abc")', can_spell("", "abc"), True)
```

### Wrong
```python
def can_spell(word: str, tiles: str) -> bool:
    counts = count_letters(tiles)
    for ch in word:
        if ch not in counts:
            return False
        counts[ch] -= 1
    return True
```

### Wrong
```python
def can_spell(word: str, tiles: str) -> bool:
    counts = count_letters(tiles)
    for ch in word:
        if counts[ch] == 0:
            return False
        counts[ch] -= 1
    return True
```

### Hint
Follow `can_spell("book", "bok")` through your code.
What is the count of `"o"` when the loop gets to the second `"o"`?

### Toolbox
```python
if ch not in counts or counts[ch] == 0:
    return False
counts[ch] -= 1
```
Use up a tally.
