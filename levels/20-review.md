---
id: review
title: Final review
week: 12
---

Mixed problems with no hints about which tool to use, like the coding part of an exam.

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
def area(width: int) -> int:    # def is a keyword; width is a parameter
    """Docstring."""
    return width * 2            # return is a keyword
```
Name the parts of a module.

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
ratings[len(ratings) - 1]    # the last index
"blue" in teams              # checks the keys
```
Know what each type allows.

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
