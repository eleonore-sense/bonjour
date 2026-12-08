// =====================================================================
// DESSINS SVG : chaque <img src="….svg"> devient le SVG lui-même
// (couleurs et traits réglés par couleurs.css)
// =====================================================================

(function () {

  const ZONE      = '#contenu_gauche';
  const SELECTEUR = 'img[src$=".svg" i]';

  const fichiers = new Map();
  const traites  = new WeakSet();
  let compteur   = 0;


  // ---------- Téléchargement ----------

  function charger(url) {
    if (!fichiers.has(url)) {
      fichiers.set(url, fetch(url).then(reponse => {
        if (!reponse.ok) throw new Error(reponse.status);
        return reponse.text();
      }));
    }
    return fichiers.get(url);
  }


  // ---------- Remplacement d'une image ----------

  async function remplacer(img) {
    if (traites.has(img)) return;
    traites.add(img);

    const src = img.getAttribute('src');
    let texte;

    try {
      texte = await charger(img.src);
    } catch (e) {
      console.warn('Dessin non chargé :', src, e);
      img.classList.add('dessin_manquant');
      return;
    }

    if (!img.isConnected) return;

    const svg = new DOMParser().parseFromString(texte, 'image/svg+xml').documentElement;

    if (svg.nodeName.toLowerCase() !== 'svg') {
      console.warn('SVG illisible :', src);
      return;
    }

    const id = 'dessin_' + (++compteur);

    ajouterViewBox(svg);

    if (img.closest('.media_exemple')) {
      svg.removeAttribute('width');
      svg.removeAttribute('height');
    }
    isolerIdentifiants(svg, id);
    isolerStyles(svg, id);

    svg.classList.add('dessin', ...img.classList);
    if (img.id) svg.id = img.id;
    svg.dataset.src = src;
    svg.dataset.dessin = id;
    if (img.style.cssText) svg.style.cssText = img.style.cssText;

    if (img.alt) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', img.alt);
    } else {
      svg.setAttribute('aria-hidden', 'true');
    }
    svg.setAttribute('focusable', 'false');

    img.replaceWith(document.importNode(svg, true));
  }


  // ---------- Outils ----------

  function ajouterViewBox(svg) {
    if (svg.hasAttribute('viewBox')) return;

    const largeur = parseFloat(svg.getAttribute('width'));
    const hauteur = parseFloat(svg.getAttribute('height'));

    if (largeur && hauteur) svg.setAttribute('viewBox', `0 0 ${largeur} ${hauteur}`);
  }

  function isolerIdentifiants(svg, prefixe) {
    const correspondance = new Map();

    svg.querySelectorAll('[id]').forEach(el => {
      const nouveau = prefixe + '_' + el.id;
      correspondance.set(el.id, nouveau);
      el.id = nouveau;
    });

    if (!correspondance.size) return;

    const corriger = valeur => valeur
      .replace(/url\(\s*['"]?#([^)'"\s]+)['"]?\s*\)/g, (tout, ancien) =>
        correspondance.has(ancien) ? `url(#${correspondance.get(ancien)})` : tout)
      .replace(/^#(.+)$/, (tout, ancien) =>
        correspondance.has(ancien) ? '#' + correspondance.get(ancien) : tout);

    [svg, ...svg.querySelectorAll('*')].forEach(el => {
      [...el.attributes].forEach(attr => {
        if (attr.value.includes('#')) attr.value = corriger(attr.value);
      });
    });

    svg.querySelectorAll('style').forEach(style => {
      style.textContent = corriger(style.textContent);
    });
  }

  function isolerStyles(svg, id) {
    const KEYFRAMES = /@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;

    svg.querySelectorAll('style').forEach(style => {
      const texte      = style.textContent;
      const animations = (texte.match(KEYFRAMES) || []).join('\n');
      const reste      = texte.replace(KEYFRAMES, '');
      style.textContent = `${animations}\nsvg[data-dessin="${id}"] { ${reste} }`;
    });
  }

  // ---------- Lancement ----------

  window.insererDessin = remplacer;

  const zone = document.querySelector(ZONE);
  if (!zone) return;

  zone.querySelectorAll(SELECTEUR).forEach(remplacer);

  document.querySelectorAll('dialog').forEach(d => d.querySelectorAll(SELECTEUR).forEach(remplacer));
  new MutationObserver(mutations => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(noeud => {
        if (noeud.nodeType !== 1) return;
        if (noeud.matches(SELECTEUR)) remplacer(noeud);
        noeud.querySelectorAll(SELECTEUR).forEach(remplacer);
      });
    });
  }).observe(zone, { childList: true, subtree: true });

})();