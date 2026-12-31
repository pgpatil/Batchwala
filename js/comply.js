// Keeping up with the rules: a check of menu tax rates against the GST rates in force from 22 Sep 2025, restaurant service billing
// (5% without input tax credit), delivery apps with what they charge, customer data under the Digital Personal Data Protection Act
// (privacy notice, keeping data only as long as set, erasing a customer, a breach log), and food recalls traced to the customers told.
import * as ev from "./events.js";
import * as sync from "./sync.js";
import * as M from "./model.js";
import * as R from "./roles.js";
import { S, A, V, H, band, clean } from "./core.js";
import { esc, rs, num, uid, today, addDays, dLong, ICON, waHref } from "./util.js";
import { ui, toast, openSheet, closeSheet, yesNo } from "./ui.js";

const boss = () => R.isAdmin() || R.role() === "management";
const me = () => (R.me() || {}).id || "";
const who = id => (ev.get("members", id) || {}).name || "";
async function saveConfig(patch) { const { _at, _by, ...c } = ev.get("config", "app") || { id: "app" }; await ev.put("config", { ...c, id: "app", ...patch }); sync.soon(); }

/* ---------- GST rates (GST 2.0, from 22 Sep 2025) ---------- */
export const GST2_FROM = "2025-09-22";
// Suggested rate from the item's HSN and name. A guide to check with your accountant, not a ruling.
const NIL = /\b(khakhra|pizza (base|bread)|chapati|chapatti|roti|phulka)\b/;
const BREAD = /\b(bread|pav|loaf)\b/, NOT_PLAIN = /garlic|cheese|stick|toast|sweet|fruit|cake|banana|choc|stuffed|masala|butter|cream|raisin|bun/;
const BAKED = /cake|pastr|brownie|cookie|biscuit|muffin|tart\b|croissant|puff|rusk|donut|doughnut|waffle|macaron|bun\b|danish|\bpie\b|swiss roll|toast|garlic bread|bread/;
export function gstSuggest(m) {
  const n = String(m.name || "").toLowerCase(), h = String(m.hsn || "").replace(/\s/g, "");
  if (NIL.test(n)) return { rate: 0, hsn: "1905", why: "Khakhra, pizza bread, chapati and roti are nil from 22 Sep 2025" };
  if (BREAD.test(n) && !NOT_PLAIN.test(n)) return { rate: 0, hsn: "1905", why: "Plain bread is nil" };
  if (/^1905/.test(h) || (!h && BAKED.test(n) && !/ice ?cream|gelato|kulfi/.test(n))) return { rate: 5, hsn: "1905", why: "Cakes, pastries, biscuits and other bakers’ wares (HSN 1905): 18% → 5%" };
  if (/^1806/.test(h) || /chocolate|truffle/.test(n)) return { rate: 5, hsn: "1806", why: "Chocolate (HSN 1806): 18% → 5%" };
  if (/^2105/.test(h) || /ice ?cream|gelato|kulfi/.test(n)) return { rate: 5, hsn: "2105", why: "Ice cream (HSN 2105): 18% → 5%" };
  if (/^2106/.test(h) || /namkeen|bhujia|chivda|mixture/.test(n)) return { rate: 5, hsn: "2106", why: "Namkeen and similar (HSN 2106): 12% → 5%" };
  return null;
}
const rateOf = m => m.taxPct != null && m.taxPct !== "" ? +m.taxPct : +M.taxCfg().rate || 0;
export const gstMismatches = () => M.menuActive().map(m => ({ m, s: gstSuggest(m), now: rateOf(m) })).filter(x => x.s && x.s.rate !== x.now);

