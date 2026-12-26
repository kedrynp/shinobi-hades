import {
  ActiveBoon,
  ElementId,
  Enemy,
  GameState,
  Projectile,
  ScrollFlag,
  StatusType,
} from '../core/types';
import { angleDiff, clamp, clampToArena, dist, resolveSolidCollisions } from '../core/iso';
import { InputManager } from '../core/input';
import { boonPower, getBoon, getSlotBoon, pctPower } from '../data/boons';
import { MASTERS } from '../data/portraits';
import { WEAPONS } from '../data/weapons';
import { sound } from '../audio/soundEngine';

export function hasScroll(state: GameState, flag: ScrollFlag): boolean {
  return state.scrolls.includes(flag);
}

export function addFloatingText(
  state: GameState,
  x: number,
  y: number,
  z: number,
  text: string,
  color: string,
  scale = 1,
  isCrit = false,
  isStatus = false
) {
  state.floatingTexts.push({
    x: x + (Math.random() - 0.5) * 14,
    y: y + (Math.random() - 0.5) * 10,
    z,
    text,
    color,
    scale,
    life: isCrit ? 0.95 : 0.72,
    maxLife: isCrit ? 0.95 : 0.72,
    vy: isCrit ? 68 : 48,
    isCrit,
    isStatus,
  });
}

export function spawnParticles(
  state: GameState,
  x: number,
  y: number,
  z: number,
  count: number,
  color: string,
  kind: 'spark' | 'smoke' | 'ring' | 'leaf' | 'ember' | 'shard' | 'drop' | 'log' = 'spark',
  speed = 160,
  size = 5
) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.35 + Math.random() * 0.85);
    const maxLife = kind === 'ring' ? 0.32 : kind === 'smoke' ? 0.55 : kind === 'log' ? 0.85 : 0.25 + Math.random() * 0.35;
    state.particles.push({
      x,
      y,
      z,
      vx: kind === 'ring' ? 0 : Math.cos(a) * sp,
      vy: kind === 'ring' ? 0 : Math.sin(a) * sp,
      vz: kind === 'spark' || kind === 'shard' ? 60 + Math.random() * 140 : kind === 'smoke' || kind === 'ember' ? 30 + Math.random() * 60 : kind === 'log' ? 120 : 10,
      size: size * (0.7 + Math.random() * 0.6),
      color,
      alpha: 1,
      life: maxLife,
      maxLife,
      gravity: kind === 'smoke' || kind === 'ember' || kind === 'ring' ? -20 : 420,
      kind,
      angle: Math.random() * Math.PI * 2,
      vAngle: (Math.random() - 0.5) * 14,
    });
  }
}

export function addShake(state: GameState, mag: number, dur = 0.14) {
  if (mag >= state.shakeMag || state.shakeTimer <= 0) {
    state.shakeMag = mag;
    state.shakeTimer = dur;
  }
}

export function triggerHitStop(state: GameState, dur = 0.032) {
  state.hitStopTimer = Math.max(state.hitStopTimer, dur);
}

export function showToast(
  state: GameState,
  speakerId: 'naruto' | 'itachi' | 'kakashi' | 'minato' | 'tobirama' | 'gaara' | 'zabuza' | 'system',
  speakerName: string,
  text: string,
  color: string,
  duration = 3.2
) {
  state.toast = {
    speakerId,
    speakerName,
    text,
    color,
    timer: duration,
    maxTimer: duration,
  };
}

export function addCallGauge(state: GameState, amount: number) {
  if (state.roomType === 'hub' || state.player.callActiveTimer > 0) return;
  const callBoon = getSlotBoon(state, 'call');
  if (!callBoon) {
    // Still charge a small generic Kyuubi burst if no call boon yet!
    state.player.callGauge = Math.min(100, state.player.callGauge + amount * 0.85);
    return;
  }
  state.player.callGauge = Math.min(100, state.player.callGauge + amount);
}

export function spawnLightningBolt(state: GameState, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, color = '#7df9ff', width = 3) {
  const segs = 6;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const jitter = i === 0 || i === segs ? 0 : 18;
    pts.push({
      x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
      y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter,
      z: z1 + (z2 - z1) * t + (Math.random() - 0.5) * (jitter * 0.6),
    });
  }
  state.bolts.push({ points: pts, color, life: 0.16, maxLife: 0.16, width });
}

export function applyStatus(
  state: GameState,
  enemy: Enemy,
  type: StatusType,
  element: ElementId,
  duration: number,
  sourcePower: number,
  addStacks = 1
) {
  if (enemy.hp <= 0 || enemy.phaseInvulnTimer > 0) return;
  const prev = enemy.statuses[type];
  if (prev) {
    prev.duration = Math.max(prev.duration, duration);
    prev.maxDuration = Math.max(prev.maxDuration, duration);
    prev.sourcePower = Math.max(prev.sourcePower, sourcePower);
    if (type === 'burn') {
      prev.stacks = Math.min(5, prev.stacks + addStacks);
    } else {
      prev.stacks = 1;
    }
  } else {
    enemy.statuses[type] = {
      type,
      stacks: type === 'burn' ? Math.min(5, addStacks) : 1,
      duration,
      maxDuration: duration,
      tickTimer: type === 'burn' ? 0.5 : type === 'jolted' ? 2.0 : 1.0,
      sourcePower,
      sourceElement: element,
    };
  }

  // Katon Tier-2: 5-stack ignition burst
  if (type === 'burn' && (enemy.statuses.burn?.stacks ?? 0) >= 5) {
    const burstBoon = getBoon(state, 'katon_burst');
    if (burstBoon) {
      const dmg = boonPower(68, burstBoon.rarity, burstBoon.level);
      enemy.statuses.burn!.stacks = 1;
      spawnParticles(state, enemy.x, enemy.y, 18, 18, '#ff5d2a', 'ember', 240, 8);
      state.slashes.push({
        x: enemy.x,
        y: enemy.y,
        z: 10,
        angle: 0,
        arc: Math.PI * 2,
        radius: 96,
        life: 0.25,
        maxLife: 0.25,
        color: '#ff5d2a',
        coreColor: '#fff2a6',
        kind: 'nova',
      });
      addFloatingText(state, enemy.x, enemy.y, 56, 'ALEV PATLAMASI!', '#ff8844', 1.15, true, true);
      sound.playElement('katon');
      for (const other of state.enemies) {
        if (other.hp <= 0) continue;
        if (dist(enemy.x, enemy.y, other.x, other.y) <= 100) {
          dealDamageToEnemy(state, other, dmg, { source: 'status', element: 'katon', canCrit: false });
        }
      }
    }
  }
}

export function triggerChainLightning(
  state: GameState,
  originEnemy: Enemy,
  baseDamage: number,
  maxJumps: number,
  boon?: ActiveBoon
) {
  const jumpBoon = getBoon(state, 'raiton_jumps');
  const doubleBoon = getBoon(state, 'raiton_double');
  const jitonDuo = getBoon(state, 'duo_jiton');

  const extraJumps = jumpBoon ? 2 + Math.max(0, jumpBoon.level - 1) : 0;
  const dmgMult = jumpBoon ? 1 + pctPower(20, jumpBoon.rarity, jumpBoon.level) / 100 : 1;
  const jumps = maxJumps + extraJumps;

  const hit = new Set<number>([originEnemy.id]);
  let current: Enemy = originEnemy;
  let dmg = Math.round(baseDamage * dmgMult);

  for (let j = 0; j < jumps; j++) {
    let best: Enemy | null = null;
    let bestDist = 230;
    for (const e of state.enemies) {
      if (e.hp <= 0 || hit.has(e.id)) continue;
      const d = dist(current.x, current.y, e.x, e.y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    if (!best) break;
    hit.add(best.id);
    spawnLightningBolt(state, current.x, current.y, 26, best.x, best.y, 26, '#4de2ff', 3);
    const strikes = doubleBoon && Math.random() * 100 < Math.min(65, pctPower(28, doubleBoon.rarity, doubleBoon.level)) ? 2 : 1;
    for (let s = 0; s < strikes; s++) {
      dealDamageToEnemy(state, best, dmg, {
        source: 'chain',
        element: 'raiton',
        canCrit: !!jitonDuo,
        critBonus: jitonDuo ? 22 : 0,
      });
    }
    applyStatus(state, best, 'jolted', 'raiton', 4.0, Math.round(dmg * 1.4));
    current = best;
    dmg = Math.round(dmg * 0.9);
  }
}

function triggerSkyLightning(state: GameState, target: Enemy, damage: number) {
  spawnLightningBolt(state, target.x + (Math.random() - 0.5) * 30, target.y, 240, target.x, target.y, 12, '#9bf0ff', 4.5);
  spawnParticles(state, target.x, target.y, 10, 8, '#7df9ff', 'spark', 150, 5);
  sound.playElement('raiton');
  dealDamageToEnemy(state, target, damage, { source: 'status', element: 'raiton', canCrit: false });
}

function triggerMokutonRoots(state: GameState, x: number, y: number) {
  if (state.player.woodRootCooldown > 0) return;
  state.player.woodRootCooldown = 3.0;
  state.hazards.push({
    id: state.nextId++,
    kind: 'wood_roots',
    x,
    y,
    radius: 100,
    life: 1.5,
    maxLife: 1.5,
    tickTimer: 0.25,
    damage: 14,
    color: '#4ade80',
    owner: 'player',
    element: 'suiton',
  });
  let hitAny = false;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    if (dist(x, y, e.x, e.y) <= 105) {
      e.snaredTimer = Math.max(e.snaredTimer, 1.5);
      hitAny = true;
    }
  }
  if (hitAny || state.player.hp < state.player.maxHp) {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3);
    addFloatingText(state, state.player.x, state.player.y, 58, '+3 MOKUTON', '#4ade80', 0.95);
    state.stats.duosTriggered++;
  }
}

function triggerRantonLasers(state: GameState, x: number, y: number) {
  const candidates = state.enemies.filter((e) => e.hp > 0).sort((a, b) => dist(x, y, a.x, a.y) - dist(x, y, b.x, b.y));
  if (candidates.length === 0) return;
  for (let i = 0; i < 2; i++) {
    const t = candidates[i % candidates.length];
    const ang = Math.atan2(t.y - y, t.x - x) + (i === 0 ? -0.35 : 0.35);
    state.projectiles.push({
      id: state.nextId++,
      owner: 'player',
      kind: 'black_laser',
      x,
      y,
      z: 22,
      vx: Math.cos(ang) * 460,
      vy: Math.sin(ang) * 460,
      radius: 10,
      damage: 38,
      color: '#38bdf8',
      accent: '#f0abfc',
      life: 1.5,
      maxLife: 1.5,
      pierce: 2,
      hitIds: new Set(),
      element: 'raiton',
      homing: true,
      rotation: ang,
    });
  }
  state.stats.duosTriggered++;
}

