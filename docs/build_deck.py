"""Fill the BUILD 2036 prototype submission template with CarbonSetu content."""
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

SRC, OUT, SHOTS = sys.argv[1], sys.argv[2], sys.argv[3]
LIVE = sys.argv[4] if len(sys.argv) > 4 else "https://carbonsetu-mocha.vercel.app"
ALT = sys.argv[5] if len(sys.argv) > 5 else ""
REPO = "https://github.com/PDGamerSG/carbonsetu"

RED = RGBColor(0xD7, 0x14, 0x1A)
FOREST = RGBColor(0x0F, 0x3D, 0x2E)
LEAF = RGBColor(0x2F, 0x7D, 0x5B)
TINT = RGBColor(0xEC, 0xF4, 0xEF)
REDTINT = RGBColor(0xFD, 0xEC, 0xEC)
SAFFRON = RGBColor(0xF5, 0xA5, 0x24)
INK = RGBColor(0x1F, 0x29, 0x33)
MUTED = RGBColor(0x5B, 0x6B, 0x63)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BODY = "Arial"

prs = Presentation(SRC)
S = list(prs.slides)


def set_title(slide, text, size=None):
    box = [s for s in slide.shapes if s.has_text_frame][0]
    tf = box.text_frame
    p0 = tf.paragraphs[0]
    for p in tf.paragraphs[1:]:
        p._p.getparent().remove(p._p)
    runs = p0.runs
    runs[0].text = text
    for r in runs[1:]:
        r._r.getparent().remove(r._r)
    if size:
        runs[0].font.size = Pt(size)
    runs[0].font.bold = True
    runs[0].font.color.rgb = INK
    box.height = Inches(0.45)
    box.width = Inches(9.3)
    box.top = Inches(0.92)
    box.left = Inches(0.34)
    return box


def text(slide, x, y, w, h, parts, size=12, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, font=BODY, spacing=None):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = Inches(0.04)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = anchor
    if isinstance(parts, str):
        parts = [parts]
    first = True
    for para in parts:
        p = tf.paragraphs[0] if first else tf.add_paragraph()
        first = False
        p.alignment = align
        if spacing:
            p.space_after = Pt(spacing)
        segs = para if isinstance(para, list) else [(para, {})]
        for seg in segs:
            if isinstance(seg, str):
                seg = (seg, {})
            t, o = seg
            r = p.add_run()
            r.text = t
            f = r.font
            f.name = o.get("font", font)
            f.size = Pt(o.get("size", size))
            f.bold = o.get("bold", bold)
            f.italic = o.get("italic", False)
            f.color.rgb = o.get("color", color)
    return tb


def box(slide, x, y, w, h, fill=TINT, shape=MSO_SHAPE.ROUNDED_RECTANGLE, line=None, radius=0.08):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    if line:
        s.line.color.rgb = line
        s.line.width = Pt(1)
    else:
        s.line.fill.background()
    s.shadow.inherit = False
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = radius
    s.text_frame.text = ""
    return s


def badge(slide, x, y, label, fill=FOREST, d=0.36, size=12):
    c = box(slide, x, y, d, d, fill=fill, shape=MSO_SHAPE.OVAL)
    tf = c.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = label
    r.font.size = Pt(size)
    r.font.bold = True
    r.font.name = BODY
    r.font.color.rgb = WHITE
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    return c


def arrow(slide, x, y, w=0.28, h=0.22, fill=LEAF):
    a = box(slide, x, y, w, h, fill=fill, shape=MSO_SHAPE.RIGHT_ARROW)
    return a


def pic(slide, path, x, y, w=None, h=None, border=True):
    kw = {}
    if w: kw["width"] = Inches(w)
    if h: kw["height"] = Inches(h)
    p = slide.shapes.add_picture(path, Inches(x), Inches(y), **kw)
    if border:
        p.line.color.rgb = RGBColor(0xD5, 0xDE, 0xD9)
        p.line.width = Pt(0.75)
    return p


