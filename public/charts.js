/* ============================================================
   Cluster — Charts (canvas natif)
   ------------------------------------------------------------
   v2 "compréhension" :
   - drawMainChart : le graphique unique (tendance + projection)
     sans bandes 50/80/95, juste une zone d'incertitude légère
   - drawFanChart : conservé pour l'onglet Prédictions (mode expert)
   - radar supprimé
   ============================================================ */
(function () {
  "use strict";

  const C = {
    grid: "rgba(255,255,255,0.07)",
    text: "rgba(255,255,255,0.58)",
    line: "#5b9aff",
    lineBright: "#9dc7ff",
    band: "rgba(91,154,255,0.12)",
    bandSoft: "rgba(91,154,255,0.06)",
    bandOuter: "rgba(91,154,255,0.08)",
    bandMid: "rgba(91,154,255,0.14)",
    bandInner: "rgba(91,154,255,0.22)",
  };

  function setup(id) {
    const canvas = document.getElementById(id);
    if (!canvas) return null;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width || canvas.clientWidth || 300, 200);
    const cssH = canvas.clientHeight || 220;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    return { ctx, w: cssW, h: cssH };
  }

  function gridLines(ctx, w, h, pad) {
    ctx.strokeStyle = C.grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + ((h - pad.t - pad.b) / 4) * i;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();
    }
  }

  /* ============================================================
     GRAPHIQUE PRINCIPAL (tendance + projection)
     ============================================================ */
  function drawMainChart(report) {
    if (!report || !Array.isArray(report.trend)) return;
    const c = setup("mainChart"); if (!c) return;
    const { ctx, w, h } = c;
    const pad = { l: 44, r: 20, t: 34, b: 30 };
    const hist = report.trend;
    const pred = report.predictions || { point: [], upper: [], lower: [] };
    const all = [...hist, ...pred.upper, ...pred.lower];
    const min = Math.min(...all) * 0.96;
    const max = Math.max(...all) * 1.04;
    const span = max - min || 1;
    const total = hist.length + pred.point.length;
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const xStep = plotW / (total - 1 || 1);
    const yScale = (v) => h - pad.b - ((v - min) / span) * plotH;

    gridLines(ctx, w, h, pad);

    // Labels Y (discrets)
    ctx.fillStyle = C.text;
    ctx.font = "500 9.5px Inter, sans-serif";
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (plotH / 4) * i;
      const val = max - (span * i) / 4;
      ctx.fillText(val.toFixed(0), pad.l - 8, y + 3);
    }
    ctx.textAlign = "left";

    // Séparateur "aujourd'hui"
    const sepX = pad.l + (hist.length - 1) * xStep;
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(sepX, pad.t);
    ctx.lineTo(sepX, h - pad.b);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // Zone d'incertitude (une seule bande, légère)
    ctx.beginPath();
    pred.upper.forEach((v, i) => {
      const x = pad.l + (hist.length + i) * xStep;
      const y = yScale(v);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    for (let i = pred.lower.length - 1; i >= 0; i--) {
      const x = pad.l + (hist.length + i) * xStep;
      ctx.lineTo(x, yScale(pred.lower[i]));
    }
    ctx.closePath();
    ctx.fillStyle = C.band;
    ctx.fill();

    // Historique
    ctx.beginPath();
    hist.forEach((v, i) => {
      const x = pad.l + i * xStep;
      const y = yScale(v);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = C.line;
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Projection centrale (pointillés)
    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.moveTo(sepX, yScale(hist[hist.length - 1]));
    pred.point.forEach((v, i) => {
      const x = pad.l + (hist.length + i) * xStep;
      ctx.lineTo(x, yScale(v));
    });
    ctx.strokeStyle = C.lineBright;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Points projetés
    pred.point.forEach((v, i) => {
      const x = pad.l + (hist.length + i) * xStep;
      const y = yScale(v);
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = C.lineBright; ctx.fill();
      ctx.strokeStyle = "#0b0d12"; ctx.lineWidth = 1.5; ctx.stroke();
    });

    // Dernière valeur (discrète)
    if (pred.point.length) {
      const lastVal = pred.point[pred.point.length - 1];
      const lastX = pad.l + (hist.length + pred.point.length - 1) * xStep;
      const lastY = yScale(lastVal);
      ctx.fillStyle = "#fff";
      ctx.font = "700 10px Inter, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(lastVal.toFixed(1), Math.min(w - 4, lastX), lastY - 8);
    }

    // Labels bas
    ctx.fillStyle = C.text;
    ctx.font = "500 9px Inter, sans-serif";
    ctx.fillText("Aujourd'hui", pad.l, h - 10);
    ctx.textAlign = "right";
    ctx.fillText("Dans 6 mois", w - pad.r, h - 10);
    ctx.textAlign = "left";
  }

  /* ============================================================
     FAN CHART (onglet Prédictions — mode expert)
     ============================================================ */
  function drawFanChart(report) {
    if (!report || !Array.isArray(report.trend)) return;
    const c = setup("predFanChart"); if (!c) return;
    const { ctx, w, h } = c;
    const pad = { l: 44, r: 20, t: 34, b: 30 };
    const hist = report.trend;
    const pred = report.predictions || { point: [], upper: [], lower: [] };
    const startVal = hist[hist.length - 1];
    const scale = (arr, factor) => arr.map((v) => startVal + (v - startVal) * factor);
    const upper95 = pred.upper;
    const lower95 = pred.lower;
    const upper80 = scale(pred.upper, 0.83);
    const lower80 = scale(pred.lower, 0.83);
    const upper50 = scale(pred.upper, 0.55);
    const lower50 = scale(pred.lower, 0.55);
    const all = [...hist, ...upper95, ...lower95];
    const min = Math.min(...all) * 0.96;
    const max = Math.max(...all) * 1.04;
    const span = max - min || 1;
    const total = hist.length + pred.point.length;
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const xStep = plotW / (total - 1 || 1);
    const yScale = (v) => h - pad.b - ((v - min) / span) * plotH;

    gridLines(ctx, w, h, pad);
    ctx.fillStyle = C.text;
    ctx.font = "500 9.5px Inter, sans-serif";
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (plotH / 4) * i;
      const val = max - (span * i) / 4;
      ctx.fillText(val.toFixed(1), pad.l - 8, y + 3);
    }
    ctx.textAlign = "left";

    const sepX = pad.l + (hist.length - 1) * xStep;
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.moveTo(sepX, pad.t);
    ctx.lineTo(sepX, h - pad.b);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    function drawBand(upper, lower, fill) {
      ctx.beginPath();
      upper.forEach((v, i) => {
        const x = pad.l + (hist.length + i) * xStep;
        const y = yScale(v);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      for (let i = lower.length - 1; i >= 0; i--) {
        const x = pad.l + (hist.length + i) * xStep;
        ctx.lineTo(x, yScale(lower[i]));
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    drawBand(upper95, lower95, C.bandOuter);
    drawBand(upper80, lower80, C.bandMid);
    drawBand(upper50, lower50, C.bandInner);

    ctx.beginPath();
    hist.forEach((v, i) => {
      const x = pad.l + i * xStep;
      const y = yScale(v);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = C.line; ctx.lineWidth = 2.5;
    ctx.shadowColor = C.line; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0;

    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.moveTo(sepX, yScale(hist[hist.length - 1]));
    pred.point.forEach((v, i) => {
      const x = pad.l + (hist.length + i) * xStep;
      ctx.lineTo(x, yScale(v));
    });
    ctx.strokeStyle = C.lineBright; ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]);

    ctx.fillStyle = C.text; ctx.font = "500 9px Inter, sans-serif";
    ctx.fillText("Aujourd'hui", pad.l, h - 10);
    ctx.textAlign = "right";
    ctx.fillText("Dans 6 mois", w - pad.r, h - 10);
    ctx.textAlign = "left";
  }

  /* ============================================================
     CLEAR & REDRAW
     ============================================================ */
  function clear() {
    ["mainChart", "predFanChart"].forEach((id) => {
      const canvas = document.getElementById(id);
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    });
  }

  function redrawAll(report) {
    if (!report) return;
    drawMainChart(report);
    drawFanChart(report);
  }

  window.Charts = { drawMainChart, drawFanChart, redrawAll, clear };
})();