// Wobble Works — shared config: materials, gravity modes, tool list.
// One job: hold the numbers every other file agrees on.

const WW = {};

WW.MATERIALS = {
  pine: {
    label: 'Pine wood',
    hint: 'The everyday stuff. Stacks nicely, slides a bit.',
    density: 0.9, friction: 0.55, restitution: 0.08,
    fill: '#c89b62', edge: '#8a5a2b', dark: '#a97a3f',
  },
  rubber: {
    label: 'Rubber',
    hint: 'Bouncy and grippy. Terrible for towers, great for chaos.',
    density: 0.8, friction: 0.95, restitution: 0.72,
    fill: '#4c4f57', edge: '#26282e', dark: '#3a3d44',
  },
  steel: {
    label: 'Steel',
    hint: 'Heavy. Once it is moving, it would like to keep moving.',
    density: 2.6, friction: 0.35, restitution: 0.18,
    fill: '#b9c1c9', edge: '#6e7883', dark: '#98a2ab',
  },
  ice: {
    label: 'Ice block',
    hint: 'Cut from the workshop freezer. Slippery is an understatement.',
    density: 1.0, friction: 0.04, restitution: 0.25,
    fill: '#cfe9f2', edge: '#7fb3c8', dark: '#a8d2e4',
  },
  sponge: {
    label: 'Sponge',
    hint: 'Feather-light and springy. The tower equivalent of a shrug.',
    density: 0.25, friction: 0.7, restitution: 0.45,
    fill: '#f2cf5a', edge: '#c79a26', dark: '#e0b93e',
  },
};

WW.GRAVITY_MODES = {
  down: { label: 'Gravity: on', gx: 0, gy: 1500 },
  moon: { label: 'Gravity: moon', gx: 0, gy: 430 },
  off: { label: 'Gravity: off', gx: 0, gy: 0 },
  up: { label: 'Gravity: flipped', gx: 0, gy: -1050 },
};

WW.TOOLS = [
  { id: 'grab', label: 'Grab', key: 'G', hint: 'Drag anything. Fling it. You know you want to.' },
  { id: 'box', label: 'Box', key: 'B', hint: 'Click to drop a box. The backbone of every bad idea.' },
  { id: 'ball', label: 'Ball', key: 'N', hint: 'Click to drop a ball. Rolls away from your plans.' },
  { id: 'wheel', label: 'Wheel', key: 'W', hint: 'A grippy wheel. Cars start here.' },
  { id: 'balloon', label: 'Balloon', key: 'L', hint: 'Floats up and takes light things with it. Mostly.' },
  { id: 'plank', label: 'Plank', key: 'P', hint: 'Drag to draw a plank between two points.' },
  { id: 'cannon', label: 'Cannon', key: 'C', hint: 'Drag back like a slingshot, let go, duck.' },
  { id: 'boom', label: 'Boom', key: 'X', hint: 'Click for a small explosion. Safety goggles not included.' },
  { id: 'erase', label: 'Erase', key: 'E', hint: 'Click a thing to un-exist it.' },
];

WW.MAX_BODIES = 170;
WW.BENCH_H = 64; // px of workbench surface at the bottom of the world
