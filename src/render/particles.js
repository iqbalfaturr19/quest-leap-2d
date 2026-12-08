import { PARTICLES } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Partikel debu & kilau. Satu pool kecil, tanpa alokasi per frame.
 * ------------------------------------------------------------------------- */

export function createParticles() {
  const items = [];

  return {
    burst(x, y, count, options = {}) {
      const {
        colors = ['#e8dcc0'],
        speed = 120,
        spread = Math.PI * 0.8,
        angle = -Math.PI / 2,
        gravity = PARTICLES.gravity,
        life = PARTICLES.life,
        size = 3.5,
      } = options;

      for (let i = 0; i < count; i += 1) {
        if (items.length >= PARTICLES.max) break;

        const direction = angle + (Math.random() - 0.5) * spread;
        const velocity = speed * (0.55 + Math.random() * 0.7);

        items.push({
          x,
          y,
          vx: Math.cos(direction) * velocity,
          vy: Math.sin(direction) * velocity,
          gravity,
          life: life * (0.7 + Math.random() * 0.6),
          maxLife: life,
          size: size * (0.7 + Math.random() * 0.7),
          color: colors[(Math.random() * colors.length) | 0],
        });
      }
    },

    update(dt) {
      for (let i = items.length - 1; i >= 0; i -= 1) {
        const p = items[i];
        p.life -= dt;
        if (p.life <= 0) {
          items.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },

    draw(ctx) {
      for (const p of items) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    clear() {
      items.length = 0;
    },

    get count() {
      return items.length;
    },
  };
}
