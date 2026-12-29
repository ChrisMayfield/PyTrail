---
id: func
title: Functions
---

Functions package up a computation so you can use it again by name.

## Parts of a function
id: function-parts
type: click

A **function** is a named block of code that does one job.
You've already called built-in functions such as `print`, `len`, and `round`.
You can also define your own functions.

A **function definition** starts with `def`, the function's *name*, and its **parameters** in parentheses.
Each time the function is called, each *argument* in the call is assigned to the matching parameter, and the *body* runs.
A `return` statement ends the call and sends the *return value* back to the caller.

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
Click the *name* of the function in its definition.

### Step
Click every *parameter*.

### Step
Click every *argument*.

### Step
Click the variable whose value is *returned*.

### Hint
Parameters appear only on the `def` line.
Arguments appear only where the function is called.

### Toolbox
```python
def area(width, height):   # parameters
    return width * height  # return value

room = area(12, 10)        # arguments
```
Parameters in the definition, arguments in the call.

### Terms
- **function**: a named block of code that does one job, and runs when it is called.
- **function definition**: the `def` statement that names a function and gives its parameters and body.
- **parameter**: a variable in a function definition that receives an argument.

## Return or print?
id: return-vs-print
type: predict

`print` and `return` are easy to confuse because both seem to "give back" a value when you try a function in the shell.
They are very different:

- `print` shows a value on the screen.
  The program can't use the printed value afterward.
- `return` sends a value back to the caller, where it can be assigned, compared, or passed to another function.

A function that ends without a `return` statement returns the special value **`None`**.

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
`shout` has no `return` statement.
What does every function return when it doesn't say?

### Toolbox
```python
def shout(word):
    print(word + "!")  # shows it, and returns None

def twice(word):
    return word * 2    # gives it back to the caller
```
Return a value so the caller can use it.

### Terms
- **None**: the value a function returns when it has no return statement.

## Define a function from examples
id: def-double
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
Write a function named `double` that takes one parameter, a number, and returns twice its value.
For example:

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
# >>> double(4)
# 8
def double(n):    # one argument, so one parameter
    return n * 2  # 8 is twice 4
```
Turn examples of calls into a function.

## Follow the calls
id: trace-calls
type: predict

When a function is called, Python jumps to the function's body, runs it, and then goes back to the exact spot of the call, continuing where it left off.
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
Nothing happens until the last line calls `main`.
Each call to `greet` prints one line before returning.
Note that `print` puts a space between its arguments.

### Toolbox
```python
def greet(name):
    print("Hello,", name)  # 3. runs only when called
    return len(name)       # 4. goes back to the call

def main():
    n = greet("Ada")       # 2. jumps to greet; 5. n is 3

main()                     # 1. nothing runs until this call
```
Calls jump into a function and back out.

### Terms
- **flow of control**: the order in which a program's statements run.

## Return a Boolean
id: return-boolean
type: write
forbid: if

A function that answers a yes-or-no question should return `True` or `False`.
You don't need an if statement for that, because a comparison is already `True` or `False`:

```python
def is_adult(age):
    return age >= 18
```

### Task
Without using an if statement, write a function named `is_even` that takes an integer `n` and returns `True` if `n` is even, and `False` otherwise.

### Starter
```python
def is_even(n):
```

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
A comparison is already `True` or `False`, so the function can return it directly, without an if statement.

### Toolbox
```python
def is_even(n):
    return n % 2 == 0
```
Return the result of a condition.

## Functions that work together
id: compose-functions
type: arrange

A function can call other functions that you wrote.
Then each function has one job, and the code for that job is in one place, even if several parts of the program need it.

For a function to use the result of another one, the result must be [returned, not printed](level:return-vs-print).

### Task
A movie ticket costs $8 for anyone under 13, and $12 for everyone else.
Arrange the lines to define two functions:

- `ticket_price` takes a person's age, and returns the price of one ticket.
- `price_for_two` takes the ages of two people, and returns the total price of their tickets.

### Solution
```python
def ticket_price(age):
    if age < 13:
        return 8
    return 12


def price_for_two(age1, age2):
    first = ticket_price(age1)
    second = ticket_price(age2)
    return first + second
```

### Extra
```python
print(first + second)
first = ticket_price(age)
```

### Check
```python
expect("ticket_price(12)", ticket_price(12), 8)
expect("ticket_price(13)", ticket_price(13), 12)
expect("price_for_two(40, 9)", price_for_two(40, 9), 20)
expect("price_for_two(9, 40)", price_for_two(9, 40), 20)
expect("price_for_two(5, 7)", price_for_two(5, 7), 16)
expect("price_for_two(20, 21)", price_for_two(20, 21), 24)
```

### Wrong
```python
def ticket_price(age):
    if age < 13:
        return 8
    return 12
def price_for_two(age1, age2):
    first = ticket_price(age1)
    second = ticket_price(age2)
    print(first + second)
```

### Wrong
```python
def ticket_price(age):
    if age < 13:
        return 8
    return 12
def price_for_two(age1, age2):
    first = ticket_price(age)
    second = ticket_price(age2)
    return first + second
```

### Hint
Decide which function each line belongs to, by looking at the variables in the line.
The body of one function ends where the next `def` begins.

### Toolbox
```python
def ticket_price(age):
    if age < 13:
        return 8
    return 12

def price_for_two(age1, age2):
    return ticket_price(age1) + ticket_price(age2)
