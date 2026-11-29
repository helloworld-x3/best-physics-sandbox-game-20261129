// Wobble Works — entry point.
// One job: own the world, run the fixed-step loop, wire the pieces together.

(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const world = {
    bodies: [], joints: [], grab: null,
    gravity: { x: WW.GRAVITY_MODES.down.gx, y: WW.GRAVITY_MODES.down.gy },
    width: 960, height: 600, floorY: 536,
    paused: false, binZone: null,
  };

  const ui = WW.UI.create(world, { onScene: () => {} });
  WW.Input.init(canvas, world, ui);

  function resize() {
    const wrap = document.getElementById('stage');
    world.width = Math.max(560, wrap.clientWidth);
    world.height = Math.max(420, wrap.clientHeight);
    canvas.width = world.width;
    canvas.height = world.height;
    WW.Bodies.buildRoom(world);
    for (const b of world.bodies) {
      if (b.isStatic) continue;
      b.x = Math.max(20, Math.min(world.width - 20, b.x));
      b.y = Math.min(b.y, world.floorY - 10);
    }
  }
  window.addEventListener('resize', resize);
  resize();

  // Opening scene: a tower worth knocking down.
  const opening = WW.Bodies.SCENES.find((s) => s.id === 'tower').build(world);
  ui.say(opening);

  // Screenshot staging, when asked.
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  let shotStaged = false;
  if (shot) {
    shotStaged = WW.Shots.setup(world, ui, shot);
    ui.updateStats(); // the build shot runs paused, so refresh the count by hand
  }

  let last = performance.now();
  let acc = 0;
  let frames = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
    if (!world.paused) {
      acc += dt;
      const step = 1 / 60;
      let n = 0;
      while (acc >= step && n < 3) {
        WW.Physics.step(world, step, (x, y, s) => {
          WW.Render.dust(x, y, s);
          WW.Audio.thunk(s);
        });
        acc -= step;
        n++;
      }
      if (n === 3) acc = 0;
      WW.Render.stepEffects(dt);
      if ((frames & 7) === 0) { ui.checkChallenges(); ui.updateStats(); }
    }
    ui.shake *= 0.88;
    ctx.save();
    if (ui.shake > 0.3) ctx.translate((Math.random() - 0.5) * ui.shake, (Math.random() - 0.5) * ui.shake);
    WW.Render.draw(ctx, world, ui);
    ctx.restore();
    frames++;
    if (shotStaged && frames === 3) window.__shotReady = true;
    if (!shot && frames === 3) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
})();
