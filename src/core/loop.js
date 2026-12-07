import { LOOP } from './config.js';

/**
 * Fixed-step loop: update() dipanggil dengan langkah konstan, render sekali per rAF.
 * Acc adalah akumulator waktu; frameTime di-clamp ke LOOP.maxFrameTime.
 */
export function createLoop({ update, render, step = LOOP.fixedStep }) {
  let rafId = 0;
  let lastTime = 0;
  let accumulator = 0;
  let paused = false;
  let running = false;

  function resetClock() {
    lastTime = 0;
    accumulator = 0;
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (paused) return;

    if (lastTime === 0) {
      lastTime = now;
      return;
    }

    let frameTime = (now - lastTime) / 1000;
    lastTime = now;

    if (frameTime > LOOP.maxFrameTime) frameTime = LOOP.maxFrameTime;
    accumulator += frameTime;

    let updates = 0;
    while (accumulator >= step) {
      update(step);
      accumulator -= step;
      updates += 1;
      if (updates >= LOOP.maxUpdatesPerFrame) {
        accumulator = 0;
        break;
      }
    }

    render();
  }

  function onVisibilityChange() {
    paused = document.hidden;
    resetClock();
  }

  return {
    start() {
      if (running) return;
      running = true;
      paused = false;
      resetClock();
      document.addEventListener('visibilitychange', onVisibilityChange);
      rafId = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    },
  };
}