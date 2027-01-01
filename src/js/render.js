'use strict';
// World rendering: layered sky, parallax islands, platforms, spirits, the
// player's cut-out rig, the attunement rings and world-space prompts.
(function () {
  AB.FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  var DRAW = 0.5;              // character part images are 2x
  var SPIRIT_H = 66;           // on-screen spirit height

  // ---------------------------------------------------------------- sky
  var SKY = [
    { top: '#3b2a7a', bot: '#f0b8e6', night: 0.0 },
    { top: '#4a2a72', bot: '#ffc2cf', night: 0.08 },
    { top: '#2f2f7a', bot: '#c9c2ff', night: 0.18 },
    { top: '#1d1753', bot: '#8f7fd8', night: 0.32 },
    { top: '#120c3a', bot: '#e3a8ff', night: 0.42 }
  ];
  var stars = null;
  function makeStars() {
    var r = AB.rng(77); stars = [];
    for (var i = 0; i < 140; i++) stars.push({ x: r() * AB.W, y: r() * AB.H * 1.6, s: 0.6 + r() * 1.6, p: r() * 6.28, sp: 0.02 + r() * 0.05 });
  }
  var farIsles = null;
  function makeIsles() {
    var r = AB.rng(4242); farIsles = { far: [], mid: [], clouds: [] };
    for (var i = 0; i < 6; i++) farIsles.far.push({ x: r() * AB.W, y: r() * 1000, s: 0.35 + r() * 0.35, drift: (r() - 0.5) * 0.08, flip: r() < 0.5 });
    for (var j = 0; j < 3; j++) farIsles.mid.push({ x: r() * AB.W, y: r() * 1300, s: 0.45 + r() * 0.3, drift: (r() - 0.5) * 0.12, flip: r() < 0.5 });
    for (var k = 0; k < 7; k++) farIsles.clouds.push({ x: r() * AB.W, y: r() * 900, s: 0.8 + r() * 0.9, i: k % 4, drift: 0.1 + r() * 0.2 });
  }
  function wrap(v, m) { return ((v % m) + m) % m; }

  AB.drawSky = function (ctx, camY, t, skyIndex, prog) {
    if (!stars) makeStars();
    if (!farIsles) makeIsles();
    var sk = SKY[Math.min(SKY.length - 1, skyIndex)];
    var night = AB.clamp(sk.night + prog * 0.35, 0, 0.85);
    // painted backdrop with slow parallax
    var bg = AB.img[AB.MANIFEST.background.img];
    var rise = AB.clamp(-camY * 0.025, 0, 90);
    var sc = 1.18, bw = AB.W * sc, bh = AB.H * sc;
    ctx.drawImage(bg, (AB.W - bw) / 2 + Math.sin(t * 0.0012) * 12, AB.H - bh + rise - 10, bw, bh);
    // altitude grade
    var grd = ctx.createLinearGradient(0, 0, 0, AB.H);
    grd.addColorStop(0, AB.rgba(sk.top, 0.25 + night * 0.7));
    grd.addColorStop(0.6, AB.rgba(sk.top, night * 0.35));
    grd.addColorStop(1, AB.rgba(sk.bot, 0.18));
    ctx.fillStyle = grd; ctx.fillRect(0, 0, AB.W, AB.H);
    // stars
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var y = wrap(s.y - camY * 0.02, AB.H * 1.6) - AB.H * 0.3;
      var a = (0.25 + night) * (0.5 + 0.5 * Math.sin(t * s.sp + s.p));
      if (a <= 0.02) continue;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = '#fff';
      ctx.fillRect(s.x, y, s.s, s.s);
    }
    // aurora near the top of later runs
    if (skyIndex >= 3) {
      var au = AB.clamp(prog * 1.4 - 0.2, 0, 1) * (skyIndex === 4 ? 1 : 0.6);
      if (au > 0.01) {
        for (var b = 0; b < 3; b++) {
          ctx.globalAlpha = au * 0.18;
          ctx.strokeStyle = ['#a5f3fc', '#f0abfc', '#fde68a'][b];
          ctx.lineWidth = 28 - b * 6;
          ctx.beginPath();
          for (var x = -20; x <= AB.W + 20; x += 20) {
            var yy = 90 + b * 30 + Math.sin(x * 0.008 + t * 0.01 + b) * 30 + Math.sin(x * 0.02 - t * 0.02) * 10;
            if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
          }
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    // far and mid islands
    var far = AB.img[AB.MANIFEST.island.far], mid = AB.img[AB.MANIFEST.island.mid];
    drawIsleLayer(ctx, farIsles.far, far, camY, 0.18, 1000, t, 0.5);
    drawCloudLayer(ctx, camY, t, 0.35, 0.55);
    drawIsleLayer(ctx, farIsles.mid, mid, camY, 0.42, 1300, t, 0.7);
  };
  function drawIsleLayer(ctx, list, img, camY, par, span, t, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      var y = wrap(o.y - camY * par, span) - 200;
      var x = wrap(o.x + t * o.drift, AB.W + 300) - 150;
      var w = img.width * o.s, h = img.height * o.s;
      var bob = Math.sin(t * 0.01 + i) * 4;
      if (o.flip) { ctx.save(); ctx.translate(x + w / 2, 0); ctx.scale(-1, 1); ctx.drawImage(img, -w / 2, y + bob, w, h); ctx.restore(); }
      else ctx.drawImage(img, x - w / 2, y + bob, w, h);
    }
    ctx.restore();
  }
  function drawCloudLayer(ctx, camY, t, par, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    var list = farIsles.clouds;
    for (var i = 0; i < list.length; i++) {
      var o = list[i], img = AB.cloudPuff(o.i);
      var y = wrap(o.y - camY * par, 900) - 150;
      var x = wrap(o.x + t * o.drift, AB.W + 400) - 200;
      ctx.drawImage(img, x - 160 * o.s, y, 320 * o.s, 140 * o.s);
    }
    ctx.restore();
  }
  AB.drawForeground = function (ctx, camY, t) {
    if (!farIsles) makeIsles();
    ctx.save(); ctx.globalAlpha = 0.22;
    for (var i = 0; i < 3; i++) {
      var o = farIsles.clouds[i], img = AB.cloudPuff((o.i + 1) % 4);
      var y = wrap(o.y * 1.7 - camY * 1.35, 1700) - 300;
      var x = wrap(o.x - t * o.drift * 2, AB.W + 600) - 300;
      ctx.drawImage(img, x - 300, y, 640, 280);
    }
    ctx.restore();
  };

  // ---------------------------------------------------------------- islands
  var RS = 2; // cache resolution
  function islandCanvas(pl) {
    var key = pl.kind + ':' + Math.round(pl.w) + ':' + (pl.tint || 'lilac') + ':' + (pl.seed % 7);
    var cache = AB._islandCache || (AB._islandCache = {});
    if (cache[key]) return cache[key];
    var m = AB.MANIFEST.island;
    var img = AB.img[m.tints[pl.tint || 'lilac']];
    var padL = 21, padR = 22, walk = m.w - padL - padR;
    var b = 0.4, under = 0.5;
    var flip = (pl.seed % 2) === 1;
    var drawW, topH, botH = (m.h - m.surface), c, g;
    if (pl.w <= walk * b) {
      b = Math.max(pl.w / walk, 0.2);
      drawW = m.w * b;
      topH = m.surface * b;
      c = AB.makeCanvas(drawW * RS, (topH + botH * b * under) * RS); g = c.getContext('2d');
      g.scale(RS, RS);
      if (flip) { g.translate(drawW, 0); g.scale(-1, 1); }
      g.drawImage(img, 0, 0, m.w, m.surface, 0, 0, drawW, topH);
      g.drawImage(img, 0, m.surface, m.w, botH, 0, topH - 0.5, drawW, botH * b * under + 0.5);
    } else {
      var cuts = m.cuts;
      drawW = pl.w + (padL + padR) * b;
      topH = m.surface * b;
      c = AB.makeCanvas(drawW * RS, (topH + botH * b * under) * RS); g = c.getContext('2d');
      g.scale(RS, RS);
      if (flip) { g.translate(drawW, 0); g.scale(-1, 1); }
      var lw = cuts[1] * b, rw = (m.w - cuts[2]) * b, midW = drawW - lw - rw;
      var srcMid = cuts[2] - cuts[1], n = Math.max(1, Math.round(midW / (srcMid * b)));
      if (n % 2 === 0) n += (midW / (srcMid * b) > n) ? 1 : -1;   // odd count: edges always match
      n = Math.max(1, n);
      var tw = midW / n;
      var snap = function (v) { return Math.round(v * RS) / RS; };
      var topS = snap(topH), botS = snap(botH * b * under);
      var col = function (sx, sw, dx, dw, mirror) {
        var x0 = snap(dx), x1 = snap(dx + dw), w = x1 - x0;
        g.save();
        if (mirror) { g.translate(x0 + w, 0); g.scale(-1, 1); x0 = 0; }
        g.drawImage(img, sx, 0, sw, m.surface, x0, 0, w, topS);
        g.drawImage(img, sx, m.surface, sw, botH, x0, topS, w, botS);
        g.restore();
      };
      col(0, cuts[1], 0, lw, false);
      for (var i = 0; i < n; i++) col(cuts[1], srcMid, lw + i * tw, tw, i % 2 === 1);
      col(cuts[2], m.w - cuts[2], lw + midW, rw, false);
    }
    if (pl.kind === 'crumble') {
      g.setTransform(RS, 0, 0, RS, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(40,10,50,0.28)'; g.fillRect(0, 0, drawW, 400);
      g.strokeStyle = 'rgba(25,5,35,0.75)'; g.lineWidth = 1.6;
      var r = AB.rng(pl.seed + 5);
      for (var k = 0; k < 5; k++) {
        var x0 = drawW * (0.15 + 0.7 * r()), y0 = topH * 0.9;
        g.beginPath(); g.moveTo(x0, y0);
        for (var s = 0; s < 4; s++) { x0 += (r() - 0.5) * 16; y0 += 6 + r() * 8; g.lineTo(x0, y0); }
        g.stroke();
      }
    }
    var out = { c: c, ox: -padL * b, oy: -topH, w: drawW, h: topH + botH * b * under };
    cache[key] = out;
    return out;
  }
  AB.islandCanvas = islandCanvas;

  function cloudCanvas(pl) {
    var key = 'cloud:' + Math.round(pl.w) + ':' + (pl.seed % 5);
    var cache = AB._islandCache || (AB._islandCache = {});
    if (cache[key]) return cache[key];
    var w = pl.w + 30, h = 46, c = AB.makeCanvas(w * RS, h * RS), g = c.getContext('2d');
    g.scale(RS, RS);
    var r = AB.rng(pl.seed + 11), blobs = [];
    var n = Math.max(4, Math.round(pl.w / 26));
    for (var i = 0; i < n; i++) {
      var x = 15 + (i + 0.5) / n * pl.w, rad = 13 + r() * 9;
      blobs.push([x, 20 + r() * 4, rad]);
    }
    blobs.push([15 + pl.w * 0.3, 14, 14], [15 + pl.w * 0.62, 12, 15]);
    // shadow layer
    g.fillStyle = '#b9a7e8';
    blobs.forEach(function (bb) { g.beginPath(); g.arc(bb[0], bb[1] + 5, bb[2], 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#f4ecff';
    blobs.forEach(function (bb) { g.beginPath(); g.arc(bb[0], bb[1], bb[2] * 0.95, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = 'rgba(255,255,255,0.9)';
    blobs.forEach(function (bb) { g.beginPath(); g.arc(bb[0] - bb[2] * 0.25, bb[1] - bb[2] * 0.3, bb[2] * 0.45, 0, Math.PI * 2); g.fill(); });
    var out = { c: c, ox: -15, oy: -10, w: w, h: h };
    cache[key] = out;
    return out;
  }

  function drawPlatform(ctx, pl, t) {
    if (pl.kind === 'bridge') { drawBridge(ctx, pl, t); return; }
    if (!pl.active && pl.kind === 'crumble') return;
    var ic = pl.kind === 'cloud' ? cloudCanvas(pl) : islandCanvas(pl);
    var x = pl.x + ic.ox, y = pl.y + ic.oy;
    var bob = 0;
    ctx.save();
    ctx.globalAlpha = pl.alpha === undefined ? 1 : pl.alpha;
    if (pl.kind === 'crumble' && pl.crumbling > 0) {
      x += Math.sin(pl.crumbling * 1.9) * 1.6 * (pl.crumbling / 42);
      bob = pl.crumbling * pl.crumbling * 0.004;
    }
    if (pl.kind === 'moving') {
      // a humming rune under drifting isles
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 0.1);
      var gw = pl.w * 1.1;
      ctx.drawImage(AB.glow('#67e8f9'), pl.x + pl.w / 2 - gw / 2, pl.y + 10, gw, 60);
      ctx.restore();
    }
    ctx.drawImage(ic.c, x, y + bob, ic.w, ic.h);
    ctx.restore();
  }

  function drawBridge(ctx, pl, t) {
    ctx.save();
    ctx.globalAlpha = AB.clamp(pl.alpha, 0, 1) * (pl.life < 90 ? 0.6 + 0.4 * Math.sin(t * 0.5) : 1);
    var x = pl.x, y = pl.y, w = pl.w;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(AB.glow('#a78bfa'), x - 20, y - 30, w + 40, 80);
    ctx.globalCompositeOperation = 'source-over';
    var grd = ctx.createLinearGradient(0, y - 6, 0, y + 22);
    grd.addColorStop(0, '#f5f3ff'); grd.addColorStop(0.3, '#c4b5fd'); grd.addColorStop(1, '#6d28d9');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 10, y + 10);
    for (var i = 5; i >= 0; i--) ctx.lineTo(x + w * i / 5 + (i % 2 ? 0 : 6), y + 10 + (i % 2 ? 16 : 6));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 4, y + 1); ctx.lineTo(x + w - 4, y + 1); ctx.stroke();
    ctx.restore();
  }

  function drawSpring(ctx, s, t) {
    var x = s.x, y = s.y, sq = s.squash;
    var h = 24 * (1 - sq * 0.5) + Math.sin(t * 0.08 + x) * 1.2;
    ctx.save();
    ctx.strokeStyle = '#4d7c0f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - h * 0.5, x, y - h); ctx.stroke();
    ctx.fillStyle = '#65a30d';
    ctx.beginPath(); ctx.ellipse(x - 8, y - h * 0.4, 7, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 8, y - h * 0.5, 7, 3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 + sq * 0.5;
    ctx.drawImage(AB.glow('#f472b6'), x - 26, y - h - 26, 52, 52);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    var open = 1 + sq * 0.4;
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * Math.PI * 2 + t * 0.01;
      ctx.fillStyle = i % 2 ? '#f9a8d4' : '#f472b6';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 8 * open, y - h + Math.sin(a) * 4 * open, 8 * open, 4.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(x, y - h, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawWind(ctx, w, t) {
    ctx.save();
    var grd = ctx.createLinearGradient(w.x, 0, w.x + w.w, 0);
    grd.addColorStop(0, 'rgba(165,243,252,0)'); grd.addColorStop(0.5, 'rgba(165,243,252,0.16)'); grd.addColorStop(1, 'rgba(165,243,252,0)');
    ctx.fillStyle = grd; ctx.fillRect(w.x, w.y - 30, w.w, w.h + 30);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(207,250,254,0.55)'; ctx.lineWidth = 2;
    for (var i = 0; i < 7; i++) {
      var ph = (t * 4 + i * 83) % (w.h + 40);
      var y = w.y + w.h - ph, x = w.x + w.w * (0.15 + 0.7 * ((i * 37) % 10) / 10);
      ctx.globalAlpha = Math.sin(ph / (w.h + 40) * Math.PI) * 0.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8 * Math.sin(t * 0.1 + i), y - 14, x, y - 30); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMote(ctx, m, t) {
    if (m.taken) return;
    var y = m.y + Math.sin(t * 0.08 + m.phase) * 3;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.7;
    ctx.drawImage(AB.glow('#fde68a'), m.x - 14, y - 14, 28, 28);
    ctx.globalAlpha = 1;
    AB.drawStar(ctx, m.x, y, 6 + Math.sin(t * 0.15 + m.phase), '#fffbeb', t * 0.03 + m.phase);
    ctx.restore();
  }

  function drawLantern(ctx, l, t) {
    var x = l.x, y = l.y;
    ctx.save();
    ctx.strokeStyle = '#3b2561'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 52); ctx.quadraticCurveTo(x, y - 60, x + 10, y - 60); ctx.stroke();
    var lit = l.lit, gy = y - 46 + Math.sin(t * 0.05) * 1;
    if (lit) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.75 + 0.15 * Math.sin(t * 0.13);
      ctx.drawImage(AB.glow('#fbbf24'), x + 10 - 40, gy - 30, 80, 80);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    ctx.fillStyle = lit ? '#fde68a' : '#7c6ca8';
    ctx.beginPath();
    ctx.moveTo(x + 10, gy - 6); ctx.lineTo(x + 17, gy + 6); ctx.lineTo(x + 10, gy + 18); ctx.lineTo(x + 3, gy + 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = lit ? '#fff7ed' : '#a99bd1'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }

  function drawBeacon(ctx, b, t, camY) {
    var x = b.x, y = b.y;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var beam = ctx.createLinearGradient(0, y - 900, 0, y);
    beam.addColorStop(0, 'rgba(253,230,138,0)'); beam.addColorStop(1, 'rgba(253,230,138,' + (b.reached ? 0.55 : 0.22) + ')');
    ctx.fillStyle = beam;
    var bw = b.reached ? 90 : 40 + Math.sin(t * 0.05) * 6;
    ctx.fillRect(x - bw / 2, y - 900, bw, 900);
    ctx.globalAlpha = 0.9;
    ctx.drawImage(AB.glow('#fde68a'), x - 70, y - 150, 140, 140);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    // crystal spire
    var grd = ctx.createLinearGradient(x - 20, 0, x + 20, 0);
    grd.addColorStop(0, '#fbcfe8'); grd.addColorStop(0.5, '#fffbeb'); grd.addColorStop(1, '#c4b5fd');
    ctx.fillStyle = grd;
    var h = 96 + Math.sin(t * 0.04) * 3;
    ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + 16, y - h * 0.45); ctx.lineTo(x + 9, y); ctx.lineTo(x - 9, y); ctx.lineTo(x - 16, y - h * 0.45); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
    for (var i = 0; i < 3; i++) {
      var a = t * 0.03 + i * 2.09;
      AB.drawStar(ctx, x + Math.cos(a) * 34, y - 60 + Math.sin(a) * 12, 5, '#fef9c3', a);
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- spirits
  AB.drawSpirit = function (ctx, s, t, scale, alpha) {
    var def = AB.SPIRITS[s.type], img = AB.spiritImg(s.type);
    var h = SPIRIT_H * (scale || 1) * (1 + (s.near || 0) * 0.08), w = h * img.width / img.height;
    var y = s.y + Math.sin(t * 0.05 + s.phase) * 5;
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.globalCompositeOperation = 'lighter';
    var pulse = 0.55 + 0.25 * Math.sin(t * 0.07 + s.phase) + (s.near || 0) * 0.2;
    ctx.globalAlpha *= pulse;
    ctx.drawImage(AB.glow(def.glow), s.x - h * 1.1, y - h * 1.1, h * 2.2, h * 2.2);
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.globalCompositeOperation = 'source-over';
    var squish = 1 + Math.sin(t * 0.09 + s.phase) * 0.03;
    ctx.drawImage(img, s.x - w / 2 * squish, y - h / 2 / squish, w * squish, h / squish);
    // orbiting shards
    for (var i = 0; i < 3; i++) {
      var a = t * 0.035 + i * 2.094 + s.phase;
      var ox = Math.cos(a) * h * 0.55, oy = Math.sin(a) * h * 0.2 - h * 0.1;
      ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * (Math.sin(a) > 0 ? 1 : 0.5);
      AB.drawStar(ctx, s.x + ox, y + oy, 3.5, def.color, a);
    }
    ctx.restore();
    return y;
  };

  function drawSpiritInWorld(ctx, G, s, t) {
    if (s.bonded && (!G.bond || G.bond.spirit !== s)) return;
    var bond = G.bond && G.bond.spirit === s ? G.bond : null;
    if (bond && bond.phase === 'finale') {
      // spiral into the player
      var k = AB.clamp(bond.resultT / 34, 0, 1), e = AB.ease.inCubic(k);
      var p = G.player, tx = p.x, ty = p.y - 40;
      var ang = k * Math.PI * 3;
      var fake = { type: s.type, x: AB.lerp(s.x, tx, e) + Math.cos(ang) * 40 * (1 - k), y: AB.lerp(s.y, ty, e) + Math.sin(ang) * 20 * (1 - k), phase: s.phase, near: 1 };
      if (k < 1) AB.drawSpirit(ctx, fake, t, 1.2 * (1 - k * 0.7), 1 - k * 0.3);
      return;
    }
    AB.drawSpirit(ctx, s, t, bond ? 1.2 : 1);
  }

  // Attunement rings around the spirit.
  function drawBondUI(ctx, G, t) {
    var bond = G.bond; if (!bond) return;
    var s = bond.spirit, def = bond.def, cx = s.x, cy = s.y + Math.sin(t * 0.05 + s.phase) * 5;
    var R0 = 40;
    ctx.save();
    var intro = AB.clamp(bond.t / 26, 0, 1);
    if (bond.phase === 'play' || bond.phase === 'retry') {
      // target circle
      ctx.globalAlpha = intro;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 8; ctx.strokeStyle = AB.rgba(def.color, 0.25);
      ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.stroke();
      // approaching rings
      for (var i = 0; i < bond.notes.length; i++) {
        var n = bond.notes[i];
        if (n.judged) continue;
        var a = AB.noteApproach(bond, n);
        if (a > 1.05 || a < -0.5) continue;
        var r = R0 + Math.max(0, a) * 110;
        var close = 1 - AB.clamp(Math.abs(a), 0, 1);
        ctx.globalAlpha = AB.clamp(1.1 - a, 0, 1) * intro;
        ctx.lineWidth = 3 + close * 4;
        ctx.strokeStyle = close > 0.9 ? '#fef08a' : def.color;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha *= 0.35;
        ctx.lineWidth = 12;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
      // progress pips
      var total = bond.notes.length, pw = 14;
      for (var j = 0; j < total; j++) {
        var nn = bond.notes[j];
        var px = cx - (total - 1) * pw / 2 + j * pw, py = cy + R0 + 22;
        ctx.globalAlpha = intro;
        ctx.fillStyle = nn.judged === 'perfect' ? '#fef08a' : nn.judged === 'good' ? '#a5f3fc' : nn.judged === 'miss' ? '#6b5b95' : 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.arc(px, py, nn.judged ? 5 : 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- player
  var pose = { lean: 0, bob: 0, legL: 0, legR: 0, staff: 0 };
  AB.resetPose = function () { pose = { lean: 0, bob: 0, legL: 0, legR: 0, staff: 0 }; };

  function targetPose(p, t) {
    var d = AB.deg, o = { lean: 0, bob: 0, legL: 0, legR: 0, staff: 0 };
    switch (p.anim) {
      case 'idle':
        o.bob = Math.sin(t * 0.07) * 2; o.staff = Math.sin(t * 0.05) * 3 * d; break;
      case 'run':
        var ph = p.runPhase;
        o.legL = Math.sin(ph) * 30 * d; o.legR = -Math.sin(ph) * 30 * d;
        o.bob = -Math.abs(Math.cos(ph)) * 7; o.lean = 7 * d * Math.min(1, Math.abs(p.vx) / 3.9);
        o.staff = (-6 + Math.sin(ph) * 7) * d; break;
      case 'rise':
        o.legL = -26 * d; o.legR = 16 * d; o.staff = -20 * d; o.lean = 3 * d; break;
      case 'fall':
        o.legL = 12 * d; o.legR = -10 * d; o.staff = (-6 + Math.sin(t * 0.3) * 4) * d; o.lean = -2 * d; break;
      case 'dash':
        o.lean = 18 * d; o.legL = 28 * d; o.legR = 40 * d; o.staff = 35 * d; break;
      case 'hover':
        o.legL = Math.sin(t * 0.1) * 8 * d; o.legR = -Math.sin(t * 0.1) * 8 * d; o.staff = -26 * d; o.bob = Math.sin(t * 0.1) * 2; break;
      case 'bond':
        o.staff = (-34 + Math.sin(t * 0.2) * 3) * d; o.lean = -6 * d; o.legL = 5 * d; o.legR = -5 * d; o.bob = Math.sin(t * 0.08) * 1.5; break;
    }
    return o;
  }

  AB.drawPlayer = function (ctx, p, t, opts) {
    opts = opts || {};
    var C = AB.MANIFEST.character;
    var tp = targetPose(p, t);
    var k = opts.snap ? 1 : 0.3;
    for (var key in pose) pose[key] += (tp[key] - pose[key]) * k;
    var x = p.x, y = p.y;
    ctx.save();
    // ground shadow
    if (p.onGround || opts.shadow) {
      ctx.fillStyle = 'rgba(30,10,60,0.28)';
      ctx.beginPath(); ctx.ellipse(x, y + 1, 20 * p.sx, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    // aura
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28 + (p.lock ? 0.25 : 0);
    ctx.drawImage(AB.glow('#c084fc'), x - 55, y - 100, 110, 110);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = opts.alpha === undefined ? 1 : opts.alpha;
    ctx.translate(x, y);
    ctx.scale(p.facing * p.sx * DRAW * (opts.scale || 1), p.sy * DRAW * (opts.scale || 1));
    ctx.rotate(pose.lean);
    ctx.translate(0, pose.bob);
    var part = function (name, angle) {
      var pt = C[name], img = AB.img[pt.img];
      if (angle) {
        ctx.save();
        ctx.translate(pt.px, pt.py); ctx.rotate(angle); ctx.translate(-pt.px, -pt.py);
        ctx.drawImage(img, pt.x, pt.y, pt.w, pt.h);
        ctx.restore();
      } else ctx.drawImage(img, pt.x, pt.y, pt.w, pt.h);
    };
    part('legR', pose.legR);
    part('legL', pose.legL);
    part('staff', pose.staff);
    part('body', 0);
    // staff crystal glow
    var st = C.staff, tip = C.staffTip;
    var cs = Math.cos(pose.staff), sn = Math.sin(pose.staff);
    var tx = st.px + (tip[0] - st.px) * cs - (tip[1] - st.py) * sn;
    var ty = st.py + (tip[0] - st.px) * sn + (tip[1] - st.py) * cs;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.1) + (p.lock ? 0.4 : 0);
    var gs = p.lock ? 110 : 70;
    ctx.drawImage(AB.glow('#d8b4fe'), tx - gs / 2, ty - gs / 2, gs, gs);
    ctx.restore();
    // world position of the staff tip (for sparkles)
    var fx = p.facing * p.sx * DRAW, fy = p.sy * DRAW;
    var rx = tx * Math.cos(pose.lean) - (ty + pose.bob) * Math.sin(pose.lean);
    var ry = tx * Math.sin(pose.lean) + (ty + pose.bob) * Math.cos(pose.lean);
    p.tipX = x + rx * fx; p.tipY = y + ry * fy;
  };

  function drawBuffs(ctx, p, t) {
    var b = p.buffs;
    ctx.save();
    if (b.glide > 0) {
      var spread = (p.vy > 0 && !p.onGround) ? 1 : 0.45;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55 * Math.min(1, b.glide / 40);
      for (var s = -1; s <= 1; s += 2) {
        ctx.fillStyle = 'rgba(94,234,212,0.6)';
        ctx.beginPath();
        ctx.ellipse(p.x + s * 22 * spread, p.y - 58, 26 * spread + 6, 9, s * (0.5 + Math.sin(t * 0.2) * 0.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (b.twin > 0 && !p.airJumpUsed) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.8 * Math.min(1, b.twin / 40);
      for (var i = 0; i < 2; i++) {
        var a = t * 0.08 + i * Math.PI;
        AB.drawStar(ctx, p.x + Math.cos(a) * 24, p.y - 30 + Math.sin(a) * 8, 4, '#bef264', a);
      }
    }
    if (b.hover > 0) {
      ctx.globalAlpha = 0.85;
      ctx.drawImage(AB.cloudPuff(1), p.x - 38, p.y - 18, 76, 34);
    }
    if (b.bloom > 0) {
      ctx.globalAlpha = 0.9;
      for (var j = 0; j < b.bloom; j++) {
        var aa = t * 0.05 + j * 2.09;
        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath(); ctx.ellipse(p.x + Math.cos(aa) * 18, p.y - 4 + Math.sin(aa) * 4, 5, 3, aa, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // Bond / interact prompt over a nearby spirit.
  function drawPrompt(ctx, s, t, label) {
    var y = s.y - 62 + Math.sin(t * 0.1) * 3;
    ctx.save();
    ctx.globalAlpha = s.near;
    ctx.fillStyle = 'rgba(40,14,80,0.85)';
    ctx.strokeStyle = AB.SPIRITS[s.type].color; ctx.lineWidth = 2;
    roundRect(ctx, s.x - 48, y - 16, 96, 26, 13); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 13px ' + AB.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, s.x, y - 3);
    ctx.restore();
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  AB.roundRect = roundRect;

  // ---------------------------------------------------------------- frame
  AB._drawPlatform = drawPlatform; AB._drawSpring = drawSpring; AB._drawWind = drawWind; AB._drawMote = drawMote;
  AB._drawLantern = drawLantern; AB._drawBeacon = drawBeacon;

  AB.drawWorld = function (ctx, G, t) {
    var cam = G.cam, p = G.player;
    AB.drawSky(ctx, cam.y, t, G.run.sky, AB.runProgress(G));
    var sh = AB.fx.shakeOffset(t);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    // bond zoom around the focus point
    var fsx = cam.fx, fsy = cam.fy - cam.y;
    ctx.translate(fsx, fsy); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-fsx, -fsy);
    ctx.translate(0, -cam.y);
    var top = cam.y - 200, bot = cam.y + AB.H + 260;
    var i;
    for (i = 0; i < G.winds.length; i++) { var w = G.winds[i]; if (w.y < bot && w.y + w.h > top) drawWind(ctx, w, t); }
    // draw lower platforms last so their tops sit over the undersides above
    var vis = G.platforms.filter(function (pl) { return pl.y > top && pl.y < bot; }).sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < vis.length; i++) drawPlatform(ctx, vis[i], t);
    for (i = 0; i < G.springs.length; i++) { var s = G.springs[i]; if (s.y > top && s.y < bot && s.platform.active) drawSpring(ctx, s, t); }
    for (i = 0; i < G.lanterns.length; i++) if (G.lanterns[i].y > top && G.lanterns[i].y < bot) drawLantern(ctx, G.lanterns[i], t);
    if (G.beacon && G.beacon.y > top - 600 && G.beacon.y < bot) drawBeacon(ctx, G.beacon, t, cam.y);
    for (i = 0; i < G.motes.length; i++) if (G.motes[i].y > top && G.motes[i].y < bot) drawMote(ctx, G.motes[i], t);
    for (i = 0; i < G.spirits.length; i++) if (G.spirits[i].y > top && G.spirits[i].y < bot) drawSpiritInWorld(ctx, G, G.spirits[i], t);
    drawBuffs(ctx, p, t);
    if (p.dash > 0 && t % 2 === 0) AB.fx.ghosts.push({ x: p.x, y: p.y, f: p.facing, life: 14, snap: JSON.parse(JSON.stringify(pose)) });
    for (i = 0; i < AB.fx.ghosts.length; i++) {
      var g2 = AB.fx.ghosts[i];
      var fake = { x: g2.x, y: g2.y, facing: g2.f, sx: 1, sy: 1, anim: 'dash', vx: 0, vy: 0, onGround: false, lock: false };
      var saved = pose; pose = g2.snap;
      AB.drawPlayer(ctx, fake, t, { alpha: g2.life / 14 * 0.35, snap: true });
      pose = saved;
    }
    if (G.state !== 'respawning') AB.drawPlayer(ctx, p, t);
    drawBondUI(ctx, G, t);
    if (G.nearSpirit && !G.bond && !G.nearSpirit.bonded) drawPrompt(ctx, G.nearSpirit, t, AB.input.lastDevice === 'pad' ? 'X  Attune' : 'E  Attune');
    AB.fx.draw(ctx, false);
    AB.fx.drawPops(ctx);
    ctx.restore();
    AB.drawForeground(ctx, cam.y, t);
    ctx.drawImage(AB.vignette(), 0, 0, AB.W, AB.H);
  };
})();
