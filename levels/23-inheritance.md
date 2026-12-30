---
id: inheritance
title: Inheritance
---

A class can be based on another class, and change or add only what is different.

## What a subclass inherits
id: subclass-inherits
type: predict

Suppose that you have a class `Animal`, and you want a class for cats, which can do everything that an animal can do, and more.
Instead of copying the code, write the name of the first class in parentheses:

```python
class Cat(Animal):
    def purr(self) -> str:
        return self.name + " purrs"
```

`Cat` is a **subclass** of `Animal`, and `Animal` is the **superclass** of `Cat`.
They are also called the *child class* and the *parent class*.

A subclass gets every method of its superclass, including `__init__`.
So if you make an animal with `Animal("Milo")`, then you make a cat with `Cat("Milo")`.
But the superclass doesn't get anything from the subclass.

Calling a method that an object doesn't have raises the same error as using a [missing attribute](level:object-attributes).

The function call `isinstance(milo, Animal)` returns whether the object `milo` was made from the class `Animal`, or from one of its subclasses.

### Task
After this code runs, what is the value of each expression?
If the expression causes an error, enter the name of the error.

### Code
```python
class Account:
    def __init__(self, owner: str) -> None:
        self.owner = owner
        self.balance = 100

    def deposit(self, amount: int) -> None:
        self.balance += amount


class Savings(Account):
    def double(self) -> None:
        self.balance *= 2


ada = Savings("Ada")
ada.deposit(50)
ada.double()
bob = Account("Bob")
```

### Items
```python
ada.owner
ada.balance
isinstance(ada, Account)
isinstance(bob, Savings)
bob.double()
```

### Hint
`Savings` has three methods: two from `Account`, and one of its own.
Which methods does `Account` have?
A `NameError` is about a name by itself, not a name after a dot.

### Toolbox
```python
class Savings(Account):  # gets the methods of Account
    def double(self) -> None:
        self.balance *= 2
```
Base a class on another class.

### Terms
- **subclass**: a class that is based on another class; also called a child class.
- **superclass**: the class that a subclass is based on; also called a parent class.

## Is-a or has-a?
id: is-a-has-a
type: choose

Two classes can have an *is-a* relationship or a *has-a* relationship.
To decide which one, say the relationship as a sentence.

A cat *is an* animal, so `Cat` can be a subclass of `Animal`.
Getting methods from a superclass, without writing them again, is called **inheritance**:

```python
class Cat(Animal):  # Cat is an Animal
    def purr(self) -> str:
        return self.name + " purrs"
```

A team *has a* coach, so a coach can be an attribute of a team.
Storing objects of other classes in attributes is called **composition**:

```python
class Team:
    def __init__(self, coach: Person) -> None:
        self.coach = coach  # Team has a Person
        self.wins = 0
```

Don't use inheritance only to save some typing.
For example, `Person` might already have a `name` and other attributes that a cat needs:

```python
class Cat(Person):  # a bad idea
    pass

milo = Cat("Milo")
milo.vote()
```

This program runs, but a cat isn't a person, so cats now have methods that make no sense for them.

### Task
Choose the best design for each pair of classes.

### Question
`Playlist` and `Song`
- [ ] `Playlist` is a subclass of `Song`
- [ ] `Song` is a subclass of `Playlist`
- [x] A playlist has an attribute that is a list of songs

### Question
`Vehicle` and `Truck`
- [x] `Truck` is a subclass of `Vehicle`
- [ ] `Vehicle` is a subclass of `Truck`
- [ ] A truck has an attribute that is a vehicle

### Question
`House` and `Address`, where both classes need the attributes `street` and `city`
- [ ] `House` is a subclass of `Address`
- [x] A house has an attribute that is an address
- [ ] `Address` is a subclass of `House`

### Question
`Guitar` and `Piano`, where both classes need the same `tune` method
- [ ] `Guitar` is a subclass of `Piano`
- [ ] A piano has an attribute that is a guitar
- [x] Both are subclasses of a new class, `Instrument`

### Hint
Try each choice as a sentence, such as "a playlist is a song".
If the sentence sounds wrong, so is the design.

