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

  // Skulpt has no json module. This has a parser, because the browser's JSON.parse can't tell 1.0 from 1, changes large
  // integers, and moves keys such as "2" to the front
  const JSON_JS = `var $builtinmodule = function () {
  var none = Sk.builtin.none.none$, SPACE = /[ \\t\\n\\r]*/y, NUMBER = /(-?(?:0|[1-9][0-9]*))(\\.[0-9]+)?([eE][-+]?[0-9]+)?/y;
  var WORDS = {
    null: none, true: Sk.builtin.bool.true$, false: Sk.builtin.bool.false$, NaN: new Sk.builtin.float_(NaN),
    Infinity: new Sk.builtin.float_(Infinity), "-Infinity": new Sk.builtin.float_(-Infinity),
  };
  var ESCAPES = { '"': '"', "\\\\": "\\\\", "/": "/", b: "\\b", f: "\\f", n: "\\n", r: "\\r", t: "\\t" };
  var SHORT = { '"': '\\\\"', "\\\\": "\\\\\\\\", "\\b": "\\\\b", "\\f": "\\\\f", "\\n": "\\\\n", "\\r": "\\\\r", "\\t": "\\\\t" };

  // The value of some JSON. For a mistake in it, this raises what makeError(message, position) returns
  function parse(pyText, makeError) {
    var text = pyText.v, pos = 0;
    function fail(message, at) {
      throw Sk.misceval.callsimArray(makeError, [new Sk.builtin.str(message), new Sk.builtin.int_(at)]);
    }
    function skipSpace() {
      SPACE.lastIndex = pos;
      SPACE.test(text);
      pos = SPACE.lastIndex;
      return text[pos];
    }
    function string() {
      var start = pos++, out = "";
      for (;;) {
        var ch = text[pos];
        if (ch === undefined) fail("Unterminated string starting at", start);
        if (ch === '"') { pos++; return out; }
        if (ch < " ") fail("Invalid control character at", pos);
        if (ch !== "\\\\") { out += ch; pos++; continue; }
        var next = text[pos + 1];
        if (next === undefined) fail("Unterminated string starting at", start);
        if (next === "u") {
          var code = text.slice(pos + 2, pos + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(code)) fail("Invalid \\\\uXXXX escape", pos + 1);
          out += String.fromCharCode(parseInt(code, 16));
          pos += 6;
        } else {
          if (!(next in ESCAPES)) fail("Invalid \\\\escape", pos);
          out += ESCAPES[next];
          pos += 2;
        }
      }
    }
    // The items up to the closing bracket, after the opening one
    function items(close, kind, readItem) {
      pos++;
      if (skipSpace() === close) { pos++; return; }
      for (;;) {
        readItem();
        var ch = skipSpace(), comma = pos;
        if (ch !== close && ch !== ",") fail("Expecting ',' delimiter", pos);
        pos++;
        if (ch === close) return;
        if (skipSpace() === close) fail("Illegal trailing comma before end of " + kind, comma);
      }
    }
    function value() {
      var ch = text[pos];
      if (ch === '"') return new Sk.builtin.str(string());
      if (ch === "[") {
        var list = [];
        items("]", "array", () => list.push(value()));
        return new Sk.builtin.list(list);
      }
      if (ch === "{") {
        var dict = new Sk.builtin.dict([]);
        items("}", "object", function () {
          if (text[pos] !== '"') fail("Expecting property name enclosed in double quotes", pos);
          var key = new Sk.builtin.str(string());
          if (skipSpace() !== ":") fail("Expecting ':' delimiter", pos);
          pos++;
          skipSpace();
          dict.mp$ass_subscript(key, value());
        });
        return dict;
      }
      for (var word in WORDS) {
        if (text.startsWith(word, pos)) { pos += word.length; return WORDS[word]; }
      }
      NUMBER.lastIndex = pos;
      var match = NUMBER.exec(text);
      if (!match) fail("Expecting value", pos);
      pos += match[0].length;
      if (match[2] || match[3]) return new Sk.builtin.float_(Number(match[0]));
      return new Sk.builtin.int_(match[0].length < 16 ? Number(match[0]) || 0 : match[0]);
    }
    skipSpace();
    var result = value();
    skipSpace();
    if (pos < text.length) fail("Extra data", pos);
    return result;
  }

  function quote(text, ascii) {
    return '"' + text.replace(ascii ? /["\\\\]|[^ -~]/g : /["\\\\\\x00-\\x1f]/g,
      ch => SHORT[ch] || "\\\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0")) + '"';
  }

  // The JSON of a value. indent is None or a string, and other is None or a function to convert any other value
  function write(top, indent, comma, colon, ascii, sortKeys, skipKeys, other) {
    var open = new Set(), step = indent === none ? null : indent.v;
    ascii = Sk.misceval.isTrue(ascii);
    // A None, bool, int, or float, or else undefined
    function simple(value) {
      if (value === none) return "null";
      if (value instanceof Sk.builtin.bool) return value.v ? "true" : "false";
      if (value instanceof Sk.builtin.int_) return value.v.toString();
      if (!(value instanceof Sk.builtin.float_)) return undefined;
      return Number.isFinite(value.v) ? Sk.builtin.float_.prototype.$r.call(value).v : String(value.v);
    }
    function entries(dict) {
      var pairs = dict.$items();
      if (Sk.misceval.isTrue(sortKeys)) {
        pairs = Sk.misceval.arrayFromIterable(Sk.misceval.callsimArray(Sk.builtins.sorted,
          [new Sk.builtin.list(pairs.map(pair => new Sk.builtin.tuple(pair)))])).map(pair => pair.v);
      }
      var result = [];
      for (var [key, value] of pairs) {
        var name = key instanceof Sk.builtin.str ? key.v : simple(key);
        if (name !== undefined) result.push([name, value]);
        else if (!Sk.misceval.isTrue(skipKeys)) {
          throw new Sk.builtin.TypeError("keys must be str, int, float, bool or None, not " + Sk.abstr.typeName(key));
        }
      }
      return result;
    }
    function encode(value, margin) {
      if (value instanceof Sk.builtin.str) return quote(value.v, ascii);
      var text = simple(value);
      if (text !== undefined) return text;
      var isDict = value instanceof Sk.builtin.dict, isList = value instanceof Sk.builtin.list || value instanceof Sk.builtin.tuple;
      if (!isDict && !isList && other === none) {
        throw new Sk.builtin.TypeError("Object of type " + Sk.abstr.typeName(value) + " is not JSON serializable");
      }
      if (open.has(value)) throw new Sk.builtin.ValueError("Circular reference detected");
      open.add(value);
      var inner = step === null ? "" : margin + step;
      if (isDict) text = entries(value).map(([name, item]) => quote(name, ascii) + colon.v + encode(item, inner));
      else if (isList) text = value.v.map(item => encode(item, inner));
      else text = encode(Sk.misceval.callsimArray(other, [value]), margin);
      open.delete(value);
      if (!isDict && !isList) return text;
      var [first, last] = isDict ? "{}" : "[]";
      if (!text.length || step === null) return first + text.join(comma.v) + last;
      return first + inner + text.join(comma.v + inner) + margin + last;
    }
    return new Sk.builtin.str(encode(top, "\\n"));
  }

  return { parse: new Sk.builtin.func(parse), write: new Sk.builtin.func(write) };
};`;

  const JSON_PY = `
import _jsonjs


class JSONDecodeError(ValueError):
    """A mistake in some JSON: msg says what it is, and lineno and colno say where."""

    def __init__(self, msg, doc, pos):
        before = doc[:pos]
        self.msg = msg
        self.doc = doc
        self.pos = pos
        self.lineno = before.count("\\n") + 1
        self.colno = pos - before.rfind("\\n")
        where = "line " + str(self.lineno) + " column " + str(self.colno) + " (char " + str(pos) + ")"
        super().__init__(msg + ": " + where)


def loads(s):
    """Convert a string that contains JSON to a Python value."""
    if not isinstance(s, str):
        raise TypeError("the JSON object must be str, bytes or bytearray, not " + type(s).__name__)
    return _jsonjs.parse(s, lambda msg, pos: JSONDecodeError(msg, s, pos))


def load(fp):
    """Convert the JSON in an open file to a Python value."""
    return loads(fp.read())


def dumps(obj, *, skipkeys=False, ensure_ascii=True, indent=None, separators=None, default=None, sort_keys=False):
    """Convert a value to a string of JSON."""
    if separators is None:
        separators = (", " if indent is None else ",", ": ")
    if indent is not None and not isinstance(indent, str):
        indent = " " * indent
    comma, colon = separators
    return _jsonjs.write(obj, indent, comma, colon, ensure_ascii, sort_keys, skipkeys, default)


def dump(obj, fp, *, skipkeys=False, ensure_ascii=True, indent=None, separators=None, default=None, sort_keys=False):
    """Write a value to an open file as JSON."""
    fp.write(dumps(obj, skipkeys=skipkeys, ensure_ascii=ensure_ascii, indent=indent, separators=separators,
                   default=default, sort_keys=sort_keys))
`;

  // Skulpt has no csv module. This has everything in Python's except other dialects and a few options
  const CSV_PY = `
QUOTE_MINIMAL = 0
QUOTE_ALL = 1
QUOTE_NONNUMERIC = 2


class Error(Exception):
    pass


def _delimiter(dialect, delimiter):
    if delimiter is None:
        if dialect not in ("excel", "excel-tab"):
            raise Error("unknown dialect")
        return "\\t" if dialect == "excel-tab" else ","
    if not isinstance(delimiter, str):
        raise TypeError('"delimiter" must be a unicode character, not ' + type(delimiter).__name__)
    if len(delimiter) != 1:
        raise TypeError('"delimiter" must be a unicode character, not a string of length ' + str(len(delimiter)))
    return delimiter


class reader:
    """Read rows from an open file, or any other lines of text. Each row is a list of strings."""

    def __init__(self, csvfile, dialect="excel", *, delimiter=None, quotechar='"', skipinitialspace=False,
                 quoting=QUOTE_MINIMAL):
        self._lines = iter(csvfile)
        self._delimiter = _delimiter(dialect, delimiter)
        self._quotechar = quotechar
        self._skip = skipinitialspace
        self._numbers = quoting == QUOTE_NONNUMERIC
        self.line_num = 0

    def __iter__(self):
        return self

    def _line(self):
        line = next(self._lines)
        if not isinstance(line, str):
            raise Error("iterator should return strings, not " + type(line).__name__
                        + " (the file should be opened in text mode)")
        self.line_num += 1
        return line

    def __next__(self):
        line = self._line()
        if line.strip("\\r\\n") == "":
            return []
        if self._quotechar not in line and not self._skip and not self._numbers:
            return line.rstrip("\\r\\n").split(self._delimiter)   # much faster than reading each character
        row = []
        field = ""
        state = "start"   # of a field, or "plain" or "quoted" inside one, or "closed" after its last quote
        was_quoted = False
        while True:
            for ch in line:
                if state == "quoted":
                    if ch == self._quotechar:
                        state = "closed"
                    else:
                        field += ch
                elif ch == self._quotechar and state != "plain":
                    if state == "closed":
                        field += ch   # two quotes in a row are one quote
                    state = "quoted"
                    was_quoted = True
                elif ch == self._delimiter:
                    row.append(self._value(field, was_quoted))
                    field = ""
                    state = "start"
                    was_quoted = False
                elif ch != "\\n" and ch != "\\r" and not (ch == " " and state == "start" and self._skip):
                    field += ch
                    state = "plain"
            if state != "quoted":
                break
            try:
                line = self._line()   # the field continues on the next line
            except StopIteration:
                break
        row.append(self._value(field, was_quoted))
        return row

    def _value(self, field, was_quoted):
        return float(field) if self._numbers and not was_quoted else field


class writer:
    """Write rows to an open file. Each row is a list, or anything else to loop over."""

    def __init__(self, csvfile, dialect="excel", *, delimiter=None, quotechar='"', lineterminator="\\r\\n",
                 quoting=QUOTE_MINIMAL):
        if not hasattr(csvfile, "write"):
            raise TypeError('argument 1 must have a "write" method')
        self._file = csvfile
        self._delimiter = _delimiter(dialect, delimiter)
        self._quotechar = quotechar
        self._end = lineterminator
        self._quoting = quoting

    def _text(self, value):
        text = "" if value is None else str(value)
        special = [ch for ch in self._delimiter + self._quotechar + "\\r\\n" + self._end if ch in text]
        if (special or self._quoting == QUOTE_ALL
                or self._quoting == QUOTE_NONNUMERIC and not isinstance(value, (int, float))):
            return self._quotechar + text.replace(self._quotechar, self._quotechar * 2) + self._quotechar
        return text

    def writerow(self, row):
        """Write one row."""
        if not hasattr(row, "__iter__"):
            raise Error("iterable expected, not " + type(row).__name__)
        fields = [self._text(value) for value in row]
        if fields == [""]:
            fields = [self._quotechar * 2]   # so that it isn't a blank line
        return self._file.write(self._delimiter.join(fields) + self._end)

    def writerows(self, rows):
        """Write a list of rows."""
        for row in rows:
            self.writerow(row)


class DictReader:
    """Read rows as dictionaries. Their keys are the fieldnames, or else the values in the first row."""

    def __init__(self, f, fieldnames=None, restkey=None, restval=None, dialect="excel", **options):
        self._fieldnames = fieldnames
        self.restkey = restkey
        self.restval = restval
        self.reader = reader(f, dialect, **options)

    @property
    def fieldnames(self):
        if self._fieldnames is None:
            try:
                self._fieldnames = next(self.reader)
            except StopIteration:
                pass
        return self._fieldnames

    @property
    def line_num(self):
        return self.reader.line_num

    def __iter__(self):
        return self

    def __next__(self):
        names = self.fieldnames
        row = next(self.reader)
        while row == []:
            row = next(self.reader)
        result = dict(zip(names, row))
        if len(row) > len(names):
            result[self.restkey] = row[len(names):]
        for name in names[len(row):]:
            result[name] = self.restval
        return result


class DictWriter:
    """Write dictionaries as rows, with their values in the order of the fieldnames."""

    def __init__(self, f, fieldnames, restval="", extrasaction="raise", dialect="excel", **options):
        if extrasaction not in ("raise", "ignore"):
            raise ValueError("extrasaction (" + extrasaction + ") must be 'raise' or 'ignore'")
        self.fieldnames = fieldnames
        self.restval = restval
        self.extrasaction = extrasaction
        self.writer = writer(f, dialect, **options)

    def writeheader(self):
        """Write the fieldnames as the first row."""
        return self.writer.writerow(self.fieldnames)

    def writerow(self, rowdict):
        """Write one dictionary."""
        extra = [repr(key) for key in rowdict if key not in self.fieldnames]
        if extra and self.extrasaction == "raise":
            raise ValueError("dict contains fields not in fieldnames: " + ", ".join(extra))
        return self.writer.writerow([rowdict.get(name, self.restval) for name in self.fieldnames])

    def writerows(self, rowdicts):
        """Write a list of dictionaries."""
        for rowdict in rowdicts:
            self.writerow(rowdict)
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
import _math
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


def choices(population, weights=None, *, cum_weights=None, k=1):
    """Return a k sized list of population elements chosen with replacement.

    If the relative weights or cumulative weights are not specified,
    the selections are made with equal probability.
    """
    n = len(population)
    if cum_weights is None:
        if weights is None:
            return [population[_math.floor(random() * n)] for i in range(k)]
        cum_weights = []
        total = 0
        for weight in weights:
            total += weight
            cum_weights.append(total)
    elif weights is not None:
        raise TypeError("Cannot specify both weights and cumulative weights")
    if len(cum_weights) != n:
        raise ValueError("The number of weights does not match the population")
    total = cum_weights[-1] + 0.0
    if total <= 0.0:
        raise ValueError("Total of weights must be greater than zero")
    if not _math.isfinite(total):
        raise ValueError("Total of weights must be finite")
    result = []
    for i in range(k):
        size = random() * total
        low, high = 0, n - 1
        while low < high:   # find the first cumulative weight that is larger
            middle = (low + high) // 2
            if size < cum_weights[middle]:
                high = middle
            else:
                low = middle + 1
        result.append(population[low])
    return result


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
        size += 4 ** _math.ceil(_math.log(k * 3, 4))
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
    return low + (high - low) * _math.sqrt(u * c)


def normalvariate(mu=0.0, sigma=1.0):
    """Normal distribution, where mu is the mean, and sigma is the standard deviation."""
    while True:
        u1 = random()
        u2 = 1.0 - random()
        z = 4 * _math.exp(-0.5) / _math.sqrt(2.0) * (u1 - 0.5) / u2
        if z * z / 4.0 <= -_math.log(u2):
            return mu + z * sigma


def gauss(mu=0.0, sigma=1.0):
    """Gaussian distribution, where mu is the mean, and sigma is the standard deviation."""
    global _next
    z = _next
    _next = None
    if z is None:
        angle = random() * 2.0 * _math.pi
        size = _math.sqrt(-2.0 * _math.log(1.0 - random()))
        z = _math.cos(angle) * size
        _next = _math.sin(angle) * size
    return mu + z * sigma


def lognormvariate(mu=0.0, sigma=1.0):
    """Log normal distribution."""
    return _math.exp(normalvariate(mu, sigma))


def expovariate(lambd=1.0):
    """Exponential distribution, where lambd is 1.0 divided by the desired mean."""
    return -_math.log(1.0 - random()) / lambd
`;

  // Skulpt has no pytest; this has the parts that a first course uses (the levels use only approx and raises)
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
import _io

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
    def call():
        if isinstance(kwargs.get("capsys"), _Capsys):
            _io.capture()
        return func(**kwargs)
    return call


