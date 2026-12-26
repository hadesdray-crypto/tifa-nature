/* Orchestrateur : exécute les domaines dans l'ordre demandé. Usage : node run-all.js [domaine...] */
const L = require('./lib');
const STEPS = [
  ['(c) tactile', './t-display', 'tactile'],
  ['(d) voix', './t-voice', null],
  ['(e) affichages', './t-display', 'affichages'],
  ['(f) modes', './t-display', 'modes'],
  ['(g) recherches', './t-search', null],
  ['(h) parcours', './t-flows', null],
  ['(h) jardin et carnet', './t-jardin', null],
  ['(h) dossier', './t-dossier', null],
  ['(h) planning région assistant', './t-planning', null],
  ['(h) calculs météo', './t-calculs', null],
  ['(h) feuille', './t-feuille', null],
  ['(h) gestes', './t-gestes', null],
  ['(h) musique', './t-musique', null],
  ['(h) labo', './t-labo', null],
  ['(h) engrais', './t-engrais', null],
  ['(h) insectes', './t-insectes', null],
  ['(h) assiette', './t-assiette', null],
  ['(h) connexion', './t-net', null],
  ['(h) silence', './t-silence', null],
  ['(i) toxicité', './t-toxicite', null],
  ['(j) reconnaissance précise', './t-precise', null],
  ['(m) intelligence', './t-ia', null],
  ['(n) parler', './t-parler', null],
  ['(o) catalogue', './t-catalogue', null],
  ['(l) plantes', './t-reco', null],
  ['(k) signalements', './t-signaler', null],
  ['(h) hasard et endurance', './t-stress', null],
  ['(h) mise à jour', './t-update', null],
];
(async () => {
  const only = process.argv.slice(2);
  const s = await L.serve(L.WWW, 0), base = 'http://127.0.0.1:' + s.port, browser = await L.launch();
  for (const [name, mod, part] of STEPS) {
    if (only.length && !only.some((o) => name.includes(o))) continue;
    console.log('\n== ' + name);
    const before = L.results.filter((r) => !r.ok).length;
    try { await require(mod)({ L, browser, base, part }); } catch (e) { L.check(name + " : exécution", false, e.stack.split("\n").slice(0,3).join(" | ")); }
    console.log('   -> ' + (L.results.filter((r) => !r.ok).length === before ? 'DOMAINE OK' : 'DOMAINE EN ECHEC'));
  }
  const bad = L.results.filter((r) => !r.ok);
  console.log('\nTotal : ' + L.results.length + ' contrôles, ' + bad.length + ' échec(s)');
  await browser.close(); s.close(); process.exit(bad.length ? 1 : 0);
})();
