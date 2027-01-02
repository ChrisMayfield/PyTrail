"""Check that the IDE runs whole programs the way Python does.

Each program below runs in the IDE's session.js, with Skulpt in Node, and most of them
also run in real Python, which must print the same output, write the same files, and
report errors in the same places. The other tests cover what real Python has no
equivalent for: the shell, Stop, and the hints.
"""

import contextlib
import io
import json
import os
import re
import subprocess
import sys

import pytest

import operators

HERE = os.path.dirname(os.path.abspath(__file__))

# Programs to compare with real Python: the files (main.py is the one that runs), and what is typed
PROGRAMS = {
    "input": ({"main.py": 'name = input("Name? ")\nn = int(input("Age? "))\nprint("Hi", name, n + 1)\n'},
              ["Ada", "36"]),
    "ask until it is a number": ({"main.py": '''
def ask(prompt):
    while True:
        try:
            number = int(input(prompt))
            break
        except ValueError:
            print("Try again")
    return number

print(ask("? "))
try:
    int("later")
except ValueError as error:
    print(error)
for i in range(3):
    try:
        if input("skip? ") == "y":
            continue
        print("kept", i)
    finally:
        print("finally", input("done? "))
    print("end", i)
'''}, ["x", "5", "n", "a", "y", "b", "n", "c"]),
    "break and continue in try and with": ({"main.py": '''
for i in range(3):
    try:
        if i == 1:
            continue
        print("a", i)
    finally:
        print("f", i)
    print("after", i)

for i in range(3):
    try:
        if i == 1:
            break
        print("a", i)
    finally:
        print("f", i)
    print("after", i)

def f():
    for i in range(3):
        try:
            if i == 1:
                continue
            print("a", i)
        except ValueError:
            print("no")
        finally:
            print("f", i)
        print("after", i)
f()

def f():
    for i in range(3):
        try:
            if i == 1:
                return i
        finally:
            print("f", i)
print(f())

for i in range(3):
    try:
        int("x")
    except ValueError:
        continue
    finally:
        print("f", i)
    print("after", i)

i = 0
while i < 4:
    i += 1
    try:
        for j in range(3):
            if j == 1:
                continue
            print(i, j)
        if i == 2:
            continue
        print("end", i)
    finally:
        print("f", i)

for i in range(2):
    try:
        try:
            continue
        finally:
            print("inner")
    finally:
        print("outer")
    print("no")

for i in range(3):
    with open("a.txt", "w") as f:
        if i == 1:
            continue
        print("w", i)
    print("after", i)

for x in ["1"]:
    try:
        n = int(x)
        break
    except ValueError:
        print("again")
print("next")
try:
    int("bad")
except (TypeError, ValueError) as error:
    print("later:", error)

def ask(items):
    for x in items:
        try:
            n = int(x)
            if n > 1:
                continue
            break
        except ValueError:
            print("again")
    return int("bad")
try:
    ask(["2", "1"])
except ValueError as e:
    print("outer", e)

def f():
    try:
        return 1
    finally:
        int("x")
try:
    f()
except ValueError:
    print("ok")

for i in range(3):
    try:
        1 / 0
    except ZeroDivisionError:
        if i == 1:
            break
        print("h", i)
    else:
        print("e")
    finally:
        print("f", i)
    print("after", i)
try:
    int("bad")
except (TypeError, ValueError) as error:
    print("later:", error)

def g():
    for i in range(4):
        try:
            if i % 2:
                continue
            yield i
        finally:
            print("f", i)
        print("after", i)
print(list(g()))

def f():
    for i in range(3):
        with open("b.txt", "w") as a:
            with open("c.txt", "w") as b:
                if i == 1:
                    break
                print(i)
            print("in", i)
        print("after", i)
    return a.closed, b.closed
print(f())
try:
    int("q")
except (TypeError, ValueError) as error:
    print("later:", error)

for i in range(3):
    try:
        with open("b.txt", "w") as a:
            if i == 1:
                continue
            print("w", i)
        print("t", i)
    finally:
        print("f", i, a.closed)
    print("after", i)

def f():
    for i in range(2):
        for j in range(3):
            try:
                try:
                    if j == 1:
                        break
                    print(i, j)
                except ValueError:
                    pass
                print("mid", i, j)
            finally:
                print("fin", i, j)
        print("row", i)
f()

while True:
    try:
        break
    finally:
        try:
            int("x")
        except ValueError:
            print("inner")
print("done")

for i in range(2):
    try:
        try:
            continue
        except ValueError:
            pass
    except TypeError:
        pass
try:
    "a" + 1
except (TypeError, ValueError) as error:
    print("later:", error)
'''}, []),
    "vars, zip, and exit": ({"main.py": '''
def f():
    try:
        exit("bye")
    except SystemExit as e:
        print("caught", e, e.args)
f()
try:
    quit()
except SystemExit as e:
    print("none", e.args[:0])

class A:
    size = 3
    def __init__(self): self.x = 1; self.name = "b"
a = A()
print(vars(a), vars(A)["size"])
vars(a)["y"] = 2
print(a.y)
class B(A):
    def __repr__(self): return "B(" + ", ".join(f"{k}={v!r}" for k, v in vars(self).items()) + ")"
print(B())
import math
print(vars(math)["pi"])
try:
    vars(3)
except TypeError as error:
    print(error)

print(list(zip([1, 2], "ab", strict=True)), list(zip([1], [2, 3], strict=False)), list(zip(strict=True)))
print(dict(zip(["a"], [1], strict=True)))
for a, b in zip([1, 2], (n for n in [3, 4]), strict=True):
    print(a, b)
z = zip([1], [2], strict=True); print(next(z), next(z, "end"))
for args in ([1], [2, 3]), ([1, 2], [2]), ([1], [1], [1, 2]), ([1, 2], [1, 2], [1]), ([], [1]), ([1], []):
    try:
        for t in zip(*args, strict=True): print(t)
    except ValueError as e:
        print(e)

try:
    zip([1], loose=True)
except TypeError as error:
    print(error)

def slow():
    for i in range(3):
        t = 0
        for j in range(400000): t += 1
        yield i
print(list(zip(slow(), "abc", strict=True)))

print("end")
exit(0)
'''}, []),
    "ids": ({"main.py": '''
class D: pass
a = D(); b = a; c = D()
print(id(a) == id(b), id(a) == id(c), id(a) % 16, id(a) > 2**40)
print(repr(a) == f"<__main__.D object at {hex(id(a))}>", str(a) == repr(a), f"{a}" == repr(a), object.__repr__(a) == repr(a))
def f(): pass
print(repr(f) == f"<function f at {hex(id(f))}>")
g = (i for i in [1])
print(repr(g).endswith(f" at {hex(id(g))}>"))
print(repr(object()).startswith("<object object at 0x"))
class E(D):
    def __repr__(self): return "E:" + super().__repr__()[:20]
    def m(self): pass
print(E(), [E()])
print(repr(a.__class__), repr(D()).startswith("<__main__.D object at 0x"))
print(repr(E().m)[:22])
x = 5; y = 2 + 3
print((id(x) == id(y)) == (x is y), id(True) == id(1), id("ab") == id("a" + "b"), id(None) == id(None), id(1.5) == id(1.5))
nan = float("nan"); print(id(nan) == id(nan), nan is nan)
print([] is [], id([1]) != id(a))
l = [1]; m = l[:]; n = l
print(id(l) == id(m), id(l) == id(n)); l.append(2); print(id(l) == id(n))
import copy
q = [[1], [2]]; r = copy.deepcopy(q); r[0].append(3); print(q, r)
print(repr(lambda: 1).startswith("<function <lambda> at 0x"))
'''}, []),
    "equality and hashing": ({"main.py": '''
class Point:
    def __init__(self, x):
        self.x = x

    def __eq__(self, other):
        if not isinstance(other, Point):
            return NotImplemented
        return self.x == other.x

class Child(Point):
    pass

class Hashed(Point):
    def __eq__(self, other):
        return self.x == other.x

    def __hash__(self):
        return hash(self.x)

class Opposite:
    def __ne__(self, other):
        return False

class Plain:
    pass

print(Point(1) == Point(1), Point(1) != Point(1), Point(1) != Point(2), Point(1) != 3)
print([Point(1)] != [Point(1)], Child(1) != Child(1), Child(1) != Point(2), Opposite() != 1)
print(len({Hashed(1), Hashed(1), Hashed(2)}), Point.__hash__, Child.__hash__)
for value in [Point(1), Child(1)]:
    try:
        print({value})
    except TypeError as error:
        print("unhashable" in str(error))
plain = Plain()
print(len({plain, plain, Plain()}), plain != plain, plain != Plain())
'''}, []),
    "Counter and namedtuple": ({"main.py": '''
from collections import Counter, namedtuple

counts = Counter("aab")
counts["z"] = -1
counts.update("bbbb")
print(counts, str(counts), [Counter("abb")], Counter())
print(list(counts), dict(counts), counts + Counter("q"), Counter({"a": 1, "b": "x"}))

Point = namedtuple("Point", "x y z")
Pair = namedtuple("Pair", ["a", "b"], defaults=[5])
print(Point(1, 2, z=3), Pair(1), Pair(b=1, a=2))
calls = [lambda: Point(), lambda: Point(1), lambda: Point(1, 2), lambda: Point(1, 2, 3, 4), lambda: Point(1, 2, 3, w=4),
         lambda: Point(1, 2, x=3), lambda: Pair(), lambda: Pair(1, 2, 3)]
for call in calls:
    try:
        print(call())
    except TypeError as error:
        print(error)
'''}, []),
    "imports": ({
        "main.py": "import helper\nfrom helper import double as d\nprint(helper.SIZE, d(4), __name__)\n",
        "helper.py": 'SIZE = 3\n\ndef double(n):\n    return n * 2\n\nprint("in", __name__)\n'
                     'if __name__ == "__main__":\n    print("not printed")\n',
    }, []),
    "own module hides the library's": ({"main.py": "import random\nprint(random.pick())\n",
                                        "random.py": "def pick():\n    return 4\n"}, []),
    "files": ({
        "main.py": 'with open("names.txt") as file:\n    names = [line.strip() for line in file]\n'
                   'with open("out.txt", "w") as file:\n    file.write(str(len(names)) + "\\n")\n'
                   '    file.writelines(["a\\n", "b\\n"])\n'
                   'with open("out.txt", "a") as file:\n    file.write("end")\n'
                   'print(names, open("out.txt").read())\nopen("empty.txt", "w").close()\n',
        "names.txt": "Ada\nBo\n",
    }, []),
    "files in an imported module": ({
        "main.py": "import helper\nprint(helper.load())\n",
        "helper.py": 'def load():\n    try:\n        return open("no.txt").read()\n'
                     '    except FileNotFoundError:\n        return "missing"\n',
    }, []),
    "closed file": ({"main.py": 'file = open("a.txt", "w")\nfile.close()\ntry:\n    file.write("x")\n'
                                "except ValueError as error:\n    print(error)\n"}, []),
    "files never closed": ({"main.py": """
def save(names):
    file = open("names.txt", "w")
    for name in names:
        file.write(name + "\\n")


def load():
    return open("names.txt").read().split()


def log(message):
    open("log.txt", "a").write(message + "\\n")


save(["Ada", "Bo"])
print(load())
log("one")
log("two")
save(["Cy"])
print(load(), file=open("copy.txt", "w"))
last = open("last.txt", "w")
last.write("a")
print("b", file=last)
"""}, []),
    "decimals": ({"main.py": """
numbers = [0.0, -0.0, 0.07, 0.1 + 0.2, 2.675, 4.25, -4.25, 0.5, 1.5, 2.5, 1 / 3, 5 * 1.60934, 99.99, 9.995, -0.04,
           0.0001, 0.00001, 1.5e-7, 5e-324, 999999.5, 1234567.891, 1e15, 1e16, 1.7e25, 1.7976931348623157e308]
for x in numbers:
    print(x, [x], str(x), round(x), round(x, 1), round(x, 2), round(x, -1), round(x, None))
for x in numbers + [float("inf"), float("-inf"), float("nan"), 7, -1234567, 10**20]:
    for spec in [".0f", ".1f", ".2f", "f", ".25f", "e", ".0E", ".3e", "g", ".3g", "G", ".2%", "%", "8.1f", "<8.1f|",
                 "*^11.2f", "+.1f", " .1f", "08.1f", ",.2f", "015,.1f", "0=+12.1f", "#.0f", "#.3g"]:
        if spec.endswith("|"):
            print(x, spec, format(x, spec[:-1]) + "|")
        else:
            print(x, spec, format(x, spec))
for x in numbers:
    print(f"{x}, {x:} {x:,} {x:.3} {x:12}")
    print("{:.1f} {:>9.2f}".format(x, x), "%f %.1f %.2f%% %8.1f %-8.1f| %+.1f %08.2f %e %.3G %s" % ((x,) * 10))
print("%d %i %s %.1f %5s %x" % (3.9, -3.9, "50%", 2.25, "z", 255), "%(a).1f %(b)s" % {"a": 0.25, "b": 1}, "%.1f" % 0.35)
for k in range(2000):
    print(round(k / 1000, 2), f"{k / 80:.1f}", k * 1.1, k / 7)
"""}, []),
    "decimal errors": ({"main.py": """
for attempt in [lambda: "%.1f" % "a", lambda: "%.1f %.1f" % (1.0,), lambda: round(float("inf")), lambda: round(float("nan")),
                lambda: format(1.5, "d"), lambda: 1.0 // 0]:
    try:
        attempt()
        print("no error")
    except (TypeError, ValueError, OverflowError) as error:
        print(type(error).__name__, error)
    except ZeroDivisionError:
        print("divided by zero")
"""}, []),
    "infinity and very large floats": ({"main.py": """
import math
import statistics

inf, nan = float("inf"), float("nan")
for a, b in [(inf, 2), (nan, 2), (-inf, 2), (2, nan), (0.0, 3), (-1e308, 3.0)]:
    print(a // b, divmod(a, b))
print(2 // nan, 5.0 // inf, -5.0 // inf, inf // inf)
print(statistics.mean([1e308, 1e308]), statistics.mean([1.7976931348623157e308] * 3), statistics.pstdev([1e308, -1e308]))
print(math.hypot(1e308, 0), math.hypot(3e307, 4e307), math.hypot(1.7e308, 1.7e308), math.dist([1e308], [0]))
print(statistics.mean([5e-324, 5e-324]), statistics.mean([0.1, 0.2, 0.4]), math.hypot(0.1, 0.2), math.hypot(1, 1))
"""}, []),
    "names from random and statistics": ({"main.py": """
math = "my value"
from random import *
from statistics import *
print(math, mean([1, 2]), 1 <= randint(1, 6) <= 6)
"""}, []),
    "product of inputs": ({"main.py": """
import math
print(math.prod(int(input()) for i in range(2)), math.prod([]), math.prod([2, 0.5], start=3))
"""}, ["6", "7"]),
    "ellipsis": ({"main.py": """
from typing import Callable
Pair = tuple[int, ...]
Work = Callable[..., int]
x = ...
f = lambda: ...
def g(a=...):
    return ...
def later(): ...
class Empty: ...
...
print(x, [f()], g() is x, x == ..., bool(...), type(x).__name__, later(), f"{x}")
"""}, []),
    "messages of the program's own errors": ({"main.py": """
import sys


def average(numbers):
    if not numbers:
        raise ValueError("min() arg is an empty sequence")
    return sum(numbers) / len(numbers)


class Odd:
    def __round__(self):
        raise TypeError("a float is required")

    def __format__(self, spec):
        raise ValueError("Invalid format specifier")


def check(message):
    assert False, message


for attempt in [
    lambda: check("bad input"),
    lambda: check("Bob is not in list"),
    lambda: check("sort is not yet implemented"),
    lambda: sys.exit("bad input"),
    lambda: exit("Bob is not in list"),
    lambda: max([[1, 2], []], key=average),
    lambda: min([[1, 2], []], key=average),
    lambda: max([]),
    lambda: round(Odd()),
    lambda: f"{Odd():.2f}",
]:
    try:
        attempt()
    except (Exception, SystemExit) as error:
        print(type(error).__name__, error, error.args)
"""}, []),
    "sums and division of floats": ({"main.py": """
class Money:
    def __init__(self, amount):
        self.amount = amount

    def __radd__(self, other):
        return other + self.amount


print(sum([0.1] * 10), sum([1, 2, 0.1, 0.2]), sum([1e100, 1, -1e100]), sum([0.1, 0.2], 0.3), sum([]), sum([1, 2]))
print(sum(x / 10 for x in range(100)), sum([[1], [2]], []), sum([0.1, Money(0.2), 0.3]), sum([1.5, 2], start=1))
for a in [1, 1.0, -1.0, 0.3, 7.5, -7.5, 1e17]:
    for b in [0.1, -0.1, 0.3, 2.5, -2.0, 3]:
        print(a // b, a % b, divmod(a, b))
"""}, []),
    "integers": ({"main.py": """
numbers = [0, 1, -1, 2, -3, 7, 10, 255, -256, 2**31, -2**31 - 1, 2**40 + 12345, 2**53 - 1, 2**53 + 1, -10**17, 3 * 10**20 + 7]
for a in numbers:
    print(a, ~a, -a, abs(a), a.bit_length(), bool(a), bool(a * 0), [5][a * 0], round(a, -1), round(a, -17), round(a, 2))
    for b in numbers:
        print(a, b, a & b, a | b, a ^ b)
        if b:
            print(a // b, a % b, divmod(a, b), a / b, float(a % b))
    for n in [0, 1, 5, 31, 32, 40, 64]:
        print(a << n, a >> n)
    for n in [-2, -1, 0, 1, 2, 5]:
        if a or n >= 0:
            print(a**n, pow(a, n), pow(a, n, 97) if n >= 0 else "", pow(a, n, -10**18) if n >= 0 else "")
print(10**400 / 10**399, 5**300 / 3, 3 / 5**300, 2**40 >> 3, pow(7, 2**70, 10**9 + 7), (2**64) ** 0 == [1][0])
print(True & False, True | False, True ^ True, True & 3, {1, 2} & {2}, True << 40)

value = 5381
for ch in "hello world":
    value = ((value << 5) + value + ord(ch)) & 0xffffffff
print(value, value ^ (value >> 16))
value >>= 2
value |= 2**40
value &= ~1
print(value)

for attempt in [lambda: 0**-1, lambda: 10**400 / 3, lambda: 1 << -1, lambda: 1 >> -1]:
    try:
        print(attempt())
    except (ZeroDivisionError, OverflowError, ValueError) as error:
        print(type(error).__name__, error)
for attempt in [lambda: 2**70 // 0, lambda: 2**70 % 0, lambda: 2**70 / 0, lambda: 1 & 1.5, lambda: 1 | "a"]:
    try:
        print(attempt())
    except (ZeroDivisionError, TypeError) as error:
        print(type(error).__name__)
"""}, []),
    "random": ({"main.py": """
import random

for seed in [0, 1, 42, 122, -5, 2**32, 10**30, 0.5, 3.14, -1.0, True] + list(range(100, 150)):
    random.seed(seed)
    print(seed, random.random(), random.randint(1, 6), random.randint(-5, 10**12), random.randint(0, 2**100))
    print(random.choice("abcdefg"), random.choice([1]), random.randrange(7), random.randrange(3, 99))
    print(random.randrange(0, 100, 7), random.randrange(50, -50, -3), random.uniform(1, 10), random.triangular(0, 10, 3))
    cards = list(range(20))
    random.shuffle(cards)
    print(cards, random.sample(cards, 5), random.sample(range(1000), 4), random.sample("abc" * 40, 30))
random.seed(3)
print(round(random.gauss(0, 1), 9))
random.seed(3)   # forgets the second number that gauss() made
print(round(random.gauss(0, 1), 9), round(random.normalvariate(5, 2), 9))

for attempt in [lambda: random.randint(5, 1), lambda: random.randint(1.5, 2), lambda: random.randrange(0),
                lambda: random.randrange(5, 1, 2), lambda: random.choice([]), lambda: random.sample([1, 2], 3),
                lambda: random.sample({1, 2}, 1), lambda: random.seed([1])]:
    try:
        print(attempt())
    except (ValueError, TypeError, IndexError) as error:
        print(type(error).__name__, error)
"""}, []),
    "letters": ({"main.py": """
words = ["", "Zoë", "élan", "ÉLAN", "Élan Vital", "naïve café", "it's bill's", "O'Brien-Smith", "2x", "ABC", "aB c",
         "Ñandú", "ñ", "straße", "ß", "日本語", "½", "Ⅷ", " ", "a_b", "é1", "İstanbul", "Ωμέγα", "пРИВЕТ мир", "😀 a",
         "Hello World", "Hello world", "don’t", "1st", "ʰ", "ª"]
for word in words:
    print(word, word.isalpha(), word.isalnum(), word.islower(), word.isupper(), word.istitle(), sep="|")
    print(word.title(), word.capitalize(), word.swapcase(), word.upper(), word.lower(), sep="|")
for code in range(0x250):
    ch = chr(code)
    print(code, ch.isalpha(), ch.isalnum(), ch.islower(), ch.isupper(), ch.istitle())
"""}, []),
    "type hints": ({"main.py": """
Grid = list[list[int]]
name: str
count: int | None = None
grid: Grid = [[i] for i in range(2)]
names: "list[Undefined]" = []
later: Undefined = print("printed once")
pair: tuple[int, ...] = (1, 2)


class Dog:
    name: str
    legs: int = 4

    def __init__(self, name: str | None, owner: "Person | None" = None) -> None:
        self.name: str | None = name
        self.age: int
        self.owner = owner


def find(dogs: list[Dog], name: str) -> Undefined | None:
    found: Dog | None = None
    for dog in dogs:
        same: bool
        if dog.name == name:
            same = True
        else:
            other: str
            same = False
        while same:
            found: Dog | None = dog
            break
    return found


name = "Rex"
print(name, count, grid, names, later, pair, Dog.legs)
print(find([Dog("Bo"), Dog("Rex")], "Rex").name, find([], ""))
"""}, []),
    "help": ({"main.py": """
import math
import convert


def double(n: int, *more: int, times=2, **rest) -> int:
    \"\"\"Return twice n.

    Args:
        n: A number.
    \"\"\"
    return n * times


def outer():
    \"\"\"
    Start on the next line.

        Keep this indented.
    \"\"\"
    def inner(name: str):
        pass
    help(inner)


class Animal:
    def __init__(self, name: str) -> None:
        self.name = name

    def speak(self):
        \"\"\"Make a sound.\"\"\"


class Cat(Animal):
    \"\"\"A cat.\"\"\"

    def __init__(self, name):
        self.name = name

    def speak(self, loud: bool = False) -> None:
        \"\"\"Meow.\"\"\"


for thing in [double, outer, convert.to_miles, Cat("a").speak, Animal.speak, abs, len, math.sqrt, math.exp, "a".upper,
              str.upper, [].append]:
    help(thing)
outer()
help("len")
""", "convert.py": """
def to_miles(km: float) -> float:
    \"\"\"Convert kilometers to miles.\"\"\"
    return km / 1.60934
"""}, []),
    "format and abs errors": ({"main.py": """
class Dog:
    pass


for value in [None, [1], (1, 2), {"a": 1}, {1}, Dog(), print]:
    for spec in [".2f", "5", ">10"]:
        try:
            print(format(value, spec))
        except TypeError as error:
            print(error)
print(f"{None} {[1]} {None!s:>6} {True:5} {True:d} {True}", format(None))
for value in ["a", None, [1], Dog()]:
    try:
        print(abs(value))
    except TypeError as error:
        print(error)
"""}, []),
    "json": ({"main.py": """
import collections
import json

for text in ["1.0", "1", "-0", "1e3", "1E-2", "12345678901234567890123", "-9007199254740993",
             '{"2": 1, "1": 2, "b": 3, "a": {}, "2": 9}', "[ ]", "{ }", "[true, false, null]", "[NaN, -Infinity, 1e999]",
             r'"\\u00e9\\ud83d\\ude00\\n\\/\\"\\\\"', ' [1 , 2.50,"x" ]\\n', '{"__proto__": 1}']:
    value = json.loads(text)
    print(repr(value), type(value))
    print(json.dumps(value), json.dumps(value, ensure_ascii=False), json.dumps(value, indent=2))
for text in ["", "  ", "{", "{bad", '{"a"', '{"a":', '{"a" 1}', '{"a": 1', '{"a": 1,}', '{"a": 1 "b": 2}', "[", "[1", "[1,",
             "[1,]", "[1 2]", "[,]", '"abc', '"a\\\\', '"a\\\\q"', '"a\\\\u12G4"', '"a\\nb"', "1 2", "[1]\\n\\n x", "01", "-", "1.",
             "True", "{'a': 1}", '{"a": 1}}', "[1,\\n2,\\n x]", '{"é": x}', None, {}]:
    try:
        print(json.loads(text))
    except json.JSONDecodeError as error:
        print(error, error.lineno, error.colno, error.pos, error.msg)
    except TypeError as error:
        print(error)
data = {"b": [1, 2.0, True, None, 'x"\\n\\t\\x01/é😀'], "a": {"z": (), "y": [], "x": {}}, 3: 1, 2.5: 2, None: 3, True: 4,
        "big": 10**25, "float": 0.1 + 0.2, "nested": [[1, [2]], {"q": [{}]}]}
for options in [{}, {"indent": 4}, {"indent": 0}, {"indent": "\\t"}, {"separators": (",", ":")}, {"ensure_ascii": False}]:
    print(json.dumps(data, **options))
print(json.dumps({"b": 1, "a": [{"d": 1, "c": 2}]}, sort_keys=True, indent=1))
print(json.dumps(collections.Counter("aab")), json.dumps(collections.defaultdict(list, {"a": [1]})))
print(json.dumps([{1, 2}], default=list), json.dumps({(1, 2): 3, "a": 1}, skipkeys=True))
circle = []
circle.append(circle)
for value in [{1}, [print], {(1,): 2}, circle]:
    try:
        json.dumps(value)
    except (TypeError, ValueError) as error:
        print(type(error).__name__, error)
with open("a.json", "w") as file:
    json.dump(data, file, indent=2)
with open("a.json") as file:
    print(json.load(file))
"""}, []),
    "csv": ({"main.py": """
import csv
print(csv.QUOTE_ALL)
rows = [['a', 'b c', 'say "hi"', 'x,y'], [1, 2.5, None, True], ['line\\nbreak', ' lead', 't\\tb', ''], [], [''], [None], ['', ''], ('q', 'z'), 'abc', {'k': 1}, ["'"], ['"'], [1e+20, 10 ** 20]]
for kw in [{}, {'delimiter': ';'}, {'delimiter': '\\t'}, {'lineterminator': '\\n'}, {'quoting': csv.QUOTE_ALL}, {'quoting': csv.QUOTE_NONNUMERIC}, {'quotechar': "'"}, {'dialect': 'excel-tab'}]:
    with open('a.csv', 'w', newline='') as f:
        w = csv.writer(f, **kw)
        print(w.writerow(rows[0]))
        w.writerows(rows[1:])
    with open('a.csv', newline='') as f:
        print(repr(f.read()))
    with open('a.csv') as f:
        print(f.readlines())
    kw.pop('lineterminator', None)
    with open('a.csv', newline='') as f:
        r = csv.reader(f, **{} if kw.get('quoting') == 2 else kw)
        for row in r:
            print(r.line_num, row)
for text in ['a,b\\n1,2\\n', 'a,"b""c",d"e"f\\n', '"a"b,c', '"a" ,"b"', '"open\\nx,1\\n', '\\n\\na\\n', 'a,\\n', ',', '"",""', ' a, "b"', '\"\"\""', '"a""', 'x\\r\\ny\\r\\n']:
    lines = text.splitlines(True)
    print(list(csv.reader(lines)), list(csv.reader(lines, skipinitialspace=True)), list(csv.reader(lines, delimiter='b')))
print(list(csv.reader(['1,"2",3.5'], quoting=csv.QUOTE_NONNUMERIC)))
r = csv.reader(['h1,h2', '1,2'])
print(next(r))
print([row for row in r])
try:
    next(r)
except StopIteration:
    print('stop')
d = csv.DictReader(['a,b', '', '1,2', '3', '4,5,6,7'])
print(d.fieldnames)
for row in d:
    print(row, d.line_num)
print(list(csv.DictReader(['1,2', '3'], fieldnames=['x', 'y'], restval='?')), list(csv.DictReader(['a|b', '1|2|3'], delimiter='|', restkey='more')))
print(list(csv.DictReader([])), csv.DictReader([]).fieldnames)
with open('d.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['name', 'n'])
    w.writeheader()
    w.writerow({'n': 1, 'name': 'Zoë, x'})
    w.writerows([{'name': 'b'}, {'n': 3}])
    for bad in [{'z': 1, 'name': 2}]:
        try:
            w.writerow(bad)
        except ValueError as e:
            print(e)
    csv.DictWriter(f, ['name'], extrasaction='ignore', restval='-').writerow({'z': 1})
print(open('d.csv').read())

def attempt(fn):
    try:
        print(fn())
    except (csv.Error, TypeError, ValueError) as e:
        print(type(e).__name__, e)
attempt(lambda: csv.writer(open('e.csv', 'w')).writerow(5))
attempt(lambda: csv.writer('x'))
attempt(lambda: csv.reader(5))
attempt(lambda: list(csv.reader([5])))
attempt(lambda: csv.reader([], delimiter='ab'))
attempt(lambda: csv.reader([], delimiter=''))
attempt(lambda: csv.reader([], delimiter=5))
attempt(lambda: csv.writer(open('e.csv', 'w'), delimiter=', '))
"""}, []),
    "exception classes": ({"main.py": """
class Bad(Exception):
    def __init__(self, value):
        super().__init__(f"bad {value}")
        self.value = value


class Worse(Bad):
    pass


class Plain(ValueError):
    def __init__(self, a, b=2):
        self.a = a


class Two(ValueError):
    def __init__(self, a, b):
        Exception.__init__(self, a, b)


class Default(Exception):
    def __init__(self, message="none given"):
        self.message = message
        super().__init__(self.message)


for make in [lambda: Bad(1), lambda: Bad(value=1), lambda: Worse(2), lambda: Plain(3), lambda: Two(4, 5), lambda: Default(),
             lambda: Default("given"), lambda: ValueError("a", 1), lambda: Exception()]:
    try:
        raise make()
    except Exception as error:
        print(type(error).__name__, f"[{error}]", error.args)
"""}, []),
    "str and repr": ({"main.py": """
class A:
    def __init__(self, n):
        self.n = n

    def __str__(self):
        text = f"A{self.n}"
        return text

    def __repr__(self):
        text = "R" + repr(self.n)
        return text


class Text(str):
    def __str__(self):
        return "text"


class Number(int):
    def __repr__(self):
        return "number"


class Format:
    def __format__(self, spec):
        return "format" + spec

    def __repr__(self):
        return "repr"


class Error(Exception):
    def __repr__(self):
        return "error"


class Bad:
    def __str__(self):
        return 5

    def __repr__(self):
        return None


class Label:
    text = f"{A(5)}" + str(A(6))


class Slow:   # over 0.1 seconds, when Skulpt pauses
    def __str__(self):
        total = 0
        for i in range(400000):
            total += i
        return str(total)


a = A(1)
print(a, 5, sep="-", end="!\\n")
print(*[a, a])
print(f"{a} {a!s} {a!r} {a!s:>5}|{a!r:<4}|{[a]} {[a]!r}")
print([a], (a,), {"k": a}, str([a]), "{} {!r}".format(a, a), format(a), " ".join(map(str, [a, a])))
for value in [Text("q"), Number(3), Format(), Error("m"), ValueError("v")]:
    print(value, str(value), repr(value), f"{value}", f"{value!r}", f"{value!s}", [value])
print(f"{Format():>3}", str(), str(object=5), Label.text)
print([f"{x}" for x in [a]], list(f"{A(i)}" for i in range(2)), (lambda x: f"<{x!r}>")(a))
slow = Slow()
text = f"{slow}"
print(slow, text, str(slow))
for attempt in [lambda: print(Bad()), lambda: str(Bad()), lambda: repr(Bad()), lambda: f"{Bad()}", lambda: f"{Bad()!r}",
                lambda: f"{a:>5}", lambda: repr(), lambda: repr(1, 2)]:
    try:
        attempt()
    except TypeError as error:
        print(error)
"""}, []),
    "input in str": ({"main.py": """
class Asks:
    def __str__(self):
        return input("Name? ")


asks = Asks()
print(asks)
text = f"{asks}"
print(text, str(asks))
"""}, ["Ada", "Bob", "Cy"]),
    "super": ({"main.py": """
class Animal:
    def __init__(self, name):
        self.name = name

    def __repr__(self):
        print("(repr)")
        return f"Animal({self.name!r})"

    def __str__(self):
        return self.name


class Cat(Animal):
    def __init__(self, name, age):
        super().__init__(name)
        self.age = age

    def __repr__(self):
        return "Cat, " + super().__repr__()

    def __str__(self):
        return f"{super().__str__()}, {self.age}"


class Kitten(Cat):
    def __init__(self, name):
        super().__init__(name, 0)

    def __str__(self):
        return super().__str__() + "!"


class Window(Animal):
    def __init__(self):
        super().__init__("window")


for animal in [Cat("Tom", 3), Kitten("Kit"), Window()]:
    print(animal)
    print([animal])


def outside():
    return super()


try:
    outside()
except RuntimeError as error:
    print(error)
"""}, []),
    "math": ({"main.py": """
import math

for attempt in [
    lambda: math.log2(0),
    lambda: math.log2(-1),
    lambda: math.log2(-0.5),
    lambda: math.log10(0),
    lambda: math.log(0.0),
    lambda: math.log(5, 1),
    lambda: math.log(8, 2),
    lambda: math.log2(2**70),
    lambda: math.log(2**2000),
    lambda: math.sqrt(-1),
    lambda: math.asin(2),
    lambda: math.acos(-1.5),
    lambda: math.atanh(1),
    lambda: math.acosh(0),
    lambda: math.sin(math.inf),
    lambda: math.cosh(1000),
    lambda: math.exp(1000),
    lambda: math.sqrt('4'),
    lambda: math.sqrt(10**400),
    lambda: math.sqrt(math.nan),
    lambda: math.ceil(math.inf),
    lambda: math.floor(math.nan),
    lambda: math.trunc(1e18),
    lambda: math.trunc(-2.7),
    lambda: math.floor(1e300),
    lambda: math.ceil(10**30),
    lambda: math.floor(True),
    lambda: math.ceil('a'),
    lambda: math.factorial(-1),
    lambda: math.factorial(2.0),
    lambda: math.factorial(25),
    lambda: math.isqrt(99),
    lambda: math.isqrt(2**200 + 5),
    lambda: math.isqrt(-1),
    lambda: math.isqrt(2.0),
    lambda: math.comb(5, 2),
    lambda: math.comb(100, 50),
    lambda: math.comb(2, 5),
    lambda: math.comb(-1, 2),
    lambda: math.perm(5),
    lambda: math.perm(5, 2),
    lambda: math.prod([1, 2, 3]),
    lambda: math.prod([1.5, 2], start=3),
    lambda: math.prod([]),
    lambda: math.prod(range(1, 30)),
    lambda: math.gcd(12, 18, 27),
    lambda: math.gcd(-4),
    lambda: math.lcm(4, 6, 10),
    lambda: math.lcm(0, 5),
    lambda: math.lcm(1.5),
    lambda: math.dist([0, 0], [3, 4]),
    lambda: math.dist((1, 2, 3), (4, 5, 7)),
    lambda: math.dist([1], [1, 2]),
    lambda: math.hypot(1, 2, 3),
    lambda: math.hypot(1.1, 2.2),
    lambda: math.hypot(1e200, 1e200),
    lambda: math.cbrt(-8),
]:
    try:
        print(repr(attempt()))
    except (OverflowError, ZeroDivisionError, TypeError, ValueError) as error:
        print(type(error).__name__, error)
"""}, []),
    "statistics": ({"main.py": """
import statistics

for attempt in [
    lambda: statistics.mean([1, 2, 3]),
    lambda: statistics.mean([1, 2]),
    lambda: statistics.mean([0.1] * 3),
    lambda: statistics.mean([1e16, 1, -1e16]),
    lambda: statistics.fmean([1, 2, 3]),
    lambda: statistics.mean(x for x in [2.5, 4]),
    lambda: statistics.median([3, 1, 2]),
    lambda: statistics.median([4, 1, 3, 2]),
    lambda: statistics.median_low([4, 1, 3, 2]),
    lambda: statistics.median_high([4, 1, 3, 2]),
    lambda: statistics.mode('banana'),
    lambda: statistics.mode([2, 1, 1, 2]),
    lambda: statistics.multimode('aabbc'),
    lambda: statistics.stdev([1, 2, 4]),
    lambda: statistics.stdev([5, 5]),
    lambda: statistics.stdev([0.1, 0.25, 7.3]),
    lambda: statistics.pstdev([1, 2, 4]),
    lambda: statistics.variance([1, 3]),
    lambda: statistics.variance([1.5, 2.25, 9], 4),
    lambda: statistics.pvariance([1, 2, 4]),
    lambda: statistics.mean([]),
    lambda: statistics.median([]),
    lambda: statistics.mode([]),
    lambda: statistics.stdev([1]),
    lambda: statistics.mean(['a']),
]:
    try:
        print(repr(attempt()))
    except (OverflowError, ZeroDivisionError, TypeError, ValueError) as error:
        print(type(error).__name__, error)
"""}, []),
    "string methods": ({"main.py": """
import string

for attempt in [
    lambda: 'TestHook'.removeprefix('Test'),
    lambda: 'a.py'.removesuffix('.py'),
    lambda: 'a'.removesuffix(''),
    lambda: 'a'.removeprefix('b'),
    lambda: 'a'.removeprefix(5),
    lambda: 'Straße'.casefold(),
    lambda: ['ab c'.isprintable(), 'a\\nb'.isprintable(), ''.isprintable()],
    lambda: ['12'.isdecimal(), ''.isdecimal(), '1.5'.isdecimal(), '²'.isdecimal()],
    lambda: ['12'.isdigit(), '²'.isdigit(), '½'.isdigit(), '½'.isnumeric()],
    lambda: ['a1'.isidentifier(), '1a'.isidentifier(), 'a b'.isidentifier(), ''.isidentifier()],
    lambda: 'hello'.translate(str.maketrans('el', 'ip')),
    lambda: 'hello'.translate(str.maketrans('el', 'ip', 'o')),
    lambda: 'Hi, you!'.translate(str.maketrans('', '', string.punctuation)),
    lambda: 'hello'.translate({ord('h'): 'J', 101: None, ord('o'): 33}),
    lambda: str.maketrans({'a': 'b', 5: None}),
    lambda: str.maketrans('a', 'bc'),
    lambda: str.maketrans('a'),
]:
    try:
        print(repr(attempt()))
    except (OverflowError, ZeroDivisionError, TypeError, ValueError) as error:
        print(type(error).__name__, error)
"""}, []),
    "random.choices": ({"main.py": """
import random

for seed in range(20):
    random.seed(seed)
    print(random.choices("abc"), random.choices([1, 2, 3], k=4), random.choices("abcd", weights=[1, 2, 3, 4], k=5),
          random.choices("abcd", [10, 0, 5.5, 1], k=5), random.choices("ab", cum_weights=[1, 5], k=3), random.random())
for options in [{"weights": [1]}, {"weights": [0, 0]}, {"weights": [1, 2], "cum_weights": [1, 2]}]:
    try:
        random.choices([1, 2], **options)
    except (TypeError, ValueError) as error:
        print(error)
"""}, []),
    "typing and time": ({"main.py": """
import collections.abc
import sys
import time
import typing
from collections.abc import Iterable
from typing import Any, Callable, Dict, Final, List, Literal, Optional, TypeVar, Union, cast

T = TypeVar("T")
Grid = List[List[int]]
MaybeRow = Union[Dict[str, "Grid"], None]
SIZE: Final[int] = 5


def count(items: List[int], work: Callable[[int], str], *more: Any) -> Optional[Dict[str, int]]:
    grid: Grid = [[1]]
    return {work(1): len(items) + len(grid)}


def first(items: Iterable[T], mode: Literal["a", "b"] = "a") -> Optional[T]:
    for item in items:
        return item


def size(items: collections.abc.Sequence) -> int:
    return len(items)


print(count([1], str), first([7]), size("abc"), cast(int, "5"), SIZE, typing.List, T)
start = time.perf_counter()
print(type(start), time.perf_counter() >= start, type(time.monotonic()))
sys.stdout.write("written\\n")
"""}, []),
    "f-strings with new lines": ({"main.py": """
words = ["a", "b"]
print(f"{'\\n'.join(words)}")
print(f"One\\n{'\\n'}{'x\\ty'}{words[0] + '\\n'!r}")
print(f'{"\\n".join(f"{i}: {word}" for i, word in enumerate(words))}')
try:
    print(f"{5:5q5}")
except ValueError as error:
    print(error)
empty, shared = {}, {"a": 1} | {"b": 2}
print(empty, shared)

def later(): ...

print(later())
"""}, []),
    "error messages": ({"main.py": """
import math


class Dog:
    def __init__(self, name, age):
        self.name = name

    def bark(self, times=1):
        pass


class NotFound(LookupError):
    pass


def three(a, b, c):
    pass


def keyword(a, *, key):
    pass


def two_values(values):
    x, y = values


def local():
    total += 1


def change(values):
    values[0] = 1


def use(manager):
    with manager:
        pass


def load_module():
    import no_such_module


def load_name():
    try:
        from math import no_such_name
    except ImportError as error:
        raise ImportError(str(error).split(" (")[0])   # Python adds where the module is


def own_message():
    raise ValueError("cannot concatenate 'str' and 'int' objects")


for attempt in [
    lambda: "a" + 1,
    lambda: 1 + "a",
    lambda: [1] + (2,),
    lambda: (1,) + [2],
    lambda: "abc"["a"],
    lambda: "abc"[1.5],
    lambda: None[0],
    lambda: len[0],
    lambda: change((1, 2)),
    lambda: change("abc"),
    lambda: 1 / 0,
    lambda: 1.5 // 0,
    lambda: 1 % 0,
    lambda: 0 ** -1,
    lambda: 0.0 ** -1,
    lambda: max([]),
    lambda: min("", key=len),
    lambda: [].pop(),
    lambda: [1].pop(5),
    lambda: [1].index(5),
    lambda: [1].remove(5),
    lambda: {"a": 1}["b"],
    lambda: {}[(1, "a")],
    lambda: {}.pop("a"),
    lambda: int([]),
    lambda: float(None),
    lambda: round("a"),
    lambda: ord(5),
    lambda: chr("a"),
    lambda: 5 in 5,
    lambda: 5 in "abc",
    lambda: ",".join([1]),
    lambda: reversed(5),
    lambda: isinstance(1, 2),
    lambda: Dog(),
    lambda: Dog("Rex"),
    lambda: Dog(1, 2, 3),
    lambda: Dog("Rex", 1).bark(1, 2),
    lambda: Dog("Rex", 1).bark(loud=True),
    lambda: three(),
    lambda: three(1),
    lambda: three(1, 2, 3, 4),
    lambda: three(1, a=2),
    lambda: keyword(1),
    lambda: [].append(1, 2),
    lambda: "a".upper(1),
    lambda: [1].insert(1),
    lambda: math.sqrt(),
    lambda: len(1, 2),
    lambda: two_values([1]),
    lambda: two_values([1, 2, 3]),
    lambda: two_values("abc"),
    lambda: two_values(5),
    local,
    lambda: use(5),
    load_module,
    load_name,
    own_message,
]:
    try:
        print(attempt())
    except Exception as error:
        print(type(error).__name__, error, error.args)
kinds = [ArithmeticError, LookupError, NameError, ImportError, SyntaxError, OSError]
for error in [IndexError, KeyError, ZeroDivisionError, OverflowError, UnboundLocalError, ModuleNotFoundError,
              IndentationError, FileNotFoundError, NotFound]:
    print(error.__name__, [issubclass(error, kind) for kind in kinds])
print(KeyError("a"), KeyError("a", 1), str(KeyError()), repr(KeyError("a")), OSError)
"""}, []),
    "flush": ({"main.py": """
file = open("a.txt", "w")
file.write("one")
file.flush()
print(open("a.txt").read())
file.write(" two")
file.close()
reading = open("a.txt")
reading.flush()
print(reading.read())
try:
    file.flush()
except ValueError as error:
    print(error)
"""}, []),
    "path with ./": ({"main.py": 'with open("./a.txt", "w") as file:\n    file.write("one")\n'
                                 'print(open("a.txt").read(), open("./a.txt").read())\n'
                                 'try:\n    open("./no.txt")\nexcept FileNotFoundError as error:\n    print(error)\n'}, []),
    "sys.exit": ({"main.py": 'import sys\nprint("before")\nsys.exit()\nprint("after")\n'}, []),
    "exit in a function": ({"main.py": 'def stop():\n    exit()\n\nstop()\nprint("after")\n'}, []),
    "class": ({"main.py": "class Dog:\n    def __init__(self, name):\n        self.name = name\n\n"
                          '    def __str__(self):\n        return f"Dog {self.name}"\n\n'
                          'dogs = [Dog(input()), Dog("Rex")]\nfor dog in dogs:\n    print(dog)\n'}, ["Indy"]),
    "comprehensions": ({"main.py": """
i = 5
nums = [3, 4]
print([i for i in nums], {i for i in nums}, {i: i * 2 for i in nums}, i)
print([i + j for i in nums for j in range(i) if i > j > 1], sum(i for i in nums), i)
print([[i * j for i in nums] for j in nums], [i for i in [i, i + 1]], i)
print([(lambda i: i + 1)(i) for i in nums], [(lambda n, k=i: n + i + k)(1) for i in nums])
print([sum(i for i in range(i)) for i in nums], [f"{i}{n}" for i, (n, _) in enumerate(["ab", "cd"])])
print([c.upper() for c in "ab" if c], [d["k"] for d in [{"k": i}]], [i for i in nums if i in [i for i in nums]])
print([name for name in "ab"], [abs(x) for x in map(lambda i: -i, nums)])


def f(n):
    result = [n for n in range(n)]
    return n, result


class A:
    x = [x for x in nums]


print(f(3), A.x)
try:
    [unused for unused in nums]
    print(unused)
except NameError as error:
    print(error)
"""}, []),
    "generator parameters": ({"main.py": """
def reserved(name, length=3):
    yield name
    name = name * 2
    yield name, length


def captured(x, step=2, default=1):
    def get():
        return x + step + default
    yield get()
    x += 1
    yield get()
    yield [x + step for _ in range(2)], sum(x * i for i in range(3))
    step = 10
    yield get(), default


class Team:
    def __init__(self, names):
        self.names = names

    def starts(self, name):
        for other in self.names:
            if any(other.startswith(ch) for ch in name):
                yield other


print(list(reserved("a")), list(reserved("b", 4)), list(captured(1)), list(captured(1, 5, 7)))
print(list(Team(["Ada", "Bo", "Cy"]).starts("AC")))
one, two = captured(1), captured(100)
print(next(one), next(two), next(one), next(two), next(one))
"""}, []),
}

