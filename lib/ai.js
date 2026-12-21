"use strict";
/* Enrichissement par IA (Google Gemini) des sujets absents de la base.
   La clé vient UNIQUEMENT de la variable d'environnement AI_API_KEY (jamais du code).
   Si la clé est absente ou si l'appel échoue, le rapport reste tel quel (aucune erreur côté utilisateur). */
const cfg = require("./config");

const enabled = () => cfg.ai.provider === "gemini" && !!cfg.ai.key;

function extractJson(text) {
  const t = String(text || "").replace(/```json|```/g, "");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; }
}

async function callGemini(prompt, useSearch) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.ai.model)}:generateContent`;
  const body = { contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3, maxOutputTokens: 1800 } };
  if (useSearch) body.tools = [{ google_search: {} }];
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": cfg.ai.key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(cfg.ai.timeoutMs),
  });
  if (!r.ok) { const e = new Error("gemini_http_" + r.status); e.status = r.status; throw e; }
  return r.json();
}

async function enrich(query, report) {
  if (!enabled()) return report;
  const prompt = [
    "Tu es un analyste data. Réponds UNIQUEMENT par un objet JSON valide, sans texte autour.",
    `Sujet à analyser : « ${query} ».`,
    "Utilise des informations réelles et récentes. N'invente AUCUN chiffre : si tu n'es pas sûr, n'en donne pas.",
    "Schéma : {\"headline\":string,\"verdict\":{\"label\":string,\"tone\":\"good|warn|bad|info\"},",
    "\"whatsHappening\":{\"sentence\":string,\"detail\":string},\"whatsNext\":{\"sentence\":string,\"detail\":string},",
    "\"recos\":[{\"title\":string,\"desc\":string,\"impact\":string}]} avec 3 recos maximum, en français, phrases courtes.",
  ].join("\n");
  let data;
  try { data = await callGemini(prompt, true); }
  catch (e) {
    if (e.status === 400) { try { data = await callGemini(prompt, false); } catch (e2) { console.warn("[ai] échec :", e2.message); return report; } }
    else { console.warn("[ai] échec :", e.message); return report; }
  }
  const cand = data?.candidates?.[0];
  const text = (cand?.content?.parts || []).map((p) => p.text || "").join("");
  const j = extractJson(text);
  if (!j || !j.whatsHappening?.sentence) return report;

  const str = (v, max) => String(v || "").slice(0, max);
  report.headline = str(j.headline, 220) || report.headline;
  if (j.verdict?.label) {
    const tones = { good: "favorable", warn: "prudence", bad: "danger", info: "signal" };
    const tone = tones[j.verdict.tone] ? j.verdict.tone : "info";
    report.verdict = { label: str(j.verdict.label, 40), tag: tones[tone], tone };
  }
  report.whatsHappening = { title: "Ce qui se passe", sentence: str(j.whatsHappening.sentence, 300), detail: str(j.whatsHappening.detail, 700) };
  if (j.whatsNext?.sentence) report.whatsNext = { title: "Ce qui va se passer", sentence: str(j.whatsNext.sentence, 300), detail: str(j.whatsNext.detail, 700) };
  if (Array.isArray(j.recos) && j.recos.length) report.recos = j.recos.slice(0, 3).map((r) => ({ title: str(r.title, 90), desc: str(r.desc, 300), impact: str(r.impact, 30) }));

  const chunks = cand?.groundingMetadata?.groundingChunks || [];
  const web = chunks.map((c) => c.web).filter((w) => w && /^https?:\/\//.test(w.uri || "")).slice(0, 6);
  if (web.length) {
    report.sources = web.map((w) => ({ name: str(w.title, 80) || new URL(w.uri).hostname, cat: "web", url: w.uri, grade: "B", fresh: "recherche web", contribution: "source citée par la recherche" }));
    report.sourcesNarrative = { count: web.length, featured: report.sources.slice(0, 3).map((s) => ({ name: s.name, url: s.url, contribution: s.contribution })) };
  }
  report.meta = { ...report.meta, origin: "ai", model: cfg.ai.model, grounded: web.length > 0 };
  return report;
}

module.exports = { enabled, enrich };
