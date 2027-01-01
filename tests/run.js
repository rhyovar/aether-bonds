// Aether Bonds automated tests. Run: node tests/run.js  (or npm test)
'use strict';
const fs = require('fs');
const path = require('path');
const { load, inp, ROOT } = require('./harness');
const { checkChunk, tryJump } = require('./reach');
const { makeBot } = require('./bot');

const results = [];
function test(name, fn) {
  const t0 = Date.now();
  try { const info = fn(); results.push({ name, ok: true, info, ms: Date.now() - t0 }); }
  catch (e) { results.push({ name, ok: false, info: e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : String(e), ms: Date.now() - t0 }); }
}
function assert(c, msg) { if (!c) throw new Error(msg || 'assertion failed'); }

const L = load();
const AB = L.AB;

test('jump arc: max height 130-160 px, running reach >= 180 px', () => {
  const G = { events: [], platforms: [{ x: -2000, y: 0, w: 5000, active: true }], winds: [], springs: [] };
  const p = AB.newPlayer(0, 0); p.onGround = true; p.ground = G.platforms[0]; G.player = p;
  let top = 0;
  p.vx = AB.PHYS.runMax;
  for (let f = 0; f < 120; f++) { AB.stepPlayer(G, p, inp({ right: true, jump: true, jumpPressed: f === 0 })); top = Math.min(top, p.y); if (f > 3 && p.onGround) break; }
  assert(-top >= 130 && -top <= 160, 'height ' + -top);
  assert(p.x >= 180, 'reach ' + p.x);
  return 'height ' + (-top).toFixed(0) + ' px, reach ' + p.x.toFixed(0) + ' px';
});

test('short tap jumps lower than a held jump (variable height)', () => {
  function h(hold) {
    const G = { events: [], platforms: [{ x: -2000, y: 0, w: 5000, active: true }], winds: [], springs: [] };
    const p = AB.newPlayer(0, 0); p.onGround = true; p.ground = G.platforms[0]; let top = 0;
    for (let f = 0; f < 120; f++) { AB.stepPlayer(G, p, inp({ jump: f < hold, jumpPressed: f === 0, jumpReleased: f === hold })); top = Math.min(top, p.y); }
    return -top;
  }
  assert(h(3) < h(40) * 0.5, h(3) + ' vs ' + h(40));
  return 'tap ' + h(3).toFixed(0) + ' px vs hold ' + h(40).toFixed(0) + ' px';
});

test('coyote time: jump still works 5 frames after walking off a ledge', () => {
  const G = { events: [], platforms: [{ x: 0, y: 0, w: 100, active: true }], winds: [], springs: [] };
  const p = AB.newPlayer(95, 0); p.onGround = true; p.ground = G.platforms[0];
  let left = -1;
  for (let f = 0; f < 60; f++) {
    const jump = left >= 0 && f === left + 5;
    AB.stepPlayer(G, p, inp({ right: true, jump, jumpPressed: jump }));
    if (left < 0 && !p.onGround) left = f;
    if (jump) { assert(p.vy < -8, 'no coyote jump, vy ' + p.vy); return 'ok'; }
  }
  throw new Error('never left ledge');
});

test('every chunk is climbable without cards (simulated jumps)', () => {
  const bad = [];
  for (const c of AB.CHUNKS.concat([AB.SANCTUARY, AB.SUMMIT])) {
    const r = checkChunk(AB, c);
    if (!r.ok || r.unreachable.length) bad.push(c.id + (r.unreachable.length ? ' (unreachable ' + r.unreachable.length + ')' : ''));
  }
  assert(!bad.length, bad.join(', '));
  return (AB.CHUNKS.length + 2) + ' chunks, all platforms reachable';
});

test('chunks connect: each starts reachable from 330..630 and tops out over it', () => {
  for (const c of AB.CHUNKS) {
    const tops = c.items.filter(it => 'ick'.includes(it[0]) && Math.abs(it[2] + c.h) < 1);
    assert(tops.length === 1, c.id + ' needs one top platform');
    const t = tops[0];
    assert(t[1] < 630 && t[1] + t[3] > 330, c.id + ' top misses the centre band');
  }
  return 'ok';
});