# Programs that crash, to compare the error and the traceback with real Python's
CRASHES = {
    "in str": {"main.py": "class A:\n    def __str__(self):\n        return 1 / 0\n\n\ndef show(a):\n    print(f'{a}')\n\n\nshow(A())\n"},
    "in functions": {"main.py": "def a():\n    b(0)\n\ndef b(n):\n    return 1 / n\n\na()\n"},
    "in an imported file": {"main.py": "import helper\n\nhelper.f([])\n",
                            "helper.py": "# A comment\ndef f(nums):\n    return nums[0]\n"},
    "while importing": {"main.py": "x = 1\nimport helper\n", "helper.py": "y = z\n"},
    "KeyError": {"main.py": 'd = {}\nprint(d["a"])\n'},
    "own exception": {"main.py": "class Oops(Exception):\n    pass\n\nraise Oops('no', 2)\n"},
    "no message": {"main.py": "raise ValueError\n"},
    "missing file": {"main.py": 'open("no.txt")\n'},
    "in a with": {"main.py": 'with open("a.txt", "w") as file:\n    file.write("1")\n    int("x")\n'},
    "in a try": {"main.py": 'def f():\n    try:\n        int("x")\n    except KeyError:\n        pass\n\nf()\n'},
    "before a finally": {"main.py": 'def f():\n    try:\n        int("x")\n    finally:\n        print("done")\n\nf()\n'},
    "in nested blocks": {"main.py": 'def f(n):\n    with open("a.txt", "w"):\n        try:\n            if n:\n'
                                    '                f(n - 1)\n            int("x")\n        finally:\n            n = 0\n\n'
                                    "try:\n    f(2)\nexcept KeyError:\n    pass\n"},
    "raised again": {"main.py": 'try:\n    int("x")\nexcept ValueError:\n    raise\n'},
    "raised again by name": {"main.py": 'try:\n    int("x")\nexcept ValueError as error:\n    raise error\n'},
    "own message": {"main.py": 'raise ZeroDivisionError("count must not be 0")\n'},
    "own __str__": {"main.py": "class Oops(Exception):\n    def __str__(self):\n"
                               '        return f"bad value {self.args[0]}"\n\nraise Oops(3)\n'},
    "assert": {"main.py": "x = 1\nassert x == 2\n"},
    "assert message": {"main.py": 'assert 1 == 2, "not equal"\n'},
}

