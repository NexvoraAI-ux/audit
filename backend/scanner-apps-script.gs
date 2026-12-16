/**
 * NEXVORA Website Scanner + Website Optimisation orders (Google Apps Script web app).
 *
 * Secrets live ONLY in Project Settings > Script Properties (never in this file):
 *   PSI_KEY              Google PageSpeed Insights API key (restricted to this API + nexvoraaistudio.com referrer)
 *   STRIPE_MODE          'test' or 'live'
 *   STRIPE_KEY_TEST      Stripe restricted key (sandbox), permission: Checkout Sessions = Read
 *   STRIPE_KEY_LIVE      Stripe restricted key (live),    permission: Checkout Sessions = Read
 *   PAYLINK_TEST / PAYLINK_LIVE    Payment Link URLs (https://buy.stripe.com/...)
 *   PLINK_ID_TEST / PLINK_ID_LIVE  Payment Link ids (plink_...)
 *   SHEET_ID             created automatically on first use (private Google Sheet with scans + orders)
 *
 * Payment safety: an order is only created after this script itself retrieves the Checkout Session
 * from the Stripe API and Stripe reports status=complete, payment_status=paid, amount 19900 EUR and
 * the expected Payment Link. Browser redirects are never trusted. A 5-minute trigger (pollPayments)
 * picks up paid sessions of customers who closed the browser before the redirect.
 */
var CFG = {
  site: 'https://www.nexvoraaistudio.com/',
  sales: 'sales@nexvoraaistudio.com',
  amount: 19900, currency: 'eur',
  cacheSec: 3600, perMinute: 20, perDay: 5000,
  langs: ['en', 'nl', 'fr', 'ar']
};
function prop(k) { return PropertiesService.getScriptProperties().getProperty(k); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function L(p) { return CFG.langs.indexOf(p) > -1 ? p : 'nl'; }

/* ================= routing ================= */
function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.ping) return out({ ok: true, ping: true });
    if (p.a === 'order') return out(getOrder(p));
    return out(scan(p));
  } catch (err) { console.error(err && err.stack || err); return out({ ok: false, code: 'hc.e.gen' }); }
}
function doPost(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.a === 'prep') return out(prep(p));
    if (p.a === 'onboard') return out(onboard(p));
    if (p.a === 'ev') return out(trackEvent(p));
    return out({ ok: false, code: 'bad_request' });
  } catch (err) { console.error(err && err.stack || err); return out({ ok: false, code: 'hc.e.gen' }); }
}

