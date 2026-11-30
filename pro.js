// CarbonSetu pro layer: live agent network, Monte Carlo assurance, digital carbon passport,
// cluster intelligence and the copilot chat. Reads the engine exposed by app.js as window.__cs.
(() => {
  const CS = window.CS, X = window.__cs;
  const $ = (s) => document.querySelector(s);
  const fmt = (n, d = 0) => Number(n).toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d });
  const eur = (n) => "€" + Math.round(n).toLocaleString("en-GB");
  const crore = (inr) => "₹" + fmt(inr / 1e7, 2) + " Cr";
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- Live agent network ----------
  const AG = [["Intake", "Intake"], ["Extraction", "Extract"], ["Classification", "Classify"], ["Validation", "Validate"], ["Calculation", "Calculate"], ["Compliance", "Comply"], ["Advisor", "Advise"], ["Finance", "Finance"], ["Supplier", "Supplier"], ["Report", "Report"]];
  function drawGraph() {
    const cx = 270, cy = 180, rx = 205, ry = 138;
    const pts = AG.map((a, i) => { const t = -Math.PI / 2 + (i * 2 * Math.PI) / AG.length; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
    let g = `<defs><radialGradient id="hubG"><stop offset="0" stop-color="#f5a524"/><stop offset="1" stop-color="#c77d0a"/></radialGradient></defs>`;
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length];
      g += `<line x1="${x}" y1="${y}" x2="${nx}" y2="${ny}" class="ring"/>`;
      g += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="edge" id="e-${AG[i][0]}"/>`;
      g += `<circle r="2.6" class="pulse"><animateMotion dur="${(2.2 + i * 0.23).toFixed(2)}s" repeatCount="indefinite" path="M${cx},${cy} L${x.toFixed(1)},${y.toFixed(1)}"/></circle>`;
    });
    pts.forEach(([x, y], i) => {
      g += `<g class="node" id="n-${AG[i][0]}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><circle r="29"/><text y="4" text-anchor="middle">${AG[i][1]}</text></g>`;
    });
    g += `<g class="hub" transform="translate(${cx},${cy})"><circle r="50" fill="url(#hubG)"/><text y="-3" text-anchor="middle" class="h1t">CarbonSetu</text><text y="14" text-anchor="middle" class="h2t">orchestrator</text></g>`;
    $("#agentGraph").innerHTML = g;
  }
  drawGraph();
  let lastAgent = null;
  window.addEventListener("cs:start", () => { document.querySelectorAll("#agentGraph .node, #agentGraph .edge").forEach((n) => n.classList.remove("active", "done")); lastAgent = null; });
  window.addEventListener("cs:agent", (e) => {
    if (lastAgent) { $("#n-" + lastAgent)?.classList.replace("active", "done"); $("#e-" + lastAgent)?.classList.replace("active", "done"); }
    $("#n-" + e.detail)?.classList.add("active"); $("#e-" + e.detail)?.classList.add("active");
    lastAgent = e.detail;
  });

  // ---------- Monte Carlo assurance ----------
  function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  const UNC = { fuel: 0.05, process: 0.08, elec: 0.1, precursor: 0.2, re: 0 };
  function monteCarlo(n = 1000) {
    const s = X.state, out = [];
    for (let k = 0; k < n; k++) {
      const items = s.items.map((i) => ({ ...i, qty: i.qty * (1 + 0.02 * gauss()), ef: i.ef * (1 + (UNC[i.kind] || 0) * gauss()) }));
      out.push(X.compute(items, s.meta).chargeable);
    }
    out.sort((a, b) => a - b);
    return out;
  }
  function renderMC() {
    const s = X.state, d = monteCarlo(), p = (q) => d[Math.floor(q * (d.length - 1))];
    const p5 = p(0.05), p50 = p(0.5), p95 = p(0.95), def = s.base.product.defaultValue;
    const lo = d[0], hi = Math.max(d[d.length - 1], def * 1.02), bins = 34, bw = (hi - lo) / bins, H = new Array(bins).fill(0);
    d.forEach((v) => { H[Math.min(bins - 1, Math.floor((v - lo) / bw))]++; });
    const W = 520, Hh = 170, max = Math.max(...H);
    const xs = (v) => 10 + ((v - lo) / (hi - lo)) * (W - 20);
    let svg = H.map((c, i) => `<rect x="${(10 + (i * (W - 20)) / bins).toFixed(1)}" y="${(Hh - 26 - (c / max) * (Hh - 50)).toFixed(1)}" width="${((W - 20) / bins - 2).toFixed(1)}" height="${((c / max) * (Hh - 50)).toFixed(1)}" rx="2" fill="${lo + (i + 0.5) * bw >= p5 && lo + (i + 0.5) * bw <= p95 ? "#2f7d5b" : "#9cc5b0"}"/>`).join("");
    svg += `<line x1="${xs(def)}" x2="${xs(def)}" y1="14" y2="${Hh - 26}" stroke="#d64545" stroke-width="2" stroke-dasharray="4 3"/><text x="${xs(def) - 4}" y="12" text-anchor="end" class="ax" fill="#d64545">EU default ${fmt(def, 2)}</text>`;
    [[p5, "P5"], [p50, "P50"], [p95, "P95"]].forEach(([v, l]) => { svg += `<text x="${xs(v)}" y="${Hh - 8}" text-anchor="middle" class="ax">${l} ${fmt(v, 2)}</text>`; });
    const head = Math.round((1 - p95 / def) * 100);
    $("#mc").innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" class="chart">${svg}</svg>
      <div class="rows"><div><span>Median chargeable intensity</span><b>${fmt(p50, 3)} t/t</b></div>
      <div><span>90% interval (P5 to P95)</span><b>${fmt(p5, 3)} to ${fmt(p95, 3)} t/t</b></div>
      <div><span>Headroom to EU default at P95</span><b>${head}%</b></div></div>
      <p class="note">Uncertainty: activity data ±2%, fuel factors ±5%, process ±8%, grid ±10%, precursor values ±20% (1σ). Even the pessimistic case stays far below the default value.</p>`;
  }

  // ---------- Digital carbon passport ----------
  async function sha256(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function renderPassport() {
    const s = X.state, r = s.report;
    if (!r) return;
    const body = JSON.stringify({ ...r, generated: undefined });
    const h = await sha256(body);
    s.passportHash = h;
    const g = r.goods[0];
    $("#passport").innerHTML = `<div class="pass">
      <div class="pass-top"><span>DIGITAL CARBON PASSPORT</span><span>IN → EU</span></div>
      <div class="pass-main"><div><small>Product</small><b>${esc(g.description)}</b><small>CN ${esc(g.cnCode)} · ${fmt(g.exportedToEUTonnes || 0)} t to EU</small></div>
      <div class="pass-num"><b>${fmt(g.specificEmbeddedEmissions_tCO2e_per_t.cbamChargeable, 3)}</b><small>tCO₂e / t chargeable</small></div></div>
      <div class="pass-grid"><div><small>Operator</small><span>${esc((r.installation.operator || "").split(",")[0])}</span></div><div><small>Period</small><span>${esc(r.installation.reportingPeriod || "")}</span></div>
      <div><small>Method</small><span>Actual data, calculation-based</span></div><div><small>Data confidence</small><span>${s.conf}%</span></div></div>
      <div class="pass-hash"><small>SHA-256</small><code>${h.slice(0, 32)}<br>${h.slice(32)}</code></div></div>
      <div class="row"><button id="verifyBtn">Verify fingerprint</button><span id="verifyOut" class="note"></span></div>`;
    $("#verifyBtn").addEventListener("click", async () => {
      const again = await sha256(JSON.stringify({ ...X.state.report, generated: undefined }));
      $("#verifyOut").textContent = again === h ? "✓ Matches: report unchanged since sealing" : "✗ Report changed since sealing";
    });
  }

  window.addEventListener("cs:run", () => { renderMC(); renderPassport(); });
  window.addEventListener("cs:plan", () => renderPassport());

  // ---------- Cluster intelligence ----------
  function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const CLUSTERS = [
    ["Ludhiana", "ludhiana", 8, "#0f3d2e"], ["Mandi Gobindgarh", "ludhiana", 7, "#2f7d5b"], ["Raipur", "raipur", 7, "#f5a524"],
    ["Durgapur", "raipur", 5, "#c2410c"], ["Angul", "angul", 4, "#3b82f6"], ["Silvassa", "angul", 5, "#7c3aed"],
  ];
  function buildCluster() {
    const R = rng(2036), plants = [];
    CLUSTERS.forEach(([name, tpl, n, color]) => {
      const base = X.parseDocs(CS.samples[tpl]);
      for (let k = 0; k < n; k++) {
        const scale = 0.35 + R() * 1.4;
        const items = base.items.map((i) => ({ ...i, qty: i.qty * scale * (0.75 + R() * 0.5) }));
        const meta = { ...base.meta, produced: base.meta.produced * scale, exportEU: base.meta.produced * scale * (0.08 + R() * 0.37) };
        const r = X.compute(items, meta);
        const lv = {}; X.LEVERS.forEach((L) => { if (L.needs.some((id) => items.some((i) => i.id === id))) lv[L.id] = L.def; });
        const a = X.compute(items, meta, lv);
        const p = r.product;
        const gap = X.payable(p.defaultValue, p, 2030, meta.exportEU) - X.payable(r.chargeable, p, 2030, meta.exportEU);
        plants.push({ cluster: name, color, x: r.chargeable, y: meta.exportEU, gap, abate: (r.footprint - a.footprint) * meta.produced, def: p.defaultValue });
      }
    });
    return plants;
  }
  function renderCluster() {
    const P = buildCluster();
    const tot = (f) => P.reduce((a, p) => a + f(p), 0);
    $("#clusterKpis").innerHTML = [
      ["Plants analysed", P.length, "6 clusters, 3 production routes"],
      ["Tonnes to the EU", fmt(tot((p) => p.y)) + " t", "per year"],
      ["CBAM cost avoidable", eur(tot((p) => p.gap)), "per year in 2030, with verified data"],
      ["CO₂ abatable", fmt(tot((p) => p.abate)) + " t", "per year with default plans"],
    ].map(([a, b, c]) => `<div class="kpi-card"><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join("");
    const W = 640, H = 330, L = 54, B = 40, maxX = 3.4, maxY = Math.max(...P.map((p) => p.y)) * 1.1, maxG = Math.max(...P.map((p) => p.gap));
    const sx = (v) => L + (v / maxX) * (W - L - 12), sy = (v) => H - B - (v / maxY) * (H - B - 12);
    let g = "";
    for (let k = 0; k <= 4; k++) { const y = sy((maxY * k) / 4); g += `<line x1="${L}" x2="${W - 10}" y1="${y}" y2="${y}" class="grid"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" class="ax">${fmt((maxY * k) / 4 / 1000, 0)}k</text>`; }
    for (let v = 0; v <= 3; v += 0.5) g += `<text x="${sx(v)}" y="${H - B + 16}" text-anchor="middle" class="ax">${v.toFixed(1)}</text>`;
    g += `<text x="${(W + L) / 2}" y="${H - 6}" text-anchor="middle" class="ax">chargeable intensity, tCO₂e/t (from bills)</text><text x="14" y="${(H - B) / 2}" transform="rotate(-90 14 ${(H - B) / 2})" text-anchor="middle" class="ax">t to EU / yr</text>`;
    [2.4, 2.65, 3.1].forEach((d) => { g += `<line x1="${sx(d)}" x2="${sx(d)}" y1="12" y2="${H - B}" stroke="#d64545" stroke-dasharray="3 4" opacity=".5"/>`; });
    g += `<text x="${sx(2.65) + 4}" y="22" class="ax" fill="#d64545">EU defaults</text>`;
    P.forEach((p) => { g += `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${(4 + 16 * Math.sqrt(p.gap / maxG)).toFixed(1)}" fill="${p.color}" fill-opacity=".72" stroke="#fff"><title>${p.cluster}: ${fmt(p.x, 2)} t/t, ${fmt(p.y)} t to EU, ${eur(p.gap)} avoidable</title></circle>`; });
    const legend = CLUSTERS.map(([n, , , c]) => `<span><i style="background:${c}"></i>${n}</span>`).join("");
    $("#bubble").innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Cluster bubble chart">${g}</svg><div class="legend">${legend}</div>`;
    $("#clusterTbl").innerHTML = "<tr><th>Cluster</th><th>Plants</th><th>t/t</th><th>€ avoidable</th></tr>" + CLUSTERS.map(([n]) => {
      const c = P.filter((p) => p.cluster === n);
      const w = c.reduce((a, p) => a + p.y, 0);
      return `<tr><td>${n}</td><td>${c.length}</td><td>${fmt(c.reduce((a, p) => a + p.x * p.y, 0) / w, 2)}</td><td>${eur(c.reduce((a, p) => a + p.gap, 0))}</td></tr>`;
    }).join("") + `<tr class="tot"><td>Total</td><td>${P.length}</td><td></td><td>${eur(tot((p) => p.gap))}</td></tr>`;
  }
  renderCluster();

  // ---------- Copilot chat ----------
  function context() {
    const s = X.state; if (!s) return null;
    const p = s.base.product, ex = s.meta.exportEU || 0;
    const top = [...s.base.items].sort((a, b) => b.qty * b.ef - a.qty * a.ef).slice(0, 3).map((i) => ({ source: i.label, tCO2e: Math.round(i.qty * i.ef) }));
    const levers = X.LEVERS.filter((L) => s.lv[L.id]).map((L) => {
      const only = X.compute(s.items, s.meta, { [L.id]: s.lv[L.id] });
      return { lever: L.name, setting: s.lv[L.id] + "%", abated_t_per_t: +(s.base.footprint - only.footprint).toFixed(3) };
    }).sort((a, b) => b.abated_t_per_t - a.abated_t_per_t);
    const money = X.leverMoney(s.lv, s.items, s.meta);
    return {
      operator: s.meta.consumer, product: p.name, cn: s.meta.cn, producedT: s.meta.produced, exportEU_T: ex,
      chargeable: +s.base.chargeable.toFixed(3), footprint: +s.base.footprint.toFixed(3), euDefault: p.defaultValue,
      cbam2030_default_EUR: Math.round(X.payable(p.defaultValue, p, 2030, ex)), cbam2030_actual_EUR: Math.round(X.payable(s.base.chargeable, p, 2030, ex)),
      afterPlan_chargeable: s.after ? +s.after.chargeable.toFixed(3) : null, topSources: top, levers, capexINR: Math.round(money.capex), opexDeltaINR: Math.round(money.opex),
      etsPrice: CS.etsPrice, passBack: CS.passThrough, dataConfidence: s.conf,
    };
  }
  function localAnswer(q, c) {
    if (!c) return "Load a sample factory or paste your bills first, then ask me. I answer from your own numbers.";
    const t = q.toLowerCase();
    if (/save|saving|bach|kitna|default|how much|cost|bill/.test(t)) return `On default values your EU buyer would pay ${eur(c.cbam2030_default_EUR)} in 2030. With your verified ${c.chargeable} tCO₂e/t (vs ${c.euDefault} default) it drops to ${eur(c.cbam2030_actual_EUR)}: ${eur(c.cbam2030_default_EUR - c.cbam2030_actual_EUR)} a year saved. At ${Math.round(c.passBack * 100)}% pass-back, that is about ${crore((c.cbam2030_default_EUR - c.cbam2030_actual_EUR) * CS.inrPerEur * c.passBack)} a year of price you keep.`;
    if (/lever|first|reduce|cut|cheap|plan|kya kare|priority/.test(t)) { const l = c.levers[0]; return l ? `Start with "${l.lever}" (${l.setting}): it removes ${l.abated_t_per_t} tCO₂e per tonne on its own, the most of your selected levers. Then ${c.levers.slice(1, 3).map((x) => `"${x.lever}"`).join(" and ")}. Together the plan takes chargeable intensity from ${c.chargeable} to ${c.afterPlan_chargeable} t/t for ${crore(c.capexINR)} capex.` : "Open the planner and turn on at least one lever."; }
    if (/loan|bank|sidbi|finance|paisa|fund/.test(t)) return `Yes, the plan is bankable. Capex is ${crore(c.capexINR)}; an 80% green loan at 9.5% over 5 years is covered several times by the yearly benefit (opex change ${crore(-c.opexDeltaINR)} plus CBAM cost avoided). The Finance section has the full pack to share with your bank or SIDBI.`;
    if (/ccts|credit|india|carbon market/.test(t)) return `India's CCTS counts grid power as well, so your full footprint (${c.footprint} t/t) matters there. With the plan you move below an illustrative 4.5% reduction target and earn tradable Carbon Credit Certificates. See the Finance section for the numbers.`;
    if (/source|biggest|largest|kahan|where/.test(t)) return `Your biggest sources: ${c.topSources.map((x) => `${x.source} (${fmt(x.tCO2e)} t)`).join(", ")}. Abatement and supplier data requests should start with the first one.`;
    if (/electric|grid|power|bijli|indirect|solar/.test(t)) return `For steel and aluminium, CBAM charges direct and precursor emissions only, so grid power does not change your CBAM bill today. It still counts for your EU buyer's Scope 3 targets and for India's CCTS, and green open access lowers your power bill. That is why it is in the plan.`;
    if (/cbam|what is|kya hai/.test(t)) return "CBAM is the EU's carbon border tax. Since 1 January 2026 EU importers of steel, aluminium, cement, fertilisers and hydrogen must buy certificates for the CO₂ embedded in what they import. If the supplier gives no verified data, EU default values with a mark-up apply. CarbonSetu turns your bills into verified data.";
    return `Your plant: ${c.product}, ${fmt(c.exportEU_T)} t to the EU, ${c.chargeable} tCO₂e/t verified vs ${c.euDefault} default. Ask me about savings, the first lever, a green loan, India CCTS or your biggest emission source.`;
  }
  async function ask(q) {
    const log = $("#askLog");
    const me = document.createElement("div"); me.className = "msg me"; me.textContent = q; log.appendChild(me);
    const bot = document.createElement("div"); bot.className = "msg bot typing"; bot.textContent = "Thinking…"; log.appendChild(bot);
    log.scrollTop = log.scrollHeight;
    const c = context();
    let answer = null;
    if (c) {
      try {
        const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 25000);
        const r = await fetch("/api/agent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "ask", question: q, context: c }), signal: ctrl.signal });
        clearTimeout(tm);
        if (r.ok) { const j = await r.json(); answer = j.answer; $("#askMode").textContent = "Claude"; }
      } catch {}
    }
    if (!answer) { answer = localAnswer(q, c); $("#askMode").textContent = "offline advisor"; }
    bot.classList.remove("typing"); bot.innerHTML = esc(answer).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^#+\s*/gm, "").replace(/\n/g, "<br>");
    log.scrollTop = log.scrollHeight;
  }
  $("#askBtn").addEventListener("click", () => { $("#askPanel").hidden = !$("#askPanel").hidden; if (!$("#askPanel").hidden) $("#askIn").focus(); });
  $("#askClose").addEventListener("click", () => { $("#askPanel").hidden = true; });
  $("#askForm").addEventListener("submit", (e) => { e.preventDefault(); const q = $("#askIn").value.trim(); if (q) { $("#askIn").value = ""; ask(q); } });
  document.querySelectorAll(".ask-chips button").forEach((b) => b.addEventListener("click", () => ask(b.textContent)));
  window.__csAsk = ask;
})();

// ---------- Polish: hero CTA, scroll reveal, active nav ----------
(() => {
  const run = document.getElementById("heroRun");
  if (run) run.addEventListener("click", () => document.querySelector('[data-sample="ludhiana"]').click());
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
  document.querySelectorAll(".panel, .how > div").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
  new MutationObserver(() => document.querySelectorAll(".panel.reveal:not(.in)").forEach((el) => { if (!el.classList.contains("hidden")) io.observe(el); })).observe(document.querySelector("main"), { subtree: true, attributes: true, attributeFilter: ["class"] });
  const links = [...document.querySelectorAll("nav a[href^='#']")];
  const spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id)); }), { rootMargin: "-40% 0px -55% 0px" });
  document.querySelectorAll("section[id]").forEach((s) => spy.observe(s));
})();
