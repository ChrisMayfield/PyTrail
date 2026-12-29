---
id: chars
title: Strings and characters
---

A for loop can step through a string one character at a time.

## Loop over a string
id: loop-string
type: predict

A string is a *sequence* of characters, so a for loop can go through it just like a list.
Each time through the loop, the loop variable is the next **character**, which is itself a string of length 1.

A string method can answer a question about a character: `isalpha()` tells whether it is a letter.

### Task
What does this program print?

### Code
```python
for ch in "hi!":
    print(ch, ch.isalpha())
```

### Hint
The loop runs once for each of the three characters.
`print` puts a space between its two arguments.

### Toolbox
```python
for ch in text:
    ...
```
Loop over the characters of a string.

### Terms
- **character**: one letter, digit, space, or symbol in a string.

## Testing characters
id: char-tests
type: predict

Strings have methods that test what kind of characters they hold.
Each method returns `True` only if the string isn't empty and *every* character passes:

- `isalpha()`: letters
- `isdigit()`: digits
- `isspace()`: spaces, tabs, and newlines

Two more methods break text apart: `split()` splits at any run of spaces (and newlines), and `splitlines()` splits at newlines only, so each line stays whole.

### Task
What does each expression evaluate to?

### Items
```python
"a".isalpha()
"x1".isalpha()
"7".isdigit()
" ".isspace()
"Hi there".split()
"one two\nthree".splitlines()
```

### Hint
`"x1"` has a digit in it, so it isn't all letters.
`splitlines` keeps the spaces within a line.

### Toolbox
```python
ch.isalpha()       # a letter?
ch.isdigit()       # a digit?
text.splitlines()  # a list of lines
```
Test and split text.

## Count the vowels
id: count-vowels
type: write
require: for

The [`in` operator](level:list-functions) works on strings too: `ch in "aeiou"` is `True` when `ch` is one of those letters.
Combine it with a counter to count characters that pass a test.

### Task
Write a function named `count_vowels` that takes a string and returns how many of its characters are vowels (`a`, `e`, `i`, `o`, `u`, in lowercase or uppercase).
Use a for loop.

### Starter
```python
def count_vowels(text: str) -> int:
```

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

### Wrong
```python
def count_vowels(text: str) -> int:
    count = 0
    for ch in text:
        if ch in "aeiou":
            count += 1
    return count
```

### Hint
Count with a variable that starts at 0.
Use `in` to test whether each character is a vowel, and remember the uppercase vowels.

### Toolbox
```python
count = 0
for ch in text:
    if ch in "aeiouAEIOU":
        count += 1
```
Count the characters that pass a test.

## Use a helper function
id: helper-function
type: fill
require: is_vowel

Functions can call other functions.
Splitting a problem into small **helper functions**, each with one job, makes each piece easy to write and test, and lets you reuse a piece instead of repeating code.
Working this way is called **decomposition**.

Here `is_leap` does one small job, so another function can call it instead of repeating the rule for leap years:

```python
def is_leap(year: int) -> bool:
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)


def days_in_year(year: int) -> int:
    if is_leap(year):
        return 366
    return 365
```

### Task
Fill in the blanks so that `count_vowel_words` returns how many of the words in a list (none of them empty) start with a vowel.
Call the given `is_vowel` function to check each first letter.

### Given
```python
def is_vowel(ch: str) -> bool:
    return ch.lower() in "aeiou"
```

### Code
```python
def count_vowel_words(words: list[str]) -> int:
    count = 0
    for word in words:
        if ___(___):
            count += 1
    return count
```

### Solution
```python
def count_vowel_words(words: list[str]) -> int:
    count = 0
    for word in words:
        if is_vowel(word[0]):
            count += 1
    return count
```

### Check
```python
expect('count_vowel_words(["apple", "Banana", "Egg", "kiwi"])', count_vowel_words(["apple", "Banana", "Egg", "kiwi"]), 2)
expect('count_vowel_words(["Ice"])', count_vowel_words(["Ice"]), 1)
expect("count_vowel_words([])", count_vowel_words([]), 0)
```

