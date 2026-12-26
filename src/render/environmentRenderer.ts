import { DoorOption, Destructible, GameState, HubStation, Pickup } from '../core/types';
import { worldToScreen } from '../core/iso';
import { MASTERS } from '../data/portraits';

const PALETTES = {
  konoha: {
    skyTop: '#241816',
    skyBot: '#3d241b',
    cliff: '#1c1312',
    tileA: '#3e322a',
    tileB: '#352a23',
    edge: '#7c5c40',
    glow: 'rgba(245, 158, 11, 0.22)',
  },
  forest: {
    skyTop: '#0d1a1a',
    skyBot: '#132826',
    cliff: '#0c1614',
    tileA: '#24342d',
    tileB: '#1e2c26',
    edge: '#476857',
    glow: 'rgba(52, 232, 158, 0.14)',
  },
  mist: {
    skyTop: '#0b1520',
    skyBot: '#132638',
    cliff: '#0a121b',
    tileA: '#223240',
    tileB: '#1b2935',
    edge: '#466a85',
    glow: 'rgba(56, 189, 248, 0.16)',
  },
  bridge: {
    skyTop: '#07111a',
    skyBot: '#0e2230',
    cliff: '#060c14',
    tileA: '#2c363f',
    tileB: '#252e36',
    edge: '#567085',
    glow: 'rgba(45, 212, 191, 0.20)',
  },
  shop: {
    skyTop: '#1f1612',
    skyBot: '#362116',
    cliff: '#19100e',
    tileA: '#433227',
    tileB: '#392a20',
    edge: '#a87443',
    glow: 'rgba(251, 146, 60, 0.24)',
  },
};

