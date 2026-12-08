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
  /** Pantulan saat menginjak musuh. */
  stompBounce: -620,
  /** Lama pijakan one-way diabaikan setelah menekan panah bawah. */
  dropThroughTime: 0.22,

  /** Animasi terkena musuh: melompat ke atas tanpa kontrol, lalu respawn. */
  hurtTime: 0.55,
  hurtJumpVelocity: -430,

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
export const CRATE = Object.freeze({ width: 56, height: 56, bumpTime: 0.18 });
export const PIPE = Object.freeze({ width: 96, height: 110 });

export const ENEMY_AI = Object.freeze({
  /** Kecepatan patroli (px/detik). */
  patrolSpeed: 70,
  /** Lama musuh gepeng sebelum hilang. */
  flattenTime: 0.25,
  /** Jarak probe ke depan saat mendeteksi tepi pijakan. */
  edgeProbeAhead: 2,
});

export const STAR = Object.freeze({
  size: 26,
  spinSpeed: 5,
  bobSpeed: 2.6,
  bobAmplitude: 6,
  /** Bintang yang keluar dari crate: lompatan awal ke atas. */
  popVelocity: -560,
  popGravity: 1500,
  popHeight: 70,
});

export const SCORE = Object.freeze({ star: 50, stomp: 100 });

/** Nyawa tak terbatas; yang dihitung adalah jumlah kematian. */
export const LIVES = Object.freeze({
  /** Berkedip & kebal sebentar setelah respawn. */
  invulnerableTime: 1.2,
});

export const SPIKES = Object.freeze({
  width: 34,
  height: 26,
  /**
   * Sprite `tile_0068.png` hanya terisi di separuh bawah tile (baris 9-17 dari
   * 18 px), jadi duri yang terlihat setinggi 50% kotak gambarnya. Hitbox
   * mengikuti angka itu supaya pemain tidak mati sebelum menyentuh ujung duri.
   */
  hitboxHeight: 0.5,
  /** Kotak bahaya dipersempit 4 px di kiri & kanan (badan duri lebih ramping). */
  hitboxInset: 4,
  /** Lama duri muncul dari tanah. */
  riseTime: 0.09,
  /** Lama duri bertahan di atas sebelum turun lagi. */
  holdTime: 1.1,
  retractTime: 0.16,
  /** Jarak horizontal untuk memicu duri tersembunyi. */
  triggerRange: 130,
  /** Jeda sebelum duri menerkam (jendela reaksi kecil). */
  triggerDelay: 0.06,
});

/**
 * Kotak pemburu: crate berpolong spiral yang bangun dan merayap ke arah pemain.
 * Tampil identik dengan crate biasa selama tidur (itulah umpannya).
 */
export const HUNTER = Object.freeze({
  size: 56,
  /** Kecepatan merayap; jauh di bawah lari pemain (320) agar bisa dihindari. */
  speed: 150,
  /** Jarak bangun. */
  wakeRange: 300,
  /** Jeda mata terbuka sebelum mulai bergerak (jendela reaksi). */
  wakeDelay: 0.28,
  /** Pemain lebih jauh dari ini -> kotak pulang ke sarang. */
  sleepRange: 520,
  returnSpeed: 70,
  /** Melambat saat sudah dekat supaya tidak menabrak pemain tanpa jeda. */
  slowRange: 70,
});

/**
 * Stalaktit: kerucut batu di langit-langit gua yang bergetar lalu jatuh
 * menimpa pemain. Hanya ada di Stage 2 (Jurang Akar).
 */
export const STALACTITE = Object.freeze({
  width: 36,
  /**
   * Sprite `tile_0068.png` hanya terisi di separuh bawah tile, dan stalaktit
   * digambar DIPUTAR 180 derajat — jadi bagian yang benar-benar terlihat
   * menempati separuh ATAS kotak `length`. Hitbox mengikuti angka itu; dulu
   * memakai tinggi penuh sehingga pemain mati ~100 px sebelum ujungnya.
   */
  hitboxHeight: 0.5,
  /** Jarak horizontal (px) untuk memicu getaran. */
  triggerRange: 70,
  /** Jeda getar sebelum jatuh; jendela reaksi pemain. */
  warnTime: 0.34,
  gravity: 1700,
  maxFall: 1300,
});

/**
 * Pilar ambles Stage 2: pilar yang turun setelah pemain berdiri di atasnya.
 * Bukan trap pembunuh — pemain ikut turun, tapi jalur berubah.
 */
export const CAVE_SINK = Object.freeze({
  /** Lama berdiri sebelum pilar mulai ambles (detik). */
  delay: 0.7,
  /** Kedalaman ambles (px). */
  amount: 80,
  /** Kecepatan turun (px/detik). */
  speed: 90,
});

/**
 * Kelelawar gua Stage 2: bertengger di atas jurang sebelah kanan pilar, lalu
 * terbang MELINTAS dari kanan ke kiri rendah di atas tanah (bisa dilompati).
 * Tidak lagi naik-turun seperti semburan kristal. Hanya fase terbang mematikan.
 */
export const CRYSTAL = Object.freeze({
  /** Tinggi badan kelelawar di atas permukaan pilar (px). */
  flyHeight: 16,
  /** Kecepatan terbang saat melintas (px/detik). */
  flySpeed: 300,
  /** Jeda bertengger di titik masuk sebelum terbang (detik). */
  idleTime: 1.6,
  /** Ancang-ancang mengepak cepat sebelum terbang (detik). */
  warnTime: 0.5,
  /** Jarak titik masuk/keluar dari tepi pilar, supaya terbang di atas jurang. */
  edgeGap: 90,
});

