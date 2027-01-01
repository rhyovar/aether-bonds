'use strict';
// Juice: particles, floating text, screen shake, flashes — and the bridge that
// turns simulation events into sound and effects.
(function () {
  var F = AB.fx = { parts: [], pops: [], trauma: 0, flash: 0, flashColor: '#ffffff', toasts: [], ghosts: [] };
  var R = AB.fxr;

  F.reset = function () { F.parts = []; F.pops = []; F.trauma = 0; F.flash = 0; F.toasts = []; F.ghosts = []; };

  F.spawn = function (o) {
    if (F.parts.length > 900) F.parts.shift();
    var p = {
      x: o.x, y: o.y, vx: o.vx || 0, vy: o.vy || 0, life: o.life || 40, max: o.life || 40,
      size: o.size || 3, color: o.color || '#ffffff', kind: o.kind || 'glow', g: o.g === undefined ? 0.05 : o.g,
      drag: o.drag === undefined ? 0.98 : o.drag, rot: o.rot || R() * 6.28, spin: o.spin || (R() - 0.5) * 0.2,
      grow: o.grow || 0, screen: !!o.screen
    };
    F.parts.push(p);
    return p;
  };
  F.burst = function (x, y, n, o) {
    for (var i = 0; i < n; i++) {
      var a = R() * Math.PI * 2, sp = (o.speed || 3) * (0.35 + R() * 0.8);
      F.spawn({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (o.up || 0), life: (o.life || 40) * (0.6 + R() * 0.6),
        size: (o.size || 3) * (0.6 + R() * 0.8), color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color,
        kind: o.kind, g: o.g, drag: o.drag });
    }
  };
  F.ring = function (x, y, color, r0, r1, life, width) {
    F.spawn({ x: x, y: y, kind: 'ring', color: color, size: r0, grow: (r1 - r0) / (life || 30), life: life || 30, g: 0, drag: 1, rot: width || 3 });
  };
  F.pop = function (x, y, text, color, size, life) {
    F.pops.push({ x: x, y: y, text: text, color: color || '#fff', size: size || 20, life: life || 60, max: life || 60 });
  };
  F.toast = function (text, sub, life, color) {
    F.toasts.push({ text: text, sub: sub || '', life: life || 180, max: life || 180, color: color || '#fdf4ff' });
  };
  F.shake = function (amt) { F.trauma = Math.min(1, F.trauma + amt); };

  F.update = function () {
    for (var i = F.parts.length - 1; i >= 0; i--) {
      var p = F.parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.rot += p.spin; p.size += p.grow;
      if (--p.life <= 0) F.parts.splice(i, 1);
    }
    for (var j = F.pops.length - 1; j >= 0; j--) { F.pops[j].life--; F.pops[j].y -= 0.5; if (F.pops[j].life <= 0) F.pops.splice(j, 1); }
    for (var k = F.toasts.length - 1; k >= 0; k--) { F.toasts[k].life--; if (F.toasts[k].life <= 0) F.toasts.splice(k, 1); }
    for (var g = F.ghosts.length - 1; g >= 0; g--) { F.ghosts[g].life--; if (F.ghosts[g].life <= 0) F.ghosts.splice(g, 1); }
    F.trauma = Math.max(0, F.trauma - 0.025);
    F.flash = Math.max(0, F.flash - 0.04);
  };

  F.shakeOffset = function (t) {
    var s = F.trauma * F.trauma * 14;
    return { x: Math.sin(t * 1.7 + 0.3) * s * Math.cos(t * 0.9), y: Math.cos(t * 2.3) * s * Math.sin(t * 1.3 + 1) };
  };

  // Draw world-space particles (ctx already in camera space).
  F.draw = function (ctx, screen) {
    ctx.save();
    for (var i = 0; i < F.parts.length; i++) {
      var p = F.parts[i];
      if (p.screen !== !!screen) continue;
      var a = p.life / p.max;
      if (p.kind === 'glow') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        var s = p.size * 4;
        ctx.drawImage(AB.glow(p.color), p.x - s, p.y - s, s * 2, s * 2);
      } else if (p.kind === 'petal') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = Math.min(1, a * 1.5);
        ctx.fillStyle = p.color;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.6, p.size * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (p.kind === 'star') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        AB.drawStar(ctx, p.x, p.y, p.size * (0.6 + a * 0.6), p.color, p.rot);
      } else if (p.kind === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color; ctx.lineWidth = p.rot * a + 0.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.1, p.size), 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'streak') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.8;
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); ctx.stroke();
      } else if (p.kind === 'dust') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = a * 0.6;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.4 - a * 0.5), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  };

  AB.drawStar = function (ctx, x, y, r, color, rot) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var rr = i % 2 === 0 ? r : r * 0.28, a = i * Math.PI / 4;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  F.drawPops = function (ctx) {
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < F.pops.length; i++) {
      var p = F.pops[i], t = 1 - p.life / p.max;
      var sc = t < 0.15 ? AB.ease.outBack(t / 0.15) : 1;
      ctx.globalAlpha = Math.min(1, p.life / 20);
      ctx.font = '800 ' + Math.round(p.size * sc) + 'px ' + AB.FONT;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,8,60,0.85)';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  };

  // ---------------------------------------------------------------- events
  var JUDGE = { perfect: ['Perfect!', '#fef08a'], good: ['Good', '#a5f3fc'], miss: ['Slip', '#c4b5fd'] };

  F.handle = function (G) {
    var A = AB.audio, p = G.player;
    for (var i = 0; i < G.events.length; i++) {
      var e = G.events[i], d = e.data;
      switch (e.type) {
        case 'jump':
          A.sfx('jump');
          F.burst(d.x, d.y, 7, { color: '#f5d0fe', kind: 'dust', speed: 1.8, up: -0.4, life: 22, size: 3, g: -0.02 });
          F.shake(0.05);
          break;
        case 'airjump':
          A.sfx('airjump');
          F.ring(d.x, d.y - 10, '#bef264', 6, 40, 20, 3);
          F.burst(d.x, d.y, 10, { color: ['#bef264', '#ecfccb'], kind: 'petal', speed: 2.5, life: 35, size: 3, g: 0.08 });
          break;
        case 'land':
          A.sfx('land', { impact: d.impact });
          if (d.impact > 3) {
            F.burst(d.x, d.y, Math.round(4 + d.impact), { color: '#ede9fe', kind: 'dust', speed: 1.5 + d.impact * 0.2, up: -0.6, life: 24, size: 3.2, g: 0.02 });
            F.shake(Math.min(0.25, d.impact * 0.015));
          }
          break;
        case 'spring':
          A.sfx('spring'); F.shake(0.15);
          F.burst(d.x, d.y - 10, 16, { color: ['#f9a8d4', '#fde68a', '#fbcfe8'], kind: 'petal', speed: 4, up: -2, life: 50, size: 3.5, g: 0.1 });
          F.ring(d.x, d.y - 6, '#f9a8d4', 8, 50, 22, 4);
          break;
        case 'bloom':
          A.sfx('bloom');
          F.burst(d.x, d.y, 14, { color: ['#f472b6', '#fbcfe8'], kind: 'petal', speed: 3.5, up: -1, life: 45, size: 3.5, g: 0.1 });
          F.pop(d.x, d.y - 80, 'Bloom ' + 'x' + d.left, '#fbcfe8', 16, 45);
          break;
        case 'mote':
          A.sfx('mote', { n: d.n });
          F.burst(d.x, d.y, 6, { color: '#fef9c3', kind: 'star', speed: 2.2, life: 26, size: 4, g: 0 });
          break;
        case 'resonance':
          A.sfx('resonance');
          F.pop(d.x, d.y - 100, 'Resonance!', '#fde68a', 22, 80);
          F.ring(d.x, d.y - 40, '#fde68a', 10, 120, 40, 4);
          break;
        case 'crumble': A.sfx('crumble'); break;
        case 'crumbled': {
          A.sfx('crumbled');
          var pl = d.platform;
          for (var k = 0; k < 18; k++) F.spawn({ x: pl.x + R() * pl.w, y: pl.y + R() * 20, vx: (R() - 0.5) * 2, vy: R() * 2, kind: 'dust', color: '#a78bfa', size: 4, life: 50, g: 0.2 });
          break;
        }
        case 'restored':
          F.burst(d.platform.x + d.platform.w / 2, d.platform.y, 10, { color: '#c4b5fd', kind: 'star', speed: 2, life: 30, size: 3, g: 0 });
          break;
        case 'wind': A.sfx('wind'); break;
        case 'drop': A.sfx('drop'); break;
        case 'card': {
          A.sfx('card', { type: d.type });
          var sd = AB.SPIRITS[d.type];
          F.shake(d.type === 'nova' ? 0.6 : 0.2);
          F.ring(d.x, d.y - 36, sd.color, 10, d.type === 'nova' ? 260 : 90, d.type === 'nova' ? 45 : 26, 5);
          F.burst(d.x, d.y - 30, d.type === 'nova' ? 70 : 24, { color: [sd.color, '#ffffff', sd.glow], kind: 'star', speed: d.type === 'nova' ? 9 : 5, life: 45, size: 4, g: 0 });
          F.pop(d.x, d.y - 96, sd.card + '!', sd.color, 22, 55);
          if (d.type === 'nova') { F.flash = 0.9; F.flashColor = '#fff7d6'; }
          if (d.type === 'updraft' || d.type === 'nova') {
            for (var w = 0; w < 14; w++) F.spawn({ x: d.x + (R() - 0.5) * 50, y: d.y + R() * 20, vx: 0, vy: -8 - R() * 6, kind: 'streak', color: sd.color, size: 2, life: 22, g: 0.2, drag: 0.96 });
          }
          break;
        }
        case 'cardGained': A.sfx('cardGained'); break;
        case 'cardLost': F.pop(p.x, p.y - 120, 'Hand full: oldest card released', '#e9d5ff', 14, 80); break;
        case 'bondStart':
          A.sfx('bondStart'); A.setDuck(0.15);
          F.ring(d.x, d.y, AB.SPIRITS[d.type].color, 20, 140, 30, 3);
          break;
        case 'bondTick':
          A.sfx('tick');
          F.pop(G.bond.spirit.x, G.bond.spirit.y - 80, d.n === 0 ? 'Ready…' : 'Now!', '#f5f3ff', 18, 30);
          break;
        case 'bondNote': {
          var jj = JUDGE[d.kind], col = AB.SPIRITS[G.bond.spirit.type].color;
          if (d.kind === 'miss') A.sfx('miss'); else A.sfx('note', { index: d.index, kind: d.kind });
          F.pop(d.x, d.y - 74, jj[0], jj[1], d.kind === 'perfect' ? 26 : 20, 40);
          if (d.kind !== 'miss') {
            F.ring(d.x, d.y, d.kind === 'perfect' ? '#fef08a' : col, 36, 90, 20, d.kind === 'perfect' ? 5 : 3);
            F.burst(d.x, d.y, d.kind === 'perfect' ? 22 : 12, { color: [col, '#ffffff', '#fef9c3'], kind: 'petal', speed: 4, life: 40, size: 3.2, g: 0.04 });
            F.shake(d.kind === 'perfect' ? 0.18 : 0.1);
            G.hitstop = Math.max(G.hitstop, d.kind === 'perfect' ? 3 : 1);
          } else {
            F.burst(d.x, d.y, 6, { color: '#a78bfa', kind: 'dust', speed: 1.5, life: 30, size: 3, g: 0.05 });
          }
          break;
        }
        case 'bondRetry':
          A.sfx('retry');
          F.pop(d.x, d.y - 90, 'Listen again…', '#e9d5ff', 20, 60);
          break;
        case 'bondSuccess': {
          var c2 = AB.SPIRITS[d.type].color;
          F.flash = 0.75; F.flashColor = '#fff7ff';
          F.shake(0.45);
          F.ring(d.x, d.y, c2, 30, 260, 40, 6);
          F.ring(d.x, d.y, '#ffffff', 20, 180, 30, 3);
          F.burst(d.x, d.y, 60, { color: [c2, '#ffffff', '#fef08a', AB.SPIRITS[d.type].glow], kind: 'petal', speed: 7, life: 70, size: 4, g: 0.06 });
          F.burst(d.x, d.y, 30, { color: c2, kind: 'star', speed: 5, life: 50, size: 5, g: 0 });
          var label = { radiant: 'Radiant Bond!', bright: 'Bonded!', gentle: 'Bonded' }[d.quality];
          F.pop(d.x, d.y - 110, label, d.quality === 'radiant' ? '#fef08a' : '#fdf4ff', d.quality === 'radiant' ? 34 : 28, 90);
          break;
        }
        case 'bonded': {
          A.sfx('bonded'); A.setDuck(1);
          var sd2 = AB.SPIRITS[d.type];
          var fresh = AB.save.befriend(d.type, d.quality === 'radiant');
          if (fresh) G.stats.newFriends.push(d.type);
          F.toast(sd2.name + ' joins you', (fresh ? 'New friend!  ' : '') + sd2.card + (d.charges > 1 ? '  x' + d.charges : '') + ' — ' + sd2.desc, 170, sd2.color);
          F.burst(p.x, p.y - 40, 30, { color: [sd2.color, '#ffffff'], kind: 'star', speed: 4, life: 40, size: 4, g: 0 });
          break;
        }
        case 'bondCancel': A.setDuck(1); break;
        case 'checkpoint':
          A.sfx('checkpoint');
          F.pop(d.x, d.y - 100, 'Lantern lit', '#fde68a', 18, 60);
          F.burst(d.x, d.y - 60, 20, { color: ['#fde68a', '#fff7ed'], kind: 'star', speed: 3, life: 40, size: 3, g: -0.02 });
          break;
        case 'respawn':
          A.sfx('respawn');
          F.flash = 0.5; F.flashColor = '#e9d5ff';
          F.toast('A breeze carries you back', d.lost ? 'Dropped ' + d.lost + ' motes' : '', 110, '#e9d5ff');
          F.burst(d.x, d.y - 30, 24, { color: ['#e9d5ff', '#ffffff'], kind: 'star', speed: 3, life: 40, size: 3, g: 0 });
          break;
        case 'summit':
          A.sfx('summit'); F.flash = 1; F.flashColor = '#fffbeb'; F.shake(0.5);
          F.burst(d.x, d.y - 60, 90, { color: ['#fde68a', '#ffffff', '#f9a8d4', '#a5f3fc'], kind: 'star', speed: 8, life: 90, size: 5, g: 0.02 });
          break;
      }
    }
    G.events.length = 0;
  };
})();
