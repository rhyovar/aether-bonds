'use strict';
// Player physics. Pure simulation: reads an input snapshot, the world (G)
// and mutates the player. Emits events into G.events for audio/FX to pick up.
(function () {
  var P = AB.PHYS = {
    runMax: 3.9, accelG: 0.8, decelG: 0.9, accelA: 0.5, decelA: 0.1,
    jumpV: -10.9, airJumpV: -9.6, gUp: 0.40, gHang: 0.22, gDown: 0.64, fallMax: 11,
    coyote: 7, buffer: 8, cut: 0.5, halfW: 10, height: 64
  };

  AB.newPlayer = function (x, y) {
    return {
      x: x, y: y, vx: 0, vy: 0, facing: 1,
      onGround: false, ground: null, coyote: 0, buffer: 0, jumping: false,
      airJumpUsed: false, dropTimer: 0, lock: false,
      lastGroundY: y, safeX: x, safeY: y,
      dash: 0, dashDir: 1, dashUp: false,
      buffs: { glide: 0, twin: 0, hover: 0, bloom: 0, updraft: 0 },
      // animation
      sx: 1, sy: 1, runPhase: 0, anim: 'idle', animT: 0, landT: 0, airT: 0, bondPose: 0
    };
  };

  function emit(G, type, data) { G.events.push({ type: type, data: data || {} }); }
  AB.emit = emit;

  function overlapX(p, pl) {
    return p.x + P.halfW > pl.x && p.x - P.halfW < pl.x + pl.w;
  }

  AB.stepPlayer = function (G, p, inp) {
    var b = p.buffs;
    var wasGround = p.onGround;
    for (var k in b) if (b[k] > 0 && k !== 'bloom') b[k]--;

    // ride moving platforms
    if (p.onGround && p.ground && (p.ground.dx || p.ground.dy)) {
      p.x += p.ground.dx; p.y += p.ground.dy;
    }

    var dir = p.lock ? 0 : (inp.right ? 1 : 0) - (inp.left ? 1 : 0);

    // ---- dash (card) overrides normal control
    if (p.dash > 0) {
      p.dash--;
      p.vx = p.dashDir * 11.5;
      p.vy = p.dashUp ? -7.5 : 0;
      if (p.dash === 0) { p.vx = p.dashDir * 5; if (p.dashUp) p.vy = -5; }
    } else {
      var max = P.runMax;
      if (dir) {
        var acc = p.onGround ? P.accelG : P.accelA;
        // turning around is snappier
        if (AB.sign(p.vx) === -dir) acc *= 1.8;
        if (Math.abs(p.vx) > max && AB.sign(p.vx) === dir) p.vx = AB.approach(p.vx, dir * max, 0.12);
        else p.vx = AB.approach(p.vx, dir * max, acc);
        p.facing = dir;
      } else {
        p.vx = AB.approach(p.vx, 0, p.onGround ? P.decelG : P.decelA);
      }
    }

    // ---- jump buffer / coyote
    if (p.lock) p.buffer = 0;
    else if (inp.jumpPressed) p.buffer = P.buffer;
    else if (p.buffer > 0) p.buffer--;
    if (p.onGround) { p.coyote = P.coyote; p.airJumpUsed = false; }
    else if (p.coyote > 0) p.coyote--;
    if (p.dropTimer > 0) p.dropTimer--;

    if (p.buffer > 0 && p.coyote > 0 && p.dash === 0) {
      if (inp.down && p.onGround && p.ground && p.ground.drop !== false) {
        // drop through the one-way platform
        p.dropTimer = 12; p.onGround = false; p.ground = null; p.y += 2; p.buffer = 0; p.coyote = 0;
        emit(G, 'drop');
      } else {
        p.vy = P.jumpV; p.onGround = false; p.ground = null; p.jumping = true;
        p.buffer = 0; p.coyote = 0; p.sy = 1.22; p.sx = 0.84;
        emit(G, 'jump', { x: p.x, y: p.y });
      }
    } else if (p.buffer > 0 && !p.onGround && b.twin > 0 && !p.airJumpUsed && p.dash === 0) {
      p.vy = P.airJumpV; p.jumping = true; p.airJumpUsed = true; p.buffer = 0; p.sy = 1.25; p.sx = 0.82;
      emit(G, 'airjump', { x: p.x, y: p.y });
    }

    if (inp.jumpReleased && p.jumping && p.vy < -2) { p.vy *= P.cut; p.jumping = false; }
    if (p.vy >= 0) p.jumping = false;

    // ---- gravity
    var maxFall = P.fallMax;
    var g;
    if (p.dash > 0) g = 0;
    else if (p.vy < 0) g = (inp.jump && p.jumping) ? P.gUp : P.gDown;
    else g = P.gDown;
    if (inp.jump && p.jumping && Math.abs(p.vy) < 1.3) g = P.gHang;
    if (b.updraft > 0) g *= 0.35;
    if (b.glide > 0 && inp.jump && p.vy > 0) { g = 0.12; maxFall = 1.5; }
    if (b.hover > 0) { g = 0; p.vy = AB.approach(p.vy, -1.7, 0.5); }
    if (p.lock) { g = 0; p.vy *= 0.8; p.vx *= 0.8; }
    p.vy = Math.min(p.vy + g, maxFall);
    if (b.glide > 0 && inp.jump && p.vy > maxFall) p.vy = AB.approach(p.vy, maxFall, 0.8);

    // ---- wind columns (updrafts in the level)
    var inWind = false;
    for (var i = 0; i < G.winds.length; i++) {
      var w = G.winds[i];
      if (p.x > w.x && p.x < w.x + w.w && p.y > w.y && p.y - 30 < w.y + w.h) {
        inWind = true;
        p.vy = Math.max(p.vy - 1.05, -8.2);
        p.onGround = false; p.ground = null;
      }
    }
    if (inWind && !p.inWind) emit(G, 'wind');
    p.inWind = inWind;

    // ---- integrate
    var prevFeet = p.y;
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 18) { p.x = 18; if (p.vx < 0) p.vx = 0; }
    if (p.x > AB.WORLD_W - 18) { p.x = AB.WORLD_W - 18; if (p.vx > 0) p.vx = 0; }

    // ---- one-way platform landing
    p.onGround = false;
    var landed = null;
    if (p.vy >= 0 && p.dropTimer === 0) {
      for (var j = 0; j < G.platforms.length; j++) {
        var pl = G.platforms[j];
        if (!pl.active) continue;
        if (!overlapX(p, pl)) continue;
        var prevTop = pl.y - (pl.dy || 0);
        if (prevFeet <= prevTop + 0.5 && p.y >= pl.y) {
          if (!landed || pl.y < landed.y) landed = pl;
        }
      }
    }
    if (landed) {
      var impact = p.vy;
      p.y = landed.y; p.vy = 0; p.onGround = true; p.ground = landed; p.jumping = false;
      if (landed.kind !== 'bridge' && landed.kind !== 'moving' && landed.kind !== 'crumble') {
        p.safeX = AB.clamp(p.x, landed.x + 20, landed.x + landed.w - 20); p.safeY = landed.y;
      }
      p.lastGroundY = landed.y;
      if (!wasGround) {
        p.landT = 1; p.sy = AB.clamp(1 - impact * 0.035, 0.7, 1); p.sx = 2 - p.sy;
        emit(G, 'land', { x: p.x, y: p.y, impact: impact, platform: landed });
        // springs on this platform
        var sprung = false;
        for (var f = 0; f < G.springs.length; f++) {
          var s = G.springs[f];
          if (s.platform === landed && Math.abs(p.x - s.x) < 24) {
            p.vy = inp.jump ? -17 : -15.5; p.onGround = false; p.ground = null; p.jumping = false;
            s.squash = 1; sprung = true; emit(G, 'spring', { x: s.x, y: s.y });
          }
        }
        if (!sprung && b.bloom > 0 && impact > 1.5) {
          b.bloom--; p.vy = -15; p.onGround = false; p.ground = null;
          emit(G, 'bloom', { x: p.x, y: p.y, left: b.bloom });
        }
        if (landed.kind === 'crumble' && !landed.crumbling) { landed.crumbling = 1; emit(G, 'crumble', { platform: landed }); }
      }
    }

    // ---- animation state
    p.sx += (1 - p.sx) * 0.18; p.sy += (1 - p.sy) * 0.18;
    if (p.landT > 0) p.landT = Math.max(0, p.landT - 0.08);
    if (p.onGround) {
      p.airT = 0;
      if (Math.abs(p.vx) > 0.4) { p.anim = 'run'; p.runPhase += Math.abs(p.vx) * 0.085; }
      else p.anim = 'idle';
    } else {
      p.airT++;
      p.anim = p.dash > 0 ? 'dash' : (b.hover > 0 ? 'hover' : (p.vy < 0 ? 'rise' : 'fall'));
    }
    if (p.lock) p.anim = 'bond';
    p.animT++;
  };
})();
