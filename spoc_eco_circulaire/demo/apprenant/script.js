// =====================================================================
// SCRIPT COMMUN À TOUTES LES PAGES
// Mode d’emploi des blocs : modeles/modeles.html
// =====================================================================


// ---------------------------------------------------------------------
// 0. OÙ SOMMES-NOUS ?  (la page est retrouvée grâce à son nom de fichier)
// ---------------------------------------------------------------------
const fichierActuel = decodeURIComponent(location.pathname.split('/').pop());

const RACINE = document.body.dataset.racine || '';
const nomFichier = lien => (lien || '').split('/').pop();
const versRacine = lien => (!lien || /^(https?:|\/|#|\.\.\/)/.test(lien)) ? lien : RACINE + lien;
const pagesDe = p => p ? (p.pages || [p.lien]) : [];
const contientPage = p => pagesDe(p).some(l => nomFichier(l) === fichierActuel);

const chapitre = COURS.chapitres.find(c => c.parties.some(contientPage))
              || COURS.chapitres.find(c => c.numero === parseInt(document.body.dataset.chapitre, 10));
const numChapitre = chapitre ? chapitre.numero : NaN;
const parties     = chapitre ? chapitre.parties : [];

let indexPartie = parties.findIndex(contientPage);
if (indexPartie === -1) indexPartie = parseInt(document.body.dataset.partie, 10) - 1;

const numPartie     = indexPartie + 1;
const partie        = parties[indexPartie];
const indexPage     = pagesDe(partie).findIndex(l => nomFichier(l) === fichierActuel);
const partiesFaites = new Set(PROGRESSION.partiesFaites[numChapitre] || []);


if (!partie) {
  console.error(`La page « ${fichierActuel} » n'est pas dans cours.js. Vérifie le champ lien de sa partie.`);
}

const sansRetourLigne = texte => texte.replace(/<br\s*\/?>/gi, ' ');
const pourAttribut    = texte => String(texte).replace(/"/g, '&quot;');

function apresMemoire(fn) {
  let fait = false;
  const lancer = () => { if (!fait) { fait = true; fn(); } };
  document.addEventListener('memoire:prete', lancer, { once: true });
  document.addEventListener('DOMContentLoaded', () => {
    if (!window.Memoire || window.Memoire.pret) lancer();
  }, { once: true });
}

function annoncer(texte) {
  let zone = document.getElementById('annonce_lecteur');
  if (!zone) {
    zone = document.createElement('div');
    zone.id = 'annonce_lecteur';
    zone.className = 'visuellement_cache';
    zone.setAttribute('aria-live', 'polite');
    document.body.appendChild(zone);
  }
  zone.textContent = '';
  requestAnimationFrame(() => { zone.textContent = texte; });
}

function melanger(tableau) {
  const copie = [...tableau];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}


// ---------------------------------------------------------------------
// 1. STRUCTURE COMMUNE
// ---------------------------------------------------------------------
construireStructure();

function construireStructure() {
  const zone = document.getElementById('droite_contenu');

  document.body.insertAdjacentHTML('afterbegin', htmlBarreHaut() + htmlOnglets() + htmlMenuGauche());

  const principal = document.getElementById('contenu_gauche');
  if (principal) {
    if (principal.tagName !== 'MAIN') principal.setAttribute('role', 'main');
    if (!principal.hasAttribute('tabindex')) principal.tabIndex = -1;
    if (!document.querySelector('.lien_evitement')) {
      document.body.insertAdjacentHTML('afterbegin', '<a class="lien_evitement" href="#contenu_gauche">Aller au contenu</a>');
    }
  }

  if (zone && chapitre && partie) {
    zone.insertAdjacentHTML('afterbegin', htmlTitres());
  }

  const gauche = document.getElementById('contenu_gauche');
  const suite = lienSuivant();
  const modeSuite = document.body.dataset.suite;
  if (gauche && suite && modeSuite !== 'non') {
    gauche.insertAdjacentHTML('beforeend', `
      <div class="conteneur_suite${modeSuite === 'cache' ? ' cache' : ''}">
        <a href="${suite}" class="bouton_suite">passer à la suite</a>
      </div>`);
  }

  document.body.insertAdjacentHTML('beforeend', htmlModale());

  if (!document.getElementById('bandeau_bas')) {
    document.body.insertAdjacentHTML('beforeend', '<footer id="bandeau_bas"></footer>');
  }

  if (partie) document.title = sansRetourLigne(partie.nom);

  const derniere = indexPage === -1 || indexPage === pagesDe(partie).length - 1;
  if (derniere) {
    document.querySelector('.conteneur_suite .bouton_suite')?.addEventListener('click', () => marquerPartieFaite(numPartie));
  }
}

function htmlBarreHaut() {
  return `
    <div id="barre_progression">
      <div id="barre_progression_remplie"></div>
    </div>`;
}

function htmlOnglets() {
  const onglets = COURS.chapitres.map(c => {
    let etat = '';
    if (c.numero === numChapitre) etat = 'en_cours';
    else if (PROGRESSION.chapitresTermines.includes(c.numero)) etat = 'termine';

    const premierePage = pagesDe(c.parties[0])[0];
        const titre = etat && premierePage
      ? `<a href="${versRacine(premierePage)}">${c.titre}</a>`
            : c.titre;

    return `
      <div id="chap_${c.numero}" class="${etat}">
        <div class="numero">${c.numero}</div>
        <div class="titre_onglet">${titre}</div>
        <a class="lien_fiche_onglet" href="${versRacine(c.fiches)}">aller aux fiches notion du chapitre</a>
              </div>`;
  }).join('');

  return `<div id="onglet_chapitre">${onglets}</div>`;
}

function htmlMenuGauche() {
  const boutons = COURS.boutons.map(b => `
    <div class="bouton_icone_wrap">
      <a href="${versRacine(b.lien)}" id="${b.id}" class="bouton_icone" aria-label="${pourAttribut(b.texte)}" data-tooltip="${pourAttribut(b.texte)}">
        <img src="${versRacine(b.image)}" alt=""${b.hauteurImage ? ` style="height:${b.hauteurImage}"` : ''}>
      </a>
    </div>`).join('');

  const total = parties.length;
  let barre = '';

  if (total) {
    barre += '<div class="ligne_fine"></div><div class="ligne_remplie"></div><div class="point_actuel"></div>';

    for (let i = 0; i <= total; i++) {
      let forme = 'trait_chapitre';
      if (i === 0 || i === total) forme = 'mini_boule';
      else if (parties[i].section !== parties[i - 1].section) forme += ' trait_section';
      barre += `<div class="${forme}" data-partie="${i}"></div>`;
    }

    parties.forEach((p, i) => {
      if (p.etoile) barre += `<div class="etoile" data-partie="${i + 1}"></div>`;
    });

    barre += '<div class="point_hover"></div><div class="label_partie"></div>';

    parties.forEach((p, i) => {
      barre += `<div class="zone_hover" data-partie="${i + 1}"${p.etoile ? ' data-etoile="true"' : ''} data-nom="${pourAttribut(p.nom)}" data-lien="${versRacine(pagesDe(p)[0])}"></div>`;    });
  }

  return `
    <div id="gauche_menu">
      <div id="bouton_rond">${boutons}</div>
      <div id="tooltip"></div>
      ${total ? `<div id="barre_progression_chapitre" data-total-parties="${total}">${barre}</div>` : ''}
    </div>`;
}

function htmlTitres() {
  const duree = partie.duree ? `<span class="duree_chapitre">${partie.duree}</span>` : '';
  return `
    <div id="haut">
      <div id="titre_partie">Part.${chapitre.numero}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ${sansRetourLigne(chapitre.titre)}</div>
      <div id="titre_chapitre"><span>${partie.section || partie.nom}</span>${duree}</div>
    </div>`;
}

function htmlModale() {
  return `
    <div id="modal_dessin" class="modal_dessin" role="dialog" aria-modal="true" aria-labelledby="modal_dessin_titre">
      <div class="modal_dessin_contenu">
        <button type="button" class="fermer_modal" aria-label="fermer"></button>
        <img class="modal_dessin_image" src="" alt="">
        <div class="modal_dessin_texte">
          <h3 class="modal_dessin_titre" id="modal_dessin_titre"></h3>
          <p class="modal_dessin_def"></p>
        </div>
      </div>
    </div>`;
}

function lienSuivant() {
  if (!chapitre) return null;
  const pages = pagesDe(partie);
  if (indexPage > -1 && indexPage < pages.length - 1) return versRacine(pages[indexPage + 1]);
  if (parties[numPartie]) return versRacine(pagesDe(parties[numPartie])[0]);
  const chapitreSuivant = COURS.chapitres.find(c => c.numero === numChapitre + 1);
  return versRacine(pagesDe(chapitreSuivant?.parties[0])[0]) || null;
}

// ---------------------------------------------------------------------
// 2. COMPOSANTS
// Chacun vérifie d'abord que ses éléments existent sur la page.
// ---------------------------------------------------------------------
const zoneScroll = document.getElementById('droite_contenu');

initScroll();
initBoutonsMenu();
initPictos();
initLiensSource();
initNotions();
initBarreParties();
initAnimationsRive();
initDessins();
initPopMascotte();
initMascottesRive();
initRappelFin();
initGraphiques();
initChoixVue();
initRecentrage();
initQCM();
initClassement();
initAfficher();
initFinActivite();
initCaptures();
initPopFin();
initApparitions();
initBullesSurvol();
initDeplier();
initCerclesFleches();
initFrises();
initMontrerEntre();
initReveler();
initDiscussions();
initAnimMilieu();
initDeplacables();
initCentrerAuScroll();
initAssociations();
initRelier();
initFichesRappel();
initGraphesEtapes();


function surPassage(element, action) {
  new IntersectionObserver(
    entries => entries.forEach(entry => { if (entry.isIntersecting) action(); }),
    { root: zoneScroll, rootMargin: '-60% 0px -40% 0px', threshold: 0 }
  ).observe(element);
}


// ---------- Barre de progression du haut + retour en haut ----------
function initScroll() {
  const barre = document.getElementById('barre_progression_remplie');
  if (!zoneScroll || !barre) return;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  zoneScroll.scrollTop = 0;
  window.addEventListener('load', () => { zoneScroll.scrollTop = 0; });

  if (document.body.dataset.progression === 'manuelle') return;

  function majBarre() {
    const hauteurDefilable = zoneScroll.scrollHeight - zoneScroll.clientHeight;
    const pourcentage = hauteurDefilable > 0 ? (zoneScroll.scrollTop / hauteurDefilable) * 100 : 0;
    barre.style.width = pourcentage + '%';
  }

  zoneScroll.addEventListener('scroll', majBarre);
  window.addEventListener('resize', majBarre);
  window.addEventListener('load', majBarre);
  majBarre();
}


// ---------- Infobulle des boutons ronds ----------
function initBoutonsMenu() {
  const tooltip = document.getElementById('tooltip');
  if (!tooltip) return;

  document.querySelectorAll('.bouton_icone[data-tooltip]').forEach(bouton => {
    bouton.addEventListener('mouseenter', () => {
      tooltip.textContent = bouton.dataset.tooltip;
      tooltip.classList.add('visible');
    });
    bouton.addEventListener('mousemove', e => {
      tooltip.style.left = (e.clientX + 14) + 'px';
      tooltip.style.top = (e.clientY + 14) + 'px';
    });
    bouton.addEventListener('mouseleave', () => {
      tooltip.classList.remove('visible');
    });
    bouton.addEventListener('focus', () => {
      const r = bouton.getBoundingClientRect();
      tooltip.textContent = bouton.dataset.tooltip;
      tooltip.style.left = (r.right + 10) + 'px';
      tooltip.style.top = (r.top + r.height / 2 - 12) + 'px';
      tooltip.classList.add('visible');
    });
    bouton.addEventListener('blur', () => tooltip.classList.remove('visible'));
  });
}


// ---------- Pictos du menu : SVG insérés dans la page ----------
function insererSvg(img) {
  const src = img.getAttribute('src');
  return fetch(img.src)
    .then(rep => rep.ok ? rep.text() : Promise.reject())
    .then(texte => {
      const svg = new DOMParser().parseFromString(texte, 'image/svg+xml').querySelector('svg');
      if (!svg) return null;
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      svg.classList.add('picto');
      if (img.className) img.className.split(/\s+/).forEach(c => c && svg.classList.add(c));
      svg.dataset.src = src;
      svg.setAttribute('aria-hidden', 'true');
      img.replaceWith(svg);
      return svg;
    })
    .catch(() => null);
}

function initPictos() {
  document.querySelectorAll('.bouton_icone img[src$=".svg"]').forEach(insererSvg);
}


// ---------- Les sources s'ouvrent dans un nouvel onglet ----------
function initLiensSource() {
  document.querySelectorAll('a.source').forEach(lien => {
    lien.target = '_blank';
    lien.rel = 'noopener';
  });
}


// ---------- Mots à définir → boîte de définition à droite ----------
function initNotions() {
  const conteneur = document.getElementById('contenu_chapitre');
  if (!conteneur) return;

  document.querySelectorAll('.mot_notion[data-cible]').forEach(mot => {
    if (mot.dataset.relie) return;

    const boite = document.getElementById(mot.dataset.cible);
    if (!boite) return;

    mot.dataset.relie = 'oui';
    mot.tabIndex = 0;
    mot.setAttribute('aria-describedby', boite.id);

    preparerBoite(boite);

    function ouvrir() {
      if (boite.classList.contains('visible')) return;

      document.querySelectorAll('.boite_notion.visible').forEach(b => b.classList.remove('visible'));

      const rectMot = mot.getBoundingClientRect();
      const rectConteneur = conteneur.getBoundingClientRect();
      boite.style.top = (rectMot.top - rectConteneur.top) + 'px';
      boite.style.translate = '';
      boite.classList.add('visible');
    }

    mot.addEventListener('mouseenter', ouvrir);
    mot.addEventListener('focus', ouvrir);

    mot.addEventListener('click', e => {
      e.preventDefault();
      ouvrir();
    });
  });

  if (!document.body.dataset.echapNotions) {
    document.body.dataset.echapNotions = 'oui';
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.boite_notion.visible').forEach(b => b.classList.remove('visible'));
      }
    });
  }
}

