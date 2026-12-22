"use strict";

const path = require("path");
const os = require("os");

const env = process.env;

module.exports = {
  production: env.NODE_ENV === "production" || Boolean(env.RAILWAY_ENVIRONMENT),
  port: Number.parseInt(env.PORT, 10) || 3000,
  databaseUrl: env.DATABASE_URL || "",
  pgSsl: env.PGSSL === "true",
  dataDir: env.DATA_DIR || path.join(os.tmpdir(), "cluster-2-data"),
  publicDir: path.join(__dirname, ".."),
  sessionDays: 30,
  freeDailyLimit: Number.parseInt(env.FREE_DAILY_LIMIT, 10) || 5,
  googleClientId: env.GOOGLE_CLIENT_ID || "",
  adminToken: env.ADMIN_TOKEN || "",
};
