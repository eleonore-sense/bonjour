// ====== attraper, gonfler, éclater ======

var zMax = 10;          // pour mettre l'image attrapée au-dessus des autres
var VITESSE = 0.006;    // vitesse du gonflage quand on garde le clic
var TAILLE_POP = 2;   // taille à laquelle ça éclate (1 = taille normale)

document.addEventListener('DOMContentLoaded', function () {

  document.querySelectorAll('.truc').forEach(function (el) {
    var ecartX, ecartY;   // où on a attrapé l'image
    var taille = 1;
    var appuye = false;

    // chacun respire à son rythme
    el.style.animationDelay = (-Math.random() * 3) + 's';

    // on appuie : on attrape et ça commence à gonfler
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      ecartX = e.clientX - el.offsetLeft;
      ecartY = e.clientY - el.offsetTop;
      zMax = zMax + 1;
      el.style.zIndex = zMax;
      appuye = true;
      el.classList.add('gonfle');
      gonfler();
    });

    // on bouge en tenant : l'image suit la souris
    el.addEventListener('pointermove', function (e) {
      if (!el.hasPointerCapture(e.pointerId)) return;
      el.style.left = (e.clientX - ecartX) + 'px';
      el.style.top  = (e.clientY - ecartY) + 'px';
    });

    // on lâche : ça se dégonfle
    el.addEventListener('pointerup', function () {
      appuye = false;
      el.classList.remove('gonfle');
      taille = 1;
      el.style.setProperty('--s', 1);
    });

    function gonfler() {
      if (!appuye) return;
      taille = taille + VITESSE;
      el.style.setProperty('--s', taille);

      if (taille >= TAILLE_POP) {
        // POP !
        appuye = false;
        el.classList.remove('gonfle');
        el.classList.add('pop');
        taille = 1;
        return;
      }
      requestAnimationFrame(gonfler);
    }

    // après le pop : retour à la taille normale
    el.addEventListener('animationend', function (e) {
      if (e.animationName === 'pop') {
        el.classList.remove('pop');
        el.style.setProperty('--s', 1);
      }
    });
  });

});




// ====== la boîte des crédits en bas : attrapable aussi ======
document.addEventListener('DOMContentLoaded', function () {
  var boite = document.getElementById('texte_en_bas');
  var ecartX, ecartY;

  boite.addEventListener('pointerdown', function (e) {
    if (e.target.closest('a')) return;   // on laisse le lien cliquable
    e.preventDefault();
    boite.setPointerCapture(e.pointerId);
    boite.style.top = boite.offsetTop + 'px';   // elle était accrochée en bas,
    boite.style.bottom = 'auto';                // on la décroche
    ecartX = e.clientX - boite.offsetLeft;
    ecartY = e.clientY - boite.offsetTop;
    zMax = zMax + 1;
    boite.style.zIndex = zMax;
  });

  boite.addEventListener('pointermove', function (e) {
    if (!boite.hasPointerCapture(e.pointerId)) return;
    boite.style.left = (e.clientX - ecartX) + 'px';
    boite.style.top  = (e.clientY - ecartY) + 'px';
  });
});