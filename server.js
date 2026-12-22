"use strict";

const http = require("http");
const crypto = require("crypto");
const cfg = require("./lib/config");
const H = require("./lib/http");
const A = require("./lib/auth");
const engine = require("./lib/engine");
const dataset = require("./lib/dataset");

const { HttpError } = H;
const routes = [];
let store = null;
let dbReady = false;
let dbError = null;

const route = (method, pattern, handler, options = {}) => routes.push({
  method,
  pattern: new RegExp(`^${pattern}$`),
  handler,
  ...options,
});

const normalizeEmail = (value) => String(value || "").trim().toLowerCase();
const cleanText = (value, max) => String(value || "")
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
  .trim()
  .slice(0, max);
const dayStart = () => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  return date;
};
const planLimit = (user) => user.plan === "free" ? cfg.freeDailyLimit : null;

async function sessionPayload(user) {
  const limit = planLimit(user);
  const used = limit === null ? 0 : await store.countAnalysesSince(user.id, dayStart());
  return {
    user: A.publicUser(user),
    plan: user.plan,
    quota: { used, limit: limit ?? 999999, period: "day", date: dayStart().toISOString().slice(0, 10) },
  };
}

function requirePlan(user, ...plans) {
  if (!plans.includes(user.plan)) {
    throw new HttpError(402, "upgrade_required", { requiredPlan: plans.includes("pro") ? "pro" : "business" });
  }
}

route("GET", "/api/config", async () => ({
  googleClientId: cfg.googleClientId || null,
  freeDailyLimit: cfg.freeDailyLimit,
}), { noAuth: true });

route("POST", "/api/auth/register", async (ctx) => {
  const ip = H.clientIp(ctx.req);
  if (!H.rateLimit(`register:${ip}`, 10, 60 * 60e3)) throw new HttpError(429, "too_many_requests");
  const email = normalizeEmail(ctx.body.email);
  const password = ctx.body.password;
  if (!A.validEmail(email)) throw new HttpError(400, "invalid_email");
  if (typeof password !== "string" || password.length < 6 || password.length > 200)
    throw new HttpError(400, "weak_password");

  const user = await store.createUser({
    email,
    name: cleanText(ctx.body.name, 60) || email.split("@")[0],
    passwordHash: await A.hashPassword(password),
    provider: "password",
  });
  if (!user) throw new HttpError(409, "email_taken");
  await A.startSession(store, ctx.req, ctx.res, user.id);
  return { user: A.publicUser(user) };
}, { noAuth: true });

route("POST", "/api/auth/login", async (ctx) => {
  const email = normalizeEmail(ctx.body.email);
  const password = typeof ctx.body.password === "string" ? ctx.body.password : "";
  const ip = H.clientIp(ctx.req);
  if (!H.rateLimit(`login:${ip}:${email}`, 8, 15 * 60e3)) throw new HttpError(429, "too_many_requests");
  const user = A.validEmail(email) ? await store.getUserByEmail(email) : null;
  const valid = await A.verifyPassword(password.slice(0, 200), user?.passwordHash || "");
  if (!user || !valid || password.length > 200) throw new HttpError(401, "invalid_credentials");
  await A.startSession(store, ctx.req, ctx.res, user.id);
  return { user: A.publicUser(user) };
}, { noAuth: true });

route("POST", "/api/auth/google", async (ctx) => {
  if (!H.rateLimit(`google:${H.clientIp(ctx.req)}`, 20, 60 * 60e3))
    throw new HttpError(429, "too_many_requests");
  const verified = await A.verifyGoogleToken(String(ctx.body.credential || ""));
  let user = await store.getUserByEmail(verified.email);
  if (!user) {
    user = await store.createUser({
      email: verified.email,
      name: cleanText(verified.name, 60),
      passwordHash: null,
      provider: "google",
    });
    if (!user) user = await store.getUserByEmail(verified.email);
  }
  if (!user) throw new HttpError(500, "account_creation_failed");
  await A.startSession(store, ctx.req, ctx.res, user.id);
  return { user: A.publicUser(user) };
}, { noAuth: true });

