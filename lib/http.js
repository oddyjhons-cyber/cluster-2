"use strict";

const fs = require("fs");
const path = require("path");
const { URL } = require("url");

class HttpError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function json(res, status, value, headers = {}) {
  res.writeHead(status, {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  res.end(JSON.stringify(value));
}

function readJson(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let data = "";
    let tooLarge = false;
    req.on("data", (chunk) => {
      if (tooLarge) return;
      data += chunk;
      if (Buffer.byteLength(data) > limit) {
        tooLarge = true;
        data = "";
      }
    });
    req.on("end", () => {
      if (tooLarge) return reject(new HttpError(413, "payload_too_large"));
      if (!data) return resolve({});
      try {
        const body = JSON.parse(data);
        if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
        resolve(body);
      } catch {
        reject(new HttpError(400, "invalid_json"));
      }
    });
    req.on("error", reject);
  });
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    try { out[key] = decodeURIComponent(part.slice(i + 1).trim()); } catch {}
  }
  return out;
}

function cookie(name, value, req, maxAgeSec) {
  const secure = process.env.NODE_ENV === "production" || Boolean(process.env.RAILWAY_ENVIRONMENT);
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? "; Secure" : ""}`;
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const url = new URL(origin);
    const forwardedProto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
    const protocol = forwardedProto || (req.socket.encrypted ? "https" : "http");
    const requestHost = new URL(`${protocol}://${req.headers.host}`).host;
    return url.host === requestHost && url.protocol === `${protocol}:`;
  } catch {
    return false;
  }
}

const rateLimits = new Map();
function rateLimit(key, count, windowMs) {
  const now = Date.now();
  let bucket = rateLimits.get(key);
  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    rateLimits.set(key, bucket);
  }
  bucket.count += 1;
  if (rateLimits.size > 5000) {
    for (const [k, v] of rateLimits) if (now >= v.resetAt) rateLimits.delete(k);
  }
  return bucket.count <= count;
}

function clientIp(req) {
  return String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function serveStatic(req, res, root) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
  catch { return json(res, 400, { error: "invalid_path" }); }
  if (pathname.split("/").some((part) => part.startsWith("."))) return json(res, 404, { error: "not_found" });
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  const publicFiles = new Set([
    "index.html", "auth.html", "style.css", "api.js", "app.js", "charts.js", "auth.js",
    "sw.js", "manifest.webmanifest", "robots.txt", "sitemap.xml",
  ]);
  const isAsset = relative.startsWith("assets/") && /\.(png|jpe?g|svg|ico|webp)$/i.test(relative);
  if (!publicFiles.has(relative) && !isAsset) return json(res, 404, { error: "not_found" });
  const file = path.resolve(root, relative);
  if (!file.startsWith(path.resolve(root) + path.sep)) return json(res, 404, { error: "not_found" });

  fs.stat(file, (error, stat) => {
    if (error || !stat.isFile()) return json(res, 404, { error: "not_found" });
    res.writeHead(200, {
      "Cache-Control": "no-cache",
      "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

module.exports = { HttpError, json, readJson, parseCookies, cookie, sameOrigin, rateLimit, clientIp, serveStatic };
