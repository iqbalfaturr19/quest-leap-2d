import { CLOUD, ROOM_MOMENT, VIEW } from '../core/config.js';
import { sprite, drawSprite } from './assetLoader.js';

/* ---------------------------------------------------------------------------
 * Menggambar semua solid (tanah, pijakan, brick, crate, pipe) + dekorasi.
 * Stage 1 memakai sprite pixel-art dari `assetLoader.js`; kalau gambar gagal
 * dimuat, tiap fungsi jatuh kembali ke bentuk prosedural lamanya.
 * ------------------------------------------------------------------------- */

/** Skala tile: sumber 18 px -> 36 px di dunia (2x, tetap tajam). */
const TILE_PX = 36;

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
  // Gelombang memakai koordinat DUNIA (x + px), bukan koordinat lokal, supaya
  // sambungan antar potongan tanah tidak terlihat sebagai garis.
  ctx.beginPath();
  for (let px = 0; px <= w; px += 10) {
    const surface = y + Math.sin((x + px) * 0.055) * 3.5;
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
    const top = y + Math.sin((x + px) * 0.055) * 3.5;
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

/**
 * Tanah Stage 1: satu baris tile rumput di permukaan + tile tanah di bawahnya.
 * `edges` dipakai supaya potongan yang menyambung tidak diberi "ujung" sendiri.
 */
function drawGroundTiles(ctx, segment, edges, viewBottom) {
  const grassMid = sprite('grassMid');
  const dirt = sprite('dirt');
  if (!grassMid || !dirt) return false;

  // Koordinat dibulatkan: kamera bergerak pecahan, dan tepi tile yang pecahan
  // itulah yang memunculkan garis rambut berkedip saat layar bergeser.
  const x = Math.round(segment.x);
  const y = Math.round(segment.y);
  const w = Math.round(segment.w);
  const bottom = Math.min(segment.y + segment.h, viewBottom);
  if (bottom <= y) return true;

  const cols = Math.max(1, Math.round(w / TILE_PX));
  const leftKey = !edges || edges.left ? 'grassLeft' : 'grassMid';
  const rightKey = !edges || edges.right ? 'grassRight' : 'grassMid';

  // Tile pengisi digambar TILE_PX + 1 (37 px) sementara jarak antar kolom tetap
  // 36 px, jadi tepi kolom berikutnya tertutup 1 px. Overlap inilah yang
  // menghapus garis celah rambut (Windows DPI scaling) saat kamera bergerak.
  // Kolom paling kanan tetap pas TILE_PX supaya lebar luar segmen presisi.
  const spread = TILE_PX + 1;

  // Baris rumput: satu kolom -> grassSingle; lebih dari satu -> kiri/tengah/kanan.
  for (let i = 0; i < cols; i += 1) {
    const key =
      cols === 1 ? 'grassSingle' : i === 0 ? leftKey : i === cols - 1 ? rightKey : 'grassMid';
    const tileW = i === cols - 1 ? TILE_PX : spread;
    drawSprite(ctx, key, x + i * TILE_PX, y, tileW, spread);
  }

  // Tanah polos (dirtFill): tile utuh ke bawah, juga tanpa clip, sampai lewat
  // tepi bawah layar. Tile terakhir tidak terpotong di tengah.
  const rows = Math.max(1, Math.ceil((bottom - (y + TILE_PX)) / TILE_PX));
  for (let row = 0; row < rows; row += 1) {
    const py = y + TILE_PX + row * TILE_PX;
    for (let i = 0; i < cols; i += 1) {
      const tileW = i === cols - 1 ? TILE_PX : spread;
      drawSprite(ctx, 'dirt', x + i * TILE_PX, py, tileW, spread);
    }
  }

  return true;
}

/**
 * Tebing batu Stage 2 (Jurang Akar): baris atas memakai rockTop*, tubuh tebing
 * memakai rockWall* di tepi dan rockFill di tengah. Tile pengisi di-overdraw
 * 1 px seperti tanah Stage 1 supaya tidak ada celah sub-pixel saat kamera geser.
 */
function drawCaveGroundTiles(ctx, segment, edges, viewBottom, flatTop = false) {
  const topMid = sprite('rockTopMid');
  const fill = sprite('rockFill');
  const wallLeft = sprite('rockWallLeft');
  const wallRight = sprite('rockWallRight');
  if (!topMid || !fill || !wallLeft || !wallRight) return false;

  const x = Math.round(segment.x);
  const y = Math.round(segment.y);
  const w = Math.round(segment.w);
  const bottom = Math.min(segment.y + segment.h, viewBottom);
  if (bottom <= y) return true;

  const cols = Math.max(1, Math.round(w / TILE_PX));
  const openLeft = !edges || edges.left;
  const openRight = !edges || edges.right;
  const spread = TILE_PX + 1;
  // Plafon tidak boleh kosong hanya karena tile khususnya gagal dimuat.
  const ceilingKey = sprite('rockCeiling') ? 'rockCeiling' : 'rockFill';

  // Plafon gua: batu polos (rockCeiling) saja, tanpa baris tile berbingkai dan
  // tanpa dinding tepi, supaya menyatu alami dengan stalaktit.
  if (flatTop) {
    const rows = Math.max(1, Math.ceil((bottom - y) / TILE_PX));
    for (let row = 0; row < rows; row += 1) {
      const py = y + row * TILE_PX;
      for (let i = 0; i < cols; i += 1) {
        const tileW = i === cols - 1 ? TILE_PX : spread;
        drawSprite(ctx, ceilingKey, x + i * TILE_PX, py, tileW, spread);
      }
    }
    return true;
  }

  // Setiap tile digambar TILE_PX + 1 pada jarak tetap TILE_PX, baik lebar
  // maupun tinggi, jadi tepi kolom/baris berikutnya tertutup 1 px. Overdraw
  // inilah yang menghapus garis celah putih di sambungan vertikal tebing.
  for (let i = 0; i < cols; i += 1) {
    const key =
      i === 0 && openLeft
        ? 'rockTopLeft'
        : i === cols - 1 && openRight
          ? 'rockTopRight'
          : 'rockTopMid';
    const tileW = i === cols - 1 ? TILE_PX : spread;
    drawSprite(ctx, key, x + i * TILE_PX, y, tileW, spread);
  }

  const rows = Math.max(1, Math.ceil((bottom - (y + TILE_PX)) / TILE_PX));
  for (let row = 0; row < rows; row += 1) {
    const py = y + TILE_PX + row * TILE_PX;
    for (let i = 0; i < cols; i += 1) {
      const key =
        i === 0 && openLeft
          ? 'rockWallLeft'
          : i === cols - 1 && openRight
            ? 'rockWallRight'
            : 'rockFill';
      const tileW = i === cols - 1 ? TILE_PX : spread;
      drawSprite(ctx, key, x + i * TILE_PX, py, tileW, spread);
    }
  }

  return true;
}

function drawGround(
  ctx,
  segment,
  theme = 'jungle',
  edges = null,
  viewBottom = Infinity,
  flatTop = false,
) {
  if (theme === 'sky') {
    if (drawSkyIslandTiles(ctx, segment)) return;
    drawSkyGround(ctx, segment);
    return;
  }

  if (theme === 'cave') {
    if (drawCaveGroundTiles(ctx, segment, edges, viewBottom, flatTop)) return;
    drawStoneGround(ctx, segment);
    return;
  }

  if (theme === 'room') {
    drawRoomGround(ctx, segment);
    return;
  }

  if (drawGroundTiles(ctx, segment, edges, viewBottom)) return;

  const height = segment.h;
  dirtBody(ctx, segment.x, segment.y + 8, segment.w, height - 8, segment.index + 7);

  // Tepi tanah lebih gelap hanya di ujung yang benar-benar terbuka. Potongan
  // yang menyambung dengan potongan lain (mis. daratan ujung) tidak diberi
  // garis tepi, jadi trap tidak bisa dikenali dari jahitannya.
  ctx.fillStyle = 'rgba(58, 36, 20, 0.35)';
  if (!edges || edges.left) ctx.fillRect(segment.x, segment.y + 10, 6, height - 10);
  if (!edges || edges.right) ctx.fillRect(segment.x + segment.w - 6, segment.y + 10, 6, height - 10);

  grassBand(ctx, segment.x, segment.y, segment.w, segment.index + 3);
}

/** Pilar batu gua: batu gelap dengan tepi berkilau, tanpa rumput. */
function drawStoneGround(ctx, segment) {
  const { x, y, w } = segment;
  const bottom = Math.min(segment.y + segment.h, segment.y + 420);
  const h = bottom - y;

  const rock = ctx.createLinearGradient(0, y, 0, y + h);
  rock.addColorStop(0, '#4b5368');
  rock.addColorStop(0.28, '#343b4c');
  rock.addColorStop(1, '#20252f');
  ctx.fillStyle = rock;
  ctx.fillRect(x, y, w, h);

  // Retakan & bintik mineral (deterministik)
  ctx.strokeStyle = 'rgba(16, 20, 28, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < Math.floor(w / 70); i += 1) {
    const cx = x + 24 + ((i * 97 + segment.index * 41) % Math.max(1, w - 48));
    ctx.beginPath();
    ctx.moveTo(cx, y + 14);
    ctx.lineTo(cx + 10, y + 58 + (i % 3) * 22);
    ctx.lineTo(cx - 4, y + 96 + (i % 2) * 30);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(160, 226, 255, 0.22)';
  for (let i = 0; i < Math.floor(w / 90); i += 1) {
    const gx = x + 30 + ((i * 71 + segment.index * 23) % Math.max(1, w - 60));
    ctx.beginPath();
    ctx.arc(gx, y + 30 + (i % 4) * 16, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tepi atas batu menangkap cahaya
  ctx.fillStyle = '#75819d';
  ctx.fillRect(x, y, w, 5);
  ctx.fillStyle = 'rgba(150, 226, 255, 0.35)';
  ctx.fillRect(x, y + 5, w, 2);

  ctx.fillStyle = 'rgba(8, 11, 16, 0.45)';
  ctx.fillRect(x, y + 7, 5, h - 7);
  ctx.fillRect(x + w - 5, y + 7, 5, h - 7);
}

/**
 * Pijakan melayang Stage 1: tile ujung kiri/kanan + tile tengah berulang (atau
 * satu tile untuk pijakan pendek). Tile digambar setinggi penuh (36 px) dengan
 * permukaan atas rata dengan atas hitbox, jadi tidak ada bagian yang terpotong
 * walaupun hitbox pijakan hanya 24 px.
 */
function drawPijakanTiles(ctx, pijakan) {
  const leftImg = sprite('platformLeft');
  const mid = sprite('platformMid');
  const right = sprite('platformRight');
  const single = sprite('platformSingle');
  if (!leftImg || !mid || !right || !single) return false;

  const height = TILE_PX;
  const left = Math.round(pijakan.x);
  const top = Math.round(pijakan.y);
  const width = Math.round(pijakan.w);

  if (width <= TILE_PX) {
    drawSprite(ctx, 'platformSingle', left, top, width, height);
    return true;
  }

  const rightX = left + width - TILE_PX;

  // Overdraw +1 px seperti pada tanah: tile kiri dan setiap tile tengah
  // digambar 37 px pada jarak tetap 36 px, jadi tepi kanannya menimpa 1 px
  // tile berikutnya dan sambungan platLeft/platMid/platRight tidak lagi
  // memunculkan garis celah vertikal.
  const spread = TILE_PX + 1;

  drawSprite(ctx, 'platformLeft', left, top, spread, height);
  for (let px = left + TILE_PX; px < rightX; px += TILE_PX) {
    ctx.drawImage(mid, px, top, spread, height);
  }

  // Tile kanan digambar terakhir dan pas TILE_PX, sehingga ujung luar platform
  // tetap presisi dan kelebihan 1 px dari tile tengah tertutup rapi.
  drawSprite(ctx, 'platformRight', rightX, top, TILE_PX, height);
  return true;
}

/** Retakan permanen: petunjuk jujur bahwa pijakan ini akan langsung hancur. */
function drawPijakanCracks(ctx, pijakan) {
  const { x, y, w, h } = pijakan;

  ctx.strokeStyle = 'rgba(40, 26, 14, 0.62)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y + 3);
  ctx.lineTo(x + w * 0.36, y + h + 6);
  ctx.moveTo(x + w * 0.66, y + 2);
  ctx.lineTo(x + w * 0.58, y + h + 4);
  ctx.moveTo(x + w * 0.48, y + 2);
  ctx.lineTo(x + w * 0.5, y + h - 4);
  ctx.stroke();
}

function drawPijakan(ctx, pijakan, theme = 'jungle') {
  const { x, y, w, h } = pijakan;

  if (theme === 'sky') {
    // Pijakan awan: tile Kenney awan putih; yang lenyap digambar samar.
    if (pijakan.alpha != null) {
      if (!drawCloudPijakanTiles(ctx, pijakan, pijakan.alpha)) {
        drawCloudPijakan(ctx, pijakan, pijakan.alpha);
      }
      return;
    }
    if (drawCloudPijakanTiles(ctx, pijakan)) return;
    drawCloudPijakan(ctx, pijakan);
    return;
  }

  if (theme === 'cave') {
    if (drawRockPijakanTiles(ctx, pijakan)) return;
    drawStonePijakan(ctx, pijakan);
    return;
  }

  // Sprite platform murni: retakan prosedural tidak lagi ditumpuk di atasnya.
  if (drawPijakanTiles(ctx, pijakan)) return;

  ctx.save();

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

  if (pijakan.rapuh) drawPijakanCracks(ctx, pijakan);

  ctx.restore();
}

/**
 * Pijakan melayang batu Stage 2: tile rockPlat* dengan trik overdraw +1 px pada
 * tile kiri dan tile tengah, sedangkan tile kanan tetap pas TILE_PX.
 */
function drawRockPijakanTiles(ctx, pijakan) {
  const leftImg = sprite('rockPlatLeft');
  const mid = sprite('rockPlatMid');
  const right = sprite('rockPlatRight');
  const single = sprite('rockPlatSingle');
  if (!leftImg || !mid || !right || !single) return false;

  const height = TILE_PX;
  const left = Math.round(pijakan.x);
  const top = Math.round(pijakan.y);
  const width = Math.round(pijakan.w);
  const spread = TILE_PX + 1;

  if (width <= TILE_PX) {
    drawSprite(ctx, 'rockPlatSingle', left, top, width, height);
    return true;
  }

  const rightX = left + width - TILE_PX;

  drawSprite(ctx, 'rockPlatLeft', left, top, spread, height);
  for (let px = left + TILE_PX; px < rightX; px += TILE_PX) {
    ctx.drawImage(mid, px, top, spread, height);
  }
  drawSprite(ctx, 'rockPlatRight', rightX, top, TILE_PX, height);
  return true;
}

/** Pijakan batu one-way di gua: lempeng batu dengan tepi berkilau. */
function drawStonePijakan(ctx, pijakan) {
  const { x, y, w, h } = pijakan;

  ctx.save();

  const body = ctx.createLinearGradient(0, y, 0, y + h + 14);
  body.addColorStop(0, '#5d677f');
  body.addColorStop(0.5, '#39404f');
  body.addColorStop(1, '#222834');
  ctx.fillStyle = body;
  roundRectPath(ctx, x, y, w, h + 12, 8);
  ctx.fill();

  ctx.strokeStyle = '#161b24';
  ctx.lineWidth = 2.4;
  roundRectPath(ctx, x, y, w, h + 12, 8);
  ctx.stroke();

  ctx.fillStyle = 'rgba(150, 226, 255, 0.4)';
  ctx.fillRect(x + 6, y + 2, w - 12, 2);

  ctx.fillStyle = 'rgba(164, 226, 255, 0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = x + w * (0.25 + i * 0.25);
    ctx.beginPath();
    ctx.arc(cx, y + h + 4, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Pulau langit Stage 3: lempeng batu berlumut yang meruncing ke bawah, seolah
 * mengambang di atas laut awan. Tidak ada garis sambungan karena setiap pulau
 * memang terpisah.
 */
function drawSkyGround(ctx, segment) {
  const { x, y, w } = segment;
  const depth = Math.min(segment.h, 300);
  const bottom = y + depth;

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - 18, y + depth * 0.42);
  ctx.lineTo(x + w - 64, y + depth * 0.78);
  ctx.lineTo(x + w * 0.5, bottom);
  ctx.lineTo(x + 64, y + depth * 0.78);
  ctx.lineTo(x + 18, y + depth * 0.42);
  ctx.closePath();

  const rock = ctx.createLinearGradient(0, y, 0, bottom);
  rock.addColorStop(0, '#8b9db4');
  rock.addColorStop(0.3, '#64788f');
  rock.addColorStop(0.75, '#465871');
  rock.addColorStop(1, '#2f3d52');
  ctx.fillStyle = rock;
  ctx.fill();

  // Bayangan sisi: pulau punya volume, bukan lempeng datar.
  const sideShade = ctx.createLinearGradient(x, 0, x + w, 0);
  sideShade.addColorStop(0, 'rgba(18, 26, 40, 0.5)');
  sideShade.addColorStop(0.16, 'rgba(18, 26, 40, 0)');
  sideShade.addColorStop(0.84, 'rgba(18, 26, 40, 0)');
  sideShade.addColorStop(1, 'rgba(18, 26, 40, 0.5)');
  ctx.fillStyle = sideShade;
  ctx.fill();

  // Lapisan batu horizontal dengan ujung tidak rata.
  ctx.strokeStyle = 'rgba(24, 32, 46, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i += 1) {
    const lay = y + i * 26;
    if (lay > bottom - 30) break;
    const inset = 18 + i * 9;
    ctx.beginPath();
    ctx.moveTo(x + inset, lay);
    ctx.lineTo(x + w - inset, lay + 3);
    ctx.stroke();
  }

  // Retakan kecil + butir mineral kebiruan.
  ctx.strokeStyle = 'rgba(22, 30, 44, 0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < Math.floor(w / 110); i += 1) {
    const cx = x + 40 + ((i * 127 + segment.index * 43) % Math.max(1, w - 80));
    ctx.beginPath();
    ctx.moveTo(cx, y + 22);
    ctx.lineTo(cx + 9, y + 54);
    ctx.lineTo(cx - 3, y + 84);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(198, 236, 255, 0.35)';
  for (let i = 0; i < Math.floor(w / 70); i += 1) {
    const px = x + 24 + ((i * 89 + segment.index * 37) % Math.max(1, w - 48));
    ctx.beginPath();
    ctx.arc(px, y + 40 + (i % 5) * 18, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Akar/rumput yang menjuntai dari tepi bawah lumut.
  ctx.strokeStyle = 'rgba(58, 92, 70, 0.8)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < Math.min(6, Math.max(2, Math.floor(w / 120))); i += 1) {
    const vx = x + 42 + ((i * 137 + segment.index * 53) % Math.max(1, w - 84));
    const length = 24 + (i % 3) * 16;
    ctx.beginPath();
    ctx.moveTo(vx, y + 16);
    ctx.quadraticCurveTo(vx + 8, y + 16 + length * 0.6, vx - 4, y + 16 + length);
    ctx.stroke();
  }

  // Lumut & rumput di permukaan.
  grassBand(ctx, x, y, w, segment.index + 11);

  ctx.fillStyle = 'rgba(214, 238, 255, 0.4)';
  ctx.fillRect(x + 4, y + 3, w - 8, 2);
}

/**
 * Pola ubin marmer untuk badan pulau Stage 3. Tile `marbleFill` digambar ke
 * canvas kecil TILE_PX + 1 px (overdraw) lalu diulang sebagai pattern, jadi
 * badan pulau terisi rapat tanpa garis sambungan putih antar baris tile.
 * Canvas + pattern di-cache karena fungsinya dipanggil tiap frame.
 */
let marblePattern = null;
let marblePatternSize = 0;
let marblePatternCtx = null;

function marbleFillPattern(ctx) {
  const img = sprite('marbleFill');
  if (!img) return null;

  const size = TILE_PX + 1;
  if (!marblePattern || marblePatternSize !== size || marblePatternCtx !== ctx) {
    const tile = document.createElement('canvas');
    tile.width = size;
    tile.height = size;
    const tileCtx = tile.getContext('2d');
    tileCtx.imageSmoothingEnabled = false;
    tileCtx.drawImage(img, 0, 0, size, size);
    marblePattern = ctx.createPattern(tile, 'repeat');
    marblePatternSize = size;
    marblePatternCtx = ctx;
  }

  return marblePattern;
}

/**
 * Pulau langit Stage 3 ("Langit Badai"): kerucut trapesium yang menyempit
 * mulus ke bawah, dimulai TEPAT DI BAWAH bibir permukaan (y + TILE) supaya
 * bingkai gelap tile permukaan terlihat tegas. Badan diisi pola `marbleFill`
 * lalu diberi garis tepi luar kiri-bawah-kanan, dan baris paling atas digambar
 * SETELAH `ctx.restore()` (di luar clip kerucut) memakai `marbleTopLeft` /
 * `marbleTopMid` (+1 px) / `marbleTopRight`, atau `marbleTopSingle` kalau
 * pulau hanya selebar satu tile. Mengembalikan false kalau gambar belum
 * termuat (pemanggil lalu memakai bentuk prosedural lama).
 */
function drawSkyIslandTiles(ctx, segment) {
  const topLeft = sprite('marbleTopLeft');
  const topMid = sprite('marbleTopMid');
  const topRight = sprite('marbleTopRight');
  if (!topLeft || !topMid || !topRight) return false;
  const singleKey = sprite('marbleTopSingle') ? 'marbleTopSingle' : 'marbleTopMid';

  const pattern = marbleFillPattern(ctx);
  if (!pattern) return false;

  const x = Math.round(segment.x);
  const y = Math.round(segment.y);
  const w = Math.round(segment.w);
  if (w <= 0) return true;

  // Overdraw +1 px pada jarak tetap TILE_PX: sambungan antar tile tidak
  // memunculkan garis celah walau kamera bergerak pecahan.
  const spread = TILE_PX + 1;
  const cols = Math.max(1, Math.round(w / TILE_PX));

  // Bibir permukaan: baris tile atas setinggi TILE_PX. Kerucut mulai di
  // bawahnya supaya bingkai gelap tile permukaan tetap kelihatan.
  const lipY = y + TILE_PX;
  // Tinggi kerucut ke bawah: ~65% lebar, maksimal 160 px. Ujung bawah 32 px.
  const depth = Math.min(w * 0.65, 160);
  const tipHalf = 16;
  const centerX = x + w / 2;

  // --- Badan pulau: kerucut terisi pola marmer -----------------------------
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, lipY);
  ctx.lineTo(x + w, lipY);
  ctx.lineTo(centerX + tipHalf, lipY + depth);
  ctx.lineTo(centerX - tipHalf, lipY + depth);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = pattern;
  ctx.fillRect(x, lipY, w, depth + 1);

  // Garis tepi luar kiri-bawah-kanan mengikuti sisi miring kerucut.
  ctx.strokeStyle = '#525866';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, lipY);
  ctx.lineTo(centerX - tipHalf, lipY + depth);
  ctx.lineTo(centerX + tipHalf, lipY + depth);
  ctx.lineTo(x + w, lipY);
  ctx.stroke();
  ctx.restore();

  // --- Permukaan atas pulau (0036 / 0037 / 0038) ---------------------------
  // Digambar setelah restore(): di luar clip kerucut, jadi lepas menutupi
  // bibir badan pulau dan tidak ikut terpotong sisi miring.
  for (let i = 0; i < cols; i += 1) {
    const px = x + i * TILE_PX;
    const isLast = i === cols - 1;
    const key =
      cols === 1
        ? singleKey
        : i === 0
          ? 'marbleTopLeft'
          : isLast
            ? 'marbleTopRight'
            : 'marbleTopMid';
    // Tile terakhir menutup sisa lebar segmen supaya bibir atas pas (x + w).
    const tileW = isLast ? Math.max(1, x + w - px) : spread;
    drawSprite(ctx, key, px, y, tileW, spread);
  }

  return true;
}

/**
 * Pijakan awan Stage 3 dari tile Kenney: ujung kiri/kanan + tile tengah
 * berulang (atau satu tile untuk pijakan pendek). Tile kiri & tengah
 * di-overdraw +1 px supaya sambungannya tidak bergaris; tile kanan pas
 * TILE_PX agar lebar luar pijakan tetap presisi.
 */
function drawCloudPijakanTiles(ctx, pijakan, alpha = 1) {
  const leftImg = sprite('cloudLeft');
  const mid = sprite('cloudMid');
  const right = sprite('cloudRight');
  const single = sprite('cloudSingle');
  if (!leftImg || !mid || !right || !single) return false;

  const height = TILE_PX;
  const left = Math.round(pijakan.x);
  const top = Math.round(pijakan.y);
  const width = Math.round(pijakan.w);

  ctx.save();
  ctx.globalAlpha = alpha;

  if (width <= TILE_PX + 2) {
    drawSprite(ctx, 'cloudSingle', left, top, Math.min(width, TILE_PX), height);
    ctx.restore();
    return true;
  }

  const spread = TILE_PX + 1;
  const rightX = left + width - TILE_PX;

  drawSprite(ctx, 'cloudLeft', left, top, spread, height);
  for (let px = left + TILE_PX; px < rightX; px += TILE_PX) {
    drawSprite(ctx, 'cloudMid', px, top, spread, height);
  }
  drawSprite(ctx, 'cloudRight', rightX, top, TILE_PX, height);

  ctx.restore();
  return true;
}

/** Awan pijakan: gumpalan putih dengan bayangan biru di bawahnya. */
function drawCloudPijakan(ctx, pijakan, alpha = 1) {
  const { x, y, w, h } = pijakan;
  const baseY = y + h * 0.5;
  const ry = h * 0.8;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.fillStyle = 'rgba(170, 196, 226, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, baseY + h * 0.34, w * 0.44, h * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fbff';
  const puffs = [
    [-0.32, 0.3, 0.16],
    [-0.14, 0.08, 0.2],
    [0.06, 0.22, 0.21],
    [0.27, 0.02, 0.18],
    [0.43, 0.36, 0.13],
  ];
  for (const [dx, dy, r] of puffs) {
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5 + w * dx, baseY + h * dy, w * r, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.42, baseY - h * 0.2, w * 0.19, ry * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBrick(ctx, brick) {
  const { x, y, w, h } = brick;
  const lift = brick.bump > 0 ? Math.sin(brick.bump * Math.PI) * 6 : 0;
  const top = y - lift;

  if (drawSprite(ctx, 'brick', x, top, w, h)) return;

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

  // Crate yang sudah disundul berganti jadi blok kosong (tile_0009) yang
  // digelapkan, jadi kelihatan "sudah dipakai".
  const crateKey = crate.used ? 'crateUsed' : 'crate';
  if (drawSprite(ctx, crateKey, x, top, w, h, crate.used ? 0.62 : 1)) return;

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

/* ------------------------- Stage 4: ruang kosong ------------------------ */

/** Lantai beton satu layar: slab abu-abu, sambungan ubin, dan debu. */
function drawRoomGround(ctx, segment) {
  const { x, y, w, h } = segment;

  const slab = ctx.createLinearGradient(0, y, 0, y + h);
  slab.addColorStop(0, '#4c5058');
  slab.addColorStop(0.16, '#34373e');
  slab.addColorStop(1, '#121317');
  ctx.fillStyle = slab;
  ctx.fillRect(x, y, w, h);

  // Ubin lantai: garis vertikal tiap 120 px, hanya di bagian atas slab.
  ctx.strokeStyle = 'rgba(8, 9, 12, 0.55)';
  ctx.lineWidth = 2;
  for (let px = 120; px < w; px += 120) {
    ctx.beginPath();
    ctx.moveTo(x + px, y + 3);
    ctx.lineTo(x + px, y + 46);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x, y + 46);
  ctx.lineTo(x + w, y + 46);
  ctx.stroke();

  // Tepi atas slab menangkap cahaya lampu.
  ctx.fillStyle = '#6a6e77';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(x, y + 4, w, 2);

  // Bintik & goresan beton (deterministik).
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  for (let i = 0; i < Math.floor(w / 34); i += 1) {
    const px = x + 14 + ((i * 61 + 17) % Math.max(1, w - 28));
    const py = y + 12 + ((i * 37) % 68);
    ctx.beginPath();
    ctx.arc(px, py, 1.8 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Pintu keluar logam sebagai finish Stage 4 (menggantikan pipa). */
function drawDoor(ctx, door) {
  const { x, y, w, h } = door;

  // Rangka pintu.
  ctx.fillStyle = '#08090b';
  roundRectPath(ctx, x - 8, y - 10, w + 16, h + 10, 6);
  ctx.fill();

  // Daun pintu logam.
  const panel = ctx.createLinearGradient(x, 0, x + w, 0);
  panel.addColorStop(0, '#2b2f36');
  panel.addColorStop(0.4, '#3d424a');
  panel.addColorStop(0.72, '#31353c');
  panel.addColorStop(1, '#1f2227');
  ctx.fillStyle = panel;
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.fill();

  ctx.strokeStyle = '#121418';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 6);
  ctx.lineTo(x + w / 2, y + h - 4);
  ctx.stroke();

  // Panel atas & bawah tiap daun.
  ctx.strokeStyle = 'rgba(12, 14, 18, 0.6)';
  ctx.lineWidth = 2;
  for (const dx of [6, w / 2 + 4]) {
    roundRectPath(ctx, x + dx, y + 10, w / 2 - 10, 54, 3);
    ctx.stroke();
    roundRectPath(ctx, x + dx, y + 72, w / 2 - 10, 48, 3);
    ctx.stroke();
  }

  // Gagang pintu.
  ctx.fillStyle = '#b9bec7';
  roundRectPath(ctx, x + w - 16, y + h * 0.52, 8, 18, 3);
  ctx.fill();

  // Lampu hijau + tulisan KELUAR di atas pintu.
  ctx.fillStyle = 'rgba(90, 240, 150, 0.16)';
  ctx.beginPath();
  ctx.arc(x + w / 2, y - 34, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f2a1c';
  roundRectPath(ctx, x + w / 2 - 34, y - 44, 68, 20, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(96, 240, 160, 0.7)';
  ctx.lineWidth = 1.5;
  roundRectPath(ctx, x + w / 2 - 34, y - 44, 68, 20, 5);
  ctx.stroke();

  ctx.fillStyle = '#8dffc4';
  ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('KELUAR', x + w / 2, y - 33);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function drawIllusionSign(ctx, item, floorY) {
  const x = item.x;
  const y = floorY - 46;

  ctx.strokeStyle = '#3a3d44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 2, floorY);
  ctx.lineTo(x - 2, y + 12);
  ctx.stroke();

  ctx.save();
  ctx.translate(x, y + 10);
  ctx.rotate(-0.04);
  ctx.fillStyle = '#c9a227';
  roundRectPath(ctx, -34, 0, 68, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#4a3a08';
  ctx.lineWidth = 2;
  roundRectPath(ctx, -34, 0, 68, 22, 4);
  ctx.stroke();

  ctx.fillStyle = '#26220f';
  ctx.font = 'bold 12px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.text, 0, 12);
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

/**
 * Duri palsu. `armed: true` = duri mengempis ke lantai saat pemain mendekat;
 * `armed: false` = hanya lukisan yang tidak bergerak. Keduanya tanpa collision.
 */
function drawFakeSpikes(ctx, item, floorY, playerCenter, moment = 0) {
  const width = 20;
  const height = 34;
  const total = item.count * width;
  const near = Math.abs(item.x + total / 2 - playerCenter);
  // Saat adegan Stage 4 semua duri "berdiri penuh" — termasuk yang cuma lukisan.
  const sink = item.armed ? Math.max(0, 1 - near / 130) * height * (1 - moment) : 0;
  const top = floorY - height + sink;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(item.x + total / 2, floorY + 4, total * 0.52, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < item.count; i += 1) {
    const x = item.x + i * width;
    const tip = top - (i % 2 === 0 ? 0 : -1);

    const metal = ctx.createLinearGradient(x, 0, x + width, 0);
    metal.addColorStop(0, '#7b828d');
    metal.addColorStop(0.45, '#d9dee6');
    metal.addColorStop(0.55, '#9aa1ab');
    metal.addColorStop(1, '#5b616a');
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(x + 1, floorY);
    ctx.lineTo(x + width / 2, tip);
    ctx.lineTo(x + width - 1, floorY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(30, 34, 39, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (!item.armed) {
    // Lukisan: beri sedikit bayangan supaya terlihat "ditempel" di lantai.
    ctx.fillStyle = 'rgba(10, 12, 15, 0.12)';
    ctx.fillRect(item.x, floorY - 2, total, 3);
  }
}

/** Stalaktit palsu: bergetar dan turun sedikit, tapi tidak pernah jatuh. */
function drawFakeRock(ctx, item, clock, playerCenter, moment = 0) {
  const near = Math.abs(item.x - playerCenter);
  const tremble = near < 340 ? Math.sin(clock * 26 + item.phase) * 2.4 : 0;
  const dip = Math.pow(Math.max(0, Math.sin(clock * 0.9 + item.phase)), 18) * 22;
  const bottom = item.length + dip;
  const x = item.x + tremble;
  // Adegan Stage 4: batu palsu meluncur turun lalu berhenti di tengah jalan.
  const drop = moment * ROOM_MOMENT.rockDrop;

  ctx.save();
  ctx.translate(0, drop);

  const rock = ctx.createLinearGradient(0, 0, 0, bottom);
  rock.addColorStop(0, '#2a2d34');
  rock.addColorStop(0.55, '#3b3f47');
  rock.addColorStop(1, '#23262c');
  ctx.fillStyle = rock;

  ctx.beginPath();
  ctx.moveTo(x - 46, 0);
  ctx.lineTo(x + 44, 0);
  ctx.lineTo(x + 34, bottom * 0.55);
  ctx.lineTo(x + 16, bottom * 0.8);
  ctx.lineTo(x + 2, bottom);
  ctx.lineTo(x - 14, bottom * 0.78);
  ctx.lineTo(x - 30, bottom * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(12, 14, 18, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 12, 10);
  ctx.lineTo(x + 4, 44);
  ctx.lineTo(x - 8, 78);
  ctx.stroke();

  ctx.restore();

  // Debu kecil saat batu "hampir" jatuh.
  if (dip > 6 || moment > 0) {
    ctx.fillStyle = 'rgba(180, 178, 168, 0.22)';
    for (let i = 0; i < 5; i += 1) {
      const py = bottom + drop + ((clock * 90 + i * 37) % 70);
      ctx.beginPath();
      ctx.arc(x - 12 + i * 7, py, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Lubang yang cuma cat: lantai di bawahnya tetap padat. */
function drawFakePit(ctx, item, floorY) {
  const { x, w } = item;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x + w / 2, floorY + 10, w / 2, 16, 0, 0, Math.PI * 2);
  ctx.clip();

  const depth = ctx.createLinearGradient(0, floorY - 6, 0, floorY + 26);
  depth.addColorStop(0, '#050607');
  depth.addColorStop(0.55, '#0b0d10');
  depth.addColorStop(1, '#15171b');
  ctx.fillStyle = depth;
  ctx.fillRect(x, floorY - 10, w, 40);
  ctx.restore();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, floorY + 10, w / 2, 16, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Pita peringatan kuning-hitam di kedua sisi lubang.
  for (const side of [-1, 1]) {
    const bx = side < 0 ? x - 34 : x + w + 4;
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(bx, floorY - 4, 30, 8);
    ctx.fillStyle = 'rgba(20, 18, 8, 0.8)';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(bx + 3 + i * 10, floorY - 4, 4, 8);
  }
}

/** Kristal palsu: berdenyut sebagai peringatan, tapi tidak pernah menyembur. */
function drawFakeCrystal(ctx, item, floorY, clock, moment = 0) {
  const pulse = moment > 0 ? 1 : 0.5 + 0.5 * Math.sin(clock * 2.2 + item.phase);

  // Adegan Stage 4: "semburan" selebar lantai, tapi tidak punya collision.
  if (moment > 0) {
    ctx.fillStyle = `rgba(255, 130, 130, ${0.16 + moment * 0.26})`;
    ctx.beginPath();
    ctx.moveTo(item.x - 3, floorY - 14);
    ctx.lineTo(item.x - 30 * moment, floorY);
    ctx.lineTo(item.x + 24 * moment, floorY);
    ctx.lineTo(item.x + 6, floorY - 14);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = `rgba(255, 96, 96, ${0.08 + pulse * 0.1})`;
  ctx.beginPath();
  ctx.arc(item.x, floorY - 46, 58 + pulse * 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7a3038';
  for (const [dx, height, lean] of [[-14, 46, -6], [0, 64, 0], [13, 38, 5]]) {
    ctx.beginPath();
    ctx.moveTo(item.x + dx, floorY);
    ctx.lineTo(item.x + dx + lean, floorY - height);
    ctx.lineTo(item.x + dx + 9, floorY);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = `rgba(255, 150, 150, ${0.35 + pulse * 0.45})`;
  ctx.beginPath();
  ctx.moveTo(item.x, floorY - 60);
  ctx.lineTo(item.x + 5, floorY - 12);
  ctx.lineTo(item.x - 3, floorY - 12);
  ctx.closePath();
  ctx.fill();
}

function drawFloorCrack(ctx, x, floorY) {
  ctx.strokeStyle = 'rgba(8, 9, 12, 0.7)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 26, floorY + 2);
  ctx.lineTo(x - 6, floorY + 16);
  ctx.lineTo(x + 4, floorY + 9);
  ctx.lineTo(x + 26, floorY + 24);
  ctx.stroke();
}

function drawRoomIllusions(ctx, world, player, clock) {
  const items = world.illusions ?? [];
  if (!items.length) return;

  const floorY = world.segments[0]?.y ?? 600;
  const playerCenter = player ? player.x + player.w / 2 : -9999;
  // Adegan Stage 4: 1 = tepat dipicu (semua ilusi bergerak), 0 = diam seperti biasa.
  const moment = world.moment ?? 0;

  for (const item of items) {
    switch (item.type) {
      case 'sign':
        drawIllusionSign(ctx, item, floorY);
        break;
      case 'spikes':
        drawFakeSpikes(ctx, item, floorY, playerCenter, moment);
        break;
      case 'rock':
        drawFakeRock(ctx, item, clock, playerCenter, moment);
        break;
      case 'pit':
        drawFakePit(ctx, item, floorY);
        break;
      case 'crystal':
        drawFakeCrystal(ctx, item, floorY, clock, moment);
        break;
      case 'crack':
        drawFloorCrack(ctx, item.x, floorY);
        break;
      default:
        break;
    }
  }
}

/** Pipa: bibir lebar di atas + batang tile yang diulang ke bawah. */
function drawPipeTiles(ctx, x, y, w, h, theme = 'jungle') {
  // Pipa Stage 2 memakai set biru tersendiri (bluePipeTop/Body).
  const cave = theme === 'cave';
  const top = sprite(cave ? 'bluePipeTop' : 'pipeTop');
  const body = sprite(cave ? 'bluePipeBody' : 'pipeBody');
  if (!top || !body) return false;

  const rimHeight = 38;
  const rimX = Math.round(x - 6);
  const rimY = Math.round(y);
  ctx.drawImage(top, rimX, rimY, Math.round(x + w + 6) - rimX, rimHeight);

  const bodyX = Math.round(x + 8);
  const bodyW = Math.round(x + w - 8) - bodyX;
  const bodyY = Math.round(y + rimHeight - 4);
  const bodyH = h - rimHeight + 4;
  if (bodyW <= 0 || bodyH <= 0) return true;

  ctx.save();
  ctx.beginPath();
  ctx.rect(bodyX, bodyY, bodyW, bodyH);
  ctx.clip();
  for (let py = bodyY; py < bodyY + bodyH; py += TILE_PX) {
    ctx.drawImage(body, bodyX, py, bodyW, TILE_PX);
  }
  ctx.restore();
  return true;
}

function drawPipe(ctx, pipe, theme = 'jungle') {
  const { x, w, h } = pipe;
  // Pipa bisa melompat (Stage 3: kabur dari pemain), jadi y visual terpisah.
  const y = pipe.y - (pipe.hop ?? 0);

  if (drawPipeTiles(ctx, x, y, w, h, theme)) return;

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

/** Jamur gua bercahaya. */
function drawMushroom(ctx, decor) {
  const { x, y, scale, hue } = decor;
  const caps = ['#7ce7ff', '#b78cff', '#8affc1'];
  const cap = caps[hue % caps.length];
  const cy = y - 16 * scale;

  ctx.strokeStyle = '#c9d6e4';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, cy + 3);
  ctx.stroke();

  ctx.shadowColor = cap;
  ctx.shadowBlur = 12;
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.ellipse(x, cy, 11 * scale, 7 * scale, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.arc(x - 3 * scale, cy - 2 * scale, 1.6 * scale, 0, Math.PI * 2);
  ctx.fill();
}

/** Kristal kecil yang tumbuh dari batu. */
function drawCrystal(ctx, decor) {
  const { x, y, scale, hue } = decor;
  const colors = ['#8fd8ff', '#c6a6ff', '#8affd4'];
  const color = colors[hue % colors.length];

  ctx.fillStyle = color;
  for (const [dx, height, lean] of [[-7, 22, -4], [0, 30, 0], [7, 18, 4]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * scale, y);
    ctx.lineTo(x + dx * scale + lean * scale, y - height * scale);
    ctx.lineTo(x + dx * scale + 6 * scale, y);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.moveTo(x, y - 28 * scale);
  ctx.lineTo(x + 4 * scale, y - 8 * scale);
  ctx.lineTo(x - 2 * scale, y - 8 * scale);
  ctx.closePath();
  ctx.fill();
}

/** Akar yang menjuntai dari celah batu. */
function drawRoot(ctx, decor) {
  const { x, y, scale } = decor;

  ctx.strokeStyle = '#5b4436';
  ctx.lineWidth = 4 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 8 * scale, y - 22 * scale, x - 4 * scale, y - 40 * scale);
  ctx.stroke();

  ctx.strokeStyle = '#7a5c47';
  ctx.lineWidth = 2 * scale;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 2 * scale, y - 14 * scale);
    ctx.quadraticCurveTo(
      x + side * 14 * scale,
      y - 18 * scale,
      x + side * 18 * scale,
      y - 28 * scale,
    );
    ctx.stroke();
  }
}

/** Dekorasi Stage 1 sebagai sprite: duduk di (x, y) dengan skala dekor. */
function drawDecorSprite(ctx, name, decor) {
  const img = sprite(name);
  if (!img) return false;

  const size = Math.round(TILE_PX * (decor.scale ?? 1));
  const left = Math.round(decor.x - size / 2);
  const top = Math.round(decor.y - size);
  ctx.drawImage(img, left, top, size, size);
  return true;
}

const DECOR_SPRITES = {
  flower: 'flower',
  bush: 'bush',
  grass: 'grassTuft',
};

function drawDecor(ctx, decor) {
  const spriteName = DECOR_SPRITES[decor.type];
  if (spriteName && drawDecorSprite(ctx, spriteName, decor)) return;

  switch (decor.type) {
    case 'flower':
      drawFlower(ctx, decor);
      break;
    case 'bush':
      drawBush(ctx, decor);
      break;
    case 'mushroom':
      drawMushroom(ctx, decor);
      break;
    case 'crystal':
      drawCrystal(ctx, decor);
      break;
    case 'root':
      drawRoot(ctx, decor);
      break;
    case 'rock':
      // Tidak ada tile batu di tilesheet: dekorasi batu tidak digambar.
      break;
    default:
      drawTallGrass(ctx, decor);
      break;
  }
}

export function drawTerrain(ctx, world, cameraX, cameraY, player = null, clock = 0) {
  const viewLeft = cameraX - 120;
  const viewRight = cameraX + VIEW.width + 120;
  const viewTop = cameraY - 120;
  const viewBottom = cameraY + VIEW.height + 120;

  const visible = (rect) =>
    rect.x + rect.w > viewLeft &&
    rect.x < viewRight &&
    rect.y + rect.h > viewTop &&
    rect.y < viewBottom;

  const theme = world.theme ?? 'jungle';

  // Plafon gua digambar rata (tanpa bingkai tile di bagian atas).
  if (world.ceiling && visible(world.ceiling)) {
    drawGround(ctx, world.ceiling, theme, null, Infinity, theme === 'cave');
  }

  // Segmen dan daratan ujung digambar dari satu daftar supaya potongan yang
  // bersambung terlihat sebagai satu tanah utuh (tanpa garis pemisah).
  const groundPieces = [...world.segments];
  for (const crumble of world.crumbles) if (!crumble.gone) groundPieces.push(crumble);

  const joined = (a, b) =>
    Math.abs(a.x + a.w - b.x) <= 1.5 &&
    Math.abs(a.y - b.y) <= 2 &&
    Math.abs(a.h - b.h) <= 2;

  const edgesOf = (piece) => ({
    left: !groundPieces.some((other) => other !== piece && joined(other, piece)),
    right: !groundPieces.some((other) => other !== piece && joined(piece, other)),
  });

  for (const piece of groundPieces) {
    if (!visible(piece)) continue;
    drawGround(ctx, piece, theme, edgesOf(piece), viewBottom);
  }
  // Pijakan palsu digambar identik dengan pijakan asli: itulah umpannya.
  for (const fake of world.fakePijakan ?? []) {
    if (!visible(fake)) continue;
    drawPijakan(ctx, fake, theme);
  }
  for (const pijakan of world.pijakan) {
    if (!visible(pijakan)) continue;
    if (pijakan.gone) {
      // Awan yang lenyap masih digambar samar: pemain bisa melihat kapan ia
      // kembali utuh, seperti retakan pijakan rapuh di Stage 1.
      if (pijakan.awan) {
        const progress = 1 - pijakan.timer / CLOUD.respawnTime;
        drawPijakan(ctx, { ...pijakan, alpha: 0.08 + progress * 0.18 }, theme);
      }
      continue;
    }
    drawPijakan(ctx, pijakan, theme);
  }
  for (const decor of world.decor) {
    if (decor.x > viewLeft && decor.x < viewRight) drawDecor(ctx, decor);
  }
  for (const brick of world.bricks) if (visible(brick)) drawBrick(ctx, brick);
  for (const crate of world.crates) if (visible(crate)) drawCrate(ctx, crate);

  if (theme === 'room') drawRoomIllusions(ctx, world, player, clock);

  if (visible(world.pipe)) {
    if (theme === 'room') drawDoor(ctx, world.pipe);
    else drawPipe(ctx, world.pipe, theme);
  }
  if (world.fakePipe && visible(world.fakePipe)) drawPipe(ctx, world.fakePipe, theme);
}