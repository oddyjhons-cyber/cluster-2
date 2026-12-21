"use strict";
/* Cluster — serveur HTTP (Node ≥ 18, aucune dépendance obligatoire).
   Écoute immédiatement sur process.env.PORT ; /healthz répond toujours,
   même si la base de données est encore en train de démarrer. */
const http = require("http");
const crypto = require("crypto");
const cfg = require("./lib/config");
const H = require("./lib/http");
const A = require("./lib/auth");
const engine = require("./lib/engine");
const ai = require("./lib/ai");
const dataset = require("./lib/dataset");
let store = null; // créé dans startDb() : une erreur de config ne doit JAMAIS faire planter le process

const { HttpError } = H;
let dbReady = false, dbError = null;

const normEmail = (e) => String(e || "").trim().toLowerCase();
const dayStartIso = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.toISOString(); };
const cleanText = (s, max) => String(s || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);

async function sessionPayload(user) {
  const free = user.plan === "free";
  const used = free ? await store.countAnalysesSince(user.id, dayStartIso()) : 0;
  return {
    user: A.publicUser(user),
    plan: user.plan,
    quota: { used, limit: free ? cfg.freeDailyLimit : 999999, period: "day", date: dayStartIso().slice(0, 10) },
  };
}

function needPlan(user, ...plans) {
  if (!plans.includes(user.plan)) throw new HttpError(402, "upgrade_required", { requiredPlan: plans.includes("pro") ? "pro" : "business" });
}

async function buildTopicReport(query) {
  const report = engine.generate(query);
  if (report.meta?.origin === "base") return report;
  // Sujet hors base : on retire les chiffres de marché inventés, on tente l'IA, on signale l'illustratif.
  if (report.details) { report.details.kpis = []; report.details.signals = []; }
  report.marketSizeMd = null; report.share = null;
  report.meta = { ...report.meta, illustrative: true };
  return ai.enrich(query, report);
}

/* ------------------------------ Routes API ------------------------------ */
const routes = [];
const route = (method, pattern, handler, opts = {}) => routes.push({ method, re: new RegExp("^" + pattern + "$"), handler, ...opts });

route("GET", "/api/config", async () => ({ googleClientId: cfg.googleClientId || null, whatsappNumber: cfg.whatsappNumber, freeDailyLimit: cfg.freeDailyLimit }), { noAuth: true });

async function doRegister(ctx, { minPw, legacy }) {
  const ip = H.clientIp(ctx.req);
  if (!H.rateLimit("reg:" + ip, 10, 3600e3)) throw new HttpError(429, "too_many_requests");
  const { email, password, name } = ctx.body;
  const e = normEmail(email);
  if (!A.validEmail(e)) throw new HttpError(400, legacy ? "Email invalide." : "invalid_email");
  if (typeof password !== "string" || password.length < minPw || password.length > 200)
    throw new HttpError(400, legacy ? "Le mot de passe doit contenir au moins 6 caractères." : "weak_password");
  const user = await store.createUser({ email: e, name: cleanText(name, 60) || e.split("@")[0], passwordHash: await A.hashPassword(password), provider: "password" });
  if (!user) throw new HttpError(409, legacy ? "Un compte existe déjà avec cet email." : "email_taken");
  await A.startSession(store, ctx.req, ctx.res, user.id);
  return legacy ? sessionPayload(user) : { user: A.publicUser(user) };
}

async function doLogin(ctx, { legacy }) {
  const ip = H.clientIp(ctx.req);
  const e = normEmail(ctx.body.email);
  if (!H.rateLimit("login:" + ip + ":" + e, 8, 15 * 60e3)) throw new HttpError(429, "too_many_requests");
  const user = A.validEmail(e) ? await store.getUserByEmail(e) : null;
  // Même coût de calcul que l'utilisateur existe ou non (évite de révéler quels emails existent)
  const ok = await A.verifyPassword(String(ctx.body.password || ""), user?.passwordHash || "scrypt$00$00");
  if (!user || !ok) throw new HttpError(401, legacy ? "Email ou mot de passe incorrect." : "invalid_credentials");
  await A.startSession(store, ctx.req, ctx.res, user.id);
  return legacy ? sessionPayload(user) : { user: A.publicUser(user) };
}

route("POST", "/api/auth/register", (ctx) => doRegister(ctx, { minPw: 8 }), { noAuth: true });
route("POST", "/api/auth/login", (ctx) => doLogin(ctx, { legacy: false }), { noAuth: true });

