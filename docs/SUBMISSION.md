# BUILD 2036 submission fields

## Challenges
Climate & Clean Energy

## Prototype Brief
CarbonSetu is an agentic AI copilot that helps Indian MSME exporters of steel, aluminium and fertilisers comply with the EU Carbon Border Adjustment Mechanism (CBAM), in its definitive phase since 1 Jan 2026. Exporters who cannot prove their embedded emissions are charged on punitive EU default values. CarbonSetu reads the documents a factory already has (power bills, fuel invoices, raw-material and production registers). Eight agents extract, classify (CN code, scope), validate and calculate product-level embedded emissions with the EU method. It forecasts the CBAM cost for 2026-2034 on default values vs verified actuals, plans the cheapest decarbonisation levers with Indian capex and payback, and writes a verifier-ready supplier emissions report (JSON/CSV) where every figure traces to a source line. Sample Ludhiana billet unit: 0.70 vs 2.40 tCO2/t default, 71% lower obligation, about EUR 1.15M a year saved for its EU buyer.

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