/* ================= scanner ================= */
function scan(p) {
  var lang = L(p.lang), n = normalise(p.url);
  if (n.err) return { ok: false, code: n.err };
  var cache = CacheService.getScriptCache();
  var ck = 'r:' + lang + ':' + hash(n.url), hit = cache.get(ck);
  if (hit) { var c = JSON.parse(hit); c.cached = true; return c; }
  if (!allow()) return { ok: false, code: 'hc.e.busy' };
  var key = prop('PSI_KEY');
  if (!key) return { ok: false, code: 'hc.e.gen' };
  var base = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=' + encodeURIComponent(n.url) +
    '&locale=' + lang + '&category=PERFORMANCE&category=SEO&category=ACCESSIBILITY&category=BEST_PRACTICES&key=' + encodeURIComponent(key);
  var req = function (s) { return { url: base + '&strategy=' + s, muteHttpExceptions: true, headers: { Referer: CFG.site } }; };
  var m, d;
  for (var attempt = 0; attempt < 2; attempt++) {           // one automatic retry for Google's occasional transient errors
    var todo = [];
    if (!m || (m.err && m.err !== 'hc.e.unreach')) todo.push('mobile');
    if (!d || (d.err && d.err !== 'hc.e.unreach')) todo.push('desktop');
    if (!todo.length) break;
    var rs;
    try { rs = UrlFetchApp.fetchAll(todo.map(req)); } catch (err) { if (attempt) return { ok: false, code: 'hc.e.timeout' }; continue; }
    todo.forEach(function (s, i) { var r = parsePsi(rs[i]); if (s === 'mobile') m = r; else d = r; });
    if (m && !m.err && d && !d.err) break;
    if (m && m.err === 'hc.e.unreach') break;
  }
  if (!m || m.err) return { ok: false, code: (m && m.err) || 'hc.e.gen' };
  var r = { ok: true, url: n.url, host: n.host, at: Date.now(), m: m.res, d: d && !d.err ? d.res : null, partial: !(d && !d.err) };
  try { r.host = String(m.res.final).replace(/^https?:\/\//, '').split('/')[0] || n.host; } catch (x) {}
  if (!r.partial) { try { cache.put(ck, JSON.stringify(r), CFG.cacheSec); } catch (x) {} }
  return r;
}
function hash(s) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)); }
function allow() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return false;
  try {
    var c = CacheService.getScriptCache(), now = new Date();
    var mk = 'm:' + Math.floor(now.getTime() / 60000), dk = 'd:' + Utilities.formatDate(now, 'UTC', 'yyyyMMdd');
    var mn = +(c.get(mk) || 0), dn = +(c.get(dk) || 0);
    if (mn >= CFG.perMinute || dn >= CFG.perDay) return false;
    c.put(mk, String(mn + 1), 120); c.put(dk, String(dn + 1), 90000);
    return true;
  } finally { lock.releaseLock(); }
}
var BAD_TLD = /\.(local|localhost|internal|intranet|lan|home|corp|private|test|example|invalid|onion|arpa|localdomain)$/i;
function normalise(raw) {
  var s = String(raw || '').trim();
  if (!s) return { err: 'hc.e.empty' };
  if (s.length > 2000 || /[\s<>"'`\\]/.test(s)) return { err: 'hc.e.url' };
  if (!/^https?:\/\//i.test(s)) { if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) return { err: 'hc.e.url' }; s = 'https://' + s; }
  var m = /^(https?):\/\/([^\/?#]+)([^#]*)/i.exec(s);
  if (!m) return { err: 'hc.e.url' };
  var auth = m[2];
  if (auth.indexOf('@') > -1) return { err: 'hc.e.url' };
  var hp = /^([^:]+)(?::(\d+))?$/.exec(auth);
  if (!hp) return { err: 'hc.e.private' };
  var h = hp[1].toLowerCase().replace(/\.$/, ''), port = hp[2];
  if (port && port !== '80' && port !== '443') return { err: 'hc.e.private' };
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || /^\d+$/.test(h) || /^0x/i.test(h)) return { err: 'hc.e.private' };
  if (h === 'localhost' || BAD_TLD.test(h)) return { err: 'hc.e.private' };
  if (h.indexOf('.') < 0 || !/^[a-z0-9.-]+$/.test(h)) return { err: 'hc.e.url' };
  var tld = h.split('.').pop();
  if (!/^([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld)) return { err: 'hc.e.url' };
  if (h.split('.').some(function (q) { return !q || q.length > 63 || /^-|-$/.test(q); })) return { err: 'hc.e.url' };
  var path = m[3] || '/';
  if (path.charAt(0) !== '/') path = '/' + path;
  return { url: m[1].toLowerCase() + '://' + h + path, host: h };
}
var CATS = ['performance', 'seo', 'accessibility', 'best-practices'];
var SKIP = { manual: 1, informative: 1, notApplicable: 1, error: 1 };
var METRICS = { 'first-contentful-paint': 'FCP', 'largest-contentful-paint': 'LCP', 'total-blocking-time': 'TBT', 'cumulative-layout-shift': 'CLS', 'speed-index': 'SI', 'interaction-to-next-paint': 'INP', 'server-response-time': 'TTFB' };
function md(s) { return String(s || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/`/g, '').replace(/\s+/g, ' ').trim(); }
function parsePsi(resp) {
  var code = resp.getResponseCode(), j = {};
  try { j = JSON.parse(resp.getContentText()); } catch (x) {}
  if (code !== 200 || !j.lighthouseResult) {
    var msg = (j.error && j.error.message) || '';
    console.warn('PSI ' + code + ' ' + msg.slice(0, 300));
    return { err: code === 429 || /quota|rate/i.test(msg) ? 'hc.e.busy' : /FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|DNS|NO_FCP|NOT_HTML|unable to|status code|ERRORED_/i.test(msg) ? 'hc.e.unreach' : 'hc.e.gen' };
  }
  var lr = j.lighthouseResult, a = lr.audits, o = { scores: {}, lab: {}, issues: [], field: null };
  CATS.forEach(function (c) { var x = lr.categories[c]; if (x && x.score != null) o.scores[c] = Math.round(x.score * 100); });
  Object.keys(METRICS).forEach(function (id) { var x = a[id]; if (x && x.numericValue != null) o.lab[METRICS[id]] = { v: x.numericValue, d: x.displayValue || '', s: x.score }; });
  var seen = {};
  CATS.forEach(function (c) {
    var x = lr.categories[c]; if (!x) return;
    x.auditRefs.forEach(function (ref) {
      var au = a[ref.id];
      if (!au || seen[ref.id] || SKIP[au.scoreDisplayMode] || au.score == null || au.score >= 0.9) return;
      if (ref.group === 'hidden' || (c === 'performance' && ref.group === 'metrics')) return;
      if (c === 'performance' && !ref.weight && !au.details && !au.metricSavings) return;
      seen[ref.id] = 1;
      var ms = (au.details && au.details.overallSavingsMs) || 0, bytes = (au.details && au.details.overallSavingsBytes) || 0;
      if (au.metricSavings) { for (var k in au.metricSavings) { if ((k === 'LCP' || k === 'FCP') && au.metricSavings[k] > ms) ms = au.metricSavings[k]; } }
      o.issues.push({ id: ref.id, c: c, title: md(au.title), desc: md(String(au.description || '').replace(/\s*\[[^\]]*\]\([^)]*\)\.?\s*$/, '')).slice(0, 400), score: au.score, w: ref.weight || 0, ms: Math.round(ms), kb: Math.round(bytes / 1024), dv: au.displayValue || '' });
    });
  });
  o.issues.sort(function (x, y) {
    var px = x.c === 'performance' ? 0 : 1, py = y.c === 'performance' ? 0 : 1;
    if (px !== py) return px - py; if (px === 0 && (y.ms || x.ms)) return y.ms - x.ms; return (x.score - y.score) || (y.w - x.w);
  });
  o.issues = o.issues.slice(0, 25);
  function fld(le, origin) {
    if (!le || !le.metrics) return null; var mm = le.metrics, r = { origin: origin, overall: le.overall_category || '', m: {} };
    [['LCP', 'LARGEST_CONTENTFUL_PAINT_MS'], ['INP', 'INTERACTION_TO_NEXT_PAINT'], ['CLS', 'CUMULATIVE_LAYOUT_SHIFT_SCORE'], ['FCP', 'FIRST_CONTENTFUL_PAINT_MS'], ['TTFB', 'EXPERIMENTAL_TIME_TO_FIRST_BYTE']]
      .forEach(function (q) { var x = mm[q[1]]; if (x && x.percentile != null) r.m[q[0]] = { v: x.percentile, cat: x.category }; });
    return Object.keys(r.m).length ? r : null;
  }
  o.field = fld(j.loadingExperience && j.loadingExperience.id ? j.loadingExperience : null, false) || fld(j.originLoadingExperience, true);
  o.final = lr.finalDisplayedUrl || lr.finalUrl || j.id;
  return { res: o };
}

/* ================= storage (private Google Sheet) ================= */
var SCAN_COLS = ['ref', 'created', 'url', 'lang', 'summary'];
var ORDER_COLS = ['order_no', 'created', 'mode', 'payment_status', 'session_id', 'payment_intent', 'amount_eur', 'stripe_email', 'stripe_name', 'stripe_phone',
  'scan_ref', 'scanned_url', 'scan_summary', 'lang', 'token', 'emails_sent', 'onboarded', 'full_name', 'company', 'email', 'phone', 'website', 'info',
  'invoice_no', 'vat_treatment', 'customer_vat', 'customer_address'];
function book() {
  var id = prop('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (x) {} }
  var ss = SpreadsheetApp.create('NEXVORA – Website optimisation orders (private)');
  var s1 = ss.getSheets()[0]; s1.setName('Orders'); s1.appendRow(ORDER_COLS); s1.setFrozenRows(1);
  var s2 = ss.insertSheet('Scans'); s2.appendRow(SCAN_COLS); s2.setFrozenRows(1);
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  return ss;
}
function sheet(name) { return book().getSheetByName(name); }
function findRow(sh, col, value) {
  if (!value) return 0;
  var idx = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf(col) + 1;
  var f = sh.getRange(2, idx, Math.max(sh.getLastRow() - 1, 1), 1).createTextFinder(String(value)).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}
function rowObj(sh, r, cols) { var v = sh.getRange(r, 1, 1, cols.length).getValues()[0], o = {}; cols.forEach(function (c, i) { o[c] = v[i]; }); return o; }
function setCells(sh, r, cols, obj) { Object.keys(obj).forEach(function (k) { var i = cols.indexOf(k); if (i > -1) sh.getRange(r, i + 1).setValue(obj[k]); }); }
function rnd(n) { var s = ''; while (s.length < n) s += Utilities.getUuid().replace(/-/g, ''); return s.slice(0, n); }
function clip(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n); }
function safeCell(v) { v = String(v || ''); return /^[=+\-@]/.test(v) ? "'" + v : v; }  // no spreadsheet formula injection

/* ================= checkout preparation ================= */
function mode() { return prop('STRIPE_MODE') === 'live' ? 'live' : 'test'; }
function prep(p) {
  var n = normalise(p.url); if (n.err) return { ok: false, code: n.err };
  var pay = prop(mode() === 'live' ? 'PAYLINK_LIVE' : 'PAYLINK_TEST');
  if (!pay) return { ok: false, code: 'pay_unavailable' };
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return { ok: false, code: 'hc.e.busy' };
  try {
    var c = CacheService.getScriptCache(), mk = 'p:' + Math.floor(Date.now() / 60000), mn = +(c.get(mk) || 0);
    if (mn > 30) return { ok: false, code: 'hc.e.busy' }; c.put(mk, String(mn + 1), 120);
    var ref = 'scan_' + rnd(20), lang = L(p.lang);
    var summary = clip(p.summary, 6000);
    sheet('Scans').appendRow([ref, new Date(), n.url, lang, safeCell(summary)]);
  } finally { lock.releaseLock(); }
  var q = 'client_reference_id=' + ref + (p.email && /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(p.email) ? '&prefilled_email=' + encodeURIComponent(p.email) : '');
  return { ok: true, ref: ref, pay: pay + (pay.indexOf('?') > -1 ? '&' : '?') + q, mode: mode() };
}

/* ================= Stripe verification ================= */
function stripeGet(path, m) {
  var key = prop(m === 'live' ? 'STRIPE_KEY_LIVE' : 'STRIPE_KEY_TEST');
  if (!key) throw new Error('Stripe key missing for ' + m);
  var r = UrlFetchApp.fetch('https://api.stripe.com/v1/' + path, { headers: { Authorization: 'Bearer ' + key }, muteHttpExceptions: true });
  var j = {}; try { j = JSON.parse(r.getContentText()); } catch (x) {}
  if (r.getResponseCode() !== 200) { console.warn('Stripe ' + r.getResponseCode() + ' ' + JSON.stringify(j.error || {}).slice(0, 300)); return null; }
  return j;
}
function isPaid(s, m) {
  return !!s && s.object === 'checkout.session' && s.status === 'complete' && s.payment_status === 'paid' &&
    s.amount_total === CFG.amount && String(s.currency).toLowerCase() === CFG.currency &&
    s.payment_link === prop(m === 'live' ? 'PLINK_ID_LIVE' : 'PLINK_ID_TEST') && s.livemode === (m === 'live');
}
/* create the order once (idempotent by session id); only for sessions Stripe reports as paid */
function upsertOrder(s, m) {
  var sh = sheet('Orders'), lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('lock');
  var r, o, isNew = false, send = false;
  try {
    r = findRow(sh, 'session_id', s.id);
    if (!r) {
      var no; do { no = 'NXV-' + Utilities.formatDate(new Date(), 'Europe/Brussels', 'yyMMdd') + '-' + rnd(5).toUpperCase(); } while (findRow(sh, 'order_no', no));
      var scanRow = findRow(sheet('Scans'), 'ref', s.client_reference_id), scan = scanRow ? rowObj(sheet('Scans'), scanRow, SCAN_COLS) : {};
      var cd = s.customer_details || {};
      sh.appendRow([no, new Date(), m, 'paid', s.id, s.payment_intent || '', s.amount_total / 100, safeCell(cd.email || ''), safeCell(cd.name || ''), safeCell(cd.phone || ''),
        s.client_reference_id || '', scan.url || '', safeCell(scan.summary || ''), scan.lang || 'nl', rnd(40), '', '', '', '', '', '', '', '',
        '', vatOf(cd).treatment, vatOf(cd).id, safeCell(addr(cd.address))]);
      r = sh.getLastRow(); isNew = true;
    }
    o = rowObj(sh, r, ORDER_COLS);
    if (!o.invoice_no && o.vat_treatment === 'BE21') { setCells(sh, r, ORDER_COLS, { invoice_no: nextInvoiceNo(m) }); o = rowObj(sh, r, ORDER_COLS); }
    if (!o.emails_sent) { send = true; setCells(sh, r, ORDER_COLS, { emails_sent: 'sending' }); }
  } finally { lock.releaseLock(); }
  if (send) {
    try { mailNewOrder(o); setCells(sh, r, ORDER_COLS, { emails_sent: 'yes' }); }
    catch (err) { console.error('mail ' + err); setCells(sh, r, ORDER_COLS, { emails_sent: '' }); }
  }
  return o;
}
function publicOrder(o) {
  return { ok: true, order: o.order_no, token: o.token, mode: o.mode, email: o.email || o.stripe_email, name: o.full_name || o.stripe_name,
    phone: o.phone || o.stripe_phone, company: o.company, website: o.website || o.scanned_url, info: o.info, onboarded: !!o.onboarded, lang: o.lang };
}
function getOrder(p) {
  if (p.session_id) {
    var id = String(p.session_id);
    var mm = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/.exec(id); if (!mm) return { ok: false, code: 'bad_session' };
    var m = mm[1], s = stripeGet('checkout/sessions/' + encodeURIComponent(id), m);
    if (!isPaid(s, m)) return { ok: false, code: s ? 'unpaid' : 'not_found' };
    return publicOrder(upsertOrder(s, m));
  }
  if (p.o && p.t) {
    var sh = sheet('Orders'), r = findRow(sh, 'order_no', clip(p.o, 40));
    if (!r) return { ok: false, code: 'not_found' };
    var o = rowObj(sh, r, ORDER_COLS);
    if (!o.token || o.token !== String(p.t) || o.payment_status !== 'paid') return { ok: false, code: 'not_found' };
    return publicOrder(o);
  }
  return { ok: false, code: 'bad_request' };
}

/* ================= onboarding ================= */
function onboard(p) {
  var sh = sheet('Orders'), r = findRow(sh, 'order_no', clip(p.o, 40));
  if (!r) return { ok: false, code: 'not_found' };
  var o = rowObj(sh, r, ORDER_COLS);
  if (!o.token || o.token !== String(p.t) || o.payment_status !== 'paid') return { ok: false, code: 'not_found' };
  var email = clip(p.email, 160), web = normalise(p.website);
  if (!clip(p.full_name, 2) || !clip(p.company, 2) || !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email) || web.err) return { ok: false, code: 'invalid' };
  var upd = { onboarded: new Date(), full_name: safeCell(clip(p.full_name, 120)), company: safeCell(clip(p.company, 160)), email: safeCell(email),
    phone: safeCell(clip(p.phone, 40)), website: web.url, info: safeCell(clip(p.info, 3000)), lang: L(p.lang || o.lang) };
  var first = !o.onboarded;
  setCells(sh, r, ORDER_COLS, upd);
  o = rowObj(sh, r, ORDER_COLS);
  mailOnboarded(o, first);
  return publicOrder(o);
}

/* ================= 5-minute safety net: paid sessions of customers who closed the browser ================= */
function pollPayments() {
  ['test', 'live'].forEach(function (m) {
    if (!prop(m === 'live' ? 'STRIPE_KEY_LIVE' : 'STRIPE_KEY_TEST') || !prop(m === 'live' ? 'PLINK_ID_LIVE' : 'PLINK_ID_TEST')) return;
    var since = Math.floor(Date.now() / 1000) - 3 * 86400;
    var list = stripeGet('checkout/sessions?limit=50&status=complete&created[gte]=' + since + '&payment_link=' + encodeURIComponent(prop(m === 'live' ? 'PLINK_ID_LIVE' : 'PLINK_ID_TEST')), m);
    ((list && list.data) || []).forEach(function (s) { if (isPaid(s, m)) { try { upsertOrder(s, m); } catch (err) { console.error(err); } } });
  });
}
function installTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'pollPayments') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pollPayments').timeBased().everyMinutes(5).create();
}


/* ================= VAT + invoices (free: generated here, no paid Stripe Invoicing/Tax) =================
 * Assumption (have your accountant confirm): €199 is VAT-inclusive at the Belgian 21% rate for consumers and Belgian
 * businesses (net €164.46 + VAT €34.54). A business customer from another EU country who enters a non-Belgian EU VAT
 * number at checkout falls under the reverse-charge rule: no automatic invoice is issued; sales@ is alerted to verify
 * the number (VIES) and issue a reverse-charge invoice / settle the VAT difference. Non-EU business: also manual review. */
var SELLER = { brand: 'NEXVORA AI Studio', legal: 'Hallak bv', vat: 'BE1038952251', addr: 'Brusselsestraat 122, 9200 Dendermonde, België / Belgium', email: 'sales@nexvoraaistudio.com' };
var EU = 'AT BE BG CY CZ DE DK EE EL GR ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK XI'.split(' ');
function vatOf(cd) {
  var ids = (cd && cd.tax_ids) || [], id = ids.filter(function (x) { return x && x.value; })[0];
  if (!id) return { treatment: 'BE21', id: '' };
  var v = String(id.value).replace(/\s/g, '').toUpperCase(), cc = v.slice(0, 2);
  if (id.type === 'eu_vat' && cc !== 'BE' && EU.indexOf(cc) > -1) return { treatment: 'EU_REVERSE_CHARGE_REVIEW', id: v };
  if (id.type === 'eu_vat' || cc === 'BE') return { treatment: 'BE21', id: v };
  return { treatment: 'NON_EU_BUSINESS_REVIEW', id: id.type + ':' + v };
}
function addr(a) { if (!a) return ''; return [a.line1, a.line2, [a.postal_code, a.city].filter(String).join(' '), a.state, a.country].filter(function (x) { return x; }).join(', '); }
function nextInvoiceNo(m) {
  var y = Utilities.formatDate(new Date(), 'Europe/Brussels', 'yyyy'), k = (m === 'live' ? 'INV_SEQ_' : 'INV_SEQ_TEST_') + y, ps = PropertiesService.getScriptProperties();
  var n = (+(ps.getProperty(k) || 0)) + 1; ps.setProperty(k, String(n));     // called inside the script lock: strictly sequential, no gaps
  return (m === 'live' ? '' : 'TEST-') + y + '-' + ('0000' + n).slice(-4);
}
function eur(n) { return '€ ' + n.toFixed(2).replace('.', ','); }
function invoicePdf(o) {
  var total = CFG.amount / 100, net = Math.round(total / 1.21 * 100) / 100, vat = Math.round((total - net) * 100) / 100;
  var d = Utilities.formatDate(new Date(o.created), 'Europe/Brussels', 'dd/MM/yyyy');
  var cust = esc(o.company || o.stripe_name) + (o.full_name && o.company ? '<br>' + esc(o.full_name) : '') + '<br>' + esc(o.customer_address || '') + (o.customer_vat ? '<br>BTW/VAT: ' + esc(o.customer_vat) : '') + '<br>' + esc(o.stripe_email);
  var html = '<html><body style="font-family:Arial,sans-serif;color:#14213D;font-size:12px;padding:30px">' +
    (o.mode !== 'live' ? '<p style="color:#B00;font-weight:bold">TEST – GEEN GELDIGE FACTUUR / NOT A VALID INVOICE</p>' : '') +
    '<table width="100%"><tr><td><div style="font-size:22px;font-weight:bold">NEXVORA <span style="font-weight:normal;color:#5A6781">AI Studio</span></div>' +
    '<div>' + SELLER.legal + '<br>' + SELLER.addr + '<br>BTW/VAT: ' + SELLER.vat + '<br>' + SELLER.email + '</div></td>' +
    '<td align="right" valign="top"><div style="font-size:20px;font-weight:bold">FACTUUR / INVOICE</div><div>Nr: <b>' + o.invoice_no + '</b><br>Datum / Date: ' + d +
    '<br>Bestelling / Order: ' + o.order_no + '</div></td></tr></table><hr style="border:0;border-top:1px solid #E1E6EE;margin:20px 0">' +
    '<p><b>Klant / Customer</b><br>' + cust + '</p>' +
    '<table width="100%" cellpadding="8" style="border-collapse:collapse;margin-top:16px"><tr style="background:#F5F7FA"><th align="left">Omschrijving / Description</th><th>Aantal / Qty</th><th align="right">Excl. btw</th><th align="right">Btw 21%</th><th align="right">Totaal</th></tr>' +
    '<tr style="border-bottom:1px solid #E1E6EE"><td>Professional Website Optimization – ' + esc(o.scanned_url || o.website || '') + '<br><span style="color:#5A6781">Snelheidsoptimalisatie, mobiele prestaties, technische verbeteringen binnen de afgesproken scope, prestatierapport voor/na.</span></td>' +
    '<td align="center">1</td><td align="right" style="white-space:nowrap">' + eur(net) + '</td><td align="right" style="white-space:nowrap">' + eur(vat) + '</td><td align="right" style="white-space:nowrap">' + eur(total) + '</td></tr></table>' +
    '<table align="right" cellpadding="4" style="margin-top:12px"><tr><td>Maatstaf van heffing / Taxable amount</td><td align="right" style="white-space:nowrap">' + eur(net) + '</td></tr><tr><td>Btw / VAT 21%</td><td align="right" style="white-space:nowrap">' + eur(vat) + '</td></tr>' +
    '<tr><td><b>Totaal / Total</b></td><td align="right" style="white-space:nowrap"><b>' + eur(total) + '</b></td></tr><tr><td colspan="2" style="color:#0E8A5F"><b>Betaald / Paid</b> – Stripe, ' + d + '</td></tr></table>' +
    '<div style="clear:both;padding-top:40px;color:#5A6781;font-size:10px">NEXVORA AI Studio is een handelsnaam van ' + SELLER.legal + '. NEXVORA AI Studio is a trade name of ' + SELLER.legal + '.</div></body></html>';
  return Utilities.newBlob(html, 'text/html', 'invoice.html').getAs('application/pdf').setName('Factuur-Invoice-' + o.invoice_no + '.pdf');
}

/* ================= emails ================= */
var T = {
  subj: { en: 'Order confirmed', nl: 'Bestelling bevestigd', fr: 'Commande confirmée', ar: 'تم تأكيد الطلب' },
  hi: { en: 'Thank you for your order!', nl: 'Bedankt voor je bestelling!', fr: 'Merci pour votre commande !', ar: 'شكراً لطلبك!' },
  paid: { en: 'We received your payment of €199 (incl. VAT) for the NEXVORA Website Optimisation. Stripe sends your payment receipt separately.',
    nl: 'We ontvingen je betaling van €199 (incl. btw) voor de NEXVORA Website-optimalisatie. Stripe stuurt je betalingsbewijs apart.',
    fr: 'Nous avons reçu votre paiement de 199 € (TVA comprise) pour l’optimisation de site NEXVORA. Stripe vous envoie le reçu séparément.',
    ar: 'استلمنا دفعتك البالغة 199 يورو (شاملة الضريبة) لخدمة تحسين الموقع من NEXVORA. سترسل Stripe إيصال الدفع بشكل منفصل.' },
  next: { en: 'Next step: complete your onboarding so we can start. It takes 2 minutes:', nl: 'Volgende stap: vul je onboarding in zodat we kunnen starten. Het duurt 2 minuten:',
    fr: 'Étape suivante : complétez votre onboarding pour que nous puissions commencer (2 minutes) :', ar: 'الخطوة التالية: أكمل بياناتك لنبدأ العمل. يستغرق ذلك دقيقتين:' },
  btn: { en: 'Complete onboarding', nl: 'Onboarding invullen', fr: 'Compléter l’onboarding', ar: 'أكمل البيانات' },
  keep: { en: 'Keep this email: the link stays valid, so you can finish later.', nl: 'Bewaar deze e-mail: de link blijft geldig, zodat je later kunt verdergaan.',
    fr: 'Conservez cet e-mail : le lien reste valable pour terminer plus tard.', ar: 'احتفظ بهذه الرسالة: يبقى الرابط صالحاً لإكمال البيانات لاحقاً.' },
  incl: { en: 'Included: speed optimisation, mobile performance improvements, technical fixes within the agreed scope, and a before-and-after performance report. Major redesigns and new development are not included.',
    nl: 'Inbegrepen: snelheidsoptimalisatie, betere prestaties op mobiel, technische verbeteringen binnen de afgesproken scope en een prestatierapport voor en na. Grote herontwerpen en nieuwe ontwikkeling zijn niet inbegrepen.',
    fr: 'Inclus : optimisation de la vitesse, meilleures performances mobiles, corrections techniques dans le périmètre convenu et rapport avant/après. Les refontes majeures et nouveaux développements ne sont pas inclus.',
    ar: 'يشمل: تحسين السرعة، تحسين الأداء على الهاتف، إصلاحات تقنية ضمن النطاق المتفق عليه، وتقرير أداء قبل وبعد. لا يشمل إعادة التصميم الكبيرة أو التطوير الجديد.' },
  inv: { en: 'Your VAT invoice is attached (PDF).', nl: 'Je btw-factuur zit in bijlage (pdf).', fr: 'Votre facture TVA est jointe (PDF).', ar: 'فاتورتك الضريبية مرفقة (PDF).' },
  q: { en: 'Questions? Just reply to this email.', nl: 'Vragen? Beantwoord gewoon deze e-mail.', fr: 'Des questions ? Répondez simplement à cet e-mail.', ar: 'لديك أسئلة؟ رد على هذه الرسالة.' },
  ob: { en: 'We received your details', nl: 'We hebben je gegevens ontvangen', fr: 'Nous avons reçu vos informations', ar: 'استلمنا بياناتك' },
  obp: { en: 'Thanks! Our specialist will review your website and contact you to confirm the scope and timing before we start.', nl: 'Bedankt! Onze specialist bekijkt je website en neemt contact met je op om scope en timing te bevestigen voordat we starten.',
    fr: 'Merci ! Notre spécialiste examine votre site et vous contacte pour confirmer le périmètre et le calendrier avant de commencer.', ar: 'شكراً! سيراجع مختصنا موقعك ويتواصل معك لتأكيد النطاق والتوقيت قبل البدء.' }
};
function tr(k, l) { return (T[k] && (T[k][l] || T[k].en)) || k; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function link(o) { return CFG.site + 'onboarding.html?o=' + encodeURIComponent(o.order_no) + '&t=' + o.token + '&lang=' + (o.lang || 'nl'); }
function shell(l, inner) {
  return '<div style="background:#F5F7FA;padding:24px 12px;font-family:Segoe UI,Arial,sans-serif;color:#14213D" dir="' + (l === 'ar' ? 'rtl' : 'ltr') + '">' +
    '<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E1E6EE">' +
    '<div style="background:linear-gradient(135deg,#0A1733,#1F4FD8);padding:22px 26px;color:#fff;font-weight:700;font-size:18px">NEXVORA <span style="font-weight:400;color:#C9D1DD">AI Studio</span></div>' +
    '<div style="padding:26px;font-size:15px;line-height:1.6">' + inner + '</div>' +
    '<div style="padding:14px 26px;background:#F5F7FA;color:#5A6781;font-size:12px">NEXVORA AI Studio is a trade name of Hallak bv · VAT BE1038952251 · Brusselsestraat 122, 9200 Dendermonde · ' + CFG.sales + '</div></div></div>';
}
function mailNewOrder(o) {
  var l = o.lang || 'nl', test = o.mode !== 'live' ? '[TEST] ' : '', to = o.stripe_email;
  var pdf = o.invoice_no ? invoicePdf(o) : null, att = pdf ? [pdf] : [];
  if (to) {
    MailApp.sendEmail({ to: to, replyTo: CFG.sales, name: 'NEXVORA AI Studio', attachments: att, subject: test + tr('subj', l) + ' ' + o.order_no + ' – Professional Website Optimization',
      htmlBody: shell(l, '<h2 style="margin:0 0 10px">' + tr('hi', l) + '</h2><p><b>' + o.order_no + '</b></p><p>' + tr('paid', l) + '</p><p>' + tr('next', l) + '</p>' +
        '<p><a href="' + link(o) + '" style="display:inline-block;background:#1F4FD8;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">' + tr('btn', l) + '</a></p>' +
        '<p style="color:#5A6781;font-size:13px">' + tr('keep', l) + '</p>' + (pdf ? '<p style="font-size:13px">' + tr('inv', l) + '</p>' : '') + '<p style="font-size:13px;color:#5A6781">' + tr('incl', l) + '</p><p>' + tr('q', l) + '</p>') });
  }
  var review = o.vat_treatment !== 'BE21' ? '\n\n!!! VAT REVIEW NEEDED: ' + o.vat_treatment + ' – customer VAT ' + o.customer_vat + '. No invoice was generated automatically. Verify the number in VIES and issue a reverse-charge invoice / settle the VAT difference (EUR 34.54) with the customer.\n' : '';
  MailApp.sendEmail({ to: CFG.sales, name: 'NEXVORA Scanner', replyTo: to || CFG.sales, attachments: att, subject: test + (review ? '[VAT REVIEW] ' : '') + 'NEW PAID ORDER ' + o.order_no + ' – €' + o.amount_eur + ' – ' + (o.scanned_url || 'website optimisation'),
    body: 'New paid order (verified with the Stripe API).' + review + '\n\nOrder: ' + o.order_no + '\nInvoice: ' + (o.invoice_no || '-') + '\nVAT treatment: ' + o.vat_treatment + ' ' + (o.customer_vat || '') + '\nBilling address: ' + o.customer_address + '\n' + '\nMode: ' + o.mode + '\nAmount: EUR ' + o.amount_eur + '\nStripe session: ' + o.session_id +
      '\nPayment intent: ' + o.payment_intent + '\nCustomer (Stripe): ' + o.stripe_name + ' <' + o.stripe_email + '> ' + o.stripe_phone + '\nScanned website: ' + o.scanned_url +
      '\nLanguage: ' + o.lang + '\nOnboarding link (customer): ' + link(o) + '\n\nScan results at purchase:\n' + o.scan_summary + '\n\nOrders sheet: https://docs.google.com/spreadsheets/d/' + prop('SHEET_ID') });
}
function mailOnboarded(o, first) {
  var l = o.lang || 'nl', test = o.mode !== 'live' ? '[TEST] ' : '';
  MailApp.sendEmail({ to: CFG.sales, name: 'NEXVORA Scanner', replyTo: o.email || CFG.sales, subject: test + (first ? 'ONBOARDING COMPLETED ' : 'ONBOARDING UPDATED ') + o.order_no + ' – ' + o.company,
    body: 'Order: ' + o.order_no + ' (' + o.mode + ', paid EUR ' + o.amount_eur + ')\nFull name: ' + o.full_name + '\nCompany: ' + o.company + '\nEmail: ' + o.email +
      '\nPhone: ' + (o.phone || '-') + '\nWebsite: ' + o.website + '\nRequests:\n' + (o.info || '-') + '\n\nScan results at purchase:\n' + o.scan_summary });
  if (first && o.email) {
    MailApp.sendEmail({ to: o.email, replyTo: CFG.sales, name: 'NEXVORA AI Studio', subject: test + tr('ob', l) + ' – ' + o.order_no,
      htmlBody: shell(l, '<h2 style="margin:0 0 10px">' + tr('ob', l) + '</h2><p><b>' + o.order_no + '</b> · ' + esc(o.website) + '</p><p>' + tr('obp', l) + '</p><p>' + tr('q', l) + '</p>') });
  }
}

/* ================= manual checks from the editor ================= */
function selfTest() {
  var r = scan({ url: 'https://www.nexvoraaistudio.com/', lang: 'nl' });
  console.log(r.ok ? 'OK mobile perf ' + r.m.scores.performance + ', desktop perf ' + (r.d && r.d.scores.performance) : 'ERROR ' + r.code);
  console.log('Sheet: https://docs.google.com/spreadsheets/d/' + book().getId() + ' · mode ' + mode() + ' · mail quota left ' + MailApp.getRemainingDailyQuota());
}


/* ================= privacy-friendly site statistics =================
 * Cookieless, no IP address, no user agent, no personal data. One row per event with
 * day, hour, event name, page, language, device class (mobile/desktop), traffic source domain
 * and an optional detail (package name or scan outcome). Capped per day against abuse. */
var EVENT_COLS = ['date', 'hour', 'event', 'page', 'lang', 'device', 'source', 'detail'];
var EVENTS_OK = { pageview: 1, scan_start: 1, scan_result: 1, contact_submit: 1, call_submit: 1, checkout_click: 1, fix_click: 1, whatsapp_click: 1, email_click: 1 };
function clean(v, n) { return String(v || '').replace(/[^\w\-.\/#:]/g, '').slice(0, n || 60); }
function trackEvent(p) {
  var ev = clean(p.e, 30);
  if (!EVENTS_OK[ev]) return { ok: false };
  var tz = 'Europe/Brussels', now = new Date();
  var day = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), hour = Utilities.formatDate(now, tz, 'HH');
  var cache = CacheService.getScriptCache(), ck = 'ev:' + day, n = Number(cache.get(ck) || 0);
  if (n > 8000) return { ok: false };
  cache.put(ck, String(n + 1), 21600);
  var sh = sheet('Events');
  if (!sh) { sh = book().insertSheet('Events'); sh.appendRow(EVENT_COLS); sh.setFrozenRows(1); }
  var src = clean(p.r, 60).replace(/^www\./, '');
  sh.appendRow([day, hour, ev, clean(p.p, 40), clean(p.l, 2), p.d === 'm' ? 'mobile' : 'desktop', src || 'direct', clean(p.x, 40)]);
  return { ok: true };
}
