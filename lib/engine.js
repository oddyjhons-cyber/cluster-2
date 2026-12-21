"use strict";
/* Charge le moteur d'analyse (base.js + llm.js) côté serveur dans un bac à sable vm.
   Le navigateur ne génère plus aucun rapport : tout passe par l'API. */
const vm = require("vm");
const fs = require("fs");
const path = require("path");
const cfg = require("./config");

let LLM = null;
let topicCount = 0;

function load() {
  const sb = { console, Math, Date, JSON, Object, Array, String, Number, Boolean, Map, Set, RegExp, Error, parseInt, parseFloat, isNaN, isFinite, Intl };
  sb.window = sb;
  vm.createContext(sb);
  const files = [path.join(cfg.engineDir, "base.js"), path.join(cfg.publicDir, "llm.js")];
  for (const f of files) vm.runInContext(fs.readFileSync(f, "utf8"), sb, { filename: path.basename(f), timeout: 5000 });
  if (!sb.window.LLM || typeof sb.window.LLM.generateSync !== "function") throw new Error("Moteur LLM introuvable après chargement");
  topicCount = Object.keys(sb.window.CLUSTER_BASE || {}).length;
  LLM = sb.window.LLM;
}

function engine() { if (!LLM) load(); return LLM; }

module.exports = {
  init: load,
  topics: () => { engine(); return topicCount; },
  generate(query, mode) {
    const r = engine().generateSync(query, mode);
    // copie profonde : le rapport sort du bac à sable
    return JSON.parse(JSON.stringify(r));
  },
};