```
Use one function's result in another function.

## Local and global
id: local-global
type: click
difficulty: intermediate

A variable assigned inside a function is **local**: it exists only while the function runs, and it is a different variable from any variable with the same name outside the function.
Variables assigned outside any function are **global**.
The **scope** of a variable is the part of the program where it can be used.

A function's return value is lost unless the caller stores it or uses it.

To assign to a global variable inside a function, the function needs a **global statement** first, such as `global score`.
Returning a value is usually better, because a function that changes global variables is harder to understand and to test.

### Task
Look at this program.
One of its statements causes an error.

### Code
```python
{{count|2}} = 10

def reset():
    {{count|3}} = 0
    return {{count|0}}

{{result|2}} = {{reset()|0}}

def to_days(weeks):
    {{days|3}} = weeks * 7
    return {{days|0}}

{{to_days(3)|4}}
{{print(result)|0}}
{{print(count)|1}}
{{print(days)|5}}
```

### Step
Click the statement that prints `10`.

### Step
Click every *global* variable where it is assigned a value.

### Step
Click every *local* variable where it is assigned a value.

### Step
Click the call whose *return value* is lost.

### Step
Click the statement that causes a `NameError`.

### Hint
The `count` inside `reset` is local.
Assigning to it doesn't touch the global `count`.
For the last two steps, ask where the value of `days` goes when `to_days(3)` returns.

### Toolbox
```python
count = 10     # global

def reset():
    count = 0  # local: a different variable

def add_one():
    global count
    count += 1  # changes the global variable
```
Variables assigned in a function are local, unless a global statement names them.

### Terms
- **local variable**: a variable assigned inside a function, which exists only during the call.
- **global variable**: a variable assigned outside of any function.
- **scope**: the part of a program where a variable can be used.
- **global statement**: a statement in a function that makes assignments to a variable change the global one.

## Default values
id: default-values
type: write
require: count=5
forbid: `"*", count=5`, `count=5, mark`

A parameter can have a **default value**, which is used when a call leaves out that argument:

```python
def greet(name, greeting="Hello", end="!"):
    return f"{greeting}, {name}{end}"


greet("Ada")           # "Hello, Ada!"
greet("Ada", "Hi")     # "Hi, Ada!"
greet("Ada", end="?")  # "Hello, Ada?"
```

The last call uses a *keyword argument*, as in [`print` with `sep` and `end`](level:print-sep-end), to skip over `greeting`.
You can give keyword arguments in any order.

Parameters with default values go after the ones without.
By convention, the `=` has no spaces around it, both in the `def` line and in a call.

### Task
Write a function named `banner` that has three parameters, in this order: `text`, `mark` (`"*"` by default), and `count` (`3` by default).
It returns the text with that many marks on each side:

```python
>>> banner("Hi")
"***Hi***"
>>> banner("Hi", "-")
"---Hi---"
```

Then call `banner` to put 5 stars on each side of `"Sale"`, without giving an argument for `mark`, and assign the result to a variable named `sign`.

### Solution
```python
def banner(text, mark="*", count=3):
    return mark * count + text + mark * count


sign = banner("Sale", count=5)
```

### Check
```python
expect('banner("Hi")', banner("Hi"), "***Hi***")
expect('banner("Hi", "-")', banner("Hi", "-"), "---Hi---")
expect('banner("Go", "~", 1)', banner("Go", "~", 1), "~Go~")
expect('banner("Go", count=2)', banner("Go", count=2), "**Go**")
expect("sign", sign, "*****Sale*****")
```

### Wrong
```python
def banner(text, mark="*", count=3):
    return mark * 3 + text + mark * 3


sign = "*****Sale*****"
```

### Wrong
```python
def banner(text, count=3, mark="*"):
    return mark * count + text + mark * count


sign = banner("Sale", count=5)
```

### Hint
In the `def` line, give a default value to the last two parameters.
Multiplying a string by an integer repeats the string.
In the call, name the parameter that isn't getting its default value.

### Toolbox
```python
def banner(text, mark="*", count=3):
    return mark * count + text + mark * count

banner("Hi")           # count and mark get their defaults
banner("Hi", count=5)  # only mark does
```
Give a parameter a default value.

### Terms
- **default value**: the value that a parameter gets when a call leaves out its argument.

## Write a docstring
id: docstring-fill
type: fill

A **docstring** is a string right under the `def` line that documents the function.
The docstring is what `help()` shows.
[Google style](https://google.github.io/styleguide/pyguide.html#38-comments-and-docstrings), a common style for docstrings, describes each parameter under `Args:` and the result under `Returns:`, along with their types.

### Task
Fill in the blanks so the docstring follows Google style.
Both parameters are floats.

### Code
```python
def area(width, height):
    """Compute the area of a rectangle.

    Args:
        ___ (___): The width of the rectangle.
        ___ (___): The height of the rectangle.

    Returns:
        ___: The area of the rectangle.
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
Each line under `Args:` starts with a parameter's name, and then its type in parentheses.
The type under `Returns:` is the type of what the function gives back.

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
id: main-block
type: fill

Test calls at the bottom of a module would run every time another file imports the module.
To run the test calls only when the file itself is run, put them in a **main block**: an if statement that checks how the file is being used.
Python sets the special variable `__name__` to the string `"__main__"` in the file you run, and to the module's name in a file that is imported.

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
- **main block**: an if statement at the bottom of a module whose body runs only when the file itself is run.
