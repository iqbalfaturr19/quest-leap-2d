/* ---------------------------------------------------------------------------
 * Pemuat sprite pixel-art.
 *
 * Semua PNG berasal dari tilesheet Kenney di `public/assets/platformers/`:
 *   Tiles/tile_XXXX.png            -> tilemap_packed.png            (20 kolom, 18 px)
 *   Tiles/Characters/tile_XXXX.png -> tilemap-characters_packed.png (9 kolom, 24 px)
 *   Tiles/Backgrounds/tile_XXXX.png-> tilemap-backgrounds_packed.png(8 kolom, 24 px)
 *
 * Nomor file = (baris * jumlahKolom) + kolom, jadi daftar di SPRITES adalah
 * satu-satunya tempat yang perlu diubah kalau ada gambar yang mau ditukar.
 *
 * Dua mode:
 *   'new' (default) -> memakai PNG di SPRITES.
 *   'old'           -> TIDAK memakai PNG sama sekali; semua pemanggil otomatis
 *                      jatuh ke gambar prosedural lama. Dipakai kartu
 *                      "Ronde 1 · Old" di lobby sebagai pembanding desain.
 *
 * Kalau sebuah gambar gagal dimuat, `sprite()` mengembalikan null dan pemanggil
 * otomatis memakai gambar prosedural lama.
 * ------------------------------------------------------------------------- */

/** public/ disajikan dari root; BASE_URL mengikuti `base` di vite.config.js. */
const BASE = `${import.meta.env.BASE_URL}assets/platformers/Tiles/`;

