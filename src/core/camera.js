import { VIEW, CAMERA } from './config.js';

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);

function desiredCameraX(camX, target) {
  const centerX = target.x + target.w / 2;
  const screenX = centerX - camX;
  const left = VIEW.width / 2 - CAMERA.deadzoneX;
  const right = VIEW.width / 2 + CAMERA.deadzoneX;

  if (screenX < left) return camX - (left - screenX);
  if (screenX > right) return camX + (screenX - right);
  return camX;
}

export function createCamera(world) {
  return {
    x: 0,
    y: 0,
    offsetX: 0,
    offsetY: 0,
    shakeTimer: 0,
    shakeDuration: CAMERA.shakeDuration,
    shakeAmplitude: CAMERA.shakeAmplitude,

    snapTo(target) {
      this.x = clamp(
        target.x + target.w / 2 - VIEW.width / 2,
        0,
        Math.max(0, world.width - VIEW.width),
      );
      this.y = clamp(
        target.y + target.h / 2 - VIEW.height / 2,
        0,
        Math.max(0, world.height - VIEW.height),
      );
      this.offsetX = 0;
      this.offsetY = 0;
      this.shakeTimer = 0;
    },

    shake(amplitude = CAMERA.shakeAmplitude, duration = CAMERA.shakeDuration) {
      this.shakeAmplitude = amplitude;
      this.shakeDuration = duration;
      this.shakeTimer = duration;
    },

    update(dt, target) {
      const targetX = clamp(
        desiredCameraX(this.x, target),
        0,
        Math.max(0, world.width - VIEW.width),
      );
      const targetY = clamp(
        target.y + target.h / 2 - VIEW.height / 2,
        0,
        Math.max(0, world.height - VIEW.height),
      );

      this.x += (targetX - this.x) * (1 - Math.exp(-CAMERA.lerpX * dt));
      this.y += (targetY - this.y) * (1 - Math.exp(-CAMERA.lerpY * dt));

      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const strength = this.shakeAmplitude * (this.shakeTimer / this.shakeDuration);
        this.offsetX = (Math.random() * 2 - 1) * strength;
        this.offsetY = (Math.random() * 2 - 1) * strength;
      } else {
        this.offsetX = 0;
        this.offsetY = 0;
      }
    },
  };
}