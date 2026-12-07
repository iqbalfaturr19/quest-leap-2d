import { VIEW } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Menggambar semua solid (tanah, platform, brick, crate, pipe) + dekorasi.
 * Semua bentuk prosedural; tidak ada file gambar.
 * ------------------------------------------------------------------------- */

function roundRectPath(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function grassBand(ctx, x, y, w, seed) {
  const wavePhase = (seed % 100) * 0.37;

  ctx.beginPath();
  for (let px = 0; px <= w; px += 10) {
    const surface = y + Math.sin((px + wavePhase) * 0.055) * 3.5;
    if (px === 0) ctx.moveTo(x + px, surface);
    else ctx.lineTo(x + px, surface);
  }
  ctx.lineTo(x + w, y + 20);
  ctx.lineTo(x, y + 20);
  ctx.closePath();

  const grass = ctx.createLinearGradient(0, y - 4, 0, y + 24);
  grass.addColorStop(0, '#63b95a');
  grass.addColorStop(0.55, '#489a49');
  grass.addColorStop(1, '#2f7538');
  ctx.fillStyle = grass;
  ctx.fill();

  // Bilah rumput bergerigi di permukaan
  ctx.strokeStyle = '#4f9e46';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let px = 6; px < w; px += 22) {
    const top = y + Math.sin((px + wavePhase) * 0.055) * 3.5;
    const bladeHeight = 6 + ((px * 7 + seed) % 9);
    ctx.beginPath();
    ctx.moveTo(x + px, top);
    ctx.lineTo(x + px + 3, top - bladeHeight);
    ctx.stroke();
  }
}

function dirtBody(ctx, x, y, w, h, seed) {
  const dirt = ctx.createLinearGradient(0, y, 0, y + h);
  dirt.addColorStop(0, '#a5713f');
  dirt.addColorStop(0.35, '#8a5a34');
  dirt.addColorStop(1, '#5f3d24');
  ctx.fillStyle = dirt;
  ctx.fillRect(x, y, w, h);

  // Bintik tanah deterministik
  ctx.fillStyle = 'rgba(64, 40, 24, 0.35)';
  for (let i = 0; i < Math.floor(w / 26); i += 1) {
    const px = x + 12 + ((i * 53 + seed) % Math.max(1, w - 24));
    const py = y + 30 + ((i * 91 + seed * 3) % Math.max(1, h - 40));
    ctx.beginPath();
    ctx.arc(px, py, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(x, y, w, 3);
}

function drawGround(ctx, segment) {
  const height = segment.h;
  dirtBody(ctx, segment.x, segment.y + 8, segment.w, height - 8, segment.index + 7);

  // Tepi tanah lebih gelap di kedua sisi
  ctx.fillStyle = 'rgba(58, 36, 20, 0.35)';
  ctx.fillRect(segment.x, segment.y + 10, 6, height - 10);
  ctx.fillRect(segment.x + segment.w - 6, segment.y + 10, 6, height - 10);

  grassBand(ctx, segment.x, segment.y, segment.w, segment.index + 3);
}

function drawPlatform(ctx, platform) {
  const { x, y, w, h } = platform;

  // Pulau tanah dengan dasar meruncing
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - 18, y + h + 26);
  ctx.lineTo(x + w / 2, y + h + 40);
  ctx.lineTo(x + 18, y + h + 26);
  ctx.closePath();
  ctx.fillStyle = '#7d5330';
  ctx.fill();

  ctx.fillStyle = '#5d3c22';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 26 + i * (w / 5), y + h + 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  grassBand(ctx, x, y, w, Math.round(x));
}

function drawBrick(ctx, brick) {
  const { x, y, w, h } = brick;
  const lift = brick.bump > 0 ? Math.sin(brick.bump * Math.PI) * 6 : 0;
  const top = y - lift;

  ctx.fillStyle = '#e08b31';
  roundRectPath(ctx, x, top, w, h, 6);
  ctx.fill();

  ctx.strokeStyle = '#a85f19';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 244, 214, 0.5)';
  ctx.fillRect(x + 5, top + 5, w - 10, 4);
  ctx.fillRect(x + 5, top + 5, 4, h - 10);

  ctx.strokeStyle = 'rgba(140, 76, 18, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 5, top + h / 2);
  ctx.lineTo(x + w - 5, top + h / 2);
  ctx.moveTo(x + w / 2, top + 5);
  ctx.lineTo(x + w / 2, top + h / 2);
  ctx.stroke();
}

