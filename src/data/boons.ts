import { ActiveBoon, BoonChoice, BoonDef, BoonSlot, ElementId, GameState, Rarity } from '../core/types';
import { ELEMENT_ORDER, MASTERS } from './portraits';

const RARITY_MULT: Record<Rarity, number> = {
  common: 1.0,
  rare: 1.28,
  epic: 1.56,
  heroic: 1.85,
  duo: 1.0,
};

export function boonPower(base: number, rarity: Rarity, level: number): number {
  const rm = RARITY_MULT[rarity] ?? 1;
  const lm = 1 + (Math.max(1, level) - 1) * 0.26;
  return Math.round(base * rm * lm);
}

export function pctPower(base: number, rarity: Rarity, level: number): number {
  const rm = RARITY_MULT[rarity] ?? 1;
  const lm = 1 + (Math.max(1, level) - 1) * 0.22;
  return Math.round(base * rm * lm);
}

export const BOONS: BoonDef[] = [
  // ===================== KATON (ITACHI) — 7 Boons =====================
  {
    id: 'katon_attack',
    name: 'Katon: Kızıl Darbe',
    element: 'katon',
    slot: 'attack',
    tier: 1,
    icon: '🔥',
    shortTag: 'Saldırı • Yanık',
    color: '#e84a2a',
    accentColor: '#ffb36b',
    baseValue: 25,
    statLabel: (r, l) => `+%${pctPower(25, r, l)} Hasar + Yanık`,
    description: (r, l) =>
      `Saldırıların +%${pctPower(25, r, l)} fazla hasar verir ve düşmana Yanık (her 0.5sn'de ${boonPower(7, r, l)} hasar, 5 katmana kadar) uygular.`,
  },
  {
    id: 'katon_special',
    name: 'Katon: Anka Özel',
    element: 'katon',
    slot: 'special',
    tier: 1,
    icon: '🐦',
    shortTag: 'Özel • 2x Yanık',
    color: '#e84a2a',
    accentColor: '#ffb36b',
    baseValue: 35,
    statLabel: (r, l) => `+%${pctPower(35, r, l)} Hasar + 2x Yanık`,
    description: (r, l) =>
      `Özel saldırın +%${pctPower(35, r, l)} hasar verir ve 2 katman Yanık (${boonPower(7, r, l)}/tık) bırakarak düşmanları kavurur.`,
  },
  {
    id: 'katon_dash',
    name: 'Katon: Alev İzi',
    element: 'katon',
    slot: 'dash',
    tier: 1,
    icon: '☄️',
    shortTag: 'Dash • Ateş Yolu',
    color: '#e84a2a',
    accentColor: '#ffb36b',
    baseValue: 18,
    statLabel: (r, l) => `İz: ${boonPower(18, r, l)}/sn + Yanık`,
    description: (r, l) =>
      `Shunshin Dash arkanda 2.2 saniye yanan alev izleri bırakır. Üzerindeki düşmanlar saniyede ${boonPower(18, r, l)} hasar ve Yanık alır.`,
  },
  {
    id: 'katon_cast',
    name: 'Amaterasu: Kara Mühür',
    element: 'katon',
    slot: 'cast',
    tier: 1,
    icon: '👁️',
    shortTag: 'Mühür • Kara Alev',
    color: '#e84a2a',
    accentColor: '#ffb36b',
    baseValue: 48,
    statLabel: (r, l) => `Patlama: ${boonPower(48, r, l)} + Kara Alev`,
    description: (r, l) =>
      `Fırlattığın Mühür ${boonPower(48, r, l)} hasarlı Kara Alev çemberi açar; içindekiler saniyede ${boonPower(16, r, l)} yanma hasarı alır.`,
  },
  {
    id: 'katon_call',
    name: 'Susanoo: Alev Kılıcı',
    element: 'katon',
    slot: 'call',
    tier: 1,
    icon: '👹',
    shortTag: 'Ultimate • Geniş Alev',
    color: '#e84a2a',
    accentColor: '#ffb36b',
    baseValue: 85,
    statLabel: (r, l) => `Çağrı: ${boonPower(85, r, l)}/sn Alev`,
    description: (r, l) =>
      `Çağrında çevreni dev Susanoo alev halkası sarar, %30 hız ve dokunulmazlık kazanırsın; çevrendekilere ${boonPower(85, r, l)}/sn hasar verir.`,
  },
  {
    id: 'katon_spread',
    name: 'Kül Bulaşması',
    element: 'katon',
    slot: 'passive',
    tier: 2,
    icon: '🌋',
    shortTag: 'Pasif • Zincir Yanık',
    color: '#e84a2a',
    accentColor: '#ffb36b',
    baseValue: 40,
    statLabel: (r, l) => `Ölümde ${boonPower(40, r, l)} Patlama`,
    requiresAnyOf: ['katon_attack', 'katon_special', 'katon_dash', 'katon_cast', 'katon_call'],
    description: (r, l) =>
      `Yanık etkisi altındaki bir düşman ölürse patlar, çevresine ${boonPower(40, r, l)} hasar verir ve 2 Yanık katmanı yayar.`,
  },
  {
    id: 'katon_burst',
    name: 'Alev Patlaması',
    element: 'katon',
    slot: 'passive',
    tier: 2,
    icon: '💥',
    shortTag: 'Pasif • 5 Katman İnfilak',
    color: '#e84a2a',
    accentColor: '#ffb36b',
    baseValue: 68,
    statLabel: (r, l) => `5x Yanık: ${boonPower(68, r, l)} Alan`,
    requiresAnyOf: ['katon_attack', 'katon_special', 'katon_dash', 'katon_cast', 'katon_call'],
    description: (r, l) =>
      `Bir düşman 5 Yanık katmanına ulaştığında anında infilak eder ve etrafına ${boonPower(68, r, l)} alan hasarı verir.`,
  },

  // ===================== RAITON (KAKASHI) — 7 Boons =====================
  {
    id: 'raiton_attack',
    name: 'Raiton: Zincir Kesik',
    element: 'raiton',
    slot: 'attack',
    tier: 1,
    icon: '⚡',
    shortTag: 'Saldırı • Zincir Şimşek',
    color: '#2dd4ff',
    accentColor: '#c2f4ff',
    baseValue: 14,
    statLabel: (r, l) => `Şimşek: ${boonPower(14, r, l)} (3 Sıçrama)`,
    description: (r, l) =>
      `Saldırıların 3 düşmana sıçrayan ${boonPower(14, r, l)} hasarlı zincir şimşek fırlatır ve Şok (Jolted) uygular.`,
  },
  {
    id: 'raiton_special',
    name: 'Raiton: Chidori Dalgası',
    element: 'raiton',
    slot: 'special',
    tier: 1,
    icon: '🌩️',
    shortTag: 'Özel • Gök Yıldırımı',
    color: '#2dd4ff',
    accentColor: '#c2f4ff',
    baseValue: 26,
    statLabel: (r, l) => `Yıldırım: ${boonPower(26, r, l)} + Şok`,
    description: (r, l) =>
      `Özel saldırının isabet ettiği her düşmana gökten ${boonPower(26, r, l)} hasarlı yıldırım düşer ve Şok uygular.`,
  },
  {
    id: 'raiton_dash',
    name: 'Raiton: Şok Adımı',
    element: 'raiton',
    slot: 'dash',
    tier: 1,
    icon: '💨',
    shortTag: 'Dash • Süper Şok',
    color: '#2dd4ff',
    accentColor: '#c2f4ff',
    baseValue: 24,
    statLabel: (r, l) => `Şok: ${boonPower(24, r, l)} (Kawarimi 2.5x)`,
    description: (r, l) =>
      `Dash attığın noktaya ${boonPower(24, r, l)} hasarlı şimşek çarpar. Kusursuz Kawarimi kaçışında 2.5 kat hasar verir!`,
  },
  {
    id: 'raiton_cast',
    name: 'Raiton: Şimşek Mührü',
    element: 'raiton',
    slot: 'cast',
    tier: 1,
    icon: '🔌',
    shortTag: 'Mühür • Sıçrayan Şok',
    color: '#2dd4ff',
    accentColor: '#c2f4ff',
    baseValue: 44,
    statLabel: (r, l) => `Mühür: ${boonPower(44, r, l)} (4 Sıçrama)`,
    description: (r, l) =>
      `Mühürün çarptığında ${boonPower(44, r, l)} hasar verir ve çevredeki 4 düşmana şimşek olarak sıçrayıp Şok uygular.`,
  },
  {
    id: 'raiton_call',
    name: 'Kirin: Fırtına İnişi',
    element: 'raiton',
    slot: 'call',
    tier: 1,
    icon: '🐉',
    shortTag: 'Ultimate • Kirin',
    color: '#2dd4ff',
    accentColor: '#c2f4ff',
    baseValue: 72,
    statLabel: (r, l) => `Yıldırım Başına ${boonPower(72, r, l)}`,
    description: (r, l) =>
      `Çağrında arena boyunca sürekli gökten dev Kirin yıldırımları düşer; her biri ${boonPower(72, r, l)} alan hasarı verir.`,
  },
  {
    id: 'raiton_jumps',
    name: 'Yüksek Voltaj',
    element: 'raiton',
    slot: 'passive',
    tier: 2,
    icon: '⛓️',
    shortTag: 'Pasif • +2 Sıçrama',
    color: '#2dd4ff',
    accentColor: '#c2f4ff',
    baseValue: 20,
    statLabel: (r, l) => `+${2 + (l > 1 ? l - 1 : 0)} Sıçrama, +%${pctPower(20, r, l)}`,
    requiresAnyOf: ['raiton_attack', 'raiton_special', 'raiton_dash', 'raiton_cast', 'raiton_call'],
    description: (r, l) =>
      `Tüm zincir şimşeklerin +${2 + (l > 1 ? l - 1 : 0)} ekstra düşmana sıçrar ve +%${pctPower(20, r, l)} fazla hasar verir.`,
  },
  {
    id: 'raiton_double',
    name: 'Çift Çarpma',
    element: 'raiton',
    slot: 'passive',
    tier: 2,
    icon: '✨',
    shortTag: 'Pasif • Çifte Yıldırım',
    color: '#2dd4ff',
    accentColor: '#c2f4ff',
    baseValue: 28,
    statLabel: (r, l) => `%${Math.min(65, pctPower(28, r, l))} Çifte Yıldırım`,
    requiresAnyOf: ['raiton_attack', 'raiton_special', 'raiton_dash', 'raiton_cast', 'raiton_call'],
    description: (r, l) =>
      `Yıldırım ve Şok efektlerin %${Math.min(65, pctPower(28, r, l))} ihtimalle iki kez vurur.`,
  },

  // ===================== FUTON (MINATO) — 7 Boons =====================
  {
    id: 'futon_attack',
    name: 'Futon: Keskin Kritik',
    element: 'futon',
    slot: 'attack',
    tier: 1,
    icon: '🌪️',
    shortTag: 'Saldırı • Yüksek Kritik',
    color: '#34e89e',
    accentColor: '#ffe285',
    baseValue: 18,
    statLabel: (r, l) => `+%${Math.min(48, pctPower(18, r, l))} Kritik + İşaret`,
    description: (r, l) =>
      `Saldırıların +%${Math.min(48, pctPower(18, r, l))} Kritik şansı (2.5x hasar) ve İşaretli etkisi kazanır (+%25 kritik şansı).`,
  },
  {
    id: 'futon_special',
    name: 'Futon: Rüzgar Bıçağı',
    element: 'futon',
    slot: 'special',
    tier: 1,
    icon: '🍃',
    shortTag: 'Özel • %24 Kritik',
    color: '#34e89e',
    accentColor: '#ffe285',
    baseValue: 24,
    statLabel: (r, l) => `+%${Math.min(58, pctPower(24, r, l))} Kritik, +%30 Hasar`,
    description: (r, l) =>
      `Özel saldırın +%30 hasar, +%${Math.min(58, pctPower(24, r, l))} Kritik şansı kazanır ve düşmanı İşaretler.`,
  },
  {
    id: 'futon_dash',
    name: 'Hiraishin: Sarı Flaş',
    element: 'futon',
    slot: 'dash',
    tier: 1,
    icon: '⚡',
    shortTag: 'Dash • Kritik Atılım',
    color: '#34e89e',
    accentColor: '#ffe285',
    baseValue: 30,
    statLabel: (r, l) => `Dash sonrası +%${Math.min(60, pctPower(30, r, l))} Kritik`,
    description: (r, l) =>
      `Dash sonrası 1.4 saniye boyunca tüm saldırıların +%${Math.min(60, pctPower(30, r, l))} Kritik şansı ve +%18 hız kazanır.`,
  },
  {
    id: 'futon_cast',
    name: 'Rasengan: İz Süren Mühür',
    element: 'futon',
    slot: 'cast',
    tier: 1,
    icon: '🌀',
    shortTag: 'Mühür • Güdümlü Küre',
    color: '#34e89e',
    accentColor: '#ffe285',
    baseValue: 54,
    statLabel: (r, l) => `Küresel ${boonPower(54, r, l)} + Kritik`,
    description: (r, l) =>
      `Mühürün en yakın düşmanı takip eden küçük bir Rasengan'a dönüşür; ${boonPower(54, r, l)} hasar ve yüksek Kritik şansı sunar.`,
  },
  {
    id: 'futon_call',
    name: 'Futon: Rasenshuriken',
    element: 'futon',
    slot: 'call',
    tier: 1,
    icon: '💫',
    shortTag: 'Ultimate • Dev Girdap',
    color: '#34e89e',
    accentColor: '#ffe285',
    baseValue: 110,
    statLabel: (r, l) => `Girdap: ${boonPower(110, r, l)} + Çekim`,
    description: (r, l) =>
      `Çağrında ileri fırlatılan dev bir Rasenshuriken düşmanları içine çeker ve saniyede ${boonPower(110, r, l)} kritik rüzgar hasarı verir.`,
  },
  {
    id: 'futon_support',
    name: 'Sarı Ok Desteği',
    element: 'futon',
    slot: 'passive',
    tier: 2,
    icon: '🏹',
    shortTag: 'Pasif • Güdümlü Ok',
    color: '#34e89e',
    accentColor: '#ffe285',
    baseValue: 14,
    statLabel: (r, l) => `Her Vuruş: ${boonPower(14, r, l)} Rüzgar Oku`,
    requiresAnyOf: ['futon_attack', 'futon_special', 'futon_dash', 'futon_cast', 'futon_call'],
    description: (r, l) =>
      `Saldırı, Özel veya Mühür kullandığında yakındaki düşmana otomatik kilitlenen ${boonPower(14, r, l)} hasarlı bir rüzgar oku fırlatır.`,
  },
  {
    id: 'futon_crit_master',
    name: 'Ölümcül Rüzgar',
    element: 'futon',
    slot: 'passive',
    tier: 2,
    icon: '🎯',
    shortTag: 'Pasif • +%60 Kritik Hasar',
    color: '#34e89e',
    accentColor: '#ffe285',
    baseValue: 60,
    statLabel: (r, l) => `+%${pctPower(60, r, l)} Kritik Hasar + 8 Çakra`,
    requiresAnyOf: ['futon_attack', 'futon_special', 'futon_dash', 'futon_cast', 'futon_call'],
    description: (r, l) =>
      `Kritik vuruş hasarın +%${pctPower(60, r, l)} artar ve her kritik vuruş sana +8 Çakra yeniler.`,
  },

  // ===================== SUITON (TOBIRAMA) — 7 Boons =====================
  {
    id: 'suiton_attack',
    name: 'Suiton: Gelgit Darbesi',
    element: 'suiton',
    slot: 'attack',
    tier: 1,
    icon: '🌊',
    shortTag: 'Saldırı • Geri İtme',
    color: '#3b82f6',
    accentColor: '#93e5ff',
    baseValue: 45,
    statLabel: (r, l) => `+%${pctPower(45, r, l)} Hasar + Geri İtme`,
    description: (r, l) =>
      `Saldırıların +%${pctPower(45, r, l)} yüksek hasar verir, düşmanı sertçe geri iter ve Sırılsıklam (-%30 hız) bırakır.`,
  },
  {
    id: 'suiton_special',
    name: 'Suiton: Tazyikli Dalga',
    element: 'suiton',
    slot: 'special',
    tier: 1,
    icon: '💧',
    shortTag: 'Özel • Yüksek İtiş',
    color: '#3b82f6',
    accentColor: '#93e5ff',
    baseValue: 55,
    statLabel: (r, l) => `+%${pctPower(55, r, l)} Hasar + Sırılsıklam`,
    description: (r, l) =>
      `Özel saldırın +%${pctPower(55, r, l)} hasar verir ve geniş dalga itişiyle düşmanları duvarlara sürükler.`,
  },
  {
    id: 'suiton_dash',
    name: 'Suiton: Köpük Patlaması',
    element: 'suiton',
    slot: 'dash',
    tier: 1,
    icon: '🫧',
    shortTag: 'Dash • Su Çarpışı',
    color: '#3b82f6',
    accentColor: '#93e5ff',
    baseValue: 32,
    statLabel: (r, l) => `Çevreye ${boonPower(32, r, l)} Dalga`,
    description: (r, l) =>
      `Dash attığın yerde yüksek tazyikli su halkası patlar: ${boonPower(32, r, l)} hasar, güçlü geri itme ve Sırılsıklam.`,
  },
  {
    id: 'suiton_cast',
    name: 'Suiton: Girdap Mührü',
    element: 'suiton',
    slot: 'cast',
    tier: 1,
    icon: '🌀',
    shortTag: 'Mühür • Çeken Girdap',
    color: '#3b82f6',
    accentColor: '#93e5ff',
    baseValue: 48,
    statLabel: (r, l) => `Girdap: ${boonPower(48, r, l)} + Sırılsıklam`,
    description: (r, l) =>
      `Mühürün düştüğü yerde düşmanları merkeze çeken ve Sırılsıklam bırakan ${boonPower(48, r, l)} hasarlı bir su girdabı açar.`,
  },
  {
    id: 'suiton_call',
    name: 'Suiton: Su Ejderhası',
    element: 'suiton',
    slot: 'call',
    tier: 1,
    icon: '🐲',
    shortTag: 'Ultimate • Dalga Sürüşü',
    color: '#3b82f6',
    accentColor: '#93e5ff',
    baseValue: 92,
    statLabel: (r, l) => `Ejderha: ${boonPower(92, r, l)}/sn + Zırhsız`,
    description: (r, l) =>
      `Dokunulmaz dev bir Su Ejderhasına dönüşüp düşmanları ezip sürükler, ${boonPower(92, r, l)}/sn hasar verirsin.`,
  },
  {
    id: 'suiton_wallslam',
    name: 'Kırılan Dalga',
    element: 'suiton',
    slot: 'passive',
    tier: 2,
    icon: '🧱',
    shortTag: 'Pasif • Duvar Çarpması',
    color: '#3b82f6',
    accentColor: '#93e5ff',
    baseValue: 55,
    statLabel: (r, l) => `Duvar Çarpması: +${boonPower(55, r, l)}`,
    requiresAnyOf: ['suiton_attack', 'suiton_special', 'suiton_dash', 'suiton_cast', 'suiton_call'],
    description: (r, l) =>
      `Geri ittiğin düşman arena kenarına veya bir sütuna çarptığında ezilir ve +${boonPower(55, r, l)} ek alan hasarı alır.`,
  },
  {
    id: 'suiton_vuln',
    name: 'Derin Akıntı',
    element: 'suiton',
    slot: 'passive',
    tier: 2,
    icon: '💰',
    shortTag: 'Pasif • Sırılsıklam & Ryo',
    color: '#3b82f6',
    accentColor: '#93e5ff',
    baseValue: 25,
    statLabel: (r, l) => `+%${pctPower(25, r, l)} Hasar + %25 Ganimet`,
    requiresAnyOf: ['suiton_attack', 'suiton_special', 'suiton_dash', 'suiton_cast', 'suiton_call'],
    description: (r, l) =>
      `Sırılsıklam düşmanlar +%${pctPower(25, r, l)} fazla hasar alır ve yenildiklerinde %25 daha fazla Ryo/Kristal bırakırlar.`,
  },

  // ===================== DOTON (GAARA) — 7 Boons =====================
  {
    id: 'doton_attack',
    name: 'Doton: Kum Saptırma',
    element: 'doton',
    slot: 'attack',
    tier: 1,
    icon: '🛡️',
    shortTag: 'Saldırı • Saptırma',
    color: '#eab308',
    accentColor: '#fde68a',
    baseValue: 30,
    statLabel: (r, l) => `+%${pctPower(30, r, l)} Hasar + Saptır`,
    description: (r, l) =>
      `Saldırıların +%${pctPower(30, r, l)} hasar verir, düşman mermilerini geri yansıtır ve Zayıf (-%30 düşman hasarı) uygular.`,
  },
  {
    id: 'doton_special',
    name: 'Doton: Kaya Kalkanı',
    element: 'doton',
    slot: 'special',
    tier: 1,
    icon: '🪨',
    shortTag: 'Özel • Saptır & Zayıf',
    color: '#eab308',
    accentColor: '#fde68a',
    baseValue: 40,
    statLabel: (r, l) => `+%${pctPower(40, r, l)} Hasar + Saptır`,
    description: (r, l) =>
      `Özel saldırın +%${pctPower(40, r, l)} hasar verir, çarptığı mermileri yansıtır ve düşmanı Zayıflatır.`,
  },
  {
    id: 'doton_dash',
    name: 'Doton: Kum Duvarı',
    element: 'doton',
    slot: 'dash',
    tier: 1,
    icon: '🏜️',
    shortTag: 'Dash • Mermi Yansıt',
    color: '#eab308',
    accentColor: '#fde68a',
    baseValue: 26,
    statLabel: (r, l) => `Dash Yansıt + ${boonPower(26, r, l)} Hasar`,
    description: (r, l) =>
      `Dash sırasında içinden geçtiğin düşman mermilerini yansıtır ve temas ettiklerine ${boonPower(26, r, l)} hasar + Zayıf verirsin.`,
  },
  {
    id: 'doton_cast',
    name: 'Doton: Taş Kapanı',
    element: 'doton',
    slot: 'cast',
    tier: 1,
    icon: '⛰️',
    shortTag: 'Mühür • Sarsıntı',
    color: '#eab308',
    accentColor: '#fde68a',
    baseValue: 52,
    statLabel: (r, l) => `Kapan: ${boonPower(52, r, l)} + Sabitleme`,
    description: (r, l) =>
      `Mühürün düştüğü yerde kaya tuzakları patlatır; ${boonPower(52, r, l)} hasar verir, düşmanları 1.5sn kilitler ve Zayıflatır.`,
  },
  {
    id: 'doton_call',
    name: 'Mutlak Savunma: Shukaku',
    element: 'doton',
    slot: 'call',
    tier: 1,
    icon: '⏳',
    shortTag: 'Ultimate • Kum Zırhı',
    color: '#eab308',
    accentColor: '#fde68a',
    baseValue: 40,
    statLabel: (r, l) => `Tam Kalkan + %${pctPower(40, r, l)} Hasar`,
    description: (r, l) =>
      `Çağrında tam dokunulmazlık kazanırsın, çevrendeki tüm mermiler geri fırlar ve hasarın +%${pctPower(40, r, l)} artar.`,
  },
  {
    id: 'doton_reflect',
    name: 'Geri Tepme Zırhı',
    element: 'doton',
    slot: 'passive',
    tier: 2,
    icon: '🔄',
    shortTag: 'Pasif • +%80 Yansıtma',
    color: '#eab308',
    accentColor: '#fde68a',
    baseValue: 80,
    statLabel: (r, l) => `Yansıyan +%${pctPower(80, r, l)} Hasar + Kırılgan`,
    requiresAnyOf: ['doton_attack', 'doton_special', 'doton_dash', 'doton_cast', 'doton_call'],
    description: (r, l) =>
      `Saptırdığın mermiler düşmanlara +%${pctPower(80, r, l)} fazla hasar verir ve düşman Zırhını hızla parçalar.`,
  },
  {
    id: 'doton_shield',
    name: 'Altın Kum Örtüsü',
    element: 'doton',
    slot: 'passive',
    tier: 2,
    icon: '🔰',
    shortTag: 'Pasif • Yenilenen Kalkan',
    color: '#eab308',
    accentColor: '#fde68a',
    baseValue: 22,
    statLabel: (r, l) => `Oda başı +${boonPower(22, r, l)} Kum Kalkanı`,
    requiresAnyOf: ['doton_attack', 'doton_special', 'doton_dash', 'doton_cast', 'doton_call'],
    description: (r, l) =>
      `Her oda başında kendini yenileyen ${boonPower(22, r, l)} Kum Kalkanı kazanırsın ve tüm hasarlara %15 direnç eklersin.`,
  },

  // ===================== 6 KEKKEİ GENKAİ (DUO BOONS) =====================
  {
    id: 'duo_hyoton',
    name: 'Hyōton: Buzul İnfilakı',
    duoName: 'BUZ ELEMENTİ',
    element: 'futon',
    secondaryElement: 'suiton',
    slot: 'duo',
    tier: 3,
    icon: '❄️',
    shortTag: 'Kekkei Genkai • Futon + Suiton',
    color: '#5ef2ff',
    accentColor: '#ffffff',
    baseValue: 42,
    statLabel: () => `Dondurma (1.4sn) + 6 Buz Parçası`,
    description: () =>
      `Sırılsıklam bir düşmana Kritik vurduğunda Buz Kristali patlaması oluşur: 1.4sn dondurur ve 6 delici buz parçası (42 hasar) saçar!`,
  },
  {
    id: 'duo_yoton',
    name: 'Yōton: Magma Havuzu',
    duoName: 'LAV ELEMENTİ',
    element: 'katon',
    secondaryElement: 'doton',
    slot: 'duo',
    tier: 3,
    icon: '🌋',
    shortTag: 'Kekkei Genkai • Katon + Doton',
    color: '#ff6a26',
    accentColor: '#ffe073',
    baseValue: 34,
    statLabel: () => `5sn Lav Havuzu • 2x Yanık + Zayıf`,
    description: () =>
      `Dash ve Mühür kullandığın yerde 5 saniyelik Lav Havuzları oluşur. İçindekiler saniyede 34 hasar, 2x Yanık ve Zayıf alır!`,
  },
  {
    id: 'duo_ranton',
    name: 'Ranton: Kara Lazer Sirki',
    duoName: 'FIRTINA ELEMENTİ',
    element: 'raiton',
    secondaryElement: 'suiton',
    slot: 'duo',
    tier: 3,
    icon: '⛈️',
    shortTag: 'Kekkei Genkai • Raiton + Suiton',
    color: '#38bdf8',
    accentColor: '#f0abfc',
    baseValue: 38,
    statLabel: () => `2 Güdümlü Kara Yıldırım Lazeri`,
    description: () =>
      `Geri itme veya Suiton etkisi uyguladığında en yakın düşmanlara 2 adet güdümlü Kara Yıldırım lazeri (38 hasar) ateşlersin!`,
  },
  {
    id: 'duo_shakuton',
    name: 'Shakuton: Kavuran Küreler',
    duoName: 'KAVURMA ELEMENTİ',
    element: 'katon',
    secondaryElement: 'futon',
    slot: 'duo',
    tier: 3,
    icon: '☄️',
    shortTag: 'Kekkei Genkai • Katon + Futon',
    color: '#ff8a30',
    accentColor: '#a7f3d0',
    baseValue: 32,
    statLabel: () => `3 Dönen Kritik Ateş Küresi`,
    description: () =>
      `Yanık bir düşmana vurduğunda etrafında 6 saniye dönen 3 Kavurma Ateş Küresi oluşur; her biri %35 kritik şanslı 32 hasar verir!`,
  },
  {
    id: 'duo_mokuton',
    name: 'Mokuton: Köklerin Hükmü',
    duoName: 'TAHTA ELEMENTİ',
    element: 'suiton',
    secondaryElement: 'doton',
    slot: 'duo',
    tier: 3,
    icon: '🌳',
    shortTag: 'Kekkei Genkai • Suiton + Doton',
    color: '#4ade80',
    accentColor: '#fde68a',
    baseValue: 3,
    statLabel: () => `1.5sn Kök Sabitleme + 3 Can`,
    description: () =>
      `Geri itme veya mermi saptırma tetiklediğinde yerden Tahta Kökler fırlar: yakındakileri 1.5sn sabitler ve +3 Can yeniler (3sn bekleme)!`,
  },
  {
    id: 'duo_jiton',
    name: 'Jiton: Yıldırım Kesiği',
    duoName: 'FIRTINA KESİĞİ',
    element: 'raiton',
    secondaryElement: 'futon',
    slot: 'duo',
    tier: 3,
    icon: '⚡',
    shortTag: 'Kekkei Genkai • Raiton + Futon',
    color: '#7df9ff',
    accentColor: '#fde047',
    baseValue: 55,
    statLabel: () => `Şimşek Kritik + Ekstra Yıldırım`,
    description: () =>
      `Zincir Şimşek ve Şok efektlerin artık Kritik vurabilir (%22)! Ayrıca yaptığın HER Kritik vuruş düşmana 55 hasarlı gök yıldırımı indirir!`,
  },
];

