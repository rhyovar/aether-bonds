'use strict';
// Boot and the fixed-timestep loop (60 simulation steps per second on any
// display refresh rate).
(function () {
  AB.boot = function () {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    var scale = 1;
    function resize() {
      var ww = window.innerWidth, wh = window.innerHeight;
      var cssW = Math.min(ww, wh * 16 / 9), cssH = cssW * 9 / 16;
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      var dpr = window.devicePixelRatio || 1;
      scale = AB.clamp(cssW * dpr / AB.W, 1, 2.5);
      canvas.width = Math.round(AB.W * scale); canvas.height = Math.round(AB.H * scale);
    }
    window.addEventListener('resize', resize);
    resize();
    AB.input.attach(window, canvas);
    AB.audio.muted = !!AB.save.data.muted;
    var loading = document.getElementById('loading');
    AB.loadAssets(function () {
      if (loading) loading.style.display = 'none';
      if (location.hash === '#gallery') { AB.game.scene = 'gallery'; AB.gallery.open(); }
      var last = performance.now(), acc = 0;
      function frame(now) {
        acc += Math.min(0.25, (now - last) / 1000);
        last = now;
        var steps = 0;
        while (acc >= AB.STEP && steps < 5) {
          AB.update(AB.input.snapshot());
          acc -= AB.STEP; steps++;
        }
        if (steps === 5) acc = 0;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.imageSmoothingEnabled = true;
        AB.draw(ctx);
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  };
  if (!AB.headless) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', AB.boot);
    else AB.boot();
  }
})();
