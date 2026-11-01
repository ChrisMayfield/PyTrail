---
id: values
title: Values and variables
week: 2
---

Every program starts with values and the names that refer to them.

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
- **assignment statement**: a statement like `year = 2026` that makes a variable refer to a value.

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
type(-12)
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

## Update a variable
id: augmented-assignment
type: write
require: +=, *=

A variable can be assigned again, and the new value can depend on the old one.
`points = points + 10` means: take the current value of `points`, add 10, and make `points` refer to the result.
This pattern is so common that Python has a shortcut, called **augmented assignment**:

```python
points += 10   # same as points = points + 10
lives -= 1     # same as lives = lives - 1
price *= 3     # same as price = price * 3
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
Use two statements, in order: one with `+=`, and then one with `*=`.

### Toolbox
```python
count += 1
total -= cost
```
Update a variable based on its old value.

### Terms
- **augmented assignment**: an operator like `+=` that updates a variable using its current value.

## Style rules
id: pep8-style
type: choose

A **PEP** (Python Enhancement Proposal) is a document that describes a feature or a convention for Python.
**PEP 8** is the style guide: rules that make code easier for people to read.
A **linter**, such as `ruff`, is a tool that checks code for these rules. Here are some of the most common ones:

- Names of variables and functions are lowercase, with underscores between words: `total_price`, not `totalPrice`.
- Names of **constants**, values that never change while the program runs, are all uppercase: `MAX_SCORE = 100`.
- Put a space on each side of `=` and of most operators: `x = y + 1`.
- Every module and function has a docstring that says what it does.
- Lines are not too long. PEP 8 says 79 characters, and many projects allow up to 100.

### Task
Answer each question about PEP 8.

### Question
Which line follows PEP 8?
- [ ] `count=count+1`
- [ ] `count =count+ 1`
- [x] `count = count + 1`

### Question
A function works correctly, but a linter reports a problem with it. What kind of problem is it?
- [ ] An error caught before the program runs
- [x] A style violation
- [ ] An error that happens while the program runs

### Question
A program starts with `TAX_RATE = 0.053`. What does the uppercase name tell you?
- [ ] `TAX_RATE` is a function
- [ ] Python won't let the program change `TAX_RATE`
- [x] `TAX_RATE` is a constant, which the program never reassigns

### Question
Which is the best name for a function that finds the average of some numbers?
- [ ] `FindAverage`
- [ ] `findaverage`
- [x] `find_average`

### Question
What does PEP stand for?
- [x] Python Enhancement Proposal
- [ ] Python Error Prevention
- [ ] Program Execution Policy

### Hint
Variable and function names use lowercase and underscores. Operators get a space on each side.

### Toolbox
```python
total_price = price * quantity    # snake_case, spaces around operators
```
Follow PEP 8.

### Terms
- **PEP 8**: the style guide for Python code.
- **snake_case**: lowercase names with underscores between the words, used for variables and functions.
- **linter**: a tool, such as `ruff`, that checks code for style violations and likely mistakes.
- **constant**: a variable whose value never changes while the program runs, named in all uppercase.

## Kinds of errors
id: error-kinds
type: choose

Programs have four kinds of problems, which show up at different times:

- A **syntax error** is caught **before the program runs**.
  Python reads the whole file first, and if a line isn't valid Python (a missing parenthesis, a missing colon), nothing runs at all.
- A **runtime error**, also called an **exception**, happens **while the program runs**, when Python reaches a line it can't carry out.
  The lines before the error have already run. Examples are `NameError`, `TypeError`, and `ValueError`.
- A **style violation** is reported by a linter. The program runs correctly, but it breaks a rule that keeps code readable, such as a missing docstring.
- A **logic error** isn't reported at all. The program runs without a message, but its answer is wrong, as in `area = width + height`.
  You find logic errors by testing: checking the output against answers you worked out yourself.

### Task
For each problem, decide how you would find out about it.

### Question
```python
print("Total:")
print(totl)
```
- [ ] Before the program runs
- [x] While the program runs
- [ ] By a linter, as a style violation
- [ ] Only by noticing the output is wrong

### Question
This line should compute the average of three scores.
```python
average = a + b + c / 3
```
- [ ] Before the program runs
- [ ] While the program runs
- [ ] By a linter, as a style violation
- [x] Only by noticing the output is wrong

### Question
A program that works correctly, but has a variable named `totalPrice`.
- [ ] Before the program runs
- [ ] While the program runs
- [x] By a linter, as a style violation
- [ ] Only by noticing the output is wrong

### Question
```python
print("Hello)
```
- [x] Before the program runs
- [ ] While the program runs
- [ ] By a linter, as a style violation
- [ ] Only by noticing the output is wrong

### Question
This line should compute the whole number of minutes in `seconds`.
```python
minutes = seconds % 60
```
- [ ] Before the program runs
- [ ] While the program runs
- [ ] By a linter, as a style violation
- [x] Only by noticing the output is wrong

### Hint
Ask: is every line valid Python? If so, could something go wrong when one of the lines runs? If not, is the answer right?

### Toolbox
- **Before it runs:** `SyntaxError`
- **While it runs:** `NameError`, `TypeError`, `ValueError`, …
- **Linter:** style violations
- **Wrong answer, no message:** logic error

Four kinds of errors.

### Terms
- **syntax error**: code that isn't valid Python, reported before anything runs.
- **runtime error**: an error that happens while the program runs; also called an exception.
- **style violation**: a problem reported by a linter in code that runs but breaks a style rule.
- **logic error**: a mistake that makes a program give a wrong answer, without any error message.
