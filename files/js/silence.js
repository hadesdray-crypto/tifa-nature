/* Tifa Nature - section « Silence, ça pousse ! » (section non officielle, faite par un fan).
   Routes : #/silence, #/silence/videos, #/silence/v/ID, #/silence/mes[/listes|notes|tel|vues], #/silence/mes/liste/ID,
            #/silence/revoir, #/silence/emission, #/silence/liens, #/silence/enfants, #/silence/emissions (vidéos France.tv).
   Données : T.store.s.silence = { cache, fav[], listes[] (dont « Mon programme », id « programme »), notes[], hist[], dl{}, pos{}, meta{},
            known{} (vidéos déjà connues), nouv[] (nouvelles pas encore vues), fini{}, plantes{} (plantes ajoutées à la main par vidéo),
            ftv{ enfants|emissions: { t, videos[] } } (listes France.tv gardées ; favoris/historique/position de ces vidéos : clé « ftv:ID » dans fav, hist, pos, fini, meta),
            reglage{ garder: 'jamais'|'2sem'|'mois', qualite: '360'|'720' }, nouvAt } (tout reste sur le téléphone).
   Plugin natif « Silence » (écrit à part) : chaine({page}) -> {videos,suite} ; flux({id}) -> {url,titre,description,duree} ;
     telecharger({id,qualite}) -> {chemin,taille} avec l'événement « progression » {id,pourcent} ; supprimer({id}) ; liste() ;
     francetv({rubrique:'enfants'|'emissions'}) -> {videos:[{id,page,titre,sousTitre,image,date,duree,domaine}]} ; lire({ftv:true,id,domaine,page,titre,position}) -> {position,fini} ;
     capacites() -> {lecteur,hd} ; lire({id,titre,position,qualite,chemin?}) -> {position,fini} (lecteur plein écran natif).
   Sans le plugin, tout continue de marcher : flux RSS officiel, puis liste gardée en mémoire ; lecteur YouTube officiel.
   Avec ou sans connexion : tout passe par T.net (aucune demande réseau en mode hors connexion choisi). */
