---
id: io
title: Input, output, and modules
---

Programs read input from the user, print output, and use code from modules.

## Read a number
id: read-int
type: write
lines: 1
require: input, int

The built-in function `input()` waits for the user to type a line, and then *returns* what they typed as a string.
To do arithmetic with the input, convert the string with `int()` or `float()`:

```python
text = input("How tall are you? ")  # "1.8" (a str)
height = float(text)                # 1.8 (a float)
```

`input` and `int` are **function calls**.
The value inside the parentheses is the **argument**, and the value the function gives back is its **return value**.
You can pass the return value of one call directly as the argument of another, without a variable in between: `print(input())` prints whatever the user typed.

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
print(f"Welcome to {city}!")  # Welcome to Harrisonburg!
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
expect_output("the output", "Hello, Grace!\n")
```

### Hint
Put `f` just before the opening quote.
Where the name should appear, put the variable in curly braces.

### Toolbox
```python
print(f"Hello, {name}!")
```
Put the values of variables into a string.

### Terms
- **f-string**: a string with `f` before the quote, whose `{placeholders}` are replaced by values.
- **placeholder**: an expression in curly braces in an f-string, replaced by its value.

## Print several values
id: print-sep-end
type: predict

`print()` can take several arguments.
It shows them separated by spaces, and then ends the line.
Two **keyword arguments** change this behavior: `sep` sets what goes between the values, and `end` sets what goes at the end, in place of ending the line.

```python
print("a", "b", sep="-")  # a-b
print("same line", end="")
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
`end=""` means the next print continues on the same line.
`+` joins strings with no space, but the comma between arguments adds one.

### Toolbox
```python
print(a, b)            # a b
print(a, b, sep=", ")  # a, b
print(a, end="")       # stays on the same line
```
Control how print separates and ends.

### Terms
- **keyword argument**: an argument passed by name, such as `sep=", "` in a call to `print`.

## Escape sequences
id: escape-sequences
type: predict

Some characters can't be typed directly inside a string, so they're written with a backslash.
A backslash and the character after it make an **escape sequence**:

- `\n` is a **newline**, which starts a new line.
- `\t` is a **tab**, which lines text up in columns.
- `\"` and `\'` are quotes that don't end the string.
- `\\` is a single backslash.

Each escape sequence is one character, even though it takes two to type.
Another way to put quotes in a string is to use the other kind of quote around it: `'Say "cheese"'`.

### Task
What does this program print?
To type a tab, use the **Copy a tab** button, and paste it.

### Code
```python
print("Line 1\nLine 2")
print("She said \"yes\"")
print('It\'s here')
print("C:\\new")
print("Ada\t95")
print(len("\n"))
```

### Hint
A backslash and the character after it are one character.
`\\` is how you write one backslash, so the `n` after it is just an `n`.

### Toolbox
```python
print("Line 1\nLine 2")  # \n starts a new line
print("Say \"cheese\"")  # \" is a quote inside the string
```
Write special characters in a string.

### Terms
- **escape sequence**: a backslash and a character, such as `\n`, that stand for one special character.
- **newline**: the character `\n`, which ends a line.
- **tab**: the character `\t`, which moves to the next tab stop.

## Format a price
id: format-price
type: write
lines: 1
require: f"|f', .2f

In a placeholder, a colon starts a **format specifier**, which controls how the value is shown.
`.2f` means "as a `float` with exactly 2 digits after the decimal point," rounding if needed:

```python
pi = 3.14159
print(f"Pi is about {pi:.2f}")  # Pi is about 3.14
```

