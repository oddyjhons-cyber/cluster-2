/* Cluster API client. Les contrôles et les données persistantes restent côté serveur. */
(function () {
  "use strict";

  const TIMEOUT = 30000;
  const FREE_DAILY_LIMIT = 5;

  async function request(path, { method = "GET", body, timeout = TIMEOUT } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(path, {
        method,
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials: "same-origin",
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.message || data.error || `HTTP ${response.status}`);
        error.status = response.status;
        error.code = response.status;
        error.apiCode = data.error || "request_failed";
        error.requiredPlan = data.requiredPlan;
        throw error;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  const Client = {
    config() { return request("/api/config"); },
    me() { return request("/api/me"); },
    login(email, password) { return request("/api/auth/login", { method: "POST", body: { email, password } }); },
    register(email, password) { return request("/api/auth/register", { method: "POST", body: { email, password } }); },
    google(credential) { return request("/api/auth/google", { method: "POST", body: { credential } }); },
    logout() { return request("/api/auth/logout", { method: "POST", body: {} }); },
    checkout(plan) { return request("/api/checkout", { method: "POST", body: { plan } }); },
    analyze(query) { return request("/api/analyze", { method: "POST", body: { query } }); },
    analyzeFile(file, mode) {
      return file.text().then((content) => request("/api/analyze-file", {
        method: "POST",
        timeout: 120000,
        body: { name: file.name, size: file.size, content, mode },
      }));
    },
    compare(a, b) { return request("/api/compare", { method: "POST", body: { a, b } }); },
    history() { return request("/api/history"); },
    artifactsList() { return request("/api/artifacts"); },
    artifactsAdd(artifact) { return request("/api/artifacts", { method: "POST", body: artifact }); },
    artifactsDelete(id) { return request(`/api/artifacts/${encodeURIComponent(id)}`, { method: "DELETE" }); },
    projectsList() { return request("/api/projects"); },
    projectsAdd(name) { return request("/api/projects", { method: "POST", body: { name } }); },
    exportPdf(report) { return request("/api/export/pdf", { method: "POST", body: { query: report.query } }); },
    _demo: false,
    _freeDailyLimit: FREE_DAILY_LIMIT,
  };

  window.API = Client;
})();
