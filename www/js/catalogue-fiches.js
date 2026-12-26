/* Tifa Nature - fiches complètes du catalogue, aspect au fil des saisons, et catalogue à parcourir pièce par pièce.
   Champs de T.D.fiches[id] : 0 origine, 1 hauteur cm, 2 feuillage, 3 couleurs des fleurs, 4 mois de floraison, 5 froid supporté, 6 lumière, 7 eau, 8 conseil d'eau, 9 terre,
   10 litres du pot, 11 lieu, 12 semis, 13 plantation, 14 taille, 15 récolte, 16 multiplication, 17 la reconnaître, 18 saisons, 19 à ne pas confondre, 20 conseil, 21 danger, 22 comestible. */
(function () {
  'use strict';
  var T = window.T, C = T.catalogue, F = T.D.fiches || {}, e = function (x) { return T.esc(x); };
  var FEUIL = { P: 'Garde ses feuilles toute l\'année', C: 'Perd ses feuilles en hiver', A: 'Vit une seule saison', D: 'Disparaît en hiver, puis repart au printemps', S: 'Ses feuilles disparaissent en été' };
  var LUM = { S: ['plein_soleil', '6 heures de soleil ou plus'], M: ['mi_ombre', 'Mi-ombre, ou lumière vive sans soleil direct'], O: ['ombre', 'Ombre ou lumière douce'] }, EAU = { F: 'faible', M: 'moyen', E: 'eleve' };
  function mois(s) { return String(s || '').split(',').map(Number).filter(function (x) { return x >= 1 && x <= 12; }); }
  function su(x) { return x !== undefined && x !== '' && x !== '?' && x !== '-'; }
  C.detail = function (p) { return p ? F[p.id] || null : null; };
  /* saison du mois donné : 0 printemps, 1 été, 2 automne, 3 hiver */
  C.saison = function (m) { m = m || T.monthNow(); return m >= 3 && m <= 5 ? 0 : (m >= 6 && m <= 8 ? 1 : (m >= 9 && m <= 11 ? 2 : 3)); };
  C.saisons = function (p) {
    var f = C.detail(p), o = ['', '', '', '']; if (!f) return null;
    ['Printemps', 'Été', 'Automne', 'Hiver'].forEach(function (n, i) { var r = f[18].match(new RegExp(n + '\\s*:\\s*([^;]+)')); if (r) o[i] = r[1].trim().replace(/\.$/, ''); });
    return o;
  };
  C.hauteur = function (p) { var f = C.detail(p), r = f && /^(\d+)-(\d+)$/.exec(f[1]); return r ? [+r[1], +r[2]] : null; };
  function dit(c) { return c >= 100 ? String(Math.round(c / 10) / 10).replace('.', ',') + ' m' : c + ' cm'; }
  function haut(p) { var h = C.hauteur(p); return h ? 'de ' + dit(h[0]) + ' à ' + dit(h[1]) : ''; }
  /* Familles de couleurs, pour comparer avec ce que la personne voit */
  var FAM = [['blanc', /blanc|creme|ivoire/], ['jaune', /jaune|dore/], ['orange', /orange|abricot|saumon|corail/], ['rose', /rose|magenta|fuchsia/], ['rouge', /rouge|carmin|cramoisi|ecarlate|bordeaux/], ['violet', /violet|mauve|lilas|pourpre|lavande/], ['bleu', /bleu/], ['vert', /vert/]];
  C.couleurs = function (p) { var f = C.detail(p); if (!f || !su(f[3])) return null; var n = T.norm(f[3]); return FAM.filter(function (x) { return x[1].test(n); }).map(function (x) { return x[0]; }); };

  /* Complète une fiche construite d'après le type (catalogue.js) avec les vraies données de la plante */
  C.completer = function (p) {
    var f = F[p.id]; if (!f) return p;
    var h = haut(p), t = p.typeNom, l = f[11];
    p.description = t + (su(f[0]) ? '. Origine : ' + f[0] : '') + '.' + (h ? ' Taille : ' + h + '.' : '');
    if (LUM[f[6]]) { p.soleilIdeal = LUM[f[6]][0]; p.soleil = f[6] === 'S' ? ['plein_soleil', 'mi_ombre'] : (f[6] === 'O' ? ['ombre', 'mi_ombre'] : ['mi_ombre']); p.heuresSoleil = l === 'I' && f[6] === 'S' ? 'Le plus de lumière possible, près d\'une fenêtre' : LUM[f[6]][1]; }
    if (EAU[f[7]]) p.arrosage = { frequence: EAU[f[7]], conseil: su(f[8]) ? f[8] : p.arrosage.conseil };
    if (su(f[9])) p.sol = f[9];
    if (typeof f[10] === 'number') p.pot = f[10] ? { possible: true, volumeLitres: f[10], conseil: 'Pot percé. Ne laissez pas d\'eau dans la soucoupe.' } : { possible: false, volumeLitres: 0, conseil: 'Elle a besoin de place.' };
    p.interieur = l === 'I' || l === 'D'; p.exterieur = l === 'E' || l === 'D';
    p.semis = mois(f[12]); p.plantation = mois(f[13]); p.floraison = mois(f[4]); p.taille = mois(f[14]); p.recolte = mois(f[15]);
    if (typeof f[5] === 'number') {
      p.rusticite = f[5] < 0 ? 'Supporte jusqu\'à environ ' + String(f[5]).replace('-', '−') + ' degrés.' : 'Ne supporte pas le gel : garder au-dessus de ' + f[5] + ' degrés.';
      p.hivernage = f[5] >= 0 ? (l === 'E' ? 'Elle ne passe pas l\'hiver dehors là où il gèle.' : 'La garder à l\'abri dans une pièce claire, avec moins d\'eau.') : (f[5] > -8 ? 'Dans les régions froides, la rentrer ou la protéger avec un voile.' : 'Elle peut rester dehors dans la plupart des régions.');
    }
    if (su(f[20])) p.conseils = [f[20]].concat(p.conseils.slice(0, 2));
    var d = String(f[21]).charAt(0), note = String(f[21]).replace(/^[0-3?]\s*;?\s*/, '');
    if (/[123]/.test(d)) p.toxique = { chatChien: true, note: (note ? note.charAt(0).toUpperCase() + note.slice(1) + '. ' : '') + 'Gardez-la hors de portée des enfants et des animaux.', grave: d === '3', leger: d === '1' };
    return p;
  };

  /* Carte « La reconnaître », sur toutes les fiches */
  T.fichePlus = T.fichePlus || [];
  T.fichePlus.unshift(function (p) {
    var f = C.detail(p); if (!f) return '';
    var s = C.saisons(p), i = C.saison(), h = '<div class="card"><h3>La reconnaître, saison par saison</h3>', kv = '', com = String(f[22] || '');
    if (su(f[17])) h += '<p>' + e(f[17]) + '</p>';
    if (su(f[19])) h += '<div class="notice warn"><b>À ne pas confondre :</b> ' + e(f[19]) + '</div>';
    if (s) h += '<dl class="kv saisons">' + ['Printemps', 'Été', 'Automne', 'Hiver'].map(function (n, k) { return s[k] ? '<dt' + (k === i ? ' class="ici"' : '') + '>' + n + '</dt><dd' + (k === i ? ' class="ici"' : '') + '>' + e(s[k].charAt(0).toUpperCase() + s[k].slice(1)) + (k === i ? ' <b>(en ce moment)</b>' : '') + '</dd>' : ''; }).join('') + '</dl>';
    [['Taille adulte', haut(p)], ['Feuillage', FEUIL[f[2]]], ['Fleurs', su(f[3]) ? f[3].replace(/,\s*/g, ', ') : ''], ['Origine', su(f[0]) ? f[0] : ''], ['La multiplier', su(f[16]) ? f[16] : '']].forEach(function (x) { if (x[1]) kv += '<dt>' + x[0] + '</dt><dd>' + e(x[1].charAt(0).toUpperCase() + x[1].slice(1)) + '</dd>'; });
    if (kv) h += '<h4>Sa carte d\'identité</h4><dl class="kv">' + kv + '</dl>';
    if (p.simple) {
      var d = String(f[21]).charAt(0);
      h += '<h4>Danger et cuisine</h4><p>' + (/[123]/.test(d) ? '<b>' + (d === '3' ? 'Très toxique, peut tuer' : (d === '2' ? 'Toxique' : 'Irritante ou un peu toxique')) + '.</b> ' + e(p.toxique.note) : 'Aucun danger connu, mais ce n\'est pas vérifié : par prudence, gardez-la loin des enfants et des animaux.') + '</p>' +
        (com === '?' ? '<p>Ne la mangez pas.</p>' : (/^non/i.test(com) ? '<p>Elle ne se mange pas.</p>' : (com ? '<p>En cuisine : ' + e(com.charAt(0).toLowerCase() + com.slice(1)) + '. Ne mangez jamais une plante reconnue seulement par photo.</p>' : '')));
    }
    return h + '</div>';
  });

  /* ---------- Le catalogue, pièce par pièce ---------- */
  var CAT = { legume: 'L', aromatique: 'H', fleur: 'V', arbuste: 'B', grimpante: 'G', interieur: 'T', fruitier: 'F', succulente: 'K', ombre: 'V' };
  var RAYONS = [['maison', 'Dans la maison', 'Plantes vertes, fleuries, orchidées', function (t, p) { return p.interieur && !/[LFSO]/.test(t); }], ['fleurs', 'Fleurs du jardin', 'Vivaces, annuelles, bulbes', function (t, p) { return /[NVU]/.test(t) || (/[TIJ]/.test(t) && !p.interieur) || !t; }], ['arbustes', 'Arbustes et grimpantes', 'Haies, massifs, murs', 'BG'], ['arbres', 'Arbres et conifères', 'Du jardin et des parcs', 'AC'],
    ['potager', 'Potager et aromatiques', 'Légumes, herbes de cuisine', 'LH'], ['fruits', 'Arbres et arbustes à fruits', 'Verger et petits fruits', 'F'], ['grasses', 'Cactus et plantes grasses', 'Dedans et dehors', 'K'], ['soleil', 'Palmiers et plantes exotiques', 'À protéger du froid', 'XP'], ['fraiches', 'Fougères, herbes, plantes d\'eau', 'Graminées, bassin, carnivores', 'EMQZ'], ['sauvages', 'Plantes sauvages', 'Chemins, prés et sous-bois', 'SO']];
  var tout = null;
  function plantes() {
    if (tout) return tout; var vus = {}; tout = [];
    T.D.plantes.forEach(function (p) { vus[p.id] = 1; tout.push({ p: p, t: CAT[p.categorie] || 'V' }); });
    C.liste.forEach(function (x) { if (!x.noms.length) return; var p = C.plante(x); if (!p || vus[p.id]) return; vus[p.id] = 1; tout.push({ p: p, t: x.type }); });
    tout.sort(function (a, b) { return a.p.nom.localeCompare(b.p.nom, 'fr'); }); return tout;
  }
  C.rayon = function (k) { var r = RAYONS.filter(function (x) { return x[0] === k; })[0]; if (!r) return null; return { nom: r[1], l: plantes().filter(function (x) { return typeof r[3] === 'string' ? x.t && r[3].indexOf(x.t) >= 0 : r[3](x.t, x.p); }).map(function (x) { return x.p; }) }; };
  C.rayons = RAYONS.map(function (r) { return r[0]; });
  T.route(/^\/catalogue$/, 'trouver', function () {
    return { title: 'Toutes les plantes', html: '<p>' + C.total + ' plantes, chacune avec sa fiche. Choisissez un endroit.</p><div class="big-grid">' + RAYONS.map(function (r) { return '<a class="big" href="#/catalogue/' + r[0] + '"><b>' + e(r[1]) + '</b><span>' + C.rayon(r[0]).l.length + ' plantes. ' + e(r[2]) + '</span></a>'; }).join('') + '</div><a class="btn block" style="margin-top:.8rem" href="#/trouver">Chercher par son nom</a>' };
  });
  T.route(/^\/catalogue\/([a-z]+)$/, 'trouver', function (m) {
    var r = C.rayon(m[1]); if (!r) return { title: 'Toutes les plantes', html: '<div class="notice warn">Cette page n\'existe pas. <a href="#/catalogue">Voir toutes les plantes</a></div>' };
    var L = {}, o = []; r.l.forEach(function (p) { var k = T.norm(p.nom).charAt(0).toUpperCase(); if (!L[k]) { L[k] = []; o.push(k); } L[k].push(p); });
    var cur = o.indexOf(C.lettre) >= 0 ? C.lettre : o[0];
    return { title: r.nom, html: '<p>' + r.l.length + ' plantes. Touchez la première lettre.</p><div class="chips lettres">' + o.map(function (k) { return '<button class="chip' + (k === cur ? ' on' : '') + '" data-act="catlettre" data-val="' + k + '" aria-pressed="' + (k === cur) + '">' + k + '</button>'; }).join('') + '</div>' + (L[cur] || []).map(T.search.item).join('') };
  });
  T.act.catlettre = function (el) { C.lettre = el.getAttribute('data-val'); T.render(true); };
})();
