/* NX3D: small original WebGL engine for NEXVORA AI Studio demos. No third-party code, no external assets.
   Features: orbit camera, procedural meshes, PBR-like shading with studio environment, glass, particles, tweens, adaptive quality, fallback detection. */
(function () {
'use strict';
var NX = window.NX3D = { scenes: {} };
var P = Math.PI;

/* ---------- math ---------- */
function ident() { return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]); }
function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k*4+j] * b[i*4+k]; o[i*4+j] = s; } return o; }
function persp(f, a, n, fa) { var t = 1 / Math.tan(f / 2), nf = 1 / (n - fa); return new Float32Array([t/a,0,0,0, 0,t,0,0, 0,0,(fa+n)*nf,-1, 0,0,2*fa*n*nf,0]); }
function sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function dot(a, b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0]/l, a[1]/l, a[2]/l]; }
function lookAt(e, c, u) { var z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x); return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -dot(x,e),-dot(y,e),-dot(z,e),1]); }
function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); }
function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); }
function rotZ(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]); }
function trs(p, r, s) { var m = r[2] ? mul(rotZ(r[2]), ident()) : ident(); if (r[1]) m = mul(m, rotY(r[1])); if (r[0]) m = mul(m, rotX(r[0]));
  m[0]*=s[0]; m[1]*=s[0]; m[2]*=s[0]; m[4]*=s[1]; m[5]*=s[1]; m[6]*=s[1]; m[8]*=s[2]; m[9]*=s[2]; m[10]*=s[2]; m[12]=p[0]; m[13]=p[1]; m[14]=p[2]; return m; }
