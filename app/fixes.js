/* Corrects what Skulpt gets wrong about Python, without changing Skulpt itself. python.js calls fixSkulpt() once,
 * after Skulpt loads. */
(function (root) {
  "use strict";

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

  /** Apply every fix. Call this only once, since each one wraps part of Skulpt. */
  function fixSkulpt() {
    fixCompiled();
    scopeComprehensions();
    allowSubscripts();
    fixFloats();
    fixSum();
  }

  root.fixSkulpt = fixSkulpt;
  if (typeof module !== "undefined" && module.exports) module.exports = fixSkulpt;
})(typeof window !== "undefined" ? window : globalThis);
