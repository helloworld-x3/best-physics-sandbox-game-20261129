// Wobble Works — mouse and keyboard input.
// One job: turn pointer gestures into tool actions — grab and fling, spawn,
// draw planks, aim the cannon, set off booms, erase mistakes.

WW.Input = (() => {
  function hitTest(world, x, y) {
    for (let i = world.bodies.length - 1; i >= 0; i--) {
      const b = world.bodies[i];
      if (b.isStatic) continue;
      if (b.shape === 'circle') {
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 3) return b;
      } else {
        const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
        const dx = x - b.x, dy = y - b.y;
        const lx = dx * c - dy * s, ly = dx * s + dy * c;
        if (Math.abs(lx) <= b.hw + 3 && Math.abs(ly) <= b.hh + 3) return b;
      }
    }
    return null;
  }

  function spawnAt(world, ui, x, y) {
    if (world.bodies.filter((b) => !b.isStatic).length >= WW.MAX_BODIES) {
      ui.say('The bench is full. Even chaos has a fire code. Erase something first.');
      return;
    }
    const s = ui.size;
    const B = WW.Bodies;
    if (ui.tool === 'box') B.box(world, x, y, s * 1.5, s, ui.material, { tag: 'prop' });
    else if (ui.tool === 'ball') B.ball(world, x, y, s * 0.55, ui.material, { tag: 'prop' });
    else if (ui.tool === 'wheel') B.ball(world, x, y, s * 0.62, 'rubber', { tag: 'car' });
    else if (ui.tool === 'balloon') {
      const b = B.ball(world, x, y, s * 0.6, 'rubber', { tag: 'prop', buoyant: true });
      b.friction = 0.4; b.restitution = 0.4;
    }
    WW.Audio.pop();
  }

  function init(canvas, world, ui) {
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    canvas.addEventListener('pointerdown', (e) => {
      WW.Audio.ensure();
      const p = pos(e);
      ui.mouse = p;
      canvas.setPointerCapture(e.pointerId);
      if (ui.tool === 'grab') {
        const b = hitTest(world, p.x, p.y);
        if (b) {
          const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
          const dx = p.x - b.x, dy = p.y - b.y;
          world.grab = { body: b, lx: dx * c - dy * s, ly: dx * s + dy * c, tx: p.x, ty: p.y };
          b.va *= 0.4;
        }
      } else if (ui.tool === 'plank') {
        ui.plankStart = p;
      } else if (ui.tool === 'cannon') {
        ui.aim = { x: p.x, y: p.y, dx: 0, dy: 0 };
      } else if (ui.tool === 'boom') {
        WW.Physics.explode(world, p.x, p.y, 150, 9, WW.Render);
        ui.shake = 7;
        WW.Audio.pop();
      } else if (ui.tool === 'erase') {
        const b = hitTest(world, p.x, p.y);
        if (b) {
          world.bodies = world.bodies.filter((o) => o !== b);
          world.joints = world.joints.filter((j) => j.a !== b && j.b !== b);
          if (world.grab && world.grab.body === b) world.grab = null;
          WW.Render.dust(b.x, b.y, 120);
        }
      } else {
        spawnAt(world, ui, p.x, p.y);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      const p = pos(e);
      ui.mouse = p;
      if (world.grab) { world.grab.tx = p.x; world.grab.ty = p.y; }
      if (ui.aim) { ui.aim.dx = p.x - ui.aim.x; ui.aim.dy = p.y - ui.aim.y; }
    });

    function release(e) {
      const p = pos(e);
      if (world.grab) world.grab = null;
      if (ui.plankStart) {
        const a = ui.plankStart;
        const len = Math.hypot(p.x - a.x, p.y - a.y);
        if (len > 24) {
          const ang = Math.atan2(p.y - a.y, p.x - a.x);
          WW.Bodies.box(world, (a.x + p.x) / 2, (a.y + p.y) / 2, len, 13, ui.material, { tag: 'prop', angle: ang });
          WW.Audio.pop();
        }
        ui.plankStart = null;
      }
      if (ui.aim) {
        const vx = -ui.aim.dx * 4.4, vy = -ui.aim.dy * 4.4;
        const sp = Math.hypot(vx, vy);
        if (sp > 120) {
          const cap = Math.min(sp, 1450);
          const b = WW.Bodies.ball(world, ui.aim.x, ui.aim.y, 17, 'steel', { tag: 'shot' });
          b.vx = vx / sp * cap; b.vy = vy / sp * cap;
          WW.Render.dust(ui.aim.x, ui.aim.y, 200);
          WW.Audio.pop();
        }
        ui.aim = null;
      }
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      const tool = WW.TOOLS.find((t) => t.key.toLowerCase() === k);
      if (tool) ui.selectTool(tool.id);
      else if (k === ' ') { e.preventDefault(); ui.togglePause(); }
      else if (k === 'm') ui.toggleMute();
    });
  }

  return { init, hitTest };
})();
