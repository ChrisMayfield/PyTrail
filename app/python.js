/* Runs and checks Python code with Skulpt, in the browser or in Node (for the tests). */
(function (root) {
  "use strict";

  const SKULPT = "https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt.min.js";
  const SKULPT_LIB = "https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt-stdlib.js";
  const TIME_LIMIT = 3000;   // milliseconds
  const MAX_LINES = 500;     // lines of output before a program is stopped
  const MAIN = "<stdin>.py"; // the file name Skulpt gives the program it runs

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

  let ready = null;

  /**
   * Fix two bugs in the JavaScript that Skulpt compiles a program to.
   *
   * Skulpt pauses a program every yieldLimit ms so the page can respond. When a paused function continues and
   * then takes longer than that to return, the code that called it pauses again before using the result, and
   * loses it. So the compiled code restarts the clock once the function comes back.
   *
   * An error that passes through a with or try statement is thrown again at the end of it, which adds the same
   * call to the traceback again. So the compiled code marks an error that it throws again, and doesn't add it.
   */
  function fixCompiled() {
    const compile = Sk.compile;
    Sk.compile = function (...args) {
      const compiled = compile.apply(this, args);
      compiled.code = compiled.code
        .replaceAll("$ret=susp.child.resume();", "$ret=susp.child.resume();Sk.lastYield=Date.now();")
        .replace(/throw (\$err|\$finally_reraise\d+);/g, "{$1.$again=true;throw $1;}")
        .replaceAll("err.traceback.push(", "if(err.$again)err.$again=false;else err.traceback.push(");
      return compiled;
    };
  }

  /**
   * Give the variables of list, set, and dict comprehensions their own scope, as in Python. Skulpt runs a
   * comprehension in the scope around it, so [i for i in nums] would change a variable named i. So after
   * Skulpt parses a program, each of those variables is renamed (Ex: to i_$1$, which no program could use).
   */
  function scopeComprehensions() {
    let count = 0;
    const nodesIn = value => (Array.isArray(value) ? value.flatMap(nodesIn) : value && value._astname !== undefined ? [value] : []);
    const children = node => Object.keys(node).flatMap(key => nodesIn(node[key]));
    const targetNames = node => (node._astname === "Name" ? [node.id.v]
      : ["Attribute", "Subscript"].includes(node._astname) ? [] : children(node).flatMap(targetNames));
    const without = (names, hidden) => new Map([...names].filter(([name]) => !hidden.includes(name)));

    // names maps each variable of the comprehensions around a node to its new name
    function rename(node, names) {
      if (node._astname === "Name") {
        if (names.has(node.id.v)) node.id = new Sk.builtin.str(names.get(node.id.v));
      } else if (["ListComp", "SetComp", "DictComp", "GeneratorExp"].includes(node._astname)) {
        const own = node.generators.flatMap(g => targetNames(g.target));
        const inner = without(names, own);
        // Skulpt already gives generator expressions their own scope
        if (node._astname !== "GeneratorExp") own.forEach(name => inner.set(name, `${name}_$${++count}$`));
        node.generators.forEach((g, i) => {
          rename(g.iter, i ? inner : names);   // the first sequence is outside of the new scope
          rename(g.target, inner);
          nodesIn(g.ifs).forEach(test => rename(test, inner));
        });
        nodesIn([node.elt, node.key, node.value]).forEach(part => rename(part, inner));
      } else if (node._astname === "Lambda") {
        const { args } = node;
        const own = nodesIn([args.args, args.kwonlyargs, args.vararg, args.kwarg]).map(arg => arg.arg.v);
        nodesIn([args.defaults, args.kw_defaults]).forEach(value => rename(value, names));
        rename(node.body, without(names, own));
      } else {
        children(node).forEach(child => rename(child, names));
      }
    }

    const parse = Sk.astFromParse;
    Sk.astFromParse = function (...args) {
      const tree = parse.apply(this, args);
      rename(tree, new Map());
      return tree;
    };
  }

  /** Allow list[int], dict[str, int], and so on when annotating a variable; they mean the same as list and dict. */
  function allowSubscripts() {
    for (const type of ["list", "dict", "set", "tuple"]) {
      Sk.builtin[type].mp$subscript = function () { return this; };
    }
  }

  /** Load Skulpt (in the browser) and add the app's modules to its library. */
  function load() {
    if (ready) return ready;
    const script = src => new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = src;
      tag.onload = resolve;
      tag.onerror = () => reject(new Error("Couldn't load " + src));
      document.head.appendChild(tag);
    });
    const loading = typeof Sk !== "undefined" ? Promise.resolve() : script(SKULPT).then(() => script(SKULPT_LIB));
    ready = loading.then(() => {
      const lib = Sk.builtinFiles.files;
      lib["src/lib/_jsonjs.js"] = JSON_JS;
      lib["src/lib/json/__init__.py"] = JSON_PY;   // replaces Skulpt's "not yet implemented" stub
      lib["src/lib/_io.js"] = IO_JS;
      lib["src/lib/_check.py"] = CHECK_PY;
      lib["src/lib/_open.py"] = OPEN_PY;
      lib["src/lib/pytest.py"] = PYTEST_PY;
      lib["src/lib/_tests.py"] = TESTS_PY;
      lib["src/lib/csv.py"] = CSV_PY;         // just csv.reader, replacing Skulpt's stub
      lib["src/builtin/sys.js"] = sysWithExit(lib["src/builtin/sys.js"]);
      Sk.pytrail = { files: {}, output: "" };
      fixCompiled();
      scopeComprehensions();
      allowSubscripts();
    });
    return ready;
  }

  /** Configure Skulpt for one run. */
  function configure(inputs, files) {
    const queue = inputs.slice();
    let lines = 0;
    Sk.pytrail = { files: Object.assign({}, files), output: "", tooMuch: false, outputMessage };
    Sk.configure({
      output: text => {
        Sk.pytrail.output += text;
        lines += (text.match(/\n/g) || []).length;
        if (lines > MAX_LINES) {
          Sk.pytrail.tooMuch = true;
          throw new Error("too much output");
        }
      },
      read: name => {
        if (Sk.pytrail.files[name] !== undefined) return Sk.pytrail.files[name];
        if (Sk.builtinFiles.files[name] === undefined) throw new Error("File not found: " + name);
        return Sk.builtinFiles.files[name];
      },
      inputfun: prompt => {
        if (!queue.length) throw new Sk.builtin.EOFError("the program asked for more input than this level gives it");
        return queue.shift();
      },
      inputfunTakesPrompt: false,
      __future__: Sk.python3,
      execLimit: TIME_LIMIT,
      yieldLimit: 100,
    });
  }

  /** What Python prints for an error from exit() (Ex: "bye\n" for exit("bye")), or null for any other error. */
  function exitText(e) {
    if (e.tp$name !== "SystemExit") return null;
    const why = e.args && e.args.v[0];
    return why instanceof Sk.builtin.str && why.v ? why.v + "\n" : "";
  }

  /**
   * Run a program. Returns {output, error, exited}, where error is null or {name, message, line} with line
   * counted in the program that ran, and exited is true if the program called exit().
   */
  async function run(code, inputs = [], files = {}) {
    await load();
    configure(inputs, files);
    // Skulpt 1.2 has no FileNotFoundError, so the app's file module supplies it
    const program = "import _open\nopen = _open.open\nFileNotFoundError = _open.FileNotFoundError\n" + code;
    const shift = 3;   // lines added in front
    try {
      await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody("<stdin>", false, program, true));
      return { output: Sk.pytrail.output, error: null };
    } catch (e) {
      const output = Sk.pytrail.output;
      if (Sk.pytrail.tooMuch) {
        return { output, error: { name: "TooMuchOutput", message: `printed more than ${MAX_LINES} lines`, line: null } };
      }
      const text = exitText(e);
      if (text !== null) return { output: output + text, error: null, exited: true };
      const name = e.tp$name || "Error";
      let message = "";
      try { message = e.args ? Sk.ffi.remapToJs(e.args).join(", ") : String(e); } catch (x) { message = String(e); }
      const frame = (e.traceback || []).find(f => f.filename === MAIN);
      const line = frame && frame.lineno > shift ? frame.lineno - shift : null;
      return { output, error: { name, message, line } };
    }
  }

  const lineCount = text => (text ? text.split("\n").length : 0);

  /**
   * Build the program for one check: the template's setup, the student's code, then the asserts.
   * In a template, a line holding only "..." marks where the student's code goes (indented to
   * match, so it can sit inside a try block), and "# input: text" lines replace the level's input.
   */
  function compose(level, code, template) {
    const parts = template.split("\n");
    const at = parts.findIndex(line => line.trim() === "...");
    let before, after;
    if (at >= 0) {
      const indent = parts[at].match(/^\s*/)[0];
      code = code.split("\n").map(line => (line ? indent + line : line)).join("\n");
      before = parts.slice(0, at).join("\n");
      after = parts.slice(at + 1).join("\n");
    } else {
      before = level.given || "";
      after = template;
    }
    const inputs = parts.map(line => line.match(/^\s*#\s*input:\s?(.*)$/)).filter(Boolean).map(m => m[1]);
    const head = "from _check import expect, expect_output, printed\n" + (before ? before + "\n" : "");
    return {
      program: head + code + "\n" + after,
      start: lineCount(head),
      inputs: inputs.length ? inputs : level.input || [],
    };
  }

  // Words that need whole-word matching; anything else is matched as text
  const WORD = /^\w+$/;

  /** Remove comments and the insides of strings, so "if" in a comment doesn't count. */
  function stripCode(code) {
    return code.replace(/("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|#[^\n]*/g,
      (m, str) => (str ? '""' : ""));
  }

  function uses(code, pattern) {
    return pattern.split("|").some(p => {
      if (WORD.test(p)) return new RegExp("\\b" + p + "\\b").test(stripCode(code));
      return code.replace(/#[^\n]*/g, "").includes(p);
    });
  }

  /**
   * The line (counting from 1) of an if statement that only returns True or False, followed by a return
   * of the other one (in an else, or right after the if), or of `return True if ... else False`; 0 if
   * there is none. Returning the condition itself says the same thing directly. An if inside a loop is
   * left to the level's checks, since there the usual mistake is returning before the loop is done.
   */
  function boolIf(code) {
    const lines = stripCode(code).split("\n").map((text, i) => ({ indent: text.search(/\S/), text: text.trim(), line: i + 1 }))
      .filter(l => l.text);
    const ret = /^return\s+(True|False)$/;
    const opposite = (a, b) => a && b && a !== b;
    // A block's single statement, either on the same line as its header or as the only line indented under it
    const only = (i, inline) => {
      if (inline) return { value: (inline.match(ret) || [])[1], next: i + 1 };
      const body = lines[i + 1];
      if (!body || body.indent <= lines[i].indent) return null;
      const after = lines[i + 2];
      if (after && after.indent > lines[i].indent) return null;   // more than one statement
      return { value: (body.text.match(ret) || [])[1], next: i + 2 };
    };
    // Whether a line is inside a for or while loop (within its function)
    const inLoop = i => {
      let indent = lines[i].indent;
      for (let j = i - 1; j >= 0 && indent > 0; j--) {
        if (lines[j].indent >= indent) continue;
        indent = lines[j].indent;
        if (/^(for|while)\b/.test(lines[j].text)) return true;
        if (/^def\b/.test(lines[j].text)) return false;
      }
      return false;
    };
    for (let i = 0; i < lines.length; i++) {
      if (/^return\s+(True|False)\s+if\b.*\belse\s+(True|False)$/.test(lines[i].text)) return lines[i].line;
      const head = lines[i].text.match(/^if\b.*?:\s*(.*)$/);
      if (!head || inLoop(i)) continue;
      const then = only(i, head[1]);
      if (!then || !then.value) continue;
      const next = lines[then.next];
      if (!next || next.indent !== lines[i].indent) continue;
      const otherwise = next.text.match(/^else\s*:\s*(.*)$/);
      const value = otherwise ? (only(then.next, otherwise[1]) || {}).value : (next.text.match(ret) || [])[1];
      if (opposite(then.value, value)) return lines[i].line;
    }
    return 0;
  }

  // Hints for common errors, shared by the levels and the IDE
  const SYNTAX_HINT = "Look for a missing colon, parenthesis, or quote, a misspelled keyword, or indentation that doesn't line up.";
  const nameHint = name => `Is \`${name}\` spelled the same everywhere, and assigned before this line?`;

  /**
   * Explain an error the way Python names it, followed by a hint in plain language.
   * Skulpt's own wording is kept only where it matches CPython's; its syntax error
   * messages ("bad input") don't, so those get a hint instead.
   */
  function explain(error, start, length) {
    let line = error.line;
    if (line !== null) line = line - start + 1;
    const inCode = line !== null && line >= 1 && line <= length;
    const head = `${error.name}${inCode ? ` on line ${line}` : ""}`;
    const at = inCode ? line : null;
    switch (error.name) {
      case "SyntaxError":
      case "IndentationError":
        return { line: at, text: `${head}: Python couldn't understand ${inCode ? "this line" : "your code"}. ${SYNTAX_HINT}` };
      case "NameError": {
        const m = error.message.match(/name '(\w+)' is not defined/);
        const n = m ? m[1] : "a name";
        return { line: at, text: `${head}: name '${n}' is not defined. ` + (inCode
          ? nameHint(n)
          : `Your code didn't create \`${n}\`; the name must be spelled exactly as in the task.`) };
      }
      case "TimeLimitError":
        return { line: null, text: `Your code ran for more than ${TIME_LIMIT / 1000} seconds, so it was stopped. Is there a loop that never ends?` };
      case "TooMuchOutput":
        return { line: null, text: `Your code printed more than ${MAX_LINES} lines, so it was stopped. Is there a loop that never ends?` };
      case "AssertionError":
        return { line: at, text: `${head}: this assert statement failed${error.message ? `: ${error.message}` : ""}.` };
      case "EOFError":
        return { line: at, text: `${head}: your code called input() more times than this level has input for.` };
      default:
        return { line: at, text: `${head}: ${error.message}` };
    }
  }

  function sameOutput(actual, expected) {
    const clean = s => s.replace(/\r/g, "").split("\n").map(l => l.trimEnd()).join("\n").replace(/\n+$/, "");
    return clean(actual) === clean(expected);
  }

  /** Why printed output doesn't match the expected output (the first wrong line), or "" if it does. */
  function outputMessage(actual, expected, label = "the output") {
    const lines = s => {
      const all = s.replace(/\r/g, "").replace(/\n+$/, "").split("\n").map(l => l.trimEnd());
      return all.length === 1 && !all[0] ? [] : all;   // no output at all, rather than one empty line
    };
    const got = lines(actual), want = lines(expected);
    const line = text => (text ? "\x02" + text + "\x03" : "an empty line");
    if (got.join("\n") === want.join("\n")) return "";
    if (!want.length) return `Nothing should be printed, but line 1 of ${label} is ${line(got[0])}.`;
    for (let i = 0; i < Math.min(got.length, want.length); i++) {
      if (got[i] !== want[i]) return `Line ${i + 1} of ${label} should be ${line(want[i])}, but it is ${line(got[i])}.`;
    }
    if (!got.length) return `Nothing was printed, but the first line of ${label} should be ${line(want[0])}.`;
    if (got.length < want.length) return `Line ${got.length + 1} of ${label} is missing. It should be ${line(want[got.length])}.`;
    return `${label[0].toUpperCase() + label.slice(1)} should end after line ${want.length}, but line ${want.length + 1} is ${line(got[want.length])}.`;
  }

  /**
   * Check a Write or Fill level. Returns {ok, output, message, line, error}:
   * output is what the student's code printed with the level's own setup.
   */
  async function check(level, code) {
    for (const p of level.require || []) {
      if (!uses(code, p)) return { ok: false, message: `This level asks you to use \`${p.split("|")[0]}\`.`, error: "Requirement" };
    }
    for (const p of level.forbid || []) {
      if (uses(code, p)) return { ok: false, message: `Solve this one without \`${p}\`.`, error: "Requirement" };
    }
    const boolLine = boolIf(code);
    if (boolLine) {
      return { ok: false, line: boolLine, error: "Requirement",
        message: `Line ${boolLine} uses an if statement to return \`True\` or \`False\`. A condition is already ` +
          "`True` or `False`. Return the condition itself (Ex: `return n > 0`)." };
    }
    const given = level.given ? level.given + "\n" : "";
    const length = lineCount(code);
    const first = await run(given + code, level.input || [], level.files || {});
    if (first.error) {
      const why = explain(first.error, lineCount(given) || 1, length);   // given ends with a newline
      return { ok: false, output: first.output, message: why.text, line: why.line, error: first.error.name };
    }
    if (level.output !== undefined && !sameOutput(first.output, level.output)) {
      return { ok: false, output: first.output, message: outputMessage(first.output, level.output), error: "Output" };
    }
    for (const template of level.checks || []) {
      const { program, start, inputs } = compose(level, code, template);
      const result = await run(program, inputs, level.files || {});
      if (result.error) {
        if (result.error.name === "AssertionError") {
          return { ok: false, output: first.output, message: result.error.message || "One of the checks failed.", error: "Check" };
        }
        const why = explain(result.error, start, length);
        return { ok: false, output: first.output, message: why.text, line: why.line, error: result.error.name };
      }
      if (result.exited) {   // which skipped the asserts
        return { ok: false, output: first.output, message: "Your code called `exit()`, so it couldn't be checked. Solve this one without it.", error: "Check" };
      }
    }
    return { ok: true, output: first.output };
  }

  const Py = { load, run, check, sameOutput, outputMessage, boolIf, SYNTAX_HINT, nameHint, exitText };
  root.Py = Py;
  if (typeof module !== "undefined" && module.exports) module.exports = Py;
})(typeof window !== "undefined" ? window : globalThis);
