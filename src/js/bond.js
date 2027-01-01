'use strict';
// Attunement: the rhythm mini-game that bonds you with a spirit.
// Rings close in on the spirit on the beat; press Bond (E / X / Space) as
// each ring meets the circle. One slip is forgiven; more and the spirit sings
// its song again (with wider timing) — there is no failure state.
(function () {
  var INTRO = 26;          // frames of zoom-in before the count-in
  var LEAD = 2;            // count-in beats
  var APPROACH = 1.5;      // beats a ring is visible before its hit
  AB.BOND_WINDOW = { perfect: 5, good: 11, stray: 20 };

  function schedule(bond) {
    var beat = AB.BEAT;
    var start = bond.t + INTRO + LEAD * beat;
    bond.notes = bond.pattern.map(function (b, i) {
      return { hit: Math.round(start + b * beat), judged: null, i: i, flash: 0 };
    });
    bond.ticks = [];
    for (var k = 0; k < LEAD; k++) bond.ticks.push(Math.round(bond.t + INTRO + k * beat));
    bond.end = bond.notes[bond.notes.length - 1].hit + AB.BOND_WINDOW.good * bond.widen + 2;
  }

  AB.startBond = function (G, spirit) {
    var p = G.player;
    p.lock = true; p.dash = 0;
    p.facing = spirit.x >= p.x ? 1 : -1;
    var def = AB.SPIRITS[spirit.type];
    var bond = {
      spirit: spirit, def: def, t: 0, phase: 'play', pattern: def.beats.slice(),
      widen: 1, attempts: 1, perfect: 0, good: 0, miss: 0, combo: 0, lastJudge: null, judgeT: 0, resultT: 0
    };
    schedule(bond);
    G.bond = bond;
    AB.emit(G, 'bondStart', { x: spirit.x, y: spirit.y, type: spirit.type });
  };

  function judge(G, bond, note, kind) {
    note.judged = kind; note.flash = 1;
    bond.lastJudge = kind; bond.judgeT = 0;
    if (kind === 'miss') { bond.miss++; bond.combo = 0; }
    else { bond[kind]++; bond.combo++; }
    AB.emit(G, 'bondNote', { kind: kind, index: note.i, of: bond.notes.length, x: bond.spirit.x, y: bond.spirit.y, combo: bond.combo });
  }

  AB.stepBond = function (G, inp) {
    var bond = G.bond, W = AB.BOND_WINDOW;
    bond.t++; bond.judgeT++;
    var p = G.player;
    if (inp.cancelPressed && bond.phase === 'play') {
      p.lock = false; G.bond = null;
      AB.emit(G, 'bondCancel', {});
      return;
    }
    if (bond.phase === 'play') {
      for (var k = 0; k < bond.ticks.length; k++) if (bond.ticks[k] === bond.t) AB.emit(G, 'bondTick', { n: k });
      var pressed = inp.bondPressed || inp.jumpPressed;
      if (pressed) {
        var best = null, bd = 1e9;
        for (var i = 0; i < bond.notes.length; i++) {
          var n = bond.notes[i];
          if (n.judged) continue;
          var d = Math.abs(bond.t - n.hit);
          if (d < bd) { bd = d; best = n; }
        }
        if (best) {
          if (bd <= W.perfect * bond.widen) judge(G, bond, best, 'perfect');
          else if (bd <= W.good * bond.widen) judge(G, bond, best, 'good');
          else if (bd <= W.stray * bond.widen) judge(G, bond, best, 'miss');
          // presses far from any ring are ignored
        }
      }
      for (var j = 0; j < bond.notes.length; j++) {
        var nn = bond.notes[j];
        if (!nn.judged && bond.t > nn.hit + W.good * bond.widen) judge(G, bond, nn, 'miss');
      }
      var done = bond.notes.every(function (x) { return x.judged; });
      if (done) {
        var total = bond.notes.length;
        var missNow = bond.notes.filter(function (x) { return x.judged === 'miss'; }).length;
        if (missNow <= 1) {
          var perfNow = bond.notes.filter(function (x) { return x.judged === 'perfect'; }).length;
          bond.quality = (missNow === 0 && perfNow === total) ? 'radiant' : (missNow === 0 ? 'bright' : 'gentle');
          bond.phase = 'finale'; bond.resultT = 0;
          AB.emit(G, 'bondSuccess', { quality: bond.quality, x: bond.spirit.x, y: bond.spirit.y, type: bond.spirit.type });
          G.hitstop = 5;
        } else {
          bond.phase = 'retry'; bond.resultT = 0;
          AB.emit(G, 'bondRetry', { x: bond.spirit.x, y: bond.spirit.y });
        }
      }
    } else if (bond.phase === 'retry') {
      bond.resultT++;
      if (bond.resultT > 50) {
        bond.attempts++; bond.widen = Math.min(1.9, bond.widen * 1.3);
        bond.phase = 'play';
        bond.t = 0;
        schedule(bond);
        // skip the long zoom-in on retries
        bond.notes.forEach(function (n) { n.hit -= INTRO - 6; });
        bond.ticks = bond.ticks.map(function (t) { return t - (INTRO - 6); });
        bond.end -= INTRO - 6;
      }
    } else if (bond.phase === 'finale') {
      bond.resultT++;
      if (bond.resultT === 34) {
        var s = bond.spirit;
        s.bonded = true;
        var charges = bond.quality === 'radiant' ? 2 : 1;
        AB.addCard(G, s.type, charges, s.x, s.y);
        G.stats.bonds++;
        if (bond.quality === 'radiant') G.stats.radiant++;
        AB.emit(G, 'bonded', { type: s.type, quality: bond.quality, x: s.x, y: s.y, charges: charges });
      }
      if (bond.resultT > 52) { p.lock = false; G.bond = null; }
    }
  };

  // Ring radius for drawing: 1 = far, 0 = on the target circle.
  AB.noteApproach = function (bond, note) {
    var span = APPROACH * AB.BEAT;
    return (note.hit - bond.t) / span;
  };
})();