function spawnLavaPool(state: GameState, x: number, y: number, radius = 64) {
  state.hazards.push({
    id: state.nextId++,
    kind: 'lava_pool',
    x,
    y,
    radius,
    life: 5.0,
    maxLife: 5.0,
    tickTimer: 0.25,
    damage: 34,
    color: '#ff6a26',
    owner: 'player',
    element: 'katon',
  });
  state.stats.duosTriggered++;
}

export interface DamageOptions {
  source: 'attack' | 'special' | 'dash' | 'cast' | 'call' | 'omega' | 'chain' | 'status' | 'deflect' | 'hazard' | 'scroll' | 'duo';
  element?: ElementId;
  knockback?: number;
  kbAngle?: number;
  canCrit?: boolean;
  critBonus?: number;
  stagger?: boolean;
  noCallGain?: boolean;
}

export function dealDamageToEnemy(
  state: GameState,
  enemy: Enemy,
  rawDamage: number,
  opts: DamageOptions
): number {
  if (enemy.hp <= 0) return 0;

  // Phase transition shield on Boss
  if (enemy.phaseInvulnTimer > 0) {
    addFloatingText(state, enemy.x, enemy.y, 48, 'DİRENÇ', '#93e5ff', 0.85);
    return 0;
  }

  let dmg = rawDamage;
  const p = state.player;

  // Lodged Cast Seal bonus: +30% damage!
  if (enemy.lodgedCasts > 0) {
    dmg *= 1.3;
  }

  // Suiton Tier-2 Derin Akıntı: +25% on soaked
  const suitonVuln = getBoon(state, 'suiton_vuln');
  if (suitonVuln && enemy.statuses.soaked) {
    dmg *= 1 + pctPower(25, suitonVuln.rarity, suitonVuln.level) / 100;
  }

  // Elemental Çöküş (Privileged Status): >=2 distinct statuses on target -> +40%..+55% bonus!
  const statusCount = Object.keys(enemy.statuses).length;
  const dualBonusTriggered = statusCount >= 2;
  if (dualBonusTriggered) {
    const dualRank = state.save.upgrades.dual_status;
    dmg *= 1.4 + dualRank * 0.05;
  }

  // Crit calculation
  let isCrit = false;
  if (opts.canCrit !== false) {
    let critChance = opts.critBonus ?? 0;
    if (enemy.statuses.marked) critChance += 25;
    const futonDash = getBoon(state, 'futon_dash');
    if (futonDash && p.postDashCritTimer > 0) {
      critChance += Math.min(60, pctPower(30, futonDash.rarity, futonDash.level));
    }
    if (critChance > 0 && Math.random() * 100 < critChance) {
      isCrit = true;
      const critMaster = getBoon(state, 'futon_crit_master');
      const critMult = 2.5 + (critMaster ? pctPower(60, critMaster.rarity, critMaster.level) / 100 : 0);
      dmg *= critMult;
      if (critMaster) {
        p.chakra = Math.min(p.maxChakra, p.chakra + 8);
      }
    }
  }

  // Active Doton Call bonus
  if (p.callActiveTimer > 0 && p.callElement === 'doton') {
    const cBoon = getSlotBoon(state, 'call');
    if (cBoon) dmg *= 1 + pctPower(40, cBoon.rarity, cBoon.level) / 100;
  }

  dmg = Math.max(1, Math.round(dmg));

  // Armor vs HP
  if (enemy.armor > 0) {
    const armorDmg = opts.source === 'deflect' && getBoon(state, 'doton_reflect') ? dmg * 2.2 : dmg;
    const absorbed = Math.min(enemy.armor, armorDmg);
    enemy.armor -= absorbed;
    const overflow = Math.max(0, armorDmg - absorbed);
    if (overflow > 0 && enemy.kind !== 'dummy') {
      enemy.hp = Math.max(0, enemy.hp - overflow);
    }
    addFloatingText(state, enemy.x, enemy.y, 44, `${Math.round(dmg)}`, isCrit ? '#ffe45e' : '#ffd84d', isCrit ? 1.3 : 1.0, isCrit);
  } else {
    if (enemy.kind === 'dummy') {
      enemy.dummyDamageWindow.push({ t: state.ambientTime, dmg });
      enemy.dummyLastHitTimer = 3.0;
    } else {
      enemy.hp = Math.max(0, enemy.hp - dmg);
    }
    const color = isCrit
      ? '#ffe45e'
      : dualBonusTriggered
        ? '#5ef2c8'
        : opts.element
          ? MASTERS[opts.element].accent
          : '#f8f4ec';
    addFloatingText(state, enemy.x, enemy.y, 44, isCrit ? `${dmg}!` : `${dmg}`, color, isCrit ? 1.35 : dualBonusTriggered ? 1.15 : 1.0, isCrit);
  }

  enemy.hitFlash = 0.12;
  state.stats.damageDealt += dmg;

  // Vampiric Katana Edge
  if (hasScroll(state, 'vampiricEdge') && enemy.isBoss) {
    p.vampiricCount++;
    if (p.vampiricCount >= 15) {
      p.vampiricCount = 0;
      p.hp = Math.min(p.maxHp, p.hp + 4);
      addFloatingText(state, p.x, p.y, 58, '+4 CAN', '#4ade80', 0.9);
    }
  }

  // Call gauge gain
  if (!opts.noCallGain && opts.source !== 'call') {
    addCallGauge(state, Math.min(3.5, dmg * 0.045));
  }

  // Audio + sparks
  sound.playHit(isCrit);
  spawnParticles(
    state,
    enemy.x,
    enemy.y,
    22,
    isCrit ? 10 : 5,
    isCrit ? '#ffe45e' : opts.element ? MASTERS[opts.element].color : '#ffd8a8',
    'spark',
    isCrit ? 220 : 140,
    isCrit ? 6 : 4
  );

  // Knockback (reduced on armored/boss)
  if (opts.knockback && opts.kbAngle !== undefined && enemy.kind !== 'dummy') {
    const kbResist = enemy.isBoss ? 0.12 : enemy.isMiniBoss ? 0.25 : enemy.armor > 0 ? 0.25 : 1.0;
    const kb = opts.knockback * kbResist;
    enemy.comboKnockbackVx += Math.cos(opts.kbAngle) * kb;
    enemy.comboKnockbackVy += Math.sin(opts.kbAngle) * kb;

    if (kb > 40) {
      // Kekkei Genkai Ranton & Mokuton on knockback
      if (getBoon(state, 'duo_ranton') && Math.random() < 0.45) {
        triggerRantonLasers(state, enemy.x, enemy.y);
      }
      if (getBoon(state, 'duo_mokuton')) {
        triggerMokutonRoots(state, enemy.x, enemy.y);
      }
    }
  }

  if (opts.stagger && !enemy.isBoss && enemy.armor <= 0 && enemy.state !== 'stagger') {
    enemy.state = 'stagger';
    enemy.stateTimer = 0.22;
    enemy.telegraph = null;
  }

  // ========== KEKKEİ GENKAİ DUO TRIGGERS ==========
  // Hyōton (Futon + Suiton): Crit on Soaked -> Ice Explosion!
  if (isCrit && enemy.statuses.soaked && getBoon(state, 'duo_hyoton')) {
    enemy.frozenTimer = Math.max(enemy.frozenTimer, 1.4);
    addFloatingText(state, enemy.x, enemy.y, 64, 'HYŌTON: BUZ!', '#5ef2ff', 1.15, true, true);
    spawnParticles(state, enemy.x, enemy.y, 20, 14, '#7af7ff', 'shard', 220, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      state.projectiles.push({
        id: state.nextId++,
        owner: 'player',
        kind: 'ice_shard',
        x: enemy.x,
        y: enemy.y,
        z: 18,
        vx: Math.cos(a) * 340,
        vy: Math.sin(a) * 340,
        radius: 10,
        damage: 42,
        color: '#5ef2ff',
        accent: '#ffffff',
        life: 0.7,
        maxLife: 0.7,
        pierce: 2,
        hitIds: new Set([enemy.id]),
        element: 'suiton',
        rotation: a,
      });
    }
    state.stats.duosTriggered++;
  }

  // Shakuton (Katon + Futon): Hit Burning foe -> 3 Scorch Orbs
  if (enemy.statuses.burn && getBoon(state, 'duo_shakuton') && p.orbitOrbsTimer < 1.5) {
    p.orbitOrbsTimer = 6.0;
    p.orbitOrbsCount = 3;
    addFloatingText(state, p.x, p.y, 62, 'SHAKUTON!', '#ff8a30', 1.05, false, true);
    state.stats.duosTriggered++;
  }

  // Jiton (Raiton + Futon): Every Crit drops sky lightning bolt!
  if (isCrit && getBoon(state, 'duo_jiton') && opts.source !== 'status') {
    triggerSkyLightning(state, enemy, 55);
    state.stats.duosTriggered++;
  }

  // On-death handling
  if (enemy.hp <= 0 && enemy.kind !== 'dummy') {
    handleEnemyDeath(state, enemy);
  } else if (enemy.isBoss) {
    // Check Zabuza phase transitions
    const hpPct = enemy.hp / enemy.maxHp;
    if (!enemy.triggeredPhase2 && hpPct <= 0.66) {
      enemy.triggeredPhase2 = true;
      enemy.phase = 2;
      enemy.phaseInvulnTimer = 1.6;
      enemy.state = 'recover';
      enemy.stateTimer = 1.4;
      enemy.telegraph = null;
      state.targetMistIntensity = 0.48;
      sound.playBossRoar();
      addShake(state, 10, 0.35);
      showToast(state, 'zabuza', 'Zabuza Momochi', 'Kirigakure no Jutsu! Sis içinde ölümü hissedeceksin!', '#2dd4bf', 3.4);
      // Spawn 2 water clones
      spawnWaterClone(state, enemy.x - 140, enemy.y + 60);
      spawnWaterClone(state, enemy.x + 140, enemy.y - 60);
    } else if (!enemy.triggeredPhase3 && hpPct <= 0.33) {
      enemy.triggeredPhase3 = true;
      enemy.phase = 3;
      enemy.phaseInvulnTimer = 1.8;
      enemy.state = 'recover';
      enemy.stateTimer = 1.4;
      enemy.telegraph = null;
      state.targetMistIntensity = 0.62;
      sound.playBossRoar();
      addShake(state, 14, 0.45);
      showToast(state, 'zabuza', 'Zabuza Momochi', 'Yeter! Suiton: Suiryudan no Jutsu! Seni buradan çıkarmayacağım!', '#38bdf8', 3.6);
    }
  }

  return dmg;
}

