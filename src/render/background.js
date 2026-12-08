import { VIEW, RENDER } from '../core/config.js';
import { sprite } from './assetLoader.js';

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

const CAVE_LAYER_SPECS = [
  { factor: 0.16, tileWidth: 1280, paint: paintCaveArches },
  { factor: 0.38, tileWidth: 1440, paint: paintCaveWalls },
  { factor: 0.85, tileWidth: 1000, paint: paintCaveNear },
];

/**
 * Stage 1 memakai satu latar mulus dari tilesheet biru-putih:
 * langit polos -> satu baris cakrawala -> isi bukit sampai dasar layar.
 */
const JUNGLE_TILE = 72; // 24 px sumber x 3
/** Y logis tempat baris cakrawala mulai (dasarnya di atas permukaan tanah). */
const JUNGLE_HORIZON_Y = 400;
/** Pola cakrawala yang diulang berurutan pada satu baris. */
const JUNGLE_HORIZON_KEYS = ['bgHorizon1', 'bgHorizon2', 'bgHorizon3', 'bgHorizon4'];

/**
 * Stage 2 (gua) dilukis utuh di resolusi 1/3 lalu diperbesar tanpa penghalusan,
 * supaya siluet pilar, akar, dan cahaya tampil sebagai pixel art yang serasi
 * dengan tile Kenney.
 */
const CAVE_PIXEL_SCALE = 3;

/** Stage 3 (langit badai) dirender di resolusi 1/3 dengan cara yang sama. */
const SKY_PIXEL_SCALE = 3;

