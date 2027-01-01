// Loads the game's scripts into a Node VM context, with light browser stubs.
// Logic tests need no canvas; render tests pass { canvas: true } and use
// @napi-rs/canvas (dev dependency) to draw real frames.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const ORDER = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'order.json'), 'utf8'));

function makeStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m };
}

function load(opts = {}) {
  const ctx = {
    console, Math, Date, JSON, setTimeout, clearTimeout, performance: { now: () => Date.now() },
    localStorage: makeStorage(),
  };
  ctx.window = ctx;
  ctx.AB = { headless: true };
  if (opts.canvas) {
    const napi = require(require.resolve('@napi-rs/canvas', { paths: [ROOT, '/home/claude/tools'] }));
    ctx.AB.createCanvas = (w, h) => napi.createCanvas(w, h);
    ctx.AB.loadImageSync = name => {
      const buf = fs.readFileSync(path.join(ROOT, 'art', name + '.webp'));
      const img = new napi.Image();
      img.src = buf;
      return img;
    };
    ctx.AB.MANIFEST = JSON.parse(fs.readFileSync(path.join(ROOT, 'art', 'manifest.json'), 'utf8'));
    ctx.napi = napi;
  }
  vm.createContext(ctx);
  const files = opts.files || ORDER.filter(f => opts.canvas || !ORDER_RENDER_ONLY.includes(f));
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'js', f), 'utf8');
    vm.runInContext(src, ctx, { filename: f });
  }
  return ctx;
}
const ORDER_RENDER_ONLY = ['assets.js', 'audio.js', 'input.js', 'fx.js', 'render.js', 'hud.js', 'scenes.js', 'gallery.js', 'main.js'];

// A blank input snapshot.
function inp(o = {}) {
  return Object.assign({ left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, jumpReleased: false,
    bond: false, bondPressed: false, cancelPressed: false, card: -1 }, o);
}

module.exports = { load, inp, ROOT };
