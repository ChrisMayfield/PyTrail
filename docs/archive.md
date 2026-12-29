# PyTrail: retired levels

PyTrail has a limit of 200 levels, so a new level may mean removing or merging an old one.
This file keeps the levels that were removed outright, in the same Markdown as `levels/*.md`, so that one can be restored by pasting it back into a chapter and removing `retired` after its id in `levels/released.txt`.
Levels that were merged into another level (such as `break-for` and `continue-skip`, which became `break-continue`) live on in that level and aren't kept here.

The levels to look at first the next time one has to go are in [TODO.md](../TODO.md#levels-that-could-be-cut).

## Retired levels

### `remove-vowels` (Strings and characters)

Retired to make room for `letter-codes` (`ord` and `chr`) in the same chapter.
Its lesson said it "puts together two earlier ideas", and it was `count-vowels` with `count += 1` changed to `result += ch`, first on the list of topics to cut.

````markdown
## Remove the vowels
id: remove-vowels
type: write
require: for

This level puts together two earlier ideas: [test each character](level:char-tests), and [build a new string](level:reverse-string) from the ones you keep.

### Task
Write a function named `remove_vowels` that takes a string and returns a new string with all the vowels (lowercase and uppercase) removed. Everything else, including spaces and punctuation, stays in order.

### Starter
```python
def remove_vowels(text: str) -> str:
```

### Solution
```python
def remove_vowels(text: str) -> str:
    result = ""
    for ch in text:
        if ch not in "aeiouAEIOU":
            result += ch
    return result
```

### Check
```python
expect('remove_vowels("banana")', remove_vowels("banana"), "bnn")
expect('remove_vowels("Python")', remove_vowels("Python"), "Pythn")
expect('remove_vowels("I love it!")', remove_vowels("I love it!"), " lv t!")
expect('remove_vowels("")', remove_vowels(""), "")
```

### Wrong
```python
def remove_vowels(text: str) -> str:
    result = ""
    for ch in text:
        if ch not in "aeiou":
            result += ch
    return result
```

### Hint
Build a new string, adding only the characters that aren't vowels, in either case.

### Toolbox
```python
result = ""
for ch in text:
    if ch not in "aeiouAEIOU":
        result += ch
```
Filter the characters of a string.
````

### `while-indexes` (While loops)

Retired because a while loop that steps through a list by index does the job of a for loop, the anti-pattern that `for-or-while` teaches students to avoid ("Recognize when a `for` loop is a better choice than a `while` loop," in the [objectives](objectives.md)).
It was added for the gaps found in the homework and quizzes ([plan02.md](../plans/plan02.md)), after a Fall 2024 practice quiz used that pattern.

````markdown
## A while loop over indexes
id: while-indexes
type: fill

A while loop can step through a list by index, as `for i in range(len(nums))` does.
It needs the three parts of every while loop: initialize the index before the loop, test it in the condition, and update it at the end of the body.
Forget the update, and the loop never ends.

### Task
Fill in the blanks so that `doubled` is a new list of every positive number in `nums`, doubled, in order.

### Given
```python
nums = [3, -1, 0, 5]
```

### Code
```python
doubled = []
i = ___
while ___:
    if nums[i] > 0:
        doubled.append(nums[i] * 2)
    ___
```

### Solution
```python
doubled = []
i = 0
while i < len(nums):
    if nums[i] > 0:
        doubled.append(nums[i] * 2)
    i += 1
```

### Check
```python
expect("doubled", doubled, [6, 10])
expect("nums", nums, [3, -1, 0, 5])
```

### Check
```python
nums = []
...
expect("doubled when nums is []", doubled, [])
```

### Check
```python
nums = [-2, 7]
...
expect("doubled when nums is [-2, 7]", doubled, [14])
```

### Hint
Where does the first index start? Which indexes are valid? How does `i` get to the next index?

### Toolbox
```python
i = 0
while i < len(nums):
    ...
    i += 1
```
Loop over indexes with while.
````

### `copy-list` (Changing lists)

Retired to make room for splitting `range-enumerate` into `range-basics` and `enumerate-pairs`.
Its main idea, that a function's parameter refers to the caller's list, is also in `list-aliasing` (Slicing), and its task, which copies a list with a loop and then changes one element, didn't match its lesson well.

````markdown
## Copy before you change
id: copy-list
type: write
require: for, append
forbid: copy(, list(, [:]

When a function's parameter refers to a list, it's the caller's list, not a copy.
So a function that changes the list in place, as `nums[i] = ...` does, changes the caller's list too.

When a function must leave its argument alone, it first makes a **copy**: a new list with the same elements.
Then it changes the copy and returns it.

### Task
Without using `list()`, `copy()`, or slicing, write a function named `clear_spot` that takes a list and an index, and returns a new list that is the same except that the element at that index is `0`. The list it was given must not change.

### Solution
```python
def clear_spot(nums, i):
    result = []
    for n in nums:
        result.append(n)
    result[i] = 0
    return result
```

### Check
```python
nums = [4, 7, 9]
expect("clear_spot([4, 7, 9], 1)", clear_spot(nums, 1), [4, 0, 9])
expect("the list after clear_spot(nums, 1)", nums, [4, 7, 9])
expect("clear_spot([5], 0)", clear_spot([5], 0), [0])
```

### Hint
Build a new list with the same elements, using a loop and `append`. Then change the new list, and return it.

### Toolbox
```python
copy = []
for x in items:
    copy.append(x)
```
Copy a list before changing it.

### Terms
- **copy**: a new list with the same elements, so that changing one doesn't change the other.
````

### `review-keep-odds` (Review)

Retired to make room for splitting `boolean-expressions` into comparison and logical operators.
It was the third level that filters the odd numbers from a list, after `filter-odds` (with a loop) and `comprehension-filter` (with a comprehension), and it only wrapped the loop in a function.

````markdown
## Keep the odd numbers
id: review-keep-odds
type: write

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
Write a function named `keep_odds` that takes a list of integers and returns a new list of just the odd ones, in order. The original list must not change.

### Solution
```python
def keep_odds(nums: list[int]) -> list[int]:
    odds = []
    for n in nums:
        if n % 2 == 1:
            odds.append(n)
    return odds
```

### Check
```python
nums = [3, 8, 5, -7, 0]
expect("keep_odds([3, 8, 5, -7, 0])", keep_odds(nums), [3, 5, -7])
expect("the original list after keep_odds", nums, [3, 8, 5, -7, 0])
expect("keep_odds([2, 4])", keep_odds([2, 4]), [])
expect("keep_odds([])", keep_odds([]), [])
```

### Hint
This is a filter: a new list, a loop, and a test. A comprehension works too.

### Toolbox
```python
[n for n in nums if n % 2 == 1]
```
Filter a list.
````

## Final review (Chapter 20)

Version 1.13 retired the whole chapter, because the [labs](labs.md) replace it.
They also ask students to choose the right tools without hints, but for longer programs.
The chapter's id was `review`, and this was its introduction: "Mixed problems with no hints about which tool to use, like the coding part of an exam."
Its other level, `review-keep-odds`, was retired earlier (see above).

### `review-parts` (Final review)

Students already click parameters and arguments in `function-parts`, and method calls in `function-vs-method`.
No level asks them to click a docstring or a keyword, but `docstring-fill` and `elif-letter-grade` teach those terms.

````markdown
## Parts of a module
id: review-parts
type: click

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
Look at this module.

### Code
```python
{{"""Compute shipping costs."""|1}}


{{def|5}} {{ship_cost|0}}({{weight|2}}: float) -> float:
    {{"""Return the cost to ship a package."""|1}}
    {{if|5}} {{weight|0}} <= {{1|0}}:
        {{return|5}} 5.0
    {{return|5}} 5.0 + {{weight|0}} * 0.5


{{cost|0}} = {{ship_cost|0}}({{3|3}})
{{label|0}} = {{"total".upper()|4}}
{{print|0}}({{label|3}}, {{cost|3}})
```

### Step
Click every *docstring*.

### Step
Click the *parameter*.

### Step
Click every *argument*.

### Step
Click the *method call*.

### Step
Click every *keyword*.

### Hint
A parameter is in a definition, and an argument is in a call (including a call to `print`). A method call has a dot before its name. [Keywords](https://docs.python.org/3/reference/lexical_analysis.html#keywords) are the words that Python reserves, such as `if`.

### Toolbox
```python
def area(width: int) -> int:  # def is a keyword; width is a parameter
    """Docstring."""
    return width * 2          # return is a keyword
```
Name the parts of a module.
````

### `review-values` (Final review)

Its items are like the ones in `list-indexes`, `missing-keys`, `list-functions`, and `set-basics`.
The last two each got a new item when this level was retired: repeating a list, and the error from using an index with a set.

````markdown
## Values and errors
id: review-values
type: predict

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
What does each expression evaluate to? If it causes an error, enter the name of the error.

### Code
```python
ratings = [4, 5, 3]
teams = {"red": 3, "blue": 5}
seen = {"Ada", "Bo"}
```

### Items
```python
ratings[-1] * 2
teams["green"]
[0] * 3
5 in teams
ratings[len(ratings)]
"Ada" in seen
teams["blue"] + 1
seen[0]
```

### Hint
Find each value's type first. Indexes go up to `len - 1`, `in` checks a dictionary's keys, and a set has no indexes.

### Toolbox
```python
ratings[len(ratings) - 1]  # the last index
"blue" in teams            # checks the keys
```
Know what each type allows.
````

### `review-capitalize` (Final review)

This problem is now Part 1 of the Sign-up sheet lab.

````markdown
## Capitalize each word
id: review-capitalize
type: write
forbid: title, capitalize

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
Without using the `title` or `capitalize` methods, write a function named `capitalize_words` that takes a string of words separated by spaces and returns a string of the same words, separated by single spaces, with the first letter of each word in uppercase and the rest unchanged.

### Starter
```python
def capitalize_words(text: str) -> str:
```

### Solution
```python
def capitalize_words(text: str) -> str:
    words = []
    for word in text.split():
        words.append(word[0].upper() + word[1:])
    return " ".join(words)
```

### Check
```python
expect('capitalize_words("hello world")', capitalize_words("hello world"), "Hello World")
expect('capitalize_words("go  JMU dukes")', capitalize_words("go  JMU dukes"), "Go JMU Dukes")
expect('capitalize_words("a")', capitalize_words("a"), "A")
expect('capitalize_words("")', capitalize_words(""), "")
```

### Wrong
```python
def capitalize_words(text: str) -> str:
    words = []
    for word in text.split(" "):
        words.append(word[0].upper() + word[1:])
    return " ".join(words)
```

### Hint
Split into words, and build each new word from its first letter in uppercase plus the rest of the word. Then join the words with spaces.

### Toolbox
```python
word[0].upper() + word[1:]
```
Split, change, and join.
````

### `review-unique` (Final review)

Part 3 of the Sign-up sheet lab uses the same idea, to keep only the first line for each email address.
`first-repeat` and `input-until-repeat` also keep a set of the values seen so far, so this level was already on the list of topics to cut.

````markdown
## Unique, in order
id: review-unique
type: write

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
Write a function named `unique` that takes a list of strings and returns a new list with the duplicates removed, keeping the first copy of each string in its original position.

### Starter
```python
def unique(items: list[str]) -> list[str]:
```

### Solution
```python
def unique(items: list[str]) -> list[str]:
    seen = set()
    result = []
    for item in items:
        if item not in seen:
            seen.add(item)
            result.append(item)
    return result
```

### Check
```python
expect('unique(["b", "a", "b", "c", "a"])', unique(["b", "a", "b", "c", "a"]), ["b", "a", "c"])
expect('unique(["x", "x", "x"])', unique(["x", "x", "x"]), ["x"])
expect("unique([])", unique([]), [])
```

### Wrong
```python
def unique(items: list[str]) -> list[str]:
    seen = set()
    result = []
    for item in items:
        if item not in seen:
            result.append(item)
    return result
```

### Hint
`set(items)` loses the order. Keep a set of what you've already seen, and a list of the results.

### Toolbox
```python
if item not in seen:
    seen.add(item)
    result.append(item)
```
Remove duplicates but keep the order.
````

### `review-days-to-goal` (Final review)

This problem is now Part 2 of the Step counter lab.

````markdown
## Days to the goal
id: review-days-to-goal
type: write

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
Write a function named `days_to_goal` that takes a list of daily step counts and a goal, and returns how many days it takes for the running total to reach at least the goal. If the total never reaches the goal, return `-1`.

### Starter
```python
def days_to_goal(steps: list[int], goal: int) -> int:
```

### Solution
```python
def days_to_goal(steps: list[int], goal: int) -> int:
    total = 0
    for day in range(len(steps)):
        total += steps[day]
        if total >= goal:
            return day + 1
    return -1
```

### Check
```python
expect("days_to_goal([3000, 5000, 4000], 8000)", days_to_goal([3000, 5000, 4000], 8000), 2)
expect("days_to_goal([3000, 5000, 4000], 3000)", days_to_goal([3000, 5000, 4000], 3000), 1)
expect("days_to_goal([3000, 5000, 4000], 20000)", days_to_goal([3000, 5000, 4000], 20000), -1)
expect("days_to_goal([], 1)", days_to_goal([], 1), -1)
```

### Wrong
```python
def days_to_goal(steps: list[int], goal: int) -> int:
    total = 0
    for day in range(len(steps)):
        total += steps[day]
        if total >= goal:
            return day
    return -1
```

### Hint
Keep a running total. Return as soon as the total reaches the goal; after the loop, return `-1`.

### Toolbox
```python
total = 0
for day in range(len(steps)):
    total += steps[day]
    if total >= goal:
        return day + 1
return -1
```
Accumulate, and stop at the goal.
````

### `review-word-counts` (Final review)

It combined two levels: `tally-get`, which counts the words in a list, and `count-long-words`, which loops over the words in a file.

````markdown
## Count the words in a file
id: review-word-counts
type: write

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
Write a function named `word_counts` that takes the name of a text file and returns a dictionary that maps each word in the file, in lowercase, to the number of times it appears. Words are separated by spaces and newlines.

### Files
`poem.txt`:
```text
The rain in Spain
falls mainly on the plain
```

### Starter
```python
def word_counts(path: str) -> dict[str, int]:
```

### Solution
```python
def word_counts(path: str) -> dict[str, int]:
    counts = {}
    with open(path) as file:
        for line in file:
            for word in line.lower().split():
                counts[word] = counts.get(word, 0) + 1
    return counts
```

### Check
```python
expect('word_counts("poem.txt")', word_counts("poem.txt"), {"the": 2, "rain": 1, "in": 1, "spain": 1, "falls": 1, "mainly": 1, "on": 1, "plain": 1})
```

### Wrong
```python
def word_counts(path: str) -> dict[str, int]:
    counts = {}
    with open(path) as file:
        for line in file:
            for word in line.split():
                counts[word] = counts.get(word, 0) + 1
    return counts
```

### Hint
Read the file line by line, split each lowercased line into words, and tally the words.

### Toolbox
```python
for word in line.lower().split():
    counts[word] = counts.get(word, 0) + 1
```
Tally the words in a file.
````

### `review-busiest-day` (Final review)

This problem is now Part 3 of the Bike share lab, where students count the rides for each day first.

````markdown
## The busiest day
id: review-busiest-day
type: write

These last levels have no lesson. Each is a short exam-style problem, and choosing the right tools from your toolbox is part of the problem.

### Task
Write a function named `busiest_day` that takes a list of records like `{"day": "Mon", "visits": 12}` (at least one) and returns the `"day"` with the most visits. If there is a tie, return the earliest one in the list.

### Starter
```python
def busiest_day(records: list[dict]) -> str:
```

### Solution
```python
def busiest_day(records: list[dict]) -> str:
    best = records[0]
    for record in records:
        if record["visits"] > best["visits"]:
            best = record
    return best["day"]
```

### Check
```python
week = [{"day": "Mon", "visits": 12}, {"day": "Tue", "visits": 30}, {"day": "Wed", "visits": 30}]
expect("busiest_day(week)", busiest_day(week), "Tue")
expect('busiest_day([{"day": "Sun", "visits": 0}])', busiest_day([{"day": "Sun", "visits": 0}]), "Sun")
```

### Wrong
```python
def busiest_day(records: list[dict]) -> str:
    best = records[0]
    for record in records:
        if record["visits"] >= best["visits"]:
            best = record
    return best["day"]
```

### Hint
Keep the best record so far, starting with the first one, and compare the `"visits"` of each record with the best record.

### Toolbox
```python
best = records[0]
for record in records:
    if record["visits"] > best["visits"]:
        best = record
```
Find the best record.
````