export const BOON_MAP: Record<string, BoonDef> = Object.fromEntries(
  BOONS.map((b) => [b.id, b])
);

export function getBoon(state: GameState, id: string): ActiveBoon | undefined {
  return state.boons.find((b) => b.id === id);
}

export function getSlotBoon(state: GameState, slot: BoonSlot): ActiveBoon | undefined {
  if (slot === 'passive' || slot === 'duo') return undefined;
  return state.boons.find((b) => b.slot === slot);
}

export function hasElement(state: GameState, el: ElementId): boolean {
  return state.boons.some((b) => b.element === el && b.slot !== 'duo');
}

export function getEligibleDuos(state: GameState): BoonDef[] {
  const owned = new Set(state.boons.map((b) => b.id));
  return BOONS.filter((b) => {
    if (b.slot !== 'duo' || owned.has(b.id) || !b.secondaryElement) return false;
    return hasElement(state, b.element) && hasElement(state, b.secondaryElement);
  });
}

function rollRarity(isMiniBoss: boolean, isHighRarity: boolean): Rarity {
  const r = Math.random();
  if (isMiniBoss) {
    if (r < 0.14) return 'heroic';
    if (r < 0.56) return 'epic';
    return 'rare';
  }
  if (isHighRarity) {
    if (r < 0.10) return 'heroic';
    if (r < 0.42) return 'epic';
    if (r < 0.85) return 'rare';
    return 'common';
  }
  if (r < 0.06) return 'epic';
  if (r < 0.36) return 'rare';
  return 'common';
}

