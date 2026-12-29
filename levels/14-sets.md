---
id: sets
title: Sets and membership
---

A set holds values without duplicates, and answers "have I seen this?" quickly.

## Sets of values
id: set-basics
type: predict

A **set** is a collection with no **duplicates** and no order, written in curly braces: `{3, 1, 2}`.
`set(...)` makes a set from a list or a string, dropping the repeats, and `len` tells how many different values there are.
Test **membership**, whether a value is in the set, with `in`, and add a value with `add`.
Since a set has no order, its values don't have indexes.

Careful: `{}` does not make an empty set.
An empty set is written `set()`.

### Task
After this code runs, what is the value of each expression?
If an expression causes an error, enter the name of the error.

### Code
```python
letters = set("banana")
nums = [3, 1, 3, 2, 1]
```

### Items
```python
len(letters)
"a" in letters
"z" in letters
len(nums)
len(set(nums))
{4, 2, 4}
type({})
letters[0]
```

### Hint
"banana" has only three different letters.
A set keeps one copy of each value, and its values may be written in any order.
Sets don't have indexes, so `letters[0]` causes the error for an operation that doesn't work on a type.

### Toolbox
```python
letters = set("banana")  # {"b", "a", "n"}
seen = set()             # empty set (not {})
seen.add("x")
```
Make a set, and add to it.

### Terms
- **set**: a collection of values with no duplicates and no order.
- **duplicate**: a value that appears more than once.
- **membership**: being an element of a collection, which `in` tests.

## List or set?
id: list-or-set
type: choose

Lists and sets both hold many values, but they suit different jobs:

- A **list** keeps its elements in order, allows duplicates, and lets you use indexes.
- A **set** has no order and no duplicates, and testing membership with `in` is fast, even for a huge set.

So choose a list when order or repeats matter, and a set when you only care whether something is there.

### Task
Which collection fits each job best?

### Question
The usernames that have already been taken, to check whether a new one is free.
- [ ] list
- [x] set

### Question
Every roll of a die in a game, to show the history of the game.
- [x] list
- [ ] set

### Question
The scores on a quiz, in the order the students turned it in.
- [x] list
- [ ] set

### Question
The different words in a book, to count how many different words it uses.
- [ ] list
- [x] set

### Hint
Ask: do order and repeats matter?
If not, and you mostly ask "is it there?", use a set.

### Toolbox
- **list**: order, duplicates, indexes
- **set**: no duplicates, fast `in`

Choose between a list and a set.

## Count the distinct words
id: count-distinct
type: write
require: set

Turning a list into a set is the quickest way to remove its duplicates: `set(items)` keeps one copy of each value.
The set forgets the list's order, so use it when you only care about *which* values there are, not where they were.
The number of elements in the set is the number of different values.

### Task
Assign to `unique` a set of the words in `words`, and assign to `count` the number of different words.

### Given
```python
words = ["to", "be", "or", "not", "to", "be"]
```

### Solution
```python
unique = set(words)
count = len(unique)
```

### Check
```python
expect("unique", unique, {"to", "be", "or", "not"})
expect("count", count, 4)
```

### Check
```python
words = []
...
expect("count when words is empty", count, 0)
```

### Wrong
```python
unique = set(words)
count = len(words)
```

### Hint
`set(words)` makes the set, and `len` counts it.

### Toolbox
```python
count = len(set(words))
```
Count the different values.

## Combine two sets
id: set-operators
type: predict

Three operators compare two sets, and make a new set from their values:

- `a | b` is the **union**: the values that are in `a`, in `b`, or in both.
- `a & b` is the **intersection**: the values that are in both `a` and `b`.
- `a - b` is the **difference**: the values in `a` that aren't in `b`.

