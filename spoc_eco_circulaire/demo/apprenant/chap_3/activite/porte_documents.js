// =====================================================================
// PORTE-DOCUMENTS : les réponses des missions, à revoir à tout moment
// =====================================================================

(function () {

  const CLE = 'athentech_porte_documents';
  const PAGE_MISSION_1 = 'chap3_IV_1.html';
  const DUREE_VOL = 700;
  const DUREE_BULLE = 10000;

  const TEXTES = {
    apparition: 'Hey !! Ici tu peux retrouver tes réponses, ça pourrait te servir pour la suite de ta mission !',
    enjeux: 'J’ai rempli ton porte-documents !',
  };

  const RUBRIQUES = [
    'Stratégie de l’entreprise', 'Clients', 'Concurrents', 'Réglementations',
    'Marges de manœuvre', 'Impacts environnementaux', 'Enjeux sociaux',
  ];

  const LOGO = `
    <svg class="pd_logo" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path class="pd_trait pd_dossier" d="M9 51 V14 Q9 12 11 12 H23 Q24 12 25 13 L29 17 H51 Q53 17 53 19 V27"/>
      <path class="pd_trait pd_feuille" d="M14 51 V21 H48 V27"/>
      <path class="pd_trait pd_dossier" d="M9 51 L15.5 30 Q16 29 17 29 H30 L34 26 H56 Q57.5 26 57 27.5 L50 50 Q49.6 51 48.5 51 Z"/>
    </svg>`;


  // ---------- Mémoire (memoire.js : navigateur, et Moodle avec le SCORM) ----------

  const memoire = window.Memoire || {
    lire(cle) { try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; } },
    ecrire(cle, valeur) { try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { } },
  };

  const VIDE = () => ({ roue: {}, enjeux: null, composants: null, visible: false, vu: false });
  const lire = () => Object.assign(VIDE(), memoire.lire(CLE) || {});

  let donnees = lire();

  function enregistrer() {
    memoire.ecrire(CLE, donnees);
  }


  // ---------- Construction : logo, pop-up de la mascotte, fenêtre ----------

  const roue = document.querySelector('#partie_roue .roue');
  const surMission1 = Boolean(roue && roue.querySelector('.rubrique textarea'));

  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'pd_bouton';
  bouton.hidden = true;
  bouton.setAttribute('aria-expanded', 'false');
  bouton.setAttribute('aria-controls', 'porte_documents');
  bouton.setAttribute('aria-label', 'ouvrir le porte-documents');
  bouton.innerHTML = LOGO;

  const annonce = document.createElement('div');
  annonce.className = 'pd_annonce';
  annonce.setAttribute('role', 'status');
  annonce.hidden = true;
  annonce.innerHTML = `
    <button type="button" class="qcm_fermer pd_quitter" aria-label="fermer"></button>
       <canvas class="mascotte_riv berny_grand"
            data-riv="../dessin/berny/loupe.riv"
            data-machine="loupe"
            width="500" height="500"
            aria-hidden="true"></canvas>
    <div class="pd_annonce_texte">
      <p></p>
      <div class="pd_annonce_dossier">${LOGO}</div>
    </div>`;

  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre_document pd_fenetre';
  fenetre.id = 'porte_documents';
  fenetre.setAttribute('aria-labelledby', 'titre_porte_documents');
  fenetre.innerHTML = `
    <button type="button" class="qcm_fermer" aria-label="fermer le porte-documents"></button>
    <h4 id="titre_porte_documents">Porte-documents</h4>
    ${surMission1 ? '' : '<p class="pd_lien_mission1"><a class="source">revoir ma mission&nbsp;1</a></p>'}
    <h5 class="souligne_fin">Mon analyse 360°</h5>
    <ul class="pd_liste" id="pd_roue"></ul>
    <div id="pd_enjeux" hidden>
      <h5 class="souligne_fin">Mes 2 enjeux à creuser</h5>
      <div id="pd_enjeux_liste"></div>
    </div>
    <div id="pd_composants" hidden>
      <h5 class="souligne_fin">Les composants qui ressortent de l’ACV</h5>
      <div id="pd_composants_liste"></div>
    </div>`;

  const bulle = document.createElement('div');
  bulle.className = 'pd_bulle';
  bulle.setAttribute('role', 'status');
  bulle.hidden = true;
  bulle.innerHTML = `
    <canvas class="mascotte_riv rappel_mascotte_dessin"
            data-riv="../dessin/berny/loupe.riv"
            data-machine="loupe"
            width="500" height="500"
            aria-hidden="true"></canvas>
    <p></p>`;

  document.body.append(bouton, annonce, bulle, fenetre);
  if (typeof initMascottesRive === 'function') initMascottesRive();

  // ---------- Contenu de la fenêtre ----------

  const listeRoue = fenetre.querySelector('#pd_roue');
  const blocEnjeux = fenetre.querySelector('#pd_enjeux');
  const zoneEnjeux = fenetre.querySelector('#pd_enjeux_liste');
  const blocComposants = fenetre.querySelector('#pd_composants');
  const zoneComposants = fenetre.querySelector('#pd_composants_liste');

  function element(balise, classe, texte) {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
  }

  const adresseReprise = cible => `${PAGE_MISSION_1}?reprendre=${encodeURIComponent(cible)}`;

  function cibleMission1() {
    const rubrique = RUBRIQUES.find(nom => donnees.roue[nom]?.avis === 'a_approfondir');
    if (rubrique) return rubrique;
    if (donnees.enjeux && !donnees.enjeux.valides) return 'enjeux';
    return 'roue';
  }

  function marqueAApprofondir(cible) {
    const marque = element('span', 'pd_a_approfondir', 'à approfondir');
    if (!cible) return marque;
    let lien;
    if (surMission1) {
      lien = element('button', 'pd_revenir', 'revenir à cette étape');
      lien.type = 'button';
      lien.addEventListener('click', () => (cible === 'enjeux' ? revenirEnjeux() : revenirRubrique(cible)));
    } else {
      lien = element('a', 'pd_revenir', 'revenir à cette étape');
      lien.href = adresseReprise(cible);
    }
    marque.append(lien);
    return marque;
  }

  function afficher() {
    listeRoue.replaceChildren();
    RUBRIQUES.forEach(nom => {
      const r = donnees.roue[nom] || {};
      const li = element('li');
      li.append(element('span', 'pd_nom', nom));
      li.append(r.texte ? element('span', 'pd_reponse', r.texte) : element('span', 'pd_reponse pd_vide', 'pas encore de réponse'));
      if (r.avis === 'a_approfondir') li.append(marqueAApprofondir(nom));
      listeRoue.append(li);
    });

    const lienMission1 = fenetre.querySelector('.pd_lien_mission1 a');
    if (lienMission1) lienMission1.href = adresseReprise(cibleMission1());

    afficherListe(donnees.enjeux, blocEnjeux, zoneEnjeux, 'enjeux');

    afficherListe(donnees.composants, blocComposants, zoneComposants, null);
  }

  function afficherListe(memo, bloc, zone, cible) {
    zone.replaceChildren();
    bloc.hidden = !(memo && memo.liste && memo.liste.length);
    if (bloc.hidden) return;
    const liste = element('ul', 'pd_liste');
    memo.liste.forEach(texte => {
      const li = element('li');
      li.append(element('span', 'pd_reponse', texte));
      liste.append(li);
    });
    zone.append(liste);
    if (!memo.valides) zone.append(marqueAApprofondir(cible));
  }


  // ---------- Ouvrir, fermer, déplacer ----------

  function ouvrir() {
    afficher();
    fenetre.show();
    bouton.setAttribute('aria-expanded', 'true');
    cacherBulle();
  }

  function fermer() {
    fenetre.close();
  }

  fenetre.addEventListener('close', () => bouton.setAttribute('aria-expanded', 'false'));
  bouton.addEventListener('click', () => (fenetre.open ? fermer() : ouvrir()));
  fenetre.querySelector('.qcm_fermer').addEventListener('click', fermer);
  fenetre.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); fermer(); bouton.focus(); }
  });

  const PAS_POUR_DEPLACER = 'button, a, h4, h5, .pd_nom, .pd_reponse, .pd_a_approfondir, p';

  fenetre.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest(PAS_POUR_DEPLACER)) return;
    e.preventDefault();
    const depart = fenetre.getBoundingClientRect();
    const dx = e.clientX - depart.left;
    const dy = e.clientY - depart.top;
    fenetre.classList.add('pd_deplacement');
    fenetre.setPointerCapture(e.pointerId);

    function bouger(ev) {
      const x = Math.min(Math.max(ev.clientX - dx, 0), window.innerWidth - 60);
      const y = Math.min(Math.max(ev.clientY - dy, 0), window.innerHeight - 40);
      fenetre.style.left = `${x}px`;
      fenetre.style.top = `${y}px`;
      fenetre.style.right = 'auto';
    }
    function lacher() {
      fenetre.classList.remove('pd_deplacement');
      fenetre.removeEventListener('pointermove', bouger);
      fenetre.removeEventListener('pointerup', lacher);
      fenetre.removeEventListener('pointercancel', lacher);
    }
    fenetre.addEventListener('pointermove', bouger);
    fenetre.addEventListener('pointerup', lacher);
    fenetre.addEventListener('pointercancel', lacher);
  });


  // ---------- La mascotte : pop-up au centre, puis le dossier s'envole à sa place ----------

  let annonceOuverte = false;
  let apresAnnonce = null;

  function direMascotte(texte) {
    annonce.querySelector('p').textContent = texte;
    annonce.classList.remove('pd_annonce_depart');
    annonce.hidden = false;
    annonceOuverte = true;
    annonce.querySelector('.pd_quitter').focus({ preventScroll: true });
  }

  function fermerAnnonce() {
    if (!annonceOuverte) return;
    annonceOuverte = false;

    const dessin = annonce.querySelector('.pd_annonce_dossier svg');
    const depart = dessin.getBoundingClientRect();
    bouton.hidden = false;
    bouton.classList.add('pd_en_attente');
    const arrivee = bouton.querySelector('svg').getBoundingClientRect();

    const finir = () => {
      annonce.hidden = true;
      bouton.classList.remove('pd_en_attente');
      const suite = apresAnnonce;
      apresAnnonce = null;
      if (suite) suite();
    };

    const sansAnimation = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (sansAnimation || !depart.width || !dessin.animate) return finir();

    const copie = dessin.cloneNode(true);
    copie.classList.add('pd_vol');
    Object.assign(copie.style, {
      left: `${depart.left}px`, top: `${depart.top}px`,
      width: `${depart.width}px`, height: `${depart.height}px`,
    });
    document.body.append(copie);
    annonce.classList.add('pd_annonce_depart');

    const dx = arrivee.left - depart.left;
    const dy = arrivee.top - depart.top;
    const echelle = arrivee.width / depart.width;
    copie.animate(
      [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${echelle})` }],
      { duration: DUREE_VOL, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'forwards' }
    ).finished.then(() => { copie.remove(); finir(); });
  }

  annonce.querySelector('.pd_quitter').addEventListener('click', fermerAnnonce);

  document.addEventListener('pointerdown', e => {
    if (annonceOuverte && !annonce.contains(e.target)) fermerAnnonce();
  });

  document.addEventListener('keydown', e => {
    if (annonceOuverte && e.key === 'Escape') fermerAnnonce();
  });


  // ---------- La petite bulle à côté du logo ----------

  let minuteurBulle;

  function direBulle(texte) {
    bulle.querySelector('p').textContent = texte;
    bulle.hidden = false;
    clearTimeout(minuteurBulle);
    minuteurBulle = setTimeout(cacherBulle, DUREE_BULLE);
  }

  function cacherBulle() {
    clearTimeout(minuteurBulle);
    bulle.hidden = true;
  }

  bulle.addEventListener('click', cacherBulle);


  // ---------- Montrer le logo ----------

  function montrerLogo(avecMascotte) {
    if (!donnees.visible) {
      donnees.visible = true;
      enregistrer();
    }
    if (avecMascotte && !donnees.vu) {
      donnees.vu = true;
      enregistrer();
      direMascotte(TEXTES.apparition);
    } else if (!annonceOuverte) {
      bouton.hidden = false;
    }
  }

  if (donnees.visible) bouton.hidden = false;

  document.addEventListener('memoire:prete', () => {
    donnees = lire();
    if (donnees.visible && !annonceOuverte) bouton.hidden = false;
    if (fenetre.open) afficher();
  });


  // ---------- Page de la mission 1 : on suit la roue et Andréa ----------

  if (surMission1) {
    const rubriques = [...roue.querySelectorAll('.rubrique')];
    const nomDe = r => r.querySelector('.rubrique_bouton').textContent.trim();

    function noter(r) {
      const nom = nomDe(r);
      const texte = r.querySelector('textarea')?.value.trim() || '';
      donnees.roue[nom] = { texte, avis: r.dataset.avis || donnees.roue[nom]?.avis || null };
      if (!texte) delete donnees.roue[nom];
      enregistrer();
      if (fenetre.open) afficher();
    }

    rubriques.forEach(r => {
      r.querySelector('textarea')?.addEventListener('input', () => noter(r));
    });

    const continuer = document.getElementById('bouton_continuer_roue');
    continuer?.addEventListener('click', e => {
      if (donnees.vu) return;
      e.stopImmediatePropagation();
      apresAnnonce = () => continuer.click();
      montrerLogo(true);
    }, true);

    new MutationObserver(changements => {
      changements.forEach(c => noter(c.target));
    }).observe(roue, { subtree: true, attributes: true, attributeFilter: ['data-avis'] });

    document.addEventListener('mentor:enjeux', e => {
      const { liste, valides } = e.detail || {};
      if (!liste || !liste.length) return;
      donnees.enjeux = { liste, valides: Boolean(valides) };
      enregistrer();
      if (fenetre.open) afficher();
      if (!donnees.visible) { donnees.visible = true; enregistrer(); }
      if (!annonceOuverte) bouton.hidden = false;
      direBulle(TEXTES.enjeux);
    });
  }

  // ---------- Page de la mission 2 : les composants ----------

  document.addEventListener('mentor:composants', e => {
    const { liste, valides, resume } = e.detail || {};
    if (!liste || !liste.length) return;
    const lignesResume = (resume || '').split('|').map(l => l.trim()).filter(Boolean);
    donnees.composants = {
      liste: valides && lignesResume.length ? lignesResume : liste,
      reponses: liste,
      valides: Boolean(valides),
    };
    if (!donnees.visible) donnees.visible = true;
    enregistrer();
    if (fenetre.open) afficher();
    if (!annonceOuverte) bouton.hidden = false;
    direBulle(TEXTES.enjeux);
  });


  // ---------- Retour depuis une autre page : ?reprendre=… ----------

  const cible = new URLSearchParams(location.search).get('reprendre');
  if (surMission1 && cible) {
    history.replaceState(null, '', location.pathname + location.hash);

    const montrer = id => {
      const partie = document.getElementById(id);
      if (partie) partie.hidden = false;
      document.querySelector(`button[data-montrer="${id}"]`)?.setAttribute('aria-expanded', 'true');
    };
    montrer('partie_documents');
    montrer('partie_roue');
    document.querySelectorAll('.miniature[data-document]').forEach(m => m.classList.add('lue'));

    const avis = {};
    roue.querySelectorAll('.rubrique').forEach(r => {
      const nom = r.querySelector('.rubrique_bouton').textContent.trim();
      const memo = donnees.roue[nom];
      const champ = r.querySelector('textarea');
      if (!memo || !champ) return;
      champ.value = memo.texte;
      r.dataset.envoye = memo.texte;
      champ.dispatchEvent(new Event('input', { bubbles: true }));
      if (memo.avis) avis[nom] = memo.avis;
    });

    if (typeof window.mentorReprendre === 'function') {
      window.mentorReprendre({ avis, enjeux: donnees.enjeux, cible });
    }
  }


  function revenirRubrique(nom) {
    fermer();
    if (typeof window.mentorRevenirRubrique === 'function') window.mentorRevenirRubrique(nom);
  }

  function revenirEnjeux() {
    fermer();
    if (typeof window.mentorRevenirEnjeux === 'function') window.mentorRevenirEnjeux();
  }

})();