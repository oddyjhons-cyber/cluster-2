/* ============================================================
   Cluster — Auth (mock) v2
   ------------------------------------------------------------
   - Titre dynamique (Bon retour. / Bienvenue.)
   - Toggle login / register
   - Connexion Google simulée
   - Redirection automatique après succès
   - Redirection immédiate si déjà connecté
   ============================================================ */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  function toast(msg, kind = "info", ms = 2600) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.toggle("error", kind === "error");
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.classList.remove("show"), ms);
  }

  function setError(msg) {
    const el = $("authError");
    if (!msg) { el.hidden = true; el.textContent = ""; return; }
    el.hidden = false;
    el.textContent = msg;
  }

  function setLoading(on) {
    const btn = $("authSubmit");
    btn.disabled = on;
    $("authSubmitLabel").textContent = on
      ? (mode === "login" ? "Connexion…" : "Création…")
      : (mode === "login" ? "Se connecter" : "Créer mon compte");
  }

  /* ---------- Session mock ---------- */
  const SESSION_KEY = "cluster_session";

  function saveSession(user) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        user,
        createdAt: new Date().toISOString(),
      }));
    } catch {}
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  function redirectAfterAuth() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    if (next && (next.startsWith("/") || next.startsWith("./"))) {
      window.location.href = next;
    } else {
      window.location.href = "./index.html";
    }
  }

  /* ---------- Mode login / register ---------- */
  let mode = "login";

  function setMode(next) {
    mode = next;
    const isLogin = mode === "login";

    $("authTitle").innerHTML = isLogin
      ? `Bon retour<span class="auth-dot">.</span>`
      : `Bienvenue<span class="auth-dot">.</span>`;

    $("authSub").textContent = isLogin
      ? "Connecte-toi pour retrouver tes analyses."
      : "Crée ton compte pour commencer à analyser.";

    $("authSubmitLabel").textContent = isLogin ? "Se connecter" : "Créer mon compte";
    $("authSwitchText").textContent = isLogin ? "Pas encore de compte ?" : "Déjà un compte ?";
    $("authSwitchBtn").textContent = isLogin ? "Créer un compte" : "Se connecter";
    $("authPassword").setAttribute("autocomplete", isLogin ? "current-password" : "new-password");
    $("forgotLink").style.visibility = isLogin ? "visible" : "hidden";
    setError("");
  }

  /* ---------- Toggle password ---------- */
  function bindPasswordToggle() {
    const input = $("authPassword");
    const btn = $("togglePassword");
    btn.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-label", show ? "Masquer le mot de passe" : "Afficher le mot de passe");
    });
  }

  /* ---------- Submit ---------- */
  function isValidEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  async function submit(e) {
    e.preventDefault();
    setError("");

    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;

    if (!isValidEmail(email)) { setError("Email invalide."); return; }
    if (password.length < 6) { setError("Le mot de passe doit contenir au moins 6 caractères."); return; }

    setLoading(true);
    try {
      const res = await fetch(mode === "login" ? "/api/login" : "/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoading(false);
        setError(data.error || "Une erreur est survenue. Réessaie.");
        return;
      }
      saveSession({ ...data.user, plan: data.plan, provider: "password" });
    } catch {
      setLoading(false);
      setError("Serveur injoignable. Réessaie.");
      return;
    }
    setLoading(false);
    toast(mode === "login" ? "Connexion réussie." : "Compte créé.");
    setTimeout(redirectAfterAuth, 350);
  }

  /* ---------- Google (stub) ---------- */
  function bindGoogle() {
    $("googleBtn").addEventListener("click", async () => {
      setError("");
      const btn = $("googleBtn");
      btn.disabled = true;

      toast("Connexion Google bientôt disponible.", "error");
      btn.disabled = false;
    });
  }

  /* ---------- Liens annexes ---------- */
  function bindLinks() {
    $("forgotLink").addEventListener("click", (e) => {
      e.preventDefault();
      toast("Un lien de réinitialisation a été envoyé à ton email.");
    });
    $("authSwitchBtn").addEventListener("click", () => {
      setMode(mode === "login" ? "register" : "login");
    });
  }

  /* ---------- Init ---------- */
  function init() {
    if (getSession()) {
      redirectAfterAuth();
      return;
    }

    const params = new URLSearchParams(window.location.search);
    setMode(params.get("mode") === "register" ? "register" : "login");

    bindPasswordToggle();
    bindGoogle();
    bindLinks();
    $("authForm").addEventListener("submit", submit);

    setTimeout(() => $("authEmail").focus(), 150);
  }

  document.addEventListener("DOMContentLoaded", init);
})();