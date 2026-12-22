"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const cfg = require("./config");

const id = (prefix) => `${prefix}_${crypto.randomBytes(12).toString("hex")}`;
const dayStart = () => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

function postgresStore() {
  const { Pool } = require("pg");
  const pool = new Pool({
    connectionString: cfg.databaseUrl,
    ssl: cfg.pgSsl ? { rejectUnauthorized: false } : undefined,
    max: 8,
    connectionTimeoutMillis: 8000,
  });
  pool.on("error", (error) => console.error("[postgres] idle connection error:", error.message));
  const query = (sql, params) => pool.query(sql, params);
  const mapUser = (row) => row && ({
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
    provider: row.provider,
    plan: row.plan,
    createdAt: row.created_at,
  });

  return {
    kind: "postgres",
    async init() {
      await query(`CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL DEFAULT '',
        password_hash TEXT, provider TEXT NOT NULL DEFAULT 'password',
        plan TEXT NOT NULL DEFAULT 'free', created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      await query(`CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL)`);
      await query(`CREATE TABLE IF NOT EXISTS analyses (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        query TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'topic', report JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      await query("CREATE INDEX IF NOT EXISTS analyses_user_idx ON analyses (user_id, created_at DESC)");
      await query(`CREATE TABLE IF NOT EXISTS artifacts (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        data JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
      await query(`CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL, items JSONB NOT NULL DEFAULT '[]', created_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
    },
    ping: () => query("SELECT 1"),
    close: () => pool.end(),
    async createUser({ email, name, passwordHash, provider }) {
      const userId = id("u");
      try {
        await query(
          "INSERT INTO users (id,email,name,password_hash,provider) VALUES ($1,$2,$3,$4,$5)",
          [userId, email, name, passwordHash || null, provider || "password"],
        );
      } catch (error) {
        if (error.code === "23505") return null;
        throw error;
      }
      return this.getUserById(userId);
    },
    async getUserByEmail(email) {
      return mapUser((await query("SELECT * FROM users WHERE email=$1", [email])).rows[0]);
    },
    async getUserById(userId) {
      return mapUser((await query("SELECT * FROM users WHERE id=$1", [userId])).rows[0]);
    },
    async setPlan(email, plan) {
      const result = await query("UPDATE users SET plan=$2 WHERE email=$1", [email, plan]);
      return result.rowCount > 0;
    },
    async createSession(tokenHash, userId, expiresAt) {
      await query("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES ($1,$2,$3)", [tokenHash, userId, expiresAt]);
      query("DELETE FROM sessions WHERE expires_at < now()").catch((error) => console.error("[postgres] session cleanup failed:", error.message));
    },
    async getSession(tokenHash) {
      const row = (await query("SELECT user_id FROM sessions WHERE token_hash=$1 AND expires_at > now()", [tokenHash])).rows[0];
      return row ? { userId: row.user_id } : null;
    },
    deleteSession(tokenHash) {
      return query("DELETE FROM sessions WHERE token_hash=$1", [tokenHash]);
    },
    async countAnalysesSince(userId, since) {
      const result = await query("SELECT count(*)::int AS n FROM analyses WHERE user_id=$1 AND created_at >= $2", [userId, since]);
      return Number(result.rows[0].n);
    },
    async addAnalysis(userId, report, freeLimit) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [userId]);
        if (freeLimit !== null) {
          const count = await client.query(
            "SELECT count(*)::int AS n FROM analyses WHERE user_id=$1 AND created_at >= $2",
            [userId, dayStart()],
          );
          if (Number(count.rows[0].n) >= freeLimit) {
            await client.query("ROLLBACK");
            return null;
          }
        }
        const reportId = id("r");
        report.id = reportId;
        await client.query(
          "INSERT INTO analyses (id,user_id,query,kind,report) VALUES ($1,$2,$3,$4,$5)",
          [reportId, userId, report.query, report.kind || "topic", JSON.stringify(report)],
        );
        await client.query("COMMIT");
        return reportId;
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    async listAnalyses(userId, limit = 100) {
      const rows = (await query(
        "SELECT id,query,kind,created_at FROM analyses WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2",
        [userId, limit],
      )).rows;
      return rows.map((row) => ({ id: row.id, query: row.query, kind: row.kind, date: row.created_at.toISOString() }));
    },
    async getAnalysis(userId, reportId) {
      const row = (await query("SELECT report FROM analyses WHERE user_id=$1 AND id=$2", [userId, reportId])).rows[0];
      return row ? row.report : null;
    },
    async addArtifact(userId, data) {
      const artifactId = id("a");
      await query("INSERT INTO artifacts (id,user_id,data) VALUES ($1,$2,$3)", [artifactId, userId, JSON.stringify(data)]);
      await query(
        "DELETE FROM artifacts WHERE user_id=$1 AND id NOT IN (SELECT id FROM artifacts WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50)",
        [userId],
      );
      return { ...data, id: artifactId };
    },
    async listArtifacts(userId) {
      const rows = (await query("SELECT id,data FROM artifacts WHERE user_id=$1 ORDER BY created_at DESC", [userId])).rows;
      return rows.map((row) => ({ ...row.data, id: row.id }));
    },
    deleteArtifact(userId, artifactId) {
      return query("DELETE FROM artifacts WHERE user_id=$1 AND id=$2", [userId, artifactId]);
    },
    async addProject(userId, name) {
      const projectId = id("p");
      const row = (await query(
        "INSERT INTO projects (id,user_id,name) VALUES ($1,$2,$3) RETURNING created_at",
        [projectId, userId, name],
      )).rows[0];
      return { id: projectId, name, items: [], date: row.created_at.toISOString() };
    },
    async listProjects(userId) {
      const rows = (await query(
        "SELECT id,name,items,created_at FROM projects WHERE user_id=$1 ORDER BY created_at DESC",
        [userId],
      )).rows;
      return rows.map((row) => ({ id: row.id, name: row.name, items: row.items, date: row.created_at.toISOString() }));
    },
  };
}

function fileStore() {
  const file = path.join(cfg.dataDir || path.join(os.tmpdir(), "cluster-2-data"), "cluster.json");
  const data = { users: [], sessions: [], analyses: [], artifacts: [], projects: [] };
  const save = () => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temp = `${file}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(temp, file);
  };
  const load = () => {
    try { Object.assign(data, JSON.parse(fs.readFileSync(file, "utf8"))); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
  };
  const userById = (userId) => data.users.find((user) => user.id === userId) || null;
  return {
    kind: "file",
    init: async () => load(),
    ping: async () => {},
    close: async () => {},
    async createUser(input) {
      if (data.users.some((user) => user.email === input.email)) return null;
      const user = { id: id("u"), ...input, plan: "free", createdAt: new Date().toISOString() };
      data.users.push(user); save(); return user;
    },
    async getUserByEmail(email) { return data.users.find((user) => user.email === email) || null; },
    async getUserById(userId) { return userById(userId); },
    async setPlan(email, plan) {
      const user = data.users.find((entry) => entry.email === email);
      if (!user) return false;
      user.plan = plan; save(); return true;
    },
    async createSession(tokenHash, userId, expiresAt) {
      data.sessions = data.sessions.filter((session) => new Date(session.expiresAt) > new Date());
      data.sessions.push({ tokenHash, userId, expiresAt: expiresAt.toISOString() }); save();
    },
    async getSession(tokenHash) {
      const session = data.sessions.find((entry) => entry.tokenHash === tokenHash && new Date(entry.expiresAt) > new Date());
      return session ? { userId: session.userId } : null;
    },
    async deleteSession(tokenHash) { data.sessions = data.sessions.filter((session) => session.tokenHash !== tokenHash); save(); },
    async countAnalysesSince(userId, since) {
      return data.analyses.filter((row) => row.userId === userId && row.date >= new Date(since).toISOString()).length;
    },
    async addAnalysis(userId, report, freeLimit) {
      if (freeLimit !== null && await this.countAnalysesSince(userId, dayStart()) >= freeLimit) return null;
      const reportId = id("r");
      report.id = reportId;
      data.analyses.push({ id: reportId, userId, query: report.query, kind: report.kind || "topic", report: structuredClone(report), date: new Date().toISOString() });
      save();
      return reportId;
    },
    async listAnalyses(userId, limit = 100) {
      return data.analyses.filter((row) => row.userId === userId)
        .sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit)
        .map(({ id: reportId, query, kind, date }) => ({ id: reportId, query, kind, date }));
    },
    async getAnalysis(userId, reportId) {
      return data.analyses.find((row) => row.userId === userId && row.id === reportId)?.report || null;
    },
    async addArtifact(userId, artifact) {
      const entry = { id: id("a"), userId, data: structuredClone(artifact), date: new Date().toISOString() };
      data.artifacts.push(entry);
      data.artifacts = data.artifacts.filter((row) => row.userId !== userId)
        .concat(data.artifacts.filter((row) => row.userId === userId).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50));
      save();
      return { ...artifact, id: entry.id };
    },
    async listArtifacts(userId) {
      return data.artifacts.filter((row) => row.userId === userId)
        .sort((a, b) => b.date.localeCompare(a.date)).map((row) => ({ ...row.data, id: row.id }));
    },
    async deleteArtifact(userId, artifactId) {
      data.artifacts = data.artifacts.filter((row) => !(row.userId === userId && row.id === artifactId)); save();
    },
    async addProject(userId, name) {
      const project = { id: id("p"), userId, name, items: [], date: new Date().toISOString() };
      data.projects.push(project); save();
      return { id: project.id, name, items: [], date: project.date };
    },
    async listProjects(userId) {
      return data.projects.filter((row) => row.userId === userId)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(({ id: projectId, name, items, date }) => ({ id: projectId, name, items, date }));
    },
  };
}

module.exports = {
  create() {
    if (cfg.databaseUrl) return postgresStore();
    if (cfg.production) throw new Error("DATABASE_URL is required in production; refusing non-persistent storage.");
    return fileStore();
  },
};
