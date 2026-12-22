/* Cluster — authentification via sessions serveur sécurisées. */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const SESSION_KEY = "cluster_session";
  let mode = "login";
  let googleClientId = null;
  let googleReady = false;

  function toast(message, kind = "info", ms = 2600) {
    const element = $("toast");
    element.textContent = message;
    element.classList.toggle("error", kind === "error");
    element.classList.add("show");
    clearTimeout(element._tid);
    element._tid = setTimeout(() => element.classList.remove("show"), ms);
  }

  function setError(message) {
    const element = $("authError");
    element.hidden = !message;
    element.textContent = message || "";
  }

  function errorMessage(error) {
    const messages = {
      invalid_credentials: "Email ou mot de passe incorrect.",
      email_taken: "Un compte existe déjà avec cette adresse.",
      invalid_email: "Email invalide.",
      weak_password: "Le mot de passe doit contenir au moins 6 caractères.",
      too_many_requests: "Trop de tentatives. Réessaie un peu plus tard.",
      google_not_configured: "La connexion Google n'est pas configurée.",
      invalid_google_token: "La vérification Google a échoué.",
      database_unavailable: "Le service est temporairement indisponible.",
    };
    return messages[error.apiCode] || "Connexion impossible. Vérifie ta connexion et réessaie.";
  }

  function saveSession(user) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ user, createdAt: new Date().toISOString() })); }
    catch (error) { console.warn("Session utilisateur non mise en cache localement.", error); }
  }

  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (error) { console.warn("Cache de session impossible à effacer.", error); }
  }

  function redirectAfterAuth() {
    const next = new URLSearchParams(window.location.search).get("next");
    const safeNext = next && !next.startsWith("//") && (next.startsWith("/") || next.startsWith("./"));
    window.location.replace(safeNext ? next : "./index.html");
  }

  function setLoading(loading) {
    $("authSubmit").disabled = loading;
    $("authSubmitLabel").textContent = loading
      ? (mode === "login" ? "Connexion…" : "Création…")
      : (mode === "login" ? "Se connecter" : "Créer mon compte");
  }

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

  async function finishAuth(result) {
    saveSession(result.user);
    toast(mode === "login" || result.user.provider === "google" ? "Connexion réussie." : "Compte créé.");
    setTimeout(redirectAfterAuth, 350);
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("Email invalide."); return; }
    if (password.length < 6) { setError("Le mot de passe doit contenir au moins 6 caractères."); return; }

    setLoading(true);
    try {
      const result = mode === "login"
        ? await window.API.login(email, password)
        : await window.API.register(email, password);
      await finishAuth(result);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  function loadGoogleScript() {
    return new Promise((resolve, reject) => {
      if (window.google?.accounts?.id) return resolve();
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Google Identity Services failed to load."));
      document.head.appendChild(script);
    });
  }

  async function configureGoogle() {
    try {
      googleClientId = (await window.API.config()).googleClientId;
      if (!googleClientId) return;
      await loadGoogleScript();
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async ({ credential }) => {
          const button = $("googleBtn");
          button.disabled = true;
          try {
            await finishAuth(await window.API.google(credential));
          } catch (error) {
            setError(errorMessage(error));
          } finally {
            button.disabled = false;
          }
        },
      });
      googleReady = true;
    } catch (error) {
      console.error("Google sign-in setup failed.", error);
    }
  }

  function bind() {
    $("authForm").addEventListener("submit", submit);
    $("authSwitchBtn").addEventListener("click", () => setMode(mode === "login" ? "register" : "login"));
    $("togglePassword").addEventListener("click", () => {
      const input = $("authPassword");
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      $("togglePassword").setAttribute("aria-label", show ? "Masquer le mot de passe" : "Afficher le mot de passe");
    });
    $("googleBtn").addEventListener("click", () => {
      if (!googleClientId) {
        setError("La connexion Google n'est pas configurée.");
        return;
      }
      if (!googleReady) {
        setError("Le service Google n'est pas disponible. Réessaie dans un instant.");
        return;
      }
      window.google.accounts.id.prompt();
    });
    $("forgotLink").addEventListener("click", (event) => {
      event.preventDefault();
      toast("La réinitialisation par email n'est pas encore configurée.", "error", 3500);
    });
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    setMode(params.get("mode") === "register" ? "register" : "login");
    bind();

    try {
      const session = await window.API.me();
      saveSession(session.user);
      redirectAfterAuth();
      return;
    } catch (error) {
      clearSession();
      if (error.status !== 401) setError(errorMessage(error));
    }

    configureGoogle();
    setTimeout(() => $("authEmail").focus(), 150);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
