import {
  BRICK,
  CRATE,
  PIPE,
  PLAYER,
  VIEW,
  ENEMY,
  STAR,
  CHECKPOINT,
  POWER,
  SPIKES,
  HUNTER,
  STALACTITE,
  CRYSTAL,
  PIPE_RUN,
  LEVEL,
} from '../core/config.js';

/* ---------------------------------------------------------------------------
 * LEVEL = DATA, bukan kode. Angka di bawah hanya menjelaskan tata letak.
 *
 * ISTILAH (dipakai konsisten di kode):
 *   segmen  = potongan tanah besar (solid) di level
 *   pijakan = pijakan melayang one-way (pulau tanah kecil di atas tanah)
 *   crate   = kotak kayu berpolong spiral (disundul -> bintang)
 *
 * STAGE 1 — Rimba Terang (tema 'jungle'):
 *   12 segmen tanah panjang (±6.800 px). Duri, pijakan rapuh, kotak pemburu,
 *   bintang jebakan, pipa palsu.
 *
 * STAGE 2 — Jurang Akar (tema 'cave'):
 *   Bukan daratan panjang, tapi 12 PILAR batu terpisah di atas jurang tanpa
 *   dasar: lompat pilar ke pilar. Langit-langit batu menutup atas gua.
 *   Trap yang berbeda total dari Stage 1: STALAKTIT yang bergetar lalu jatuh,
 *   PIJAKAN PALSU (tampak seperti pijakan, tidak bisa dipijak), pijakan batu
 *   one-way, dan lantai yang runtuh. Tidak ada crate/brick/pipa palsu.
 * ------------------------------------------------------------------------- */

/** Meta stage: urutan level, tema visual, dan nama di HUD/layar. */
export const LEVELS = Object.freeze([
  {
    name: 'Rimba Terang',
    theme: 'jungle',
    blurb: 'Hutan terang · duri, kotak pemburu, bintang palsu',
    /** Pratinjau lobby = tangkapan layar asli stage ini. */
    image: 'lobby/stage-1.jpg',
  },
  {
    name: 'Jurang Akar',
    theme: 'cave',
    blurb: 'Gua pilar · stalaktit jatuh, pijakan palsu',
    image: 'lobby/stage-2.jpg',
  },
  {
    name: 'Langit Badai',
    theme: 'sky',
    blurb: 'Pulau langit · angin, awan rapuh, petir',
    image: 'lobby/stage-3.jpg',
  },
  {
    name: 'Ruang Kosong',
    theme: 'room',
    blurb: 'Satu ruangan · jebakan? Mana jebakan?',
    image: 'lobby/stage-4.jpg',
  },
]);

/* =========================== STAGE 1: JUNGLE ============================== */

const SEGMENT_WIDTHS = [520, 420, 380, 520, 460, 440, 380, 420, 400, 460, 440, 460];
const GAP_WIDTHS = [120, 150, 140, 130, 160, 120, 140, 150, 160, 130, 140];

/**
 * Lebar satu tile render Stage 1 (tile sumber 18 px digambar 2x = 36 px).
 * Panjang segmen, pijakan, dan daratan ujung dibulatkan ke kelipatan ini supaya
 * setiap kolom tile utuh dan tidak ada gambar yang terpotong di tengah tile.
 */
const TILE_RENDER = 36;
const snapTiles = (value) =>
  Math.max(TILE_RENDER, Math.round(value / TILE_RENDER) * TILE_RENDER);
const SURFACE_Y = [540, 520, 500, 540, 580, 620, 560, 520, 560, 520, 540, 520];

/** Indeks segmen yang mendapat pijakan melayang one-way (8 buah). */
const PIJAKAN_SEGMENTS = [0, 1, 3, 5, 7, 8, 9, 11];
const PIJAKAN_OFFSETS = [60, 90, 300, 80, 60, 120, 90, 200];
const PIJAKAN_WIDTHS = [160, 180, 180, 180, 160, 200, 160, 180];
/** Selisih aman terhadap lompatan (142 px). */
const PIJAKAN_RISE = 120;

/**
 * Pijakan rapuh: LANGSUNG hancur begitu dipijak (tanpa jeda, tanpa getar).
 * Indeks 5 berada di atas duri tersembunyi — jatuh = kena duri.
 */
const RAPUH_PIJAKAN = [2, 5];

/** Segmen tempat musuh jamur berpatroli + arah awalnya. */
const ENEMY_SEGMENTS = [2, 4, 6, 7, 9, 10];
const ENEMY_DIRECTIONS = [1, -1, 1, -1, 1, -1];

/** Indeks pijakan yang di atasnya ada bintang. */
const STAR_PIJAKAN = [0, 1, 2, 4, 6, 7];
/**
 * Bintang yang ternyata JEBAKAN: diambil = mati. Yang pertama ada tepat di
 * pijakan pertama setelah spawn (umpan termurah untuk belajar).
 */
