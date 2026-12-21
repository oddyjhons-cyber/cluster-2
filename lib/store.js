"use strict";
/* Couche de stockage.
   - DATABASE_URL défini  → PostgreSQL (package "pg", chargé à la demande)
   - sinon                → fichier JSON local (développement / Termux)
   Même interface dans les deux cas. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const cfg = require("./config");

const rid = (p) => p + "_" + crypto.randomBytes(8).toString("hex");

/* ============================ PostgreSQL ============================ */
function pgStore() {
  let Pool;
  try { ({ Pool } = require("pg")); }
  catch { throw new Error("Le paquet 'pg' est requis quand DATABASE_URL est défini (npm install)."); }

  const pool = new Pool({
    connectionString: cfg.databaseUrl,
    ssl: cfg.pgSsl ? { rejectUnauthorized: false } : undefined,
    max: 8,
    connectionTimeoutMillis: 8000,
  });
  pool.on("error", (e) => console.error("[pg] erreur pool inactif :", e.message));
  const q = (text, params) => pool.query(text, params);

  /* Schéma "cl_" : identique à celui déjà en production (comptes, historique,
     artefacts, projets). On ne supprime ni ne renomme rien : on ne fait qu'AJOUTER
     (colonnes avec IF NOT EXISTS, table cl_sessions). L'ancienne version du serveur
     continue donc de fonctionner sur la même base (retour arrière possible). */
  const user = (r) => r && ({ id: r.id, email: r.email, name: r.name, passwordHash: r.hash, provider: r.provider, plan: r.plan, createdAt: r.created });
  const isNum = (s) => /^\d{1,18}$/.test(String(s));

  return {
    kind: "postgres",
    async init() {
      await q(`CREATE TABLE IF NOT EXISTS cl_users(id uuid primary key default gen_random_uuid(), email text unique not null, name text not null, hash text not null, plan text not null default 'free', created timestamptz default now())`);
      await q(`CREATE TABLE IF NOT EXISTS cl_usage(user_id uuid references cl_users(id) on delete cascade, day date, count int not null default 0, primary key(user_id, day))`);
      await q(`CREATE TABLE IF NOT EXISTS cl_history(id bigserial primary key, user_id uuid references cl_users(id) on delete cascade, query text not null, report jsonb not null, created timestamptz default now())`);
      await q(`CREATE TABLE IF NOT EXISTS cl_artifacts(id text primary key, user_id uuid references cl_users(id) on delete cascade, data jsonb not null, created timestamptz default now())`);
      await q(`CREATE TABLE IF NOT EXISTS cl_projects(id text primary key, user_id uuid references cl_users(id) on delete cascade, name text not null, items jsonb not null default '[]', created timestamptz default now())`);
      // Ajouts (additifs)
      await q(`ALTER TABLE cl_users ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'password'`);
      await q(`ALTER TABLE cl_history ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'topic'`);
      await q(`CREATE TABLE IF NOT EXISTS cl_sessions(token_hash text primary key, user_id uuid not null references cl_users(id) on delete cascade, expires_at timestamptz not null)`);
      await q(`CREATE INDEX IF NOT EXISTS cl_history_user_idx ON cl_history (user_id, created DESC)`);
    },
    async ping() { await q("SELECT 1"); },

    async createUser({ email, name, passwordHash, provider }) {
      try {
        const r = await q("INSERT INTO cl_users (email,name,hash,provider) VALUES ($1,$2,$3,$4) RETURNING *", [email, name, passwordHash || "", provider || "password"]);
        return user(r.rows[0]);
      } catch (e) { if (e.code === "23505") return null; throw e; }
    },
    async getUserByEmail(email) { return user((await q("SELECT * FROM cl_users WHERE email=$1", [email])).rows[0]); },
    async getUserById(id) { return user((await q("SELECT * FROM cl_users WHERE id::text=$1", [String(id)])).rows[0]); },
    async setPlan(email, plan) { return (await q("UPDATE cl_users SET plan=$2 WHERE email=$1", [email, plan])).rowCount > 0; },

    async createSession(tokenHash, userId, expiresAt) {
      await q("INSERT INTO cl_sessions (token_hash,user_id,expires_at) VALUES ($1,$2,$3)", [tokenHash, userId, expiresAt]);
      q("DELETE FROM cl_sessions WHERE expires_at < now()").catch(() => {});
    },
    async getSession(tokenHash) {
      const r = (await q("SELECT user_id FROM cl_sessions WHERE token_hash=$1 AND expires_at > now()", [tokenHash])).rows[0];
      return r ? { userId: r.user_id } : null;
    },
    async deleteSession(tokenHash) { await q("DELETE FROM cl_sessions WHERE token_hash=$1", [tokenHash]); },

    async addAnalysis(userId, query, kind, report) {
      const r = await q("INSERT INTO cl_history (user_id,query,kind,report) VALUES ($1,$2,$3,$4) RETURNING id", [userId, query, kind, JSON.stringify(report)]);
      // compteur journalier de l'ancienne version, tenu à jour pour que le retour arrière reste cohérent
      await q("INSERT INTO cl_usage(user_id,day,count) VALUES ($1,(now() at time zone 'utc')::date,1) ON CONFLICT(user_id,day) DO UPDATE SET count=cl_usage.count+1", [userId]).catch(() => {});
      return String(r.rows[0].id);
    },
    async listAnalyses(userId, limit) {
      const rows = (await q("SELECT id,query,kind,created FROM cl_history WHERE user_id=$1 ORDER BY id DESC LIMIT $2", [userId, limit])).rows;
      return rows.map((r) => ({ id: String(r.id), query: r.query, kind: r.kind, date: r.created.toISOString() }));
    },
    async getAnalysis(userId, id) {
      if (!isNum(id)) return null;
      const r = (await q("SELECT report FROM cl_history WHERE user_id=$1 AND id=$2", [userId, id])).rows[0];
      return r ? r.report : null;
    },
    async countAnalysesSince(userId, sinceIso) {
      return Number((await q("SELECT count(*)::int AS n FROM cl_history WHERE user_id=$1 AND created >= $2", [userId, sinceIso])).rows[0].n);
    },

    async addArtifact(userId, data) {
      const id = rid("a");
      await q("INSERT INTO cl_artifacts (id,user_id,data) VALUES ($1,$2,$3)", [id, userId, JSON.stringify(data)]);
      return { ...data, id };
    },
    async listArtifacts(userId) {
      return (await q("SELECT id,data FROM cl_artifacts WHERE user_id=$1 ORDER BY created DESC LIMIT 50", [userId])).rows.map((r) => ({ ...r.data, id: r.id }));
    },
    async deleteArtifact(userId, id) { await q("DELETE FROM cl_artifacts WHERE user_id=$1 AND id=$2", [userId, id]); },

    async addProject(userId, name) {
      const id = rid("p");
      const r = (await q("INSERT INTO cl_projects (id,user_id,name) VALUES ($1,$2,$3) RETURNING created", [id, userId, name])).rows[0];
      return { id, name, items: [], date: r.created.toISOString() };
    },
    async listProjects(userId) {
      return (await q("SELECT id,name,items,created FROM cl_projects WHERE user_id=$1 ORDER BY created DESC LIMIT 30", [userId]))
        .rows.map((r) => ({ id: r.id, name: r.name, items: r.items, date: r.created.toISOString() }));
    },
  };
}

