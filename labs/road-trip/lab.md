---
title: Road trip
after: io
difficulty: beginner
card: Estimate how much gas a trip needs, what it costs, and what each person pays.
---

You and some friends are planning a road trip, and want to know what the gas will cost.
Write a program that asks about the trip and the car, and then prints an estimate.

Here is an example of the finished program.
The input, which the user types, is in blue:

```shell
Miles: [[742.5]]
Miles per gallon: [[27.5]]
Price per gallon: [[3.40]]
Gallons in a full tank: [[12.5]]
People: [[4]]

Gallons: 27.0
Cost: $91.80
Tanks: 3
Each person pays: $22.95
```

The file `test_road_trip.txt` has more examples.
Click **Test** at any time to compare your program with them.
The tests fail until your program is finished, but each failed test shows the first line that is different, which gets farther down as you go.

The program has three parts.
Put a blank line between the parts in your source code, too, so that the code is easy to read.

## Part 1: Ask the questions

Ask for the five numbers, in the order shown above.
The first question is already in `road_trip.py`.
The user might type a decimal point in any answer except for the number of people.

## Part 2: Make the calculations

Calculate these four results, and store each one in a variable:

- **Gallons:** how much gas the trip needs.
- **Cost:** the total price of the gas.
- **Tanks:** how many tanks of gas the trip needs, as a whole number.
  A part of a tank counts as another tank.
  If the trip needs 2.16 tanks, the result is 3.
  If the trip needs exactly 2 tanks, the result is 2.
- **Each person's share:** what each person pays, if everyone pays the same amount.

The [`math`](https://docs.python.org/3/library/math.html) module has a function that can help with the tanks.
Look through the first section of the documentation to find that function.

## Part 3: Display the results

Print a blank line after the last question, and then the four results, as in the example.
Show the gallons with one digit after the decimal point, and the amounts of money in dollars and cents.
All of the calculations are already done, so each f-string needs only a variable and its format.

## Write your own tests

The examples are only the basics.
Think of other trips, work out the answers by hand, and add those trips to `test_road_trip.txt`:

- What if the price has three digits after the decimal point, as on the sign at a gas station?
- What if the trip needs less than a tenth of a gallon?
- What if the trip needs just a little more than one full tank?