function spawnWaterClone(state: GameState, x: number, y: number) {
  const c = clampToArena(x, y, 22, state.arena);
  state.enemies.push({
    id: state.nextId++,
    kind: 'mist_clone',
    name: 'Su Klonu',
    x: c.x,
    y: c.y,
    z: 0,
    vx: 0,
    vy: 0,
    radius: 18,
    hp: 65,
    maxHp: 65,
    armor: 0,
    maxArmor: 0,
    speed: 145,
    damage: 14,
    facingX: 0,
    facingY: 1,
    aimAngle: 0,
    walkCycle: 0,
    isBoss: false,
    isMiniBoss: false,
    phase: 1,
    phaseInvulnTimer: 0,
    triggeredPhase2: false,
    triggeredPhase3: false,
    state: 'chase',
    stateTimer: 0.4,
    attackPattern: 0,
    telegraph: null,
    attackCooldown: 1.0,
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
    mistAlpha: 0.85,
  });
  spawnParticles(state, c.x, c.y, 16, 12, '#38bdf8', 'drop', 160, 5);
}

function handleEnemyDeath(state: GameState, enemy: Enemy) {
  state.stats.enemiesDefeated++;
  spawnParticles(state, enemy.x, enemy.y, 18, enemy.isBoss ? 36 : 14, '#e5b85c', 'smoke', enemy.isBoss ? 260 : 150, enemy.isBoss ? 12 : 8);
  spawnParticles(state, enemy.x, enemy.y, 20, enemy.isBoss ? 28 : 10, '#ff6b4a', 'spark', 220, 6);
  addShake(state, enemy.isBoss ? 16 : 4, enemy.isBoss ? 0.55 : 0.1);
  triggerHitStop(state, enemy.isBoss ? 0.12 : 0.025);

  // Drop lodged cast seals!
  for (let i = 0; i < enemy.lodgedCasts; i++) {
    state.pickups.push({
      id: state.nextId++,
      kind: 'cast_seal',
      x: enemy.x + (Math.random() - 0.5) * 32,
      y: enemy.y + (Math.random() - 0.5) * 32,
      z: 18,
      vz: 140,
      value: 1,
      life: 14,
      bobOffset: Math.random() * 6,
      magnet: false,
    });
  }
  enemy.lodgedCasts = 0;

  // Katon spread on death
  if (enemy.statuses.burn) {
    const spread = getBoon(state, 'katon_spread');
    if (spread) {
      const dmg = boonPower(40, spread.rarity, spread.level);
      state.slashes.push({
        x: enemy.x,
        y: enemy.y,
        z: 12,
        angle: 0,
        arc: Math.PI * 2,
        radius: 105,
        life: 0.28,
        maxLife: 0.28,
        color: '#e84a2a',
        coreColor: '#ffd166',
        kind: 'nova',
      });
      for (const other of state.enemies) {
        if (other.hp <= 0 || other.id === enemy.id) continue;
        if (dist(enemy.x, enemy.y, other.x, other.y) <= 108) {
          dealDamageToEnemy(state, other, dmg, { source: 'status', element: 'katon', canCrit: false });
          applyStatus(state, other, 'burn', 'katon', 4, 9, 2);
        }
      }
    }
  }

  // Mist clone bursts water ring on death
  if (enemy.kind === 'mist_clone') {
    state.hazards.push({
      id: state.nextId++,
      kind: 'water_ring',
      x: enemy.x,
      y: enemy.y,
      radius: 78,
      life: 0.5,
      maxLife: 0.5,
      tickTimer: 0.2,
      damage: 14,
      color: '#38bdf8',
      owner: 'enemy',
    });
  }

  // Vampiric Katana Edge kill heal
  if (hasScroll(state, 'vampiricEdge')) {
    state.player.vampiricCount++;
    if (state.player.vampiricCount >= 6) {
      state.player.vampiricCount = 0;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
      addFloatingText(state, state.player.x, state.player.y, 58, '+4 CAN', '#4ade80', 0.9);
    }
  }

  // Loot drops
  const suitonVuln = getBoon(state, 'suiton_vuln');
  const lootMult = suitonVuln && enemy.statuses.soaked ? 1.25 : 1.0;
  if (enemy.isBoss) {
    state.runCrystals += 35;
    state.ryo += 100;
    state.targetMistIntensity = 0;
    showToast(state, 'naruto', 'Naruto Uzumaki', 'Başardık! Dalga Ülkesi artık özgür!', '#f59e0b', 3.5);
  } else if (enemy.isMiniBoss) {
    state.runCrystals += 15;
    state.ryo += 45;
    // Remove all remaining ice mirrors
    state.hazards = state.hazards.filter((h) => h.kind !== 'ice_mirror');
  } else if (enemy.kind !== 'mist_clone') {
    if (Math.random() < 0.48) {
      state.pickups.push({
        id: state.nextId++,
        kind: 'ryo',
        x: enemy.x,
        y: enemy.y,
        z: 18,
        vz: 140,
        value: Math.round((8 + Math.random() * 8) * lootMult),
        life: 18,
        bobOffset: Math.random() * 6,
        magnet: true,
      });
    }
    if (Math.random() < 0.14) {
      state.pickups.push({
        id: state.nextId++,
        kind: 'hp_dumpling',
        x: enemy.x + 12,
        y: enemy.y,
        z: 18,
        vz: 140,
        value: 14,
        life: 18,
        bobOffset: Math.random() * 6,
        magnet: true,
      });
    }
    if (Math.random() < 0.18) {
      state.pickups.push({
        id: state.nextId++,
        kind: 'crystal',
        x: enemy.x - 10,
        y: enemy.y,
        z: 18,
        vz: 150,
        value: Math.round(3 * lootMult),
        life: 18,
        bobOffset: Math.random() * 6,
        magnet: true,
      });
    }
  }
}

export function damagePlayer(state: GameState, rawDmg: number, srcX: number, srcY: number) {
  const p = state.player;
  if (state.roomType === 'hub' || state.modal !== 'none') return;

  // Perfect dodge (Kawarimi) check when dashing!
  if (p.invulnTimer > 0) {
    if (p.dashTimer > 0 && p.perfectDodgeCooldown <= 0) {
      p.perfectDodgeCooldown = 0.65;
      p.chakra = Math.min(p.maxChakra, p.chakra + 25);
      state.timeScale = 0.45;
      state.timeScaleTimer = 0.25;
      state.stats.perfectDodges++;
      sound.playDash(true);
      spawnParticles(state, p.x, p.y, 16, 12, '#e8dcc8', 'smoke', 150, 8);
      spawnParticles(state, p.x, p.y, 24, 1, '#9c6644', 'log', 60, 12);
      addFloatingText(state, p.x, p.y, 64, 'KAWARİMİ! +25 Çakra', '#fde047', 1.2, true);

      // Raiton dash super-bolt on Kawarimi!
      const raitonDash = getBoon(state, 'raiton_dash');
      if (raitonDash) {
        const boltDmg = Math.round(boonPower(24, raitonDash.rarity, raitonDash.level) * 2.5);
        for (const e of state.enemies) {
          if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 210) {
            triggerSkyLightning(state, e, boltDmg);
            applyStatus(state, e, 'jolted', 'raiton', 4, boltDmg);
          }
        }
      }
      state.needsHudUpdate = true;
    }
    return;
  }

  // Damage mitigation (Doton shield passive + Weak attackers)
  let dmg = rawDmg;
  if (getBoon(state, 'doton_shield')) {
    dmg *= 0.85;
  }
  const attackerNear = state.enemies.find((e) => e.hp > 0 && dist(e.x, e.y, srcX, srcY) < 60);
  if (attackerNear?.statuses.weak) {
    dmg *= 0.7;
  }
  dmg = Math.max(1, Math.round(dmg));

  // Sand Shield absorbs first!
  if (p.sandShield > 0) {
    const abs = Math.min(p.sandShield, dmg);
    p.sandShield -= abs;
    dmg -= abs;
    addFloatingText(state, p.x, p.y, 58, `-${abs} KALKAN`, '#eab308', 0.95);
    if (dmg <= 0) {
      p.invulnTimer = 0.25;
      state.needsHudUpdate = true;
      return;
    }
  }

  p.hp = Math.max(0, p.hp - dmg);
  p.invulnTimer = 0.6;
  p.hurtFlash = 0.26;
  state.stats.damageTaken += dmg;
  addCallGauge(state, 9);
  addShake(state, 9, 0.22);
  triggerHitStop(state, 0.045);
  sound.playPlayerHurt();
  addFloatingText(state, p.x, p.y, 54, `-${dmg}`, '#ff4d4d', 1.2);
  spawnParticles(state, p.x, p.y, 20, 10, '#ff4d4d', 'spark', 180, 5);
  state.needsHudUpdate = true;

  if (p.hp <= 0) {
    if (p.deathDefiances > 0) {
      p.deathDefiances--;
      p.hp = Math.round(p.maxHp * 0.5);
      p.chakra = Math.min(p.maxChakra, p.chakra + 40);
      p.invulnTimer = 2.0;
      state.timeScale = 0.35;
      state.timeScaleTimer = 0.45;
      sound.playDeathDefiance();
      spawnParticles(state, p.x, p.y, 22, 24, '#f8e6c8', 'smoke', 220, 11);
      spawnParticles(state, p.x, p.y, 28, 3, '#a47148', 'log', 140, 14);
      addFloatingText(state, p.x, p.y, 70, 'KAWARİMİ DİRENCİ!', '#ffd166', 1.4, true);
      showToast(state, 'naruto', 'Naruto Uzumaki', 'Henüz pes etmedim! Kalan direnç: ' + p.deathDefiances, '#ffd166', 2.8);
      // Knock nearby enemies away
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < 220) {
          const ang = Math.atan2(e.y - p.y, e.x - p.x);
          e.comboKnockbackVx += Math.cos(ang) * 320;
          e.comboKnockbackVy += Math.sin(ang) * 320;
        }
      }
      state.needsHudUpdate = true;
    } else {
      // Run Defeat
      state.stats.victory = false;
      state.stats.elapsedSec = state.runTimer;
      state.stats.crystalsEarned = state.runCrystals;
      state.save.crystals += state.runCrystals;
      state.phase = 'gameover';
      state.modal = 'summary';
      state.paused = true;
      state.needsHudUpdate = true;
    }
  }
}

export function deflectProjectile(state: GameState, proj: Projectile) {
  proj.owner = 'player';
  proj.deflected = true;
  proj.vx = -proj.vx * 1.45;
  proj.vy = -proj.vy * 1.45;
  proj.life = Math.max(proj.life, 1.4);
  proj.color = '#ffe066';
  proj.accent = '#ffffff';
  proj.hitIds.clear();
  const reflectBoon = getBoon(state, 'doton_reflect');
  const mult = reflectBoon ? 1 + pctPower(80, reflectBoon.rarity, reflectBoon.level) / 100 : 1.5;
  proj.damage = Math.max(24, Math.round(proj.damage * mult));
  sound.playDeflect();
  spawnParticles(state, proj.x, proj.y, 20, 8, '#ffe066', 'spark', 180, 5);
  addFloatingText(state, proj.x, proj.y, 38, 'SAPTIRILDI!', '#fde047', 1.0);
  if (getBoon(state, 'duo_mokuton')) {
    triggerMokutonRoots(state, proj.x, proj.y);
  }
}

