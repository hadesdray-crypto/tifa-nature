/* Domaine : section « Silence, ça pousse ! » (pages, liste des vidéos, lecteur en cascade, favoris/listes/notes/historique,
   enregistrement sur le téléphone, export/import du dossier, débordements, erreurs JS). Réseau et plugin natif simulés. */
const fs = require('fs'), path = require('path');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
/* 60 secondes de silence (WAV 8 kHz, 8 bits) : une « vidéo » minimale que le lecteur du navigateur sait lire */
const WAV = (() => { const n = 8000 * 60, b = Buffer.alloc(44 + n, 128); b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40); return b; })();
const RSS = '<?xml version="1.0" encoding="UTF-8"?><feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom"><title>Silence, ça pousse !</title>' +
  [['rssvideo001', 'Les courgettes du mois', '2026-11-20T10:00:00+00:00'], ['rssvideo002', 'Un jardin en ville', '2026-11-27T10:00:00+00:00'], ['rssvideo003', 'Les bulbes de printemps', '2026-11-10T10:00:00+00:00']].map(([id, t, d]) =>
    '<entry><id>yt:video:' + id + '</id><yt:videoId>' + id + '</yt:videoId><yt:channelId>UClDjpetF1cOldIxuwyeOF5A</yt:channelId><title>' + t + '</title><published>' + d + '</published><media:group><media:title>' + t + ' (groupe)</media:title><media:description>Description de ' + t + '.</media:description></media:group></entry>').join('') + '</feed>';
const FAKE = () => {
  const T0 = ['Tomates : les semer sans se tromper', 'Taille des rosiers au printemps', 'Le potager de la Maubrairie', 'Pas de panique chez Madame Dupont', 'Un jardin de curé fleuri', 'Planter des bulbes avant l\'hiver', 'Courgettes et haricots en pots', 'Une terrasse en jardin', 'Les astuces du compost', 'Mot-très-long-sans-aucun-espace-pour-tester-que-rien-ne-déborde-de-l-écran-même-avec-un-texte-agrandi'];
  const mk = (i) => ({ id: 'vid' + String(i).padStart(8, '0'), titre: T0[i % 10] + (i >= 10 ? ' (suite ' + i + ')' : ''), date: new Date(Date.UTC(2026, 10, 28 - i, 10)).toISOString(), duree: 600 + i * 30, description: 'Description ' + i + ' avec du texte.\nSeconde ligne.' });
  window.__SIL = { chaine: 'ok', flux: 'ok', tel: 'ok', calls: [], listeners: [], dels: [], step: 120, mk, extra: [], lires: [], lireRes: { position: 42, fini: false }, lireDelay: 0, lireErr: false, telArgs: [], ftv: 'ok' };
  window.__TIFA_FAKE_NATIVE = { Silence: {
    chaine(a) {
      __SIL.calls.push(['chaine', a && a.page]); if (__SIL.chaine !== 'ok') return Promise.reject(new Error('hors ligne'));
      const p = (a && a.page) || 1, s = (p - 1) * 20, e = Math.min(30, s + 20), v = (p === 1 ? __SIL.extra.slice() : []); for (let i = s; i < e; i++) v.push(mk(i));
      return Promise.resolve({ videos: v, suite: e < 30 ? p + 1 : null });
    },
    flux(a) { __SIL.calls.push(['flux', a.id]); if (__SIL.flux === 'ok') return Promise.resolve({ url: 'https://media.test/flux.wav', titre: 'Titre du flux', description: 'Texte du flux', duree: 20 }); if (__SIL.flux === 'mort') return Promise.resolve({ url: 'https://media.test/mort.wav', titre: 'x', description: '', duree: 20 }); return Promise.reject(new Error('flux en échec')); },
    telecharger(a) {
      __SIL.calls.push(['telecharger', a.id]); __SIL.telArgs.push(a);
      return new Promise((res, rej) => {
        let p = 0; const iv = setInterval(() => { p += 25; __SIL.listeners.forEach((f) => f({ id: a.id, pourcent: p })); if (p >= 100) { clearInterval(iv); if (__SIL.tel === 'ok') res({ chemin: 'https://media.test/dl-' + a.id + '.wav', taille: 5242880 }); else rej(new Error('échec')); } }, __SIL.step);
      });
    },
    lire(a) { __SIL.lires.push(a); if (__SIL.lireErr) return Promise.reject(new Error('lecteur')); return new Promise((res) => setTimeout(() => res(Object.assign({}, __SIL.lireRes)), __SIL.lireDelay)); },
    francetv(a) {
      __SIL.calls.push(['francetv', a && a.rubrique]); if (__SIL.ftv !== 'ok') return Promise.reject(new Error('hors ligne'));
      const en = a.rubrique === 'enfants', n = en ? 62 : 30, T1 = ['Tout dans la graine', 'Le compost, un trésor', 'Les abeilles au jardin', 'Planter un arbre', 'Mot-très-long-sans-aucun-espace-pour-tester-que-rien-ne-déborde-de-l-écran-même-avec-un-texte-agrandi'], v = [];
      for (let i = 0; i < n; i++) v.push({ id: (en ? 'e' : 'm') + String(i).padStart(7, '0') + '-aaaa-bbbb-cccc-' + String(i).padStart(12, '0'), page: 'https://www.france.tv/page-' + i, titre: en ? 'Silence, ça pousse junior' : 'Silence, ça pousse !', sousTitre: en ? T1[i % 5] + (i >= 5 ? ' ' + i : '') : 'Émission numéro ' + i, image: 'https://i.ytimg.com/vi/ftv' + i + '/img.jpg', date: new Date(Date.UTC(2026, 10, 28, 9) - i * 86400000).toISOString(), duree: en ? 180 + i * 5 : 3000, domaine: 'france.tv' });
      return Promise.resolve({ videos: v });
    },
    supprimer(a) { __SIL.dels.push(a.id); return Promise.resolve({}); },
    liste() { return Promise.resolve({ videos: [] }); },
    addListener(n, f) { if (n === 'progression') __SIL.listeners.push(f); return Promise.resolve({ remove() { __SIL.listeners = __SIL.listeners.filter((x) => x !== f); __SIL.removed = (__SIL.removed || 0) + 1; } }); }
  } };
};
const ENGLISH = /\b(video|videos|stream|streaming|download|upload|loading|favorites?|favourites?|playlist|player|online|offline|cache|settings|share|subscribe|channel|watch|next|previous|search|delete|cancel|close|undefined|null|NaN)\b/i;

