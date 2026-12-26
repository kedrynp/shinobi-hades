import {
  DoorOption,
  ElementId,
  EnemyKind,
  GameState,
  RewardType,
  RoomType,
} from '../core/types';
import { dist } from '../core/iso';
import {
  boonPower,
  getBoon,
  getEligibleDuos,
  pickRandomElement,
  rollBoonChoices,
} from '../data/boons';
import { generateShopItems } from '../data/meta';
import { MASTERS } from '../data/portraits';
import { rollScrollChoices } from '../data/scrolls';
import { createEnemy } from './enemyAI';
import { showToast, spawnParticles } from './combatSystem';
import { sound } from '../audio/soundEngine';

export function enterHub(state: GameState) {
  state.phase = 'hub';
  state.modal = 'none';
  state.paused = false;
  state.roomIndex = 0;
  state.roomType = 'hub';
  state.roomCleared = true;
  state.roomMistIntensity = 0;
  state.targetMistIntensity = 0;
  state.arena = { halfW: 360, halfH: 300, theme: 'konoha' };

  resetRoomEntities(state);
  resetPlayerForHub(state);

  state.stations = [
    {
      id: 'weapon_rack',
      x: -180,
      y: -40,
      radius: 54,
      label: 'Silah Standı',
      prompt: `[E] Silah Değiştir (${state.player.weapon === 'kunai' ? 'Çakra Katana' : 'İkiz Kunai'})`,
      color: '#f59e0b',
    },
    {
      id: 'chakra_web',
      x: -20,
      y: -185,
      radius: 58,
      label: 'Çakra Ağı Anıtı',
      prompt: '[E] Kalıcı Geliştirmeler (Çakra Ağı)',
      color: '#38bdf8',
    },
    {
      id: 'gate',
      x: 245,
      y: -10,
      radius: 64,
      label: 'Dalga Ülkesi Kapısı',
      prompt: '[E] Koşuya Başla — Dalga Ülkesi',
      color: '#ef4444',
    },
  ];

  // Training Dummy (Skelly!)
  state.enemies.push(createEnemy(state, 'dummy', 60, 110));

  // Decorative lanterns
  state.destructibles.push(
    { id: state.nextId++, kind: 'lantern', x: -240, y: -170, radius: 18, hp: 9999, maxHp: 9999, solid: true, hitFlash: 0, height: 68 },
    { id: state.nextId++, kind: 'lantern', x: 180, y: -180, radius: 18, hp: 9999, maxHp: 9999, solid: true, hitFlash: 0, height: 68 }
  );

  showToast(state, 'naruto', 'Naruto Uzumaki', 'Antrenman tamam! Silahını seç, Çakra Ağını güçlendir ve Dalga Ülkesi\'ne gir!', '#f59e0b', 3.8);
  state.needsHudUpdate = true;
}

export function startNewRun(state: GameState) {
  state.save.runsAttempted++;
  state.phase = 'run';
  state.modal = 'none';
  state.paused = false;
  state.boons = [];
  state.scrolls = [];
  state.ryo = 20;
  state.runCrystals = 0;
  state.scrollsOfferedCount = 0;
  state.rerollsLeft = state.save.upgrades.reroll;
  state.runTimer = 0;
  state.stats = {
    damageDealt: 0,
    damageTaken: 0,
    enemiesDefeated: 0,
    perfectDodges: 0,
    duosTriggered: 0,
    crystalsEarned: 0,
    elapsedSec: 0,
    victory: false,
  };

  const p = state.player;
  const hpBonus = state.save.upgrades.max_hp * 25;
  const flowRank = state.save.upgrades.chakra_flow;
  p.maxHp = 100 + hpBonus;
  p.hp = p.maxHp;
  p.maxChakra = 100 + flowRank * 30;
  p.chakra = p.maxChakra;
  p.maxDashCharges = state.save.upgrades.double_dash >= 1 ? 2 : 1;
  p.dashCharges = p.maxDashCharges;
  p.maxDeathDefiances = state.save.upgrades.death_defiance;
  p.deathDefiances = p.maxDeathDefiances;
  p.castCharges = p.maxCastCharges;
  p.lodgedCastReturnTimers = [];
  p.callGauge = 0;
  p.callActiveTimer = 0;
  p.sandShield = 0;
  p.maxSandShield = 0;
  p.orbitOrbsTimer = 0;
  p.orbitOrbsCount = 0;

  const firstEl = pickRandomElement();
  loadRoom(state, 1, 'combat', 'boon', firstEl);
}