function nmat(m) { var a = [m[0],m[1],m[2]], b = [m[4],m[5],m[6]], c = [m[8],m[9],m[10]], x = cross(b, c), y = cross(c, a), z = cross(a, b); return new Float32Array([x[0],x[1],x[2], y[0],y[1],y[2], z[0],z[1],z[2]]); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function hex(h) { var n = parseInt(h.replace('#', ''), 16); return [Math.pow((n >> 16 & 255) / 255, 2.2), Math.pow((n >> 8 & 255) / 255, 2.2), Math.pow((n & 255) / 255, 2.2)]; }
var ease = { out: function (t) { return 1 - Math.pow(1 - t, 3); }, io: function (t) { return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; }, lin: function (t) { return t; } };
NX.math = { clamp: clamp, lerp: lerp, smooth: smooth, hex: hex, ease: ease };

/* ---------- geometry (plain arrays, uploaded per scene) ---------- */
function G() { return { v: [], i: [] }; }
function pushV(g, p, n) { g.v.push(p[0], p[1], p[2], n[0], n[1], n[2]); return g.v.length / 6 - 1; }
function param(fn, nu, nv, flip) {
  var g = G(), e = 1e-3, x, y;
  for (y = 0; y <= nv; y++) for (x = 0; x <= nu; x++) {
    var u = x / nu, v = y / nv, uc = clamp(u, 2*e, 1-2*e), vc = clamp(v, 2*e, 1-2*e);
    var p = fn(u, v), du = sub(fn(uc+e, vc), fn(uc-e, vc)), dv = sub(fn(uc, vc+e), fn(uc, vc-e)), n = norm(cross(du, dv));
    if (flip) n = [-n[0], -n[1], -n[2]]; pushV(g, p, n);
  }
  for (y = 0; y < nv; y++) for (x = 0; x < nu; x++) { var a = y*(nu+1)+x, b = a+1, c = a+nu+1, d = c+1; g.i.push(a, b, c, b, d, c); }
  return g;
}
function lathe(profile, seg, hard) {
  var g = G(), i, j, n = profile.length;
  function nrm(i0, i1) { var t = [profile[i1][0]-profile[i0][0], profile[i1][1]-profile[i0][1]], l = Math.sqrt(t[0]*t[0]+t[1]*t[1]) || 1; return [t[1]/l, -t[0]/l]; }
  if (hard) {
    for (i = 0; i < n-1; i++) { var s = nrm(i, i+1), base = g.v.length / 6;
      for (j = 0; j <= seg; j++) { var a = j / seg * P * 2, ca = Math.cos(a), sa = Math.sin(a);
        pushV(g, [profile[i][0]*ca, profile[i][1], profile[i][0]*sa], [s[0]*ca, s[1], s[0]*sa]);
        pushV(g, [profile[i+1][0]*ca, profile[i+1][1], profile[i+1][0]*sa], [s[0]*ca, s[1], s[0]*sa]); }
      for (j = 0; j < seg; j++) { var k = base + j*2; g.i.push(k, k+1, k+2, k+1, k+3, k+2); } }
    return g;
  }
  for (j = 0; j <= seg; j++) { var a2 = j / seg * P * 2, c2 = Math.cos(a2), s2 = Math.sin(a2);
    for (i = 0; i < n; i++) { var nn = nrm(Math.max(i-1, 0), Math.min(i+1, n-1));
      pushV(g, [profile[i][0]*c2, profile[i][1], profile[i][0]*s2], [nn[0]*c2, nn[1], nn[0]*s2]); } }
  for (j = 0; j < seg; j++) for (i = 0; i < n-1; i++) { var A = j*n+i, B = A+1, C = A+n, D = C+1; g.i.push(A, B, C, B, D, C); }
  return g;
}
function box(w, h, d) {
  var g = G(), hw = w/2, hh = h/2, hd = d/2;
  var f = [[[1,0,0],[hw,-hh,-hd],[hw,hh,-hd],[hw,hh,hd],[hw,-hh,hd]], [[-1,0,0],[-hw,-hh,hd],[-hw,hh,hd],[-hw,hh,-hd],[-hw,-hh,-hd]],
    [[0,1,0],[-hw,hh,-hd],[-hw,hh,hd],[hw,hh,hd],[hw,hh,-hd]], [[0,-1,0],[-hw,-hh,hd],[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd]],
    [[0,0,1],[hw,-hh,hd],[hw,hh,hd],[-hw,hh,hd],[-hw,-hh,hd]], [[0,0,-1],[-hw,-hh,-hd],[-hw,hh,-hd],[hw,hh,-hd],[hw,-hh,-hd]]];
  f.forEach(function (q) { var b = g.v.length / 6; for (var k = 1; k <= 4; k++) pushV(g, q[k], q[0]); g.i.push(b, b+1, b+2, b, b+2, b+3); });
  return g;
}
function sphere(r, sx, sy, sz, seg) {
  seg = seg || 20;
  return param(function (u, v) { var a = u * P * 2, b = v * P; return [Math.cos(a)*Math.sin(b)*r*(sx||1), Math.cos(b)*r*(sy||1), Math.sin(a)*Math.sin(b)*r*(sz||1)]; }, seg, Math.round(seg * .75));
}
function torus(R, r, sr, sc) {
  return param(function (u, v) { var a = u * P * 2, b = v * P * 2; return [(R + r*Math.cos(b))*Math.cos(a), r*Math.sin(b), (R + r*Math.cos(b))*Math.sin(a)]; }, sr || 40, sc || 14, true);
}
function spow(x, e) { return (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), e); }
function superE(a, b, c, e1, e2, seg, deform) {
  return param(function (u, v) { var th = u * P * 2 - P, ph = v * P - P / 2;
    var p = [a * spow(Math.cos(ph), e1) * spow(Math.cos(th), e2), b * spow(Math.sin(ph), e1), c * spow(Math.cos(ph), e1) * spow(Math.sin(th), e2)];
    return deform ? deform(p) : p; }, seg || 36, Math.round((seg || 36) / 2));
}
function ico() {
  var t = (1 + Math.sqrt(5)) / 2, v = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm);
  var f = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]], g = G();
  f.forEach(function (q) { var a = v[q[0]], b = v[q[1]], c = v[q[2]], n = norm(cross(sub(b, a), sub(c, a))), k = g.v.length / 6;
    if (dot(n, a) < 0) n = [-n[0], -n[1], -n[2]]; pushV(g, a, n); pushV(g, b, n); pushV(g, c, n); g.i.push(k, k+1, k+2); });
  return g;
}
function merge(list) { // [{g, m}] -> one geometry, vertices transformed by matrix m (positions and normals)
  var out = G();
  list.forEach(function (it) { var m = it.m, N = nmat(m), b = out.v.length / 6, g = it.g;
    for (var i = 0; i < g.v.length; i += 6) { var x = g.v[i], y = g.v[i+1], z = g.v[i+2], nx = g.v[i+3], ny = g.v[i+4], nz = g.v[i+5];
      var n = norm([N[0]*nx+N[3]*ny+N[6]*nz, N[1]*nx+N[4]*ny+N[7]*nz, N[2]*nx+N[5]*ny+N[8]*nz]);
      pushV(out, [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]], n); }
    g.i.forEach(function (k) { out.i.push(k + b); }); });
  return out;
}
NX.geo = { param: param, lathe: lathe, box: box, sphere: sphere, torus: torus, superE: superE, ico: ico, merge: merge, trs: trs, ident: ident, mul: mul, rotX: rotX, rotY: rotY, rotZ: rotZ };

