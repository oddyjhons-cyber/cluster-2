/* ============================================================
   Cluster — Auth (backend réel)
   ------------------------------------------------------------
   - Titre dynamique (Bon retour. / Bienvenue.)
   - Toggle login / register
   - Connexion Google (Google Identity Services)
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

  function redirectAfterAuth() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    if (next && /^\/(?!\/)/.test(next) && !next.includes("auth.html")) {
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
    if (!password) { setError("Saisis ton mot de passe."); return; }

    if (mode === "register" && password.length < 8) { setError("Le mot de passe doit contenir au moins 8 caractères."); return; }

    setLoading(true);
    try {
      if (mode === "login") await window.API.login(email, password);
      else await window.API.register(email, password);
      toast(mode === "login" ? "Connexion réussie." : "Compte créé.");
      setTimeout(redirectAfterAuth, 300);
    } catch (err) {
      const msgs = {
        invalid_credentials: "Email ou mot de passe incorrect.",
        email_taken: "Un compte existe déjà avec cet email.",
        weak_password: "Mot de passe trop court (8 caractères minimum).",
        invalid_email: "Email invalide.",
        too_many_requests: "Trop de tentatives. Réessaie dans quelques minutes.",
        database_unavailable: "Le service démarre, réessaie dans quelques secondes.",
        network_error: "Impossible de joindre le serveur.",
        timeout: "Le serveur met trop de temps à répondre.",
      };
      setError(msgs[err.message] || "Erreur inattendue, réessaie.");
    } finally {
      setLoading(false);
    }
  }

  /* ---------- Google Identity Services ---------- */
  async function bindGoogle() {
    const btn = $("googleBtn");
    let cfg = {};
    try { cfg = await window.API.config(); } catch {}
    if (!cfg.googleClientId) {
      btn.addEventListener("click", () => setError("Connexion Google non configurée sur ce serveur."));
      return;
    }
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => {
      window.google.accounts.id.initialize({
        client_id: cfg.googleClientId,
        callback: async (resp) => {
          setError("");
          try {
            await window.API.loginGoogle(resp.credential);
            toast("Connecté avec Google.");
            setTimeout(redirectAfterAuth, 300);
          } catch { setError("Connexion Google refusée."); }
        },
      });
      const holder = document.createElement("div");
      holder.style.cssText = "display:flex;justify-content:center;margin-bottom:4px";
      btn.replaceWith(holder);
      window.google.accounts.id.renderButton(holder, { theme: "filled_black", size: "large", text: "continue_with", shape: "pill", width: 320 });
    };
    s.onerror = () => btn.addEventListener("click", () => setError("Impossible de charger Google."));
    document.head.appendChild(s);
  }

  /* ---------- Liens annexes ---------- */
  function bindLinks() {
    $("forgotLink").addEventListener("click", (e) => {
      e.preventDefault();
      toast("Réinitialisation par email bientôt disponible : contacte-nous sur WhatsApp.", "info", 4200);
    });
    $("authSwitchBtn").addEventListener("click", () => {
      setMode(mode === "login" ? "register" : "login");
    });
  }

  /* ---------- Init ---------- */
  async function init() {
    // Déjà connecté ? (vérification réelle côté serveur)
    try { await window.API.me(); redirectAfterAuth(); return; } catch {}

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