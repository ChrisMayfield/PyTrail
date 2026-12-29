/* Run programs through the IDE's session.js in Node. Used by test_ide.py.
 * Usage: node tests/check_ide.js <folder with skulpt.min.js and skulpt-stdlib.js> < scenarios.json
 * Reads a JSON object of scenarios, by name: { files, inputs, steps }. Each step is [method, argument] for the
 * session, such as ["run", "main.py"] or ["shell", "x + 1"], or for a program with command-line arguments,
 * ["run", ["main.py", "2"]], with an optional third item: how many
 * milliseconds to wait before calling stop(). For a "debug" step, the third item is instead an object of what to do
 * at some of the pauses, by number from 1: a string is a shell command, and null is stop(). It steps after the others.
 * An "examples" step has the names of two files, such as ["examples", ["main.py", "test_main.txt"]].
 * The step's result has the pauses: { file, line, call, locals, globals, reply }. The ones before a function returns
 * have no number, and are in a list of their own, returns, where after is how many of the others came first.
 * Prints a JSON object with each scenario's results: one
 * { status, error, output } per step (with the tests or examples that ran, for those steps), the files afterward, and
 * the names of the files written.
 */
"use strict";
global.window = global;
const path = require("path");
require(path.join(process.argv[2], "skulpt.min.js"));
require(path.join(process.argv[2], "skulpt-stdlib.js"));
require("../app/fixes.js");
require("../app/errors.js");
require("../app/modules.js");
require("../app/python.js");
const createSession = require("../app/session.js");
const scenarios = JSON.parse(require("fs").readFileSync(0, "utf8"));

(async () => {
  const all = {};
  for (const [name, { files = {}, inputs = [], steps }] of Object.entries(scenarios)) {
    let output = "";
    const written = [], results = [];
    const session = createSession({
      files,
      blockedMs: 1000,
      onOutput: text => { output += text; },
      // With no more input, wait forever, as for a student who never types anything
      onInput: () => (inputs.length ? new Promise(r => setTimeout(() => r(inputs.shift()), 5)) : new Promise(() => {})),
      onFileWrite: file => written.push(file),
    });
    for (const [method, argument, stopAfter] of steps) {
      output = "";
      const tests = [], pauses = [], returns = [];
      if (typeof stopAfter === "number") setTimeout(session.stop, stopAfter);
      async function onPause(place) {
        const todo = (stopAfter || {})[pauses.length + 1];
        const pause = { ...place, locals: session.locals(), globals: session.globals() };
        if (pause.locals && pause.locals.returned) {
          returns.push({ ...pause, after: pauses.length });
          return session.step();
        }
        pauses.push(pause);
        if (todo === null) return session.stop();
        if (todo !== undefined) {
          const before = output;
          output = "";
          pause.reply = { ...await session.shell(todo), output, paused: session.isPaused() };
          output = before;
          pause.after = session.locals();
        }
        session.step();
      }
      const [name, ...args] = [argument].flat();
      const rest = { run: [args], debug: [onPause, args], test: [t => tests.push(t)],
        examples: [files[args[0]], t => tests.push(t)] }[method] || [];
      const result = await session[method](name, ...rest);
      results.push({ ...result, output, ...(["test", "examples"].includes(method) && { tests }), ...(method === "debug" && { pauses, returns }) });
    }
    all[name] = { results, files, written };
  }
  // A sleep() that was stopped still has a timer, so exit, but not before all of a long output is written
  process.stdout.write(JSON.stringify(all) + "\n", () => process.exit(0));
})();