def crop_pic(slide, path, x, y, w, h, crop_top=0.0, crop_bottom=0.0):
    p = pic(slide, path, x, y, w=w, h=h)
    p.crop_top = crop_top
    p.crop_bottom = crop_bottom
    return p


# ---------------- Slide 1: cover ----------------
s = S[0]
for sh in s.shapes:
    if not sh.has_text_frame:
        continue
    t = sh.text_frame.text
    r0 = sh.text_frame.paragraphs[0].runs
    if t.startswith("Team Name"):
        r0[0].text = "Team Name : CarbonSetu"
    elif t.startswith("Team Leader"):
        r0[0].text = "Team Leader Name : Pallab Das"
    elif t.startswith("Problem"):
        r0[0].text = "Problem Statement : CBAM compliance and decarbonisation for Indian MSME exporters"
    for r in r0[1:]:
        r.text = ""

# ---------------- Slide 2: brief ----------------
s = S[1]
set_title(s, "Brief about the Prototype")
text(s, 0.4, 1.42, 4.95, 0.5, [[("CarbonSetu", {"bold": True, "size": 20, "color": FOREST}), ("  ·  Climate & Clean Energy", {"size": 12, "color": MUTED})]])
text(s, 0.4, 1.9, 4.95, 2.2, [
    "Since 1 January 2026 the EU charges a carbon price on imported steel, aluminium, fertilisers and cement (CBAM). An exporter that cannot prove its emissions is billed on the EU's default values, which carry a penalty mark-up.",
    "CarbonSetu is a ten-agent copilot that reads the documents an MSME already has (power bills, fuel invoices, production registers), computes product-level embedded emissions with the EU method, forecasts the CBAM bill to 2034, plans the cheapest cuts, turns them into a bankable green-loan pack and writes a verifier-ready report.",
], size=11, spacing=6)
pic(s, f"{SHOTS}/01-hero.png", 5.55, 1.45, w=4.05)
for i, (big, small) in enumerate([("71%", "lower CBAM obligation than EU default (Ludhiana billets unit)"), ("€1.15M", "CBAM cost avoided per year for one 30,000 t/yr MSME"), ("~10 s", "from raw bills to a sealed CBAM report, 10 agents")]):
    x = 0.4 + i * 3.08
    box(s, x, 4.22, 2.92, 0.98, fill=TINT)
    text(s, x + 0.12, 4.26, 2.7, 0.42, big, size=20, bold=True, color=FOREST)
    text(s, x + 0.12, 4.66, 2.7, 0.5, small, size=9.5, color=MUTED)

# ---------------- Slide 3: opportunity ----------------
s = S[2]
set_title(s, "Opportunity: why CarbonSetu, why now")
cols = [
    ("How is it different?", RED, REDTINT, [
        "Today: consultants charge lakhs per report and take months; carbon platforms are built for EU importers or large corporates.",
        "CarbonSetu starts from documents MSMEs already have, not from data they don't.",
        "LLM only reads documents. Every number comes from an auditable, deterministic engine with a source line.",
    ]),
    ("How does it solve the problem?", FOREST, TINT, [
        "Agents extract, classify (CN code, scope), validate and calculate embedded emissions per tonne.",
        "Shows the gap between default values and verified actuals in € per year, 2026–2034.",
        "Recommends and costs levers: scrap share, low-carbon DRI, PNG, efficiency, green open access.",
    ]),
    ("USP", SAFFRON, RGBColor(0xFE, 0xF4, 0xE2), [
        "Compliance and decarbonisation in one flow: the report that saves money today also plans the cuts that save more by 2030.",
        "Built for Indian clusters: Indian grid factor, Indian fuels and tariffs, ₹ capex and payback.",
        "Output is a supplier-to-importer data package an EU buyer and a verifier can use as is.",
    ]),
]
for i, (head, c, tint, pts) in enumerate(cols):
    x = 0.4 + i * 3.1
    box(s, x, 1.45, 2.95, 3.0, fill=tint)
    badge(s, x + 0.15, 1.6, str(i + 1), fill=c, d=0.34)
    text(s, x + 0.58, 1.6, 2.3, 0.4, head, size=12, bold=True, color=INK, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.15, 2.07, 2.68, 2.35, pts, size=9.5, color=INK, spacing=5)
