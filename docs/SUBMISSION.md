# BUILD 2036 submission fields

## Challenges
Climate & Clean Energy

## Prototype Brief
CarbonSetu is a ten-agent AI copilot that helps Indian MSME exporters of steel, aluminium and fertilisers handle the EU Carbon Border Adjustment Mechanism (CBAM), in its definitive phase since 1 Jan 2026. Exporters who cannot prove their emissions are charged on punitive EU default values. CarbonSetu reads the documents a factory already has (power bills, fuel invoices, production registers), then extracts, validates and calculates product-level embedded emissions with the EU method. It forecasts the CBAM cost for 2026-2034 (defaults vs verified actuals), plans the cheapest decarbonisation levers with Indian capex and payback, turns the plan into a bankable green-loan pack, shows the plant's position under India's CCTS, drafts data requests to precursor suppliers and writes a verifier-ready report in JSON/CSV. Hindi UI. Sample Ludhiana unit: 0.70 vs 2.40 tCO2/t default, 71% lower obligation, about EUR 1.15M a year saved.

## What is the tech stack being used in your solution?
Frontend: HTML5, CSS, vanilla JavaScript, hand-built SVG charts (no build step, about 41 KB). Backend: Vercel serverless function (Node.js, ES modules) at /api/agent. AI: Anthropic Claude (Messages API) extracts activity data from bills into a fixed JSON schema, with a deterministic rule-based parser as fallback. All numbers come from a deterministic JavaScript calculation engine, so every figure is auditable. Data: IPCC 2006 emission factors, CEA CO2 Baseline Database (Indian grid), EU CBAM Regulation 2023/956 and Implementing Regulation 2023/1773 methodology, free-allocation phase-out 2026-2034. DevOps: GitHub, Vercel CI/CD, Namecheap DNS for the custom domain, Node test for the engine. Planned: OCR for scanned bills, Bhashini for Indic voice notes, PostgreSQL, WhatsApp Business API.

## GitHub Public Repository Link
https://github.com/PDGamerSG/carbonsetu

## Demo Video Link
https://carbonsetu.pallabdas.me/demo.mp4

## Deployed Link (If any)
https://carbonsetu.pallabdas.me

## Upload your Solution Deck/PPT
docs/CarbonSetu_Build2036_Deck.pdf
