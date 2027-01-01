'use strict';
// Builds a run from chunks and steps the world simulation.
(function () {
  function mirrorItem(it) {
    var t = it[0], W = AB.WORLD_W, o = it.slice();
    if (t === 'i' || t === 'c' || t === 'k') o[1] = W - it[1] - it[3];
    else if (t === 'm') { o[1] = W - it[1] - it[3]; o[4] = -it[4]; }
    else if (t === 'f') o[1] = W - it[1];
    else if (t === 'u') o[1] = W - it[1] - it[3];
    else if (t === 'o') { o[1] = W - it[1]; o[4] = -it[4]; }
    else if (t === 's' || t === 'lantern' || t === 'beacon') o[1] = W - it[1];
    return o;
  }

  function addChunk(G, chunk, baseY, mirror, spiritFill) {
    var lastIsland = null;
    var tint = G.run.tint;
    for (var n = 0; n < chunk.items.length; n++) {
      var it = mirror ? mirrorItem(chunk.items[n]) : chunk.items[n];
      var t = it[0];
      if (t === 'i' || t === 'c' || t === 'k' || t === 'm') {
        var kind = { i: 'island', c: 'cloud', k: 'crumble', m: 'moving' }[t];
        var pl = {
          x: it[1], y: baseY + it[2], w: it[3], kind: kind, active: true, alpha: 1, tint: tint,
          seed: G.platforms.length * 7919 + (G.seed % 1000), dx: 0, dy: 0, crumbling: 0, respawn: 0, chunk: chunk.id
        };
        if (kind === 'moving') {
          pl.bx = pl.x; pl.by = pl.y; pl.mdx = it[4]; pl.mdy = it[5]; pl.period = it[6]; pl.phase = G.rng() * 0;
        }
        G.platforms.push(pl);
        lastIsland = pl;
      } else if (t === 'f') {
        G.springs.push({ x: it[1], y: lastIsland.y, platform: lastIsland, squash: 0 });
      } else if (t === 'u') {
        G.winds.push({ x: it[1], y: baseY + it[2], w: it[3], h: it[4] });
      } else if (t === 'o') {
        for (var k = 0; k < it[3]; k++) {
          G.motes.push({ x: it[1] + it[4] * k, y: baseY + it[2] + it[5] * k, taken: false, magnet: false, phase: G.motes.length * 0.7 });
        }
      } else if (t === 's') {
        var type = spiritFill(chunk.id);
        if (type) G.spirits.push(makeSpirit(G, type, it[1], baseY + it[2]));
      } else if (t === 'lantern') {
        G.lanterns.push({ x: it[1], y: baseY + it[2], lit: false, litT: 0 });
      } else if (t === 'beacon') {
        G.beacon = { x: it[1], y: baseY + it[2], reached: false, t: 0 };
      }
    }
  }

  function makeSpirit(G, type, x, surfaceY) {
    return { type: type, x: x, y: surfaceY - 46, homeY: surfaceY - 46, bonded: false, phase: G.spirits.length * 1.3,
      gone: 0, near: 0 };
  }

  AB.addChunk = addChunk;

  AB.runDef = function (index) {
    return index < AB.RUNS.length ? AB.RUNS[index] : AB.FREE_RUN;
  };

  // Build the level for run `index` (0-based). Deterministic for a seed.
  AB.buildRun = function (index, seed, opts) {
    opts = opts || {};
    var run = AB.runDef(index);
    var rng = AB.rng(seed);
    var G = {
      runIndex: index, run: run, seed: seed, rng: rng, time: 0,
      platforms: [], springs: [], winds: [], motes: [], spirits: [], lanterns: [], beacon: null,
      events: [], hand: [], bond: null, hitstop: 0, state: 'play',
      motesRun: 0, resonance: 0, sections: [],
      stats: { bonds: 0, radiant: 0, motes: 0, falls: 0, frames: 0, cards: 0, newFriends: [] },
      cam: { y: -AB.H * 0.78, zoom: 1, fx: 0, fy: 0 }, maxHeight: 0
    };
    var pool = run.pool.slice();
    var poolBag = [];
    function nextType() {
      if (!poolBag.length) poolBag = rng.shuffle(pool.slice());
      return poolBag.pop();
    }
    // start island
    var startType = index === 0 ? 'updraft' : nextType();
    addChunk(G, AB.START, 0, false, function () { return startType; });
    var y = 0;
    var used = {};
    var sections = run.tiers;
    for (var s = 0; s < sections.length; s++) {
      var tiers = sections[s];
      for (var c = 0; c < tiers.length; c++) {
        var chunk = pickChunk(tiers[c], used, rng, opts.chunkFilter);
        used[chunk.id] = true;
        addChunk(G, chunk, y, rng.chance(0.5), function () { return rng.chance(0.45) ? nextType() : null; });
        y -= chunk.h;
      }
      var last = s === sections.length - 1;
      var sanctType = (last && run.finale) ? run.finale : nextType();
      addChunk(G, AB.SANCTUARY, y, rng.chance(0.5), function () { return sanctType; });
      y -= AB.SANCTUARY.h;
      G.sections.push({ y: y + AB.SANCTUARY.h - 130 });
    }
    addChunk(G, AB.SUMMIT, y, false, function () { return null; });
    y -= AB.SUMMIT.h;
    G.summitY = G.beacon.y;
    var start = G.platforms[0];
    G.player = AB.newPlayer(start.x + 120, 0);
    G.player.onGround = true; G.player.ground = start;
    G.checkpoint = { x: G.player.x, y: 0 };
    G.lanterns[0].lit = true;
    return G;
  };

  function pickChunk(tier, used, rng, filter) {
    var best = null;
    for (var d = 0; d <= 4 && !best; d++) {
      var cands = AB.CHUNKS.filter(function (c) {
        return Math.abs(c.tier - tier) === d && !used[c.id] && (!filter || filter(c));
      });
      // prefer the lower tier when equally far
      cands.sort(function (a, b) { return a.tier - b.tier; });
      if (cands.length) {
        var lower = cands.filter(function (c) { return c.tier <= tier; });
        best = rng.pick(lower.length ? lower : cands);
      }
    }
    if (!best) best = rng.pick(AB.CHUNKS.filter(function (c) { return c.tier <= tier + 1; }));
    return best;
  }

  AB.nearestSpirit = function (G, p) {
    var best = null, bd = 64;
    for (var i = 0; i < G.spirits.length; i++) {
      var s = G.spirits[i];
      if (s.bonded) continue;
      var d = Math.hypot(p.x - s.x, (p.y - 34) - s.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };

  function stepPlatforms(G) {
    for (var i = 0; i < G.platforms.length; i++) {
      var pl = G.platforms[i];
      if (pl.kind === 'moving') {
        var k = 0.5 - 0.5 * Math.cos(2 * Math.PI * G.time / pl.period);
        var nx = pl.bx + pl.mdx * k, ny = pl.by + pl.mdy * k;
        pl.dx = nx - pl.x; pl.dy = ny - pl.y; pl.x = nx; pl.y = ny;
      } else if (pl.kind === 'crumble') {
        if (pl.crumbling > 0 && pl.active) {
          pl.crumbling++;
          if (pl.crumbling > 42) { pl.active = false; pl.respawn = 200; AB.emit(G, 'crumbled', { platform: pl }); }
        } else if (!pl.active) {
          pl.respawn--;
          pl.alpha = 0;
          if (pl.respawn <= 0) { pl.active = true; pl.crumbling = 0; pl.alpha = 0; AB.emit(G, 'restored', { platform: pl }); }
        }
        if (pl.active && pl.alpha < 1) pl.alpha = Math.min(1, pl.alpha + 0.05);
      } else if (pl.kind === 'bridge') {
        pl.life--;
        pl.alpha = Math.min(1, pl.life / 60, (540 - pl.life) / 10 + 0.2);
        if (pl.life <= 0) pl.dead = true;
      }
    }
    for (var j = G.platforms.length - 1; j >= 0; j--) {
      if (G.platforms[j].dead) {
        if (G.player.ground === G.platforms[j]) { G.player.ground = null; G.player.onGround = false; }
        G.platforms.splice(j, 1);
      }
    }
    for (var s = 0; s < G.springs.length; s++) if (G.springs[s].squash > 0) G.springs[s].squash = Math.max(0, G.springs[s].squash - 0.06);
  }

  AB.respawn = function (G) {
    var p = G.player;
    G.stats.falls++;
    var lost = Math.min(3, G.motesRun);
    G.motesRun -= lost;
    p.x = G.checkpoint.x; p.y = G.checkpoint.y; p.vx = 0; p.vy = 0;
    p.onGround = false; p.ground = null; p.dash = 0; p.lastGroundY = p.y;
    for (var k in p.buffs) p.buffs[k] = 0;
    AB.emit(G, 'respawn', { x: p.x, y: p.y, lost: lost });
  };

  AB.stepWorld = function (G, inp) {
    if (G.state !== 'play') return;
    if (G.hitstop > 0) { G.hitstop--; return; }
    G.time++; G.stats.frames++;
    var p = G.player;
    stepPlatforms(G);

    if (G.bond) {
      AB.stepBond(G, inp);
    } else {
      if (inp.card >= 0) AB.useCard(G, inp.card, inp);
      var near = AB.nearestSpirit(G, p);
      G.nearSpirit = near;
      if (near && inp.bondPressed && p.dash === 0) AB.startBond(G, near);
    }
    AB.stepPlayer(G, p, G.bond ? {} : inp);

    // motes
    for (var i = 0; i < G.motes.length; i++) {
      var m = G.motes[i];
      if (m.taken) continue;
      if (m.magnet) {
        var dx = p.x - m.x, dy = (p.y - 30) - m.y, d = Math.hypot(dx, dy) || 1;
        var sp = Math.min(d, 14);
        m.x += dx / d * sp; m.y += dy / d * sp;
      }
      if (Math.abs(p.x - m.x) < 22 && Math.abs((p.y - 30) - m.y) < 36) {
        m.taken = true; G.motesRun++; G.stats.motes++; G.resonance++;
        AB.emit(G, 'mote', { x: m.x, y: m.y, n: G.motesRun });
        if (G.resonance >= AB.RESONANCE_FULL) {
          G.resonance = 0;
          var t = AB.resonanceCardType(G);
          AB.addCard(G, t, 1, m.x, m.y);
          AB.emit(G, 'resonance', { type: t, x: p.x, y: p.y });
        }
      }
    }
    // spirits idle motion
    for (var s = 0; s < G.spirits.length; s++) {
      var sp2 = G.spirits[s];
      if (sp2.bonded) { sp2.gone = Math.min(1, sp2.gone + 0.03); continue; }
      var dd = Math.hypot(p.x - sp2.x, p.y - 34 - sp2.y);
      sp2.near = AB.approach(sp2.near, dd < 120 ? 1 : 0, 0.05);
    }
    // lanterns = checkpoints
    for (var l = 0; l < G.lanterns.length; l++) {
      var ln = G.lanterns[l];
      if (!ln.lit && Math.abs(p.x - ln.x) < 60 && Math.abs(p.y - ln.y) < 30 && p.onGround) {
        ln.lit = true; G.checkpoint = { x: ln.x + 30, y: ln.y };
        AB.emit(G, 'checkpoint', { x: ln.x, y: ln.y });
      }
      if (ln.lit) ln.litT++;
    }
    // summit beacon
    if (G.beacon && !G.beacon.reached && Math.abs(p.x - G.beacon.x) < 70 && Math.abs(p.y - G.beacon.y) < 40 && p.onGround) {
      G.beacon.reached = true;
      AB.emit(G, 'summit', { x: G.beacon.x, y: G.beacon.y });
      G.state = 'ending'; G.endT = 0;
    }
    // falling: drift back to the last lantern
    if (!G.bond && p.y > p.lastGroundY + 640) AB.respawn(G);

    G.maxHeight = Math.max(G.maxHeight, AB.metres(p.y));
    AB.stepCamera(G);
  };

  AB.stepCamera = function (G) {
    var p = G.player, cam = G.cam;
    var target = p.y - AB.H * 0.62;
    if (p.vy > 6) target = p.y - AB.H * 0.5;
    target = Math.min(target, -AB.H * 0.78);
    var k = target > cam.y ? 0.12 : 0.09;
    cam.y += (target - cam.y) * k;
    var zt = 1, fx = p.x, fy = p.y - 40;
    if (G.bond) {
      zt = 1.22; fx = (G.bond.spirit.x + p.x) / 2; fy = (G.bond.spirit.y + p.y - 40) / 2;
    }
    cam.zoom += (zt - cam.zoom) * 0.1;
    cam.fx += (fx - cam.fx) * 0.2; cam.fy += (fy - cam.fy) * 0.2;
  };

  AB.runProgress = function (G) {
    return AB.clamp(G.player.y / G.summitY, 0, 1);
  };
})();