const TRAP_STAR_PIJAKAN = [1, 6];
/** Jarak dasar bintang dari permukaan pijakan. Harus > tinggi pemain (58) +
 *  amplitudo bob (6) supaya bintang tidak menempel di badan pemain. */
const STAR_ABOVE_PIJAKAN = 72;
/**
 * Pijakan rapuh langsung hancur, jadi bintangnya hanya bisa diraih sambil
 * melompat dari tanah — diturunkan 28 px supaya puncak lompatan (142 px dari
 * tanah) benar-benar menyentuhnya, bukan sekadar mepet.
 */
const STAR_ABOVE_RAPUH = 44;

/** Titik checkpoint — titik respawn setelah disentuh. */
const CHECKPOINT_SEGMENTS = [3, 8];
/** Digeser dari tengah agar bendera tidak menembus pijakan melayang. */
const CHECKPOINT_LEFT_OFFSET = 60;

/** Power-up melayang di atas tanah. */
const POWERUP_SEGMENTS = [5, 9];

const CRATE_SEGMENTS = [2, 9];
/**
 * Crate melayang seperti brick: dasar 76 px di atas tanah supaya bisa disundul
 * dari bawah (tinggi pemain 58, jangkauan kepala saat lompat ±200). Atapnya
 * (76 + 56 = 132) masih terjangkau lompatan (±142), jadi bintang yang keluar
 * tetap bisa diambil dengan melompat dari atas crate.
 */
const CRATE_BOTTOM_LIFT = 76;
/** Digeser ke kanan segmen agar tidak bertumpuk dengan pijakan melayang. */
const CRATE_OFFSET_FROM_RIGHT = 90;
const BRICK_SEGMENT = 6;
const BRICK_COUNT = 4;
const BRICK_LIFT = 120;
/** Satu brick berisi jebakan: disundul -> duri menerkam dari tanah. */
const CURSED_BRICK_INDEX = 2;

const PIPE_DISTANCE_FROM_RIGHT = 360;
/** Pipa palsu yang memicu "Stage Clear" bohong, di segmen sebelum pipa asli. */
const FAKE_PIPE_SEGMENT = 10;
const FAKE_PIPE_OFFSET = 300;

/**
 * Duri. mode 'static' = terlihat sejak awal (adil), 'pop' = tersembunyi lalu
 * menerkam saat pemain mendekat. Koordinat = offset dari tepi kiri segmen.
 */
const SPIKE_DATA = [
  { segment: 3, offset: 190, mode: 'static' },
  { segment: 3, offset: 240, mode: 'static' },
  { segment: 3, offset: 290, mode: 'static' },
  { segment: 4, offset: 240, mode: 'pop' },
  { segment: 4, offset: 330, mode: 'pop' },
  { segment: 6, offset: 300, mode: 'pop' },
  { segment: 7, offset: 150, mode: 'pop' },
  { segment: 8, offset: 220, mode: 'pop' },
  { segment: 9, offset: 300, mode: 'static' },
  { segment: 10, offset: 170, mode: 'pop' },
];

/**
 * Daratan di UJUNG segmen yang LANGSUNG lenyap saat dipijak (tanpa jeda,
 * tanpa getar). 72 px (2 tile) supaya kolom tile tetap utuh.
 */
const CRUMBLE_DATA = [
  { segment: 1, width: 72 },
  { segment: 7, width: 72 },
];

/**
 * Kotak pemburu: crate yang bangun dan merayap ke arah pemain.
 */
const HUNTER_DATA = [
  { segment: 4, offset: 370, speed: 140 },
  { segment: 9, offset: 200, speed: 170 },
];

const DECOR_STEP = 90;

/* ============================ STAGE 2: CAVE =============================== */

/** Tebal langit-langit batu di atas gua. */
const CAVE_CEILING_HEIGHT = 70;

/**
 * Pilar batu: [lebar, celah setelahnya, permukaan atas].
 * Jurang di antaranya tanpa dasar (jatuh = mati). Selisih naik maksimum 70 px
 * dan celah maksimum 170 px — masih di dalam lompatan normal (naik 142,
 * jarak lari ±221) sehingga tidak ada lompatan yang mustahil.
 */
const CAVE_PILLARS = [
  [420, 140, 560],
  [240, 150, 500],
  [220, 160, 440],
  [280, 170, 470],
  [200, 150, 400],
  [260, 170, 440],
  [220, 160, 380],
  [300, 170, 420],
  [200, 150, 500],
  [240, 170, 460],
  [260, 160, 540],
  [320, 0, 480],
];

/** Pijakan batu one-way di dalam gua: { segmen, offset, lebar, tinggi di atas pilar }. */
const CAVE_PIJAKAN = [
  { segment: 4, offset: 30, width: 160, rise: 110 },
  { segment: 6, offset: 40, width: 160, rise: 100 },
  { segment: 9, offset: 50, width: 150, rise: 110 },
  // Pijakan tambahan: jalur alternatif di pilar yang belum punya batu loncatan.
  { segment: 2, offset: 40, width: 150, rise: 100 },
  { segment: 10, offset: 40, width: 150, rise: 100 },
];