test('runs build for all 5 authored runs + free ascent, with spirits and a beacon', () => {
  const info = [];
  for (let r = 0; r < 7; r++) {
    const G = AB.buildRun(r, 1234 + r);
    assert(G.beacon, 'beacon');
    assert(G.spirits.length >= G.run.tiers.length + 1, 'spirits ' + G.spirits.length);
    assert(G.lanterns.length === G.run.tiers.length + 1, 'lanterns');
    assert(G.platforms.every(p => p.x >= 0 && p.x + p.w <= AB.WORLD_W + 1), 'platform outside world');
    if (r === 4) assert(G.spirits.some(s => s.type === 'nova'), 'nova spirit in the finale');
    info.push(AB.metres(G.summitY) + 'm');
  }
  return 'summits ' + info.join(', ');
});

test('run 1 always opens with a spirit on the start island (trailer moment)', () => {
  for (let s = 0; s < 5; s++) {
    const G = AB.buildRun(0, s);
    const sp = G.spirits[0];
    assert(sp.type === 'updraft' && Math.abs(sp.y - (0 - 46)) < 1, 'start spirit');
    assert(Math.abs(sp.x - G.player.x) < 300, 'close to the start');
  }
  return 'ok';
});

function bondTest(pressOffsets) {
  const G = AB.buildRun(0, 5);
  const s = G.spirits[0];
  G.player.x = s.x - 30;
  AB.stepWorld(G, inp({}));
  AB.stepWorld(G, inp({ bondPressed: true }));
  assert(G.bond, 'bond did not start');
  let guard = 0;
  while (G.bond && guard++ < 2000) {
    const b = G.bond;
    let press = false;
    if (b.phase === 'play') b.notes.forEach((n, i) => { if (!n.judged && pressOffsets && b.t + 1 === n.hit + (pressOffsets[i % pressOffsets.length])) press = true; });
    AB.stepWorld(G, inp({ bondPressed: press }));
    if (b.attempts > 3) break;
  }
  return { G, s };
}

test('attunement: perfect timing gives a Radiant bond and a 2-use card', () => {
  const { G, s } = bondTest([0]);
  assert(s.bonded, 'not bonded');
  assert(G.hand.length === 1 && G.hand[0].charges === 2, 'card ' + JSON.stringify(G.hand));
  assert(G.stats.radiant === 1, 'radiant');
  assert(!G.player.lock, 'player still locked');
  return 'radiant, ' + G.hand[0].type + ' x2';
});

test('attunement: slightly off timing still bonds (Good window)', () => {
  const { G, s } = bondTest([8, -8, 7]);
  assert(s.bonded && G.hand[0].charges === 1 && G.stats.radiant === 0, 'expected plain bond');
  return 'bonded (not radiant)';
});

test('attunement: no presses → spirit sings again (no failure), wider window', () => {
  const G = AB.buildRun(0, 5);
  G.player.x = G.spirits[0].x - 30;
  AB.stepWorld(G, inp({})); AB.stepWorld(G, inp({ bondPressed: true }));
  let retried = false;
  for (let f = 0; f < 600 && G.bond; f++) {
    AB.stepWorld(G, inp({}));
    if (G.bond && G.bond.attempts === 2) { retried = true; break; }
  }
  assert(retried && G.bond.widen > 1, 'no retry');
  assert(!G.spirits[0].bonded, 'should not bond');
  return 'retry with window x' + G.bond.widen.toFixed(2);
});

test('attunement: mashing the button does not win', () => {
  const G = AB.buildRun(0, 5);
  G.player.x = G.spirits[0].x - 30;
  AB.stepWorld(G, inp({})); AB.stepWorld(G, inp({ bondPressed: true }));
  for (let f = 0; f < 400 && G.bond && G.bond.attempts === 1; f++) AB.stepWorld(G, inp({ bondPressed: f % 3 === 0 }));
  assert(!G.spirits[0].bonded || G.stats.radiant === 0, 'mashing produced a radiant bond');
  return 'ok';
});

