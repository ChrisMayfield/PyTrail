---
id: logic
title: Decisions and logic
---

Boolean expressions and if statements let a program choose what to do.

## Comparison operators
id: boolean-expressions
type: predict
difficulty: intermediate

A **Boolean expression** evaluates to `True` or `False`.
The **comparison operators** are `==`, `!=`, `<`, `<=`, `>`, and `>=`.
Notice that `==` compares two values, while `=` assigns one.

Strings are compared one character at a time, from the left, and the first characters that differ decide:

- Letters compare in alphabetical order, so `"plan" < "plum"`, because `"a"` comes before `"u"`.
- Every uppercase letter comes before every lowercase letter, so `"Zoo" < "apple"`.
- Digits in a string are characters, not numbers, and they come before letters: `"25" < "3"`, because `"2"` comes before `"3"`.
- If one string is the start of the other, the shorter string comes first: `"car" < "cart"`.

### Task
What does each expression evaluate to?

### Items
```python
7 >= 7
3 != 3.0
"pear" < "peach"
"Banana" < "apple"
"10" < "9"
"Art" == "art"
```

### Hint
`3` and `3.0` are different types, but do they have the same value?
In `"pear" < "peach"`, find the first characters that differ.
In `"10" < "9"`, compare the first characters, not the numbers.

### Toolbox
```python
x == y           # equal (not =)
x != y           # not equal
"Zoo" < "apple"  # uppercase before lowercase
```
Compare numbers and strings.

### Terms
- **Boolean expression**: an expression whose value is `True` or `False`.
- **comparison operator**: `==`, `!=`, `<`, `<=`, `>`, or `>=`.

## Logical operators
id: logical-operators
type: predict

The **logical operators** combine Boolean values:

- `a and b` is `True` only when both are `True`.
- `a or b` is `True` when at least one is `True`.
- `not a` flips `True` and `False`.

Python evaluates the comparisons first, then `not`, then `and`, and then `or`.
Use parentheses to change that order, as in arithmetic.

Python also **short-circuits**: it stops as soon as the result is known.
If the left side of `or` is `True`, or the left side of `and` is `False`, the right side is never evaluated.

Short-circuiting can prevent an error.
Below, the division happens only when `n` isn't zero, so it can't raise a `ZeroDivisionError`:

```python
n > 0 and total / n > 50
```

### Task
What does each expression evaluate to?
If an expression causes an error, enter the name of the error.

### Items
```python
3 > 2 and 2 > 5
not 3 > 2 or 1 == 1
True or 1 / 0
5 > 3 or 2 > 4 and False
1 / 0 or True
not (4 < 6 and 6 < 5)
False and 1 / 0
```

### Hint
`not` applies only to the comparison right after it, unless there are parentheses.
`and` goes before `or`.
Python evaluates the left side first, so in each expression with `1 / 0`, does it ever reach the division?

### Toolbox
```python
a and b  # both
a or b   # at least one
not a    # the opposite
```
Combine conditions.

### Terms
- **logical operator**: `and`, `or`, or `not`.
- **short-circuit**: stopping as soon as the result of `and` or `or` is known.

## Even or odd
id: if-even-odd
type: write
require: if, else:

An **if statement** runs a block of code only when its **condition** is `True`.
An `else` block runs when the condition is `False`.
The **body** of each **branch** is indented under a line that ends with a colon:

```python
if temperature > 90:
    advice = "stay inside"
else:
    advice = "go outside"
```

A number is even when its remainder after dividing by 2 is 0.

### Task
Use an if statement with an else branch to assign `"even"` or `"odd"` to a variable named `kind`, depending on the value of `n`.

### Given
```python
n = 7
```

### Solution
```python
if n % 2 == 0:
    kind = "even"
else:
    kind = "odd"
```

### Check
```python
expect("kind", kind, "odd")
```

### Check
```python
n = 10
...
expect("kind", kind, "even")
```

### Check
```python
n = 0
...
expect("kind", kind, "even")
```

### Hint
A number is even when the remainder after dividing it by 2 is 0.
Remember the colons and the indentation.

### Toolbox
```python
if n % 2 == 0:
    kind = "even"
else:
    kind = "odd"
```
Choose between two branches.

### Terms
- **if statement**: a statement that runs its body only when its condition is `True`.
- **condition**: the Boolean expression that decides whether a branch runs.
- **body**: the indented block of code under a line that ends with a colon.
- **branch**: one of the alternative blocks of an if statement.

## Letter grades
id: elif-letter-grade
type: arrange

When there are more than two cases, use `elif` ("else if").
Like `if` and `else`, `elif` is a **keyword**: a word that Python reserves for its own use, so it can't be used as a variable's name.
Python checks the conditions from top to bottom and runs only the *first* branch whose condition is `True`, so the branches are **mutually exclusive**.
That is why the second condition below doesn't need to say `size < 10`:

```python
if size >= 10:
    label = "large"
elif size >= 5:
    label = "medium"
```

### Task
Arrange the lines to assign a letter grade to a variable named `letter`, based on `score`: `"A"` for 90 and above, `"B"` for 80 to 89, `"C"` for 70 to 79, and `"F"` for anything below 70.