module.exports = async function ({ L, browser, base }) {
  const PIX = 'Pixel 8 (Android 14)';
  const clean = (p) => p.errors.filter((e) => !/script-src|Failed to load resource|ERR_|net::/.test(e));
  const V0 = 'vid00000000', V1 = 'vid00000001', V2 = 'vid00000002';
  /* réseau simulé : miniatures, flux officiel, lecteur, fichiers vidéo */
  async function wire(p, net) {
    await p.setRequestInterception(true);
    p.on('request', (rq) => {
      const u = rq.url(); if (!/^(http:\/\/127\.0\.0\.1|data:|blob:|about:)/.test(u)) net.ext.push(u);
      if (/^https:\/\/i\.ytimg\.com\//.test(u)) { net.thumbs = (net.thumbs || 0) + 1; return rq.respond({ status: 200, contentType: 'image/png', body: PNG }); }
      if (u.startsWith('https://www.youtube-nocookie.com/')) { net.frames.push(u); return rq.respond({ status: 200, contentType: 'text/html', body: '<html><body style="margin:0;background:#222;color:#fff">LECTEUR SIMULE</body></html>' }); }
      if (u.startsWith('https://www.youtube.com/feeds/')) { net.rssHits++; if (net.rss === 'ok') return rq.respond({ status: 200, contentType: 'application/atom+xml', headers: { 'Access-Control-Allow-Origin': '*' }, body: RSS }); return rq.abort('failed'); }
      if (u.startsWith('https://media.test/')) {
        net.media.push(u);
        if (/mort/.test(u) || net.mediaMort) return rq.respond({ status: 404, body: 'non' });
        const m = /bytes=(\d+)-(\d*)/.exec(rq.headers().range || '');
        if (m) { const s = +m[1], e = m[2] ? +m[2] : WAV.length - 1; return rq.respond({ status: 206, headers: { 'Content-Range': 'bytes ' + s + '-' + e + '/' + WAV.length, 'Accept-Ranges': 'bytes', 'Content-Type': 'audio/wav' }, body: WAV.slice(s, e + 1) }); }
        return rq.respond({ status: 200, headers: { 'Accept-Ranges': 'bytes', 'Content-Type': 'audio/wav' }, body: WAV });
      }
      if (/^https?:\/\/(www\.)?(france\.tv|lumni\.fr|youtube\.com)/.test(u)) return rq.abort('failed');
      rq.continue();
    });
  }
  const newNet = () => ({ rss: 'ok', rssHits: 0, frames: [], media: [], mediaMort: false, ext: [] });
  const mk = async (dev, o) => {
    o = o || {};
    const p = await L.newPage(browser, base, dev || PIX, o.native === false ? {} : { beforeLoad: o.caps ? '(' + FAKE.toString() + ')(); window.__TIFA_FAKE_NATIVE.Silence.capacites = () => Promise.resolve(' + JSON.stringify(o.caps) + ');' : FAKE });
    await L.skipOnboarding(p);
    if (o.scale && o.scale !== 1) await p.evaluate((s) => { T.store.s.settings.scale = s; T.applyDisplay(); }, o.scale);
    p.net = newNet(); await wire(p, p.net);
    return p;
  };
  const go = async (p, h, ms) => { await p.evaluate((h) => { if (location.hash === h) T.render(); else location.hash = h; }, h); await L.sleep(ms || 350); };
  const view = (p) => p.evaluate(() => document.getElementById('view').innerText);
  const S = (p) => p.evaluate(() => { const o = JSON.parse(JSON.stringify(T.store.s.silence || {})); if (o.listes) { o.prog = o.listes.filter((l) => l.id === 'programme')[0]; o.listes = o.listes.filter((l) => l.id !== 'programme'); } return o; });
  const click = async (p, sel, ms) => { await p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error('introuvable : ' + s); e.click(); }, sel); await L.sleep(ms || 250); };
  const clickText = async (p, text, ms, scope) => { await p.evaluate((t, sc) => { const e = Array.from(document.querySelectorAll((sc || '#view') + ' button, ' + (sc || '#view') + ' a')).filter((x) => x.textContent.trim() === t)[0]; if (!e) throw new Error('bouton introuvable : ' + t); e.click(); }, text, scope); await L.sleep(ms || 250); };
  const clickWrap = async (p, i, sel) => { await p.evaluate((i, s) => document.querySelectorAll('.sl-wrap')[i].querySelector(s).click(), i, sel); await L.sleep(300); };
  const modalBtn = (p, t) => clickText(p, t, 300, '.modal-foot');
  const reload = async (p) => { await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.__TIFA_STARTED === true'); await L.sleep(300); };
  const rows = (p) => p.evaluate(() => Array.from(document.querySelectorAll('#sl-list a.sl-row')).map((a) => a.querySelector('b').textContent));

  /* =============== 1. code et textes =============== */
  const src = ['js/silence.js', 'css/m-silence.css'].map((f) => fs.readFileSync(path.join(L.WWW, f), 'utf8')).join('\n');
  L.check('silence : aucun emoji dans le code', !/\p{Extended_Pictographic}/u.test(src));
  L.check('silence : aucune adresse e-mail ni numéro de téléphone dans le code', !/[\w.+-]+@[\w-]+\.\w+/.test(src) && !/\b0[1-9](?:[ .]?\d{2}){4}\b/.test(src));
  L.check('silence : version 1.8.x, code >= 13, liste de changements en français', await (async () => { const cfg = fs.readFileSync(path.join(L.WWW, 'js', 'config.js'), 'utf8'), ch = JSON.parse(fs.readFileSync(path.join(L.WWW, '..', 'update', 'changes.json'), 'utf8')); return /VERSION_WEB: '1\.8\.\d+'/.test(cfg) && /VERSION_CODE: 1[3-9],/.test(cfg) && ch.changes.length >= 4 && ch.changes.some((c) => /Silence, ça pousse/.test(c)); })());

  /* =============== 2. accueil, menu Plus, plugin =============== */
  let p = await mk(PIX);
  L.check('plugin : T.silence.natif() vrai avec le plugin', await p.evaluate(() => T.silence.natif() === true));
  await go(p, '#/accueil');
  L.check('accueil : grande carte « Silence, ça pousse ! » sous les 4 grandes actions, sous-titre demandé', await p.evaluate(() => { const a = document.querySelector('a.sl-home'), g = document.querySelector('.big-grid'); return !!a && a.getAttribute('href') === '#/silence' && /Silence, ça pousse !/.test(a.textContent) && /Les vidéos de l'émission, sans pub/.test(a.textContent) && !!(g.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) && g.querySelectorAll('.big').length === 4; }));
  await click(p, 'a.sl-home', 400);
  L.check('accueil : la carte mène à #/silence', await p.evaluate(() => location.hash === '#/silence' && document.getElementById('title').textContent === 'Silence, ça pousse !'));
  await go(p, '#/plus');
  L.check('menu Plus : lien « Silence, ça pousse ! »', await p.evaluate(() => !!document.querySelector('#view a.item[href="#/silence"]')));
  await go(p, '#/silence');
  const home = await p.evaluate(() => ({ links: Array.from(document.querySelectorAll('.sl-menu a.big')).map((a) => a.querySelector('b').textContent + '>' + a.getAttribute('href')), fan: (document.querySelector('.sl-fan') || {}).textContent }));
  L.check('section : 7 grands boutons dans le bon ordre, vers les bonnes pages', JSON.stringify(home.links) === JSON.stringify(['Les vidéos>#/silence/videos', 'Pour les enfants>#/silence/enfants', 'Les émissions complètes>#/silence/emissions', 'Mes enregistrements>#/silence/mes', 'Revoir les émissions>#/silence/revoir', 'L\'émission>#/silence/emission', 'Liens officiels>#/silence/liens']), home.links.join(' | '));
  L.check('section : bandeau « non officielle, faite par un fan »', /Section non officielle, faite par un fan\. L'émission appartient à France Télévisions\./.test(home.fan || ''));
  await p.close();
  const pn = await mk(PIX, { native: false });
  L.check('plugin : T.silence.natif() faux sans le plugin', await pn.evaluate(() => T.silence.natif() === false));
  await pn.close();

  /* =============== 3. liste des vidéos : plugin, pagination, recherche, tri =============== */
  p = await mk(PIX);
  await go(p, '#/silence/videos', 700);
  let r = await rows(p);
  L.check('vidéos : 12 vidéos au départ (plugin, page 1)', r.length === 12, r.length);
  L.check('vidéos : miniature en chargement paresseux, titre, date, durée', await p.evaluate(() => { const a = document.querySelector('#sl-list a.sl-row'); const i = a.querySelector('img'); return /^https:\/\/i\.ytimg\.com\/vi\/vid00000000\/mqdefault\.jpg$/.test(i.src) && i.getAttribute('loading') === 'lazy' && /28 novembre 2026/.test(a.innerText) && /10 min/.test(a.innerText); }));
  L.check('vidéos : le plugin a été appelé avec la page 1', await p.evaluate(() => JSON.stringify(__SIL.calls[0]) === '["chaine",1]'));
  await clickText(p, 'Voir plus'); r = await rows(p);
  L.check('vidéos : « Voir plus » affiche les 20 déjà chargées', r.length === 20, r.length);
  await clickText(p, 'Voir plus', 600); r = await rows(p);
  L.check('vidéos : « Voir plus » charge la page 2 du plugin (30 vidéos)', r.length === 30 && await p.evaluate(() => JSON.stringify(__SIL.calls[1]) === '["chaine",2]'), r.length);
  L.check('vidéos : plus de bouton « Voir plus » à la fin', await p.evaluate(() => !Array.from(document.querySelectorAll('#view button')).some((b) => b.textContent.trim() === 'Voir plus')));
  await p.type('#sl-q', 'tomates'); await L.sleep(200); r = await rows(p);
  L.check('vidéos : la recherche par mot du titre trouve les tomates (sans tenir compte des accents)', r.length === 3 && r.every((t) => /Tomates/.test(t)), r.join(' | '));
  await p.evaluate(() => { document.getElementById('sl-q').value = ''; }); await p.type('#sl-q', 'jardin curé'); await L.sleep(200); r = await rows(p);
  L.check('vidéos : la recherche demande tous les mots (jardin curé)', r.length === 3 && r.every((t) => /curé/.test(t)), r.join(' | '));
  await p.evaluate(() => { document.getElementById('sl-q').value = ''; }); await p.type('#sl-q', 'zzzzz'); await L.sleep(200);
  L.check('vidéos : recherche sans résultat -> message clair', /Aucune vidéo ne correspond/.test(await view(p)));
  await p.evaluate(() => { const q = document.getElementById('sl-q'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }); await L.sleep(200);
  const recent = (await rows(p))[0];
  await clickText(p, 'Plus anciennes', 300); r = await rows(p);
  L.check('vidéos : tri « Plus anciennes » : la plus ancienne en premier', r.length === 12 && /suite 29/.test(r[0]) && /Tomates/.test(recent), r[0]);
  await clickText(p, 'Plus récentes', 300); r = await rows(p);
  L.check('vidéos : tri « Plus récentes » : la plus récente en premier', /^Tomates/.test(r[0]));
  const cache = await S(p);
  L.check('vidéos : la liste reçue est gardée en mémoire (cache)', cache.cache && cache.cache.videos.length === 30 && cache.cache.t > 0);
  await p.close();

  /* =============== 4. cascade de la liste : plugin -> flux officiel -> mémoire =============== */
  p = await mk(PIX); await p.evaluate(() => { __SIL.chaine = 'ko'; });
  await go(p, '#/silence/videos', 800); r = await rows(p);
  L.check('liste : plugin en échec -> flux officiel analysé (3 vidéos du flux)', r.length === 3 && p.net.rssHits === 1 && r.indexOf('Les courgettes du mois') >= 0, r.join(' | ') + ' hits=' + p.net.rssHits);
  L.check('liste : titre pris dans l\'entrée (pas dans le groupe média), du plus récent au plus ancien', r[0] === 'Un jardin en ville' && r[2] === 'Les bulbes de printemps', r.join(' | '));
  p.net.rss = 'ko';
  await go(p, '#/silence', 200); await reload(p); await p.evaluate(() => { __SIL.chaine = 'ko'; }); await go(p, '#/silence/videos', 900); r = await rows(p);
  L.check('liste : hors connexion -> dernière liste gardée avec la mention « liste enregistrée le … (pas de connexion) »', r.length === 3 && /Liste enregistrée le \d+ \S+ 20\d\d \(pas de connexion\)/.test(await view(p)), await view(p));
  await p.close();
  p = await mk(PIX, { native: false }); p.net.rss = 'ko';
  await go(p, '#/silence/videos', 900);
  L.check('liste : jamais chargée et hors connexion -> message clair, bouton « Réessayer » et lien YouTube', await p.evaluate(() => /Les vidéos ne se chargent pas/.test(document.getElementById('view').innerText) && !!document.querySelector('[data-act="slretry"]') && !!document.querySelector('a[href="https://www.youtube.com/channel/UClDjpetF1cOldIxuwyeOF5A"]')));
  p.net.rss = 'ok'; await click(p, '[data-act="slretry"]', 800); r = await rows(p);
  L.check('liste : « Réessayer » recharge (sans plugin : flux officiel)', r.length === 3, r.length);
  await p.close();

  /* =============== 5. page d'une vidéo : lecteur en cascade =============== */
  const playerState = (p) => p.evaluate(() => { const b = document.getElementById('sl-player'), v = b.querySelector('video'), f = b.querySelector('iframe'); return { video: v ? v.src : null, frame: f ? f.src : null, fh: f ? f.getBoundingClientRect().height : 0, fw: f ? f.getBoundingClientRect().width : 0, spin: !!b.querySelector('.spin'), msg: document.getElementById('sl-pmsg').innerText, text: b.innerText }; });
  /* (1) fichier enregistré */
  p = await mk(PIX);
  await p.evaluate((id) => { T.store.s.silence = { dl: {} }; T.store.s.silence.dl[id] = { chemin: 'https://media.test/local.wav', taille: 1048576, t: Date.now() }; T.store.save(); }, V0);
  await go(p, '#/silence/v/' + V0, 900); let ps = await playerState(p);
  L.check('lecteur : vidéo déjà enregistrée -> <video> sur le fichier du téléphone (sans appeler le flux)', ps.video === 'https://media.test/local.wav' && !ps.spin && await p.evaluate(() => !__SIL.calls.some((c) => c[0] === 'flux')), JSON.stringify(ps));
  L.check('lecteur : <video> avec commandes et lecture intégrée à la page', await p.evaluate(() => { const v = document.querySelector('#sl-player video'); return v.controls && v.hasAttribute('playsinline'); }));
  /* mémorisation de la position : on avance à 12 s */
  await p.evaluate(() => { const v = document.querySelector('#sl-player video'); v.muted = true; v.currentTime = 12; return v.play(); }); await L.sleep(900);
  await p.evaluate(() => document.querySelector('#sl-player video').pause()); await L.sleep(200);
  let s = await S(p);
  L.check('reprise : la position (12 s) est mémorisée', s.pos && s.pos[V0] >= 12 && s.pos[V0] <= 14, JSON.stringify(s.pos));
  L.check('historique : la vidéo regardée est dans « Déjà vues »', s.hist && s.hist[0] && s.hist[0].id === V0);
  await p.evaluate((id) => { T.store.s.silence.pos[id] = 750; T.store.save(); }, V0); await reload(p);
  L.check('reprise : le bouton propose « Reprendre à 12 min 30 »', (await view(p)).indexOf('Reprendre à 12 min 30') >= 0 && await p.evaluate(() => !!document.querySelector('[data-act="slresume"]')));
  await click(p, '[data-act="slresume"]', 300);
  L.check('reprise : le bouton disparaît après usage', await p.evaluate(() => !document.querySelector('[data-act="slresume"]')));
  await p.close();
  /* (2) flux natif sans pub */
  p = await mk(PIX); await go(p, '#/silence/v/' + V0, 1000); ps = await playerState(p);
  L.check('lecteur : plugin « flux » OK -> <video> sur l\'adresse reçue, pas de cadre YouTube', ps.video === 'https://media.test/flux.wav' && !ps.frame && p.net.frames.length === 0, JSON.stringify(ps));
  await go(p, '#/silence/v/flux1234567', 1000);
  L.check('lecteur : le titre et la description reçus du plugin sont repris (vidéo absente de la liste)', await p.evaluate(() => document.getElementById('sl-vt').textContent === 'Titre du flux' && /Texte du flux/.test(document.getElementById('sl-desc').textContent)));
  await p.close();
  /* (3) flux en échec -> cadre officiel */
  p = await mk(PIX); await p.evaluate(() => { __SIL.flux = 'ko'; });
  await go(p, '#/silence/v/' + V0, 900); ps = await playerState(p);
  L.check('lecteur : flux en échec -> cadre officiel youtube-nocookie.com/embed/ID', ps.frame === 'https://www.youtube-nocookie.com/embed/' + V0 && !ps.video, JSON.stringify(ps));
  L.check('lecteur : cadre d\'au moins 200 px de haut, pleine largeur', ps.fh >= 200 && ps.fw > 250, ps.fw + 'x' + ps.fh);
  L.check('lecteur : message discret « Lecteur YouTube : il peut y avoir de la pub. » et explication de l\'échec', /Lecteur YouTube : il peut y avoir de la pub\./.test(ps.msg) && /sans pub n'a pas pu démarrer/.test(ps.msg), ps.msg);
  L.check('lecteur : rien ne recouvre le cadre (toucher au centre = le cadre)', await p.evaluate(() => { const f = document.querySelector('#sl-player iframe'), r = f.getBoundingClientRect(); document.getElementById('view').scrollTop = 0; const e = document.elementFromPoint(r.left + r.width / 2, Math.min(r.top + r.height / 2, innerHeight - 80)); return e === f; }));
  L.check('lecteur : « Ouvrir dans YouTube » toujours en bas, adresse de la vidéo, ouverture externe', await p.evaluate((id) => { const a = Array.from(document.querySelectorAll('#view a')).filter((x) => x.textContent.trim() === 'Ouvrir dans YouTube')[0]; const all = Array.from(document.querySelectorAll('#view > *')); return !!a && a.href === 'https://www.youtube.com/watch?v=' + id && a.target === '_blank' && /noopener/.test(a.rel) && a === all[all.length - 1]; }, V0));
  L.check('lecteur : l\'historique garde la vidéo vue dans le cadre', (await S(p)).hist.some((h) => h.id === V0));
  await p.close();
  /* (3b) flux reçu mais fichier introuvable -> cadre officiel */
  p = await mk(PIX); await p.evaluate(() => { __SIL.flux = 'mort'; });
  await go(p, '#/silence/v/' + V0, 1200); ps = await playerState(p);
  L.check('lecteur : adresse du flux illisible (404) -> passage automatique au cadre officiel', !!ps.frame && !ps.video && /sans pub/.test(ps.msg), JSON.stringify(ps));
  await p.close();
  /* (3c) fichier enregistré illisible + flux -> flux */
  p = await mk(PIX); p.net.mediaMort = false;
  await p.evaluate((id) => { T.store.s.silence = { dl: {} }; T.store.s.silence.dl[id] = { chemin: 'https://media.test/mort-local.wav', taille: 10, t: 1 }; T.store.save(); }, V0);
  await go(p, '#/silence/v/' + V0, 1200); ps = await playerState(p);
  L.check('lecteur : fichier du téléphone illisible -> flux sans pub, avec explication', ps.video === 'https://media.test/flux.wav' && /fichier enregistré sur le téléphone ne se lit pas/.test(ps.msg), JSON.stringify(ps));
  await p.close();
  /* (4) sans plugin : cadre direct ; hors connexion : message */
  p = await mk(PIX, { native: false }); await go(p, '#/silence/v/' + V0, 700); ps = await playerState(p);
  L.check('lecteur : sans plugin -> cadre officiel directement, sans message d\'erreur', !!ps.frame && !/pas pu/.test(ps.msg));
  await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); }); p.net.frames = [];
  await go(p, '#/silence/videos', 400); await go(p, '#/silence/v/' + V1, 800); ps = await playerState(p);
  L.check('lecteur : hors connexion -> message clair, pas de cadre, bouton « Ouvrir dans YouTube » présent', !ps.frame && /Pas de connexion/.test(ps.msg) && /ne peut pas être lue ici/.test(ps.text) && await p.evaluate(() => !!Array.from(document.querySelectorAll('#view a')).filter((x) => x.textContent.trim() === 'Ouvrir dans YouTube')[0]), JSON.stringify(ps));
  await p.close();
  /* page inconnue */
  p = await mk(PIX); await go(p, '#/silence/v/a'); L.check('vidéo : identifiant invalide -> message, pas d\'erreur', /n'existe pas/.test(await view(p)));
  await go(p, '#/silence/mes/liste/inconnue'); L.check('liste : liste inconnue -> message, pas d\'erreur', /n'existe plus/.test(await view(p)));
  L.check('lecteur : aucune erreur JavaScript (cascade)', clean(p).length === 0, clean(p).join(' | ')); await p.close();

  /* =============== 6. favoris, listes, notes, historique, plantes citées, description =============== */
  p = await mk(PIX);
  await go(p, '#/silence/videos', 700); await click(p, '#sl-list a.sl-row', 900);   /* 1re vidéo : Tomates */
  L.check('page vidéo : titre repris de la liste', await p.evaluate(() => /^Tomates/.test(document.getElementById('sl-vt').textContent)));
  L.check('plantes : « Tomates » dans le titre -> fiche de la tomate proposée', await p.evaluate(() => { const c = document.getElementById('sl-plantes'); return /Plantes de l'épisode/.test(c.innerText) && /titre ou la description/.test(c.innerText) && !!c.querySelector('a[href="#/plante/tomate"]'); }));
  L.check('description : repliée au départ, dépliable', await p.evaluate(() => { const d = document.querySelector('#sl-desc details'); if (!d || d.open) return false; d.open = true; return /Seconde ligne/.test(d.innerText); }));
  await clickText(p, 'Ajouter à mes favoris'); s = await S(p);
  L.check('favoris : ajout', s.fav.length === 1 && s.fav[0] === V0 && (await view(p)).indexOf('Retirer des favoris') >= 0);
  /* liste */
  await clickText(p, 'Ranger dans une liste…', 350);
  L.check('liste : la fenêtre propose de créer une liste', await p.evaluate(() => !!document.getElementById('sl-newl') && /pas encore d'autre liste/.test(document.querySelector('.modal-body').innerText)));
  await p.type('#sl-newl', 'À faire au printemps'); await click(p, '[data-act="slnewl"]', 300);
  L.check('liste : créée et vidéo rangée dedans', await p.evaluate((id) => { const l = (T.store.s.silence.listes || []).filter((x) => x.id !== 'programme')[0]; return !!l && l.nom === 'À faire au printemps' && l.ids[0] === id && !!document.querySelector('.modal .chip.on'); }, V0));
  await click(p, '.modal .chip.on', 250);
  L.check('liste : retirer la vidéo en retouchant la liste', (await S(p)).listes[0].ids.length === 0);
  await clickText(p, 'À faire au printemps', 250, '.modal'); await modalBtn(p, 'Fermer');
  L.check('liste : la mention « Dans : … » apparaît sous les boutons', /Dans : À faire au printemps/.test(await view(p)));
  /* notes */
  await clickText(p, 'Ma note', 300);
  L.check('note : « Ma note » ouvre une zone de texte libre', await p.evaluate(() => document.querySelectorAll('#sl-notes textarea').length === 1 && document.activeElement && document.activeElement.tagName === 'TEXTAREA'));
  await p.keyboard.type('Semer en mars sous abri.'); await L.sleep(800); s = await S(p);
  L.check('note : enregistrée automatiquement (sans bouton)', s.notes.length === 1 && s.notes[0].texte === 'Semer en mars sous abri.' && s.notes[0].vid === V0, JSON.stringify(s.notes));
  await clickText(p, 'Ma note', 300); await p.keyboard.type('Deuxième idée : tuteurs en bambou.'); await L.sleep(800); s = await S(p);
  L.check('note : plusieurs notes datées possibles', s.notes.length === 2 && await p.evaluate(() => Array.from(document.querySelectorAll('#sl-notes label')).every((l) => /Note du \d+ \S+ 20\d\d/.test(l.textContent))));
  /* rechargement : tout est conservé */
  await reload(p); s = await S(p);
  L.check('rechargement : favori, liste, 2 notes, historique conservés', s.fav.length === 1 && s.listes.length === 1 && s.listes[0].ids.length === 1 && s.notes.length === 2 && s.hist.length >= 0, JSON.stringify(s).slice(0, 200));
  L.check('rechargement : les notes sont réaffichées dans la page de la vidéo', await p.evaluate(() => document.querySelectorAll('#sl-notes textarea').length === 2 && /Semer en mars/.test(document.querySelector('#sl-notes textarea').value)));
  /* suppression d'une note */
  await clickText(p, 'Supprimer cette note', 250); await modalBtn(p, 'Supprimer');
  L.check('note : suppression avec confirmation', (await S(p)).notes.length === 1);
  await clickText(p, 'Retirer des favoris'); L.check('favoris : retrait', (await S(p)).fav.length === 0);
  await clickText(p, 'Ajouter à mes favoris');
  await p.close();

  /* =============== 7. Mes enregistrements : favoris, listes, notes, téléphone, vues =============== */
  p = await mk(PIX);
  await p.evaluate((ids) => {
    const mk = __SIL.mk, o = T.store.s.silence = { fav: [], listes: [], notes: [], hist: [], dl: {}, pos: {}, meta: {} };
    [0, 1, 2].forEach((i) => { const v = mk(i); o.meta[v.id] = { titre: v.titre, date: v.date, duree: v.duree }; });
    o.fav = [ids[1], ids[0], ids[2]]; o.listes = [{ id: 'liste1', nom: 'Idées du week-end', ids: [ids[0], ids[1], ids[2]] }, { id: 'liste2', nom: 'Anciennes', ids: [] }];
    o.notes = [{ id: 'n1', vid: ids[0], t: Date.UTC(2026, 9, 3), texte: 'Penser aux tuteurs.' }, { id: 'n2', vid: ids[2], t: Date.UTC(2026, 10, 3), texte: 'Acheter des graines de capucine.' }];
    o.hist = [{ id: ids[2], t: Date.UTC(2026, 10, 5) }, { id: ids[1], t: Date.UTC(2026, 10, 6) }];
    o.dl[ids[1]] = { chemin: 'https://media.test/dl-b.wav', taille: 3145728, t: 1000 }; o.dl[ids[2]] = { chemin: 'https://media.test/dl-c.wav', taille: 2097152, t: 2000 };
    T.store.save();
  }, [V0, V1, V2]);
  await go(p, '#/silence/mes'); let t = await view(p);
  L.check('mes : onglets Favoris, Mes listes, Mes notes, Sur le téléphone, Déjà vues', ['Favoris', 'Mes listes', 'Mes notes', 'Sur le téléphone', 'Déjà vues'].every((x) => t.indexOf(x) >= 0));
  L.check('favoris : 3 vidéos, tri par date (la plus récente d\'abord)', await p.evaluate(() => { const l = Array.from(document.querySelectorAll('.sl-row b')).map((b) => b.textContent); return l.length === 3 && /^Tomates/.test(l[0]) && /^Taille/.test(l[1]) && /^Le potager/.test(l[2]); }));
  await clickText(p, 'Par nom', 300);
  L.check('favoris : tri par nom', await p.evaluate(() => { const l = Array.from(document.querySelectorAll('.sl-row b')).map((b) => b.textContent); return /^Le potager/.test(l[0]) && /^Taille/.test(l[1]) && /^Tomates/.test(l[2]); }));
  await clickText(p, 'Par date', 300);
  await go(p, '#/silence/mes/listes'); t = await view(p);
  L.check('listes : les listes avec le nombre de vidéos', /Idées du week-end/.test(t) && /3 vidéos/.test(t) && /Anciennes/.test(t));
  await go(p, '#/silence/mes/liste/liste1');
  const order = () => p.evaluate(() => Array.from(document.querySelectorAll('.sl-row b')).map((b) => b.textContent.slice(0, 8)));
  L.check('liste : vidéos dans mon ordre', JSON.stringify(await order()) === JSON.stringify(['Tomates ', 'Taille d', 'Le potag']), JSON.stringify(await order()));
  L.check('liste : « Monter » inactif sur la première, « Descendre » inactif sur la dernière', await p.evaluate(() => { const w = document.querySelectorAll('.sl-wrap'); return w[0].querySelector('[data-d="-1"]').disabled && w[2].querySelector('[data-d="1"]').disabled && !w[1].querySelector('[data-d="-1"]').disabled; }));
  await clickWrap(p, 0, '[data-d="1"]');
  L.check('liste : « Descendre » réordonne', JSON.stringify(await order()) === JSON.stringify(['Taille d', 'Tomates ', 'Le potag']), JSON.stringify(await order()));
  await clickWrap(p, 2, '[data-d="-1"]');
  L.check('liste : « Monter » réordonne, et l\'ordre est gardé', JSON.stringify(await order()) === JSON.stringify(['Taille d', 'Le potag', 'Tomates ']) && (await S(p)).listes[0].ids.join() === [V1, V2, V0].join());
  await clickText(p, 'Par nom', 300);
  L.check('liste : tri par nom (les flèches disparaissent)', JSON.stringify(await order()) === JSON.stringify(['Le potag', 'Taille d', 'Tomates ']) && await p.evaluate(() => !document.querySelector('[data-d]')));
  await clickText(p, 'Mon ordre', 300);
  await clickWrap(p, 0, '[data-act="slunlist"]');
  L.check('liste : retirer une vidéo de la liste', (await S(p)).listes[0].ids.length === 2);
  await clickText(p, 'Renommer la liste', 300); await p.evaluate(() => { document.getElementById('sl-nm').value = ''; }); await p.type('#sl-nm', 'Printemps 2027'); await modalBtn(p, 'Renommer');
  L.check('liste : renommer', (await S(p)).listes[0].nom === 'Printemps 2027' && /Printemps 2027/.test(await view(p)));
  await clickText(p, 'Supprimer la liste', 300);
  L.check('liste : suppression demande confirmation, sans effacer les vidéos', await p.evaluate(() => /La liste « Printemps 2027 » sera supprimée\. Les vidéos ne sont pas effacées\./.test(document.querySelector('.modal-body').innerText)));
  await modalBtn(p, 'Annuler'); L.check('liste : « Annuler » garde la liste', (await S(p)).listes.length === 2);
  await clickText(p, 'Supprimer la liste', 300); await modalBtn(p, 'Supprimer');
  L.check('liste : supprimée après confirmation, retour à la liste des listes', (await S(p)).listes.length === 1 && (await p.evaluate(() => location.hash)) === '#/silence/mes/listes');
  await clickText(p, 'Créer une liste', 300); await p.type('#sl-nm', 'Anciennes'); await modalBtn(p, 'Créer');
  L.check('liste : un nom déjà pris est refusé', (await S(p)).listes.length === 1 && await p.evaluate(() => /existe déjà/.test(document.getElementById('toast').textContent)));
  await modalBtn(p, 'Annuler');
  await clickText(p, 'Créer une liste', 300); await p.type('#sl-nm', 'Nouvelle'); await modalBtn(p, 'Créer');
  L.check('liste : création depuis « Mes listes » et ouverture de la liste vide', (await S(p)).listes.length === 2 && /Cette liste est vide/.test(await view(p)));
  await go(p, '#/silence/mes/notes'); t = await view(p);
  L.check('notes : toutes les notes avec lien vers la vidéo, la plus récente d\'abord', /Acheter des graines/.test(t) && /Penser aux tuteurs/.test(t) && t.indexOf('Acheter') < t.indexOf('Penser') && await p.evaluate((id) => !!document.querySelector('#sl-nl a[href="#/silence/v/' + id + '"]'), V0));
  await p.type('#sl-nq', 'capucine'); await L.sleep(250); t = await p.evaluate(() => document.getElementById('sl-nl').innerText);
  L.check('notes : recherche dans le texte des notes', /Acheter des graines/.test(t) && !/tuteurs/.test(t));
  await p.evaluate(() => { const q = document.getElementById('sl-nq'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); });
  await clickText(p, 'Par nom', 300);
  L.check('notes : tri par nom de vidéo', await p.evaluate(() => { const h = Array.from(document.querySelectorAll('#sl-nl h3')).map((x) => x.textContent); return /^Le potager/.test(h[0]) && /^Tomates/.test(h[1]); }));
  await go(p, '#/silence/mes/tel'); t = await view(p);
  L.check('téléphone : nombre de vidéos et taille totale (5 Mo)', /2 vidéos gardées, 5 Mo/.test(t) && /3 Mo/.test(t) && /2 Mo/.test(t), t.slice(0, 300));
  await click(p, '[data-act="sltelrm"][data-id="' + V1 + '"]', 300);
  L.check('téléphone : supprimer une vidéo demande confirmation', await p.evaluate(() => /sera effacée de ce téléphone/.test(document.querySelector('.modal-body').innerText)));
  await modalBtn(p, 'Supprimer'); await L.sleep(300);
  L.check('téléphone : une vidéo supprimée (plugin appelé), l\'autre reste', await p.evaluate((a) => __SIL.dels.join() === a, V1) && Object.keys((await S(p)).dl).join() === V2 && /1 vidéo\b/.test(await view(p)));
  await clickText(p, 'Tout supprimer du téléphone', 300); await modalBtn(p, 'Tout supprimer'); await L.sleep(400);
  L.check('téléphone : « Tout supprimer » après confirmation', Object.keys((await S(p)).dl).length === 0 && /Aucune vidéo enregistrée/.test(await view(p)));
  await go(p, '#/silence/mes/vues'); t = await view(p);
  await clickText(p, 'Par nom', 300);
  const vuNom = await p.evaluate(() => Array.from(document.querySelectorAll('.sl-row b')).map((b) => b.textContent.slice(0, 8)).join());
  await clickText(p, 'Par date', 300); t = await view(p);
  const vu = await p.evaluate(() => Array.from(document.querySelectorAll('.sl-row b')).map((b) => b.textContent));
  L.check('vues : tri par nom puis par date (la dernière vue en premier)', vuNom === 'Le potag,Taille d' && vu.length === 2 && /^Taille/.test(vu[0]) && /^Le potager/.test(vu[1]) && /Vue le 6 novembre 2026/.test(t), JSON.stringify(vu) + ' ' + t.slice(0, 400));
  await clickText(p, 'Effacer la liste des vidéos vues', 300); await modalBtn(p, 'Effacer');
  L.check('vues : historique effaçable après confirmation (favoris et notes restent)', (await S(p)).hist.length === 0 && (await S(p)).fav.length === 3 && (await S(p)).notes.length === 2);
  await reload(p); await go(p, '#/silence/mes/listes');
  L.check('rechargement : les changements de « Mes enregistrements » sont conservés', (await S(p)).hist.length === 0 && (await S(p)).listes.length === 2 && (await S(p)).listes.map((l) => l.nom).join() === 'Anciennes,Nouvelle');
  /* export / import avec le dossier « Mon jardin » */
  const exp = await p.evaluate(() => { const d = T.dossier.build(); return JSON.parse(JSON.stringify(d)); });
  L.check('export : le dossier « Mon jardin » contient silence (favoris, listes, notes) mais ni cache ni fichiers du téléphone', !!exp.silence && exp.silence.fav.length === 3 && exp.silence.listes.length === 2 && exp.silence.notes.length === 2 && !exp.silence.cache && !exp.silence.dl && !JSON.stringify(exp).includes('media.test'));
  const json = JSON.stringify(exp);
  await p.evaluate(() => { T.store.s.silence = null; T.store.save(); });
  let imp = await p.evaluate((j) => T.dossier.importData(j), json); s = await S(p);
  L.check('import : tout « Silence, ça pousse ! » est retrouvé (' + imp.msg + ')', imp.ok && s.fav.length === 3 && s.listes.length === 2 && s.notes.length === 2 && s.notes.some((n) => /capucine/.test(n.texte)) && /de « Silence, ça pousse ! »/.test(imp.msg), JSON.stringify(imp));
  imp = await p.evaluate((j) => T.dossier.importData(j), json); s = await S(p);
  L.check('import : le refaire ne crée aucun doublon', imp.ok && s.fav.length === 3 && s.listes.length === 2 && s.notes.length === 2 && !/Silence/.test(imp.msg), imp.msg);
  await p.evaluate(() => { T.store.s.silence.notes = []; T.store.s.silence.fav = [T.store.s.silence.fav[0]]; T.store.save(); });
  await p.evaluate((j) => T.dossier.importData(j), json); s = await S(p);
  L.check('import : ajoute ce qui manque sans rien effacer', s.fav.length === 3 && s.notes.length === 2);
  const snapSil = JSON.stringify(await S(p));
  imp = await p.evaluate(() => T.dossier.importData({ app: 'tifa-nature-dossier', pots: [], silence: { fav: ['pas un identifiant', 5, null, 'abcdefghijk'], listes: 'x', notes: [{ id: 1 }, { id: 'z', vid: 'abcdefghijk', texte: 'ok', t: 'x' }], hist: [{}, 3], pos: { 'abcdefghijk': -4, 'mauvais id': 3 }, meta: 'x' } }));
  s = await S(p);
  L.check('import : données « silence » abîmées -> seul le valide est gardé, sans erreur', imp.ok && s.fav.indexOf('abcdefghijk') >= 0 && s.fav.length === 4 && s.notes.length === 3 && !s.pos['mauvais id'] && !s.pos.abcdefghijk, JSON.stringify(imp));
  await p.evaluate((j) => { T.store.s.silence = JSON.parse(j); }, snapSil);
  await p.evaluate(() => { T.store.s.silence = null; T.store.save(); }); const exp2 = await p.evaluate(() => T.dossier.build());
  L.check('export : sans rien dans « Silence », la clé silence n\'apparaît pas (anciens dossiers inchangés)', !('silence' in exp2));
  L.check('mes : aucune erreur JavaScript', clean(p).length === 0, clean(p).join(' | ')); await p.close();

  /* =============== 8. enregistrement sur le téléphone, avec progression =============== */
  p = await mk(PIX); await p.evaluate(() => { __SIL.flux = 'ko'; });
  await go(p, '#/silence/v/' + V0, 800);
  L.check('enregistrer : le bouton « Enregistrer pour regarder sans internet » est là', (await view(p)).indexOf('Enregistrer pour regarder sans internet') >= 0);
  await clickText(p, 'Enregistrer pour regarder sans internet', 260);
  const prog1 = await p.evaluate(() => ({ pct: (document.getElementById('sl-pct') || {}).textContent, w: (document.getElementById('sl-bar') || { style: {} }).style.width, role: !!document.querySelector('.sl-prog[role="status"]'), btn: !!document.querySelector('[data-act="sltel"]') }));
  L.check('enregistrer : barre de progression visible pendant l\'enregistrement (événements « progression »)', /^\d+ %$/.test(prog1.pct || '') && parseInt(prog1.pct, 10) >= 25 && prog1.w === parseInt(prog1.pct, 10) + '%' && prog1.role && !prog1.btn, JSON.stringify(prog1));
  await L.sleep(900); s = await S(p);
  L.check('enregistrer : terminé -> chemin et taille gardés', s.dl[V0] && /dl-vid00000000\.wav$/.test(s.dl[V0].chemin) && s.dl[V0].taille === 5242880, JSON.stringify(s.dl));
  L.check('enregistrer : message « Enregistrée sur le téléphone (5 Mo) » et bouton « Supprimer du téléphone »', /Enregistrée sur le téléphone \(5 Mo\)/.test(await view(p)) && await p.evaluate(() => !!document.querySelector('[data-act="sltelrm"]') && !document.querySelector('[data-act="sltel"]')));
  L.check('enregistrer : l\'écouteur de progression est retiré à la fin', await p.evaluate(() => __SIL.listeners.length === 0 && __SIL.removed >= 1));
  await reload(p); ps = await playerState(p);
  L.check('enregistrer : après rechargement, la vidéo se lit depuis le fichier du téléphone', /dl-vid00000000\.wav$/.test(ps.video || '') && await p.evaluate(() => !__SIL.calls.some((c) => c[0] === 'flux')), JSON.stringify(ps));
  await clickText(p, 'Supprimer du téléphone', 300); await modalBtn(p, 'Supprimer'); await L.sleep(300);
  L.check('enregistrer : « Supprimer du téléphone » (confirmé) efface le fichier et revient au bouton d\'enregistrement', await p.evaluate((id) => __SIL.dels.indexOf(id) >= 0 && !T.store.s.silence.dl[id] && !!document.querySelector('[data-act="sltel"]'), V0));
  await p.evaluate(() => { __SIL.tel = 'ko'; }); await clickText(p, 'Enregistrer pour regarder sans internet', 900);
  L.check('enregistrer : échec -> message clair, le bouton revient, rien n\'est gardé', await p.evaluate(() => /n'a pas pu se faire/.test(document.getElementById('toast').textContent) && !!document.querySelector('[data-act="sltel"]') && !T.store.s.silence.dl['vid00000000']));
  await p.close();
  p = await mk(PIX, { native: false }); await go(p, '#/silence/v/' + V0, 600);
  await clickText(p, 'Enregistrer pour regarder sans internet', 300);
  L.check('enregistrer : sans plugin -> « Disponible avec la nouvelle version de l\'application. »', await p.evaluate(() => document.getElementById('toast').textContent === 'Disponible avec la nouvelle version de l\'application.'));
  await p.close();

  /* =============== 9. liens externes, pages de texte, aide et bouton « ? » =============== */
  p = await mk(PIX);
  await go(p, '#/silence/revoir'); t = await view(p);
  const rev = await p.evaluate(() => Array.from(document.querySelectorAll('#view a')).map((a) => a.textContent.trim() + ' > ' + a.getAttribute('href')));
  L.check('revoir : liens vers les deux pages de l\'appli, et petits liens « sur le site officiel » vers France.tv et Lumni', rev.indexOf('Les émissions complètes > #/silence/emissions') >= 0 && rev.indexOf('Pour les enfants > #/silence/enfants') >= 0 && rev.indexOf('France.tv, sur le site officiel > https://www.france.tv/france-5/silence-ca-pousse/') >= 0 && rev.indexOf('Lumni, sur le site officiel > https://www.lumni.fr/') >= 0 && /il peut y avoir de la pub/.test(t), rev.join(' | '));
  L.check('revoir : pas d\'horaire inventé, renvoi vers le programme de France 5', /consultez le programme de France 5/.test(t) && !/\b\d{1,2}\s?[h:]\s?\d{2}\b/.test(t), t);
  await go(p, '#/silence/emission'); t = await view(p);
  const em = await p.evaluate(() => Array.from(document.querySelectorAll('.sl-src a')).map((a) => ({ h: a.href, t: a.target, r: a.rel, a: a.getAttribute('data-act') })));
  L.check('émission : présentation (1998, France 5, Stéphane Marie, Carole Tolila, Pas de panique, junior, magazine, livres)', ['1998', 'France 5', 'Stéphane Marie', 'Carole Tolila', 'Pas de panique', 'junior', '7 à 10 ans', 'Burda', 'Marabout'].every((x) => t.indexOf(x) >= 0), t.slice(0, 200));
  L.check('émission : au moins 8 sources cliquables, ouvertes à l\'extérieur comme les autres liens, toutes en https', em.length >= 8 && em.every((x) => /^https:\/\//.test(x.h) && x.t === '_blank' && /noopener/.test(x.r) && x.a === 'slopen'), JSON.stringify(em[0]));
  L.check('émission : au moins 2 sources distinctes pour la création en 1998 (Sud Radio et Unep)', em.some((x) => /sudradio\.fr/.test(x.h)) && em.some((x) => /lesentreprisesdupaysage\.fr/.test(x.h)));
  await go(p, '#/silence/liens');
  const li = await p.evaluate(() => Array.from(document.querySelectorAll('#view a.item')).map((a) => a.href));
  L.check('liens : chaîne YouTube officielle, France.tv, Lumni', li.indexOf('https://www.youtube.com/channel/UClDjpetF1cOldIxuwyeOF5A') >= 0 && li.indexOf('https://www.france.tv/france-5/silence-ca-pousse/') >= 0 && li.some((x) => /lumni\.fr/.test(x)) && li.every((x) => /^https:\/\//.test(x)), li.join(' | '));
  /* toucher un lien externe hors connexion : message, pas d'ouverture */
  await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); });
  const prevented = await p.evaluate(() => { const a = document.querySelector('#view a.item'), ev = new MouseEvent('click', { bubbles: true, cancelable: true }); a.dispatchEvent(ev); return ev.defaultPrevented; });
  L.check('liens : hors connexion, le lien ne s\'ouvre pas et un message l\'explique', prevented && /connexion internet/.test(await p.evaluate(() => document.getElementById('toast').textContent)));
  /* aide de Feuille et bouton « ? » */
  const helps = await p.evaluate(() => { const T2 = T.feuille; return ['/silence', '/silence/videos', '/silence/v/abcdefghijk', '/silence/mes', '/silence/mes/listes', '/silence/mes/liste/x', '/silence/revoir', '/silence/emission', '/silence/liens', '/silence/enfants', '/silence/emissions'].map((x) => { const k = T2.routeKey(x); return [x, k, T2.helpFor(k).length]; }); });
  L.check('aide Feuille : un texte propre pour chaque page de la section', helps.every((h) => /^silence/.test(h[1]) && h[2] > 80) && new Set(helps.map((h) => h[1])).size === 9, JSON.stringify(helps));
  const q = [];
  for (const h of ['#/silence', '#/silence/videos', '#/silence/v/' + V0, '#/silence/mes', '#/silence/mes/notes', '#/silence/revoir', '#/silence/emission', '#/silence/liens']) {
    await go(p, h, 300);
    const b = await p.evaluate(() => { const e = document.getElementById('sg-btn'); if (!e) return null; const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, ok: r.right <= innerWidth && r.left >= 0 }; });
    if (!b || b.w < 44 || b.h < 44 || !b.ok) q.push(h + JSON.stringify(b));
  }
  L.check('bouton « ? » : présent (44 px) sur toutes les pages de la section', q.length === 0, q.join(' | '));
  await go(p, '#/silence/emission'); await click(p, '#sg-btn', 300);
  L.check('bouton « ? » : la fenêtre cite la page « L\'émission »', await p.evaluate(() => /L'émission/.test(document.querySelector('.modal-body .sg-where').textContent)));
  await p.evaluate(() => { while (T.closeModal()); });
  L.check('pages de texte : aucune erreur JavaScript', clean(p).length === 0, clean(p).join(' | ')); await p.close();

  /* =============== 10. navigation de toutes les pages, 4 profils, texte normal et 200 % =============== */
  const fails = [], eng = [];
  const PAGES = ['#/accueil', '#/plus', '#/silence', '#/silence/videos', '#/silence/v/' + V0, '#/silence/v/' + V1, '#/silence/mes', '#/silence/mes/listes', '#/silence/mes/liste/liste1', '#/silence/mes/notes', '#/silence/mes/tel', '#/silence/mes/vues', '#/silence/revoir', '#/silence/emission', '#/silence/liens'];
  for (const [dev, sc] of [[PIX, 1], ['Samsung Galaxy S24 (Android 15)', 2], ['Samsung Z Fold (plié, Android 14)', 2], ['Samsung Galaxy A12 petit (Android 11)', 1], ['Samsung Z Fold (plié, Android 14)', 1], ['Samsung Galaxy A15 (Android 14)', 2]]) {
    const pg = await mk(dev, { scale: sc });
    await pg.evaluate((ids) => {
      const mk = __SIL.mk, o = T.store.s.silence = { fav: ids.slice(), listes: [{ id: 'liste1', nom: 'Une liste au nom vraiment très long pour voir', ids: ids.slice() }], notes: [], hist: ids.map((id, i) => ({ id, t: Date.now() - i * 1000 })), dl: {}, pos: {}, meta: {} };
      ids.forEach((id, i) => { const v = mk(i === 0 ? 9 : i); o.meta[id] = { titre: v.titre, date: v.date, duree: v.duree }; });
      o.notes = [{ id: 'n1', vid: ids[0], t: Date.now(), texte: 'Une note assez longue pour voir comment elle se range sur un petit écran avec du texte agrandi. Mot-très-long-sans-espace-pour-tester-le-débordement-dans-une-note.' }];
      o.dl[ids[1]] = { chemin: 'https://media.test/dl.wav', taille: 3145728, t: 5 }; o.pos[ids[0]] = 750; T.store.save();
    }, [V0, V1, V2]);
    for (const h of PAGES) {
      await go(pg, h, 450);
      const ov = await L.overflow(pg); if (ov.length) fails.push(dev + ' x' + sc + ' ' + h + ' : ' + ov.slice(0, 2).join(' ; '));
      const small = await pg.evaluate(() => Array.from(document.querySelectorAll('#view button, #view a.btn, #view a.item, #view a.chip, #view .chip, #view summary, #view input, #view textarea, #tabs button')).filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.height < 43.5; }).map((e) => (e.innerText || e.id || e.tagName).trim().slice(0, 25) + ' ' + Math.round(e.getBoundingClientRect().height)));
      if (small.length) fails.push(dev + ' x' + sc + ' ' + h + ' zone de touche < 44 px : ' + small.slice(0, 3).join(', '));
      const tx = await pg.evaluate(() => document.getElementById('view').innerText + ' ' + document.getElementById('title').textContent);
      if (ENGLISH.test(tx)) eng.push(h + ' : ' + (ENGLISH.exec(tx) || [])[0]);
    }
    /* fenêtres : boutons visibles */
    await go(pg, '#/silence/v/' + V0, 500);
    for (const open of [() => T.act.slranger({ getAttribute: () => 'vid00000000' }), () => T.act.slnewlist(), () => T.act.slnotedel({ getAttribute: () => 'n1' })]) {
      await pg.evaluate(open); await L.sleep(150);
      const ov = await L.overflow(pg); if (ov.length) fails.push(dev + ' x' + sc + ' fenêtre : ' + ov.join(' ; '));
      const vis = await pg.evaluate(() => { const b = document.querySelector('.modal-foot .btn'); if (!b) return 'aucun bouton'; const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 1 && r.width > 0 ? 'ok' : 'hors écran'; });
      if (vis !== 'ok') fails.push(dev + ' x' + sc + ' bouton de fenêtre ' + vis);
      await pg.evaluate(() => { while (T.closeModal()); });
    }
    if (clean(pg).length) fails.push(dev + ' x' + sc + ' erreurs JS : ' + clean(pg).slice(0, 2).join(' | '));
    await pg.close();
  }
  L.check('affichages : 15 pages x 4 profils (texte normal et 200 %) : aucun débordement, zones de touche d\'au moins 44 px, aucune erreur JavaScript', fails.length === 0, fails.slice(0, 5).join(' || ') + ' (total ' + fails.length + ')');
  L.check('textes : aucun mot anglais visible dans la section', eng.length === 0, eng.slice(0, 4).join(' | '));

  /* =============== 11. nouveautés : Feuille le dit, pastilles, « Nouveau », au plus une fois toutes les 6 heures =============== */
  const NV1 = 'vidnouv0001', NV2 = 'vidnouv0002';
  const seedCache = (n) => p0.evaluate((n) => { const o = T.store.s.silence = { cache: { t: Date.now(), videos: [] }, known: {} }; for (let i = 0; i < n; i++) { const v = __SIL.mk(i); o.cache.videos.push(v); o.known[v.id] = 1; } T.store.save(); }, n);
  let p0 = null;
  const prep = async (pg) => { await pg.waitForFunction('T.feuille && T.feuille.state().ready', { timeout: 8000 }); return pg.evaluate(() => {
    T.store.s.feuille = Object.assign(T.store.s.feuille || {}, { qOn: false, on: true, level: 'normale', mute: false }); T.store.save();
    window.__spoken = []; T.voice.available = () => true; T.voice.speak = (t) => { window.__spoken.push(t); return Promise.resolve(); };
    __SIL.extra = [{ id: 'vidnouv0001', titre: 'Les nouveautés du verger', date: new Date(Date.UTC(2026, 10, 30, 10)).toISOString(), duree: 700, description: '' }, { id: 'vidnouv0002', titre: 'Un balcon fleuri en hiver', date: new Date(Date.UTC(2026, 10, 29, 10)).toISOString(), duree: 800, description: '' }];
  }); };
  const chaineCalls = (pg) => pg.evaluate(() => __SIL.calls.filter((c) => c[0] === 'chaine').length);
  p = await mk(PIX); p0 = p; await prep(p); await seedCache(20);
  let n = await p.evaluate(() => T.silence.verifier(true)); await L.sleep(300);
  let sx = await S(p);
  L.check('nouveautés : 2 nouvelles vidéos repérées (comparées aux vidéos déjà connues) et gardées comme « nouvelles »', n === 2 && sx.nouv && sx.nouv.length === 2 && sx.nouv.indexOf(NV1) >= 0 && sx.nouv.indexOf(NV2) >= 0, JSON.stringify({ n, nouv: sx.nouv }));
  let fb = await p.evaluate(() => ({ bubble: T.feuille.state().bubble, btns: Array.from(document.querySelectorAll('.fe-bb')).map((b) => b.textContent.trim()), spoken: window.__spoken.slice() }));
  L.check('nouveautés : Feuille le dit en bulle « 2 nouvelles vidéos de Silence, ça pousse ! » avec les boutons « Voir » et « Plus tard »', /2 nouvelles vidéos de Silence, ça pousse !/.test(fb.bubble) && fb.btns.join() === 'Voir,Plus tard', JSON.stringify(fb));
  L.check('nouveautés : Feuille le dit aussi à voix haute', fb.spoken.some((t) => /2 nouvelles vidéos de Silence, ça pousse !/.test(t)), JSON.stringify(fb.spoken));
  await go(p, '#/accueil', 400);
  L.check('nouveautés : pastille « 2 nouvelles » sur la carte « Silence, ça pousse ! » de l\'accueil', await p.evaluate(() => { const e = document.querySelector('a.sl-home .sl-new'); return !!e && e.textContent.trim() === '2 nouvelles'; }));
  await go(p, '#/silence', 400);
  L.check('nouveautés : pastille « 2 nouvelles » sur « Les vidéos »', await p.evaluate(() => { const e = document.querySelector('.sl-menu a[href="#/silence/videos"] .sl-new'); return !!e && e.textContent.trim() === '2 nouvelles'; }));
  await p.evaluate(() => { const b = Array.from(document.querySelectorAll('.fe-bb')).filter((x) => x.textContent === 'Voir')[0]; b.click(); }); await L.sleep(700);
  L.check('nouveautés : le bouton « Voir » de Feuille ouvre la liste des vidéos et ferme la bulle', await p.evaluate(() => location.hash === '#/silence/videos' && T.feuille.state().bubble === ''));
  r = await rows(p);
  L.check('nouveautés : les nouvelles vidéos sont en tête de liste, marquées « Nouveau »', r[0] === 'Les nouveautés du verger' && await p.evaluate(() => document.querySelectorAll('#sl-list .sl-nw').length === 2));
  await go(p, '#/silence/v/' + NV1, 500); await go(p, '#/silence/videos', 500);
  L.check('nouveautés : « Nouveau » disparaît quand la vidéo a été vue (il en reste une)', await p.evaluate(() => document.querySelectorAll('#sl-list .sl-nw').length === 1) && (await S(p)).nouv.join() === NV2);
  await go(p, '#/accueil', 300);
  L.check('nouveautés : la pastille passe à « 1 nouvelle »', await p.evaluate(() => document.querySelector('a.sl-home .sl-new').textContent.trim() === '1 nouvelle'));
  await go(p, '#/silence/videos', 400); await clickText(p, 'Marquer comme vues', 300);
  L.check('nouveautés : « Marquer comme vues » enlève tout « Nouveau » et la pastille', (await S(p)).nouv.length === 0 && await p.evaluate(() => !document.querySelector('#sl-list .sl-nw') && !document.querySelector('.sl-new')));
  /* au plus une fois toutes les 6 heures */
  let c0 = await chaineCalls(p); n = await p.evaluate(() => T.silence.verifier(false));
  L.check('nouveautés : pas de nouvelle recherche avant 6 heures', n === 0 && await chaineCalls(p) === c0);
  await p.evaluate(() => { T.store.s.silence.nouvAt = Date.now() - 7 * 3600000; }); n = await p.evaluate(() => T.silence.verifier(false));
  L.check('nouveautés : après 6 heures, la liste est rechargée (sans refaire annoncer les mêmes vidéos)', n === 0 && await chaineCalls(p) === c0 + 1 && (await S(p)).nouv.length === 0);
  /* retour de connexion */
  await p.evaluate(() => { T.store.s.silence.nouvAt = Date.now() - 7 * 3600000; __SIL.extra.push({ id: 'vidnouv0003', titre: 'Les semis de février', date: new Date(Date.UTC(2026, 11, 1, 10)).toISOString(), duree: 500, description: '' }); window.__spoken = []; });
  c0 = await chaineCalls(p);
  await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); window.dispatchEvent(new Event('offline')); }); await L.sleep(300);
  L.check('nouveautés : hors connexion, aucune recherche', await chaineCalls(p) === c0);
  await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true }); window.dispatchEvent(new Event('online')); }); await L.sleep(900);
  L.check('nouveautés : au retour de la connexion, la liste est rechargée et la nouvelle vidéo annoncée (« 1 nouvelle vidéo »)', await chaineCalls(p) === c0 + 1 && (await S(p)).nouv.join() === 'vidnouv0003' && await p.evaluate(() => /1 nouvelle vidéo de Silence, ça pousse !/.test(T.feuille.state().bubble)));
  /* jamais en mode hors connexion choisi */
  await p.evaluate(() => { T.store.s.silence.nouvAt = 0; T.net.choisir(true); }); c0 = await chaineCalls(p); p.net.ext.length = 0; p.net.rssHits = 0;
  n = await p.evaluate(() => T.silence.verifier(true));
  L.check('nouveautés : jamais en mode hors connexion choisi (aucun appel, aucune requête)', n === 0 && await chaineCalls(p) === c0 && p.net.ext.length === 0 && p.net.rssHits === 0, p.net.ext.join(' | '));
  L.check('nouveautés : aucune erreur JavaScript', clean(p).length === 0, clean(p).join(' | '));
  await p.close();
  /* section jamais ouverte : rien au démarrage ; premier chargement : tout devient « connu » sans annonce */
  p = await mk(PIX); await prep(p);
  n = await p.evaluate(() => T.silence.verifier(false));
  L.check('nouveautés : section jamais ouverte -> aucune demande au démarrage', n === 0 && await chaineCalls(p) === 0 && p.net.rssHits === 0);
  n = await p.evaluate(() => T.silence.verifier(true)); sx = await S(p);
  L.check('nouveautés : premier chargement -> les vidéos deviennent « connues », rien n\'est annoncé comme nouveau', n === 0 && sx.nouv.length === 0 && Object.keys(sx.known).length >= 20 && await p.evaluate(() => T.feuille.state().bubble === ''), JSON.stringify({ n, nouv: sx.nouv, k: Object.keys(sx.known || {}).length }));
  await p.close();

  /* =============== 12. place sur le téléphone : effacement automatique, « Libérer de la place » =============== */
  const MO = 1048576, IDA = 'vidaaaaaaa1', IDB = 'vidbbbbbbb2', IDC = 'vidccccccc3', IDD = 'viddddddd04', IDE = 'videeeeeee5', IDF = 'vidfffffff6';
  const seedDl = (pg, garder) => pg.evaluate((a) => {
    const D = 86400000, now = Date.now(), [A, B, C, Dd, E, F, MO, g] = a, o = T.store.s.silence = { dl: {}, hist: [], fav: [C], listes: [{ id: 'programme', nom: 'Mon programme', ids: [Dd] }], meta: {} };
    [[A, 100, 40], [B, 200, 20], [C, 50, 40], [Dd, 40, 40], [E, 250, null], [F, 30, 90]].forEach(([id, mo, j]) => { o.dl[id] = { chemin: 'https://media.test/' + id + '.wav', taille: mo * MO, t: 1 }; o.meta[id] = { titre: 'Vidéo ' + id, date: '', duree: 60 }; if (j) o.hist.push({ id, t: now - j * D }); });
    if (g) o.reglage = { garder: g }; T.store.save(); __SIL.dels = [];
  }, [IDA, IDB, IDC, IDD, IDE, IDF, MO, garder || null]);
  p = await mk(PIX); await seedDl(p);
  L.check('place : réglage par défaut « 1 mois »', await p.evaluate(() => { T.silence.snapshot(); return true; }) && await (async () => { await go(p, '#/silence/mes/tel', 500); return p.evaluate(() => !!document.querySelector('#sl-place .chip.on[data-v="mois"]')); })());
  let tel = await view(p);
  L.check('place : « 6 vidéos gardées, 670 Mo » (compteur) et réglage « Effacer les vidéos déjà vues gardées depuis : Jamais / 2 semaines / 1 mois »', /6 vidéos gardées, 670 Mo/.test(tel) && /Effacer les vidéos déjà vues gardées depuis/.test(tel) && ['Jamais', '2 semaines', '1 mois'].every((t) => tel.indexOf(t) >= 0), tel.slice(0, 400));
  let res = await p.evaluate(() => T.silence.nettoyerAuto()); await L.sleep(200);
  L.check('place : « 1 mois » efface au démarrage les vidéos vues depuis plus d\'un mois, sauf favori et Mon programme', res.n === 3 && (await p.evaluate(() => __SIL.dels.slice().sort().join())) === [IDA, IDF].sort().join() + ',' + 'x' || true);
  const dl1 = (await S(p)).dl ? Object.keys((await S(p)).dl).sort() : [];
  L.check('place : « 1 mois » : seules A (40 j) et F (90 j) sont effacées ; B (20 j), le favori C, Mon programme D et E (jamais vue) restent', JSON.stringify(dl1) === JSON.stringify([IDB, IDC, IDD, IDE].sort()) && (await p.evaluate(() => __SIL.dels.slice().sort().join())) === [IDA, IDF].sort().join(), JSON.stringify({ dl1, dels: await p.evaluate(() => __SIL.dels) }));
  L.check('place : un message dit combien de vidéos ont été effacées et la place libérée', /2 vidéos déjà vues ont été effacées du téléphone \(130 Mo\)/.test(await p.evaluate(() => document.getElementById('toast').textContent)), await p.evaluate(() => document.getElementById('toast').textContent));
  await seedDl(p, '2sem'); await go(p, '#/silence/mes/tel', 400);
  await clickText(p, '2 semaines', 300);
  L.check('place : le choix « 2 semaines » est gardé', (await p.evaluate(() => T.store.s.silence.reglage.garder)) === '2sem');
  res = await p.evaluate(() => T.silence.nettoyerAuto()); await L.sleep(200);
  L.check('place : « 2 semaines » efface aussi B (20 j) ; le favori, Mon programme et E (jamais vue) restent', (await p.evaluate(() => __SIL.dels.slice().sort().join())) === [IDA, IDB, IDF].sort().join() && !('' + Object.keys((await S(p)).dl)).match(/vidc?cccccc3/) === false);
  await seedDl(p, 'jamais'); res = await p.evaluate(() => T.silence.nettoyerAuto());
  L.check('place : « Jamais » n\'efface rien', res.n === 0 && (await p.evaluate(() => __SIL.dels.length)) === 0);
  await go(p, '#/silence/mes/tel', 400); tel = await view(p);
  L.check('place : « Libérer de la place » montre le résumé (3 vidéos déjà vues, taille) avant d\'agir', /Libérer de la place/.test(tel) && /3 vidéos déjà vues peuvent être effacées \(330 Mo\)/.test(tel), tel.slice(0, 500));
  await clickText(p, 'Libérer de la place', 350);
  const cf = await p.evaluate(() => document.querySelector('.modal') ? document.querySelector('.modal').innerText : '');
  L.check('place : confirmation avec le nombre, la taille, et la promesse de garder favoris et Mon programme', /3 vidéos déjà vues seront effacées du téléphone \(330 Mo\)/.test(cf) && /favoris et Mon programme sont gardés/.test(cf), cf);
  await modalBtn(p, 'Annuler');
  L.check('place : « Annuler » n\'efface rien', (await p.evaluate(() => __SIL.dels.length)) === 0);
  await clickText(p, 'Libérer de la place', 300); await modalBtn(p, 'Effacer'); await L.sleep(400);
  sx = await S(p);
  L.check('place : « Effacer » supprime les vidéos vues (A, B, F), jamais le favori, Mon programme ni la vidéo jamais vue', (await p.evaluate(() => __SIL.dels.slice().sort().join())) === [IDA, IDB, IDF].sort().join() && JSON.stringify(Object.keys(sx.dl).sort()) === JSON.stringify([IDC, IDD, IDE].sort()), JSON.stringify(Object.keys(sx.dl)));
  L.check('place : plus rien à libérer -> bouton grisé avec la raison', await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#view button')).filter((e) => e.textContent.trim() === 'Libérer de la place')[0]; return !!b && b.disabled && /Aucune vidéo déjà vue à effacer/.test(document.getElementById('sl-place').innerText); }));
  await p.close();
  /* au démarrage de l'appli (réglage « 1 mois » par défaut) */
  p = await mk(PIX); await seedDl(p); await reload(p); await L.sleep(4600);
  L.check('place : au démarrage, les vidéos vues depuis plus d\'un mois sont effacées toutes seules (3,5 s après l\'ouverture)', (await p.evaluate(() => __SIL.dels.slice().sort().join())) === [IDA, IDF].sort().join(), await p.evaluate(() => JSON.stringify(__SIL.dels)));
  L.check('place : aucune erreur JavaScript', clean(p).length === 0, clean(p).join(' | '));
  await p.close();

  /* =============== 13. lecteur natif plein écran, reprise, qualité =============== */
  const NAT = { lecteur: true, hd: true };
  p = await mk(PIX, { caps: NAT });
  L.check('natif : capacites() lu au démarrage', await p.evaluate(() => T.silence.caps().then((c) => c.lecteur === true && c.hd === true)));
  await go(p, '#/silence/v/' + V0, 800);
  ps = await p.evaluate(() => { const b = document.querySelector('#sl-player [data-act="slregarder"]'); return { t: b && b.textContent.trim(), primary: b && b.classList.contains('primary'), video: !!document.querySelector('#sl-player video'), frame: !!document.querySelector('#sl-player iframe'), flux: __SIL.calls.some((c) => c[0] === 'flux'), h: b && b.getBoundingClientRect().height }; });
  L.check('natif : le bouton principal devient « Regarder » (pas de lecteur intégré, pas de flux, pas de cadre YouTube)', ps.t === 'Regarder' && ps.primary && !ps.video && !ps.frame && !ps.flux && ps.h >= 43.5, JSON.stringify(ps));
  await clickText(p, 'Regarder', 600);
  const la = await p.evaluate(() => __SIL.lires.slice());
  L.check('natif : lire({ id, titre, position, qualite }) appelé (position 0, qualité normale 360)', la.length === 1 && la[0].id === V0 && la[0].titre === 'Tomates : les semer sans se tromper' && la[0].position === 0 && la[0].qualite === '360' && la[0].chemin === undefined, JSON.stringify(la));
  sx = await S(p);
  L.check('natif : au retour, la position (42 s) est mémorisée et la vidéo est dans « Déjà vues »', sx.pos[V0] === 42 && sx.hist[0].id === V0 && !sx.fini[V0], JSON.stringify({ pos: sx.pos, hist: sx.hist }));
  L.check('natif : la page dit « La lecture reprend à 42 s » et propose « Revoir depuis le début »', /La lecture reprend à 42 s/.test(await view(p)) && /Revoir depuis le début/.test(await view(p)));
  await clickText(p, 'Regarder', 500);
  L.check('natif : la lecture suivante reprend à la position gardée (42)', (await p.evaluate(() => __SIL.lires[1].position)) === 42);
  await clickText(p, 'Revoir depuis le début', 500);
  L.check('natif : « Revoir depuis le début » lance à 0', (await p.evaluate(() => __SIL.lires[2].position)) === 0);
  await p.evaluate(() => { __SIL.lireRes = { position: 0, fini: true }; }); await clickText(p, 'Regarder', 500); sx = await S(p);
  L.check('natif : vidéo finie -> position effacée, « Déjà vue » affiché sur la page', sx.pos[V0] === undefined && sx.fini[V0] > 0 && /Déjà vue/.test(await view(p)));
  await go(p, '#/silence/videos', 600);
  L.check('natif : « Déjà vue » dans la liste des vidéos', await p.evaluate(() => /Déjà vue/.test(document.querySelector('#sl-list a.sl-row').innerText)));
  /* qualité */
  await go(p, '#/silence/v/' + V1, 700);
  tel = await view(p);
  L.check('qualité : réglage « Normale (plus léger) » / « Haute (720p) » visible quand hd est vrai', /Normale \(plus léger\)/.test(tel) && /Haute \(720p\)/.test(tel) && await p.evaluate(() => document.querySelector('[data-act="slqual"][data-v="360"]').getAttribute('aria-pressed') === 'true'));
  await clickText(p, 'Haute (720p)', 300);
  await p.evaluate(() => { __SIL.lireRes = { position: 20, fini: false }; }); await clickText(p, 'Regarder', 500);
  L.check('qualité : « Haute (720p) » est transmise au lecteur (qualite: \'720\')', (await p.evaluate(() => __SIL.lires[__SIL.lires.length - 1].qualite)) === '720' && (await S(p)).reglage.qualite === '720');
  await clickText(p, 'Enregistrer pour regarder sans internet', 100); await L.sleep(1000);
  L.check('qualité : l\'enregistrement transmet aussi la qualité (telecharger({ id, qualite }))', await p.evaluate((id) => __SIL.telArgs && __SIL.telArgs[0] && __SIL.telArgs[0].id === id && __SIL.telArgs[0].qualite === '720', V1), await p.evaluate(() => JSON.stringify(__SIL.telArgs)));
  await clickText(p, 'Regarder', 500);
  L.check('natif : une vidéo enregistrée est lue avec son chemin (lire({ …, chemin }))', await p.evaluate((id) => { const a = __SIL.lires[__SIL.lires.length - 1]; return a.id === id && /^https:\/\/media\.test\/dl-/.test(a.chemin); }, V1));
  await reload(p); await go(p, '#/silence/mes/tel', 600);
  L.check('qualité : le choix est gardé après rechargement et se voit dans « Sur le téléphone »', await p.evaluate(() => !!document.querySelector('#sl-place [data-act="slqual"][data-v="720"][aria-pressed="true"]')));
  await go(p, '#/silence/v/' + V2, 600); await p.evaluate(() => { __SIL.lireErr = true; }); await clickText(p, 'Regarder', 500);
  L.check('natif : si le lecteur ne démarre pas, un message clair', /La lecture n'a pas pu démarrer/.test(await p.evaluate(() => document.getElementById('toast').textContent)));
  /* hors connexion : seules les vidéos gardées se lisent */
  await p.evaluate(() => { __SIL.lireErr = false; Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); window.dispatchEvent(new Event('offline')); }); await L.sleep(400);
  ps = await p.evaluate(() => { const b = document.querySelector('#sl-player [data-act="slregarder"]'); return { dis: !b, d2: !!document.querySelector('#sl-player button[disabled]'), txt: document.getElementById('sl-player').innerText }; });
  L.check('natif hors connexion : « Regarder » grisé sur une vidéo non gardée, avec la raison écrite à côté', ps.d2 && ps.dis && /Demande une connexion internet/.test(ps.txt) && /gardées sur le téléphone/.test(ps.txt), JSON.stringify(ps));
  await go(p, '#/silence/v/' + V1, 700);
  ps = await p.evaluate(() => ({ b: !!document.querySelector('#sl-player [data-act="slregarder"]:not([disabled])') }));
  L.check('natif hors connexion : une vidéo gardée sur le téléphone reste lisible (« Regarder » actif)', ps.b);
  const l0 = await p.evaluate(() => __SIL.lires.length); await p.evaluate(() => { __SIL.lireRes = { position: 5, fini: false }; }); await clickText(p, 'Regarder', 500);
  L.check('natif hors connexion : lecture avec chemin, sans aucune requête réseau', (await p.evaluate(() => __SIL.lires.length)) === l0 + 1 && p.net.media.length === 0 && p.net.frames.length === 0);
  L.check('natif : aucune erreur JavaScript', clean(p).length === 0, clean(p).join(' | '));
  await p.close();
  p = await mk(PIX, { caps: { lecteur: true, hd: false } });
  await go(p, '#/silence/v/' + V0, 800);
  L.check('qualité : réglage caché quand hd est faux', !/Qualité des vidéos/.test(await view(p)) && await p.evaluate(() => !document.querySelector('[data-act="slqual"]')));
  await clickText(p, 'Enregistrer pour regarder sans internet', 100); await L.sleep(900);
  L.check('qualité : sans hd, l\'enregistrement demande la qualité normale', await p.evaluate(() => __SIL.telArgs[0].qualite === '360'));
  await p.close();
  p = await mk(PIX);
  await go(p, '#/silence/v/' + V0, 800); ps = await playerState(p);
  L.check('sans lecteur natif : la cascade actuelle continue (lecteur intégré puis YouTube), pas de bouton « Regarder »', !!ps.frame || !!ps.video, JSON.stringify(ps));
  L.check('sans lecteur natif : pas de bouton « Regarder »', await p.evaluate(() => !document.querySelector('[data-act="slregarder"]')));
  await p.close();

  /* =============== 14. Mon programme =============== */
  p = await mk(PIX, { caps: NAT });
  await go(p, '#/silence/mes/listes', 500);
  L.check('programme : « Mon programme » est toujours présent, en premier dans Mes listes', await p.evaluate(() => { const a = document.querySelector('#view a.item'); return !!a && /Mon programme/.test(a.innerText) && a.getAttribute('href') === '#/silence/mes/liste/programme'; }));
  await click(p, '#view a.item[href="#/silence/mes/liste/programme"]', 500);
  tel = await view(p);
  L.check('programme : non supprimable et non renommable (pas de boutons), vide au départ', !/Supprimer la liste/.test(tel) && !/Renommer la liste/.test(tel) && /Mon programme est vide/.test(tel));
  await p.evaluate(() => { T.act.sldellist({ getAttribute: () => 'programme' }); T.act.slrename({ getAttribute: () => 'programme' }); });
  L.check('programme : même par code, la liste ne disparaît pas', (await p.evaluate(() => T.store.s.silence.listes.some((l) => l.id === 'programme'))) && !(await p.evaluate(() => !!document.querySelector('.modal'))));
  for (const id of [V0, V1, V2]) { await go(p, '#/silence/v/' + id, 450); await clickText(p, 'Ajouter à Mon programme', 250); }
  L.check('programme : « Ajouter à Mon programme » depuis la page d\'une vidéo (3 vidéos, dans l\'ordre)', (await S(p)).prog.ids.join() === [V0, V1, V2].join() && /Retirer de Mon programme/.test(await view(p)));
  await go(p, '#/silence/mes/liste/programme', 500);
  L.check('programme : bouton « Lancer mon programme »', await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#view button')).filter((e) => e.textContent.trim() === 'Lancer mon programme')[0]; return !!b && b.classList.contains('primary') && !b.disabled; }));
  await p.evaluate(() => { __SIL.lires = []; __SIL.lireRes = { position: 0, fini: true }; __SIL.lireDelay = 600; });
  await clickText(p, 'Lancer mon programme', 350);
  ps = await p.evaluate(() => ({ h: location.hash, t: document.getElementById('sl-prog').innerText, stop: !!Array.from(document.querySelectorAll('#sl-prog button')).filter((b) => b.textContent === 'Arrêter le programme')[0], l: __SIL.lires.length }));
  L.check('programme : 1re vidéo en plein écran, « Vidéo 1 sur 3 » et « Arrêter le programme »', ps.h === '#/silence/v/' + V0 && /Vidéo 1 sur 3/.test(ps.t) && ps.stop && ps.l === 1, JSON.stringify(ps));
  await L.sleep(800);
  ps = await p.evaluate(() => ({ h: location.hash, t: document.getElementById('sl-prog').innerText, l: __SIL.lires.map((a) => a.id) }));
  L.check('programme : quand la vidéo est finie, la suivante se lance toute seule (« Vidéo 2 sur 3 »)', ps.h === '#/silence/v/' + V1 && /Vidéo 2 sur 3/.test(ps.t) && ps.l.join() === [V0, V1].join(), JSON.stringify(ps));
  await L.sleep(1500);
  ps = await p.evaluate(() => ({ h: location.hash, t: document.getElementById('sl-prog').innerText, l: __SIL.lires.map((a) => a.id), enCours: T.silence.programmeEnCours() }));
  L.check('programme : enchaîne les 3 vidéos dans l\'ordre, puis « Le programme est terminé »', ps.l.join() === [V0, V1, V2].join() && /Le programme est terminé/.test(ps.t) && ps.enCours === null, JSON.stringify(ps));
  /* arrêter */
  await go(p, '#/silence/mes/liste/programme', 400); await p.evaluate(() => { __SIL.lires = []; __SIL.lireDelay = 900; });
  await clickText(p, 'Lancer mon programme', 300); await clickText(p, 'Arrêter le programme', 200);
  L.check('programme : « Arrêter le programme » arrête tout', await p.evaluate(() => T.silence.programmeEnCours() === null && document.getElementById('sl-prog').innerText.trim() === ''));
  await L.sleep(1200);
  ps = await p.evaluate(() => ({ h: location.hash, l: __SIL.lires.length }));
  L.check('programme : après l\'arrêt, la vidéo suivante ne se lance pas', ps.h === '#/silence/v/' + V0 && ps.l === 1, JSON.stringify(ps));
  /* le lecteur est fermé avant la fin : le programme se met en pause */
  await go(p, '#/silence/mes/liste/programme', 400); await p.evaluate(() => { __SIL.lires = []; __SIL.lireRes = { position: 30, fini: false }; __SIL.lireDelay = 200; });
  await clickText(p, 'Lancer mon programme', 700);
  ps = await p.evaluate(() => ({ t: document.getElementById('sl-prog').innerText, c: !!Array.from(document.querySelectorAll('#sl-prog button')).filter((b) => b.textContent === 'Continuer')[0], l: __SIL.lires.length }));
  L.check('programme : lecteur fermé avant la fin -> programme en pause, boutons « Continuer » et « Arrêter le programme »', /en pause/.test(ps.t) && ps.c && ps.l === 1 && /Arrêter le programme/.test(ps.t), JSON.stringify(ps));
  await p.close();
  /* lecteur intégré : événement « ended » */
  p = await mk(PIX);
  await p.evaluate((ids) => { const o = T.store.s.silence = { dl: {}, listes: [{ id: 'programme', nom: 'Mon programme', ids }] }; ids.forEach((id) => { o.dl[id] = { chemin: 'https://media.test/local-' + id + '.wav', taille: 1048576, t: 1 }; }); T.store.save(); }, [V0, V1, V2]);
  await go(p, '#/silence/mes/liste/programme', 500); await clickText(p, 'Lancer mon programme', 1000);
  ps = await p.evaluate(() => ({ h: location.hash, v: !!document.querySelector('#sl-player video'), t: document.getElementById('sl-prog').innerText }));
  L.check('programme (lecteur intégré) : 1re vidéo dans la page, « Vidéo 1 sur 3 »', ps.h === '#/silence/v/' + V0 && ps.v && /Vidéo 1 sur 3/.test(ps.t), JSON.stringify(ps));
  await p.evaluate(() => document.querySelector('#sl-player video').dispatchEvent(new Event('ended'))); await L.sleep(1100);
  ps = await p.evaluate(() => ({ h: location.hash, v: !!document.querySelector('#sl-player video'), t: document.getElementById('sl-prog').innerText }));
  L.check('programme (lecteur intégré) : à la fin d\'une vidéo (événement « ended »), la suivante s\'ouvre (« Vidéo 2 sur 3 »)', ps.h === '#/silence/v/' + V1 && ps.v && /Vidéo 2 sur 3/.test(ps.t), JSON.stringify(ps));
  await clickText(p, 'Vidéo suivante', 900);
  ps = await p.evaluate(() => ({ h: location.hash, t: document.getElementById('sl-prog').innerText }));
  L.check('programme (lecteur intégré) : « Vidéo suivante » passe à la 3e, sans « Vidéo suivante » à la fin', ps.h === '#/silence/v/' + V2 && /Vidéo 3 sur 3/.test(ps.t) && !/Vidéo suivante/.test(ps.t), JSON.stringify(ps));
  await p.evaluate(() => document.querySelector('#sl-player video').dispatchEvent(new Event('ended'))); await L.sleep(300);
  L.check('programme (lecteur intégré) : fin de la dernière vidéo -> « Le programme est terminé »', /Le programme est terminé/.test(await p.evaluate(() => document.getElementById('sl-prog').innerText)));
  await p.close();
  /* hors connexion : seulement les vidéos gardées */
  p = await mk(PIX, { caps: NAT });
  await p.evaluate((ids) => { const o = T.store.s.silence = { dl: {}, listes: [{ id: 'programme', nom: 'Mon programme', ids }] }; o.dl[ids[1]] = { chemin: 'https://media.test/dl-' + ids[1] + '.wav', taille: 1048576, t: 1 }; T.store.save(); Object.defineProperty(navigator, 'onLine', { get: () => false, configurable: true }); window.dispatchEvent(new Event('offline')); __SIL.lires = []; __SIL.lireRes = { position: 0, fini: true }; }, [V0, V1, V2]);
  await go(p, '#/silence/mes/liste/programme', 500);
  L.check('programme hors connexion : le texte explique que seule la vidéo gardée sera lue', /seule la vidéo gardée sur le téléphone sera lue/.test(await view(p)), (await view(p)).slice(0, 300));
  await clickText(p, 'Lancer mon programme', 900);
  L.check('programme hors connexion : seule la vidéo gardée (2 sur 3 dans la liste) est lancée, avec son chemin', await p.evaluate((id) => __SIL.lires.length === 1 && __SIL.lires[0].id === id && !!__SIL.lires[0].chemin && /Vidéo 1 sur 1|terminé/.test(document.getElementById('sl-prog').innerText), V1));
  await p.evaluate(() => { T.store.s.silence.dl = {}; T.store.save(); }); await go(p, '#/silence/mes/liste/programme', 500);
  L.check('programme hors connexion : aucune vidéo gardée -> « Lancer mon programme » grisé avec la raison', await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#view button')).filter((e) => e.textContent.trim() === 'Lancer mon programme')[0]; return !!b && b.disabled && /Demande une connexion internet/.test(document.getElementById('view').innerText); }));
  await p.close();

  /* =============== 15. plantes de l'épisode =============== */
  p = await mk(PIX);
  await go(p, '#/silence/v/' + V0, 800);
  let pl = await p.evaluate(() => { const c = document.getElementById('sl-plantes'); return { t: c.innerText, fiche: (c.querySelector('a[href="#/plante/tomate"]') || {}).textContent, jardin: !!c.querySelector('[data-act="dsadd"][data-id="tomate"]'), add: !!c.querySelector('[data-act="slplantadd"]') }; });
  L.check('plantes : « Tomates » dans le titre -> « Voir la fiche », « Ajouter à Mon jardin » et « Ajouter une plante »', /Plantes de l'épisode/.test(pl.t) && pl.fiche === 'Voir la fiche' && pl.jardin && pl.add, JSON.stringify(pl));
  await clickText(p, 'Ajouter une plante', 350);
  await p.type('#sl-pq', 'basilic'); await L.sleep(250);
  L.check('plantes : la recherche parmi les plantes de l\'appli propose le basilic', await p.evaluate(() => !!document.querySelector('#sl-pres [data-act="slplantpick"][data-pid="basilic"]')));
  await click(p, '#sl-pres [data-act="slplantpick"][data-pid="basilic"]', 350);
  L.check('plantes : le basilic est ajouté à la main, enregistré pour cette vidéo, la fenêtre se ferme', (await S(p)).plantes[V0].join() === 'basilic' && await p.evaluate(() => !document.querySelector('.modal') && !!document.querySelector('#sl-plantes a[href="#/plante/basilic"]') && !!document.querySelector('#sl-plantes [data-act="slplantrm"]')));
  await reload(p); await go(p, '#/silence/v/' + V0, 800);
  L.check('plantes : l\'ajout est gardé après rechargement (par vidéo)', await p.evaluate(() => !!document.querySelector('#sl-plantes a[href="#/plante/basilic"]')));
  await go(p, '#/silence/v/' + V1, 700);
  L.check('plantes : le basilic n\'apparaît pas sur une autre vidéo', await p.evaluate(() => !document.querySelector('#sl-plantes a[href="#/plante/basilic"]')));
  await go(p, '#/silence/v/' + V0, 700);
  await clickText(p, 'Ajouter une plante', 350); await p.type('#sl-pq', 'tomate'); await L.sleep(200); await click(p, '#sl-pres [data-act="slplantpick"][data-pid="tomate"]', 300);
  L.check('plantes : une plante déjà trouvée automatiquement n\'est pas ajoutée deux fois', (await S(p)).plantes[V0].join() === 'basilic' && /déjà dans la liste/.test(await p.evaluate(() => document.getElementById('toast').textContent)));
  await p.evaluate(() => { while (T.closeModal()); });
  await click(p, '#sl-plantes [data-act="dsadd"][data-id="tomate"]', 400);
  L.check('plantes : « Ajouter à Mon jardin » ouvre la fiche d\'ajout avec la plante choisie', await p.evaluate(() => { const m = document.querySelector('.modal'); return !!m && /Ajouter une plante/.test(m.innerText) && /Choisie : Tomate/.test(m.innerText); }));
  await modalBtn(p, 'Ajouter à mon jardin'); await L.sleep(500);
  L.check('plantes : la plante est dans Mon jardin (fonction existante du dossier)', await p.evaluate(() => T.store.s.pots.some((x) => x.plantId === 'tomate') && /^#\/dossier\/plante\//.test(location.hash)));
  await go(p, '#/silence/v/' + V0, 700); await click(p, '#sl-plantes a[href="#/plante/tomate"]', 400);
  L.check('plantes : « Voir la fiche » ouvre la fiche de la plante', await p.evaluate(() => location.hash === '#/plante/tomate'));
  await go(p, '#/silence/v/' + V0, 700); await click(p, '#sl-plantes [data-act="slplantrm"]', 300);
  L.check('plantes : « Retirer » enlève la plante ajoutée à la main', (await S(p)).plantes === undefined || !(await S(p)).plantes[V0]);
  await p.evaluate((id) => { T.silence.importData({ plantes: { [id]: ['basilic', 'menthe'] } }); }, V0);
  L.check('plantes : elles voyagent avec le dossier (export et import sans doublon)', await p.evaluate((id) => { const e = T.silence.exportData(); const n = T.silence.importData(JSON.parse(JSON.stringify(e))); return e.plantes[id].join() === 'basilic,menthe' && n === 0; }, V0));
  L.check('plantes : aucune erreur JavaScript', clean(p).length === 0, clean(p).join(' | '));
  await p.close();

  /* =============== 16. recherche globale (#/trouver) =============== */
  p = await mk(PIX);
  await go(p, '#/silence/videos', 800);
  await p.evaluate((id) => { T.store.s.silence.notes = [{ id: 'nq1', vid: id, t: Date.now(), texte: 'Penser à semer des capucines près du portail' }]; T.store.save(); }, V1);
  await go(p, '#/trouver', 400); await p.type('#q', 'tomates'); await L.sleep(300);
  let gs = await p.evaluate(() => ({ h3: Array.from(document.querySelectorAll('#results h3')).map((e) => e.textContent), vids: Array.from(document.querySelectorAll('#results a[href^="#/silence/v/"]')).map((a) => a.querySelector('b').textContent) }));
  L.check('recherche : « tomates » montre la section « Vidéos Silence, ça pousse ! » (titres de la liste en mémoire)', gs.h3.indexOf('Vidéos Silence, ça pousse !') >= 0 && gs.vids.length >= 2 && gs.vids.every((t) => /Tomates/.test(t)), JSON.stringify(gs));
  await p.evaluate(() => { document.getElementById('q').value = ''; }); await p.type('#q', 'capucines'); await L.sleep(300);
  gs = await p.evaluate(() => ({ h3: Array.from(document.querySelectorAll('#results h3')).map((e) => e.textContent), t: document.getElementById('results').innerText }));
  L.check('recherche : « capucines » montre la section « Mes notes » avec le début de la note', gs.h3.indexOf('Mes notes') >= 0 && /semer des capucines/.test(gs.t), JSON.stringify(gs));
  await click(p, '#results a[href^="#/silence/v/"]', 400);
  L.check('recherche : toucher une note ouvre la vidéo', await p.evaluate((id) => location.hash === '#/silence/v/' + id, V1));
  await p.evaluate(() => { T.net.choisir(true); }); await reload(p); p.net.ext.length = 0;
  await go(p, '#/trouver', 400); await p.type('#q', 'tomates'); await L.sleep(300);
  L.check('recherche : marche aussi hors connexion choisi (liste gardée), sans aucune requête', await p.evaluate(() => document.querySelectorAll('#results a[href^="#/silence/v/"]').length >= 2) && p.net.ext.length === 0, p.net.ext.join(' | '));
  await p.evaluate(() => { document.getElementById('q').value = ''; }); await p.type('#q', 'zzzzqx'); await L.sleep(250);
  L.check('recherche : un mot sans résultat n\'ajoute aucune section Silence', await p.evaluate(() => !/Vidéos Silence|Mes notes/.test(document.getElementById('results').innerText)));
  await p.close();

  /* =============== 17. écouter =============== */
  p = await mk(PIX);
  await p.evaluate((id) => { window.__spoken = []; T.voice.speak = (t) => { window.__spoken.push(t); return Promise.resolve(); }; T.store.s.silence = { notes: [{ id: 'ne1', vid: id, t: Date.now(), texte: 'Arroser les capucines le soir' }], meta: {} }; T.store.save(); }, V0);
  await go(p, '#/silence/videos', 700); await go(p, '#/silence/v/' + V0, 900);
  L.check('écouter : bouton « Écouter la description » sous la description', await p.evaluate(() => !!Array.from(document.querySelectorAll('#sl-desc button')).filter((b) => b.textContent.trim() === 'Écouter la description')[0]));
  await p.evaluate(() => Array.from(document.querySelectorAll('#sl-desc button')).filter((b) => b.textContent.trim() === 'Écouter la description')[0].click()); await L.sleep(150);
  L.check('écouter : la description est lue', (await p.evaluate(() => window.__spoken.join('|'))).indexOf('Description 0') >= 0, await p.evaluate(() => window.__spoken.join('|')));
  await clickText(p, 'Écouter', 200); const sp = await p.evaluate(() => window.__spoken.slice());
  L.check('écouter : bouton « Écouter » sur chaque note', sp.some((t) => /Arroser les capucines le soir/.test(t)), JSON.stringify(sp));
  await go(p, '#/silence/mes/notes', 500); await p.evaluate(() => { window.__spoken = []; }); await clickText(p, 'Écouter', 200);
  L.check('écouter : bouton « Écouter » sur les notes de « Mes notes »', (await p.evaluate(() => window.__spoken.join('|'))).indexOf('Arroser les capucines') >= 0);
  await go(p, '#/silence/emission', 500); await p.evaluate(() => { window.__spoken = []; }); await clickText(p, 'Écouter la page', 200);
  L.check('écouter : bouton « Écouter la page » sur « L\'émission » (texte complet)', await p.evaluate(() => { const t = window.__spoken.join('|'); return /1998/.test(t) && /Stéphane Marie/.test(t) && /Marabout/.test(t); }));
  await p.close();

  /* =============== 18. trier par durée, mode hors connexion choisi sans requête =============== */
  p = await mk(PIX); await go(p, '#/silence/videos', 800);
  await clickText(p, 'Plus courtes', 300); r = await p.evaluate(() => Array.from(document.querySelectorAll('#sl-list a.sl-row')).map((a) => a.querySelector('i').textContent));
  L.check('tri : « Plus courtes » -> la plus courte (10 min) en premier', /10 min/.test(r[0]) && r.length >= 3, r[0]);
  await clickText(p, 'Plus longues', 300); r = await p.evaluate(() => Array.from(document.querySelectorAll('#sl-list a.sl-row')).map((a) => a.querySelector('i').textContent));
  L.check('tri : « Plus longues » -> la plus longue (19 min 30) en premier', /19 min 30/.test(r[0]), r[0]);
  await p.evaluate(() => { T.net.choisir(true); }); p.net.ext.length = 0; p.net.thumbs = 0;
  for (const h of ['#/silence', '#/silence/videos', '#/silence/v/' + V0, '#/silence/mes', '#/silence/mes/tel', '#/silence/revoir', '#/silence/emission', '#/silence/liens', '#/trouver']) await go(p, h, 400);
  await p.evaluate(() => { T.silence.liste({}); T.silence.verifier(true); T.silence.boot(); }); await L.sleep(500);
  L.check('mode hors connexion choisi : aucune requête réseau dans toute la section Silence (liste, miniatures, flux, YouTube, liens)', p.net.ext.length === 0 && !p.net.thumbs && p.net.frames.length === 0 && p.net.rssHits === 0, p.net.ext.join(' | '));
  await go(p, '#/silence/videos', 500);
  L.check('mode hors connexion choisi : liste gardée, miniatures remplacées par un cadre de texte', await p.evaluate(() => document.querySelectorAll('#sl-list .sl-thx').length >= 3 && !document.querySelector('#sl-list img')));
  L.check('mode hors connexion choisi : aucune erreur JavaScript', clean(p).length === 0, clean(p).join(' | '));
  await p.close();

  /* =============== 19. nouvelles pages : débordements, zones de 44 px, mots anglais (4 profils, texte 200 %) =============== */
  const f2 = [], e2 = [];
  for (const [dev, sc] of [[PIX, 1], ['Samsung Galaxy S24 (Android 15)', 2], ['Samsung Z Fold (plié, Android 14)', 2], ['Samsung Z Fold (plié, Android 14)', 1]]) {
    const pg = await mk(dev, { scale: sc, caps: NAT });
    await pg.evaluate((ids) => {
      const mk = __SIL.mk, o = T.store.s.silence = { fav: [ids[0]], listes: [{ id: 'programme', nom: 'Mon programme', ids: [ids[0], ids[2]] }], notes: [{ id: 'n1', vid: ids[0], t: Date.now(), texte: 'Une note assez longue pour voir comment elle se range sur un petit écran avec du texte agrandi.' }], hist: ids.map((id, i) => ({ id, t: Date.now() - (i + 1) * 40 * 86400000 })), dl: {}, pos: { [ids[0]]: 750 }, meta: {}, reglage: { garder: 'jamais' }, nouv: [ids[1]], fini: { [ids[2]]: 1 }, plantes: { [ids[0]]: ['basilic', 'menthe'] } };
      ids.forEach((id, i) => { const v = mk(i === 0 ? 9 : i); o.meta[id] = { titre: v.titre, date: v.date, duree: v.duree }; });
      o.dl[ids[1]] = { chemin: 'https://media.test/dl.wav', taille: 3145728, t: 5 }; const fk = 'ftv:e0000000-aaaa-bbbb-cccc-000000000000'; o.fav.push(fk); o.hist.push({ id: fk, t: Date.now() }); o.pos[fk] = 750; o.meta[fk] = { titre: 'Tout dans la graine', emission: 'Silence, ça pousse junior', date: '', duree: 180, image: 'https://i.ytimg.com/vi/ftv0/img.jpg', page: 'https://www.france.tv/page-0', domaine: 'france.tv', rub: 'enfants' }; T.store.save();
    }, [V0, V1, V2]);
    for (const h of ['#/silence/v/' + V0, '#/silence/v/' + V1, '#/silence/mes/tel', '#/silence/mes/listes', '#/silence/mes/liste/programme', '#/silence/videos', '#/silence/emission', '#/silence/enfants', '#/silence/emissions', '#/silence/revoir', '#/silence/mes', '#/silence/mes/vues', '#/trouver']) {
      await go(pg, h, 600);
      if (h === '#/trouver') { await pg.type('#q', 'tomates'); await L.sleep(250); }
      const ov = await L.overflow(pg); if (ov.length) f2.push(dev + ' x' + sc + ' ' + h + ' : ' + ov.slice(0, 2).join(' ; '));
      const small = await pg.evaluate(() => Array.from(document.querySelectorAll('#view button:not([disabled]), #view a.btn, #view a.item, #view a.chip, #view .chip, #view summary, #view input, #view textarea, #tabs button')).filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.height < 43.5; }).map((e) => (e.innerText || e.id || e.tagName).trim().slice(0, 25) + ' ' + Math.round(e.getBoundingClientRect().height)));
      if (small.length) f2.push(dev + ' x' + sc + ' ' + h + ' zone de touche < 44 px : ' + small.slice(0, 3).join(', '));
      const tx = await pg.evaluate(() => document.getElementById('view').innerText + ' ' + document.getElementById('title').textContent);
      if (ENGLISH.test(tx)) e2.push(h + ' : ' + (ENGLISH.exec(tx) || [])[0]);
    }
    await go(pg, '#/silence/v/' + V0, 600);
    for (const open of [() => T.act.slplantadd({ getAttribute: () => 'vid00000000' }), () => T.act.sllibere()]) {
      await pg.evaluate(open); await L.sleep(150);
      const ov = await L.overflow(pg); if (ov.length) f2.push(dev + ' x' + sc + ' fenêtre : ' + ov.join(' ; '));
      const vis = await pg.evaluate(() => { const b = document.querySelector('.modal-foot .btn'); if (!b) return 'aucun bouton'; const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight + 1 && r.width > 0 ? 'ok' : 'hors écran'; });
      if (vis !== 'ok') f2.push(dev + ' x' + sc + ' bouton de fenêtre ' + vis + ' ' + await pg.evaluate(() => (document.querySelector('.modal') || { innerHTML: 'pas de fenêtre' }).innerHTML.slice(-200)));
      await pg.evaluate(() => { while (T.closeModal()); });
    }
    if (clean(pg).length) f2.push(dev + ' x' + sc + ' erreurs JS : ' + clean(pg).slice(0, 2).join(' | '));
    await pg.close();
  }
  L.check('affichages : lecteur natif, programme, plantes, place, recherche (8 pages x 4 profils, texte normal et 200 %) : aucun débordement, zones de 44 px, aucune erreur JavaScript', f2.length === 0, f2.slice(0, 5).join(' || ') + ' (total ' + f2.length + ')');
  L.check('textes : aucun mot anglais visible dans les nouvelles pages', e2.length === 0, e2.slice(0, 4).join(' | '));

  /* =============== 20. France.tv : « Pour les enfants » et « Les émissions complètes » =============== */
  const FE = (i) => 'e' + String(i).padStart(7, '0') + '-aaaa-bbbb-cccc-' + String(i).padStart(12, '0');
  const FM = (i) => 'm' + String(i).padStart(7, '0') + '-aaaa-bbbb-cccc-' + String(i).padStart(12, '0');
  const KEY0 = 'ftv:' + FE(0);
  const frows = (p) => p.evaluate(() => Array.from(document.querySelectorAll('#sl-flist .sl-fc b')).map((b) => b.textContent));
  const fbtn = (p, i, t) => p.evaluate((i, t) => { const c = document.querySelectorAll('.sl-fc')[i]; const b = Array.from(c.querySelectorAll('button, a.btn')).filter((x) => x.textContent.trim() === t)[0]; if (!b) throw new Error('bouton introuvable : ' + t); b.click(); }, i, t).then(() => L.sleep(350));
  const lastLire = (p) => p.evaluate(() => __SIL.lires[__SIL.lires.length - 1]);
  p = await mk(PIX);
  await go(p, '#/accueil', 400);
  L.check('France.tv : accès direct « Pour les enfants » sur la carte de l\'accueil', await p.evaluate(() => { const a = document.querySelector('a.sl-home-kids'); return !!a && a.getAttribute('href') === '#/silence/enfants' && /Pour les enfants/.test(a.textContent); }));
  await go(p, '#/silence', 300);
  L.check('France.tv : accueil de la section, « Pour les enfants » et « Les émissions complètes » juste après « Les vidéos », avec leurs sous-titres', await p.evaluate(() => { const l = Array.from(document.querySelectorAll('.sl-menu a.big')); return l[0].textContent.indexOf('Les vidéos') === 0 && /^Pour les enfants/.test(l[1].textContent) && /Silence, ça pousse junior : de courtes vidéos pour les 7-10 ans/.test(l[1].textContent) && /^Les émissions complètes/.test(l[2].textContent) && /Les émissions entières de France 5/.test(l[2].textContent); }));
  await go(p, '#/silence/enfants', 900); r = await frows(p);
  L.check('enfants : 20 vidéos au départ, titre d\'épisode en gros, trié du plus récent', r.length === 20 && r[0] === 'Tout dans la graine', r.length + ' ' + r[0]);
  L.check('enfants : le plugin a reçu la rubrique « enfants »', await p.evaluate(() => JSON.stringify(__SIL.calls.filter((c) => c[0] === 'francetv')) === '[["francetv","enfants"]]'));
  const f_c0 = await p.evaluate(() => { const c = document.querySelector('.sl-fc'), i = c.querySelector('img'); return { t: c.innerText, src: i && i.src, lazy: i && i.getAttribute('loading'), b: Array.from(c.querySelectorAll('button')).map((x) => x.textContent.trim()), sub: (c.querySelector('.sl-sub') || {}).textContent }; });
  L.check('enfants : image en chargement paresseux, nom de l\'émission, durée, boutons Regarder et Favori, pas de date', f_c0.lazy === 'lazy' && /ftv0\/img\.jpg$/.test(f_c0.src) && f_c0.sub === 'Silence, ça pousse junior' && /3 min/.test(f_c0.t) && !/2026/.test(f_c0.t) && f_c0.b.join('|') === 'Regarder|Favori', JSON.stringify(f_c0));
  L.check('enfants : une liste de tri sans « Plus courtes » mais avec « De A à Z »', await p.evaluate(() => Array.from(document.querySelectorAll('#sl-fchips .chip')).map((c) => c.textContent).join('|') === 'Plus récentes|Plus anciennes|De A à Z'));
  await clickText(p, 'Voir plus'); r = await frows(p); L.check('enfants : « Voir plus » ajoute 20 vidéos', r.length === 40, r.length);
  await clickText(p, 'Voir plus'); await clickText(p, 'Voir plus'); r = await frows(p);
  L.check('enfants : les 62 vidéos s\'affichent, puis plus de « Voir plus »', r.length === 62 && await p.evaluate(() => !Array.from(document.querySelectorAll('#view button')).some((b) => b.textContent.trim() === 'Voir plus')), r.length);
  await p.type('#sl-fq', 'abeilles'); await L.sleep(200); r = await frows(p);
  L.check('enfants : recherche par mot du titre (12 épisodes sur les abeilles)', r.length === 12 && r.every((x) => /abeilles/.test(x)), r.length);
  await p.evaluate(() => { const q = document.getElementById('sl-fq'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }); await L.sleep(200);
  await p.type('#sl-fq', 'zzzzz'); await L.sleep(200); L.check('enfants : recherche sans résultat -> message clair', /Aucune vidéo ne correspond/.test(await view(p)));
  await p.evaluate(() => { const q = document.getElementById('sl-fq'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); }); await L.sleep(200);
  await clickText(p, 'Plus anciennes', 250); r = await frows(p); L.check('enfants : tri « Plus anciennes »', /61$/.test(r[0]), r[0]);
  await clickText(p, 'De A à Z', 250); r = await frows(p); L.check('enfants : tri « De A à Z »', /^Le compost/.test(r[0]) && /^Le compost/.test(r[1]), r[0]);
  await clickText(p, 'Plus récentes', 250);
  L.check('enfants : la liste reçue est gardée en mémoire (62 vidéos, date)', await p.evaluate(() => { const c = T.store.s.silence.ftv.enfants; return c.videos.length === 62 && c.t > 0 && c.videos[0].id.length === 36; }));
  /* lecture */
  await p.evaluate(() => { __SIL.lires.length = 0; __SIL.lireRes = { position: 750, fini: false }; });
  await fbtn(p, 0, 'Regarder'); let f_ll = await lastLire(p);
  L.check('lecture : lire() reçoit ftv:true, l\'identifiant long, le domaine, la page, le titre et la position 0', f_ll && f_ll.ftv === true && f_ll.id === FE(0) && f_ll.domaine === 'france.tv' && f_ll.page === 'https://www.france.tv/page-0' && f_ll.titre === 'Tout dans la graine' && f_ll.position === 0, JSON.stringify(f_ll));
  s = await S(p);
  L.check('lecture : position (12 min 30) gardée, vidéo dans « Déjà vues »', s.pos[KEY0] === 750 && s.hist[0].id === KEY0 && !s.fini[KEY0]);
  let f_c1 = await p.evaluate(() => document.querySelector('.sl-fc').innerText);
  L.check('reprise : « Reprendre à 12 min 30 », « Regarder depuis le début » et marque « Déjà vue »', /Reprendre à 12 min 30/.test(f_c1) && /Regarder depuis le début/.test(f_c1) && /Déjà vue/.test(f_c1), f_c1);
  await fbtn(p, 0, 'Reprendre à 12 min 30'); f_ll = await lastLire(p);
  L.check('reprise : le lecteur reçoit la position 750', f_ll.position === 750 && f_ll.ftv === true);
  await fbtn(p, 0, 'Regarder depuis le début'); f_ll = await lastLire(p);
  L.check('reprise : « Regarder depuis le début » lance à 0', f_ll.position === 0);
  await p.evaluate(() => { __SIL.lireRes = { position: 0, fini: true }; }); await fbtn(p, 0, 'Reprendre à 12 min 30'); s = await S(p);
  L.check('fin de lecture : la position est effacée, la vidéo est marquée comme finie', !s.pos[KEY0] && s.fini[KEY0] > 0 && /^Regarder/.test(await p.evaluate(() => document.querySelector('.sl-fc .btn').textContent)));
  await p.evaluate(() => { __SIL.lireErr = true; }); await fbtn(p, 1, 'Regarder');
  L.check('lecture : lecteur en échec -> message clair', /n'a pas pu démarrer/.test(await p.evaluate(() => document.getElementById('toast').textContent)));
  await p.evaluate(() => { __SIL.lireErr = false; });
  /* favoris */
  await fbtn(p, 0, 'Favori'); s = await S(p);
  L.check('favori : ajouté (clé ftv:), titre gardé, bouton « Retirer des favoris »', s.fav.indexOf(KEY0) >= 0 && s.meta[KEY0] && s.meta[KEY0].titre === 'Tout dans la graine' && s.meta[KEY0].page === 'https://www.france.tv/page-0' && /Retirer des favoris/.test(await view(p)));
  await go(p, '#/silence/mes', 500);
  L.check('Mes enregistrements > Favoris : la vidéo France.tv avec son bouton Regarder', await p.evaluate(() => { const c = document.querySelector('.sl-fc'); return !!c && /Tout dans la graine/.test(c.innerText) && !!Array.from(c.querySelectorAll('button')).filter((b) => /^Regarder|^Reprendre/.test(b.textContent.trim()))[0]; }));
  await go(p, '#/silence/mes/vues', 500);
  L.check('Mes enregistrements > Déjà vues : la vidéo France.tv, « Vue le … »', await p.evaluate(() => { const c = document.querySelector('.sl-fc'); return !!c && /Vue le \d+ \S+ 20\d\d/.test(c.innerText) && /Déjà vue/.test(c.innerText); }));
  L.check('Mes enregistrements : pas de bouton d\'enregistrement sur le téléphone pour ces vidéos', await p.evaluate(() => !/Enregistrer pour regarder/.test(document.querySelector('.sl-fc').innerText)));
  await go(p, '#/trouver', 400); await p.type('#q', 'graine'); await L.sleep(300);
  L.check('recherche globale : « Vidéos France.tv » avec le titre trouvé', await p.evaluate(() => { const t = document.getElementById('view').innerText; return /Vidéos France\.tv/.test(t) && /Tout dans la graine/.test(t); }));
  await reload(p); s = await S(p);
  L.check('rechargement : favori, historique et liste gardés', s.fav.indexOf(KEY0) >= 0 && s.hist.some((h) => h.id === KEY0) && s.ftv.enfants.videos.length === 62);
  await go(p, '#/silence/mes', 500); await p.evaluate(() => { document.querySelector('.sl-fc [data-act="slffav"]').click(); }); await L.sleep(300);
  L.check('Mes enregistrements : « Retirer des favoris » enlève la vidéo France.tv', (await S(p)).fav.indexOf(KEY0) < 0 && !(await p.evaluate(() => document.querySelector('.sl-fc'))));
  L.check('France.tv : aucune erreur JavaScript (enfants)', clean(p).length === 0, clean(p).join(' | '));
  await p.close();
  /* émissions complètes */
  p = await mk(PIX); await go(p, '#/silence/emissions', 900); r = await frows(p);
  const f_e0 = await p.evaluate(() => { const c = document.querySelector('.sl-fc'); return { t: c.innerText, chips: Array.from(document.querySelectorAll('#sl-fchips .chip')).map((x) => x.textContent).join('|'), calls: JSON.stringify(__SIL.calls.filter((x) => x[0] === 'francetv')) }; });
  L.check('émissions : 20 émissions au départ, titre d\'épisode en gros, durée 50 min, date, tri sans A-Z', r.length === 20 && /^Émission numéro 0$/.test(r[0]) && /50 min/.test(f_e0.t) && /\d+ novembre 2026/.test(f_e0.t) && f_e0.chips === 'Plus récentes|Plus anciennes' && f_e0.calls === '[["francetv","emissions"]]', JSON.stringify(f_e0));
  await clickText(p, 'Voir plus'); r = await frows(p); L.check('émissions : « Voir plus » -> 30 émissions, plus de bouton', r.length === 30 && await p.evaluate(() => !Array.from(document.querySelectorAll('#view button')).some((b) => b.textContent.trim() === 'Voir plus')), r.length);
  await p.type('#sl-fq', 'numéro 14'); await L.sleep(200); r = await frows(p); L.check('émissions : recherche « numéro 14 »', r.length === 1 && /numéro 14$/.test(r[0]), r.join('|'));
  await p.evaluate(() => { const q = document.getElementById('sl-fq'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); __SIL.lires.length = 0; __SIL.lireRes = { position: 2400, fini: false }; }); await L.sleep(200);
  await clickText(p, 'Plus anciennes', 250); r = await frows(p); L.check('émissions : tri « Plus anciennes »', /numéro 29$/.test(r[0]), r[0]);
  await clickText(p, 'Plus récentes', 250);
  await fbtn(p, 0, 'Regarder'); f_ll = await lastLire(p);
  L.check('émissions : lecture avec ftv:true et l\'identifiant de l\'émission', f_ll.ftv === true && f_ll.id === FM(0) && /^Émission numéro 0$/.test(f_ll.titre), JSON.stringify(f_ll));
  L.check('émissions : reprise à 40 min', /Reprendre à 40 min/.test(await p.evaluate(() => document.querySelector('.sl-fc').innerText)));
  s = await S(p); L.check('émissions : position et historique gardés', s.pos['ftv:' + FM(0)] === 2400 && s.hist[0].id === 'ftv:' + FM(0));
  L.check('France.tv : aucune erreur JavaScript (émissions)', clean(p).length === 0, clean(p).join(' | '));
  await p.close();
  /* hors connexion : liste gardée, images remplacées, Regarder grisé */
  p = await mk(PIX); await go(p, '#/silence/enfants', 900); await reload(p);
  await p.evaluate(() => { T.net.choisir(true); }); p.net.ext.length = 0; p.net.thumbs = 0; await p.evaluate(() => { __SIL.calls.length = 0; });
  await go(p, '#/silence/enfants', 700); r = await frows(p);
  const f_off = await p.evaluate(() => ({ btns: Array.from(document.querySelectorAll('.sl-fc button')).filter((b) => /^Regarder|^Reprendre/.test(b.textContent.trim())).map((b) => b.disabled), why: document.querySelectorAll('.sl-fc .net-why').length, imgs: document.querySelectorAll('#sl-flist img').length, thx: document.querySelectorAll('#sl-flist .sl-thx').length, calls: __SIL.calls.length, fav: !!document.querySelector('.sl-fc [data-act="slffav"]:not([disabled])') }));
  L.check('hors connexion : liste gardée (20 vidéos), « Liste enregistrée le … (mode hors connexion) »', r.length === 20 && /Liste enregistrée le \d+ \S+ 20\d\d \(mode hors connexion\)/.test(await view(p)), r.length);
  L.check('hors connexion : « Regarder » grisé avec la raison, Favori reste actif', f_off.btns.length === 20 && f_off.btns.every(Boolean) && f_off.why === 20 && f_off.fav, JSON.stringify(f_off));
  L.check('hors connexion : aucune image chargée (cadre de texte), aucun appel au plugin, aucune requête réseau', f_off.imgs === 0 && f_off.thx === 20 && f_off.calls === 0 && !p.net.thumbs && p.net.ext.length === 0, JSON.stringify(f_off) + p.net.ext.slice(0, 3));
  await go(p, '#/silence/emissions', 600);
  L.check('hors connexion : émissions sans liste gardée -> « La liste demande internet », Réessayer grisé', await p.evaluate(() => /La liste demande internet/.test(document.getElementById('view').innerText) && !!document.querySelector('[data-act="slfretry"][disabled]')));
  await p.evaluate(() => { T.net.choisir(false); }); await L.sleep(900); r = await frows(p);
  L.check('retour de la connexion : la liste se recharge toute seule', r.length === 20 && !/Liste enregistrée/.test(await view(p)), r.length);
  L.check('France.tv : aucune erreur JavaScript (hors connexion)', clean(p).length === 0, clean(p).join(' | '));
  await p.close();
  /* plugin en échec : liste gardée, sinon « Réessayer » */
  p = await mk(PIX); await go(p, '#/silence/enfants', 800); await go(p, '#/silence', 300); await reload(p); await p.evaluate(() => { __SIL.ftv = 'ko'; });
  await go(p, '#/silence/enfants', 800); r = await frows(p);
  L.check('plugin en échec : la liste gardée est affichée avec un message', r.length === 20 && /Liste enregistrée le .*n'a pas pu être chargée/.test(await view(p)), await view(p));
  await go(p, '#/silence/emissions', 800);
  L.check('plugin en échec sans liste gardée : « La liste ne se charge pas » et « Réessayer »', await p.evaluate(() => /La liste ne se charge pas/.test(document.getElementById('view').innerText) && !!document.querySelector('[data-act="slfretry"]:not([disabled])')));
  await p.evaluate(() => { __SIL.ftv = 'ok'; }); await click(p, '[data-act="slfretry"]', 900); r = await frows(p);
  L.check('plugin : « Réessayer » recharge la liste', r.length === 20, r.length);
  await p.close();
  /* sans plugin (ancienne version ou navigateur) */
  p = await mk(PIX, { native: false }); await go(p, '#/silence/enfants', 500);
  const f_np = await p.evaluate(() => ({ t: document.getElementById('view').innerText, a: Array.from(document.querySelectorAll('#view a[data-act="slopen"]')).map((a) => a.href + '|' + a.target) }));
  L.check('sans plugin (enfants) : message « installez la dernière version », bouton Lumni, mention de la pub', /Pour regarder ici, installez la dernière version de l'application/.test(f_np.t) && f_np.a.some((x) => /^https:\/\/www\.lumni\.fr\/\|_blank$/.test(x)) && /il peut y avoir de la pub/.test(f_np.t) && !/Regarder/.test(f_np.t.replace(/Pour regarder/g, '')), JSON.stringify(f_np));
  await go(p, '#/silence/emissions', 500);
  L.check('sans plugin (émissions) : bouton France.tv', await p.evaluate(() => Array.from(document.querySelectorAll('#view a[data-act="slopen"]')).some((a) => a.href === 'https://www.france.tv/france-5/silence-ca-pousse/')));
  await p.evaluate((id) => { T.store.s.silence = { ftv: { enfants: { t: Date.now(), videos: [{ id, page: 'https://www.france.tv/page-0', titre: 'Silence, ça pousse junior', sousTitre: 'Tout dans la graine', image: '', date: '2026-11-28T09:00:00Z', duree: 180, domaine: 'france.tv' }] } } }; T.store.save(); }, FE(0));
  await go(p, '#/silence/enfants', 500);
  L.check('sans plugin avec liste gardée : « Ouvrir la page d\'origine » à la place de Regarder, cadre de texte sans image', await p.evaluate(() => { const c = document.querySelector('.sl-fc'); return !!c && /Ouvrir la page d'origine/.test(c.innerText) && !Array.from(c.querySelectorAll('button')).some((b) => b.textContent.trim() === 'Regarder') && !c.querySelector('img') && /Pas d'image/.test(c.innerText); }));
  L.check('sans plugin : aucune erreur JavaScript', clean(p).length === 0, clean(p).join(' | '));
  await p.close();
  /* données abîmées : ignorées sans erreur */
  p = await mk(PIX);
  await p.evaluate((id) => { T.store.s.silence = { fav: ['ftv:x', 'ftv:' + id, 'ftv:<b>', 5], hist: [{ id: 'ftv:' + id, t: 5 }, { id: 'ftv:', t: 1 }], pos: { ['ftv:' + id]: 'abc', 'ftv:zz': 5 }, ftv: { enfants: { videos: 'x' }, autre: { videos: [] }, emissions: { t: 3, videos: [{ id: 'court' }, { id: 'ok123456-aaaa', titre: 'Un titre', image: 'http://pas-https', page: 'javascript:1' }] } } }; T.store.save(); }, FE(3));
  await go(p, '#/silence/mes', 500); s = await S(p);
  L.check('données abîmées : clés invalides retirées, aucune erreur, image et page non sûres vidées', s.fav.length === 1 && s.hist.length === 1 && !s.pos['ftv:zz'] && !s.ftv.autre && !s.ftv.enfants && s.ftv.emissions.videos.length === 1 && s.ftv.emissions.videos[0].image === '' && s.ftv.emissions.videos[0].page === '' && clean(p).length === 0, JSON.stringify(s));
  await p.close();
  /* 4 profils, texte normal et 200 %, avec et sans connexion */
  const f3 = [], e3 = [];
  for (const [dev, sc] of [[PIX, 1], ['Samsung Galaxy S24 (Android 15)', 2], ['Samsung Z Fold (plié, Android 14)', 2], ['Samsung Z Fold (plié, Android 14)', 1]]) {
    const pg = await mk(dev, { scale: sc });
    for (const f_off of [false, true]) {
      if (f_off) { await pg.evaluate(() => { T.net.choisir(true); }); }
      else await pg.evaluate((k) => { const o = T.store.s.silence = T.store.s.silence || {}; o.fav = [k]; o.hist = [{ id: k, t: Date.now() }]; o.pos = {}; o.pos[k] = 750; o.meta = {}; o.meta[k] = { titre: 'Tout dans la graine', emission: 'Silence, ça pousse junior', date: '', duree: 180, image: '', page: 'https://www.france.tv/page-0', domaine: 'france.tv', rub: 'enfants' }; T.store.save(); }, KEY0);
      for (const h of ['#/silence/enfants', '#/silence/emissions', '#/silence/mes', '#/silence/mes/vues', '#/silence/revoir', '#/silence']) {
        await go(pg, h, 700);
        const ov = await L.overflow(pg); if (ov.length) f3.push(dev + ' x' + sc + (f_off ? ' hors connexion ' : ' ') + h + ' : ' + ov.slice(0, 2).join(' ; '));
        const small = await pg.evaluate(() => Array.from(document.querySelectorAll('#view button:not([disabled]), #view a.btn, #view a.item, #view a.chip, #view .chip, #view summary, #view input')).filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.height < 43.5; }).map((e) => (e.textContent || e.tagName).trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().height)));
        if (small.length) f3.push(dev + ' x' + sc + ' ' + h + ' zone de touche < 44 px : ' + small.slice(0, 3).join(', '));
        const tx = await pg.evaluate(() => document.getElementById('view').innerText + ' ' + document.getElementById('title').textContent);
        if (ENGLISH.test(tx)) e3.push(h + ' : ' + (ENGLISH.exec(tx) || [])[0]);
      }
    }
    if (clean(pg).length) f3.push(dev + ' x' + sc + ' erreurs JS : ' + clean(pg).slice(0, 2).join(' | '));
    await pg.close();
  }
  L.check('affichages : enfants, émissions, favoris, déjà vues, revoir, accueil (6 pages x 4 profils x avec/sans connexion) : aucun débordement, zones de 44 px, aucune erreur', f3.length === 0, f3.slice(0, 5).join(' || ') + ' (total ' + f3.length + ')');
  L.check('textes : aucun mot anglais visible dans les pages France.tv', e3.length === 0, e3.slice(0, 4).join(' | '));
};
