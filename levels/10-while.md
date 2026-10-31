---
id: while
title: While loops and random numbers
week: 9
---

A while loop repeats as long as a condition is true, for when you don't know in advance how many times.

## Three parts of a loop
id: while-parts
type: click

A **while loop** runs its body again and again, as long as its condition is `True`.
Every while loop needs three parts:

1. **Initialization**: give the loop variable its first value, before the loop.
2. **Condition**: the test at the top, checked before each iteration.
3. **Update**: change the loop variable in the body, so the condition eventually becomes `False`.

Forget the update, and the condition never changes: an **infinite loop**.

### Task
Look at this loop.

### Code
```python
{{count = 3|1}}
while {{count > 0|2}}:
    {{print(count)|0}}
    {{count = count - 1|3}}
{{print("Liftoff!")|0}}
```

### Step
Click the **initialization**.

### Step
Click the **condition**.

### Step
Click the **update**.

### Hint
The initialization comes before the loop. The update is the line in the body that changes `count`.

### Toolbox
```python
count = 3              # initialization
while count > 0:       # condition
    print(count)
    count = count - 1  # update
```
The three parts of a while loop.

### Terms
- **while loop**: a loop that repeats its body as long as its condition is true.
- **initialization**: setting a loop variable's first value, before the loop.
- **update**: changing the loop variable in the body, so the loop can end.
- **infinite loop**: a loop whose condition never becomes false, so it never stops.

## Trace a while loop
id: while-trace
type: predict

A while loop is the right tool when you can't tell in advance how many times it will run.
This loop follows a famous rule: halve an even number, and triple an odd number and add 1, until you reach 1.
Nobody knows a formula for how many steps it takes; you just have to run it.

### Task
What does this program print? Trace it with a table of `n` and `steps`.

### Code
```python
n = 6
steps = 0
while n != 1:
    if n % 2 == 0:
        n = n // 2
    else:
        n = 3 * n + 1
    steps += 1
print(steps)
```

### Hint
6 is even, so `n` becomes 3. Then 3 is odd, so `n` becomes 10. Keep going until `n` is 1, counting the steps.

### Toolbox
```python
while n != 1:
    ...
```
Repeat until a condition is met.

## Ask until valid
id: while-validate
type: write
require: while, input

A common use of a while loop is **input validation**: keep asking until the user types something acceptable.
Read once before the loop (initialization), test it in the condition, and read again in the body (update):

```python
answer = input("yes or no? ")
while answer != "yes" and answer != "no":
    answer = input("yes or no? ")
```

### Task
Read an integer from the user with `input()`. While it isn't positive (greater than 0), read another one. When the loop ends, the positive number should be in a variable named `n`.

### Input
```text
-5
0
7
```

### Solution
```python
n = int(input())
while n <= 0:
    n = int(input())
```

### Check
```python
expect("n", n, 7)
```

### Check
```python
# input: 3
...
expect("n when the user types 3", n, 3)
```

### Check
```python
# input: -1
# input: -1
# input: -1
# input: 12
...
expect("n when the user types -1, -1, -1, 12", n, 12)
```

### Hint
Call `int(input())` once before the loop and once inside it. The condition is `n <= 0`.

### Toolbox
```python
n = int(input())
while n <= 0:
    n = int(input())
```
Ask until the input is valid.

### Terms
- **input validation**: checking that input is acceptable, and asking again until it is.

## Random numbers
id: while-random
type: write
require: import random, randint, choice

The `random` module makes random choices:

- `random.randint(a, b)` returns a random integer from `a` to `b`, **including** both `a` and `b` (unlike `range`).
- `random.choice(items)` returns a random element of a list.
- `random.seed(149)` makes the "random" numbers come out the same every run, which helps when testing.

### Task
Import the `random` module. Assign to `roll` a random integer from 1 to 6, and assign to `color` a random element of the list `colors`.

### Given
```python
colors = ["red", "green", "blue"]
```

### Solution
```python
import random

roll = random.randint(1, 6)
color = random.choice(colors)
```

### Check
```python
expect("roll is from 1 to 6", 1 <= roll <= 6, True)
expect("type(roll)", type(roll), int)
expect("color is one of the colors", color in colors, True)
```

### Check
```python
import random
random.seed(2)
colors = ["just one"]
...
expect("roll is from 1 to 6", 1 <= roll <= 6, True)
expect("color", color, "just one")
```

### Hint
`random.randint(1, 6)` includes both 1 and 6. `random.choice` takes the list as its argument.

### Toolbox
```python
import random

roll = random.randint(1, 6)
color = random.choice(colors)
```
Make a random choice.

### Terms
- **inclusive range**: a range that includes both endpoints, as `randint(1, 6)` can return 1 or 6.

## Roll until six
id: while-six
type: write
require: while, randint

A random event is a classic reason for a while loop: you can't know how many tries it will take.

### Task
Import `random` and roll a die with `random.randint(1, 6)`, storing the result in `die`. Keep rolling until it shows a 6, and count every roll (including the first and the last) in a variable named `rolls`.

### Solution
```python
import random

die = random.randint(1, 6)
rolls = 1
while die != 6:
    die = random.randint(1, 6)
    rolls += 1
```

### Check
```python
import random
random.seed(1)
...
expect("die", die, 6)
random.seed(1)
count = 1
while random.randint(1, 6) != 6:
    count += 1
expect("rolls", rolls, count)
```

### Check
```python
import random
random.seed(9)
...
random.seed(9)
count = 1
while random.randint(1, 6) != 6:
    count += 1
expect("rolls", rolls, count)
```

### Hint
Roll once before the loop and set `rolls = 1`. In the loop, roll again and add 1 to `rolls`.

### Toolbox
```python
die = random.randint(1, 6)
while die != 6:
    die = random.randint(1, 6)
```
Repeat until a random event happens.

## For or while?
id: while-or-for
type: choose

Use a **for loop** when you know what to loop over: every element of a list, every character of a string, every number in a range.
Use a **while loop** when you repeat until something happens, and can't know in advance how many times.
A while loop that just counts through a range is a for loop written the hard way, with more places to make a mistake.

### Task
Which kind of loop fits each job best?

### Question
Print every name in a list of names.
- [x] for loop
- [ ] while loop

### Question
Keep asking for a password until the user types the right one.
- [ ] for loop
- [x] while loop

### Question
Add up the numbers from 1 to 100.
- [x] for loop
- [ ] while loop

### Question
Flip a coin until it comes up heads three times in a row.
- [ ] for loop
- [x] while loop

### Question
What happens when this code runs?

```python
count = 3
while count > 0:
    print(count)
```
- [ ] It prints 3, 2, 1
- [ ] It prints 3 once
- [x] It prints 3 forever, because nothing changes `count`

### Hint
Ask: do you know, before the loop starts, how many times it will run?

### Toolbox
- **for**: once per element, character, or number in a range
- **while**: until something happens

Choose the right loop.

### Terms
- **definite loop**: a loop that runs a known number of times, usually a for loop.
- **indefinite loop**: a loop that runs until a condition changes, usually a while loop.
