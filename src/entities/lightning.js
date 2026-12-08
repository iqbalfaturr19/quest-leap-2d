import { LIGHTNING } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Petir langit Stage 3. Siklus tetap dan tidak mengejar pemain:
 *   idle -> warn (cincin di tanah + percikan tipis) -> strike (sambaran) -> idle
 * Hanya fase strike yang punya kotak bahaya, jadi pemain bisa membaca polanya.
 * ------------------------------------------------------------------------- */

const IDLE_TIME = LIGHTNING.cycle - LIGHTNING.warnTime - LIGHTNING.strikeTime;

export function createLightning(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: LIGHTNING.width,
    h: LIGHTNING.height,
    /** idle | warn | strike */
    state: 'idle',
    /** Sisa waktu di fase sekarang (detik). */
    timer: Math.max(0.2, IDLE_TIME + (spawn.phase ?? 0)),

    reset() {
      this.state = 'idle';
      this.timer = Math.max(0.2, IDLE_TIME + (spawn.phase ?? 0));
    },

    update(dt) {
      this.timer -= dt;
      if (this.timer > 0) return;

      if (this.state === 'idle') {
        this.state = 'warn';
        this.timer += LIGHTNING.warnTime;
      } else if (this.state === 'warn') {
        this.state = 'strike';
        this.timer += LIGHTNING.strikeTime;
      } else {
        this.state = 'idle';
        this.timer += IDLE_TIME;
      }
    },

    /** Kotak bahaya hanya saat sambaran. */
    hitbox() {
      if (this.state !== 'strike') return null;
      return { x: this.x + 8, y: this.y - this.h, w: this.w - 16, h: this.h };
    },
  };
}
