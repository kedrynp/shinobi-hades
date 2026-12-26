import { GameState } from '../core/types';
import { worldToScreen } from '../core/iso';

export function drawGroundEffectsAndTelegraphs(ctx: CanvasRenderingContext2D, state: GameState, viewW: number, viewH: number) {
  const toS = (wx: number, wy: number, wz = 0) => worldToScreen(wx, wy, wz, state.camX, state.camY, viewW, viewH);

  // Hazard Zones (fire trails, lava pools, bind rings, whirlpools, wood roots, ice mirrors)
  for (const h of state.hazards) {
    const p = toS(h.x, h.y, 0);
    const alpha = Math.min(1, h.life / Math.min(0.8, h.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;

    if (h.kind === 'ice_mirror') {
      ctx.fillStyle = 'rgba(165, 243, 252, 0.72)';
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.sx - 20, p.sy - 72);
      ctx.lineTo(p.sx + 20, p.sy - 72);
      ctx.lineTo(p.sx + 16, p.sy + 4);
      ctx.lineTo(p.sx - 16, p.sy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sheen
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.sx - 10, p.sy - 64);
      ctx.lineTo(p.sx + 10, p.sy - 16);
      ctx.stroke();
      // HP mini bar
      if ((h.maxHp ?? 0) > 0) {
        ctx.fillStyle = '#0d0a12';
        ctx.fillRect(p.sx - 18, p.sy - 82, 36, 5);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(p.sx - 17, p.sy - 81, 34 * Math.max(0, (h.hp ?? 0) / (h.maxHp ?? 1)), 3);
      }
    } else {
      ctx.translate(p.sx, p.sy);
      ctx.scale(1, 0.5);
      if (h.kind === 'lava_pool' || h.kind === 'fire_trail' || h.kind === 'amaterasu') {
        ctx.fillStyle = h.kind === 'amaterasu' ? 'rgba(24, 12, 32, 0.78)' : 'rgba(255, 86, 34, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.kind === 'amaterasu' ? '#e84a2a' : '#fde047';
        ctx.lineWidth = 4;
        ctx.stroke();
      } else if (h.kind === 'whirlpool') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, state.ambientTime * 5, state.ambientTime * 5 + Math.PI * 1.6);
        ctx.stroke();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (h.kind === 'wood_roots') {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 6;
        for (let r = 0; r < 6; r++) {
          const a = (r / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * h.radius, Math.sin(a) * h.radius);
          ctx.stroke();
        }
      } else {
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Enemy Telegraphs (crisp readable red/cyan windups!)
  for (const e of state.enemies) {
    const t = e.telegraph;
    if (!t || e.hp <= 0) continue;
    const p = toS(t.x, t.y, 2);
    ctx.save();
    if (t.kind === 'circle') {
      ctx.translate(p.sx, p.sy);
      ctx.scale(1, 0.5);
      ctx.fillStyle = `${t.color}33`;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `${t.color}66`;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius * t.progress, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (t.kind === 'cone') {
      const tip = toS(t.x + Math.cos(t.angle) * t.radius, t.y + Math.sin(t.angle) * t.radius, 2);
      const l = toS(t.x + Math.cos(t.angle - t.width * 0.5) * t.radius, t.y + Math.sin(t.angle - t.width * 0.5) * t.radius, 2);
      const r = toS(t.x + Math.cos(t.angle + t.width * 0.5) * t.radius, t.y + Math.sin(t.angle + t.width * 0.5) * t.radius, 2);
      ctx.fillStyle = `${t.color}${Math.round((0.18 + t.progress * 0.35) * 255).toString(16).padStart(2, '0')}`;
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy);
      ctx.lineTo(l.sx, l.sy);
      ctx.quadraticCurveTo(tip.sx, tip.sy, r.sx, r.sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (t.kind === 'line') {
      const end = toS(t.x + Math.cos(t.angle) * t.length, t.y + Math.sin(t.angle) * t.length, 2);
      ctx.strokeStyle = `${t.color}55`;
      ctx.lineWidth = Math.max(8, t.width * 0.7);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy);
      ctx.lineTo(end.sx, end.sy);
      ctx.stroke();
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 3 + t.progress * 4;
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy);
      ctx.lineTo(end.sx, end.sy);
      ctx.stroke();
    }
    ctx.restore();

    if (t.label) {
      ctx.save();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0d0a12';
      ctx.strokeText(t.label, p.sx, p.sy - 96);
      ctx.fillStyle = t.color;
      ctx.fillText(t.label, p.sx, p.sy - 96);
      ctx.restore();
    }
  }
}

export function drawProjectilesAndSlashes(ctx: CanvasRenderingContext2D, state: GameState, viewW: number, viewH: number) {
  const toS = (wx: number, wy: number, wz = 0) => worldToScreen(wx, wy, wz, state.camX, state.camY, viewW, viewH);

  // Slash smear arcs & Rasengan bursts
  for (const s of state.slashes) {
    const t = s.life / s.maxLife;
    const p = toS(s.x, s.y, s.z);
    ctx.save();
    ctx.globalAlpha = Math.max(0, t);
    ctx.translate(p.sx, p.sy);

    if (s.kind === 'arc' || s.kind === 'thrust') {
      const screenAng = Math.atan2(Math.sin(s.angle) + Math.cos(s.angle), (Math.cos(s.angle) - Math.sin(s.angle)) * 2);
      ctx.scale(1, 0.56);
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 26 * t + 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.85, screenAng - s.arc * 0.55, screenAng + s.arc * 0.55);
      ctx.stroke();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 18 * t + 4;
      ctx.stroke();
      ctx.strokeStyle = s.coreColor;
      ctx.lineWidth = 7 * t + 2;
      ctx.stroke();
    } else if (s.kind === 'rasengan') {
      const rad = s.radius * (0.45 + (1 - t) * 0.65);
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, rad);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, s.color);
      g.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.65, state.ambientTime * 18, state.ambientTime * 18 + Math.PI * 1.4);
      ctx.stroke();
    } else {
      ctx.scale(1, 0.5);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 14 * t + 3;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.35 + (1 - t) * 0.65), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = s.coreColor;
      ctx.lineWidth = 4 * t;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Projectiles
  for (const pr of state.projectiles) {
    const p = toS(pr.x, pr.y, pr.z);
    ctx.save();
    ctx.translate(p.sx, p.sy);
    if (pr.kind === 'fuma' || pr.kind === 'fuma_omega' || pr.kind === 'enemy_shuriken') {
      ctx.rotate(pr.rotation);
      const sz = pr.radius;
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 2.5;
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(sz, -1);
        ctx.lineTo(sz * 0.4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = pr.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'rasenshuriken') {
      ctx.rotate(pr.rotation);
      ctx.fillStyle = 'rgba(52, 232, 158, 0.5)';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.ellipse(pr.radius * 0.48, 0, pr.radius * 0.46, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (pr.kind === 'katana_wave' || pr.kind === 'enemy_water_dragon') {
      ctx.rotate(Math.atan2(pr.vy + pr.vx * 0.5, pr.vx - pr.vy));
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(-8, 0, pr.radius * 0.85, -0.9, 0.9);
      ctx.stroke();
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = pr.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (pr.kind === 'black_laser') {
      ctx.rotate(Math.atan2(pr.vy + pr.vx * 0.5, pr.vx - pr.vy));
      ctx.fillStyle = pr.accent;
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 3;
      ctx.fillRect(-18, -4, 36, 8);
      ctx.strokeRect(-18, -4, 36, 8);
    } else if (pr.kind === 'enemy_senbon' || pr.kind === 'enemy_ice_senbon' || pr.kind === 'wind_arrow') {
      ctx.rotate(Math.atan2(pr.vy + pr.vx * 0.5, pr.vx - pr.vy));
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -4);
      ctx.lineTo(-10, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Cast seal / Rasengan / orb
      ctx.fillStyle = pr.color;
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pr.accent;
      ctx.beginPath();
      ctx.arc(-2, -2, pr.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Lightning bolts
  for (const b of state.bolts) {
    if (b.points.length < 2) continue;
    const t = b.life / b.maxLife;
    ctx.save();
    ctx.globalAlpha = t;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = b.width + 4;
    ctx.beginPath();
    b.points.forEach((pt, idx) => {
      const s = toS(pt.x, pt.y, pt.z);
      if (idx === 0) ctx.moveTo(s.sx, s.sy);
      else ctx.lineTo(s.sx, s.sy);
    });
    ctx.stroke();
    ctx.strokeStyle = b.color;
    ctx.lineWidth = b.width;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, b.width * 0.4);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawParticlesAndText(ctx: CanvasRenderingContext2D, state: GameState, viewW: number, viewH: number) {
  const toS = (wx: number, wy: number, wz = 0) => worldToScreen(wx, wy, wz, state.camX, state.camY, viewW, viewH);

  for (const pt of state.particles) {
    const p = toS(pt.x, pt.y, pt.z);
    const t = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = t * pt.alpha;
    if (pt.kind === 'log') {
      ctx.translate(p.sx, p.sy);
      ctx.rotate(pt.angle ?? 0);
      ctx.fillStyle = '#9c6644';
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-10, -6, 20, 12);
      ctx.strokeRect(-10, -6, 20, 12);
    } else if (pt.kind === 'shard') {
      ctx.translate(p.sx, p.sy);
      ctx.rotate(pt.angle ?? 0);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(0, -pt.size);
      ctx.lineTo(pt.size * 0.6, pt.size);
      ctx.lineTo(-pt.size * 0.6, pt.size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, pt.size * (pt.kind === 'smoke' ? 1.5 - t * 0.5 : t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Hidden Mist overlay (Zabuza Phase 2 & 3!)
  if (state.roomMistIntensity > 0.02) {
    ctx.save();
    const g = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, 90, viewW * 0.5, viewH * 0.5, viewW * 0.72);
    g.addColorStop(0, `rgba(18, 46, 58, ${state.roomMistIntensity * 0.15})`);
    g.addColorStop(1, `rgba(12, 34, 44, ${state.roomMistIntensity * 0.92})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // Crisp outlined Floating Combat Numbers
  for (const ft of state.floatingTexts) {
    const p = toS(ft.x, ft.y, ft.z);
    const t = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.4);
    const fontSize = Math.round((ft.isCrit ? 19 : ft.isStatus ? 14 : 15) * ft.scale);
    ctx.font = `900 ${fontSize}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0d0a12';
    ctx.strokeText(ft.text, p.sx, p.sy);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, p.sx, p.sy);
    ctx.restore();
  }
}
