# PyTrail: learning objectives

What a student should be able to do after finishing PyTrail.
The levels are based on these objectives.
Most of them come from CS 149, the Python CS1 course at James Madison University, as taught in Fall 2026.
The ones for Chapters 22 to 25 are topics that other CS1 courses teach.
They are grouped by PyTrail's chapters, not by week, since a course may teach the topics in a different order.

## Values, input, and output (Chapters 1–2)

- Assign values to variables, and update them.
- Name the parts of a program, such as a literal, an expression, and an assignment, and the type of a value.
- Put statements in the right order, since each one uses the values that the variables have at that moment.
- Read input with `input()`, and convert it to the type you need.
- Print output with `print()` that matches a required format exactly, using f-strings, format specifiers, and escape sequences.
- Import a standard library module, such as `math`, and use its functions.
- Tell apart errors caught before the code runs (Ex: `SyntaxError`), errors that happen while it runs (Ex: `ValueError`), and style violations.

## Expressions (Chapter 3)

- Predict the type and value of an arithmetic expression that uses `+`, `-`, `*`, `/`, `//`, `%`, and `**`.
- Predict the result of string concatenation, repetition, and indexing a single character.
- Write expressions and f-strings that turn given inputs into a required number or formatted result.
- Convert between types, and explain why a `float` result can have a round-off error.
- Explain why an expression fails, and name the type of error.
- Use `help()` to read the documentation of a built-in function.

## Decisions (Chapter 4)

- Predict the value of a Boolean expression that uses comparison operators, `and`, `or`, and `not`, including precedence and short-circuiting.
- Trace and write `if`, `elif`, and `else` statements, including nested ones, and say which branch runs.
- Identify which values Python treats as true or false in a condition.
- Turn a rule in words into a condition, and find common mistakes in one.

## Functions and tuples (Chapters 5–6)

- Define and call functions with parameters, arguments, and return values.
- Trace how control passes from a call into a function and back.
- Give a parameter a default value, and call a function with keyword arguments.
- Divide a problem into functions that use each other's results.
- Explain the difference between local and global scope.
- Write a docstring that describes a function's arguments and return value.
- Try out a function in an `if __name__ == "__main__":` block.
- Group a small, fixed set of values in a tuple, such as an `(x, y)` point, and say why the tuple can't change.
- Pack values into a tuple, and unpack a tuple into variables.
- Return several values from a function.

## Lists and for loops (Chapters 7–8)

- Trace and write a `for` loop over the values of a list, or over a `range()` with one, two, or three arguments.
- Predict how many times a loop runs, and what it produces.
- Choose between looping over values and looping over indexes, and loop over two lists together.
- Put the steps of a solution in order, and decide which ones go inside a loop or an `if` statement.
  (Later chapters practice this too.)
- Use a loop to accumulate a total, find a maximum or minimum, remember when something first happened, or filter values into a new list.
- Use built-in functions for common tasks with a list, such as `sum()`, `max()`, and `sorted()`.
- Change a list in place with `append()`, `insert()`, `pop()`, `remove()`, `sort()`, and index assignment, and say what each one returns.
- Explain when two variables refer to the same list, and copy a list before changing it.

## Type hints and testing (Chapters 9–10)

- Add type hints to a function's parameters and return value, and recognize calls that don't match them.
- Return `None` when there is no answer, and check for `None` before using a value.
- Write tests that check a function with ordinary inputs and edge cases.
- Predict which tests fail, and choose inputs that make every line of a function run.
- Import a function from another module to test the function.
- Test that a function doesn't change the list it was given.

## Strings and counting (Chapters 11–12)

- Trace and write a `for` loop over the characters of a string, by value or by index, to count, search, or build a new string.
- Use string methods that test a character, such as `isalpha()` and `isspace()`.
- Compare neighboring characters without going past the end of the string.
- Convert between characters and their codes with `ord()` and `chr()`.
- Create a dictionary, and set, get, and update its values by key.
- Use a dictionary to count or tally values, checking whether a key is present first.
- Go through data twice when a decision depends on the finished counts.
- Say what happens when a key is missing.

## While loops and sets (Chapters 13–14)

- Trace and write a `while` loop for a job with an unknown number of repetitions, such as validating input or waiting for a random event.
- Identify a loop's initialization, condition, and update, and use them to explain whether it ends.
- Recognize when a `for` loop is a better choice than a `while` loop.
- Use `break` and `continue`, and trace a loop that has them.
- Use the `random` module, and set a seed to get the same numbers each time.
- Create a set, and test membership with `in`.
- Use a set to remove duplicates, or to track what has already been seen.
- Combine two sets with union, intersection, and difference, and tell apart operations that change a set and ones that make a new set.
- Predict whether two containers are equal, and choose the container that fits a job.

