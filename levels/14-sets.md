---
id: sets
title: Sets and membership
week: 9
---

A set holds values without duplicates, and answers "have I seen this?" quickly.

## Sets of values
id: set-basics
type: predict

A **set** is a collection with no **duplicates** and no order.
`set(...)` makes a set from a list or a string, dropping the repeats, and `len` tells how many different values there are.
Test *membership* with `in`, and add a value with `add`.

Careful: `{}` does not make an empty set. An empty set is written `set()`.

### Task
After this code runs, what is the value of each expression?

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
type({})
```

### Hint
"banana" has only three different letters. A set keeps one copy of each value.

### Toolbox
```python
letters = set("banana")   # {'b', 'a', 'n'}
seen = set()              # empty set (not {})
seen.add("x")
```
Make a set, and add to it.

### Terms
- **set**: a collection of values with no duplicates and no order.
- **duplicate**: a value that appears more than once.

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
Ask: do order and repeats matter? If not, and you mostly ask "is it there?", use a set.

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

### Hint
`set(words)` makes the set, and `len` counts it.

### Toolbox
```python
count = len(set(words))
```
Count the different values.

## First repeated word
id: first-repeat
type: write
require: for, set, add

To find repeats, keep a set of the values you've **already seen**.
For each new value, check whether it is in the set before adding it.

A `return` inside a loop ends the function right away, so you can stop as soon as you find the answer.

### Task
Write a function named `first_repeat` that takes a list of words and returns the first word that appears for a second time. If no word repeats, return the empty string `""`.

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

### Check
```python
expect('first_repeat(["a", "b", "c", "b", "a"])', first_repeat(["a", "b", "c", "b", "a"]), "b")
expect('first_repeat(["x", "x"])', first_repeat(["x", "x"]), "x")
expect('first_repeat(["a", "b", "c"])', first_repeat(["a", "b", "c"]), "")
expect("first_repeat([])", first_repeat([]), "")
```

### Hint
Keep a set of the words you've seen so far. A word that's already in the set is the first repeat.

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

A set and a while loop work well together when you repeat until something happens twice.
The condition tests membership, and the body adds to the set.

### Task
Read words with `input()` until the user types a word they have already typed. Keep the words in a set named `seen`, and when the loop ends, store the repeated word in a variable named `repeat`.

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
word = input()
while word not in seen:
    seen.add(word)
    word = input()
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

### Hint
Read the first word before the loop. The loop continues while the word is new, so remember it and read the next one.

### Toolbox
```python
while word not in seen:
    seen.add(word)
    word = input()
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
assert set(result) == {"a", "b"}    # when the order doesn't matter
```
Compare containers in tests.
