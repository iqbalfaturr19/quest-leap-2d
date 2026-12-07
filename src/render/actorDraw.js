/* ---------------------------------------------------------------------------
 * SATU-SATUNYA tempat menggambar aktor. Nanti bisa diganti sprite sheet
 * tanpa menyentuh logika fisika.
 * ------------------------------------------------------------------------- */

const COLORS = {
  outline: '#1d2a31',
  skin: '#f4c9a0',
  skinShade: '#dda87f',
  hair: '#6e4626',
  hairLight: '#8a5c33',
  tunic: '#2f8f78',
  tunicDark: '#23705f',
  belt: '#7c4d28',
  scarf: '#f7c948',
  scarfDark: '#dba62d',
  pack: '#8a5a32',
  packDark: '#6b4425',
  shoe: '#54351f',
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

  ctx.rotate(player.dashTilt);
  ctx.scale(player.facing * scaleX, scaleY);
  ctx.translate(0, -bob);

  const legSwing = airborne ? 5 : stride * 6;
  const shoeLift = moving ? Math.max(0, Math.sin(player.animTime * 13)) * 3 : 0;

  // --- Ransel (di belakang badan) ---
  ctx.fillStyle = COLORS.pack;
  roundRectPath(ctx, -17, -40, 13, 22, 5);
  ctx.fill();
  ctx.fillStyle = COLORS.packDark;
  roundRectPath(ctx, -15, -37, 9, 7, 3);
  ctx.fill();

  // --- Kaki ---
  ctx.fillStyle = COLORS.tunicDark;
  roundRectPath(ctx, -9 + legSwing * 0.5, airborne ? -20 : -19, 8, 13, 4);
  ctx.fill();
  roundRectPath(ctx, 1 - legSwing * 0.5, airborne ? -18 : -19, 8, 13, 4);
  ctx.fill();

  // --- Sepatu ---
  ctx.fillStyle = COLORS.shoe;
  roundRectPath(ctx, -11 + legSwing * 0.6, airborne ? -9 : -8 - shoeLift, 13, 8, 3);
  ctx.fill();
  roundRectPath(ctx, -1 - legSwing * 0.6, airborne ? -7 : -8, 13, 8, 3);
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
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(-2, -23, 5, 5);

  // --- Lengan ---
  ctx.fillStyle = COLORS.tunicDark;
  const armSwing = airborne ? -7 : stride * 5;
  roundRectPath(ctx, 6, -36 + armSwing * 0.4, 7, 16, 4);
  ctx.fill();
  ctx.fillStyle = COLORS.skin;
  roundRectPath(ctx, 6, -22 + armSwing * 0.4, 7, 6, 3);
  ctx.fill();

  // --- Syal berkibar ---
  const wave = Math.sin(player.animTime * 8) * 3;
  ctx.fillStyle = COLORS.scarf;
  ctx.beginPath();
  ctx.moveTo(-4, -40);
  ctx.quadraticCurveTo(-16, -46 + wave, -30, -40 + wave * 1.6);
  ctx.lineTo(-28, -33 + wave * 1.4);
  ctx.quadraticCurveTo(-16, -36, -4, -34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = COLORS.scarfDark;
  ctx.beginPath();
  ctx.moveTo(-26, -40 + wave * 1.6);
  ctx.lineTo(-30, -40 + wave * 1.6);
  ctx.lineTo(-28, -33 + wave * 1.4);
  ctx.lineTo(-25, -34 + wave * 1.4);
  ctx.closePath();
  ctx.fill();

  // Leher
  ctx.fillStyle = COLORS.skin;
  ctx.fillRect(-4, -41, 8, 4);

  // --- Kepala ---
  const headY = -49;
  ctx.fillStyle = COLORS.skin;
  ctx.beginPath();
  ctx.arc(0, headY, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Rambut acak-acakan
  ctx.fillStyle = COLORS.hair;
  ctx.beginPath();
  ctx.arc(0, headY - 2, 10, Math.PI * 1.02, Math.PI * 2.02);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, headY - 3);
  ctx.lineTo(-13, headY - 12);
  ctx.lineTo(-5, headY - 8);
  ctx.lineTo(-2, headY - 15);
  ctx.lineTo(2, headY - 8);
  ctx.lineTo(7, headY - 14);
  ctx.lineTo(8, headY - 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = COLORS.hairLight;
  ctx.beginPath();
  ctx.arc(3, headY - 9, 3, 0, Math.PI * 2);
  ctx.fill();

  // Wajah
  ctx.fillStyle = COLORS.outline;
  ctx.beginPath();
  ctx.arc(4.5, headY - 1, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.skinShade;
  ctx.beginPath();
  ctx.arc(7.5, headY + 3, 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}