import './styles/main.css';
import { ActiveBoon, BoonChoice, GameState, Player, RibbonNode, ScrollDef, ShopItem } from './core/types';
import { InputManager } from './core/input';
import { lerp } from './core/iso';
import { loadSave, persistSave } from './core/save';
import { getUpgradeCost } from './data/meta';
import { pickRandomElement, rollBoonChoices } from './data/boons';
import { rollScrollChoices } from './data/scrolls';
import { sound } from './audio/soundEngine';
import { showToast, updateCombat } from './systems/combatSystem';
import { updateEnemies } from './systems/enemyAI';
import { ensureDoorsAfterModal, enterHub, tryInteract, updateRoomFlow } from './systems/roomManager';
import { drawArenaFloor, drawBackdrop, drawDestructible, drawDoor, drawHubStation, drawPickup } from './render/environmentRenderer';
import { drawEnemy, drawPlayer } from './render/characterRenderer';
import { drawGroundEffectsAndTelegraphs, drawParticlesAndText, drawProjectilesAndSlashes } from './render/vfxRenderer';
import { renderHud } from './ui/hud';
import { renderModal } from './ui/modals';

function makeRibbon(count: number): RibbonNode[] {
  return Array.from({ length: count }, () => ({ x: 0, y: 0, z: 44, px: 0, py: 0, pz: 44 }));
}

