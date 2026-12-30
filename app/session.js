/* Runs whole programs for the IDE, with a shell that shares their variables. It has no page code, so the
 * tests can run it in Node. Load it after python.js, which loads Skulpt with the app's fixes and modules. */
(function (root) {
  "use strict";

  const Py = root.Py;
  const MAIN = "<main>";       // what Skulpt calls the file being run, whatever its real name is
  const YIELD_MS = 100;        // how often a running program lets the page respond (Ex: to Stop)
  const BLOCKED_MS = 5000;     // how long code may run where Skulpt can't pause it (Ex: inside __eq__)
  const MAX_VALUE = 200;       // characters shown of a variable's value
  const MAX_PRINTED = 10000;   // characters shown of what a test prints
  const MAX_CAPTURED = 100000; // characters kept while it runs, which capsys can use
  const MAX_FRAMES = 10;       // lines of a traceback before the middle is left out

  // The types of two pauses that addDebugging() adds: at the top of a loop, and when a function is about to return
  const LOOP = "PyTrail.loop", RETURN = "PyTrail.return";

  /** Thrown to abandon a program. It never enters the Python code, so an except can't catch it. */
  class Stopped extends Error {}

  /** Thrown like Stopped, when a program asks for more input than its example has. */
  class NoInput extends Error {}

  /**
   * Make a session, which holds one program's variables at a time.
   *
   * files maps each file's name to its text. The session reads it as programs run, and adds what they write.
   * onOutput(text) gets what is printed, onInput() returns a promise of a line typed for input(),
   * onFileWrite(name) is called after a program writes a file, and onWait() is called when it starts to wait for
   * input() or sleep(), when globals() has its names so far. The tests make blockedMs shorter.
   */
  function createSession({ files = {}, onOutput = () => {}, onInput = () => Promise.resolve(""), onFileWrite = () => {}, onWait = () => {}, blockedMs = BLOCKED_MS } = {}) {
    let main = null;       // the program's module, whose $d holds its global variables
    let running = null;    // { stop, stopped } while code is running; stopped is a promise that stop() rejects
    let mainName = null;   // the file being run
    let argv = [""];       // sys.argv, which is this in Python's own shell
    let sources = {};      // the code that is running, by the name it has in a traceback
    let testing = null;    // { printed, isLive, isCaptured } while tests are running; see configure()
    let example = null;    // { shown, inputs, isOut } while a program runs with an example; see examples()
    let isFresh = true;    // whether the next code starts with no variables, and so with new ids
    let entries = 0;       // how many times the shell has been used since the last run
    let debugging = null;  // during debug(); see pause()
    let frame = null;      // the innermost call of a program that is paused, as Skulpt saved it
    let returned = null;   // { value, isImplicit } if it is paused because that call is about to return
    let replying = false;  // whether the shell is running code while the program is paused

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

    /** What the current test has printed so far, for capsys, and then forget it. */
    function takePrinted() {
      const { printed } = testing;
      testing.printed = "";
      return printed;
    }

    /** Keep everything that the current test prints, even what is also shown in the shell, for capsys. */
    function capture() {
      testing.isCaptured = true;
    }

    /** Set up Skulpt for the next code. In Sk.pytrail, addDebugging() uses isStudents, skipped, and functions. */
    function configure() {
      Sk.pytrail = { files, output: "", onSave: onFileWrite, signature: signatureText, skipped: new Set(), functions: [], takePrinted, capture };
      if (isFresh) Sk.newIds();
      isFresh = false;
      if (debugging) Sk.pytrail.isStudents = filename => Boolean((source(filename) || {}).file);
      Sk.configure({
        output: text => {
          if (example) {
            if (example.shown.length < example.room) example.shown += text;
            return;
          }
          if (testing && (!testing.isLive || testing.isCaptured)) {
            testing.printed += text;
            if (testing.printed.length > MAX_CAPTURED) testing.printed = testing.printed.slice(-MAX_CAPTURED / 2);
          }
          if (!testing || testing.isLive) onOutput(text);
        },
        read,
        inputfun: () => {
          if (example) {
            example.isOut = example.inputs.length === 0;
            if (example.isOut) return new Promise(() => {});   // drive() ends the program
            const line = example.inputs.shift();
            example.shown += line + "\n";   // as if it was typed in the shell
            return Promise.resolve(line);
          }
          if (testing && !testing.isLive) {   // show the prompt, and from now on, whatever else this test prints
            onOutput(testing.printed.slice(-MAX_PRINTED));
            testing.isLive = true;
            if (!testing.isCaptured) testing.printed = "";
          }
          return onInput();
        },
        inputfunTakesPrompt: false,   // the prompt is printed like any other output
        __future__: Sk.python3,
        execLimit: blockedMs,
        yieldLimit: YIELD_MS,
        breakpoints: debugging ? atLine : never,
        sysargv: argv,
      });
    }

    /**
     * Run Python code to the end, waiting whenever it pauses. Skulpt pauses by returning a Suspension: for a
     * promise (from input() or sleep()), or every YIELD_MS. Each time, the clock for blockedMs starts over,
     * so it applies only to code that can't pause, and couldn't be stopped. When debugging, Skulpt also pauses
     * before each line.
     */
    async function drive(start) {
      const { stopped } = running;
      const begin = () => { Sk.execStart = Sk.lastYield = new Date(); };
      begin();
      let result = start();
      while (result instanceof Sk.misceval.Suspension) {
        const { data } = result;
        if (["Sk.debug", "Sk.delay", LOOP, RETURN].includes(data.type)) {
          const step = debugging && pause(result);
          if (step) await Promise.race([step, stopped]);
        } else if (data.promise) {
          if (example && example.isOut) throw new NoInput();
          if (!main && !testing) main = mainModule();
          onWait();
          await Promise.race([data.promise.then(value => { data.result = value; }, e => { data.error = e; }), stopped]);
        } else {
          await rest();
        }
        begin();
        result = result.resume();
      }
      return result;
    }

    /** Let the page respond, such as to a click on Stop. */
    const rest = () => Promise.race([new Promise(resolve => Sk.global.setImmediate(resolve)), running.stopped]);

    /** Call work(drive). Returns { status, error }; status is "ok", "error", or "stopped". */
    async function attempt(work) {
      try {
        await work(drive);
        return { status: "ok", error: null };
      } catch (e) {
        if (e instanceof Stopped) return { status: "stopped", error: null };
        const text = Py.exitText(e);
        if (text !== null) {
          if (text) onOutput(text);
          return { status: "ok", error: null };
        }
        return { status: "error", error: describe(e) };
      }
    }

    /** Load Python if necessary, and then attempt(work) with a way to stop it. */
    async function guard(work) {
      if (running) throw new Error("A program is already running.");
      let stop;
      const stopped = new Promise((_, reject) => { stop = () => reject(new Stopped()); });
      stopped.catch(() => { /* stopped between pauses; the next one notices */ });
      running = { stop, stopped };
      try {
        try {
          await Promise.race([Py.load(), stopped]);   // it may take a long time, or never finish
        } catch (e) {
          if (e instanceof Stopped) return { status: "stopped", error: null };
          return { status: "error", error: { name: "Error", message: "Python couldn't be loaded", frames: [],
            hint: "Check your internet connection, and then reload the page." } };
        }
        return await attempt(work);
      } finally {
        saveOpenFiles();
        running = null;
      }
    }

    /** Save what the code wrote to files that it didn't close, as Python does when a program ends. */
    function saveOpenFiles() {
      if (!installed) return;
      Sk.execStart = Sk.lastYield = new Date();
      Sk.misceval.callsimArray(installed.save_all);
    }

    /** Skulpt's record of the main module, which exists even if the program crashed or was stopped. */
    const mainModule = () => findModule("__main__");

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

    function startOver(name, args = []) {
      sources = { [MAIN]: files[name] };
      mainName = name;
      argv = [name, ...args];
      entries = 0;
      isFresh = true;
    }

    /** Run one of the files, starting over with no variables. The args are strings, for sys.argv. */
    function run(name, args) {
      startOver(name, args);
      return guard(drive => startMain(files[name], drive));
    }

    /**
     * Run one of the files, starting over with no variables, and pause before each line of the student's code, and when
     * a function is about to return (see locals()). Each time, onPause({ file, line, call }) is called, and the program
     * waits for step() or stop(). Each call of a function has its own number, call, which is null outside of a function.
     */
    function debug(name, onPause, args) {
      startOver(name, args);
      return guard(async drive => {
        debugging = { onPause, last: "", resume: null, calls: new WeakMap(), count: 0 };
        try {
          await startMain(files[name], drive);
        } finally {
          debugging = frame = returned = null;
          Sk.breakpoints = never;   // the shell may call functions that were compiled to pause
        }
      });
    }

    /**
     * Pause a program that Skulpt suspended before a line. Returns a promise that is resolved by step(), or null to
     * keep going. The top of a loop is shown again before each pass, but not before the first, when it was just shown.
     */
    function pause(suspension) {
      const { data } = suspension, isLoop = data.type === LOOP;
      if (data.type === "Sk.delay") return null;   // too late in a loop; see addDebugging()
      const calls = [];   // from the outermost call to the innermost
      for (let part = suspension; part; part = part.child) if (part.$filename) calls.push(part);
      const inner = calls.at(-1), { $filename, $lineno, $colno } = inner;
      const place = [calls.length, $filename, $lineno, $colno].join();
      if (isLoop && (data.isFirst || place === debugging.last)) {
        debugging.last = "";   // show the next pass, even if there was nothing to show in this one
        return null;
      }
      debugging.last = isLoop ? "" : place;
      // Skulpt has one $loc object for each call, even if the function calls itself
      if (!debugging.calls.has(inner.$loc)) debugging.calls.set(inner.$loc, { id: ++debugging.count });
      const call = debugging.calls.get(inner.$loc);
      returned = data.type === RETURN ? data : null;
      // With no return statement, a function ends at whichever line was the last to run
      if (!returned || !returned.isImplicit) call.line = $lineno;
      main = mainModule();
      frame = inner;
      Sk.breakpoints = never;
      const step = new Promise(resolve => { debugging.resume = resolve; });
      debugging.onPause({ file: source($filename).file, line: call.line || $lineno, call: inFunction() ? call.id : null });
      return step;
    }

    /** Continue a paused program until the next line. */
    function step() {
      if (!frame || replying) return;
      frame = returned = null;
      Sk.breakpoints = atLine;
      debugging.resume();
    }

    const inFunction = () => frame !== null && frame.$loc !== frame.$gbl;

    /**
     * The objects that hold a paused function's variables. Skulpt puts one that an inner function uses in $cell, or in
     * $free inside of that function. The rest are in $tmps, or for a generator, in $loc.
     */
    const places = () => [frame.$cell, frame.$tmps, frame.$tmps.$free, frame.$loc].filter(Boolean);

    /**
     * A paused function's variables, for shell code to use as if they were a module's: its local variables, and then
     * the globals of its file. As in Python, a new name is local, unless the function or the code has a global statement
     * for it. It goes in $loc, which lasts as long as the call.
     */
    function frameVariables(code) {
      const all = places(), { $loc, $gbl, $filename, $lineno } = frame;
      const typed = [...code.matchAll(/(?:^|;)[ \t]*global[ \t]+([\w, \t]+)/gm)].flatMap(([, names]) => names.split(",").map(name => name.trim()));
      const inside = Sk.pytrail.functions.filter(({ filename, first, last }) => filename === $filename && first <= $lineno && $lineno <= last);
      const declared = new Set([...typed, ...(inside.length ? inside.at(-1).globals : [])]);   // the last is the innermost
      const isGlobal = key => typeof key === "string" && declared.has(plainName(key));
      const holder = key => (isGlobal(key) ? undefined : all.find(vars => Object.hasOwn(vars, key) && vars[key] !== undefined));
      return new Proxy($gbl, {
        get: (_, key) => (holder(key) || $gbl)[key],
        has: (_, key) => Boolean(holder(key)) || key in $gbl,
        set(_, key, value) {
          (isGlobal(key) ? $gbl : holder(key) || all.find(vars => Object.hasOwn(vars, key)) || $loc)[key] = value;
          return true;
        },
        deleteProperty(_, key) {
          const vars = holder(key);
          if (vars) vars[key] = undefined;
          else if (isGlobal(key)) delete $gbl[key];
          return true;
        },
      });
    }

    /**
     * Run the tests in one of the files, starting over with no variables, the way pytest does: import the file
     * (so its __name__ isn't "__main__"), and then call each function whose name starts with test, and each such
     * method of a class whose name starts with Test. onTest gets { name, error, printed } after each one, where
     * error is null if it passed, and printed is what hasn't been shown. Any error fails the test, and the rest still
     * run. If the file itself has an error, no tests run, and onTest gets the file's name and loading: true. The
     * result's count is how many tests there were.
     */
    async function test(name, onTest) {
      startOver(name);
      let count = 0;
      const result = await guard(async drive => {
        main = null;
        configure();
        await installBuiltins(drive);
        testing = { printed: "", isLive: false };
        const moduleName = name.replace(/\.py$/, "");
        await drive(() => Sk.importMainWithBody("<setup>", false, "", true));
        const failure = e => {
          if (e instanceof Stopped) throw e;
          const error = describe(e);
          return error.name === "AssertionError" ? Object.assign(error, comparison()) : error;
        };
        let broken = null;
        rewriting = true;
        helpers.seen.v.length = 0;
        try {
          await drive(() => Sk.importModuleInternal_(MAIN, false, moduleName, files[name], undefined, false, true));
        } catch (e) {
          broken = failure(e);
        } finally {
          rewriting = false;
          main = findModule(moduleName);
          if (testing.printed) onOutput(testing.printed.slice(-MAX_PRINTED));
        }
        if (broken) {
          onTest({ name, error: broken, printed: "", loading: true });
          return;
        }
        const call = (func, ...args) => drive(() => Sk.misceval.callsimOrSuspendArray(func, args));
        const cases = [];
        const add = async (title, helper, ...args) => {
          try {
            for (const { v: [label, start] } of (await call(helper, ...args)).v) cases.push([title + label.v, start]);
          } catch (e) {
            cases.push([title, null, failure(e)]);   // Ex: parametrize has the wrong number of values
          }
        };
        for (const [key, value] of Object.entries(main.$d)) {
          if (key.startsWith("test") && value instanceof Sk.builtin.func) await add(key, helpers.cases, value);
          if (key.startsWith("Test") && value instanceof Sk.builtin.type) {
            for (const method of Object.keys(value.prototype).filter(k => k.startsWith("test"))) {
              await add(`${key}::${method}`, helpers.method_cases, value, new Sk.builtin.str(method));
            }
          }
        }
        let rested = Date.now();
        for (const [title, start, problem] of cases) {
          if (Date.now() - rested >= YIELD_MS) {   // drive() does this only within a test
            await rest();
            rested = Date.now();
          }
          testing = { printed: "", isLive: false };
          helpers.seen.v.length = 0;
          let error = problem || null;
          try {
            if (!problem) await call(start);
          } catch (e) {
            error = failure(e);
            if (!error.frames.length && error.name === "TypeError") {
              error.hint = "Can this test be called without arguments? PyTrail has parametrize, but the only one of pytest's fixtures is capsys.";
            }
          }
          count++;
          onTest({ name: title, error, printed: testing.isLive ? "" : testing.printed.slice(-MAX_PRINTED) });
        }
      });
      testing = null;
      return { ...result, count };
    }

    /**
     * Run one of the files once for each of its examples (see parseExamples()), starting over with no variables each
     * time. onTest gets { name, error, difference } after each one. If the program crashed, error describes it. If what
     * the shell would show isn't the same as in the example, difference is from compareOutput(). The result's count is
     * how many examples there were.
     */
    async function examples(name, text, onTest) {
      startOver(name);
      const list = parseExamples(text);
      const result = await guard(async drive => {
        for (const { title, lines, start, inputs } of list) {
          await rest();
          example = { shown: "", inputs: [...inputs], isOut: false, room: lines.join("\n").length + MAX_PRINTED };
          let error = null;
          try {
            await startMain(files[name], drive);
          } catch (e) {
            if (e instanceof Stopped) throw e;
            const left = Py.exitText(e);
            if (left) example.shown += left;
            else if (left === null && !(e instanceof NoInput)) error = describe(e);
          }
          saveOpenFiles();
          onTest({ name: title, error, difference: error ? null : compareOutput(lines, start, inputs.length, example) });
        }
      });
      example = null;
      return { ...result, count: list.length };
    }

    /** What the assert statement that just failed compared (Ex: "assert 6 == 8"), and a hint about it. */
    function comparison() {
      const parts = helpers.seen.v, [left, op, right] = parts;
      const none = Sk.builtin.none.none$;
      let compared = "";
      quietly(() => {
        if (parts.length === 2) compared = `assert not ${preview(op)}`;
        else if (op) compared = `assert ${preview(left)} ${op.v} ${preview(right)}`;
        else if (left) compared = `assert ${preview(left)}`;
      });
      return { compared, hint: parts.length !== 2 && left === none && right !== none ? "The value is `None`. Is a return statement missing?" : "" };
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

    /** Run code typed in the shell, given the variables it uses. The value of an expression is printed. */
    async function runTyped(code, vars, drive) {
      const file = `<shell-${++entries}>`;
      sources[file] = code;
      const VALUE = "__shell_value__";
      const shows = isExpression(code);
      const compiled = Sk.compile(shows ? `${VALUE} = (${code}\n)` : code + "\n", file + ".py", "exec", true);
      const module = Sk.global.eval(`(function () { ${compiled.code}\nreturn ${compiled.funcname}; })()`);
      const before = vars.__file__;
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
    }

    /**
     * Run code typed in the shell, using the program's variables. If the program is paused, those are the ones that
     * its current line can use, and it stays paused.
     */
    async function shell(code) {
      if (frame && !replying) {
        const vars = inFunction() ? frameVariables(code) : frame.$gbl;
        replying = true;
        try {
          return await attempt(drive => runTyped(code, vars, drive));
        } finally {
          replying = false;
        }
      }
      return guard(async drive => {
        if (!main) await startMain("", drive);
        await runTyped(code, main.$d, drive);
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
      return { name, message, frames, hint: hint(name, message, frames) };
    }

    /** The [name, code] of the shell's commands and of the file whose globals are shown. */
    function currentSources() {
      const paused = frame ? source(frame.$filename).file : mainName;
      return Object.entries(sources).filter(([file]) => file.startsWith("<shell-") || file === (paused === mainName ? MAIN : paused));
    }

    /** The names brought in by "from ... import" in the program or the shell: [name, module, its name there]. */
    function importedNames() {
      const found = [];
      for (const [, code] of currentSources()) {
        for (const [, module, list] of code.matchAll(/^[ \t]*from[ \t]+([\w.]+)[ \t]+import[ \t]+(\([^)]*\)|[^\n#;]+)/gm)) {
          for (const item of list.replace(/#.*/g, "").replace(/[()]/g, "").split(",")) {
            const [there, as, name] = item.trim().split(/\s+/);
            if (there === "*") found.push(...Object.keys(moduleVars(module)).map(key => [plainName(key), module, plainName(key)]));
            else if (there) found.push([as === "as" ? name : there, module, there]);
          }
        }
      }
      return found;
    }

    /**
     * A function's signature, for help(), or null if it isn't in the student's code. This looks in the file that has its
     * module's name, or else in the program and the shell.
     */
    function signatureText(func) {
      const file = Sk.ffi.remapToJs(func.$module) + ".py";
      const places = Object.keys(sources).filter(name => name === file).concat(Object.keys(sources).filter(name => name.startsWith("<")).reverse());
      const headers = places.flatMap(name => [...functionHeaders(sources[name])].reverse());
      const header = findHeader(func, headers);
      return header ? header.signature.map(([text]) => text).join("") : null;
    }

    /**
     * The names in an object, in the order they were created: variables: { name, value, type },
     * functions: { name, signature }, classes: { name }, and imported: { name, note }, where the note says where
     * it's from if the name doesn't.
     */
    function describeNames(vars) {
      const result = { variables: [], functions: [], classes: [], imported: [] };
      const imports = importedNames();
      const headers = currentSources().flatMap(([, code]) => functionHeaders(code)).reverse();
      quietly(() => {
        for (const [key, value] of Object.entries(vars)) {
          const name = plainName(key);
          if (/^__.*__$/.test(name) || name.includes("$") || value === undefined) continue;
          // An imported name that was assigned something else since then is a variable
          const from = imports.find(([as, module, there]) => {
            const vars = moduleVars(module);
            return as === name && (vars[there] === value || vars[Sk.fixReserved(there)] === value);
          });
          if (value instanceof Sk.builtin.module) {
            const real = String(Sk.ffi.remapToJs(value.$d.__name__));
            result.imported.push({ name, note: real === name ? "" : real });
          } else if (from) result.imported.push({ name, note: `from ${from[1]}` });
          else if (value instanceof Sk.builtin.func) result.functions.push({ name, signature: signature(value, headers) });
          else if (value instanceof Sk.builtin.type && !Object.values(Sk.builtins).includes(value)) result.classes.push({ name });
          else result.variables.push({ name, ...describeValue(value) });
        }
      });
      return result;
    }

    /** The program's global names, or those of the file where it is paused. Null if nothing has run. */
    function globals() {
      return main && describeNames(frame ? frame.$gbl : main.$d);
    }

    /**
     * The local names of the function where the program is paused, or null if it isn't in one. If it is about to return,
     * returned is { value, type, isImplicit }, where isImplicit means that it had no return statement.
     */
    function locals() {
      if (!inFunction()) return null;
      const vars = {};
      for (const place of places().reverse()) {
        for (const [key, value] of Object.entries(place)) if (value !== undefined && !key.startsWith("$")) vars[key] = value;
      }
      const names = describeNames(vars);
      if (returned) quietly(() => { names.returned = { ...describeValue(returned.value), isImplicit: returned.isImplicit }; });
      return names;
    }

    /** Forget the program's variables. */
    function reset() {
      argv = [""];
      isFresh = true;
      main = null;
    }

    return { run, test, examples, debug, step, shell, stop, reset, globals, locals, isRunning: () => running !== null, isPaused: () => frame !== null };
  }

  /**
   * Read a file of examples, which look like the shell when a program runs, except that what the user types is in double
   * brackets, at the end of a line (Ex: "Miles: [[120]]"). Each one starts with a title (Ex: "# A short trip"). Returns a
   * list of { title, lines, start, inputs }, where lines are what the shell should show, without the brackets, and start is
   * where the first of them is in the file, counting from 1.
   */
  function parseExamples(text) {
    const list = [];
    text.split(/\r?\n/).forEach((line, i) => {
      const title = line.match(/^# +(\S.*)$/);
      if (title || (!list.length && line.trim())) list.push({ title: title ? title[1].trim() : "Example", lines: [], start: title ? i + 2 : i + 1, inputs: [] });
      if (title || !list.length) return;
      const example = list[list.length - 1], typed = line.match(/^(.*?)\[\[(.*)\]\]\s*$/);
      if (typed) example.inputs.push(typed[2]);
      example.lines.push(typed ? typed[1] + typed[2] : line);
    });
    for (const example of list) example.lines = trimLines(example.lines);
    return list.filter(({ lines }) => lines.length);   // a title with nothing under it is only a comment
  }

  /** Remove the spaces at the end of each line, and the blank lines at the end. */
  function trimLines(lines) {
    lines = lines.map(line => line.trimEnd());
    while (lines.length && !lines[lines.length - 1]) lines.pop();
    return lines;
  }

  /**
   * Compare what a program showed with its example. Returns null if they are the same, or else { line, expected, found,
   * reason } about the first line that is different. The line is where it is in the file of examples, or the example's last
   * line if the program did something after that. Either text is null if there is no such line, and both are if the only
   * problem is that the program asked for too much input. The reason is empty if the two texts say enough.
   */
  function compareOutput(expected, start, inputCount, { shown, inputs, isOut }) {
    const all = shown.split("\n");
    if (isOut) all.pop();   // the prompt that nothing was typed for
    const found = trimLines(all), size = isOut ? found.length : Math.max(expected.length, found.length);
    const lines = n => `${n} ${n === 1 ? "line" : "lines"} of input`, last = start + expected.length - 1;
    for (let i = 0; i < size; i++) {
      const [want = null, got = null] = [expected[i], found[i]];
      if (want === got) continue;
      let reason = "";
      if (!isOut && inputs.length) reason = `The example has ${lines(inputCount)}, but the program used only ${inputCount - inputs.length}.`;
      else if (want === null) reason = "The program printed more than the example has.";
      else if (got !== null && want.replace(/\s/g, "") === got.replace(/\s/g, "")) reason = "Only the spaces are different.";
      else if (got !== null && want.toLowerCase() === got.toLowerCase()) reason = "Only the uppercase and lowercase letters are different.";
      return { line: Math.min(start + i, last), expected: want, found: got, reason };
    }
    if (!isOut) return null;
    return { line: last, expected: null, found: null, reason: `The program asked for more input than the example has, which is ${lines(inputCount)}.` };
  }

  /** Whether to pause before a line, for Sk.breakpoints. Skulpt pauses before every line unless this is set. */
  const never = () => false;
  const atLine = (filename, line, column) => !Sk.pytrail.skipped.has([filename, line, column].join());

  /** A module that has been imported, or null. */
  const findModule = name => Sk.sysmodules.quick$lookup(new Sk.builtin.str(name)) || null;
  const moduleVars = name => (findModule(name) || { $d: {} }).$d;

  /** A name as the student wrote it. Skulpt changes some, such as name, which JavaScript uses. */
  const plainName = key => Sk.unfixReserved(key);

  /** Run code that may call a student's __repr__, without its output, and without letting it run for long. */
  function quietly(work) {
    const { output, execLimit, breakpoints } = Sk;
    Sk.breakpoints = never;
    Sk.output = () => {};
    Sk.execLimit = 200;
    Sk.execStart = Sk.lastYield = new Date();
    try {
      work();
    } finally {
      Sk.output = output;
      Sk.execLimit = execLimit;
      Sk.breakpoints = breakpoints;
    }
  }

  /** The repr of a value, or the start of it if it's long. A huge list is cut short before all of it is used. */
  function preview(value, room = MAX_VALUE, depth = 0) {
    const kind = value.ob$type;
    let text;
    if (kind === Sk.builtin.list || kind === Sk.builtin.tuple) {
      const [open, close] = kind === Sk.builtin.list ? "[]" : "()";
      if (depth > 5) return `${open}...${close}`;   // a list may contain itself
      text = open;
      for (let i = 0; i < value.v.length && text.length <= room; i++) text += (i ? ", " : "") + preview(value.v[i], room - text.length, depth + 1);
      if (text.length <= room) text += (kind === Sk.builtin.tuple && value.v.length === 1 ? "," : "") + close;
    } else if (kind === Sk.builtin.str) {
      text = Sk.misceval.objectRepr(value.v.length > room ? new Sk.builtin.str(value.v.slice(0, room + 1)) : value);
    } else {
      const size = [Sk.builtin.dict, Sk.builtin.set].includes(kind) ? value.sq$length() : 0;
      if (size > MAX_VALUE) return `{… ${size} items …}`;
      try {
        text = Sk.misceval.objectRepr(value);
      } catch (e) {
        text = `<${Sk.abstr.typeName(value)} object>`;   // its __repr__ failed
      }
    }
    return text.length > room ? text.slice(0, room) + "…" : text;
  }

  const describeValue = value => ({ value: preview(value), type: value === Sk.builtin.none.none$ ? "None" : Sk.abstr.typeName(value) });

  // Python's tokens: a comment, a string, a name or number, an operator, or white space
  const TOKEN = /(#[^\n]*)|([rbfu]{0,2}(?:"""[^]*?"""|'''[^]*?'''|"(?:\\[^]|[^"\\\n])*"|'(?:\\[^]|[^'\\\n])*'))|\w+(?:\.\w*)*|\.{3}|->|\*\*|\/\/|<<|>>|[<>=!:]=|\s+|[^]/gi;
  const KEYWORD = /^(and|or|not|in|is|if|else|for|lambda|await)$/;

  /** The tokens in some code, without comments and white space. */
  const tokens = code => [...code.matchAll(TOKEN)].filter(([text, comment]) => !comment && text.trim()).map(([text]) => text);

  /** Join tokens with the spacing that Python's style guide (and ruff) uses in an expression. */
  function spaced(list) {
    const brackets = [];
    let text = "", before = "";   // before is the kind of the last token: open, value, word, unary, tight, or space
    for (const token of list) {
      const value = before === "value";
      let kind = "space", gap = before === "space" || before === "word";
      if ("([{".includes(token)) {
        brackets.push(token);
        kind = "open";
      } else if (")]}".includes(token)) {
        brackets.pop();
        kind = "value";
        gap = false;
      } else if (KEYWORD.test(token)) {
        kind = "word";
        gap = gap || value;
      } else if (/^[\w"']|^\.{3}$/.test(token)) {
        kind = "value";
        gap = gap || value;
      } else if (token === ",") gap = false;
      else if (token === ":") {
        gap = false;
        if (brackets.at(-1) === "[") kind = "tight";   // a slice
      } else if (token === "." || token === "**" || token === "=") {
        gap = false;
        kind = "tight";
      } else if (value) gap = true;
      else kind = "unary";   // Ex: -1
      text += (gap && text ? " " : "") + token;
      before = kind;
    }
    return text;
  }

  const knownHeaders = new Map();   // by their code

  /** The result of readHeaders(). It remembers them, since the debugger needs them for every step. */
  function functionHeaders(code) {
    if (!knownHeaders.has(code)) {
      if (knownHeaders.size > 100) knownHeaders.clear();   // Ex: after many shell commands
      knownHeaders.set(code, readHeaders(code));
    }
    return knownHeaders.get(code);
  }

  /**
   * The functions defined in some code: { name, owner, params, signature }, where owner is the class that a method
   * is in, params has the parameters' names, and signature is a list of [text, whether it's a type], which join to
   * make "(n: int = 1) -> str". It has standard spacing, on one line. This reads the code because Skulpt doesn't
   * keep type hints when it runs it.
   */
  function readHeaders(code) {
    // The same code with strings and comments blanked out, so that what's in them isn't mistaken for code
    const bare = code.replace(TOKEN, (text, comment, string) => (comment || string ? "_".repeat(text.length) : text));
    const found = [];
    const classes = [...bare.matchAll(/^([^\S\n]*)class\s+(\w+)/gm)].reverse();
    for (const match of bare.matchAll(/^([^\S\n]*)def\s+(\w+)\s*\(/gm)) {
      const owner = classes.find(c => c.index < match.index && c[1].length < match[1].length);
      const all = [[]];   // the tokens of each parameter
      const rest = tokens(code.slice(match.index + match[0].length));
      let depth = 1, n = 0;
      for (; n < rest.length; n++) {
        const token = rest[n];
        if ("([{".includes(token)) depth++;
        else if (")]}".includes(token) && --depth === 0) break;
        if (token === "," && depth === 1) all.push([]);
        else all.at(-1).push(token);
      }
      if (depth) continue;
      const end = rest.indexOf(":", n);
      const params = [], signature = [["(", false]];
      for (const param of all.filter(list => list.length)) {
        const colon = param[1] === ":" || param[2] === ":" ? param.indexOf(":") : -1, equals = topLevel(param, "=");
        const name = param.slice(0, colon > 0 ? colon : equals > 0 ? equals : param.length).join("");
        signature.push([(params.length ? ", " : "") + name + (colon > 0 ? ": " : ""), false]);
        if (colon > 0) signature.push([spaced(param.slice(colon + 1, equals > 0 ? equals : param.length)), true]);
        if (equals > 0) signature.push([(colon > 0 ? " = " : "=") + spaced(param.slice(equals + 1)), false]);
        params.push(name);
      }
      signature.push([")", false]);
      if (rest[n + 1] === "->" && end > 0) signature.push([" -> ", false], [spaced(rest.slice(n + 2, end)), true]);
      found.push({ name: match[2], owner: owner && owner[2], params, signature });
    }
    return found;
  }

  /** Where a token is in a list, outside of any brackets, or -1. */
  function topLevel(list, token) {
    let depth = 0;
    return list.findIndex(item => {
      if ("([{".includes(item)) depth++;
      else if (")]}".includes(item)) depth--;
      return item === token && depth === 0;
    });
  }

  const parameterNames = func => (func.func_code.co_varnames || []).map(name => plainName(String(name.v ?? name)));

  /** The first of the headers with a function's name and parameters, and in the same class if there is one. */
  function findHeader(func, headers) {
    if (!func.func_code.co_name) return undefined;   // written in JavaScript (Ex: time.sleep)
    const name = plainName(func.func_code.co_name.v), params = parameterNames(func).join();
    const matching = headers.filter(h => h.name === name && h.params.filter(p => /^\w/.test(p)).join() === params);
    const owner = func.$qualname.split(".").at(-2);
    return matching.find(h => h.owner === owner) || matching[0];
  }

  /** A function's signature, from the newest of the headers that matches it, or else only its parameters' names. */
  function signature(func, headers) {
    const { co_argcount: count, co_kwonlyargcount: keywords, co_varargs: more, co_kwargs: moreKeywords } = func.func_code;
    const all = parameterNames(func);
    const header = findHeader(func, headers);
    if (header) return header.signature;
    const split = keywords ? count : all.length;   // a lambda; Skulpt doesn't keep the names of *args and **kwargs
    const params = [...all.slice(0, split), ...(more ? ["*args"] : keywords ? ["*"] : []), ...all.slice(split), ...(moreKeywords ? ["**kwargs"] : [])];
    return [[`(${params.join(", ")})`, false]];
  }

  /** An error's message in Python's words, where Skulpt's are different. */
  function errorMessage(name, e) {
    const args = e.args instanceof Sk.builtin.tuple ? e.args.v : [];
    const repr = value => Sk.misceval.objectRepr(value);
    let text;
    if (e.ob$type && e.ob$type.sk$klass && e.tp$str !== Sk.builtin.BaseException.prototype.tp$str) {   // its class has a __str__
      quietly(() => {
        try { text = new Sk.builtin.str(e).v; } catch (x) { text = "<exception str() failed>"; }
      });
      return text;
    }
    if (!args.length) text = e.args ? "" : String(e.message || e);
    else if (args.length > 1) text = `(${args.map(repr).join(", ")})`;
    else text = name === "KeyError" ? repr(args[0]) : new Sk.builtin.str(args[0]).v;
    if (name === "RecursionError" && /^(Maximum call stack|too much recursion)/.test(text)) return "maximum recursion depth exceeded";
    return text;
  }

  /** What to look for, in plain language, or "" if the message says enough. */
  function hint(name, message, frames) {
    const missing = message.match(/^name '(\w+)' is not defined/);
    if (missing) return Py.nameHint(missing[1]);
    if (message.startsWith("PyTrail can't")) return "";
    if (/^(module '\w+' has no attribute|cannot import name) /.test(message)) {
      return "Is the name spelled correctly? PyTrail's modules don't have everything that Python's have.";
    }
    switch (name) {
      case "SyntaxError":
        return message === "invalid syntax" ? `Python couldn't understand this line. ${Py.SYNTAX_HINT}` : "";
      case "IndentationError":
      case "TabError":
        return "The lines of a block line up, and are indented more than the line above the block, which ends with a colon.";
      case "RecursionError":
        return "A function kept calling itself. Does it have a base case, and does each call get closer to it?";
      case "ModuleNotFoundError":
        return "Is the name spelled correctly? PyTrail has only some of Python's modules, and your own files must be in the same workspace.";
      case "NotImplementedError":
        if (frames.length && /\braise\b/.test(frames.at(-1).text)) return "";   // the program's own
        // falls through
      case "SuspensionError":
      case "ExternalError":
        return "PyTrail may not be able to run this part of Python.";
      case "TimeLimitError":
        return `Your code was busy for too long in a place where Stop can't reach it. Is there a loop that never ends?`;
      default:
        return "";
    }
  }

  const OPERATORS = { Eq: "==", NotEq: "!=", Lt: "<", LtE: "<=", Gt: ">", GtE: ">=", Is: "is", IsNot: "is not", In: "in", NotIn: "not in" };
  let rewriting = false;   // whether the file being compiled is one with tests to run

  const childNodes = node => Object.values(node).flat().filter(child => child && child._astname !== undefined);

  /** A node of a syntax tree that calls one of the app's own functions. */
  function callNode(name, values, at) {
    const { Call, Name, Load } = Sk.astnodes;
    return new Call(new Name(new Sk.builtin.str(`__pytrail_${name}__`), Load, ...at), values, [], ...at);
  }

  /**
   * As pytest does, make the assert statements in a file of tests remember what they compared: assert a == b
   * becomes assert compare(a, "==", b), assert not x becomes assert negate(x), and assert x becomes assert
   * value(x), with the functions in _tests.
   */
  function rewriteAsserts() {
    const parse = Sk.astFromParse;
    function rewrite(node) {
      if (node._astname !== "Assert") {
        childNodes(node).forEach(rewrite);
        return;
      }
      const { test } = node, at = [test.lineno, test.col_offset];
      const op = test._astname === "Compare" && test.ops.length === 1 && OPERATORS[test.ops[0].prototype._astname];
      const call = (name, ...values) => callNode(name, values, at);
      if (op) node.test = call("compare", test.left, new Sk.astnodes.Str(new Sk.builtin.str(op), ...at), test.comparators[0]);
      else if (test._astname === "UnaryOp" && test.op.prototype._astname === "Not") node.test = call("negate", test.operand);
      else node.test = call("value", test);
    }
    Sk.astFromParse = function (cst, filename, ...rest) {
      const tree = parse.call(this, cst, filename, ...rest);
      if (rewriting && filename === MAIN + ".py") tree.body.forEach(rewrite);
      return tree;
    };
  }

  /**
   * Make Skulpt pause before each line of the student's files, when Sk.pytrail.isStudents is set, and before each
   * return. See Whole programs in docs/internals.md.
   */
  function addDebugging() {
    // The start of a while loop: its block, line, and column. The comments have the program's code.
    const WHILE = /case (\d+): (?:while\(\$exc[^;]*;)?\/\* --- while test --- \*\/(?:\s*\/\/[^\n]*\n)*\s*\$currLineNo = (\d+);\s*\$currColNo = (\d+);/g;
    const { compile, astFromParse: parse } = Sk;
    Sk.compile = function (code, filename, ...rest) {
      const { isStudents } = Sk.pytrail;
      if (!isStudents || !isStudents(filename)) return compile.call(this, code, filename, ...rest);
      Sk.debugging = true;
      try {
        const compiled = compile.call(this, code, filename, ...rest);
        compiled.code = compiled.code
          .replaceAll("/* --- for start --- */$ret = Sk.abstr.iternext(", "/* --- for start --- */$ret = Sk.pauseBeforeNext(")
          .replace(WHILE, (all, block, line, column) => all.replace("*/", `*/if (typeof $saveSuspension !== "undefined" && Sk.pausesBeforeTest()) {
            var $susp = $saveSuspension(Sk.testPause, ${JSON.stringify(filename)}, ${line}, ${column});
            $susp.$blk = ${block};
            return $susp;
          }`));
        return compiled;
      } finally {
        Sk.debugging = false;
      }
    };
    const suspend = (data, resume) => Object.assign(new Sk.misceval.Suspension(), { data, resume, optional: true });

    const started = new WeakSet();   // the iterators of loops that have had their first pass
    Sk.pauseBeforeNext = function (iterator) {
      const next = () => Sk.abstr.iternext(iterator, true);
      if (Sk.breakpoints === never) return next();
      const isFirst = !started.has(iterator);   // the pause before the statement was enough
      started.add(iterator);
      return suspend({ type: LOOP, isFirst }, next);
    };

    // After a pause, the code before the test runs again, so this remembers not to pause a second time
    let tested = false;
    Sk.testPause = { data: { type: LOOP }, optional: true, resume: () => { tested = true; } };
    Sk.pausesBeforeTest = function () {
      const pauses = !tested && Sk.breakpoints !== never;
      tested = false;
      return pauses;
    };

    const giveBack = (value, isImplicit) => (Sk.breakpoints === never ? value : suspend({ type: RETURN, value, isImplicit }, () => value));
    Sk.builtins.__pytrail_return__ = new Sk.builtin.func((value = Sk.builtin.none.none$) => giveBack(value, false));
    Sk.builtins.__pytrail_end__ = new Sk.builtin.func(() => giveBack(Sk.builtin.none.none$, true));

    // The nodes in a function, but not in other functions or classes inside of it
    const ownNodes = node => childNodes(node).flatMap(child => [child, ...(["FunctionDef", "Lambda", "ClassDef"].includes(child._astname) ? [] : ownNodes(child))]);
    const allLines = node => [node.lineno || 0, ...childNodes(node).flatMap(allLines)];
    const isIdle = node => ["Global", "Nonlocal"].includes(node._astname) || node.isHint || (node._astname === "Expr" && node.value._astname === "Str");

    /**
     * Find the lines where nothing happens, to skip, and each function's global statements, and add the pauses before
     * returns. A generator has none, since its caller doesn't get what it returns.
     */
    function prepare(node, filename, isGenerator = false) {
      const { skipped, functions } = Sk.pytrail, at = [node.lineno, node.col_offset], isFunction = node._astname === "FunctionDef";
      if (isIdle(node)) skipped.add([filename, ...at].join());
      if (node._astname === "Return" && !isGenerator) node.value = callNode("return", node.value ? [node.value] : [], at);
      if (isFunction) {
        const own = ownNodes(node), names = own.filter(child => child._astname === "Global").flatMap(child => child.names);
        functions.push({ filename, first: node.lineno, last: Math.max(...allLines(node)), globals: names.map(name => plainName(name.v)) });
        isGenerator = own.some(child => child._astname.startsWith("Yield"));
      }
      childNodes(node).forEach(child => prepare(child, filename, isGenerator));
      const last = isFunction && node.body.at(-1);
      if (last && !isGenerator && !["Return", "Raise"].includes(last._astname)) {
        const end = [last.lineno, -1];   // a column of its own, so that only the pause for the return is shown
        node.body.push(new Sk.astnodes.Return(callNode("end", [], end), ...end));
        skipped.add([filename, ...end].join());
      }
    }

    Sk.astFromParse = function (cst, filename, ...rest) {
      const tree = parse.call(this, cst, filename, ...rest);
      if (Sk.debugging) tree.body.forEach(node => prepare(node, filename));
      return tree;
    };
  }

  let installed = null, helpers = null;   // the variables of the _open and _tests modules

  /** Make the app's open() and FileNotFoundError built in, so that imported files have them too. */
  async function installBuiltins(drive) {
    if (!installed) {
      await drive(() => Sk.importMainWithBody("<setup>", false, "import _open\nimport _tests", true));
      installed = moduleVars("_open");
      helpers = moduleVars("_tests");
      rewriteAsserts();
      addDebugging();
      for (const name of ["compare", "negate", "value"]) Sk.builtins[`__pytrail_${name}__`] = helpers[name];
    }
    Sk.builtins.open = installed.open;
    Sk.builtins.FileNotFoundError = installed.FileNotFoundError;
  }

  root.createSession = createSession;
  if (typeof module !== "undefined" && module.exports) module.exports = createSession;
})(typeof window !== "undefined" ? window : globalThis);