# Files of tests, to compare with real pytest: test_main.py is the one that runs
TESTS = {
    "outcomes": {
        "test_main.py": """
from main import double, nothing

def test_pass():
    assert double(4) == 8

def test_fail():
    assert double(4) == 9

def test_none():
    assert nothing() == 3

def test_message():
    assert double(1) == 3, "wrong double"

def test_truth():
    assert double(0)

def test_not():
    assert not double(1)

def test_several_lines():
    assert (
        double(2)
        in [1, 2,
            3]
    )

def test_operators():
    x = [1]
    assert x is x
    assert 1 < 2 <= 3
    assert 1 != 2 and 3 >= 3
    assert "a" not in "bcd"
    assert x is not None
    assert 3 > 4

def test_once():
    calls = []
    assert calls.append(1) is None
    assert len(calls) == 1

def test_crash():
    double(None) + 1

def test_loop():
    for n in range(3):
        assert double(n) < 4

def helper():
    assert False

def not_a_test():
    assert False
""",
        "main.py": "def double(n):\n    return n * 2\n\ndef nothing():\n    pass\n\n"
                   'if __name__ == "__main__":\n    print(input())\n',
    },
    "pytest features": {
        "test_main.py": """
import pytest
from pytest import approx, raises

def test_approx():
    assert 0.1 + 0.2 == approx(0.3)
    assert [0.1 + 0.2, 1] == approx([0.3, 1])
    assert (1.0, 2) != approx((1.0, 2.1))

def test_approx_fails():
    assert 1.5 == approx(1.6)

def test_approx_none():
    assert print() == approx(1.5)

def test_approx_other_types():
    assert None != approx(2)
    assert "2" != approx(2)
    assert [None] != approx([2])

def test_raises():
    with pytest.raises(ValueError):
        int("x")

def test_raises_info():
    with raises(ValueError, match="b.d") as info:
        raise ValueError("very bad")
    assert str(info.value) == "very bad"
    assert info.type is ValueError

def test_raises_nothing():
    with raises(ValueError):
        int("3")

def test_raises_other():
    with raises(ValueError):
        [][0]

def test_raises_either():
    with raises((KeyError, IndexError)):
        [][0]

def test_raises_wrong_message():
    with raises(ValueError, match="good"):
        raise ValueError("bad")

def test_fail():
    pytest.fail("on purpose")

@pytest.mark.parametrize("n, expected", [(1, 2), (2, 5), (3, 6)])
def test_double(n, expected):
    result = n * 2
    assert result == expected

@pytest.mark.parametrize("word", ["a", "bb", None, 1.5, True, [1]])
def test_one(word):
    assert word

@pytest.mark.parametrize("x", [0, 1])
@pytest.mark.parametrize("y", [2, 3])
def test_both(x, y):
    total = x + y
    assert total != 3

def test_after():
    assert True

class TestGroup:
    def test_second(self):
        self.x = 1
        assert self.x == 2

    def test_first(self):
        assert not hasattr(self, "x")

    @pytest.mark.parametrize("n", [1, 2])
    def test_many(self, n):
        assert n == 1

    def other(self):
        assert False
""",
    },
}

