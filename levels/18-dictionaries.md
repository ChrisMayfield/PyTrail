---
id: dicts
title: Dictionaries in depth
---

Dictionary methods and loops turn a pile of data into a summary.

## Set or dictionary?
id: set-or-dict
type: choose

A set and a dictionary both answer "is it there?" quickly.
The difference is what you get back:

- A **set** only tests for presence: is `"Ada"` a member of the chess club?
- A **dictionary** looks up associated data: what is Ada's phone number?

If all you need is yes or no, use a set.
If each key has something that goes with it, use a dictionary.

### Task
Which collection fits each job best?

### Question
Count how many times each word appears in a book.
- [ ] set
- [x] dictionary

### Question
Remove the duplicates from a list of email addresses.
- [x] set
- [ ] dictionary

### Question
Store each student's score on the quiz.
- [ ] set
- [x] dictionary

### Question
Keep track of which students attended class today.
- [x] set
- [ ] dictionary

### Hint
Ask: is there a value that goes with each key?

### Toolbox
- **set**: is it there?
- **dictionary**: what goes with it?

Choose between a set and a dictionary.

## Loop over a dictionary
id: loop-dict
type: predict

A for loop over a dictionary gives you its *keys*.
To get the values or the pairs, loop over one of its **views**.
A view is an object that looks into the dictionary, rather than a copy of what's in it, so it always shows the current contents of the dictionary:

- `d.keys()`: the keys (the same as looping over `d` itself)
- `d.values()`: the values
- `d.items()`: the key-value pairs, called **items**, as tuples you can unpack into two loop variables

A dictionary remembers the order in which its keys were added.

### Task
What does this program print?

### Code
```python
stock = {"apple": 3, "fig": 5}
for fruit in stock:
    print(fruit)
for count in stock.values():
    print(count)
for fruit, count in stock.items():
    print(fruit, count)
```

### Hint
The first loop gives keys, the second gives values, and the third gives both.

### Toolbox
```python
for key, value in d.items():
    ...
```
Loop over a dictionary's keys, values, or items.

### Terms
- **view**: an object that looks into a dictionary's keys, values, or pairs (without copying them), as returned by `keys()`, `values()`, or `items()`.
- **item**: a key-value pair from a dictionary, as a tuple.

## Loop over pairs
id: loop-pairs
type: predict

A list of tuples is a common way to store pairs, such as the row and column of each point on a grid.
A for loop can unpack each tuple into two variables, as with `d.items()`.

`in` compares whole tuples, so it checks for one pair, in order.
`sorted` sorts tuples by their first elements (and by their second when the first are equal), so sorting `d.items()` sorts the pairs by key.

### Task
What does this program print?

### Code
```python
points = [(0, 1), (2, 3), (2, 0)]
for row, col in points:
    print(row + col)
print((2, 3) in points)
print((3, 2) in points)

ages = {"Cy": 20, "Ada": 36, "Bo": 9}
for name, age in sorted(ages.items()):
    print(name, age)
```

### Hint
Each tuple is unpacked into `row` and `col`.
`(3, 2)` is a different pair from `(2, 3)`.
The sorted pairs come out in order of their names.

### Toolbox
```python
for row, col in points:
    ...
for key, value in sorted(d.items()):
    ...
```
Unpack pairs in a loop.

## Dictionary methods
id: dict-methods
type: predict