function preparerBoite(boite) {
  if (boite.dataset.prete) return;
  boite.dataset.prete = 'oui';

  const fermer = document.createElement('button');
  fermer.type = 'button';
  fermer.className = 'qcm_fermer';
  fermer.setAttribute('aria-label', 'fermer la définition');
  fermer.addEventListener('click', () => boite.classList.remove('visible'));
  boite.prepend(fermer);

  rendreDeplacable(boite);
}


// ---------- Barre verticale des parties du chapitre ----------
function initBarreParties() {
  const conteneur = document.getElementById('barre_progression_chapitre');
  if (!conteneur) return;

  const total = parseInt(conteneur.dataset.totalParties, 10);
  const ligneRemplie = conteneur.querySelector('.ligne_remplie');
  const pointActuel = conteneur.querySelector('.point_actuel');
  const pointHover = conteneur.querySelector('.point_hover');
  const labelPartie = conteneur.querySelector('.label_partie');

  conteneur.querySelectorAll('.trait_chapitre, .mini_boule').forEach(el => {
    el.style.top = (el.dataset.partie / total) * 100 + '%';
  });

  conteneur.querySelectorAll('.etoile').forEach(el => {
    el.style.top = ((parseInt(el.dataset.partie, 10) - 0.5) / total) * 100 + '%';
  });

  function dessinerFaites() {
    conteneur.querySelectorAll('.segment_fait, .point_segment').forEach(el => el.remove());
    conteneur.querySelectorAll('.etoile').forEach(el => {
      el.classList.toggle('fait', partiesFaites.has(parseInt(el.dataset.partie, 10)));
    });
    calculerSegments(partiesFaites).forEach(([debut, fin]) => {
      const topDebut = (debut / total) * 100 + '%';
      const topFin = (fin / total) * 100 + '%';
      const segment = document.createElement('div');
      segment.className = 'segment_fait';
      segment.style.top = topDebut;
      segment.style.height = ((fin - debut) / total) * 100 + '%';
      conteneur.appendChild(segment);
      [topDebut, topFin].forEach(top => {
        const point = document.createElement('div');
        point.className = 'point_segment';
        point.style.top = top;
        conteneur.appendChild(point);
      });
    });
    conteneur.querySelectorAll('.zone_hover').forEach(zone => {
      const fait = partiesFaites.has(parseInt(zone.dataset.partie, 10));
      zone.tabIndex = fait ? 0 : -1;
      zone.setAttribute('aria-disabled', String(!fait));
    });
  }
  conteneur._redessiner = dessinerFaites;
  dessinerFaites();

  apresMemoire(() => {
    lirePartiesGardees().forEach(p => partiesFaites.add(p));
    dessinerFaites();
  });

  requestAnimationFrame(() => requestAnimationFrame(() => {
    const pourcentage = ((numPartie - 0.5) / total) * 100 + '%';
    ligneRemplie.style.height = pourcentage;
    pointActuel.style.top = pourcentage;
  }));

  let delaiSurvol = null;

  function cacherSurvol() {
    clearTimeout(delaiSurvol);
    pointHover.classList.remove('visible');
    pointHover.style.opacity = '0';
    labelPartie.style.opacity = '0';
  }

  conteneur.querySelectorAll('.zone_hover').forEach(zone => {
    const p = parseInt(zone.dataset.partie, 10);
    const position = ((p - 0.5) / total) * 100 + '%';

    zone.style.top = ((p - 1) / total) * 100 + '%';
    zone.style.height = (1 / total) * 100 + '%';

    zone.setAttribute('role', 'link');
    zone.setAttribute('aria-label', zone.dataset.nom);

    function montrer(delai) {
      const fait = partiesFaites.has(p);
      const estEtoile = zone.dataset.etoile === 'true';

      cacherSurvol();

      delaiSurvol = setTimeout(() => {
        pointHover.classList.toggle('forme_etoile', estEtoile);
        pointHover.style.top = position;
        pointHover.classList.add('visible');

        labelPartie.textContent = zone.dataset.nom;
        labelPartie.style.top = position;
        labelPartie.classList.toggle('fait', fait);
        labelPartie.onclick = fait ? () => { window.location.href = zone.dataset.lien; } : null;

        requestAnimationFrame(() => requestAnimationFrame(() => {
          pointHover.style.opacity = '1';
          labelPartie.style.opacity = '1';
        }));
      }, delai);
    }

    zone.addEventListener('mouseenter', () => montrer(200));
    zone.addEventListener('mouseleave', cacherSurvol);
    zone.addEventListener('focus', () => montrer(0));
    zone.addEventListener('blur', cacherSurvol);
    zone.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && partiesFaites.has(p)) {
        e.preventDefault();
        window.location.href = zone.dataset.lien;
      }
    });
  });
}

function calculerSegments(ensemble) {
  const tries = [...ensemble].sort((a, b) => a - b);
  const segments = [];
  let debut = null;
  let precedent = null;

  tries.forEach(p => {
    if (debut === null) {
      debut = p;
    } else if (p !== precedent + 1) {
      segments.push([debut - 1, precedent]);
      debut = p;
    }
    precedent = p;
  });
  if (debut !== null) segments.push([debut - 1, precedent]);

  return segments;
}


// ---------- Couleurs de couleurs.css dans les animations Rive ----------
function appliquerPaletteRive(r, canvas) {
  const vmi = r.viewModelInstance;
  if (!vmi) return;

  const styles  = getComputedStyle(document.documentElement);
  const echelle = parseFloat(canvas.dataset.echelleTrait) || 1;
  const EPAISSEURS = {
    epaisseur:       '--dessin_epaisseur',
    epaisseur_fine:  '--dessin_epaisseur_fine',
    epaisseur_forte: '--dessin_epaisseur_forte',
  };

  vmi.properties.forEach(({ name, type }) => {
    if (type === 'color') {
      const rgb = couleurEnRgb(styles.getPropertyValue('--' + name));
      if (rgb) vmi.color(name).rgb(...rgb);
      else console.warn('Rive : pas de couleur --' + name + ' dans couleurs.css');
    } else if (type === 'number' && EPAISSEURS[name]) {
      const valeur = parseFloat(styles.getPropertyValue(EPAISSEURS[name]));
      if (!isNaN(valeur)) vmi.number(name).value = valeur * echelle;
    }
  });
}

function couleurEnRgb(texte) {
  let hex = texte.trim().replace('#', '');
  if (hex.length === 3) hex = [...hex].map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
}


// ---------- Animations Rive ----------
function initAnimationsRive() {
  if (typeof rive === 'undefined') return;

  rive.RuntimeLoader.setWasmUrl(RACINE + 'rive/rive.wasm');
  rive.RuntimeLoader.wasmFallbackURL = RACINE + 'rive/rive_fallback.wasm';

  const groupes = [];

  document.querySelectorAll('.media_exemple').forEach(media => {
    const instances = [];

    media.querySelectorAll('canvas.anim_riv').forEach(canvas => {
      const largeurBase = canvas.width;
      const hauteurBase = canvas.height;
      canvas.style.aspectRatio = `${largeurBase} / ${hauteurBase}`;

      const ratio = window.devicePixelRatio || 1;
      canvas.width = largeurBase * ratio;
      canvas.height = hauteurBase * ratio;

      const r = new rive.Rive({
        src: canvas.dataset.riv,
        canvas: canvas,
        autoplay: false,
        stateMachine: canvas.dataset.machine,
        animations: canvas.dataset.anim,
        autoBind: true,
        onLoad: () => {
          r.resizeDrawingSurfaceToCanvas();
          appliquerPaletteRive(r, canvas);
          r._charge = true;
          if (r._aJouer) { r._aJouer = false; jouer([r]); }
        },
        onLoadError: e => console.error('Rive :', canvas.dataset.riv, e),
      });

      r.on(rive.EventType.Loop, () => {
        const depart = parseFloat(canvas.dataset.depart) || 0;
        if (depart > 0 && !r.tourFini) {
          r.tourFini = true;
          setTimeout(() => r.pause(), depart * 1000);
        } else if (depart === 0) {
          r.pause();
        }
      });

      instances.push(r);
    });

    if (instances.length) groupes.push({ media, instances, milieu: !!media.querySelector('[data-milieu]') });
  });

  if (!groupes.length) return;

  function jouer(instances) {
    instances.forEach(r => {
      if (!r._charge) { r._aJouer = true; return; }
      const c = r.canvas;
      r.reset({
        autoBind: true,
        animations: c.dataset.anim,
        stateMachines: c.dataset.machine,
      });
      appliquerPaletteRive(r, c);
      r.tourFini = false;
      const depart = parseFloat(c.dataset.depart);
      if (c.dataset.anim && depart > 0) r.scrub(c.dataset.anim, depart);
      const decalage = parseFloat(c.dataset.decalage) || 0;
      setTimeout(() => r.play(), decalage);
    });
  }

  function auMilieu(element, action) {
    new IntersectionObserver(
      entries => entries.forEach(entry => { if (entry.isIntersecting) action(); }),
      { root: zoneScroll, rootMargin: '-50% 0px -50% 0px', threshold: 0 }
    ).observe(element);
  }

  const premier = groupes[0].milieu ? null : groupes[0];

  if (premier) {
    const lancerPremiere = () => setTimeout(() => jouer(premier.instances), 400);
    if (window.Berny) Berny.apresIntro(lancerPremiere); else lancerPremiere();

    let dejaEnHaut = true;
    zoneScroll.addEventListener('scroll', () => {
      if (zoneScroll.scrollTop === 0) {
        if (!dejaEnHaut) jouer(premier.instances);
        dejaEnHaut = true;
      } else {
        dejaEnHaut = false;
      }
    });
  }
  function surveillerLesAutres() {
    groupes.filter(g => g !== premier).forEach(groupe => {
      const lancer = () => jouer(groupe.instances);
      if (groupe.milieu) auMilieu(groupe.media, lancer);
      else surPassage(groupe.media, lancer);
    });
  }
  if (window.Berny) Berny.apresIntro(surveillerLesAutres); else surveillerLesAutres();
}


// ---------- Dessins (galerie + schémas) : infobulle et pop-up ----------
function initDessins() {
  const modal = document.getElementById('modal_dessin');
  const items = document.querySelectorAll('.item_dessin');
  if (!modal || !items.length) return;

  const modalTitre = modal.querySelector('.modal_dessin_titre');
  const modalDef = modal.querySelector('.modal_dessin_def');
  const boutonFermer = modal.querySelector('.fermer_modal');
  let ouvertPar = null;

  items.forEach(item => {
    const nom = item.dataset.nom;
    const def = item.dataset.def;
    const dessin = item.querySelector('img, svg.dessin');
    const srcDessin = dessin?.getAttribute('src') || dessin?.dataset.src;
    const imageActeur = item.dataset.imageModal;

    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip_dessin';

    if (imageActeur) {
      tooltip.classList.add('tooltip_acteur');

      const imgActeur = document.createElement('img');
      imgActeur.className = 'tooltip_acteur_image';
      imgActeur.src = imageActeur;
      imgActeur.alt = '';

      const texte = document.createElement('div');
      texte.className = 'tooltip_acteur_texte';
      const titre = document.createElement('h3');
      titre.textContent = nom;
      const p = document.createElement('p');
      p.textContent = def;
      texte.append(titre, p);

      tooltip.append(imgActeur, texte);
    } else {
      tooltip.textContent = def;
    }
    item.appendChild(tooltip);

    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    if (nom) item.setAttribute('aria-label', nom);
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); }
    });
    item.addEventListener('focus', () => item.classList.add('focus_clavier'));
    item.addEventListener('blur', () => item.classList.remove('focus_clavier'));

    item.addEventListener('click', () => {
      ouvertPar = item;
      const nouvelle = document.createElement('img');
      nouvelle.className = 'modal_dessin_image';
      nouvelle.alt = '';
      nouvelle.src = imageActeur || srcDessin;
      modal.querySelector('.modal_dessin_image').replaceWith(nouvelle);
      window.insererDessin?.(nouvelle);

      modalTitre.textContent = nom;
      modalDef.textContent = def;
      modal.classList.toggle('modal_acteur', !!imageActeur);
      modal.classList.add('visible');
      boutonFermer.focus();
    });
  });

  function fermer() {
    if (!modal.classList.contains('visible')) return;
    modal.classList.remove('visible');
    ouvertPar?.focus();
  }

  boutonFermer.addEventListener('click', fermer);
  modal.addEventListener('click', e => { if (e.target === modal) fermer(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') fermer();
    if (e.key === 'Tab' && modal.classList.contains('visible')) {
      e.preventDefault();
      boutonFermer.focus();
    }
  });
}


