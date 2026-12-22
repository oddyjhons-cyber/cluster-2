"use strict";

const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const { after, before, test } = require("node:test");

let child;
let baseUrl;
let logs = "";
let dataDir;

async function freePort() {
  const listener = net.createServer();
  await new Promise((resolve, reject) => listener.listen(0, "127.0.0.1", resolve).once("error", reject));
  const { port } = listener.address();
  await new Promise((resolve) => listener.close(resolve));
  return port;
}

async function request(pathname, { method = "GET", body, cookie, origin } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;
  if (origin) headers.Origin = origin;
  const response = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  return { response, data, cookie: response.headers.get("set-cookie")?.split(";")[0] };
}

before(async () => {
  const port = await freePort();
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "cluster-2-test-"));
  baseUrl = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ["server.js"], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env,
      NODE_ENV: "test",
      RAILWAY_ENVIRONMENT: "",
      PORT: String(port),
      DATABASE_URL: "",
      DATA_DIR: dataDir,
      ADMIN_TOKEN: "test-admin-token",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (chunk) => { logs += chunk; });
  child.stderr.on("data", (chunk) => { logs += chunk; });
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) throw new Error(`Server exited early:\n${logs}`);
    try {
      const response = await fetch(`${baseUrl}/readyz`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Server did not become ready:\n${logs}`);
});

after(async () => {
  if (child && child.exitCode === null) {
    child.kill("SIGTERM");
    await new Promise((resolve) => child.once("exit", resolve));
  }
  if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true });
});

test("server-side auth, reports, quotas, and user-isolated PostgreSQL contract", async () => {
  const root = await request("/");
  assert.equal(root.response.status, 200);
  assert.match(root.response.headers.get("content-type"), /text\/html/);
  assert.equal((await request("/server.js")).response.status, 404);
  assert.equal((await request("/lib/auth.js")).response.status, 404);
  assert.equal((await request("/base.js")).response.status, 404);
  assert.equal((await request("/llm.js")).response.status, 404);

  const anonymous = await request("/api/me");
  assert.equal(anonymous.response.status, 401);
  assert.equal(anonymous.response.headers.get("cache-control"), "no-store");

  const registered = await request("/api/auth/register", {
    method: "POST",
    body: { email: "Keny@example.com", password: "secret1" },
  });
  assert.equal(registered.response.status, 200);
  assert.equal(registered.data.user.email, "keny@example.com");
  assert.match(registered.cookie, /^cluster_sid=/);
  assert.match(registered.response.headers.get("set-cookie"), /HttpOnly/);
  const session = registered.cookie;

  assert.equal((await request("/api/auth/register", {
    method: "POST",
    body: { email: "keny@example.com", password: "secret1" },
  })).response.status, 409);
  assert.equal((await request("/api/auth/login", {
    method: "POST",
    body: { email: "keny@example.com", password: "wrongpass" },
  })).response.status, 401);
  assert.equal((await request("/api/me", { cookie: session })).data.quota.limit, 5);

  assert.equal((await request("/api/analyze", {
    method: "POST",
    body: { query: "iPhone 15" },
    cookie: session,
    origin: "https://evil.example",
  })).response.status, 403);
  assert.equal((await request("/api/analyze", {
    method: "POST",
    body: { query: "x" },
    cookie: session,
  })).response.status, 400);

  let firstReport;
  for (let i = 0; i < 5; i++) {
    const result = await request("/api/analyze", {
      method: "POST",
      body: { query: i === 0 ? "iPhone 15" : `analyse ${i}` },
      cookie: session,
    });
    assert.equal(result.response.status, 200);
    assert.ok(result.data.headline);
    if (i === 0) firstReport = result.data;
  }
  const overQuota = await request("/api/analyze", {
    method: "POST",
    body: { query: "sixth report" },
    cookie: session,
  });
  assert.equal(overQuota.response.status, 402);
  assert.equal(overQuota.data.requiredPlan, "pro");
  assert.equal((await request("/api/me", { cookie: session })).data.quota.used, 5);

  const history = await request("/api/history", { cookie: session });
  assert.equal(history.data.length, 5);
  assert.ok(history.data.some((row) => row.id === firstReport.id));
  assert.ok((await request(`/api/history/${firstReport.id}`, { cookie: session })).data.headline);

  const artifact = await request("/api/artifacts", {
    method: "POST",
    body: { query: "iPhone 15", insight: "saved" },
    cookie: session,
  });
  assert.equal(artifact.response.status, 200);
  assert.equal((await request("/api/artifacts", { cookie: session })).data[0].insight, "saved");
  assert.equal((await request(`/api/artifacts/${artifact.data.id}`, { method: "DELETE", cookie: session })).response.status, 200);

  const project = await request("/api/projects", {
    method: "POST",
    body: { name: "Alpha" },
    cookie: session,
  });
  assert.equal(project.response.status, 200);
  assert.equal((await request("/api/projects", { cookie: session })).data[0].name, "Alpha");

  assert.equal((await request("/api/admin/plan", {
    method: "POST",
    body: { email: "keny@example.com", plan: "business" },
    cookie: session,
  })).response.status, 403);
  assert.equal((await request("/api/admin/plan", {
    method: "POST",
    body: { email: "keny@example.com", plan: "business" },
    headers: { Authorization: "Bearer test-admin-token" },
  })).response.status, 403);
  const upgrade = await fetch(`${baseUrl}/api/admin/plan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer test-admin-token",
    },
    body: JSON.stringify({ email: "keny@example.com", plan: "business" }),
  });
  assert.equal(upgrade.status, 200);

  const uploaded = await request("/api/analyze-file", {
    method: "POST",
    body: { name: "ventes.csv", mode: "full", content: "mois,ventes\njanvier,10\nfevrier,12\nmars,14\navril,16\nmai,18\njuin,20" },
    cookie: session,
  });
  assert.equal(uploaded.response.status, 200);
  assert.equal(uploaded.data.kind, "dataset");
  assert.equal(uploaded.data.meta.origin, "dataset");
  assert.equal(uploaded.data.details.kpis[0].value, "6");
  const badUpload = await request("/api/analyze-file", {
    method: "POST",
    body: { name: "empty.csv", mode: "full", content: "no rows" },
    cookie: session,
  });
  assert.equal(badUpload.response.status, 422);

  const second = await request("/api/auth/register", {
    method: "POST",
    body: { email: "other@example.com", password: "secret2" },
  });
  assert.equal((await request("/api/history", { cookie: second.cookie })).data.length, 0);
  assert.equal((await request(`/api/history/${firstReport.id}`, { cookie: second.cookie })).response.status, 404);

  const logout = await request("/api/auth/logout", { method: "POST", cookie: second.cookie });
  assert.equal(logout.response.status, 200);
  assert.equal((await request("/api/me", { cookie: second.cookie })).response.status, 401);
});
