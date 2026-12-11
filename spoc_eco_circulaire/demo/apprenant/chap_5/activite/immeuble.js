// =====================================================================
// I_0 : L'IMMEUBLE ANIMÉ ET LES SIX PERSONNES
// Le dessin (dessin/chap_5/I/0/immeuble.svg) est inséré dans la page par dessins.js.
// Chaque personne y est un groupe .zone[data-persona="camille"…].
// Ce script :
//  - place chaque bouton .persona[data-zone] sous sa personne (et la bulle au-dessus) ;
//  - relie survol / focus / clic entre le bouton et la personne du dessin ;
//  - fait entrer la voiture une fois la page centrée sur l'immeuble ;
//  - rappelle (Berny) de rencontrer tout le monde au bout de 2 minutes.
// =====================================================================

(function () {
  const scene = document.querySelector('.immeuble');
  if (!scene) return;

  // le SVG arrive un peu après le chargement (dessins.js) : on l'attend
  function quandDessinPret(fn) {
    const svg = scene.querySelector('svg[data-dessin]');
    if (svg) return fn(svg);
    new MutationObserver((m, obs) => {
      const svg = scene.querySelector('svg[data-dessin]');
      if (svg) { obs.disconnect(); fn(svg); }
    }).observe(scene, { childList: true, subtree: true });
  }

  quandDessinPret(svg => {
    const vue = svg.viewBox.baseVal;
    const boutons = [...scene.querySelectorAll('.persona[data-zone]')];
    const zoneDe = bouton => svg.querySelector(`.zone[data-persona="${bouton.dataset.zone}"]`);

    // la surface de clic de la zone (le rectangle invisible), sinon tout le groupe
    const cadre = zone => (zone.querySelector('rect[pointer-events="all"]') || zone).getBBox();

    // ---- placement des boutons (en % : suit la taille de l'écran)
    // point où se pose le prénom, en coordonnées du dessin : x, y (au pied de la personne)
    const ANCRES = {
      odette:  [672, 207],
      camille: [862, 207],
      malik:   [640, 411],
      ines:    [880, 411],
      lucas:   [1035, 702],
      bastien: [338, 648],
    };

    function placer() {
      const echelle = svg.getBoundingClientRect().height / vue.height;
      boutons.forEach(bouton => {
        const zone = zoneDe(bouton);
        if (!zone) return;
        const b = cadre(zone);
        const [x, y] = ANCRES[bouton.dataset.zone] || [b.x + b.width / 2, b.y + b.height];
        bouton.style.left = ((x - vue.x) / vue.width * 100) + '%';
        bouton.style.top  = ((y - vue.y) / vue.height * 100) + '%';
        // la bulle se place au-dessus du haut de la zone
        bouton.style.setProperty('--hauteur_zone', ((y - b.y) * echelle) + 'px');
      });
    }
    placer();
    new ResizeObserver(placer).observe(svg);

    // ---- liens entre le bouton et la personne du dessin
    boutons.forEach(bouton => {
      const zone = zoneDe(bouton);
      if (!zone) return;
      const animer = oui => zone.classList.toggle('actif', oui);
      const bulle  = oui => bouton.classList.toggle('survol', oui);

      bouton.addEventListener('mouseenter', () => animer(true));
      bouton.addEventListener('mouseleave', () => animer(false));
      bouton.addEventListener('focus', () => animer(true));
      bouton.addEventListener('blur', () => animer(false));

      zone.addEventListener('mouseenter', () => bulle(true));
      zone.addEventListener('mouseleave', () => bulle(false));
      zone.addEventListener('click', () => bouton.click());   // ouvre la fiche, comme le bouton
    });

    // ---- la voiture entre une fois la page centrée sur le dessin (après le centrage au premier scroll)
    const entree = svg.querySelector('.entree');
    const zoneScroll = document.getElementById('droite_contenu');
    if (entree && zoneScroll) {
      let partie = false;
      // le prénom de Bastien n'apparaît qu'une fois la voiture arrivée
      const nomBastien = boutons.find(b => b.dataset.zone === 'bastien');
      const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (nomBastien && !reduit) nomBastien.classList.add('en_attente');
      entree.addEventListener('animationend', () => nomBastien?.classList.remove('en_attente'));

      const lancer = () => {
        if (partie) return;
        partie = true;
        zoneScroll.removeEventListener('scroll', verifier);
        entree.classList.add('joue');
      };
      nomBastien?.addEventListener('focus', lancer);   // au clavier : la voiture arrive quand on atteint Bastien
      function verifier() {
        if (window.glissementEnCours || document.querySelector('dialog[open]')) return;
        const z = zoneScroll.getBoundingClientRect(), r = svg.getBoundingClientRect();
        const haut = document.getElementById('haut')?.offsetHeight || 0;
        const centreVisible = z.top + haut + (z.height - haut) / 2;
        if (Math.abs((r.top + r.bottom) / 2 - centreVisible) < 60) lancer();
      }
      zoneScroll.addEventListener('scroll', () => setTimeout(verifier, 120), { passive: true });
    }

    // ---- au bout de 2 minutes sans avoir rencontré tout le monde, Berny le rappelle
    const rappel = document.getElementById('berny_rencontrer');
    if (rappel) {
      const restantes = () => boutons.filter(b => !b.classList.contains('vu')).length;
      const compte = rappel.querySelector('.reste_personnes');
      const mettreAJour = () => {
        const n = restantes();
        if (!n) { rappel.classList.add('sortie'); setTimeout(() => { rappel.hidden = true; }, 600); return; }
        if (compte) compte.textContent = n === 1 ? 'il en reste une' : `il en reste ${n}`;
      };
      boutons.forEach(b => b.addEventListener('click', () => setTimeout(mettreAJour, 50)));
      setTimeout(() => {
        if (!restantes()) return;
        mettreAJour();
        rappel.hidden = false;
      }, 120000);
    }
  });
})();