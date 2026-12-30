---
id: classes
title: Classes and objects
---

A class defines a new type of object, with its own data and its own methods.

## Parts of a class
id: class-parts
type: click

Types such as `str` and `list` come with Python.
A **class** defines a new type, and calling the class like a function makes a new object of that type.
Each object made from a class is called an **instance** of the class.

An object's data is stored in **attributes**, which are variables that belong to that one object.
To use an attribute, write the object, a dot, and the attribute's name, without parentheses.

The functions defined in a class are its [methods](level:filter-odds).
The first parameter of each method is **`self`**, which refers to the object that the method was called on.
The method named **`__init__`** runs automatically each time an object is made, to give the object its first attributes.

### Task
This program defines a class and then uses the class.

### Code
```python
class {{Dog|5}}:
    def {{__init__|0}}({{self|2}}, {{name|0}}: str, {{age|0}}: int) -> None:
        {{self.name|3}} = name
        {{self.age|3}} = age

    def {{speak|0}}({{self|2}}) -> str:
        return self.name + " says woof"

{{rex|0}} = {{Dog("Rex", 3)|4}}
print({{rex.age|0}})
print({{rex.speak()|1}})
```

### Step
Click the *method call*.

### Step
Click every *parameter* that refers to the object itself.

### Step
Click every *attribute* that is given its first value.

### Step
Click the code that makes a new object.

### Step
Click the name of the new type.

### Hint
The class ends where the indentation ends, and the last three lines use the class.
An attribute has a dot but no parentheses, and a method call has both.

### Toolbox
```python
class Dog:
    def __init__(self, name: str) -> None:
        self.name = name

    def speak(self) -> str:
        return self.name + " says woof"

rex = Dog("Rex")
print(rex.speak())
```
Define a class, make an object, and call a method.

### Terms
- **class**: a definition of a new type of object, with its methods.
- **instance**: an object made from a certain class.
- **attribute**: a variable that belongs to an object, used with a dot after the object, as in `song.title`.
- **`self`**: the first parameter of a method, which refers to the object that the method was called on.
- **`__init__`**: the method that runs automatically when an object is made, to set the object's first attributes.

## Each object has its own data
id: object-attributes
type: predict

Every instance of a class has its own attributes, even though all of them were set by the same `__init__` method.
Changing an attribute of one object has no effect on the others.

You can assign to an attribute as you would to any variable:

```python
song.title = "Hey Jude"
song.plays += 1
```

Using an attribute that an object doesn't have raises an **`AttributeError`**.

### Task
After this code runs, what is the value of each expression?
If the expression causes an error, enter the name of the error.

### Code
```python
class Player:
    def __init__(self, name: str) -> None:
        self.name = name
        self.score = 10


ann = Player("Ann")
bob = Player("Bob")
ann.score += 5
bob.name = "Rob"
ann.score += bob.score
```

### Items
```python
ann.score
bob.score
bob.name
ann.level
```

### Hint
Draw a box for each object, with its `name` and `score` inside, and update the boxes one line at a time.
Which attributes does `__init__` set?

### Toolbox
```python
ann.score       # get an attribute
ann.score += 5  # change this object only
```
Use an object's attributes.

### Terms
- **`AttributeError`**: an error that means an object doesn't have the attribute or method after the dot.

## Write a class
id: write-init
type: write
require: class Book, __init__

The parameters of `__init__` are the values that a new object needs to be given.
But an object can have other attributes too, such as one that starts with the same value in every object:

```python
class Account:
    def __init__(self, owner: str) -> None:
        self.owner = owner
        self.balance = 0


savings = Account("Ada")
```

The call `Account("Ada")` has one argument, for `owner`, because Python passes `self` automatically.

The dot matters: `self.owner` is an attribute, which lasts as long as the object does, and `owner` is a local variable, which is gone when `__init__` ends.

By convention, the name of a class starts with a capital letter.

In many programming languages, the code that sets up a new object is called a **constructor**, and people often use that word for `__init__` too.

### Task
Write a class named `Book`.
To make a book, you give its title and its number of pages, as in `Book("Dune", 412)`.
Each book has three attributes: `title`, `pages`, and `bookmark`, which is the page the reader is on.
A new book's `bookmark` is `1`.

### Solution
```python
class Book:
    def __init__(self, title: str, pages: int) -> None:
        self.title = title
        self.pages = pages
        self.bookmark = 1
```

