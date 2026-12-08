// =====================================================================
// PONT SCORM (dans scorm.html) : relie les pages du cours à Moodle
// =====================================================================

(function () {

  // ---------- Réglages ----------

  const PAGE_DE_DEPART = 'chap3_IV_1.html';

  const TAILLE_MAX = 64000;


  // ---------- Trouver Moodle ----------

  function chercherAPI(fenetre) {
    for (let i = 0; fenetre && i < 10; i++) {
      try {
        if (fenetre.API_1484_11) return fenetre.API_1484_11;
      } catch { }
      if (fenetre.parent === fenetre) break;
      fenetre = fenetre.parent;
    }
    return null;
  }

  const api = (window.parent !== window ? chercherAPI(window.parent) : null)
           || (window.opener ? chercherAPI(window.opener) : null);

  let donnees = {};
  let ouvert = false;

  if (api && api.Initialize('') === 'true') {
    ouvert = true;
    try {
      const brut = api.GetValue('cmi.suspend_data');
      donnees = brut ? JSON.parse(brut) : {};
    } catch {
      donnees = {};
    }
    const statut = api.GetValue('cmi.completion_status');
    if (statut === 'not attempted' || statut === 'unknown' || statut === '') {
      api.SetValue('cmi.completion_status', 'incomplete');
      api.Commit('');
    }
  } else {
    console.warn('Pont SCORM : Moodle introuvable. Les réponses restent dans le navigateur.');
  }


  // ---------- Ranger dans Moodle ----------

  function sauver() {
    if (!ouvert) return;
    const texte = JSON.stringify(donnees);
    if (texte.length > TAILLE_MAX) {
      console.error(`Pont SCORM : réponses trop longues (${texte.length} caractères, ${TAILLE_MAX} au plus). Elles ne sont pas enregistrées dans Moodle.`);
      return;
    }
    api.SetValue('cmi.suspend_data', texte);
    api.Commit('');
  }


  // ---------- Le cadre et les messages des pages ----------

  const cadre = document.getElementById('contenu');
  cadre.src = PAGE_DE_DEPART;
  const origineSite = new URL(PAGE_DE_DEPART, location.href).origin;

  window.addEventListener('message', e => {
    if (e.source !== cadre.contentWindow || e.origin !== origineSite) return;
    const m = e.data || {};

    if (m.type === 'memoire:demande') {
      cadre.contentWindow.postMessage({ type: 'memoire:donnees', donnees }, origineSite);
    }

    if (m.type === 'memoire:ecrire' && typeof m.cle === 'string' && ['athentech_', 'spoc_'].some(p => m.cle.startsWith(p))) {      donnees[m.cle] = m.valeur;
      sauver();
    }

    if (m.type === 'memoire:statut' && ouvert && (m.statut === 'completed' || m.statut === 'incomplete')) {
      api.SetValue('cmi.completion_status', m.statut);
      api.Commit('');
    }
  });


  // ---------- Fermeture ----------

  let termine = false;
  function terminer() {
    if (!ouvert || termine) return;
    termine = true;
    api.SetValue('cmi.exit', 'suspend');
    sauver();
    api.Terminate('');
  }

  window.addEventListener('pagehide', terminer);
  window.addEventListener('beforeunload', terminer);

})();
