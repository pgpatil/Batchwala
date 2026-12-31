// Product labels: name, veg mark, ingredients (largest first), allergens, net quantity, price, batch number, made and best-before dates,
// and the business with its FSSAI licence. Printed as a sheet of labels (A4 label paper) from a batch or a menu item.
import * as M from "./model.js";
import { H } from "./core.js";
import { printHtml } from "./plan.js";
import { esc, rs, today, addDays, dLong, num } from "./util.js";
import { ui, toast, openSheet } from "./ui.js";

const DIET = { veg: ["#1e8e3e", "Veg"], egg: ["#c98a00", "Contains egg"], nonveg: ["#c5221f", "Non-veg"] };
const SIZES = { large: ["2 across (≈ 99 × 57 mm)", 2], small: ["3 across (≈ 64 × 38 mm)", 3] };
// Best before: the last day it can be sold, counting the day it was made.
const bestBefore = (m, made) => addDays(made, M.shelfLife(m) - 1);
const short = d => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/* nutrition information (FSS Labelling and Display Regulations; the 2026 amendment from 1 Jul 2026 asks for total sugar, salt and
   saturated fat in bold and larger type, and % of the daily value per serve). Values are per 100 g, as tested or calculated. */
export const NUTRI = [["kcal", "Energy", "kcal", 2000], ["protein", "Protein", "g"], ["carbs", "Carbohydrate", "g"], ["sugars", "Total sugars", "g", 0, 1], ["added", "Added sugars", "g", 50, 1], ["fat", "Total fat", "g", 67], ["sat", "Saturated fat", "g", 22, 1], ["trans", "Trans fat", "g", 2], ["sodium", "Sodium", "mg", 2000, 1]];
const nv = v => v === "" || v == null ? null : +v;
const fmt = (v, u) => v == null ? "–" : u === "mg" || u === "kcal" ? String(Math.round(v)) : (Math.round(v * 10) / 10).toString();
export function nutriPanel(m) {
  const n = m.nutri || {}; const rows = NUTRI.filter(([k]) => nv(n[k]) != null); if (!rows.length) return ""; const sv = +n.serve || 0;
  return `<table class="lb-nut"><thead><tr><th>Nutrition</th><th>per 100 g</th>${sv ? `<th>per serve (${fmt(sv, "g")} g)</th><th>% RDA*</th>` : ""}</tr></thead><tbody>${rows.map(([k, l, u, rda, hi]) => { const v = nv(n[k]); const ps = sv ? v * sv / 100 : null;
    return `<tr${hi ? ' class="hi"' : ""}><td>${l} (${u})</td><td>${fmt(v, u)}</td>${sv ? `<td>${fmt(ps, u)}</td><td>${rda ? Math.round(ps / rda * 100) + "%" : ""}</td>` : ""}</tr>`; }).join("")}</tbody></table>${sv ? `<div class="lb-may">*% of the daily value for an adult (2000 kcal) per serve</div>` : ""}`;
}
H.nutriFields = x => { const n = x.nutri || {}; const has = Object.values(n).some(v => v !== "" && v != null);
  return `<details class="nutri" ${has ? "open" : ""}><summary class="f" style="cursor:pointer">Nutrition for the label <small class="mut">(per 100 g · optional)</small></summary>
  <div class="two"><div><label class="f" for="nu_serve">Serve size (g)</label><input class="in" id="nu_serve" inputmode="decimal" value="${esc(n.serve ?? "")}" placeholder="e.g. 50"></div>${NUTRI.map(([k, l, u]) => `<div><label class="f" for="nu_${k}">${l} (${u})</label><input class="in" id="nu_${k}" inputmode="decimal" value="${esc(n[k] ?? "")}"></div>`).join("")}</div>
  <p class="hint">From a lab test or a recipe calculation. Sugars, saturated fat and sodium print in bold, larger type, with % of the daily value per serve, as the labelling rules in force from 1 Jul 2026 ask.</p></details>`; };
H.nutriSync = x => { if (!document.getElementById("nu_serve")) return; const n = {}; ["serve", ...NUTRI.map(r => r[0])].forEach(k => { const v = document.getElementById("nu_" + k).value.trim(); if (v !== "") n[k] = Math.max(0, num(v)); });
  if (Object.keys(n).length) x.nutri = n; else delete x.nutri; };