# Signatures with odd spacing, and defaults that need each kind of spacing, to compare with ruff's
SIGNATURES = [
    "(x:int,y:int)", "( a , b=2,*args,c = 3,** kw )->None", "(x:int=5,y:float=-1.5)->dict[str,list[int]]",
    '(a:int|None=None,b:"Dog"=None)->int|None', '(*,key:str="a,b:c  d")', "(a,b:tuple[int,...]=(1,2))",
    '(d={"a":1,"b":[2,3]},s=text[1:3],n=2**3,m=x+y*-z)', '(f=lambda x:x+1,g=print("",end=""),h=not x)',
    "(a=x if y else(1,2),b=x in(1,2),c=text.upper().title,d=1.5,e=[-1],f=text[-1])",
    "(\n    a:int,\n    b:int,\n)  ->  str", "(a:list [ int ],b:Callable[[int],str])", "(*args:int,**kwargs:dict[str,int])", "()",
]
SIGNATURE_CODE = 'text = "abcd"\nx = y = z = 1\n' + "".join(f"def f{i}{text}:\n    pass\n" for i, text in enumerate(SIGNATURES))

# Programs that Python can run but PyTrail can't, with what the error's message mentions, and its line
UNSUPPORTED = [
    ("d = {'a': 1}\nd = {**d, 'b': 2}\n", "inside a dictionary's braces", 2),
    ("d = {\"a\": 1}\nprint(f\"{d[\"a\"]}\")\n", "quotes", 2),
    ("words = [\"a\", \"b\"]\nprint(f\"Words: {\", \".join(words)}.\")\n", "quotes", 2),
    ("print(f\"{\"a\"}{\"it's\"}\")\n", "quotes", 1),
    ("x = 5\nprint(f'{x=}')\n", "'=' at the end", 2),
    ("x = 5\nprint(f'{x=:.2f}')\n", "'=' at the end", 2),
    ("x = 5\nmatch x:\n    case 5:\n        print(x)\n", "'match'", 2),
    ("if (n := 5) > 3:\n    print(n)\n", "':='", 1),
    ("def f():\n    n = 1\n    def g():\n        nonlocal n\n        n = 2\n    g()\n", "'nonlocal'", 4),
    ("x = 1\ncafé = x\n", "'caf\u00e9' as a name", 2),
    ("def f(señal):\n    pass\n", "'se\u00f1al' as a name", 1),
    ("point: tuple[int, int] = 1, 2\n", "parentheses", 1),
    ("def f(a, /, b):\n    pass\n", "'/'", 1),
    ("def first[T](items: list[T]) -> T:\n    return items[0]\n", "type parameters", 1),
    ("type Grid = list[list[int]]\n", "type parameters", 1),
    ("async def f():\n    pass\n", "'async'", 1),
    ("try:\n    pass\nexcept* ValueError:\n    pass\n", "'except*'", 3),
    ("with (open('a.txt', 'w') as file):\n    pass\n", "'with'", 1),
    ("def f(items):\n    return *items, 1\n", "'*'", 2),
    ("def f(items):\n    yield from items\n", "'yield from'", 2),
    ("def f():\n    yield 1\n    return 2\n", "'return'", 3),
    ("def f(*items):\n    yield 1\n", "'yield'", 1),
]

# Programs that Python can't read, whose error should have the same type, message, and line
MISTAKES = [
    "print(\"hello\"\nx = 1\n",
    "print(\"hello\")\ny = (1 + 2\nz = 3\n",
    "x = [1, 2,\ny = 5\nprint(y)\n",
    "d = {\"a\": 1,\n     \"b\": 2\nprint(d)\n",
    "print(\"hello)\n",
    "print('it's')\n",
    "x = \"abc\ny = 1\n",
    "s = \"\"\"abc\ndef\n",
    "s = \"\"\"abc\ndef\nx = 1\n\n",
    "print(f\"hi {x})\n",
    "print(\"hi\"))\n",
    "x = [1, 2)\n",
    "x = (1,\n 2]\n",
    "if x == 5\n    print(x)\n",
    "if x = 5:\n    print(x)\n",
    "while x = 5:\n    pass\n",
    "if x == 5:\nprint(x)\n",
    "for i in range(3):\nprint(i)\n",
    "for i in range(3)\n    print(i)\n",
    "for i in range(3) print(i)\n",
    "def f()\n    return 1\n",
    "def f(x):\nreturn x\n",
    "def f(x):\n    \"\"\"Doc.\"\"\"\n    if x:\n    return 1\n",
    "def f:\n    pass\n",
    "def f(x:\n    return x\n",
    "class Dog\n    pass\n",
    "class Dog:\ndef f(self):\n    pass\n",
    "while True\n    break\n",
    "while True:\nbreak\n",
    "x = 1\n  y = 2\n",
    "  x = 1\n",
    "if x:\n    y = 1\n  z = 2\n",
    "def f():\n    x = 1\n      y = 2\n",
    "else:\n    x = 1\n",
    "if x:\n    y = 1\nelse\n    y = 2\n",
    "if x:\n    y = 1\nelse:\ny = 2\n",
    "if x:\n    y = 1\nelif x == 2\n    y = 2\n",
    "if x:\n    y = 1\nelse x == 2:\n    y = 2\n",
    "print \"hello\"\n",
    "print x\n",
    "x = print \"a\"\n",
    "5 = x\n",
    "5x = 3\n",
    "f(x) = 3\n",
    "x + 1 = 3\n",
    "x == 1 = 2\n",
    "x y = 3\n",
    "x = [1 2]\n",
    "print(\"a\" x)\n",
    "print(x \"a\")\n",
    "print(\"a\", x y)\n",
    "x = [1,\n     2\n     3]\n",
    "d = {\"a\": 1 \"b\": 2}\n",
    "d = {\"a\" 1}\n",
    "x = (1 + )\n",
    "x = 1 +\n",
    "x =\n",
    "x = = 2\n",
    "return = 5\n",
    "class = 5\n",
    "for = 3\n",
    "import\n",
    "import math math\n",
    "from math import\n",
    "from import math\n",
    "try:\n    x = 1\ny = 2\n",
    "try:\n    x = 1\nexcept ValueError\n    y = 2\n",
    "try:\n    x = 1\nexcept:\ny = 2\n",
    "x = 007\n",
    "x = 1,000,\ny = 01\n",
    "x = “hello”\n",
    "x = 5 – 3\n",
    "print(“hi”)\n",
    "x = a ? b\n",
    "x = 3 \\ 4\n",
    "def f(a=1, b):\n    pass\n",
    "f(a=1, 2)\n",
    "f(a b)\n",
    "f(a.b=1)\n",
    "return 5\n",
    "break\n",
    "continue\n",
    "def f():\n    x = 1\n\ty = 2\n",
    "x++\n",
    "if x == 1 and:\n    pass\n",
    "if (x > 1:\n    pass\n",
    "if x > 1):\n    pass\n",
    "def f():\n",
    "def f():\n    \nx = 1\n",
    "if x:\n    # comment\ny = 2\n",
    "for i in range(3):\n    # todo\n",
    "for i range(3):\n    pass\n",
    "for in range(3):\n    pass\n",
    "for i in :\n    pass\n",
    "def f(x) return x\n",
    "def 5f():\n    pass\n",
    "def my-func():\n    pass\n",
    "def f(5):\n    pass\n",
    "def f(\"a\"):\n    pass\n",
    "x = {1, 2\ny = 3\nz = 4)\n",
    "print(\"a\" + str(5)\nprint(\"b\")\n",
    "name = input(\"Name? \"\nage = int(input(\"Age? \"))\n",
    "x = int(input(\"a\")\nif x > 1:\n    print(x)\n",
    "print(\"a\"\n",
    "if x > 5: print(1) else: print(2)\n",
    "lambda x: = 5\n",
    "with open(\"a\") as f\n    pass\n",
    "with open(\"a\") as f:\npass\n",
    "import math as\n",
    "def f(self, ):\n    return self..x\n",
    "elif x:\n    pass\n",
    "del 5\n",
    "del f(x)\n",
    "x = [i for i in range(3)\ny = 2\n",
    "if not x\n    y = 1\n",
    "if x == \"a\" or \"b\"\n    y = 1\n",
    "if x is not None\n    y = 1\n",
    "if True\n    y = 1\n",
    "if x[0] = 1:\n    y = 1\n",
    "if x.a = 1:\n    y = 1\n",
    "if f(x) = 1:\n    y = 1\n",
    "if x == 1 or y = 2:\n    y = 1\n",
    "if 5 = x:\n    y = 1\n",
    "if (x = 5):\n    y = 1\n",
    "while x < 5 y:\n    y = 1\n",
    "if x print(x)\n",
    "x.5\n",
    "x = 5.a\n",
    "f(1, 2, 3\n",
    "def f(a, b c):\n    pass\n",
    "def f(a, b):\n    print(a\n    print(b)\n",
    "if x:\n    pass\nelse:\n    pass\nelse:\n    pass\n",
    "global x\nx = 1\ndef f():\n    y = 1\n    global y\n",
    "assert\n",
    "raise ValueError(\"a\"\n",
    "f(\"a\" \"b\" c)\n",
    "[1, 2, 3\n",
    "{\n",
    ")\n",
    "x =\u00a05\n",
    "x = 1\ny = 2\u3000+ 3\n",
    "x = 1\u200b\n",
    "x = 1\n\ufeffy = 2\n",
    "x = \v5 5\n",
    "... = 5\n",
]

