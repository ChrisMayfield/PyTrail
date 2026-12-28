"""Build a program with every operator, statement, and built-in that can call a student's code.

test_ide.py runs it in Python, and with Run and Debug, which must all print the same thing. Skulpt
has lost track of a value when the code that it calls pauses. Each method has at least two lines, so
that it can pause between them.
"""

import textwrap

BINARY = {
    "add": "+", "sub": "-", "mul": "*", "truediv": "/", "floordiv": "//", "mod": "%", "pow": "**",
    "xor": "^", "lshift": "<<", "rshift": ">>",
}
COMPARE = {"eq": "==", "ne": "!=", "lt": "<", "le": "<=", "gt": ">", "ge": ">="}
UNARY = {
    "neg": "'neg'", "pos": "'pos'", "invert": "'invert'", "abs": "'abs'",
    "int": "7", "float": "1.5", "index": "1", "hash": "3",
}

CLASSES = """
class S:
    def __init__(self, items):
        self.items = items
    def __getitem__(self, i):
        x = self.items[i]
        return x
    def __setitem__(self, i, x):
        y = x
        self.items[i] = y
    def __delitem__(self, i):
        y = i
        del self.items[y]
    def __len__(self):
        n = len(self.items)
        return n
    def __contains__(self, x):
        y = x == 1
        return y
    def __iter__(self):
        x = iter(self.items)
        return x
    def __call__(self, x):
        y = x
        return y
    def __enter__(self):
        y = 1
        return y
    def __exit__(self, a, b, c):
        y = 1
        return False
    def __hash__(self):
        y = 5
        return y
    def __reversed__(self):
        y = [3]
        return iter(y)
class I:
    def __init__(self):
        self.n = 0
    def __iter__(self):
        x = self
        return x
    def __next__(self):
        self.n += 1
        if self.n > 3:
            raise StopIteration
        return self.n
class F:
    def __bool__(self):
        x = False
        return x
class Z:
    def __len__(self):
        x = 0
        return x
class A:
    def __getattr__(self, name):
        x = name
        return x
    def __format__(self, spec):
        x = "f" + spec
        return x
    def __str__(self):
        x = "s"
        return x
    def __repr__(self):
        x = "r"
        return x
    @property
    def p(self):
        x = 4
        return x
def g(n=3):
    for i in range(n):
        x = i
        yield x
def k(x):
    y = -x
    return y
def odd(x):
    y = x % 2
    return y == 1
def add2(a, b):
    y = a + b
    return y
def dec(f):
    y = f
    return y
xs = [9]
d = {}
"""

EXPRESSIONS = """
-N(1)
+N(1)
~N(1)
abs(N(1))
int(N(1))
float(N(1))
round(N(1))
[5, 6][N(1)]
7 in S([1])
1 in S([1])
7 not in S([1])
1 not in S([1])
3 in g()
2 in g()
3 not in g()
5 in I()
2 in I()
5 in map(k, [1])
-1 in map(k, [1])
N(2) in [N(1)]
N(1) in [N(1)]
N(1) in (N(2), N(1))
N(5) in [1, 5]
[1, N(2)] == [1, N(2)]
[N(1)] < [N(2)]
(N(1),) == (N(2),)
{'a': N(1)} == {'a': N(2)}
[x for x in range(4) if x in I()]
[x for x in range(4) if x not in S([1])]
1 < N(2) < 3
3 < N(2) < 3
not F()
not Z()
bool(F())
bool(Z())
F() or 5
Z() or 5
1 if F() else 2
[x for x in [1] if F()]
any([F(), F()])
all([F()])
any(odd(x) for x in [2])
S([1])[0]
len(S([1]))
S([1])(4)
list(S([1, 2]))
tuple(I())
set(g())
sorted(g(), key=k)
sorted([N(3).v, 1])
[n.v for n in sorted([N(3), N(1), N(2)])]
max(g(), key=k)
min([N(3), N(1)]).v
max([N(3), N(1)]).v
min(g())
sum(g())
sum(map(k, [1, 2]))
sum([N(1)])
list(map(k, [1, 2]))
list(filter(odd, [1, 2, 3]))
list(zip(g(), I()))
list(enumerate(g()))
list(reversed(S([1])))
dict(zip('ab', g()))
dict((x, x) for x in g())
{x: k(x) for x in g()}
{k(x) for x in [1]}
[*g(), *I()]
(*g(), 1)
{*g()}
print(*g())
max(*g())
'-'.join(str(k(x)) for x in [1])
'-'.join(str(x) for x in g())
A().foo
A().p
str(A())
repr(A())
f'{A()}'
f'{A():>4}'
f'{A()!r}'
'{}'.format(A())
'%s' % A()
format(A(), 'x')
[A()]
getattr(A(), 'q')
hasattr(A(), 'q')
[1, 2, 3].index(N(2))
[N(1), N(2)].count(N(1))
[9] + list(g())
[0, 1, 2][k(-1)]
[0, 1, 2][k(-1):]
isinstance(N(1), N)
next(g())
next(I())
list(iter(I()))
{N(1): 2}[N(1)]
{S([1]): 2} is None
N(1) in {N(1): 2}
N(2) in {N(1)}
d.get(k(1), k(2))
(lambda x: k(x))(3)
k(k(2))
add2(*g(2))
add2(**{'a': 1, 'b': 2})
frozenset(g())
{1}.issubset(g())
set(g()) == {0, 1, 2}
bytes(g())
sorted(g(), reverse=True)
str(k(1)) + str(k(2))
N(1) is N(1)
divmod(N(7), 2) if False else 0
"""

