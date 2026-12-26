/* Tifa Nature - avec ou sans connexion, dans toute l'appli.
   T.net.etat()  -> 'en-ligne' | 'hors-ligne' | 'hors-ligne-choisi'
   T.net.ok()    -> vrai seulement si on peut utiliser internet (en ligne ET pas en mode hors connexion choisi)
   Source : plugin Capacitor Network (getStatus + networkStatusChange), sinon navigator.onLine et les événements online/offline.
   Réglage de l'utilisatrice : T.store.s.settings.horsLigne. Événement 'tifa-net' sur window à chaque changement.
   T.native.online reste utilisable partout : il vaut « internet utilisable maintenant » (et peut être écrit comme avant). */
(function () {
  'use strict';
  var T = window.T, N = T.net = {}, NV = T.native;
  var real = (typeof navigator.onLine === 'boolean') ? navigator.onLine : true, last = '', hasPlugin = false, started = false, obs = null, pending = false;

  function chosen() { try { return !!(T.store && T.store.s && T.store.s.settings && T.store.s.settings.horsLigne); } catch (e) { return false; } }
  function realNow() { return hasPlugin ? !!real : (!!real && navigator.onLine !== false); }

  /* Compatibilité : T.native.online se lit comme avant ; l'écrire règle la connexion réelle (les tests et le plugin s'en servent). */
  try {
    Object.defineProperty(NV, 'online', { configurable: true, enumerable: true, get: function () { return realNow() && !chosen(); }, set: function (v) { real = !!v; } });
  } catch (e) { /* ancien moteur : T.native.online reste une simple valeur */ }

  N.reel = realNow;
  N.choisi = chosen;
  N.etat = function () { return chosen() ? 'hors-ligne-choisi' : (realNow() ? 'en-ligne' : 'hors-ligne'); };
  N.ok = function () { return N.etat() === 'en-ligne'; };
  N.libelle = function (e) { e = e || N.etat(); return e === 'en-ligne' ? 'En ligne' : (e === 'hors-ligne' ? 'Hors connexion' : 'Hors connexion (choisi)'); };
  N.raison = function () { return N.etat() === 'hors-ligne-choisi' ? 'Demande une connexion internet : vous avez choisi le mode hors connexion.' : 'Demande une connexion internet.'; };
  /* Texte écrit juste à côté d'un bouton grisé : la raison, puis ce qui marche à la place. */
  N.why = function (instead) { return '<span class="net-why" data-net="1">' + T.esc(N.raison() + (instead ? ' ' + instead : '')) + '</span>'; };
  /* Bouton qui demande internet : normal en ligne ; sinon grisé (disabled) avec la raison à côté. attrs : texte HTML déjà sûr. */
  N.btn = function (label, act, cls, attrs, instead) {
    var ok = N.ok();
    return '<button class="btn ' + (cls || '') + '" data-act="' + act + '" data-needs-net="1"' + (attrs || '') + (ok ? '' : ' disabled aria-disabled="true"') + '>' + T.esc(label) + '</button>' + (ok ? '' : N.why(instead));
  };

  /* ---------- Voyant dans l'en-tête ---------- */
  function draw() {
    var b = document.getElementById('net-badge'); if (!b) return;
    var e = N.etat(), t = N.libelle(e);
    b.className = 'net-badge ' + e;
    b.setAttribute('aria-label', 'Connexion : ' + t + '. Touchez pour les détails.');
    b.innerHTML = '<span class="net-pill">' + T.esc(t) + '</span>';
    if (T.fitTitle) T.fitTitle();
  }
  N.draw = draw;

  /* ---------- Liens externes et boutons : grisés hors connexion ---------- */
  function decorate(root) {
    root = root || document.getElementById('view'); if (!root) return;
    var ok = N.ok(), list, i, a;
    list = root.querySelectorAll('a[target="_blank"]');
    for (i = 0; i < list.length; i++) {
      a = list[i];
      if (ok) {
        if (a.getAttribute('data-nd') === '1') {
          a.removeAttribute('data-nd'); a.removeAttribute('aria-disabled'); a.classList.remove('net-off');
          var n = a.nextElementSibling; if (n && n.getAttribute && n.getAttribute('data-nw') === '1') n.parentNode.removeChild(n);
        }
      } else if (a.getAttribute('data-nd') !== '1') {
        a.setAttribute('data-nd', '1'); a.setAttribute('aria-disabled', 'true'); a.classList.add('net-off');
        var w = document.createElement('span'); w.className = 'net-why'; w.setAttribute('data-nw', '1'); w.setAttribute('data-net', '1'); w.textContent = N.raison();
        if (a.parentNode) a.parentNode.insertBefore(w, a.nextSibling);
      }
    }
  }
  N.decorate = decorate;
  function watch() {
    var v = document.getElementById('view'); if (!v || obs || !window.MutationObserver) return;
    obs = new MutationObserver(function () {
      if (pending || N.ok()) return; pending = true;
      var go = function () { pending = false; decorate(); };
      if (window.requestAnimationFrame) window.requestAnimationFrame(go); else setTimeout(go, 16);
    });
    obs.observe(v, { childList: true, subtree: true });
  }
  /* Un lien externe touché sans connexion ne fait rien d'autre qu'expliquer pourquoi. */
  document.addEventListener('click', function (e) {
    if (N.ok()) return;
    var a = e.target && e.target.closest ? e.target.closest('a[target="_blank"]') : null; if (!a) return;
    e.preventDefault(); e.stopPropagation();
    T.toast(N.raison(), 3400);
  }, true);

  /* ---------- Changement d'état ---------- */
  function emit(avant, now) {
    try { window.dispatchEvent(new CustomEvent('tifa-net', { detail: { etat: now, ok: now === 'en-ligne', avant: avant } })); } catch (e) { /* ancien moteur */ }
  }
  function update() {
    var e = N.etat(); if (e === last) { draw(); return; }
    var avant = last; last = e; draw(); decorate();
    if (!started) return;
    emit(avant, e);
    var wasOk = avant === 'en-ligne', nowOk = e === 'en-ligne';
    if (!wasOk && nowOk && avant !== 'hors-ligne-choisi') T.toast('Connexion revenue', 2600, true);
    if (wasOk !== nowOk) refreshPage();
  }
  /* La page en cours se rafraîchit seule si elle dépendait d'internet (sauf si une fenêtre ou un champ est en cours d'écriture). */
  function refreshPage() {
    var v = document.getElementById('view'); if (!v || (T.modalStack && T.modalStack.length)) return;
    if (v.querySelector('[data-net-self]')) return;
    var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && v.contains(ae)) return;
    if (v.querySelector('[data-needs-net], [data-net], a[target="_blank"]')) { try { T.render(true); } catch (e) { /* rien */ } }
  }
  N.update = update;

  /* Choix de l'utilisatrice */
  N.choisir = function (horsLigne) {
    var s = T.store.s.settings; horsLigne = !!horsLigne;
    if (!!s.horsLigne === horsLigne) { draw(); return; }
    s.horsLigne = horsLigne; T.store.save();
    update();
    if (horsLigne) T.toast('Mode hors connexion : l\'appli n\'utilise plus internet.', 3000);
    else T.toast(N.ok() ? 'De retour en ligne.' : 'Mode hors connexion retiré. Le téléphone n\'a pas de connexion pour le moment.', 3200);
    if (T.cur && T.cur.path === '/reglages') { try { T.render(true); } catch (e) { /* rien */ } }
  };

  N.refresh = function () {
    return new Promise(function (resolve) {
      var P = NV.P && NV.P.Network;
      if (NV.isNative && P && P.getStatus) {
        P.getStatus().then(function (s) { real = !!(s && s.connected); update(); resolve(N.ok()); }, function () { real = navigator.onLine !== false; update(); resolve(N.ok()); });
      } else { real = navigator.onLine !== false; update(); resolve(N.ok()); }
    });
  };

  /* ---------- Fenêtre d'explications (toucher le voyant) ---------- */
  var SANS = ['Les fiches des plantes, les conseils et le calendrier', 'Mes pots, Mon jardin, Mon planning et le carnet', 'La reconnaissance d\'une plante et d\'une maladie par photo', 'La dernière météo enregistrée', 'Silence, ça pousse ! : la dernière liste, vos favoris, vos notes et les vidéos gardées sur le téléphone'];
  var AVEC = ['La recherche d\'une plante sur internet et les photos de comparaison', 'L\'aide de l\'IA branchée et l\'avis de Pl@ntNet', 'Une nouvelle météo', 'Les mises à jour de l\'appli', 'Les liens vers des sites', 'La liste à jour et la lecture en ligne des vidéos Silence'];
  function infoHtml() {
    var e = N.etat(), h = '<div class="notice ' + (e === 'en-ligne' ? 'ok' : 'warn') + '"><b>' + T.esc(N.libelle(e)) + '.</b> ' +
      (e === 'en-ligne' ? 'Tout est disponible.' : (e === 'hors-ligne' ? 'Le téléphone n\'a pas de connexion. L\'appli continue de marcher, sauf ce qui demande internet.' : 'Vous avez choisi de ne pas utiliser internet. L\'appli n\'envoie aucune demande.')) + '</div>';
    h += '<h3>Ce qui marche sans connexion</h3><ul>' + T.list(SANS) + '</ul><h3>Ce qui demande internet</h3><ul>' + T.list(AVEC) + '</ul>';
    return h;
  }
  T.act.netinfo = function () {
    var m = T.modal({
      title: 'Connexion', html: infoHtml(),
      buttons: [{ label: 'Fermer' }, { label: chosen() ? 'Revenir en ligne' : 'Passer en mode hors connexion', primary: true, onClick: function () { N.choisir(!chosen()); } }]
    });
    return m;
  };
  T.act.netset = function (el) { N.choisir(el.getAttribute('data-val') === '1'); };
  N.reglagesHtml = function (seg) {
    var e = N.etat();
    return '<div class="card"><h2>Connexion</h2><p class="muted small">En mode hors connexion, l\'appli n\'utilise jamais internet : ni recherche en ligne, ni météo, ni mises à jour, ni vidéos en ligne. Tout le reste marche.</p>' +
      seg('netset', [['0', 'En ligne si possible'], ['1', 'Hors connexion']], chosen() ? '1' : '0') +
      '<p class="small" role="status">Maintenant : <b>' + T.esc(N.libelle(e)) + '</b>.</p></div>';
  };

  /* ---------- Démarrage (après le chargement des réglages) ---------- */
  N.init = function () {
    var P = NV.P && NV.P.Network;
    hasPlugin = !!(NV.isNative && P && P.getStatus);
    last = N.etat(); draw(); watch();
    window.addEventListener('online', function () { real = true; update(); });
    window.addEventListener('offline', function () { real = false; update(); });
    if (hasPlugin && P.addListener) { try { P.addListener('networkStatusChange', function (s) { real = !!(s && s.connected); update(); }); } catch (e) { /* rien */ } }
    return N.refresh().then(function () { started = true; last = N.etat(); draw(); decorate(); });
  };
})();
