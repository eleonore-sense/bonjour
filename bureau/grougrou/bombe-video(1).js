// ====== bombé au survol pour les VIDÉOS (avec la carte graphique) ======
// Firefox est trop lent avec le filtre SVG sur les vidéos,
// alors pour elles on dessine la vidéo bombée dans un <canvas> posé par-dessus.

var FORCE = 0.4; // force du bombage : 0.2 léger, 0.6 très bombé

document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('.bombe video').forEach(bomberVideo);
});

function bomberVideo(video) {
  var canvas = document.createElement('canvas');
  canvas.className = 'bombe-canvas';
  video.after(canvas);

  var gl = canvas.getContext('webgl');
  if (!gl) return; // pas de carte graphique dispo : la vidéo reste normale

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
  gl.uniform1f(gl.getUniformLocation(prog, 'f'), FORCE);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  // --- on dessine seulement pendant le survol ---
  var survol = false;
  var boite = video.parentElement;

  function dessiner() {
    if (!survol) return;
    try {
      if (canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.style.display = 'block';
    } catch (e) {
      // ouvert en file:// sur Firefox : bloqué par sécurité, la vidéo reste normale
      canvas.style.display = 'none';
      return;
    }
    requestAnimationFrame(dessiner);
  }

  boite.addEventListener('mouseenter', function () { survol = true; dessiner(); });
  boite.addEventListener('mouseleave', function () { survol = false; canvas.style.display = 'none'; });
}
