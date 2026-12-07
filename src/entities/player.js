import { PHYSICS, PLAYER } from '../core/config.js';
import { moveBody } from '../world/collision.js';

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);

export function createPlayer(spawn) {
  const player = {
    x: spawn.x,
    y: spawn.y,
    w: PLAYER.width,
    h: PLAYER.height,
    vx: 0,
    vy: 0,
    onGround: false,
    facing: 1,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpCutArmed: false,
    squash: 0,
    stretch: 0,
    dashTilt: 0,
    animTime: 0,
    hits: [],
    landedVy: 0,

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.jumpCutArmed = false;
      this.squash = 0;
      this.stretch = 0;
      this.dashTilt = 0;
      this.animTime = 0;
      this.hits.length = 0;
      this.landedVy = 0;
    },

    update(dt, input, world) {
      const direction =
        (input.isDown('right') ? 1 : 0) - (input.isDown('left') ? 1 : 0);
      const jumpHeld = input.isDown('jump');
      const dashHeld = input.isDown('run');

      // --- Horizontal ---
      const maxSpeed = dashHeld ? PHYSICS.dashSpeed : PHYSICS.runSpeed;
      const acceleration = !this.onGround
        ? PHYSICS.airAccel
        : dashHeld
          ? PHYSICS.dashAccel
          : PHYSICS.groundAccel;

      if (direction !== 0) {
        const signedSpeed = this.vx * direction;

        if (signedSpeed < maxSpeed) {
          // Akselerasi tidak boleh melewati kecepatan maksimum.
          this.vx = direction * Math.min(signedSpeed + acceleration * dt, maxSpeed);
        } else {
          // Kelebihan kecepatan (mis. baru lepas tombol B) meluruh perlahan.
          this.vx = direction * Math.max(maxSpeed, signedSpeed - PHYSICS.groundFriction * dt);
        }
        this.facing = direction;
      } else if (this.onGround) {
        const drop = PHYSICS.groundFriction * dt;
        this.vx = Math.abs(this.vx) <= drop ? 0 : this.vx - Math.sign(this.vx) * drop;
      } else {
        this.vx *= Math.exp(-PHYSICS.airDragPerSecond * dt);
      }

      // --- Coyote time & jump buffer ---
      this.coyoteTimer = this.onGround
        ? PHYSICS.coyoteTime
        : Math.max(0, this.coyoteTimer - dt);

      if (input.pressed('jump')) this.jumpBufferTimer = PHYSICS.jumpBufferTime;
      else this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = PHYSICS.jumpVelocity;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpCutArmed = true;
        this.stretch = PHYSICS.jumpStretch;
      }

      // --- Variable jump height: potong sekali saat tombol dilepas ---
      if (this.jumpCutArmed && this.vy < 0 && !jumpHeld) {
        this.vy *= PHYSICS.jumpCutMultiplier;
        this.jumpCutArmed = false;
      }
      if (this.vy >= 0) this.jumpCutArmed = false;

      // --- Gravitasi ---
      this.vy += PHYSICS.gravity * dt;
      if (this.vy > PHYSICS.maxFall) this.vy = PHYSICS.maxFall;

      // --- Gerak + collision ---
      const wasOnGround = this.onGround;
      const fallSpeed = this.vy;
      this.landedVy = 0;

      moveBody(this, world, dt);

      if (!wasOnGround && this.onGround && fallSpeed > 0) {
        this.landedVy = fallSpeed;
        this.squash = PHYSICS.landSquash;
      }

      // --- Visual timers ---
      this.squash = Math.max(
        0,
        this.squash - (PHYSICS.landSquash / PHYSICS.landSquashTime) * dt,
      );
      this.stretch = Math.max(
        0,
        this.stretch - (PHYSICS.jumpStretch / PHYSICS.jumpStretchTime) * dt,
      );

      const tiltTarget =
        dashHeld && Math.abs(this.vx) > PHYSICS.runSpeed * 0.9 ? PHYSICS.maxTilt : 0;
      this.dashTilt += (tiltTarget - this.dashTilt) * Math.min(1, dt * 10);

      this.animTime += dt * (1 + Math.abs(this.vx) / PHYSICS.runSpeed);
      this.w = PLAYER.width;
      this.h = PLAYER.height;
    },
  };

  player.x = clamp(player.x, 0, Infinity);
  return player;
}