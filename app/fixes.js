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

  /** Apply every fix. Call this only once, since each one wraps part of Skulpt. */
  function fixSkulpt() {
    fixCompiled();
    scopeComprehensions();
    allowSubscripts();
  }

  root.fixSkulpt = fixSkulpt;
  if (typeof module !== "undefined" && module.exports) module.exports = fixSkulpt;
})(typeof window !== "undefined" ? window : globalThis);