test('attunement can be cancelled with Esc', () => {
  const G = AB.buildRun(0, 5);
  G.player.x = G.spirits[0].x - 30;
  AB.stepWorld(G, inp({})); AB.stepWorld(G, inp({ bondPressed: true }));
  AB.stepWorld(G, inp({ cancelPressed: true }));
  assert(!G.bond && !G.player.lock, 'still bonding');
  return 'ok';
});

function cardRun(type, setup) {
  const G = AB.buildRun(0, 9);
  const p = G.player;
  AB.stepWorld(G, inp({}));
  AB.addCard(G, type, 1);
  if (setup) setup(G, p);
  const y0 = p.y;
  AB.stepWorld(G, inp({ card: 0 }));
  let top = p.y;
  for (let f = 0; f < 90; f++) { AB.stepWorld(G, inp({ jump: true })); top = Math.min(top, p.y); }
  return { G, p, gain: y0 - top };
}

test('cards: Updraft lifts > 150 px, Nova > 280 px and pulls motes', () => {
  const u = cardRun('updraft'), n = cardRun('nova');
  assert(u.gain > 150, 'updraft ' + u.gain);
  assert(n.gain > 280, 'nova ' + n.gain);
  assert(n.G.motes.some(m => m.magnet), 'no magnet');
  assert(u.G.hand.length === 0, 'card not consumed');
  return 'updraft ' + u.gain.toFixed(0) + ' px, nova ' + n.gain.toFixed(0) + ' px';
});

test('cards: Crystal Step makes a platform you can stand on, which fades away', () => {
  const G = AB.buildRun(0, 9); const p = G.player;
  AB.stepWorld(G, inp({}));
  AB.addCard(G, 'bridge', 1);
  AB.stepWorld(G, inp({ card: 0 }));
  const br = G.platforms.find(q => q.kind === 'bridge');
  assert(br && br.y < p.y, 'bridge above/ahead');
  for (let f = 0; f < 700; f++) AB.stepWorld(G, inp({}));
  assert(!G.platforms.some(q => q.kind === 'bridge'), 'bridge never faded');
  return 'ok';
});

test('cards: Twin Leap allows one air jump per airtime; Glide slows falls; Dash moves > 100 px', () => {
  const G = AB.buildRun(0, 9); const p = G.player;
  AB.stepWorld(G, inp({})); AB.addCard(G, 'twin', 1); AB.stepWorld(G, inp({ card: 0 }));
  AB.stepWorld(G, inp({ jump: true, jumpPressed: true }));
  for (let f = 0; f < 20; f++) AB.stepWorld(G, inp({ jump: true }));
  AB.stepWorld(G, inp({ jumpReleased: true }));
  AB.stepWorld(G, inp({ jump: true, jumpPressed: true }));
  assert(p.airJumpUsed && p.vy < -5, 'no air jump');
  const G2 = AB.buildRun(0, 9); const p2 = G2.player;
  AB.stepWorld(G2, inp({})); AB.addCard(G2, 'glide', 1); AB.stepWorld(G2, inp({ card: 0 }));
  p2.y -= 400; p2.onGround = false; p2.ground = null; p2.lastGroundY = p2.y;
  for (let f = 0; f < 40; f++) AB.stepWorld(G2, inp({ jump: true }));
  assert(p2.vy <= 1.6, 'glide fall ' + p2.vy);
  const G3 = AB.buildRun(0, 9); const p3 = G3.player;
  AB.stepWorld(G3, inp({})); AB.addCard(G3, 'dash', 1); const x0 = p3.x; AB.stepWorld(G3, inp({ card: 0 }));
  for (let f = 0; f < 14; f++) AB.stepWorld(G3, inp({}));
  assert(Math.abs(p3.x - x0) > 100, 'dash ' + (p3.x - x0));
  return 'ok';
});

