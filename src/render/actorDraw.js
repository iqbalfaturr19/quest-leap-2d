/* ---------------------------------------------------------------------------
 * SATU-SATUNYA tempat menggambar aktor. Stage 1 memakai sprite pixel-art;
 * tiap fungsi tetap punya gambar prosedural sebagai fallback kalau PNG gagal
 * dimuat, dan logika fisika tidak pernah menyentuh file ini.
 * ------------------------------------------------------------------------- */

import { sprite, drawSprite } from './assetLoader.js';
import { getCharacter } from '../core/character.js';

/** Tinggi sprite pemain di dunia (24 px sumber -> 48 px, skala 2x). */
const PLAYER_SPRITE = 48;

/**
 * Tile karakter 24 px menyisakan padding, jadi ukuran gambar dihitung agar
 * badan gambarnya (bukan kotak 24 px-nya) yang mengisi hitbox.
 * Jamur: badan 15x19 px -> 50 px membuat tingginya pas 40 px (ENEMY.height).
 */
const ENEMY_SPRITE = 50;
/** Monster kotak: badan 18x18 px -> 75 px membuatnya pas 56 px (HUNTER.size). */
const HUNTER_SPRITE = 75;

/** Opsi A "Penjelajah Senja": tunik indigo, syal jingga, topi lebar. */
const COLORS = {
  outline: '#1d2a31',
  skin: '#f4c9a0',
  skinShade: '#dda87f',
  hair: '#4f331b',
  hairLight: '#6d4726',
  tunic: '#3f4a8f',
  tunicDark: '#2c356b',
  belt: '#6a4526',
  buckle: '#e0b74a',
  scarf: '#ff8a3d',
  scarfDark: '#d96a24',
  pants: '#f2e3c4',
  pack: '#7a6033',
  packDark: '#5c4726',
  shoe: '#3d2a1e',
  hat: '#d9b382',
  hatShade: '#b08a5c',
  hatBand: '#7a4a2b',
};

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

