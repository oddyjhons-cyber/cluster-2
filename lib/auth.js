"use strict";

const crypto = require("crypto");
const cfg = require("./config");
const { HttpError, parseCookies, cookie } = require("./http");

const COOKIE = "cluster_sid";

function scrypt(password, salt) {
  return new Promise((resolve, reject) => crypto.scrypt(
    password, salt, 64, { N: 16384, r: 8, p: 1 },
    (error, key) => error ? reject(error) : resolve(key),
  ));
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

async function verifyPassword(password, stored) {
  const [algorithm, saltHex, keyHex] = String(stored || "").split("$");
  if (algorithm !== "scrypt" || !saltHex || !keyHex) {
    await scrypt(password, Buffer.alloc(16));
    return false;
  }
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"));
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

async function startSession(store, req, res, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  await store.createSession(hashToken(token), userId, new Date(Date.now() + cfg.sessionDays * 864e5));
  res.setHeader("Set-Cookie", cookie(COOKIE, token, req, cfg.sessionDays * 86400));
}

async function endSession(store, req, res) {
  const token = parseCookies(req)[COOKIE];
  if (token) await store.deleteSession(hashToken(token));
  res.setHeader("Set-Cookie", cookie(COOKIE, "", req, 0));
}

async function currentUser(store, req) {
  const token = parseCookies(req)[COOKIE];
  if (!token) return null;
  const session = await store.getSession(hashToken(token));
  return session ? store.getUserById(session.userId) : null;
}

async function requireUser(store, req) {
  const user = await currentUser(store, req);
  if (!user) throw new HttpError(401, "unauthorized");
  return user;
}

function validEmail(email) {
  return typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, provider: user.provider };
}

async function verifyGoogleToken(idToken) {
  if (!cfg.googleClientId) throw new HttpError(501, "google_not_configured");
  if (!idToken || idToken.length > 8192) throw new HttpError(401, "invalid_google_token");
  const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new HttpError(401, "invalid_google_token");
  const data = await response.json();
  if (data.aud !== cfg.googleClientId || String(data.email_verified) !== "true" || !validEmail(data.email))
    throw new HttpError(401, "invalid_google_token");
  return { email: data.email.toLowerCase(), name: data.name || data.email.split("@")[0] };
}

module.exports = { hashPassword, verifyPassword, startSession, endSession, requireUser, validEmail, publicUser, verifyGoogleToken };
