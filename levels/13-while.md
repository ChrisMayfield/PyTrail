---
id: while
title: While loops and random
---

A while loop repeats as long as a condition is `True`.

## Three parts of a loop
id: while-parts
type: click

A **while loop** runs its body again and again, as long as its condition is `True`.
This one adds 3 to `total` until it reaches at least 10, and then prints `12`:

```python
total = 0
while total < 10:
    total += 3
print(total)
```

Every while loop needs three parts:

1. **Initialization**: give the loop variable its first value, before the loop (`total = 0`).
2. **Condition**: the test at the top, checked before each iteration (`total < 10`).
3. **Update**: change the loop variable in the body, so the condition eventually becomes `False` (`total += 3`).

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
Click the *initialization*.

### Step
Click the *condition*.

### Step
Click the *update*.

### Hint
The initialization comes before the loop.
The update is the line in the body that changes `count`.

### Toolbox
```python
count = 3              # initialization
while count > 0:       # condition
    print(count)
    count = count - 1  # update
```
The three parts of a while loop.

### Terms
- **while loop**: a loop that repeats its body as long as its condition is `True`.
- **initialization**: setting a loop variable's first value, before the loop.
- **update**: changing the loop variable in the body, so the loop can end.

## Trace a while loop
id: trace-while
type: predict

To follow a while loop by hand, make a **trace table**: a column for each variable, and a row for each time the loop's condition is checked.
Fill in the first row before the loop starts, and add a row after each step:

```python
n = 20
halvings = 0
while n > 1:
    n = n // 2
    halvings += 1
```

| Step | `n` | `halvings` |
| --- | --- | --- |
| before the loop | `20` | `0` |
| after step 1 | `10` | `1` |
| after step 2 | `5` | `2` |
| after step 3 | `2` | `3` |
| after step 4 | `1` | `4` |

The loop stops when the condition `n > 1` is `False`, so the last row is the end of the loop.

### Task
This loop follows a famous rule: halve an even number, and triple an odd number and add 1, until you reach 1.
Nobody knows a formula for how many steps the rule takes; you have to run the loop.
Fill in the trace table.

### Code
```python
n = 5
steps = 0
while n != 1:
    if n % 2 == 0:
        n = n // 2
    else:
        n = 3 * n + 1
    steps += 1
print(steps)
```

### Table
```text
n, steps
```

### Hint
5 is odd, so after step 1, `n` is 3 × 5 + 1.
Keep going until `n` is 1, adding 1 to `steps` each time.

### Toolbox
```python
n = 20
halvings = 0
while n > 1:
    n = n // 2
    halvings += 1
# n:        20  10  5  2  1
# halvings:  0   1  2  3  4
```
Repeat until a condition is met, and trace each variable, step by step.

### Terms
- **trace table**: a table of the values of each variable, row by row, as a program runs.

## For or while?
id: for-or-while
type: choose

Use a *for loop*, a **definite loop**, when you know what to loop over: every element of a list, every character of a string, every number in a range.
Use a *while loop*, an **indefinite loop**, when you repeat until something happens, and can't know in advance how many times.
A while loop that just counts through a range is a for loop written the hard way, with more places to make a mistake.

### Task
Which kind of loop fits each job best?

### Question
Flip a coin until it comes up heads three times in a row.
- [ ] for loop
- [x] while loop

### Question
Keep asking for a password until the user types the right one.
- [ ] for loop
- [x] while loop

### Question
Print every name in a list of names.
- [x] for loop
- [ ] while loop

### Question
What happens when this code runs?

```python
count = 3
while count > 0:
    print(count)
```
- [ ] It prints 3, 2, 1
- [x] It prints 3 forever, because nothing changes `count`
- [ ] It prints 3 once

### Question
Add up the numbers from 1 to 100.
- [x] for loop
- [ ] while loop

### Hint
Ask: do you know, before the loop starts, how many times the loop will run?

### Toolbox
- **for**: once per element, character, or number in a range
- **while**: until something happens

Choose the right loop.

### Terms
- **definite loop**: a loop that runs a known number of times, usually a for loop.
- **indefinite loop**: a loop that runs until a condition changes, usually a while loop.

## Until the goal
id: while-goal
type: write
require: while

Another use of a while loop: keep [*accumulating*](level:accumulate-sum) until a total reaches a goal, counting how many steps it took.
You know the goal, but not how many steps it will take to get there.

The body must move toward the goal.
If nothing in it changes what the condition tests, the condition stays `True`, and the loop never stops.

### Task
A savings account starts with `balance` dollars and earns 5% each year (multiply by `1.05`).
Use a while loop to count the number of years until the balance reaches at least `goal`, and store the count in a variable named `years`.

### Given
```python
balance = 1000.0
goal = 2000.0
```

### Solution
```python
years = 0
while balance < goal:
    balance = balance * 1.05
    years += 1
```

### Check
```python
expect("years", years, 15)
```

### Check
```python
balance = 1000.0
goal = 1100.0
...
expect("years when the goal is 1100.0", years, 2)
```

### Check
```python
balance = 500.0
goal = 500.0
...
expect("years when the balance already meets the goal", years, 0)
```

### Wrong
```python
years = 0
while balance <= goal:
    balance = balance * 1.05
    years += 1
```

### Hint
Start counting at 0 years.
The loop continues while the balance is still below the goal, and each pass is one year.

### Toolbox
```python
years = 0
while balance < goal:
    balance *= 1.05
    years += 1
```
Accumulate until you reach a goal.

