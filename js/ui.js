// 화면 UI (카드, 탭, 사이드바, 입력창, 토스트)
import { user, hazards, regions } from './data.js';

const $ = (s) => document.querySelector(s);

export function initUI({ onCard, onRegion, onToggleLabels, onToggleCCTV, onAsk }) {
  $('#user-name').textContent = user.name;

  // 하단 위험 카드
  const row = $('.card-row');
  row.innerHTML = hazards.map((h) => `
    <button class="hazard-card" data-id="${h.id}">
      <h3>${h.title}</h3>
      <p class="place">${h.place}</p>
      <span class="metric"><b>+ ${h.people}</b><span>People Detected Risk</span></span>
      <span class="badge badge--${h.level}" aria-label="${h.reports} reports">${h.reports}</span>
      <img class="type-icon" src="./assets/icons/${h.icon}" alt="">
    </button>`).join('');
  row.addEventListener('click', (e) => {
    const card = e.target.closest('.hazard-card');
    if (card) onCard(card.dataset.id);
  });
  // 마우스 휠로 카드 행 가로 스크롤
  row.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });

  // 구역 탭
  const tabs = $('.region-tabs');
  tabs.innerHTML = regions.map((r) =>
    `<button class="region-tab" role="tab" data-id="${r.id}">${r.label}</button>`).join('');
  tabs.addEventListener('click', (e) => {
    const t = e.target.closest('.region-tab');
    if (t) onRegion(t.dataset.id);
  });

  // 사이드바
  let labelsVisible = true;
  let cctvVisible = false;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nav = btn.dataset.nav;
      if (nav === 'layer') {
        labelsVisible = !labelsVisible;
        btn.classList.toggle('is-active', !labelsVisible);
        onToggleLabels(labelsVisible);
        showToast(labelsVisible ? 'Hazard layer on' : 'Hazard layer off', '', 1800);
        return;
      }
      if (nav === 'cctv') {
        cctvVisible = !cctvVisible;
        btn.classList.toggle('is-active', cctvVisible);
        onToggleCCTV(cctvVisible);
        showToast(cctvVisible ? 'CCTV map on' : 'CCTV map off', cctvVisible ? 'Tap a camera icon to see its location.' : '', 2200);
        return;
      }
      if (nav === 'notification') { showToast('Notification', 'Coming soon in this prototype.', 2200); return; }
    });
  });

  // 입력창
  $('.chat-bar').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = e.target.elements.q;
    const q = input.value.trim();
    if (!q) return;
    showToast('WeSee is thinking…', '', 0);
    setTimeout(() => onAsk(q), 600);
    input.value = '';
    input.blur();
  });

  // 시계: Figma 표기 형식 "15°C, 07:39 PM"
  const tick = () => {
    const t = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    $('#clock').textContent = `${user.tempC}°C, ${t}`;
  };
  tick();
  setInterval(tick, 30_000);
}

export function setActiveCard(id) {
  document.querySelectorAll('.hazard-card').forEach((c) => {
    const on = c.dataset.id === id;
    c.classList.toggle('is-active', on);
    if (on) c.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  });
}

export function setActiveRegion(id) {
  document.querySelectorAll('.region-tab').forEach((t) => {
    t.classList.toggle('is-active', t.dataset.id === id);
    t.setAttribute('aria-selected', t.dataset.id === id);
  });
}

let toastTimer;
export function showToast(title, meta = '', ms = 3000) {
  const el = $('.toast');
  el.innerHTML = `<b>${title}</b>${meta ? `<span class="meta">${meta}</span>` : ''}`;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  if (ms > 0) toastTimer = setTimeout(() => el.classList.remove('is-visible'), ms);
}
