import { BRICK, CRATE, PIPE, PLAYER, LEVEL } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * LEVEL = DATA, bukan kode. Angka di bawah hanya menjelaskan tata letak.
 * 22 segmen tanah, 21 jurang (100-190 px), tinggi permukaan 480-660,
 * tanjakan maksimum 120 px.
 * ------------------------------------------------------------------------- */

const SEGMENT_WIDTHS = [
  520, 420, 380, 560, 460, 440, 380, 420, 400, 360, 440,
  420, 520, 380, 440, 400, 460, 420, 400, 440, 380, 460,
];

const GAP_WIDTHS = [
  120, 150, 140, 130, 160, 120, 120, 150, 160, 130, 140,
  120, 150, 140, 130, 160, 140, 120, 150, 140, 130,
];

const SURFACE_Y = [
  540, 520, 500, 540, 580, 620, 660, 560, 520, 480, 540,
  600, 640, 560, 520, 480, 560, 520, 480, 560, 540, 520,
];

/** Indeks segmen yang mendapat platform melayang one-way (15 buah). */
// Platform terakhir sengaja tidak di segmen 21 (area pipe) agar tidak bertumpuk dengan finish.
const PLATFORM_SEGMENTS = [0, 1, 2, 4, 7, 8, 9, 10, 13, 14, 15, 16, 18, 19, 20];
// Offset/lebar indeks 9 digeser ke kanan agar tidak bertumpuk dengan klaster brick.
const PLATFORM_OFFSETS = [60, 90, 70, 110, 80, 60, 100, 70, 90, 260, 110, 80, 70, 90, 60];
const PLATFORM_WIDTHS = [160, 180, 200, 160, 180, 200, 160, 180, 200, 160, 180, 200, 160, 180, 200];
/** Selisih aman terhadap lompatan (142 px). */
const PLATFORM_RISE = 120;

const CRATE_SEGMENTS = [4, 19];
const BRICK_SEGMENT = 14;
const BRICK_COUNT = 4;
const BRICK_LIFT = 120;
const PIPE_DISTANCE_FROM_RIGHT = 360;

const DECOR_STEP = 90;

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildSegments() {
  const segments = [];
  let cursor = 0;

  for (let i = 0; i < SEGMENT_WIDTHS.length; i += 1) {
    const width = SEGMENT_WIDTHS[i];
    const y = SURFACE_Y[i];
    segments.push({ x: cursor, y, w: width, h: LEVEL.worldHeight - y, index: i });
    cursor += width + (GAP_WIDTHS[i] ?? 0);
  }

  return { segments, worldWidth: cursor };
}

function buildPlatforms(segments) {
  const platforms = [];
  for (let i = 0; i < PLATFORM_SEGMENTS.length; i += 1) {
    const segment = segments[PLATFORM_SEGMENTS[i]];
    const width = PLATFORM_WIDTHS[i];
    platforms.push({
      x: segment.x + PLATFORM_OFFSETS[i],
      y: segment.y - PLATFORM_RISE,
      w: width,
      h: LEVEL.platformHeight,
      type: 'platform',
    });
  }
  return platforms;
}

function buildDecor(segments, blockers) {
  const decor = [];
  const rng = createRng(20260407);

  for (const segment of segments) {
    for (let x = segment.x + 30; x < segment.x + segment.w - 30; x += DECOR_STEP) {
      const jitter = Math.round(rng() * 40) - 20;
      const px = x + jitter;
      if (blockers.some((blocker) => Math.abs(px - (blocker.x + blocker.w / 2)) < 70)) continue;

      const roll = rng();
      const type = roll < 0.34 ? 'flower' : roll < 0.6 ? 'grass' : roll < 0.84 ? 'bush' : 'rock';
      decor.push({
        type,
        x: px,
        y: segment.y,
        scale: 0.8 + rng() * 0.5,
        hue: Math.floor(rng() * 3),
      });
    }
  }

  return decor;
}

export function createWorld() {
  const { segments, worldWidth } = buildSegments();
  const lastSegment = segments[segments.length - 1];

  const solids = [];
  const platforms = buildPlatforms(segments);

  for (const segment of segments) {
    solids.push({
      x: segment.x,
      y: segment.y,
      w: segment.w,
      h: segment.h,
      type: 'ground',
    });
  }

  const crates = CRATE_SEGMENTS.map((index) => {
    const segment = segments[index];
    return {
      x: segment.x + 80,
      y: segment.y - CRATE.height,
      w: CRATE.width,
      h: CRATE.height,
      type: 'crate',
      used: false,
      bump: 0,
    };
  });

  const brickSegment = segments[BRICK_SEGMENT];
  const bricks = [];
  for (let i = 0; i < BRICK_COUNT; i += 1) {
    bricks.push({
      x: brickSegment.x + 40 + i * BRICK.width,
      y: brickSegment.y - BRICK_LIFT,
      w: BRICK.width,
      h: BRICK.height,
      type: 'brick',
      bump: 0,
    });
  }

  solids.push(...crates, ...bricks);

  const pipe = {
    x: worldWidth - PIPE_DISTANCE_FROM_RIGHT,
    y: lastSegment.y - PIPE.height,
    w: PIPE.width,
    h: PIPE.height,
    type: 'pipe',
  };

  const decor = buildDecor(segments, [...crates, { x: pipe.x, w: pipe.w }]);

  return {
    segments,
    solids,
    platforms,
    crates,
    bricks,
    pipe,
    decor,
    spawn: { x: 360, y: SURFACE_Y[0] - PLAYER.height },
    width: worldWidth,
    height: LEVEL.worldHeight,
  };
}