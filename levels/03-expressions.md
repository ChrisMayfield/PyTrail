---
id: expr
title: Expressions
---

Expressions combine values with operators to compute new values.

## Arithmetic operators
id: arithmetic-operators
type: predict

An expression combines values and **operators** to compute a new value.
The values an operator works on are its **operands**.
Besides `+`, `-`, and `*`, Python has four more arithmetic operators:

| Operator | Meaning | Example | Result |
| --- | --- | --- | --- |
| `/` | division | `7 / 2` | `3.5` |
| `//` | **floor division** (round down) | `7 // 2` | `3` |
| `%` | **remainder** | `7 % 2` | `1` |
| `**` | exponent (power) | `7 ** 2` | `49` |

`/` always gives a `float`, even when the answer is a whole number.
When an `int` and a `float` meet in one operation, the result is a `float`.

### Task
What does each expression evaluate to?
Be careful to write a `float` with a decimal point, such as `2.0`.

### Items
```python
9 // 2
2 ** 3
9 / 2
6 / 3
9 % 2
5 + 2.0
```

### Hint
Only `/` and operands of type `float` produce a `float`; otherwise the result is an `int`.

### Toolbox
```python
7 / 2   # 3.5
7 // 2  # 3
7 % 2   # 1
7 ** 2  # 49
```
Division, floor division, remainder, and exponent.

### Terms
- **operator**: a symbol such as `+` or `//` that computes a value from its operands.
- **operand**: a value that an operator works on.
- **floor division**: division with `//`, which rounds the result down to a whole number.
- **remainder**: what is left over after floor division, computed with `%` (also called modulo).

## Order of operations
id: operator-precedence
type: predict

When an expression has several operators, Python follows the order of operations, also called **precedence**, as in math:

1. Parentheses
2. Exponent `**`
3. Negation `-x`
4. `*`, `/`, `//`, `%`
5. `+`, `-`