// ---------- Pop-ups déplaçables (rappels, bulles d'aide…) ----------
function initDeplacables(racine = document) {
  racine.querySelectorAll('[data-deplacable]:not([data-deplacable-pret])').forEach(el => {
    el.dataset.deplacablePret = 'oui';
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    if (!el.hasAttribute('aria-roledescription')) el.setAttribute('aria-roledescription', 'fenêtre déplaçable');

    let dx = 0, dy = 0;
    let depart = null;

    const appliquer = () => { el.style.translate = `${dx}px ${dy}px`; };
    const relire = () => {
      [dx = 0, dy = 0] = (el.style.translate || '0px 0px').split(' ').map(v => parseFloat(v) || 0);
    };

    function borner() {
      el.style.translate = '0px 0px';
      const r = el.getBoundingClientRect();
      const garde = 40;
      dx = Math.min(Math.max(dx, garde - r.right), window.innerWidth - garde - r.left);
      dy = Math.min(Math.max(dy, -r.top), window.innerHeight - garde - r.top);
      appliquer();
    }

    el.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      if (e.target.closest('button, a, input, select, textarea, label, [contenteditable]')) return;
      relire();
      depart = { x: e.clientX - dx, y: e.clientY - dy };
      el.setPointerCapture(e.pointerId);
      el.classList.add('deplacement_en_cours', 'deplacement');
      e.preventDefault();
    });

    el.addEventListener('pointermove', e => {
      if (!depart) return;
      dx = e.clientX - depart.x;
      dy = e.clientY - depart.y;
      appliquer();
    });

    const lacher = e => {
      if (!depart) return;
      depart = null;
      el.classList.remove('deplacement_en_cours', 'deplacement');
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      borner();
    };
    el.addEventListener('pointerup', lacher);
    el.addEventListener('pointercancel', lacher);

    el.addEventListener('keydown', e => {
      if (e.target !== el) return;
      const pas = e.shiftKey ? 40 : 10;
      const fleches = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] };
      if (!fleches[e.key]) return;
      e.preventDefault();
      relire();
      dx += fleches[e.key][0];
      dy += fleches[e.key][1];
      borner();
    });

    window.addEventListener('resize', () => { if (dx || dy) borner(); });
  });
}


// ---------- Mascotte Rive (Berny) ----------

function demarrerMascotte(canvas) {
    if (window.Berny && (canvas.dataset.moment || canvas.hasAttribute('data-entree'))) return Berny.demarrer(canvas);
  if (typeof rive === 'undefined') return null;
  canvas.style.aspectRatio = `${canvas.getAttribute('width')} / ${canvas.getAttribute('height')}`;
  canvas._rive?.cleanup();

  const r = new rive.Rive({
    src: canvas.dataset.riv,
    canvas: canvas,
    autoplay: true,
    stateMachine: canvas.dataset.machine,
    autoBind: true,
    onLoad: () => {
      r.resizeDrawingSurfaceToCanvas();
      appliquerPaletteRive(r, canvas);
    },
    onLoadError: e => console.error('Rive (mascotte) :', canvas.dataset.riv, e),
  });
  canvas._rive = r;
  return r;
}

function arreterMascotte(canvas) {
    if (window.Berny) { Berny.arreter(canvas); return; }
  canvas._rive?.cleanup();
  canvas._rive = null;
}

function lancerMascotteRive(dialog) {
  const canvas = dialog.querySelector('canvas.mascotte_riv');
  if (!canvas || !demarrerMascotte(canvas)) return;
  dialog.addEventListener('close', () => arreterMascotte(canvas), { once: true });
}

function initMascottesRive() {
  const canvases = [...document.querySelectorAll('canvas.mascotte_riv')].filter(c => !c.closest('dialog') && !c.dataset.surveille && !c.dataset.moment);
  if (!canvases.length) return;

  const obs = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting && !entry.target._rive) demarrerMascotte(entry.target);
    else if (!entry.isIntersecting) arreterMascotte(entry.target);
  }));
  canvases.forEach(c => obs.observe(c));
}

// ---------- Pop-up mascotte ----------
function initPopMascotte() {
  const pop = document.querySelector('dialog.pop_mascotte:not(.pop_fin)');
    if (!pop) return;

  const estIntro = !!pop.querySelector('canvas[data-entree]');
  const cleIntro = 'spoc_intro_chap_' + numChapitre;

  function siIntroPasVue(action) {
    if (!estIntro) return action();
    apresMemoire(() => {
      if (!window.Memoire?.lire(cleIntro)) action();
      else {
        window.Berny?.passerIntro?.();
        document.querySelector(pop.dataset.afficherApres || null)?.classList.remove('cache');
      }
    });
  }

  function placer() {
    const haut  = document.getElementById('haut');
    const titre = document.getElementById('titre_chapitre');
    if (!haut || !titre || window.innerWidth <= 700) {
      pop.classList.remove('placee');
      pop.style.top = pop.style.left = '';
      return;
    }
    pop.classList.add('placee');
    pop.style.top  = (haut.getBoundingClientRect().bottom + 25) + 'px';
    pop.style.left = (titre.getBoundingClientRect().left + 120) + 'px';
  }

  const voile = document.createElement('div');
  voile.className = 'voile_mascotte';
  voile.setAttribute('aria-hidden', 'true');
  document.body.appendChild(voile);

  function placerVoile() {
    const cible = zoneScroll || document.body;
    const r = cible.getBoundingClientRect();
    Object.assign(voile.style, {
      left: r.left + 'px', top: r.top + 'px',
      width: r.width + 'px', height: r.height + 'px'
    });
  }

  function ouvrir() {
    placer();
    placerVoile();
    pop.showModal();
    if (window.Berny) Berny.dansDialog(pop);
    else if (pop.querySelector('canvas[data-riv]')) lancerMascotteRive(pop);
    if (estIntro) window.Memoire?.ecrire(cleIntro, 1);
    voile.classList.add('visible');
  }

  pop.addEventListener('close', () => voile.classList.remove('visible'));

  pop.querySelector('.fermer_modal')?.addEventListener('click', () => pop.close());

  const sansFermer = pop.hasAttribute('data-sans-fermer');
  pop.addEventListener('cancel', e => { if (sansFermer) e.preventDefault(); });

  pop.addEventListener('click', e => {
    if (sansFermer) return;
    const r = pop.getBoundingClientRect();
    const dedans = e.clientX >= r.left && e.clientX <= r.right
                && e.clientY >= r.top  && e.clientY <= r.bottom;
    if (!dedans) pop.close();
  });

  window.addEventListener('resize', () => { if (pop.open) { placer(); placerVoile(); } });

  const apres = pop.dataset.afficherApres && document.querySelector(pop.dataset.afficherApres);
  if (apres) {
    pop.addEventListener('close', () => {
      if (apres.classList.contains('cache')) afficherPartie(apres);
    });
  }
  pop.querySelectorAll('[data-fermer-pop]').forEach(b => b.addEventListener('click', () => pop.close()));

  if (pop.dataset.ouverture === 'bouton') {
    document.querySelectorAll('[data-ouvrir-mascotte]').forEach(b => {
      b.addEventListener('click', () => {
        (b.closest('.conteneur_depart') || b).remove();
        ouvrir();
      });
    });
    return;
  }

  siIntroPasVue(programmerOuverture);

  function programmerOuverture() {
    const declencheur = pop.dataset.declencheur && document.querySelector(pop.dataset.declencheur);

    const seuilScroll = parseInt(pop.dataset.scroll, 10);
    if (!isNaN(seuilScroll) && zoneScroll) {
      function verifierScroll() {
        if (zoneScroll.scrollTop >= seuilScroll) {
          zoneScroll.removeEventListener('scroll', verifierScroll);
          ouvrir();
        }
      }
      zoneScroll.addEventListener('scroll', verifierScroll);
      return;
    }

    if (declencheur && zoneScroll) {
      function verifier() {
        const r = declencheur.getBoundingClientRect();
        const z = zoneScroll.getBoundingClientRect();
        if (r.top >= z.top && r.bottom <= z.bottom) {
          zoneScroll.removeEventListener('scroll', verifier);
          ouvrir();
        }
      }
      zoneScroll.addEventListener('scroll', verifier);
    } else {
      setTimeout(ouvrir, 1000);
    }
  }
}

// ---------- Encadré mascotte « pour aller plus loin » ----------
function initRappelFin() {
  const rappel = document.getElementById('rappel_fin');
  if (!rappel || !zoneScroll) return;

  if (rappel.hasAttribute('data-deplacable')) rendreDeplacable(rappel);

  const des    = rappel.dataset.des    && document.querySelector(rappel.dataset.des);
  const jusqua = rappel.dataset.jusqua && document.querySelector(rappel.dataset.jusqua);

  if (des && jusqua) {
    function verifier() {
      const zone    = zoneScroll.getBoundingClientRect();
      const lisible = des.getBoundingClientRect().bottom <= zone.bottom;
      const passe   = jusqua.getBoundingClientRect().top < zone.top + zone.height / 2;
      const visible = lisible && !passe;
      if (visible) rappel.hidden = false;
      rappel.classList.toggle('sortie', !visible);
    }
    zoneScroll.addEventListener('scroll', verifier);
    window.addEventListener('resize', verifier);
    verifier();
    return;
  }

  const bouton = document.querySelector('.bouton_suite');
  if (!bouton) return;

  const observateur = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) {
      rappel.hidden = false;
      observateur.disconnect();
    }
  }, { root: zoneScroll, threshold: 0.5 });

  observateur.observe(bouton);
}


// ---------- Graphiques en barres + boutons produit A / B ----------
function initGraphiques() {
  document.querySelectorAll('.graphique').forEach(graph => {
    const max = parseFloat(graph.dataset.max) || 10;
    const barres = [];
    const noms = [];
    let produitActif = 'a';

    const zone = document.createElement('div');
    zone.className = 'graph_zone';
    const ligneNoms = document.createElement('div');
    ligneNoms.className = 'graph_noms';

    graph.querySelectorAll('.graph_donnee').forEach(donnee => {
      const groupe = document.createElement('div');
      groupe.className = 'graph_groupe';

      const barre = document.createElement('div');
      barre.className = 'graph_barre';
      barre.dataset.a = (parseFloat(donnee.dataset.a) / max) * 100 + '%';
      barre.dataset.b = (parseFloat(donnee.dataset.b) / max) * 100 + '%';
      groupe.appendChild(barre);
      zone.appendChild(groupe);
      barres.push(barre);

      const nom = document.createElement('div');
      nom.textContent = donnee.dataset.nom;
      ligneNoms.appendChild(nom);
      noms.push(nom);

      donnee.remove();
    });

    graph.append(zone, ligneNoms);

    const cache = () => graph.classList.contains('vue_cachee');

    function decaler(pas) {
      barres.forEach((b, i) => b.style.transitionDelay = i * pas + 's');
      noms.forEach((n, i) => n.style.transitionDelay = i * pas + 's');
    }

    function afficherProduit(produit) {
      produitActif = produit;
      if (cache()) return;
      barres.forEach(b => b.style.height = b.dataset[produit]);
    }

    function monter() {
      graph.classList.remove('descente', 'noms_caches');
      decaler(0.12);
      requestAnimationFrame(() => afficherProduit(produitActif));
    }

    function descendre() {
      graph.classList.add('descente', 'noms_caches');
      decaler(0.05);
      barres.forEach(b => b.style.height = '0');
    }

    function jouer() {
      if (cache()) return;
      graph.classList.add('reset');
      barres.forEach(b => b.style.height = '0');
      void graph.offsetHeight;
      graph.classList.remove('reset');
      monter();
    }

    decaler(0.12);

    const boutons = document.querySelectorAll(`.choix_produit[data-graph~="${graph.id}"] .bouton_produit`);
    boutons.forEach(bouton => {
      bouton.addEventListener('click', () => {
        boutons.forEach(b => b.classList.toggle('actif', b === bouton));
        afficherProduit(bouton.dataset.produit);
      });
    });

    graph.addEventListener('affichee', monter);
    graph.addEventListener('masquee', descendre);
    surPassage(graph, jouer);
  });
}


// ---------- Changement de vue d'un graphique ----------
function initChoixVue() {
  document.querySelectorAll('.choix_vue').forEach(groupe => {
    const boutons = [...groupe.querySelectorAll('.bouton_vue')];
    let enCours = false;

    boutons.forEach(bouton => {
      bouton.addEventListener('click', () => {
        const ancienBouton = boutons.find(b => b.classList.contains('actif'));
        if (enCours || bouton === ancienBouton) return;
        enCours = true;

        boutons.forEach(b => {
          b.classList.toggle('actif', b === bouton);
          b.setAttribute('aria-pressed', b === bouton);
        });

        const ancien = document.getElementById(ancienBouton.dataset.vue);
        const nouveau = document.getElementById(bouton.dataset.vue);

        ancien.dispatchEvent(new Event('masquee'));
        setTimeout(() => {
          ancien.classList.add('vue_cachee');
          nouveau.classList.remove('vue_cachee');
          nouveau.dispatchEvent(new Event('affichee'));
          enCours = false;
        }, 700);
      });
    });
  });
}