### Toolbox
```python
class Cat(Animal):  # a cat is an animal
    pass

class Team:
    def __init__(self, coach: Person) -> None:
        self.coach = coach  # a team has a coach
```
Choose between a subclass and an attribute.

### Terms
- **inheritance**: getting the methods of a superclass, without writing them again.
- **composition**: storing objects of other classes in an object's attributes.

## Which method runs?
id: method-lookup
type: click
difficulty: intermediate

A subclass can **override** a method that it inherits, by defining a method with the same name as one in the superclass.
Objects of the subclass then use the new version.

When you call a method, Python looks in the object's own class first.
If the method isn't there, Python looks in the superclass, then in the superclass of *that* class, and so on.
The first match is the one that runs.

A call through `self` works the same way.
The search starts at the class of the *object*, even if the call is in a method that the object inherited.

### Task
None of these classes has an `__init__` method, so a call such as `Owl()` makes an object without any attributes.

### Code
```python
class Animal:
    def sound(self) -> str:
        return {{"hello"|2}}

    def legs(self) -> int:
        return {{4|0}}

    def greet(self) -> str:
        return {{"I say "|0}} + self.sound()

class Bird(Animal):
    def sound(self) -> str:
        return {{"tweet"|4}}

    def legs(self) -> int:
        return {{2|1}}

class Owl(Bird):
    def sound(self) -> str:
        return {{"hoot"|3}}
```

### Step
Click the value that `Owl().legs()` returns.

### Step
Click the value that `Animal().sound()` returns.

### Step
During the call `Owl().greet()`, click the value that `self.sound()` returns.

### Step
During the call `Bird().greet()`, click the value that `self.sound()` returns.

### Hint
For each call, find the class of the object, and look for the method there first.
In `greet`, `self` is still the owl or the bird.

### Toolbox
```python
class Animal:
    def legs(self) -> int:
        return 4

class Bird(Animal):
    def legs(self) -> int:  # replaces the one in Animal
        return 2

print(Bird().legs())  # 2
```
Override a method in a subclass.

### Terms
- **override**: to define a method in a subclass with the same name as one in the superclass, so that objects of the subclass use the new version.

## Start with the superclass
id: super-init
type: arrange
difficulty: intermediate

If a subclass defines its own `__init__`, that method overrides the one in the superclass.
So the superclass's `__init__` doesn't run, and the attributes that it sets are missing, unless you call that method yourself.

The function **`super()`** lets you use the superclass's version of a method.
For example, each `Account` has an owner and a balance, and a `Savings` account has an interest rate too:

```python
class Savings(Account):
    def __init__(self, owner: str, rate: float) -> None:
        super().__init__(owner)
        self.rate = rate
```

Give `super().__init__` only the arguments that the superclass needs.
As in other method calls, Python passes `self` automatically.

### Task
Arrange the lines to finish the class `Student`, which is a subclass of `Person`.
To make a student, you give a name and a year, as in `Student("Ada", 2)`.
Printing this student shows `Ada, year 2`.

### Given
```python
class Person:
    def __init__(self, name: str) -> None:
        self.name = name
        self.friends = []
```

### Starter
```python
class Student(Person):
```

### Solution
```python
class Student(Person):
    def __init__(self, name: str, year: int) -> None:
        super().__init__(name)
        self.year = year

    def __str__(self) -> str:
        return f"{self.name}, year {self.year}"
```

### Extra
```python
self.name = name
super().__init__(name, year)
```

### Check
```python
ada = Student("Ada", 2)
expect('str(Student("Ada", 2))', str(ada), "Ada, year 2")
expect('str(Student("Bo", 4))', str(Student("Bo", 4)), "Bo, year 4")
if not hasattr(ada, "friends"):
    raise AssertionError("A student should have every attribute that a person has, but the list of friends is missing.")
expect('Student("Ada", 2).friends', ada.friends, [])
```

### Wrong
```python
class Student(Person):
    def __init__(self, name: str, year: int) -> None:
        self.name = name
        self.year = year

    def __str__(self) -> str:
        return f"{self.name}, year {self.year}"
```

