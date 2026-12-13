/* 3D service page: live hero scene, demo gallery with full-screen preview */
(function () {
'use strict';
var NX = window.NX3D, cv = document.getElementById('heroCv'), fbk = document.getElementById('h3fb'), hero = document.getElementById('hero3d');
function lite() { if (cv) cv.hidden = true; if (fbk) fbk.classList.add('on'); }
var sup = NX.support();
if (!sup.ok || !cv) lite();
else { try { var sc = NX.create(cv, { maxDpr: window.innerWidth < 700 ? 1.25 : 1.75 }); if (!sc) throw 0; NX.scenes.hero(sc, { small: window.innerWidth < 700 });
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) sc.parallax = 0;
  sc.onSlow = function () { try { sessionStorage.setItem('nx3d-lite', '1'); } catch (e) {} sc.stop(); lite(); }; sc.onLost = lite;
  hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); sc.ptr.nx = ((e.clientX - r.left) / r.width) * 2 - 1; sc.ptr.ny = ((e.clientY - r.top) / r.height) * 2 - 1; sc.ptr.x = sc.ptr.nx; sc.ptr.y = -sc.ptr.ny; });
  sc.start(); document.body.setAttribute('data-hero3d', '1'); window.__nx = sc; } catch (e) { lite(); } }
/* overlay */
var ov = document.getElementById('ov'), f = document.getElementById('ovF'), t = document.getElementById('ovT'), tab = document.getElementById('ovTab'), lastBtn = null;
var files = { auto: 'd3-auto.html', parfum: 'd3-parfum.html', burger: 'd3-burger.html', villa: 'd3-villa.html', horloge: 'd3-horloge.html', tech: 'd3-tech.html', mode: 'd3-mode.html', meubel: 'd3-meubel.html' };
function openDemo(k, btn) { lastBtn = btn; var T = window.NX.t; t.textContent = T('t3.' + k); f.src = files[k] + (/[?&]force3d=1/.test(location.search) ? '?force3d=1&nolimit=1' : ''); tab.href = files[k]; ov.hidden = false; document.body.classList.add('ovo'); document.getElementById('ovX').focus(); }
function closeDemo() { ov.hidden = true; f.src = 'about:blank'; document.body.classList.remove('ovo'); if (lastBtn) lastBtn.focus(); }
Array.prototype.forEach.call(document.querySelectorAll('[data-demo]'), function (b) { b.addEventListener('click', function () { openDemo(b.getAttribute('data-demo'), b); }); });
document.getElementById('ovX').addEventListener('click', closeDemo);
document.getElementById('ovFs').addEventListener('click', function () { if (f.requestFullscreen) f.requestFullscreen().catch(function () {}); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) closeDemo(); });
/* prices (shown only when the owner has approved them in site.js: CFG.price3d) */
function prices() { var C = window.NX.CFG, T = window.NX.t, l = window.NX.lang();
  Array.prototype.forEach.call(document.querySelectorAll('[data-p3]'), function (e) { var v = +e.getAttribute('data-p3'); e.textContent = C.price3d ? T('t3.from') + ' €' + v.toLocaleString(l === 'ar' ? 'en' : l) : T('t3.onreq'); }); }
Array.prototype.forEach.call(document.querySelectorAll('[data-b3]'),function(a){var C0=window.NX.CFG,l=C0.stripe3d&&C0.stripe3d[a.getAttribute('data-b3')];if(C0.sell3d&&C0.price3d&&l){a.href=l;a.hidden=false}});
document.addEventListener('nx-lang', prices); prices();
})();