# Two mistakes. Python looks ahead for some kinds of the second one, and reports it instead of the first
FIRST = ["x = 5 5\n", "  x = 1\n", "if x:\ny = 1\n"]
SECOND = ["y = 'abc\n", "y = \"\"\"abc\n", "y = f'abc\n", "if x:\n        a\n    b\n", "if x:\n        a\n\tb\n", "y = 1)\n",
          "y = (1]\n", "y = 012\n", "y = 1abc\n", "y =\u00a05\n", "y = \\ 5\n", "y = \u201ca\u201d\n", "y = (1\n"]
MISTAKES += [first + "z = 0\n" + second for first in FIRST for second in SECOND]

# Programs to step through in the debugger, and in real Python. They have no "with" statement or list comprehension,
# since Python stops at those lines more than once, and the tracing below leaves out what the debugger can't show.
STEPS = {
    "str and repr": {
        "main.py": """class A:
    def __init__(self, n):
        self.n = n

    def __str__(self):
        text = f"A{self.n}"
        return text

    def __repr__(self):
        text = "R" + str(2)   # not self.n, since the test shows self before it has one
        return text


class B(A):
    def __init__(self):
        super().__init__(5)

    def __str__(self):
        for ch in "ab":
            last = ch
        return super().__str__() + last


a = A(1)
print(a, 5)
print(repr(a))
text = str(a)
text = f"{a} and {a!r}"
text = f"{a!s:>5}"
b = B()
print(text, b)
""",
    },
    "loops": {
        "main.py": """def total(nums):
    '''Add them.'''
    result: int = 0
    for n in nums:
        if n == 2:
            continue
        result += n
    else:
        result += 100
    return result


print(total([1, 2, 3]), total([]))
count = 0
while count < 3:
    count += 1
    if count == 2:
        break
else:
    print("never")
for row in range(2):
    for col in "ab":
        print(row, col)
""",
    },
    "recursion": {
        "main.py": """def fact(n):
    if n == 0:
        return 1
    return n * fact(n - 1)


print(fact(3))
""",
    },
    "closures": {
        "main.py": """def outer(n, name="x"):
    total = n
    def inner(z):
        step = z + total
        return step
    total += 1
    return inner(1) + inner(2)


def compute(items, scale):
    parts = [scale]
    return sum(x * scale for x in items + parts)


outer(1)
print(compute([1, 2], 3))
""",
    },
    "generators": {
        "main.py": """def count(name, n):
    x = 0
    while x < n:
        yield name * x
        x += 1


for text in count("a", 2):
    print(text)
print(list(count("b", 1)))
""",
    },
    "try": {
        "main.py": """def risky(x):
    y = None
    try:
        y = 10 // x
    except ZeroDivisionError:
        y = -1
    else:
        y += 1
    finally:
        x = 7
    return y


print(risky(0), risky(5))
try:
    int("a")
except ValueError:
    print("bad")
""",
    },
    "classes": {
        "main.py": """class Dog:
    kind = "dog"

    def __init__(self, name):
        self.name = name

    def speak(self, times):
        words = "Woof " * times
        return words + self.name


rex = Dog("Rex")
print(rex.speak(2))
""",
    },
    "imports": {
        "main.py": """import helper
from helper import twice


def use(n):
    return twice(n) + 1


print(use(3), helper.SIZE)
""",
        "helper.py": """import random
SIZE = 3


def twice(n):
    total = n + n
    return total
""",
    },
    "returns": {
        "main.py": """def nums():
    x = [1, 2]
    return x


def find(items, n):
    for item in items:
        if item == n:
            return
    print("not found")


def make():
    def inner(z):
        if z:
            y = z
        else:
            y = 0
    return inner


for n in nums():
    print(n)
i = 0


def more():
    return i < 2


while more():
    i += 1
find("ab", "b")
find("ab", "c")
print(make()(1), make()(0))
""",
    },
    "class loops": {
        "main.py": """class K:
    n = 0
    while n < 2:
        n += 1


def f():
    class Q:
        n = 0
        while n < 2:
            n += 1

        def m(self):
            while self.n > 0:
                self.n -= 1
    q = Q()
    q.m()


f()
""",
    },
    "misc": {
        "main.py": """x = 1
total = 0


def add(n):
    global total
    total += n
    return total


if x == 2:
    pass
elif x == 1:
    add(3)
while True:
    add(1)
    if total > 5:
        break
key = lambda v: add(v)
key(1)
print(max([1, 2], key=add))
a, b = add(1), add(2)
assert a
del a
""",
    },
    "crash": {
        "main.py": """def f(n):
    return 1 / n


f(0)
""",
    },
}

# Runs main.py, and prints two lists: each line that Python is about to run, [file, line, locals], where locals is null at
# the top level, and what each function returned, [file, line, value, the number of lines before it]
TRACER = '''
import inspect, json, linecache, os, re, sys

here, steps, returns, failing = os.getcwd(), [], [], set()

def show(value):
    # Skulpt leaves out addresses, and that a name is from inside a function (Ex: "make.<locals>.inner")
    return re.sub(" at 0x[0-9a-f]+|[^ .]+[.]<locals>[.]", "", repr(value))

def trace(frame, event, value):
    code, name = frame.f_code, os.path.basename(frame.f_code.co_filename)
    is_top = code.co_name == "<module>"
    if os.path.dirname(code.co_filename) != here or not (is_top or code.co_flags & inspect.CO_OPTIMIZED):
        return None   # the library, or the body of a class
    is_except = linecache.getline(code.co_filename, frame.f_lineno).strip().startswith("except")
    if event == "line" and code.co_name not in ("<lambda>", "<genexpr>") and not is_except:
        values = None if is_top else {k: show(v) for k, v in frame.f_locals.items() if not inspect.isfunction(v) and not inspect.isclass(v)}
        steps.append([name, frame.f_lineno, values])
    # After an exception that the function doesn't handle, there is a "return" event, too
    if event == "exception":
        failing.add(frame)
    elif event == "line":
        failing.discard(frame)
    elif event == "return" and not is_top and code.co_name != "<lambda>" and not code.co_flags & inspect.CO_GENERATOR:
        if frame not in failing:
            returns.append([name, frame.f_lineno, show(value), len(steps)])
    return trace

path = os.path.join(here, "main.py")
sys.path.insert(0, here)
with open(path) as file:
    program = compile(file.read(), path, "exec")
output, sys.stdout = sys.stdout, open(os.devnull, "w")
sys.settrace(trace)
try:
    exec(program, {"__name__": "__main__"})
except ZeroDivisionError:
    pass
sys.settrace(None)
print(json.dumps([steps, returns]), file=output)
'''

SETUP = "x = 5\n\ndef double(n):\n    return n * 2\n\ndef get_x():\n    return x\n"
CAPSYS_CODE = """import pytest

def show(*words):
    for word in words:
        print(word)

def test_out(capsys):
    show("one", "two")
    captured = capsys.readouterr()
    assert captured.out == "one\\ntwo\\n"
    assert captured.err == ""

def test_unpack(capsys):
    show("one")
    out, err = capsys.readouterr()
    assert (out, err) == ("one\\n", "")
    assert capsys.readouterr()[0] == ""

def test_starts_empty(capsys):
    assert capsys.readouterr().out == ""

def test_long(capsys):
    show(*range(5000))
    assert len(capsys.readouterr().out.splitlines()) == 5000

@pytest.mark.parametrize("word", ["a", "b"])
def test_both(word, capsys):
    show(word)
    assert capsys.readouterr().out == word + "\\n"

def test_local():
    capsys = 1
    assert capsys == 1

class TestShow:
    def test_method(self, capsys):
        show("one")
        assert capsys.readouterr().out == "one\\n"

def test_like_a_tuple(capsys):
    show("one")
    captured = capsys.readouterr()
    assert captured == ("one\\n", "")
    assert ("one\\n", "") == captured
    assert captured != ("two\\n", "") and len(captured) == 2
    assert repr(captured) == "CaptureResult(out='one\\\\n', err='')"

def test_wrong(capsys):
    show("one")
    captured = capsys.readouterr()
    show("later")
    assert captured.out == "two\\n"
"""

# Ways that Python could run JavaScript, or reach the page, in Skulpt. Each should be an error, or for a pattern, None
ESCAPES = {
    "jseval('1')": "NameError",
    "jsmillis()": "NameError",
    **{f"import {name}": "ModuleNotFoundError" for name in (
        "document", "image", "processing", "turtle", "unittest.gui", "urllib", "urllib.request", "webbrowser", "webgl",
        "antigravity", "evil")},
    r"""import re; print(re.search("\\/;throw Error('ran')<!--", "x"))""": None,
    r"""import re; print(re.match("\\/;throw Error('ran')<!--", "x"))""": None,
}