// ---------- Défilement par étapes ----------
function initRecentrage() {
  if (!zoneScroll) return;

  document.querySelectorAll('[data-recentrer]').forEach(cible => {
    let actif = true;
    let dernierGeste = 0;

    const premiere = cible.dataset.premiereEtape
      ? document.querySelector(cible.dataset.premiereEtape)
      : null;

    const avant = (cible.dataset.etapesAvant || '')
      .split(/\s+/).filter(Boolean)
      .map(sel => document.querySelector(sel)).filter(Boolean)
      .map(el => [el]);

    function lignesBlocs() {
      const lignes = [];
      cible.querySelectorAll('.qcm_bloc').forEach(b => {
        const ligne = lignes.find(l => Math.abs(l[0].offsetTop - b.offsetTop) < 5);
        if (ligne) ligne.push(b);
        else lignes.push([b]);
      });
      return lignes;
    }

    function etapes() {
      const lignes = lignesBlocs();
      if (!lignes.length) return [...avant, ...(premiere ? [premiere] : [[cible]])];
      return [...avant, ...(premiere ? [premiere, ...lignes.slice(1)] : lignes)];
    }

    function positionDe(etape) {
      const hauteurBandeau = document.getElementById('haut')?.offsetHeight || 0;
      const rectZone = zoneScroll.getBoundingClientRect();
      const maximum = zoneScroll.scrollHeight - zoneScroll.clientHeight;
      let position;

      if (Array.isArray(etape)) {
        const rect = rectDe(etape);
        const hauteurVisible = zoneScroll.clientHeight - hauteurBandeau;
        const marge = Math.max(20, (hauteurVisible - rect.height) / 2);
        position = zoneScroll.scrollTop + (rect.top - rectZone.top) - hauteurBandeau - marge;
      } else {
        const rect = etape.getBoundingClientRect();
        position = zoneScroll.scrollTop + (rect.top - rectZone.top) - hauteurBandeau - 15;
      }

      return Math.min(maximum, Math.max(0, position));
    }

    function allerA(liste, i) {
      glisserA(positionDe(liste[i]), () => {
        if (i === liste.length - 1) setTimeout(() => { actif = false; }, 300);
      });
    }

    function avancer() {
      const liste = etapes();
      const ici = zoneScroll.scrollTop;
      const i = liste.findIndex(etape => positionDe(etape) > ici + 10);

      if (i === -1) {
        actif = false;
        return;
      }
      allerA(liste, i);
    }

    function enService() {
      if (cible.closest('.cache')) return false;
      if (cible.classList.contains('corrige')) actif = false;
      return actif;
    }

    zoneScroll.addEventListener('wheel', e => {
      if (!enService() || e.deltaY <= 0) return;
      e.preventDefault();

      const maintenant = performance.now();
      const nouveauGeste = maintenant - dernierGeste > 250;
      dernierGeste = maintenant;

      if (nouveauGeste && !glissementEnCours) avancer();
    }, { passive: false });

    window.addEventListener('keydown', e => {
      if (!enService() || e.target.closest('input, button, textarea')) return;

      if (['ArrowDown', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault();
        if (!glissementEnCours) avancer();
      }
    });

    cible.addEventListener('click', e => {
      if (!enService()) return;

      const bloc = e.target.closest('.qcm_bloc');
      if (!bloc) return;

      const liste = etapes();
      const i = lignesBlocs().findIndex(l => l.includes(bloc));
      if (i === -1 || !liste[i]) return;

      if (Math.abs(positionDe(liste[i]) - zoneScroll.scrollTop) > 10) allerA(liste, i);
    });
  });
}


// ---------- QCM avec correction à lire ----------
function initQCM() {
  document.querySelectorAll('.qcm').forEach(qcm => {
    tirerBlocs(qcm);
    lierNotion(qcm);

    const blocs = [...qcm.querySelectorAll('.qcm_bloc')];
    const lus = new Set();
    const progressionDebut    = parseFloat(qcm.dataset.progressionDebut || 0);
    const progressionReponses = parseFloat(qcm.dataset.progressionReponses ?? progressionDebut);
    const progressionFin      = parseFloat(qcm.dataset.progressionFin || 100);
    let etape = 'reponse';

    const pied = document.createElement('div');
    pied.className = 'qcm_pied';
    pied.innerHTML = '<button class="qcm_verifier" type="button"></button>';
    document.body.appendChild(pied);
    const bouton = pied.querySelector('.qcm_verifier');
    bouton.textContent = qcm.dataset.texteCorrection || 'voir la correction';

    const legende = document.createElement('div');
    legende.className = 'qcm_legende';
    legende.innerHTML = `
      <span class="juste">bonne réponse cochée</span>
      <span class="erreur">mauvaise réponse cochée</span>
      <span class="oubli">bonne réponse oubliée</span>
      <span class="neutre">ni vraie ni fausse</span>`;
    document.body.appendChild(legende);

    const partieQcm = qcm.closest('.partie_activite');
    if (partieQcm && partieQcm.classList.contains('cache')) {
      pied.style.display = 'none';
      partieQcm.addEventListener('affichee', () => { pied.style.display = ''; }, { once: true });
    }

    const rappel = qcm.dataset.rappel && document.querySelector(qcm.dataset.rappel);
    const rappelApres = parseInt(qcm.dataset.rappelApres, 10) || 0;

    const aide = qcm.dataset.aide && document.querySelector(qcm.dataset.aide);
    const aideDelai = parseInt(qcm.dataset.aideDelai, 10) || 5000;
    const cacherAide = () => { if (aide) aide.hidden = true; };
    aide?.querySelector('.qcm_fermer')?.addEventListener('click', cacherAide);

    qcm.addEventListener('change', e => {
      if (etape !== 'reponse') return;
      // data-une-reponse : une seule case par question, cocher une case décoche les autres
      if ('uneReponse' in qcm.dataset && e.target.checked) {
        e.target.closest('.qcm_bloc')?.querySelectorAll('.qcm_option input').forEach(c => { if (c !== e.target) c.checked = false; });
      }
      const repondus = blocs.filter(b => b.querySelector('.qcm_option input:checked')).length;
      reglerProgression(progressionDebut + (repondus / blocs.length) * (progressionReponses - progressionDebut), 100);
    });

    function lire(bloc) {
      if (etape !== 'correction' || lus.has(bloc)) return;
      lus.add(bloc);
      bloc.classList.add('lu');
      cacherAide();
      reglerProgression(progressionReponses + (lus.size / blocs.length) * (progressionFin - progressionReponses), 100);
      const revues = blocs.filter(b => b.classList.contains('a_revoir') && lus.has(b)).length;
      if (rappel) rappel.hidden = !(revues >= rappelApres && lus.size < blocs.length);
            if (lus.size === blocs.length) {
        bouton.disabled = false;
        bouton.title = '';
      }
    }

    bouton.addEventListener('click', () => {
      if (etape === 'reponse') {
        etape = 'correction';
        reglerProgression(progressionReponses, 100);
        qcm.classList.add('corrige');
        legende.classList.add('visible');

        if (rappel && rappelApres === 0) rappel.hidden = false;

        if (aide) {
          setTimeout(() => {
            const revues = blocs.filter(b => b.classList.contains('a_revoir') && lus.has(b)).length;
            if (etape === 'correction' && revues === 0 && lus.size < blocs.length) aide.hidden = false;
                    }, aideDelai);
        }

        document.body.classList.add('notions_au_clic');
        document.querySelectorAll('.mot_notion.epingle').forEach(m => m.classList.remove('epingle'));
        document.querySelectorAll('.boite_notion').forEach(b => b.classList.add('arriere_plan'));

        qcm.querySelectorAll('.qcm_option input').forEach(c => {
          c.disabled = true;
          const option = c.closest('.qcm_option');
          const juste = c.hasAttribute('data-juste');
          const neutre = c.hasAttribute('data-neutre');

          if (neutre) option.classList.add('neutre');
          else if (juste && c.checked) option.classList.add('juste');
          else if (juste) option.classList.add('oubli');
          else if (c.checked) option.classList.add('erreur');
        });

        bouton.textContent = qcm.dataset.texteSuite || 'continuer';
        bouton.disabled = true;
        bouton.title = 'ouvre la correction des questions à revoir pour continuer';

        qcm.dispatchEvent(new Event('corrige'));
        return;
      }

      if (etape === 'correction') {
        etape = 'fini';
        rappel?.remove();
        aide?.remove();

        document.querySelectorAll('.boite_notion').forEach(b => b.classList.remove('visible', 'arriere_plan'));

        const cible = qcm.dataset.suiteCible && document.querySelector(qcm.dataset.suiteCible);
        if (cible) {
          pied.remove();
          legende.remove();
          document.querySelector(qcm.dataset.partieActuelle)?.classList.add('cache');
          afficherPartie(cible);
        } else {
          if (estDernierePage()) marquerPartieFaite(numPartie);
          const lien = lienSuivant();
          if (lien) window.location.href = lien;
        }
      }
    });

    const texteBouton = qcm.dataset.texteBoutonCorrection || 'voir la correction';

    const DUREE_TEXTE = 200;
    const DUREE_BOITE = 350;

    function deplier(bloc, ouvrir) {
      const zone = bloc._correction;
      if (!zone) return;
      clearTimeout(zone._minuteur);
      bloc.classList.toggle('ouverte', ouvrir);
      zone.bouton.setAttribute('aria-expanded', String(ouvrir));
      if (ouvrir) zone.bouton.setAttribute('aria-label', 'fermer la correction');
      else zone.bouton.removeAttribute('aria-label');
      zone.contenu.inert = !ouvrir;

      if (ouvrir) {
        zone.classList.add('ouverte', 'texte_visible');
        lire(bloc);
        zone._minuteur = setTimeout(() => montrerEnEntier(zone), DUREE_BOITE + 150);
      } else {
        zone.classList.remove('texte_visible');
        zone._minuteur = setTimeout(() => zone.classList.remove('ouverte'), DUREE_TEXTE);
      }
    }

    function montrerEnEntier(zone) {
      if (!zoneScroll || !zone.classList.contains('ouverte')) return;
      const r = zone.getBoundingClientRect();
      const z = zoneScroll.getBoundingClientRect();
      const bas = Math.min(z.bottom, window.innerHeight)
                - (document.getElementById('bandeau_bas')?.offsetHeight || 0) - 40;
      const depasse = r.bottom - bas;
      if (depasse <= 0) return;
      const hautMax = r.top - z.top - 20;
      const decalage = Math.min(depasse, Math.max(0, hautMax));
      if (decalage <= 0) return;

      const manque = zoneScroll.scrollTop + decalage - (zoneScroll.scrollHeight - zoneScroll.clientHeight);
      if (manque > 0) {
        let espace = document.getElementById('espace_correction');
        if (!espace) {
          espace = document.createElement('div');
          espace.id = 'espace_correction';
          espace.setAttribute('aria-hidden', 'true');
          zoneScroll.appendChild(espace);
        }
        espace.style.height = (espace.offsetHeight + manque) + 'px';
      }
      const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      zoneScroll.scrollBy({ top: decalage, behavior: doux ? 'smooth' : 'auto' });
    }

    blocs.forEach((bloc, i) => {
      const correction = bloc.querySelector('.qcm_correction');
      if (!correction) return;

      const justes = [...bloc.querySelectorAll('.qcm_option input[data-juste]')]
        .map(c => c.closest('.qcm_option').textContent.trim());
      if (justes.length) {
        const tete = document.createElement('div');
        tete.className = 'correction_justes';
        const liste = document.createElement('ul');
        justes.forEach(texte => {
          const li = document.createElement('li');
          li.textContent = texte;
          liste.appendChild(li);
        });
        tete.appendChild(liste);
        correction.prepend(tete);
      }

      const zone = document.createElement('div');
      zone.className = 'correction_depliable';
      zone.hidden = true;

      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'correction_bouton';
      bouton.setAttribute('aria-expanded', 'false');
      const texte = document.createElement('span');
      texte.className = 'correction_bouton_texte';
      texte.textContent = texteBouton;
      bouton.appendChild(texte);

      const contenu = document.createElement('div');
      contenu.className = 'correction_contenu';
      contenu.id = correction.id || `correction_${i + 1}`;
      contenu.inert = true;
      bouton.setAttribute('aria-controls', contenu.id);

      const place = document.createElement('div');
      place.className = 'correction_place';
      place.hidden = true;
      correction.replaceWith(place);
      correction.removeAttribute('id');
      contenu.appendChild(correction);
      zone.append(bouton, contenu);
      place.appendChild(zone);

      zone.bouton = bouton;
      zone.contenu = contenu;
      bloc._correction = zone;

      bouton.addEventListener('click', () => deplier(bloc, !zone.classList.contains('ouverte')));
      zone.addEventListener('keydown', e => {
        if (e.key === 'Escape' && zone.classList.contains('ouverte')) {
          e.preventDefault();
          deplier(bloc, false);
          bouton.focus();
        }
      });
    });

    const motsResultat = {
      juste: 'bonne réponse',
      erreur: 'erreur',
      oubli: 'bonne réponse oubliée',
      neutre: 'ni vraie ni fausse'
    };
    qcm.addEventListener('corrige', () => {
      blocs.forEach(bloc => {
        const aRevoir = !!bloc.querySelector('.qcm_option.erreur, .qcm_option.oubli');
        bloc.classList.toggle('a_revoir', aRevoir);
        if (bloc._correction) {
          bloc._correction.hidden = false;
          bloc._correction.parentElement.hidden = false;
        }
        if (!aRevoir || !bloc._correction) lire(bloc);
      });
      qcm.querySelectorAll('.qcm_option').forEach(option => {
        const type = Object.keys(motsResultat).find(t => option.classList.contains(t));
        if (!type) return;
        const mot = document.createElement('span');
        mot.className = 'visuellement_cache';
        mot.textContent = ` (${motsResultat[type]})`;
        option.appendChild(mot);
      });
    });
  });
}

function tirerBlocs(qcm) {
  const nombre = parseInt(qcm.dataset.tirage, 10);
  const tous = [...qcm.querySelectorAll('.qcm_bloc')];
  if (!nombre || nombre >= tous.length) return;

  const unParNiveau = new Map();
  melanger(tous).forEach(bloc => {
    const niveau = bloc.dataset.niveau || '';
    if (!unParNiveau.has(niveau)) unParNiveau.set(niveau, bloc);
  });

  let gardes = melanger([...unParNiveau.values()]).slice(0, nombre);
  const reste = melanger(tous.filter(b => !gardes.includes(b)));
  gardes = gardes.concat(reste.slice(0, nombre - gardes.length));

  tous.forEach(bloc => { if (!gardes.includes(bloc)) bloc.remove(); });

  qcm.querySelectorAll('.qcm_bloc').forEach((bloc, i) => {
    bloc.classList.toggle('image_droite', i % 2 === 1);
  });
}


function lierNotion(qcm) {
  const texte = qcm.dataset.notion;
  const cibleId = qcm.dataset.notionCible;
  if (!texte || !cibleId) return;

  for (const option of qcm.querySelectorAll('.qcm_option span')) {
    const marcheur = document.createTreeWalker(option, NodeFilter.SHOW_TEXT);
    let noeud;
    while ((noeud = marcheur.nextNode())) {
      const i = noeud.textContent.indexOf(texte);
      if (i === -1) continue;

      const milieu = noeud.splitText(i);
      milieu.splitText(texte.length);
      const mot = document.createElement('span');
      mot.className = 'mot_notion';
      mot.dataset.cible = cibleId;
      milieu.replaceWith(mot);
      mot.appendChild(milieu);

      initNotions();
      return;
    }
  }
}


// ---------- Classement par glisser-déposer ----------
function initClassement() {
  const scenariosQcm = new Set(
    [...document.querySelectorAll('.qcm_bloc[data-scenario]')].map(b => b.dataset.scenario)
  );

  document.querySelectorAll('.classement').forEach(classement => {
    if (scenariosQcm.size) {
      classement.querySelectorAll('.carte[data-scenario], .classement_correction [data-scenario]').forEach(el => {
        if (!scenariosQcm.has(el.dataset.scenario)) el.remove();
      });
    }

    const parScenario = parseInt(classement.dataset.cartesParScenario, 10);
    if (parScenario) {
      const groupes = new Map();
      classement.querySelectorAll('.carte[data-scenario]').forEach(c => {
        if (!groupes.has(c.dataset.scenario)) groupes.set(c.dataset.scenario, []);
        groupes.get(c.dataset.scenario).push(c);
      });
      groupes.forEach(liste => melanger(liste).slice(parScenario).forEach(c => c.remove()));
    }

    const cartes = [...classement.querySelectorAll('.carte')];
    const zones = [...classement.querySelectorAll('.niveau, .reserve')];
    const correction = classement.querySelector('.classement_correction');
    const debut = parseFloat(classement.dataset.progressionDebut || 0);
    const placement = parseFloat(classement.dataset.progressionPlacement || 100);
    let etape = 'reponse';
    let choisie = null;

    const pied = document.createElement('div');
    pied.className = 'qcm_pied';
    pied.innerHTML = '<button class="qcm_verifier" type="button" disabled></button>';
    document.body.appendChild(pied);
    const bouton = pied.querySelector('button');
    bouton.textContent = classement.dataset.texteCorrection || 'voir la correction';
    bouton.title = 'place toutes les cartes pour voir la correction';

    const partieActivite = classement.closest('.partie_activite');
    if (partieActivite && partieActivite.classList.contains('cache')) {
      pied.style.display = 'none';
      partieActivite.addEventListener('affichee', () => { pied.style.display = ''; }, { once: true });
    }

    const depotDe = zone => zone.classList.contains('depot') ? zone : zone.querySelector('.depot');

    function zoneSous(x, y) {
      return document.elementsFromPoint(x, y).find(el => zones.includes(el)) || null;
    }

    function marquerSurvol(zone) {
      zones.forEach(z => z.classList.toggle('survol', z === zone));
    }

    function amenerSchema(carte) {
      const reserve = carte.closest('.reserve');
      if (!reserve || getComputedStyle(reserve).position !== 'fixed') return;

      const aCentrer = classement.dataset.centrer ? [...classement.querySelectorAll(classement.dataset.centrer)] : [];
      if (aCentrer.length) {
        const rects = aCentrer.map(el => el.getBoundingClientRect());
        const haut = Math.min(...rects.map(r => r.top));
        const bas = Math.max(...rects.map(r => r.bottom));
        const z = zoneScroll.getBoundingClientRect();
        const hauteurBandeau = document.getElementById('haut')?.offsetHeight || 0;
        const centreVisible = z.top + hauteurBandeau + (zoneScroll.clientHeight - hauteurBandeau) / 2;
        const ecart = (haut + bas) / 2 - centreVisible;
        if (Math.abs(ecart) > 20) glisserA(zoneScroll.scrollTop + ecart);
        return;
      }

      const hauteurBandeau = document.getElementById('haut')?.offsetHeight || 0;
      const ecart = classement.getBoundingClientRect().top
                  - zoneScroll.getBoundingClientRect().top - hauteurBandeau - 15;
      if (Math.abs(ecart) > 10) calerEnHaut(classement);
    }

    const texteCarte = c => c.textContent.trim().replace(/\s+/g, ' ');
    const nomZone = z => {
      const d = depotDe(z);
      return d.dataset.nom || (d.dataset.niveau ? 'niveau ' + d.dataset.niveau : 'les cartes à placer');
    };

    function choisir(carte) {
      choisie = (choisie === carte) ? null : carte;
      cartes.forEach(c => {
        c.classList.toggle('choisie', c === choisie);
        c.setAttribute('aria-pressed', String(c === choisie));
      });
      if (choisie) annoncer(`« ${texteCarte(choisie)} » sélectionnée. Va sur une zone avec Tab, puis Entrée pour la poser.`);
    }

    function deposer(carte, zone) {
      depotDe(zone).appendChild(carte);
      choisie = null;
      cartes.forEach(c => {
        c.classList.remove('choisie');
        c.setAttribute('aria-pressed', 'false');
      });
      annoncer(`« ${texteCarte(carte)} » placée dans « ${nomZone(zone)} ».`);

      const placees = cartes.filter(c => c.closest('.depot').dataset.niveau).length;
      reglerProgression(debut + (placees / cartes.length) * (placement - debut), 100);
      bouton.disabled = placees < cartes.length;
      bouton.title = bouton.disabled ? 'place toutes les cartes pour voir la correction' : '';
    }

    cartes.forEach(carte => {
      carte.tabIndex = 0;
      carte.setAttribute('role', 'button');
      carte.setAttribute('aria-pressed', 'false');

      carte.addEventListener('pointerdown', e => {
        if (etape !== 'reponse') return;
        e.preventDefault();
        const departX = e.clientX;
        const departY = e.clientY;
        let glisse = false;
        carte.setPointerCapture(e.pointerId);

        function bouger(ev) {
          const dx = ev.clientX - departX;
          const dy = ev.clientY - departY;
          if (!glisse && Math.hypot(dx, dy) < 5) return;
          if (!glisse) amenerSchema(carte);
          glisse = true;
          carte.classList.add('en_main');
          carte.style.translate = `${dx}px ${dy}px`;
          marquerSurvol(zoneSous(ev.clientX, ev.clientY));
        }

        function lacher(ev) {
          carte.removeEventListener('pointermove', bouger);
          carte.removeEventListener('pointerup', lacher);
          carte.removeEventListener('pointercancel', lacher);
          carte.classList.remove('en_main');
          carte.style.translate = '';
          marquerSurvol(null);

          if (!glisse) {
            choisir(carte);
            return;
          }
          const zone = zoneSous(ev.clientX, ev.clientY);
          if (zone) deposer(carte, zone);
        }

        carte.addEventListener('pointermove', bouger);
        carte.addEventListener('pointerup', lacher);
        carte.addEventListener('pointercancel', lacher);
      });

      carte.addEventListener('keydown', e => {
        if (etape === 'reponse' && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          choisir(carte);
        }
      });
    });

    zones.forEach(zone => {
      zone.tabIndex = 0;
      zone.setAttribute('aria-label', 'zone : ' + nomZone(zone));
      zone.addEventListener('click', e => {
        if (etape === 'reponse' && choisie && !e.target.closest('.carte')) deposer(choisie, zone);
      });
      zone.addEventListener('keydown', e => {
        if (etape === 'reponse' && choisie && e.target === zone && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          deposer(choisie, zone);
        }
      });
    });

    if (correction) {
      const fermer = document.createElement('button');
      fermer.type = 'button';
      fermer.className = 'qcm_fermer';
      fermer.setAttribute('aria-label', 'fermer la correction');
      correction.prepend(fermer);
      fermer.addEventListener('click', () => correction.classList.remove('ouverte'));
      rendreDeplacable(correction);
    }

    bouton.addEventListener('click', () => {
      if (etape === 'reponse') {
        etape = 'correction';
        reglerProgression(100, 100);
        classement.classList.add('corrige');
        choisie = null;

        const deplacer = classement.dataset.correction === 'deplacer';
        const departs = deplacer ? new Map(cartes.map(c => [c, c.getBoundingClientRect()])) : null;


        cartes.forEach(carte => {
          carte.classList.remove('choisie');
          const bons = carte.dataset.niveau.split(/\s+/);
          const juste = bons.includes(carte.closest('.depot').dataset.niveau);
          carte.classList.add(juste ? 'juste' : 'erreur');
          if (deplacer) {
            if (!juste) classement.querySelector(`.depot[data-niveau="${bons[0]}"]`)?.appendChild(carte);
            return;
          }
          if (!juste) {
            const noms = bons.map(n => classement.querySelector(`.depot[data-niveau="${n}"]`)?.dataset.nom || 'niveau ' + n);
            carte.querySelector('span')?.append(` → ${noms.join(' ou ')}`);
          }
        });

        if (deplacer && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          cartes.forEach(carte => {
            const avant = departs.get(carte);
            const apres = carte.getBoundingClientRect();
            const dx = avant.left - apres.left;
            const dy = avant.top - apres.top;
            if (Math.abs(dx) + Math.abs(dy) < 1) return;
            carte.animate(
              [{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }],
              { duration: 700, easing: 'ease-in-out', delay: 200, fill: 'backwards' }
            );
          });
        }

        if (correction) {
          correction.classList.add('ouverte');
          centrerSur(correction.getBoundingClientRect());
        }

        bouton.textContent = classement.dataset.texteSuite || 'passer à la suite';
        return;
      }

      if (etape === 'correction') {
        etape = 'fini';
        const cible = classement.dataset.suiteCible && document.querySelector(classement.dataset.suiteCible);

        if (cible) {
          pied.remove();
          correction?.classList.remove('ouverte');
          cible.classList.remove('cache');
          cible.dispatchEvent(new Event('affichee'));
            const centre = cible.querySelector('[data-centrer]');
  if (centre) {
    requestAnimationFrame(() => centrerDansZone(centre));
    return;
  }
          requestAnimationFrame(() => centrerSur(cible.getBoundingClientRect()));
        } else {
          terminerActivite();
        }
      }
    });
  });
}


// ---------- Bouton qui affiche une partie cachée ----------
function initAfficher() {
  document.querySelectorAll('[data-afficher]').forEach(bouton => {
    bouton.addEventListener('click', () => {
      const cible = document.querySelector(bouton.dataset.afficher);
      if (!cible) return;
      (bouton.closest('.conteneur_depart') || bouton).remove();
      afficherPartie(cible);
    });
  });
}

function afficherPartie(cible) {
  cible.classList.remove('cache');
  cible.dispatchEvent(new Event('affichee'));
  if (cible.matches('[data-centrer]') || cible.querySelector('[data-centrer]')) return; // centrage au premier scroll (initCentrerAuScroll)
  const haut = cible.querySelector('[data-haut]') || cible.querySelector('.consigne') || cible;
    requestAnimationFrame(() => {
    const t = getComputedStyle(cible).transform;
    const decalage = t && t !== 'none' ? new DOMMatrix(t).m42 : 0;
    calerEnHaut(haut, null, decalage + 10);
  });
}


// ---------- Pop-up de fin de partie (mascotte + fiche synthèse) ----------
function initPopFin() {
  document.querySelectorAll('dialog.pop_fin').forEach(pop => {
    const voile = document.createElement('div');
    voile.className = 'voile_mascotte';
    voile.setAttribute('aria-hidden', 'true');
    document.body.appendChild(voile);

    let vue = false;
    let minuteur = null;

    function ouvrir() {
      clearTimeout(minuteur);
      if (pop.open) return;
      vue = true;
      const r = (zoneScroll || document.body).getBoundingClientRect();
      Object.assign(voile.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      pop.showModal();
if (window.Berny) Berny.dansDialog(pop);
      voile.classList.add('visible');
    }
     pop.addEventListener('close', () => voile.classList.remove('visible'));
    pop.querySelector('.fermer_modal')?.addEventListener('click', () => pop.close());
    // data-sans-fermer : la touche Échap ne ferme pas la pop-up (seul son bouton permet de continuer)
    pop.addEventListener('cancel', e => { if (pop.hasAttribute('data-sans-fermer')) e.preventDefault(); });
    const delai = parseInt(pop.dataset.delai, 10) || 5000;
    if (pop.dataset.apres === 'fin') {
      const bas = document.querySelector('.conteneur_suite');
      if (bas) {
        const obs = new IntersectionObserver(entrees => {
          if (entrees.some(en => en.isIntersecting)) {
            obs.disconnect();
            minuteur = setTimeout(ouvrir, delai);
          }
        }, { root: zoneScroll, threshold: 0.6 });
        obs.observe(bas);
      }
    } else {
      const apres = pop.dataset.apres && document.querySelector(pop.dataset.apres);
      apres?.addEventListener('affichee', () => { minuteur = setTimeout(ouvrir, delai); }, { once: true });
    }

    document.querySelectorAll('[data-fin-activite], .conteneur_suite .bouton_suite').forEach(b => {
      b.addEventListener('click', e => {
        if (vue) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        ouvrir();
      }, { capture: true });
    });

    pop.querySelectorAll('[data-ouvrir-fiche]').forEach(b => {
      const fiche = document.querySelector(b.dataset.ouvrirFiche);
      if (!fiche) return;
      b.addEventListener('click', () => fiche.showModal());
    });

    function trouverPastille() {
      if (pop.dataset.cibleLogo) return document.querySelector(pop.dataset.cibleLogo);
      const image = b => b.querySelector('img, .picto');
      const srcDe = el => el?.getAttribute('src') || el?.dataset?.src || '';
      const bouton = [...document.querySelectorAll('.bouton_icone')].find(b =>
        /fiche|notion/i.test((b.dataset.tooltip || '') + (b.getAttribute('href') || '') + srcDe(image(b))));
      return (bouton && image(bouton)) || bouton || null;
    }

    const logoBulle = pop.querySelector('.logo_fiche');
    const pastilleImg = trouverPastille();
    const srcPastille = pastilleImg?.getAttribute?.('src') || pastilleImg?.dataset?.src;
    if (logoBulle && !logoBulle.getAttribute('src') && srcPastille) logoBulle.setAttribute('src', srcPastille);
    if (logoBulle?.tagName === 'IMG' && /\.svg($|\?)/i.test(logoBulle.getAttribute('src') || '')) {
      fetch(logoBulle.src)
        .then(rep => rep.ok ? rep.text() : Promise.reject())
        .then(texte => {
          const svg = new DOMParser().parseFromString(texte, 'image/svg+xml').querySelector('svg');
          if (!svg) return;
          svg.removeAttribute('width');
          svg.removeAttribute('height');
          svg.setAttribute('class', logoBulle.className);
          svg.setAttribute('aria-hidden', 'true');
          logoBulle.replaceWith(svg);
        })
        .catch(() => { });
    }

    pop.querySelectorAll('[data-suite-logo]').forEach(b => {
      b.addEventListener('click', () => {
        const logo = pop.querySelector('.logo_fiche');
        const cible = trouverPastille();
        const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!logo || !cible || !doux) { terminerActivite(); return; }

        const rectLogo = logo.getBoundingClientRect();
        const pastille = cible.closest('.bouton_icone') || cible;
        const arrivee = pastille.getBoundingClientRect();
        const taille = Math.max(rectLogo.width, rectLogo.height) + 30;
        const vol = document.createElement('div');
        vol.className = 'logo_vol';
        Object.assign(vol.style, {
          left: (rectLogo.left + rectLogo.width / 2 - taille / 2) + 'px',
          top: (rectLogo.top + rectLogo.height / 2 - taille / 2) + 'px',
          width: taille + 'px', height: taille + 'px'
        });
        const copie = logo.cloneNode(true);
        copie.removeAttribute('style');
        vol.appendChild(copie);
        document.body.appendChild(vol);
        const depart = vol.getBoundingClientRect();
        pop.close();

        const dx = (arrivee.left + arrivee.width / 2) - (depart.left + depart.width / 2);
        const dy = (arrivee.top + arrivee.height / 2) - (depart.top + depart.height / 2);
        const echelle = Math.max(arrivee.width / depart.width, 0.2);
        vol.animate([
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 80}px) scale(${(1 + echelle) / 2})`, opacity: 1, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px) scale(${echelle})`, opacity: 0.6 }
        ], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => {
          vol.remove();
          pastille.classList.add('pastille_recoit');
          setTimeout(terminerActivite, 700);
        };
      });
    });
  });

  document.querySelectorAll('dialog.fiche_synthese').forEach(fiche => {
    fiche.querySelector('.qcm_fermer')?.addEventListener('click', () => fiche.close());
    fiche.querySelectorAll('.bouton_imprimer img[src$=".svg"]').forEach(insererSvg);
    fiche.querySelector('.bouton_imprimer')?.addEventListener('click', () => {
      document.documentElement.classList.add('impression_fiche');
      window.print();
    });
  });
  window.addEventListener('afterprint', () => document.documentElement.classList.remove('impression_fiche'));
}


