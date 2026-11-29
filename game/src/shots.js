// Wobble Works — screenshot scenes.
// One job: when the page is opened with ?shot=<name>, stage a scene that
// shows the game honestly at its best, run the physics a fixed number of
// steps so things are mid-motion, then raise window.__shotReady.

WW.Shots = (() => {
  function stepN(world, n) {
    for (let i = 0; i < n; i++) WW.Physics.step(world, 1 / 60, null);
  }

  function setup(world, ui, name) {
    const B = WW.Bodies;
    world.binZone = null;
    if (name === 'cover') {
      // The tower, a beat after the cannonball arrived: parts in motion.
      const msg = B.SCENES.find((s) => s.id === 'tower').build(world);
      const ball = world.bodies.find((b) => b.tag === 'shot') || null;
      const proj = B.ball(world, world.width * 0.80, world.floorY - 210, 17, 'steel', { tag: 'shot' });
      proj.vx = -330; proj.vy = -40;
      const extra = B.ball(world, world.width * 0.30, world.floorY - 320, 20, 'rubber', { tag: 'prop' });
      extra.vx = 60;
      stepN(world, 34);
      ui.say('Wobble Works — build it, then see how it falls. This tower had it coming.');
    } else if (name === 'build') {
      B.SCENES.find((s) => s.id === 'bridge').build(world);
      // A neat stack beside the bridge: the visible result of building.
      const base = world.floorY;
      for (let i = 0; i < 3; i++) {
        B.box(world, world.width * 0.90, base - 20 - i * 41, 40, 40, i === 2 ? 'sponge' : 'pine', { tag: 'tower' });
      }
      stepN(world, 50);
      world.paused = true;
      ui.say('The bridge held. The stack held. Nobody touch anything.');
    } else if (name === 'collapse') {
      B.SCENES.find((s) => s.id === 'pyramid').build(world);
      stepN(world, 20); // let the pyramid settle into itself first
      WW.Physics.explode(world, world.width * 0.42, world.floorY - 24, 215, 15, WW.Render);
      stepN(world, 13); // catch the blocks mid-flight, before they re-settle
      ui.say('Demolition, the honest way: one small boom at the base.');
    } else if (name === 'fly') {
      B.SCENES.find((s) => s.id === 'rampcar').build(world);
      // Timed from a probe run: the car leaves the ramp near step 67 and
      // lands near step 88, so step 78 catches it properly airborne.
      stepN(world, 78);
      world.paused = true;
      ui.say('The car has left the ramp. The shelf stack is about to have a day.');
    } else {
      return false;
    }
    return true;
  }

  return { setup };
})();
