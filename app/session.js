/* Runs whole programs for the IDE, with a shell that shares their variables. It has no page code, so the
 * tests can run it in Node. Load it after python.js, which loads Skulpt and adds the app's modules to it. */
(function (root) {
  "use strict";

  const Py = root.Py;
  const MAIN = "<main>";       // what Skulpt calls the file being run, whatever its real name is
  const YIELD_MS = 100;        // how often a running program lets the page respond (Ex: to Stop)
  const BLOCKED_MS = 5000;     // how long code may run where Skulpt can't pause it (Ex: inside __str__)
  const MAX_FRAMES = 10;       // lines of a traceback before the middle is left out

  /** Thrown to abandon a program. It never enters the Python code, so an except can't catch it. */
  class Stopped extends Error {}

  /**
   * Make a session, which holds one program's variables at a time.
   *
   * files maps each file's name to its text. The session reads it as programs run, and adds what they write.
   * onOutput(text) gets what is printed, onInput() returns a promise of a line typed for input(), and
   * onFileWrite(name, text) is called after a program writes a file. The tests make blockedMs shorter.
   */
  function createSession({ files = {}, onOutput = () => {}, onInput = () => Promise.resolve(""), onFileWrite = () => {}, blockedMs = BLOCKED_MS } = {}) {
    let main = null;       // the program's module, whose $d holds its global variables
    let running = null;    // { stop } while code is running
    let mainName = null;   // the file being run
    let sources = {};      // the code that is running, by the name it has in a traceback
    let entries = 0;       // how many times the shell has been used since the last run

    const own = path => {
      const name = path.replace(/^\.\//, "");
      return Object.prototype.hasOwnProperty.call(files, name) ? name : null;
    };

    /** Find the code of a module. As in Python, a student's random.py hides the library's. */
    function read(path) {
      const lib = path.match(/^src\/(?:lib|builtin)\/([A-Za-z]\w*)(?:\/__init__)?\.(?:js|py)$/);
      const name = own(path);
      if (name) {
        sources[name] = files[name];
        return files[name];
      }
      if (Sk.builtinFiles.files[path] === undefined || (lib && own(lib[1] + ".py"))) throw new Error("File not found: " + path);
      return Sk.builtinFiles.files[path];
    }

    function configure() {
      Sk.pytrail = { files, output: "", onSave: onFileWrite };
      Sk.configure({
        output: onOutput,
        read,
        inputfun: () => onInput(),
        inputfunTakesPrompt: false,   // the prompt is printed like any other output
        __future__: Sk.python3,
        execLimit: blockedMs,
        yieldLimit: YIELD_MS,
      });
    }

    /**
     * Run Python code to the end, waiting whenever it pauses. Skulpt pauses by returning a Suspension: for a
     * promise (from input() or sleep()), or every YIELD_MS. Each time, the clock for blockedMs starts over,
     * so it applies only to code that can't pause, and couldn't be stopped.
     */
    async function drive(start, stopped) {
      const begin = () => { Sk.execStart = Sk.lastYield = new Date(); };
      begin();
      let result = start();
      while (result instanceof Sk.misceval.Suspension) {
        const { data } = result;
        if (data.promise) {
          await Promise.race([data.promise.then(value => { data.result = value; }, e => { data.error = e; }), stopped]);
        } else {
          await Promise.race([new Promise(resolve => Sk.global.setImmediate(resolve)), stopped]);
        }
        begin();
        result = result.resume();
      }
      return result;
    }

    /** Call work(drive) with a way to stop it. Returns { status, error }; status is "ok", "error", or "stopped". */
    async function guard(work) {
      if (running) throw new Error("A program is already running.");
      let stop;
      const stopped = new Promise((_, reject) => { stop = () => reject(new Stopped()); });
      stopped.catch(() => { /* stopped between pauses; the next one notices */ });
      running = { stop };
      try {
        try {
          await Py.load();
        } catch (e) {
          return { status: "error", error: { name: "Error", message: "Python couldn't be loaded", frames: [],
            hint: "Check your internet connection, and then reload the page." } };
        }
        await work(start => drive(start, stopped));
        return { status: "ok", error: null };
      } catch (e) {
        if (e instanceof Stopped) return { status: "stopped", error: null };
        if (e.tp$name === "SystemExit") {
          const why = e.args && e.args.v[0];
          if (why instanceof Sk.builtin.str && why.v) onOutput(why.v + "\n");
          return { status: "ok", error: null };
        }
        return { status: "error", error: describe(e) };
      } finally {
        running = null;
      }
    }

    /** Skulpt's record of the main module, which exists even if the program crashed or was stopped. */
    const mainModule = () => Sk.sysmodules.quick$lookup(new Sk.builtin.str("__main__")) || null;

    async function startMain(code, drive) {
      main = null;
      configure();
      await installBuiltins(drive);
      try {
        await drive(() => Sk.importMainWithBody(MAIN, false, code, true));
      } finally {
        main = mainModule();
      }
    }

    /** Run one of the files, starting over with no variables. */
    function run(name) {
      sources = { [MAIN]: files[name] };
      mainName = name;
      entries = 0;
      return guard(drive => startMain(files[name], drive));
    }

    /** Whether code is an expression, whose value the shell shows. */
    function isExpression(code) {
      if (!code.replace(/#.*/g, "").trim()) return false;
      try {
        Sk.compile(`(${code}\n)`, "<test>.py", "exec", true);
        return true;
      } catch (e) {
        return false;
      }
    }

    /** Run code typed in the shell, using the program's variables. The value of an expression is printed. */
    function shell(code) {
      return guard(async drive => {
        if (!main) await startMain("", drive);
        const file = `<shell-${++entries}>`;
        sources[file] = code;
        const VALUE = "__shell_value__";
        const shows = isExpression(code);
        const compiled = Sk.compile(shows ? `${VALUE} = (${code}\n)` : code + "\n", file + ".py", "exec", true);
        const module = Sk.global.eval(`(function () { ${compiled.code}\nreturn ${compiled.funcname}; })()`);
        const vars = main.$d, before = vars.__file__;
        try {
          await drive(() => module(vars));
          const value = vars[VALUE];
          if (shows && value !== Sk.builtin.none.none$) {
            const text = await drive(() => Sk.misceval.callsimOrSuspendArray(Sk.builtins.repr, [value]));
            onOutput(text.v + "\n");
          }
        } finally {
          delete vars[VALUE];
          vars.__file__ = before;
        }
      });
    }

    /** Abandon the code that is running, if any. Its variables are kept. */
    function stop() {
      if (running) running.stop();
    }

    /** The name and code of a file in one of Skulpt's tracebacks, or null for the app's and Skulpt's own files. */
    function source(filename) {
      const name = filename.replace(/^\.\//, "").replace(/\.py$/, "");
      if (name === MAIN) return { file: mainName, code: sources[MAIN] || "" };
      if (/^<shell-\d+>$/.test(name)) return { file: null, code: sources[name] || "" };
      return sources[name + ".py"] === undefined ? null : { file: name + ".py", code: sources[name + ".py"] };
    }

    /**
     * Describe a Python error: { name, message, frames, hint }. The frames go from the outermost call to the
     * line with the error, as in Python: { file, line, text }, where file is null for the shell. In a long
     * traceback (Ex: from endless recursion), one frame is { omitted: count } instead.
     */
    function describe(e) {
      const name = e.tp$name || "Error";
      const frames = (e.traceback || []).map(({ filename, lineno }) => {
        const found = source(filename);
        return found && { file: found.file, line: lineno, text: (found.code.split("\n")[lineno - 1] || "").trim() };
      }).filter(Boolean).reverse();
      const omitted = frames.length - MAX_FRAMES;
      if (omitted > 0) frames.splice(MAX_FRAMES / 2, omitted, { omitted });
      const message = errorMessage(name, e);
      return { name, message, frames, hint: hint(name, message) };
    }

    /** Forget the program's variables. */
    function reset() {
      main = null;
    }

    return { run, shell, stop, reset, isRunning: () => running !== null };
  }

  /** An error's message in Python's words, where Skulpt's are different. */
  function errorMessage(name, e) {
    const args = e.args instanceof Sk.builtin.tuple ? e.args.v : [];
    const repr = value => Sk.misceval.objectRepr(value);
    let text;
    if (!args.length) text = e.args ? "" : String(e.message || e);
    else if (args.length > 1) text = `(${args.map(repr).join(", ")})`;
    else text = name === "KeyError" ? repr(args[0]) : new Sk.builtin.str(args[0]).v;
    if (name === "SyntaxError" && text === "bad input") return "invalid syntax";
    if (name === "ZeroDivisionError") return "division by zero";
    if (name === "RecursionError") return "maximum recursion depth exceeded";
    return text;
  }

  /** What to look for, in plain language, or "" if the message says enough. */
  function hint(name, message) {
    const missing = message.match(/^name '(\w+)' is not defined/);
    if (missing) return Py.nameHint(missing[1]);
    switch (name) {
      case "SyntaxError":
      case "IndentationError":
        if (message.startsWith("Not implemented")) return "PyTrail can't run this part of Python.";
        return `Python couldn't understand this line. ${Py.SYNTAX_HINT}`;
      case "RecursionError":
        return "A function kept calling itself. Does it have a base case, and does each call get closer to it?";
      case "ImportError":
        return message.startsWith("No module named")
          ? "Is the name spelled correctly? PyTrail has only some of Python's modules, and your own files must be in the same workspace."
          : "";
      case "NotImplementedError":
      case "SuspensionError":
      case "ExternalError":
        return "PyTrail may not be able to run this part of Python.";
      case "TimeLimitError":
        return `Your code was busy for too long in a place where Stop can't reach it. Is there a loop that never ends?`;
      default:
        return "";
    }
  }

  let installed = null;

  /** Make the app's open() and the errors that Skulpt lacks built in, so that imported files have them too. */
  async function installBuiltins(drive) {
    if (!installed) {
      await drive(() => Sk.importMainWithBody("<setup>", false, "import _open", true));
      installed = Sk.sysmodules.quick$lookup(new Sk.builtin.str("_open")).$d;
    }
    Sk.builtins.open = installed.open;
    Sk.builtins.FileNotFoundError = installed.FileNotFoundError;
    Sk.builtins.OSError = Sk.builtins.IOError;
    Sk.builtins.ModuleNotFoundError = Sk.builtins.ImportError;
  }

  root.createSession = createSession;
  if (typeof module !== "undefined" && module.exports) module.exports = createSession;
})(typeof window !== "undefined" ? window : globalThis);