For example, if `class1` and `class2` are sets of students, then `class1 & class2` has the students who are in both classes.
The original sets don't change.
Python has [more operators for sets](https://docs.python.org/3/library/stdtypes.html#set-types-set-frozenset), but these are the most common.

### Task
After this code runs, what is the value of each expression?

### Code
```python
a = {1, 2, 3}
b = {3, 4}
```

### Items
```python
a | b
a & b
a - b
b - a
len(a | b)
a & {7, 8}
```

### Hint
A set has no duplicates, so a value that is in both sets appears only once in the union.
If the new set has no values, remember how Python writes an empty set.

### Toolbox
```python
a | b  # union: in either one
a & b  # intersection: in both
a - b  # difference: in a, but not in b
```
Combine two sets.

### Terms
- **union**: a set of the values that are in either of two sets, or in both.
- **intersection**: a set of only the values that are in both of two sets.
- **difference**: a set of the values that are in one set but not in another.

## First repeated word
id: first-repeat
type: arrange

To find repeats, keep a set of the values you've **already seen**.
Each time through the loop, the set tells you whether the current value came up earlier.

A `return` inside a loop ends the function right away, so you can stop as soon as you find the answer.

### Task
Arrange the lines to finish the function `first_repeat`, which takes a list of words and returns the first word that appears for a second time.
If no word repeats, return the empty string `""`.

### Starter
```python
def first_repeat(words: list[str]) -> str:
```

### Solution
```python
def first_repeat(words: list[str]) -> str:
    seen = set()
    for word in words:
        if word in seen:
            return word
        seen.add(word)
    return ""
```

### Extra
```python
seen = {}
if word not in seen:
```

### Check
```python
expect('first_repeat(["a", "b", "c", "b", "a"])', first_repeat(["a", "b", "c", "b", "a"]), "b")
expect('first_repeat(["x", "x"])', first_repeat(["x", "x"]), "x")
expect('first_repeat(["a", "b", "c"])', first_repeat(["a", "b", "c"]), "")
expect("first_repeat([])", first_repeat([]), "")
```

### Wrong
```python
def first_repeat(words: list[str]) -> str:
    seen = set()
    for word in words:
        seen.add(word)
        if word in seen:
            return word
    return ""
```

### Wrong
```python
def first_repeat(words: list[str]) -> str:
    seen = {}
    for word in words:
        if word in seen:
            return word
        seen.add(word)
    return ""
```

### Wrong
```python
def first_repeat(words: list[str]) -> str:
    seen = set()
    for word in words:
        if word not in seen:
            return word
        seen.add(word)
    return ""
```

### Hint
Follow `first_repeat(["a", "b"])` through your code.
What is in the set when the loop checks the first word?

### Toolbox
```python
seen = set()
for word in words:
    if word in seen:
        return word
    seen.add(word)
```
Keep track of what you've already seen.

### Terms
- **already seen**: the pattern of keeping a set of the values a loop has passed, to spot repeats.

## What changes the set?
id: set-changes
type: click
difficulty: intermediate

Like lists, sets are mutable.
These methods change a set in place:

- `add(x)` adds a value.
  If the value is already in the set, nothing happens.
- `remove(x)` removes a value.
  If the value isn't in the set, the result is a [`KeyError`](level:missing-keys), as with a dictionary.
- `discard(x)` also removes a value, but does nothing if the value isn't there.

[Operators such as `|`](level:set-operators) are different: they make a new set, and leave the original alone.
And as with lists, assigning a set to another variable doesn't copy the set.

### Task
Look at this program.
One of its lines causes an error.

### Code
```python
colors = {"red", "blue"}
{{colors.add("green")|1}}
{{colors.add("red")|2}}
{{colors.discard("blue")|1}}
{{colors.discard("pink")|2}}
{{more = colors | {"gold"}|0}}
{{shades = colors|0}}
{{shades.add("tan")|1}}
{{print("red" in colors)|0}}
{{colors.remove("blue")|3}}
```

### Step
Click every line that *changes* the set that `colors` refers to.

### Step
Click every line that calls a method of a set, but has *no effect*.

### Step
Click the line that causes a `KeyError`.

### Hint
Write down the values in the set after each line.
How many sets does this program make, and which variables refer to each one?

### Toolbox
```python
seen.add(x)      # no effect if x is there
seen.remove(x)   # KeyError if x isn't there
seen.discard(x)  # no effect if x isn't there
```
Change a set in place.

## Stop at a repeat
id: input-until-repeat
type: write
require: while, input, add

A set and a loop work well together when you repeat until something happens twice: test each new value for membership in the set, and add it if it's new.
Since the test comes right after reading the value, `while True` with a `break` keeps the reading in one place.

### Task
Read words with `input()` until the user types a word they have already typed.
Keep the words in a set named `seen`, and when the loop ends, store the repeated word in a variable named `repeat`.

### Input
```text
red
blue
green
blue
```

### Solution
```python
seen = set()
while True:
    word = input()
    if word in seen:
        break
    seen.add(word)
repeat = word
```

### Check
```python
expect("seen", seen, {"red", "blue", "green"})
expect("repeat", repeat, "blue")
```

### Check
```python
# input: hi
# input: hi
...
expect("seen when the user types hi twice", seen, {"hi"})
expect("repeat when the user types hi twice", repeat, "hi")
```

### Wrong
```python
seen = set()
while True:
    word = input()
    seen.add(word)
    if word in seen:
        break
repeat = word
```

### Hint
Read a word at the top of the loop.
If it's already in the set, leave the loop; if not, add it.

### Toolbox
```python
while True:
    word = input()
    if word in seen:
        break
    seen.add(word)
```
Repeat until a value comes up again.

## Compare containers
id: compare-containers
type: predict

A test often compares a result with an expected list, set, or dictionary.
`==` compares two containers by their elements, and what counts depends on what each type keeps track of:

- A list or a tuple keeps its elements in order, repeats and all.
- A set keeps no order and no repeats.
- A dictionary keeps key-value pairs.

Two different kinds of containers, such as a set and a list, are never equal, even with the same elements.

### Task
What does each expression evaluate to?

### Items
```python
[1, 2] == [2, 1]
{1, 2} == {2, 1}
[1, 2, 2] == [1, 2]
{1, 2, 2} == {1, 2}
{"a": 1, "b": 2} == {"b": 2, "a": 1}
(1, 2) == [1, 2]
sorted([3, 1, 2]) == [1, 2, 3]
```

### Hint
For each pair, ask what the type keeps track of: the order, the repeats, or the pairs.

### Toolbox
```python
[1, 2] == [2, 1]  # False: a list keeps its order
{1, 2} == {2, 1}  # True: a set has no order
```
Compare containers with `==`.