(function () {
  'use strict';
  var T = window.T, S = T.silence = {}, esc = T.esc;

  var PROG = 'programme';
  var CHAINE = 'UClDjpetF1cOldIxuwyeOF5A';
  var URL_RSS = 'https://www.youtube.com/feeds/videos.xml?channel_id=' + CHAINE;
  var URL_CHAINE = 'https://www.youtube.com/channel/' + CHAINE;
  var URL_FRANCETV = 'https://www.france.tv/france-5/silence-ca-pousse/';
  var URL_LUMNI = 'https://www.lumni.fr/';
  var PAGE = 12;

  function $(id) { return document.getElementById(id); }
  function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) : s; }
  function validId(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{6,20}$/.test(id); }
  /* Vidéos France.tv : clé « ftv: » + identifiant long (36 caractères). Elles vivent dans favoris, historique, positions et mémoire des titres. */
  function validFtvId(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id); }
  function validKey(id) { return validId(id) || (typeof id === 'string' && /^ftv:[A-Za-z0-9_-]{8,64}$/.test(id)); }
  function isFtv(id) { return typeof id === 'string' && id.indexOf('ftv:') === 0; }
  function okUrl(u) { u = String(u == null ? '' : u); return /^https:\/\//i.test(u) && u.length <= 600 ? u : ''; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- Données ---------- */
  var cleanedFor = null;
  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function sanitize(o) {
    var seen = {};
    o.fav = o.fav.filter(function (id) { if (!validKey(id) || seen[id]) return false; seen[id] = 1; return true; });
    o.listes = o.listes.filter(function (l) { return isObj(l) && typeof l.id === 'string' && l.id && typeof l.nom === 'string' && l.nom.trim(); }).map(function (l) {
      var sn = {}; return { id: clip(l.id, 40), nom: clip(l.nom, 40), ids: (Array.isArray(l.ids) ? l.ids : []).filter(function (id) { if (!validId(id) || sn[id]) return false; sn[id] = 1; return true; }) };
    });
    o.notes = o.notes.filter(function (n) { return isObj(n) && typeof n.id === 'string' && n.id && validId(n.vid) && typeof n.texte === 'string' && n.texte.trim(); }).map(function (n) {
      return { id: clip(n.id, 40), vid: n.vid, t: +n.t || Date.now(), texte: clip(n.texte, 2000) };
    });
    var sh = {};
    o.hist = o.hist.filter(function (h) { if (!isObj(h) || !validKey(h.id) || sh[h.id]) return false; sh[h.id] = 1; return true; }).map(function (h) { return { id: h.id, t: +h.t || 0 }; }).slice(0, 200);
    Object.keys(o.dl).forEach(function (k) { var d = o.dl[k]; if (!validId(k) || !isObj(d) || typeof d.chemin !== 'string' || !d.chemin) delete o.dl[k]; });
    Object.keys(o.pos).forEach(function (k) { if (!validKey(k) || !(+o.pos[k] > 0)) delete o.pos[k]; else o.pos[k] = Math.floor(+o.pos[k]); });
    Object.keys(o.meta).forEach(function (k) { if (!validKey(k) || !isObj(o.meta[k])) delete o.meta[k]; });
    var sn2 = {}; o.nouv = o.nouv.filter(function (id) { if (!validId(id) || sn2[id]) return false; sn2[id] = 1; return true; }).slice(0, 50);
    var kk = Object.keys(o.known).filter(validId); if (kk.length > 400) kk = kk.slice(kk.length - 400);
    o.known = {}; kk.forEach(function (k) { o.known[k] = 1; });
    Object.keys(o.fini).forEach(function (k) { if (!validKey(k) || !(+o.fini[k] > 0)) delete o.fini[k]; else o.fini[k] = +o.fini[k]; });
    Object.keys(o.plantes).forEach(function (k) {
      var a = o.plantes[k]; if (!validId(k) || !Array.isArray(a)) { delete o.plantes[k]; return; }
      var s3 = {}; o.plantes[k] = a.filter(function (x) { if (typeof x !== 'string' || !x || x.length > 60 || s3[x]) return false; s3[x] = 1; return true; }).slice(0, 30);
      if (!o.plantes[k].length) delete o.plantes[k];
    });
    Object.keys(o.ftv).forEach(function (k) {
      var c = o.ftv[k];
      if (!RUB[k] || !isObj(c) || !Array.isArray(c.videos)) { delete o.ftv[k]; return; }
      c.videos = cleanFtv(c.videos).slice(0, 200); c.t = +c.t || 0;
    });
    if (GARDER.indexOf(o.reglage.garder) < 0) o.reglage.garder = 'mois';
    if (o.reglage.qualite !== '720') o.reglage.qualite = '360';
  }
  var GARDER = ['jamais', '2sem', 'mois'];
  function st() {
    var s = T.store.s, o = s.silence;
    if (!isObj(o)) o = s.silence = {};
    ['fav', 'listes', 'notes', 'hist', 'nouv'].forEach(function (k) { if (!Array.isArray(o[k])) o[k] = []; });
    ['dl', 'pos', 'meta', 'known', 'fini', 'plantes', 'reglage', 'ftv'].forEach(function (k) { if (!isObj(o[k])) o[k] = {}; });
    if (!isObj(o.cache) || !Array.isArray(o.cache.videos)) o.cache = null;
    if (cleanedFor !== o) { sanitize(o); cleanedFor = o; }
    /* « Mon programme » : liste spéciale, toujours là, jamais supprimable */
    var pr = null; for (var q = 0; q < o.listes.length; q++) if (o.listes[q].id === PROG) { pr = o.listes[q]; break; }
    if (!pr) o.listes.unshift({ id: PROG, nom: 'Mon programme', ids: [] }); else if (pr.nom !== 'Mon programme') pr.nom = 'Mon programme';
    return o;
  }
  var saveT = null;
  function flushSave() {
    if (saveT) { clearTimeout(saveT); saveT = null; }
    try { T.storageError = false; T.store.save(); if (T.storageError) { T.storageError = false; T.toast('La mémoire du téléphone est pleine : vos changements ne sont pas gardés.', 5000); } } catch (e) {}
  }
  function scheduleSave() { if (saveT) clearTimeout(saveT); saveT = setTimeout(flushSave, 400); }
  var save = flushSave;
  /* à la fermeture : on n'écrit que s'il reste un enregistrement en attente (on ne réécrit jamais tout pour rien) */
  window.addEventListener('pagehide', function () { if (saveT) flushSave(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && saveT) flushSave(); });

  /* ---------- Dates, durées, tailles ---------- */
  function normDate(d) {
    if (d == null || d === '') return '';
    var t = typeof d === 'number' ? d : Date.parse(String(d));
    return isNaN(t) ? '' : new Date(t).toISOString();
  }
  function fmtDate(iso) {
    var t = typeof iso === 'number' ? iso : Date.parse(iso || ''); if (isNaN(t)) return '';
    var d = new Date(t); return d.getDate() + ' ' + T.MOIS[d.getMonth()].toLowerCase() + ' ' + d.getFullYear();
  }
  function toSec(d) {
    if (d == null || d === '') return null;
    if (typeof d === 'number') return isFinite(d) && d >= 0 ? Math.round(d) : null;
    var s = String(d).trim(), m;
    if (/^\d+$/.test(s)) return parseInt(s, 10);
    if ((m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(s))) return (parseInt(m[1] || '0', 10) * 3600) + parseInt(m[2], 10) * 60 + parseInt(m[3], 10);
    if ((m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(s))) return parseInt(m[1] || '0', 10) * 3600 + parseInt(m[2] || '0', 10) * 60 + parseInt(m[3] || '0', 10);
    return null;
  }
  function fmtDur(sec) {
    if (sec == null || !isFinite(sec) || sec < 0) return '';
    sec = Math.round(sec); var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h) return h + ' h ' + pad2(m) + ' min' + (s ? ' ' + pad2(s) : '');
    if (m) return m + ' min' + (s ? ' ' + pad2(s) : '');
    return s + ' s';
  }
  function fmtSize(b) {
    b = +b || 0;
    if (b >= 1073741824) return (b / 1073741824).toFixed(1).replace('.', ',') + ' Go';
    if (b >= 1048576) return Math.round(b / 1048576) + ' Mo';
    if (b >= 1024) return Math.round(b / 1024) + ' Ko';
    return b + ' o';
  }

  /* ---------- Plugin natif ---------- */
  S.plugin = function () {
    try {
      var f = window.__TIFA_FAKE_NATIVE && window.__TIFA_FAKE_NATIVE.Silence; if (f) return f;
      var c = window.Capacitor; return (c && c.Plugins && c.Plugins.Silence) || null;
    } catch (e) { return null; }
  };
  S.natif = function () { var P = S.plugin(); return !!(P && (typeof P.chaine === 'function' || typeof P.flux === 'function' || typeof P.telecharger === 'function')); };
  function has(m) { var P = S.plugin(); return !!(P && typeof P[m] === 'function'); }
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error('délai')); }, ms);
      Promise.resolve(p).then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }
  function call(m, arg, ms) { return withTimeout(Promise.resolve().then(function () { return S.plugin()[m](arg); }), ms || 25000); }
  function isOffline() { try { return T.net ? !T.net.ok() : (navigator.onLine === false || (T.native && T.native.online === false)); } catch (e) { return false; } }
  function netOk() { return !isOffline(); }
  function fileSrc(p) { try { var c = window.Capacitor; return c && typeof c.convertFileSrc === 'function' ? c.convertFileSrc(p) : p; } catch (e) { return p; } }

  /* ---------- Liste des vidéos : plugin, puis flux officiel, puis mémoire ---------- */
  function cleanList(arr) {
    var out = [], seen = {};
    (Array.isArray(arr) ? arr : []).forEach(function (x) {
      if (!x || !validId(x.id) || seen[x.id]) return; seen[x.id] = 1;
      out.push({ id: x.id, titre: clip(String(x.titre || '').replace(/\s+/g, ' ').trim() || 'Sans titre', 200), date: normDate(x.date), duree: toSec(x.duree), description: clip(x.description || '', 1500) });
    });
    return out;
  }
  function txt(e, tag) { var n = e.getElementsByTagName(tag)[0]; return n ? n.textContent : ''; }
  function parseRss(xml) {
    var doc = new DOMParser().parseFromString(String(xml), 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('flux illisible');
    var es = doc.getElementsByTagName('entry'), out = [], i;
    for (i = 0; i < es.length; i++) out.push({ id: txt(es[i], 'yt:videoId'), titre: txt(es[i], 'title'), date: txt(es[i], 'published'), description: txt(es[i], 'media:description') });
    out = cleanList(out);
    if (!out.length) throw new Error('flux vide');
    return out;
  }
  function viaNatif(token) {
    if (!has('chaine')) return Promise.reject(new Error('pas de plugin'));
    return call('chaine', { page: token == null ? 1 : token }, 25000).then(function (r) {
      if (!r || !Array.isArray(r.videos)) throw new Error('réponse inattendue');
      var l = cleanList(r.videos); if (!l.length && token == null) throw new Error('liste vide');
      return { videos: l, suite: (r.suite === 0 || r.suite) ? r.suite : null, source: 'natif' };
    });
  }
  function viaRss() {
    if (isOffline() || typeof fetch !== 'function') return Promise.reject(new Error('hors connexion'));
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
    return fetch(URL_RSS, { cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined }).then(function (x) {
      if (!x.ok) throw new Error('http ' + x.status); return x.text();
    }).then(function (t) { clearTimeout(to); return { videos: parseRss(t), suite: null, source: 'rss' }; }, function (e) { clearTimeout(to); throw e; });
  }
  function viaCache() {
    var c = st().cache;
    if (c && c.videos.length) return Promise.resolve({ videos: cleanList(c.videos), suite: null, source: 'cache', t: c.t || 0 });
    return Promise.reject(new Error('aucune liste gardée'));
  }
  function keep(r, token) {
    var o = st(), vids = r.videos.map(function (v) { return { id: v.id, titre: v.titre, date: v.date, duree: v.duree, description: clip(v.description, 300) }; });
    if (token != null && o.cache) { var have = {}; o.cache.videos.forEach(function (v) { have[v.id] = 1; }); vids.forEach(function (v) { if (!have[v.id]) o.cache.videos.push(v); }); o.cache.videos = o.cache.videos.slice(0, 150); o.cache.t = Date.now(); }
    else o.cache = { t: Date.now(), videos: vids.slice(0, 150) };
    vids.forEach(function (v) { o.known[v.id] = 1; });
    scheduleSave();
  }
  /* Nouveautés : on compare la liste reçue à ce qui était déjà connu (avant de la garder). Rend les identifiants nouveaux. */
  function detect(videos) {
    var o = st(), before = {}, first;
    if (o.cache) o.cache.videos.forEach(function (v) { before[v.id] = 1; });
    Object.keys(o.known).forEach(function (k) { before[k] = 1; });
    first = !Object.keys(before).length;
    var fresh = first ? [] : videos.filter(function (v) { return !before[v.id]; }).map(function (v) { return v.id; });
    fresh.forEach(function (id) { if (o.nouv.indexOf(id) < 0) o.nouv.unshift(id); }); if (o.nouv.length > 50) o.nouv.length = 50;
    o.nouvAt = Date.now(); scheduleSave();
    return fresh;
  }
  /* S.liste({suite}) -> Promise { videos, suite, source: 'natif'|'rss'|'cache', t } */
  S.liste = function (opts) {
    var token = opts && opts.suite != null ? opts.suite : null;
    if (token != null) return viaNatif(token).then(function (r) { keep(r, token); return r; });
    if (isOffline()) return viaCache();    /* hors connexion (réelle ou choisie) : aucune demande réseau */
    return viaNatif(null).catch(function () { return viaRss(); }).then(function (r) { r.nouvelles = detect(r.videos); keep(r, null); return r; }, function () { return viaCache(); });
  };

  /* ---------- Mémoire des titres (pour les listes et notes hors connexion) ---------- */
  function remember(v) {
    if (!v || !validId(v.id)) return;
    var m = st().meta, old = m[v.id] || {};
    m[v.id] = { titre: clip(v.titre || old.titre || '', 200), date: normDate(v.date) || old.date || '', duree: toSec(v.duree) != null ? toSec(v.duree) : (old.duree != null ? old.duree : null) };
  }
  var VL = { videos: [], suite: null, source: '', t: 0, loaded: false, loading: false, failed: false, at: 0, shown: PAGE, q: '', sort: 'recent' };
  function findVideo(id) {
    var i, o = st(), pools = [VL.videos, o.cache ? o.cache.videos : []];
    for (var p = 0; p < pools.length; p++) for (i = 0; i < pools[p].length; i++) if (pools[p][i].id === id) return pools[p][i];
    if (o.meta[id]) return { id: id, titre: o.meta[id].titre || '', date: o.meta[id].date || '', duree: o.meta[id].duree, description: '' };
    return null;
  }
  function vidOf(id) {
    if (isFtv(id)) return ftvOf(id);
    var v = findVideo(id) || { id: id };
    return { id: id, titre: v.titre || 'Vidéo sans titre', date: v.date || '', duree: v.duree == null ? null : v.duree, description: v.description || DESC[id] || '' };
  }

  /* ---------- Rangées de vidéos ---------- */
  function rowHtml(v, sub) {
    var meta = [fmtDate(v.date), fmtDur(v.duree)].filter(Boolean).join(' · '), o = st(), dl = o.dl[v.id], nw = o.nouv.indexOf(v.id) >= 0, fi = !!o.fini[v.id];
    /* sans connexion (réelle ou choisie), aucune image n'est demandée : un cadre de texte la remplace */
    var th = netOk() ? '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/mqdefault.jpg" alt="" loading="lazy" width="320" height="180">' : '<span class="sl-thx">Image : connexion nécessaire</span>';
    return '<a class="item sl-row" href="#/silence/v/' + esc(v.id) + '"><span class="sl-th" data-needs-net="1">' + th + '</span>' +
      '<span class="sl-tx"><b>' + esc(v.titre) + '</b>' + (meta ? '<i>' + esc(meta) + '</i>' : '') + (sub ? '<i class="sl-sub">' + esc(sub) + '</i>' : '') + (nw ? '<span class="tag warn sl-nw">Nouveau</span> ' : '') + (fi ? '<span class="tag">Déjà vue</span> ' : '') + (dl ? '<span class="tag ok">Sur le téléphone</span>' : '') + '</span></a>';
  }
  function byDateDesc(a, b) { var x = Date.parse(a.date), y = Date.parse(b.date); if (isNaN(x) && isNaN(y)) return 0; if (isNaN(x)) return 1; if (isNaN(y)) return -1; return y - x; }
  function byName(a, b) { var x = T.norm(a.titre), y = T.norm(b.titre); return x < y ? -1 : (x > y ? 1 : 0); }
  function sortList(arr, mode) {
    var l = arr.map(function (v, i) { return { v: v, i: i }; });
    l.sort(function (a, b) {
      var r = 0;
      if (mode === 'recent' || mode === 'date') r = byDateDesc(a.v, b.v);
      else if (mode === 'ancien') r = -byDateDesc(a.v, b.v);
      else if (mode === 'nom') r = byName(a.v, b.v);
      else if (mode === 'court' || mode === 'long') {
        var x = a.v.duree, y = b.v.duree, nx = x == null, ny = y == null;
        r = nx && ny ? 0 : (nx ? 1 : (ny ? -1 : (mode === 'court' ? x - y : y - x)));
      }
      return r || (a.i - b.i);
    });
    return l.map(function (x) { return x.v; });
  }
  function chipsSort(act, cur, items) {
    return '<div class="chips" role="group" aria-label="Tri">' + items.map(function (i) { return '<button type="button" class="chip' + (cur === i[0] ? ' on' : '') + '" data-act="' + act + '" data-v="' + i[0] + '" aria-pressed="' + (cur === i[0]) + '">' + esc(i[1]) + '</button>'; }).join('') + '</div>';
  }

  /* ---------- Liens externes (comme le reste de l'appli) ---------- */
  function ext(href, label, cls) { return '<a class="' + (cls || 'btn block') + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" data-act="slopen">' + label + '</a>'; }
  T.act.slopen = function (el, e) {
    if (isOffline()) { if (e && e.preventDefault) e.preventDefault(); T.toast(T.net ? T.net.raison() : 'Il faut internet pour ouvrir ce site.', 3200); return; }
    try {
      var cap = window.Capacitor, B = cap && cap.Plugins && cap.Plugins.Browser;
      if (B && typeof B.open === 'function') { if (e && e.preventDefault) e.preventDefault(); B.open({ url: el.getAttribute('href') }); }
    } catch (x) { /* le lien normal prend le relais */ }
  };

  /* =================================================================
     Accueil de la section
     ================================================================= */
  T.route(/^\/silence$/, 'accueil', function () {
    var h = '<div class="hero"><h2>Silence, ça pousse !</h2><p>Vos vidéos de jardinage préférées, au même endroit.</p></div>';
    h += '<p class="sl-fan">Section non officielle, faite par un fan. L\'émission appartient à France Télévisions.</p>';
    h += '<div class="sl-menu">' +
      '<a class="big t8" href="#/silence/videos"><b>Les vidéos</b><span>Toutes les vidéos de la chaîne officielle</span>' + S.pastille() + '</a>' +
      '<a class="big t5" href="#/silence/enfants"><b>Pour les enfants</b><span>Silence, ça pousse junior : de courtes vidéos pour les 7-10 ans</span></a>' +
      '<a class="big t2" href="#/silence/emissions"><b>Les émissions complètes</b><span>Les émissions entières de France 5</span></a>' +
      '<a class="big t6" href="#/silence/mes"><b>Mes enregistrements</b><span>Favoris, listes, notes, vidéos sur le téléphone</span></a>' +
      '<a class="big t3" href="#/silence/revoir"><b>Revoir les émissions</b><span>Sur France.tv ou Lumni</span></a>' +
      '<a class="big t1" href="#/silence/emission"><b>L\'émission</b><span>Qui, quand, comment</span></a>' +
      '<a class="big t4" href="#/silence/liens"><b>Liens officiels</b><span>Chaîne, France.tv, Lumni</span></a></div>';
    return { title: 'Silence, ça pousse !', html: h };
  });

  /* =================================================================
     Les vidéos
     ================================================================= */
  function filtered() {
    var words = T.norm(VL.q).split(' ').filter(Boolean), l = VL.videos;
    if (words.length) l = l.filter(function (v) { var t = T.norm(v.titre); return words.every(function (w) { return t.indexOf(w) >= 0; }); });
    return sortList(l, VL.sort);
  }
  function drawList() {
    var box = $('sl-list'); if (!box) return;
    var h = '';
    var no = st().nouv.length;
    if (VL.source === 'cache' && VL.videos.length) h += '<div class="notice warn">Liste enregistrée le ' + esc(fmtDate(VL.t) || 'jour inconnu') + ' (' + (T.net && T.net.choisi() ? 'mode hors connexion' : 'pas de connexion') + ').</div>';
    if (no && VL.videos.length) h += '<div class="row sl-nbar"><span class="grow"><b>' + no + (no > 1 ? ' nouvelles vidéos' : ' nouvelle vidéo') + '</b></span><button class="btn" data-act="slvues">Marquer comme vues</button></div>';
    if (!VL.videos.length) {
      if (VL.loading) h += '<div class="spin-row">' + T.spin() + '</div>';
      else if (!netOk()) h += '<div class="card"><h3>La liste demande internet</h3><p>Aucune liste n\'est encore gardée sur ce téléphone. Vos favoris, vos listes, vos notes et les vidéos gardées restent disponibles dans « Mes enregistrements ».</p>' + T.net.btn('Réessayer', 'slretry', 'primary block', '', '') + '</div>';
      else h += '<div class="card"><h3>Les vidéos ne se chargent pas</h3><p>Vérifiez votre connexion, puis touchez « Réessayer ». Vous pouvez aussi voir la chaîne directement sur YouTube.</p><button class="btn primary block" data-act="slretry">Réessayer</button>' + ext(URL_CHAINE, 'Ouvrir la chaîne sur YouTube') + '</div>';
    } else {
      var list = filtered();
      if (VL.q.trim()) h += '<p class="small muted" role="status">' + list.length + (list.length > 1 ? ' vidéos trouvées' : ' vidéo trouvée') + '.' + (VL.suite ? ' La recherche porte sur les vidéos déjà chargées.' : '') + '</p>';
      if (!list.length) h += '<div class="card"><p>Aucune vidéo ne correspond à votre recherche.</p>' + (VL.suite ? '<p class="small muted">Touchez « Voir plus » pour charger d\'autres vidéos.</p>' : '') + '</div>';
      list.slice(0, VL.shown).forEach(function (v) { h += rowHtml(v); });
      if (VL.loading) h += '<div class="spin-row">' + T.spin() + '</div>';
      else if (list.length > VL.shown || VL.suite != null) h += '<button class="btn block" data-act="slmore">Voir plus</button>';
    }
    box.innerHTML = h;
  }
  function loadVideos(more) {
    if (VL.loading) return;
    if (!more && VL.loaded && Date.now() - VL.at < 120000) { drawList(); return; }
    VL.loading = true; drawList();
    S.liste({ suite: more ? VL.suite : null }).then(function (r) {
      if (more) { var have = {}; VL.videos.forEach(function (v) { have[v.id] = 1; }); r.videos.forEach(function (v) { if (!have[v.id]) VL.videos.push(v); }); }
      else { VL.videos = r.videos; VL.shown = PAGE; VL.source = r.source; VL.t = r.t || 0; }
      VL.suite = r.suite; VL.loaded = true; VL.at = Date.now(); VL.loading = false;
      if (!more && r.nouvelles && r.nouvelles.length) announce(r.nouvelles.length);
    }, function () {
      VL.loading = false; if (more) T.toast('Impossible de charger la suite. Réessayez plus tard.', 3200);
    }).then(drawList);
  }
  T.route(/^\/silence\/videos$/, 'accueil', function () {
    var h = '<div class="card"><label class="lbl" for="sl-q" style="margin-top:0">Chercher dans les titres</label><input id="sl-q" class="field" type="search" value="' + esc(VL.q) + '" placeholder="Un mot du titre" autocomplete="off" enterkeyhint="search" data-input="slq">' +
      '<label class="lbl">Trier</label>' + chipsSort('slsort', VL.sort, [['recent', 'Plus récentes'], ['ancien', 'Plus anciennes'], ['court', 'Plus courtes'], ['long', 'Plus longues']]) + '</div><div id="sl-list"></div>';
    return { title: 'Les vidéos', html: h, after: function () { loadVideos(false); } };
  });
  T.input.slq = function (el) { VL.q = el.value; VL.shown = PAGE; drawList(); };
  T.act.slsort = function (el) { var m = el.getAttribute('data-v'); VL.sort = (m === 'ancien' || m === 'court' || m === 'long') ? m : 'recent'; VL.shown = PAGE; T.render(true); };
  T.act.slvues = function () { st().nouv = []; save(); drawList(); T.toast('C\'est noté : plus aucune vidéo marquée « Nouveau ».', 2200, true); };
  T.act.slmore = function () {
    var n = filtered().length;
    if (n > VL.shown) { VL.shown += PAGE; drawList(); return; }
    if (VL.suite != null) { VL.shown += PAGE; loadVideos(true); }
  };
  T.act.slretry = function () { VL.loaded = false; loadVideos(false); };

  /* =================================================================
     Une vidéo
     ================================================================= */
  var CUR = { id: '', vid: null, frame: false }, PL = null, DL = {}, RG = null, seenDone = {}, DESC = {}, PRG = null;

  /* ---------- Capacités du lecteur natif (plein écran, qualité haute) ---------- */
  var CAPS = null, capsP = null;
  S.caps = function () {
    if (CAPS) return Promise.resolve(CAPS);
    if (!has('capacites')) return Promise.resolve({ lecteur: false, hd: false });
    if (!capsP) capsP = call('capacites', undefined, 8000).then(function (c) { CAPS = { lecteur: !!(c && c.lecteur) && has('lire'), hd: !!(c && c.hd) }; return CAPS; }, function () { CAPS = { lecteur: false, hd: false }; return CAPS; });
    return capsP;
  };
  function caps() { return CAPS || { lecteur: false, hd: false }; }
  function qualite() { return caps().hd && st().reglage.qualite === '720' ? '720' : '360'; }
  function qualiteHtml() {
    if (!caps().hd) return '';
    var q = st().reglage.qualite;
    return '<p class="small muted" style="margin:.6rem 0 .3rem">Qualité des vidéos</p><div class="chips" role="group" aria-label="Qualité">' +
      [['360', 'Normale (plus léger)'], ['720', 'Haute (720p)']].map(function (x) { return '<button type="button" class="chip' + (q === x[0] ? ' on' : '') + '" data-act="slqual" data-v="' + x[0] + '" aria-pressed="' + (q === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
  }
  T.act.slqual = function (el) { st().reglage.qualite = el.getAttribute('data-v') === '720' ? '720' : '360'; save(); if (CUR.id && $('sl-actions')) refreshActions(CUR.id); if ($('sl-tel')) T.render(true); };

  /* ---------- Plantes de l'épisode : trouvées toute seules + ajoutées à la main ---------- */
  function plantsIn(text) {
    var t = ' ' + T.norm(text) + ' ', out = [];
    (T.D.plantes || []).forEach(function (p) {
      var names = [p.nom].concat(p.synonymes || []);
      for (var i = 0; i < names.length; i++) {
        var n = T.norm(names[i]); if (n.length < 3) continue;
        if (t.indexOf(' ' + n + ' ') >= 0 || t.indexOf(' ' + n + 's ') >= 0 || t.indexOf(' ' + n + 'x ') >= 0) { out.push(p); return; }
      }
    });
    return out;
  }
  function plantsOf(v) {
    var a = plantsIn(v.titre || ''); if (!a.length) a = plantsIn(v.description || '');
    var out = a.slice(0, 12).map(function (p) { return { p: p, manuel: false }; }), seen = {};
    out.forEach(function (x) { seen[x.p.id] = 1; });
    (st().plantes[v.id] || []).forEach(function (pid) { var p = T.plante(pid); if (p && !seen[p.id]) { seen[p.id] = 1; out.push({ p: p, manuel: true }); } });
    return out;
  }
  function plantsHtml(v) {
    var l = plantsOf(v), h = '<div class="card sl-pl"><h3>Plantes de l\'épisode</h3><p class="small muted">Trouvées dans le titre ou la description, plus celles que vous ajoutez.</p>';
    if (!l.length) h += '<p>Aucune plante trouvée pour cette vidéo. Ajoutez-en une si vous en reconnaissez.</p>';
    l.forEach(function (x) {
      h += '<div class="sl-plant"><b>' + esc(x.p.nom) + '</b><div class="sl-arrows">' +
        '<a class="btn" href="#/plante/' + esc(x.p.id) + '" aria-label="Voir la fiche : ' + esc(x.p.nom) + '">Voir la fiche</a>' +
        '<button class="btn" data-act="dsadd" data-id="' + esc(x.p.id) + '" aria-label="Ajouter à Mon jardin : ' + esc(x.p.nom) + '">Ajouter à Mon jardin</button>' +
        (x.manuel ? '<button class="btn" data-act="slplantrm" data-vid="' + esc(v.id) + '" data-pid="' + esc(x.p.id) + '" aria-label="Retirer de la vidéo : ' + esc(x.p.nom) + '">Retirer</button>' : '') + '</div></div>';
    });
    return h + '<button class="btn block" data-act="slplantadd" data-id="' + esc(v.id) + '">Ajouter une plante</button></div>';
  }
  var PA = null;
  T.act.slplantadd = function (el) {
    PA = { vid: el.getAttribute('data-id') };
    T.modal({ title: 'Ajouter une plante', focus: true, onClose: function () { PA = null; }, html: '<label class="lbl" for="sl-pq" style="margin-top:0">Chercher une plante de l\'appli</label><input id="sl-pq" class="field" type="search" autocomplete="off" maxlength="60" placeholder="Par exemple : tomate" data-input="slplantq"><div id="sl-pres"></div>', buttons: [{ label: 'Fermer', primary: true }] });
  };
  T.input.slplantq = function (el) {
    var r = $('sl-pres'); if (!r) return;
    var q = el.value.trim(); if (!q) { r.innerHTML = ''; return; }
    var res = []; try { res = T.search.plants(q, {}).slice(0, 6); } catch (e) { res = []; }
    r.innerHTML = res.length ? res.map(function (x) { return '<button class="item" data-act="slplantpick" data-pid="' + esc(x.p.id) + '"><b>' + esc(x.p.nom) + '</b><i>' + esc(x.p.latin) + '</i></button>'; }).join('') : '<p class="muted small">Aucune plante trouvée. Essayez un autre mot.</p>';
  };
  T.act.slplantpick = function (el) {
    if (!PA) return; var id = PA.vid, pid = el.getAttribute('data-pid'), o = st();
    if (!T.plante(pid)) return;
    var already = plantsOf(vidOf(id)).some(function (x) { return x.p.id === pid; });
    if (!already) { (o.plantes[id] = o.plantes[id] || []).push(pid); remember(vidOf(id)); save(); T.toast('Plante ajoutée à cette vidéo.', 1800, true); }
    else T.toast('Cette plante est déjà dans la liste.', 2200, true);
    T.closeModal(); if (CUR.id === id) setHtml('sl-plantes', plantsHtml(vidOf(id)));
  };
  T.act.slplantrm = function (el) {
    var id = el.getAttribute('data-vid'), pid = el.getAttribute('data-pid'), o = st();
    o.plantes[id] = (o.plantes[id] || []).filter(function (x) { return x !== pid; }); if (!o.plantes[id].length) delete o.plantes[id];
    save(); if (CUR.id === id) setHtml('sl-plantes', plantsHtml(vidOf(id)));
  };

  function descHtml(v) {
    if (!v.description || !v.description.trim()) return '';
    return '<details class="card sl-desc"><summary>Description de la vidéo</summary><div class="sl-dtxt">' + esc(v.description) + '</div><div class="row" style="margin-top:.6rem">' + T.voice.button(v.description, 'Écouter la description') + '</div></details>';
  }
  function progList() { return getList(PROG); }
  function actionsHtml(id) {
    var o = st(), fav = o.fav.indexOf(id) >= 0, d = o.dl[id], dlp = DL[id], inL = o.listes.filter(function (l) { return l.ids.indexOf(id) >= 0 && l.id !== PROG; }), inP = progList().ids.indexOf(id) >= 0;
    var h = '<div class="card sl-acts"><h3>Pour moi</h3>';
    h += '<button class="btn block' + (fav ? '' : ' primary') + '" data-act="slfav" data-id="' + esc(id) + '" aria-pressed="' + fav + '">' + (fav ? 'Retirer des favoris' : 'Ajouter à mes favoris') + '</button>';
    h += '<button class="btn block" data-act="slprog" data-id="' + esc(id) + '" aria-pressed="' + inP + '">' + (inP ? 'Retirer de Mon programme' : 'Ajouter à Mon programme') + '</button>';
    h += '<button class="btn block" data-act="slranger" data-id="' + esc(id) + '">Ranger dans une liste…</button>';
    if (inL.length) h += '<p class="small muted">Dans : ' + esc(inL.map(function (l) { return l.nom; }).join(', ')) + '</p>';
    h += '<button class="btn block" data-act="slnoteadd" data-id="' + esc(id) + '">Ma note</button>';
    if (dlp) h += '<div class="sl-prog" role="status"><p class="small" style="margin:.5rem 0 .2rem">Enregistrement en cours : <b id="sl-pct">' + dlp.pct + ' %</b></p><div class="bar"><div id="sl-bar" style="width:' + dlp.pct + '%"></div></div></div>';
    else if (d) h += '<p class="small" style="margin:.6rem 0 .2rem">Enregistrée sur le téléphone' + (d.taille ? ' (' + esc(fmtSize(d.taille)) + ')' : '') + '. Elle se lit sans internet.</p><button class="btn danger block" data-act="sltelrm" data-id="' + esc(id) + '">Supprimer du téléphone</button>';
    else h += T.net.btn('Enregistrer pour regarder sans internet', 'sltel', 'block', ' data-id="' + esc(id) + '"', 'Les vidéos déjà gardées se lisent sans connexion.');
    return h + qualiteHtml() + '</div>';
  }
  T.act.slprog = function (el) {
    var id = el.getAttribute('data-id'), l = progList(), i = l.ids.indexOf(id);
    if (i >= 0) { l.ids.splice(i, 1); T.toast('Retirée de Mon programme.', 1800, true); } else { l.ids.push(id); remember(vidOf(id)); T.toast('Ajoutée à Mon programme.', 1800, true); }
    save(); refreshActions(id);
  };
  function notesHtml(id) {
    var l = st().notes.filter(function (n) { return n.vid === id; }).sort(function (a, b) { return a.t - b.t; });
    if (!l.length) return '';
    return '<div class="card"><h3>Mes notes</h3>' + l.map(function (n) {
      return '<div class="sl-note"><label class="lbl" for="sl-n-' + esc(n.id) + '">Note du ' + esc(fmtDate(n.t)) + '</label>' +
        '<textarea id="sl-n-' + esc(n.id) + '" class="field" rows="4" maxlength="2000" data-input="slnote" data-nid="' + esc(n.id) + '" placeholder="Écrivez ici : c\'est gardé tout seul">' + esc(n.texte) + '</textarea>' +
        '<div class="row"><span class="small muted grow" id="sl-ns-' + esc(n.id) + '" role="status">Gardée automatiquement.</span><button class="btn" data-act="slnotespeak" data-nid="' + esc(n.id) + '">Écouter</button><button class="btn" data-act="slnotedel" data-nid="' + esc(n.id) + '">Supprimer cette note</button></div></div>';
    }).join('') + '</div>';
  }
  T.act.slnotespeak = function (el) {
    var nid = el.getAttribute('data-nid'), n = st().notes.filter(function (x) { return x.id === nid; })[0];
    var ta = $('sl-n-' + nid), t = ((ta && ta.value) || (n && n.texte) || '').trim();
    if (!t) { T.toast('Cette note est vide : écrivez quelque chose à écouter.', 2600); return; }
    T.voice.speak(t);
  };
  function setHtml(id, html) { var e = $(id); if (e) e.innerHTML = html; }
  function refreshActions(id) { if (CUR.id === id) { setHtml('sl-actions', actionsHtml(id)); setHtml('sl-notes', notesHtml(id)); } }
  function fillInfo(id) {
    if (CUR.id !== id) return;
    var v = vidOf(id), meta = [fmtDate(v.date), fmtDur(v.duree), st().fini[id] ? 'Déjà vue' : ''].filter(Boolean).join(' · ');
    var f = findVideo(id), t = $('sl-vt'); if (t) t.textContent = f && f.titre ? f.titre : 'Vidéo de Silence, ça pousse !';
    setHtml('sl-vd', esc(meta));
    setHtml('sl-desc', descHtml(v)); setHtml('sl-plantes', plantsHtml(v));
  }
  function noteVue(id) { var o = st(), i = o.nouv.indexOf(id); if (i >= 0) { o.nouv.splice(i, 1); scheduleSave(); } }

  T.route(/^\/silence\/v\/([^/]+)$/, 'accueil', function (m) {
    var id = ''; try { id = decodeURIComponent(m[1]); } catch (e) { id = ''; }
    stopPlayer();
    if (!validId(id)) return { title: 'Vidéo', html: '<div class="notice warn">Cette vidéo n\'existe pas. <a href="#/silence/videos">Retour aux vidéos</a></div>' };
    CUR = { id: id, vid: null, frame: false };
    var v = vidOf(id), f0 = findVideo(id), known = !!(f0 && f0.titre), meta = [fmtDate(v.date), fmtDur(v.duree), st().fini[id] ? 'Déjà vue' : ''].filter(Boolean).join(' · ');
    var h = '<div class="card" data-net-self="1"><h2 id="sl-vt" style="margin-top:0">' + esc(known ? v.titre : 'Vidéo de Silence, ça pousse !') + '</h2><p class="muted small" id="sl-vd">' + esc(meta) + '</p>' +
      '<div id="sl-prog">' + progHtml(id) + '</div><div id="sl-resume"></div><div class="sl-player" id="sl-player"><div class="spin-row">' + T.spin() + '</div></div><div id="sl-pmsg"></div></div>' +
      '<div id="sl-actions">' + actionsHtml(id) + '</div><div id="sl-notes">' + notesHtml(id) + '</div><div id="sl-desc">' + descHtml(v) + '</div><div id="sl-plantes">' + plantsHtml(v) + '</div>' +
      ext('https://www.youtube.com/watch?v=' + id, 'Ouvrir dans YouTube', 'btn block');
    return { title: 'Vidéo', html: h, after: function () { openVideo(id); } };
  });

  /* ---------- Mon programme : les vidéos à la suite ---------- */
  function progHtml(id) {
    if (!PRG || PRG.ids[PRG.i] !== id) return '';
    var n = PRG.ids.length, last = PRG.i >= n - 1;
    return '<div class="notice sl-progbar" role="status"><b>Vidéo ' + (PRG.i + 1) + ' sur ' + n + '</b> de Mon programme.' + (PRG.pause ? ' Le programme est en pause.' : '') +
      '<div class="sl-arrows" style="margin-top:.5rem">' + (PRG.pause && caps().lecteur ? '<button class="btn primary" data-act="slregarder" data-id="' + esc(id) + '">Continuer</button>' : '') +
      (!last ? '<button class="btn" data-act="slprogsuite">Vidéo suivante</button>' : '') + '<button class="btn danger" data-act="slprogstop">Arrêter le programme</button></div></div>';
  }
  function programmeSuite() {
    if (!PRG) return;
    if (PRG.i >= PRG.ids.length - 1) { PRG = null; setHtml('sl-prog', '<div class="notice ok" role="status"><b>Le programme est terminé.</b></div>'); T.toast('Programme terminé.', 3000); return; }
    PRG.i++; PRG.go = true; PRG.pause = false;
    location.hash = '#/silence/v/' + PRG.ids[PRG.i];
  }
  S.lancerProgramme = function () {
    var o = st(), ids = progList().ids.slice();
    if (!netOk()) ids = ids.filter(function (id) { return !!o.dl[id]; });
    if (!ids.length) { T.toast(netOk() ? 'Mon programme est vide : ajoutez-y des vidéos.' : 'Aucune vidéo de Mon programme n\'est gardée sur le téléphone.', 3400); return false; }
    PRG = { ids: ids, i: 0, go: true, pause: false };
    location.hash = '#/silence/v/' + ids[0];
    return true;
  };
  S.programmeEnCours = function () { return PRG ? { i: PRG.i, n: PRG.ids.length, id: PRG.ids[PRG.i] } : null; };
  T.act.slprogstart = function () { S.lancerProgramme(); };
  T.act.slprogsuite = function () { programmeSuite(); };
  T.act.slprogstop = function () { PRG = null; setHtml('sl-prog', ''); T.toast('Programme arrêté.', 2200, true); };

  /* Lecteur en cascade : fichier du téléphone, flux sans pub, lecteur YouTube officiel. */
  function fail(msg) { return { user: msg }; }
  function seen(id) {
    if (seenDone[id]) return; seenDone[id] = 1;
    var o = st(); o.hist = o.hist.filter(function (h) { return h.id !== id; }); o.hist.unshift({ id: id, t: Date.now() }); if (o.hist.length > 200) o.hist.length = 200;
    remember(vidOf(id)); scheduleSave();
  }
  function savePos(vid, id) {
    try {
      var t = Math.floor(vid.currentTime || 0), d = vid.duration || 0, o = st(); if (!isFinite(t)) return;
      if (d && isFinite(d) && d - t < 10) delete o.pos[id]; else if (t >= 5) { o.pos[id] = t; remember(vidOf(id)); }
      scheduleSave();
    } catch (e) {}
  }
  function stopPlayer() {
    var c = CUR;
    if (c && c.vid) { try { savePos(c.vid, c.id); c.vid.pause(); c.vid.removeAttribute('src'); c.vid.load(); } catch (e) {} c.vid = null; }
    PL = null; flushSave();
  }
  S.stop = stopPlayer;
  window.addEventListener('hashchange', stopPlayer);

  function mountVideo(box, id, src, tok) {
    return new Promise(function (res, rej) {
      var vid = document.createElement('video'), done = false, last = 0;
      vid.controls = true; vid.setAttribute('playsinline', ''); vid.setAttribute('preload', 'metadata'); vid.className = 'sl-video'; vid.style.display = 'none';
      var to = setTimeout(function () { bad(); }, 20000);
      function bad() { if (done) return; done = true; clearTimeout(to); try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e) {} if (vid.parentNode) vid.parentNode.removeChild(vid); rej(null); }
      vid.addEventListener('error', bad);
      vid.addEventListener('loadedmetadata', function () {
        if (done) return; done = true; clearTimeout(to);
        if (PL !== tok) { try { vid.removeAttribute('src'); vid.load(); } catch (e) {} rej(null); return; }
        while (box.firstChild && box.firstChild !== vid) box.removeChild(box.firstChild);
        vid.style.display = ''; CUR.vid = vid; res(vid);
        if (PRG && PRG.go && PRG.ids[PRG.i] === id) { PRG.go = false; try { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
      });
      vid.addEventListener('play', function () { seen(id); });
      vid.addEventListener('timeupdate', function () {
        if (!document.body.contains(vid)) { vid.pause(); return; }
        var t = Math.floor(vid.currentTime || 0); if (Math.abs(t - last) >= 5) { last = t; savePos(vid, id); }
      });
      vid.addEventListener('pause', function () { savePos(vid, id); });
      vid.addEventListener('ended', function () { var o = st(); delete o.pos[id]; o.fini[id] = Date.now(); scheduleSave(); if (PRG && PRG.ids[PRG.i] === id) programmeSuite(); });
      box.appendChild(vid); vid.src = src;
    });
  }
  function stepFichier(box, id, tok) {
    var d = st().dl[id]; if (!d || !d.chemin) return Promise.reject(null);
    return mountVideo(box, id, fileSrc(d.chemin), tok).then(function () { return 'fichier'; }, function () { throw fail('Le fichier enregistré sur le téléphone ne se lit pas.'); });
  }
  function stepFlux(box, id, tok) {
    if (!has('flux') || !netOk()) return Promise.reject(null);
    return call('flux', { id: id }, 25000).then(function (r) {
      if (!r || typeof r.url !== 'string' || !/^https?:\/\//i.test(r.url)) throw new Error('adresse absente');
      remember({ id: id, titre: r.titre || (findVideo(id) || {}).titre, date: (findVideo(id) || {}).date, duree: r.duree });
      if (r.description) DESC[id] = clip(r.description, 1500);
      fillInfo(id);
      return mountVideo(box, id, r.url, tok);
    }).then(function () { return 'flux'; }, function () { throw fail('La lecture sans pub n\'a pas pu démarrer.'); });
  }
  function frameHtml(id, start) {
    return '<iframe class="sl-frame" src="https://www.youtube-nocookie.com/embed/' + esc(id) + (start ? '?start=' + start + '&autoplay=1' : '') + '" title="Lecteur YouTube" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  }
  function stepCadre(box, id) {
    if (isOffline()) return Promise.reject(fail('Pas de connexion : seules les vidéos gardées sur le téléphone se lisent maintenant.'));
    box.innerHTML = frameHtml(id, 0); CUR.frame = true; seen(id);
    return Promise.resolve('cadre');
  }

  /* Lecteur natif plein écran : un bouton « Regarder », reprise à la position gardée, retour avec { position, fini } */
  function natifUi(box, id, tok) {
    var o = st(), d = o.dl[id], p0 = o.pos[id] >= 10 ? o.pos[id] : 0, can = netOk() || !!d, h = '<div class="sl-natif-in">';
    box.className = 'sl-player sl-natif';
    h += '<p class="small" style="margin:0 0 .6rem">' + (d ? 'Cette vidéo est enregistrée sur le téléphone : elle se lit sans internet.' : 'Lecture sans pub, en plein écran.') + (o.fini[id] ? ' <span class="tag">Déjà vue</span>' : '') + '</p>';
    if (can) {
      h += '<button class="btn primary block" data-act="slregarder" data-id="' + esc(id) + '">Regarder</button>';
      if (p0) h += '<p class="small muted" style="margin:.5rem 0 .3rem">La lecture reprend à ' + esc(fmtDur(p0)) + '.</p><button class="btn block" data-act="slregarder" data-id="' + esc(id) + '" data-debut="1">Revoir depuis le début</button>';
    } else h += '<button class="btn primary block" disabled aria-disabled="true" data-needs-net="1">Regarder</button>' + T.net.why('Sans connexion, seules les vidéos gardées sur le téléphone se lisent.');
    box.innerHTML = h + '</div>';
    if (PRG && PRG.go && PRG.ids[PRG.i] === id && can && PL === tok) { PRG.go = false; S.lire(id, false); }
  }
  /* S.lire(id, depuisLeDebut) -> Promise { position, fini } ou null */
  S.lire = function (id, debut) {
    var P = S.plugin(), o = st(), d = o.dl[id], v = vidOf(id);
    if (!P || typeof P.lire !== 'function') return Promise.resolve(null);
    if (!d && !netOk()) { T.toast(T.net.raison(), 3000); return Promise.resolve(null); }
    var arg = { id: id, titre: v.titre, position: debut ? 0 : (o.pos[id] >= 10 ? o.pos[id] : 0), qualite: qualite() };
    if (d && d.chemin) arg.chemin = d.chemin;
    remember(v);
    return Promise.resolve().then(function () { return P.lire(arg); }).then(function (r) {
      r = r || {}; var pos = Math.floor(+r.position || 0), fini = !!r.fini, o2 = st();
      if (fini) { delete o2.pos[id]; o2.fini[id] = Date.now(); } else if (pos >= 5) o2.pos[id] = pos;
      delete seenDone[id]; seen(id); noteVue(id); scheduleSave();
      if (CUR.id === id) { var b = $('sl-player'); if (b && b.classList.contains('sl-natif')) natifUi(b, id, PL); fillInfo(id); }
      if (PRG && PRG.ids[PRG.i] === id) { if (fini) programmeSuite(); else { PRG.pause = true; setHtml('sl-prog', progHtml(id)); } }
      return { position: pos, fini: fini };
    }, function () { T.toast('La lecture n\'a pas pu démarrer. Essayez encore.', 3600); return null; });
  };
  T.act.slregarder = function (el) { var id = el.getAttribute('data-id'); if (PRG && PRG.ids[PRG.i] === id) PRG.pause = false; S.lire(id, el.getAttribute('data-debut') === '1'); };

  function openVideo(id) {
    var tok = {}; PL = tok;
    var box = $('sl-player'); if (!box) return;
    noteVue(id);
    function alive() { return PL === tok && $('sl-player') === box; }
    S.caps().then(function (c) {
      if (!alive()) return;
      refreshActions(id);
      if (c.lecteur) natifUi(box, id, tok); else cascade(box, id, tok, alive);
    });
    if (!findVideo(id) && !VL.loaded) S.liste({}).then(function (r) { if (!VL.loaded) { VL.videos = r.videos; VL.source = r.source; VL.t = r.t || 0; VL.suite = r.suite; VL.loaded = true; VL.at = Date.now(); } if (r.nouvelles && r.nouvelles.length) announce(r.nouvelles.length); fillInfo(id); }, function () {});
  }
  function cascade(box, id, tok, alive) {
    var fails = [], steps = [stepFichier, stepFlux, stepCadre];
    var p0 = st().pos[id];
    if (p0 >= 10) setHtml('sl-resume', '<button class="btn primary block" data-act="slresume" data-t="' + p0 + '" style="margin-bottom:.6rem">Reprendre à ' + esc(fmtDur(p0)) + '</button>');
    function msgs(extra) {
      var h = fails.length ? '<div class="notice">' + esc(fails.join(' ')) + '</div>' : '';
      return h + (extra || '');
    }
    function run(i) {
      if (!alive()) return;
      if (i >= steps.length) {
        box.innerHTML = '<div class="sl-fail"><b>Cette vidéo ne peut pas être lue ici.</b></div>';
        setHtml('sl-pmsg', msgs('<p class="small muted">' + (netOk() ? 'Touchez « Ouvrir dans YouTube » en bas de la page.' : 'Elle sera lisible dès que la connexion sera revenue, ou si vous l\'enregistrez sur le téléphone.') + '</p>')); return;
      }
      steps[i](box, id, tok).then(function (kind) {
        if (!alive()) return;
        setHtml('sl-pmsg', msgs(kind === 'cadre' ? '<p class="small muted">Lecteur YouTube : il peut y avoir de la pub.</p>' : ''));
      }, function (e) { if (!alive()) return; if (e && e.user) fails.push(e.user); run(i + 1); });
    }
    run(0);
  }
  T.act.slresume = function (el) {
    var t = parseInt(el.getAttribute('data-t'), 10) || 0;
    if (CUR.vid) { try { CUR.vid.currentTime = t; var pr = CUR.vid.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
    else if (CUR.frame) { var b = $('sl-player'); if (b) b.innerHTML = frameHtml(CUR.id, t); }
    setHtml('sl-resume', '');
  };

  /* ---------- Favoris, listes, notes ---------- */
  T.act.slfav = function (el) {
    var id = el.getAttribute('data-id'), o = st(), i = o.fav.indexOf(id);
    if (i >= 0) { o.fav.splice(i, 1); T.toast('Retirée de vos favoris.', 1800, true); } else { o.fav.push(id); remember(vidOf(id)); T.toast('Ajoutée à vos favoris.', 1800, true); }
    save(); refreshActions(id);
  };
  function listByName(nom) { var n = T.norm(nom); return st().listes.filter(function (l) { return T.norm(l.nom) === n; })[0] || null; }
  function rangerHtml(id) {
    var o = st(), h = '';
    if (o.listes.length) h += '<p class="small muted">Touchez une liste pour y ranger la vidéo, ou pour l\'en retirer.</p><div class="chips">' + o.listes.map(function (l) {
      var on = l.ids.indexOf(id) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-act="sltogl" data-lid="' + esc(l.id) + '" data-id="' + esc(id) + '" aria-pressed="' + on + '">' + esc(l.nom) + '</button>';
    }).join('') + '</div>';
    if (o.listes.length < 2) h += '<p>Vous n\'avez pas encore d\'autre liste. Créez-en une, par exemple « À faire au printemps ».</p>';
    h += '<label class="lbl" for="sl-newl">Nouvelle liste</label><input id="sl-newl" class="field" type="text" maxlength="40" placeholder="Nom de la liste" autocomplete="off">' +
      '<button class="btn block" style="margin-top:.5rem" data-act="slnewl" data-id="' + esc(id) + '">Créer la liste et y ranger la vidéo</button>';
    return h;
  }
  T.act.slranger = function (el) {
    var id = el.getAttribute('data-id');
    RG = { id: id, m: T.modal({ title: 'Ranger dans une liste', html: rangerHtml(id), buttons: [{ label: 'Fermer', primary: true }], onClose: function () { RG = null; refreshActions(id); } }) };
  };
  T.act.sltogl = function (el) {
    var id = el.getAttribute('data-id'), lid = el.getAttribute('data-lid'), l = st().listes.filter(function (x) { return x.id === lid; })[0]; if (!l) return;
    var i = l.ids.indexOf(id); if (i >= 0) l.ids.splice(i, 1); else { l.ids.push(id); remember(vidOf(id)); }
    save(); if (RG && RG.m) RG.m.setBody(rangerHtml(id));
  };
  T.act.slnewl = function (el) {
    var id = el.getAttribute('data-id'), inp = $('sl-newl'), nom = clip(inp ? inp.value : '', 40).trim();
    if (!nom) { T.toast('Écrivez le nom de la liste.', 2600); if (inp) inp.focus(); return; }
    var l = listByName(nom), o = st();
    if (!l) { l = { id: T.uid(), nom: nom, ids: [] }; o.listes.push(l); }
    if (l.ids.indexOf(id) < 0) { l.ids.push(id); remember(vidOf(id)); }
    save(); if (RG && RG.m) RG.m.setBody(rangerHtml(id));
  };
  T.act.slnoteadd = function (el) {
    var id = el.getAttribute('data-id'), o = st(), n = { id: T.uid(), vid: id, t: Date.now(), texte: '' };
    o.notes.push(n); remember(vidOf(id)); refreshActions(id);
    var ta = $('sl-n-' + n.id); if (ta) { try { ta.focus(); ta.scrollIntoView({ block: 'center' }); } catch (e) {} }
  };
  T.input.slnote = function (el) {
    var nid = el.getAttribute('data-nid'), n = st().notes.filter(function (x) { return x.id === nid; })[0]; if (!n) return;
    n.texte = clip(el.value, 2000); scheduleSave();
    var s = $('sl-ns-' + nid); if (s) s.textContent = 'Gardée automatiquement.';
  };
  T.act.slnotedel = function (el) {
    var nid = el.getAttribute('data-nid'), n = st().notes.filter(function (x) { return x.id === nid; })[0]; if (!n) return;
    function go() { var o = st(); o.notes = o.notes.filter(function (x) { return x.id !== nid; }); save(); refreshActions(n.vid); if ($('sl-nl')) drawNotes(); }
    if (!n.texte.trim()) { go(); return; }
    T.confirm('Supprimer cette note ?', 'La note sera effacée de ce téléphone.', 'Supprimer', go, true);
  };

  /* ---------- Enregistrer sur le téléphone ---------- */
  var NOUVELLE = 'Disponible avec la nouvelle version de l\'application.';
  function updProg(id) {
    var d = DL[id]; if (!d || CUR.id !== id) return;
    var a = $('sl-pct'), b = $('sl-bar'); if (a) a.textContent = d.pct + ' %'; if (b) b.style.width = d.pct + '%';
  }
  S.download = function (id) {
    if (!has('telecharger')) { T.toast(NOUVELLE, 4000); return Promise.resolve(false); }
    if (DL[id]) return Promise.resolve(false);
    if (isOffline()) { T.toast('Il faut internet pour enregistrer la vidéo.', 3200); return Promise.resolve(false); }
    remember(vidOf(id)); DL[id] = { pct: 0 }; refreshActions(id);
    var handle = null, over = false, P = S.plugin();
    try {
      if (typeof P.addListener === 'function') {
        Promise.resolve(P.addListener('progression', function (e) {
          if (!e || e.id !== id || !DL[id]) return;
          var p = Math.max(0, Math.min(100, Math.round(+e.pourcent || 0))); DL[id].pct = p; updProg(id);
        })).then(function (h) { handle = h; if (over && h && h.remove) h.remove(); }, function () {});
      }
    } catch (e) {}
    function end() { over = true; delete DL[id]; try { if (handle && handle.remove) handle.remove(); } catch (e) {} refreshActions(id); }
    return Promise.resolve().then(function () { return P.telecharger({ id: id, qualite: qualite() }); }).then(function (r) {
      if (!r || typeof r.chemin !== 'string' || !r.chemin) throw new Error('chemin absent');
      st().dl[id] = { chemin: r.chemin, taille: +r.taille || 0, t: Date.now() }; save();
      end(); T.toast('Vidéo enregistrée sur le téléphone.', 2800); return true;
    }, function () { end(); T.toast('L\'enregistrement n\'a pas pu se faire. Vérifiez la connexion et la place libre sur le téléphone.', 5000); return false; });
  };
  S.removeDl = function (id, silencieux) {
    if (!has('supprimer')) { if (!silencieux) T.toast(NOUVELLE, 4000); return Promise.resolve(false); }
    var d = st().dl[id];
    return call('supprimer', { id: id, chemin: d ? d.chemin : '' }, 20000).then(function () { delete st().dl[id]; save(); return true; }, function () { if (!silencieux) T.toast('La suppression n\'a pas pu se faire.', 3200); return false; });
  };
  /* ---------- Place sur le téléphone : effacer les vidéos déjà vues (jamais un favori ni Mon programme) ---------- */
  function candidats() {
    var o = st(), vu = {}, pr = progList().ids; o.hist.forEach(function (h) { vu[h.id] = h.t || 0; });
    return Object.keys(o.dl).filter(function (id) { return vu[id] !== undefined && o.fav.indexOf(id) < 0 && pr.indexOf(id) < 0 && !DL[id]; });
  }
  function tailleDe(ids) { var t = 0, o = st(); ids.forEach(function (id) { t += +(o.dl[id] || {}).taille || 0; }); return t; }
  function supprimerLot(ids) {
    var n = 0, tot = 0, chain = Promise.resolve();
    ids.forEach(function (id) { chain = chain.then(function () { var tz = +(st().dl[id] || {}).taille || 0; return S.removeDl(id, true).then(function (ok) { if (ok) { n++; tot += tz; } }); }); });
    return chain.then(function () { return { n: n, taille: tot }; });
  }
  S.nettoyerAuto = function () {
    var o = st(), g = o.reglage.garder; if (g === 'jamais' || !has('supprimer')) return Promise.resolve({ n: 0, taille: 0 });
    var delay = (g === '2sem' ? 14 : 30) * 86400000, now = Date.now(), vu = {}; o.hist.forEach(function (h) { vu[h.id] = h.t || 0; });
    return supprimerLot(candidats().filter(function (id) { return vu[id] > 0 && now - vu[id] > delay; })).then(function (r) {
      if (r.n) { T.toast(r.n + (r.n > 1 ? ' vidéos déjà vues ont été effacées' : ' vidéo déjà vue a été effacée') + ' du téléphone (' + fmtSize(r.taille) + ').', 4200); if ($('sl-tel')) T.render(true); }
      return r;
    });
  };
  S.liberer = function () { return supprimerLot(candidats()); };
  T.act.slgarder = function (el) { var v = el.getAttribute('data-v'); st().reglage.garder = GARDER.indexOf(v) >= 0 ? v : 'mois'; save(); T.render(true); };
  T.act.sllibere = function () {
    var c = candidats(); if (!c.length) { T.toast('Aucune vidéo déjà vue à effacer.', 2600); return; }
    T.confirm('Libérer de la place ?', c.length + (c.length > 1 ? ' vidéos déjà vues seront effacées' : ' vidéo déjà vue sera effacée') + ' du téléphone (' + fmtSize(tailleDe(c)) + '). Vos favoris et Mon programme sont gardés.', 'Effacer', function () {
      S.liberer().then(function (r) { T.render(true); T.toast(r.n ? r.n + (r.n > 1 ? ' vidéos effacées' : ' vidéo effacée') + ' (' + fmtSize(r.taille) + ' libérés).' : 'Rien n\'a pu être effacé.', 3200); });
    }, true);
  };
  function placeHtml(ids, tot) {
    var o = st(), g = o.reglage.garder, c = candidats(), h = '<div class="card" id="sl-place"><h3>Place sur le téléphone</h3>';
    h += ids.length ? '<p style="margin:0"><b>' + ids.length + (ids.length > 1 ? ' vidéos gardées' : ' vidéo gardée') + ', ' + esc(fmtSize(tot)) + '</b></p>' : '<p style="margin:0">Aucune vidéo gardée sur le téléphone.</p>';
    h += '<p class="small muted" style="margin:.7rem 0 .3rem">Effacer les vidéos déjà vues gardées depuis :</p><div class="chips" role="group" aria-label="Effacer les vidéos déjà vues">' +
      [['jamais', 'Jamais'], ['2sem', '2 semaines'], ['mois', '1 mois']].map(function (x) { return '<button type="button" class="chip' + (g === x[0] ? ' on' : '') + '" data-act="slgarder" data-v="' + x[0] + '" aria-pressed="' + (g === x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
      '<p class="small muted">Les favoris et les vidéos de Mon programme ne sont jamais effacés.</p>';
    if (c.length) h += '<button class="btn block" data-act="sllibere">Libérer de la place</button><p class="small muted">' + c.length + (c.length > 1 ? ' vidéos déjà vues peuvent être effacées' : ' vidéo déjà vue peut être effacée') + ' (' + esc(fmtSize(tailleDe(c))) + ').</p>';
    else h += '<button class="btn block" disabled aria-disabled="true">Libérer de la place</button><p class="small muted">Aucune vidéo déjà vue à effacer pour le moment.</p>';
    return h + qualiteHtml() + '</div>';
  }
  T.act.sltel = function (el) { S.download(el.getAttribute('data-id')); };
  T.act.sltelrm = function (el) {
    var id = el.getAttribute('data-id');
    T.confirm('Supprimer du téléphone ?', 'La vidéo enregistrée sera effacée de ce téléphone pour libérer de la place. Vous pourrez la revoir avec internet.', 'Supprimer', function () { S.removeDl(id).then(function (ok) { if (ok) { refreshActions(id); if ($('sl-tel')) T.render(true); T.toast('Vidéo supprimée du téléphone.', 2400); } }); }, true);
  };
  S.syncDl = function () {
    if (!has('liste')) return Promise.resolve(false);
    return call('liste', {}, 15000).then(function (r) {
      var arr = Array.isArray(r) ? r : (r && r.videos); if (!Array.isArray(arr)) return false;
      var o = st(), ch = false;
      arr.forEach(function (x) {
        if (!x || !validId(x.id) || typeof x.chemin !== 'string' || !x.chemin) return;
        var cur = o.dl[x.id], sz = +x.taille || (cur && cur.taille) || 0;
        if (!cur || cur.chemin !== x.chemin || cur.taille !== sz) { o.dl[x.id] = { chemin: x.chemin, taille: sz, t: (cur && cur.t) || Date.now() }; if (x.titre) remember(x); ch = true; }
      });
      if (ch) save(); return ch;
    }, function () { return false; });
  };

  /* =================================================================
     Mes enregistrements
     ================================================================= */
  var MES = { sort: 'date', lsort: 'ordre', nq: '' };
  var TABS = [['', 'Favoris'], ['listes', 'Mes listes'], ['notes', 'Mes notes'], ['tel', 'Sur le téléphone'], ['vues', 'Déjà vues']];
  function tabsHtml(cur) {
    return '<nav class="chips" aria-label="Mes enregistrements">' + TABS.map(function (t) {
      return '<a class="chip sl-tab' + (cur === t[0] ? ' on' : '') + '" href="#/silence/mes' + (t[0] ? '/' + t[0] : '') + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + esc(t[1]) + '</a>';
    }).join('') + '</nav>';
  }
  function sortChips(cur) { return chipsSort('slsortmes', cur, [['date', 'Par date'], ['nom', 'Par nom']]); }
  function empty(t) { return '<div class="card"><p>' + esc(t) + '</p></div>'; }
  function drawNotes() {
    var box = $('sl-nl'); if (!box) return;
    var words = T.norm(MES.nq).split(' ').filter(Boolean), l = st().notes.filter(function (n) { return n.texte.trim(); }).map(function (n) { return { n: n, v: vidOf(n.vid) }; });
    if (words.length) l = l.filter(function (x) { var t = T.norm(x.n.texte + ' ' + x.v.titre); return words.every(function (w) { return t.indexOf(w) >= 0; }); });
    l.sort(function (a, b) { if (MES.sort === 'nom') { var r = byName(a.v, b.v); return r || (b.n.t - a.n.t); } return b.n.t - a.n.t; });
    var h = '';
    if (!l.length) h = empty(words.length ? 'Aucune note ne correspond à votre recherche.' : 'Vous n\'avez pas encore de note. Ouvrez une vidéo et touchez « Ma note ».');
    l.forEach(function (x) {
      h += '<div class="card"><h3><a href="#/silence/v/' + esc(x.v.id) + '">' + esc(x.v.titre) + '</a></h3><p class="small muted">Note du ' + esc(fmtDate(x.n.t)) + '</p><p class="sl-ntxt">' + esc(x.n.texte) + '</p><div class="row">' + T.voice.button(x.n.texte, 'Écouter') + '<a class="btn grow" href="#/silence/v/' + esc(x.v.id) + '">Voir la vidéo</a></div></div>';
    });
    box.innerHTML = h;
  }
  T.input.slnq = function (el) { MES.nq = el.value; drawNotes(); };
  T.route(/^\/silence\/mes(?:\/(listes|notes|tel|vues))?$/, 'accueil', function (m) {
    var tab = m[1] || '', o = st(), h = '<div class="hero"><h2>Mes enregistrements</h2><p>Tout ce que vous avez gardé, rien que pour vous.</p></div>' + tabsHtml(tab), after = null, ids;
    if (tab === '') {
      h += '<h2 class="sect">Mes favoris</h2>';
      if (!o.fav.length) h += empty('Aucun favori pour le moment. Ouvrez une vidéo et touchez « Ajouter à mes favoris ».');
      else {
        h += sortChips(MES.sort);
        sortList(o.fav.map(vidOf), MES.sort).forEach(function (v) { if (v.ftv) { h += ftvCard(v); return; } h += '<div class="sl-wrap">' + rowHtml(v) + '<button class="btn block" data-act="slfavrm" data-id="' + esc(v.id) + '" aria-label="Retirer des favoris : ' + esc(v.titre) + '">Retirer des favoris</button></div>'; });
      }
    } else if (tab === 'listes') {
      h += '<h2 class="sect">Mes listes</h2><button class="btn primary block" data-act="slnewlist">Créer une liste</button>';
      var autres = o.listes.filter(function (l) { return l.id !== PROG; }).map(function (l) { return { id: l.id, titre: l.nom, date: '', n: l.ids.length }; });
      if (!autres.length) h += empty('Vous n\'avez pas encore d\'autre liste. Par exemple : « À faire au printemps ».');
      else h += sortChips(MES.sort);
      autres = MES.sort === 'nom' ? sortList(autres, 'nom') : autres.reverse();
      var pg = progList(), all = [{ id: PROG, titre: pg.nom, n: pg.ids.length, prog: true }].concat(autres);
      h += '<div>' + all.map(function (l) {
        return '<a class="item" href="#/silence/mes/liste/' + esc(l.id) + '"><b>' + esc(l.titre) + '</b><i>' + l.n + (l.n > 1 ? ' vidéos' : ' vidéo') + (l.prog ? ' · les vidéos à regarder à la suite' : '') + '</i></a>';
      }).join('') + '</div>';
    } else if (tab === 'notes') {
      h += '<h2 class="sect">Mes notes</h2><label class="lbl" for="sl-nq" style="margin-top:0">Chercher dans mes notes</label><input id="sl-nq" class="field" type="search" value="' + esc(MES.nq) + '" placeholder="Un mot d\'une note ou d\'un titre" autocomplete="off" data-input="slnq">' + sortChips(MES.sort) + '<div id="sl-nl"></div>';
      after = drawNotes;
    } else if (tab === 'tel') {
      ids = Object.keys(o.dl); var tot = 0; ids.forEach(function (id) { tot += +o.dl[id].taille || 0; });
      h += '<h2 class="sect" id="sl-tel">Sur le téléphone</h2>' + placeHtml(ids, tot);
      if (!ids.length) h += empty('Aucune vidéo enregistrée. Ouvrez une vidéo et touchez « Enregistrer pour regarder sans internet ».' + (S.natif() ? '' : ' ' + NOUVELLE));
      else {
        h += sortChips(MES.sort);
        var arr = ids.map(vidOf);
        if (MES.sort === 'nom') arr = sortList(arr, 'nom'); else arr.sort(function (a, b) { return (o.dl[b.id].t || 0) - (o.dl[a.id].t || 0); });
        arr.forEach(function (v) { h += '<div class="sl-wrap">' + rowHtml(v, fmtSize(o.dl[v.id].taille)) + '<button class="btn danger block" data-act="sltelrm" data-id="' + esc(v.id) + '" aria-label="Supprimer du téléphone : ' + esc(v.titre) + '">Supprimer du téléphone</button></div>'; });
        h += '<button class="btn danger block" data-act="sltelall">Tout supprimer du téléphone</button>';
      }
      after = function () { S.syncDl().then(function (ch) { if (ch && $('sl-tel')) T.render(true); }); S.caps().then(function (c) { if (c.hd && $('sl-tel') && !document.querySelector('[data-act="slqual"]')) T.render(true); }); };
    } else {
      h += '<h2 class="sect">Déjà vues</h2>';
      if (!o.hist.length) h += empty('Vous n\'avez encore rien regardé ici.');
      else {
        h += sortChips(MES.sort);
        var hv = o.hist.map(function (x) { var v = vidOf(x.id); v.vue = x.t; return v; });
        if (MES.sort === 'nom') hv = sortList(hv, 'nom'); else hv.sort(function (a, b) { return b.vue - a.vue; });
        hv.forEach(function (v) { h += v.ftv ? ftvCard(v, v.vue ? 'Vue le ' + fmtDate(v.vue) : '') : rowHtml(v, v.vue ? 'Vue le ' + fmtDate(v.vue) : ''); });
        h += '<button class="btn danger block" data-act="slhistclear">Effacer la liste des vidéos vues</button>';
      }
    }
    return { title: 'Mes enregistrements', html: h, after: after };
  });
  T.act.slsortmes = function (el) { MES.sort = el.getAttribute('data-v') === 'nom' ? 'nom' : 'date'; T.render(true); };
  T.act.slfavrm = function (el) { var o = st(), id = el.getAttribute('data-id'); o.fav = o.fav.filter(function (x) { return x !== id; }); save(); T.render(true); };
  T.act.sltelall = function () {
    var ids = Object.keys(st().dl);
    T.confirm('Tout supprimer du téléphone ?', 'Les ' + ids.length + ' vidéo' + (ids.length > 1 ? 's' : '') + ' enregistrée' + (ids.length > 1 ? 's' : '') + ' seront effacées de ce téléphone. Vos favoris, listes et notes restent.', 'Tout supprimer', function () {
      var n = 0, chain = Promise.resolve();
      ids.forEach(function (id) { chain = chain.then(function () { return S.removeDl(id); }).then(function (ok) { if (ok) n++; }); });
      chain.then(function () { T.render(true); if (n) T.toast(n + (n > 1 ? ' vidéos supprimées' : ' vidéo supprimée') + ' du téléphone.', 2800); });
    }, true);
  };
  T.act.slhistclear = function () {
    T.confirm('Effacer cette liste ?', 'La liste des vidéos que vous avez regardées sera vidée. Vos favoris, listes et notes restent.', 'Effacer', function () { st().hist = []; seenDone = {}; save(); T.render(true); }, true);
  };

  /* ---------- Mes listes : création, détail, renommer, supprimer, ordre ---------- */
  function askName(title, initial, okLabel, cb) {
    T.modal({
      title: title, focus: true, html: '<label class="lbl" for="sl-nm">Nom de la liste</label><input id="sl-nm" class="field" type="text" maxlength="40" autocomplete="off" value="' + esc(initial || '') + '">',
      buttons: [{ label: 'Annuler' }, { label: okLabel, primary: true, onClick: function () {
        var inp = $('sl-nm'), v = clip(inp ? inp.value : '', 40).trim();
        if (!v) { T.toast('Écrivez un nom.', 2600); return false; }
        return cb(v) === false ? false : undefined;
      } }]
    });
  }
  T.act.slnewlist = function () {
    askName('Nouvelle liste', '', 'Créer', function (nom) {
      if (listByName(nom)) { T.toast('Cette liste existe déjà.', 2800); return false; }
      var l = { id: T.uid(), nom: nom, ids: [] }; st().listes.push(l); save(); location.hash = '#/silence/mes/liste/' + l.id;
    });
  };
  function getList(id) { return st().listes.filter(function (l) { return l.id === id; })[0] || null; }
  T.route(/^\/silence\/mes\/liste\/([A-Za-z0-9]+)$/, 'accueil', function (m) {
    var l = getList(m[1]);
    if (!l) return { title: 'Ma liste', html: '<div class="notice warn">Cette liste n\'existe plus. <a href="#/silence/mes/listes">Retour à mes listes</a></div>' };
    var isP = l.id === PROG, h = '<div class="hero"><h2>' + esc(l.nom) + '</h2><p>' + l.ids.length + (l.ids.length > 1 ? ' vidéos' : ' vidéo') + (isP ? ' · lues à la suite, dans l\'ordre' : '') + '</p></div>';
    if (isP) {
      var nd = l.ids.filter(function (id) { return !!st().dl[id]; }).length, off = !netOk();
      if (!l.ids.length) h += '<div class="notice">Mon programme est vide. Ouvrez une vidéo et touchez « Ajouter à Mon programme ».</div>';
      else if (off && !nd) h += '<button class="btn primary block" disabled aria-disabled="true" data-needs-net="1">Lancer mon programme</button>' + T.net.why('Aucune vidéo de ce programme n\'est gardée sur le téléphone.');
      else h += '<button class="btn primary block" data-act="slprogstart" data-needs-net="1">Lancer mon programme</button>' + (off ? '<p class="small muted">Sans connexion, ' + (nd > 1 ? 'seules les ' + nd + ' vidéos gardées sur le téléphone seront lues.' : 'seule la vidéo gardée sur le téléphone sera lue.') + '</p>' : '<p class="small muted">Les vidéos se lisent l\'une après l\'autre.</p>');
      h += '<div style="height:.6rem"></div>';
    } else h += '<div class="row" style="margin-bottom:.6rem"><button class="btn grow" data-act="slrename" data-lid="' + esc(l.id) + '">Renommer la liste</button><button class="btn danger grow" data-act="sldellist" data-lid="' + esc(l.id) + '">Supprimer la liste</button></div>';
    if (!l.ids.length) h += empty('Cette liste est vide. Ouvrez une vidéo et touchez « Ranger dans une liste… ».');
    else {
      h += chipsSort('slsortl', MES.lsort, [['ordre', 'Mon ordre'], ['date', 'Par date'], ['nom', 'Par nom']]);
      var vs = sortList(l.ids.map(vidOf), MES.lsort);
      vs.forEach(function (v, i) {
        h += '<div class="sl-wrap">' + rowHtml(v) + '<div class="sl-arrows">';
        if (MES.lsort === 'ordre') h += '<button class="btn" data-act="slmove" data-d="-1" data-lid="' + esc(l.id) + '" data-id="' + esc(v.id) + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Monter : ' + esc(v.titre) + '">Monter</button><button class="btn" data-act="slmove" data-d="1" data-lid="' + esc(l.id) + '" data-id="' + esc(v.id) + '"' + (i === vs.length - 1 ? ' disabled' : '') + ' aria-label="Descendre : ' + esc(v.titre) + '">Descendre</button>';
        h += '<button class="btn" data-act="slunlist" data-lid="' + esc(l.id) + '" data-id="' + esc(v.id) + '" aria-label="Retirer de la liste : ' + esc(v.titre) + '">Retirer de la liste</button></div></div>';
      });
    }
    return { title: 'Ma liste', html: h + '<a class="btn block" href="#/silence/mes/listes">Retour à mes listes</a>' };
  });
  T.act.slsortl = function (el) { var v = el.getAttribute('data-v'); MES.lsort = (v === 'date' || v === 'nom') ? v : 'ordre'; T.render(true); };
  T.act.slmove = function (el) {
    var l = getList(el.getAttribute('data-lid')), id = el.getAttribute('data-id'), d = parseInt(el.getAttribute('data-d'), 10) || 0; if (!l) return;
    var i = l.ids.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= l.ids.length) return;
    l.ids[i] = l.ids[j]; l.ids[j] = id; save(); T.render(true);
  };
  T.act.slunlist = function (el) { var l = getList(el.getAttribute('data-lid')), id = el.getAttribute('data-id'); if (!l) return; l.ids = l.ids.filter(function (x) { return x !== id; }); save(); T.render(true); };
  T.act.slrename = function (el) {
    var l = getList(el.getAttribute('data-lid')); if (!l || l.id === PROG) return;
    askName('Renommer la liste', l.nom, 'Renommer', function (nom) {
      var other = listByName(nom); if (other && other !== l) { T.toast('Une liste porte déjà ce nom.', 2800); return false; }
      l.nom = nom; save(); T.render(true);
    });
  };
  T.act.sldellist = function (el) {
    var l = getList(el.getAttribute('data-lid')); if (!l || l.id === PROG) return;
    T.confirm('Supprimer cette liste ?', 'La liste « ' + l.nom + ' » sera supprimée. Les vidéos ne sont pas effacées.', 'Supprimer', function () { var o = st(); o.listes = o.listes.filter(function (x) { return x !== l; }); save(); location.hash = '#/silence/mes/listes'; }, true);
  };

  /* =================================================================
     France.tv : « Pour les enfants » et « Les émissions complètes », lus dans l'application (lecteur natif, sans pub)
     ================================================================= */
  var PAGE_F = 20, CURF = '';
  function newF() { return { videos: [], source: '', t: 0, loaded: false, loading: false, failed: false, err: false, at: 0, shown: PAGE_F, q: '', sort: 'recent' }; }
  var FT = { enfants: newF(), emissions: newF() };
  var RUB = {
    enfants: { titre: 'Pour les enfants', hero: 'Silence, ça pousse junior : de courtes vidéos pour les 7-10 ans.', site: URL_LUMNI, siteNom: 'Lumni', sorts: [['recent', 'Plus récentes'], ['ancien', 'Plus anciennes'], ['nom', 'De A à Z']] },
    emissions: { titre: 'Les émissions complètes', hero: 'Les émissions entières de France 5.', site: URL_FRANCETV, siteNom: 'France.tv', sorts: [['recent', 'Plus récentes'], ['ancien', 'Plus anciennes']] }
  };
  function cleanFtv(arr) {
    var out = [], seen = {};
    (Array.isArray(arr) ? arr : []).forEach(function (x) {
      if (!x || !validFtvId(x.id) || seen[x.id]) return; seen[x.id] = 1;
      var titre = clip(String(x.titre || '').replace(/\s+/g, ' ').trim(), 200), sous = clip(String(x.sousTitre || '').replace(/\s+/g, ' ').trim(), 200);
      if (!titre && !sous) titre = 'Sans titre';
      out.push({ id: x.id, page: okUrl(x.page), titre: titre, sousTitre: sous, image: okUrl(x.image), date: normDate(x.date), duree: toSec(x.duree), domaine: clip(String(x.domaine || ''), 60) });
    });
    return out;
  }
  /* Un élément prêt à afficher : titre = nom de l'épisode (sinon de l'émission), emission = nom de l'émission si l'épisode a un nom */
  function ftvView(x, rub) {
    return { ftv: true, key: 'ftv:' + x.id, id: x.id, rub: rub, titre: x.sousTitre || x.titre, emission: x.sousTitre ? x.titre : '', date: x.date || '', duree: x.duree == null ? null : x.duree, image: x.image || '', page: x.page || '', domaine: x.domaine || '' };
  }
  function ftvPool() {
    var o = st(), out = [], seen = {};
    Object.keys(RUB).forEach(function (rub) {
      [FT[rub].videos, o.ftv[rub] ? o.ftv[rub].videos : []].forEach(function (a) { a.forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; out.push(ftvView(x, rub)); } }); });
    });
    Object.keys(o.meta).forEach(function (k) { if (isFtv(k) && !seen[k.slice(4)] && o.meta[k].titre) { seen[k.slice(4)] = 1; out.push(ftvOf(k)); } });
    return out;
  }
  function ftvOf(key) {
    var id = key.slice(4), o = st(), r = null;
    Object.keys(RUB).forEach(function (rub) {
      [FT[rub].videos, o.ftv[rub] ? o.ftv[rub].videos : []].forEach(function (a) { a.forEach(function (x) { if (!r && x.id === id) r = ftvView(x, rub); }); });
    });
    if (r) return r;
    var m = o.meta[key];
    if (isObj(m)) return { ftv: true, key: key, id: id, rub: m.rub === 'emissions' ? 'emissions' : 'enfants', titre: m.titre || 'Vidéo France.tv', emission: m.emission || '', date: m.date || '', duree: m.duree == null ? null : m.duree, image: okUrl(m.image), page: okUrl(m.page), domaine: m.domaine || '' };
    return { ftv: true, key: key, id: id, rub: 'enfants', titre: 'Vidéo France.tv', emission: '', date: '', duree: null, image: '', page: '', domaine: '' };
  }
  function rememberF(v) { st().meta[v.key] = { titre: clip(v.titre, 200), emission: clip(v.emission, 200), date: v.date || '', duree: v.duree == null ? null : v.duree, image: v.image || '', page: v.page || '', domaine: v.domaine || '', rub: v.rub }; }
  function ftvCache(rub) { var c = st().ftv[rub]; return c && c.videos.length ? c : null; }
  function ftvPresent() { return has('francetv') && has('lire'); }

  /* S.ftvListe(rub) -> Promise { videos, source: 'natif'|'cache', t, erreur? } : plugin (délai 30 s), sinon la liste gardée */
  S.ftvListe = function (rub) {
    if (!RUB[rub]) return Promise.reject(new Error('rubrique inconnue'));
    function cached(err) { var c = ftvCache(rub); if (!c) throw new Error('aucune liste gardée'); return { videos: c.videos.slice(), source: 'cache', t: c.t || 0, erreur: !!err }; }
    if (isOffline() || !has('francetv')) { try { return Promise.resolve(cached(false)); } catch (e) { return Promise.reject(e); } }
    return call('francetv', { rubrique: rub }, 30000).then(function (r) {
      if (!r || !Array.isArray(r.videos)) throw new Error('réponse inattendue');
      var l = cleanFtv(r.videos); if (!l.length) throw new Error('liste vide');
      st().ftv[rub] = { t: Date.now(), videos: l.slice(0, 200) }; scheduleSave();
      return { videos: l, source: 'natif', t: Date.now() };
    }).catch(function () { return cached(true); });
  };

  function ftvCard(v, sub) {
    var o = st(), pos = o.pos[v.key] >= 10 ? o.pos[v.key] : 0, vue = o.hist.some(function (h) { return h.id === v.key; }) || !!o.fini[v.key], fav = o.fav.indexOf(v.key) >= 0, pres = ftvPresent(), can = pres && netOk();
    var th = netOk() && v.image ? '<img src="' + esc(v.image) + '" alt="" loading="lazy" width="320" height="180" referrerpolicy="no-referrer">' : '<span class="sl-thx">' + (v.image ? 'Image : connexion nécessaire' : 'Pas d\'image') + '</span>';
    var meta = [fmtDur(v.duree), v.rub === 'emissions' ? fmtDate(v.date) : ''].filter(Boolean).join(' · ');
    var h = '<div class="card sl-fc"><div class="sl-row"><span class="sl-th" data-needs-net="1">' + th + '</span><span class="sl-tx"><b>' + esc(v.titre) + '</b>' +
      (v.emission ? '<i class="sl-sub">' + esc(v.emission) + '</i>' : '') + (meta ? '<i>' + esc(meta) + '</i>' : '') + (sub ? '<i class="sl-sub">' + esc(sub) + '</i>' : '') +
      (vue ? '<span class="tag">Déjà vue</span> ' : '') + (fav ? '<span class="tag ok">Favori</span>' : '') + '</span></div><div class="sl-arrows">';
    if (can) {
      if (pos) h += '<button class="btn primary" data-act="slfregarder" data-needs-net="1" data-key="' + esc(v.key) + '" aria-label="Reprendre à ' + esc(fmtDur(pos)) + ' : ' + esc(v.titre) + '">Reprendre à ' + esc(fmtDur(pos)) + '</button>' +
        '<button class="btn" data-act="slfregarder" data-needs-net="1" data-debut="1" data-key="' + esc(v.key) + '" aria-label="Regarder depuis le début : ' + esc(v.titre) + '">Regarder depuis le début</button>';
      else h += '<button class="btn primary" data-act="slfregarder" data-needs-net="1" data-key="' + esc(v.key) + '" aria-label="Regarder : ' + esc(v.titre) + '">Regarder</button>';
    } else if (pres) h += '<button class="btn primary" disabled aria-disabled="true" data-needs-net="1">' + (pos ? 'Reprendre à ' + esc(fmtDur(pos)) : 'Regarder') + '</button>';
    else if (v.page) h += ext(v.page, 'Ouvrir la page d\'origine', 'btn');
    h += '<button class="btn" data-act="slffav" data-key="' + esc(v.key) + '" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Retirer des favoris : ' : 'Favori : ') + esc(v.titre) + '">' + (fav ? 'Retirer des favoris' : 'Favori') + '</button></div>';
    if (pres && !can) h += T.net.why('Les vidéos France.tv demandent internet.');
    if (!pres && v.page) h += '<p class="small muted">Sur leur site, il peut y avoir de la pub.</p>';
    return h + '</div>';
  }

  function ftvFiltered(rub) {
    var F = FT[rub], words = T.norm(F.q).split(' ').filter(Boolean), l = F.videos.map(function (x) { return ftvView(x, rub); });
    if (words.length) l = l.filter(function (v) { var t = T.norm(v.titre + ' ' + v.emission); return words.every(function (w) { return t.indexOf(w) >= 0; }); });
    return sortList(l, F.sort);
  }
  function drawF(rub) {
    var box = $('sl-flist'); if (!box || CURF !== rub) return;
    var F = FT[rub], R = RUB[rub], pres = ftvPresent(), h = '', nt = $('sl-fnote');
    if (nt) nt.innerHTML = pres ? '' : '<div class="notice warn" role="status"><b>Pour regarder ici, installez la dernière version de l\'application.</b><p class="small" style="margin:.4rem 0 .6rem">Sur le site ' + esc(R.siteNom) + ', il peut y avoir de la pub.</p>' + ext(R.site, 'Ouvrir ' + esc(R.siteNom) + ' (site officiel)', 'btn block') + '</div>';
    setHtml('sl-fchips', chipsSort('slfsort', F.sort, R.sorts));
    if (F.videos.length && (F.source === 'cache' || !netOk())) {
      h += '<div class="notice warn" role="status">Liste enregistrée le ' + esc(fmtDate(F.t) || 'jour inconnu') + (!netOk() ? ' (' + (T.net && T.net.choisi() ? 'mode hors connexion' : 'pas de connexion') + ')' : (F.err ? '. La liste à jour n\'a pas pu être chargée.' : '')) + '.</div>';
    }
    if (!F.videos.length) {
      if (F.loading) h += '<div class="spin-row">' + T.spin() + '</div><p class="small muted" role="status">La liste se charge. Cela peut prendre quelques secondes.</p>';
      else if (!pres) h += '';
      else if (!netOk()) h += '<div class="card"><h3>La liste demande internet</h3><p>Aucune liste n\'est encore gardée sur ce téléphone. Vos favoris et vos vidéos déjà vues restent dans « Mes enregistrements ».</p>' + T.net.btn('Réessayer', 'slfretry', 'primary block', '', '') + '</div>';
      else h += '<div class="card"><h3>La liste ne se charge pas</h3><p>Vérifiez votre connexion, puis touchez « Réessayer ».</p><button class="btn primary block" data-act="slfretry">Réessayer</button></div>';
    } else {
      var list = ftvFiltered(rub);
      if (F.q.trim()) h += '<p class="small muted" role="status">' + list.length + (list.length > 1 ? ' vidéos trouvées' : ' vidéo trouvée') + '.</p>';
      if (!list.length) h += '<div class="card"><p>Aucune vidéo ne correspond à votre recherche.</p></div>';
      list.slice(0, F.shown).forEach(function (v) { h += ftvCard(v); });
      if (F.loading) h += '<div class="spin-row">' + T.spin() + '</div>';
      if (list.length > F.shown) h += '<button class="btn block" data-act="slfmore">Voir plus</button>';
    }
    box.innerHTML = h;
  }
  function loadF(rub) {
    var F = FT[rub];
    if (F.loading || (F.loaded && Date.now() - F.at < 120000)) { drawF(rub); return; }
    F.loading = true; drawF(rub);
    S.ftvListe(rub).then(function (r) {
      if (!F.loaded) F.shown = PAGE_F;
      F.videos = r.videos; F.source = r.source; F.t = r.t || 0; F.err = !!r.erreur; F.loaded = true; F.at = Date.now(); F.failed = false;
    }, function () { F.failed = true; }).then(function () { F.loading = false; drawF(rub); });
  }
  T.route(/^\/silence\/(enfants|emissions)$/, 'accueil', function (m) {
    var rub = m[1], R = RUB[rub], F = FT[rub]; CURF = rub;
    var h = '<div class="hero"><h2>' + esc(R.titre) + '</h2><p>' + esc(R.hero) + '</p></div><div id="sl-fnote"></div>' +
      '<div class="card"><label class="lbl" for="sl-fq" style="margin-top:0">Chercher dans les titres</label><input id="sl-fq" class="field" type="search" value="' + esc(F.q) + '" placeholder="Un mot du titre" autocomplete="off" enterkeyhint="search" data-input="slfq">' +
      '<label class="lbl">Trier</label><div id="sl-fchips"></div></div><div id="sl-flist"></div>';
    return { title: R.titre, html: h, after: function () { loadF(rub); } };
  });
  T.input.slfq = function (el) { if (!CURF) return; FT[CURF].q = el.value; FT[CURF].shown = PAGE_F; drawF(CURF); };
  T.act.slfsort = function (el) { if (!CURF) return; var m = el.getAttribute('data-v'), F = FT[CURF]; F.sort = (m === 'ancien' || (m === 'nom' && CURF === 'enfants')) ? m : 'recent'; F.shown = PAGE_F; drawF(CURF); };
  T.act.slfmore = function () { if (!CURF) return; FT[CURF].shown += PAGE_F; drawF(CURF); };
  T.act.slfretry = function () { if (!CURF) return; FT[CURF].loaded = false; loadF(CURF); };
  function refreshFtv() {
    if ($('sl-flist')) drawF(CURF);
    else if (/^#\/silence\/mes(\/vues)?$/.test(location.hash)) T.render(true);
  }
  T.act.slffav = function (el) {
    var key = el.getAttribute('data-key'), o = st(); if (!validKey(key) || !isFtv(key)) return;
    var i = o.fav.indexOf(key);
    if (i >= 0) { o.fav.splice(i, 1); T.toast('Retirée de vos favoris.', 1800, true); } else { o.fav.push(key); rememberF(ftvOf(key)); T.toast('Ajoutée à vos favoris.', 1800, true); }
    save(); refreshFtv();
  };
  /* S.lireFtv(clé, depuisLeDebut) -> Promise { position, fini } ou null. Lecteur natif plein écran, sans pub. */
  S.lireFtv = function (key, debut) {
    var P = S.plugin(), o = st();
    if (!isFtv(key) || !P || typeof P.lire !== 'function' || !has('francetv')) return Promise.resolve(null);
    if (!netOk()) { T.toast(T.net.raison(), 3000); return Promise.resolve(null); }
    var v = ftvOf(key), arg = { ftv: true, id: v.id, domaine: v.domaine, page: v.page, titre: v.titre, position: debut ? 0 : (o.pos[key] >= 10 ? o.pos[key] : 0) };
    rememberF(v);
    return Promise.resolve().then(function () { return P.lire(arg); }).then(function (r) {
      r = r || {}; var pos = Math.floor(+r.position || 0), fini = !!r.fini, o2 = st();
      if (fini) { delete o2.pos[key]; o2.fini[key] = Date.now(); } else if (pos >= 5) o2.pos[key] = pos;
      o2.hist = o2.hist.filter(function (h) { return h.id !== key; }); o2.hist.unshift({ id: key, t: Date.now() }); if (o2.hist.length > 200) o2.hist.length = 200;
      scheduleSave(); refreshFtv();
      return { position: pos, fini: fini };
    }, function () { T.toast('La lecture n\'a pas pu démarrer. Essayez encore.', 3600); return null; });
  };
  T.act.slfregarder = function (el) { S.lireFtv(el.getAttribute('data-key'), el.getAttribute('data-debut') === '1'); };

  /* =================================================================
     Revoir, présentation, liens
     ================================================================= */
  T.route(/^\/silence\/revoir$/, 'accueil', function () {
    var h = '<div class="hero"><h2>Revoir les émissions</h2><p>Les émissions entières et les vidéos pour les enfants se regardent maintenant dans l\'application.</p></div>';
    h += '<div class="card"><h3>Pour les grands</h3><p>Les émissions de la chaîne France 5, à voir ou à revoir ici.</p><a class="btn primary block" href="#/silence/emissions">Les émissions complètes</a></div>';
    h += '<div class="card"><h3>Pour les enfants</h3><p>La version « junior » est faite pour les 7 à 10 ans : de courtes vidéos.</p><a class="btn block" href="#/silence/enfants">Pour les enfants</a></div>';
    h += '<div class="card"><h3>À quelle heure ?</h3><p>D\'après les communiqués de France Télévisions, l\'émission passe le samedi sur France 5. Les horaires changent d\'une saison à l\'autre : consultez le programme de France 5.</p></div>';
    h += '<div class="card"><h3>Sur le site officiel</h3><p class="small muted">Sur leur site, il peut y avoir de la pub. Les liens s\'ouvrent dans une autre fenêtre et demandent une connexion.</p>' +
      ext(URL_FRANCETV, 'France.tv, sur le site officiel', 'sl-srclink') + '<br>' + ext(URL_LUMNI, 'Lumni, sur le site officiel', 'sl-srclink') + '</div>';
    return { title: 'Revoir les émissions', html: h };
  });

  var SOURCES = [
    ['Sud Radio : « Stéphane Marie célèbre les vingt ans de Silence ça pousse sur France 5 »', 'https://www.sudradio.fr/medias/stephane-marie-celebre-les-vingt-ans-de-silence-ca-pousse-sur-france-5'],
    ['Entretien avec Stéphane Marie, magazine « En vert & Avec vous » n° 30 (novembre 2021)', 'https://www.lesentreprisesdupaysage.fr/content/uploads/2021/12/evav30_tireapart_grandtemoin_stephanemarie.pdf'],
    ['France Télévisions, communiqué de presse du 14 avril 2020', 'https://www.francetvpro.fr/contenu-de-presse/181830'],
    ['France Télévisions, communiqué de presse du 10 février 2021 (version junior)', 'https://www.francetvpro.fr/contenu-de-presse/9067706'],
    ['France Télévisions, communiqué de presse du 3 mars 2021 (magazine)', 'https://www.francetvpro.fr/contenu-de-presse/9833278'],
    ['France Télévisions, communiqué de presse du 25 avril 2022 (magazine et livres)', 'https://www.francetvpro.fr/contenu-de-presse/29468421'],
    ['France Télévisions, communiqué de presse du 6 mars 2023', 'https://www.francetvpro.fr/contenu-de-presse/49458741'],
    ['France Télévisions, communiqué de presse du 22 avril 2025', 'https://www.francetvpro.fr/contenu-de-presse/72422587'],
    ['CB News : lancement du magazine « Silence ça pousse ! » par Burda', 'https://www.cbnews.fr/node/59096'],
    ['Librairie Mollat : « Les cahiers Silence, ça pousse » (éditions Marabout)', 'https://mollat.com/selections-de-livre/las-cahiers-silence-ca-pousse-la-collection-ideale-pour-debuter-au-jardin']
  ];
  var EMISSION_TXT = 'Silence, ça pousse ! Un rendez-vous de jardinage sur France 5. Depuis quand ? Silence, ça pousse ! existe depuis 1998. C\'est un magazine de jardinage diffusé sur France 5. Qui présente ? Stéphane Marie présente l\'émission. Dans les communiqués récents de France Télévisions, il est accompagné de Carole Tolila. Le principe. L\'émission plonge dans le monde des plantes. On y trouve des conseils pour embellir un jardin, une terrasse ou un balcon. La séquence Pas de panique montre Stéphane Marie chez des particuliers, pour les aider à réaménager leur espace vert. La version pour les enfants. Silence, ça pousse, junior ! s\'adresse aux enfants de 7 à 10 ans. Ce sont de petits épisodes de 3 minutes, liés aux programmes scolaires du CE2, du CM1 et du CM2. On les trouve sur Lumni. Le magazine. Un magazine en papier porte le nom de l\'émission. Il est édité par Burda et sort tous les deux mois en kiosque. Le premier numéro est paru en mars 2021. Les livres. Les éditions Marabout publient Les cahiers Silence, ça pousse ! Ce sont des guides pratiques avec les conseils de Stéphane Marie : tailler, faire un potager, créer un jardin de curé, transformer une terrasse en jardin. Cette section n\'est pas officielle, elle est faite par un fan.';
  T.route(/^\/silence\/emission$/, 'accueil', function () {
    var h = '<div class="hero"><h2>L\'émission</h2><p>Un rendez-vous de jardinage sur France 5.</p></div>' + '<div class="row" style="margin-bottom:.7rem">' + T.voice.button(EMISSION_TXT, 'Écouter la page') + '</div>';
    h += '<div class="card"><h3>Depuis quand ?</h3><p>« Silence, ça pousse ! » existe depuis 1998. C\'est un magazine de jardinage diffusé sur France 5.</p></div>';
    h += '<div class="card"><h3>Qui présente ?</h3><p>Stéphane Marie présente l\'émission. Dans les communiqués récents de France Télévisions, il est accompagné de Carole Tolila.</p></div>';
    h += '<div class="card"><h3>Le principe</h3><p>L\'émission plonge dans le monde des plantes. On y trouve des conseils pour embellir un jardin, une terrasse ou un balcon.</p><p>La séquence « Pas de panique » montre Stéphane Marie chez des particuliers, pour les aider à réaménager leur espace vert.</p></div>';
    h += '<div class="card"><h3>La version pour les enfants</h3><p>« Silence, ça pousse, junior ! » s\'adresse aux enfants de 7 à 10 ans. Ce sont de petits épisodes de 3 minutes, liés aux programmes scolaires du CE2, du CM1 et du CM2. On les trouve sur Lumni.</p></div>';
    h += '<div class="card"><h3>Le magazine</h3><p>Un magazine en papier porte le nom de l\'émission. Il est édité par Burda et sort tous les deux mois en kiosque. Le premier numéro est paru en mars 2021.</p></div>';
    h += '<div class="card"><h3>Les livres</h3><p>Les éditions Marabout publient « Les cahiers Silence, ça pousse ! ». Ce sont des guides pratiques avec les conseils de Stéphane Marie : tailler, faire un potager, créer un jardin de curé, transformer une terrasse en jardin…</p></div>';
    h += '<div class="card"><h3>Sources</h3><p class="small muted">Ces informations viennent de ces pages, écrites par d\'autres. Les liens s\'ouvrent dans une autre fenêtre et demandent une connexion.</p><ul class="sl-src">' + SOURCES.map(function (s) { return '<li>' + ext(s[1], esc(s[0]), 'sl-srclink') + '</li>'; }).join('') + '</ul></div>';
    h += '<p class="sl-fan">Section non officielle, faite par un fan. L\'émission appartient à France Télévisions.</p>';
    return { title: 'L\'émission', html: h };
  });

  T.route(/^\/silence\/liens$/, 'accueil', function () {
    var h = '<div class="hero"><h2>Liens officiels</h2><p>Les adresses de l\'émission, vérifiées.</p></div>';
    h += '<a class="item" href="' + URL_CHAINE + '" target="_blank" rel="noopener noreferrer" data-act="slopen"><b>La chaîne YouTube</b><i>« Silence, ça pousse ! - France Télévisions »</i></a>';
    h += '<a class="item" href="' + URL_FRANCETV + '" target="_blank" rel="noopener noreferrer" data-act="slopen"><b>La page de l\'émission sur France.tv</b><i>Pour revoir les émissions</i></a>';
    h += '<a class="item" href="' + URL_LUMNI + '" target="_blank" rel="noopener noreferrer" data-act="slopen"><b>Lumni</b><i>La version pour les enfants (cherchez « Silence, ça pousse junior »)</i></a>';
    h += '<a class="item" href="https://www.francetvpro.fr/" target="_blank" rel="noopener noreferrer" data-act="slopen"><b>France Télévisions, espace presse</b><i>Les communiqués sur l\'émission</i></a>';
    h += '<div class="card"><h3>Le magazine et les livres</h3><p>Le magazine (Burda) se trouve en kiosque. Les livres (éditions Marabout) se trouvent en librairie.</p></div>';
    h += '<p class="small muted">Les liens s\'ouvrent dans une autre fenêtre et demandent une connexion.</p>';
    return { title: 'Liens officiels', html: h };
  });

  /* =================================================================
     Nouveautés, recherche globale, démarrage, connexion
     ================================================================= */
  S.pastille = function () { var n = st().nouv.length; return n ? '<span class="tag ok sl-new">' + n + (n > 1 ? ' nouvelles' : ' nouvelle') + '</span>' : ''; };
  S.nouveautes = function () { return st().nouv.slice(); };
  /* Feuille le dit (bulle et voix) avec un bouton « Voir » ; les pastilles de l'accueil se mettent à jour. */
  function announce(n) {
    if (!n) return;
    var txt = n + (n > 1 ? ' nouvelles vidéos' : ' nouvelle vidéo') + ' de Silence, ça pousse !', fe = T.store.s.feuille || {};
    try {
      if (T.feuille && T.feuille.say && !T.modalStack.length && fe.level !== 'discrete') {
        T.feuille.say(txt, 'joie', { btns: [
          { l: 'Voir', main: true, f: function () { if (T.feuille.hideBubble) T.feuille.hideBubble(); if (location.hash === '#/silence/videos') { VL.loaded = false; T.render(); } else location.hash = '#/silence/videos'; } },
          { l: 'Plus tard', f: function () { if (T.feuille.hideBubble) T.feuille.hideBubble(); } }
        ] });
      }
    } catch (e) { /* Feuille absente : les pastilles suffisent */ }
    if (!T.modalStack.length && /^\/(accueil|silence)$/.test((T.cur && T.cur.path) || '')) { try { T.render(true); } catch (e) { /* rien */ } }
  }
  var checking = null;
  /* Au démarrage et au retour de connexion : au plus une fois toutes les 6 heures, jamais hors connexion, et seulement si la section a déjà servi. */
  S.verifier = function (force) {
    var o = st();
    if (!netOk()) return Promise.resolve(0);
    if (!force && (!(o.cache || Object.keys(o.known).length) || Date.now() - (o.nouvAt || 0) < 6 * 3600000)) return Promise.resolve(0);
    if (checking) return checking;
    checking = S.liste({}).then(function (r) {
      var fresh = r.nouvelles || [];
      if (fresh.length && VL.loaded) { var have = {}; VL.videos.forEach(function (v) { have[v.id] = 1; }); r.videos.forEach(function (v) { if (fresh.indexOf(v.id) >= 0 && !have[v.id]) VL.videos.push(v); }); }
      if (fresh.length) announce(fresh.length);
      return fresh.length;
    }, function () { return 0; }).then(function (n) { checking = null; return n; });
    return checking;
  };
  S.boot = function () {
    S.caps();
    return S.nettoyerAuto().then(function () { return S.verifier(false); }, function () { return 0; });
  };
  window.addEventListener('tifa-net', function (e) {
    var d = (e && e.detail) || {};
    if (d.ok) S.verifier(false);
    if (CURF && $('sl-flist') && /^#\/silence\/(enfants|emissions)$/.test(location.hash)) { if (d.ok) { FT[CURF].loaded = false; loadF(CURF); } else drawF(CURF); }
    if (CUR.id && $('sl-player') && /^#\/silence\/v\//.test(location.hash)) {
      refreshActions(CUR.id);
      var box = $('sl-player');
      if (box.classList.contains('sl-natif')) natifUi(box, CUR.id, PL);
      else if (d.ok && box.querySelector('.sl-fail')) openVideo(CUR.id);
    }
  });

  /* Recherche principale de l'appli (#/trouver) : titres des vidéos en mémoire et notes, sans connexion. */
  S.chercher = function (q) {
    var words = T.norm(String(q || '').slice(0, 80)).split(' ').filter(Boolean).slice(0, 6), out = { videos: [], ftv: [], notes: [] };
    if (!words.length) return out;
    var o = st(), pool = [], seenId = {};
    [VL.videos, o.cache ? o.cache.videos : []].forEach(function (arr) { arr.forEach(function (v) { if (v && !seenId[v.id]) { seenId[v.id] = 1; pool.push(v); } }); });
    Object.keys(o.meta).forEach(function (id) { if (!isFtv(id) && !seenId[id] && o.meta[id].titre) { seenId[id] = 1; pool.push(vidOf(id)); } });
    out.videos = sortList(pool.filter(function (v) { var t = T.norm(v.titre); return v.titre && words.every(function (w) { return t.indexOf(w) >= 0; }); }), 'recent').slice(0, 6);
    out.ftv = sortList(ftvPool().filter(function (v) { var t = T.norm(v.titre + ' ' + v.emission); return words.every(function (w) { return t.indexOf(w) >= 0; }); }), 'recent').slice(0, 6);
    out.notes = o.notes.filter(function (n) { return n.texte.trim(); }).map(function (n) { return { n: n, v: vidOf(n.vid) }; }).filter(function (x) {
      var t = T.norm(x.n.texte + ' ' + x.v.titre); return words.every(function (w) { return t.indexOf(w) >= 0; });
    }).slice(0, 6);
    return out;
  };
  S.rechercheHtml = function (q) {
    var r = S.chercher(q), h = '';
    if (r.videos.length) h += '<h3>Vidéos Silence, ça pousse !</h3>' + r.videos.map(function (v) {
      return '<a class="item" href="#/silence/v/' + esc(v.id) + '"><b>' + esc(v.titre) + '</b><i>' + esc([fmtDate(v.date), fmtDur(v.duree)].filter(Boolean).join(' · ') || 'Silence, ça pousse !') + '</i></a>';
    }).join('');
    if (r.ftv.length) h += '<h3>Vidéos France.tv</h3>' + r.ftv.map(function (v) {
      return '<a class="item" href="#/silence/' + v.rub + '"><b>' + esc(v.titre) + '</b><i>' + esc([v.emission, fmtDur(v.duree)].filter(Boolean).join(' · ') || 'France.tv') + '</i></a>';
    }).join('');
    if (r.notes.length) h += '<h3>Mes notes</h3>' + r.notes.map(function (x) {
      return '<a class="item" href="#/silence/v/' + esc(x.v.id) + '"><b>' + esc(x.v.titre) + '</b><i>' + esc(clip(x.n.texte.replace(/\s+/g, ' '), 90)) + '</i></a>';
    }).join('');
    return h;
  };

  /* =================================================================
     Export / import avec le dossier « Mon jardin »
     ================================================================= */
  S.exportData = function () {
    var o = st(), notes = o.notes.filter(function (n) { return n.texte.trim(); }), ids = {}, listes = o.listes.filter(function (l) { return l.id !== PROG || l.ids.length; }), pl = Object.keys(o.plantes);
    o.fav.forEach(function (i) { ids[i] = 1; }); listes.forEach(function (l) { l.ids.forEach(function (i) { ids[i] = 1; }); });
    notes.forEach(function (n) { ids[n.vid] = 1; }); o.hist.forEach(function (h) { ids[h.id] = 1; }); Object.keys(o.pos).forEach(function (i) { ids[i] = 1; }); pl.forEach(function (i) { ids[i] = 1; });
    if (!o.fav.length && !listes.length && !notes.length && !o.hist.length && !Object.keys(o.pos).length && !pl.length) return null;
    var meta = {}; Object.keys(ids).forEach(function (i) { if (o.meta[i]) meta[i] = o.meta[i]; });
    return JSON.parse(JSON.stringify({ v: 1, fav: o.fav, listes: listes, notes: notes, hist: o.hist, pos: o.pos, meta: meta, plantes: o.plantes }));
  };
  /* Ajoute sans rien effacer ; rend le nombre d'éléments ajoutés. */
  S.importData = function (d) {
    if (!isObj(d)) return 0;
    var o = st(), n = 0;
    (Array.isArray(d.fav) ? d.fav : []).slice(0, 2000).forEach(function (id) { if (validKey(id) && o.fav.indexOf(id) < 0) { o.fav.push(id); n++; } });
    (Array.isArray(d.listes) ? d.listes : []).slice(0, 100).forEach(function (l) {
      if (!isObj(l) || typeof l.nom !== 'string' || !l.nom.trim()) return;
      var mine = (typeof l.id === 'string' && getList(l.id)) || listByName(l.nom);
      if (!mine) { mine = { id: typeof l.id === 'string' && l.id ? clip(l.id, 40) : T.uid(), nom: clip(l.nom, 40), ids: [] }; o.listes.push(mine); n++; }
      (Array.isArray(l.ids) ? l.ids : []).slice(0, 2000).forEach(function (id) { if (validId(id) && mine.ids.indexOf(id) < 0) { mine.ids.push(id); n++; } });
    });
    var have = {}; o.notes.forEach(function (x) { have[x.id] = 1; });
    (Array.isArray(d.notes) ? d.notes : []).slice(0, 2000).forEach(function (x) {
      if (!isObj(x) || typeof x.id !== 'string' || !x.id || have[x.id] || !validId(x.vid) || typeof x.texte !== 'string' || !x.texte.trim()) return;
      have[x.id] = 1; o.notes.push({ id: clip(x.id, 40), vid: x.vid, t: +x.t || Date.now(), texte: clip(x.texte, 2000) }); n++;
    });
    var hh = {}; o.hist.forEach(function (x) { hh[x.id] = 1; });
    (Array.isArray(d.hist) ? d.hist : []).slice(0, 200).forEach(function (x) { if (isObj(x) && validKey(x.id) && !hh[x.id] && o.hist.length < 200) { hh[x.id] = 1; o.hist.push({ id: x.id, t: +x.t || 0 }); n++; } });
    if (isObj(d.pos)) Object.keys(d.pos).slice(0, 2000).forEach(function (id) { if (validKey(id) && !o.pos[id] && +d.pos[id] > 0) { o.pos[id] = Math.floor(+d.pos[id]); n++; } });
    if (isObj(d.plantes)) Object.keys(d.plantes).slice(0, 2000).forEach(function (id) {
      if (!validId(id) || !Array.isArray(d.plantes[id])) return;
      var cur = o.plantes[id] = o.plantes[id] || [];
      d.plantes[id].slice(0, 30).forEach(function (pid) { if (typeof pid === 'string' && pid && pid.length <= 60 && cur.indexOf(pid) < 0) { cur.push(pid); n++; } });
      if (!cur.length) delete o.plantes[id];
    });
    if (isObj(d.meta)) Object.keys(d.meta).slice(0, 3000).forEach(function (id) { var m = d.meta[id]; if (validKey(id) && isObj(m) && !o.meta[id]) {
      o.meta[id] = { titre: clip(m.titre || '', 200), date: normDate(m.date), duree: toSec(m.duree) };
      if (isFtv(id)) { var mm = o.meta[id]; mm.emission = clip(m.emission || '', 200); mm.image = okUrl(m.image); mm.page = okUrl(m.page); mm.domaine = clip(m.domaine || '', 60); mm.rub = m.rub === 'emissions' ? 'emissions' : 'enfants'; }
    } });
    return n;
  };
  S.snapshot = function () { return JSON.stringify(T.store.s.silence == null ? null : T.store.s.silence); };
  S.restore = function (json) { T.store.s.silence = JSON.parse(json); cleanedFor = null; };
})();
