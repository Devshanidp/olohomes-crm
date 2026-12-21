/* Olo Homes CRM · Accounts & Finance Department
   Quotation calculator · Estimates · Billing · Purchases & supplier payables · Project costing
   Standalone: data in this browser. Inside Olo Homes CRM: data is saved through the CRM (Supabase). */
'use strict';

const KEY = 'oloHomesCRM_v1';
const UNITS = ['sqft', 'rft', 'nos', 'set', 'lumpsum'];
const EXP_CATS = ['Salary', 'Rent', 'Electricity', 'Transport', 'Marketing', 'Site expense', 'Tools', 'Office', 'Misc'];
const PUR_CATS = ['Plywood / Board', 'Laminate / Veneer', 'Hardware', 'Glass / Mirror', 'Paint / Polish', 'Labour (contract)', 'Transport', 'Other'];
const Q_STATUS = ['Draft', 'Sent', 'Approved', 'Rejected'];

const DEFAULT_SETTINGS = {
  company: 'Olo Homes', legal: 'Olo Homes', address: 'Kakkanchery Road, Kodikuthiparamb, Pallikal 673637', phone: '+91 81389 40405', email: '', gstin: '',
  gstPct: 18, defaultMargin: 30, quotePrefix: 'HH-Q-', invPrefix: 'HH-INV-', validityDays: 15,
  terms: '1. 50% advance on order confirmation, 40% before delivery, 10% after installation.\n2. Prices valid for 15 days.\n3. Final measurement taken at site; quantity may change accordingly.\n4. Warranty as per manufacturer for hardware.',
};

