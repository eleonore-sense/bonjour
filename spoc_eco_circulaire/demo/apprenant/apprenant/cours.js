// =====================================================================
// DONNÉES DU COURS : menu, chapitres, parties, pages
// Une modification ici s'applique à toutes les pages.
// Ajouter un chapitre : voir modeles/modeles.html, « nouveau chapitre ».
// =====================================================================

const COURS = {

  // ---------- Boutons ronds du menu ----------
  boutons: [
    { id: 'retour',       texte: "retour à l'accueil", lien: 'accueil.html', image: 'dessin/picto/maison.svg' },
    { id: 'fiche_notion', texte: 'fiches notions',     lien: '#', image: 'dessin/picto/notion.svg', hauteurImage: '28px' },
    { id: 'glossaire',    texte: 'glossaire',          lien: '#', image: 'dessin/picto/loupe.svg',  hauteurImage: '28px' },
  ],

  // ---------- Étapes de la démarche (chapitre 3, III) : <body data-etape="B"> ----------
  etapesDemarche: [
    { lettre: 'A', nom: 'avant-projet et cadrage',   dessin: 'dessin/chap_3/III/1/cadrer.svg' },
    { lettre: 'B', nom: 'analyser',                  dessin: 'dessin/chap_3/III/1/analyser.svg' },
    { lettre: 'C', nom: 'imaginer',                  dessin: 'dessin/chap_3/I/1/multiacteur/recherche_developpement.svg' },
    { lettre: 'D', nom: 'sélectionner',              dessin: 'dessin/chap_3/III/1/selectionner.svg' },
    { lettre: 'E', nom: 'réaliser',                  dessin: 'dessin/chap_3/III/1/realiser.svg' },
    { lettre: 'F', nom: 'communiquer et capitaliser', dessin: 'dessin/chap_3/III/1/communiquer.svg' },
  ],
  // ---------- Carapaces de Berny, dans l'ordre des chapitres ----------
  // (même ordre que l'input « coquille » dans Rive : 1 = chewing-gum… 10 = coquille verte)
  carapaces: ['chewing_gum', 'noix_de_coco', 'pot_de_confiture', 'tasse', 'coquille_violette',
              'cornet', 'gobelet', 'pot_de_fleur', 'canette', 'coquille_verte'],

  // ---------- Chapitres, dans l'ordre : on peut les déplacer librement ----------
  // le numéro et la carapace suivent la place dans la liste
  // partie : { section, nom, duree, lien } ou pages: [...] si plusieurs pages ; etoile: true = activité
  chapitres: [
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
    {
      titre: 'concevoir autrement<br>les produits et services',
      fiches: '#',
      parties: [
        // I.
        { section: "Qu'est-ce que l'éco-conception ?", nom: "Définitions et grands principes", duree: '10 min', lien: 'chap_3/chap3_I_1.html' },
        { section: "Qu'est-ce que l'éco-conception ?", nom: "Les réglementations liées à l'éco-conception", duree: '5 min', lien: 'chap_3/chap3_I_2.html' },
        { section: "Qu'est-ce que l'éco-conception ?", nom: "Activité : les niveaux d'éco-conception", duree: '15 min', lien: 'chap_3/chap3_I_3.html', etoile: true },
        // II.
        { section: "Éco-solutions et outils de l'éco-conception", nom: "Des éco-solutions à chaque étape du cycle de vie", duree: '20 min', lien: 'chap_3/chap3_II_1.html' },
        { section: "Éco-solutions et outils de l'éco-conception", nom: "Activité : les éco-solutions et la roue de Brezet", duree: '', lien: 'chap_3/chap3_II_2.html', etoile: true },
        { section: "Éco-solutions et outils de l'éco-conception", nom: "Les outils de l'éco-conception", duree: '', lien: 'chap_3/chap3_II_3.html' },
        { section: "Éco-solutions et outils de l'éco-conception", nom: "Activité : à chaque situation son outil", duree: '', lien: 'chap_3/chap3_II_4.html', etoile: true },
        // III.
        { section: "Appliquer une démarche d'éco-conception", nom: "Les étapes d'une démarche d'éco-conception", duree: '15 min',
          pages: ['chap_3/chap3_III_1.html', 'chap_3/chap3_III_2.html', 'chap_3/chap3_III_3.html', 'chap_3/chap3_III_4.html', 'chap_3/chap3_III_5.html', 'chap_3/chap3_III_6.html'] },
        { section: "Appliquer une démarche d'éco-conception", nom: "Témoignage : mettre en place une démarche", duree: '', lien: 'chap_3/chap3_III_7.html' },
        // IV.
        { section: "Appliquer une démarche d'éco-conception", nom: "Activité : cas d'étude d'un smartphone", duree: '30 min', etoile: true,
          pages: ['chap_3/chap3_IV_1.html', 'chap_3/chap3_IV_2.html', 'chap_3/chap3_IV_3.html'] },
        // V.
        { section: "Conclusion", nom: "Conclusion", duree: '', lien: 'chap_3/chap3_V.html' },
      ],
    },
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
    { titre: 'titre du chapitre', fiches: '#', parties: [] },
  ],
};

COURS.chapitres.forEach((c, i) => { c.numero = i + 1; });


// ---------- Progression de départ (les parties faites sont ensuite gardées par memoire.js) ----------
const PROGRESSION = {
  chapitresTermines: [1, 2],
  partiesFaites: {
    3: [],
  },
};
