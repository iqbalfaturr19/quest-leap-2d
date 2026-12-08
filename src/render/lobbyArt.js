import { VIEW } from '../core/config.js';
import { sprite } from './assetLoader.js';

/* ---------------------------------------------------------------------------
 * Latar lobby: pemandangan piksel Kenney (langit -> satu baris cakrawala ->
 * isi bukit) yang ditimpa lapisan gelap lembut, supaya kartu ronde dan baris
 * karakter tetap kontras. Disusun sekali ke surface, lalu di-blit tiap frame.
 * Kalau sprite gagal dimuat, dipakai latar panggung prosedural lama (bintang).
 * ------------------------------------------------------------------------- */

/** 24 px sumber x 3, sama seperti latar stage lain. */
const TILE = 72;
/** Y logis tempat baris cakrawala mulai. */
const HORIZON_Y = 360;
/** Pola cakrawala yang diulang berurutan pada satu baris. */
const HORIZON_KEYS = ['lobbyBgHorizon1', 'lobbyBgHorizon2'];
/** Kerudung tipis saja: pemandangan piksel Kenney tetap cerah di belakang kartu. */
const SHADE = 'rgba(10, 20, 16, 0.16)';

const STAR_COUNT = 72;

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** Susun latar tile sekali. Mengembalikan null kalau ada sprite yang hilang. */
function paintTileScene() {
  const sky = sprite('lobbyBgSky');
  const fill = sprite('lobbyBgFill');
  const horizon = HORIZON_KEYS.map((key) => sprite(key));
  if (!sky || !fill || horizon.some((img) => !img)) return null;

  const surface = createSurface(VIEW.width, VIEW.height);
  const ctx = surface.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Overdraw +1 px pada jarak tetap 72 px: tidak ada celah sub-pixel antar tile.
  const spread = TILE + 1;

  for (let y = 0; y < HORIZON_Y; y += TILE) {
    for (let x = 0; x < VIEW.width; x += TILE) {
      ctx.drawImage(sky, Math.round(x), Math.round(y), spread, spread);
    }
  }

  for (let i = 0, x = 0; x < VIEW.width; i += 1, x += TILE) {
    ctx.drawImage(horizon[i % horizon.length], Math.round(x), HORIZON_Y, spread, spread);
  }

  for (let y = HORIZON_Y + TILE; y < VIEW.height; y += TILE) {
    for (let x = 0; x < VIEW.width; x += TILE) {
      ctx.drawImage(fill, Math.round(x), Math.round(y), spread, spread);
    }
  }

  ctx.fillStyle = SHADE;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  return surface;
}

function makeStars() {
  const stars = [];
  let seed = 20261208;
  const rng = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height * 0.62,
      radius: 0.6 + rng() * 1.5,
      alpha: 0.2 + rng() * 0.5,
    });
  }

  return stars;
}

/** Cadangan: latar panggung prosedural lama (langit senja + bintang). */
function drawStarfield(ctx, stars) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#070c16');
  sky.addColorStop(0.45, '#101d2d');
  sky.addColorStop(0.78, '#1b3038');
  sky.addColorStop(1, '#243b3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const star of stars) {
    ctx.fillStyle = `rgba(226, 240, 255, ${star.alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(8, 14, 20, 0.92)';
  ctx.fillRect(0, VIEW.height - 46, VIEW.width, 46);
}

export function createLobbyBackdrop() {
  const stars = makeStars();
  let surface = null;
  let sceneReady = false;

  return {
    draw(ctx) {
      if (!sceneReady) {
        surface = paintTileScene();
        sceneReady = surface !== null;
      }

      if (surface) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(surface, 0, 0, VIEW.width, VIEW.height);
        return;
      }

      drawStarfield(ctx, stars);
    },
  };
}
