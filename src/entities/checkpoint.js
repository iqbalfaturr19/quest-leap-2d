import { CHECKPOINT } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Checkpoint: tiang bendera yang jadi titik respawn setelah disentuh.
 * Hanya checkpoint BARU (belum aktif) yang memindahkan titik respawn, jadi
 * pemain tidak pernah termundur ke checkpoint lama.
 * ------------------------------------------------------------------------- */

export function createCheckpoint(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: CHECKPOINT.width,
    h: CHECKPOINT.height,
    active: false,
    /** waktu untuk animasi kibaran bendera. */
    time: Math.random() * Math.PI * 2,
  };
}

export function updateCheckpoints(checkpoints, dt) {
  for (const checkpoint of checkpoints) checkpoint.time += dt;
}