function resetRoomEntities(state: GameState) {
  state.enemies = [];
  state.projectiles = [];
  state.hazards = [];
  state.destructibles = [];
  state.pickups = [];
  state.doors = [];
  state.stations = [];
  state.slashes = [];
  state.bolts = [];
  state.currentBossId = null;
}

function resetPlayerForHub(state: GameState) {
  const p = state.player;
  const hpBonus = state.save.upgrades.max_hp * 25;
  const flowRank = state.save.upgrades.chakra_flow;
  p.x = -20;
  p.y = 60;
  p.vx = 0;
  p.vy = 0;
  p.maxHp = 100 + hpBonus;
  p.hp = p.maxHp;
  p.maxChakra = 100 + flowRank * 30;
  p.chakra = p.maxChakra;
  p.maxDashCharges = state.save.upgrades.double_dash >= 1 ? 2 : 1;
  p.dashCharges = p.maxDashCharges;
  p.castCharges = p.maxCastCharges;
  p.lodgedCastReturnTimers = [];
  p.callGauge = 0;
  p.callActiveTimer = 0;
  p.sandShield = 0;
  p.maxSandShield = 0;
  p.afterimages = [];
  p.chargingKind = 'none';
}

export function loadRoom(
  state: GameState,
  roomIndex: number,
  roomType: RoomType,
  rewardType: RewardType,
  rewardElement?: ElementId
) {
  state.roomIndex = roomIndex;
  state.roomType = roomType;
  state.roomRewardType = rewardType;
  state.roomRewardElement = rewardElement;
  state.roomCleared = false;
  state.roomRewardSpawned = false;
  state.roomRewardClaimed = false;
  state.modal = 'none';
  state.paused = false;

  resetRoomEntities(state);

  // Arena sizing & visual theme
  if (roomType === 'boss') {
    state.arena = { halfW: 410, halfH: 340, theme: 'bridge' };
    state.targetMistIntensity = 0.28;
  } else if (roomType === 'miniboss') {
    state.arena = { halfW: 370, halfH: 310, theme: 'mist' };
    state.targetMistIntensity = 0.22;
  } else if (roomType === 'shop') {
    state.arena = { halfW: 330, halfH: 270, theme: 'shop' };
    state.targetMistIntensity = 0.08;
  } else {
    state.arena = { halfW: 360, halfH: 300, theme: roomIndex <= 3 ? 'forest' : 'mist' };
    state.targetMistIntensity = roomIndex <= 3 ? 0.06 : 0.16;
  }

  // Place player near entrance
  const p = state.player;
  p.x = -state.arena.halfW + 115;
  p.y = state.arena.halfH - 115;
  p.vx = 0;
  p.vy = 0;
  p.castCharges = p.maxCastCharges;
  p.lodgedCastReturnTimers = [];
  p.afterimages = [];

  // Doton Shield passive regenerates every room!
  const shieldBoon = getBoon(state, 'doton_shield');
  if (shieldBoon) {
    const val = boonPower(22, shieldBoon.rarity, shieldBoon.level);
    p.maxSandShield = val;
    p.sandShield = val;
  } else {
    p.maxSandShield = 0;
    p.sandShield = 0;
  }

  // Environment props (pillars + explosive paper-tag barrels!)
  if (roomType === 'combat') {
    state.destructibles.push(
      { id: state.nextId++, kind: 'pillar', x: -130, y: -90, radius: 22, hp: 9999, maxHp: 9999, solid: true, hitFlash: 0, height: 76 },
      { id: state.nextId++, kind: 'pillar', x: 130, y: 80, radius: 22, hp: 9999, maxHp: 9999, solid: true, hitFlash: 0, height: 76 },
      { id: state.nextId++, kind: 'barrel', x: 60, y: -110, radius: 20, hp: 20, maxHp: 20, solid: true, hitFlash: 0, height: 38 },
      { id: state.nextId++, kind: 'barrel', x: -90, y: 120, radius: 20, hp: 20, maxHp: 20, solid: true, hitFlash: 0, height: 38 }
    );
  } else if (roomType === 'boss') {
    state.destructibles.push(
      { id: state.nextId++, kind: 'lantern', x: -240, y: -175, radius: 18, hp: 9999, maxHp: 9999, solid: true, hitFlash: 0, height: 72 },
      { id: state.nextId++, kind: 'lantern', x: 240, y: -175, radius: 18, hp: 9999, maxHp: 9999, solid: true, hitFlash: 0, height: 72 },
      { id: state.nextId++, kind: 'barrel', x: -140, y: 120, radius: 20, hp: 20, maxHp: 20, solid: true, hitFlash: 0, height: 38 },
      { id: state.nextId++, kind: 'barrel', x: 140, y: -80, radius: 20, hp: 20, maxHp: 20, solid: true, hitFlash: 0, height: 38 }
    );
  }

  // Room spawns
  if (roomType === 'shop') {
    state.roomCleared = true;
    state.roomRewardSpawned = true;
    state.roomRewardClaimed = true;
    const hasScroll = rollScrollChoices(p.weapon, state.scrolls).length > 0;
    state.shopItems = generateShopItems(hasScroll);
    spawnRoomRewardPickup(state, 0, -40, 'shop');
    spawnExitDoors(state);
    showToast(state, 'system', 'Ichiraku Ramen', 'Sıcak ramen hazır! Hazırlan ve köprüdeki Zabuza ile yüzleş.', '#f59e0b', 3.4);
  } else if (roomType === 'miniboss') {
    state.waveIndex = 1;
    state.totalWaves = 1;
    state.waveSpawnQueue = [];
    const haku = createEnemy(state, 'haku', 110, -70);
    state.enemies.push(haku);
    state.currentBossId = haku.id;
  } else if (roomType === 'boss') {
    state.waveIndex = 1;
    state.totalWaves = 1;
    state.waveSpawnQueue = [];
    const zabuza = createEnemy(state, 'zabuza', 130, -80);
    state.enemies.push(zabuza);
    state.currentBossId = zabuza.id;
  } else {
    state.waveIndex = 1;
    state.totalWaves = roomIndex <= 2 ? 1 : 2;
    spawnWave(state, roomIndex, 1);
  }

  state.needsHudUpdate = true;
}

