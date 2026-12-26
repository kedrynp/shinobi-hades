export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type WeaponId = 'kunai' | 'katana';

export type ElementId = 'katon' | 'raiton' | 'futon' | 'suiton' | 'doton';

export type BoonSlot = 'attack' | 'special' | 'dash' | 'cast' | 'call' | 'passive' | 'duo';

export type Rarity = 'common' | 'rare' | 'epic' | 'heroic' | 'duo';

export type StatusType = 'burn' | 'jolted' | 'marked' | 'soaked' | 'weak';

export type RoomType = 'hub' | 'combat' | 'miniboss' | 'shop' | 'boss';

export type RewardType = 'boon' | 'scroll' | 'pom' | 'heart' | 'ryo' | 'crystal' | 'shop';

export type EnemyKind =
  | 'dummy'
  | 'mist_genin'
  | 'anbu_archer'
  | 'demon_bruiser'
  | 'mist_clone'
  | 'haku'
  | 'zabuza';

export type ModalKind =
  | 'none'
  | 'title'
  | 'boon'
  | 'scroll'
  | 'pom'
  | 'shop'
  | 'chakra_web'
  | 'build'
  | 'summary'
  | 'pause';

export interface RibbonNode {
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
}

export interface StatusInstance {
  type: StatusType;
  stacks: number;
  duration: number;
  maxDuration: number;
  tickTimer: number;
  sourcePower: number;
  sourceElement: ElementId;
}

export interface ActiveBoon {
  id: string;
  rarity: Rarity;
  level: number;
  element: ElementId;
  secondaryElement?: ElementId;
  slot: BoonSlot;
}

export interface BoonDef {
  id: string;
  name: string;
  element: ElementId;
  secondaryElement?: ElementId;
  slot: BoonSlot;
  tier: 1 | 2 | 3; // 3 = Duo Kekkei Genkai
  icon: string;
  shortTag: string;
  description: (rarity: Rarity, level: number) => string;
  baseValue: number;
  statLabel: (rarity: Rarity, level: number) => string;
  requiresAnyOf?: string[];
  color: string;
  accentColor: string;
  duoName?: string;
}

export interface ScrollDef {
  id: string;
  weapon: WeaponId;
  name: string;
  icon: string;
  flag: ScrollFlag;
  description: string;
  shortTag: string;
}

export type ScrollFlag =
  | 'fanShuriken5'
  | 'shadowCloneCombo'
  | 'boomerangPull'
  | 'rapidKunaiShot'
  | 'fastBigRasengan'
  | 'twinDashStrike'
  | 'katanaWave'
  | 'orbitingBlades'
  | 'worldSplitter'
  | 'vampiricEdge'
  | 'swiftIaido'
  | 'doubleNova';

export interface MetaUpgradeDef {
  id: MetaUpgradeId;
  name: string;
  icon: string;
  description: string;
  maxRank: number;
  costs: number[];
  valueLabel: (rank: number) => string;
}

export type MetaUpgradeId =
  | 'death_defiance'
  | 'double_dash'
  | 'max_hp'
  | 'dual_status'
  | 'reroll'
  | 'chakra_flow';

export interface MetaSave {
  crystals: number;
  upgrades: Record<MetaUpgradeId, number>;
  runsAttempted: number;
  runsCleared: number;
  bestTimeSec: number | null;
  discoveredBoons: string[];
  discoveredDuos: string[];
  selectedWeapon: WeaponId;
  muted: boolean;
}

export interface Player {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  aimAngle: number;
  facingX: number;
  facingY: number;
  radius: number;

  hp: number;
  maxHp: number;
  sandShield: number;
  maxSandShield: number;
  chakra: number;
  maxChakra: number;
  chakraRegenDelay: number;

  weapon: WeaponId;
  comboStep: number;
  comboResetTimer: number;
  attackCooldown: number;
  specialCooldown: number;
  attackAnimTimer: number;
  attackAnimDuration: number;
  attackType: 'none' | 'attack' | 'dash_strike' | 'omega_attack' | 'special' | 'omega_special' | 'cast' | 'call';
  attackAngle: number;

  chargingKind: 'none' | 'attack' | 'special';
  chargeTime: number;
  omegaThreshold: number;

