import { Enemy, EnemyKind, GameState } from '../core/types';
import { angleDiff, clampToArena, dist, resolveSolidCollisions } from '../core/iso';
import {
  addShake,
  damagePlayer,
  showToast,
  spawnLightningBolt,
  spawnParticles,
} from './combatSystem';
import { sound } from '../audio/soundEngine';

export function createEnemy(state: GameState, kind: EnemyKind, x: number, y: number): Enemy {
  const c = clampToArena(x, y, 26, state.arena);
  const scaleMult = 1 + Math.max(0, state.roomIndex - 1) * 0.08;

  const base: Enemy = {
    id: state.nextId++,
    kind,
    name: 'Düşman',
    x: c.x,
    y: c.y,
    z: 0,
    vx: 0,
    vy: 0,
    radius: 20,
    hp: 90,
    maxHp: 90,
    armor: 0,
    maxArmor: 0,
    speed: 135,
    damage: 12,
    facingX: 0,
    facingY: 1,
    aimAngle: 0,
    walkCycle: Math.random() * 6,
    isBoss: false,
    isMiniBoss: false,
    phase: 1,
    phaseInvulnTimer: 0,
    triggeredPhase2: false,
    triggeredPhase3: false,
    state: 'chase',
    stateTimer: 0.4 + Math.random() * 0.4,
    attackPattern: 0,
    telegraph: null,
    attackCooldown: 0.8 + Math.random() * 0.7,
    statuses: {},
    lodgedCasts: 0,
    frozenTimer: 0,
    snaredTimer: 0,
    hitFlash: 0,
    scale: 1,
    comboKnockbackVx: 0,
    comboKnockbackVy: 0,
    wallSlamCooldown: 0,
    dummyDamageWindow: [],
    dummyLastHitTimer: 0,
    mirrorIndex: -1,
    dashTargetX: 0,
    dashTargetY: 0,
    mistAlpha: 1,
  };

  if (kind === 'dummy') {
    base.name = 'Eğitim Kütüğü';
    base.hp = 99999;
    base.maxHp = 99999;
    base.speed = 0;
    base.radius = 24;
  } else if (kind === 'mist_genin') {
    base.name = 'Sis Genin';
    base.hp = Math.round(92 * scaleMult);
    base.maxHp = base.hp;
    base.speed = 152;
    base.damage = 12;
  } else if (kind === 'anbu_archer') {
    base.name = 'Anbu Senboncu';
    base.hp = Math.round(78 * scaleMult);
    base.maxHp = base.hp;
    base.speed = 110;
    base.damage = 14;
  } else if (kind === 'demon_bruiser') {
    base.name = 'İblis Kardeşler';
    base.hp = Math.round(165 * scaleMult);
    base.maxHp = base.hp;
    base.armor = Math.round(100 * scaleMult);
    base.maxArmor = base.armor;
    base.speed = 96;
    base.damage = 22;
    base.radius = 28;
    base.scale = 1.26;
  } else if (kind === 'mist_clone') {
    base.name = 'Su Klonu';
    base.hp = 68;
    base.maxHp = 68;
    base.speed = 148;
    base.damage = 14;
    base.mistAlpha = 0.82;
  } else if (kind === 'haku') {
    base.name = 'Haku — Buz Aynaları';
    base.hp = 920;
    base.maxHp = 920;
    base.armor = 180;
    base.maxArmor = 180;
    base.speed = 160;
    base.damage = 16;
    base.radius = 24;
    base.scale = 1.1;
    base.isMiniBoss = true;
    base.attackCooldown = 1.0;
    spawnHakuMirrors(state);
    showToast(state, 'system', 'Haku', 'Buz Kristali Aynalarından kaçamazsın... Özür dilerim.', '#67e8f9', 3.4);
  } else if (kind === 'zabuza') {
    base.name = 'Zabuza Momochi — Sis Şeytanı';
    base.hp = 2350;
    base.maxHp = 2350;
    base.armor = 0;
    base.maxArmor = 0;
    base.speed = 152;
    base.damage = 22;
    base.radius = 30;
    base.scale = 1.38;
    base.isBoss = true;
    base.attackCooldown = 1.1;
    sound.playBossRoar();
    showToast(state, 'zabuza', 'Zabuza Momochi', 'Köprüden geçmek istiyorsan önce Kubikiribocho\'mu tatmalısın!', '#2dd4bf', 3.8);
  }
  return base;
}

