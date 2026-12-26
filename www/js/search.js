/* Tifa Nature - recherche de plantes (accents, fautes de frappe, mots courts), écran « Trouver » et fiche d'une plante. */
(function () {
  'use strict';
  var T = window.T, S = T.search = {}, idx = null, idxCat = null;
  T.searchState = { q: '', f: { soleil: '', pot: false, interieur: false, facile: false, cat: '' } };

  /* Son du mot : retrouve une plante écrite comme on l'entend (ortensia, filodendron, crisantème…) */
  function son(m) {
    return m.replace(/ph/g, 'f').replace(/(ch)(?=[rl])/g, 'k').replace(/y/g, 'i').replace(/eau|au/g, 'o').replace(/qu|q|c(?=[aoulrtk]|$)/g, 'k').replace(/ck/g, 'k').replace(/c(?=[ei])/g, 's').replace(/z/g, 's').replace(/ge(?=[ao])/g, 'j').replace(/g(?=[ei])/g, 'j')
      .replace(/ain|ein|aim|im(?=[bp])|yn|ym/g, 'in').replace(/en(?=[^aeiou]|$)|em(?=[bp])|am(?=[bp])/g, 'an').replace(/ai|ei/g, 'e').replace(/th/g, 't').replace(/(^|[^cs])h/g, '$1').replace(/(.)\1+/g, '$1').replace(/(es|e|s|t|x|d)$/, '');
  }
  S.son = son;
  function entree(p, noms) {
    var syn = noms.map(T.norm).filter(function (x, i, l) { return x && l.indexOf(x) === i; }), e = { p: p, nom: T.norm(p.nom), nomT: T.norm(p.nom).split(' '), syn: syn, lat: T.norm(p.latin), cat: T.norm(T.CAT[p.categorie] || '') };
    e.sons = e.nomT.concat(syn.join(' ').split(' ')).filter(function (m) { return m.length > 3; }).map(son);
    return e;
  }
  function build() {
    var C = T.catalogue;
    idx = T.D.plantes.map(function (p) { return entree(p, (p.synonymes || []).concat(C ? C.noms(p).slice(1) : [])); });
    idxCat = [];
    if (C) C.liste.forEach(function (c) {
      var f = C.fiche(c.latin), e;
      if (f) { e = idx[T.D.plantes.indexOf(f)]; c.noms.concat([c.latin]).forEach(function (n) { n = T.norm(n); if (e.syn.indexOf(n) < 0) e.syn.push(n); }); return; }
      e = entree({ id: c.id, nom: c.noms[0] || c.latin, latin: c.latin }, c.noms.slice(1)); e.c = c; idxCat.push(e);
    });
  }
  function startsTok(tokens, q) { for (var i = 0; i < tokens.length; i++) if (tokens[i].indexOf(q) === 0) return true; return false; }
  function scoreTok(e, q) {
    var best = 0, i, t, s;
    if (e.nom === q) best = 12; else if (e.nomT.indexOf(q) >= 0) best = 10; else if (startsTok(e.nomT, q)) best = 8; else if (q.length >= 3 && e.nom.indexOf(q) >= 0) best = 5;
    for (i = 0; i < e.syn.length; i++) {
      t = e.syn[i]; s = 0;
      if (t === q || t.split(' ').indexOf(q) >= 0) s = 8; else if (startsTok(t.split(' '), q)) s = 6; else if (q.length >= 3 && t.indexOf(q) >= 0) s = 3;
      if (s > best) best = s;
    }
    if (best < 5) {
      if (e.lat.split(' ').indexOf(q) >= 0) best = Math.max(best, 5); else if (startsTok(e.lat.split(' '), q)) best = Math.max(best, 4); else if (q.length >= 4 && e.lat.indexOf(q) >= 0) best = Math.max(best, 2);
      if (e.cat.indexOf(q) === 0 && q.length >= 3) best = Math.max(best, 2);
    }
    if (best < 4 && q.length >= 4) {                       /* fautes de frappe : 1 ou 2 lettres de différence */
      var max = q.length >= 7 ? 2 : 1, pool = e.nomT.concat(e.syn.join(' ').split(' '));
      for (i = 0; i < pool.length; i++) { if (pool[i].length >= 4 && T.lev(q, pool[i], max) <= max) { best = Math.max(best, 4); break; } }
      if (best < 5 && q.length >= 5) { var sq = son(q); if (sq.length >= 4 && e.sons.indexOf(sq) >= 0) best = e.nomT.some(function (m) { return son(m) === sq; }) ? 5 : Math.max(best, 4); }
    }
    return best;
  }
  function passFilters(p, f) {
    if (f.soleil && (p.soleil || []).indexOf(f.soleil) < 0) return false;
    if (f.pot && !(p.pot && p.pot.possible)) return false;
    if (f.interieur && !p.interieur) return false;
    if (f.facile && p.difficulte !== 'facile') return false;
    if (f.cat && p.categorie !== f.cat) return false;
    return true;
  }
  var VIDES = ' le la les l un une des de du d et a au aux en ma mon mes ta ton sa son ';
  function chercher(index, q, f) {
    var toks = q ? q.split(' ').slice(0, 8) : [], out = [], pleins = toks.filter(function (t) { return VIDES.indexOf(' ' + t + ' ') < 0; });
    if (pleins.length) toks = pleins;
    if (toks.length > 1) { pleins = toks.filter(function (t) { return !/^(plante|plantes|fleur|fleurs|arbre)$/.test(t); }); if (pleins.length) toks = pleins; }
    index.forEach(function (e) {
      if (e.c) { if ((f.soleil || f.pot || f.interieur || f.facile || f.cat) && !passFilters(T.plante(e.c.id), f)) return; } else if (!passFilters(e.p, f)) return;
      if (!toks.length) { out.push({ p: e.p, score: 0 }); return; }
      var total = 0, hit = 0;
      toks.forEach(function (t) { var s = scoreTok(e, t); if (s > 0) { total += s; hit += 1; } });
      var need = toks.length <= 2 ? toks.length : Math.ceil(toks.length * 0.6);
      if (hit < need || !hit) return;
      /* le nom exact, écrit en entier, passe toujours en premier */
      var exact = e.nom === q || e.lat === q || e.syn.indexOf(q) >= 0;
      out.push({ p: e.p, score: total + (e.nom === q ? 34 : (exact ? 30 : 0)), exact: exact, c: e.c });
    });
    out.sort(function (a, b) { return b.score - a.score || a.p.nom.localeCompare(b.p.nom, 'fr'); });
    return out;
  }
  S.plants = function (query, f) {
    if (!idx) build();
    return chercher(idx, T.norm(String(query || '').slice(0, 80)), f || {});
  };
  /* Fiches complètes + catalogue des noms */
  S.toutes = function (query, f) {
    var q = T.norm(String(query || '').slice(0, 80)), l = S.plants(query, f); if (!q) return l;
    l = l.concat(chercher(idxCat, q, f || {}).map(function (r) { return { p: T.plante(r.c.id), score: r.score, exact: r.exact }; }));
    l.sort(function (a, b) { return b.score - a.score || (a.p.simple ? 1 : 0) - (b.p.simple ? 1 : 0) || a.p.nom.localeCompare(b.p.nom, 'fr'); });
    /* nom trouvé exactement : les ressemblances lointaines sont écartées */
    if (l.length && l[0].exact) l = l.filter(function (r) { return r.exact || r.score >= 8; });
    return l;
  };
  /* Noms les plus proches quand rien ne correspond */
  S.proches = function (query) {
    if (!idx) build();
    var q = T.norm(String(query || '').slice(0, 40)), l = []; if (q.length < 3) return l;
    var sq = son(q.replace(/ /g, ''));
    idx.concat(idxCat).forEach(function (e) {
      if (e.c && !e.c.noms.length) return;
      var m = 9; [e.nom].concat(e.syn).forEach(function (n) { var d = Math.min(T.lev(q, n, 5), T.lev(sq, son(n.replace(/ /g, '')), 4)); if (d < m) m = d; });
      if (m <= Math.max(2, Math.floor(q.length / 3))) l.push({ p: e.c ? T.plante(e.c.id) : e.p, d: m });
    });
    return l.sort(function (a, b) { return a.d - b.d; }).slice(0, 5).map(function (x) { return x.p; });
  };
  function textSearch(list, query, fields, limit) {
    var toks = T.norm(String(query || '').slice(0, 80)).split(' ').filter(Boolean).slice(0, 6), res = [];
    if (!toks.length) return res;
    list.forEach(function (it) {
      var hay = T.norm(fields(it)), ok = toks.every(function (t) { return hay.indexOf(t) >= 0; });
      if (ok) res.push(it);
    });
    return res.slice(0, limit || 6);
  };
  S.maladies = function (q) { return textSearch(T.D.maladies, q, function (m) { return m.nom + ' ' + m.resume + ' ' + (m.plantes || []).join(' '); }, 5); };
  S.conseils = function (q) { return textSearch(T.D.conseils, q, function (c) { return c.titre + ' ' + c.texte; }, 5); };

  /* ---------- Affichages ---------- */
  function tagsFor(p, live) {
    var h = '<div class="tags">';
    h += '<span class="tag">' + T.esc(T.CAT[p.categorie] || p.categorie) + '</span>';
    if (T.SOLEIL[p.soleilIdeal]) h += '<span class="tag">' + T.esc(T.SOLEIL[p.soleilIdeal]) + '</span>';
    if (p.pot && p.pot.possible) h += '<span class="tag ok">En pot possible</span>';
    if (p.difficulte === 'facile') h += '<span class="tag ok">Facile</span>';
    if (p.toxique && p.toxique.chatChien) h += live ? '<button class="tag bad tagbtn" data-act="toxinfo" data-id="' + T.esc(p.id) + '" aria-label="Toxique : voir les explications">' + (p.simple ? (p.toxique.leger ? 'Irritante' : 'Toxique') : 'Toxique chats/chiens') + '</button>' : '<span class="tag bad">' + (p.simple ? (p.toxique.leger ? 'Irritante' : 'Toxique') : 'Toxique chats/chiens') + '</span>';
    if (live && T.assiette && T.assiette.resume && T.assiette.edible && T.assiette.edible(p.id)) h += '<button class="tag ok tagbtn" data-act="edibleinfo" data-id="' + T.esc(p.id) + '" aria-label="Comestible : voir le résumé">Comestible</button>';
    return h + '</div>';
  }
  S.item = function (p) {
    var au = T.catalogue ? T.catalogue.noms(p).slice(1, 5).join(', ') : '';
    return '<a class="item" href="#/plante/' + T.esc(p.id) + '"><b>' + T.esc(p.nom) + '</b><i>' + T.esc(p.latin) + '</i>' + (au ? '<span class="item-au">Aussi appelée : ' + T.esc(au) + '</span>' : '') + tagsFor(p) + '</a>';
  };
  /* ---------- Recherche sur internet, lancée toute seule quand le nom n'est pas trouvé ---------- */
  var WEB = S.web = { q: '', etat: '', liste: [], minuteur: 0 };
  function etapesNom(q, res) {
    var a = res.length ? { s: 'fait', d: res[0].exact ? 'Nom trouvé : ' + res[0].p.nom + '.' : res.length + ' plante' + (res.length > 1 ? 's' : '') + ' au nom proche.' } : { s: 'rien', d: 'Ce nom n\'est pas dans l\'application.' }, b;
    a.t = 'Recherche dans l\'application';
    if (!T.web || !T.web.ok()) b = { s: 'non', d: T.net && T.net.choisi() ? 'Vous avez choisi le mode hors connexion.' : 'Pas de connexion internet.' };
    else if (WEB.q !== q) b = { s: 'attente', d: res.length && res[0].exact ? 'Pas nécessaire : la plante est déjà trouvée.' : 'La recherche va démarrer.' };
    else if (WEB.etat === 'cours') b = { s: 'cours', d: 'Je cherche « ' + q.slice(0, 40) + ' » sur Wikipédia…' };
    else if (WEB.etat === 'ia') b = { s: 'cours', d: 'Rien sur Wikipédia. Je demande à ' + T.ia.nom() + '…' };
    else if (WEB.etat === 'erreur') b = { s: 'non', d: 'Internet n\'a pas répondu.' };
    else b = WEB.liste.length ? { s: 'fait', d: WEB.liste.length + ' plante' + (WEB.liste.length > 1 ? 's' : '') + ' trouvée' + (WEB.liste.length > 1 ? 's' : '') + ' sur internet.' } : { s: 'rien', d: 'Aucune plante de ce nom sur internet.' };
    b.t = 'Recherche sur internet';
    return T.etapes([a, b]);
  }
  function webHtml(q) {
    if (!T.web || !T.web.ok()) return '';
    if (WEB.q !== q || WEB.etat === 'erreur') return '<button class="btn block" data-act="webgo">' + (WEB.q === q ? 'Réessayer sur internet' : 'Chercher aussi sur internet') + '</button>';
    if (WEB.etat === 'cours' || WEB.etat === 'ia') return '';
    if (!WEB.liste.length) return '<div class="notice">Rien trouvé sur internet non plus. Vérifiez l\'écriture du nom, ou prenez la plante en photo.</div><a class="btn primary block" href="#/photo">Reconnaître avec une photo</a>' + (T.ia ? '<div style="margin-top:.7rem">' + T.ia.invite() + '</div>' : '');
    return '<h3>Trouvées sur internet</h3>' + WEB.liste.map(function (w, i) {
      return '<button class="item web-item" data-act="webouvre" data-i="' + i + '">' + (w.image ? '<img alt="" loading="lazy" src="' + T.esc(w.image) + '">' : '') + '<span><b>' + T.esc(w.noms[0] || w.latin) + '</b><i>' + T.esc(w.latin) + '</i>' + (w.noms.length > 1 ? '<span class="item-au">Aussi appelée : ' + T.esc(w.noms.slice(1, 5).join(', ')) + '</span>' : '') + '</span></button>';
    }).join('');
  }
  function majWeb() {
    var q = T.searchState.q.trim(), a = document.getElementById('web-et'), b = document.getElementById('web-res'); if (!a || !b || !q) return;
    a.innerHTML = etapesNom(q, S.toutes(q, T.searchState.f)); b.innerHTML = webHtml(q);
  }
  S.lancerWeb = function () {
    var q = T.searchState.q.trim(); if (!q || !T.web || !T.web.ok()) return;
    WEB.q = q; WEB.etat = 'cours'; WEB.liste = []; majWeb();
    T.web.chercher(q).then(function (l) {
      if (l.length || !T.ia || !T.ia.prete()) return l;
      if (WEB.q === q) { WEB.etat = 'ia'; majWeb(); }
      return T.ia.quelNom(q).then(function (r) { if (!r.latin) return []; return T.web.parLatin(r.latin).catch(function () { return null; }).then(function (w) { var n = [r.plante].concat(Array.isArray(r.noms) ? r.noms.map(String) : []).filter(Boolean).slice(0, 8); return [w ? Object.assign({}, w, { noms: n.concat(w.noms) }) : { latin: r.latin, noms: n, texte: '', image: '', url: '' }]; }); }, function () { return []; });
    }).then(function (l) { if (WEB.q === q) { WEB.liste = l; WEB.etat = 'fini'; majWeb(); } }, function () { if (WEB.q === q) { WEB.etat = 'erreur'; majWeb(); } });
  };
  S.auto = function () {
    clearTimeout(WEB.minuteur);
    var q = T.searchState.q.trim(); if (q.length < 3 || WEB.q === q || !T.web || !T.web.ok()) return;
    WEB.minuteur = setTimeout(function () { var r = S.toutes(q, T.searchState.f); if (T.searchState.q.trim() === q && !(r.length && r[0].exact)) S.lancerWeb(); }, 900);
  };
  T.act.webgo = function () { S.lancerWeb(); };
  T.act.webouvre = function (el) { var w = WEB.liste[parseInt(el.getAttribute('data-i'), 10)]; if (!w) return; var p = T.catalogue.depuisWeb(w); if (p) location.hash = '#/plante/' + p.id; };
  S.resultsHtml = function () {
    var st = T.searchState, q = st.q.trim(), any = q || st.f.soleil || st.f.pot || st.f.interieur || st.f.facile || st.f.cat;
    var h = '';
    if (!any) {
      return '<p class="muted">Tapez un nom, même avec une faute, ou touchez un filtre. L\'application connaît ' + (T.catalogue ? T.catalogue.total : T.D.plantes.length) + ' plantes par leurs noms, dont ' + T.D.plantes.length + ' avec une fiche détaillée. Les autres sont cherchées sur internet.</p>';
    }
    var res = q ? S.toutes(q, st.f) : S.plants(q, st.f), sur = res.length > 0 && !!res[0].exact;
    if (q) h += '<div id="web-et">' + etapesNom(q, res) + '</div>';
    if (res.length) {
      h += '<p class="muted small">' + (sur ? 'Nom trouvé. ' : '') + res.length + ' plante' + (res.length > 1 ? 's' : '') + ' trouvée' + (res.length > 1 ? 's' : '') + ' dans l\'application</p>';
      h += res.slice(0, q ? 12 : 60).map(function (r) { return S.item(r.p); }).join('');
      if (res.length > (q ? 12 : 60)) h += '<p class="muted small">Affinez votre recherche pour voir les autres plantes.</p>';
    } else {
      var pr = q ? S.proches(q) : [];
      h += '<div class="notice">Aucune plante trouvée' + (q ? ' dans l\'application pour « ' + T.esc(q.slice(0, 40)) + ' »' : '') + '.' + (q ? '' : ' Retirez un filtre.') + '</div>';
      if (pr.length) h += '<h3>Vouliez-vous dire</h3>' + pr.map(S.item).join('');
    }
    if (q) h += '<div id="web-res">' + webHtml(q) + '</div>';
    if (q) {
      var ml = S.maladies(q), cl = S.conseils(q);
      if (ml.length) h += '<h3>Maladies et problèmes</h3>' + ml.map(function (m) { return '<a class="item" href="#/maladie/' + T.esc(m.id) + '"><b>' + T.esc(m.nom) + '</b><i>' + T.esc(m.resume) + '</i></a>'; }).join('');
      if (cl.length) h += '<h3>Conseils</h3>' + cl.map(function (c) { return '<a class="item" href="#/conseil/' + T.esc(c.id) + '"><b>' + T.esc(c.titre) + '</b><i>' + T.esc(T.THEMES[c.theme] || '') + '</i></a>'; }).join('');
      /* Silence, ça pousse ! : titres des vidéos déjà en mémoire et mes notes (marche sans connexion) */
      if (T.silence && T.silence.rechercheHtml) { try { h += T.silence.rechercheHtml(q); } catch (e) { /* la recherche des plantes reste complète */ } }
    }
    return h;
  };
  function chip(act, key, val, label, on) { return '<button class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" data-key="' + key + '" data-val="' + T.esc(val) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + T.esc(label) + '</button>'; }
  S.filtersHtml = function () {
    var f = T.searchState.f, h = '<div class="chips" role="group" aria-label="Filtres">';
    h += chip('filter', 'soleil', 'plein_soleil', 'Plein soleil', f.soleil === 'plein_soleil');
    h += chip('filter', 'soleil', 'mi_ombre', 'Mi-ombre', f.soleil === 'mi_ombre');
    h += chip('filter', 'soleil', 'ombre', 'Ombre', f.soleil === 'ombre');
    h += chip('filter', 'pot', '1', 'En pot', f.pot);
    h += chip('filter', 'interieur', '1', 'Intérieur', f.interieur);
    h += chip('filter', 'facile', '1', 'Facile', f.facile);
    h += '</div><div class="chips" role="group" aria-label="Catégories">';
    Object.keys(T.CAT).forEach(function (k) { h += chip('filter', 'cat', k, T.CAT[k], f.cat === k); });
    return h + '</div>';
  };

  /* ---------- Écran « Trouver » ---------- */
  T.route(/^\/trouver$/, 'trouver', function () {
    var h = '<div class="card"><label class="lbl" for="q" style="margin-top:0">Chercher une plante</label>' +
      '<input id="q" class="field" type="search" inputmode="search" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="80" placeholder="Nom, fleur, légume…" value="' + T.esc(T.searchState.q) + '" data-input="search">' +
      '</div>' + (T.searchState.q.trim() ? '<div id="results">' + S.resultsHtml() + '</div>' : '') +
      '<div class="card" id="filtres-c"><label class="lbl" style="margin-top:0">Ou choisir avec des filtres</label><div id="filters">' + S.filtersHtml() + '</div></div>' + (T.searchState.q.trim() ? '' : '<div id="results">' + S.resultsHtml() + '</div>') +
      '<h2>Autres façons de trouver</h2><div class="big-grid">' +
      '<a class="big tint" href="#/catalogue"><b>Toutes les plantes</b><span>' + T.catalogue.total + ' plantes, de la maison au jardin</span></a>' +
      '<a class="big tint" href="#/photo"><b>Reconnaître une plante</b><span>Avec une photo ou en répondant à quelques questions</span></a>' +
      '<a class="big tint" href="#/maladie"><b>Ma plante est malade</b><span>Photo et symptômes : cause et solution</span></a>' +
      '<a class="big" href="#/maladies"><b>Liste des maladies</b><span>Insectes, champignons, manques</span></a>' +
      '<a class="big" href="#/pots"><b>Où placer ma plante ?</b><span>Soleil ou ombre dans la cour</span></a></div>';
    return { title: 'Trouver', html: h, after: S.auto };
  }, true);
  T.input.search = function (el) {
    T.searchState.q = el.value; var r = document.getElementById('results'); if (r) { r.innerHTML = S.resultsHtml(); var c = document.getElementById('filtres-c'); if (c && c.parentNode) { if (el.value.trim()) c.parentNode.insertBefore(r, c); else c.parentNode.insertBefore(r, c.nextSibling); } } S.auto();
  };
  T.act.filter = function (el) {
    var f = T.searchState.f, k = el.getAttribute('data-key'), v = el.getAttribute('data-val');
    if (k === 'pot' || k === 'interieur' || k === 'facile') f[k] = !f[k]; else f[k] = (f[k] === v) ? '' : v;
    var a = document.getElementById('filters'), r = document.getElementById('results');
    if (a) a.innerHTML = S.filtersHtml(); if (r) r.innerHTML = S.resultsHtml();
  };
  T.act.searchfor = function (el) {
    T.searchState.q = el.getAttribute('data-q') || ''; T.searchState.f = { soleil: '', pot: false, interieur: false, facile: false, cat: '' };
    if (location.hash === '#/trouver') T.render(); else location.hash = '#/trouver';
  };

  /* ---------- Fiche d'une plante ---------- */
  function calRow(label, arr) {
    if (!arr || !arr.length) return '';
    return '<div class="legend-row">' + T.esc(label) + ' : <span class="muted">' + T.esc(T.monthsText(arr)) + '</span></div>' + T.months12(arr);
  }
  S.speech = function (p) {
    var z = T.pots ? T.pots.zoneFor(p) : null;
    return p.nom + '. ' + p.description + ' Lumière : ' + p.heuresSoleil + '. ' + (z ? 'Meilleure place : ' + z.nom + '. ' : '') + 'Arrosage : ' + p.arrosage.conseil + ' Conseils : ' + T.plain(p.conseils);
  };
  T.fichePlus = T.fichePlus || [];
  /* L'essentiel en quatre lignes : quoi faire avec cette plante, sans rien déplier */
  function essentiel(p) {
    var m = T.monthNow(), R = T.region, l = [], qd = [['semis', 'semer'], ['plantation', 'planter'], ['taille', 'tailler'], ['recolte', 'récolter']].filter(function (k) { return (R ? R.monthsFor(p, k[0]) : (p[k[0]] || [])).indexOf(m) >= 0; }).map(function (k) { return k[1]; });
    l.push('<b>Eau :</b> ' + T.esc(p.arrosage.conseil)); if (p.soleilIdeal) l.push('<b>Lumière :</b> ' + T.esc(p.heuresSoleil) + (p.interieur && !p.exterieur ? ', à l\'intérieur' : '') + '.');
    l.push('<b>Froid :</b> ' + T.esc(p.rusticite)); var sa = T.catalogue.saisons(p); sa = sa && sa[T.catalogue.saison()]; if (sa) l.push('<b>À quoi elle ressemble en ce moment :</b> ' + T.esc(sa) + '.'); if (qd.length) l.push('<b>Ce mois-ci :</b> c\'est le moment de ' + qd.join(' et de ') + '.');
    return '<div class="essentiel"><h3>Que faire avec elle</h3><ul>' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
  }
  function nomsHtml(p) { var n = T.catalogue ? T.catalogue.noms(p).slice(1, 13) : []; return n.length ? '<p class="small"><b>Ses autres noms :</b> ' + T.esc(n.join(', ')) + '</p>' : ''; }
  function procheHtml(p) { var f = T.catalogue.proche(p.latin); return f ? '<a class="btn block" style="margin:.5rem 0" href="#/plante/' + T.esc(f.id) + '">Fiche détaillée d\'une plante cousine : ' + T.esc(f.nom) + '</a>' : ''; }
  /* Tout ce qui peut lui arriver, rangé par famille : maladies, insectes, carences, eau et lumière */
  var FAM = [['Maladies', /^(champignon|bacterie_virus)$/], ['Insectes et ravageurs', /^insecte$/], ['Carences : ce qui lui manque', /^carence$/], ['Eau, lumière, terre et culture', /./]];
  function soucis(p) {
    var g = {}, l = (p.problemes || []).map(T.maladie).filter(Boolean), h = '';
    var car = T.D.maladies.filter(function (d) { return d.type === 'carence' && l.indexOf(d) < 0; }), sauvage = p.simple && /^[OS]?$/.test(p.type || '');
    l.forEach(function (d) { for (var i = 0; i < FAM.length; i++) if (FAM[i][1].test(d.type)) { (g[i] = g[i] || []).push(d); break; } });
    FAM.forEach(function (f, i) {
      var x = g[i] || [];
      if (x.length) h += '<h4 class="fam">' + f[0] + '</h4>' + x.map(lien).join('');
      if (i === 2 && car.length && !sauvage) h += (x.length ? '' : '<h4 class="fam">' + f[0] + '</h4>') + '<p class="small muted">Possibles chez toutes les plantes : comparez avec les feuilles.</p><div class="chips">' + car.map(function (d) { return '<a class="chip" href="#/maladie/' + T.esc(d.id) + '">' + T.esc(d.nom) + '</a>'; }).join('') + '</div>';
    });
    return h;
  }
  function lien(d) { return '<a class="item" href="#/maladie/' + T.esc(d.id) + '"><b>' + T.esc(d.nom) + '</b><i>' + T.esc(d.resume) + '</i></a>'; }
  T.route(/^\/plante\/([^/]+)$/, 'trouver', function (m) {
    var p = T.plante(decodeURIComponent(m[1]));
    if (!p) return { title: 'Plante', html: '<div class="notice warn">Cette fiche n\'existe pas. <a href="#/trouver">Retour à la recherche</a></div>' };
    var z = T.pots ? T.pots.zoneFor(p) : null, h = '';
    h += '<div class="card"><h2>' + T.esc(p.nom) + '</h2><p class="muted"><i>' + T.esc(p.latin) + '</i></p>' + nomsHtml(p) + '<p>' + T.esc(p.description) + '</p>' + tagsFor(p, true) + (p.simple && T.catalogue.detail(p) ? (p.toxique.chatChien ? '' : '<div class="notice small">Aucun danger connu, mais ce n\'est pas vérifié : par prudence, n\'en mangez pas et éloignez enfants et animaux.</div>') + procheHtml(p) : p.simple ? '<div class="notice small">Conseils donnés pour ce type de plante : <b>' + T.esc(p.typeNom.toLowerCase()) + '</b>. ' + (p.toxique.chatChien ? '' : 'Sa toxicité n\'est pas vérifiée dans l\'application : par prudence, n\'en mangez pas et éloignez enfants et animaux.') + '</div>' + procheHtml(p) : '') +
      essentiel(p) + '<div class="row">' + T.voice.button(S.speech(p), 'Écouter la fiche') + '<button class="btn primary" data-act="addpot" data-id="' + T.esc(p.id) + '">Ajouter à mes pots</button></div><div class="row" style="margin-top:.5rem"><a class="btn grow" href="#/maladie?plante=' + T.esc(p.id) + '">Elle est malade</a><button class="btn grow" data-act="fdemande" data-id="' + T.esc(p.id) + '">Demander à Feuille</button></div></div>';
    if (p.toxique && p.toxique.chatChien) h += '<div class="notice bad"><b>Attention : ' + (p.simple ? (p.toxique.grave ? 'très toxique, elle peut tuer.' : (p.toxique.leger ? 'irritante, ou un peu toxique.' : 'toxique.')) : 'toxique pour les chats et les chiens.') + '</b> ' + T.esc(p.toxique.note || '') + '</div>';
    h += '<div class="card"><h3>Où la placer</h3><dl class="kv"><dt>Lumière</dt><dd>' + T.esc(p.heuresSoleil) + '</dd>' +
      '<dt>Expositions</dt><dd>' + (!(p.soleil || []).length ? 'Non précisé' : '') + (p.soleil || []).map(function (s) { return T.esc(T.SOLEIL[s] || s); }).join(', ') + '</dd>' +
      (z ? '<dt>Meilleure place</dt><dd>' + T.esc(z.nom) + '</dd>' : '') +
      '<dt>En pot</dt><dd>' + (p.pot && p.pot.possible ? (p.pot.volumeLitres ? 'Oui, pot d\'environ ' + T.esc(p.pot.volumeLitres) + ' litres. ' : 'Oui. ') + T.esc(p.pot.conseil) : 'Mieux vaut la pleine terre. ' + T.esc((p.pot && p.pot.conseil) || '')) + '</dd>' +
      '<dt>Dedans / dehors</dt><dd>' + (p.interieur ? 'Intérieur' : '') + (p.interieur && p.exterieur ? ' et ' : '') + (p.exterieur ? 'extérieur' : '') + (p.interieur || p.exterieur ? '' : 'Non précisé') + '</dd></dl></div>';
    h += '<div class="card"><h3>Arrosage et terre</h3><div class="tags"><span class="tag">' + T.esc(T.ARROS[p.arrosage.frequence] || '') + '</span></div><p>' + T.esc(p.arrosage.conseil) + '</p><p><b>Terre :</b> ' + T.esc(p.sol) + '</p></div>';
    var cal = calRow('Semis', p.semis) + calRow('Plantation', p.plantation) + calRow('Floraison', p.floraison) + calRow('Récolte', p.recolte) + calRow('Taille', p.taille);
    if (cal) h += '<div class="card"><h3>Calendrier</h3>' + cal + '</div>';
    h += '<div class="card"><h3>Conseils</h3><ul>' + T.list(p.conseils) + '</ul></div>';
    h += '<div class="card"><h3>Froid et hiver</h3><p><b>Résistance :</b> ' + T.esc(p.rusticite) + '</p><p>' + T.esc(p.hivernage) + '</p></div>';
    (T.fichePlus || []).forEach(function (f) { try { var x = f(p); if (x) h += x; } catch (e) {} });
    if ((p.amies || []).length || (p.ennemies || []).length) {
      h += '<div class="card"><h3>Bons et mauvais voisins</h3>';
      if (p.amies.length) h += '<p class="muted small">À côté de :</p><div class="chips">' + p.amies.map(function (n) { return '<button class="chip" data-act="searchfor" data-q="' + T.esc(n) + '">' + T.esc(n) + '</button>'; }).join('') + '</div>';
      if (p.ennemies.length) h += '<p class="muted small">À éviter à côté :</p><div class="tags">' + p.ennemies.map(function (n) { return '<span class="tag warn">' + T.esc(n) + '</span>'; }).join('') + '</div>';
      h += '</div>';
    }
    var pb = (p.problemes || []).map(T.maladie).filter(Boolean);
    if (pb.length) h += '<div class="card"><h3>Maladies, insectes et carences</h3>' + soucis(p) + '<a class="btn primary block" href="#/maladie?plante=' + T.esc(p.id) + '">Elle est malade : trouver la cause</a></div>';
    return { title: p.nom, html: h, after: function () { foldCards(p.id); if (T.web) T.web.remplirFiche(p); } };
  });

  /* Fiche allégée : seules l'identité et « Où la placer » sont ouvertes ; les autres cartes se déplient au toucher. */
  var FOLD = {};
  function foldKey(pid, i) { return pid + '|' + i; }
  function foldCards(pid) {
    var view = document.getElementById('view'); if (!view) return;
    var cards = view.querySelectorAll(':scope > .card'), n = 0;
    Array.prototype.forEach.call(cards, function (c, i) {
      var hd = c.firstElementChild;
      if (i < 2 || !hd || !/^H[23]$/.test(hd.tagName) || c.querySelector('[data-act="foldtoggle"]') || c.querySelector('.as-badge')) return;
      var key = foldKey(pid, hd.textContent), open = !!FOLD[key], body = document.createElement('div');
      body.className = 'fold-body'; body.hidden = !open;
      while (hd.nextSibling) body.appendChild(hd.nextSibling);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'fold-head'; b.setAttribute('data-act', 'foldtoggle'); b.setAttribute('data-key', key); b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.innerHTML = '<span>' + T.esc(hd.textContent) + '</span><svg class="fold-ch" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      c.replaceChild(b, hd); c.appendChild(body); c.classList.add('fold');
      if (open) c.classList.add('open');
      n++;
    });
    if (n > 1 && !view.querySelector('[data-act="foldall"]')) {
      var first = cards[1]; if (first && first.parentNode) { var r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<button class="btn grow" data-act="foldall" data-open="1">Tout déplier</button><button class="btn grow" data-act="foldall" data-open="0">Tout replier</button>'; first.parentNode.insertBefore(r, first.nextSibling); }
    }
  }
  function setFold(c, open) {
    var b = c.querySelector('.fold-head'), body = c.querySelector('.fold-body'); if (!b || !body) return;
    body.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false'); c.classList.toggle('open', open); FOLD[b.getAttribute('data-key')] = open;
  }
  T.act.foldtoggle = function (el) { var c = el.closest('.card'); if (c) setFold(c, el.getAttribute('aria-expanded') !== 'true'); };
  T.act.foldall = function (el) { var o = el.getAttribute('data-open') === '1'; Array.prototype.forEach.call(document.querySelectorAll('#view .card.fold'), function (c) { setFold(c, o); }); };
})();
