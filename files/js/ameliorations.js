/* Encart « Améliorations à apporter » : le même dans toutes les applis.
   La personne écrit une idée, la garde, la modifie, la trie, puis l'envoie par l'appli de son choix. Rien ne part tout seul.
   Réglage avant ouverture (facultatif) : window.AMELIO_CFG = {app, version(), page(), lire(), ecrire(liste), partager(titre, texte), fond, carte, texte, doux, bord, accent, surAccent, police} */
(function () {
  'use strict';
  var CLE = 'ameliorations-v1', TYPES = [['ajouter', 'À ajouter'], ['changer', 'À changer'], ['panne', 'Ne marche pas']];
  function C() { return window.AMELIO_CFG || {}; }
  function v(x, d) { try { var r = typeof x === 'function' ? x() : x; return r == null || r === '' ? d : r; } catch (e) { return d; } }
  function lire() { try { var l = C().lire ? C().lire() : JSON.parse(localStorage.getItem(CLE) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function ecrire(l) { try { if (C().ecrire) return C().ecrire(l) !== false; localStorage.setItem(CLE, JSON.stringify(l)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nomType(t) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i][0] === t) return TYPES[i][1]; return TYPES[0][1]; }
  function jour(t) { try { return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } }
  var hote = null, R = null, br = null, tri = 'faire', efface = null, msg = '', dernier = null;
  function neuf(ou) { return { id: null, type: 'ajouter', texte: '', ou: ou || '' }; }
  function style() {
    var c = function (k, d) { return v(C()[k], d); }, bord = c('bord', '#3a424c'), carte = c('carte', '#1f242a'), acc = c('accent', '#c9a45c'), doux = c('doux', '#a3abb4');
    return ':host{all:initial}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}' +
      '.p{position:fixed;top:0;left:0;right:0;bottom:0;display:flex;flex-direction:column;background:' + c('fond', '#15181c') + ';color:' + c('texte', '#ece7df') + ';font:17px/1.45 ' + c('police', 'system-ui,Roboto,"Noto Sans",sans-serif') + '}' +
      '.h{display:flex;align-items:center;justify-content:space-between;padding:calc(14px + max(env(safe-area-inset-top,0px),var(--safe-area-inset-top,0px))) 16px 12px;border-bottom:1px solid ' + bord + '}.h button{margin-left:12px;flex:none}' +
      'h1{font-size:22px;line-height:1.2;margin:0;font-weight:700}h2{font-size:18px;margin:26px 0 8px;font-weight:700}p{margin:0 0 12px}.d{color:' + doux + ';font-size:15px}' +
      '.s{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:16px 16px calc(40px + max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px)))}.m{max-width:620px;margin:0 auto}' +
      'button{font:inherit;font-weight:600;min-height:48px;padding:10px 16px;border-radius:12px;border:1px solid ' + bord + ';background:' + carte + ';color:inherit;cursor:pointer}' +
      'button.a,button.on{background:' + acc + ';border-color:' + acc + ';color:' + c('surAccent', '#15181c') + '}button.w{display:block;width:100%;margin-top:12px}button:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid ' + acc + ';outline-offset:2px}button[disabled]{opacity:.55}' +
      '.r{display:flex;flex-wrap:wrap;margin:0 -4px 4px}.r button{margin:4px}label{display:block;font-weight:600;margin:12px 0 6px}textarea,input{width:100%;font:inherit;color:inherit;background:' + carte + ';border:1px solid ' + bord + ';border-radius:12px;padding:12px}textarea{min-height:120px;resize:vertical}textarea::placeholder{color:' + doux + ';opacity:1}' +
      '.i{background:' + carte + ';border:1px solid ' + bord + ';border-radius:14px;padding:14px;margin:0 0 12px}.i p{white-space:pre-wrap;overflow-wrap:anywhere}.i.f .t{text-decoration:line-through;opacity:.7}.i .r button{min-height:44px;padding:8px 12px;font-size:15px}' +
      '.b{margin:12px 0 0;padding:12px;border-radius:12px;border:1px solid ' + acc + '}';
  }
  function texte(l) {
    var L = [('Améliorations à apporter : ' + v(C().app, document.title) + ' ' + v(C().version, '')).trim()];
    l.forEach(function (x, i) { L.push('', (i + 1) + '. ' + nomType(x.type) + (x.ou ? ' (' + x.ou + ')' : ''), x.texte); });
    return L.join('\n');
  }
  function triee() {
    var l = lire().slice(), o = { panne: 0, changer: 1, ajouter: 2 };
    return l.sort(function (a, b) { if (tri === 'faire' && !!a.fait !== !!b.fait) return a.fait ? 1 : -1; if (tri === 'type' && a.type !== b.type) return o[a.type] - o[b.type]; return b.t - a.t; });
  }
  function vue() {
    var l = triee(), n = l.filter(function (x) { return !x.envoye && !x.fait; }).length;
    var h = '<div class="p" role="dialog" aria-modal="true" aria-label="Améliorations à apporter"><div class="h"><h1>Améliorations à apporter</h1><button data-a="fermer">Fermer</button></div><div class="s"><div class="m">';
    h += '<p class="d">Une idée, un défaut, quelque chose qui manque : tout s’écrit ici et reste sur ce téléphone jusqu’à l’envoi.</p>';
    h += '<div class="r" role="group" aria-label="Genre d’amélioration">' + TYPES.map(function (t) { return '<button data-a="type" data-v="' + t[0] + '" class="' + (br.type === t[0] ? 'on' : '') + '" aria-pressed="' + (br.type === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += '<label for="tx">Ce qu’il faut améliorer</label><textarea id="tx" maxlength="1500" placeholder="Exemple : agrandir les boutons de cette page">' + esc(br.texte) + '</textarea>';
    h += '<label for="ou">À quel endroit de l’appli (facultatif)</label><input id="ou" maxlength="80" value="' + esc(br.ou) + '">';
    h += '<button class="a w" data-a="garder">' + (br.id ? 'Enregistrer la modification' : 'Garder cette idée') + '</button>' + (br.id ? '<button class="w" data-a="annuler">Annuler la modification</button>' : '');
    h += '<div role="status">' + (msg ? '<p class="b">' + esc(msg) + '</p>' : '') + '</div><h2>Idées gardées (' + l.length + ')</h2>';
    if (!l.length) h += '<p class="d">Aucune idée pour l’instant. La première apparaîtra ici.</p>';
    else {
      h += '<button class="a w" style="margin:0 0 8px" data-a="envoyer"' + (n ? '' : ' disabled') + '>' + (n ? 'Envoyer ' + (n > 1 ? 'les ' + n + ' nouvelles idées' : 'la nouvelle idée') : 'Tout est déjà envoyé') + '</button><div class="r" style="margin-bottom:12px"><button data-a="tout">Tout envoyer</button><button data-a="copier">Tout copier</button></div>';
      if (l.length > 1) h += '<div class="r" style="margin-bottom:12px" role="group" aria-label="Ranger par">' + [['faire', 'À faire d’abord'], ['date', 'Par date'], ['type', 'Par genre']].map(function (t) { return '<button data-a="tri" data-v="' + t[0] + '" class="' + (tri === t[0] ? 'on' : '') + '" aria-pressed="' + (tri === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
      l.forEach(function (x) {
        var d = '" data-i="' + esc(x.id) + '">';
        h += '<div class="i' + (x.fait ? ' f' : '') + '"><p class="d" style="margin:0 0 6px">' + nomType(x.type) + ' · ' + jour(x.t) + (x.ou ? ' · ' + esc(x.ou) : '') + (x.fait ? ' · fait' : x.envoye ? ' · envoyée' : '') + '</p><p class="t">' + esc(x.texte) + '</p><div class="r">' +
          (efface === x.id ? '<button class="a" data-a="oui' + d + 'Oui, effacer</button><button data-a="non">Garder</button>' :
            '<button data-a="fait' + d + (x.fait ? 'Remettre à faire' : 'C’est fait') + '</button><button data-a="modifier' + d + 'Modifier</button><button data-a="effacer' + d + 'Effacer</button>') + '</div></div>';
      });
    }
    return h + '</div></div></div>';
  }
  function dessine(haut) { if (!hote) return; var s = R.querySelector('.s'), y = s && !haut ? s.scrollTop : 0; R.querySelector('#v').innerHTML = vue(); R.querySelector('.s').scrollTop = y; }
  function note() { var t = R.querySelector('#tx'), o = R.querySelector('#ou'); if (t) br.texte = t.value; if (o) br.ou = o.value; }
  function copie(t) {
    function sec() { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(a); a.select(); var k = false; try { k = document.execCommand('copy'); } catch (e) {} a.remove(); return k ? Promise.resolve() : Promise.reject(new Error('copie')); }
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).catch(sec); } catch (e) {} return sec();
  }
  function envoie(l) {
    if (!l.length) return; var t = texte(l), titre = 'Améliorations ' + v(C().app, document.title), ids = l.map(function (x) { return x.id; });
    var P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share, i = 0;
    var voies = [C().partager && function () { return Promise.resolve(C().partager(titre, t)).then(function (r) { if (r === false) throw new Error('voie'); }); },
      P && P.share && function () { return P.share({ title: titre, text: t, dialogTitle: 'Envoyer les améliorations' }); },
      navigator.share && function () { return navigator.share({ title: titre, text: t }); }].filter(Boolean);
    function marque(m) { var a = lire(); a.forEach(function (x) { if (ids.indexOf(x.id) >= 0) x.envoye = Date.now(); }); ecrire(a); msg = m; dessine(true); }
    (function suite(e) {
      if (e && (e.name === 'AbortError' || /cancel/i.test(e.message || ''))) { msg = 'Envoi annulé. Les idées sont toujours là.'; dessine(); return; }
      if (i >= voies.length) { copie(t).then(function () { marque('Texte copié : il suffit de le coller dans un message.'); }, function () { msg = 'L’envoi n’a pas marché. Les idées sont toujours là.'; dessine(); }); return; }
      var f = voies[i++], p; try { p = f(); } catch (x) { return suite(x); }
      p.then(function () { marque('Message prêt : il reste à choisir à qui l’envoyer.'); }, suite);
    })();
  }
  function clic(e) {
    var b = e.target.closest && e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a'), id = b.getAttribute('data-i'), l = lire(), x = l.filter(function (q) { return String(q.id) === id; })[0];
    note(); msg = ''; if (a !== 'effacer') efface = null;
    if (a === 'fermer') return ferme();
    if (a === 'type') br.type = b.getAttribute('data-v');
    else if (a === 'tri') tri = b.getAttribute('data-v');
    else if (a === 'garder') {
      if (!br.texte.trim()) { msg = 'Il manque le texte : quelques mots suffisent.'; dessine(); R.querySelector('#tx').focus(); return; }
      if (br.id) l.forEach(function (q) { if (q.id === br.id) { q.type = br.type; q.texte = br.texte.trim(); q.ou = br.ou.trim(); q.envoye = 0; } });
      else l.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: Date.now(), type: br.type, texte: br.texte.trim(), ou: br.ou.trim(), envoye: 0, fait: false });
      if (ecrire(l)) { msg = br.id ? 'Modification enregistrée.' : 'Idée gardée.'; br = neuf(); } else msg = 'La mémoire est pleine : l’idée n’a pas pu être gardée.';
    } else if (a === 'annuler') br = neuf();
    else if (a === 'fait' && x) { x.fait = !x.fait; ecrire(l); }
    else if (a === 'modifier' && x) { br = { id: x.id, type: x.type, texte: x.texte, ou: x.ou || '' }; dessine(true); return; }
    else if (a === 'effacer') efface = id;
    else if (a === 'oui') { ecrire(l.filter(function (q) { return String(q.id) !== id; })); if (br.id === id) br = neuf(); }
    else if (a === 'envoyer') return envoie(triee().filter(function (q) { return !q.envoye && !q.fait; }));
    else if (a === 'tout') return envoie(triee());
    else if (a === 'copier') { copie(texte(triee())).then(function () { msg = 'Tout est copié.'; dessine(); }, function () { msg = 'La copie n’a pas marché.'; dessine(); }); return; }
    dessine();
  }
  function ouvre() {
    if (hote) return; dernier = document.activeElement; br = neuf(v(C().page, '')); msg = ''; efface = null;
    hote = document.createElement('div'); hote.id = 'ameliorations'; hote.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483000';
    R = hote.attachShadow({ mode: 'open' }); R.innerHTML = '<style>' + style() + '</style><div id="v"></div>'; document.body.appendChild(hote); R.addEventListener('click', clic);
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointermove', 'pointerup', 'click', 'keydown'].forEach(function (k) { hote.addEventListener(k, function (e) { if (k === 'keydown' && e.key === 'Escape') ferme(); e.stopPropagation(); }, { passive: true }); });
    dessine(true); R.querySelector('[data-a=fermer]').focus({ preventScroll: true });
  }
  function ferme() { if (!hote) return false; hote.remove(); hote = R = null; try { if (dernier && dernier.focus) dernier.focus({ preventScroll: true }); } catch (e) {} return true; }
  window.AMELIO = { ouvrir: ouvre, fermer: ferme, ouvert: function () { return !!hote; } };
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-amelio]'); if (b) { e.preventDefault(); e.stopPropagation(); ouvre(); } }, true);
})();
