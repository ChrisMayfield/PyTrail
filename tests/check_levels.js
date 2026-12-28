/* Check every Write and Fill solution with Skulpt, as the app would. Used by test_levels.py.
 * Usage: node tests/check_levels.js <folder with skulpt.min.js and skulpt-stdlib.js> < levels.json
 * Reads the levels to check (a JSON list) from stdin, and prints one JSON object:
 * {level id: {solution: result, empty: result, wrong: [result, ...]}}
 * and _probe, the result of code whose third line is wrong.
 */
"use strict";
global.window = global;
const path = require("path");
require(path.join(process.argv[2], "skulpt.min.js"));
require(path.join(process.argv[2], "skulpt-stdlib.js"));
require("../app/fixes.js");
require("../app/errors.js");
require("../app/modules.js");
const Py = require("../app/python.js");
const levels = JSON.parse(require("fs").readFileSync(0, "utf8"));

(async () => {
  const results = {};
  for (const level of levels) {
    const solution = await Py.check(level, level.solution);
    const empty = await Py.check(Object.assign({}, level, { require: [], forbid: [] }), level.starter || "pass");
    const wrong = [];
    for (const code of level.wrong || []) wrong.push(await Py.check(level, code));
    results[level.id] = { solution, empty, wrong };
  }
  // Error messages must point at the right line of the student's code
  const probe = Object.assign({}, levels.find(l => l.given), { require: [], forbid: [] });
  results._probe = await Py.check(probe, "x = 1\ny = 2\nz = undefined_name");
  console.log(JSON.stringify(results));
})();
