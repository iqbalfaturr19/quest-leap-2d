import { CRYSTAL } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Kelelawar gua Stage 2 (dulu kristal penyembur sinar). Siklus tetap dan tidak
 * mengejar pemain:
 *   idle -> bertengger di atas jurang SEBELAH KANAN pilar, mengepak lambat
 *   warn -> mengepak cepat sebagai ancang-ancang
 *   fly  -> terbang MELINTAS dari kanan ke kiri, rendah di atas permukaan pilar
 * Kotak bahaya mengikuti badan kelelawar dan hanya hidup saat terbang, jadi
 * pemain bisa melompatinya — tidak ada lagi gerak naik-turun.
 * ------------------------------------------------------------------------- */

/** Ukuran kotak bahaya badan kelelawar (px). */
const BAT_HITBOX = Object.freeze({ w: 28, h: 22 });

export function createCrystal(spawn) {
  /** Titik masuk (kanan) dan titik keluar (kiri) jalur terbang. */
  const startX = spawn.x;
  const endX = spawn.endX ?? spawn.x - 320;
  /** Garis terbang: rendah di atas permukaan pilar. */
  const laneY = spawn.y - CRYSTAL.flyHeight;
  const idleTimer = () => Math.max(0.2, CRYSTAL.idleTime + (spawn.phase ?? 0));

  return {
    /** Titik masuk, titik keluar, dan ketinggian jalur terbang. */
    x: startX,
    endX,
    laneY,
    /** Permukaan pilar, dipakai menggambar jalur terbang. */
    y: spawn.y,
    /** idle | warn | fly */
    state: 'idle',
    timer: idleTimer(),
    /** Waktu lokal untuk animasi (detik). */
    time: 0,
    /** Posisi horizontal badan kelelawar (px dunia). */
    batX: startX,

    reset() {
      this.state = 'idle';
      this.timer = idleTimer();
      this.time = 0;
      this.batX = startX;
    },

    update(dt) {
      this.time += dt;

      // Terbang: lurus ke kiri sampai lewat tepi kiri pilar, lalu bertengger
      // lagi di titik masuk.
      if (this.state === 'fly') {
        this.batX -= CRYSTAL.flySpeed * dt;
        if (this.batX <= endX) {
          this.batX = startX;
          this.state = 'idle';
          this.timer = CRYSTAL.idleTime;
        }
        return;
      }

      this.timer -= dt;
      if (this.timer > 0) return;

      if (this.state === 'idle') {
        this.state = 'warn';
        this.timer = CRYSTAL.warnTime;
      } else {
        this.state = 'fly';
        this.timer = 0;
        this.batX = startX;
      }
    },

    /** Posisi badan kelelawar di dunia (titik tengah sprite). */
    batPose() {
      if (this.state === 'fly') return { x: this.batX, y: this.laneY };

      if (this.state === 'warn') {
        // Ancang-ancang: bergetar cepat di titik masuk.
        return { x: this.batX, y: this.laneY + Math.sin(this.time * 24) * 3 };
      }

      // Bertengger: melayang pelan di titik masuk.
      return { x: this.batX, y: this.laneY + Math.sin(this.time * 1.6) * 3 };
    },

    /** Kotak bahaya mengikuti badan kelelawar, hanya saat terbang. */
    hitbox() {
      if (this.state !== 'fly') return null;
      const pose = this.batPose();
      return {
        x: pose.x - BAT_HITBOX.w / 2,
        y: pose.y - BAT_HITBOX.h / 2,
        w: BAT_HITBOX.w,
        h: BAT_HITBOX.h,
      };
    },
  };
}
