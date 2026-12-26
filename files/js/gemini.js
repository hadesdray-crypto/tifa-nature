/* Tifa Nature - option facultative : demander un deuxième avis à Gemini (Google), avec la clé gratuite de la personne.
   Rien n'est envoyé sans appui sur le bouton. Sans cette option, la photo est lue sur le téléphone. */
(function () {
  'use strict';
  var T = window.T, G = T.gemini = { busy: false, rep: null, err: '', pour: null }, ST = { busy: false, msg: '', kind: '', val: '' };
  var URLG = 'https://generativelanguage.googleapis.com/v1beta/', PREF = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3.6-flash'];
  function st() { T.store.s = T.store.s || {}; return (T.store.s.gemini = T.store.s.gemini || {}); }
  G.key = function () { return (T.store && T.store.s && T.store.s.gemini && T.store.s.gemini.key) || ''; };
  function enLigne() { return T.net ? T.net.ok() : T.native.online; }
  function appel(chemin, key, corps, ms) {
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, ms || 45000);
    return fetch(URLG + chemin, { method: corps ? 'POST' : 'GET', headers: corps ? { 'Content-Type': 'application/json', 'x-goog-api-key': key } : { 'x-goog-api-key': key }, body: corps ? JSON.stringify(corps) : undefined, signal: ctl ? ctl.signal : undefined }).then(function (r) {
      clearTimeout(to); return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) {} if (!r.ok) { var x = new Error('http ' + r.status); x.status = r.status; x.det = (j.error && j.error.message) || ''; throw x; } return j; });
    }, function (e) { clearTimeout(to); throw e; });
  }
  /* Modèles utilisables avec cette clé : les préférés d'abord, puis les autres modèles rapides proposés par Google */
  function modeles(key) {
    return appel('models?pageSize=200', key, null, 20000).then(function (j) {
      var l = (j.models || []).filter(function (m) { return (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0; }).map(function (m) { return String(m.name).replace('models/', ''); });
      var a = PREF.filter(function (m) { return l.indexOf(m) >= 0; }), b = l.filter(function (m) { return /flash/.test(m) && !/image|tts|audio|live|preview|embed/.test(m) && a.indexOf(m) < 0; });
      return a.concat(b).slice(0, 6);
    });
  }
  var QUESTION = 'Tu es un jardinier expérimenté. Regarde cette photo de plante. Réponds en français simple, pour un débutant, sans mot anglais ni latin inutile. Ne devine pas : si la photo ne permet pas de conclure, dis-le. Réponds uniquement avec un objet JSON : {"plante": "nom courant probable ou vide", "constat": "ce qui est visible sur la photo", "cause": "cause la plus probable", "certitude": "forte, moyenne ou faible", "gestes": ["3 à 5 gestes courts"], "verifier": ["1 à 3 choses à vérifier"]}';
  function demander(url) {
    var key = G.key(), b = String(url).split(','), type = (b[0].match(/:(.*?);/) || [0, 'image/jpeg'])[1], u = st();
    var corps = { contents: [{ parts: [{ text: QUESTION }, { inline_data: { mime_type: type, data: b[1] } }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } };
    var liste = (u.modeles && u.modeles.length ? u.modeles : PREF).slice(), derniere;
    function suivant() {
      var m = liste.shift(); if (!m) throw derniere || new Error('aucun');
      return appel('models/' + encodeURIComponent(m) + ':generateContent', key, corps).then(function (j) {
        var t = ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(function (p) { return p.text && !p.thought; }).map(function (p) { return p.text; }).join('');
        var i = t.indexOf('{'), k = t.lastIndexOf('}'); return JSON.parse(t.slice(i, k + 1));
      }).catch(function (e) { derniere = e; if (e.status === 401 || e.status === 403 || (e.status === 400 && /key/i.test(e.det))) throw e; return suivant(); });
    }
    return Promise.resolve().then(suivant);
  }
  T.act.gemgo = function () {
    var D = T.diag, u = D.photo; if (!u) return;
    if (!enLigne()) { T.toast('Il faut une connexion internet pour demander à Gemini.'); return; }
    G.busy = true; G.rep = null; G.err = ''; G.pour = u; T.render(true);
    demander(u).then(function (r) { if (G.pour === u) G.rep = r; }, function (e) {
      G.err = e.status === 429 ? 'Le nombre de demandes gratuites est atteint pour le moment. Réessayez plus tard : l\'avis de l\'application reste affiché au-dessus.' : (e.status === 400 || e.status === 401 || e.status === 403) ? 'Google n\'accepte pas cette clé. Remettez-la dans « Option Gemini ».' : 'Gemini n\'a pas pu répondre. L\'avis de l\'application reste affiché au-dessus.';
    }).then(function () { G.busy = false; if (/^#\/maladie(\?|$)/.test(location.hash)) T.render(true); });
  };
  function txt(v) { return T.esc(String(v == null ? '' : v).slice(0, 600)); }
  function liste(v) { return (Array.isArray(v) ? v : []).slice(0, 6).map(function (x) { return '<li>' + txt(x) + '</li>'; }).join(''); }
  /* Carte affichée sous le diagnostic de l'application */
  G.html = function () {
    var D = T.diag; if (!D.photo) return '';
    if (!G.key()) return '<details class="more"><summary>Option : demander aussi à Gemini (facultatif)</summary><div class="card"><p>L\'application lit la photo toute seule. Si vous le voulez, vous pouvez brancher Gemini, l\'intelligence artificielle de Google, pour avoir un deuxième avis. C\'est gratuit avec un compte Google.</p><a class="btn block" href="#/photo/gemini">Voir comment faire</a></div></details>';
    var h = '<div class="card"><h3>Deuxième avis : Gemini</h3>';
    if (G.pour === D.photo && G.busy) return h + '<p>Gemini regarde la photo…</p><div class="spin-row">' + T.spin() + '</div></div>';
    if (G.pour === D.photo && G.err) h += '<div class="notice warn">' + T.esc(G.err) + '</div>';
    if (G.pour === D.photo && G.rep) {
      var r = G.rep;
      h += (r.plante ? '<p class="small muted">Plante : ' + txt(r.plante) + '</p>' : '') + '<p>' + txt(r.constat) + '</p><p><b>' + txt(r.cause) + '</b>' + (r.certitude ? ' <span class="tag">Certitude ' + txt(r.certitude) + '</span>' : '') + '</p>' + (liste(r.gestes) ? '<h3>Que faire</h3><ol class="steps">' + liste(r.gestes) + '</ol>' : '') + (liste(r.verifier) ? '<h3>À vérifier</h3><ul>' + liste(r.verifier) + '</ul>' : '') + '<p class="small muted">Réponse d\'une intelligence artificielle : elle peut se tromper.</p>';
    }
    return h + '<button class="btn block" data-act="gemgo">' + (G.pour === D.photo && (G.rep || G.err) ? 'Redemander' : 'Demander à Gemini') + '</button><p class="small muted">En appuyant, la photo est envoyée à Google. <a href="#/photo/gemini">Gérer ma clé</a></p></div>';
  };

  /* Page d'explication */
  T.act.gemcheck = function () {
    var i = document.getElementById('gem-key'), k = String((i && i.value) || ST.val || '').trim().replace(/^["'«\s]+|["'»\s]+$/g, ''); ST.val = k; ST.msg = '';
    if (!/^[A-Za-z0-9._-]{20,300}$/.test(k)) { ST.msg = k ? 'Cette clé paraît incomplète. Copiez-la en entier, sans espace.' : 'Collez d\'abord votre clé dans le champ.'; ST.kind = 'warn'; T.render(true); return; }
    if (!enLigne()) { ST.msg = 'Pas de connexion internet. Réessayez dès que vous êtes en ligne.'; ST.kind = 'warn'; T.render(true); return; }
    ST.busy = true; T.render(true);
    modeles(k).then(function (l) { if (!l.length) throw new Error('aucun'); var u = st(); u.key = k; u.modeles = l; T.store.save(); ST.val = ''; T.toast('Gemini est branché. C\'est fait.', 3600); }, function (e) { throw e; }).catch(function (e) {
      ST.msg = e && e.status && e.status < 500 && e.status !== 429 ? 'Google n\'accepte pas cette clé. Vérifiez que vous l\'avez copiée en entier.' : 'Impossible de vérifier pour le moment. Réessayez dans un instant.'; ST.kind = 'bad';
    }).then(function () { ST.busy = false; T.render(true); });
  };
  T.act.gempaste = function () {
    var f = function () { T.toast('Appuyez longtemps dans le champ, puis choisissez « Coller ».', 3800); };
    if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { ST.val = String(t || '').trim(); T.render(true); }, f); else f();
  };
  T.act.gemremove = function () { T.confirm('Retirer ma clé ?', 'Gemini ne sera plus utilisé. L\'application continue à lire vos photos toute seule.', 'Retirer', function () { var u = st(); delete u.key; delete u.modeles; G.rep = null; G.err = ''; T.store.save(); T.render(true); }, true); };
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'gem-key') ST.val = e.target.value; });
  T.route(/^\/photo\/gemini$/, 'trouver', function () {
    var h = '<div class="card"><h2>Option Gemini</h2><p><b>Ce n\'est pas obligatoire.</b> L\'application lit déjà vos photos toute seule, sans compte. Gemini est l\'intelligence artificielle de Google : elle peut donner un deuxième avis.</p></div>';
    if (G.key()) return { title: 'Option Gemini', html: h + '<div class="card"><h3>Gemini est branché</h3><p>Sous le diagnostic d\'une photo, le bouton « Demander à Gemini » est disponible.</p><a class="btn primary block" href="#/maladie">Ma plante est malade</a><button class="btn block" style="margin-top:.6rem" data-act="gemremove">Retirer ma clé</button></div>' };
    h += '<div class="card"><h3>Comment faire, étape par étape</h3><ol class="steps">' +
      '<li>Il vous faut un compte Google. Celui de votre téléphone convient. Sinon, <a href="https://accounts.google.com/signup" target="_blank" rel="noopener noreferrer">créez-en un gratuitement</a>.</li>' +
      '<li>Ouvrez <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">la page des clés de Google</a> et connectez-vous. Google demande d\'avoir 18 ans et d\'accepter ses conditions.</li>' +
      '<li>Une clé est souvent déjà créée. Sinon, touchez « Créer une clé API » (« Create API key » si la page est en anglais).</li>' +
      '<li>Touchez le bouton pour copier la clé. C\'est une longue suite de lettres et de chiffres.</li>' +
      '<li>Revenez ici, collez-la dans le champ, puis touchez « Valider ma clé ».</li></ol>' +
      '<div class="notice"><b>Ne donnez pas de carte bancaire.</b> La version gratuite n\'en demande pas. Si la page propose d\'activer la facturation, ne le faites pas.</div></div>';
    h += '<div class="card"><label class="lbl" for="gem-key">Votre clé Gemini</label><input class="field" id="gem-key" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="320" placeholder="Collez la clé ici" value="' + T.esc(ST.val) + '">' + (ST.msg ? '<div class="notice ' + ST.kind + '">' + T.esc(ST.msg) + '</div>' : '') + (ST.busy ? '<div class="spin-row">' + T.spin() + '</div>' : '') +
      '<div class="row"><button class="btn grow" data-act="gempaste">Coller</button><button class="btn primary grow" data-act="gemcheck"' + (ST.busy ? ' disabled' : '') + '>Valider ma clé</button></div></div>';
    h += '<div class="card"><h3>Bon à savoir</h3><ul><li>Une photo part chez Google seulement quand vous touchez « Demander à Gemini ».</li><li>La clé reste sur ce téléphone. Ne la donnez à personne.</li><li>Le nombre de demandes gratuites est limité. Quand la limite est atteinte, il suffit d\'attendre.</li></ul></div>';
    return { title: 'Option Gemini', html: h };
  });
})();