  dashCharges: number;
  maxDashCharges: number;
  dashRechargeTimer: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  postDashCritTimer: number;
  invulnTimer: number;
  hurtFlash: number;
  perfectDodgeCooldown: number;

  castCharges: number;
  maxCastCharges: number;
  castCooldown: number;
  lodgedCastReturnTimers: number[];

  callGauge: number; // 0..100
  callActiveTimer: number;
  callTickTimer: number;
  callElement: ElementId | null;

  deathDefiances: number;
  maxDeathDefiances: number;

  walkCycle: number;
  hitFlash: number;
  ribbonA: RibbonNode[];
  ribbonB: RibbonNode[];
  afterimages: Array<{ x: number; y: number; angle: number; alpha: number; color: string }>;
  orbitOrbsTimer: number;
  orbitOrbsAngle: number;
  orbitOrbsCount: number;
  woodRootCooldown: number;
  katanaOrbitAngle: number;
  shadowCloneTimer: number;
  shadowCloneX: number;
  shadowCloneY: number;
  shadowCloneAngle: number;
  windArcCount: number;
  vampiricCount: number;
}

export interface EnemyAttackTelegraph {
  kind: 'circle' | 'cone' | 'line' | 'dash';
  x: number;
  y: number;
  angle: number;
  radius: number;
  length: number;
  width: number;
  progress: number; // 0..1
  duration: number;
  damage: number;
  color: string;
  label?: string;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  speed: number;
  damage: number;
  facingX: number;
  facingY: number;
  aimAngle: number;
  walkCycle: number;

  isBoss: boolean;
  isMiniBoss: boolean;
  phase: 1 | 2 | 3;
  phaseInvulnTimer: number;
  triggeredPhase2: boolean;
  triggeredPhase3: boolean;

  state: 'idle' | 'chase' | 'windup' | 'attack' | 'recover' | 'stagger' | 'teleport';
  stateTimer: number;
  attackPattern: number;
  telegraph: EnemyAttackTelegraph | null;
  attackCooldown: number;

  statuses: Partial<Record<StatusType, StatusInstance>>;
  lodgedCasts: number;
  frozenTimer: number;
  snaredTimer: number;
  hitFlash: number;
  scale: number;
  comboKnockbackVx: number;
  comboKnockbackVy: number;
  wallSlamCooldown: number;

  // Dummy DPS tracking
  dummyDamageWindow: Array<{ t: number; dmg: number }>;
  dummyLastHitTimer: number;

  // Haku mirror index
  mirrorIndex: number;
  // Zabuza dash target
  dashTargetX: number;
  dashTargetY: number;
  mistAlpha: number;
}

export interface Projectile {
  id: number;
  owner: 'player' | 'enemy';
  kind:
    | 'fuma'
    | 'fuma_omega'
    | 'cast_seal'
    | 'wind_arrow'
    | 'ice_shard'
    | 'black_laser'
    | 'katana_wave'
    | 'rasengan_proj'
    | 'rasenshuriken'
    | 'water_dragon'
    | 'enemy_senbon'
    | 'enemy_ice_senbon'
    | 'enemy_shuriken'
    | 'enemy_water_dragon'
    | 'enemy_orb';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  accent: string;
  life: number;
  maxLife: number;
  pierce: number;
  hitIds: Set<number>;
  returning?: boolean;
  returnToPlayer?: boolean;
  element?: ElementId;
  deflected?: boolean;
  homing?: boolean;
  rotation: number;
  pullStrength?: number;
  isCrit?: boolean;
  isCast?: boolean;
  orbitAngle?: number;
  orbitRadius?: number;
  isOrbiting?: boolean;
}

export interface HazardZone {
  id: number;
  kind: 'fire_trail' | 'lava_pool' | 'bind_ring' | 'whirlpool' | 'stone_trap' | 'ice_mirror' | 'water_ring' | 'wood_roots' | 'lightning_telegraph' | 'amaterasu';
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  damage: number;
  color: string;
  owner: 'player' | 'enemy';
  hp?: number;
  maxHp?: number;
  element?: ElementId;
}

export interface Destructible {
  id: number;
  kind: 'pillar' | 'barrel' | 'lantern';
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  solid: boolean;
  hitFlash: number;
  height: number;
}

