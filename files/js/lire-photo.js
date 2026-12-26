/* Tifa Nature - lecture de la photo sur le téléphone, sans connexion ni compte : repère la feuille puis ce qui n'est plus vert. */
(function () {
  'use strict';
  var T = window.T;
  function tsv(r, g, b) {
    var M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, h = 0;
    if (d) h = M === r ? ((g - b) / d + 6) % 6 : (M === g ? (b - r) / d + 2 : (r - g) / d + 4);
    return [h * 60, M ? d / M : 0, M / 255];
  }
  /* 1 vert, 2 jaune, 3 brun, 4 noir, 5 blanc, 0 autre */
  function classe(c) {
    var h = c[0], s = c[1], v = c[2];
    if (v < 0.13) return 4;
    if (h >= 62 && h < 175 && s > 0.17) return 1;
    if (h >= 38 && h < 62 && s > 0.5 && v > 0.42) return 2;
    if (s < 0.17 && v > 0.55) return 5;
    if ((h < 50 || h > 345) && s > 0.24 && v < 0.8) return 3;
    return 0;
  }
  function pixels(url) {
    return new Promise(function (ok, no) {
      var i = new Image();
      i.onload = function () {
        var k = 340 / Math.max(i.naturalWidth, i.naturalHeight), w = Math.max(8, Math.round(i.naturalWidth * k)), h = Math.max(8, Math.round(i.naturalHeight * k)), c = document.createElement('canvas');
        c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, w, h);
        var d = g.getImageData(0, 0, w, h).data, K = new Uint8Array(w * h);
        for (var p = 0; p < K.length; p++) K[p] = classe(tsv(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]));
        ok({ w: w, h: h, K: K });
      };
      i.onerror = function () { no(new Error('image illisible')); };
      i.src = url;
    });
  }
  /* zones d'un seul tenant */
  function zones(M, w, h) {
    var L = new Int32Array(M.length), Z = [], P = new Int32Array(M.length);
    for (var s = 0; s < M.length; s++) {
      if (!M[s] || L[s]) continue;
      var n = 0, e = 0, id = Z.length + 1, sx = 0, sy = 0, bord = false; P[e++] = s; L[s] = id;
      while (n < e) {
        var p = P[n++], x = p % w, y = (p / w) | 0; sx += x; sy += y;
        if (!x || !y || x === w - 1 || y === h - 1) bord = true;
        if (x && M[p - 1] && !L[p - 1]) { L[p - 1] = id; P[e++] = p - 1; }
        if (x < w - 1 && M[p + 1] && !L[p + 1]) { L[p + 1] = id; P[e++] = p + 1; }
        if (y && M[p - w] && !L[p - w]) { L[p - w] = id; P[e++] = p - w; }
        if (y < h - 1 && M[p + w] && !L[p + w]) { L[p + w] = id; P[e++] = p + w; }
      }
      Z.push({ id: id, n: n, x: sx / n / w, y: sy / n / h, bord: bord });
    }
    return { L: L, Z: Z };
  }
  /* agrandit une zone d'un pas, seulement vers les pixels acceptés */
  function pousse(A, w, h, ok, tours) {
    for (var t = 0; t < tours; t++) {
      var add = [], p;
      for (p = 0; p < A.length; p++) if (!A[p] && ok(p)) { var x = p % w; if ((x && A[p - 1]) || (x < w - 1 && A[p + 1]) || (p >= w && A[p - w]) || (p < A.length - w && A[p + w])) add.push(p); }
      if (!add.length) return;
      for (p = 0; p < add.length; p++) A[add[p]] = 1;
    }
  }
  var SIGNE = { 2: 'f_jaunissent', 3: 'f_taches_brunes', 4: 'f_taches_noires', 5: 'f_poudre_blanche' };
  /* Regarde toute la photo : renvoie { feuille, signes: [{s, part, ou, x, y}] } */
  T.lirePhoto = function (url) {
    return pixels(url).then(function (I) {
      var w = I.w, h = I.h, K = I.K, N = K.length, V = new Uint8Array(N), p;
      for (p = 0; p < N; p++) V[p] = K[p] === 1 ? 1 : 0;
      var z = zones(V, w, h), best = null, bs = 0;
      z.Z.forEach(function (q) { var s = q.n * (1.3 - Math.hypot(q.x - 0.5, q.y - 0.5)); if (s > bs) { bs = s; best = q; } });
      if (!best || best.n < N * 0.03) return { feuille: false, signes: [] };
      var F = new Uint8Array(N), vert = best.n;
      for (p = 0; p < N; p++) F[p] = z.L[p] === best.id ? 1 : 0;
      /* jaune qui prolonge le vert, puis partie sèche qui prolonge le jaune */
      var J = F.slice(); pousse(J, w, h, function (q) { return K[q] === 2; }, 90);
      var jn = 0, jx = 0, jy = 0;
      for (p = 0; p < N; p++) if (J[p] && !F[p]) { jn++; jx += p % w; jy += (p / w) | 0; }
      var out = [], tot = vert + jn;
      if (jn > tot * 0.012 && jn > 40) {
        /* le jaune est-il au bout ou au bord ? compare sa position au centre de la feuille */
        var cx = best.x * w, cy = best.y * h, r = Math.sqrt(vert / Math.PI), loin = Math.hypot(jx / jn - cx, jy / jn - cy) / r;
        out.push({ s: 'f_jaunissent', part: jn / tot, ou: jn > tot * 0.35 ? 'partout' : (loin > 0.75 ? 'bout' : 'milieu'), x: jx / jn / w, y: jy / jn / h });
      }
      /* ce qui est entouré de vert : taches, poudre, trous */
      var C = new Uint8Array(N); for (p = 0; p < N; p++) C[p] = J[p] ? 0 : 1;
      var c = zones(C, w, h), sum = { 3: [0, 0, 0, 0], 4: [0, 0, 0, 0], 5: [0, 0, 0, 0], 0: [0, 0, 0, 0] }, vote = {};
      c.Z.forEach(function (q) { if (!q.bord && q.n >= 7 && q.n < tot * 0.06) vote[q.id] = [0, 0, 0, 0, 0, 0]; });
      for (p = 0; p < N; p++) { var vv = vote[c.L[p]]; if (vv) vv[K[p]]++; }
      c.Z.forEach(function (q) {
        var v2 = vote[q.id]; if (!v2) return;
        var k = 0, i; for (i = 2; i < 6; i++) if (v2[i] > v2[k] || !k && v2[i] >= v2[0]) k = i;
        if (k === 2) k = 3; var t = sum[k]; t[0] += q.n; t[1]++; t[2] += q.x * q.n; t[3] += q.y * q.n;
      });
      [3, 4, 5].forEach(function (k) {
        var t = sum[k], mini = k === 5 ? 0.03 : 0.008, nb = k === 5 ? 6 : 2;
        if (t[0] > tot * mini && t[1] >= nb) out.push({ s: SIGNE[k], part: t[0] / tot, ou: 'taches', x: t[2] / t[0], y: t[3] / t[0] });
      });
      out.sort(function (a, b) { return b.part - a.part; });
      return { feuille: true, signes: out };
    });
  };
  /* Regarde seulement l'endroit touché (x, y de 0 à 1) */
  T.lireEndroit = function (url, x, y) {
    return pixels(url).then(function (I) {
      var r = Math.max(4, Math.round(I.w * 0.035)), X = Math.round(x * I.w), Y = Math.round(y * I.h), v = [0, 0, 0, 0, 0, 0], n = 0;
      for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) { var a = X + i, b = Y + j; if (a < 0 || b < 0 || a >= I.w || b >= I.h || i * i + j * j > r * r) continue; v[I.K[b * I.w + a]]++; n++; }
      var k = 0, m = n * 0.18; [2, 3, 4, 5].forEach(function (q) { if (v[q] > m) { m = v[q]; k = q; } });
      return k ? { s: SIGNE[k], part: 0, ou: 'touche', x: x, y: y } : null;
    });
  };
})();
