import { apiRequest } from './api.js';
import { getDivision } from './division.js';
import { getSeason } from './season.js';
import { getLang } from './i18n.js';
import { escapeHtml } from './format.js';

export function initAiChatWidget() {
  if (document.getElementById('vp-ai-fab')) return;

  const fab = document.createElement('button');
  fab.id = 'vp-ai-fab';
  fab.type = 'button';
  fab.className = 'ai-fab';
  fab.innerHTML = '✦ AI-аналітик';

  const drawer = document.createElement('aside');
  drawer.id = 'vp-ai-drawer';
  drawer.className = 'ai-drawer';
  drawer.hidden = true;
  drawer.innerHTML = `
    <div class="ai-drawer-head">
      <div>
        <strong>✦ AI-аналітик Суперліги</strong>
        <div class="ai-drawer-sub">RAG по базі даних PostgreSQL (2017–2027)</div>
      </div>
      <button type="button" class="btn btn-sm" id="vp-ai-close">×</button>
    </div>
    <div class="ai-suggestions">
      <button type="button" class="ai-chip" data-q="Хто став чемпіоном у 2024/2025?">Чемпіон 2024/2025?</button>
      <button type="button" class="ai-chip" data-q="Які найближчі матчі?">Найближчі матчі?</button>
      <button type="button" class="ai-chip" data-q="Покажи топ команд у рейтингу">Топ команд?</button>
    </div>
    <div class="ai-messages" id="vp-ai-messages">
      <div class="ai-msg ai-msg-bot">Привіт! Я аналізую реальну базу чемпіонатів України (2017–2027). Запитай про призерів будь-якого сезону, рейтинг команд, статистику гравців або майбутні ігри.</div>
    </div>
    <form class="ai-form" id="vp-ai-form">
      <input class="form-input" id="vp-ai-input" type="text" placeholder="Запитайте про Суперлігу..." required>
      <button class="btn btn-primary btn-sm" type="submit">→</button>
    </form>
  `;

  document.body.appendChild(fab);
  document.body.appendChild(drawer);

  const messagesEl = document.getElementById('vp-ai-messages');
  const inputEl = document.getElementById('vp-ai-input');

  fab.addEventListener('click', () => {
    drawer.hidden = !drawer.hidden;
    if (!drawer.hidden) inputEl?.focus();
  });
  document.getElementById('vp-ai-close')?.addEventListener('click', () => {
    drawer.hidden = true;
  });

  async function ask(question) {
    const userBubble = document.createElement('div');
    userBubble.className = 'ai-msg ai-msg-user';
    userBubble.textContent = question;
    messagesEl.appendChild(userBubble);

    const botBubble = document.createElement('div');
    botBubble.className = 'ai-msg ai-msg-bot';
    botBubble.textContent = getLang() === 'en' ? 'Analyzing database...' : 'Аналізую базу даних...';
    messagesEl.appendChild(botBubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    try {
      const res = await apiRequest('/ai/chat', {
        method: 'POST',
        body: { question, division: getDivision(), season: getSeason() }
      });
      botBubble.innerHTML = `${escapeHtml(res.answer).replace(/\\n/g, '<br>')}<div class="ai-meta-tag">${escapeHtml(res.mode)}</div>`;
    } catch (err) {
      botBubble.textContent = err.message || 'Помилка запиту.';
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  drawer.querySelectorAll('.ai-chip').forEach((chip) => {
    chip.addEventListener('click', () => ask(chip.dataset.q));
  });

  document.getElementById('vp-ai-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = inputEl.value.trim();
    if (!q) return;
    inputEl.value = '';
    ask(q);
  });
}
