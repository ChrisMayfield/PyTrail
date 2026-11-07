/* Check every Write and Fill solution with Skulpt, as the app would. Used by test_levels.py.
 * Usage: node check_levels.js <folder with skulpt.min.js and skulpt-stdlib.js>
 * Prints one JSON object: {level id: {solution: result, empty: result, wrong: [result, ...]}}.
 */
"use strict";
global.window = global;
const path = require("path");
require(path.join(process.argv[2], "skulpt.min.js"));
require(path.join(process.argv[2], "skulpt-stdlib.js"));
const Py = require("./python.js");
eval(require("fs").readFileSync(path.join(__dirname, "levels.js"), "utf8").replace("const CHAPTERS", "global.CHAPTERS"));

(async () => {
  const results = {};
  for (const chapter of CHAPTERS) {
    for (const level of chapter.levels) {
      if (level.type !== "write" && !(level.type === "fill" && (level.checks.length || level.output !== undefined))) continue;
      const solution = await Py.check(level, level.solution);
      const empty = await Py.check(Object.assign({}, level, { require: [], forbid: [] }), level.starter || "pass");
      const wrong = [];
      for (const code of level.wrong || []) wrong.push(await Py.check(level, code));
      results[level.id] = { solution, empty, wrong };
    }
  }
  // Error messages must point at the right line of the student's code
  const probe = Object.assign({}, CHAPTERS.flatMap(ch => ch.levels).find(l => l.given), { require: [], forbid: [] });
  results._probe = await Py.check(probe, "x = 1\ny = 2\nz = undefined_name");
  console.log(JSON.stringify(results));
})();
