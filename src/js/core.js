'use strict';
// Aether Bonds — core namespace, constants and small helpers.
// All game scripts share the global `AB` object so the build can concatenate
// them into one <script> (works from file:// with no modules or server).
var AB = (typeof AB !== 'undefined') ? AB : {};
(function () {
  AB.W = 960;             // logical screen width
  AB.H = 540;             // logical screen height
  AB.STEP = 1 / 60;       // fixed simulation step (seconds)
  AB.WORLD_W = 960;       // the tower is one screen wide
  AB.BPM = 100;
  AB.BEAT = 36;           // frames per beat at 100 BPM

  AB.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  AB.lerp = function (a, b, t) { return a + (b - a) * t; };
  AB.sign = function (v) { return v < 0 ? -1 : v > 0 ? 1 : 0; };
  AB.approach = function (v, target, amt) {
    return v < target ? Math.min(v + amt, target) : Math.max(v - amt, target);
  };
  AB.ease = {
    outCubic: function (t) { return 1 - Math.pow(1 - t, 3); },
    inCubic: function (t) { return t * t * t; },
    outBack: function (t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    inOut: function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    outElastic: function (t) {
      if (t === 0 || t === 1) return t;
      return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI) / 3) + 1;
    }
  };
  AB.deg = Math.PI / 180;

  // Small seeded RNG (mulberry32) so runs and tests are reproducible.
  AB.rng = function (seed) {
    var s = seed >>> 0;
    var r = function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.range = function (a, b) { return a + (b - a) * r(); };
    r.int = function (a, b) { return Math.floor(a + (b - a + 1) * r()); };
    r.pick = function (arr) { return arr[Math.floor(r() * arr.length)]; };
    r.chance = function (p) { return r() < p; };
    r.shuffle = function (arr) {
      for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
      return arr;
    };
    return r;
  };
  // Cosmetic randomness (particles etc.) — never used by the simulation.
  AB.fxr = AB.rng(12345);

  AB.rgba = function (hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  };
  AB.mixHex = function (h1, h2, t) {
    var a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
    var r = Math.round(AB.lerp((a >> 16) & 255, (b >> 16) & 255, t));
    var g = Math.round(AB.lerp((a >> 8) & 255, (b >> 8) & 255, t));
    var bl = Math.round(AB.lerp(a & 255, b & 255, t));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  };
  AB.metres = function (y) { return Math.max(0, Math.round(-y / 10)); };
})();
