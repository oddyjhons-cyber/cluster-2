"use strict";
const crypto = require("crypto");
const cfg = require("./config");
const { HttpError, parseCookies, cookie } = require("./http");

const COOKIE = "cluster_sid";
const LEGACY_COOKIE = "tok"; // cookie JWT de l'ancienne version : garde les utilisateurs connectés

/* Vérifie un JWT HS256 émis par l'ancienne version (signé avec SESSION_SECRET). */
function legacyUserId(token) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || !token) return null;
  const [h, p, sig] = String(token).split(".");
  if (!h || !p || !sig) return null;
  try {
    if (JSON.parse(Buffer.from(h, "base64url").toString()).alg !== "HS256") return null;
    const want = crypto.createHmac("sha256", secret).update(h + "." + p).digest();
    const got = Buffer.from(sig, "base64url");
    if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
    const d = JSON.parse(Buffer.from(p, "base64url").toString());
    if (d.exp && d.exp * 1000 < Date.now()) return null;
    return d.id ? String(d.id) : null;
  } catch { return null; }
}

function scrypt(password, salt) {
  return new Promise((resolve, reject) =>
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? reject(e) : resolve(k))));
}
async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}
async function verifyPassword(password, stored) {
  stored = String(stored || "");
  // Anciens comptes (version précédente du serveur) : bcrypt ($2a$ / $2b$ / $2y$)
  if (/^\$2[aby]\$/.test(stored)) {
    try { return await require("bcryptjs").compare(password, stored); } catch { return false; }
  }
  const [alg, saltHex, keyHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const key = await scrypt(password, Buffer.from(saltHex, "hex"));
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

async function startSession(store, req, res, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + cfg.sessionDays * 864e5);
  await store.createSession(sha(token), userId, expires);
  res.setHeader("Set-Cookie", cookie(COOKIE, token, req, { maxAgeSec: cfg.sessionDays * 86400 }));
}
async function endSession(store, req, res) {
  const t = parseCookies(req)[COOKIE];
  if (t) await store.deleteSession(sha(t));
  res.setHeader("Set-Cookie", [cookie(COOKIE, "", req, { maxAgeSec: 0 }), cookie(LEGACY_COOKIE, "", req, { maxAgeSec: 0 })]);
}
async function currentUser(store, req) {
  const ck = parseCookies(req);
  if (ck[COOKIE]) {
    const s = await store.getSession(sha(ck[COOKIE]));
    if (s) return store.getUserById(s.userId);
  }
  const legacy = legacyUserId(ck[LEGACY_COOKIE]);
  return legacy ? store.getUserById(legacy) : null;
}
async function requireUser(store, req) {
  const u = await currentUser(store, req);
  if (!u) throw new HttpError(401, "unauthorized");
  return u;
}

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, provider: u.provider });

function validEmail(e) { return typeof e === "string" && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

/* Vérifie un jeton d'identité Google (Google Identity Services) */
async function verifyGoogleToken(idToken) {
  if (!cfg.googleClientId) throw new HttpError(501, "google_not_configured");
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken), { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new HttpError(401, "invalid_google_token");
  const d = await r.json();
  if (d.aud !== cfg.googleClientId) throw new HttpError(401, "invalid_google_audience");
  if (String(d.email_verified) !== "true") throw new HttpError(401, "google_email_not_verified");
  return { email: String(d.email).toLowerCase(), name: d.name || String(d.email).split("@")[0] };
}

module.exports = { hashPassword, verifyPassword, startSession, endSession, currentUser, requireUser, publicUser, validEmail, verifyGoogleToken };