## Strings, lists, and files (Chapters 15–16)

- Slice a string or list, with or without a start, stop, and step.
- Use string methods such as `split()`, `strip()`, `join()`, `startswith()`, `upper()`, and `lower()` to take text apart and transform it.
- Tell apart a function call and a method call.
- Explain why a string method returns a new string instead of changing the original.
- Predict what happens to a list when a function changes it in place.
- Read a text file one line at a time, using a `with` statement.
- Write lines to a new file, and append lines to an existing one.
- Choose the mode for opening a file, and say what happens to a file that already exists.

## Errors and exceptions (Chapter 17)

- Handle an exception with a `try` statement, such as when a file is missing or its data has mistakes.
- Predict which lines run when an exception is raised, and when none is, with several `except` blocks or a `finally`.
- Raise an exception when an argument makes no sense, and test that a function raises one.

## Dictionaries and comprehensions (Chapters 18–19)

- Compare looking up a key in a dictionary with testing membership in a set.
- Use dictionary methods such as `get()`, `keys()`, `values()`, and `items()`.
- Add, replace, and remove a dictionary's entries.
- Loop over a dictionary's keys, values, or items to group and summarize data, or use a `Counter` or `defaultdict`.
- Find the key with the largest value.
- Read and write basic list, set, and dictionary comprehensions.
- Rewrite a short accumulator loop as a comprehension, and say when a loop is clearer.
- Choose between two values with a conditional expression.
- Ask a question about a whole collection with `any()` and `all()`.

## Grids and nested loops (Chapter 20)

- Store rows and columns in a list of lists, and process them with nested loops.
- Predict how many times the body of a nested loop runs.
- Use a nested loop to visit every pair of elements once.
- Change a cell of a grid, and make a grid whose rows are separate lists.

## Working with data (Chapter 21)

- Navigate lists of dictionaries, dictionaries of lists, and similar combinations, and say the type at each step of an expression such as `data[2]["scores"][0]`.
- Read data from JSON and CSV files, and explain how the two formats differ.
- Given a description of how data is structured, write code to filter it and compute a result.
- Combine two lists of records that have a value in common.

## Classes and objects (Chapter 22)

- Identify the parts of a class, and tell apart a class, an object, an attribute, and a method.
- Write a class with an `__init__` method and other methods, and use its objects.
- Predict what happens when two variables refer to the same object.
- Choose how objects are printed and compared, with `__str__` and `__eq__`.
- Find and fix common mistakes in a class, such as a missing `self`.
- Search a list of objects by their attributes.
- Use a named tuple for a simple object that doesn't change.

## Inheritance (Chapter 23)

- Choose between a subclass (*is-a*) and an attribute (*has-a*).
- Predict what a subclass inherits from its superclass, and which version of a method runs.
- Write a subclass that sets its own attributes, or overrides a method, with the help of `super()`.
- Predict what a loop does with objects of different subclasses.

## Functions as objects (Chapter 24)

- Tell apart a function and a call to that function, and pass a function as an argument.
- Sort a list, or find its smallest or largest element, by the value that a key function returns.
- Write a short function as a lambda expression, and say when `def` or a comprehension is better.
- Predict the result of `map()` and `filter()`.
- Find the few largest values in a dictionary.

## Recursion (Chapter 25)

- Identify the base case and the recursive call of a recursive function.
- Trace a recursive function, including the code that runs after a recursive call returns.
- Write a recursive function that works with an integer, a string, or a list.
- Find and fix a mistake that causes a `RecursionError` or a wrong result.
- Use recursion to go through lists that are nested to any depth.
- Choose between a loop and recursion.

## Larger programs (the labs)

- Choose the right tools for a problem that doesn't say which ones to use.
- Write a program as several functions or classes that use each other, and test each one before going on to the next.
- Write tests for the cases that the given tests leave out.
- Test how a method changes an object, not only what the method returns.

## Not covered

These were objectives of the course too, but the app can't practice them or leaves them to a project:

- Using the command line, `ssh`, `git`, or a professional editor.
  (The [IDE](ide.md) has an editor, a debugger, and a test runner, which the labs use, but no level is about them.)
- Planning, documenting, and presenting a larger program of your own.
  (The [labs](labs.md) are larger programs, but their instructions say which functions to write.)
- Reflecting on how you learn, and on how you use AI.
