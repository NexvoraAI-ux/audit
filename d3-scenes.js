/* Scene builders for the six NEXVORA 3D demonstration websites + the service page hero. All geometry is procedural (original). */
(function () {
'use strict';
var NX = window.NX3D, S = NX.scenes, g = NX.geo, M = NX.math, hex = M.hex, P = Math.PI;
function mat(c, metal, rough, extra) { return Object.assign({ color: typeof c === 'string' ? hex(c) : c, metal: metal || 0, rough: rough === undefined ? .5 : rough }, extra || {}); }
function ring(n, f) { var o = [], i; for (i = 0; i < n; i++) o.push(f(i)); return o; }
function blobs(n, f) { var a = new Float32Array(n * 3), i, p; for (i = 0; i < n; i++) { p = f(i, n); a[i*3] = p[0]; a[i*3+1] = p[1]; a[i*3+2] = p[2]; } return a; }
function lerpK(kf, p, key) { for (var i = 0; i < kf.length - 1; i++) if (p <= kf[i+1].p) { var t = M.smooth((p - kf[i].p) / (kf[i+1].p - kf[i].p)); return M.lerp(kf[i][key], kf[i+1][key], t); } return kf[kf.length - 1][key]; }
function follow(sc, kf, p, skipTheta) { ['r', 'phi', 'tx', 'ty', 'tz'].forEach(function (k) { sc.cam[k] += (lerpK(kf, p, k) - sc.cam[k]) * .08; }); }

/* ===== 1. Luxury automotive ===== */
S.auto = function (sc) {
  sc.env.top = hex('#5a6a92'); sc.env.hor = hex('#2c3752'); sc.env.bot = hex('#06070c'); sc.env.soft = 1.8; sc.env.amb = .45;
  Object.assign(sc.cam, { theta: .85, phi: 1.3, r: 9, ty: .55, fov: 34 }); sc.auto = .22;
  var paint = mat('#c1121f', .85, .2), car = sc.add(sc.node(null, null, [0, 0, 0]));
  var gloss = { c: .2 };
  function taper(p) { var s = M.smooth(p[0] / 2.3); if (p[0] > 0) { p[1] *= 1 - .34 * s; p[2] *= 1 - .22 * s * s; } else { p[1] *= 1 - .12 * M.smooth(-p[0] / 2.3); } return p; }
  var body = car.add(sc.node(g.superE(2.35, .36, 1.0, .45, .5, 48, taper), paint, [0, .64, 0]));
  var cab = car.add(sc.node(g.superE(1.1, .3, .8, .55, .75, 36, function (p) { p[0] += p[1] * -.9; return p; }), mat('#0a1020', .9, .06, { alpha: .93 }), [-.35, .98, 0]));
  var roof = car.add(sc.node(g.superE(.8, .05, .62, .4, .5, 28, function (p) { p[0] += p[1] * -.9; return p; }), paint, [-.62, 1.22, 0]));
  var darkM = mat('#0b0c10', .6, .5);
  car.add(sc.node(g.box(.28, .05, 1.9), darkM, [2.22, .34, 0]));
  var wing = car.add(sc.node(g.box(.42, .05, 1.85), paint, [-2.2, 1.1, 0])); car.add(sc.node(g.box(.1, .3, .08), darkM, [-2.15, .9, .5])); car.add(sc.node(g.box(.1, .3, .08), darkM, [-2.15, .9, -.5]));
  [1, -1].forEach(function (s) { car.add(sc.node(g.box(.2, .12, .14), paint, [.55, .98, s * 1.0]));
    car.add(sc.node(g.box(.05, .06, .38), mat('#fff', 0, .3, { emis: [1.2, 1.15, 1], mode: 0 }), [2.0, .72, s * .6]));
    car.add(sc.node(g.box(.04, .05, .25), mat('#f00', 0, .3, { emis: [1.4, .05, .05] }), [-2.28, .78, s * .78])); });
  car.add(sc.node(g.box(.04, .05, 1.2), mat('#f00', 0, .3, { emis: [1.2, .04, .04] }), [-2.3, .78, 0]));
  var rimM = mat('#d8dde6', 1, .18), wheels = [];
  [[1.45, 1.0], [1.45, -1.0], [-1.45, 1.0], [-1.45, -1.0]].forEach(function (w) {
    var grp = car.add(sc.node(null, null, [w[0], .46, w[1]])); grp.r = [P / 2, 0, 0]; var spin = grp.add(sc.node(null, null, [0, 0, 0]));
    spin.add(sc.node(g.lathe([[.28, -.21], [.45, -.19], [.49, -.08], [.49, .08], [.45, .19], [.28, .21]], 28, true), mat('#0c0c0e', 0, .85)));
    spin.add(sc.node(g.lathe([[0, .17], [.3, .17], [.31, .12], [.31, -.12], [.3, -.17], [0, -.17]], 28, true), rimM));
    for (var i = 0; i < 5; i++) { var sp = sc.node(g.box(.44, .05, .08), rimM, [0, .19, 0]); sp.r = [0, i / 5 * P * 2, 0]; sp.p = [Math.cos(i / 5 * P * 2) * 0, .19, 0]; spin.add(sp); }
    var hub = sc.node(g.lathe([[0, .2], [.09, .2], [.09, .17]], 16, true), mat('#222', .8, .4)); spin.add(hub); wheels.push(spin); });
  sc.add(sc.node(g.lathe([[0, 0], [3.8, 0], [3.8, .06], [0, .06]], 64, true), mat('#10131c', .6, .35), [0, 0, 0]));
  var rg = sc.add(sc.node(g.torus(3.5, .018, 80, 6), mat('#fff', 0, .5, { emis: [.25, .5, 1.4], mode: 0 }), [0, .09, 0]));
  sc.add(sc.shadow(0, .075, 0, 3.0, .75));
  var kf = [{ p: 0, r: 9, phi: 1.3, tx: 0, ty: .55, tz: 0 }, { p: .5, r: 4.6, phi: 1.42, tx: 1.4, ty: .5, tz: .9 }, { p: 1, r: 6.5, phi: 1.15, tx: -1.2, ty: .8, tz: 0 }], sp = 0, last = 0;
  sc.onFrame = function (t, dt) { wheels.forEach(function (w) { w.r[1] += dt * 1.5; }); rg.mat.emis = [.25 + .1 * Math.sin(t * 2), .5, 1.4]; if (sp !== last) { sc.cam.theta += (sp - last) * 3.2; last = sp; } follow(sc, kf, sp); };
  return { scroll: function (p) { sp = p; },
    set: function (k, v) { if (k === 'color') { paint.color = hex(v); } if (k === 'finish') { paint.rough = v === 'mat' ? .62 : .2; paint.metal = v === 'mat' ? .5 : .85; } if (k === 'rims') { rimM.color = hex(v === 'black' ? '#15161a' : v === 'gold' ? '#d9a93a' : '#d8dde6'); rimM.rough = v === 'black' ? .35 : .18; }
      if (k === 'wing') { wing.visible = v === 'on'; } } };
};

/* ===== 2. Luxury perfume ===== */
S.parfum = function (sc) {
  sc.env.top = hex('#8a74a0'); sc.env.hor = hex('#4a3a58'); sc.env.bot = hex('#0a0710'); sc.env.soft = 2.2; sc.env.amb = .5;
  Object.assign(sc.cam, { theta: 0, phi: 1.4, r: 15, ty: 1.5, fov: 34 }); sc.auto = 0; sc.parallax = .25;
  var cols = ['#e8869f', '#e2a233', '#5fd1a8'], b = [], gold = mat('#e8c26a', 1, .28);
  cols.forEach(function (c, i) {
    var grp = sc.add(sc.node(null, null, [(i - 1) * 3.6, 0, i === 1 ? -.8 : 0])), liq = hex(c);
    grp.add(sc.node(g.lathe([[0, 0], [1.25, 0], [1.3, .06], [1.3, .16], [0, .16]], 36, true), mat('#15121a', .7, .3), [0, -.2, 0]));
    var glass = grp.add(sc.node(g.superE(1.0, 1.05, .62, .22, .22, 28), mat('#dfeaf5', 0, .04, { alpha: .22 }), [0, 1.3, 0]));
    var lq = grp.add(sc.node(g.superE(.9, .92, .52, .22, .22, 24), mat(liq, 0, .12, { alpha: .92, emis: [liq[0] * .25, liq[1] * .25, liq[2] * .25] }), [0, 1.2, 0]));
    grp.add(sc.node(g.lathe([[.34, 2.28], [.44, 2.28], [.44, 2.46], [.34, 2.46]], 24, true), gold));
    var cap = grp.add(sc.node(g.superE(.5, .62, .5, .3, .3, 24), gold, [0, 2.95, 0]));
    grp.add(sc.node(g.box(.72, .34, .02), mat('#f4efe6', 0, .5), [0, 1.1, .64]));
    grp.add(sc.node(g.box(.5, .02, .021), gold, [0, 1.1, .655]));
    grp.add(sc.shadow(0, -.04, 0, 1.8, .6)); b.push({ grp: grp, liq: lq, cap: cap, c: c }); });
  var n = 700, ps = sc.particles({ count: n, a: blobs(n, function () { return [(Math.random() - .5) * 14, Math.random() * 7 - .5, (Math.random() - .5) * 6]; }), size: 1.2, c1: hex('#f3d99a'), c2: hex('#ffffff'), alpha: .85, rep: .9 });
  var sel = 1, tx = 0;
  sc.onFrame = function (t, dt) { b.forEach(function (o, i) { o.grp.p[1] = Math.sin(t * 1.1 + i * 2) * .16; o.grp.r[1] += dt * (i === sel ? .6 : .18); }); ps.spin = t * .02; sc.cam.tx += (tx - sc.cam.tx) * .05; sc.cam.theta += (0 - sc.cam.theta) * .02; };
  return { scroll: function (p) { sc.cam.r += ((15 - p * 5) - sc.cam.r) * .06; sc.cam.ty += ((1.4 + p * .6) - sc.cam.ty) * .06; },
    set: function (k, v) { if (k === 'bottle') { sel = +v; tx = (sel - 1) * 3.6 * .8; sc.cam.r = 11; } } };
};

/* ===== 3. Exploded burger ===== */
S.burger = function (sc) {
  sc.env.top = hex('#5a4630'); sc.env.hor = hex('#2e2318'); sc.env.bot = hex('#0a0705'); sc.env.soft = 1.2; sc.env.amb = .6;
  Object.assign(sc.cam, { theta: .5, phi: 1.2, r: 11, ty: 1.2, fov: 34 }); sc.auto = .3;
  var bread = mat('#cf8c3a', 0, .42), L = {}, order = [];
  function layer(id, node, y0, off) { node.p[1] = y0; sc.add(node); L[id] = { n: node, y0: y0, off: off, base: node.mat ? node.mat.color.slice() : null }; order.push(id); return node; }
  var bot = sc.node(g.lathe([[0, 0], [1.42, 0], [1.55, .06], [1.55, .3], [1.42, .38], [0, .4]], 40), bread);
  layer('bun-bottom', bot, 0, 0);
  layer('patty', sc.node(g.lathe([[0, 0], [1.45, 0], [1.56, .08], [1.56, .28], [1.45, .38], [0, .38]], 40), mat('#4a2a1c', 0, .85)), .42, 1.1);
  function sheet(yo) { return g.param(function (u, v) { var x = (u - .5) * 3.2, z = (v - .5) * 3.2, d = Math.max(Math.abs(x), Math.abs(z)) / 1.6; return [x, yo - .26 * Math.pow(d, 3), z]; }, 12, 12); }
  var cheeseG = g.merge([{ g: sheet(0), m: g.ident() }, { g: sheet(-.05), m: g.ident() }]), cheese = sc.node(cheeseG, mat('#f5a912', 0, .32)); cheese.r = [0, P / 4, 0]; layer('cheese', cheese, .82, 2.2);
  var tom = sc.node(g.merge([{ g: g.lathe([[0, 0], [1.3, 0], [1.36, .05], [1.3, .1], [0, .1]], 32, true), m: g.trs([0, 0, 0], [0, 0, 0], [1, 1, 1]) }, { g: g.lathe([[0, 0], [1.3, 0], [1.36, .05], [1.3, .1], [0, .1]], 32, true), m: g.trs([.3, .16, .1], [0, 0, 0], [.85, 1, .85]) }]), mat('#d62c1e', 0, .22)); layer('tomaat', tom, .98, 3.1);
  var onion = sc.node(null, null); [1.0, .68, .36].forEach(function (R) { onion.add(sc.node(g.torus(R, .05, 40, 8), mat('#eadcf2', 0, .3, { alpha: .92 }), [0, 0, 0])); }); onion.mat = { color: [.9, .85, .95] }; layer('ui', onion, 1.12, 3.8);
  var lettuce = sc.node(g.param(function (u, v) { var a = u * P * 2, r = v * 1.9 * (1 + .07 * Math.sin(9 * a)); return [Math.cos(a) * r, .11 * Math.sin(7 * a + v * 6) * v, Math.sin(a) * r]; }, 56, 10), mat('#5fb02e', 0, .4)); layer('sla', lettuce, 1.24, 4.5);
  var top = sc.node(g.lathe([[0, 0], [1.45, 0], [1.6, .06], [1.62, .25], [1.45, .62], [1.05, .93], [.55, 1.07], [0, 1.1]], 44), mat('#c47d2e', 0, .35));
  var seeds = []; for (var i = 0; i < 38; i++) { var a = Math.random() * P * 2, t = .35 + Math.random() * .6, R = (1 - t * t) * 1.45 + .15, Y = .15 + (1 - Math.pow(t, 1.6)) * .9; seeds.push({ g: g.sphere(1, 0, 0, 0, 10), m: g.trs([Math.cos(a) * R * .93, Y, Math.sin(a) * R * .93], [0, -a, Math.PI / 2 - .6 * t - .3], [.05, .1, .055]) }); }
  top.add(sc.node(g.merge(seeds.map(function (s) { return { g: s.g, m: s.m }; })), mat('#f1e3bf', 0, .4)));
  layer('bun-top', top, 1.4, 5.8);
  var steamN = 120, st = new Float32Array(steamN * 3), sv = [], si; for (si = 0; si < steamN; si++) { sv.push(Math.random() * 3); }
  var steam = sc.particles({ count: steamN, a: st, size: 2.4, c1: hex('#ffffff'), c2: hex('#ffd9a8'), alpha: .35, rep: 0 });
  sc.add(sc.shadow(0, -.02, 0, 2.6, .7)); sc.add(sc.node(g.lathe([[0, 0], [2.4, 0], [2.4, .08], [0, .08]], 48, true), mat('#6b6f75', .8, .25), [0, -.12, 0]));
  var e = 0, tgt = 0.6, hl = null, ptsU = 0;
  function apply() { order.forEach(function (id) { var l = L[id]; l.n.p[1] = l.y0 + l.off * e; }); sc.cam.ty += ((1.1 + e * 2.7) - sc.cam.ty) * .1; sc.cam.r += ((9.5 + e * 6.5) - sc.cam.r) * .06; }
  sc.onFrame = function (t, dt) { e += (tgt - e) * Math.min(1, dt * 4); apply(); L['tomaat'].n.r[1] += dt * .6; L['sla'].n.r[1] = Math.sin(t * .8) * .08; L['ui'].n.r[1] += dt * .4;
    order.forEach(function (id) { var l = L[id], m = l.n.mat; var on = hl === id; if (l.n.mat && l.n.mat.emis) { var k = on ? .22 + .12 * Math.sin(t * 6) : 0; m.emis = [(m.color[0] * k), (m.color[1] * k), (m.color[2] * k)]; } l.n.s = on ? [1.03, 1.03, 1.03] : [1, 1, 1]; });
    for (si = 0; si < steamN; si++) { sv[si] += dt * .5; if (sv[si] > 3) sv[si] = 0; var h = sv[si], aa = si * 2.4; st[si*3] = Math.cos(aa) * (.6 + h * .15) * (si % 5 / 5 + .3); st[si*3+1] = L['patty'].n.p[1] + .4 + h * .7; st[si*3+2] = Math.sin(aa) * (.6 + h * .15) * (si % 7 / 7 + .3); }
    if ((ptsU++ & 1) === 0) steam.upload(st); steam.visible = e < .4; };
  steam.upload = function (arr) { var gl = sc.gl; gl.bindBuffer(gl.ARRAY_BUFFER, steam.ba); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, steam.bb); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW); };
  order.forEach(function (id) { var l = L[id]; if (!l.n.mat || !l.n.mat.emis) l.n.mat = l.n.mat || {}; });
  return { scroll: function (p) { tgt = M.clamp(p * 1.15, 0, 1); }, set: function (k, v) { if (k === 'explode') tgt = +v; if (k === 'hl') hl = v || null; }, layers: order };
};

