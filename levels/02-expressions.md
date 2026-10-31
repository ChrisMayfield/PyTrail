---
id: expr
title: Expressions
week: 3
---

Expressions combine values with operators to compute new values.

## Arithmetic operators
id: arithmetic-operators
type: predict

An **expression** combines values and **operators** to compute a new value.
The values an operator works on are its **operands**.
Python has two kinds of division:

| Operator | Meaning | Example | Result |
| --- | --- | --- | --- |
| `/` | division | `7 / 2` | `3.5` |
| `//` | floor division (round down) | `7 // 2` | `3` |
| `%` | remainder | `7 % 2` | `1` |
| `**` | exponent (power) | `7 ** 2` | `49` |

`/` always gives a `float`, even when the answer is a whole number.
When an `int` and a `float` meet in one operation, the result is a `float`.

A `float` is stored in binary, so most decimal fractions are only approximations: `0.1 + 0.2` is `0.30000000000000004`.
That is why you shouldn't compare floats with `==`; round them first, or check that they are close.

### Task
What does each expression evaluate to? Be careful to write a `float` with a decimal point, such as `2.0`.

### Items
```python
9 / 2
9 // 2
9 % 2
2 ** 3
6 / 3
5 + 2.0
0.1 + 0.2 == 0.3
round(0.1 + 0.2, 2) == 0.3
```

### Hint
Only `/` and operands of type `float` produce a `float`; otherwise the result is an `int`. For the last two, remember that `0.1 + 0.2` isn't exactly `0.3`.

### Toolbox
```python
7 / 2    # 3.5
7 // 2   # 3
7 % 2    # 1
7 ** 2   # 49
```
Division, floor division, remainder, and exponent.

### Terms
- **expression**: a combination of values and operators that Python evaluates to a single value.
- **operator**: a symbol such as `+` or `//` that computes a value from its operands.
- **operand**: a value that an operator works on.
- **floor division**: division with `//`, which rounds the result down to a whole number.
- **remainder**: what is left over after floor division, computed with `%` (also called modulo).

## Order of operations
id: operator-precedence
type: predict

When an expression has several operators, Python follows the **order of operations** (also called **precedence**), as in math:

1. Parentheses
2. Exponent `**`
3. Negation `-x`
4. `*`, `/`, `//`, `%`
5. `+`, `-`

Operators of the same level go from left to right (except `**`, which goes right to left).
When you aren't sure, add parentheses; they also make the code clearer to readers.

### Task
What does each expression evaluate to?

### Items
```python
2 + 3 * 4
(2 + 3) * 4
10 - 4 - 3
8 / 2 * 4
7 + 6 // 4
-2 ** 2
```

### Hint
In `-2 ** 2`, the exponent comes before the negation.

### Toolbox
```python
(a + b) / 2     # average: parentheses first
```
Use parentheses to control the order.

### Terms
- **precedence**: the order in which Python applies operators in an expression.

## Minutes and seconds
id: minutes-seconds
type: write
require: //, %

Floor division and remainder work as a pair.
`//` tells you how many whole groups fit, and `%` tells you what is left over:

```python
eggs = 27
cartons = eggs // 12   # 2 full cartons
extra = eggs % 12      # 3 eggs left over
```

### Task
Given a number of seconds in `total_seconds`, assign the number of whole minutes to a variable named `minutes`, and the leftover seconds to a variable named `seconds`.

### Given
```python
total_seconds = 125
```

### Solution
```python
minutes = total_seconds // 60
seconds = total_seconds % 60
```

### Check
```python
expect("minutes", minutes, 2)
expect("seconds", seconds, 5)
```

### Check
```python
total_seconds = 3600
...
expect("minutes", minutes, 60)
expect("seconds", seconds, 0)
```

### Check
```python
total_seconds = 59
...
expect("minutes", minutes, 0)
expect("seconds", seconds, 59)
```

### Hint
A minute has 60 seconds. Use `//` for the minutes and `%` for the seconds.

### Toolbox
```python
minutes = total_seconds // 60
seconds = total_seconds % 60
```
Split a quantity into whole groups and the rest.

## Strings and indexes
id: string-operators
type: predict

Some operators work on strings too.
`+` **concatenates** (joins) two strings, and `*` repeats a string.
You can't mix a string and a number with `+`, though: `"3" + 4` is an error.

Each character in a string has an **index**, its position, starting from **0**.
Negative indexes count from the end, so `-1` is the last character.

```python
word = "Dukes"
#       01234
```

`len()` returns the number of characters in a string, so the last index is always `len(word) - 1`.

