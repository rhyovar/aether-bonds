'use strict';
// Loads the embedded sprites (data URIs written by tools/build.py) and
// provides small cached canvases (glows, vignette) used by the renderer.
(function () {
  AB.img = {};

  AB.makeCanvas = function (w, h) {
    w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
    if (AB.createCanvas) return AB.createCanvas(w, h);
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  function assetNames() {
    var m = AB.MANIFEST, names = [];
    var c = m.character;
    ['body', 'legL', 'legR', 'staff', 'full'].forEach(function (k) { names.push(c[k].img); });
    for (var k in m.spirit.variants) names.push(m.spirit.variants[k]);
    for (var t in m.island.tints) names.push(m.island.tints[t]);
    names.push(m.island.far, m.island.mid, m.background.img);
    return names;
  }

  AB.loadAssets = function (done) {
    var names = assetNames();
    if (AB.loadImageSync) {
      names.forEach(function (n) { AB.img[n] = AB.loadImageSync(n); });
      done();
      return;
    }
    var left = names.length;
    names.forEach(function (n) {
      var im = new Image();
      im.onload = im.onerror = function () { if (--left === 0) done(); };
      im.src = AB.ASSET_DATA[n];
      AB.img[n] = im;
    });
  };

  AB.spiritImg = function (type) { return AB.img[AB.MANIFEST.spirit.variants[type]]; };

  // Soft radial glow sprite, cached per colour.
  var glowCache = {};
  AB.glow = function (color) {
    if (glowCache[color]) return glowCache[color];
    var c = AB.makeCanvas(64, 64), g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, AB.rgba(color, 1));
    grd.addColorStop(0.25, AB.rgba(color, 0.55));
    grd.addColorStop(0.6, AB.rgba(color, 0.15));
    grd.addColorStop(1, AB.rgba(color, 0));
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    glowCache[color] = c;
    return c;
  };

  var vignette = null;
  AB.vignette = function () {
    if (vignette) return vignette;
    var c = AB.makeCanvas(480, 270), g = c.getContext('2d');
    var grd = g.createRadialGradient(240, 135, 80, 240, 135, 300);
    grd.addColorStop(0, 'rgba(10,0,30,0)');
    grd.addColorStop(1, 'rgba(10,0,30,0.55)');
    g.fillStyle = grd; g.fillRect(0, 0, 480, 270);
    vignette = c;
    return c;
  };

  // Soft cloud puff sprite (procedural), a few variants.
  var puffs = [];
  AB.cloudPuff = function (i) {
    if (puffs[i]) return puffs[i];
    var r = AB.rng(900 + i * 31), c = AB.makeCanvas(320, 140), g = c.getContext('2d');
    for (var k = 0; k < 14; k++) {
      var x = 50 + r() * 220, y = 60 + r() * 40 - Math.abs(x - 160) * 0.12, rad = 26 + r() * 30;
      var grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, 'rgba(255,245,255,0.55)');
      grd.addColorStop(0.7, 'rgba(236,220,255,0.25)');
      grd.addColorStop(1, 'rgba(230,210,255,0)');
      g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
    puffs[i] = c;
    return c;
  };
})();
