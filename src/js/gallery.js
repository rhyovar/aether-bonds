'use strict';
// Asset gallery ("zoo"): every sprite, pose, spirit, card and level chunk on
// display, plus a walkable Playground room with one of everything.
// Open with G on the title screen or index.html#gallery.
(function () {
  var PAGES = ['Hero rig', 'Spirits', 'World pieces', 'Cards', 'Level chunks', 'Playground'];
  var Gal = AB.gallery = { page: 0 };

  Gal.open = function (page) { Gal.page = page || 0; AB.fx.reset(); };

  Gal.update = function (inp, clicks) {
    if (inp.rightPressed) { Gal.page = (Gal.page + 1) % PAGES.length; AB.audio.sfx('ui'); }
    if (inp.leftPressed) { Gal.page = (Gal.page + PAGES.length - 1) % PAGES.length; AB.audio.sfx('ui'); }
    if (inp.cancelPressed || inp.galleryPressed) { AB.game.scene = 'title'; return; }
    if (PAGES[Gal.page] === 'Playground' && (inp.confirmPressed || clicks.length)) Gal.enterPlayground();
  };

  Gal.buildPlayground = function () {
    var G = AB.buildRun(0, 7);
    G.run = { name: 'Playground', tint: 'lilac', sky: 1, tiers: [], pool: AB.SPIRIT_ORDER };
    G.platforms = []; G.springs = []; G.winds = []; G.motes = []; G.spirits = []; G.lanterns = []; G.beacon = null; G.sections = [];
    var order = AB.SPIRIT_ORDER.slice(), k = 0;
    var room = { id: 'playground', items: [
      ['i', 40, 0, 880],
      ['s', 130, 0], ['s', 230, 0], ['s', 330, 0], ['s', 430, 0], ['s', 530, 0], ['s', 630, 0], ['s', 730, 0], ['s', 830, 0],
      ['lantern', 60, 0],
      ['k', 60, -130, 140], ['c', 270, -140, 140], ['m', 470, -130, 120, 170, 0, 240], ['i', 780, -130, 150], ['f', 850],
      ['u', 110, -560, 90, 400], ['i', 300, -285, 200], ['i', 640, -300, 200], ['i', 380, -440, 220],
      ['i', 250, -600, 460], ['beacon', 480, -600],
      ['o', 320, -200, 4, 30, 0], ['o', 660, -360, 4, 30, 0], ['o', 150, -300, 4, 0, -50]
    ] };
    AB.addChunk(G, room, 0, false, function () { return order[k++]; });
    G.summitY = G.beacon.y;
    G.player = AB.newPlayer(80, 0); G.player.onGround = true; G.player.ground = G.platforms[0];
    G.checkpoint = { x: 80, y: 0 }; G.lanterns[0].lit = true;
    G.sandbox = true;
    ['updraft', 'bridge', 'dash'].forEach(function (t) { AB.addCard(G, t, 3); });
    G.events.length = 0;
    return G;
  };

  Gal.enterPlayground = function () {
    var g = AB.game;
    g.G = Gal.buildPlayground();
    g.scene = 'play'; g.paused = false; g.endT = 0;
    AB.fx.reset(); AB.resetPose();
    AB.fx.toast('Playground', 'One of everything. Reach the beacon to return.', 200);
    AB.audio.resume(); AB.audio.startMusic();
  };

  function header(ctx, t) {
    ctx.fillStyle = 'rgba(14,4,34,0.72)'; ctx.fillRect(0, 0, AB.W, 56);
    AB.text(ctx, 'Asset Gallery', 24, 28, 22, '#f5d0fe', '900', 'left');
    var x = 210;
    PAGES.forEach(function (p, i) {
      ctx.font = '700 14px ' + AB.FONT;
      var w = ctx.measureText(p).width + 22;
      if (i === Gal.page) { ctx.fillStyle = '#c084fc'; AB.roundRect(ctx, x, 16, w, 26, 13); ctx.fill(); }
      AB.text(ctx, p, x + w / 2, 29, 14, i === Gal.page ? '#1e0b3a' : '#e9d5ff', '700');
      x += w + 6;
    });
    AB.text(ctx, '◀ ▶ pages  ·  Esc back', AB.W - 16, AB.H - 14, 12, '#e9d5ff', '600', 'right', 3);
  }

  function fakePlayer(x, y, anim, t) {
    return { x: x, y: y, facing: 1, sx: 1, sy: 1, anim: anim, vx: anim === 'run' ? 3.9 : 0, vy: 0, onGround: anim === 'idle' || anim === 'run',
      lock: anim === 'bond', runPhase: t * 0.33, buffs: {} };
  }

  function pageRig(ctx, t) {
    var poses = ['idle', 'run', 'rise', 'fall', 'dash', 'hover', 'bond'];
    var floor = { kind: 'island', w: 880, x: 40, y: 300, seed: 2, tint: 'lilac' };
    var ic = AB.islandCanvas(floor);
    ctx.drawImage(ic.c, floor.x + ic.ox, floor.y + ic.oy, ic.w, ic.h);
    poses.forEach(function (a, i) {
      var x = 110 + i * 125;
      var p = fakePlayer(x, 300, a, t);
      AB.drawPlayer(ctx, p, t, { snap: true, scale: 1.3, shadow: true });
      AB.text(ctx, a, x, 330, 15, '#fff', '800', 'center', 4);
    });
    AB.text(ctx, 'Cut-out rig from the original concept art: body, two legs and the staff arm rotate on pivots.', AB.W / 2, 380, 14, '#fdf4ff', '600', 'center', 3);
    // parts with pivots
    var C = AB.MANIFEST.character, x0 = 160;
    ['body', 'legL', 'legR', 'staff'].forEach(function (name, i) {
      var pt = C[name], img = AB.img[pt.img], s = name === 'body' || name === 'staff' ? 0.58 : 0.9, x = x0 + i * 180, y = 405;
      ctx.drawImage(img, x, y, pt.w * s, pt.h * s);
      if (name !== 'body') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(x + (pt.px - pt.x) * s, y + (pt.py - pt.y) * s, 3, 0, Math.PI * 2); ctx.fill();
      }
      AB.text(ctx, name, x + pt.w * s / 2, 520, 12, '#e9d5ff', '700', 'center', 3);
    });
  }

  function pageSpirits(ctx, t) {
    AB.SPIRIT_ORDER.forEach(function (type, i) {
      var d = AB.SPIRITS[type], col = i % 4, row = Math.floor(i / 4);
      var x = 130 + col * 233, y = 150 + row * 200;
      AB.drawSpirit(ctx, { type: type, x: x, y: y, phase: i, near: 0.5 + 0.5 * Math.sin(t * 0.03 + i) }, t, 1.1);
      AB.text(ctx, d.name, x, y + 52, 17, d.color, '800', 'center', 4);
      AB.text(ctx, d.card, x, y + 72, 13, '#fff', '700', 'center', 3);
      // rhythm
      var beats = d.beats, span = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - 60, y + 90); ctx.lineTo(x + 60, y + 90); ctx.stroke();
      beats.forEach(function (b) {
        ctx.fillStyle = d.color; ctx.beginPath(); ctx.arc(x - 60 + b / span * 120, y + 90, 4, 0, Math.PI * 2); ctx.fill();
      });
    });
    AB.text(ctx, 'Each spirit sings its own attunement rhythm (dots = beats).', AB.W / 2, 520, 13, '#e9d5ff', '600', 'center', 3);
  }

  function pageWorld(ctx, t) {
    var items = [
      { kind: 'island', w: 100, x: 40, y: 150, seed: 1, tint: 'lilac', label: 'island 100' },
      { kind: 'island', w: 200, x: 180, y: 150, seed: 2, tint: 'lilac', label: 'island 200' },
      { kind: 'island', w: 360, x: 430, y: 150, seed: 4, tint: 'lilac', label: 'island 360 (3-slice)' },
      { kind: 'island', w: 160, x: 40, y: 310, seed: 2, tint: 'rose', label: 'rose tint' },
      { kind: 'island', w: 160, x: 250, y: 310, seed: 2, tint: 'dusk', label: 'dusk tint' },
      { kind: 'crumble', w: 140, x: 460, y: 310, seed: 3, tint: 'lilac', label: 'crumbling', active: true, alpha: 1 },
      { kind: 'cloud', w: 150, x: 660, y: 310, seed: 3, label: 'cloud (semi-solid)', active: true, alpha: 1 },
      { kind: 'moving', w: 120, x: 830, y: 150 + Math.sin(t * 0.03) * 20, seed: 5, tint: 'lilac', label: 'drifting', active: true, alpha: 1 },
      { kind: 'bridge', w: 150, x: 40, y: 450, life: 300, alpha: 1, label: 'Crystal Step card' }
    ];
    items.forEach(function (pl) {
      pl.active = true; if (pl.alpha === undefined) pl.alpha = 1;
      AB._drawPlatform(ctx, pl, t);
      AB.text(ctx, pl.label, pl.x + pl.w / 2, pl.y + (pl.kind === 'bridge' ? 44 : 70), 12, '#fdf4ff', '700', 'center', 3);
    });
    AB._drawSpring(ctx, { x: 280, y: 470, squash: (Math.sin(t * 0.05) + 1) / 4 }, t);
    AB.text(ctx, 'spring flower', 280, 490, 12, '#fdf4ff', '700', 'center', 3);
    AB._drawWind(ctx, { x: 380, y: 380, w: 80, h: 120 }, t);
    AB.text(ctx, 'wind column', 420, 512, 12, '#fdf4ff', '700', 'center', 3);
    AB._drawMote(ctx, { x: 540, y: 450, phase: 0 }, t);
    AB.text(ctx, 'aether mote', 540, 480, 12, '#fdf4ff', '700', 'center', 3);
    AB._drawLantern(ctx, { x: 620, y: 480, lit: false }, t);
    AB._drawLantern(ctx, { x: 680, y: 480, lit: true }, t);
    AB.text(ctx, 'lanterns (checkpoints)', 655, 500, 12, '#fdf4ff', '700', 'center', 3);
    ctx.save(); ctx.beginPath(); ctx.rect(760, 360, 200, 160); ctx.clip();
    AB._drawBeacon(ctx, { x: 860, y: 490, reached: false }, t, 0);
    ctx.restore();
    AB.text(ctx, 'summit beacon', 860, 512, 12, '#fdf4ff', '700', 'center', 3);
  }

  function pageCards(ctx, t) {
    AB.SPIRIT_ORDER.forEach(function (type, i) {
      var d = AB.SPIRITS[type], col = i % 4, row = Math.floor(i / 4);
      var x = 70 + col * 225, y = 90 + row * 215;
      AB.drawCard(ctx, type, x, y, 84, 112, { key: String(i + 1), glow: 0.3 + 0.15 * Math.sin(t * 0.06 + i), charges: i === 0 ? 2 : 1 });
      wrapText(ctx, d.desc, x + 96, y + 30, 110, 17, 13);
      AB.text(ctx, 'from ' + d.name, x + 96, y + 100, 12, d.color, '700', 'left', 3);
    });
  }
  function wrapText(ctx, s, x, y, w, lh, size) {
    ctx.font = '600 ' + size + 'px ' + AB.FONT;
    var words = s.split(' '), line = '', yy = y;
    words.forEach(function (wd) {
      var test = line ? line + ' ' + wd : wd;
      if (ctx.measureText(test).width > w && line) { AB.text(ctx, line, x, yy, size, '#fdf4ff', '600', 'left', 3); line = wd; yy += lh; }
      else line = test;
    });
    if (line) AB.text(ctx, line, x, yy, size, '#fdf4ff', '600', 'left', 3);
  }

  function pageChunks(ctx, t) {
    var list = AB.CHUNKS.concat([AB.SANCTUARY, AB.SUMMIT]);
    var cols = 7, cw = 128, chH = 118, x0 = 20, y0 = 70;
    list.forEach(function (c, i) {
      var col = i % cols, row = Math.floor(i / cols);
      var x = x0 + col * (cw + 4), y = y0 + row * (chH + 32);
      ctx.fillStyle = 'rgba(20,6,48,0.7)'; ctx.fillRect(x, y, cw, chH);
      var sc = Math.min(cw / 960, (chH - 14) / Math.max(c.h, 200));
      var by = y + chH - 8;
      // base platform
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 330 * sc, by - 2, 300 * sc, 2);
      c.items.forEach(function (it) {
        var k = it[0];
        if (k === 'i' || k === 'c' || k === 'k' || k === 'm') {
          ctx.fillStyle = { i: '#a3e635', c: '#f5f3ff', k: '#a78bfa', m: '#67e8f9' }[k];
          ctx.fillRect(x + it[1] * sc, by + it[2] * sc - 2, it[3] * sc, 3);
          if (k === 'm') { ctx.strokeStyle = '#67e8f9'; ctx.beginPath(); ctx.moveTo(x + (it[1] + it[3] / 2) * sc, by + it[2] * sc); ctx.lineTo(x + (it[1] + it[3] / 2 + it[4]) * sc, by + (it[2] + it[5]) * sc); ctx.stroke(); }
        } else if (k === 'u') { ctx.fillStyle = 'rgba(165,243,252,0.3)'; ctx.fillRect(x + it[1] * sc, by + it[2] * sc, it[3] * sc, it[4] * sc); }
        else if (k === 's') { AB.drawStar(ctx, x + it[1] * sc, by + it[2] * sc - 5, 4, '#f9a8d4', 0); }
        else if (k === 'o') { ctx.fillStyle = '#fde68a'; for (var n = 0; n < it[3]; n++) ctx.fillRect(x + (it[1] + it[4] * n) * sc, by + (it[2] + it[5] * n) * sc, 1.5, 1.5); }
      });
      AB.text(ctx, c.id, x + cw / 2, y + chH + 9, 10, '#fdf4ff', '700');
      AB.text(ctx, c.tier ? 'tier ' + c.tier : '', x + cw / 2, y + chH + 20, 9, '#c4b5fd', '600');
    });
  }

  function pagePlayground(ctx, t) {
    var G = Gal._preview || (Gal._preview = Gal.buildPlayground());
    G.cam.y = -AB.H * 0.85 + Math.sin(t * 0.01) * 80 - 60;
    ctx.save(); ctx.globalAlpha = 0.9;
    AB.drawWorld(ctx, G, t);
    ctx.restore();
    ctx.fillStyle = 'rgba(20,6,48,0.78)'; AB.roundRect(ctx, AB.W / 2 - 230, 190, 460, 110, 18); ctx.fill();
    AB.text(ctx, 'Walkable Playground', AB.W / 2, 222, 24, '#fde68a', '900');
    AB.text(ctx, 'All 8 spirits, every platform type, springs, wind and the beacon.', AB.W / 2, 252, 14, '#fdf4ff', '600');
    AB.text(ctx, 'Press Space to walk in', AB.W / 2, 278, 15, '#f5d0fe', '800');
  }

  Gal.draw = function (ctx, t) {
    AB.drawSky(ctx, -300, t, 1, 0.2);
    ctx.fillStyle = 'rgba(14,4,34,0.35)'; ctx.fillRect(0, 0, AB.W, AB.H);
    [pageRig, pageSpirits, pageWorld, pageCards, pageChunks, pagePlayground][Gal.page](ctx, t);
    header(ctx, t);
    AB.fx.draw(ctx, true);
  };
})();