box(s, 0.4, 4.56, 9.2, 0.66, fill=FOREST)
text(s, 0.55, 4.6, 8.95, 0.6, [[("Market: ", {"bold": True, "color": SAFFRON}), ("India's iron, steel and aluminium exports to the EU run to several billion US$ a year, much of it from MSME clusters such as Ludhiana, Mandi Gobindgarh, Raipur and Jamshedpur. Free allocation drops to 51.5% by 2030 and to zero by 2034, so the bill on default values grows every year.", {"color": WHITE})]], size=10, anchor=MSO_ANCHOR.MIDDLE)

# ---------------- Slide 4: features ----------------
s = S[3]
set_title(s, "Features offered by the solution")
feats = [
    ("Live agent network", "Ten agents orchestrated, each step visible in a live graph and trace."),
    ("Claude bill extraction", "Reads bills, invoices and registers into line items; rule fallback offline."),
    ("Validation + confidence", "kWh/t, metallic yield and export checks, scored as data confidence."),
    ("CBAM calculation engine", "Direct, precursor and indirect tCO₂e/t by CN code with source trail."),
    ("2026–2034 cost forecast", "Defaults vs actuals vs plan, with price and pass-back sliders."),
    ("Decarbonisation planner", "Six plant-specific levers: CO₂ abated, ₹ capex, opex, payback."),
    ("Green-loan pack + CCTS", "Loan, debt cover and eligibility; India carbon-credit position."),
    ("Monte Carlo assurance", "1,000 runs over factor and data uncertainty; P5–P95 band."),
    ("Digital carbon passport", "Report sealed with a SHA-256 fingerprint anyone can verify."),
    ("Supplier data requests", "Letters asking DRI, pig-iron and ingot suppliers for actuals."),
    ("Cluster intelligence", "36 plants, 6 clusters: €25M/yr avoidable, for associations and banks."),
    ("Copilot chat, Hindi UI", "Claude answers from the plant's own numbers, English or Hinglish."),
]
for i, (h, d) in enumerate(feats):
    col, row = i % 3, i // 3
    x, y = 0.4 + col * 3.1, 1.42 + row * 0.96
    box(s, x, y, 2.95, 0.88, fill=TINT)
    badge(s, x + 0.1, y + 0.1, str(i + 1), fill=FOREST if i % 2 == 0 else LEAF, d=0.28, size=10)
    text(s, x + 0.45, y + 0.07, 2.45, 0.32, h, size=10.5, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.1, y + 0.42, 2.78, 0.45, d, size=8.5, color=INK)

# ---------------- Slide 5: process flow ----------------
s = S[4]
set_title(s, "Process flow: the agent pipeline")
steps = [("Upload", "bills, invoices, registers"), ("Intake", "split into documents"), ("Extract", "LLM or rules"), ("Classify", "CN code, CBAM scope"), ("Validate", "kWh/t, yield, exports"), ("Calculate", "tCO₂e per tonne"), ("Forecast", "€ 2026–2034"), ("Advise", "levers, loan pack, CCTS"), ("Report", "JSON/CSV, supplier letters")]
bw, gap = 0.86, 0.17
for i, (h, d) in enumerate(steps):
    x = 0.4 + i * (bw + gap)
    fill = FOREST if i not in (0, 8) else SAFFRON
    b = box(s, x, 1.55, bw, 1.05, fill=fill)
    text(s, x, 1.6, bw, 0.32, h, size=10.5, bold=True, color=WHITE if fill == FOREST else INK, align=PP_ALIGN.CENTER)
    text(s, x + 0.03, 1.92, bw - 0.06, 0.65, d, size=8, color=WHITE if fill == FOREST else INK, align=PP_ALIGN.CENTER)
    if i < len(steps) - 1:
        arrow(s, x + bw + 0.005, 1.97, w=0.16, h=0.2)
