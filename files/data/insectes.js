/* Tifa Nature - Insectes du jardin : amis et ennemis des plantes (données hors connexion).
   Fiche : id, nom, latin, camp ("ami"|"ennemi"), svg (forme du schéma), taille, reco (comment le reconnaître),
   role ("Ami ou ennemi ?"), fait (ce qu'il fait), plantes (ids de fiches plantes), mois (présence 1-12),
   signes (traces), faire, eviter, danger (humain), animaux, maladies (ids), gestes (ids), mots (recherche), quiz (false = hors jeu).
   Exactitude : voir le journal de vérification ; ce qui n'est pas confirmé est formulé avec prudence ("souvent", "en général"). */
(function () {
  var D = (window.TIFA_DATA = window.TIFA_DATA || {});
  var L = [];
  var URG = "En cas de gêne pour respirer, de gonflement du visage, de la langue ou de la gorge, ou de malaise : appelez tout de suite le 15 ou le 112.";
  var ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  function I(o) {
    o.plantes = o.plantes || []; o.signes = o.signes || []; o.faire = o.faire || []; o.eviter = o.eviter || [];
    o.maladies = o.maladies || []; o.gestes = o.gestes || []; o.danger = o.danger || ""; o.animaux = o.animaux || "";
    o.mots = o.mots || ""; o.taille = o.taille || ""; o.latin = o.latin || "";
    L.push(o);
  }

  /* Les gestes d'accueil des auxiliaires (liens seulement vers les procédures qui existent) */
  D.insectesAstuces = [
    { t: "Un coin sauvage", c: "Laissez un petit coin de jardin ou de cour sans tout tondre ni tout ranger : herbes, feuilles mortes, un peu de bois. Beaucoup d'amis s'y cachent et y passent l'hiver." },
    { t: "Des fleurs de mars à octobre", c: "Plantez des fleurs simples (pas trop \"doubles\") qui fleurissent à des moments différents : lavande, thym, bourrache, phacélie, souci, cosmos, fenouil, aneth. Les abeilles, les syrphes et les chrysopes y mangent le nectar et le pollen.", plantes: ["lavande", "thym", "bourrache", "phacelie", "souci", "cosmos", "fenouil", "aneth"] },
    { t: "Un tas de bois, de feuilles ou de pierres", c: "Un petit tas de bois mort, de feuilles ou de pierres sert de refuge aux carabes, aux staphylins, aux araignées et aux mille-pattes qui chassent. Mettez-le à l'abri, dans un coin tranquille." },
    { t: "Un hôtel à insectes bien fait", c: "Au soleil (plein sud ou sud-est), à l'abri du vent, entre 20 et 80 cm du sol. Bois non traité et non peint. Trous de 4 à 9 mm de large, jamais percés de part en part, dans du bois dur bien sec. Tiges creuses fermées au fond. Pommes de pin pour coccinelles et chrysopes. Il faut parfois plusieurs mois avant de voir des occupants." },
    { t: "Un point d'eau peu profond", c: "Une soucoupe remplie de cailloux ou de billes, avec un fond d'eau. Les insectes se posent sur les cailloux pour boire sans se noyer. Changez l'eau souvent." },
    { t: "Ne pas tout nettoyer en hiver", c: "Gardez des feuilles mortes au pied des arbustes et quelques tiges sèches jusqu'au printemps : coccinelles, chrysopes et abeilles solitaires y passent la mauvaise saison.", gestes: ["protection-hiver"] },
    { t: "Pas d'insecticide", c: "Un produit qui tue les pucerons tue aussi les coccinelles et les abeilles. Essayez d'abord un jet d'eau, de laisser faire les prédateurs, ou un soin naturel.", gestes: ["traitement-bio", "limaces-pucerons"] },
    { t: "Une terre vivante", c: "Paillage et compost nourrissent les vers de terre, les carabes et les cloportes qui travaillent la terre.", gestes: ["paillage", "compost-petit-espace"] }
  ];

  /* ===================== AMIS ===================== */
  I({ id: "coccinelle", nom: "Coccinelle (adulte)", latin: "Coccinella septempunctata", camp: "ami", svg: "rond", taille: "5 à 8 mm",
    reco: "Petit scarabée rond et bombé. La coccinelle à 7 points est rouge avec 7 points noirs. Elle a six pattes très courtes.",
    role: "Amie. Elle mange les pucerons. Attention : la coccinelle asiatique (0 à 9 points, jaune-orangé à rouge) est arrivée en France, elle gêne les coccinelles d'ici.",
    fait: "Un adulte mange plusieurs dizaines de pucerons par jour. Elle mange aussi des cochenilles, des aleurodes (mouches blanches) et des acariens.",
    plantes: ["rosier-pot", "laurier-rose", "ortie", "fenouil", "aneth", "capucine", "haricot-nain"], mois: [3, 4, 5, 6, 7, 8, 9, 10],
    faire: ["Laissez les pucerons en petit nombre : ils attirent les coccinelles.", "Gardez des feuilles mortes et des tiges sèches l'hiver pour qu'elles se cachent.", "Plantez fenouil, aneth, ortie dans un coin."],
    eviter: ["Ne pulvérisez pas d'insecticide : il tue aussi les coccinelles.", "N'écrasez pas les larves grises (voir \"Larve de coccinelle\")."],
    maladies: ["pucerons"], gestes: ["limaces-pucerons"], mots: "coccinelle bete a bon dieu pucerons rouge points" });
  I({ id: "larve-coccinelle", nom: "Larve de coccinelle", latin: "Coccinellidae", camp: "ami", svg: "larve", taille: "jusqu'à 1 cm environ (espèce à 7 points)",
    reco: "Petite chenille grise ou bleutée avec des taches jaunes ou orange. Elle a six pattes et elle bouge vite. Elle ne ressemble pas à une coccinelle.",
    role: "Amie, et très utile. Beaucoup de gens l'écrasent par erreur en la prenant pour un parasite.",
    fait: "Une seule larve peut manger jusqu'à environ 100 pucerons par jour.",
    plantes: ["rosier-pot", "ortie", "fenouil", "capucine"], mois: [4, 5, 6, 7, 8, 9],
    signes: ["Elle se promène sur les feuilles couvertes de pucerons.", "Les petits œufs jaunes dressés en groupe sous une feuille sont souvent des œufs de coccinelle."],
    faire: ["Apprenez à la reconnaître et laissez-la tranquille.", "Si vous devez déplacer une branche, déposez la larve sur une autre plante à pucerons."],
    eviter: ["Ne l'écrasez pas.", "Pas d'insecticide."], maladies: ["pucerons"], mots: "larve coccinelle chenille grise jaune pucerons" });
  I({ id: "chrysope", nom: "Chrysope", latin: "Chrysoperla carnea", camp: "ami", svg: "aile4", taille: "adulte 10 à 15 mm",
    reco: "Insecte vert très fin, aux longues antennes et aux grandes ailes transparentes pleines de nervures, tenues en toit. Ses yeux brillent comme de l'or. La larve est une petite bête brune aux grandes mâchoires.",
    role: "Amie. L'adulte ne mange que du nectar et du pollen. Ce sont les larves qui chassent.",
    fait: "Ses larves sont très voraces : pucerons, cochenilles farineuses, thrips, araignées rouges. On l'appelle \"lion des pucerons\".",
    plantes: ["rosier-pot", "tomate", "fenouil", "aneth", "cosmos"], mois: [4, 5, 6, 7, 8, 9, 10],
    signes: ["Œufs blancs au bout d'un très fin fil, sur les feuilles.", "Elle passe parfois l'hiver dans les maisons ou les abris."],
    faire: ["Plantez des fleurs à pollen et des ombellifères (fenouil, aneth).", "Posez une pomme de pin ou une boîte à fentes dans un hôtel à insectes pour l'hiver."],
    eviter: ["Pas de produit chimique : elle y est très sensible."], maladies: ["pucerons", "cochenilles"], mots: "chrysope lion des pucerons verte ailes transparentes dentelle" });
  I({ id: "hemerobe", nom: "Hémérobe", latin: "Hemerobiidae", camp: "ami", svg: "aile4", taille: "quelques millimètres à 1 cm",
    reco: "Cousin brun de la chrysope : insecte brunâtre aux ailes transparentes tenues en toit, plus petit.",
    role: "Ami. Ses larves sont des prédatrices (proies variées).", fait: "Il aide à garder les pucerons et autres petits insectes mous en petit nombre.",
    mois: [4, 5, 6, 7, 8, 9], faire: ["Offrez-lui des fleurs et des abris comme à la chrysope."], eviter: ["Pas d'insecticide."], maladies: ["pucerons"],
    mots: "hemerobe cousin chrysope brun", quiz: false });
  I({ id: "syrphe", nom: "Syrphe", latin: "Syrphidae (par exemple Episyrphus balteatus)", camp: "ami", svg: "mouche", taille: "environ 1 cm",
    reco: "Mouche rayée de jaune et de noir qui ressemble à une guêpe. Elle vole sur place devant les fleurs. Elle n'a que deux ailes, des yeux très gros et elle ne pique pas. La larve est un petit ver sans pattes, vert clair ou pâle.",
    role: "Amie : les adultes pollinisent les fleurs, les larves mangent les pucerons. Elle ne pique pas.",
    fait: "Les adultes butinent les fleurs. Il y a plus de 500 espèces en France. Les larves dévorent les pucerons.",
    plantes: ["fenouil", "aneth", "coriandre", "souci", "phacelie", "bourrache", "cosmos", "alysse-maritime"], mois: [4, 5, 6, 7, 8, 9, 10],
    faire: ["Semez des fleurs simples toute la saison.", "Patientez quelques jours devant des pucerons : les syrphes arrivent souvent."], eviter: ["Ne la confondez pas avec une guêpe : ne la chassez pas."],
    maladies: ["pucerons"], mots: "syrphe mouche guepe rayee jaune noir vol stationnaire eristale" });
  I({ id: "abeille-domestique", nom: "Abeille domestique", latin: "Apis mellifera", camp: "ami", svg: "aile4", taille: "environ 1,2 cm",
    reco: "Brun doré, un peu velue, avec des rayures brunes. Elle porte du pollen en boules sur ses pattes arrière.",
    role: "Amie très précieuse : elle pollinise fruits et légumes. Elle ne pique que si on l'écrase ou la menace.",
    fait: "Elle butine les fleurs pour le nectar et le pollen et fait pousser fruits et graines.",
    plantes: ["lavande", "thym", "romarin", "bourrache", "phacelie", "sarrasin", "trefle-blanc", "framboisier", "fraisier"], mois: [3, 4, 5, 6, 7, 8, 9, 10],
    faire: ["Plantez des fleurs mellifères (qui donnent du nectar) toute la saison.", "Mettez une soucoupe d'eau avec des cailloux."],
    eviter: ["Ne traitez jamais une plante en fleur, ni en pleine journée : si un traitement est vraiment nécessaire, faites-le le soir, hors floraison.", "Pas d'insecticide qui tue les abeilles."],
    danger: "Elle pique rarement. Son dard reste dans la peau et elle en meurt. Retirez-le vite en grattant à plat avec un ongle ou une carte (pas de pince), lavez au savon, mettez du froid. Si vous êtes allergique, ayez toujours vos médicaments sur vous. " + URG,
    mots: "abeille domestique miel ruche pollinisatrice butine piqure" });
  I({ id: "bourdon", nom: "Bourdons", latin: "Bombus", camp: "ami", svg: "aile4", taille: "1 à 2,5 cm environ",
    reco: "Gros insecte rond, tout velu, avec des bandes de couleur (jaune, noir, parfois orange ou blanc). Il vole en faisant un bruit grave.",
    role: "Amis. Ils pollinisent même par temps frais. Ils piquent rarement.",
    fait: "Ils butinent beaucoup de fleurs. Ils font vibrer certaines fleurs (comme la tomate) pour en faire tomber le pollen.",
    plantes: ["tomate", "tomate-cerise", "lavande", "bourrache", "consoude", "sauge", "aubergine", "myrtillier", "courgette"], mois: [3, 4, 5, 6, 7, 8, 9],
    faire: ["Laissez un coin d'herbe un peu haute et un tas de feuilles : les reines y cherchent un abri.", "Plantez des fleurs du printemps à l'automne."],
    eviter: ["Ne dérangez pas un nid dans le sol ou dans l'herbe.", "Pas d'insecticide."],
    danger: "Ils piquent rarement. En cas de piqûre, même conduite que pour l'abeille. " + URG,
    mots: "bourdon velu gros pollinisateur tomate bruit" });
  I({ id: "osmie", nom: "Osmies et abeilles solitaires", latin: "Osmia (osmie rousse, osmie cornue...)", camp: "ami", svg: "aile4", taille: "environ 1 cm",
    reco: "Petites abeilles sauvages trapues, brunes ou rousses, plus petites qu'une abeille domestique. Chacune vit seule. Elles logent dans des trous ou des tiges creuses.",
    role: "Amies. Elles pollinisent très bien les arbres fruitiers au printemps. Elles ne font pas de ruche.",
    fait: "Elles pondent dans des petits trous qu'elles remplissent de pollen puis ferment avec de la terre.",
    plantes: ["pommier-colonnaire", "cerisier-nain", "pecher-nain", "prunier-pot", "poirier-colonnaire", "fraisier", "framboisier", "myrtillier"], mois: [3, 4, 5, 6],
    signes: ["Des tiges ou trous bouchés par de la terre ou de la boue.", "On les voit surtout au printemps."],
    faire: ["Installez un hôtel à insectes : trous de 4 à 9 mm, non traversants, ou tiges creuses fermées au fond.", "Mettez-le au soleil, plein sud ou sud-est, à l'abri du vent.", "Gardez un coin de terre argileuse humide pour la boue."],
    eviter: ["Pas de briques percées avec de gros trous : elles conviennent mal.", "Ne peignez pas le bois."], gestes: [],
    danger: "Elles ne piquent presque jamais. Même conduite que pour l'abeille en cas de piqûre. " + URG,
    mots: "osmie abeille solitaire sauvage maconne hotel insectes pollinisation arbres fruitiers" });
  I({ id: "andrene", nom: "Abeilles de terre (andrènes)", latin: "Andrena", camp: "ami", svg: "aile4", taille: "environ 1 cm",
    reco: "Petites abeilles sauvages brunes, souvent velues. Elles creusent des trous dans un sol nu et sec, au soleil. Chaque trou est entouré d'un petit tas de terre fine, comme un mini volcan.",
    role: "Amies. Elles pollinisent beaucoup de fleurs, surtout au printemps. Elles ne piquent presque jamais.",
    fait: "Chaque femelle creuse son propre nid dans le sol.", mois: [3, 4, 5, 6],
    signes: ["Petits cônes de terre fine dans une zone de terre nue ou de pelouse clairsemée."],
    faire: ["Laissez un petit coin de terre nue, sèche et ensoleillée.", "Ne l'arrosez pas ni ne l'écrasez au printemps."], eviter: ["Ne comblez pas les trous."],
    danger: "Elles piquent très rarement. Même conduite que pour l'abeille en cas de piqûre. " + URG,
    mots: "andrene abeille terre sol nu monticule volcan sauvage", quiz: false });
  I({ id: "papillons", nom: "Papillons", latin: "Lepidoptera", camp: "ami", svg: "papillon", taille: "très variable",
    reco: "Insectes à quatre grandes ailes couvertes de petites écailles colorées. Ils boivent le nectar avec une longue \"langue\" roulée. Leurs larves sont des chenilles.",
    role: "Amis pour les fleurs, mais leurs chenilles mangent des feuilles. Quelques chenilles posent problème au potager (piéride du chou, pyrale du buis).",
    fait: "Les adultes pollinisent en butinant. Une chenille mange des feuilles puis devient papillon.",
    plantes: ["lavande", "agastache", "echinacee", "zinnia", "cosmos", "origan", "hysope"], mois: [3, 4, 5, 6, 7, 8, 9, 10],
    faire: ["Plantez des fleurs à nectar : lavande, origan, agastache, zinnia.", "Laissez un coin d'orties : beaucoup de chenilles s'en nourrissent."],
    eviter: ["Pas d'insecticide à large effet : il tue aussi les chenilles de papillons utiles."], maladies: ["chenilles"],
    mots: "papillon chenille pollinisateur nectar butine" });
  I({ id: "perce-oreille", nom: "Perce-oreille", latin: "Forficula auricularia", camp: "ami", svg: "perce", taille: "1 à 2 cm",
    reco: "Insecte brun-roux allongé, avec deux pinces au bout du ventre. Il se cache le jour et sort la nuit.",
    role: "Plutôt ami : il mange des pucerons. Mais il peut grignoter des fruits très mûrs (pêches, abricots) et des pétales (dahlias). Il n'entre pas dans les oreilles : c'est faux.",
    fait: "La nuit, il mange des pucerons et d'autres petits insectes, mais aussi des fruits mûrs ou abîmés et des pétales.",
    plantes: ["dahlia", "pecher-nain", "pommier-colonnaire", "rosier-pot"], mois: [3, 4, 5, 6, 7, 8, 9, 10],
    signes: ["Trous dans les pétales ou dans les fruits très mûrs, vus le matin."],
    faire: ["Chez les arbres fruitiers, un pot de fleurs retourné garni de paille le rassemble pendant la journée : vous le déplacez ensuite vers un arbre à pucerons.", "Sur les dahlias, retirez-le des fleurs le matin."],
    eviter: ["Ne le détruisez pas : il aide à manger les pucerons."], danger: "Ses pinces peuvent pincer un peu, sans danger.",
    maladies: ["pucerons"], mots: "perce oreille pince oreille forficule pinces pucerons dahlia fruit" });
  I({ id: "carabe", nom: "Carabes", latin: "Carabidae", camp: "ami", svg: "long", taille: "1 à 3 cm environ",
    reco: "Gros coléoptères noirs ou bleu-vert brillants, aux longues pattes. Ils courent vite sur le sol, surtout la nuit.",
    role: "Amis. Ce sont de grands mangeurs de limaces, d'escargots et de petites larves.",
    fait: "Ils chassent la nuit sur le sol. Ils aident à garder les limaces et les larves de taupins en petit nombre.",
    plantes: ["laitue", "fraisier", "hosta"], mois: [3, 4, 5, 6, 7, 8, 9, 10],
    faire: ["Gardez des pierres plates, du bois mort et des bandes d'herbe : ce sont leurs abris.", "Pas de piège à bière : il les tue aussi."],
    eviter: ["Pas de granulés anti-limaces à gogo : ils nuisent aux carabes.", "Ne les écrasez pas."], maladies: ["limaces-escargots"], gestes: ["limaces-pucerons"],
    mots: "carabe coleoptere noir limaces escargots chasse nuit" });
  I({ id: "staphylin", nom: "Staphylins", latin: "Staphylinidae", camp: "ami", svg: "long", taille: "quelques mm à 2 cm",
    reco: "Petit coléoptère noir ou brun très allongé. Ses ailes dures sont courtes et laissent voir l'arrière du ventre, qu'il relève parfois comme un scorpion.",
    role: "Amis. Ils chassent de petites proies dans la litière de feuilles.", fait: "Ils mangent des petits animaux du sol et des pucerons.",
    mois: [3, 4, 5, 6, 7, 8, 9, 10], faire: ["Gardez des feuilles mortes, des pierres et du bois mort."], eviter: ["Pas de piège à bière."],
    danger: "Rarement : certains peuvent donner une rougeur de la peau au contact. Lavez à l'eau et au savon si besoin.", mots: "staphylin coleoptere court ailes scorpion", quiz: false });
  I({ id: "araignees", nom: "Araignées", latin: "Araneae", camp: "ami", svg: "araignee", taille: "variable",
    reco: "Huit pattes (les insectes en ont six) et pas d'antennes. Certaines tissent une toile, d'autres chassent à l'affût ou à la course.",
    role: "Amies. Elles mangent de nombreux insectes, dont des ravageurs. Ce ne sont pas des insectes.",
    fait: "Elles capturent mouches, pucerons ailés, moustiques, chenilles.", mois: ALL,
    faire: ["Laissez les toiles dans les haies et sur les murs de la cour.", "Plantez des haies variées et gardez des tiges sèches."],
    eviter: ["Pas de produit chimique : elles meurent aussi."],
    danger: "La plupart sont sans danger pour l'humain. Une araignée peut pincer si on l'écrase contre la peau : lavez à l'eau et au savon. Appelez le 15 en cas de gêne pour respirer ou de gonflement important.",
    mots: "araignee toile arachnide huit pattes" });
  I({ id: "aphidius", nom: "Aphidius (guêpe minuscule)", latin: "Aphidius colemani, Aphidius ervi", camp: "ami", svg: "aile4", taille: "2 à 3 mm environ",
    reco: "Guêpe presque invisible. On voit surtout ses traces : des pucerons gonflés, dorés ou beige, comme des petites momies.",
    role: "Amie. Elle ne pique pas l'humain. Elle pond dans les pucerons.",
    fait: "La femelle pond un œuf dans un puceron. La larve grandit dedans et le tue. On voit ensuite une \"momie\" de puceron.",
    plantes: ["poivron", "aubergine", "concombre", "rosier-pot"], mois: [4, 5, 6, 7, 8, 9],
    signes: ["Quelques pucerons gonflés, de couleur beige ou dorée, avec un petit trou rond : c'est l'Aphidius."],
    faire: ["Si vous voyez des momies de pucerons, ne traitez pas.", "Fleurs en ombelles (fenouil, aneth, carotte à graines) pour nourrir les adultes."],
    eviter: ["Pas d'insecticide : il tue aussi l'Aphidius."], maladies: ["pucerons"], mots: "aphidius guepe parasitoide puceron momie parasite" });
  I({ id: "punaise-predatrice", nom: "Punaises prédatrices (Orius, Macrolophus)", latin: "Orius, Macrolophus", camp: "ami", svg: "punaise", taille: "2 à 4 mm environ",
    reco: "Toutes petites punaises, souvent noires à marques claires (Orius) ou vertes (Macrolophus). Elles piquent leurs proies.",
    role: "Amies : elles mangent thrips, œufs de petits insectes, aleurodes. Quelques espèces de punaises sont par contre nuisibles.",
    fait: "Orius chasse les thrips, Macrolophus les aleurodes et des œufs de petits papillons (par exemple la mineuse de la tomate).",
    plantes: ["poivron", "fraisier", "concombre", "tomate"], mois: [5, 6, 7, 8, 9],
    faire: ["Observez à la loupe avant de traiter.", "Plantez des fleurs variées pour leur pollen."], eviter: ["Pas d'insecticide."],
    danger: "Orius peut piquer très légèrement la peau, sans gravité.", maladies: ["thrips", "aleurodes-mouches-blanches"], mots: "orius macrolophus punaise predatrice thrips" });
  I({ id: "telephore", nom: "Téléphores (cantharides)", latin: "Cantharidae", camp: "ami", svg: "long", taille: "1 à 1,5 cm environ",
    reco: "Coléoptère mou et allongé, souvent brun-orangé et gris, vu sur les fleurs en été.",
    role: "Plutôt ami : il chasse de petits insectes (par exemple des pucerons). Ne pas le confondre avec la \"mouche espagnole\" des pharmacies.",
    fait: "On le voit sur les fleurs en été.", mois: [5, 6, 7, 8], faire: ["Laissez les fleurs sauvages."], eviter: ["Pas d'insecticide."], mots: "telephore cantharide coleoptere mou fleurs", quiz: false });
  I({ id: "libellule", nom: "Libellules", latin: "Odonata", camp: "ami", svg: "aile4", taille: "3 à 8 cm",
    reco: "Insecte très allongé aux quatre grandes ailes transparentes, tenues écartées au repos. Il vole vite autour de l'eau.",
    role: "Amies : elles mangent moustiques et petits insectes volants. Elles ne piquent pas.",
    fait: "Leurs larves vivent dans l'eau.", mois: [5, 6, 7, 8, 9], faire: ["Une mare ou un bac d'eau avec des plantes aquatiques peut les attirer."], eviter: ["Pas de poisson rouge dans une mare à insectes."], mots: "libellule demoiselle eau mare" });
  I({ id: "ver-de-terre", nom: "Vers de terre", latin: "Lumbricidae", camp: "ami", svg: "ver", taille: "quelques cm à 30 cm",
    reco: "Long ver rosé, sans pattes, qui vit dans le sol et sort quand il pleut.",
    role: "Amis. Ils ne sont ni insectes ni ravageurs. Ils font de la bonne terre.",
    fait: "Ils mangent des feuilles mortes, mélangent la terre et la rendent plus aérée.", mois: [3, 4, 5, 6, 9, 10, 11],
    faire: ["Paillez la terre.", "Mettez du compost mûr."], eviter: ["Pas de produit chimique sur la terre."], gestes: ["paillage", "compost-petit-espace"], mots: "ver de terre lombric sol aere compost", quiz: false });
  I({ id: "mille-pattes", nom: "Mille-pattes (lithobies) et iules", latin: "Lithobius, Julidae", camp: "ami", svg: "ver", taille: "1 à 4 cm environ",
    reco: "Les lithobies sont brun-rouge, aplaties, et courent vite (une paire de pattes par anneau). Les iules sont cylindriques, lents et s'enroulent en spirale (deux paires par anneau).",
    role: "À nuancer. Les lithobies sont des prédatrices utiles. Les iules mangent surtout du végétal en décomposition mais peuvent grignoter des fraises ou des semis.",
    fait: "Ils vivent sous les pierres et le bois.", plantes: ["fraisier"], mois: [4, 5, 6, 7, 8, 9, 10],
    faire: ["Gardez les abris, sauf près des semis et des fraises."], eviter: ["Ne les manipulez pas à mains nues si vous êtes sensible."],
    danger: "Une lithobie peut pincer si on la saisit, en général sans gravité.", mots: "mille pattes lithobie iule scolopendre", quiz: false });
  I({ id: "cloporte", nom: "Cloportes", latin: "Porcellio, Armadillidium", camp: "ami", svg: "cloporte", taille: "environ 1 cm",
    reco: "Petit animal gris à plaques, qui vit sous les pots et les pierres. Certains se roulent en boule. Ce n'est pas un insecte.",
    role: "Plutôt ami : il mange les déchets de plantes et aide le compost. Il peut grignoter de jeunes pousses en milieu très humide.",
    fait: "Il décompose le bois mort et les feuilles.", mois: [3, 4, 5, 6, 7, 8, 9, 10], faire: ["Gardez-les dans le compost."], eviter: ["Protégez les semis par un filet si besoin."], gestes: ["compost-petit-espace"],
    mots: "cloporte crustace boule gris humide compost", quiz: false });
  I({ id: "cetoine", nom: "Cétoine dorée", latin: "Cetonia aurata", camp: "ami", svg: "rond", taille: "1,5 à 2,5 cm",
    reco: "Gros scarabée vert métallique brillant, qui se pose sur les fleurs. Sa larve est blanche, en C, avec de toutes petites pattes.",
    role: "Plutôt amie. La larve améliore le compost. L'adulte grignote un peu des pétales, surtout de rosiers et d'arbres fruitiers (dégâts légers).",
    fait: "Sa larve vit dans le compost et mange la matière morte. Elle avance sur le dos ! Elle ne mange pas les racines (contrairement au ver blanc du hanneton).",
    plantes: ["rosier-pot", "pivoine"], mois: [5, 6, 7, 8, 9],
    signes: ["Larves blanches dans le compost, qui se déplacent sur le dos si on les pose sur une surface lisse."],
    faire: ["Laissez les larves dans le compost.", "Ne les confondez pas avec les vers blancs (grosse tête, longues pattes)."],
    eviter: ["Ne les écrasez pas par erreur."], gestes: ["compost-petit-espace"], maladies: ["vers-blancs-otiorhynque"],
    mots: "cetoine doree scarabee vert larve compost ver blanc dos hanneton" });
  I({ id: "guepe", nom: "Guêpes", latin: "Vespula", camp: "ami", svg: "aile4", taille: "1 à 2 cm",
    reco: "Jaune vif et noir, lisse, taille fine. Pas de poils, contrairement aux abeilles.",
    role: "Plutôt utiles : elles chassent chenilles et mouches pour nourrir leurs larves. Mais elles piquent facilement près du nid ou si on les menace, et viennent aux fruits sucrés.",
    fait: "Au printemps et en été, elles capturent des insectes. À la fin de l'été, elles cherchent du sucre.", mois: [4, 5, 6, 7, 8, 9, 10],
    faire: ["Gardez le calme, ne les chassez pas avec les bras.", "Couvrez les boissons sucrées dehors."],
    eviter: ["Ne touchez pas un nid : faites appel à un professionnel ou à la mairie s'il est gênant."],
    danger: "Elles peuvent piquer plusieurs fois. Désinfectez, mettez du froid, surveillez 30 minutes à 1 heure. " + URG, mots: "guepe jaune noir nid piqure fruits sucre" });
  I({ id: "ver-luisant", nom: "Ver luisant", latin: "Lampyris noctiluca", camp: "ami", svg: "larve", taille: "1 à 2 cm",
    reco: "La femelle ressemble à un petit ver brun aux anneaux. Elle brille en vert la nuit en été. Sa larve vit au sol.",
    role: "Ami : sa larve mange limaces et escargots.", fait: "Il mange des escargots et des limaces. Il aime les herbes hautes et les coins de friche.",
    mois: [6, 7, 8], faire: ["Évitez les lumières fortes et les produits contre les limaces."], eviter: ["Ne le ramassez pas."], gestes: ["limaces-pucerons"],
    mots: "ver luisant lampyre lumiere nuit escargots limaces", quiz: false });
  I({ id: "tachinaire", nom: "Tachinaires", latin: "Tachinidae", camp: "ami", svg: "mouche", taille: "5 à 15 mm",
    reco: "Mouches grises à poils raides sur l'abdomen, souvent vues sur les fleurs.",
    role: "Amies. Leurs larves vivent dans des chenilles ou des punaises et les tuent.", fait: "Elles aident à limiter des chenilles.", mois: [5, 6, 7, 8, 9], maladies: ["chenilles"],
    faire: ["Laissez des fleurs sauvages."], eviter: ["Pas d'insecticide."], mots: "tachinaire mouche grise parasite chenilles", quiz: false });
  I({ id: "cryptolaemus", nom: "Coccinelle des cochenilles (Cryptolaemus)", latin: "Cryptolaemus montrouzieri", camp: "ami", svg: "rond", taille: "environ 4 mm",
    reco: "Petite coccinelle noire et brun foncé, avec la tête et le bout du ventre orange-brun. Sa larve est blanche et poilue et ressemble à une cochenille farineuse.",
    role: "Amie des plantes d'intérieur et de serre : elle mange les cochenilles farineuses. On peut en acheter. Elle travaille bien au chaud.",
    fait: "Elle mange surtout les cochenilles farineuses. Son activité baisse quand il fait moins de 16 °C.",
    plantes: ["orchidee", "citronnier", "hoya", "cactus", "ficus"], mois: [4, 5, 6, 7, 8, 9],
    faire: ["Lâchez-la le soir sur une plante infestée, à l'intérieur ou au chaud.", "Ne la confondez pas avec une cochenille : la larve est plus mobile."],
    eviter: ["Ne traitez pas avec un insecticide avant, pendant et après le lâcher."], maladies: ["cochenilles"], gestes: ["traitement-bio"], mots: "cryptolaemus coccinelle cochenilles farineuses lacher interieur" });
  I({ id: "phytoseiulus", nom: "Acarien prédateur (Phytoseiulus)", latin: "Phytoseiulus persimilis", camp: "ami", svg: "petit", taille: "environ 0,5 mm",
    reco: "Minuscule acarien orange, en forme de poire, à peine visible. Il court vite sur les feuilles.",
    role: "Ami : il mange les araignées rouges. On peut en acheter. Il aime la chaleur et l'air un peu humide.",
    fait: "Il se nourrit des araignées rouges (acariens ravageurs).", plantes: ["haricot-nain", "concombre", "aubergine", "fraisier"], mois: [5, 6, 7, 8, 9],
    faire: ["Lâchez-le dès les premières toiles fines.", "Gardez l'air un peu humide."], eviter: ["Pas d'insecticide."], maladies: ["acariens-araignees-rouges"], mots: "phytoseiulus acarien predateur araignee rouge", quiz: false });
  I({ id: "encarsia", nom: "Encarsia (guêpe des aleurodes)", latin: "Encarsia formosa", camp: "ami", svg: "aile4", taille: "environ 0,6 mm",
    reco: "Guêpe minuscule, noire et jaune, presque invisible. On voit surtout les aleurodes parasités qui deviennent noirs.",
    role: "Amie : elle parasite les larves d'aleurodes (mouches blanches) des serres et des pièces chaudes. On peut en acheter.",
    fait: "Elle pond dans les larves d'aleurodes.", plantes: ["tomate", "concombre", "aubergine", "poivron"], mois: [4, 5, 6, 7, 8, 9],
    faire: ["Utilisez-la sous abri chaud (serre, véranda).", "Posez aussi des pièges jaunes pour surveiller."], eviter: ["Pas d'insecticide."], maladies: ["aleurodes-mouches-blanches"], mots: "encarsia formosa guepe aleurodes mouches blanches", quiz: false });

  /* ===================== INDÉSIRABLES ===================== */
  I({ id: "pucerons", nom: "Pucerons", latin: "Aphidoidea (par exemple Myzus persicae)", camp: "ennemi", svg: "petit", taille: "1 à 4 mm",
    reco: "Tout petits insectes mous en forme de poire, verts, noirs, gris ou jaunes, serrés en groupe sur les jeunes pousses et les boutons.",
    role: "Ennemis : ils sucent la sève. Mais ils nourrissent les coccinelles et les syrphes : en petit nombre, ils sont tolérables.",
    fait: "Ils sucent la sève, déforment les feuilles et laissent un miellat collant, sur lequel un champignon noir (fumagine) peut pousser.",
    plantes: ["rosier-pot", "rosier-grimpant", "capucine", "haricot-nain", "fraisier", "laurier-rose", "tomate", "laitue", "groseillier", "hibiscus-jardin", "pommier-colonnaire", "poivron"], mois: [3, 4, 5, 6, 7, 8, 9, 10],
    signes: ["Colonies sur les jeunes pousses.", "Feuilles enroulées ou déformées.", "Feuilles collantes et brillantes (miellat).", "Fourmis qui montent et descendent sur la tige."],
    faire: ["Écrasez-les à la main ou passez un jet d'eau assez fort.", "Coupez les pousses très touchées.", "Laissez les coccinelles, chrysopes et syrphes travailler.", "Si besoin, savon noir dilué, le soir, hors floraison. Attention : il tue aussi les auxiliaires, utilisez-le avec précaution."],
    eviter: ["Pas de traitement en pleine floraison : il peut tuer les abeilles.", "Pas trop d'engrais riche en azote : il fait pousser des tiges tendres qui les attirent."],
    maladies: ["pucerons", "fourmis"], gestes: ["limaces-pucerons", "traitement-bio"], mots: "puceron puceron vert noir miellat feuilles enroulees collantes colonie fourmis" });
  I({ id: "cochenille-farineuse", nom: "Cochenilles farineuses", latin: "Pseudococcidae (par exemple Planococcus citri)", camp: "ennemi", svg: "petit", taille: "3 à 5 mm",
    reco: "Petites boules blanches duveteuses, comme du coton, cachées à l'aisselle des feuilles et sur les tiges. Elles bougent lentement.",
    role: "Ennemies des plantes d'intérieur et d'agrumes.",
    fait: "Elles sucent la sève, affaiblissent la plante et laissent du miellat collant.",
    plantes: ["orchidee", "citronnier", "hoya", "cactus", "ficus", "laurier-rose"], mois: [3, 4, 5, 6, 7, 8, 9, 10, 11],
    signes: ["Petits flocons blancs comme du coton.", "Feuilles collantes.", "Feuilles qui jaunissent."],
    faire: ["Retirez-les à la main avec un coton-tige imbibé d'alcool ménager ou d'eau savonneuse (essayez d'abord sur une petite zone).", "Isolez la plante malade.", "Lâchez la coccinelle des cochenilles (Cryptolaemus) si la plante est au chaud."],
    eviter: ["Ne mettez pas la plante contre les autres tant qu'elle n'est pas nettoyée."],
    maladies: ["cochenilles"], gestes: ["traitement-bio"], mots: "cochenille farineuse coton blanc duvet orchidee citronnier" });
  I({ id: "cochenille-bouclier", nom: "Cochenilles à bouclier", latin: "Diaspididae et Coccidae", camp: "ennemi", svg: "petit", taille: "1 à 5 mm",
    reco: "Petites plaques rondes ou en virgule, brunes ou grises, collées sur les tiges et sous les feuilles. On croirait de petites écailles.",
    role: "Ennemies : elles sucent la sève et affaiblissent la plante.",
    fait: "Sous leur bouclier dur, elles sont protégées. Certaines laissent aussi du miellat.",
    plantes: ["laurier-sauce", "laurier-rose", "citronnier", "ficus", "camelia", "fusain"], mois: [3, 4, 5, 6, 7, 8, 9, 10],
    signes: ["Écailles collées sur les tiges et les feuilles.", "Feuilles collantes ou qui jaunissent."],
    faire: ["Grattez-les avec un ongle ou une brosse douce, puis nettoyez à l'eau savonneuse.", "Taillez les branches très touchées.", "Surveillez la plante chaque semaine."],
    eviter: ["Ne traitez pas en pleine floraison."], maladies: ["cochenilles"], gestes: ["traitement-bio"], mots: "cochenille bouclier ecailles virgule laurier rose agrumes" });
  I({ id: "aleurode", nom: "Aleurodes (mouches blanches)", latin: "Trialeurodes vaporariorum", camp: "ennemi", svg: "petit", taille: "environ 1,5 mm",
    reco: "Minuscules insectes blancs qui ressemblent à de petits papillons. Ils s'envolent en nuage quand on touche la plante.",
    role: "Ennemis des plantes sous abri et des légumes chauds.",
    fait: "Les adultes et les larves sucent la sève. Ils laissent du miellat collant.",
    plantes: ["tomate", "aubergine", "concombre", "chou-kale", "geranium", "poivron"], mois: [4, 5, 6, 7, 8, 9, 10],
    signes: ["Nuage de petits insectes blancs quand on secoue.", "Feuilles collantes.", "Petites écailles pâles sous les feuilles."],
    faire: ["Posez des pièges collants jaunes pour surveiller et en piéger.", "Passez un jet d'eau sous les feuilles ou aspirez-les le matin.", "Sous abri, utilisez la petite guêpe Encarsia ou des punaises prédatrices."],
    eviter: ["Pas d'insecticide qui tue les auxiliaires."], maladies: ["aleurodes-mouches-blanches"], gestes: ["traitement-bio"], mots: "aleurode mouche blanche nuage miellat serre tomate" });
  I({ id: "thrips", nom: "Thrips", latin: "Frankliniella occidentalis", camp: "ennemi", svg: "petit", taille: "1 à 2 mm",
    reco: "Insectes très fins, allongés, jaunes à bruns, à peine visibles. Ils vivent dans les fleurs et sous les feuilles.",
    role: "Ennemis : ils piquent les cellules des feuilles et des fleurs.",
    fait: "Ils laissent des traînées argentées sur les feuilles et de petites crottes noires. Les fleurs peuvent se déformer.",
    plantes: ["orchidee", "poireau", "oignon", "impatiens", "concombre", "rosier-pot"], mois: [4, 5, 6, 7, 8, 9, 10],
    signes: ["Traînées argentées sur les feuilles.", "Petits points noirs (crottes).", "Fleurs abîmées."],
    faire: ["Pièges collants bleus pour les surveiller.", "Gardez l'air un peu humide en intérieur.", "Laissez les punaises prédatrices (Orius) travailler."],
    eviter: ["Pas d'insecticide à large effet."], maladies: ["thrips"], gestes: ["traitement-bio"], mots: "thrips traînées argentees fleurs deformees crottes noires" });
  I({ id: "araignee-rouge", nom: "Araignées rouges (acariens)", latin: "Tetranychus urticae", camp: "ennemi", svg: "petit", taille: "environ 0,5 mm",
    reco: "Quasi invisibles : minuscules points rouges ou verdâtres sous les feuilles, avec de fins fils de toile.",
    role: "Ennemis : ce ne sont pas de vraies araignées mais des acariens. Ils aiment le chaud et l'air sec.",
    fait: "Ils piquent les cellules des feuilles, qui se couvrent de petits points jaunes, puis se dessèchent.",
    plantes: ["haricot-nain", "aubergine", "concombre", "fraisier", "citronnier", "rosier-pot"], mois: [5, 6, 7, 8, 9],
    signes: ["Petits points jaunes sur les feuilles.", "Fine toile sous les feuilles.", "Feuilles bronzées, sèches."],
    faire: ["Augmentez l'humidité en brumisant autour (pas sur les fleurs).", "Lavez les feuilles à l'eau.", "Lâchez l'acarien prédateur Phytoseiulus si besoin."],
    eviter: ["Ne laissez pas la plante dans l'air très sec près d'un radiateur."], maladies: ["acariens-araignees-rouges"], gestes: ["traitement-bio"], mots: "araignee rouge acarien toile points jaunes feuilles seches" });
  I({ id: "limace-escargot", nom: "Limaces et escargots", latin: "Arion, Deroceras, Cornu aspersum", camp: "ennemi", svg: "escargot", taille: "2 à 10 cm",
    reco: "Mollusques mous, sans pattes, qui laissent une traînée brillante. Les escargots ont une coquille, les limaces n'en ont pas.",
    role: "Ennemis des jeunes plantes. Ils ne sont pas des insectes. Ils aident un peu le compost.",
    fait: "La nuit et par temps humide, ils mangent les feuilles tendres et font des trous.",
    plantes: ["laitue", "hosta", "fraisier", "basilic", "courgette", "haricot-nain"], mois: [3, 4, 5, 6, 7, 8, 9, 10, 11],
    signes: ["Trous dans les feuilles.", "Traces brillantes d'argent.", "Jeunes plants coupés."],
    faire: ["Ramassez-les le soir ou à l'aube avec une lampe.", "Arrosez le matin et au pied, pas le soir.", "Entourez les jeunes plants d'un anneau, de cuivre ou de matière coupante.", "Gardez les auxiliaires : carabes, hérissons, crapauds, oiseaux."],
    eviter: ["Évitez les granulés bleus : certains sont très toxiques pour enfants, animaux et hérissons. Si vous devez en utiliser, choisissez du phosphate de fer, en dernier recours.", "Évitez les pièges à bière : ils tuent aussi carabes et hérissons."],
    animaux: "Les granulés anti-limaces peuvent empoisonner chiens et chats. Rangez-les hors de portée.", maladies: ["limaces-escargots"], gestes: ["limaces-pucerons"], mots: "limace escargot trou feuille bave traînée salade hosta" });
  I({ id: "doryphore", nom: "Doryphore", latin: "Leptinotarsa decemlineata", camp: "ennemi", svg: "rond", taille: "environ 1 cm",
    reco: "Coléoptère jaune rayé de noir. Sa larve est rouge-orangé, bombée, avec des points noirs sur les côtés. Les œufs orange sont sous les feuilles.",
    role: "Ennemi des pommes de terre et un peu des aubergines.", fait: "Larves et adultes mangent les feuilles.",
    plantes: ["pomme-de-terre", "aubergine", "tomate"], mois: [5, 6, 7, 8, 9],
    signes: ["Feuilles dévorées.", "Groupes d'œufs orange sous les feuilles."],
    faire: ["Ramassez les adultes, larves et œufs à la main.", "Surveillez chaque semaine."], eviter: ["Ne les laissez pas se multiplier en fin de culture."],
    maladies: ["doryphore"], mots: "doryphore colorado jaune raye pomme de terre larve rouge" });
  I({ id: "altise", nom: "Altises", latin: "Phyllotreta", camp: "ennemi", svg: "rond", taille: "2 à 3 mm",
    reco: "Minuscules coléoptères noirs, parfois rayés de jaune, qui sautent comme des puces quand on les touche.",
    role: "Ennemies des choux, radis et roquette.", fait: "Elles percent les feuilles de nombreux petits trous ronds.",
    plantes: ["radis", "roquette", "chou-kale", "moutarde-blanche", "aubergine"], mois: [4, 5, 6, 7, 8, 9],
    signes: ["Feuilles criblées de petits trous.", "Petits sauteurs noirs."],
    faire: ["Posez un voile anti-insecte dès le semis.", "Arrosez régulièrement : les altises aiment le sec."], eviter: ["Ne laissez pas la terre sèche."],
    maladies: ["altise"], mots: "altise puce de terre petits trous feuilles radis roquette chou sautent" });
  I({ id: "pieride", nom: "Piéride du chou", latin: "Pieris brassicae", camp: "ennemi", svg: "papillon", taille: "papillon de 5 à 6 cm d'envergure environ",
    reco: "Papillon blanc aux bouts d'ailes noirs. Sa chenille est jaune-vert avec des points noirs. Les œufs sont jaunes, en groupes, sous les feuilles.",
    role: "Ennemie du chou. Le papillon lui-même est inoffensif.", fait: "Les chenilles mangent les feuilles des choux et de la capucine.",
    plantes: ["chou-kale", "capucine", "roquette", "radis"], mois: [4, 5, 6, 7, 8, 9],
    signes: ["Feuilles rongées.", "Groupes d'œufs jaunes sous les feuilles.", "Chenilles jaune-vert."],
    faire: ["Retirez à la main les œufs et les chenilles.", "Couvrez les choux d'un filet à petites mailles.", "Laissez les oiseaux (mésanges) travailler."], eviter: ["Pas d'insecticide général."],
    maladies: ["chenilles"], mots: "pieride du chou papillon blanc chenille jaune verte chou capucine" });
  I({ id: "noctuelle", nom: "Noctuelles et vers gris", latin: "Noctuidae (par exemple Agrotis segetum)", camp: "ennemi", svg: "larve", taille: "3 à 5 cm",
    reco: "Chenilles grises ou brunes, épaisses, qui se roulent en C quand on les touche. Elles sortent la nuit et se cachent le jour dans la terre.",
    role: "Ennemies des jeunes plants.", fait: "Elles coupent les tiges à ras du sol et rongent les feuilles.",
    plantes: ["laitue", "tomate", "chou-kale", "poivron"], mois: [5, 6, 7, 8, 9, 10],
    signes: ["Jeunes plants coupés au pied.", "Feuilles rongées la nuit."],
    faire: ["Cherchez-les dans la terre au pied des plants, le matin.", "Mettez un collier de carton autour des jeunes plants."], eviter: ["Ne laissez pas de feuilles à terre qui les cachent."],
    maladies: ["chenilles"], mots: "noctuelle ver gris chenille coupe plant pied nuit" });
  I({ id: "otiorhynque", nom: "Otiorhynque (vers blancs des pots)", latin: "Otiorhynchus sulcatus", camp: "ennemi", svg: "long", taille: "adulte environ 1 cm",
    reco: "Adulte : charançon noir à museau court, qui ne vole pas. Larve : petit ver blanc en C, tête brune, dans la terre.",
    role: "Ennemi en pot et en pleine terre.", fait: "L'adulte grignote le bord des feuilles en demi-lune. Les larves rongent les racines et la plante se fane.",
    plantes: ["camelia", "rhododendron", "fusain", "cyclamen", "fraisier", "heuchere"], mois: [4, 5, 6, 7, 8, 9, 10],
    signes: ["Encoches en demi-lune sur les feuilles.", "Plante qui se fane malgré l'arrosage.", "Petits vers blancs dans la terre."],
    faire: ["Retirez les adultes la nuit à la lampe.", "En pots, déposez les nématodes en fin d'été ou début d'automne, quand le sol est assez chaud (14 °C au moins pour certains produits : lisez l'étiquette).", "Mettez une couche de feuilles mortes en paillage."], eviter: ["N'utilisez pas les nématodes si le sol est froid."],
    maladies: ["vers-blancs-otiorhynque"], mots: "otiorhynque charancon larve ver blanc racines pot camelia encoches feuilles" });
  I({ id: "charancon-fraisier", nom: "Charançon du fraisier et du framboisier", latin: "Anthonomus rubi", camp: "ennemi", svg: "long", taille: "2 à 3 mm",
    reco: "Petit coléoptère noir et gris à long museau pointu.", role: "Ennemi des fleurs de fraisier et de framboisier.",
    fait: "La femelle coupe les boutons de fleurs avec son museau et pond dedans. Les boutons tombent.",
    plantes: ["fraisier", "framboisier"], mois: [4, 5, 6], signes: ["Boutons de fleurs coupés qui pendent ou tombent."],
    faire: ["Ramassez et jetez à la poubelle (pas au compost) les boutons coupés.", "Secouez doucement les plants sur un tissu pour attraper les adultes."], eviter: ["Pas d'insecticide en floraison."],
    mots: "charancon fraisier framboisier boutons coupes museau" });
  I({ id: "tuta", nom: "Mineuse de la tomate", latin: "Tuta absoluta (aussi nommée Phthorimaea absoluta)", camp: "ennemi", svg: "papillon", taille: "papillon de moins de 1 cm environ",
    reco: "Petit papillon de nuit gris-brun. Sa larve est une toute petite chenille crème à rose qui vit dans la feuille.",
    role: "Ennemie de la tomate. Elle est présente en France depuis plusieurs années.", fait: "Sa larve creuse des galeries dans les feuilles, les tiges et les fruits.",
    plantes: ["tomate", "tomate-cerise", "aubergine", "pomme-de-terre", "poivron"], mois: [5, 6, 7, 8, 9, 10],
    signes: ["Taches blanchâtres puis brunes dans les feuilles.", "Galeries et petits trous dans les fruits, avec des crottes noires."],
    faire: ["Retirez et jetez à la poubelle les feuilles et fruits atteints.", "Couvrez d'un filet fin sous abri.", "En fin de saison, retirez tous les plants et déchets.", "Les punaises prédatrices (Macrolophus) aident sous abri."], eviter: ["Ne mettez pas les déchets de tomate atteints au compost."],
    mots: "tuta absoluta mineuse tomate galeries feuilles fruits papillon" });
  I({ id: "mouche-carotte", nom: "Mouche de la carotte", latin: "Chamaepsila rosae", camp: "ennemi", svg: "mouche", taille: "4 à 5 mm",
    reco: "Petite mouche noire à tête jaune-orangé. La larve est un ver crème dans la racine.",
    role: "Ennemie des carottes, du persil et du céleri.", fait: "Les larves creusent des galeries dans les racines.",
    plantes: ["carotte", "persil", "celeri-branche"], mois: [4, 5, 6, 7, 8, 9], signes: ["Feuilles rougeâtres ou qui se fanent.", "Galeries brunes dans les carottes."],
    faire: ["Posez un voile anti-insecte sur arceaux dès le semis.", "Éclaircissez avec soin et éloignez les plants arrachés : leur odeur peut attirer la mouche."], eviter: ["Ne laissez pas de carottes abîmées dans la terre."],
    maladies: ["mouche-carotte"], mots: "mouche de la carotte galeries racines carottes persil celeri ver" });
  I({ id: "pyrale-buis", nom: "Pyrale du buis", latin: "Cydalima perspectalis", camp: "ennemi", svg: "papillon", taille: "papillon de 4 cm d'envergure environ",
    reco: "Papillon blanc au bord brun, ou entièrement brun. La chenille est verte à bande noire, avec des points noirs, et fabrique des fils de soie entre les feuilles.",
    role: "Ennemie du buis. Arrivée en France en 2008. Trois générations par an.", fait: "Les chenilles mangent les feuilles en quelques jours et peuvent tuer le buis.",
    plantes: ["buis"], mois: [3, 4, 5, 6, 7, 8, 9, 10],
    signes: ["Feuilles rongées, buis qui sèche.", "Fils de soie.", "Crottes vert-noir sur les feuilles et au pied."],
    faire: ["Ramassez les chenilles à la main, souvent.", "Utilisez Bacillus thuringiensis (Btk), un produit naturel qui agit sur les chenilles (il touche aussi les chenilles de papillons : réservez-le au buis atteint), à renouveler à chaque génération.", "Installez des nichoirs à mésanges.", "Inspectez tout buis neuf avant de le planter."], eviter: ["Pas d'insecticide à large effet.", "Ne laissez pas les chenilles hiverner dans les feuilles mortes du buis."],
    maladies: ["pyrale-buis"], gestes: ["traitement-bio"], mots: "pyrale du buis chenille verte noire buis seche fils soie" });
  I({ id: "hanneton", nom: "Hanneton et vers blancs", latin: "Melolontha melolontha", camp: "ennemi", svg: "rond", taille: "adulte 2 à 3 cm environ",
    reco: "Adulte : gros scarabée brun aux antennes en éventail, qui vole le soir. Larve : gros ver blanc en C, tête brune, longues pattes.",
    role: "Ennemis : les larves mangent les racines.", fait: "Les vers blancs rongent les racines de laitue, fraisier et pomme de terre, et font jaunir la pelouse.",
    plantes: ["fraisier", "laitue", "pomme-de-terre"], mois: [4, 5, 6, 7, 8, 9, 10],
    signes: ["Plant qui se fane et s'arrache comme un bouchon.", "Plaques de pelouse jaunes qui se soulèvent."],
    faire: ["Retirez les vers blancs à la main en bêchant.", "Les oiseaux les mangent : ne les chassez pas.", "Ne les confondez pas avec les larves de cétoine (petite tête, courtes pattes), utiles."], eviter: ["Ne tuez pas les larves de cétoine."],
    maladies: ["vers-blancs-otiorhynque"], mots: "hanneton ver blanc larve racines scarabee brun pelouse" });
  I({ id: "taupin", nom: "Taupin (ver fil-de-fer)", latin: "Agriotes", camp: "ennemi", svg: "larve", taille: "larve 2 à 3 cm",
    reco: "Larve fine, dure, jaune-orangé, comme un petit fil de fer. L'adulte est un coléoptère brun qui saute en faisant un petit \"clic\".",
    role: "Ennemi des pommes de terre et des carottes.", fait: "Les larves percent des trous dans les tubercules et les racines.",
    plantes: ["pomme-de-terre", "carotte", "betterave"], mois: [4, 5, 6, 7, 8, 9, 10], signes: ["Petits trous ronds dans les pommes de terre.", "Galeries dans les carottes."],
    faire: ["Récoltez tôt.", "Ne plantez pas les pommes de terre juste après une prairie ou une pelouse.", "Laissez les carabes travailler."], eviter: ["Ne laissez pas les tubercules à la terre trop longtemps."],
    mots: "taupin ver fil de fer larve trous pommes de terre carottes" });
  I({ id: "tipule", nom: "Tipule (cousin géant)", latin: "Tipula paludosa", camp: "ennemi", svg: "mouche", taille: "adulte 2 à 3 cm",
    reco: "Adulte : sorte de très grand moustique aux longues pattes fines, inoffensif. Larve : ver gris sans pattes, épais, de 3 cm environ.",
    role: "Les adultes sont inoffensifs. Les larves sont des ennemies des racines.", fait: "Les larves rongent les racines et les jeunes plants.",
    plantes: ["laitue", "fraisier"], mois: [3, 4, 5, 9, 10, 11], signes: ["Jeunes plants coupés au pied.", "Plaques jaunes dans la pelouse."],
    faire: ["Retirez les larves à la main.", "Oiseaux et carabes les mangent."], eviter: ["Ne tuez pas les adultes : ils ne piquent pas."],
    mots: "tipule cousin geant moustique pattes longues larve grise racines pelouse" });
  I({ id: "punaise-diabolique", nom: "Punaise diabolique", latin: "Halyomorpha halys", camp: "ennemi", svg: "punaise", taille: "12 à 17 mm",
    reco: "Punaise brun marbré en forme de bouclier, avec des anneaux clairs sur les antennes et le bord du ventre à bandes claires.",
    role: "Ennemie des fruits et légumes. Elle ne pique pas l'humain.", fait: "Elle pique fruits et légumes, qui se déforment. En automne, elle entre dans les maisons pour passer l'hiver.",
    plantes: ["tomate", "aubergine", "poivron", "framboisier", "pommier-colonnaire", "hibiscus-jardin", "pecher-nain", "cerisier-nain"], mois: [4, 5, 6, 7, 8, 9, 10],
    signes: ["Fruits tachés ou déformés.", "Punaises brunes en groupe sur les fruits."],
    faire: ["Ramassez-les à la main (gants) ou aspirez-les, puis jetez-les.", "Bouchez les fentes de fenêtres en automne."], eviter: ["Pas d'insecticide général."],
    mots: "punaise diabolique marbree brune bouclier fruits maison automne" });
  I({ id: "sciaride", nom: "Moucherons du terreau (sciarides)", latin: "Sciaridae", camp: "ennemi", svg: "mouche", taille: "2 à 4 mm",
    reco: "Petits moucherons noirs et grêles qui volent autour des pots et courent sur la terre.",
    role: "Ennemis des semis et des plantes d'intérieur trop arrosées.", fait: "Leurs larves vivent dans la terre humide et peuvent grignoter de fines racines.",
    plantes: ["pothos", "monstera", "spathiphyllum", "philodendron", "saintpaulia"], mois: ALL,
    signes: ["Nuage de moucherons quand on arrose.", "Terre toujours humide."],
    faire: ["Laissez sécher la couche de surface entre deux arrosages.", "Posez des pièges collants jaunes dans le pot.", "Retirez la soucoupe pleine d'eau."], eviter: ["N'arrosez pas trop."],
    maladies: ["moucherons-terreau"], gestes: ["arrosage"], mots: "moucheron terreau sciaride mouches noires pot arrosage humide" });
  I({ id: "tenthrede", nom: "Tenthrède du groseillier", latin: "Nematus ribesii", camp: "ennemi", svg: "larve", taille: "larve environ 2 cm",
    reco: "Fausse chenille vert clair à petits points noirs, avec au moins six paires de fausses pattes sous le ventre. Elle mange les feuilles en groupe.",
    role: "Ennemie du groseillier et du cassis.", fait: "Les larves peuvent manger toutes les feuilles en quelques jours.",
    plantes: ["groseillier", "groseillier-maquereau", "cassissier"], mois: [4, 5, 6, 7, 8], signes: ["Feuilles rongées, en commençant au milieu de l'arbuste."],
    faire: ["Ramassez à la main ou faites tomber au jet d'eau.", "Le Bt (qui tue les vraies chenilles) ne marche pas sur elles."], eviter: ["Savon noir : prudence pour les auxiliaires."],
    mots: "tenthrede groseillier fausse chenille verte feuilles" });
  I({ id: "criocere-lis", nom: "Criocère du lis", latin: "Lilioceris lilii", camp: "ennemi", svg: "rond", taille: "6 à 8 mm environ",
    reco: "Petit coléoptère rouge vif brillant à tête noire. Sa larve se couvre de ses propres crottes noirâtres.",
    role: "Ennemi des lis et fritillaires.", fait: "Larves et adultes dévorent les feuilles et les fleurs.", mois: [4, 5, 6, 7, 8, 9],
    signes: ["Larve couverte de crottes noires sous les feuilles.", "Lis dévorés."], faire: ["Ramassez adultes et larves à la main."], eviter: ["Ne les laissez pas s'installer."],
    mots: "criocere du lis rouge coleoptere larve crottes lys" });
  I({ id: "mineuse-poireau", nom: "Mineuse du poireau", latin: "Phytomyza gymnostoma", camp: "ennemi", svg: "mouche", taille: "environ 3 mm",
    reco: "Petite mouche grise de 3 mm environ. La larve est jaune pâle et minuscule, dans la feuille.",
    role: "Ennemie du poireau, de la ciboulette, de l'oignon et de l'échalote.", fait: "Ses larves creusent des galeries dans les feuilles et les plants. Elle vole fin avril-fin mai et fin août-mi-octobre.",
    plantes: ["poireau", "ciboulette", "oignon", "echalote"], mois: [4, 5, 8, 9, 10], signes: ["Petits points blancs alignés sur les feuilles.", "Galeries blanchâtres puis brun-rose.", "Feuilles déformées."],
    faire: ["Posez un voile anti-insecte (maille de moins de 0,5 mm) sur arceaux avant les vols.", "Détruisez les plants atteints (poubelle, pas compost)."], eviter: ["Il n'existe pas de traitement qui guérit : les produits vendus contre les \"vers du poireau\" ne sont pas efficaces."],
    maladies: ["mouche-oignon-poireau"], mots: "mineuse du poireau mouche galeries feuilles poireau ciboulette oignon points blancs" });
  I({ id: "mouche-oignon", nom: "Mouche de l'oignon", latin: "Delia antiqua", camp: "ennemi", svg: "mouche", taille: "environ 7 mm",
    reco: "Mouche grise un peu allongée qui ressemble à une mouche domestique. Les larves sont des petits vers blancs dans le bulbe.",
    role: "Ennemie de l'oignon et de l'échalote.", fait: "Les larves mangent les bulbes, qui pourrissent.", plantes: ["oignon", "echalote", "poireau"], mois: [4, 5, 6, 7, 8, 9],
    signes: ["Feuilles jaunes qui se fanent.", "Bulbe mou avec des petits vers blancs."], faire: ["Posez un voile anti-insecte.", "Changez de place les oignons chaque année."], eviter: ["Ne laissez pas de bulbes malades au sol."],
    maladies: ["mouche-oignon-poireau"], mots: "mouche de l'oignon larves blanches bulbe pourriture" });
  I({ id: "fourmi", nom: "Fourmis", latin: "Formicidae", camp: "ennemi", svg: "petit", taille: "2 à 15 mm",
    reco: "Petits insectes noirs ou bruns, organisés en colonies, qui marchent en file.",
    role: "À nuancer : elles aèrent la terre, mais elles protègent et \"élèvent\" les pucerons pour leur miellat. Souvent un signe de pucerons.",
    fait: "Elles montent sur les plantes pour récolter le miellat des pucerons.", mois: [3, 4, 5, 6, 7, 8, 9, 10],
    signes: ["Colonne de fourmis sur la tige.", "Pucerons sous les feuilles."], faire: ["Traitez d'abord le problème de pucerons.", "Posez une bande collante autour de la tige d'un arbuste en pot."], eviter: ["Pas de poison : il peut nuire aux animaux."],
    maladies: ["fourmis", "pucerons"], mots: "fourmi fourmis colonne tige pucerons miellat", quiz: false });
  I({ id: "frelon-asiatique", nom: "Frelon asiatique", latin: "Vespa velutina", camp: "ennemi", svg: "aile4", taille: "2 à 3,5 cm",
    reco: "Thorax tout noir, ventre sombre avec une seule bande orange, bout des pattes jaune. Plus petit que le frelon européen. Son nid est un grand ballon de papier, souvent en haut d'un arbre.",
    role: "Ennemi des abeilles : il chasse les abeilles à l'entrée des ruches.", fait: "Il attrape des insectes, dont des abeilles.", mois: [4, 5, 6, 7, 8, 9, 10, 11],
    signes: ["Gros nid rond en papier, souvent dans un arbre.", "Frelons qui rôdent devant les ruches."],
    faire: ["N'approchez pas du nid : restez à plus de 5 mètres.", "Prévenez la mairie ou un professionnel : ne le détruisez pas vous-même.", "Évitez bruit et vibrations près du nid (tondeuse, taille-haie)."], eviter: ["Ne lancez rien dans le nid. Ne soufflez pas sur un frelon posé sur vous."],
    danger: "Il peut piquer plusieurs fois. En cas de piqûre : retirez les bagues si c'est sur la main, froid, désinfectant. " + URG, mots: "frelon asiatique nid ballon papier abeilles pattes jaunes", quiz: false });
  I({ id: "processionnaire", nom: "Chenille processionnaire du pin", latin: "Thaumetopoea pityocampa", camp: "ennemi", svg: "larve", taille: "jusqu'à 4 cm environ",
    reco: "Chenilles brunes très poilues qui avancent en file indienne. On voit leurs nids blancs, comme du coton, dans les pins.",
    role: "Ennemie des pins et DANGEREUSE : ses poils piquent.", fait: "Elle mange les aiguilles de pin. Ses poils urticants se détachent facilement.",
    mois: [1, 2, 3, 4, 5, 6, 10, 11, 12], signes: ["Nids blancs soyeux dans un pin.", "Chenilles en procession sur le sol."],
    faire: ["Ne touchez à rien. Même les chenilles mortes piquent.", "Si vous êtes touché : douche savonneuse, changez de vêtements, ne vous frottez pas les yeux.", "Appelez la mairie ou un professionnel pour retirer les nids."], eviter: ["Ne tentez pas de retirer un nid vous-même.", "Ne faites pas sécher du linge sous un pin atteint."],
    danger: "Les poils provoquent démangeaisons, rougeurs, yeux irrités, parfois gêne respiratoire. Appelez le 15 en cas de gêne pour respirer.",
    animaux: "Très dangereuse pour les chiens et chats : si votre animal lèche ou renifle une chenille, rincez à l'eau sans frotter et appelez un vétérinaire sans attendre.", mots: "processionnaire pin chenille urticante poils nid soie chien", quiz: false });

  D.insectes = L;
})();

