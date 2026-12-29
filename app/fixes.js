/* Corrects what Skulpt gets wrong about Python, without changing Skulpt itself. python.js calls fixSkulpt() once,
 * after Skulpt loads. */
(function (root) {
  "use strict";

  /**
   * Fix three bugs in the JavaScript that Skulpt compiles a program to.
   *
   * Skulpt pauses a program every yieldLimit ms so the page can respond. When a paused function continues and
   * then takes longer than that to return, the code that called it pauses again before using the result, and
   * loses it. So the compiled code restarts the clock once the function comes back.
   *
   * An error that passes through a with or try statement is thrown again at the end of it, which adds the same
   * call to the traceback again. So the compiled code marks an error that it throws again, and doesn't add it.
   *
   * Outside of a method, self is the browser's window, which super() looked for with self.toString(). For an object,
   * that calls the student's __repr__ or __str__, before __init__ has finished. So look for an object's type instead.
   */
  function fixCompiled() {
    const compile = Sk.compile;
    Sk.compile = function (...args) {
      const compiled = compile.apply(this, args);
      compiled.code = compiled.code
        .replaceAll("$ret=susp.child.resume();", "$ret=susp.child.resume();Sk.lastYield=Date.now();")
        .replace(/throw (\$err|\$finally_reraise\d+);/g, "{$1.$again=true;throw $1;}")
        .replaceAll("err.traceback.push(", "if(err.$again)err.$again=false;else err.traceback.push(")
        .replaceAll('self.toString().indexOf("Window") > 0', "!self.ob$type");
      return compiled;
    };
  }

  /**
   * Make break and continue leave a try or with statement. Compiled code is made of numbered blocks, and $exc lists the
   * ones that handle an error, innermost last. Skulpt has two bugs:
   *
   * After break or continue, the handlers inside the loop stayed in $exc, so a later error went back into the loop. A
   * block is numbered before the ones inside it, so at the start and end of a loop, any higher number doesn't belong.
   *
   * If there was a finally (or a with, whose end is like one), the rest of the try ran before it. The compiled code set
   * $postfinally, which says where to go after the finally, but didn't go to the finally.
   */
  function fixJumps() {
    const LOOP = /(case (\d+): )(\/\* --- (?:for start|for end|while test|after while) --- \*\/)/g;
    const END = /case (\d+): \/\* --- (finalbody|withtidyup) --- \*\//g;
    const JUMP = /(\$postfinally=\{isBreak:true,gotoBlock:\d+\};)/g;
    const leave = last => `while($exc.length&&$exc[$exc.length-1]>${last})$exc.pop();`;
    const compile = Sk.compile;
    Sk.compile = function (...args) {
      const compiled = compile.apply(this, args);
      // Each function, class, and module has its own numbers, and starts with an empty list
      compiled.code = compiled.code.split(/(?=,\$exc=\[\],)/).map(part => {
        if (!part.includes("$exc.push(")) return part;   // so that most loops aren't any slower
        const ends = {};   // the block of each finally, by the one that handles an error before it
        for (const [, number, kind] of part.matchAll(END)) ends[kind === "finalbody" ? +number + 1 : number - 1] = +number;
        return part
          .replace(LOOP, (_, start, number, name) => start + leave(number) + name)   // addDebugging() looks for what comes after the name
          .replace(END, (start, number, kind) => start + leave(kind === "finalbody" ? number : number - 2))
          .replace(JUMP, `$1$blk=${JSON.stringify(ends)}[$exc.findLast(n=>n in ${JSON.stringify(ends)})];continue;`);
      }).join("");
      return compiled;
    };
  }

  /**
   * Fix the parameters of generator functions. A generator keeps its variables in $loc, but Skulpt put a parameter there
   * by the name in the program, and looked for it by the name that it uses in JavaScript (Ex: name_$rw$), so def g(name)
   * failed. And for a parameter that a comprehension or an inner function uses, which belongs in $cell, it looked for
   * a JavaScript variable that doesn't exist.
   */
  function fixGenerators() {
    Sk.newGenerator = (...args) => {
      const generator = new Sk.builtin.generator(...args), vars = generator.gi$locals;
      for (const name of Object.keys(vars)) {
        const fixed = Sk.fixReserved(name);
        if (fixed === name) continue;
        vars[fixed] = vars[name];
        delete vars[name];
      }
      return generator;
    };

    // The code before a generator's own runs each time that it continues, so it must not set a variable again
    const START = /(\$loc=\$gen\.gi\$locals,.*?\$wakeFromSuspension\(\); \} else \{)(.*?)(\}while\(true\)\{)/gs;
    const compile = Sk.compile;
    Sk.compile = function (...args) {
      const compiled = compile.apply(this, args);
      compiled.code = compiled.code
        .replaceAll("new Sk.builtins['generator'](", "Sk.newGenerator(")
        .replace(START, (all, before, setup, after) => before + setup
          .replace(/if\(([\w$]+)===undefined\)\1=/g, "if($loc.$1===undefined)$loc.$1=")
          .replace(/\$cell\.([\w$]+)=\1;/g, "if($cell.$1===undefined)$cell.$1=$loc.$1;") + after);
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

  /**
   * Remove the type hints on variables after Skulpt parses a program, as Python doesn't run them. So x: str does
   * nothing, instead of crashing, and x: int | None = None is x = None.
   */
  function removeHints() {
    const { Assign, Pass } = Sk.astnodes;
    function remove(value) {
      if (Array.isArray(value)) {
        value.forEach((node, i) => {
          if (node && node._astname === "AnnAssign") {
            const at = [node.lineno, node.col_offset];
            value[i] = node.value ? new Assign([node.target], node.value, ...at) : Object.assign(new Pass(...at), { isHint: true });
          } else remove(node);
        });
      } else if (value && value._astname !== undefined) {
        Object.values(value).filter(Array.isArray).forEach(remove);   // statements are always in a list
      }
    }

    const parse = Sk.astFromParse;
    Sk.astFromParse = function (...args) {
      const tree = parse.apply(this, args);
      remove(tree.body);
      return tree;
    };
  }

  /**
   * Finish an operator that pauses. Skulpt lets the student's code pause during "in" and "+=" (Ex: in a generator, or
   * __contains__), but then uses the pause as if it was the result, so "in" was always true.
   */
  function finishOperators() {
    const { richCompareBool } = Sk.misceval, { numberInplaceBinOp } = Sk.abstr;
    Sk.misceval.richCompareBool = function (left, right, op, canSuspend) {
      return richCompareBool.call(this, left, right, op, canSuspend && op !== "In" && op !== "NotIn");
    };
    Sk.abstr.numberInplaceBinOp = function (...args) {
      return Sk.misceval.retryOptionalSuspensionOrThrow(numberInplaceBinOp.apply(this, args));
    };
  }

  /**
   * Let a student's __str__ and __repr__ pause (Ex: for Step, Stop, or input()) when print(), str(), repr(), or an
   * f-string calls them. Skulpt calls them in a way that can't, so this calls them first, and passes on the string.
   * It can't help with the values in a list or other container, whose own repr calls theirs.
   */
  function pauseInText() {
    const { func, object, str, TypeError } = Sk.builtin, { FormattedValue, Call, Name, Load } = Sk.astnodes;
    const [STR, REPR, FORMAT] = ["__str__", "__repr__", "__format__"].map(name => new str(name));
    const isStudents = value => value && value.ob$type && value.ob$type.sk$klass;

    /** The string from the student's method, or if there isn't one, the value itself. */
    function textOf(value, name) {
      if (!isStudents(value)) return value;
      const type = value.ob$type;
      let method = type.$typeLookup(name);
      if (name === STR && method === object.prototype.__str__) method = type.$typeLookup(name = REPR);
      if (!(method instanceof func)) return value;
      return Sk.misceval.chain(Sk.misceval.callsimOrSuspendArray(method, [value]), text => {
        if (!Sk.builtin.checkString(text)) throw new TypeError(`${name.v} returned non-string (type ${Sk.abstr.typeName(text)})`);
        return text.ob$type === str ? text : new str(text.v);
      });
    }

    const { print, repr } = Sk.builtins, { tp$call: show } = print, { tp$call: represent } = repr, { tp$call: make } = str;
    print.tp$call = function (args, kwargs) {
      if (!args.some(isStudents)) return show.call(this, args, kwargs);
      const texts = [];
      return Sk.misceval.chain(null, ...args.map(value => () => Sk.misceval.chain(textOf(value, STR), text => { texts.push(text); })),
        () => show.call(this, texts, kwargs));
    };
    repr.tp$call = function (args, kwargs) {
      if (args.length !== 1 || !isStudents(args[0])) return represent.call(this, args, kwargs);
      return Sk.misceval.chain(textOf(args[0], REPR), text => (text === args[0] ? represent.call(this, args, kwargs) : text));
    };
    str.tp$call = function (args, kwargs) {   // a student's subclass of str inherits this
      if (this !== str || args.length !== 1 || !isStudents(args[0])) return make.call(this, args, kwargs);
      return Sk.misceval.chain(textOf(args[0], STR), text => (text === args[0] ? make.call(this, args, kwargs) : text));
    };

    // The compiled code of an f-string can pause only in a call, so f"{x}" becomes f"{__pytrail_format__(x)}"
    Sk.builtins.__pytrail_str__ = str;
    Sk.builtins.__pytrail_repr__ = repr;
    Sk.builtins.__pytrail_format__ = new func(value => (
      isStudents(value) && !(value.ob$type.$typeLookup(FORMAT) instanceof func) ? textOf(value, STR) : value));
    function rewrite(node) {
      Object.values(node).flat().forEach(child => { if (child && child._astname !== undefined) rewrite(child); });
      if (!(node instanceof FormattedValue)) return;
      const { value, conversion, format_spec: spec } = node, at = [value.lineno, value.col_offset];
      const helper = { s: "str", r: "repr" }[conversion] || (conversion || spec ? null : "format");
      if (!helper) return;   // Ex: f"{x:.2f}", which would be an error for an object with no __format__
      node.value = new Call(new Name(new str(`__pytrail_${helper}__`), Load, ...at), [value], [], ...at);
      if (helper === "repr") node.conversion = "s";   // it's already the repr
    }

    const parse = Sk.astFromParse;
    Sk.astFromParse = function (...args) {
      const tree = parse.apply(this, args);
      rewrite(tree);
      return tree;
    };
  }

  /**
   * Make id() look like an address in memory, and show it where Python does (Ex: <__main__.Dog object at 0x7e3b...>).
   * Two ids are equal exactly when "is" is True, so numbers are looked up by value, as Skulpt's "is" compares them.
   * Sk.newIds() starts over in a random place, as a new Python process does.
   */
  function fixIds() {
    const { object, func, generator, str, int_, float_ } = Sk.builtin;
    let next, objects, numbers;
    Sk.newIds = () => {
      next = 0x7e0000000000 + 16 * Math.floor(Math.random() * 2 ** 32);
      objects = new WeakMap();   // which doesn't keep the objects themselves
      numbers = new Map();
    };
    Sk.newIds();

    function idOf(value) {
      const isNumber = value.ob$type === int_ || (value.ob$type === float_ && !Number.isNaN(value.v));
      const ids = isNumber ? numbers : objects, key = isNumber ? `${value.ob$type === int_ ? "int" : "float"} ${value.v}` : value;
      if (!ids.has(key)) {
        ids.set(key, next);
        next += 16 * (2 + Math.floor(Math.random() * 9));   // objects have different sizes
      }
      return ids.get(key);
    }
    Sk.builtins.id.$meth = value => new int_(idOf(value));

    for (const type of [object, func, generator]) {
      const { $r } = type.prototype;
      const represent = function () { return new str(`${$r.call(this).v.slice(0, -1)} at 0x${idOf(this).toString(16)}>`); };
      type.prototype.$r = represent;
      type.prototype.__repr__ = new Sk.builtin.wrapper_descriptor(type, Sk.slots.__repr__, represent);
    }
  }

  /** Make a class that has __eq__ use it for !=, and unhashable unless it has __hash__, too. */
  function fixEquality() {
    const { dict, object, str, type, wrapper_descriptor } = Sk.builtin, { NotImplemented$ } = Sk.builtin.NotImplemented;
    const notEqual = function (other) {
      const equal = this.ob$eq(other);
      return equal === NotImplemented$ ? equal : !Sk.misceval.isTrue(equal);
    };
    object.prototype.ob$ne = notEqual;
    object.prototype.__ne__ = new wrapper_descriptor(object, Sk.slots.__ne__, notEqual);

    const { tp$new } = type.prototype, [EQ, HASH] = ["__eq__", "__hash__"].map(name => new str(name));
    type.prototype.tp$new = function (args, kwargs) {
      const names = args[2];   // after the class's name and what it's based on
      if (names instanceof dict && names.mp$lookup(EQ) && !names.mp$lookup(HASH)) names.mp$ass_subscript(HASH, Sk.builtin.none.none$);
      return tp$new.call(this, args, kwargs);
    };
  }

  /** Allow list[int], dict[str, int], and so on (Ex: Grid = list[list[int]]); they mean the same as list and dict. */
  function allowSubscripts() {
    for (const type of ["list", "dict", "set", "tuple"]) {
      Sk.builtin[type].mp$subscript = function () { return this; };
    }
  }

  /**
   * |value| * 10**digits as a BigInt, where an exact tie rounds to the even digit. A float is a whole number times
   * a power of 2, so nothing is lost, unlike JavaScript's toFixed(), which rounds ties up.
   */
  function scaled(value, digits) {
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, value);
    const bits = view.getBigUint64(0), exponent = Number((bits >> 52n) & 0x7ffn), fraction = bits & 0xfffffffffffffn;
    const power = Math.max(exponent, 1) - 1075;
    let top = exponent ? fraction | 0x10000000000000n : fraction, bottom = 1n;
    if (power > 0) top <<= BigInt(power);
    else bottom <<= BigInt(-power);
    if (digits > 0) top *= 10n ** BigInt(digits);
    else bottom *= 10n ** BigInt(-digits);
    const whole = top / bottom, twice = 2n * (top % bottom);
    return twice > bottom || (twice === bottom && whole % 2n) ? whole + 1n : whole;
  }

  const exponentOf = value => Number(value.toExponential().split("e")[1]);
  const withExponent = (digits, exponent) => digits + (exponent < 0 ? "e-" : "e+") + String(Math.abs(exponent)).padStart(2, "0");
  const withPoint = (digits, point) => digits.slice(0, point) + (point < digits.length ? "." + digits.slice(point) : "");

  /** Python's repr of a float: the fewest digits that give the same number back. */
  function floatRepr(value) {
    if (Number.isNaN(value)) return "nan";
    const sign = value < 0 || Object.is(value, -0) ? "-" : "";
    value = Math.abs(value);
    if (value === Infinity) return sign + "inf";
    const [digits, power] = value.toExponential().split("e");
    if (value && (value < 1e-4 || value >= 1e16)) return sign + withExponent(digits, Number(power));
    const text = String(value).includes("e") ? "0." + "0".repeat(-power - 1) + digits.replace(".", "") : String(value);
    return sign + text + (text.includes(".") ? "" : ".0");
  }

  /**
   * The digits of a float that isn't negative, for a type of formatting: e, f, g, %, or "" for none. As in Python,
   * alternate (#) keeps the decimal point, and the zeros that g would remove.
   */
  function floatDigits(value, type, precision, alternate) {
    if (!Number.isFinite(value)) return (Number.isNaN(value) ? "nan" : "inf") + (type === "%" ? "%" : "");
    if (type === "%") return floatDigits(value * 100, "f", precision, alternate) + "%";
    if (type === "" && precision === undefined) return floatRepr(value);
    if (precision === undefined) precision = 6;
    if (type === "f") {
      const digits = scaled(value, precision).toString().padStart(precision + 1, "0");
      return withPoint(digits, digits.length - precision) + (alternate && !precision ? "." : "");
    }
    if (type !== "e") precision = Math.max(precision, 1) - 1;   // g counts all of the digits, not just the decimals
    let exponent = value ? exponentOf(value) : 0;
    let digits = scaled(value, precision - exponent).toString();
    if (digits.length > precision + 1) digits = scaled(value, precision - ++exponent).toString();   // Ex: 9.99 became 10.0
    digits = digits.padStart(precision + 1, "0");
    const trim = text => (type === "e" || alternate || !text.includes(".") ? text : text.replace(/\.?0+$/, ""));
    const point = text => (alternate && !text.includes(".") ? text + "." : text);
    if (type === "e" || exponent < -4 || exponent > precision - (type === "" ? 1 : 0)) {
      return withExponent(point(trim(withPoint(digits, 1))), exponent);
    }
    const text = point(trim(exponent < 0 ? "0." + "0".repeat(-exponent - 1) + digits : withPoint(digits, exponent + 1)));
    return type === "" && !text.includes(".") ? text + ".0" : text;
  }

  // The parts of a format such as "*>+10,.2f": fill, align, sign, #, 0, width, comma, precision, and type
  const FORMAT = /^(?:(.)?([<>=^]))?([-+ ])?(#)?(0)?(\d+)?(,)?(?:\.(\d+))?([eEfFgGn%])?$/su;

  /** What Python's format() gives for a number, or null if the format isn't one for a float. */
  function formatFloat(value, format) {
    const parts = format.match(FORMAT);
    if (!parts) return null;
    const [, fill, align, plus, alternate, zero, width = 0, comma, precision, type = ""] = parts;
    const kind = type === "n" ? "g" : type.toLowerCase();
    let text = floatDigits(Math.abs(value), kind, precision && Number(precision), alternate);
    if (/[EFG]/.test(type)) text = text.toUpperCase();
    const sign = value < 0 || Object.is(value, -0) ? "-" : plus === "-" ? "" : plus || "";
    const pad = fill || (zero ? "0" : " "), side = align || (zero ? "=" : ">");
    if (comma) {
      let [, whole, rest] = text.match(/^(\d*)(.*)$/s);
      const group = () => whole.replace(/\B(?=(\d{3})+$)/g, ",");
      // Zeros in front of a number have commas, too
      while (whole && pad === "0" && side === "=" && sign.length + group().length + rest.length < width) whole = "0" + whole;
      text = group() + rest;
    }
    const space = Math.max(0, width - sign.length - text.length);
    if (side === "=") return sign + pad.repeat(space) + text;
    const before = side === "<" ? 0 : side === "^" ? Math.floor(space / 2) : space;
    return pad.repeat(before) + sign + text + pad.repeat(space - before);
  }

  /**
   * Make floats print, format, and round as in Python. Skulpt keeps 16 digits, but some floats need 17 (Ex: 0.1 + 0.2),
   * and it rounds ties up (Ex: f"{4.25:.1f}"). These fixes apply only to Python's numbers, not to the page's own.
   */
  function fixFloats() {
    const { float_, int_, str, tuple, TypeError } = Sk.builtin;
    const float = float_.prototype;
    const isNumber = value => value instanceof float_ || value instanceof int_;
    const toNumber = value => (typeof value.v === "number" ? value.v : Number(value.v.toString()));   // for a large int

    const { str$ } = float;
    float.str$ = function (base, signed = true) {
      if (base !== undefined && base !== 10) return str$.call(this, base, signed);
      return floatRepr(signed ? this.v : Math.abs(this.v));
    };

    float.round$ = function (places) {
      const { v } = this;
      if (places === undefined || places === Sk.builtin.none.none$) {
        if (Number.isNaN(v)) throw new Sk.builtin.ValueError("cannot convert float NaN to integer");
        if (!Number.isFinite(v)) throw new Sk.builtin.OverflowError("cannot convert float infinity to integer");
        return new float_(Math.sign(v) * Number(scaled(v, 0))).nb$int();
      }
      const digits = Sk.misceval.asIndexSized(places);
      if (!Number.isFinite(v) || digits > 323) return new float_(v);
      const size = digits < -308 ? 0 : Number(`${scaled(v, digits)}e${-digits}`);
      if (size === Infinity) throw new Sk.builtin.OverflowError("rounded value too large to represent");
      return new float_(v < 0 || Object.is(v, -0) ? -size : size);
    };

    // f"{x:.2f}", format(), and str.format() all call __format__
    for (const [type, accepts] of [[float_, () => true], [int_, format => /[eEfFgG%]$/.test(format)]]) {
      const { d$def } = type.prototype.__format__;
      const format = d$def.$meth;
      type.prototype.__format__ = new Sk.builtin.method_descriptor(type, {
        ...d$def,
        $meth(spec) {
          const text = spec instanceof str && accepts(spec.v) ? formatFloat(toNumber(this), spec.v) : null;
          return text === null ? format.call(this, spec) : new str(text);
        },
      });
    }

    // "%.2f" % x: put each float into the text, and leave the rest to Skulpt
    const { nb$remainder } = str.prototype;
    str.prototype.nb$remainder = function (values) {
      const list = values instanceof tuple ? values.v : [values];
      const rest = [];
      let next = 0, changed = false;
      const text = this.v.replace(/%(\(\w+\))?([#0 +-]*)(\*|\d+)?(?:\.(\*|\d+))?[hlL]?([a-zA-Z%])/g,
        (all, key, flags, width = "", precision, type) => {
          if (type === "%") return all;
          const value = key ? values.mp$subscript && values.mp$subscript(new str(key.slice(1, -1))) : list[next++];
          const keep = item => {
            if (!key && item !== undefined) rest.push(item);
            return all;
          };
          if (width === "*" || precision === "*" || !/[eEfFgG]/.test(type)) {
            // %d drops the decimals
            if (!key && /[di]/.test(type) && value instanceof float_) {
              changed = true;
              return keep(value.nb$int());
            }
            return keep(value);
          }
          if (value === undefined) throw new TypeError("not enough arguments for format string");
          if (!isNumber(value)) throw new TypeError("must be real number, not " + Sk.abstr.typeName(value));
          changed = true;
          const has = flag => (flags.includes(flag) ? flag : "");
          const align = has("-") ? "<" : has("0") ? "0=" : ">";
          return formatFloat(toNumber(value), align + (has("+") || has(" ")) + has("#") + width
            + (precision === undefined ? "" : "." + precision) + type);
        });
      if (!changed) return nb$remainder.call(this, values);
      return nb$remainder.call(new str(text), values instanceof Sk.builtin.dict ? values : new tuple([...rest, ...list.slice(next)]));
    };

    // Skulpt divides and then rounds down, but 1 / 0.1 is 10.0, and 1 // 0.1 is 9.0
    const floorDivide = (a, b) => {
      const left = a % b;
      const result = (a - left) / b - (left && (b < 0) !== (left < 0) ? 1 : 0);
      if (Number.isNaN(result)) return NaN;   // for infinity or nan
      if (!result) return a / b < 0 || Object.is(a / b, -0) ? -0 : 0;
      return Math.floor(result) + (result - Math.floor(result) > 0.5 ? 1 : 0);
    };
    for (const [name, swap] of [["nb$floor_divide", false], ["nb$reflected_floor_divide", true]]) {
      const divide = float[name];
      float[name] = function (other) {
        const result = divide.call(this, other);   // checks for zero, and for something that isn't a number
        if (!(result instanceof float_)) return result;
        const a = this.v, b = toNumber(other);
        return new float_(swap ? floorDivide(b, a) : floorDivide(a, b));
      };
    }
    for (const [name, quotient, remainder] of [["nb$divmod", "nb$floor_divide", "nb$remainder"],
      ["nb$reflected_divmod", "nb$reflected_floor_divide", "nb$reflected_remainder"]]) {
      float[name] = function (other) {
        const result = this[quotient](other);
        return result instanceof float_ ? new tuple([result, this[remainder](other)]) : result;
      };
    }
  }

  /** Add floats as Python 3.12 and later do: keep track of what each addition loses, and add it at the end. */
  function fixSum() {
    const { float_, int_ } = Sk.builtin;
    const { $meth: sum } = Sk.builtins.sum;
    const plain = value => value.constructor === float_ || (value.constructor === int_ && typeof value.v === "number");
    Sk.builtins.sum.$meth = function (items, start) {
      if (start !== undefined && Sk.builtin.checkString(start)) return sum(items, start);   // an error
      let total = start === undefined ? new int_(0) : start;
      let lost = 0, floats = total.constructor === float_;
      const finish = () => (floats && lost && Number.isFinite(lost) ? new float_(total.v + lost) : total);
      const each = item => {
        if (floats && plain(item)) {
          const a = total.v, b = item.v, both = a + b;
          lost += Math.abs(a) >= Math.abs(b) ? (a - both) + b : (b - both) + a;
          total = new float_(both);
          return;
        }
        const before = finish();
        lost = 0;
        total = Sk.abstr.numberBinOp(before, item, "Add");
        floats = plain(before) && total.constructor === float_ && plain(item);
      };
      return Sk.misceval.chain(Sk.misceval.iterFor(Sk.abstr.iter(items), each), finish);
    };
  }

  /**
   * Correct the operations on integers that Skulpt gets wrong. It used JavaScript's bitwise operators, which keep only
   * 32 bits (and made -1 & -1 a positive number), and rounded the // of large integers toward zero.
   */
  function fixInts() {
    const { int_, float_, ZeroDivisionError } = Sk.builtin;
    const int = int_.prototype;
    // Skulpt keeps an integer in v, as a BigInt only if it's too large for a number to be exact
    const make = value => new int_(typeof value === "bigint" && BigInt.asIntN(53, value) === value ? Number(value) : value);
    const isSmall = value => typeof value === "number" && value === (value | 0);
    const bitLength = value => (value ? BigInt(value).toString(2).replace("-", "").length : 0);

    /** Replace a method, given what to do for two integers. Anything else is left to Skulpt, including its errors. */
    function replace(name, work, isError = () => false) {
      const old = int[name];
      int[name] = function (other, ...rest) {
        return other instanceof int_ && !isError(other.v) ? work(this.v, other.v) : old.call(this, other, ...rest);
      };
    }
    const isZero = value => !value;

    replace("nb$floor_divide", (a, b) => {
      if (typeof a !== typeof b) [a, b] = [BigInt(a), BigInt(b)];
      const left = a % b, quotient = (a - left) / b;   // exact, even where a / b would be rounded
      return make(left && (left < 0) !== (b < 0) ? (typeof a === "bigint" ? quotient - 1n : quotient - 1) : quotient || 0);
    }, isZero);
    replace("nb$remainder", (a, b) => {
      if (typeof a !== typeof b) [a, b] = [BigInt(a), BigInt(b)];
      const left = a % b;
      return make(left && (left < 0) !== (b < 0) ? left + b : left || 0);
    }, isZero);

    /** Divide integers of any size, and round only once, by keeping at least 55 bits and whether anything was left. */
    replace("nb$divide", (a, b) => {
      if (typeof a === "number" && typeof b === "number") return new float_(a / b);
      const negative = (a < 0) !== (b < 0);
      [a, b] = [a, b].map(value => (value < 0 ? -BigInt(value) : BigInt(value)));
      const shift = 55 - (bitLength(a) - bitLength(b));
      if (shift > 0) a <<= BigInt(shift);
      else b <<= BigInt(-shift);
      const half = Math.trunc(-shift / 2);   // 2 ** -shift alone could be too large or too small
      const result = Number((a / b) | (a % b ? 1n : 0n)) * 2 ** half * 2 ** (-shift - half);
      if (result === Infinity) throw new Sk.builtin.OverflowError("integer division result too large for a float");
      return new float_(negative ? -result : result);
    }, isZero);

    for (const [name, work] of [["nb$and", (a, b) => a & b], ["nb$or", (a, b) => a | b], ["nb$xor", (a, b) => a ^ b]]) {
      replace(name, (a, b) => (isSmall(a) && isSmall(b) ? new int_(work(a, b)) : make(work(BigInt(a), BigInt(b)))));
    }
    replace("nb$rshift", (a, b) => (isSmall(a) && b < 32 ? new int_(a >> b) : make(BigInt(a) >> BigInt(b))), count => count < 0);
    int.nb$invert = function () {
      return make(-BigInt(this.v) - 1n);
    };

    // Skulpt left a small result of these as a BigInt, so 2 ** 64 * 0 counted as True, and couldn't be an index
    const { nb$multiply, nb$power } = int;
    int.nb$multiply = function (other) {
      const result = nb$multiply.call(this, other);
      return result instanceof int_ ? make(result.v) : result;
    };
    int.nb$power = function (other, modulus) {
      if (!(other instanceof int_)) return nb$power.call(this, other, modulus);
      if (modulus instanceof int_ && modulus.v && other.v >= 0) {
        const size = BigInt(modulus.v < 0 ? -modulus.v : modulus.v);
        let result = 1n % size, base = BigInt(this.v) % size;
        for (let power = BigInt(other.v); power; power >>= 1n) {
          if (power & 1n) result = (result * base) % size;
          base = (base * base) % size;
        }
        return make(result).nb$remainder(modulus);   // for its sign
      }
      if (other.v < 0 && (modulus === undefined || Sk.builtin.checkNone(modulus))) {
        if (!this.v) throw new ZeroDivisionError("zero to a negative power");
        return this.nb$float().nb$power(other.nb$float());
      }
      const result = nb$power.call(this, other, modulus);
      return result instanceof int_ ? make(result.v) : result;
    };

    int.round$ = function (places) {
      const digits = places === undefined || Sk.builtin.checkNone(places) ? 0 : Sk.misceval.asIndexSized(places);
      if (digits >= 0) return make(this.v);
      if (-digits > String(this.v).length) return new int_(0);
      const value = BigInt(this.v), unit = 10n ** BigInt(-digits), size = value < 0n ? -value : value;
      const whole = size / unit, twice = 2n * (size % unit);
      const rounded = (twice > unit || (twice === unit && whole % 2n) ? whole + 1n : whole) * unit;
      return make(value < 0n ? -rounded : rounded);
    };

    int.bit_length = new Sk.builtin.method_descriptor(int_, {
      ...int.bit_length.d$def,
      $meth() { return new int_(bitLength(this.v)); },
    });
  }

  /** Make the string methods that look for letters accept those of any language. Skulpt's know only A to Z. */
  function fixLetters() {
    const { str } = Sk.builtin;
    // A character that isn't one letter in upper case is only capitalized (Ex: a word that starts with ß gets Ss)
    const capitalize = text => {
      const [first = ""] = text;
      const [start = "", ...more] = first.toUpperCase();
      return start + more.join("").toLowerCase() + text.toLowerCase().slice(first.toLowerCase().length);
    };
    const methods = {
      isalpha: text => /^\p{L}+$/u.test(text),
      isalnum: text => /^[\p{L}\p{N}]+$/u.test(text),
      isdigit: text => /^[\p{Nd}²³¹⁰⁴-⁹₀-₉]+$/u.test(text),
      isnumeric: text => /^\p{N}+$/u.test(text),
      islower: text => /\p{Lowercase}/u.test(text) && !/[\p{Uppercase}\p{Lt}]/u.test(text),
      isupper: text => /\p{Uppercase}/u.test(text) && !/[\p{Lowercase}\p{Lt}]/u.test(text),
      // Each group of letters, which an apostrophe also ends, is one upper case letter and then only lower case
      istitle: text => (text.match(/\p{Cased}+/gu) || [""]).every(word => /^[\p{Uppercase}\p{Lt}]\p{Lowercase}*$/u.test(word)),
      title: text => text.replace(/\p{Cased}+/gu, capitalize),
      capitalize,
      swapcase: text => text.replace(/\p{Cased}/gu, ch => (/\p{Uppercase}/u.test(ch) ? ch.toLowerCase() : ch.toUpperCase())),
    };
    for (const [name, work] of Object.entries(methods)) {
      str.prototype[name] = new Sk.builtin.method_descriptor(str, {
        ...str.prototype[name].d$def,
        $meth() {
          const result = work(this.v);
          return typeof result === "string" ? new str(result) : new Sk.builtin.bool(result);
        },
      });
    }
  }

  /** Add the string methods that Skulpt doesn't have. */
  function addStringMethods() {
    const { bool, dict, int_, none: { none$: none }, str, TypeError, ValueError } = Sk.builtin;
    const { typeName } = Sk.abstr;
    const text = (value, name) => {
      if (value instanceof str) return value.v;
      throw new TypeError(`${name}() argument must be str, not ${typeName(value)}`);
    };
    const test = pattern => function () { return new bool(pattern.test(this.v)); };
    const methods = {
      casefold: [{ NoArgs: true }, "($self, /)", "Return a version of the string suitable for caseless comparisons.", function () {
        return new str(this.v.toLowerCase().replace(/[ßẞ]/g, "ss").replace(/ς/g, "σ").replace(/ſ/g, "s"));
      }],
      isdecimal: [{ NoArgs: true }, "($self, /)", "Return True if the string is a decimal string, False otherwise.", test(/^\p{Nd}+$/u)],
      isidentifier: [{ NoArgs: true }, "($self, /)", "Return True if the string is a valid Python identifier, False otherwise.",
        test(/^[\p{XID_Start}_]\p{XID_Continue}*$/u)],
      isprintable: [{ NoArgs: true }, "($self, /)", "Return True if all characters in the string are printable, False otherwise.",
        test(/^(?:[^\p{C}\p{Z}]| )*$/u)],
      removeprefix: [{ OneArg: true }, "($self, prefix, /)", "Return a str with the given prefix string removed if present.", function (prefix) {
        const start = text(prefix, "removeprefix");
        return this.v.startsWith(start) ? new str(this.v.slice(start.length)) : this;
      }],
      removesuffix: [{ OneArg: true }, "($self, suffix, /)", "Return a str with the given suffix string removed if present.", function (suffix) {
        const end = text(suffix, "removesuffix");
        return end && this.v.endsWith(end) ? new str(this.v.slice(0, -end.length)) : this;
      }],
      translate: [{ OneArg: true }, "($self, table, /)", "Replace each character in the string using the given translation table.", function (table) {
        const replace = ch => {
          let value;
          try {
            value = Sk.abstr.objectGetItem(table, new int_(ch.codePointAt(0)));
          } catch (e) {
            if (e instanceof Sk.builtin.LookupError || e instanceof Sk.builtin.IndexError) return ch;
            throw e;
          }
          if (value === none) return "";
          if (value instanceof str) return value.v;
          if (value instanceof int_) return String.fromCodePoint(value.v);
          throw new TypeError("character mapping must return integer, None or str");
        };
        return new str([...this.v].map(replace).join(""));
      }],
    };
    for (const [name, [$flags, $textsig, $doc, $meth]] of Object.entries(methods)) {
      str.prototype[name] = new Sk.builtin.method_descriptor(str, { $name: name, $flags, $textsig, $doc, $meth });
    }

    const maketrans = (from, to, remove) => {
      const table = new dict([]), codes = value => [...value].map(ch => new int_(ch.codePointAt(0)));
      if (to === undefined) {
        if (!(from instanceof dict)) throw new TypeError("if you give only one argument to maketrans it must be a dict");
        for (const [key, value] of from.$items()) {
          const isText = key instanceof str;
          if (isText && [...key.v].length !== 1) throw new ValueError("string keys in translate table must be of length 1");
          if (!isText && !(key instanceof int_)) throw new TypeError("keys in translate table must be strings or integers");
          table.mp$ass_subscript(isText ? codes(key.v)[0] : key, value);
        }
        return table;
      }
      const keys = codes(text(from, "maketrans")), values = codes(text(to, "maketrans"));
      if (keys.length !== values.length) throw new ValueError("the first two maketrans arguments must have equal length");
      keys.forEach((key, i) => table.mp$ass_subscript(key, values[i]));
      if (remove !== undefined) codes(text(remove, "maketrans")).forEach(key => table.mp$ass_subscript(key, none));
      return table;
    };
    str.prototype.maketrans = new Sk.builtin.staticmethod(new Sk.builtin.sk_method({
      $name: "maketrans", $meth: maketrans, $flags: { MinArgs: 1, MaxArgs: 3 }, $textsig: null,
      $doc: "Return a translation table usable for str.translate().",
    }, undefined, "builtins"));
  }

  /** Skulpt ignores super().__init__(message) in a student's own exception, and keeps what the exception was made with. */
  function fixExceptions() {
    const { prototype } = Sk.builtin.BaseException;
    prototype.tp$init = prototype.__init__.d$wrapped = function (args, kwargs) {
      Sk.abstr.checkNoKwargs(Sk.abstr.typeName(this), kwargs);
      this.args = new Sk.builtin.tuple(args.slice());
    };
  }

  /** Raise Python's TypeError where Skulpt says that something isn't implemented, or has an error of its own. */
  function fixWrongErrors() {
    const { TypeError, bool, int_, object, str } = Sk.builtin;
    const replaceFormat = (type, format) => {
      const { d$def } = type.prototype.__format__;
      type.prototype.__format__ = new Sk.builtin.method_descriptor(type, {
        ...d$def,
        $meth(spec) {
          return spec instanceof str && spec.v ? format(this, spec) : d$def.$meth.call(this, spec);
        },
      });
    };
    // Any type without a __format__ of its own (Ex: f"{None:.2f}")
    replaceFormat(object, value => {
      throw new TypeError(`unsupported format string passed to ${Sk.abstr.typeName(value)}.__format__`);
    });
    replaceFormat(bool, (value, spec) => Sk.abstr.objectFormat(new int_(value.v ? 1 : 0), spec));

    const { $meth: abs } = Sk.builtins.abs;
    Sk.builtins.abs.$meth = value => {
      if (!value.nb$abs) throw new TypeError(`bad operand type for abs(): '${Sk.abstr.typeName(value)}'`);
      return abs(value);
    };
  }

  /** Add vars() with an object, and strict=True for zip(), and fix exit() and quit(). */
  function fixBuiltins() {
    const { NotImplementedError, SystemExit, TypeError, ValueError, str, zip_ } = Sk.builtin, { chain, isTrue, iterArray } = Sk.misceval;
    const define = (name, $meth, $textsig, $doc) => {
      Sk.builtins[name] = new Sk.builtin.sk_method({ $name: name, $meth, $flags: { MinArgs: 0, MaxArgs: 1 }, $textsig, $doc }, undefined, "builtins");
    };
    // Skulpt turned what these are given into text, so exit(0) printed 0
    for (const name of ["exit", "quit"]) {
      define(name, (code = Sk.builtin.none.none$) => { throw new SystemExit(code); }, "(code=None)", "End the program.");
    }

    const DICT = new str("__dict__");
    define("vars", object => {
      if (object === undefined) throw new NotImplementedError("PyTrail can't run vars() without an argument");
      const found = object.tp$getattr(DICT);
      if (found === undefined) throw new TypeError("vars() argument must have __dict__ attribute");
      return found;
    }, "($module, object, /)", "Return the attributes of an object, as a dictionary.");

    const { tp$call: zip } = zip_;
    zip_.tp$call = function (args, kwargs = []) {
      if (this !== zip_ || !kwargs.length) return zip.call(this, args, kwargs);
      const other = kwargs.find((name, i) => i % 2 === 0 && name !== "strict");
      if (other) throw new TypeError(`zip() got an unexpected keyword argument '${other}'`);
      const zipped = zip.call(this, args);
      if (!args.length || !isTrue(kwargs[1])) return zipped;
      zipped.tp$iternext = function (canSuspend) {
        const values = [];
        let at = 0, ended = false;
        const fail = word => {
          throw new ValueError(`zip() argument ${at} is ${word} than argument${at > 2 ? `s 1-${at - 1}` : " 1"}`);
        };
        const result = chain(iterArray(this.$iters, items => chain(items.tp$iternext(canSuspend), value => {
          at++;
          if (value === undefined && at > 1 && !ended) fail("shorter");
          if (value !== undefined && ended) fail("longer");
          if (value === undefined) ended = true;
          else values.push(value);
        })), () => (ended ? undefined : new Sk.builtin.tuple(values)));
        return canSuspend ? result : Sk.misceval.retryOptionalSuspensionOrThrow(result);
      };
      return zipped;
    };
  }

  /** Python's help(), which Skulpt lacks: the signature and docstring of a function, type, or module. */
  function addHelp() {
    const { func, method, method_descriptor, module, none, property, sk_method, staticmethod, str, type } = Sk.builtin;
    const RULE = "-".repeat(70);
    const textOf = value => (value instanceof str ? value.v : typeof value === "string" ? value : "");
    const indent = (lines, by = "    ") => lines.map(line => (by + line).trimEnd());
    const isPublic = name => !name.startsWith("_") || /^__\w+__$/.test(name);
    const plainName = name => Sk.unfixReserved(name);

    /** The lines of a docstring, without the indentation that all but the first line have in the code. */
    function docLines(doc) {
      const [first, ...rest] = textOf(doc).trimEnd().split("\n");
      const extra = Math.min(...rest.filter(line => line.trim()).map(line => line.search(/\S/)));
      const lines = [first.trimStart(), ...rest.map(line => line.slice(extra).trimEnd())];
      while (lines.length && !lines[0]) lines.shift();
      return lines;
    }

    /** Ex: "(n: int = 1) -> str". The session has the type hints, since Skulpt doesn't keep them. */
    function signatureOf(value) {
      if (!(value instanceof func)) {
        const text = value.$textsig || (value.d$def && value.d$def.$textsig);
        if (!text) return "(...)";
        return text.replace(/\$module(, )?/, "").replace(/\$self(, )?/, value instanceof method_descriptor ? "self$1" : "").replace("(/, ", "(").replace("(/)", "()");
      }
      if (!value.func_code.co_name) return "(...)";   // written in JavaScript
      const found = Sk.pytrail.signature && Sk.pytrail.signature(value);
      if (found) return found;
      const { co_varnames: names = [], $defaults: defaults = [], $kwdefs: more = [], co_kwonlyargcount: keywords = 0 } = value.func_code;
      const count = names.length - keywords, all = [...Array(count - defaults.length), ...defaults, ...more];
      const params = names.map((name, i) => plainName(textOf(name)) + (all[i] ? "=" + Sk.misceval.objectRepr(all[i]) : ""));
      if (value.func_code.co_varargs) params.splice(count, 0, "*args");
      else if (keywords) params.splice(count, 0, "*");
      if (value.func_code.co_kwargs) params.push("**kwargs");
      return `(${params.join(", ")})`;
    }

    /** Where a function that doesn't know its own name is (Ex: time.sleep): its name and module, or undefined. */
    function findNative(value) {
      if (value.$name !== "<native JS>") return undefined;
      for (const [name, { $d }] of Sk.sysmodules.$items()) {
        const key = name.v !== "__main__" && Object.keys($d).find(key => $d[key] === value);
        if (key) return { name: key, module: name.v };
      }
      return undefined;
    }

    function nameOf(value) {
      if (value instanceof type) return plainName(value.prototype.tp$name);
      return plainName((findNative(value) || {}).name || value.$name || value.d$name);
    }

    // A module that starts with _ is the app's own (Ex: open() is in _open)
    function moduleOf(value) {
      const found = value instanceof type ? value.prototype.__module__ : (findNative(value) || {}).module || value.$module;
      return textOf(found).replace(/^_(?!_).*/, "") || "builtins";
    }
    const fullName = (value, from) => (moduleOf(value) === from ? "" : moduleOf(value) + ".") + nameOf(value);
    const describe = (value, note = "", name = nameOf(value)) =>
      [name + signatureOf(value) + note, ...indent(docLines(value.$doc || (value.d$def && value.d$def.$doc)))];

    /** The parts that a class defines, without the hidden ones, as sections: [title, entries], where each entry is lines. */
    function sections(cls, hidden) {
      const found = { Methods: [], "Static methods": [], "Readonly properties": [], "Data and other attributes": [] };
      const builtin = !cls.prototype.hasOwnProperty("__module__");
      for (const key of Object.keys(cls.prototype).sort()) {
        const value = cls.prototype[key], name = plainName(key);
        if (hidden.has(key)) continue;   // a subclass has its own
        if (value instanceof func || value instanceof method_descriptor) {
          if (isPublic(name) && !(builtin && name.startsWith("__"))) found.Methods.push(describe(value, "", name));
        } else if (builtin || !isPublic(name) || /^__\w+__$/.test(name) || !value || !value.ob$type) continue;
        else if (/_descriptor$/.test(Sk.abstr.typeName(value))) continue;   // Ex: tm_hour in time.struct_time
        else if (value instanceof staticmethod) found["Static methods"].push(describe(value.sm$callable, "", name));
        else if (value instanceof property) found["Readonly properties"].push([name, ...indent(docLines(value.prop$get && value.prop$get.$doc))]);
        else found["Data and other attributes"].push([`${name} = ${Sk.misceval.objectRepr(value)}`]);
      }
      Object.keys(cls.prototype).forEach(key => hidden.add(key));
      return Object.entries(found).filter(([, entries]) => entries.length);
    }

    function describeClass(cls) {
      const from = moduleOf(cls), isStudents = cls.prototype.hasOwnProperty("__module__");
      const order = cls.prototype.tp$mro, name = base => (isStudents ? fullName(base, from) : nameOf(base));
      const parts = [];
      const init = isStudents && cls.prototype.__init__;
      if (init instanceof func) parts.push([nameOf(cls) + withoutSelf(signatureOf(init)).replace(/ -> None$/, "")]);
      const doc = docLines(isStudents ? cls.prototype.__doc__ : cls.prototype.tp$doc);
      if (doc.length) parts.push(doc);
      if (order.length > 2) parts.push(["Method resolution order:", ...indent(order.map(name))]);
      const hidden = new Set();
      for (const base of order) {
        if (base !== cls && !base.prototype.hasOwnProperty("__module__")) continue;   // what every class has
        for (const [title, entries] of sections(base, hidden)) {
          const place = base === cls ? "defined here" : `inherited from ${name(base)}`;
          if (parts.at(-1) && parts.at(-1).isEntry) parts.push([RULE, `${title} ${place}:`]);
          else parts.push([`${title} ${place}:`]);
          entries.forEach(entry => parts.push(Object.assign(entry, { isEntry: true })));
        }
      }
      const bases = order.length > 1 ? `(${name(cls.prototype.tp$base)})` : "";
      return [`class ${nameOf(cls)}${bases}`, ...indent(parts.flatMap((part, i) => (i ? ["", ...part] : part)), " |  ")];
    }

    // Ex: "(self, name: str)" to "(name: str)"
    const withoutSelf = text => text.replace(/^\(\w+(, )?/, "(");

    function describeModule(value) {
      const name = textOf(value.$d.__name__);
      const [summary, ...more] = docLines(value.$d.__doc__);
      while (more.length && !more[0]) more.shift();
      const found = { CLASSES: [], FUNCTIONS: [], DATA: [] };
      for (const key of Object.keys(value.$d).sort()) {
        const item = value.$d[key], shown = plainName(key);
        if (shown.startsWith("_") || !item || item instanceof module) continue;
        const isCallable = item instanceof func || item instanceof sk_method;
        if (isCallable || item instanceof type) {
          if (moduleOf(item) !== name) continue;   // one that this module imported
          if (isCallable) found.FUNCTIONS.push(describe(item, "", shown));
          else found.CLASSES.push(describeClass(item));
        } else found.DATA.push(`${shown} = ${Sk.misceval.objectRepr(item)}`);
      }
      const spaced = entries => entries.flatMap((entry, i) => (i ? ["", ...entry] : entry));
      const parts = [["NAME", [name + (summary ? " - " + summary : "")]], ["DESCRIPTION", more],
        ["CLASSES", spaced(found.CLASSES)], ["FUNCTIONS", spaced(found.FUNCTIONS)], ["DATA", found.DATA]];
      return parts.filter(([, lines]) => lines.length).flatMap(([title, lines], i) => [...(i ? [""] : []), title, ...indent(lines)]);
    }

    function helpFor(value) {
      if (value instanceof module) return [`Help on module ${textOf(value.$d.__name__)}:`, "", ...describeModule(value)];
      if (value instanceof type) return [`Help on class ${nameOf(value)} in module ${moduleOf(value)}:`, "", ...describeClass(value)];
      if (value instanceof func) return [`Help on function ${nameOf(value)} in module ${moduleOf(value)}:`, "", ...describe(value)];
      if (value instanceof method) {
        const { im_func: inner, im_self: self } = value;
        const [head, ...doc] = describe(inner);
        return [`Help on method ${nameOf(inner)} in module ${moduleOf(inner)}:`, "",
          `${nameOf(inner)}${withoutSelf(head.slice(nameOf(inner).length))} method of ${fullName(self.ob$type)} instance`, ...doc];
      }
      if (value instanceof method_descriptor) {
        return [`Help on method descriptor ${nameOf(value)}:`, "", ...describe(value, ` unbound ${fullName(value.d$type)} method`)];
      }
      if (value instanceof sk_method) {
        const self = value.$self;
        if (self && !value.$module) return [`Help on built-in function ${nameOf(value)}:`, "", ...describe(value, ` method of ${fullName(self.ob$type)} instance`)];
        return [`Help on built-in function ${nameOf(value)} in module ${moduleOf(value)}:`, "", ...describe(value)];
      }
      const cls = value.ob$type || Sk.builtin.int_;   // Skulpt has plain numbers in a few places (Ex: re.IGNORECASE)
      return [`Help on ${nameOf(cls)}${cls.prototype.hasOwnProperty("__module__") ? ` in module ${moduleOf(cls)}` : ""} object:`, "", ...describeClass(cls)];
    }

    Sk.builtins.help = new sk_method({
      $name: "help",
      $meth(value) {
        let lines;
        if (value === undefined) lines = ["Put a name in the parentheses to see what it does (Ex: help(len))."];
        else if (value instanceof str) {   // a name, as in help("len")
          const found = Object.hasOwn(Sk.builtins, value.v) && Sk.builtins[value.v];
          const imported = found || Sk.sysmodules.quick$lookup(value);
          lines = imported ? helpFor(imported) : [`No Python documentation found for ${Sk.misceval.objectRepr(value)}.`, "Use help(str) for help on the str class."];
        } else lines = helpFor(value);
        Sk.output(lines.join("\n") + (value === undefined ? "\n" : "\n\n"));
        return none.none$;
      },
      $flags: { MinArgs: 0, MaxArgs: 1 },
      $textsig: "($module, request=None, /)",
      $doc: "Show the documentation of a function, type, or module.",
    }, undefined, "builtins");
  }

  /** Apply every fix. Call this only once, since each one wraps part of Skulpt. */
  function fixSkulpt() {
    fixCompiled();
    fixJumps();
    fixGenerators();
    scopeComprehensions();
    removeHints();
    allowSubscripts();
    finishOperators();
    pauseInText();
    fixIds();
    fixEquality();
    fixFloats();
    fixSum();
    fixInts();
    fixLetters();
    addStringMethods();
    fixExceptions();
    fixWrongErrors();
    fixBuiltins();
    addHelp();
  }

  root.fixSkulpt = fixSkulpt;
  if (typeof module !== "undefined" && module.exports) module.exports = fixSkulpt;
})(typeof window !== "undefined" ? window : globalThis);
