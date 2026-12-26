/* Tifa Nature - rassemble ce que disent le modèle et la lecture des couleurs en une seule réponse honnête. */
(function () {
  'use strict';
  var T = window.T, V = T.verdict = {};
  /* classe du modèle -> [plante, fiche]. fiche '' = feuille sans maladie */
  var C = {
    'Apple___Apple_scab': ['pommier', 'tavelure'], 'Apple___Black_rot': ['pommier', 'black-rot-pommier'], 'Apple___Cedar_apple_rust': ['pommier', 'rouille'], 'Apple___healthy': ['pommier', ''],
    'Blueberry___healthy': ['myrtillier', ''], 'Cherry_(including_sour)___Powdery_mildew': ['cerisier', 'oidium'], 'Cherry_(including_sour)___healthy': ['cerisier', ''],
    'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot': ['maïs', 'taches-mais'], 'Corn_(maize)___Common_rust_': ['maïs', 'rouille'], 'Corn_(maize)___Northern_Leaf_Blight': ['maïs', 'taches-mais'], 'Corn_(maize)___healthy': ['maïs', ''],
    'Grape___Black_rot': ['vigne', 'black-rot-vigne'], 'Grape___Esca_(Black_Measles)': ['vigne', 'esca-vigne'], 'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)': ['vigne', 'taches-feuilles-vigne'], 'Grape___healthy': ['vigne', ''],
    'Orange___Haunglongbing_(Citrus_greening)': ['agrume', 'huanglongbing'], 'Peach___Bacterial_spot': ['pêcher', 'bacteriose-taches'], 'Peach___healthy': ['pêcher', ''],
    'Pepper,_bell___Bacterial_spot': ['poivron', 'bacteriose-taches'], 'Pepper,_bell___healthy': ['poivron', ''],
    'Potato___Early_blight': ['pomme de terre', 'alternariose'], 'Potato___Late_blight': ['pomme de terre', 'mildiou'], 'Potato___healthy': ['pomme de terre', ''],
    'Raspberry___healthy': ['framboisier', ''], 'Soybean___healthy': ['soja', ''], 'Squash___Powdery_mildew': ['courgette ou courge', 'oidium'],
    'Strawberry___Leaf_scorch': ['fraisier', 'tache-pourpre-fraisier'], 'Strawberry___healthy': ['fraisier', ''],
    'Tomato___Bacterial_spot': ['tomate', 'bacteriose-taches'], 'Tomato___Early_blight': ['tomate', 'alternariose'], 'Tomato___Late_blight': ['tomate', 'mildiou'], 'Tomato___Leaf_Mold': ['tomate', 'cladosporiose-tomate'],
    'Tomato___Septoria_leaf_spot': ['tomate', 'septoriose-tomate'], 'Tomato___Spider_mites Two-spotted_spider_mite': ['tomate', 'acariens-araignees-rouges'], 'Tomato___Target_Spot': ['tomate', 'corynesporiose'],
    'Tomato___Tomato_Yellow_Leaf_Curl_Virus': ['tomate', 'virus-feuilles-cuillere'], 'Tomato___Tomato_mosaic_virus': ['tomate', 'virus-mosaique'], 'Tomato___healthy': ['tomate', '']
  };
  /* plante choisie dans l'appli -> plante du modèle (seulement celles où il connaît plusieurs états) */
  var CHOIX = { tomate: 'tomate', 'tomate-cerise': 'tomate', poivron: 'poivron', piment: 'poivron', 'pomme-de-terre': 'pomme de terre', fraisier: 'fraisier', 'pommier-colonnaire': 'pommier' };
  V.plante = function (id) { return CHOIX[id] || ''; };
  V.SEUILS = { sur: 0.9, probable: 0.6, possible: 0.3 };
  /* meilleure réponse du modèle, ou null s'il ne peut pas juger */
  V.modele = function (m, plantId) {
    if (!m || !m.p) return null;
    var choisie = V.plante(plantId), tot = 0, sommes = {}, rien = 0;
    if (plantId && !choisie) return null;          /* plante que le modèle ne connaît pas */
    m.classes.forEach(function (nom, i) {
      var c = C[nom]; if (!c) { rien += m.p[i]; return; }
      if (choisie && c[0] !== choisie) return;
      var k = c[1] || 'saine'; tot += m.p[i];
      if (!sommes[k]) sommes[k] = { id: k, p: 0, meilleur: 0, plante: '' };
      sommes[k].p += m.p[i]; if (m.p[i] > sommes[k].meilleur) { sommes[k].meilleur = m.p[i]; sommes[k].plante = c[0]; }
    });
    var l = Object.keys(sommes).map(function (k) { return sommes[k]; });
    if (!l.length || tot < 0.05) return null;
    if (choisie) l.forEach(function (x) { x.p = x.p / (tot + rien); });
    l.sort(function (a, b) { return b.p - a.p; });
    var best = l[0];
    /* le modèle n'a vu que des feuilles d'agrumes malades : il ne peut pas distinguer une feuille saine */
    if (best.id === 'huanglongbing') return null;
    best.autre = l[1] && l[1].p > 0.12 && l[1].id !== 'saine' ? l[1].id : '';
    return best;
  };
  V.sansPlante = function (v) {
    var m = v.modele, i = m && m.p ? m.classes.indexOf('rien') : -1, r = i >= 0 ? m.p[i] : 0;
    return v.feuille ? r > 0.9 : (i >= 0 ? r > 0.5 : true);
  };
  /* v : { feuille, signes, modele } -> { type: 'rien' | 'maladie' | 'saine' | 'couleur' | 'doute', id, niveau, plante, autre } */
  V.juger = function (v, plantId, couleurs) {
    if (V.sansPlante(v)) return { type: 'rien' };
    /* aucune feuille repérée par les couleurs et modèle hésitant : on ne devine pas */
    var sur = !v.feuille && v.modele ? V.modele(v.modele, plantId) : null;
    if (!v.feuille && v.modele && !plantId && (!sur || sur.p < V.SEUILS.probable)) return { type: 'rien' };
    var b = V.modele(v.modele, plantId), S = V.SEUILS, abime = (v.signes || []).reduce(function (s, g) { return s + (g.part || 0); }, 0);
    function niveau(p) { return p >= S.sur ? 'très probable' : (p >= S.probable ? 'probable' : 'possible'); }
    /* sans plante choisie, ce peut être une plante que le modèle n'a jamais vue : jamais « très probable » */
    function reponse(x, niv) { if (!plantId && niv === 'très probable') niv = 'probable'; return { type: x.id === 'saine' ? 'saine' : 'maladie', id: x.id, niveau: niv, plante: x.plante, autre: x.autre }; }
    if (b && b.p >= S.probable) {
      var n = niveau(b.p);
      /* jamais « très probable » quand les couleurs disent autre chose, ou pour une plante vue malade d'une seule façon */
      if (b.id === 'saine' && abime > 0.08) n = 'possible';
      if (b.plante === 'courgette ou courge' && !(v.signes || []).some(function (g) { return g.s === 'f_poudre_blanche'; })) n = 'possible';
      return reponse(b, n);
    }
    /* mesuré : même peu sûr, le modèle tombe bien plus souvent juste que les couleurs seules */
    if (b && b.p >= S.possible) return reponse(b, b.id === 'saine' && abime > 0.08 ? 'possible' : niveau(b.p));
    if (couleurs && (v.signes || []).length) return { type: 'couleur', id: couleurs, niveau: 'possible' };
    return { type: (v.signes || []).length ? 'couleur' : 'doute', id: couleurs || '', niveau: 'possible' };
  };
})();
