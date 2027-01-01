/* Merge progress with the app's sync.js. Used by test_sync.py.
 * Usage: node tests/check_sync.js < pairs.json
 * Reads a JSON list of [mine, theirs, base] from stdin, and prints a JSON list of the results. It stops with an error
 * if a merge changes what it was given.
 */
"use strict";
const { mergeProgress } = require("../app/sync.js");
const pairs = JSON.parse(require("fs").readFileSync(0, "utf8"));

console.log(JSON.stringify(pairs.map(([mine, theirs, base]) => {
  const before = JSON.stringify([mine, theirs]);
  const merged = mergeProgress(mine, theirs, base);
  if (JSON.stringify([mine, theirs]) !== before) throw new Error("mergeProgress() changed its arguments");
  return merged;
})));
