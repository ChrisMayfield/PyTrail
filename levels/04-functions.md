---
id: func
title: Functions and tuples
week: 5
---

Functions package up a computation so you can use it again by name.

## Parts of a function
id: func-anatomy
type: click

A **function definition** starts with `def`, the function's **name**, and its **parameters** in parentheses.
Parameters are the variables that receive the inputs.
A **function call** runs the function; the values in its parentheses are the **arguments**, and each argument is assigned to the matching parameter.
A `return` statement ends the call and sends a value back to the caller, called the **return value**.

Parameters and arguments are easy to mix up, and exam questions use both words, so keep them straight:
parameters are in the **definition**, and arguments are in the **call**.

### Task
Look at this program.

### Code
```python
def {{area|1}}({{width|2}}, {{height|2}}):
    {{result|0}} = {{width|0}} * {{height|0}}
    return {{result|4}}


{{room|0}} = {{area|0}}({{12|3}}, {{10|3}})
print({{room|0}})
```

### Step
Click the **name** of the function in its definition.

### Step
Click every **parameter**.

### Step
Click every **argument**.

### Step
Click the variable whose value is **returned**.

### Hint
Parameters appear only on the `def` line. Arguments appear only where the function is called.

### Toolbox
```python
def area(width, height):     # parameters
    return width * height    # return value

room = area(12, 10)          # arguments
```
Parameters in the definition, arguments in the call.

### Terms
- **function definition**: the `def` statement that names a function and gives its parameters and body.
- **parameter**: a variable in a function definition that receives an argument.
- **argument**: a value passed in a function call.
- **return value**: the value a function sends back with `return`.

## Define a function from examples
id: func-double
type: write
require: def, return

Exam questions often describe a function by showing calls and their results.
Read the examples to find the function's name, how many parameters it has, and what it returns:

```python
>>> half(10)
5.0
>>> half(3)
1.5
```

```python
def half(number):
    return number / 2
```

### Task
Write a function named `double` that takes one parameter, a number, and returns twice its value. For example:

```python
>>> double(4)
8
>>> double(-1)
-2
>>> double(2.5)
5.0
```

### Solution
```python
def double(n):
    return n * 2
```

### Check
```python
expect("double(4)", double(4), 8)
expect("double(-1)", double(-1), -2)
expect("double(2.5)", double(2.5), 5.0)
expect("double(0)", double(0), 0)
```

### Hint
The function needs one parameter (any name will do), and its body is a single `return` statement.

### Toolbox
```python
def double(n):
    return n * 2
```
Define a function that returns a value.

## Return or print?
id: func-print-vs-return
type: predict

`print` and `return` are easy to confuse because both seem to "give back" a value when you try a function in the shell.
They are very different:

- `print` shows a value on the screen. The program can't use it afterward.
- `return` sends a value back to the caller, where it can be assigned, compared, or passed to another function.

A function that ends without a `return` statement returns the special value `None`.

### Task
After this code runs, what is the value of each expression?

### Code
```python
def shout(word):
    print(word + "!")


def twice(word):
    return word * 2


a = shout("hi")
b = twice("hi")
```

### Items
```python
a
b
twice("ab") + "!"
```

### Hint
`shout` has no `return` statement. What does every function return when it doesn't say?

### Toolbox
```python
def twice(word):
    return word * 2    # not print
```
Return a value so the caller can use it.

### Terms
- **None**: the value a function returns when it has no return statement.

## Follow the calls
id: func-trace
type: predict

When a function is called, Python jumps to its body, runs it, and then returns to the exact spot of the call, continuing where it left off.
This is called the **flow of control**.
Defining a function doesn't run it; only calling it does.

### Task
What does this program print?

### Code
```python
def greet(name):
    print("Hello,", name)
    return len(name)


def main():
    print("start")
    n = greet("Ada")
    print("greeted", n, "letters")
    greet("Bo")
    print("end")


main()
```

### Hint
Nothing happens until the last line calls `main`. Each call to `greet` prints one line before returning. Note that `print` puts a space between its arguments.

### Toolbox
```python
def main():
    ...


main()
```
Calls jump into a function and back out.

### Terms
- **flow of control**: the order in which a program's statements run.

## Return a Boolean
id: func-is-even
type: write
forbid: if

A function that answers a yes-or-no question should return `True` or `False`.
You don't need an if statement for that, because a comparison already is `True` or `False`:

```python
def is_adult(age):
    return age >= 18
```

### Task
Without using an if statement, write a function named `is_even` that takes an integer `n` and returns `True` if `n` is even, and `False` otherwise.

### Solution
```python
def is_even(n):
    return n % 2 == 0
```

### Check
```python
expect("is_even(4)", is_even(4), True)
expect("is_even(7)", is_even(7), False)
expect("is_even(0)", is_even(0), True)
expect("is_even(-3)", is_even(-3), False)
```

### Hint
Return the comparison itself: `return n % 2 == ...`

### Toolbox
```python
def is_even(n):
    return n % 2 == 0
```
Return the result of a condition.

## Tuples
id: func-tuples
type: predict

A tuple is like a list that can't be changed.
You can index it, take its length, and loop over it, but assigning to an element, as in `point[0] = 5`, raises a `TypeError`.
Because they can't change, tuples are good for small fixed groups of values, like coordinates.

### Task
After this code runs, what is the value of each expression?

### Code
```python
point = (3, 4)
x, y = point
```

### Items
```python
point[0]
point[-1]
len(point)
x + y
point + (5,)
type(point)
```

