import {
  VIEW,
  RENDER,
  RESPAWN,
  PHYSICS,
  ENEMY,
  STAR,
  SCORE,
  LIVES,
  HUD,
  PARTICLES,
  POWER,
  SPIKES,
  FAKE_CLEAR,
  CLOUD,
  WIND,
  PIPE_RUN,
  STALACTITE,
  CAVE_SINK,
  CRYSTAL,
  ROOM_MOMENT,
} from './core/config.js';
import { createLoop } from './core/loop.js';
import { input } from './core/input.js';
import { audio } from './core/audio.js';
import { createNarrator } from './ui/narrator.js';
import { createCamera } from './core/camera.js';
import { LEVELS, createWorld } from './world/level.js';
import { createPlayer } from './entities/player.js';
import { createEnemy } from './entities/enemy.js';
import { createStar } from './entities/star.js';
import { createCheckpoint, updateCheckpoints } from './entities/checkpoint.js';
import { createPowerup } from './entities/powerup.js';
import { createSpike } from './entities/spike.js';
import { createHunter } from './entities/hunter.js';
import { createStalactite } from './entities/stalactite.js';
import { createLightning } from './entities/lightning.js';
import { createCrystal } from './entities/crystal.js';
import { bumpCrate, updateBlockBumps } from './entities/crate.js';
import { createBackground } from './render/background.js';
import { loadAssets, setSpriteVariant, spriteVariant } from './render/assetLoader.js';
import { createLobbyBackdrop } from './render/lobbyArt.js';
import { CHARACTERS, getCharacter, selectCharacter } from './core/character.js';
import { drawTerrain } from './render/terrain.js';
import {
  drawPlayer,
  drawEnemy,
  drawStar,
  drawCheckpoint,
  drawPowerup,
  drawSpike,
  drawHunter,
  drawStalactite,
  drawLightning,
  drawWind,
  drawCrystal,
} from './render/actorDraw.js';
import { createParticles } from './render/particles.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { initTouch } from './ui/touch.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });

const player = createPlayer({ x: 0, y: 0 });
let world = createWorld(0);
let camera = createCamera(world);
let background = createBackground(world.theme);
const lobby = createLobbyBackdrop();
const particles = createParticles();
const hud = createHud(document);
const screens = createScreens(document);

const DUST_COLORS = ['#d7c6a1', '#bda981', '#efe2c3'];
const CLOUD_COLORS = ['#ffffff', '#e4eefa', '#c9d9ec'];
const SPARKLE_COLORS = ['#fff6c2', '#ffd94a', '#ffe98a'];
const POWER_COLORS = ['#ffcf3d', '#fff8d6', '#ffe98a'];

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);
const pad = (value, length) => String(Math.max(0, Math.trunc(value))).padStart(length, '0');

let enemies = [];
const narrator = createNarrator(document);

let stars = [];
let checkpoints = [];
let powerups = [];
let spikes = [];
let hunters = [];
let stalactites = [];
let lightnings = [];
let crystals = [];

let score = 0;
let starCount = 0;
/** Nyawa tak terbatas: satu-satunya angka "skor" moral adalah kematian. */
let deaths = 0;
let timeLeft = HUD.timerStart;
let lastWholeSecond = HUD.timerStart;
let invulnTimer = 0;
let powerTimer = 0;
let hurtPending = false;
let fakePipeUsed = false;
let fakeClearTimer = 0;
/**
 * Stage 4 tidak punya trap, tapi narator tetap "memperingatkan" di titik-titik
 * tertentu — bagian dari ilusi bahwa ruangan ini berbahaya.
 */
const ROOM_WARNINGS = [
  { x: 150, line: 'Awas. Duri di depan. Aku serius.' },
  { x: 560, line: 'Duri lagi. Yang ini lebih tajam. Katanya.' },
  { x: 770, line: 'Itu jurang. Lompat. Jangan mikir.' },
  { x: 960, line: 'Kristal itu akan menyembur. Percaya aku.' },
  { x: 1100, line: 'Jangan sentuh gagang pintu. Itu jebakan.' },
];
let roomWarningIndex = 0;
/** Adegan Stage 4: sisa waktu & penanda sudah dipicu sekali per stage. */
let roomMomentTimer = 0;
let roomMomentDone = false;

let respawnPoint = { x: world.spawn.x, y: world.spawn.y };
let clearTimer = 0;
let clearShown = false;
let state = 'title';
let levelIndex = 0;
let dpr = 1;
/** Jam dunia untuk animasi yang tidak terikat entity (angin, petir). */
let clock = 0;