class _Captured:
    # What capsys.readouterr() returns. As in pytest, it acts like the tuple (out, err), too. The err is always empty, since
    # sys.stderr prints with everything else.
    def __init__(self, out):
        self.out = out
        self.err = ""

    def __iter__(self):
        return iter((self.out, self.err))

    def __getitem__(self, index):
        return (self.out, self.err)[index]

    def __len__(self):
        return 2

    def __eq__(self, other):
        return isinstance(other, (tuple, _Captured)) and tuple(self) == tuple(other)

    def __ne__(self, other):
        return not self == other

    def __repr__(self):
        return "CaptureResult(out=" + repr(self.out) + ", err=" + repr(self.err) + ")"


class _Capsys:
    # The only one of pytest's fixtures: what the test has printed since the last time it asked
    def readouterr(self):
        return _Captured(_io.take_printed())


def cases(func):
    # Each way to call a test, as (what to add to its name, a function without parameters)
    rows = [([], {"capsys": _Capsys()} if _io.has_parameter(func, "capsys") else {})]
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
      var name = Sk.ffi.remapToJs(n);
      Sk.pytrail.files[name] = Sk.ffi.remapToJs(t);
      if (Sk.pytrail.onSave) Sk.pytrail.onSave(name);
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
    take_printed: new Sk.builtin.func(function () {
      return Sk.ffi.remapToPy(Sk.pytrail.takePrinted());
    }),
    capture: new Sk.builtin.func(function () {
      Sk.pytrail.capture();
      return Sk.builtin.none.none$;
    }),
    has_parameter: new Sk.builtin.func(function (f, name) {
      var code = (f.im_func || f).func_code;
      return Sk.ffi.remapToPy((code.co_varnames || []).slice(0, code.co_argcount).some(n => String(n.v ?? n) === Sk.ffi.remapToJs(name)));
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
    def __init__(self, name, newline):
        self.name = name
        text = _io.read(name)
        if newline is None:
            text = text.replace("\\r\\n", "\\n").replace("\\r", "\\n")   # Ex: from csv.writer
        parts = text.split("\\n")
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
    return _ReadFile(path, newline)
`;

  // Skulpt's sys module has no exit() or stderr. There's only one place to print, so stderr is the same as stdout
  const sysWithExit = code => `var $sys = (function () { ${code}
  return $builtinmodule; })();
var $builtinmodule = function (name) {
  var sys = $sys(name);
  sys.exit = new Sk.builtin.func(function (why) {
    throw new Sk.builtin.SystemExit(why === undefined ? Sk.builtin.none.none$ : why);
  });
  sys.stderr = sys.stdout;
  return sys;
};`;

  // Shared by math and statistics
  const EXACT_JS = `  // Exact math with BigInt, for results that are rounded only once, as in Python
  function isqrt(n) {
    if (n < 2n) return n;
    var root = 1n << BigInt((n.toString(2).length + 1) >> 1);   // too large, and then smaller each time
    for (;;) {
      var next = (root + n / root) >> 1n;
      if (next >= root) return root;
      root = next;
    }
  }
  // [integers, k] for some floats and integers: each one is its integer divided by 2 ** k
  function scale(numbers) {
    var pairs = numbers.map(function (x) {
      var k = 0;
      while (typeof x === "number" && !Number.isInteger(x)) { x *= 2; k++; }
      return [BigInt(x), k];
    });
    var most = pairs.reduce((max, [, k]) => Math.max(max, k), 0);
    return [pairs.map(([n, k]) => n << BigInt(most - k)), most];
  }
  // The float nearest to top / bottom, or to its square root
  function nearest(top, bottom, root) {
    if (top < 0n) return -nearest(-top, bottom, root);
    if (!top) return 0;
    var shift = Math.max(0, 130 - top.toString(2).length + bottom.toString(2).length);
    if (shift % 2) shift++;
    top <<= BigInt(shift);
    var whole = top / bottom, exact = whole * bottom === top;
    if (root) {
      var square = whole;
      whole = isqrt(square);
      exact = exact && whole * whole === square;
      shift /= 2;
    }
    // The last bit, which is too small to matter, says that the rest isn't zero, so that Number() rounds the right way
    var result = Number(exact ? whole : whole | 1n);
    for (; shift > 1000; shift -= 1000) result /= 2 ** 1000;
    return result / 2 ** shift;
  }`;

  // Skulpt's math gives nan or infinity for some errors (Ex: asin(2) and log2(0)), and lacks the newer functions
  const mathFixed = code => `var $math = (function () { ${code}
  return $builtinmodule; })();
var $builtinmodule = function (name) {
${EXACT_JS}
  var func = f => new Sk.builtin.func(f), float = x => new Sk.builtin.float_(x), kind = Sk.abstr.typeName;
  var integer = n => new Sk.builtin.int_(Number.isSafeInteger(Number(n)) ? Number(n) : n.toString());
  var show = x => Sk.misceval.objectRepr(float(x));
  function real(value) {
    if (value instanceof Sk.builtin.float_) return value.v;
    if (!(value instanceof Sk.builtin.int_)) throw new Sk.builtin.TypeError("must be real number, not " + kind(value));
    var number = Number(value.v);
    if (!Number.isFinite(number)) throw new Sk.builtin.OverflowError("int too large to convert to float");
    return number;
  }
  function whole(value) {
    if (value instanceof Sk.builtin.int_) return BigInt(value.v);
    throw new Sk.builtin.TypeError("'" + kind(value) + "' object cannot be interpreted as an integer");
  }

  /** Give a function in the module another body, and keep its docstring, or add a new one. */
  function define(math, name, signature, doc, flags, body) {
    if (math[name]) math[name].$meth = body;
    else math[name] = new Sk.builtin.sk_method({ $meth: body, $flags: flags, $textsig: signature, $doc: doc, $name: name }, undefined, "math");
  }

  var ONE = { OneArg: true }, ANY = { MinArgs: 0 };
  var finite = [Number.isFinite, "a finite input"], ratio = [x => x >= -1 && x <= 1, "a number in range from -1 up to 1"];
  // Each function of one number, with the numbers it allows and how Python describes them
  var FUNCTIONS = {
    acos: ratio, asin: ratio, cos: finite, sin: finite, tan: finite, atan: [], asinh: [], cosh: [], sinh: [], tanh: [], expm1: [],
    exp: [], sqrt: [x => x >= 0, "a nonnegative input"], acosh: [x => x >= 1, "argument value not less than 1"],
    atanh: [x => x > -1 && x < 1, "a number between -1 and 1"], log1p: [x => x > -1, "argument value > -1"],
    cbrt: [null, null, "Return the cube root of x."],
  };

  function log(value, work) {
    if (!(value instanceof Sk.builtin.int_)) {
      var x = real(value);
      if (x <= 0) throw new Sk.builtin.ValueError("expected a positive input, got " + show(x));
      return work(x);
    }
    if (value.v <= 0) throw new Sk.builtin.ValueError("expected a positive input");
    if (Number.isFinite(Number(value.v))) return work(Number(value.v));
    var bits = value.v.toString(2).length;   // too large for a float, so split it into x * 2 ** bits
    return work(Number(BigInt(value.v) >> BigInt(bits - 64)) / 2 ** 64) + work(2) * bits;
  }

  function hypot(numbers) {
    if (numbers.some(x => Math.abs(x) === Infinity)) return Infinity;
    if (numbers.some(Number.isNaN)) return NaN;
    var [parts, k] = scale(numbers);
    return nearest(parts.reduce((sum, n) => sum + n * n, 0n), 1n << BigInt(2 * k), true);
  }

  function gcd(a, b) {
    while (b) [a, b] = [b, a % b];
    return a < 0n ? -a : a;
  }

  /** The number of ways to choose k of n things, in order for perm() or in any order for comb(). */
  function choose(n, k, ordered) {
    if (n < 0n) throw new Sk.builtin.ValueError("n must be a non-negative integer");
    if (k < 0n) throw new Sk.builtin.ValueError("k must be a non-negative integer");
    if (k > n) return 0n;
    if (!ordered && k > n - k) k = n - k;
    var result = 1n;
    for (var i = 0n; i < k; i++) result = result * (n - i) / (ordered ? 1n : i + 1n);
    return result;
  }

  function fixMath(math) {
    for (let [name, [allowed, expected, doc]] of Object.entries(FUNCTIONS)) {
      define(math, name, "($module, x, /)", doc, ONE, function (value) {
        var x = real(value), result = Math[name](x);
        if (allowed && !Number.isNaN(x) && !allowed(x)) {
          throw new Sk.builtin.ValueError("expected " + expected + ", got " + show(x));
        }
        if (Number.isFinite(x) && !Number.isFinite(result)) throw new Sk.builtin.OverflowError("math range error");
        return float(result);
      });
    }
    for (let name of ["degrees", "radians", "fabs", "frexp", "isfinite", "isinf", "isnan", "modf"]) {
      let { $meth } = math[name];
      math[name].$meth = value => $meth(float(real(value)));
    }
    for (let name of ["ceil", "floor", "trunc"]) {
      math[name].$meth = function (value) {
        if (value instanceof Sk.builtin.int_) return new Sk.builtin.int_(value.v);   // also for True
        var x = real(value);
        if (Number.isNaN(x)) throw new Sk.builtin.ValueError("cannot convert float NaN to integer");
        if (!Number.isFinite(x)) throw new Sk.builtin.OverflowError("cannot convert float infinity to integer");
        return integer(BigInt(Math[name](x)));
      };
    }
    math.log2.$meth = value => float(log(value, Math.log2));
    math.log10.$meth = value => float(log(value, Math.log10));
    math.log.$meth = function (value, base) {
      var top = log(value, Math.log);
      if (base === undefined) return float(top);
      var bottom = log(base, Math.log);
      if (bottom === 0) throw new Sk.builtin.ZeroDivisionError("division by zero");
      return float(top / bottom);
    };
    var factorial = math.factorial.$meth;
    math.factorial.$meth = function (value) {
      if (whole(value) < 0n) throw new Sk.builtin.ValueError("factorial() not defined for negative values");
      return factorial(value);
    };
    // These take any number of arguments, where Skulpt's take two
    delete math.gcd;
    delete math.hypot;
    define(math, "gcd", "($module, /, *integers)", "Greatest Common Divisor.", ANY, (...values) => integer(values.map(whole).reduce(gcd, 0n)));
    define(math, "lcm", "($module, /, *integers)", "Least Common Multiple.", ANY, function (...values) {
      return integer(values.map(whole).reduce((a, b) => (a && b ? gcd(a * b / gcd(a, b), 0n) : 0n), 1n));
    });
    define(math, "hypot", "($module, /, *coordinates)", "Multidimensional Euclidean distance from the origin to a point.", ANY,
      (...values) => float(hypot(values.map(real))));
    define(math, "dist", "($module, p, q, /)", "Return the Euclidean distance between two points p and q.", { MinArgs: 2, MaxArgs: 2 }, function (p, q) {
      var [a, b] = [p, q].map(point => Sk.misceval.arrayFromIterable(point).map(real));
      if (a.length !== b.length) throw new Sk.builtin.ValueError("both points must have the same number of dimensions");
      return float(hypot(a.map((x, i) => x - b[i])));
    });
    define(math, "isqrt", "($module, n, /)", "Return the integer part of the square root of the input.", ONE, function (value) {
      var n = whole(value);
      if (n < 0n) throw new Sk.builtin.ValueError("isqrt() argument must be nonnegative");
      return integer(isqrt(n));
    });
    define(math, "comb", "($module, n, k, /)", "Number of ways to choose k items from n items without repetition and without order.",
      { MinArgs: 2, MaxArgs: 2 }, (n, k) => integer(choose(whole(n), whole(k), false)));
    define(math, "perm", "($module, n, k=None, /)", "Number of ways to choose k items from n items without repetition and with order.",
      { MinArgs: 1, MaxArgs: 2 }, function (n, k) {
        return integer(choose(whole(n), k === undefined || k === Sk.builtin.none.none$ ? whole(n) : whole(k), true));
      });
    define(math, "prod", "($module, iterable, /, *, start=1)", "Calculate the product of all the elements in the input iterable.",
      { NamedArgs: [null, "start"], Defaults: [new Sk.builtin.int_(1)] },
      function (values, total) {
        // iterFor() can pause, for a generator that calls input()
        const each = value => { total = Sk.abstr.numberBinOp(total, value, "Mult"); };
        return Sk.misceval.chain(Sk.misceval.iterFor(Sk.abstr.iter(values), each), () => total);
      });
  }
  var math = $math(name);
  fixMath(math);
  return math;
};`;

  // The results are exact until the end, as in Python, which uses fractions
  const STATISTICS_JS = `var $builtinmodule = function () {
${EXACT_JS}
  var none = Sk.builtin.none.none$;
  function numbers(data) {
    return Sk.misceval.arrayFromIterable(data).map(function (value) {
      if (value instanceof Sk.builtin.int_ || value instanceof Sk.builtin.float_) return value.v;
      throw new Sk.builtin.TypeError("can't convert type '" + Sk.abstr.typeName(value) + "' to numerator/denominator");
    });
  }
  // top / bottom as an integer if all of the data are, and the result is too, or else as a float
  function result(data, top, bottom, root) {
    if (!root && top % bottom === 0n && Sk.misceval.arrayFromIterable(data).every(x => x instanceof Sk.builtin.int_)) {
      return new Sk.builtin.int_((top / bottom).toString());
    }
    return new Sk.builtin.float_(nearest(top, bottom, root));
  }
  var notFinite = list => list.some(x => typeof x === "number" && !Number.isFinite(x));
  function mean(data) {
    var list = numbers(data);
    if (notFinite(list)) return new Sk.builtin.float_(list.reduce((a, b) => a + Number(b), 0));
    var [parts, k] = scale(list);
    return result(data, parts.reduce((a, b) => a + b, 0n), BigInt(list.length) << BigInt(k));
  }
  // The sum of the squares of the differences from the mean, divided by a count, and maybe its square root
  function spread(data, center, count, root) {
    var list = numbers(data), n = BigInt(list.length);
    if (center !== none) list.push(...numbers(new Sk.builtin.list([center])));
    if (notFinite(list)) return new Sk.builtin.float_(NaN);
    var [parts, k] = scale(list), bottom = BigInt(count.v) << BigInt(2 * k), top;
    if (center !== none) {
      var middle = parts.pop();
      top = parts.reduce((sum, x) => sum + (x - middle) ** 2n, 0n);
    } else {
      var total = parts.reduce((a, b) => a + b, 0n);
      top = n * parts.reduce((sum, x) => sum + x * x, 0n) - total * total;
      bottom *= n;
    }
    return result(data, top, bottom, Sk.misceval.isTrue(root));
  }
  return { mean: new Sk.builtin.func(mean), spread: new Sk.builtin.func(spread) };
};`;

  const STATISTICS_PY = `
import _math
import _statistics


class StatisticsError(ValueError):
    pass


def _list(data, least, message):
    data = list(data)
    if len(data) < least:
        raise StatisticsError(message)
    return data


def mean(data):
    """Return the average of the data."""
    return _statistics.mean(_list(data, 1, "mean requires at least one data point"))


def fmean(data):
    """Return the average of the data, as a float."""
    data = _list(data, 1, "fmean requires at least one data point")
    return _math.fsum(data) / len(data)


def median(data):
    """Return the median (middle value) of the data. If there are two middle values, return their average."""
    data = sorted(_list(data, 1, "no median for empty data"))
    half = len(data) // 2
    if len(data) % 2 == 1:
        return data[half]
    return (data[half - 1] + data[half]) / 2


def median_low(data):
    """Return the median of the data. If there are two middle values, return the smaller one."""
    data = sorted(_list(data, 1, "no median for empty data"))
    return data[(len(data) - 1) // 2]


def median_high(data):
    """Return the median of the data. If there are two middle values, return the larger one."""
    data = sorted(_list(data, 1, "no median for empty data"))
    return data[len(data) // 2]


def _counts(data):
    counts = {}
    for value in data:
        counts[value] = counts.get(value, 0) + 1
    return counts


def mode(data):
    """Return the most common value in the data. If there's a tie, return the one that's first."""
    counts = _counts(_list(data, 1, "no mode for empty data"))
    return max(counts, key=counts.get)


def multimode(data):
    """Return a list of the most common values in the data."""
    counts = _counts(data)
    most = max(counts.values()) if counts else 0
    return [value for value in counts if counts[value] == most]


def variance(data, xbar=None):
    """Return the variance of a sample. xbar is its mean, if you already know it."""
    data = _list(data, 2, "variance requires at least two data points")
    return _statistics.spread(data, xbar, len(data) - 1, False)


def pvariance(data, mu=None):
    """Return the variance of a whole population. mu is its mean, if you already know it."""
    data = _list(data, 1, "pvariance requires at least one data point")
    return _statistics.spread(data, mu, len(data), False)


def stdev(data, xbar=None):
    """Return the standard deviation of a sample. xbar is its mean, if you already know it."""
    data = _list(data, 2, "stdev requires at least two data points")
    return _statistics.spread(data, xbar, len(data) - 1, True)


def pstdev(data, mu=None):
    """Return the standard deviation of a whole population. mu is its mean, if you already know it."""
    data = _list(data, 1, "pstdev requires at least one data point")
    return _statistics.spread(data, mu, len(data), True)
`;

  // Only names for type hints, which nothing checks. NamedTuple, TypedDict, and Protocol do more, so they aren't here
  const TYPING_PY = `
class _Hint:
    # A name that type hints use. Nothing checks them, so List[int] is just List, and int | None is just a hint
    def __init__(self, name, before="typing."):
        self.__name__ = name
        self._before = before

    def __getitem__(self, item):
        return self

    def __or__(self, other):
        return self

    __ror__ = __or__

    def __repr__(self):
        return self._before + self.__name__


Any = _Hint("Any")
Callable = _Hint("Callable")
ClassVar = _Hint("ClassVar")
Collection = _Hint("Collection")
DefaultDict = _Hint("DefaultDict")
Deque = _Hint("Deque")
Dict = _Hint("Dict")
Final = _Hint("Final")
FrozenSet = _Hint("FrozenSet")
Generator = _Hint("Generator")
Hashable = _Hint("Hashable")
Iterable = _Hint("Iterable")
Iterator = _Hint("Iterator")
List = _Hint("List")
Literal = _Hint("Literal")
Mapping = _Hint("Mapping")
MutableMapping = _Hint("MutableMapping")
MutableSequence = _Hint("MutableSequence")
NoReturn = _Hint("NoReturn")
Never = _Hint("Never")
Optional = _Hint("Optional")
Self = _Hint("Self")
Sequence = _Hint("Sequence")
Set = _Hint("Set")
Sized = _Hint("Sized")
TextIO = _Hint("TextIO")
Tuple = _Hint("Tuple")
Type = _Hint("Type")
TypeAlias = _Hint("TypeAlias")
Union = _Hint("Union")


def TypeVar(name, *constraints, bound=None):
    """Make a type variable, for the hints of a function that works with any type."""
    return _Hint(name, "~")


def cast(typ, val):
    """Return the value. The type is only for a type checker."""
    return val
`;

  // Skulpt's time module has no perf_counter()
  const timeWithCounters = code => `var $time = (function () { ${code}
  return $builtinmodule; })();
var $builtinmodule = function (name) {
  var time = $time(name);
  for (var counter of ["monotonic", "perf_counter", "process_time"]) {
    time[counter] = new Sk.builtin.func(() => new Sk.builtin.float_(performance.now() / 1000));
  }
  return time;
};`;

  /** Fix the errors of a namedtuple with the wrong arguments, and print a Counter with the largest counts first. */
  function collectionsFixed(code) {
    const replace = (old, fixed) => {
      if (code.split(old).length !== 2) throw new Error("Skulpt's collections module has changed");
      code = code.replace(old, () => fixed);
    };
    replace('Sk.abstr.copyKeywordsToNamedArgs("__new__",o,a,b,t)', "fieldValues(n,o,a,b,t)");
    replace("const a=0<this.size?Sk.builtin.dict.prototype.$r.call(this).v:\"\"",
      "const a=0<this.size?Sk.builtin.dict.prototype.$r.call(mostCommon(this)).v:\"\"");
    return code + `
function fieldValues(type, fields, args, kwargs, defaults) {
  var values = args.slice(), size = fields.length, least = size - defaults.length;
  var fail = text => { throw new Sk.builtin.TypeError(type + ".__new__() " + text); };
  for (var i = 0; kwargs && i < kwargs.length; i += 2) {
    var at = fields.indexOf(kwargs[i]);
    if (at < 0) fail("got an unexpected keyword argument '" + kwargs[i] + "'");
    if (values[at] !== undefined) fail("got multiple values for argument '" + kwargs[i] + "'");
    values[at] = kwargs[i + 1];
  }
  // These count the class itself, as Python does
  if (args.length > size) {
    fail("takes " + (least < size ? "from " + (least + 1) + " to " : "") + (size + 1) + " positional argument" + (size ? "s" : "")
      + " but " + (args.length + 1) + " were given");
  }
  for (var i = least; i < size; i++) if (values[i] === undefined) values[i] = defaults[i - least];
  var missing = fields.filter((field, i) => values[i] === undefined).map(field => "'" + field + "'"), last = missing.pop();
  if (last) {
    fail("missing " + (missing.length + 1) + " required positional argument" + (missing.length ? "s" : "") + ": "
      + (missing.length ? missing.join(", ") + (missing.length > 1 ? "," : "") + " and " : "") + last);
  }
  return values;
}
function mostCommon(counter) {
  var isLess = (a, b) => Sk.misceval.richCompareBool(a[1], b[1], "Lt");
  try {
    return new Sk.builtin.dict(counter.$items().sort((a, b) => (isLess(a, b) ? 1 : isLess(b, a) ? -1 : 0)).flat());
  } catch (e) {
    if (e instanceof Sk.builtin.TypeError) return counter;   // counts that can't be compared stay in order
    throw e;
  }
}
`;
  }

  // Skulpt's modules that can change the page, load files from other sites, or open windows
  const PAGE_MODULES = /^src\/lib\/(document|image|processing|turtle|unittest\/gui|urllib|webbrowser|webgl|antigravity)\b/;

  /**
   * Keep Python from running JavaScript, since a student may run a program that someone else wrote, and JavaScript could
   * read everything that the browser has saved for PyTrail. Also, a workspace's own .js files can't be imported, because
   * the read functions in python.js and session.js find only .py files. This isn't a sandbox, only the ways we know of.
   */
  function blockJavaScript(lib) {
    for (const name of ["jseval", "jsmillis"]) delete Sk.builtins[name];
    for (const path of Object.keys(lib)) if (PAGE_MODULES.test(path)) delete lib[path];
    // re.search() and re.match() ran the pattern as JavaScript, after putting it between slashes and escaping any inside
    lib["src/lib/re.js"] = lib["src/lib/re.js"].replace("re=eval(res)", 're=new RegExp(res.slice(1,-1).replace(/\\\\\\//g,"/"))');
  }

  /** Add the modules to Skulpt's library. Each one is compiled only when a program imports it. */
  function addModules() {
    const lib = Sk.builtinFiles.files;
    blockJavaScript(lib);
    lib["src/lib/_jsonjs.js"] = JSON_JS;
    lib["src/lib/json/__init__.py"] = JSON_PY;   // replaces Skulpt's "not yet implemented" stub
    lib["src/lib/_io.js"] = IO_JS;
    lib["src/lib/_check.py"] = CHECK_PY;
    lib["src/lib/_open.py"] = OPEN_PY;
    lib["src/lib/pytest.py"] = PYTEST_PY;
    lib["src/lib/_tests.py"] = TESTS_PY;
    lib["src/lib/csv.py"] = CSV_PY;         // replaces Skulpt's stub
    lib["src/lib/_random.js"] = lib["src/lib/random.js"].split("var $builtinmodule")[0] + RANDOM_JS;
    lib["src/lib/random.py"] = RANDOM_PY;
    delete lib["src/lib/random.js"];
    lib["src/lib/math.js"] = mathFixed(lib["src/lib/math.js"]);
    lib["src/lib/_math.js"] = lib["src/lib/math.js"];   // for random and statistics, in case a student has a math.py
    lib["src/lib/time.js"] = timeWithCounters(lib["src/lib/time.js"]);
    lib["src/lib/_statistics.js"] = STATISTICS_JS;
    lib["src/lib/statistics.py"] = STATISTICS_PY;
    lib["src/lib/typing.py"] = TYPING_PY;
    lib["src/lib/abc.py"] = "from typing import *\n";   // replaces a stub; Skulpt looks here for collections.abc
    lib["src/lib/collections.js"] = collectionsFixed(lib["src/lib/collections.js"]);
    lib["src/builtin/sys.js"] = sysWithExit(lib["src/builtin/sys.js"]);
  }

  root.addModules = addModules;
  if (typeof module !== "undefined" && module.exports) module.exports = addModules;
})(typeof window !== "undefined" ? window : globalThis);
