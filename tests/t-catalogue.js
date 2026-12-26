/* Domaine : le grand catalogue - une fiche complète et cohérente pour chaque plante, et les niveaux de certitude. */
module.exports = async function ({ L, browser, base }) {
  const p = await L.newPage(browser, base, 'Pixel 8 (Android 14)'); await L.skipOnboarding(p);
  const r = await p.evaluate(() => {
    const C = T.catalogue, vus = {}, sans = [], trou = [], tox = [], html = [];
    const l = T.D.plantes.concat(C.liste.filter((x) => x.noms.length).map((x) => C.plante(x))).filter((q) => !vus[q.id] && (vus[q.id] = 1));
    l.forEach((q) => { const f = C.detail(q); if (!f || f.length !== 23) return sans.push(q.id); const s = C.saisons(q); if (!s.every(Boolean)) trou.push(q.id + ' saisons'); if (!q.heuresSoleil || !q.arrosage.conseil || !q.rusticite || !q.sol) trou.push(q.id);
      const h = T.fichePlus[0](q); if (/undefined|null|NaN|\?<\/dd>|>\?</.test(h)) html.push(q.id); if (/[123]/.test(String(f[21]).charAt(0)) && !q.toxique.chatChien) tox.push(q.id); if (/sans danger/i.test(h)) tox.push(q.id + ' sans danger'); });
    const dans = {}; C.rayons.forEach((k) => C.rayon(k).l.forEach((q) => { dans[q.id] = 1; }));
    return { n: l.length, total: C.total, sans, trou, tox, html, hors: l.filter((q) => !dans[q.id]).map((q) => q.id), r: C.rayons.map((k) => k + ':' + C.rayon(k).l.length) };
  });
  console.log('      ' + r.r.join(' '));
  L.check('chaque plante a sa fiche complète (' + r.n + ')', !r.sans.length && r.n === r.total, r.sans.slice(0, 5) + ' ' + r.n + '/' + r.total); L.check('aucun trou : saisons, eau, lumière, froid, terre', !r.trou.length, r.trou.slice(0, 6).join(' '));
  L.check('cartes sans texte cassé', !r.html.length, r.html.slice(0, 6).join(' ')); L.check('danger : toujours signalé, jamais « sans danger »', !r.tox.length, r.tox.slice(0, 6).join(' ')); L.check('chaque plante est rangée dans un rayon', !r.hors.length, r.hors.slice(0, 8).join(' '));
  const n = await p.evaluate(() => [T.reco.niveau([{ score: .97 }, { score: .01 }], 1), T.reco.niveau([{ score: .97 }, { score: .01 }], 2), T.reco.niveau([{ score: .5 }, { score: .2 }], 3)]); L.check('« certaine » seulement avec deux photos', n.join() === 'sure,certaine,probable', n.join());
  const v = await p.evaluate(() => { const es = ['Zinnia elegans', 'Dahlia pinnata', 'Quercus robur'], q = { p: [.5, .45, .05], especes: es, ou: ['d', 'd', 'd'] }; return [T.reco.classer([q], '')[0].latin, T.reco.classer([q], '', { coul: '', taille: 'grande' })[0].latin]; }); console.log('      ' + v.join(' / '));
  for (const [d, s] of [['Samsung Z Fold (plié, Android 14)', 2], ['Samsung Galaxy S24 (Android 15)', 1]]) { const o = await L.newPage(browser, base, d); await L.skipOnboarding(o); await o.evaluate((x) => { T.store.s.settings.scale = x; T.applyDisplay(); }, s);
    for (const h of ['/catalogue', '/catalogue/maison', '/catalogue/sauvages', '/plante/cat-chlorophytum-comosum', '/plante/lavande', '/plante/cat-digitalis-purpurea']) { const t0 = Date.now(); await o.evaluate((x) => { location.hash = '#' + x; }, h); await L.sleep(350); if (/plante/.test(h)) await o.evaluate(() => T.act.foldall && document.querySelector('[data-act="foldall"]').click()); const z = await L.overflow(o); L.check('pas de débordement ' + h + ' x' + s, !z || !z.length, JSON.stringify(z).slice(0, 200)); if (s === 1) await o.screenshot({ path: '/home/claude/img/cat' + h.replace(/\//g, '_') + '.png', fullPage: false }); } await o.close(); }
  L.check('0 erreur JavaScript', p.errors.filter((e) => !/script-src|Failed to load/.test(e)).length === 0, p.errors.slice(0, 3).join(' | ')); await p.close();
};
