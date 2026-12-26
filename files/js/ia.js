/* Tifa Nature - « Brancher l'IA » : une seule page pour relier une intelligence artificielle en ligne (Gemini ou Agnès) avec sa propre clé gratuite.
   Une fois branchée, elle aide toute seule : photos difficiles, plantes malades, noms introuvables. Rien n'est envoyé tant que rien n'est branché. */
(function () {
  'use strict';
  var T = window.T, A = T.ia = {}, ST = { choix: 'gemini', val: '', msg: '', kind: '', busy: '' };
  var AGN = 'https://apihub.agnes-ai.com/v1/', GOO = 'https://generativelanguage.googleapis.com/v1beta/';
  var PG = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.6-flash'], PA = ['agnes-2.5-flash', 'agnes-3.0-flash', 'agnes-2.0-flash'];
  var NOM = { gemini: 'Gemini', agnes: 'Agnès' };
  function mag(q) { T.store.s = T.store.s || {}; return (T.store.s[q] = T.store.s[q] || {}); }
  function cle(q) { var x = T.store && T.store.s && T.store.s[q]; return (x && x.key) || ''; }
  A.branchees = function () { return ['gemini', 'agnes'].filter(cle); };
  A.active = function () { return A.branchees().length > 0; };
  A.prete = function () { return A.active() && (T.net ? T.net.ok() : T.native.online); };
  A.nom = function () { return A.branchees().map(function (q) { return NOM[q]; }).join(' et '); };

  function appel(url, tete, corps, ms) {
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 60000), h = Object.assign(corps ? { 'Content-Type': 'application/json' } : {}, tete);
    var limite = new Promise(function (_, ko) { setTimeout(function () { ko(new Error('delai')); }, (ms || 60000) + 500); });
    return Promise.race([fetch(url, { method: corps ? 'POST' : 'GET', headers: h, body: corps ? JSON.stringify(corps) : undefined, signal: ctl ? ctl.signal : undefined }).then(function (r) {
      return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) { /* réponse non lisible */ } if (!r.ok) { var x = new Error('http ' + r.status); x.status = r.status; x.det = String((j.error && j.error.message) || '').slice(0, 300); throw x; } return j; });
    }), limite]).then(function (v) { clearTimeout(to); return v; }, function (e) { clearTimeout(to); throw e; });
  }
  function lireJson(t) { t = String(t || ''); var i = t.indexOf('{'), k = t.lastIndexOf('}'); if (i < 0 || k < i) throw new Error('illisible'); return JSON.parse(t.slice(i, k + 1)); }
  function gemini(key, m, texte, photos) {
    var parts = [{ text: texte }].concat((photos || []).map(function (u) { var b = String(u).split(','); return { inline_data: { mime_type: (b[0].match(/:(.*?);/) || [0, 'image/jpeg'])[1], data: b[1] } }; }));
    return appel(GOO + 'models/' + encodeURIComponent(m) + ':generateContent', { 'x-goog-api-key': key }, { contents: [{ parts: parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.1 } }).then(function (j) {
      return lireJson(((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(function (p) { return p.text && !p.thought; }).map(function (p) { return p.text; }).join(''));
    });
  }
  function agnes(key, m, texte, photos) {
    var c = photos && photos.length ? [{ type: 'text', text: texte }].concat(photos.map(function (u) { return { type: 'image_url', image_url: { url: u } }; })) : texte;
    return appel(AGN + 'chat/completions', { Authorization: 'Bearer ' + key }, { model: m, temperature: 0.1, messages: [{ role: 'user', content: c }] }).then(function (j) { return lireJson((((j.choices || [])[0] || {}).message || {}).content); });
  }
  var PARLE = { gemini: gemini, agnes: agnes };
  /* Essaie chaque IA branchée et chacun de ses modèles, jusqu'à une réponse lisible */
  function demander(texte, photos) {
    var essais = [], der;
    A.branchees().forEach(function (q) { var s = mag(q), pref = q === 'gemini' ? PG : PA; (s.modeles && s.modeles.length ? s.modeles : pref).slice(0, 4).forEach(function (m) { essais.push([q, m]); }); });
    var morte = {};
    function suivant() {
      var e = essais.shift(); if (!e) return Promise.reject(der || new Error('aucune'));
      if (morte[e[0]]) return suivant();
      return PARLE[e[0]](cle(e[0]), e[1], texte, photos).then(function (r) { r.ia = NOM[e[0]]; return r; }, function (x) { der = x; if (x.status === 401 || x.status === 403) morte[e[0]] = 1; return suivant(); });
    }
    return suivant();
  }
  A.pourquoi = function (e) {
    return e && e.status === 429 ? 'Le nombre de demandes gratuites est atteint pour le moment. Réessayez plus tard.' : (e && (e.status === 401 || e.status === 403) ? 'La clé n\'est plus acceptée. Remettez-la dans « Brancher l\'IA ».' : 'L\'IA n\'a pas répondu. Réessayez dans un instant.');
  };
  function reduire(u) { return T.shrink(u, 1024).then(function (r) { return r.dataUrl; }); }
  var FORME = 'Réponds uniquement avec un objet JSON, sans autre texte : {"plante": "nom courant français, ou vide si ce n\'est pas une plante", "latin": "nom botanique genre et espèce", "noms": ["autres noms français"], "certitude": "forte, moyenne ou faible", "indices": "ce qui permet de la reconnaître sur la photo, une phrase", "autres": [{"plante": "", "latin": ""}], "etat": "saine, malade ou impossible à dire", "constat": "ce qui est visible, une ou deux phrases", "cause": "nom du problème le plus probable, ou vide", "famille": "maladie, insecte, carence, eau, lumiere ou autre", "gestes": ["3 à 5 gestes courts"], "verifier": ["1 à 3 choses à vérifier"]}';
  /* Photo(s) d'une même plante -> nom et état de santé */
  A.regarder = function (photos, connue) {
    return Promise.all(photos.slice(-3).map(reduire)).then(function (l) {
      return demander('Tu es botaniste et jardinier. ' + (l.length > 1 ? 'Ces photos montrent la même plante.' : 'Regarde cette photo.') + ' Elle peut être floue, sombre, ancienne ou mal cadrée : sers-toi de tous les indices (forme et disposition des feuilles, tiges, fleurs, fruits, baies, écorce, port). ' + (connue ? 'La personne dit que la plante est : ' + connue + '. ' : '') + 'Donne l\'espèce la plus probable et jusqu\'à trois autres possibilités. Ensuite, dis si elle paraît malade, attaquée par des insectes ou en manque de quelque chose. N\'invente pas de maladie si rien ne se voit. Français simple, pour un débutant. ' + FORME, l);
    }).then(function (r) { r.plante = txt(r.plante, 80); r.latin = txt(r.latin, 80).replace(/\s+/g, ' '); if (!r.plante && !r.latin) r.rien = true; return r; });
  };
  /* Nom introuvable -> nom botanique */
  A.quelNom = function (q) {
    return demander('Quelle plante appelle-t-on « ' + txt(q, 80) + ' » en français (nom courant, régional, ancien ou mal orthographié) ? Si ce n\'est pas une plante ou si tu ne sais pas, laisse vide. Réponds uniquement avec un objet JSON : {"plante": "nom courant", "latin": "nom botanique genre et espèce", "noms": ["autres noms français"]}').then(function (r) { r.latin = txt(r.latin, 80); r.plante = txt(r.plante, 80); return r; });
  };
  /* Question libre de jardinage */
  A.question = function (q, plante) {
    return demander('Tu es Feuille, l\'aide d\'une application de jardinage. Réponds à cette question en français simple, trois à cinq phrases courtes, pour quelqu\'un qui débute. ' + (plante ? 'La conversation porte sur : ' + plante + '. ' : '') + 'Si la question ne concerne pas les plantes ou le jardin, dis gentiment que tu n\'aides que pour les plantes. Si tu n\'es pas sûre, dis-le. Question : « ' + txt(q, 300) + ' ». Réponds uniquement avec un objet JSON : {"reponse": ""}').then(function (r) { r.reponse = txt(r.reponse, 1200); if (!r.reponse) throw new Error('vide'); return r; });
  };
  /* Voix : seule Gemini sait écouter un son */
  A.ecoute = function () { return A.prete() && !!cle('gemini'); };
  A.transcrire = function (b64) {
    var k = cle('gemini'), l = (mag('gemini').modeles || PG).slice(0, 3), der;
    function suivant() { var m = l.shift(); if (!m) return Promise.reject(der); return gemini(k, m, 'Écris exactement ce que dit la personne, en français. Il est question de plantes et de jardin. Réponds uniquement avec un objet JSON : {"texte": ""}. Si on n\'entend rien, laisse vide.', ['data:audio/wav;base64,' + b64]).then(function (r) { return txt(r.texte, 300); }, function (x) { der = x; return suivant(); }); }
    return suivant();
  };
  function txt(v, n) { return String(v == null ? '' : v).replace(/[<>]/g, '').trim().slice(0, n || 600); }
  /* Relie la réponse à une fiche de l'application (complète, catalogue, ou créée) */
  A.fiche = function (latin, nom, noms) {
    if (!latin && !nom) return null;
    if (latin) { var f = T.catalogue.fiche(latin) || (T.catalogue.trouver(latin) && T.catalogue.plante(T.catalogue.trouver(latin))); if (f) return f; }
    if (nom) { var r = T.search.toutes(nom, {})[0]; if (r && r.exact && (!latin || T.norm(r.p.latin).split(' ')[0] === T.norm(latin).split(' ')[0])) return r.p; }
    return latin && /^[A-Za-zÀ-ÿ×.\- ]+$/.test(latin) ? T.catalogue.depuisWeb({ latin: latin, noms: [nom].concat(Array.isArray(noms) ? noms : []).map(function (n) { return txt(n, 60); }).filter(Boolean) }) : null;
  };
  /* Problème nommé par l'IA -> fiche de maladie, d'insecte ou de carence */
  A.maladie = function (c) {
    var m = T.norm(c).split(' ').filter(function (x) { return x.length > 3; }), best = null, pts = 0; if (!m.length) return null;
    T.D.maladies.forEach(function (d) { var n = T.norm(d.nom + ' ' + d.id), s = 0; m.forEach(function (x) { var r = x.replace(/(es|s|x)$/, ''); if (n.indexOf(r) >= 0) s += r.length; }); if (s > pts) { pts = s; best = d; } });
    return pts >= 5 ? best : null;
  };
  A.carteSante = function (r) {
    if (!r || r.rien) return '';
    var d = r.cause ? A.maladie(r.cause) : null, l = function (v) { return (Array.isArray(v) ? v : []).slice(0, 5).map(function (x) { return txt(x, 240); }).filter(Boolean); }, h = '';
    h += '<p>' + T.esc(txt(r.constat)) + '</p>';
    if (r.cause) h += '<p class="small muted" style="margin-bottom:0">Cause la plus probable</p><h3 style="margin-top:.1rem">' + T.esc(txt(r.cause, 120)) + '</h3>';
    else if (/saine/i.test(r.etat || '')) h += '<div class="notice ok">Elle paraît en bonne santé sur la photo.</div>';
    if (r.cause && l(r.gestes).length) h += '<p class="lbl">Que faire</p><ol class="steps">' + T.list(l(r.gestes)) + '</ol>';
    if (r.cause && l(r.verifier).length) h += '<p class="lbl">À vérifier</p><ul>' + T.list(l(r.verifier)) + '</ul>';
    if (d) h += '<a class="btn primary block" href="#/maladie/' + T.esc(d.id) + '">Tout savoir : ' + T.esc(d.nom) + '</a>';
    return h + '<p class="small muted">Réponse de ' + T.esc(r.ia || 'l\'IA') + ' : une intelligence artificielle peut se tromper. Ne mangez jamais une plante sur la foi d\'une photo.</p>';
  };
  A.invite = function () {
    return A.active() ? '' : '<div class="card"><h3>Photo difficile ? Branchez l\'IA</h3><p>Une intelligence artificielle en ligne reconnaît beaucoup plus de plantes, même sur une photo ancienne ou floue. C\'est gratuit et se fait une seule fois.</p><a class="btn primary block" href="#/ia">Brancher l\'IA</a></div>';
  };

  /* ---------- Brancher : vérifie la clé, puis fait un vrai essai de lecture d'image ---------- */
  function imageEssai() { var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d00000'; g.beginPath(); g.arc(128, 128, 84, 0, 7); g.fill(); return c.toDataURL('image/jpeg', 0.9); }
  function modeles(q, key) {
    if (q === 'gemini') return appel(GOO + 'models?pageSize=200', { 'x-goog-api-key': key }, null, 25000).then(function (j) {
      var l = (j.models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return String(m.name).replace('models/', ''); });
      return PG.filter(function (m) { return l.indexOf(m) >= 0; }).concat(l.filter(function (m) { return /flash/.test(m) && !/image|tts|audio|live|preview|embed/.test(m) && PG.indexOf(m) < 0; })).slice(0, 5);
    });
    return appel(AGN + 'models', { Authorization: 'Bearer ' + key }, null, 25000).then(function (j) {
      var l = (j.data || []).map(function (m) { return String(m.id); });
      return PA.filter(function (m) { return !l.length || l.indexOf(m) >= 0; }).concat(l.filter(function (m) { return /^agnes/.test(m) && !/image|video|audio|embed/.test(m) && PA.indexOf(m) < 0; })).slice(0, 5);
    });
  }
  function essai(q, key, liste) {
    var u = imageEssai(), bons = [], der, l = liste.slice();
    function suivant() {
      var m = l.shift(); if (!m) { if (der) throw der; var e = new Error('image'); e.image = true; throw e; }
      return PARLE[q](key, m, 'Quelle forme et quelle couleur vois-tu sur cette image ? Réponds uniquement avec un objet JSON : {"forme": "", "couleur": ""}', [u]).then(function (r) { if (/roug|red/i.test(JSON.stringify(r))) { return [m].concat(liste.filter(function (x) { return x !== m; })); } der = null; return suivant(); }, function (x) { if (x.status === 401 || x.status === 403) throw x; der = x; if (x.status === 400 || x.status === 422 || x.message === 'illisible') { x.image = true; } return suivant(); });
    }
    return Promise.resolve().then(suivant);
  }
  function nettoyer(k) { return String(k || '').trim().replace(/^["'«\s]+|["'»\s]+$/g, ''); }
  A.brancher = function (q, k) {
    k = nettoyer(k); ST.val = k; ST.msg = ''; ST.choix = q;
    if (!/^[A-Za-z0-9._\-]{16,300}$/.test(k)) { ST.msg = k ? 'Cette clé paraît incomplète. Copiez-la en entier, sans espace.' : 'Collez d\'abord la clé dans la case.'; ST.kind = 'warn'; T.render(true); return Promise.resolve(false); }
    if (T.net && !T.net.ok()) { ST.msg = 'Pas de connexion internet. Réessayez dès que vous êtes en ligne.'; ST.kind = 'warn'; T.render(true); return Promise.resolve(false); }
    ST.busy = 'cle'; T.render(true);
    return modeles(q, k).then(function (l) { if (!l.length) throw new Error('aucun'); ST.busy = 'photo'; peindre(); return essai(q, k, l); }).then(function (l) {
      var s = mag(q); s.key = k; s.modeles = l; T.store.save(); ST.val = ''; ST.msg = ''; ST.busy = ''; T.toast(NOM[q] + ' est branchée. C\'est fait, une fois pour toutes.', 3600); peindre(); return true;
    }, function (e) {
      ST.busy = ''; ST.kind = 'bad';
      ST.msg = e && (e.status === 401 || e.status === 403 || (e.status === 400 && /key|token/i.test(e.det || ''))) ? 'La clé n\'est pas acceptée. Vérifiez que vous l\'avez copiée en entier.' : (e && e.status === 429 ? 'La clé est bonne, mais le nombre de demandes gratuites est atteint. Réessayez dans quelques minutes.' : (e && e.image ? 'La clé est bonne, mais ' + NOM[q] + ' refuse de lire une photo envoyée depuis le téléphone. Branchez plutôt ' + (q === 'agnes' ? 'Gemini' : 'Agnès') + ', juste au-dessus.' : 'Impossible de vérifier pour le moment. Réessayez dans un instant.'));
      peindre(); return false;
    });
  };
  function peindre() { if (/^#\/ia(\?|$)/.test(location.hash)) T.render(true); }
  T.act.iachoix = function (el) { ST.choix = el.getAttribute('data-val'); ST.msg = ''; T.render(true); };
  T.act.iavalider = function () { var i = document.getElementById('ia-cle'); A.brancher(ST.choix, i ? i.value : ST.val); };
  T.act.iacoller = function () {
    var f = function () { T.toast('Appuyez longtemps dans la case, puis choisissez « Coller ». Touchez ensuite « Brancher ».', 4200); };
    if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { if (nettoyer(t)) A.brancher(ST.choix, t); else f(); }, f); else f();
  };
  T.act.iaretirer = function (el) { var q = el.getAttribute('data-val'); T.confirm('Débrancher ' + NOM[q] + ' ?', 'L\'application continue à reconnaître les plantes toute seule, sans internet.', 'Débrancher', function () { var s = mag(q); delete s.key; delete s.modeles; T.store.save(); T.render(true); }, true); };
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'ia-cle') ST.val = e.target.value; });
  function lien(u, t) { return '<a class="btn block" href="' + u + '" target="_blank" rel="noopener noreferrer">' + t + '</a>'; }
  T.route(/^\/ia$/, 'plus', function () {
    var b = A.branchees(), h = '<div class="card"><h2>Brancher l\'IA</h2><p>L\'application reconnaît déjà beaucoup de plantes toute seule. Avec une intelligence artificielle en ligne, elle en reconnaît bien plus : photo ancienne, floue ou mal cadrée, plante malade, nom inconnu.</p><p class="small muted">C\'est gratuit, facultatif, et à faire une seule fois.</p></div>';
    if (b.length) h += '<div class="card"><h3>' + T.esc(A.nom()) + (b.length > 1 ? ' sont branchées' : ' est branchée') + '</h3><p>Vous n\'avez plus rien à faire : prenez une photo, l\'IA aide toute seule quand il y a internet.</p><a class="btn primary block" href="#/photo">Reconnaître une plante</a><a class="btn block" style="margin-top:.5rem" href="#/maladie">Ma plante est malade</a>' + b.map(function (q) { return '<button class="btn block" style="margin-top:.5rem" data-act="iaretirer" data-val="' + q + '">Débrancher ' + NOM[q] + '</button>'; }).join('') + '</div>';
    if (b.length < 2) {
      if (b.indexOf(ST.choix) >= 0) ST.choix = b[0] === 'gemini' ? 'agnes' : 'gemini';
      var q = ST.choix, reste = ['gemini', 'agnes'].filter(function (x) { return b.indexOf(x) < 0; });
      h += '<div class="card"><h3>' + (b.length ? 'En ajouter une deuxième (facultatif)' : 'Laquelle ?') + '</h3><div class="chips">' + reste.map(function (x) { return '<button class="chip' + (q === x ? ' on' : '') + '" data-act="iachoix" data-val="' + x + '" aria-pressed="' + (q === x) + '">' + (x === 'gemini' ? 'Gemini, de Google (conseillée)' : 'Agnès, de Singapour') + '</button>'; }).join('') + '</div>' +
        '<p class="small muted">' + (q === 'gemini' ? 'Il suffit d\'un compte Google, celui du téléphone convient. Google demande d\'avoir 18 ans.' : 'Un compte gratuit est à créer sur son site. Agnès n\'accepte pas toujours les photos du téléphone : l\'application fait un essai et vous le dit.') + '</p></div>';
      h += '<div class="card"><h3><span class="step-n">1</span>Obtenir la clé</h3><p>Une clé est un mot de passe gratuit pour l\'application.</p>' + (q === 'gemini' ? lien('https://aistudio.google.com/apikey', 'Ouvrir la page de Google') + '<p class="small muted">Touchez « Créer une clé API », puis le bouton pour la copier.</p>' : lien('https://platform.agnes-ai.com/', 'Ouvrir la page d\'Agnès') + '<p class="small muted">Créez le compte, ouvrez la page des clés (« API Key »), créez une clé et copiez-la.</p>') + '<div class="notice small"><b>Ne donnez pas de carte bancaire.</b> La version gratuite n\'en demande pas.</div></div>';
      h += '<div class="card"><h3><span class="step-n">2</span>Revenir ici et la coller</h3><button class="btn primary block" data-act="iacoller"' + (ST.busy ? ' disabled' : '') + '>Coller la clé et brancher</button><label class="lbl" for="ia-cle">Ou dans la case</label><input class="field" id="ia-cle" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="320" placeholder="Votre clé" value="' + T.esc(ST.val) + '"><button class="btn block" style="margin-top:.5rem" data-act="iavalider"' + (ST.busy ? ' disabled' : '') + '>Brancher</button>' +
        (ST.busy ? T.etapes([{ t: 'La clé', s: ST.busy === 'cle' ? 'cours' : 'fait', d: ST.busy === 'cle' ? 'Je vérifie qu\'elle est acceptée…' : 'Acceptée.' }, { t: 'Lecture d\'une image', s: ST.busy === 'photo' ? 'cours' : 'attente', d: 'Un essai pour être sûr que tout marche.' }]) : '') + (ST.msg ? '<div class="notice ' + ST.kind + '" role="status">' + T.esc(ST.msg) + '</div>' : '') + '</div>';
    }
    h += '<div class="card"><h3>Bon à savoir</h3><ul><li>Une fois l\'IA branchée, vos photos de plantes, et ce que vous dites ou demandez à Feuille quand elle ne sait pas répondre, lui sont envoyés par internet. Évitez d\'y mettre des visages ou des informations personnelles.</li><li>La clé reste sur ce téléphone. Ne la donnez à personne.</li><li>Le nombre de demandes gratuites par jour est limité. Au-delà, l\'application continue seule.</li><li>Sans internet, l\'application continue à reconnaître les plantes toute seule.</li></ul></div>';
    return { title: 'Brancher l\'IA', html: h };
  });
})();