const SKY_LAYER_SPECS = [
  { factor: 0.16, tileWidth: 1280, paint: paintSkyBanks },
  { factor: 0.4, tileWidth: 1440, paint: paintSkyTowers },
  { factor: 0.85, tileWidth: 1100, paint: paintSkyNear },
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
  // Pixel art: jangan dihaluskan saat layer di-scale.
  ctx.imageSmoothingEnabled = false;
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

/* --- Latar Stage 1 dari tilesheet pixel-art ------------------------------ */

/**
 * Satu latar Stage 1 yang menyatu: langit polos, satu baris cakrawala
 * (awan + bukit bergantian), lalu isi bukit sampai dasar layar. Tile isi
 * bukit berwarna sama persis dengan dasar tile cakrawala, jadi sambungannya
 * tidak terlihat. Mengembalikan false kalau ada tile yang gagal dimuat.
 */
function paintJungleBackdrop(ctx, width) {
  const sky = sprite('bgSky');
  const fill = sprite('bgHillFill');
  const horizon = JUNGLE_HORIZON_KEYS.map((key) => sprite(key));
  if (!sky || !fill || horizon.some((img) => !img)) return false;

  const size = JUNGLE_TILE;
  // Tile pengisi digambar 1 px lebih besar (73 px) dengan jarak tetap 72 px:
  // tepi tile berikutnya tertutup 1 px sehingga tidak ada garis celah rambut
  // (mis. dari Windows DPI scaling) di antara tile latar.
  const spread = size + 1;

  // Langit: diulang tanpa celah sampai garis cakrawala.
  for (let y = 0; y < JUNGLE_HORIZON_Y; y += size) {
    for (let x = 0; x < width; x += size) ctx.drawImage(sky, x, y, spread, spread);
  }

  // Cakrawala: satu baris, pola 1-2-3-4 berulang.
  for (let i = 0, x = 0; x < width; i += 1, x += size) {
    ctx.drawImage(horizon[i % horizon.length], x, JUNGLE_HORIZON_Y, spread, spread);
  }

  // Isi bukit: dari dasar cakrawala sampai bawah layar.
  const fillTop = JUNGLE_HORIZON_Y + size;
  for (let y = fillTop; y < VIEW.height; y += size) {
    for (let x = 0; x < width; x += size) ctx.drawImage(fill, x, y, spread, spread);
  }

  return true;
}

function paintCaveSky() {
  const { surface, ctx } = prepare(VIEW.width, VIEW.height);

  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#080b12');
  gradient.addColorStop(0.5, '#10192a');
  gradient.addColorStop(1, '#1b2a3a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Cahaya biru dingin dari celah atas
  const glow = ctx.createRadialGradient(VIEW.width * 0.42, -40, 40, VIEW.width * 0.42, -40, 520);
  glow.addColorStop(0, 'rgba(120, 196, 255, 0.35)');
  glow.addColorStop(0.5, 'rgba(90, 150, 220, 0.12)');
  glow.addColorStop(1, 'rgba(90, 150, 220, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  return surface;
}

/** Lengkung batu jauh + barisan stalaktit siluet. */
function paintCaveArches(ctx, width) {
  ctx.fillStyle = 'rgba(24, 34, 48, 0.9)';
  for (let i = 0; i < 3; i += 1) {
    const cx = 180 + i * 470;
    ctx.beginPath();
    ctx.arc(cx, VIEW.height + 90, 260, Math.PI * 1.06, Math.PI * 1.94);
    ctx.fill();
  }

  // Stalaktit jauh
  ctx.fillStyle = 'rgba(20, 29, 42, 0.95)';
  for (let i = 0; i < 14; i += 1) {
    const x = 30 + i * 92;
    const length = 40 + ((i * 53) % 90);
    ctx.beginPath();
    ctx.moveTo(x - 16, 0);
    ctx.lineTo(x + 16, 0);
    ctx.lineTo(x, length);
    ctx.closePath();
    ctx.fill();
  }
}

/** Dinding batu berlapis dengan urat mineral. */
function paintCaveWalls(ctx, width) {
  ctx.fillStyle = 'rgba(30, 42, 58, 0.9)';
  for (let i = 0; i < 7; i += 1) {
    const x = 20 + i * 210;
    const w = 130 + ((i * 47) % 80);
    const top = 120 + ((i * 89) % 260);
    ctx.fillRect(x, top, w, VIEW.height - top);
  }

  ctx.strokeStyle = 'rgba(120, 200, 255, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const x = 60 + i * 160;
    ctx.beginPath();
    ctx.moveTo(x, 180 + (i % 3) * 120);
    ctx.lineTo(x + 40, 340 + (i % 4) * 80);
    ctx.stroke();
  }
}

/** Akar & jamur bercahaya di lapisan terdekat. */
function paintCaveNear(ctx, width) {
  ctx.strokeStyle = 'rgba(58, 42, 34, 0.85)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i += 1) {
    const x = 40 + i * 118;
    const length = 90 + ((i * 67) % 150);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + 22, length * 0.6, x - 12, length);
    ctx.stroke();
  }

  const glowColors = ['rgba(124, 231, 255, 0.35)', 'rgba(183, 140, 255, 0.3)', 'rgba(138, 255, 193, 0.28)'];
  for (let i = 0; i < 12; i += 1) {
    const x = 70 + i * 84;
    const y = VIEW.height - 20 - ((i * 43) % 80);
    const color = glowColors[i % glowColors.length];
    const halo = ctx.createRadialGradient(x, y, 2, x, y, 46);
    halo.addColorStop(0, color);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, 46, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* --- Stage 3: langit badai ------------------------------------------------ */

function paintStormSky() {
  const { surface, ctx } = prepare(VIEW.width, VIEW.height);

  // Langit badai: pita warna rata, bukan gradasi halus — hasilnya tetap
  // terbaca sebagai pixel art setelah surface 1/3 diperbesar.
  const bands = ['#1b2a49', '#25405f', '#33527c', '#5b7a9c', '#8aa6c0', '#b9cfe0'];
  const bandHeight = VIEW.height / bands.length;
  for (let i = 0; i < bands.length; i += 1) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, Math.round(i * bandHeight), VIEW.width, Math.ceil(bandHeight));
  }

  // Cahaya dingin di balik awan badai: cincin diskret, bukan gradasi radial.
  const glowX = VIEW.width * 0.68;
  const glowY = VIEW.height * 0.42;
  const rings = [
    [420, 'rgba(255, 226, 170, 0.06)'],
    [300, 'rgba(255, 230, 178, 0.09)'],
    [180, 'rgba(255, 236, 186, 0.13)'],
    [90, 'rgba(255, 242, 205, 0.18)'],
  ];
  for (const [radius, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(glowX, glowY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bintang samar di langit atas.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 197) % VIEW.width;
    const y = 30 + ((i * 83) % 220);
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  return surface;
}

function cloudBank(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;

  const puffs = [
    [0.18, 0.62, 0.22, 0.32],
    [0.34, 0.4, 0.22, 0.42],
    [0.52, 0.28, 0.26, 0.52],
    [0.7, 0.46, 0.2, 0.38],
    [0.86, 0.64, 0.16, 0.28],
  ];
  for (const [px, py, rx, ry] of puffs) {
    ctx.beginPath();
    ctx.ellipse(x + width * px, y + height * py, width * rx, height * ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dasar rata seperti hamparan kabut, bukan segitiga.
  ctx.fillRect(x + width * 0.04, y + height * 0.58, width * 0.92, height * 0.42);
}

function paintSkyBanks(ctx, width) {
  // Laut awan jauh di kaki layar.
  ctx.fillStyle = 'rgba(214, 231, 244, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= width; x += 16) {
    const y = 596 + Math.sin(x * 0.006) * 16 + Math.sin(x * 0.017) * 7;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, VIEW.height);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 5; i += 1) {
    cloudBank(ctx, 60 + i * 280, 540 - (i % 2) * 40, 320, 120, 'rgba(233, 243, 250, 0.5)');
  }

  // Pulau batu kecil yang melayang jauh di antara awan.
  ctx.fillStyle = 'rgba(92, 112, 142, 0.55)';
  for (let i = 0; i < 4; i += 1) {
    const x = 180 + i * 330;
    const y = 470 + (i % 2) * 60;
    ctx.beginPath();
    ctx.moveTo(x - 46, y);
    ctx.lineTo(x + 52, y);
    ctx.lineTo(x + 26, y + 34);
    ctx.lineTo(x - 4, y + 58);
    ctx.lineTo(x - 30, y + 30);
    ctx.closePath();
    ctx.fill();
  }
}

function paintSkyTowers(ctx, width) {
  const towers = [
    { x: 40, w: 340, h: 240 },
    { x: 460, w: 400, h: 300 },
    { x: 900, w: 320, h: 220 },
  ];
  for (const tower of towers) {
    cloudBank(ctx, tower.x, VIEW.height - tower.h - 60, tower.w, tower.h, 'rgba(146, 168, 196, 0.3)');
  }

  // Siluet pulau melayang yang lebih dekat (bukan kerucut: punggung tumpul).
  for (let i = 0; i < 3; i += 1) {
    const x = 130 + i * 460;
    const y = 300 + (i % 2) * 90;
    const w = 150 + (i % 2) * 40;

    cloudBank(ctx, x - w * 0.42, y - 26, w * 0.9, 44, 'rgba(224, 236, 246, 0.3)');

    ctx.fillStyle = 'rgba(78, 96, 124, 0.4)';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + 4);
    ctx.quadraticCurveTo(x, y - 20, x + w / 2, y + 4);
    ctx.lineTo(x + w * 0.3, y + 44);
    ctx.lineTo(x + 16, y + 82);
    ctx.lineTo(x - 12, y + 56);
    ctx.lineTo(x - w * 0.34, y + 30);
    ctx.closePath();
    ctx.fill();

    // Lumut tipis di puncak pulau jauh.
    ctx.fillStyle = 'rgba(126, 168, 150, 0.45)';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y + 4);
    ctx.quadraticCurveTo(x, y - 20, x + w / 2, y + 4);
    ctx.quadraticCurveTo(x, y - 8, x - w / 2, y + 4);
    ctx.closePath();
    ctx.fill();
  }
}

