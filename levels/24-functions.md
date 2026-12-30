---
id: function-objects
title: Functions as objects
---

A function is an object, so you can store it in a variable or pass it to another function.

## A function or a call?
id: function-or-call
type: click
difficulty: intermediate

Parentheses after a function's name *call* the function.
Without the parentheses, the name refers to the function itself, which is an object like any other.
So you can assign a function to a variable, put functions in a list, or pass a function as an argument:

```python
def greet(name: str) -> str:
    return "Hi, " + name

hello = greet        # another name for the function
print(hello("Ada"))  # Hi, Ada
```

A function that takes another function as an argument is called a **higher-order function**.
The type hint for a parameter that is a function is `Callable`.

### Task
In this program, `restyle` is a higher-order function.

### Code
```python
from collections.abc import Callable

def shout(text: str) -> str:
    return {{text.upper()|0}} + "!"

def whisper(text: str) -> str:
    return {{text.lower()|0}} + "..."

def restyle(style: Callable, text: str) -> str:
    return {{style(text)|2}}

yell = {{shout|1}}
print({{yell("Hi")|3}})
print({{whisper("Bye")|0}})
print(restyle({{whisper|1}}, "Go"))
print(restyle({{shout|1}}, "Stop"))
```

### Step
Click every place where the program uses a function *without* calling the function.

### Step
Click the call that runs `whisper` one time, and runs `shout` another time.

### Step
Click the call that runs `shout` by using another name for that function, outside of any function.

### Hint
Look for the name of a function with no parentheses right after the name.
The parameter `style` refers to whichever function was passed as the argument.

### Toolbox
```python
yell = shout          # the function itself
print(shout("Hi"))    # a call
restyle(shout, "Hi")  # pass a function to another function
```
Use a function as an object.

### Terms
- **higher-order function**: a function that takes another function as an argument, or returns a function.

## Sort by a key
id: sort-by-key
type: write
require: sorted, key

By default, `sorted` compares the elements themselves, so strings are in alphabetical order.
To sort by something else, pass a **key function**, which takes one element and returns the value to compare:

```python
words = ["banana", "fig", "apple"]
print(sorted(words, key=len))  # ['fig', 'apple', 'banana']
```

Python calls `len` for each word, and sorts by the results.
The new list still has the words, not their lengths.
Notice that `len` has no parentheses, because `sorted` is what calls the function.

You can also write your own key function.
The list method `sort`, and the functions `min` and `max`, have a `key` parameter too.

### Task
Finish the function `last_name`, which takes a person's full name and returns the last word of the name.
Then assign to `ordered` a new list of the `names`, sorted by last name.

### Given
```python
names = ["Ada Lovelace", "Mary Allen Wilkes", "Grace Hopper", "Alan Turing"]
```

### Starter
```python
def last_name(name: str) -> str:
```

### Solution
```python
def last_name(name: str) -> str:
    return name.split()[-1]

ordered = sorted(names, key=last_name)
```

### Check
```python
expect('last_name("Ada Lovelace")', last_name("Ada Lovelace"), "Lovelace")
expect('last_name("Mary Allen Wilkes")', last_name("Mary Allen Wilkes"), "Wilkes")
expect("ordered", ordered, ["Grace Hopper", "Ada Lovelace", "Alan Turing", "Mary Allen Wilkes"])
expect("names", names, ["Ada Lovelace", "Mary Allen Wilkes", "Grace Hopper", "Alan Turing"])
```

### Wrong
```python
def last_name(name: str) -> str:
    return name.split()[1]

ordered = sorted(names, key=last_name)
```

### Wrong
```python
def last_name(name: str) -> str:
    return name.split()[-1]

ordered = sorted(names, key=len)
```

### Hint
Which string method makes a list of the words in a string?
Some people have a middle name, so count from the end of that list.

### Toolbox
```python
def last_name(name: str) -> str:
    return name.split()[-1]

sorted(names, key=last_name)
```
Sort by the value that a function returns.

### Terms
- **key function**: a function that takes one element and returns the value to compare, for sorting or for finding the smallest or largest.

## Functions without a name
id: lambda-key
type: fill

