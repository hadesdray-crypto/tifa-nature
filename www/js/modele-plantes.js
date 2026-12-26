/* Tifa Nature - reconnaissance d'une plante sur le téléphone, sans connexion : prépare la photo (deux cadrages) et lance
   js/plantes-moteur.js dans un fil à part, ou dans la page si ce n'est pas possible. */
(function () {
  'use strict';
  var T = window.T, R = T.reco = {}, ouvrier = null, sans = false, attentes = {}, no = 0, COTE = 320;
  function image(url) { return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ko(new Error('image illisible')); }; i.src = url; }); }
  function toile(c) { var t = document.createElement('canvas'); t.width = t.height = c; var g = t.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return { c: t, g: g }; }
  /* carré au centre de la photo, ramené à 448 puis 366, et milieu de 320 : la recette d'apprentissage du modèle */
  function cadre(i, part) {
    var W = i.naturalWidth, H = i.naturalHeight, m = Math.min(W, H) * part, a = toile(448), b = toile(366);
    a.g.drawImage(i, (W - m) / 2, (H - m) / 2, m, m, 0, 0, 448, 448); b.g.drawImage(a.c, 0, 0, 366, 366);
    return b.g.getImageData(23, 23, COTE, COTE).data;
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
        return lance(cadre(i, 0.7)).then(function (b) { return { p: moyenne([a.p, b.p]), especes: a.especes, ou: a.ou }; }, function () { return a; });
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
  R.classer = function (lectures, lieu) {
    var L = lectures[0], p = moyenne(lectures.map(function (l) { return l.p; })), s = 0, g = {}, out = [];
    p = p.map(function (v, i) { if (lieu && L.ou[i] !== '2' && L.ou[i] !== lieu) v *= 0.03; s += v; return v; });
    p.forEach(function (v, i) {
      v /= s; if (v < 0.004) return;
      var f = T.catalogue.fiche(L.especes[i]), k = f ? f.id : L.especes[i];
      if (!g[k]) { g[k] = { latin: L.especes[i], score: 0, haut: 0 }; out.push(g[k]); }
      g[k].score += v; if (v > g[k].haut) { g[k].haut = v; g[k].latin = L.especes[i]; }
    });
    return out.sort(function (a, b) { return b.score - a.score; }).slice(0, 8);
  };
  R.niveau = function (l) {
    var a = l[0] ? l[0].score : 0, m = a - (l[1] ? l[1].score : 0);
    return a >= 0.7 && m >= 0.25 ? 'sure' : (a >= 0.4 && m >= 0.12 ? 'probable' : (a >= 0.12 ? 'possible' : 'non'));
  };
})();