function gstSheet() {
  const t = M.taxCfg(); const r = M.restCfg(); const rows = gstMismatches(); const unmatched = M.menuActive().filter(m => !gstSuggest(m)).length;
  // Bills since the change that still carried an old rate on a line now suggested lower.
  const since = M.orders(false).filter(o => o.date >= GST2_FROM && o.items.some(i => { const m = M.menuByName(i.item); const s = m && gstSuggest(m); return s && +i.taxPct > s.rate; }));
  openSheet({ kind: "gstCheck", redraw: gstSheet }, `<div class="sh-head"><h2 class="h">GST & restaurant service</h2><button class="x" data-close aria-label="Close">×</button></div>
  ${!t.on ? `<p class="hint">Tax on bills is off (Business settings). These checks matter once it’s on.</p>` : ""}
  <label class="f">Menu rates against GST from 22 Sep 2025</label>
  ${rows.length ? `<div class="card tablecard" style="margin:0"><table class="reg"><thead><tr><th></th><th>Item</th><th class="r">Now</th><th class="r">Suggested</th><th>Why</th></tr></thead><tbody>${rows.map(x => `<tr><td><input type="checkbox" data-gstitem="${esc(x.m.id)}" checked aria-label="Change ${esc(x.m.name)}"></td><td>${esc(x.m.name)}${x.m.hsn ? ` <small class="mut">${esc(x.m.hsn)}</small>` : ""}</td><td class="r">${x.now}%</td><td class="r"><b>${x.s.rate}%</b></td><td><small>${esc(x.s.why)}</small></td></tr>`).join("")}</tbody></table></div>
    ${R.can("menu.edit") || R.isAdmin() ? `<button class="btn btn-primary" data-gstapply>Set the ticked items</button>` : ""}` : `<p class="hint"><b>Every matched item already has the suggested rate.</b></p>`}
  <p class="hint">Matched by HSN and item name; ${unmatched} item${unmatched === 1 ? "" : "s"} didn’t match a rule, so check ${unmatched === 1 ? "it" : "them"} yourself. Setting a rate also fills a blank HSN. Each bill line keeps the rate it was sold at, so old bills don’t change. ${+t.rate === 18 ? "<b>Your default rate is 18%;</b> most bakery goods are now 5%." : ""} These are suggestions from the published rate changes: confirm with your accountant.</p>
  ${since.length ? `<p class="hint"><b class="due">${since.length} bill${since.length === 1 ? "" : "s"} since 22 Sep 2025 charged more than the suggested rate.</b> Talk to your accountant about credit notes or refunds.</p>` : ""}
  <label class="f" style="display:flex;align-items:center;gap:12px;margin-top:18px">Bill as restaurant service <button class="swt" role="switch" aria-checked="${!!r.on}" data-restsw aria-label="Restaurant service" ${R.isAdmin() ? "" : "disabled"}></button></label>
  ${r.on && R.isAdmin() ? `<div class="chips"><button class="chip" data-restscope="dinein" aria-pressed="${r.scope !== "all"}">Dine-in only</button><button class="chip" data-restscope="all" aria-pressed="${r.scope === "all"}">Dine-in and takeaway</button></div>
    <div class="two"><div><label class="f" for="rsRate">${esc(t.name)} %</label><input class="in" id="rsRate" inputmode="decimal" value="${esc(r.rate)}"></div><div><label class="f" for="rsSac">SAC</label><input class="in" id="rsSac" value="${esc(r.sac)}"></div></div>
    <button class="btn btn-ghost" data-restsave>Save rate and SAC</button>` : ""}
  <p class="hint">A standalone restaurant or café charges ${esc(t.name)} at 5% on food it serves, without input tax credit (SAC 996331). Bills then show the SAC and that note, the HSN summary lists them as restaurant service, and the Tally day book posts them to their own sales ledger. Food sold to take away as packed goods is usually a sale of goods at the item’s own rate. Food ordered through a delivery app: the app charges and pays this tax itself. A restaurant in a hotel with rooms of ₹7,500 or more a night charges 18% with credit, which isn’t covered here.</p>`);
}

