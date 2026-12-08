import { HUNTER } from '../core/config.js';
import { isGroundAt } from '../world/collision.js';

/* ---------------------------------------------------------------------------
 * Kotak pemburu (trap dari sketsa pemain): crate spiral yang bangun saat
 * pemain mendekat lalu merayap ke arahnya. Selama tidur ia tampil identik
 * dengan crate biasa, jadi tidak terlihat sebagai bahaya.
 *
 * Aturan keadilan:
 *   - mata terbuka (wakeDelay) sebelum bergerak;
 *   - lebih lambat dari lari pemain (150 vs 320/470);
 *   - berhenti di tepi jurang dan saat menabrak solid;
 *   - bisa dilompati (tinggi 56 px) dan ditinggal (sleepRange).
 * ------------------------------------------------------------------------- */

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createHunter(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: HUNTER.size,
    h: HUNTER.size,
    homeX: spawn.x,
    speed: spawn.speed ?? HUNTER.speed,
    /** idle | wake | chase | home */
    state: 'idle',
    wakeTimer: 0,
    dir: -1,
    time: 0,
    /** 0..1 = seberapa "terbuka" matanya (untuk render). */
    awake: 0,

    reset() {
      this.x = this.homeX;
      this.state = 'idle';
      this.wakeTimer = 0;
      this.awake = 0;
      this.time = 0;
      this.dir = -1;
    },

    hitbox() {
      return { x: this.x + 6, y: this.y + 6, w: this.w - 12, h: this.h - 8 };
    },

    update(dt, player, world) {
      this.time += dt;

      const dx = player.x + player.w / 2 - (this.x + this.w / 2);
      const dist = Math.abs(dx);
      /** Hanya mengejar pemain di ketinggian yang sama (satu permukaan). */
      const sameLevel = Math.abs(player.y + player.h - (this.y + this.h)) < 240;

      switch (this.state) {
        case 'idle':
          this.awake = Math.max(0, this.awake - dt * 3);
          if (dist <= HUNTER.wakeRange && sameLevel) {
            this.state = 'wake';
            this.wakeTimer = HUNTER.wakeDelay;
            this.dir = dx >= 0 ? 1 : -1;
          }
          return;

        case 'wake':
          this.awake = Math.min(1, this.awake + dt * 6);
          this.wakeTimer -= dt;
          this.dir = dx >= 0 ? 1 : -1;
          if (this.wakeTimer <= 0) this.state = 'chase';
          return;

        case 'chase': {
          if (dist > HUNTER.sleepRange || !sameLevel) {
            this.state = 'home';
            return;
          }
          this.dir = dx >= 0 ? 1 : -1;
          const speed = this.speed * (dist < HUNTER.slowRange ? 0.45 : 1);
          this.step(dt, speed, world);
          return;
        }

        case 'home': {
          const homeDx = this.homeX - this.x;
          if (Math.abs(homeDx) <= 1.5) {
            this.state = 'idle';
            return;
          }
          this.dir = homeDx >= 0 ? 1 : -1;
          this.awake = Math.max(0.35, this.awake - dt * 2);
          if (!this.step(dt, HUNTER.returnSpeed, world)) this.state = 'idle';
          return;
        }

        default:
          break;
      }
    },

    /** Mengembalikan false bila jalannya terhalang (tepi jurang / solid). */
    step(dt, speed, world) {
      const nextX = this.x + this.dir * speed * dt;

      // Tepi jurang: probe ke bawah di depan kaki.
      const footX = this.dir > 0 ? nextX + this.w + 2 : nextX - 2;
      if (!isGroundAt(world, footX, this.y + this.h + 4, 6)) return false;

      // Dinding: crate, brick, pipa, tanah yang lebih tinggi.
      const box = { x: nextX, y: this.y, w: this.w, h: this.h };
      for (const solid of world.solids) {
        if (solid.gone) continue;
        if (overlaps(box, solid)) return false;
      }

      this.x = nextX;
      return true;
    },
  };
}