/* ---------- shaders ---------- */
var VS = 'attribute vec3 aPos;attribute vec3 aNrm;uniform mat4 uM;uniform mat4 uVP;uniform mat3 uN;varying vec3 vN;varying vec3 vW;varying vec3 vP;' +
  'void main(){vec4 w=uM*vec4(aPos,1.0);vW=w.xyz;vN=uN*aNrm;vP=aPos;gl_Position=uVP*w;}';
var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
  'varying vec3 vN;varying vec3 vW;varying vec3 vP;uniform vec3 uColor;uniform vec3 uEmis;uniform float uMetal;uniform float uRough;uniform float uAlpha;uniform float uMode;' +
  'uniform vec3 uCam;uniform vec3 uSun;uniform vec3 uSunCol;uniform vec3 uTop;uniform vec3 uHor;uniform vec3 uBot;uniform float uSoft;uniform float uAmb;' +
  'vec3 env(vec3 d){float y=d.y;vec3 c=y>0.0?mix(uHor,uTop,pow(y,0.5)):mix(uHor,uBot,pow(-y,0.4));' +
  'float s1=smoothstep(0.86,0.94,dot(d,normalize(vec3(0.6,0.55,0.55))));float s2=smoothstep(0.9,0.96,dot(d,normalize(vec3(-0.7,0.35,0.3))));' +
  'float st=smoothstep(0.0,0.04,0.1-abs(d.y-0.3))*smoothstep(0.1,0.7,0.5-d.x*0.5);return c+uSoft*(s1+0.6*s2+0.45*st);}' +
  'void main(){' +
  'if(uMode>1.5){gl_FragColor=vec4(pow(uEmis,vec3(0.4545)),uAlpha);return;}' +
  'if(uMode>0.5){float d=length(vP.xz);float a=(1.0-smoothstep(0.0,1.0,d));gl_FragColor=vec4(0.0,0.0,0.0,a*a*uAlpha);return;}' +
  'vec3 N=normalize(vN);vec3 V=normalize(uCam-vW);if(dot(N,V)<0.0)N=-N;vec3 L=normalize(uSun);vec3 R=reflect(-V,N);' +
  'float nv=max(dot(N,V),0.0);float F=pow(1.0-nv,5.0);float gl=mix(220.0,6.0,uRough);' +
  'vec3 H=normalize(L+V);float sp=pow(max(dot(N,H),0.0),gl)*(1.0-uRough*0.7);' +
  'vec3 rf=mix(env(R),env(N),uRough*0.85);float dif=max(dot(N,L),0.0);' +
  'vec3 dc=uColor*(uSunCol*dif+env(N)*uAmb);' +
  'vec3 dielec=dc+rf*(0.04+F*0.9)*(1.0-uRough*0.6)+uSunCol*sp*0.5;' +
  'vec3 metal=uColor*rf*1.15+uSunCol*sp*uColor*0.8+uColor*env(N)*0.05;' +
  'vec3 c=mix(dielec,metal,uMetal)+uEmis;' +
  'float a=uAlpha;if(a<0.999)a=clamp(a+F*(1.0-a)*1.2+sp*0.5,0.0,1.0);' +
  'c=c*(1.0+c*0.12)/(1.0+c);c=pow(c,vec3(0.4545));gl_FragColor=vec4(c,a);}';
