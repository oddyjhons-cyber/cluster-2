"use strict";

const engine = require("./engine");

const MAX_ROWS = 50000;
const round = (value, places = 2) => Math.round(value * 10 ** places) / 10 ** places;

function parseDelimited(text, delimiter) {
  const rows = [];
  let row = [], value = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') quoted = false;
      else value += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) { row.push(value); value = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(value); value = "";
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      if (rows.length > MAX_ROWS + 1) break;
    } else value += char;
  }
  if (quoted) throw Object.assign(new Error("invalid_csv"), { userMessage: "Le fichier CSV contient un guillemet non fermé." });
  if (value || row.length) {
    row.push(value);
    if (row.some((cell) => cell !== "")) rows.push(row);
  }
  return rows;
}

function parse(name, content) {
  const extension = String(name).split(".").pop().toLowerCase();
  if (["xlsx", "xls"].includes(extension))
    throw Object.assign(new Error("unsupported_spreadsheet"), { userMessage: "Les fichiers Excel ne sont pas encore lus : exporte ta feuille en CSV." });
  const text = String(content || "").replace(/^\uFEFF/, "");
  if (!text.trim()) throw Object.assign(new Error("empty_file"), { userMessage: "Le fichier est vide." });

  if (extension === "json") {
    let data;
    try { data = JSON.parse(text); }
    catch { throw Object.assign(new Error("invalid_json"), { userMessage: "JSON invalide." }); }
    if (!Array.isArray(data)) data = Array.isArray(data?.data) ? data.data : null;
    if (!data?.length || !data.every((row) => row && typeof row === "object" && !Array.isArray(row)))
      throw Object.assign(new Error("invalid_json_shape"), { userMessage: "Le JSON doit contenir une liste d'objets." });
    const columns = [...new Set(data.slice(0, MAX_ROWS).flatMap((row) => Object.keys(row)))].slice(0, 60);
    return { columns, rows: data.slice(0, MAX_ROWS).map((row) => columns.map((key) => String(row[key] ?? ""))) };
  }

  if (!["csv", "tsv"].includes(extension))
    throw Object.assign(new Error("unsupported_file"), { userMessage: "Format non supporté. Utilise un fichier CSV, TSV ou JSON." });
  const firstLine = text.split(/\r?\n/, 1)[0];
  const delimiter = extension === "tsv" ? "\t" : (firstLine.split(";").length > firstLine.split(",").length ? ";" : ",");
  const rows = parseDelimited(text, delimiter);
  if (rows.length < 2) throw Object.assign(new Error("no_rows"), { userMessage: "Il faut un en-tête et au moins une ligne de données." });
  const columns = rows[0].slice(0, 60).map((column, index) => column.trim() || `colonne_${index + 1}`);
  return { columns, rows: rows.slice(1, MAX_ROWS + 1).map((row) => columns.map((_, index) => (row[index] || "").trim())) };
}