/* ===== 4. 3D villa ===== */
S.villa = function (sc) {
  var day = { top: hex('#8fc2f0'), hor: hex('#e6eef5'), bot: hex('#4a5a45'), sunCol: [1.5, 1.4, 1.2], sun: [.5, .8, .6], amb: .7, soft: .5 },
    night = { top: hex('#070d22'), hor: hex('#1b2342'), bot: hex('#05070d'), sunCol: [.18, .22, .4], sun: [-.3, .6, .5], amb: .35, soft: .15 };
  Object.assign(sc.env, day); Object.assign(sc.cam, { theta: .7, phi: 1.15, r: 27, ty: 1.8, fov: 36 }); sc.auto = .12;
  sc.add(sc.node(g.lathe([[0, 0], [16, 0], [16, -.3], [0, -.3]], 48, true), mat('#3f7a3b', 0, 1)));
  sc.add(sc.node(g.box(10, .16, 7), mat('#bdb6aa', 0, .8), [0, .08, 1.2]));
  var white = mat('#f1eee8', 0, .85), wood = mat('#b5824f', 0, .7), dark = mat('#26272b', .3, .6);
  sc.add(sc.node(g.box(8.2, 2.7, 4.4), white, [-.4, 1.5, -.5]));
  var gl1 = sc.add(sc.node(g.box(6.4, 2.1, .06), mat('#a9d2ea', .2, .04, { alpha: .3 }), [-.7, 1.45, 1.72]));
  var upper = sc.add(sc.node(null, null, [0, 0, 0]));
  upper.add(sc.node(g.box(5.4, 2.4, 3.6), wood, [1.0, 4.1, -.3]));
  var gl2 = upper.add(sc.node(g.box(3.8, 1.5, .06), mat('#a9d2ea', .2, .04, { alpha: .3 }), [1.2, 4.0, 1.52]));
  upper.add(sc.node(g.box(6.2, .22, 4.4), dark, [1.0, 5.4, -.3])); sc.add(sc.node(g.box(9, .22, 5.2), dark, [-.4, 2.95, -.3]));
  sc.add(sc.node(g.box(3.2, .08, 1.6), mat('#8a6a48', 0, .8), [2.3, .2, 4.9]));
  var pool = sc.add(sc.node(g.box(4.4, .06, 2.2), mat('#2fb4d9', .2, .05, { alpha: .8, emis: [.0, .12, .2] }), [2.7, .2, 3.4]));
  sc.add(sc.node(g.box(4.8, .12, 2.6), mat('#e8e4da', 0, .7), [2.7, .14, 3.4])); pool.p[1] = .22;
  var lamps = [], interior = [];
  interior.push(sc.add(sc.node(g.box(2.2, .5, .9), mat('#4a4f5a', 0, .9), [-2, .45, .6]))); interior.push(sc.add(sc.node(g.box(1.1, .3, .7), mat('#8a6a48', 0, .6), [-.6, .3, .4])));
  [[-6.5, -2.5], [6.5, -3], [-7, 3], [7.5, 1], [5, -5], [-4, -5]].forEach(function (p, i) { var s = 1 + (i % 3) * .2; sc.add(sc.node(g.lathe([[0, 0], [.18, 0], [.15, 1.4], [0, 1.4]], 8, true), mat('#6b4a2c', 0, .9), [p[0], 0, p[1]]));
    var cr = sc.add(sc.node(g.sphere(1.3 * s, 1, 1.1, 1, 14), mat('#2f7a34', 0, .8), [p[0], 2.1 * s, p[1]])); });
  [[-3, 3.6], [-1, 3.8], [3, 5.6], [6, 4.2], [-5, 1.8]].forEach(function (p) { lamps.push(sc.add(sc.node(g.sphere(.16, 1, 1, 1, 8), mat('#ffd9a0', 0, .3, { emis: [.02, .015, .01] }), [p[0], .35, p[1]]))); });
  [[1.6, 3.3], [1.6, 4.1]].forEach(function (p) { sc.add(sc.node(g.box(.6, .18, 1.7), mat('#f4f4f2', 0, .6), [p[0] - 1.7, .3, p[1] + .6])); });
  sc.add(sc.shadow(-.4, -.02, -.5, 9, .35)); var night_ = false, tNight = 0, cur = 0;
  function env() { var a = day, b = night, k = cur; ['top', 'hor', 'bot', 'sunCol', 'sun'].forEach(function (key) { sc.env[key] = a[key].map(function (v, i) { return M.lerp(v, b[key][i], k); }); }); sc.env.amb = M.lerp(day.amb, night.amb, k); sc.env.soft = M.lerp(day.soft, night.soft, k);
    [gl1, gl2].forEach(function (n) { n.mat.emis = [.9 * k, .6 * k, .25 * k]; n.mat.alpha = M.lerp(.3, .6, k); }); lamps.forEach(function (l) { l.mat.emis = [1.6 * k + .02, 1.1 * k + .015, .5 * k + .01]; }); pool.mat.emis = [0, .12 + .5 * k, .2 + .7 * k]; }
  sc.onFrame = function () { cur += (tNight - cur) * .05; env(); };
  var views = { front: { theta: 0, phi: 1.35, r: 22, tx: 0, ty: 2.2, tz: 0 }, pool: { theta: .9, phi: 1.3, r: 13, tx: 2, ty: 1, tz: 3 }, top: { theta: .6, phi: .6, r: 28, tx: 0, ty: 1, tz: 0 }, side: { theta: 1.9, phi: 1.2, r: 24, tx: 0, ty: 2.4, tz: 0 } };
  return { set: function (k, v) { if (k === 'night') { tNight = v === 'on' ? 1 : 0; } if (k === 'upper') { upper.visible = v === 'on'; } if (k === 'view') { sc.auto = 0; sc.fly(views[v], 1500); } if (k === 'orbit') { sc.auto = .14; } }, scroll: function () {} };
};

