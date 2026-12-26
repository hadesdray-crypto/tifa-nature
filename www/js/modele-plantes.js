/* Tifa Nature - reconnaissance d'une plante sur le téléphone, sans connexion : prépare la photo (deux cadrages) et lance
   js/plantes-moteur.js dans un fil à part, ou dans la page si ce n'est pas possible. */
(function () {
  'use strict';
  var T = window.T, R = T.reco = {}, ouvrier = null, sans = false, attentes = {}, no = 0, COTE = 320;
  function image(url) { return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ko(new Error('image illisible')); }; i.src = url; }); }
  function toile(c) { var t = document.createElement('canvas'); t.width = t.height = c; var g = t.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return { c: t, g: g }; }
  /* carré au centre de la photo, ramené à 448 puis 366, et milieu de 320 : la recette d'apprentissage du modèle */
  function cadre(i, part, z) {
    var W = i.naturalWidth, H = i.naturalHeight, M = Math.min(W, H), m = z ? Math.min(M, Math.max(z.cote * part, M * 0.25)) : M * part, a = toile(448), b = toile(366), x = z ? z.x - m / 2 : (W - m) / 2, y = z ? z.y - m / 2 : (H - m) / 2;
    a.g.drawImage(i, Math.max(0, Math.min(W - m, x)), Math.max(0, Math.min(H - m, y)), m, m, 0, 0, 448, 448); b.g.drawImage(a.c, 0, 0, 366, 366);
    return b.g.getImageData(23, 23, COTE, COTE).data;
  }
  /* où est la plante sur la photo ? (verts, du jaune au bleuté) */
  function verdure(i) {
    var k = 160 / Math.max(i.naturalWidth, i.naturalHeight), w = Math.max(4, Math.round(i.naturalWidth * k)), h = Math.max(4, Math.round(i.naturalHeight * k)), c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, X = [], Y = [];
    for (var p = 0; p < w * h; p++) {
      var r = d[p * 4], v = d[p * 4 + 1], b = d[p * 4 + 2], M = Math.max(r, v, b), m = Math.min(r, v, b), e = M - m, t = !e ? 0 : (M === r ? ((v - b) / e + 6) % 6 : (M === v ? (b - r) / e + 2 : (r - v) / e + 4)) * 60;
      if (t >= 40 && t <= 170 && e > M * 0.25 && M > 45) { X.push(p % w); Y.push((p / w) | 0); }
    }
    var part = X.length / (w * h); if (part < 0.01) return { part: part };
    var n = function (a, b) { return a - b; }, q = function (l, f) { return l[Math.min(l.length - 1, Math.floor(l.length * f))]; }; X.sort(n); Y.sort(n);
    var x0 = q(X, 0.04), x1 = q(X, 0.96), y0 = q(Y, 0.04), y1 = q(Y, 0.96);
    return { part: part, x: (x0 + x1) / 2 / k, y: (y0 + y1) / 2 / k, cote: Math.max(x1 - x0, y1 - y0) / k };
  }
  function script(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { s.remove(); ko(new Error('fichier absent : ' + src)); }; document.head.appendChild(s); }); }
  function direct(px) {
    return (window.TIFA_MOTEUR_PLANTES ? Promise.resolve() : script('js/plantes-moteur.js')).then(function () { return window.TIFA_PLANTES ? null : script('data/modele-plantes.js'); })
      .then(function () { return new Promise(function (r) { setTimeout(r, 40); }); })
      .then(function () { return { p: window.TIFA_MOTEUR_PLANTES.calculer(px), especes: window.TIFA_PLANTES.especes, ou: window.TIFA_PLANTES.ou }; });
  }
  function dansOuvrier(px) {
    return new Promise(function (ok, ko) {
      var id = ++no, delai;
      function echec(e) { clearTimeout(delai); delete attentes[id]; if (ouvrier) { ouvrier.terminate(); ouvrier = null; } sans = true; ko(e); }
      if (!ouvrier) {
        ouvrier = new Worker('js/plantes-moteur.js');
        ouvrier.onmessage = function (e) { var a = attentes[e.data.id]; if (a) a(e.data); };
        ouvrier.onerror = function (e) { if (e.preventDefault) e.preventDefault(); Object.keys(attentes).forEach(function (k) { attentes[k]({ erreur: 'fil arrêté' }); }); };
      }
      attentes[id] = function (r) { if (r.erreur) return echec(new Error(r.erreur)); clearTimeout(delai); delete attentes[id]; ok(r); };
      delai = setTimeout(function () { echec(new Error('trop long')); }, 60000);
      ouvrier.postMessage({ id: id, pixels: px });
    });
  }
  function lance(px) { if (sans || !window.Worker) return direct(px); return dansOuvrier(px).catch(function () { return direct(px); }); }
  /* renvoie { p, especes, ou } : moyenne de la photo entière et du centre agrandi */
  R.lire = function (url, avance) {
    return image(url).then(function (i) {
      return lance(cadre(i, 1)).then(function (a) {
        if (avance) avance();
        var z = verdure(i), fin = function (l) { return { p: moyenne(l), especes: a.especes, ou: a.ou, verte: z.part > 0.03 }; };
        return lance(cadre(i, 0.7)).then(function (b) {
          var l = [a.p, b.p], r = fin(l);
          /* pas sûr : deux lectures de plus, cadrées sur la plante elle-même */
          if (!z.cote || R.niveau(R.classer([r], '')) === 'sure') return r;
          return lance(cadre(i, 1.1, z)).then(function (c) { l.push(c.p); return lance(cadre(i, 0.7, z)); }).then(function (c) { l.push(c.p); return fin(l); }, function () { return fin(l); });
        }, function () { return fin([a.p]); });
      });
    });
  };
  /* moyenne géométrique : une plante doit être crédible sur toutes les vues */
  function moyenne(l) {
    var n = l[0].length, o = new Array(n), s = 0, i, k;
    for (i = 0; i < n; i++) { var v = 0; for (k = 0; k < l.length; k++) v += Math.log(l[k][i] + 1e-5); o[i] = Math.exp(v / l.length) - 1e-5; if (o[i] < 0) o[i] = 0; s += o[i]; }
    for (i = 0; i < n; i++) o[i] /= s || 1;
    return o;
  }
  /* lectures : une par photo de la même plante ; lieu : '', 'i' (intérieur) ou 'd' (dehors). Les noms d'une même fiche sont regroupés. */
  /* vu : ce que la personne a sous les yeux, { coul, taille } ; une plante qui ne colle pas recule, elle n'est jamais éliminée */
  var attrs = null, TAILLE = { petite: [0, 40], moyenne: [40, 150], grande: [150, 9999] };
  function attributs(especes) {
    if (attrs) return attrs; var C = T.catalogue;
    return (attrs = especes.map(function (l) { var x = C.trouver(l), p = C.fiche(l) || (x && x.noms.length ? C.plante(x) : null); return p && C.detail(p) ? { c: C.couleurs(p), h: C.hauteur(p) } : null; }));
  }
  R.classer = function (lectures, lieu, vu) {
    var L = lectures[0], A = vu && (vu.coul || vu.taille) ? attributs(L.especes) : null, q = A && TAILLE[vu.taille], p = moyenne(lectures.map(function (l) { return l.p; })), s = 0, g = {}, out = [];
    p = p.map(function (v, i) { if (lieu && L.ou[i] !== '2' && L.ou[i] !== lieu) v *= 0.03; if (A && A[i]) { if (vu.coul && A[i].c && A[i].c.length && A[i].c.indexOf(vu.coul) < 0) v *= 0.12; if (q && A[i].h && (A[i].h[0] * 0.5 > q[1] || A[i].h[1] * 1.6 < q[0])) v *= 0.3; } s += v; return v; });
    p.forEach(function (v, i) {
      v /= s; if (v < 0.004) return;
      var f = T.catalogue.fiche(L.especes[i]), k = f ? f.id : L.especes[i];
      if (!g[k]) { g[k] = { latin: L.especes[i], score: 0, haut: 0 }; out.push(g[k]); }
      g[k].score += v; if (v > g[k].haut) { g[k].haut = v; g[k].latin = L.especes[i]; }
    });
    return out.sort(function (a, b) { return b.score - a.score; }).slice(0, 8);
  };
  /* Seuils mesurés sur 1 296 photos étiquetées. « certaine » : deux photos ou plus et 95 % au moins ; juste dans 99 % de ces cas (bonne plante ou très proche parente). */
  R.niveau = function (l, photos) {
    if (photos >= 2 && l[0] && l[0].score >= 0.95) return 'certaine';
    var a = l[0] ? l[0].score : 0, m = a - (l[1] ? l[1].score : 0);
    return a >= 0.7 && m >= 0.25 ? 'sure' : (a >= 0.4 && m >= 0.12 ? 'probable' : (a >= 0.12 ? 'possible' : 'non'));
  };
})();
