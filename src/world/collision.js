import { PHYSICS } from '../core/config.js';

function overlaps(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function stepX(body, dx, world) {
  body.x += dx;
  for (const solid of world.solids) {
    if (solid.gone) continue;
    if (!overlaps(body, solid)) continue;
    if (dx > 0) {
      body.x = solid.x - body.w;
      body.hits.push({ side: 'right', target: solid });
    } else {
      body.x = solid.x + solid.w;
      body.hits.push({ side: 'left', target: solid });
    }
    body.vx = 0;
  }
}

function stepY(body, dy, world) {
  const previousBottom = body.y + body.h;
  body.y += dy;

  for (const solid of world.solids) {
    if (solid.gone) continue;
    if (!overlaps(body, solid)) continue;
    if (dy > 0) {
      body.y = solid.y - body.h;
      body.onGround = true;
      body.hits.push({ side: 'top', target: solid });
    } else {
      body.y = solid.y + solid.h;
      body.hits.push({ side: 'bottom', target: solid });
    }
    body.vy = 0;
  }

  // Pijakan one-way: hanya mendarat dari atas. Dilewati saat entity sedang
  // menjatuhkan diri (ignorePijakan, dipakai tombol turun) atau pijakan
  // rapuh yang sudah hancur.
  if (dy > 0 && !body.ignorePijakan) {
    for (const pijakan of world.pijakan) {
      if (pijakan.gone) continue;
      if (!overlaps(body, pijakan)) continue;
      if (previousBottom <= pijakan.y + 0.5) {
        body.y = pijakan.y - body.h;
        body.vy = 0;
        body.onGround = true;
        body.onOneWay = true;
        body.hits.push({ side: 'top', target: pijakan });
        break;
      }
    }
  }
}

/**
 * Memindahkan body (x, y, vx, vy) dengan substep <= maxSubstep px.
 * Mengisi body.hits = [{ side, target }] dan body.onGround.
 */
export function moveBody(body, world, dt) {
  body.hits.length = 0;
  body.onGround = false;
  body.onOneWay = false;

  const dx = body.vx * dt;
  const dy = body.vy * dt;
  if (dx === 0 && dy === 0) return;

  const longest = Math.max(Math.abs(dx), Math.abs(dy));
  const steps = Math.max(1, Math.ceil(longest / PHYSICS.maxSubstep));
  const stepDeltaX = dx / steps;
  const stepDeltaY = dy / steps;

  for (let i = 0; i < steps; i += 1) {
    // Sumbu X dulu, lalu Y. Kalau vx sudah dinolkan, langkah X berikutnya dilewati.
    if (body.vx !== 0 && stepDeltaX !== 0) stepX(body, stepDeltaX, world);
    if (body.vy !== 0 && stepDeltaY !== 0) stepY(body, stepDeltaY, world);
  }
}

/**
 * Probe tepi (persiapan musuh Fase 2): apakah ada permukaan padat di titik x,y.
 */
export function isGroundAt(world, x, y, tolerance = 4) {
  const inside = (rect) =>
    x >= rect.x &&
    x <= rect.x + rect.w &&
    y >= rect.y - tolerance &&
    y <= rect.y + tolerance;

  for (const solid of world.solids) {
    if (solid.gone) continue;
    if (inside(solid)) return true;
  }
  for (const pijakan of world.pijakan) {
    if (pijakan.gone) continue;
    if (inside(pijakan)) return true;
  }
  return false;
}