function createInitialState(): GameState {
  const save = loadSave();
  sound.muted = save.muted;

  const player: Player = {
    x: 0,
    y: 40,
    z: 0,
    vx: 0,
    vy: 0,
    aimAngle: 0,
    facingX: 1,
    facingY: 0,
    radius: 18,
    hp: 100 + save.upgrades.max_hp * 25,
    maxHp: 100 + save.upgrades.max_hp * 25,
    sandShield: 0,
    maxSandShield: 0,
    chakra: 100 + save.upgrades.chakra_flow * 30,
    maxChakra: 100 + save.upgrades.chakra_flow * 30,
    chakraRegenDelay: 0,
    weapon: save.selectedWeapon,
    comboStep: 0,
    comboResetTimer: 0,
    attackCooldown: 0,
    specialCooldown: 0,
    attackAnimTimer: 0,
    attackAnimDuration: 0.2,
    attackType: 'none',
    attackAngle: 0,
    chargingKind: 'none',
    chargeTime: 0,
    omegaThreshold: 0.42,
    dashCharges: save.upgrades.double_dash >= 1 ? 2 : 1,
    maxDashCharges: save.upgrades.double_dash >= 1 ? 2 : 1,
    dashRechargeTimer: 0,
    dashTimer: 0,
    dashDirX: 1,
    dashDirY: 0,
    postDashCritTimer: 0,
    invulnTimer: 0,
    hurtFlash: 0,
    perfectDodgeCooldown: 0,
    castCharges: 3,
    maxCastCharges: 3,
    castCooldown: 0,
    lodgedCastReturnTimers: [],
    callGauge: 0,
    callActiveTimer: 0,
    callTickTimer: 0,
    callElement: null,
    deathDefiances: save.upgrades.death_defiance,
    maxDeathDefiances: save.upgrades.death_defiance,
    walkCycle: 0,
    hitFlash: 0,
    ribbonA: makeRibbon(5),
    ribbonB: makeRibbon(5),
    afterimages: [],
    orbitOrbsTimer: 0,
    orbitOrbsAngle: 0,
    orbitOrbsCount: 0,
    woodRootCooldown: 0,
    katanaOrbitAngle: 0,
    shadowCloneTimer: 0,
    shadowCloneX: 0,
    shadowCloneY: 0,
    shadowCloneAngle: 0,
    windArcCount: 0,
    vampiricCount: 0,
  };

  return {
    phase: 'title',
    modal: 'title',
    paused: true,
    roomIndex: 0,
    totalRooms: 9,
    roomType: 'hub',
    roomCleared: true,
    waveIndex: 1,
    totalWaves: 1,
    waveSpawnQueue: [],
    waveSpawnTimer: 0,
    roomRewardType: 'boon',
    roomRewardSpawned: false,
    roomRewardClaimed: false,
    roomMistIntensity: 0,
    targetMistIntensity: 0,
    arena: { halfW: 360, halfH: 300, theme: 'konoha' },
    player,
    enemies: [],
    projectiles: [],
    hazards: [],
    destructibles: [],
    pickups: [],
    doors: [],
    stations: [],
    particles: [],
    slashes: [],
    bolts: [],
    floatingTexts: [],
    boons: [],
    scrolls: [],
    ryo: 0,
    runCrystals: 0,
    rerollsLeft: save.upgrades.reroll,
    scrollsOfferedCount: 0,
    currentBoonChoices: [],
    currentBoonElement: 'katon',
    currentScrollChoices: [],
    currentPomChoices: [],
    shopItems: [],
    currentBossId: null,
    camX: 0,
    camY: 0,
    shakeMag: 0,
    shakeTimer: 0,
    hitStopTimer: 0,
    timeScale: 1,
    timeScaleTimer: 0,
    ambientTime: 0,
    nextId: 1,
    runTimer: 0,
    stats: {
      damageDealt: 0,
      damageTaken: 0,
      enemiesDefeated: 0,
      perfectDodges: 0,
      duosTriggered: 0,
      crystalsEarned: 0,
      elapsedSec: 0,
      victory: false,
    },
    toast: null,
    interactPrompt: null,
    save,
    needsHudUpdate: true,
    transitionAlpha: 0,
    transitionDir: 0,
    pendingRoomTransition: null,
  };
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const hudRoot = document.getElementById('hud-root')!;
const modalRoot = document.getElementById('modal-root')!;

let viewW = window.innerWidth;
let viewH = window.innerHeight;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const state = createInitialState();
enterHub(state);
// Show Title overlay above the live rendered Konoha Courtyard!
state.phase = 'title';
state.modal = 'title';
state.paused = true;

function syncModal() {
  renderModal(modalRoot, state, {
    onStartFromTitle: () => {
      sound.unlock();
      sound.playDash(false);
      state.phase = 'hub';
      state.modal = 'none';
      state.paused = false;
      state.needsHudUpdate = true;
      syncModal();
      syncHud();
    },
    onSelectBoon: (choice: BoonChoice) => {
      applySelectedBoon(choice);
    },
    onRerollBoon: () => {
      if (state.rerollsLeft <= 0) return;
      state.rerollsLeft--;
      state.currentBoonChoices = rollBoonChoices(state, state.currentBoonElement, state.roomType === 'miniboss');
      sound.playBoonReveal(state.currentBoonChoices.some((c) => c.rarity === 'duo'));
      syncModal();
      syncHud();
    },
    onSelectScroll: (scroll: ScrollDef) => {
      state.scrolls.push(scroll.flag);
      state.modal = 'none';
      state.paused = false;
      sound.playBoonReveal(false);
      showToast(state, 'naruto', scroll.name, scroll.description, '#f59e0b', 3.0);
      ensureDoorsAfterModal(state);
      syncModal();
      syncHud();
    },
    onSelectPom: (boon: ActiveBoon) => {
      boon.level++;
      state.modal = 'none';
      state.paused = false;
      sound.playPickup();
      ensureDoorsAfterModal(state);
      syncModal();
      syncHud();
    },
    onBuyShopItem: (item: ShopItem) => {
      if (item.purchased || state.ryo < item.price) return;
      state.ryo -= item.price;
      item.purchased = true;
      sound.playPickup();
      if (item.kind === 'heal') {
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 50);
        state.player.chakra = Math.min(state.player.maxChakra, state.player.chakra + 30);
        showToast(state, 'system', 'Ichiraku Ramen', '+50 Can ve +30 Çakra yenilendi!', '#4ade80', 2.4);
      } else if (item.kind === 'max_hp') {
        state.player.maxHp += 25;
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
        showToast(state, 'system', 'Çakra Kalbi', '+25 Maksimum Can!', '#4ade80', 2.4);
      } else if (item.kind === 'boon') {
        const el = item.element ?? pickRandomElement();
        state.currentBoonElement = el;
        state.currentBoonChoices = rollBoonChoices(state, el, true);
        state.modal = 'boon';
        syncModal();
        syncHud();
        return;
      } else if (item.kind === 'pom') {
        const elig = state.boons.filter((b) => b.slot !== 'duo');
        if (elig.length > 0) {
          state.currentPomChoices = elig.slice(0, 3);
          state.modal = 'pom';
          syncModal();
          syncHud();
          return;
        }
      } else if (item.kind === 'scroll') {
        state.currentScrollChoices = rollScrollChoices(state.player.weapon, state.scrolls);
        state.modal = 'scroll';
        syncModal();
        syncHud();
        return;
      }
      syncModal();
      syncHud();
    },
    onBuyUpgrade: (id) => {
      const rank = state.save.upgrades[id] ?? 0;
      const cost = getUpgradeCost(id, rank);
      if (cost === null || state.save.crystals < cost) return;
      state.save.crystals -= cost;
      state.save.upgrades[id] = rank + 1;
      persistSave(state.save);
      // Apply immediately in Hub
      const p = state.player;
      p.maxHp = 100 + state.save.upgrades.max_hp * 25;
      p.hp = p.maxHp;
      p.maxChakra = 100 + state.save.upgrades.chakra_flow * 30;
      p.chakra = p.maxChakra;
      p.maxDashCharges = state.save.upgrades.double_dash >= 1 ? 2 : 1;
      p.dashCharges = p.maxDashCharges;
      p.maxDeathDefiances = state.save.upgrades.death_defiance;
      p.deathDefiances = p.maxDeathDefiances;
      sound.playBoonReveal(false);
      syncModal();
      syncHud();
    },
    onCloseModal: () => {
      state.modal = 'none';
      state.paused = false;
      ensureDoorsAfterModal(state);
      syncModal();
      syncHud();
    },
    onReturnToHub: () => {
      persistSave(state.save);
      enterHub(state);
      syncModal();
      syncHud();
    },
  });
}