### Wrong
```python
class Student(Person):
    def __init__(self, name: str, year: int) -> None:
        super().__init__(name, year)
        self.year = year

    def __str__(self) -> str:
        return f"{self.name}, year {self.year}"
```

### Hint
Which attributes does `Person` already set, and which one is new in `Student`?
Look at how many arguments the `__init__` method of `Person` needs.

### Toolbox
```python
class Student(Person):
    def __init__(self, name: str, year: int) -> None:
        super().__init__(name)
        self.year = year
```
Set the superclass's attributes, and then the new ones.

### Terms
- **`super()`**: a function used in a subclass's method to call the superclass's version of a method.

## Change what a method does
id: override-method
type: write
require: class StudentTicket, super

Often, a method in a subclass should do *almost* the same thing as the one in the superclass.
Rather than copy the code, call the superclass's version with `super()`, and use the result:

```python
class Dog:
    def speak(self) -> str:
        return "Woof"


class Puppy(Dog):
    def speak(self) -> str:
        return super().speak() + ", yip yip"
```

If the sound in `Dog` changes later, the sound in `Puppy` changes too.

Without `super()`, the call would be `self.speak()`, which runs the method in `Puppy` again.
That method would keep calling itself until Python stops with an error.

### Task
The method `cost` in the class `Ticket` adds a $2 fee to the price.
Write a class named `StudentTicket`, which is a subclass of `Ticket`.
A student ticket costs $5 less than a regular ticket with the same price, so `StudentTicket(20).cost()` returns `17`.
Use the superclass's `cost` method, so that the fee is only in one place.

### Given
```python
class Ticket:
    def __init__(self, price: int) -> None:
        self.price = price

    def cost(self) -> int:
        return self.price + 2
```

### Solution
```python
class StudentTicket(Ticket):
    def cost(self) -> int:
        return super().cost() - 5
```

### Check
```python
ticket = StudentTicket(20)
expect("StudentTicket(20).cost()", ticket.cost(), 17)
expect("the cost of the same ticket, the second time", ticket.cost(), 17)
expect("StudentTicket(8).cost()", StudentTicket(8).cost(), 5)
expect("Ticket(20).cost()", Ticket(20).cost(), 22)
expect("isinstance(StudentTicket(20), Ticket)", isinstance(ticket, Ticket), True)
```

### Wrong
```python
class StudentTicket(Ticket):
    def cost(self) -> int:
        self.price -= 5
        return super().cost()
```

### Hint
`StudentTicket` needs only one method, because the `__init__` method is inherited.
Get the regular cost from the superclass, and then subtract the discount.

### Toolbox
```python
class StudentTicket(Ticket):
    def cost(self) -> int:
        return super().cost() - 5
```
Use the superclass's version of a method.

## Different kinds of objects
id: mixed-objects
type: predict

A list can hold objects of several subclasses.
A loop can call the same method on each object, and Python runs the specific version for that object's class:

```python
for animal in [Cat("Milo"), Dog("Rex"), Cow("Bess")]:
    print(animal.speak())
```

The loop doesn't need an `if` statement to check what kind of animal each one is.
And if you add a new subclass later, the loop still works.
This idea is called **polymorphism**, which means "many forms".

### Task
What does this program print?

### Code
```python
class Employee:
    def __init__(self, name: str, hours: int) -> None:
        self.name = name
        self.hours = hours

    def pay(self) -> int:
        return self.hours * 10

    def __str__(self) -> str:
        return f"{self.name}: {self.pay()}"


class Manager(Employee):
    def pay(self) -> int:
        return super().pay() + 100


class Intern(Employee):
    def __str__(self) -> str:
        return super().__str__() + " (intern)"


for worker in [Manager("Ada", 5), Intern("Bo", 8), Employee("Cy", 6)]:
    print(worker)
```

### Hint
For each worker, find out which `__str__` runs, and then which `pay` runs.
Each of the subclasses overrides only one of the two methods.

### Toolbox
```python
for worker in [Manager("Ada", 5), Intern("Bo", 8)]:
    print(worker.pay())  # each class's own version
```
Treat different kinds of objects the same way.

### Terms
- **polymorphism**: when the same method call runs different code, depending on the class of the object.