Some useful [dictionary methods](https://docs.python.org/3/builtins/stdtypes.html#dict):

| Method | Does |
| --- | --- |
| `d.get(key)` | the value for `key`, or `None` if it is missing (no `KeyError`) |
| `d.get(key, default)` | the value for `key`, or `default` if it is missing |
| `d.pop(key)` | removes `key` and returns its value |
| `d.keys()`, `d.values()`, `d.items()` | views of the keys, values, and pairs |

Functions like `sum`, `max`, `len`, and `sorted` work on those views, too.
On the dictionary itself, they work on its keys, since looping over a dictionary gives its keys.
So `sorted(d)` returns a *list* of the keys in order, not a sorted dictionary.

### Task
What does each expression evaluate to?
The expressions are evaluated in order, so `pop` changes `prices` for the expressions after it.

### Code
```python
prices = {"tea": 3, "cake": 5, "pie": 4}
```

### Items
```python
prices.get("cake")
prices.get("soup")
prices.get("soup", 0)
sum(prices.values())
sorted(prices)
prices.pop("tea")
prices
```

### Hint
`get` returns `None` for a missing key, unless you give it a default.
`sorted` on a dictionary sorts its keys.

### Toolbox
```python
d.get(key, 0)  # no KeyError
total = sum(d.values())
d.pop(key)
```
Dictionary methods.

## Tally with get
id: tally-get
type: write
require: get, for
forbid: Counter

When you [tallied the letters](level:tally-letters) of a word, each new key needed an if statement:

```python
if color in tally:
    tally[color] += 1
else:
    tally[color] = 1
```

`get` with a default shortens that pattern to a single line.
If the color isn't a key yet, `tally.get(color, 0)` is 0, so the count starts at 1:

```python
tally[color] = tally.get(color, 0) + 1
```

### Task
Write a function named `count_words` that takes a list of words and returns a dictionary that maps each word to the number of times it appears.
Use `get`.

### Starter
```python
def count_words(words: list[str]) -> dict[str, int]:
```

### Solution
```python
def count_words(words: list[str]) -> dict[str, int]:
    counts = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    return counts
```

### Check
```python
expect('count_words(["to", "be", "or", "not", "to", "be"])', count_words(["to", "be", "or", "not", "to", "be"]), {"to": 2, "be": 2, "or": 1, "not": 1})
expect('count_words(["hi"])', count_words(["hi"]), {"hi": 1})
expect("count_words([])", count_words([]), {})
```

### Hint
Start with an empty dictionary.
`get` with a default of 0 gives the count so far, even for a new word.

### Toolbox
```python
counts[word] = counts.get(word, 0) + 1
```
Tally in one line.

## Totals by group
id: totals-by-group
type: write
require: get

To **group** data is to collect the pieces that share a key, such as all the purchases in the same category.
A tally counts the pieces with each key, adding 1 each time a key appears.
To total amounts by group instead, add each amount to its group's total: the key is the group, and the value is the total so far.

### Task
Write a function named `totals_by_category` that takes a list of purchases, each a tuple of a category and an amount, such as `("food", 12)`, and returns a dictionary that maps each category to the total amount spent on it.
Use `get`.

### Starter
```python
def totals_by_category(purchases: list[tuple[str, int]]) -> dict[str, int]:
```

### Solution
```python
def totals_by_category(purchases: list[tuple[str, int]]) -> dict[str, int]:
    totals = {}
    for category, amount in purchases:
        totals[category] = totals.get(category, 0) + amount
    return totals
```

### Check
```python
purchases = [("food", 12), ("books", 30), ("food", 8)]
expect("totals_by_category(purchases)", totals_by_category(purchases), {"food": 20, "books": 30})
expect("totals_by_category([])", totals_by_category([]), {})
expect('totals_by_category([("gas", 40)])', totals_by_category([("gas", 40)]), {"gas": 40})
```

### Hint
Unpack each purchase into its category and amount.
`get` with a default of 0 gives the total so far, even for a new category.

### Toolbox
```python
totals[key] = totals.get(key, 0) + amount
```
Add up amounts by group.

### Terms
- **group**: collect the pieces of data that share a key, such as all the purchases in the same category.

## The most common
id: most-common
type: predict

To find the key with the largest value, loop over the items and keep the best so far, as you did to [find the largest](level:find-largest) element of a list.
Keep two variables: the best key so far, and its value.

When two keys tie, the comparison decides which one wins.
With `>`, a later key must be strictly larger to replace the best, so the earlier key stays; with `>=`, the later key wins.

### Task
This code finds the most common key in `counts`.
Fill in the trace table; its last row shows which key wins when two keys tie.

### Code
```python
counts = {"tea": 3, "pie": 7, "jam": 7}
best = ""
best_count = -1
for key, count in counts.items():
    if count > best_count:
        best = key
        best_count = count
print(best)
```

### Table
```text
key, best, best_count
```

### Hint
Each step looks at one key.
`best` changes only when that key's count is *strictly greater* than `best_count`.

### Toolbox
```python
for key, count in counts.items():
    if count > best_count:
        best, best_count = key, count
```
Find the key with the largest value.

## Group into lists
id: group-lists
type: arrange

A dictionary's values can be lists.
To *group* data into lists, make each shared key a key of the dictionary, and append each piece of data to the list for its key.
Make the empty list the first time you see the key:

```python
if team not in rosters:
    rosters[team] = []
rosters[team].append(player)
```

### Task
Arrange the lines to finish the function `group_by_letter`, which takes a list of words and returns a dictionary that maps each first letter to the list of words that start with it, in their original order.

### Starter
```python
def group_by_letter(words: list[str]) -> dict[str, list[str]]:
```

### Solution
```python
def group_by_letter(words: list[str]) -> dict[str, list[str]]:
    groups = {}
    for word in words:
        letter = word[0]
        if letter not in groups:
            groups[letter] = []
        groups[letter].append(word)
    return groups
```

### Extra
```python
groups[letter] = [word]
letter = words[0]
```

### Check
```python
expect('group_by_letter(["ant", "bee", "ape", "cat", "bat"])', group_by_letter(["ant", "bee", "ape", "cat", "bat"]), {"a": ["ant", "ape"], "b": ["bee", "bat"], "c": ["cat"]})
expect('group_by_letter(["one"])', group_by_letter(["one"]), {"o": ["one"]})
expect("group_by_letter([])", group_by_letter([]), {})
```

### Wrong
```python
def group_by_letter(words: list[str]) -> dict[str, list[str]]:
    groups = {}
    for word in words:
        letter = word[0]
        if letter not in groups:
            groups[letter] = [word]
        groups[letter].append(word)
    return groups
```

### Wrong
```python
def group_by_letter(words: list[str]) -> dict[str, list[str]]:
    groups = {}
    for word in words:
        letter = words[0]
        if letter not in groups:
            groups[letter] = []
        groups[letter].append(word)
    return groups
```

### Hint
Follow `group_by_letter(["one"])` through your code.
How many times is `"one"` added to a list?

### Toolbox
```python
if key not in groups:
    groups[key] = []
groups[key].append(item)
```
Group data into lists by a key.

## Dictionaries that start themselves
id: counter-defaultdict
type: fill

Tallies and groups are so common that Python's [`collections` module](https://docs.python.org/3/library/collections.html) has two special dictionaries for them.

A **`Counter`** tallies the elements of a list or a string by itself:

```python
from collections import Counter

print(Counter("banana"))
# Counter({'a': 3, 'n': 2, 'b': 1})
```

Its `most_common(n)` method returns a list of the `n` largest counts, as tuples of a key and its count.

A **`defaultdict`** adds a missing key when you use the key, instead of raising a `KeyError`.
You choose the first value by naming a function that makes one, without calling it.
For example, `int()` returns `0`, which is a good way to start a total:

```python
from collections import defaultdict

totals = defaultdict(int)
for category, amount in purchases:
    totals[category] += amount  # starts at 0
```

### Task
Fill in the blanks so that `counts` is a tally of the words, `top` is a list of the most common word and its count, and `groups` maps each first letter to the list of words that start with it.

### Given
```python
words = ["fig", "apple", "fig", "avocado", "fig"]
```

### Code
```python
from collections import Counter, defaultdict

counts = ___(words)
top = counts.___(1)

groups = defaultdict(___)
for word in words:
    groups[word[0]].___(word)
```

### Solution
```python
from collections import Counter, defaultdict

counts = Counter(words)
top = counts.most_common(1)

groups = defaultdict(list)
for word in words:
    groups[word[0]].append(word)
```

### Check
```python
expect("the tally", dict(counts), {"fig": 3, "apple": 1, "avocado": 1})
expect("top", top, [("fig", 3)])
expect("the groups", dict(groups), {"f": ["fig", "fig", "fig"], "a": ["apple", "avocado"]})
```

### Hint
Each value in `groups` starts out empty, and gets one more word at a time.
What type of value is that?

### Toolbox
```python
from collections import Counter, defaultdict

counts = Counter(words)
groups = defaultdict(list)
groups[key].append(item)
```
Tally with Counter, and group with defaultdict.

### Terms
- **`Counter`**: a dictionary from the `collections` module that tallies the elements it's given.
- **`defaultdict`**: a dictionary from the `collections` module that gives each missing key a starting value.