export function labelHtml(m, { made, batch }) {
  const c = M.config(); const t = M.taxCfg(); const [col, dl] = DIET[m.diet || "veg"]; const alg = M.allergensOf(m); const ingr = M.labelIngredients(m);
  const price = M.total(M.withTax({ items: [{ item: m.name, qty: 1, rate: m.price, menuId: m.id }] }));
  return `<div class="lbl"><div class="lb-top"><span class="lb-mark" style="border-color:${col}" title="${esc(dl)}"><i style="background:${col}"></i></span><b class="lb-name">${esc(m.name)}</b></div>
    ${ingr ? `<div class="lb-ing"><b>Ingredients:</b> ${esc(ingr)}</div>` : ""}
    ${alg.length ? `<div class="lb-alg"><b>Contains: ${esc(alg.join(", "))}</b></div>` : ""}${m.mayContain ? `<div class="lb-may">May contain ${esc(m.mayContain)}</div>` : ""}
    ${nutriPanel(m)}
    <div class="lb-row">${m.netQty ? `<span>Net qty: <b>${esc(m.netQty)}</b></span>` : ""}<span>MRP <b>${rs(price)}</b>${t.on ? " incl. of all taxes" : ""}</span></div>
    <div class="lb-row">${batch ? `<span>Batch <b>${esc(batch)}</b></span>` : ""}<span>Mfd <b>${esc(short(made))}</b></span><span>Best before <b>${esc(short(bestBefore(m, made)))}</b></span></div>
    <div class="lb-biz">${esc(c.business)}${c.address ? " · " + esc(c.address.split("\n").join(", ")) : ""}${c.fssai ? ` · FSSAI Lic. No. ${esc(c.fssai)}` : ""}</div></div>`;
}

// from: { batchId } or { itemId }. One row per item with how many labels to print.
export function labelSheet(from) {
  let rows = [], made = today(), batch = "";
  if (from.batchId) { const b = M.batches().find(x => x.id === from.batchId); if (!b) return; made = b.date; batch = b.no || "";
    rows = b.lines.map(l => ({ m: M.menuByName(l.item), n: Math.max(0, l.qty - l.spoiled) })).filter(r => r.m); }
  else { const m = M.menu().find(x => x.id === from.itemId); if (!m) return; rows = [{ m, n: 1 }]; }
  if (!rows.length) { toast("These items aren’t on the menu any more"); return; }
  const st = { kind: "labels", rows, made, batch, size: "large", from }; st.redraw = () => drawLabels(st); drawLabels(st);
}
function drawLabels(st) {
  const c = M.config(); const missing = st.rows.filter(r => !(r.m.recipe || []).length).map(r => r.m.name);
  openSheet(st, `<div class="sh-head"><h2 class="h">Print labels</h2><button class="x" data-close aria-label="Close">×</button></div>
  <div class="kv">${st.rows.map((r, ix) => `<div style="align-items:center"><span>${esc(r.m.name)}<small class="mut" style="display:block">best before ${esc(dLong(bestBefore(r.m, st.made)))}</small></span><input class="in" data-lbn="${ix}" inputmode="numeric" value="${r.n}" style="max-width:90px" aria-label="Labels for ${esc(r.m.name)}"></div>`).join("")}</div>
  <div class="two"><div><label class="f" for="lbMade">Made on</label><input class="in" id="lbMade" type="date" value="${esc(st.made)}"></div><div><label class="f" for="lbBatch">Batch no.</label><input class="in" id="lbBatch" value="${esc(st.batch)}" placeholder="Optional"></div></div>
  <label class="f">Label size</label><div class="chips">${Object.entries(SIZES).map(([k, [l]]) => `<button class="chip" data-lbsize="${k}" aria-pressed="${st.size === k}">${l}</button>`).join("")}</div>
  ${!c.fssai ? `<p class="hint">Add your FSSAI licence number in Business settings to print it on labels.</p>` : ""}${missing.length ? `<p class="hint">No BOM yet for ${esc(missing.join(", "))}, so no ingredients or allergens will print for ${missing.length > 1 ? "them" : "it"}.</p>` : ""}
  <label class="f">Preview</label><div class="lblprev">${labelHtml(st.rows[0].m, st)}</div>
  <button class="btn btn-primary" data-lbprint>Print ${st.rows.reduce((s, r) => s + r.n, 0)} labels</button>`);
}
const syncLabels = st => { st.rows.forEach((r, ix) => { const el = document.querySelector(`[data-lbn="${ix}"]`); if (el) r.n = Math.max(0, Math.min(500, Math.round(num(el.value)))); });
  const d = document.getElementById("lbMade"); if (d && d.value) st.made = d.value; const b = document.getElementById("lbBatch"); if (b) st.batch = b.value.trim(); };
H.click.push(T => {
  const lb = T.closest("[data-labels]"); if (lb) { const [k, id] = lb.dataset.labels.split(":"); labelSheet(k === "batch" ? { batchId: id } : { itemId: id }); return true; }
  const st = ui.sheet; if (!st || st.kind !== "labels") return false;
  const sz = T.closest("[data-lbsize]"); if (sz) { syncLabels(st); st.size = sz.dataset.lbsize; drawLabels(st); return true; }
  if (T.closest("[data-lbprint]")) { syncLabels(st); const all = st.rows.flatMap(r => Array.from({ length: r.n }, () => labelHtml(r.m, st))); if (!all.length) { toast("Enter how many labels"); return true; }
    printHtml(`Labels ${st.batch || dLong(st.made)}`, `<div class="lblsheet c${SIZES[st.size][1]}">${all.join("")}</div>`, true); return true; }
  return false;
});
H.change.push(T => { const st = ui.sheet; if (!st || st.kind !== "labels" || !(T.id === "lbMade" || T.dataset.lbn != null)) return false; syncLabels(st); drawLabels(st); return true; });
