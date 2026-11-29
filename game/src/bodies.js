// Wobble Works — body factories and the preset scenes.
// One job: know how to build things — single props, towers, cars, bridges.

WW.Bodies = (() => {
  const P = WW.Physics;

  function box(world, x, y, w, h, material, extra) {
    const b = P.makeBody(Object.assign({ shape: 'box', x, y, hw: w / 2, hh: h / 2, material }, extra || {}));
    world.bodies.push(b);
    return b;
  }
  function ball(world, x, y, r, material, extra) {
    const b = P.makeBody(Object.assign({ shape: 'circle', x, y, r, material }, extra || {}));
    world.bodies.push(b);
    return b;
  }
  function staticBox(world, x, y, w, h, angle, tag) {
    const b = P.makeBody({ shape: 'box', x, y, hw: w / 2, hh: h / 2, material: 'pine', isStatic: true, angle: angle || 0, tag: tag || 'static' });
    world.bodies.push(b);
    return b;
  }

  // The room itself: bench top, side walls, ceiling. Rebuilt on resize.
  function buildRoom(world) {
    world.bodies = world.bodies.filter((b) => b.tag !== 'room');
    world.joints = world.joints.filter((j) => j.a.tag !== 'room' && j.b.tag !== 'room');
    const W = world.width, H = world.height;
    const floor = staticBox(world, W / 2, H - WW.BENCH_H / 2 + 30, W + 400, WW.BENCH_H + 60, 0, 'room');
    floor.tag = 'room';
    const left = staticBox(world, -28, H / 2, 56, H * 2, 0, 'room'); left.tag = 'room';
    const right = staticBox(world, W + 28, H / 2, 56, H * 2, 0, 'room'); right.tag = 'room';
    const top = staticBox(world, W / 2, -28, W + 400, 56, 0, 'room'); top.tag = 'room';
    world.floorY = H - WW.BENCH_H;
  }

  function clearProps(world) {
    world.bodies = world.bodies.filter((b) => b.tag === 'room');
    world.joints = [];
    world.grab = null;
  }

  function buildTower(world) {
    clearProps(world);
    const cx = world.width * 0.46, base = world.floorY;
    const mats = ['pine', 'pine', 'steel', 'pine'];
    for (let level = 0; level < 6; level++) {
      const y = base - 21 - level * 42;
      box(world, cx - 46, y, 34, 40, mats[level % 4], { tag: 'tower' });
      box(world, cx + 46, y, 34, 40, mats[level % 4], { tag: 'tower' });
      box(world, cx, y - 28, 150, 16, 'pine', { tag: 'tower' });
    }
    box(world, cx, base - 21 - 6 * 42 - 6, 34, 40, 'rubber', { tag: 'tower' });
    ball(world, world.width * 0.82, base - 120, 26, 'steel', { tag: 'prop' });
    return 'One tower, six floors, zero building permits. The steel ball on the right is not a suggestion.';
  }

  function buildPyramid(world) {
    clearProps(world);
    const cx = world.width * 0.5, base = world.floorY;
    const rows = 5;
    for (let row = 0; row < rows; row++) {
      const n = rows - row;
      for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * 46;
        box(world, x, base - 21 - row * 43, 42, 40, row === rows - 1 ? 'sponge' : 'pine', { tag: 'tower' });
      }
    }
    ball(world, cx - 260, base - 24, 22, 'rubber', { tag: 'prop' });
    return 'A pyramid of crates with a sponge on top. Pharaohs had more help, but worse snacks.';
  }

  function buildCar(world, opts) {
    const o = opts || {};
    const x = o.x !== undefined ? o.x : world.width * 0.24;
    const base = o.baseY !== undefined ? o.baseY : world.floorY;
    const chassis = box(world, x, base - 52, 118, 22, 'steel', { tag: 'car' });
    const cab = box(world, x - 6, base - 74, 54, 24, 'pine', { tag: 'car' });
    const w1 = ball(world, x - 38, base - 22, 21, 'rubber', { tag: 'car' });
    const w2 = ball(world, x + 38, base - 22, 21, 'rubber', { tag: 'car' });
    // Axles are distance joints to the chassis centre; a third joint between
    // the wheels keeps the wheelbase honest when the car lands badly.
    for (const w of [w1, w2]) {
      world.joints.push({ a: chassis, b: w, ax: 0, ay: 0, bx: 0, by: 0, length: Math.hypot(w.x - chassis.x, w.y - chassis.y) });
    }
    world.joints.push({ a: w1, b: w2, ax: 0, ay: 0, bx: 0, by: 0, length: Math.abs(w2.x - w1.x) });
    world.joints.push({ a: chassis, b: cab, ax: 0, ay: 0, bx: 0, by: 0, length: Math.hypot(cab.x - chassis.x, cab.y - chassis.y) });
    return { chassis, wheels: [w1, w2] };
  }

  function buildRampCar(world) {
    clearProps(world);
    const base = world.floorY, W = world.width;
    // A long static ramp, high on the left and sloping down to the right,
    // a gap, then a landing shelf. Positive angle: the right end sits lower.
    staticBox(world, W * 0.21, base - 118, 350, 18, 0.30, 'ramp');
    staticBox(world, W * 0.21 - 148, base - 75, 18, 150, 0, 'ramp');
    staticBox(world, W * 0.78, base - 90, 250, 16, 0, 'shelf');
    staticBox(world, W * 0.78 + 110, base - 45, 16, 90, 0, 'shelf');
    const car = buildCar(world, { x: W * 0.21 - 112, baseY: base - 160 });
    car.chassis.vx = 70;
    for (const w of car.wheels) w.vx = 70;
    // A small stack waiting on the shelf, purely to be landed next to.
    box(world, W * 0.78 - 40, base - 90 - 20, 38, 38, 'pine', { tag: 'tower' });
    box(world, W * 0.78 - 40, base - 90 - 60, 38, 38, 'pine', { tag: 'tower' });
    return 'The car rolls down, takes off, and aims for the shelf. Aim is doing a lot of work in that sentence.';
  }

  function buildBridge(world) {
    clearProps(world);
    const base = world.floorY, W = world.width;
    staticBox(world, W * 0.24, base - 55, 26, 110, 0, 'pillar');
    staticBox(world, W * 0.50, base - 55, 26, 110, 0, 'pillar');
    staticBox(world, W * 0.76, base - 55, 26, 110, 0, 'pillar');
    // Two long deck planks, each resting on two pillar tops (pillar tops sit
    // at base - 110; plank bottoms at deckY + 7). Butt-jointed short planks
    // were tried first; the river has them now.
    const deckY = base - 116;
    box(world, W * 0.37, deckY, W * 0.27, 14, 'pine', { tag: 'bridge' });
    box(world, W * 0.63, deckY, W * 0.27, 14, 'pine', { tag: 'bridge' });
    ball(world, W * 0.37, deckY - 27, 20, 'rubber', { tag: 'prop' });
    box(world, W * 0.88, base - 20, 40, 40, 'steel', { tag: 'prop' });
    return 'Two long planks, three pillars, one bouncy ball with travel plans. Engineering is mostly confidence.';
  }

  function buildBowling(world) {
    clearProps(world);
    const base = world.floorY, W = world.width;
    for (let i = 0; i < 5; i++) {
      box(world, W * 0.72 + (i % 2) * 30 - 15, base - 30 - Math.floor(i / 2) * 58, 16, 56, 'pine', { tag: 'pin' });
    }
    box(world, W * 0.72, base - 30 - 2 * 58, 16, 56, 'pine', { tag: 'pin' });
    ball(world, W * 0.18, base - 30, 28, 'steel', { tag: 'prop' });
    return 'Six pins, one very serious steel ball. Grab the ball, swing, let go. Bowling rules are vibes-based here.';
  }

  function buildBinShot(world) {
    clearProps(world);
    const base = world.floorY, W = world.width;
    // An open crate on the right: two walls and a floor lip, all static.
    staticBox(world, W * 0.80, base - 34, 14, 68, 0, 'bin');
    staticBox(world, W * 0.80 + 118, base - 34, 14, 68, 0, 'bin');
    staticBox(world, W * 0.80 + 59, base - 5, 132, 10, 0, 'bin');
    world.binZone = { x: W * 0.80 + 8, y: base - 66, w: 102, h: 60 };
    ball(world, W * 0.2, base - 22, 20, 'rubber', { tag: 'prop' });
    ball(world, W * 0.26, base - 22, 20, 'pine', { tag: 'prop' });
    box(world, W * 0.45, base - 20, 40, 40, 'pine', { tag: 'prop' });
    return 'Get a ball to rest inside the crate on the right. Throw it, roll it, cannon it — the crate does not judge.';
  }

  const SCENES = [
    { id: 'tower', label: 'Tower', build: buildTower },
    { id: 'pyramid', label: 'Pyramid', build: buildPyramid },
    { id: 'rampcar', label: 'Ramp car', build: buildRampCar },
    { id: 'bridge', label: 'Bridge', build: buildBridge },
    { id: 'bowling', label: 'Bowling', build: buildBowling },
    { id: 'bin', label: 'Bin shot', build: buildBinShot },
  ];

  return { box, ball, staticBox, buildRoom, clearProps, buildCar, SCENES };
})();
