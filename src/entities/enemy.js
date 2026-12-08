import { ENEMY, ENEMY_AI, PHYSICS } from '../core/config.js';
import { moveBody, isGroundAt } from '../world/collision.js';

/* ---------------------------------------------------------------------------
 * Musuh jamur ungu: patroli bolak-balik, berbalik di tepi pijakan atau saat
 * menabrak dinding. Tumbukan dengan pemain ditangani main.js (stomp / damage).
 * ------------------------------------------------------------------------- */

export function createEnemy(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: ENEMY.width,
    h: ENEMY.height,
    vx: 0,
    vy: 0,
    dir: spawn.dir >= 0 ? 1 : -1,
    onGround: false,
    hits: [],
    walkTime: 0,
    flatTimer: 0,
    state: 'walk', // walk | squashed
    dead: false,

    /** Gepeng: berhenti berjalan, lalu hilang setelah flattenTime. */
    squash() {
      if (this.state !== 'walk') return;
      this.state = 'squashed';
      this.flatTimer = ENEMY_AI.flattenTime;
      this.vx = 0;
      this.vy = 0;
    },

    update(dt, world) {
      if (this.state === 'squashed') {
        this.flatTimer -= dt;
        if (this.flatTimer <= 0) this.dead = true;
        return;
      }

      this.vy += PHYSICS.gravity * dt;
      if (this.vy > PHYSICS.maxFall) this.vy = PHYSICS.maxFall;
      this.vx = this.dir * ENEMY_AI.patrolSpeed;

      moveBody(this, world, dt);

      // Berbalik saat menabrak dinding / sisi solid (crate, brick, pipe).
      for (const hit of this.hits) {
        if (hit.side === 'left') {
          this.dir = 1;
          break;
        }
        if (hit.side === 'right') {
          this.dir = -1;
          break;
        }
      }

      // Berbalik saat tepi pijakan habis (probe ke bawah di depan kaki).
      if (this.onGround) {
        const probeX =
          this.dir > 0
            ? this.x + this.w + ENEMY_AI.edgeProbeAhead
            : this.x - ENEMY_AI.edgeProbeAhead;
        const probeY = this.y + this.h + 2;
        if (!isGroundAt(world, probeX, probeY)) this.dir *= -1;
      }

      this.walkTime += dt;
    },
  };
}
