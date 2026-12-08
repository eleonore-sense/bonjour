// =====================================================================
// ANDRÉA, LE MENTOR IA : mission 1
// =====================================================================

(function () {

  const panneau = document.getElementById('mentor_ia');
  if (!panneau) return;

  const ADRESSE_RELAIS = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'api/mentor'
    : 'https://dhssndnqurrpidyxatwj.supabase.co/functions/v1/mentor';
  const LONGUEUR_MAX = 2000;
  const REPONSES_AVANT_CONTINUER = 2;
  const CLE_ENJEUX = 'athentech_enjeux';

  const fil         = panneau.querySelector('.mentor_fil');
  const scene       = panneau.querySelector('.mentor_scene');
  const sceneTexte  = panneau.querySelector('.mentor_scene_texte');
  const sceneFil    = panneau.querySelector('.mentor_scene_fil');
  const etat        = panneau.querySelector('.mentor_etat');
  const formulaire  = panneau.querySelector('.mentor_saisie');
  const champ       = formulaire.querySelector('textarea');
  const envoi       = formulaire.querySelector('button[type="submit"]');
  const boutons     = Object.fromEntries(
    [...panneau.querySelectorAll('[data-choix]')].map(b => [b.dataset.choix, b])
  );

  let etape = 'ferme';
  let conversationId = null;
  let enCours = false;
  const enAttente = [];
  const evaluations = new Map();
  const reponsesEnjeux = [];
  let enjeuxValides = false;
  let enjeuxResume = null;
  let choixQuestion = null;

  const rappelEnjeux = document.getElementById('rappel_enjeux');
  const passerEnjeux = document.getElementById('passer_enjeux');

  function passerA(nouvelle) {
    etape = nouvelle;
    panneau.dataset.etape = nouvelle;
  }


  // ---------- Outils ----------

  const normaliser = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();

  const RUBRIQUES_A_REMPLIR = '.roue .rubrique:not(.rubrique_fixe, .rubrique_grisee)';
  const rubriques = [...document.querySelectorAll(RUBRIQUES_A_REMPLIR)];
  const nomDe = r => r.querySelector('.rubrique_bouton').textContent.trim();
  const rubriqueNommee = nom => rubriques.find(r => normaliser(nomDe(r)) === normaliser(nom));
  const rubriquesARevoir = () => rubriques.map(nomDe).filter(nom => evaluations.get(nom) === 'a_approfondir');

  const piedRoue = document.getElementById('pied_roue');
  const montrerPiedRoue = visible => { if (piedRoue) piedRoue.hidden = !visible; };

  function montrerBoutons(...noms) {
    Object.entries(boutons).forEach(([nom, b]) => { b.hidden = !noms.includes(nom); });
  }


  // ---------- Position : pop-up au centre, ou petite fenêtre en bas à droite ----------

  function centreVise() {
    const ecran = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    if (etape !== 'accueil') return ecran;
    const elements = [document.getElementById('consigne_q1'), document.querySelector('.roue')].filter(Boolean);
    if (!elements.length) return ecran;
    const rects = elements.map(el => el.getBoundingClientRect());
    const haut = Math.max(0, Math.min(...rects.map(r => r.top)));
    const bas = Math.min(window.innerHeight, Math.max(...rects.map(r => r.bottom)));
    return {
      x: (Math.min(...rects.map(r => r.left)) + Math.max(...rects.map(r => r.right))) / 2,
      y: (haut + bas) / 2,
    };
  }

  function placer() {
    panneau.classList.add('sans_transition');
    panneau.style.transform = '';
    if (panneau.classList.contains('popup')) {
      const r = panneau.getBoundingClientRect();
      const c = centreVise();
      const marge = 16;
      const x = Math.min(Math.max(c.x - r.width / 2, marge), window.innerWidth - r.width - marge);
      const y = Math.min(Math.max(c.y - r.height / 2, marge), window.innerHeight - r.height - marge);
      panneau.style.transform = `translate(${x - r.left}px, ${y - r.top}px)`;
    }
    void panneau.offsetHeight;
    panneau.classList.remove('sans_transition');
  }


  function changerHumeur(humeur) {
    const h = String(humeur).toLowerCase();
    panneau.dataset.humeur = ['content', 'decu'].includes(h) ? h : 'neutre';
  }


  function enPopup(template) {
    sceneTexte.replaceChildren(template.content.cloneNode(true));
    sceneFil.replaceChildren();
    panneau.classList.add('popup');
    panneau.classList.remove('reduit');
    placer();
    scene.focus({ preventScroll: true });
  }

  function dansLeCoin({ reduit = false } = {}) {
    while (sceneFil.firstChild) fil.appendChild(sceneFil.firstChild);
    sceneTexte.replaceChildren();
    panneau.classList.remove('popup');
    panneau.classList.toggle('reduit', reduit);
    panneau.style.transform = '';
    fil.scrollTop = fil.scrollHeight;
  }

  new ResizeObserver(() => { if (panneau.classList.contains('popup')) placer(); }).observe(panneau);
  window.addEventListener('resize', () => { if (panneau.classList.contains('popup')) placer(); });


  // ---------- Messages ----------

  function ecrireTexte(element, texte) {
    element.replaceChildren();
    String(texte).replace(/^\s*#{1,6}\s+/gm, '').split(/(\*\*[^*\n]+?\*\*|__[^_\n]+?__)/g).forEach(morceau => {
      if (!morceau) return;
      if (/^(\*\*|__)[\s\S]+(\*\*|__)$/.test(morceau)) {
        const gras = document.createElement('strong');
        gras.textContent = morceau.slice(2, -2);
        element.append(gras);
      } else {
        element.append(morceau.replace(/\*\*/g, ''));
      }
    });
  }

  function ajouterMessage(qui, texte, etiquette) {
    const bulle = document.createElement('div');
    bulle.className = `mentor_message mentor_message_${qui}`;

    const auteur = document.createElement('span');
    auteur.className = 'visuellement_cache';
    auteur.textContent = qui === 'eleve' ? 'Toi : ' : qui === 'mentor' ? 'Mentor : ' : 'Information : ';
    bulle.appendChild(auteur);

    if (etiquette) {
      const e = document.createElement('span');
      e.className = 'mentor_etiquette';
      e.textContent = etiquette;
      bulle.appendChild(e);
    }

    if (texte instanceof HTMLTemplateElement) {
      bulle.appendChild(texte.content.cloneNode(true));
    } else {
      const p = document.createElement('p');
      p.className = 'mentor_texte';
      if (qui === 'mentor') ecrireTexte(p, texte);
      else p.textContent = texte;
      bulle.appendChild(p);
    }

    const cible = etape === 'enjeux' ? sceneFil : fil;
    cible.appendChild(bulle);
    cible.scrollTop = cible.scrollHeight;
    if (cible === sceneFil) scene.scrollTop = scene.scrollHeight;
  }

  function attente(active) {
    enCours = active;
    envoi.disabled = active;
    fil.setAttribute('aria-busy', String(active));
    sceneFil.setAttribute('aria-busy', String(active));
    etat.textContent = active ? 'Le mentor écrit…' : '';
  }

  function lireSignaux(texte) {
    texte = texte.replace(/\[\s*REPONSE\s*:\s*([^=\]]+?)\s*=\s*([^\]]+?)\s*\]/gi, (_, nom, reponse) => {
      mettreDansLaRoue(nom, reponse);
      return '';
    });

    texte = texte.replace(/\[\s*EVAL\s*:\s*([^=\]]+?)\s*=\s*(ok|a_approfondir)\s*\]/gi, (_, nom, avis) => {
      const rubrique = rubriqueNommee(nom);
      if (rubrique) {
        evaluations.set(nomDe(rubrique), avis.toLowerCase());
        rubrique.dataset.avis = avis.toLowerCase();
      }
      return '';
    });

    texte = texte.replace(/\[\s*HUMEUR\s*:\s*([a-zéèê_]+)\s*\]/gi, (_, humeur) => {
      changerHumeur(humeur);
      return '';
    });

    texte = texte.replace(/\[\s*ENJEUX\s*:\s*([^\]]+?)\s*\]/gi, (_, liste) => {
      const enjeux = liste.split('|').map(t => t.trim()).filter(Boolean);
      if (enjeux.length) enjeuxResume = enjeux;
      return '';
    });

    texte = texte.replace(/\[\s*ENJEUX_VALIDES\s*\]/gi, () => {
      if (etape === 'enjeux') validerEnjeux();
      return '';
    });

    return texte.replace(/\[\s*MISSION_TERMINEE\s*\]/gi, '').replace(/\n{3,}/g, '\n\n').trim();
  }


  function mettreDansLaRoue(nom, reponse) {
    const rubrique = rubriqueNommee(nom);
    const champ = rubrique?.querySelector('textarea');
    const propre = reponse.trim();
    if (!champ || !propre || champ.value.trim() === propre) return;

    champ.value = propre;
    rubrique.dataset.envoye = propre;
    champ.dispatchEvent(new Event('input', { bubbles: true }));

    rubrique.classList.remove('mise_a_jour');
    void rubrique.offsetWidth;
    rubrique.classList.add('mise_a_jour');
  }

  // ---------- Échange avec le relais ----------

  function envoyer(message) {
    enAttente.push(message);
    traiter();
  }

  async function traiter() {
    if (enCours || !enAttente.length) return;
    const { texte, siErreur } = enAttente.shift();
    attente(true);

    try {
      const reponse = await fetch(ADRESSE_RELAIS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: texte.slice(0, LONGUEUR_MAX), conversation_id: conversationId }),
      });
      const donnees = await reponse.json().catch(() => ({}));
      if (!reponse.ok || !donnees.reponse) throw new Error(donnees.erreur || 'Le mentor ne répond pas.');

      conversationId = donnees.conversation_id || conversationId;
            console.log('Andréa (texte brut) :', donnees.reponse);
      const propre = lireSignaux(donnees.reponse);
      if (propre) ajouterMessage('mentor', propre);

    } catch (erreur) {
      ajouterMessage('erreur', `${erreur.message} ${siErreur}`);

    } finally {
      attente(false);
      verifierEnjeux();
      traiter();
    }
  }


  // ---------- Étape « accueil » ----------

  window.ouvrirMentor = function () {
    if (etape !== 'ferme') return;
    passerA('accueil');
    panneau.hidden = false;
    document.body.classList.add('mentor_visible');
    montrerBoutons('commencer');
    changerHumeur('neutre');
    enPopup(document.getElementById('texte_accueil'));
  };

  function commencer() {
    if (etape !== 'accueil') return;
    passerA('roue');
    montrerBoutons();
    dansLeCoin({ reduit: true });
    document.querySelector(`${RUBRIQUES_A_REMPLIR} .rubrique_bouton`)?.focus({ preventScroll: true });
  }

  boutons.commencer.addEventListener('click', commencer);

  panneau.addEventListener('keydown', e => {
    if (e.key === 'Escape' && etape === 'accueil') commencer();
  });


  // ---------- Étape « roue » : une rubrique validée ----------

  window.mentorRubrique = function (nom, texte, remplies, restantes) {
    if (etape === 'ferme' || etape === 'bilan' || etape === 'enjeux') return;
    if (etape === 'accueil') commencer();
    dansLeCoin();
    ajouterMessage('eleve', texte, nom);

    let message = `Rubrique « ${nom} » (${remplies}/${rubriques.length} rubriques remplies) :\n${texte}`;
    message += restantes.length
      ? `\n\nRubriques encore à remplir : ${restantes.join(', ')}.`
      : '\n\nToutes les rubriques sont remplies.';

    envoyer({ texte: message, siErreur: `Valide à nouveau ta réponse « ${nom} » avec Entrée dans un instant.` });
  };


  // ---------- Étape « bilan » : clic sur « continuer » sous la roue ----------

  window.mentorBilan = function () {
    if (etape === 'ferme' || etape === 'accueil') return window.allerALaQuestion?.();
    if (etape !== 'roue') return;
    passerA('bilan');
    montrerPiedRoue(false);

    const aRevoir = rubriquesARevoir();
    if (aRevoir.length) {
      montrerBoutons('reprendre', 'continuer_malgre_tout');
      changerHumeur('decu');
      enPopup(document.getElementById('texte_bilan_a_revoir'));
      const liste = sceneTexte.querySelector('.liste_a_revoir');
      aRevoir.forEach(nom => {
        const li = document.createElement('li');
        li.textContent = nom;
        liste?.appendChild(li);
      });
    } else {
      montrerBoutons('vers_enjeux');
      changerHumeur('content');
      enPopup(document.getElementById('texte_bilan_bravo'));
    }
  };

  boutons.reprendre.addEventListener('click', () => {
    const aRevoir = rubriquesARevoir();
    passerA('roue');
    montrerBoutons();
    dansLeCoin();
    montrerPiedRoue(true);
    ajouterMessage('eleve', 'Je veux reprendre.');
    envoyer({
      texte: `[L'apprenant veut reprendre les rubriques à approfondir : ${aRevoir.join(', ')}.]`,
      siErreur: 'Clique à nouveau sur « continuer » sous la roue dans un instant.',
    });
    champ.focus({ preventScroll: true });
  });

  const versLesEnjeux = () => (enjeuxValides ? allerALaQuestion() : lancerEnjeux());
  boutons.continuer_malgre_tout.addEventListener('click', versLesEnjeux);
  boutons.vers_enjeux.addEventListener('click', versLesEnjeux);


  // ---------- Étape « enjeux » : le pop-up se transforme et pose la question ----------

  function lancerEnjeux() {
    passerA('enjeux');
    montrerBoutons();
    changerHumeur('neutre');
    enPopup(document.getElementById('texte_enjeux'));
    champ.focus({ preventScroll: true });
  }

  function validerEnjeux() {
    enjeuxValides = true;
    panneau.classList.add('enjeux_valides');
    montrerBoutons('vers_question');
    if (rappelEnjeux) rappelEnjeux.hidden = true;
    envoyerEnjeuxAuPorteDocuments();
  }

  function envoyerEnjeuxAuPorteDocuments() {
    const liste = enjeuxResume || reponsesEnjeux.slice(-1);
    if (!liste.length) return;
    document.dispatchEvent(new CustomEvent('mentor:enjeux', { detail: { liste, valides: enjeuxValides } }));
  }

  function verifierEnjeux() {
    if (etape !== 'enjeux' || enjeuxValides || enAttente.length) return;
    if (reponsesEnjeux.length >= REPONSES_AVANT_CONTINUER && rappelEnjeux) rappelEnjeux.hidden = false;
  }

  function allerALaQuestion() {
   const valeur = { reponses: reponsesEnjeux, valides: enjeuxValides, date: new Date().toISOString() };
   if (window.Memoire) window.Memoire.ecrire(CLE_ENJEUX, valeur);
   else try { localStorage.setItem(CLE_ENJEUX, JSON.stringify(valeur)); } catch { }
    if (!enjeuxValides) envoyerEnjeuxAuPorteDocuments();
    if (rappelEnjeux) rappelEnjeux.hidden = true;
    dansLeCoin();
    passerA('question');
    montrerBoutons();
    cacherFenetre();
    window.allerALaQuestion?.();
  }

  function cacherFenetre() {
    panneau.hidden = true;
    document.body.classList.remove('mentor_visible');
  }

  boutons.vers_question.addEventListener('click', allerALaQuestion);
  passerEnjeux?.addEventListener('click', allerALaQuestion);


  // ---------- Retour depuis le porte-documents (« revenir à cette étape ») ----------

  function montrerFenetre() {
    panneau.hidden = false;
    document.body.classList.add('mentor_visible');
  }

  window.mentorRevenirRubrique = function (nom) {
    const rubrique = rubriqueNommee(nom);
    if (!rubrique) return;
    if (etape !== 'ferme' && etape !== 'accueil') {
      passerA('roue');
      delete panneau.dataset.choix;
      montrerBoutons();
      dansLeCoin();
      montrerFenetre();
      montrerPiedRoue([...document.querySelectorAll('.roue textarea')].every(t => t.value.trim()));
    }
    const bouton = rubrique.querySelector('.rubrique_bouton');
    const ouvrirCase = () => { if (!rubrique.classList.contains('ouverte')) bouton.click(); };
    if (typeof centrerSur === 'function') centrerSur(document.querySelector('.roue').getBoundingClientRect(), ouvrirCase);
    else { rubrique.scrollIntoView({ behavior: 'smooth', block: 'center' }); ouvrirCase(); }
  };

  window.mentorRevenirEnjeux = function () {
    if (etape === 'ferme' || etape === 'accueil') return;
    enjeuxValides = false;
    panneau.classList.remove('enjeux_valides');
    delete panneau.dataset.choix;
    montrerFenetre();
    lancerEnjeux();
  };


  window.mentorReprendre = function ({ avis = {}, enjeux = null, cible = 'roue' } = {}) {
    Object.entries(avis).forEach(([nom, a]) => {
      const rubrique = rubriqueNommee(nom);
      if (!rubrique) return;
      evaluations.set(nomDe(rubrique), a);
      rubrique.dataset.avis = a;
    });
    if (enjeux && enjeux.liste && enjeux.liste.length) {
      reponsesEnjeux.push(...enjeux.liste);
      enjeuxResume = enjeux.liste;
      enjeuxValides = Boolean(enjeux.valides);
    }

    passerA('roue');
    montrerBoutons();
    dansLeCoin();
    montrerFenetre();
    changerHumeur('neutre');
    montrerPiedRoue([...document.querySelectorAll('.roue textarea')].every(t => t.value.trim()));

    if (cible === 'enjeux') {
      window.mentorRevenirEnjeux();
      return;
    }
    const rubrique = rubriqueNommee(cible);
    if (rubrique) {
      ajouterMessage('mentor', `Te revoilà\u202F! Reprenons ta rubrique « ${nomDe(rubrique)} » : complète-la dans la roue, puis valide avec Entrée.`);
      window.mentorRevenirRubrique(cible);
    } else {
      ajouterMessage('mentor', 'Te revoilà\u202F! Voici ta roue : tu peux revoir tes réponses.');
    }
  };


  // ---------- Message écrit dans la fenêtre ----------

  formulaire.addEventListener('submit', e => {
    e.preventDefault();
    const texte = champ.value.trim();
    if (!texte || enCours) return;
    champ.value = '';

    if (etape === 'question' && choixQuestion) {
      const { lettre, intitule, question } = choixQuestion;
      ajouterMessage('eleve', texte);
      const entete = choixQuestion.contexteEnvoye
        ? `[Question « Que fais-tu maintenant ? », choix ${lettre}]`
        : `[Question « Que fais-tu maintenant ? » : l'apprenant a choisi ${lettre} : « ${intitule} ». La page lui a demandé : « ${question} »]`;
      choixQuestion.contexteEnvoye = true;
      envoyer({ texte: `${entete}\n${texte}`, siErreur: 'Ton message n’est pas parti : réécris-le dans un instant.' });
    } else if (etape === 'enjeux') {
      reponsesEnjeux.push(texte);
      ajouterMessage('eleve', texte, 'Les 2 enjeux à creuser');
      envoyer({
        texte: `[Réponse à la question « quels sont les 2 enjeux les plus intéressants à creuser ? »]\n${texte}`,
        siErreur: 'Ton message n’est pas parti : réécris-le dans un instant.',
      });
    } else {
      ajouterMessage('eleve', texte);
      envoyer({ texte, siErreur: 'Ton message n’est pas parti : réécris-le dans un instant.' });
    }
    champ.focus();
  });

  champ.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    formulaire.requestSubmit();
  });


  // ---------- Étape « question » : « Que fais-tu maintenant ? » ----------

  window.mentorQuestion = function (lettre, intitule) {
    if (etape === 'ferme') return false;
    const retour = document.getElementById(`texte_retour_${lettre}`);
    if (!retour) return false;

    passerA('question');
    panneau.dataset.choix = lettre;
    montrerBoutons();
    dansLeCoin();
    fil.replaceChildren();
    montrerFenetre();

    ajouterMessage('eleve', intitule, 'Que fais-tu maintenant ?');
    changerHumeur(lettre === 'B' ? 'content' : 'neutre');
    ajouterMessage('mentor', retour);

    choixQuestion = lettre === 'B' ? null : {
      lettre,
      intitule,
      question: retour.content.textContent.replace(/\s+/g, ' ').trim(),
      contexteEnvoye: false,
    };
    if (choixQuestion) champ.focus({ preventScroll: true });
    return true;
  };

  montrerBoutons();

})();