/* ---------- delivery apps ---------- */
const APP_IDEAS = ["ONDC", "Magicpin", "Ownly", "Own website", "Uber Eats"];
function appsSheet() {
  const st = ui.sheet && ui.sheet.kind === "appsEdit" ? ui.sheet : { kind: "appsEdit", list: JSON.parse(JSON.stringify(M.apps())) }; st.redraw = appsSheet;
  const used = new Set(M.orders().map(o => o.channel));
  openSheet(st, `<div class="sh-head"><h2 class="h">Delivery apps</h2><button class="x" data-close aria-label="Close">×</button></div>
  <p class="hint" style="margin-top:-4px">Each app shows at the counter as an order type. What it keeps per order (commission on the value before tax, a fixed fee, ${esc(M.taxCfg().name || "GST")} on those) gives the net per channel in Sales & profit.</p>
  ${st.list.map((a, ix) => `<div class="card pad" style="margin:8px 0"><div class="two"><div><label class="f" for="apN${ix}">Name</label><input class="in" id="apN${ix}" data-apfld="${ix}:name" value="${esc(a.name)}"></div><div><label class="f" for="apC${ix}">Commission %</label><input class="in" id="apC${ix}" data-apfld="${ix}:commission" inputmode="decimal" value="${esc(a.commission ?? "")}" placeholder="e.g. 22"></div></div>
    <div class="two"><div><label class="f" for="apF${ix}">Fixed fee per order ₹</label><input class="in" id="apF${ix}" data-apfld="${ix}:fee" inputmode="decimal" value="${esc(a.fee ?? "")}" placeholder="0"></div><div><label class="f" for="apG${ix}">${esc(M.taxCfg().name || "GST")} on fees %</label><input class="in" id="apG${ix}" data-apfld="${ix}:gst" inputmode="decimal" value="${esc(a.gst ?? 18)}"></div></div>
    <div class="chips" style="margin-top:8px"><button class="chip" data-apoff="${ix}" aria-pressed="${!a.off}">${a.off ? "Hidden at the counter" : "Shown at the counter"}</button>${!used.has(a.id) ? `<button class="chip" data-aprm="${ix}">Remove</button>` : ""}</div></div>`).join("")}
  <label class="f" for="apNew">Add an app</label><div class="two"><input class="in" id="apNew" placeholder="e.g. ONDC"><button class="btn btn-ghost" style="margin:0;height:48px" data-apadd>Add</button></div>
  <div class="chips" style="margin-top:6px">${APP_IDEAS.filter(n => !st.list.some(a => a.name.toLowerCase() === n.toLowerCase())).map(n => `<button class="chip" data-apidea="${esc(n)}">${esc(n)}</button>`).join("")}</div>
  <button class="btn btn-primary" data-apsave>Save</button>
  <p class="hint">An app with orders can be hidden but not removed, so old orders keep its name.</p>`);
}
const syncApps = st => document.querySelectorAll("[data-apfld]").forEach(el => { const [ix, k] = el.dataset.apfld.split(":"); const a = st.list[+ix]; if (!a) return; a[k] = k === "name" ? el.value.trim() : el.value.trim() === "" ? "" : Math.max(0, num(el.value)); });

/* ---------- customer data and privacy ---------- */
const DEF_NOTICE = "Hi {name}, {business} keeps your name, phone, address and order history to take and deliver your orders and keep your account. With your OK we also use your birthday and anniversary to send wishes, and send you offers on WhatsApp. You can ask us to stop or to delete your details at any time by replying to this number. Thank you!";
export const privacyCfg = () => ({ notice: DEF_NOTICE, retainMonths: "", ...(M.config().privacy || {}) });
export const noticeText = c => privacyCfg().notice.replace(/\{name\}/g, (c.customer || "").split(" ")[0]).replace(/\{business\}/g, M.config().business || "");
// Customers with nothing owed and no order for longer than the time set: their details are due to be erased.
export function staleCustomers() { const m = +privacyCfg().retainMonths; if (!m) return []; const cut = addDays(today(), -Math.round(m * 30.4));
  return M.customers().filter(c => c.last && c.last < cut && c.balance <= 0 && !c.credit && c.customer !== "Erased customer"); }
