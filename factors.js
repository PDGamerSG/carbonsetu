// Emission factors, CBAM parameters and sample factories.
// Sources: IPCC 2006 Guidelines (stationary combustion defaults), CEA CO2 Baseline Database
// (Indian grid weighted average), EU CBAM Regulation (EU) 2023/956 and Implementing
// Regulation (EU) 2023/1773. Default values and benchmarks below are illustrative and
// configurable; check the latest EU publication before filing.

window.CS = {
  gridEF: 0.716, // tCO2 per MWh, Indian grid weighted average (CEA)
  etsPrice: 75,  // EUR per tCO2, EU ETS reference price used for CBAM certificates
  inrPerEur: 96,
  cctsCut: 0.045,  // illustrative two-year intensity reduction target under India CCTS
  cctsPrice: 1500, // illustrative INR per Carbon Credit Certificate (tCO2e)

  // Each rule maps a document line to a quantity. Order matters: precursors before fuels,
  // so "coal-based DRI" is read as a precursor and not as coal.
  rules: [
    { id: "dri",       kind: "precursor", label: "Sponge iron / DRI (coal-based)", re: /(sponge iron|\bdri\b)/i, unit: "t", ef: 2.90, src: "CBAM default-style precursor value, coal DRI (illustrative)" },
    { id: "pigiron",   kind: "precursor", label: "Pig iron", re: /pig iron/i, unit: "t", ef: 1.90, src: "Precursor, BF route (illustrative)" },
    { id: "ferro",     kind: "precursor", label: "Ferro-alloys", re: /ferro.?alloy|ferro.?manganese|silico.?manganese/i, unit: "t", ef: 3.00, src: "Precursor, ferro-alloys (illustrative)" },
    { id: "alingot",   kind: "precursor", label: "Primary aluminium ingots", re: /(primary )?alumin(i)?um ingot/i, unit: "t", ef: 1.80, src: "Precursor, direct smelter emissions (anode + PFC, illustrative)" },
    { id: "scrap",     kind: "precursor", label: "Scrap (zero precursor emissions)", re: /scrap/i, unit: "t", ef: 0, src: "CBAM: scrap carries no embedded emissions" },
    { id: "solar",     kind: "re",        label: "Renewable electricity (solar / open access)", re: /(solar|renewable|open access|green power)/i, unit: "MWh", ef: 0, src: "Zero-emission supply" },
    { id: "elec",      kind: "elec",      label: "Grid electricity", re: /(kwh|mwh|units consumed|electricity)/i, unit: "MWh", ef: 0.716, src: "CEA CO2 baseline database, grid weighted average" },
    { id: "electrode", kind: "process",   label: "Graphite electrodes", re: /electrode/i, unit: "t", ef: 3.66, src: "Carbon content 100%, 44/12" },
    { id: "dolomite",  kind: "process",   label: "Dolomite / limestone (calcination)", re: /(dolomite|limestone)/i, unit: "t", ef: 0.477, src: "IPCC 2006, carbonate decomposition" },
    { id: "petcoke",   kind: "fuel",      label: "Petroleum coke", re: /pet.?coke/i, unit: "t", ef: 3.17, src: "IPCC 2006: 97.5 tCO2/TJ x 32.5 GJ/t" },
    { id: "coal",      kind: "fuel",      label: "Non-coking coal", re: /coal/i, unit: "t", ef: 1.55, src: "IPCC 2006 x Indian G10-G11 coal NCV" },
    { id: "fo",        kind: "fuel",      label: "Furnace oil", re: /(furnace oil|\bfo\b|fuel oil)/i, unit: "kL", ef: 3.00, src: "IPCC 2006 residual fuel oil" },
    { id: "diesel",    kind: "fuel",      label: "Diesel (HSD)", re: /(diesel|\bhsd\b)/i, unit: "kL", ef: 2.68, src: "IPCC 2006 gas/diesel oil" },
    { id: "lpg",       kind: "fuel",      label: "LPG", re: /\blpg\b/i, unit: "t", ef: 2.98, src: "IPCC 2006 LPG" },
    { id: "ng",        kind: "fuel",      label: "Natural gas / PNG", re: /(natural gas|\bpng\b|\bscm\b)/i, unit: "kscm", ef: 2.10, src: "IPCC 2006: 56.1 tCO2/TJ" },
  ],

  // CN-code level parameters. defaultValue = EU default incl. mark-up (illustrative);
  // benchmark = free-allocation benchmark used for the CBAM adjustment (illustrative).
  products: {
    "7207": { name: "Semi-finished steel (billets, blooms)", sector: "steel", defaultValue: 2.40, benchmark: 0.30 },
    "7214": { name: "Steel bars and rods (TMT)", sector: "steel", defaultValue: 2.65, benchmark: 1.33 },
    "7208": { name: "Hot-rolled flat steel", sector: "steel", defaultValue: 2.55, benchmark: 1.33 },
    "7604": { name: "Aluminium bars, rods and profiles", sector: "aluminium", defaultValue: 3.10, benchmark: 1.46 },
    "7601": { name: "Unwrought aluminium", sector: "aluminium", defaultValue: 3.00, benchmark: 1.46 },
    "3102": { name: "Nitrogen fertilisers", sector: "fertiliser", defaultValue: 3.20, benchmark: 1.57 },
  },

  // Share of the CBAM obligation not covered by free-allocation adjustment, per year.
  phaseIn: { 2026: 0.025, 2027: 0.05, 2028: 0.10, 2029: 0.225, 2030: 0.485, 2031: 0.61, 2032: 0.735, 2033: 0.86, 2034: 1.0 },

  samples: {
    ludhiana: `=== PSPCL ELECTRICITY BILL (LS Industrial, annual summary) ===
Consumer: Shree Ganesh Alloys Pvt Ltd, Focal Point Phase VIII, Ludhiana, Punjab
Billing period: Apr 2025 - Mar 2026
Total units consumed (kWh): 21,450,000
Contract demand: 7,500 kVA   Average tariff: Rs 7.95 per kWh

=== FUEL PURCHASE INVOICES ===
Furnace oil (ladle and tundish heating): 120,000 litres
Diesel HSD for DG sets and forklifts: 38,000 litres
LPG for ladle preheating: 52,000 kg

=== RAW MATERIAL CONSUMPTION REGISTER ===
Steel scrap HMS 1&2 consumed: 26,800 tonnes
Sponge iron (coal-based DRI) consumed: 5,900 tonnes
Pig iron consumed: 1,100 tonnes
Ferro alloys (SiMn, FeMn) consumed: 420 tonnes

=== PRODUCTION REGISTER ===
Product: MS billets 100x100, CN 7207 11
Billets produced: 30,000 tonnes
Billets exported to EU (Germany, Italy): 9,000 tonnes`,

    raipur: `=== CSPDCL HT ELECTRICITY BILL (annual) ===
Consumer: Mahamaya Ispat Ltd, Siltara Industrial Area, Raipur, Chhattisgarh
Period: Apr 2025 - Mar 2026
Total units consumed (kWh): 48,000,000

=== COAL LINKAGE AND E-AUCTION INVOICES ===
Non-coking coal G11 received for DRI kilns: 72,000 tonnes
Dolomite consumed in kilns: 3,000 tonnes

=== FUEL INVOICES ===
Furnace oil for reheating furnace: 900,000 litres
HSD diesel: 60,000 litres

=== RAW MATERIAL REGISTER ===
Pig iron purchased and consumed: 4,000 tonnes
Steel scrap consumed: 9,000 tonnes

=== PRODUCTION REGISTER ===
Product: TMT bars Fe500D, CN 7214 20
TMT bars produced: 55,000 tonnes
Exported to EU (Spain, Belgium): 6,000 tonnes`,

    angul: `=== TPCODL HT ELECTRICITY BILL (annual) ===
Consumer: Kalinga Extrusions Pvt Ltd, Angul, Odisha
Period: Apr 2025 - Mar 2026
Total units consumed (kWh): 9,600,000
Rooftop solar generation (kWh): 1,200,000

=== GAIL PNG INVOICES ===
Natural gas for billet heaters and ageing ovens: 3,100,000 scm

=== FUEL INVOICES ===
Diesel HSD: 25,000 litres

=== RAW MATERIAL REGISTER ===
Primary aluminium ingots (6063 billets) consumed: 12,500 tonnes
Aluminium scrap remelted: 2,000 tonnes

=== PRODUCTION REGISTER ===
Product: Aluminium extrusion profiles, CN 7604 29
Extrusions produced: 13,000 tonnes
Exported to EU (Netherlands, France): 3,500 tonnes`,
  },
};