function maybeFireWindArrow(state: GameState, originX: number, originY: number) {
  const arrowBoon = getBoon(state, 'futon_support');
  if (!arrowBoon) return;
  const targets = state.enemies.filter((e) => e.hp > 0);
  if (targets.length === 0) return;
  targets.sort((a, b) => dist(originX, originY, a.x, a.y) - dist(originX, originY, b.x, b.y));
  const target = targets[0];
  const ang = Math.atan2(target.y - originY, target.x - originX);
  state.projectiles.push({
    id: state.nextId++,
    owner: 'player',
    kind: 'wind_arrow',
    x: originX,
    y: originY,
    z: 22,
    vx: Math.cos(ang) * 520,
    vy: Math.sin(ang) * 520,
    radius: 8,
    damage: boonPower(14, arrowBoon.rarity, arrowBoon.level),
    color: '#34e89e',
    accent: '#fef08a',
    life: 1.2,
    maxLife: 1.2,
    pierce: 0,
    hitIds: new Set(),
    homing: true,
    element: 'futon',
    rotation: ang,
  });
}

function applyCoreBoonOnHit(
  state: GameState,
  enemy: Enemy,
  slot: 'attack' | 'special',
  hitAngle: number
): { dmgMult: number; critBonus: number; knockback: number; deflect: boolean; element?: ElementId } {
  const boon = getSlotBoon(state, slot);
  let dmgMult = 1;
  let critBonus = 0;
  let knockback = slot === 'attack' ? 90 : 120;
  let deflect = false;
  let element: ElementId | undefined;

  if (!boon) return { dmgMult, critBonus, knockback, deflect, element };
  element = boon.element;

  if (boon.element === 'katon') {
    dmgMult += pctPower(slot === 'attack' ? 25 : 35, boon.rarity, boon.level) / 100;
    applyStatus(state, enemy, 'burn', 'katon', 4.5, boonPower(7, boon.rarity, boon.level), slot === 'special' ? 2 : 1);
  } else if (boon.element === 'raiton') {
    if (slot === 'attack') {
      triggerChainLightning(state, enemy, boonPower(14, boon.rarity, boon.level), 3, boon);
    } else {
      triggerSkyLightning(state, enemy, boonPower(26, boon.rarity, boon.level));
    }
    applyStatus(state, enemy, 'jolted', 'raiton', 4.0, boonPower(26, boon.rarity, boon.level));
  } else if (boon.element === 'futon') {
    dmgMult += slot === 'special' ? 0.3 : 0.1;
    critBonus += Math.min(58, pctPower(slot === 'attack' ? 18 : 24, boon.rarity, boon.level));
    applyStatus(state, enemy, 'marked', 'futon', 4.5, 1);
  } else if (boon.element === 'suiton') {
    dmgMult += pctPower(slot === 'attack' ? 45 : 55, boon.rarity, boon.level) / 100;
    knockback = slot === 'attack' ? 290 : 340;
    applyStatus(state, enemy, 'soaked', 'suiton', 4.5, 1);
  } else if (boon.element === 'doton') {
    dmgMult += pctPower(slot === 'attack' ? 30 : 40, boon.rarity, boon.level) / 100;
    deflect = true;
    applyStatus(state, enemy, 'weak', 'doton', 4.5, 1);
  }
  return { dmgMult, critBonus, knockback, deflect, element };
}

function performAttackOrDashStrike(state: GameState, isDashStrike: boolean) {
  const p = state.player;
  const w = WEAPONS[p.weapon];
  const atkBoon = getSlotBoon(state, 'attack');
  const elem = atkBoon?.element;
  const color = elem ? MASTERS[elem].color : w.color;
  const core = elem ? MASTERS[elem].accent : w.accent;

  const comboIdx = isDashStrike ? 0 : p.comboStep;
  const baseDmg = isDashStrike ? w.dashStrikeDamage : w.comboDamages[comboIdx];
  const range = isDashStrike ? w.dashStrikeRange : w.comboRanges[comboIdx];
  const arc = isDashStrike ? 2.1 : w.comboArcs[comboIdx];
  let cd = isDashStrike ? 0.16 : w.comboCooldowns[comboIdx];
  if (p.weapon === 'kunai' && hasScroll(state, 'rapidKunaiShot')) cd *= 0.72;

  const angle = p.aimAngle;
  p.attackCooldown = cd;
  p.attackAnimDuration = cd + 0.08;
  p.attackAnimTimer = p.attackAnimDuration;
  p.attackType = isDashStrike ? 'dash_strike' : 'attack';
  p.attackAngle = angle;
  p.comboResetTimer = 0.7;

  // Step forward slightly like Hades
  const lunge = isDashStrike ? 28 : comboIdx === 2 ? 22 : 12;
  const lPos = clampToArena(p.x + Math.cos(angle) * lunge, p.y + Math.sin(angle) * lunge, p.radius, state.arena);
  p.x = lPos.x;
  p.y = lPos.y;

  sound.playSlash(p.weapon === 'katana' || comboIdx === 2);
  if (elem) sound.playElement(elem);

  const slashesCount = isDashStrike && hasScroll(state, 'twinDashStrike') ? 2 : 1;
  for (let sc = 0; sc < slashesCount; sc++) {
    state.slashes.push({
      x: p.x + Math.cos(angle) * 16,
      y: p.y + Math.sin(angle) * 16,
      z: 20,
      angle: angle + (sc === 1 ? 0.25 : 0),
      arc,
      radius: range,
      life: 0.18,
      maxLife: 0.18,
      color,
      coreColor: core,
      kind: isDashStrike ? 'thrust' : 'arc',
      flip: comboIdx === 1 || sc === 1,
    });
  }

  // Hit enemies inside cone
  const coneDmgMult =
    (isDashStrike && hasScroll(state, 'twinDashStrike') ? 1.65 : 1) *
    (p.weapon === 'katana' && comboIdx === 2 && hasScroll(state, 'worldSplitter') ? 2.1 : 1);

  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d <= range + e.radius) {
      const toE = Math.atan2(e.y - p.y, e.x - p.x);
      if (Math.abs(angleDiff(angle, toE)) <= arc * 0.58 || d < e.radius + 26) {
        const mod = applyCoreBoonOnHit(state, e, 'attack', toE);
        dealDamageToEnemy(state, e, baseDmg * coneDmgMult * mod.dmgMult, {
          source: isDashStrike ? 'dash' : 'attack',
          element: mod.element,
          knockback: mod.knockback,
          kbAngle: toE,
          critBonus: mod.critBonus,
          stagger: p.weapon === 'katana' && comboIdx === 2 && hasScroll(state, 'worldSplitter'),
        });
      }
    }
  }

  // Breakable barrels / ice mirrors
  hitDestructiblesInArc(state, p.x, p.y, range, angle, arc, baseDmg * coneDmgMult);
  hitIceMirrorsInArc(state, p.x, p.y, range, baseDmg * coneDmgMult);

  // Deflect projectiles if Doton attack owned!
  if (atkBoon?.element === 'doton') {
    for (const proj of state.projectiles) {
      if (proj.owner !== 'enemy') continue;
      if (dist(p.x, p.y, proj.x, proj.y) <= range + 24) {
        deflectProjectile(state, proj);
      }
    }
  }

  // Scroll effects: Rapid Kunai extra shot, Katana Wave, Shadow Clone 3rd hit
  if (p.weapon === 'kunai' && hasScroll(state, 'rapidKunaiShot')) {
    state.projectiles.push({
      id: state.nextId++,
      owner: 'player',
      kind: 'wind_arrow',
      x: p.x + Math.cos(angle) * 20,
      y: p.y + Math.sin(angle) * 20,
      z: 22,
      vx: Math.cos(angle) * 620,
      vy: Math.sin(angle) * 620,
      radius: 8,
      damage: 14,
      color: core,
      accent: color,
      life: 0.65,
      maxLife: 0.65,
      pierce: 1,
      hitIds: new Set(),
      element: elem,
      rotation: angle,
    });
  }

  if (p.weapon === 'katana' && hasScroll(state, 'katanaWave')) {
    state.projectiles.push({
      id: state.nextId++,
      owner: 'player',
      kind: 'katana_wave',
      x: p.x + Math.cos(angle) * 24,
      y: p.y + Math.sin(angle) * 24,
      z: 20,
      vx: Math.cos(angle) * 460,
      vy: Math.sin(angle) * 460,
      radius: 26,
      damage: 20,
      color,
      accent: core,
      life: 0.72,
      maxLife: 0.72,
      pierce: 5,
      hitIds: new Set(),
      element: elem,
      rotation: angle,
    });
  }

  if (p.weapon === 'kunai' && comboIdx === 2 && !isDashStrike && hasScroll(state, 'shadowCloneCombo')) {
    p.shadowCloneTimer = 0.35;
    p.shadowCloneX = p.x - Math.cos(angle) * 34;
    p.shadowCloneY = p.y - Math.sin(angle) * 34;
    p.shadowCloneAngle = angle;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (dist(p.x, p.y, e.x, e.y) <= range + 34) {
        dealDamageToEnemy(state, e, baseDmg * 0.7, {
          source: 'scroll',
          element: elem,
          kbAngle: angle,
          knockback: 110,
        });
      }
    }
  }

  maybeFireWindArrow(state, p.x, p.y);

  if (!isDashStrike) {
    p.comboStep = (p.comboStep + 1) % 3;
  }
}

