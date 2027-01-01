'use strict';
// Keyboard, mouse and gamepad → one input snapshot per simulation step.
(function () {
  var held = {}, pressed = {}, released = {};
  var I = AB.input = { clicks: [], mouse: { x: 0, y: 0 }, lastDevice: 'keys' };
  var MAP = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
    jump: ['Space', 'KeyZ', 'KeyW', 'ArrowUp', 'KeyK'], bond: ['KeyE', 'KeyX', 'KeyJ'],
    cancel: ['Escape', 'Backspace'], confirm: ['Enter', 'Space', 'NumpadEnter'], pause: ['KeyP', 'Escape'],
    mute: ['KeyM'], gallery: ['KeyG'], reset: ['KeyN'], quickCard: ['KeyQ', 'KeyC']
  };
  var CARD_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'];
  var PREVENT = { Space: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Backspace: 1 };

  I.attach = function (target, canvas) {
    target.addEventListener('keydown', function (e) {
      if (PREVENT[e.code]) e.preventDefault();
      if (!held[e.code]) pressed[e.code] = true;
      held[e.code] = true; I.lastDevice = 'keys';
      AB.audio.resume();
    });
    target.addEventListener('keyup', function (e) { held[e.code] = false; released[e.code] = true; });
    target.addEventListener('blur', function () { held = {}; });
    canvas.addEventListener('pointerdown', function (e) {
      var r = canvas.getBoundingClientRect();
      I.clicks.push({ x: (e.clientX - r.left) / r.width * AB.W, y: (e.clientY - r.top) / r.height * AB.H });
      AB.audio.resume();
    });
    canvas.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      I.mouse.x = (e.clientX - r.left) / r.width * AB.W; I.mouse.y = (e.clientY - r.top) / r.height * AB.H;
    });
  };

  function any(list, set) { for (var i = 0; i < list.length; i++) if (set[list[i]]) return true; return false; }

  var padPrev = {};
  function pad() {
    var out = {};
    var gps = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
    for (var i = 0; i < gps.length; i++) {
      var gp = gps[i];
      if (!gp) continue;
      var b = function (n) { return gp.buttons[n] && gp.buttons[n].pressed; };
      var ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      out.left = out.left || ax < -0.35 || b(14); out.right = out.right || ax > 0.35 || b(15);
      out.up = out.up || ay < -0.5 || b(12); out.down = out.down || ay > 0.5 || b(13);
      out.jump = out.jump || b(0); out.bond = out.bond || b(2); out.cancel = out.cancel || b(1);
      out.card0 = out.card0 || b(3); out.card1 = out.card1 || b(5); out.card2 = out.card2 || b(4);
      out.pause = out.pause || b(9);
    }
    var edge = {};
    for (var k in out) { edge[k] = out[k] && !padPrev[k]; if (out[k]) I.lastDevice = 'pad'; }
    padPrev = out;
    return { held: out, edge: edge };
  }

  // Snapshot for one simulation step; clears the edge-triggered flags.
  I.snapshot = function () {
    var gp = pad();
    var s = {
      left: any(MAP.left, held) || !!gp.held.left, right: any(MAP.right, held) || !!gp.held.right,
      up: any(MAP.up, held) || !!gp.held.up, down: any(MAP.down, held) || !!gp.held.down,
      jump: any(MAP.jump, held) || !!gp.held.jump,
      jumpPressed: any(MAP.jump, pressed) || !!gp.edge.jump,
      jumpReleased: any(MAP.jump, released) && !any(MAP.jump, held),
      bond: any(MAP.bond, held) || !!gp.held.bond,
      bondPressed: any(MAP.bond, pressed) || !!gp.edge.bond,
      cancelPressed: any(MAP.cancel, pressed) || !!gp.edge.cancel,
      confirmPressed: any(MAP.confirm, pressed) || !!gp.edge.jump,
      pausePressed: any(MAP.pause, pressed) || !!gp.edge.pause,
      mutePressed: any(MAP.mute, pressed), galleryPressed: any(MAP.gallery, pressed), resetPressed: any(MAP.reset, pressed),
      leftPressed: any(MAP.left, pressed), rightPressed: any(MAP.right, pressed),
      upPressed: any(MAP.up, pressed), downPressed: any(MAP.down, pressed),
      card: -1
    };
    if (gp.held.jump === false && I._padJump) s.jumpReleased = true;
    I._padJump = !!gp.held.jump;
    for (var i = 0; i < CARD_KEYS.length; i++) if (pressed[CARD_KEYS[i]]) s.card = i;
    if (any(MAP.quickCard, pressed) || gp.edge.card0) s.card = 0;
    if (gp.edge.card1) s.card = 1;
    if (gp.edge.card2) s.card = 2;
    pressed = {}; released = {};
    return s;
  };
  I.blank = function () {
    return { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, jumpReleased: false, bond: false,
      bondPressed: false, cancelPressed: false, confirmPressed: false, pausePressed: false, card: -1 };
  };
})();
