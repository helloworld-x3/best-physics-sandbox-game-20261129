[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/helloworld-x3/best-physics-sandbox-game-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/helloworld-x3/best-physics-sandbox-game-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Wobble Works — a physics sandbox on a workbench

Every workshop bench has seen this happen: somebody stacks something tall,
somebody else walks past with a steel ball, and gravity files the incident
report. Wobble Works is that bench, as a game. Build towers, bridges and a
small jointed car out of wood, rubber, steel, ice and sponge — then knock
them down with a slingshot cannon, a pocket explosion, or your own poor
planning.

The physics engine is written from scratch for this game (rigid boxes and
circles, impulse collisions with friction and bounce, distance joints for
the car's axles, buoyant balloons). No libraries, no build step, no network
requests: it is plain static files.

## How to play

Serve the `game/` folder with any static file server and open `index.html`
in a desktop browser:

```sh
node serve.ts          # then open http://localhost:8080
# or: cd game && python3 -m http.server 8080
```

**Tools** (left panel, or the key shown on each button):

- **Grab (G)** — drag any object; let go mid-swing to throw it.
- **Box (B) / Ball (N) / Wheel (W) / Balloon (L)** — click to spawn. Balloons float up.
- **Plank (P)** — drag to draw a plank between two points.
- **Cannon (C)** — drag back like a slingshot and release to fire a steel ball.
- **Boom (X)** — a small, honest explosion wherever you click.
- **Erase (E)** — click an object to remove it from existence.

**Materials** change weight, grip and bounce: pine is the all-rounder,
rubber is bouncy and grippy, steel is heavy, ice barely has friction, and
sponge is light and springy. A size slider sets how big new spawns are.

**Scenes** (right panel) set up a Tower, a Pyramid, a Ramp car that drives
itself off a ramp, a plank Bridge, Bowling pins, and a Bin shot crate.

**Challenges** give the free play a point: stack past the dashed high-rise
line, tip six blocks past 45 degrees at once (*Timber!*), and rest a ball
inside the red crate in the Bin shot scene.

The top bar flips gravity (normal, moon, off, and upside-down), pauses the
world, toggles the synthesized collision sounds, and clears the bench.

## Handing it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are staged with the game's own `?shot=`
scenes (see `shots.json` and `game/src/shots.js`).

## License

MIT — see `LICENSE`.
