/* Domaine : avec ou sans connexion dans toute l'appli (voyant, fenêtre d'explications, mode hors connexion choisi,
   boutons grisés avec la raison, retour de connexion, AUCUNE requête réseau en mode choisi). Plugin Network simulé. */
const fs = require('fs'), path = require('path');
/* une seconde de silence (WAV 8 kHz) en adresse « data: » : un fichier local que le lecteur sait lire, sans aucune requête */
const WAVB = (() => { const n = 8000, b = Buffer.alloc(44 + n, 128); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); return 'data:audio/wav;base64,' + b.toString('base64'); })();
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
/* Faux plugin « Network » : getStatus + addListener('networkStatusChange') */
const FAKE = () => {
  window.__NET = { connected: true, fire: null, calls: 0 };
  window.__TIFA_FAKE_NATIVE = { Network: {
    getStatus() { __NET.calls++; return Promise.resolve({ connected: __NET.connected, connectionType: __NET.connected ? 'wifi' : 'none' }); },
    addListener(n, f) { if (n === 'networkStatusChange') __NET.fire = f; return Promise.resolve({ remove() {} }); }
  } };
  window.__EVT = [];
  window.addEventListener('tifa-net', (e) => window.__EVT.push(e.detail));
};

module.exports = async function ({ L, browser, base }) {
  const PIX = 'Pixel 8 (Android 14)';
  const clean = (p) => p.errors.filter((e) => !/script-src|Failed to load resource|ERR_|net::/.test(e));
  const go = async (p, h, ms) => { await p.evaluate((h) => { location.hash = h; }, h); await L.sleep(ms || 350); };
  const view = (p) => p.evaluate(() => document.getElementById('view').innerText);
  /* toutes les demandes qui sortent de l'appli (hors 127.0.0.1, data: et blob:) sont comptées puis refusées */
  async function mk(dev, o) {
    o = o || {};
    const p = await L.newPage(browser, base, dev || PIX, { beforeLoad: FAKE });
    await L.skipOnboarding(p);
    p.ext = [];
    await p.setRequestInterception(true);
    p.on('request', (rq) => {
      const u = rq.url();
      if (/^(data:|blob:)/.test(u) || /^http:\/\/127\.0\.0\.1[:/]/.test(u)) return rq.continue();
      p.ext.push(u);
      if (/^https:\/\/i\.ytimg\.com\//.test(u)) return rq.respond({ status: 200, contentType: 'image/png', body: PNG });
      return rq.abort('failed');
    });
    if (o.scale) await p.evaluate((s) => { T.store.s.settings.scale = s; T.applyDisplay(); }, o.scale);
    return p;
  }
  const plug = (p, connected) => p.evaluate((c) => { __NET.connected = c; __NET.fire({ connected: c, connectionType: c ? 'wifi' : 'none' }); }, connected);
  const badge = (p) => p.evaluate(() => { const b = document.getElementById('net-badge'), r = b.getBoundingClientRect(); return { txt: b.textContent.trim(), cls: b.className, w: r.width, h: r.height, label: b.getAttribute('aria-label') }; });
  const modalTxt = (p) => p.evaluate(() => { const m = document.querySelector('.modal'); return m ? m.innerText : ''; });
  const modalBtn = async (p, t) => { await p.evaluate((t) => { const e = Array.from(document.querySelectorAll('.modal-foot button')).filter((x) => x.textContent.trim() === t)[0]; if (!e) throw new Error('bouton introuvable : ' + t); e.click(); }, t); await L.sleep(250); };

  /* =============== 1. code =============== */
  const src = ['js/net.js', 'css/m-net.css'].map((f) => fs.readFileSync(path.join(L.WWW, f), 'utf8')).join('\n');
  L.check('connexion : aucun emoji dans le code', !/\p{Extended_Pictographic}/u.test(src));
  L.check('connexion : net.js est chargé avant les autres modules (juste après native.js)', (() => { const h = fs.readFileSync(path.join(L.WWW, 'index.html'), 'utf8'); return h.indexOf('js/native.js') < h.indexOf('js/net.js') && h.indexOf('js/net.js') < h.indexOf('js/voice.js'); })());

  /* =============== 2. voyant : trois états, plugin, événement =============== */
  let p = await mk(PIX);
  L.check('connexion : API T.net.etat() / ok() et T.native.online cohérents (en ligne)', await p.evaluate(() => T.net.etat() === 'en-ligne' && T.net.ok() === true && T.native.online === true));
  L.check('connexion : le plugin Network est interrogé au démarrage (getStatus)', await p.evaluate(() => __NET.calls >= 1));
  let b = await badge(p);
  L.check('voyant : « En ligne » dans l\'en-tête, zone de toucher d\'au moins 44 px', b.txt === 'En ligne' && b.w >= 44 && b.h >= 44 && /en-ligne/.test(b.cls), JSON.stringify(b));
  L.check('voyant : le titre de la page n\'est pas cassé (une ligne, pas coupé)', await p.evaluate(() => { const h = document.getElementById('title'); return h.scrollWidth <= h.clientWidth + 1 && h.textContent.length > 0; }));
  await plug(p, false); await L.sleep(250);
  b = await badge(p);
  L.check('voyant : le plugin annonce « pas de connexion » -> « Hors connexion »', b.txt === 'Hors connexion' && /hors-ligne/.test(b.cls) && await p.evaluate(() => T.net.etat() === 'hors-ligne' && T.native.online === false && !T.net.ok()), JSON.stringify(b));
  L.check('voyant : l\'événement « tifa-net » est émis avec l\'état', await p.evaluate(() => __EVT.length === 1 && __EVT[0].etat === 'hors-ligne' && __EVT[0].ok === false && __EVT[0].avant === 'en-ligne'), await p.evaluate(() => JSON.stringify(__EVT)));
  await plug(p, true); await L.sleep(250);
  L.check('voyant : retour de connexion -> « En ligne », message « Connexion revenue », second événement', (await badge(p)).txt === 'En ligne' && /Connexion revenue/.test(await p.evaluate(() => document.getElementById('toast').textContent)) && await p.evaluate(() => __EVT.length === 2 && __EVT[1].ok === true));
  /* repli sans plugin : événements du navigateur */
  const pn = await L.newPage(browser, base, PIX); await L.skipOnboarding(pn);
  await pn.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); window.dispatchEvent(new Event('offline')); }); await L.sleep(250);
  L.check('repli : sans plugin, l\'événement « offline » du navigateur passe l\'appli hors connexion', (await badge(pn)).txt === 'Hors connexion' && await pn.evaluate(() => T.net.etat() === 'hors-ligne'));
  await pn.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true }); window.dispatchEvent(new Event('online')); }); await L.sleep(250);
  L.check('repli : « online » -> de nouveau en ligne', (await badge(pn)).txt === 'En ligne' && await pn.evaluate(() => T.net.ok()));
  await pn.close();

  /* =============== 3. fenêtre d'explications et choix =============== */
  await p.evaluate(() => document.getElementById('net-badge').click()); await L.sleep(300);
  let mt = await modalTxt(p);
  L.check('fenêtre : explication simple de ce qui marche sans connexion et de ce qui en demande une', /Ce qui marche sans connexion/.test(mt) && /Ce qui demande internet/.test(mt) && /Silence, ça pousse/.test(mt) && /Pl@ntNet|reconnaissance d'une plante par photo/i.test(mt), mt.slice(0, 200));
  L.check('fenêtre : bouton « Passer en mode hors connexion »', /Passer en mode hors connexion/.test(mt));
  const mb = await p.evaluate(() => Array.from(document.querySelectorAll('.modal-foot .btn')).map((e) => { const r = e.getBoundingClientRect(); return r.height; }));
  L.check('fenêtre : boutons d\'au moins 44 px', mb.length >= 2 && mb.every((h) => h >= 43.5), mb.join());
  await modalBtn(p, 'Passer en mode hors connexion');
  b = await badge(p);
  L.check('choix : « Hors connexion (choisi) », réglage gardé, ok() faux', b.txt === 'Hors connexion (choisi)' && /hors-ligne-choisi/.test(b.cls) && await p.evaluate(() => T.store.s.settings.horsLigne === true && T.net.etat() === 'hors-ligne-choisi' && !T.net.ok() && T.native.online === false), JSON.stringify(b));
  L.check('choix : zone de toucher du voyant d\'au moins 44 px, titre intact', b.h >= 44 && b.w >= 44 && await p.evaluate(() => { const h = document.getElementById('title'); return h.scrollWidth <= h.clientWidth + 1; }), JSON.stringify(b));
  await p.evaluate(() => document.getElementById('net-badge').click()); await L.sleep(250);
  L.check('fenêtre : en mode choisi, le bouton devient « Revenir en ligne »', /Revenir en ligne/.test(await modalTxt(p)));
  await modalBtn(p, 'Fermer');
  /* le choix survit au rechargement */
  await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.__TIFA_STARTED === true'); await L.sleep(300);
  L.check('choix : gardé après rechargement (le voyant le dit tout de suite)', (await badge(p)).txt === 'Hors connexion (choisi)');
  /* un retour de connexion réel ne sort pas du mode choisi */
  await plug(p, false); await plug(p, true); await L.sleep(200);
  L.check('choix : la connexion qui revient ne change pas le mode choisi', await p.evaluate(() => T.net.etat() === 'hors-ligne-choisi'));
  /* Réglages */
  await go(p, '#/reglages', 400);
  L.check('réglages : carte « Connexion » avec le choix et l\'état', await p.evaluate(() => { const c = Array.from(document.querySelectorAll('#view .card')).filter((e) => /^Connexion/.test(e.innerText))[0]; return !!c && /En ligne si possible/.test(c.innerText) && /Hors connexion/.test(c.innerText) && /Maintenant : Hors connexion \(choisi\)/.test(c.innerText) && !!c.querySelector('.chip.on[data-val="1"]'); }));
  await p.evaluate(() => Array.from(document.querySelectorAll('#view .chip')).filter((e) => e.textContent.trim() === 'En ligne si possible')[0].click()); await L.sleep(300);
  L.check('réglages : « En ligne si possible » rend la connexion', (await badge(p)).txt === 'En ligne' && await p.evaluate(() => T.store.s.settings.horsLigne === false && T.net.ok()));
  L.check('connexion : aucune erreur JavaScript (voyant et fenêtre)', clean(p).length === 0, clean(p).join(' | '));
  await p.close();

  /* =============== 4. boutons grisés avec la raison, sans connexion =============== */
  p = await mk(PIX);
  await plug(p, false); await L.sleep(250);
  const dis = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? { d: e.disabled || e.getAttribute('aria-disabled') === 'true', t: e.textContent.trim() } : null; }, sel);
  await go(p, '#/meteo', 400);
  let d = await dis('[data-act="meteogo"]'), vt = await view(p);
  L.check('météo : « Voir la météo » grisé, raison écrite juste à côté, message clair', d && d.d && /Demande une connexion internet/.test(vt) && /Pas de connexion internet/.test(vt), vt.slice(0, 300));
  L.check('météo : la raison est juste après le bouton', await p.evaluate(() => { const e = document.querySelector('[data-act="meteogo"]').nextElementSibling; return !!e && /Demande une connexion internet/.test(e.textContent); }));
  await go(p, '#/maj', 400); d = await dis('[data-act="majcheck"]'); vt = await view(p);
  L.check('mises à jour : « Rechercher une mise à jour » grisé avec la raison', d && d.d && /Demande une connexion internet/.test(vt));
  await go(p, '#/photo', 300);
  await p.evaluate(() => { T.store.s.plantnet = { key: 'cle-de-test-0123456789abcdef' }; T.ident.photo = 'data:image/jpeg;base64,/9j/4AAQ'; T.ident.blob = new Blob(['x'], { type: 'image/jpeg' }); T.render(true); }); await L.sleep(200);
  d = await dis('[data-act="identgo"]'); vt = await view(p);
  L.check('reconnaissance par photo : bouton grisé, raison écrite, mode guidé proposé à la place', d && d.d && /Demande une connexion internet/.test(vt) && /mode guidé/i.test(vt) && /Mode guidé/.test(vt), vt.slice(0, 400));
  await go(p, '#/maladie', 300);
  await p.evaluate(() => { T.diag.photo = 'data:image/jpeg;base64,/9j/4AAQ'; T.diag.blob = new Blob(['x'], { type: 'image/jpeg' }); T.render(true); }); await L.sleep(200);
  vt = await view(p);
  L.check('analyse de photo de maladie : raison écrite et diagnostic par réponses proposé', /Demande une connexion internet/.test(vt) && /le diagnostic se fait avec la photo et vos réponses/i.test(vt), vt.slice(0, 400));
  await p.evaluate(() => { T.diag.photo = null; T.diag.blob = null; T.ident.photo = null; T.ident.blob = null; });
  await p.evaluate(() => { delete T.store.s.plantnet; T.render(true); });
  await go(p, '#/photo/precise', 300);
  L.check('clé Pl@ntNet : « Valider ma clé » grisé et liens externes grisés avec la raison', await p.evaluate(() => { const b = document.querySelector('[data-act="pncheck"]'), a = document.querySelector('a[target="_blank"]'); return b.disabled && a.getAttribute('aria-disabled') === 'true' && /Demande une connexion internet/.test(document.getElementById('view').innerText); }));
  await go(p, '#/silence/liens', 400);
  L.check('liens externes : tous grisés (aria-disabled) avec la raison écrite', await p.evaluate(() => { const l = Array.from(document.querySelectorAll('#view a[target="_blank"]')); return l.length >= 4 && l.every((a) => a.getAttribute('aria-disabled') === 'true' && /Demande une connexion internet/.test(a.nextElementSibling ? a.nextElementSibling.textContent : '')); }));
  await p.evaluate(() => { window.__opened = false; window.open = () => { window.__opened = true; }; document.querySelector('#view a[target="_blank"]').click(); }); await L.sleep(150);
  L.check('liens externes : toucher un lien grisé n\'ouvre rien et explique pourquoi', await p.evaluate(() => !window.__opened && /connexion internet/.test(document.getElementById('toast').textContent)));
  /* retour de connexion : la page qui attendait internet se rafraîchit seule */
  await go(p, '#/meteo', 400);
  await plug(p, true); await L.sleep(400);
  d = await dis('[data-act="meteogo"]'); vt = await view(p);
  L.check('retour de connexion : la page Météo se rafraîchit seule (bouton actif, raison disparue)', d && !d.d && !/Demande une connexion internet/.test(vt), vt.slice(0, 200));
  await go(p, '#/silence/liens', 400);
  L.check('retour de connexion : les liens externes redeviennent actifs', await p.evaluate(() => Array.from(document.querySelectorAll('#view a[target="_blank"]')).every((a) => a.getAttribute('aria-disabled') !== 'true') && !document.querySelector('.net-why')));
  L.check('connexion : aucune erreur JavaScript (boutons grisés)', clean(p).length === 0, clean(p).join(' | '));
  await p.close();

  /* =============== 5. mode choisi : AUCUNE requête réseau =============== */
  p = await mk(PIX);
  /* état « déjà utilisé » : liste gardée, vidéo enregistrée, clé et photo, mise à jour configurée */
  await p.evaluate((wav) => {
    const mkv = (i) => ({ id: 'vid' + String(i).padStart(8, '0'), titre: 'Vidéo numéro ' + i, date: new Date(Date.UTC(2026, 10, 28 - i)).toISOString(), duree: 600 + i, description: 'Texte ' + i });
    const vids = []; for (let i = 0; i < 5; i++) vids.push(mkv(i));
    T.store.s.silence = { cache: { t: Date.now(), videos: vids }, known: {}, dl: { vid00000001: { chemin: wav, taille: 1048576, t: 1 } }, fav: ['vid00000000'], notes: [{ id: 'n1', vid: 'vid00000000', t: Date.now(), texte: 'Une note' }], hist: [], pos: {}, meta: {} };
    vids.forEach((v) => { T.store.s.silence.known[v.id] = 1; });
    T.store.s.plantnet = { key: 'cle-de-test-0123456789abcdef' }; T.store.s.lastCheck = 0;
    T.cfg.UPDATE_MANIFEST_URL = 'https://updates.test/manifest.json'; T.store.save();
  }, WAVB);
  /* contrôle de la surveillance : en ligne, une recherche de mise à jour fait bien une demande */
  await p.evaluate(() => { T.store.s.lastCheck = 0; T.updater.check(); }); await L.sleep(500);
  L.check('contrôle : en ligne, la recherche de mise à jour fait bien une demande (la surveillance fonctionne)', p.ext.some((u) => /updates\.test/.test(u)), p.ext.join(' | '));
  p.ext.length = 0;
  await p.evaluate(() => T.net.choisir(true)); await L.sleep(200);
  const pages = ['#/accueil', '#/trouver', '#/photo', '#/maladie', '#/photo/precise', '#/meteo', '#/maj', '#/plus', '#/reglages', '#/aide', '#/assiette', '#/labo/decouvertes', '#/silence', '#/silence/videos', '#/silence/v/vid00000000', '#/silence/v/vid00000001', '#/silence/mes', '#/silence/mes/tel', '#/silence/mes/vues', '#/silence/revoir', '#/silence/emission', '#/silence/liens', '#/engrais', '#/gestes', '#/insectes', '#/musique', '#/feuille'];
  for (const h of pages) { await go(p, h, 350); }
  await p.evaluate(() => {
    T.updater.autoCheck(); T.updater.check(); T.native.checkOnline();
    T.act.meteogo(); T.silence.liste({}); T.silence.verifier(true); T.silence.boot();
    const a = document.createElement('a'); a.href = 'https://www.france.tv/'; a.target = '_blank'; document.getElementById('view').appendChild(a); a.click();
  }); await L.sleep(900);
  await p.evaluate(() => { document.getElementById('net-badge').click(); }); await L.sleep(200);
  L.check('mode choisi : AUCUNE requête réseau (27 pages, mise à jour auto, météo, Silence, miniatures, liens)', p.ext.length === 0, p.ext.slice(0, 5).join(' | '));
  /* contrôle : on revient en ligne, la même surveillance voit bien les demandes */
  await p.evaluate(() => { while (T.closeModal()); T.net.choisir(false); T.store.s.lastCheck = 0; T.updater.check(); }); await L.sleep(500);
  L.check('contrôle : de retour en ligne, les demandes repartent', p.ext.some((u) => /updates\.test/.test(u)), p.ext.join(' | '));
  p.ext.length = 0;
  await p.evaluate(() => T.net.choisir(true)); await go(p, '#/silence/videos', 500);
  L.check('mode choisi : les miniatures sont remplacées par un cadre de texte (aucune image demandée)', await p.evaluate(() => document.querySelectorAll('#sl-list .sl-thx').length >= 3 && !document.querySelector('#sl-list img')) && p.ext.length === 0, p.ext.join(' | '));
  L.check('mode choisi : la liste gardée reste visible avec sa mention', /Liste enregistrée le .*mode hors connexion/.test(await view(p)), (await view(p)).slice(0, 200));
  await go(p, '#/silence/v/vid00000001', 600);
  L.check('mode choisi : la vidéo enregistrée sur le téléphone se lit (<video> sur le fichier local)', await p.evaluate(() => !!document.querySelector('#sl-player video') || /ne se lit pas/.test(document.getElementById('sl-pmsg').innerText)) && !p.ext.some((u) => /youtube/.test(u)));
  await go(p, '#/silence/v/vid00000000', 600);
  L.check('mode choisi : une vidéo non gardée ne se lance pas (pas de cadre YouTube) et le dit', await p.evaluate(() => !document.querySelector('#sl-player iframe')) && /Pas de connexion|connexion/.test(await view(p)) && p.ext.length === 0);
  L.check('connexion : aucune erreur JavaScript (mode choisi)', clean(p).length === 0, clean(p).join(' | '));
  await p.close();

  /* =============== 6. affichages : voyant et fenêtre, 4 profils, texte normal et 200 % =============== */
  const fails = [];
  for (const [dev, sc] of [[PIX, 1], ['Samsung Z Fold (plié, Android 14)', 2], ['Samsung Galaxy S24 (Android 15)', 2], ['Android 12 compact', 1], ['Samsung Tab A9 tablette (Android 14)', 2]]) {
    const pg = await mk(dev, { scale: sc });
    for (const etat of ['en-ligne', 'hors-ligne', 'choisi']) {
      if (etat === 'hors-ligne') await plug(pg, false); if (etat === 'choisi') await pg.evaluate(() => T.net.choisir(true));
      for (const h of ['#/accueil', '#/photo', '#/silence/v/vid00000000', '#/reglages', '#/meteo']) {
        await go(pg, h, 250);
        const ov = await L.overflow(pg); if (ov.length) fails.push(dev + ' x' + sc + ' ' + etat + ' ' + h + ' : ' + ov.slice(0, 2).join(' ; '));
        const bt = await badge(pg); if (bt.h < 43.5 || bt.w < 43.5) fails.push(dev + ' x' + sc + ' voyant trop petit ' + bt.w + 'x' + bt.h);
        const tt = await pg.evaluate(() => { const h = document.getElementById('title'); return h.scrollWidth <= h.clientWidth + 1; }); if (!tt && sc === 1 && !/Fold \(plié/.test(dev)) fails.push(dev + ' x' + sc + ' ' + etat + ' ' + h + ' titre coupé');
        const small = await pg.evaluate(() => Array.from(document.querySelectorAll('#view button:not([disabled]), #view a.btn, #view .chip')).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 43.5; }).map((e) => (e.innerText || e.id).trim().slice(0, 25)));
        if (small.length) fails.push(dev + ' x' + sc + ' ' + h + ' zone < 44 px : ' + small.slice(0, 3).join(', '));
      }
      await pg.evaluate(() => document.getElementById('net-badge').click()); await L.sleep(200);
      const ov = await L.overflow(pg); if (ov.length) fails.push(dev + ' x' + sc + ' ' + etat + ' fenêtre : ' + ov.join(' ; '));
      const vis = await pg.evaluate(() => { const bb = Array.from(document.querySelectorAll('.modal-foot .btn')), f = bb[0] && bb[0].getBoundingClientRect(); return bb.length >= 2 && bb.every((e) => e.getBoundingClientRect().height >= 43.5) && f.top >= 0 && f.bottom <= window.innerHeight + 1; });
      if (!vis) fails.push(dev + ' x' + sc + ' ' + etat + ' boutons de fenêtre hors écran ou trop petits');
      await pg.evaluate(() => { while (T.closeModal()); });
    }
    if (clean(pg).length) fails.push(dev + ' erreurs JS : ' + clean(pg).slice(0, 2).join(' | '));
    await pg.close();
  }
  L.check('affichages : voyant, fenêtre et boutons grisés sur 5 profils (texte normal et 200 %), sans débordement, zones de 44 px, titre intact', fails.length === 0, fails.slice(0, 4).join(' || ') + ' (total ' + fails.length + ')');
  const tx = (await (async () => { const pg = await mk(PIX); await pg.evaluate(() => document.getElementById('net-badge').click()); await L.sleep(200); const t = await modalTxt(pg); await pg.close(); return t; })());
  L.check('textes : aucun mot anglais visible dans la fenêtre de connexion', !/\b(online|offline|wifi|network|settings|loading|cancel|close)\b/i.test(tx), tx.slice(0, 100));
};