Operators with the same precedence go from left to right (except `**`, which goes right to left).
When you aren't sure, add parentheses; they also make the code clearer to readers.
The Python documentation has the [full table of precedence](https://docs.python.org/3/reference/expressions.html#operator-precedence).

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
1234 // 10 % 10
```

### Hint
In `-2 ** 2`, the exponent comes before the negation.
`//` and `%` have the same precedence, so they go from left to right.

### Toolbox
```python
(a + b) / 2  # average: parentheses first
```
Use parentheses to control the order.

### Terms
- **precedence**: the order in which Python applies operators in an expression, also called the order of operations.

## Minutes and seconds
id: minutes-seconds
type: write
require: //, %

Floor division and remainder work as a pair.
`//` tells you how many whole groups fit, and `%` tells you what is left over:

```python
eggs = 27
cartons = eggs // 12  # 2 full cartons
extra = eggs % 12     # 3 eggs left over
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
A minute has 60 seconds.
Use `//` for the minutes and `%` for the seconds.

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

Each character in a string has an **index**, its position, starting from `0`.
Negative indexes count from the end, so `-1` is the last character.

```python
word = "Dukes"
#       01234
```

`len()` returns the number of characters in a string, so the last index is always `len(word) - 1`.

### Task
What does each expression evaluate to?
Include the quotes when the answer is a string.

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
The first character is at index `0`, not `1`.
And `"3"` and `"4"` are strings, not numbers.

### Toolbox
```python
word[0]    # first character
word[-1]   # last character
len(word)  # number of characters
```
Index into a string.

### Terms
- **concatenate**: join two strings end to end with `+`.
- **index**: the position of a character in a string, counting from `0`.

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
letter = "abc"[3]
```
- [ ] `ValueError`
- [ ] `NameError`
- [x] `IndexError`
- [ ] `TypeError`

### Question
```python
count = 5 + "6"
```
- [ ] `ValueError`
- [x] `TypeError`
- [ ] `NameError`
- [ ] `IndexError`

### Question
```python
score = 90
print(Score)
```
- [x] `NameError`
- [ ] `ValueError`
- [ ] `TypeError`
- [ ] `IndexError`

### Question
```python
number = int("hi")
```
- [ ] `TypeError`
- [ ] `ZeroDivisionError`
- [ ] `NameError`
- [x] `ValueError`

### Question
```python
average = 10 // 0
```
- [ ] `ValueError`
- [x] `ZeroDivisionError`
- [ ] `IndexError`
- [ ] `TypeError`

### Hint
For `"abc"[3]`, list the indexes of `"abc"`.
For the last one, look closely at the capital letters.

### Toolbox
```python
len(42)      # TypeError
float("pi")  # ValueError
7 % 0        # ZeroDivisionError
[1, 2][2]    # IndexError
print(totl)  # NameError
```
Read the error's name first.

### Terms
- **`TypeError`**: an error that means a value's type doesn't fit what the code does with it.
- **`ValueError`**: an error that means a value has an acceptable type, but not an acceptable value.
- **`ZeroDivisionError`**: an error that means a number was divided by zero.
- **`IndexError`**: an error that means an index is outside a sequence's valid indexes.
- **`NameError`**: an error that means Python doesn't know a name: no variable, function, or module has it.

## Convert between types
id: type-conversion
type: predict

You often need to convert a value from one type to another, which is called **type conversion**:

- `int(x)` makes an integer.
  From a `float`, it drops the fractional part (no rounding).
  From a string, the string must look like a whole number.
- `float(x)` makes a floating-point number.
- `str(x)` makes a string, so the result can be joined to other strings with `+`.

[Built-in functions](https://docs.python.org/3/builtins/functions.html) such as `round`, `abs`, `max`, and `min` are also used all the time.

### Task
What does each expression evaluate to?
If an expression causes an error, enter the name of the error.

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
`int()` never rounds.
`int("3.9")` fails because `"3.9"` doesn't look like a whole number.
You can't add a `str` and an `int`.

### Toolbox
```python
int("42")     # 42
float("2.5")  # 2.5
str(7)        # "7"
round(x, 2)   # 2 decimal places
```
Convert between types.

### Terms
- **type conversion**: making a value of one type from a value of another, as `int("42")` does.

## Read the documentation
id: help-docs
type: choose

Calling `help()` on a function shows its **documentation**: how to call it and what it returns.
Try it in the Python shell; `help()` works on any built-in function, and on many other things too.
The same documentation, and much more, is online in the [Python documentation](https://docs.python.org/3/).
Here is part of what `help(round)` shows:

```text
round(number, ndigits=None)
    Round a number to a given precision in decimal digits.

    The return value is an integer if ndigits is omitted or None.
    Otherwise the return value has the same type as the number.
```

### Task
Answer from the documentation above.

### Question
What type does `round(7.654, 2)` return?
- [x] `float`
- [ ] `int`
- [ ] `str`

### Question
What does `help(round)` do?
- [ ] Rounds a number and shows the steps
- [ ] Lists all the arguments `round` was called with
- [x] Shows the documentation of `round`

### Question
What type does `round(7.6)` return?
- [ ] `float`
- [x] `int`
- [ ] `str`

### Hint
In the first line, `ndigits=None` means the second argument may be left out.
Is it left out in `round(7.6)`?

### Toolbox
```python
help(round)
```
Read the documentation of a function.

### Terms
- **documentation**: a description of how to use a function, shown by `help()`.

## Round-off error
id: float-roundoff
type: predict
difficulty: intermediate

A `float` is [stored in binary](https://docs.python.org/3/tutorial/floatingpoint.html), so most decimal fractions, such as 0.1, can only be stored approximately.
Usually the difference is too small to see, but sometimes it shows up in a result: `0.1 * 3` is `0.30000000000000004`.
This is called **round-off error**.

So don't compare floats with `==`.
Round them first, or check that they are close: `abs(a - b) < 0.000001`.

### Task
What does each expression evaluate to?

### Items
```python
0.1 + 0.2 == 0.3
round(0.1 + 0.2, 2)
round(0.1 + 0.2, 2) == 0.3
abs(0.1 + 0.2 - 0.3) < 0.000001
```

### Hint
Is `0.1 + 0.2` exactly `0.3`?
What happens to a tiny difference when you round, or when you only ask whether the difference is small?

### Toolbox
```python
round(total, 2) == 0.3       # round first
abs(total - 0.3) < 0.000001  # or check that they're close
```
Compare floats without `==`.

### Terms
- **round-off error**: a tiny difference between a float and the exact decimal value, because floats are stored in binary.

## Mixed types
id: mixed-types
type: click
difficulty: intermediate

Each operator works only on certain types, so before you evaluate an expression, find the type of each operand:

- `int` and `float` mix freely, and if either one is a `float`, so is the result.
- A `str` works with `+` (another `str`) and `*` (an `int`), but not with other arithmetic.
- To mix a `str` with a number, convert one of them first with `int()`, `float()`, or `str()`.

### Task
Each expression below the assignments is evaluated by itself.
What is the type of the result, or does the expression cause an error?

### Code
```python
m = 6
n = "3"
p = 2.0

{{m + p|1}}
{{n * 2|3}}
{{m - n|2}}
{{int(n) * m|0}}
{{n + str(m)|3}}
{{p * n|2}}
{{m // 4|0}}
{{str(p) + n|3}}
{{m / 3|1}}
{{n + m|2}}
```

### Step
Click every expression whose value is a `float`.

### Step
Click every expression that causes a `TypeError`.

### Step
Click every expression whose value is a `str`.

### Hint
Write down each variable's type first: `m` is an `int`, `n` is a `str`, and `p` is a `float`.
Then ask whether the operator works on those two types.
Which operator always gives a `float`?

### Toolbox
```python
int("3") * 6  # 18: convert first
"3" * 2       # "33": a str times an int repeats it
```
Find each operand's type before you evaluate.

## A whole program
id: whole-program
type: arrange

A complete program usually has [three steps](level:read-compute-print): read the input, compute the results, and print them.
Plan each step before you arrange the lines:

1. What does the user enter, and what type should it be?
2. Which values do you need, and how do you compute them?
3. Which value goes in each line of output?

### Task
A box holds 15 books.
Arrange the lines to make a program that reads a number of books, and prints the number of full boxes, the books left over, and the percent of the books that are in full boxes, with two digits after the decimal point.

### Input
```text
100
```

### Output
```text
Full boxes: 6
Left over: 10
Boxed: 90.00%
```

### Solution
```python
books = int(input())
boxes = books // 15
left = books % 15
percent = boxes * 15 / books * 100
print(f"Full boxes: {boxes}")
print(f"Left over: {left}")
print(f"Boxed: {percent:.2f}%")
```

### Extra
```python
left = books - boxes
percent = boxes / books * 100
```

### Check
```python
# input: 45
...
expect_output("the output for 45 books", "Full boxes: 3\nLeft over: 0\nBoxed: 100.00%\n")
```

### Check
```python
# input: 7
...
expect_output("the output for 7 books", "Full boxes: 0\nLeft over: 7\nBoxed: 0.00%\n")
```

### Wrong
```python
books = int(input())
boxes = books // 15
left = books - boxes
percent = boxes * 15 / books * 100
print(f"Full boxes: {boxes}")
print(f"Left over: {left}")
print(f"Boxed: {percent:.2f}%")
```

### Wrong
```python
books = int(input())
boxes = books // 15
left = books % 15
percent = boxes / books * 100
print(f"Full boxes: {boxes}")
print(f"Left over: {left}")
print(f"Boxed: {percent:.2f}%")
```

### Hint
Work out the answers for 100 books by hand, and compare each line with what you did.
The percent is about the number of *books* in full boxes, not the number of boxes.

### Toolbox
```python
books = int(input())
boxes = books // 15
print(f"Full boxes: {boxes}")
```
Read, compute, and print.
