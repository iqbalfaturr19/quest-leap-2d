import { input } from '../core/input.js';

/* ---------------------------------------------------------------------------
 * Overlay sentuh: D-pad + A/B. Multi-touch wajib -> setiap pointer dicatat
 * per pointerId, dan state aksi memakai hitungan agar dua jari pada tombol
 * yang sama tidak saling mematikan.
 * ------------------------------------------------------------------------- */

export function initTouch(root = document) {
  const buttons = root.querySelectorAll('[data-action]');
  const pointers = new Map(); // pointerId -> { action, button }
  const holds = new Map(); // action -> jumlah penekan

  function acquire(action) {
    const count = (holds.get(action) ?? 0) + 1;
    holds.set(action, count);
    if (count === 1) input.setAction(action, true);
  }

  function release(action) {
    const count = (holds.get(action) ?? 0) - 1;
    if (count > 0) {
      holds.set(action, count);
      return;
    }
    holds.set(action, 0);
    input.setAction(action, false);
  }

  for (const button of buttons) {
    const action = button.dataset.action;

    const onDown = (event) => {
      event.preventDefault();
      if (pointers.has(event.pointerId)) return;

      try {
        button.setPointerCapture(event.pointerId);
      } catch {
        /* pointer capture tidak wajib; abaikan bila tidak didukung */
      }

      pointers.set(event.pointerId, { action, button });
      button.classList.add('is-active');
      acquire(action);
    };

    const onUp = (event) => {
      const entry = pointers.get(event.pointerId);
      if (!entry) return;

      pointers.delete(event.pointerId);
      entry.button.classList.remove('is-active');
      release(entry.action);
    };

    button.addEventListener('pointerdown', onDown);
    button.addEventListener('pointerup', onUp);
    button.addEventListener('pointercancel', onUp);
    button.addEventListener('lostpointercapture', onUp);
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  window.addEventListener('blur', () => {
    pointers.clear();
    holds.clear();
    for (const button of buttons) button.classList.remove('is-active');
  });
}