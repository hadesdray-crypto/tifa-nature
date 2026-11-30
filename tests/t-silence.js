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
  window.__SIL = { chaine: 'ok', flux: 'ok', tel: 'ok', calls: [], listeners: [], dels: [], step: 120, mk };
  window.__TIFA_FAKE_NATIVE = { Silence: {
    chaine(a) {
      __SIL.calls.push(['chaine', a && a.page]); if (__SIL.chaine !== 'ok') return Promise.reject(new Error('hors ligne'));
      const p = (a && a.page) || 1, s = (p - 1) * 20, e = Math.min(30, s + 20), v = []; for (let i = s; i < e; i++) v.push(mk(i));
      return Promise.resolve({ videos: v, suite: e < 30 ? p + 1 : null });
    },
    flux(a) { __SIL.calls.push(['flux', a.id]); if (__SIL.flux === 'ok') return Promise.resolve({ url: 'https://media.test/flux.wav', titre: 'Titre du flux', description: 'Texte du flux', duree: 20 }); if (__SIL.flux === 'mort') return Promise.resolve({ url: 'https://media.test/mort.wav', titre: 'x', description: '', duree: 20 }); return Promise.reject(new Error('flux en échec')); },
    telecharger(a) {
      __SIL.calls.push(['telecharger', a.id]);
      return new Promise((res, rej) => {
        let p = 0; const iv = setInterval(() => { p += 25; __SIL.listeners.forEach((f) => f({ id: a.id, pourcent: p })); if (p >= 100) { clearInterval(iv); if (__SIL.tel === 'ok') res({ chemin: 'https://media.test/dl-' + a.id + '.wav', taille: 5242880 }); else rej(new Error('échec')); } }, __SIL.step);
      });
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
      const u = rq.url();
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
  const newNet = () => ({ rss: 'ok', rssHits: 0, frames: [], media: [], mediaMort: false });
  const mk = async (dev, o) => {
    o = o || {};
    const p = await L.newPage(browser, base, dev || PIX, o.native === false ? {} : { beforeLoad: FAKE });
    await L.skipOnboarding(p);
    if (o.scale && o.scale !== 1) await p.evaluate((s) => { T.store.s.settings.scale = s; T.applyDisplay(); }, o.scale);
    p.net = newNet(); await wire(p, p.net);
    return p;
  };
  const go = async (p, h, ms) => { await p.evaluate((h) => { location.hash = h; }, h); await L.sleep(ms || 350); };
  const view = (p) => p.evaluate(() => document.getElementById('view').innerText);
  const S = (p) => p.evaluate(() => JSON.parse(JSON.stringify(T.store.s.silence || {})));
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
  L.check('silence : version 1.6.0, code 11, liste de changements en français', await (async () => { const cfg = fs.readFileSync(path.join(L.WWW, 'js', 'config.js'), 'utf8'), ch = JSON.parse(fs.readFileSync(path.join(L.WWW, '..', 'update', 'changes.json'), 'utf8')); return /VERSION_WEB: '1\.6\.0'/.test(cfg) && /VERSION_CODE: 11,/.test(cfg) && ch.changes.length >= 4 && ch.changes.some((c) => /Silence, ça pousse/.test(c)); })());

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
  L.check('section : 5 grands boutons dans le bon ordre, vers les bonnes pages', JSON.stringify(home.links) === JSON.stringify(['Les vidéos>#/silence/videos', 'Mes enregistrements>#/silence/mes', 'Revoir les émissions>#/silence/revoir', 'L\'émission>#/silence/emission', 'Liens officiels>#/silence/liens']), home.links.join(' | '));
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
  L.check('plantes : « Tomates » dans le titre -> fiche de la tomate proposée', await p.evaluate(() => { const c = document.getElementById('sl-plantes'); return /citées dans le titre/.test(c.innerText) && !!c.querySelector('a[href="#/plante/tomate"]'); }));
  L.check('description : repliée au départ, dépliable', await p.evaluate(() => { const d = document.querySelector('#sl-desc details'); if (!d || d.open) return false; d.open = true; return /Seconde ligne/.test(d.innerText); }));
  await clickText(p, 'Ajouter à mes favoris'); s = await S(p);
  L.check('favoris : ajout', s.fav.length === 1 && s.fav[0] === V0 && (await view(p)).indexOf('Retirer des favoris') >= 0);
  /* liste */
  await clickText(p, 'Ranger dans une liste…', 350);
  L.check('liste : la fenêtre propose de créer une liste', await p.evaluate(() => !!document.getElementById('sl-newl') && /pas encore de liste/.test(document.querySelector('.modal-body').innerText)));
  await p.type('#sl-newl', 'À faire au printemps'); await click(p, '[data-act="slnewl"]', 300);
  L.check('liste : créée et vidéo rangée dedans', await p.evaluate((id) => { const l = (T.store.s.silence.listes || [])[0]; return !!l && l.nom === 'À faire au printemps' && l.ids[0] === id && !!document.querySelector('.modal .chip.on'); }, V0));
  await click(p, '.modal .chip.on', 250);
  L.check('liste : retirer la vidéo en retouchant la liste', (await S(p)).listes[0].ids.length === 0);
  await click(p, '.modal .chip', 250); await modalBtn(p, 'Fermer');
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
  L.check('téléphone : nombre de vidéos et taille totale (5 Mo)', /2 vidéos/.test(t) && /5 Mo au total/.test(t) && /3 Mo/.test(t) && /2 Mo/.test(t), t.slice(0, 300));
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
  const rev = await p.evaluate(() => Array.from(document.querySelectorAll('#view a.btn')).map((a) => a.textContent.trim() + ' > ' + a.href));
  L.check('revoir : boutons France.tv et Lumni', rev.some((x) => x === 'Revoir les émissions sur France.tv > https://www.france.tv/france-5/silence-ca-pousse/') && rev.some((x) => /^Version pour les enfants sur Lumni > https:\/\/www\.lumni\.fr\//.test(x)), rev.join(' | '));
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
  L.check('liens : hors connexion, le lien ne s\'ouvre pas et un message l\'explique', prevented && /Il faut internet/.test(await p.evaluate(() => document.getElementById('toast').textContent)));
  /* aide de Feuille et bouton « ? » */
  const helps = await p.evaluate(() => { const T2 = T.feuille; return ['/silence', '/silence/videos', '/silence/v/abcdefghijk', '/silence/mes', '/silence/mes/listes', '/silence/mes/liste/x', '/silence/revoir', '/silence/emission', '/silence/liens'].map((x) => { const k = T2.routeKey(x); return [x, k, T2.helpFor(k).length]; }); });
  L.check('aide Feuille : un texte propre pour chaque page de la section', helps.every((h) => /^silence/.test(h[1]) && h[2] > 80) && new Set(helps.map((h) => h[1])).size === 7, JSON.stringify(helps));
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
};
