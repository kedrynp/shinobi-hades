import { WeaponId } from '../core/types';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  subtitle: string;
  icon: string;
  description: string;
  comboDamages: [number, number, number];
  comboCooldowns: [number, number, number];
  comboRanges: [number, number, number];
  comboArcs: [number, number, number];
  dashStrikeDamage: number;
  dashStrikeRange: number;
  specialDamage: number;
  specialCooldown: number;
  omegaAttackCost: number;
  omegaAttackDamage: number;
  omegaSpecialCost: number;
  omegaSpecialDamage: number;
  color: string;
  accent: string;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  kunai: {
    id: 'kunai',
    name: 'İkiz Kunai & Fuma Shuriken',
    subtitle: 'Yıldırım Hızı & Bumerang Bıçak',
    icon: '⚔️',
    description:
      'Hızlı 3\'lü yakın kombo ve geri dönen dev Fuma Shuriken. Basılı tutunca (Ω) Rasengan Patlaması veya 3\'lü Dev Fuma Fırtınası açar.',
    comboDamages: [16, 19, 28],
    comboCooldowns: [0.16, 0.16, 0.28],
    comboRanges: [84, 86, 98],
    comboArcs: [1.55, 1.55, 2.1],
    dashStrikeDamage: 24,
    dashStrikeRange: 108,
    specialDamage: 26,
    specialCooldown: 0.34,
    omegaAttackCost: 20,
    omegaAttackDamage: 68,
    omegaSpecialCost: 25,
    omegaSpecialDamage: 36,
    color: '#ff9b42',
    accent: '#fff3cf',
  },
  katana: {
    id: 'katana',
    name: 'Çakra Katana',
    subtitle: 'Geniş Kesiş & Şok Dalgası',
    icon: '🗡️',
    description:
      'Ağır ve geniş menzilli 3\'lü kılıç kombosu ile Çakra Şok Dalgası. Basılı tutunca (Ω) Hilal Çakra Kesiği veya Üçlü Iaido Nova patlatır.',
    comboDamages: [28, 34, 52],
    comboCooldowns: [0.26, 0.26, 0.38],
    comboRanges: [122, 128, 146],
    comboArcs: [2.15, 2.25, 2.75],
    dashStrikeDamage: 38,
    dashStrikeRange: 142,
    specialDamage: 40,
    specialCooldown: 0.44,
    omegaAttackCost: 20,
    omegaAttackDamage: 88,
    omegaSpecialCost: 25,
    omegaSpecialDamage: 48,
    color: '#57d6ff',
    accent: '#e0faff',
  },
};