// ---------- Capture d'écran en pop-up ----------
function initCaptures() {
  // [data-aller-suite] : fait comme « passer à la suite » (page suivante + progression)
  document.querySelectorAll('[data-aller-suite]').forEach(b => b.addEventListener('click', () => {
    document.querySelector('.conteneur_suite .bouton_suite')?.click();
  }));  
  document.querySelectorAll('[data-capture]').forEach(bouton => {
    const fenetre = document.querySelector(bouton.dataset.capture);
    if (!fenetre) return;
    bouton.addEventListener('click', () => {
      fenetre.showModal();
      bouton.classList.add('vu');
      verifierTousVus();
    });
  });

  // [data-apres-tous=".selecteur"] : apparaît (et montre « passer à la suite ») quand tous ces éléments ont été ouverts
  function verifierTousVus() {
    document.querySelectorAll('[data-apres-tous]').forEach(el => {
      if (el.tagName === 'DIALOG' ? el.open || el.dataset.vu : !el.hidden) return;
            const tous = [...document.querySelectorAll(el.dataset.apresTous)];
      if (!tous.length || !tous.every(x => x.classList.contains('vu'))) return;
      const montrer = () => {
        if (el.tagName === 'DIALOG') {
          if (el.open) return;
          el.dataset.vu = '1';
          el.addEventListener('close', () => afficherSuite?.(), { once: true });
          el.showModal();
          window.Berny?.dansDialog(el);
          return;
        }
        el.hidden = false;
        if (typeof afficherSuite === 'function') afficherSuite();
      };
      const ouverte = document.querySelector('dialog[open]');
      if (ouverte) ouverte.addEventListener('close', montrer, { once: true });
      else montrer();
    });
  }

  document.querySelectorAll('dialog.fenetre_capture').forEach(fenetre => {
    fenetre.querySelector('.fermer_modal')?.addEventListener('click', () => fenetre.close());
    fenetre.addEventListener('click', e => {
      if (e.target === fenetre) {
        const r = fenetre.getBoundingClientRect();
        const dedans = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!dedans) fenetre.close();
      }
    });
  });
}


