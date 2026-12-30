/* Load Skulpt and the app's fixes for it in Node, as python.js does in the browser. Used by the tests.
 * Give the function the folder with skulpt.min.js and skulpt-stdlib.js. It returns what python.js exports.
 */
"use strict";
const path = require("path");

module.exports = folder => {
  global.window = global;
  for (const name of ["skulpt.min.js", "skulpt-stdlib.js"]) require(path.resolve(folder, name));
  for (const name of ["fixes", "errors", "modules"]) require(`../app/${name}.js`);
  return require("../app/python.js");
};
