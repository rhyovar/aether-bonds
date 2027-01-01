'use strict';
// Cards: each bonded spirit adds its movement ability to your hand (max 5).
(function () {
  AB.HAND_MAX = 5;
  AB.RESONANCE_FULL = 15;

  AB.addCard = function (G, type, charges, fromX, fromY) {
    var card = { type: type, charges: charges || 1, t: 0, fromX: fromX, fromY: fromY, id: (G.cardSerial = (G.cardSerial || 0) + 1) };
    G.hand.push(card);
    if (G.hand.length > AB.HAND_MAX) {
      var lost = G.hand.shift();
      AB.emit(G, 'cardLost', { type: lost.type });
    }
    AB.emit(G, 'cardGained', { type: type, charges: card.charges });
    return card;
  };

  AB.resonanceCardType = function (G) {
    var friends = (AB.save && AB.save.data && AB.save.data.friends) ? Object.keys(AB.save.data.friends) : [];
    friends = friends.filter(function (t) { return t !== 'nova'; });
    if (!friends.length) friends = ['updraft'];
    return G.rng.pick(friends);
  };

  var EFFECTS = {
    updraft: function (G, p) {
      p.vy = -15.2; p.onGround = false; p.ground = null; p.jumping = false; p.buffs.updraft = 14; p.dash = 0;
    },
    twin: function (G, p) { p.buffs.twin = 600; p.airJumpUsed = false; },
    glide: function (G, p) { p.buffs.glide = 480; },
    bridge: function (G, p) {
      var w = 150, x, y;
      if (p.onGround) { x = p.x + p.facing * 70 - w / 2; y = p.y - 105; }
      else { x = p.x - w / 2; y = p.y + 8; }
      x = AB.clamp(x, 6, AB.WORLD_W - w - 6);
      G.platforms.push({ x: x, y: y, w: w, kind: 'bridge', active: true, alpha: 0.2, life: 540, dx: 0, dy: 0, seed: G.time, drop: true });
    },
    dash: function (G, p, inp) { p.dash = 12; p.dashDir = p.facing; p.dashUp = !!(inp && inp.up); p.onGround = false; p.ground = null; },
    bloom: function (G, p) { p.buffs.bloom = 3; },
    hover: function (G, p) { p.buffs.hover = 150; p.onGround = false; p.ground = null; },
    nova: function (G, p) {
      p.vy = -21; p.onGround = false; p.ground = null; p.jumping = false; p.buffs.updraft = 22;
      for (var i = 0; i < G.motes.length; i++) {
        var m = G.motes[i];
        if (!m.taken && Math.abs(m.y - p.y) < 700) m.magnet = true;
      }
    }
  };
  AB.CARD_EFFECTS = EFFECTS;

  AB.useCard = function (G, index, inp) {
    var card = G.hand[index];
    if (!card || G.bond) return false;
    var p = G.player;
    EFFECTS[card.type](G, p, inp);
    card.charges--;
    G.stats.cards++;
    AB.emit(G, 'card', { type: card.type, x: p.x, y: p.y, index: index });
    if (card.charges <= 0) G.hand.splice(index, 1);
    return true;
  };
})();
