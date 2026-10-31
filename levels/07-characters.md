---
id: chars
title: Strings and characters
week: 8
---

A for loop can step through a string one character at a time.

## Loop over a string
id: chars-loop
type: predict

A string is a **sequence** of characters, so a for loop can go through it just like a list.
Each time through the loop, the loop variable is the next **character**, which is itself a string of length 1.

String methods such as `isalpha()` (is it a letter?) and `isspace()` (is it a space?) answer questions about a character.

### Task
What does this program print?

### Code
```python
for ch in "hi!":
    print(ch, ch.isalpha())
```

### Hint
The loop runs once for each of the three characters. `print` puts a space between its two arguments.

### Toolbox
```python
for ch in text:
    ...
```
Loop over the characters of a string.

### Terms
- **sequence**: an ordered collection, such as a string or a list, that you can index and loop over.
- **character**: one letter, digit, space, or symbol in a string.

## Count the vowels
id: chars-count-vowels
type: write
require: for

`in` works on strings too: `ch in "aeiou"` is `True` when `ch` is one of those letters.
Combine it with a counter to count characters that pass a test.

### Task
Write a function named `count_vowels` that takes a string and returns how many of its characters are vowels (`a`, `e`, `i`, `o`, `u`, in lowercase or uppercase). Use a for loop.

### Solution
```python
def count_vowels(text: str) -> int:
    count = 0
    for ch in text:
        if ch in "aeiouAEIOU":
            count += 1
    return count
```

### Check
```python
expect('count_vowels("banana")', count_vowels("banana"), 3)
expect('count_vowels("AEIOU")', count_vowels("AEIOU"), 5)
expect('count_vowels("rhythm")', count_vowels("rhythm"), 0)
expect('count_vowels("")', count_vowels(""), 0)
```

### Hint
Start a counter at 0. For each character, `if ch in "aeiouAEIOU":` add 1.

### Toolbox
```python
count = 0
for ch in text:
    if ch in "aeiouAEIOU":
        count += 1
```
Count the characters that pass a test.

### Terms
- **membership**: whether a value is in a sequence, tested with `in`.

## Search a string
id: chars-has-digit
type: write
require: for, isdigit

To **search**, loop until you find what you're looking for, and `return` right away.
Only after the loop has checked everything do you know it isn't there:

```python
def has_space(text: str) -> bool:
    for ch in text:
        if ch == " ":
            return True
    return False      # after the loop, not in an else
```

A common bug is to put `return False` in an `else` inside the loop, which gives up after checking only the first character.

### Task
Write a function named `has_digit` that takes a string and returns `True` if any of its characters is a digit, and `False` otherwise. Use a for loop and the string method `isdigit()`.

### Solution
```python
def has_digit(text: str) -> bool:
    for ch in text:
        if ch.isdigit():
            return True
    return False
```

### Check
```python
expect('has_digit("abc1")', has_digit("abc1"), True)
expect('has_digit("7up")', has_digit("7up"), True)
expect('has_digit("abc")', has_digit("abc"), False)
expect('has_digit("")', has_digit(""), False)
```

### Hint
Return `True` inside the loop as soon as `ch.isdigit()`. Return `False` after the loop.

### Toolbox
```python
for ch in text:
    if ch.isdigit():
        return True
return False
```
Search, and stop when you find it.

### Terms
- **search**: look through a sequence for an element that passes a test, stopping when you find one.

## Build a string
id: chars-reverse
type: write
require: for
forbid: ::, reversed

Strings can't be changed, but you can **build** a new one: start with the empty string `""` and add characters to it in a loop.
Adding to the end keeps the order; adding to the front reverses it:

```python
result = ""
for ch in "abc":
    result = ch + result   # "a", then "ba", then "cba"
```

### Task
Without using slicing or `reversed`, write a function named `reverse` that takes a string and returns it backward.

### Solution
```python
def reverse(word: str) -> str:
    result = ""
    for ch in word:
        result = ch + result
    return result
```

### Check
```python
expect('reverse("abc")', reverse("abc"), "cba")
expect('reverse("Dukes")', reverse("Dukes"), "sekuD")
expect('reverse("a")', reverse("a"), "a")
expect('reverse("")', reverse(""), "")
```

### Hint
Start with `result = ""`, and put each character in front of what you have so far.

### Toolbox
```python
result = ""
for ch in word:
    result = result + ch
```
Build up a new string.

## Compare neighbors
id: chars-doubles
type: write
require: range, len

To compare each character with the next one, loop over the indexes, but stop one early, so that `i + 1` is still a valid index:

```python
for i in range(len(word) - 1):
    if word[i] == word[i + 1]:
        ...
```

### Task
Write a function named `count_doubles` that takes a string and returns how many times a character is followed by the same character. For example, `"bookkeeper"` has `oo`, `kk`, and `ee`, so it returns `3`.

### Solution
```python
def count_doubles(word: str) -> int:
    count = 0
    for i in range(len(word) - 1):
        if word[i] == word[i + 1]:
            count += 1
    return count
```

### Check
```python
expect('count_doubles("bookkeeper")', count_doubles("bookkeeper"), 3)
expect('count_doubles("aaa")', count_doubles("aaa"), 2)
expect('count_doubles("abc")', count_doubles("abc"), 0)
expect('count_doubles("a")', count_doubles("a"), 0)
expect('count_doubles("")', count_doubles(""), 0)
```

### Hint
Use `range(len(word) - 1)`, and compare `word[i]` with `word[i + 1]`.

### Toolbox
```python
for i in range(len(word) - 1):
    if word[i] == word[i + 1]:
        ...
```
Compare each element with the next one.

## Remove the vowels
id: chars-remove-vowels
type: write
require: for

This one puts together the last two levels: test each character, and build a new string from the ones you keep.

### Task
Write a function named `remove_vowels` that takes a string and returns a new string with all the vowels (lowercase and uppercase) removed. Everything else, including spaces and punctuation, stays in order.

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

### Hint
Keep a character when `ch not in "aeiouAEIOU"`.

### Toolbox
```python
result = ""
for ch in text:
    if ch not in "aeiouAEIOU":
        result += ch
```
Filter the characters of a string.