function paintSkyNear(ctx, width) {
  // Gumpalan awan tipis yang lewat cepat di depan.
  for (let i = 0; i < 4; i += 1) {
    const x = 40 + i * 280;
    const y = 120 + (i % 2) * 260;
    // Dua lapis ellips rata sebagai pengganti gradasi halus.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.beginPath();
    ctx.ellipse(x + 130, y, 150, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
    ctx.beginPath();
    ctx.ellipse(x + 130, y - 6, 104, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Percikan yang terbawa angin.
  ctx.strokeStyle = 'rgba(226, 240, 250, 0.35)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i += 1) {
    const x = 30 + i * 92;
    const y = 80 + ((i * 137) % 520);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 20, y - 8, x + 38, y + 2);
    ctx.stroke();
  }
}

/* ------------------------------ Stage 4: ruang kosong ------------------- */

const ROOM_LAYER_SPECS = [
  { factor: 0.12, tileWidth: 1280, paint: paintRoomDetails },
];

/** Ruangan beton gelap: dinding panel, satu lampu gantung, lantai berdebu. */
function paintRoom() {
  const { surface, ctx } = prepare(VIEW.width, VIEW.height);

  const wall = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  wall.addColorStop(0, '#1b1e25');
  wall.addColorStop(0.52, '#15181e');
  wall.addColorStop(1, '#0c0d11');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Panel beton: garis sambungan vertikal & horizontal samar.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.lineWidth = 2;
  for (let x = 80; x < VIEW.width; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW.height - 120);
    ctx.stroke();
  }
  for (let y = 150; y < VIEW.height - 120; y += 150) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }

  // Noda lembap & retak halus di dinding.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let i = 0; i < 9; i += 1) {
    const x = 60 + ((i * 337) % (VIEW.width - 120));
    const y = 90 + ((i * 193) % 340);
    ctx.beginPath();
    ctx.ellipse(x, y, 24 + (i % 4) * 14, 10 + (i % 3) * 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Balok langit-langit gelap.
  ctx.fillStyle = '#0a0b0e';
  ctx.fillRect(0, 0, VIEW.width, 34);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.fillRect(0, 34, VIEW.width, 3);

  // Lampu gantung: kabel, kap, dan kerucut cahaya hangat.
  const lampX = 640;
  const lampY = 150;
  ctx.strokeStyle = '#08090b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(lampX, 34);
  ctx.lineTo(lampX, lampY);
  ctx.stroke();

  const cone = ctx.createLinearGradient(lampX, lampY, lampX, 620);
  cone.addColorStop(0, 'rgba(255, 226, 156, 0.2)');
  cone.addColorStop(0.65, 'rgba(255, 226, 156, 0.06)');
  cone.addColorStop(1, 'rgba(255, 226, 156, 0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(lampX - 16, lampY);
  ctx.lineTo(lampX + 16, lampY);
  ctx.lineTo(lampX + 300, 600);
  ctx.lineTo(lampX - 300, 600);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#23262c';
  ctx.beginPath();
  ctx.moveTo(lampX - 34, lampY + 18);
  ctx.lineTo(lampX + 34, lampY + 18);
  ctx.lineTo(lampX + 14, lampY);
  ctx.lineTo(lampX - 14, lampY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 236, 177, 0.9)';
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 20, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vignette supaya ruangan terasa sempit.
  const vignette = ctx.createRadialGradient(
    VIEW.width / 2,
    VIEW.height * 0.45,
    240,
    VIEW.width / 2,
    VIEW.height * 0.45,
    760,
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  return surface;
}

/** Lapisan dekat: pipa dinding, kabel, dan ventilasi yang lewat pelan. */
function paintRoomDetails(ctx) {
  ctx.strokeStyle = 'rgba(60, 64, 72, 0.5)';
  ctx.lineWidth = 6;
  for (const x of [140, 150, 980, 990]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 600);
    ctx.stroke();
  }

  // Kabel menjuntai di dinding belakang.
  ctx.strokeStyle = 'rgba(24, 26, 30, 0.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    const x = 220 + i * 300;
    ctx.beginPath();
    ctx.moveTo(x, 34);
    ctx.quadraticCurveTo(x + 60, 120, x + 120, 60);
    ctx.stroke();
  }

  // Ventilasi gelap dekat langit-langit.
  for (const x of [420, 860]) {
    ctx.fillStyle = 'rgba(9, 10, 12, 0.75)';
    ctx.fillRect(x, 70, 96, 54);
    ctx.strokeStyle = 'rgba(120, 124, 132, 0.18)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 8, 80 + i * 12);
      ctx.lineTo(x + 88, 80 + i * 12);
      ctx.stroke();
    }
  }
}