test('cards: Bloom bounces 3 landings, Hover rises, hand caps at 5', () => {
  const G = AB.buildRun(0, 9); const p = G.player;
  AB.stepWorld(G, inp({})); AB.addCard(G, 'bloom', 1); AB.stepWorld(G, inp({ card: 0 }));
  let blooms = 0;
  for (let f = 0; f < 400; f++) { AB.stepWorld(G, inp({})); blooms += G.events.filter(e => e.type === 'bloom').length; G.events.length = 0; if (f === 0) { p.vy = -6; p.onGround = false; p.ground = null; } }
  assert(blooms === 3, 'blooms ' + blooms);
  const G2 = AB.buildRun(0, 9); const p2 = G2.player;
  AB.stepWorld(G2, inp({})); AB.addCard(G2, 'hover', 1); const y0 = p2.y; AB.stepWorld(G2, inp({ card: 0 }));
  for (let f = 0; f < 100; f++) AB.stepWorld(G2, inp({}));
  assert(p2.y < y0 - 80, 'hover ' + (y0 - p2.y));
  for (let i = 0; i < 7; i++) AB.addCard(G2, 'updraft', 1);
  assert(G2.hand.length === 5, 'hand ' + G2.hand.length);
  return 'ok';
});

test('springs launch you ~190 px; wind columns lift you; crumbling stones fall and return', () => {
  const G = AB.buildRun(1, 3);
  const s = G.springs[0];
  assert(s, 'run 2 should have springs with this seed');
  const p = G.player;
  p.x = s.x; p.y = s.y - 60; p.vy = 0; p.onGround = false; p.ground = null; p.lastGroundY = s.y;
  let top = p.y, sprung = false;
  for (let f = 0; f < 120; f++) { AB.stepWorld(G, inp({})); if (G.events.some(e => e.type === 'spring')) sprung = true; G.events.length = 0; top = Math.min(top, p.y); }
  assert(sprung && s.y - top > 170, 'spring height ' + (s.y - top));
  const W = { events: [], platforms: [], winds: [{ x: 0, y: -600, w: 100, h: 600 }], springs: [] };
  const q = AB.newPlayer(50, 0);
  for (let f = 0; f < 60; f++) AB.stepPlayer(W, q, inp({}));
  assert(q.y < -300, 'wind lift ' + q.y);
  const cr = { x: 0, y: 0, w: 100, kind: 'crumble', active: true, alpha: 1, crumbling: 1, respawn: 0 };
  const C = { events: [], platforms: [cr], winds: [], springs: [], motes: [], spirits: [], lanterns: [], time: 0, player: AB.newPlayer(50, -500), state: 'play', stats: { frames: 0, falls: 0 }, cam: { y: 0, zoom: 1, fx: 0, fy: 0 }, summitY: -1000, hand: [], maxHeight: 0, checkpoint: { x: 50, y: -500 } };
  C.player.lastGroundY = -500;
  let fell = false, back = false;
  for (let f = 0; f < 300; f++) { AB.stepWorld(C, inp({})); if (!cr.active) fell = true; if (fell && cr.active) back = true; C.player.y = -500; C.player.vy = 0; }
  assert(fell && back, 'crumble cycle');
  return 'spring ' + (s.y - top).toFixed(0) + ' px';
});

test('falling far returns you to the last lit lantern (no death), costs up to 3 motes', () => {
  const G = AB.buildRun(0, 2); const p = G.player;
  G.motesRun = 5;
  p.x = 30; p.y = -40; p.onGround = false; p.ground = null;
  let resp = false;
  for (let f = 0; f < 300 && !resp; f++) { AB.stepWorld(G, inp({ left: true })); resp = G.events.some(e => e.type === 'respawn'); G.events.length = 0; }
  assert(resp && G.motesRun === 2 && Math.abs(p.y - G.checkpoint.y) < 20, 'respawn');
  return 'ok';
});

test('deterministic: same seed + inputs → same run state', () => {
  function play(seed) {
    const G = AB.buildRun(2, seed);
    for (let f = 0; f < 600; f++) AB.stepWorld(G, inp({ right: f % 200 < 100, left: f % 200 >= 100, jump: f % 40 < 20, jumpPressed: f % 40 === 0 }));
    return JSON.stringify([G.player.x.toFixed(3), G.player.y.toFixed(3), G.motesRun, G.platforms.length]);
  }
  assert(play(77) === play(77), 'nondeterministic');
  return 'ok';
});

