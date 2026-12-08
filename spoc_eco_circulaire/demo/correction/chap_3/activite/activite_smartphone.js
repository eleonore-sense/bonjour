// =====================================================================
// ACTIVITÉ SMARTPHONE : mission 1 (documents, roue 360°, choix)
// =====================================================================

(function () {

  // ---------- Boutons qui font apparaître la suite de l'activité ----------

  document.querySelectorAll('button[data-montrer]').forEach(bouton => {
    const partie = document.getElementById(bouton.dataset.montrer);
    if (!partie) return;

    bouton.addEventListener('click', () => {
      partie.hidden = false;
      bouton.setAttribute('aria-expanded', 'true');

      const pied = bouton.closest('.qcm_pied');
      if (pied) pied.hidden = true;

      requestAnimationFrame(() => {
        const cible = partie.querySelector('.dossier, .roue') || partie;
        const rect = cible.getBoundingClientRect();

        const consigne = partie.querySelector('h3.consigne');
        let haut = rect.top;
        if (cible.classList.contains('dossier')) haut = rect.top - 70;
        if (cible.classList.contains('roue') && consigne) haut = consigne.getBoundingClientRect().top;
        const zone = { top: haut, height: rect.bottom - haut };

        const arriveeMentor = partie.id === 'partie_roue' && typeof window.ouvrirMentor === 'function'
          ? () => window.ouvrirMentor()
          : null;

        if (typeof centrerSur === 'function') {
          centrerSur(zone, arriveeMentor);
        } else {
          partie.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (arriveeMentor) setTimeout(arriveeMentor, 700);
        }

        const premier = partie.querySelector('.consigne, h3');
        if (premier) {
          premier.tabIndex = -1;
          premier.focus({ preventScroll: true });
        }
      });
    });
  });


  // ---------- Documents : miniature → pop-up ----------

  const miniatures = document.querySelectorAll('.miniature[data-document]');
  const suiteDocuments = document.getElementById('suite_documents');
  const annonceDocuments = document.getElementById('annonce_documents');

  const DOCUMENTS_AVANT_RAPPEL = 2;
  const rappel = document.getElementById('rappel_documents');

  function verifierLecture() {
    if (!suiteDocuments || !suiteDocuments.hidden) return;
    const lus = [...miniatures].filter(m => m.classList.contains('lue')).length;

    if (lus < miniatures.length) {
      if (rappel && lus >= DOCUMENTS_AVANT_RAPPEL) rappel.hidden = false;
      return;
    }

    suiteDocuments.hidden = false;
    if (rappel) rappel.hidden = true;
    if (annonceDocuments) annonceDocuments.textContent = 'Tous les documents ont été consultés. Tu peux passer à la roue de l’analyse.';
  }
  miniatures.forEach(miniature => {
    const fenetre = document.getElementById(miniature.dataset.document);
    if (!fenetre || typeof fenetre.showModal !== 'function') return;

    miniature.setAttribute('aria-haspopup', 'dialog');

    miniature.addEventListener('click', () => {
      fenetre.showModal();
      miniature.classList.add('lue');
    });

    fenetre.querySelector('.qcm_fermer')?.addEventListener('click', () => fenetre.close());

    fenetre.addEventListener('click', e => {
      if (e.target !== fenetre) return;
      const r = fenetre.getBoundingClientRect();
      const dehors = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (dehors) fenetre.close();
    });

    fenetre.addEventListener('close', () => {
      miniature.focus();
      verifierLecture();
    });
  });


  // ---------- Question 1 : roue de l'analyse 360° ----------

const rubriques = document.querySelectorAll('.roue .rubrique:not(.rubrique_fixe, .rubrique_grisee)');
  const LONGUEUR_NOTE = 90;

  const nomDe = r => r.querySelector('.rubrique_bouton').textContent.trim();
  const estRemplie = r => r.classList.contains('remplie');

  function verifierRoue() {
    const pied = document.getElementById('pied_roue');
    if (!pied || !pied.hidden || ![...rubriques].every(estRemplie)) return;
    pied.hidden = false;
    const annonce = document.getElementById('annonce_roue');
    if (annonce) annonce.textContent = 'Toutes les rubriques sont remplies. Le bouton « continuer » est disponible en bas de l’écran.';
  }

  function fermerTout(sauf) {
    rubriques.forEach(r => {
      if (r === sauf) return;
      r.classList.remove('ouverte');
      r.querySelector('.rubrique_bouton').setAttribute('aria-expanded', 'false');
    });
  }

  rubriques.forEach(rubrique => {
    const bouton = rubrique.querySelector('.rubrique_bouton');
    const champ = rubrique.querySelector('textarea');
    const note = rubrique.querySelector('.note_eleve');

    function recopier() {
      const texte = champ.value.trim();
      rubrique.classList.toggle('remplie', texte !== '');
      if (!note) return;
      note.textContent = texte.length > LONGUEUR_NOTE
        ? texte.slice(0, LONGUEUR_NOTE - 1).trimEnd() + '…'
        : texte;
      note.hidden = texte === '';
      verifierRoue();
    }

    bouton.addEventListener('click', () => {
      const ouverte = !rubrique.classList.contains('ouverte');
      rubrique.classList.remove('repliee', 'sans_focus');
      fermerTout(rubrique);
      rubrique.classList.toggle('ouverte', ouverte);
      bouton.setAttribute('aria-expanded', String(ouverte));
      if (ouverte && champ) champ.focus();
    });

    if (!champ) return;

    note?.addEventListener('click', () => {
      if (!rubrique.classList.contains('ouverte')) bouton.click();
      champ.focus();
    });

    champ.addEventListener('input', recopier);

    champ.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      rubrique.classList.remove('ouverte');
      rubrique.classList.add('repliee', 'sans_focus');
      bouton.setAttribute('aria-expanded', 'false');
      bouton.focus();

      const texte = champ.value.trim();
      if (texte && texte !== rubrique.dataset.envoye && typeof window.mentorRubrique === 'function') {
        rubrique.dataset.envoye = texte;
        const remplies = [...rubriques].filter(estRemplie);
        const restantes = [...rubriques].filter(r => !estRemplie(r)).map(nomDe);
        window.mentorRubrique(nomDe(rubrique), texte, remplies.length, restantes);
      }
    });

    bouton.addEventListener('blur', () => rubrique.classList.remove('sans_focus'));

    rubrique.addEventListener('mouseleave', () => rubrique.classList.remove('repliee'));
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const ouverte = document.querySelector('.roue .rubrique.ouverte, .roue .rubrique:focus-within');
    fermerTout(null);
    ouverte?.querySelector('.rubrique_bouton').focus();
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('.roue')) fermerTout(null);
  });


  // ---------- Fin de la roue : « continuer », puis question suivante ----------

  const piedRoue = document.getElementById('pied_roue');
  const boutonContinuerRoue = document.getElementById('bouton_continuer_roue');
  const partieQ2 = document.getElementById('partie_q2');

  window.allerALaQuestion = function () {
    if (!partieQ2) return;
    fermerTout(null);
    partieQ2.hidden = false;
    if (piedRoue) piedRoue.hidden = true;
    requestAnimationFrame(() => {
      const zone = partieQ2.getBoundingClientRect();
      if (typeof centrerSur === 'function') centrerSur(zone);
      else partieQ2.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const legende = partieQ2.querySelector('legend');
      if (legende) {
        legende.tabIndex = -1;
        legende.focus({ preventScroll: true });
      }
    });
  };

  boutonContinuerRoue?.addEventListener('click', () => {
    fermerTout(null);
    if (typeof window.mentorBilan === 'function') window.mentorBilan();
    else window.allerALaQuestion();
  });


  // ---------- Le bouton « passer à la suite » mène à la mission suivante ----------

  const pageSuivante = document.body.dataset.pageSuivante;
  if (pageSuivante) {
    let boutonSuite = document.querySelector('.bouton_suite');
    if (!boutonSuite) {
      document.getElementById('contenu_gauche')?.insertAdjacentHTML('beforeend', `
        <div class="conteneur_suite cache">
          <a class="bouton_suite">passer à la suite</a>
        </div>`);
      boutonSuite = document.querySelector('.bouton_suite');
    }
    if (boutonSuite) boutonSuite.href = pageSuivante;
  }


  // ---------- Question : « Que fais-tu maintenant ? » (doc de la prof, p. 37) ----------

  const formulaire = document.getElementById('question_2');
  const retour = document.getElementById('retour_q2');
  if (!formulaire || !retour) return;

  formulaire.addEventListener('submit', e => {
    e.preventDefault();

    const choix = formulaire.querySelector('input[name="q2"]:checked');
    if (!choix) {
      retour.textContent = 'Choisis une réponse avant de valider.';
      retour.hidden = false;
      return;
    }

    const intitule = choix.closest('.qcm_option').querySelector('span').textContent.trim();
    const parAndrea = typeof window.mentorQuestion === 'function' && window.mentorQuestion(choix.value, intitule);

    if (parAndrea) {
      retour.hidden = true;
    } else {
      const texte = document.getElementById(`texte_retour_${choix.value}`);
      if (texte) retour.replaceChildren(texte.content.cloneNode(true));
      retour.hidden = false;
    }

    if (choix.value === 'B' && typeof afficherSuite === 'function') afficherSuite();
  });

})();