function performOmegaAttack(state: GameState) {
  const p = state.player;
  const w = WEAPONS[p.weapon];
  let cost = w.omegaAttackCost;
  if (p.weapon === 'katana' && hasScroll(state, 'swiftIaido')) cost = Math.max(8, cost - 12);
  if (p.chakra < cost) {
    performAttackOrDashStrike(state, false);
    return;
  }
  p.chakra -= cost;
  p.chakraRegenDelay = 0.55;
  const atkBoon = getSlotBoon(state, 'attack');
  const elem = atkBoon?.element;
  const color = elem ? MASTERS[elem].color : p.weapon === 'kunai' ? '#38bdf8' : '#57d6ff';
  const core = '#ffffff';
  const angle = p.aimAngle;

  p.attackCooldown = 0.34;
  p.attackAnimDuration = 0.42;
  p.attackAnimTimer = 0.42;
  p.attackType = 'omega_attack';
  p.attackAngle = angle;

  sound.playOmegaRelease();
  addShake(state, 10, 0.24);
  triggerHitStop(state, 0.05);

  if (p.weapon === 'kunai') {
    // RASENGAN PATLAMASI!
    const big = hasScroll(state, 'fastBigRasengan');
    const radius = big ? 170 : 120;
    const dmg = w.omegaAttackDamage * (big ? 1.35 : 1.0);
    const tx = p.x + Math.cos(angle) * 56;
    const ty = p.y + Math.sin(angle) * 56;
    state.slashes.push({
      x: tx,
      y: ty,
      z: 24,
      angle,
      arc: Math.PI * 2,
      radius,
      life: 0.36,
      maxLife: 0.36,
      color,
      coreColor: core,
      kind: 'rasengan',
    });
    spawnParticles(state, tx, ty, 24, 22, color, 'spark', 280, 6);
    addFloatingText(state, tx, ty, 70, big ? 'ODAMA RASENGAN!' : 'RASENGAN!', '#7dd3fc', 1.3, true);
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (dist(tx, ty, e.x, e.y) <= radius + e.radius) {
        const toE = Math.atan2(e.y - ty, e.x - tx);
        const mod = applyCoreBoonOnHit(state, e, 'attack', toE);
        dealDamageToEnemy(state, e, dmg * mod.dmgMult, {
          source: 'omega',
          element: mod.element,
          knockback: 320,
          kbAngle: toE,
          critBonus: mod.critBonus + 12,
          stagger: true,
        });
      }
    }
    hitDestructiblesInArc(state, tx, ty, radius, 0, Math.PI * 2, dmg);
    hitIceMirrorsInArc(state, tx, ty, radius, dmg);
  } else {
    // HİLAL ÇAKRA KESİĞİ!
    const dmg = w.omegaAttackDamage;
    addFloatingText(state, p.x, p.y, 70, 'HİLAL KESİĞİ!', '#7df9ff', 1.25, true);
    state.projectiles.push({
      id: state.nextId++,
      owner: 'player',
      kind: 'katana_wave',
      x: p.x + Math.cos(angle) * 28,
      y: p.y + Math.sin(angle) * 28,
      z: 24,
      vx: Math.cos(angle) * 560,
      vy: Math.sin(angle) * 560,
      radius: 56,
      damage: dmg,
      color,
      accent: core,
      life: 0.9,
      maxLife: 0.9,
      pierce: 20,
      hitIds: new Set(),
      element: elem,
      rotation: angle,
    });
    state.slashes.push({
      x: p.x + Math.cos(angle) * 20,
      y: p.y + Math.sin(angle) * 20,
      z: 22,
      angle,
      arc: Math.PI * 1.15,
      radius: 175,
      life: 0.28,
      maxLife: 0.28,
      color,
      coreColor: core,
      kind: 'arc',
    });
  }
  state.needsHudUpdate = true;
}

function performSpecial(state: GameState, isOmega: boolean) {
  const p = state.player;
  const w = WEAPONS[p.weapon];
  if (isOmega) {
    let cost = w.omegaSpecialCost;
    if (p.weapon === 'katana' && hasScroll(state, 'swiftIaido')) cost = Math.max(10, cost - 12);
    if (p.chakra < cost) isOmega = false;
    else {
      p.chakra -= cost;
      p.chakraRegenDelay = 0.55;
      sound.playOmegaRelease();
    }
  }

  const spBoon = getSlotBoon(state, 'special');
  const elem = spBoon?.element;
  const color = elem ? MASTERS[elem].color : w.color;
  const core = elem ? MASTERS[elem].accent : w.accent;
  const angle = p.aimAngle;

  p.specialCooldown = isOmega ? 0.45 : w.specialCooldown;
  p.attackAnimDuration = 0.28;
  p.attackAnimTimer = 0.28;
  p.attackType = isOmega ? 'omega_special' : 'special';
  p.attackAngle = angle;

  if (p.weapon === 'kunai') {
    sound.playKunaiThrow();
    const fan = hasScroll(state, 'fanShuriken5');
    const count = isOmega ? (fan ? 5 : 3) : fan ? 3 : 1;
    const spread = 0.28;
    const pull = hasScroll(state, 'boomerangPull') ? 190 : 0;
    const dmg = (isOmega ? w.omegaSpecialDamage : w.specialDamage) * (pull > 0 ? 1.35 : 1);

    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
      const a = angle + offset;
      state.projectiles.push({
        id: state.nextId++,
        owner: 'player',
        kind: isOmega ? 'fuma_omega' : 'fuma',
        x: p.x + Math.cos(a) * 20,
        y: p.y + Math.sin(a) * 20,
        z: 22,
        vx: Math.cos(a) * 520,
        vy: Math.sin(a) * 520,
        radius: isOmega ? 28 : 22,
        damage: dmg,
        color,
        accent: core,
        life: isOmega ? 1.4 : 1.05,
        maxLife: isOmega ? 1.4 : 1.05,
        pierce: 99,
        hitIds: new Set(),
        returning: false,
        returnToPlayer: true,
        element: elem,
        rotation: 0,
        pullStrength: pull,
      });
    }
    if (isOmega) {
      addFloatingText(state, p.x, p.y, 64, 'FUMA FIRTINASI!', '#ffb36b', 1.15, true);
    }
  } else {
    // Katana Shockwave / Triple Iaido Nova
    sound.playSlash(true);
    if (elem) sound.playElement(elem);
    const radius = isOmega ? 195 : 126;
    const dmg = isOmega ? w.omegaSpecialDamage * 1.45 : w.specialDamage;
    state.slashes.push({
      x: p.x,
      y: p.y,
      z: 14,
      angle: 0,
      arc: Math.PI * 2,
      radius,
      life: 0.3,
      maxLife: 0.3,
      color,
      coreColor: core,
      kind: 'nova',
    });
    if (isOmega) {
      addFloatingText(state, p.x, p.y, 66, 'ÜÇLÜ İAİDO NOVA!', '#93e5ff', 1.25, true);
      addShake(state, 9, 0.2);
    }
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (dist(p.x, p.y, e.x, e.y) <= radius + e.radius) {
        const toE = Math.atan2(e.y - p.y, e.x - p.x);
        const mod = applyCoreBoonOnHit(state, e, 'special', toE);
        dealDamageToEnemy(state, e, dmg * mod.dmgMult, {
          source: isOmega ? 'omega' : 'special',
          element: mod.element,
          knockback: mod.knockback,
          kbAngle: toE,
          critBonus: mod.critBonus,
          stagger: isOmega,
        });
      }
    }
    if (spBoon?.element === 'doton') {
      for (const proj of state.projectiles) {
        if (proj.owner === 'enemy' && dist(p.x, p.y, proj.x, proj.y) <= radius + 20) {
          deflectProjectile(state, proj);
        }
      }
    }
    hitDestructiblesInArc(state, p.x, p.y, radius, 0, Math.PI * 2, dmg);
    hitIceMirrorsInArc(state, p.x, p.y, radius, dmg);

    if (hasScroll(state, 'doubleNova')) {
      setTimeout(() => {
        if (state.paused || state.modal !== 'none') return;
        state.slashes.push({
          x: p.x,
          y: p.y,
          z: 14,
          angle: 0,
          arc: Math.PI * 2,
          radius: radius * 1.12,
          life: 0.26,
          maxLife: 0.26,
          color: '#fde047',
          coreColor: '#ffffff',
          kind: 'nova',
        });
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          if (dist(p.x, p.y, e.x, e.y) <= radius * 1.12 + e.radius) {
            dealDamageToEnemy(state, e, dmg * 0.65, { source: 'scroll', element: elem });
          }
        }
      }, 210);
    }

    if (hasScroll(state, 'orbitingBlades')) {
      p.orbitOrbsTimer = Math.max(p.orbitOrbsTimer, 4.0);
      p.orbitOrbsCount = Math.max(p.orbitOrbsCount, 2);
    }
  }

  maybeFireWindArrow(state, p.x, p.y);
  state.needsHudUpdate = true;
}

function performDash(state: GameState, input: InputManager) {
  const p = state.player;
  if (p.dashCharges <= 0 || p.dashTimer > 0) return;

  const move = input.getMoveWorldDir();
  const dirX = move.x !== 0 || move.y !== 0 ? move.x : Math.cos(p.aimAngle);
  const dirY = move.x !== 0 || move.y !== 0 ? move.y : Math.sin(p.aimAngle);

  p.dashCharges--;
  p.dashTimer = 0.16;
  p.invulnTimer = Math.max(p.invulnTimer, 0.24);
  p.dashDirX = dirX;
  p.dashDirY = dirY;
  p.postDashCritTimer = 1.4;
  p.dashRechargeTimer = 0.5;

  const dashBoon = getSlotBoon(state, 'dash');
  sound.playDash(false);
  spawnParticles(state, p.x, p.y, 12, 8, dashBoon ? MASTERS[dashBoon.element].color : '#e5b85c', 'smoke', 90, 6);

  // Dash Boons
  if (dashBoon) {
    if (dashBoon.element === 'katon') {
      state.hazards.push({
        id: state.nextId++,
        kind: 'fire_trail',
        x: p.x,
        y: p.y,
        radius: 48,
        life: 2.2,
        maxLife: 2.2,
        tickTimer: 0.2,
        damage: boonPower(18, dashBoon.rarity, dashBoon.level),
        color: '#e84a2a',
        owner: 'player',
        element: 'katon',
      });
    } else if (dashBoon.element === 'raiton') {
      const boltDmg = boonPower(24, dashBoon.rarity, dashBoon.level);
      for (const e of state.enemies) {
        if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 135) {
          triggerSkyLightning(state, e, boltDmg);
          applyStatus(state, e, 'jolted', 'raiton', 4.0, boltDmg);
        }
      }
    } else if (dashBoon.element === 'suiton') {
      const wDmg = boonPower(32, dashBoon.rarity, dashBoon.level);
      state.slashes.push({ x: p.x, y: p.y, z: 10, angle: 0, arc: Math.PI * 2, radius: 112, life: 0.24, maxLife: 0.24, color: '#3b82f6', coreColor: '#bae6fd', kind: 'nova' });
      for (const e of state.enemies) {
        if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 112 + e.radius) {
          const ang = Math.atan2(e.y - p.y, e.x - p.x);
          applyStatus(state, e, 'soaked', 'suiton', 4, 1);
          dealDamageToEnemy(state, e, wDmg, { source: 'dash', element: 'suiton', knockback: 280, kbAngle: ang });
        }
      }
    } else if (dashBoon.element === 'doton') {
      const dDmg = boonPower(26, dashBoon.rarity, dashBoon.level);
      for (const e of state.enemies) {
        if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 100 + e.radius) {
          applyStatus(state, e, 'weak', 'doton', 4, 1);
          dealDamageToEnemy(state, e, dDmg, { source: 'dash', element: 'doton', knockback: 140, kbAngle: Math.atan2(e.y - p.y, e.x - p.x) });
        }
      }
    }
  }

  // Yōton (Katon + Doton): Lava Pool on Dash!
  if (getBoon(state, 'duo_yoton')) {
    spawnLavaPool(state, p.x, p.y, 58);
  }
}

