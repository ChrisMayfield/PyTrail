---
id: values
title: Values and variables
week: 2
---

Every program starts with values, the names that refer to them, and getting data in and out.

## Store a value
id: assign-variable
type: write
lines: 1

A **variable** is a name that refers to a **value**.
An **assignment statement** makes the name on the left refer to the value on the right:

```python
year = 2026
```

The `=` sign does not mean "is equal to" the way it does in math.
Read it as "gets": *`year` gets 2026*.
Python computes the right side first, and then makes the name on the left refer to the result.

### Task
Write an assignment statement that makes the variable `x` refer to the value `123`.

### Solution
```python
x = 123
```

### Check
```python
expect("x", x, 123)
```

### Hint
The variable goes on the left of `=`, and the value goes on the right.

### Toolbox
```python
x = 123
```
Assign a value to a variable.

### Terms
- **variable**: a name that refers to a value.
- **assignment statement**: a statement like `x = 123` that makes a variable refer to a value.

## Types of values
id: value-types
type: predict

Every value has a **type**, which decides what you can do with it.
The four basic types are:

| Type | Stands for | Examples |
| --- | --- | --- |
| `int` | integer | `42`, `-7`, `0` |
| `float` | floating-point number | `3.14`, `-0.5`, `2.0` |
| `str` | string (text) | `"hello"`, `'42'`, `""` |
| `bool` | Boolean | `True`, `False` |

The quotes are what make a value a string: `42` is an `int`, but `"42"` is a `str`.
The built-in function `type()` tells you the type of a value.

### Task
What does each expression evaluate to? Python shows a type as `<class 'int'>`; typing just `int` is fine.

### Items
```python
type(3)
type(3.0)
type("3")
type(True)
type("True")
type(-7)
```

### Hint
Look for quotes first: anything in quotes is a string. Then look for a decimal point.

### Toolbox
```python
type(3.0)   # <class 'float'>
```
Find out the type of any value.

### Terms
- **type**: the kind of a value, such as `int`, `float`, `str`, or `bool`.
- **string**: a sequence of characters in quotes, of type `str`.

## Read a number
id: read-int
type: write
lines: 1
require: input, int

The built-in function `input()` waits for the user to type a line, and then **returns** what they typed as a string.
To do arithmetic with the input, convert the string with `int()` or `float()`:

```python
text = input("How old are you? ")   # "19" (a str)
age = int(text)                     # 19 (an int)
```

`input` and `int` are **function calls**.
The value inside the parentheses is the **argument**, and the value the function gives back is its **return value**.
You can pass the return value of one call directly as the argument of another: `int(input())`.

### Task
Write one statement that reads a line of input, converts it to an integer, and assigns the result to a variable named `age`.

### Input
```text
42
```

### Solution
```python
age = int(input())
```

### Check
```python
expect("age", age, 42)
```

### Hint
Put the call to `input()` inside the parentheses of `int()`.

### Toolbox
```python
age = int(input("Age? "))
```
Read a whole number from the user.

### Terms
- **function call**: running a function by writing its name followed by parentheses, such as `input()`.
- **argument**: a value passed to a function inside the parentheses of a call.
- **return value**: the value a function call gives back, which you can assign or use in an expression.

## Print with an f-string
id: fstring-hello
type: write
lines: 1
require: f"|f'

An **f-string** is a string with the letter `f` in front of the quote.
Inside it, any expression in curly braces, called a **placeholder**, is replaced by its value:

```python
city = "Harrisonburg"
print(f"Welcome to {city}!")   # Welcome to Harrisonburg!
```

An f-string is usually easier to read than gluing strings together with `+`, and it works for numbers too, without converting them to strings first.

### Task
Print the greeting `Hello, Ada!`, using an f-string with the variable `name` so that it works for any name.

### Given
```python
name = "Ada"
```

### Output
```text
Hello, Ada!
```

### Solution
```python
print(f"Hello, {name}!")
```

### Check
```python
name = "Grace"
...
expect("the output", printed(), "Hello, Grace!\n")
```

### Hint
Start with `print(f"Hello, ` and put `name` in curly braces.

### Toolbox
```python
print(f"Hello, {name}!")
```
Put the values of variables into a string.

### Terms
- **f-string**: a string with `f` before the quote, whose `{placeholders}` are replaced by values.

## Update a variable
id: augmented-assignment
type: write
require: +=, *=

A variable can be assigned again, and the new value can depend on the old one.
`score = score + 5` means: take the current value of `score`, add 5, and make `score` refer to the result.
This pattern is so common that Python has a shortcut, called **augmented assignment**:

```python
score += 5     # same as score = score + 5
lives -= 1     # same as lives = lives - 1
price *= 2     # same as price = price * 2
```

### Task
Using augmented assignment, add 5 to `score`, and then double it.

### Given
```python
score = 10
```

### Solution
```python
score += 5
score *= 2
```

### Check
```python
expect("score", score, 30)
```

### Check
```python
score = 0
...
expect("score when it starts at 0", score, 10)
```

### Hint
Two lines: `score += 5`, then `score *= 2`.

### Toolbox
```python
count += 1
total -= cost
```
Update a variable based on its old value.

### Terms
- **augmented assignment**: an operator like `+=` that updates a variable using its current value.

