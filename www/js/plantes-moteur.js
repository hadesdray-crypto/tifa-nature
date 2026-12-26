/* Tifa Nature - moteur de calcul de la reconnaissance des plantes (MobileNetV3, data/modele-plantes.js) en JavaScript pur :
   aucun réseau. Tourne dans un fil à part (worker) ou, à défaut, dans la page. Images : hauteur x largeur x canaux. */
(function (G) {
  'use strict';
  var prep = null;
  function preparer() {
    if (prep) return prep;
    var M = G.TIFA_PLANTES, bin = atob(M.data), u = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    /* poids sur 12 bits : deux nombres dans trois octets */
    function lire(d, n) { var o = d + (n >> 1) * 3; return (n & 1 ? (u[o + 1] >> 4) | (u[o + 2] << 4) : u[o] | ((u[o + 1] & 15) << 8)) - 2048; }
    prep = M.couches.map(function (c) {
      if (c.w === undefined && c.f === undefined) return c;
      var par = c.t === 'd' ? c.k * c.k : c.k * c.k * c.ci, e = c.f === undefined ? new Float32Array(u.buffer, c.e, c.co) : null, plein = e ? null : new Float32Array(u.buffer, c.f, par * c.co), w = new Float32Array(par * c.co), o, p;
      /* convolution par canal : poids rangés point par point (plus rapide à lire) */
      for (o = 0; o < c.co; o++) for (p = 0; p < par; p++) w[c.t === 'd' ? p * c.co + o : o * par + p] = plein ? plein[o * par + p] : lire(c.w, o * par + p) * e[o];
      var r = Object.assign({}, c); r.w = w; r.b = new Float32Array(u.buffer, c.b, c.co); return r;
    });
    /* dernière utilisation de chaque image intermédiaire : la mémoire est rendue au fur et à mesure */
    var der = {}; prep.forEach(function (c, n) { der[c.x] = n; if (c.z !== undefined) der[c.z] = n; });
    prep.der = der; M.data = '';
    return prep;
  }
  function marge(n, k, s) { var o = Math.ceil(n / s), t = Math.max((o - 1) * s + k - n, 0); return { o: o, av: t >> 1 }; }
  function point(T, c) {
    var x = T.v, n = T.h * T.l, ci = c.ci, co = c.co, w = c.w, b = c.b, y = new Float32Array(n * co), p, o, i;
    for (p = 0; p < n; p++) {
      var xi = p * ci, yi = p * co;
      for (o = 0; o + 3 < co; o += 4) {
        var a0 = b[o], a1 = b[o + 1], a2 = b[o + 2], a3 = b[o + 3], w0 = o * ci, w1 = w0 + ci, w2 = w1 + ci, w3 = w2 + ci;
        for (i = 0; i < ci; i++) { var v = x[xi + i]; if (v !== 0) { a0 += v * w[w0 + i]; a1 += v * w[w1 + i]; a2 += v * w[w2 + i]; a3 += v * w[w3 + i]; } }
        y[yi + o] = a0; y[yi + o + 1] = a1; y[yi + o + 2] = a2; y[yi + o + 3] = a3;
      }
      for (; o < co; o++) { var s = b[o], z = o * ci; for (i = 0; i < ci; i++) s += x[xi + i] * w[z + i]; y[yi + o] = s; }
    }
    return { v: y, h: T.h, l: T.l };
  }
  function profonde(T, c) {
    var x = T.v, h = T.h, l = T.l, C = c.ci, k = c.k, s = c.s, mh = marge(h, k, s), ml = marge(l, k, s), H = mh.o, L = ml.o, y = new Float32Array(H * L * C), w = c.w, b = c.b, Y, X, j, i, q;
    for (Y = 0; Y < H; Y++) for (X = 0; X < L; X++) {
      var d = (Y * L + X) * C;
      for (q = 0; q < C; q++) y[d + q] = b[q];
      for (j = 0; j < k; j++) {
        var yy = Y * s - mh.av + j; if (yy < 0 || yy >= h) continue;
        for (i = 0; i < k; i++) {
          var xx = X * s - ml.av + i; if (xx < 0 || xx >= l) continue;
          var src = (yy * l + xx) * C, t = (j * k + i) * C;
          for (q = 0; q < C; q++) y[d + q] += x[src + q] * w[t + q];
        }
      }
    }
    return { v: y, h: H, l: L };
  }
  function entree(T, c) {
    var x = T.v, h = T.h, l = T.l, k = c.k, s = c.s, ci = c.ci, co = c.co, mh = marge(h, k, s), ml = marge(l, k, s), H = mh.o, L = ml.o, y = new Float32Array(H * L * co), Y, X, j, i, o, q;
    for (Y = 0; Y < H; Y++) for (X = 0; X < L; X++) for (o = 0; o < co; o++) {
      var a = c.b[o];
      for (j = 0; j < k; j++) { var yy = Y * s - mh.av + j; if (yy < 0 || yy >= h) continue; for (i = 0; i < k; i++) { var xx = X * s - ml.av + i; if (xx < 0 || xx >= l) continue; var src = (yy * l + xx) * ci, z = ((o * k + j) * k + i) * ci; for (q = 0; q < ci; q++) a += x[src + q] * c.w[z + q]; } }
      y[(Y * L + X) * co + o] = a;
    }
    return { v: y, h: H, l: L };
  }
  function calculer(pixels) {
    var C = preparer(), n = G.TIFA_PLANTES.cote, x = new Float32Array(n * n * 3), mem = {}, i, c, r, a, j, f;
    for (i = 0; i < n * n; i++) { x[i * 3] = pixels[i * 4]; x[i * 3 + 1] = pixels[i * 4 + 1]; x[i * 3 + 2] = pixels[i * 4 + 2]; }
    mem[C[0].x] = { v: x, h: n, l: n };
    for (i = 0; i < C.length; i++) {
      c = C[i]; a = mem[c.x];
      if (c.t === 'p') r = point(a, c);
      else if (c.t === 'd') r = profonde(a, c);
      else if (c.t === 'c') r = entree(a, c);
      else {
        var v = a.v, y;
        if (c.t === 'm') { var k = v.length / (a.h * a.l); y = new Float32Array(k); for (j = 0; j < v.length; j += k) for (f = 0; f < k; f++) y[f] += v[j + f]; for (f = 0; f < k; f++) y[f] /= a.h * a.l; r = { v: y, h: 1, l: 1 }; }
        else {
          y = new Float32Array(v.length); r = { v: y, h: a.h, l: a.l };
          if (c.t === 'h') for (j = 0; j < v.length; j++) { f = v[j]; y[j] = f <= -3 ? 0 : (f >= 3 ? f : f * (f + 3) / 6); }
          else if (c.t === 's') { var mx = -1e30, s = 0; for (j = 0; j < v.length; j++) if (v[j] > mx) mx = v[j]; for (j = 0; j < v.length; j++) s += y[j] = Math.exp(v[j] - mx); for (j = 0; j < v.length; j++) y[j] /= s; }
          else if (c.z === undefined) { if (c.t === '+') for (j = 0; j < v.length; j++) y[j] = v[j] + c.v; else for (j = 0; j < v.length; j++) y[j] = v[j] * c.v; }
          else { var b = mem[c.z].v, m = b.length; if (c.t === '+') for (j = 0; j < v.length; j++) y[j] = v[j] + b[j]; else for (j = 0, f = 0; j < v.length; j++) { y[j] = v[j] * b[f]; if (++f === m) f = 0; } }
        }
      }
      if (c.a) { y = r.v; if (c.a === '6') { for (j = 0; j < y.length; j++) { f = y[j]; y[j] = f < 0 ? 0 : (f > 6 ? 6 : f); } } else for (j = 0; j < y.length; j++) if (y[j] < 0) y[j] = 0; }
      mem[c.y] = r;
      if (C.der[c.x] === i) delete mem[c.x]; if (c.z !== undefined && C.der[c.z] === i) delete mem[c.z];
    }
    return Array.prototype.slice.call(r.v);
  }
  G.TIFA_MOTEUR_PLANTES = { calculer: calculer };
  if (typeof G.document === 'undefined' && typeof G.importScripts === 'function') {
    G.onmessage = function (e) {
      try { if (!G.TIFA_PLANTES) G.importScripts('../data/modele-plantes.js'); G.postMessage({ id: e.data.id, p: calculer(e.data.pixels), especes: G.TIFA_PLANTES.especes, ou: G.TIFA_PLANTES.ou }); }
      catch (err) { G.postMessage({ id: e.data.id, erreur: String(err && err.message || err) }); }
    };
  }
})(typeof self !== 'undefined' ? self : this);