### Wrong
```python
def count_vowel_words(words: list[str]) -> int:
    count = 0
    for word in words:
        if is_vowel(word):
            count += 1
    return count
```

### Hint
Which function checks one character?
Which character of `word` should it check?

### Toolbox
```python
if is_vowel(word[0]):
    count += 1
```
Call a helper function instead of repeating its code.

### Terms
- **helper function**: a small function that does one job for another function.
- **decomposition**: splitting a problem into smaller functions, each with one job.

## Search a string
id: search-digit
type: arrange

To **search**, loop until you find what you're looking for, and `return` right away.
The loop has to check every character before you can be sure the search failed.
A common bug is to put `return False` in an `else` inside the loop, which gives up after checking only the first character:

```python
def has_space(text: str) -> bool:
    for ch in text:
        if ch == " ":
            return True
        else:
            return False  # bug: the other characters are never checked
```

### Task
Arrange the lines to finish the function `has_digit`, which takes a string and returns `True` if any of its characters is a digit, and `False` otherwise.

### Starter
```python
def has_digit(text: str) -> bool:
```

### Solution
```python
def has_digit(text: str) -> bool:
    for ch in text:
        if ch.isdigit():
            return True
    return False
```

### Extra
```python
else:
if text.isdigit():
```

### Check
```python
expect('has_digit("abc1")', has_digit("abc1"), True)
expect('has_digit("7up")', has_digit("7up"), True)
expect('has_digit("abc")', has_digit("abc"), False)
expect('has_digit("")', has_digit(""), False)
```

### Wrong
```python
def has_digit(text: str) -> bool:
    for ch in text:
        if ch.isdigit():
            return True
        return False
```

### Wrong
```python
def has_digit(text: str) -> bool:
    for ch in text:
        if ch.isdigit():
            return True
        else:
            return False
```

### Wrong
```python
def has_digit(text: str) -> bool:
    for ch in text:
        if text.isdigit():
            return True
    return False
```

### Hint
Follow `has_digit("abc1")` through your code.
How many characters does it check before it returns?

### Toolbox
```python
for ch in text:
    if ch.isdigit():
        return True
return False
```
Search, and stop when you find a match.

### Terms
- **search**: look through a sequence for an element that passes a test, stopping when you find one.

## A flag variable
id: flag-variable
type: fill

A **flag** is a Boolean variable that remembers whether something happened in a loop.
Give it a value before the loop, change it inside the loop when the thing happens, and test it after the loop.
Unlike returning early, a flag lets the loop, and the code after it, keep going.

### Task
Fill in the blanks so that `all_digits` is `True` when every character of `text` is a digit, and `False` otherwise.

### Given
```python
text = "2026"
```

### Code
```python
all_digits = ___
for ch in text:
    if ___:
        all_digits = ___
```

### Solution
```python
all_digits = True
for ch in text:
    if not ch.isdigit():
        all_digits = False
```

### Check
```python
expect("all_digits when text is \"2026\"", all_digits, True)
```

### Check
```python
text = "20x6"
...
expect("all_digits when text is \"20x6\"", all_digits, False)
```

### Check
```python
text = "x026"
...
expect("all_digits when text is \"x026\"", all_digits, False)
```

### Wrong
```python
all_digits = True
for ch in text:
    if not ch.isdigit():
        all_digits = False
    else:
        all_digits = True
```

### Hint
Before the loop, assume every character is a digit.
Which test finds a character that isn't one?

### Toolbox
```python
found = False
for ch in text:
    if ch == "?":
        found = True
```
Remember whether something happened in a loop.

### Terms
- **flag**: a Boolean variable that records whether something has happened.

## Build a string
id: reverse-string
type: fill