### Task
What does each expression evaluate to? Include the quotes when the answer is a string.

### Code
```python
word = "Dukes"
```

### Items
```python
word[0]
word[-1]
word[1]
word + "!"
"ab" * 3
"3" + "4"
len(word)
```

### Hint
The first character is at index 0, not 1. And `"3"` and `"4"` are strings, not numbers.

### Toolbox
```python
word[0]     # first character
word[-1]    # last character
len(word)   # number of characters
```
Index into a string.

### Terms
- **concatenate**: join two strings end to end with `+`.
- **index**: the position of a character in a string, counting from 0.

## Convert between types
id: type-conversion
type: predict

You often need to convert a value from one type to another:

- `int(x)` makes an integer. From a `float`, it drops the fractional part (no rounding). From a string, the string must look like a whole number.
- `float(x)` makes a floating-point number.
- `str(x)` makes a string, so the result can be joined to other strings with `+`.

Built-in functions such as `round`, `abs`, `max`, and `min` are also used all the time.

### Task
What does each expression evaluate to? If an expression causes an error, type the name of the error.

### Items
```python
int(3.9)
int("42") + 1
float("2.5")
str(7) + "1"
int("3.9")
"Age: " + 19
round(3.14159, 2)
abs(-5)
max(3, 9, 4)
```

### Hint
`int()` never rounds. `int("3.9")` fails because `"3.9"` doesn't look like a whole number. You can't add a `str` and an `int`.

### Toolbox
```python
int("42")       # 42
float("2.5")    # 2.5
str(7)          # '7'
round(x, 2)     # 2 decimal places
```
Convert between types.

### Terms
- **type conversion**: making a value of one type from a value of another, as `int("42")` does.

## Which error?
id: name-the-error
type: choose

When Python can't evaluate an expression, the name of the error tells you why:

- **`TypeError`**: the operation doesn't work on values of these types, like adding a `str` and an `int`.
- **`ValueError`**: the type is right, but the value isn't, like `int("ten")`.
- **`ZeroDivisionError`**: dividing by zero, with `/`, `//`, or `%`.
- **`IndexError`**: an index past the end of a string or list.
- **`NameError`**: a variable that was never assigned, often because of a typo.

### Task
Which error does each line raise?

### Question
```python
total = "3" + 4
```
- [x] `TypeError`
- [ ] `ValueError`
- [ ] `NameError`
- [ ] `IndexError`

### Question
```python
number = int("hi")
```
- [ ] `TypeError`
- [x] `ValueError`
- [ ] `NameError`
- [ ] `ZeroDivisionError`

### Question
```python
average = 10 // 0
```
- [ ] `ValueError`
- [ ] `IndexError`
- [x] `ZeroDivisionError`
- [ ] `TypeError`

### Question
```python
letter = "abc"[3]
```
- [ ] `ValueError`
- [x] `IndexError`
- [ ] `NameError`
- [ ] `TypeError`

### Question
```python
score = 90
print(Score)
```
- [ ] `ValueError`
- [ ] `TypeError`
- [x] `NameError`
- [ ] `IndexError`

### Hint
For `"abc"[3]`, list the indexes of `"abc"`. For the last one, look closely at the capital letters.

### Toolbox
- `TypeError`: wrong type for the operation
- `ValueError`: right type, wrong value
- `IndexError`: index past the end
- `NameError`: name never assigned

Read the error's name first.

### Terms
- **exception**: an error raised while a program runs, such as `TypeError` or `ValueError`.

## Format a price
id: format-price
type: write
lines: 1
require: f"|f', .2f

In a placeholder, a colon starts a **format specifier**, which controls how the value is shown.
`.2f` means "as a `float` with exactly 2 digits after the decimal point," rounding if needed:

```python
pi = 3.14159
print(f"Pi is about {pi:.2f}")   # Pi is about 3.14
```

### Task
Print `Total: $` followed by the value of `price` with exactly two digits after the decimal point. Use an f-string.

### Given
```python
price = 3.5
```

### Output
```text
Total: $3.50
```

### Solution
```python
print(f"Total: ${price:.2f}")
```

### Check
```python
price = 19.999
...
expect("the output", printed(), "Total: $20.00\n")
```

### Hint
The `$` is ordinary text, outside the curly braces. Inside them, write the variable, a colon, and `.2f`.

### Toolbox
```python
print(f"Total: ${price:.2f}")
```
Show a number with two decimal places.

### Terms
- **format specifier**: the part of a placeholder after a colon, such as `:.2f`, that controls how a value is shown.
