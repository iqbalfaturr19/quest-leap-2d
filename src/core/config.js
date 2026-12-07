/**
 * SEMUA konstanta tuning game ada di sini.
 * Modul lain tidak boleh menyimpan magic number.
 */

/** Resolusi logis. Canvas di-scale ke viewport (scale-to-fit + letterbox). */
export const VIEW = Object.freeze({ width: 1280, height: 720 });

export const LOOP = Object.freeze({
  fixedStep: 1 / 60,
  /** Clamp frame time; mencegah "spiral of death" setelah tab throttled. */
  maxFrameTime: 0.1,
  maxUpdatesPerFrame: 6,
});

export const RENDER = Object.freeze({
  /** DPR di-clamp agar biaya fill tetap wajar di HP. */
  dprMax: 2,
  /**
   * Skala pre-render layer parallax. 1 = resolusi logis (hemat memori,
   * tetap halus karena background lembut).
   */
  backgroundScale: 1,
});

export const CAMERA = Object.freeze({
  /** Deadzone horizontal: kamera diam selama pemain di dalam ±120 px dari tengah. */
  deadzoneX: 120,
  /** Kecepatan konvergensi (1/detik) — makin besar makin ketat. */
  lerpX: 14,
  /** 4x lebih lambat dari X (kamera vertikal hampir statis). */
  lerpY: 3.5,
  shakeAmplitude: 3,
  shakeDuration: 0.12,
});

export const PHYSICS = Object.freeze({
  gravity: 2200,
  maxFall: 1500,

  runSpeed: 320,
  dashSpeed: 470,

  groundAccel: 2600,
  dashAccel: 3400,
  airAccel: 1600,

  groundFriction: 2400,
  /** Fraksi vx yang hilang per detik saat di udara. */
  airDragPerSecond: 0.35,

  jumpVelocity: -790,
  /** Variable jump height: vy dikali faktor ini sekali saat tombol dilepas. */
  jumpCutMultiplier: 0.45,
  coyoteTime: 0.1,
  jumpBufferTime: 0.12,

  /** Gerak dipecah agar tiap langkah <= 8 px (anti tunneling). */
  maxSubstep: 8,

  /** Ambang vy mendarat untuk memicu squash + camera shake. */
  landShakeVelocity: 900,

  /** Squash & stretch (visual di actorDraw). */
  landSquash: 0.22,
  landSquashTime: 0.16,
  jumpStretch: 0.16,
  jumpStretchTime: 0.12,

  /** Kemiringan badan maksimum saat dash. */
  maxTilt: 0.16,
});

export const PLAYER = Object.freeze({ width: 34, height: 58 });
export const ENEMY = Object.freeze({ width: 44, height: 40 });
export const BRICK = Object.freeze({ width: 40, height: 40 });
export const CRATE = Object.freeze({ width: 56, height: 56 });
export const PIPE = Object.freeze({ width: 96, height: 110 });

export const RESPAWN = Object.freeze({
  /** Jatuh lebih dalam dari ini di bawah dunia = mati. */
  fallMargin: 240,
});

export const LEVEL = Object.freeze({
  worldHeight: 720,
  platformHeight: 24,
});