"use strict";
const fs = require("fs");
const path = require("path");

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp",
  ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8",
};

const SEC_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SEC_HEADERS, ...headers });
  res.end(body);
}

function json(res, status, obj, headers = {}) {
  send(res, status, JSON.stringify(obj), {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
}

class HttpError extends Error {
  constructor(status, code, extra) { super(code); this.status = status; this.code = code; this.extra = extra || {}; }
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(new HttpError(413, "payload_too_large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function readJson(req, limit = 64 * 1024) {
  const ct = String(req.headers["content-type"] || "");
  if (!ct.includes("application/json")) throw new HttpError(415, "json_required");
  const raw = await readBody(req, limit);
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { throw new HttpError(400, "invalid_json"); }
}

function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || "").split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function isHttps(req) {
  // Railway termine le TLS en amont : on lit x-forwarded-proto
  return String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https" || !!req.socket.encrypted;
}

function cookie(name, value, req, { maxAgeSec } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/", "HttpOnly", "SameSite=Lax"];
  if (maxAgeSec !== undefined) parts.push(`Max-Age=${maxAgeSec}`);
  if (isHttps(req)) parts.push("Secure");
  return parts.join("; ");
}

function clientIp(req) {
  const xf = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return xf || req.socket.remoteAddress || "unknown";
}

/* Protection CSRF : si un Origin est présent, il doit correspondre à l'hôte. */
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

function serveStatic(req, res, publicDir) {
  let p;
  try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return send(res, 400, "Bad request"); }
  if (p === "/") p = "/index.html";
  const full = path.normalize(path.join(publicDir, p));
  if (!full.startsWith(publicDir + path.sep) && full !== publicDir) return send(res, 403, "Forbidden");
  const notFound = () => {
    const wantsHtml = String(req.headers.accept || "").includes("text/html") && !/^\/assets\//.test(p);
    if (!wantsHtml) return send(res, 404, "Not found", { "Content-Type": "text/plain; charset=utf-8" });
    fs.readFile(path.join(publicDir, "404.html"), (e, buf) => {
      if (e) return send(res, 404, "Not found", { "Content-Type": "text/plain; charset=utf-8" });
      send(res, 404, req.method === "HEAD" ? undefined : buf, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
    });
  };
  // URLs propres : /auth → auth.html (comme avant en production)
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) {
      if (path.extname(full)) return notFound();
      return fs.stat(full + ".html", (e2, st2) => (e2 || !st2.isFile() ? notFound() : sendFile(full + ".html", st2)));
    }
    sendFile(full, st);
  });
  function sendFile(full, st) {
    const ext = path.extname(full).toLowerCase();
    const isAsset = /^\/assets\//.test(p);
    const headers = {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": st.size,
      // HTML/JS/CSS toujours revalidés → plus de vieux code bloqué dans le cache
      "Cache-Control": isAsset ? "public, max-age=86400" : "no-cache",
    };
    if (p === "/sw.js") headers["Service-Worker-Allowed"] = "/";
    res.writeHead(200, { ...SEC_HEADERS, ...headers });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(full).pipe(res);
  }
}

/* Limiteur de débit en mémoire (fenêtre glissante) */
const buckets = new Map();
function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { buckets.set(key, arr); return false; }
  arr.push(now); buckets.set(key, arr); return true;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, arr] of buckets) if (!arr.length || now - arr[arr.length - 1] > 3600e3) buckets.delete(k);
}, 600e3).unref();

module.exports = { send, json, HttpError, readJson, parseCookies, cookie, clientIp, sameOrigin, serveStatic, rateLimit, isHttps };
