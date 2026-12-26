import { ActiveBoon, BoonChoice, GameState, ScrollDef, ShopItem } from '../core/types';
import { BOON_MAP, getMasterQuote, rollBoonChoices } from '../data/boons';
import { getUpgradeCost, META_UPGRADES } from '../data/meta';
import { getRarityColor, getRarityLabel, MASTERS, PORTRAITS } from '../data/portraits';
import { SCROLLS } from '../data/scrolls';
import { WEAPONS } from '../data/weapons';

export interface ModalCallbacks {
  onStartFromTitle: () => void;
  onSelectBoon: (choice: BoonChoice) => void;
  onRerollBoon: () => void;
  onSelectScroll: (scroll: ScrollDef) => void;
  onSelectPom: (boon: ActiveBoon) => void;
  onBuyShopItem: (item: ShopItem) => void;
  onBuyUpgrade: (id: typeof META_UPGRADES[number]['id']) => void;
  onCloseModal: () => void;
  onReturnToHub: () => void;
}

export function renderModal(root: HTMLElement, state: GameState, cb: ModalCallbacks) {
  if (state.modal === 'none') {
    root.classList.remove('active');
    root.innerHTML = '';
    return;
  }
  root.classList.add('active');

  if (state.modal === 'title') {
    root.innerHTML = `
      <div class="title-overlay">
        <div class="title-stage">
          <div class="title-portrait-card">
            <img src="${PORTRAITS.naruto}" alt="Naruto Uzumaki" />
            <div class="card-caption">Naruto Uzumaki</div>
          </div>
          <div class="title-center">
            <div class="title-eyebrow">Hades 1 &amp; 2 Hibrit • Anime Roguelike</div>
            <h1 class="title-logo">SHINOBI HADES<span>Dalga Ülkesi • Faz 1</span></h1>
            <p class="title-sub">
              Hızlı tempolu 2.5D izometrik dövüş, 5 element ustası, 6 ikili Kekkei Genkai sinerjisi,
              Yasak Silah Parşömenleri ve Sis Şeytanı Zabuza'ya karşı destansı bir koşu!
            </p>
            <div class="title-features">
              <span>⚔️ 2 Silah + Ω Teknikleri</span>
              <span>🔥 35 Element Nimeti</span>
              <span>☯️ 6 Kekkei Genkai (Duo)</span>
              <span>📜 12 Yasak Parşömen</span>
            </div>
            <button class="btn-primary" id="btn-start-game">Oyuna Başla (Konoha Üssü)</button>
          </div>
          <div class="title-portrait-card boss">
            <img src="${PORTRAITS.zabuza}" alt="Zabuza Momochi" />
            <div class="card-caption" style="color:#5ef2c8">Boss: Zabuza Momochi</div>
          </div>
        </div>
      </div>
    `;
    root.querySelector('#btn-start-game')?.addEventListener('click', cb.onStartFromTitle);
    return;
  }

  if (state.modal === 'boon') {
    const master = MASTERS[state.currentBoonElement];
    const hasDuo = state.currentBoonChoices.some((c) => c.rarity === 'duo');
    const quote = getMasterQuote(state.currentBoonElement, hasDuo);

    const cardsHtml = state.currentBoonChoices
      .map((c, idx) => {
        const isDuo = c.rarity === 'duo';
        const rColor = getRarityColor(c.rarity);
        const rLabel = getRarityLabel(c.rarity);
        const oldDef = c.replacesBoon ? BOON_MAP[c.replacesBoon.id] : null;
        return `
          <button class="boon-card ${isDuo ? 'duo' : ''}" data-boon-idx="${idx}">
            <div class="boon-card-icon" style="border-color:${rColor}">${c.def.icon}</div>
            <div class="boon-card-body">
              <div class="boon-card-top">
                <span class="boon-card-name" style="color:${isDuo ? '#5ef2c8' : '#fff8ec'}">${c.def.name}</span>
                <span class="rarity-tag" style="color:${rColor}">${rLabel}</span>
              </div>
              <div class="boon-card-stat">${c.def.statLabel(c.rarity, 1)}</div>
              <div class="boon-card-desc">${c.def.description(c.rarity, 1)}</div>
              ${oldDef ? `<div class="boon-replace-note">⇄ Değişim: "${oldDef.name}" yerine geçer (+1 Nadirlik Bonusu!)</div>` : ''}
            </div>
          </button>
        `;
      })
      .join('');

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="boon-modal">
          <div class="boon-master-col">
            <div class="boon-portrait-frame" style="border-color:${master.color}; box-shadow:0 0 28px ${master.glow}">
              <img src="${master.portrait}" alt="${master.name}" />
            </div>
            <h2 class="master-name">${master.name}</h2>
            <div class="master-title" style="color:${master.color}">${master.elementLabel} • ${master.title}</div>
            <p class="master-quote">"${quote}"</p>
          </div>
          <div class="boon-cards-col">
            <div class="modal-header">
              <h3 class="modal-title">${hasDuo ? '☯️ Kekkei Genkai Keşfedildi!' : 'Bir Nimet Seç'}</h3>
              <button class="btn-secondary" id="btn-reroll-boon" ${state.rerollsLeft <= 0 ? 'disabled' : ''}>
                🎲 Kader Mührü (${state.rerollsLeft})
              </button>
            </div>
            ${cardsHtml}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-boon-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-boon-idx'));
        const choice = state.currentBoonChoices[idx];
        if (choice) cb.onSelectBoon(choice);
      });
    });
    root.querySelector('#btn-reroll-boon')?.addEventListener('click', cb.onRerollBoon);
    return;
  }

  if (state.modal === 'scroll') {
    const cards = state.currentScrollChoices
      .map(
        (s, idx) => `
          <button class="boon-card" data-scroll-idx="${idx}" style="border-color:#f59e0b">
            <div class="boon-card-icon" style="border-color:#f59e0b">${s.icon}</div>
            <div class="boon-card-body">
              <div class="boon-card-top">
                <span class="boon-card-name">${s.name}</span>
                <span class="rarity-tag" style="color:#f59e0b">YASAK PARŞÖMEN</span>
              </div>
              <div class="boon-card-stat">${s.shortTag}</div>
              <div class="boon-card-desc">${s.description}</div>
            </div>
          </button>
        `
      )
      .join('');

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="panel-modal">
          <div class="modal-header">
            <h3 class="modal-title">📜 Yasak Silah Parşömeni (${WEAPONS[state.player.weapon].name})</h3>
          </div>
          ${cards || '<div class="upgrade-desc">Bu silah için tüm parşömenler açıldı.</div>'}
        </div>
      </div>
    `;
    root.querySelectorAll('[data-scroll-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = state.currentScrollChoices[Number(btn.getAttribute('data-scroll-idx'))];
        if (s) cb.onSelectScroll(s);
      });
    });
    return;
  }

  if (state.modal === 'pom') {
    const cards = state.currentPomChoices
      .map((b, idx) => {
        const def = BOON_MAP[b.id];
        if (!def) return '';
        return `
          <button class="boon-card" data-pom-idx="${idx}">
            <div class="boon-card-icon" style="border-color:${MASTERS[b.element].color}">${def.icon}</div>
            <div class="boon-card-body">
              <div class="boon-card-top">
                <span class="boon-card-name">${def.name} (Sv.${b.level} → Sv.${b.level + 1})</span>
                <span class="rarity-tag" style="color:${getRarityColor(b.rarity)}">${getRarityLabel(b.rarity)}</span>
              </div>
              <div class="boon-card-stat">${def.statLabel(b.rarity, b.level + 1)}</div>
              <div class="boon-card-desc">${def.description(b.rarity, b.level + 1)}</div>
            </div>
          </button>
        `;
      })
      .join('');

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="panel-modal">
          <div class="modal-header">
            <h3 class="modal-title">📜 Çakra Parşömeni — Nimet Yükselt (+1 Seviye)</h3>
          </div>
          ${cards}
        </div>
      </div>
    `;
    root.querySelectorAll('[data-pom-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.currentPomChoices[Number(btn.getAttribute('data-pom-idx'))];
        if (b) cb.onSelectPom(b);
      });
    });
    return;
  }

  if (state.modal === 'shop') {
    const items = state.shopItems
      .map(
        (it, idx) => `
          <div class="upgrade-card">
            <div class="upgrade-card-top">
              <span>${it.icon} ${it.name}</span>
              <span style="color:#facc15">両 ${it.price}</span>
            </div>
            <div class="upgrade-desc">${it.description}</div>
            <button class="btn-secondary" data-shop-idx="${idx}" ${it.purchased || state.ryo < it.price ? 'disabled' : ''}>
              ${it.purchased ? 'Satın Alındı' : state.ryo < it.price ? 'Yetersiz Ryo' : 'Satın Al'}
            </button>
          </div>
        `
      )
      .join('');

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="panel-modal">
          <div class="modal-header">
            <h3 class="modal-title">🍜 Ichiraku Ramen &amp; Kaçak Tüccar</h3>
            <div style="display:flex;align-items:center;gap:12px">
              <strong style="color:#facc15">両 ${state.ryo}</strong>
              <button class="btn-secondary" id="btn-close-modal">Kapat</button>
            </div>
          </div>
          <div class="grid-2">${items}</div>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-shop-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = state.shopItems[Number(btn.getAttribute('data-shop-idx'))];
        if (it) cb.onBuyShopItem(it);
      });
    });
    root.querySelector('#btn-close-modal')?.addEventListener('click', cb.onCloseModal);
    return;
  }

  if (state.modal === 'chakra_web') {
    const totalCrystals = state.save.crystals;
    const cards = META_UPGRADES.map((u) => {
      const rank = state.save.upgrades[u.id] ?? 0;
      const cost = getUpgradeCost(u.id, rank);
      const canBuy = cost !== null && totalCrystals >= cost;
      return `
        <div class="upgrade-card">
          <div class="upgrade-card-top">
            <span>${u.icon} ${u.name}</span>
            <span style="color:#5ef2c8;font-size:12px">${u.valueLabel(rank)}</span>
          </div>
          <div class="upgrade-desc">${u.description}</div>
          <button class="btn-secondary" data-up-id="${u.id}" ${!canBuy ? 'disabled' : ''}>
            ${cost === null ? 'MAKSİMUM' : `晶 ${cost} — Yükselt`}
          </button>
        </div>
      `;
    }).join('');

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="panel-modal">
          <div class="modal-header">
            <h3 class="modal-title">💠 Çakra Ağı — Kalıcı Geliştirmeler</h3>
            <div style="display:flex;align-items:center;gap:12px">
              <strong style="color:#7dd3fc">晶 ${totalCrystals} Kristal</strong>
              <button class="btn-secondary" id="btn-close-modal">Kapat [Esc]</button>
            </div>
          </div>
          <div class="grid-2">${cards}</div>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-up-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-up-id') as typeof META_UPGRADES[number]['id'];
        cb.onBuyUpgrade(id);
      });
    });
    root.querySelector('#btn-close-modal')?.addEventListener('click', cb.onCloseModal);
    return;
  }

  if (state.modal === 'build') {
    const boonsHtml = state.boons
      .map((b) => {
        const def = BOON_MAP[b.id];
        if (!def) return '';
        return `
          <div class="upgrade-card" style="border-color:${b.slot === 'duo' ? '#5ef2c8' : MASTERS[b.element].color}">
            <div class="upgrade-card-top">
              <span>${def.icon} ${def.name} ${b.slot !== 'duo' ? `(Sv.${b.level})` : ''}</span>
              <span class="rarity-tag" style="color:${getRarityColor(b.rarity)}">${getRarityLabel(b.rarity)}</span>
            </div>
            <div class="upgrade-desc">${def.description(b.rarity, b.level)}</div>
          </div>
        `;
      })
      .join('');

    const scrollsHtml = state.scrolls
      .map((fl) => {
        const def = SCROLLS.find((s) => s.flag === fl);
        return def
          ? `<div class="upgrade-card" style="border-color:#f59e0b"><div class="upgrade-card-top"><span>${def.icon} ${def.name}</span><span style="color:#f59e0b;font-size:11px">PARŞÖMEN</span></div><div class="upgrade-desc">${def.description}</div></div>`
          : '';
      })
      .join('');

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="panel-modal">
          <div class="modal-header">
            <h3 class="modal-title">Aktif Build Özeti • ${WEAPONS[state.player.weapon].name}</h3>
            <button class="btn-secondary" id="btn-close-modal">Kapat [Tab]</button>
          </div>
          <div class="upgrade-desc" style="color:#5ef2c8">
            <strong>Elemental Çöküş Bonusu:</strong> Bir düşmanda 2 farklı element etkisi biriktiğinde <strong>+%${40 + state.save.upgrades.dual_status * 5} hasar!</strong>
          </div>
          <div class="grid-2">${boonsHtml || '<div class="upgrade-desc">Henüz Nimet seçilmedi.</div>'}${scrollsHtml}</div>
        </div>
      </div>
    `;
    root.querySelector('#btn-close-modal')?.addEventListener('click', cb.onCloseModal);
    return;
  }

  if (state.modal === 'summary') {
    const win = state.stats.victory;
    const mins = Math.floor(state.stats.elapsedSec / 60);
    const secs = Math.floor(state.stats.elapsedSec % 60);
    const timeStr = `${mins}:${String(secs).padStart(2, '0')}`;
    const duoCount = state.boons.filter((b) => b.slot === 'duo').length;

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="panel-modal" style="border-color:${win ? '#5ef2c8' : '#ef4444'}">
          <div class="modal-header">
            <h3 class="modal-title" style="color:${win ? '#5ef2c8' : '#ff6b6b'}">
              ${win ? '🏆 ZAFER! DALGA ÜLKESİ KURTARILDI!' : '💀 KOŞU SONA ERDİ — DÖNÜŞ'}
            </h3>
          </div>
          <div class="summary-stats">
            <div class="stat-box"><div class="stat-label">Süre</div><div class="stat-val">${timeStr}</div></div>
            <div class="stat-box"><div class="stat-label">Ulaşılan Oda</div><div class="stat-val">${state.roomIndex}/${state.totalRooms}</div></div>
            <div class="stat-box"><div class="stat-label">Toplam Hasar</div><div class="stat-val">${state.stats.damageDealt}</div></div>
            <div class="stat-box"><div class="stat-label">Kawarimi Kaçış</div><div class="stat-val">${state.stats.perfectDodges}</div></div>
            <div class="stat-box"><div class="stat-label">Kekkei Genkai</div><div class="stat-val">${duoCount}</div></div>
            <div class="stat-box"><div class="stat-label">Kazanılan Kristal</div><div class="stat-val" style="color:#7dd3fc">+${state.stats.crystalsEarned}</div></div>
          </div>
          <div class="upgrade-desc">
            <strong>Silah:</strong> ${WEAPONS[state.player.weapon].name} • <strong>Nimet Sayısı:</strong> ${state.boons.length} • <strong>Parşömen:</strong> ${state.scrolls.length}
          </div>
          <div style="display:flex;justify-content:center;gap:12px;margin-top:6px">
            <button class="btn-primary" id="btn-return-hub">Konoha Üssüne Dön</button>
          </div>
        </div>
      </div>
    `;
    root.querySelector('#btn-return-hub')?.addEventListener('click', cb.onReturnToHub);
    return;
  }
}
