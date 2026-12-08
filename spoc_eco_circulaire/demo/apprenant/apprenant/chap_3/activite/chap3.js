// =====================================================================
// CHAPITRE 3 : mini schéma des étapes, frises, schémas centrés
// =====================================================================

initMiniEtapes();
initFrises();
initCentrageSchemas();


// ---------- Mini schéma des étapes (en haut à droite) ----------
function initMiniEtapes() {
  const lettres = (document.body.dataset.etape || '').split(/\s+/).filter(Boolean);
  const etapes  = COURS.etapesDemarche;
  const gauche  = document.getElementById('contenu_gauche');
  if (!lettres.length || !etapes || !gauche) return;

  const PLACES = [[50, 14], [81.2, 32], [81.2, 68], [50, 86], [18.8, 68], [18.8, 32]];
  const estEnCours = e => lettres.includes(e.lettre);

  const dessins = etapes.map((e, i) => `
      <div class="mini_etape${estEnCours(e) ? ' en_cours' : ''}" style="left:${PLACES[i][0]}%; top:${PLACES[i][1]}%;">
        <img src="${versRacine(e.dessin)}" alt="">
        <span class="mini_nom" aria-hidden="true">${e.lettre}. ${e.nom}</span>
      </div>`).join('');

  const centre = etapes.filter(estEnCours).map(e => `${e.lettre}. ${e.nom}`).join('<br>');
  const liste  = etapes.map(e => `<li>${e.lettre}. ${e.nom}${estEnCours(e) ? ' (étape en cours)' : ''}</li>`).join('');

  gauche.insertAdjacentHTML('afterbegin', `
    <aside class="mini_etapes" aria-label="Où en es-tu dans la démarche d’éco-conception ?">
      <svg class="mini_fleches" viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <marker id="pointe_mini" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 0 L10 5 L0 10 z"/>
          </marker>
        </defs>
        <path d="M64.1 16.9 A36 36 0 0 1 71.7 21.2" marker-end="url(#pointe_mini)"/>
        <path d="M85.7 45.6 A36 36 0 0 1 85.7 54.4" marker-end="url(#pointe_mini)"/>
        <path d="M71.7 78.8 A36 36 0 0 1 64.1 83.1" marker-end="url(#pointe_mini)"/>
        <path d="M35.9 83.1 A36 36 0 0 1 28.3 78.8" marker-end="url(#pointe_mini)"/>
        <path d="M14.3 54.4 A36 36 0 0 1 14.3 45.6" marker-end="url(#pointe_mini)"/>
        <path d="M28.3 21.2 A36 36 0 0 1 35.9 16.9" marker-end="url(#pointe_mini)"/>
      </svg>
      ${dessins}
      <p class="mini_centre" aria-hidden="true">${centre}</p>
      <ul class="visuellement_cache">${liste}</ul>
    </aside>`);

  const mini = gauche.querySelector('.mini_etapes');
  const des  = document.body.dataset.miniDes && document.querySelector(document.body.dataset.miniDes);

  if (!des || !zoneScroll) {
    mini.classList.add('visible');
    return;
  }

  function verifier() {
    const zone  = zoneScroll.getBoundingClientRect();
    const ligne = zone.top + zone.height * 0.6;
    mini.classList.toggle('visible', des.getBoundingClientRect().top < ligne);
  }
  zoneScroll.addEventListener('scroll', verifier);
  window.addEventListener('resize', verifier);
  verifier();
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


// ---------- Centrage à l'écran, une seule fois ----------
function initCentrageSchemas() {
  if (!zoneScroll) return;

  const DELAI = 300;
  const DUREE = 900;

  function defiler(ecart) {
    const depart = zoneScroll.scrollTop;
    const debut  = performance.now();
    function pas(maintenant) {
      const t = Math.min((maintenant - debut) / DUREE, 1);
      const doux = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      zoneScroll.scrollTop = depart + ecart * doux;
      if (t < 1) requestAnimationFrame(pas);
    }
    requestAnimationFrame(pas);
  }

  function centrer(elements) {
    setTimeout(() => {
      const zone   = zoneScroll.getBoundingClientRect();
      const hautVu = zone.top + (document.getElementById('haut')?.offsetHeight || 0);
      const rects  = elements.map(el => el.getBoundingClientRect());
      const haut   = Math.min(...rects.map(r => r.top));
      const bas    = Math.max(...rects.map(r => r.bottom));
      const ecart  = (bas - haut) > (zone.bottom - hautVu)
        ? haut - hautVu - 15
        : (haut + bas) / 2 - (hautVu + zone.bottom) / 2;
      if (Math.abs(ecart) > 30) defiler(ecart);
    }, DELAI);
  }

  document.querySelectorAll('#contenu_gauche :is(.schema_etapes, .schema_360, .schema_acv, .schema_pistes)').forEach(schema => {    function surDessin(e) {
      if (!e.target.closest('.etape_cycle')) return;
      schema.removeEventListener('mouseover', surDessin);
      centrer([schema]);
    }
    schema.addEventListener('mouseover', surDessin);
  });

  document.querySelectorAll('#contenu_gauche .frise_usage').forEach(frise => {
    const avec = frise.dataset.centrerAvec && document.querySelector(frise.dataset.centrerAvec);
    let fait = false;
    function lancer() {
      if (fait) return;
      fait = true;
      centrer(avec ? [avec, frise] : [frise]);
    }
    frise.addEventListener('pointerdown', lancer);
    frise.addEventListener('focusin', lancer);
  });
}