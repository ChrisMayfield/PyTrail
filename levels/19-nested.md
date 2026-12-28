---
id: nested
title: Nested data
---

Real data is containers inside containers: lists of dictionaries, dictionaries of lists, and so on.

## Lists of lists
id: list-of-lists
type: predict

A list can hold other lists, which is a natural way to store a grid or a table.
Containers inside containers are called **nested data**.
Index a list of lists one step at a time, from the left: `grid[r]` is row `r` (a list), and `grid[r][c]` is the element at column `c` of that row.

### Task
After this code runs, what is the value of each expression?

### Code
```python
grid = [[1, 2, 3],
        [4, 5, 6]]
```

### Items
```python
grid[1]
grid[1][2]
grid[0][-1]
len(grid)
len(grid[0])
grid[1][0] + grid[0][1]
```

### Hint
`grid` has 2 rows, and each row has 3 elements. The first index picks the row.

### Toolbox
```python
grid[row][col]
```
Index into a list of lists.

### Terms
- **nested data**: containers inside containers, such as a list of lists or a list of dictionaries.

## Loops inside loops
id: nested-loops
type: predict

In a [*nested loop*](level:count-long-words), such as one that reads a file word by word, the **inner loop** runs all the way through, from start to finish, for each iteration of the **outer loop**.
So if the outer loop runs 4 times and the inner loop runs 5 times, the inner body runs 4 × 5 = 20 times.
A `break` in the inner loop leaves only the inner loop, and the outer loop goes on.

### Task
What does this program print?

### Code
```python
for i in range(3):
    for j in range(2):
        print(i, j)
print("done")
```

### Hint
`i` stays at `0` while `j` goes through `0` and `1`; then `i` becomes `1`, and `j` starts over.

### Toolbox
```python
for row in range(rows):
    for col in range(cols):
        ...
```
Nested loops: the inner loop runs fully each time.

### Terms
- **inner loop**: in nested loops, the loop inside, which runs all the way through on each iteration of the outer loop.
- **outer loop**: in nested loops, the loop whose body holds the other one.

## Every pair once
id: every-pair
type: arrange

To compare each element with every other one, use nested loops over the indexes.
Starting the inner loop at `i + 1` visits each pair only once, and never pairs an element with itself.
For example, this code prints `Ada Bo`, `Ada Cy`, and `Bo Cy`:

```python
names = ["Ada", "Bo", "Cy"]
for i in range(len(names)):
    for j in range(i + 1, len(names)):
        print(names[i], names[j])
```

### Task
Arrange the lines to finish the function `has_pair`, which takes a list of integers and a target, and returns `True` if elements at two different indexes add up to the target, and `False` otherwise.

### Starter
```python
def has_pair(nums: list[int], target: int) -> bool:
```

### Solution
```python
def has_pair(nums: list[int], target: int) -> bool:
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return True
    return False
```

### Extra
```python
for j in range(len(nums)):
```

### Check
```python
expect("has_pair([2, 7, 5], 12)", has_pair([2, 7, 5], 12), True)
expect("has_pair([2, 7, 5], 10)", has_pair([2, 7, 5], 10), False)
expect("has_pair([3, 1, 3], 6)", has_pair([3, 1, 3], 6), True)
expect("has_pair([], 0)", has_pair([], 0), False)
```

### Wrong
```python
def has_pair(nums: list[int], target: int) -> bool:
    for i in range(len(nums)):
        for j in range(len(nums)):
            if nums[i] + nums[j] == target:
                return True
    return False
```

### Wrong
```python
def has_pair(nums: list[int], target: int) -> bool:
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return True
        return False
```

### Hint
Follow `has_pair([2, 7, 5], 10)` through your code. Does it ever add an element to itself? When do you know that no pair works?

### Toolbox
```python
for i in range(len(items)):
    for j in range(i + 1, len(items)):
        ...  # items[i] and items[j]
```
Visit every pair once.

## Row totals
id: row-totals
type: arrange

