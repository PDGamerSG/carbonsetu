# BUILD 2036 submission fields

## Challenges
Climate & Clean Energy

## Prototype Brief
CarbonSetu is a ten-agent AI copilot that helps Indian MSME exporters of steel, aluminium and fertilisers handle the EU CBAM carbon border tax, live since 1 Jan 2026. Exporters who cannot prove their emissions are charged on punitive EU default values. Claude reads the documents a factory already has (power bills, fuel invoices, production registers); a deterministic engine validates and calculates embedded emissions per the EU method, forecasts CBAM cost to 2034, and plans the cheapest cuts with Indian capex and payback. It builds a bankable green-loan pack, shows the India CCTS position, runs 1,000 Monte Carlo simulations for assurance, seals a SHA-256 digital carbon passport, drafts supplier data requests and maps 36 plants across 6 clusters. A copilot answers in English or Hinglish. Sample Ludhiana unit: 0.70 vs 2.40 tCO2/t default, 71% lower obligation, about EUR 1.15M a year saved.

## What is the tech stack being used in your solution?
Frontend: HTML5, CSS, vanilla JavaScript, hand-built SVG (live agent network, charts, cluster bubble map), Web Crypto SHA-256 for the carbon passport. Backend: Vercel serverless function (Node.js, ES modules). AI: Anthropic Claude (Messages API) for bill extraction into a fixed schema and for the copilot chat, grounded in the plant's own numbers; deterministic rule parser as fallback. Engine: deterministic JavaScript CBAM calculator, 2026-2034 phase-out forecast, lever planner, Monte Carlo uncertainty (1,000 runs), green-loan and India CCTS models. Data: IPCC 2006 factors, CEA CO2 Baseline Database, EU CBAM Regulation 2023/956 and Implementing Regulation 2023/1773. DevOps: GitHub, Vercel CI/CD, Namecheap DNS custom domain, Node engine test. Planned: OCR, Bhashini Indic voice, WhatsApp Business API, PostgreSQL.

## GitHub Public Repository Link
https://github.com/PDGamerSG/carbonsetu

## Demo Video Link
https://carbonsetu.pallabdas.me/demo.mp4

## Deployed Link (If any)
https://carbonsetu.pallabdas.me

## Upload your Solution Deck/PPT
docs/CarbonSetu_Build2036_Deck.pdf
