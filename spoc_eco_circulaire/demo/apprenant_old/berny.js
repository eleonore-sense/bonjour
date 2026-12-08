/* =====================================================================
   BERNY : entrées de chapitre et moments (attente, bravo, plus_loin…)
   ---------------------------------------------------------------------
   À charger APRÈS rive.js et AVANT script.js :
     <script src="../rive/rive.js" defer></script>
     <script src="../berny.js" defer></script>
     <script src="../script.js" defer></script>

   Côté Rive (fichier unique dessin/berny/berny.riv) :
     - entree_c01 … entree_c10 : entrée de chaque chapitre,
       avec un événement « fin » sur la dernière image de la bagarre ;
     - attente : layers « coquille » + « actions » :
         Entry → repos → (Trigger « action ») → choix (Randomize Exit)
         → une action au hasard → retour vers repos (Exit Time 100 %) ;
       le code gère les pauses (1 s la première fois, puis 1 à 5 s) ;
     - bravo_1, bravo_2…, plus_loin_1… : variantes piochées au hasard ;
     - input Number « coquille » (1 à 10) dans les State Machines
       qui doivent afficher la carapace du chapitre.

   Côté HTML :
     Entrée de chapitre (première page du chapitre) :
       <div class="berny_entree" data-chapitre="4"
            data-titre="Chapitre 4 · Titre du chapitre"></div>

     Berny dans la page (attente, bravo, plus_loin…) :
       <canvas class="mascotte_riv" data-moment="attente"
               data-chapitre="4" width="500" height="500"
               aria-hidden="true"></canvas>

     data-chapitre peut aussi être mis une seule fois sur <body>.
     Pour rejouer une entrée déjà vue : ajouter ?berny=rejouer à l'URL.
   ===================================================================== */

