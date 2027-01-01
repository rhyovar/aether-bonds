// Autopilot: plays a run with real inputs, planning jumps with the reach
// planner and bonding with spirits it passes (hitting every note on time).
'use strict';
const { inp } = require('./harness');
const { graph, bfs } = require('./reach');

function makeBot(AB, G, opts = {}) {
  const solid = G.platforms.filter(p => p.kind !== 'moving' && p.kind !== 'bridge');
  const planG = { events: [], platforms: solid, winds: G.winds, springs: G.springs, time: 0 };
  const saved = G.player;
  const edges = graph(AB, planG, solid);
  G.player = saved;
  const goal = solid.find(p => G.beacon && Math.abs(p.y - G.beacon.y) < 1 && G.beacon.x > p.x && G.beacon.x < p.x + p.w);
  let plan = null, step = 0, phase = 'walk', frame = 0, replans = 0;

  function replan() {
    const cur = G.player.ground;
    if (!cur) return;
    const seen = bfs(edges, cur);
    if (!seen.has(goal)) { plan = null; return; }
    const path = [];
    let n = goal;
    while (seen.get(n)) { const link = Object.assign({ to: n }, seen.get(n)); path.unshift(link); n = link.from; }
    plan = path; step = 0; phase = 'walk'; replans++;
  }

  function next() {
    const p = G.player;
    // bond with a spirit we are standing next to
    if (G.bond) {
      const b = G.bond;
      let press = false;
      if (b.phase === 'play') for (const n of b.notes) if (!n.judged && b.t + 1 === n.hit) press = true;
      return inp({ bondPressed: press });
    }
    if (opts.bond !== false && G.nearSpirit && p.onGround && !G.nearSpirit.bonded) return inp({ bondPressed: true });
    if (opts.bond !== false && p.onGround && phase === 'walk') {
      const gr = p.ground;
      const sp = G.spirits.find(s => !s.bonded && Math.abs(s.homeY - (gr.y - 46)) < 2 && s.x > gr.x && s.x < gr.x + gr.w);
      if (sp) { const dx = sp.x - 30 - p.x; return inp({ left: dx < -3, right: dx > 3 }); }
    }
    if (p.onGround && p.ground === goal) { const dx = G.beacon.x - p.x; return inp({ left: dx < -4, right: dx > 4 }); }
    if (p.onGround && (phase === 'walk' || phase === 'air') && (!plan || step >= plan.length || phase === 'air' || plan[step].from !== p.ground)) {
      if (phase === 'air' && plan && step < plan.length - 1 && plan[step + 1].from === p.ground) { step++; phase = 'walk'; }
      else replan();
    }
    if (!plan || step >= plan.length) return inp({});
    const e = plan[step], how = e.how;
    e.to = e.to || null;
    if (phase === 'walk') {
      if (!e.to.active || (e.to.kind === 'crumble' && e.to.crumbling > 0)) return inp({}); // wait for crumbled stones to return
      const target = how.runup ? how.x - how.dir * 44 : how.x;
      const dx = target - p.x;
      if (Math.abs(dx) > 2) return inp({ left: dx < 0, right: dx > 0 });
      if (Math.abs(p.vx) > 0.05 && !how.runup) return inp({});
      phase = how.runup ? 'runup' : 'go'; frame = 0;
    }
    if (phase === 'runup') {
      if ((how.x - p.x) * how.dir > 0) return inp({ left: how.dir < 0, right: how.dir > 0 });
      phase = 'go'; frame = 0;
    }
    if (phase === 'go') {
      const f = frame++;
      const i = inp({ left: how.dir < 0, right: how.dir > 0, jump: !how.walkOff && f < how.hold, jumpPressed: !how.walkOff && f === 0,
        jumpReleased: !how.walkOff && f === how.hold });
      if (f > 2 && p.onGround && !how.walkOff) phase = 'air';
      if (how.walkOff && p.onGround === false) phase = 'fall';
      return i;
    }
    if (phase === 'fall') { if (p.onGround) phase = 'air'; return inp({ left: how.dir < 0, right: how.dir > 0 }); }
    return inp({});
  }
  return { next, goal, get replans() { return replans; }, edges, get dbg() { return { phase, step, plan: plan && plan.length }; } };
}

module.exports = { makeBot };