Strings can't be changed, but you can *build* a new one: start with the empty string `""` and add characters to it in a loop.
Adding to the end keeps the order; adding to the front reverses it:

```python
result = ""
for ch in "abc":
    result = result + ch + ch  # "aa", then "aabb", then "aabbcc"
```

### Task
Fill in the blanks so that `reverse` returns its string backward.

### Code
```python
def reverse(word: str) -> str:
    result = ___
    for ch in word:
        result = ___ + ___
    return result
```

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

### Wrong
```python
def reverse(word: str) -> str:
    result = ""
    for ch in word:
        result = result + ch
    return result
```

### Hint
The result starts as an empty string.
To reverse, which goes first: the new character, or what you have so far?

### Toolbox
```python
result = ""
for ch in word:
    result = result + ch
```
Build up a new string.

## Compare neighbors
id: compare-neighbors
type: write
require: range, len

To compare each element with the next one, loop over the indexes, but stop one early, so that `i + 1` is still a valid index:

```python
for i in range(len(nums) - 1):
    if nums[i] < nums[i + 1]:
        ...
```

Looping over all of `range(len(nums))` would make `i + 1` one past the end on the last step, and raise an `IndexError`.
That's an **off-by-one error**, one of the most common bugs in loops.

The same idea works for the characters of a string.

### Task
Write a function named `count_doubles` that takes a string and returns how many times a character is followed by the same character.
For example, `"bookkeeper"` has `oo`, `kk`, and `ee`, so the function returns `3`.

### Starter
```python
def count_doubles(word: str) -> int:
```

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
Stop the loop one index early, so that the next index is still valid.
Count each time a character equals the one after it.

### Toolbox
```python
for i in range(len(word) - 1):
    if word[i] == word[i + 1]:
        ...
```
Compare each element with the next one.

### Terms
- **off-by-one error**: a loop or index that goes one step too far, or stops one step too soon.

## Letters as numbers
id: letter-codes
type: write
require: ord, chr

Every character is stored as a number, its **character code**.
`ord(ch)` returns the code of the character `ch`, and `chr(code)` returns the character with that code: `ord("A")` is `65`, and `chr(66)` is `"B"`.

The letters have codes in order, so subtracting the code of the first letter gives a letter's position in the alphabet, counting from 0:

```python
ord("D") - ord("A")  # 3
chr(ord("A") + 3)    # "D"
```

To wrap around past the end of the alphabet, take the position `% 26`.
The codes also explain why [`"Zoo" < "apple"`](level:boolean-expressions) is `True`: strings compare by their characters' codes, and every uppercase letter has a smaller code than every lowercase one.

### Task
Write a function named `shift` that takes a lowercase letter and a number of places, and returns the letter that many places later in the alphabet, wrapping around from `z` to `a`.
For example, `shift("c", 2)` returns `"e"`, and `shift("y", 3)` returns `"b"`.

### Starter
```python
def shift(ch: str, n: int) -> str:
```

### Solution
```python
def shift(ch: str, n: int) -> str:
    position = (ord(ch) - ord("a") + n) % 26
    return chr(ord("a") + position)
```

### Check
```python
expect('shift("c", 2)', shift("c", 2), "e")
expect('shift("y", 3)', shift("y", 3), "b")
expect('shift("z", 1)', shift("z", 1), "a")
expect('shift("a", 0)', shift("a", 0), "a")
expect('shift("b", -3)', shift("b", -3), "y")
```

### Wrong
```python
def shift(ch: str, n: int) -> str:
    return chr(ord(ch) + n)
```

### Hint
Find the letter's position from 0 to 25, add `n`, wrap it around with `% 26`, and turn the position back into a letter.

### Toolbox
```python
position = ord(ch) - ord("a")  # 0 to 25
letter = chr(ord("a") + (position + n) % 26)
```
Shift a letter, as in a shift cipher.

### Terms
- **character code**: the number that stands for a character, which `ord` returns and `chr` turns back into a character.