### Hint
Tuples are indexed from 0, like lists and strings. `+` on two tuples makes a new, longer tuple.

### Toolbox
```python
point = (3, 4)
x, y = point
point[0]       # 3
```
Make, index, and unpack a tuple.

## Return two values
id: func-tuple
type: write
require: return

A **tuple** groups a fixed number of values, written with commas and usually parentheses: `(3, 4)`.
A function can return several values at once as a tuple, and the caller can **unpack** it into separate variables:

```python
def first_last(word):
    return word[0], word[-1]


start, end = first_last("Dukes")   # start is "D", end is "s"
```

### Task
Write a function named `split_time` that takes a number of seconds and returns a tuple of the whole minutes and the leftover seconds. Then call it with `200`, and unpack the result into variables named `m` and `s`.

### Solution
```python
def split_time(seconds):
    return seconds // 60, seconds % 60


m, s = split_time(200)
```

### Check
```python
expect("split_time(125)", split_time(125), (2, 5))
expect("split_time(60)", split_time(60), (1, 0))
expect("m", m, 3)
expect("s", s, 20)
```

### Hint
Return `seconds // 60, seconds % 60`. When unpacking, put two variable names, separated by a comma, on the left of `=`.

### Toolbox
```python
def split_time(seconds):
    return seconds // 60, seconds % 60


m, s = split_time(200)
```
Return a tuple and unpack it.

### Terms
- **tuple**: a fixed group of values, such as `(3, 4)`.
- **unpack**: assign the values in a tuple to several variables at once, as in `x, y = point`.

## Use a helper function
id: func-helper
type: write
require: square, math.sqrt

Functions can call other functions.
Splitting a problem into small functions, each with one job, makes each piece easy to write and test, and lets you reuse a piece instead of repeating code.
This is called **decomposition**.

### Task
Write a function named `hypotenuse` that takes the two shorter sides `a` and `b` of a right triangle, and returns the length of the long side: the square root of `a` squared plus `b` squared. Call the given `square` function and `math.sqrt` to do it.

### Given
```python
import math


def square(n):
    return n * n
```

### Solution
```python
def hypotenuse(a, b):
    return math.sqrt(square(a) + square(b))
```

### Check
```python
expect("hypotenuse(3, 4)", hypotenuse(3, 4), 5.0)
expect("hypotenuse(5, 12)", hypotenuse(5, 12), 13.0)
expect("hypotenuse(0, 2)", hypotenuse(0, 2), 2.0)
```

### Hint
The body is one line: `return math.sqrt(square(a) + square(b))`.

### Toolbox
```python
def hypotenuse(a, b):
    return math.sqrt(square(a) + square(b))
```
Build a function from smaller ones.

### Terms
- **decomposition**: splitting a problem into smaller functions, each with one job.

## Local and global
id: func-scope
type: predict

A variable assigned inside a function is **local**: it exists only while the function runs, and it is a different variable from any variable with the same name outside.
Variables assigned outside any function are **global**.
The **scope** of a variable is the part of the program where it can be used.

### Task
After this code runs, what is the value of each expression?

### Code
```python
count = 10


def reset():
    count = 0
    return count


result = reset()
```

### Items
```python
result
count
```

### Hint
The `count` inside `reset` is local. Assigning to it doesn't touch the global `count`.

### Toolbox
```python
def reset():
    count = 0      # local: a new variable
```
Variables assigned in a function are local.

### Terms
- **local variable**: a variable assigned inside a function, which exists only during the call.
- **global variable**: a variable assigned outside of any function.
- **scope**: the part of a program where a variable can be used.

## Write a docstring
id: func-docstring
type: fill

A **docstring** is a string right under the `def` line that documents the function.
It is what `help()` shows.
The style used in this course describes each parameter under `Args:` and the result under `Returns:`, along with their types.

### Task
Fill in the two blanks so the docstring follows the course style.

### Code
```python
def area(width, height):
    """Compute the area of a rectangle.

    Args:
        ___ (float): The width of the rectangle.
        height (float): The height of the rectangle.

    ___:
        float: The area of the rectangle.
    """
    return width * height
```

### Solution
```python
def area(width, height):
    """Compute the area of a rectangle.

    Args:
        width (float): The width of the rectangle.
        height (float): The height of the rectangle.

    Returns:
        float: The area of the rectangle.
    """
    return width * height
```

### Hint
The first blank is the name of a parameter. The second section describes what the function gives back.

### Toolbox
```python
def area(width, height):
    """Compute the area of a rectangle.

    Args:
        width (float): The width.
        height (float): The height.

    Returns:
        float: The area.
    """
```
Document a function.

### Terms
- **docstring**: a string at the top of a function (or module) that documents it.

## Test code in a main block
id: func-main
type: fill

Test calls at the bottom of a module would run every time another file imports it.
To run them only when the file itself is run, put them in a **main block**:

```python
if __name__ == "__main__":
    print(double(4))
```

Python sets `__name__` to `"__main__"` in the file you run, and to the module's name in a file that is imported.

### Task
Fill in the blanks to finish the main block.

### Code
```python
def double(n):
    return n * 2


if ___ == ___:
    print(double(4))
```

### Solution
```python
def double(n):
    return n * 2


if __name__ == "__main__":
    print(double(4))
```

### Hint
Both names have two underscores on each side, and the second one is a string.

### Toolbox
```python
if __name__ == "__main__":
    print(double(4))
```
Run test code only when the file itself is run.

### Terms
- **main block**: the `if __name__ == "__main__":` block at the bottom of a module.