(() => {
  'use strict';

  /* ---------- Réglages ---------- */
  const REGLAGES = {
    fichier: 'dessin/berny/berny.riv',   // chemin depuis la racine du cours
    machine_attente: 'attente',          // State Machine jouée après l'entrée
    input_coquille: 'coquille',          // nom de l'input Number dans Rive
    input_action: 'action',              // Trigger qui lance une action d'attente
    etat_repos: 'repos',                 // nom de l'état (boîte) de repos dans le schéma
    premiere_pause_ms: 1000,             // première pause : toujours courte
    pause_min_ms: 1000,                  // pauses suivantes : tirées au hasard
    pause_max_ms: 5000,                  //   entre ces deux valeurs
    evenement_fin: 'fin',                // événement posé à la fin de l'entrée
    securite_fin_ms: 20000,              // si l'événement « fin » n'arrive pas, on continue après ce délai
    delai_depart_ms: 1500,               // intro : Berny reste figé sur la 1re image avant de jouer
    delai_avant_texte_ms: 0,             // intro : attente entre la fin de l'anim et l'élargissement
    secours_intro_ms: 5000,              // si aucune intro ne s'ouvre dans ce délai, on libère les autres anims
    duree_elargissement_ms: 600,         // intro : doit correspondre à la transition width du CSS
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
    // 1. data-chapitre sur le canvas (ou un parent, sauf <body>) : pour une exception
    const source = el.closest('[data-chapitre]');
    if (source && source !== document.body) return Number(source.dataset.chapitre) || 0;
    // 2. sinon : le chapitre de la page dans cours.js (sa carapace, ou à défaut son numéro)
    if (typeof chapitre !== 'undefined' && chapitre) return chapitre.carapace ?? chapitre.numero;
    // 3. en dernier recours : <body data-chapitre>
    return Number(document.body.dataset.chapitre) || 0;
  }
  function memoire(action, cle, valeur) {
    try {
      if (action === 'lire') return localStorage.getItem(cle);
      localStorage.setItem(cle, valeur);
    } catch (e) { /* navigation privée : on ignore */ }
    return null;
  }

  function riveDispo() {
    if (typeof rive === 'undefined') {
      console.warn('Berny : rive.js n’est pas chargé sur cette page.');
      return false;
    }
    if (!riveDispo.pret) {
      if (rive.RuntimeLoader) rive.RuntimeLoader.setWasmUrl(racine() + 'rive/rive.wasm');
      // Rive signale que inputs et événements seront remplacés par le data binding :
      // ils marchent toujours, on coupe juste les avertissements dans la console.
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

  /* ---------- Pauses aléatoires (State Machines avec un Trigger « action ») ----------
     Berny reste en « repos » pendant une pause tirée au sort, puis le code
     appuie sur le Trigger : Rive pioche une action (Randomize Exit sur « choix »).
     Quand Berny revient en « repos », on tire la pause suivante.            */
  function piloterPauses(r, action) {
    let premiere = true;
    r._bernyMinuterie = null;
    r._bernyPlanifier = () => {
      if (r._bernyMinuterie) return;                 // une pause est déjà en cours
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

  /* ---------- Créer un Berny dans un canvas ----------
     options.machine : nom exact d'une State Machine
     options.moment  : préfixe à piocher (attente, bravo, plus_loin…)
     options.surFin  : fonction appelée quand l'événement « fin » arrive  */
  function demarrer(canvas, options = {}) {
    if (!riveDispo()) return null;
    // déjà lancé (par la surveillance ou par l'ancien code) : on ne le relance pas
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
        const machine = options.machine || canvas.dataset.machine || piocher(noms, moment);
        if (!machine || !noms.includes(machine)) {
          console.error(`Berny : aucune State Machine « ${machine || moment} » dans ${cheminRiv(canvas)}.`,
            'Disponibles :', noms);
          return;
        }
        const delai = options.delaiDepart || 0;
        jouer(r, machine, numero, delai === 0);     // avec délai : 1re image affichée, figée
        canvas.dataset.machineJouee = machine;
        if (delai) canvas._bernyDepart = setTimeout(() => r.play(machine), delai);
      },
      onLoadError: e => console.error('Berny : impossible de charger', cheminRiv(canvas), e),
    });

    // retour en « repos » : on lance la pause suivante
    r.on(rive.EventType.StateChange, e => {
      const etats = Array.isArray(e.data) ? e.data : [e.data];
      if (etats.includes(REGLAGES.etat_repos)) r._bernyPlanifier?.();
      // arrivée sur Exit : vaut aussi comme « fin » (si l'événement a été oublié)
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
    // tous les Berny à data-moment, y compris dans les pop-ups <dialog> :
    // ils démarrent quand ils deviennent visibles (pop-up ouverte, bulle affichée…)
    // et s'arrêtent quand ils disparaissent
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

  /* Pour tout Berny rangé dans une pop-up <dialog> :
     appeler Berny.dansDialog(dialog) juste après dialog.showModal().
     - canvas avec data-entree  → intro de chapitre (anim, puis le texte apparaît)
     - canvas avec data-moment  → pioche (attente, bravo…)
     - canvas avec data-machine → State Machine exacte                    */
  function dansDialog(dialog) {
    const canvas = dialog.querySelector('canvas.mascotte_riv');
    if (!canvas) return;
    if (canvas.hasAttribute('data-entree')) { introDialog(dialog, canvas); return; }
    if (canvas.dataset.bernySurveille) return;      // déjà pris en charge par la surveillance
    if (!demarrer(canvas)) return;
    dialog.addEventListener('close', () => arreter(canvas), { once: true });
  }

  /* ---------- Bloquer les autres animations pendant l'intro ----------
     Berny.apresIntro(fn) : lance fn tout de suite s'il n'y a pas d'intro
     sur la page, sinon quand la pop-up d'intro est fermée.            */
  let etatIntro = 'aucune';        // 'aucune' | 'en_cours' | 'finie'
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
      // si la pop-up d'intro ne s'ouvre jamais (déjà vue, etc.), on ne bloque pas la page
      setTimeout(() => { if (etatIntro === 'aucune') libererIntro(); }, REGLAGES.secours_intro_ms);
    }
  }

  /* ---------- Intro de chapitre dans la pop-up mascotte ----------
     1. pop-up carrée, Berny la remplit et joue son entrée ;
     2. événement « fin » : Berny passe en attente ;
     3. après REGLAGES.delai_avant_texte_ms, la pop-up s'élargit
        (Berny reste collé à gauche) ;
     4. fin de l'élargissement : le texte et le bouton fermer apparaissent. */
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
      plusTard(montrerTexte, REGLAGES.duree_elargissement_ms + 200);   // au cas où
    }

    function finIntro(r) {
      if (finie) return;
      finie = true;
      try {
        if (r && r.stateMachineNames.includes(REGLAGES.machine_attente)) {
          jouer(r, REGLAGES.machine_attente, numero);
        }
      } catch (e) { /* fichier pas encore chargé : on continue quand même */ }
      plusTard(elargir, mouvementReduit() ? 0 : REGLAGES.delai_avant_texte_ms);
    }

    if (mouvementReduit()) {
      // pas d'entrée animée : Berny attend, la pop-up est tout de suite large
      demarrer(canvas, { machine: REGLAGES.machine_attente, numero });
      finIntro(null);
    } else {
      const r = demarrer(canvas, { machine, numero, surFin: finIntro, delaiDepart: REGLAGES.delai_depart_ms });
      if (!r) finIntro(null);
      else plusTard(() => finIntro(r), REGLAGES.delai_depart_ms + REGLAGES.securite_fin_ms);
    }

    dialog.addEventListener('close', () => {
      minuteries.forEach(clearTimeout);
      arreter(canvas);
      libererIntro();               // les autres animations peuvent démarrer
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

    if (!rejouer && memoire('lire', cleVue)) return;   // déjà vue
    if (mouvementReduit() || !riveDispo()) return;     // pas d'animation imposée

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
      setTimeout(nettoyer, 600);   // au cas où la transition ne se déclenche pas
    }

    function clavier(e) {
      if (e.key === 'Escape') { e.preventDefault(); fermer(); }
      if (e.key === 'Tab') {     // le focus reste dans l'écran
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
  // On attend que tous les scripts (dont script.js) soient chargés.
  if (document.readyState === 'complete') init();
  else document.addEventListener('DOMContentLoaded', init);
})();