export function createBackground(theme = 'jungle') {
  const scale = RENDER.backgroundScale;
  const cave = theme === 'cave';
  const storm = theme === 'sky';
  const room = theme === 'room';
  // Stage 2 & Stage 3 digambar di resolusi rendah lalu diperbesar: pixel art.
  const pixel = cave ? CAVE_PIXEL_SCALE : storm ? SKY_PIXEL_SCALE : 1;
  const sky = prepare(
    Math.round((VIEW.width * scale) / pixel),
    Math.round((VIEW.height * scale) / pixel),
  );
  sky.ctx.scale(scale / pixel, scale / pixel);

  // Stage 1: satu latar utuh (langit + cakrawala + isi bukit), tanpa gradasi
  // atau matahari prosedural yang bisa bertabrakan dengan tile.
  const spriteBackdrop =
    !room &&
    !cave &&
    !storm &&
    Boolean(
      sprite('bgSky') && sprite('bgHillFill') && JUNGLE_HORIZON_KEYS.every((key) => sprite(key)),
    );

  const backdropPainted = spriteBackdrop && paintJungleBackdrop(sky.ctx, VIEW.width);

  if (!backdropPainted) {
    sky.ctx.drawImage(
      room ? paintRoom() : cave ? paintCaveSky() : storm ? paintStormSky() : paintSky(),
      0,
      0,
    );
  }

  const layerSpecs = room
    ? ROOM_LAYER_SPECS
    : cave
      ? CAVE_LAYER_SPECS
      : storm
        ? SKY_LAYER_SPECS
        : spriteBackdrop
          ? []
          : LAYER_SPECS;

  const layers = layerSpecs.map((spec) => {
    const { surface, ctx } = prepare(
      Math.round((spec.tileWidth * scale) / pixel),
      Math.round((VIEW.height * scale) / pixel),
    );
    ctx.scale(scale / pixel, scale / pixel);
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
      // Latar gua diperbesar dari resolusi 1/3: wajib tanpa penghalusan.
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sky.surface, 0, 0, VIEW.width, VIEW.height);

      for (const layer of layers) {
        const scroll = cameraX * layer.factor;
        const start = -(((scroll % layer.tileWidth) + layer.tileWidth) % layer.tileWidth);
        const y = -cameraY * layer.factor;

        for (let x = start - layer.tileWidth; x < VIEW.width + layer.tileWidth; x += layer.tileWidth) {
          // x/y dibulatkan: scroll parallax pecahan memunculkan garis rambut
          // antar potongan layer saat kamera bergerak.
          ctx.drawImage(layer.surface, Math.round(x), Math.round(y), layer.tileWidth, VIEW.height);
        }
      }
    },
  };
}