export const SPRITES = Object.freeze({
  /* --- Terrain (Stage 1) --- */
  grassSingle: 'tile_0020.png',
  grassLeft: 'tile_0021.png',
  grassMid: 'tile_0022.png',
  grassRight: 'tile_0023.png',
  /** Pengisi tanah polos di bawah rumput (seamless, tanpa bingkai). */
  dirt: 'tile_0004.png',
  /* Balok platform melayang: tile 0047-0050, bukan tile rumput tanah. */
  platformLeft: 'tile_0048.png',
  platformMid: 'tile_0049.png',
  platformRight: 'tile_0050.png',
  platformSingle: 'tile_0047.png',
  crate: 'tile_0010.png',
  /** Crate yang sudah disundul: blok kosong (tile_0009), digambar lebih gelap. */
  crateUsed: 'tile_0009.png',
  brick: 'tile_0009.png',
  pipeTop: 'tile_0095.png',
  pipeBody: 'tile_0115.png',
  flower: 'tile_0125.png',
  bush: 'tile_0126.png',
  grassTuft: 'tile_0124.png',

  /* --- Stage 2 (Jurang Akar): batu kelabu dari set `Rock/` --- */
  /** Permukaan pilar: tebing batu bertepi terang (kiri + tengah + kanan). */
  rockTopLeft: 'Rock/tile_0054.png',
  rockTopMid: 'Rock/tile_0061.png',
  rockTopRight: 'Rock/tile_0062.png',
  /** Isi & dinding pilar: batu polos (seamless) + sisi terang/gelap. */
  rockWallLeft: 'Rock/tile_0063.png',
  rockFill: 'Rock/tile_0064.png',
  rockWallRight: 'Rock/tile_0065.png',
  /** Plafon gua: batu polos berbintik, tanpa bingkai tile. */
  rockCeiling: 'Rock/tile_0064.png',
  /** Platform melayang tanah/kayu coklat. */
  rockPlatSingle: 'tile_0047.png',
  rockPlatLeft: 'tile_0048.png',
  rockPlatMid: 'tile_0049.png',
  rockPlatRight: 'tile_0050.png',
  /** Duri gua (stalaktit jatuh): ujungnya menghadap ke bawah saat dibalik. */
  caveSpike: 'tile_0068.png',
  bluePipeTop: 'tile_0095.png',
  bluePipeBody: 'tile_0115.png',

  /* --- Stage 3 (Langit Badai): pulau marmer melayang + pijakan awan --- */
  /** Permukaan atas pulau (dengan overdraw +1 px di mid). */
  marbleTopLeft: 'Marble/tile_0036.png',
  marbleTopMid: 'Marble/tile_0037.png',
  marbleTopRight: 'Marble/tile_0038.png',
  /** Permukaan atas pulau selebar satu tile saja (pulau paling kecil). */
  marbleTopSingle: 'Marble/tile_0039.png',
  /** Badan pulau: tepi lurus kiri/kanan + isi polos. */
  marbleWallLeft: 'Marble/tile_0045.png',
  marbleFill: 'Marble/tile_0046.png',
  marbleWallRight: 'Marble/tile_0047.png',
  /** Sisi miring pulau yang mengecil (kiri & kanan). */
  marbleSlopeLeft: 'Marble/tile_0007.png',
  marbleSlopeRight: 'Marble/tile_0008.png',
  /** Ujung bawah pulau. */
  marbleBotMid: 'Marble/tile_0055.png',
  /** Pijakan awan putih melayang. */
  cloudLeft: 'tile_0153.png',
  cloudMid: 'tile_0154.png',
  cloudRight: 'tile_0155.png',
  cloudSingle: 'tile_0156.png',

  /* --- Karakter pilihan di lobby (idle/walk per karakter) --- */
  steveIdle: 'Characters/tile_0000.png',
  steveWalk: 'Characters/tile_0001.png',
  kevinIdle: 'Characters/tile_0002.png',
  kevinWalk: 'Characters/tile_0003.png',
  jenifferIdle: 'Characters/tile_0004.png',
  jenifferWalk: 'Characters/tile_0005.png',
  alexIdle: 'Characters/tile_0006.png',
  alexWalk: 'Characters/tile_0007.png',
  georgeIdle: 'Characters/tile_0009.png',
  georgeWalk: 'Characters/tile_0010.png',

  /* --- Aktor & item --- */
  playerIdle: 'Characters/tile_0000.png',
  playerWalk: 'Characters/tile_0001.png',
  enemy: 'Characters/tile_0016.png',
  /** Kelelawar gua: dua frame kepakan sayap (bertengger / terbang). */
  bat1: 'Characters/tile_0024.png',
  bat2: 'Characters/tile_0025.png',
  hunterBox: 'Characters/tile_0012.png',
  hunterSleep: 'tile_0009.png',
  spike: 'tile_0068.png',
  coin: 'tile_0151.png',
  checkpoint: 'tile_0086.png',
  powerup: 'tile_0067.png',

  /* --- Latar Stage 1: satu tema biru-putih --- */
  bgSky: 'Backgrounds/tile_0000.png',
  bgHorizon1: 'Backgrounds/tile_0008.png',
  bgHorizon2: 'Backgrounds/tile_0009.png',
  bgHorizon3: 'Backgrounds/tile_0010.png',
  bgHorizon4: 'Backgrounds/tile_0011.png',
  bgHillFill: 'Backgrounds/tile_0016.png',

  /* --- Latar lobby: pemandangan hijau yang digelapkan --- */
  lobbyBgSky: 'Backgrounds/tile_0006.png',
  lobbyBgHorizon1: 'Backgrounds/tile_0014.png',
  lobbyBgHorizon2: 'Backgrounds/tile_0015.png',
  lobbyBgFill: 'Backgrounds/tile_0022.png',

  
});

/** Ukuran satu tile sumber (px). Semua sprite terrain/aktor memakai 18 px. */
export const TILE_SIZE = 18;

const images = Object.create(null);

let variant = 'new';
let ready = false;

/**
 * Pilih mode gambar: 'new' (sprite PNG) atau 'old' (prosedural, tanpa PNG).
 * Panggil sebelum dunia/latar dibuat karena keduanya menggambar sekali di awal.
 */
