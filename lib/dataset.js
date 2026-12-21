"use strict";
/* Analyse réelle de fichiers de données (CSV / TSV / JSON).
   Tous les chiffres sont calculés ici — rien n'est simulé. */
const engine = require("./engine");

const MAX_ROWS = 200000;
const round = (n, d = 2) => (Number.isFinite(n) ? Math.round(n * 10 ** d) / 10 ** d : null);

/* ---------- Parsing ---------- */
function detectDelimiter(line) {
  const c = { ",": 0, ";": 0, "\t": 0 };
  let q = false;
  for (const ch of line) { if (ch === '"') q = !q; else if (!q && ch in c) c[ch]++; }
  return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
}

function parseDelimited(text, delim) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); cur = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
      if (rows.length > MAX_ROWS + 1) break;
    } else cur += ch;
  }
  if (cur !== "" || row.length) { row.push(cur); if (row.length > 1 || row[0] !== "") rows.push(row); }
  return rows;
}

function parseFile(name, content) {
  const ext = String(name).split(".").pop().toLowerCase();
  if (ext === "xlsx" || ext === "xls") { const e = new Error("xlsx_unsupported"); e.userMessage = "Les fichiers Excel ne sont pas encore lus : exporte ta feuille en CSV."; throw e; }
  let text = String(content || "").replace(/^\uFEFF/, "");
  if (!text.trim()) { const e = new Error("empty_file"); e.userMessage = "Le fichier est vide."; throw e; }

  if (ext === "json") {
    let data;
    try { data = JSON.parse(text); } catch { const e = new Error("invalid_json"); e.userMessage = "JSON invalide."; throw e; }
    if (!Array.isArray(data)) data = Array.isArray(data?.data) ? data.data : Object.values(data || {}).find(Array.isArray);
    if (!Array.isArray(data) || !data.length || typeof data[0] !== "object") { const e = new Error("bad_json_shape"); e.userMessage = "Le JSON doit être une liste d'objets."; throw e; }
    data = data.slice(0, MAX_ROWS);
    const cols = [...new Set(data.flatMap((o) => Object.keys(o || {})))].slice(0, 60);
    return { cols, rows: data.map((o) => cols.map((c) => (o && o[c] !== undefined && o[c] !== null ? String(o[c]) : ""))), decimalComma: false };
  }

  const first = text.split(/\r?\n/, 1)[0];
  const delim = ext === "tsv" ? "\t" : detectDelimiter(first);
  const all = parseDelimited(text, delim);
  if (all.length < 2) { const e = new Error("no_rows"); e.userMessage = "Il faut une ligne d'en-têtes et au moins une ligne de données."; throw e; }
  const cols = all[0].map((c, i) => (c.trim() || `colonne_${i + 1}`)).slice(0, 60);
  return { cols, rows: all.slice(1, MAX_ROWS + 1).map((r) => cols.map((_, i) => (r[i] ?? "").trim())), decimalComma: delim === ";" };
}

/* ---------- Statistiques ---------- */
function toNum(s, decimalComma) {
  if (s === "" || s == null) return NaN;
  let t = String(s).trim().replace(/\s/g, "").replace(/[€$£%]/g, "");
  if (decimalComma || (/^-?\d+,\d+$/.test(t))) t = t.replace(/\./g, "").replace(",", ".");
  else t = t.replace(/,/g, "");
  return /^-?\d*\.?\d+(e[-+]?\d+)?$/i.test(t) ? parseFloat(t) : NaN;
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const std = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
function quantile(sorted, p) { const i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }
function pearson(x, y) {
  const n = x.length; if (n < 3) return null;
  const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const dx = x[i] - mx, dy = y[i] - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}
function linreg(y) {
  const n = y.length, xs = y.map((_, i) => i), mx = mean(xs), my = mean(y);
  let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (y[i] - my); sxx += (xs[i] - mx) ** 2; }
  const slope = sxx ? sxy / sxx : 0, intercept = my - slope * mx;
  const res = y.map((v, i) => v - (intercept + slope * i));
  const s = n > 2 ? Math.sqrt(res.reduce((a, r) => a + r * r, 0) / (n - 2)) : 0;
  return { slope, intercept, s, mx, sxx, n };
}