/**
 * Pijakan PALSU: digambar persis seperti pijakan batu, tetapi tidak punya
 * collision sama sekali. Diletakkan melayang di tengah celah — umpannya adalah
 * "batu loncatan yang terlihat lebih mudah" daripada melompat langsung.
 */
const CAVE_FAKE_PIJAKAN = [
  { afterSegment: 1, width: 130, y: 430 },
  { afterSegment: 5, width: 150, y: 350 },
  { afterSegment: 8, width: 140, y: 430 },
];

/**
 * Stalaktit di atas celah (indeks celah = indeks segmen sebelum celah).
 * Dua sisanya diganti varian baru: runtuh beruntun & penghancur pijakan.
 */
const CAVE_STALACTITES = [
  { gap: 1, length: 200 },
  { gap: 3, length: 220 },
];

/**
 * Runtuh beruntun: tiga stalaktit di atas pilar lebar pertama, dipicu
 * serentak dengan jeda bertingkat. Pemain harus menembus ritme jatuhnya.
 */
const CAVE_ROCKFALL = [
  { offset: 230, length: 200 },
  { offset: 300, length: 230 },
  { offset: 370, length: 190 },
];
const CAVE_ROCKFALL_STAGGER = 0.22;

/**
 * Stalaktit penghancur pijakan: digantung di atas pijakan pilar 6 dan dipicu
 * saat pemain menginjak pijakan itu. Jalan pintas hancur, pemain turun ke pilar.
 */
const CAVE_BREAKER = { pijakan: 1, length: 140 };

/**
 * Pilar yang ambles setelah dipijak beberapa saat, beserta kedalamannya.
 * Dipilih yang lompatan berikutnya tetap terjangkau: pilar 2 turun 80 (naik 50
 * ke pilar 3), pilar 8 turun 40 (naik 80 ke pilar 9 — masih di dalam lompatan).
 * Keduanya bersih: tanpa checkpoint, pijakan, bintang, atau musuh.
 */
const CAVE_SINK_PILLARS = [
  { index: 2, amount: 80 },
  { index: 8, amount: 40 },
];

/** Kelelawar: { segmen, fase awal }. Terbang melintas pilar dari kanan ke kiri. */
const CAVE_CRYSTALS = [
  { segment: 3, phase: 0 },
  { segment: 5, phase: 1.1 },
];

/** Bintang bebas di atas pilar: { segmen, offset, tinggi di atas permukaan }. */
const CAVE_STARS = [
  { segment: 1, offset: 150, lift: 120 },
  { segment: 7, offset: 190, lift: 120 },
  { segment: 10, offset: 180, lift: 130 },
];

const CAVE_ENEMY_SEGMENTS = [1, 4, 7, 9, 10];
const CAVE_ENEMY_DIRECTIONS = [1, -1, 1, -1, 1];
const CAVE_CHECKPOINT_SEGMENTS = [3, 7];
const CAVE_POWERUP_SEGMENT = 5;

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/* ============================ BANGUN STAGE 1 ============================== */

function buildSegments() {
  const segments = [];
  let cursor = 0;

  for (let i = 0; i < SEGMENT_WIDTHS.length; i += 1) {
    // Batas kanan digeser paling jauh ±18 px agar pas kelipatan tile.
    const width = snapTiles(SEGMENT_WIDTHS[i]);
    const y = SURFACE_Y[i];
    segments.push({ x: cursor, y, w: width, h: LEVEL.worldHeight - y, index: i });
    cursor += width + (GAP_WIDTHS[i] ?? 0);
  }

  return { segments, worldWidth: cursor };
}

/**
 * Memotong ujung segmen menjadi potongan "daratan ujung" terpisah: segmen
 * utama memendek, potongan ujungnya jadi solid sendiri yang langsung lenyap.
 */
function buildCrumbles(segments) {
  const crumbles = [];

  for (const item of CRUMBLE_DATA) {
    const segment = segments[item.segment];
    const width = Math.min(snapTiles(item.width), segment.w - TILE_RENDER);
    const x = segment.x + segment.w - width;

    crumbles.push({
      x,
      y: segment.y,
      w: width,
      h: segment.h,
      type: 'ground',
      index: segment.index,
      /** true = sudah lenyap (collision & render melewatinya). */
      gone: false,
    });

    segment.w -= width;
  }

  return crumbles;
}

