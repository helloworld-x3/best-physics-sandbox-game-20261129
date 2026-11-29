// Wobble Works — canvas rendering.
// One job: draw the workshop — pegboard wall, wooden bench, and every body
// with a material look you can read at a glance. Plus dust when things land
// hard, because physics you cannot feel is just maths.

WW.Render = (() => {
  const effects = { particles: [], flashes: [] };

  function dust(x, y, strength) {
    const n = Math.min(10, 3 + strength / 60);
    for (let i = 0; i < n; i++) {
      effects.particles.push({
        x: x + (Math.random() - 0.5) * 18, y: y - 2,
        vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 70 - 10,
        life: 0.55 + Math.random() * 0.3, age: 0, r: 3 + Math.random() * 5,
        kind: 'dust',
      });
    }
  }

  function boom(x, y, radius) {
    effects.flashes.push({ x, y, r: radius * 0.4, max: radius, age: 0, life: 0.28 });
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 320;
      effects.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0.4 + Math.random() * 0.35, age: 0, r: 2 + Math.random() * 3.5,
        kind: 'spark',
      });
    }
  }

  function stepEffects(dt) {
    for (const p of effects.particles) {
      p.age += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'dust') { p.vx *= 0.94; p.vy -= 12 * dt; }
      else { p.vy += 500 * dt; }
    }
    effects.particles = effects.particles.filter((p) => p.age < p.life);
    for (const f of effects.flashes) f.age += dt;
    effects.flashes = effects.flashes.filter((f) => f.age < f.life);
  }

  function drawBackground(ctx, world) {
    const W = world.width, H = world.height, floorY = world.floorY;
    // Pegboard wall.
    ctx.fillStyle = '#e9dcbc';
    ctx.fillRect(0, 0, W, floorY);
    ctx.fillStyle = 'rgba(146, 116, 66, 0.35)';
    for (let x = 18; x < W; x += 36) {
      for (let y = 16; y < floorY - 8; y += 36) {
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    // A taped-up note and a hanging wrench silhouette, for workshop cred.
    ctx.save();
    ctx.translate(W - 120, 54); ctx.rotate(-0.05);
    ctx.fillStyle = '#fdf6dd'; ctx.fillRect(-44, -30, 88, 62);
    ctx.strokeStyle = '#c9b48a'; ctx.strokeRect(-44, -30, 88, 62);
    ctx.fillStyle = '#5a4632'; ctx.font = '11px Georgia, serif';
    ctx.fillText('to do:', -36, -10);
    ctx.fillText('1. stack it', -36, 6);
    ctx.fillText('2. knock it', -36, 22);
    ctx.fillStyle = '#c2452d'; ctx.beginPath(); ctx.arc(0, -30, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Bench: top slab with grain, then the darker front face.
    ctx.fillStyle = '#9a6a38';
    ctx.fillRect(0, floorY, W, 10);
    ctx.fillStyle = '#7c5227';
    ctx.fillRect(0, floorY + 10, W, H - floorY);
    ctx.strokeStyle = 'rgba(60, 38, 14, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const y = floorY + 20 + i * 11;
      ctx.beginPath(); ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.3, y + 3, W * 0.6, y - 3, W, y + 1);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 240, 200, 0.5)';
    ctx.fillRect(0, floorY, W, 2);
  }

  function drawBody(ctx, b) {
    const mat = WW.MATERIALS[b.material];
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    // Soft shadow is drawn unrotated in draw(); here just the body.
    if (b.shape === 'circle') {
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2);
      ctx.fillStyle = b.buoyant ? '#e4572e' : mat.fill;
      ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = b.buoyant ? '#9c3315' : mat.edge; ctx.stroke();
      if (b.buoyant) {
        ctx.beginPath(); ctx.arc(-b.r * 0.3, -b.r * 0.35, b.r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
        ctx.fillStyle = '#9c3315';
        ctx.beginPath(); ctx.moveTo(-4, b.r); ctx.lineTo(4, b.r); ctx.lineTo(0, b.r + 9); ctx.fill();
      } else if (b.tag === 'car') {
        // Wheel spokes, so rotation reads.
        ctx.strokeStyle = mat.edge; ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI * 2 / 3;
          ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * b.r * 0.85, Math.sin(a) * b.r * 0.85); ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fillStyle = mat.edge; ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(-b.r * 0.32, -b.r * 0.32, b.r * 0.3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, b.r * 0.62, 0.3, 2.2); ctx.stroke();
      }
    } else {
      const w = b.hw * 2, h = b.hh * 2;
      ctx.fillStyle = b.isStatic ? '#8d6a42' : mat.fill;
      ctx.fillRect(-b.hw, -b.hh, w, h);
      ctx.lineWidth = 2.5; ctx.strokeStyle = b.isStatic ? '#5f4525' : mat.edge;
      ctx.strokeRect(-b.hw, -b.hh, w, h);
      if (b.isStatic) {
        ctx.strokeStyle = 'rgba(50,32,10,0.4)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-b.hw + 4, 0); ctx.lineTo(b.hw - 4, 0); ctx.stroke();
      } else if (b.material === 'pine') {
        ctx.strokeStyle = 'rgba(122, 74, 28, 0.45)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-b.hw + 5, -b.hh * 0.35); ctx.lineTo(b.hw - 5, -b.hh * 0.3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-b.hw + 5, b.hh * 0.4); ctx.lineTo(b.hw - 5, b.hh * 0.32); ctx.stroke();
      } else if (b.material === 'steel') {
        ctx.fillStyle = 'rgba(70,80,90,0.55)';
        for (const [cx, cy] of [[-b.hw + 7, -b.hh + 7], [b.hw - 7, -b.hh + 7], [-b.hw + 7, b.hh - 7], [b.hw - 7, b.hh - 7]]) {
          ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(-b.hw + 3, -b.hh + 3, w - 6, 4);
      } else if (b.material === 'ice') {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-b.hw * 0.5, b.hh * 0.6); ctx.lineTo(b.hw * 0.1, -b.hh * 0.55); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b.hw * 0.55, b.hh * 0.5); ctx.lineTo(b.hw * 0.2, -b.hh * 0.1); ctx.stroke();
      } else if (b.material === 'sponge') {
        ctx.fillStyle = 'rgba(160, 110, 10, 0.35)';
        const seed = b.id * 37;
        for (let i = 0; i < 6; i++) {
          const px = ((seed * (i + 3)) % 97) / 97 * w - b.hw * 0.8;
          const py = ((seed * (i + 7)) % 89) / 89 * h - b.hh * 0.8;
          ctx.beginPath(); ctx.arc(px * 0.8, py * 0.8, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      } else if (b.material === 'rubber') {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(-b.hw + 4, -b.hh + 4, w - 8, 6);
      }
    }
    ctx.restore();
  }

  function drawShadow(ctx, world, b) {
    if (b.isStatic) return;
    const hAbove = Math.max(0, world.floorY - (b.y + (b.r || b.hh)));
    const t = Math.max(0.25, 1 - hAbove / 420);
    ctx.save();
    ctx.fillStyle = `rgba(50, 32, 8, ${0.26 * t})`;
    ctx.beginPath();
    ctx.ellipse(b.x, world.floorY + 4, (b.r || b.hw) * (0.7 + 0.4 * t), 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOverlay(ctx, world, ui) {
    // Bin zone (Bin shot scene).
    if (world.binZone) {
      const z = world.binZone;
      ctx.save();
      ctx.strokeStyle = '#c2452d'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]);
      ctx.strokeRect(z.x, z.y, z.w, z.h);
      ctx.setLineDash([]);
      ctx.fillStyle = '#c2452d'; ctx.font = 'bold 12px Georgia, serif';
      ctx.fillText('THE CRATE', z.x + 14, z.y - 8);
      ctx.restore();
    }
    // Tower height marker for the High-rise challenge.
    if (!ui.challenges.highrise.done) {
      const y = world.floorY - 300;
      ctx.save();
      ctx.strokeStyle = 'rgba(90, 70, 40, 0.65)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(world.width - 8, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(90, 70, 40, 0.9)'; ctx.font = '11px Georgia, serif';
      ctx.fillText('high-rise line — stack past this', 12, y - 6);
      ctx.restore();
    }
    // Grab spring.
    if (world.grab) {
      ctx.save();
      ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(world.grab.body.x + world.grab.lx, world.grab.body.y + world.grab.ly);
      ctx.lineTo(world.grab.tx, world.grab.ty); ctx.stroke();
      ctx.beginPath(); ctx.arc(world.grab.tx, world.grab.ty, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#c2452d'; ctx.fill();
      ctx.restore();
    }
    // Cannon aim.
    if (ui.aim) {
      const { x, y, dx, dy } = ui.aim;
      ctx.save();
      ctx.strokeStyle = '#c2452d'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dx * 2.2, y - dy * 2.2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#4c4f57'; ctx.fill();
      ctx.strokeStyle = '#26282e'; ctx.stroke();
      ctx.restore();
    }
    // Plank preview.
    if (ui.plankStart && ui.mouse) {
      ctx.save();
      ctx.strokeStyle = 'rgba(138, 90, 43, 0.8)'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(ui.plankStart.x, ui.plankStart.y);
      ctx.lineTo(ui.mouse.x, ui.mouse.y); ctx.stroke();
      ctx.restore();
    }
  }

  function drawEffects(ctx) {
    for (const f of effects.flashes) {
      const t = f.age / f.life;
      ctx.save();
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r + (f.max - f.r) * t, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 170, 60, ${0.5 * (1 - t)})`; ctx.fill();
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.5 * (1 - t) + 6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 230, 160, ${0.8 * (1 - t)})`; ctx.fill();
      ctx.restore();
    }
    for (const p of effects.particles) {
      const t = 1 - p.age / p.life;
      ctx.save();
      ctx.fillStyle = p.kind === 'dust' ? `rgba(178, 148, 102, ${0.5 * t})` : `rgba(255, 150, 50, ${0.9 * t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.kind === 'dust' ? (1.6 - t * 0.6) : 1), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function draw(ctx, world, ui) {
    drawBackground(ctx, world);
    for (const b of world.bodies) drawShadow(ctx, world, b);
    for (const b of world.bodies) if (b.isStatic && b.tag !== 'room') drawBody(ctx, b);
    for (const b of world.bodies) if (!b.isStatic) drawBody(ctx, b);
    drawOverlay(ctx, world, ui);
    drawEffects(ctx);
  }

  return { draw, dust, boom, stepEffects, effects };
})();
