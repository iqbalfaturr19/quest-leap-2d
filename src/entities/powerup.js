import { POWER } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Power-up: bola bintang melayang. Diambil = kebal sementara & musuh kalah
 * saat disentuh.
 * ------------------------------------------------------------------------- */

export function createPowerup(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: POWER.width,
    h: POWER.height,
    phase: Math.random() * Math.PI * 2,
    spin: 0,
    collected: false,

    /** Posisi vertikal untuk render & hitbox (dengan bob). */
    renderY() {
      return this.y + Math.sin(this.phase) * POWER.bobAmplitude;
    },

    update(dt) {
      this.phase += dt * POWER.bobSpeed;
      this.spin += dt * POWER.spinSpeed;
    },
  };
}