function buildPijakan(segments) {
  const pijakan = [];
  for (let i = 0; i < PIJAKAN_SEGMENTS.length; i += 1) {
    const segment = segments[PIJAKAN_SEGMENTS[i]];
    const width = snapTiles(PIJAKAN_WIDTHS[i]);
    pijakan.push({
      x: segment.x + PIJAKAN_OFFSETS[i],
      y: segment.y - PIJAKAN_RISE,
      w: width,
      h: LEVEL.pijakanHeight,
      type: 'pijakan',
      /** true = langsung hancur saat dipijak. */
      rapuh: RAPUH_PIJAKAN.includes(i),
      /** true = sudah hancur, collision melewatinya. */
      gone: false,
    });
  }
  return pijakan;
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

function buildJungle() {
  const { segments, worldWidth } = buildSegments();
  const lastSegment = segments[segments.length - 1];

  // Ujung segmen dipotong lebih dulu supaya dekor/solid tidak memakai area itu.
  const crumbles = buildCrumbles(segments);

  const solids = [];
  const pijakan = buildPijakan(segments);

  for (const segment of segments) {
    solids.push({
      x: segment.x,
      y: segment.y,
      w: segment.w,
      h: segment.h,
      type: 'ground',
    });
  }

  solids.push(...crumbles);

  const crates = CRATE_SEGMENTS.map((index) => {
    const segment = segments[index];
    return {
      x: segment.x + segment.w - CRATE_OFFSET_FROM_RIGHT,
      y: segment.y - CRATE_BOTTOM_LIFT - CRATE.height,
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
      cursed: i === CURSED_BRICK_INDEX,
      used: false,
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

  const fakeSegment = segments[FAKE_PIPE_SEGMENT];
  const fakePipe = {
    x: fakeSegment.x + FAKE_PIPE_OFFSET,
    y: fakeSegment.y - PIPE.height,
    w: PIPE.width,
    h: PIPE.height,
    type: 'pipe',
  };

  const spikeSpawns = SPIKE_DATA.map((item) => {
    const segment = segments[item.segment];
    return {
      x: segment.x + item.offset,
      y: segment.y - SPIKES.height,
      mode: item.mode,
    };
  });

  const decorBlockers = [
    ...crates,
    { x: pipe.x, w: pipe.w },
    { x: fakePipe.x, w: fakePipe.w },
    ...spikeSpawns.map((spike) => ({ x: spike.x, w: SPIKES.width })),
  ];
  const decor = buildDecor(segments, decorBlockers);

  const enemySpawns = ENEMY_SEGMENTS.map((index, i) => {
    const segment = segments[index];
    return {
      x: segment.x + segment.w / 2,
      y: segment.y - ENEMY.height,
      dir: ENEMY_DIRECTIONS[i],
    };
  });

  const hunterSpawns = HUNTER_DATA.map((item) => {
    const segment = segments[item.segment];
    return {
      x: segment.x + item.offset,
      y: segment.y - HUNTER.size,
      speed: item.speed,
    };
  });

  const starSpawns = STAR_PIJAKAN.map((index) => {
    const spot = pijakan[index];
    const lift = spot.rapuh ? STAR_ABOVE_RAPUH : STAR_ABOVE_PIJAKAN;
    return {
      x: spot.x + spot.w / 2 - STAR.size / 2,
      y: spot.y - STAR.size - lift,
      /** true = bintang jebakan (diambil = mati). */
      trap: TRAP_STAR_PIJAKAN.includes(index),
    };
  });

  const checkpointSpawns = CHECKPOINT_SEGMENTS.map((index) => {
    const segment = segments[index];
    return {
      x: segment.x + CHECKPOINT_LEFT_OFFSET,
      y: segment.y - CHECKPOINT.height,
      w: CHECKPOINT.width,
      h: CHECKPOINT.height,
    };
  });

  const powerupSpawns = POWERUP_SEGMENTS.map((index) => {
    const segment = segments[index];
    return {
      x: segment.x + segment.w / 2 - POWER.width / 2,
      y: segment.y - POWER.floatHeight,
      w: POWER.width,
      h: POWER.height,
    };
  });

  return {
    segments,
    ceiling: null,
    crumbles,
    solids,
    pijakan,
    fakePijakan: [],
    crates,
    bricks,
    pipe,
    fakePipe,
    spikeSpawns,
    decor,
    enemySpawns,
    hunterSpawns,
    starSpawns,
    stalactiteSpawns: [],
    sinkingPillars: [],
    crystalSpawns: [],
    lightningSpawns: [],
    windZones: [],
    checkpointSpawns,
    powerupSpawns,
    spawn: { x: 360, y: SURFACE_Y[0] - PLAYER.height },
    width: worldWidth,
    height: LEVEL.worldHeight,
  };
}

/* ============================ BANGUN STAGE 2 ============================== */

function buildCaveDecor(segments, blockers, skipSegments = []) {
  const decor = [];
  const rng = createRng(20261208);
  const types = ['mushroom', 'crystal', 'root', 'rock', 'mushroom', 'crystal'];

  for (const segment of segments) {
    // Pilar ambles tidak diberi dekor: dekor akan tertinggal melayang.
    if (skipSegments.includes(segment.index)) continue;
    for (let x = segment.x + 26; x < segment.x + segment.w - 26; x += 80) {
      const px = x + Math.round(rng() * 30) - 15;
      if (blockers.some((blocker) => Math.abs(px - (blocker.x + blocker.w / 2)) < 60)) continue;

      decor.push({
        type: types[Math.floor(rng() * types.length)],
        x: px,
        y: segment.y,
        scale: 0.8 + rng() * 0.5,
        hue: Math.floor(rng() * 3),
      });
    }
  }

  return decor;
}

function buildCave() {
  const segments = [];
  const gaps = [];
  let cursor = 0;

  for (let i = 0; i < CAVE_PILLARS.length; i += 1) {
    const [width, gap, top] = CAVE_PILLARS[i];
    segments.push({
      x: cursor,
      y: top,
      w: width,
      h: LEVEL.worldHeight - top,
      index: i,
      kind: 'stone',
    });
    cursor += width;

    if (gap > 0) {
      gaps.push({ x: cursor, w: gap });
      cursor += gap;
    } else {
      gaps.push({ x: cursor, w: 0 });
    }
  }

  const worldWidth = cursor;
  const lastSegment = segments[segments.length - 1];

  // Langit-langit batu: solid, sekaligus tempat stalaktit bergantung.
  const ceiling = {
    x: 0,
    y: 0,
    w: worldWidth,
    h: CAVE_CEILING_HEIGHT,
    type: 'ground',
    kind: 'stone',
  };

  const pijakan = CAVE_PIJAKAN.map((item) => {
    const segment = segments[item.segment];
    return {
      x: segment.x + item.offset,
      y: segment.y - item.rise,
      w: item.width,
      h: LEVEL.pijakanHeight,
      type: 'pijakan',
      kind: 'stone',
      rapuh: false,
      gone: false,
    };
  });

  const fakePijakan = CAVE_FAKE_PIJAKAN.map((item) => {
    const gap = gaps[item.afterSegment];
    return {
      x: gap.x + (gap.w - item.width) / 2,
      y: item.y,
      w: item.width,
      h: LEVEL.pijakanHeight,
      type: 'pijakan',
      kind: 'stone',
      rapuh: false,
      gone: false,
    };
  });

  const solids = segments.map((segment) => ({
    x: segment.x,
    y: segment.y,
    w: segment.w,
    h: segment.h,
    type: 'ground',
  }));
  solids.push(ceiling);

  // Pilar ambles: simpan pasangan segmen (render) + solid (collision).
  const sinkingPillars = CAVE_SINK_PILLARS.map((item) => ({
    segment: segments[item.index],
    solid: solids[item.index],
    baseY: segments[item.index].y,
    amount: item.amount,
    timer: 0,
    state: 'idle',
  }));

  const pipe = {
    x: lastSegment.x + lastSegment.w - 160,
    y: lastSegment.y - PIPE.height,
    w: PIPE.width,
    h: PIPE.height,
    type: 'pipe',
  };

  const rockfallTriggerX =
    segments[0].x + CAVE_ROCKFALL[0].offset + STALACTITE.width / 2;

  const stalactiteSpawns = [
    ...CAVE_STALACTITES.map((item) => {
      const gap = gaps[item.gap];
      return {
        x: gap.x + gap.w / 2 - STALACTITE.width / 2,
        y: CAVE_CEILING_HEIGHT,
        length: item.length,
      };
    }),
    ...CAVE_ROCKFALL.map((item, index) => ({
      x: segments[0].x + item.offset,
      y: CAVE_CEILING_HEIGHT,
      length: item.length,
      wave: 'pilar-0',
      waveTriggerX: rockfallTriggerX,
      delay: index * CAVE_ROCKFALL_STAGGER,
    })),
    {
      x: pijakan[CAVE_BREAKER.pijakan].x + pijakan[CAVE_BREAKER.pijakan].w - STALACTITE.width - 12,
      y: CAVE_CEILING_HEIGHT,
      length: CAVE_BREAKER.length,
      breakPijakan: pijakan[CAVE_BREAKER.pijakan],
    },
  ];

  const crystalSpawns = CAVE_CRYSTALS.map((item) => {
    const segment = segments[item.segment];
    return {
      // Masuk dari atas jurang KANAN pilar, keluar di jurang kirinya.
      x: segment.x + segment.w + CRYSTAL.edgeGap,
      endX: segment.x - CRYSTAL.edgeGap,
      y: segment.y,
      phase: item.phase,
    };
  });

  const starSpawns = [
    ...pijakan.map((spot) => ({
      x: spot.x + spot.w / 2 - STAR.size / 2,
      y: spot.y - STAR.size - STAR_ABOVE_PIJAKAN,
      trap: false,
    })),
    ...CAVE_STARS.map((item) => {
      const segment = segments[item.segment];
      return {
        x: segment.x + item.offset,
        y: segment.y - STAR.size - item.lift,
        trap: false,
      };
    }),
  ];

  const checkpointSpawns = CAVE_CHECKPOINT_SEGMENTS.map((index) => {
    const segment = segments[index];
    return {
      x: segment.x + CHECKPOINT_LEFT_OFFSET,
      y: segment.y - CHECKPOINT.height,
      w: CHECKPOINT.width,
      h: CHECKPOINT.height,
    };
  });

  const powerSegment = segments[CAVE_POWERUP_SEGMENT];
  const powerupSpawns = [
    {
      x: powerSegment.x + powerSegment.w / 2 - POWER.width / 2,
      y: powerSegment.y - POWER.floatHeight,
      w: POWER.width,
      h: POWER.height,
    },
  ];

  const enemySpawns = CAVE_ENEMY_SEGMENTS.map((index, i) => {
    const segment = segments[index];
    return {
      x: segment.x + segment.w / 2,
      y: segment.y - ENEMY.height,
      dir: CAVE_ENEMY_DIRECTIONS[i],
    };
  });

  const decorBlockers = [
    ...pijakan,
    ...checkpointSpawns,
    ...powerupSpawns,
    // Jalur terbang kelelawar: dekor tidak ditanam di sepanjang lintasannya.
    ...crystalSpawns.map((crystal) => ({ x: crystal.endX, w: crystal.x - crystal.endX })),
    { x: pipe.x, w: pipe.w },
  ];

  return {
    segments,
    ceiling,
    crumbles: [],
    solids,
    pijakan,
    fakePijakan,
    crates: [],
    bricks: [],
    pipe,
    fakePipe: null,
    spikeSpawns: [],
    decor: buildCaveDecor(
      segments,
      decorBlockers,
      CAVE_SINK_PILLARS.map((item) => item.index),
    ),
    enemySpawns,
    hunterSpawns: [],
    starSpawns,
    stalactiteSpawns,
    sinkingPillars,
    crystalSpawns,
    lightningSpawns: [],
    windZones: [],
    checkpointSpawns,
    powerupSpawns,
    spawn: { x: 100, y: CAVE_PILLARS[0][2] - PLAYER.height },
    width: worldWidth,
    height: LEVEL.worldHeight,
  };
}

/* ============================= STAGE 3: SKY ============================== */

/**
 * Pulau langit: [lebar, celah setelahnya, permukaan atas]. Bukan tanah
 * menyambung (Stage 1) atau pilar gua (Stage 2): deretan pulau kecil di atas
 * jurang awan, dengan pulau terakhir sebagai LANDASAN pipa finish.
 */
const SKY_ISLANDS = [
  [420, 150, 540],
  [260, 160, 470],
  [300, 140, 520],
  [260, 150, 450],
  [300, 150, 500],
  [280, 150, 430],
  [260, 150, 490],
  [300, 170, 460],
  [280, 150, 520],
  [260, 160, 480],
  [2200, 0, 520],
];

const SKY_RUNWAY_INDEX = SKY_ISLANDS.length - 1;

/** Awan rapuh di tengah celah: batu loncatan yang lenyap saat dipijak. */
const SKY_GAP_CLOUDS = [
  { gap: 1, width: 140, lift: 60, star: true },
  { gap: 4, width: 140, lift: 70, star: true },
  { gap: 7, width: 150, lift: 60, star: false },
];

/**
 * Awan umpan di atas pulau (jalur yang terlihat lebih mudah). Dua yang pertama
 * tambahan: pijakan cadangan untuk pulau yang sebelumnya cuma punya tanah.
 */
const SKY_ISLAND_CLOUDS = [
  { segment: 2, offset: 110, width: 160, lift: 120 },
  { segment: 4, offset: 40, width: 150, lift: 120 },
  { segment: 8, offset: 70, width: 170, lift: 130 },
];

/**
 * Zona angin yang mendorong pemain (arah -1 = ke kiri, menahan lari).
 * Zona sengaja TIDAK menutup celah antar pulau: lompatan lintas tebing harus
 * selalu bisa dilakukan. Angin bekerja di atas pulau, bukan di udara terbuka.
 */
const SKY_WIND = [
  { segment: 3, offset: 120, width: 130, dir: -1 },
  { segment: 6, offset: 70, width: 180, dir: -1 },
  { segment: 10, offset: 480, width: 900, dir: -1 },
];

/** Petir dengan fase berbeda-beda agar tidak menyambar serentak. */
const SKY_LIGHTNING = [
  { segment: 5, offset: 140, phase: 0 },
  { segment: 8, offset: 200, phase: 1.1 },
  { segment: 10, offset: 720, phase: 0.4 },
  { segment: 10, offset: 1080, phase: 1.7 },
  { segment: 10, offset: 1480, phase: 2.2 },
];

/**
 * Duri pop. Empat terakhir ada di LANDASAN: trak yang dilewati pipa yang kabur,
 * jadi pemain harus melompati duri sambil mengejar.
 */
const SKY_SPIKE_DATA = [
  { segment: 10, offset: 380 },
  { segment: 10, offset: 560 },
  { segment: 10, offset: 820 },
  { segment: 10, offset: 1000 },
  { segment: 10, offset: 1240 },
  { segment: 10, offset: 1480 },
  { segment: 10, offset: 1720 },
];

const SKY_ENEMY_SEGMENTS = [2, 5, 8];
const SKY_ENEMY_DIRECTIONS = [1, -1, 1];
const SKY_CHECKPOINT_SEGMENTS = [3, 8];
const SKY_POWERUP_SEGMENT = 5;

const SKY_STARS = [
  { segment: 1, offset: 90, lift: 90 },
  { segment: 4, offset: 210, lift: 100 },
  { segment: 7, offset: 160, lift: 90 },
  { segment: 9, offset: 120, lift: 100 },
];

function buildSky() {
  const segments = [];
  const gaps = [];
  let cursor = 0;

  for (let i = 0; i < SKY_ISLANDS.length; i += 1) {
    const [width, gap, top] = SKY_ISLANDS[i];
    segments.push({
      x: cursor,
      y: top,
      w: width,
      h: LEVEL.worldHeight - top,
      index: i,
      kind: 'sky',
    });
    cursor += width;

    if (gap > 0) {
      gaps.push({ x: cursor, w: gap });
      cursor += gap;
    } else {
      gaps.push({ x: cursor, w: 0 });
    }
  }

  const worldWidth = cursor;
  const runway = segments[SKY_RUNWAY_INDEX];

  const solids = segments.map((segment) => ({
    x: segment.x,
    y: segment.y,
    w: segment.w,
    h: segment.h,
    type: 'ground',
  }));

  const pijakan = [];
  const cloudStars = [];

  for (const item of SKY_GAP_CLOUDS) {
    const gap = gaps[item.gap];
    const cloud = {
      x: gap.x + (gap.w - item.width) / 2,
      y: Math.min(segments[item.gap].y, segments[item.gap + 1].y) - item.lift,
      w: item.width,
      h: LEVEL.pijakanHeight,
      type: 'pijakan',
      kind: 'cloud',
      awan: true,
      gone: false,
      timer: 0,
    };
    pijakan.push(cloud);

    if (item.star) {
      cloudStars.push({
        x: cloud.x + cloud.w / 2 - STAR.size / 2,
        y: cloud.y - STAR.size - 58,
        trap: false,
      });
    }
  }

  for (const item of SKY_ISLAND_CLOUDS) {
    const segment = segments[item.segment];
    pijakan.push({
      x: segment.x + item.offset,
      y: segment.y - item.lift,
      w: item.width,
      h: LEVEL.pijakanHeight,
      type: 'pijakan',
      kind: 'cloud',
      awan: true,
      gone: false,
      timer: 0,
    });
  }

  const windZones = SKY_WIND.map((item) => {
    const segment = segments[item.segment];
    return {
      x: segment.x + item.offset,
      y: segment.y - 340,
      w: item.width,
      h: 360,
      dir: item.dir,
    };
  });

  const lightningSpawns = SKY_LIGHTNING.map((item) => {
    const segment = segments[item.segment];
    return { x: segment.x + item.offset, y: segment.y, phase: item.phase };
  });

  const spikeSpawns = SKY_SPIKE_DATA.map((item) => {
    const segment = segments[item.segment];
    return { x: segment.x + item.offset, y: segment.y - SPIKES.height, mode: 'pop' };
  });

  const starSpawns = [
    ...SKY_STARS.map((item) => {
      const segment = segments[item.segment];
      return { x: segment.x + item.offset, y: segment.y - STAR.size - item.lift, trap: false };
    }),
    ...cloudStars,
  ];

  const enemySpawns = SKY_ENEMY_SEGMENTS.map((index, i) => {
    const segment = segments[index];
    return {
      x: segment.x + segment.w / 2,
      y: segment.y - ENEMY.height,
      dir: SKY_ENEMY_DIRECTIONS[i],
    };
  });

  const checkpointSpawns = SKY_CHECKPOINT_SEGMENTS.map((index) => {
    const segment = segments[index];
    return {
      x: segment.x + CHECKPOINT_LEFT_OFFSET,
      y: segment.y - CHECKPOINT.height,
      w: CHECKPOINT.width,
      h: CHECKPOINT.height,
    };
  });

  const powerSegment = segments[SKY_POWERUP_SEGMENT];
  const powerupSpawns = [
    {
      x: powerSegment.x + powerSegment.w / 2 - POWER.width / 2,
      y: powerSegment.y - POWER.floatHeight,
      w: POWER.width,
      h: POWER.height,
    },
  ];

  // Pipa finish: mulai di landasan, lalu berlari ke ujung saat pemain mendekat.
  const pipeStartX = runway.x + 240;
  const pipe = {
    x: pipeStartX,
    y: runway.y - PIPE.height,
    w: PIPE.width,
    h: PIPE.height,
    type: 'pipe',
    flee: {
      state: 'idle',
      timer: 0,
      startX: pipeStartX,
      endX: pipeStartX + PIPE_RUN.speed * PIPE_RUN.duration,
    },
  };

  const decorBlockers = [
    ...spikeSpawns.map((spike) => ({ x: spike.x, w: SPIKES.width })),
    ...checkpointSpawns,
    powerupSpawns[0],
    { x: pipe.flee.startX, w: PIPE.width },
  ];

  return {
    segments,
    ceiling: null,
    crumbles: [],
    solids,
    pijakan,
    fakePijakan: [],
    crates: [],
    bricks: [],
    pipe,
    fakePipe: null,
    spikeSpawns,
    decor: buildDecor(segments, decorBlockers),
    enemySpawns,
    hunterSpawns: [],
    starSpawns,
    stalactiteSpawns: [],
    sinkingPillars: [],
    crystalSpawns: [],
    checkpointSpawns,
    powerupSpawns,
    windZones,
    lightningSpawns,
    spawn: { x: 100, y: SKY_ISLANDS[0][2] - PLAYER.height },
    width: worldWidth,
    height: LEVEL.worldHeight,
  };
}

/* ============================= STAGE 4: ROOM ============================== */

/**
 * Satu ruangan, satu layar, tanpa trap sungguhan. Semua yang terlihat seperti
 * bahaya di sini hanyalah ILUSI: tidak punya collision dan tidak mematikan.
 * Tujuannya psikologis — pemain merasa ada banyak jebakan, padahal kosong.
 */
const ROOM_FLOOR_Y = 600;
const ROOM_DOOR = { x: 1160, w: 74, h: 132 };

const ROOM_ILLUSIONS = [
  { type: 'sign', x: 190, text: 'AWAS' },
  // Duri yang mengempis (turun ke lantai) saat pemain mendekat.
  { type: 'spikes', x: 260, count: 5, armed: true },
  { type: 'rock', x: 430, length: 185, phase: 0 },
  { type: 'crack', x: 520 },
  // Duri yang cuma lukisan di lantai, tidak bergerak sama sekali.
  { type: 'spikes', x: 610, count: 4, armed: false },
  { type: 'crack', x: 700 },
  { type: 'sign', x: 780, text: 'JURANG' },
  // Lubang yang dilukis; lantai di bawahnya tetap padat.
  { type: 'pit', x: 820, w: 180 },
  { type: 'rock', x: 900, length: 150, phase: 1.7 },
  { type: 'crystal', x: 1030, phase: 0.8 },
  { type: 'sign', x: 1092, text: 'KELUAR' },
];

function buildRoom() {
  const floorHeight = LEVEL.worldHeight - ROOM_FLOOR_Y;
  const segment = {
    x: 0,
    y: ROOM_FLOOR_Y,
    w: VIEW.width,
    h: floorHeight,
    index: 0,
    kind: 'floor',
  };

  const solids = [
    { x: 0, y: ROOM_FLOOR_Y, w: VIEW.width, h: floorHeight, type: 'ground', kind: 'floor' },
    // Dinding tak terlihat di dua ujung: pemain tidak bisa jatuh keluar ruangan.
    { x: -60, y: 0, w: 60, h: ROOM_FLOOR_Y, type: 'ground' },
    { x: VIEW.width, y: 0, w: 60, h: ROOM_FLOOR_Y, type: 'ground' },
  ];

  // "Pipa" finish berupa pintu keluar: logika clear tetap memakai world.pipe.
  const door = {
    x: ROOM_DOOR.x,
    y: ROOM_FLOOR_Y - ROOM_DOOR.h,
    w: ROOM_DOOR.w,
    h: ROOM_DOOR.h,
    type: 'door',
  };

  return {
    segments: [segment],
    ceiling: null,
    crumbles: [],
    solids,
    pijakan: [],
    fakePijakan: [],
    crates: [],
    bricks: [],
    pipe: door,
    fakePipe: null,
    spikeSpawns: [],
    decor: [],
    enemySpawns: [],
    hunterSpawns: [],
    starSpawns: [],
    stalactiteSpawns: [],
    sinkingPillars: [],
    crystalSpawns: [],
    lightningSpawns: [],
    windZones: [],
    checkpointSpawns: [],
    powerupSpawns: [],
    illusions: ROOM_ILLUSIONS,
    spawn: { x: 70, y: ROOM_FLOOR_Y - PLAYER.height },
    width: VIEW.width,
    height: LEVEL.worldHeight,
  };
}

/* ============================== ENTRY POINT =============================== */

export function createWorld(index = 0) {
  const meta = LEVELS[index] ?? LEVELS[0];
  const world =
    meta.theme === 'cave'
      ? buildCave()
      : meta.theme === 'sky'
        ? buildSky()
        : meta.theme === 'room'
          ? buildRoom()
          : buildJungle();
  world.theme = meta.theme;
  world.name = meta.name;
  world.levelIndex = index;
  return world;
}
