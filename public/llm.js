/* ============================================================
   Cluster — LLM (mock déterministe) v5
   ------------------------------------------------------------
   - Lit CLUSTER_BASE pour les sujets connus
   - Fallback hash pour les sujets inconnus
   - NE LAISSE JAMAIS UN BLOC VIDE :
     KPI, signaux, méthodo, phrases, recos, sources → toujours remplis
   ============================================================ */
(function () {
  "use strict";

  const U = {
    hash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    },
    mulberry32(seed) {
      let a = seed >>> 0;
      return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    round(n, d = 1) { const f = 10 ** d; return Math.round(n * f) / f; },
    pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; },
  };

  /* ============================================================
     CLASSIFIER
     ============================================================ */
  const Classifier = (() => {
    const PATTERNS = [
      { type: "market", re: /\b(march[ée]|secteur|industrie|industry|market)\b/i },
      { type: "trend", re: /\b(tendance|trend|pr[ée]vision|forecast|20\d{2})\b/i },
      { type: "company", re: /\b(entreprise|soci[ée]t[ée]|company|start-?up|groupe)\b/i },
      { type: "product", re: /\b(produit|product|mod[èe]le|gamme)\b/i },
      { type: "event", re: /\b(ballon d'or|mar[ée]e noire|match|[ée]v[ée]nement|lancement|c[ée]r[ée]monie)\b/i },
    ];
    const PRICE_BUCKETS = {
      tech: { min: 300, max: 1400, label: "tech" },
      auto: { min: 18000, max: 65000, label: "auto" },
      fashion: { min: 40, max: 250, label: "mode" },
      food: { min: 2, max: 15, label: "alimentaire" },
      saas: { min: 20, max: 300, label: "SaaS" },
      finance: { min: 1000, max: 50000, label: "finance" },
      default: { min: 15, max: 120, label: "général" },
    };
    const CATEGORY_HINTS = [
      { re: /\b(iphone|smartphone|ordinateur|laptop|macbook|samsung|galaxy|tech|casque|écouteur|console|ps5|xbox|nvidia|amd|intel|gta|jeu)\b/i, bucket: "tech" },
      { re: /\b(tesla|renault|peugeot|toyota|voiture|auto|bmw|mercedes|ford|rivian|byd)\b/i, bucket: "auto" },
      { re: /\b(nike|adidas|sneaker|chaussure|mode|vêtement|zara|h&m|puma|luxe|louis vuitton|herm[eè]s|chanel)\b/i, bucket: "fashion" },
      { re: /\b(café|pain|vin|bière|eau|nourriture|food|restaurant|boisson|chocolat|starbucks)\b/i, bucket: "food" },
      { re: /\b(saas|logiciel|software|app|application|abonnement|crm|api|slack|notion|figma)\b/i, bucket: "saas" },
      { re: /\b(bitcoin|crypto|ethereum|action|bourse|finance|etf|obligation|forex|trading|nvidia stock)\b/i, bucket: "finance" },
    ];
    const SECTORS = [
      { id: "tech", re: /\b(tech|iphone|smartphone|ordinateur|laptop|macbook|samsung|galaxy|saas|logiciel|software|cloud|ai|ia|nvidia|amd|intel|apple|google|microsoft|meta|gta|jeu vid[ée]o|gaming)\b/i },
      { id: "auto", re: /\b(tesla|renault|peugeot|toyota|voiture|auto|bmw|mercedes|ford|rivian|byd|mobilit[eé]|[eé]lectrique)\b/i },
      { id: "fashion", re: /\b(nike|adidas|sneaker|chaussure|mode|vêtement|zara|h&m|puma|luxe|louis vuitton|herm[eè]s|chanel|cosm[eé]tique)\b/i },
      { id: "food", re: /\b(café|pain|vin|bi[eè]re|nourriture|food|restaurant|boisson|chocolat|agro|starbucks|mcdo)\b/i },
      { id: "finance", re: /\b(bitcoin|crypto|ethereum|action|bourse|finance|etf|obligation|forex|trading|banque|assurance|fintech)\b/i },
      { id: "energy", re: /\b([eé]nergie|p[eé]trole|gaz|[eé]lectricit[eé]|solaire|[eé]olien|nucl[eé]aire|total|shell|edf|engie)\b/i },
      { id: "sante", re: /\b(sant[eé]|pharma|m[eé]dicament|biotech|h[oô]pital|clinique|vaccin|pfizer|moderna)\b/i },
      { id: "retail", re: /\b(retail|commerce|e-?commerce|amazon|walmart|carrefour|leclerc|distribution|grande conso)\b/i },
      { id: "sport", re: /\b(football|ballon d'or|match|équipe|joueur|sport|championnat|ligue)\b/i },
      { id: "environment", re: /\b(mar[ée]e noire|pollution|environnement|[ée]cologie|climat|d[ée]versement|p[ée]trolier)\b/i },
    ];
    const LABELS = { product: "produit", company: "entreprise", market: "marché", trend: "tendance", event: "événement", unknown: "sujet" };

    function detect(query) {
      const s = query.trim();
      if (s.length < 2) return { type: "unknown", confidence: 0, bucket: PRICE_BUCKETS.default, sectors: ["general"] };
      let type = "product";
      for (const p of PATTERNS) { if (p.re.test(s)) { type = p.type; break; } }
      let bucket = PRICE_BUCKETS.default;
      for (const c of CATEGORY_HINTS) { if (c.re.test(s)) { bucket = PRICE_BUCKETS[c.bucket]; break; } }
      const sectors = SECTORS.filter((sec) => sec.re.test(s)).map((sec) => sec.id);
      if (!sectors.length) sectors.push("general");
      return { type, confidence: 0.85, bucket, sectors };
    }
    return {
      detect,
      label: (t) => LABELS[t] || "sujet",
      upper: (t) => (LABELS[t] || "SUJET").toUpperCase(),
    };
  })();

  /* ============================================================
     SOURCE CATALOG
     ============================================================ */
  const SourceCatalog = (() => {
    const CATS = {
      institutionnel: { label: "Institutions & publiques", priority: 1 },
      marche: { label: "Marchés & finance", priority: 1 },
      etude: { label: "Instituts d'études", priority: 2 },
      tech: { label: "Tech & cloud", priority: 2 },
      opendata: { label: "Open data", priority: 2 },
      sectoriel: { label: "Sectoriel", priority: 2 },
      presse: { label: "Presse spécialisée", priority: 3 },
      academique: { label: "Académique", priority: 3 },
      regulateur: { label: "Régulateurs", priority: 1 },
    };
    const SOURCES = [
      { name: "INSEE", cat: "institutionnel", url: "https://www.insee.fr", grade: "A", fresh: "mensuel", sectors: ["general", "retail", "food", "fashion"], contribution: "taille et croissance du marché français" },
      { name: "Eurostat", cat: "institutionnel", url: "https://ec.europa.eu/eurostat", grade: "A", fresh: "mensuel", sectors: ["general", "retail", "food", "energy"], contribution: "comparaison européenne" },
      { name: "IDC", cat: "etude", url: "https://www.idc.com", grade: "A", fresh: "trimestriel", sectors: ["tech"], contribution: "parts de marché tech" },
      { name: "Gartner", cat: "etude", url: "https://www.gartner.com", grade: "A", fresh: "trimestriel", sectors: ["tech", "general"], contribution: "prévisions tech" },
      { name: "Counterpoint Research", cat: "etude", url: "https://www.counterpointresearch.com", grade: "A", fresh: "trimestriel", sectors: ["tech"], contribution: "parts de marché smartphone" },
      { name: "Canalys", cat: "etude", url: "https://www.canalys.com", grade: "A", fresh: "trimestriel", sectors: ["tech"], contribution: "volumes d'appareils" },
      { name: "ACEA", cat: "sectoriel", url: "https://www.acea.auto", grade: "A", fresh: "mensuel", sectors: ["auto"], contribution: "ventes auto Europe" },
      { name: "JATO Dynamics", cat: "etude", url: "https://www.jato.com", grade: "A", fresh: "mensuel", sectors: ["auto"], contribution: "immatriculations auto" },
      { name: "IEA", cat: "sectoriel", url: "https://www.iea.org", grade: "A", fresh: "mensuel", sectors: ["energy", "auto"], contribution: "données énergie" },
      { name: "IRENA", cat: "sectoriel", url: "https://www.irena.org", grade: "A", fresh: "annuel", sectors: ["energy"], contribution: "énergies renouvelables" },
      { name: "Bloomberg Markets", cat: "marche", url: "https://www.bloomberg.com/markets", grade: "A", fresh: "temps réel", sectors: ["finance", "energy", "tech"], contribution: "données de marché" },
      { name: "Reuters Markets", cat: "marche", url: "https://www.reuters.com/markets", grade: "A", fresh: "temps réel", sectors: ["finance", "energy"], contribution: "actualité de marché" },
      { name: "Banque de France", cat: "institutionnel", url: "https://www.banque-france.fr", grade: "A", fresh: "mensuel", sectors: ["finance", "general"], contribution: "taux et crédit" },
      { name: "Nielsen", cat: "etude", url: "https://www.nielsen.com", grade: "A", fresh: "mensuel", sectors: ["retail", "food", "fashion"], contribution: "panel consommateurs" },
      { name: "Kantar", cat: "etude", url: "https://www.kantar.com", grade: "A", fresh: "mensuel", sectors: ["retail", "fashion", "tech"], contribution: "études de marque" },
      { name: "NPD Group", cat: "sectoriel", url: "https://www.npd.com", grade: "B", fresh: "mensuel", sectors: ["retail", "fashion", "food"], contribution: "ventes grand public" },
      { name: "Statista", cat: "etude", url: "https://www.statista.com", grade: "A", fresh: "mensuel", sectors: ["general", "retail", "food", "tech"], contribution: "statistiques sectorielles" },
      { name: "WHO", cat: "sectoriel", url: "https://www.who.int", grade: "A", fresh: "mensuel", sectors: ["sante"], contribution: "santé publique" },
      { name: "IQVIA", cat: "sectoriel", url: "https://www.iqvia.com", grade: "A", fresh: "trimestriel", sectors: ["sante"], contribution: "marché pharmaceutique" },
      { name: "Nature", cat: "academique", url: "https://www.nature.com", grade: "A", fresh: "hebdomadaire", sectors: ["sante", "tech", "energy"], contribution: "recherche scientifique" },
      { name: "L'Équipe", cat: "presse", url: "https://www.lequipe.fr", grade: "B", fresh: "quotidien", sectors: ["sport"], contribution: "actualité football" },
      { name: "France Football", cat: "presse", url: "https://www.francefootball.fr", grade: "B", fresh: "hebdomadaire", sectors: ["sport"], contribution: "organisateur du Ballon d'or" },
      { name: "Le Télégramme", cat: "presse", url: "https://www.letelegramme.fr", grade: "B", fresh: "quotidien", sectors: ["environment"], contribution: "actualité Bretagne" },
      { name: "Ouest-France", cat: "presse", url: "https://www.ouest-france.fr", grade: "B", fresh: "quotidien", sectors: ["environment"], contribution: "actualité régionale" },
      { name: "The Verge", cat: "presse", url: "https://www.theverge.com", grade: "B", fresh: "quotidien", sectors: ["tech"], contribution: "actualité produits" },
      { name: "CoinMarketCap", cat: "marche", url: "https://coinmarketcap.com", grade: "B", fresh: "temps réel", sectors: ["finance"], contribution: "données crypto" },
      { name: "European Central Bank", cat: "marche", url: "https://www.ecb.europa.eu", grade: "A", fresh: "mensuel", sectors: ["finance"], contribution: "politique monétaire" },
    ];
    function forSectors(sectors, limit = 60) {
      const set = new Set(sectors || ["general"]);
      const scored = SOURCES.map((s) => {
        const overlap = s.sectors.filter((x) => set.has(x)).length;
        const priority = CATS[s.cat]?.priority ?? 5;
        return { ...s, score: overlap * 10 - priority };
      }).filter((s) => s.score > 0);
      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, limit);
    }
    return { CATS, SOURCES, forSectors };
  })();

  /* ============================================================
     RECHERCHE DANS LA BASE
     ============================================================ */
  function findInBase(query) {
    const q = query.trim().toLowerCase();
    const base = window.CLUSTER_BASE || {};
    for (const key of Object.keys(base)) {
      const k = key.toLowerCase();
      if (k === q) return { key, data: base[key] };
      if (q.includes(k) || k.includes(q)) return { key, data: base[key] };
    }
    return null;
  }

  /* ============================================================
     GÉNÉRATION DE FALLBACK POUR LES BLOCS MANQUANTS
     ============================================================ */
  function makeFallbackKpis(b, rng) {
    if (Array.isArray(b.kpis) && b.kpis.length) return b.kpis;
    const growth = b.growth ?? U.round(-4 + rng() * 28, 1);
    const marketSizeMd = b.marketSizeMd ?? U.round(2 + rng() * 180, 1);
    const share = b.share ?? U.round(3 + rng() * 27, 1);
    const sigmaAnnual = b.sigmaAnnual ?? U.round(4 + rng() * 18, 1);
    const hhi = b.hhi ?? Math.round(900 + rng() * 2200);
    return [
      { label: "Taille du marché", value: `${marketSizeMd} Md€`, delta: `${growth > 0 ? "+" : ""}${growth}% / an`, dir: growth > 0 ? "up" : "down" },
      { label: "Part de marché", value: `${share}%`, delta: share > 15 ? "acteur majeur" : "acteur secondaire", dir: share > 15 ? "up" : "down" },
      { label: "Concentration", value: hhi > 2000 ? "élevée" : hhi > 1500 ? "modérée" : "faible", delta: `HHI ${hhi}`, dir: hhi > 2000 ? "down" : "up" },
      { label: "Risque", value: `${sigmaAnnual}%`, delta: sigmaAnnual > 15 ? "volatil" : "stable", dir: sigmaAnnual > 15 ? "down" : "up" },
    ];
  }

  function makeFallbackSignals(b) {
    if (Array.isArray(b.signals) && b.signals.length) return b.signals;
    const growth = b.growth ?? 5;
    const hhi = b.hhi ?? 1500;
    const sigmaAnnual = b.sigmaAnnual ?? 10;
    return [
      { level: growth > 8 ? "good" : growth > 0 ? "warn" : "bad", title: "Croissance", text: `Le marché ${growth > 0 ? "progresse" : "recule"} de ${Math.abs(growth)}% sur l'année.` },
      { level: hhi > 2000 ? "warn" : "good", title: "Concentration", text: hhi > 2000 ? "Marché concentré : peu de place pour de nouveaux entrants." : "Marché ouvert : la concurrence peut bouger." },
      { level: sigmaAnnual > 15 ? "warn" : "good", title: "Volatilité", text: sigmaAnnual > 15 ? "Le marché est volatil, les prévisions sont moins fiables." : "Le marché est stable, les prévisions sont plus solides." },
    ];
  }

  function makeFallbackMethodology(b, nSources) {
    if (b.methodology) return b.methodology;
    return `<p>Cluster croise ${nSources} sources publiques, les pondère par fiabilité (grades A/B/C), puis ajuste le modèle à ce sujet. Les chiffres affichés sont issus d'un modèle simplifié qui prolonge la tendance et ajoute une marge d'incertitude.</p>`;
  }

  function makeFallbackTrend(b, rng, growth) {
    if (Array.isArray(b.trend) && b.trend.length >= 2) return b.trend;
    const trend = [];
    let baseVal = 100;
    const drift = (growth / 100) / 12;
    for (let i = 0; i < 12; i++) {
      baseVal = baseVal * (1 + drift) + (rng() - 0.5) * 6;
      trend.push(U.round(baseVal, 1));
    }
    return trend;
  }

  function makeFallbackPredictions(b, trend, sigmaAnnual, rng) {
    if (b.predictions && Array.isArray(b.predictions.point) && b.predictions.point.length) return b.predictions;
    const startVal = trend[trend.length - 1];
    const growth = b.growth ?? 5;
    const drift = (growth / 100) / 12;
    const point = [], upper = [], lower = [];
    let cur = startVal;
    for (let i = 1; i <= 6; i++) {
      cur = cur * (1 + drift * 0.8) + (rng() - 0.5) * 2;
      const vol = sigmaAnnual / 100 * Math.sqrt(i / 12) * startVal;
      point.push(U.round(cur, 1));
      upper.push(U.round(cur + 1.28 * vol, 1));
      lower.push(U.round(cur - 1.28 * vol, 1));
    }
    return { point, upper, lower };
  }

  /* ============================================================
     CONSTRUCTION DU RAPPORT À PARTIR DE LA BASE
     ============================================================ */
  function buildFromBase(query, found) {
    const b = found.data || {};
    const det = Classifier.detect(query);
    const sector = b.sector || det.sectors[0] || "general";
    const now = new Date().toISOString();
    const seed = U.hash(query + "::full");
    const rng = U.mulberry32(seed);

    // --- Chiffres de base (avec fallback) ---
    const growth = b.growth ?? U.round(-4 + rng() * 28, 1);
    const marketSizeMd = b.marketSizeMd ?? U.round(2 + rng() * 180, 1);
    const share = b.share ?? U.round(3 + rng() * 27, 1);
    const sigmaAnnual = b.sigmaAnnual ?? U.round(4 + rng() * 18, 1);
    const hhi = b.hhi ?? Math.round(900 + rng() * 2200);
    const confidence = b.confidence ?? Math.round(58 + rng() * 34);

    // --- Trend & Predictions (avec fallback) ---
    const trend = makeFallbackTrend(b, rng, growth);
    const predictions = makeFallbackPredictions(b, trend, sigmaAnnual, rng);

    // --- PredictionDetail (si on a trend + predictions) ---
    let predictionDetail = null;
    if (trend.length && predictions.point.length) {
      const startVal = trend[trend.length - 1];
      const months = [];
      for (let i = 0; i < predictions.point.length; i++) {
        const v = predictions.point[i];
        const deltaPct = U.round(((v - startVal) / startVal) * 100, 1);
        months.push({
          h: `M+${i + 1}`,
          value: v,
          ciLow: predictions.lower[i] ?? v,
          ciHigh: predictions.upper[i] ?? v,
          deltaPct,
          dir: deltaPct >= 0 ? "up" : "down",
        });
      }
      const last = predictions.point[predictions.point.length - 1];
      predictionDetail = {
        startVal,
        last,
        deltaPct: U.round(((last - startVal) / startVal) * 100, 1),
        months,
        drivers: b.drivers || [],
        risks: b.risks || [],
        backtest: b.backtest || [],
        methodo: b.methodology || "",
      };
    }

    // --- Sources ---
    const sourcesFeatured = Array.isArray(b.sourcesFeatured) ? b.sourcesFeatured : [];
    const allSources = SourceCatalog.forSectors([sector], 60).map((s) => ({
      name: s.name, cat: s.cat, url: s.url, grade: s.grade, fresh: s.fresh, contribution: s.contribution,
    }));
    const nSources = b.sourcesCount || Math.max(sourcesFeatured.length * 5, 20);

    // --- Details (avec fallback) ---
    const kpis = makeFallbackKpis({ ...b, growth, marketSizeMd, share, sigmaAnnual, hhi }, rng);
    const signals = makeFallbackSignals({ ...b, growth, hhi, sigmaAnnual });
    const methodology = makeFallbackMethodology(b, nSources);

    const details = {
      score: confidence,
      hhi,
      sigmaAnnual,
      confidence,
      kpis,
      signals,
      methodology,
    };

    // --- What's happening / next / to do (avec fallback) ---
    const whatsHappening = (b.whatsHappening && b.whatsHappening.sentence)
      ? { title: "Ce qui se passe", ...b.whatsHappening }
      : {
          title: "Ce qui se passe",
          sentence: `Le marché de ${query} évolue dans un contexte ${sector}.`,
          detail: `Le marché pèse environ ${marketSizeMd} Md€, avec une croissance de ${growth}% sur l'année.`,
        };

    const whatsNext = (b.whatsNext && b.whatsNext.sentence)
      ? { title: "Ce qui va se passer", ...b.whatsNext }
      : {
          title: "Ce qui va se passer",
          sentence: predictionDetail
            ? `Dans 6 mois, le marché devrait ${predictionDetail.deltaPct >= 0 ? "progresser" : "reculer"} autour de ${predictionDetail.deltaPct}%.`
            : "Dans 6 mois, la tendance devrait se maintenir.",
          detail: predictionDetail
            ? `La projection centrale table sur une valeur de ${predictions.point[predictions.point.length - 1]} (base 100 aujourd'hui).`
            : "La projection reste stable sur l'horizon.",
        };

    const whatToDo = (Array.isArray(b.whatToDo) && b.whatToDo.length)
      ? b.whatToDo
      : [
          { role: "buyer", label: "Si tu achètes", sentence: "Pas d'urgence : le marché est stable sur 6 mois." },
          { role: "seller", label: "Si tu vends", sentence: "Le marché reste correct : protège tes marges." },
        ];

    const chartInsight = b.chartInsight || (predictionDetail
      ? predictionDetail.deltaPct >= 2
        ? "La courbe se prolonge vers le haut : la tendance de fond reste favorable sur 6 mois."
        : predictionDetail.deltaPct <= -2
          ? "La courbe se retourne vers le bas : la dynamique s'essouffle sur 6 mois."
          : "La courbe reste globalement stable : pas de rupture attendue sur 6 mois."
      : "La tendance reste globalement stable.");

    const headline = b.headline || `${query} — voici ce que j'ai trouvé.`;
    const verdict = b.verdict || { label: "À surveiller", tag: "prudence", tone: "warn" };

    // --- Insights (compat) ---
    const insights = {
      dataText: (whatsHappening.sentence || "") + " " + (whatsHappening.detail || ""),
      implicationText: (whatsNext.sentence || "") + " " + (whatsNext.detail || ""),
      actionText: whatToDo.map((w) => `${w.label} : ${w.sentence}`).join(" "),
    };

    // --- Recos (fallback si absent) ---
    const recos = (Array.isArray(b.recos) && b.recos.length)
      ? b.recos
      : [
          { title: "Surveille la dynamique", desc: whatsHappening.sentence, impact: "Information" },
          { title: "Anticipe la tendance", desc: whatsNext.sentence, impact: "Prévision" },
          { title: "Passe à l'action", desc: whatToDo[0]?.sentence || "—", impact: "Recommandation" },
        ];

    // --- Rapport final ---
    return {
      query,
      date: now,
      type: b.type || det.type,
      bucket: b.bucket || det.bucket?.label || "général",
      sector,

      headline,
      verdict,
      whatsHappening,
      whatsNext,
      whatToDo,
      chartInsight,
      confidence,

      trend,
      predictions,
      predictionDetail,
      segments: b.segments || { labels: ["Leaders", "Challengers", "Spécialistes", "Long tail"], values: [45, 25, 18, 12] },
      growth,
      marketSizeMd,
      share,

      sources: allSources,
      sourcesNarrative: {
        count: nSources,
        featured: sourcesFeatured,
      },

      details,
      insights,
      recos,
      media: b.media || { images: [], videos: [] },
    };
  }

  /* ============================================================
     FALLBACK (sujet inconnu)
     ============================================================ */
  function generateFallback(query, mode) {
    const q = String(query || "").trim();
    const seed = U.hash(q + "::" + (mode || "full"));
    const rng = U.mulberry32(seed);
    const det = Classifier.detect(q);
    const sector = det.sectors[0] || "general";

    const fb = (window.CLUSTER_FALLBACK?.sectors || {})[sector] || {};
    const growth = fb.growth ?? U.round(-4 + rng() * 28, 1);
    const marketSizeMd = U.round(2 + rng() * 180, 1);
    const share = U.round(3 + rng() * 27, 1);
    const confidence = Math.round(58 + rng() * 34);
    const sigmaAnnual = U.round(4 + rng() * 18, 1);
    const hhi = Math.round(900 + rng() * 2200);

    const verdicts = [
      { label: "Opportunité", tag: "favorable", tone: "good" },
      { label: "À surveiller", tag: "prudence", tone: "warn" },
      { label: "Risque élevé", tag: "danger", tone: "bad" },
      { label: "Signal faible", tag: "émergent", tone: "info" },
    ];
    const verdict = verdicts[Math.floor(rng() * verdicts.length)];
    const score = Math.round(30 + rng() * 65);

    const trend = makeFallbackTrend({}, rng, growth);
    const predictions = makeFallbackPredictions({}, trend, sigmaAnnual, rng);

    const predictionDetail = (() => {
      const startVal = trend[trend.length - 1];
      const months = [];
      for (let i = 0; i < predictions.point.length; i++) {
        const v = predictions.point[i];
        const deltaPct = U.round(((v - startVal) / startVal) * 100, 1);
        months.push({
          h: `M+${i + 1}`,
          value: v,
          ciLow: predictions.lower[i],
          ciHigh: predictions.upper[i],
          deltaPct,
          dir: deltaPct >= 0 ? "up" : "down",
        });
      }
      const last = predictions.point[predictions.point.length - 1];
      return {
        startVal,
        last,
        deltaPct: U.round(((last - startVal) / startVal) * 100, 1),
        months,
        drivers: [],
        risks: [],
        backtest: [],
        methodo: "",
      };
    })();

    const deltaPctFinal = predictionDetail.deltaPct;
    const sectorLabel = SourceCatalog.CATS[sector]?.label || "ce secteur";

    const headline = fb.headline || `${q} : voici ce que j'ai trouvé.`;
    const verdictSafe = fb.headline ? verdict : verdict;

    const whatsHappening = {
      title: "Ce qui se passe",
      sentence: fb.headline
        ? `${fb.headline}`
        : `Le marché de ${q} ${growth > 0 ? "croît" : "recule"} de ${Math.abs(growth)}% sur l'année.`,
      detail: `Le marché pèse environ ${marketSizeMd} Md€. La concentration reste ${hhi > 2000 ? "élevée" : hhi > 1500 ? "modérée" : "faible"}.`,
    };

    const whatsNext = {
      title: "Ce qui va se passer",
      sentence: deltaPctFinal >= 0
        ? `Dans 6 mois, le marché devrait poursuivre sa progression, autour de +${deltaPctFinal}%.`
        : `Dans 6 mois, le marché devrait se replier, autour de ${deltaPctFinal}%.`,
      detail: `La projection centrale table sur une valeur de ${predictions.point[predictions.point.length - 1]} (base 100 aujourd'hui), avec une zone d'incertitude de ${predictions.lower[predictions.lower.length - 1]} à ${predictions.upper[predictions.upper.length - 1]}.`,
    };

    const whatToDo = [
      { role: "buyer", label: "Si tu achètes", sentence: deltaPctFinal < -2 ? `Attends 2 à 3 mois : les prix devraient baisser d'environ ${Math.abs(deltaPctFinal)}%.` : deltaPctFinal > 2 ? `Si tu hésites, ne tarde pas : les prix devraient monter d'environ ${deltaPctFinal}%.` : `Pas d'urgence particulière : le marché est stable sur 6 mois.` },
      { role: "seller", label: "Si tu vends", sentence: growth > 8 ? `Le marché porte : c'est le moment de pousser tes volumes.` : growth > 0 ? `Le marché reste correct : protège tes marges.` : `Le marché se contracte : concentre-toi sur la valeur.` },
    ];

    const chartInsight = deltaPctFinal >= 2
      ? `La courbe se prolonge vers le haut : la tendance de fond reste favorable sur 6 mois.`
      : deltaPctFinal <= -2
        ? `La courbe se retourne vers le bas : la dynamique s'essouffle sur 6 mois.`
        : `La courbe reste globalement stable : pas de rupture attendue sur 6 mois.`;

    const kpis = makeFallbackKpis({ growth, marketSizeMd, share, sigmaAnnual, hhi }, rng);
    const signals = makeFallbackSignals({ growth, hhi, sigmaAnnual });

    const allSources = SourceCatalog.forSectors(det.sectors, 60).map((s) => ({
      name: s.name, cat: s.cat, url: s.url, grade: s.grade, fresh: s.fresh, contribution: s.contribution,
    }));
    const totalCount = 40 + Math.floor(rng() * 12);
    const featured = allSources.slice(0, 5).map((s) => ({
      name: s.name, url: s.url, contribution: s.contribution,
    }));

    const methodology = `<p>Je n'ai pas de données précises sur « ${q} », mais voici ce que je peux dire sur le secteur ${sectorLabel}. Cluster croise ${SourceCatalog.SOURCES.length} sources publiques, les pondère par fiabilité (grades A/B/C), puis ajuste le modèle.</p>`;

    const recos = [
      { title: "Surveille la dynamique", desc: whatsHappening.sentence, impact: "Information" },
      { title: "Anticipe la tendance", desc: whatsNext.sentence, impact: "Prévision" },
      { title: "Passe à l'action", desc: whatToDo[0]?.sentence || "—", impact: "Recommandation" },
    ];

    return {
      query: q,
      date: new Date().toISOString(),
      type: det.type,
      bucket: det.bucket?.label || "général",
      sector,
      headline,
      verdict,
      whatsHappening,
      whatsNext,
      whatToDo,
      chartInsight,
      confidence,
      trend,
      predictions,
      predictionDetail,
      segments: { labels: ["Leaders", "Challengers", "Spécialistes", "Long tail"], values: [45, 25, 18, 12] },
      growth,
      marketSizeMd,
      share,
      sources: allSources,
      sourcesNarrative: { count: totalCount, featured },
      details: { score, hhi, sigmaAnnual, confidence, kpis, signals, methodology },
      insights: {
        dataText: whatsHappening.sentence + " " + whatsHappening.detail,
        implicationText: whatsNext.sentence + " " + whatsNext.detail,
        actionText: whatToDo.map((r) => `${r.label} : ${r.sentence}`).join(" "),
      },
      recos,
      media: { images: [], videos: [] },
    };
  }

  /* ============================================================
     ENTRÉE PUBLIQUE
     ============================================================ */
  function generateSync(query, mode) {
    const q = String(query || "").trim();
    if (q.length < 2) throw new Error("query too short");

    const found = findInBase(q);
    const report = found ? buildFromBase(q, found) : generateFallback(q, mode);
    // origin : "base" = sujet documenté ; "estimation" = chiffres illustratifs générés
    report.meta = Object.assign({}, report.meta, { origin: found ? "base" : "estimation" });
    return report;
  }

  /* ============================================================
     EXPORT
     ============================================================ */
  window.LLM = {
    generateSync,
    Classifier,
    SourceCatalog,
  };
})();