text(s, 0.4, 2.8, 9.2, 0.3, "Who uses it", size=12, bold=True)
users = [
    ("MSME owner", "Uploads documents, sees the CBAM gap in €, picks levers that pay back fastest."),
    ("EU importer", "Receives verified actuals instead of default values; pays fewer CBAM certificates."),
    ("Accredited verifier", "Audits every figure against its evidence line; less time per site visit."),
    ("Bank / association", "Uses the green-loan pack and cluster view to lend and plan across a whole cluster."),
]
for i, (h, d) in enumerate(users):
    x = 0.4 + i * 2.32
    box(s, x, 3.15, 2.2, 1.95, fill=TINT)
    text(s, x + 0.12, 3.25, 1.98, 0.32, h, size=11, bold=True, color=FOREST)
    text(s, x + 0.12, 3.6, 1.98, 1.45, d, size=9.5)

# ---------------- Slide 6: wireframes ----------------
s = S[5]
set_title(s, "User journey in the working prototype")
crop_pic(s, f"{SHOTS}/09-network-live.png", 0.4, 1.5, 4.5, 2.81)
crop_pic(s, f"{SHOTS}/04-planner.png", 5.1, 1.5, 4.5, 2.81)
text(s, 0.4, 4.4, 4.5, 0.8, [[("Live agent network. ", {"bold": True}), ("Ten agents light up as they read, check and compute; the trace logs every step.", {})]], size=10)
text(s, 5.1, 4.4, 4.5, 0.8, [[("3 · Decarbonisation planner. ", {"bold": True}), ("Six levers; intensity −45%, 19,110 tCO₂ a year abated, payback under a year for the sample unit.", {})]], size=10)

