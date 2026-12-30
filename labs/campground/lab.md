---
title: Campground
after: logic
difficulty: beginner
card: Follow a campground's rules to check a reservation and calculate the bill.
---

Pine Hill Campground rents three types of sites: places for tents, places for campers, and small cabins.
The person at the front desk has been working out each bill on paper, and would like a program that does the math.

The program asks about a reservation, and then prints the bill.
Here is an example of the finished program.
The input, which the user types, is in blue:

```shell
Site (tent, camper, or cabin): [[camper]]
Nights: [[9]]
Weekend nights: [[2]]
People: [[6]]

Site: $315
Weekend: $20
Extra people: $90
Weekly discount: $35
Total: $390
```

If a reservation breaks one of the campground's rules, the program prints a message instead of a bill:

```shell
Site (tent, camper, or cabin): [[cabin]]
Nights: [[2]]
Weekend nights: [[2]]
People: [[9]]

Sorry, that reservation isn't possible.
```

The file `test_campground.txt` has more examples.
Click **Test** at any time to compare your program with them.
As in any longer program, finish one part, and run the program to see what happens, before you start the next.

## Part 1: Ask the questions

Ask the four questions, in the order shown above.
The first question is already in `campground.py`.
The other three answers are always whole numbers.
After the last question, print a blank line.

## Part 2: The price of the site

The price depends on the type of site:

| Site | Price per night |
| --- | --- |
| `tent` | $20 |
| `camper` | $35 |
| `cabin` | $60 |

The first line of the bill is the price per night times the number of nights.
In the first example above, 9 nights at $35 is $315.
All of the prices are whole dollars, so none of the amounts need a decimal point.

## Part 3: The rest of the bill

Three more rules change the total:

- **Weekend:** each weekend night costs an extra $10.
  The user says how many of the nights are weekend nights.
- **Extra people:** the price of a site includes up to 4 people.
  Each person after the fourth costs $5 for every night of the reservation.
  In the first example, 2 extra people for 9 nights is $90.
- **Weekly discount:** for every 7 nights, one night is free.
  The discount is the site's price for the free nights, not counting the charges for weekends or extra people.
  A reservation of 6 nights has no free nights, and a reservation of 14 nights has 2.

Print every line of the bill, even if the amount is $0.
The total is the first three amounts added together, minus the discount.

## Part 4: Check the reservation

A reservation is possible only if all of these are true:

- The site is `tent`, `camper`, or `cabin`, spelled exactly like that.
- There is at least 1 night.
- The number of weekend nights is not negative, and not more than the number of nights.
- There is at least 1 person, and no more than 8.

If any of them is false, print `Sorry, that reservation isn't possible.` and nothing else.
The program still asks all four questions first.

## Write your own tests

The examples are only the basics.
Many mistakes in a program like this one happen right where a rule starts or stops.
Choose reservations at those places, work out the bills by hand, and add them to `test_campground.txt`:

- What if there are exactly 4 people, or exactly 8?
- What if there are 6 nights, or 7?
- What if every night is a weekend night?
  What if there are more weekend nights than nights?
- What if the user types `0` for the number of nights or people?
