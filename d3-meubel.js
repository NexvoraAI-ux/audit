/* Furniture demonstration: a small showroom with a configurable sofa. All geometry is procedural (original), same engine as the other demos. */
(function () {
'use strict';
var NX = window.NX3D, g = NX.geo, M = NX.math, hex = M.hex, P = Math.PI;
function mat(c, metal, rough, x) { return Object.assign({ color: hex(c), metal: metal || 0, rough: rough === undefined ? .5 : rough }, x || {}); }
NX.scenes.meubel = function (sc) {
  Object.assign(sc.env, { top: hex('#d8cdbf'), hor: hex('#9a8c7c'), bot: hex('#2b241e'), soft: .3, amb: .8, sun: [.45, .85, .6] });
  Object.assign(sc.cam, { theta: .5, phi: 1.26, r: 12, ty: .95, fov: 34 }); sc.auto = 0;
  var fabric = mat('#6f7f6a', 0, .93), seam = mat('#4d5a49', 0, .95), accent = mat('#c98b5a', 0, .9), legs = mat('#b98a57', 0, .5), brass = mat('#d8ab52', 1, .25), wood = mat('#a97c4f', 0, .5), dark = mat('#2c2a29', .2, .5), shade = mat('#f3e3c6', 0, .8, { emis: [.55, .42, .24] });
  function sp(x, e) { return (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), e); }
  /* soft block: rounded box with slightly domed faces; w, h, d are full sizes */
  function soft(w, h, d, puff) { return g.superE(w / 2, h / 2, d / 2, .3, .16, 56, function (p) { var x = p[0] / (w / 2), z = p[2] / (d / 2), k = Math.max(0, (1 - x * x) * (1 - z * z)); p[1] += (p[1] > 0 ? 1 : -.2) * (puff || 0) * k; return p; }); }
  /* piping around the widest line of a cushion */
  function piping(w, d, r) { return g.param(function (u, v) { var a = u * P * 2, b = v * P * 2, x = sp(Math.cos(a), .16), z = sp(Math.sin(a), .16), l = Math.hypot(x, z); return [x * w / 2 + x / l * r * Math.cos(b), r * Math.sin(b), z * d / 2 + z / l * r * Math.cos(b)]; }, 120, 8, true); }
  function leg(G, x, z) { var n = G.add(sc.node(g.lathe([[.045, -.42], [.085, 0]], 18, true), legs, [x, .42, z])); n.r = [z > 0 ? -.1 : .1, 0, x > 0 ? .1 : -.1]; }
  function cushion(G, w, d, x, z) { G.add(sc.node(soft(w - .03, .42, d, .07), fabric, [x, .98, z])); G.add(sc.node(piping(w - .03, d, .016), seam, [x, .98, z])); }
  function back(G, w, x, z) { var n = G.add(sc.node(null, null, [x, 1.5, z])); n.r = [-.16, 0, 0]; var q = n.add(sc.node(soft(w - .05, .46, .98, .1), fabric)); q.r = [P / 2, 0, 0]; var s = n.add(sc.node(piping(w - .05, .98, .015), seam)); s.r = [P / 2, 0, 0]; }
  function pillow(G, m, x, z, rz) { var n = G.add(sc.node(g.superE(.36, .36, .15, .75, .75, 36, function (p) { var k = 1 + .16 * Math.pow(Math.abs(p[0] * p[1]) / .13, 1.0); return [p[0] * k, p[1] * k, p[2]]; }), m, [x, 1.53, z])); n.r = [-.3, 0, rz]; }
  function sofa(seats, corner) {
    var G = sc.add(sc.node(null, null, [0, .1, 0])), cw = 1.28, w = cw * seats, i, x0 = -w / 2 + cw / 2;
    G.add(sc.node(soft(w + .5, .36, 1.75, 0), fabric, [0, .62, 0]));                      /* frame */
    G.add(sc.node(soft(w + .5, 1.18, .34, 0), fabric, [0, 1.05, -.76]));                   /* back frame */
    [-1, 1].forEach(function (s) { if (corner && s > 0) return; G.add(sc.node(soft(.36, .86, 1.78, .02), fabric, [s * (w / 2 + .17), .9, .02])); });
    for (i = 0; i < seats; i++) { var x = x0 + i * cw, ch = corner && i === seats - 1; cushion(G, cw, ch ? 2.75 : 1.42, x, ch ? .82 : .16); back(G, cw, x, -.44); if (ch) G.add(sc.node(soft(cw + .24, .36, 3.0, 0), fabric, [x + .12, .62, .64])); }
    pillow(G, accent, x0 - .12, -.08, .14); if (seats > 2) pillow(G, seam, x0 + cw * (seats - 1) + .1, -.08, -.12);
    var e = w / 2 + .12; leg(G, -e, .72); leg(G, -e, -.72); leg(G, e, -.72); leg(G, e, corner ? 1.98 : .72); if (corner) leg(G, e - cw, 1.98);
    G.add(sc.shadow(0, .015, .1, w / 2 + .75, .55)); if (corner) G.add(sc.shadow(x0 + cw * (seats - 1), .02, 1.4, 1.3, .45)); return G;
  }
  var models = { two: sofa(2), three: sofa(3), corner: sofa(3, true) }; models.two.visible = models.corner.visible = false;
  /* showroom: floor, rug, side table, lamp and vase */
  sc.add(sc.node(g.lathe([[0, 0], [4.7, 0], [4.7, -.14], [0, -.14]].reverse(), 80, true), mat('#8d6b4c', 0, .55), [0, .02, 0]));
  sc.add(sc.node(g.lathe([[0, .05], [3.15, .05], [3.2, 0]].reverse(), 80, true), mat('#d9cfc0', 0, .97), [0, .03, .5])); sc.add(sc.node(g.torus(2.95, .02, 100, 6), mat('#b3a48f', 0, .95), [0, .085, .5]));
  var T = sc.add(sc.node(null, null, [-2.95, .085, .75])); T.add(sc.node(g.lathe([[0, .82], [.5, .82], [.52, .79], [.5, .76], [0, .76]].reverse(), 48, true), wood)); T.add(sc.node(g.lathe([[.04, .76], [.04, .04], [.3, .04], [.3, 0]].reverse(), 32, true), dark));
  T.add(sc.node(g.lathe([[.0, .83], [.1, .83], [.17, .98], [.14, 1.14], [.055, 1.24], [.075, 1.3]].reverse(), 36), mat('#e9e2d6', 0, .35), [.1, 0, 0])); T.add(sc.shadow(0, .006, 0, .6, .4));
  var LP = sc.add(sc.node(null, null, [-3.05, .04, -1.0])); LP.add(sc.node(g.lathe([[0, .05], [.34, .05], [.36, 0]].reverse(), 40, true), brass)); LP.add(sc.node(g.lathe([[.022, 3.1], [.022, .05]], 12, true), brass)); LP.add(sc.node(g.lathe([[.3, 3.3], [.48, 2.72]], 48, true), shade)); LP.add(sc.shadow(0, .02, 0, .5, .4));
  var kf = [{ p: 0, r: 13.2, phi: 1.24, ty: 1.2 }, { p: .5, r: 7.2, phi: 1.12, ty: 1.15 }, { p: 1, r: 12.6, phi: 1.16, ty: 1.2 }], s = 0, sw = 0;
  function k(key) { for (var j = 0; j < 2; j++) if (s <= kf[j + 1].p) return M.lerp(kf[j][key], kf[j + 1][key], M.smooth((s - kf[j].p) / (kf[j + 1].p - kf[j].p))); return kf[2][key]; }
  sc.onFrame = function (t, dt) { ['r', 'phi', 'ty'].forEach(function (x) { sc.cam[x] += (k(x) - sc.cam[x]) * .08; }); if (!sc.dragged) { sw += dt; sc.cam.theta += (.42 * Math.sin(sw * .4 + .9) - sc.cam.theta) * .04; } };
  var C = { '#6f7f6a': '#4d5a49', '#c9b79c': '#9c8a70', '#9b4f3a': '#6e3526', '#3d4c63': '#28344a', '#4a4744': '#2e2c2a' };
  return { scroll: function (v) { s = v; }, set: function (a, v) {
    if (a === 'fabric') { fabric.color = hex(v); seam.color = hex(C[v] || '#444444'); accent.color = hex(v === '#9b4f3a' ? '#d9c3a0' : '#c98b5a'); }
    if (a === 'legs') { legs.color = hex(v === 'oak' ? '#b98a57' : v === 'black' ? '#1d1c1c' : '#d8ab52'); legs.metal = v === 'brass' ? 1 : 0; legs.rough = v === 'brass' ? .25 : .5; }
    if (a === 'model') { Object.keys(models).forEach(function (m) { models[m].visible = m === v; }); var z = models[v].s; z[0] = z[1] = z[2] = .93; sc.tween(z, { 0: 1, 1: 1, 2: 1 }, 450); } } };
};
})();