function performCast(state: GameState) {
  const p = state.player;
  if (p.castCharges <= 0 || p.castCooldown > 0) return;
  p.castCharges--;
  p.castCooldown = 0.22;

  const castBoon = getSlotBoon(state, 'cast');
  const elem = castBoon?.element;
  const color = elem ? MASTERS[elem].color : '#c084fc';
  const accent = elem ? MASTERS[elem].accent : '#f5d0fe';
  const baseDmg = castBoon ? boonPower(castBoon.element === 'futon' ? 54 : castBoon.element === 'doton' ? 52 : castBoon.element === 'raiton' ? 44 : 48, castBoon.rarity, castBoon.level) : 34;

  sound.playElement(elem ?? 'futon');
  const a = p.aimAngle;
  state.projectiles.push({
    id: state.nextId++,
    owner: 'player',
    kind: elem === 'futon' ? 'rasengan_proj' : 'cast_seal',
    x: p.x + Math.cos(a) * 18,
    y: p.y + Math.sin(a) * 18,
    z: 22,
    vx: Math.cos(a) * 470,
    vy: Math.sin(a) * 470,
    radius: elem === 'futon' ? 18 : 14,
    damage: baseDmg,
    color,
    accent,
    life: 1.5,
    maxLife: 1.5,
    pierce: 0,
    hitIds: new Set(),
    element: elem,
    homing: elem === 'futon',
    isCast: true,
    rotation: a,
  });

  // Yōton lava pool at cast origin or impact (spawn at origin briefly too for visual punch)
  if (getBoon(state, 'duo_yoton')) {
    spawnLavaPool(state, p.x + Math.cos(a) * 65, p.y + Math.sin(a) * 65, 62);
  }
  maybeFireWindArrow(state, p.x, p.y);
  state.needsHudUpdate = true;
}

function performCall(state: GameState) {
  const p = state.player;
  if (p.callGauge < 50 || p.callActiveTimer > 0) return;
  const full = p.callGauge >= 100;
  p.callGauge = 0;

  const callBoon = getSlotBoon(state, 'call');
  const elem = callBoon?.element ?? null;
  p.callElement = elem;
  p.callActiveTimer = full ? 5.5 : 2.8;
  p.callTickTimer = 0.05;
  p.invulnTimer = Math.max(p.invulnTimer, p.callActiveTimer);

  sound.playBossRoar();
  addShake(state, 14, 0.35);

  if (elem === 'futon') {
    const a = p.aimAngle;
    addFloatingText(state, p.x, p.y, 76, 'FUTON: RASENSHURİKEN!', '#34e89e', 1.45, true);
    state.projectiles.push({
      id: state.nextId++,
      owner: 'player',
      kind: 'rasenshuriken',
      x: p.x + Math.cos(a) * 28,
      y: p.y + Math.sin(a) * 28,
      z: 24,
      vx: Math.cos(a) * 200,
      vy: Math.sin(a) * 200,
      radius: 78,
      damage: callBoon ? boonPower(110, callBoon.rarity, callBoon.level) : 90,
      color: '#34e89e',
      accent: '#ffffff',
      life: full ? 4.2 : 2.4,
      maxLife: full ? 4.2 : 2.4,
      pierce: 999,
      hitIds: new Set(),
      element: 'futon',
      rotation: 0,
      pullStrength: 210,
    });
  } else if (elem === 'katon') {
    addFloatingText(state, p.x, p.y, 76, 'SUSANOO: ALEV KILICI!', '#ff5d2a', 1.45, true);
  } else if (elem === 'raiton') {
    addFloatingText(state, p.x, p.y, 76, 'KİRİN: FIRTINA!', '#2dd4ff', 1.45, true);
  } else if (elem === 'suiton') {
    addFloatingText(state, p.x, p.y, 76, 'SUİTON: SU EJDERHASI!', '#3b82f6', 1.45, true);
  } else if (elem === 'doton') {
    addFloatingText(state, p.x, p.y, 76, 'SHUKAKU SAVUNMASI!', '#eab308', 1.45, true);
    for (const proj of state.projectiles) {
      if (proj.owner === 'enemy') deflectProjectile(state, proj);
    }
  } else {
    // Kyuubi Chakra Burst!
    addFloatingText(state, p.x, p.y, 76, 'DOKUZ KUYRUK ÖFKESİ!', '#ff6b2a', 1.45, true);
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      if (dist(p.x, p.y, e.x, e.y) <= 230) {
        dealDamageToEnemy(state, e, 65, { source: 'call', element: 'katon', knockback: 260, kbAngle: Math.atan2(e.y - p.y, e.x - p.x) });
      }
    }
  }
  state.needsHudUpdate = true;
}

function hitDestructiblesInArc(state: GameState, x: number, y: number, radius: number, angle: number, arc: number, dmg: number) {
  for (const d of state.destructibles) {
    if (d.hp <= 0) continue;
    const distance = dist(x, y, d.x, d.y);
    if (distance <= radius + d.radius) {
      if (arc >= Math.PI * 1.9 || Math.abs(angleDiff(angle, Math.atan2(d.y - y, d.x - x))) <= arc * 0.65) {
        d.hp -= dmg;
        d.hitFlash = 0.14;
        if (d.hp <= 0) {
          if (d.kind === 'barrel') {
            // Explosive paper-tag barrel!
            sound.playElement('katon');
            addShake(state, 12, 0.28);
            spawnParticles(state, d.x, d.y, 20, 22, '#ff6a26', 'ember', 280, 9);
            state.slashes.push({ x: d.x, y: d.y, z: 12, angle: 0, arc: Math.PI * 2, radius: 138, life: 0.28, maxLife: 0.28, color: '#ff5d2a', coreColor: '#ffe073', kind: 'nova' });
            addFloatingText(state, d.x, d.y, 54, 'PATLAYICI MÜHÜR!', '#ff8844', 1.2, true);
            for (const e of state.enemies) {
              if (e.hp <= 0) continue;
              if (dist(d.x, d.y, e.x, e.y) <= 145) {
                dealDamageToEnemy(state, e, 95, { source: 'hazard', element: 'katon', knockback: 260, kbAngle: Math.atan2(e.y - d.y, e.x - d.x), stagger: true });
                applyStatus(state, e, 'burn', 'katon', 4, 10, 2);
              }
            }
          } else {
            spawnParticles(state, d.x, d.y, 22, 12, '#a3896b', 'shard', 170, 6);
          }
        }
      }
    }
  }
}

function hitIceMirrorsInArc(state: GameState, x: number, y: number, radius: number, dmg: number) {
  for (const h of state.hazards) {
    if (h.kind !== 'ice_mirror' || (h.hp ?? 0) <= 0) continue;
    if (dist(x, y, h.x, h.y) <= radius + h.radius) {
      h.hp = (h.hp ?? 1) - dmg;
      spawnParticles(state, h.x, h.y, 24, 6, '#a5f3fc', 'shard', 130, 5);
      if ((h.hp ?? 0) <= 0) {
        h.life = 0;
        addFloatingText(state, h.x, h.y, 50, 'AYNA KIRILDI!', '#5ef2ff', 1.2, true);
        sound.playDeflect();
        const haku = state.enemies.find((e) => e.kind === 'haku' && e.hp > 0);
        if (haku) {
          haku.state = 'stagger';
          haku.stateTimer = 1.6;
          dealDamageToEnemy(state, haku, 55, { source: 'hazard', element: 'suiton' });
        }
      }
    }
  }
}