SCENARIOS = {
    "escapes": {
        "files": {"evil.js": "throw Error('ran'); var $builtinmodule = () => ({});", "main.py": ""},
        "steps": [["run", "main.py"], *(["shell", code] for code in ESCAPES), ["shell", 're.search("a\\\\/b", "a/b").group(0)']],
    },
    "shell": {
        "files": {"main.py": SETUP},
        "steps": [["run", "main.py"], ["shell", "double(x)"], ["shell", "x = 8"], ["shell", "get_x()"],
                  ["shell", "def triple(n):\n    return n * 3"], ["shell", "triple(x)"], ["shell", "None"],
                  ["shell", 'print("hi")'], ["shell", '"a" + "b"  # a comment'], ["shell", "# a comment"],
                  ["shell", ""], ["shell", "for i in range(2):\n    print(i)"], ["shell", "import math"],
                  ["shell", "math.floor(2.5)"], ["shell", "[1,\n 2]"]],
    },
    "shell first": {"steps": [["shell", "y = 2"], ["shell", "y"], ["shell", "__name__"]]},
    "shell errors": {
        "files": {"main.py": "def f(n):\n    return 1 / n\n"},
        "steps": [["run", "main.py"], ["shell", "f(0)"], ["shell", "x ="], ["shell", "def g():\n    return nope"],
                  ["shell", "1"], ["shell", "g()"]],
    },
    "shell input": {"inputs": ["7"], "steps": [["shell", 'n = int(input("n? "))'], ["shell", "n + 1"]]},
    "after a crash": {
        "files": {"main.py": "a = 1\nb = a / 0\nc = 3\n"},
        "steps": [["run", "main.py"], ["shell", "a"], ["shell", "c"]],
    },
    "run starts over": {
        "files": {"main.py": "a = 1\n", "other.py": "b = 2\n"},
        "steps": [["run", "main.py"], ["run", "other.py"], ["shell", "a"], ["shell", "b"]],
    },
    "arguments": {
        "files": {"main.py": "import sys\nprint(sys.argv)\n", "test_main.py": "import sys\nprint(sys.argv)\nassert False\n"},
        "steps": [["shell", "import sys"], ["shell", "sys.argv"], ["run", ["main.py", "2", "Ada Lovelace", ""]],
                  ["shell", "sys.argv[1]"], ["run", "main.py"], ["debug", ["main.py", "-n", "3"]],
                  ["test", "test_main.py"], ["reset", None], ["shell", "import sys; print(sys.argv)"]],
    },
    "stop a loop": {
        "files": {"main.py": "n = 0\nwhile True:\n    try:\n        n += 1\n    except:\n        pass\n"},
        "steps": [["run", "main.py", 250], ["shell", "n > 0"]],
    },
    "stop a loop in str": {
        "files": {"main.py": "class A:\n    def __str__(self):\n        while True:\n            pass\n\nprint(f'{A()}')\n"},
        "steps": [["run", "main.py", 250], ["shell", "1 + 1"]],
    },
    "stop a loop in a function": {
        "files": {"main.py": "def f():\n    while True:\n        pass\n\nf()\n"},
        "steps": [["run", "main.py", 250], ["shell", "1 + 1"]],
    },
    "stop input": {
        "files": {"main.py": 'print("start")\nx = input()\nprint("after")\n'},
        "steps": [["run", "main.py", 50], ["shell", "1 + 1"]],
    },
    "stop sleep": {
        "files": {"main.py": 'import time\ntime.sleep(0.3)\nprint("after")\n'},
        # The shell command lasts past the end of the sleep, which must not wake the stopped program
        "steps": [["run", "main.py", 50], ["shell", "import time\ntime.sleep(0.5)"], ["shell", "1 + 1"]],
    },
    "crash with an open file": {
        "files": {"main.py": 'file = open("a.txt", "w")\nfile.write("one")\n1 / 0\n'},
        "steps": [["run", "main.py"], ["shell", 'file.write(" two")']],
    },
    "stop with an open file": {
        "files": {"main.py": 'file = open("a.txt", "w")\nfile.write("one")\nwhile True:\n    pass\n'},
        "steps": [["run", "main.py", 250]],
    },
    "exit with an open file": {
        "files": {"main.py": 'import helper\nhelper.save()\n',
                  "helper.py": 'import sys\n\ndef save():\n    file = open("a.txt", "w")\n'
                               '    file.write("one")\n    sys.exit()\n'},
        "steps": [["run", "main.py"]],
    },
    "loop that can't pause": {
        "files": {"main.py": "class A:\n    def __eq__(self, other):\n        while True:\n            pass\n\nprint(A() == 1)\n"},
        "steps": [["run", "main.py"]],
    },
    "recursion": {
        "files": {"main.py": "def f(n):\n    return f(n + 1)\n\nf(0)\n"},
        "steps": [["run", "main.py"], ["shell", "1 + 1"]],
    },
    "syntax error": {"files": {"main.py": "x = 1\nif x\n    print(x)\n"}, "steps": [["run", "main.py"]]},
    "vague syntax error": {"files": {"main.py": "x = = 1\n"}, "steps": [["run", "main.py"]]},
    "indentation error": {"files": {"main.py": "if True:\nprint(1)\n"}, "steps": [["run", "main.py"]]},
    "syntax error in an import": {"files": {"main.py": "import helper\n", "helper.py": "\ndef f(:\n"},
                                  "steps": [["run", "main.py"]]},
    "missing built-in": {"files": {"main.py": "exec('x = 1')\n"}, "steps": [["run", "main.py"]]},
    "missing function": {"files": {"main.py": "import re\nre.sub('a', 'b', 'a')\n"}, "steps": [["run", "main.py"]]},
    "other missing functions": {
        "steps": [["shell", "import math, itertools"], ["shell", "math.gamma(5)"], ["shell", "itertools.tee([1])"],
                  ["shell", "vars()"], ["shell", "breakpoint()"]],
    },
    "own math.py": {
        "files": {"math.py": "def add(a, b):\n    return a + b\n",
                  "main.py": "import math, random, statistics\nrandom.sample(range(100), 6)\nrandom.gauss(0, 1)\n"
                             "print(math.add(1, 2), statistics.fmean([1, 2]))\n"},
        "steps": [["run", "main.py"]],
    },
    "own NotImplementedError": {
        "files": {"main.py": "class Shape:\n    def area(self):\n        raise NotImplementedError('area')\n\nShape().area()\n"},
        "steps": [["run", "main.py"]],
    },
    "missing format": {"files": {"main.py": "print(f'{5000:_}')\n"}, "steps": [["run", "main.py"]]},
    "globals": {
        "files": {
            "main.py": """
import math
import random as r
from math import sqrt, floor as down
from helper import (SIZE,  # a comment
                    go)
from math import pi
from helper import *

pi = 3
name = "Ada"
scores = [90, (1,), {"a": 2.5}]


class Dog:
    def __init__(self, age):
        self.age = age

    def __repr__(self):
        print("not shown")
        return f"Dog({self.age})"


class Bad:
    def __repr__(self):
        return 1 / 0


class Slow:
    def __repr__(self):
        while True:
            pass


def add(a, b=2):
    local = a + b
    return local


def many(name, *args, key=1, **kwargs):
    pass


def nothing():
    '''An example:
    def nothing(wrong): pass'''


def hints(
    name: str,   # a comment, with (
    counts: dict[str, int] = {"a, b": 1},
    *words: str,
    sep: str = ",  )",
) -> list["Dog"] | None:
    return None


def age(dog: Dog) -> int:
    return dog.age


class Cat:
    def age(self, dog: str) -> str:
        return dog


def make():
    def inner(x: float) -> float:
        return x
    return inner


made = make()
rex = Dog(3)
bad = Bad()
slow = Slow()
square = lambda x: x * x
kind = int
none = None
big = list(range(100000))
text = "x" * 100000
table = {i: i for i in range(1000)}
loop = [1]
loop.append(loop)
squares = [n * n for n in range(3)]
""",
            "helper.py": "SIZE = 7\nextra = 8\n\ndef go(z):\n    return z\n",
        },
        "steps": [["globals"], ["run", "main.py"], ["globals"], ["shell", "new = 1"], ["shell", "from math import cos"],
                  ["shell", "del rex"], ["globals"]],
    },
    "signatures": {"files": {"main.py": SIGNATURE_CODE}, "steps": [["run", "main.py"], ["globals"]]},
    "globals after a crash": {"files": {"main.py": "a = 1\nb = a / 0\n"}, "steps": [["run", "main.py"], ["globals"]]},
    "test details": {
        "files": {
            "test_a.py": """import helper
SIZE = 3
print("importing", __name__)

def show(n):
    print("n is", n)
    return n

def test_shows():
    assert show(1) == SIZE

def test_none():
    assert print("x") == 3

def test_helper():
    helper.check()

def test_input():
    assert input("? ") == "7"

def test_fixture(tmp_path):
    pass

def test_exit():
    exit()

if __name__ == "__main__":
    print("not printed")
""",
            "helper.py": "def check():\n    assert 1 == 2\n",
        },
        "inputs": ["7"],
        "steps": [["test", "test_a.py"], ["shell", "show(SIZE)"], ["globals"], ["shell", "assert 1 == 2"], ["run", "test_a.py"]],
    },
    "capsys": {
        "files": {"main.py": CAPSYS_CODE},
        "steps": [["test", "main.py"]],
    },
    "capsys and input": {
        "files": {"main.py": """def greet():
    name = input("Name: ")
    print("Hi", name)

def test_greet(capsys):
    print("first")
    greet()
    assert capsys.readouterr().out == "first\\nName: Hi Ann\\n"
    print("later")
    assert capsys.readouterr().out == "later\\n"

def test_wrong(capsys):
    greet()
    assert capsys.readouterr().out == ""

def test_after(capsys):
    print("quiet")
    assert capsys.readouterr().out == "quiet\\n"
"""},
        "inputs": ["Ann", "Bo"],
        "steps": [["test", "main.py"]],
    },
    "stop input in a test": {
        "files": {"main.py": "def test_a():\n    input('? ')\n\ndef test_b():\n    pass\n"},
        "steps": [["test", "main.py", 50], ["shell", "1 + 1"]],
    },
    "no tests": {"files": {"main.py": "x = 1\n"}, "steps": [["test", "main.py"], ["shell", "x"]]},
    "examples": {
        "files": {
            "trip.py": """import random
miles = float(input("Miles: "))
speed = float(input("Speed: "))
if speed == 0:
    exit("Not moving")
hours = miles / speed
print("Hours:", hours)
if __name__ == "__main__":
    print("Done  ")
""",
            "test_trip.txt": """# Examples for trip.py

# A short trip
Miles: [[120]]
Speed: [[60]]
Hours: 2.0
Done

# Stopped\r
Miles: [[10]]
Speed: [[0]]
Not moving

# Another word
Miles: [[120]]
Speed: [[60]]
Time: 2.0
Done

# Other letters
miles: [[120]]
Speed: [[60]]
Hours: 2.0
Done

# Other spaces
Miles: [[120]]
Speed: [[60]]
Hours:2.0
Done

# Too little output
Miles: [[120]]
Speed: [[60]]
Hours: 2.0
Done
Bye

# Too much output
Miles: [[120]]
Speed: [[60]]
Hours: 2.0

# Too little input
Miles: [[120]]

# Too much input
Miles: [[120]]
Speed: [[60]]
Hours: 2.0
Done
Again? [[no]]

# A crash
Miles: [[far]]
""",
            "untitled.txt": "\nMiles: [[1]]\nSpeed: [[1]]\nHours: 1.0\nDone\n",
            "empty.txt": "# Only a title\n\n",
        },
        "steps": [["examples", ["trip.py", "test_trip.txt"]], ["shell", "miles"],
                  ["examples", ["trip.py", "untitled.txt"]], ["shell", "hours"], ["examples", ["trip.py", "empty.txt"]],
                  ["test", "trip.py", 50]],
    },
    "examples of odd programs": {
        "files": {
            "catch.py": "while True:\n    try:\n        input('? ')\n    except:\n        print('caught')\n",
            "catch.txt": "# Not caught\n? [[1]]\n? [[2]]\n",
            "blank.py": "input()\nprint()\nprint('[1, 2]')\nprint('#')\nprint('# x')\nprint()\n",
            "blank.txt": "# Blank lines\n[[]]\n\n[1, 2]\n#\n",
            "write.py": "file = open('a.txt', 'w')\nfile.write(input())\n",
            "write.txt": "# One\n[[1]]\n# Two\n[[2]]\n",
            "bad.py": "x = = 1\n",
        },
        "steps": [["examples", ["catch.py", "catch.txt"]], ["examples", ["blank.py", "blank.txt"]],
                  ["examples", ["write.py", "write.txt"]], ["examples", ["bad.py", "write.txt"]]],
    },
    "stop an example": {
        "files": {
            "main.py": "n = input()\nwhile n == '2':\n    print(n * 100)\n",
            "test_main.txt": "# One\n[[1]]\n# Two\n[[2]]\n# Three\n[[3]]\n",
        },
        "inputs": ["7"],
        "steps": [["examples", ["main.py", "test_main.txt"], 500], ["shell", "input('? ')"], ["run", "main.py", 50]],
    },
    "errors while loading tests": {
        "files": {
            "name.py": "def test_a():\n    pass\n\nprint(y)\n",
            "call.py": "def add(a, b):\n    return a + b\n\ndef test_add():\n    assert add(1, 2) == 4\n\ntest_add()\n",
            "top.py": "assert 1 + 2 == 4\n",
            "syntax.py": "def test_a(:\n    pass\n",
            "leave.py": "def test_a():\n    pass\n\nexit()\n",
        },
        "steps": [["test", "name.py"], ["test", "call.py"], ["test", "top.py"], ["test", "syntax.py"], ["test", "leave.py"]],
    },
    "every kind of error": {
        "files": {
            "test_a.py": """import pytest
import helper

class Odd(BaseException):
    pass

def forever(n):
    return forever(n + 1)

def test_odd():
    raise Odd("odd")

def test_exit():
    raise SystemExit(1)

def test_recursion():
    forever(0)

def test_syntax():
    import bad

def test_missing():
    import nowhere

def test_raised():
    assert 1 == 1
    raise AssertionError("by hand")

def test_helper():
    assert 1 == 1
    helper.check()

@pytest.mark.parametrize("a, b", [(1, 2, 3)])
def test_uneven(a, b):
    pass

class TestBroken:
    def __init__(self):
        1 / 0

    def test_method(self):
        pass

def test_last():
    pass
""",
            "helper.py": "def check():\n    assert 1 == 2\n",
            "bad.py": "x = = 1\n",
        },
        "steps": [["test", "test_a.py"]],
    },
    "stop a test": {
        "files": {"test_a.py": "def test_a():\n    pass\n\ndef test_b():\n    while True:\n        pass\n\ndef test_c():\n    pass\n"},
        "steps": [["test", "test_a.py", 300], ["shell", "print(1)"]],
    },
    "stderr": {
        "files": {"main.py": "import sys\nprint('one')\nprint('two', file=sys.stderr)\nsys.stderr.write('three')\n"},
        "steps": [["run", "main.py"]],
    },
    "help": {
        "files": {
            "main.py": "import zoo\nfrom zoo import Animal\n\nclass Cat(Animal):\n    'A cat.'\n    legs = 4\n"
                       "    def __init__(self, name): pass\n    def speak(self) -> str: pass\n",
            "zoo.py": "'Animals.'\nSIZE = 3\nclass Animal:\n    def __init__(self, name: str): pass\n"
                      "    def eat(self, food: str):\n        'Eat something.'\n    def speak(self): pass\ndef feed(animal): pass\n",
        },
        "steps": [["run", "main.py"], ["shell", "help(Cat)"], ["shell", "help(zoo)"], ["shell", "help()"], ["shell", "help('nothing')"]],
    },
    "missing module": {"files": {"main.py": "import numpy\n"}, "steps": [["run", "main.py"]]},
    "operators": {"files": {"main.py": operators.program()}, "steps": [["run", "main.py"], ["debug", "main.py"]]},
    "slow contains": {   # Skulpt pauses every 0.1 seconds, even without debugging
        "files": {"main.py": """import time

class Slow:
    def __contains__(self, x):
        end = time.time() + 0.25
        while time.time() < end:
            pass
        return False

def slow():
    end = time.time() + 0.25
    while time.time() < end:
        pass
    yield 1

print(5 in Slow(), 5 not in Slow())
nums = [0]
nums += slow()
print(nums)
"""},
        "steps": [["run", "main.py"]],
    },
    "step in loops with nothing to do": {
        "files": {
            "main.py": "for i in range(3):\n    'x'\nn = 0\nwhile n < 0:\n    'x'\nfor i in 'ab':\n    x: int\nprint(i)\n",
            "forever.py": "while True:\n    'to do'\n",
        },
        "steps": [["debug", "main.py"], ["debug", "forever.py", {"5": None}]],
    },
    "paused shell changes globals": {
        "files": {"main.py": """count = 0
name = "a"

def f():
    global count, name
    count += 1
    def g():
        x = count
        return x
    count += 1
    return g()

print(f(), name)
"""},
        # The lines: 1, 2, 4, 13, 6, 7, 10, 11, 8, 9
        "steps": [["debug", "main.py", {
            "7": "count = 10\nname = 'b'", "8": "count, name", "9": "global count; count = 50", "10": "count = 7"}], ["shell", "count"]],
    },
    "step into a docstring": {
        "files": {"main.py": "def quiet():\n    'Do nothing.'\n\nprint(quiet())\n"}, "steps": [["debug", "main.py"]],
    },
    "step with": {
        "files": {"main.py": 'def save():\n    with open("a.txt", "w") as f:\n        f.write("a")\n    return [n for n in "ab"]\n\nsave()\n'},
        "steps": [["debug", "main.py"]],
    },
    "paused shell": {
        "files": {
            "main.py": """import helper
x = 10

def add(a, b, name="n"):
    total = a + b
    total += 1
    return total, name

print(add(1, 2), x)
print(helper.scale(3))
""",
            "helper.py": "FACTOR = 2\n\ndef scale(n):\n    return n * FACTOR\n",
        },
        # The lines: 1, 1 and 3 of helper.py, 2, 4, 9, 5, 6, 7, 10, and 4 of helper.py
        "steps": [["debug", "main.py", {
            "5": "x = 20", "7": "a, name = 100, name + x * 'n'\nnew = add(1, 1)", "8": "[total + i for i in range(b)]",
            "9": "new, total, a, x, len('ab')", "10": "add(0, 0)", "11": "FACTOR = n"}],
                  ["shell", "x"], ["shell", "helper.scale(1)"], ["shell", "add(1, 1)"], ["globals"], ["locals"]],
    },
    "paused in closures and generators": {
        "files": {"main.py": """def outer(n):
    total = n
    def inner(z):
        return z + total
    return inner(1)

def count(name, n):
    get = lambda: n
    yield name
    yield get()

print(outer(5))
print(list(count("a", 2)))
"""},
        # The lines: 1, 7, 12, 2, 3, 5, 4, 13, 8, 9, 10
        "steps": [["debug", "main.py", {"6": "total = 50", "7": "z = total + z", "10": "name = name * n\nn = 7"}]],
    },
    "paused shell errors": {
        "files": {"main.py": "def f(n):\n    return 1 / n\n\nprint(f(1))\n"},
        "steps": [["debug", "main.py", {"3": "f(0)", "2": "x =", "1": "exit()"}]],
    },
    "paused shell deletes": {
        "files": {"main.py": "def f(n):\n    n += 1\n    return n\n\nf(1)\n"},
        "steps": [["debug", "main.py", {"4": "del n"}]],
    },
    "paused shell input": {
        "files": {"main.py": "x = 1\nprint(x)\n"}, "inputs": ["7"],
        "steps": [["debug", "main.py", {"2": 'x = int(input("? "))'}]],
    },
    "stop while paused": {
        "files": {"main.py": "x = 1\nx = 2\nx = 3\n"},
        "steps": [["debug", "main.py", {"3": None}], ["shell", "x"], ["run", "main.py"], ["shell", "x"]],
    },
    "stop input while debugging": {
        "files": {"main.py": "x = input()\n"}, "steps": [["debug", "main.py", 50], ["shell", "1 + 1"]],
    },
    "step over what can't pause": {
        "files": {"main.py": """class Dog:
    def __init__(self, name):
        self.name = name
    def __str__(self):
        for ch in self.name:
            pass
        while not ch:
            pass
        return self.name
    def __repr__(self):
        text = "Dog"
        return text

def key(n):
    return -n

d = Dog("Rex")
print([d], sorted([1, 2], key=key))
"""},
        "steps": [["debug", "main.py"]],
    },
    "step through a long loop": {
        "files": {"main.py": "total = 0\nfor i in range(3000):\n    total += i\nprint(total)\n"},
        "steps": [["debug", "main.py"]],
    },
    "exit message": {"files": {"main.py": 'import sys\nsys.exit("bye")\n'}, "steps": [["run", "main.py"]]},
}


