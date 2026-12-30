---
title: Sign-up sheet
after: errors
difficulty: advanced
card: Read a messy file, skip the lines that make no sense, and write a clean copy.
---

A club is planning a picnic, and asked everyone to sign up in a shared file.
Each line should have a name, an email address, and the number of guests that the person will bring.
But people type in a hurry, so the file is a mess:

```text
ada lovelace, ada@example.com, 2
  grace   hopper ,grace@example.com,0
Alan Turing, alan@example.com
LeBron washington, LEBRON@example.com, 1

katherine johnson, katherine@example.com, two
```

Some names have no capital letters, some lines have extra spaces, and some lines are missing something.
Real data is often like this, and cleaning up the data is the first step of many programs.
In this lab, you will write functions that read the messy file and write a clean one.

The messy file is `signups.txt`.
The file `signups.py` already has the definition and docstring of each function, and the file `test_signups.py` has some tests.
Each part below explains one of those tests.
Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: Fix a name

`capitalize_words(text)` returns the same words, with the first letter of each word in uppercase, and with exactly one space between words.
There are no spaces at the start or the end.
The other letters of each word don't change.

```python
assert capitalize_words("  grace   hopper ") == "Grace Hopper"
```

String methods such as `title` won't work here, because those methods also change the other letters: `"LeBron".title()` is `"Lebron"`.

## Part 2: Check one line

`parse_line(line)` takes one line of the messy file, and returns a tuple with the name, the email address, and the number of guests as an integer.
Use `capitalize_words` to fix the name.
Remove any spaces around the email address, and change the address to lowercase.

```python
line = "LeBron washington, LEBRON@example.com, 1\n"
assert parse_line(line) == ("LeBron Washington", "lebron@example.com", 1)
```

If anything is wrong with the line, return `None`.
A good line meets all of these requirements:

- There are exactly three fields, with commas between them.
- The name is not empty, or only spaces.
- The email address has an `@` in it.
- The number of guests is an integer, and is not negative.

## Part 3: Read the messy file

`read_signups(filename)` returns a list of tuples from `parse_line`, in the same order as the file.
Skip the lines that are not good.
If the same email address is in more than one good line, keep only the first of those lines.
If there is no file with that name, return an empty list.

```python
assert read_signups("no_such_file.txt") == []
```

In `signups.txt`, Ada signed up twice.
The second line has the email address in capital letters, but that is still the same address.

## Part 4: Write a clean file

`write_signups(filename, signups)` takes a list of tuples, and writes one line for each tuple.
The fields have commas between them, and no spaces around the commas.
If the file already exists, replace what was there.

```python
write_signups("output.txt", [("Ada Lovelace", "ada@example.com", 2)])
with open("output.txt") as file:
    assert file.read() == "Ada Lovelace,ada@example.com,2\n"
```

The tests make a file named `output.txt`, which you can delete.

## Part 5: Put the parts together

`clean_file(messy, clean)` takes two filenames.
This function reads the sign-ups from the first file, writes them to the second file, and returns the total number of people who are coming, including the guests.

```python
assert clean_file("signups.txt", "output.txt") == 12
```

Five of the lines are good, and those five people are bringing a total of 7 guests, so 12 people are coming.

After the tests pass, click **Run**, and then type `clean_file("signups.txt", "clean.txt")` in the shell.
Open `clean.txt` to see the result.

## Write your own tests

The tests in `test_signups.py` are only the basics.
Add some tests of your own to the end of that file.
Here are some cases that the tests don't check yet:

- What if a name has only one word, or only one letter?
- What if a line has too many commas?
- What if the number of guests is `2.5`, or is missing after the last comma?
- What if the first line with an email address is bad, and the second line with that address is good?
- What if none of the lines are good?