export function updateCombat(state: GameState, input: InputManager, dt: number) {
  const p = state.player;
  const aim = input.getAimWorldPos();
  p.aimAngle = Math.atan2(aim.wy - p.y, aim.wx - p.x);
  p.facingX = Math.cos(p.aimAngle);
  p.facingY = Math.sin(p.aimAngle);

  const swiftFactor = p.weapon === 'katana' && hasScroll(state, 'swiftIaido') ? 0.62 : p.weapon === 'kunai' && hasScroll(state, 'fastBigRasengan') ? 0.6 : 1.0;
  p.omegaThreshold = 0.42 * swiftFactor;

  input.update(dt, p.omegaThreshold);

  // Cooldowns
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.specialCooldown = Math.max(0, p.specialCooldown - dt);
  p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.postDashCritTimer = Math.max(0, p.postDashCritTimer - dt);
  p.perfectDodgeCooldown = Math.max(0, p.perfectDodgeCooldown - dt);
  p.castCooldown = Math.max(0, p.castCooldown - dt);
  p.woodRootCooldown = Math.max(0, p.woodRootCooldown - dt);
  p.shadowCloneTimer = Math.max(0, p.shadowCloneTimer - dt);
  p.comboResetTimer = Math.max(0, p.comboResetTimer - dt);
  if (p.comboResetTimer <= 0) p.comboStep = 0;

  // Dash recharge
  if (p.dashCharges < p.maxDashCharges) {
    p.dashRechargeTimer -= dt;
    if (p.dashRechargeTimer <= 0) {
      p.dashCharges++;
      p.dashRechargeTimer = 0.46;
    }
  }

  // Auto-return lodged casts after 4.5s
  for (let i = p.lodgedCastReturnTimers.length - 1; i >= 0; i--) {
    p.lodgedCastReturnTimers[i] -= dt;
    if (p.lodgedCastReturnTimers[i] <= 0) {
      p.lodgedCastReturnTimers.splice(i, 1);
      p.castCharges = Math.min(p.maxCastCharges, p.castCharges + 1);
      // Decrement one enemy's lodged cast count
      const e = state.enemies.find((en) => en.lodgedCasts > 0);
      if (e) e.lodgedCasts--;
      state.needsHudUpdate = true;
    }
  }

  // Chakra regeneration
  const flowRank = state.save.upgrades.chakra_flow;
  if (p.chakraRegenDelay > 0) {
    p.chakraRegenDelay -= dt;
  } else if (p.chakra < p.maxChakra) {
    const rate = 11 * (1 + flowRank * 0.35);
    p.chakra = Math.min(p.maxChakra, p.chakra + rate * dt);
  }

  // Charging visual tracking
  if (input.mouseLeftDown && input.leftHoldTime > 0.14 && p.chakra >= WEAPONS[p.weapon].omegaAttackCost - (hasScroll(state, 'swiftIaido') && p.weapon === 'katana' ? 12 : 0)) {
    p.chargingKind = 'attack';
    p.chargeTime = input.leftHoldTime;
  } else if (input.mouseRightDown && input.rightHoldTime > 0.14 && p.chakra >= WEAPONS[p.weapon].omegaSpecialCost - (hasScroll(state, 'swiftIaido') && p.weapon === 'katana' ? 12 : 0)) {
    p.chargingKind = 'special';
    p.chargeTime = input.rightHoldTime;
  } else {
    p.chargingKind = 'none';
    p.chargeTime = 0;
  }

  // Consume buffered actions
  if (input.consume('dash')) {
    performDash(state, input);
  }
  if (input.consume('call')) {
    performCall(state);
  }
  if (input.consume('cast')) {
    performCast(state);
  }
  if (input.consume('omega_attack')) {
    performOmegaAttack(state);
  } else if (p.attackCooldown <= 0 && input.consume('attack')) {
    performAttackOrDashStrike(state, p.dashTimer > 0 || p.postDashCritTimer > 1.15);
  }
  if (input.consume('omega_special')) {
    performSpecial(state, true);
  } else if (p.specialCooldown <= 0 && input.consume('special')) {
    performSpecial(state, false);
  }

  // Player Movement
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    const dashSpeed = 760;
    p.vx = p.dashDirX * dashSpeed;
    p.vy = p.dashDirY * dashSpeed;
    p.afterimages.push({
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      alpha: 0.65,
      color: getSlotBoon(state, 'dash') ? MASTERS[getSlotBoon(state, 'dash')!.element].color : '#f59e0b',
    });
  } else {
    const move = input.getMoveWorldDir();
    let speed = 290;
    if (p.chargingKind !== 'none') speed *= 0.58;
    if (p.callActiveTimer > 0) speed *= 1.28;
    if (p.postDashCritTimer > 0 && getBoon(state, 'futon_dash')) speed *= 1.18;
    p.vx = move.x * speed;
    p.vy = move.y * speed;
    if (Math.hypot(p.vx, p.vy) > 10) {
      p.walkCycle += dt * 13;
    }
  }

  const nextPos = clampToArena(p.x + p.vx * dt, p.y + p.vy * dt, p.radius, state.arena);
  const resolved = resolveSolidCollisions(nextPos.x, nextPos.y, p.radius, state.destructibles);
  p.x = resolved.x;
  p.y = resolved.y;

  // Update Verlet Headband Ribbons!
  updateRibbon(p.ribbonA, p.x - Math.cos(p.aimAngle) * 6, p.y - Math.sin(p.aimAngle) * 6, 46, p.vx, p.vy, dt, state.ambientTime, 0);
  updateRibbon(p.ribbonB, p.x - Math.cos(p.aimAngle) * 6 + 4, p.y - Math.sin(p.aimAngle) * 6 + 4, 44, p.vx, p.vy, dt, state.ambientTime, 1.4);

  // Fade afterimages
  for (let i = p.afterimages.length - 1; i >= 0; i--) {
    p.afterimages[i].alpha -= dt * 3.8;
    if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
  }

  // Orbiting Orbs (Shakuton Duo & Katana Orbiting Blades Scroll)
  if (p.orbitOrbsTimer > 0) {
    p.orbitOrbsTimer -= dt;
    p.orbitOrbsAngle += dt * 4.4;
    const orbitR = 78;
    for (let i = 0; i < p.orbitOrbsCount; i++) {
      const a = p.orbitOrbsAngle + (i / p.orbitOrbsCount) * Math.PI * 2;
      const ox = p.x + Math.cos(a) * orbitR;
      const oy = p.y + Math.sin(a) * orbitR;
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        if (dist(ox, oy, e.x, e.y) <= 22 + e.radius && Math.random() < 0.16) {
          dealDamageToEnemy(state, e, p.orbitOrbsCount === 3 ? 32 : 20, {
            source: 'duo',
            element: p.orbitOrbsCount === 3 ? 'katon' : undefined,
            critBonus: p.orbitOrbsCount === 3 ? 35 : 0,
            noCallGain: true,
          });
        }
      }
    }
    if (p.orbitOrbsTimer <= 0) p.orbitOrbsCount = 0;
  }

  // Active Call Ultimate ticks
  if (p.callActiveTimer > 0) {
    p.callActiveTimer -= dt;
    p.callTickTimer -= dt;
    if (p.callTickTimer <= 0) {
      const cBoon = getSlotBoon(state, 'call');
      if (p.callElement === 'katon') {
        p.callTickTimer = 0.28;
        const dmg = cBoon ? Math.round(boonPower(85, cBoon.rarity, cBoon.level) * 0.28) : 25;
        state.slashes.push({ x: p.x, y: p.y, z: 16, angle: 0, arc: Math.PI * 2, radius: 170, life: 0.25, maxLife: 0.25, color: '#e84a2a', coreColor: '#ffe073', kind: 'nova' });
        for (const e of state.enemies) {
          if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 175) {
            dealDamageToEnemy(state, e, dmg, { source: 'call', element: 'katon' });
            applyStatus(state, e, 'burn', 'katon', 4, 10);
          }
        }
      } else if (p.callElement === 'raiton') {
        p.callTickTimer = 0.34;
        const alive = state.enemies.filter((e) => e.hp > 0);
        if (alive.length > 0) {
          const target = alive[Math.floor(Math.random() * alive.length)];
          triggerSkyLightning(state, target, cBoon ? boonPower(72, cBoon.rarity, cBoon.level) : 65);
        }
      } else if (p.callElement === 'suiton') {
        p.callTickTimer = 0.22;
        const dmg = cBoon ? Math.round(boonPower(92, cBoon.rarity, cBoon.level) * 0.25) : 24;
        spawnParticles(state, p.x, p.y, 16, 6, '#38bdf8', 'drop', 180, 6);
        for (const e of state.enemies) {
          if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 125 + e.radius) {
            dealDamageToEnemy(state, e, dmg, { source: 'call', element: 'suiton', knockback: 260, kbAngle: Math.atan2(e.y - p.y, e.x - p.x) });
            applyStatus(state, e, 'soaked', 'suiton', 4, 1);
          }
        }
      } else {
        p.callTickTimer = 0.5;
      }
    }
    if (p.callActiveTimer <= 0) p.callElement = null;
  }

  // Update Projectiles
  updateProjectiles(state, dt);
  // Update Hazards
  updateHazards(state, dt);
  // Update Pickups
  updatePickups(state, dt);
  // Update Enemy Status Effects
  updateEnemyStatuses(state, dt);
}

function updateRibbon(
  nodes: GameState['player']['ribbonA'],
  ax: number,
  ay: number,
  az: number,
  vx: number,
  vy: number,
  dt: number,
  t: number,
  phase: number
) {
  if (nodes.length === 0) return;
  nodes[0].x = ax;
  nodes[0].y = ay;
  nodes[0].z = az;
  const segLen = 10;
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const nvx = (n.x - n.px) * 0.85;
    const nvy = (n.y - n.py) * 0.85;
    const nvz = (n.z - n.pz) * 0.85;
    n.px = n.x;
    n.py = n.y;
    n.pz = n.z;
    const flutter = Math.sin(t * 7 + phase + i * 0.9) * 18;
    n.x += nvx - vx * dt * 0.25 + flutter * dt;
    n.y += nvy - vy * dt * 0.25 + Math.cos(t * 6 + phase + i) * 14 * dt;
    n.z += nvz - 16 * dt;
    const prev = nodes[i - 1];
    const dx = n.x - prev.x;
    const dy = n.y - prev.y;
    const dz = n.z - prev.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    if (d > segLen) {
      n.x = prev.x + (dx / d) * segLen;
      n.y = prev.y + (dy / d) * segLen;
      n.z = prev.z + (dz / d) * segLen;
    }
  }
}

function updateProjectiles(state: GameState, dt: number) {
  const p = state.player;
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    proj.life -= dt;
    proj.rotation += dt * (proj.kind.includes('fuma') || proj.kind === 'rasenshuriken' ? 18 : 6);

    // Boomerang Fuma return
    if (proj.returnToPlayer && !proj.returning && proj.life < proj.maxLife * 0.52) {
      proj.returning = true;
      proj.hitIds.clear();
    }
    if (proj.returning) {
      const dx = p.x - proj.x;
      const dy = p.y - proj.y;
      const d = Math.hypot(dx, dy) || 1;
      proj.vx = (dx / d) * 620;
      proj.vy = (dy / d) * 620;
      if (d < 24) {
        state.projectiles.splice(i, 1);
        continue;
      }
    }

    // Homing projectiles
    if (proj.homing && proj.owner === 'player') {
      const alive = state.enemies.filter((e) => e.hp > 0);
      if (alive.length > 0) {
        alive.sort((a, b) => dist(proj.x, proj.y, a.x, a.y) - dist(proj.x, proj.y, b.x, b.y));
        const target = alive[0];
        const desired = Math.atan2(target.y - proj.y, target.x - proj.x);
        const cur = Math.atan2(proj.vy, proj.vx);
        const speed = Math.hypot(proj.vx, proj.vy);
        const nextAng = cur + clamp(angleDiff(cur, desired), -5.5 * dt, 5.5 * dt);
        proj.vx = Math.cos(nextAng) * speed;
        proj.vy = Math.sin(nextAng) * speed;
        proj.rotation = nextAng;
      }
    }

    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;

    // Rasenshuriken continuous vortex tick
    if (proj.kind === 'rasenshuriken') {
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        const d = dist(proj.x, proj.y, e.x, e.y);
        if (d <= proj.radius + e.radius) {
          if (Math.random() < 0.22) {
            dealDamageToEnemy(state, e, Math.round(proj.damage * 0.25), { source: 'call', element: 'futon', critBonus: 28 });
          }
          const ang = Math.atan2(proj.y - e.y, proj.x - e.x);
          e.x += Math.cos(ang) * 120 * dt;
          e.y += Math.sin(ang) * 120 * dt;
        }
      }
    }

    // Wall bounds (except boomerang returning)
    const wall = clampToArena(proj.x, proj.y, 4, state.arena);
    if (wall.hitWall && !proj.returnToPlayer) {
      if (proj.isCast) {
        dropCastPickup(state, proj.x, proj.y);
      }
      state.projectiles.splice(i, 1);
      continue;
    } else if (wall.hitWall && proj.returnToPlayer && !proj.returning) {
      proj.returning = true;
      proj.hitIds.clear();
    }

    // Collisions
    if (proj.owner === 'player') {
      let remove = false;
      for (const e of state.enemies) {
        if (e.hp <= 0 || proj.hitIds.has(e.id)) continue;
        if (dist(proj.x, proj.y, e.x, e.y) <= proj.radius + e.radius) {
          proj.hitIds.add(e.id);
          if (proj.isCast) {
            handleCastHit(state, proj, e);
            remove = true;
            break;
          } else if (proj.kind === 'fuma' || proj.kind === 'fuma_omega') {
            const toE = Math.atan2(e.y - proj.y, e.x - proj.x);
            const mod = applyCoreBoonOnHit(state, e, 'special', toE);
            dealDamageToEnemy(state, e, proj.damage * mod.dmgMult, {
              source: proj.kind === 'fuma_omega' ? 'omega' : 'special',
              element: mod.element,
              knockback: proj.returning && proj.pullStrength ? -proj.pullStrength : mod.knockback,
              kbAngle: toE,
              critBonus: mod.critBonus,
            });
          } else if (proj.kind !== 'rasenshuriken') {
            dealDamageToEnemy(state, e, proj.damage, {
              source: proj.deflected ? 'deflect' : 'projectile' as DamageOptions['source'],
              element: proj.element,
              critBonus: proj.element === 'futon' ? 18 : 0,
            });
            if (proj.pierce <= 0) {
              remove = true;
              break;
            }
            proj.pierce--;
          }
        }
      }
      hitIceMirrorsInArc(state, proj.x, proj.y, proj.radius, proj.damage * 0.6);
      if (remove) {
        state.projectiles.splice(i, 1);
        continue;
      }
    } else {
      // Enemy projectile vs player
      if (dist(proj.x, proj.y, p.x, p.y) <= proj.radius + p.radius - 2) {
        // Doton Dash deflects enemy projectiles!
        if (p.dashTimer > 0 && getSlotBoon(state, 'dash')?.element === 'doton') {
          deflectProjectile(state, proj);
          continue;
        }
        damagePlayer(state, proj.damage, proj.x, proj.y);
        if (p.invulnTimer > 0 && p.dashTimer > 0) {
          // Pierced during Kawarimi, let it pass
        } else {
          state.projectiles.splice(i, 1);
          continue;
        }
      }
    }

    if (proj.life <= 0) {
      if (proj.isCast) dropCastPickup(state, proj.x, proj.y);
      state.projectiles.splice(i, 1);
    }
  }
}