function buildReport(name, parsed, mode) {
  const columns = parsed.columns.map((name, index) => {
    const cells = parsed.rows.map((row) => row[index] || "").filter(Boolean);
    const values = cells.map((cell) => {
      const normalized = cell.replace(/\s/g, "").replace(",", ".");
      return /^-?\d+(?:\.\d+)?$/.test(normalized) ? Number(normalized) : NaN;
    }).filter(Number.isFinite);
    return { name, values, ratio: cells.length ? values.length / cells.length : 0 };
  });
  const series = columns.filter((column) => column.ratio >= 0.8 && column.values.length >= 6)
    .sort((a, b) => b.values.length - a.values.length)[0];
  if (!series)
    throw Object.assign(new Error("no_numeric_series"), { userMessage: "Aucune colonne numérique exploitable (6 valeurs minimum)." });

  const values = series.values;
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / Math.max(1, values.length - 1);
  const trend = values.slice(-12).map((value) => round(value));
  const slope = trend.length > 1 ? (trend.at(-1) - trend[0]) / (trend.length - 1) : 0;
  const start = trend.at(-1);
  const point = Array.from({ length: 6 }, (_, i) => round(start + slope * (i + 1)));
  const uncertainty = Math.sqrt(variance);
  const lower = point.map((value, index) => round(value - uncertainty * Math.sqrt(index + 1)));
  const upper = point.map((value, index) => round(value + uncertainty * Math.sqrt(index + 1)));
  const delta = start ? round((point[5] - start) / Math.abs(start) * 100, 1) : 0;
  const missing = parsed.rows.reduce((sum, row) => sum + parsed.columns.filter((_, index) => !row[index]).length, 0);
  const cells = Math.max(1, parsed.rows.length * parsed.columns.length);
  const missingPercent = round(missing / cells * 100, 1);
  const direction = slope > 0 ? "hausse" : slope < 0 ? "baisse" : "stabilité";
  const report = engine.generate(`[Données] ${name}`, mode);

  Object.assign(report, {
    query: `[Données] ${name}`,
    type: "dataset",
    headline: `${name} : ${parsed.rows.length} lignes, ${parsed.columns.length} colonnes — ${direction} sur « ${series.name} ».`,
    verdict: missingPercent > 20
      ? { label: "Données à nettoyer", tag: "prudence", tone: "warn" }
      : { label: direction === "hausse" ? "Tendance haussière" : direction === "baisse" ? "Tendance baissière" : "Pas de tendance nette", tag: "signal", tone: direction === "hausse" ? "good" : "info" },
    whatsHappening: {
      title: "Ce qui se passe",
      sentence: `« ${series.name} » présente une ${direction} (moyenne ${round(avg)}).`,
      detail: `${parsed.rows.length} lignes et ${parsed.columns.length} colonnes analysées. ${100 - missingPercent}% des cellules sont renseignées.`,
    },
    whatsNext: {
      title: "Ce qui va se passer",
      sentence: `La projection linéaire atteint ${point[5]} après six périodes (${delta >= 0 ? "+" : ""}${delta}%).`,
      detail: "Projection indicative calculée à partir des dernières valeurs numériques du fichier.",
    },
    chartInsight: `Tendance linéaire sur la colonne « ${series.name} ».`,
    trend,
    predictions: { point, lower, upper },
    predictionDetail: {
      startVal: start,
      last: point[5],
      deltaPct: delta,
      months: point.map((value, index) => ({
        h: `P+${index + 1}`, value, ciLow: lower[index], ciHigh: upper[index],
        deltaPct: start ? round((value - start) / Math.abs(start) * 100, 1) : 0,
        dir: value >= start ? "up" : "down",
      })),
      drivers: [{ title: series.name, text: `${values.length} valeurs numériques utilisées.` }],
      risks: [{ title: "Projection indicative", text: "L'extrapolation suppose que la tendance récente se poursuit." }],
      backtest: [],
      methodo: "<p>Projection linéaire calculée sur les valeurs récentes du fichier importé.</p>",
    },
    confidence: Math.max(10, Math.min(90, Math.round(80 - missingPercent))),
    growth: delta,
    details: {
      ...report.details,
      kpis: [
        { label: "Lignes", value: String(parsed.rows.length), delta: `${parsed.columns.length} colonnes`, dir: "up" },
        { label: "Valeurs manquantes", value: `${missingPercent}%`, delta: "du fichier", dir: missingPercent > 10 ? "down" : "up" },
        { label: `Moyenne · ${series.name}`, value: String(round(avg)), delta: `${values.length} valeurs numériques`, dir: "up" },
      ],
      signals: [{ level: missingPercent > 20 ? "warn" : "good", title: "Complétude", text: `${100 - missingPercent}% des cellules sont renseignées.` }],
    },
    sources: [{ name, cat: "interne", url: "", grade: "A", fresh: "fichier importé", contribution: "données fournies par l'utilisateur" }],
    sourcesNarrative: { count: 1, featured: [{ name, url: "", contribution: "données fournies par l'utilisateur" }] },
    meta: { origin: "dataset", rows: parsed.rows.length, columns: parsed.columns.length, seriesColumn: series.name },
  });
  return report;
}

module.exports = { parse, buildReport };
