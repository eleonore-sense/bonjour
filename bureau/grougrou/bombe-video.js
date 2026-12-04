// ====== bombé PROGRESSIF au survol (photos + vidéos) ======
// Tout passe par la carte graphique (un <canvas> posé par-dessus l'image),
// pour que le rebond, la respiration et le gonflage restent fluides, même sur Firefox.

var FORCE = 0.7;        // force max du bombage : 0.2 léger, 0.6 très bombé
var DOUCEUR = 0.08;     // vitesse d'apparition : 0.03 très lent, 0.2 rapide

document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.bombe img, .bombe video').forEach(bomber);
});


function bomber(media) {
  var estVideo = (media.tagName === 'VIDEO');

  var canvas = document.createElement('canvas');
  canvas.className = 'bombe-canvas';
  media.after(canvas);

  var gl = canvas.getContext('webgl', { premultipliedAlpha: false });
  if (!gl) return; // pas de carte graphique dispo : l'image reste normale

  // --- le "programme" qui déforme l'image (pas besoin d'y toucher) ---
  var vs = 'attribute vec2 p; varying vec2 uv;' +
    'void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
  var fs = 'precision mediump float; uniform sampler2D v; uniform float f; varying vec2 uv;' +
    'void main(){ vec2 c = uv - 0.5; float r = length(c * 2.0);' +
    ' if (r < 1.0) c *= 1.0 - f * (1.0 - r * r);' +
    ' gl_FragColor = texture2D(v, c + 0.5); }';
  var prog = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
    var sh = gl.createShader(s[0]);
    gl.shaderSource(sh, s[1]);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  });
  gl.linkProgram(prog);
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var uForce = gl.getUniformLocation(prog, 'f');

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  var force = 0;
  var cible = 0;
  var enCours = false;

  function dessiner() {
    force = force + (cible - force) * DOUCEUR;   // on se rapproche doucement de la cible
    if (Math.abs(cible - force) < 0.002) force = cible;

    if (force === 0) {                 // plus de bombage : on cache le canvas et on arrête
      canvas.style.display = 'none';
      media.style.visibility = '';
      enCours = false;
      return;
    }

    try {
      var largeur = estVideo ? media.videoWidth : media.naturalWidth;
      var hauteur = estVideo ? media.videoHeight : media.naturalHeight;
      if (canvas.width !== largeur) {
        canvas.width = largeur;
        canvas.height = hauteur;
        gl.viewport(0, 0, largeur, hauteur);
      }
      gl.uniform1f(uForce, force);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, media);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.style.display = 'block';
      if (!estVideo) media.style.visibility = 'hidden';   // on cache la photo d'origine (utile pour les PNG détourés)
    } catch (e) {
      // ouvert en file:// sur Firefox : bloqué par sécurité, l'image reste normale
      canvas.style.display = 'none';
      media.style.visibility = '';
      enCours = false;
      return;
    }

    // une vidéo bouge tout le temps : on redessine tant qu'elle est bombée
    // une photo ne bouge pas : on redessine seulement pendant que la force change
    if (estVideo || force !== cible) {
      requestAnimationFrame(dessiner);
    } else {
      enCours = false;
    }
  }

  function lancer(nouvelleCible) {
    cible = nouvelleCible;
    if (!enCours) { enCours = true; dessiner(); }
  }

  var boite = media.parentElement;
  boite.addEventListener('mouseenter', function () { lancer(FORCE); });
  boite.addEventListener('mouseleave', function () { lancer(0); });
}