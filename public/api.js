/* ============================================================
   Cluster — API Layer (MOCK backend contract)
   ------------------------------------------------------------
   v4 : quota journalier actif + reset historique local
   ============================================================ */
(function () {
  "use strict";

  const DEMO_MODE = false;
  const BASE_URL = "";
  const TIMEOUT = 30000;

  const FREE_DAILY_LIMIT = 5;

  /* ---------- Reset local au démarrage ---------- */
  // On vide l'historique des recherches (localStorage) pour repartir propre.
  // On garde les artefacts et projets (ou pas — à toi de voir, mais par défaut on nettoie tout).
  try {
    localStorage.removeItem("cluster_history");
    localStorage.removeItem("cluster_daily");
  } catch {}

  /* ---------- Fake session ---------- */
  let _session = null;

  async function fakeFetch(path, { method = "GET", body, timeout = TIMEOUT } = {}) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("timeout")), timeout);
      setTimeout(() => {
        clearTimeout(t);
        try { resolve({ ok: true, status: 200, data: mockHandler(path, method, body) }); }
        catch (e) { reject(e); }
      }, 220 + Math.random() * 260);
    });
  }

  async function realFetch(path, { method = "GET", body, timeout = TIMEOUT } = {}) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(BASE_URL + path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
        credentials: "include",
      });
      clearTimeout(t);
      if (res.status === 401) {
        try { localStorage.removeItem("cluster_session"); } catch {}
        location.replace("./auth.html?next=" + encodeURIComponent(location.pathname));
        throw new Error("unauthorized");
      }
      if (res.status === 402) {
        const data = await res.json().catch(() => ({}));
        const err = new Error(data.error || "upgrade_required");
        err.code = 402;
        err.requiredPlan = data.requiredPlan;
        throw err;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json().catch(() => ({}));
      return { ok: true, status: res.status, data };
    } catch (e) {
      clearTimeout(t);
      throw e;
    }
  }

  const transport = DEMO_MODE ? fakeFetch : realFetch;

  /* ---------- Comptage journalier (mock) ---------- */
  function todayKey() {
    return new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  }
  function readDaily() {
    try {
      const raw = localStorage.getItem("cluster_daily");
      if (!raw) return { date: todayKey(), count: 0 };
      const d = JSON.parse(raw);
      if (d.date !== todayKey()) return { date: todayKey(), count: 0 };
      return d;
    } catch {
      return { date: todayKey(), count: 0 };
    }
  }
  function bumpDaily() {
    const d = readDaily();
    d.count += 1;
    try { localStorage.setItem("cluster_daily", JSON.stringify(d)); } catch {}
    return d.count;
  }

  /* ---------- Mock handler ---------- */
  function mockHandler(path, method, body) {
    // GET /api/me
    if (path === "/api/me" && method === "GET") {
      if (!_session) {
        _session = {
          user: { id: "u_demo", name: "Keny", email: "keny@cluster.app" },
          plan: "free",
          quota: { used: 0, limit: FREE_DAILY_LIMIT, period: "day", date: todayKey() },
        };
      }
      const daily = readDaily();
      _session.quota.used = daily.count;
      _session.quota.limit = _session.plan === "free" ? FREE_DAILY_LIMIT : 999999;
      _session.quota.date = daily.date;
      return _session;
    }

    // POST /api/checkout
    if (path === "/api/checkout" && method === "POST") {
      const plan = body?.plan;
      if (!["pro", "business"].includes(plan)) throw new Error("invalid plan");
      if (!_session) _session = mockHandler("/api/me", "GET", null);
      _session.plan = plan;
      _session.quota.limit = 999999;
      return { url: "https://checkout.stripe.com/mock/" + plan, plan };
    }

    // POST /api/analyze
    if (path === "/api/analyze" && method === "POST") {
      const q = (body && body.query || "").trim();
      if (q.length < 2) throw new Error("query too short");
      if (!_session) _session = mockHandler("/api/me", "GET", null);

      // Quota journalier en free
      if (_session.plan === "free") {
        const daily = readDaily();
        if (daily.count >= FREE_DAILY_LIMIT) {
          const err = new Error("quota_exceeded");
          err.code = 402;
          err.requiredPlan = "pro";
          throw err;
        }
      }

      if (!window.LLM) throw new Error("LLM module missing");
      const report = window.LLM.generateSync(q);

      // Incrémente le compteur journalier après succès
      bumpDaily();

      return report;
    }

    // POST /api/analyze-file
    if (path === "/api/analyze-file" && method === "POST") {
      if (!_session) _session = mockHandler("/api/me", "GET", null);
      if (_session.plan !== "business") {
        const err = new Error("plan_required");
        err.code = 402;
        err.requiredPlan = "business";
        throw err;
      }
      const { name, size, mode } = body || {};
      if (!window.LLM) throw new Error("LLM module missing");
      return window.LLM.generateSync(`[Données] ${name}`, mode);
    }

    // POST /api/compare
    if (path === "/api/compare" && method === "POST") {
      if (!_session) _session = mockHandler("/api/me", "GET", null);
      if (_session.plan === "free") {
        const err = new Error("upgrade_required");
        err.code = 402;
        err.requiredPlan = "pro";
        throw err;
      }
      const { a, b } = body || {};
      if (!a || !b) throw new Error("missing operands");
      const ra = window.LLM.generateSync(a);
      const rb = window.LLM.generateSync(b);
      return { a: ra, b: rb };
    }

    // GET /api/history
    if (path === "/api/history" && method === "GET") {
      return readLocal("cluster_history", []);
    }

    // ARTIFACTS
    if (path === "/api/artifacts" && method === "GET") return readLocal("cluster_artifacts", []);
    if (path === "/api/artifacts" && method === "POST") {
      const list = readLocal("cluster_artifacts", []);
      list.unshift({ ...body, id: "a_" + Date.now() });
      writeLocal("cluster_artifacts", list.slice(0, 50));
      return list[0];
    }
    if (path.startsWith("/api/artifacts/") && method === "DELETE") {
      const id = path.split("/").pop();
      const list = readLocal("cluster_artifacts", []).filter((x) => x.id !== id);
      writeLocal("cluster_artifacts", list);
      return { ok: true };
    }

    // PROJECTS
    if (path === "/api/projects" && method === "GET") return readLocal("cluster_projects", []);
    if (path === "/api/projects" && method === "POST") {
      const list = readLocal("cluster_projects", []);
      const p = { id: "p_" + Date.now(), name: body?.name, items: [], date: new Date().toISOString() };
      list.unshift(p);
      writeLocal("cluster_projects", list.slice(0, 30));
      return p;
    }

    // PDF
    if (path === "/api/export/pdf" && method === "POST") {
      if (!_session) _session = mockHandler("/api/me", "GET", null);
      if (_session.plan === "free") {
        const err = new Error("upgrade_required");
        err.code = 402;
        err.requiredPlan = "pro";
        throw err;
      }
      return { url: null, mode: "blob" };
    }

    throw new Error("404 " + method + " " + path);
  }

  /* ---------- Helpers localStorage ---------- */
  function readLocal(key, fb) {
    try { const v = localStorage.getItem(key); return v === null ? fb : JSON.parse(v); }
    catch { return fb; }
  }
  function writeLocal(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  /* ---------- Client public ---------- */
  const Client = {
    async me() { return (await transport("/api/me", { method: "GET" })).data; },
    async checkout(plan) { return (await transport("/api/checkout", { method: "POST", body: { plan } })).data; },
    async analyze(query) { return (await transport("/api/analyze", { method: "POST", body: { query } })).data; },
    async analyzeFile(file, mode) {
      return (await transport("/api/analyze-file", {
        method: "POST",
        body: { name: file.name, size: file.size, mode },
      })).data;
    },
    async compare(a, b) { return (await transport("/api/compare", { method: "POST", body: { a, b } })).data; },
    async history() { return (await transport("/api/history", { method: "GET" })).data; },
    async artifactsList() { return (await transport("/api/artifacts", { method: "GET" })).data; },
    async artifactsAdd(art) { return (await transport("/api/artifacts", { method: "POST", body: art })).data; },
    async artifactsDelete(id) { return (await transport("/api/artifacts/" + id, { method: "DELETE" })).data; },
    async projectsList() { return (await transport("/api/projects", { method: "GET" })).data; },
    async projectsAdd(name) { return (await transport("/api/projects", { method: "POST", body: { name } })).data; },
    async exportPdf(report) { return (await transport("/api/export/pdf", { method: "POST", body: { query: report.query } })).data; },
    _demo: DEMO_MODE,
    _freeDailyLimit: FREE_DAILY_LIMIT,
  };

  window.API = Client;
})();