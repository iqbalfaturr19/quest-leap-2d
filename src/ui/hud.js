import { HUD } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * HUD = DOM overlay (bukan digambar di canvas) agar tajam di semua DPI.
 * Penulisan DOM dijaga: hanya berubah saat nilainya berubah.
 * ------------------------------------------------------------------------- */

const pad = (value, length) => String(Math.max(0, Math.trunc(value))).padStart(length, '0');

export function createHud(root = document) {
  const nodes = {
    bar: root.getElementById('hud'),
    deaths: root.getElementById('hud-deaths'),
    score: root.getElementById('hud-score'),
    stars: root.getElementById('hud-stars'),
    timer: root.getElementById('hud-timer'),
    stage: root.getElementById('hud-stage'),
    toast: root.getElementById('toast'),
  };

  let shown = { deaths: null, score: null, stars: null, time: null };
  let toastTimer = 0;

  return {
    reset() {
      shown = { deaths: null, score: null, stars: null, time: null };
      nodes.timer.classList.remove('is-warning');
    },

    /** Label stage di HUD (mis. "1 · RIMBA"). */
    setStage(number, name) {
      if (!nodes.stage) return;
      nodes.stage.textContent = `${number} · ${name.toUpperCase()}`;
    },

    setVisible(visible) {
      nodes.bar.classList.toggle('is-hidden', !visible);
    },

    /** Nyawa tak terbatas; yang ditampilkan jumlah kematian. */
    update({ deaths, score, stars }) {
      if (deaths !== shown.deaths) {
        shown.deaths = deaths;
        nodes.deaths.textContent = `x${pad(deaths, 2)}`;
      }
      if (score !== shown.score) {
        shown.score = score;
        nodes.score.textContent = pad(score, 5);
      }
      if (stars !== shown.stars) {
        shown.stars = stars;
        nodes.stars.textContent = `x${pad(stars, 2)}`;
      }
    },

    setTime(seconds) {
      if (seconds === shown.time) return;
      shown.time = seconds;
      nodes.timer.textContent = `TIME ${pad(seconds, 3)}`;
      nodes.timer.classList.toggle('is-warning', seconds <= HUD.warnAt);
    },

    /** Pesan singkat di tengah layar (checkpoint, power-up). */
    toast(message, duration = 1500) {
      nodes.toast.textContent = message;
      nodes.toast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => nodes.toast.classList.remove('is-visible'), duration);
    },
  };
}