route("POST", "/api/auth/logout", async (ctx) => {
  await A.endSession(store, ctx.req, ctx.res);
  return { ok: true };
}, { noAuth: true });

route("GET", "/api/me", async (ctx) => sessionPayload(ctx.user));

route("POST", "/api/analyze", async (ctx) => {
  const query = cleanText(ctx.body.query, 200);
  if (query.length < 2) throw new HttpError(400, "query_too_short");
  if (!H.rateLimit(`analyze:${ctx.user.id}`, 20, 60e3)) throw new HttpError(429, "too_many_requests");
  const limit = planLimit(ctx.user);
  if (limit !== null && await store.countAnalysesSince(ctx.user.id, dayStart()) >= limit)
    throw new HttpError(402, "quota_exceeded", { requiredPlan: "pro" });

  const report = engine.generate(query);
  if (!await store.addAnalysis(ctx.user.id, report, limit))
    throw new HttpError(402, "quota_exceeded", { requiredPlan: "pro" });
  return report;
});

route("POST", "/api/analyze-file", async (ctx) => {
  requirePlan(ctx.user, "business");
  const name = cleanText(ctx.body.name, 120) || "fichier";
  const mode = cleanText(ctx.body.mode, 30) || "full";
  if (typeof ctx.body.content !== "string") throw new HttpError(400, "content_required");
  let report;
  try {
    report = dataset.buildReport(name, dataset.parse(name, ctx.body.content), mode);
  } catch (error) {
    if (error.userMessage) throw new HttpError(422, error.message, { message: error.userMessage });
    throw error;
  }
  report.kind = "dataset";
  if (!await store.addAnalysis(ctx.user.id, report, null))
    throw new HttpError(500, "analysis_save_failed");
  return report;
}, { bodyLimit: 8 * 1024 * 1024 + 4096 });

route("POST", "/api/compare", async (ctx) => {
  requirePlan(ctx.user, "pro", "business");
  const a = cleanText(ctx.body.a, 200);
  const b = cleanText(ctx.body.b, 200);
  if (a.length < 2 || b.length < 2) throw new HttpError(400, "missing_operands");
  return { a: engine.generate(a), b: engine.generate(b) };
});

route("GET", "/api/history", async (ctx) => store.listAnalyses(ctx.user.id, 100));
route("GET", "/api/history/([\\w-]+)", async (ctx, id) => {
  const report = await store.getAnalysis(ctx.user.id, id);
  if (!report) throw new HttpError(404, "not_found");
  return report;
});

route("GET", "/api/artifacts", async (ctx) => store.listArtifacts(ctx.user.id));
route("POST", "/api/artifacts", async (ctx) => {
  const body = ctx.body;
  const data = {
    title: cleanText(body.title, 160),
    query: cleanText(body.query, 200),
    type: cleanText(body.type, 40),
    verdict: cleanText(body.verdict, 100),
    insight: cleanText(body.insight, 1000),
    content: body.content,
    date: new Date().toISOString(),
  };
  if (JSON.stringify(data).length > 400 * 1024) throw new HttpError(413, "payload_too_large");
  return store.addArtifact(ctx.user.id, data);
}, { bodyLimit: 512 * 1024 });
route("DELETE", "/api/artifacts/([\\w-]+)", async (ctx, id) => {
  await store.deleteArtifact(ctx.user.id, id);
  return { ok: true };
});

route("GET", "/api/projects", async (ctx) => store.listProjects(ctx.user.id));
route("POST", "/api/projects", async (ctx) => {
  const name = cleanText(ctx.body.name, 80);
  if (!name) throw new HttpError(400, "name_required");
  return store.addProject(ctx.user.id, name);
});