### Given
```python
score = 85
```

### Solution
```python
if score >= 90:
    letter = "A"
elif score >= 80:
    letter = "B"
elif score >= 70:
    letter = "C"
else:
    letter = "F"
```

### Extra
```python
if score >= 80:
elif score > 70:
```

### Check
```python
expect("letter", letter, "B")
```

### Check
```python
score = 90
...
expect("letter when score is 90", letter, "A")
```

### Check
```python
score = 79
...
expect("letter when score is 79", letter, "C")
```

### Check
```python
score = 70
...
expect("letter when score is 70", letter, "C")
```

### Check
```python
score = 12
...
expect("letter when score is 12", letter, "F")
```

### Wrong
```python
if score >= 90:
    letter = "A"
if score >= 80:
    letter = "B"
elif score >= 70:
    letter = "C"
else:
    letter = "F"
```

### Wrong
```python
if score >= 90:
    letter = "A"
elif score >= 70:
    letter = "C"
elif score >= 80:
    letter = "B"
else:
    letter = "F"
```

### Wrong
```python
if score >= 90:
    letter = "A"
elif score >= 80:
    letter = "B"
elif score > 70:
    letter = "C"
else:
    letter = "F"
```

### Hint
Follow a score of 95 through your code.
Which conditions are checked, and is `letter` assigned more than once?

### Toolbox
```python
if score >= 90:
    letter = "A"
elif score >= 80:
    letter = "B"
else:
    letter = "C"
```
Choose one of several branches.

### Terms
- **keyword**: a word that Python reserves for its own use, such as `if`, `elif`, or `else`.
- **mutually exclusive**: only one of the branches can run.

## In range
id: chained-comparison
type: write
lines: 1
forbid: if

You can assign the result of a Boolean expression directly to a variable, without an if statement:

```python
is_teen = age >= 13 and age <= 19
```

Python also lets you **chain** comparisons, which reads like math: `13 <= age <= 19`.
Both forms are **inclusive**: 13 and 19 themselves count as teens.

### Task
Without using an if statement, assign to `in_range` a Boolean expression that is `True` when `n` is between 1 and 10, inclusive, and `False` otherwise.

### Given
```python
n = 5
```

### Solution
```python
in_range = 1 <= n <= 10
```

### Check
```python
expect("in_range", in_range, True)
```

### Check
```python
n = 1
...
expect("in_range when n is 1", in_range, True)
```

### Check
```python
n = 10
...
expect("in_range when n is 10", in_range, True)
```

### Check
```python
n = 0
...
expect("in_range when n is 0", in_range, False)
```

### Check
```python
n = 11
...
expect("in_range when n is 11", in_range, False)
```

### Wrong
```python
in_range = 1 < n < 10
```

### Hint
"Inclusive" means 1 and 10 themselves count, so use `<=`.

### Toolbox
```python
in_range = 1 <= n <= 10
```
Store the result of a condition.

### Terms
- **chain**: write comparisons together, as in `13 <= age <= 19`, which means `13 <= age and age <= 19`.
- **inclusive**: including the endpoints, so 13 and 19 count as between 13 and 19.

## From words to conditions
id: rule-to-condition
type: choose

Problems often describe a condition in words.
Translate it one phrase at a time:

- "or less" and "at most" mean `<=`; "under" and "less than" mean `<`.
- "and" means both parts must be `True`; "or" means at least one must be.
- `not` flips a whole condition.
  To flip a condition with `and` or `or`, flip each part and swap `and` with `or`: `not (a and b)` means the same as `not a or not b`.
  These are called **De Morgan's laws**.

### Task
Choose the condition that matches each description.

### Question
Tickets are half price for anyone under 13 or 65 and older.
- [ ] `age < 13 and age >= 65`
- [ ] `age <= 13 or age > 65`
- [x] `age < 13 or age >= 65`

### Question
Which condition means the same as `not (x > 0 and y > 0)`?
- [x] `x <= 0 or y <= 0`
- [ ] `x <= 0 and y <= 0`
- [ ] `x < 0 or y < 0`

### Question
A package ships for free if it weighs 50 pounds or less and travels 1000 miles or less.
- [ ] `weight <= 50 or miles <= 1000`
- [x] `weight <= 50 and miles <= 1000`
- [ ] `weight < 50 and miles < 1000`

### Question
A password is rejected if it is shorter than 8 characters or has no digits.
When is it accepted?
(`has_digit` is `True` when it has a digit.)
- [ ] `len(password) >= 8 or has_digit`
- [ ] `len(password) > 8 and has_digit`
- [x] `len(password) >= 8 and has_digit`

### Hint
Translate each phrase on its own.
To flip a condition with `or`, flip each part and change `or` to `and`.

### Toolbox
```python
age < 13 or age >= 65  # "under 13, or 65 and older"
not (a and b)          # same as: not a or not b
```
Turn words into a condition.

### Terms
- **De Morgan's laws**: `not (a and b)` is `not a or not b`, and `not (a or b)` is `not a and not b`.

