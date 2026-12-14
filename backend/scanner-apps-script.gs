/**
 * NEXVORA Website Health Check backend (Google Apps Script web app).
 * Keeps the PageSpeed Insights API key private (Script Properties: PSI_KEY),
 * validates URLs, caches results, rate-limits, and returns a compact result.
 * Deploy: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 * No API key in this file. Set it in Project Settings > Script Properties.
 */
var CFG = {
  site: 'https://www.nexvoraaistudio.com/',   // sent as Referer: the key is restricted to this site
  cacheSec: 3600,                            // same URL + language served from cache for 1 hour
  perMinute: 20,                             // new scans per minute (all visitors together)
  perDay: 5000,                              // new scans per day (2 API calls each; free quota is 25,000 calls/day)
  langs: ['en', 'nl', 'fr', 'ar']
};

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.ping) return out({ ok: true, ping: true });
  var lang = CFG.langs.indexOf(p.lang) > -1 ? p.lang : 'nl';
  var n = normalise(p.url);
  if (n.err) return out({ ok: false, code: n.err });
  var cache = CacheService.getScriptCache();
  var ck = 'r:' + lang + ':' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, n.url));
  var hit = cache.get(ck);
  if (hit) { var c = JSON.parse(hit); c.cached = true; return out(c); }
  if (!allow()) return out({ ok: false, code: 'hc.e.busy' });
  var key = PropertiesService.getScriptProperties().getProperty('PSI_KEY');
  if (!key) return out({ ok: false, code: 'hc.e.gen' });
  var base = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=' + encodeURIComponent(n.url) +
    '&locale=' + lang + '&category=PERFORMANCE&category=SEO&category=ACCESSIBILITY&category=BEST_PRACTICES&key=' + encodeURIComponent(key);
  var req = function (s) { return { url: base + '&strategy=' + s, muteHttpExceptions: true, headers: { Referer: CFG.site } }; };
  var rs;
  try { rs = UrlFetchApp.fetchAll([req('mobile'), req('desktop')]); }
  catch (err) { return out({ ok: false, code: 'hc.e.timeout' }); }
  var m = parse(rs[0]), d = parse(rs[1]);
  if (m.err) return out({ ok: false, code: m.err });
  var r = { ok: true, url: n.url, host: n.host, at: Date.now(), m: m.res, d: d.err ? null : d.res, partial: !!d.err };
  try { r.host = String(m.res.final).replace(/^https?:\/\//, '').split('/')[0] || n.host; } catch (x) {}
  if (!r.partial) { try { cache.put(ck, JSON.stringify(r), CFG.cacheSec); } catch (x) {} }
  return out(r);
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* global rate limits (per minute + per day) */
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

/* secure URL validation: public http(s) domains only */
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
  if (!hp) return { err: 'hc.e.private' };                          // IPv6 literal or odd syntax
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

/* compact the PageSpeed response: only real values from Google */
var CATS = ['performance', 'seo', 'accessibility', 'best-practices'];
var SKIP = { manual: 1, informative: 1, notApplicable: 1, error: 1 };
var METRICS = { 'first-contentful-paint': 'FCP', 'largest-contentful-paint': 'LCP', 'total-blocking-time': 'TBT', 'cumulative-layout-shift': 'CLS', 'speed-index': 'SI', 'interaction-to-next-paint': 'INP', 'server-response-time': 'TTFB' };
function md(s) { return String(s || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/`/g, '').replace(/\s+/g, ' ').trim(); }
function parse(resp) {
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

/* Run once from the editor to check the key and quota (writes to the execution log only). */
function selfTest() {
  var r = JSON.parse(doGet({ parameter: { url: 'https://www.nexvoraaistudio.com/', lang: 'nl' } }).getContent());
  console.log(r.ok ? 'OK mobile perf ' + r.m.scores.performance + ', desktop perf ' + (r.d && r.d.scores.performance) : 'ERROR ' + r.code);
}
