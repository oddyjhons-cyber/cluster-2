import express from 'express'; import helmet from 'helmet'; import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs'; import jwt from 'jsonwebtoken'; import cookieParser from 'cookie-parser';
import multer from 'multer'; import pg from 'pg'; import path from 'path'; import { fileURLToPath } from 'url';

const SECRET = process.env.SESSION_SECRET;
if (!SECRET) { console.error('SESSION_SECRET manquant'); process.exit(1); }
const PROD = process.env.NODE_ENV === 'production';
const ENGINE = process.env.ENGINE_URL || 'http://127.0.0.1:8000';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: PROD ? { rejectUnauthorized: false } : false });
const q = (s, p) => pool.query(s, p);
await q(`create table if not exists users(id serial primary key,email text unique not null,name text not null,hash text not null,created timestamptz default now());
create table if not exists files(id serial primary key,user_id int references users(id) on delete cascade,name text not null,data bytea not null,created timestamptz default now());
create table if not exists messages(id serial primary key,user_id int references users(id) on delete cascade,role text not null,content text not null,result jsonb,created timestamptz default now());`);

const app = express(); app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:'] } } }));
app.use(express.json({ limit: '100kb' }), cookieParser());
app.use('/api', rateLimit({ windowMs: 60000, limit: 120 }));
const authLimit = rateLimit({ windowMs: 900000, limit: 20 });
const auth = (req, res, next) => { try { req.uid = jwt.verify(req.cookies.tok, SECRET).uid; next(); } catch { res.status(401).json({ error: 'Non connecté' }); } };
const setTok = (res, uid) => res.cookie('tok', jwt.sign({ uid }, SECRET, { expiresIn: '7d' }), { httpOnly: true, sameSite: 'lax', secure: PROD, maxAge: 6048e5 });
const wrap = f => (req, res) => f(req, res).catch(e => res.status(e.code || 500).json({ error: e.message }));

app.post('/api/signup', authLimit, wrap(async (req, res) => {
  const { email, password, name } = req.body || {};
  if (!/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 8 || !(name || '').trim()) return res.status(400).json({ error: 'Email, nom et mot de passe (8 caractères min.) requis' });
  try {
    const r = await q('insert into users(email,name,hash) values($1,$2,$3) returning id', [email.toLowerCase(), name.trim().slice(0, 80), await bcrypt.hash(password, 12)]);
    setTok(res, r.rows[0].id); res.json({ ok: 1 });
  } catch { res.status(409).json({ error: 'Cet email est déjà utilisé' }); }
}));
app.post('/api/login', authLimit, wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const r = await q('select id,hash from users where email=$1', [String(email || '').toLowerCase()]);
  if (!r.rowCount || !(await bcrypt.compare(String(password || ''), r.rows[0].hash))) return res.status(401).json({ error: 'Identifiants incorrects' });
  setTok(res, r.rows[0].id); res.json({ ok: 1 });
}));
app.post('/api/logout', (req, res) => { res.clearCookie('tok'); res.json({ ok: 1 }); });
app.get('/api/me', auth, wrap(async (req, res) => {
  const u = (await q('select name,email from users where id=$1', [req.uid])).rows[0];
  if (!u) return res.status(401).json({ error: 'Non connecté' });
  const s = (await q(`select (select count(*) from files where user_id=$1)::int files,
    (select count(*) from messages where user_id=$1 and result->>'task'='forecast')::int forecasts,
    (select count(*) from messages where user_id=$1 and role='user')::int questions`, [req.uid])).rows[0];
  res.json({ ...u, stats: s });
}));

