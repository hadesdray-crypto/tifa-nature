/* Tifa Nature - reconnaissance d'une feuille sur le téléphone, sans connexion : prépare la photo et lance le modèle
   (js/modele-moteur.js) dans un fil à part, ou directement dans la page si ce n'est pas possible. */
(function () {
  'use strict';
  var T = window.T, M = T.modele = {}, ouvrier = null, sansOuvrier = false, attentes = {}, no = 0, COTE = 192;
  function image(url) { return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ko(new Error('image illisible')); }; i.src = url; }); }
  function toile(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return { c: c, g: g }; }
  /* carré au centre, ou autour du point touché (zone : {x, y, cote} de 0 à 1) */
  function carre(i, zone) {
    var W = i.naturalWidth, H = i.naturalHeight, m = Math.min(W, H) * (zone ? zone.cote : 1), x = zone ? zone.x * W - m / 2 : (W - m) / 2, y = zone ? zone.y * H - m / 2 : (H - m) / 2;
    x = Math.max(0, Math.min(W - m, x)); y = Math.max(0, Math.min(H - m, y));
    var a = toile(232, 232), b = toile(COTE, COTE); a.g.drawImage(i, x, y, m, m, 0, 0, 232, 232); b.g.drawImage(a.c, 0, 0, COTE, COTE);
    return b.g.getImageData(0, 0, COTE, COTE).data;
  }
  /* photo trop sombre ou floue ? lumière moyenne et netteté des contours */
  M.qualite = function (url) {
    return image(url).then(function (i) {
      var k = 320 / Math.max(i.naturalWidth, i.naturalHeight), w = Math.max(8, Math.round(i.naturalWidth * k)), h = Math.max(8, Math.round(i.naturalHeight * k)), t = toile(w, h);
      t.g.drawImage(i, 0, 0, w, h);
      var d = t.g.getImageData(0, 0, w, h).data, g = new Float32Array(w * h), p, s = 0;
      for (p = 0; p < w * h; p++) { g[p] = 0.299 * d[p * 4] + 0.587 * d[p * 4 + 1] + 0.114 * d[p * 4 + 2]; s += g[p]; }
      /* netteté du meilleur endroit : la photo est découpée en 16 cases, un fond flou derrière une feuille nette ne compte pas */
      var nets = [];
      for (var cy = 0; cy < 4; cy++) for (var cx = 0; cx < 4; cx++) {
        var n = 0, a = 0, b = 0;
        for (var y = Math.max(1, (cy * h / 4) | 0); y < Math.min(h - 1, ((cy + 1) * h / 4) | 0); y++) for (var x = Math.max(1, (cx * w / 4) | 0); x < Math.min(w - 1, ((cx + 1) * w / 4) | 0); x++) { p = y * w + x; var l = 4 * g[p] - g[p - 1] - g[p + 1] - g[p - w] - g[p + w]; a += l; b += l * l; n++; }
        if (n) nets.push(b / n - (a / n) * (a / n));
      }
      nets.sort(function (u, v) { return v - u; });
      return { lumiere: s / (w * h), nettete: nets[1] || 0 };
    });
  };
  function script(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { s.remove(); ko(new Error('fichier absent : ' + src)); }; document.head.appendChild(s); }); }
  function direct(px) {
    var p = window.TIFA_MOTEUR ? Promise.resolve() : script('js/modele-moteur.js');
    return p.then(function () { return window.TIFA_MODELE ? null : script('data/modele-feuille.js'); })
      .then(function () { return new Promise(function (r) { setTimeout(r, 30); }); })
      .then(function () { return { p: window.TIFA_MOTEUR.calculer(px), classes: window.TIFA_MODELE.classes }; });
  }
  function dansOuvrier(px) {
    return new Promise(function (ok, ko) {
      var id = ++no, delai;
      function echec(e) { clearTimeout(delai); delete attentes[id]; if (ouvrier) { ouvrier.terminate(); ouvrier = null; } sansOuvrier = true; ko(e); }
      if (!ouvrier) {
        ouvrier = new Worker('js/modele-moteur.js');
        ouvrier.onmessage = function (e) { var a = attentes[e.data.id]; if (a) a(e.data); };
        ouvrier.onerror = function (e) { if (e.preventDefault) e.preventDefault(); Object.keys(attentes).forEach(function (k) { attentes[k]({ erreur: 'fil arrêté' }); }); };
      }
      attentes[id] = function (r) { if (r.erreur) return echec(new Error(r.erreur)); clearTimeout(delai); delete attentes[id]; ok(r); };
      delai = setTimeout(function () { echec(new Error('trop long')); }, 45000);
      ouvrier.postMessage({ id: id, pixels: px });
    });
  }
  /* renvoie { p: probabilités, classes } */
  M.lire = function (url, zone) {
    return image(url).then(function (i) {
      var px = carre(i, zone);
      if (sansOuvrier || !window.Worker) return direct(px);
      return dansOuvrier(px).catch(function () { return direct(carre(i, zone)); });
    });
  };
})();
