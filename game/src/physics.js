// Wobble Works — the physics engine.
// One job: step the world. Rigid boxes and circles, impulse collisions with
// friction and bounce, distance joints (car axles), a mouse spring, and
// explosions. No libraries; this is the whole engine, small enough to read.

WW.Physics = (() => {
  let nextId = 1;

  function makeBody(opts) {
    const mat = WW.MATERIALS[opts.material || 'pine'];
    const b = {
      id: nextId++,
      shape: opts.shape, // 'box' | 'circle'
      x: opts.x, y: opts.y,
      vx: opts.vx || 0, vy: opts.vy || 0,
      angle: opts.angle || 0, va: opts.va || 0,
      hw: opts.hw || 0, hh: opts.hh || 0, r: opts.r || 0,
      material: opts.material || 'pine',
      isStatic: !!opts.isStatic,
      buoyant: !!opts.buoyant,
      tag: opts.tag || '',
      bornAt: performance.now(),
      startAngle: opts.angle || 0,
      startY: opts.y,
    };
    if (b.isStatic) {
      b.invMass = 0; b.invInertia = 0; b.mass = 0;
    } else if (b.shape === 'circle') {
      const area = Math.PI * b.r * b.r;
      b.mass = area * mat.density * 0.001;
      b.inertia = 0.5 * b.mass * b.r * b.r;
      b.invMass = 1 / b.mass; b.invInertia = 1 / b.inertia;
    } else {
      const w = b.hw * 2, h = b.hh * 2;
      b.mass = w * h * mat.density * 0.001;
      b.inertia = (b.mass * (w * w + h * h)) / 12;
      b.invMass = 1 / b.mass; b.invInertia = 1 / b.inertia;
    }
    b.friction = mat.friction;
    b.restitution = mat.restitution;
    return b;
  }

  function vertices(b) {
    const c = Math.cos(b.angle), s = Math.sin(b.angle);
    const pts = [];
    for (const [lx, ly] of [[-b.hw, -b.hh], [b.hw, -b.hh], [b.hw, b.hh], [-b.hw, b.hh]]) {
      pts.push([b.x + lx * c - ly * s, b.y + lx * s + ly * c]);
    }
    return pts;
  }

  function pointInBox(px, py, b) {
    const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
    const dx = px - b.x, dy = py - b.y;
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    return Math.abs(lx) <= b.hw && Math.abs(ly) <= b.hh;
  }

  // Every collide* returns {nx, ny, depth, px, py} with the normal pointing
  // from the first body toward the second, or null when they do not touch.

  function collideCircleCircle(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const rr = a.r + b.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return null;
    const d = Math.sqrt(d2) || 0.001;
    const nx = dx / d, ny = dy / d;
    return { nx, ny, depth: rr - d, px: a.x + nx * a.r, py: a.y + ny * a.r };
  }

  function collideCircleBox(circle, box, flip) {
    const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
    const dx = circle.x - box.x, dy = circle.y - box.y;
    let lx = dx * c - dy * s, ly = dx * s + dy * c;
    const qx = Math.max(-box.hw, Math.min(box.hw, lx));
    const qy = Math.max(-box.hh, Math.min(box.hh, ly));
    let nlx, nly, depth, px, py;
    if (qx === lx && qy === ly) {
      // Centre inside the box: push out through the nearest face.
      const left = lx + box.hw, right = box.hw - lx, top = ly + box.hh, bot = box.hh - ly;
      const m = Math.min(left, right, top, bot);
      if (m === left) { nlx = -1; nly = 0; depth = left + circle.r; px = box.x; py = circle.y; }
      else if (m === right) { nlx = 1; nly = 0; depth = right + circle.r; px = box.x; py = circle.y; }
      else if (m === top) { nlx = 0; nly = -1; depth = top + circle.r; px = circle.x; py = box.y; }
      else { nlx = 0; nly = 1; depth = bot + circle.r; px = circle.x; py = box.y; }
    } else {
      const ddx = lx - qx, ddy = ly - qy;
      const d = Math.hypot(ddx, ddy);
      if (d >= circle.r) return null;
      nlx = ddx / (d || 1); nly = ddy / (d || 1);
      depth = circle.r - d;
      const wc = Math.cos(box.angle), ws = Math.sin(box.angle);
      px = box.x + qx * wc - qy * ws; py = box.y + qx * ws + qy * wc;
    }
    const wc = Math.cos(box.angle), ws = Math.sin(box.angle);
    let nx = nlx * wc - nly * ws, ny = nlx * ws + nly * wc;
    // Normal here points box -> circle. collide() wants first -> second.
    if (!flip) { nx = -nx; ny = -ny; }
    return { nx, ny, depth, px, py };
  }

  function collideBoxBox(a, b) {
    const axes = [];
    for (const bdy of [a, b]) {
      const c = Math.cos(bdy.angle), s = Math.sin(bdy.angle);
      axes.push([c, s], [-s, c]);
    }
    const dx = b.x - a.x, dy = b.y - a.y;
    let bestDepth = Infinity, bestNx = 0, bestNy = 0;
    for (const [ax, ay] of axes) {
      const dist = dx * ax + dy * ay;
      const ra = a.hw * Math.abs(ax * Math.cos(a.angle) + ay * Math.sin(a.angle))
               + a.hh * Math.abs(-ax * Math.sin(a.angle) + ay * Math.cos(a.angle));
      const rb = b.hw * Math.abs(ax * Math.cos(b.angle) + ay * Math.sin(b.angle))
               + b.hh * Math.abs(-ax * Math.sin(b.angle) + ay * Math.cos(b.angle));
      const overlap = ra + rb - Math.abs(dist);
      if (overlap < 0) return null;
      if (overlap < bestDepth) {
        bestDepth = overlap;
        const sign = dist < 0 ? -1 : 1;
        bestNx = ax * sign; bestNy = ay * sign;
      }
    }
    // Contact point: average of each box's corners inside the other box.
    let sx = 0, sy = 0, n = 0;
    for (const [px, py] of vertices(a)) if (pointInBox(px, py, b)) { sx += px; sy += py; n++; }
    for (const [px, py] of vertices(b)) if (pointInBox(px, py, a)) { sx += px; sy += py; n++; }
    const px = n ? sx / n : (a.x + b.x) / 2;
    const py = n ? sy / n : (a.y + b.y) / 2;
    return { nx: bestNx, ny: bestNy, depth: bestDepth, px, py };
  }

  function collide(a, b) {
    if (a.shape === 'circle' && b.shape === 'circle') return collideCircleCircle(a, b);
    if (a.shape === 'box' && b.shape === 'box') return collideBoxBox(a, b);
    if (a.shape === 'circle' && b.shape === 'box') return collideCircleBox(a, b, false);
    return collideCircleBox(b, a, true);
  }

  function applyImpulse(b, jx, jy, px, py) {
    if (b.invMass === 0) return;
    b.vx += jx * b.invMass;
    b.vy += jy * b.invMass;
    const rx = px - b.x, ry = py - b.y;
    b.va += (rx * jy - ry * jx) * b.invInertia;
  }

  function solveContact(ct, a, b, onImpact) {
    const { nx, ny, px, py } = ct;
    const rax = px - a.x, ray = py - a.y;
    const rbx = px - b.x, rby = py - b.y;
    const rvx = (b.vx - b.va * rby) - (a.vx - a.va * ray);
    const rvy = (b.vy + b.va * rbx) - (a.vy + a.va * rax);
    const vn = rvx * nx + rvy * ny;
    const raCn = rax * ny - ray * nx, rbCn = rbx * ny - rby * nx;
    const massN = a.invMass + b.invMass + raCn * raCn * a.invInertia + rbCn * rbCn * b.invInertia;
    if (massN === 0) return;
    if (vn < 0) {
      const e = vn < -70 ? Math.max(a.restitution, b.restitution) : 0;
      const j = (-(1 + e) * vn) / massN;
      applyImpulse(a, -j * nx, -j * ny, px, py);
      applyImpulse(b, j * nx, j * ny, px, py);
      if (onImpact && vn < -190) onImpact(px, py, -vn);
      // Friction, recomputed with the post-bounce relative velocity.
      const rvx2 = (b.vx - b.va * rby) - (a.vx - a.va * ray);
      const rvy2 = (b.vy + b.va * rbx) - (a.vy + a.va * rax);
      const tx = -ny, ty = nx;
      const vt = rvx2 * tx + rvy2 * ty;
      const raCt = rax * ty - ray * tx, rbCt = rbx * ty - rby * tx;
      const massT = a.invMass + b.invMass + raCt * raCt * a.invInertia + rbCt * rbCt * b.invInertia;
      let jt = massT > 0 ? -vt / massT : 0;
      const mu = Math.sqrt(a.friction * b.friction);
      jt = Math.max(-mu * j, Math.min(mu * j, jt));
      applyImpulse(a, -jt * tx, -jt * ty, px, py);
      applyImpulse(b, jt * tx, jt * ty, px, py);
    }
  }

  function solveJoint(jt) {
    const a = jt.a, b = jt.b;
    const ax = a.x + jt.ax, ay = a.y + jt.ay; // anchor points are body centres here
    const bx = b.x + jt.bx, by = b.y + jt.by;
    const dx = bx - ax, dy = by - ay;
    const d = Math.hypot(dx, dy) || 0.001;
    const diff = (d - jt.length) / d;
    const total = a.invMass + b.invMass;
    if (total === 0) return;
    const corr = 0.85;
    a.x += dx * diff * (a.invMass / total) * corr;
    a.y += dy * diff * (a.invMass / total) * corr;
    b.x -= dx * diff * (b.invMass / total) * corr;
    b.y -= dy * diff * (b.invMass / total) * corr;
  }

  function step(world, dt, onImpact) {
    const sub = 3;
    const sdt = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (const b of world.bodies) {
        if (b.invMass === 0) continue;
        const g = b.buoyant ? -world.gravity.y * 1.12 : world.gravity.y;
        b.vx += world.gravity.x * sdt;
        b.vy += g * sdt;
        if (b.buoyant) { b.vx *= 0.995; b.vy *= 0.985; }
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;
        b.angle += b.va * sdt;
        b.va *= 0.999;
      }
      // Mouse spring: pull the grabbed point toward the cursor.
      if (world.grab && world.grab.body.invMass > 0) {
        const b = world.grab.body;
        const gx = b.x + world.grab.lx, gy = b.y + world.grab.ly;
        const k = 26, damp = 7.5;
        let fx = (world.grab.tx - gx) * k - b.vx * damp;
        let fy = (world.grab.ty - gy) * k - b.vy * damp;
        const cap = 2600 * b.mass;
        const fm = Math.hypot(fx, fy);
        if (fm > cap) { fx = fx / fm * cap; fy = fy / fm * cap; }
        // Force over this substep, handed to the impulse solver as an impulse.
        applyImpulse(b, fx * sdt, fy * sdt, gx, gy);
      }
      const contacts = [];
      const bs = world.bodies;
      for (let i = 0; i < bs.length; i++) {
        for (let j = i + 1; j < bs.length; j++) {
          const a = bs[i], b = bs[j];
          if (a.invMass === 0 && b.invMass === 0) continue;
          const rr = (a.r || (a.hw + a.hh)) + (b.r || (b.hw + b.hh));
          const ddx = b.x - a.x, ddy = b.y - a.y;
          if (ddx * ddx + ddy * ddy > rr * rr * 1.6) continue;
          const ct = collide(a, b);
          if (ct) contacts.push({ ct, a, b });
        }
      }
      for (let iter = 0; iter < 6; iter++) {
        for (const { ct, a, b } of contacts) solveContact(ct, a, b, iter === 0 ? onImpact : null);
        for (const jt of world.joints) solveJoint(jt);
      }
      for (const { ct, a, b } of contacts) {
        const total = a.invMass + b.invMass;
        if (total === 0) continue;
        const corr = Math.max(ct.depth - 0.4, 0) * 0.65 / total;
        a.x -= ct.nx * corr * a.invMass; a.y -= ct.ny * corr * a.invMass;
        b.x += ct.nx * corr * b.invMass; b.y += ct.ny * corr * b.invMass;
      }
    }
  }

  function explode(world, x, y, radius, power, effects) {
    for (const b of world.bodies) {
      if (b.invMass === 0) continue;
      const dx = b.x - x, dy = b.y - y;
      const d = Math.hypot(dx, dy);
      if (d > radius) continue;
      const fall = 1 - d / radius;
      const nx = d > 1 ? dx / d : 0, ny = d > 1 ? dy / d : -1;
      // Kick speed falls off with distance and with the body's mass; the
      // upward bias is what makes booms feel like booms instead of shoves.
      const kick = power * 62 * fall / Math.max(b.mass, 0.35);
      b.vx += nx * kick;
      b.vy += ny * kick - 0.38 * power * 62 * fall / Math.max(b.mass, 0.35);
      b.va += (Math.random() - 0.5) * 6 * fall;
    }
    if (effects) effects.boom(x, y, radius);
  }

  return { makeBody, step, explode, vertices };
})();
