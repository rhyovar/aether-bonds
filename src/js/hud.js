'use strict';
// Screen-space interface: altitude, motes, resonance, the card hand, toasts.
(function () {
  var F = function (w, s) { return w + ' ' + s + 'px ' + AB.FONT; };
  AB.cardRects = [];

  // Vector icon for each card type, centred at (x, y), roughly `s` px.
  AB.drawCardIcon = function (ctx, type, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 24, s / 24);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = color || '#fff'; ctx.fillStyle = color || '#fff'; ctx.lineWidth = 2.6;
    var i;
    switch (type) {
      case 'updraft':
        for (i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-8, 6 - i * 7); ctx.lineTo(0, -2 - i * 7); ctx.lineTo(8, 6 - i * 7); ctx.stroke(); }
        break;
      case 'twin':
        for (i = -1; i <= 1; i += 2) {
          ctx.beginPath(); ctx.ellipse(i * 5, 0, 4.5, 10, i * 0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-3, -8); ctx.moveTo(5, 8); ctx.lineTo(3, -8); ctx.stroke();
        break;
      case 'glide':
        ctx.beginPath(); ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-4, -10, 0, 0); ctx.quadraticCurveTo(4, -10, 11, 2);
        ctx.quadraticCurveTo(4, -2, 0, 6); ctx.quadraticCurveTo(-4, -2, -11, 2); ctx.fill();
        break;
      case 'bridge':
        ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(11, -2); ctx.lineTo(8, 4); ctx.lineTo(3, 9); ctx.lineTo(-3, 5); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(-3, -11); ctx.lineTo(0, -6); ctx.stroke();
        break;
      case 'dash':
        ctx.beginPath(); ctx.moveTo(-2, -8); ctx.lineTo(8, 0); ctx.lineTo(-2, 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-4, -4); ctx.moveTo(-12, 0); ctx.lineTo(2, 0); ctx.moveTo(-11, 4); ctx.lineTo(-4, 4); ctx.stroke();
        break;
      case 'bloom':
        for (i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2 - Math.PI / 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 6, 5, 3.2, a, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
        break;
      case 'hover':
        ctx.beginPath(); ctx.arc(-5, 3, 5, 0, Math.PI * 2); ctx.arc(2, 0, 6.5, 0, Math.PI * 2); ctx.arc(8, 4, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-10, 3, 20, 5);
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -12); ctx.moveTo(-3, -9); ctx.lineTo(0, -12); ctx.lineTo(3, -9); ctx.stroke();
        break;
      case 'nova':
        AB.drawStar(ctx, 0, 0, 12, color || '#fff', 0);
        ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
        break;
    }
    ctx.restore();
  };

  AB.drawCard = function (ctx, type, x, y, w, h, opts) {
    opts = opts || {};
    var d = AB.SPIRITS[type];
    ctx.save();
    if (opts.glow) {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = opts.glow;
      ctx.drawImage(AB.glow(d.glow), x - w * 0.4, y - h * 0.3, w * 1.8, h * 1.6);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    var grd = ctx.createLinearGradient(x, y, x, y + h);
    grd.addColorStop(0, AB.mixHex(d.color, '#ffffff', 0.15)); grd.addColorStop(0.55, AB.mixHex(d.glow, '#3b0764', 0.35)); grd.addColorStop(1, '#2e1065');
    ctx.fillStyle = grd;
    AB.roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = opts.hot ? '#fff' : 'rgba(255,255,255,0.7)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    AB.roundRect(ctx, x + 4, y + 4, w - 8, h * 0.45, 7); ctx.fill();
    AB.drawCardIcon(ctx, type, x + w / 2, y + h * 0.38, w * 0.42, '#ffffff');
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var fs = Math.max(8, Math.round(w * 0.15));
    ctx.font = F('700', fs);
    while (fs > 8 && ctx.measureText(d.card).width > w - 8) { fs--; ctx.font = F('700', fs); }
    ctx.fillText(d.card, x + w / 2, y + h * 0.8);
    if (opts.key) {
      ctx.fillStyle = 'rgba(20,5,45,0.85)'; ctx.beginPath(); ctx.arc(x + 11, y + 11, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = F('800', 11); ctx.fillText(opts.key, x + 11, y + 11.5);
    }
    if (opts.charges > 1) {
      ctx.fillStyle = '#fef08a'; ctx.font = F('800', 12); ctx.textAlign = 'right';
      ctx.fillText('x' + opts.charges, x + w - 7, y + 12);
    }
    ctx.restore();
  };

  function worldToScreen(G, x, y) { return { x: x, y: y - G.cam.y }; }

  AB.drawHUD = function (ctx, G, t) {
    var p = G.player;
    ctx.save();
    // --- altitude panel
    ctx.fillStyle = 'rgba(25,8,55,0.55)';
    AB.roundRect(ctx, 12, 10, 210, 66, 12); ctx.fill();
    ctx.fillStyle = '#e9d5ff'; ctx.font = F('700', 11); ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    var label = G.sandbox ? 'ASSET GALLERY  ·  PLAYGROUND' : (G.runIndex < AB.RUNS.length ? 'RUN ' + (G.runIndex + 1) : 'FREE ASCENT') + '  ·  ' + G.run.name.toUpperCase();
    ctx.fillText(label, 24, 18);
    ctx.fillStyle = '#fff'; ctx.font = F('800', 26);
    ctx.fillText(AB.metres(p.y) + ' m', 24, 32);
    ctx.fillStyle = 'rgba(233,213,255,0.7)'; ctx.font = F('600', 11);
    ctx.fillText('summit ' + AB.metres(G.summitY) + ' m', 122, 44);
    var prog = AB.runProgress(G), bx = 24, by = 64, bw = 186;
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; AB.roundRect(ctx, bx, by, bw, 5, 2.5); ctx.fill();
    var grd = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grd.addColorStop(0, '#c084fc'); grd.addColorStop(1, '#fde68a');
    ctx.fillStyle = grd; AB.roundRect(ctx, bx, by, Math.max(5, bw * prog), 5, 2.5); ctx.fill();
    for (var i = 0; i < G.sections.length; i++) {
      var sp = AB.clamp(G.sections[i].y / G.summitY, 0, 1);
      ctx.fillStyle = prog >= sp ? '#fde68a' : 'rgba(255,255,255,0.6)';
      ctx.beginPath(); ctx.arc(bx + bw * sp, by + 2.5, 3.5, 0, Math.PI * 2); ctx.fill();
    }

    // --- motes + resonance
    var mx = AB.W - 150;
    ctx.fillStyle = 'rgba(25,8,55,0.55)';
    AB.roundRect(ctx, mx, 10, 138, 44, 12); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(AB.glow('#fde68a'), mx + 6, 14, 36, 36);
    ctx.globalCompositeOperation = 'source-over';
    AB.drawStar(ctx, mx + 24, 32, 9, '#fffbeb', t * 0.02);
    ctx.fillStyle = '#fff'; ctx.font = F('800', 20); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(String(G.motesRun), mx + 42, 33);
    var rc = { x: mx + 112, y: 32 }, frac = G.resonance / AB.RESONANCE_FULL;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(rc.x, rc.y, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fde68a';
    ctx.beginPath(); ctx.arc(rc.x, rc.y, 13, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
    AB.drawCardIcon(ctx, 'nova', rc.x, rc.y, 11, 'rgba(255,255,255,0.75)');
    if (AB.audio.muted) { ctx.fillStyle = 'rgba(233,213,255,0.8)'; ctx.font = F('600', 11); ctx.textAlign = 'right'; ctx.fillText('muted (M)', AB.W - 16, 64); }

    // --- buff timers
    var buffs = [], b = p.buffs;
    if (b.glide > 0) buffs.push(['glide', b.glide / 480]);
    if (b.twin > 0) buffs.push(['twin', b.twin / 600]);
    if (b.hover > 0) buffs.push(['hover', b.hover / 150]);
    if (b.bloom > 0) buffs.push(['bloom', b.bloom / 3]);
    var fx0 = AB.W / 2 - buffs.length * 36;
    buffs.forEach(function (bf, k) {
      var x = fx0 + k * 72, y = AB.H - 132, d = AB.SPIRITS[bf[0]];
      ctx.fillStyle = 'rgba(25,8,55,0.6)'; AB.roundRect(ctx, x, y, 66, 20, 10); ctx.fill();
      ctx.fillStyle = AB.rgba(d.color, 0.8); AB.roundRect(ctx, x, y, Math.max(12, 66 * bf[1]), 20, 10); ctx.fill();
      AB.drawCardIcon(ctx, bf[0], x + 11, y + 10, 12, '#fff');
      ctx.fillStyle = '#fff'; ctx.font = F('700', 10); ctx.textAlign = 'left';
      ctx.fillText(bf[0] === 'bloom' ? 'x' + b.bloom : d.card.split(' ')[0], x + 22, y + 10.5);
    });

    // --- hand
    var CW = 70, CH = 94, gap = 10, n = G.hand.length;
    var x0 = AB.W / 2 - (AB.HAND_MAX * (CW + gap) - gap) / 2;
    AB.cardRects = [];
    for (var s = 0; s < AB.HAND_MAX; s++) {
      var sx = x0 + s * (CW + gap), sy = AB.H - CH - 12;
      if (s >= n) {
        ctx.strokeStyle = 'rgba(233,213,255,0.18)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
        AB.roundRect(ctx, sx + 6, sy + 10, CW - 12, CH - 14, 9); ctx.stroke(); ctx.setLineDash([]);
        continue;
      }
      var c = G.hand[s];
      c.t = Math.min(1, c.t + 1 / 40);
      var e = AB.ease.outCubic(c.t), cx = sx, cy = sy, sc = 1;
      if (c.t < 1 && c.fromX !== undefined) {
        var from = worldToScreen(G, c.fromX, c.fromY);
        cx = AB.lerp(from.x - CW / 2, sx, e); cy = AB.lerp(from.y - CH / 2, sy, e) - Math.sin(e * Math.PI) * 90;
        sc = 0.4 + 0.6 * e;
      }
      var hot = AB.input.mouse.x > sx && AB.input.mouse.x < sx + CW && AB.input.mouse.y > sy && AB.input.mouse.y < sy + CH;
      var lift = hot ? -10 : 0;
      ctx.save();
      ctx.translate(cx + CW / 2, cy + CH / 2 + lift); ctx.scale(sc, sc);
      AB.drawCard(ctx, c.type, -CW / 2, -CH / 2, CW, CH, { key: String(s + 1), charges: c.charges, hot: hot, glow: c.t < 1 ? 0.8 : 0.25 + 0.1 * Math.sin(t * 0.08 + s) });
      ctx.restore();
      AB.cardRects.push({ x: sx, y: sy, w: CW, h: CH, i: s });
    }

    // --- hints
    var hint = AB.currentHint && AB.currentHint(G);
    if (hint) {
      ctx.font = F('700', 15); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var tw = ctx.measureText(hint).width + 32;
      var hy = G.hand.length ? AB.H - 160 : AB.H - 46;
      ctx.fillStyle = 'rgba(25,8,55,0.75)'; AB.roundRect(ctx, AB.W / 2 - tw / 2, hy, tw, 30, 15); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(hint, AB.W / 2, hy + 15);
    }

    // --- toasts
    for (var k = 0; k < AB.fx.toasts.length; k++) {
      var to = AB.fx.toasts[k], age = to.max - to.life;
      var a = Math.min(1, age / 15, to.life / 25);
      var yy = 118 + k * 64 - (1 - Math.min(1, age / 15)) * 14;
      ctx.globalAlpha = a;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = F('800', 30);
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(30,8,60,0.8)'; ctx.strokeText(to.text, AB.W / 2, yy);
      ctx.fillStyle = to.color; ctx.fillText(to.text, AB.W / 2, yy);
      if (to.sub) {
        ctx.font = F('600', 15);
        ctx.lineWidth = 4; ctx.strokeText(to.sub, AB.W / 2, yy + 27);
        ctx.fillStyle = '#fdf4ff'; ctx.fillText(to.sub, AB.W / 2, yy + 27);
      }
      ctx.globalAlpha = 1;
    }
    AB.fx.draw(ctx, true);
    if (AB.fx.flash > 0) {
      ctx.globalAlpha = AB.fx.flash * 0.7; ctx.fillStyle = AB.fx.flashColor; ctx.fillRect(0, 0, AB.W, AB.H); ctx.globalAlpha = 1;
    }
    ctx.restore();
  };
})();