export function spawnHakuMirrors(state: GameState) {
  state.hazards = state.hazards.filter((h) => h.kind !== 'ice_mirror');
  const distR = 230;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.25 + (i / 4) * Math.PI * 2;
    state.hazards.push({
      id: state.nextId++,
      kind: 'ice_mirror',
      x: Math.cos(a) * distR,
      y: Math.sin(a) * distR,
      radius: 30,
      life: 999,
      maxLife: 999,
      tickTimer: 999,
      damage: 0,
      color: '#67e8f9',
      owner: 'enemy',
      hp: 115,
      maxHp: 115,
    });
  }
}

export function updateEnemies(state: GameState, dt: number) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.hp <= 0 || e.kind === 'dummy') continue;
    e.phaseInvulnTimer = Math.max(0, e.phaseInvulnTimer - dt);
    e.attackCooldown = Math.max(0, e.attackCooldown - dt);

    if (e.frozenTimer > 0) {
      e.telegraph = null;
      continue;
    }

    const toPlayerAngle = Math.atan2(p.y - e.y, p.x - e.x);
    const dToP = dist(e.x, e.y, p.x, p.y);
    e.aimAngle = toPlayerAngle;
    e.facingX = Math.cos(toPlayerAngle);
    e.facingY = Math.sin(toPlayerAngle);

    if (e.state === 'stagger') {
      e.stateTimer -= dt;
      e.telegraph = null;
      if (e.stateTimer <= 0) {
        e.state = 'chase';
        e.attackCooldown = 0.5;
      }
      continue;
    }

    if (e.state === 'recover') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        e.state = 'chase';
      }
      continue;
    }

    // Slow from Soaked status
    const slowMult = e.statuses.soaked ? 0.7 : 1.0;
    const canMove = e.snaredTimer <= 0;

    if (e.kind === 'mist_genin' || e.kind === 'mist_clone') {
      updateMeleeEnemy(state, e, dToP, toPlayerAngle, dt, slowMult, canMove);
    } else if (e.kind === 'anbu_archer') {
      updateArcherEnemy(state, e, dToP, toPlayerAngle, dt, slowMult, canMove);
    } else if (e.kind === 'demon_bruiser') {
      updateBruiserEnemy(state, e, dToP, toPlayerAngle, dt, slowMult, canMove);
    } else if (e.kind === 'haku') {
      updateHaku(state, e, toPlayerAngle, dt);
    } else if (e.kind === 'zabuza') {
      updateZabuza(state, e, dToP, toPlayerAngle, dt, slowMult);
    }
  }
}

function triggerJoltedOnAttack(state: GameState, e: Enemy) {
  if (e.statuses.jolted) {
    spawnLightningBolt(state, e.x, e.y, 180, e.x, e.y, 12, '#7df9ff', 4);
    sound.playElement('raiton');
    e.hp = Math.max(1, e.hp - e.statuses.jolted.sourcePower);
    delete e.statuses.jolted;
  }
}

function updateMeleeEnemy(
  state: GameState,
  e: Enemy,
  dToP: number,
  ang: number,
  dt: number,
  slowMult: number,
  canMove: boolean
) {
  const p = state.player;
  if (e.state === 'chase') {
    if (dToP > 76 && canMove) {
      e.x += Math.cos(ang) * e.speed * slowMult * dt;
      e.y += Math.sin(ang) * e.speed * slowMult * dt;
      e.walkCycle += dt * 10;
      const cl = clampToArena(e.x, e.y, e.radius, state.arena);
      const col = resolveSolidCollisions(cl.x, cl.y, e.radius, state.destructibles);
      e.x = col.x;
      e.y = col.y;
    } else if (e.attackCooldown <= 0 && dToP <= 105) {
      e.state = 'windup';
      e.stateTimer = 0.56;
      e.telegraph = {
        kind: 'cone',
        x: e.x,
        y: e.y,
        angle: ang,
        radius: 96,
        length: 96,
        width: 1.5,
        progress: 0,
        duration: 0.56,
        damage: e.damage,
        color: '#ef4444',
      };
      triggerJoltedOnAttack(state, e);
    }
  } else if (e.state === 'windup' && e.telegraph) {
    e.stateTimer -= dt;
    e.telegraph.progress = Math.min(1, 1 - e.stateTimer / e.telegraph.duration);
    if (e.stateTimer <= 0) {
      const t = e.telegraph;
      // Lunge and slash
      const next = clampToArena(e.x + Math.cos(t.angle) * 28, e.y + Math.sin(t.angle) * 28, e.radius, state.arena);
      e.x = next.x;
      e.y = next.y;
      state.slashes.push({ x: e.x, y: e.y, z: 20, angle: t.angle, arc: t.width, radius: t.radius, life: 0.18, maxLife: 0.18, color: '#ef4444', coreColor: '#fecaca', kind: 'arc' });
      sound.playSlash(false);
      if (dist(e.x, e.y, p.x, p.y) <= t.radius + p.radius && Math.abs(angleDiff(t.angle, Math.atan2(p.y - e.y, p.x - e.x))) <= t.width * 0.65) {
        damagePlayer(state, t.damage, e.x, e.y);
      }
      e.telegraph = null;
      e.state = 'recover';
      e.stateTimer = 0.48;
      e.attackCooldown = 1.05;
    }
  }
}

