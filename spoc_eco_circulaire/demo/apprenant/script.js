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
initAnimMilieu();
initDeplacables();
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
      else window.Berny?.passerIntro?.();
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

  pop.addEventListener('click', e => {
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

    qcm.addEventListener('change', () => {
      if (etape !== 'reponse') return;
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
          marquerPartieFaite(numPartie);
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
  document.querySelectorAll('[data-capture]').forEach(bouton => {
    const fenetre = document.querySelector(bouton.dataset.capture);
    if (!fenetre) return;
    bouton.addEventListener('click', () => fenetre.showModal());
  });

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

function terminerActivite() {
  marquerPartieFaite(numPartie);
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