// ---------- Bouton de fin d'activité ----------
function initFinActivite() {
  document.querySelectorAll('[data-fin-activite]').forEach(bouton => {
    bouton.addEventListener('click', terminerActivite);
  });
}

// une partie sur plusieurs pages n'est « faite » qu'à la fin de sa dernière page
function estDernierePage() {
  return indexPage === -1 || indexPage === pagesDe(partie).length - 1;
}

function terminerActivite() {
  if (estDernierePage()) marquerPartieFaite(numPartie);
  const lien = lienSuivant();
  if (lien) window.location.href = lien;
}


// ---------- Encadré qui apparaît avec un élément ----------
function initApparitions() {
  document.querySelectorAll('[data-apparait-avec]').forEach(el => {
    const cible = document.querySelector(el.dataset.apparaitAvec);
    if (!cible) return;
    let deja = false;
    surPassage(cible, () => {
      if (deja) return;
      deja = true;
      document.querySelectorAll('[data-apparait-avec]').forEach(autre => { if (autre !== el) autre.hidden = true; });
      el.hidden = false;
    });
    el.querySelector('.qcm_fermer')?.addEventListener('click', () => { el.hidden = true; });
  });
}



// ---------- Bulle (Berny…) qui apparaît au survol ou au focus d'un élément ----------
function initBullesSurvol() {
  document.querySelectorAll('[data-bulle-survol]').forEach(el => {
    const bulle = document.querySelector(el.dataset.bulleSurvol);
    if (!bulle) return;
    let minuterie = null;
    const cleUneFois = el.dataset.bulleUneFois ? 'spoc_bulle_' + el.dataset.bulleUneFois : null;
    const dejaVue = () => { try { return !!sessionStorage.getItem(cleUneFois); } catch (e) { return false; } };
    let ouverte = false;
    const montrer = () => {
      if (!ouverte && cleUneFois && dejaVue()) return;
      clearTimeout(minuterie);
      ouverte = true;
      if (cleUneFois) { try { sessionStorage.setItem(cleUneFois, '1'); } catch (e) {} }
      bulle.classList.remove('sortie');
      bulle.hidden = false;
    };
    const cacher = () => {
      clearTimeout(minuterie);
      minuterie = setTimeout(() => {
        bulle.classList.add('sortie');
        minuterie = setTimeout(() => { bulle.hidden = true; bulle.classList.remove('sortie'); ouverte = false; }, 600);
      }, Number(el.dataset.bulleDelai) || 1500);
    };
    el.addEventListener('mouseenter', montrer);
    el.addEventListener('focus', montrer);
    el.addEventListener('mouseleave', cacher);
    el.addEventListener('blur', cacher);
  });
}



// ---------- Bouton qui déplie / replie un bloc (classe « deplie » sur la cible) ----------
function initDeplier() {
  document.querySelectorAll('[data-deplier]').forEach(bouton => {
    const cible = document.querySelector(bouton.dataset.deplier);
    if (!cible) return;
    bouton.setAttribute('aria-controls', cible.id);
    const texte = bouton.textContent;
    bouton.addEventListener('click', () => {
      const ouvert = cible.classList.toggle('deplie');
      bouton.setAttribute('aria-expanded', String(ouvert));
      if (bouton.dataset.texteReplier) bouton.textContent = ouvert ? bouton.dataset.texteReplier : texte;
    });
  });
}

// ---------- Schéma en cercle : les flèches (dans les 2 sens) vont d'une capsule à l'autre ----------
// <div data-cercle-fleches> avec un <svg viewBox="0 0 100 100"> et des .element_pratique (capsule + bulle).
// Les flèches sont recalculées dès qu'un élément change de taille (bulle qui apparaît…).
function initCerclesFleches() {
  const NS = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('[data-cercle-fleches]').forEach((schema, n) => {
    const svg = schema.querySelector('svg');
    const capsules = [...schema.querySelectorAll('.element_pratique')];
    if (!svg || capsules.length < 2) return;
    const R = 36, ECART = 1.2;
    const idPointe = 'pointe_cercle_' + n;
    svg.innerHTML = `<defs><marker id="${idPointe}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--trait)"/></marker></defs>`;
    const arcs = capsules.map(() => {
      const arc = document.createElementNS(NS, 'path');
      arc.setAttribute('marker-start', `url(#${idPointe})`);
      arc.setAttribute('marker-end', `url(#${idPointe})`);
      svg.appendChild(arc);
      return arc;
    });
    const point = a => [50 + R * Math.cos(a), 50 + R * Math.sin(a)];

    const dessiner = () => {
      const zone = svg.getBoundingClientRect();
      if (!zone.width) return;
      // pour chaque capsule : la portion du cercle qu'elle recouvre (en degrés)
      const portions = capsules.map(c => {
        // la zone occupée : capsule + bulle, seulement les parties visibles (hauteur > 0)
        const visibles = [...c.children].map(e => e.getBoundingClientRect()).filter(r => r.height > 1);
        const r = visibles.length ? {
          left: Math.min(...visibles.map(v => v.left)), top: Math.min(...visibles.map(v => v.top)),
          right: Math.max(...visibles.map(v => v.right)), bottom: Math.max(...visibles.map(v => v.bottom))
        } : c.getBoundingClientRect();
        const b = [(r.left - zone.left) / zone.width * 100 - ECART, (r.top - zone.top) / zone.height * 100 - ECART,
                   (r.right - zone.left) / zone.width * 100 + ECART, (r.bottom - zone.top) / zone.height * 100 + ECART];
        const centre = Math.atan2((b[1] + b[3]) / 2 - 50, (b[0] + b[2]) / 2 - 50) * 180 / Math.PI;
        let debut = centre, fin = centre;
        const dedans = d => { const [x, y] = point(d * Math.PI / 180); return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]; };
        while (dedans(debut - .5) && debut > centre - 179) debut -= .5;
        while (dedans(fin + .5) && fin < centre + 179) fin += .5;
        return { centre, debut, fin };
      }).sort((a, b) => a.centre - b.centre);
      portions.forEach((p, i) => {
        const suivante = portions[(i + 1) % portions.length];
        let a = p.fin, b = suivante.debut;
        while (b <= a) b += 360;
        const [x1, y1] = point(a * Math.PI / 180), [x2, y2] = point(b * Math.PI / 180);
        arcs[i].setAttribute('d', `M${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`);
      });
    };

    const observateur = new ResizeObserver(dessiner);
    observateur.observe(schema);
    capsules.forEach(c => [c, ...c.children].forEach(e => observateur.observe(e)));
    dessiner();
  });
}


// ---------- Frise à étapes (ex. analyse d'usage) ----------
function initFrises() {
  document.querySelectorAll('.frise_usage').forEach(frise => {
    const curseur  = frise.querySelector('.frise_curseur');
    const scenes   = [...frise.querySelectorAll('.frise_scene')];
    const segments = [...frise.querySelectorAll('.frise_segment')];
    if (!curseur || !segments.length) return;

    curseur.min = 1;
    curseur.max = segments.length;

    function afficher(n) {
      curseur.value = n;
      scenes.forEach((s, i) => s.classList.toggle('visible', i === n - 1));
      segments.forEach((s, i) => {
        s.classList.toggle('choisi', i === n - 1);
        s.setAttribute('aria-pressed', String(i === n - 1));
      });
      curseur.setAttribute('aria-valuetext', segments[n - 1].textContent.trim());
    }

    curseur.addEventListener('input', () => afficher(parseInt(curseur.value, 10)));
    segments.forEach((s, i) => s.addEventListener('click', () => afficher(i + 1)));

    afficher(parseInt(curseur.value, 10) || 1);
  });
}

