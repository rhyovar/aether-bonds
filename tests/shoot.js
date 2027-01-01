// Renders real frames of the game headlessly (via @napi-rs/canvas) and saves
// PNG screenshots. Usage: node tests/shoot.js [outDir]
'use strict';
const fs = require('fs');
const path = require('path');
const { load, inp } = require('./harness');

function setup() {
  const ctx = load({ canvas: true });
  const AB = ctx.AB;
  AB.loadAssets(() => {});
  const canvas = AB.createCanvas(AB.W * 2, AB.H * 2);
  const g = canvas.getContext('2d');
  function frame() { g.setTransform(2, 0, 0, 2, 0, 0); AB.draw(g); }
  function save(dir, name) { frame(); fs.writeFileSync(path.join(dir, name + '.png'), canvas.toBuffer('image/png')); }
  function step(n, input) { for (let i = 0; i < n; i++) { AB.update(inp(typeof input === 'function' ? input(i) : input)); frame(); } }
  return { ctx, AB, canvas, g, frame, save, step };
}

module.exports = { setup };

if (require.main === module) {
  const out = process.argv[2] || path.join(__dirname, '..', 'shots');
  fs.mkdirSync(out, { recursive: true });
  const h = setup();
  const { AB } = h;
  h.step(30, {});
  h.save(out, '01_title');
  AB.startRun(0, 11);
  h.step(50, {});
  h.save(out, '02_run1_start');
  console.log('saved to', out);
}

// Full screenshot suite used by the test run and the project-files delivery.
function suite(out) {
  fs.mkdirSync(out, { recursive: true });
  const h = setup();
  const { AB } = h;
  AB.save.reset();
  h.step(40, {});
  h.save(out, '01_title');
  const G = AB.startRun(0, 11);
  h.step(40, {});
  h.save(out, '02_run1_start');
  // walk to the spirit
  let i = 0;
  while (!G.nearSpirit && i++ < 300) h.step(1, { right: true });
  h.step(8, {});
  h.save(out, '03_spirit_prompt');
  h.step(1, { bondPressed: true });
  // play the rhythm perfectly, but grab a frame mid-song
  let shot = false;
  for (let f = 0; f < 400 && G.bond; f++) {
    const b = G.bond;
    let press = false;
    if (b.phase === 'play') for (const n of b.notes) if (!n.judged && b.t + 1 === n.hit) press = true;
    h.step(1, { bondPressed: press });
    if (!shot && b.phase === 'play' && b.notes.filter(n => n.judged).length === 1 && AB.noteApproach(b, b.notes[1]) < 0.45) { h.save(out, '04_attune_rings'); shot = true; }
    if (b.phase === 'finale' && b.resultT === 6) h.save(out, '05_radiant_bond');
  }
  h.step(20, {});
  h.save(out, '06_card_in_hand');
  h.step(1, { card: 0 });
  h.step(14, {});
  h.save(out, '07_updraft');
  h.step(60, {});
  // mid-run: teleport up a few chunks to show later content
  const mid = G.platforms.filter(p => p.kind !== 'bridge').sort((a, b) => a.y - b.y)[Math.floor(G.platforms.length / 2)];
  G.player.x = mid.x + mid.w / 2; G.player.y = mid.y; G.player.vy = 0; G.player.lastGroundY = mid.y;
  h.step(50, {});
  h.save(out, '08_mid_climb');
  // later runs for variety
  for (const r of [1, 2, 3, 4]) {
    const G2 = AB.startRun(r, 100 + r);
    const pick = G2.platforms.filter(p => p.kind === (r === 1 ? 'crumble' : r === 2 ? 'moving' : 'island')).sort((a, b) => a.y - b.y)[2] || G2.platforms[5];
    G2.player.x = pick.x + pick.w / 2; G2.player.y = pick.y; G2.player.lastGroundY = pick.y; G2.cam.y = pick.y - AB.H * 0.62;
    h.step(90, {});
    h.save(out, '09_run' + (r + 1));
  }
  // summit + summary
  const G3 = AB.startRun(0, 11);
  G3.player.x = G3.beacon.x - 100; G3.player.y = G3.beacon.y; G3.player.lastGroundY = G3.beacon.y; G3.cam.y = G3.beacon.y - AB.H * 0.62;
  h.step(20, { right: true });
  h.step(60, {});
  h.save(out, '10_summit');
  h.step(200, {});
  h.save(out, '11_summary');
  // gallery
  AB.game.scene = 'gallery'; AB.gallery.open(0);
  for (let p = 0; p < 6; p++) { AB.gallery.page = p; h.step(20, {}); h.save(out, '12_gallery_' + p); }
  AB.gallery.enterPlayground();
  h.step(60, { right: true });
  h.save(out, '13_playground');
  return out;
}
module.exports.suite = suite;
if (require.main === module && process.argv[3] === 'suite') console.log('suite', suite(process.argv[2]));