/* Anciennes routes (version précédente en production) : gardées pour les PWA déjà installées. */
route("POST", "/api/signup", (ctx) => doRegister(ctx, { minPw: 6, legacy: true }), { noAuth: true });
route("POST", "/api/login", (ctx) => doLogin(ctx, { legacy: true }), { noAuth: true });
route("POST", "/api/logout", async (ctx) => { await A.endSession(store, ctx.req, ctx.res); return { ok: true }; }, { noAuth: true });
route("POST", "/api/checkout", async () => { throw new HttpError(501, "Contacte-nous pour changer de plan."); });

route("POST", "/api/auth/google", async (ctx) => {
  if (!H.rateLimit("goog:" + H.clientIp(ctx.req), 20, 3600e3)) throw new HttpError(429, "too_many_requests");
  const g = await A.verifyGoogleToken(String(ctx.body.credential || ""));
  let user = await store.getUserByEmail(g.email);
  if (!user) user = await store.createUser({ email: g.email, name: cleanText(g.name, 60), passwordHash: null, provider: "google" });
  await A.startSession(store, ctx.req, ctx.res, user.id);
  return { user: A.publicUser(user) };
}, { noAuth: true });

route("POST", "/api/auth/logout", async (ctx) => { await A.endSession(store, ctx.req, ctx.res); return { ok: true }; }, { noAuth: true });

route("GET", "/api/me", async (ctx) => sessionPayload(ctx.user));

route("POST", "/api/analyze", async (ctx) => {
  const q = cleanText(ctx.body.query, 200);
  if (q.length < 2) throw new HttpError(400, "query_too_short");
  if (!H.rateLimit("an:" + ctx.user.id, 20, 60e3)) throw new HttpError(429, "too_many_requests");
  if (ctx.user.plan === "free" && (await store.countAnalysesSince(ctx.user.id, dayStartIso())) >= cfg.freeDailyLimit)
    throw new HttpError(402, "quota_exceeded", { requiredPlan: "pro" });
  const report = await buildTopicReport(q);
  report.id = await store.addAnalysis(ctx.user.id, q, "topic", report);
  return report;
});

route("POST", "/api/analyze-file", async (ctx) => {
  needPlan(ctx.user, "business");
  const name = cleanText(ctx.body.name, 120) || "fichier";
  if (typeof ctx.body.content !== "string") throw new HttpError(400, "content_required");
  let report;
  try { report = dataset.buildReport(name, dataset.parseFile(name, ctx.body.content), ctx.body.mode); }
  catch (e) { if (e.userMessage) throw new HttpError(422, e.message, { message: e.userMessage }); throw e; }
  report.id = await store.addAnalysis(ctx.user.id, report.query, "dataset", report);
  return report;
}, { bodyLimit: cfg.maxUploadBytes + 4096 });

route("POST", "/api/compare", async (ctx) => {
  needPlan(ctx.user, "pro", "business");
  const a = cleanText(ctx.body.a, 200), b = cleanText(ctx.body.b, 200);
  if (a.length < 2 || b.length < 2) throw new HttpError(400, "missing_operands");
  const [ra, rb] = await Promise.all([buildTopicReport(a), buildTopicReport(b)]);
  return { a: ra, b: rb };
});

route("GET", "/api/history", async (ctx) => store.listAnalyses(ctx.user.id, 100));
route("GET", "/api/history/([\\w-]+)", async (ctx, id) => {
  const r = await store.getAnalysis(ctx.user.id, id);
  if (!r) throw new HttpError(404, "not_found");
  return r;
});

route("GET", "/api/artifacts", async (ctx) => store.listArtifacts(ctx.user.id));
route("POST", "/api/artifacts", async (ctx) => {
  const b = ctx.body || {};
  const data = { title: cleanText(b.title, 160), query: cleanText(b.query, 200), type: cleanText(b.type, 40), content: b.content === undefined ? undefined : JSON.parse(JSON.stringify(b.content)), date: new Date().toISOString() };
  if (JSON.stringify(data).length > 400 * 1024) throw new HttpError(413, "payload_too_large");
  return store.addArtifact(ctx.user.id, { ...b, ...data });
}, { bodyLimit: 512 * 1024 });
route("DELETE", "/api/artifacts/([\\w-]+)", async (ctx, id) => { await store.deleteArtifact(ctx.user.id, id); return { ok: true }; });

route("GET", "/api/projects", async (ctx) => store.listProjects(ctx.user.id));
route("POST", "/api/projects", async (ctx) => {
  const name = cleanText(ctx.body.name, 80);
  if (!name) throw new HttpError(400, "name_required");
  return store.addProject(ctx.user.id, name);
});