/* Sources (pages vérifiées, liens externes affichés par la fiche). Même champ « sources » ({ titre, url }) que la toxicité et les engrais. */
(function () {
  var S = {"coccinelle":[{"titre":"RHS - Coccinelles","url":"https://www.rhs.org.uk/biodiversity/ladybirds"},{"titre":"UC IPM - Coccinelle à sept points (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/sevenspotted-lady-beetle/"}],"larve-coccinelle":[{"titre":"RHS - Coccinelles","url":"https://www.rhs.org.uk/biodiversity/ladybirds"}],"chrysope":[{"titre":"UC IPM - Chrysopes vertes (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/green-lacewings/"},{"titre":"RHS - Insectes et punaises utiles","url":"https://www.rhs.org.uk/wildlife/beneficial-insects-and-bugs"}],"hemerobe":[{"titre":"UC IPM - Hémérobes (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/brown-lacewings/"}],"syrphe":[{"titre":"RHS - Syrphes","url":"https://www.rhs.org.uk/biodiversity/hoverflies"},{"titre":"UC IPM - Syrphes (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/syrphids/"}],"abeille-domestique":[{"titre":"RHS - Les abeilles au jardin","url":"https://www.rhs.org.uk/wildlife/garden-bees"}],"bourdon":[{"titre":"RHS - Les abeilles au jardin","url":"https://www.rhs.org.uk/wildlife/garden-bees"}],"osmie":[{"titre":"RHS - Les abeilles au jardin","url":"https://www.rhs.org.uk/wildlife/garden-bees"}],"andrene":[{"titre":"RHS - Les abeilles au jardin","url":"https://www.rhs.org.uk/wildlife/garden-bees"}],"papillons":[{"titre":"RHS - Papillons au jardin","url":"https://www.rhs.org.uk/advice/profile?pid=649"}],"perce-oreille":[{"titre":"RHS - Perce-oreilles","url":"https://www.rhs.org.uk/biodiversity/earwigs"}],"carabe":[{"titre":"RHS - Carabes et staphylins","url":"https://www.rhs.org.uk/biodiversity/ground-beetles-and-rove-beetles"},{"titre":"UC IPM - Carabes prédateurs (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/predaceous-ground-beetles/"}],"staphylin":[{"titre":"RHS - Carabes et staphylins","url":"https://www.rhs.org.uk/biodiversity/ground-beetles-and-rove-beetles"}],"araignees":[{"titre":"UC IPM - Araignées (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/spiders/"}],"aphidius":[{"titre":"UC IPM - Guêpes parasites des pucerons, Aphidius (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/aphid-aphidius-parasitoids/"},{"titre":"RHS - Prédateurs des pucerons","url":"https://www.rhs.org.uk/biodiversity/aphid-predators"}],"punaise-predatrice":[{"titre":"UC IPM - Punaises pirates minuscules, Orius (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/minute-pirate-bugs/"},{"titre":"RHS - Lutte biologique au jardin","url":"https://www.rhs.org.uk/prevention-protection/biological-control-garden"}],"telephore":[{"titre":"UC IPM - Téléphores (cantharides) (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/soldier-beetles/"}],"libellule":[{"titre":"RHS - La faune au jardin (mare, libellules)","url":"https://www.rhs.org.uk/wildlife/in-gardens"}],"ver-de-terre":[{"titre":"RHS - Vers de terre","url":"https://www.rhs.org.uk/biodiversity/earthworms"}],"mille-pattes":[{"titre":"RHS - Chilopodes (lithobies)","url":"https://www.rhs.org.uk/biodiversity/centipedes"},{"titre":"RHS - Iules (mille-pattes)","url":"https://www.rhs.org.uk/biodiversity/millipedes"}],"cloporte":[{"titre":"RHS - Cloportes","url":"https://www.rhs.org.uk/biodiversity/woodlice"}],"cetoine":[{"titre":"RHS - Vers blancs et cétoines dans les massifs","url":"https://www.rhs.org.uk/biodiversity/chafer-grubs-in-garden-borders"}],"guepe":[{"titre":"RHS - Guêpes (et frelons)","url":"https://www.rhs.org.uk/biodiversity/wasps-including-hornets"}],"ver-luisant":[{"titre":"RHS - Éclairage au jardin et faune (vers luisants)","url":"https://www.rhs.org.uk/wildlife/garden-lighting-effects-on-wildlife"}],"tachinaire":[{"titre":"UC IPM - Mouches tachinaires (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/tachinid-flies/"}],"cryptolaemus":[{"titre":"UC IPM - Cryptolaemus, coccinelle des cochenilles (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/mealybug-destroyer/"},{"titre":"RHS - Lutte biologique au jardin","url":"https://www.rhs.org.uk/prevention-protection/biological-control-garden"}],"phytoseiulus":[{"titre":"UC IPM - Acariens prédateurs Phytoseiulus (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/phytoseiulus-predatory-mites/"},{"titre":"RHS - Lutte biologique au jardin","url":"https://www.rhs.org.uk/prevention-protection/biological-control-garden"}],"encarsia":[{"titre":"UC IPM - Encarsia formosa, guêpe des aleurodes (page en anglais)","url":"https://ipm.ucanr.edu/natural-enemies/whitefly-encarsia-formosa-parasitoid/"},{"titre":"RHS - Lutte biologique au jardin","url":"https://www.rhs.org.uk/prevention-protection/biological-control-garden"}],"pucerons":[{"titre":"RHS - Pucerons","url":"https://www.rhs.org.uk/biodiversity/aphids"}],"cochenille-farineuse":[{"titre":"RHS - Cochenilles farineuses","url":"https://www.rhs.org.uk/biodiversity/mealybug"}],"cochenille-bouclier":[{"titre":"RHS - Cochenilles","url":"https://www.rhs.org.uk/biodiversity/scale-insects"},{"titre":"RHS - Cochenille molle et fumagine","url":"https://www.rhs.org.uk/biodiversity/soft-scale"}],"aleurode":[{"titre":"RHS - Aleurode de serre (mouche blanche)","url":"https://www.rhs.org.uk/biodiversity/glasshouse-whitefly"}],"thrips":[{"titre":"RHS - Thrips","url":"https://www.rhs.org.uk/biodiversity/thrips"}],"araignee-rouge":[{"titre":"RHS - Acarien rouge de serre (araignée rouge)","url":"https://www.rhs.org.uk/biodiversity/glasshouse-red-spider-mite"}],"limace-escargot":[{"titre":"RHS - Limaces et escargots","url":"https://www.rhs.org.uk/biodiversity/slugs"},{"titre":"RHS - Limaces et escargots au jardin","url":"https://www.rhs.org.uk/biodiversity/slugs-and-snails"}],"doryphore":[{"titre":"EPPO Global Database - Doryphore (Leptinotarsa decemlineata)","url":"https://gd.eppo.int/taxon/LPTNDE"}],"altise":[{"titre":"RHS - Altises des crucifères","url":"https://www.rhs.org.uk/biodiversity/flea-beetles-on-brassicas-and-allied-plants"}],"pieride":[{"titre":"RHS - Chenilles du chou (piérides, noctuelles)","url":"https://www.rhs.org.uk/biodiversity/cabbage-caterpillars"}],"noctuelle":[{"titre":"RHS - Noctuelles (vers gris)","url":"https://www.rhs.org.uk/biodiversity/cutworms"}],"otiorhynque":[{"titre":"RHS - Otiorhynque (charançon de la vigne)","url":"https://www.rhs.org.uk/biodiversity/vine-weevil"}],"charancon-fraisier":[{"titre":"EPPO Global Database - Charançon du framboisier et du fraisier (Anthonomus rubi)","url":"https://gd.eppo.int/taxon/ANTHRU"}],"tuta":[{"titre":"EPPO Global Database - Mineuse de la tomate (Tuta absoluta)","url":"https://gd.eppo.int/taxon/GNORAB"}],"mouche-carotte":[{"titre":"RHS - Mouche de la carotte","url":"https://www.rhs.org.uk/biodiversity/carrot-fly"}],"pyrale-buis":[{"titre":"RHS - Pyrale du buis","url":"https://www.rhs.org.uk/biodiversity/box-tree-caterpillar"}],"hanneton":[{"titre":"RHS - Vers blancs (larves de hannetons et apparentés) dans les pelouses","url":"https://www.rhs.org.uk/biodiversity/chafer-grubs-in-lawns"},{"titre":"RHS - Vers blancs et cétoines dans les massifs","url":"https://www.rhs.org.uk/biodiversity/chafer-grubs-in-garden-borders"}],"taupin":[{"titre":"RHS - Taupins (vers fil-de-fer)","url":"https://www.rhs.org.uk/biodiversity/wireworms"}],"tipule":[{"titre":"RHS - Tipules (larves)","url":"https://www.rhs.org.uk/biodiversity/leatherjackets"}],"punaise-diabolique":[{"titre":"EPPO Global Database - Punaise diabolique / marbrée (Halyomorpha halys)","url":"https://gd.eppo.int/taxon/HALYHA"}],"sciaride":[{"titre":"RHS - Moucherons du terreau (sciarides)","url":"https://www.rhs.org.uk/biodiversity/fungus-gnats"}],"tenthrede":[{"titre":"RHS - Tenthrède du groseillier","url":"https://www.rhs.org.uk/biodiversity/gooseberry-sawfly"}],"criocere-lis":[{"titre":"RHS - Criocère du lis","url":"https://www.rhs.org.uk/biodiversity/lily-beetle"}],"mineuse-poireau":[{"titre":"RHS - Mineuse des alliacées (poireau)","url":"https://www.rhs.org.uk/biodiversity/allium-leaf-miner"}],"mouche-oignon":[{"titre":"RHS - Mouche de l'oignon","url":"https://www.rhs.org.uk/biodiversity/onion-fly"}],"fourmi":[{"titre":"RHS - Fourmis","url":"https://www.rhs.org.uk/biodiversity/ants"}],"frelon-asiatique":[{"titre":"Muséum national d'histoire naturelle (INPN) - Frelon asiatique","url":"https://frelonasiatique.mnhn.fr/"}],"processionnaire":[{"titre":"EPPO Global Database - Processionnaire du pin (Thaumetopoea pityocampa)","url":"https://gd.eppo.int/taxon/THAUPI"}]};
  (((window.TIFA_DATA||{}).insectes) || []).forEach(function (x) { if (x && S[x.id] && !x.sources) x.sources = S[x.id]; });
})();