### Check
```python
first = Book("Dune", 412)
second = Book("Emma", 320)
expect('Book("Dune", 412).title', first.title, "Dune")
expect('Book("Dune", 412).pages', first.pages, 412)
expect('Book("Dune", 412).bookmark', first.bookmark, 1)
expect('Book("Emma", 320).title', second.title, "Emma")
expect('Book("Emma", 320).pages', second.pages, 320)
```

### Wrong
```python
class Book:
    def __init__(self, title: str, pages: int) -> None:
        Book.title = title
        Book.pages = pages
        Book.bookmark = 1
```

### Wrong
```python
class Book:
    def __init__(self, title: str, pages: int) -> None:
        self.title = title
        self.pages = pages
        self.bookmark = pages
```

### Hint
Which of the three attributes come from arguments, and which one always starts with the same value?
Only the values that come from arguments need parameters, after `self`.

### Toolbox
```python
class Book:
    def __init__(self, title: str, pages: int) -> None:
        self.title = title
        self.pages = pages
        self.bookmark = 1
```
Set the attributes of each new object.

### Terms
- **constructor**: the code that sets up a new object, which is the `__init__` method in Python.

## Write a method
id: write-method
type: write
require: def use, self

A method can use and change the attributes of its object, through `self`:

```python
class Account:
    def __init__(self, owner: str) -> None:
        self.owner = owner
        self.balance = 0

    def deposit(self, amount: int) -> None:
        self.balance += amount
```

In the call `savings.deposit(50)`, the object before the dot becomes `self`, and `50` becomes `amount`.
So a method always has one more parameter than the call has arguments.

By convention, methods are separated by one blank line, not two as between functions.

### Task
Add a method named `use` to the class `Battery`.
The method takes an amount, and lowers the battery's `charge` by that amount.
But the charge never goes below `0`: if a battery with a charge of `30` uses `50`, its charge becomes `0`.

### Starter
```python
class Battery:
    def __init__(self, charge: int) -> None:
        self.charge = charge
```

### Solution
```python
class Battery:
    def __init__(self, charge: int) -> None:
        self.charge = charge

    def use(self, amount: int) -> None:
        self.charge -= amount
        if self.charge < 0:
            self.charge = 0
```

### Check
```python
phone = Battery(80)
laptop = Battery(30)
phone.use(20)
expect("the charge of Battery(80) after use(20)", phone.charge, 60)
phone.use(15)
expect("the charge of Battery(80) after use(20) and use(15)", phone.charge, 45)
expect("the charge of another battery, which wasn't used", laptop.charge, 30)
laptop.use(50)
expect("the charge of Battery(30) after use(50)", laptop.charge, 0)
```

### Wrong
```python
class Battery:
    def __init__(self, charge: int) -> None:
        self.charge = charge

    def use(self, amount: int) -> None:
        self.charge -= amount
```

### Wrong
```python
class Battery:
    def __init__(self, charge: int) -> None:
        self.charge = charge

    def use(self, amount: int) -> None:
        if amount <= self.charge:
            self.charge -= amount
```

### Hint
Indent the method to line up with `__init__`, so that the method is part of the class.
What should happen when the amount is more than the charge?

### Toolbox
```python
class Battery:
    def __init__(self, charge: int) -> None:
        self.charge = charge

    def use(self, amount: int) -> None:
        self.charge = max(self.charge - amount, 0)
```
Change an object's attributes in a method.

## Print an object
id: str-method
type: fill

Printing an object of your own class shows only the object's type and its address in memory, such as `<__main__.Movie object at 0x7f3a5c1e8d90>`.
To choose what is shown, define a method named **`__str__`**, which returns a string that describes the object.
Python calls this method for you when you use `print()`, `str()`, or an f-string.

A name with two underscores on each side, like `__init__`, marks a **special method**: one that Python calls on its own at certain times.
Special methods are also called "magic" methods or "dunder" methods (short for *double underscore*).

