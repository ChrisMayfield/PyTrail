/* Gives errors the names, wording, and lines that they have in Python. Skulpt's are from Python 2 or its own, and its
 * syntax errors say only "bad input". python.js calls fixErrors() once, after fixSkulpt(). */
(function (root) {
  "use strict";

  /* ---------- the types of errors ---------- */

  /** Give a built-in exception another base, so that except catches it as Python does. */
  function setBase(type, base) {
    const { prototype } = type;
    Object.setPrototypeOf(prototype, base.prototype);
    prototype.tp$base = base;
    prototype.tp$bases = [base];
    prototype.tp$mro = [type, ...base.prototype.tp$mro];
  }

  /** Add the exceptions that Skulpt lacks, and correct what the others are a kind of. */
  function fixTypes() {
    const add = (name, base) => {
      const type = Sk.abstr.buildNativeClass(name, { constructor: function (...args) { base.apply(this, args); }, base });
      Sk.builtin[name] = Sk.builtins[name] = type;
    };
    const { builtin } = Sk;
    add("ArithmeticError", builtin.Exception);
    add("ModuleNotFoundError", builtin.ImportError);
    setBase(builtin.ZeroDivisionError, builtin.ArithmeticError);
    setBase(builtin.OverflowError, builtin.ArithmeticError);
    setBase(builtin.IndexError, builtin.LookupError);
    setBase(builtin.UnboundLocalError, builtin.NameError);
    setBase(builtin.IndentationError, builtin.SyntaxError);
    add("TabError", builtin.IndentationError);
    for (const name of ["LookupError", "UnboundLocalError", "IndentationError", "OverflowError"]) Sk.builtins[name] = builtin[name];
    builtin.IOError.prototype.tp$name = "OSError";   // IOError is another name for it
    Sk.builtins.OSError = builtin.IOError;
  }

  /* ---------- the wording of errors ---------- */

  const count = (n, noun) => `${n} ${noun}${Number(n) === 1 ? "" : "s"}`;
  const assign = (what, there = "=") => `cannot assign to ${what} here. Maybe you meant '==' instead of '${there}'?`;

  // Skulpt's messages, and Python's. A function gets the groups
  const MESSAGES = [
    [/^(\w+) is not yet implemented$/, "PyTrail can't run $1()"],
    [/^Not implemented: nonlocal$/, "PyTrail can't run 'nonlocal'. Use a parameter and a return value instead."],
    [/^unsupported operand type\(s\) for \|: 'type' and '(?:type|NoneType)'$/, "PyTrail can't combine types with '|', except in a type hint"],
    [/^<native JS>\(\) takes no keyword arguments$/, "PyTrail can't call this function with keyword arguments"],
    [/^cannot concatenate 'str' and '(.+)' objects$/, `can only concatenate str (not "$1") to str`],
    [/^integer division or modulo by zero$/, "division by zero"],
    [/^(?:Maximum call stack size exceeded|too much recursion)$/, "maximum recursion depth exceeded"],   // the browser's
    [/^0(?:\.0)? cannot be raised to a negative power$/, "zero to a negative power"],
    [/^string indices must be integers, not (\w+)$/, "string indices must be integers, not '$1'"],
    [/^('.+') does not support indexing$/, "$1 object is not subscriptable"],
    [/^('.+') does not support item assignment$/, "$1 object does not support item assignment"],
    [/^('.+' object) does not support item deletion$/, "$1 doesn't support item deletion"],
    [/^('.+') object is not a sequence$/, "$1 object is not reversible"],
    [/^local variable '(.+)' referenced before assignment$/,
      "cannot access local variable '$1' where it is not associated with a value"],
    [/^(int\(\) argument must be a string, a bytes-like object or a) (number, not .+)$/, "$1 real $2"],
    [/^.+ is not in list$/, "list.index(x): x not in list"],
    [/^(sequence item \d+: expected str), (.+ found)$/, "$1 instance, $2"],
    [/^('in <string>' requires string as left operand) (not .+)$/, "$1, $2"],
    [/^a str instance is required not '(.+)'$/, "must be str, not $1"],
    [/^('.+') object can't be interpreted as an index$/, "$1 object cannot be interpreted as an integer"],
    [/^isinstance\(\) arg 2 must be a class, type, or tuple of classes and types$/,
      "isinstance() arg 2 must be a type, a tuple of types, or a union"],
    [/^(int\(\) base must be >= 2 and <= 36)$/, "$1, or 0"],
    [/^(ord\(\) expected) a (string of length 1)/, "$1 $2"],
    [/^No module named ([^' ]+)$/, "No module named '$1'"],
    [/^(tee|dict\.\w+|[\w.]+(?=\(\)))(?:\(\))? is not yet implemented in Skulpt$/, "PyTrail can't run $1()"],
    [/^([^ ]+) is not yet implemented in Skulpt$/, "No module named '$1'"],
    [/^(\w+)\(\) takes exactly (\d+) arguments? \((\d+) given\)$/, (name, n, got) => `${name} expected ${count(n, "argument")}, got ${got}`],
    [/^(\w+)\(\) takes (at least|at most) (\d+) arguments? \((\d+) given\)$/,
      (name, most, n, got) => `${name} expected ${most} ${count(n, "argument")}, got ${got}`],
    [/^can't (assign to|delete) (literal|function call|operator|conditional expression|lambda|list comprehension|generator expression)$/,
      (verb, what) => {
        const name = what === "operator" ? "expression" : what;
        return verb === "delete" ? `cannot delete ${name}` : assign(name);
      }],
    [/^can't assign to comparison$/, "cannot assign to comparison"],
    [/^can't assign to True, False or None$/, "cannot assign to True, False, or None"],
    [/^(?:bad input|too much input|bad token .+)$/, "invalid syntax"],
    [/^non-default argument follows default argument$/, "parameter without a default follows parameter with a default"],
    [/^non-keyword arg after keyword arg$/, "positional argument follows keyword argument"],
    [/^keyword can't be an expression$/, `expression cannot contain assignment, perhaps you meant "=="?`],
    [/^'continue' outside loop$/, "'continue' not properly in loop"],
  ];

  function reword(message) {
    for (const [pattern, wording] of MESSAGES) {
      const match = message.match(pattern);
      if (match) return typeof wording === "function" ? wording(...match.slice(1)) : message.replace(pattern, wording);
    }
    return message;
  }

  /**
   * Correct the wording of an error when Skulpt creates it. The constructor sets args to its message first; for an
   * error that Python code creates, args is empty at first, so its message is never changed. Skulpt itself creates the
   * errors for assert and sys.exit(), but their messages are the program's too.
   */
  function rewordErrors() {
    const { AssertionError, KeyError, SystemExit } = Sk.builtin;
    const asWritten = error => [AssertionError, KeyError, SystemExit].some(type => error instanceof type);
    const { prototype } = Sk.builtin.BaseException;
    const descriptor = prototype.args;   // what a program uses for error.args
    Object.defineProperty(prototype, "args", {
      get() { return this.$args === undefined ? descriptor : this.$args; },
      set(args) {
        if (this.$args === undefined && args.v[0] instanceof Sk.builtin.str && !asWritten(this)) {
          args = new Sk.builtin.tuple([new Sk.builtin.str(reword(args.v[0].v))]);
          if (this instanceof Sk.builtin.ImportError && /^No module named /.test(args.v[0].v)) {
            Object.setPrototypeOf(this, Sk.builtin.ModuleNotFoundError.prototype);
          }
        }
        this.$args = args;
      },
    });
    const { tp$str } = prototype;
    Sk.builtin.KeyError.prototype.tp$str = function () {
      return this.args.v.length === 1 ? new Sk.builtin.str(Sk.misceval.objectRepr(this.args.v[0])) : tp$str.call(this);
    };
  }

  const typeName = value => Sk.abstr.typeName(value);
  const typeError = message => new Sk.builtin.TypeError(message);

  /**
   * Call work, and if it raises a type of error, raise the error that change(message) returns, if any, instead. An error
   * with a traceback is left alone, since it came from Python code that work called (Ex: the key function of max()).
   */
  function changing(type, work, change) {
    try {
      return work();
    } catch (e) {
      const better = e instanceof type && !e.traceback.length && e.args.v[0] instanceof Sk.builtin.str && change(e.args.v[0].v);
      if (!better) throw e;
      throw better === true ? e : better;
    }
  }

  /** Correct the messages that need to say more than Skulpt's do. */
  function describeValues() {
    const { dict, func, list, sk_method, str, tuple, TypeError, ValueError, IndexError } = Sk.builtin;
    const { abstr, builtins } = Sk;
    const wrap = (holder, name, type, change) => {
      const old = holder[name];
      const wrapped = function (...args) {
        return changing(type, () => old.apply(this, args), message => change.call(this, message, ...args));
      };
      // Skulpt keeps some of its functions in several places
      for (const key of Reflect.ownKeys(holder)) if (key !== "args" && holder[key] === old) holder[key] = wrapped;
    };

    for (const name of ["max", "min"]) {
      wrap(builtins[name], "$meth", ValueError, message =>
        message === "min() arg is an empty sequence" && new ValueError(`${name}() iterable argument is empty`));
    }
    wrap(builtins.round, "$meth", TypeError, (message, value) =>
      message === "a float is required" && typeError(`type ${typeName(value)} doesn't define __round__ method`));
    wrap(builtins.chr, "$meth", TypeError, (message, value) => typeError(`'${typeName(value)}' object cannot be interpreted as an integer`));
    wrap(Sk.builtin.float_.prototype, "tp$new", TypeError, (message, [value]) =>
      /must be a string or a number$/.test(message) && typeError(`float() argument must be a string or a real number, not '${typeName(value)}'`));
    wrap(list.prototype, "sq$concat", TypeError, (message, other) => typeError(`can only concatenate list (not "${typeName(other)}") to list`));
    wrap(tuple.prototype, "sq$concat", TypeError, (message, other) => typeError(`can only concatenate tuple (not "${typeName(other)}") to tuple`));
    const pop = list.prototype.pop.d$def;
    list.prototype.pop = new Sk.builtin.method_descriptor(list, {
      ...pop,
      $meth(index) {
        if (!this.v.length) throw new IndexError("pop from empty list");
        return pop.$meth.call(this, index);
      },
    });
    wrap(abstr, "sequenceContains", TypeError, (message, items) =>
      !(items instanceof dict) && !items.sq$contains && !items.tp$iter && typeError(`argument of type '${typeName(items)}' is not a container or iterable`));
    wrap(abstr, "sequenceUnpack", ValueError, (message, items, before, needed, star) => {
      const got = items instanceof list || items instanceof tuple ? items.v.length : items instanceof dict ? items.sq$length() : null;
      if (message.startsWith("not enough") && !star) return new ValueError(message.replace("at least ", ""));
      return message.startsWith("too many") && got !== null && new ValueError(message.replace(/\)$/, `, got ${got})`));
    });
    const { lookupSpecial } = abstr;
    abstr.lookupSpecial = function (value, name) {
      const found = lookupSpecial(value, name);
      if (found === undefined && (name === str.$exit || name === str.$enter)) {
        throw typeError(`'${typeName(value)}' object does not support the context manager protocol (missed ${name.v} method)`);
      }
      return found;
    };

    // from math import foo
    const { compile } = Sk;
    Sk.compile = function (...args) {
      const compiled = compile.apply(this, args);
      compiled.code = compiled.code.replace(/Sk\.abstr\.gattr\((?=\$module\d+, ?new Sk\.builtin\.str\('[^']+'\), ?undefined\))/g, "Sk.importName(");
      return compiled;
    };
    Sk.importName = (module, name) => {
      const value = module.tp$getattr(name);
      if (value === undefined) throw new Sk.builtin.ImportError(`cannot import name '${name.v}' from '${module.$d.__name__.v}'`);
      return value;
    };

    // Python names the type of a method (Ex: list.append) and the module of a function (Ex: math.sqrt)
    for (const name of ["$callNoArgs", "$callOneArg"]) {
      const { prototype } = sk_method, old = prototype[name];
      prototype[name] = function (args, kwargs) {
        if (args.length === (name === "$callOneArg" ? 1 : 0) && !(kwargs && kwargs.length)) return old.call(this, args, kwargs);
        const module = this.$module && this.$module.v !== "builtins" ? this.$module.v : "";
        const before = this.$self && !(this.$self instanceof Sk.builtin.module) ? typeName(this.$self) : module;
        return changing(TypeError, () => old.call(this, args, kwargs), message => before && typeError(`${before}.${message}`));
      };
    }

    // f"{value:format}", format(), and str.format()
    wrap(abstr, "objectFormat", ValueError, (message, value, spec) => message === "Invalid format specifier" && new ValueError(
      /_[bdoxXeEfFgG%]?$/.test(spec.v) ? "PyTrail can't use '_' in a format. Use ',' instead."
        : `Invalid format specifier '${spec.v}' for object of type '${typeName(value)}'`));

    // How a function was called. Skulpt's own message has the parameters that are missing, but not in quotes
    const { $resolveArgs } = func.prototype;
    func.prototype.$resolveArgs = function (args, kwargs) {
      const given = args.length;   // Skulpt may add to args
      return changing(TypeError, () => $resolveArgs.call(this, args, kwargs), message => {
        const name = (this.$qualname && String(this.$qualname.v ?? this.$qualname)) || this.$name;
        const most = this.co_argcount, least = most - (this.$defaults || []).length;
        if (/^.*\(\) takes \d+ positional/.test(message)) {
          const takes = least < most ? `from ${least} to ${most} positional arguments` : count(most, "positional argument");
          return typeError(`${name}() takes ${takes} but ${given} ${given === 1 ? "was" : "were"} given`);
        }
        const missing = message.match(/ missing \d+ required (keyword )?arguments?: (.*)$/);
        if (missing) {
          const names = missing[2].split(", ").map(param => `'${param.replace(/_\$rw\$$/, "")}'`), last = names.pop();
          const all = !names.length ? last : names.length === 1 ? `${names[0]} and ${last}` : `${names.join(", ")}, and ${last}`;
          return typeError(`${name}() missing ${names.length + 1} required ${missing[1] ? "keyword-only" : "positional"} argument${names.length ? "s" : ""}: ${all}`);
        }
        const rest = message.match(/^[^(]*(\(\) (?:got|takes) .*)$/);
        return rest && typeError(name + rest[1]);
      });
    };
  }

  /* ---------- syntax errors ---------- */

  const CLOSERS = { "(": ")", "[": "]", "{": "}" };
  const BLOCKS = {
    def: "function definition", class: "class definition",
    ...Object.fromEntries(["if", "elif", "else", "for", "while", "with", "try", "except", "finally"].map(word => [word, `'${word}' statement`])),
  };
  const KEYWORDS = new Set(["False", "None", "True", "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del",
    "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass",
    "raise", "return", "try", "while", "with", "yield"]);
  const STRING = /(?:[rR]?[bBfF]|[bBfF][rR]|[rRuU])?("""|'''|"|')/y;
  const NUMBER = /0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][-+]?\d+)?[jJ]?/y;
  const NAME = /[\p{XID_Start}_]\p{XID_Continue}*/uy;
  const OPERATOR = /\*\*=?|\/\/=?|>>=?|<<=?|->|:=|[-+*/%@&|^=<>!]=|[^]/uy;

  /**
   * Where the f-string at an index ends, or -1. Since Python 3.12, the code in its braces can use the same quotes as
   * the f-string (Ex: f"{d["a"]}"), but Skulpt ends the f-string at the first one.
   */
  function fStringEnd(source, at) {
    const matchAt = (pattern, i) => {
      pattern.lastIndex = i;
      return pattern.exec(source);
    };
    const [prefix, quote] = matchAt(STRING, at), f = /f/i.test(prefix);

    // After the } of the braces that start before i. A format can have braces of its own (Ex: f"{x:{width}}")
    function afterBraces(i, format = false) {
      for (let level = 0; i < source.length && source[i] !== "\n";) {
        const string = !format && matchAt(STRING, i), name = !format && matchAt(NAME, i);
        if (string) i = fStringEnd(source, i);
        else if (name) i += name[0].length;
        else if (source[i] === "}" && !level) return i + 1;
        else if (format && source[i] === "{") i = afterBraces(i + 1);
        else {
          if (source[i] === ":" && !level) format = true;
          else if ("([{".includes(source[i])) level++;
          else if (")]}".includes(source[i])) level--;
          i++;
        }
        if (i < 0 || level < 0) return -1;
      }
      return -1;
    }

    for (let i = at + prefix.length; i < source.length;) {
      if (source.startsWith(quote, i)) return i + quote.length;
      if (source[i] === "\n" && quote.length === 1) return -1;
      if (source[i] === "\\" || (f && source.startsWith("{{", i))) i += 2;
      else if (f && source[i] === "{") {
        i = afterBraces(i + 1);
        if (i < 0) return -1;
      } else i++;
    }
    return -1;
  }

  /**
   * Split a program into logical lines: { line, indent, tokens }, where each token is { type, text, line, col, level }, and
   * level is the brackets it's inside. Also returns the brackets never closed, and the first mistake in the text
   * itself, such as a string that never ends, as { name, message, line, col, ahead }. Python looks ahead for some of
   * these after any other mistake, and reports them instead.
   */
  function scan(source) {
    const sameQuotes = "PyTrail can't run an f-string that uses its own kind of quotes inside the braces. Use the other kind there.";
    const rows = [], open = [], indents = [0], lines = source.split("\n");
    let at = 0, line = 1, start = 0, row = null;   // start is where the current line starts
    const last = source.trimEnd().split("\n").length;
    const result = (message, ahead = true) => ({ rows, open, last, problem: { name: "SyntaxError", message, line, col: at - start, ahead } });
    const badIndent = (name, message) => ({ rows, open, last, problem: { name, message, line, col: 0, ahead: false } });
    const match = pattern => {
      pattern.lastIndex = at;
      return pattern.exec(source);
    };
    const newLines = text => {
      for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) {
        line++;
        start = at + i + 1;
      }
    };
    const push = (type, text) => {
      row.tokens.push({ type, text, line, col: at - start, level: open.length });
      newLines(text);
      at += text.length;
    };
    while (at < source.length) {
      const ch = source[at];
      if (ch === "\n") {
        if (!open.length) row = null;
        newLines(ch);
        at++;
      } else if (/[ \t\f\r]/.test(ch)) at++;
      else if (ch === "#") at = (source.indexOf("\n", at) + source.length + 1) % (source.length + 1);
      else if (ch === "\\") {
        if (!/^\\\r?\n/.test(source.slice(at, at + 3))) return result("unexpected character after line continuation character", false);
        at = source.indexOf("\n", at);
        newLines("\n");
        at++;
      } else {
        if (!row) {
          const spaces = source.slice(start, at);
          const indent = [...spaces].reduce((n, space) => (space === "\t" ? 8 * Math.floor(n / 8 + 1) : n + 1), 0);
          if (indent > indents.at(-1)) indents.push(indent);
          while (indent < indents.at(-1)) indents.pop();
          if (indent !== indents.at(-1)) return badIndent("IndentationError", "unindent does not match any outer indentation level");
          const before = rows.at(-1);
          if (before && spaces && before.spaces && (spaces.startsWith(before.spaces) || before.spaces.startsWith(spaces)) === false) {
            return badIndent("TabError", "inconsistent use of tabs and spaces in indentation");
          }
          rows.push(row = { line, indent, spaces, tokens: [] });
        }
        let found;
        if ((found = match(STRING))) {
          const [text, quote] = found, f = /f/i.test(text.slice(0, -quote.length)) ? "f-" : "";
          const end = quote.length === 3
            ? new RegExp(`(?:\\\\[^]|(?!${quote})[^\\\\])*${quote}`, "y")
            : new RegExp(`(?:\\\\(?:\\r\\n|[^])|[^\\\\\\n${quote}])*${quote}`, "y");
          end.lastIndex = at + text.length;
          const rest = end.exec(source);
          if (f) {
            const nested = fStringEnd(source, at);
            if (nested >= 0 && !(rest && nested === end.lastIndex)) return result(sameQuotes, false);
          }
          if (!rest) {
            return quote.length === 3
              ? result(`unterminated triple-quoted ${f}string literal (detected at line ${lines.length - (lines.at(-1) ? 0 : 1)})`, !f)
              : result(`unterminated ${f}string literal (detected at line ${line})`, !f);
          }
          push("string", text + rest[0]);
        } else if ((found = match(NUMBER))) {
          const [text] = found, after = source.slice(at + text.length).match(/^[\p{XID_Continue}]+/u);
          if (after && !["and", "else", "for", "if", "in", "is", "not", "or"].includes(after[0])) return result("invalid decimal literal");
          if (/^0[\d_]*[1-9]$/.test(text) && !text.includes(".")) {
            return result("leading zeros in decimal integer literals are not permitted; use an 0o prefix for octal integers");
          }
          push("number", text);
        } else if ((found = match(NAME))) push(KEYWORDS.has(found[0]) ? "keyword" : "name", found[0]);
        else {
          const [text] = match(OPERATOR);
          if (text > "~" || text < " ") {
            const code = `U+${text.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
            return result(/[\p{C}\p{Z}]/u.test(text) ? `invalid non-printable character ${code}` : `invalid character '${text}' (${code})`);
          }
          if (CLOSERS[text]) {
            push("open", text);
            open.push(row.tokens.at(-1));
          } else if (")]}".includes(text)) {
            const last = open.pop();
            if (!last) return result(`unmatched '${text}'`);
            if (CLOSERS[last.text] !== text) {
              const where = last.line === line ? "" : ` on line ${last.line}`;
              return result(`closing parenthesis '${text}' does not match opening parenthesis '${last.text}'${where}`);
            }
            push("close", text);
          } else push("operator", text);
        }
      }
    }
    return { rows, open, last, problem: null };
  }

  const endsValue = token => token && (["name", "number", "string", "close"].includes(token.type) || /^(True|False|None)$/.test(token.text));
  const startsValue = token => token && (["name", "number", "string", "open"].includes(token.type) || /^(True|False|None|lambda)$/.test(token.text));

  /** What a value that ends with a token is, for "cannot assign to": undefined for a name. */
  function valueKind(tokens, i) {
    const { type, text } = tokens[i];
    if (type === "number" || type === "string") return "literal";
    if (type === "keyword") return text;
    if (type === "name") return tokens[i - 1] && tokens[i - 1].text === "." ? "attribute" : undefined;
    if (text === ")") return "function call";
    return text === "]" ? "subscript" : undefined;
  }

  /** What to say about a line that Python can run but Skulpt can't, or "". Skulpt stopped at token i. */
  function unsupported(tokens, i) {
    const texts = tokens.map(token => token.text), [first, second] = texts, text = texts[i], previous = texts[i - 1];
    const top = (value, from = 0) => tokens.findIndex((token, j) => j >= from && token.text === value && !token.level);
    const accented = tokens.find((token, j) => j <= i && token.type === "name" && /[^\0-~]/.test(token.text));
    if (accented) return `PyTrail can't use '${accented.text}' as a name. Use only the letters a to z, without accents.`;
    if (first === "match" && i === 1 && texts.at(-1) === ":") return "PyTrail can't run 'match'. Use 'if' and 'elif' instead.";
    if (text === ":=" || previous === ":=") return "PyTrail can't run ':='. Assign the variable on a line of its own.";
    if ([text, previous].some(word => word === "async" || word === "await")) return "PyTrail can't run 'async' or 'await'.";
    if (first === "except" && second === "*") return "PyTrail can't run 'except*'. Use 'except' instead.";
    if (first === "with" && second === "(" && (text === "as" || previous === "as")) {
      return "PyTrail can't run 'with' followed by parentheses. Remove them, and put the whole 'with' on one line.";
    }
    if (first === "def" && text === "/") return "PyTrail can't run '/' in a list of parameters. Remove it.";
    if ((/^(def|class)$/.test(first) && i === 2 && text === "[") || (first === "type" && i === 1 && texts[2] === "=")) {
      return "PyTrail can't run 'type' or type parameters. Remove them.";
    }
    if (text === "*" && /^(return|in)$/.test(previous)) return "PyTrail can't run '*' here. Put parentheses around the values.";
    if (text === "," && tokens[0].type === "name" && top(":") > 0 && top("=", top(":")) > 0 && top("=", top(":")) < i) {
      return "PyTrail can't run a type hint with these values. Put parentheses around the values.";
    }
    return "";
  }

  /**
   * Explain why Python can't read a program: { name, message, line }. The place is where Skulpt stopped, as [line, column],
   * or undefined at the end of the program.
   */
  function explainSyntax(source, place) {
    const scanned = scan(source), { problem } = scanned;
    if (problem && (!place || problem.line < place[0] || (problem.line === place[0] && problem.col <= place[1]))) return problem;
    const found = explainPlace(scanned, place);
    return problem && problem.ahead && found.message !== "unexpected indent" ? problem : found;
  }

  /** Explain the mistake at the place where Skulpt stopped, from the lines that scan() found. */
  function explainPlace({ rows, open, last }, place) {
    const [line, col] = place || [Infinity, 0], unclosed = open.at(-1);
    if (unclosed && line > unclosed.line) return { name: "SyntaxError", message: `'${unclosed.text}' was never closed`, line: unclosed.line };
    const error = (message, where = Math.min(line, last), name = "SyntaxError") => ({ name, message, line: where });

    // The token where Skulpt stopped, or the end of its logical line
    if (place && rows.length && line <= rows.at(-1).tokens.at(-1).line) rows.push({ line: Infinity, tokens: [{ line: Infinity }] });
    let r = rows.findIndex(row => row.tokens.some(token => token.line > line || (token.line === line && token.col >= col)));
    if (r < 0) r = rows.length;
    let row = rows[r], i = row ? row.tokens.findIndex(token => token.line > line || (token.line === line && token.col >= col)) : 0;
    if (row && i === 0 && row.line > line) {   // after the last token of the line before
      row = rows[--r];
      i = row ? row.tokens.length : 0;
    }
    const before = rows[r - 1], first = row && row.tokens[0].text;
    if (i === 0) {
      const head = before && before.tokens[0].text;
      if (before && BLOCKS[head] && before.tokens.at(-1).text === ":" && !(row && row.indent > before.indent)) {
        return error(`expected an indented block after ${BLOCKS[head]} on line ${before.line}`, row ? row.line : last, "IndentationError");
      }
      if (row && row.indent > (before ? before.indent : 0) && !(before && before.tokens.at(-1).text === ":")) {
        return error("unexpected indent", row.line, "IndentationError");
      }
      for (let j = r - 1; row && j >= 0 && rows[j].indent >= row.indent; j--) {
        if (rows[j].indent > row.indent) continue;
        if (rows[j].tokens[0].text === "try") return error("expected 'except' or 'finally' block", row.line);
        break;
      }
    }
    if (!row) return error("invalid syntax");

    const { tokens } = row, token = tokens[i], previous = tokens[i - 1], level = token ? token.level : 0;
    const cannot = unsupported(tokens, i);
    if (cannot) return error(cannot);
    if (previous && previous.text === "print" && startsValue(token) && token.type !== "open") {
      return error("Missing parentheses in call to 'print'. Did you mean print(...)?");
    }
    if (previous && previous.text === "import" && !token) return error("Expected one or more names after 'import'");
    if (first === "def" && i === 2) return error("expected '('");
    if (token && token.text === "=" && (/^(if|elif|while)$/.test(first) || level) && endsValue(previous)
        && !tokens.some((t, j) => j > 0 && j < i && !t.level && !endsValue(t) && !/^[.([{]$/.test(t.text))) {
      const kind = valueKind(tokens, i - 1);
      if (/^(True|False|None)$/.test(kind)) return error(`cannot assign to ${kind}`);
      return error(kind ? assign(kind) : "invalid syntax. Maybe you meant '==' or ':=' instead of '='?");
    }
    if (BLOCKS[first] && !level && (endsValue(previous) || (i === 1 && /^(else|try|finally)$/.test(first)))) {
      const colon = tokens.some((t, j) => j < i && t.text === ":" && !t.level);
      const always = /^(else|try|finally|def|class)$/.test(first);
      if (!colon && (!token || (always && token.text !== "="))) return error("expected ':'");
    }
    if (level && first !== "def" && endsValue(previous) && startsValue(token) && !(previous.type === "name" && token.type === "string")) {
      let from = i - 1;
      while (from > 0 && (tokens[from - 1].level > level || (tokens[from - 1].level === level && !/^([,:=]|:=)$/.test(tokens[from - 1].text)))) from--;
      return error("invalid syntax. Perhaps you forgot a comma?", tokens[from].line);
    }
    return error("invalid syntax");
  }

  /**
   * Look for what Skulpt can parse but not run, in a list of statements or anything in one, and raise a SyntaxError
   * for it. Also change each ... to the name Ellipsis, since Skulpt can't compile it (see fixEllipsis()). generator is
   * whether the function around the node has a yield.
   */
  function findUnsupported(node, filename, generator) {
    if (Array.isArray(node)) return node.forEach(child => findUnsupported(child, filename, generator));
    if (!node || node._astname === undefined) return;
    const fail = message => { throw new Sk.builtin.SyntaxError(message, filename, node.lineno); };
    const kind = node._astname;
    if (kind === "Dict" && node.keys && node.keys.includes(null)) {
      fail("PyTrail can't run '**' inside a dictionary's braces. Use '|' to combine dictionaries, or update().");
    }
    if (kind === "Assign" && node.targets.some(target => target._astname === "Ellipsis")) fail(assign("ellipsis"));
    if (kind === "Ellipsis") {
      Object.setPrototypeOf(node, Sk.astnodes.Name.prototype);
      node.id = new Sk.builtin.str("Ellipsis");
      node.ctx = Sk.astnodes.Load;
      return;
    }
    if (kind === "YieldFrom") fail("PyTrail can't run 'yield from'. Use a loop with 'yield' instead.");
    if (kind === "Return" && generator && node.value) fail("PyTrail can't run 'return' with a value in a function that has 'yield'.");
    if (kind === "FunctionDef") {
      const { args, kwonlyargs, vararg, kwarg } = node.args;
      const names = [...args, vararg, ...kwonlyargs, kwarg].filter(Boolean).map(param => param.arg.v);
      const twice = names.find((name, i) => names.indexOf(name) < i);
      if (twice) fail(`duplicate argument '${twice}' in function definition`);
      generator = hasYield(node.body);
      if (generator && (vararg || kwarg)) fail("PyTrail can't run a function that has 'yield' and also '*' or '**' parameters.");
    } else if (kind === "Lambda" || kind === "ClassDef") generator = false;
    for (const key of Object.keys(node)) {
      if (!["annotation", "returns"].includes(key) && typeof node[key] === "object") findUnsupported(node[key], filename, generator);
    }
  }

  /** Add the value of ..., which Skulpt lacks. */
  function fixEllipsis() {
    const type = Sk.abstr.buildNativeClass("ellipsis", {
      constructor: function ellipsis() {},
      slots: { $r: () => new Sk.builtin.str("Ellipsis") },
    });
    Sk.builtins.Ellipsis = new type();
  }

  /** Whether statements have a yield, other than in a function inside them. */
  function hasYield(node) {
    if (Array.isArray(node)) return node.some(hasYield);
    if (!node || node._astname === undefined || ["FunctionDef", "Lambda", "ClassDef"].includes(node._astname)) return false;
    return ["Yield", "YieldFrom"].includes(node._astname) || Object.keys(node).some(key => typeof node[key] === "object" && hasYield(node[key]));
  }

  /** What's wrong with the code in an f-string's braces, which Skulpt parses by itself, in parentheses. */
  function explainBraces(source, place) {
    if (/[^=!<>]=\s*\)$/.test(source)) return "PyTrail can't run '=' at the end of an f-string's braces. Write the name before the braces instead.";
    return explainSyntax(source, place).message.replace("closing parenthesis ')'", "closing parenthesis '}'");
  }

  /** Give a syntax error Python's message and line, by looking for the mistake in the program. */
  function explainSyntaxErrors() {
    const { astFromParse, compile, parse, Parser } = Sk;
    const { addtoken } = Parser.prototype;
    let program = "";   // the last one parsed
    Parser.prototype.addtoken = function (type, value, context) {
      try {
        return addtoken.call(this, type, value, context);
      } catch (e) {
        [e.$place] = context;   // [line, column]
        throw e;
      }
    };
    Sk.parse = function (filename, source) {
      const braces = filename === "<fstring>";
      // Skulpt has already changed \n to a new line (Ex: f"{'\n'.join(words)}")
      if (braces) source = source.replace(/(["'])(?:(?!\1)[^])*\1/g, string => string.replaceAll("\n", "\\n"));
      else program = source;
      try {
        return parse.call(this, filename, source);
      } catch (e) {
        if (!(e instanceof Sk.builtin.BaseException)) throw e;
        if (braces) throw new Sk.builtin.SyntaxError(explainBraces(source, e.$place), filename, 1);
        const { name, message, line } = explainSyntax(source, e.$place);
        throw new Sk.builtin[name](message, filename, line);
      }
    };
    Sk.astFromParse = function (cst, filename, ...rest) {
      try {
        const tree = astFromParse.call(this, cst, filename, ...rest);
        findUnsupported(tree.body, filename, false);
        return tree;
      } catch (e) {
        const message = String(e.args ? e.args.v[0].v : e.message);
        const { problem } = filename !== "<fstring>" && message.startsWith("f-string: ") ? scan(program) : {};
        if (problem) throw new Sk.builtin.SyntaxError(problem.message, filename, problem.line);
        throw e;
      }
    };
    // Any other error of Skulpt's own, instead of its JavaScript message
    Sk.compile = function (source, filename, ...rest) {
      try {
        return compile.call(this, source, filename, ...rest);
      } catch (e) {
        if (e instanceof Sk.builtin.BaseException || e instanceof RangeError) throw e;
        if (e instanceof SyntaxError) throw new Sk.builtin.SyntaxError(e.message, filename);   // one of its f-string errors
        console.error(e);   // for whoever looks into it
        throw new Sk.builtin.SyntaxError("PyTrail can't run part of this file", filename);
      }
    };
  }

  /** Remove the modules that say only that Skulpt lacks them, so that importing one is a ModuleNotFoundError. */
  function removeMissingModules() {
    const { files } = Sk.builtinFiles;
    for (const path of Object.keys(files)) {
      if (/^src\/lib\/[^_]/.test(path) && /^raise NotImplementedError\("[\w.]+ is not yet implemented in Skulpt"\)\s*$/.test(files[path])) {
        delete files[path];
      }
    }
  }

  function fixErrors() {
    fixTypes();
    rewordErrors();
    describeValues();
    fixEllipsis();
    explainSyntaxErrors();
    removeMissingModules();
  }

  root.fixErrors = fixErrors;
  if (typeof module !== "undefined" && module.exports) module.exports = Object.assign(fixErrors, { explainSyntax });
})(typeof window !== "undefined" ? window : globalThis);