function profile({ cols, rows, decimalComma }) {
  const n = rows.length;
  const columns = cols.map((name, ci) => {
    const raw = rows.map((r) => r[ci]);
    const filled = raw.filter((v) => v !== "");
    const nums = filled.map((v) => toNum(v, decimalComma));
    const numericRatio = filled.length ? nums.filter(Number.isFinite).length / filled.length : 0;
    const base = { name, index: ci, missing: n - filled.length, missingPct: n ? (100 * (n - filled.length)) / n : 0 };
    if (filled.length >= 3 && numericRatio >= 0.8) {
      const vals = nums.filter(Number.isFinite), sorted = [...vals].sort((a, b) => a - b);
      const q1 = quantile(sorted, 0.25), q3 = quantile(sorted, 0.75), iqr = q3 - q1;
      const out = iqr > 0 ? vals.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr).length : 0;
      return { ...base, type: "numeric", count: vals.length, mean: mean(vals), median: quantile(sorted, 0.5), std: std(vals), min: sorted[0], max: sorted[sorted.length - 1], q1, q3, outliers: out, series: raw.map((v) => toNum(v, decimalComma)) };
    }
    const freq = new Map(); filled.forEach((v) => freq.set(v, (freq.get(v) || 0) + 1));
    const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    return { ...base, type: "categorical", unique: freq.size, top };
  });
  const seen = new Set(); let dup = 0;
  for (const r of rows) { const k = r.join("\u0001"); if (seen.has(k)) dup++; else seen.add(k); }
  const cells = n * cols.length, missingCells = columns.reduce((s, c) => s + c.missing, 0);
  return { n, columns, duplicates: dup, missingPct: cells ? (100 * missingCells) / cells : 0 };
}

function topCorrelations(numCols) {
  const cs = numCols.slice(0, 12), out = [];
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const x = [], y = [];
    for (let k = 0; k < cs[i].series.length; k++) { const a = cs[i].series[k], b = cs[j].series[k]; if (Number.isFinite(a) && Number.isFinite(b)) { x.push(a); y.push(b); } }
    if (x.length < 10) continue;
    const r = pearson(x, y); if (r !== null) out.push({ a: cs[i].name, b: cs[j].name, r, n: x.length });
  }
  return out.sort((p, q) => Math.abs(q.r) - Math.abs(p.r)).slice(0, 3);
}

function pickSeriesColumn(numCols) {
  const isId = (c) => { const v = c.series.filter(Number.isFinite); return v.length > 5 && new Set(v).size === v.length && v.every((x, i) => i === 0 || x === v[i - 1] + 1 || x > v[i - 1]) && Number.isInteger(v[0]) && /(^id$|_id$|^index$|^n°?$)/i.test(c.name); };
  const cand = numCols.filter((c) => !isId(c) && c.count >= 6);
  return cand.find((c) => /(prix|price|montant|vente|sales|revenue|ca\b|chiffre|total|valeur|value|amount|cout|coût|cost)/i.test(c.name)) || cand[0] || null;
}

function bucketSeries(vals, target = 12) {
  if (vals.length <= target) return vals;
  const out = [], size = vals.length / target;
  for (let i = 0; i < target; i++) { const seg = vals.slice(Math.floor(i * size), Math.floor((i + 1) * size)); out.push(mean(seg)); }
  return out;
}

function forecast(trend, h = 6) {
  const fit = linreg(trend), m = trend.length, point = [], lower = [], upper = [];
  for (let i = 0; i < h; i++) {
    const x = m + i, p = fit.intercept + fit.slope * x;
    const se = fit.s * Math.sqrt(1 + 1 / m + (fit.sxx ? (x - fit.mx) ** 2 / fit.sxx : 0));
    point.push(round(p)); lower.push(round(p - 1.96 * se)); upper.push(round(p + 1.96 * se));
  }
  return { fit, point, lower, upper };
}

function holdoutMape(trend) {
  if (trend.length < 8) return null;
  const k = Math.max(2, Math.floor(trend.length * 0.25)), train = trend.slice(0, -k), test = trend.slice(-k);
  const f = linreg(train); let sum = 0, cnt = 0;
  test.forEach((v, i) => { if (v !== 0) { sum += Math.abs((v - (f.intercept + f.slope * (train.length + i))) / v); cnt++; } });
  return cnt ? (100 * sum) / cnt : null;
}

