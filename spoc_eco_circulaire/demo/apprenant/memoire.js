// =====================================================================
// MÉMOIRE : réponses et avancement gardés (navigateur + Moodle par le SCORM)
// Memoire.lire(cle) / Memoire.ecrire(cle, valeur) ; clés en spoc_… ou athentech_…
// =====================================================================

(function () {

  const PREFIXES = ['athentech_', 'spoc_'];
  const estAGarder = cle => PREFIXES.some(p => cle.startsWith(p));

  const ORIGINES_PONT = [];

  const DELAI_PONT = 1500;


  // ---------- Le navigateur (localStorage) ----------

  function lireLocal(cle) {
    try {
      const brut = localStorage.getItem(cle);
      return brut === null ? null : JSON.parse(brut);
    } catch {
      return null;
    }
  }

  function ecrireLocal(cle, valeur) {
    try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { }
  }

  function clesLocales() {
    const cles = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const cle = localStorage.key(i);
        if (cle && estAGarder(cle)) cles.push(cle);
      }
    } catch { }
    return cles;
  }


  // ---------- Le pont vers Moodle (scorm.html) ----------

  const dansUnCadre = window.parent !== window;
  const originesPossibles = [location.origin, ...ORIGINES_PONT];
  let originePont = null;
  let pret = !dansUnCadre;

  function versPont(message) {
    if (originePont) window.parent.postMessage(message, originePont);
  }

  function annoncerPret() {
    pret = true;
    document.dispatchEvent(new CustomEvent('memoire:prete', { detail: { scorm: Boolean(originePont) } }));
  }

  if (dansUnCadre) {
    window.addEventListener('message', e => {
      if (e.source !== window.parent || !originesPossibles.includes(e.origin)) return;
      if (!e.data || e.data.type !== 'memoire:donnees') return;

      originePont = e.origin;
      const recues = e.data.donnees || {};

      Object.entries(recues).forEach(([cle, valeur]) => {
        if (estAGarder(cle)) ecrireLocal(cle, valeur);
      });
      clesLocales()
        .filter(cle => !(cle in recues))
        .forEach(cle => versPont({ type: 'memoire:ecrire', cle, valeur: lireLocal(cle) }));

      annoncerPret();
    });

    originesPossibles.forEach(origine => {
      try { window.parent.postMessage({ type: 'memoire:demande' }, origine); } catch { }
    });

    setTimeout(() => { if (!pret) annoncerPret(); }, DELAI_PONT);
  }


  // ---------- Ce que les autres fichiers utilisent ----------

  window.Memoire = {
    lire: cle => lireLocal(cle),

    ecrire(cle, valeur) {
      ecrireLocal(cle, valeur);
      versPont({ type: 'memoire:ecrire', cle, valeur });
    },

    terminer() {
      versPont({ type: 'memoire:statut', statut: 'completed' });
    },

    get pret() { return pret; },
    get scorm() { return Boolean(originePont); },
  };

})();
