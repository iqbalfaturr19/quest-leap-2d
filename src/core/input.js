/**
 * Abstraksi aksi: keyboard dan tombol sentuh sama-sama menulis ke state di sini.
 * Aksi: left | right | up | down | jump | run
 */

const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};

const SWALLOW_KEYS = new Set(['left', 'right', 'up', 'down', 'jump', 'run']);

const held = {
  left: false,
  right: false,
  up: false,
  down: false,
  jump: false,
  run: false,
};

/** Edge press pada langkah fixed-step ini (dibersihkan oleh endStep). */
const edges = new Set();

function down(name) {
  if (name === 'jump') return held.jump || held.up;
  return held[name];
}

function pressed(name) {
  if (name === 'jump') return edges.has('jump') || edges.has('up');
  return edges.has(name);
}

export const input = {
  attach() {
    window.addEventListener('keydown', (event) => {
      const action = KEY_MAP[event.code];
      if (!action) return;
      if (SWALLOW_KEYS.has(action)) event.preventDefault();
      if (event.repeat) return;
      input.setAction(action, true);
    });

    window.addEventListener('keyup', (event) => {
      const action = KEY_MAP[event.code];
      if (!action) return;
      if (SWALLOW_KEYS.has(action)) event.preventDefault();
      input.setAction(action, false);
    });

    // Fokus hilang -> lepaskan semua agar pemain tidak "nyangkut" bergerak.
    window.addEventListener('blur', () => input.releaseAll());
  },

  setAction(name, isDown) {
    if (!(name in held)) return;
    if (held[name] === isDown) return;
    held[name] = isDown;
    if (isDown) edges.add(name);
  },

  isDown(name) {
    return down(name);
  },

  pressed(name) {
    return pressed(name);
  },

  endStep() {
    edges.clear();
  },

  releaseAll() {
    for (const name of Object.keys(held)) held[name] = false;
    edges.clear();
  },
};