## Print several values
id: print-sep-end
type: predict

`print()` can take several arguments. It shows them separated by spaces, and then ends the line.
Two **keyword arguments** change this behavior: `sep` sets what goes between the values, and `end` sets what goes at the end instead of a newline.

```python
print("a", "b", sep="-")   # a-b
print("no newline", end="")
```

### Task
What does this program print?

### Code
```python
name = "Ada"
age = 36
print(name, age)
print(name, age, sep=", ")
print("Hello", end="")
print("!")
print("a" + "b", "c")
```

### Hint
`end=""` means the next print continues on the same line. `+` joins strings with no space, but the comma between arguments adds one.

### Toolbox
```python
print(a, b)              # a b
print(a, b, sep=", ")    # a, b
print(a, end="")         # no newline
```
Control how print separates and ends.

### Terms
- **keyword argument**: an argument passed by name, such as `sep=", "` in a call to `print`.

## Use a module
id: import-math
type: write
require: import math, math.sqrt

A **module** is a file of Python code that other programs can use.
The **standard library** comes with Python and includes many modules, such as `math` and `random`.
To use a module, **import** it at the top of your program, and then use **dot notation** to reach what is inside it:

```python
import math

area = math.pi * 3 ** 2
```

### Task
Import the `math` module. Then use its `sqrt` function to assign the square root of `n` to a variable named `root`.

### Given
```python
n = 49
```

### Solution
```python
import math

root = math.sqrt(n)
```

### Check
```python
expect("root", root, 7.0)
```

### Check
```python
n = 2.25
...
expect("root", root, 1.5)
```

### Hint
After `import math`, the function is called `math.sqrt`, and `n` is its argument.

### Toolbox
```python
import math

root = math.sqrt(n)
```
Import a module and call one of its functions.

### Terms
- **module**: a file of Python code, such as `math`, that other programs can import.
- **import**: a statement that loads a module so your program can use it.
- **dot notation**: `module.name`, which reaches a function or value inside a module.

## Style rules
id: pep8-style
type: choose

A **PEP** (Python Enhancement Proposal) is a document that describes a feature or a convention for Python.
**PEP 8** is the style guide: rules that make code easier for people to read.
The course uses `ruff` to check these rules, along with rules for docstrings. Here are some of the most common rules:

- Names of variables and functions are lowercase, with underscores between words: `total_price`, not `totalPrice`.
- Put a space on each side of `=` and of most operators: `x = y + 1`.
- Every module and function has a docstring that says what it does.
- Lines are no longer than the limit (100 characters in this course's `ruff` settings; PEP 8 itself says 79).

### Task
Choose the answer that follows the course's style rules.

### Question
Which is the best name for a variable that holds a total price?
- [x] `total_price`
- [ ] `TotalPrice`
- [ ] `totalprice`

### Question
Which line follows PEP 8?
- [ ] `count=count+1`
- [x] `count = count + 1`
- [ ] `count =count+ 1`

### Question
What does PEP stand for?
- [ ] Python Error Prevention
- [x] Python Enhancement Proposal
- [ ] Program Execution Policy

### Question
A function works correctly, but `ruff` reports a problem with it. What kind of problem is it?
- [ ] An error caught before the program runs
- [ ] An error that happens while the program runs
- [x] A style violation

### Hint
Variable names use lowercase and underscores. Operators get a space on each side.

### Toolbox
```python
total_price = price * quantity    # snake_case, spaces around operators
```
Follow PEP 8.

### Terms
- **PEP 8**: the style guide for Python code.
- **snake_case**: lowercase names with underscores between the words, used for variables and functions.

## Kinds of errors
id: error-kinds
type: choose

Python reports three kinds of problems, at different times:

- A **syntax error** is caught **before the program runs**.
  Python reads the whole file first, and if a line isn't valid Python (a missing parenthesis, a missing colon), nothing runs at all.
- A **runtime error**, also called an **exception**, happens **while the program runs**, when Python reaches a line it can't carry out.
  The lines before the error have already run. Examples are `NameError`, `TypeError`, and `ValueError`.
- A **style violation** is reported by `ruff`. The program runs correctly, but it breaks a rule that keeps code readable, such as a missing docstring.

### Task
For each problem, decide when it is reported.

### Question
```python
print("Hello"
```
- [x] Before the program runs
- [ ] While the program runs
- [ ] By ruff, as a style violation

### Question
```python
number = int("ten")
```
- [ ] Before the program runs
- [x] While the program runs
- [ ] By ruff, as a style violation

### Question
A function that works correctly but has no docstring.
- [ ] Before the program runs
- [ ] While the program runs
- [x] By ruff, as a style violation

### Question
```python
print("Total:")
print(totl)
```
- [ ] Before the program runs
- [x] While the program runs
- [ ] By ruff, as a style violation

### Hint
Ask: is every line valid Python? If so, could something go wrong when one of the lines runs?

### Toolbox
- **Before it runs:** `SyntaxError`
- **While it runs:** `NameError`, `TypeError`, `ValueError`, …
- **ruff:** style violations

Three kinds of errors.

### Terms
- **syntax error**: code that isn't valid Python, reported before anything runs.
- **runtime error**: an error that happens while the program runs; also called an exception.
- **style violation**: a problem reported by `ruff` in code that runs but breaks a style rule.
