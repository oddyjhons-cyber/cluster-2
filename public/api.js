/* ============================================================
   Cluster — Client API (backend réel)
   Toutes les données viennent du serveur : comptes, quotas,
   historique, artefacts, projets. Plus aucun mock.
   ============================================================ */
(function () {
  "use strict";

  const TIMEOUT = 45000;
  const FREE_DAILY_LIMIT = 5;
  let limit = FREE_DAILY_LIMIT;

  async function request(path, { method = "GET", body, timeout = TIMEOUT } = {}) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    let res;
    try {
      res = await fetch(path, {
        method,
        headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
        credentials: "same-origin",
      });
    } catch (e) {
      throw new Error(e.name === "AbortError" ? "timeout" : "network_error");
    } finally {
      clearTimeout(t);
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !path.startsWith("/api/auth/") && !/auth\.html$/.test(location.pathname)) {
      const next = encodeURIComponent(location.pathname + location.search);
      location.replace("./auth.html?next=" + next);
      throw new Error("unauthorized");
    }
    if (!res.ok) {
      const err = new Error(data.error || "HTTP " + res.status);
      err.code = res.status;
      err.requiredPlan = data.requiredPlan;
      err.userMessage = data.message;
      throw err;
    }
    return data;
  }

  const Client = {
    me: async () => { const d = await request("/api/me"); if (d?.quota?.limit && d.plan === "free") limit = d.quota.limit; return d; },
    config: () => request("/api/config"),
    register: (email, password) => request("/api/auth/register", { method: "POST", body: { email, password } }),
    login: (email, password) => request("/api/auth/login", { method: "POST", body: { email, password } }),
    loginGoogle: (credential) => request("/api/auth/google", { method: "POST", body: { credential } }),
    logout: () => request("/api/auth/logout", { method: "POST", body: {} }),
    analyze: (query) => request("/api/analyze", { method: "POST", body: { query } }),
    analyzeFile: async (file, mode) => {
      const content = await file.text();
      return request("/api/analyze-file", { method: "POST", body: { name: file.name, content, mode }, timeout: 120000 });
    },
    compare: (a, b) => request("/api/compare", { method: "POST", body: { a, b } }),
    history: () => request("/api/history"),
    artifactsList: () => request("/api/artifacts"),
    artifactsAdd: (art) => request("/api/artifacts", { method: "POST", body: art }),
    artifactsDelete: (id) => request("/api/artifacts/" + encodeURIComponent(id), { method: "DELETE" }),
    projectsList: () => request("/api/projects"),
    projectsAdd: (name) => request("/api/projects", { method: "POST", body: { name } }),
    exportPdf: (report) => request("/api/export/pdf", { method: "POST", body: { query: report.query } }),
    get _freeDailyLimit() { return limit; },
  };

  window.API = Client;
})();