function setState(next) {
  state = next;
  document.body.dataset.state = next;
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function spawnEntities() {
  enemies = world.enemySpawns.map((spawn) => createEnemy(spawn));
  stars = world.starSpawns.map((spawn) => {
    const star = createStar(spawn);
    star.trap = Boolean(spawn.trap);
    star.revealed = false;
    return star;
  });
  checkpoints = world.checkpointSpawns.map((spawn) => createCheckpoint(spawn));
  powerups = world.powerupSpawns.map((spawn) => createPowerup(spawn));
  spikes = world.spikeSpawns.map((spawn) => createSpike(spawn));
  hunters = world.hunterSpawns.map((spawn) => createHunter(spawn));
  stalactites = world.stalactiteSpawns.map((spawn) => createStalactite(spawn));
  lightnings = world.lightningSpawns.map((spawn) => createLightning(spawn));
  crystals = world.crystalSpawns.map((spawn) => createCrystal(spawn));
}

/* --- Partikel ------------------------------------------------------------ */

function jumpDust() {
  particles.burst(player.x + player.w / 2, player.y + player.h, PARTICLES.jumpDust, {
    colors: DUST_COLORS,
    speed: 120,
    spread: Math.PI * 0.8,
    angle: -Math.PI / 2,
    gravity: 620,
    life: 0.32,
    size: 3.4,
  });
}

function landDust(strength = 1) {
  particles.burst(player.x + player.w / 2, player.y + player.h, PARTICLES.landDust, {
    colors: DUST_COLORS,
    speed: 170 * strength,
    spread: Math.PI,
    angle: -Math.PI / 2,
    gravity: 760,
    life: 0.4,
    size: 3.8,
  });
}

function starSparkle(x, y) {
  particles.burst(x, y, PARTICLES.starSparkle, {
    colors: SPARKLE_COLORS,
    speed: 165,
    spread: Math.PI * 2,
    angle: 0,
    gravity: 240,
    life: 0.55,
    size: 3.4,
  });
}

function cloudPuff(x, y) {
  particles.burst(x, y, PARTICLES.landDust, {
    colors: CLOUD_COLORS,
    speed: 130,
    spread: Math.PI,
    angle: -Math.PI / 2,
    gravity: 260,
    life: 0.5,
    size: 4.4,
  });
}

function stompDust(x, y) {
  particles.burst(x, y, PARTICLES.stompDust, {
    colors: DUST_COLORS,
    speed: 150,
    spread: Math.PI,
    angle: -Math.PI / 2,
    gravity: 700,
    life: 0.4,
    size: 3.6,
  });
}

function checkpointSparkle(x, y) {
  particles.burst(x, y, PARTICLES.checkpointSparkle, {
    colors: [...SPARKLE_COLORS, '#a9f7c1'],
    speed: 190,
    spread: Math.PI * 2,
    angle: 0,
    gravity: 340,
    life: 0.7,
    size: 3.6,
  });
}

function powerSparkle(x, y) {
  particles.burst(x, y, PARTICLES.powerSparkle, {
    colors: POWER_COLORS,
    speed: 210,
    spread: Math.PI * 2,
    angle: 0,
    gravity: 260,
    life: 0.7,
    size: 4,
  });
}

function clearSparkle() {
  particles.burst(world.pipe.x + world.pipe.w / 2, world.pipe.y + 24, PARTICLES.clearSparkle, {
    colors: [...SPARKLE_COLORS, '#a9f7c1'],
    speed: 230,
    spread: Math.PI * 2,
    angle: 0,
    gravity: 430,
    life: 0.95,
    size: 4,
  });
}

/* --- Siklus permainan ---------------------------------------------------- */

/** Membangun ulang dunia untuk stage tertentu (dunia = data, tanpa state). */
function loadLevel(index) {
  levelIndex = index;
  world = createWorld(index);
  camera = createCamera(world);
  background = createBackground(world.theme);

  for (const crate of world.crates) {
    crate.used = false;
    crate.bump = 0;
  }
  for (const brick of world.bricks) {
    brick.bump = 0;
    brick.used = false;
  }

  respawnPoint = { x: world.spawn.x, y: world.spawn.y };
  spawnEntities();
  particles.clear();
  player.reset(world.spawn.x, world.spawn.y);
  camera.snapTo(player);
}

function startGame() {
  startFromStage(0);
}

/**
 * Mulai run baru dari stage pilihan di lobby.
 * `variant` = 'old' hanya dipakai kartu "Ronde 1 · Old" (pembanding pemetaan).
 */
function startFromStage(index, variant = 'new') {
  screens.hide();
  input.releaseAll();
  score = 0;
  starCount = 0;
  deaths = 0;
  startLevel(index, variant);
}

/** Mulai satu stage; skor/bintang/kematian dibawa antar stage. */
function startLevel(index, variant = 'new') {
  screens.hide();
  narrator.hide();
  audio.music(null);
  // Mode gambar dipilih sebelum dunia + latar dibuat (keduanya menggambar sekali).
  setSpriteVariant(variant);
  loadLevel(index);

  timeLeft = HUD.timerStart;
  lastWholeSecond = HUD.timerStart;
  invulnTimer = 0;
  powerTimer = 0;
  hurtPending = false;
  fakePipeUsed = false;
  fakeClearTimer = 0;
  clearTimer = 0;
  clearShown = false;
  roomWarningIndex = 0;
  roomMomentTimer = 0;
  roomMomentDone = false;
  player.powered = false;

  hud.reset();
  hud.setVisible(true);
  const stageName =
    spriteVariant() === 'old' ? `${LEVELS[levelIndex].name} (Old)` : LEVELS[levelIndex].name;
  hud.setStage(levelIndex + 1, stageName);
  hud.update({ deaths, score, stars: starCount });
  hud.setTime(HUD.timerStart);

  setState('playing');

  if (levelIndex > 0) {
    hud.toast(`STAGE ${levelIndex + 1} · ${LEVELS[levelIndex].name.toUpperCase()}`, 1900);
  }
}

function showTitle() {
  setState('title');
  narrator.hide();
  hud.setVisible(false);
  audio.music('lobby');
  // Lobby selalu memakai sprite (kartu "Old" tetap memilih mode sendiri saat
  // level dimulai), supaya latar tile dan preview karakter ikut tampil.
  setSpriteVariant('new');
  screens.show({
    title: 'Normal Adventure',
    desc: '',
    stats: '← → gerak · Space lompat · Shift lari',
    characters: CHARACTERS.map((character) => ({
      id: character.id,
      name: character.name,
      image: character.image,
      selected: character.id === getCharacter().id,
    })),
    onCharacter: (id) => {
      selectCharacter(id);
      narrator.setSpeaker();
    },
    stages: [
      ...LEVELS.map((level, index) => ({
        number: `RONDE ${index + 1}`,
        image: level.image,
        desc: level.blurb,
        onAction: () => startFromStage(index),
      })),
    ],
  });
}

/* --- Pause --------------------------------------------------------------- */

function pauseGame() {
  if (state !== 'playing') return;

  setState('paused');
  input.releaseAll();
  narrator.hide();
  hud.setVisible(false);
  audio.music('lobby');

  screens.show({
    title: 'PAUSE',
    desc: '',
    stats: `Ronde ${levelIndex + 1} · Mati ${pad(deaths, 2)} · Skor ${pad(score, 5)}`,
    actions: [
      { label: 'Lanjut', onAction: resumeGame },
      { label: 'Ke Lobby', onAction: showTitle },
    ],
  });
}

function resumeGame() {
  if (state !== 'paused') return;

  screens.hide();
  audio.music(null);
  input.releaseAll();
  hud.setVisible(true);
  setState('playing');
}

function gameOver(reason) {
  setState('gameover');
  audio.play('death');
  hud.setVisible(false);
  screens.show({
    title: 'Game Over',
    desc: reason,
    stats: `Mati ${pad(deaths, 2)} · Skor ${pad(score, 5)} · Bintang ${pad(starCount, 2)}`,
    label: 'Coba Lagi',
    onAction: startGame,
  });
}

function stageClear() {
  setState('clear');
  clearTimer = 0;
  clearShown = false;
  audio.play('clear');
  clearSparkle();
}

/** Pijakan rapuh & awan kembali utuh setiap kali pemain respawn. */
function resetPijakan() {
  for (const pijakan of world.pijakan) {
    pijakan.gone = false;
    pijakan.timer = 0;
  }
}

/** Daratan ujung yang sudah lenyap kembali utuh saat respawn. */
function resetCrumbles() {
  for (const crumble of world.crumbles) crumble.gone = false;
}

/** Kembali ke checkpoint terakhir (atau titik awal level). */
function respawn() {
  resetPijakan();
  resetCrumbles();
  // Duri sekali pakai (brick terkutuk) dibuang; duri pop diisi ulang supaya
  // jebakan yang sudah pernah muncul tetap berbahaya di percobaan berikutnya.
  spikes = spikes.filter((spike) => spike.mode !== 'burst');
  for (const spike of spikes) spike.reset();
  for (const hunter of hunters) hunter.reset();
  for (const stalactite of stalactites) stalactite.reset();
  for (const lightning of lightnings) lightning.reset();
  for (const crystal of crystals) crystal.reset();
  resetSinkingPillars();
  player.reset(respawnPoint.x, respawnPoint.y);
  camera.snapTo(player);
}

/**
 * Satu kematian. Kena musuh -> melompat ke atas dulu (animasi), trap/jurang ->
 * respawn instan supaya loop coba-lagi tetap cepat. Nyawa tak terbatas.
 */
function die(sound, { animate = false, cause = 'generic' } = {}) {
  deaths += 1;
  narrator.speak(cause, deaths);
  audio.play(sound);
  camera.shake(animate ? 3 : 5.5, animate ? 0.12 : 0.2);

  if (animate) {
    player.hurt();
    hurtPending = true;
    stompDust(player.x + player.w / 2, player.y + player.h / 2);
    hud.update({ deaths, score, stars: starCount });
    return;
  }

  stompDust(player.x + player.w / 2, player.y + player.h / 2);
  invulnTimer = LIVES.invulnerableTime;
  hud.update({ deaths, score, stars: starCount });
  respawn();
}

/* --- Stage 3: angin, awan rapuh, petir, pipa kabur ---------------------- */

/** Angin: dorongan horizontal selama pemain berada di dalam zona. */
function applyWind(dt) {
  if (!world.windZones) return;

  const cx = player.x + player.w / 2;
  const idle = !input.isDown('left') && !input.isDown('right');
  const groundLimit = Math.max(80, PHYSICS.runSpeed - WIND.slow);

  for (const zone of world.windZones) {
    if (cx < zone.x || cx > zone.x + zone.w) continue;
    if (player.y + player.h < zone.y || player.y > zone.y + zone.h) continue;

    // Diam di tanah: gesekan (2400) lebih besar dari gaya angin, jadi dorongan
    // gaya tidak akan terasa. Angin menyeret dengan kecepatan tetap.
    if (idle) {
      player.vx = zone.dir * WIND.drift;
      continue;
    }

    player.vx = clamp(player.vx + zone.dir * WIND.force * dt, -WIND.maxSpeed, WIND.maxSpeed);

    // Akselerasi tanah 2.600 px/s² menutupi dorongan angin, jadi saat lari
    // melawan angin kecepatannya dipotong langsung. Ini yang membuat angin
    // terasa di tanah, bukan cuma di udara — maju tetap mungkin (200 px/s).
    if (player.onGround && player.vx * zone.dir < 0 && Math.abs(player.vx) > groundLimit) {
      player.vx = -zone.dir * groundLimit;
    }
  }
}

/** Awan rapuh: lenyap saat dipijak, kembali utuh setelah CLOUD.respawnTime. */
function updateClouds(dt) {
  for (const pijakan of world.pijakan) {
    if (!pijakan.awan) continue;

    if (pijakan.gone) {
      pijakan.timer = Math.max(0, pijakan.timer - dt);
      if (pijakan.timer <= 0) pijakan.gone = false;
      continue;
    }

    const feet = { x: player.x + 5, y: player.y + player.h - 2, w: player.w - 10, h: 6 };
    const standing =
      player.onGround &&
      overlaps(feet, pijakan) &&
      Math.abs(player.y + player.h - pijakan.y) <= 2;
    if (!standing) continue;

    pijakan.gone = true;
    pijakan.timer = CLOUD.respawnTime;
    audio.play('bump');
    cloudPuff(pijakan.x + pijakan.w / 2, pijakan.y + 6);
  }
}

/** Sambaran petir = mati (respawn instan). */
function handleLightning() {
  if (invulnTimer > 0) return;

  for (const lightning of lightnings) {
    const box = lightning.hitbox();
    if (!box) continue;
    if (!overlaps(player, box)) continue;
    die('hurt', { cause: 'lightning' });
    return;
  }
}

/**
 * Pipa finish Stage 3: kabur di landasan selama PIPE_RUN.duration detik sambil
 * melompati duri, lalu berhenti di ujung dan baru bisa dimasuki.
 */
function updatePipeFlee(dt) {
  const pipe = world.pipe;
  const flee = pipe.flee;
  if (flee.state === 'done') return;

  if (flee.state === 'idle') {
    const distance = pipe.x - (player.x + player.w / 2);
    if (distance > PIPE_RUN.triggerRange || distance < -pipe.w) return;

    flee.state = 'run';
    flee.timer = PIPE_RUN.duration;
    hud.toast('PIPANYA KABUR — KEJAR!', 1800);
    audio.play('jump');
    return;
  }

  flee.timer = Math.max(0, flee.timer - dt);
  pipe.x = Math.min(flee.endX, pipe.x + PIPE_RUN.speed * dt);
  pipe.hop =
    Math.abs(Math.sin((PIPE_RUN.duration - flee.timer) * PIPE_RUN.hopRate)) * PIPE_RUN.hopHeight;

  if (flee.timer <= 0) {
    flee.state = 'done';
    pipe.x = flee.endX;
    pipe.hop = 0;
  }
}

/** Pipa baru bisa dimasuki setelah selesai kabur. */
function pipeReady() {
  const flee = world.pipe?.flee;
  return !flee || flee.state === 'done';
}

/** Permukaan tanah di bawah x (untuk duri yang dipicu brick terkutuk). */
function groundUnder(x) {
  for (const segment of world.segments) {
    if (x >= segment.x && x <= segment.x + segment.w) return segment.y;
  }
  return world.height;
}

/* --- Interaksi ----------------------------------------------------------- */

function handleBumps() {
  const bumped = new Set();

  for (const hit of player.hits) {
    if (hit.side !== 'bottom') continue;

    const target = hit.target;
    if (bumped.has(target)) continue;
    bumped.add(target);

    if (target.type === 'crate') {
      if (bumpCrate(target, stars)) {
        starSparkle(target.x + target.w / 2, target.y + target.h / 2);
      }
      audio.play('bump');
    } else if (target.type === 'brick') {
      target.bump = 1;
      audio.play('bump');

      // Brick terkutuk: bukan bintang, tapi duri yang menerkam dari tanah.
      if (target.cursed && !target.used) {
        target.used = true;
        spikes.push(
          createSpike({
            x: player.x + player.w / 2 - SPIKES.width / 2,
            y: groundUnder(player.x + player.w / 2) - SPIKES.height,
            mode: 'burst',
            delay: 0.24,
          }),
        );
      }
    }
  }
}

function defeatEnemy(enemy) {
  enemy.squash();
  score += SCORE.stomp;
  audio.play('stomp');
  camera.shake(2.5, 0.1);
  stompDust(enemy.x + enemy.w / 2, enemy.y + enemy.h);
}

function handleEnemies(previousBottom) {
  for (const enemy of enemies) {
    if (enemy.dead || enemy.state !== 'walk') continue;
    if (!overlaps(player, enemy)) continue;

    // Stomp: pemain turun dan kakinya sebelumnya masih di atas kepala musuh.
    if (player.vy > 0 && previousBottom <= enemy.y + ENEMY.height * 0.4) {
      defeatEnemy(enemy);
      player.vy = PHYSICS.stompBounce;
      player.jumpCutArmed = false;
      player.stretch = PHYSICS.jumpStretch;
      continue;
    }

    // Power-up aktif: menyentuh musuh dari sisi mana pun mengalahkannya.
    if (powerTimer > 0) {
      defeatEnemy(enemy);
      continue;
    }

    if (invulnTimer > 0) continue;
    die('hurt', { animate: true, cause: 'enemy' });
    return;
  }
}

function handleStars() {
  for (const star of stars) {
    if (star.collected) continue;

    const starY = star.renderY();
    if (!overlaps(player, { x: star.x, y: starY, w: star.w, h: star.h })) continue;

    // Bintang jebakan: bukan poin, tapi kematian. Setelah sekali menipu, ia
    // berubah jadi bintang berduri (tidak bisa diambil lagi) = petunjuk jujur.
    if (star.trap) {
      if (star.revealed) continue;
      star.revealed = true;
      die('hurt', { cause: 'star' });
      return;
    }

    star.collected = true;
    score += SCORE.star;
    starCount += 1;
    audio.play('star');
    starSparkle(star.x + star.w / 2, starY + star.h / 2);
  }
}

function handlePowerups() {
  for (const powerup of powerups) {
    if (powerup.collected) continue;

    const top = powerup.renderY();
    if (!overlaps(player, { x: powerup.x, y: top, w: powerup.w, h: powerup.h })) continue;

    powerup.collected = true;
    powerTimer = POWER.duration;
    player.powered = true;
    audio.play('power');
    hud.toast('POWER UP!');
    powerSparkle(powerup.x + powerup.w / 2, top + powerup.h / 2);
  }

  powerups = powerups.filter((item) => !item.collected);
}

function handleCheckpoints(dt) {
  updateCheckpoints(checkpoints, dt);

  for (const checkpoint of checkpoints) {
    if (checkpoint.active) continue;
    if (!overlaps(player, checkpoint)) continue;

    checkpoint.active = true;
    respawnPoint.x = checkpoint.x + checkpoint.w / 2 - player.w / 2;
    respawnPoint.y = checkpoint.y + checkpoint.h - player.h;

    audio.play('checkpoint');
    hud.toast('CHECKPOINT');
    checkpointSparkle(checkpoint.x + checkpoint.w / 2, checkpoint.y + 30);
  }
}

/* --- Duri, pijakan rapuh, pipa palsu ------------------------------------ */

/** Duri mematikan → respawn instan (tanpa animasi hurt). */
function handleSpikes() {
  if (invulnTimer > 0) return;

  for (const spike of spikes) {
    const box = spike.hitbox();
    if (box.h < 6) continue;
    if (!overlaps(player, box)) continue;
    die('hurt', { cause: 'spike' });
    return;
  }
}

/** Pijakan rapuh: LANGSUNG hancur begitu kaki menyentuhnya. */
function handleRapuhPijakan() {
  for (const pijakan of world.pijakan) {
    if (!pijakan.rapuh || pijakan.gone) continue;

    const feet = { x: player.x + 5, y: player.y + player.h - 2, w: player.w - 10, h: 6 };
    const standing =
      player.onGround &&
      overlaps(feet, pijakan) &&
      Math.abs(player.y + player.h - pijakan.y) <= 2;
    if (!standing) continue;

    pijakan.gone = true;
    audio.play('bump');
    camera.shake(3, 0.12);
    stompDust(pijakan.x + pijakan.w / 2, pijakan.y + 8);
  }
}

/**
 * Daratan ujung segmen: LANGSUNG lenyap begitu kaki menyentuhnya, tanpa jeda
 * dan tanpa getar. Pemain yang berdiri di tepi ikut jatuh saat itu juga.
 */
function handleCrumbles() {
  for (const crumble of world.crumbles) {
    if (crumble.gone) continue;

    const feet = { x: player.x + 4, y: player.y + player.h - 2, w: player.w - 8, h: 6 };
    const standing =
      player.onGround &&
      overlaps(feet, crumble) &&
      Math.abs(player.y + player.h - crumble.y) <= 2;
    if (!standing) continue;

    crumble.gone = true;
    audio.play('bump');
    camera.shake(4, 0.16);
    stompDust(crumble.x + crumble.w / 2, crumble.y + 10);
  }
}

/**
 * Stage 4: satu-satunya "aksi" di ruangan kosong. Saat pemain melewati ambang
 * ROOM_MOMENT.triggerX, semua ilusi jebakan bergerak serentak — lalu berhenti
 * tanpa melakukan apa pun. Tidak ada collision, tidak ada kematian.
 */
function updateRoomMoment(dt) {
  if (roomMomentTimer > 0) {
    roomMomentTimer = Math.max(0, roomMomentTimer - dt);
    world.moment = roomMomentTimer / ROOM_MOMENT.duration;
    return;
  }

  world.moment = 0;
  if (roomMomentDone) return;
  if (player.x + player.w < ROOM_MOMENT.triggerX) return;

  roomMomentDone = true;
  roomMomentTimer = ROOM_MOMENT.duration;
  world.moment = 1;

  // Peringatan palsu sisanya dilewati: adegan ini yang jadi puncak ruangan.
  roomWarningIndex = ROOM_WARNINGS.length;
  camera.shake(5, 0.26);
  audio.play('bump');
  narrator.say('Semua jebakan di ruangan ini bergerak sekaligus. Tidak ada satu pun yang sampai.');
}

/**
 * Pilar ambles: setelah pemain berdiri CAVE_SINK.delay detik, pilar turun
 * (segment untuk render + solid untuk collision) sampai kedalaman tetap.
 */
function updateSinkingPillars(dt) {
  for (const pillar of world.sinkingPillars) {
    if (pillar.state === 'done') continue;

    if (pillar.state === 'idle') {
      const standing =
        player.onGround &&
        player.x + player.w > pillar.solid.x &&
        player.x < pillar.solid.x + pillar.solid.w &&
        Math.abs(player.y + player.h - pillar.solid.y) <= 2;

      pillar.timer = standing ? pillar.timer + dt : 0;
      if (pillar.timer >= CAVE_SINK.delay) {
        pillar.state = 'sinking';
        camera.shake(3, 0.14);
        audio.play('bump');
      }
      continue;
    }

    const limit = pillar.baseY + pillar.amount;
    const drop = Math.min(CAVE_SINK.speed * dt, limit - pillar.solid.y);
    pillar.solid.y += drop;
    pillar.solid.h -= drop;
    pillar.segment.y += drop;
    pillar.segment.h -= drop;

    if (pillar.solid.y >= limit - 0.01) {
      pillar.solid.y = limit;
      pillar.solid.h = world.height - limit;
      pillar.segment.y = limit;
      pillar.segment.h = world.height - limit;
      pillar.state = 'done';
    }
  }
}

/** Kembalikan pilar ambles ke tinggi semula (dipakai saat respawn). */
function resetSinkingPillars() {
  for (const pillar of world.sinkingPillars) {
    const drop = pillar.solid.y - pillar.baseY;
    pillar.segment.y = pillar.baseY;
    pillar.segment.h += drop;
    pillar.solid.y = pillar.baseY;
    pillar.solid.h += drop;
    pillar.timer = 0;
    pillar.state = 'idle';
  }
}

/** Runtuh beruntun: semua batu satu gelombang jatuh dengan jeda bertingkat. */
function updateStalactiteWaves() {
  const cx = player.x + player.w / 2;
  const groups = new Map();

  for (const stalactite of stalactites) {
    if (stalactite.wave == null || stalactite.state !== 'hang') continue;
    if (!groups.has(stalactite.wave)) groups.set(stalactite.wave, []);
    groups.get(stalactite.wave).push(stalactite);
  }

  for (const group of groups.values()) {
    if (Math.abs(cx - group[0].waveTriggerX) > STALACTITE.triggerRange) continue;
    for (const stalactite of group) stalactite.trigger(stalactite.delay);
  }
}

/** Kelelawar gua: hanya badan yang sedang melintas yang mematikan. */
function handleCrystals() {
  if (invulnTimer > 0) return;

  for (const crystal of crystals) {
    const box = crystal.hitbox();
    if (!box) continue;
    if (!overlaps(player, box)) continue;
    die('hurt', { cause: 'crystal' });
    return;
  }
}

/** Stalaktit gua: menyentuhnya = mati (respawn instan). */
function handleStalactites() {
  if (invulnTimer > 0) return;

  for (const stalactite of stalactites) {
    if (stalactite.state === 'gone') continue;
    if (!overlaps(player, stalactite.hitbox())) continue;
    die('hurt', { cause: 'stalactite' });
    return;
  }
}

/** Kotak pemburu: menyentuhnya = mati (respawn instan). */
function handleHunters() {
  if (invulnTimer > 0) return;

  for (const hunter of hunters) {
    if (!overlaps(player, hunter.hitbox())) continue;
    die('hurt', { cause: 'hunter' });
    return;
  }
}

/** Pipa palsu: layar "Stage Clear" bohong, lalu ditertawakan. */
function triggerFakeClear() {
  fakePipeUsed = true;
  fakeClearTimer = 0;
  player.vx = 0;
  player.vy = 0;
  audio.play('clear');
  hud.setVisible(false);
  setState('fake');
  screens.show({
    title: 'Stage Clear!',
    desc: 'Pipa palsu. Rimba belum kau seberangi — tapi senyum bangga kau tadi lucu.',
    stats: `Skor ${pad(score, 5)} · Bintang ${pad(starCount, 2)} · Mati ${pad(deaths, 2)}`,
    label: 'Lanjut',
    onAction: resumeFromFakeClear,
  });
}

function resumeFromFakeClear() {
  if (state !== 'fake') return;
  screens.hide();
  hud.setVisible(true);
  audio.play('hurt');
  camera.shake(4, 0.18);
  setState('playing');
  camera.snapTo(player);
}

function updateFakeClear(dt) {
  fakeClearTimer += dt;
  if (fakeClearTimer >= FAKE_CLEAR.holdTime) resumeFromFakeClear();
}

/* --- Update per state ---------------------------------------------------- */

function updateTimer(dt) {
  timeLeft = Math.max(0, timeLeft - dt);

  const whole = Math.ceil(timeLeft);
  if (whole !== lastWholeSecond) {
    lastWholeSecond = whole;
    hud.setTime(whole);
    if (whole <= HUD.warnAt && whole > 0) audio.play('tick');
  }

  if (timeLeft <= 0) gameOver('Waktu habis.');
}

function updatePlaying(dt) {
  if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
  if (powerTimer > 0) powerTimer = Math.max(0, powerTimer - dt);
  player.powered = powerTimer > 0;

  updateTimer(dt);
  if (state !== 'playing') return;

  const previousBottom = player.y + player.h;
  player.update(dt, input, world);

  if (player.jumped) {
    audio.play('jump');
    jumpDust();
  }
  if (player.landedVy > PHYSICS.landShakeVelocity) camera.shake();
  if (player.landedVy > 500) landDust(Math.min(1.4, player.landedVy / PHYSICS.maxFall));

  applyWind(dt);
  updateClouds(dt);
  if (world.pipe?.flee) updatePipeFlee(dt);

  handleBumps();

  for (const enemy of enemies) enemy.update(dt, world);
  for (const star of stars) star.update(dt);
  for (const powerup of powerups) powerup.update(dt);

  for (const spike of spikes) spike.update(dt, player);
  for (const hunter of hunters) hunter.update(dt, player, world);
  updateStalactiteWaves();
  for (const stalactite of stalactites) stalactite.update(dt, player, world);
  for (const lightning of lightnings) lightning.update(dt);
  for (const crystal of crystals) crystal.update(dt);
  updateSinkingPillars(dt);

  handleCheckpoints(dt);
  handleCrumbles();
  handleRapuhPijakan();

  // Animasi kena musuh (melompat ke atas): belum ada interaksi berbahaya.
  if (hurtPending) {
    hud.update({ deaths, score, stars: starCount });

    if (player.hurtTimer <= 0) {
      hurtPending = false;
      invulnTimer = LIVES.invulnerableTime;
      respawn();
    }
    return;
  }

  handleEnemies(previousBottom);
  if (state !== 'playing' || hurtPending) return;

  handleHunters();
  if (state !== 'playing') return;

  handleStalactites();
  if (state !== 'playing') return;

  handleSpikes();
  if (state !== 'playing') return;

  handleLightning();
  if (state !== 'playing') return;

  handleCrystals();
  if (state !== 'playing') return;

  handleStars();
  handlePowerups();

  enemies = enemies.filter((enemy) => !enemy.dead);
  stars = stars.filter((star) => !star.collected);

  hud.update({ deaths, score, stars: starCount });

  // Peringatan palsu Stage 4: dipicu sekali per ambang x.
  if (world.theme === 'room' && roomWarningIndex < ROOM_WARNINGS.length) {
    const warning = ROOM_WARNINGS[roomWarningIndex];
    if (player.x >= warning.x) {
      narrator.say(warning.line);
      roomWarningIndex += 1;
    }
  }

  if (world.theme === 'room') updateRoomMoment(dt);

  if (player.y > world.height + RESPAWN.fallMargin) {
    die('death', { cause: 'fall' });
    return;
  }

  if (!fakePipeUsed && world.fakePipe && overlaps(player, world.fakePipe)) {
    triggerFakeClear();
    return;
  }

  // Stage 4: pintu dihitung selesai begitu pemain melewati tepi kirinya, jadi
  // melompati pintu pun tidak bisa membuat pemain jatuh di luar ruangan.
  const atExit =
    world.theme === 'room' ? player.x + player.w > world.pipe.x : overlaps(player, world.pipe);

  if (pipeReady() && atExit) {
    player.vx = 0;
    stageClear();
  }
}

function updateClear(dt) {
  clearTimer += dt;

  const targetX = clamp(
    world.pipe.x + world.pipe.w / 2 - VIEW.width / 2,
    0,
    Math.max(0, world.width - VIEW.width),
  );
  camera.x += (targetX - camera.x) * (1 - Math.exp(-PARTICLES.clearCameraLerp * dt));

  if (clearShown || clearTimer < PARTICLES.clearDelay) return;

  clearShown = true;
  hud.setVisible(false);

  const verdict =
    world.theme === 'room'
      ? 'Tidak ada jebakan di ruangan itu. Kamu yang mengisinya.'
      : deaths === 0
        ? 'Nol kematian? Aneh. Rimba sedang tidak fokus.'
        : deaths <= 3
          ? 'Cuma segitu? Rimba baru pemanasan.'
          : 'Rimba menang lagi. Coba lagi, dendam itu bahan bakar.';

  const nextIndex = levelIndex + 1;
  const hasNext = nextIndex < LEVELS.length;

  screens.show({
    title: hasNext ? `Stage ${levelIndex + 1} Clear!` : 'Semua Stage Clear!',
    desc: hasNext
      ? `${verdict} Berikutnya: ${LEVELS[nextIndex].name}.`
      : `${verdict} Empat rimba sudah kau lewati.`,
    stats: `Mati ${pad(deaths, 2)} · Skor ${pad(score, 5)} · Bintang ${pad(starCount, 2)} · Sisa ${pad(Math.ceil(timeLeft), 3)}`,
    label: hasNext ? `Lanjut: ${LEVELS[nextIndex].name}` : 'Ulangi dari Awal',
    onAction: hasNext
      ? () => {
          input.releaseAll();
          startLevel(nextIndex);
        }
      : startGame,
  });
}

function update(dt) {
  clock += dt;
  updateBlockBumps(world, dt);
  particles.update(dt);

  if (state === 'playing') {
    updatePlaying(dt);
    camera.update(dt, player);
  } else if (state === 'clear') {
    updateClear(dt);
  } else if (state === 'fake') {
    updateFakeClear(dt);
  }

  input.endStep();
}

/* --- Render -------------------------------------------------------------- */

function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Lobby memakai latar panggung sendiri, bukan dunia salah satu stage.
  if (state === 'title') {
    lobby.draw(ctx);
    return;
  }

  // Posisi kamera dibulatkan ke piksel utuh sebelum dipakai translasi: translasi
  // pecahan menaruh tepi tile di sub-pixel dan memunculkan garis celah rambut
  // saat kamera bergerak.
  const camX = Math.round(camera.x + camera.offsetX);
  const camY = Math.round(camera.y + camera.offsetY);

  background.draw(ctx, camX, camY);

  // Terrain & aktor digambar dalam koordinat dunia; kamera (integer) di sini.
  ctx.save();
  ctx.translate(-camX, -camY);
  drawTerrain(ctx, world, camX, camY, player, clock);

  if (world.windZones) {
    for (const zone of world.windZones) drawWind(ctx, zone, clock);
  }

  for (const spike of spikes) drawSpike(ctx, spike);
  for (const crystal of crystals) drawCrystal(ctx, crystal, clock);
  for (const checkpoint of checkpoints) drawCheckpoint(ctx, checkpoint);
  for (const powerup of powerups) drawPowerup(ctx, powerup);
  for (const star of stars) drawStar(ctx, star);
  for (const stalactite of stalactites) drawStalactite(ctx, stalactite);
  for (const hunter of hunters) drawHunter(ctx, hunter);
  for (const enemy of enemies) drawEnemy(ctx, enemy);
  for (const lightning of lightnings) drawLightning(ctx, lightning, clock);

  // Berkedip saat invulnerable setelah kena musuh (tidak saat power-up aktif).
  const blinking =
    invulnTimer > 0 && powerTimer <= 0 && Math.floor(invulnTimer * 12) % 2 === 0;
  if (!blinking) drawPlayer(ctx, player);

  particles.draw(ctx);
  ctx.restore();
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, RENDER.dprMax);

  const scale = Math.min(
    window.innerWidth / VIEW.width,
    window.innerHeight / VIEW.height,
  );

  const stageWidth = Math.round(VIEW.width * scale);
  const stageHeight = Math.round(VIEW.height * scale);

  canvas.style.width = `${stageWidth}px`;
  canvas.style.height = `${stageHeight}px`;
  canvas.width = Math.round(VIEW.width * dpr);
  canvas.height = Math.round(VIEW.height * dpr);

  // Overlay UI mengikuti kotak canvas, bukan viewport (letterbox tetap bersih).
  const uiStyle = document.documentElement.style;
  uiStyle.setProperty('--stage-width', `${stageWidth}px`);
  uiStyle.setProperty('--stage-height', `${stageHeight}px`);
  uiStyle.setProperty('--stage-left', `${Math.round((window.innerWidth - stageWidth) / 2)}px`);
  uiStyle.setProperty('--stage-top', `${Math.round((window.innerHeight - stageHeight) / 2)}px`);

  // Skala HUD + tombol sentuh mengikuti tinggi panggung: di HP landscape
  // panggung hanya ~393 px, jadi ukuran tetap (80 px) terasa raksasa.
  // Dibatasi bawah 0.44 supaya tombol tetap bisa dipencet.
  const uiScale = Math.max(0.44, Math.min(1, stageHeight / VIEW.height));
  uiStyle.setProperty('--ui-scale', uiScale.toFixed(3));

  // Pixel art: piksel tetap tajam saat canvas di-scale.
  ctx.imageSmoothingEnabled = false;
  render();
}