When you print a *list* of objects, Python uses a different special method for each element, named [`__repr__`](https://docs.python.org/3/reference/datamodel.html#object.__repr__).

### Task
Fill in the blanks so that this program prints `Up (2009)`.

### Code
```python
class Movie:
    def __init__(self, title: str, year: int) -> None:
        self.title = title
        self.year = year

    def ___(self) -> ___:
        ___ f"{self.title} ({___})"


movie = Movie("Up", 2009)
print(movie)
```

### Solution
```python
class Movie:
    def __init__(self, title: str, year: int) -> None:
        self.title = title
        self.year = year

    def __str__(self) -> str:
        return f"{self.title} ({self.year})"


movie = Movie("Up", 2009)
print(movie)
```

### Hint
The method gives a string back to Python, and then `print` displays the string.
Inside a method, how do you get an attribute of the object?

### Toolbox
```python
def __str__(self) -> str:
    return f"{self.title} ({self.year})"
```
Choose how an object is printed.

### Terms
- **`__str__`**: the method that returns a string describing an object, used by `print()`, `str()`, and f-strings.
- **special method**: a method that Python calls on its own at certain times, whose name has two underscores on each side; also called a magic method or a dunder method.

## Two names for one object
id: object-aliases
type: predict

Assigning an object to another variable doesn't copy the object, as you saw with [lists](level:list-aliasing).
The two variables are *aliases*: two names for the same object.
When you pass an object to a function, the parameter is an alias too.

For example, suppose that each `Cup` object has an attribute named `ounces`.
This program makes only one `Cup` object, so spilling `b` also spills `a`:

```python
def spill(cup: Cup) -> None:
    cup.ounces = 0


a = Cup(8)
b = a            # another name for a
spill(b)         # cup is another name too
print(a.ounces)  # 0
```

The [`is` operator](level:is-none) tells whether two variables refer to the same object.
For a class that you define, `==` does the same thing, unless the class says how to compare its objects.
So two separate objects aren't equal, even if all of their attributes are:

```python
a = Cup(8)
b = Cup(8)
a == b  # False
```

### Task
After this code runs, what is the value of each expression?

### Code
```python
class Cup:
    def __init__(self, ounces: int) -> None:
        self.ounces = ounces


def refill(cup: Cup) -> None:
    cup.ounces = 12


mine = Cup(8)
yours = Cup(12)
ours = mine
refill(ours)
```

### Items
```python
mine.ounces
mine is ours
mine.ounces == yours.ounces
mine == yours
```

### Hint
Count how many times the program calls `Cup(...)`.
That is how many objects there are, no matter how many variables refer to them.

### Toolbox
```python
ours = mine      # the same object
yours = Cup(12)  # a different object
print(mine is ours)
```
Assignment doesn't copy an object.

## Equal objects
id: eq-method
type: write

To make the `==` operator work for your own objects, you can define the special method **`__eq__`**, which compares their attributes.
Python calls this method for `==`: the object on the left becomes `self`, and the object on the right becomes `other`.

For example, two `Cup(8)` objects [weren't equal](level:object-aliases) before, but this method makes them equal:

```python
class Cup:
    def __init__(self, ounces: int) -> None:
        self.ounces = ounces

    def __eq__(self, other: "Cup") -> bool:
        return self.ounces == other.ounces


a = Cup(8)
b = Cup(8)
a == b  # True
```

Note: The class isn't completely defined yet when Python reads the type hint for `other`, so the hint has the class's name in quotes.

After you define `__eq__`, the `!=` operator works too, and so does `in` with a list of objects.

### Task
Finish the class `Card`, for playing cards, so that two cards are equal if they have the same rank *and* the same suit.

### Starter
```python
class Card:
    def __init__(self, rank: str, suit: str) -> None:
        self.rank = rank
        self.suit = suit

    def __eq__(self, other: "Card") -> bool:
```

### Solution
```python
class Card:
    def __init__(self, rank: str, suit: str) -> None:
        self.rank = rank
        self.suit = suit

    def __eq__(self, other: "Card") -> bool:
        return self.rank == other.rank and self.suit == other.suit
```

### Check
```python
expect('Card("7", "hearts") == Card("7", "hearts")', Card("7", "hearts") == Card("7", "hearts"), True)
expect('Card("7", "hearts") == Card("7", "clubs")', Card("7", "hearts") == Card("7", "clubs"), False)
expect('Card("7", "hearts") == Card("K", "hearts")', Card("7", "hearts") == Card("K", "hearts"), False)
expect('Card("7", "hearts") != Card("K", "clubs")', Card("7", "hearts") != Card("K", "clubs"), True)
```

### Wrong
```python
class Card:
    def __init__(self, rank: str, suit: str) -> None:
        self.rank = rank
        self.suit = suit

    def __eq__(self, other: "Card") -> bool:
        return self.rank == other.rank
```

### Wrong
```python
class Card:
    def __init__(self, rank: str, suit: str) -> None:
        self.rank = rank
        self.suit = suit

    def __eq__(self, other: "Card") -> bool:
        return self.rank == other.rank or self.suit == other.suit
```

### Hint
Each card has two attributes to compare.
Return one condition that is `True` only when both of them match.

### Toolbox
```python
def __eq__(self, other: "Card") -> bool:
    return self.rank == other.rank and self.suit == other.suit
```
Choose when two objects are equal.

### Terms
- **`__eq__`**: the method that Python calls for `==`, which returns whether two objects are equal.

## What went wrong?
id: class-mistakes
type: choose

Mistakes in a class can be hard to find, because the error message may point to a line that is fine.
For example, suppose that `rex` is a `Dog`, and `rex.fetch("ball")` causes a `TypeError`: `Dog.fetch() takes 1 positional argument but 2 were given`.

The call seems to have only one argument.
But Python counts the object before the dot too (`self`), so look at the method's `def` line as well as the call.

### Task
Each program has one mistake.
Which change fixes the program?

### Question
This program stops with an `AttributeError`.

```python
class Dog:
    def __init__(self, name: str) -> None:
        name = name

rex = Dog("Rex")
print(rex.name)
```
- [ ] Change the last line to `print(name)`
- [ ] Change the last line to `print(Dog.name)`
- [x] Change `name = name` to `self.name = name`
- [ ] Change `name = name` to `name = self.name`

### Question
This program prints `<bound method ...>` instead of `Woof`.

```python
class Dog:
    def speak(self) -> str:
        return "Woof"

rex = Dog()
print(rex.speak)
```
- [x] Change the last line to `print(rex.speak())`
- [ ] Change the last line to `print(rex.speak(self))`
- [ ] Change `return` to `print`
- [ ] Add a `__str__` method to the class

### Question
This program stops with a `NameError`.

```python
class Dog:
    def __init__(self) -> None:
        self.tricks = 0

    def report(self) -> str:
        return f"Tricks: {tricks}"

rex = Dog()
print(rex.report())
```
- [ ] Change `rex.report()` to `rex.report(tricks)`
- [ ] Change `self.tricks = 0` to `tricks = 0`
- [ ] Change `rex = Dog()` to `rex = Dog(0)`
- [x] Change `{tricks}` to `{self.tricks}`

### Question
This program stops with a `TypeError`.

```python
class Dog:
    def speak() -> str:
        return "Woof"

rex = Dog()
print(rex.speak())
```
- [ ] Change `rex.speak()` to `rex.speak(rex)`
- [x] Change `def speak()` to `def speak(self)`
- [ ] Change `rex = Dog()` to `rex = Dog("Rex")`
- [ ] Change `rex.speak()` to `rex.speak(self)`

### Hint
Inside a class, check that each method has a parameter for the object, and that each attribute is used through that parameter.
Outside of the class, `self` has no meaning.

### Toolbox
- `TypeError` about the number of arguments: is `self` missing in the `def` line?
- `AttributeError`: did `__init__` assign to `self.name`, or only to `name`?
- `NameError` in a method: is `self.` missing before an attribute?
- `<bound method ...>`: are the parentheses missing in a call?

Find common mistakes in a class.

## Search a list of objects
id: search-objects
type: arrange

A list can hold objects of your own class, and a for loop gives you one object at a time:

```python
for song in playlist:
    print(song.title, song.seconds)
```

A function that searches the list can return the whole object that it finds, not just one attribute.
For example, this function returns the longest song, so the caller can use the song's title, length, or any other attribute:

```python
def longest(playlist: list[Song]) -> Song:
    best = playlist[0]
    for song in playlist:
        if song.seconds > best.seconds:
            best = song
    return best
```

The variable `best` refers to the best object *so far*.
Here, `best` starts as the first song, and changes each time the loop finds a longer one.

But that start doesn't always work.
If the list is empty, there is no first element.
And if you want only certain objects, such as the longest song *by one artist*, the first element might be the wrong kind.

In those cases, start with `None`, which means that nothing has been found yet.
If `best` is still `None` after the loop, then nothing matched, and `None` is the right value to return.

Be careful inside the loop, though: `None` has no attributes, so `best.seconds` raises an `AttributeError` until `best` refers to a song.

### Task
The class `Dish` below has three attributes.
Arrange the lines to finish the function `cheapest_vegan`, which takes a list of dishes and returns the vegan dish with the lowest price, or `None` if there are no vegan dishes.

### Given
```python
class Dish:
    def __init__(self, name: str, price: int, vegan: bool) -> None:
        self.name = name
        self.price = price
        self.vegan = vegan
```

### Starter
```python
def cheapest_vegan(menu: list[Dish]) -> Dish | None:
```

### Solution
```python
def cheapest_vegan(menu: list[Dish]) -> Dish | None:
    best = None
    for dish in menu:
        if dish.vegan:
            if best is None or dish.price < best.price:
                best = dish
    return best
```

### Extra
```python
best = menu[0]
best = dish.price
```

### Check
```python
soup = Dish("soup", 6, True)
steak = Dish("steak", 20, False)
salad = Dish("salad", 5, True)
egg = Dish("egg", 2, False)
curry = Dish("curry", 9, True)


def name_of(dish):
    return dish.name if isinstance(dish, Dish) else dish


expect("the cheapest vegan dish of soup ($6), salad ($5), and curry ($9)", name_of(cheapest_vegan([soup, salad, curry])), "salad")
expect("the cheapest vegan dish when a $2 egg, which isn't vegan, is first", name_of(cheapest_vegan([egg, curry, soup, steak])), "soup")
expect("the result when no dish is vegan", name_of(cheapest_vegan([steak, egg])), None)
expect("the result when the menu is empty", name_of(cheapest_vegan([])), None)
```

### Wrong
```python
def cheapest_vegan(menu: list[Dish]) -> Dish | None:
    best = menu[0]
    for dish in menu:
        if dish.vegan:
            if best is None or dish.price < best.price:
                best = dish
    return best
```

### Wrong
```python
def cheapest_vegan(menu: list[Dish]) -> Dish | None:
    best = None
    for dish in menu:
        if dish.vegan:
            if best is None or dish.price < best.price:
                best = dish.price
    return best
```

### Wrong
```python
def cheapest_vegan(menu: list[Dish]) -> Dish | None:
    best = None
    for dish in menu:
        if dish.vegan:
            if best is None or dish.price < best.price:
                best = dish
        return best
```

### Hint
The loop has two decisions to make about each dish: does the dish count at all, and is the dish better than `best`?
`best` has to be a dish, not a number, so that the loop can use `best.price`.

### Toolbox
```python
best = None
for dish in menu:
    if best is None or dish.price < best.price:
        best = dish
```
Find the object with the lowest value of an attribute.

## Named tuples
id: named-tuple
type: write
require: namedtuple

Some objects hold only a few values, and never change.
Instead of writing a class with an `__init__` method, you can call `namedtuple`, from the `collections` module, which makes the class for you.
Its arguments are the name of the new class and a list of the attributes:

```python
from collections import namedtuple

Color = namedtuple("Color", ["red", "green", "blue"])
sky = Color(135, 206, 235)
print(sky.blue)  # 235
print(sky)       # Color(red=135, green=206, blue=235)
```

A **named tuple** is still a tuple, so you can unpack `sky`, use `sky[0]`, and compare colors with `==`.
And like any tuple, `sky` can't be changed: assigning to `sky.red` raises an `AttributeError`.

Write a class instead when the objects need to change, or need methods of their own.

### Task
Use `namedtuple` to make a class named `Planet`, with the attributes `name` and `moons`.
Then make a planet for Mars, which has 2 moons, and assign the planet to a variable named `mars`.

### Given
```python
from collections import namedtuple
```

### Solution
```python
Planet = namedtuple("Planet", ["name", "moons"])
mars = Planet("Mars", 2)
```

### Check
```python
expect("mars.name", mars.name, "Mars")
expect("mars.moons", mars.moons, 2)
expect("str(mars)", str(mars), "Planet(name='Mars', moons=2)")
expect('Planet("Venus", 0).name', Planet("Venus", 0).name, "Venus")
```

### Wrong
```python
Planet = namedtuple("Planet", ["moons", "name"])
mars = Planet("Mars", 2)
```

### Wrong
```python
Planet = namedtuple("mars", ["name", "moons"])
mars = Planet("Mars", 2)
```

### Hint
There are two steps: first make the class, and then call the class to make one planet.
The arguments for the planet go in the same order as the attributes.

### Toolbox
```python
from collections import namedtuple

Planet = namedtuple("Planet", ["name", "moons"])
mars = Planet("Mars", 2)
print(mars.moons)
```
Make a simple class whose objects can't change.

### Terms
- **named tuple**: a tuple whose elements also have names, so they can be used like attributes.