function spawnWave(state: GameState, roomIndex: number, wave: number) {
  const queue: EnemyKind[] = [];
  if (roomIndex === 1) {
    queue.push('mist_genin', 'mist_genin', 'anbu_archer');
  } else if (roomIndex === 2) {
    queue.push('mist_genin', 'mist_genin', 'anbu_archer', 'anbu_archer');
  } else if (roomIndex === 3) {
    if (wave === 1) queue.push('mist_genin', 'demon_bruiser', 'anbu_archer');
    else queue.push('mist_genin', 'mist_genin', 'anbu_archer', 'mist_clone');
  } else if (roomIndex === 4) {
    if (wave === 1) queue.push('demon_bruiser', 'anbu_archer', 'anbu_archer');
    else queue.push('mist_genin', 'mist_genin', 'demon_bruiser', 'mist_clone');
  } else {
    if (wave === 1) queue.push('demon_bruiser', 'demon_bruiser', 'anbu_archer', 'mist_genin');
    else queue.push('mist_clone', 'mist_clone', 'anbu_archer', 'anbu_archer', 'demon_bruiser');
  }

  // Spawn initial batch immediately so action is instant!
  for (let i = 0; i < Math.min(3, queue.length); i++) {
    const kind = queue.shift()!;
    const ang = (i / 3) * Math.PI * 2 + Math.random() * 0.5;
    const e = createEnemy(state, kind, Math.cos(ang) * 190 + 40, Math.sin(ang) * 150 - 30);
    state.enemies.push(e);
    spawnParticles(state, e.x, e.y, 18, 10, '#e5b85c', 'smoke', 110, 8);
  }
  state.waveSpawnQueue = queue;
  state.waveSpawnTimer = 1.6;
}

function spawnRoomRewardPickup(
  state: GameState,
  x: number,
  y: number,
  rewardType: RewardType,
  element?: ElementId
) {
  state.pickups.push({
    id: state.nextId++,
    kind: 'room_reward',
    x,
    y,
    z: 24,
    vz: 0,
    value: 1,
    rewardType,
    element,
    life: 9999,
    bobOffset: 0,
    magnet: false,
  });
}