function handleCastHit(state: GameState, proj: Projectile, enemy: Enemy) {
  const castBoon = getSlotBoon(state, 'cast');
  const elem = castBoon?.element;
  dealDamageToEnemy(state, enemy, proj.damage, {
    source: 'cast',
    element: elem,
    critBonus: elem === 'futon' ? 22 : 0,
  });

  // Lodge cast seal in target (+30% bonus dmg on target!)
  enemy.lodgedCasts++;
  state.player.lodgedCastReturnTimers.push(4.5);

  // Brief Hades 2 bind ring!
  state.hazards.push({
    id: state.nextId++,
    kind: elem === 'katon' ? 'amaterasu' : elem === 'suiton' ? 'whirlpool' : elem === 'doton' ? 'stone_trap' : 'bind_ring',
    x: enemy.x,
    y: enemy.y,
    radius: elem === 'suiton' ? 105 : 82,
    life: elem === 'katon' ? 3.2 : elem === 'doton' ? 1.5 : 2.6,
    maxLife: elem === 'katon' ? 3.2 : elem === 'doton' ? 1.5 : 2.6,
    tickTimer: 0.25,
    damage: castBoon ? boonPower(16, castBoon.rarity, castBoon.level) : 8,
    color: proj.color,
    owner: 'player',
    element: elem,
  });

  if (elem === 'katon') {
    applyStatus(state, enemy, 'burn', 'katon', 4.5, 10, 2);
  } else if (elem === 'raiton') {
    triggerChainLightning(state, enemy, proj.damage * 0.7, 4, castBoon);
  } else if (elem === 'suiton') {
    applyStatus(state, enemy, 'soaked', 'suiton', 4.5, 1);
  } else if (elem === 'doton') {
    applyStatus(state, enemy, 'weak', 'doton', 4.5, 1);
    enemy.snaredTimer = Math.max(enemy.snaredTimer, 1.5);
  } else if (elem === 'futon') {
    applyStatus(state, enemy, 'marked', 'futon', 4.5, 1);
  }

  if (getBoon(state, 'duo_yoton')) {
    spawnLavaPool(state, enemy.x, enemy.y, 70);
  }
}

function dropCastPickup(state: GameState, x: number, y: number) {
  state.pickups.push({
    id: state.nextId++,
    kind: 'cast_seal',
    x,
    y,
    z: 18,
    vz: 110,
    value: 1,
    life: 10,
    bobOffset: Math.random() * 6,
    magnet: false,
  });
}

function updateHazards(state: GameState, dt: number) {
  const p = state.player;
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const h = state.hazards[i];
    h.life -= dt;
    h.tickTimer -= dt;

    if (h.owner === 'player') {
      if (h.tickTimer <= 0) {
        h.tickTimer = h.kind === 'fire_trail' || h.kind === 'lava_pool' || h.kind === 'amaterasu' ? 0.45 : 0.5;
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          const d = dist(h.x, h.y, e.x, e.y);
          if (d <= h.radius + e.radius) {
            if (h.kind === 'lava_pool') {
              dealDamageToEnemy(state, e, Math.round(h.damage * 0.45), { source: 'hazard', element: 'katon', noCallGain: true });
              applyStatus(state, e, 'burn', 'katon', 4, 10, 2);
              applyStatus(state, e, 'weak', 'doton', 3, 1);
            } else if (h.kind === 'fire_trail' || h.kind === 'amaterasu') {
              dealDamageToEnemy(state, e, Math.round(h.damage * 0.45), { source: 'hazard', element: 'katon', noCallGain: true });
              applyStatus(state, e, 'burn', 'katon', 4, 8, 1);
            } else if (h.kind === 'whirlpool') {
              applyStatus(state, e, 'soaked', 'suiton', 3, 1);
              dealDamageToEnemy(state, e, Math.round(h.damage * 0.4), { source: 'hazard', element: 'suiton', noCallGain: true });
            } else if (h.kind === 'bind_ring' || h.kind === 'stone_trap') {
              e.snaredTimer = Math.max(e.snaredTimer, 0.35);
            } else if (h.kind === 'wood_roots') {
              dealDamageToEnemy(state, e, h.damage, { source: 'duo', element: 'suiton', noCallGain: true });
            }
          }
        }
      }
      // Whirlpool pulls continuously
      if (h.kind === 'whirlpool') {
        for (const e of state.enemies) {
          if (e.hp <= 0 || e.isBoss) continue;
          const d = dist(h.x, h.y, e.x, e.y);
          if (d > 14 && d <= h.radius + 45) {
            const a = Math.atan2(h.y - e.y, h.x - e.x);
            e.x += Math.cos(a) * 105 * dt;
            e.y += Math.sin(a) * 105 * dt;
          }
        }
      }
    } else if (h.kind === 'water_ring' && h.life < h.maxLife * 0.65 && h.tickTimer > 0) {
      if (dist(h.x, h.y, p.x, p.y) <= h.radius + p.radius) {
        damagePlayer(state, h.damage, h.x, h.y);
        h.tickTimer = -1;
      }
    }

    if (h.life <= 0) {
      state.hazards.splice(i, 1);
    }
  }
}

function updatePickups(state: GameState, dt: number) {
  const p = state.player;
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.life -= dt;
    pk.bobOffset += dt * 4;
    if (pk.z > 0 || pk.vz !== 0) {
      pk.z += pk.vz * dt;
      pk.vz -= 420 * dt;
      if (pk.z <= 0) {
        pk.z = 0;
        pk.vz = 0;
      }
    }

    const d = dist(pk.x, pk.y, p.x, p.y);
    if (pk.magnet && d < 180) {
      const a = Math.atan2(p.y - pk.y, p.x - pk.x);
      pk.x += Math.cos(a) * 420 * dt;
      pk.y += Math.sin(a) * 420 * dt;
    }

    if (d < 34 && pk.kind !== 'room_reward') {
      sound.playPickup();
      if (pk.kind === 'cast_seal') {
        p.castCharges = Math.min(p.maxCastCharges, p.castCharges + 1);
        if (p.lodgedCastReturnTimers.length > 0) p.lodgedCastReturnTimers.shift();
        addFloatingText(state, p.x, p.y, 48, '+1 MÜHÜR', '#c084fc', 0.85);
      } else if (pk.kind === 'ryo') {
        state.ryo += pk.value;
        addFloatingText(state, p.x, p.y, 48, `+${pk.value} Ryo`, '#facc15', 0.9);
      } else if (pk.kind === 'crystal') {
        state.runCrystals += pk.value;
        addFloatingText(state, p.x, p.y, 48, `+${pk.value} Kristal`, '#7dd3fc', 0.9);
      } else if (pk.kind === 'hp_dumpling') {
        p.hp = Math.min(p.maxHp, p.hp + pk.value);
        addFloatingText(state, p.x, p.y, 48, `+${pk.value} Can`, '#4ade80', 0.95);
      }
      state.needsHudUpdate = true;
      state.pickups.splice(i, 1);
      continue;
    }

    if (pk.kind !== 'room_reward' && pk.life <= 0) {
      if (pk.kind === 'cast_seal') {
        p.castCharges = Math.min(p.maxCastCharges, p.castCharges + 1);
      }
      state.pickups.splice(i, 1);
    }
  }
}

function updateEnemyStatuses(state: GameState, dt: number) {
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    e.frozenTimer = Math.max(0, e.frozenTimer - dt);
    e.snaredTimer = Math.max(0, e.snaredTimer - dt);
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.wallSlamCooldown = Math.max(0, e.wallSlamCooldown - dt);

    // Apply combo knockback decay & check Suiton Wall-Slam!
    if (Math.hypot(e.comboKnockbackVx, e.comboKnockbackVy) > 5) {
      const next = clampToArena(e.x + e.comboKnockbackVx * dt, e.y + e.comboKnockbackVy * dt, e.radius, state.arena);
      const col = resolveSolidCollisions(next.x, next.y, e.radius, state.destructibles);
      e.x = col.x;
      e.y = col.y;
      if ((next.hitWall || col.hitPillar) && e.wallSlamCooldown <= 0 && Math.hypot(e.comboKnockbackVx, e.comboKnockbackVy) > 130) {
        e.wallSlamCooldown = 0.5;
        const slamBoon = getBoon(state, 'suiton_wallslam');
        const slamDmg = slamBoon ? boonPower(55, slamBoon.rarity, slamBoon.level) : 20;
        addFloatingText(state, e.x, e.y, 58, `DUVAR ÇARPMASI!`, '#93e5ff', 1.05, !!slamBoon, true);
        addShake(state, 5, 0.12);
        sound.playElement('doton');
        dealDamageToEnemy(state, e, slamDmg, { source: 'status', element: 'suiton', canCrit: false });
        e.comboKnockbackVx = -e.comboKnockbackVx * 0.25;
        e.comboKnockbackVy = -e.comboKnockbackVy * 0.25;
      }
      const damp = Math.pow(0.008, dt);
      e.comboKnockbackVx *= damp;
      e.comboKnockbackVy *= damp;
    }

    // Tick statuses
    for (const key of Object.keys(e.statuses) as StatusType[]) {
      const st = e.statuses[key];
      if (!st) continue;
      st.duration -= dt;
      st.tickTimer -= dt;
      if (key === 'burn' && st.tickTimer <= 0) {
        st.tickTimer = 0.5;
        dealDamageToEnemy(state, e, st.sourcePower * st.stacks, {
          source: 'status',
          element: 'katon',
          canCrit: false,
          noCallGain: true,
        });
        spawnParticles(state, e.x, e.y, 26, 2, '#ff6a26', 'ember', 50, 4);
      } else if (key === 'jolted' && st.tickTimer <= 0) {
        st.tickTimer = 99;
        triggerSkyLightning(state, e, st.sourcePower);
        delete e.statuses[key];
        continue;
      }
      if (st.duration <= 0) {
        delete e.statuses[key];
      }
    }

    // Update dummy DPS window
    if (e.kind === 'dummy') {
      e.dummyLastHitTimer = Math.max(0, e.dummyLastHitTimer - dt);
      e.dummyDamageWindow = e.dummyDamageWindow.filter((w) => state.ambientTime - w.t <= 3.0);
    }
  }

  // Clean up dead enemies
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    if (state.enemies[i].hp <= 0 && state.enemies[i].kind !== 'dummy') {
      state.enemies.splice(i, 1);
    }
  }
}