function updateArcherEnemy(
  state: GameState,
  e: Enemy,
  dToP: number,
  ang: number,
  dt: number,
  slowMult: number,
  canMove: boolean
) {
  const p = state.player;
  if (e.state === 'chase') {
    if (canMove) {
      if (dToP < 180) {
        e.x -= Math.cos(ang) * e.speed * 0.8 * slowMult * dt;
        e.y -= Math.sin(ang) * e.speed * 0.8 * slowMult * dt;
        e.walkCycle += dt * 8;
      } else if (dToP > 360) {
        e.x += Math.cos(ang) * e.speed * slowMult * dt;
        e.y += Math.sin(ang) * e.speed * slowMult * dt;
        e.walkCycle += dt * 8;
      }
      const cl = clampToArena(e.x, e.y, e.radius, state.arena);
      const col = resolveSolidCollisions(cl.x, cl.y, e.radius, state.destructibles);
      e.x = col.x;
      e.y = col.y;
    }
    if (e.attackCooldown <= 0) {
      e.state = 'windup';
      e.stateTimer = 0.72;
      e.telegraph = {
        kind: 'line',
        x: e.x,
        y: e.y,
        angle: ang,
        radius: 10,
        length: 440,
        width: 14,
        progress: 0,
        duration: 0.72,
        damage: e.damage,
        color: '#f43f5e',
      };
      triggerJoltedOnAttack(state, e);
    }
  } else if (e.state === 'windup' && e.telegraph) {
    e.stateTimer -= dt;
    e.telegraph.progress = Math.min(1, 1 - e.stateTimer / e.telegraph.duration);
    if (e.stateTimer > 0.22) {
      e.telegraph.angle = Math.atan2(p.y - e.y, p.x - e.x);
    }
    if (e.stateTimer <= 0) {
      const a = e.telegraph.angle;
      sound.playKunaiThrow();
      for (let i = -1; i <= 1; i++) {
        const sa = a + i * 0.14;
        state.projectiles.push({
          id: state.nextId++,
          owner: 'enemy',
          kind: 'enemy_senbon',
          x: e.x + Math.cos(sa) * 18,
          y: e.y + Math.sin(sa) * 18,
          z: 22,
          vx: Math.cos(sa) * 340,
          vy: Math.sin(sa) * 340,
          radius: 9,
          damage: e.damage,
          color: '#fb7185',
          accent: '#fff1f2',
          life: 1.8,
          maxLife: 1.8,
          pierce: 0,
          hitIds: new Set(),
          rotation: sa,
        });
      }
      e.telegraph = null;
      e.state = 'recover';
      e.stateTimer = 0.65;
      e.attackCooldown = 1.65;
    }
  }
}