export interface Pickup {
  id: number;
  kind: 'cast_seal' | 'ryo' | 'crystal' | 'hp_dumpling' | 'room_reward';
  x: number;
  y: number;
  z: number;
  vz: number;
  value: number;
  rewardType?: RewardType;
  element?: ElementId;
  life: number;
  bobOffset: number;
  magnet: boolean;
}

export interface DoorOption {
  id: number;
  x: number;
  y: number;
  label: string;
  subLabel: string;
  rewardType: RewardType;
  element?: ElementId;
  nextRoomType: RoomType;
  locked: boolean;
  isHubStart?: boolean;
  angle: number;
}

export interface HubStation {
  id: 'weapon_rack' | 'chakra_web' | 'gate';
  x: number;
  y: number;
  radius: number;
  label: string;
  prompt: string;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'spark' | 'smoke' | 'ring' | 'leaf' | 'ember' | 'shard' | 'drop' | 'log';
  angle?: number;
  vAngle?: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  z: number;
  angle: number;
  arc: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  coreColor: string;
  kind: 'arc' | 'thrust' | 'rasengan' | 'nova' | 'shockwave';
  flip?: boolean;
}

export interface LightningBolt {
  points: Vec3[];
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface FloatingText {
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  vy: number;
  isCrit?: boolean;
  isStatus?: boolean;
}

export interface ShopItem {
  id: string;
  name: string;
  icon: string;
  description: string;
  price: number;
  purchased: boolean;
  kind: 'heal' | 'boon' | 'pom' | 'scroll' | 'max_hp';
  element?: ElementId;
}

export interface BoonChoice {
  def: BoonDef;
  rarity: Rarity;
  isReplacement: boolean;
  replacesBoon?: ActiveBoon;
}

export interface ToastMessage {
  speakerId?: 'naruto' | 'itachi' | 'kakashi' | 'minato' | 'tobirama' | 'gaara' | 'zabuza' | 'system';
  speakerName: string;
  text: string;
  color: string;
  timer: number;
  maxTimer: number;
}

export interface ArenaConfig {
  halfW: number;
  halfH: number;
  theme: 'konoha' | 'bridge' | 'forest' | 'mist' | 'shop';
}

export interface RunStats {
  damageDealt: number;
  damageTaken: number;
  enemiesDefeated: number;
  perfectDodges: number;
  duosTriggered: number;
  crystalsEarned: number;
  elapsedSec: number;
  victory: boolean;
}

export interface GameState {
  phase: 'title' | 'hub' | 'run' | 'gameover';
  modal: ModalKind;
  paused: boolean;
  roomIndex: number; // 0 = hub, 1..9 = Land of Waves
  totalRooms: number;
  roomType: RoomType;
  roomCleared: boolean;
  waveIndex: number;
  totalWaves: number;
  waveSpawnQueue: Array<EnemyKind>;
  waveSpawnTimer: number;
  roomRewardType: RewardType;
  roomRewardElement?: ElementId;
  roomRewardSpawned: boolean;
  roomRewardClaimed: boolean;
  roomMistIntensity: number;
  targetMistIntensity: number;

  arena: ArenaConfig;
  player: Player;
  enemies: Enemy[];
  projectiles: Projectile[];
  hazards: HazardZone[];
  destructibles: Destructible[];
  pickups: Pickup[];
  doors: DoorOption[];
  stations: HubStation[];
  particles: Particle[];
  slashes: SlashEffect[];
  bolts: LightningBolt[];
  floatingTexts: FloatingText[];

  boons: ActiveBoon[];
  scrolls: ScrollFlag[];
  ryo: number;
  runCrystals: number;
  rerollsLeft: number;
  scrollsOfferedCount: number;
  currentBoonChoices: BoonChoice[];
  currentBoonElement: ElementId;
  currentScrollChoices: ScrollDef[];
  currentPomChoices: ActiveBoon[];
  shopItems: ShopItem[];
  currentBossId: number | null;

  camX: number;
  camY: number;
  shakeMag: number;
  shakeTimer: number;
  hitStopTimer: number;
  timeScale: number;
  timeScaleTimer: number;
  ambientTime: number;
  nextId: number;
  runTimer: number;
  stats: RunStats;
  toast: ToastMessage | null;
  interactPrompt: string | null;
  save: MetaSave;
  needsHudUpdate: boolean;
  transitionAlpha: number;
  transitionDir: number; // -1 fade in, 1 fade out
  pendingRoomTransition: (() => void) | null;
}