export function setSpriteVariant(name) {
  variant = name === 'old' ? 'old' : 'new';
}

/** Mode gambar yang sedang aktif. */
export function spriteVariant() {
  return variant;
}

/**
 * Memuat seluruh PNG di SPRITES. Selalu resolve (gambar yang gagal dilewati)
 * dan tidak pernah menggantung lebih lama dari `timeoutMs`.
 */
export function loadAssets(timeoutMs = 10000) {
  const jobs = Object.entries(SPRITES).map(
    ([key, file]) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          images[key] = img;
          resolve();
        };
        img.onerror = () => resolve();
        img.src = BASE + file;
      }),
  );

  const all = Promise.all(jobs).then(() => {
    ready = true;
  });

  let timer;
  const guard = new Promise((resolve) => {
    timer = setTimeout(() => {
      ready = true;
      resolve();
    }, timeoutMs);
  });

  return Promise.race([all, guard]).finally(() => clearTimeout(timer));
}

/** Gambar yang sudah termuat, atau null kalau mode 'old'/belum/gagal. */
export function sprite(name) {
  if (variant === 'old') return null;
  return images[name] ?? null;
}

/** true kalau seluruh manifest sudah selesai dicoba dimuat. */
export function assetsReady() {
  return ready;
}

/**
 * Menggambar sprite ke kotak (x, y, w, h). Mengembalikan false kalau gambar
 * tidak tersedia, sehingga pemanggil bisa jatuh ke gambar prosedural.
 */
/** Cache versi gelap sprite: `${name}@${shade}` -> canvas. */
const shadedCache = Object.create(null);

/**
 * Versi gelap dari sebuah sprite (shade 0-1 = skala kecerahan). Digambar sekali
 * ke canvas kecil lalu di-cache, dan hanya piksel gambar yang digelapkan
 * (bagian transparan tetap transparan).
 */
function shadedSprite(name, shade) {
  const img = sprite(name);
  if (!img) return null;

  const cacheKey = `${name}@${shade}`;
  const cached = shadedCache[cacheKey];
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const off = canvas.getContext('2d');
  off.drawImage(img, 0, 0);
  off.globalCompositeOperation = 'source-atop';
  off.fillStyle = `rgba(0, 0, 0, ${1 - shade})`;
  off.fillRect(0, 0, canvas.width, canvas.height);

  shadedCache[cacheKey] = canvas;
  return canvas;
}

/**
 * Menggambar sprite ke kotak (x, y, w, h). `shade` < 1 menggambar versi yang
 * lebih gelap (mis. crate yang sudah disundul). Mengembalikan false kalau
 * gambar tidak tersedia, sehingga pemanggil bisa jatuh ke gambar prosedural.
 */
export function drawSprite(ctx, name, x, y, w, h, shade = 1) {
  const img = shade < 1 ? shadedSprite(name, shade) : sprite(name);
  if (!img) return false;
  // Tepi dibulatkan ke piksel utuh supaya tile yang bersebelahan menempel
  // tanpa celah rambut (sub-pixel gap) saat kamera bergerak.
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.drawImage(img, rx, ry, Math.round(x + w) - rx, Math.round(y + h) - ry);
  return true;
}

/** Sprite yang diulang (tile) lalu dipotong ke kotak (x, y, w, h). */
export function tileSprite(ctx, name, x, y, w, h, size) {
  const img = sprite(name);
  if (!img) return false;

  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(x + w) - rx;
  const rh = Math.round(y + h) - ry;

  ctx.save();
  ctx.beginPath();
  ctx.rect(rx, ry, rw, rh);
  ctx.clip();
  for (let py = ry; py < ry + rh; py += size) {
    for (let px = rx; px < rx + rw; px += size) {
      ctx.drawImage(img, px, py, size, size);
    }
  }
  ctx.restore();
  return true;
}
