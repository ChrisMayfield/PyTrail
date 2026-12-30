---
title: Folder sizes
after: recursion
difficulty: expert
card: Search folders inside of folders, and find out which files use the most space.
---

Your computer says that its disk is almost full.
Which files are using all of the space?
You could open every folder and look, but some folders have folders inside them, and those have more folders inside.

In this lab, you will write functions that look through a folder, no matter how deep the files are.
A folder is a dictionary, and the keys are the names of what's inside.
If the value is an integer, the name is a file, and the integer is its size in kilobytes.
If the value is another dictionary, the name is a folder.

The examples and the tests use these two folders:

```python
TRIP = {
    "beach.jpg": 70,
    "Map.png": 40,
}
FOLDER = {
    "notes.txt": 5,
    "photos": {"cat.jpg": 40, "trip": TRIP},
    "empty": {},
    "song.mp3": 90,
}
```

The file `sizes.py` already has the definition and docstring of each function, and the file `test_sizes.py` has some tests.
Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

None of your functions should change a folder.
"At any depth" means in the folder itself, in a folder inside, in a folder inside that one, and so on.

## Part 1: Add up the sizes

`total_size(folder)` returns the total size of all the files in the folder, at any depth.
The size of an empty folder is 0.

```python
assert total_size(FOLDER) == 245
```

The files in `TRIP` add up to 110, and 5 + 40 + 110 + 90 is 245.

## Part 2: List the files

A **path** tells you where a file is.
A path has the names of the folders to open, from the outside in, and then the name of the file, with a slash after each folder.
For example, `photos/trip/beach.jpg` is in the folder `trip`, which is in the folder `photos`.

`list_files(folder)` returns a list with a tuple for each file, at any depth.
Each tuple has the path of the file and its size.

```python
assert list_files(FOLDER) == [
    ("notes.txt", 5),
    ("photos/cat.jpg", 40),
    ("photos/trip/beach.jpg", 70),
    ("photos/trip/Map.png", 40),
    ("song.mp3", 90),
]
```

The files are in the same order as the dictionary, and the files of an inner folder come where that folder is.
Folders are not in the list, so there is nothing for the empty one.
A path starts with a name that is in the folder you were given, so `list_files(TRIP)` starts with `("beach.jpg", 70)`.

## Part 3: Search for a file

`find_files(folder, text)` returns a list of the paths of the files, at any depth, whose names contain the text.
The paths are in the same order as in `list_files`.
Uppercase and lowercase letters don't matter.

```python
assert find_files(FOLDER, "map") == ["photos/trip/Map.png"]
```

Look only at the name of the file, not at the rest of the path.
So `find_files(FOLDER, "trip")` returns an empty list, because `trip` is a folder.

Does this function need to call itself, or can another function do that work?

## Part 4: Find the largest files

`largest_files(folder, count)` returns a list of the largest files, at any depth, from largest to smallest.
The parameter `count` is how many files to return.
Each file is a tuple, just like in `list_files`.

```python
largest = largest_files(FOLDER, 2)
assert largest == [("song.mp3", 90), ("photos/trip/beach.jpg", 70)]
```

If two files have the same size, the one that comes first in `list_files` also comes first here.
If there are fewer files than `count`, return all of them.

## Part 5: Make an outline

`make_outline(folder)` returns a list of strings, with one line for each file and folder, at any depth.
Each line has a name, a space, and the size in parentheses.
The name of a folder has a slash after it, and its size is the total size of everything inside.
The contents of a folder come right after the folder's own line, with two more spaces at the start of each line.

For `FOLDER`, the list has these lines:

```text
notes.txt (5)
photos/ (150)
  cat.jpg (40)
  trip/ (110)
    beach.jpg (70)
    Map.png (40)
empty/ (0)
song.mp3 (90)
```

After the tests pass, find out what is on somebody's laptop.
The file `laptop.json` has a larger folder, and the last function in `sizes.py`, `load_folder`, is already finished.
Add these lines to the end of `sizes.py`, and then click **Run**:

```python
if __name__ == "__main__":
    laptop = load_folder("laptop.json")
    print("\n".join(make_outline(laptop)))
```

The disk is almost full.
Which one file would you delete first?

## Write your own tests

The tests in `test_sizes.py` are only the basics.
Add some tests of your own to the end of that file.
Here are some cases that the tests don't check yet:

- What if a folder has only empty folders inside?
- What if two folders each have a file with the same name?
- What does `find_files` return if the text is an empty string?
- What if `count` is 0, or greater than the number of files?
- Is the size of a folder the same as the total of the sizes in `list_files`?
- What if folders are 10 levels deep?
  You can make a folder like that with a loop.
- Is the folder the same after you call each function?
