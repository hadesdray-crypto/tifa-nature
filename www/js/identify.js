/* Tifa Nature - photo, reconnaissance des plantes (Pl@ntNet en ligne) et mode guidé sans connexion. */
(function () {
  'use strict';
  var T = window.T, I = T.ident = { photo: null, blob: null, organ: 'auto', busy: false, results: null, error: '', guide: { cat: '', lieu: '', fleurit: '' }, photos: [], lectures: [], etat: '', lieuPhoto: '', refus: {}, imgs: {}, web: '', vu: { coul: '', taille: '' } };
  var PN = T.plantnet = {};
  var ORGANS = [['auto', 'Je ne sais pas'], ['leaf', 'Feuille'], ['flower', 'Fleur'], ['fruit', 'Fruit'], ['bark', 'Écorce']];

  function dataUrlToBlob(u) {
    try {
      var p = u.split(','), mime = (p[0].match(/:(.*?);/) || [0, 'image/jpeg'])[1], bin = atob(p[1]), n = bin.length, a = new Uint8Array(n);
      while (n--) a[n] = bin.charCodeAt(n);
      return new Blob([a], { type: mime });
    } catch (e) { return null; }
  }

  /* ---------- Photo (commun à la reconnaissance et au diagnostic) ---------- */
  T.photoFlow = function (target, source) {
    T.native.photo(source).then(function (url) { return T.shrink(url, 1280); }).then(function (r) {
      target.photo = r.dataUrl; target.blob = r.blob || dataUrlToBlob(r.dataUrl); target.results = null; target.error = ''; if (target.lire) target.lire(); T.render(true);
    }).catch(function (e) {
      target.ajout = false; if (e && e.message === 'annule') return;
      T.toast('La photo n\'a pas pu être prise. Réessayez, ou choisissez une photo dans la galerie.', 3600);
    });
  };
  T.photoCard = function (target, ctx, title, intro) {
    var h = '<div class="card"><h2>' + T.esc(title) + '</h2><p>' + T.esc(intro) + '</p>';
    h += '<div class="row"><button class="btn primary grow" data-act="photoget" data-ctx="' + ctx + '" data-src="camera">Prendre une photo</button><button class="btn grow" data-act="photoget" data-ctx="' + ctx + '" data-src="gallery">Choisir une photo</button></div>';
    if (target.photo) h += '<img class="photo" alt="Votre photo" src="' + T.esc(target.photo) + '">';
    return h;
  };
  T.act.photoget = function (el) { T.photoFlow(el.getAttribute('data-ctx') === 'diag' ? T.diag : I, el.getAttribute('data-src')); };

  /* ---------- Service Pl@ntNet ---------- */
  PN.key = function () { var u = T.store && T.store.s && T.store.s.plantnet; return (u && u.key) || T.cfg.PLANTNET_API_KEY || ''; };
  PN.status = function () {
    if (!PN.key()) return 'nokey';
    if (!(T.net ? T.net.ok() : T.native.online)) return 'offline';
    return 'ok';
  };
  PN.post = function (path, field, blob, organ) {
    var url = T.cfg.PLANTNET_URL + path + '?api-key=' + encodeURIComponent(PN.key()) + '&lang=fr&nb-results=5';
    function build() { var fd = new FormData(); fd.append(field, blob, 'photo.jpg'); fd.append('organs', organ || 'auto'); return fd; }
    function parse(status, text) {
      if (status === 404) return { results: [] };
      if (status < 200 || status >= 300) { var e = new Error('http ' + status); e.status = status; throw e; }
      return JSON.parse(text);
    }
    function viaFetch() {
      var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 30000);
      return fetch(url, { method: 'POST', body: build(), signal: ctl ? ctl.signal : undefined }).then(function (r) { clearTimeout(to); return r.text().then(function (t) { return parse(r.status, t); }); }, function (e) { clearTimeout(to); throw e; });
    }
    function viaXhr() {
      return new Promise(function (resolve, reject) {
        var x = new XMLHttpRequest(); x.open('POST', url); x.timeout = 30000;
        x.onload = function () { try { resolve(parse(x.status, x.responseText)); } catch (e) { reject(e); } };
        x.onerror = function () { reject(new Error('reseau')); }; x.ontimeout = function () { reject(new Error('delai')); };
        x.send(build());
      });
    }
    return viaFetch().catch(function (e) { if (e && e.status) throw e; return viaXhr(); });   /* cascade : fetch puis XHR */
  };
  PN.identify = function (blob, organ) { return PN.post('/v2/identify/all', 'images', blob, organ); };
  PN.diagnose = function (blob, organ) { return PN.post('/v2/diseases/identify', 'image', blob, organ); };

  /* ---------- Reconnaissance : correspondance avec les fiches de l'appli ---------- */
  function localMatch(sci, commons) {
    var c0 = T.catalogue && (T.catalogue.fiche(sci) || (T.catalogue.trouver(sci) && T.catalogue.plante(T.catalogue.trouver(sci)))); if (c0) return c0;
    var s = T.norm(sci).split(' ').slice(0, 2).join(' '), i, p, names = (commons || []).map(T.norm);
    for (i = 0; i < T.D.plantes.length; i++) {
      p = T.D.plantes[i]; var l = T.norm(p.latin);
      if (s && (l.indexOf(s) === 0 || s.indexOf(l.split(' ').slice(0, 2).join(' ')) === 0)) return p;
    }
    for (i = 0; i < T.D.plantes.length; i++) {
      p = T.D.plantes[i]; var all = [T.norm(p.nom)].concat((p.synonymes || []).map(T.norm));
      if (names.some(function (n) { return all.indexOf(n) >= 0; })) return p;
    }
    return null;
  }
  function resultCard(r) {
    var sp = r.species || {}, sci = sp.scientificNameWithoutAuthor || sp.scientificName || 'Nom inconnu', cn = (sp.commonNames || []).slice(0, 3), pct = Math.round((r.score || 0) * 100);
    var lp = localMatch(sci, cn), title = cn[0] || sci;
    return '<div class="card"><h3>' + T.esc(title) + '</h3><p class="muted small"><i>' + T.esc(sci) + '</i>' + (sp.family && sp.family.scientificNameWithoutAuthor ? ' - famille ' + T.esc(sp.family.scientificNameWithoutAuthor) : '') + '</p>' +
      '<div class="tags"><span class="tag ' + (pct >= 60 ? 'ok' : (pct >= 30 ? 'warn' : '')) + '">Certitude : ' + pct + ' %</span></div>' +
      (lp ? '<a class="btn primary block" href="#/plante/' + T.esc(lp.id) + '">Voir la fiche : ' + T.esc(lp.nom) + '</a>' : '<button class="btn block" data-act="searchfor" data-q="' + T.esc(cn[0] || sci.split(' ')[0]) + '">Chercher dans l\'application</button>') + '</div>';
  }

  /* ---------- Mode guidé hors connexion ---------- */
  var G_CATS = [['', 'Je ne sais pas'], ['legume', 'Légume'], ['aromatique', 'Aromatique'], ['fleur', 'Fleur'], ['arbuste', 'Arbuste'], ['grimpante', 'Grimpante'], ['interieur', 'Plante d\'intérieur'], ['fruitier', 'Fruitier'], ['succulente', 'Succulente'], ['ombre', 'Plante d\'ombre']];
  var G_LIEU = [['', 'Je ne sais pas'], ['plein_soleil', 'Dehors, plein soleil'], ['mi_ombre', 'Dehors, mi-ombre'], ['ombre', 'Dehors, ombre'], ['interieur', 'À l\'intérieur']];
  function guided() {
    var g = I.guide, m = T.monthNow();
    var list = T.D.plantes.filter(function (p) {
      if (g.cat && p.categorie !== g.cat) return false;
      if (g.lieu === 'interieur' && !p.interieur) return false;
      if (g.lieu && g.lieu !== 'interieur' && (p.soleil || []).indexOf(g.lieu) < 0) return false;
      if (g.fleurit === 'oui' && (p.floraison || []).indexOf(m) < 0) return false;
      if (g.fleurit === 'non' && (p.floraison || []).indexOf(m) >= 0) return false;
      return true;
    });
    return list;
  }
  function chipsFor(opts, cur, key) { return '<div class="chips">' + opts.map(function (o) { return '<button class="chip' + (cur === o[0] ? ' on' : '') + '" data-act="gset" data-key="' + key + '" data-val="' + T.esc(o[0]) + '" aria-pressed="' + (cur === o[0]) + '">' + T.esc(o[1]) + '</button>'; }).join('') + '</div>'; }
  T.act.gset = function (el) { I.guide[el.getAttribute('data-key')] = el.getAttribute('data-val'); T.render(true); };

  /* ---------- Lecture de la photo par le moteur de l'application (sans connexion) ---------- */
  I.lire = function () {
    var u = I.photo; if (!u) return;
    if (I.photos.length >= 4) { I.photos = []; I.lectures = []; }
    if (!I.ajout) { I.photos = []; I.lectures = []; I.refus = {}; I.imgs = {}; I.vu = { coul: '', taille: '' }; }
    I.ajout = false; I.photos.push(u); I.results = null; I.error = ''; I.web = ''; I.mauvaise = '';
    analyser(u);
  };
  /* IA en ligne : seulement si la personne l'a branchée */
  function demanderIA() {
    var l = I.photos.slice(); I.ia = null; I.iaErr = '';
    if (!T.ia || !T.ia.active()) { I.iaEtat = ''; return; }
    if (!T.ia.prete()) { I.iaEtat = 'non'; return; }
    I.iaEtat = 'cours';
    T.ia.regarder(l).then(function (r) { if (I.photos.length !== l.length || I.photos[0] !== l[0]) return; I.ia = r; I.iaEtat = r.rien ? 'rien' : 'fait'; peindre(); }, function (e) { if (I.photos[0] !== l[0]) return; I.iaErr = T.ia.pourquoi(e); I.iaEtat = 'rate'; peindre(); });
  }
  T.act.iaencore = function () { demanderIA(); T.render(true); };
  function carteIA() {
    var r = I.ia; if (!r || r.rien) return '';
    var p = T.ia.fiche(r.latin, r.plante, r.noms), h = '<div class="card piste"><p class="small muted" style="margin-bottom:0">Reconnue par ' + T.esc(r.ia) + '</p><h3 style="margin-top:.1rem">' + T.esc(r.plante || r.latin) + '</h3><p class="muted small"><i>' + T.esc(r.latin) + '</i></p>' + (r.certitude ? '<div class="tags"><span class="tag ' + (/forte/i.test(r.certitude) ? 'ok' : 'warn') + '">Certitude ' + T.esc(String(r.certitude).slice(0, 20)) + '</span></div>' : '') + (r.indices ? '<p>' + T.esc(String(r.indices).slice(0, 400)) + '</p>' : '');
    if (p) h += '<a class="btn primary block" href="#/plante/' + T.esc(p.id) + '">Voir sa fiche et ses maladies</a>';
    if (r.cause) h += '<details class="more"><summary>Elle a peut-être un problème</summary>' + T.ia.carteSante(r) + '</details>';
    var a = (Array.isArray(r.autres) ? r.autres : []).slice(0, 3).filter(function (x) { return x && (x.plante || x.latin); });
    if (a.length) h += '<p class="lbl">Ou peut-être</p><div class="chips">' + a.map(function (x) { return '<button class="chip" data-act="searchfor" data-q="' + T.esc(String(x.latin || x.plante).slice(0, 60)) + '">' + T.esc(String(x.plante || x.latin).slice(0, 60)) + '</button>'; }).join('') + '</div>';
    return h + '<p class="small muted">Une intelligence artificielle peut se tromper : comparez avec la fiche.</p></div>';
  }
  function analyser(u) {
    I.etat = 'cours'; demanderIA();
    var q = T.modele && I.force !== u ? T.modele.qualite(u).then(function (r) { return r.lumiere < 32 ? 'sombre' : (r.nettete < 9 ? 'floue' : ''); }, function () { return ''; }) : Promise.resolve('');
    q.then(function (m) {
      if (I.photos.indexOf(u) < 0) return;
      I.mauvaise = m;
      return T.reco.lire(u).then(function (r) { if (I.photos.indexOf(u) < 0) return; I.lectures.push(r); I.etat = 'fini'; peindre(); images(); });
    }).catch(function () { if (I.photos.indexOf(u) >= 0) { I.etat = 'erreur'; peindre(); } });
  }
  function peindre() { if (/^#\/photo(\?|$)/.test(location.hash)) T.render(true); }
  function pistes() { return I.lectures.length ? T.reco.classer(I.lectures, I.lieuPhoto, I.vu).filter(function (r) { return !I.refus[r.latin]; }) : []; }
  /* photos de comparaison : seul le nom de la plante est demandé à Wikipédia */
  function images() {
    if (!T.web || !T.web.ok()) { I.web = 'non'; peindre(); return; }
    var l = pistes().slice(0, 4).filter(function (r) { return I.imgs[r.latin] === undefined; });
    if (!l.length) { I.web = 'fait'; peindre(); return; }
    I.web = 'cours'; peindre();
    Promise.all(l.map(function (r) { return T.web.parLatin(r.latin).then(function (w) { I.imgs[r.latin] = w; return true; }, function () { return false; }); })).then(function (o) { I.web = o.some(Boolean) ? 'fait' : 'rate'; peindre(); });
  }
  T.act.ilieu = function (el) { I.lieuPhoto = el.getAttribute('data-val'); T.render(true); images(); };
  T.act.inon = function (el) { I.refus[el.getAttribute('data-l')] = true; T.render(true); images(); };
  T.act.iplus = function (el) { if (I.etat === 'cours') return; I.ajout = true; T.photoFlow(I, el.getAttribute('data-src')); };
  T.act.irelance = function () { I.force = I.photo; I.lectures = []; I.photos = [I.photo]; analyser(I.photo); T.render(true); };
  T.act.iimages = function () { images(); };
  var DIT = { certaine: ['Certaine', 'ok'], sure: ['Très probable', 'ok'], probable: ['Probable', 'ok'], possible: ['Possible', 'warn'], non: ['Peu sûr', ''] };
  function piste(r, n, niv) {
    var p = T.catalogue.fiche(r.latin) || T.catalogue.plante(T.catalogue.trouver(r.latin)), w = I.imgs[r.latin], nom = p.simple && !(p.synonymes.length || p.nom !== p.latin) && w && w.noms[0] ? w.noms[0] : p.nom, noms = T.catalogue.noms(p).slice(1, 5), d = n ? (r.score >= 0.12 ? DIT.possible : DIT.non) : DIT[niv];
    var img = w && w.image ? '<img alt="Photo de référence" src="' + T.esc(w.image) + '">' : '<span class="vide">' + (I.web === 'cours' ? 'Photo en cours de recherche…' : (I.web === 'non' ? 'Photo de comparaison : avec internet' : 'Pas de photo trouvée')) + '</span>';
    return '<div class="card piste"><h3>' + T.esc(nom) + '</h3><p class="muted small"><i>' + T.esc(r.latin) + '</i></p>' + (noms.length ? '<p class="small">Aussi appelée : ' + T.esc(noms.join(', ')) + '</p>' : '') +
      '<div class="tags"><span class="tag ' + d[1] + '">' + d[0] + ' : ' + Math.max(1, Math.min(99, Math.round(r.score * 100))) + ' %</span>' + (p.toxique && p.toxique.chatChien ? '<span class="tag bad">Toxique</span>' : '') + '</div>' +
      '<div class="compare"><figure><img alt="Votre photo" src="' + T.esc(I.photos[I.photos.length - 1]) + '"><figcaption>Votre photo</figcaption></figure><figure>' + img + '<figcaption>' + T.esc(nom) + '</figcaption></figure></div>' +
      '<a class="btn primary block" href="#/plante/' + T.esc(p.id) + '">C\'est elle : voir sa fiche</a><div class="row" style="margin-top:.5rem"><a class="btn grow" href="#/maladie?plante=' + T.esc(p.id) + '">Elle est malade</a><button class="btn grow" data-act="inon" data-l="' + T.esc(r.latin) + '">Ce n\'est pas elle</button></div></div>';
  }
  function question(k, t, o) { return '<label class="lbl">' + t + '</label><div class="chips">' + o.map(function (x) { var on = I.vu[k] === x[0]; return '<button class="chip' + (on ? ' on' : '') + '" data-act="ivu" data-key="' + k + '" data-val="' + x[0] + '" aria-pressed="' + on + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  T.act.ivu = function (el) { I.vu[el.getAttribute('data-key')] = el.getAttribute('data-val'); T.render(true); images(); };
  /* la photo la plus utile à demander maintenant */
  var SUITE = ['', 'la plante entière, d\'un peu plus loin', 'le dessus d\'une feuille, de tout près', 'une fleur, un fruit ou la tige'];
  function lecture() {
    var l = pistes(), niv = T.reco.niveau(l, I.lectures.length), sur = niv === 'certaine' || niv === 'sure', e = [], h = '';
    var nb = l.filter(function (r) { return r.score >= 0.05; }).length || Math.min(l.length, 3); nb = Math.min(4, niv === 'certaine' ? 1 : (niv === 'sure' ? Math.min(nb, 2) : nb));
    e.push(I.etat === 'cours' ? { t: 'Lecture de la photo', s: 'cours', d: 'Votre téléphone compare la photo à 1 569 plantes, sans internet. Quelques secondes.' } : (I.etat === 'erreur' ? { t: 'Lecture de la photo', s: 'non', d: 'La lecture n\'a pas pu se faire sur ce téléphone.' } : { t: 'Lecture de la photo', s: l.length ? 'fait' : 'rien', d: l.length ? 'Comparée à 1 569 plantes, sans internet.' : 'Plus aucune piste.' }));
    if (I.etat === 'fini') e.push(I.web === 'cours' ? { t: 'Photos de comparaison sur internet', s: 'cours', d: 'Je cherche ces plantes sur Wikipédia…' } : (I.web === 'fait' ? { t: 'Photos de comparaison sur internet', s: 'fait', d: 'Comparez avec votre photo.' } : { t: 'Photos de comparaison sur internet', s: 'non', d: I.web === 'non' ? 'Pas de connexion : les noms restent valables.' : 'Internet n\'a pas répondu.' }));
    if (I.iaEtat) e.splice(1, 0, { t: 'Lecture par l\'IA sur internet', s: { cours: 'cours', fait: 'fait', rien: 'rien', rate: 'non', non: 'non' }[I.iaEtat], d: { cours: T.ia.nom() + ' regarde la photo…', fait: 'Réponse reçue.', rien: 'L\'IA ne voit pas de plante sur cette photo.', rate: I.iaErr, non: 'Pas de connexion internet.' }[I.iaEtat] });
    h += T.etapes(e) + (I.iaEtat === 'rate' ? '<button class="btn block" data-act="iaencore">Redemander à l\'IA</button>' : '') + carteIA();
    if (I.etat === 'erreur') return h + '<button class="btn block" data-act="irelance">Réessayer</button>';
    if (I.etat !== 'fini') return h;
    if (I.mauvaise) h += '<div class="notice warn">La photo est ' + (I.mauvaise === 'sombre' ? 'trop sombre' : 'un peu floue') + ' : le résultat est moins sûr. Reprenez-la à la lumière du jour, sans bouger.</div>';
    h += '<label class="lbl">Où est cette plante ?</label>' + '<div class="chips">' + [['', 'Je ne sais pas'], ['i', 'Dans la maison'], ['d', 'Dehors']].map(function (o) { return '<button class="chip' + (I.lieuPhoto === o[0] ? ' on' : '') + '" data-act="ilieu" data-val="' + o[0] + '" aria-pressed="' + (I.lieuPhoto === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
    if (niv !== 'certaine') h += '<details class="more"' + (I.vu.coul || I.vu.taille ? ' open' : '') + '><summary>M\'aider avec deux questions</summary>' + question('coul', 'De quelle couleur sont ses fleurs ?', [['', 'Pas de fleurs'], ['blanc', 'Blanches'], ['jaune', 'Jaunes'], ['orange', 'Orange'], ['rose', 'Roses'], ['rouge', 'Rouges'], ['violet', 'Violettes'], ['bleu', 'Bleues']]) + question('taille', 'Quelle est sa taille ?', [['', 'Je ne sais pas'], ['petite', 'Sous le genou'], ['moyenne', 'Entre genou et épaule'], ['grande', 'Plus grande que moi']]) + '</details>';
    if (!sur && T.ia) h += T.ia.invite();
    if (I.ia && !I.ia.rien) h += '<h3>Ce que l\'application voit toute seule</h3>';
    if (niv === 'non') h += '<div class="notice warn"><b>Je ne suis pas sûr.</b> Aucune plante ne ressort nettement. Voici les moins éloignées. Une deuxième photo aide beaucoup.</div>';
    else if (niv === 'certaine') h += '<div class="notice ok"><b>Plante reconnue, c\'est certain.</b> Plusieurs photos disent la même chose.</div>';
    else if (niv === 'sure') h += '<div class="notice ok"><b>Plante reconnue.</b> ' + (I.photos.length < 2 ? 'Une deuxième photo, et j\'en serai certaine.' : 'Vérifiez avec la photo de comparaison.') + '</div>';
    else h += '<div class="notice"><b>' + (nb > 1 ? 'Plusieurs plantes se ressemblent.' : 'Une piste ressort.') + '</b> Comparez les photos, ou ajoutez une deuxième photo.</div>';
    h += l.slice(0, nb).map(function (r, i) { return piste(r, i, niv); }).join('');
    if (I.photos.length < 4) h += '<div class="card"><h3>' + (niv === 'certaine' ? 'Encore une photo, si vous voulez' : 'Photo ' + (I.photos.length + 1) + ' : pour être plus sûre') + '</h3><p>Photographiez <b>' + SUITE[I.photos.length] + '</b>. C\'est ce qui aide le plus : l\'application met toutes les photos ensemble.</p>' + (I.photos.length > 1 ? '<div class="mini">' + I.photos.map(function (u) { return '<img alt="Photo ajoutée" src="' + T.esc(u) + '">'; }).join('') + '</div>' : '') + '<div class="row"><button class="btn grow" data-act="iplus" data-src="camera">Prendre une autre photo</button><button class="btn grow" data-act="iplus" data-src="gallery">Choisir une autre photo</button></div></div>';
    return h;
  }
  T.act.inom = function () { var i = document.getElementById('i-nom'), v = i ? i.value.trim() : ''; if (!v) { T.toast('Écrivez d\'abord le nom de la plante.'); return; } T.act.searchfor({ getAttribute: function () { return v; } }); };
  T.act.organ = function (el) { I.organ = el.getAttribute('data-val'); T.render(true); };
  T.act.identreset = function () { I.photo = null; I.blob = null; I.results = null; I.error = ''; I.guide = { cat: '', lieu: '', fleurit: '' }; I.photos = []; I.lectures = []; I.etat = ''; I.refus = {}; I.imgs = {}; I.web = ''; I.lieuPhoto = ''; I.mauvaise = ''; I.ajout = false; I.ia = null; I.iaEtat = ''; I.iaErr = ''; T.render(); };
  T.act.identgo = function () {
    if (!I.photo || !I.blob) { T.toast('Prenez d\'abord une photo.'); return; }
    if (PN.status() !== 'ok') { T.toast('La reconnaissance par photo n\'est pas disponible pour le moment.'); return; }
    I.busy = true; I.error = ''; I.results = null; T.render(true);
    PN.identify(I.blob, I.organ).then(function (j) { I.results = (j && j.results) || []; }, function (e) {
      I.error = (e && (e.status === 401 || e.status === 403)) ? 'Votre clé n\'est plus acceptée. Remettez-en une depuis « Reconnaissance précise ».' : (e && e.status === 429) ? 'Le service de reconnaissance est très demandé aujourd\'hui. Réessayez plus tard.' : 'La reconnaissance n\'a pas pu se faire (connexion ou service indisponible). La lecture faite par l\'application reste affichée.';
    }).then(function () { I.busy = false; T.render(true); });
  };

  T.route(/^\/photo$/, 'trouver', function () {
    var st = PN.status(), online = st === 'ok', h = '';
    /* Étape 1 : la photo */
    h += T.photoCard(I, 'ident', 'Étape 1 : la photo', 'Une feuille ou une fleur, bien nette, à la lumière du jour, qui remplit presque tout l\'écran. L\'application la reconnaît toute seule.').replace('<h2>Étape 1', '<h2><span class="step-n">1</span>Étape 1');
    h += '</div>';
    /* Étape 2 : le résultat (moteur de l'application, puis Pl@ntNet si la personne l'a branché) */
    if (I.photo && I.etat) h += '<h2><span class="step-n">2</span>Étape 2 : le résultat</h2>' + lecture();
    else h += '<div class="card"><h2><span class="step-n">2</span>Étape 2 : le résultat</h2><p class="muted">Il s\'affiche ici tout seul, quelques secondes après la photo. Pas besoin d\'internet.</p></div>';
    if (st !== 'nokey' && I.photo) {
      h += '<div class="card"><h3>Deuxième avis en ligne : Pl@ntNet</h3>';
      if (online) h += '<label class="lbl">Que montre la photo ?</label><div class="chips">' + ORGANS.map(function (o) { return '<button class="chip' + (I.organ === o[0] ? ' on' : '') + '" data-act="organ" data-val="' + o[0] + '" aria-pressed="' + (I.organ === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div><button class="btn block" data-act="identgo"' + (I.busy ? ' disabled' : '') + '>Demander à Pl@ntNet</button>';
      else h += T.net.btn('Demander à Pl@ntNet', 'identgo', 'block', '', 'La lecture ci-dessus marche sans connexion.');
      if (I.busy) h += T.etapes([{ t: 'Recherche sur internet', s: 'cours', d: 'La photo est envoyée à Pl@ntNet…' }]);
      if (I.error) h += '<div class="notice bad">' + T.esc(I.error) + '</div>';
      if (I.results) {
        if (!I.results.length) h += '<div class="notice warn">Pl@ntNet n\'a pas reconnu cette photo. Essayez une photo plus nette, avec une seule feuille ou fleur bien visible.</div>';
        else h += '<h3>Résultats possibles</h3><p class="muted small">Propulsé par Pl@ntNet. Résultat indicatif : comparez toujours avec la fiche et votre plante.</p>' + I.results.slice(0, 4).map(resultCard).join('');
      }
      h += '</div>';
    }
    h += '<div class="card"><h3>Vous connaissez son nom ?</h3><label class="lbl" for="i-nom">Nom de la plante, même mal écrit</label><input id="i-nom" class="field" type="search" autocomplete="off" maxlength="80" placeholder="Par exemple : misère, lierre du diable"><button class="btn block" style="margin-top:.5rem" data-act="inom">Trouver par son nom</button></div>';
    /* Sans photo : questions, liste affichée seulement quand elle est courte */
    var cand = guided(), anyG = I.guide.cat || I.guide.lieu || I.guide.fleurit;
    h += '<details class="more"' + (anyG || !I.photo ? ' open' : '') + '><summary>Sans photo : répondre à 3 questions</summary><div class="card"><h3>Mode guidé</h3>' +
      '<label class="lbl">Quel genre de plante ?</label>' + chipsFor(G_CATS, I.guide.cat, 'cat') +
      '<label class="lbl">Où pousse-t-elle ?</label>' + chipsFor(G_LIEU, I.guide.lieu, 'lieu') +
      '<label class="lbl">Fleurit-elle en ce moment ?</label>' + chipsFor([['', 'Je ne sais pas'], ['oui', 'Oui'], ['non', 'Non']], I.guide.fleurit, 'fleurit');
    if (anyG) {
      if (!cand.length) h += '<div class="notice warn">Aucune fiche ne correspond. Changez une réponse (par exemple « Je ne sais pas »).</div>';
      else if (cand.length > 15) h += '<div class="notice">Encore ' + cand.length + ' plantes possibles : c\'est trop pour choisir. Répondez à une autre question, ou prenez une photo.</div>';
      else h += '<h3>' + cand.length + ' piste' + (cand.length > 1 ? 's' : '') + '</h3>' + cand.map(T.search.item).join('');
    }
    h += '</div></details>';
    /* Étape 3 : que faire ensuite */
    h += '<div class="card"><h2><span class="step-n">3</span>Étape 3 : que faire ensuite</h2><p class="muted small">Touchez la fiche de la plante trouvée pour savoir où la mettre et comment l\'arroser.</p>' +
      '<a class="btn block" href="#/trouver">Chercher la fiche d\'une plante</a>' +
      '<a class="btn block" style="margin-top:.5rem" href="#/maladie">Ma plante est malade</a>' +
      '<a class="btn block" style="margin-top:.5rem" href="#/pots">Voir Mes pots</a>' +
      ((I.photo || anyG || I.results) ? '<button class="btn block" style="margin-top:.5rem" data-act="identreset">Recommencer</button>' : '') + '</div>';
    /* Facultatif : la clé Pl@ntNet, jamais obligatoire */
    h += '<details class="more"><summary>Pour aller plus loin (facultatif)</summary><div class="card"><a class="btn block" href="#/ia">Brancher l\'IA</a><p style="margin-top:.7rem">Si vous le souhaitez, vous pouvez brancher gratuitement le service Pl@ntNet pour avoir un deuxième avis en ligne. Ce n\'est pas nécessaire : l\'application reconnaît déjà les photos toute seule.</p>' +
      '<a class="btn block" href="#/photo/precise">' + (st === 'nokey' ? 'Découvrir cette option' : 'Gérer ma clé Pl@ntNet') + '</a></div></details>';
    return { title: 'Reconnaître une plante', html: h };
  });
})();
