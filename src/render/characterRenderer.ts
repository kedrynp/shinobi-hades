import { Enemy, GameState, Player, RibbonNode } from '../core/types';
import { worldToScreen } from '../core/iso';
import { getSlotBoon } from '../data/boons';
import { MASTERS } from '../data/portraits';

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  nodes: RibbonNode[],
  color: string,
  state: GameState,
  viewW: number,
  viewH: number
) {
  if (nodes.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Thick black ink outline
  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 8;
  ctx.beginPath();
  nodes.forEach((n, i) => {
    const p = worldToScreen(n.x, n.y, n.z, state.camX, state.camY, viewW, viewH);
    if (i === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  });
  ctx.stroke();

  // Inner navy/blue cloth
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

export function drawPlayer(ctx: CanvasRenderingContext2D, p: Player, state: GameState, viewW: number, viewH: number) {
  const { sx, sy } = worldToScreen(p.x, p.y, p.z, state.camX, state.camY, viewW, viewH);
  const bob = Math.abs(Math.sin(p.walkCycle)) * 4;
  const moving = Math.hypot(p.vx, p.vy) > 20;
  const swingT = p.attackAnimTimer > 0 ? 1 - p.attackAnimTimer / Math.max(0.01, p.attackAnimDuration) : 0;

  // Afterimages (Shunshin Dash!)
  for (const img of p.afterimages) {
    const ap = worldToScreen(img.x, img.y, 0, state.camX, state.camY, viewW, viewH);
    ctx.save();
    ctx.globalAlpha = img.alpha * 0.55;
    ctx.fillStyle = img.color;
    ctx.beginPath();
    ctx.ellipse(ap.sx, ap.sy - 26, 15, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Shadow Clone (Kunai scroll)
  if (p.shadowCloneTimer > 0) {
    const cp = worldToScreen(p.shadowCloneX, p.shadowCloneY, 0, state.camX, state.camY, viewW, viewH);
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.shadowCloneTimer * 3) * 0.72;
    drawNarutoBody(ctx, cp.sx, cp.sy, p.shadowCloneAngle, 0, 'kunai', false, '#f59e0b', true, 0);
    ctx.restore();
  }

  // Ground contact shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Flowing Verlet headband ribbons behind head
  drawRibbon(ctx, p.ribbonA, '#1d3557', state, viewW, viewH);
  drawRibbon(ctx, p.ribbonB, '#264673', state, viewW, viewH);

  // Active Call / Kyuubi aura ring
  if (p.callActiveTimer > 0) {
    const cColor = p.callElement ? MASTERS[p.callElement].color : '#ff6a26';
    ctx.save();
    ctx.translate(sx, sy - 24);
    ctx.strokeStyle = cColor;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(0, 0, 36 + Math.sin(state.ambientTime * 16) * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sand Shield golden ring
  if (p.sandShield > 0) {
    ctx.save();
    ctx.translate(sx, sy - 24);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Omega charging chakra swirl!
  if (p.chargingKind !== 'none') {
    const ready = p.chargeTime >= p.omegaThreshold;
    const cRatio = Math.min(1, p.chargeTime / Math.max(0.05, p.omegaThreshold));
    ctx.save();
    ctx.translate(sx, sy - 2);
    ctx.scale(1, 0.5);
    ctx.strokeStyle = ready ? '#7df9ff' : '#fde047';
    ctx.lineWidth = ready ? 6 : 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 44 - cRatio * 12, 0, Math.PI * 2 * cRatio);
    ctx.stroke();
    ctx.restore();
    if (ready) {
      ctx.save();
      ctx.fillStyle = '#38bdf8';
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(sx + Math.cos(p.aimAngle) * 24, sy - 24 + Math.sin(p.aimAngle) * 10, 12 + Math.sin(state.ambientTime * 28) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Facing flip based on screen aim direction
  const atkBoon = getSlotBoon(state, 'attack');
  const elemColor = atkBoon ? MASTERS[atkBoon.element].color : p.weapon === 'katana' ? '#57d6ff' : '#ff9b42';

  drawNarutoBody(
    ctx,
    sx,
    sy - bob,
    p.aimAngle,
    moving ? Math.sin(p.walkCycle) * 7 : 0,
    p.weapon,
    p.hurtFlash > 0,
    elemColor,
    false,
    swingT
  );

  // Orbiting Shakuton Fire Orbs / Katana Blades
  if (p.orbitOrbsTimer > 0 && p.orbitOrbsCount > 0) {
    for (let i = 0; i < p.orbitOrbsCount; i++) {
      const a = p.orbitOrbsAngle + (i / p.orbitOrbsCount) * Math.PI * 2;
      const op = worldToScreen(p.x + Math.cos(a) * 78, p.y + Math.sin(a) * 78, 22, state.camX, state.camY, viewW, viewH);
      ctx.save();
      ctx.fillStyle = p.orbitOrbsCount === 3 ? '#ff7a26' : '#7df9ff';
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(op.sx, op.sy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.arc(op.sx - 2, op.sy - 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawNarutoBody(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  aimAngle: number,
  legSwing: number,
  weapon: 'kunai' | 'katana',
  hurt: boolean,
  elemColor: string,
  isClone: boolean,
  swingT: number
) {
  const screenDirX = Math.cos(aimAngle) - Math.sin(aimAngle);
  const flip = screenDirX < 0 ? -1 : 1;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(flip, 1);
  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Legs
  ctx.fillStyle = hurt ? '#ff9494' : '#1b2029';
  ctx.beginPath();
  ctx.roundRect(-10 + legSwing * 0.6, -18, 9, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(1 - legSwing * 0.6, -18, 9, 18, 4);
  ctx.fill();
  ctx.stroke();

  // Sandals
  ctx.fillStyle = '#1e3a5f';
  ctx.fillRect(-10 + legSwing * 0.6, -5, 10, 5);
  ctx.fillRect(1 - legSwing * 0.6, -5, 10, 5);

  // Orange & Black High-Collar Jacket Torso
  ctx.fillStyle = hurt ? '#ffffff' : isClone ? '#f59e0b' : '#f97316';
  ctx.beginPath();
  ctx.roundRect(-14, -44, 28, 28, 7);
  ctx.fill();
  ctx.stroke();

  // Black shoulder yoke + zipper stripe (Shippuden cel-shaded look!)
  ctx.fillStyle = '#18181f';
  ctx.beginPath();
  ctx.roundRect(-14, -45, 28, 12, 5);
  ctx.fill();
  ctx.stroke();
  // Uzumaki crimson emblem flash on side/back
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(-8, -32, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // High collar
  ctx.fillStyle = '#18181f';
  ctx.beginPath();
  ctx.moveTo(-11, -44);
  ctx.lineTo(-14, -52);
  ctx.lineTo(14, -52);
  ctx.lineTo(11, -44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = hurt ? '#ffcccc' : '#f7cca4';
  ctx.beginPath();
  ctx.arc(0, -56, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Blue eye + whisker marks
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(5, -56, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(4, -51);
  ctx.lineTo(9, -51);
  ctx.moveTo(4, -48.5);
  ctx.lineTo(8.5, -49);
  ctx.stroke();

  // Forehead Protector (Konoha headband)
  ctx.lineWidth = 2.6;
  ctx.fillStyle = '#1d3557';
  ctx.fillRect(-13, -64, 26, 7);
  ctx.strokeRect(-13, -64, 26, 7);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-3, -63.5, 13, 6);
  ctx.strokeRect(-3, -63.5, 13, 6);

  // Spiky Golden Blonde Hair!
  ctx.fillStyle = hurt ? '#ffffff' : '#facc15';
  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14, -62);
  ctx.lineTo(-20, -68);
  ctx.lineTo(-11, -72);
  ctx.lineTo(-12, -82);
  ctx.lineTo(-3, -75);
  ctx.lineTo(3, -84);
  ctx.lineTo(8, -74);
  ctx.lineTo(17, -78);
  ctx.lineTo(13, -68);
  ctx.lineTo(19, -63);
  ctx.lineTo(12, -62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm rim highlight on hair
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-8, -74);
  ctx.lineTo(2, -80);
  ctx.lineTo(10, -72);
  ctx.stroke();

  // Held Weapon + Dynamic Swing Pose
  const swingAng = swingT > 0 ? -1.4 + swingT * 2.8 : -0.3;
  ctx.save();
  ctx.translate(10, -34);
  ctx.rotate(swingAng);
  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 2.8;

  if (weapon === 'kunai') {
    // Sleek Twin Kunai with glowing chakra tip
    ctx.fillStyle = elemColor;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(24, 0);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(-5, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Glowing Chakra Katana!
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-10, -3, 12, 6);
    ctx.fillStyle = '#e5b85c';
    ctx.fillRect(1, -7, 4, 14);
    ctx.fillStyle = elemColor;
    ctx.beginPath();
    ctx.moveTo(5, -3.5);
    ctx.lineTo(54, -1.5);
    ctx.lineTo(48, 3.5);
    ctx.lineTo(5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(7, -1);
    ctx.lineTo(47, 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, state: GameState, viewW: number, viewH: number) {
  const { sx, sy } = worldToScreen(e.x, e.y, e.z, state.camX, state.camY, viewW, viewH);
  const screenDirX = Math.cos(e.aimAngle) - Math.sin(e.aimAngle);
  const flip = screenDirX < 0 ? -1 : 1;
  const bob = Math.abs(Math.sin(e.walkCycle)) * 3.5;

  ctx.save();
  ctx.globalAlpha = e.mistAlpha;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, e.radius * 1.1, e.radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(sx, sy - bob);
  ctx.scale(flip * e.scale, e.scale);
  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 3;

  const whiteFlash = e.hitFlash > 0;
  const frozenTint = e.frozenTimer > 0;

  if (e.kind === 'dummy') {
    // Wooden Konoha Training Log (Skelly!)
    ctx.fillStyle = whiteFlash ? '#ffffff' : '#9c6644';
    ctx.beginPath();
    ctx.roundRect(-16, -54, 32, 54, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d4a373';
    ctx.beginPath();
    ctx.ellipse(0, -54, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Painted target bullseye
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -28, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -28, 4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.kind === 'zabuza') {
    // Towering Zabuza Momochi with bandaged lower face & massive Kubikiribocho!
    // Legs
    ctx.fillStyle = whiteFlash ? '#fff' : '#0f172a';
    ctx.fillRect(-13, -24, 10, 24);
    ctx.strokeRect(-13, -24, 10, 24);
    ctx.fillRect(3, -24, 10, 24);
    ctx.strokeRect(3, -24, 10, 24);
    // Torso (sleeveless Mist dark vest)
    ctx.fillStyle = whiteFlash ? '#fff' : frozenTint ? '#67e8f9' : '#1f2937';
    ctx.beginPath();
    ctx.roundRect(-17, -56, 34, 35, 6);
    ctx.fill();
    ctx.stroke();
    // Straps
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -54);
    ctx.lineTo(14, -24);
    ctx.moveTo(14, -54);
    ctx.lineTo(-14, -24);
    ctx.stroke();
    // Head + bandages
    ctx.strokeStyle = '#0d0a12';
    ctx.fillStyle = '#e6c2a0';
    ctx.beginPath();
    ctx.arc(0, -68, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-12, -66, 24, 13);
    ctx.strokeRect(-12, -66, 24, 13);
    // Spiky dark hair
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-14, -72);
    ctx.lineTo(-16, -86);
    ctx.lineTo(-5, -80);
    ctx.lineTo(2, -90);
    ctx.lineTo(10, -80);
    ctx.lineTo(17, -84);
    ctx.lineTo(14, -72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Piercing eyes
    ctx.fillStyle = e.phase >= 2 ? '#2dd4bf' : '#fef08a';
    ctx.fillRect(2, -70, 5, 2.5);
    // MASSIVE KUBIKIRIBOCHO (Executioner's Blade!)
    ctx.save();
    ctx.translate(-8, -42);
    ctx.rotate(e.state === 'windup' ? -1.1 : -0.45);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(74, -14);
    ctx.lineTo(78, 10);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Iconic circular notch
    ctx.fillStyle = '#0b1520';
    ctx.beginPath();
    ctx.arc(54, -2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (e.kind === 'haku') {
    // Graceful white-teal Haori & Mist Hunter Mask
    ctx.fillStyle = whiteFlash ? '#fff' : frozenTint ? '#a5f3fc' : '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(-15, -48);
    ctx.lineTo(15, -48);
    ctx.lineTo(20, 0);
    ctx.lineTo(-20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(-15, -34, 30, 8);
    // Head + mask
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -58, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(-8, -59);
    ctx.lineTo(8, -59);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -64, 12, Math.PI, 0);
    ctx.fill();
  } else if (e.kind === 'demon_bruiser') {
    // Bulky Demon Brothers Heavy with yellow armor silhouette
    ctx.fillStyle = whiteFlash ? '#fff' : frozenTint ? '#67e8f9' : '#3b1d1d';
    ctx.beginPath();
    ctx.roundRect(-22, -52, 44, 48, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.armor > 0 ? '#eab308' : '#57534e';
    ctx.fillRect(-20, -44, 40, 14);
    ctx.strokeRect(-20, -44, 40, 14);
    // Horned iron mask
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -60, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(2, -62, 6, 3);
    // Huge metal claw
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(14, -36, 22, 10);
    ctx.strokeRect(14, -36, 22, 10);
  } else if (e.kind === 'anbu_archer') {
    // Masked Anbu senbon sniper with flowing scarf & senbon bow-arm
    const legSw = Math.sin(e.walkCycle) * 5;
    ctx.fillStyle = whiteFlash ? '#fff' : '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-9 + legSw * 0.5, -17, 7, 17, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(2 - legSw * 0.5, -17, 7, 17, 3);
    ctx.fill();
    ctx.stroke();
    // Tactical slate armor torso
    ctx.fillStyle = whiteFlash ? '#fff' : frozenTint ? '#67e8f9' : '#334155';
    ctx.beginPath();
    ctx.roundRect(-13, -44, 26, 29, 6);
    ctx.fill();
    ctx.stroke();
    // Flowing crimson scarf tail
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-10, -44);
    ctx.lineTo(-28, -36 + Math.sin(state.ambientTime * 8 + e.id) * 4);
    ctx.lineTo(-24, -29 + Math.sin(state.ambientTime * 8 + e.id) * 4);
    ctx.lineTo(-6, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Vest shoulder strap
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-13, -43, 26, 8);
    ctx.strokeRect(-13, -43, 26, 8);
    // Porcelain Anbu Fox Mask
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -55, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Mask cat/fox ears
    ctx.beginPath();
    ctx.moveTo(-9, -63);
    ctx.lineTo(-11, -72);
    ctx.lineTo(-3, -65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9, -63);
    ctx.lineTo(11, -72);
    ctx.lineTo(3, -65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crimson mask markings
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, -57);
    ctx.lineTo(8, -53);
    ctx.moveTo(-6, -54);
    ctx.lineTo(-2, -52);
    ctx.stroke();
    // Ready senbon needles fanned in hand
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, -33);
    ctx.lineTo(28, -37);
    ctx.moveTo(10, -31);
    ctx.lineTo(29, -31);
    ctx.moveTo(10, -29);
    ctx.lineTo(27, -25);
    ctx.stroke();
  } else {
    // Mist Genin / Water Clone with articulated stance, headband tails & katana/kunai
    const isClone = e.kind === 'mist_clone';
    const legSw = Math.sin(e.walkCycle) * 6;
    ctx.fillStyle = whiteFlash ? '#fff' : isClone ? '#0284c7' : '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-9 + legSw * 0.5, -18, 8, 18, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(2 - legSw * 0.5, -18, 8, 18, 3);
    ctx.fill();
    ctx.stroke();
    // Sleeveless Mist Vest
    ctx.fillStyle = whiteFlash ? '#fff' : isClone ? '#38bdf8' : frozenTint ? '#67e8f9' : '#1e3a5f';
    ctx.beginPath();
    ctx.roundRect(-13, -44, 26, 28, 6);
    ctx.fill();
    ctx.stroke();
    // Belt + shoulder sash
    ctx.fillStyle = isClone ? '#bae6fd' : '#334155';
    ctx.fillRect(-13, -24, 26, 6);
    ctx.strokeRect(-13, -24, 26, 6);
    // Flowing mist scarf/headband tail
    ctx.fillStyle = isClone ? '#0ea5e9' : '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-10, -56);
    ctx.lineTo(-28, -50 + Math.sin(state.ambientTime * 9 + e.id) * 4);
    ctx.lineTo(-24, -44 + Math.sin(state.ambientTime * 9 + e.id) * 4);
    ctx.lineTo(-8, -51);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Head + Mist headband + Spiky dark hair
    ctx.fillStyle = isClone ? '#bae6fd' : '#e6c2a0';
    ctx.beginPath();
    ctx.arc(0, -55, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Lower face cloth
    ctx.fillStyle = isClone ? '#0284c7' : '#0f172a';
    ctx.fillRect(-10, -53, 20, 8);
    // Glowing eye slit
    ctx.fillStyle = isClone ? '#e0f2fe' : '#f87171';
    ctx.fillRect(3, -57, 5, 2.5);
    // Metallic headband plate
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-12, -62, 24, 6);
    ctx.strokeRect(-12, -62, 24, 6);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-2, -61.5, 11, 5);
    // Spiky hair
    ctx.fillStyle = isClone ? '#0369a1' : '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-12, -62);
    ctx.lineTo(-14, -71);
    ctx.lineTo(-5, -67);
    ctx.lineTo(1, -74);
    ctx.lineTo(8, -67);
    ctx.lineTo(14, -69);
    ctx.lineTo(12, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Slashed ninja blade
    ctx.save();
    ctx.translate(10, -32);
    ctx.rotate(e.state === 'windup' ? -1.0 : 0.12);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(30, -1);
    ctx.lineTo(26, 3);
    ctx.lineTo(0, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // Enemy HP / Armor mini bar + Status Icons (non-boss)
  if (e.kind !== 'dummy' && !e.isBoss) {
    const bw = e.isMiniBoss ? 68 : 44;
    const bx = sx - bw * 0.5;
    const by = sy - (e.scale * 76 + 14);
    ctx.save();
    ctx.fillStyle = '#0d0a12';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 6);
    if (e.armor > 0 && e.maxArmor > 0) {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(bx, by - 5, bw * Math.max(0, e.armor / e.maxArmor), 4);
    }
    ctx.restore();
  }

  // Status badges above enemy
  const statusList = Object.keys(e.statuses);
  if (statusList.length > 0 || e.lodgedCasts > 0) {
    const icons: Record<string, { ch: string; c: string }> = {
      burn: { ch: '炎', c: '#ff5d2a' },
      jolted: { ch: '雷', c: '#2dd4ff' },
      marked: { ch: '風', c: '#34e89e' },
      soaked: { ch: '水', c: '#3b82f6' },
      weak: { ch: '土', c: '#eab308' },
    };
    const startX = sx - ((statusList.length + (e.lodgedCasts > 0 ? 1 : 0)) * 14) * 0.5 + 7;
    const iy = sy - (e.scale * 76 + 26);
    ctx.save();
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    let idx = 0;
    for (const st of statusList) {
      const info = icons[st];
      if (!info) continue;
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 3;
      ctx.strokeText(info.ch, startX + idx * 14, iy);
      ctx.fillStyle = info.c;
      ctx.fillText(info.ch, startX + idx * 14, iy);
      idx++;
    }
    if (e.lodgedCasts > 0) {
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 3;
      ctx.strokeText(`✦${e.lodgedCasts}`, startX + idx * 14, iy);
      ctx.fillStyle = '#c084fc';
      ctx.fillText(`✦${e.lodgedCasts}`, startX + idx * 14, iy);
    }
    ctx.restore();
  }

  // Training Dummy DPS readout!
  if (e.kind === 'dummy' && e.dummyLastHitTimer > 0) {
    const total = e.dummyDamageWindow.reduce((sum, w) => sum + w.dmg, 0);
    const dps = Math.round(total / 3);
    ctx.save();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0d0a12';
    ctx.strokeText(`DPS: ${dps}`, sx, sy - 86);
    ctx.fillStyle = '#fde047';
    ctx.fillText(`DPS: ${dps}`, sx, sy - 86);
    ctx.restore();
  }
}
