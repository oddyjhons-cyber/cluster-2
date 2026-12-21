"use strict";
/* Test de fumée : lance le serveur sur un port libre avec un stockage temporaire. */
const { spawn } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");

const PORT = 4100 + Math.floor(Math.random() * 500);
const BASE = `http://127.0.0.1:${PORT}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cluster-"));
const srv = spawn("node", ["server.js"], { cwd: path.join(__dirname, ".."), env: { ...process.env, PORT, DATA_DIR: dir, ADMIN_TOKEN: "test-admin-token", DATABASE_URL: "", AI_API_KEY: "" }, stdio: ["ignore", "pipe", "pipe"] });
let logs = ""; srv.stdout.on("data", (d) => (logs += d)); srv.stderr.on("data", (d) => (logs += d));

let cookie = "", pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? pass++ : fail++; console.log((cond ? "  ✓ " : "  ✗ ") + name + (cond ? "" : "  → " + JSON.stringify(extra))); };
async function call(method, p, body, opts = {}) {
  const r = await fetch(BASE + p, { method, headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(opts.noCookie ? {} : { cookie }), ...(opts.headers || {}) }, body: body !== undefined ? JSON.stringify(body) : undefined, redirect: "manual" });
  const sc = r.headers.get("set-cookie"); if (sc && !opts.noCookie) cookie = sc.split(";")[0].replace(/=$/, "=");
  let data = null; const t = await r.text(); try { data = JSON.parse(t); } catch { data = t; }
  return { status: r.status, data, headers: r.headers };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  for (let i = 0; i < 50; i++) { try { const r = await fetch(BASE + "/readyz"); if (r.ok) break; } catch {} await sleep(100); }
  console.log("Serveur & santé");
  ok("/healthz = 200", (await call("GET", "/healthz")).status === 200);
  const rz = await call("GET", "/readyz"); ok("/readyz prêt + sujets chargés", rz.status === 200 && rz.data.topics >= 10, rz.data);
  ok("page d'accueil servie", (await call("GET", "/")).status === 200);
  ok("manifest.webmanifest servi", (await call("GET", "/manifest.webmanifest")).headers.get("content-type").includes("manifest"));
  ok("icône 192 servie", (await call("GET", "/assets/icons/icon-192.png")).status === 200);
  ok("server.js NON exposé", (await call("GET", "/server.js")).status === 404);
  ok("traversée de chemin bloquée", [403, 404].includes((await call("GET", "/%2e%2e/server.js")).status));
  ok("engine/base.js NON exposé", (await call("GET", "/engine/base.js")).status === 404);

  console.log("Authentification");
  ok("API sans session = 401", (await call("GET", "/api/me", undefined, { noCookie: true })).status === 401);
  ok("mot de passe court refusé", (await call("POST", "/api/auth/register", { email: "a@b.co", password: "123" }, { noCookie: true })).status === 400);
  ok("email invalide refusé", (await call("POST", "/api/auth/register", { email: "nope", password: "motdepasse1" }, { noCookie: true })).status === 400);
  const reg = await call("POST", "/api/auth/register", { email: "Keny@Test.com", password: "motdepasse1" });
  ok("inscription OK + cookie HttpOnly", reg.status === 200 && /HttpOnly/i.test(reg.headers.get("set-cookie")), reg.data);
  ok("doublon refusé (409)", (await call("POST", "/api/auth/register", { email: "keny@test.com", password: "motdepasse1" }, { noCookie: true })).status === 409);
  const me = await call("GET", "/api/me");
  ok("/api/me → plan free, quota 0/5", me.status === 200 && me.data.plan === "free" && me.data.quota.used === 0 && me.data.quota.limit === 5, me.data);
  const bad = await call("POST", "/api/auth/login", { email: "keny@test.com", password: "faux-mot-de-passe" }, { noCookie: true });
  ok("mauvais mot de passe → 401", bad.status === 401);
  const good = await call("POST", "/api/auth/login", { email: "KENY@test.com", password: "motdepasse1" });
  ok("connexion OK (email insensible à la casse)", good.status === 200);
  ok("CSRF : mauvais Origin refusé", (await call("POST", "/api/analyze", { query: "iPhone 15" }, { headers: { Origin: "https://evil.example" } })).status === 403);

  console.log("Analyses & quota");
  const a1 = await call("POST", "/api/analyze", { query: "iPhone 15" });
  ok("sujet en base → origin=base, avec KPI", a1.status === 200 && a1.data.meta.origin === "base" && a1.data.details.kpis.length > 0, a1.data.meta);
  const a2 = await call("POST", "/api/analyze", { query: "mon petit commerce de beignets" });
  ok("hors base → illustratif, KPI inventés retirés", a2.status === 200 && a2.data.meta.origin === "estimation" && a2.data.meta.illustrative && a2.data.details.kpis.length === 0, a2.data.meta);
  ok("requête trop courte refusée", (await call("POST", "/api/analyze", { query: "a" })).status === 400);
  for (let i = 0; i < 3; i++) await call("POST", "/api/analyze", { query: "tesla" });
  const q5 = await call("GET", "/api/me");
  ok("quota compté côté serveur (5/5)", q5.data.quota.used === 5, q5.data.quota);
  const a6 = await call("POST", "/api/analyze", { query: "bitcoin" });
  ok("6e analyse → 402 quota_exceeded", a6.status === 402 && a6.data.error === "quota_exceeded" && a6.data.requiredPlan === "pro", a6.data);

  console.log("Plans, fichiers, comparaison");
  const csv = "date;ventes;cout;region\n" + Array.from({ length: 40 }, (_, i) => `2026-01-${String(i % 28 + 1).padStart(2, "0")};${(100 + i * 3.5 + (i % 5)).toFixed(1).replace(".", ",")};${(40 + i * 1.2).toFixed(1).replace(".", ",")};${["Nord", "Sud", "Est"][i % 3]}`).join("\n");
  ok("fichier refusé en plan free (402)", (await call("POST", "/api/analyze-file", { name: "d.csv", content: csv })).status === 402);
  ok("comparaison refusée en plan free (402)", (await call("POST", "/api/compare", { a: "tesla", b: "byd" })).status === 402);
  ok("changement de plan sans token refusé", (await call("POST", "/api/admin/plan", { email: "keny@test.com", plan: "business" }, { headers: { Authorization: "Bearer mauvais" } })).status === 403);
  ok("changement de plan avec token OK", (await call("POST", "/api/admin/plan", { email: "keny@test.com", plan: "business" }, { headers: { Authorization: "Bearer test-admin-token" } })).status === 200);
  ok("plan business → illimité", (await call("GET", "/api/me")).data.plan === "business");
  const f = await call("POST", "/api/analyze-file", { name: "ventes.csv", content: csv, mode: "full" });
  ok("analyse de fichier réelle", f.status === 200 && f.data.meta.origin === "dataset" && f.data.meta.rows === 40 && f.data.meta.seriesColumn === "ventes", f.data.meta || f.data);
  ok("séparateur ; et virgule décimale lus", f.data.details && f.data.details.kpis.some((k) => k.label.startsWith("Moyenne") && /1[0-9]{2}|2[0-9]{2}/.test(k.value)), f.data.details?.kpis);
  ok("projection 6 points avec intervalle", f.data.predictions.point.length === 6 && f.data.predictions.lower[0] < f.data.predictions.point[0] && f.data.predictions.upper[0] > f.data.predictions.point[0]);
  ok("tendance haussière détectée", /hausse/.test(f.data.whatsHappening.sentence), f.data.whatsHappening.sentence);
  ok("xlsx → message clair (422)", (await call("POST", "/api/analyze-file", { name: "x.xlsx", content: "zzz" })).status === 422);
  ok("CSV sans colonne numérique → 422", (await call("POST", "/api/analyze-file", { name: "t.csv", content: "a,b\nx,y\nz,w\nq,r" })).status === 422);
  ok("JSON liste d'objets", (await call("POST", "/api/analyze-file", { name: "d.json", content: JSON.stringify(Array.from({ length: 12 }, (_, i) => ({ id: i, prix: 10 + i * 2 }))) })).status === 200);
  const cmp = await call("POST", "/api/compare", { a: "tesla", b: "iPhone 15" });
  ok("comparaison OK en plan payant", cmp.status === 200 && cmp.data.a && cmp.data.b);

  console.log("Historique, artefacts, projets");
  const hist = await call("GET", "/api/history");
  ok("historique serveur", hist.status === 200 && hist.data.length >= 5 && hist.data[0].query, hist.data.length);
  const one = await call("GET", "/api/history/" + hist.data[hist.data.length - 1].id);
  ok("rapport retrouvable par id", one.status === 200 && one.data.query, one.status);
  const art = await call("POST", "/api/artifacts", { title: "Mon artefact", query: "tesla", content: { x: 1 } });
  ok("artefact créé", art.status === 200 && art.data.id);
  ok("artefact listé", (await call("GET", "/api/artifacts")).data.length === 1);
  ok("artefact supprimé", (await call("DELETE", "/api/artifacts/" + art.data.id)).status === 200 && (await call("GET", "/api/artifacts")).data.length === 0);
  ok("projet créé + listé", (await call("POST", "/api/projects", { name: "Alpha" })).status === 200 && (await call("GET", "/api/projects")).data[0].name === "Alpha");

  console.log("Isolation & déconnexion");
  const saved = cookie;
  await call("POST", "/api/auth/register", { email: "autre@test.com", password: "motdepasse2" });
  ok("un autre compte ne voit pas mon historique", (await call("GET", "/api/history")).data.length === 0);
  ok("un autre compte ne lit pas mes rapports", (await call("GET", "/api/history/" + hist.data[0].id)).status === 404);
  ok("un autre compte ne voit pas mes projets", (await call("GET", "/api/projects")).data.length === 0);
  cookie = saved;
  await call("POST", "/api/auth/logout", {});
  ok("après logout → 401", (await call("GET", "/api/me", undefined, { noCookie: false })).status === 401);

  srv.kill("SIGTERM");
  console.log(`\n${pass} réussis, ${fail} échoués`);
  if (fail) console.log("--- logs serveur ---\n" + logs.slice(-1500));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); srv.kill(); process.exit(1); });