function spawnExitDoors(state: GameState) {
  const nextIdx = state.roomIndex + 1;
  state.doors = [];
  if (nextIdx > state.totalRooms) return;

  if (nextIdx === 5) {
    // Mini-boss Haku
    state.doors.push({
      id: state.nextId++,
      x: 240,
      y: -145,
      label: 'Haku (Ara Boss)',
      subLabel: 'Buz Aynaları • Yüksek Nimet',
      rewardType: 'boon',
      element: pickRandomElement(),
      nextRoomType: 'miniboss',
      locked: false,
      angle: 0,
    });
    return;
  }
  if (nextIdx === 8) {
    // Ichiraku Ramen Shop before Zabuza
    state.doors.push({
      id: state.nextId++,
      x: 240,
      y: -145,
      label: 'Ichiraku Ramen',
      subLabel: 'Dükkan & Dinlenme',
      rewardType: 'shop',
      nextRoomType: 'shop',
      locked: false,
      angle: 0,
    });
    return;
  }
  if (nextIdx === 9) {
    // Final Boss Zabuza!
    state.doors.push({
      id: state.nextId++,
      x: 240,
      y: -145,
      label: 'Zabuza Momochi',
      subLabel: 'Büyük Sis Köprüsü (BOSS)',
      rewardType: 'boon',
      nextRoomType: 'boss',
      locked: false,
      angle: 0,
    });
    return;
  }

  // Regular 2 door choice
  const elA = pickRandomElement();
  const elB = pickRandomElement(elA);

  const rewardPool: Array<{ type: RewardType; el?: ElementId; label: string; sub: string }> = [
    { type: 'boon', el: elA, label: MASTERS[elA].name, sub: MASTERS[elA].elementLabel },
    { type: 'boon', el: elB, label: MASTERS[elB].name, sub: MASTERS[elB].elementLabel },
  ];

  // Guarantee Forbidden Scroll by room 3 or 4 if player hasn't received one
  const scrollAvail = rollScrollChoices(state.player.weapon, state.scrolls).length > 0;
  if (scrollAvail && state.scrollsOfferedCount === 0 && (nextIdx === 3 || nextIdx === 4)) {
    rewardPool[1] = { type: 'scroll', label: 'Yasak Parşömen', sub: 'Silah Evrimi' };
  } else if (nextIdx === 2) {
    // Encourage fast Duo building early!
    rewardPool[0] = { type: 'boon', el: elA, label: MASTERS[elA].name, sub: MASTERS[elA].elementLabel };
    rewardPool[1] = { type: 'boon', el: elB, label: MASTERS[elB].name, sub: MASTERS[elB].elementLabel };
  } else if (Math.random() < 0.35 && state.boons.length > 0) {
    rewardPool[1] = { type: 'pom', label: 'Çakra Parşömeni', sub: 'Nimet +1 Seviye' };
  } else if (Math.random() < 0.3) {
    rewardPool[1] = { type: 'heart', label: 'Çakra Kalbi', sub: '+25 Maks Can' };
  } else if (Math.random() < 0.28) {
    rewardPool[1] = { type: 'ryo', label: 'Ryo Hazinesi', sub: '+65 Ryo' };
  } else if (Math.random() < 0.25) {
    rewardPool[1] = { type: 'crystal', label: 'Çakra Kristali', sub: '+16 Kalıcı Kristal' };
  }

  state.doors.push(
    {
      id: state.nextId++,
      x: 110,
      y: -state.arena.halfH + 45,
      label: rewardPool[0].label,
      subLabel: rewardPool[0].sub,
      rewardType: rewardPool[0].type,
      element: rewardPool[0].el,
      nextRoomType: 'combat',
      locked: false,
      angle: 0,
    },
    {
      id: state.nextId++,
      x: state.arena.halfW - 45,
      y: -90,
      label: rewardPool[1].label,
      subLabel: rewardPool[1].sub,
      rewardType: rewardPool[1].type,
      element: rewardPool[1].el,
      nextRoomType: 'combat',
      locked: false,
      angle: 0,
    }
  );
}