const PERSONAL = ["orders", "quotes", "standing", "complaints", "creturns"];
// Erasing keeps the bills (the law asks for them) but takes the person off them: name, flat, phone and notes go; amounts and items stay.
export async function eraseCustomer(key) {
  let n = 0; const [name, flat] = key.split("|"); const nf = flat ? `${name} · ${flat.toLowerCase()}` : name; const low = v => String(v || "").trim().toLowerCase();
  const orderIds = new Set(ev.all("orders").filter(o => M.ckey(o) === key).map(o => o.id));
  // Complaints are typed by hand: matched by their order, or by the name when they have none. Their text stays as the food-safety record.
  const mine = (kind, r) => M.ckey({ customer: r.customer || "", flat: r.flat || "" }) === key || (kind === "complaints" && (orderIds.has(r.orderId) || (!r.orderId && [name, nf].includes(low(r.customer)))));
  for (const kind of PERSONAL) for (const r of ev.all(kind)) { if (!mine(kind, r)) continue;
    const x = { ...clean(r), customer: "Erased customer", flat: "", phone: "", erasedAt: today() }; if ("notes" in x) x.notes = ""; if ("address" in x) x.address = ""; if (kind === "standing") x.paused = true;
    await ev.put(kind, x); n++; }
  // Payments and credit carry the customer's key (their name and flat); crates lent out carry their name.
  const nk = M.ckey({ customer: "Erased customer", flat: "" });
  for (const p of ev.all("payments")) if (p.customerKey === key || orderIds.has(p.orderId)) { await ev.put("payments", { ...clean(p), customerKey: nk, ...("customer" in p ? { customer: "Erased customer" } : {}), ...("flat" in p ? { flat: "" } : {}) }); n++; }
  for (const l of ev.all("lends")) if ([name, nf].includes(low(l.party))) { await ev.put("lends", { ...clean(l), party: "Erased customer", note: "" }); n++;
    for (const mv of ev.all("moves").filter(x => x.ref === l.id)) await ev.put("moves", { ...clean(mv), note: (mv.note || "").replace(l.party, "Erased customer") }); }
  for (const rc of ev.all("recalls")) if ((rc.people || []).some(p => orderIds.has(p.orderId))) { await ev.put("recalls", { ...clean(rc), people: rc.people.map(p => orderIds.has(p.orderId) ? { ...p, customer: "Erased customer", phone: "" } : p) }); n++; }
  if (ev.get("custs", key)) await ev.del("custs", key);
  await ev.put("erasures", { id: uid("er"), date: today(), records: n, by: me() }); sync.soon(); return n;
}
const BREACH_FIELDS = [["noticed", "Noticed on", "datetime-local"], ["what", "What happened", "text"], ["data", "Whose data and what (names, phones…)", "text"], ["people", "People affected", "number"], ["toldPeople", "Told the people affected on", "date"], ["toldBoard", "Told the Data Protection Board on", "date"], ["report", "Detailed report to the Board sent on", "date"], ["action", "What you did to stop it and prevent it", "text"]];
export const breaches = () => ev.all("breaches").sort((a, b) => (a.noticed || "") < (b.noticed || "") ? 1 : -1);
const reportDue = b => b.noticed ? new Date(new Date(b.noticed).getTime() + 72 * 3600e3) : null;
function privacySheet() {
  const p = privacyCfg(); const stale = staleCustomers(); const bs = breaches(); const all = M.customers().filter(c => c.customer !== "Erased customer");
  const agreed = all.filter(c => M.consentOf(c.key) && !M.consentOf(c.key).withdrawnAt).length, withdrawn = all.filter(c => (M.consentOf(c.key) || {}).withdrawnAt).length;
  openSheet({ kind: "privacy", redraw: privacySheet }, `<div class="sh-head"><h2 class="h">Customer data & privacy</h2><button class="x" data-close aria-label="Close">×</button></div>
  <p class="hint" style="margin-top:-4px">Under the Digital Personal Data Protection Act and its 2025 Rules, a business that keeps customers’ details tells them what it keeps and why, asks before using them for anything more than their orders, keeps them only as long as needed, erases them on request, and reports a breach. The main duties apply from about May 2027.</p>
  <div class="kpis" style="padding:0"><div class="kpi"><b>${agreed}</b><span>consent recorded</span></div><div class="kpi"><b>${all.length - agreed - withdrawn}</b><span>not recorded yet</span></div><div class="kpi"><b>${withdrawn}</b><span>withdrew</span></div></div>
  <label class="f" for="pvNotice">Privacy notice <small class="mut">({name}, {business} · sent from a customer’s Details)</small></label><textarea class="in" id="pvNotice" rows="5">${esc(p.notice)}</textarea>
  <label class="f" for="pvKeep">Erase customers with no order for this many months <small class="mut">(blank = keep · nothing owed or held)</small></label><input class="in" id="pvKeep" inputmode="numeric" value="${esc(p.retainMonths)}" placeholder="e.g. 36">
  <button class="btn btn-ghost" data-pvsave>Save notice and period</button>
  ${stale.length ? `<p class="hint"><b class="due">${stale.length} customer${stale.length === 1 ? "" : "s"}</b> past that period: ${esc(stale.slice(0, 6).map(c => c.customer).join(", "))}${stale.length > 6 ? "…" : ""}</p>${R.isAdmin() ? `<button class="btn btn-danger" data-pverase>Erase ${stale.length} customer${stale.length === 1 ? "" : "s"}</button>` : ""}` : ""}
  <label class="f" style="margin-top:18px">Data breaches</label>
  ${bs.length ? `<div class="kv">${bs.map(b => { const due = reportDue(b); const late = !b.report && due && due < new Date(); return `<div style="align-items:center"><span><b>${esc(b.what || "Breach")}</b><small class="mut" style="display:block">${esc(b.noticed ? new Date(b.noticed).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "")}${b.people ? ` · ${esc(b.people)} people` : ""} · ${b.report ? "report sent " + esc(dLong(b.report)) : due ? `${late ? "<b class=\"due\">report overdue</b>" : "report due by " + esc(due.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }))}` : ""}</small></span><button class="btn btn-ghost" style="margin:0;height:38px" data-brk="${esc(b.id)}">Open</button></div>`; }).join("")}</div>` : `<p class="hint">None recorded.</p>`}
  <button class="btn btn-ghost" data-brk="">Record a breach</button>
  <p class="hint">A lost or stolen phone with the app on it, a shared Drive folder opened to the wrong person, or a leaked customer list are breaches. Tell the people affected and the Data Protection Board without delay, and send the Board a detailed report within 72 hours.</p>`);
}
function breachSheet(id) {
  const b = (id && ev.get("breaches", id)) || {};
  openSheet({ kind: "breach", id: id || "" }, `<div class="sh-head"><h2 class="h">${id ? "Breach" : "Record a breach"}</h2><button class="x" data-close aria-label="Close">×</button></div>
  ${BREACH_FIELDS.map(([k, l, t]) => `<label class="f" for="br_${k}">${l}</label>${t === "text" ? `<textarea class="in" id="br_${k}" rows="2">${esc(b[k] || "")}</textarea>` : `<input class="in" id="br_${k}" type="${t}" value="${esc(b[k] || "")}"${t === "number" ? ' inputmode="numeric"' : ""}>`}`).join("")}
  <button class="btn btn-primary" data-brsave>Save</button>`);
}

