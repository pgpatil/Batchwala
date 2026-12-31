// Money: the Payments tab, payment confirmations, customers and the sales and profit reports.
import * as ev from "./events.js";
import { periodBar, periodRange } from "./period.js";
import * as M from "./model.js";
import * as R from "./roles.js";
import { asLines, layoutSwitch } from "./table.js";
import { S, A, V, H, guard, saveOrder, payOrders, addCredit, useCredit, chipBar, searchBox, matchQ, band, payTag } from "./core.js";
import { orderText, reminderText, compose, openOrder } from "./orders.js";
import { $, esc, rs, num, today, addDays, dObj, dLabel, dLong, plate, cmpFlat, ICON, copyText, waHref } from "./util.js";
import { ui, toast, openSheet, closeSheet, ask, yesNo } from "./ui.js";

/* ---------- Payments tab ---------- */
V.pay = () => {
  S.filter.pay = S.filter.pay || "open";
  const cs = M.customers().sort(cmpFlat); const open = cs.filter(c => c.balance > 0);
  const tDue = cs.reduce((s, c) => s + c.balance, 0), tRec = cs.reduce((s, c) => s + c.received, 0), tAll = cs.reduce((s, c) => s + c.spend, 0);
  const old = cs.reduce((s, c) => s + c.orders.filter(o => M.bal(o) > 0 && o.date < addDays(today(), -7)).reduce((a, o) => a + M.bal(o), 0), 0);
  let h = band("Payments", "", `<div class="stats"><div class="st"><b>${rs(tDue)}</b><span>to collect</span><div class="bar"><i style="width:${tAll ? tRec / tAll * 100 : 0}%"></i></div></div><div class="st"><b>${rs(old)}</b><span>over 7 days old</span></div><div class="st"><b>${rs(tRec)}</b><span>collected</span></div></div>`);
  const rows = cs.filter(c => matchQ("pay", c)).filter(c => S.filter.pay === "all" || (S.filter.pay === "paid" ? c.balance <= 0 : c.balance > 0));
  h += `<div class="tools">${searchBox("pay", "Search name, flat or phone")}${layoutSwitch("pay")}${chipBar("pay", [["open", "To collect", open.length], ["paid", "Paid up", cs.length - open.length], ["all", "All", cs.length]])}</div>`;
  if (!cs.length) return h + `<div class="empty"><strong>No customers yet</strong>Payments appear here once you take orders.</div>`;
  if (!rows.length) return h + `<div class="empty"><strong>${S.filter.pay === "open" && !S.query.pay ? "All payments collected" : "Nothing matches"}</strong>${S.filter.pay === "open" && !S.query.pay ? "Nobody owes anything right now." : "Try another name or filter."}</div>`;
  if (asLines("pay")) return h + `<div class="card tablecard"><table class="reg"><thead><tr><th>Flat</th><th>Customer</th><th>Phone</th><th class="r">Orders</th><th>Unpaid since</th><th class="r">Owed</th><th class="r">Collected</th><th></th></tr></thead><tbody>${rows.map(c => { const due = c.orders.filter(o => M.bal(o) > 0); const oldest = due.map(o => o.date).sort()[0];
    return `<tr${c.balance <= 0 ? ' class="done"' : ""}><td>${esc(c.flat || "")}</td><td><button class="linkbtn" data-cust="${esc(c.key)}"><b>${esc(c.customer)}</b></button></td><td>${R.can("phone") ? esc(c.phone || "") : ""}</td><td class="r">${c.orders.length}</td><td data-v="${esc(oldest || "")}">${oldest ? esc(dLabel(oldest)) : "–"}</td><td class="r" data-v="${c.balance}">${c.balance > 0 ? `<b class="due">${rs(c.balance)}</b>` : "–"}</td><td class="r" data-v="${c.received}">${rs(c.received)}</td><td>${c.balance > 0 && R.can("pay.record") ? `<button class="paybtn" data-quickpay="${esc(c.key)}">Mark paid</button>` : c.balance <= 0 ? `<span class="tag t-paid">${ICON.check}Paid up</span>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
  return h + `<ul class="list">${rows.map(c => { const due = c.orders.filter(o => M.bal(o) > 0); const paid = c.balance <= 0; const oldest = due.map(o => o.date).sort()[0];
    return `<li class="row${paid ? " done" : ""}">${plate(c.flat)}<button class="who" data-cust="${esc(c.key)}"><div class="nm">${esc(c.customer)}</div><div class="subl">${paid ? `${rs(c.spend)} paid · ${c.orders.length} order${c.orders.length > 1 ? "s" : ""}` : `${c.credit ? `credit ${rs(c.credit)} · ` : ""}${due.length} unpaid · since ${esc(dLabel(oldest))}${c.received ? ` · ${rs(c.received)} received` : ""}`}</div></button>
    <div class="side"><div class="amt">${rs(paid ? c.spend : c.balance)}</div>${paid ? `<span class="tag t-paid">${ICON.check}Paid up</span>` : (R.can("pay.record") ? `<button class="paybtn" data-quickpay="${esc(c.key)}">Mark paid</button>` : "")}</div></li>`; }).join("")}</ul>`;
};

export async function confirmPay(c, single) {
  if (!R.can("pay.record") && !R.can("collect")) { toast("Your role can’t record payments."); return; }
  const due = single ? [single] : c.orders.filter(o => M.bal(o) > 0); const amount = due.reduce((s, o) => s + M.bal(o), 0);
  if (!amount) { toast("Nothing due"); return; }
  const mode = await ask(`${plate(c.flat)}<p class="cq">Payment received?</p><div class="cname">${esc(c.customer)}</div><div class="cbig">${rs(amount)}</div><div class="cdetail">${due.map(o => esc(dLabel(o.date)) + " · " + rs(M.bal(o))).join("<br>")}</div>`,
    [{ label: "Paid by UPI", cls: "btn-ok", value: "UPI" }, { label: "Paid in cash", cls: "btn-ok", value: "Cash" }, { label: "Different amount", cls: "btn-ghost", value: "other" }, { label: "Cancel", cls: "btn-danger", value: null }]);
  if (!mode) return;
  if (mode === "other") { partSheet(c, due); return; }
  await payOrders(due, mode); toast(rs(amount) + " from " + c.customer + " recorded");
  if (ui.sheet && ui.sheet.redraw) ui.sheet.redraw();
}
H.confirmPay = confirmPay;
function partSheet(c, due) {
  const owe = due.reduce((s, o) => s + M.bal(o), 0);
  openSheet({ kind: "part", key: c.key, ids: due.map(o => o.id), mode: "" }, `<div class="sh-head"><h2 class="h">Part payment</h2><button class="x" data-close aria-label="Close">×</button></div>
  <div class="kv"><div><span>${esc(c.customer)} owes</span><b>${rs(owe)}</b></div></div>
  <label class="f" for="pAmt">Amount received now ₹</label><input class="in" id="pAmt" inputmode="numeric" placeholder="0">
  <label class="f">Paid by</label><div class="chips">${["UPI", "Cash", "Bank transfer"].map(m => `<button class="chip" data-pmode="${m}" aria-pressed="false">${m}</button>`).join("")}</div>
  <p class="hint">Applied to the oldest unpaid order first.</p><button class="btn btn-ok" data-act="savePart">Save payment</button>`);
}
A.savePart = async () => {
  const st = ui.sheet; const amt = Math.round(num($("#pAmt").value) * 100) / 100; if (!(amt > 0)) { toast("Enter the amount received"); return; }
  const due = M.orders(false).filter(o => st.ids.includes(o.id)); const owe = due.reduce((s, o) => s + M.bal(o), 0); const c = due[0];
  if (amt > owe + 0.005) { toast(`That’s more than the ${rs(owe)} owed. Record ${rs(owe)} and give back the change.`); return; }
  if (!await yesNo(`${plate(c.flat)}<p class="cq">Record ${rs(amt)}?</p><div class="cname">${esc(c.customer)}</div><div class="cdetail">${st.mode ? "Paid by " + esc(st.mode) + ". " : ""}Balance after this: ${rs(Math.max(0, owe - amt))}</div>`, "Yes, record", "btn-ok")) return;
  await payOrders(due, st.mode, amt); closeSheet(); toast(rs(amt) + " from " + c.customer + " recorded");
};
H.click.push(T => {
  const st = ui.sheet;
  if (st && st.kind === "part") { const pm = T.closest("[data-pmode]"); if (pm) { st.mode = st.mode === pm.dataset.pmode ? "" : pm.dataset.pmode; document.querySelectorAll("[data-pmode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.pmode === st.mode)); return true; } }
  const qp = T.closest("[data-quickpay]"); if (qp) { const c = M.customers().find(x => x.key === qp.dataset.quickpay); if (c) confirmPay(c); return true; }
  const cu = T.closest("[data-cust]"); if (cu) { custSheet(cu.dataset.cust); return true; }
  return false;
});

/* ---------- customers ---------- */
function customersSheet() {
  if (!guard("customers")) return;
  const q = (S.query.cust || "").toLowerCase();
  const cs = M.customers().filter(c => !q || (c.customer + " " + c.flat + " " + c.phone).toLowerCase().includes(q)).sort((a, b) => b.spend - a.spend);
  openSheet({ kind: "customers", redraw: customersSheet }, `<div class="sh-head"><h2 class="h">Customers</h2><button class="x" data-close aria-label="Close">×</button></div>
  <div class="btnrow" style="margin:0 0 8px">${H.celebCount ? `<button class="btn btn-ghost" data-act="celebrations">🎂 Birthdays & anniversaries${H.celebCount() ? ` · ${H.celebCount()} this week` : ""}</button>` : ""}${R.can("phone") && H.celebCount ? `<button class="btn btn-ghost" data-act="broadcast">${ICON.wa}Broadcast</button>` : ""}${R.isAdmin() || R.can("prices") ? `<button class="btn btn-ghost" data-act="priceLists">Price lists</button>` : ""}</div>
  <div class="tools" style="padding:0"><input class="search" data-search="cust" type="search" placeholder="Search customers" value="${esc(S.query.cust || "")}">${layoutSwitch("customers")}</div>
  ${asLines("customers") ? `<div class="card tablecard" style="margin:10px 0 0"><table class="reg"><thead><tr><th>Flat</th><th>Customer</th><th>Phone</th><th class="r">Orders</th><th>Last order</th><th class="r">Spend</th><th class="r">Owed</th></tr></thead><tbody>${cs.map(c => `<tr data-cust="${esc(c.key)}" tabindex="0"><td>${esc(c.flat || "")}</td><td><b>${esc(c.customer)}</b></td><td>${R.can("phone") ? esc(c.phone || "") : ""}</td><td class="r">${c.orders.length}</td><td data-v="${esc(c.last)}">${esc(dLabel(c.last))}</td><td class="r" data-v="${c.spend}">${rs(c.spend)}</td><td class="r" data-v="${c.balance}">${c.balance > 0 ? `<b class="due">${rs(c.balance)}</b>` : "–"}</td></tr>`).join("")}</tbody></table></div>` : `<ul class="list" style="padding:10px 0 0">${cs.map(c => `<li class="row">${plate(c.flat)}<button class="who" data-cust="${esc(c.key)}"><div class="nm">${esc(c.customer)}</div><div class="subl">${c.orders.length} order${c.orders.length > 1 ? "s" : ""} · last ${esc(dLabel(c.last))}${c.balance > 0 ? ` <span class="tag t-due">${rs(c.balance)} due</span>` : ""}</div></button><div class="amt">${rs(c.spend)}</div></li>`).join("") || `<div class="empty"><strong>No customers found</strong></div>`}</ul>`}`);
}
function custSheet(key) {
  const c = M.customers().find(x => x.key === key); if (!c) { closeSheet(); return; }
  const phone = R.can("phone");
  openSheet({ kind: "cust", key, redraw: () => custSheet(key) }, `<div class="sh-head">${plate(c.flat)}<h2 class="h">${esc(c.customer)}</h2><button class="x" data-close aria-label="Close">×</button></div>
  <div class="kpis" style="padding:0;margin-bottom:10px"><div class="kpi"><b>${rs(c.spend)}</b><span>${c.orders.length} orders</span></div><div class="kpi"><b style="color:${c.balance > 0 ? "var(--due)" : "var(--ok)"}">${rs(c.balance)}</b><span>balance</span></div>${c.credit ? `<div class="kpi"><b style="color:var(--ok)">${rs(c.credit)}</b><span>credit held</span></div>` : ""}</div>
  ${R.can("pay.record") ? `<div class="btnrow">${c.credit > 0 && c.balance > 0 ? `<button class="btn btn-ok" data-act="useCredit">Use credit on unpaid orders</button>` : ""}<button class="btn btn-ghost" data-act="takeAdvance">Take an advance</button>${c.credit > 0 && R.can("pay.reverse") ? `<button class="btn btn-ghost" data-act="refundCredit">Refund credit</button>` : ""}</div>` : ""}
  ${(() => { const m = ev.get("custs", c.key) || {}; const pl = m.group && (M.config().priceLists || []).find(p => p.id === m.group);
    const bits = [m.birthday && `🎂 ${dObj(m.birthday).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`, m.anniversary && `💐 ${dObj(m.anniversary).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`, pl && `Price list: ${pl.name}`, +m.creditLimit > 0 && `Credit limit ${rs(m.creditLimit)}${c.balance > m.creditLimit ? " · over" : ""}`].filter(Boolean);
    return `${bits.length ? `<p class="hint">${bits.map(esc).join(" · ")}</p>` : ""}${c.notes ? `<p class="hint">${esc(c.notes)}</p>` : ""}${R.can("orders.edit") || R.can("money") ? `<button class="btn btn-ghost" data-custdetails="${esc(c.key)}">Details: birthday, price list, credit limit, consent</button>` : ""}${H.custExtras ? H.custExtras(c) : ""}`; })()}
  ${M.creditEntries(c.key).length ? `<label class="f" style="margin-top:12px">Credit</label><div class="kv">${M.creditEntries(c.key).map(p => `<div><span>${esc(dLong(p.date))} · ${esc(p.note || (p.amount > 0 ? "Advance" : "Used"))}${p.mode ? ` <small class="mut">${esc(p.mode)}</small>` : ""}</span><b style="color:${p.amount > 0 ? "var(--ok)" : "var(--due)"}">${p.amount > 0 ? "+" : "−"}${rs(Math.abs(p.amount))}</b></div>`).join("")}</div>` : ""}
  ${phone ? `<label class="f" for="cuPhone">Phone</label><div class="two"><input class="in" id="cuPhone" value="${esc(c.phone)}" placeholder="10-digit mobile" inputmode="tel"><button class="btn btn-ghost" style="margin:0;height:48px" data-act="savePhone">Save phone</button></div>` : ""}
  ${c.balance > 0 && R.can("pay.record") ? `<button class="btn btn-ok" data-quickpay="${esc(c.key)}">Mark paid · ${rs(c.balance)}</button>` : ""}
  ${c.balance > 0 && phone ? `<div class="btnrow"><a class="btn btn-wa" href="${esc(waHref(c.phone, reminderText(c)))}" target="_blank" rel="noopener">${ICON.wa}Send reminder</a><button class="btn btn-ghost" data-act="copyReminder">Copy reminder</button></div>` : ""}
  ${R.can("orders.edit") ? `<button class="btn btn-primary" data-act="orderForCust">${ICON.plus}New order for ${esc(c.customer.split(" ")[0])}</button>` : ""}
  <label class="f" style="margin-top:16px">Order history</label>
  <div class="kv">${c.orders.slice().reverse().map(o => `<div><button class="who" data-open="${esc(o.id)}"><div class="nm" style="font-size:15px">${esc(dLong(o.date))}</div><div class="subl">${o.items.map(i => esc(i.item) + " ×" + i.qty).join(", ")}</div></button><div class="side"><span class="amt">${rs(M.total(o))}</span>${payTag(o)}</div></div>`).join("")}</div>`);
}
const sheetCust = () => M.customers().find(x => x.key === (ui.sheet && ui.sheet.key));
// An advance (or a refund of credit): amount, mode, note.
async function creditPrompt(title, max) {
  const v = await ask(`<p class="cq">${esc(title)}</p><input class="in" id="crAmt" inputmode="decimal" placeholder="Amount ₹${max ? " (up to " + rs(max) + ")" : ""}" style="margin-top:12px"><input class="in" id="crNote" placeholder="Note (e.g. cake for 25 Oct)" style="margin-top:8px">`,
    [{ label: "UPI", cls: "btn-ok", value: "UPI" }, { label: "Cash", cls: "btn-ok", value: "Cash" }, { label: "Bank", cls: "btn-ghost", value: "Bank transfer" }, { label: "Cancel", cls: "btn-danger", value: null }]);
  if (!v) return null; const amt = Math.round(num(($("#crAmt") || {}).value) * 100) / 100; if (!(amt > 0)) { toast("Enter the amount"); return null; }
  if (max && amt > max + 0.005) { toast(`Only ${rs(max)} is held`); return null; } return { amt, mode: v, note: (($("#crNote") || {}).value || "").trim() };
}
A.takeAdvance = async () => { const c = sheetCust(); if (!c || !guard("pay.record")) return; const r = await creditPrompt(`Advance from ${c.customer}`); if (!r) return;
  await addCredit(c, r.amt, r.mode, r.note || "Advance"); toast(`${rs(r.amt)} held as credit for ${c.customer}`); custSheet(c.key); };
A.useCredit = async () => { const c = sheetCust(); if (!c || !guard("pay.record")) return; const used = await useCredit(c); toast(used ? `${rs(used)} of credit used` : "Nothing to pay"); custSheet(c.key); };
A.refundCredit = async () => { const c = sheetCust(); if (!c || !guard("pay.reverse")) return; const r = await creditPrompt(`Refund credit to ${c.customer}`, c.credit); if (!r) return; if (H.approve && !await H.approve("refund", r.amt, `Refund of credit to ${c.customer}`)) return;
  await addCredit(c, -r.amt, r.mode, r.note || "Refunded"); toast(`${rs(r.amt)} refunded`); custSheet(c.key); };
A.customers = customersSheet; H.custSheet = key => custSheet(key);
A.orderForCust = () => { const c = sheetCust(); compose(null, { customer: c.customer, flat: c.flat, phone: c.phone, date: today() }); };
A.copyReminder = async () => toast(await copyText(reminderText(sheetCust())) ? "Reminder copied. Paste it in WhatsApp." : "Couldn’t copy here");
A.savePhone = async () => { const c = sheetCust(); const p = $("#cuPhone").value.trim(); for (const o of c.orders) if (o.phone !== p) await saveOrder({ ...o, phone: p });
  const m = ev.get("custs", c.key); if (m && m.phone !== p) { const { _at, _by, ...r } = m; await ev.put("custs", { ...r, phone: p }); } toast("Phone saved"); custSheet(c.key); };

/* ---------- reports ---------- */
function reportsSheet() {
  if (!guard("reports")) return;
  const cost = R.can("prices"); const [start, end] = periodRange("sales");
  const list = M.orders(false).filter(o => o.date >= start && o.date <= end);
  const sales = list.reduce((s, o) => s + M.total(o), 0), coll = list.reduce((s, o) => s + Math.min(M.received(o), M.total(o)), 0);
  const byDay = {}; list.forEach(o => byDay[o.date] = (byDay[o.date] || 0) + M.total(o)); const days = Object.keys(byDay).sort().slice(-31); const mx = Math.max(1, ...days.map(d => byDay[d]));
  // Per channel (takeaway and dine-in apart): orders, sales, what the delivery apps keep (estimated from their rates), and what's left.
  const byChan = {}; list.forEach(o => { const k = o.channel === "walkin" ? M.SERVICE[o.service] || "Walk-in" : M.CHANNELS[o.channel] || o.channel; const x = byChan[k] = byChan[k] || { n: 0, v: 0, fee: 0, app: !!M.appOf(o) }; x.n++; x.v += M.total(o); x.fee += M.appFees(o); });
  const anyApp = Object.values(byChan).some(x => x.app);
  const items = {}; list.forEach(o => o.items.forEach(i => { const k = i.item; items[k] = items[k] || { q: 0, v: 0 }; items[k].q += i.qty; items[k].v += i.qty * i.rate * (1 - M.discF(o)); }));
  let cogs = 0, costed = 0;
  Object.entries(items).forEach(([n, x]) => { const m = M.menuByName(n); if (m && (m.recipe || []).length) { x.cost = M.recipeCost(m).cost * x.q; cogs += x.cost; costed += x.v; } });
  const mv = M.moves().filter(m => m.date >= start && m.date <= end);
  const purchases = mv.filter(m => m.type === "purchase").reduce((s, m) => s + (+m.amount || 0), 0);
  const ings = Object.fromEntries(M.ingredients().map(i => [i.id, i]));
  const waste = mv.filter(m => m.type === "waste").reduce((s, m) => s + Math.abs(m.qty) * (ings[m.ingId] ? M.unitCost(ings[m.ingId]) : 0), 0);
  const cs = {}; list.filter(o => o.channel !== "walkin").forEach(o => { const k = M.ckey(o); cs[k] = cs[k] || { n: o.customer, f: o.flat, v: 0, c: 0 }; cs[k].v += M.total(o); cs[k].c++; });
  const repeat = Object.values(cs).filter(x => x.c > 1).length;
  const bt = M.batches().filter(b => b.date >= start && b.date <= end); const bPcs = bt.reduce((s, b) => s + M.batchPcs(b), 0), bSp = bt.reduce((s, b) => s + M.batchSpoiled(b), 0);
  openSheet({ kind: "reports", redraw: reportsSheet }, `<div class="sh-head"><h2 class="h">Sales & profit</h2><button class="x" data-close aria-label="Close">×</button></div>
  <div style="margin-bottom:12px">${periodBar("sales")}</div>
  <div class="kpis" style="padding:0"><div class="kpi"><b>${rs(sales)}</b><span>sales · ${list.length} orders</span></div><div class="kpi"><b>${rs(sales - coll)}</b><span>still to collect</span></div>
  ${cost ? `<div class="kpi"><b>${rs(purchases)}</b><span>spent on stock</span></div><div class="kpi"><b>${costed ? Math.round((1 - cogs / costed) * 100) + "%" : "–"}</b><span>gross margin${costed && costed < sales ? " (costed items)" : ""}</span></div>
  <div class="kpi"><b>${rs(waste)}</b><span>wastage value</span></div>` : ""}${M.taxCfg().on || list.some(o => M.taxOf(o).tax) ? `<div class="kpi"><b>${rs(list.reduce((s, o) => s + M.taxOf(o).tax, 0))}</b><span>${esc(M.taxCfg().name)} on sales</span></div>` : ""}<div class="kpi"><b>${repeat}</b><span>repeat customers</span></div><div class="kpi"><b>${bPcs - bSp}</b><span>good pieces baked · ${bt.length} batches${bSp ? ` · ${bSp} spoiled` : ""}</span></div></div>
  ${days.length ? `<div class="card" style="margin:10px 0"><h3>Sales by day</h3><div class="bars">${days.map(d => `<div class="b" title="${esc(dLong(d))}: ${rs(byDay[d])}"><small>${byDay[d] >= 1000 ? (byDay[d] / 1000).toFixed(1) + "k" : Math.round(byDay[d])}</small><i style="height:${byDay[d] / mx * 100}%"></i><small>${dObj(d).getDate()}/${dObj(d).getMonth() + 1}</small></div>`).join("")}</div></div>` : ""}
  <div class="card" style="margin:10px 0"><h3>Sales by channel</h3><table><thead><tr><th>Channel</th><th>Orders</th><th>Sales</th><th>Share</th>${anyApp ? "<th>App fees</th><th>Net</th><th>Net %</th>" : ""}</tr></thead><tbody>${Object.entries(byChan).sort((a, b) => b[1].v - a[1].v).map(([k, x]) => `<tr><td>${esc(k)}</td><td>${x.n}</td><td>${rs(x.v)}</td><td>${sales ? Math.round(x.v / sales * 100) : 0}%</td>${anyApp ? `<td>${x.app ? (x.fee ? rs(x.fee) : `<small class="mut">rates not set</small>`) : "–"}</td><td>${rs(x.v - x.fee)}</td><td>${x.v ? Math.round((x.v - x.fee) / x.v * 100) : 0}%</td>` : ""}</tr>`).join("") || `<tr><td>No sales in this period</td></tr>`}</tbody></table>
  ${anyApp ? `<p class="hint">App fees are estimated from each app’s commission %, fixed fee and GST on fees (Business settings → Delivery apps) plus any extra fee typed on an order; check them against the app’s payout statement.</p>` : ""}</div>
  <div class="card" style="margin:10px 0"><h3>Best sellers</h3><table><thead><tr><th>Item</th><th>Qty</th><th>Sales</th>${cost ? "<th>Margin</th>" : ""}</tr></thead><tbody>${Object.entries(items).sort((a, b) => b[1].v - a[1].v).map(([n, x]) => `<tr><td>${esc(n)}</td><td>${x.q}</td><td>${rs(x.v)}</td>${cost ? `<td>${x.cost != null && x.v ? Math.round((1 - x.cost / x.v) * 100) + "%" : "–"}</td>` : ""}</tr>`).join("") || `<tr><td colspan="4">No sales in this period</td></tr>`}</tbody></table></div>
  ${cost ? `<p class="hint">Margin appears once an item has a recipe and its ingredients have prices.</p>` : ""}
  <div class="card" style="margin:10px 0"><h3>Top customers</h3><table><thead><tr><th>Customer</th><th>Orders</th><th>Spend</th></tr></thead><tbody>${Object.values(cs).sort((a, b) => b.v - a.v).slice(0, 10).map(x => `<tr><td>${esc(x.n)} <small class="mut">${esc(x.f)}</small></td><td>${x.c}</td><td>${rs(x.v)}</td></tr>`).join("") || `<tr><td colspan="3">No customers in this period</td></tr>`}</tbody></table></div>`);
}
A.reports = reportsSheet;