export function drawBackdrop(ctx: CanvasRenderingContext2D, state: GameState, viewW: number, viewH: number) {
  const pal = PALETTES[state.arena.theme];
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Subtle atmospheric radial spotlight
  const rad = ctx.createRadialGradient(viewW * 0.5, viewH * 0.45, 40, viewW * 0.5, viewH * 0.45, viewW * 0.65);
  rad.addColorStop(0, pal.glow);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Distant river gorge ripples on Land of Waves bridge / mist themes
  if (state.arena.theme === 'bridge' || state.arena.theme === 'mist') {
    ctx.save();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.08)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y = ((i * 68 + state.ambientTime * 18) % (viewH + 100)) - 50;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(viewW * 0.3, y - 14, viewW * 0.7, y + 14, viewW, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawArenaFloor(ctx: CanvasRenderingContext2D, state: GameState, viewW: number, viewH: number) {
  const { halfW, halfH, theme } = state.arena;
  const pal = PALETTES[theme];
  const toS = (wx: number, wy: number, wz = 0) => worldToScreen(wx, wy, wz, state.camX, state.camY, viewW, viewH);

  // Octagonal bevel corners matching clampToArena
  const bevel = (halfW + halfH) * 0.86;
  const cx = Math.max(0, halfW + halfH - bevel);
  const corners = [
    { x: -halfW + cx * 0.5, y: -halfH },
    { x: halfW - cx * 0.5, y: -halfH },
    { x: halfW, y: -halfH + cx * 0.5 },
    { x: halfW, y: halfH - cx * 0.5 },
    { x: halfW - cx * 0.5, y: halfH },
    { x: -halfW + cx * 0.5, y: halfH },
    { x: -halfW, y: halfH - cx * 0.5 },
    { x: -halfW, y: -halfH + cx * 0.5 },
  ];

  // Drop cliffside skirt for 2.5D depth
  const depth = 64;
  ctx.save();
  ctx.fillStyle = pal.cliff;
  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const s0 = toS(corners[0].x, corners[0].y, 0);
  ctx.moveTo(s0.sx, s0.sy);
  for (let i = 1; i < corners.length; i++) {
    const p = toS(corners[i].x, corners[i].y, 0);
    ctx.lineTo(p.sx, p.sy);
  }
  ctx.closePath();
  ctx.save();
  ctx.translate(0, depth);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Connect side drop-off faces
  for (let i = 2; i <= 6; i++) {
    const a = toS(corners[i].x, corners[i].y, 0);
    const b = toS(corners[(i + 1) % corners.length].x, corners[(i + 1) % corners.length].y, 0);
    ctx.fillStyle = i === 3 || i === 4 ? '#13161b' : '#0f1216';
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.lineTo(b.sx, b.sy + depth);
    ctx.lineTo(a.sx, a.sy + depth);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main clipped platform
  ctx.beginPath();
  ctx.moveTo(s0.sx, s0.sy);
  for (let i = 1; i < corners.length; i++) {
    const p = toS(corners[i].x, corners[i].y, 0);
    ctx.lineTo(p.sx, p.sy);
  }
  ctx.closePath();
  ctx.fillStyle = pal.tileB;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Isometric checkerboard stone/wood tiles
  const step = 64;
  for (let wx = -halfW - step; wx <= halfW + step; wx += step) {
    for (let wy = -halfH - step; wy <= halfH + step; wy += step) {
      const ix = Math.floor(wx / step);
      const iy = Math.floor(wy / step);
      const isAlt = (ix + iy) % 2 === 0;
      const p1 = toS(wx, wy, 0);
      const p2 = toS(wx + step, wy, 0);
      const p3 = toS(wx + step, wy + step, 0);
      const p4 = toS(wx, wy + step, 0);
      ctx.fillStyle = isAlt ? pal.tileA : pal.tileB;
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.lineTo(p3.sx, p3.sy);
      ctx.lineTo(p4.sx, p4.sy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(13, 10, 18, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // Center arena emblem (Konoha spiral or Mist crest!)
  const center = toS(0, 0, 0);
  ctx.save();
  ctx.translate(center.sx, center.sy);
  ctx.scale(1, 0.5);
  ctx.strokeStyle = theme === 'konoha' ? 'rgba(229, 184, 92, 0.25)' : theme === 'bridge' ? 'rgba(45, 212, 191, 0.22)' : 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.stroke();
  if (theme === 'konoha') {
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4.5; a += 0.2) {
      const r = a * 4.8;
      if (a === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore(); // unclip

  // Crisp gold/stone rim border
  ctx.strokeStyle = pal.edge;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s0.sx, s0.sy);
  for (let i = 1; i < corners.length; i++) {
    const p = toS(corners[i].x, corners[i].y, 0);
    ctx.lineTo(p.sx, p.sy);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export function drawHubStation(ctx: CanvasRenderingContext2D, st: HubStation, state: GameState, viewW: number, viewH: number) {
  const { sx, sy } = worldToScreen(st.x, st.y, 0, state.camX, state.camY, viewW, viewH);
  const bob = Math.sin(state.ambientTime * 3 + st.x) * 4;
  ctx.save();

  // Floor ring glow
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, 0.5);
  ctx.strokeStyle = st.color;
  ctx.globalAlpha = 0.6 + Math.sin(state.ambientTime * 4) * 0.2;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, st.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (st.id === 'weapon_rack') {
    // Wooden stand with Kunai + Katana silhouette
    ctx.fillStyle = '#5a3a22';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 3;
    ctx.fillRect(sx - 28, sy - 46, 56, 46);
    ctx.strokeRect(sx - 28, sy - 46, 56, 46);
    // Katana silhouette
    ctx.strokeStyle = '#57d6ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx - 22, sy - 38);
    ctx.lineTo(sx + 22, sy - 18);
    ctx.stroke();
    // Fuma shuriken
    ctx.strokeStyle = '#ff9b42';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy - 58 + bob);
    ctx.lineTo(sx + 10, sy - 42 + bob);
    ctx.moveTo(sx + 10, sy - 58 + bob);
    ctx.lineTo(sx - 10, sy - 42 + bob);
    ctx.stroke();
  } else if (st.id === 'chakra_web') {
    // Glowing blue Chakra crystal obelisk
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 86 + bob);
    ctx.lineTo(sx + 22, sy - 36 + bob);
    ctx.lineTo(sx, sy + bob);
    ctx.lineTo(sx - 22, sy - 36 + bob);
    ctx.closePath();
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 76 + bob);
    ctx.lineTo(sx + 8, sy - 40 + bob);
    ctx.lineTo(sx - 4, sy - 18 + bob);
    ctx.closePath();
    ctx.fill();
  } else if (st.id === 'gate') {
    // Grand Crimson Torii Gate to Land of Waves!
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 3.5;
    // Pillars
    ctx.fillRect(sx - 42, sy - 98, 14, 98);
    ctx.strokeRect(sx - 42, sy - 98, 14, 98);
    ctx.fillRect(sx + 28, sy - 98, 14, 98);
    ctx.strokeRect(sx + 28, sy - 98, 14, 98);
    // Crossbeams
    ctx.fillRect(sx - 60, sy - 104, 120, 14);
    ctx.strokeRect(sx - 60, sy - 104, 120, 14);
    ctx.fillRect(sx - 50, sy - 78, 100, 10);
    ctx.strokeRect(sx - 50, sy - 78, 100, 10);
    // Shimmer portal inside
    const pg = ctx.createRadialGradient(sx, sy - 42, 4, sx, sy - 42, 44);
    pg.addColorStop(0, 'rgba(251, 146, 60, 0.72)');
    pg.addColorStop(1, 'rgba(185, 28, 28, 0.05)');
    ctx.fillStyle = pg;
    ctx.fillRect(sx - 28, sy - 70, 56, 70);
  }

  // Floating label badge
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0d0a12';
  ctx.strokeText(st.label, sx, sy - 114 + bob * 0.5);
  ctx.fillStyle = '#f8f0dc';
  ctx.fillText(st.label, sx, sy - 114 + bob * 0.5);
  ctx.restore();
}

export function drawDestructible(ctx: CanvasRenderingContext2D, d: Destructible, state: GameState, viewW: number, viewH: number) {
  if (d.hp <= 0) return;
  const { sx, sy } = worldToScreen(d.x, d.y, 0, state.camX, state.camY, viewW, viewH);
  ctx.save();

  // Contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, d.radius * 1.1, d.radius * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 3;

  if (d.kind === 'pillar') {
    ctx.fillStyle = d.hitFlash > 0 ? '#ffffff' : '#4a5568';
    ctx.fillRect(sx - d.radius * 0.75, sy - d.height, d.radius * 1.5, d.height);
    ctx.strokeRect(sx - d.radius * 0.75, sy - d.height, d.radius * 1.5, d.height);
    // Light rim
    ctx.fillStyle = '#64748b';
    ctx.fillRect(sx - d.radius * 0.75, sy - d.height, d.radius * 0.55, d.height);
    // Top cap
    ctx.fillStyle = '#718096';
    ctx.beginPath();
    ctx.ellipse(sx, sy - d.height, d.radius * 0.75, d.radius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (d.kind === 'barrel') {
    // Explosive red paper-tag barrel!
    ctx.fillStyle = d.hitFlash > 0 ? '#ffffff' : '#991b1b';
    ctx.beginPath();
    ctx.roundRect(sx - 18, sy - 38, 36, 38, 6);
    ctx.fill();
    ctx.stroke();
    // Gold bands
    ctx.fillStyle = '#e5b85c';
    ctx.fillRect(sx - 18, sy - 30, 36, 5);
    ctx.fillRect(sx - 18, sy - 14, 36, 5);
    // Paper bomb tag
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(sx - 6, sy - 27, 12, 16);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx - 6, sy - 27, 12, 16);
  } else if (d.kind === 'lantern') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx - 6, sy - d.height, 12, d.height);
    ctx.strokeRect(sx - 6, sy - d.height, 12, d.height);
    const flicker = 0.8 + Math.sin(state.ambientTime * 9 + d.x) * 0.18;
    const g = ctx.createRadialGradient(sx, sy - d.height - 6, 4, sx, sy - d.height - 6, 42 * flicker);
    g.addColorStop(0, 'rgba(255, 198, 92, 0.85)');
    g.addColorStop(1, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy - d.height - 6, 42 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx - 10, sy - d.height - 14, 20, 18);
    ctx.strokeRect(sx - 10, sy - d.height - 14, 20, 18);
  }

  ctx.restore();
}

export function drawDoor(ctx: CanvasRenderingContext2D, d: DoorOption, state: GameState, viewW: number, viewH: number) {
  const { sx, sy } = worldToScreen(d.x, d.y, 0, state.camX, state.camY, viewW, viewH);
  const color = d.element ? MASTERS[d.element].color : d.rewardType === 'scroll' ? '#f59e0b' : d.rewardType === 'shop' ? '#fb923c' : d.rewardType === 'heart' ? '#ef4444' : d.rewardType === 'crystal' ? '#38bdf8' : '#e5b85c';
  const symbol = d.element ? MASTERS[d.element].symbol : d.rewardType === 'scroll' ? '巻' : d.rewardType === 'shop' ? '麺' : d.rewardType === 'heart' ? '♥' : d.rewardType === 'ryo' ? '両' : d.rewardType === 'crystal' ? '晶' : '⬆';
  const bob = Math.sin(state.ambientTime * 3.5 + d.id) * 5;

  ctx.save();
  // Glow ring
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1, 0.5);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Torii archway
  ctx.fillStyle = d.nextRoomType === 'boss' ? '#7f1d1d' : '#1e293b';
  ctx.strokeStyle = '#0d0a12';
  ctx.lineWidth = 3;
  ctx.fillRect(sx - 30, sy - 76, 10, 76);
  ctx.strokeRect(sx - 30, sy - 76, 10, 76);
  ctx.fillRect(sx + 20, sy - 76, 10, 76);
  ctx.strokeRect(sx + 20, sy - 76, 10, 76);
  ctx.fillStyle = color;
  ctx.fillRect(sx - 40, sy - 82, 80, 12);
  ctx.strokeRect(sx - 40, sy - 82, 80, 12);

  // Floating reward emblem medallion
  ctx.fillStyle = '#0d0a12';
  ctx.beginPath();
  ctx.arc(sx, sy - 44 + bob, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff9ed';
  ctx.fillText(symbol, sx, sy - 43 + bob);

  // Text label
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0d0a12';
  ctx.strokeText(d.label, sx, sy - 98);
  ctx.fillStyle = '#f8f0dc';
  ctx.fillText(d.label, sx, sy - 98);
  ctx.font = '11px system-ui, sans-serif';
  ctx.strokeText(d.subLabel, sx, sy - 114);
  ctx.fillStyle = color;
  ctx.fillText(d.subLabel, sx, sy - 114);

  ctx.restore();
}

export function drawPickup(ctx: CanvasRenderingContext2D, pk: Pickup, state: GameState, viewW: number, viewH: number) {
  const bob = Math.sin(pk.bobOffset) * 5;
  const { sx, sy } = worldToScreen(pk.x, pk.y, pk.z + bob, state.camX, state.camY, viewW, viewH);
  const sh = worldToScreen(pk.x, pk.y, 0, state.camX, state.camY, viewW, viewH);

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(sh.sx, sh.sy + 2, pk.kind === 'room_reward' ? 24 : 9, pk.kind === 'room_reward' ? 12 : 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (pk.kind === 'room_reward') {
    const color = pk.element ? MASTERS[pk.element].color : pk.rewardType === 'scroll' ? '#f59e0b' : pk.rewardType === 'shop' ? '#fb923c' : pk.rewardType === 'heart' ? '#ef4444' : '#5ef2c8';
    const symbol = pk.element ? MASTERS[pk.element].symbol : pk.rewardType === 'scroll' ? '巻' : pk.rewardType === 'shop' ? '🍜' : pk.rewardType === 'heart' ? '♥' : pk.rewardType === 'ryo' ? '両' : pk.rewardType === 'crystal' ? '晶' : '⬆';

    const g = ctx.createRadialGradient(sx, sy, 6, sx, sy, 52);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0d0a12';
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff9ed';
    ctx.fillText(symbol, sx, sy + 1);
  } else if (pk.kind === 'cast_seal') {
    ctx.fillStyle = '#c084fc';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pk.kind === 'ryo') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pk.kind === 'crystal') {
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 10);
    ctx.lineTo(sx + 7, sy);
    ctx.lineTo(sx, sy + 10);
    ctx.lineTo(sx - 7, sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (pk.kind === 'hp_dumpling') {
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