# ---------------- Slide 7: architecture ----------------
s = S[6]
set_title(s, "Architecture of the proposed solution")
def layer(y, h, title, fill, items, item_fill=WHITE, tcolor=WHITE):
    box(s, 0.4, y, 9.2, h, fill=fill)
    text(s, 0.52, y + 0.05, 1.55, h - 0.1, title, size=10.5, bold=True, color=tcolor, anchor=MSO_ANCHOR.MIDDLE)
    n = len(items)
    iw = (9.2 - 1.85 - 0.1 * n) / n
    for i, it in enumerate(items):
        x = 2.05 + i * (iw + 0.1)
        box(s, x, y + 0.1, iw, h - 0.2, fill=item_fill)
        text(s, x + 0.05, y + 0.1, iw - 0.1, h - 0.2, it, size=8.5, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
layer(1.45, 0.72, "Channels", FOREST, ["Web app, Hindi UI", "Copilot chat (Claude)", "File upload: text, CSV, OCR", "Planned: WhatsApp + voice"])
layer(2.25, 0.86, "Agent layer", LEAF, ["Intake", "Extraction\n(Claude API)", "Classify\n+ Validate", "Calculate", "Compliance\nforecast", "Advisor\n+ Finance", "Supplier\n+ Report"])
layer(3.19, 0.72, "Knowledge", RGBColor(0x3E, 0x5C, 0x50), ["IPCC 2006 fuel factors", "CEA grid factor (India)", "EU CBAM method + CN params", "Indian tariffs and capex"])
layer(3.99, 0.72, "Outputs", SAFFRON, ["CBAM report + SHA-256 passport", "€ forecast + Monte Carlo band", "Costed plan + green-loan pack", "CCTS, supplier letters, cluster view"], tcolor=INK)
text(s, 0.4, 4.8, 9.2, 0.42, "Hosting: Vercel (static front end + Node.js serverless function), custom domain. The LLM never produces a number on its own: it normalises documents, and the deterministic engine calculates.", size=9, color=MUTED)

# ---------------- Slide 8: technologies ----------------
s = S[7]
set_title(s, "Technologies used in the solution")
tech = [
    ("Front end", "HTML5, CSS, vanilla JavaScript; hand-built SVG for the live agent network, charts and cluster map; Web Crypto SHA-256 for the passport."),
    ("Back end", "Vercel serverless function in Node.js (ES modules): one endpoint for extraction, one task for the copilot."),
    ("AI", "Anthropic Claude via the Messages API: bill extraction into a fixed schema and a copilot grounded in the plant's own numbers."),
    ("Calculation engine", "Deterministic JavaScript: CBAM method by CN code, 2026–2034 phase-out, levers, green-loan, CCTS and 1,000-run Monte Carlo."),
    ("Data", "IPCC 2006 emission factors, CEA CO₂ baseline database, Regulation (EU) 2023/956 and Implementing Regulation 2023/1773."),
    ("DevOps", "GitHub, Vercel CI/CD, Namecheap DNS custom domain, Node test for the engine, browser end-to-end checks."),
]
for i, (h, d) in enumerate(tech):
    col, row = i % 2, i // 2
    x, y = 0.4 + col * 4.65, 1.48 + row * 1.26
    box(s, x, y, 4.5, 1.12, fill=TINT)
    text(s, x + 0.15, y + 0.1, 4.2, 0.3, h, size=11.5, bold=True, color=FOREST)
    text(s, x + 0.15, y + 0.42, 4.2, 0.68, d, size=9.5)

# ---------------- Slide 9: cost ----------------
s = S[8]
set_title(s, "Estimated implementation cost")
rows = [("Item", "Year 1 estimate"), ("Cloud hosting, database, storage", "₹1.5 lakh"), ("LLM document extraction (≈₹4 per document, 1 lakh docs)", "₹4 lakh"), ("OCR + Indic speech (WhatsApp channel)", "₹3 lakh"), ("Pilot with 25 MSMEs in 2 clusters (field onboarding)", "₹8 lakh"), ("Verifier partnership + methodology review", "₹6 lakh"), ("Team (2 engineers, 1 carbon analyst, 12 months)", "₹36 lakh"), ("Total", "≈ ₹58.5 lakh")]
tb = s.shapes.add_table(len(rows), 2, Inches(0.4), Inches(1.48), Inches(5.6), Inches(3.4)).table
tb.columns[0].width = Inches(4.2)
tb.columns[1].width = Inches(1.4)
for r, (a, b) in enumerate(rows):
    for c, v in enumerate((a, b)):
        cell = tb.cell(r, c)
        cell.text = v
        para = cell.text_frame.paragraphs[0]
        para.alignment = PP_ALIGN.RIGHT if c == 1 else PP_ALIGN.LEFT
        f = para.runs[0].font
        f.size = Pt(9.5)
        f.name = BODY
        f.bold = r in (0, len(rows) - 1)
        f.color.rgb = WHITE if r == 0 else INK
        cell.fill.solid()
        cell.fill.fore_color.rgb = FOREST if r == 0 else (TINT if r == len(rows) - 1 else WHITE)
        cell.margin_top = cell.margin_bottom = Inches(0.04)
box(s, 6.2, 1.48, 3.4, 3.4, fill=FOREST)
text(s, 6.35, 1.6, 3.1, 3.2, [
    [("Business model", {"bold": True, "size": 13, "color": SAFFRON})],
    [("₹4,999 / month", {"bold": True, "size": 18, "color": WHITE})],
    [("per installation, vs ₹5–15 lakh for a consultant-led CBAM report.", {"size": 9.5, "color": WHITE})],
    [("Unit economics", {"bold": True, "size": 11, "color": SAFFRON})],
    [("One customer saves its EU buyer about €1.1M a year in our sample. Price is under 0.1% of that.", {"size": 9.5, "color": WHITE})],
    [("Channels: TiE chapters, steel-cluster associations, export councils (EEPC), banks offering green loans.", {"size": 9.5, "color": WHITE})],
], spacing=6)

# ---------------- Slide 10: snapshots ----------------
s = S[9]
set_title(s, "Snapshots of the prototype")
crop_pic(s, f"{SHOTS}/10-assurance.png", 0.4, 1.45, 4.5, 2.81)
crop_pic(s, f"{SHOTS}/11-cluster.png", 5.1, 1.45, 4.5, 2.81)
text(s, 0.4, 4.35, 4.5, 0.85, [[("Assurance & carbon passport. ", {"bold": True}), ("1,000 Monte Carlo runs: 0.52–0.91 t/t at 90%, still 62% under the EU default; SHA-256 sealed passport.", {})]], size=10)
text(s, 5.1, 4.35, 4.5, 0.85, [[("Cluster intelligence. ", {"bold": True}), ("36 plants in 6 clusters: 3.05 lakh t to the EU, €25.1M a year of CBAM cost avoidable with verified data.", {})]], size=10)

# ---------------- Slide 11: performance ----------------
s = S[10]
set_title(s, "Prototype performance and benchmarking")
rows = [("Sample factory (from bills)", "CN", "Actual t/t", "EU default", "Gap", "€ saved / yr"),
        ("Induction-furnace billets, Ludhiana", "7207", "0.70", "2.40", "−71%", "1,145,772"),
        ("Coal-DRI TMT bars, Raipur", "7214", "2.25", "2.65", "−15%", "182,113"),
        ("Aluminium extrusions, Odisha", "7604", "2.24", "3.10", "−28%", "226,618")]
tb = s.shapes.add_table(len(rows), 6, Inches(0.4), Inches(1.48), Inches(9.2), Inches(1.5)).table
widths = [3.3, 0.7, 1.15, 1.15, 1.0, 1.9]
for c, w in enumerate(widths):
    tb.columns[c].width = Inches(w)
for r, row in enumerate(rows):
    for c, v in enumerate(row):
        cell = tb.cell(r, c)
        cell.text = v
        para = cell.text_frame.paragraphs[0]
        para.alignment = PP_ALIGN.LEFT if c == 0 else PP_ALIGN.RIGHT
        f = para.runs[0].font
        f.size = Pt(9.5)
        f.name = BODY
        f.bold = r == 0
        f.color.rgb = WHITE if r == 0 else INK
        cell.fill.solid()
        cell.fill.fore_color.rgb = FOREST if r == 0 else WHITE
stats = [("62%", "headroom to EU default even at P95 of 1,000 Monte Carlo runs"), ("100%", "of figures traceable to a source line and factor"), ("€25.1M", "avoidable CBAM cost a year across 36 simulated cluster plants"), ("~10 s", "bills to sealed report, 10 agents incl. Claude extraction")]
for i, (big, small) in enumerate(stats):
    x = 0.4 + i * 2.32
    box(s, x, 3.2, 2.2, 1.2, fill=TINT)
    text(s, x + 0.12, 3.28, 2.0, 0.45, big, size=20, bold=True, color=FOREST)
    text(s, x + 0.12, 3.75, 2.0, 0.6, small, size=9.5, color=MUTED)
text(s, 0.4, 4.55, 9.2, 0.65, "Savings are the CBAM cost the EU importer avoids by using verified actuals instead of default values, at €75/t, for the tonnes each plant ships to the EU. Default values and benchmarks in the prototype are illustrative and configurable per the latest EU publication.", size=9, color=MUTED)

# ---------------- Slide 12: future ----------------
s = S[11]
set_title(s, "Future development")
road = [("Dec 2026", "Pilot with 10 MSMEs in the Ludhiana and Mandi Gobindgarh steel clusters"),
        ("Q1 2027", "WhatsApp channel: photo of a bill or a Hindi/Punjabi voice note in, report out"),
        ("Q2 2027", "Verifier workflow and export to the EU CBAM Registry format; first verified reports"),
        ("Q3 2027", "Green finance: banks and SIDBI use the costed plan to lend for decarbonisation"),
        ("2028", "India CCTS intensity reporting, cement and fertiliser, more export markets (UK CBAM)"),
        ("2036", "Every Indian export ships with a verified digital carbon passport")]
for i, (when, what) in enumerate(road):
    col, row = i % 3, i // 3
    x, y = 0.4 + col * 3.1, 1.5 + row * 1.85
    box(s, x, y, 2.95, 1.7, fill=FOREST if i == 5 else TINT)
    text(s, x + 0.15, y + 0.12, 2.7, 0.4, when, size=15, bold=True, color=SAFFRON if i == 5 else FOREST)
    text(s, x + 0.15, y + 0.58, 2.7, 1.05, what, size=10, color=WHITE if i == 5 else INK)

# ---------------- Slide 13: links ----------------
s = S[12]
set_title(s, "GitHub & Demo video URL")
links = [("GitHub repository", REPO), ("Live prototype", LIVE)]
if ALT:
    links.append(("Live prototype (mirror)", ALT))
links.append(("Demo video", LIVE.rstrip("/") + "/demo.mp4"))
for i, (h, u) in enumerate(links):
    y = 1.55 + i * 0.85
    box(s, 0.4, y, 9.2, 0.7, fill=TINT)
    text(s, 0.6, y, 2.6, 0.7, h, size=12, bold=True, color=FOREST, anchor=MSO_ANCHOR.MIDDLE)
    tb = text(s, 3.2, y, 6.3, 0.7, u, size=12, color=LEAF, anchor=MSO_ANCHOR.MIDDLE)
    tb.text_frame.paragraphs[0].runs[0].hyperlink.address = u

# ---------------- Slide 14: hackathon fit ----------------
s = S[13]
set_title(s, "Fit with BUILD 2036")
fit = [("Climate & Clean Energy", "Cuts real tonnes: 19,110 tCO₂ a year at one sample plant, by making the cheapest abatement visible and financeable."),
       ("Manufacturing Renaissance", "Keeps Indian MSME metal exports competitive in the EU as CBAM reaches full cost by 2034."),
       ("Rise of New India", "Built for Tier-2 industrial clusters, Indian data, ₹ costs and India's CCTS; Hindi interface today, Indic voice next."),
       ("Applied AI & agents", "Ten cooperating agents plus a Claude copilot: an LLM where language is messy, a deterministic engine where money is at stake.")]
for i, (h, d) in enumerate(fit):
    col, row = i % 2, i // 2
    x, y = 0.4 + col * 4.65, 1.48 + row * 1.42
    box(s, x, y, 4.5, 1.28, fill=TINT)
    badge(s, x + 0.15, y + 0.14, str(i + 1), fill=FOREST if i % 2 == 0 else LEAF, d=0.32, size=11)
    text(s, x + 0.56, y + 0.12, 3.8, 0.36, h, size=12, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(s, x + 0.15, y + 0.55, 4.2, 0.72, d, size=9.5)
box(s, 0.4, 4.4, 9.2, 0.8, fill=FOREST)
text(s, 0.55, 4.42, 8.95, 0.76, [[("Why it wins in 2036: ", {"bold": True, "color": SAFFRON}), ("carbon will be priced into trade the way tariffs are today. The firms that can prove their numbers will keep their buyers. CarbonSetu gives India's MSMEs that proof from the paperwork they already have.", {"color": WHITE})]], size=10.5, anchor=MSO_ANCHOR.MIDDLE)

prs.save(OUT)
print("saved", OUT)