/* ===== 5. Luxury watch ===== */
S.horloge = function (sc) {
  sc.env.top = hex('#aab6d6'); sc.env.hor = hex('#7683a3'); sc.env.bot = hex('#06070c'); sc.env.soft = 2.4; sc.env.amb = .5;
  Object.assign(sc.cam, { theta: .0, phi: 1.2, r: 13, ty: 0, fov: 32 }); sc.auto = 0; sc.parallax = .5;
  var caseM = mat('#c8ccd2', 1, .22), dialM = mat('#16284f', .3, .35), strapM = mat('#17171a', 0, .75), W = sc.add(sc.node(null, null, [0, 0, 0]));
  W.r = [P / 2, 0, 0]; var steel = false;
  W.add(sc.node(g.lathe([[0, -.3], [1.5, -.3], [1.58, -.2], [1.58, .26], [1.5, .3], [0, .3]], 56, true), caseM));
  W.add(sc.node(g.lathe([[1.22, .3], [1.58, .3], [1.58, .4], [1.22, .4], [1.22, .3]], 56, true), caseM));
  W.add(sc.node(g.lathe([[1.3, .315], [0, .315]], 48, true), dialM)); var dial = W.kids[W.kids.length - 1];
  W.add(sc.node(g.lathe([[1.22, .38], [1.05, .46], [.6, .52], [0, .54]], 40), mat('#ffffff', 0, .02, { alpha: .1 })));
  var lume = mat('#ece8d6', 0, .5, { emis: [.06, .06, .05] });
  for (var i = 0; i < 12; i++) { var a = i / 12 * P * 2, big = i % 3 === 0, mk = sc.node(g.box(big ? .1 : .06, .03, big ? .3 : .2), lume, [Math.sin(a) * 1.05, .34, -Math.cos(a) * 1.05]); mk.r = [0, -a, 0]; W.add(mk); }
  function hand(len, w, col, y) { var s = sc.node(null, null, [0, y, 0]); s.add(sc.node(g.box(w, .025, len), col, [0, 0, -len / 2 + .12])); W.add(s); return s; }
  var hh = hand(.62, .11, mat('#f2f2ee', .8, .25), .37), mh = hand(.95, .075, mat('#f2f2ee', .8, .25), .39), sh = hand(1.08, .025, mat('#e53935', .5, .3), .41);
  W.add(sc.node(g.lathe([[0, .4], [.09, .4], [.09, .45], [0, .45]], 16, true), mat('#ddd', 1, .2), [0, 0, 0]));
  var crown = sc.node(g.lathe([[0, -.18], [.2, -.18], [.2, .18], [0, .18]], 20, true), caseM, [1.72, 0, 0]); crown.r = [0, 0, -P / 2]; W.add(crown);
  [[-.75, -1.55], [.75, -1.55], [-.75, 1.55], [.75, 1.55]].forEach(function (l) { W.add(sc.node(g.box(.32, .44, .6), caseM, [l[0], 0, l[1]])); });
  var straps = []; [-1, 1].forEach(function (d) { for (var k = 0; k < 7; k++) { var seg = sc.node(g.box(1.3 - k * .03, .2, .62), strapM, [0, -.1 - k * k * .05, d * (2.0 + k * .62)]); seg.r = [d * -k * .1, 0, 0]; W.add(seg); straps.push(seg); } });
  
  var tilt = 0;
  sc.onFrame = function (t) { var d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60; sh.r[1] = -s / 60 * P * 2; mh.r[1] = -m / 60 * P * 2; hh.r[1] = -h / 12 * P * 2;
    W.r[2] = Math.sin(t * .5) * .08; W.r[0] = P / 2 + Math.sin(t * .4) * .05; };
  var cases = { steel: ['#c8ccd2', 1, .22], gold: ['#e3b341', 1, .2], rose: ['#e0a58f', 1, .22], black: ['#2b2d31', .85, .3] }, dials = { navy: '#16284f', black: '#0d0d0f', white: '#eeeae0', green: '#1f4d3a' }, straps_ = { black: ['#17171a', 0, .75], brown: ['#5a3720', 0, .7] };
  return { scroll: function (p) { sc.cam.r += ((13 - p * 4) - sc.cam.r) * .06; },
    set: function (k, v) { if (k === 'case') { var c = cases[v]; caseM.color = hex(c[0]); caseM.metal = c[1]; caseM.rough = c[2]; if (steel) strapM.color = caseM.color; } if (k === 'dial') { var dc = dials[v] || v; dialM.color = hex(dc); lume.color = hex((v === 'white' || dc === '#eeeae0') ? '#222' : '#ece8d6'); }
      if (k === 'strap') { if (v === 'steel') { steel = true; strapM.color = caseM.color; strapM.metal = 1; strapM.rough = .3; } else { steel = false; var c2 = straps_[v]; strapM.color = hex(c2[0]); strapM.metal = c2[1]; strapM.rough = c2[2]; } } } };
};