/* ---------- Construction du rapport ---------- */
function buildReport(name, parsed, mode) {
  const p = profile(parsed);
  const numCols = p.columns.filter((c) => c.type === "numeric");
  const seriesCol = pickSeriesColumn(numCols);
  if (!seriesCol) { const e = new Error("no_numeric_series"); e.userMessage = "Aucune colonne numérique exploitable (6 valeurs minimum) : impossible de tracer une tendance."; throw e; }

  const raw = seriesCol.series.filter(Number.isFinite);
  const trend = bucketSeries(raw, 12).map((v) => round(v));
  const fc = forecast(trend);
  const start = trend[trend.length - 1], last = fc.point[fc.point.length - 1];
  const deltaPct = start ? round(((last - start) / Math.abs(start)) * 100, 1) : 0;
  const mape = holdoutMape(trend);
  const cors = topCorrelations(numCols);
  const outlierCols = numCols.filter((c) => c.outliers > 0).sort((a, b) => b.outliers - a.outliers);
  const strongTrend = fc.fit.s ? Math.abs(fc.fit.slope) / fc.fit.s > 0.5 : Math.abs(fc.fit.slope) > 0;
  const direction = fc.fit.slope > 0 ? "hausse" : fc.fit.slope < 0 ? "baisse" : "stabilité";

  const quality = 100 - Math.min(60, p.missingPct * 2) - Math.min(20, (100 * p.duplicates) / Math.max(1, p.n));
  const score = Math.max(10, Math.round(quality));
  const confidence = Math.max(10, Math.min(90, Math.round(score * Math.min(1, Math.log10(Math.max(p.n, 1)) / 3))));
  const verdict = p.missingPct > 20 ? { label: "Données à nettoyer", tag: "prudence", tone: "warn" }
    : strongTrend ? { label: direction === "hausse" ? "Tendance haussière" : "Tendance baissière", tag: "signal", tone: direction === "hausse" ? "good" : "warn" }
    : { label: "Pas de tendance nette", tag: "stable", tone: "info" };

  const fmt = (x) => (Math.abs(x) >= 1000 ? Math.round(x).toLocaleString("fr-FR") : String(round(x, 2)));
  const fmtR = (x) => String(round(x, 2)).replace(".", ",");

  const kpis = [
    { label: "Lignes", value: p.n.toLocaleString("fr-FR"), delta: `${p.columns.length} colonnes`, dir: "up" },
    { label: "Valeurs manquantes", value: `${round(p.missingPct, 1)}%`, delta: p.missingPct > 10 ? "à traiter" : "acceptable", dir: p.missingPct > 10 ? "down" : "up" },
    { label: "Doublons", value: String(p.duplicates), delta: p.duplicates ? "lignes identiques" : "aucun", dir: p.duplicates ? "down" : "up" },
    { label: `Moyenne · ${seriesCol.name}`, value: fmt(seriesCol.mean), delta: `médiane ${fmt(seriesCol.median)}`, dir: "up" },
    { label: `Écart-type · ${seriesCol.name}`, value: fmt(seriesCol.std), delta: `min ${fmt(seriesCol.min)} · max ${fmt(seriesCol.max)}`, dir: "up" },
  ];

  const signals = [];
  signals.push({ level: p.missingPct > 20 ? "bad" : p.missingPct > 5 ? "warn" : "good", title: "Complétude", text: `${round(100 - p.missingPct, 1)}% des cellules sont renseignées.` });
  if (p.duplicates) signals.push({ level: "warn", title: "Doublons", text: `${p.duplicates} ligne(s) strictement identiques à une autre.` });
  outlierCols.slice(0, 2).forEach((c) => signals.push({ level: "warn", title: `Valeurs extrêmes · ${c.name}`, text: `${c.outliers} valeur(s) hors de 1,5×IQR (de ${fmt(c.q1 - 1.5 * (c.q3 - c.q1))} à ${fmt(c.q3 + 1.5 * (c.q3 - c.q1))}).` }));
  cors.forEach((c) => signals.push({ level: Math.abs(c.r) > 0.7 ? "good" : "warn", title: `Corrélation ${c.a} / ${c.b}`, text: `r = ${fmtR(c.r)} sur ${c.n} lignes. Une corrélation n'établit pas de causalité.` }));

  const report = engine.generate(`[Données] ${name}`, mode); // squelette (structure du rapport)
  const catCols = p.columns.filter((c) => c.type === "categorical" && c.unique > 1 && c.unique < p.n * 0.5).slice(0, 1);
  const recos = [];
  if (p.missingPct > 5) recos.push({ title: "Traite les valeurs manquantes", desc: `${round(p.missingPct, 1)}% des cellules sont vides. Impute ou exclus avant toute décision.`, impact: "Qualité", why: "Les moyennes et corrélations calculées sur des données incomplètes peuvent être biaisées." });
  if (outlierCols.length) recos.push({ title: "Vérifie les valeurs extrêmes", desc: `La colonne « ${outlierCols[0].name} » contient ${outlierCols[0].outliers} valeur(s) atypiques : erreur de saisie ou vrai phénomène ?`, impact: "Fiabilité" });
  if (cors[0] && Math.abs(cors[0].r) > 0.5) recos.push({ title: "Explore le lien entre deux variables", desc: `« ${cors[0].a} » et « ${cors[0].b} » évoluent ensemble (r = ${fmtR(cors[0].r)}). Teste si l'une explique l'autre.`, impact: "Analyse" });
  if (catCols[0]) recos.push({ title: `Segmente par « ${catCols[0].name} »`, desc: `Valeurs les plus fréquentes : ${catCols[0].top.map(([v, c]) => `${v} (${c})`).join(", ")}.`, impact: "Segmentation" });
  if (!recos.length) recos.push({ title: "Données propres", desc: "Aucun problème majeur détecté : tu peux passer à la modélisation.", impact: "Information" });

  Object.assign(report, {
    query: `[Données] ${name}`, date: new Date().toISOString(), type: "dataset",
    headline: `${name} : ${p.n.toLocaleString("fr-FR")} lignes, ${p.columns.length} colonnes — ${direction} sur « ${seriesCol.name} ».`,
    verdict,
    whatsHappening: {
      title: "Ce qui se passe",
      sentence: `« ${seriesCol.name} » est en ${direction} sur la période observée (moyenne ${fmt(seriesCol.mean)}, écart-type ${fmt(seriesCol.std)}).`,
      detail: `Le fichier compte ${p.n.toLocaleString("fr-FR")} lignes et ${p.columns.length} colonnes (${numCols.length} numériques). ${round(100 - p.missingPct, 1)}% des cellules sont renseignées, ${p.duplicates} doublon(s).`,
    },
    whatsNext: {
      title: "Ce qui va se passer",
      sentence: strongTrend ? `Si la tendance linéaire se poursuit, « ${seriesCol.name} » irait vers ${fmt(last)} (${deltaPct >= 0 ? "+" : ""}${fmtR(deltaPct)}%) sur 6 périodes.` : `Aucune tendance linéaire nette : la projection reste proche de ${fmt(last)}.`,
      detail: `Projection par régression linéaire sur ${trend.length} points, avec intervalle de confiance à 95%. C'est une extrapolation statistique, pas une certitude.`,
    },
    whatToDo: [
      { role: "analyst", label: "Si tu analyses", sentence: p.missingPct > 5 ? "Commence par nettoyer les valeurs manquantes." : "Les données sont assez propres pour commencer l'exploration." },
      { role: "decider", label: "Si tu décides", sentence: "Utilise la projection comme ordre de grandeur et vérifie-la avec des données plus récentes." },
    ],
    chartInsight: strongTrend ? `La pente moyenne est de ${fmtR(fc.fit.slope)} par période ; intervalle à 95% autour de la projection.` : "La série est trop irrégulière pour dégager une tendance fiable.",
    confidence, growth: deltaPct,
    trend, predictions: { point: fc.point, lower: fc.lower, upper: fc.upper },
    predictionDetail: {
      startVal: start, last, deltaPct,
      months: fc.point.map((v, i) => { const d = start ? round(((v - start) / Math.abs(start)) * 100, 1) : 0; return { h: `P+${i + 1}`, value: v, ciLow: fc.lower[i], ciHigh: fc.upper[i], deltaPct: d, dir: d >= 0 ? "up" : "down" }; }),
      drivers: cors.map((c) => ({ title: `${c.a} ↔ ${c.b}`, text: `Corrélation r = ${fmtR(c.r)}.` })),
      risks: [
        { title: "Modèle linéaire", text: "La projection suppose une tendance constante ; saisonnalité et ruptures ne sont pas modélisées." },
        ...(p.n < 50 ? [{ title: "Peu de données", text: `Seulement ${p.n} lignes : les intervalles sont peu fiables.` }] : []),
      ],
      backtest: mape === null ? [] : [{ label: "Erreur sur les derniers points (MAPE)", mape: round(mape, 1), status: mape < 10 ? "good" : mape < 25 ? "warn" : "bad" }],
    },
    segments: catCols[0] ? { labels: catCols[0].top.map(([v]) => v), values: catCols[0].top.map(([, c]) => c) } : { labels: ["Données"], values: [100] },
    details: { score, hhi: null, sigmaAnnual: null, confidence, kpis, signals },
    insights: { dataText: `${p.n} lignes analysées.`, implicationText: "" },
    recos,
    sources: [{ name: String(name), cat: "interne", url: "", grade: "A", fresh: "fichier importé", contribution: "données fournies par l'utilisateur" }],
    sourcesNarrative: { count: 1, featured: [{ name: String(name), url: "", contribution: "données fournies par l'utilisateur" }] },
    media: { images: [], videos: [] },
    meta: { origin: "dataset", rows: p.n, columns: p.columns.length, seriesColumn: seriesCol.name },
  });
  return report;
}

module.exports = { parseFile, buildReport };
