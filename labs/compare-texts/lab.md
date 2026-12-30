---
title: Compare two texts
after: comps
difficulty: intermediate
card: Find the words that two stories share, the most common words in each, and how alike they are.
---

How alike are two pieces of writing?
Programs that answer this question can find related news stories, group messages about the same topic, or notice that part of an essay was copied.
Many of them start the same way: by comparing the words.

In this lab, you will compare two short fables about a fox.
The files are `grapes.txt` and `crow.txt`, and this is the start of the first one:

```text
One hot day, a hungry fox saw some grapes on a high vine.
"Those grapes look sweet," said the fox.
```

The file `compare.py` already has the definition and docstring of each function, and the file `test_compare.py` has some tests.
You can write other functions too, if they would help.
Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: Read the words

`read_words(filename)` returns a list of all the words in a file, in order, including any that repeat.
Words have spaces or the ends of lines between them.
Change each word to lowercase, and keep only its letters, so that `"Those` and `those` are the same word.

```python
words = read_words("grapes.txt")
assert words[:5] == ["one", "hot", "day", "a", "hungry"]
```

An apostrophe isn't a letter, so `Don't` becomes `dont`.
If a piece of the text has no letters at all, such as a dash with spaces around it, that piece isn't a word, so leave it out.

## Part 2: Count the words

Words such as "the" and "a" are in almost every text, so they don't show what makes a text different from the others.
The set `SMALL_WORDS` in `compare.py` has some of these words.

`count_words(words)` returns a dictionary with the number of times that each word appears in the list, without any of the small words.

```python
words = ["the", "fox", "saw", "a", "red", "fox"]
assert count_words(words) == {"fox": 2, "saw": 1, "red": 1}
```

## Part 3: The most common words

`most_common(counts)` takes a dictionary from `count_words`, and returns a list with the word that appears the most times.
If two or more words are tied, the list has all of them, in alphabetical order.
If the dictionary is empty, return an empty list.

```python
assert most_common({"red": 2, "fox": 2, "ran": 1}) == ["fox", "red"]
```

Both "fox" and "red" appear 2 times, and no word appears more than that.

## Part 4: Compare the words

The next two functions each take two dictionaries from `count_words`, one for each text.
The examples use these dictionaries:

```python
FIRST = {"fox": 2, "red": 2, "ran": 1}
SECOND = {"red": 1, "hen": 3, "ran": 5, "fast": 1}
```

`shared_words(first, second)` returns a list of the words that are in both texts, in alphabetical order.

```python
assert shared_words(FIRST, SECOND) == ["ran", "red"]
```

`similarity(first, second)` returns a number from 0.0 to 1.0 that measures how alike the texts are.
Divide the number of words that are in both texts by the number of different words in the two texts together.
How many times each word appears doesn't matter.

```python
assert similarity(FIRST, SECOND) == 0.4
```

The two texts together have 5 different words: "fox," "red," "ran," "hen," and "fast."
Two of them are in both texts, and 2 / 5 is 0.4.

If neither text has any words, return `0.0`.

## Part 5: Write the report

`compare_files(first_file, second_file)` takes the names of two files, and returns a string with a report.
For the two fables, the report has these lines:

```text
Most common in grapes.txt: fox
Most common in crow.txt: cheese, fox
In both: away, fox, hungry, said, saw, walked
Alike: 15%
```

Lists of words have a comma and a space between the words.
If there are no words to list, write `none` instead.
The last line is the similarity as a percentage, rounded to the nearest whole number.
Each line except for the last one ends with a newline character.

The function doesn't print anything, but you can use `print` in the shell to see the report.
The tests make a file named `output.txt`, which you can delete.

After the tests pass, make two files of your own, such as two of your essays or the words of two songs.
Then compare them.

## Write your own tests

The tests in `test_compare.py` are only the basics.
Add some tests of your own to the end of that file.
Here are some cases that the tests don't check yet:

- What if a file is empty, or has blank lines?
- What if a word has digits in it, such as "2nd"?
- What does `count_words` return if every word is a small word?
- What if every word in a text appears only once?
- Is the similarity the same if you trade the two texts?
- What does the report say if you compare a file to itself?
