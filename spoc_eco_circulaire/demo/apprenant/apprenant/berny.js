/* =====================================================================
   BERNY, LA MASCOTTE (Rive) : intros de chapitre et humeurs
   Humeurs : attente, aide, plus_loin, bravo, triste (data-moment)
   Une humeur pas encore dessinée dans berny.riv joue « attente ».
   À charger après rive.js et avant script.js. Mode d’emploi : modeles/modeles.html
   ===================================================================== */

(() => {
  'use strict';

  /* ---------- Réglages ---------- */
  const REGLAGES = {
    fichier: 'dessin/berny/berny.riv',
    machine_attente: 'attente',
    input_coquille: 'coquille',
    input_action: 'action',
    etat_repos: 'repos',
    premiere_pause_ms: 1000,
    pause_min_ms: 1000,
    pause_max_ms: 5000,
    evenement_fin: 'fin',
    securite_fin_ms: 20000,
    delai_depart_ms: 1500,
    delai_avant_texte_ms: 0,
    secours_intro_ms: 5000,
    duree_elargissement_ms: 600,
    repos_fin_ms: 1800,
    intro_reduite: { echelle: 0.7, x: '29.9%', y: '5.44%' },
    duree_agrandissement_ms: 700,
    texte_bouton: 'Commencer le chapitre',
    texte_passer: 'Passer l’animation',
  };

  /* ---------- Outils ---------- */
  const racine = () => (typeof RACINE !== 'undefined' ? RACINE : '../');
  const cheminRiv = el => el.dataset.riv || racine() + REGLAGES.fichier;
  const deuxChiffres = n => String(n).padStart(2, '0');
  const mouvementReduit = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function numeroChapitre(el) {
    const source = el.closest('[data-chapitre]');
    if (source && source !== document.body) return Number(source.dataset.chapitre) || 0;
    if (typeof chapitre !== 'undefined' && chapitre) {
      const nom = chapitre.carapace;
      const rang = typeof nom === 'string' && typeof COURS !== 'undefined' ? COURS.carapaces?.indexOf(nom) : -1;
      return rang > -1 ? rang + 1 : chapitre.numero;
    }
    return Number(document.body.dataset.chapitre) || 0;
  }
  function memoire(action, cle, valeur) {
    try {
      if (action === 'lire') return localStorage.getItem(cle);
      localStorage.setItem(cle, valeur);
    } catch (e) { }
    return null;
  }

  function riveDispo() {
    if (typeof rive === 'undefined') {
      console.warn('Berny : rive.js n’est pas chargé sur cette page.');
      return false;
    }
    if (!riveDispo.pret) {
      if (rive.RuntimeLoader) rive.RuntimeLoader.setWasmUrl(racine() + 'rive/rive.wasm');
      if (rive.Rive) {
        rive.Rive.suppressDeprecationWarnings = [
          'state-machine-inputs', 'rive-events', 'default-state-machine', 'state-change-events',
        ];
      }
      riveDispo.pret = true;
    }
    return true;
  }

  /* ---------- Pioche : jamais deux fois la même d'affilée ---------- */
  function piocher(noms, moment) {
    const candidats = noms.filter(n => n === moment || n.startsWith(moment + '_'));
    if (candidats.length <= 1) return candidats[0];

    const cle = 'berny_dernier_' + moment;
    let dernier = null;
    try { dernier = sessionStorage.getItem(cle); } catch (e) {}

    const possibles = candidats.filter(n => n !== dernier);
    const choix = possibles[Math.floor(Math.random() * possibles.length)];
    try { sessionStorage.setItem(cle, choix); } catch (e) {}
    return choix;
  }

  /* ---------- Humeur pas encore dessinée : Berny attend ---------- */
  const dejaSignales = new Set();
  function signalerManque(nom, noms) {
    if (dejaSignales.has(nom)) return;
    dejaSignales.add(nom);
    console.info(`Berny : l’humeur « ${nom} » n’est pas encore dans le fichier Rive, il joue « ${REGLAGES.machine_attente} » à la place.`,
      'Disponibles :', noms);
  }

  /* ---------- Jouer une State Machine et régler la carapace ---------- */
  function jouer(r, machine, numero, autoplay = true) {
    arreterPauses(r);
    r.reset({ stateMachine: machine, autoplay, autoBind: true });
    const inputs = r.stateMachineInputs(machine) || [];
    if (numero) {
      const coquille = inputs.find(i => i.name === REGLAGES.input_coquille);
      if (coquille) coquille.value = numero;
    }
    const action = inputs.find(i => i.name === REGLAGES.input_action);
    if (action) piloterPauses(r, action);
  }

  /* ---------- Pauses aléatoires (State Machines avec un Trigger « action ») ---------- */
  function piloterPauses(r, action) {
    let premiere = true;
    r._bernyMinuterie = null;
    r._bernyPlanifier = () => {
      if (r._bernyMinuterie) return;
      const ms = premiere
        ? REGLAGES.premiere_pause_ms
        : REGLAGES.pause_min_ms + Math.random() * (REGLAGES.pause_max_ms - REGLAGES.pause_min_ms);
      premiere = false;
      r._bernyMinuterie = setTimeout(() => {
        r._bernyMinuterie = null;
        action.fire();
      }, ms);
    };
    r._bernyPlanifier();
  }

  function arreterPauses(r) {
    if (!r) return;
    clearTimeout(r._bernyMinuterie);
    r._bernyMinuterie = null;
    r._bernyPlanifier = null;
  }

  /* ---------- Créer un Berny dans un canvas ---------- */
  function demarrer(canvas, options = {}) {
    if (!riveDispo()) return null;
    if (canvas._rive && !Object.keys(options).length) return canvas._rive;

    canvas.style.aspectRatio =
      `${canvas.getAttribute('width') || 500} / ${canvas.getAttribute('height') || 500}`;
    arreter(canvas);

    const numero = options.numero ?? numeroChapitre(canvas);
    const moment = options.moment || canvas.dataset.moment;

    const r = new rive.Rive({
      src: cheminRiv(canvas),
      canvas,
      autoplay: false,
      autoBind: true,
      onLoad: () => {
        r.resizeDrawingSurfaceToCanvas();
        if (typeof appliquerPaletteRive === 'function') appliquerPaletteRive(r, canvas);

        const noms = r.stateMachineNames;
        let machine = options.machine || canvas.dataset.machine || piocher(noms, moment);
        let remplacee = false;
        if ((!machine || !noms.includes(machine)) && noms.includes(REGLAGES.machine_attente)) {
          signalerManque(machine || moment, noms);
          machine = REGLAGES.machine_attente;
          remplacee = true;
        }
        if (!machine || !noms.includes(machine)) {
          console.error(`Berny : aucune State Machine « ${machine || moment} » dans ${cheminRiv(canvas)}.`,
            'Disponibles :', noms);
          return;
        }
        const delai = options.delaiDepart || 0;
        jouer(r, machine, numero, delai === 0);
        canvas.dataset.machineJouee = machine;
        if (delai) canvas._bernyDepart = setTimeout(() => r.play(machine), delai);
        if (remplacee && options.surFin) setTimeout(() => options.surFin(r), delai);
      },
      onLoadError: e => console.error('Berny : impossible de charger', cheminRiv(canvas), e),
    });

    r.on(rive.EventType.StateChange, e => {
      const etats = Array.isArray(e.data) ? e.data : [e.data];
      if (etats.includes(REGLAGES.etat_repos)) r._bernyPlanifier?.();
      if (options.surFin && etats.some(n => /^exit/i.test(String(n)))) options.surFin(r);
    });

    if (options.surFin) {
      r.on(rive.EventType.RiveEvent, e => {
        if (e.data?.name === REGLAGES.evenement_fin) options.surFin(r);
      });
    }

    canvas._rive = r;
    return r;
  }

  function arreter(canvas) {
    clearTimeout(canvas._bernyDepart);
    arreterPauses(canvas._rive);
    canvas._rive?.cleanup();
    canvas._rive = null;
  }

  /* ---------- Berny dans la page : démarre quand il est visible ---------- */
  let observateur = null;

  function surveiller() {
    const canvases = [...document.querySelectorAll('canvas.mascotte_riv[data-moment]')]
      .filter(c => !c.dataset.bernySurveille);
    if (!canvases.length) return;

    observateur ??= new IntersectionObserver(entrees => entrees.forEach(entree => {
      const c = entree.target;
      if (entree.isIntersecting && !c._rive) demarrer(c);
      else if (!entree.isIntersecting) arreter(c);
    }));

    canvases.forEach(c => {
      c.dataset.bernySurveille = 'oui';
      observateur.observe(c);
    });
  }

  function dansDialog(dialog) {
    const canvas = dialog.querySelector('canvas.mascotte_riv');
    if (!canvas) return;
    if (canvas.hasAttribute('data-entree')) { introDialog(dialog, canvas); return; }
    if (canvas.dataset.bernySurveille) return;
    if (!demarrer(canvas)) return;
    dialog.addEventListener('close', () => arreter(canvas), { once: true });
  }

  /* ---------- Bloquer les autres animations pendant l'intro ---------- */
  let etatIntro = 'aucune';
  const enAttente = [];
  let secoursPrevu = false;

  function libererIntro() {
    if (etatIntro === 'finie') return;
    etatIntro = 'finie';
    enAttente.splice(0).forEach(fn => {
      try { fn(); } catch (e) { console.error('Berny : erreur après l’intro', e); }
    });
    document.dispatchEvent(new CustomEvent('berny:intro-fermee'));
  }

  function apresIntro(fn) {
    const intro = document.querySelector('canvas.mascotte_riv[data-entree]');
    if (!intro || etatIntro === 'finie') { fn(); return; }
    enAttente.push(fn);
    if (!secoursPrevu) {
      secoursPrevu = true;
      setTimeout(() => { if (etatIntro === 'aucune') libererIntro(); }, REGLAGES.secours_intro_ms);
    }
  }

  /* ---------- Intro de chapitre dans la pop-up mascotte ---------- */
  function introDialog(dialog, canvas) {
    const numero = numeroChapitre(canvas);
    const machine = canvas.dataset.entree || `entree_c${deuxChiffres(numero)}`;
    const minuteries = [];
    const plusTard = (fn, ms) => minuteries.push(setTimeout(fn, ms));
    let finie = false;
    let montre = false;

    etatIntro = 'en_cours';
    dialog.classList.add('berny_intro');
    dialog.classList.remove('berny_intro_large', 'berny_intro_fini');

    function montrerTexte() {
      if (montre) return;
      montre = true;
      dialog.classList.add('berny_intro_fini');
      dialog.querySelector('.fermer_modal')?.focus();
    }

    function elargir() {
      dialog.classList.add('berny_intro_large');
      if (mouvementReduit()) { montrerTexte(); return; }
      dialog.addEventListener('transitionend', function surFin(e) {
        if (e.target !== dialog || e.propertyName !== 'width') return;
        dialog.removeEventListener('transitionend', surFin);
        montrerTexte();
      });
      plusTard(montrerTexte, REGLAGES.duree_elargissement_ms + 200);
    }

    // intros « arrivée » (sans événement fin) : elles s'arrêtent sur « repos »,
    // avec Berny plus petit et décalé : il regrandit en douceur jusqu'à sa taille d'attente
    function regrandir() {
      if (mouvementReduit()) return;
      const { echelle, x, y } = REGLAGES.intro_reduite;
      canvas.style.transformOrigin = '0 0';
      canvas.style.transition = 'none';
      canvas.style.transform = `translate(${x}, ${y}) scale(${echelle})`;
      void canvas.offsetWidth;
      canvas.style.transition = `transform ${REGLAGES.duree_agrandissement_ms}ms ease-in-out`;
      canvas.style.transform = '';
      plusTard(() => { canvas.style.transition = canvas.style.transformOrigin = ''; }, REGLAGES.duree_agrandissement_ms + 50);
    }

    function finIntro(r, finSurRepos = false) {
      if (finie) return;
      finie = true;
      try {
        if (r && r.stateMachineNames.includes(REGLAGES.machine_attente)) {
          jouer(r, REGLAGES.machine_attente, numero);
          if (finSurRepos) regrandir();
        }
      } catch (e) { }
      plusTard(elargir, mouvementReduit() ? 0 : REGLAGES.delai_avant_texte_ms);
    }

    if (mouvementReduit()) {
      demarrer(canvas, { machine: REGLAGES.machine_attente, numero });
      finIntro(null);
    } else {
      const r = demarrer(canvas, { machine, numero, surFin: finIntro, delaiDepart: REGLAGES.delai_depart_ms });
      if (!r) finIntro(null);
      else {
        plusTard(() => finIntro(r), REGLAGES.delai_depart_ms + REGLAGES.securite_fin_ms);
        let attenteRepos = null;
        r.on(rive.EventType.StateChange, e => {
          if (finie || canvas.dataset.machineJouee !== machine) return;
          clearTimeout(attenteRepos);
          const etats = Array.isArray(e.data) ? e.data : [e.data];
          if (etats.includes(REGLAGES.etat_repos)) {
            attenteRepos = setTimeout(() => finIntro(r, true), REGLAGES.repos_fin_ms);
            minuteries.push(attenteRepos);
          }
        });
      }
    }

    dialog.addEventListener('close', () => {
      minuteries.forEach(clearTimeout);
      arreter(canvas);
      libererIntro();
    }, { once: true });
  }

  /* ---------- Entrée de chapitre ---------- */
  function entreeChapitre(repere) {
    if (repere.dataset.bernyFait) return;
    repere.dataset.bernyFait = 'oui';

    const numero = numeroChapitre(repere);
    const machine = repere.dataset.machine || `entree_c${deuxChiffres(numero)}`;
    const cleVue = 'berny_entree_vue_' + machine;
    const rejouer = new URLSearchParams(location.search).get('berny') === 'rejouer';

    if (!rejouer && memoire('lire', cleVue)) return;
    if (mouvementReduit() || !riveDispo()) return;

    const titre = repere.dataset.titre || (numero ? `Chapitre ${numero}` : '');
    const ecran = document.createElement('div');
    ecran.className = 'berny_ecran';
    ecran.setAttribute('role', 'dialog');
    ecran.setAttribute('aria-modal', 'true');
    ecran.setAttribute('aria-label', titre || 'Ouverture du chapitre');
    ecran.innerHTML = `
      ${titre ? `<p class="berny_ecran_titre">${titre}</p>` : ''}
      <canvas class="berny_ecran_canvas" width="500" height="500"
              data-riv="${repere.dataset.riv || ''}" aria-hidden="true"></canvas>
      <div class="berny_ecran_actions">
        <button type="button" class="berny_ecran_commencer" hidden>${REGLAGES.texte_bouton}</button>
        <button type="button" class="berny_ecran_passer">${REGLAGES.texte_passer}</button>
      </div>`;
    if (!repere.dataset.riv) ecran.querySelector('canvas').removeAttribute('data-riv');

    const canvas = ecran.querySelector('canvas');
    const boutonCommencer = ecran.querySelector('.berny_ecran_commencer');
    const boutonPasser = ecran.querySelector('.berny_ecran_passer');
    const focusAvant = document.activeElement;
    let securite = null;
    let finie = false;

    function finEntree(r) {
      if (finie) return;
      finie = true;
      clearTimeout(securite);
      if (r && r.stateMachineNames.includes(REGLAGES.machine_attente)) {
        jouer(r, REGLAGES.machine_attente, numero);
      }
      boutonPasser.hidden = true;
      boutonCommencer.hidden = false;
      boutonCommencer.focus();
    }

    function fermer() {
      clearTimeout(securite);
      memoire('ecrire', cleVue, 'oui');
      document.removeEventListener('keydown', clavier);
      ecran.classList.add('berny_ecran_sortie');
      document.documentElement.classList.remove('berny_ecran_ouvert');
      const nettoyer = () => { arreter(canvas); ecran.remove(); focusAvant?.focus?.(); };
      ecran.addEventListener('transitionend', nettoyer, { once: true });
      setTimeout(nettoyer, 600);
    }

    function clavier(e) {
      if (e.key === 'Escape') { e.preventDefault(); fermer(); }
      if (e.key === 'Tab') {
        const boutons = [...ecran.querySelectorAll('button:not([hidden])')];
        const i = boutons.indexOf(document.activeElement);
        e.preventDefault();
        boutons[(i + (e.shiftKey ? -1 : 1) + boutons.length) % boutons.length]?.focus();
      }
    }

    boutonCommencer.addEventListener('click', fermer);
    boutonPasser.addEventListener('click', fermer);
    document.addEventListener('keydown', clavier);

    document.body.append(ecran);
    document.documentElement.classList.add('berny_ecran_ouvert');
    requestAnimationFrame(() => ecran.classList.add('berny_ecran_visible'));
    boutonPasser.focus();

    const r = demarrer(canvas, { machine, numero, surFin: finEntree });
    securite = setTimeout(() => finEntree(r), REGLAGES.securite_fin_ms);
  }

  /* ---------- Lancement ---------- */
  function init() {
    document.querySelectorAll('.berny_entree').forEach(entreeChapitre);
    apresIntro(surveiller);
  }

  window.Berny = { demarrer, arreter, surveiller, dansDialog, entreeChapitre, piocher, apresIntro, passerIntro: libererIntro };
  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();