export const FAKE_CLEAR = Object.freeze({
  /** Lama layar "Stage Clear" palsu tampil sebelum ditertawakan. */
  holdTime: 1.4,
});

/**
 * Adegan Stage 4 (Ruang Kosong): satu-satunya "aksi" di ruangan itu. Saat
 * pemain melewati ambang ini, semua ilusi jebakan bergerak serentak lalu
 * berhenti — tanpa collision, tanpa kematian.
 */
export const ROOM_MOMENT = Object.freeze({
  /** Posisi tepi kiri pemain yang memicu adegan (px). */
  triggerX: 900,
  /** Lama adegan (detik); 1 = tepat dipicu, 0 = kembali diam. */
  duration: 0.9,
  /** Jarak lompatan ke bawah stalaktit palsu saat adegan (px). */
  rockDrop: 62,
});

/**
 * Angin Stage 3 (Langit Badai): zona yang mendorong pemain horizontal tanpa
 * henti. Terlihat dari garis angin yang mengalir, jadi bukan jebakan buta.
 */
export const WIND = Object.freeze({
  /** Dorongan di dalam zona saat pemain melompat/melawan angin (px/detik^2). */
  force: 1500,
  /** Batas kecepatan horizontal hasil dorongan angin. */
  maxSpeed: 470,
  /**
   * Kecepatan geser saat pemain diam di dalam angin. Gesekan tanah normal
   * menghapus dorongan gaya, jadi angin menyeret lewat kecepatan ini.
   */
  drift: 220,
  /**
   * Pengurangan kecepatan lari saat melawan angin di tanah (px/detik).
   * Akselerasi tanah 2.600 px/s² menutupi dorongan angin, jadi kecepatan
   * lari dipotong langsung: 320 - 120 = 200 px/s saat melawan angin.
   */
  slow: 120,
});

/** Awan pijakan Stage 3: lenyap saat dipijak, lalu kembali utuh. */
export const CLOUD = Object.freeze({
  /** Lama awan kembali utuh setelah lenyap (detik). */
  respawnTime: 2.2,
});

/**
 * Petir Stage 3: siklus tetap diam -> peringatan -> sambaran, tanpa peduli
 * posisi pemain. Peringatan adalah satu-satunya petunjuk; sambaran mematikan.
 */
export const LIGHTNING = Object.freeze({
  width: 62,
  /** Panjang sambaran dari langit ke tanah. */
  height: 300,
  /** Satu siklus penuh (detik). */
  cycle: 2.8,
  warnTime: 0.7,
  strikeTime: 0.32,
});

/** Pipa finish Stage 3 yang kabur dulu sebelum bisa dimasuki. */
export const PIPE_RUN = Object.freeze({
  /** Lama pipa berlari sebelum berhenti di ujung landasan (detik). */
  duration: 5,
  /** Sedikit di atas kecepatan lari (320) supaya tidak tersusul terus. */
  speed: 340,
  /** Lompatan visual saat kabur (px) dan kecepatannya. */
  hopHeight: 30,
  hopRate: 9,
  /** Jarak pemain yang memicu pipa kabur. */
  triggerRange: 240,
});

export const CHECKPOINT = Object.freeze({
  width: 40,
  height: 96,
});

export const POWER = Object.freeze({
  width: 34,
  height: 34,
  /** Lama kebal & musuh kalah saat disentuh (detik). */
  duration: 8,
  spinSpeed: 3.6,
  bobSpeed: 2.4,
  bobAmplitude: 7,
  /** Jarak puncak item dari permukaan tanah saat spawn. */
  floatHeight: 96,
});

export const AUDIO = Object.freeze({ masterGain: 0.35 });

/**
 * BGM lobby/pause: arpeggio santai hasil sintesis Web Audio (tanpa file audio).
 * Tempo lambat supaya terasa sebagai musik latar, bukan efek.
 */
export const MUSIC = Object.freeze({
  /** Jeda antar nada melodi (detik). */
  step: 0.62,
  noteLength: 0.55,
  melodyGain: 0.05,
  /** Nada pendamping satu oktaf di bawah, tiap dua ketukan. */
  harmonyGain: 0.026,
  /** Bas lembut tiap empat ketukan. */
  bassLength: 2.1,
  bassGain: 0.055,
});

export const HUD = Object.freeze({
  /** Timer awal (detik, mundur). Level bersih ±30 s, jadi 120 s = 4x cadangan. */
  timerStart: 120,
  /** Di bawah nilai ini timer merah + tik. */
  warnAt: 25,
});

export const PARTICLES = Object.freeze({
  max: 160,
  gravity: 900,
  life: 0.45,
  jumpDust: 7,
  landDust: 14,
  starSparkle: 12,
  stompDust: 10,
  checkpointSparkle: 16,
  powerSparkle: 18,
  clearSparkle: 26,
  /** Jeda sebelum layar stage clear muncul (detik). */
  clearDelay: 1.3,
  /** Kecepatan pan kamera ke pipa saat clear. */
  clearCameraLerp: 2.6,
});

export const RESPAWN = Object.freeze({
  /** Jatuh lebih dalam dari ini di bawah dunia = mati. */
  fallMargin: 240,
});

export const LEVEL = Object.freeze({
  worldHeight: 720,
  pijakanHeight: 24,
});