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
