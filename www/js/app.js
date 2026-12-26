/* Tifa Nature - démarrage, navigation, bouton retour, première ouverture. */
(function () {
  'use strict';
  var T = window.T;
  var TABS = ['accueil', 'trouver', 'pots', 'conseils', 'plus'];
  T.cur = { path: '', tab: 'accueil', root: true }; T.query = {};
  var LICENCE_OK = /^\/(licence|legal\/|aide|apropos)/;

  function parseHash() {
    var h = (location.hash || '').replace(/^#/, '') || '/accueil', q = {}, i = h.indexOf('?');
    if (i >= 0) { h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, i); }
    if (h.charAt(0) !== '/') h = '/' + h;
    return { path: h, query: q };
  }
  function errorPage() { return { title: 'Tifa Nature', html: '<div class="card"><h2>Oups</h2><p>Cette page n\'a pas pu s\'afficher. Revenez à l\'accueil, tout est conservé.</p><a class="btn primary block" href="#/accueil">Retour à l\'accueil</a></div>' }; }

  /* Titre d'en-tête sur une seule ligne : la taille s'adapte, jamais de coupure au milieu d'un mot. */
  T.fitTitle = function () {
    var h = document.getElementById('title'); if (!h) return;
    h.style.fontSize = ''; h.style.whiteSpace = 'nowrap';
    var base = parseFloat(window.getComputedStyle(h).fontSize) || 20, min = base * 0.72, fs = base, guard = 0;
    while (h.scrollWidth > h.clientWidth + 1 && fs > min && guard++ < 40) { fs -= 0.5; h.style.fontSize = fs + 'px'; }
    h.style.textOverflow = h.scrollWidth > h.clientWidth + 1 ? 'ellipsis' : '';
    h.style.overflow = 'hidden';
  };
  window.addEventListener('resize', function () { if (T.fitTitle) T.fitTitle(); });

  T.render = function (keep) {
    var view = document.getElementById('view'), top = view.scrollTop, p = parseHash(), res = null, r = null, i, m;
    if (T.licence && T.licence.blocked() && !LICENCE_OK.test(p.path)) { p = { path: '/licence', query: {} }; history.replaceState(null, '', '#/licence'); }
    T.query = p.query; T.voice.clearTexts();
    for (i = 0; i < T.routes.length; i++) { m = T.routes[i].re.exec(p.path); if (m) { r = T.routes[i]; break; } }
    if (!r) { p = { path: '/accueil', query: {} }; r = T.routes.filter(function (x) { return x.re.test('/accueil'); })[0]; m = r.re.exec('/accueil'); history.replaceState(null, '', '#/accueil'); }
    try { res = r.fn(m); } catch (e) { if (window.console) console.error(e); res = errorPage(); }
    T.cur = { path: p.path, tab: r.tab, root: !!r.root };
    view.innerHTML = res.html + (T.parler ? T.parler.pied(p.path) : '');
    document.getElementById('title').textContent = res.title || 'Tifa Nature';
    document.getElementById('btn-back').hidden = !!r.root;
    TABS.forEach(function (t) { var b = document.querySelector('#tabs [data-tab="' + t + '"]'); if (b) { b.classList.toggle('on', t === r.tab); b.setAttribute('aria-current', t === r.tab ? 'page' : 'false'); } });
    view.scrollTop = keep ? top : 0;
    T.fitTitle();
    if (T.net) T.net.decorate(view);
    if (res.after) res.after();
  };
  window.addEventListener('hashchange', function () { T.voice.stop(); T.render(); });

  /* ---------- Clics et saisie (délégation) ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var name = el.getAttribute('data-act'), fn = T.act[name];
    if (el.tagName === 'BUTTON' && el.disabled) return;
    if (fn) { try { fn(el, e); } catch (err) { if (window.console) console.error(err); T.toast('Une action n\'a pas pu se faire. Réessayez.'); } }
  });
  document.addEventListener('input', function (e) {
    var el = e.target.closest ? e.target.closest('[data-input]') : null; if (!el) return;
    var fn = T.input[el.getAttribute('data-input')]; if (fn) { try { fn(el, e); } catch (err) { if (window.console) console.error(err); } }
  });
  T.act.tab = function (el) {
    var t = el.getAttribute('data-tab'), target = '#/' + t;
    if (location.hash !== target) history.replaceState(null, '', target);
    T.voice.stop(); T.render();
  };
  T.act.back = function () { if (history.length > 1) history.back(); else { location.hash = '#/accueil'; } };

  /* ---------- Bouton retour Android ---------- */
  function onBack() {
    if (window.AMELIO && window.AMELIO.fermer()) return;
    var top = T.modalStack[T.modalStack.length - 1];
    if (top) { if (top.o.dismissable === false) return; top.close(); return; }
    if (!T.cur.root) { T.act.back(); return; }
    if (T.cur.tab !== 'accueil') { history.replaceState(null, '', '#/accueil'); T.render(); return; }
    T.modal({
      title: 'Quitter l\'application ?',
      html: '<p>Voulez-vous fermer Tifa Nature ?</p>',
      buttons: [{ label: 'Rester' }, { label: 'Quitter', primary: true, onClick: function () { T.native.exitApp(); } }]
    });
  }
  T.onBack = onBack;

  /* ---------- Première ouverture : une seule carte d'accueil ---------- */
  function onboarding() {
    var m, done = false;
    function finish(withTour) {
      if (done) return; done = true;
      var st = T.store.s; st.flags.onboarded = true;
      st.feuille = (st.feuille && typeof st.feuille === 'object' && !Array.isArray(st.feuille)) ? st.feuille : {};
      if (!withTour) st.feuille.tourDone = true;
      T.store.save(); m.close(); T.render();
      if (withTour && T.feuille && T.feuille.tour) setTimeout(function () { try { T.feuille.tour(); } catch (e) {} }, 400);
    }
    m = T.modal({
      title: 'Bienvenue dans Tifa Nature',
      html: '<p>Votre compagnon de jardinage pour la maison et la petite cour.</p><ul><li>Reconnaître une plante avec une photo</li><li>Comprendre pourquoi elle est malade, et que faire</li><li>Des conseils simples, mois par mois</li></ul><p class="small muted">Presque tout marche sans internet. L\'appareil photo ou le micro ne sont demandés qu\'au moment où vous en avez besoin, une seule fois.</p><p class="small muted">Besoin d\'aide ? Touchez Feuille, la petite feuille verte, et dites-lui ce que vous cherchez : elle vous guide partout.</p>',
      dismissable: false,
      buttons: [
        { label: 'Commencer', primary: true, close: false, onClick: function () { finish(false); return false; } },
        { label: 'Visite rapide avec Feuille', close: false, onClick: function () { finish(true); return false; } }
      ]
    });
  }

  /* ---------- Démarrage ---------- */
  function boot() {
    if (window.__TIFA_INCOMPAT) { document.getElementById('incompat').hidden = false; T.native.hideSplash(); window.__TIFA_STARTED = true; return; }
    T.store.init().then(function () { return T.licence.init().catch(function () {}); }).then(function () {
      T.applyDisplay(); T.native.info(); T.net.init();
      return T.updater.boot().catch(function () {});
    }).then(function () {
      document.getElementById('app').hidden = false;
      T.render(); window.__TIFA_STARTED = true; T.native.hideSplash();
      T.voice.init();
      T.native.onBack(onBack);
      T.native.onResume(function () { T.net.refresh(); });
      setTimeout(function () { T.updater.markHealthy(); }, 3000);
      setTimeout(function () { try { if (T.silence && T.silence.boot) T.silence.boot(); } catch (e) { /* la section Silence reste utilisable */ } }, 3500);
      if (!T.store.s.flags.onboarded) onboarding(); else setTimeout(function () { T.updater.autoCheck(); }, 2500);
    }).catch(function (e) {
      if (window.console) console.error(e);
      document.getElementById('app').hidden = false; document.getElementById('view').innerHTML = errorPage().html; window.__TIFA_STARTED = true; T.native.hideSplash();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