route("POST", "/api/export/pdf", async (ctx) => { needPlan(ctx.user, "pro", "business"); return { url: null, mode: "blob" }; });

/* Changement de plan manuel (paiement WhatsApp) : protégé par ADMIN_TOKEN */
route("POST", "/api/admin/plan", async (ctx) => {
  const given = String(ctx.req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given), b = Buffer.from(cfg.adminToken);
  if (!cfg.adminToken || a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new HttpError(403, "forbidden");
  if (!["free", "pro", "business"].includes(ctx.body.plan)) throw new HttpError(400, "invalid_plan");
  if (!(await store.setPlan(normEmail(ctx.body.email), ctx.body.plan))) throw new HttpError(404, "user_not_found");
  return { ok: true };
}, { noAuth: true });

/* ------------------------------ Dispatcher ------------------------------ */
async function handleApi(req, res, pathname) {
  if (!dbReady) throw new HttpError(503, "database_unavailable");
  const r = routes.find((x) => x.method === req.method && x.re.test(pathname));
  if (!r) {
    if (routes.some((x) => x.re.test(pathname))) throw new HttpError(405, "method_not_allowed");
    throw new HttpError(404, "not_found");
  }
  if (req.method !== "GET" && !H.sameOrigin(req)) throw new HttpError(403, "bad_origin");
  const body = req.method === "POST" ? await H.readJson(req, r.bodyLimit || 64 * 1024) : {};
  const ctx = { req, res, body, user: null };
  if (!r.noAuth) ctx.user = await A.requireUser(store, req);
  const m = pathname.match(r.re);
  return r.handler(ctx, ...m.slice(1));
}

const server = http.createServer(async (req, res) => {
  const t0 = Date.now();
  let pathname = "/";
  try { pathname = new URL(req.url, "http://x").pathname; } catch { return H.send(res, 400, "Bad request"); }
  try {
    if (pathname === "/healthz" || pathname === "/health") return H.send(res, 200, "ok", { "Content-Type": "text/plain" });
    if (pathname === "/readyz") {
      if (!dbReady) return H.json(res, 503, { ready: false, error: dbError });
      try { await store.ping(); return H.json(res, 200, { ready: true, db: store.kind, topics: engine.topics(), ai: ai.enabled() }); }
      catch (e) { return H.json(res, 503, { ready: false, error: e.message }); }
    }
    if (pathname.startsWith("/api/")) {
      const out = await handleApi(req, res, pathname);
      return H.json(res, 200, out);
    }
    if (req.method !== "GET" && req.method !== "HEAD") return H.send(res, 405, "Method not allowed");
    return H.serveStatic(req, res, cfg.publicDir);
  } catch (e) {
    if (e instanceof HttpError) return H.json(res, e.status, { error: e.code, ...e.extra });
    console.error(`[err] ${req.method} ${pathname}:`, e);
    return H.json(res, 500, { error: "internal_error" });
  } finally {
    if (pathname.startsWith("/api/")) console.log(`${req.method} ${pathname} ${res.statusCode} ${Date.now() - t0}ms`);
  }
});

server.keepAliveTimeout = 65e3; // > timeout du proxy Railway
server.listen(cfg.port, "0.0.0.0", () => console.log(`[cluster] écoute sur :${cfg.port} (${cfg.isProd ? "production" : "dev"})`));

async function startDb(attempt = 1) {
  try {
    if (!store) store = require("./lib/store").create();
    await store.init();
    engine.init();
    dbReady = true; dbError = null;
    console.log(`[cluster] prêt · stockage=${store.kind} · sujets=${engine.topics()} · ia=${ai.enabled() ? cfg.ai.model : "désactivée"}`);
    if (store.kind === "file" && cfg.isProd) console.warn("[cluster] ⚠ DATABASE_URL absent : données dans un fichier local, PERDUES à chaque redéploiement. Ajoute Postgres sur Railway.");
  } catch (e) {
    dbError = e.message;
    console.error(`[cluster] init échouée (tentative ${attempt}) :`, e.message);
    setTimeout(() => startDb(attempt + 1), Math.min(30e3, 2e3 * attempt));
  }
}
startDb();

process.on("unhandledRejection", (e) => console.error("[unhandledRejection]", e));
for (const sig of ["SIGTERM", "SIGINT"]) process.on(sig, () => { console.log("[cluster] arrêt"); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
