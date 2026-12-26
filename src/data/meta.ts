import { MetaUpgradeDef, MetaUpgradeId, ShopItem } from '../core/types';
import { pickRandomElement } from './boons';
import { MASTERS } from './portraits';

export const META_UPGRADES: MetaUpgradeDef[] = [
  {
    id: 'death_defiance',
    name: 'Kawarimi Direnci',
    icon: '🪵',
    description: 'Öldüğünde kütük değiştirerek %50 Can ile yeniden doğarsın (Hades Death Defiance).',
    maxRank: 3,
    costs: [25, 65, 140],
    valueLabel: (rank) => `${rank} / 3 Hak`,
  },
  {
    id: 'double_dash',
    name: 'Çift Shunshin',
    icon: '💨',
    description: 'Arka arkaya 2 kez kesintisiz Dash atabilir ve düşman saldırılarından çıkabilirsin.',
    maxRank: 1,
    costs: [30],
    valueLabel: (rank) => (rank >= 1 ? '2 Dash Aktif' : '1 Dash'),
  },
  {
    id: 'max_hp',
    name: 'Uzumaki Yaşam Gücü',
    icon: '❤️',
    description: 'Her koşuya +25 daha fazla Maksimum Can ile başlarsın.',
    maxRank: 4,
    costs: [15, 30, 55, 90],
    valueLabel: (rank) => `+${rank * 25} Can (${100 + rank * 25})`,
  },
  {
    id: 'dual_status',
    name: 'Elemental Çöküş Ustalığı',
    icon: '☯️',
    description: 'Düşmanda 2 farklı element etkisi varken verilen bonus hasar çarpanını büyütür.',
    maxRank: 3,
    costs: [20, 45, 80],
    valueLabel: (rank) => `+%${40 + rank * 5} Bonus`,
  },
  {
    id: 'reroll',
    name: 'Kader Mührü',
    icon: '🎲',
    description: 'Nimet seçim ekranında beğenmediğin seçenekleri yeniden zar atarak değiştirir.',
    maxRank: 3,
    costs: [20, 50, 95],
    valueLabel: (rank) => `${rank} Yeniden Zar`,
  },
  {
    id: 'chakra_flow',
    name: 'Çakra Akışı',
    icon: '💠',
    description: 'Maksimum Çakranı +30 artırır ve Çakra yenilenme hızını +%35 güçlendirir.',
    maxRank: 3,
    costs: [15, 35, 70],
    valueLabel: (rank) => `${100 + rank * 30} Çakra • +%${rank * 35}`,
  },
];

export function getUpgradeCost(id: MetaUpgradeId, currentRank: number): number | null {
  const def = META_UPGRADES.find((u) => u.id === id);
  if (!def || currentRank >= def.maxRank) return null;
  return def.costs[currentRank] ?? null;
}

export function generateShopItems(hasScrollAvailable: boolean): ShopItem[] {
  const boonEl = pickRandomElement();
  const master = MASTERS[boonEl];
  const items: ShopItem[] = [
    {
      id: 'shop_ramen',
      name: 'Ichiraku Miso Ramen',
      icon: '🍜',
      description: 'Anında +50 Can yeniler ve 30 Çakra doldurur.',
      price: 55,
      purchased: false,
      kind: 'heal',
    },
    {
      id: 'shop_boon',
      name: `${master.name} Nimeti`,
      icon: master.symbol,
      description: `${master.elementLabel} ustasından yüksek nadirlikte bir Nimet seç.`,
      price: 110,
      purchased: false,
      kind: 'boon',
      element: boonEl,
    },
    {
      id: 'shop_pom',
      name: 'Çakra Parşömeni (+1 Sv)',
      icon: '📜',
      description: 'Mevcut bir Nimetinin seviyesini +1 yükseltir.',
      price: 85,
      purchased: false,
      kind: 'pom',
    },
    {
      id: 'shop_heart',
      name: 'Çakra Kalbi (+25 Can)',
      icon: '💖',
      description: 'Koşu boyunca Maksimum Canını +25 artırır ve iyileştirir.',
      price: 90,
      purchased: false,
      kind: 'max_hp',
    },
  ];
  if (hasScrollAvailable) {
    items.push({
      id: 'shop_scroll',
      name: 'Yasak Silah Parşömeni',
      icon: '📕',
      description: 'Silahının vuruş şeklini değiştiren özel bir yükseltme seç.',
      price: 145,
      purchased: false,
      kind: 'scroll',
    });
  }
  return items;
}
