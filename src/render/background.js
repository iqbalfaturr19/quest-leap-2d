import { VIEW, RENDER } from '../core/config.js';

/* ---------------------------------------------------------------------------
 * Parallax 3 lapis. Tiap lapis di-pre-render sekali ke OffscreenCanvas
 * (fallback: <canvas>) lalu di-blit tiap frame dengan offset kamera.
 * Memory dijaga: tile sempit, digambar berulang dengan modulo.
 * ------------------------------------------------------------------------- */

const LAYER_SPECS = [
  { factor: 0.2, tileWidth: 1280, paint: paintClouds },
  { factor: 0.35, tileWidth: 1600, paint: paintMountains },
  { factor: 0.9, tileWidth: 960, paint: paintVegetation },
];

function createSurface(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function prepare(width, height) {
  const surface = createSurface(width, height);
  const ctx = surface.getContext('2d');
  return { surface, ctx };
}

function paintSky() {
  const { surface, ctx } = prepare(VIEW.width, VIEW.height);

  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#6fc0e8');
  gradient.addColorStop(0.45, '#a8dced');
  gradient.addColorStop(0.78, '#d9eccf');
  gradient.addColorStop(1, '#f4e2ac');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Matahari hangat + halo lembut
  const sunX = VIEW.width * 0.79;
  const sunY = VIEW.height * 0.2;

  const halo = ctx.createRadialGradient(sunX, sunY, 40, sunX, sunY, 210);
  halo.addColorStop(0, 'rgba(255, 246, 205, 0.85)');
  halo.addColorStop(0.45, 'rgba(255, 238, 176, 0.32)');
  halo.addColorStop(1, 'rgba(255, 238, 176, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 210, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(sunX - 22, sunY - 20, 30, 0, Math.PI * 2);
  ctx.fill();

  return surface;
}

function puffCloud(ctx, x, y, scale, smiles) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.arc(x, y, 34 * scale, 0, Math.PI * 2);
  ctx.arc(x + 30 * scale, y - 14 * scale, 40 * scale, 0, Math.PI * 2);
  ctx.arc(x + 72 * scale, y - 2 * scale, 32 * scale, 0, Math.PI * 2);
  ctx.arc(x + 104 * scale, y + 12 * scale, 26 * scale, 0, Math.PI * 2);
  ctx.arc(x + 52 * scale, y + 18 * scale, 34 * scale, 0, Math.PI * 2);
  ctx.fill();

  if (!smiles) return;

  ctx.strokeStyle = 'rgba(120, 170, 190, 0.85)';
  ctx.fillStyle = 'rgba(120, 170, 190, 0.85)';
  ctx.lineWidth = 3 * scale;

  // Mata
  ctx.beginPath();
  ctx.arc(x + 40 * scale, y + 4 * scale, 4 * scale, 0, Math.PI * 2);
  ctx.arc(x + 66 * scale, y + 4 * scale, 4 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Senyum
  ctx.beginPath();
  ctx.arc(x + 53 * scale, y + 8 * scale, 13 * scale, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
}

function paintClouds(ctx, width) {
  const cloudList = [
    { x: 90, y: 120, scale: 1.15, smiles: true },
    { x: 520, y: 78, scale: 0.8, smiles: false },
    { x: 830, y: 150, scale: 0.62, smiles: true },
    { x: 1080, y: 66, scale: 0.95, smiles: false },
    { x: 320, y: 232, scale: 0.5, smiles: false },
  ];

  for (const cloud of cloudList) puffCloud(ctx, cloud.x, cloud.y, cloud.scale, cloud.smiles);
}

function ridge(ctx, width, baseY, amplitude, frequency, phase, color) {
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= width; x += 12) {
    const angle = (x / width) * Math.PI * 2 * frequency + phase;
    const y = baseY - Math.sin(angle) * amplitude - Math.sin(angle * 2) * amplitude * 0.28;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, VIEW.height);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function paintMountains(ctx, width) {
  // Pegunungan jauh
  ridge(ctx, width, 430, 92, 2, 0.4, '#8fb8b0');
  ridge(ctx, width, 470, 58, 3, 2.1, '#7aa79c');
  ridge(ctx, width, 512, 34, 5, 1.2, '#6a9a8e');

  // Air terjun turun dari celah pegunungan
  const fallX = width * 0.74;
  const fallWidth = 54;
  const fallGradient = ctx.createLinearGradient(0, 400, 0, 660);
  fallGradient.addColorStop(0, 'rgba(214, 245, 255, 0.95)');
  fallGradient.addColorStop(0.6, 'rgba(176, 226, 245, 0.9)');
  fallGradient.addColorStop(1, 'rgba(140, 205, 225, 0.85)');
  ctx.fillStyle = fallGradient;
  ctx.beginPath();
  ctx.moveTo(fallX, 402);
  ctx.lineTo(fallX + fallWidth, 402);
  ctx.lineTo(fallX + fallWidth + 14, 664);
  ctx.lineTo(fallX - 14, 664);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    const lineX = fallX + 10 + i * 12;
    ctx.beginPath();
    ctx.moveTo(lineX, 410);
    ctx.lineTo(lineX + 4, 656);
    ctx.stroke();
  }

  // Danau
  const lake = ctx.createLinearGradient(0, 620, 0, VIEW.height);
  lake.addColorStop(0, '#9fd7d2');
  lake.addColorStop(1, '#6fb6bb');
  ctx.fillStyle = lake;
  ctx.fillRect(0, 620, width, VIEW.height - 620);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 5; row += 1) {
    const y = 640 + row * 16;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 16) {
      const wave = Math.sin((x / width) * Math.PI * 4 + row) * 2.5;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
}

function fern(ctx, x, baseY, scale, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 5 * scale;
  ctx.lineCap = 'round';

  for (let i = -3; i <= 3; i += 1) {
    const angle = -Math.PI / 2 + i * 0.32;
    const length = (86 + Math.abs(i) * -8) * scale;
    const tipX = x + Math.cos(angle) * length * 0.8;
    const tipY = baseY + Math.sin(angle) * length;

    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + Math.cos(angle) * length * 0.3, baseY - length * 0.6, tipX, tipY);
    ctx.stroke();
  }
}

function paintVegetation(ctx, width) {
  const positions = [70, 210, 350, 500, 640, 780, 900];
  const colors = ['rgba(46, 104, 74, 0.85)', 'rgba(58, 122, 86, 0.8)', 'rgba(38, 92, 66, 0.88)'];

  for (let i = 0; i < positions.length; i += 1) {
    fern(ctx, positions[i], VIEW.height + 10, 0.9 + (i % 3) * 0.15, colors[i % colors.length]);
  }

  // Semak rendah
  ctx.fillStyle = 'rgba(40, 96, 68, 0.75)';
  for (const x of [150, 430, 700, 860]) {
    ctx.beginPath();
    ctx.arc(x, VIEW.height - 6, 42, Math.PI, 0);
    ctx.arc(x + 40, VIEW.height - 6, 30, Math.PI, 0);
    ctx.fill();
  }
}

export function createBackground() {
  const scale = RENDER.backgroundScale;
  const sky = prepare(VIEW.width * scale, VIEW.height * scale);
  sky.ctx.scale(scale, scale);
  sky.ctx.drawImage(paintSky(), 0, 0);

  const layers = LAYER_SPECS.map((spec) => {
    const { surface, ctx } = prepare(spec.tileWidth * scale, VIEW.height * scale);
    ctx.scale(scale, scale);
    spec.paint(ctx, spec.tileWidth);
    return {
      factor: spec.factor,
      tileWidth: spec.tileWidth,
      surface,
      scaledWidth: spec.tileWidth * scale,
      scaledHeight: VIEW.height * scale,
    };
  });

  return {
    draw(ctx, cameraX, cameraY) {
      ctx.drawImage(sky.surface, 0, 0, VIEW.width, VIEW.height);

      for (const layer of layers) {
        const scroll = cameraX * layer.factor;
        const start = -(((scroll % layer.tileWidth) + layer.tileWidth) % layer.tileWidth);
        const y = -cameraY * layer.factor;

        for (let x = start - layer.tileWidth; x < VIEW.width + layer.tileWidth; x += layer.tileWidth) {
          ctx.drawImage(layer.surface, x, y, layer.tileWidth, VIEW.height);
        }
      }
    },
  };
}