function applySelectedBoon(choice: BoonChoice) {
  if (choice.isReplacement && choice.replacesBoon) {
    state.boons = state.boons.filter((b) => b.id !== choice.replacesBoon!.id);
  }
  const active: ActiveBoon = {
    id: choice.def.id,
    rarity: choice.rarity,
    level: 1,
    element: choice.def.element,
    secondaryElement: choice.def.secondaryElement,
    slot: choice.def.slot,
  };
  state.boons.push(active);
  if (!state.save.discoveredBoons.includes(active.id)) {
    state.save.discoveredBoons.push(active.id);
  }
  if (active.slot === 'duo' && !state.save.discoveredDuos.includes(active.id)) {
    state.save.discoveredDuos.push(active.id);
  }
  persistSave(state.save);

  // Instant Sand Shield equip when picking doton_shield
  if (active.id === 'doton_shield') {
    state.player.maxSandShield = 22;
    state.player.sandShield = 22;
  }

  sound.playBoonReveal(choice.rarity === 'duo');
  showToast(
    state,
    choice.rarity === 'duo' ? 'naruto' : (state.currentBoonElement === 'katon' ? 'itachi' : state.currentBoonElement === 'raiton' ? 'kakashi' : state.currentBoonElement === 'futon' ? 'minato' : state.currentBoonElement === 'suiton' ? 'tobirama' : 'gaara'),
    choice.rarity === 'duo' ? 'KEKKEİ GENKAİ!' : choice.def.name,
    choice.def.shortTag,
    choice.rarity === 'duo' ? '#5ef2c8' : '#e5b85c',
    2.6
  );

  state.modal = 'none';
  state.paused = false;
  ensureDoorsAfterModal(state);
  syncModal();
  syncHud();
}

function syncHud() {
  renderHud(
    hudRoot,
    state,
    () => {
      state.save.muted = !state.save.muted;
      sound.muted = state.save.muted;
      persistSave(state.save);
      syncHud();
    },
    () => {
      if (state.phase === 'title' || state.modal === 'boon' || state.modal === 'scroll' || state.modal === 'pom') return;
      if (state.modal === 'build') {
        state.modal = 'none';
        state.paused = false;
      } else if (state.modal === 'none') {
        state.modal = 'build';
        state.paused = true;
      }
      syncModal();
      syncHud();
    }
  );
}

const input = new InputManager(canvas, () => ({
  camX: state.camX,
  camY: state.camY,
  viewW,
  viewH,
}));

input.onToggleBuild = () => {
  if (state.phase === 'title' || state.modal === 'boon' || state.modal === 'scroll' || state.modal === 'pom') return;
  state.modal = state.modal === 'build' ? 'none' : 'build';
  state.paused = state.modal !== 'none';
  syncModal();
  syncHud();
};

input.onToggleMute = () => {
  state.save.muted = !state.save.muted;
  sound.muted = state.save.muted;
  persistSave(state.save);
  syncHud();
};

input.onEscape = () => {
  if (state.modal === 'chakra_web' || state.modal === 'build' || state.modal === 'shop') {
    state.modal = 'none';
    state.paused = false;
    syncModal();
    syncHud();
  }
};

input.onCanvasClick = (wx, wy) => {
  sound.unlock();
  if (state.modal === 'none' && (state.roomType === 'hub' || state.roomCleared)) {
    const did = tryInteract(state, (kind) => {
      state.modal = kind;
      state.paused = true;
      syncModal();
    }, wx, wy);
    if (did) syncHud();
  }
};

syncModal();
syncHud();

let lastTime = performance.now();
let hudAccum = 0;