/* ---------- recalls ---------- */
// A recall starts from a trace (GRN, batch) or by hand: the customers who may have the product, each marked once told,
// how much came back, when FoSCoS was told, and what was done. Class I is a serious health risk; II and III lesser.
export const recalls = () => ev.all("recalls").sort((a, b) => (!!a.closedAt - !!b.closedAt) || (a.date < b.date ? 1 : -1));
H.recallOpen = () => ev.all("recalls").filter(r => !r.closedAt).length;
const recallMsg = (r, c) => `Hi ${(c.customer || "").split(" ")[0]}, this is ${M.config().business}. As a precaution we are recalling ${r.what}${c.orderNo ? ` (your order ${c.orderNo} on ${dLong(c.date)})` : ""}${r.reason ? ` because ${r.reason}` : ""}. Please don’t eat it; we will replace it or refund you. Sorry for the trouble, and please reply here with any questions.`;
H.startRecall = seed => recallSheet("", seed);
function recallSheet(id, seed) {
  const r = id ? ev.get("recalls", id) : { what: seed ? seed.what : "", ref: seed ? seed.ref : "", reason: "", cls: "II", date: today(), people: seed ? seed.people : [], told: {}, back: "", foscos: "", action: "" };
  const st = { kind: "recall", id: id || "", x: JSON.parse(JSON.stringify(r)) }; st.redraw = () => drawRecall(st); drawRecall(st);
}
function drawRecall(st) {
  const r = st.x; const told = r.people.filter(p => r.told[p.key]).length;
  openSheet(st, `<div class="sh-head"><h2 class="h">${st.id ? esc(r.no || "Recall") : "New recall"}</h2><button class="x" data-close aria-label="Close">×</button></div>
  <label class="f" for="rcWhat">What is recalled</label><input class="in" id="rcWhat" value="${esc(r.what)}" placeholder="e.g. Chocolate cake, batch #214">
  <label class="f" for="rcWhy">Why</label><input class="in" id="rcWhy" value="${esc(r.reason)}" placeholder="e.g. flour lot found contaminated">
  <label class="f">Class</label><div class="chips">${[["I", "I · serious health risk"], ["II", "II · may cause harm"], ["III", "III · unlikely to harm"]].map(([k, l]) => `<button class="chip" data-rccls="${k}" aria-pressed="${r.cls === k}">${l}</button>`).join("")}</div>
  <label class="f">Customers to tell · ${told} of ${r.people.length} told</label>
  ${r.people.length ? `<div class="kv">${r.people.map(p => `<div style="align-items:center"><span><b>${esc(p.customer)}</b><small class="mut" style="display:block">${p.orderNo ? `order ${esc(p.orderNo)} · ${esc(dLong(p.date))}` : ""}${p.phone && R.can("phone") ? ` · ${esc(p.phone)}` : ""}</small></span><span style="display:flex;gap:6px">${p.phone && R.can("phone") ? `<a class="btn btn-wa" style="margin:0;height:38px" href="${esc(waHref(p.phone, recallMsg(r, p)))}" target="_blank" rel="noopener">${ICON.wa}Tell</a>` : ""}<button class="chip" data-rctold="${esc(p.key)}" aria-pressed="${!!r.told[p.key]}">${r.told[p.key] ? "Told ✓" : "Mark told"}</button></span></div>`).join("")}</div>` : `<p class="hint">No customers listed. Start a recall from a GRN’s or batch’s Trace to list everyone who may have it.</p>`}
  <div class="two"><div><label class="f" for="rcBack">Quantity recovered</label><input class="in" id="rcBack" value="${esc(r.back)}" placeholder="e.g. 14 pcs"></div><div><label class="f" for="rcFos">Reported on FoSCoS on</label><input class="in" id="rcFos" type="date" value="${esc(r.foscos)}"></div></div>
  <label class="f" for="rcAct">What was done <small class="mut">(needed to close)</small></label><textarea class="in" id="rcAct" rows="2" placeholder="Stock destroyed, supplier told, refunds given…">${esc(r.action)}</textarea>
  <button class="btn btn-primary" data-rcsave>Save</button>${st.id && !r.closedAt ? `<button class="btn btn-ok" data-rcclose>Close the recall</button>` : ""}
  <p class="hint">FoSCoS has a Food Recall section for reporting a recall to FSSAI. Keep the stock you get back apart until it’s destroyed or returned.</p>`);
}
const syncRecall = st => { const g = id => (document.getElementById(id) || {}).value; const r = st.x; r.what = (g("rcWhat") || "").trim(); r.reason = (g("rcWhy") || "").trim(); r.back = (g("rcBack") || "").trim(); r.foscos = g("rcFos") || ""; r.action = (g("rcAct") || "").trim(); };
async function saveRecall(st, close) {
  syncRecall(st); const r = st.x; if (!r.what) { toast("What is being recalled?"); return false; } if (close && !r.action) { toast("Write what was done before closing"); return false; }
  const id = st.id || uid("rc"); const no = r.no || `RC-${ev.all("recalls").length + 1}`;
  await ev.put("recalls", { ...r, id, no, by: r.by || me(), ...(close ? { closedAt: today(), closedBy: me() } : {}) }); sync.soon(); st.id = id; r.no = no; return true;
}
V.recalls = () => {
  const all = recalls(); const open = all.filter(r => !r.closedAt);
  let h = band("Recalls", `<button class="pillbtn" data-rcnew>${ICON.plus}New</button>`, `<div class="stats"><div class="st"><b class="${open.length ? "due" : ""}">${open.length}</b><span>open</span></div><div class="st"><b>${all.length}</b><span>in all</span></div></div>`);
  if (!all.length) return h + `<div class="empty"><strong>No recalls</strong>If a material or batch turns out unsafe, open its Trace (from the GRN or batch) and tap Start a recall: everyone who may have it is listed here to tell, with a message ready.</div>`;
  return h + `<div class="card tablecard"><table class="reg"><thead><tr><th>No.</th><th>Date</th><th>What</th><th>Class</th><th class="r">Told</th><th>Status</th></tr></thead><tbody>${all.map(r => `<tr data-rc="${esc(r.id)}" tabindex="0"><td>${esc(r.no)}</td><td data-v="${esc(r.date)}">${esc(dLong(r.date))}</td><td>${esc(r.what)}${r.reason ? ` <small class="mut">${esc(r.reason)}</small>` : ""}</td><td>${esc(r.cls)}</td><td class="r">${r.people.filter(p => r.told[p.key]).length}/${r.people.length}</td><td>${r.closedAt ? `<span class="tag t-paid">Closed ${esc(dLong(r.closedAt))}</span>` : `<span class="tag t-due">Open</span>`}</td></tr>`).join("")}</tbody></table></div>`;
};