/* --- Bootstrap ----------------------------------------------------------- */

const loop = createLoop({ update, render });

window.addEventListener('keydown', (event) => {
  if (event.code !== 'Escape' && event.code !== 'KeyP') return;

  if (state === 'playing') {
    event.preventDefault();
    pauseGame();
  } else if (state === 'paused') {
    event.preventDefault();
    resumeGame();
  }
});

const pauseButton = document.getElementById('btn-pause');
if (pauseButton) {
  pauseButton.addEventListener('click', () => {
    if (state === 'playing') pauseGame();
  });
}

const muteButton = document.getElementById('btn-mute');
if (muteButton) {
  muteButton.addEventListener('click', () => {
    const muted = audio.toggleMute();
    muteButton.dataset.muted = String(muted);
    muteButton.setAttribute('aria-pressed', String(muted));
    muteButton.innerHTML = muted ? '&#128263;' : '&#128266;';
  });
}

initTouch();
input.attach();
audio.attach();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

// Sprite dimuat dulu; game loop baru berjalan setelah selesai (atau gagal,
// dalam hal itu render memakai gambar prosedural lama).
loadAssets().then(() => {
  loadLevel(0);
  resize();
  camera.snapTo(player);
  hud.setVisible(false);
  showTitle();
  // Versi lama tanpa kartu di lobby: buka dengan ?old=1 di URL.
  if (new URLSearchParams(window.location.search).get('old') === '1') {
    startFromStage(0, 'old');
  }
  loop.start();
});
