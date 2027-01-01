'use strict';
// Procedural audio (Web Audio): a gentle generative score in D major
// pentatonic plus synthesized sound effects. Silent no-op where unavailable.
(function () {
  var A = AB.audio = { ctx: null, muted: false, musicOn: false, duck: 1 };
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  A.mtof = mtof;

  A.init = function () {
    if (A.ctx || AB.headless) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { A.ctx = new AC(); } catch (e) { return; }
    var c = A.ctx;
    A.master = c.createGain(); A.master.gain.value = A.muted ? 0 : 0.8;
    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4;
    A.master.connect(comp); comp.connect(c.destination);
    A.sfxBus = c.createGain(); A.sfxBus.gain.value = 0.9; A.sfxBus.connect(A.master);
    A.musicBus = c.createGain(); A.musicBus.gain.value = 0.55; A.musicBus.connect(A.master);
    A.arpBus = c.createGain(); A.arpBus.gain.value = 1; A.arpBus.connect(A.musicBus);
    // shared reverb + echo
    A.verb = c.createConvolver(); A.verb.buffer = impulse(c, 2.6);
    var verbGain = c.createGain(); verbGain.gain.value = 0.35;
    A.verb.connect(verbGain); verbGain.connect(A.master);
    A.echo = c.createDelay(1); A.echo.delayTime.value = 0.45;
    var fb = c.createGain(); fb.gain.value = 0.35;
    var echoOut = c.createGain(); echoOut.gain.value = 0.3;
    A.echo.connect(fb); fb.connect(A.echo); A.echo.connect(echoOut); echoOut.connect(A.master);
    A.noise = noiseBuffer(c);
  };

  function impulse(c, secs) {
    var len = Math.floor(c.sampleRate * secs), buf = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }
  function noiseBuffer(c) {
    var len = c.sampleRate, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  A.resume = function () { A.init(); if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); };
  A.setMuted = function (m) {
    A.muted = m;
    if (A.master) A.master.gain.setTargetAtTime(m ? 0 : 0.8, A.ctx.currentTime, 0.05);
  };

  // One enveloped oscillator voice.
  function tone(o) {
    var c = A.ctx; if (!c) return;
    var t = c.currentTime + (o.delay || 0);
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide || o.dur));
    if (o.detune) osc.detune.value = o.detune;
    var v = o.vol || 0.1, a = o.attack || 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + o.dur);
    var node = g;
    if (o.lp) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); f.connect(g); }
    else osc.connect(g);
    g.connect(o.bus || A.sfxBus);
    if (o.verb) { var s = c.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(A.verb); }
    if (o.echo) { var e = c.createGain(); e.gain.value = o.echo; g.connect(e); e.connect(A.echo); }
    osc.start(t); osc.stop(t + a + o.dur + 0.05);
    return node;
  }
  function noise(o) {
    var c = A.ctx; if (!c) return;
    var t = c.currentTime + (o.delay || 0);
    var src = c.createBufferSource(); src.buffer = A.noise;
    var f = c.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.1, t + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f); f.connect(g); g.connect(A.sfxBus);
    if (o.verb) { var s = c.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(A.verb); }
    src.start(t, Math.random() * 0.5); src.stop(t + o.dur + 0.05);
  }
  function bell(m, vol, delay, verb) {
    tone({ f: mtof(m), type: 'sine', vol: vol, dur: 1.2, delay: delay, verb: verb || 0.5, echo: 0.2 });
    tone({ f: mtof(m + 12), type: 'triangle', vol: vol * 0.25, dur: 0.5, delay: delay, verb: 0.3 });
  }
  var PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90];
  A.PENTA = PENTA;

  A.sfx = function (name, o) {
    if (!A.ctx || A.muted) return;
    o = o || {};
    switch (name) {
      case 'jump': tone({ f: 330, f2: 560, dur: 0.09, vol: 0.05, type: 'triangle' }); break;
      case 'airjump': tone({ f: 520, f2: 900, dur: 0.12, vol: 0.05, type: 'triangle', verb: 0.3 }); bell(86, 0.03, 0.02); break;
      case 'land': {
        var v = Math.min(0.12, 0.02 + (o.impact || 0) * 0.01);
        tone({ f: 140, f2: 60, dur: 0.09, vol: v, type: 'sine' });
        noise({ f: 700, f2: 200, dur: 0.08, vol: v * 0.5, filter: 'lowpass' });
        break;
      }
      case 'mote': bell(PENTA[Math.min(PENTA.length - 1, 4 + (o.n % 8))], 0.045, 0, 0.4); break;
      case 'spring':
        tone({ f: 180, f2: 720, dur: 0.22, vol: 0.08, type: 'sine', slide: 0.18 });
        tone({ f: 360, f2: 1100, dur: 0.18, vol: 0.03, type: 'triangle', delay: 0.02 }); break;
      case 'crumble': noise({ f: 300, f2: 120, dur: 0.5, vol: 0.06, filter: 'lowpass', q: 0.5 }); break;
      case 'crumbled': noise({ f: 900, f2: 200, dur: 0.35, vol: 0.05 }); break;
      case 'wind': noise({ f: 400, f2: 1600, dur: 0.6, vol: 0.05, q: 0.7, attack: 0.15 }); break;
      case 'card': {
        noise({ f: 300, f2: 3200, dur: 0.35, vol: 0.08, q: 0.8, verb: 0.3 });
        var root = { updraft: 74, twin: 76, glide: 71, bridge: 69, dash: 78, bloom: 81, hover: 74, nova: 86 }[o.type] || 74;
        [0, 4, 7].forEach(function (d, i) { tone({ f: mtof(root + d), type: 'triangle', vol: 0.035, dur: 0.4, delay: i * 0.04, verb: 0.4 }); });
        break;
      }
      case 'cardGained': [0, 2, 4].forEach(function (k, i) { bell(PENTA[5 + k], 0.04, i * 0.07); }); break;
      case 'bondStart': tone({ f: mtof(62), f2: mtof(74), dur: 0.5, vol: 0.05, type: 'sine', verb: 0.6 }); break;
      case 'tick':
        tone({ f: 1400, dur: 0.04, vol: 0.05, type: 'sine' });
        noise({ f: 5000, dur: 0.03, vol: 0.02, filter: 'highpass' }); break;
      case 'note': {
        var m = PENTA[5 + Math.min(o.index || 0, 7)];
        bell(m, o.kind === 'perfect' ? 0.09 : 0.065, 0, 0.6);
        if (o.kind === 'perfect') bell(m + 12, 0.03, 0.03, 0.6);
        break;
      }
      case 'miss': tone({ f: 233, f2: 196, dur: 0.25, vol: 0.05, type: 'sine' }); break;
      case 'bonded':
        [62, 66, 69, 74, 78, 81, 86].forEach(function (mm, i) { bell(mm, 0.05, i * 0.06, 0.7); });
        tone({ f: mtof(50), dur: 1.6, vol: 0.06, type: 'sine', attack: 0.05, verb: 0.5 }); break;
      case 'retry': tone({ f: mtof(69), f2: mtof(62), dur: 0.5, vol: 0.04, type: 'sine', verb: 0.5 }); break;
      case 'checkpoint': [74, 78, 81].forEach(function (mm, i) { bell(mm, 0.05, i * 0.12, 0.8); }); break;
      case 'respawn':
        noise({ f: 2000, f2: 300, dur: 0.6, vol: 0.05, q: 0.6 });
        bell(74, 0.04, 0.5); break;
      case 'summit':
        [62, 66, 69, 74, 78, 81, 86, 90].forEach(function (mm, i) { bell(mm, 0.06, i * 0.09, 0.9); });
        [50, 57, 62].forEach(function (mm) { tone({ f: mtof(mm), dur: 3, vol: 0.05, type: 'triangle', attack: 0.6, verb: 0.6, lp: 1200 }); });
        break;
      case 'resonance': [81, 86, 90].forEach(function (mm, i) { bell(mm, 0.05, i * 0.05); }); break;
      case 'ui': tone({ f: 880, dur: 0.06, vol: 0.04, type: 'triangle' }); break;
      case 'bloom': tone({ f: 300, f2: 900, dur: 0.2, vol: 0.06, type: 'sine' }); bell(81, 0.03, 0.05); break;
      case 'drop': tone({ f: 500, f2: 250, dur: 0.1, vol: 0.03, type: 'triangle' }); break;
    }
  };

  // ---------------------------------------------------------------- music
  // Dmaj9 – Bm9 – Gmaj9 – A6sus, 100 BPM, eighth-note arpeggio, soft pad.
  var CHORDS = [
    { root: 38, tones: [62, 66, 69, 73, 76] },
    { root: 35, tones: [62, 66, 69, 71, 74] },
    { root: 31, tones: [62, 66, 67, 71, 74] },
    { root: 33, tones: [61, 64, 66, 69, 71] }
  ];
  var ARP = [0, 2, 4, 2, 1, 3, 4, 3];
  var step = 0, nextTime = 0, timer = null;

  A.startMusic = function () {
    if (!A.ctx || A.musicOn) return;
    A.musicOn = true;
    nextTime = A.ctx.currentTime + 0.1;
    timer = setInterval(schedule, 40);
  };
  A.setDuck = function (d) {
    if (!A.ctx) return;
    A.arpBus.gain.setTargetAtTime(d, A.ctx.currentTime, 0.2);
  };

  function schedule() {
    var c = A.ctx;
    var eighth = 60 / AB.BPM / 2;
    while (nextTime < c.currentTime + 0.25) {
      var bar = Math.floor(step / 8), chord = CHORDS[bar % 4], i = step % 8;
      var delay = nextTime - c.currentTime;
      if (i === 0) {
        chord.tones.slice(0, 4).forEach(function (m, k) {
          tone({ f: mtof(m - 12), type: k % 2 ? 'triangle' : 'sine', vol: 0.022, attack: 0.5, dur: eighth * 8, delay: delay, bus: A.musicBus, lp: 1500, verb: 0.5, detune: (k - 1.5) * 6 });
        });
        tone({ f: mtof(chord.root + 12), type: 'sine', vol: 0.06, attack: 0.02, dur: eighth * 3.5, delay: delay, bus: A.musicBus });
      }
      if (i === 4) tone({ f: mtof(chord.root + 12), type: 'sine', vol: 0.04, attack: 0.02, dur: eighth * 3, delay: delay, bus: A.musicBus });
      var m2 = chord.tones[ARP[i]] + 12;
      tone({ f: mtof(m2), type: 'triangle', vol: 0.018, attack: 0.004, dur: eighth * 1.6, delay: delay, bus: A.arpBus, lp: 2600, echo: 0.4 });
      if (i === 6 && (bar % 2 === 1)) {
        var sp = PENTA[7 + ((bar * 3) % 5)];
        tone({ f: mtof(sp), type: 'sine', vol: 0.014, dur: 1.5, delay: delay, bus: A.arpBus, verb: 0.7, echo: 0.5 });
      }
      nextTime += eighth;
      step++;
    }
  }
})();
