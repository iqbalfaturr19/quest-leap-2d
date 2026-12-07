import { VIEW, RENDER, RESPAWN, PHYSICS } from './core/config.js';
import { createLoop } from './core/loop.js';
import { input } from './core/input.js';
import { createCamera } from './core/camera.js';
import { createWorld } from './world/level.js';
import { createPlayer } from './entities/player.js';
import { createBackground } from './render/background.js';
import { drawTerrain } from './render/terrain.js';
import { drawPlayer } from './render/actorDraw.js';
import { initTouch } from './ui/touch.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });

const world = createWorld();
const player = createPlayer(world.spawn);
const camera = createCamera(world);
const background = createBackground();

let state = 'playing';
let dpr = 1;

function setState(next) {
  state = next;
  document.body.dataset.state = next;
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function respawn() {
  player.reset(world.spawn.x, world.spawn.y);
  camera.snapTo(player);
  setState('playing');
}

function update(dt) {
  if (state === 'playing') {
    player.update(dt, input, world);

    if (player.landedVy > PHYSICS.landShakeVelocity) camera.shake();

    if (player.y > world.height + RESPAWN.fallMargin) respawn();
    else if (overlaps(player, world.pipe)) {
      player.vx = 0;
      setState('clear');
    }
  }

  camera.update(dt, player);
  input.endStep();
}

function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cameraX = Math.round(camera.x + camera.offsetX);
  const cameraY = Math.round(camera.y + camera.offsetY);

  background.draw(ctx, cameraX, cameraY);

  // Terrain & aktor digambar dalam koordinat dunia; kamera diterapkan di sini.
  ctx.save();
  ctx.translate(-cameraX, -cameraY);
  drawTerrain(ctx, world, cameraX, cameraY);
  drawPlayer(ctx, player);
  ctx.restore();
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, RENDER.dprMax);

  const scale = Math.min(
    window.innerWidth / VIEW.width,
    window.innerHeight / VIEW.height,
  );

  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  canvas.width = Math.round(VIEW.width * dpr);
  canvas.height = Math.round(VIEW.height * dpr);

  ctx.imageSmoothingEnabled = true;
  render();
}

const loop = createLoop({ update, render });

initTouch();
input.attach();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);

resize();
camera.snapTo(player);
setState('playing');
loop.start();