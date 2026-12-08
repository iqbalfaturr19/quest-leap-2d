import { SPIKES } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Duri rimba. Tiga mode:
 *   - 'static': sudah terlihat dari awal (bahaya yang adil)
 *   - 'pop'   : tersembunyi di tanah, menerkam saat pemain mendekat
 *   - 'burst' : dipicu langsung (mis. brick terkutuk), tanpa syarat jarak
 *
 * Semua animasi hanya mengubah tinggi munculnya (offset 0..1); hitbox mengikuti
 * sehingga pemain tidak bisa mati oleh duri yang masih di dalam tanah.
 * ------------------------------------------------------------------------- */

export function createSpike(spawn) {
  const statis = spawn.mode === 'static';

  return {
    x: spawn.x,
    y: spawn.y,
    w: SPIKES.width,
    h: SPIKES.height,
    mode: spawn.mode ?? 'pop',
    /** hidden | delay | rising | up */
    phase: statis ? 'up' : 'hidden',
    /** 0 = tenggelam penuh, 1 = berdiri penuh. */
    offset: statis ? 1 : 0,
    timer: 0,
    delay: spawn.delay ?? SPIKES.triggerDelay,
    triggered: statis,
    /** Titik tanah untuk gambar (dasar duri tidak ikut bergerak). */
    baseY: spawn.y + SPIKES.height,

    /**
     * Kotak bahaya saat ini: setinggi duri yang benar-benar terlihat (separuh
     * bawah sprite) dan sedikit lebih ramping dari kotak gambarnya, jadi baru
     * menyentuh saat ujung duri tersentuh.
     */
    hitbox() {
      const height = this.h * SPIKES.hitboxHeight * this.offset;
      return {
        x: this.x + SPIKES.hitboxInset,
        y: this.baseY - height,
        w: this.w - SPIKES.hitboxInset * 2,
        h: height,
      };
    },

    /** Kembalikan duri pop ke kondisi awal (dipakai saat respawn). */
    reset() {
      if (this.mode !== 'pop') return;
      this.phase = 'hidden';
      this.offset = 0;
      this.timer = 0;
      this.triggered = false;
    },

    update(dt, player) {
      switch (this.phase) {
        case 'hidden': {
          this.offset = Math.max(0, this.offset - dt / SPIKES.retractTime);

          const dx = player
            ? Math.abs(player.x + player.w / 2 - (this.x + this.w / 2))
            : Number.POSITIVE_INFINITY;

          // Duri pop yang sudah turun penuh siap menerkam lagi setelah pemain
          // keluar jangkauan — kalau tidak, jebakan yang sama hanya sekali
          // muncul lalu jadi hiasan retakan selamanya.
          if (this.triggered) {
            if (this.mode === 'pop' && this.offset <= 0 && dx > SPIKES.triggerRange) {
              this.triggered = false;
            }
            return;
          }

          if (this.mode === 'static') return;

          if (this.mode === 'burst') {
            this.triggered = true;
            this.phase = 'delay';
            this.timer = this.delay;
            return;
          }

          if (dx <= SPIKES.triggerRange) {
            this.triggered = true;
            this.phase = 'delay';
            this.timer = this.delay;
          }
          break;
        }

        case 'delay':
          this.timer -= dt;
          if (this.timer <= 0) this.phase = 'rising';
          break;

        case 'rising':
          this.offset = Math.min(1, this.offset + dt / SPIKES.riseTime);
          if (this.offset >= 1) {
            this.phase = 'up';
            this.timer = SPIKES.holdTime;
          }
          break;

        case 'up':
          if (this.mode === 'static') return;
          this.timer -= dt;
          if (this.timer <= 0) this.phase = 'hidden';
          break;

        default:
          break;
      }
    },
  };
}