/* ---------------- storage ---------------- */
let db;
let HOST = null, READONLY = false; // HOST is set when this module runs inside Olo Homes CRM
const LS = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
const SS = { get: k => { try { return SS.get(k); } catch (e) { return null; } }, set: (k, v) => { try { SS.set(k, v); } catch (e) { } }, del: k => { try { SS.del(k); } catch (e) { } } };
const parentOrigin = () => (location.origin && location.origin !== 'null') ? location.origin : '*';
function normalize(d) { const b = blank(); return { ...b, ...d, settings: { ...b.settings, ...d.settings } }; }
function blank() {
  return { settings: { ...DEFAULT_SETTINGS }, customers: [], suppliers: [], products: [], quotes: [], invoices: [], purchases: [], supplierPayments: [], expenses: [] };
}
function load() {
  try {
    const d = JSON.parse(LS.get(KEY));
    if (d) return normalize(d);
  } catch (e) { console.error(e); }
  return seed();
}
function save() {
  if (READONLY) { toast('View only — changes are not saved / കാണാൻ മാത്രം', true); return; }
  if (HOST) { clearTimeout(save._t); save._t = setTimeout(() => parent.postMessage({ hh: 'acc-save', data: JSON.parse(JSON.stringify(db)) }, parentOrigin()), 250); }
  else LS.set(KEY, JSON.stringify(db));
}

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const r2 = n => Math.round(n * 100) / 100;
const today = () => new Date().toISOString().slice(0, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => '₹' + num(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const inr2 = n => '₹' + num(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = n => num(n).toFixed(1) + '%';
const fdate = d => d ? new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const byId = (arr, id) => arr.find(x => x.id === id);
const custName = id => byId(db.customers, id)?.name || '—';
const supName = id => byId(db.suppliers, id)?.name || '—';
const sum = (arr, f) => arr.reduce((a, x) => a + num(f(x)), 0);
const bi = (en, ml) => `${en} <span class="ml">/ ${ml}</span>`;

function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', !!err); t.classList.remove('hidden'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), 2200); }

function nextNo(prefix, list) {
  const fy = fyLabel(today());
  const p = prefix + fy + '-';
  const max = list.filter(x => (x.no || '').startsWith(p)).reduce((m, x) => Math.max(m, parseInt(x.no.slice(p.length)) || 0), 0);
  return p + String(max + 1).padStart(3, '0');
}
function fyStart(d) { const dt = new Date(d + 'T00:00'); const y = dt.getMonth() >= 3 ? dt.getFullYear() : dt.getFullYear() - 1; return y; }
function fyLabel(d) { const y = fyStart(d); return String(y).slice(2) + String(y + 1).slice(2); }

/* ---------------- calculations ---------------- */
function lineQty(it) {
  const n = it.nos === '' || it.nos == null ? 1 : num(it.nos);
  if (it.unit === 'sqft') return r2(num(it.l) * num(it.h) * n);
  if (it.unit === 'rft') return r2(num(it.l) * n);
  return n;
}
function lineCalc(it) {
  const qty = lineQty(it);
  const rate = num(it.rate);
  return { qty, rate, cost: qty * num(it.dp), amount: qty * rate };
}
function rateFrom(dp, margin) { return r2(num(dp) * (1 + num(margin) / 100)); }
function docTotals(d) {
  let sub = 0, cost = 0;
  (d.items || []).forEach(it => { const c = lineCalc(it); sub += c.amount; cost += c.cost; });
  const disc = num(d.discount);
  const taxable = sub - disc;
  const gst = taxable * num(d.gstPct) / 100;
  const exact = taxable + gst;
  const grand = Math.round(exact);
  const profit = taxable - cost;
  return { sub, disc, taxable, gst, grand, roundOff: grand - exact, cost, profit, marginPct: taxable ? profit / taxable * 100 : 0, markupPct: cost ? profit / cost * 100 : 0 };
}
function invPaid(inv) { return sum(inv.payments || [], p => p.amount); }
function invStatus(inv) { const g = docTotals(inv).grand, p = invPaid(inv); return p <= 0 ? 'Unpaid' : p >= g - 0.5 ? 'Paid' : 'Partial'; }
function supplierBalance(sid) {
  const pur = sum(db.purchases.filter(p => p.supplierId === sid), p => p.total);
  const paid = sum(db.supplierPayments.filter(p => p.supplierId === sid), p => p.amount);
  return { pur, paid, bal: pur - paid };
}
function customerBalance(cid) {
  const invs = db.invoices.filter(i => i.customerId === cid);
  const billed = sum(invs, i => docTotals(i).grand);
  const paid = sum(invs, i => invPaid(i));
  return { billed, paid, bal: billed - paid };
}
function inRange(d, from, to) { return (!from || d >= from) && (!to || d <= to); }
function projectPnl(q) {
  const invs = db.invoices.filter(i => i.quoteId === q.id);
  const billed = sum(invs, i => docTotals(i).taxable);
  const purchases = sum(db.purchases.filter(p => p.quoteId === q.id), p => p.amount);
  const est = docTotals(q);
  return { billed, purchases, actualProfit: billed - purchases, estCost: est.cost, estProfit: est.profit, quoted: est.taxable };
}

db = load();
/* ---------------- department ---------------- */
const isOwner = () => true; // Accounts & Finance dept sees DP, margin and profit

/* ---------------- navigation ---------------- */
const NAV = [
  { sec: 'Accounts & Finance Dept' },
  { id: 'dashboard', en: 'Department Dashboard', ml: 'ഡിപ്പാർട്ട്‌മെന്റ് ഡാഷ്ബോർഡ്' },
  { sec: 'Quotation & Estimate' },
  { id: 'calculator', en: 'Quick Calculator', ml: 'ദ്രുത കാൽക്കുലേറ്റർ' },
  { id: 'quotes', en: 'Quotations / Estimates', ml: 'ക്വട്ടേഷൻ / എസ്റ്റിമേറ്റ്' },
  { id: 'products', en: 'Rate Master (DP & Margin)', ml: 'റേറ്റ് മാസ്റ്റർ' },
  { sec: 'Billing & Accounts' },
  { id: 'invoices', en: 'Billing / Invoices', ml: 'ബില്ലിംഗ്' },
  { id: 'customers', en: 'Customers & Receivables', ml: 'ഉപഭോക്താക്കൾ' },
  { id: 'purchases', en: 'Purchases', ml: 'വാങ്ങലുകൾ' },
  { id: 'suppliers', en: 'Suppliers & Payables', ml: 'സപ്ലയർമാർ' },
  { sec: 'Setup' },
  { id: 'settings', en: 'Settings & Backup', ml: 'ക്രമീകരണങ്ങൾ' }
];
function renderNav() {
  const cur = (location.hash.slice(1) || 'dashboard').split('/')[0];
  $('#nav').innerHTML = NAV.map(n => n.sec ? `<div class="sec">${n.sec}</div>` :
    `<a href="#${n.id}" class="${cur === n.id ? 'active' : ''}">${n.en}<small>${n.ml}</small></a>`).join('');
  $('#roleBox').innerHTML = `<b style="color:#fff">Accounts & Finance</b><br><span class="ml">അക്കൗണ്ട്സ് & ഫിനാൻസ് വിഭാഗം</span>`;
}
function setHead(title, actions = '') { $('#pageTitle').innerHTML = title; $('#topActions').innerHTML = actions; }

const VIEWS = {};
function route() {
  const [v, arg] = (location.hash.slice(1) || 'dashboard').split('/');
  let view = VIEWS[v] ? v : 'dashboard';
  renderNav();
  $('#sidebar').classList.remove('open');
  VIEWS[view](arg);
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
$('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');

/* ---------------- modal form ---------------- */
function openModal(html) { $('#modalCard').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); }
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });

function field(f, val) {
  const v = val ?? f.def ?? '';
  const cls = f.full ? 'f full' : 'f';
  let input;
  if (f.type === 'select') input = `<select name="${f.k}">${(f.opts || []).map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
  else if (f.type === 'textarea') input = `<textarea name="${f.k}">${esc(v)}</textarea>`;
  else input = `<input name="${f.k}" type="${f.type || 'text'}" value="${esc(v)}" ${f.step ? `step="${f.step}"` : (f.type === 'number' ? 'step="any"' : '')} ${f.req ? 'required' : ''}>`;
  return `<label class="${cls}"><span>${f.label}</span>${input}</label>`;
}
function formModal(title, fields, values, onSave, extra = '') {
  openModal(`<h2>${title}</h2><form id="mform"><div class="form-grid">${fields.map(f => field(f, values?.[f.k])).join('')}</div>${extra}
  <div class="actions"><button type="button" onclick="closeModal()">Cancel</button><button class="primary" type="submit">Save / സേവ്</button></div></form>`);
  $('#mform').onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.target), out = {};
    fields.forEach(f => { const v = fd.get(f.k); out[f.k] = f.type === 'number' ? num(v) : (v ?? '').toString().trim(); });
    if (onSave(out) !== false) { save(); closeModal(); route(); }
  };
}
const warn = msg => toast(msg, true);
// In-page yes/no dialog (browser pop-ups are blocked inside the CRM frame)
function ask(msg, ok = 'Yes', typeWord) {
  return new Promise(res => {
    openModal(`<h2>${msg}</h2>${typeWord ? `<label class="f"><span>Type ${typeWord} to confirm</span><input id="askTxt" autocomplete="off"></label>` : ''}
      <div class="actions"><button id="askNo">Cancel</button><button id="askYes" class="primary">${ok}</button></div>`);
    $('#askNo').onclick = () => { closeModal(); res(false); };
    $('#askYes').onclick = () => { if (typeWord && $('#askTxt').value.trim() !== typeWord) return warn('Type ' + typeWord); closeModal(); res(true); };
  });
}
async function confirmDel(what, fn) { if (await ask(`Delete this ${what}? / ഇത് ഡിലീറ്റ് ചെയ്യണോ?`, 'Delete')) { fn(); save(); route(); toast('Deleted'); } }

function table(cols, rows, emptyMsg = 'Nothing here yet / ഇവിടെ ഒന്നുമില്ല') {
  if (!rows.length) return `<div class="table-wrap"><div class="empty">${emptyMsg}</div></div>`;
  return `<div class="table-wrap"><table><thead><tr>${cols.map(c => `<th class="${c.r ? 'r' : ''}">${c.h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${cols.map(c => `<td class="${c.r ? 'r' : ''}">${c.f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const custOpts = () => [['', '— Select customer —'], ...db.customers.map(c => [c.id, c.name + (c.phone ? ' · ' + c.phone : '')])];
const supOpts = () => [['', '— Select supplier —'], ...db.suppliers.map(s => [s.id, s.name])];
const projOpts = () => [['', '— General (no project) —'], ...db.quotes.map(q => [q.id, `${q.no} · ${custName(q.customerId)} · ${q.project || ''}`])];

/* ================= DEPARTMENT DASHBOARD ================= */
VIEWS.dashboard = () => {
  setHead(bi('Accounts & Finance Dashboard', 'അക്കൗണ്ട്സ് & ഫിനാൻസ്'), `<a class="btn" href="#calculator">Calculator</a><a class="btn primary" href="#quote/new">+ New Quotation</a>`);
  const t = today(), mFrom = t.slice(0, 8) + '01';
  const inM = d => inRange(d, mFrom, t);
  const recv = sum(db.invoices, i => docTotals(i).grand - invPaid(i));
  const pay = sum(db.suppliers, s => supplierBalance(s.id).bal);
  const open = db.quotes.filter(q => q.status === 'Draft' || q.status === 'Sent');
  const mQuotes = db.quotes.filter(q => inM(q.date));
  const mApproved = db.quotes.filter(q => q.status === 'Approved' && inM(q.date));
  const decided = db.quotes.filter(q => q.status === 'Approved' || q.status === 'Rejected');
  const conv = decided.length ? db.quotes.filter(q => q.status === 'Approved').length / decided.length * 100 : 0;
  const mBilled = sum(db.invoices.filter(i => inM(i.date)), i => docTotals(i).grand);
  const mCollected = sum(db.invoices.flatMap(i => i.payments || []).filter(p => inM(p.date)), p => p.amount);
  const mSupPaid = sum(db.supplierPayments.filter(p => inM(p.date)), p => p.amount);
  const kpi = (l, v, s = '', cls = '') => `<div class="kpi"><div class="l">${l}</div><div class="v ${cls}">${v}</div><div class="s">${s}</div></div>`;
  const lowMargin = db.quotes.filter(q => q.status !== 'Rejected' && docTotals(q).taxable > 0 && docTotals(q).marginPct < 15);
  const dues = db.invoices.map(i => ({ i, bal: docTotals(i).grand - invPaid(i) })).filter(x => x.bal > 0.5).sort((a, b) => b.bal - a.bal);
  const sup = db.suppliers.map(s => ({ s, bal: supplierBalance(s.id).bal })).filter(x => x.bal > 0.5).sort((a, b) => b.bal - a.bal);

  $('#view').innerHTML = `
  <div class="grid g4">
    ${kpi('Open quotations <span class="ml">തുറന്ന ക്വട്ടേഷൻ</span>', inr(sum(open, q => docTotals(q).grand)), open.length + ' pending (Draft / Sent)')}
    ${kpi('Quotes this month <span class="ml">ഈ മാസം</span>', mQuotes.length, mApproved.length + ' approved · ' + inr(sum(mApproved, q => docTotals(q).grand)))}
    ${kpi('Conversion rate', pct(conv), 'Approved ÷ decided quotes')}
    ${kpi('Avg. quote margin <span class="ml">ശരാശരി മാർജിൻ</span>', pct(open.length ? sum(open, q => docTotals(q).profit) / Math.max(1, sum(open, q => docTotals(q).taxable)) * 100 : 0), 'On open quotations')}
    ${kpi('Billed this month <span class="ml">ബിൽ ചെയ്തത്</span>', inr(mBilled), 'Incl. GST')}
    ${kpi('Collected this month <span class="ml">ലഭിച്ചത്</span>', inr(mCollected), '', 'pos')}
    ${kpi('Receivables <span class="ml">കിട്ടാനുള്ളത്</span>', inr(recv), dues.length + ' invoices pending', recv > 0 ? 'warn' : '')}
    ${kpi('Payables <span class="ml">കൊടുക്കാനുള്ളത്</span>', inr(pay), 'Paid this month ' + inr(mSupPaid), pay > 0 ? 'neg' : '')}
  </div>
  <div class="grid g2 mt">
    <div class="card"><h3>Pending collections <span class="ml">പിരിക്കാനുള്ളത്</span></h3>
      ${table([{ h: 'Invoice', f: x => `<a href="#invoice/${x.i.id}">${esc(x.i.no)}</a>` }, { h: 'Customer', f: x => esc(custName(x.i.customerId)) }, { h: 'Balance', r: 1, f: x => `<b class="warn">${inr(x.bal)}</b>` }, { h: '', r: 1, f: x => `<button class="sm" onclick="addPayment('${x.i.id}')">+ Payment</button>` }], dues, 'No pending collections 👍')}
    </div>
    <div class="card"><h3>Supplier dues <span class="ml">സപ്ലയർ ബാക്കി</span></h3>
      ${table([{ h: 'Supplier', f: x => esc(x.s.name) }, { h: 'Balance', r: 1, f: x => `<b class="neg">${inr(x.bal)}</b>` }, { h: '', r: 1, f: x => `<button class="sm" onclick="supPayForm('${x.s.id}')">Pay</button>` }], sup, 'No supplier dues 👍')}
    </div>
  </div>
  <div class="card"><h3>⚠ Low-margin quotations (&lt;15%) <span class="ml">കുറഞ്ഞ മാർജിൻ</span></h3>
    ${table([{ h: 'Quote', f: q => `<a href="#quote/${q.id}">${esc(q.no)}</a>` }, { h: 'Customer', f: q => esc(custName(q.customerId)) }, { h: 'Status', f: q => `<span class="badge b-${q.status}">${q.status}</span>` }, { h: 'Value', r: 1, f: q => inr(docTotals(q).taxable) }, { h: 'Margin', r: 1, f: q => `<b class="neg">${pct(docTotals(q).marginPct)}</b>` }], lowMargin, 'All quotations are above 15% margin 👍')}
  </div>
  <div class="card"><h3>Project-wise costing (approved quotations) <span class="ml">പ്രോജക്ട് കോസ്റ്റിംഗ്</span></h3>${projectTable()}</div>`;
};
function projectTable() {
  const qs = db.quotes.filter(q => q.status === 'Approved');
  return table([
    { h: 'Project', f: q => `<a href="#quote/${q.id}">${esc(q.no)}</a><br><small class="muted">${esc(custName(q.customerId))} · ${esc(q.project)}</small>` },
    { h: 'Quoted', r: 1, f: q => inr(projectPnl(q).quoted) },
    { h: 'Est. profit', r: 1, f: q => inr(projectPnl(q).estProfit) },
    { h: 'Billed', r: 1, f: q => inr(projectPnl(q).billed) },
    { h: 'Actual purchases', r: 1, f: q => inr(projectPnl(q).purchases) },
    { h: 'Billed − purchases', r: 1, f: q => { const p = projectPnl(q); return `<b class="${p.actualProfit >= 0 ? 'pos' : 'neg'}">${inr(p.actualProfit)}</b>`; } }
  ], qs, 'No approved projects yet');
}

/* ================= QUICK CALCULATOR ================= */
VIEWS.calculator = () => {
  setHead(bi('Quick Quotation Calculator', 'ദ്രുത ക്വട്ടേഷൻ കാൽക്കുലേറ്റർ'));
  const prodOpts = `<option value="">— Custom item —</option>` + db.products.map(p => `<option value="${p.id}">${esc(p.name)} (${p.unit})</option>`).join('');
  $('#view').innerHTML = `
  <div class="grid g2">
    <div class="card calc-box">
      <h3>Item calculator <span class="ml">ഐറ്റം കണക്ക്</span></h3>
      <div class="form-grid">
        <label class="f full"><span>Pick from Rate Master (optional)</span><select id="c_prod">${prodOpts}</select></label>
        <label class="f"><span>Unit</span><select id="c_unit">${UNITS.map(u => `<option>${u}</option>`).join('')}</select></label>
        <label class="f"><span>Nos / Qty</span><input id="c_nos" type="number" step="any" value="1"></label>
        <label class="f"><span>Length / Width (ft)</span><input id="c_l" type="number" step="any" value="8"></label>
        <label class="f"><span>Height (ft)</span><input id="c_h" type="number" step="any" value="7"></label>
        <label class="f"><span>Supplier DP / cost per unit (₹)</span><input id="c_dp" type="number" step="any" value="1200"></label>
        <label class="f"><span>Margin %</span><input id="c_m" type="number" step="any" value="${db.settings.defaultMargin}"></label>
        <label class="f"><span>Discount to customer (₹)</span><input id="c_d" type="number" step="any" value="0"></label>
        <label class="f"><span>GST %</span><input id="c_g" type="number" step="any" value="${db.settings.gstPct}"></label>
      </div>
    </div>
    <div class="card"><h3>Result <span class="ml">ഫലം</span></h3><div id="c_out"></div>
      <div class="card mt" style="background:#fafbfc"><h3>Reverse: target price → margin <span class="ml">വില → മാർജിൻ</span></h3>
        <div class="form-grid">
          <label class="f"><span>Cost (DP) ₹</span><input id="r_dp" type="number" step="any" value="1200"></label>
          <label class="f"><span>Selling rate ₹</span><input id="r_sp" type="number" step="any" value="1600"></label>
        </div><div id="r_out" class="mt"></div></div>
    </div>
  </div>
  <p class="muted">Tip: For wardrobes / kitchen cabinets use <b>sqft</b> (L × H × Nos). For lofts, skirting, profiles use <b>rft</b>. Hardware → <b>nos</b>/<b>set</b>.</p>`;
  const calc = () => {
    const it = { unit: $('#c_unit').value, l: $('#c_l').value, h: $('#c_h').value, nos: $('#c_nos').value, dp: $('#c_dp').value };
    it.rate = rateFrom(it.dp, $('#c_m').value);
    const c = lineCalc(it);
    const taxable = c.amount - num($('#c_d').value), gst = taxable * num($('#c_g').value) / 100;
    const profit = taxable - c.cost;
    $('#c_out').innerHTML = `<table class="sum-table">
      <tr><td>Quantity</td><td class="r">${c.qty} ${it.unit}</td></tr>
      <tr><td>Selling rate / unit <span class="ml">വിൽപ്പന നിരക്ക്</span></td><td class="r"><b>${inr2(c.rate)}</b></td></tr>
      <tr><td>Total cost (DP) <span class="ml">ചെലവ്</span></td><td class="r">${inr(c.cost)}</td></tr>
      <tr><td>Amount before discount</td><td class="r">${inr(c.amount)}</td></tr>
      <tr><td>Taxable value</td><td class="r">${inr(taxable)}</td></tr>
      <tr><td>GST</td><td class="r">${inr(gst)}</td></tr>
      <tr class="big"><td>Customer pays <span class="ml">ആകെ</span></td><td class="r">${inr(Math.round(taxable + gst))}</td></tr>
      <tr><td>Profit <span class="ml">ലാഭം</span></td><td class="r ${profit >= 0 ? 'pos' : 'neg'}"><b>${inr(profit)}</b> (${taxable ? pct(profit / taxable * 100) : '0%'} on sale)</td></tr>
    </table>`;
  };
  const rev = () => { const dp = num($('#r_dp').value), sp = num($('#r_sp').value); $('#r_out').innerHTML = dp ? `Markup on cost: <b>${pct((sp / dp - 1) * 100)}</b> · Margin on sale: <b>${sp ? pct((sp - dp) / sp * 100) : '—'}</b> · Profit/unit: <b>${inr2(sp - dp)}</b>` : ''; };
  $('#c_prod').onchange = e => { const p = byId(db.products, e.target.value); if (p) { $('#c_unit').value = p.unit; $('#c_dp').value = p.dp; $('#c_m').value = p.margin; } calc(); };
  document.querySelectorAll('.calc-box input,.calc-box select').forEach(el => el.oninput = calc);
  ['#r_dp', '#r_sp'].forEach(s => $(s).oninput = rev);
  calc(); rev();
};

/* ================= QUOTATIONS & INVOICES (shared editor) ================= */
VIEWS.quotes = () => {
  setHead(bi('Quotations / Estimates', 'ക്വട്ടേഷനുകൾ'), `<a class="btn primary" href="#quote/new">+ New Quotation</a>`);
  const f = SS.get('q_filter') || '';
  const s = (SS.get('q_search') || '').toLowerCase();
  const rows = db.quotes.filter(q => (!f || q.status === f) && (!s || (q.no + custName(q.customerId) + q.project).toLowerCase().includes(s))).sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no));
  const cols = [
    { h: 'No.', f: q => `<a href="#quote/${q.id}"><b>${esc(q.no)}</b></a>` },
    { h: 'Date', f: q => fdate(q.date) },
    { h: 'Customer', f: q => esc(custName(q.customerId)) },
    { h: 'Project', f: q => esc(q.project) },
    { h: 'Status', f: q => `<span class="badge b-${q.status}">${q.status}</span>` },
    { h: 'Amount', r: 1, f: q => inr(docTotals(q).grand) }
  ];
  if (isOwner()) cols.push({ h: 'Profit', r: 1, f: q => { const t = docTotals(q); return `<span class="${t.marginPct < 15 ? 'neg' : 'pos'}">${inr(t.profit)} · ${pct(t.marginPct)}</span>`; } });
  cols.push({ h: '', r: 1, f: q => `<button class="sm keep" onclick="printDoc('quote','${q.id}')">Print</button> <button class="sm" onclick="dupQuote('${q.id}')">Copy</button>` });
  $('#view').innerHTML = `<div class="toolbar"><input id="qs" placeholder="Search no / customer / project" value="${esc(s)}">
    <select id="qf"><option value="">All status</option>${Q_STATUS.map(x => `<option ${x === f ? 'selected' : ''}>${x}</option>`).join('')}</select></div>${table(cols, rows)}`;
  $('#qs').oninput = e => { SS.set('q_search', e.target.value); clearTimeout(VIEWS._t); VIEWS._t = setTimeout(() => { route(); const el = $('#qs'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 300); };
  $('#qf').onchange = e => { SS.set('q_filter', e.target.value); route(); };
};
VIEWS.invoices = () => {
  setHead(bi('Billing / Invoices', 'ബില്ലുകൾ'), `<a class="btn primary" href="#invoice/new">+ New Invoice</a>`);
  const rows = [...db.invoices].sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no));
  $('#view').innerHTML = table([
    { h: 'No.', f: i => `<a href="#invoice/${i.id}"><b>${esc(i.no)}</b></a>` },
    { h: 'Date', f: i => fdate(i.date) },
    { h: 'Customer', f: i => esc(custName(i.customerId)) },
    { h: 'Project', f: i => esc(i.project) },
    { h: 'Total', r: 1, f: i => inr(docTotals(i).grand) },
    { h: 'Received', r: 1, f: i => inr(invPaid(i)) },
    { h: 'Balance', r: 1, f: i => `<b>${inr(docTotals(i).grand - invPaid(i))}</b>` },
    { h: 'Status', f: i => `<span class="badge b-${invStatus(i)}">${invStatus(i)}</span>` },
    { h: '', r: 1, f: i => `<button class="sm" onclick="addPayment('${i.id}')">+ Payment</button> <button class="sm keep" onclick="printDoc('invoice','${i.id}')">Print</button>` }
  ], rows);
};
VIEWS.quote = id => docEditor('quote', id);
VIEWS.invoice = id => docEditor('invoice', id);

let draft = null; // document being edited
function newDoc(kind) {
  const s = db.settings;
  return kind === 'quote'
    ? { id: uid(), no: nextNo(s.quotePrefix, db.quotes), date: today(), customerId: '', project: '', status: 'Draft', items: [blankItem()], discount: 0, gstPct: s.gstPct, notes: '', terms: s.terms }
    : { id: uid(), no: nextNo(s.invPrefix, db.invoices), date: today(), customerId: '', quoteId: '', project: '', items: [blankItem()], discount: 0, gstPct: s.gstPct, notes: '', terms: s.terms, payments: [] };
}
function blankItem(p) {
  const m = p ? p.margin : db.settings.defaultMargin, dp = p ? p.dp : 0;
  return { prodId: p?.id || '', desc: p?.name || '', spec: p?.spec || '', unit: p?.unit || 'sqft', l: '', h: '', nos: 1, dp, margin: m, rate: rateFrom(dp, m) };
}
function docEditor(kind, id) {
  const list = kind === 'quote' ? db.quotes : db.invoices;
  if (id === 'new' || !id) {
    draft = newDoc(kind);
    const fromQ = SS.get('inv_from_quote');
    if (kind === 'invoice' && fromQ) {
      SS.del('inv_from_quote');
      const q = byId(db.quotes, fromQ);
      if (q) Object.assign(draft, { customerId: q.customerId, quoteId: q.id, project: q.project, items: structuredClone(q.items), discount: q.discount, gstPct: q.gstPct, notes: q.notes });
    }
  } else {
    const d = byId(list, id);
    if (!d) { location.hash = kind === 'quote' ? '#quotes' : '#invoices'; return; }
    draft = structuredClone(d);
  }
  draft._kind = kind;
  draft._isNew = !byId(list, draft.id);
  const title = kind === 'quote' ? bi('Quotation ' + draft.no, 'ക്വട്ടേഷൻ') : bi('Invoice ' + draft.no, 'ഇൻവോയ്സ്');
  let acts = `<a class="btn" href="#${kind === 'quote' ? 'quotes' : 'invoices'}">← Back</a>`;
  if (!draft._isNew) acts += `<button onclick="printDoc('${kind}','${draft.id}')">Print / PDF</button>`;
  if (kind === 'quote' && !draft._isNew) acts += `<button onclick="quoteToInvoice('${draft.id}')">→ Make Invoice</button>`;
  if (!draft._isNew) acts += `<button class="danger" onclick="delDoc()">Delete</button>`;
  acts += `<button class="primary" onclick="saveDoc()">Save / സേവ്</button>`;
  setHead(title, acts);
  renderDoc();
}
function renderDoc() {
  const d = draft, own = isOwner(), q = d._kind === 'quote';
  const prodOpts = id => `<option value="">— custom —</option>` + db.products.map(p => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${esc(p.name)}</option>`).join('');
  const rows = d.items.map((it, i) => {
    const c = lineCalc(it);
    return `<tr>
      <td>${i + 1}</td>
      <td style="min-width:200px"><select data-i="${i}" data-k="prodId" style="margin-bottom:4px">${prodOpts(it.prodId)}</select>
        <input data-i="${i}" data-k="desc" value="${esc(it.desc)}" placeholder="Item e.g. Wardrobe – master bedroom">
        <input data-i="${i}" data-k="spec" value="${esc(it.spec)}" placeholder="Spec e.g. 18mm BWP + 1mm laminate" style="margin-top:4px;font-size:12px"></td>
      <td><select data-i="${i}" data-k="unit" class="w-sm">${UNITS.map(u => `<option ${u === it.unit ? 'selected' : ''}>${u}</option>`).join('')}</select></td>
      <td><input data-i="${i}" data-k="l" type="number" step="any" class="w-xs" value="${esc(it.l)}" ${it.unit === 'sqft' || it.unit === 'rft' ? '' : 'disabled'}></td>
      <td><input data-i="${i}" data-k="h" type="number" step="any" class="w-xs" value="${esc(it.h)}" ${it.unit === 'sqft' ? '' : 'disabled'}></td>
      <td><input data-i="${i}" data-k="nos" type="number" step="any" class="w-xs" value="${esc(it.nos)}"></td>
      <td class="r" data-out="qty${i}">${c.qty}</td>
      ${own ? `<td class="owner-only"><input data-i="${i}" data-k="dp" type="number" step="any" class="w-md" value="${esc(it.dp)}"></td>
      <td class="owner-only"><input data-i="${i}" data-k="margin" type="number" step="any" class="w-xs" value="${esc(r2(it.margin))}"></td>` : ''}
      <td><input data-i="${i}" data-k="rate" type="number" step="any" class="w-md" value="${esc(it.rate)}" ${own ? '' : 'readonly'}></td>
      <td class="r" data-out="amt${i}"><b>${inr(c.amount)}</b></td>
      <td><button class="sm danger" onclick="rmItem(${i})">✕</button></td></tr>`;
  }).join('');
  const payBlock = !q ? `<div class="card"><h3>Payments received <span class="ml">ലഭിച്ച തുക</span> <button class="sm" style="float:right" onclick="addPayment('${d.id}', true)">+ Add payment</button></h3>
    ${table([{ h: 'Date', f: p => fdate(p.date) }, { h: 'Mode', f: p => esc(p.mode) }, { h: 'Ref', f: p => esc(p.ref) }, { h: 'Amount', r: 1, f: p => inr(p.amount) }, { h: '', r: 1, f: p => `<button class="sm danger" onclick="rmPayment('${p.id}')">✕</button>` }], d.payments || [], 'No payments yet')}</div>` : '';
  $('#view').innerHTML = `
  <div class="card"><div class="form-grid" style="grid-template-columns:repeat(4,1fr)">
    <label class="f"><span>No.</span><input id="d_no" value="${esc(d.no)}"></label>
    <label class="f"><span>Date</span><input id="d_date" type="date" value="${d.date}"></label>
    <label class="f"><span>Customer <a href="javascript:void 0" onclick="custForm(null,true)">+ new</a></span><select id="d_cust">${custOpts().map(([v, l]) => `<option value="${v}" ${v === d.customerId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    ${q ? `<label class="f"><span>Status</span><select id="d_status">${Q_STATUS.map(s => `<option ${s === d.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>`
      : `<label class="f"><span>Against quotation</span><select id="d_quote">${[['', '— none —'], ...db.quotes.map(x => [x.id, x.no + ' · ' + custName(x.customerId)])].map(([v, l]) => `<option value="${v}" ${v === d.quoteId ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`}
    <label class="f" style="grid-column:span 4"><span>Project / site <span class="ml">പ്രോജക്ട്</span></span><input id="d_project" value="${esc(d.project)}" placeholder="e.g. 3BHK interiors – Kakkanad villa"></label>
  </div></div>
  <div class="card"><h3>Items <span class="ml">ഐറ്റങ്ങൾ</span> ${own ? '<small class="muted" style="font-weight:400">· yellow columns are internal costing (hidden on print)</small>' : ''}</h3>
    <div class="table-wrap"><table class="items"><thead><tr><th>#</th><th>Item / Spec</th><th>Unit</th><th>L/W ft</th><th>H ft</th><th>Nos</th><th class="r">Qty</th>
    ${own ? '<th class="owner-only">Supplier DP ₹</th><th class="owner-only">Margin %</th>' : ''}<th>Rate ₹</th><th class="r">Amount</th><th></th></tr></thead>
    <tbody id="itemsBody">${rows}</tbody></table></div>
    <div class="toolbar mt"><button onclick="addItem()">+ Add item</button>
      ${own ? `<span class="muted">Apply margin to all:</span><input id="bulkM" type="number" step="any" style="width:80px;min-width:0" placeholder="%"><button onclick="bulkMargin()">Apply</button>` : ''}</div>
  </div>
  <div class="grid g2">
    <div class="card">
      <label class="f"><span>Notes (shown on print)</span><textarea id="d_notes">${esc(d.notes)}</textarea></label>
      <label class="f mt"><span>Terms & conditions</span><textarea id="d_terms" style="min-height:110px">${esc(d.terms)}</textarea></label>
    </div>
    <div class="card"><div id="totals"></div></div>
  </div>
  ${payBlock}`;
  bindDoc(); renderTotals();
}
function renderTotals() {
  const t = docTotals(draft), own = isOwner(), q = draft._kind === 'quote';
  const paid = q ? 0 : invPaid(draft);
  $('#totals').innerHTML = `<table class="sum-table">
    <tr><td>Sub total <span class="ml">ഉപ തുക</span></td><td class="r">${inr2(t.sub)}</td></tr>
    <tr><td>Discount <span class="ml">ഡിസ്കൗണ്ട്</span></td><td class="r"><input id="d_disc" type="number" step="any" value="${esc(draft.discount)}" style="width:120px;text-align:right"></td></tr>
    <tr><td>Taxable value</td><td class="r">${inr2(t.taxable)}</td></tr>
    <tr><td>GST % <input id="d_gst" type="number" step="any" value="${esc(draft.gstPct)}" style="width:60px"></td><td class="r">${inr2(t.gst)}</td></tr>
    <tr><td class="muted">Round off</td><td class="r muted">${inr2(t.roundOff)}</td></tr>
    <tr class="big"><td>Grand total <span class="ml">ആകെ തുക</span></td><td class="r">${inr(t.grand)}</td></tr>
    ${!q ? `<tr><td>Received</td><td class="r pos">${inr(paid)}</td></tr><tr><td><b>Balance due</b></td><td class="r"><b>${inr(t.grand - paid)}</b></td></tr>` : ''}
  </table>
  ${own ? `<div class="owner-only mt" style="padding:10px;border-radius:8px"><b>Internal costing · ആന്തരിക കണക്ക് (not printed)</b>
    <table class="sum-table"><tr><td>Total supplier cost (DP)</td><td class="r">${inr(t.cost)}</td></tr>
    <tr><td>Profit</td><td class="r ${t.profit >= 0 ? 'pos' : 'neg'}"><b>${inr(t.profit)}</b></td></tr>
    <tr><td>Margin on sale / Markup on cost</td><td class="r ${t.marginPct < 15 ? 'neg' : 'pos'}">${pct(t.marginPct)} / ${pct(t.markupPct)}</td></tr></table></div>` : ''}`;
  $('#d_disc').oninput = e => { draft.discount = num(e.target.value); refreshTotalsKeepFocus('#d_disc'); };
  $('#d_gst').oninput = e => { draft.gstPct = num(e.target.value); refreshTotalsKeepFocus('#d_gst'); };
}
function refreshTotalsKeepFocus(sel) { const el = $(sel), pos = el.selectionStart; renderTotals(); const n = $(sel); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } }
function bindDoc() {
  const d = draft;
  const map = { d_no: 'no', d_date: 'date', d_cust: 'customerId', d_status: 'status', d_project: 'project', d_notes: 'notes', d_terms: 'terms' };
  Object.entries(map).forEach(([id, k]) => { const el = document.getElementById(id); if (el) el.oninput = el.onchange = e => d[k] = e.target.value; });
  const dq = $('#d_quote');
  if (dq) dq.onchange = e => { d.quoteId = e.target.value; const q = byId(db.quotes, d.quoteId); if (q && !d.project) { d.project = q.project; $('#d_project').value = q.project; } };
  $('#itemsBody').querySelectorAll('[data-k]').forEach(el => {
    const ev = el.tagName === 'SELECT' ? 'onchange' : 'oninput';
    el[ev] = e => {
      const i = +el.dataset.i, k = el.dataset.k, it = d.items[i];
      it[k] = e.target.value;
      if (k === 'prodId') {
        const p = byId(db.products, it.prodId);
        if (p) Object.assign(it, { desc: p.name, spec: p.spec || '', unit: p.unit, dp: p.dp, margin: p.margin, rate: rateFrom(p.dp, p.margin) });
        return renderDoc();
      }
      if (k === 'unit') return renderDoc();
      if (k === 'dp' || k === 'margin') { it.rate = rateFrom(it.dp, it.margin); const r = el.closest('tr').querySelector('[data-k=rate]'); r.value = it.rate; }
      if (k === 'rate' && num(it.dp)) { it.margin = r2((num(it.rate) / num(it.dp) - 1) * 100); const m = el.closest('tr').querySelector('[data-k=margin]'); if (m) m.value = it.margin; }
      const c = lineCalc(it);
      document.querySelector(`[data-out=qty${i}]`).textContent = c.qty;
      document.querySelector(`[data-out=amt${i}]`).innerHTML = `<b>${inr(c.amount)}</b>`;
      renderTotals();
    };
  });
}
function addItem() { draft.items.push(blankItem()); renderDoc(); }
function rmItem(i) { draft.items.splice(i, 1); if (!draft.items.length) draft.items.push(blankItem()); renderDoc(); }
function bulkMargin() { const m = num($('#bulkM').value); draft.items.forEach(it => { it.margin = m; it.rate = rateFrom(it.dp, m); }); renderDoc(); toast('Margin ' + m + '% applied'); }
function saveDoc(silent) {
  const d = draft, list = d._kind === 'quote' ? db.quotes : db.invoices;
  if (!d.customerId) { warn('Please select a customer / ഉപഭോക്താവിനെ തിരഞ്ഞെടുക്കുക'); return false; }
  if (list.some(x => x.no === d.no && x.id !== d.id)) { warn('This number is already used'); return false; }
  const clean = structuredClone(d); delete clean._kind; delete clean._isNew;
  clean.items = clean.items.filter(it => it.desc || num(it.rate));
  const i = list.findIndex(x => x.id === d.id);
  if (i >= 0) list[i] = clean; else list.push(clean);
  if (clean.quoteId && d._kind === 'invoice') { const q = byId(db.quotes, clean.quoteId); if (q && q.status !== 'Approved') q.status = 'Approved'; }
  save();
  if (!silent) { toast('Saved ✓'); location.hash = `#${d._kind}/${d.id}`; if (!d._isNew) route(); }
  return true;
}
function delDoc() {
  const d = draft, kind = d._kind;
  confirmDel(kind, () => {
    if (kind === 'quote') db.quotes = db.quotes.filter(x => x.id !== d.id);
    else db.invoices = db.invoices.filter(x => x.id !== d.id);
    location.hash = kind === 'quote' ? '#quotes' : '#invoices';
  });
}
async function quoteToInvoice(qid) {
  if (draft && draft._kind === 'quote' && saveDoc(true) === false) return;
  const ex = db.invoices.find(i => i.quoteId === qid);
  if (ex && !(await ask(`Invoice ${ex.no} already exists for this quotation. Create another (e.g. a stage bill)?`, 'Create another'))) { location.hash = '#invoice/' + ex.id; return; }
  SS.set('inv_from_quote', qid);
  location.hash = '#invoice/new';
}
function dupQuote(id) {
  const q = structuredClone(byId(db.quotes, id));
  Object.assign(q, { id: uid(), no: nextNo(db.settings.quotePrefix, db.quotes), date: today(), status: 'Draft' });
  db.quotes.push(q); save(); location.hash = '#quote/' + q.id; toast('Copied as ' + q.no);
}
function addPayment(invId, inEditor) {
  const inv = inEditor ? draft : byId(db.invoices, invId);
  const bal = docTotals(inv).grand - invPaid(inv);
  formModal(bi('Add payment received', 'പണം ലഭിച്ചു'), [
    { k: 'date', label: 'Date', type: 'date', def: today() },
    { k: 'amount', label: 'Amount ₹', type: 'number', def: Math.max(0, bal), req: 1 },
    { k: 'mode', label: 'Mode', type: 'select', opts: ['Cash', 'UPI', 'Bank transfer', 'Cheque', 'Card'] },
    { k: 'ref', label: 'Reference / Txn ID' }
  ], {}, v => {
    v.id = uid();
    inv.payments = inv.payments || [];
    inv.payments.push(v);
    if (inEditor) {
      const saved = byId(db.invoices, inv.id);
      if (saved) { saved.payments = structuredClone(inv.payments); } else if (saveDoc(true) === false) { inv.payments.pop(); return false; }
      setTimeout(() => { location.hash = '#invoice/' + inv.id; }, 0);
    }
    toast('Payment added');
  });
}
async function rmPayment(pid) {
  if (!(await ask('Remove this payment? / ഈ പേയ്മെന്റ് മാറ്റണോ?', 'Remove'))) return;
  draft.payments = draft.payments.filter(p => p.id !== pid);
  const saved = byId(db.invoices, draft.id); if (saved) { saved.payments = structuredClone(draft.payments); save(); }
  renderDoc();
}

/* ---------------- print (bilingual) ---------------- */
function amountWords(n) {
  n = Math.round(n);
  if (!n) return 'Zero';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = x => x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : '');
  const three = x => (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  const parts = [];
  const cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3;
  if (cr) parts.push(three(cr) + ' Crore'); if (lk) parts.push(two(lk) + ' Lakh'); if (th) parts.push(two(th) + ' Thousand'); if (n) parts.push(three(n));
  return parts.join(' ');
}
function printDoc(kind, id) {
  const d = byId(kind === 'quote' ? db.quotes : db.invoices, id);
  if (!d) return;
  const s = db.settings, c = byId(db.customers, d.customerId) || {}, t = docTotals(d);
  const q = kind === 'quote';
  const items = d.items.map((it, i) => {
    const lc = lineCalc(it);
    const size = it.unit === 'sqft' ? `${num(it.l)} × ${num(it.h)} ft${num(it.nos) > 1 ? ' × ' + it.nos : ''}` : it.unit === 'rft' ? `${num(it.l)} ft${num(it.nos) > 1 ? ' × ' + it.nos : ''}` : '';
    return `<tr><td>${i + 1}</td><td><b>${esc(it.desc)}</b>${it.spec ? `<br><small>${esc(it.spec)}</small>` : ''}${size ? `<br><small>Size: ${size}</small>` : ''}</td>
      <td class="r">${lc.qty} ${it.unit}</td><td class="r">${inr2(lc.rate)}</td><td class="r">${inr2(lc.amount)}</td></tr>`;
  }).join('');
  const paid = q ? 0 : invPaid(d);
  $('#print').innerHTML = `
  <div class="no-print-bar"><button onclick="endPrint()">← Back</button><button class="primary" onclick="window.print()">Print / Save PDF</button></div>
  <div class="doc">
    <div class="doc-head">
      <div><h1>${esc(s.company)}</h1><div>${esc(s.legal)}</div><div style="white-space:pre-line">${esc(s.address)}</div>
        <div>${esc(s.phone)} ${s.email ? '· ' + esc(s.email) : ''}</div>${s.gstin ? `<div>GSTIN: ${esc(s.gstin)}</div>` : ''}</div>
      <div class="doc-title"><h2>${q ? 'QUOTATION' : (s.gstin ? 'TAX INVOICE' : 'INVOICE')}</h2><div class="ml" style="font-size:14px">${q ? 'ക്വട്ടേഷൻ / എസ്റ്റിമേറ്റ്' : 'ഇൻവോയ്സ് / ബിൽ'}</div>
        <div class="mt">No / നമ്പർ: <b>${esc(d.no)}</b></div><div>Date / തീയതി: ${fdate(d.date)}</div>
        ${q ? `<div>Valid for / സാധുത: ${s.validityDays} days</div>` : ''}</div>
    </div>
    <div style="display:flex;justify-content:space-between;margin-bottom:14px">
      <div><small class="muted">To / ഉപഭോക്താവ്</small><br><b>${esc(c.name)}</b><br><span style="white-space:pre-line">${esc(c.address)}</span><br>${esc(c.phone)}${c.gstin ? '<br>GSTIN: ' + esc(c.gstin) : ''}</div>
      <div style="text-align:right"><small class="muted">Project / പ്രോജക്ട്</small><br><b>${esc(d.project)}</b></div>
    </div>
    <table><thead><tr><th>#</th><th>Description / വിവരണം</th><th class="r">Qty / അളവ്</th><th class="r">Rate / നിരക്ക്</th><th class="r">Amount / തുക</th></tr></thead><tbody>${items}</tbody></table>
    <div style="display:flex;justify-content:space-between;margin-top:12px;gap:20px">
      <div style="flex:1"><small class="muted">Amount in words / തുക അക്ഷരത്തിൽ</small><br><b>Rupees ${amountWords(t.grand)} Only</b>
        ${d.notes ? `<p><b>Notes / കുറിപ്പ്:</b><br><span style="white-space:pre-line">${esc(d.notes)}</span></p>` : ''}</div>
      <table class="tot" style="width:300px">
        <tr><td>Sub total / ഉപ തുക</td><td class="r">${inr2(t.sub)}</td></tr>
        ${t.disc ? `<tr><td>Discount / ഡിസ്കൗണ്ട്</td><td class="r">− ${inr2(t.disc)}</td></tr><tr><td>Taxable value</td><td class="r">${inr2(t.taxable)}</td></tr>` : ''}
        ${num(d.gstPct) ? `<tr><td>CGST ${num(d.gstPct) / 2}%</td><td class="r">${inr2(t.gst / 2)}</td></tr><tr><td>SGST ${num(d.gstPct) / 2}%</td><td class="r">${inr2(t.gst / 2)}</td></tr>` : ''}
        ${Math.abs(t.roundOff) > 0.001 ? `<tr><td>Round off</td><td class="r">${inr2(t.roundOff)}</td></tr>` : ''}
        <tr><td style="border-top:2px solid #333"><b>Grand total / ആകെ</b></td><td class="r" style="border-top:2px solid #333"><b>${inr(t.grand)}</b></td></tr>
        ${!q && paid ? `<tr><td>Received / ലഭിച്ചത്</td><td class="r">${inr(paid)}</td></tr><tr><td><b>Balance / ബാക്കി</b></td><td class="r"><b>${inr(t.grand - paid)}</b></td></tr>` : ''}
      </table>
    </div>
    ${d.terms ? `<div class="mt"><b>Terms & Conditions / നിബന്ധനകൾ</b><div style="white-space:pre-line;font-size:12px">${esc(d.terms)}</div></div>` : ''}
    <div class="sign"><div>Customer signature<br><span class="ml">ഉപഭോക്താവിന്റെ ഒപ്പ്</span></div><div style="text-align:right">For ${esc(s.company)}<br><br><br>Authorised signatory<br><span class="ml">അംഗീകൃത ഒപ്പ്</span></div></div>
  </div>`;
  document.body.classList.add('printing');
  window.scrollTo(0, 0);
}
function endPrint() { document.body.classList.remove('printing'); $('#print').innerHTML = ''; }

/* ================= CUSTOMERS ================= */
const CUST_F = [
  { k: 'name', label: 'Name / പേര്', req: 1 }, { k: 'phone', label: 'Phone / ഫോൺ' },
  { k: 'email', label: 'Email' }, { k: 'gstin', label: 'GSTIN (if business)' },
  { k: 'source', label: 'Lead source', type: 'select', opts: ['Walk-in', 'Referral', 'Instagram', 'Facebook', 'Google', 'Website', 'Other'] },
  { k: 'stage', label: 'Stage', type: 'select', opts: ['Lead', 'Site visit', 'Design', 'Quoted', 'Won', 'Lost'] },
  { k: 'address', label: 'Address / വിലാസം', type: 'textarea', full: 1 }, { k: 'note', label: 'Notes', type: 'textarea', full: 1 }
];
function custForm(id, fromDoc) {
  const c = id ? byId(db.customers, id) : null;
  formModal(c ? 'Edit customer' : bi('New customer', 'പുതിയ ഉപഭോക്താവ്'), CUST_F, c || {}, v => {
    if (c) Object.assign(c, v); else { const n = { id: uid(), created: today(), ...v }; db.customers.push(n); if (fromDoc && draft) draft.customerId = n.id; }
    if (fromDoc) { save(); closeModal(); renderDoc(); return false; }
  });
}
VIEWS.customers = () => {
  setHead(bi('Customers', 'ഉപഭോക്താക്കൾ'), `<button class="primary" onclick="custForm()">+ New Customer</button>`);
  $('#view').innerHTML = table([
    { h: 'Name', f: c => `<b>${esc(c.name)}</b><br><small class="muted">${esc(c.phone)}</small>` },
    { h: 'Stage', f: c => `<span class="badge">${esc(c.stage || 'Lead')}</span>` },
    { h: 'Source', f: c => esc(c.source) },
    { h: 'Quotes', r: 1, f: c => db.quotes.filter(q => q.customerId === c.id).length },
    { h: 'Billed', r: 1, f: c => inr(customerBalance(c.id).billed) },
    { h: 'Received', r: 1, f: c => inr(customerBalance(c.id).paid) },
    { h: 'Balance', r: 1, f: c => { const b = customerBalance(c.id).bal; return `<b class="${b > 0 ? 'warn' : ''}">${inr(b)}</b>`; } },
    { h: '', r: 1, f: c => `${c.phone ? `<a class="btn sm" target="_blank" href="https://wa.me/${esc(String(c.phone).replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'))}">WhatsApp</a> ` : ''}<button class="sm" onclick="custForm('${c.id}')">Edit</button> <button class="sm danger" onclick="delCust('${c.id}')">✕</button>` }
  ], db.customers);
};
function delCust(id) {
  if (db.quotes.some(q => q.customerId === id) || db.invoices.some(i => i.customerId === id)) return warn('This customer has quotations/invoices. Delete those first.');
  confirmDel('customer', () => db.customers = db.customers.filter(c => c.id !== id));
}

/* ================= SUPPLIERS ================= */
const SUP_F = [
  { k: 'name', label: 'Supplier name', req: 1 }, { k: 'phone', label: 'Phone' },
  { k: 'category', label: 'Supplies', type: 'select', opts: PUR_CATS }, { k: 'gstin', label: 'GSTIN' },
  { k: 'bank', label: 'Bank / UPI details', full: 1 }, { k: 'address', label: 'Address', type: 'textarea', full: 1 }
];
function supForm(id) {
  const s = id ? byId(db.suppliers, id) : null;
  formModal(s ? 'Edit supplier' : bi('New supplier', 'പുതിയ സപ്ലയർ'), SUP_F, s || {}, v => { if (s) Object.assign(s, v); else db.suppliers.push({ id: uid(), ...v }); });
}
VIEWS.suppliers = () => {
  setHead(bi('Suppliers & Payables', 'സപ്ലയർമാരും കൊടുക്കാനുള്ളതും'), `<button onclick="supPayForm()">+ Pay supplier</button><button class="primary" onclick="supForm()">+ New Supplier</button>`);
  const total = sum(db.suppliers, s => supplierBalance(s.id).bal);
  $('#view').innerHTML = `<div class="grid g3" style="margin-bottom:14px">
    <div class="kpi"><div class="l">Total purchases</div><div class="v">${inr(sum(db.purchases, p => p.total))}</div></div>
    <div class="kpi"><div class="l">Total paid</div><div class="v">${inr(sum(db.supplierPayments, p => p.amount))}</div></div>
    <div class="kpi"><div class="l">Outstanding payable <span class="ml">കൊടുക്കാനുള്ളത്</span></div><div class="v neg">${inr(total)}</div></div></div>
  ${table([
    { h: 'Supplier', f: s => `<b>${esc(s.name)}</b><br><small class="muted">${esc(s.category)} · ${esc(s.phone)}</small>` },
    { h: 'Purchases', r: 1, f: s => inr(supplierBalance(s.id).pur) },
    { h: 'Paid', r: 1, f: s => inr(supplierBalance(s.id).paid) },
    { h: 'Balance', r: 1, f: s => { const b = supplierBalance(s.id).bal; return `<b class="${b > 0 ? 'neg' : ''}">${inr(b)}</b>`; } },
    { h: '', r: 1, f: s => `<button class="sm" onclick="supLedger('${s.id}')">Ledger</button> <button class="sm" onclick="supPayForm('${s.id}')">Pay</button> <button class="sm" onclick="supForm('${s.id}')">Edit</button> <button class="sm danger" onclick="delSup('${s.id}')">✕</button>` }
  ], db.suppliers)}
  <div class="card mt"><h3>Recent supplier payments <span class="ml">സപ്ലയർ പേയ്മെന്റ്</span></h3>
  ${table([{ h: 'Date', f: p => fdate(p.date) }, { h: 'Supplier', f: p => esc(supName(p.supplierId)) }, { h: 'Mode', f: p => esc(p.mode) }, { h: 'Ref', f: p => esc(p.ref) }, { h: 'Amount', r: 1, f: p => inr(p.amount) },
    { h: '', r: 1, f: p => `<button class="sm danger" onclick="confirmDel('payment',()=>db.supplierPayments=db.supplierPayments.filter(x=>x.id!=='${p.id}'))">✕</button>` }],
    [...db.supplierPayments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30))}</div>`;
};
function supPayForm(sid) {
  formModal(bi('Pay supplier', 'സപ്ലയർക്ക് പണം നൽകി'), [
    { k: 'supplierId', label: 'Supplier', type: 'select', opts: supOpts(), def: sid || '' },
    { k: 'date', label: 'Date', type: 'date', def: today() },
    { k: 'amount', label: 'Amount ₹', type: 'number', def: sid ? Math.max(0, supplierBalance(sid).bal) : '', req: 1 },
    { k: 'mode', label: 'Mode', type: 'select', opts: ['Bank transfer', 'UPI', 'Cash', 'Cheque'] },
    { k: 'ref', label: 'Reference', full: 1 }
  ], {}, v => { if (!v.supplierId) { warn('Select supplier'); return false; } db.supplierPayments.push({ id: uid(), ...v }); toast('Payment recorded'); });
}
function supLedger(sid) {
  const s = byId(db.suppliers, sid);
  const tx = [
    ...db.purchases.filter(p => p.supplierId === sid).map(p => ({ date: p.date, desc: `Bill ${p.billNo || ''} · ${p.desc || ''}`, dr: 0, cr: num(p.total) })),
    ...db.supplierPayments.filter(p => p.supplierId === sid).map(p => ({ date: p.date, desc: `Paid (${p.mode}) ${p.ref || ''}`, dr: num(p.amount), cr: 0 }))
  ].sort((a, b) => a.date.localeCompare(b.date));
  let bal = 0;
  openModal(`<h2>Ledger · ${esc(s.name)} <span class="ml">ലെഡ്ജർ</span></h2>
  ${table([{ h: 'Date', f: x => fdate(x.date) }, { h: 'Particulars', f: x => esc(x.desc) }, { h: 'Bill (Cr)', r: 1, f: x => x.cr ? inr(x.cr) : '' }, { h: 'Paid (Dr)', r: 1, f: x => x.dr ? inr(x.dr) : '' }, { h: 'Balance', r: 1, f: x => { bal += x.cr - x.dr; return `<b>${inr(bal)}</b>`; } }], tx)}
  <div class="actions"><button onclick="closeModal()">Close</button></div>`);
}
function delSup(id) {
  if (db.purchases.some(p => p.supplierId === id)) return warn('This supplier has purchases. Delete those first.');
  confirmDel('supplier', () => db.suppliers = db.suppliers.filter(s => s.id !== id));
}

/* ================= PURCHASES ================= */
function purForm(id) {
  const p = id ? byId(db.purchases, id) : null;
  const F = [
    { k: 'date', label: 'Bill date', type: 'date', def: today() },
    { k: 'supplierId', label: 'Supplier', type: 'select', opts: supOpts() },
    { k: 'billNo', label: 'Supplier bill no.' },
    { k: 'category', label: 'Category', type: 'select', opts: PUR_CATS },
    { k: 'quoteId', label: 'For project (links to project profit)', type: 'select', opts: projOpts(), full: 1 },
    { k: 'desc', label: 'Description', full: 1 },
    { k: 'amount', label: 'Taxable amount ₹ (excl. GST)', type: 'number', req: 1 },
    { k: 'gstPct', label: 'GST %', type: 'number', def: 18 }
  ];
  formModal(p ? 'Edit purchase' : bi('New purchase bill', 'പുതിയ പർച്ചേസ് ബിൽ'), F, p || {}, v => {
    if (!v.supplierId) { warn('Select supplier'); return false; }
    v.total = r2(v.amount * (1 + v.gstPct / 100));
    if (p) Object.assign(p, v); else db.purchases.push({ id: uid(), ...v });
  }, `<p class="muted" style="font-size:12px">Total with GST is calculated automatically. The bill is added to the supplier's payable.</p>`);
}
VIEWS.purchases = () => {
  setHead(bi('Purchases', 'വാങ്ങലുകൾ'), `<button class="primary" onclick="purForm()">+ New Purchase</button>`);
  const rows = [...db.purchases].sort((a, b) => b.date.localeCompare(a.date));
  $('#view').innerHTML = table([
    { h: 'Date', f: p => fdate(p.date) },
    { h: 'Supplier', f: p => `<b>${esc(supName(p.supplierId))}</b><br><small class="muted">Bill ${esc(p.billNo)}</small>` },
    { h: 'Category', f: p => esc(p.category) },
    { h: 'Project', f: p => { const q = byId(db.quotes, p.quoteId); return q ? `<a href="#quote/${q.id}">${esc(q.no)}</a>` : '<span class="muted">General</span>'; } },
    { h: 'Description', f: p => esc(p.desc) },
    { h: 'Taxable', r: 1, f: p => inr(p.amount) },
    { h: 'Total', r: 1, f: p => `<b>${inr(p.total)}</b>` },
    { h: '', r: 1, f: p => `<button class="sm" onclick="purForm('${p.id}')">Edit</button> <button class="sm danger" onclick="confirmDel('purchase',()=>db.purchases=db.purchases.filter(x=>x.id!=='${p.id}'))">✕</button>` }
  ], rows);
};

/* ================= RATE MASTER ================= */
function prodForm(id) {
  const p = id ? byId(db.products, id) : null;
  formModal(p ? 'Edit rate item' : bi('New rate item', 'പുതിയ റേറ്റ് ഐറ്റം'), [
    { k: 'name', label: 'Item name', req: 1, full: 1 },
    { k: 'spec', label: 'Specification (shown on quote)', full: 1 },
    { k: 'category', label: 'Category', type: 'select', opts: ['Wardrobe', 'Kitchen', 'TV unit', 'Bed / Cot', 'Loft / Storage', 'Ceiling', 'Wall panel', 'Hardware', 'Glass', 'Labour', 'Other'] },
    { k: 'unit', label: 'Unit', type: 'select', opts: UNITS },
    { k: 'supplierId', label: 'Main supplier', type: 'select', opts: supOpts() },
    { k: 'dp', label: 'Supplier DP / cost per unit ₹', type: 'number', req: 1 },
    { k: 'margin', label: 'Margin %', type: 'number', def: db.settings.defaultMargin }
  ], p || {}, v => { if (p) Object.assign(p, v, { updated: today() }); else db.products.push({ id: uid(), updated: today(), ...v }); },
    `<div class="calc-box mt" id="pm_prev"></div>`);
  const prev = () => { const f = $('#mform'); const dp = num(f.dp.value), m = num(f.margin.value); $('#pm_prev').innerHTML = `Selling rate: <b>${inr2(rateFrom(dp, m))}</b> / ${f.unit.value} · Profit/unit: <b>${inr2(rateFrom(dp, m) - dp)}</b>`; };
  $('#mform').oninput = prev; prev();
}
VIEWS.products = () => {
  if (!isOwner()) {
    setHead(bi('Rate Master', 'റേറ്റ് മാസ്റ്റർ'));
    $('#view').innerHTML = table([{ h: 'Item', f: p => `<b>${esc(p.name)}</b><br><small class="muted">${esc(p.spec)}</small>` }, { h: 'Unit', f: p => p.unit }, { h: 'Selling rate', r: 1, f: p => inr2(rateFrom(p.dp, p.margin)) }], db.products);
    return;
  }
  setHead(bi('Rate Master — Supplier DP & Margin', 'റേറ്റ് മാസ്റ്റർ'), `<button onclick="bulkProdMargin()">Bulk margin / price update</button><button class="primary" onclick="prodForm()">+ New Item</button>`);
  $('#view').innerHTML = `<p class="muted">Keep supplier dealer price (DP) and your margin here. Quotations pick these up automatically. Updating a rate here does not change old quotations.</p>` + table([
    { h: 'Item', f: p => `<b>${esc(p.name)}</b><br><small class="muted">${esc(p.spec)}</small>` },
    { h: 'Category', f: p => esc(p.category) }, { h: 'Unit', f: p => p.unit },
    { h: 'Supplier', f: p => esc(supName(p.supplierId)) },
    { h: 'DP ₹', r: 1, f: p => inr2(p.dp) }, { h: 'Margin', r: 1, f: p => pct(p.margin) },
    { h: 'Selling rate ₹', r: 1, f: p => `<b>${inr2(rateFrom(p.dp, p.margin))}</b>` },
    { h: 'Updated', f: p => `<small>${fdate(p.updated)}</small>` },
    { h: '', r: 1, f: p => `<button class="sm" onclick="prodForm('${p.id}')">Edit</button> <button class="sm danger" onclick="confirmDel('item',()=>db.products=db.products.filter(x=>x.id!=='${p.id}'))">✕</button>` }
  ], db.products);
};
function bulkProdMargin() {
  const cats = ['All', ...new Set(db.products.map(p => p.category).filter(Boolean))];
  formModal(bi('Bulk update', 'ഒന്നിച്ച് മാറ്റുക'), [
    { k: 'cat', label: 'Category', type: 'select', opts: cats },
    { k: 'margin', label: 'Set margin % (leave blank to keep)' },
    { k: 'dpUp', label: 'Supplier price change % (e.g. 5 for +5%)', type: 'number', def: 0 }
  ], {}, v => {
    let n = 0;
    db.products.forEach(p => { if (v.cat !== 'All' && p.category !== v.cat) return; if (v.margin !== '') p.margin = num(v.margin); if (v.dpUp) p.dp = r2(p.dp * (1 + v.dpUp / 100)); p.updated = today(); n++; });
    toast(n + ' items updated');
  });
}

/* ================= SETTINGS ================= */
VIEWS.settings = () => {
  setHead(bi('Settings & Backup', 'ക്രമീകരണങ്ങൾ'));
  const s = db.settings;
  const F = [
    { k: 'company', label: 'Brand name' }, { k: 'legal', label: 'Legal entity' }, { k: 'phone', label: 'Phone' }, { k: 'email', label: 'Email' },
    { k: 'gstin', label: 'GSTIN' }, { k: 'gstPct', label: 'Default GST %', type: 'number' }, { k: 'defaultMargin', label: 'Default margin %', type: 'number' },
    { k: 'validityDays', label: 'Quote validity (days)', type: 'number' }, { k: 'quotePrefix', label: 'Quotation prefix' }, { k: 'invPrefix', label: 'Invoice prefix' },
    { k: 'address', label: 'Address', type: 'textarea', full: 1 }, { k: 'terms', label: 'Default terms & conditions', type: 'textarea', full: 1 }
  ];
  $('#view').innerHTML = `<div class="card"><h3>Company <span class="ml">സ്ഥാപനം</span></h3><form id="sform"><div class="form-grid">${F.map(f => field(f, s[f.k])).join('')}</div>
    <div class="actions"><button class="primary">Save settings</button></div></form></div>
  <div class="card"><h3>Backup & data <span class="ml">ബാക്കപ്പ്</span></h3>
    <p class="muted">Data is saved in this browser only. Download a backup regularly (daily is best), and keep it on Google Drive.</p>
    <div class="toolbar"><button class="primary" onclick="exportData()">⬇ Download backup (JSON)</button>
    <label class="btn">⬆ Restore from backup<input type="file" accept=".json" style="display:none" onchange="importData(this.files[0])"></label>
    <button class="danger" onclick="clearSample()">Clear all data (start fresh)</button></div></div>`;
  $('#sform').onsubmit = e => {
    e.preventDefault(); const fd = new FormData(e.target);
    F.forEach(f => s[f.k] = f.type === 'number' ? num(fd.get(f.k)) : fd.get(f.k));
    save(); toast('Settings saved ✓'); renderNav();
  };
};
function exportData() {
  const blob = new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `olo-homes-crm-backup-${today()}.json`; a.click();
}
function importData(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = async () => {
    let d;
    try { d = JSON.parse(r.result); if (!d.settings || !Array.isArray(d.quotes)) throw 0; } catch (e) { return warn('Not a valid Olo Homes CRM backup file'); }
    try { if (!(await ask('Replace ALL current data with this backup?', 'Replace'))) return; db = normalize(d); save(); toast('Backup restored'); route(); }
    catch (e) { warn('Could not restore backup'); }
  };
  r.readAsText(file);
}
async function clearSample() {
  if (!(await ask('This deletes ALL customers, quotations, invoices, purchases and supplier payments. Settings stay. Download a backup first.', 'Delete everything', 'DELETE'))) return;
  const s = db.settings; db = blank(); db.settings = s; save(); toast('All data cleared'); location.hash = '#dashboard'; route();
}

/* ================= SAMPLE DATA ================= */
function seed() {
  const d = blank();
  const t = new Date();
  const ds = n => { const x = new Date(t); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  const s1 = { id: uid(), name: 'Sample Plywood Traders', phone: '9800000001', category: 'Plywood / Board' };
  const s2 = { id: uid(), name: 'Sample Hardware Depot', phone: '9800000002', category: 'Hardware' };
  const s3 = { id: uid(), name: 'Sample Carpentry Team', phone: '9800000003', category: 'Labour (contract)' };
  d.suppliers.push(s1, s2, s3);
  const P = (name, spec, category, unit, dp, margin, sup) => ({ id: uid(), name, spec, category, unit, dp, margin, supplierId: sup.id, updated: ds(0) });
  d.products.push(
    P('Wardrobe – hinged', '18mm BWP ply carcass, 1mm laminate outside, 0.8mm inside', 'Wardrobe', 'sqft', 1150, 30, s1),
    P('Wardrobe – sliding', '18mm BWP ply, 1mm laminate, aluminium sliding channel', 'Wardrobe', 'sqft', 1400, 30, s1),
    P('Modular kitchen – base unit', '18mm BWP ply, acrylic shutters, soft-close', 'Kitchen', 'rft', 3800, 32, s1),
    P('Modular kitchen – wall unit', '18mm BWP ply, acrylic shutters', 'Kitchen', 'rft', 2600, 32, s1),
    P('TV unit', '18mm ply with laminate, back panel & LED profile', 'TV unit', 'sqft', 1050, 35, s1),
    P('Loft storage', '18mm ply, laminate finish', 'Loft / Storage', 'rft', 950, 30, s1),
    P('Gypsum false ceiling', 'Gyproc board with GI frame', 'Ceiling', 'sqft', 70, 40, s3),
    P('Soft-close hinge (pair)', 'Hettich / Ebco equivalent', 'Hardware', 'nos', 320, 25, s2),
    P('Tandem drawer set', 'Soft-close tandem box', 'Hardware', 'set', 2400, 20, s2),
    P('Installation & labour', 'Site fitting and finishing', 'Labour', 'lumpsum', 15000, 20, s3)
  );
  const c1 = { id: uid(), name: 'Sample Customer – Anil', phone: '9000000001', address: 'Kakkanad, Kochi', source: 'Instagram', stage: 'Won', created: ds(40) };
  const c2 = { id: uid(), name: 'Sample Customer – Fathima', phone: '9000000002', address: 'Edappally, Kochi', source: 'Referral', stage: 'Quoted', created: ds(10) };
  d.customers.push(c1, c2);
  const item = (p, l, h, nos) => ({ prodId: p.id, desc: p.name, spec: p.spec, unit: p.unit, l, h, nos, dp: p.dp, margin: p.margin, rate: rateFrom(p.dp, p.margin) });
  const pr = d.products;
  const q1 = { id: uid(), no: 'HH-Q-' + fyLabel(ds(35)) + '-001', date: ds(35), customerId: c1.id, project: '2BHK interiors – Kakkanad', status: 'Approved',
    items: [item(pr[0], 8, 7, 2), item(pr[2], 10, '', 1), item(pr[3], 8, '', 1), item(pr[4], 6, 4, 1), item(pr[7], '', '', 12), item(pr[9], '', '', 1)], discount: 5000, gstPct: 18, notes: '', terms: DEFAULT_SETTINGS.terms };
  const q2 = { id: uid(), no: 'HH-Q-' + fyLabel(ds(8)) + '-002', date: ds(8), customerId: c2.id, project: 'Master bedroom wardrobe + ceiling', status: 'Sent',
    items: [item(pr[1], 9, 7, 1), item(pr[6], 12, 12, 1), item(pr[5], 9, '', 1)], discount: 0, gstPct: 18, notes: '', terms: DEFAULT_SETTINGS.terms };
  d.quotes.push(q1, q2);
  const inv = { ...structuredClone(q1), id: uid(), no: 'HH-INV-' + fyLabel(ds(20)) + '-001', date: ds(20), quoteId: q1.id, payments: [{ id: uid(), date: ds(20), amount: 200000, mode: 'Bank transfer', ref: 'Advance' }, { id: uid(), date: ds(3), amount: 150000, mode: 'UPI', ref: '2nd stage' }] };
  delete inv.status;
  d.invoices.push(inv);
  d.purchases.push(
    { id: uid(), date: ds(18), supplierId: s1.id, billNo: 'SP-1021', category: 'Plywood / Board', quoteId: q1.id, desc: 'BWP ply 18mm, laminates', amount: 160000, gstPct: 18, total: 188800 },
    { id: uid(), date: ds(15), supplierId: s2.id, billNo: 'HD-552', category: 'Hardware', quoteId: q1.id, desc: 'Hinges, channels, handles', amount: 22000, gstPct: 18, total: 25960 },
    { id: uid(), date: ds(6), supplierId: s3.id, billNo: 'LB-07', category: 'Labour (contract)', quoteId: q1.id, desc: 'Carpentry labour', amount: 45000, gstPct: 0, total: 45000 }
  );
  d.supplierPayments.push({ id: uid(), date: ds(16), supplierId: s1.id, amount: 150000, mode: 'Bank transfer', ref: '' }, { id: uid(), date: ds(5), supplierId: s3.id, amount: 30000, mode: 'Cash', ref: '' });
  LS.set(KEY, JSON.stringify(d));
  return d;
}

/* ---------------- start ---------------- */
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); if (document.body.classList.contains('printing')) endPrint(); } });
if (window.parent !== window) {
  // Running inside Olo Homes CRM: data and permissions come from the CRM
  document.body.classList.add('embed');
  let started = false;
  window.addEventListener('message', e => {
    const m = e.data;
    if (e.source !== window.parent || !m || m.hh !== 'acc-init' || started) return;
    started = true;
    HOST = m; READONLY = !m.canEdit;
    if (m.data) db = normalize(m.data);
    else if (!m.isLocal) { const st = db.settings; db = blank(); db.settings = st; } // live CRM starts empty, not with samples
    if (m.company) db.settings.company = db.settings.company || m.company;
    document.body.classList.toggle('ro', READONLY);
    route();
  });
  window.parent.postMessage({ hh: 'acc-hello' }, parentOrigin());
  setTimeout(() => { if (!started) { started = true; route(); } }, 1500);
} else route();
