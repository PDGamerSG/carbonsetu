// Extraction agent endpoint. When ANTHROPIC_API_KEY is set, an LLM normalises messy
// bills, OCR output and invoices into canonical "label: quantity unit" lines that the
// deterministic calculation engine in the browser can audit. Without a key it returns 501
// and the client falls back to its rule-based parser.

const SYSTEM = `You extract activity data for EU CBAM embedded-emission calculations from Indian factory documents
(electricity bills, fuel invoices, raw-material and production registers, possibly OCR output in English or Hindi).
Return ONLY JSON: {"lines": [string]}. Each line uses one of these canonical forms with the annual quantity:
"Total units consumed (kWh): N", "Rooftop solar generation (kWh): N", "Non-coking coal: N tonnes",
"Furnace oil: N litres", "Diesel HSD: N litres", "LPG: N kg", "Natural gas: N scm", "Pet coke: N tonnes",
"Dolomite consumed: N tonnes", "Graphite electrodes: N tonnes", "Sponge iron consumed: N tonnes",
"Pig iron consumed: N tonnes", "Ferro alloys consumed: N tonnes", "Primary aluminium ingots consumed: N tonnes",
"Scrap consumed: N tonnes", "Consumer: NAME", "Period: TEXT", "Product: NAME, CN XXXX",
"Produced: N tonnes", "Exported to EU: N tonnes".
Convert monthly figures to annual totals. Never invent a quantity that is not in the documents.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(501).json({ error: "LLM extractor not configured" });
  if (req.body && req.body.task === "ask") {
    const q = String(req.body.question || "").slice(0, 600);
    const ctx = JSON.stringify(req.body.context || {}).slice(0, 8000);
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
          model: process.env.CS_MODEL || "claude-sonnet-5-5",
          max_tokens: 400,
          system: "You are CarbonSetu, a CBAM and decarbonisation advisor for an Indian MSME exporter. Answer in under 120 words, plainly, using only the plant data in the context JSON for numbers (EUR for CBAM, INR for capex). If the user writes Hindi or Hinglish, answer in simple Hinglish. Never invent figures that are not in the context.",
          messages: [{ role: "user", content: `Plant data: ${ctx}\n\nQuestion: ${q}` }],
        }),
      });
      if (!r.ok) return res.status(502).json({ error: "upstream " + r.status });
      const j = await r.json();
      return res.status(200).json({ answer: (j.content || []).map((c) => c.text || "").join("").trim() });
    } catch (e) {
      return res.status(502).json({ error: "ask failed" });
    }
  }
  const docs = String((req.body && req.body.docs) || "").slice(0, 60000);
  if (!docs) return res.status(400).json({ error: "docs required" });
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.CS_MODEL || "claude-sonnet-5-5",
        max_tokens: 2000,
        system: SYSTEM,
        messages: [{ role: "user", content: docs }],
      }),
    });
    if (!r.ok) return res.status(502).json({ error: "upstream " + r.status });
    const j = await r.json();
    const text = (j.content || []).map((c) => c.text || "").join("");
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    if (!Array.isArray(json.lines)) throw new Error("bad shape");
    return res.status(200).json({ lines: json.lines.map(String).slice(0, 200) });
  } catch (e) {
    return res.status(502).json({ error: "extraction failed" });
  }
}
