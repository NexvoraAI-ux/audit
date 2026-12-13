/* Fashion demonstration: a configurable 3D handbag. All geometry is procedural (original), same engine as the other demos. */
(function () {
'use strict';
var NX = window.NX3D, g = NX.geo, M = NX.math, hex = M.hex, P = Math.PI;
function mat(c, metal, rough, x) { return Object.assign({ color: hex(c), metal: metal || 0, rough: rough === undefined ? .5 : rough }, x || {}); }
NX.scenes.mode = function (sc) {
  Object.assign(sc.env, { top: hex('#b9a294'), hor: hex('#6d574b'), bot: hex('#120c09'), soft: 1.3, amb: .62, sun: [.5, .75, .7] });
  Object.assign(sc.cam, { theta: .55, phi: 1.32, r: 9.6, ty: 1.55, fov: 34 }); sc.auto = 0;
  var leather = mat('#8a4b2a', 0, .46), dark = mat('#4a2716', 0, .55), gold = mat('#e2b04a', 1, .2), thread = mat('#e6cfae', 0, .7), B = sc.add(sc.node(null, null, [0, 0, 0]));
  /* half depth and half width of the bag at height y (0 bottom, 2.1 top) */
  function W(y) { return 1.62 - .16 * y / 2.1; } function D(y) { return .56 - .3 * Math.pow(y / 2.1, 1.6); }
  function sp(x, e) { return (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), e); }
  B.add(sc.node(g.param(function (u, v) { var a = u * P * 2, y = v * 2.1, r = v < .06 ? .9 + .1 * Math.sqrt(v / .06) : 1; return [W(y) * r * sp(Math.cos(a), .32), y + .12, D(y) * r * sp(Math.sin(a), .42)]; }, 72, 24, true), leather));
  B.add(sc.node(g.param(function (u, v) { var a = u * P * 2; return [W(0) * .9 * v * sp(Math.cos(a), .32), .12, D(0) * .9 * v * sp(Math.sin(a), .42)]; }, 48, 4), dark));
  B.add(sc.node(g.param(function (u, v) { var a = u * P * 2; return [W(2.1) * v * sp(Math.cos(a), .32), 2.2, D(2.1) * v * sp(Math.sin(a), .42)]; }, 48, 4), dark));
  /* flap: from the back edge, over the top, down the front with a rounded lower edge */
  function flap(u, v, off) { var s = u * 2 - 1, len = 1.28 * Math.sqrt(Math.max(0, 1 - .42 * Math.pow(Math.abs(s), 3.2))), o = off || 0, y, z, x = s * 1.5;
    if (v < .3) { var t = v / .3 * P; y = 2.22 + Math.sin(t) * (.13 + o); z = -Math.cos(t) * (.3 + o); } else { var k = (v - .3) / .7; y = 2.22 - k * len; z = D(y - .12) + .045 + o + .03 * Math.sin(k * P); if (k < .12) z = M.lerp(.3 + o, z, M.smooth(k / .12)); }
    return [x * (1.0 + .03 * (v < .3 ? 0 : (v - .3))), y, z]; }
  B.add(sc.node(g.param(function (u, v) { return flap(u, v, .03); }, 44, 34), leather)); B.add(sc.node(g.param(function (u, v) { return flap(u, v, 0); }, 44, 34), dark));
  /* thick flap edge and stitching */
  var ST = [], i, p; for (i = 0; i <= 54; i++) { p = flap(.035 + i / 54 * .93, .955, .042); ST.push({ g: g.sphere(1, 1, 1, 1, 6), m: g.trs(p, [0, 0, 0], [.02, .009, .009]) }); }
  for (i = 0; i < 18; i++) [.035, .965].forEach(function (u) { p = flap(u, .36 + i / 18 * .58, .042); ST.push({ g: g.sphere(1, 1, 1, 1, 6), m: g.trs(p, [0, 0, 0], [.009, .02, .009]) }); });
  B.add(sc.node(g.merge(ST), thread));
  /* clasp */
  var c = flap(.5, .9, .06), cl = B.add(sc.node(null, null, [0, c[1] + .02, c[2] + .02])); cl.add(sc.node(g.superE(.3, .2, .05, .2, .25, 24), gold)); cl.add(sc.node(g.superE(.2, .11, .03, .2, .25, 20), dark, [0, 0, .045]));
  var kn = cl.add(sc.node(g.lathe([[0, 0], [.07, 0], [.07, .05], [.05, .07], [0, .07]], 20, true), gold, [0, 0, .06])); kn.r = [P / 2, 0, 0];
  /* handle with rings */
  function arc(R, H, r) { return g.param(function (u, v) { var a = u * P, b = v * P * 2, nx = Math.cos(a), ny = Math.sin(a); return [(R + r * Math.cos(b)) * nx, (H + r * Math.cos(b)) * ny, r * Math.sin(b)]; }, 48, 12); }
  B.add(sc.node(arc(.72, .95, .075), leather, [0, 2.46, 0]));
  [-.72, .72].forEach(function (x) { var r = B.add(sc.node(g.torus(.11, .026, 28, 8), gold, [x, 2.42, 0])); r.r = [P / 2, 0, 0]; B.add(sc.node(g.box(.18, .1, .12), gold, [x, 2.34, 0])); });
  /* shoulder chain, resting beside the bag */
  var L = [], N = 46; function cat(t) { var a = t * P; return [Math.cos(a) * 1.62, 2.05 + Math.sin(a) * 2.0, -.1 - Math.sin(a) * .18]; }
  for (i = 0; i <= N; i++) { var q = cat(i / N), q2 = cat(Math.min(1, i / N + .01)), q1 = cat(Math.max(0, i / N - .01)), an = Math.atan2(q2[1] - q1[1], q2[0] - q1[0]); L.push({ g: g.torus(1, .26, 12, 6), m: g.mul(g.trs(q, [0, 0, an], [1, 1, 1]), g.trs([0, 0, 0], [i % 2 ? P / 2 : 0, 0, 0], [.085, .055, .055])) }); }
  var half = Math.ceil(L.length / 2), ch = B.add(sc.node(null, null)); ch.add(sc.node(g.merge(L.slice(0, half)), gold)); ch.add(sc.node(g.merge(L.slice(half)), gold));
  /* plinth */
  sc.add(sc.node(g.lathe([[0, 0], [2.5, 0], [2.5, -.16], [0, -.16]].reverse(), 64, true), mat('#3a2c25', .1, .5), [0, .1, 0])); var rg = sc.add(sc.node(g.torus(2.5, .014, 90, 6), gold, [0, .1, 0])); sc.add(sc.shadow(0, .115, 0, 2.2, .8));
  var kf = [{ p: 0, r: 9.6, phi: 1.32, ty: 1.95 }, { p: .5, r: 4.9, phi: 1.36, ty: 1.35 }, { p: 1, r: 9, phi: 1.22, ty: 1.95 }], s = 0, last = 0, locked = false;
  function k(key) { for (var j = 0; j < kf.length - 1; j++) if (s <= kf[j + 1].p) return M.lerp(kf[j][key], kf[j + 1][key], M.smooth((s - kf[j].p) / (kf[j + 1].p - kf[j].p))); return kf[2][key]; }
  var sw = 0; sc.onFrame = function (t, dt) { ['r', 'phi', 'ty'].forEach(function (x) { sc.cam[x] += (k(x) - sc.cam[x]) * .08; });
    var mid = s > .34 && s < .68; if (mid && !sc.ptr.down) { var th = sc.cam.theta % (P * 2); if (th > P) th -= P * 2; if (th < -P) th += P * 2; sc.cam.theta = th + (.28 - th) * .05; } sc.auto = 0; if (!mid && !sc.dragged) { sw += dt; sc.cam.theta += (.42 + .55 * Math.sin(sw * .55) - sc.cam.theta) * .04; } };
  return { scroll: function (v) { s = v; }, set: function (a, v) {
    if (a === 'leather') { leather.color = hex(v); dark.color = leather.color.map(function (x) { return x * .42; }); thread.color = hex(v === '#d9c7ad' ? '#7b6448' : '#e6cfae'); }
    if (a === 'metal') { gold.color = hex(v === 'gold' ? '#e2b04a' : v === 'silver' ? '#d3d7dd' : '#26272b'); gold.rough = v === 'black' ? .34 : .2; }
    if (a === 'chain') ch.visible = v === 'on'; } };
};
})();
