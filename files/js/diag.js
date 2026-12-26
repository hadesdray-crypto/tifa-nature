/* Tifa Nature - « Ma plante est malade » : photo + questions simples -> cause probable et que faire.
   La photo est analysée en ligne si le service est disponible ; le questionnaire marche toujours, même sans connexion. */
(function () {
  'use strict';
  var T = window.T, D = T.diag = { photo: null, blob: null, organ: 'leaf', plantId: '', sel: {}, parts: {}, show: false, results: null, online: null, busy: false, error: '', vu: null, marque: null, autos: [] };

  var PARTS = [['f', 'Feuilles'], ['t', 'Tiges'], ['fl', 'Fleurs'], ['fr', 'Fruits'], ['r', 'Racines et terre'], ['g', 'Toute la plante']];
  var SYMP = {
    f_jaunissent: 'Les feuilles jaunissent', f_taches_brunes: 'Taches brunes sur les feuilles', f_taches_noires: 'Taches noires sur les feuilles', f_poudre_blanche: 'Poudre blanche sur les feuilles',
    f_pustules_orange_dessous: 'Petits boutons orange sous les feuilles', f_trous: 'Feuilles trouées ou mangées', f_bords_secs: 'Bords des feuilles secs ou brûlés', f_enroulees_deformees: 'Feuilles enroulées ou déformées',
    f_collantes_miellat: 'Feuilles collantes (miellat)', f_noircies_suie: 'Dépôt noir comme de la suie', f_fanent_molles: 'Feuilles molles qui pendent', f_tombent: 'Les feuilles tombent',
    f_pales_decolorees: 'Feuilles pâles ou décolorées', f_nervures_vertes_jaune: 'Feuilles jaunes avec nervures vertes', f_toiles_fines: 'Fines toiles ou points minuscules', f_insectes_visibles: 'Petits insectes visibles',
    f_mouchetees_argentees: 'Feuilles mouchetées, argentées', f_cloque_rouge: 'Feuilles cloquées, rouges ou rosées', f_mosaique: 'Feuilles marbrées en mosaïque', f_pointes_brunes: 'Pointes des feuilles brunes',
    f_taches_jaunes_dessus_duvet_dessous: 'Taches jaunes dessus, duvet dessous', f_chenilles_visibles: 'Chenilles visibles', f_galeries_mines: 'Galeries ou traces dans la feuille',
    t_base_pourrie: 'Le pied de la plante pourrit', t_taches_sombres: 'Taches sombres sur les tiges', t_fonte_couchee: 'Jeunes plants couchés au sol', t_moisissure_grise: 'Moisissure grise sur les tiges',
    t_allongee_etiolee: 'Tiges longues, minces et pâles', t_boucliers_collants: 'Petits boucliers ou coton blanc sur les tiges', t_fourmis_presentes: 'Fourmis sur la plante',
    fl_boutons_tombent: 'Les boutons tombent avant d\'ouvrir', fl_boutons_pourrissent: 'Boutons ou fleurs qui pourrissent', fl_moisissure_grise: 'Moisissure grise sur les fleurs', fl_pas_de_fleurs: 'La plante ne fleurit pas',
    fl_fanent_vite: 'Les fleurs fanent très vite', fl_taches_petales: 'Taches sur les pétales', fl_montee_en_graine: 'La plante monte en graine trop tôt',
    fr_pourriture_pointe: 'Fruits noirs et mous au bout', fr_taches_sombres: 'Taches sombres sur les fruits', fr_eclatent: 'Les fruits éclatent', fr_pourriture_molle_anneaux: 'Fruits qui pourrissent en cercles',
    fr_trous_vers: 'Fruits percés avec des vers', fr_deformes: 'Fruits déformés',
    r_racines_brunes_molles: 'Racines brunes et molles', r_galles_renflements: 'Racines avec des boules ou renflements', r_terreau_moisi_blanc: 'Moisissure blanche sur la terre', r_moucherons_terreau: 'Petits moucherons autour du pot',
    r_sol_dur_craquele: 'Terre dure et fissurée', r_croute_blanche_sel: 'Croûte blanche sur la terre', r_mauvaise_odeur: 'Mauvaise odeur de la terre', r_vers_blancs: 'Vers blancs dans la terre', r_escargots_traces_baves: 'Traces de bave, escargots ou limaces',
    g_croissance_stoppee: 'La plante ne pousse plus', g_plante_entiere_fane: 'Toute la plante fane', g_apres_gel: 'Après une gelée', g_apres_soleil_fort: 'Après un coup de soleil fort', g_pres_chauffage_courant_air: 'Près d\'un chauffage ou d\'un courant d\'air'
  };
  var KW = { aphis: 'pucerons', myzus: 'pucerons', phytophthora: 'mildiou', plasmopara: 'mildiou', peronospora: 'mildiou', bremia: 'mildiou', erysiph: 'oidium', podosphaera: 'oidium', golovinomyces: 'oidium', oidium: 'oidium', puccinia: 'rouille', botrytis: 'botrytis', diplocarpon: 'tache-noire-rosier', marssonina: 'tache-noire-rosier', coccus: 'cochenilles', pseudococc: 'cochenilles', tetranychus: 'acariens-araignees-rouges', trialeurodes: 'aleurodes-mouches-blanches', bemisia: 'aleurodes-mouches-blanches', thrips: 'thrips', frankliniella: 'thrips', leptinotarsa: 'doryphore', arion: 'limaces-escargots', helix: 'limaces-escargots', deroceras: 'limaces-escargots', monilinia: 'moniliose', taphrina: 'cloque-pecher', cydalima: 'pyrale-buis', plasmodiophora: 'hernie-chou', pythium: 'fonte-semis', rhizoctonia: 'fonte-semis', capnodium: 'fumagine', altica: 'altise', phyllotreta: 'altise', otiorhynchus: 'vers-blancs-otiorhynque', delia: 'mouche-carotte' };

  /* Causes les plus courantes quand un seul signe est visible */
  var COURANT = {
    f_jaunissent: { 'exces-arrosage': 0.25, 'carence-azote': 0.08, 'pourriture-racines': 0.1, 'sol-tasse-asphyxie': 0.04 },
    f_taches_brunes: { 'coup-de-soleil': 0.12 }, f_poudre_blanche: { oidium: 0.3 }, f_trous: { 'limaces-escargots': 0.1, chenilles: 0.1 }
  };
  var OU = { bout: 'au bout', milieu: 'sur une partie', partout: 'sur une grande partie', taches: 'par petites zones', touche: 'à l\'endroit que vous avez touché' };
  var DIRE = { f_jaunissent: 'La feuille jaunit', f_taches_brunes: 'Des taches brunes', f_taches_noires: 'Des taches noires', f_poudre_blanche: 'Un dépôt clair, comme de la poudre' };
  /* Signes faciles à vérifier qui départagent les causes */
  var VERIF = {
    f_jaunissent: ['r_moucherons_terreau', 'r_terreau_moisi_blanc', 'r_mauvaise_odeur', 'r_sol_dur_craquele', 'f_nervures_vertes_jaune', 'g_croissance_stoppee', 'f_toiles_fines', 'f_collantes_miellat', 'f_pustules_orange_dessous'],
    f_taches_brunes: ['g_apres_soleil_fort', 'f_bords_secs', 'f_taches_jaunes_dessus_duvet_dessous', 'f_pustules_orange_dessous', 'f_fanent_molles'],
    f_taches_noires: ['f_jaunissent', 'f_tombent', 'f_noircies_suie', 'f_collantes_miellat'],
    f_poudre_blanche: ['f_enroulees_deformees', 'f_pales_decolorees', 't_boucliers_collants']
  };
  D.lire = function () {
    D.autos.forEach(function (s) { delete D.sel[s]; }); D.autos = []; if (D.plantAuto) { D.plantId = ''; D.plantAuto = false; } D.vu = 'encours'; D.marque = null; D.show = false; D.online = null;
    var u = D.photo; if (!u || !T.lirePhoto) return;
    var vide = function () { return { feuille: false, signes: [] }; }, rien = function () { return null; };
    (T.modele ? T.modele.qualite(u).then(function (q) { return q.lumiere < QUALITE.sombre ? 'sombre' : (q.nettete < QUALITE.flou ? 'floue' : ''); }, function () { return ''; }) : Promise.resolve('')).then(function (mauvaise) {
      if (D.photo !== u) return;
      if (mauvaise && D.force !== u) { D.vu = { mauvaise: mauvaise, feuille: false, signes: [] }; T.render(true); return; }
      return Promise.all([T.lirePhoto(u).then(null, vide), T.modele ? T.modele.lire(u).then(null, rien) : null, T.reco ? T.reco.lire(u).then(null, rien) : null]).then(function (r) {
        if (D.photo !== u) return; r[0].modele = r[1]; reconnaitre(r[0], r[2]); retenir(r[0]);
      });
    }).catch(function () { if (D.photo === u) { D.vu = { feuille: false, signes: [] }; T.render(true); } });
    D.runOnline(); demanderIA();
  };
  /* IA en ligne, si elle est branchée : plante et problème, même sur une photo difficile */
  function demanderIA() {
    var u = D.photo; D.ia = null; D.iaErr = ''; D.iaEtat = ''; if (!T.ia || !T.ia.active()) return;
    if (!T.ia.prete()) { D.iaEtat = 'non'; return; }
    D.iaEtat = 'cours'; var p = D.plantId ? T.plante(D.plantId) : null;
    T.ia.regarder([u], p && !D.plantAuto ? p.nom : '').then(function (r) {
      if (D.photo !== u) return; D.ia = r; D.iaEtat = r.rien ? 'rien' : 'fait';
      if (!r.rien && (!D.plantId || D.plantAuto)) { var f = T.ia.fiche(r.latin, r.plante, r.noms); if (f) { D.plantId = f.id; D.plantAuto = true; } }
    }, function (e) { if (D.photo === u) { D.iaErr = T.ia.pourquoi(e); D.iaEtat = 'rate'; } }).then(function () { if (D.photo === u && /^#\/maladie(\?|$)/.test(location.hash)) T.render(true); });
  }
  T.act.diaia = function () { demanderIA(); T.render(true); };
  function iaHtml() {
    if (!D.photo || !T.ia) return '';
    if (!T.ia.active()) return D.vu && D.vu !== 'encours' ? T.ia.invite() : '';
    if (!D.iaEtat) return '<div class="card"><h3>Avis de l\'IA</h3><button class="btn block" data-act="diaia">Demander à ' + T.esc(T.ia.nom()) + '</button></div>';
    var h = '<div class="card"><h2>Avis de l\'IA</h2>' + T.etapes([{ t: 'Lecture par l\'IA sur internet', s: { cours: 'cours', fait: 'fait', rien: 'rien', rate: 'non', non: 'non' }[D.iaEtat], d: { cours: T.ia.nom() + ' regarde la photo…', fait: 'Réponse reçue.', rien: 'L\'IA ne voit pas de plante sur cette photo.', rate: D.iaErr, non: 'Pas de connexion internet.' }[D.iaEtat] }]);
    if (D.iaEtat === 'fait') h += '<h3>' + T.esc(D.ia.plante || D.ia.latin) + '</h3>' + T.ia.carteSante(D.ia);
    if (D.iaEtat === 'rate') h += '<button class="btn block" data-act="diaia">Redemander</button>';
    return h + '</div>';
  }
  var QUALITE = { sombre: 40, flou: 12 };
  T.act.dforce = function () { D.force = D.photo; D.lire(); T.render(true); };
  /* Quelle plante est sur la photo ? Reconnue nettement : elle est choisie toute seule pour le diagnostic. */
  function reconnaitre(v, l) {
    if (!l) return;
    v.pistes = T.reco.classer([l], '').map(function (x) { var f = T.catalogue.fiche(x.latin) || T.catalogue.plante(T.catalogue.trouver(x.latin)); return { id: f.id, nom: f.nom, latin: x.latin, score: x.score }; });
    v.niveauPlante = T.reco.niveau(v.pistes); v.verte = l.verte;
    if (!D.plantId && v.niveauPlante === 'sure') { D.plantId = v.pistes[0].id; D.plantAuto = true; }
  }
  function pistesHtml(v) {
    if (!v.pistes || !v.pistes.length) return '';
    var p = D.plantId ? T.plante(D.plantId) : null;
    if (p && D.plantAuto) return '<div class="notice ok"><b>Plante reconnue : ' + T.esc(p.nom) + '.</b> Ce n\'est pas elle ? <button class="chip" data-act="dplant" data-id="">Changer</button></div>';
    if (p) return '';
    var l = v.pistes.filter(function (x) { return x.score >= 0.08; }).slice(0, 4);
    return '<div class="notice"><b>Quelle est cette plante ?</b> ' + (l.length ? 'Touchez la bonne, le diagnostic sera plus précis.' : 'Je vois bien une plante, mais je ne suis pas sûr de son nom.') + '</div>' + (l.length ? '<div class="chips">' + l.map(function (x) { return '<button class="chip" data-act="dplant" data-id="' + T.esc(x.id) + '">' + T.esc(x.nom) + '</button>'; }).join('') + '</div>' : '') + '<p class="small muted">Aucune ne correspond ? Écrivez son nom plus bas, dans « Quelle plante ? ».</p>';
  }
  function habituels(p) {
    var l = (p.problemes || []).map(T.maladie).filter(Boolean).slice(0, 5); if (!l.length) return '';
    return '<p class="lbl">Ce qui arrive le plus souvent à cette plante</p>' + l.map(function (x) { return '<a class="item" href="#/maladie/' + T.esc(x.id) + '"><b>' + T.esc(x.nom) + '</b><i>' + T.esc(x.resume) + '</i></a>'; }).join('');
  }
  function retenir(r) {
    if (D.vu && D.vu !== 'encours' && D.vu.pistes && !r.pistes) { r.pistes = D.vu.pistes; r.niveauPlante = D.vu.niveauPlante; r.verte = D.vu.verte; }
    D.vu = r;
    if (!T.verdict.sansPlante(r)) r.signes.forEach(function (g) { if (!D.sel[g.s]) { D.sel[g.s] = true; D.autos.push(g.s); } D.parts.f = true; });
    var g = r.signes[0], u = D.photo; T.render(true); if (!g || T.verdict.sansPlante(r)) return;
    var i = new Image(); i.onload = function () {
      var c = document.createElement('canvas'), k = c.getContext('2d'), R; c.width = i.naturalWidth; c.height = i.naturalHeight; k.drawImage(i, 0, 0);
      R = Math.max(c.width, c.height) * 0.11; k.lineWidth = R * 0.16; k.strokeStyle = '#fff'; k.beginPath(); k.arc(g.x * c.width, g.y * c.height, R, 0, 7); k.stroke(); k.lineWidth = R * 0.08; k.strokeStyle = '#c0392b'; k.stroke();
      if (D.photo === u) { D.marque = c.toDataURL('image/jpeg', 0.85); if (/^#\/maladie(\?|$)/.test(location.hash)) T.render(true); }
    }; i.src = u;
  }
  T.act.dtouche = function (el, ev) {
    var b = el.getBoundingClientRect(), W = el.naturalWidth, H = el.naturalHeight, k = Math.min(b.width / W, b.height / H), x = ((ev.clientX - b.left) - (b.width - W * k) / 2) / (W * k), y = ((ev.clientY - b.top) - (b.height - H * k) / 2) / (H * k);
    if ((!ev.clientX && !ev.clientY) || x < 0 || y < 0 || x > 1 || y > 1 || D.vu === 'encours') return;
    var u = D.photo, avant = D.vu;
    D.vu = 'encours'; D.marque = null; T.render(true);
    Promise.all([T.lireEndroit(u, x, y).then(null, function () { return null; }), T.modele ? T.modele.lire(u, { x: x, y: y, cote: 0.6 }).then(null, function () { return null; }) : null]).then(function (r) {
      if (D.photo !== u) return;
      if (!r[0]) T.toast('Pas de couleur anormale à cet endroit précis. Touchez le milieu de la partie abîmée.', 3600);
      D.autos.forEach(function (s) { delete D.sel[s]; }); D.autos = [];
      retenir({ feuille: true, signes: r[0] ? [r[0]] : [], modele: r[1] || (avant && avant.modele), touche: true });
    });
  };
  var NIVEAU = { 'très probable': 'ok', probable: 'ok', possible: 'warn' };
  function puces(l) { return l.map(function (k) { return '<button class="chip' + (D.sel[k] ? ' on' : '') + '" data-act="dsym" data-s="' + k + '" aria-pressed="' + !!D.sel[k] + '">' + T.esc(SYMP[k]) + '</button>'; }).join(''); }
  function tete(titre, niveau, resume) { return '<p class="small muted" style="margin-bottom:0">Cause la plus probable</p><h3 style="margin-top:.1rem">' + T.esc(titre) + '</h3><div class="tags"><span class="tag ' + NIVEAU[niveau] + '">Confiance : ' + niveau + '</span></div><p>' + T.esc(resume) + '</p>'; }
  function faire(l) { return '<p class="lbl">Les 3 choses à faire</p><ol class="steps">' + T.list(l.slice(0, 3)) + '</ol>'; }
  function confirmer(l) { return '<p class="lbl">Pour confirmer, vérifiez sur la plante</p><ul>' + T.list(l.slice(0, 3)) + '</ul>'; }
  function vuHtml() {
    if (D.vu === 'encours') return '<div class="card" id="dvu"><h3>Lecture de la photo…</h3><p class="small muted">Je cherche quelle plante c\'est, puis ce qui est abîmé. Quelques secondes, sans internet.</p><div class="spin-row">' + T.spin() + '</div></div>';
    if (!D.vu) return '';
    var v = D.vu, S = v.signes, h = '<div class="card" id="dvu"><h2>D\'après votre photo</h2>';
    var refaire = '<p class="lbl">Pour refaire la photo</p><ul>' + T.list(['Mettez-vous à la lumière du jour, sans flash ni ombre sur la feuille.', 'Approchez-vous : une seule feuille doit remplir presque tout l\'écran.', 'Tenez le téléphone immobile et touchez l\'écran pour faire la mise au point.']) + '</ul><p><b>Vous pouvez aussi répondre aux questions plus bas</b> : le diagnostic marche sans photo.</p>';
    if (v.mauvaise) return h + '<div class="notice warn"><b>' + (v.mauvaise === 'sombre' ? 'La photo est trop sombre.' : 'La photo est floue.') + '</b> Je préfère ne rien affirmer.</div>' + refaire + '<button class="btn block" data-act="dforce">Lire quand même cette photo</button></div>';
    var res = D.compute(), couleurs = res[0] && res[0].d.id, r = T.verdict.juger(v, D.plantId, couleurs);
    var connue = D.plantId ? T.plante(D.plantId) : null, plante = connue || v.verte || (v.niveauPlante && v.niveauPlante !== 'non');
    if (r.type === 'rien' && plante) return h + pistesHtml(v) + '<div class="notice"><b>Je ne vois pas de maladie nette sur cette photo.</b> La plante est trop loin ou sans feuille abîmée bien visible.</div>' +
      '<p class="lbl">Pour chercher la cause</p><ul>' + T.list(['Touchez la partie abîmée sur la photo : je la regarde de près.', 'Ou reprenez une photo d\'une seule feuille abîmée, qui remplit l\'écran.', 'Ou dites plus bas ce que vous voyez.']) + '</ul>' + (connue ? habituels(connue) : '') + '</div>';
    if (r.type === 'rien') return h + '<div class="notice warn"><b>Je ne vois pas de plante sur cette photo.</b></div>' + refaire + '<p class="small muted">Si c\'est bien une feuille, touchez-la sur la photo.</p></div>';
    h += pistesHtml(v) + '<p class="lbl">Ce que je vois</p>' + (S.length ? '<ul>' + S.map(function (g) { return '<li><b>' + DIRE[g.s] + '</b> ' + OU[g.ou] + '.</li>'; }).join('') + '</ul>' : '<p>Une feuille, sans zone abîmée nette à la couleur.</p>');
    if (r.plante && !D.plantId && !(v.pistes && v.pistes.length)) h += '<p class="small">La feuille ressemble à une feuille de : <b>' + T.esc(r.plante) + '</b>. Si ce n\'est pas votre plante, choisissez la vôtre plus bas : la réponse sera corrigée.</p>' + (D.plantId ? '' : '<div class="notice">Je reconnais les maladies des feuilles de tomate, poivron, pomme de terre, fraisier, pommier, vigne, cerisier, pêcher, maïs et courge. Pour une autre plante, ne vous fiez pas à la photo seule : choisissez votre plante et répondez aux questions.</div>');
    var d = r.id && r.id !== 'saine' ? T.maladie(r.id) : null, q = S.length ? (VERIF[S[0].s] || []) : [];
    if (r.type === 'saine') {
      h += tete('Pas de maladie reconnue : la feuille paraît saine', r.niveau, 'Si la plante va mal quand même, le problème est peut-être ailleurs : racines, arrosage, insectes sous les feuilles.') +
        faire(['Regardez le dessous des feuilles et les jeunes pousses : insectes, toiles, duvet.', 'Enfoncez un doigt dans la terre : arrosez seulement si elle est sèche, videz la soucoupe si elle est pleine d\'eau.', 'Surveillez une semaine et reprenez en photo la partie qui change.']) +
        confirmer(['La feuille a la même couleur que les autres feuilles saines.', 'Aucune tache ni trou quand on la regarde à contre-jour.']);
      q = ['f_insectes_visibles', 'f_toiles_fines', 'f_trous', 'f_fanent_molles', 'f_jaunissent'];
    } else if (d) {
      h += tete(d.nom, r.niveau, d.resume) + faire(d.solutions) + confirmer(d.reconnaitre) + '<a class="btn primary block" href="#/maladie/' + T.esc(d.id) + '">Tout savoir : ' + T.esc(d.nom) + '</a>';
      if (S.length && S[0].s === 'f_jaunissent' && /^(exces-arrosage|carence-azote|pourriture-racines)$/.test(d.id)) h += '<div class="notice" style="margin-top:.7rem"><b>Une seule vieille feuille du bas ?</b> C\'est souvent normal : la plante l\'abandonne pour en faire de nouvelles. Coupez-la quand elle est toute jaune. Si plusieurs feuilles jaunissent, suivez les conseils ci-dessus.</div>';
      var autres = [];
      if (r.autre) autres.push(T.maladie(r.autre));
      res.forEach(function (x) { if (autres.length < 2 && x.d.id !== d.id && x.d.id !== r.autre) autres.push(x.d); });
      autres = autres.filter(Boolean);
      if (autres.length) h += '<p class="lbl">Autres causes possibles</p>' + autres.map(function (x) { return '<a class="item" href="#/maladie/' + T.esc(x.id) + '"><b>' + T.esc(x.nom) + '</b><i>' + T.esc(x.resume) + '</i></a>'; }).join('');
    } else {
      h += tete('Rien de net sur cette photo', 'possible', 'Le plus souvent, c\'est un souci d\'arrosage ou de petits insectes peu visibles. Touchez la partie abîmée pour que je la regarde de près.') +
        faire(['Touchez la partie abîmée sur la photo, ou reprenez-la de plus près.', 'Enfoncez un doigt dans la terre : arrosez seulement si elle est sèche.', 'Regardez le dessous des feuilles : insectes, toiles, duvet.']) +
        confirmer(['La terre est-elle sèche, ou au contraire détrempée ?', 'Voit-on des insectes ou des toiles sous les feuilles ?']);
      q = ['f_jaunissent', 'f_taches_brunes', 'f_insectes_visibles', 'f_fanent_molles', 'f_trous'];
    }
    if (q.length) h += '<p class="lbl">Touchez ce qui est vrai aussi :</p><div class="chips">' + puces(q) + '</div>';
    return h + '<p class="small muted">La photo est lue sur votre téléphone. C\'est un avis, pas une certitude : une photo ne montre ni les racines ni la terre, et la reconnaissance ne connaît qu\'une partie des plantes et des maladies. Mauvais endroit ? Touchez la partie abîmée sur la photo.</p><p class="small muted">Reconnaissance apprise avec les photos publiques PlantVillage (licence CC BY-SA 3.0) et PlantDoc (licence CC BY 4.0).</p></div>';
  }
  function partOf(id) { for (var i = 0; i < PARTS.length; i++) if (id.indexOf(PARTS[i][0] + '_') === 0) return PARTS[i][0]; return 'g'; }
  function selIds() { return Object.keys(D.sel).filter(function (k) { return D.sel[k]; }); }

  /* ---------- Calcul du diagnostic (à partir des symptômes choisis) ---------- */
  D.compute = function () {
    var sel = selIds(), plant = D.plantId ? T.plante(D.plantId) : null, m = T.monthNow(), out = [];
    if (!sel.length) return out;
    T.D.maladies.forEach(function (d) {
      if (d.photo && !(plant && (d.plantes || []).indexOf(plant.id) >= 0)) return;
      var sy = d.symptomes || [], hit = sy.filter(function (s) { return sel.indexOf(s) >= 0; }).length;
      if (!hit) return;
      var score = (hit / sel.length) * 0.6 + (hit / Math.max(1, sy.length)) * 0.4;
      if (plant && (plant.problemes || []).indexOf(d.id) >= 0) score += 0.15;
      if ((d.saison || []).indexOf(m) >= 0) score += 0.04;
      /* Peu de signes : les causes courantes passent devant celles d'un légume ou d'un arbre précis. */
      if (sel.length <= 2) {
        sel.forEach(function (s) { score += (COURANT[s] && COURANT[s][d.id]) || 0; });
        if ((d.plantes || [])[0] !== 'toutes' && !(plant && (plant.problemes || []).indexOf(d.id) >= 0)) score -= 0.12;
      }
      out.push({ d: d, score: score, hit: hit });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 4);
  };
  function conf(score, rank) {
    if (rank === 0 && score >= 0.55) return ['Très probable', 'ok'];
    if (score >= 0.35) return ['Probable', 'ok'];
    return ['Possible', 'warn'];
  }
  function speech(d) { return d.nom + '. ' + d.resume + ' Que faire : ' + d.solutions.map(function (s, i) { return 'Étape ' + (i + 1) + '. ' + s; }).join(' ') + ' Pour éviter que ça revienne : ' + T.plain(d.prevention); }
  function detailHtml(d) {
    return '<h3>Comment le reconnaître</h3><ul>' + T.list(d.reconnaitre) + '</ul><h3>Pourquoi ça arrive</h3><ul>' + T.list(d.pourquoi) + '</ul>' +
      '<h3>Que faire</h3><ol class="steps">' + T.list(d.solutions) + '</ol><h3>Pour que ça ne revienne pas</h3><ul>' + T.list(d.prevention) + '</ul>';
  }
  function tagsOf(d) { return '<div class="tags"><span class="tag">' + T.esc(T.MTYPE[d.type] || d.type) + '</span><span class="tag ' + (d.urgence === 'a_traiter_vite' ? 'bad' : (d.urgence === 'a_surveiller' ? 'warn' : 'ok')) + '">' + T.esc(T.URG[d.urgence] || '') + '</span></div>'; }

  /* ---------- Analyse de la photo (en ligne) ---------- */
  function mapOnline(r) {
    var code = r.name, desc = T.norm(r.description || ''), i, d;
    for (i = 0; i < T.D.maladies.length; i++) { d = T.D.maladies[i]; if ((d.eppo || []).indexOf(code) >= 0) return d; }
    var keys = Object.keys(KW);
    for (i = 0; i < keys.length; i++) if (desc.indexOf(keys[i]) >= 0 && T.maladie(KW[keys[i]])) return T.maladie(KW[keys[i]]);
    return null;
  }
  D.runOnline = function () {
    if (!D.blob || T.plantnet.status() !== 'ok') return;
    D.busy = true; D.online = null; D.error = '';
    T.plantnet.diagnose(D.blob, D.organ).then(function (j) { D.online = (j && j.results) || []; }, function () { D.online = null; D.error = 'L\'analyse de la photo n\'a pas pu se faire. Le diagnostic ci-dessous vient de vos réponses.'; })
      .then(function () { D.busy = false; if (/^#\/maladie(\?|$)/.test(location.hash)) T.render(true); });
  };

  /* ---------- Écran principal ---------- */
  function plantPicker() {
    var p = D.plantId ? T.plante(D.plantId) : null, h = '<div class="card"><h3>Quelle plante ? (facultatif)</h3>';
    if (p) h += '<div class="notice">Plante : <b>' + T.esc(p.nom) + '</b> <button class="chip" data-act="dplant" data-id="">Changer</button></div>';
    else h += '<input class="field" id="dq" type="search" autocomplete="off" maxlength="60" placeholder="Chercher la plante" data-input="diagplant"><div id="dres"></div><p class="small muted">Si vous la connaissez, le diagnostic est plus précis.</p>';
    return h + '</div>';
  }
  T.input.diagplant = function (el) {
    var r = document.getElementById('dres'); if (!r) return;
    var q = el.value.trim(); if (!q) { r.innerHTML = ''; return; }
    r.innerHTML = T.search.toutes(q, {}).slice(0, 5).map(function (x) { return '<button class="item" data-act="dplant" data-id="' + T.esc(x.p.id) + '"><b>' + T.esc(x.p.nom) + '</b><i>' + T.esc(x.p.latin) + '</i></button>'; }).join('');
  };
  T.act.dplant = function (el) { D.plantId = el.getAttribute('data-id') || ''; D.plantAuto = false; D.results = null; T.render(true); };
  T.act.dpart = function (el) { var k = el.getAttribute('data-p'); D.parts[k] = !D.parts[k]; T.render(true); };
  T.act.dsym = function (el) { var k = el.getAttribute('data-s'); D.sel[k] = !D.sel[k]; T.render(true); };
  T.act.dorgan = function (el) { D.organ = el.getAttribute('data-val'); T.render(true); };
  T.act.diagreset = function () { D.ia = null; D.iaEtat = ''; D.plantAuto = false; D.vu = null; D.force = null; D.marque = null; D.autos = []; D.photo = null; D.blob = null; D.plantId = ''; D.sel = {}; D.parts = {}; D.show = false; D.online = null; D.error = ''; T.render(); };
  T.act.diagedit = function () { D.show = false; T.render(); };
  T.act.diaggo = function () {
    if (!selIds().length) { T.toast('Choisissez au moins un signe visible sur la plante.'); return; }
    D.show = true; D.online = null; D.error = ''; D.runOnline(); T.render();
  };

  function onlineHtml() {
    var h = ''; if (!D.online) return h;
    if (!D.online.length) return '<div class="notice">L\'analyse en ligne n\'a pas trouvé de maladie précise. Fiez-vous au diagnostic de l\'application.</div>';
    h += '<div class="card"><h3>Analyse en ligne de la photo</h3>';
    D.online.slice(0, 3).forEach(function (r) {
      var d = mapOnline(r), pct = Math.round((r.score || 0) * 100);
      h += '<div class="item" style="box-shadow:none"><b>' + T.esc(r.description || r.name) + '</b><i>Certitude : ' + pct + ' %</i>' + (d ? '<a class="btn block" style="margin-top:.4rem" href="#/maladie/' + T.esc(d.id) + '">Voir que faire : ' + T.esc(d.nom) + '</a>' : '') + '</div>';
    });
    return h + '</div>';
  }
  T.route(/^\/maladie$/, 'trouver', function () {
    var q = T.query || {};
    if (q.plante && !D.plantId && T.plante(q.plante)) D.plantId = q.plante;
    var h = '';
    if (D.show) {
      var res = D.compute(), sel = selIds();
      h += '<div class="hero"><h2>Diagnostic</h2><p>D\'après ce que vous avez observé (' + sel.length + ' signe' + (sel.length > 1 ? 's' : '') + ').</p></div>';
      if (D.photo) h += '<img class="photo" style="max-height:26rem;object-fit:contain" alt="Votre photo" src="' + T.esc(D.marque || D.photo) + '">';
      if (D.photo && D.vu && D.vu !== 'encours' && !D.vu.mauvaise) {
        var ph = T.verdict.juger(D.vu, D.plantId, ''), pm = ph.type === 'maladie' && T.maladie(ph.id);
        if (pm) h += '<a class="item" href="#/maladie/' + T.esc(pm.id) + '"><div class="tags"><span class="tag ' + NIVEAU[ph.niveau] + '">D\'après la photo : ' + ph.niveau + '</span></div><b>' + T.esc(pm.nom) + '</b><i>' + T.esc(pm.resume) + '</i></a>';
      }
      if (D.busy) h += '<div class="spin-row">' + T.spin() + '</div>';
      if (D.error) h += '<div class="notice warn">' + T.esc(D.error) + '</div>';
      if (D.online) h += onlineHtml();
      if (!res.length) h += '<div class="notice warn">Je n\'ai pas trouvé de cause précise avec ces signes. Ajoutez un autre signe visible, ou regardez la <a href="#/maladies">liste des maladies</a>.</div>';
      res.forEach(function (r, i) {
        var c = conf(r.score, i), d = r.d;
        if (i === 0) h += '<div class="card"><div class="tags"><span class="tag ' + c[1] + '">' + c[0] + '</span></div><h2 style="margin-top:.2rem">' + T.esc(d.nom) + '</h2><p>' + T.esc(d.resume) + '</p>' + tagsOf(d) + detailHtml(d) + '<div class="row">' + T.voice.button(speech(d), 'Écouter les conseils') + '</div></div>';
        else h += '<a class="item" href="#/maladie/' + T.esc(d.id) + '"><div class="tags"><span class="tag ' + c[1] + '">' + c[0] + '</span></div><b>' + T.esc(d.nom) + '</b><i>' + T.esc(d.resume) + '</i></a>';
      });
      h += '<p class="small muted">Conseils indicatifs. En cas de doute, montrez la plante à un jardinier ou à votre jardinerie.</p><div class="row"><button class="btn grow" data-act="diagedit">Modifier mes réponses</button><button class="btn grow" data-act="diagreset">Recommencer</button></div>';
      return { title: 'Diagnostic', html: h };
    }
    h += T.photoCard(D, 'diag', 'Ma plante est malade', 'Prenez une photo de la partie abîmée : l\'application dit ce qu\'elle voit et ce qu\'il faut faire.').replace('<img class="photo" alt="Votre photo" src="' + T.esc(D.photo || '') + '">', '<img class="photo" style="max-height:26rem;object-fit:contain" data-act="dtouche" alt="Votre photo : touchez la partie abîmée" src="' + T.esc(D.marque || D.photo || '') + '">');
    if (D.photo && T.plantnet.key()) h += '<label class="lbl">Que montre la photo ?</label><div class="chips">' + [['leaf', 'Feuille'], ['flower', 'Fleur'], ['fruit', 'Fruit'], ['bark', 'Tige'], ['auto', 'Je ne sais pas']].map(function (o) { return '<button class="chip' + (D.organ === o[0] ? ' on' : '') + '" data-act="dorgan" data-val="' + o[0] + '" aria-pressed="' + (D.organ === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
    var st = T.plantnet.status();
    if (D.photo) h += st === 'ok' ? '<p class="small muted" data-needs-net="1">La photo est aussi analysée en ligne.</p>' : (st === 'offline' ? '<p class="small muted">L\'analyse de la photo en ligne est en pause. La photo reste sur votre téléphone.</p>' + T.net.why('Le diagnostic se fait avec la photo et vos réponses.') : '');
    h += '</div>' + iaHtml() + (D.photo ? vuHtml() : '') + onlineHtml() + plantPicker();
    h += '<div class="card"><h3>' + (D.photo ? 'Ajouter d\'autres signes (facultatif)' : 'Où voyez-vous le problème ?') + '</h3><div class="chips">' + PARTS.map(function (p) { return '<button class="chip' + (D.parts[p[0]] ? ' on' : '') + '" data-act="dpart" data-p="' + p[0] + '" aria-pressed="' + !!D.parts[p[0]] + '">' + p[1] + '</button>'; }).join('') + '</div></div>';
    var shown = PARTS.filter(function (p) { return D.parts[p[0]]; });
    if (!shown.length) h += '<p class="muted">Choisissez une ou plusieurs parties de la plante ci-dessus.</p>';
    shown.forEach(function (p) {
      h += '<div class="card"><h3>' + T.esc(p[1]) + ' : que voyez-vous ?</h3>';
      Object.keys(SYMP).filter(function (k) { return partOf(k) === p[0]; }).forEach(function (k) {
        h += '<button class="item" style="box-shadow:none;' + (D.sel[k] ? 'border-color:var(--primary);background:var(--soft)' : '') + '" data-act="dsym" data-s="' + k + '" aria-pressed="' + !!D.sel[k] + '"><b style="font-family:var(--sans);font-size:.98rem">' + (D.sel[k] ? 'Oui : ' : '') + T.esc(SYMP[k]) + '</b></button>';
      });
      h += '</div>';
    });
    var n = selIds().length;
    h += '<button class="btn primary block" data-act="diaggo"' + (n ? '' : ' disabled') + '>Voir le diagnostic' + (n ? ' (' + n + ' signe' + (n > 1 ? 's' : '') + ')' : '') + '</button>';
    if (D.photo || n || D.plantId) h += '<button class="btn block" style="margin-top:.6rem" data-act="diagreset">Recommencer</button>';
    return { title: 'Plante malade', html: h };
  });

  /* ---------- Liste et fiche d'une maladie ---------- */
  var mq = '';
  function listHtml(q) {
    var list = T.D.maladies.slice();
    if (q) { var toks = T.norm(q).split(' ').filter(Boolean); list = list.filter(function (m) { var hay = T.norm(m.nom + ' ' + m.resume + ' ' + (m.plantes || []).join(' ')); return toks.every(function (t) { return hay.indexOf(t) >= 0; }); }); }
    if (!list.length) return '<div class="notice">Aucun résultat. Essayez un autre mot.</div>';
    var h = '';
    Object.keys(T.MTYPE).forEach(function (t) {
      var g = list.filter(function (m) { return m.type === t; }); if (!g.length) return;
      h += '<h2>' + T.esc(T.MTYPE[t]) + '</h2>' + g.map(function (m) { return '<a class="item" href="#/maladie/' + T.esc(m.id) + '"><b>' + T.esc(m.nom) + '</b><i>' + T.esc(m.resume) + '</i></a>'; }).join('');
    });
    return h;
  }
  T.route(/^\/maladies$/, 'trouver', function () {
    return { title: 'Maladies et problèmes', html: '<div class="card"><input class="field" type="search" id="mq" autocomplete="off" maxlength="60" placeholder="Chercher (pucerons, mildiou, feuilles jaunes…)" value="' + T.esc(mq) + '" data-input="malsearch"></div><div id="mres">' + listHtml(mq) + '</div><a class="btn primary block" href="#/maladie">Faire un diagnostic avec des questions</a>' };
  });
  T.input.malsearch = function (el) { mq = el.value; var r = document.getElementById('mres'); if (r) r.innerHTML = listHtml(mq); };
  T.route(/^\/maladie\/([^/]+)$/, 'trouver', function (m) {
    var d = T.maladie(decodeURIComponent(m[1]));
    if (!d) return { title: 'Maladie', html: '<div class="notice warn">Cette fiche n\'existe pas. <a href="#/maladies">Voir la liste</a></div>' };
    var h = '<div class="card"><h2>' + T.esc(d.nom) + '</h2>' + tagsOf(d) + '<p>' + T.esc(d.resume) + '</p><div class="row">' + T.voice.button(speech(d), 'Écouter les conseils') + '</div></div>';
    h += '<div class="card">' + detailHtml(d) + '</div>';
    var pl = (d.plantes || []).filter(function (x) { return x !== 'toutes'; });
    h += '<div class="card"><h3>Plantes souvent touchées</h3><p>' + (d.plantes && d.plantes[0] === 'toutes' ? 'Toutes les plantes.' : T.esc(pl.join(', '))) + '</p>' + (d.saison && d.saison.length ? '<p class="small muted">Période : ' + T.esc(T.monthsText(d.saison)) + '</p>' + T.months12(d.saison) : '') + '</div>';
    var src_ = (d.sources || []).filter(function (s) { return s && /^https?:\/\/[^\s"'<>]+$/i.test(s.url || ''); });
    if (src_.length) h += '<div class="card"><h3>Sources</h3><ul>' + src_.map(function (s) { return '<li><a href="' + T.esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + T.esc(s.titre || 'Source') + '</a></li>'; }).join('') + '</ul><p class="small muted">Les liens s\'ouvrent dans une autre fenêtre et demandent une connexion. Les pages en anglais sont signalées.</p></div>';
    h += '<a class="btn primary block" href="#/maladie">Faire un diagnostic</a>';
    return { title: d.nom, html: h };
  });
})();