// ---------- Bulle visible entre deux repères (data-montrer-des / data-montrer-jusqua) ----------
// visible quand le haut du 1er repère a passé la ligne (data-ligne, en % de l'écran, 20 par défaut)
// et tant que le haut du 2e repère ne l'a pas atteinte
function initMontrerEntre() {
  if (!zoneScroll) return;
  const auClic = [];
  document.querySelectorAll('[data-montrer-des], [data-montrer-au-clic], [data-montrer-en-bas]').forEach(bulle => {    const des = document.querySelector(bulle.dataset.montrerDes);
    const jusqua = document.querySelector(bulle.dataset.montrerJusqua);
    const declencheur = bulle.dataset.montrerAuClic && document.querySelector(bulle.dataset.montrerAuClic);
    const enBas = 'montrerEnBas' in bulle.dataset;
    if (!des && !declencheur && !enBas) return;
        const part = (Number(bulle.dataset.ligne) || 20) / 100;
    let minuterie = null;
    let armee = false;

    function verifier() {
      const zone = zoneScroll.getBoundingClientRect();
      const ligne = zone.top + zone.height * part;
      const avantFin = !jusqua || jusqua.getBoundingClientRect().top > ligne;
      const enBasDePage = zoneScroll.scrollTop + zoneScroll.clientHeight >= zoneScroll.scrollHeight - 40;
      const visible = enBas
        ? enBasDePage
        : declencheur
          ? armee && avantFin
          : des.getBoundingClientRect().top <= ligne && avantFin;
      if (declencheur && armee && !avantFin) armee = false;
      clearTimeout(minuterie);
      if (visible) {
        bulle.hidden = false;
        bulle.classList.remove('sortie');
      } else if (!bulle.hidden) {
        bulle.classList.add('sortie');
        minuterie = setTimeout(() => { bulle.hidden = true; bulle.classList.remove('sortie'); }, 600);
      }
    }

    // data-montrer-au-clic : la bulle apparaît au survol, au clavier ou au clic sur l'élément, et une seule à la fois
    if (declencheur) {
      const entree = { desarmer: () => { armee = false; verifier(); } };
      auClic.push(entree);
      const armer = () => {
        auClic.forEach(autre => { if (autre !== entree) autre.desarmer(); });
        armee = true;
        verifier();
      };
      ['click', 'mouseenter', 'focus'].forEach(type => declencheur.addEventListener(type, armer));
    }

    zoneScroll.addEventListener('scroll', verifier, { passive: true });
    window.addEventListener('resize', verifier);
    verifier();
  });
}
// ---------- Survol qui révèle un bloc (data-revele="#id") ----------
// l'élément survolé prend la classe « revele » et le bloc caché apparaît en partant de lui.
// avec data-revele-pop : le bloc s'ouvre d'abord dans la pop-up #pop_revele, puis s'y range à la fermeture.
// les éléments [data-visible-avec="#a #b"] apparaissent quand tous ces blocs sont révélés.
function initReveler() {
  const pop = document.getElementById('pop_revele');
  const contenuPop = pop?.querySelector('.pop_revele_contenu');
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function montrerLies() {
    document.querySelectorAll('[data-visible-avec]').forEach(el => {
      if (el.dataset.ferme) return;
      const tous = el.dataset.visibleAvec.split(/\s+/).every(id => document.querySelector(id)?.hidden === false);
      if (tous) el.hidden = false;
    });
  }

  function voler(cible, depuis, scale) {
    if (reduit()) return;
    const b = cible.getBoundingClientRect();
    const e = scale ?? depuis.width / b.width;
    cible.animate([
      { transform: `translate(${depuis.left - b.left}px, ${depuis.top - b.top}px) scale(${e})`, transformOrigin: '0 0', opacity: scale === undefined ? 1 : 0 },
      { transform: 'none', transformOrigin: '0 0', opacity: 1 },
    ], { duration: 800, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  }

  let ouvertPar = null;
  let cibleEnCours = null;
  let cadrePop = null;
  let bloque = null;   // bulle qu'on vient de quitter : ne se rouvre pas tant que la souris est dessus
    let parClavier = false;
    pop?.querySelector('.fermer_modal')?.addEventListener('click', () => pop.close());
    pop?.addEventListener('close', () => {
    const cible = cibleEnCours;
    cibleEnCours = null;
    bloque = ouvertPar;
        if (!cible) return;
    cible.hidden = false;
    voler(cible, cadrePop);
    montrerLies();
    if (parClavier) ouvertPar?.focus({ preventScroll: true });
    else document.activeElement?.blur();  });

  document.querySelectorAll('[data-revele]').forEach(el => {
    const cible = document.querySelector(el.dataset.revele);
    if (!cible) return;
    const enPop = el.hasAttribute('data-revele-pop') && pop && contenuPop;
    const reveler = (clavier = false) => {
      el.classList.add('revele');
      document.querySelectorAll(`[data-legende-de="${el.dataset.revele}"]`).forEach(x => { x.hidden = false; });
      if (!cible.hidden || cibleEnCours === cible || pop?.open) return;
      if (!enPop) {
        cible.hidden = false;
        voler(cible, el.getBoundingClientRect(), 0.3);
        montrerLies();
        return;
      }
      cibleEnCours = cible;
      ouvertPar = el;
      parClavier = clavier;
      contenuPop.innerHTML = cible.innerHTML;
      const depart = el.getBoundingClientRect();
      pop.showModal();
      cadrePop = pop.getBoundingClientRect();
      if (!reduit()) {
        pop.animate([
          { transform: `translate(${depart.left - cadrePop.left}px, ${depart.top - cadrePop.top}px) scale(${depart.width / cadrePop.width})`, transformOrigin: '0 0', opacity: 0 },
          { transform: 'none', transformOrigin: '0 0', opacity: 1 },
        ], { duration: 500, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      }
    };
    // survol : la bulle s'ouvre si la souris reste un court instant dessus (pas au simple passage)
    const delaiSurvol = Number(el.dataset.reveleDelai ?? 350);
    let attente = null;
    el.addEventListener('mouseenter', () => {
      if (el === bloque) return;
      clearTimeout(attente);
      attente = setTimeout(() => reveler(), delaiSurvol);
    });
    el.addEventListener('mouseleave', () => {
      clearTimeout(attente);
      if (el === bloque) bloque = null;
    });
        el.addEventListener('click', () => reveler());
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveler(true); }
    });
    if (!enPop) el.addEventListener('focus', () => reveler(true));  });

  document.querySelectorAll('[data-visible-avec] .qcm_fermer').forEach(b => {
    b.addEventListener('click', () => {
      const bloc = b.closest('[data-visible-avec]');
      bloc.dataset.ferme = '1';
      bloc.hidden = true;
    });
  });
}


// ---------- Discussion avec Berny : une question, des choix, sa réponse, puis l'étape suivante ----------
function initDiscussions() {
  const lent = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.discussion_fil').forEach(fil => {
    const etapes = [...fil.querySelectorAll(':scope > .etape_discussion')];
    const visibles = () => [...fil.children].filter(el => !el.hidden);

    function effacer(puis) {
      const anciens = visibles();
      anciens.forEach(el => el.classList.add('sortie_discussion'));
      setTimeout(() => changer(() => {
        anciens.forEach(el => { el.hidden = true; el.classList.remove('sortie_discussion'); });
        puis();
      }), lent ? 350 : 0);
    }

    // la boîte grandit (ou rétrécit) en douceur quand le contenu change
    function changer(fn) {
      const avant = fil.offsetHeight;
      fn();
      const apres = fil.offsetHeight;
           if (lent && avant !== apres) {
        fil.style.overflow = 'hidden';
        fil.animate([{ height: avant + 'px' }, { height: apres + 'px' }], { duration: 450, easing: 'ease' })
          .finished.then(() => { fil.style.overflow = ''; });
      }
    }

    function montrer(etape) {
      if (!etape) return;
      changer(() => { etape.hidden = false; });
      etape.querySelector('button')?.focus({ preventScroll: true });
    }

    etapes.forEach((etape, i) => {
      etape.querySelectorAll('[data-etape-suivante]').forEach(b =>
        b.addEventListener('click', () => effacer(() => montrer(etapes[i + 1]))));

      const choix = [...etape.querySelectorAll('.choix_discussion')];
      choix.forEach(bouton => bouton.addEventListener('click', () => {
        choix.forEach(c => {
          c.disabled = true;
          c.classList.toggle('choisi', c === bouton);
        });
        setTimeout(() => effacer(() => {
          const reponse = document.createElement('p');
          reponse.className = 'bulle_berny reponse_berny';
          reponse.innerHTML = bouton.dataset.reponse;
          etape.after(reponse);
          const suivante = etapes[i + 1 + (Number(bouton.dataset.sauter) || 0)];
          setTimeout(() => montrer(suivante), lent ? 2000 : 0);
        }), 1000);
      }));
    });
  });
}

function initAssociations() {
  // un « champ » est soit un <select>, soit un groupe de capsules à cocher (.choix_capsules avec des boutons radio)
  const estMenu   = c => c.tagName === 'SELECT';
  const valeurDe  = c => estMenu(c) ? c.value : (c.querySelector('input:checked')?.value || '');
  const choisieDe = c => estMenu(c) ? c.selectedOptions[0] : c.querySelector('input:checked');
  const texteDe   = (c, v) => estMenu(c)
    ? [...c.options].find(o => o.value === v)?.textContent || ''
    : c.querySelector(`input[value="${v}"]`)?.closest('label')?.textContent.trim() || '';
  const bloquer   = c => estMenu(c) ? (c.disabled = true) : c.querySelectorAll('input').forEach(i => { i.disabled = true; });

  document.querySelectorAll('.association').forEach(bloc => {
    const lignes = [...bloc.querySelectorAll('.association_ligne')];
    const message = bloc.querySelector('.association_message');
    let essai = 1;

    const pied = document.createElement('div');
    pied.className = 'qcm_pied';
    pied.hidden = true;
    pied.innerHTML = '<button class="qcm_verifier" type="button"></button>';
    document.body.appendChild(pied);
    const bouton = pied.querySelector('.qcm_verifier');
    bouton.textContent = bloc.dataset.texteVerifier || 'vérifier';

    // une ligne peut avoir plusieurs champs ; la bonne valeur est sur le champ (data-juste) ou sur la ligne
    const champsDe = ligne => [...ligne.querySelectorAll('select, .choix_capsules')];
    const justeDe = (champ, ligne) => champ.dataset.juste || ligne.dataset.juste;
    const toutRempli = () => lignes.every(l => champsDe(l).every(valeurDe));

    lignes.forEach(ligne => {
      const aide = ligne.querySelector('.association_aide');
      if (aide) aide.dataset.texteDefaut = aide.innerHTML;
      champsDe(ligne).forEach(champ => champ.addEventListener('change', () => {
        champ.classList.remove('faux');
        if (!ligne.querySelector('.faux')) ligne.classList.remove('erreur');
        pied.hidden = !toutRempli();
      }));
    });

    bouton.addEventListener('click', () => {
      lignes.filter(l => !l.classList.contains('juste')).forEach(ligne => {
        const champs = champsDe(ligne);
        champs.forEach(c => {
          const bon = valeurDe(c) === justeDe(c, ligne);
          c.classList.toggle('bon', bon);
          c.classList.toggle('faux', !bon);
          if (bon) bloquer(c);
        });
        const faux = champs.filter(c => c.classList.contains('faux'));
        ligne.classList.toggle('juste', !faux.length);
        ligne.classList.toggle('erreur', !!faux.length);
        const aide = ligne.querySelector('.association_aide');
        if (!faux.length || essai === 2) {
          if (aide && !faux.length) aide.hidden = true;
          verrouiller(ligne);
        } else if (aide) {
          // l'aide qui correspond à la mauvaise réponse choisie (data-aide), sinon l'aide de la ligne
          aide.innerHTML = choisieDe(faux[0])?.dataset.aide || aide.dataset.texteDefaut;
          aide.hidden = false;
        }
      });

      const erreurs = lignes.filter(l => l.classList.contains('erreur'));
      if (essai === 1 && erreurs.length) {
        essai = 2;
        bouton.textContent = bloc.dataset.texteSecond || 'vérifier à nouveau';
        message.textContent = erreurs.length === 1
          ? 'Une situation est à revoir.'
          : erreurs.length + ' situations sont à revoir.';
        recentrerExercice(bloc);        return;
      }

      erreurs.forEach(ligne => {
        const texte = ligne.dataset.bonne || champsDe(ligne).map(c => texteDe(c, justeDe(c, ligne))).join(' ');
        const reponse = document.createElement('p');
        reponse.className = 'association_bonne';
        reponse.innerHTML = `bonne réponse&#8239;: <strong>${texte}</strong>`;
        ligne.querySelector('.association_reponse').after(reponse);
      });
      lignes.forEach(verrouiller);
      pied.remove();
      message.textContent = erreurs.length ? 'Voici les bonnes réponses.' : 'Tout est juste, bravo !';
      const suite = document.querySelector(bloc.dataset.suiteCible);
      if (suite) setTimeout(() => afficherPartie(suite), Number(bloc.dataset.delai) || 1200);
          });

    // ligne terminée : champs bloqués, et le corrigé (s'il existe) apparaît
    function verrouiller(ligne) {
      champsDe(ligne).forEach(bloquer);
      const corrige = ligne.querySelector('.association_corrige');
      if (corrige) corrige.hidden = false;
    }
  });
}