To compute something for each row of a table, put one loop inside another: the outer loop goes through the rows, and the inner loop goes through the values in one row.
Anything that should start over for each row, like a running total, is initialized inside the outer loop.

### Task
Arrange the lines to finish the function `row_totals`, which takes a list of lists of integers and returns a list of the total of each row, in order.

### Starter
```python
def row_totals(grid: list[list[int]]) -> list[int]:
```

### Solution
```python
def row_totals(grid: list[list[int]]) -> list[int]:
    totals = []
    for row in grid:
        total = 0
        for value in row:
            total += value
        totals.append(total)
    return totals
```

### Check
```python
expect("row_totals([[1, 2, 3], [4, 5, 6]])", row_totals([[1, 2, 3], [4, 5, 6]]), [6, 15])
expect("row_totals([[7]])", row_totals([[7]]), [7])
expect("row_totals([[], [1, -1]])", row_totals([[], [1, -1]]), [0, 0])
expect("row_totals([])", row_totals([]), [])
```

### Wrong
```python
def row_totals(grid: list[list[int]]) -> list[int]:
    totals = []
    total = 0
    for row in grid:
        for value in row:
            total += value
        totals.append(total)
    return totals
```

### Hint
Which lines should run once, which should run once for each row, and which should run once for each value?

### Toolbox
```python
for row in grid:
    total = 0
    for value in row:
        total += value
    totals.append(total)
```
Compute a result for each row.

## Lists of dictionaries
id: list-of-dicts
type: predict

A list of dictionaries is the most common shape for data: each dictionary is one **record**, and every record has the same keys.
To reach a value inside a list of dictionaries, follow the **path** one step at a time: an index for the list, then a key for the dictionary, and so on.

### Task
After this code runs, what is the value of each expression?

### Code
```python
people = [
    {"name": "Ada", "born": 1815, "langs": ["Python", "C"]},
    {"name": "Grace", "born": 1906, "langs": ["COBOL"]},
]
```

### Items
```python
people[1]["name"]
people[0]["born"]
people[0]["langs"][1]
len(people[1]["langs"])
people[-1]["langs"][0]
len(people)
```

### Hint
`people[0]` is Ada's whole dictionary. Then `["langs"]` is her list of languages.

### Toolbox
```python
people[i]["name"]
people[i]["langs"][0]
```
Follow the path into nested data.

### Terms
- **record**: one entry of related data, often a dictionary with the same keys as the others.
- **path**: the sequence of keys and indexes that leads to a value inside nested data.

## Choose the path
id: nested-paths
type: choose

Exam questions often describe the shape of the data and ask for an expression that reaches part of it.
Say each step out loud: "the state's list, then the second record, then its `"name"`."

```python
cities = {
    "VA": [{"name": "Harrisonburg", "temps": [40, 55, 61]}],
    "MD": [{"name": "Baltimore", "temps": [44, 58]},
           {"name": "Frederick", "temps": [39, 52]}],
}
```

### Task
`cities` is the dictionary above: it maps a state to a list of city records. Choose the expression for each description.

### Question
The list of Maryland's cities.
- [x] `cities["MD"]`
- [ ] `cities[1]`
- [ ] `cities["MD"][0]`

### Question
The name of the first city in Virginia.
- [ ] `cities["VA"]["name"]`
- [x] `cities["VA"][0]["name"]`
- [ ] `cities["name"]["VA"]`

### Question
Frederick's last temperature.
- [ ] `cities["MD"]["Frederick"][-1]`
- [ ] `cities["MD"][1][-1]`
- [x] `cities["MD"][1]["temps"][-1]`

### Question
The number of cities in Maryland.
- [x] `len(cities["MD"])`
- [ ] `len(cities)`
- [ ] `len(cities["MD"][0])`

### Hint
At each step, ask what kind of thing you have. A dictionary needs a key; a list needs an index.

### Toolbox
```python
cities["MD"][1]["temps"][-1]
```
Build a path one step at a time.

