// Reachability planner: simulates real jumps with the game's own physics to
// find which platforms can be reached from which. Used by the tests and by the
// autopilot that plays run 1 for screenshots.
'use strict';
const { inp } = require('./harness');

const HOLDS = [4, 8, 13, 20, 45];

// Simulate one attempt; returns the platform landed on (or null) and frames.
function tryJump(AB, G, from, startX, dir, runup, hold, walkOff) {
  const p = AB.newPlayer(startX, from.y);
  p.onGround = true; p.ground = from;
  if (runup) p.vx = dir * AB.PHYS.runMax;
  G.player = p; G.events = [];
  const script = [];
  for (let f = 0; f < 200; f++) {
    const i = inp({ left: dir < 0, right: dir > 0, jump: !walkOff && f < hold, jumpPressed: !walkOff && f === 0, jumpReleased: !walkOff && f === hold });
    script.push(i);
    const sprungBefore = G.events.length;
    AB.stepPlayer(G, p, i);
    const sprung = G.events.slice(sprungBefore).some(e => e.type === 'spring');
    if (f > 1 && p.onGround && !sprung) {
      if (p.ground !== from) return { to: p.ground, frames: f + 1, landX: p.x };
      if (f > 3) return null;
    }
    if (p.y > from.y + 500) return null;
  }
  return null;
}

// Build the reachability graph for a set of platforms (static snapshot).
function graph(AB, G, platforms) {
  const edges = new Map();
  for (const a of platforms) {
    const out = new Map();
    const xs = [];
    for (let x = a.x + 12; x <= a.x + a.w - 12; x += 24) xs.push(x);
    xs.push(a.x + a.w - 12);
    for (const x of xs) for (const dir of [-1, 0, 1]) for (const runup of [false, true]) {
      if (!dir && runup) continue;
      if (runup && (dir > 0 ? x - a.x : a.x + a.w - x) < 46) continue; // need room to build speed
      // an edge only counts if it also works from 5 px either side (humans aren't pixel-perfect)
      const robust = (r, hold, walkOff) => [-5, 5].every(d => {
        const sx = x + d; if (sx < a.x + 2 || sx > a.x + a.w - 2) return true;
        const q = tryJump(AB, G, a, sx, dir, runup, hold, walkOff); return q && q.to === r.to;
      });
      for (const hold of HOLDS) {
        const r = tryJump(AB, G, a, x, dir, runup, hold, false);
        if (r && !out.has(r.to) && robust(r, hold, false)) out.set(r.to, { x, dir, runup, hold, walkOff: false });
      }
      if (dir) {
        const r = tryJump(AB, G, a, x, dir, runup, 0, true);
        if (r && !out.has(r.to) && robust(r, 0, true)) out.set(r.to, { x, dir, runup, hold: 0, walkOff: true });
      }
    }
    edges.set(a, out);
  }
  return edges;
}

function bfs(edges, start) {
  const seen = new Map([[start, null]]);
  const q = [start];
  while (q.length) {
    const a = q.shift();
    for (const [b, how] of (edges.get(a) || new Map())) if (!seen.has(b)) { seen.set(b, { from: a, how }); q.push(b); }
  }
  return seen;
}

// Check a chunk: from a base platform spanning 330..630, can the top be reached?
function checkChunk(AB, chunk) {
  const G = { events: [], platforms: [], winds: [], springs: [], time: 0 };
  const base = { x: 330, y: 0, w: 300, kind: 'island', active: true, dx: 0, dy: 0 };
  G.platforms.push(base);
  let last = null;
  for (const it of chunk.items) {
    const t = it[0];
    if (t === 'i' || t === 'c' || t === 'k') { last = { x: it[1], y: it[2], w: it[3], kind: t, active: true, dx: 0, dy: 0 }; G.platforms.push(last); }
    else if (t === 'm') {
      // moving platforms: sample the two ends and the middle as if waiting for them
      for (const k of [0, 0.5, 1]) G.platforms.push({ x: it[1] + it[4] * k, y: it[2] + it[5] * k, w: it[3], kind: 'm', active: true, dx: 0, dy: 0, virt: true });
    }
    else if (t === 'f') G.springs.push({ x: it[1], y: last.y, platform: last, squash: 0 });
    else if (t === 'u') G.winds.push({ x: it[1], y: it[2], w: it[3], h: it[4] });
  }
  const top = G.platforms.filter(p => Math.abs(p.y + chunk.h) < 1 && !p.virt)[0];
  const edges = graph(AB, G, G.platforms);
  const seen = bfs(edges, base);
  const unreachable = G.platforms.filter(p => !seen.has(p) && !p.virt);
  return { ok: !!top && seen.has(top), top, unreachable, G, edges, seen, base };
}

module.exports = { tryJump, graph, bfs, checkChunk };