# A program to run with examples that real Python makes
ASKS = """print("Divide")
a = int(input("a? "))
b = int(input("b? "))
if b:
    print(f"{a / b:.3f}", a // b, sep=", ", end="!\\n\\n")
else:
    print("no", end="")
"""


def make_example(code, inputs):
    """Write an example of a program with what real Python shows.

    Args:
        code (str): The program.
        inputs (list): What is typed for each call to input().

    Returns:
        str: The example, titled with the inputs.
    """
    typed, output = iter(inputs), io.StringIO()
    with contextlib.redirect_stdout(output):
        exec(code, {"input": lambda prompt="": print(f"{prompt}[[{(line := next(typed))}]]") or line})
    return f"# {' '.join(inputs)}\n{output.getvalue()}\n"


@pytest.fixture(scope="module")
def results(skulpt):
    scenarios = dict(SCENARIOS)
    examples = "".join(make_example(ASKS, inputs) for inputs in (["3", "4"], ["10", "0"], ["-1", "2"]))
    scenarios["examples from Python"] = {"files": {"main.py": ASKS, "test_main.txt": examples},
                                         "steps": [["examples", ["main.py", "test_main.txt"]]]}
    show = "print(id(first))"
    scenarios["ids"] = {"files": {"main.py": "first = []\n" + show}, "steps": [
        ["run", "main.py"], ["shell", show], ["run", "main.py"], ["reset", None], ["shell", "first = []\n" + show]]}
    for name, (files, inputs) in PROGRAMS.items():
        scenarios["program:" + name] = {"files": files, "inputs": inputs, "steps": [["run", "main.py"]]}
    for name, files in TESTS.items():
        scenarios["tests:" + name] = {"files": files, "steps": [["test", "test_main.py"]]}
    for number, (code, _, _) in enumerate(UNSUPPORTED):
        scenarios[f"unsupported:{number}"] = {"files": {"main.py": code}, "steps": [["run", "main.py"]]}
    for number, code in enumerate(MISTAKES):
        scenarios[f"mistake:{number}"] = {"files": {"main.py": code}, "steps": [["run", "main.py"]]}
    for name, files in STEPS.items():
        scenarios["steps:" + name] = {"files": files, "steps": [["debug", "main.py"], ["run", "main.py"]]}
    for name, files in CRASHES.items():
        scenarios["crash:" + name] = {"files": files, "steps": [["run", "main.py"]]}
    result = subprocess.run(["node", os.path.join(HERE, "check_ide.js"), skulpt], input=json.dumps(scenarios),
                            capture_output=True, text=True, cwd=HERE, timeout=20)
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)


def run_python(folder, files, inputs=()):
    # The result of running main.py in real Python, and the files in the folder afterward
    for name, text in files.items():
        (folder / name).write_text(text, encoding="utf-8")
    result = subprocess.run([sys.executable, "-B", "main.py"], input="".join(line + "\n" for line in inputs),
                            capture_output=True, text=True, cwd=folder)
    return result, {path.name: path.read_text(encoding="utf-8", newline="") for path in folder.iterdir()}


def outputs(results, name):
    return [step["output"] for step in results[name]["results"]]


@pytest.mark.parametrize("name", PROGRAMS)
def test_program_matches_python(name, results, tmp_path):
    files, inputs = PROGRAMS[name]
    python, python_files = run_python(tmp_path, files, inputs)
    assert python.returncode == 0, python.stderr
    ran = results["program:" + name]
    assert ran["results"] == [{"status": "ok", "error": None, "output": python.stdout}]
    assert ran["files"] == python_files
    assert set(ran["written"]) == {file for file in python_files if python_files[file] != files.get(file)}


def test_ids_start_over(results):
    first, again, second, _, after = outputs(results, "ids")   # there is none from Reset
    assert first == again and len({first, second, after}) == 3


@pytest.mark.parametrize("name", CRASHES)
def test_crash_matches_python(name, results, tmp_path):
    python, _ = run_python(tmp_path, CRASHES[name])
    lines = python.stderr.rstrip().split("\n")
    where = [[os.path.basename(file), int(line)] for file, line in re.findall(r'File "([^<"]+)", line (\d+)', python.stderr)]
    result = results["crash:" + name]["results"][0]
    error = result["error"]
    assert result["status"] == "error"
    assert [[frame["file"], frame["line"]] for frame in error["frames"]] == where
    last = error["name"] + (": " + error["message"] if error["message"] else "")
    assert last == lines[-1].removeprefix("__main__.")
    assert all(frame["text"] for frame in error["frames"])


@pytest.mark.parametrize("name", TESTS)
def test_tests_match_pytest(name, results, tmp_path):
    for file, text in TESTS[name].items():
        (tmp_path / file).write_text(text, encoding="utf-8")
    real = subprocess.run([sys.executable, "-B", "-m", "pytest", "-v", "-p", "no:cacheprovider", "--rootdir", ".",
                           "-c", os.devnull, "test_main.py"], capture_output=True, text=True, cwd=tmp_path)
    expected = re.findall(r"^test_main\.py::(.+) (PASSED|FAILED)", real.stdout, re.M)
    result = results["tests:" + name]["results"][0]
    assert result["status"] == "ok", result
    assert len(expected) == result["count"] > 10
    assert [(t["name"], "FAILED" if t["error"] else "PASSED") for t in result["tests"]] == expected
    # The values of each comparison that failed are in pytest's explanation, too
    reasons = [t["error"]["compared"] for t in result["tests"] if t["error"] and t["error"].get("compared")]
    assert len(reasons) > 5
    explained = re.sub(r"^(E .*== )([\d.]+) ± \S+$", r"\1approx(\2)", real.stdout, flags=re.M)
    for reason in reasons:
        assert f"{reason}\n" in explained, reason


def lines(result):
    return [pause["line"] for pause in result["pauses"]]


def variables(names):
    return names and {v["name"]: v["value"] for v in names["variables"]}


@pytest.mark.parametrize("name", STEPS)
def test_steps_match_python(name, results, tmp_path):
    for file, text in STEPS[name].items():
        (tmp_path / file).write_text(text, encoding="utf-8")
    real = subprocess.run([sys.executable, "-B", "-c", TRACER], capture_output=True, text=True, cwd=tmp_path)
    assert real.returncode == 0, real.stderr
    debugged, ran = results["steps:" + name]["results"]
    debugged = json.loads(re.sub(" at 0x[0-9a-f]+", "", json.dumps(debugged)))   # as show() does in Python
    steps = [[pause["file"], pause["line"], variables(pause["locals"])] for pause in debugged["pauses"]]
    real_steps, real_returns = json.loads(real.stdout)
    assert steps == real_steps
    returns = [[r["file"], r["line"], r["locals"]["returned"]["value"], r["after"]] for r in debugged["returns"]]
    assert returns == real_returns
    assert {key: debugged[key] for key in ran} == ran   # debugging doesn't change what the program does


def test_returns(results):
    returns = results["steps:returns"]["results"][0]["returns"]
    implicit = [r["line"] for r in returns if r["locals"]["returned"]["isImplicit"]]
    assert implicit == [10, 16, 18]   # not line 9, which has a return
    assert len({r["call"] for r in returns}) == len(returns)   # each call has its own number
    quiet = results["step into a docstring"]["results"][0]
    assert (lines(quiet), [r["line"] for r in quiet["returns"]], quiet["output"]) == ([1, 4], [2], "None\n")
    crash = results["paused shell errors"]["results"][0]["returns"]
    assert [r["locals"]["returned"] for r in crash] == [{"value": "1.0", "type": "float", "isImplicit": False}]


def test_operators(results):
    real = subprocess.run([sys.executable, "-c", operators.program()], capture_output=True, text=True)
    assert real.returncode == 0, real.stderr
    expected = real.stdout.split("\n")
    for step in results["operators"]["results"]:
        assert step["error"] is None
        assert step["output"].split("\n") == expected


def test_slow_operators(results):
    assert results["slow contains"]["results"][0]["output"] == "False True\n[0, 1]\n"


def test_arguments(results):
    # sys.argv is [""] in Python's own shell. The arguments of one run aren't kept for the next
    assert outputs(results, "arguments")[:6] == [
        "", "['']\n", "['main.py', '2', 'Ada Lovelace', '']\n", "'2'\n", "['main.py']\n", "['main.py', '-n', '3']\n"]
    assert "['test_main.py']" in str(results["arguments"]["results"][6])
    assert outputs(results, "arguments")[-1] == "['']\n"


def test_step_in_loops_with_nothing_to_do(results):
    debugged, forever = results["step in loops with nothing to do"]["results"]
    assert lines(debugged) == [1, 1, 1, 1, 3, 4, 6, 6, 6, 8]
    assert (forever["status"], lines(forever)) == ("stopped", [1, 1, 1, 1, 1])


def test_paused_shell_changes_globals(results):
    debugged, after = results["paused shell changes globals"]["results"]
    pauses = debugged["pauses"]
    assert lines(debugged) == [1, 2, 4, 13, 6, 7, 10, 11, 8, 9]
    assert variables(pauses[6]["after"]) == {}   # they aren't locals
    assert pauses[7]["reply"]["output"] == "(11, 'b')\n"
    assert variables(pauses[8]["after"]) == {}   # because of the global statement that was typed
    assert variables(pauses[9]["after"]) == {"x": "50", "count": "7"}   # g() has no global statement
    assert (debugged["output"], after["output"]) == ("50 b\n", "50\n")


def test_step_with_and_comprehension(results):
    assert lines(results["step with"]["results"][0]) == [1, 6, 2, 3, 4]
    assert results["step with"]["files"]["a.txt"] == "a"


def test_paused_shell(results):
    debugged, *after = results["paused shell"]["results"]
    pauses = debugged["pauses"]
    assert [(p["file"], p["line"]) for p in pauses] == [
        ("main.py", 1), ("helper.py", 1), ("helper.py", 3), ("main.py", 2), ("main.py", 4), ("main.py", 9),
        ("main.py", 5), ("main.py", 6), ("main.py", 7), ("main.py", 10), ("helper.py", 4)]
    replies = {i: p["reply"] for i, p in enumerate(pauses, 1) if "reply" in p}
    assert all(r["status"] == "ok" and r["paused"] for r in replies.values()), replies
    assert [r["output"] for r in replies.values()] == ["", "", "[102, 103]\n", "((3, 'n'), 103, 100, 20, 2)\n", "(1, 'n')\n", ""]
    assert variables(pauses[6]["locals"]) == {"a": "1", "b": "2", "name": "'n'"}
    assert variables(pauses[6]["after"]) == {"a": "100", "b": "2", "name": repr("n" * 21), "new": "(3, 'n')"}
    assert variables(pauses[10]["globals"]) == {"FACTOR": "2"}   # helper.py's own
    assert debugged["output"] == f"(103, '{'n' * 21}') 20\n6\n"   # FACTOR = n made a local, as in Python
    assert [step["output"] for step in after[:3]] == ["20\n", "2\n", "(3, 'n')\n"]
    assert variables(after[3]) == {"x": "20"}
    assert [f["name"] for f in after[3]["functions"]] == ["add"]
    assert set(after[4]) == {"output"}   # no locals once it ends


def test_paused_in_closures_and_generators(results):
    result = results["paused in closures and generators"]["results"][0]
    assert lines(result) == [1, 7, 12, 2, 3, 5, 4, 13, 8, 9, 10]
    assert variables(result["pauses"][6]["locals"]) == {"z": "1", "total": "50"}
    assert [f["name"] for f in result["pauses"][5]["locals"]["functions"]] == ["inner"]
    assert result["output"] == "101\n['aa', 7]\n"


def test_paused_shell_errors(results):
    result = results["paused shell errors"]["results"][0]
    replies = [pause["reply"] for pause in result["pauses"][:3]]
    assert [r["error"] and r["error"]["name"] for r in replies] == [None, "SyntaxError", "ZeroDivisionError"]
    assert [(f["file"], f["line"]) for f in replies[2]["error"]["frames"]] == [(None, 1), ("main.py", 2)]
    assert (result["status"], result["output"]) == ("ok", "1.0\n")
    result = results["paused shell deletes"]["results"][0]
    assert result["error"]["name"] == "UnboundLocalError"
    assert results["paused shell input"]["results"][0]["output"] == "7\n"


def test_stop_debugging(results):
    debugged, *after = results["stop while paused"]["results"]
    assert (debugged["status"], lines(debugged)) == ("stopped", [1, 2, 3])
    assert [step["output"] for step in after] == ["2\n", "", "3\n"]


def test_steps_that_can_not_pause(results):
    result = results["step over what can't pause"]["results"][0]
    assert lines(result) == [1, 14, 17, 3, 18]
    assert result["output"] == "[Dog] [2, 1]\n"
    result = results["step through a long loop"]["results"][0]
    assert (len(result["pauses"]), result["output"]) == (6003, "4498500\n")


def test_test_details(results):
    tests, shell, found, plain, run = results["test details"]["results"]
    assert tests["status"] == "ok"
    assert tests["output"] == "importing test_a\n? "   # and the prompt of the test that calls input()
    shows, none, helper, asks, fixture, leaves = tests["tests"]
    assert shows["printed"] == "n is 1\n"
    assert shows["error"]["compared"] == "assert 1 == 3"
    assert shows["error"]["frames"] == [{"file": "test_a.py", "line": 10, "text": "assert show(1) == SIZE"}]
    assert "return statement" in none["error"]["hint"]
    assert helper["error"]["compared"] == ""   # only the asserts in the test file are rewritten, as in pytest
    assert [f["file"] for f in helper["error"]["frames"]] == ["test_a.py", "helper.py"]
    assert asks["error"] is None
    assert "fixtures is capsys" in fixture["error"]["hint"]
    assert leaves["error"]["name"] == "SystemExit"
    assert shell["output"] == "n is 3\n3\n"   # the shell has the test file's names
    assert [v["name"] for v in found["variables"]] == ["SIZE"]
    assert plain["error"]["name"] == "AssertionError"
    assert run["output"] == "importing __main__\nnot printed\n"


def test_capsys(results, tmp_path):
    tests = results["capsys"]["results"][0]["tests"]
    failed = {test["name"]: test["error"]["compared"] for test in tests if test["error"]}
    assert failed == {"test_wrong": "assert 'one\\n' == 'two\\n'"}
    assert [test["printed"] for test in tests if test["name"] == "test_wrong"] == ["later\n"]
    # and pytest agrees about which one fails
    (tmp_path / "test_main.py").write_text(CAPSYS_CODE, encoding="utf-8")
    result = subprocess.run([sys.executable, "-B", "-m", "pytest", "-q", "-p", "no:cacheprovider", "test_main.py"],
                            capture_output=True, text=True, cwd=tmp_path)
    assert f"1 failed, {len(tests) - 1} passed" in result.stdout


