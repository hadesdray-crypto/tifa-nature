/* Tifa Nature - petit moteur de calcul du modèle de reconnaissance des feuilles (EfficientNet-Lite0), en JavaScript pur :
   aucun réseau, un seul fil. Utilisé dans un fil à part (worker) ou, à défaut, directement dans la page.
   Images rangées en hauteur x largeur x canaux. Les données sont dans data/modele-feuille.js. */
(function (G) {
  'use strict';
  var prep = null;
  function preparer() {
    if (prep) return prep;
    var M = G.TIFA_MODELE, bin = atob(M.data), u = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    var q = new Int8Array(u.buffer), f32 = function (o, n) { return new Float32Array(u.buffer.slice(o, o + 4 * n)); };
    prep = M.couches.map(function (c) {
      if (c.t === 'add' || c.t === 'garde' || c.t === 'moy') return c;
      var par = c.t === 'dw' ? c.k * c.k : (c.t === 'fc' ? c.ci : c.k * c.k * c.ci), ech = f32(c.e, c.co), w = new Float32Array(par * c.co), o, p;
      for (o = 0; o < c.co; o++) for (p = 0; p < par; p++) w[o * par + p] = q[c.w + o * par + p] * ech[o];
      return { t: c.t, k: c.k, s: c.s, ci: c.ci, co: c.co, a: c.a, w: w, b: f32(c.b, c.co) };
    });
    M.data = '';
    return prep;
  }
  function marge(n, k, s) { var o = Math.ceil(n / s), t = Math.max((o - 1) * s + k - n, 0); return { o: o, av: t >> 1 }; }
  function relu6(y) { for (var i = 0; i < y.length; i++) { var v = y[i]; y[i] = v < 0 ? 0 : (v > 6 ? 6 : v); } }
  /* convolution 1x1 : quatre sorties à la fois */
  function point(x, n, c) {
    var ci = c.ci, co = c.co, w = c.w, b = c.b, y = new Float32Array(n * co), p, o, i;
    for (p = 0; p < n; p++) {
      var xi = p * ci, yi = p * co;
      for (o = 0; o + 3 < co; o += 4) {
        var a0 = b[o], a1 = b[o + 1], a2 = b[o + 2], a3 = b[o + 3], w0 = o * ci, w1 = w0 + ci, w2 = w1 + ci, w3 = w2 + ci;
        for (i = 0; i < ci; i++) { var v = x[xi + i]; if (v !== 0) { a0 += v * w[w0 + i]; a1 += v * w[w1 + i]; a2 += v * w[w2 + i]; a3 += v * w[w3 + i]; } }
        y[yi + o] = a0; y[yi + o + 1] = a1; y[yi + o + 2] = a2; y[yi + o + 3] = a3;
      }
      for (; o < co; o++) { var s = b[o], z = o * ci; for (i = 0; i < ci; i++) s += x[xi + i] * w[z + i]; y[yi + o] = s; }
    }
    return y;
  }
  /* convolution par canal (depthwise) */
  function profonde(x, h, l, c) {
    var C = c.ci, k = c.k, s = c.s, mh = marge(h, k, s), ml = marge(l, k, s), H = mh.o, L = ml.o, y = new Float32Array(H * L * C), w = c.w, b = c.b, Y, X, j, i, q;
    for (Y = 0; Y < H; Y++) for (X = 0; X < L; X++) {
      var d = (Y * L + X) * C;
      for (q = 0; q < C; q++) y[d + q] = b[q];
      for (j = 0; j < k; j++) {
        var yy = Y * s - mh.av + j; if (yy < 0 || yy >= h) continue;
        for (i = 0; i < k; i++) {
          var xx = X * s - ml.av + i; if (xx < 0 || xx >= l) continue;
          var src = (yy * l + xx) * C, t = j * k + i, kk = k * k;
          for (q = 0; q < C; q++) y[d + q] += x[src + q] * w[q * kk + t];
        }
      }
    }
    return { y: y, h: H, l: L };
  }
  /* première convolution (3x3 sur l'image) : poids rangés sortie, ligne, colonne, canal */
  function entree(x, h, l, c) {
    var k = c.k, s = c.s, ci = c.ci, co = c.co, mh = marge(h, k, s), ml = marge(l, k, s), H = mh.o, L = ml.o, y = new Float32Array(H * L * co), Y, X, j, i, o, q;
    for (Y = 0; Y < H; Y++) for (X = 0; X < L; X++) for (o = 0; o < co; o++) {
      var a = c.b[o];
      for (j = 0; j < k; j++) { var yy = Y * s - mh.av + j; if (yy < 0 || yy >= h) continue; for (i = 0; i < k; i++) { var xx = X * s - ml.av + i; if (xx < 0 || xx >= l) continue; var src = (yy * l + xx) * ci, z = ((o * k + j) * k + i) * ci; for (q = 0; q < ci; q++) a += x[src + q] * c.w[z + q]; } }
      y[(Y * L + X) * co + o] = a;
    }
    return { y: y, h: H, l: L };
  }
  /* pixels : RGBA carré de côté TIFA_MODELE.cote -> probabilités par classe */
  function calculer(pixels) {
    var couches = preparer(), n = G.TIFA_MODELE.cote, x = new Float32Array(n * n * 3), h = n, l = n, mem = null, i, c, r;
    for (i = 0; i < n * n; i++) { x[i * 3] = (pixels[i * 4] - 127) / 128; x[i * 3 + 1] = (pixels[i * 4 + 1] - 127) / 128; x[i * 3 + 2] = (pixels[i * 4 + 2] - 127) / 128; }
    for (i = 0; i < couches.length; i++) {
      c = couches[i];
      if (c.t === 'garde') { mem = x; continue; }
      if (c.t === 'add') { for (var p = 0; p < x.length; p++) x[p] += mem[p]; continue; }
      if (c.t === 'moy') { var C = x.length / (h * l), m = new Float32Array(C); for (var a = 0; a < h * l; a++) for (var q = 0; q < C; q++) m[q] += x[a * C + q]; for (var q2 = 0; q2 < C; q2++) m[q2] /= h * l; x = m; h = l = 1; continue; }
      if (c.t === 'conv') { r = entree(x, h, l, c); x = r.y; h = r.h; l = r.l; }
      else if (c.t === 'dw') { r = profonde(x, h, l, c); x = r.y; h = r.h; l = r.l; }
      else x = point(x, h * l, c);
      if (c.a) relu6(x);
    }
    var mx = -1e30, s = 0, out = new Array(x.length);
    for (i = 0; i < x.length; i++) if (x[i] > mx) mx = x[i];
    for (i = 0; i < x.length; i++) { out[i] = Math.exp((x[i] - mx) / (G.TIFA_MODELE.temperature || 1)); s += out[i]; }
    for (i = 0; i < x.length; i++) out[i] /= s;
    return out;
  }
  G.TIFA_MOTEUR = { calculer: calculer };
  /* dans un worker */
  if (typeof G.document === 'undefined' && typeof G.importScripts === 'function') {
    G.onmessage = function (e) {
      try { if (!G.TIFA_MODELE) G.importScripts('../data/modele-feuille.js'); G.postMessage({ id: e.data.id, p: calculer(e.data.pixels), classes: G.TIFA_MODELE.classes }); }
      catch (err) { G.postMessage({ id: e.data.id, erreur: String(err && err.message || err) }); }
    };
  }
})(typeof self !== 'undefined' ? self : this);
