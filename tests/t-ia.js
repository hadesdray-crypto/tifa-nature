/* Domaine : « Brancher l'IA » (Gemini, Agnès) - services simulés - et photo de gui réelle sur la page « Plante malade ». */
const fs = require('fs'), path = require('path');
module.exports = async function ({ L, browser, base }) {
  const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, st = { voit: true, mode: 'ok', corps: [], refusImage: false }, GK = 'AIzaSyTESTTESTTESTTEST1234567890', AK = 'sk-testagnes1234567890abcd';
  const GUI = { plante: 'Gui', latin: 'Viscum album', noms: ['gui blanc'], certitude: 'forte', indices: 'Feuilles par deux et baies blanches.', autres: [{ plante: 'Buis', latin: 'Buxus sempervirens' }], etat: 'saine', constat: 'Rameau vert avec baies blanches.', cause: '', famille: '', gestes: [], verifier: [] };
  const MAL = Object.assign({}, GUI, { plante: 'Rosier', latin: 'Rosa', etat: 'malade', cause: 'Oïdium (champignon)', gestes: ['Coupez les feuilles atteintes.'], verifier: ['Poudre blanche ?'] });
  let rep = GUI;
  async function mk(dev, scale) {
    const p = await L.newPage(browser, base, dev); await L.skipOnboarding(p);
    if (scale) await p.evaluate((s) => { T.store.s.settings.scale = s; T.applyDisplay(); }, scale);
    await p.setRequestInterception(true);
    p.on('request', (r) => {
      const u = r.url(), h = r.headers(); if (u.startsWith(base) || /^(data|blob):/.test(u)) return r.continue();
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: H });
      const j = (o, s) => r.respond({ status: s || 200, contentType: 'application/json', headers: H, body: JSON.stringify(o) }), G = /googleapis/.test(u), A = /agnes-ai/.test(u);
      if (!G && !A) return j({});
      if ((G && h['x-goog-api-key'] !== GK) || (A && h.authorization !== 'Bearer ' + AK)) return j({ error: { message: 'Invalid token' } }, 401);
      if (st.mode === '429') return j({ error: { message: 'quota' } }, 429);
      if (/models(\?|$)/.test(u)) return j(G ? { models: [{ name: 'models/gemini-flash-latest', supportedGenerationMethods: ['generateContent'] }] } : { data: [{ id: 'agnes-2.5-flash' }, { id: 'agnes-image-2.5-flash' }] });
      const b = r.postData(); st.corps.push(b); if (A && st.refusImage && /image_url/.test(b)) return j({ error: { message: 'image_url must be public' } }, 400);
      const o = /Quelle forme/.test(b) ? { forme: 'cercle', couleur: 'rouge' } : (/Quelle plante appelle/.test(b) ? { plante: 'Gui', latin: 'Viscum album', noms: [] } : rep), t = '```json\n' + JSON.stringify(o) + '\n```';
      j(G ? { candidates: [{ content: { parts: [{ text: t }] } }] } : { choices: [{ message: { content: t } }] });
    });
    return p;
  }
  const txt = (p) => p.evaluate(() => document.getElementById('view').innerText), go = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await L.sleep(250); };
  if (!fs.existsSync(path.join(__dirname, 'gui.jpg'))) { console.log('      (photo gui.jpg absente : domaine passé)'); return; }
  const url = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'gui.jpg')).toString('base64');
  const photo = async (p, w) => { await p.evaluate((u) => { T.native.photo = () => Promise.resolve(u); document.querySelector('[data-act="photoget"]').click(); }, url); await L.sleep(500); await p.waitForFunction(w, { timeout: 90000 }); await L.sleep(500); };
  const p = await mk('Pixel 8 (Android 14)'); let t;
  await go(p, '#/maladie'); await photo(p, 'T.diag.vu&&T.diag.vu!=="encours"'); t = await txt(p);
  L.check('gui, sans IA : la plante est vue, plus jamais « Je ne vois pas de plante »', !/Je ne vois pas de plante/.test(t) && /Quelle est cette plante|Plante reconnue/.test(t), t.slice(0, 500));
  L.check('gui, sans IA : l\'application propose de brancher l\'IA', /Brancher l'IA/.test(t) && st.corps.length === 0);
  await go(p, '#/reglages'); L.check('réglages : « Brancher l\'IA » tout en haut', (await p.evaluate(() => document.querySelector('#view .card h2').innerText)) === 'Brancher l\'IA');
  await go(p, '#/ia'); const br = async (v) => { await p.$eval('#ia-cle', (e, v) => { e.value = v; }, v); await p.click('[data-act="iavalider"]'); await L.sleep(900); };
  await br('abc'); L.check('clé trop courte : message', /incomplète/.test(await txt(p)));
  await br('mauvaise-cle-1234567890'); L.check('mauvaise clé : refusée clairement, rien enregistré', /pas acceptée/.test(await txt(p)) && !(await p.evaluate(() => T.ia.active())));
  st.mode = '429'; await br(GK); L.check('quota atteint : dit clairement', /demandes gratuites est atteint/.test(await txt(p))); st.mode = 'ok';
  await p.click('[data-act="iachoix"][data-val="agnes"]'); await L.sleep(200); st.refusImage = true; await br(AK);
  L.check('Agnès refuse la photo du téléphone : dit clairement, Gemini proposée', /refuse de lire une photo/.test(await txt(p)) && /Gemini/.test(await txt(p)) && !(await p.evaluate(() => T.ia.active())), (await txt(p)).slice(-600));
  st.refusImage = false; await br(AK); L.check('Agnès branchée quand elle lit les photos', /Agnès est branchée/.test(await txt(p)));
  await br(GK); L.check('Gemini branchée en plus', /Gemini et Agnès sont branchées/.test(await txt(p)), (await txt(p)).slice(0, 400));
  await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.__TIFA_STARTED===true'); await L.sleep(400); L.check('toujours branchée après redémarrage', await p.evaluate(() => T.ia.branchees().length === 2));
  st.corps = []; await go(p, '#/photo'); await photo(p, 'T.ident.etat==="fini"&&T.ident.iaEtat==="fait"'); t = await txt(p);
  L.check('photo : l\'IA répond toute seule, fiche du gui proposée', /Reconnue par Gemini/.test(t) && /Gui/.test(t) && (await p.evaluate(() => /viscum/.test(document.querySelector('.piste a.primary').getAttribute('href')))), t.slice(0, 500));
  L.check('photo : la clé n\'est jamais dans l\'adresse ni le texte envoyé', st.corps.every((c) => c.indexOf(GK) < 0));
  rep = MAL; await go(p, '#/maladie'); await photo(p, 'T.diag.iaEtat==="fait"&&T.diag.vu!=="encours"'); t = await txt(p);
  L.check('maladie : l\'IA nomme le problème, relié à la fiche', /Oïdium/.test(t) && await p.evaluate(() => !!document.querySelector('a[href="#/maladie/oidium"]')) && /Coupez les feuilles/.test(t), t.slice(0, 600));
  L.check('maladie : la plante est choisie toute seule', await p.evaluate(() => !!T.diag.plantId));
  rep = '<img src=x onerror=alert(1)>'; await p.evaluate(() => { T.act.diaia(); }); await L.sleep(1200); L.check('réponse bizarre de l\'IA : aucun plantage', !/undefined|\[object/.test(await txt(p))); rep = GUI;
  await go(p, '#/trouver'); await p.type('#q', 'boulagui'); await L.sleep(4500); t = await txt(p); L.check('nom introuvable : l\'IA donne la plante', /Viscum album/.test(t), t.slice(0, 400));
  for (const [d, s] of [['Samsung Z Fold (plié, Android 14)', 2], ['Samsung Galaxy S24 (Android 15)', 1]]) { const o = await mk(d, s); await go(o, '#/ia'); let v = await L.overflow(o); await go(o, '#/maladie'); await photo(o, 'T.diag.vu&&T.diag.vu!=="encours"'); v = v.concat(await L.overflow(o)); L.check('pages IA et malade sans débordement : ' + d, v.length === 0, v.join('|')); if (process.env.IMG && s === 1) { await o.evaluate(() => document.getElementById('dvu').scrollIntoView()); await o.screenshot({ path: process.env.IMG + '/m1.png' }); await go(o, '#/ia'); await o.screenshot({ path: process.env.IMG + '/m2.png' }); } await o.close(); }
  L.check('0 erreur JavaScript', p.errors.filter((e) => !/script-src|Failed to load/.test(e)).length === 0, p.errors.slice(0, 3).join(' | ')); await p.close();
};