function drawCrate(ctx, crate) {
  const { x, w, h } = crate;
  const lift = crate.bump > 0 ? Math.sin(crate.bump * Math.PI) * 6 : 0;
  const top = crate.y - lift;

  ctx.fillStyle = '#b57a3f';
  roundRectPath(ctx, x, top, w, h, 8);
  ctx.fill();

  ctx.strokeStyle = '#6d4423';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 226, 176, 0.28)';
  ctx.fillRect(x + 7, top + 7, w - 14, 5);

  // Pola spiral
  ctx.strokeStyle = '#7c4d28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const cx = x + w / 2;
  const cy = top + h / 2;
  for (let angle = 0; angle < Math.PI * 4.2; angle += 0.22) {
    const radius = 3 + angle * 2.4;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (angle === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Paku sudut
  ctx.fillStyle = '#5a3719';
  for (const [dx, dy] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) {
    ctx.beginPath();
    ctx.arc(x + dx, top + dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPipe(ctx, pipe) {
  const { x, y, w, h } = pipe;

  const body = ctx.createLinearGradient(x, 0, x + w, 0);
  body.addColorStop(0, '#2f7d3c');
  body.addColorStop(0.35, '#54ab54');
  body.addColorStop(0.7, '#3f9247');
  body.addColorStop(1, '#245c2d');
  ctx.fillStyle = body;
  ctx.fillRect(x + 8, y + 34, w - 16, h - 34);

  ctx.fillStyle = 'rgba(20, 48, 24, 0.5)';
  ctx.fillRect(x + 8, y + 34, 6, h - 34);

  // Bibir pipa
  ctx.fillStyle = body;
  roundRectPath(ctx, x - 6, y, w + 12, 38, 12);
  ctx.fill();

  ctx.strokeStyle = '#1d4a26';
  ctx.lineWidth = 4;
  roundRectPath(ctx, x - 6, y, w + 12, 38, 12);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(x + 6, y + 42, 8, h - 52);
}

function drawFlower(ctx, decor) {
  const { x, y, scale, hue } = decor;
  const palette = ['#f7c948', '#f26d6d', '#e8e0ff'];
  const stemHeight = 20 * scale;

  ctx.strokeStyle = '#3f8b46';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - stemHeight);
  ctx.stroke();

  const petalColor = palette[hue % palette.length];
  ctx.fillStyle = petalColor;
  const cy = y - stemHeight;
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * 5 * scale, cy + Math.sin(angle) * 5 * scale, 4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(x, cy, 3 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawBush(ctx, decor) {
  const { x, y, scale } = decor;
  ctx.fillStyle = '#3f8b46';
  ctx.beginPath();
  ctx.arc(x, y - 10 * scale, 16 * scale, Math.PI, 0);
  ctx.arc(x + 18 * scale, y - 8 * scale, 12 * scale, Math.PI, 0);
  ctx.arc(x - 16 * scale, y - 7 * scale, 11 * scale, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.arc(x - 4 * scale, y - 20 * scale, 6 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, decor) {
  const { x, y, scale } = decor;
  ctx.fillStyle = '#8d959b';
  ctx.beginPath();
  ctx.moveTo(x - 12 * scale, y);
  ctx.lineTo(x - 8 * scale, y - 12 * scale);
  ctx.lineTo(x + 2 * scale, y - 16 * scale);
  ctx.lineTo(x + 12 * scale, y - 6 * scale);
  ctx.lineTo(x + 11 * scale, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.moveTo(x - 6 * scale, y - 10 * scale);
  ctx.lineTo(x + 1 * scale, y - 14 * scale);
  ctx.lineTo(x + 4 * scale, y - 7 * scale);
  ctx.closePath();
  ctx.fill();
}

function drawTallGrass(ctx, decor) {
  const { x, y, scale } = decor;
  ctx.strokeStyle = '#3f8b46';
  ctx.lineWidth = 2.5 * scale;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + i * 3 * scale, y - 12 * scale, x + i * 6 * scale, y - 22 * scale);
    ctx.stroke();
  }
}

function drawDecor(ctx, decor) {
  switch (decor.type) {
    case 'flower':
      drawFlower(ctx, decor);
      break;
    case 'bush':
      drawBush(ctx, decor);
      break;
    case 'rock':
      drawRock(ctx, decor);
      break;
    default:
      drawTallGrass(ctx, decor);
      break;
  }
}

export function drawTerrain(ctx, world, cameraX, cameraY) {
  const viewLeft = cameraX - 120;
  const viewRight = cameraX + VIEW.width + 120;
  const viewTop = cameraY - 120;
  const viewBottom = cameraY + VIEW.height + 120;

  const visible = (rect) =>
    rect.x + rect.w > viewLeft &&
    rect.x < viewRight &&
    rect.y + rect.h > viewTop &&
    rect.y < viewBottom;

  for (const segment of world.segments) if (visible(segment)) drawGround(ctx, segment);
  for (const platform of world.platforms) if (visible(platform)) drawPlatform(ctx, platform);
  for (const decor of world.decor) {
    if (decor.x > viewLeft && decor.x < viewRight) drawDecor(ctx, decor);
  }
  for (const brick of world.bricks) if (visible(brick)) drawBrick(ctx, brick);
  for (const crate of world.crates) if (visible(crate)) drawCrate(ctx, crate);
  if (visible(world.pipe)) drawPipe(ctx, world.pipe);
}