function updateBruiserEnemy(
  state: GameState,
  e: Enemy,
  dToP: number,
  ang: number,
  dt: number,
  slowMult: number,
  canMove: boolean
) {
  const p = state.player;
  if (e.state === 'chase') {
    if (dToP > 102 && canMove) {
      e.x += Math.cos(ang) * e.speed * slowMult * dt;
      e.y += Math.sin(ang) * e.speed * slowMult * dt;
      e.walkCycle += dt * 7;
      const cl = clampToArena(e.x, e.y, e.radius, state.arena);
      const col = resolveSolidCollisions(cl.x, cl.y, e.radius, state.destructibles);
      e.x = col.x;
      e.y = col.y;
    } else if (e.attackCooldown <= 0 && dToP <= 135) {
      e.state = 'windup';
      e.stateTimer = 0.85;
      e.telegraph = {
        kind: 'circle',
        x: e.x,
        y: e.y,
        angle: 0,
        radius: 124,
        length: 0,
        width: 0,
        progress: 0,
        duration: 0.85,
        damage: e.damage,
        color: '#f97316',
      };
      triggerJoltedOnAttack(state, e);
    }
  } else if (e.state === 'windup' && e.telegraph) {
    e.stateTimer -= dt;
    e.telegraph.progress = Math.min(1, 1 - e.stateTimer / e.telegraph.duration);
    if (e.stateTimer <= 0) {
      const t = e.telegraph;
      sound.playElement('doton');
      addShake(state, 7, 0.2);
      state.slashes.push({ x: t.x, y: t.y, z: 10, angle: 0, arc: Math.PI * 2, radius: t.radius, life: 0.26, maxLife: 0.26, color: '#f97316', coreColor: '#ffedd5', kind: 'nova' });
      spawnParticles(state, t.x, t.y, 12, 14, '#d97706', 'shard', 200, 7);
      if (dist(t.x, t.y, p.x, p.y) <= t.radius + p.radius - 4) {
        damagePlayer(state, t.damage, t.x, t.y);
      }
      e.telegraph = null;
      e.state = 'recover';
      e.stateTimer = 0.8;
      e.attackCooldown = 1.65;
    }
  }
}

function updateHaku(state: GameState, e: Enemy, ang: number, dt: number) {
  const p = state.player;
  const mirrors = state.hazards.filter((h) => h.kind === 'ice_mirror' && (h.hp ?? 0) > 0);
  if (mirrors.length === 0 && e.attackCooldown <= -3) {
    spawnHakuMirrors(state);
  }

  if (e.state === 'chase') {
    if (e.attackCooldown <= 0) {
      // Teleport to random mirror and volley ice senbon
      if (mirrors.length > 0 && Math.random() < 0.72) {
        const nextIdx = (e.mirrorIndex + 1 + Math.floor(Math.random() * mirrors.length)) % mirrors.length;
        const m = mirrors[nextIdx];
        e.mirrorIndex = nextIdx;
        spawnParticles(state, e.x, e.y, 24, 10, '#67e8f9', 'shard', 140, 5);
        e.x = m.x * 0.9;
        e.y = m.y * 0.9;
        spawnParticles(state, e.x, e.y, 24, 10, '#67e8f9', 'shard', 140, 5);
      }
      e.attackPattern = (e.attackPattern + 1) % 2;
      e.state = 'windup';
      if (e.attackPattern === 0) {
        e.stateTimer = 0.65;
        e.telegraph = {
          kind: 'line',
          x: e.x,
          y: e.y,
          angle: Math.atan2(p.y - e.y, p.x - e.x),
          radius: 12,
          length: 480,
          width: 24,
          progress: 0,
          duration: 0.65,
          damage: e.damage,
          color: '#38bdf8',
          label: 'BUZ SENBON!',
        };
      } else {
        e.stateTimer = 0.75;
        e.telegraph = {
          kind: 'circle',
          x: p.x,
          y: p.y,
          angle: 0,
          radius: 112,
          length: 0,
          width: 0,
          progress: 0,
          duration: 0.75,
          damage: e.damage + 4,
          color: '#67e8f9',
          label: 'KRİSTAL NOVA',
        };
      }
    } else {
      // Gentle float drift
      e.x += Math.cos(ang + Math.PI * 0.5) * 65 * dt;
      e.y += Math.sin(ang + Math.PI * 0.5) * 65 * dt;
      const cl = clampToArena(e.x, e.y, e.radius, state.arena);
      e.x = cl.x;
      e.y = cl.y;
    }
  } else if (e.state === 'windup' && e.telegraph) {
    e.stateTimer -= dt;
    e.telegraph.progress = Math.min(1, 1 - e.stateTimer / e.telegraph.duration);
    if (e.stateTimer <= 0) {
      const t = e.telegraph;
      if (t.kind === 'line') {
        sound.playKunaiThrow();
        for (let i = -2; i <= 2; i++) {
          const sa = t.angle + i * 0.16;
          state.projectiles.push({
            id: state.nextId++,
            owner: 'enemy',
            kind: 'enemy_ice_senbon',
            x: e.x,
            y: e.y,
            z: 24,
            vx: Math.cos(sa) * 390,
            vy: Math.sin(sa) * 390,
            radius: 10,
            damage: t.damage,
            color: '#67e8f9',
            accent: '#ffffff',
            life: 1.9,
            maxLife: 1.9,
            pierce: 0,
            hitIds: new Set(),
            rotation: sa,
          });
        }
      } else {
        sound.playElement('suiton');
        state.slashes.push({ x: t.x, y: t.y, z: 14, angle: 0, arc: Math.PI * 2, radius: t.radius, life: 0.28, maxLife: 0.28, color: '#67e8f9', coreColor: '#ffffff', kind: 'nova' });
        spawnParticles(state, t.x, t.y, 16, 16, '#a5f3fc', 'shard', 200, 6);
        if (dist(t.x, t.y, p.x, p.y) <= t.radius + p.radius - 4) {
          damagePlayer(state, t.damage, t.x, t.y);
        }
      }
      e.telegraph = null;
      e.state = 'recover';
      e.stateTimer = 0.55;
      e.attackCooldown = 1.25;
    }
  }
}