### Task
Print `Total: $` followed by the value of `price` with exactly two digits after the decimal point.
Use an f-string.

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
expect_output("the output", "Total: $20.00\n")
```

### Hint
The `$` is ordinary text, outside the curly braces.
The format specifier goes inside the braces, after the variable and a colon.

### Toolbox
```python
print(f"Total: ${price:.2f}")
```
Show a number with two decimal places.

### Terms
- **format specifier**: the part of a placeholder after a colon, such as `:.2f`, that controls how a value is shown.

## More format specifiers
id: format-specifiers
type: choose

`.2f` is only one of [many format specifiers](https://docs.python.org/3/library/string.html#format-specification-mini-language).
Here are a few more:

- `.1f` or `.0f`: one or zero digits after the decimal point, rounding if needed.
- `,`: a comma between each group of thousands, as in `{population:,}`.
- `d`: an integer.
  A width before it pads the number to that many characters, with zeros if the width starts with `0`: `{hour:02d}`.
- `<` and `>`: a width after `<` lines the value up on the left, and after `>` on the right, which keeps a column of numbers tidy: `{name:<10}`, `{total:>7.1f}`.
  Without them, strings line up on the left and numbers on the right.

### Task
Choose the answer to each question.

### Question
`day = 7`.
Which placeholder shows `007`?
- [ ] `{day:3d}`
- [x] `{day:03d}`
- [ ] `{day:.3f}`

### Question
`x = 3.7`.
What does `f"{x:.0f}"` show?
- [ ] `3`
- [ ] `3.7`
- [x] `4`

### Question
`n = 1234567`.
Which placeholder shows `1,234,567`?
- [x] `{n:,}`
- [ ] `{n:.2f}`
- [ ] `{n:07d}`

### Question
`x = 3.14159`.
What does `f"{x:.1f}"` show?
- [ ] `3.14`
- [x] `3.1`
- [ ] `3.2`

### Question
Which placeholder shows `price` on the right of a column 8 characters wide, with 2 digits after the decimal point?
- [ ] `{price:<8.2f}`
- [ ] `{price:.8f}`
- [x] `{price:>8.2f}`

### Hint
The number after the dot is how many digits come after the decimal point.
A `0` at the start of a width pads with zeros instead of spaces, and `<` or `>` before a width says which side the value goes on.

### Toolbox
```python
f"{x:.1f}"    # 3.1
f"{n:,}"      # 1,234,567
f"{day:03d}"  # 007
f"{x:>6.2f}"  # "  3.14"
```
Format numbers in an f-string.

## Use a module
id: import-math
type: write
require: import math, math.sqrt

A **module** is a file of Python code that other programs can use.
The **[standard library](https://docs.python.org/3/library/)** comes with Python and includes [many modules](https://docs.python.org/3/py-modindex.html), such as [`math`](https://docs.python.org/3/library/math.html) and [`random`](https://docs.python.org/3/library/random.html).
To use a module, **import** it at the top of your program, and then use **dot notation** to reach what is inside it:

```python
import math

area = math.pi * 3 ** 2
```

### Task
Import the `math` module.
Then use its `sqrt` function to assign the square root of `n` to a variable named `root`.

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
After the import, reach the function with dot notation: the module's name, a dot, and the function's name.
`n` is its argument.

### Toolbox
```python
import math

root = math.sqrt(n)
```
Import a module and call one of its functions.

### Terms
- **module**: a file of Python code, such as `math`, that other programs can import.
- **standard library**: the modules that come with Python, such as `math` and `random`.
- **import**: a statement that loads a module so your program can use it.
- **dot notation**: `module.name`, which reaches a function or value inside a module.

## Read, compute, and print
id: read-compute-print
type: arrange

Many programs have the same three steps: read the input, compute the results, and print them.
Each step uses values from the step before, so the order matters.
A line that uses a variable before any value is assigned to it causes a `NameError`.

The order of the input matters too.
When a program reads more than one value, the first call to `input()` returns the first line that the user enters, the second call returns the second line, and so on.

### Task
Arrange the lines to make a program that finds the total cost of some tickets.
The user enters the price of one ticket, such as `12.50`, and then the number of tickets.

### Input
```text
12.50
3
```

### Solution
```python
price = float(input("Price? "))
count = int(input("Tickets? "))
total = price * count
print(f"Total: ${total:.2f}")
```

### Extra
```python
count = input("Tickets? ")
price = int(input("Price? "))
```

### Check
```python
expect_output("the output for 3 tickets at 12.50", "Price? Tickets? Total: $37.50\n")
```

### Check
```python
# input: 8
# input: 10
...
expect_output("the output for 10 tickets at 8", "Price? Tickets? Total: $80.00\n")
```

### Wrong
```python
price = float(input("Price? "))
count = input("Tickets? ")
total = price * count
print(f"Total: ${total:.2f}")
```

### Wrong
```python
price = int(input("Price? "))
count = int(input("Tickets? "))
total = price * count
print(f"Total: ${total:.2f}")
```

### Hint
Start with the first thing that the user enters.
What type does `count` need to be for the multiplication to work?

### Toolbox
```python
price = float(input("Price? "))  # read
total = price * 2                # compute
print(f"Total: ${total:.2f}")    # print
```
Read the input, compute the result, and print it.
