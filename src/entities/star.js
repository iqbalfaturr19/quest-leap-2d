import { STAR } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Bintang: melayang (bob) dan berputar. Dua asal:
 *   - spawn statis di level (pop = false)
 *   - keluar dari crate setelah disundul (pop = true, naik lalu melayang)
 * ------------------------------------------------------------------------- */

export function createStar(spawn, { pop = false, baseY = spawn.y } = {}) {
  return {
    x: spawn.x,
    y: spawn.y,
    baseY,
    w: STAR.size,
    h: STAR.size,
    vy: pop ? STAR.popVelocity : 0,
    pop,
    phase: Math.random() * Math.PI * 2,
    spin: Math.random() * Math.PI * 2,
    collected: false,

    /** Posisi vertikal untuk render & hitbox (bob hanya saat sudah melayang). */
    renderY() {
      return this.y + (this.pop ? 0 : Math.sin(this.phase) * STAR.bobAmplitude);
    },

    update(dt) {
      this.phase += dt * STAR.bobSpeed;
      this.spin += dt * STAR.spinSpeed;
      if (!this.pop) return;

      this.vy += STAR.popGravity * dt;
      this.y += this.vy * dt;

      if (this.vy >= 0 && this.y >= this.baseY) {
        this.y = this.baseY;
        this.vy = 0;
        this.pop = false;
      }
    },
  };
}
