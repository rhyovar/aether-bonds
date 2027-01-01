'use strict';
// Save data, scenes (title → run → summary), pause and tutorial hints.
(function () {
  var KEY = 'aetherbonds.save.v2';
  var S = AB.save = {
    data: null,
    fresh: function () { return { v: 2, run: 0, friends: {}, best: {}, motes: 0, hints: {}, muted: false, runsDone: 0 }; },
    load: function () {
      try { S.data = JSON.parse(localStorage.getItem(KEY)) || S.fresh(); } catch (e) { S.data = S.fresh(); }
      if (!S.data || S.data.v !== 2) S.data = S.fresh();
      return S.data;
    },
    write: function () { try { localStorage.setItem(KEY, JSON.stringify(S.data)); } catch (e) { /* private mode */ } },
    befriend: function (type, radiant) {
      var f = S.data.friends[type], fresh = !f;
      S.data.friends[type] = { radiant: !!((f && f.radiant) || radiant), count: (f ? f.count : 0) + 1 };
      S.write();
      return fresh;
    },
    reset: function () { S.data = S.fresh(); S.write(); }
  };
  S.load();

  var game = AB.game = { scene: 'title', t: 0, G: null, paused: false, summary: null, pick: 0, resetArm: 0, lastRun: -1 };
  game.pick = Math.min(S.data.run, AB.RUNS.length);

  AB.startRun = function (index, seed) {
    if (seed === undefined) seed = ((Date.now() & 0xffffff) ^ (index * 7919)) >>> 0;
    game.G = AB.buildRun(index, seed);
    game.scene = 'play'; game.paused = false; game.endT = 0; game.lastRun = index;
    AB.fx.reset(); AB.resetPose();
    var r = game.G.run;
    AB.fx.toast(index < AB.RUNS.length ? 'Run ' + (index + 1) + ' — ' + r.name : r.name, r.intro, 200, '#fdf4ff');
    AB.audio.resume(); AB.audio.startMusic(); AB.audio.setDuck(1);
    game.G.cam.y = -AB.H * 0.78;
    return game.G;
  };

  function finishRun() {
    var G = game.G, d = S.data;
    var secs = Math.round(G.stats.frames / 60);
    d.best[G.runIndex] = Math.max(d.best[G.runIndex] || 0, AB.metres(G.summitY));
    d.motes += G.motesRun;
    d.runsDone++;
    if (G.runIndex >= d.run) d.run = Math.min(G.runIndex + 1, AB.RUNS.length);
    S.write();
    game.summary = {
      runIndex: G.runIndex, name: G.run.name, secs: secs, height: AB.metres(G.summitY), motes: G.motesRun,
      bonds: G.stats.bonds, radiant: G.stats.radiant, cards: G.stats.cards, falls: G.stats.falls,
      newFriends: G.stats.newFriends.slice(), finale: G.runIndex === AB.RUNS.length - 1
    };
    game.scene = 'summary'; game.t = 0;
    game.pick = Math.min(d.run, AB.RUNS.length);
  }
  AB.finishRun = finishRun;

  // ---------------------------------------------------------------- hints
  AB.currentHint = function (G) {
    var h = S.data.hints, p = G.player;
    if (G.runIndex !== 0 || G.bond || G.sandbox) return null;
    if (!h.moved) return 'Arrow keys / A D to move  ·  Space to jump';
    if (!h.bonded && G.nearSpirit) return null; // the world prompt says it
    if (!h.bonded && G.time < 60 * 40) return 'A spirit! Walk up to it and press E';
    if (!h.cardUsed && G.hand.length) return 'Press 1 to use ' + AB.SPIRITS[G.hand[0].type].card + '  (or click the card)';
    return null;
  };
  function trackHints(G, inp) {
    var h = S.data.hints, changed = false;
    if (!h.moved && (inp.left || inp.right || inp.jumpPressed) && G.time > 30) { h.moved = true; changed = true; }
    for (var i = 0; i < G.events.length; i++) {
      var e = G.events[i];
      if (e.type === 'bonded' && !h.bonded) { h.bonded = true; changed = true; }
      if (e.type === 'card' && !h.cardUsed) { h.cardUsed = true; changed = true; }
    }
    if (changed) S.write();
  }

  // ---------------------------------------------------------------- update
  AB.update = function (inp) {
    game.t++;
    if (inp.mutePressed) { AB.audio.setMuted(!AB.audio.muted); S.data.muted = AB.audio.muted; S.write(); }
    var clicks = AB.input.clicks; AB.input.clicks = [];
    if (game.scene === 'title') updateTitle(inp, clicks);
    else if (game.scene === 'play') updatePlay(inp, clicks);
    else if (game.scene === 'summary') updateSummary(inp, clicks);
    else if (game.scene === 'gallery') AB.gallery.update(inp, clicks);
    AB.fx.update();
  };

  function updateTitle(inp, clicks) {
    var max = Math.min(S.data.run, AB.RUNS.length);
    if (inp.leftPressed) { game.pick = (game.pick + max) % (max + 1); AB.audio.sfx('ui'); }
    if (inp.rightPressed) { game.pick = (game.pick + 1) % (max + 1); AB.audio.sfx('ui'); }
    if (inp.galleryPressed) { game.scene = 'gallery'; AB.gallery.open(); return; }
    if (inp.resetPressed) {
      if (game.t - game.resetArm < 120) { S.reset(); game.pick = 0; AB.fx.toast('Journey reset', 'All spirits return to the sky', 120); game.resetArm = -999; }
      else { game.resetArm = game.t; AB.fx.toast('Press N again to reset your journey', '', 110, '#fecdd3'); }
    }
    if (inp.confirmPressed || inp.bondPressed || clicks.length) AB.startRun(game.pick);
  }

  function updatePlay(inp, clicks) {
    var G = game.G;
    if (inp.pausePressed && !G.bond && G.state === 'play') { game.paused = !game.paused; AB.audio.sfx('ui'); return; }
    if (game.paused) {
      if (inp.confirmPressed) game.paused = false;
      if (inp.galleryPressed) { game.paused = false; game.scene = G.sandbox ? 'gallery' : 'title'; }
      return;
    }
    for (var c = 0; c < clicks.length; c++) {
      for (var r = 0; r < AB.cardRects.length; r++) {
        var cr = AB.cardRects[r], ck = clicks[c];
        if (ck.x > cr.x && ck.x < cr.x + cr.w && ck.y > cr.y && ck.y < cr.y + cr.h) inp.card = cr.i;
      }
    }
    AB.stepWorld(G, inp);
    trackHints(G, inp);
    // staff sparkles
    var p = G.player;
    if (p.tipX !== undefined && game.t % (p.lock ? 2 : 7) === 0) {
      AB.fx.spawn({ x: p.tipX + (AB.fxr() - 0.5) * 8, y: p.tipY + (AB.fxr() - 0.5) * 8, vx: (AB.fxr() - 0.5) * 0.6, vy: -0.4 - AB.fxr() * 0.6,
        kind: 'star', color: p.lock ? AB.SPIRITS[G.bond.spirit.type].color : '#e9d5ff', size: 2.5, life: 30, g: -0.01 });
    }
    if (p.anim === 'run' && game.t % 9 === 0) AB.fx.spawn({ x: p.x - p.facing * 8, y: p.y - 2, vx: -p.vx * 0.15, vy: -0.3, kind: 'dust', color: '#ede9fe', size: 2.4, life: 18, g: 0 });
    if (p.buffs.glide > 0 && p.vy > 0 && !p.onGround && game.t % 3 === 0) AB.fx.spawn({ x: p.x + (AB.fxr() - 0.5) * 40, y: p.y - 50, vx: 0, vy: 0.6, kind: 'petal', color: '#99f6e4', size: 2.4, life: 30, g: 0.02 });
    if (G.bond && game.t % 3 === 0) {
      var s = G.bond.spirit, a = AB.fxr() * 6.28;
      AB.fx.spawn({ x: s.x + Math.cos(a) * 90, y: s.y + Math.sin(a) * 90, vx: -Math.cos(a) * 2.2, vy: -Math.sin(a) * 2.2, kind: 'glow', color: AB.SPIRITS[s.type].color, size: 2, life: 38, g: 0, drag: 1 });
    }
    AB.fx.handle(G);
    if (G.state === 'ending') {
      game.endT++;
      G.cam.zoom += (1.1 - G.cam.zoom) * 0.05;
      if (game.endT % 10 === 0) AB.fx.burst(G.beacon.x + (AB.fxr() - 0.5) * 200, G.beacon.y - 100 - AB.fxr() * 150, 12,
        { color: ['#fde68a', '#f9a8d4', '#a5f3fc', '#ffffff'], kind: 'star', speed: 4, life: 60, size: 4, g: 0.03 });
      if (game.endT === 20) AB.fx.toast('Summit reached!', G.run.name + ' is singing', 140, '#fde68a');
      if (G.sandbox && game.endT > 100) { game.scene = 'gallery'; AB.gallery.open(AB.gallery.page); return; }
      if (game.endT > 170 && !G.sandbox) finishRun();
    }
  }

  function updateSummary(inp, clicks) {
    if (game.t < 40) return;
    if (inp.galleryPressed) { game.scene = 'title'; return; }
    if (inp.cancelPressed) { game.scene = 'title'; return; }
    if (inp.confirmPressed || clicks.length) AB.startRun(Math.min(S.data.run, AB.RUNS.length));
  }

  // ---------------------------------------------------------------- draw
  AB.draw = function (ctx) {
    var t = game.t;
    if (game.scene === 'title') drawTitle(ctx, t);
    else if (game.scene === 'play') {
      AB.drawWorld(ctx, game.G, t);
      AB.drawHUD(ctx, game.G, t);
      if (game.paused) drawPause(ctx);
      if (game.G.bond && !S.data.hints.bondHelp && game.G.bond.attempts >= 1) drawBondHelp(ctx, game.G);
    } else if (game.scene === 'summary') drawSummary(ctx, t);
    else if (game.scene === 'gallery') AB.gallery.draw(ctx, t);
  };

  function text(ctx, s, x, y, size, color, weight, align, stroke) {
    ctx.font = (weight || '700') + ' ' + size + 'px ' + AB.FONT;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = 'rgba(30,8,60,0.85)'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color || '#fff'; ctx.fillText(s, x, y);
  }
  AB.text = text;

  function drawBondHelp(ctx, G) {
    var b = G.bond;
    if (b.phase === 'finale') { S.data.hints.bondHelp = true; S.write(); return; }
    ctx.save();
    ctx.fillStyle = 'rgba(25,8,55,0.8)';
    AB.roundRect(ctx, AB.W / 2 - 250, 84, 500, 52, 14); ctx.fill();
    text(ctx, 'Attune: press E or Space as each ring meets the circle', AB.W / 2, 101, 16, '#fff', '700');
    text(ctx, 'One slip is fine. Perfect timing makes a Radiant bond (2 uses).', AB.W / 2, 122, 13, '#e9d5ff', '600');
    ctx.restore();
  }

  function drawPause(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(15,5,35,0.6)'; ctx.fillRect(0, 0, AB.W, AB.H);
    text(ctx, 'Paused', AB.W / 2, 170, 44, '#f5d0fe', '800', 'center', 6);
    var lines = ['Move: Arrows / A D', 'Jump: Space / W / Z  (hold for height, Down+Jump drops through)',
      'Attune with spirits: E / X', 'Use cards: 1-5 or click  ·  Q uses the first card',
      'Enter: resume  ·  G: title  ·  M: mute'];
    lines.forEach(function (l, i) { text(ctx, l, AB.W / 2, 240 + i * 32, 17, '#fdf4ff', '600'); });
    ctx.restore();
  }

  function drawCodexRow(ctx, y, t) {
    var n = AB.SPIRIT_ORDER.length, gap = 92, x0 = AB.W / 2 - (n - 1) * gap / 2;
    AB.SPIRIT_ORDER.forEach(function (type, i) {
      var f = S.data.friends[type], x = x0 + i * gap;
      if (f) {
        AB.drawSpirit(ctx, { type: type, x: x, y: y, phase: i, near: 0 }, t, 0.62);
        text(ctx, AB.SPIRITS[type].name + (f.radiant ? ' ✦' : ''), x, y + 34, 12, f.radiant ? '#fef08a' : '#fdf4ff', '700', 'center', 3);
      } else {
        ctx.save(); ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#c4b5fd'; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        text(ctx, '?', x, y + 1, 16, '#2e1065', '800');
      }
    });
  }

  function drawTitle(ctx, t) {
    var camY = -400 - t * 0.35;
    AB.drawSky(ctx, camY, t, 0, 0.1);
    // hero island + character
    var pl = { kind: 'island', w: 300, x: 560, y: 380, seed: 4, tint: 'lilac' };
    var bob = Math.sin(t * 0.02) * 6;
    ctx.save(); ctx.translate(0, bob);
    var ic = AB.islandCanvas(pl);
    ctx.drawImage(ic.c, pl.x + ic.ox, pl.y + ic.oy, ic.w, ic.h);
    var hero = { x: 690, y: 380, facing: -1, sx: 1, sy: 1, anim: 'idle', vx: 0, vy: 0, onGround: true, lock: false, buffs: {} };
    AB.drawPlayer(ctx, hero, t, { scale: 1.35 });
    var friends = AB.SPIRIT_ORDER.filter(function (k) { return S.data.friends[k]; });
    if (!friends.length) friends = ['bloom'];
    friends.forEach(function (type, i) {
      var a = t * 0.012 + i * (Math.PI * 2 / friends.length);
      AB.drawSpirit(ctx, { type: type, x: 700 + Math.cos(a) * 150, y: 250 + Math.sin(a) * 40, phase: i, near: 0 }, t, 0.7 + Math.sin(a) * 0.12);
    });
    ctx.restore();
    // logo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6;
    ctx.drawImage(AB.glow('#e879f9'), 40, 40, 480, 200);
    ctx.restore();
    ctx.save();
    ctx.font = '900 76px ' + AB.FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var grd = ctx.createLinearGradient(0, 80, 0, 170);
    grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.5, '#f5d0fe'); grd.addColorStop(1, '#c084fc');
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(46,16,101,0.9)';
    ctx.strokeText('Aether', 70, 140); ctx.strokeText('Bonds', 120, 212);
    ctx.fillStyle = grd; ctx.fillText('Aether', 70, 140); ctx.fillText('Bonds', 120, 212);
    ctx.restore();
    text(ctx, 'Befriend crystal spirits. Ride their gifts to the summit.', 90, 250, 17, '#fdf4ff', '600', 'left', 4);
    // run picker
    var max = Math.min(S.data.run, AB.RUNS.length);
    var def = AB.runDef(game.pick);
    var runLabel = game.pick < AB.RUNS.length ? 'Run ' + (game.pick + 1) + ': ' + def.name : def.name;
    var pulse = 0.75 + 0.25 * Math.sin(t * 0.08);
    ctx.save();
    ctx.fillStyle = 'rgba(25,8,55,0.7)'; AB.roundRect(ctx, 80, 282, 380, 92, 16); ctx.fill();
    ctx.strokeStyle = AB.rgba('#f0abfc', pulse); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    text(ctx, (max > 0 ? '◀  ' : '') + runLabel + (max > 0 ? '  ▶' : ''), 270, 310, 19, '#fff', '800');
    ctx.globalAlpha = pulse;
    text(ctx, 'Press Space or click to begin', 270, 345, 16, '#fde68a', '700');
    ctx.globalAlpha = 1;
    text(ctx, 'G: asset gallery   ·   M: mute   ·   N: reset journey', 270, 392, 12, '#e9d5ff', '600', 'center', 3);
    var count = Object.keys(S.data.friends).length;
    text(ctx, 'Spirit friends ' + count + ' / 8', AB.W / 2, 440, 13, '#f5d0fe', '700', 'center', 3);
    drawCodexRow(ctx, 480, t);
    AB.fx.draw(ctx, true);
    for (var k = 0; k < AB.fx.toasts.length; k++) {
      var to = AB.fx.toasts[k];
      ctx.globalAlpha = Math.min(1, to.life / 20);
      text(ctx, to.text, AB.W / 2, 40 + k * 44, 22, to.color, '800', 'center', 5);
      if (to.sub) text(ctx, to.sub, AB.W / 2, 62 + k * 44, 13, '#fdf4ff', '600', 'center', 3);
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(AB.vignette(), 0, 0, AB.W, AB.H);
  }

  function drawSummary(ctx, t) {
    var s = game.summary;
    AB.drawSky(ctx, -3000 - t * 0.2, t, Math.min(4, s.runIndex), 0.9);
    ctx.save();
    ctx.fillStyle = 'rgba(20,6,48,0.78)'; AB.roundRect(ctx, 180, 50, 600, 440, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(240,171,252,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    var e = AB.ease.outBack(Math.min(1, t / 30));
    ctx.save(); ctx.translate(AB.W / 2, 100); ctx.scale(e, e);
    text(ctx, s.finale ? 'The Aether Crown sings!' : 'Summit reached!', 0, 0, 36, '#fde68a', '900', 'center', 6);
    ctx.restore();
    text(ctx, (s.runIndex < AB.RUNS.length ? 'Run ' + (s.runIndex + 1) + ' · ' : '') + s.name, AB.W / 2, 140, 17, '#f5d0fe', '700');
    var rows = [
      ['Time', Math.floor(s.secs / 60) + ':' + ('0' + (s.secs % 60)).slice(-2)],
      ['Altitude', s.height + ' m'], ['Spirits bonded', String(s.bonds)], ['Radiant bonds', String(s.radiant)],
      ['Motes gathered', String(s.motes)], ['Cards used', String(s.cards)], ['Gentle falls', String(s.falls)]
    ];
    rows.forEach(function (r, i) {
      var y = 180 + i * 28, a = AB.clamp((t - 10 - i * 5) / 12, 0, 1);
      ctx.globalAlpha = a;
      text(ctx, r[0], 330, y, 16, '#e9d5ff', '600', 'left');
      text(ctx, r[1], 630, y, 17, '#fff', '800', 'right');
      ctx.globalAlpha = 1;
    });
    if (s.newFriends.length) {
      text(ctx, 'New friends', AB.W / 2, 388, 14, '#fde68a', '800');
      s.newFriends.forEach(function (type, i) {
        var x = AB.W / 2 - (s.newFriends.length - 1) * 45 + i * 90;
        AB.drawSpirit(ctx, { type: type, x: x, y: 420, phase: i, near: 0 }, t, 0.55);
      });
    } else {
      text(ctx, 'Friends so far: ' + Object.keys(S.data.friends).length + ' / 8', AB.W / 2, 400, 15, '#f5d0fe', '700');
    }
    var next = Math.min(S.data.run, AB.RUNS.length), nd = AB.runDef(next);
    if (t > 40) {
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 0.08);
      var msg = s.finale ? 'Space: Free Ascent (new islands every time)' : 'Space: continue to ' + (next < AB.RUNS.length ? 'Run ' + (next + 1) + ' · ' : '') + nd.name;
      text(ctx, msg, AB.W / 2, 462, 16, '#fde68a', '800');
      ctx.globalAlpha = 1;
      text(ctx, 'Esc: title', AB.W / 2, 512, 12, '#e9d5ff', '600', 'center', 3);
    }
    AB.fx.draw(ctx, true);
  }
})();