def test_capsys_and_input(results):
    result = results["capsys and input"]["results"][0]
    assert [test["error"] and test["error"]["compared"] for test in result["tests"]] == [
        None, "assert 'Name: Hi Bo\\n' == ''", None]
    # What a test prints is shown in the shell if it asks for input, and isn't shown again if it fails
    assert result["output"] == "first\nName: Hi Ann\nlater\nName: Hi Bo\n"
    assert [test["printed"] for test in result["tests"][:2]] == ["", ""]


def test_no_tests(results):
    none, x = results["no tests"]["results"]
    assert (none["status"], none["count"], none["tests"]) == ("ok", 0, [])
    assert x["output"] == "1\n"


def test_examples(results):
    found = [step.get("tests") for step in results["examples"]["results"]]
    texts = [step["output"] for step in results["examples"]["results"]]
    differences = {t["name"]: t["difference"] and tuple(t["difference"].values()) for t in found[0]}
    assert differences == {
        "A short trip": None,
        "Stopped": None,
        "Another word": (17, "Time: 2.0", "Hours: 2.0", ""),
        "Other letters": (21, "miles: 120", "Miles: 120", "Only the uppercase and lowercase letters are different."),
        "Other spaces": (29, "Hours:2.0", "Hours: 2.0", "Only the spaces are different."),
        "Too little output": (37, "Bye", None, ""),
        "Too much output": (42, None, "Done", "The program printed more than the example has."),
        "Too little input": (45, None, None,
                             "The program asked for more input than the example has, which is 1 line of input."),
        "Too much input": (52, "Again? no", None, "The example has 3 lines of input, but the program used only 2."),
        "A crash": None,
    }
    errors = {t["name"]: t["error"] for t in found[0] if t["error"]}
    assert list(errors) == ["A crash"] and errors["A crash"]["name"] == "ValueError"
    assert errors["A crash"]["frames"][-1]["line"] == 2
    assert [t["name"] for t in found[2]] == ["Example"] and found[2][0]["difference"] is None
    assert found[4] == [] and results["examples"]["results"][4]["count"] == 0
    # Nothing is printed in the shell, which has the last example's variables, and input() works again afterward
    assert texts[0] == "" and texts[3] == "1.0\n" and texts[5] == "Miles: "


def test_examples_of_odd_programs(results):
    steps = results["examples of odd programs"]
    catch, blank, write, bad = [step["tests"] for step in steps["results"]]
    assert "which is 2 lines of input" in catch[0]["difference"]["reason"]   # an except can't catch that
    assert list(blank[0]["difference"].values())[:3] == [5, None, "# x"]
    assert [t["difference"] for t in write] == [None, None] and steps["files"]["a.txt"] == "2"
    assert [t["error"]["name"] for t in bad] == ["SyntaxError", "SyntaxError"]


def test_stop_an_example(results):
    stopped, shell, run = results["stop an example"]["results"]
    assert stopped["status"] == "stopped" and [t["name"] for t in stopped["tests"]] == ["One"]
    assert shell["output"] == "? '7'\n" and run["status"] == "stopped"


def test_examples_match_python(results):
    step = results["examples from Python"]["results"][0]
    assert [(t["name"], t["error"], t["difference"]) for t in step["tests"]] == [
        (name, None, None) for name in ("3 4", "10 0", "-1 2")]


def test_errors_while_loading_tests(results):
    found = results["errors while loading tests"]["results"]
    assert [(r["status"], r["count"], len(r["tests"])) for r in found] == [("ok", 0, 1)] * 5
    tests = [r["tests"][0] for r in found]
    assert all(t["loading"] for t in tests)
    assert [(t["name"], t["error"]["name"]) for t in tests] == [
        ("name.py", "NameError"), ("call.py", "AssertionError"), ("top.py", "AssertionError"),
        ("syntax.py", "SyntaxError"), ("leave.py", "SystemExit")]
    assert [t["error"].get("compared") for t in tests] == [None, "assert 3 == 4", "assert 3 == 4", None, None]


def test_any_error_fails_only_its_test(results):
    result = results["every kind of error"]["results"][0]
    assert result["status"] == "ok", result
    errors = {t["name"]: t["error"] for t in result["tests"]}
    names = {name: error and error["name"] for name, error in errors.items()}
    assert names.pop("test_recursion") is not None
    assert names == {
        "test_odd": "Odd", "test_exit": "SystemExit", "test_syntax": "SyntaxError",
        "test_missing": "ModuleNotFoundError", "test_raised": "AssertionError", "test_helper": "AssertionError",
        "test_uneven": "ValueError", "TestBroken::test_method": "ZeroDivisionError", "test_last": None}
    # The values of an earlier assert, which passed, aren't shown
    assert errors["test_raised"]["compared"] == errors["test_helper"]["compared"] == ""


def test_stop_a_test(results):
    stopped, shell = results["stop a test"]["results"]
    assert (stopped["status"], [t["name"] for t in stopped["tests"]]) == ("stopped", ["test_a"])
    assert shell["output"] == "1\n"


def test_shell_shares_the_program(results):
    assert outputs(results, "shell") == [
        "", "10\n", "", "8\n", "", "24\n", "", "hi\n", "'ab'\n", "", "", "0\n1\n", "", "2\n", "[1, 2]\n"]
    assert all(step["status"] == "ok" for step in results["shell"]["results"])
    assert outputs(results, "shell first") == ["", "2\n", "'__main__'\n"]
    assert outputs(results, "shell input") == ["n? ", "8\n"]


def test_shell_errors(results):
    _, divide, syntax, _, one, name = results["shell errors"]["results"]
    assert divide["error"]["frames"] == [{"file": None, "line": 1, "text": "f(0)"},
                                         {"file": "main.py", "line": 2, "text": "return 1 / n"}]
    assert syntax["error"]["name"] == "SyntaxError"
    assert one["output"] == "1\n"
    # The frame inside g shows the code of the earlier command that defined it
    assert name["error"]["frames"] == [{"file": None, "line": 1, "text": "g()"}, {"file": None, "line": 2, "text": "return nope"}]


def test_variables_after_a_crash(results):
    crash, a, c = results["after a crash"]["results"]
    assert crash["error"]["name"] == "ZeroDivisionError"
    assert a["output"] == "1\n"
    assert c["error"]["message"] == "name 'c' is not defined"


def test_run_starts_over(results):
    _, _, a, b = results["run starts over"]["results"]
    assert a["error"]["name"] == "NameError"
    assert b["output"] == "2\n"


@pytest.mark.parametrize("name, expected", [
    ("stop a loop", ["", "True\n"]),
    ("stop a loop in a function", ["", "2\n"]),
    ("stop a loop in str", ["", "2\n"]),
    ("stop input", ["start\n", "2\n"]),
    ("stop sleep", ["", "", "2\n"]),
    ("stop input in a test", ["? ", "2\n"]),
    ("stop input while debugging", ["", "2\n"]),
])
def test_stop(name, expected, results):
    first, *rest = results[name]["results"]
    assert first["status"] == "stopped"
    assert all(step["status"] == "ok" for step in rest)
    assert outputs(results, name) == expected


@pytest.mark.parametrize("name, status, text", [
    ("crash with an open file", "error", "one two"),
    ("stop with an open file", "stopped", "one"),
    ("exit with an open file", "ok", "one"),
])
def test_open_files_are_saved(name, status, text, results):
    assert results[name]["results"][0]["status"] == status
    assert results[name]["files"]["a.txt"] == text


@pytest.mark.filterwarnings("ignore::SyntaxWarning")
@pytest.mark.parametrize("number", range(len(MISTAKES)))
def test_syntax_error_matches_python(number, results):
    with pytest.raises(SyntaxError) as raised:
        compile(MISTAKES[number], "main.py", "exec")
    error = results[f"mistake:{number}"]["results"][0]["error"]
    assert (error["name"], error["message"], error["frames"][-1]["line"]) == (
        type(raised.value).__name__, raised.value.msg, raised.value.lineno)


@pytest.mark.parametrize("number", range(len(UNSUPPORTED)))
def test_unsupported_syntax(number, results):
    code, mentions, line = UNSUPPORTED[number]
    compile(code, "main.py", "exec")   # Python has no problem with it
    error = results[f"unsupported:{number}"]["results"][0]["error"]
    assert error["name"] == "SyntaxError"
    assert error["message"].startswith("PyTrail can't ") and mentions in error["message"]
    assert (error["frames"][-1]["line"], error["hint"]) == (line, "")


def test_hints(results):
    def error(name):
        return results[name]["results"][0]["error"]

    assert "Stop can't reach it" in error("loop that can't pause")["hint"]
    syntax = error("syntax error")
    assert syntax["message"] == "expected ':'"
    assert syntax["hint"] == ""
    assert syntax["frames"] == [{"file": "main.py", "line": 2, "text": "if x"}]
    assert "missing colon" in error("vague syntax error")["hint"]
    assert "line up" in error("indentation error")["hint"]
    assert [f["file"] for f in error("syntax error in an import")["frames"]] == ["main.py", "helper.py"]
    assert error("missing built-in")["hint"] == "PyTrail doesn't have `exec()`."
    assert "don't have everything" in error("missing function")["hint"]
    assert error("missing format")["message"] == "PyTrail can't use '_' in a format. Use ',' instead."
    assert "only some of Python's modules" in error("missing module")["hint"]
    assert error("own NotImplementedError")["hint"] == ""
    assert "`z`" in results["crash:while importing"]["results"][0]["error"]["hint"]


def test_globals(results):
    before, run, found, _, _, _, later = results["globals"]["results"]
    assert run["status"] == "ok", run
    assert run["output"] == found["output"] == ""
    assert "variables" not in before
    values = {v["name"]: v["value"] for v in found["variables"]}
    assert list(values) == ["pi", "name", "scores", "rex", "bad", "slow", "kind", "none", "big", "text", "table", "loop",
                            "squares"]
    assert values["pi"] == "3"
    assert values["name"] == "'Ada'"
    assert values["scores"] == "[90, (1,), {'a': 2.5}]"
    assert values["rex"] == "Dog(3)"
    assert values["bad"] == "<Bad object>"
    assert values["slow"] == "<Slow object>"
    assert values["kind"] == "<class 'int'>"
    assert values["none"] == "None"
    assert values["table"] == "{… 1000 items …}"
    assert values["loop"].startswith("[1, [1, [1, ")
    assert values["squares"] == "[0, 1, 4]"
    assert values["big"].startswith("[0, 1, 2, ")
    assert len(values["big"]) == len(values["text"]) == 201   # with the ellipsis
    assert {v["name"]: v["type"] for v in found["variables"]}["rex"] == "Dog"
    assert {v["name"]: v["type"] for v in found["variables"]}["none"] == "None"
    assert {f["name"]: "".join(text for text, _ in f["signature"]) for f in found["functions"]} == {
        "add": "(a, b=2)", "many": "(name, *args, key=1, **kwargs)", "nothing": "()",
        "hints": '(name: str, counts: dict[str, int] = {"a, b": 1}, *words: str, sep: str = ",  )") -> list["Dog"] | None',
        "age": "(dog: Dog) -> int", "make": "()", "made": "(x: float) -> float", "square": "(x)"}
    assert found["classes"] == [{"name": "Dog"}, {"name": "Bad"}, {"name": "Slow"}, {"name": "Cat"}]
    assert found["imported"] == [
        {"name": "math", "note": ""}, {"name": "r", "note": "random"}, {"name": "sqrt", "note": "from math"},
        {"name": "down", "note": "from math"}, {"name": "SIZE", "note": "from helper"}, {"name": "go", "note": "from helper"},
        {"name": "extra", "note": "from helper"}]
    assert later["variables"][-1] == {"name": "new", "value": "1", "type": "int"}
    assert "rex" not in [v["name"] for v in later["variables"]]
    assert later["imported"][-1] == {"name": "cos", "note": "from math"}
    assert [v["name"] for v in results["globals after a crash"]["results"][1]["variables"]] == ["a"]


def test_signatures_match_ruff(results):
    ruff = subprocess.run(["ruff", "format", "--isolated", "--line-length", "320", "--config",
                           "format.skip-magic-trailing-comma=true", "-"],
                          input=SIGNATURE_CODE, capture_output=True, text=True, check=True)
    expected = re.findall(r"^def f\d+(.+):$", ruff.stdout, re.M)
    run, found = results["signatures"]["results"]
    assert run["status"] == "ok", run
    assert ["".join(text for text, _ in f["signature"]) for f in found["functions"]] == expected
    assert len(expected) == len(SIGNATURES)
    types = [[text for text, is_type in f["signature"] if is_type] for f in found["functions"]]
    assert types[:3] == [["int", "int"], ["None"], ["int", "float", "dict[str, list[int]]"]]


def test_long_traceback_is_shortened(results):
    crash, after = results["recursion"]["results"]
    assert crash["error"]["name"] == "RecursionError"
    frames = crash["error"]["frames"]
    assert len(frames) == 11
    assert frames[5]["omitted"] > 100
    assert after["output"] == "2\n"


def test_python_cannot_run_javascript(results):
    _, *steps, pattern = results["escapes"]["results"]
    for (code, name), step in zip(ESCAPES.items(), steps, strict=True):
        assert (step["error"] or {}).get("name") == name, code
        if name is None:
            assert step["output"] == "None\n", code
    assert pattern["output"] == "'a/b'\n"   # an escaped slash still works


def test_stderr_is_shown_with_the_output(results):
    assert outputs(results, "stderr") == ["one\ntwo\nthree"]


def test_help_for_a_class(results):
    # Not the same as Python's, which also lists what every class has
    cat, module, nothing, name = outputs(results, "help")[1:]
    assert cat == """Help on class Cat in module __main__:

class Cat(zoo.Animal)
 |  Cat(name)
 |
 |  A cat.
 |
 |  Method resolution order:
 |      Cat
 |      zoo.Animal
 |      builtins.object
 |
 |  Methods defined here:
 |
 |  __init__(self, name)
 |
 |  speak(self) -> str
 |
 |  ----------------------------------------------------------------------
 |  Data and other attributes defined here:
 |
 |  legs = 4
 |
 |  ----------------------------------------------------------------------
 |  Methods inherited from zoo.Animal:
 |
 |  eat(self, food: str)
 |      Eat something.

"""
    assert module.startswith("Help on module zoo:\n\nNAME\n    zoo - Animals.\n\nCLASSES\n    class Animal")
    assert module.endswith("\n\nFUNCTIONS\n    feed(animal)\n\nDATA\n    SIZE = 3\n\n")
    assert "help(len)" in nothing
    assert name.startswith("No Python documentation found for 'nothing'.")


def test_other_missing_functions(results):
    errors = [step["error"] for step in results["other missing functions"]["results"][1:]]
    assert [error["message"] for error in errors[:-1]] == [
        "PyTrail can't run math.gamma()", "PyTrail can't run tee()", "PyTrail can't run vars() without an argument"]
    assert errors[-1]["hint"] == "PyTrail doesn't have `breakpoint()`. Use Debug in the IDE instead."


def test_library_ignores_own_math(results):
    assert outputs(results, "own math.py") == ["3 1.5\n"]


def test_exit_message(results):
    assert results["exit message"]["results"] == [{"status": "ok", "error": None, "output": "bye\n"}]