/* ===== 6. Futuristic technology ===== */
S.tech = function (sc, h) {
  sc.env.top = hex('#3d5aa8'); sc.env.hor = hex('#1a2a58'); sc.env.bot = hex('#020409'); sc.env.soft = 1.4; sc.env.amb = .5; sc.env.sunCol = [.6, .8, 1.4];
  Object.assign(sc.cam, { theta: 0, phi: 1.5, r: 9, ty: 0, fov: 40 }); sc.auto = 0; sc.parallax = .3;
  var N = h && h.small ? 5000 : 12000, i;
  function fib(n, r) { return blobs(n, function (k) { var y = 1 - (k + .5) / n * 2, rr = Math.sqrt(1 - y * y), a = k * 2.399963; return [Math.cos(a) * rr * r, y * r, Math.sin(a) * rr * r]; }); }
  var T = [fib(N, 2.5),
    blobs(N, function (k) { var a = Math.random() * P * 2, b = Math.random() * P * 2; return [(2.6 + .8 * Math.cos(b)) * Math.cos(a), .8 * Math.sin(b), (2.6 + .8 * Math.cos(b)) * Math.sin(a)]; }),
    blobs(N, function () { var f = Math.floor(Math.random() * 6), u = (Math.random() - .5) * 4.2, v = (Math.random() - .5) * 4.2, s = f % 2 ? 2.1 : -2.1; return f < 2 ? [s, u, v] : f < 4 ? [u, s, v] : [u, v, s]; }),
    blobs(N, function (k) { var t = k / N * 12 * P, rr = 1.6; return [Math.cos(t) * rr * (k % 2 ? 1 : -1), (k / N - .5) * 6, Math.sin(t) * rr * (k % 2 ? 1 : -1)]; }),
    blobs(N, function () { var x = (Math.random() - .5) * 9, z = (Math.random() - .5) * 9; return [x, Math.sin(x * .9) * Math.cos(z * .9) * .9 - 1, z]; })];
  var ps = sc.particles({ count: N, a: T[0], b: T[1], size: 2.0, c1: hex('#3fa9ff'), c2: hex('#c26bff'), alpha: .9, rep: 1.1 });
  var core = sc.add(sc.node(g.ico(), mat('#7aa7ff', 1, .12), [0, 0, 0])); core.s = [.9, .9, .9];
  var rings = [0, 1, 2].map(function (k) { var r = sc.add(sc.node(g.torus(1.5 + k * .45, .012, 90, 6), mat('#fff', 0, .5, { emis: k === 1 ? [1.2, .3, 1.5] : [.2, .8, 1.6], mode: 0 }))); r.r = [k * 1.0, 0, k * .6]; return r; });
  var shards = ring(7, function (k) { var s = sc.add(sc.node(g.ico(), mat('#a9c3ff', 1, .2), [0, 0, 0])); s.s = [.16, .16, .16]; return s; });
  var sp = 0, spS = 0, stage = 0, lastK = 0;
  var kf = [{ p: 0, r: 9, phi: 1.5, tx: 0, ty: 0, tz: 0 }, { p: .5, r: 5.8, phi: 1.3, tx: 0, ty: .2, tz: 0 }, { p: 1, r: 10.5, phi: 1.7, tx: 0, ty: -.3, tz: 0 }];
  sc.onFrame = function (t, dt) { spS += (sp - spS) * Math.min(1, dt * 4); var f = spS * 4, k = Math.min(3, Math.floor(f)), fr = f - k;
    if (k !== lastK) { var gl = sc.gl; gl.bindBuffer(gl.ARRAY_BUFFER, ps.ba); gl.bufferData(gl.ARRAY_BUFFER, T[k], gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, ps.bb); gl.bufferData(gl.ARRAY_BUFFER, T[k + 1], gl.STATIC_DRAW); lastK = k; }
    if (spS >= 1) { k = 3; fr = 1; }
    ps.mix = M.smooth(fr); ps.spin = t * .12 + spS * 3;
    core.r[1] += dt * .5; core.r[0] += dt * .3; core.s = [.9 + .35 * Math.sin(spS * P), .9 + .35 * Math.sin(spS * P), .9 + .35 * Math.sin(spS * P)];
    rings.forEach(function (r, k2) { r.r[1] += dt * (.3 + k2 * .15); r.r[0] += dt * .1; });
    shards.forEach(function (s, k2) { var a = t * (.4 + k2 * .05) + k2 * 2, R = 2.2 + k2 % 3 * .5; s.p = [Math.cos(a) * R, Math.sin(a * 1.3 + k2) * 1.2, Math.sin(a) * R]; s.r[1] += dt; s.r[0] += dt * .7; });
    sc.cam.theta += (spS * 3.0 - sc.cam.theta) * .04; follow(sc, kf, spS); };
  return { scroll: function (p) { sp = p; } };
};