// après « vérifier » : la page se centre sur tout l'exercice (consigne comprise), pas sur une seule ligne
function recentrerExercice(bloc) {
  const exercice = bloc.closest('.partie_activite') || bloc;
  if (typeof zoneScroll !== 'undefined' && zoneScroll) centrerDansZone(exercice);
  else exercice.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
// ---------- Activité à relier (clic sur un élément de gauche, puis sur un élément de droite) ----------
// <div class="relier" data-suite-cible="#suite">
//   <svg class="relier_traits"></svg>
//   <div class="relier_gauche"> <div class="relier_item" data-juste="valeur"> <button class="relier_situation">…</button>
//        <p class="association_aide" hidden>aide par défaut</p> <span class="aide_si" data-si="valeur" hidden>aide si cette mauvaise réponse</span>
//        <p class="association_corrige" hidden>corrigé</p> </div> …</div>
//   <div class="relier_droite"> <button class="relier_cible" data-valeur="valeur">…</button> …</div>
//   <p class="association_message visuellement_cache" role="status"></p>
// </div>
function initRelier() {
  const NS = 'http://www.w3.org/2000/svg';
  document.querySelectorAll('.relier').forEach(bloc => {
    const svg = bloc.querySelector('.relier_traits');
    const items = [...bloc.querySelectorAll('.relier_item')];
    const cibles = [...bloc.querySelectorAll('.relier_cible')];
    const message = bloc.querySelector('.association_message');
    const liens = new Map();          // item -> cible reliée
    let choisi = null;                // élément sélectionné (situation ou cible)
    let essai = 1;

    const pied = document.createElement('div');
    pied.className = 'qcm_pied';
    pied.hidden = true;
    pied.innerHTML = '<button class="qcm_verifier" type="button">vérifier</button>';
    document.body.appendChild(pied);
    const bouton = pied.querySelector('.qcm_verifier');

    const situationDe = item => item.querySelector('.relier_situation');
    const cibleDe = valeur => cibles.find(c => c.dataset.valeur === valeur);

    // ---- dessin des traits
    function point(el, cote) {
      const z = svg.getBoundingClientRect(), r = el.getBoundingClientRect();
      return [(cote === 'droite' ? r.right : r.left) - z.left, r.top + r.height / 2 - z.top];
    }
    function dessiner() {
      svg.innerHTML = '';
      const trait = (de, a, classe) => {
        const [x1, y1] = point(de, 'droite'), [x2, y2] = point(a, 'gauche');
        const ligne = document.createElementNS(NS, 'path');
        const m = (x1 + x2) / 2;
        ligne.setAttribute('d', `M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2}`);
        if (classe) ligne.setAttribute('class', classe);
        svg.appendChild(ligne);
      };
      liens.forEach((cible, item) => trait(situationDe(item), cible, item.dataset.etat || ''));
      items.filter(i => i.dataset.etat === 'faux_final').forEach(item => trait(situationDe(item), cibleDe(item.dataset.juste), 'correction'));
      const montrees = [...liens.values(), ...items.filter(i => i.dataset.etat === 'faux_final').map(i => cibleDe(i.dataset.juste))];
      cibles.forEach(c => c.classList.toggle('reliee', montrees.includes(c)));
      items.forEach(i => i.classList.toggle('reliee', liens.has(i)));
    }
    new ResizeObserver(dessiner).observe(bloc);
    window.addEventListener('resize', dessiner);

    // ---- sélection et liaison
    function choisir(el) {
      if (choisi) choisi.classList.remove('choisi'), choisi.setAttribute('aria-pressed', 'false');
      choisi = el;
      if (el) el.classList.add('choisi'), el.setAttribute('aria-pressed', 'true');
    }
    function relier(item, cible) {
      // une notion ne sert qu'une fois : on retire son ancien lien
      liens.forEach((c, i) => { if (c === cible && i !== item) liens.delete(i); });
      liens.set(item, cible);
      delete item.dataset.etat;
      item.classList.remove('erreur');
      choisir(null);
      dessiner();
      pied.hidden = !items.every(i => liens.has(i));
    }

    items.forEach(item => {
      const sit = situationDe(item);
      sit.setAttribute('aria-pressed', 'false');
      sit.addEventListener('click', () => {
        if (choisi && choisi.classList.contains('relier_cible')) return relier(item, choisi);
        choisir(choisi === sit ? null : sit);
      });
    });
    cibles.forEach(cible => {
      cible.setAttribute('aria-pressed', 'false');
      cible.addEventListener('click', () => {
        if (choisi && choisi.classList.contains('relier_situation')) return relier(choisi.closest('.relier_item'), cible);
        choisir(choisi === cible ? null : cible);
      });
    });

    // ---- vérification (2 essais)
    bouton.addEventListener('click', () => {
      choisir(null);
      items.filter(i => i.dataset.etat !== 'bon').forEach(item => {
        const valeur = liens.get(item)?.dataset.valeur;
        const bon = valeur === item.dataset.juste;
        const aide = item.querySelector('.association_aide');
        item.dataset.etat = bon ? 'bon' : 'faux';
        item.classList.toggle('erreur', !bon);
        if (bon || essai === 2) {
          if (aide && bon) aide.hidden = true;
          terminer(item, bon);
        } else if (aide) {
          aide.dataset.texteDefaut ??= aide.innerHTML;
          const precise = item.querySelector(`.aide_si[data-si="${valeur}"]`);
          aide.innerHTML = precise ? precise.innerHTML : aide.dataset.texteDefaut;
          aide.hidden = false;
        }
      });
      dessiner();

      const erreurs = items.filter(i => i.dataset.etat === 'faux');
      if (essai === 1 && erreurs.length) {
        essai = 2;
        bouton.textContent = bloc.dataset.texteSecond || 'vérifier à nouveau';
        message.textContent = erreurs.length === 1 ? 'Une situation est à revoir.' : erreurs.length + ' situations sont à revoir.';
        recentrerExercice(bloc);        return;
      }

      erreurs.forEach(item => {
        item.dataset.etat = 'faux_final';
        const reponse = document.createElement('p');
        reponse.className = 'association_bonne';
        reponse.innerHTML = `bonne réponse&#8239;: <strong>${cibleDe(item.dataset.juste)?.textContent.trim() || ''}</strong>`;
        situationDe(item).after(reponse);
      });
      dessiner();
      cibles.forEach(c => { c.disabled = true; });
      pied.remove();
      message.textContent = erreurs.length ? 'Voici les bonnes réponses.' : 'Tout est juste, bravo !';
      const suite = document.querySelector(bloc.dataset.suiteCible);
      if (suite) setTimeout(() => afficherPartie(suite), Number(bloc.dataset.delai) || 1200);    });

    // situation terminée : bloquée, et son corrigé apparaît
    function terminer(item, bon) {
      situationDe(item).disabled = true;
      if (bon) liens.get(item).disabled = true;   // une notion bien reliée ne peut plus être reprise
      const corrige = item.querySelector('.association_corrige');
      if (corrige) corrige.hidden = false;
    }
  });
}

// ---------- Fiche de rappel ouverte par Berny ----------
// <aside class="rappel_fin" data-des-partie="#partie" data-jusqua-partie="#fin"> … <button data-ouvrir-fiche="#fiche">
// Berny apparaît avec la partie ; le bouton ouvre la fiche et Berny s'en va ; fermer la fiche le fait revenir.
function initFichesRappel() {
  document.querySelectorAll('[data-ouvrir-fiche]').forEach(bouton => {
    const fiche = document.querySelector(bouton.dataset.ouvrirFiche);
    const berny = bouton.closest('.rappel_fin');
    if (!fiche || !berny) return;
    bouton.setAttribute('aria-controls', fiche.id);

    const debut = berny.dataset.desPartie && document.querySelector(berny.dataset.desPartie);
    if (debut?.classList.contains('cache')) debut.addEventListener('affichee', () => { berny.hidden = false; }, { once: true });
    else berny.hidden = false;

    const fin = berny.dataset.jusquaPartie && document.querySelector(berny.dataset.jusquaPartie);
    fin?.addEventListener('affichee', () => berny.classList.add('sortie'), { once: true });

    bouton.addEventListener('click', () => {
      fiche.classList.add('ouverte');
      berny.classList.add('sortie');
      fiche.querySelector('.qcm_fermer')?.focus({ preventScroll: true });
    });

    fiche.querySelector('.qcm_fermer')?.addEventListener('click', () => {
      fiche.classList.remove('ouverte');
      if (!fin || fin.classList.contains('cache')) {
        berny.classList.remove('sortie');
        bouton.focus({ preventScroll: true });
      }
    });
  });
}


// ---------- Graphique qui se construit étape par étape (.graphe_etapes) ----------
// les éléments [data-etape="n"] apparaissent à l'étape n ; .graphe_texte[data-etape] : seul celui de l'étape en cours est visible.
// le bouton .graphe_suivant prend ses textes dans data-textes="texte 1|texte 2" et disparaît à la dernière étape.
function initGraphesEtapes() {
  document.querySelectorAll('.graphe_etapes').forEach(graphe => {
    const bouton = graphe.querySelector('.graphe_suivant');
    const textes = (bouton?.dataset.textes || '').split('|');
    const elements = [...graphe.querySelectorAll('[data-etape]')];
    const derniere = Math.max(...elements.map(el => Number(el.dataset.etape)));
    let etape = 1;

    function montrer() {
      elements.forEach(el => {
        const n = Number(el.dataset.etape);
        const visible = el.classList.contains('graphe_texte') ? n === etape : n <= etape;
        el.classList.toggle('visible', visible);
        el.toggleAttribute('aria-hidden', !visible);
      });
      if (!bouton) return;
      if (etape >= derniere) bouton.hidden = true;
      else bouton.textContent = textes[etape - 1] || 'suite';
    }

    bouton?.addEventListener('click', () => {
      etape = Math.min(derniere, etape + 1);
      montrer();
    });
    montrer();
  });
}



// ---------- Dessins animés en CSS : lancés au milieu de l'écran, une seule fois ----------
function initAnimMilieu() {
  if (!zoneScroll) return;
  document.querySelectorAll('[data-anim-milieu]').forEach(bloc => {
    const obs = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        bloc.classList.add('joue');
        obs.disconnect();
      }
    }, { root: zoneScroll, rootMargin: '-50% 0px -50% 0px', threshold: 0 });
    obs.observe(bloc);
  });
}
// ---------------------------------------------------------------------
// 3. OUTILS POUR LES ACTIVITÉS
// ---------------------------------------------------------------------

function afficherSuite() {
  document.querySelector('.conteneur_suite')?.classList.remove('cache');
}

function reglerProgression(fait, total) {
  const barre = document.getElementById('barre_progression_remplie');
  if (barre) barre.style.width = (fait / total) * 100 + '%';
}

function cleParties() { return 'spoc_parties_chap_' + numChapitre; }

function lirePartiesGardees() {
  const v = window.Memoire?.lire(cleParties());
  return Array.isArray(v) ? v : [];
}

function marquerPartieFaite(p) {
  if (!p || p < 1) return;
  partiesFaites.add(p);
  window.Memoire?.ecrire(cleParties(), [...new Set([...lirePartiesGardees(), ...partiesFaites])].sort((a, b) => a - b));
  const barre = document.getElementById('barre_progression_chapitre');
  if (barre?._redessiner) barre._redessiner();
  else document.querySelector(`#barre_progression_chapitre .etoile[data-partie="${p}"]`)?.classList.add('fait');
}

function rendreDeplacable(el) {
  el.setAttribute('data-deplacable', '');
  initDeplacables(el.parentElement || document);
}

var glissementEnCours = false;
var finGlissement = 0;

function glisserA(arrivee, surFin) {
  const depart = zoneScroll.scrollTop;
  const maximum = zoneScroll.scrollHeight - zoneScroll.clientHeight;
  arrivee = Math.min(maximum, Math.max(0, arrivee));

  const duree = 700;
  const debut = performance.now();
  glissementEnCours = true;

  function pas(maintenant) {
    const t = Math.min(1, (maintenant - debut) / duree);
    const douceur = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    zoneScroll.scrollTop = depart + (arrivee - depart) * douceur;
    if (t < 1) {
      requestAnimationFrame(pas);
    } else {
      glissementEnCours = false;
      finGlissement = performance.now();
      if (surFin) surFin();
    }
  }
  requestAnimationFrame(pas);
}

function centrerSur(rect, surFin) {
  const hauteurBandeau = document.getElementById('haut')?.offsetHeight || 0;
  const rectZone = zoneScroll.getBoundingClientRect();
  const hauteurVisible = zoneScroll.clientHeight - hauteurBandeau;
  const marge = Math.max(20, (hauteurVisible - rect.height) / 2);
  glisserA(zoneScroll.scrollTop + (rect.top - rectZone.top) - hauteurBandeau - marge, surFin);
}

function calerEnHaut(element, surFin, marge = 0) {
  const hauteurBandeau = document.getElementById('haut')?.offsetHeight || 0;
  const rectZone = zoneScroll.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  glisserA(zoneScroll.scrollTop + (rect.top - rectZone.top) - hauteurBandeau - 15 - marge, surFin);
}

// centre un élément dans la zone visible (sous le bandeau) ; s'il est trop grand, le cale en haut
function centrerDansZone(element, decalage = 0) {
  const hauteurBandeau = document.getElementById('haut')?.offsetHeight || 0;
  const rectZone = zoneScroll.getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  const place = zoneScroll.clientHeight - hauteurBandeau;
  const marge = Math.max(15, (place - rect.height) / 2);
  glisserA(zoneScroll.scrollTop + (rect.top - rectZone.top) - decalage - hauteurBandeau - marge);
}

// [data-centrer] : au premier scroll de l'étudiant vers le bas, la page se centre sur l'élément (une seule fois)
function initCentrerAuScroll() {
  if (!zoneScroll) return;
  document.querySelectorAll('[data-centrer]').forEach(el => {
    const partie = el.closest('.cache');
    if (partie) partie.addEventListener('affichee', () => armer(el), { once: true });
    else armer(el);
  });

  function armer(el) {
    const depart = zoneScroll.scrollTop;
    const desarmer = () => {
      zoneScroll.removeEventListener('scroll', surScroll);
      el.removeEventListener('pointerdown', desarmer);
      el.removeEventListener('focusin', desarmer);
    };
    function surScroll() {
      // on ignore les défilements faits par le site (glissement en cours ou tout juste fini)
      if (glissementEnCours || performance.now() - finGlissement < 200 || document.querySelector('dialog[open]')) return;
      if (zoneScroll.scrollTop - depart < 20) return;
      desarmer();
      centrerDansZone(el);
    }
    zoneScroll.addEventListener('scroll', surScroll);
    // l'étudiant travaille déjà dans l'exercice : plus besoin de centrer
    el.addEventListener('pointerdown', desarmer);
    el.addEventListener('focusin', desarmer);
  }
}

function rectDe(elements) {
  const rects = elements.map(el => el.getBoundingClientRect());
  const top = Math.min(...rects.map(r => r.top));
  const bottom = Math.max(...rects.map(r => r.bottom));
  return { top, height: bottom - top };
}


// ---------- Pousses : la plante grandit au passage de la ligne des 60 % ----------
document.querySelectorAll('.anim_pousse').forEach(bloc => {
  surPassage(bloc, () => {
    bloc.classList.remove('joue');
    void bloc.offsetWidth;
    bloc.classList.add('joue');
  });
});