## Nested ifs
id: nested-if
type: click

An if statement can go inside the body of another one; it is then **nested**.
The inner condition is checked only when the outer branch runs.
Follow the indentation to see which `else` belongs to which `if`.

### Task
This code runs several times, with different values of `temp` and `raining`.

### Code
```python
if {{temp > 80|2,3}}:
    {{print("hot")|0}}
elif {{temp > 60|3}}:
    if {{raining|3}}:
        {{print("warm and wet")|0}}
    else:
        {{print("warm and dry")|1}}
else:
    {{print("cool")|4}}
{{print("done")|1,4}}
```

### Step
When `temp` is `70` and `raining` is `False`, click every *print statement* that runs.

### Step
When `temp` is `90` and `raining` is `True`, click every *condition* that is checked.

### Step
When `temp` is `75` and `raining` is `True`, click every *condition* that is checked.

### Step
When `temp` is `50` and `raining` is `True`, click every *print statement* that runs.

### Hint
Find the first condition in the outer if statement that is `True`, then look inside that branch only.
The last line isn't inside any branch.

### Toolbox
```python
if outer:
    if inner:
        ...
```
Put a decision inside a decision.

### Terms
- **nested**: placed inside the body of another statement.

## Truthy and falsy
id: truthy-falsy
type: click

A condition doesn't have to be a `bool`.
Python treats some values as `False`, called **falsy**: `False`, any number equal to zero, and anything empty, such as the empty string `""`.
Every other value is **truthy**.
That allows short tests such as:

```python
if name:
    print(f"Hello, {name}!")
else:
    print("Hello, stranger!")
```

With `not`, the test is the other way around: the body runs only when the value is falsy.

```python
if not email:
    print("Email is missing")
```

### Task
Each if statement tests a variable that isn't a `bool`.

### Code
```python
space = " "
zero = 0
false_str = "False"
negative = -1
empty = ""
zero_str = "0"
zero_float = 0.0

if {{space|0}}:
    print(space)
if {{zero|1}}:
    print(zero)
if {{false_str|0}}:
    print(false_str)
if {{negative|0}}:
    print(negative)
if {{empty|1}}:
    print(empty)
if {{zero_str|0}}:
    print(zero_str)
if {{zero_float|1}}:
    print(zero_float)
```

### Step
Click every variable that Python treats as `False`, so that its print statement never runs.

### Hint
Only zeros and empty values are falsy.
A string with a space in it isn't empty, and neither is a string that only looks like a falsy value.

### Toolbox
```python
if name:  # not empty
    ...
```
Falsy: `False`, `0`, `0.0`, `""`, and anything else empty.

### Terms
- **falsy**: treated as `False` in a condition.
- **truthy**: treated as `True` in a condition.

## Common mistakes
id: condition-mistakes
type: choose

Almost everyone makes these mistakes with conditions at first:

- `if x == 1 or 2:` reads like English, but Python sees `(x == 1) or 2`, and `2` by itself is truthy.
  Each side of `or` must be a complete condition: `x == 1 or x == 2`.
- Two separate `if` statements are checked independently, so both can run.
  Use `elif` when only one branch should run.
- `=` assigns and `==` compares.
  `if x = 5:` is a syntax error.
- In an `if`/`elif` chain, only the first branch whose condition is `True` runs, so a broad condition placed first can hide a narrower one after it.
- A Boolean variable is already `True` or `False`, so don't compare it with `==`: write `if found:` instead of `if found == True:`, and `if not found:` instead of `if found == False:`.

### Task
Choose the correct answer to each question.

### Question
When is the problem in `if x = 5:` reported?
- [ ] While the program runs, as a `TypeError`
- [ ] Never; it assigns 5 to `x` and continues
- [x] Before the program runs, as a `SyntaxError`

### Question
Movie tickets cost $8 for seniors (65 and older) and $12 for everyone else 13 and older.
What is `price` after this code runs?

```python
age = 70
if age >= 13:
    price = 12
elif age >= 65:
    price = 8
```
- [ ] `8`
- [x] `12`
- [ ] A `SyntaxError`

### Question
`done` is a Boolean variable.
Which is the best way to write `if done == False:`?
- [x] `if not done:`
- [ ] `if done != True:`
- [ ] `if done = False:`

### Question
What does this code print?

```python
score = 95
if score >= 90:
    print("A")
if score >= 80:
    print("B")
```
- [ ] Only `A`
- [x] `A`, and then `B`
- [ ] Only `B`

### Question
What happens when this code runs?

```python
x = 5
if x == 1 or 2:
    print("yes")
```
- [ ] It prints nothing, because `x` is neither 1 nor 2
- [x] It prints `yes`, because `2` on its own is truthy
- [ ] It raises a `SyntaxError`

### Hint
For the grades, each if statement is checked on its own.
For the tickets, which condition is checked first?
Evaluate `x == 1 or 2` one piece at a time.
A Boolean variable can be a condition all by itself.

### Toolbox
```python
if x == 1 or x == 2:  # full condition on each side
if not done:          # not: done == False
```
Write a complete condition on each side of `or`, and test a Boolean variable directly.