var PVS = 'attribute vec3 aA;attribute vec3 aB;attribute float aR;uniform mat4 uVP;uniform float uMix;uniform float uTime;uniform vec3 uMouse;uniform float uSize;uniform float uPx;uniform float uRep;uniform float uSpin;varying float vR;varying float vD;' +
  'void main(){vec3 p=mix(aA,aB,uMix);float t=uTime*0.3+aR*6.2831;p+=vec3(sin(t*1.3),cos(t*1.1),sin(t*0.9))*0.04;' +
  'float c=cos(uSpin),s=sin(uSpin);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);' +
  'vec3 d=p-uMouse;float l=length(d);p+=normalize(d+vec3(0.0001))*max(0.0,uRep-l)*0.7;' +
  'gl_Position=uVP*vec4(p,1.0);vR=aR;vD=gl_Position.w;gl_PointSize=max(1.0,uSize*uPx*(0.5+aR*0.9)/max(gl_Position.w,0.1)*14.0);}';
var PFS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
  'varying float vR;varying float vD;uniform vec3 uC1;uniform vec3 uC2;uniform float uAlpha;void main(){vec2 q=gl_PointCoord-0.5;float d=length(q);if(d>0.5)discard;' +
  'float a=smoothstep(0.5,0.0,d);gl_FragColor=vec4(mix(uC1,uC2,vR),a*a*uAlpha);}';

