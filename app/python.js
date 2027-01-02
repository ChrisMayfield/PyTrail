/* Runs and checks Python code with Skulpt, in the browser or in Node (for the tests). Load it after fixes.js and
 * errors.js, which correct Skulpt, and modules.js, which adds to its library. */
(function (root) {
  "use strict";

  const SKULPT = "https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/";
  // Each file's hash, so that the browser refuses to run one that has changed
  const SKULPT_FILES = {
    "skulpt.min.js": "sha384-xKdsXwmsmIOznHB5nMknv/xlle/iCeNcEabalNUx5oSJIBHdxM1Qfnb50Y/w1zRU",
    "skulpt-stdlib.js": "sha384-b3ccRbwiT8uaTe6Waa6GHLF96Yp3wDxTEVKf885pMqeZUqj4hG2zY3rwMD7WmX1g",
  };
  const TIME_LIMIT = 3000;   // milliseconds
  const MAX_LINES = 500;     // lines of output before a program is stopped
  const MAIN = "<stdin>.py"; // the file name Skulpt gives the program it runs

  let ready = null;

  /** Load Skulpt (in the browser) and add the app's modules to its library. */
  function load() {
    if (ready) return ready;
    const script = name => new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = SKULPT + name;
      tag.integrity = SKULPT_FILES[name];
      tag.crossOrigin = "anonymous";
      tag.onload = resolve;
      tag.onerror = () => reject(new Error("Couldn't load " + name));
      document.head.appendChild(tag);
    });
    const loading = typeof Sk !== "undefined" ? Promise.resolve() : script("skulpt.min.js").then(() => script("skulpt-stdlib.js"));
    ready = loading.then(() => {
      root.addModules();
      Sk.pytrail = { files: {}, output: "" };
      root.fixSkulpt();
      root.fixErrors();
    });
    return ready;
  }

  /** Configure Skulpt for one run. */
  function configure(inputs, files) {
    const queue = inputs.slice();
    let lines = 0;
    Sk.newIds();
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
        if (name.endsWith(".py") && Sk.pytrail.files[name] !== undefined) return Sk.pytrail.files[name];   // not .js, which Skulpt would run
        if (Sk.builtinFiles.files[name] === undefined) throw new Error("File not found: " + name);
        return Sk.builtinFiles.files[name];
      },
      inputfun: () => {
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
      try { message = e.args ? new Sk.builtin.str(e).v : String(e); } catch (x) { message = String(e); }
      // This message also has a line number (Ex: "... after 'for' statement on line 5")
      if (name === "IndentationError") message = message.replace(/ on line (\d+)$/, (_, n) => ` on line ${n - shift}`);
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
  const ARRANGE_HINT = "Each line is fine by itself, so check the order and the indentation, both here and on the line above.";

  /**
   * A hint for a syntax error in an Arrange level, where only the order and the indentation can be wrong. The message is
   * Python's (see explainSyntax() in errors.js), line and code are the student's, and shift is how many lines come first.
   */
  function arrangeHint(message, line, code, shift) {
    const header = message.match(/^expected an indented block after .* on line (\d+)$/);
    if (header) return `Line ${header[1] - shift} ends in a colon, so the line after it must be indented more.`;
    if (message === "unexpected indent") return "This line is indented more than the line above it, which doesn't end in a colon.";
    if (message.startsWith("unindent does not match")) return "This line doesn't line up with any block above it.";
    if (message.startsWith("expected 'except'")) return "The block of a `try` must be followed by an `except` that lines up with the `try`.";
    const outside = message.match(/^'(return|break|continue)' (?:outside|not)/);
    if (outside) return `\`${outside[1]}\` must be indented inside a ${outside[1] === "return" ? "function" : "loop"}.`;
    const first = ((code.split("\n")[line - 1] || "").match(/^\s*(elif|else|except|finally)\b/) || [])[1];
    const opener = { elif: "if", else: "if", except: "try", finally: "try" }[first];
    if (opener) return `\`${first}\` must come right after the block of ${opener === "if" ? "an" : "a"} \`${opener}\`, and line up with the \`${opener}\`.`;
    return ARRANGE_HINT;
  }
  const nameHint = name => (["breakpoint", "bytearray", "compile", "exec"].includes(name)
    ? `PyTrail doesn't have \`${name}()\`.${name === "breakpoint" ? " Use Debug in the IDE instead." : ""}`
    : `Is \`${name}\` spelled the same everywhere, and assigned before this line?`);

  /**
   * Explain an error the way Python names it, followed by a hint in plain language.
   * For a syntax error, the hint takes the place of Python's message. It depends on the code in an Arrange level.
   */
  function explain(error, start, length, arranged = null) {
    let line = error.line;
    if (line !== null) line = line - start + 1;
    const inCode = line !== null && line >= 1 && line <= length;
    const head = `${error.name}${inCode ? ` on line ${line}` : ""}`;
    const at = inCode ? line : null;
    switch (error.name) {
      case "SyntaxError":
      case "IndentationError":
      case "TabError":
        if (error.message.startsWith("PyTrail can't")) return { line: at, text: `${head}: ${error.message}` };
        return { line: at, text: `${head}: Python couldn't understand ${inCode ? "this line" : "your code"}. ${
          arranged !== null && inCode ? arrangeHint(error.message, line, arranged, start - 1) : SYNTAX_HINT}` };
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

  /** Printed output without what doesn't matter: spaces at the ends of lines, and blank lines at the end. */
  const cleanOutput = text => text.replace(/\r/g, "").split("\n").map(line => line.trimEnd()).join("\n").replace(/\n+$/, "");
  const sameOutput = (actual, expected) => cleanOutput(actual) === cleanOutput(expected);

  /** Why printed output doesn't match the expected output (the first wrong line), or "" if it does. */
  function outputMessage(actual, expected, label = "the output") {
    const lines = text => {
      const clean = cleanOutput(text);
      return clean ? clean.split("\n") : [];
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
   * Check a Write, Fill, or Arrange level. Returns {ok, output, message, line, error}:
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
    const arranged = level.type === "arrange" ? code : null;
    const first = await run(given + code, level.input || [], level.files || {});
    if (first.error) {
      const why = explain(first.error, lineCount(given) || 1, length, arranged);   // given ends with a newline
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
        const why = explain(result.error, start, length, arranged);
        return { ok: false, output: first.output, message: why.text, line: why.line, error: result.error.name };
      }
      if (result.exited) {   // which skipped the asserts
        return { ok: false, output: first.output, message: "Your code called `exit()`, so it couldn't be checked. Solve this one without it.", error: "Check" };
      }
    }
    return { ok: true, output: first.output };
  }

  const Py = { load, run, check, sameOutput, boolIf, SYNTAX_HINT, nameHint, exitText };
  root.Py = Py;
  if (typeof module !== "undefined" && module.exports) module.exports = Py;
})(typeof window !== "undefined" ? window : globalThis);
