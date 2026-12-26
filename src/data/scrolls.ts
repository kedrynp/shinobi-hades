import { ScrollDef, ScrollFlag, WeaponId } from '../core/types';

export const SCROLLS: ScrollDef[] = [
  // ===================== KUNAI & FUMA SHURIKEN (6) =====================
  {
    id: 'scroll_fan_5',
    weapon: 'kunai',
    name: 'Beşli Fuma Yelpazesi',
    icon: '✺',
    flag: 'fanShuriken5',
    shortTag: 'Özel • 5 Shuriken',
    description: 'Özel saldırın tek dev shuriken yerine yelpaze şeklinde 3 (Ω: 5) delici Fuma Shuriken fırlatır.',
  },
  {
    id: 'scroll_shadow_clone',
    weapon: 'kunai',
    name: 'Gölge Klon Kombosu',
    icon: '👥',
    flag: 'shadowCloneCombo',
    shortTag: 'Saldırı • Kage Bunshin',
    description: 'Kombonun 3. vuruşunda arkandan bir Gölge Klon belirip hedefe +%70 hasarlı eşzamanlı darbe indirir!',
  },
  {
    id: 'scroll_boomerang_pull',
    weapon: 'kunai',
    name: 'Çekici Bumerang',
    icon: '🧲',
    flag: 'boomerangPull',
    shortTag: 'Özel • Geri Çekiş',
    description: 'Dönen Fuma Shurikenler dönüşte çarptığı düşmanları sana doğru çeker ve +%35 fazla hasar verir.',
  },
  {
    id: 'scroll_rapid_kunai',
    weapon: 'kunai',
    name: 'Seri Kunai Fırlatışı',
    icon: '⚡',
    flag: 'rapidKunaiShot',
    shortTag: 'Saldırı • +%30 Hız',
    description: 'İkiz Kunai saldırı hızın +%30 artar ve her vuruşta ileri ekstra keskin bir kunai fırlatır.',
  },
  {
    id: 'scroll_fast_rasengan',
    weapon: 'kunai',
    name: 'Odama Rasengan',
    icon: '🌀',
    flag: 'fastBigRasengan',
    shortTag: 'Ω • Hızlı & Dev',
    description: 'Omega Rasengan %40 daha hızlı dolar, yarıçapı +%45 büyür ve +%35 hasar verir.',
  },
  {
    id: 'scroll_twin_dash',
    weapon: 'kunai',
    name: 'Çift Gölgeli Atılım',
    icon: '⚔️',
    flag: 'twinDashStrike',
    shortTag: 'Dash-Strike • 2x Darbe',
    description: 'Dash-Strike saldırın +%65 hasar verir ve iki çapraz kesik birden oluşturur.',
  },

  // ===================== ÇAKRA KATANA (6) =====================
  {
    id: 'scroll_katana_wave',
    weapon: 'katana',
    name: 'Uzaktan Çakra Kesiği',
    icon: '🌊',
    flag: 'katanaWave',
    shortTag: 'Saldırı • Işın Dalgası',
    description: 'Katananın her savruluşu ileriye 18 hasarlı delici bir çakra bıçak dalgası gönderir.',
  },
  {
    id: 'scroll_orbiting_blades',
    weapon: 'katana',
    name: 'Yörüngedeki Çakra Bıçakları',
    icon: '💫',
    flag: 'orbitingBlades',
    shortTag: 'Özel • 2 Dönen Kılıç',
    description: 'Özel saldırın etrafında 4 saniye dönen 2 kesici çakra bıçağı oluşturur.',
  },
  {
    id: 'scroll_world_splitter',
    weapon: 'katana',
    name: 'Dünya Yaran Son Vuruş',
    icon: '💥',
    flag: 'worldSplitter',
    shortTag: 'Kombo • %110 Final',
    description: 'Kombonun 3. kesişi +%110 hasar verir ve vurduğu düşmanları sersemletir.',
  },
  {
    id: 'scroll_vampiric_edge',
    weapon: 'katana',
    name: 'Kan Emici Namlu',
    icon: '🩸',
    flag: 'vampiricEdge',
    shortTag: 'Pasif • Can Yenileme',
    description: 'Öldürdüğün her 6 düşmanda veya Boss\'a indirdiğin her 15 vuruşta +4 Can yenilersin.',
  },
  {
    id: 'scroll_swift_iaido',
    weapon: 'katana',
    name: 'Yıldırım Iaido',
    icon: '⚡',
    flag: 'swiftIaido',
    shortTag: 'Ω • Hızlı Şarj',
    description: 'Katana Omega şarj süresi %38 kısalır ve Omega kesiği 12 Çakra daha az tüketir.',
  },
  {
    id: 'scroll_double_nova',
    weapon: 'katana',
    name: 'Yankılı Çakra Nova',
    icon: '💥',
    flag: 'doubleNova',
    shortTag: 'Özel • 2x Şok',
    description: 'Özel saldırın ve Omega Nova kısa bir gecikmeyle +%65 hasarlı ikinci bir şok halkası patlatır.',
  },
];

export function rollScrollChoices(weapon: WeaponId, owned: ScrollFlag[]): ScrollDef[] {
  const pool = SCROLLS.filter((s) => s.weapon === weapon && !owned.includes(s.flag));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}