function tick(now: number) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  state.ambientTime += rawDt;

  if (!state.paused && state.modal === 'none') {
    if (state.timeScaleTimer > 0) {
      state.timeScaleTimer -= rawDt;
      if (state.timeScaleTimer <= 0) state.timeScale = 1;
    }

    if (state.hitStopTimer > 0) {
      state.hitStopTimer -= rawDt;
    } else {
      const dt = rawDt * state.timeScale;
      if (state.phase === 'run') {
        state.runTimer += dt;
        const musicIntensity = state.roomType === 'boss' ? 2 : state.roomCleared ? 0 : 1;
        sound.tickMusic(rawDt, musicIntensity);
      }

      if (input.consume('interact')) {
        tryInteract(state, (kind) => {
          state.modal = kind;
          state.paused = true;
          syncModal();
        });
      }

      updateCombat(state, input, dt);
      updateEnemies(state, dt);
      updateRoomFlow(state, dt);
      updateVfx(dt);
    }

    // Smooth camera tracking with slight mouse look-ahead
    const lookX = (input.mouseScreenX - viewW * 0.5) * 0.14;
    const lookY = (input.mouseScreenY - viewH * 0.5) * 0.14;
    state.camX = lerp(state.camX, state.player.x + lookX, Math.min(1, rawDt * 7));
    state.camY = lerp(state.camY, state.player.y + lookY, Math.min(1, rawDt * 7));

    if (state.shakeTimer > 0) {
      state.shakeTimer -= rawDt;
      if (state.shakeTimer <= 0) state.shakeMag = 0;
    }

    if (state.toast) {
      state.toast.timer -= rawDt;
      if (state.toast.timer <= 0) {
        state.toast = null;
        state.needsHudUpdate = true;
      }
    }

    hudAccum += rawDt;
    if (state.needsHudUpdate || hudAccum >= 0.08) {
      syncHud();
      state.needsHudUpdate = false;
      hudAccum = 0;
    }

    if (state.modal !== 'none') {
      syncModal();
    }
  } else {
    // Gentle camera drift on title screen
    state.camX = Math.sin(state.ambientTime * 0.25) * 28;
    state.camY = Math.cos(state.ambientTime * 0.2) * 16;
  }

  render();
  requestAnimationFrame(tick);
}

function updateVfx(dt: number) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.z += pt.vz * dt;
    pt.vz -= pt.gravity * dt;
    if (pt.z < 0) {
      pt.z = 0;
      pt.vz = -pt.vz * 0.35;
    }
    if (pt.angle !== undefined && pt.vAngle) pt.angle += pt.vAngle * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.slashes.length - 1; i >= 0; i--) {
    state.slashes[i].life -= dt;
    if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
  }
  for (let i = state.bolts.length - 1; i >= 0; i--) {
    state.bolts[i].life -= dt;
    if (state.bolts[i].life <= 0) state.bolts.splice(i, 1);
  }
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt;
    ft.z += ft.vy * dt;
    ft.vy *= Math.pow(0.25, dt);
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }
  for (const d of state.destructibles) {
    d.hitFlash = Math.max(0, d.hitFlash - dt);
  }
}

function render() {
  ctx.save();
  if (state.shakeMag > 0 && state.shakeTimer > 0) {
    const sx = (Math.random() - 0.5) * 2 * state.shakeMag;
    const sy = (Math.random() - 0.5) * 2 * state.shakeMag;
    ctx.translate(sx, sy);
  }

  drawBackdrop(ctx, state, viewW, viewH);
  drawArenaFloor(ctx, state, viewW, viewH);
  drawGroundEffectsAndTelegraphs(ctx, state, viewW, viewH);

  // Depth-sorted entities (true isometric painter's algorithm: sort by wx + wy!)
  type DrawItem = { depth: number; draw: () => void };
  const items: DrawItem[] = [];

  for (const st of state.stations) {
    items.push({ depth: st.x + st.y, draw: () => drawHubStation(ctx, st, state, viewW, viewH) });
  }
  for (const d of state.doors) {
    items.push({ depth: d.x + d.y, draw: () => drawDoor(ctx, d, state, viewW, viewH) });
  }
  for (const prop of state.destructibles) {
    if (prop.hp <= 0) continue;
    items.push({ depth: prop.x + prop.y, draw: () => drawDestructible(ctx, prop, state, viewW, viewH) });
  }
  for (const pk of state.pickups) {
    items.push({ depth: pk.x + pk.y, draw: () => drawPickup(ctx, pk, state, viewW, viewH) });
  }
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    items.push({ depth: e.x + e.y, draw: () => drawEnemy(ctx, e, state, viewW, viewH) });
  }
  items.push({ depth: state.player.x + state.player.y, draw: () => drawPlayer(ctx, state.player, state, viewW, viewH) });

  items.sort((a, b) => a.depth - b.depth);
  for (const it of items) it.draw();

  drawProjectilesAndSlashes(ctx, state, viewW, viewH);
  drawParticlesAndText(ctx, state, viewW, viewH);
  ctx.restore();
}

requestAnimationFrame(tick);
