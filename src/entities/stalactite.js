import { STALACTITE } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Stalaktit gua (trap Stage 2). Menggantung di langit-langit; saat pemain
 * lewat di bawahnya ia bergetar STALACTITE.warnTime lalu jatuh. Menyentuhnya
 * = mati. Setelah jatuh ke jurang / menabrak tanah ia hilang sampai respawn.
 * ------------------------------------------------------------------------- */

export function createStalactite(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    w: STALACTITE.width,
    h: spawn.length,
    homeY: spawn.y,
    /** hang | warn | fall | gone */
    state: 'hang',
    timer: 0,
    vy: 0,
    shake: 0,
    /** Gelombang runtuh beruntun: dipicu bersama oleh main.js. */
    wave: spawn.wave ?? null,
    waveTriggerX: spawn.waveTriggerX ?? 0,
    delay: spawn.delay ?? 0,
    /** Pijakan yang dihancurkan stalaktit ini saat mendarat (Stage 2). */
    breakPijakan: spawn.breakPijakan ?? null,

    /** Picu getar lalu jatuh; delay = jeda tambahan untuk runtuh beruntun. */
    trigger(delay = 0) {
      if (this.state !== 'hang') return;
      this.state = 'warn';
      this.timer = STALACTITE.warnTime + Math.max(0, delay);
      this.shake = 0;
    },

    reset() {
      this.y = this.homeY;
      this.state = 'hang';
      this.timer = 0;
      this.vy = 0;
      this.shake = 0;
    },

    hitbox() {
      // Hanya separuh atas kotak yang tergambar (tile_0068 terisi separuh
      // bawah lalu diputar 180 derajat), jadi bahaya juga hanya separuh itu —
      // bukan sepanjang `length` penuh.
      return {
        x: this.x + 4,
        y: this.y,
        w: this.w - 8,
        h: this.h * STALACTITE.hitboxHeight,
      };
    },

    update(dt, player, world) {
      if (this.state === 'gone') return;

      if (this.state === 'hang') {
        // Penghancur pijakan: dipicu saat pemain MENGINJAK pijakan sasaran,
        // supaya pemain sempat memakai (lalu kehilangan) jalan pintas itu.
        if (this.breakPijakan) {
          const spot = this.breakPijakan;
          const standing =
            player.onGround &&
            player.x + player.w > spot.x &&
            player.x < spot.x + spot.w &&
            Math.abs(player.y + player.h - spot.y) <= 2;
          if (standing) this.trigger();
          return;
        }

        // Anggota gelombang dipicu serentak dari main.js, bukan per batu.
        if (this.wave != null) return;

        const dx = Math.abs(player.x + player.w / 2 - (this.x + this.w / 2));
        const below = player.y > this.y + this.h - 40;
        if (dx <= STALACTITE.triggerRange && below) this.trigger();
        return;
      }

      if (this.state === 'warn') {
        this.shake += dt;
        this.timer -= dt;
        if (this.timer <= 0) {
          this.state = 'fall';
          this.vy = 0;
        }
        return;
      }

      // Jatuh: berhenti di permukaan solid (hancur) atau di dasar dunia.
      this.vy = Math.min(STALACTITE.maxFall, this.vy + STALACTITE.gravity * dt);
      this.y += this.vy * dt;

      // Yang menyentuh tanah adalah UJUNG yang terlihat, bukan dasar kotak
      // sprite (separuh bawah kotak itu transparan).
      const bottom = this.y + this.h * STALACTITE.hitboxHeight;

      // Stalaktit penghancur: pecahkan pijakan sasaran begitu menyentuhnya.
      if (this.breakPijakan && !this.breakPijakan.gone) {
        const spot = this.breakPijakan;
        const hitX = this.x + this.w > spot.x && this.x < spot.x + spot.w;
        if (hitX && bottom >= spot.y) {
          spot.gone = true;
          this.state = 'gone';
          return;
        }
      }

      for (const solid of world.solids) {
        if (solid.gone) continue;
        if (this.x + this.w <= solid.x || this.x >= solid.x + solid.w) continue;
        if (bottom >= solid.y && bottom <= solid.y + 48) {
          this.state = 'gone';
          return;
        }
      }

      if (bottom > world.height + 120) this.state = 'gone';
    },
  };
}