A key function is often so short that writing a `def` statement seems like too much.
A **lambda expression** makes a small function without a name, right where you need the function:

```python
sorted(words, key=lambda word: word[-1])
```

This code sorts the words by their last letter, as if you had written this function and used `key=last_letter`:

```python
def last_letter(word: str) -> str:
    return word[-1]
```

The parameters go before the colon, without parentheses or type hints.
After the colon is one expression, whose value is returned without a `return` statement.

A key function works together with the other keyword argument of `sorted`, which [sorts from largest to smallest](level:list-functions).

### Task
Each player is a tuple of a name and a score.
A long call can be split over several lines, as in this code.
Fill in the blanks so that `ranking` is a list of the players from the highest score to the lowest, and `shortest` is the player with the shortest name.

### Given
```python
players = [("Ann", 47), ("Bo", 25), ("Cyrus", 31)]
```

### Code
```python
ranking = sorted(
    players,
    key=___ player: player[___],
    ___=True,
)
shortest = min(
    players,
    key=lambda ___: len(player[0]),
)
```

### Solution
```python
ranking = sorted(
    players,
    key=lambda player: player[1],
    reverse=True,
)
shortest = min(
    players,
    key=lambda player: len(player[0]),
)
```

### Check
```python
expect("ranking", ranking, [("Ann", 47), ("Cyrus", 31), ("Bo", 25)])
expect("shortest", shortest, ("Bo", 25))
```

### Wrong
```python
ranking = sorted(
    players,
    key=lambda player: player[0],
    reverse=True,
)
shortest = min(
    players,
    key=lambda player: len(player[0]),
)
```

### Hint
What is the index of the score in each tuple?
For `shortest`, the expression after the colon shows what the parameter must be called.

### Toolbox
```python
sorted(players, key=lambda player: player[1], reverse=True)
max(counts, key=lambda word: counts[word])  # the most common word
```
Write a short key function where you use it.

### Terms
- **lambda expression**: an expression that makes a small function without a name, such as `lambda n: n + 1`.

## Map and filter
id: map-filter
type: predict

Python has two higher-order functions for working with every element of a list:

- **`map()`** calls a function on each element, and gives you the results.
- **`filter()`** calls a function on each element, and gives you only the elements for which the function returned `True`.

Like `range`, neither one gives you a list, so use `list()` to see all the values at once:

```python
def is_short(word: str) -> bool:
    return len(word) < 5

words = ["apple", "fig", "pear"]
print(list(map(len, words)))          # [5, 3, 4]
print(list(filter(is_short, words)))  # ['fig', 'pear']
```

A [comprehension](level:comprehension-map) can do the same work, and many Python programmers find comprehensions easier to read.
But `map` and `filter` are common in other programming languages too.

### Task
After this code runs, what is the value of each expression?

### Code
```python
def half(n: int) -> int:
    return n // 2


def is_big(n: int) -> bool:
    return n > 5


nums = [4, 10, 7]
both = list(map(half, filter(is_big, nums)))
total = sum(map(lambda n: n + 1, nums))
```

### Items
```python
list(map(half, nums))
list(filter(is_big, nums))
list(map(is_big, nums))
both
total
```

### Hint
`map` always gives you as many values as there are elements.
`filter` may give you fewer, but never changes them.
When one call is inside another, start with the inner one.

### Toolbox
```python
list(map(half, nums))       # the result of each call
list(filter(is_big, nums))  # only the elements that pass
```
Call a function on every element.

### Terms
- **`map()`**: a function that calls another function on each element, and gives you the results.
- **`filter()`**: a function that calls another function on each element, and gives you the elements for which that function returned `True`.

## Which kind of function?
id: lambda-or-def
type: choose

You now have several ways to give a function to another function, or to do without one:

- A function that already exists, such as `len`, is the simplest choice.
- A lambda expression is good for one short expression that you need in only one place.
- A `def` statement gives the function a name, and has room for several statements, a docstring, and tests.

When the goal is a new list, a comprehension is usually easier to read than `map` or `filter` with a lambda expression.

If you find yourself assigning a lambda expression to a variable, use `def` instead.
Python's [style guide](https://peps.python.org/pep-0008/#programming-recommendations) recommends this too, partly because error messages then show the function's name.

