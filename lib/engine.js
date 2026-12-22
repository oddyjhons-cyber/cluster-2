"use strict";

const vm = require("vm");
const fs = require("fs");
const path = require("path");
const cfg = require("./config");

let llm;
function load() {
  const sandbox = {
    console, Math, Date, JSON, Object, Array, String, Number, Boolean, Map, Set, RegExp, Error,
    parseInt, parseFloat, isNaN, isFinite, Intl,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of ["base.js", "llm.js"]) {
    vm.runInContext(fs.readFileSync(path.join(cfg.publicDir, file), "utf8"), sandbox, {
      filename: file,
      timeout: 5000,
    });
  }
  if (typeof sandbox.LLM?.generateSync !== "function") throw new Error("Analysis engine failed to load.");
  llm = sandbox.LLM;
}

function engine() {
  if (!llm) load();
  return llm;
}

module.exports = {
  init: load,
  generate(query, mode) {
    return JSON.parse(JSON.stringify(engine().generateSync(query, mode)));
  },
};
