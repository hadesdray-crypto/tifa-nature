/* Tifa Nature - « Parler à Feuille » : une vraie conversation qui guide la personne pas à pas, sans connexion.
   Feuille demande le nom de la plante, la retrouve (application, puis internet), demande ce qu'on veut en faire, et mène à la bonne page.
   Si une IA est branchée, elle répond aussi aux questions libres et écoute la voix. */
(function () {
  'use strict';
  var T = window.T, P = T.parler = { fil: [], plante: '', attend: '', but: '', occupe: false, no: 0 };
  var e = function (x) { return T.esc(x); };

  /* ---------- Ce que la personne peut demander ---------- */
  var BUTS = { arroser: 'L\'arroser', placer: 'Où la mettre', soigner: 'La soigner', toxique: 'Est-elle dangereuse ?', planter: 'Quand planter, tailler', hiver: 'L\'hiver et le froid', pot: 'L\'ajouter à mes pots', fiche: 'Tout savoir sur elle' };
  /* Pages de l'application : mots employés -> page, nom, explication */
  var PAGES = [
    [/mise a jour|mettre a jour|nouvelle version|derniere version|actualiser/, '#/maj', 'Mises à jour', 'Touchez « Rechercher une mise à jour ». Si une nouvelle version existe, il suffit d\'accepter.'],
    [/brancher|intelligence artificielle|\bia\b|gemini|agnes|\bcle\b/, '#/ia', 'Brancher l\'IA', 'C\'est facultatif et gratuit. La page vous guide en deux étapes.'],
    [/\bvoix\b|parle (trop|plus|moins)|lecture a voix haute|te taire|tais toi|couper le son|plus fort/, '#/reglages', 'Régler la voix', 'Dans la carte « Voix », faites défiler la molette : la voix se fait entendre.'],
    [/(gros|grand|petit|taille|lire|vois|voir)[a-z ]{0,25}(texte|ecriture|ecrit|lettre|caractere)|(texte|ecriture|ecrit|lettre|caractere)s?[a-z ]{0,25}(gros|grand|petit|taille)|vois (pas |rien |mal )/, '#/reglages', 'Agrandir le texte', 'Dans la carte « Taille du texte », choisissez « Grand » ou « Très grand ».'],
    [/couleur de l appli|theme|apparence|mode sombre|mode nuit|reglage|parametre/, '#/reglages', 'Réglages', 'Tout se règle ici : texte, couleurs, voix, connexion.'],
    [/\bvideos?\b|emission|silence ca pousse|stephane|\btele\b|regarder/, '#/silence', 'Les vidéos', 'Les vidéos de l\'émission « Silence, ça pousse ! », sans publicité.'],
    [/musique|chanson|ambiance|detendre|relax/, '#/musique', 'Musique et ambiances', 'Pluie, oiseaux, ou vos propres titres.'],
    [/calendrier|mois par mois/, '#/calendrier', 'Calendrier du jardin', 'Ce qu\'il faut faire, mois par mois.'],
    [/planning|\btaches a faire|rappel|agenda/, '#/planning', 'Mon planning', 'Vos tâches de la semaine et vos rappels.'],
    [/marc de cafe|engrais|purin|nourrir (la|mes|ma)|coquille|cendre|\bcompost/, '#/engrais', 'Engrais et astuces maison', 'Des recettes simples avec ce que vous avez à la maison.'],
    [/insectes? (utile|ami|gentil|du jardin)|coccinelle|abeille|papillon|voir les insectes|liste des insectes|les insectes|quel(le)? (insecte|bete|bestiole)|c est quoi (cet|cette|ces) (insecte|bete|bestiole)/, '#/insectes', 'Insectes du jardin', 'Les amis et les indésirables, avec leur portrait.'],
    [/recette|cuisiner|\bmanger\b|comestible|se mange|salade de fleur/, '#/assiette', 'Dans l\'assiette', 'Ce qui se mange ou non, avec des idées de plats.'],
    [/rempot|bouture|geste|comment (planter|semer|tailler|repiquer)$|comment on (plante|seme|taille)$/, '#/gestes', 'Gestes du jardinier', 'Chaque geste est expliqué étape par étape.'],
    [/meteo|temps qu il fait|va t il geler|pluie demain|va pleuvoir/, '#/meteo', 'Météo du jardin', 'Gel, forte chaleur, pluie : les alertes pour vos plantes.'],
    [/carnet|noter|prendre des notes|journal/, '#/carnet', 'Carnet de culture', 'Vos notes et vos photos, plante par plante.'],
    [/plan (de|du) (la |ma |mon )?(cour|jardin|terrasse|balcon)|dessiner/, '#/jardin', 'Plan de la cour', 'Placez vos pots avec le doigt.'],
    [/calcul|combien de terreau|combien de litre|quantite de terre/, '#/calculs', 'Calculettes', 'Arrosage, terreau, engrais, distances.'],
    [/(ajout|mettre|enregistr|creer)[a-z ]{0,20}(pot|jardin|collection)|\b(ou|voir|vois|trouver|ouvrir|liste)\b[a-z ]{0,14}\b(mes pots|mes plantes|mon jardin)|^(mes pots|mes plantes|mon jardin)$/, '#/dossier', 'Mon jardin', 'Vos plantes et vos pots, avec leurs soins. Le bouton « Ajouter » est en haut.'],
    [/toutes les plantes|catalogue|liste (de|des) plantes|quelles plantes (tu|vous|il y a)/, '#/catalogue', 'Toutes les plantes', 'De la maison au jardin : choisissez un endroit, puis une lettre.'],
    [/sauvegard|exporter|changer de telephone|perdre mes donnees/, '#/dossier', 'Mon jardin', 'L\'enregistrement et l\'export de votre jardin sont en bas de cette page.'],
    [/sans (internet|connexion|reseau)|hors connexion|pas de reseau|\bwifi\b/, '#/aide', 'Aide', 'Presque tout marche sans internet : les fiches, la reconnaissance par photo, vos pots et mes réponses.'],
    [/mode d emploi|notice|tutoriel|comment (marche|fonctionne|utiliser) (l appli|l application|cette appli|ca)/, '#/aide', 'Aide', 'Chaque partie de l\'application y est expliquée simplement.']
  ];
  var ACCUEIL = [['nom', 'Connaître une plante'], ['photo', 'Je ne connais pas son nom'], ['soigner', 'Ma plante va mal'], ['arroser', 'Savoir l\'arroser'], ['mois', 'Que faire ce mois-ci ?'], ['perdu', 'Je suis perdu']];

  /* ---------- Comprendre la phrase ---------- */
  var OUTILS = (' le la les l un une des de du d et ou a au aux en dans sur sous chez pour par avec sans que qui quoi qu ce cet cette ces c ca cela est es suis sont ai as avons avez ont etre avoir je j tu t il elle on nous vous ils elles me m te se s mon ma mes ton ta tes son sa ses notre votre vos leur ne n pas plus rien y si oui non bon ben bah alors donc mais car tres trop peu bien mal ' +
    'veux veut voudrais voudrait voulais aimerais aimerai peux peut pourrais dois doit faut faudrait sais sait savoir connaitre connais connait connaissance apprendre decouvrir comprendre chercher cherche recherche trouver trouve montre montrer dis dire dites parle parler parlez moi expliquer explique infos info information informations renseignement renseignements tout toute tous toutes sujet propos ' +
    'comment combien quand pourquoi quel quelle quels quelles est-ce fois jour jours semaine souvent faire fais fait mettre mets met placer place installer poser garder ranger acheter achete acheter offert offerte recu recue eu voir regarder regarde aide aider aidez besoin merci bonjour bonsoir salut coucou feuille stp svp plait sil euh heu hum hein voila juste encore aussi comme genre truc chose machin la-bas ici chez dehors dedans exterieur interieur maison jardin balcon terrasse salon chambre cuisine fenetre soleil ombre lumiere endroit ' +
    'plante plantes planter plante-la fleur fleurs arbre arbres pot pots semer semis tailler taille couper arroser arrose arrosage eau boire soigner soigne soins sauver malade maladie va meurt mourir creve crever jaune jaunes jaunit jaunissent tache taches feuilles tombent tombe perd seche secher seches toxique dangereux dangereuse danger poison chat chats chien chiens enfant enfants bebe animaux mange manger mois saison hiver ete printemps automne gel froid maintenant moment periode appelle nomme nom s\'appelle special petit petite grand grande belle beau nouvelle nouveau vieille vieux rouge blanc blanche rose bleu bleue probleme souci reconnaitre identifier photo quoi application appli occuper occupe occupent trottoir foret rue parc compris comprends reviens revenir arriere retour programme janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre marron brun brune brunes brunissent noir noirs noire noires pale pales longtemps vient prochain mortel mortelle grave tasse').split(' ').reduce(function (o, m) { if (m) o[m] = 1; return o; }, {});
  /* nom exact, ou plante courante dont le nom commence ainsi (« géranium », « figuier », « orchidée ») : les autres restent proposées */
  function exacte(m) {
    var r = T.search.toutes(m, {}), q; if (!r.length) return null; if (r[0].exact) return r[0].p; if (m.length < 5) return null;
    q = r.filter(function (x) { return (T.norm(x.p.nom) + ' ').indexOf(m + ' ') === 0; }); if (!q.length || q[0].p !== r[0].p) return null;
    P.autres = q.slice(1, 6).map(function (x) { return x.p.id; }); return q[0].p;
  }
  /* Mots trop courants pour être pris seuls pour une plante au milieu d'une phrase */
  var DOUTE = / (rose|souci|pensee|soleil|if|herbe|salade|patate|if|lin|the|viola|aster|misere|chardon|ail|pois|menthe|nid|lierre) /;
  P.plantes = function (texte) {
    P.autres = []; var mots = T.norm(texte).split(' ').filter(Boolean).slice(0, 40), n, i, g, p, b;
    /* le plus long groupe de mots qui est exactement un nom de plante */
    for (n = Math.min(6, mots.length); n >= 1; n--) for (i = 0; i + n <= mots.length; i++) {
      g = mots.slice(i, i + n); if (n === 1 && (OUTILS[g[0]] || g[0].length < 3)) { if (!(DOUTE.test(' ' + g[0] + ' ') && (g[0] !== 'rose' || /^(ma|mes|la|une|ta|cette|mon)$/.test(mots[i - 1] || '')) && g[0] !== 'soleil' && !/souci|probleme/.test(g[0]))) continue; }
      if (n > 1 && g.every(function (m) { return OUTILS[m]; })) continue;
      if (OUTILS[g[0]] && /^(le|la|les|l|un|une|des|de|du|d|mon|ma|mes|ton|ta|cette|ce|et|a|au|en)$/.test(g[0]) || /^(le|la|les|l|un|une|des|de|du|d|et|a|au|en|qui|que|est|ne|pas)$/.test(g[n - 1])) continue;
      p = exacte(g.join(' ')); if (!p && /[sx]$/.test(g[n - 1])) p = exacte(g.slice(0, -1).concat(g[n - 1].slice(0, -1)).join(' '));
      if (p) return { sure: [p], reste: mots.slice(0, i).concat(mots.slice(i + n)).join(' ') };
    }
    /* sinon, ce qui reste une fois les mots de la phrase enlevés, même mal écrit */
    var r = mots.filter(function (m) { return !OUTILS[m] && m.length > 2; }); if (!r.length || r.length > 5) return { sure: [], reste: mots.join(' '), mots: r.length > 5 ? r.join(' ') : '' };
    b = T.search.toutes(r.join(' '), {}).slice(0, 5); if (!b.length && r.length > 1) r.forEach(function (m) { if (!b.length && m.length > 4) b = T.search.toutes(m, {}).slice(0, 5); });
    var pr = b.length ? [] : T.search.proches(r.join(' '));
    return { sure: b.length === 1 && b[0].score >= 8 ? [b[0].p] : [], proches: b.map(function (x) { return x.p; }).concat(pr).slice(0, 5), mots: r.join(' '), reste: mots.join(' ') };
  };
  function but(n) {
    if (/\b(ajout|enregistr)\w*/.test(n)) return 'pot';
    if (/toxique|mortel|poison|dangere|danger|empoisonn|\brisque|(chat|chien|enfant|bebe|lapin)s?\b.*(mang|croqu|lech|touch)|(mang|croqu|lech)\w*.*(chat|chien|enfant|bebe)|sans danger|pour (mon|mes|le|les) (chat|chien|enfant|bebe|lapin)/.test(n)) return 'toxique';
    if (/malade|maladie|soign|sauv|\bmeur|mour|creve|jaun|marron|\bbrune?s?\b|\bpales?\b|noirs?\b|tach|\btrou|insecte|bestiole|bete|puceron|cochenille|araign|fan[ei]|fletri|\bmou\b|molle|tomb|pourri|moisi|va (pas|mal)|triste|abim|\bseches?\b|desseche|sechent|brul|perd|colle|collant|poudre|blanc sur|champignon|noirci|deform|ne (pousse|fleurit)|pousse (pas|plus)|fleurit (pas|plus)|fait plus de fleur|pas bien|fatigue|pend/.test(n)) return 'soigner';
    if (/arros|\beau\b|\bboire|\bsoif|humid/.test(n)) return 'arroser';
    if (/\b(ou|place|placer|mettre|met|mets|installer|poser|exposition|soleil|ombre|lumiere|dehors|dedans|fenetre|salon|chambre|cuisine|balcon|interieur|exterieur)\b/.test(n) && !/ou est|c est ou|trouve pas/.test(n)) return 'placer';
    if (/hiver|\bgel|froid|\brentre/.test(n)) return 'hiver';
    if (/plant(er|e t on|ation)|\bsem(er|e|is)\b|taill|coup(er|e)|recolt|cueill|fleuri|floraison|quand/.test(n)) return 'planter';
    return '';
  }
  var SANSNOM = /(connais|sais|connait|sait|souviens|rappelle|retiens|ignore|aucune idee)[a-z ]{0,14}(son|le|du|de son|comment|quel|c est quoi|ce que)[a-z ]{0,14}(nom|appelle|quoi|plante|est)|comment (elle |ca |il |cette plante |s )?s? ?appelle|(quel|quelle) est (cette|la|le nom)|c est quoi (cette|comme|la|ce) ?(plante|fleur|arbre|truc)?|identif|reconna|(en|une|prendre|par|avec|la|ma) photo|scann|pas le nom|plus le nom|quelle plante c est|sans nom|savoir (c est )?quoi$|(savoir|connaitre|trouver|cherche|donne|dis)[a-z ]{0,10} (le|son) nom|cette photo|ma photo|(plante|fleur|arbre)[a-z ]{0,24}c est quoi|c est (quelle|quoi) (plante|fleur|arbre)/;
  var PERDU = /perdu|paume|(rien|pas) compris|revien|sais pas du tout|comprend[s]? (rien|pas)|comprends? pas|sais pas (quoi|comment|ou|par ou)|comment (ca marche|on fait|faire|ca fonctionne|je fais)|trouve (pas|rien|plus)|ou (est|se trouve|sont|je)|c est ou|aide( |$)|aidez|besoin d aide|par ou commenc|a quoi (tu sers|sert|ca sert)|tu (sais|peux) faire quoi|que (sais|peux) tu|quoi faire ici|nul en|debute|debutant|y connais rien|connais rien|je suis nouve|bloque|galere|complique|j y arrive pas|revenir|retour/;
  var MOIS = /ce mois|mois ci|en ce moment|cette saison|aujourd hui|cette semaine|(quoi|que) (faire|semer|planter)[a-z ]{0,14}(maintenant|moment|mois|decembre|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|hiver|printemps|ete|automne|periode|saison)|(en|au mois de|au mois d) (janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)|a faire au jardin|travaux du jardin|periode ci|saison de quoi|\bmois\b|^en (janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)/;

  /* ---------- Le fil de la conversation ---------- */
  function feuille(texte, o) { o = o || {}; var m = { q: 'f', t: texte, puces: o.puces || [], liens: o.liens || [], etapes: o.etapes || null, liste: o.liste || [], id: ++P.no }; P.fil.push(m); if (P.fil.length > 60) P.fil = P.fil.slice(-50); if (!o.muet) lire(texte + (m.liste.length ? '. ' + m.liste.join('. ') : '')); return m; }
  function lire(t) { if (!P.pret || !/^#\/parler/.test(location.hash)) return; try { if (T.set().voiceOn !== false && T.store.s.parlerMuet !== true && T.voice.available()) { T.voice.stop(); T.voice.speak(t); } } catch (x) { /* la réponse reste écrite */ } }
  function debut() { if (!P.fil.length) feuille('Bonjour, je suis Feuille. Dites-moi ce que vous cherchez, avec vos mots : je vous guide.', { puces: ACCUEIL, muet: true }); }
  function choix(p) {
    var o = ['arroser', 'placer', 'soigner', 'toxique']; if ((p.semis || []).length || (p.plantation || []).length || (p.taille || []).length) o.push('planter'); o.push('hiver', 'pot', 'fiche');
    return o.map(function (k) { return [k, BUTS[k]]; }).concat([['nom', 'Une autre plante']]);
  }
  function presenter(p) {
    P.plante = p.id; P.attend = '';
    var b = P.but; P.but = ''; if (b && b !== 'nom') return repondre(b, p);
    var au = T.catalogue.noms(p).slice(1, 4), t = 'J\'ai trouvé : ' + p.nom + (au.length ? ', aussi appelée ' + au.join(', ') : '') + '. ' + p.description;
    var ch = choix(p), au2 = P.autres || []; if (au2.length) ch.push(['autres', 'Ce n\'est pas la bonne']);
    feuille(t + ' Que voulez-vous faire avec elle ?', { puces: ch });
  }
  function article(p) { return '« ' + p.nom + ' »'; }
  function lienFiche(p) { return ['#/plante/' + p.id, 'Ouvrir la fiche : ' + p.nom]; }
  /* Répond à une demande précise sur une plante connue */
  function repondre(b, p, texte) {
    P.plante = p.id; P.attend = ''; P.but = '';
    if (b === 'pot') { feuille('Je l\'ajoute à vos pots. Vérifiez l\'endroit dans la fenêtre, puis touchez « Ajouter ».', { puces: choix(p) }); setTimeout(function () { T.act.addpot({ getAttribute: function () { return p.id; } }); }, 60); return; }
    if (b === 'fiche') { feuille('Voici sa fiche complète. Pour revenir me parler, touchez-moi.', { liens: [lienFiche(p)] }); aller('#/plante/' + p.id); return; }
    if (b === 'soigner' && !(texte && signes(texte))) {
      P.attend = 'signe';
      feuille('D\'accord, soignons ' + article(p) + '. Que voyez-vous sur elle ? Vous pouvez aussi la prendre en photo : je regarde ce qui ne va pas.', { liens: [['#/maladie?plante=' + p.id, 'La prendre en photo']], puces: [['s:les feuilles jaunissent', 'Feuilles jaunes'], ['s:taches brunes sur les feuilles', 'Taches'], ['s:les feuilles sont molles et pendent', 'Feuilles molles'], ['s:il y a de petits insectes', 'Petites bêtes'], ['s:les feuilles tombent', 'Feuilles qui tombent'], ['s:pointes des feuilles seches', 'Pointes sèches'], ['s:poudre blanche sur les feuilles', 'Poudre blanche'], ['autre', 'Autre chose']] });
      return;
    }
    var q = { arroser: 'combien arroser', placer: 'où placer', toxique: 'est ce toxique pour chat et chien', planter: 'quand planter semer tailler recolter', hiver: 'supporte le gel en hiver' }[b], r = T.assistant.answer(b === 'soigner' ? texte : (texte && b !== 'toxique' && b !== 'hiver' ? texte + ' ' + q : q), p);
    donner(r, p);
  }
  function signes(t) { return T.assistant.signes(t); }
  /* Affiche une réponse de l'assistant dans la conversation */
  function donner(r, p) {
    var l = (r.list || []).slice(0, 3), t = (p && r.title.indexOf(p.nom) < 0 ? p.nom + '. ' : '') + (r.paras || []).concat(l.length ? [] : (r.paras2 || [])).join(' ');
    var liens = (r.links || []).slice(0, p ? 2 : 4).map(function (x) { return [x.href, x.label]; });
    feuille(t, { liste: l, liens: liens, puces: p ? choix(p) : [['nom', 'Connaître une plante'], ['photo', 'Prendre une photo'], ['perdu', 'Autre chose']] });
    if (p) feuille('Voulez-vous savoir autre chose sur elle ?', { muet: true }), P.fil[P.fil.length - 1].puces = P.fil[P.fil.length - 2].puces, P.fil[P.fil.length - 2].puces = [];
  }
  function demanderNom(b) { P.attend = 'nom'; P.but = b || ''; feuille(b === 'soigner' ? 'Je vais vous aider à la soigner. Comment s\'appelle la plante ? Même mal écrit, je cherche.' : (b === 'arroser' ? 'Bien sûr. De quelle plante s\'agit-il ?' : 'Avec plaisir. Comment s\'appelle cette plante ? Même mal écrit, je cherche.'), { puces: [['photo', 'Je ne connais pas son nom']].concat(mesPlantes()) }); }
  function mesPlantes() { var v = {}; return (T.store.s.pots || []).map(function (x) { return x.plantId ? T.plante(x.plantId) : null; }).filter(function (p) { if (!p || v[p.id]) return false; v[p.id] = 1; return true; }).slice(0, 4).map(function (p) { return ['p:' + p.id, p.nom]; }); }
  function versPhoto() {
    var b = P.but; P.attend = ''; P.but = '';
    feuille(b === 'soigner' ? 'Pas grave. Prenez-la en photo : je cherche son nom et ce qui ne va pas.' : 'Pas grave. Prenez-la en photo, une feuille ou une fleur bien nette : je cherche son nom. Ensuite, sa fiche vous dira tout.', { liens: [[b === 'soigner' ? '#/maladie' : '#/photo', 'Prendre une photo']], puces: [['nom', 'J\'ai retrouvé son nom'], ['perdu', 'Autre chose']] });
  }
  function aide() {
    P.attend = '';
    feuille('Pas de souci, je suis là pour ça. Voici ce que l\'on peut faire ici. Touchez ce qui vous parle, ou écrivez-moi une phrase, comme à un ami.', { puces: [['nom', 'Connaître une plante'], ['photo', 'Trouver son nom en photo'], ['soigner', 'Soigner une plante']].concat([['v:#/dossier', 'Voir mes plantes'], ['v:#/calendrier', 'Quoi faire, mois par mois'], ['v:#/silence', 'Regarder des vidéos'], ['v:#/reglages', 'Texte plus grand, voix'], ['v:#/aide', 'Lire le mode d\'emploi']]) });
  }
  function aller(h) { setTimeout(function () { location.hash = h; }, 500); }

  /* Nom inconnu de l'application : internet, puis l'IA si elle est branchée */
  function ailleurs(nom, phrase) {
    if (!T.web || !T.web.ok()) { P.attend = 'nom'; feuille('Je ne trouve pas « ' + nom + ' » dans l\'application, et il n\'y a pas de connexion internet. Essayez un autre nom, ou prenez une photo.', { puces: [['photo', 'Prendre une photo'], ['perdu', 'Autre chose']] }); return; }
    var m = feuille('« ' + nom + ' » n\'est pas dans l\'application. Je cherche sur internet…', { etapes: 'cours' }), b = P.but; P.occupe = true;
    T.web.chercher(nom).catch(function () { return []; }).then(function (l) {
      if (l.length || !T.ia.prete()) return l;
      return T.ia.quelNom(nom).then(function (r) { return r.latin ? [{ latin: r.latin, noms: [r.plante].concat(r.noms || []).filter(Boolean).map(String) }] : []; }, function () { return []; });
    }).then(function (l) {
      P.occupe = false; m.etapes = null; P.but = b;
      if (!l.length) { P.attend = 'nom'; feuille('Je n\'ai rien trouvé non plus sur internet. Vérifiez le nom, ou prenez la plante en photo : c\'est souvent plus simple.', { puces: [['photo', 'Prendre une photo'], ['nom', 'Essayer un autre nom'], ['perdu', 'Autre chose']] }); }
      else if (l.length === 1) presenter(T.catalogue.depuisWeb(l[0]));
      else { P.web = l; P.attend = 'nom'; feuille('J\'ai trouvé plusieurs plantes sur internet. Laquelle est la vôtre ?', { puces: l.slice(0, 5).map(function (w, i) { return ['w:' + i, (w.noms[0] || w.latin)]; }).concat([['photo', 'Je ne sais pas']]) }); }
      peindre();
    });
  }
  function questionIA(t, p) {
    var m = feuille('Je réfléchis avec ' + T.ia.nom() + '…', { etapes: 'cours', muet: true }); P.occupe = true;
    T.ia.question(t, p ? p.nom + ' (' + p.latin + ')' : '').then(function (r) { feuille(r.reponse, { puces: p ? choix(p) : ACCUEIL.slice(0, 3).concat([['perdu', 'Autre chose']]) }); }, function () { inconnu(p); }).then(function () { P.occupe = false; m.etapes = null; P.fil = P.fil.filter(function (x) { return x !== m; }); peindre(); });
  }
  function inconnu(p) { feuille('Je n\'ai pas bien compris. Dites-moi le nom d\'une plante, ou choisissez ci-dessous : je vous emmène au bon endroit.', { puces: p ? choix(p) : ACCUEIL }); }

  /* ---------- Une phrase arrive ---------- */
  P.dire = function (texte) {
    texte = String(texte || '').replace(/\s+/g, ' ').trim().slice(0, 300); if (!texte || P.occupe) return;
    P.fil.push({ q: 'm', t: texte, id: ++P.no });
    var n = T.norm(texte), b = but(n), cours = P.plante ? T.plante(P.plante) : null;
    if (/^(merci|super|parfait|ok merci|c est bon|genial|top|au revoir|bonne (journee|soiree|nuit))( |$)/.test(n) && n.split(' ').length < 6) { feuille('Avec plaisir. Je reste là : touchez-moi quand vous voulez.', { puces: ACCUEIL.slice(0, 4) }); return peindre(); }
    if (/^(bonjour|bonsoir|salut|coucou|hello|allo)( feuille| toi| a toi)?$/.test(n)) { feuille('Bonjour ! Que puis-je faire pour vous ?', { puces: ACCUEIL }); return peindre(); }
    /* « autre plante » : on oublie la précédente */
    if (/autre plante|changer de plante/.test(n)) { P.plante = ''; demanderNom(''); return peindre(); }
    var pg = page(n), tr = P.plantes(texte), p = tr.sure[0];
    if (P.attend === 'signe' && cours && !p && !pg) { if (signes(texte)) repondre('soigner', cours, texte); else if (SANSNOM.test(n)) versPhoto(); else if (T.ia.prete()) questionIA(texte, cours); else { feuille('Je ne reconnais pas ce signe. Prenez la partie abîmée en photo, ou choisissez dans la liste des signes.', { liens: [['#/maladie?plante=' + cours.id, 'Photo et liste des signes']], puces: choix(cours) }); P.attend = ''; } return peindre(); }
    if (!p && SANSNOM.test(n) && !/ou (est|je)|quoi faire|du tout quoi|par ou/.test(n)) { if (b === 'soigner') P.but = b; versPhoto(); return peindre(); }
    if (pg && (!p || pg.fort)) { ouvrir(pg); return peindre(); }
    if (!p && MOIS.test(n)) { var mo = n.match(/\b(janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b/); donner(T.assistant.answer(mo ? 'que faire en ' + mo[1] : 'que faire ce mois ci'), null); return peindre(); }
    if (p) { P.but = P.but || b; if (b) { P.but = ''; repondre(b, p, texte); } else presenter(p); return peindre(); }
    if (PERDU.test(n) && b !== 'soigner' && !(P.attend === 'nom' && tr.mots)) { aide(); return peindre(); }
    /* question courte sur la plante dont on parle déjà */
    if (cours && b && !P.attend && (!tr.mots || !(tr.proches || []).length || /\b(elle|la|lui|sa|ses|son)\b/.test(n))) { repondre(b, cours, texte); return peindre(); }
    if (tr.mots && (P.attend === 'nom' || !b || (tr.proches || []).length)) {
      if (!P.attend && !b && tr.mots.split(' ').length > 3 && T.ia.prete()) { questionIA(texte, null); return peindre(); }
      P.but = P.but || b;
      if ((tr.proches || []).length) { P.attend = 'nom'; P.cherche = tr.mots; feuille('Je ne suis pas sûr du nom. Est-ce l\'une de ces plantes ?', { puces: tr.proches.map(function (x) { return ['p:' + x.id, x.nom]; }).concat([['net', 'Aucune : chercher sur internet'], ['photo', 'Prendre une photo']]) }); }
      else if (P.attend === 'nom' || tr.mots.split(' ').length <= 3) ailleurs(tr.mots, texte); else inconnu(null);
      return peindre();
    }
    if (b === 'soigner' && signes(texte)) { var r = T.assistant.answer(texte); donner(r, null); P.but = 'soigner'; P.attend = 'nom'; feuille('Pour être plus précise : de quelle plante s\'agit-il ?', { muet: true, puces: [['photo', 'Je ne connais pas son nom']].concat(mesPlantes()) }); return peindre(); }
    if (b && b !== 'pot') { if (/\b(plantes|quelles|quoi|lesquelles|idee)\b/.test(n) && b !== 'soigner') { var li = T.assistant.answer(texte); if (li.intent === 'liste') { donner(li, null); return peindre(); } } demanderNom(b); return peindre(); }
    if (/connaitre|cherche|chercher|recherche|plante|fleur|arbre|infos?|renseign|savoir/.test(n)) { demanderNom(''); return peindre(); }
    if (T.ia.prete()) { questionIA(texte, cours); return peindre(); }
    var a = T.assistant.answer(texte); if (a.intent !== 'none' && a.intent !== 'vide' && a.intent !== 'hello') donner(a, null); else inconnu(cours);
    peindre();
  };
  function page(n) { for (var i = 0; i < PAGES.length; i++) if (PAGES[i][0].test(n)) return { h: PAGES[i][1], nom: PAGES[i][2], t: PAGES[i][3], fort: i < 8 }; return null; }
  function ouvrir(p) { P.attend = ''; feuille(p.nom + '. ' + p.t, { liens: [[p.h, 'Ouvrir : ' + p.nom]], puces: [['perdu', 'Autre chose']] }); }
  /* Un bouton de la conversation */
  T.act.fpuce = function (el) {
    if (P.occupe) return; var k = el.getAttribute('data-k'), t = el.textContent, p = P.plante ? T.plante(P.plante) : null;
    if (k.slice(0, 2) === 's:') { P.fil.push({ q: 'm', t: t, id: ++P.no }); if (p) repondre('soigner', p, k.slice(2)); return peindre(); }
    P.fil.push({ q: 'm', t: t, id: ++P.no });
    if (k.slice(0, 2) === 'p:') { p = T.plante(k.slice(2)); P.autres = []; if (p) presenter(p); }
    else if (k.slice(0, 2) === 'w:') { var w = (P.web || [])[+k.slice(2)]; if (w) presenter(T.catalogue.depuisWeb(w)); }
    else if (k.slice(0, 2) === 'v:') { P.fil.pop(); location.hash = k.slice(2); return; }
    else if (k === 'autres') { P.attend = 'nom'; feuille('D\'accord. Est-ce l\'une de celles-ci ?', { puces: P.autres.map(function (i) { return ['p:' + i, T.plante(i).nom]; }).concat([['photo', 'Aucune : prendre une photo']]) }); }
    else if (k === 'net') ailleurs(P.cherche || '', '');
    else if (k === 'nom') { P.plante = ''; demanderNom(''); }
    else if (k === 'photo') versPhoto();
    else if (k === 'perdu') aide();
    else if (k === 'mois') donner(T.assistant.answer('que faire ce mois ci'), null);
    else if (k === 'autre') { P.attend = ''; feuille('Alors montrez-la-moi : la photo est le plus simple. Sinon, la page a une liste complète des signes.', { liens: [['#/maladie' + (p ? '?plante=' + p.id : ''), 'Photo et liste des signes']], puces: p ? choix(p) : ACCUEIL }); }
    else if (BUTS[k]) { if (p) repondre(k, p); else demanderNom(k); }
    peindre();
  };
  T.act.fsuite = function () { P.fil = []; P.plante = ''; P.attend = ''; P.but = ''; T.voice.stop(); T.render(); };
  T.act.fmuet = function () { T.store.s.parlerMuet = T.store.s.parlerMuet !== true; T.store.save(); T.voice.stop(); T.render(true); };
  T.act.fdemande = function (el) { var id = el.getAttribute('data-id'), p = T.plante(id); if (!p) return; debut(); if (P.plante !== id) presenter(p); location.hash = '#/parler'; };

  /* ---------- Voix : la personne parle ---------- */
  var ec = null;
  function wav(blocs, taux) {
    var n = 0; blocs.forEach(function (b) { n += b.length; }); var k = taux / 16000, m = Math.floor(n / k), a = new Float32Array(n), o = 0; blocs.forEach(function (b) { a.set(b, o); o += b.length; });
    var u = new Uint8Array(44 + m * 2), d = new DataView(u.buffer), s = function (p, t) { for (var i = 0; i < t.length; i++) u[p + i] = t.charCodeAt(i); };
    s(0, 'RIFF'); d.setUint32(4, 36 + m * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, m * 2, true);
    for (var i = 0; i < m; i++) { var v = Math.max(-1, Math.min(1, a[Math.floor(i * k)])); d.setInt16(44 + i * 2, v * 32767, true); }
    var t = ''; for (i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(t);
  }
  function arreter(garder) {
    var x = ec; ec = null; if (!x) return; clearTimeout(x.to); try { x.src.disconnect(); x.pr.disconnect(); x.flux.getTracks().forEach(function (t) { t.stop(); }); x.ctx.close(); } catch (z) { /* déjà fermé */ }
    if (!garder) return;
    P.occupe = true; P.ecoute = 'lit'; peindre();
    T.ia.transcrire(wav(x.blocs, x.taux)).then(function (t) { P.occupe = false; P.ecoute = ''; if (t) P.dire(t); else { feuille('Je n\'ai rien entendu. Réessayez, plus près du téléphone.', {}); peindre(); } }, function () { P.occupe = false; P.ecoute = ''; feuille('Je n\'ai pas pu vous écouter. Écrivez votre question, ou réessayez.', {}); peindre(); });
  }
  T.act.fparle = function () {
    if (ec) { arreter(true); return; }
    var champ = document.getElementById('f-q');
    if (!T.ia.ecoute()) {
      if (champ) champ.focus();
      T.modal({ title: 'Me parler', html: '<p>Touchez la case, puis le <b>micro de votre clavier</b> : il écrit ce que vous dites. Touchez ensuite « Envoyer ».</p><p class="small muted">Avec Gemini branchée (page « Brancher l\'IA »), ce bouton m\'écoute directement.</p>', buttons: [{ label: 'Brancher l\'IA', onClick: function () { location.hash = '#/ia'; } }, { label: 'J\'ai compris', primary: true, onClick: function () { setTimeout(function () { var c = document.getElementById('f-q'); if (c) c.focus(); }, 80); } }] }); return;
    }
    T.voice.stop(); var md = navigator.mediaDevices, AC = window.AudioContext || window.webkitAudioContext;
    if (!md || !md.getUserMedia || !AC) { T.toast('Ce téléphone ne permet pas l\'écoute ici. Utilisez le micro du clavier.', 3600); return; }
    md.getUserMedia({ audio: true }).then(function (flux) {
      var ctx = new AC(), src = ctx.createMediaStreamSource(flux), pr = ctx.createScriptProcessor(4096, 1, 1), blocs = [];
      pr.onaudioprocess = function (v) { blocs.push(new Float32Array(v.inputBuffer.getChannelData(0))); }; src.connect(pr); pr.connect(ctx.destination); if (ctx.resume) ctx.resume();
      ec = { ctx: ctx, src: src, pr: pr, flux: flux, blocs: blocs, taux: ctx.sampleRate, to: setTimeout(function () { arreter(true); }, 15000) }; P.ecoute = 'micro'; peindre();
    }, function () { T.toast('Le micro n\'est pas autorisé. Utilisez le micro du clavier, ou autorisez-le dans les réglages du téléphone.', 4200); });
  };

  /* ---------- Écran ---------- */
  function bulle(m, dernier) {
    if (m.q === 'm') return '<div class="fb moi">' + e(m.t).replace(/ ([:?!;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') + '</div>';
    var h = '<div class="fb elle"><p>' + e(m.t).replace(/ ([:?!;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') + '</p>' + (m.liste.length ? '<ol class="steps">' + T.list(m.liste) + '</ol>' : '') + (m.etapes === 'cours' ? '<div class="spin-row">' + T.spin() + '</div>' : '');
    m.liens.forEach(function (l) { h += '<a class="btn ' + (dernier ? 'primary ' : '') + 'block" style="margin-top:.5rem" href="' + e(l[0]) + '">' + e(l[1]) + '</a>'; });
    h += '</div>';
    if (dernier && m.puces.length) h += '<div class="chips fpuces">' + m.puces.map(function (c) { return '<button class="chip" data-act="fpuce" data-k="' + e(c[0]) + '">' + e(c[1]) + '</button>'; }).join('') + '</div>';
    return h;
  }
  function peindre() {
    var f = document.getElementById('f-fil'); if (!f) return;
    /* seuls les boutons du dernier message restent, les liens aussi : pas d'hésitation sur quoi toucher */
    f.innerHTML = P.fil.map(function (m, i) { return bulle(m, i === P.fil.length - 1); }).join('');
    var b = document.getElementById('f-voix'); if (b) { b.textContent = P.ecoute === 'micro' ? 'J\'écoute… touchez pour finir' : (P.ecoute === 'lit' ? 'Je comprends…' : 'Parler'); b.classList.toggle('danger', P.ecoute === 'micro'); }
    var l = f.querySelectorAll('.fb.moi'), c = l[l.length - 1] || f.lastElementChild; if (c && P.fil.length > 1) { try { c.scrollIntoView({ block: 'start' }); } catch (x) { /* ancien moteur */ } }
  }
  T.route(/^\/parler$/, 'accueil', function () {
    debut(); var q = T.query || {}; if (q.plante && P.plante !== q.plante && T.plante(q.plante)) presenter(T.plante(q.plante));
    var h = '<div class="fconv"><div id="f-fil" aria-live="polite"></div>' +
      '<form class="card" id="f-form" autocomplete="off"><label class="lbl" for="f-q" style="margin-top:0">Écrivez ou dites ce que vous cherchez</label><input id="f-q" class="field" type="text" enterkeyhint="send" maxlength="300" autocapitalize="sentences" placeholder="Par exemple : je veux connaître cette plante"><div class="row" style="margin-top:.6rem"><button class="btn primary grow" type="submit">Envoyer</button><button class="btn grow" type="button" id="f-voix" data-act="fparle">Parler</button></div></form>' +
      '<div class="row"><button class="btn grow" data-act="fsuite">Recommencer</button>' + (T.voice.available() && T.set().voiceOn !== false ? '<button class="btn grow" data-act="fmuet">' + (T.store.s.parlerMuet === true ? 'Me faire parler' : 'Réponses sans la voix') + '</button>' : '') + '</div>' +
      '<p class="small muted">Je réponds sans internet avec les fiches de l\'application. Je cherche sur internet seulement quand je ne connais pas une plante' + (T.ia.active() ? ', et ' + e(T.ia.nom()) + ' m\'aide pour les autres questions' : '') + '.</p></div>';
    return { title: 'Parler à Feuille', html: h, after: function () { P.pret = true; peindre(); } };
  });
  document.addEventListener('submit', function (ev) {
    if (ev.target && ev.target.id === 'f-form') { ev.preventDefault(); var i = document.getElementById('f-q'), v = i ? i.value : ''; if (i) { i.value = ''; if (i.blur) i.blur(); } if (!v.trim()) { T.toast('Écrivez ou dites ce que vous cherchez.'); return; } P.dire(v); }
  });
  window.addEventListener('hashchange', function () { if (!/^#\/parler/.test(location.hash)) { P.pret = false; if (ec) arreter(false); P.ecoute = ''; } });
  /* Au bas de chaque page : jamais seul */
  P.pied = function (chemin) { return /^\/(parler|licence|silence)/.test(chemin) ? '' : '<a class="fpied" href="#/parler">Vous cherchez quelque chose ? <b>Demandez à Feuille</b></a>'; };
})();