### Task
Choose the best way to do each job.

### Question
Sort a list of movies, which are dictionaries, by their `"year"`.
- [ ] A comprehension
- [x] `sorted`, with a lambda expression as the key
- [ ] `sorted`, with `key="year"`

### Question
Sort phone numbers by area code, when some have parentheses, some have dashes, and some start with a `1`.
- [x] `sorted`, with a function written with `def` as the key
- [ ] `sorted`, with a lambda expression as the key
- [ ] `sorted`, with no key

### Question
Find the longest word in a list named `words`.
- [ ] `max(words, key=lambda word: len(word))`
- [ ] `max(words, key=len(words))`
- [x] `max(words, key=len)`

### Question
Make a list of the prices in `prices` that are under $10.
- [ ] `list(filter(lambda price: price < 10, prices))`
- [x] `[price for price in prices if price < 10]`
- [ ] `sorted(prices, key=lambda price: price < 10)`

### Hint
Ask three questions: does a function for the job already exist, does the job fit in one short expression, and is the goal a new list?

### Toolbox
- **existing function**: `key=len`
- **lambda expression**: one short expression, used once
- **`def` statement**: several steps, or used in several places
- **comprehension**: build a new list

Choose how to write a small function.

## The top scores
id: top-scores
type: arrange

To find the best few of something, such as the five most common words, sort everything from best to worst, and then take the first few.

A dictionary can't be sorted by its values directly.
But `items()` gives you its [keys and values](level:loop-pairs) as tuples, which you can put in a list and sort with a key function.

Two reminders about lists:

- The `sort` method changes the list [in place](level:in-place-or-new), and returns `None`.
- A slice such as `nums[:5]` is fine even if the list has fewer than five elements.

### Task
Arrange the lines to finish the function `top_names`, which takes a dictionary that maps names to scores, and a count.
The function returns a list of the names with the highest scores, from highest to lowest, with at most `count` names.

### Starter
```python
def top_names(scores: dict[str, int], count: int) -> list[str]:
```

### Solution
```python
def top_names(scores: dict[str, int], count: int) -> list[str]:
    pairs = list(scores.items())
    pairs.sort(key=lambda pair: pair[1], reverse=True)
    names = []
    for name, score in pairs[:count]:
        names.append(name)
    return names
```

### Extra
```python
pairs = pairs.sort(key=lambda pair: pair[1], reverse=True)
for name, score in pairs:
```

### Check
```python
scores = {"Ann": 70, "Bo": 95, "Cy": 82, "Di": 60}
expect('top_names({"Ann": 70, "Bo": 95, "Cy": 82, "Di": 60}, 2)', top_names(scores, 2), ["Bo", "Cy"])
expect('top_names({"Ann": 70, "Bo": 95, "Cy": 82, "Di": 60}, 3)', top_names(scores, 3), ["Bo", "Cy", "Ann"])
expect('top_names({"Ann": 70}, 5)', top_names({"Ann": 70}, 5), ["Ann"])
```

### Wrong
```python
def top_names(scores: dict[str, int], count: int) -> list[str]:
    pairs = list(scores.items())
    pairs = pairs.sort(key=lambda pair: pair[1], reverse=True)
    names = []
    for name, score in pairs[:count]:
        names.append(name)
    return names
```

### Wrong
```python
def top_names(scores: dict[str, int], count: int) -> list[str]:
    pairs = list(scores.items())
    pairs.sort(key=lambda pair: pair[1], reverse=True)
    names = []
    for name, score in pairs:
        names.append(name)
    return names
```

### Wrong
```python
def top_names(scores: dict[str, int], count: int) -> list[str]:
    pairs = list(scores.items())
    names = []
    for name, score in pairs[:count]:
        names.append(name)
    pairs.sort(key=lambda pair: pair[1], reverse=True)
    return names
```

### Hint
The names can't be chosen until the pairs are in order.
Which line limits how many names are in the result?

### Toolbox
```python
pairs = list(scores.items())
pairs.sort(key=lambda pair: pair[1], reverse=True)
for name, score in pairs[:3]:
    print(name, score)
```
Find the keys with the largest values.
