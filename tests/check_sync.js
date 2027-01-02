/* Merge progress or the IDE's files with the app's sync.js. Used by test_sync.py.
 * Usage: node tests/check_sync.js [spaces] < cases.json
 * Reads a JSON list from stdin, and prints a JSON list of the results. Each item is [mine, theirs, base] for progress,
 * or with "spaces", [base, mine, theirs, options], where base is a whole copy of the files or null. It stops with an
 * error if a merge changes what it was given.
 */
"use strict";
const { baseOf, mergeProgress, mergeSpaces } = require("../app/sync.js");
const cases = JSON.parse(require("fs").readFileSync(0, "utf8"));
const merge = process.argv[2] === "spaces"
  ? ([base, mine, theirs, options]) => mergeSpaces(base && baseOf(base), mine, theirs, options)
  : ([mine, theirs, base]) => mergeProgress(mine, theirs, base);

console.log(JSON.stringify(cases.map(item => {
  const before = JSON.stringify(item);
  const merged = merge(item);
  if (JSON.stringify(item) !== before) throw new Error("the merge changed its arguments");
  return merged;
})));