/* ===== Service page hero ===== */
S.hero = function (sc, h) {
  sc.env.top = hex('#24386e'); sc.env.hor = hex('#101a3a'); sc.env.bot = hex('#03050c'); sc.env.soft = 1.5; sc.env.amb = .55;
  Object.assign(sc.cam, { theta: 0, phi: 1.45, r: 10, ty: 0, tx: (h && h.small) ? 0 : -2.6, fov: 38 }); sc.auto = 0; sc.parallax = .45;
  var tor = sc.add(sc.node(g.torus(2.1, .6, 70, 20), mat('#d7dde8', 1, .12))), orb = sc.add(sc.node(g.sphere(1.15, 1, 1, 1, 28), mat('#2f6bff', .15, .08, { emis: [.02, .06, .2] })));
  var sh = ring(6, function (k) { var s = sc.add(sc.node(g.ico(), mat(k % 2 ? '#c26bff' : '#44c3ff', .9, .15))); s.s = [.3, .3, .3]; return s; });
  var N = h && h.small ? 1800 : 4000, ps = sc.particles({ count: N, a: blobs(N, function (k) { var y = 1 - (k + .5) / N * 2, rr = Math.sqrt(1 - y * y), a = k * 2.4, R = 4 + Math.random() * 3; return [Math.cos(a) * rr * R, y * R * .6, Math.sin(a) * rr * R - 1]; }), size: 1.8, c1: hex('#44c3ff'), c2: hex('#c26bff'), alpha: .8, rep: .9 });
  sc.onFrame = function (t, dt) { tor.r = [t * .3, t * .4, .4]; orb.p[1] = Math.sin(t) * .1; sh.forEach(function (s, k) { var a = t * .5 + k * 1.05, R = 3.4 + (k % 2) * .5; s.p = [Math.cos(a) * R, Math.sin(a * 1.6) * 1.3, Math.sin(a) * R * .6]; s.r[0] += dt; s.r[1] += dt * .8; }); ps.spin = t * .05; };
  return { scroll: function () {}, set: function () {} };
};
})();