# Separated by blank lines
STATEMENTS = """
xs += g()
print(xs)

xs += I()
print(xs)

xs += S([1])
print(xs)

xs += map(k, [1])
print(xs)

xs += (x for x in g())
print(xs)

xs.extend(g())
print(xs)

xs.extend(I())
print(xs)

xs[0] += k(1)
print(xs)

d['b'] = [1]
d['b'] += g()
print(d['b'])

class O:
    pass
o = O()
o.z = [1]
o.z += g()
print(o.z)

xs[1:] = g()
print(xs)

xs[0:0] = I()
print(xs)

d.update((x, x) for x in g())
print(d)

d.update({'a': k(1)})
print(d)

d.setdefault('a', []).extend(g())
print(d)

xs.sort(key=k)
print(xs)

ns = [N(3), N(1)]
ns.sort()
print([n.v for n in ns])

ns = [N(3), N(1)]
ns.remove(N(1))
print(len(ns))

a, b, c = g()
print(a, b, c)

a, *b = g()
print(a, b)

a, b, c = I()
print(a, b, c)

s = S([1, 2])
s[0] = 5
del s[1]
print(s.items)

s = S([1, 2])
s[0] += 5
print(s.items)

with S([1]) as w:
    print(w)

for x in I():
    print(x)

for x in S([1, 2]):
    print(x)

for x in reversed(S([1])):
    print(x)

while F():
    print('no')
print('end')

while Z():
    print('no')
print('end')

if F():
    print('no')
elif Z():
    print('no')
else:
    print('ok')

assert not F()
print('ok')

try:
    assert F(), k(1)
except AssertionError as e:
    print(e)

@dec
def h():
    return 1
print(h())

class K:
    a = []
    while len(a) < 3:
        a.append(1)
    for i in range(2):
        a.append(i)
    b = k(3)
print(K.a, K.b)

class K:
    x = 5
    while x in g():
        x = 0
    if 7 in S([1]):
        x = 1
print(K.x)

def y():
    x = yield 1
    print(x)
    yield 2
z = y()
next(z)
print(z.send(4))

def f(a, b=k(2)):
    return b
print(f(1))

for i in range(3):
    'x'
print(i)

n = 0
while n in g(2):
    n += 1
print(n)

x = 5
if x in g():
    print('no')
print(x in I(), x)

def deep(n):
    return n in g() and deep(n + 1) or n
print(deep(0))

import random
random.seed(1)
ran = list(g())
random.shuffle(ran)
print(len(ran), random.choice(S([1])))
"""


def number_class():
    """Write the code of N, a class with every operator.

    Returns:
        str: the code
    """
    code = "class N:\n    def __init__(self, v):\n        self.v = v\n"

    def add(name, value, params="self"):
        return f"    def __{name}__({params}):\n        x = {value}\n        return x\n"

    for name in BINARY:
        for prefix in ("", "r", "i"):
            value = f"('{prefix}{name}', getattr(o, 'v', o))"
            code += add(prefix + name, value, "self, o")
    for name, op in COMPARE.items():
        code += add(name, f"self.v {op} getattr(o, 'v', o)", "self, o")
    for name, value in UNARY.items():
        code += add(name, value)
    return code + add("round", 2, "self, n=0")


def program():
    """Write the whole program. An error in one case prints its name, and the rest still run.

    Returns:
        str: the code
    """
    cases = []
    for op in BINARY.values():
        cases += [f"print(N(3) {op} N(2), 2 {op} N(3))", f"a = N(3)\na {op}= 2\nprint(a)"]
    for op in COMPARE.values():
        cases.append(f"print(N(3) {op} N(2), N(2) {op} N(2), 'y' if N(3) {op} N(3) else 'n')")
    cases += [f"print({line})" for line in EXPRESSIONS.strip().split("\n")]
    cases += STATEMENTS.strip().split("\n\n")
    code = number_class() + CLASSES
    for case in cases:
        code += f"try:\n{textwrap.indent(case, '    ')}\n"
        code += "except Exception as err:\n    print(type(err).__name__)\n"
    return code
