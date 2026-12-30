---
title: Transit cards
after: inheritance
card: Define classes for a bus and for the different kinds of cards that pay for a ride.
---

In many cities, people pay for the bus by tapping a card.
All of the cards look the same to the bus, but they don't all work the same way.
Students might pay less, and some people buy a pass and ride all day.

In this lab, you will define a class for a regular card, two subclasses for other kinds of cards, and a class for a bus that takes any of them.
All of the money is in cents, so 750 means $7.50.
Using integers avoids the roundoff errors of numbers such as 7.5 and 0.1.

The file `transit.py` has two constants, `FARE` and `DAY_PASS`, with the prices.
Use these names in your code instead of 200 and 500, so that the city can change a price in one place.
The file also has the first line and docstring of each class, and of the methods in the first class.
The file `test_transit.py` has some tests.
Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: Make a card

A `Card` object has three attributes: the name of its `owner`, its `balance` in cents, and the number of `rides` that the card has paid for today.
The first two are arguments, and the number of rides starts at 0.

`__str__` returns the owner's name, a colon, a space, and the balance in dollars, with two digits after the decimal point:

```python
assert str(Card("Ada", 750)) == "Ada: $7.50"
```

`add(amount)` adds some cents to the balance.
If the amount isn't greater than zero, raise a `ValueError` instead, and don't change the balance.

## Part 2: Take a ride

`fare()` returns the price of the next ride, which is always `FARE` for a regular card.

`ride()` pays for one ride, and returns whether the card could pay.
If the balance is at least as much as the fare, subtract the fare from the balance, add 1 to the number of rides, and return `True`.
If not, return `False`, and don't change the card.
Call `fare()` to get the price, because other kinds of cards will have other prices.

```python
card = Card("Ada", 750)
assert card.ride()
assert card.balance == 550
assert card.rides == 1
```

The fare is 200 cents, and 750 - 200 is 550.

`new_day()` sets the number of rides back to 0, and doesn't change the balance.

## Part 3: Student cards

A student card is a card, so `StudentCard` is a subclass of `Card`.
Each one also has a `school` attribute, which is the third argument.
There are two other differences:

- The fare is half of the regular fare.
- `__str__` also has a space, and then the school in parentheses.

```python
card = StudentCard("Bo", 250, "Pine Hill High")
assert str(card) == "Bo: $2.50 (Pine Hill High)"
```

You can assume that `FARE` is an even number, and that the fare is an integer.
Don't write the `ride` method again.
If `ride` calls `fare()`, the inherited method already works for student cards.

## Part 4: Day passes

A `DayPass` is also a subclass of `Card`.
The first ride of each day costs `DAY_PASS`, and the other rides that day are free.

```python
card = DayPass("Cy", 600)
assert card.fare() == 500
assert card.ride()
assert card.fare() == 0
```

After `new_day()`, the next ride costs `DAY_PASS` again.
If the balance is less than that, the card can't pay for the first ride, and the card doesn't change.

Which methods does this class need, and which ones can the class inherit?

## Part 5: Board the bus

A bus isn't a kind of card, so `Bus` is not a subclass of `Card`.
A `Bus` object has three attributes: the name of its `route`, which is the argument, a list named `riders`, and the `money` that the bus has collected, in cents.
The list starts out empty, and the money starts at 0.

`board(card)` takes any kind of card, and uses that card to pay for a ride.
If the card can pay, add the owner's name to the end of `riders`, add the price of the ride to `money`, and return `True`.
If not, return `False`, and don't change the bus.

```python
bus = Bus("Green Line")
assert bus.board(Card("Ada", 750))
assert bus.board(StudentCard("Bo", 250, "Pine Hill High"))
assert bus.board(DayPass("Cy", 600))
assert bus.riders == ["Ada", "Bo", "Cy"]
assert bus.money == 800
```

The bus collected 200 + 100 + 500 cents.
The method shouldn't check which kind of card it was given.
Each card already knows its own fare.

After the tests pass, think of another kind of card, such as one where every tenth ride is free.
Can you add a class for that card without changing `Card` or `Bus`?

## Write your own tests

The tests in `test_transit.py` are only the basics.
Add some tests of your own to the end of that file.
Here are some cases that the tests don't check yet:

- What if the balance is 5 cents, or 0?
  Does `__str__` have two digits after the decimal point?
- What if the amount to add is negative?
  Is the balance the same as before?
- Can a student card add money, and start a new day?
- What if a day pass has no money left after the first ride?
  Can the card still take another ride that day?
- What if the same person boards the bus twice with a day pass?
  How much money does the bus collect?
- Do two buses have separate lists of riders?
