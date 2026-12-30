---
title: Bike share
after: nested
difficulty: advanced
card: Combine a CSV file of rides with a JSON file of stations, and write a report.
---

Pine Hill has a bike share program.
People take a bike from any station, ride for a while, and leave the bike at any station.
The city would like to know how the program is going, but the data is in two different files.

The file `rides.csv` has one row for each ride last week: the day, the station where the ride started, the station where the ride ended, and the number of minutes.
These are the first few lines:

```text
day,start,end,minutes
Mon,LIB,GYM,11
Mon,GYM,LIB,12
```

The stations are only codes, such as `LIB`.
The names are in the file `stations.json`, which is nested data.
This is the first part of that file:

```text
{
  "city": "Pine Hill",
  "updated": "2027-04-12",
  "stations": [
    {
      "id": "LIB",
      "name": "Library",
      "docks": 12
    },
```

In this lab, you will write functions that load both files, put the data together, and make a report.
The file `bikes.py` already has the definition and docstring of each function, and the file `test_bikes.py` has some tests.
Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: Load the files

`load_stations(filename)` reads a JSON file like the one above, and returns a dictionary.
The keys are the ids of the stations, and the values are their names, in the same order as the file.
The rest of the data isn't needed.

```python
assert load_stations("stations.json")["LIB"] == "Library"
```

`load_rides(filename)` reads a CSV file, and returns a list of dictionaries, one for each ride.
The keys are the names of the columns, and the number of minutes is an integer.

```python
rides = load_rides("rides.csv")
assert rides[0] == {"day": "Mon", "start": "LIB", "end": "GYM", "minutes": 11}
```

## Part 2: Count the rides

`count_by(rides, key)` counts the rides that have each value of a key.
For example, if the key is `"day"`, the result is a dictionary with the number of rides on each day.
The key can also be `"start"` or `"end"`.

The tests for this part and the next ones use a short list of rides, so that you can work out the answers by hand:

```python
RIDES = [
    {"day": "Fri", "start": "LIB", "end": "GYM", "minutes": 10},
    {"day": "Sat", "start": "GYM", "end": "LIB", "minutes": 15},
    {"day": "Sat", "start": "LIB", "end": "LIB", "minutes": 30},
    {"day": "Sun", "start": "LIB", "end": "GYM", "minutes": 12},
    {"day": "Sun", "start": "LIB", "end": "GYM", "minutes": 11},
]

assert count_by(RIDES, "start") == {"LIB": 4, "GYM": 1}
```

## Part 3: The busiest day

`busiest_day(rides)` returns the day with the most rides.
If two or more days are tied, return the one that comes first in the list of rides.
There is always at least one ride.

```python
assert busiest_day(RIDES) == "Sat"
```

Saturday and Sunday both have 2 rides, and Saturday comes first.

## Part 4: Summarize the stations

`summarize(rides, stations)` takes a list of rides, and a dictionary of station names from `load_stations`.
The result is a list with one dictionary for each station, in the same order as `stations`.
Each dictionary has the name of the station, the number of rides that started there, and the total number of minutes of those rides.

```python
stations = {"LIB": "Library", "GYM": "Recreation Center", "PRK": "Hillside Park"}
assert summarize(RIDES, stations) == [
    {"name": "Library", "rides": 4, "minutes": 63},
    {"name": "Recreation Center", "rides": 1, "minutes": 15},
    {"name": "Hillside Park", "rides": 0, "minutes": 0},
]
```

None of the rides started at Hillside Park, but the station is still in the result.

## Part 5: Write the report

`make_report(rides_file, stations_file)` takes the names of the two files, and returns a string with the whole report.
For the files in this lab, the report has these lines:

```text
Busiest day: Sat
Library: 9 rides, 147 minutes
Recreation Center: 5 rides, 87 minutes
Farmers Market: 4 rides, 44 minutes
Hillside Park: 0 rides, 0 minutes
Bus Station: 5 rides, 41 minutes
```

Each line except for the last one ends with a newline character.
Always use the words "rides" and "minutes," even if the number is 1.
The function doesn't print anything, so use `print` in the shell to see the report.

## Write your own tests

The tests in `test_bikes.py` are only the basics.
Add some tests of your own to the end of that file.
Here are some cases that the tests don't check yet:

- What does `count_by` return if there are no rides?
- What if every day has the same number of rides?
  What if there is only one ride?
- What if the rides are not in order, so that the rides of one day are not all together?
- What if none of the rides started at any station in the dictionary?
- What does the report say for two small files that you write yourself?