test('autopilot climbs runs 1-2 to the summit with real inputs, bonding on the way', () => {
  const info = [];
  for (const [run, seed] of [[0, 11], [0, 12], [0, 13], [1, 21], [1, 22]]) {
    // the planner can't time moving platforms, so those chunks are left out here (their reachability is checked above)
    const G = AB.buildRun(run, seed, { chunkFilter: c => !c.items.some(it => it[0] === 'm') });
    const bot = makeBot(AB, G);
    assert(bot.goal, 'no goal platform');
    let f = 0;
    for (; f < 60 * 60 * 6 && G.state === 'play'; f++) { AB.stepWorld(G, bot.next()); G.events.length = 0; }
    assert(G.state === 'ending', 'run ' + (run + 1) + ' seed ' + seed + ' stuck at ' + AB.metres(G.player.y) + 'm after ' + f + ' frames, falls ' + G.stats.falls);
    assert(G.stats.bonds >= 1, 'no bonds');
    info.push('run ' + (run + 1) + '/seed ' + seed + ': ' + (f / 60).toFixed(0) + 's, ' + G.stats.bonds + ' bonds, ' + G.stats.falls + ' falls');
  }
  return info.join('; ');
});

// -------- rendering (needs @napi-rs/canvas)
let canRender = true;
try { require.resolve('@napi-rs/canvas', { paths: [ROOT, '/home/claude/tools'] }); } catch (e) { canRender = false; }
if (canRender) {
  const { setup } = require('./shoot');
  test('renders every scene without errors (title, play, bond, summary, gallery, playground)', () => {
    const h = setup();
    const A = h.AB;
    A.save.reset();
    h.step(10, {});
    const G = A.startRun(0, 11);
    h.step(60, (i) => ({ right: i < 40 }));
    h.step(1, { bondPressed: true });
    h.step(200, {});
    for (let r = 1; r < 6; r++) { A.startRun(r, r); h.step(30, { right: true }); }
    A.startRun(0, 11);
    const g = A.game.G; g.player.x = g.beacon.x - 60; g.player.y = g.beacon.y; g.player.lastGroundY = g.player.y;
    h.step(300, {});
    assert(A.game.scene === 'summary', 'summary scene, got ' + A.game.scene);
    A.game.scene = 'gallery'; A.gallery.open(0);
    for (let p = 0; p < 6; p++) { A.gallery.page = p; h.step(5, {}); }
    A.gallery.enterPlayground(); h.step(60, { right: true });
    // pixel sanity: the frame is not blank
    const d = h.g.getImageData(0, 0, 200, 200).data;
    let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
    assert(sum > 1000, 'blank frame');
    return 'ok';
  });
  test('save data persists friends and run progress', () => {
    const h = setup();
    const A = h.AB;
    A.save.reset();
    const G = A.startRun(0, 11);
    G.player.x = G.beacon.x - 60; G.player.y = G.beacon.y; G.player.lastGroundY = G.player.y;
    A.save.befriend('updraft', true);
    h.step(300, {});
    const raw = JSON.parse(h.ctx.localStorage.getItem('aetherbonds.save.v2'));
    assert(raw.run === 1 && raw.friends.updraft && raw.friends.updraft.radiant, JSON.stringify(raw));
    return 'ok';
  });
}

test('built index.html is self-contained and parses', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert(!/src=["'](?!data:)/.test(html.replace(/<script>[\s\S]*?<\/script>/g, '')), 'external src reference');
  const vm = require('vm');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  scripts.forEach(s => new vm.Script(s));
  return Math.round(html.length / 1024) + ' KB, ' + scripts.length + ' scripts';
});

let pass = 0;
for (const r of results) {
  console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.info ? '  — ' + r.info : '') + '  (' + r.ms + ' ms)');
  if (r.ok) pass++;
}
console.log('\n' + pass + '/' + results.length + ' passed' + (canRender ? '' : ' (render tests skipped: @napi-rs/canvas not installed)'));
process.exit(pass === results.length ? 0 : 1);
