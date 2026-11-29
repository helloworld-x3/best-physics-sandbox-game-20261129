// Wobble Works — the bench-side user interface.
// One job: build the toolbars and panels, keep the buttons honest, run the
// three little challenges, and write the status line like a person would.

WW.UI = (() => {
  function create(world, hooks) {
    const ui = {
      tool: 'grab',
      material: 'pine',
      size: 30,
      mouse: null, aim: null, plankStart: null, shake: 0,
      challenges: {
        highrise: { label: 'High-rise', desc: 'Get any part of a build past the dashed line.', done: false, cheer: 'High-rise done. The dashed line has been disrespected, as intended.' },
        timber: { label: 'Timber!', desc: 'Tip 6 blocks past 45 degrees at the same time.', done: false, cheer: 'Timber! Six blocks down. Gravity sends its regards.' },
        bin: { label: 'In the crate', desc: 'Rest a ball inside the red crate (Bin shot scene).', done: false, cheer: 'In the crate! Somewhere, a PE teacher is nodding.' },
      },
    };

    const $ = (id) => document.getElementById(id);
    // Defined first: half the controls below introduce themselves through it.
    ui.say = (msg) => { $('say').textContent = msg; };
    const toolBox = $('tools');
    const toolBtns = {};
    for (const t of WW.TOOLS) {
      const btn = document.createElement('button');
      btn.className = 'tool-btn';
      btn.innerHTML = `<span class="tool-name">${t.label}</span><span class="tool-key">${t.key}</span>`;
      btn.title = t.hint;
      btn.addEventListener('click', () => ui.selectTool(t.id));
      toolBox.appendChild(btn);
      toolBtns[t.id] = btn;
    }

    const matBox = $('materials');
    const matBtns = {};
    for (const [id, m] of Object.entries(WW.MATERIALS)) {
      const btn = document.createElement('button');
      btn.className = 'mat-btn';
      btn.innerHTML = `<span class="swatch" style="background:${m.fill};border-color:${m.edge}"></span>${m.label}`;
      btn.title = m.hint;
      btn.addEventListener('click', () => {
        ui.material = id;
        for (const [k, el] of Object.entries(matBtns)) el.classList.toggle('active', k === id);
        ui.say(m.label + ' — ' + m.hint);
      });
      matBox.appendChild(btn);
      matBtns[id] = btn;
    }
    matBtns[ui.material].classList.add('active');

    const sceneBox = $('scenes');
    for (const sc of WW.Bodies.SCENES) {
      const btn = document.createElement('button');
      btn.className = 'scene-btn';
      btn.textContent = sc.label;
      btn.addEventListener('click', () => {
        world.binZone = null; // only the Bin shot scene sets a crate zone, inside its builder
        const msg = sc.build(world);
        hooks.onScene();
        ui.say(msg);
      });
      sceneBox.appendChild(btn);
    }

    ui.selectTool = (id) => {
      ui.tool = id;
      for (const [k, el] of Object.entries(toolBtns)) el.classList.toggle('active', k === id);
      const t = WW.TOOLS.find((x) => x.id === id);
      if (t) ui.say(t.label + ' tool — ' + t.hint);
    };
    ui.selectTool('grab');

    ui.togglePause = () => {
      world.paused = !world.paused;
      $('pauseBtn').textContent = world.paused ? 'Resume' : 'Pause';
      ui.say(world.paused ? 'Paused. The tower is holding its breath.' : 'Rolling again.');
    };
    $('pauseBtn').addEventListener('click', ui.togglePause);

    let gravIdx = 0;
    const gravKeys = Object.keys(WW.GRAVITY_MODES);
    $('gravityBtn').addEventListener('click', () => {
      gravIdx = (gravIdx + 1) % gravKeys.length;
      const mode = WW.GRAVITY_MODES[gravKeys[gravIdx]];
      world.gravity = { x: mode.gx, y: mode.gy };
      $('gravityBtn').textContent = mode.label;
      ui.say(mode.label + '. ' + (gravKeys[gravIdx] === 'up' ? 'Everything you built is now ceiling furniture.' : gravKeys[gravIdx] === 'off' ? 'Things drift. So will your plans.' : gravKeys[gravIdx] === 'moon' ? 'One small stack for man.' : 'Good old 1g.'));
    });

    $('clearBtn').addEventListener('click', () => {
      WW.Bodies.clearProps(world);
      world.binZone = null;
      ui.say('Bench cleared. A clean bench is just a tower that has not happened yet.');
    });

    ui.toggleMute = () => {
      const m = WW.Audio.toggleMute();
      $('muteBtn').textContent = m ? 'Sound: off' : 'Sound: on';
    };
    $('muteBtn').addEventListener('click', ui.toggleMute);

    $('sizeRange').addEventListener('input', (e) => { ui.size = Number(e.target.value); });

    const chalBox = $('challenges');
    const chalEls = {};
    for (const [id, c] of Object.entries(ui.challenges)) {
      const div = document.createElement('div');
      div.className = 'challenge';
      div.innerHTML = `<span class="box"></span><div><strong>${c.label}</strong><br><span class="desc">${c.desc}</span></div>`;
      chalBox.appendChild(div);
      chalEls[id] = div;
    }

    function angleOff(b) {
      let d = Math.abs(((b.angle - b.startAngle) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      return d;
    }

    ui.checkChallenges = () => {
      const cs = ui.challenges;
      if (!cs.highrise.done) {
        for (const b of world.bodies) {
          if (b.isStatic) continue;
          if (b.y - (b.r || b.hh) <= world.floorY - 300) { complete('highrise'); break; }
        }
      }
      if (!cs.timber.done) {
        let tipped = 0;
        for (const b of world.bodies) {
          if (b.isStatic || b.shape !== 'box') continue;
          if (angleOff(b) > 0.78) tipped++;
        }
        if (tipped >= 6) complete('timber');
      }
      if (!cs.bin.done && world.binZone) {
        const z = world.binZone;
        for (const b of world.bodies) {
          if (b.shape !== 'circle' || b.isStatic) continue;
          if (b.x > z.x && b.x < z.x + z.w && b.y > z.y && b.y < z.y + z.h && Math.hypot(b.vx, b.vy) < 45) {
            complete('bin'); break;
          }
        }
      }
    };

    function complete(id) {
      const c = ui.challenges[id];
      c.done = true;
      chalEls[id].classList.add('done');
      chalEls[id].querySelector('.box').textContent = '✓';
      ui.say(c.cheer);
      WW.Audio.pop();
    }

    ui.updateStats = () => {
      const n = world.bodies.filter((b) => !b.isStatic).length;
      $('stats').textContent = n + (n === 1 ? ' thing' : ' things') + ' on the bench';
    };

    return ui;
  }

  return { create };
})();
