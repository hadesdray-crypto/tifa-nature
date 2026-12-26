/* Tifa Nature - recherche d'une plante sur internet, sans compte ni clé : Wikipédia (texte, photo) puis Wikidata (nom botanique, autres noms).
   Seul le nom tapé est envoyé, jamais une photo. Chaque étape est affichée à l'écran. */
(function () {
  'use strict';
  var T = window.T, W = T.web = {}, memo = {}, memoLatin = {};
  var WP = 'https://fr.wikipedia.org/w/api.php', WD = 'https://www.wikidata.org/w/api.php';
  W.ok = function () { return T.net ? T.net.ok() : T.native.online; };
  function json(url, params) {
    var u = url + '?origin=*&format=json&formatversion=2&' + Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
    function une() { return fetch(u, { signal: ctl ? ctl.signal : undefined }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
    return une().catch(function (e) { if (e && e.name === 'AbortError') throw e; return new Promise(function (r) { setTimeout(r, 900); }).then(une); }).then(function (j) { clearTimeout(to); return j; }, function (e) { clearTimeout(to); throw e; });
  }
  var PLANTE = /plante|arbre|arbuste|arbrisseau|fleur|foug[eè]re|orchid|cactus|cactac|palmier|gramin|herbac|vivace|liane|succulent|conif[eè]re|l[eé]gume|fruitier|bulbe|botani|esp[eè]ce v[eé]g[eé]tale|cultivar|mousse/i;
  var NON = /homonymie|page de liste|insecte|oiseau|film|roman|commune|jardin (public|botanique)|entreprise|genre d'animaux|papillon|champignon|mus[eé]e|personnage|chanson/i;
  function pages(q, n) {
    return json(WP, { action: 'query', generator: 'search', gsrlimit: n, gsrnamespace: 0, gsrsearch: q, redirects: 1, prop: 'description|pageimages|pageprops|extracts|info', inprop: 'url', exintro: 1, explaintext: 1, exlimit: n, exchars: 900, piprop: 'thumbnail', pithumbsize: 640, pilimit: n, ppprop: 'wikibase_item|disambiguation' }).then(function (j) {
      return (((j || {}).query || {}).pages || []).filter(function (p) {
        var d = (p.description || '') + ' ' + String(p.extract || '').slice(0, 260);
        return !(p.pageprops && p.pageprops.disambiguation !== undefined) && !NON.test(p.description || '') && PLANTE.test(d) && p.pageprops && p.pageprops.wikibase_item;
      }).sort(function (a, b) { return a.index - b.index; });
    });
  }
  function valeurs(c) { return (c || []).map(function (x) { return x.mainsnak && x.mainsnak.datavalue && x.mainsnak.datavalue.value; }).filter(Boolean); }
  /* Nom botanique et noms français de chaque page */
  function completer(ps) {
    if (!ps.length) return Promise.resolve([]);
    return json(WD, { action: 'wbgetentities', ids: ps.map(function (p) { return p.pageprops.wikibase_item; }).slice(0, 20).join('|'), props: 'claims|labels|aliases', languages: 'fr' }).then(function (j) {
      var out = [], vus = {};
      ps.forEach(function (p) {
        var e = ((j || {}).entities || {})[p.pageprops.wikibase_item]; if (!e || !e.claims) return;
        var latin = valeurs(e.claims.P225)[0]; if (!latin || vus[latin]) return; vus[latin] = 1;
        var noms = [p.title.replace(/\s*\(.*\)$/, '')], v = {};
        if (e.labels && e.labels.fr) noms.push(e.labels.fr.value);
        ((e.aliases && e.aliases.fr) || []).forEach(function (a) { noms.push(a.value); });
        valeurs(e.claims.P1843).forEach(function (n) { if (n.language === 'fr') noms.push(n.text); });
        noms = noms.filter(function (n) { var k = T.norm(n); if (!k || v[k] || k === T.norm(latin)) return false; v[k] = 1; return true; });
        out.push({ latin: latin, noms: noms.slice(0, 14), texte: p.extract || '', image: p.thumbnail ? p.thumbnail.source : '', url: p.fullurl || ('https://fr.wikipedia.org/?curid=' + p.pageid), titre: p.title });
      });
      return out;
    });
  }
  /* Recherche par nom : deux formulations, puis le dictionnaire Wikidata si rien n'est trouvé */
  W.chercher = function (q) {
    var k = T.norm(q); if (memo[k]) return Promise.resolve(memo[k]);
    return Promise.all([pages(q + ' plante', 10).catch(function () { return null; }), pages(q, 8).catch(function () { return null; })]).then(function (r) {
      if (!r[0] && !r[1]) throw new Error('reseau');
      var vus = {}, l = (r[1] || []).concat(r[0] || []).filter(function (p) { if (vus[p.pageid]) return false; vus[p.pageid] = 1; return true; });
      /* les pages dont le titre ou le début du texte contient le nom demandé passent devant */
      var mots = k.split(' ').filter(function (m) { return m.length > 2; });
      l.forEach(function (p) { var t = T.norm(p.title), x = T.norm(String(p.extract || '').slice(0, 700)); p.pts = (t === k ? 6 : 0) + (t.indexOf(k) >= 0 ? 3 : 0) + (x.indexOf(k) >= 0 ? 4 : 0) + (mots.length && mots.every(function (m) { return (t + ' ' + x).indexOf(m) >= 0; }) ? 2 : 0); });
      l = l.filter(function (p) { return p.pts > 0; }).sort(function (a, b) { return b.pts - a.pts || a.index - b.index; }).slice(0, 8);
      return completer(l);
    }).then(function (l) {
      if (l.length) return l;
      return json(WD, { action: 'wbsearchentities', search: q, language: 'fr', uselang: 'fr', type: 'item', limit: 10 }).then(function (j) {
        var ids = ((j || {}).search || []).map(function (x) { return x.id; }); if (!ids.length) return [];
        return json(WD, { action: 'wbgetentities', ids: ids.join('|'), props: 'claims|labels|sitelinks', languages: 'fr', sitefilter: 'frwiki' }).then(function (z) {
          var t = ids.map(function (i) { var e = (z.entities || {})[i]; return e && e.claims && e.claims.P225 && e.sitelinks && e.sitelinks.frwiki ? e.sitelinks.frwiki.title : null; }).filter(Boolean).slice(0, 6);
          return t.length ? parTitres(t).then(completer) : [];
        });
      });
    }).then(function (l) { l = l.slice(0, 6); memo[k] = l; l.forEach(function (x) { memoLatin[T.catalogue.cle(x.latin)] = x; }); return l; });
  };
  function parTitres(t) {
    return json(WP, { action: 'query', titles: t.join('|'), redirects: 1, prop: 'description|pageimages|pageprops|extracts|info', inprop: 'url', exintro: 1, explaintext: 1, exlimit: t.length, exchars: 900, piprop: 'thumbnail', pithumbsize: 640, pilimit: t.length, ppprop: 'wikibase_item' }).then(function (j) {
      return (((j || {}).query || {}).pages || []).filter(function (p) { return !p.missing && p.pageprops && p.pageprops.wikibase_item && !NON.test(p.description || '') && PLANTE.test((p.description || '') + ' ' + String(p.extract || '').slice(0, 260)); });
    });
  }
  /* Photo, texte et noms d'une plante dont on connaît le nom botanique */
  W.parLatin = function (latin) {
    var k = T.catalogue.cle(latin); if (memoLatin[k] !== undefined) return Promise.resolve(memoLatin[k]);
    var net = latin.replace(/\s*\(.*$/, '').replace(/ x /g, ' × ').trim();
    return parTitres([net]).then(completer).then(function (l) {
      if (l.length) return l;
      return pages('"' + net + '"', 5).then(function (p) { return completer(p.slice(0, 4)); }).then(function (r) { return r.filter(function (x) { return T.catalogue.cle(x.latin).split(' ')[0] === k.split(' ')[0]; }); });
    }).then(function (l) { return (memoLatin[k] = l[0] || null); });
  };

  /* ---------- Étapes visibles : ce que l'application est en train de faire ---------- */
  var ETAT = { cours: 'En cours', fait: 'Terminé', rien: 'Rien trouvé', non: 'Impossible', attente: 'En attente' };
  T.etapes = function (l) {
    return '<ul class="etapes" aria-live="polite">' + l.map(function (e) {
      return '<li class="et-' + e.s + '"><span class="et-h"><b>' + T.esc(e.t) + '</b><span class="et-s">' + (e.s === 'cours' ? '<span class="et-r"></span>' : '') + ETAT[e.s] + '</span></span><span class="et-d">' + T.esc(e.d || '') + '</span></li>';
    }).join('') + '</ul>';
  };

  /* ---------- Bloc « internet » dans la fiche d'une plante ---------- */
  T.fichePlus.push(function (p) {
    return '<div class="card" id="fiche-web" data-latin="' + T.esc(p.latin) + '"><h3>Photo et description</h3><div class="fw-c">' + (W.ok() ? '<p class="muted small">Recherche sur internet (Wikipédia)…</p><div class="spin-row">' + T.spin() + '</div>' : '<p class="muted small" data-net="1">Pas de connexion internet. La photo et la description s\'afficheront dès que vous serez en ligne. Tout le reste de la fiche marche sans connexion.</p>') + '</div></div>';
  });
  W.remplirFiche = function (p) {
    var c = document.getElementById('fiche-web'); if (!c || !W.ok()) return;
    var z = c.querySelector('.fw-c');
    W.parLatin(p.latin).then(function (w) {
      if (!document.body.contains(c)) return;
      if (!w) { z.innerHTML = '<p class="muted small">Rien trouvé sur Wikipédia pour cette plante.</p>'; return; }
      var plus = w.noms.filter(function (n) { return T.catalogue.noms(p).map(T.norm).indexOf(T.norm(n)) < 0; });
      z.innerHTML = (w.image ? '<img class="photo" alt="Photo de la plante" loading="lazy" src="' + T.esc(w.image) + '">' : '') + (plus.length ? '<p class="small"><b>Autres noms trouvés :</b> ' + T.esc(plus.join(', ')) + '</p>' : '') + '<p>' + T.esc(court(w.texte)) + '</p><p class="muted small">Source : Wikipédia, texte sous licence libre (CC BY-SA). <a href="' + T.esc(w.url) + '" target="_blank" rel="noopener noreferrer">Lire la page complète</a></p>';
    }, function () { if (document.body.contains(c)) z.innerHTML = '<p class="muted small">Internet n\'a pas répondu. Le reste de la fiche est complet.</p><button class="btn block" data-act="fweb">Réessayer</button>'; });
  };
  T.act.fweb = function () { T.render(true); };
  function court(t) { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= 520) return t; var c = t.slice(0, 520), i = c.lastIndexOf('. '); return i > 200 ? c.slice(0, i + 1) : c + '…'; }
  W.court = court;
})();
