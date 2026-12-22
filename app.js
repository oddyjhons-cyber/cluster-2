/* ============================================================
   Cluster — Controller final (API serveur)
   ------------------------------------------------------------
   v6 "checkout WhatsApp + quota journalier + base ×100" :
   - 5 analyses/jour en gratuit, Pro = illimité
   - Erreurs 402 gérées partout
   - Chaque bouton de plan ouvre WhatsApp avec le plan pré-rempli
   - Carte "Parler à l'équipe" gérée aussi en JS (cohérent)
   ============================================================ */
(function () {
  "use strict";

  const U = {
    hash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    },
    round(n, d = 1) { const f = 10 ** d; return Math.round(n * f) / f; },
    fmtNumber(n) {
      if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
      if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
      if (n >= 1e3) return (n / 1e3).toFixed(1) + "k";
      return n.toString();
    },
    slug(s) {
      return (s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "report");
    },
    downloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 100);
    },
    escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
      })[c]);
    },
  };
  const SOURCE_CATEGORIES = {
    institutionnel: { label: "Institutions & publiques", priority: 1 },
    marche: { label: "Marchés & finance", priority: 1 },
    regulateur: { label: "Régulateurs", priority: 1 },
    etude: { label: "Instituts d'études", priority: 2 },
    tech: { label: "Tech & cloud", priority: 2 },
    opendata: { label: "Open data", priority: 2 },
    sectoriel: { label: "Sectoriel", priority: 2 },
    presse: { label: "Presse spécialisée", priority: 3 },
    academique: { label: "Académique", priority: 3 },
  };

  /* ============================================================
     WHATSAPP (agency + checkout)
     ============================================================ */
  const WHATSAPP_NUMBER = "242065169224"; // +242 06 516 92 24 (Congo-Brazzaville)

  function openWhatsApp(message) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = url;
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  /* ============================================================
     STATE
     ============================================================ */
  const State = {
    session: null,
    lastReport: null,
    currentTab: "analysis",
    compareBase: null,
    currentFile: null,
    uploadMode: "full",
    sourcesCurrent: [],
  };
  let HistoryItems = [];

  /* ============================================================
     HELPERS
     ============================================================ */
  const $ = (id) => document.getElementById(id);
  const esc = U.escapeHtml;

  function toast(msg, kind = "info", ms = 2400) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.toggle("error", kind === "error");
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.classList.remove("show"), ms);
  }

  function setSkeleton(on) {
    $("skeleton").hidden = !on;
    $("reportContent").hidden = on;
    $("followupDock").hidden = on;
  }

  /* ---------- Gestion uniforme des erreurs 402 ---------- */
  function handleUpgradeError(e, fallbackMsg = "Erreur · réessaie") {
    const msg = String(e?.message || e || "");
    const isUpgrade = e?.code === 402 || msg.includes("quota") || msg.includes("upgrade") || msg.includes("plan_required");
    if (isUpgrade) {
      const limit = window.API?._freeDailyLimit || 5;
      const plan = e?.requiredPlan || "pro";
      if (plan === "business") {
        toast("Cette fonctionnalité est réservée au plan Business.", "error", 3600);
      } else {
        toast(`Limite gratuite atteinte (${limit}/jour). Passe en Pro pour continuer.`, "error", 3600);
      }
      openPricing();
      return true;
    }
    toast(fallbackMsg, "error", 3000);
    return false;
  }

  /* ---------- 1. HEADLINE ---------- */
  function renderHeadline(r) {
    const v = r.verdict || {};
    $("verdictLabel").textContent = v.label || "—";
    $("verdictTag").textContent = (v.tag || "signal").toUpperCase();
    const dot = $("verdictDot");
    const colors = { good: "#5b9aff", warn: "#ffb547", bad: "#ff5b5b", info: "#9dc7ff" };
    dot.style.background = colors[v.tone] || "#5b9aff";
    dot.style.boxShadow = `0 0 10px ${colors[v.tone] || "#5b9aff"}`;

    $("headlineText").textContent = r.headline || "—";
    $("headlineQuery").textContent = r.query ? `« ${r.query} » · ${new Date(r.date).toLocaleString("fr-FR")}` : "";
  }

  /* ---------- 2. LES 3 QUESTIONS ---------- */
  function renderQuestions(r) {
    const h = r.whatsHappening || {};
    const n = r.whatsNext || {};

    $("whatsHappeningTitle").textContent = h.title || "Ce qui se passe";
    $("whatsHappeningSentence").textContent = h.sentence || "—";
    $("whatsHappeningDetail").textContent = h.detail || "—";

    let extraH = $("whatsHappeningExtra");
    if (!extraH) {
      extraH = document.createElement("div");
      extraH.id = "whatsHappeningExtra";
      extraH.className = "question-extra";
      $("whatsHappeningDetail").parentNode.appendChild(extraH);
    }
    extraH.innerHTML = (h.extra || []).map((p) => `<p class="question-extra-p">${esc(p)}</p>`).join("");

    $("whatsNextTitle").textContent = n.title || "Ce qui va se passer";
    $("whatsNextSentence").textContent = n.sentence || "—";
    $("whatsNextDetail").textContent = n.detail || "—";

    let extraN = $("whatsNextExtra");
    if (!extraN) {
      extraN = document.createElement("div");
      extraN.id = "whatsNextExtra";
      extraN.className = "question-extra";
      $("whatsNextDetail").parentNode.appendChild(extraN);
    }
    extraN.innerHTML = (n.extra || []).map((p) => `<p class="question-extra-p">${esc(p)}</p>`).join("");

    const list = r.whatToDo || [];
    $("whatToDoList").innerHTML = list.length
      ? list.map((w) => `
          <div class="whattodo-item">
            <div class="whattodo-header">
              <span class="whattodo-label">${esc(w.label || "")}</span>
              ${w.role ? `<span class="whattodo-role">${esc(w.role)}</span>` : ""}
            </div>
            <p class="whattodo-sentence">${esc(w.sentence || "")}</p>
            ${w.detail ? `<p class="whattodo-detail">${esc(w.detail)}</p>` : ""}
            ${Array.isArray(w.extra) && w.extra.length ? `
              <ul class="whattodo-extra">
                ${w.extra.map((p) => `<li>${esc(p)}</li>`).join("")}
              </ul>
            ` : ""}
          </div>
        `).join("")
      : `<div class="empty-state">—</div>`;
  }

  /* ---------- 3. GRAPHIQUE PRINCIPAL ---------- */
  function renderMainChart(r) {
    const insight = $("chartInsight");
    insight.textContent = r.chartInsight || "";

    const badge = $("chartBadge");
    const delta = r.predictionDetail?.deltaPct ?? 0;
    badge.textContent = delta >= 0 ? `↗ +${delta}%` : `↘ ${delta}%`;
    badge.className = "badge " + (delta >= 0 ? "up" : "down");

    requestAnimationFrame(() => {
      requestAnimationFrame(() => window.Charts.drawMainChart(r));
    });
  }

  /* ---------- 4. DÉTAILS (accordéon enrichi) ---------- */
  function renderDetails(r) {
    const d = r.details || {};
    const kpis = Array.isArray(d.kpis) ? d.kpis : [];
    $("kpiGrid").innerHTML = kpis.map((k) => `
      <div class="kpi ${k.dir || ""}">
        <div class="kpi-label">${esc(k.label || "")}</div>
        <div class="kpi-value">${esc(k.value || "—")}</div>
        <div class="kpi-delta ${k.dir || ""}">${esc(k.delta || "")}</div>
      </div>
    `).join("");

    const signals = Array.isArray(d.signals) ? d.signals : [];
    const L = { good: "OK", warn: "À surveiller", bad: "Attention" };
    $("signalsGrid").innerHTML = signals.length ? signals.map((s) => `
      <div class="signal-row ${s.level || "warn"}">
        <div class="signal-dot"></div>
        <div class="signal-body">
          <div class="signal-title">${esc(s.title || "")}</div>
          <div class="signal-desc">${esc(s.text || "")}</div>
        </div>
        <div class="signal-level">${L[s.level] || "—"}</div>
      </div>
    `).join("") : `<div class="empty-state">Aucun signal.</div>`;

    const pd = r.predictionDetail || {};
    const drivers = Array.isArray(pd.drivers) ? pd.drivers : [];
    const risks = Array.isArray(pd.risks) ? pd.risks : [];
    const backtest = Array.isArray(pd.backtest) ? pd.backtest : [];

    let extraBody = $("detailsExtra");
    if (!extraBody) {
      extraBody = document.createElement("div");
      extraBody.id = "detailsExtra";
      $("detailsBody").appendChild(extraBody);
    }

    let html = "";
    if (drivers.length) {
      html += `<div class="details-section"><h4>Drivers de la projection</h4><ul class="pred-drivers">${drivers.map((x) => `<li><strong>${esc(x.title)}</strong>${esc(x.text)}</li>`).join("")}</ul></div>`;
    }
    if (risks.length) {
      html += `<div class="details-section"><h4>Risques & limites</h4><ul class="pred-risks">${risks.map((x) => `<li><strong>${esc(x.title)}</strong>${esc(x.text)}</li>`).join("")}</ul></div>`;
    }
    if (backtest.length) {
      html += `<div class="details-section"><h4>Backtest · erreur du modèle</h4><div class="pred-backtest">${backtest.map((b) => `
        <div class="bt-cell">
          <span class="bt-label">${esc(b.label)}</span>
          <span class="bt-val">${b.mape}${b.suffix || "%"}</span>
          <span class="bt-sub">${b.status === "good" ? "OK" : b.status === "warn" ? "À surveiller" : "Élevé"}</span>
        </div>`).join("")}</div></div>`;
    }

    const recos = Array.isArray(r.recos) ? r.recos : [];
    if (recos.length) {
      html += `<div class="details-section"><h4>Recommandations</h4>
        <div class="reco-list-full">
          ${recos.map((rc) => `
            <div class="reco-card">
              <div class="reco-card-head">
                <h5>${esc(rc.title || "")}</h5>
                ${rc.impact ? `<span class="reco-impact-badge">${esc(rc.impact)}</span>` : ""}
              </div>
              <p class="reco-desc">${esc(rc.desc || "")}</p>
              ${rc.why ? `<p class="reco-why"><strong>Pourquoi :</strong> ${esc(rc.why)}</p>` : ""}
              ${Array.isArray(rc.steps) && rc.steps.length ? `
                <ol class="reco-steps">
                  ${rc.steps.map((s) => `<li>${esc(s)}</li>`).join("")}
                </ol>
              ` : ""}
            </div>
          `).join("")}
        </div>
      </div>`;
    }

    extraBody.innerHTML = html;
    $("methodologyBody").innerHTML = d.methodology || "<p>—</p>";
  }

  /* ---------- 5. SOURCES ---------- */
  function renderSources(r) {
    State.sourcesCurrent = Array.isArray(r.sources) ? r.sources : [];
    const narrative = r.sourcesNarrative || {};
    const count = narrative.count || State.sourcesCurrent.length;
    const featured = narrative.featured || [];

    $("sourcesCount").textContent = `${count} sources`;
    $("sourcesIntro").textContent =
      `J'ai croisé ${count} sources publiques, les ai pondérées par fiabilité, puis j'ai synthétisé ce qui en ressort. Les principales :`;

    $("sourcesFeatured").innerHTML = featured.map((s) => `
      <li class="source-featured">
        <a href="${esc(s.url || "#")}" target="_blank" rel="noopener noreferrer">${esc(s.name || "")}</a>
        <span class="source-contribution">${esc(s.contribution || "")}</span>
      </li>
    `).join("");

    $("sourcesFullCount").textContent = `${State.sourcesCurrent.length} sources`;
    paintSourcesGroups();
  }

  function paintSourcesGroups() {
    const cats = {};
    State.sourcesCurrent.forEach((s) => { (cats[s.cat] = cats[s.cat] || []).push(s); });
    const order = Object.keys(cats).sort((a, b) =>
      (SOURCE_CATEGORIES[a]?.priority || 9) - (SOURCE_CATEGORIES[b]?.priority || 9)
    );

    if (!State.sourcesCurrent.length) {
      $("sourcesGroups").innerHTML = `<div class="empty-state">Aucune source.</div>`;
      return;
    }

    $("sourcesGroups").innerHTML = order.map((catKey) => {
      const catMeta = SOURCE_CATEGORIES[catKey] || { label: catKey };
      return `
        <div class="src-group">
          <h4>${esc(catMeta.label)} · ${cats[catKey].length}</h4>
          <ul class="src-list">
            ${cats[catKey].map((s) => `
              <li class="src-row">
                <span class="src-grade ${s.grade || "C"}">${esc(s.grade || "C")}</span>
                <span class="src-name"><a href="${esc(s.url || "#")}" target="_blank" rel="noopener noreferrer">${esc(s.name || "")}</a></span>
                <span class="src-contrib">${esc(s.contribution || "")}</span>
                <span class="src-fresh">${esc(s.fresh || "")}</span>
              </li>
            `).join("")}
          </ul>
        </div>
      `;
    }).join("");
  }

  /* ---------- 6. MÉDIAS ---------- */
  function renderMedia(m) {
    m = m || { images: [], videos: [] };
    const hasMedia = (m.images && m.images.length) || (m.videos && m.videos.length);
    $("mediaPanel").hidden = !hasMedia;
    $("mediaGallery").innerHTML = (m.images || []).map((img) => `
      <figure class="media-gallery-item">
        <img src="${esc(img.url)}" alt="${esc(img.caption)}" loading="lazy"
             onerror="this.parentElement.style.display='none'" />
        <figcaption>${esc(img.caption)}</figcaption>
      </figure>
    `).join("");
    $("mediaVideos").innerHTML = (m.videos || []).map((v) => `
      <div class="media-video-item">
        <div class="ratio">
          <iframe src="${esc(v.embedUrl)}" title="${esc(v.title)}" loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen></iframe>
        </div>
        <div class="media-video-meta">
          <strong>${esc(v.title)}</strong><span>${esc(v.source)}</span>
        </div>
      </div>
    `).join("");
  }

  /* ---------- FOLLOWUP ---------- */
  function renderFollowupSuggestions(r) {
    const growth = r.growth ?? 0;
    const suggestions = [
      "Comparer avec un autre produit",
      growth > 0 ? "Stress-test -15%" : "Stress-test +15%",
      "Plan d'action 90 jours",
      "Détail méthodologie",
    ];
    $("followupSuggestions").innerHTML = suggestions.map((s) =>
      `<button class="chip" data-followup="${esc(s)}">${esc(s)}</button>`
    ).join("");
  }

  /* ---------- RAPPORT COMPLET ---------- */
  function renderReport(r) {
    State.lastReport = r;
    $("results").hidden = false;
    $("hero").style.display = "none";
    $("comparePanel")?.setAttribute("hidden", "");

    renderHeadline(r);
    renderQuestions(r);
    renderMainChart(r);
    renderDetails(r);
    renderSources(r);
    renderMedia(r);
    renderFollowupSuggestions(r);

    $("detailsBody").hidden = true;
    $("detailsToggle").setAttribute("aria-expanded", "false");
    $("sourcesFullPanel").hidden = true;
  }

  /* ---------- COMPARE ---------- */
  function renderCompare(a, b) {
    if (!a || !b) return;
    const delta = (av, bv) => {
      const d = (av || 0) - (bv || 0);
      if (Math.abs(d) < 0.5) return `<span class="compare-delta neu">≈ égal</span>`;
      return `<span class="compare-delta ${d > 0 ? "pos" : "neg"}">${d > 0 ? "+" : ""}${U.round(d, 1)} pour « ${d > 0 ? esc(a.query) : esc(b.query)} »</span>`;
    };
    const rows = [
      { label: "Croissance YoY", a: a.growth ?? 0, b: b.growth ?? 0, fmt: (v) => `${v > 0 ? "+" : ""}${v}%` },
      { label: "Taille du marché", a: a.marketSizeMd ?? 0, b: b.marketSizeMd ?? 0, fmt: (v) => `${v} Md€` },
      { label: "Part de marché", a: a.share ?? 0, b: b.share ?? 0, fmt: (v) => `${v}%` },
    ];
    const html = `
      <div class="compare-head">
        <div class="who">A · ${esc(a.query)}</div>
        <div class="who">B · ${esc(b.query)}</div>
      </div>
      <div class="compare-headline">
        <div>${esc(a.headline || "")}</div>
        <div>${esc(b.headline || "")}</div>
      </div>
      ${rows.map((row) => `
        <div class="compare-row">
          <div class="compare-label">${esc(row.label)}</div>
          <div class="compare-a">${row.fmt(row.a)}</div>
          <div class="compare-vs">VS</div>
          <div class="compare-b">${row.fmt(row.b)}</div>
          ${delta(row.a, row.b)}
        </div>
      `).join("")}
    `;
    let panel = $("comparePanel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "comparePanel";
      panel.className = "glass panel compare-panel";
      $("reportContent").appendChild(panel);
    }
    panel.innerHTML = `
      <div class="panel-head">
        <h3>Comparaison</h3>
        <button class="icon-btn" id="closeCompareBtn">✕ Fermer</button>
      </div>
      <div class="compare-grid">${html}</div>
    `;
    panel.hidden = false;
    $("closeCompareBtn").addEventListener("click", () => { panel.hidden = true; });
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ============================================================
     FOCUS TRAP pour modals
     ============================================================ */
  function trapFocus(el) {
    if (!el) return;
    const focusable = el.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    function onKey(e) {
      if (e.key !== "Tab") return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    el._trapHandler = onKey;
    el.addEventListener("keydown", onKey);
    setTimeout(() => first.focus(), 50);
  }
  function releaseTrap(el) {
    if (el && el._trapHandler) el.removeEventListener("keydown", el._trapHandler);
  }

  /* ============================================================
     SESSION / PLAN / QUOTA
     ============================================================ */
  async function loadSession() {
    try {
      State.session = await window.API.me();
      updatePlanUI();
    } catch (e) {
      if (e.status === 401) {
        try { localStorage.removeItem("cluster_session"); } catch (storageError) { console.warn(storageError); }
        const next = encodeURIComponent(location.pathname + location.search);
        location.replace(`./auth.html?next=${next}`);
        return;
      }
      console.error("Impossible de charger la session.", e);
      toast("Impossible de charger la session", "error");
      return;
    }
    try {
      HistoryItems = await window.API.history();
      renderHistory();
    } catch (error) {
      console.error("Impossible de charger l'historique.", error);
      toast("Impossible de charger l'historique", "error");
    }
  }

  function updatePlanUI() {
    const plan = State.session?.plan || "free";
    const labels = { free: "Gratuit", pro: "Pro", business: "Business" };
    const sb = $("sidebarPlanLabel");
    if (!sb) return;
    const q = State.session?.quota;
    if (plan === "free" && q) {
      const used = Math.min(q.used, q.limit);
      sb.textContent = `Plan Gratuit · ${used}/${q.limit} aujourd'hui`;
    } else {
      sb.textContent = `Plan ${labels[plan]}`;
    }
  }

  /* ============================================================
     ANALYSE
     ============================================================ */
  async function runAnalysis(overrideQuery) {
    const q = (overrideQuery || $("queryInput").value).trim();
    if (q.length < 2) { toast("Sujet trop court (2 car. min)"); return; }

    const btn = $("analyzeBtn");
    btn.disabled = true;

    $("results").hidden = false;
    $("hero").style.display = "none";
    setSkeleton(true);

    try {
      const report = await window.API.analyze(q);
      setSkeleton(false);
      renderReport(report);
      await loadSession();
      switchTab("analysis");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setSkeleton(false);
      handleUpgradeError(e, "Erreur · réessaie");
      console.error(e);
    } finally {
      btn.disabled = false;
    }
  }

  /* ============================================================
     RESET
     ============================================================ */
  function resetAnalysis() {
    State.lastReport = null;
    $("results").hidden = true;
    $("hero").style.display = "block";
    $("queryInput").value = "";
    $("followupInput").value = "";
    $("predEmpty").hidden = false;
    $("predContent").hidden = true;
    if (window.Charts?.clear) window.Charts.clear();
    window.scrollTo({ top: 0, behavior: "smooth" });
    $("queryInput").focus();
  }

  /* ============================================================
     TABS
     ============================================================ */
  function switchTab(tab) {
    State.currentTab = tab;
    ["analysis", "artifacts", "projects", "predictions"].forEach((t) => {
      const panel = $("tab-" + t);
      if (panel) panel.hidden = t !== tab;
    });
    document.querySelectorAll(".bottom-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    document.querySelectorAll(".sidebar-link").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    if (tab === "artifacts") renderArtifacts();
    if (tab === "projects") renderProjects();
    if (tab === "predictions" && State.lastReport) renderPredictions(State.lastReport);
  }

  /* ============================================================
     HISTORIQUE
     ============================================================ */
  function renderHistory() {
    const items = HistoryItems;
    const sb = $("sidebarHistory");
    if (sb) {
      sb.innerHTML = items.length
        ? items.slice(0, 8).map((h, i) => `<li data-index="${i}">${esc(h.query)}</li>`).join("")
        : `<li class="h-empty">Aucune analyse</li>`;
      sb.querySelectorAll("li:not(.h-empty)").forEach((el) => {
        el.addEventListener("click", () => {
          const idx = Number(el.dataset.index);
          const item = items[idx];
          if (!item) return;
          switchTab("analysis");
          $("queryInput").value = item.query;
          runAnalysis();
        });
      });
    }
    const dr = $("drawerHistory");
    if (dr) {
      dr.innerHTML = items.length
        ? items.slice(0, 6).map((h, i) => `<li data-index="${i}">${esc(h.query)}</li>`).join("")
        : `<li style="color:rgba(255,255,255,0.4);font-size:12px;padding:8px 10px;">Aucune analyse</li>`;
      dr.querySelectorAll("li[data-index]").forEach((el) => {
        el.addEventListener("click", () => { MobileDrawer.close(); const item = items[Number(el.dataset.index)]; if (item) { switchTab("analysis"); $("queryInput").value = item.query; runAnalysis(); } });
      });
    }
    const list = $("historyList");
    if (list) {
      list.innerHTML = items.length
        ? items.map((h, i) => `
            <li class="history-item" data-index="${i}">
              <div class="history-item-query">${esc(h.query)}</div>
              <small>${new Date(h.date).toLocaleString("fr-FR")}</small>
            </li>`).join("")
        : `<li class="history-empty">Aucune analyse pour l'instant.</li>`;
      list.querySelectorAll(".history-item").forEach((el) => {
        el.addEventListener("click", () => {
          toggleHistory();
          const item = items[Number(el.dataset.index)];
          if (!item) return;
          switchTab("analysis");
          $("queryInput").value = item.query;
          runAnalysis();
        });
      });
    }
  }

  /* ============================================================
     ARTEFACTS
     ============================================================ */
  async function renderArtifacts() {
    const grid = $("artifactsGrid");
    let arts = [];
    try {
      arts = await window.API.artifactsList();
    } catch (error) {
      console.error("Impossible de charger les artefacts.", error);
      grid.innerHTML = `<div class="empty-state">Impossible de charger les artefacts.</div>`;
      toast("Impossible de charger les artefacts", "error");
      return;
    }
    if (!arts.length) {
      grid.innerHTML = `<div class="empty-state">Aucun artefact. Lancez une analyse puis cliquez sur « ＋ Artefact ».</div>`;
      return;
    }
    grid.innerHTML = arts.map((a) => `
      <div class="artifact-card" data-id="${a.id}">
        <h4>${esc(a.query)}</h4>
        <p>${esc(a.insight || "—")}</p>
        <div class="artifact-meta">
          <span>${esc(a.verdict || "—")}</span>
          <span>${new Date(a.date).toLocaleDateString("fr-FR")}</span>
        </div>
        <div class="artifact-actions">
          <button data-action="replay">Rejouer</button>
          <button data-action="delete">Supprimer</button>
        </div>
      </div>
    `).join("");

    grid.querySelectorAll(".artifact-card").forEach((card) => {
      const id = card.dataset.id;
      card.querySelector('[data-action="replay"]').addEventListener("click", () => {
        const art = arts.find((x) => x.id === id);
        if (!art) return;
        switchTab("analysis");
        $("queryInput").value = art.query;
        runAnalysis();
      });
      card.querySelector('[data-action="delete"]').addEventListener("click", async () => {
        await window.API.artifactsDelete(id);
        renderArtifacts();
        toast("Artefact supprimé");
      });
    });
  }

  /* ============================================================
     PROJETS
     ============================================================ */
  async function renderProjects() {
    const grid = $("projectsGrid");
    let projects = [];
    try {
      projects = await window.API.projectsList();
    } catch (error) {
      console.error("Impossible de charger les projets.", error);
      grid.innerHTML = `<div class="empty-state">Impossible de charger les projets.</div>`;
      toast("Impossible de charger les projets", "error");
      return;
    }
    if (!projects.length) {
      grid.innerHTML = `<div class="empty-state">Aucun projet. Créez-en un ci-dessus pour regrouper vos analyses.</div>`;
      return;
    }
    grid.innerHTML = projects.map((p) => `
      <div class="project-card">
        <h4>${esc(p.name)}</h4>
        <p>${p.items.length} élément${p.items.length > 1 ? "s" : ""} · ${new Date(p.date).toLocaleDateString("fr-FR")}</p>
        <div class="project-items">
          ${p.items.slice(0, 4).map((it) => `<span>${esc(it.title)}</span>`).join("")}
          ${p.items.length === 0 ? `<span style="color:rgba(255,255,255,0.4);">Aucun élément pour l'instant</span>` : ""}
        </div>
      </div>
    `).join("");
  }

  function toggleHistory() {
    const p = $("historyPanel"), o = $("historyOverlay");
    p.classList.toggle("open"); o.classList.toggle("active");
  }

  /* ============================================================
     PRÉDICTIONS
     ============================================================ */
  function renderPredictions(r) {
    if (!r) return;
    const detail = r.predictionDetail;
    const empty = $("predEmpty");
    const content = $("predContent");
    if (!detail) { empty.hidden = false; content.hidden = true; return; }
    empty.hidden = true; content.hidden = false;

    $("predTitle").textContent = `${r.query} · projection 6 mois`;
    $("predSub").textContent =
      `Point de départ ${U.round(detail.startVal, 1)} → ${U.round(detail.last, 1)} (${detail.deltaPct > 0 ? "+" : ""}${detail.deltaPct}%)`;
    $("predHorizon").textContent = "6 mois";
    $("predMape").textContent = `${detail.backtest?.[0]?.mape ?? "—"}%`;
    $("predConf").textContent = `${r.confidence ?? 0}%`;

    const fanBadge = $("predFanBadge");
    fanBadge.textContent = detail.deltaPct > 0 ? `↗ +${detail.deltaPct}%` : `↘ ${detail.deltaPct}%`;
    fanBadge.className = "badge " + (detail.deltaPct > 0 ? "up" : "down");

    const months = detail.months || [];
    $("predTableSub").textContent = `${months.length} points`;
    $("predTable").innerHTML = `
      <div class="pred-table-head"><span>Horizon</span><span>Valeur</span><span>IC bas</span><span>IC haut</span><span>Δ vs T0</span></div>
      ${months.map((m) => `
        <div class="pred-table-row">
          <span class="pt-h">${esc(m.h)}</span>
          <span class="pt-val">${U.round(m.value, 1)}</span>
          <span class="pt-ci">${U.round(m.ciLow, 1)}</span>
          <span class="pt-ci">${U.round(m.ciHigh, 1)}</span>
          <span class="pt-delta ${m.dir}">${m.deltaPct > 0 ? "+" : ""}${m.deltaPct}%</span>
        </div>
      `).join("")}
    `;

    $("predDrivers").innerHTML = (detail.drivers || []).map((d) => `<li><strong>${esc(d.title)}</strong>${esc(d.text)}</li>`).join("");
    $("predRisks").innerHTML = (detail.risks || []).map((rk) => `<li><strong>${esc(rk.title)}</strong>${esc(rk.text)}</li>`).join("");
    $("predBacktestSub").textContent = "Erreur du modèle";
    $("predBacktest").innerHTML = (detail.backtest || []).map((b) => `
      <div class="bt-cell">
        <span class="bt-label">${esc(b.label)}</span>
        <span class="bt-val">${b.mape}${b.suffix || "%"}</span>
        <span class="bt-sub">${b.status === "good" ? "OK" : b.status === "warn" ? "À surveiller" : "Élevé"}</span>
      </div>
    `).join("");
    $("predMethodoBody").innerHTML = detail.methodo || "<p>—</p>";

    requestAnimationFrame(() => {
      requestAnimationFrame(() => window.Charts.drawFanChart(r));
    });
  }

  /* ============================================================
     EXPORTS
     ============================================================ */
  function exportJson(report) {
    if (State.session?.plan === "free") {
      toast("Export réservé aux plans Pro / Business", "error");
      openPricing();
      return;
    }
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    U.downloadBlob(blob, `cluster-${U.slug(report.query)}.json`);
    toast("JSON téléchargé");
  }

  function exportMd(report) {
    if (State.session?.plan === "free") {
      toast("Export réservé aux plans Pro / Business", "error");
      openPricing();
      return;
    }
    const md = [
      `# Cluster — ${report.query}`, ``,
      `> **${report.headline || ""}**`, ``,
      `## Ce qui se passe`, ``,
      report.whatsHappening?.sentence || "—", ``,
      report.whatsHappening?.detail || "", ``,
      ...((report.whatsHappening?.extra || []).map((p) => `- ${p}`)), ``,
      `## Ce qui va se passer`, ``,
      report.whatsNext?.sentence || "—", ``,
      report.whatsNext?.detail || "", ``,
      ...((report.whatsNext?.extra || []).map((p) => `- ${p}`)), ``,
      `## Ce que je ferais`, ``,
      ...((report.whatToDo || []).map((w) => {
        let block = `- **${w.label}** — ${w.sentence}`;
        if (w.detail) block += `\n  ${w.detail}`;
        if (Array.isArray(w.extra) && w.extra.length) {
          block += `\n${w.extra.map((p) => `  - ${p}`).join("\n")}`;
        }
        return block;
      })), ``,
      `## Recommandations`, ``,
      ...((report.recos || []).map((rc) => {
        let block = `### ${rc.title}\n${rc.desc}`;
        if (rc.why) block += `\n**Pourquoi :** ${rc.why}`;
        if (Array.isArray(rc.steps) && rc.steps.length) {
          block += `\n${rc.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
        }
        return block;
      })), ``,
      `## Sources (${report.sourcesNarrative?.count || 0})`, ``,
      ...(report.sourcesNarrative?.featured || []).map((s) => `- [${s.name}](${s.url}) — ${s.contribution}`), ``,
      `---`, ``, `_Cluster est une IA et peut faire des erreurs._`,
    ].join("\n");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    U.downloadBlob(blob, `cluster-${U.slug(report.query)}.md`);
    toast("Markdown téléchargé");
  }

  async function exportPdf(report) {
    if (State.session?.plan === "free") {
      toast("Export PDF réservé aux plans Pro / Business", "error");
      openPricing();
      return;
    }
    try {
      const res = await window.API.exportPdf(report);
      if (res?.url) { window.open(res.url, "_blank"); return; }
      const txt = [
        `CLUSTER — RAPPORT`, `================`, ``,
        `Sujet : ${report.query}`,
        `Date : ${new Date(report.date).toLocaleString("fr-FR")}`, ``,
        report.headline || "", ``,
        `CE QUI SE PASSE`, `---`, report.whatsHappening?.sentence || "—", "",
        report.whatsHappening?.detail || "", ``,
        ...((report.whatsHappening?.extra || []).map((p) => `- ${p}`)), ``,
        `CE QUI VA SE PASSER`, `---`, report.whatsNext?.sentence || "—", "",
        report.whatsNext?.detail || "", ``,
        ...((report.whatsNext?.extra || []).map((p) => `- ${p}`)), ``,
        `CE QUE JE FERAIS`, `---`,
        ...(report.whatToDo || []).map((w) => `- ${w.label} : ${w.sentence}`), ``,
        `RECOMMANDATIONS`, `---`,
        ...((report.recos || []).map((rc) => `- ${rc.title} — ${rc.desc}`)), ``,
        `SOURCES`, `---`,
        ...(report.sourcesNarrative?.featured || []).map((s) => `- ${s.name} — ${s.url}`),
      ].join("\n");
      const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
      U.downloadBlob(blob, `cluster-${U.slug(report.query)}.txt`);
      toast("PDF simulé → TXT téléchargé (backend = vrai PDF)");
    } catch (e) {
      handleUpgradeError(e, "Erreur export PDF");
    }
  }

  /* ============================================================
     MODALS
     ============================================================ */
  function openPricing() {
    $("pricingModal").hidden = false;
    trapFocus($("pricingModal").querySelector(".modal"));
  }
  function closePricing() {
    $("pricingModal").hidden = true;
    releaseTrap($("pricingModal").querySelector(".modal"));
  }

  function openCompareModal() {
    State.compareBase = State.lastReport;
    if (!State.compareBase) return;
    $("compareModalSub").textContent = `Avec quoi comparer « ${State.compareBase.query} » ?`;
    $("compareInput").value = "";
    $("compareSuggestions").innerHTML = ["iPhone 14", "Samsung Galaxy S24", "Pixel 9", "OnePlus 12"]
      .map((s) => `<button class="chip" data-q="${esc(s)}">${esc(s)}</button>`).join("");
    $("compareModal").hidden = false;
    trapFocus($("compareModal").querySelector(".modal"));
    setTimeout(() => $("compareInput").focus(), 60);
  }
  function closeCompareModal() {
    $("compareModal").hidden = true;
    releaseTrap($("compareModal").querySelector(".modal"));
  }

  /* ============================================================
     MOBILE DRAWER
     ============================================================ */
  const MobileDrawer = {
    open() { $("mobileDrawer").classList.add("open"); $("mobileDrawer").setAttribute("aria-hidden", "false"); $("drawerOverlay").classList.add("active"); },
    close() { $("mobileDrawer").classList.remove("open"); $("mobileDrawer").setAttribute("aria-hidden", "true"); $("drawerOverlay").classList.remove("active"); },
    toggle() { $("mobileDrawer").classList.contains("open") ? MobileDrawer.close() : MobileDrawer.open(); },
  };

  /* ============================================================
     COMMAND PALETTE
     ============================================================ */
  const CommandPalette = (() => {
    let items = [], selected = 0;
    function open() { $("cmdOverlay").hidden = false; $("cmdInput").value = ""; $("cmdInput").focus(); build(""); }
    function close() { $("cmdOverlay").hidden = true; }
    function toggle() { $("cmdOverlay").hidden ? open() : close(); }
    function build(query) {
      const q = query.toLowerCase().trim();
      items = [];
      items.push({ section: "Actions", label: "Nouvelle analyse", hint: "⌘↵", icon: "+", action: () => { close(); resetAnalysis(); switchTab("analysis"); } });
      items.push({ section: "Actions", label: "Ouvrir Tarifs", hint: "", icon: "★", action: () => { close(); openPricing(); } });
      items.push({ section: "Actions", label: "Historique", hint: "", icon: "◷", action: () => { close(); toggleHistory(); } });
      ["analysis", "artifacts", "projects", "predictions"].forEach((t) => {
        const names = { analysis: "Analyse", artifacts: "Artefacts", projects: "Projets", predictions: "Prédictions" };
        items.push({ section: "Navigation", label: names[t], hint: "", icon: "→", action: () => { close(); switchTab(t); } });
      });
      HistoryItems.slice(0, 8).forEach((h) => {
        items.push({ section: "Historique", label: h.query, hint: new Date(h.date).toLocaleDateString("fr-FR"), icon: "◷", action: () => { close(); switchTab("analysis"); $("queryInput").value = h.query; runAnalysis(); } });
      });
      if (q) items = items.filter((it) => it.label.toLowerCase().includes(q) || it.section.toLowerCase().includes(q));
      selected = 0;
      paint();
    }
    function paint() {
      const sections = {};
      items.forEach((it) => { (sections[it.section] = sections[it.section] || []).push(it); });
      if (!items.length) { $("cmdResults").innerHTML = `<div class="cmd-empty">Aucun résultat</div>`; return; }
      let html = "", idx = 0;
      Object.keys(sections).forEach((sec) => {
        html += `<div class="cmd-section">${sec}</div>`;
        sections[sec].forEach((it) => {
          html += `<div class="cmd-row ${idx === selected ? "selected" : ""}" data-idx="${idx}">
            <span class="cmd-icon">${it.icon}</span>
            <span>${esc(it.label)}</span>
            ${it.hint ? `<span class="cmd-hint">${esc(it.hint)}</span>` : ""}
          </div>`;
          idx++;
        });
      });
      $("cmdResults").innerHTML = html;
      $("cmdResults").querySelectorAll(".cmd-row").forEach((row) => {
        row.addEventListener("click", () => { const it = items[Number(row.dataset.idx)]; if (it?.action) it.action(); });
      });
    }
    function bind() {
      $("cmdInput").addEventListener("input", (e) => build(e.target.value));
      $("cmdInput").addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); selected = Math.min(items.length - 1, selected + 1); paint(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); selected = Math.max(0, selected - 1); paint(); }
        else if (e.key === "Enter") { e.preventDefault(); const it = items[selected]; if (it?.action) it.action(); }
        else if (e.key === "Escape") close();
      });
      $("cmdOverlay").addEventListener("click", (e) => { if (e.target === $("cmdOverlay")) close(); });
    }
    return { open, close, toggle, bind };
  })();

  /* ============================================================
     UPLOAD PIPELINE
     ============================================================ */
  const UploadPipeline = (() => {
    const ALLOWED = ["csv", "xlsx", "xls", "json", "tsv"];
    const MAX_SIZE = 8 * 1024 * 1024;

    function close() {
      $("uploadOptions").hidden = true;
      State.currentFile = null;
      $("uploadPreview").innerHTML = "";
    }

    function setFile(file) {
      if (!file) return;
      if (State.session?.plan !== "business" && State.session?.plan !== "pro") {
        toast("Import réservé au plan Business", "error");
        openPricing();
        return;
      }
      const ext = file.name.split(".").pop().toLowerCase();
      if (!ALLOWED.includes(ext)) { toast(`Format non supporté (.${ext})`, "error"); return; }
      if (file.size > MAX_SIZE) { toast(`Fichier trop lourd (${(file.size / 1024 / 1024).toFixed(1)} Mo > 8 Mo)`, "error"); return; }
      State.currentFile = file;
      State.uploadMode = "full";

      $("uploadOptions").hidden = false;
      $("uploadPreview").innerHTML = `
        <span class="uf-name">${esc(file.name)}</span>
        <span class="uf-meta">${(file.size / 1024).toFixed(1)} Ko · .${ext}</span>
        <button class="uf-remove" type="button" aria-label="Retirer le fichier">✕</button>
      `;
      $("uploadPreview").querySelector(".uf-remove").addEventListener("click", () => {
        State.currentFile = null;
        $("uploadPreview").innerHTML = "";
        $("uploadOptions").hidden = true;
      });
      $("uploadModeChips").querySelectorAll(".up-chip").forEach((c) => c.classList.toggle("active", c.dataset.mode === "full"));
    }

    function setMode(mode) {
      State.uploadMode = mode;
      $("uploadModeChips").querySelectorAll(".up-chip").forEach((c) => c.classList.toggle("active", c.dataset.mode === mode));
    }

    async function run() {
      if (!State.currentFile) { toast("Sélectionnez d'abord un fichier", "error"); return; }
      const btn = $("uploadRunBtn");
      btn.disabled = true;
      const old = btn.innerHTML;
      btn.innerHTML = "Analyse…";
      try {
        const report = await window.API.analyzeFile(State.currentFile, State.uploadMode);
        renderReport(report);
        setSkeleton(false);
        close();
        switchTab("analysis");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (e) {
        handleUpgradeError(e, "Erreur lors de l'analyse du fichier");
      } finally {
        btn.disabled = false;
        btn.innerHTML = old;
      }
    }

    function bind() {
      const drop = $("uploadDrop"), input = $("fileInput");
      drop.addEventListener("click", () => input.click());
      drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
      input.addEventListener("change", (e) => { const f = e.target.files?.[0]; if (f) setFile(f); e.target.value = ""; });
      ["dragenter", "dragover"].forEach((evt) => drop.addEventListener(evt, (e) => { e.preventDefault(); drop.classList.add("dragover"); }));
      ["dragleave", "drop"].forEach((evt) => drop.addEventListener(evt, (e) => { e.preventDefault(); drop.classList.remove("dragover"); }));
      drop.addEventListener("drop", (e) => { const f = e.dataTransfer?.files?.[0]; if (f) setFile(f); });
      $("uploadModeChips").addEventListener("click", (e) => { const chip = e.target.closest(".up-chip"); if (chip) setMode(chip.dataset.mode); });
      $("uploadCancelBtn").addEventListener("click", close);
      $("uploadRunBtn").addEventListener("click", run);
    }

    return { bind };
  })();

  /* ============================================================
     BINDINGS
     ============================================================ */
  function bind() {
    $("searchForm").addEventListener("submit", (e) => { e.preventDefault(); runAnalysis(); });
    $("suggestions").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      $("queryInput").value = chip.dataset.query || "";
      $("queryInput").focus();
    });

    $("followupForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const t = $("followupInput").value.trim();
      if (!t) return;
      $("followupInput").value = "";
      const base = State.lastReport?.query || "";
      const combined = base ? `${base} · ${t}` : t;
      $("queryInput").value = combined;
      runAnalysis(combined);
    });
    $("followupSuggestions").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      const base = State.lastReport?.query || "";
      const combined = base ? `${base} · ${chip.dataset.followup || chip.textContent}` : chip.textContent;
      $("queryInput").value = combined;
      runAnalysis(combined);
    });

    $("logoBtn").addEventListener("click", () => { resetAnalysis(); switchTab("analysis"); });
    $("desktopLogoBtn").addEventListener("click", () => { resetAnalysis(); switchTab("analysis"); });

    $("drawerBtn").addEventListener("click", MobileDrawer.toggle);
    $("drawerCloseBtn").addEventListener("click", MobileDrawer.close);
    $("drawerOverlay").addEventListener("click", MobileDrawer.close);
    $("drawerNewBtn").addEventListener("click", () => { MobileDrawer.close(); resetAnalysis(); switchTab("analysis"); });
    $("drawerSearchBtn").addEventListener("click", () => { MobileDrawer.close(); CommandPalette.open(); });
    $("drawerHistoryBtn").addEventListener("click", () => { MobileDrawer.close(); toggleHistory(); });
    $("drawerPricingBtn").addEventListener("click", () => { MobileDrawer.close(); openPricing(); });
    $("searchTopBtn").addEventListener("click", () => CommandPalette.open());
    $("pricingTopBtn").addEventListener("click", openPricing);

    $("sidebarNewBtn").addEventListener("click", () => { resetAnalysis(); switchTab("analysis"); });
    $("sidebarSearchBtn").addEventListener("click", () => CommandPalette.open());
    $("sidebarPlanBtn").addEventListener("click", openPricing);
    document.querySelectorAll(".sidebar-link").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
    document.querySelectorAll(".bottom-tab").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

    $("historyCloseBtn").addEventListener("click", toggleHistory);
    $("historyOverlay").addEventListener("click", toggleHistory);

    $("pricingCloseBtn").addEventListener("click", closePricing);
    $("pricingModal").addEventListener("click", (e) => {
      if (e.target === $("pricingModal") || e.target.classList.contains("modal")) { closePricing(); return; }
      const btn = e.target.closest(".btn-plan");
      if (btn) handlePlanClick(btn.dataset.plan);
    });

    $("exportJsonBtn").addEventListener("click", () => { if (State.lastReport) exportJson(State.lastReport); });
    $("exportMdBtn").addEventListener("click", () => { if (State.lastReport) exportMd(State.lastReport); });
    $("exportPdfBtn").addEventListener("click", () => { if (State.lastReport) exportPdf(State.lastReport); });
    $("saveArtifactBtn").addEventListener("click", async () => {
      if (!State.lastReport) return;
      const r = State.lastReport;
      const art = {
        query: r.query, type: r.type, date: new Date().toISOString(),
        verdict: r.verdict?.label || "—",
        insight: r.headline || "—",
      };
      try {
        await window.API.artifactsAdd(art);
        toast("Artefact sauvegardé");
      } catch (error) {
        console.error("Impossible d'enregistrer l'artefact.", error);
        toast("Impossible d'enregistrer l'artefact", "error");
      }
    });
    $("compareBtn").addEventListener("click", openCompareModal);
    $("closeResultsBtn").addEventListener("click", () => { resetAnalysis(); });

    $("compareModalClose").addEventListener("click", closeCompareModal);
    $("compareModal").addEventListener("click", (e) => { if (e.target === $("compareModal")) closeCompareModal(); });
    $("compareForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const other = $("compareInput").value.trim();
      if (other.length < 2 || !State.compareBase) return;
      closeCompareModal();
      try {
        const res = await window.API.compare(State.compareBase.query, other);
        renderCompare(res.a, res.b);
      } catch (err) {
        handleUpgradeError(err, "Erreur comparaison");
      }
    });
    $("compareSuggestions").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      $("compareInput").value = chip.dataset.q || "";
      $("compareInput").focus();
    });

    $("detailsToggle").addEventListener("click", () => {
      const body = $("detailsBody"), toggle = $("detailsToggle");
      const open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    });

    $("sourcesSeeAll").addEventListener("click", () => {
      const panel = $("sourcesFullPanel");
      const opening = panel.hidden;
      panel.hidden = !opening;
      if (opening) panel.scrollIntoView({ behavior: "smooth", block: "start" });
      $("sourcesSeeAll").textContent = opening ? "Masquer les sources" : "Voir toutes les sources";
    });

    $("predMethodoToggle").addEventListener("click", () => {
      const body = $("predMethodoBody"), toggle = $("predMethodoToggle");
      const open = body.hidden;
      body.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    });

    $("projectForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("projectNameInput").value.trim();
      if (!name) return;
      try {
        await window.API.projectsAdd(name);
        $("projectNameInput").value = "";
        renderProjects();
        toast(`Projet « ${name} » créé`);
      } catch (error) {
        console.error("Impossible de créer le projet.", error);
        toast("Impossible de créer le projet", "error");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!$("cmdOverlay").hidden) { CommandPalette.close(); return; }
        if (!$("compareModal").hidden) { closeCompareModal(); return; }
        if (!$("pricingModal").hidden) { closePricing(); return; }
        MobileDrawer.close();
        if ($("historyPanel").classList.contains("open")) toggleHistory();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); CommandPalette.toggle(); }
    });

    let resizeTid;
    window.addEventListener("resize", () => { clearTimeout(resizeTid); resizeTid = setTimeout(() => State.lastReport && window.Charts.redrawAll(State.lastReport), 150); });
    window.addEventListener("orientationchange", () => setTimeout(() => State.lastReport && window.Charts.redrawAll(State.lastReport), 250));
  }

  /* ============================================================
     CHECKOUT → WHATSAPP
     Chaque bouton de plan ouvre ta conversation WhatsApp
     avec le plan et le prix pré-remplis
     ============================================================ */
  function handlePlanClick(plan) {
    if (!plan) return;

    if (plan === State.session?.plan) {
      closePricing();
      toast("Tu es déjà sur ce plan.");
      return;
    }

    const labels = { free: "Gratuit", pro: "Pro", business: "Business" };
    const prices = { free: "0€", pro: "19€/mois", business: "99€/mois" };
    const label = labels[plan] || plan;
    const price = prices[plan] || "";

    const message =
      `Bonjour, je viens de Cluster et je souhaite passer au plan ${label}` +
      (price ? ` (${price})` : "") +
      `. Pouvez-vous me donner les détails pour l'activer ?`;

    openWhatsApp(message);
    closePricing();
    toast(`Ouverture de WhatsApp pour le plan ${label}…`);
  }

  /* ============================================================
     INIT
     ============================================================ */
  async function init() {
    if (!window.Charts || !window.API) {
      console.error("Cluster: dépendances manquantes");
      return;
    }
    CommandPalette.bind();
    UploadPipeline.bind();
    bind();
    renderHistory();
    await loadSession();
    switchTab("analysis");
  }

  window.Cluster = { U, State };
  window.addEventListener("DOMContentLoaded", init);
})();