export function updateRoomFlow(state: GameState, dt: number) {
  // Smooth mist fade
  state.roomMistIntensity += (state.targetMistIntensity - state.roomMistIntensity) * Math.min(1, dt * 1.8);

  if (state.roomType === 'hub' || state.roomType === 'shop') {
    updateInteractPrompt(state);
    return;
  }

  // Spawn remaining wave queue
  if (state.waveSpawnQueue.length > 0) {
    state.waveSpawnTimer -= dt;
    if (state.waveSpawnTimer <= 0 || state.enemies.length <= 1) {
      const kind = state.waveSpawnQueue.shift()!;
      const ang = Math.random() * Math.PI * 2;
      const e = createEnemy(state, kind, Math.cos(ang) * 200, Math.sin(ang) * 160);
      state.enemies.push(e);
      spawnParticles(state, e.x, e.y, 18, 8, '#e5b85c', 'smoke', 100, 7);
      state.waveSpawnTimer = 1.8;
    }
  }

  const aliveEnemies = state.enemies.filter((e) => e.hp > 0 && e.kind !== 'dummy');
  if (!state.roomCleared && state.waveSpawnQueue.length === 0 && aliveEnemies.length === 0) {
    if (state.waveIndex < state.totalWaves) {
      state.waveIndex++;
      spawnWave(state, state.roomIndex, state.waveIndex);
      showToast(state, 'system', `Dalga ${state.waveIndex}/${state.totalWaves}`, 'Yeni shinobiler ortaya çıktı!', '#e5b85c', 2.0);
    } else {
      state.roomCleared = true;
      if (state.roomType === 'boss') {
        // VICTORY!
        state.stats.victory = true;
        state.stats.elapsedSec = state.runTimer;
        state.stats.crystalsEarned = state.runCrystals;
        state.save.crystals += state.runCrystals;
        state.save.runsCleared++;
        if (state.save.bestTimeSec === null || state.runTimer < state.save.bestTimeSec) {
          state.save.bestTimeSec = Math.round(state.runTimer);
        }
        state.phase = 'gameover';
        state.modal = 'summary';
        state.paused = true;
        state.needsHudUpdate = true;
        return;
      }
      // Spawn reward orb!
      sound.playBoonReveal(false);
      spawnRoomRewardPickup(state, 0, 0, state.roomRewardType, state.roomRewardElement);
      state.roomRewardSpawned = true;
      if (state.roomRewardType === 'scroll') state.scrollsOfferedCount++;
      showToast(state, 'system', 'Oda Temizlendi!', 'Ortadaki ödülü al ve bir sonraki odayı seç.', '#5ef2c8', 2.8);
      state.needsHudUpdate = true;
    }
  }

  updateInteractPrompt(state);
}

function updateInteractPrompt(state: GameState) {
  const p = state.player;
  state.interactPrompt = null;

  if (state.roomType === 'hub') {
    for (const s of state.stations) {
      if (dist(p.x, p.y, s.x, s.y) <= s.radius + 36) {
        if (s.id === 'weapon_rack') {
          state.interactPrompt = `[E] Silah Değiştir → ${p.weapon === 'kunai' ? 'Çakra Katana' : 'İkiz Kunai'}`;
        } else {
          state.interactPrompt = s.prompt;
        }
        return;
      }
    }
    return;
  }

  for (const pk of state.pickups) {
    if (pk.kind === 'room_reward' && dist(p.x, p.y, pk.x, pk.y) <= 78) {
      const label =
        pk.rewardType === 'boon' && pk.element
          ? `${MASTERS[pk.element].name} Nimeti`
          : pk.rewardType === 'scroll'
            ? 'Yasak Parşömen'
            : pk.rewardType === 'pom'
              ? 'Çakra Parşömeni (+1 Sv)'
              : pk.rewardType === 'heart'
                ? 'Çakra Kalbi (+25 Can)'
                : pk.rewardType === 'ryo'
                  ? 'Ryo Hazinesi'
                  : pk.rewardType === 'crystal'
                    ? 'Çakra Kristali'
                    : 'Ichiraku Ramen Tezgahı';
      state.interactPrompt = `[E] ${label} Al`;
      return;
    }
  }

  if (state.roomRewardClaimed) {
    for (const d of state.doors) {
      if (!d.locked && dist(p.x, p.y, d.x, d.y) <= 84) {
        state.interactPrompt = `[E] ${d.label} — ${d.subLabel}`;
        return;
      }
    }
  }
}

