/* The modules that the app adds to Skulpt's library: ones that students can import, and ones that the app uses
 * itself, whose names start with _. python.js calls addModules() once, after Skulpt loads. */
(function (root) {
  "use strict";

  // Helpers for the checks, imported in front of every check
  const CHECK_PY = `
import _io


def _show(value):
    # Like repr, but with strings in double quotes (the same as show_value in build.py)
    if isinstance(value, str):
        text = repr(value)
        return text if '"' in value else '"' + text[1:-1] + '"'
    if isinstance(value, list):
        return "[" + ", ".join([_show(v) for v in value]) + "]"
    if isinstance(value, tuple):
        return "(" + ", ".join([_show(v) for v in value]) + ("," if len(value) == 1 else "") + ")"
    if isinstance(value, set) and value:
        return "{" + ", ".join([_show(v) for v in value]) + "}"
    if isinstance(value, dict):
        return "{" + ", ".join([_show(k) + ": " + _show(value[k]) for k in value]) + "}"
    return repr(value)


def _code(text):
    # Marks text to show in code font (app.js turns the marks into a code element)
    return "\\x02" + text + "\\x03"


def _is_code(label):
    # Whether a label is an expression, such as f("a  b"), rather than words, such as "x when n is 3"
    quote = None
    depth = 0
    for ch in label:
        if quote:
            if ch == quote:
                quote = None
        elif ch in "\\"'":
            quote = ch
        elif ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth -= 1
        elif ch == " " and depth == 0:
            return False
    return True


def expect(label, actual, expected):
    if type(actual) == type(expected) and actual == expected:
        return
    if _is_code(label):
        label = _code(label)
    message = label + " should be " + _code(_show(expected)) + ", but it is " + _code(_show(actual)) + "."
    if actual is None:
        message += " (Is a return statement missing?)"
    elif isinstance(actual, str) and type(expected) in (int, float):
        convert = type(expected).__name__
        message += " (It's a string. Is the call to \`" + convert + "()\` missing, or in the wrong place?)"
    raise AssertionError(message)


def expect_output(label, expected):
    # Like expect for what the program printed (the message comes from outputMessage in python.js)
    message = _io.output_message(label, expected)
    if message:
        raise AssertionError(message)


def printed():
    return _io.printed()
`;

  // Python's json module isn't in Skulpt, so loads() uses the browser's JSON.parse
  const JSON_JS = `var $builtinmodule = function (name) {
  return {
    loads: new Sk.builtin.func(function (s) {
      var v;
      try { v = JSON.parse(Sk.ffi.remapToJs(s)); }
      catch (e) { throw new Sk.builtin.ValueError("invalid JSON: " + e.message); }
      return Sk.ffi.remapToPy(v);
    })
  };
};`;

  const JSON_PY = `
import _jsonjs


def loads(text):
    return _jsonjs.loads(text)


def load(file):
    return loads(file.read())
`;

  // Skulpt has no csv module; this is csv.reader, for one line per row (no newlines inside quotes)
  const CSV_PY = `
def _fields(line, delimiter):
    fields = []
    field = ""
    quoted = False
    i = 0
    while i < len(line):
        ch = line[i]
        if quoted:
            if ch == '"' and i + 1 < len(line) and line[i + 1] == '"':
                field += '"'
                i += 1
            elif ch == '"':
                quoted = False
            else:
                field += ch
        elif ch == '"':
            quoted = True
        elif ch == delimiter:
            fields.append(field)
            field = ""
        elif ch != "\\n" and ch != "\\r":
            field += ch
        i += 1
    fields.append(field)
    return fields


def _rows(lines, delimiter):
    for line in lines:
        if line.strip("\\r\\n") == "":
            yield []
        else:
            yield _fields(line, delimiter)


def reader(lines, delimiter=","):
    # Not a generator itself, since Skulpt's generators can't take keyword arguments
    return _rows(lines, delimiter)
`;

  // The generator for random.py, after Skulpt's own MersenneTwister, which is the same one that Python uses
  const RANDOM_JS = `var $builtinmodule = function () {
  var twister, none = Sk.builtin.none.none$, func = f => new Sk.builtin.func(f);
  var bits = n => twister.genrand_int32() >>> (32 - n);   // for n from 1 to 32
  function manyBits(n) {
    var result = 0n;
    for (var i = 0; i < n; i += 32) result |= BigInt(bits(Math.min(32, n - i))) << BigInt(i);
    return result;
  }
  // Python's hash of a float, which it uses as the seed: the float modulo 2 ** 61 - 1, as an unsigned integer
  function hashFloat(value) {
    if (!Number.isFinite(value)) return Number.isNaN(value) ? 0n : value > 0 ? 314159n : (1n << 64n) - 314159n;
    var prime = (1n << 61n) - 1n, size = Math.abs(value), power = 0;
    while (!Number.isInteger(size)) { size *= 2; power++; }
    var hash = (BigInt(size) % prime) * (1n << BigInt((61 - power % 61) % 61)) % prime;
    return value < 0 && hash ? (1n << 64n) - (hash === 1n ? 2n : hash) : hash;
  }
  function seed(value) {
    var words = [], number;
    if (value === undefined || value === none) {
      number = 0n;
      for (var i = 0; i < 8; i++) number = number << 32n | BigInt(Math.floor(Math.random() * 4294967296));
    } else if (value instanceof Sk.builtin.int_) number = BigInt(value.v);
    else if (value instanceof Sk.builtin.float_) number = hashFloat(value.v);
    else if (value instanceof Sk.builtin.str) {
      // Python adds a SHA-512 hash of the text, so the numbers aren't the same as Python's
      number = 1n;
      for (var ch of value.v) number = number << 21n | BigInt(ch.codePointAt(0));
    } else throw new Sk.builtin.TypeError("The only supported seed types are:\\nNone, int, float, str, bytes, and bytearray.");
    if (number < 0n) number = -number;
    do { words.push(Number(number & 0xffffffffn)); number >>= 32n; } while (number);
    twister = new MersenneTwister(0);
    twister.init_by_array(words, words.length);
    return none;
  }
  seed();
  return {
    seed: func(seed),
    random: func(function random() { return new Sk.builtin.float_(twister.genrand_res53()); }),
    getrandbits: func(k => new Sk.builtin.int_(manyBits(k.v).toString())),
    // A random integer from 0 up to n, which must be positive
    below: func(function (n) {
      var limit = n.v, size = limit.toString(2).length, value;
      if (typeof limit === "number" && size <= 32) {
        do { value = bits(size); } while (value >= limit);
        return new Sk.builtin.int_(value);
      }
      do { value = manyBits(size); } while (value >= limit);
      return new Sk.builtin.int_(value.toString());
    }),
  };
};`;

  // Skulpt's random module gives other numbers than Python's for the same seed. These are Python's algorithms
  const RANDOM_PY = `
import math
from _random import below as _below, getrandbits, random, seed as _seed

_next = None   # gauss() makes two numbers at a time


def seed(a=None):
    """Start over with the numbers for a seed. The same seed gives the same numbers."""
    global _next
    _next = None
    _seed(a)


def _index(value):
    if not isinstance(value, int):
        raise TypeError("'" + type(value).__name__ + "' object cannot be interpreted as an integer")
    return value


def randrange(start, stop=None, step=1):
    """Choose a random item from range(stop) or range(start, stop[, step])."""
    if stop is None:
        if _index(start) <= 0:
            raise ValueError("empty range for randrange()")
        return _below(start)
    width = _index(stop) - _index(start)
    if _index(step) == 0:
        raise ValueError("zero step for randrange()")
    count = -(-width // step)
    if count <= 0:
        parts = [str(start), str(stop)] + ([str(step)] if step != 1 else [])
        raise ValueError("empty range in randrange(" + ", ".join(parts) + ")")
    return start + step * _below(count)


def randint(a, b):
    """Return random integer in range [a, b], including both end points."""
    if _index(b) < _index(a):
        raise ValueError("empty range in randint(" + str(a) + ", " + str(b) + ")")
    return a + _below(b - a + 1)


def choice(seq):
    """Choose a random element from a non-empty sequence."""
    if not len(seq):
        raise IndexError("Cannot choose from an empty sequence")
    return seq[_below(len(seq))]


def shuffle(x):
    """Shuffle list x in place, and return None."""
    for i in range(len(x) - 1, 0, -1):
        j = _below(i + 1)
        x[i], x[j] = x[j], x[i]


def sample(population, k):
    """Chooses k unique random elements from a population sequence.

    Returns a new list containing elements from the population while
    leaving the original population unchanged.
    """
    if isinstance(population, (set, frozenset, dict)) or not hasattr(population, "__getitem__"):
        raise TypeError("Population must be a sequence.  For dicts or sets, use sorted(d).")
    n = len(population)
    if not 0 <= _index(k) <= n:
        raise ValueError("Sample larger than population or is negative")
    result = []
    # Python picks one of these by which needs less memory, and they give different samples
    size = 21
    if k > 5:
        size += 4 ** math.ceil(math.log(k * 3, 4))
    if n <= size:
        pool = list(population)
        for i in range(k):
            j = _below(n - i)
            result.append(pool[j])
            pool[j] = pool[n - i - 1]
    else:
        chosen = set()
        for i in range(k):
            j = _below(n)
            while j in chosen:
                j = _below(n)
            chosen.add(j)
            result.append(population[j])
    return result


def uniform(a, b):
    """Get a random number in the range [a, b) or [a, b] depending on rounding."""
    return a + (b - a) * random()


def triangular(low=0.0, high=1.0, mode=None):
    """Triangular distribution, between two limits, with a given mode."""
    u = random()
    if high == low:
        return low
    c = 0.5 if mode is None else (mode - low) / (high - low)
    if u > c:
        u = 1.0 - u
        c = 1.0 - c
        low, high = high, low
    return low + (high - low) * math.sqrt(u * c)


def normalvariate(mu=0.0, sigma=1.0):
    """Normal distribution, where mu is the mean, and sigma is the standard deviation."""
    while True:
        u1 = random()
        u2 = 1.0 - random()
        z = 4 * math.exp(-0.5) / math.sqrt(2.0) * (u1 - 0.5) / u2
        if z * z / 4.0 <= -math.log(u2):
            return mu + z * sigma


def gauss(mu=0.0, sigma=1.0):
    """Gaussian distribution, where mu is the mean, and sigma is the standard deviation."""
    global _next
    z = _next
    _next = None
    if z is None:
        angle = random() * 2.0 * math.pi
        size = math.sqrt(-2.0 * math.log(1.0 - random()))
        z = math.cos(angle) * size
        _next = math.sin(angle) * size
    return mu + z * sigma


def lognormvariate(mu=0.0, sigma=1.0):
    """Log normal distribution."""
    return math.exp(normalvariate(mu, sigma))


def expovariate(lambd=1.0):
    """Exponential distribution, where lambd is 1.0 divided by the desired mean."""
    return -math.log(1.0 - random()) / lambd
`;

  // Skulpt has no pytest; this has the parts that a first course uses (the levels use only approx)
  const PYTEST_PY = `
import re


class approx:
    def __init__(self, expected, rel=1e-6, abs=1e-12):
        self.expected = expected
        self.rel = rel
        self.abs = abs

    def __eq__(self, actual):
        if isinstance(self.expected, (list, tuple)):
            if type(actual) != type(self.expected) or len(actual) != len(self.expected):
                return False
            pairs = zip(actual, self.expected)
            return all([a == approx(e, self.rel, self.abs) for a, e in pairs])
        if not isinstance(actual, (int, float)) or not isinstance(self.expected, (int, float)):
            return actual == self.expected
        size = self.expected if self.expected >= 0 else -self.expected
        diff = actual - self.expected
        return (diff if diff >= 0 else -diff) <= max(self.rel * size, self.abs)

    def __ne__(self, actual):
        return not self.__eq__(actual)

    def __repr__(self):
        return "approx(" + repr(self.expected) + ")"


class Failed(Exception):
    pass


def fail(reason=""):
    raise Failed(reason)


class raises:
    def __init__(self, expected, match=None):
        self.expected = expected
        self.match = match
        self.type = None
        self.value = None

    def __enter__(self):
        return self

    def __exit__(self, type, value, traceback):
        if type is None:
            raise Failed("DID NOT RAISE " + repr(self.expected))
        if not issubclass(type, self.expected):
            return False
        self.type = type
        self.value = value
        if self.match is not None and re.search(self.match, str(value)) is None:
            raise AssertionError("the message " + repr(str(value)) + " doesn't match " + repr(self.match))
        return True


class _Mark:
    def parametrize(self, names, values):
        if isinstance(names, str):
            names = [name.strip() for name in names.split(",") if name.strip()]

        def decorate(func):
            func.pytrail_cases = getattr(func, "pytrail_cases", []) + [(list(names), list(values))]
            return func
        return decorate


mark = _Mark()
`;

  // Used by the IDE to run tests: see test() in session.js
  const TESTS_PY = `
seen = []   # what the assert that failed compared: [left, operator, right], ["not", value], or just [value]


def _check(result, *parts):
    # Remember the parts only if the assert fails, so they aren't shown for a later error
    seen.clear()
    if not result:
        seen.extend(parts)
    return result


def compare(left, op, right):
    # Takes the place of a comparison in an assert statement
    if op == "==":
        result = left == right
    elif op == "!=":
        result = left != right
    elif op == "<":
        result = left < right
    elif op == "<=":
        result = left <= right
    elif op == ">":
        result = left > right
    elif op == ">=":
        result = left >= right
    elif op == "is":
        result = left is right
    elif op == "is not":
        result = left is not right
    elif op == "in":
        result = left in right
    else:
        result = left not in right
    return _check(result, left, op, right)


def negate(result):
    # The same, for an assert with not
    return _check(not result, "not", result)


def value(result):
    # The same, for any other assert
    return _check(result, result)


def _label(value, name, index):
    if value is None or isinstance(value, (str, int, float, bool)):
        return str(value)
    return name + str(index)


def _call(func, kwargs):
    return lambda: func(**kwargs)


def cases(func):
    # Each way to call a test, as (what to add to its name, a function without parameters)
    rows = [([], {})]
    for names, values in getattr(func, "pytrail_cases", []):
        more = []
        for labels, kwargs in rows:
            for i, value in enumerate(values):
                row = [value] if len(names) == 1 else list(value)
                if len(row) != len(names):
                    raise ValueError("parametrize has " + str(len(names)) + " names, but " + str(len(row)) + " values in " + repr(value))
                both = dict(kwargs)
                both.update(dict(zip(names, row)))
                more.append((labels + [_label(v, n, i) for n, v in zip(names, row)], both))
        rows = more
    return [("[" + "-".join(labels) + "]" if labels else "", _call(func, kwargs)) for labels, kwargs in rows]


def method_cases(cls, name):
    # The same, for a method of a Test class, with a new object for each call
    def call(run, i):
        return lambda: cases(getattr(cls(), name))[i][1]()
    return [(label, call(run, i)) for i, (label, run) in enumerate(cases(getattr(cls(), name)))]
`;

  // Access to the in-memory files and the output so far
  const IO_JS = `var $builtinmodule = function (name) {
  return {
    save: new Sk.builtin.func(function (n, t) {
      var name = Sk.ffi.remapToJs(n), text = Sk.ffi.remapToJs(t);
      Sk.pytrail.files[name] = text;
      if (Sk.pytrail.onSave) Sk.pytrail.onSave(name, text);
      return Sk.builtin.none.none$;
    }),
    read: new Sk.builtin.func(function (n) {
      return Sk.ffi.remapToPy(Sk.pytrail.files[Sk.ffi.remapToJs(n)]);
    }),
    exists: new Sk.builtin.func(function (n) {
      return Sk.ffi.remapToPy(Sk.pytrail.files[Sk.ffi.remapToJs(n)] !== undefined);
    }),
    printed: new Sk.builtin.func(function () {
      return Sk.ffi.remapToPy(Sk.pytrail.output);
    }),
    output_message: new Sk.builtin.func(function (label, expected) {
      return Sk.ffi.remapToPy(Sk.pytrail.outputMessage(Sk.pytrail.output, Sk.ffi.remapToJs(expected), Sk.ffi.remapToJs(label)));
    })
  };
};`;

  // Files live in memory: Skulpt can't write files, and in a browser its open() reads from the page
  const OPEN_PY = `
import _io


class FileNotFoundError(IOError):
    pass


_unsaved = []   # the open files that have text that isn't saved yet


def save_all(name=None):
    # Save what was written to the files that were never closed: all of them, or only those with one name
    for file in list(_unsaved):
        if name is None or file.name == name:
            file.flush()


class _File:
    def _check(self):
        if self.closed:
            raise ValueError("I/O operation on closed file.")

    def __enter__(self):
        self._check()
        return self

    def __exit__(self, *args):
        self.close()

    def flush(self):
        self._check()


class _ReadFile(_File):
    def __init__(self, name):
        self.name = name
        parts = _io.read(name).split("\\n")
        self.lines = [part + "\\n" for part in parts[:-1]]
        if parts[-1]:
            self.lines.append(parts[-1])
        self.pos = 0
        self.closed = False

    def __iter__(self):
        return self

    def __next__(self):
        self._check()
        if self.pos >= len(self.lines):
            raise StopIteration
        self.pos += 1
        return self.lines[self.pos - 1]

    def readline(self):
        self._check()
        if self.pos >= len(self.lines):
            return ""
        self.pos += 1
        return self.lines[self.pos - 1]

    def readlines(self):
        self._check()
        rest = self.lines[self.pos:]
        self.pos = len(self.lines)
        return rest

    def read(self):
        return "".join(self.readlines())

    def close(self):
        self.closed = True


class _WriteFile(_File):
    def __init__(self, name, mode):
        self.name = name
        self.parts = []
        self.closed = False
        if mode == "a" and _io.exists(name):
            self.parts.append(_io.read(name))
        _io.save(name, "".join(self.parts))   # opening a file creates it, or empties it

    def write(self, text):
        self._check()
        if not isinstance(text, str):
            raise TypeError("write() argument must be str, not " + type(text).__name__)
        self.parts.append(text)
        if self not in _unsaved:
            _unsaved.append(self)
        return len(text)

    def writelines(self, lines):
        for line in lines:
            self.write(line)

    def flush(self):
        self._check()
        if self in _unsaved:
            _unsaved.remove(self)
            _io.save(self.name, "".join(self.parts))

    def close(self):
        if not self.closed:
            self.flush()
        self.closed = True


def open(name, mode="r", encoding=None, newline=None):
    """Open a file to read it ("r"), replace it ("w"), or add to the end of it ("a")."""
    path = str(name)
    while path.startswith("./"):
        path = path[2:]
    # Python closes a file once nothing refers to it, such as when a function ends. Skulpt can't tell when that is
    save_all(path)
    if mode in ("w", "a", "wt", "at"):
        return _WriteFile(path, mode[0])
    if mode not in ("r", "rt"):
        raise ValueError("this app can open files only with mode 'r', 'w', or 'a'")
    if not _io.exists(path):
        raise FileNotFoundError("[Errno 2] No such file or directory: " + repr(name))
    return _ReadFile(path)
`;

  // Skulpt's sys module has no exit()
  const sysWithExit = code => `var $sys = (function () { ${code}
  return $builtinmodule; })();
var $builtinmodule = function (name) {
  var sys = $sys(name);
  sys.exit = new Sk.builtin.func(function (why) {
    throw new Sk.builtin.SystemExit(why === undefined ? Sk.builtin.none.none$ : why);
  });
  return sys;
};`;

  /** Add the modules to Skulpt's library. Each one is compiled only when a program imports it. */
  function addModules() {
    const lib = Sk.builtinFiles.files;
    lib["src/lib/_jsonjs.js"] = JSON_JS;
    lib["src/lib/json/__init__.py"] = JSON_PY;   // replaces Skulpt's "not yet implemented" stub
    lib["src/lib/_io.js"] = IO_JS;
    lib["src/lib/_check.py"] = CHECK_PY;
    lib["src/lib/_open.py"] = OPEN_PY;
    lib["src/lib/pytest.py"] = PYTEST_PY;
    lib["src/lib/_tests.py"] = TESTS_PY;
    lib["src/lib/csv.py"] = CSV_PY;         // just csv.reader, replacing Skulpt's stub
    lib["src/lib/_random.js"] = lib["src/lib/random.js"].split("var $builtinmodule")[0] + RANDOM_JS;
    lib["src/lib/random.py"] = RANDOM_PY;
    delete lib["src/lib/random.js"];
    lib["src/builtin/sys.js"] = sysWithExit(lib["src/builtin/sys.js"]);
  }

  root.addModules = addModules;
  if (typeof module !== "undefined" && module.exports) module.exports = addModules;
})(typeof window !== "undefined" ? window : globalThis);
