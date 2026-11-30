// Smoke test for the calculation engine: loads factors.js and app.js in a minimal DOM shim.
import { readFileSync } from "node:fs";
import vm from "node:vm";
const el = () => ({ addEventListener() {}, classList: { remove() {}, toggle() {} }, set textContent(v) {}, set innerHTML(v) {}, querySelectorAll: () => [], appendChild() {}, scrollIntoView() {} });
const ctx = { window: {}, document: { querySelector: el, querySelectorAll: () => [], createElement: el }, console, setTimeout };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(readFileSync(new URL("../factors.js", import.meta.url), "utf8"), ctx);
vm.runInContext(readFileSync(new URL("../app.js", import.meta.url), "utf8"), ctx);
const { parseDocs, compute, payable } = ctx.__cs;
for (const [name, text] of Object.entries(ctx.CS.samples)) {
  const { items, meta } = parseDocs(text);
  const r = compute(items, meta);
  const p = r.product;
  const save = payable(p.defaultValue, p, 2030, meta.exportEU) - payable(r.chargeable, p, 2030, meta.exportEU);
  console.log(name.padEnd(9), "CN", meta.cn, "items", items.length, "direct", r.direct.toFixed(3), "prec", r.precursor.toFixed(3), "indirect", r.indirect.toFixed(3), "chargeable", r.chargeable.toFixed(3), "2030 saving EUR", Math.round(save));
  if (!meta.produced || !meta.exportEU || !(r.chargeable > 0)) { console.error("FAIL", name); process.exit(1); }
}
console.log("ok");