/* ============================ Fichier JSON ============================ */
function fileStore() {
  const file = path.join(cfg.dataDir, "cluster.json");
  let db = { users: [], sessions: [], analyses: [], artifacts: [], projects: [] };
  let timer = null;

  function save() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        fs.mkdirSync(cfg.dataDir, { recursive: true });
        const tmp = file + ".tmp";
        fs.writeFileSync(tmp, JSON.stringify(db));
        fs.renameSync(tmp, file);
      } catch (e) { console.error("[file-store] écriture impossible :", e.message); }
    }, 150);
  }
  process.on("exit", () => { try { if (timer) { fs.mkdirSync(cfg.dataDir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(db)); } } catch {} });

  return {
    kind: "file",
    async init() {
      try { db = { ...db, ...JSON.parse(fs.readFileSync(file, "utf8")) }; } catch (e) { if (e.code !== "ENOENT") throw e; }
    },
    async ping() {},
    async createUser({ email, name, passwordHash, provider }) {
      if (db.users.some((u) => u.email === email)) return null;
      const u = { id: rid("u"), email, name, passwordHash: passwordHash || null, provider: provider || "password", plan: "free", createdAt: new Date().toISOString() };
      db.users.push(u); save(); return u;
    },
    async getUserByEmail(email) { return db.users.find((u) => u.email === email) || null; },
    async getUserById(id) { return db.users.find((u) => u.id === id) || null; },
    async setPlan(email, plan) { const u = db.users.find((x) => x.email === email); if (!u) return false; u.plan = plan; save(); return true; },

    async createSession(tokenHash, userId, expiresAt) {
      const now = Date.now();
      db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
      db.sessions.push({ tokenHash, userId, expiresAt: expiresAt.toISOString() }); save();
    },
    async getSession(tokenHash) {
      const s = db.sessions.find((x) => x.tokenHash === tokenHash && new Date(x.expiresAt).getTime() > Date.now());
      return s ? { userId: s.userId } : null;
    },
    async deleteSession(tokenHash) { db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash); save(); },

    async addAnalysis(userId, query, kind, report) {
      const id = rid("r");
      db.analyses.push({ id, userId, query, kind, report, date: new Date().toISOString() });
      db.analyses = db.analyses.filter((a) => a.userId !== userId).concat(db.analyses.filter((a) => a.userId === userId).slice(-300));
      save(); return id;
    },
    async listAnalyses(userId, limit) {
      return db.analyses.filter((a) => a.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit)
        .map((a) => ({ id: a.id, query: a.query, kind: a.kind, date: a.date }));
    },
    async getAnalysis(userId, id) { return db.analyses.find((a) => a.userId === userId && a.id === id)?.report || null; },
    async countAnalysesSince(userId, sinceIso) { return db.analyses.filter((a) => a.userId === userId && a.date >= sinceIso).length; },

    async addArtifact(userId, data) {
      const a = { id: rid("a"), userId, data, date: new Date().toISOString() };
      db.artifacts.push(a);
      const mine = db.artifacts.filter((x) => x.userId === userId).sort((x, y) => y.date.localeCompare(x.date));
      const drop = new Set(mine.slice(50).map((x) => x.id));
      db.artifacts = db.artifacts.filter((x) => !drop.has(x.id));
      save(); return { ...data, id: a.id };
    },
    async listArtifacts(userId) {
      return db.artifacts.filter((a) => a.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).map((a) => ({ ...a.data, id: a.id }));
    },
    async deleteArtifact(userId, id) { db.artifacts = db.artifacts.filter((a) => !(a.userId === userId && a.id === id)); save(); },

    async addProject(userId, name) {
      const p = { id: rid("p"), userId, name, items: [], date: new Date().toISOString() };
      db.projects.push(p); save(); return { id: p.id, name, items: [], date: p.date };
    },
    async listProjects(userId) {
      return db.projects.filter((p) => p.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).map((p) => ({ id: p.id, name: p.name, items: p.items, date: p.date }));
    },
  };
}

module.exports = { create: () => (cfg.databaseUrl ? pgStore() : fileStore()) };
