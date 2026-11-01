---
id: tally
title: Counting with dictionaries
week: 8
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
print(prices["tea"])   # 2
prices["tea"] = 3      # change a value
prices["pie"] = 5      # add a new key
```

Assigning to a key that isn't in the dictionary yet adds the key.

### Task
Assign Alan's age to a variable named `alan`, by looking it up in `ages`. Then change Ada's age to `37`, and add `"Grace"` with the age `85`.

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
A lookup puts the key in square brackets after the dictionary's name. Assigning to a key changes it if it's there, and adds it if it isn't.

### Toolbox
```python
value = ages["Ada"]    # look up
ages["Ada"] = 37       # change or add
```
Look up, change, and add values.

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
Click every **key** that is added to the dictionary.

### Step
Click every **value** that is added to the dictionary.

### Step
Click the expression that **looks up** a value.

### Hint
Keys go inside the square brackets on the left of `=`. A lookup uses square brackets on the right side of `=`.

### Toolbox
```python
ages["Ada"] = 36     # key "Ada", value 36
age = ages["Ada"]    # look up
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

### Task
Write a function named `count_letters` that takes a string and returns a dictionary that maps each character in the string to the number of times that character appears.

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

### Hint
Start with an empty dictionary. In the loop, use the if/else pattern from the lesson, with each character as the key.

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

## Missing keys
id: missing-keys
type: predict

Looking up a key that isn't in a dictionary raises a `KeyError`, which is why the tally pattern checks with `in` first.
Remember that `in` checks only the keys.

### Task
After this code runs, what is the value of each expression? If it causes an error, type the name of the error.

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
```

### Hint
`36` is a value, not a key. `"Grace"` was never added. `= 1` replaces a value, but `+= 1` adds to it.

### Toolbox
```python
if key in ages:
    print(ages[key])
```
Check for a key before looking it up.

### Terms
- **KeyError**: the error raised when you look up a key that isn't in a dictionary.
