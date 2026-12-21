"use strict";
/* Configuration centralisée — tout vient des variables d'environnement.
   Aucun secret n'est écrit dans le code. */
const path = require("path");

const env = process.env;
const isProd = env.NODE_ENV === "production" || !!env.RAILWAY_ENVIRONMENT;

module.exports = {
  isProd,
  port: parseInt(env.PORT, 10) || 3000, // Railway injecte PORT
  databaseUrl: env.DATABASE_URL || "",
  pgSsl: env.PGSSL === "true",
  dataDir: env.DATA_DIR || path.join(__dirname, "..", "data"),
  publicDir: path.join(__dirname, "..", "public"),
  engineDir: path.join(__dirname, "..", "engine"),

  sessionDays: 30,
  freeDailyLimit: parseInt(env.FREE_DAILY_LIMIT, 10) || 5,
  maxUploadBytes: 8 * 1024 * 1024, // contenu texte envoyé en JSON

  // IA (clé Google / Gemini) — UNIQUEMENT via variable d'environnement
  ai: {
    provider: (env.AI_PROVIDER || "gemini").toLowerCase(),
    key: env.AI_API_KEY || env.GOOGLE_API_KEY || env.GEMINI_API_KEY || "",
    model: env.AI_MODEL || "gemini-2.0-flash",
    timeoutMs: 25000,
  },

  googleClientId: env.GOOGLE_CLIENT_ID || "",
  adminToken: env.ADMIN_TOKEN || "",
  whatsappNumber: env.WHATSAPP_NUMBER || "242065169224",
};