route("POST", "/api/checkout", async () => {
  throw new HttpError(501, "payment_not_configured");
});
route("POST", "/api/export/pdf", async (ctx) => {
  requirePlan(ctx.user, "pro", "business");
  return { url: null, mode: "blob" };
});

route("POST", "/api/admin/plan", async (ctx) => {
  const given = Buffer.from(String(ctx.req.headers.authorization || "").replace(/^Bearer\s+/i, ""));
  const expected = Buffer.from(cfg.adminToken);
  if (!cfg.adminToken || given.length !== expected.length || !crypto.timingSafeEqual(given, expected))
    throw new HttpError(403, "forbidden");
  const email = normalizeEmail(ctx.body.email);
  const plan = ctx.body.plan;
  if (!["free", "pro", "business"].includes(plan)) throw new HttpError(400, "invalid_plan");
  const user = await store.getUserByEmail(email);
  if (!user) throw new HttpError(404, "user_not_found");
  await store.setPlan(email, plan);
  return { ok: true };
}, { noAuth: true });

async function handleApi(req, res, pathname) {
  if (!dbReady) throw new HttpError(503, "database_unavailable");
  const match = routes.find((entry) => entry.method === req.method && entry.pattern.test(pathname));
  if (!match) {
    if (routes.some((entry) => entry.pattern.test(pathname))) throw new HttpError(405, "method_not_allowed");
    throw new HttpError(404, "not_found");
  }
  if (req.method !== "GET" && !H.sameOrigin(req)) throw new HttpError(403, "bad_origin");
  const body = req.method === "POST" ? await H.readJson(req, match.bodyLimit || 64 * 1024) : {};
  const ctx = { req, res, body, user: null };
  if (!match.noAuth) ctx.user = await A.requireUser(store, req);
  const captures = pathname.match(match.pattern).slice(1);
  return match.handler(ctx, ...captures);
}

const server = http.createServer(async (req, res) => {
  const pathname = (() => {
    try { return new URL(req.url, "http://localhost").pathname; }
    catch { return null; }
  })();
  if (!pathname) return H.json(res, 400, { error: "invalid_path" });

  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  try {
    if (pathname === "/healthz") return H.json(res, 200, { status: "ok" });
    if (pathname === "/readyz") {
      if (!dbReady) return H.json(res, 503, { ready: false, error: dbError || "database_unavailable" });
      await store.ping();
      return H.json(res, 200, { ready: true, database: store.kind });
    }
    if (pathname.startsWith("/api/")) return H.json(res, 200, await handleApi(req, res, pathname));
    if (req.method !== "GET" && req.method !== "HEAD")
      return H.json(res, 405, { error: "method_not_allowed" });
    return H.serveStatic(req, res, cfg.publicDir);
  } catch (error) {
    if (error instanceof HttpError) return H.json(res, error.status, { error: error.code, ...error.extra });
    console.error(`[server] ${req.method} ${pathname}:`, error);
    return H.json(res, 500, { error: "internal_error" });
  }
});

server.keepAliveTimeout = 65e3;
server.listen(cfg.port, "0.0.0.0", () => console.log(`[cluster-2] listening on :${cfg.port}`));

async function startStore(attempt = 1) {
  try {
    if (!store) store = require("./lib/store").create();
    await store.init();
    engine.init();
    await store.ping();
    dbReady = true;
    dbError = null;
    console.log(`[cluster-2] ready · storage=${store.kind}`);
  } catch (error) {
    dbReady = false;
    dbError = error.message;
    console.error(`[cluster-2] database initialization failed (attempt ${attempt}):`, error.message);
    setTimeout(() => startStore(attempt + 1), Math.min(30e3, 2e3 * attempt)).unref();
  }
}

startStore();
process.on("unhandledRejection", (error) => console.error("[unhandledRejection]", error));
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    server.close(async () => {
      try { await store?.close(); } finally { process.exit(0); }
    });
    setTimeout(() => process.exit(1), 5000).unref();
  });
}
