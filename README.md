# CarbonSetu

**CBAM readiness and decarbonisation copilot for Indian MSME exporters.** Built for BUILD 2036 (TiE Global Summit 2026), Climate & Clean Energy frontier.

Since 1 January 2026 the EU Carbon Border Adjustment Mechanism (CBAM) is in its definitive phase. EU importers of steel, aluminium, fertilisers, cement and hydrogen must buy CBAM certificates for the carbon embedded in what they import. When an Indian supplier cannot document its actual emissions, the importer has to use the EU's default values, which carry a mark-up and are far higher than what an efficient Indian plant emits. That cost is pushed back onto the Indian MSME as a lower price or a lost order.

CarbonSetu reads the documents a factory already has (electricity bills, fuel invoices, raw-material and production registers) and turns them into an auditable CBAM emissions communication, a 2026-2034 cost forecast and a costed decarbonisation plan.

## What the prototype does

1. **Ingest.** Paste or upload bills and registers, or load one of three sample factories (induction-furnace billets in Ludhiana, coal-DRI TMT in Raipur, aluminium extrusions in Odisha).
2. **Agent pipeline.** Ten agents (intake, extraction, classification, validation, calculation, compliance, advisor, finance, supplier, report) run in sequence, with a live trace and a data-confidence score.
   - Extraction uses an LLM (`/api/agent`) when `ANTHROPIC_API_KEY` is set and falls back to a deterministic rule engine otherwise. Numbers are always computed by the deterministic engine, so every figure traces to a source line.
   - Validation checks specific power (kWh/t), metallic yield and export vs production.
3. **Embedded emissions.** Direct, precursor and indirect emissions per tonne, following the CBAM methodology (for steel and aluminium only direct and precursor emissions are chargeable; indirect emissions are reported).
4. **CBAM exposure.** Cost to the EU buyer for every year from 2026 to 2034 with default values vs verified actuals, using the free-allocation phase-out schedule.
5. **Decarbonisation planner.** Levers tailored to the inputs (scrap share, low-carbon DRI sourcing, biomass co-firing, fuel switch to PNG, efficiency retrofit, green open access) with intensity, CO2 abated, capex, opex and payback.
6. **Scenario controls.** CBAM certificate price (EUR 50-150/t) and the share of CBAM cost the EU buyer pushes back to the supplier, shown in INR.
7. **Green finance and India CCTS.** The plan becomes a green-loan pack (loan, debt service, debt service cover, eligibility checks), and the same data shows the plant's position under India's Carbon Credit Trading Scheme.
8. **Supplier data requests.** Ready-to-send letters asking DRI, pig-iron and ingot suppliers for installation-level embedded emissions, so precursors stop counting at default values.
9. **Report.** Supplier emissions communication as JSON and CSV with an evidence trail, ready for an accredited verifier.
10. **Hindi UI.** One-click switch of the main interface to Hindi.

## Run locally

No build step. Any static server works:

```bash
npx serve .
```

Engine smoke test:

```bash
npm test
```

## Deploy

Deployed on Vercel as a static site plus one serverless function (`api/agent.js`). Set `ANTHROPIC_API_KEY` in the project to enable LLM extraction.

## Data sources

- IPCC 2006 Guidelines, stationary combustion and carbonate defaults
- CEA CO2 Baseline Database, Indian grid weighted-average emission factor
- Regulation (EU) 2023/956 and Implementing Regulation (EU) 2023/1773 (CBAM methodology)

Default values and free-allocation benchmarks in `factors.js` are illustrative and configurable. Check them against the latest EU publications before using the output in a filing.

## Structure

```
index.html      UI
styles.css      styles
factors.js      emission factors, CN-code parameters, phase-in schedule, sample factories
app.js          agent pipeline, calculation engine, planner, report
api/agent.js    LLM extraction endpoint (optional)
test/           engine smoke test
```

## License

MIT