const up = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
app.post('/api/files', auth, up.single('file'), wrap(async (req, res) => {
  const f = req.file;
  if (!f || !/\.(csv|json|xlsx|xls)$/i.test(f.originalname)) return res.status(400).json({ error: 'CSV, JSON, XLSX ou XLS uniquement' });
  res.json((await q('insert into files(user_id,name,data) values($1,$2,$3) returning id,name', [req.uid, f.originalname.slice(0, 200), f.buffer])).rows[0]);
}));
app.get('/api/files', auth, wrap(async (req, res) => res.json((await q('select id,name,created from files where user_id=$1 order by id desc', [req.uid])).rows)));
app.delete('/api/files/:id', auth, wrap(async (req, res) => { await q('delete from files where id=$1 and user_id=$2', [+req.params.id || 0, req.uid]); res.json({ ok: 1 }); }));

async function analyze(uid, fileId, task, hint) {
  const r = await q('select name,data from files where id=$1 and user_id=$2', [+fileId || 0, uid]);
  if (!r.rowCount) throw Object.assign(new Error('Fichier introuvable'), { code: 404 });
  const fd = new FormData(); fd.append('file', new Blob([r.rows[0].data]), r.rows[0].name); fd.append('task', task); fd.append('hint', hint || '');
  const e = await fetch(`${ENGINE}/analyze`, { method: 'POST', body: fd }); const j = await e.json();
  if (!e.ok) throw new Error(j.detail || 'Erreur du moteur de calcul');
  return j;
}
async function llm(user) {
  if (!process.env.AI_API_KEY) return null;
  try {
    const r = await fetch(`${process.env.AI_BASE_URL || 'https://api.openai.com/v1'}/chat/completions`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
      body: JSON.stringify({ model: process.env.AI_MODEL || 'gpt-4o-mini', messages: [
        { role: 'system', content: 'Tu es CLUSTER, un Data Scientist virtuel. Interprète en français, de façon claire et concise, UNIQUEMENT les résultats calculés fournis. N\'invente aucun chiffre. Distingue faits observés et hypothèses, ne confonds pas corrélation et causalité, signale les limites.' },
        { role: 'user', content: user.slice(0, 8000) }] }) });
    return (await r.json()).choices?.[0]?.message?.content || null;
  } catch { return null; }
}
const intent = m => /pr[ée]vi|forecast|prochain|futur/i.test(m) ? 'forecast' : /anomal|aberr|inhabituel/i.test(m) ? 'anomalies' : /corr|influenc|variable/i.test(m) ? 'correlations' : 'profile';

app.post('/api/analyze', auth, wrap(async (req, res) => {
  const { fileId, task, hint } = req.body || {};
  if (!['profile', 'correlations', 'anomalies', 'forecast'].includes(task)) return res.status(400).json({ error: 'Analyse inconnue' });
  res.json(await analyze(req.uid, fileId, task, String(hint || '').slice(0, 300)));
}));
app.post('/api/chat', auth, wrap(async (req, res) => {
  const msg = String(req.body?.message || '').trim().slice(0, 2000); const { fileId } = req.body || {};
  if (!msg) return res.status(400).json({ error: 'Message vide' });
  await q('insert into messages(user_id,role,content) values($1,$2,$3)', [req.uid, 'user', msg]);
  let result = null, reply;
  if (fileId) {
    result = await analyze(req.uid, fileId, intent(msg), msg);
    reply = (await llm(`Question : ${msg}\nRésultats calculés (JSON) : ${JSON.stringify(result)}`)) || result.summary;
  } else reply = (await llm(msg)) || 'Importez un fichier (CSV, JSON, XLSX) et sélectionnez-le pour que je lance une vraie analyse.';
  await q('insert into messages(user_id,role,content,result) values($1,$2,$3,$4)', [req.uid, 'assistant', reply, result]);
  res.json({ reply, result });
}));
app.get('/api/history', auth, wrap(async (req, res) => res.json((await q('select role,content,result from (select * from messages where user_id=$1 order by id desc limit 50) t order by id', [req.uid])).rows)));
app.delete('/api/history', auth, wrap(async (req, res) => { await q('delete from messages where user_id=$1', [req.uid]); res.json({ ok: 1 }); }));

app.use(express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), 'public')));
app.listen(process.env.PORT || 3000, () => console.log('CLUSTER prêt'));
