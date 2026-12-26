import { GameState } from '../core/types';
import { BOON_MAP } from '../data/boons';
import { MASTERS, PORTRAITS } from '../data/portraits';
import { WEAPONS } from '../data/weapons';

export function renderHud(
  root: HTMLElement,
  state: GameState,
  onToggleMute: () => void,
  onToggleBuild: () => void
) {
  if (state.phase === 'title') {
    root.innerHTML = '';
    return;
  }

  const p = state.player;
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const shieldPct = Math.max(0, Math.min(100, (p.sandShield / p.maxHp) * 100));
  const chakraPct = Math.max(0, Math.min(100, (p.chakra / p.maxChakra) * 100));
  const callPct = Math.max(0, Math.min(100, p.callGauge));
  const boss = state.currentBossId !== null ? state.enemies.find((e) => e.id === state.currentBossId && e.hp > 0) : null;

  const bossHtml = boss
    ? `
      <div class="hud-boss">
        <div class="hud-boss-name">${boss.name}${boss.phase > 1 ? ` • FAZ ${boss.phase}` : ''}</div>
        <div class="hud-boss-bar">
          <div class="hud-boss-fill" style="width:${Math.max(0, (boss.hp / boss.maxHp) * 100)}%"></div>
          ${boss.isBoss ? '<div class="hud-boss-notch" style="left:33%"></div><div class="hud-boss-notch" style="left:66%"></div>' : ''}
        </div>
      </div>
    `
    : '';

  const castOrbs = Array.from({ length: p.maxCastCharges }, (_, i) =>
    `<span class="cast-orb ${i < p.castCharges ? '' : 'empty'}"></span>`
  ).join('');

  const boonStrip = state.boons
    .slice(0, 10)
    .map((b) => {
      const def = BOON_MAP[b.id];
      if (!def) return '';
      const border = b.slot === 'duo' ? '#5ef2c8' : MASTERS[b.element].color;
      return `<div class="boon-mini ${b.slot === 'duo' ? 'duo' : ''}" style="border-color:${border}" title="${def.name}">${def.icon}</div>`;
    })
    .join('');

  const roomLabel =
    state.roomType === 'hub'
      ? 'Konoha Eğitim Üssü'
      : `Dalga Ülkesi • Oda ${state.roomIndex}/${state.totalRooms}`;

  const toastPortrait =
    state.toast?.speakerId && state.toast.speakerId !== 'system'
      ? `<img src="${PORTRAITS[state.toast.speakerId]}" alt="${state.toast.speakerName}" />`
      : '';

  const toastHtml = state.toast
    ? `
      <div class="hud-toast" style="border-color:${state.toast.color}">
        ${toastPortrait}
        <div>
          <div class="hud-toast-name" style="color:${state.toast.color}">${state.toast.speakerName}</div>
          <div class="hud-toast-text">${state.toast.text}</div>
        </div>
      </div>
    `
    : '';

  const promptHtml =
    state.interactPrompt && state.modal === 'none'
      ? `<div class="hud-prompt">${state.interactPrompt}</div>`
      : '';

  root.innerHTML = `
    ${bossHtml}
    <div class="hud-top-right">
      <div class="hud-pill-row">
        <div class="hud-badge">${roomLabel}</div>
      </div>
      <div class="hud-pill-row">
        <div class="hud-badge" title="Mevcut Ryo">両 ${state.ryo}</div>
        <div class="hud-badge" title="Çakra Kristali">晶 ${state.save.crystals + state.runCrystals}</div>
        <button class="hud-icon-btn" id="hud-build-btn" title="Build Özeti (Tab)">Build [Tab]</button>
        <button class="hud-icon-btn" id="hud-mute-btn" title="Ses Aç/Kapat (M)">${state.save.muted ? '🔇' : '🔊'}</button>
      </div>
    </div>

    ${toastHtml}
    ${promptHtml}

    <div class="hud-bottom-left">
      <div class="hud-avatar">
        <img src="${PORTRAITS.naruto}" alt="Naruto Uzumaki" />
      </div>
      <div class="hud-bars">
        <div class="bar-wrap">
          <div class="bar-fill-hp" style="width:${hpPct}%"></div>
          ${shieldPct > 0 ? `<div class="bar-fill-shield" style="width:${shieldPct}%"></div>` : ''}
          <div class="bar-text">
            <span>CAN ${p.sandShield > 0 ? `(+${p.sandShield})` : ''}</span>
            <span>${Math.ceil(p.hp)} / ${p.maxHp}</span>
          </div>
        </div>
        <div class="bar-wrap" style="height:14px">
          <div class="bar-fill-chakra" style="width:${chakraPct}%"></div>
          <div class="bar-text" style="font-size:10px">
            <span>ÇAKRA</span>
            <span>${Math.floor(p.chakra)} / ${p.maxChakra}</span>
          </div>
        </div>
        <div class="bar-wrap" style="height:11px">
          <div class="bar-fill-call" style="width:${callPct}%"></div>
          <div class="bar-text" style="font-size:9px">
            <span>${callPct >= 50 ? 'ÇAĞRI [F] HAZIR' : 'ÇAĞRI'}</span>
            <span>%${Math.floor(callPct)}</span>
          </div>
        </div>
        <div class="hud-pips-row">
          <div class="pip-group" title="Kawarimi Direnci (Death Defiance)">
            <span>🪵 ${p.deathDefiances}/${p.maxDeathDefiances}</span>
          </div>
          <div class="pip-group" title="Dash Hakkı">
            <span>💨 ${p.dashCharges}/${p.maxDashCharges}</span>
          </div>
          <div class="pip-group" title="Mühürler [Q]">
            <span style="margin-right:3px">Mühür</span>${castOrbs}
          </div>
        </div>
        <div class="boon-strip">${boonStrip}</div>
      </div>
    </div>

    <div class="hud-controls">
      <div><strong>${WEAPONS[p.weapon].icon} ${WEAPONS[p.weapon].name}</strong></div>
      <div>WASD Hareket • Sol Tık Saldırı (Basılı Ω) • Sağ Tık Özel (Basılı Ω)</div>
      <div>Space Dash • Q Mühür • F Çağrı • E Etkileşim • Tab Build</div>
    </div>
  `;

  root.querySelector('#hud-mute-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    onToggleMute();
  });
  root.querySelector('#hud-build-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    onToggleBuild();
  });
}
