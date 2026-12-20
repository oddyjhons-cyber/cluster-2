import express from 'express';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(root, 'public');
const PROD = process.env.NODE_ENV === 'production';
const SECRET = process.env.SESSION_SECRET || (PROD ? null : 'dev-secret');
if (!SECRET) throw new Error('SESSION_SECRET manquant');
const FREE_DAILY_LIMIT = 5;

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: PROD && process.env.DATABASE_URL && !/\.railway\.internal/.test(process.env.DATABASE_URL) ? { rejectUnauthorized: false } : false,
});
const q = (sql, p) => pool.query(sql, p);

// Moteur d'analyse : on exécute llm.js (et sa base) côté serveur, sans le navigateur.
const sandbox = { console }; sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ['base.js', 'llm.js']) vm.runInContext(fs.readFileSync(path.join(pub, f), 'utf8'), sandbox, { filename: f });
const generate = (query, mode) => sandbox.LLM.generateSync(query, mode);

await q(`
create table if not exists cl_users(id uuid primary key default gen_random_uuid(), email text unique not null, name text not null, hash text not null, plan text not null default 'free', created timestamptz default now());
create table if not exists cl_usage(user_id uuid references cl_users(id) on delete cascade, day date, count int not null default 0, primary key(user_id, day));
create table if not exists cl_history(id bigserial primary key, user_id uuid references cl_users(id) on delete cascade, query text not null, report jsonb not null, created timestamptz default now());
create table if not exists cl_artifacts(id text primary key, user_id uuid references cl_users(id) on delete cascade, data jsonb not null, created timestamptz default now());
create table if not exists cl_projects(id text primary key, user_id uuid references cl_users(id) on delete cascade, name text not null, items jsonb not null default '[]', created timestamptz default now());
`);

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
const wrap = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e); res.status(500).json({ error: 'server_error' }); });
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 });
const today = () => new Date().toISOString().slice(0, 10);
const setCookie = (res, id) => res.cookie('tok', jwt.sign({ id }, SECRET, { expiresIn: '30d' }), { httpOnly: true, sameSite: 'lax', secure: PROD, maxAge: 30 * 864e5 });
const needAuth = async (req, res, next) => {
  try {
    const { id } = jwt.verify(req.cookies.tok || '', SECRET);
    const u = (await q('select id,email,name,plan from cl_users where id=$1', [id])).rows[0];
    if (!u) throw 0;
    req.user = u; next();
  } catch { res.status(401).json({ error: 'unauthorized' }); }
};
const used = async (uid) => (await q('select count from cl_usage where user_id=$1 and day=$2', [uid, today()])).rows[0]?.count || 0;
const session = async (u) => ({
  user: { id: u.id, name: u.name, email: u.email }, plan: u.plan,
  quota: { used: await used(u.id), limit: u.plan === 'free' ? FREE_DAILY_LIMIT : 999999, period: 'day', date: today() },
});
const need = (res, plan) => res.status(402).json({ error: 'upgrade_required', requiredPlan: plan });

app.get('/health', (_req, res) => res.json({ ok: 1 }));

app.post('/api/signup', authLimit, wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase(), pw = String(req.body.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email invalide.' });
  if (pw.length < 6) return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' });
  if ((await q('select 1 from cl_users where email=$1', [email])).rowCount) return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' });
  const r = await q('insert into cl_users(email,name,hash) values($1,$2,$3) returning id,email,name,plan', [email, email.split('@')[0], await bcrypt.hash(pw, 10)]);
  setCookie(res, r.rows[0].id); res.json(await session(r.rows[0]));
}));
app.post('/api/login', authLimit, wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const u = (await q('select * from cl_users where email=$1', [email])).rows[0];
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.hash))) return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
  setCookie(res, u.id); res.json(await session(u));
}));
app.post('/api/logout', (_req, res) => { res.clearCookie('tok'); res.json({ ok: true }); });
app.get('/api/me', needAuth, wrap(async (req, res) => res.json(await session(req.user))));

app.post('/api/analyze', needAuth, wrap(async (req, res) => {
  const query = String(req.body.query || '').trim();
  if (query.length < 2) return res.status(400).json({ error: 'query too short' });
  if (req.user.plan === 'free' && (await used(req.user.id)) >= FREE_DAILY_LIMIT) return need(res, 'pro');
  const report = generate(query);
  await q('insert into cl_usage(user_id,day,count) values($1,$2,1) on conflict(user_id,day) do update set count=cl_usage.count+1', [req.user.id, today()]);
  await q('insert into cl_history(user_id,query,report) values($1,$2,$3)', [req.user.id, query, report]);
  res.json(report);
}));
app.post('/api/analyze-file', needAuth, wrap(async (req, res) => {
  if (req.user.plan !== 'business') return need(res, 'business');
  const { name, mode } = req.body || {};
  res.json(generate(`[Données] ${String(name || 'fichier').slice(0, 120)}`, mode));
}));
app.post('/api/compare', needAuth, wrap(async (req, res) => {
  if (req.user.plan === 'free') return need(res, 'pro');
  const { a, b } = req.body || {};
  if (!a || !b) return res.status(400).json({ error: 'missing operands' });
  res.json({ a: generate(String(a)), b: generate(String(b)) });
}));
app.post('/api/export/pdf', needAuth, (req, res) => req.user.plan === 'free' ? need(res, 'pro') : res.json({ url: null, mode: 'blob' }));
app.post('/api/checkout', needAuth, (_req, res) => res.status(501).json({ error: 'Contacte-nous pour changer de plan.' }));

app.get('/api/history', needAuth, wrap(async (req, res) =>
  res.json((await q('select query, report->>\'date\' as date from cl_history where user_id=$1 order by id desc limit 100', [req.user.id])).rows)));

app.get('/api/artifacts', needAuth, wrap(async (req, res) =>
  res.json((await q('select id,data from cl_artifacts where user_id=$1 order by created desc limit 50', [req.user.id])).rows.map((r) => ({ ...r.data, id: r.id })))));
app.post('/api/artifacts', needAuth, wrap(async (req, res) => {
  const id = 'a_' + crypto.randomUUID(), data = { ...(req.body || {}) }; delete data.id;
  await q('insert into cl_artifacts(id,user_id,data) values($1,$2,$3)', [id, req.user.id, data]);
  res.json({ ...data, id });
}));
app.delete('/api/artifacts/:id', needAuth, wrap(async (req, res) => { await q('delete from cl_artifacts where id=$1 and user_id=$2', [req.params.id, req.user.id]); res.json({ ok: true }); }));

app.get('/api/projects', needAuth, wrap(async (req, res) =>
  res.json((await q('select id,name,items,created as date from cl_projects where user_id=$1 order by created desc limit 30', [req.user.id])).rows)));
app.post('/api/projects', needAuth, wrap(async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 100);
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = 'p_' + crypto.randomUUID();
  const r = await q('insert into cl_projects(id,user_id,name) values($1,$2,$3) returning id,name,items,created as date', [id, req.user.id, name]);
  res.json(r.rows[0]);
}));

app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));
app.use(express.static(pub, { extensions: ['html'] }));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Cluster prêt'));
