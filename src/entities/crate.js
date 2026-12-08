import { CRATE, STAR } from '../core/config.js';
import { createStar } from './star.js';

/* ---------------------------------------------------------------------------
 * Crate spiral: solid, disundul dari bawah -> bump + bintang keluar (sekali).
 * Brick memakai bump yang sama, hanya tanpa bintang.
 * ------------------------------------------------------------------------- */

/** Mengembalikan true bila crate belum pernah dipakai (bintang keluar). */
export function bumpCrate(crate, stars) {
  crate.bump = 1;
  if (crate.used) return false;

  crate.used = true;
  stars.push(
    createStar(
      {
        x: crate.x + crate.w / 2 - STAR.size / 2,
        y: crate.y - STAR.size * 0.5,
      },
      { pop: true, baseY: crate.y - STAR.popHeight },
    ),
  );
  return true;
}

/** Animasi bump 1 -> 0 untuk crate & brick (durasi CRATE.bumpTime). */
export function updateBlockBumps(world, dt) {
  const decay = dt / CRATE.bumpTime;

  for (const crate of world.crates) {
    if (crate.bump > 0) crate.bump = Math.max(0, crate.bump - decay);
  }
  for (const brick of world.bricks) {
    if (brick.bump > 0) brick.bump = Math.max(0, brick.bump - decay);
  }
}