export function tryInteract(state: GameState, onOpenModal: (kind: GameState['modal']) => void, clickX?: number, clickY?: number): boolean {
  const p = state.player;
  const checkX = clickX ?? p.x;
  const checkY = clickY ?? p.y;

  if (state.roomType === 'hub') {
    for (const s of state.stations) {
      const near = dist(p.x, p.y, s.x, s.y) <= s.radius + 44;
      const clicked = clickX !== undefined && dist(checkX, checkY, s.x, s.y) <= s.radius + 24;
      if (near || clicked) {
        if (s.id === 'weapon_rack') {
          p.weapon = p.weapon === 'kunai' ? 'katana' : 'kunai';
          state.save.selectedWeapon = p.weapon;
          sound.playDeflect();
          spawnParticles(state, p.x, p.y, 24, 14, p.weapon === 'katana' ? '#57d6ff' : '#ff9b42', 'spark', 180, 5);
          showToast(
            state,
            'naruto',
            'Silah Değiştirildi',
            p.weapon === 'katana' ? 'Çakra Katana kuşandın!' : 'İkiz Kunai & Fuma Shuriken kuşandın!',
            '#e5b85c',
            2.2
          );
          state.needsHudUpdate = true;
          return true;
        } else if (s.id === 'chakra_web') {
          onOpenModal('chakra_web');
          return true;
        } else if (s.id === 'gate') {
          startNewRun(state);
          return true;
        }
      }
    }
    return false;
  }

  // Room reward orb
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    if (pk.kind !== 'room_reward') continue;
    const near = dist(p.x, p.y, pk.x, pk.y) <= 84;
    const clicked = clickX !== undefined && dist(checkX, checkY, pk.x, pk.y) <= 58;
    if (near || clicked) {
      if (pk.rewardType === 'shop') {
        onOpenModal('shop');
        return true;
      }
      state.pickups.splice(i, 1);
      state.roomRewardClaimed = true;
      if (pk.rewardType === 'boon') {
        const el = pk.element ?? pickRandomElement();
        state.currentBoonElement = el;
        state.currentBoonChoices = rollBoonChoices(state, el, state.roomType === 'miniboss');
        const hasDuo = state.currentBoonChoices.some((c) => c.rarity === 'duo');
        sound.playBoonReveal(hasDuo);
        onOpenModal('boon');
      } else if (pk.rewardType === 'scroll') {
        state.currentScrollChoices = rollScrollChoices(p.weapon, state.scrolls);
        sound.playBoonReveal(false);
        onOpenModal('scroll');
      } else if (pk.rewardType === 'pom') {
        const elig = state.boons.filter((b) => b.slot !== 'duo');
        state.currentPomChoices = elig.sort(() => Math.random() - 0.5).slice(0, 3);
        if (state.currentPomChoices.length > 0) {
          sound.playBoonReveal(false);
          onOpenModal('pom');
        } else {
          state.ryo += 45;
          spawnExitDoors(state);
        }
      } else if (pk.rewardType === 'heart') {
        p.maxHp += 25;
        p.hp = Math.min(p.maxHp, p.hp + 25);
        sound.playPickup();
        showToast(state, 'system', 'Çakra Kalbi', '+25 Maksimum Can kazandın!', '#4ade80', 2.4);
        spawnExitDoors(state);
      } else if (pk.rewardType === 'ryo') {
        state.ryo += 65;
        sound.playPickup();
        showToast(state, 'system', 'Ryo Hazinesi', '+65 Ryo kazandın!', '#facc15', 2.2);
        spawnExitDoors(state);
      } else if (pk.rewardType === 'crystal') {
        state.runCrystals += 16;
        sound.playPickup();
        showToast(state, 'system', 'Çakra Kristali', '+16 Kalıcı Kristal topladın!', '#7dd3fc', 2.2);
        spawnExitDoors(state);
      }
      if (state.doors.length === 0 && state.modal === 'none') {
        spawnExitDoors(state);
      }
      state.needsHudUpdate = true;
      return true;
    }
  }

  // Exit Doors
  if (state.roomRewardClaimed) {
    for (const d of state.doors) {
      if (d.locked) continue;
      const near = dist(p.x, p.y, d.x, d.y) <= 88;
      const clicked = clickX !== undefined && dist(checkX, checkY, d.x, d.y) <= 68;
      if (near || clicked) {
        sound.playDash(false);
        loadRoom(state, state.roomIndex + 1, d.nextRoomType, d.rewardType, d.element);
        return true;
      }
    }
  }

  return false;
}

export function ensureDoorsAfterModal(state: GameState) {
  if (state.roomCleared && state.roomRewardClaimed && state.doors.length === 0 && state.roomType !== 'boss') {
    spawnExitDoors(state);
  }
}

export function countEligibleDuosNow(state: GameState): number {
  return getEligibleDuos(state).length;
}
