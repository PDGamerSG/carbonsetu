(() => {
  const CS = window.CS;
  const $ = (s) => document.querySelector(s);
  const fmt = (n, d = 0) => Number(n).toLocaleString("en-IN", { maximumFractionDigits: d, minimumFractionDigits: d });
  const eur = (n) => "€" + Math.round(n).toLocaleString("en-GB");
  const crore = (inr) => "₹" + fmt(inr / 1e7, 2) + " Cr";
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Fix rule regexes that need context
  CS.rules.find((r) => r.id === "dri").re = /(sponge iron|\bdri\b\s*(purchased|consumed))/i;
  const SKIP = /\b(tariff|rate|demand|price|rs\.?|kva|period)\b|₹/i;

  let state = null;

  // ---------- Extraction agent (deterministic fallback) ----------
  function toUnit(val, line, unit) {
    const l = line.toLowerCase();
    if (unit === "MWh") return /mwh/.test(l) ? val : val / 1000;
    if (unit === "kL") return /\bkl\b|kilolit/.test(l) ? val : val / 1000; // litres -> kL
    if (unit === "t") return /\bkg\b/.test(l) ? val / 1000 : val;
    if (unit === "kscm") return val / 1000;
    return val;
  }

  function parseDocs(text) {
    const items = [];
    const meta = { cn: null, produced: null, exportEU: null, consumer: null, docs: 0, period: null };
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      if (/^===/.test(line)) { meta.docs++; continue; }
      const cn = line.match(/\bCN\s*(\d{4})/i);
      if (cn) meta.cn = cn[1];
      if (/^consumer\s*:/i.test(line)) meta.consumer = line.split(":").slice(1).join(":").trim();
      if (/period/i.test(line) && !meta.period) meta.period = line.split(":").slice(1).join(":").trim();
      const tail = line.includes(":") ? line.slice(line.lastIndexOf(":") + 1) : line;
      const m = tail.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
      if (!m) continue;
      const val = parseFloat(m[1]);
      if (/export/i.test(line)) { meta.exportEU = val; continue; }
      if (/produced|production\s*:/i.test(line)) { meta.produced = val; continue; }
      if (SKIP.test(line)) continue;
      const rule = CS.rules.find((r) => r.re.test(line));
      if (!rule) continue;
      items.push({ id: rule.id, kind: rule.kind, label: rule.label, qty: toUnit(val, line, rule.unit), unit: rule.unit, ef: rule.ef, src: rule.src, line });
    }
    return { items, meta };
  }

  async function llmExtract(text) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch("/api/agent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ task: "extract", docs: text }), signal: ctrl.signal });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.lines ? j : null;
    } catch { return null; } finally { clearTimeout(t); }
  }

  // ---------- Calculation agent ----------
  function sum(items, kinds) { return items.filter((i) => kinds.includes(i.kind)).reduce((a, i) => a + i.qty * i.ef, 0); }

  function compute(items, meta, lv = {}) {
    const prod = meta.produced || 1;
    const cp = items.map((i) => ({ ...i }));
    const get = (id) => cp.filter((i) => i.id === id);
    // levers
    const swap = (lv.scrapSwap || 0) / 100;
    ["dri", "pigiron", "alingot"].forEach((id) => get(id).forEach((i) => { i.qty *= 1 - swap; }));
    const lcd = (lv.lowCarbonDRI || 0) / 100;
    get("dri").forEach((i) => { i.ef = i.ef * (1 - lcd) + 1.2 * lcd; });
    const fs = (lv.fuelSwitch || 0) / 100;
    ["fo", "lpg", "diesel"].forEach((id) => get(id).forEach((i) => { i.ef *= 1 - 0.27 * fs; }));
    const bio = (lv.biomass || 0) / 100;
    get("coal").forEach((i) => { i.qty *= 1 - bio; });
    const eff = (lv.efficiency || 0) / 100;
    get("elec").forEach((i) => { i.qty *= 1 - eff; });
    ["fo", "lpg", "ng", "coal"].forEach((id) => get(id).forEach((i) => { i.qty *= 1 - eff * 0.5; }));
    const re = (lv.re || 0) / 100;
    get("elec").forEach((i) => { i.ef = CS.gridEF * (1 - re); });

    const direct = (sum(cp, ["fuel", "process"])) / prod;
    const indirect = sum(cp, ["elec"]) / prod;
    const precursor = sum(cp, ["precursor"]) / prod;
    const p = CS.products[meta.cn] || CS.products["7207"];
    const indirectCharged = p.sector === "fertiliser" || p.sector === "cement";
    const chargeable = direct + precursor + (indirectCharged ? indirect : 0);
    return { direct, indirect, precursor, chargeable, footprint: direct + indirect + precursor, product: p, indirectCharged, items: cp };
  }

  function payable(intensity, p, year, tonnes) {
    const share = CS.phaseIn[year];
    const perT = Math.max(0, intensity - p.benchmark * (1 - share));
    return perT * tonnes * CS.etsPrice;
  }

  // ---------- Levers (advisor agent) ----------
  const LEVERS = [
    { id: "scrapSwap", name: "Raise scrap / recycled share", needs: ["dri", "pigiron", "alingot"], max: 60, def: 30, hint: "Replace virgin DRI, pig iron or primary ingot with sorted scrap.", capex: 0.5e7, opexPerT: 1800, basis: "swap" },
    { id: "lowCarbonDRI", name: "Buy DRI from verified gas-based or low-carbon suppliers", needs: ["dri"], max: 100, def: 50, hint: "Supplier-specific actuals instead of coal-DRI values.", capex: 0, opexPerT: 2500, basis: "dri" },
    { id: "biomass", name: "Co-fire biomass pellets in DRI kilns", needs: ["coal"], max: 30, def: 15, hint: "Agro-residue pellets replace part of the coal (biogenic CO₂).", capex: 3e7, opexPerT: -400, basis: "coal" },
    { id: "fuelSwitch", name: "Switch furnace oil, LPG and diesel heating to PNG", needs: ["fo", "lpg", "diesel"], max: 100, def: 70, hint: "Gas burners on ladle heaters and reheating furnaces.", capex: 0.4e7, opexPerT: 0, basis: "none" },
    { id: "efficiency", name: "Furnace and motor efficiency retrofit", needs: ["elec"], max: 15, def: 8, hint: "IGBT induction power supply, furnace lids, VFDs, waste-heat recovery.", capex: 2.5e7, opexPerT: 0, basis: "eff" },
    { id: "re", name: "Green energy open access (solar + wind PPA)", needs: ["elec"], max: 100, def: 60, hint: "Cuts indirect emissions and the power bill; counts for buyers' Scope 3 and India's CCTS.", capex: 0, opexPerT: 0, basis: "re" },
  ];

  function leverMoney(lv, items, meta) {
    // returns { capex, opexDelta } per year in INR (negative opex = saving)
    let capex = 0, opex = 0;
    const q = (ids) => items.filter((i) => ids.includes(i.id)).reduce((a, i) => a + i.qty, 0);
    for (const L of LEVERS) {
      const v = lv[L.id] || 0;
      if (!v) continue;
      const f = v / L.max;
      if (L.id === "scrapSwap") { capex += L.capex * f; opex += q(["dri", "pigiron", "alingot"]) * (v / 100) * L.opexPerT; }
      if (L.id === "lowCarbonDRI") opex += q(["dri"]) * (v / 100) * L.opexPerT;
      if (L.id === "biomass") { capex += L.capex * f; opex += q(["coal"]) * (v / 100) * L.opexPerT; }
      if (L.id === "fuelSwitch") capex += L.capex * f;
      if (L.id === "efficiency") { capex += L.capex * f; opex -= q(["elec"]) * 1000 * (v / 100) * 7.95; }
      if (L.id === "re") opex -= q(["elec"]) * 1000 * (v / 100) * 1.6; // ~Rs 1.6/kWh cheaper than grid tariff
    }
    return { capex, opex };
  }

  // ---------- Rendering ----------
  function bars(rows, max, unit = "") {
    return rows.map((r) => `<div class="bar"><span>${r.label}</span><div class="track"><i style="width:${Math.max(1, (r.value / max) * 100)}%;background:${r.color}"></i></div><b>${fmt(r.value, 2)}${unit}</b></div>`).join("");
  }

  function timelineSVG(series) {
    const years = Object.keys(CS.phaseIn);
    const W = 560, H = 230, pad = 44, bw = 12;
    const max = Math.max(...series.flatMap((s) => s.values)) * 1.1 || 1;
    const step = (W - pad - 10) / years.length;
    let g = "";
    for (let k = 0; k <= 4; k++) {
      const y = H - 24 - ((H - 44) * k) / 4;
      g += `<line x1="${pad}" x2="${W}" y1="${y}" y2="${y}" class="grid"/><text x="${pad - 6}" y="${y + 4}" class="ax" text-anchor="end">${fmt((max * k) / 4 / 1e6, 1)}M</text>`;
    }
    years.forEach((yr, i) => {
      const x0 = pad + i * step + (step - series.length * bw) / 2;
      series.forEach((s, j) => {
        const h = ((H - 44) * s.values[i]) / max;
        g += `<rect x="${x0 + j * bw}" y="${H - 24 - h}" width="${bw - 2}" height="${h}" rx="2" fill="${s.color}"><title>${s.name} ${yr}: ${eur(s.values[i])}</title></rect>`;
      });
      g += `<text x="${pad + i * step + step / 2}" y="${H - 6}" class="ax" text-anchor="middle">${yr}</text>`;
    });
    const legend = series.map((s) => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join("");
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="CBAM cost forecast 2026 to 2034">${g}</svg><div class="legend">${legend}</div>`;
  }

  function trace(msg, cls = "") {
    const ag = msg.match(/<b>(\w+) agent<\/b>/);
    if (ag) window.dispatchEvent(new CustomEvent("cs:agent", { detail: ag[1] }));
    const li = document.createElement("li");
    li.className = cls;
    li.innerHTML = msg;
    $("#trace").appendChild(li);
    li.scrollIntoView({ block: "nearest" });
  }

  async function run() {
    const text = $("#docs").value.trim();
    if (!text) { $("#trace").innerHTML = '<li class="warn">No documents. Load a sample or paste bills first.</li>'; return; }
    $("#trace").innerHTML = "";
    $("#run").disabled = true;
    window.dispatchEvent(new CustomEvent("cs:start"));
    trace("<b>Intake agent</b> · splitting the upload into documents");
    await sleep(350);
    let parsed = parseDocs(text);
    trace(`Found ${parsed.meta.docs || 1} documents, ${text.split(/\n/).length} lines`, "ok");
    await sleep(300);
    trace("<b>Extraction agent</b> · reading quantities, units and periods");
    const llm = await llmExtract(text);
    if (llm) {
      parsed = parseDocs(llm.lines.join("\n"));
      trace(`LLM extractor normalised ${llm.lines.length} line items`, "ok");
    } else {
      trace("LLM extractor offline · using the deterministic parser", "muted");
    }
    await sleep(300);
    const { items, meta } = parsed;
    items.forEach((i) => trace(`${i.label}: <b>${fmt(i.qty, i.qty < 100 ? 2 : 0)} ${i.unit}</b>`, "sub"));
    await sleep(300);
    trace("<b>Classification agent</b> · mapping to CBAM scopes and CN codes");
    const p = CS.products[meta.cn];
    trace(p ? `CN ${meta.cn} → ${p.name} (${p.sector})` : "CN code missing · assuming 7207 semi-finished steel", p ? "ok" : "warn");
    trace(`Production ${fmt(meta.produced || 0)} t · exported to EU ${fmt(meta.exportEU || 0)} t`, meta.produced ? "ok" : "warn");
    await sleep(300);
    trace("<b>Validation agent</b> · plausibility checks");
    const checks = validate(items, meta);
    checks.forEach((c) => trace(c.msg, c.level));
    const conf = Math.max(40, 100 - 12 * checks.filter((c) => c.level === "warn").length - (meta.cn ? 0 : 10) - (meta.exportEU ? 0 : 10) - (items.length >= 4 ? 0 : 10));
    trace(`Data confidence ${conf}% · every quantity linked to its source line`, conf >= 80 ? "ok" : "warn");
    await sleep(300);
    trace("<b>Calculation agent</b> · embedded emissions per EU methodology (direct + precursors; indirect reported)");
    const base = compute(items, meta);
    trace(`Specific embedded emissions: <b>${fmt(base.chargeable, 3)} tCO₂e/t</b> chargeable, ${fmt(base.footprint, 3)} tCO₂e/t full footprint`, "ok");
    await sleep(300);
    trace("<b>Compliance agent</b> · CBAM cost forecast 2026–2034 against EU default values");
    await sleep(250);
    trace("<b>Advisor agent</b> · ranking abatement levers by cost per tonne CO₂");
    await sleep(250);
    trace("<b>Finance agent</b> · green-loan pack and India CCTS position");
    await sleep(250);
    trace("<b>Supplier agent</b> · drafting precursor data requests to DRI, pig-iron and ingot suppliers");
    await sleep(250);
    trace("<b>Report agent</b> · drafting the supplier emissions communication", "ok");
    state = { items, meta, base, lv: {}, conf };
    LEVERS.forEach((L) => { if (L.needs.some((id) => items.some((i) => i.id === id))) state.lv[L.id] = L.def; });
    renderResults();
    renderLevers();
    renderPlan();
    renderReport();
    renderFinance();
    renderRequests();
    ["#results", "#plan", "#finance", "#assure", "#report"].forEach((s) => $(s).classList.remove("hidden"));
    window.dispatchEvent(new CustomEvent("cs:run"));
    $("#run").disabled = false;
    $("#results").scrollIntoView({ behavior: "smooth" });
  }

  function validate(items, meta) {
    const out = [];
    const elec = items.filter((i) => i.id === "elec").reduce((a, i) => a + i.qty, 0);
    if (meta.produced) {
      const kwh = (elec * 1000) / meta.produced;
      const p = CS.products[meta.cn];
      if (p && p.sector === "steel") {
        const ok = kwh > 80 && kwh < 1100;
        out.push({ msg: `Specific power ${fmt(kwh)} kWh/t ${ok ? "within" : "outside"} the expected band for this route`, level: ok ? "ok" : "warn" });
      }
      if (meta.exportEU > meta.produced) out.push({ msg: "EU exports exceed production · check the register", level: "warn" });
      const inputs = items.filter((i) => i.kind === "precursor").reduce((a, i) => a + i.qty, 0);
      if (items.some((i) => i.id === "coal")) {
        out.push({ msg: "Integrated route detected (coal-DRI kilns on site): iron units made in-house, yield check uses kiln output", level: "ok" });
      } else if (inputs) {
        const y = meta.produced / inputs;
        out.push({ msg: `Metallic yield ${fmt(y * 100, 1)}% ${y > 0.7 && y < 1.0 ? "is plausible" : "needs review"}`, level: y > 0.7 && y < 1.0 ? "ok" : "warn" });
      }
    } else out.push({ msg: "No production quantity found · intensity cannot be verified", level: "warn" });
    return out;
  }

  function renderResults() {
    const { base, meta } = state;
    const p = base.product;
    const ex = meta.exportEU || 0;
    const def26 = payable(p.defaultValue, p, 2026, ex), act26 = payable(base.chargeable, p, 2026, ex);
    const def30 = payable(p.defaultValue, p, 2030, ex), act30 = payable(base.chargeable, p, 2030, ex);
    $("#resultsSub").textContent = `${meta.consumer || "Installation"} · ${p.name} (CN ${meta.cn || "7207"}) · ${meta.period || "annual"}`;
    $(".ets").textContent = CS.etsPrice;
    $("#kpis").innerHTML = [
      ["Chargeable intensity", fmt(base.chargeable, 2) + " t/t", `EU default ${fmt(p.defaultValue, 2)} t/t`],
      ["Full carbon footprint", fmt(base.footprint, 2) + " t/t", `incl. ${fmt(base.indirect, 2)} t/t grid power`],
      ["CBAM cost 2030 with defaults", eur(def30), `${crore(def30 * CS.inrPerEur * CS.passThrough)}/yr pushed back to you`],
      ["Saved by verified actuals, 2030", eur(def30 - act30), `${eur(def26 - act26)} a year from 2026 onwards`],
    ].map(([a, b, c]) => `<div class="kpi-card"><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join("");
    $("#heroSave").textContent = eur(def30 - act30);
    $("#conf").innerHTML = `<b>${state.conf}%</b><span>data confidence</span>`;
    $("#heroInt").textContent = fmt(base.chargeable, 2);
    const rows = [
      { label: "Direct (fuels, process)", value: base.direct, color: "#0f3d2e" },
      { label: "Precursors (DRI, pig iron, ingots)", value: base.precursor, color: "#2f7d5b" },
      { label: `Indirect (grid power)${base.indirectCharged ? "" : " · reported, not charged"}`, value: base.indirect, color: "#9cc5b0" },
      { label: "EU default value", value: p.defaultValue, color: "#d64545" },
    ];
    $("#breakdown").innerHTML = bars(rows, Math.max(...rows.map((r) => r.value)) * 1.05);
    const prod = meta.produced || 1;
    $("#ledger").innerHTML = "<tr><th>Source line</th><th>Qty</th><th>Factor</th><th>tCO₂e</th></tr>" + base.items.map((i) =>
      `<tr><td title="${i.src}">${i.label}</td><td>${fmt(i.qty, i.qty < 100 ? 1 : 0)} ${i.unit}</td><td>${fmt(i.ef, 3)}</td><td>${fmt(i.qty * i.ef)}</td></tr>`).join("") +
      `<tr class="tot"><td>Total over ${fmt(prod)} t</td><td></td><td></td><td>${fmt(base.footprint * prod)}</td></tr>`;
    const ins = [];
    ins.push(`Without verified data your EU buyer pays on the default value of <b>${fmt(p.defaultValue, 2)} t/t</b>. Your bills support <b>${fmt(base.chargeable, 2)} t/t</b>, a ${fmt((1 - base.chargeable / p.defaultValue) * 100, 0)}% lower obligation.`);
    const top = [...base.items].sort((a, b) => b.qty * b.ef - a.qty * a.ef)[0];
    if (top) ins.push(`Largest single source: <b>${top.label}</b>, ${fmt((top.qty * top.ef) / (base.footprint * prod) * 100, 0)}% of the footprint. Start abatement there.`);
    if (!base.indirectCharged) ins.push("For steel and aluminium, CBAM charges direct and precursor emissions only. Grid power is still reported, and EU buyers ask for it for their Scope 3 targets.");
    const act34 = payable(base.chargeable, p, 2034, ex);
    ins.push(`Free allocation falls from 97.5% in 2026 to 51.5% in 2030 and zero in 2034. On verified actuals the bill moves from ${eur(act26)} (2026) to ${eur(act34)} (2034) at €${CS.etsPrice}/t. Lock CBAM cost-sharing clauses into EU contracts now.`);
    $("#insights").innerHTML = ins.map((s) => `<li>${s}</li>`).join("");
  }

  function renderLevers() {
    const avail = LEVERS.filter((L) => state.lv[L.id] !== undefined);
    $("#levers").innerHTML = "<h3>Levers <small>tailored to your inputs</small></h3>" + avail.map((L) => `
      <div class="lever"><label for="lv-${L.id}">${L.name} <b id="lvv-${L.id}">${state.lv[L.id]}%</b></label>
      <input id="lv-${L.id}" type="range" min="0" max="${L.max}" value="${state.lv[L.id]}" data-id="${L.id}"><small>${L.hint}</small></div>`).join("");
    $("#levers").querySelectorAll("input").forEach((el) => el.addEventListener("input", (e) => {
      state.lv[e.target.dataset.id] = +e.target.value;
      $("#lvv-" + e.target.dataset.id).textContent = e.target.value + "%";
      renderPlan(); renderReport(); renderFinance();
      window.dispatchEvent(new CustomEvent("cs:plan"));
    }));
  }

  function renderPlan() {
    const { items, meta, base, lv } = state;
    const after = compute(items, meta, lv);
    const p = base.product, ex = meta.exportEU || 0;
    const money = leverMoney(lv, items, meta);
    const cbamSave30 = (payable(base.chargeable, p, 2030, ex) - payable(after.chargeable, p, 2030, ex)) * CS.inrPerEur;
    const annual = cbamSave30 - money.opex;
    const payback = money.capex > 0 ? money.capex / Math.max(annual, 1) : 0;
    const abated = (base.footprint - after.footprint) * (meta.produced || 0);
    state.after = after;
    $("#impact").innerHTML = `<div class="kpis small">
      <div class="kpi-card"><span>Chargeable intensity</span><b>${fmt(after.chargeable, 2)} t/t</b><small>from ${fmt(base.chargeable, 2)} (−${fmt((1 - after.chargeable / base.chargeable) * 100, 0)}%)</small></div>
      <div class="kpi-card"><span>CO₂ abated per year</span><b>${fmt(abated)} t</b><small>full footprint, all output</small></div>
      <div class="kpi-card"><span>Capex</span><b>${crore(money.capex)}</b><small>opex ${money.opex <= 0 ? "saving" : "increase"} ${crore(Math.abs(money.opex))}/yr</small></div>
      <div class="kpi-card"><span>Payback</span><b>${money.capex ? fmt(payback, 1) + " yrs" : "immediate"}</b><small>CBAM saved 2030 ${crore(cbamSave30)}/yr</small></div></div>`;
    const series = [
      { name: "Default values", color: "#d64545", values: Object.keys(CS.phaseIn).map((y) => payable(p.defaultValue, p, +y, ex)) },
      { name: "Verified actuals", color: "#2f7d5b", values: Object.keys(CS.phaseIn).map((y) => payable(base.chargeable, p, +y, ex)) },
      { name: "With plan", color: "#f5a524", values: Object.keys(CS.phaseIn).map((y) => payable(after.chargeable, p, +y, ex)) },
    ];
    $("#timeline").innerHTML = timelineSVG(series);
    $("#waterfall").innerHTML = "<h3 style='margin-top:18px'>Abatement by lever <small>tCO₂e per tonne</small></h3>" + bars(
      LEVERS.filter((L) => lv[L.id]).map((L) => {
        const only = compute(items, meta, { [L.id]: lv[L.id] });
        return { label: L.name, value: Math.max(0, base.footprint - only.footprint), color: "#2f7d5b" };
      }).sort((a, b) => b.value - a.value), Math.max(0.05, base.footprint - after.footprint));
  }

  function renderReport() {
    const { base, meta, after } = state;
    const p = base.product;
    const report = {
      schema: "CBAM supplier emissions communication (CarbonSetu prototype v0.1)",
      generated: new Date().toISOString().slice(0, 10),
      installation: { operator: meta.consumer || "", country: "IN", reportingPeriod: meta.period || "" },
      goods: [{
        cnCode: meta.cn || "7207", description: p.name, sector: p.sector,
        producedTonnes: meta.produced, exportedToEUTonnes: meta.exportEU,
        specificEmbeddedEmissions_tCO2e_per_t: { direct: +base.direct.toFixed(4), precursors: +base.precursor.toFixed(4), indirect: +base.indirect.toFixed(4), cbamChargeable: +base.chargeable.toFixed(4) },
        determination: "actual data, calculation-based approach, derived from utility bills, fuel invoices and production registers",
        euDefaultValueForComparison: p.defaultValue,
        carbonPricePaidInCountryOfOrigin_EUR_per_t: 0,
      }],
      sourceStreams: base.items.map((i) => ({ source: i.label, quantity: +i.qty.toFixed(3), unit: i.unit, emissionFactor: i.ef, factorSource: i.src, tCO2e: +(i.qty * i.ef).toFixed(1), evidence: i.line })),
      decarbonisationPlan: after ? { chargeableIntensityAfterPlan: +after.chargeable.toFixed(4), footprintAfterPlan: +after.footprint.toFixed(4), levers: state.lv } : null,
      scenario: { cbamCertificatePriceEUR: CS.etsPrice, passBackShare: CS.passThrough || 0.6 },
      dataConfidence: state.conf,
      verification: { status: "ready for accredited verifier review", note: "Each figure traces to a source line in the uploaded documents." },
    };
    state.report = report;
    $("#reportOut").textContent = JSON.stringify(report, null, 2);
  }

  // ---------- Finance agent: green-loan pack + India CCTS ----------
  function renderFinance() {
    const { items, meta, base, lv, after } = state;
    if (!after) return;
    const p = base.product, ex = meta.exportEU || 0, prod = meta.produced || 0;
    const money = leverMoney(lv, items, meta);
    const cbamSave = (payable(base.chargeable, p, 2030, ex) - payable(after.chargeable, p, 2030, ex)) * CS.inrPerEur * CS.passThrough;
    const benefit = cbamSave - money.opex;
    const loan = money.capex * 0.8, r = 0.095 / 12, n = 60;
    const emi = loan ? (loan * r) / (1 - Math.pow(1 + r, -n)) : 0;
    const dscr = emi ? benefit / (emi * 12) : Infinity;
    const abatePct = (1 - after.footprint / base.footprint) * 100;
    const tags = [
      [abatePct >= 20, `Abatement ${fmt(abatePct, 0)}% (≥ 20%)`],
      [money.capex === 0 || money.capex / Math.max(benefit, 1) <= 5, "Payback ≤ 5 years"],
      [dscr >= 1.25, `Debt service cover ${dscr === Infinity ? "n/a" : fmt(dscr, 2) + "x"}`],
      [state.conf >= 80, `Data confidence ${state.conf}%`],
    ];
    $("#loan").innerHTML = `<div class="rows">
      <div><span>Capex for selected levers</span><b>${crore(money.capex)}</b></div>
      <div><span>Green loan (80% of capex, 9.5%, 5 yrs)</span><b>${crore(loan)}</b></div>
      <div><span>Annual debt service</span><b>${crore(emi * 12)}</b></div>
      <div><span>Annual benefit (opex saved + CBAM cost avoided at ${fmt(CS.passThrough * 100)}% pass-back)</span><b>${crore(benefit)}</b></div>
      <div><span>CO₂ abated per year</span><b>${fmt((base.footprint - after.footprint) * prod)} t</b></div></div>` +
      tags.map(([ok, t]) => `<span class="tag ${ok ? "" : "warn"}">${ok ? "✓" : "!"} ${t}</span>`).join("") +
      `<p class="note">Pack exports with the report. Eligible for priority-sector and green-lending lines; terms shown are indicative.</p>`;
    const target = base.footprint * (1 - CS.cctsCut);
    const gapBase = (target - base.footprint) * prod, gapPlan = (target - after.footprint) * prod;
    $("#ccts").innerHTML = `<div class="rows">
      <div><span>Baseline intensity (scope 1 + 2 + precursors)</span><b>${fmt(base.footprint, 3)} t/t</b></div>
      <div><span>Target intensity, −${fmt(CS.cctsCut * 100, 1)}% (illustrative)</span><b>${fmt(target, 3)} t/t</b></div>
      <div><span>With the selected plan</span><b>${fmt(after.footprint, 3)} t/t</b></div>
      <div><span>Without plan: certificates to buy</span><b>${fmt(Math.max(0, -gapBase))}</b></div>
      <div><span>With plan: Carbon Credit Certificates earned</span><b>${fmt(Math.max(0, gapPlan))}</b></div>
      <div><span>Value at ₹${fmt(CS.cctsPrice)}/certificate (illustrative)</span><b>${crore(Math.max(0, gapPlan) * CS.cctsPrice)}</b></div></div>
      <p class="note">CCTS counts grid power, unlike CBAM for steel and aluminium, so green open access pays twice: lower power bills and tradable credits.</p>`;
  }

  // ---------- Supplier agent: precursor data requests ----------
  function renderRequests() {
    const { items, meta, base } = state;
    const box = $("#requests");
    box.textContent = "";
    const pre = items.filter((i) => i.kind === "precursor" && i.ef > 0);
    if (!pre.length) { box.textContent = "No purchased precursors with embedded emissions found."; return; }
    pre.forEach((i) => {
      const t = `Subject: Request for CBAM embedded-emissions data for ${i.label}\n\nDear supplier,\n\nWe purchased about ${fmt(i.qty)} ${i.unit} of ${i.label.toLowerCase()} from you during ${meta.period || "the last reporting year"}. Our finished goods (CN ${meta.cn || "7207"}, ${base.product.name.toLowerCase()}) are exported to the EU and fall under CBAM.\n\nPlease share, for your installation: (1) specific direct embedded emissions in tCO2e per tonne, (2) the production route, (3) the reporting period and (4) the verification status. Without these figures we must use the EU default of about ${fmt(i.ef, 2)} tCO2e/t, which makes your material look worse than it is.\n\nRegards,\n${meta.consumer ? meta.consumer.split(",")[0] : "Procurement team"}`;
      const wrap = document.createElement("div");
      const pre = document.createElement("div");
      pre.className = "letter"; pre.textContent = t;
      const b = document.createElement("button");
      b.textContent = "Copy request: " + i.label;
      b.addEventListener("click", () => { navigator.clipboard && navigator.clipboard.writeText(t); b.textContent = "Copied"; });
      wrap.append(pre, b);
      box.appendChild(wrap);
    });
  }

  // ---------- Hindi UI ----------
  const HI = {
    nav1: "1 · दस्तावेज़", nav2: "2 · उत्सर्जन", nav3: "3 · डीकार्बनाइज़", nav5: "4 · वित्त", nav4: "6 · रिपोर्ट",
    eyebrow: "EU CBAM का निश्चित चरण 1 जनवरी 2026 से लागू है",
    h1: "बिजली के बिल से सत्यापित CBAM रिपोर्ट तक, महीनों में नहीं, मिनटों में।",
    lede: "जो भारतीय स्टील, एल्युमिनियम और उर्वरक MSME अपने उत्सर्जन साबित नहीं कर पाते, उन पर EU के दंडात्मक डिफ़ॉल्ट मान लगते हैं। CarbonSetu के एजेंट फ़ैक्टरी के मौजूदा दस्तावेज़ पढ़ते हैं, EU पद्धति से उत्पाद-स्तर उत्सर्जन निकालते हैं, 2034 तक CBAM लागत का अनुमान लगाते हैं और उसे घटाने की सबसे सस्ती योजना बनाते हैं।",
    s1: "1 · दस्तावेज़ जोड़ें", run: "एजेंट चलाएँ", s2: "2 · अंतर्निहित उत्सर्जन और CBAM जोखिम", s3: "3 · डीकार्बनाइज़ेशन योजना",
    s5: "4 · ग्रीन फ़ाइनेंस और भारत CCTS", s4: "5 · CBAM उत्सर्जन विवरण",
  };
  const EN = {};
  document.querySelectorAll("[data-i18n]").forEach((el) => { EN[el.dataset.i18n] = el.textContent; });
  let lang = "en";
  $("#lang").addEventListener("click", () => {
    lang = lang === "en" ? "hi" : "en";
    const d = lang === "hi" ? HI : EN;
    document.querySelectorAll("[data-i18n]").forEach((el) => { if (d[el.dataset.i18n]) el.textContent = d[el.dataset.i18n]; });
    $("#lang").textContent = lang === "hi" ? "English" : "हिंदी";
    document.documentElement.lang = lang;
  });

  // ---------- Scenario controls ----------
  CS.passThrough = 0.6;
  $("#ets").addEventListener("input", (e) => { CS.etsPrice = +e.target.value; $("#etsV").textContent = "€" + e.target.value; if (state) { renderResults(); renderPlan(); renderFinance(); renderReport(); window.dispatchEvent(new CustomEvent("cs:plan")); } });
  $("#pass").addEventListener("input", (e) => { CS.passThrough = +e.target.value / 100; $("#passV").textContent = e.target.value + "%"; if (state) { renderResults(); renderFinance(); renderReport(); window.dispatchEvent(new CustomEvent("cs:plan")); } });

  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
  }

  // ---------- Wiring ----------
  document.querySelectorAll("[data-sample]").forEach((b) => b.addEventListener("click", () => {
    $("#docs").value = CS.samples[b.dataset.sample];
    document.querySelectorAll("[data-sample]").forEach((x) => x.classList.toggle("on", x === b));
    run();
  }));
  $("#run").addEventListener("click", run);
  $("#file").addEventListener("change", async (e) => {
    const texts = await Promise.all([...e.target.files].map((f) => f.text()));
    $("#docs").value = texts.map((t, i) => `=== ${e.target.files[i].name} ===\n${t}`).join("\n\n");
  });
  $("#dlJson").addEventListener("click", () => download("cbam-communication.json", JSON.stringify(state.report, null, 2), "application/json"));
  $("#dlCsv").addEventListener("click", () => {
    const rows = [["source", "quantity", "unit", "factor", "tCO2e", "evidence"], ...state.report.sourceStreams.map((s) => [s.source, s.quantity, s.unit, s.emissionFactor, s.tCO2e, `"${s.evidence.replace(/"/g, "'")}"`])];
    download("cbam-source-streams.csv", rows.map((r) => r.join(",")).join("\n"), "text/csv");
  });
  $("#print").addEventListener("click", () => window.print());

  // Pre-compute hero numbers from the first sample
  const s = parseDocs(CS.samples.ludhiana);
  const b = compute(s.items, s.meta);
  $("#heroSave").textContent = eur(payable(b.product.defaultValue, b.product, 2030, s.meta.exportEU) - payable(b.chargeable, b.product, 2030, s.meta.exportEU));
  $("#heroInt").textContent = fmt(b.chargeable, 2);
  window.__cs = { parseDocs, compute, payable, leverMoney, LEVERS, get state() { return state; } };
})();