## Filter and collect
id: filter-records
type: write
require: for

The most common job with a list of records: go through them, keep the ones that pass a test ([*filter*](level:filter-odds)), and *collect* one field from each of those into a new list, such as just the titles of the books.

### Task
Write a function named `old_titles` that takes a list of book records (dictionaries with the keys `"title"`, `"author"`, and `"year"`) and a year, and returns a list of the titles of the books published before that year, in order. For example:

```python
books = [
    {"title": "Emma", "author": "Austen", "year": 1815},
    {"title": "Dune", "author": "Herbert", "year": 1965},
]
```

`old_titles(books, 1900)` returns `["Emma"]`.

### Starter
```python
def old_titles(books: list[dict], year: int) -> list[str]:
```

### Solution
```python
def old_titles(books: list[dict], year: int) -> list[str]:
    titles = []
    for book in books:
        if book["year"] < year:
            titles.append(book["title"])
    return titles
```

### Check
```python
books = [
    {"title": "Emma", "author": "Austen", "year": 1815},
    {"title": "Dune", "author": "Herbert", "year": 1965},
    {"title": "Dracula", "author": "Stoker", "year": 1897},
]
expect("old_titles(books, 1900)", old_titles(books, 1900), ["Emma", "Dracula"])
expect("old_titles(books, 1800)", old_titles(books, 1800), [])
expect("old_titles([], 2000)", old_titles([], 2000), [])
```

### Hint
Loop over the books. Compare each book's year with the parameter, and append its title.

### Toolbox
```python
for book in books:
    if book["year"] < year:
        titles.append(book["title"])
```
Filter records and collect a field.

## Load JSON
id: json-load
type: fill

**JSON** is a text format for nested data, which Python's [`json` module](https://docs.python.org/3/library/json.html) reads.
JSON looks almost like Python: objects in curly braces become dictionaries, arrays in square brackets become lists, and `true`, `false`, and `null` become `True`, `False`, and `None`.
`json.load(file)` reads a whole JSON file into Python data, and `json.loads(text)` does the same for a string.
After loading, the data is ordinary nested data.

Many programs get their JSON from a **web API**: a web address that a program reads instead of a person.
Rather than a web page, a web API answers with data, such as a weather service that sends a city's forecast.

### Task
Fill in the blanks so that the program loads `movies.json`, assigns the title of the first movie in its `"results"` list to `first`, and assigns the number of movies to `count`.

### Files
`movies.json`:
```text
{"page": 1, "results": [
  {"title": "Arrival", "year": 2016},
  {"title": "Hidden Figures", "year": 2016},
  {"title": "Apollo 13", "year": 1995}
]}
```

### Code
```python
import json

with open("movies.json") as file:
    data = json.___(file)
first = data[___][___][___]
count = len(data[___])
```

### Solution
```python
import json

with open("movies.json") as file:
    data = json.load(file)
first = data["results"][0]["title"]
count = len(data["results"])
```

### Check
```python
expect("first", first, "Arrival")
expect("count", count, 3)
```

### Hint
`load` reads a file, and `loads` reads a string. Then follow the data from the outside in: a key, an index, and a key.

### Toolbox
```python
import json

with open("data.json") as file:
    data = json.load(file)
```
Load nested data from a JSON file.

### Terms
- **JSON**: a text format for nested data that maps to Python dictionaries, lists, strings, numbers, Booleans, and `None`.
- **web API**: a web address that answers a program with data, often JSON, instead of a web page.

## Read a CSV file
id: csv-records
type: write
require: open

A **CSV** file ("comma-separated values") holds a table in a text format: the first line, the **header**, names the columns, and each line after it is one row.
Reading it into a list of dictionaries, one per row, gives you records you can work with.

Splitting each line at its commas works until a field has a comma in it, which CSV puts in quotes: `Ada,"London, UK",95`.
Python's [`csv` module](https://docs.python.org/3/library/csv.html) handles that for you: `csv.reader(file)` gives each row as a list of fields, without the quotes.
And `next(rows)` takes the first row off the front, so the loop gets only the data:

```python
import csv

with open("cities.csv") as file:
    rows = csv.reader(file)
    next(rows)  # skip the header
    for row in rows:
        print(row[0], "is in", row[1])
```

### Task
Write a function named `read_scores` that takes the name of a CSV file with the columns `name` and `score`, and returns a list of records like `{"name": "Ada", "score": 95}`, with the score as an `int`. Skip the header. Use the `csv` module (or split the lines yourself).

### Files
`scores.csv`:
```text
name,score
Ada,95
Alan,88
Grace,100
```

### Starter
```python
import csv


def read_scores(path: str) -> list[dict]:
```

### Solution
```python
import csv


def read_scores(path: str) -> list[dict]:
    records = []
    with open(path) as file:
        rows = csv.reader(file)
        next(rows)
        for row in rows:
            records.append({"name": row[0], "score": int(row[1])})
    return records
```

### Check
```python
expect('read_scores("scores.csv")', read_scores("scores.csv"), [{"name": "Ada", "score": 95}, {"name": "Alan", "score": 88}, {"name": "Grace", "score": 100}])
```

### Hint
Make a `csv.reader` for the file, and skip the header with `next` before the loop. For each row, append a dictionary, converting the score with `int`.

### Toolbox
```python
rows = csv.reader(file)
next(rows)  # skip the header
for row in rows:
    records.append({"name": row[0], "score": int(row[1])})
```
Read a CSV file into records.

### Terms
- **CSV**: a text format for a table, with commas between the fields of each row.
- **header**: the first line of a CSV file, which names the columns.

## Warm cities
id: warm-cities
type: write
require: for

This level combines everything in this chapter: data nested two deep, a filter, and collecting one field from each record that passes.

### Task
Write a function named `warm_cities` that takes a dictionary that maps each state to a list of city records, and a state. It returns a list of the names of the cities in that state whose average temperature is above 50, or an empty list if the state isn't in the dictionary. For example:

```python
cities = {
    "VA": [{"name": "Harrisonburg", "temps": [40, 55, 61]}],
    "MD": [{"name": "Baltimore", "temps": [44, 58]},
           {"name": "Frederick", "temps": [39, 52]}],
}
```

`warm_cities(cities, "MD")` returns `["Baltimore"]`.

### Starter
```python
def warm_cities(cities: dict[str, list[dict]], state: str) -> list[str]:
```

### Solution
```python
def warm_cities(cities: dict[str, list[dict]], state: str) -> list[str]:
    names = []
    for city in cities.get(state, []):
        temps = city["temps"]
        if sum(temps) / len(temps) > 50:
            names.append(city["name"])
    return names
```

### Check
```python
cities = {
    "VA": [{"name": "Harrisonburg", "temps": [40, 55, 61]}],
    "MD": [{"name": "Baltimore", "temps": [44, 58]},
           {"name": "Frederick", "temps": [39, 52]}],
}
expect('warm_cities(cities, "VA")', warm_cities(cities, "VA"), ["Harrisonburg"])
expect('warm_cities(cities, "MD")', warm_cities(cities, "MD"), ["Baltimore"])
expect('warm_cities(cities, "WV")', warm_cities(cities, "WV"), [])
```

### Wrong
```python
def warm_cities(cities: dict[str, list[dict]], state: str) -> list[str]:
    names = []
    for city in cities[state]:
        temps = city["temps"]
        if sum(temps) / len(temps) > 50:
            names.append(city["name"])
    return names
```

### Hint
Get the state's list with `cities.get(state, [])`. For each city, average its `"temps"` with `sum` and `len`.

### Toolbox
```python
for city in cities.get(state, []):
    temps = city["temps"]
    if sum(temps) / len(temps) > 50:
        names.append(city["name"])
```
Filter nested data, and collect a field.