## Ask until valid
id: validate-input
type: write
require: while, input

A common use of a while loop is **input validation**: keep asking until the user enters something acceptable.
Start the variable at a value that fails the test (initialization), so the loop runs at least once, and read the input in just one place, the body (update):

```python
answer = ""
while answer != "yes" and answer != "no":
    answer = input("yes or no? ")
```

### Task
Read integers from the user with `input()` until one is positive (greater than 0), and leave that number in a variable named `n`.
Read the input in just one place, inside the loop.

### Input
```text
-5
0
7
```

### Solution
```python
n = 0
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

### Wrong
```python
n = 0
while n < 0:
    n = int(input())
```

### Hint
What starting value of `n` makes the loop run the first time?
Read the number inside the loop.

### Toolbox
```python
n = 0
while n <= 0:
    n = int(input())
```
Ask until the input is valid.

### Terms
- **input validation**: checking that input is acceptable, and asking again until it is.

## Random numbers
id: random-basics
type: fill

Games and simulations need values that can't be known in advance: the roll of a die, the order of a shuffled deck of cards, or which player goes first.
The [`random` module](https://docs.python.org/3/library/random.html) makes them:

- `random.random()` returns a random float from 0 up to (but not including) 1.
- `random.randint(a, b)` returns a random integer from `a` to `b`, *including* both `a` and `b` (unlike `range`).
- `random.choice(items)` returns a random element of a list.
- `random.shuffle(items)` puts a list's elements in a random order.
- `random.seed(42)` makes the "random" numbers come out the same every run, which helps when testing.

### Task
Fill in the blanks so that `roll` gets a random integer from 1 to 6, and `color` gets a random element of the list `colors`.

### Given
```python
colors = ["red", "green", "blue"]
```

### Code
```python
import ___

roll = random.___(1, 6)
color = random.___(colors)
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
First, which module?
Then one of its functions picks a whole number between two values, and another picks an element of a list.

### Toolbox
```python
import random

roll = random.randint(1, 6)
color = random.choice(colors)
```
Make a random choice.

## Roll until six
id: roll-until-six
type: write
difficulty: advanced
require: while, randint

A random event is a classic reason for a while loop: you can't know how many tries it will take.

As when you [asked until the input was valid](level:validate-input), start the variable at a value that fails the condition, so the loop runs at least once, and make every try in the body:

```python
card = ""
while card != "ace":
    card = random.choice(deck)
```

### Task
Import `random` and roll a die with `random.randint(1, 6)`, storing the result in `die`.
Keep rolling until the die shows a 6, and count every roll (including the first and the last) in a variable named `rolls`.

### Solution
```python
import random

die = 0
rolls = 0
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
Start `die` at a number that isn't 6, so the loop rolls at least once.
Each pass of the loop is one roll.

### Toolbox
```python
die = 0
while die != 6:
    die = random.randint(1, 6)
```
Repeat until a random event happens.

## Break and continue
id: break-continue
type: predict
formerly: break-for

A **break statement** ends a loop early, in a while loop or a for loop, and the loop's variables keep the values they had when it stopped.

A **continue statement** skips the rest of the loop's body for this iteration, and goes straight on to the next one.
It's useful for skipping values you don't want, such as blank lines.
In a while loop, make sure the update happens before any `continue`; otherwise the loop variable never changes, and the loop never ends.

### Task
What does this program print?

### Code
```python
n = 50
while n > 0:
    n = n - 7
    if n % 2 == 0:
        continue
    if n < 10:
        break
    print(n)
print("last:", n)
```

### Hint
Trace `n`: 43, 36, 29, and so on.
`continue` skips the even ones, and `break` ends the loop at the first odd number below 10.

### Toolbox
```python
for line in lines:
    if line == "":
        continue  # skip to the next one
    if line == "end":
        break     # stop the loop
```
Skip an iteration, or stop the loop early.

### Terms
- **break statement**: a statement that ends the loop it is in immediately.
- **continue statement**: a statement that skips the rest of the loop body and goes on to the next iteration.

## Loop until done
id: while-true-break
type: arrange

Sometimes the natural place to stop is in the middle of the loop, right after reading the next value.
Then you can write `while True:`, an **infinite loop** on purpose, since `True` never changes, and leave the loop with a *break statement* when you're done:

```python
while True:
    command = input("> ")
    if command == "quit":
        break
    print("You said", command)
```

Every `while True` loop needs a `break` that will eventually run.

### Task
Arrange the lines to read words until the user types `done`, and collect the other words, in order, in a list named `words`.

### Input
```text
apple
kiwi
done
```

### Solution
```python
words = []
while True:
    word = input()
    if word == "done":
        break
    words.append(word)
```

### Extra
```python
if word != "done":
words = [word]
```

### Check
```python
expect("words", words, ["apple", "kiwi"])
```

### Check
```python
# input: done
...
expect("words when the user types done right away", words, [])
```

### Wrong
```python
words = []
while True:
    word = input()
    words.append(word)
    if word == "done":
        break
```

### Wrong
```python
words = []
while True:
    word = input()
    if word != "done":
        break
    words.append(word)
```

### Wrong
```python
words = []
while True:
    word = input()
    if word == "done":
        break
    words = [word]
```

### Hint
If the user types `done` right away, which lines should run, and which shouldn't?

### Toolbox
```python
while True:
    word = input()
    if word == "done":
        break
    ...
```
Loop until a stop value, with break.

### Terms
- **infinite loop**: a loop whose condition never becomes `False`, so it never stops on its own.
