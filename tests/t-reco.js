/* Domaine : reconnaissance par photo sur le téléphone + recherche par nom (application puis internet simulé). */
const fs = require('fs'), path = require('path');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
module.exports = async function ({ L, browser, base }) {
  const net = { mode: 'ok', calls: [] }, H = { 'Access-Control-Allow-Origin': '*' };
  async function mk(dev, scale) {
    const p = await L.newPage(browser, base, dev); await L.skipOnboarding(p);
    if (scale) await p.evaluate((s) => { T.store.s.settings.scale = s; T.applyDisplay(); }, scale);
    await p.setRequestInterception(true);
    p.on('request', (r) => {
      const u = r.url(); if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
      net.calls.push(decodeURIComponent(u)); if (net.mode === 'down') return r.abort('internetdisconnected');
      const j = (o) => r.respond({ status: 200, contentType: 'application/json', headers: H, body: JSON.stringify(o) }), q = decodeURIComponent(u);
      if (/upload\.wikimedia|exemple\.org/.test(u)) return r.respond({ status: 200, contentType: 'image/png', headers: H, body: PNG });
      if (/wikipedia/.test(u)) {
        if (/zzqqxx/i.test(q)) return j({ batchcomplete: true });
        if (/titles=/.test(q)) return j({ query: { pages: [{ pageid: 9, title: 'Plante test', description: 'espèce de plantes', extract: 'Une plante.', thumbnail: { source: 'https://exemple.org/a.png' }, pageprops: { wikibase_item: 'Q9' }, fullurl: 'https://fr.wikipedia.org/wiki/T' }] } });
        return j({ query: { pages: [{ pageid: 1, index: 2, title: 'Bobinette à fleurs', description: 'espèce de plantes', extract: 'La bobinette (Bobinetta florida) est une plante.', thumbnail: { source: 'https://exemple.org/a.png' }, pageprops: { wikibase_item: 'Q1' }, fullurl: 'https://fr.wikipedia.org/wiki/B' }, { pageid: 2, index: 1, title: 'Bobinette (film)', description: 'film', extract: 'Film.', pageprops: { wikibase_item: 'Q2' } }] } });
      }
      if (/wbsearchentities/.test(q)) return j({ search: [] });
      if (/wikidata/.test(u)) { const s = (v) => ({ mainsnak: { datavalue: { value: v } } }); return j({ entities: { Q1: { claims: { P225: [s('Bobinetta florida')], P1843: [s({ language: 'fr', text: 'herbe à bobines' })] }, labels: { fr: { value: 'bobinette' } }, aliases: {} }, Q9: { claims: { P225: [s('Testus plantus')] }, labels: {}, aliases: {} } } }); }
      r.respond({ status: 404, headers: H, body: '{}' });
    });
    return p;
  }
  const txt = (p) => p.evaluate(() => document.getElementById('view').innerText), go = async (p, h) => { await p.evaluate((x) => { location.hash = x; }, h); await L.sleep(250); };
  const photo = async (p, url) => { await p.evaluate((u) => { T.native.photo = () => Promise.resolve(u); document.querySelector('[data-act="photoget"]').click(); }, url); await p.waitForFunction('T.ident.etat==="fini"||T.ident.etat==="erreur"', { timeout: 60000 }); await L.sleep(700); };
  const p = await mk('Pixel 8 (Android 14)');
  /* --- noms --- */
  const top = (q) => p.evaluate((q) => { const r = T.search.toutes(q, {}); return r.slice(0, 4).map((x) => x.p.latin + (x.exact ? ' =' : '')); }, q);
  for (const [q, want] of [['misère', /Tradescantia/], ['lierre du diable', /Epipremnum/], ['langue de belle-mère', /trifasciata/], ['oiseau de paradis', /Strelitzia/], ['ortensia', /Hydrangea/], ['filodendron', /Philodendron/], ['crisantème', /Chrysanthemum/], ['plante à monnaie chinoise', /Pilea/], ['la fleur de porcelaine', /Hoya/], ['gueule de loup', /Antirrhinum/], ['muguet', /Convallaria/], ['lilas', /Syringa/], ['palmier', /./], ['laurier rose', /Nerium/], ['Laurier-Rose', /Nerium/], ['olivier', /Olea/], ['bougainvilier', /Bougainvillea/], ['poinsetia', /pulcherrima/], ['caoutchouc', /elastica|benjamina/], ['zz plante', /Zamioculcas/], ['ficus lyrata', /Ficus lyrata/], ['Salvia rosmarinus', /rosmarinus/], ['arum', /Zantedeschia/], ['rhodo', /Rhododendron/], ['amarilis', /Hippeastrum|Amaryllis/], ['orchidée', /Phalaenopsis/], ['chou fleur', /Brassica/], ['photinia', /Photinia/], ['yuka', /Yucca/], ['anturium', /Anthurium/], ['bambou', /Phyllostachys|Dracaena/], ['pissenlit', /Taraxacum/], ['tomate', /lycopersicum/]]) {
    const r = await top(q); L.check('nom « ' + q + ' » -> ' + r[0], r.length && want.test(r.slice(0, 2).join()), JSON.stringify(r));
  }
  const bad = await p.evaluate(() => { const b = []; T.catalogue.liste.forEach((e) => { e.noms.concat([e.latin]).forEach((n) => { const r = T.search.toutes(n, {}), f = T.catalogue.plante(e); if (!r.slice(0, 8).some((x) => x.p.id === f.id)) b.push(n + ' (' + e.latin + ')'); }); }); return { n: T.catalogue.liste.length, b }; });
  L.check('chacun des noms du catalogue (' + bad.n + ' plantes) retrouve sa plante', bad.b.length === 0, bad.b.length + ' : ' + bad.b.slice(0, 12).join(', '));
  const own = await p.evaluate(() => { const b = []; T.D.plantes.forEach((q) => [q.nom].concat(q.synonymes || []).forEach((n) => { if (!T.search.toutes(n, {}).slice(0, 8).some((x) => x.p.id === q.id)) b.push(n + ' (' + q.id + ')'); })); return b; });
  L.check('chacun des noms des 160 fiches retrouve sa fiche', own.length === 0, own.length + ' : ' + own.slice(0, 12).join(', '));
  const f = await p.evaluate(() => { const b = []; T.catalogue.liste.forEach((e) => { const q = T.catalogue.plante(e); location.hash; let h = ''; try { const r = T.routes.find((x) => x.re.test('/plante/' + q.id)); h = r.fn(r.re.exec('/plante/' + q.id)).html; } catch (x) { h = 'undefined ' + x.message; } if (/undefined|NaN|\[object|n'existe pas/.test(h) || !(q.problemes || []).every(T.maladie)) b.push(e.latin); }); return b; });
  L.check('toutes les fiches du catalogue s\'ouvrent, avec des maladies valides', f.length === 0, f.slice(0, 8).join(', '));
  /* --- internet automatique --- */
  await go(p, '#/trouver'); net.calls = [];
  await p.type('#q', 'tomate'); await L.sleep(1500);
  L.check('nom connu : pas de recherche internet inutile, c\'est dit', net.calls.length === 0 && /Pas nécessaire/.test(await txt(p)) && /Nom trouvé/.test(await txt(p)));
  await p.$eval('#q', (e) => { e.value = ''; }); await p.type('#q', 'bobinette'); await L.sleep(300);
  L.check('nom inconnu : l\'écran annonce les deux recherches', /Recherche dans l'application/.test(await txt(p)) && /Recherche sur internet/.test(await txt(p)));
  await L.sleep(1600); let t = await txt(p);
  L.check('nom inconnu : trouvé tout seul sur internet, film écarté', /Trouvées sur internet/i.test(t) && /Bobinetta florida/.test(t) && !/film/i.test(t) && /herbe à bobines/i.test(t), t.slice(0, 300));
  L.check('recherche : aucun débordement', (await L.overflow(p)).length === 0, (await L.overflow(p)).join('|'));
  await p.click('[data-act="webouvre"]'); await L.sleep(700); t = await txt(p);
  L.check('plante d\'internet : fiche ouverte', /Bobinetta florida/.test(t) && !/undefined|NaN/.test(t), t.slice(0, 200));
  await p.evaluate(() => T.act.addpot({ getAttribute: () => T.plante('web-bobinetta-florida').id })); await L.sleep(200); await p.evaluate(() => [...document.querySelectorAll('.modal-foot .btn')].pop().click()); await L.sleep(300);
  await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.__TIFA_STARTED===true'); await L.sleep(400); await go(p, '#/pots');
  L.check('plante d\'internet : gardée dans Mes pots après redémarrage', /bobinette/i.test(await txt(p)));
  await go(p, '#/trouver'); await p.$eval('#q', (e) => { e.value = ''; }); await p.type('#q', 'zzqqxx'); await L.sleep(1900);
  L.check('introuvable partout : c\'est dit clairement', /Rien trouvé sur internet non plus/.test(await txt(p)), (await txt(p)).slice(0, 300));
  net.mode = 'down'; await p.$eval('#q', (e) => { e.value = ''; }); await p.type('#q', 'truczarbi'); await L.sleep(4200);
  L.check('internet en panne : c\'est dit, bouton Réessayer', /Internet n'a pas répondu/.test(await txt(p)) && /Réessayer sur internet/.test(await txt(p)), (await txt(p)).slice(0, 300)); net.mode = 'ok';
  await p.evaluate(() => { T.store.s.settings.horsLigne = true; T.net.update(); T.render(); }); await L.sleep(300);
  L.check('mode hors connexion : c\'est dit', /mode hors connexion/.test(await txt(p))); await p.evaluate(() => { T.store.s.settings.horsLigne = false; T.net.update(); });
  /* --- photo --- */
  const dir = process.env.PHOTOS || path.join(__dirname, 'photos'), ph = fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => /\.jpe?g$/i.test(x)).sort() : [];
  let n = 0, un = 0, trois = 0, ms = 0;
  for (const x of ph) {
    await go(p, '#/photo'); await p.evaluate(() => T.act.identreset()); const t0 = Date.now();
    await photo(p, 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, x)).toString('base64')); ms += Date.now() - t0;
    const w = x.slice(3).replace(/\.jpe?g$/i, '').replace(/_/g, ' ');
    const r = await p.evaluate((w) => { const l = T.reco.classer(T.ident.lectures, ''), id = (a) => T.catalogue.plante(T.catalogue.trouver(a)).id; return { l: l.slice(0, 4).map((a) => a.latin + ' ' + a.score.toFixed(2)), k: l.findIndex((a) => id(a.latin) === id(w)), niv: T.reco.niveau(l) }; }, w);
    n++; if (r.k === 0) un++; if (r.k >= 0 && r.k < 4) trois++; console.log('      ' + w + ' | ' + r.niv + ' | rang ' + (r.k + 1) + ' | ' + r.l.join(', '));
  }
  if (n) {
    L.check('photos réelles : ' + un + '/' + n + ' en premier, ' + trois + '/' + n + ' dans les 4 premières, ' + Math.round(ms / n) + ' ms par photo', un / n >= 0.6 && trois / n >= 0.75);
    t = await txt(p); L.check('écran photo : étapes, comparaison, boutons', /Lecture de la photo/.test(t) && /C'est elle/.test(t) && /Ce n'est pas elle/.test(t) && !/undefined|NaN/.test(t), t.slice(0, 300));
    const a = await p.evaluate(() => document.querySelector('.piste h3').innerText); await p.click('[data-act="inon"]'); await L.sleep(400);
    L.check('« Ce n\'est pas elle » passe à la suivante', a !== await p.evaluate(() => (document.querySelector('.piste h3') || {}).innerText));
    await p.evaluate(() => document.querySelector('[data-act="iplus"]').click()); await p.waitForFunction('T.ident.lectures.length===2', { timeout: 60000 }); L.check('deuxième photo ajoutée et combinée', true);
    for (const [d, s] of [['Samsung Z Fold (plié, Android 14)', 2], ['Samsung Tab A9 tablette (Android 14)', 1], ['Samsung Galaxy S24 (Android 15)', 1]]) {
      const o = await mk(d, s); await go(o, '#/photo'); await photo(o, 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, ph[0])).toString('base64'));
      const v = await L.overflow(o); L.check('écran photo sans débordement : ' + d + ' texte x' + s, v.length === 0, v.join('|')); if (process.env.IMG && s === 1) await o.screenshot({ path: process.env.IMG + '/photo-' + d.slice(8, 14).trim() + '.png', fullPage: false });
      await go(o, '#/plante/cat-strelitzia-reginae'); await L.sleep(500); const v2 = await L.overflow(o); L.check('fiche catalogue sans débordement : ' + d, v2.length === 0, v2.join('|')); await o.close();
    }
  }
  await go(p, '#/photo'); await p.evaluate(() => T.act.identreset()); await L.sleep(200);
  await p.evaluate(() => document.querySelector('[data-act="gset"][data-key="cat"][data-val="fleur"]').click()); await L.sleep(200); t = await txt(p);
  L.check('mode guidé : plus jamais une longue liste', /Encore \d+ plantes possibles/.test(t) && (await p.evaluate(() => document.querySelectorAll('.item').length)) <= 15);
  L.check('0 erreur JavaScript', p.errors.filter((e) => !/script-src|Failed to load/.test(e)).length === 0, p.errors.slice(0, 3).join(' | '));
  await p.close();
};