export function drawPlayer(ctx, player) {
  const scaleX = 1 + player.squash * 0.7 - player.stretch * 0.4;
  const scaleY = 1 - player.squash * 0.7 + player.stretch * 0.4;

  const moving = player.onGround && Math.abs(player.vx) > 20;
  const stride = moving ? Math.sin(player.animTime * 13) : 0;
  const bob = moving ? Math.abs(Math.sin(player.animTime * 13)) * 2 : 0;
  const airborne = !player.onGround;

  ctx.save();
  ctx.translate(player.x + player.w / 2, player.y + player.h);

  // Bayangan kontak
  if (player.onGround) {
    ctx.fillStyle = 'rgba(24, 46, 34, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, -1, player.w * 0.62, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Aura saat power-up aktif
  if (player.powered) {
    const pulse = 0.7 + Math.sin(player.animTime * 9) * 0.2;
    const aura = ctx.createRadialGradient(0, -30, 6, 0, -30, 46);
    aura.addColorStop(0, `rgba(255, 231, 120, ${0.5 * pulse})`);
    aura.addColorStop(0.6, `rgba(255, 208, 60, ${0.22 * pulse})`);
    aura.addColorStop(1, 'rgba(255, 208, 60, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -30, 46, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.rotate(player.dashTilt);
  // Tile karakter bawaan menghadap KIRI, jadi sumbu X dibalik: facing 1 (kanan)
  // menghasilkan skala -1 sehingga sprite ikut menghadap kanan.
  ctx.scale(-player.facing * scaleX, scaleY);
  ctx.translate(0, -bob);

  // Sprite pixel-art milik karakter yang dipilih di lobby. Kalau tidak
  // termuat, coba sprite bawaan, lalu jatuh ke gambar prosedural di bawah.
  const character = getCharacter();
  const walking = moving && Math.sin(player.animTime * 13) >= 0;
  const frame = walking ? character.walk : character.idle;
  const fallback = walking ? 'playerWalk' : 'playerIdle';
  const drawn =
    drawSprite(ctx, frame, -PLAYER_SPRITE / 2, -PLAYER_SPRITE, PLAYER_SPRITE, PLAYER_SPRITE) ||
    drawSprite(
      ctx,
      fallback,
      -PLAYER_SPRITE / 2,
      -PLAYER_SPRITE,
      PLAYER_SPRITE,
      PLAYER_SPRITE,
    );
  if (drawn) {
    ctx.restore();
    return;
  }

  const legSwing = airborne ? 5 : stride * 6;
  const shoeLift = moving ? Math.max(0, Math.sin(player.animTime * 13)) * 3 : 0;

  // --- Syal: ekor di belakang badan ---
  const wave = Math.sin(player.animTime * 8) * 3;
  ctx.fillStyle = COLORS.scarf;
  ctx.beginPath();
  ctx.moveTo(-4, -41);
  ctx.quadraticCurveTo(-14, -47 + wave, -22, -43 + wave * 1.5);
  ctx.lineTo(-20, -37.5 + wave * 1.3);
  ctx.quadraticCurveTo(-13, -38.5, -4, -36.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = COLORS.scarfDark;
  ctx.beginPath();
  ctx.moveTo(-19, -42.2 + wave * 1.5);
  ctx.lineTo(-22, -43 + wave * 1.5);
  ctx.lineTo(-20, -37.5 + wave * 1.3);
  ctx.lineTo(-18, -38 + wave * 1.3);
  ctx.closePath();
  ctx.fill();

  // --- Ransel (di belakang badan) ---
  ctx.fillStyle = COLORS.pack;
  roundRectPath(ctx, -17, -40, 13, 22, 5);
  ctx.fill();
  ctx.fillStyle = COLORS.packDark;
  roundRectPath(ctx, -15, -37, 9, 7, 3);
  ctx.fill();

  // --- Kaki (celana krem) ---
  ctx.fillStyle = COLORS.pants;
  roundRectPath(ctx, -8.4 + legSwing * 0.5, airborne ? -20 : -19, 7, 13, 3.5);
  ctx.fill();
  roundRectPath(ctx, 1.4 - legSwing * 0.5, airborne ? -18 : -19, 7, 13, 3.5);
  ctx.fill();

  // --- Sepatu ---
  ctx.fillStyle = COLORS.shoe;
  roundRectPath(ctx, -11.4 + legSwing * 0.6, airborne ? -9 : -8 - shoeLift, 13.4, 8, 3);
  ctx.fill();
  roundRectPath(ctx, -0.6 - legSwing * 0.6, airborne ? -7 : -8.5, 13.4, 7.6, 3);
  ctx.fill();

  // --- Torso / tunik ---
  ctx.fillStyle = COLORS.tunic;
  ctx.beginPath();
  ctx.moveTo(-11, -17);
  ctx.lineTo(11, -17);
  ctx.lineTo(9, -38);
  ctx.lineTo(-9, -38);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.moveTo(-8, -36);
  ctx.lineTo(-3, -36);
  ctx.lineTo(-4, -19);
  ctx.lineTo(-9, -19);
  ctx.closePath();
  ctx.fill();

  // Ikat pinggang
  ctx.fillStyle = COLORS.belt;
  ctx.fillRect(-10, -23, 20, 5);
  ctx.fillStyle = COLORS.buckle;
  ctx.fillRect(-2, -23, 5, 5);

  // --- Lengan ---
  ctx.fillStyle = COLORS.tunicDark;
  const armSwing = airborne ? -7 : stride * 5;
  roundRectPath(ctx, 6, -36 + armSwing * 0.4, 7, 16, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.skin;
  roundRectPath(ctx, 6, -22 + armSwing * 0.4, 7, 6, 3);
  ctx.fill();

  // --- Simpul syal di leher ---
  ctx.fillStyle = COLORS.scarf;
  roundRectPath(ctx, -6, -41, 12, 6, 3);
  ctx.fill();

  // Leher
  ctx.fillStyle = COLORS.skin;
  ctx.fillRect(-4, -42, 8, 5);

  // --- Kepala ---
  const headY = -49;
  ctx.fillStyle = COLORS.skin;
  ctx.beginPath();
  ctx.arc(0, headY, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Telinga
  ctx.fillStyle = COLORS.skinShade;
  ctx.beginPath();
  ctx.arc(-7.6, headY + 1.4, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Rambut pendek (di bawah topi)
  ctx.fillStyle = COLORS.hair;
  ctx.beginPath();
  ctx.arc(0, headY - 1, 10, Math.PI * 0.98, Math.PI * 2.06);
  ctx.fill();
  ctx.fillRect(-10, headY - 5, 4.6, 6);

  ctx.fillStyle = COLORS.hairLight;
  ctx.beginPath();
  ctx.arc(3.6, headY - 7.2, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Wajah (mata diturunkan agar tidak tertutup brim topi)
  ctx.fillStyle = COLORS.outline;
  ctx.beginPath();
  ctx.arc(4.6, headY + 1.2, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.skinShade;
  ctx.beginPath();
  ctx.arc(8, headY + 5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = COLORS.skinShade;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(4.4, headY + 4.6, 2.6, -0.1 * Math.PI, 0.42 * Math.PI);
  ctx.stroke();

  // --- Topi penjelajah ---
  ctx.fillStyle = COLORS.hatShade;
  ctx.beginPath();
  ctx.ellipse(0.6, headY - 7.4, 14.8, 4.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.hat;
  ctx.beginPath();
  ctx.ellipse(0, headY - 8.6, 14.8, 4.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.hat;
  ctx.beginPath();
  ctx.arc(0, headY - 8.6, 8.5, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.beginPath();
  ctx.ellipse(-3.4, headY - 13.2, 2.6, 1.3, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.hatBand;
  ctx.fillRect(-8.3, headY - 11.8, 16.6, 2.8);

  ctx.restore();
}

/**
 * Duri. Selama masih di dalam tanah hanya retakan tipis yang terlihat; saat
 * menerkam, gigi-giginya dipotong (clip) oleh kotak bahaya supaya seperti
 * keluar dari tanah.
 */
export function drawSpike(ctx, spike) {
  const box = spike.hitbox();
  const base = spike.baseY;

  if (box.h < 1) {
    ctx.fillStyle = 'rgba(58, 38, 22, 0.45)';
    ctx.fillRect(spike.x + 5, base - 3, spike.w - 10, 3);
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(spike.x - 1, box.y, spike.w + 2, box.h);
  ctx.clip();

  // Sprite duri: clip di atas membuatnya seperti keluar dari tanah.
  if (drawSprite(ctx, 'spike', spike.x, base - spike.h, spike.w, spike.h)) {
    ctx.restore();
    return;
  }

  const teeth = 3;
  const toothW = spike.w / teeth;

  for (let i = 0; i < teeth; i += 1) {
    const x0 = spike.x + i * toothW;
    const tipY = base - spike.h - (i % 2 === 0 ? 0 : 3);

    ctx.beginPath();
    ctx.moveTo(x0, base);
    ctx.lineTo(x0 + toothW / 2, tipY);
    ctx.lineTo(x0 + toothW, base);
    ctx.closePath();

    ctx.fillStyle = '#cfd8dc';
    ctx.fill();
    ctx.strokeStyle = '#4f5f67';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(x0 + toothW * 0.42, base - 3);
    ctx.lineTo(x0 + toothW / 2, tipY + 4);
    ctx.lineTo(x0 + toothW * 0.58, base - 3);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Bilah dasar yang selalu menempel di tanah
  ctx.fillStyle = '#4a585f';
  ctx.fillRect(spike.x, base - 3, spike.w, 3);
}

const ENEMY_COLORS = {
  cap: '#8b5cf6',
  capDark: '#6534b8',
  spot: '#ecdcff',
  stem: '#f6e6c8',
  stemShade: '#dcc49c',
  foot: '#5b3f8f',
  eye: '#2c1a3f',
};

/** Jamur ungu: topi berbintik + batang berkaki. Gepeng saat diinjak. */
export function drawEnemy(ctx, enemy) {
  const squashed = enemy.state === 'squashed';
  const bounce = squashed ? 0 : Math.abs(Math.sin(enemy.walkTime * 7)) * 2;

  ctx.save();
  ctx.translate(enemy.x + enemy.w / 2, enemy.y + enemy.h);

  if (squashed) ctx.scale(1.2, 0.3);
  else ctx.translate(0, -bounce);

  ctx.scale(enemy.dir, 1);

  // Bayangan kontak
  if (!squashed) {
    ctx.fillStyle = 'rgba(24, 46, 34, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, -1, enemy.w * 0.55, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sprite jamur. Kalau tidak termuat, lanjut ke gambar prosedural di bawah.
  if (drawSprite(ctx, 'enemy', -ENEMY_SPRITE / 2, -ENEMY_SPRITE, ENEMY_SPRITE, ENEMY_SPRITE)) {
    ctx.restore();
    return;
  }

  // Kaki
  ctx.fillStyle = ENEMY_COLORS.foot;
  ctx.beginPath();
  ctx.ellipse(-11, -3, 9, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(11, -3, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Batang
  ctx.fillStyle = ENEMY_COLORS.stem;
  roundRectPath(ctx, -14, -24, 28, 21, 9);
  ctx.fill();

  ctx.fillStyle = ENEMY_COLORS.stemShade;
  roundRectPath(ctx, -14, -12, 28, 8, 6);
  ctx.fill();

  // Topi setengah lingkaran
  ctx.fillStyle = ENEMY_COLORS.cap;
  ctx.beginPath();
  ctx.ellipse(0, -22, 22, 19, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ENEMY_COLORS.capDark;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Bintik topi
  ctx.fillStyle = ENEMY_COLORS.spot;
  for (const [spotX, spotY, radius] of [[-11, -30, 4.5], [3, -34, 3.5], [12, -27, 4]]) {
    ctx.beginPath();
    ctx.arc(spotX, spotY, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mata
  ctx.fillStyle = ENEMY_COLORS.eye;
  ctx.beginPath();
  ctx.arc(-6, -18, 3, 0, Math.PI * 2);
  ctx.arc(5, -18, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(-6.8, -19, 1, 0, Math.PI * 2);
  ctx.arc(4.2, -19, 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Kotak pemburu: crate kayu berpola spiral yang sama dengan crate biasa.
 * Mata baru terbuka saat bangun, jadi selama tidur ia menyamar sempurna.
 */
export function drawHunter(ctx, hunter) {
  const { w, h } = hunter;
  const awake = hunter.awake;
  const wobble = Math.sin(hunter.time * 24) * 1.6 * awake;
  const bob = Math.abs(Math.sin(hunter.time * 12)) * 3 * awake;

  ctx.save();
  ctx.translate(hunter.x + w / 2 + wobble, hunter.y + h);

  // Bayangan
  ctx.fillStyle = 'rgba(24, 46, 34, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kotak emas saat tidur, monster kotak saat bangun. Fallback: crate prosedural.
  if (awake > 0.05) {
    const pad = (HUNTER_SPRITE - h) / 2;
    if (drawSprite(ctx, 'hunterBox', -HUNTER_SPRITE / 2, -h - pad - bob, HUNTER_SPRITE, HUNTER_SPRITE)) {
      ctx.restore();
      return;
    }
  } else if (drawSprite(ctx, 'hunterSleep', -w / 2, -h - bob, w, h)) {
    ctx.restore();
    return;
  }

  // Kaki kecil (hanya terlihat setelah bangun)
  if (awake > 0.05) {
    ctx.fillStyle = '#5a3719';
    roundRectPath(ctx, -18, -8 - bob, 12, 8, 3);
    ctx.fill();
    roundRectPath(ctx, 6, -8 - bob, 12, 8, 3);
    ctx.fill();
  }

  const top = -h - bob;

  ctx.fillStyle = '#b57a3f';
  roundRectPath(ctx, -w / 2, top, w, h, 8);
  ctx.fill();

  ctx.strokeStyle = '#6d4423';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 226, 176, 0.28)';
  ctx.fillRect(-w / 2 + 7, top + 7, w - 14, 5);

  // Pola spiral (sama dengan crate biasa)
  ctx.strokeStyle = '#7c4d28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let angle = 0; angle < Math.PI * 4.2; angle += 0.22) {
    const radius = 3 + angle * 2.4;
    const px = Math.cos(angle) * radius;
    const py = top + h / 2 + Math.sin(angle) * radius;
    if (angle === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Paku sudut
  ctx.fillStyle = '#5a3719';
  for (const [dx, dy] of [[-w / 2 + 10, 10], [w / 2 - 10, 10], [-w / 2 + 10, h - 10], [w / 2 - 10, h - 10]]) {
    ctx.beginPath();
    ctx.arc(dx, top + dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mata marah: satu-satunya tanda bahwa kotak ini hidup.
  if (awake > 0.05) {
    const eyeY = top + 20;
    ctx.fillStyle = `rgba(252, 246, 226, ${0.35 + awake * 0.65})`;
    ctx.beginPath();
    ctx.ellipse(-11, eyeY, 8, 6.5 * awake, 0, 0, Math.PI * 2);
    ctx.ellipse(11, eyeY, 8, 6.5 * awake, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2a1a10';
    ctx.beginPath();
    ctx.arc(-11 + hunter.dir * 2.5, eyeY + 0.5, 3.4 * awake, 0, Math.PI * 2);
    ctx.arc(11 + hunter.dir * 2.5, eyeY + 0.5, 3.4 * awake, 0, Math.PI * 2);
    ctx.fill();

    // Gigi
    ctx.fillStyle = '#f3ead6';
    for (let i = 0; i < 4; i += 1) {
      const tx = -12 + i * 8;
      ctx.beginPath();
      ctx.moveTo(tx, top + 36);
      ctx.lineTo(tx + 4, top + 42);
      ctx.lineTo(tx + 8, top + 36);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
}

function starPath(ctx, cx, cy, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * radius;
    const py = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Stalaktit gua: kerucut batu yang menggantung di langit-langit. Saat state
 * 'warn' ia bergetar (satu-satunya peringatan sebelum jatuh); yang sudah jatuh
 * (state 'gone') tidak digambar lagi.
 */
export function drawStalactite(ctx, stalactite) {
  if (stalactite.state === 'gone') return;

  const wobble = stalactite.state === 'warn' ? Math.sin(stalactite.shake * 52) * 3 : 0;
  const { w, h } = stalactite;

  // Duri tile_0068 diperbesar: pangkal menempel plafon, ujung menunjuk ke bawah
  // karena diputar 180 derajat. Digambar tetangga-terdekat supaya tetap tajam
  // walau ditarik setinggi stalaktit.
  ctx.save();
  ctx.translate(Math.round(stalactite.x + w / 2 + wobble), Math.round(stalactite.y + h));
  ctx.rotate(Math.PI);
  const smoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const drawn = drawSprite(ctx, 'caveSpike', -w / 2, 0, w, h);
  ctx.imageSmoothingEnabled = smoothing;
  ctx.restore();

  if (drawn) return;

  ctx.save();
  ctx.translate(stalactite.x + w / 2 + wobble, stalactite.y);

  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(w * 0.34, h * 0.62);
  ctx.lineTo(0, h);
  ctx.lineTo(-w * 0.34, h * 0.62);
  ctx.closePath();

  const rock = ctx.createLinearGradient(-w / 2, 0, w / 2, h);
  rock.addColorStop(0, '#606a80');
  rock.addColorStop(0.5, '#3d4457');
  rock.addColorStop(1, '#222836');
  ctx.fillStyle = rock;
  ctx.fill();

  ctx.strokeStyle = 'rgba(14, 18, 28, 0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Ujung berkilau: petunjuk kecil bahwa itu batu, bukan latar.
  ctx.fillStyle = 'rgba(168, 226, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(0, h - 6, 3.4, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Bintang berkilau: berputar pelan + berdenyut (flip) saat berputar. */
export function drawStar(ctx, star) {
  const size = star.w;
  const cx = star.x + size / 2;
  const cy = star.renderY() + size / 2;
  const flip = Math.max(0.25, Math.abs(Math.cos(star.spin * 0.5)));

  // Bintang jebakan yang sudah pernah membunuh: diberi duri kecil supaya
  // pemain yang sudah tahu bisa membedakannya (adil setelah belajar).
  if (star.revealed) {
    ctx.fillStyle = '#8fa0a8';
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 + star.spin * 0.15;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * (size * 0.5), cy + Math.sin(angle) * (size * 0.5));
      ctx.lineTo(
        cx + Math.cos(angle + 0.22) * (size * 0.74),
        cy + Math.sin(angle + 0.22) * (size * 0.74),
      );
      ctx.lineTo(
        cx + Math.cos(angle + 0.44) * (size * 0.5),
        cy + Math.sin(angle + 0.44) * (size * 0.5),
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(star.spin * 0.5) * 0.25);
  ctx.scale(flip, 1);

  // Koin emas sebagai koleksi. Fallback: bintang prosedural di bawah.
  ctx.shadowColor = 'rgba(255, 226, 120, 0.85)';
  ctx.shadowBlur = 12;
  if (drawSprite(ctx, 'coin', -size / 2, -size / 2, size, size)) {
    ctx.restore();
    return;
  }

  ctx.shadowColor = 'rgba(255, 226, 120, 0.85)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffd94a';
  starPath(ctx, 0, 0, size * 0.55, size * 0.24);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6c2';
  starPath(ctx, 0, -1, size * 0.29, size * 0.12);
  ctx.fill();

  ctx.restore();
}

/** Bola bintang power-up: halo berdenyut + bintang di dalam. */
export function drawPowerup(ctx, powerup) {
  const size = powerup.w;
  const cx = powerup.x + size / 2;
  const cy = powerup.renderY() + size / 2;
  const pulse = 0.75 + Math.sin(powerup.spin * 1.4) * 0.25;

  ctx.save();
  ctx.translate(cx, cy);

  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, size);
  halo.addColorStop(0, `rgba(255, 232, 140, ${0.55 * pulse})`);
  halo.addColorStop(1, 'rgba(255, 232, 140, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(Math.sin(powerup.spin) * 0.12);

  // Permata biru sebagai power-up. Fallback: bola bintang prosedural.
  if (drawSprite(ctx, 'powerup', -size / 2, -size / 2, size, size)) {
    ctx.restore();
    return;
  }

  ctx.fillStyle = '#ffcf3d';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.46, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#b57f14';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fff8d6';
  starPath(ctx, 0, -1, size * 0.28, size * 0.12);
  ctx.fill();

  ctx.restore();
}

/** Tiang bendera checkpoint. Abu-abu saat belum aktif, emas saat aktif. */export function drawCheckpoint(ctx, checkpoint) {
  const cx = checkpoint.x + checkpoint.w / 2;
  const baseY = checkpoint.y + checkpoint.h;
  const poleTop = checkpoint.y + 4;
  const active = checkpoint.active;
  const wave = Math.sin(checkpoint.time * 4) * 3;

  ctx.save();

  // Bayangan
  ctx.fillStyle = 'rgba(24, 46, 34, 0.18)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 1, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Papan penanda checkpoint + tiang di bawahnya. Fallback: bendera prosedural.
  const sign = 40;
  const signImg = sprite('checkpoint');
  if (signImg) {
    if (active) {
      ctx.shadowColor = 'rgba(255, 214, 74, 0.9)';
      ctx.shadowBlur = 14;
    }
    ctx.drawImage(signImg, cx - sign / 2, poleTop, sign, sign);
    ctx.shadowBlur = 0;

    const poleY = poleTop + sign - 4;
    const poleH = Math.max(0, baseY - poleY - 2);
    ctx.fillStyle = active ? '#8a6a34' : '#6f5a48';
    ctx.fillRect(cx - 3, poleY, 6, poleH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(cx - 3, poleY, 2, poleH);

    ctx.restore();
    return;
  }

  // Tiang
  ctx.fillStyle = active ? '#8a6a34' : '#6f5a48';
  ctx.fillRect(cx - 3, poleTop, 6, baseY - poleTop - 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(cx - 3, poleTop, 2, baseY - poleTop - 2);

  // Knop atas
  ctx.fillStyle = active ? '#ffe27a' : '#9aa7ad';
  ctx.beginPath();
  ctx.arc(cx, poleTop - 2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Bendera
  ctx.beginPath();
  ctx.moveTo(cx + 3, poleTop + 2);
  ctx.quadraticCurveTo(cx + 28, poleTop + 4 + wave, cx + 24, poleTop + 18);
  ctx.quadraticCurveTo(cx + 16, poleTop + 26, cx + 3, poleTop + 30);
  ctx.closePath();

  if (active) {
    ctx.shadowColor = 'rgba(255, 214, 74, 0.9)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffd94a';
  } else {
    ctx.fillStyle = '#8fa0a8';
  }
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = active ? '#b8860b' : '#63747c';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

/**
 * Petir Stage 3. Fase warn = cincin berdenyut di tanah + sambaran tipis
 * (petunjuk jujur); fase strike = sambaran penuh yang mematikan.
 */
export function drawLightning(ctx, lightning, time) {
  if (lightning.state === 'idle') return;

  const cx = lightning.x + lightning.w / 2;
  const top = lightning.y - lightning.h;
  const bottom = lightning.y;
  const striking = lightning.state === 'strike';
  const pulse = 0.5 + Math.sin(time * 26) * 0.5;

  ctx.save();

  // Cincin penanda di tanah: titik sambar yang bisa dibaca dari jauh.
  ctx.strokeStyle = striking
    ? 'rgba(255, 255, 255, 0.95)'
    : `rgba(255, 226, 140, ${0.4 + pulse * 0.45})`;
  ctx.lineWidth = striking ? 4 : 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, bottom - 3, lightning.w * 0.55, 9, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Zigzag deterministik yang bergetar tiap seperdua puluh detik.
  const seed = Math.floor(time * 24);
  const jitter = striking ? 20 : 7;
  const alpha = striking ? 1 : 0.3 + pulse * 0.25;

  const bolt = (width, color, blur) => {
    ctx.beginPath();
    ctx.moveTo(cx, top);
    const steps = 8;
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const wobble = Math.sin((i + seed) * 12.9898) * jitter;
      ctx.lineTo(cx + wobble, top + (bottom - top) * t);
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.shadowColor = 'rgba(180, 230, 255, 0.9)';
    ctx.shadowBlur = blur;
    ctx.stroke();
  };

  ctx.globalAlpha = alpha;
  bolt(striking ? 14 : 3, 'rgba(180, 226, 255, 0.75)', striking ? 26 : 8);
  bolt(striking ? 4.5 : 1.5, '#ffffff', striking ? 18 : 4);

  ctx.restore();
}

/**
 * Kelelawar gua Stage 2: bertengger di atas jurang kanan pilar, mengepak cepat
 * sebagai ancang-ancang, lalu terbang melintas ke KIRI rendah di atas tanah.
 * Kotak bahayanya mengikuti badan kelelawar (lihat entities/crystal.js).
 */
export function drawCrystal(ctx, crystal, time) {
  const pose = crystal.batPose();
  const warning = crystal.state === 'warn';
  const flying = crystal.state === 'fly';

  // Jalur terbang: samar saat ancang-ancang, tegas saat melintas.
  if (warning || flying) {
    const left = Math.min(crystal.x, crystal.endX);
    const right = Math.max(crystal.x, crystal.endX);
    const pulse = 0.5 + Math.sin(time * 18) * 0.5;
    ctx.fillStyle = flying
      ? 'rgba(255, 92, 92, 0.14)'
      : `rgba(255, 176, 96, ${0.04 + pulse * 0.06})`;
    ctx.fillRect(left, crystal.laneY - 12, right - left, 24);
  }

  // Dua frame kepakan: lambat saat bertengger, cepat saat melintas.
  const size = 44;
  const flapSpeed = flying ? 26 : warning ? 16 : 5;
  const frame = Math.sin(crystal.time * flapSpeed) >= 0 ? 'bat1' : 'bat2';
  const left = pose.x - size / 2;
  const top = pose.y - size / 2;

  if (drawSprite(ctx, frame, left, top, size, size)) return;

  drawBatFallback(ctx, pose, time, flying, size);
}

/** Cadangan: siluet kelelawar prosedural kalau sprite gagal dimuat. */
function drawBatFallback(ctx, pose, time, flying, size) {
  const flap = Math.sin(time * (flying ? 26 : 7)) * size * 0.24;

  ctx.save();
  ctx.translate(Math.round(pose.x), Math.round(pose.y));

  // Dua sayap segitiga yang mengepak, lalu badan kecil di tengah.
  ctx.fillStyle = '#5a4a63';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(side * size * 0.5, -flap);
    ctx.lineTo(side * size * 0.4, size * 0.2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#8b6f47';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.06, size * 0.16, size * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Garis angin yang mengalir di dalam zona (arah = dorongan angin). */
export function drawWind(ctx, zone, time) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(zone.x, zone.y, zone.w, zone.h);
  ctx.clip();

  ctx.strokeStyle = 'rgba(214, 240, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  const rows = 5;
  for (let i = 0; i < rows; i += 1) {
    const baseY = zone.y + 40 + (i * (zone.h - 80)) / (rows - 1);
    for (let j = 0; j < 4; j += 1) {
      const travel = (time * 220 + i * 180 + j * 260) % (zone.w + 240) - 120;
      const x = zone.dir > 0 ? zone.x + travel : zone.x + zone.w - travel;
      const y = baseY + Math.sin(time * 3 + i + j) * 10;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 26 * zone.dir, y - 8, x + 52 * zone.dir, y);
      ctx.stroke();
    }
  }

  ctx.restore();
}