function updateZabuza(
  state: GameState,
  e: Enemy,
  dToP: number,
  ang: number,
  dt: number,
  slowMult: number
) {
  const p = state.player;
  if (e.state === 'chase') {
    if (e.attackCooldown <= 0) {
      e.attackPattern = (e.attackPattern + 1) % (e.phase === 1 ? 3 : e.phase === 2 ? 4 : 4);
      e.state = 'windup';
      triggerJoltedOnAttack(state, e);

      if (e.attackPattern === 0) {
        // Wide Kubikiribocho Cleave
        e.stateTimer = e.phase === 3 ? 0.52 : 0.68;
        e.telegraph = {
          kind: 'cone',
          x: e.x,
          y: e.y,
          angle: ang,
          radius: 170,
          length: 170,
          width: 2.15,
          progress: 0,
          duration: e.stateTimer,
          damage: 22,
          color: '#ef4444',
          label: 'KUBİKİRİBOCHO!',
        };
      } else if (e.attackPattern === 1) {
        // Leap Overhead Slam
        e.stateTimer = 0.78;
        e.telegraph = {
          kind: 'circle',
          x: p.x,
          y: p.y,
          angle: 0,
          radius: 142,
          length: 0,
          width: 0,
          progress: 0,
          duration: 0.78,
          damage: 26,
          color: '#f97316',
          label: 'YARILMA!',
        };
      } else if (e.attackPattern === 2 && e.phase >= 2) {
        // Silent Killing Dash-Slash across arena!
        e.stateTimer = 0.62;
        e.dashTargetX = p.x + Math.cos(ang) * 140;
        e.dashTargetY = p.y + Math.sin(ang) * 140;
        e.telegraph = {
          kind: 'line',
          x: e.x,
          y: e.y,
          angle: ang,
          radius: 26,
          length: Math.min(480, dToP + 160),
          width: 58,
          progress: 0,
          duration: 0.62,
          damage: 28,
          color: '#2dd4bf',
          label: 'SESSİZ ÖLDÜRÜŞ',
        };
      } else if (e.attackPattern === 3 && e.phase >= 3) {
        // Suiton: Suiryudan Water Dragon!
        e.stateTimer = 0.85;
        e.telegraph = {
          kind: 'line',
          x: e.x,
          y: e.y,
          angle: ang,
          radius: 40,
          length: 520,
          width: 76,
          progress: 0,
          duration: 0.85,
          damage: 30,
          color: '#38bdf8',
          label: 'SUİRYUDAN NO JUTSU!',
        };
      } else {
        // Shuriken fan volley
        e.stateTimer = 0.56;
        e.telegraph = {
          kind: 'cone',
          x: e.x,
          y: e.y,
          angle: ang,
          radius: 220,
          length: 220,
          width: 1.4,
          progress: 0,
          duration: 0.56,
          damage: 16,
          color: '#ef4444',
        };
      }
    } else if (dToP > 110) {
      e.x += Math.cos(ang) * e.speed * slowMult * dt;
      e.y += Math.sin(ang) * e.speed * slowMult * dt;
      e.walkCycle += dt * 9;
      const cl = clampToArena(e.x, e.y, e.radius, state.arena);
      e.x = cl.x;
      e.y = cl.y;
    }
  } else if (e.state === 'windup' && e.telegraph) {
    e.stateTimer -= dt;
    e.telegraph.progress = Math.min(1, 1 - e.stateTimer / e.telegraph.duration);
    if (e.stateTimer <= 0) {
      const t = e.telegraph;
      if (t.kind === 'cone' && t.radius < 200) {
        sound.playSlash(true);
        addShake(state, 8, 0.2);
        state.slashes.push({ x: e.x, y: e.y, z: 24, angle: t.angle, arc: t.width, radius: t.radius, life: 0.24, maxLife: 0.24, color: '#ef4444', coreColor: '#fecaca', kind: 'arc' });
        if (dist(e.x, e.y, p.x, p.y) <= t.radius + p.radius && Math.abs(angleDiff(t.angle, Math.atan2(p.y - e.y, p.x - e.x))) <= t.width * 0.62) {
          damagePlayer(state, t.damage, e.x, e.y);
        }
      } else if (t.kind === 'circle') {
        const cl = clampToArena(t.x, t.y, e.radius, state.arena);
        e.x = cl.x;
        e.y = cl.y;
        sound.playElement('doton');
        addShake(state, 12, 0.3);
        state.slashes.push({ x: t.x, y: t.y, z: 12, angle: 0, arc: Math.PI * 2, radius: t.radius, life: 0.3, maxLife: 0.3, color: '#f97316', coreColor: '#fff7ed', kind: 'nova' });
        if (dist(t.x, t.y, p.x, p.y) <= t.radius + p.radius - 6) {
          damagePlayer(state, t.damage, t.x, t.y);
        }
      } else if (t.kind === 'line' && t.label === 'SESSİZ ÖLDÜRÜŞ') {
        const cl = clampToArena(e.dashTargetX, e.dashTargetY, e.radius, state.arena);
        const startX = e.x;
        const startY = e.y;
        e.x = cl.x;
        e.y = cl.y;
        sound.playSlash(true);
        addShake(state, 10, 0.24);
        // Check player along dash line
        const steps = 6;
        for (let s = 0; s <= steps; s++) {
          const sx = startX + (e.x - startX) * (s / steps);
          const sy = startY + (e.y - startY) * (s / steps);
          spawnParticles(state, sx, sy, 22, 3, '#2dd4bf', 'smoke', 90, 7);
          if (dist(sx, sy, p.x, p.y) <= 44 + p.radius) {
            damagePlayer(state, t.damage, sx, sy);
          }
        }
      } else if (t.kind === 'line' && t.label === 'SUİRYUDAN NO JUTSU!') {
        sound.playElement('suiton');
        addShake(state, 12, 0.32);
        state.projectiles.push({
          id: state.nextId++,
          owner: 'enemy',
          kind: 'enemy_water_dragon',
          x: e.x + Math.cos(t.angle) * 28,
          y: e.y + Math.sin(t.angle) * 28,
          z: 24,
          vx: Math.cos(t.angle) * 340,
          vy: Math.sin(t.angle) * 340,
          radius: 42,
          damage: t.damage,
          color: '#38bdf8',
          accent: '#e0f2fe',
          life: 2.2,
          maxLife: 2.2,
          pierce: 99,
          hitIds: new Set(),
          rotation: t.angle,
        });
      } else {
        sound.playKunaiThrow();
        for (let i = -2; i <= 2; i++) {
          const sa = t.angle + i * 0.22;
          state.projectiles.push({
            id: state.nextId++,
            owner: 'enemy',
            kind: 'enemy_shuriken',
            x: e.x,
            y: e.y,
            z: 22,
            vx: Math.cos(sa) * 360,
            vy: Math.sin(sa) * 360,
            radius: 13,
            damage: t.damage,
            color: '#94a3b8',
            accent: '#f8fafc',
            life: 1.9,
            maxLife: 1.9,
            pierce: 0,
            hitIds: new Set(),
            rotation: 0,
          });
        }
      }
      e.telegraph = null;
      e.state = 'recover';
      e.stateTimer = e.phase === 3 ? 0.35 : 0.55;
      e.attackCooldown = e.phase === 3 ? 0.78 : e.phase === 2 ? 0.98 : 1.2;
    }
  }
}