/* ---------- actions and events ---------- */
A.gstCheck = gstSheet; A.deliveryApps = () => { if (ui.sheet && ui.sheet.kind === "appsEdit") ui.sheet = null; appsSheet(); }; A.privacy = privacySheet;
// On a customer's page: consent at a glance and, for the admin, erasing them.
H.custExtras = c => { const k = M.consentOf(c.key); const line = !k ? "Consent not recorded" : k.withdrawnAt ? `Consent withdrawn ${dLong(k.withdrawnAt)}` : `Consent: orders${k.greet ? ", wishes" : ""}${k.offers ? ", offers" : ""} · ${dLong(k.at)}`;
  return `<p class="hint">${esc(line)}</p>${c.phone && R.can("phone") ? `<a class="btn btn-ghost" href="${esc(waHref(c.phone, noticeText(c)))}" target="_blank" rel="noopener">${ICON.wa}Send the privacy notice</a>` : ""}${R.isAdmin() && c.customer !== "Erased customer" ? `<button class="btn btn-danger" data-custerase="${esc(c.key)}">Erase this customer’s details</button>` : ""}`; };
H.click.push(async T => {
  const st = ui.sheet;
  if (st && st.kind === "gstCheck") {
    if (T.closest("[data-gstapply]")) { const ids = [...document.querySelectorAll("[data-gstitem]:checked")].map(x => x.dataset.gstitem); let n = 0;
      for (const id of ids) { const m = ev.get("menu", id); const s = m && gstSuggest(m); if (!s) continue; await ev.put("menu", { ...clean(m), taxPct: s.rate, hsn: m.hsn || s.hsn }); n++; }
      sync.soon(); toast(n ? `Rates set for ${n} item${n > 1 ? "s" : ""}` : "Tick the items to change"); gstSheet(); return true; }
    if (T.closest("[data-restsw],[data-restscope],[data-restsave]") && !R.isAdmin()) { toast("Only the admin can change this"); return true; }
    if (T.closest("[data-restsw]")) { const r = M.restCfg(); await saveConfig({ tax: { ...M.taxCfg(), rest: { ...r, on: !r.on } } }); gstSheet(); return true; }
    const sc = T.closest("[data-restscope]"); if (sc) { await saveConfig({ tax: { ...M.taxCfg(), rest: { ...M.restCfg(), scope: sc.dataset.restscope } } }); gstSheet(); return true; }
    if (T.closest("[data-restsave]")) { const rate = num(document.getElementById("rsRate").value); const sac = document.getElementById("rsSac").value.trim() || "996331";
      await saveConfig({ tax: { ...M.taxCfg(), rest: { ...M.restCfg(), rate: rate >= 0 ? rate : 5, sac } } }); toast("Saved"); gstSheet(); return true; }
  }
  if (st && st.kind === "appsEdit") {
    const add = name => { name = name.trim(); if (!name) { toast("Name the app"); return; } if (st.list.some(a => a.name.toLowerCase() === name.toLowerCase())) { toast("Already there"); return; }
      st.list.push({ id: "app_" + name.toLowerCase().replace(/[^a-z0-9]+/g, "") + "_" + Math.random().toString(36).slice(2, 5), name, commission: "", fee: "", gst: 18 }); appsSheet(); };
    if (T.closest("[data-apadd]")) { syncApps(st); add(document.getElementById("apNew").value); return true; }
    const idea = T.closest("[data-apidea]"); if (idea) { syncApps(st); add(idea.dataset.apidea); return true; }
    const off = T.closest("[data-apoff]"); if (off) { syncApps(st); const a = st.list[+off.dataset.apoff]; a.off = !a.off; appsSheet(); return true; }
    const rm = T.closest("[data-aprm]"); if (rm) { syncApps(st); st.list.splice(+rm.dataset.aprm, 1); appsSheet(); return true; }
    if (T.closest("[data-apsave]")) { syncApps(st); if (st.list.some(a => !a.name)) { toast("Every app needs a name"); return true; } await saveConfig({ apps: st.list }); toast("Saved"); closeSheet(); H.render(); return true; }
  }
  if (st && st.kind === "privacy") {
    if (T.closest("[data-pvsave]")) { const notice = document.getElementById("pvNotice").value.trim() || DEF_NOTICE; const k = document.getElementById("pvKeep").value.trim();
      await saveConfig({ privacy: { ...privacyCfg(), notice, retainMonths: k === "" ? "" : Math.max(1, Math.round(num(k))) } }); toast("Saved"); privacySheet(); return true; }
    if (T.closest("[data-pverase]")) { const list = staleCustomers(); if (!await yesNo(`<p class="cq">Erase ${list.length} customer${list.length === 1 ? "" : "s"}?</p><div class="cdetail">Names, flats, phones and notes come off their orders and records; amounts and items stay for your accounts. Their old versions leave the change history within 120 days. This can’t be undone.</div>`, "Erase", "btn-danger-solid")) return true;
      let n = 0; for (const c of list) n += await eraseCustomer(c.key); toast(`Erased · ${n} records updated`); privacySheet(); return true; }
    const bk = T.closest("[data-brk]"); if (bk) { breachSheet(bk.dataset.brk); return true; }
  }
  if (st && st.kind === "breach" && T.closest("[data-brsave]")) { const x = {}; BREACH_FIELDS.forEach(([k, , t]) => { const v = (document.getElementById("br_" + k) || {}).value || ""; x[k] = t === "number" ? (v ? Math.max(0, Math.round(num(v))) : "") : v.trim(); });
    if (!x.what || !x.noticed) { toast("Say what happened and when it was noticed"); return true; } await ev.put("breaches", { ...x, id: st.id || uid("br"), by: me() }); sync.soon(); toast("Saved"); privacySheet(); return true; }
  const ce = T.closest("[data-custerase]"); if (ce) { const c = M.customers().find(x => x.key === ce.dataset.custerase); if (!c) return true;
    if (c.balance > 0 || c.credit > 0) { toast("Settle what they owe or hold first"); return true; }
    if (!await yesNo(`<p class="cq">Erase ${esc(c.customer)}?</p><div class="cdetail">Their name, flat, phone and notes come off ${c.orders.length} order${c.orders.length === 1 ? "" : "s"} and any quotations, standing orders and complaints; amounts and items stay for your accounts. Old versions leave the change history within 120 days. This can’t be undone.</div>`, "Erase", "btn-danger-solid")) return true;
    const n = await eraseCustomer(c.key); toast(`Erased · ${n} records updated`); closeSheet(); H.render(); return true; }
  // recalls
  if (T.closest("[data-rcnew]")) { recallSheet(""); return true; }
  const rc = T.closest("[data-rc]"); if (rc) { recallSheet(rc.dataset.rc); return true; }
  if (st && st.kind === "recall") {
    const cl = T.closest("[data-rccls]"); if (cl) { syncRecall(st); st.x.cls = cl.dataset.rccls; drawRecall(st); return true; }
    const td = T.closest("[data-rctold]"); if (td) { syncRecall(st); const k = td.dataset.rctold; st.x.told[k] = st.x.told[k] ? "" : today(); if (!st.x.told[k]) delete st.x.told[k]; drawRecall(st); return true; }
    if (T.closest("[data-rcsave]")) { if (await saveRecall(st, false)) { toast("Saved"); closeSheet(); if (S.view !== "recalls") { S.view = "recalls"; } H.render(); } return true; }
    if (T.closest("[data-rcclose]")) { if (await saveRecall(st, true)) { toast("Recall closed"); closeSheet(); H.render(); } return true; }
  }
  return false;
});
// Telling a customer through WhatsApp marks them told.
H.click.push(T => { const st = ui.sheet; if (!st || st.kind !== "recall") return false; const a = T.closest("a.btn-wa"); if (!a) return false;
  const row = a.closest("div"); const b = row && row.querySelector("[data-rctold]"); if (b && !st.x.told[b.dataset.rctold]) { syncRecall(st); st.x.told[b.dataset.rctold] = today(); setTimeout(() => drawRecall(st), 50); } return false; });
