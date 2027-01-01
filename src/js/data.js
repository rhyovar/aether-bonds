'use strict';
// Game content: spirits & their cards, the five runs, and the handcrafted
// level chunks the runs are assembled from.
(function () {
  // Eight spirit kinds. Each befriended spirit becomes a movement card.
  // `beats` is the attunement rhythm (in beats) the spirit sings.
  AB.SPIRITS = {
    updraft: { name: 'Zephyr', card: 'Updraft', color: '#7dd3fc', glow: '#38bdf8', beats: [0, 1, 2],
      desc: 'A burst of wind lifts you high.' },
    twin: { name: 'Sprig', card: 'Twin Leap', color: '#a3e635', glow: '#84cc16', beats: [0, 1, 1.5, 2.5],
      desc: 'Jump again in mid-air for a while.' },
    glide: { name: 'Mistral', card: 'Glide', color: '#5eead4', glow: '#14b8a6', beats: [0, 1, 2, 3],
      desc: 'Hold jump while falling to drift.' },
    bridge: { name: 'Lumen', card: 'Crystal Step', color: '#c4b5fd', glow: '#8b5cf6', beats: [0, 1, 2, 2.5, 3],
      desc: 'Grow a crystal platform at your feet.' },
    dash: { name: 'Ember', card: 'Dash', color: '#fdba74', glow: '#f97316', beats: [0, 0.5, 1, 2],
      desc: 'Rush forward (hold up to rush upward).' },
    bloom: { name: 'Rosalie', card: 'Bloom', color: '#f9a8d4', glow: '#ec4899', beats: [0, 0.5, 1, 1.5, 2.5],
      desc: 'Your next three landings bounce you up.' },
    hover: { name: 'Nimbus', card: 'Hover', color: '#e2e8f0', glow: '#cbd5e1', beats: [0, 1, 2, 3, 3.5],
      desc: 'Float gently upward for a moment.' },
    nova: { name: 'Solenne', card: 'Nova', color: '#fde047', glow: '#facc15', beats: [0, 0.5, 1, 1.5, 2, 3],
      desc: 'A radiant burst: soar and gather every mote.' }
  };
  AB.SPIRIT_ORDER = ['updraft', 'twin', 'glide', 'bridge', 'dash', 'bloom', 'hover', 'nova'];

  // Five authored runs (about 15+ minutes together), then endless Free Ascent.
  AB.RUNS = [
    { name: 'Lilac Shallows', tint: 'lilac', sky: 0, tiers: [[1, 1], [1, 2]], pool: ['updraft', 'twin', 'glide'],
      intro: 'Bond with spirits. Climb to the beacon.' },
    { name: 'Rosewind Reach', tint: 'rose', sky: 1, tiers: [[1, 2], [2, 2], [2, 3]], pool: ['updraft', 'twin', 'glide', 'bridge', 'bloom'],
      intro: 'Springs and crumbling stones ahead.' },
    { name: 'Cloudsong Drift', tint: 'lilac', sky: 2, tiers: [[2, 2], [2, 3, 3], [3, 3]], pool: ['twin', 'glide', 'bridge', 'dash', 'bloom', 'hover'],
      intro: 'Ride the drifting isles and the rising winds.' },
    { name: 'Duskglass Spires', tint: 'dusk', sky: 3, tiers: [[2, 3], [3, 3], [3, 4], [4, 4]], pool: ['updraft', 'glide', 'bridge', 'dash', 'bloom', 'hover'],
      intro: 'The air thins. Every bond counts.' },
    { name: 'The Aether Crown', tint: 'dusk', sky: 4, tiers: [[3, 4], [4, 4], [4, 5], [5, 5]], pool: ['updraft', 'twin', 'glide', 'bridge', 'dash', 'bloom', 'hover'],
      finale: 'nova', intro: 'The golden spirit waits at the crown.' }
  ];
  AB.FREE_RUN = { name: 'Free Ascent', tint: 'rose', sky: 4, tiers: [[3, 4], [4, 5], [4, 5], [5]],
    pool: AB.SPIRIT_ORDER.slice(0, 7), finale: 'nova', intro: 'New islands, new songs.' };

  // ---------------------------------------------------------------- chunks
  // Coordinates: x = left edge (0..960), y = surface height relative to the
  // chunk's base (the previous chunk's top platform), negative is up.
  // Every chunk's first platform is reachable from a base spanning x 330..630,
  // and its top platform (at y = -h) overlaps x 330..630, so chunks stack.
  // Items: i island, c cloud, k crumbling island, m moving island
  //        (x,y,w,dx,dy,period), f spring flower (x on the island below),
  //        u wind column (x, yTop, w, height), o mote line (x,y,n,dx,dy),
  //        s optional spirit slot (x, y = platform surface).
  AB.CHUNKS = [
    { id: 'steps', tier: 1, h: 420, items: [
      ['i', 150, -105, 190], ['i', 440, -205, 190], ['i', 200, -310, 180], ['i', 390, -420, 220],
      ['i', 720, -300, 150], ['o', 740, -350, 3, 40, 0], ['o', 250, -360, 3, 30, 0], ['s', 790, -300]] },
    { id: 'zigzag', tier: 1, h: 440, items: [
      ['i', 600, -100, 190], ['c', 330, -190, 150], ['i', 80, -270, 180], ['c', 320, -360, 150], ['i', 410, -440, 210],
      ['o', 120, -320, 3, 34, 0], ['o', 360, -235, 3, 30, 0], ['s', 150, -270]] },
    { id: 'terrace', tier: 1, h: 380, items: [
      ['i', 110, -110, 240], ['i', 610, -110, 240], ['i', 360, -225, 240], ['i', 90, -320, 150], ['i', 740, -330, 150],
      ['i', 380, -380, 200], ['o', 130, -370, 3, 40, 0], ['o', 760, -380, 3, 40, 0], ['s', 165, -320]] },
    { id: 'ladder', tier: 1, h: 420, items: [
      ['i', 420, -108, 130], ['i', 230, -212, 130], ['i', 450, -312, 130], ['i', 360, -420, 230],
      ['o', 280, -262, 2, 30, 0], ['o', 490, -362, 2, 30, 0]] },
    { id: 'springhop', tier: 2, h: 500, items: [
      ['i', 350, -100, 250], ['f', 520], ['i', 590, -270, 170], ['i', 380, -380, 150], ['i', 400, -500, 220],
      ['i', 150, -195, 140], ['o', 170, -245, 3, 35, 0], ['o', 520, -180, 4, 0, -35], ['s', 220, -195]] },
    { id: 'crumbles', tier: 2, h: 400, items: [
      ['i', 80, -100, 180], ['k', 300, -150, 120], ['k', 500, -195, 120], ['i', 700, -235, 190], ['k', 480, -320, 120],
      ['i', 370, -400, 220], ['o', 330, -200, 3, 40, -10], ['o', 740, -285, 3, 40, 0]] },
    { id: 'cloudcolumn', tier: 2, h: 480, items: [
      ['c', 140, -110, 160], ['c', 380, -200, 150], ['c', 620, -290, 160], ['c', 380, -385, 150], ['i', 390, -480, 210],
      ['c', 800, -400, 120], ['o', 820, -450, 3, 30, 0], ['o', 160, -160, 3, 40, 0]] },
    { id: 'springtower', tier: 2, h: 560, items: [
      ['i', 90, -100, 210], ['f', 170], ['i', 110, -280, 170], ['f', 250], ['i', 300, -455, 170], ['i', 390, -560, 210],
      ['i', 650, -300, 160], ['o', 140, -200, 4, 0, -30], ['o', 680, -350, 3, 35, 0], ['s', 730, -300]] },
    { id: 'drifter', tier: 3, h: 460, items: [
      ['i', 370, -100, 210], ['m', 110, -200, 140, 330, 0, 260], ['i', 700, -290, 170], ['m', 560, -385, 130, -200, 0, 220],
      ['i', 380, -460, 210], ['o', 200, -250, 4, 50, 0], ['o', 730, -340, 3, 35, 0]] },
    { id: 'updraft', tier: 3, h: 600, items: [
      ['i', 340, -100, 260], ['u', 440, -560, 100, 450], ['i', 610, -500, 170], ['i', 380, -600, 210],
      ['i', 120, -300, 150], ['o', 475, -200, 6, 0, -55], ['o', 140, -350, 3, 40, 0], ['s', 190, -300]] },
    { id: 'elevator', tier: 3, h: 520, items: [
      ['i', 90, -100, 210], ['m', 350, -140, 130, 0, -240, 300], ['i', 620, -400, 170], ['i', 380, -520, 210],
      ['c', 760, -250, 120], ['o', 380, -260, 3, 0, -50], ['o', 780, -300, 3, 30, 0]] },
    { id: 'crumbleclimb', tier: 3, h: 450, items: [
      ['k', 200, -105, 140], ['k', 460, -205, 130], ['k', 700, -305, 140], ['c', 470, -350, 130], ['i', 380, -450, 210],
      ['o', 240, -160, 3, 35, 0], ['o', 730, -360, 3, 35, 0]] },
    { id: 'gauntlet', tier: 4, h: 560, items: [
      ['c', 690, -110, 130], ['k', 450, -200, 120], ['m', 140, -300, 120, 170, 0, 200], ['c', 420, -400, 120],
      ['k', 660, -480, 120], ['i', 390, -560, 200], ['o', 180, -350, 3, 40, 0], ['o', 700, -530, 3, 30, 0]] },
    { id: 'windgaps', tier: 4, h: 600, items: [
      ['i', 110, -100, 180], ['u', 330, -430, 90, 330], ['i', 480, -400, 140], ['u', 690, -575, 90, 255],
      ['i', 560, -600, 240], ['i', 800, -260, 120], ['o', 360, -250, 4, 0, -45], ['o', 720, -460, 3, 0, -45], ['s', 850, -260]] },
    { id: 'springchain', tier: 4, h: 590, items: [
      ['i', 90, -100, 160], ['f', 170], ['i', 250, -260, 130], ['f', 310], ['i', 430, -420, 130], ['f', 490], ['k', 650, -500, 110],
      ['i', 380, -590, 220], ['o', 160, -180, 3, 40, -40], ['o', 330, -340, 3, 40, -40], ['o', 670, -550, 3, 30, 0]] },
    { id: 'narrows', tier: 5, h: 520, items: [
      ['i', 430, -110, 95], ['c', 220, -215, 95], ['i', 420, -320, 95], ['k', 250, -420, 95], ['i', 380, -520, 200],
      ['o', 270, -265, 3, 0, -25], ['o', 470, -370, 3, 0, -25]] },
    { id: 'skyferry', tier: 5, h: 600, items: [
      ['c', 120, -110, 120], ['m', 280, -220, 110, 380, 0, 300], ['k', 760, -330, 110], ['m', 500, -430, 110, -260, -40, 260],
      ['i', 380, -600, 200], ['o', 350, -270, 5, 60, 0], ['o', 780, -380, 3, 30, 0]] },
    { id: 'stormstair', tier: 5, h: 640, items: [
      ['k', 420, -110, 120], ['u', 180, -480, 90, 360], ['c', 80, -200, 110], ['k', 330, -480, 110], ['m', 560, -520, 110, 180, 0, 240],
      ['i', 380, -640, 200], ['o', 205, -250, 4, 0, -50], ['s', 380, -480]] }
  ];
  AB.SANCTUARY = { id: 'sanctuary', h: 130, items: [['i', 290, -130, 380], ['s', 560, -130], ['lantern', 360, -130],
    ['o', 330, -190, 5, 60, 0]] };
  AB.SUMMIT = { id: 'summit', h: 120, items: [['i', 250, -120, 460], ['beacon', 480, -120]] };
  AB.START = { id: 'start', items: [['i', 230, 0, 500], ['s', 600, 0], ['lantern', 300, 0]] };
})();
