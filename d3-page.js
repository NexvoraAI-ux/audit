/* Shared page logic for the 3D demonstration websites */
(function () {
'use strict';
var body = document.body, name = body.getAttribute('data-scene'), NX = window.NX3D;
var canvas = document.getElementById('stage'), fb = document.getElementById('fb'), note = document.getElementById('lite'), liteBtn = document.getElementById('liteBtn');
var sc = null, ctl = null, track = null, trackEl = document.querySelector('[data-track]');
function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function chapters(p) { qa('.chap').forEach(function (c) { var a = +c.getAttribute('data-a'), b = +c.getAttribute('data-b'); c.classList.toggle('on', p >= a && p < b); }); }
function progressDom() { if (!trackEl) return; var r = trackEl.getBoundingClientRect(), tot = r.height - window.innerHeight, p = tot > 0 ? Math.max(0, Math.min(1, -r.top / tot)) : 0; body.style.setProperty('--p', p.toFixed(3)); chapters(p); }
window.addEventListener('scroll', progressDom, { passive: true }); progressDom();
function lite(msg) { if (sc) sc.stop(); canvas.hidden = true; if (fb) fb.hidden = false; body.classList.add('is-lite'); body.classList.remove('is-3d'); if (note) { note.textContent = msg; note.hidden = false; } if (liteBtn) { liteBtn.textContent = liteBtn.getAttribute('data-3d'); liteBtn.setAttribute('data-mode', 'lite'); } }
function set(k, v, el) { if (ctl && ctl.set) ctl.set(k, v); var o = qa('[data-out="' + k + '"]'); o.forEach(function (x) { x.textContent = (el && el.getAttribute('data-label')) || v; }); }
qa('[data-set]').forEach(function (b) { b.addEventListener('click', function () { var s = b.getAttribute('data-set'), i = s.indexOf(':'), k = s.slice(0, i), v = s.slice(i + 1);
  var grp = b.closest('[role=group]'); if (grp) qa('[data-set]', grp).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
  set(k, v, b); if (b.hasAttribute('data-sel')) body.setAttribute('data-sel', v); }); });
qa('input[data-range]').forEach(function (r) { r.addEventListener('input', function () { set(r.getAttribute('data-range'), r.value, null); }); });
qa('[data-hl]').forEach(function (b) { var id = b.getAttribute('data-hl'); function on() { set('hl', id); var inf = document.getElementById('ingInfo'); if (inf) inf.textContent = b.getAttribute('data-info') || ''; qa('[data-hl]').forEach(function (x) { x.classList.toggle('act', x === b); }); } function off() { set('hl', ''); b.classList.remove('act'); }
  b.addEventListener('mouseenter', on); b.addEventListener('focus', on); b.addEventListener('mouseleave', off); b.addEventListener('blur', off); });
(function () { if (!('IntersectionObserver' in window)) { qa('.rv').forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .15 }); qa('.rv').forEach(function (e) { io.observe(e); }); })();
var fs = document.getElementById('fsBtn'), stage = document.querySelector('.sticky') || document.getElementById('stagewrap');
if (fs) fs.addEventListener('click', function () { var d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (stage && stage.requestFullscreen) stage.requestFullscreen().catch(function () {}); });
if (liteBtn) liteBtn.addEventListener('click', function () { if (liteBtn.getAttribute('data-mode') === 'lite') { try { sessionStorage.removeItem('nx3d-lite'); } catch (e) {} location.search = '?force3d=1'; } else { try { sessionStorage.setItem('nx3d-lite', '1'); } catch (e) {} lite(liteBtn.getAttribute('data-msg')); } });
var sup = NX.support();
if (!sup.ok) { lite({ forced: 'Lichte versie.', 'no-webgl': 'Uw toestel ondersteunt geen WebGL. Lichte versie getoond.', software: 'Lichte versie getoond voor een vlotte weergave op dit toestel.', 'slow-before': 'Lichte versie actief, omdat de 3D-weergave traag was.', 'low-memory': 'Lichte versie getoond voor dit toestel.', 'save-data': 'Lichte versie getoond (databesparing aan).' }[sup.why] || 'Lichte versie.'); }
else {
  try {
    sc = NX.create(canvas, { maxDpr: window.innerWidth < 700 ? 1.5 : 2 });
    if (!sc) throw new Error('no context');
    var phone = function () { var m = window.innerWidth <= 820 && window.innerWidth < window.innerHeight; sc.fit = m ? 1.1 : 0; sc.lift = m && body.classList.contains('has-cfg') ? .16 : 0; }; phone(); window.addEventListener('resize', phone);
    ctl = NX.scenes[name](sc, { small: window.innerWidth < 700 });
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) sc.auto = 0;
    if (trackEl) track = NX.scrollTrack(trackEl, 5);
    var base = sc.onFrame; sc.onFrame = function (t, dt) { if (track && ctl && ctl.scroll) { track.step(dt); ctl.scroll(track.p); } if (base) base(t, dt); };
    sc.onSlow = function () { try { sessionStorage.setItem('nx3d-lite', '1'); } catch (e) {} lite('Lichte versie actief, omdat de 3D-weergave traag was op dit toestel.'); };
    sc.onLost = function () { lite('De 3D-weergave werd onderbroken. Lichte versie getoond.'); };
    canvas.tabIndex = 0; canvas.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') sc.cam.theta -= .15; if (e.key === 'ArrowRight') sc.cam.theta += .15; });
    sc.start(); body.classList.add('is-3d'); body.setAttribute('data-ready', '1');
    if (liteBtn) { liteBtn.textContent = liteBtn.getAttribute('data-lite'); liteBtn.setAttribute('data-mode', '3d'); }
    window.__nx = sc;
  } catch (e) { lite('Lichte versie getoond (3D niet beschikbaar).'); body.setAttribute('data-error', String(e && e.message || e).slice(0, 120)); }
}
})();
