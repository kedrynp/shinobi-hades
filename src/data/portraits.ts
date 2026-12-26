import narutoUrl from '../assets/portraits/naruto.webp';
import itachiUrl from '../assets/portraits/itachi.webp';
import kakashiUrl from '../assets/portraits/kakashi.webp';
import minatoUrl from '../assets/portraits/minato.webp';
import tobiramaUrl from '../assets/portraits/tobirama.webp';
import gaaraUrl from '../assets/portraits/gaara.webp';
import zabuzaUrl from '../assets/portraits/zabuza.webp';
import { ElementId } from '../core/types';

export const PORTRAITS = {
  naruto: narutoUrl,
  itachi: itachiUrl,
  kakashi: kakashiUrl,
  minato: minatoUrl,
  tobirama: tobiramaUrl,
  gaara: gaaraUrl,
  zabuza: zabuzaUrl,
} as const;

export interface MasterProfile {
  id: 'itachi' | 'kakashi' | 'minato' | 'tobirama' | 'gaara';
  element: ElementId;
  name: string;
  title: string;
  elementLabel: string;
  symbol: string;
  color: string;
  accent: string;
  glow: string;
  portrait: string;
  quips: string[];
  duoQuip: string;
}

export const ELEMENT_ORDER: ElementId[] = ['katon', 'raiton', 'futon', 'suiton', 'doton'];

export const MASTERS: Record<ElementId, MasterProfile> = {
  katon: {
    id: 'itachi',
    element: 'katon',
    name: 'Itachi Uchiha',
    title: 'Kızıl Alevlerin Ustası',
    elementLabel: 'Katon • Ateş',
    symbol: '炎',
    color: '#e84a2a',
    accent: '#ffb36b',
    glow: 'rgba(232, 74, 42, 0.45)',
    portrait: itachiUrl,
    quips: [
      'Alevim sönmez. Gerçeği yakarak gör, Naruto.',
      'Korkuyu değil, ateşi kontrol et. Bu sana güç verecek.',
      'Her gölgenin içinde bir kıvılcım saklıdır. Onu serbest bırak.',
    ],
    duoQuip: 'İki elementin uyumu... Gerçek bir Kekkei Genkai doğdu.',
  },
  raiton: {
    id: 'kakashi',
    element: 'raiton',
    name: 'Kakashi Hatake',
    title: 'Kopya Ninja',
    elementLabel: 'Raiton • Yıldırım',
    symbol: '雷',
    color: '#2dd4ff',
    accent: '#c2f4ff',
    glow: 'rgba(45, 212, 255, 0.45)',
    portrait: kakashiUrl,
    quips: [
      'Zamanlama her şeydir. Şimşek gibi vur, iz bırakmadan kaybol.',
      'Bakalım bu yeni Chidori tekniğini nasıl kullanacaksın, Naruto.',
      'Aynı numaraya iki kez düşme. Raiton hızına güven.',
    ],
    duoQuip: 'Hoş kombinasyon. İki farklı doğa dönüşümünü birleştirdin!',
  },
  futon: {
    id: 'minato',
    element: 'futon',
    name: 'Minato Namikaze',
    title: 'Konoha\'nın Sarı Şimşeği',
    elementLabel: 'Futon • Rüzgar',
    symbol: '風',
    color: '#34e89e',
    accent: '#ffe285',
    glow: 'rgba(52, 232, 158, 0.45)',
    portrait: minatoUrl,
    quips: [
      'Rüzgarın keskinliği, hızınla birleştiğinde durdurulamaz olur.',
      'İyi gidiyorsun! Çakranı tek bir noktaya odakla ve bırak.',
      'Savaş alanında bir anlık tereddüt bile fazladır. İleri atıl!',
    ],
    duoQuip: 'İnanılmaz... Bu birleşimle rüzgarın yeni bir çağını açıyorsun!',
  },
  suiton: {
    id: 'tobirama',
    element: 'suiton',
    name: 'Tobirama Senju',
    title: 'İkinci Hokage',
    elementLabel: 'Suiton • Su',
    symbol: '水',
    color: '#3b82f6',
    accent: '#93e5ff',
    glow: 'rgba(59, 130, 246, 0.45)',
    portrait: tobiramaUrl,
    quips: [
      'Su sadece akmaz; önüne çıkanı ezer ve sürükler!',
      'Düşmanını duvara çarp. Zayıflığa yer bırakma.',
      'Gerçek bir shinobi çevresini kendi silahına dönüştürür.',
    ],
    duoQuip: 'Kusursuz bir element birleşimi. Savaşın akışı değişti!',
  },
  doton: {
    id: 'gaara',
    element: 'doton',
    name: 'Gaara',
    title: 'Kumun Koruyucusu',
    elementLabel: 'Doton • Toprak',
    symbol: '土',
    color: '#eab308',
    accent: '#fde68a',
    glow: 'rgba(234, 179, 8, 0.42)',
    portrait: gaaraUrl,
    quips: [
      'Kum seni koruyacak. Saldırılarını düşmanın kendisine çevir.',
      'Kırılmayan bir irade, taştan daha serttir.',
      'Zırhını kuşanan shinobi asla geri adım atmaz.',
    ],
    duoQuip: 'Kumun ve yeni elementin birleşimi düşmanlarını ezecek.',
  },
};

export function getRarityLabel(rarity: string): string {
  switch (rarity) {
    case 'common': return 'Yaygın';
    case 'rare': return 'Nadir';
    case 'epic': return 'Destansı';
    case 'heroic': return 'Kahramansı';
    case 'duo': return 'KEKKEİ GENKAİ';
    default: return rarity;
  }
}

export function getRarityColor(rarity: string): string {
  switch (rarity) {
    case 'common': return '#b8c0cc';
    case 'rare': return '#4da6ff';
    case 'epic': return '#c06bff';
    case 'heroic': return '#ff6b4a';
    case 'duo': return '#5ef2c8';
    default: return '#e5b85c';
  }
}