function compile(gl, type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function program(gl, vs, fs) { var p = gl.createProgram(); gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
function uni(gl, p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }

/* ---------- capability / fallback decision ---------- */
NX.support = function () {
  var q = location.search, r = { ok: false, why: '' };
  if (/[?&]fallback=1/.test(q)) { r.why = 'forced'; return r; }
  var c = document.createElement('canvas'), gl;
  try { gl = c.getContext('webgl') || c.getContext('experimental-webgl'); } catch (e) {}
  if (!gl) { r.why = 'no-webgl'; return r; }
  if (/[?&]force3d=1/.test(q)) { r.ok = true; return r; }
  try { if (sessionStorage.getItem('nx3d-lite') === '1') { r.why = 'slow-before'; return r; } } catch (e) {}
  var ext = gl.getExtension('WEBGL_debug_renderer_info'), rn = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|software/i.test(rn)) { r.why = 'software'; return r; }
  if (navigator.deviceMemory && navigator.deviceMemory <= 1) { r.why = 'low-memory'; return r; }
  if (navigator.connection && navigator.connection.saveData) { r.why = 'save-data'; return r; }
  r.ok = true; return r;
};

/* ---------- scene ---------- */
NX.create = function (canvas, o) {
  o = o || {};
  var gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl');
  if (!gl) return null;
  var prog = program(gl, VS, FS), U = uni(gl, prog, ['uM', 'uVP', 'uN', 'uColor', 'uEmis', 'uMetal', 'uRough', 'uAlpha', 'uMode', 'uCam', 'uSun', 'uSunCol', 'uTop', 'uHor', 'uBot', 'uSoft', 'uAmb']);
  var aPos = gl.getAttribLocation(prog, 'aPos'), aNrm = gl.getAttribLocation(prog, 'aNrm');
  var pprog = program(gl, PVS, PFS), PU = uni(gl, pprog, ['uVP', 'uMix', 'uTime', 'uMouse', 'uSize', 'uPx', 'uRep', 'uSpin', 'uC1', 'uC2', 'uAlpha']);
  var pA = gl.getAttribLocation(pprog, 'aA'), pB = gl.getAttribLocation(pprog, 'aB'), pR = gl.getAttribLocation(pprog, 'aR');
  var maxDpr = o.maxDpr || (window.innerWidth < 700 ? 1.5 : 2), dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  var sc = { gl: gl, canvas: canvas, nodes: [], parts: [], tweens: [], time: 0, running: false, visible: true, fps: 60, frames: 0, acc: 0, slow: 0,
    env: Object.assign({ top: hex('#3a4660'), hor: hex('#1a2030'), bot: hex('#05070c'), sun: [0.5, 0.8, 0.6], sunCol: [1.1, 1.05, 1], soft: 0.9, amb: 0.5 }, o.env || {}),
    cam: Object.assign({ theta: 0.6, phi: 1.25, r: 8, tx: 0, ty: 0, tz: 0, fov: 38 }, o.cam || {}),
    auto: o.auto === undefined ? 0.15 : o.auto, drag: o.drag !== false, ptr: { x: 0, y: 0, nx: 0, ny: 0, down: false }, vel: 0, onFrame: null, onSlow: null, spin: 0,
    clear: o.clear || [0, 0, 0, 0], parallax: o.parallax || 0 };

  sc.mesh = function (g) { var b = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i), gl.STATIC_DRAW); return { b: b, ib: ib, n: g.i.length }; };
  sc.node = function (g, mat, p) { var n = { mesh: g ? (g.b ? g : sc.mesh(g)) : null, mat: (function (m) { var d = { color: [1, 1, 1], metal: 0, rough: .5, alpha: 1, emis: [0, 0, 0], mode: 0 }; for (var k in d) if (m[k] === undefined) m[k] = d[k]; return m; })(mat || {}),
    p: p || [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1], kids: [], visible: true, world: null }; n.add = function (k) { n.kids.push(k); return k; }; return n; };
  sc.add = function (n) { sc.nodes.push(n); return n; };
  sc.shadow = function (x, y, z, rad, a) { var n = sc.node(sc.discG || (sc.discG = sc.mesh(lathe([[0, 0], [1, 0]], 32, true))), { mode: 1, alpha: a === undefined ? .6 : a }, [x, y, z]); n.s = [rad, 1, rad]; return n; };
  sc.particles = function (po) { // po: {a:Float32Array xyz, b:Float32Array xyz, count, size, c1, c2, alpha, rep}
    var n = po.count, ar = new Float32Array(n), i; for (i = 0; i < n; i++) ar[i] = Math.random();
    var mk = function (d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    var ps = { n: n, ba: mk(po.a), bb: mk(po.b || po.a), br: mk(ar), mix: 0, size: po.size || 2, c1: po.c1 || [1, 1, 1], c2: po.c2 || [1, 1, 1], alpha: po.alpha === undefined ? 1 : po.alpha, rep: po.rep === undefined ? .6 : po.rep, spin: 0, mouse: [99, 99, 99], visible: true };
    sc.parts.push(ps); return ps; };
  sc.tween = function (obj, to, ms, e, done) { var from = {}, k; for (k in to) from[k] = obj[k]; sc.tweens.push({ o: obj, f: from, t: to, ms: ms, e: e || ease.io, s: sc.time, done: done }); };
  sc.fly = function (to, ms) { sc.auto0 = sc.auto; sc.tween(sc.cam, to, ms || 1400, ease.io); };

  function resize() { var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; var W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } }
  sc.resize = resize;
  sc.setDpr = function (d) { dpr = d; resize(); };

  var vp = ident(), eye = [0, 0, 8];
  function world(n, parent) { var l = trs(n.p, n.r, n.s); n.world = parent ? mul(parent, l) : l; for (var i = 0; i < n.kids.length; i++) world(n.kids[i], n.world); }
  function collect(n, a) { if (!n.visible) return; if (n.mesh) a.push(n); for (var i = 0; i < n.kids.length; i++) collect(n.kids[i], a); }
  function draw(n) { var m = n.mat, e = sc.env; gl.uniformMatrix4fv(U.uM, false, n.world); gl.uniformMatrix3fv(U.uN, false, nmat(n.world));
    gl.uniform3fv(U.uColor, m.color); gl.uniform3fv(U.uEmis, m.emis); gl.uniform1f(U.uMetal, m.metal); gl.uniform1f(U.uRough, m.rough); gl.uniform1f(U.uAlpha, m.alpha); gl.uniform1f(U.uMode, m.mode);
    gl.bindBuffer(gl.ARRAY_BUFFER, n.mesh.b); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, n.mesh.ib); gl.drawElements(gl.TRIANGLES, n.mesh.n, gl.UNSIGNED_SHORT, 0); }

  function frame(now) {
    if (!sc.running) return; requestAnimationFrame(frame);
    if (!sc.visible || document.hidden) { sc.last = now; return; }
    var dt = Math.min((now - (sc.last || now)) / 1000, .1); sc.last = now; sc.time += dt;
    // adaptive quality
    sc.acc += dt; sc.frames++;
    if (sc.frames === 90) { var fps = 90 / sc.acc; sc.fps = fps; sc.acc = 0; sc.frames = 0;
      if (!/[?&]nolimit=1/.test(location.search) && fps < 24) { sc.slow++; if (dpr > 1) { dpr = 1; resize(); } else if (sc.slow >= 2 && sc.onSlow) { sc.onSlow(); return; } } }
    // tweens
    for (var i = sc.tweens.length - 1; i >= 0; i--) { var tw = sc.tweens[i], t = clamp((sc.time - tw.s) * 1000 / tw.ms, 0, 1), k = tw.e(t); for (var key in tw.t) tw.o[key] = lerp(tw.f[key], tw.t[key], k); if (t >= 1) { sc.tweens.splice(i, 1); if (tw.done) tw.done(); } }
    // camera
    var c = sc.cam; if (!sc.ptr.down) { c.theta += (sc.auto + sc.vel) * dt; sc.vel *= Math.pow(.02, dt); }
    var par = sc.parallax, th = c.theta + sc.ptr.nx * par, ph = clamp(c.phi - sc.ptr.ny * par * .5, .2, 2.9);
    var asp = canvas.clientWidth / Math.max(1, canvas.clientHeight), rr = c.r * (asp < 1 ? Math.min(2.2, .95 / Math.pow(asp, .9)) : 1);
    eye = [c.tx + rr * Math.sin(ph) * Math.sin(th), c.ty + rr * Math.cos(ph), c.tz + rr * Math.sin(ph) * Math.cos(th)];
    resize(); var w = canvas.width, h = canvas.height; if (!w || !h) return; gl.viewport(0, 0, w, h);
    var view = lookAt(eye, [c.tx, c.ty, c.tz], [0, 1, 0]), pr = persp(c.fov * P / 180, w / h, .1, 200); if (sc.lift) pr[9] = -sc.lift; vp = mul(pr, view);
    if (sc.onFrame) sc.onFrame(sc.time, dt);
    // mouse ray -> plane through target facing camera, for particles
    var fwd = norm(sub([c.tx, c.ty, c.tz], eye)), rgt = norm(cross(fwd, [0, 1, 0])), up = cross(rgt, fwd), tf = Math.tan(c.fov * P / 360), ar = w / h;
    var rd = norm([fwd[0] + rgt[0] * sc.ptr.x * tf * ar + up[0] * sc.ptr.y * tf, fwd[1] + rgt[1] * sc.ptr.x * tf * ar + up[1] * sc.ptr.y * tf, fwd[2] + rgt[2] * sc.ptr.x * tf * ar + up[2] * sc.ptr.y * tf]);
    var den = dot(rd, fwd), tt = den > 1e-4 ? dot(sub([c.tx, c.ty, c.tz], eye), fwd) / den : 0, mw = [eye[0] + rd[0] * tt, eye[1] + rd[1] * tt, eye[2] + rd[2] * tt];
    gl.clearColor(sc.clear[0], sc.clear[1], sc.clear[2], sc.clear[3]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(prog); gl.enableVertexAttribArray(aPos); gl.enableVertexAttribArray(aNrm);
    var e = sc.env; gl.uniformMatrix4fv(U.uVP, false, vp); gl.uniform3fv(U.uCam, eye); gl.uniform3fv(U.uSun, e.sun); gl.uniform3fv(U.uSunCol, e.sunCol); gl.uniform3fv(U.uTop, e.top); gl.uniform3fv(U.uHor, e.hor); gl.uniform3fv(U.uBot, e.bot); gl.uniform1f(U.uSoft, e.soft); gl.uniform1f(U.uAmb, e.amb);
    var all = [], op = [], tr = [], sh = []; sc.nodes.forEach(function (n) { world(n, null); collect(n, all); });
    all.forEach(function (n) { if (n.mat.mode === 1) sh.push(n); else if (n.mat.alpha < .999 || n.mat.mode === 2) tr.push(n); else op.push(n); });
    gl.depthMask(true); op.forEach(draw);
    gl.depthMask(false); sh.forEach(draw);
    tr.sort(function (a, b) { var da = Math.pow(a.world[12] - eye[0], 2) + Math.pow(a.world[13] - eye[1], 2) + Math.pow(a.world[14] - eye[2], 2), db = Math.pow(b.world[12] - eye[0], 2) + Math.pow(b.world[13] - eye[1], 2) + Math.pow(b.world[14] - eye[2], 2); return db - da; });
    tr.forEach(draw); gl.depthMask(true);
    // particles (additive)
    if (sc.parts.length) { gl.useProgram(pprog); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.disableVertexAttribArray(aPos); gl.disableVertexAttribArray(aNrm);
      gl.enableVertexAttribArray(pA); gl.enableVertexAttribArray(pB); gl.enableVertexAttribArray(pR);
      sc.parts.forEach(function (ps) { if (!ps.visible) return; gl.uniformMatrix4fv(PU.uVP, false, vp); gl.uniform1f(PU.uMix, ps.mix); gl.uniform1f(PU.uTime, sc.time); gl.uniform3fv(PU.uMouse, ps.mouse[0] === 99 ? mw : ps.mouse);
        gl.uniform1f(PU.uSize, ps.size); gl.uniform1f(PU.uPx, dpr); gl.uniform1f(PU.uRep, ps.rep); gl.uniform1f(PU.uSpin, ps.spin); gl.uniform3fv(PU.uC1, ps.c1); gl.uniform3fv(PU.uC2, ps.c2); gl.uniform1f(PU.uAlpha, ps.alpha);
        gl.bindBuffer(gl.ARRAY_BUFFER, ps.ba); gl.vertexAttribPointer(pA, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, ps.bb); gl.vertexAttribPointer(pB, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, ps.br); gl.vertexAttribPointer(pR, 1, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, ps.n); });
      gl.disableVertexAttribArray(pA); gl.disableVertexAttribArray(pB); gl.disableVertexAttribArray(pR); gl.depthMask(true); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    sc.drawn = (sc.drawn || 0) + 1;
  }

  // input
  var lx = 0;
  canvas.style.touchAction = 'pan-y';
  function setPtr(ev) { var r = canvas.getBoundingClientRect(); sc.ptr.nx = ((ev.clientX - r.left) / r.width) * 2 - 1; sc.ptr.ny = ((ev.clientY - r.top) / r.height) * 2 - 1; sc.ptr.x = sc.ptr.nx; sc.ptr.y = -sc.ptr.ny; }
  canvas.addEventListener('pointerdown', function (ev) { if (!sc.drag) return; sc.ptr.down = true; lx = ev.clientX; sc.vel = 0; try { canvas.setPointerCapture(ev.pointerId); } catch (e) {} setPtr(ev); });
  canvas.addEventListener('pointermove', function (ev) { setPtr(ev); if (sc.ptr.down) { var dx = ev.clientX - lx; lx = ev.clientX; sc.cam.theta -= dx * .008; sc.vel = -dx * .008 * 8; sc.dragged = true; } });
  function up() { sc.ptr.down = false; } canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', function () { if (!sc.ptr.down) { sc.ptr.nx = 0; sc.ptr.ny = 0; } });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); sc.running = false; if (sc.onLost) sc.onLost(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { sc.visible = en[0].isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
  window.addEventListener('resize', resize);
  sc.start = function () { if (sc.running) return; sc.running = true; sc.last = 0; resize(); requestAnimationFrame(frame); };
  sc.stop = function () { sc.running = false; };
  return sc;
};

/* smoothed scroll progress for an element (0..1 across its scroll range) */
NX.scrollTrack = function (el, k) { var o = { raw: 0, p: 0 }; function upd() { var r = el.getBoundingClientRect(), tot = r.height - window.innerHeight; o.raw = tot > 0 ? clamp(-r.top / tot, 0, 1) : 0; }
  window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd(); o.step = function (dt) { o.p += (o.raw - o.p) * Math.min(1, dt * (k || 5)); }; return o; };
})();