function upgradeRarity(r: Rarity): Rarity {
  if (r === 'common') return 'rare';
  if (r === 'rare') return 'epic';
  if (r === 'epic') return 'heroic';
  return r;
}

export function rollBoonChoices(
  state: GameState,
  element: ElementId,
  forceHighRarity = false
): BoonChoice[] {
  const ownedIds = new Set(state.boons.map((b) => b.id));
  const choices: BoonChoice[] = [];

  // 1) Check eligible Kekkei Genkai duo boons touching this element (or any eligible on high rarity)
  const eligibleDuos = getEligibleDuos(state).filter(
    (d) => forceHighRarity || d.element === element || d.secondaryElement === element
  );
  if (eligibleDuos.length > 0 && (forceHighRarity || Math.random() < 0.72)) {
    const duo = eligibleDuos[Math.floor(Math.random() * eligibleDuos.length)];
    choices.push({
      def: duo,
      rarity: 'duo',
      isReplacement: false,
    });
  }

  // 2) Gather candidate boons for this element
  const candidates = BOONS.filter((b) => {
    if (b.slot === 'duo') return false;
    if (b.element !== element) return false;
    if (ownedIds.has(b.id)) return false;
    if (b.tier === 2 && b.requiresAnyOf) {
      return b.requiresAnyOf.some((req) => ownedIds.has(req));
    }
    return true;
  });

  // Separate unowned core slots vs replacements vs passives
  const preferred: BoonDef[] = [];
  const replacements: BoonDef[] = [];
  for (const c of candidates) {
    if (c.slot !== 'passive') {
      const existing = getSlotBoon(state, c.slot);
      if (existing) {
        replacements.push(c);
      } else {
        preferred.push(c);
      }
    } else {
      preferred.push(c);
    }
  }

  // Shuffle helper
  const shuffle = <T,>(arr: T[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  shuffle(preferred);
  shuffle(replacements);

  const pool = [...preferred, ...replacements];
  const isMiniBoss = state.roomType === 'miniboss';

  for (const def of pool) {
    if (choices.length >= 3) break;
    if (choices.some((ch) => ch.def.id === def.id)) continue;
    const existing = getSlotBoon(state, def.slot);
    let rarity = rollRarity(isMiniBoss, forceHighRarity);
    if (existing) {
      rarity = upgradeRarity(existing.rarity);
    }
    choices.push({
      def,
      rarity,
      isReplacement: !!existing,
      replacesBoon: existing,
    });
  }

  // Fallback: if player already owns everything in this element, offer Poms (level-ups) disguised as upgrades
  if (choices.length === 0) {
    const anyOther = BOONS.filter((b) => b.slot !== 'duo' && !ownedIds.has(b.id));
    shuffle(anyOther);
    for (const def of anyOther.slice(0, 3)) {
      const existing = getSlotBoon(state, def.slot);
      choices.push({
        def,
        rarity: rollRarity(isMiniBoss, forceHighRarity),
        isReplacement: !!existing,
        replacesBoon: existing,
      });
    }
  }

  return choices.slice(0, 3);
}

export function pickRandomElement(exclude?: ElementId): ElementId {
  const pool = exclude ? ELEMENT_ORDER.filter((e) => e !== exclude) : ELEMENT_ORDER;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getMasterQuote(element: ElementId, hasDuo: boolean): string {
  const m = MASTERS[element];
  if (hasDuo) return m.duoQuip;
  return m.quips[Math.floor(Math.random() * m.quips.length)];
}
