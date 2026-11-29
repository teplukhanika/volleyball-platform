'use strict';

const pool = require('../db/pool');
const aiQueries = require('../db/queries/ai.queries');
const matchesService = require('./matches.service');
const statsService = require('./stats.service');
const { createHttpError } = require('../utils/http-error');

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

async function callGemini({ systemPrompt, userPrompt, jsonMode = false }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: jsonMode ? 0.1 : 0.35,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {})
    }
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    console.error('[ai.service] Gemini HTTP error:', resp.status, errText.slice(0, 200));
    return null;
  }

  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return text.trim() || null;
}

// ============================================================================
// ФІЧА 1: ML-ПРОГНОЗ РЕЗУЛЬТАТУ МАТЧУ (LOGISTIC MODEL + EXPLAINABILITY)
// ============================================================================
function computeWinProbability(homeStats, awayStats) {
  const safe = (s) => ({
    matches: Number(s?.matches_played || 0),
    wins: Number(s?.wins || 0),
    setDiff: Number(s?.set_difference || 0),
    pointsFor: Number(s?.points_for || 0),
    pointsAgainst: Number(s?.points_against || 0),
    rating: Number(s?.rating_value || 0)
  });

  const h = safe(homeStats);
  const a = safe(awayStats);

  const hWinRate = h.matches > 0 ? h.wins / h.matches : 0.5;
  const aWinRate = a.matches > 0 ? a.wins / a.matches : 0.5;
  const hSetPerMatch = h.matches > 0 ? h.setDiff / h.matches : 0;
  const aSetPerMatch = a.matches > 0 ? a.setDiff / a.matches : 0;
  const hPtRatio = h.pointsAgainst > 0 ? h.pointsFor / h.pointsAgainst : 1;
  const aPtRatio = a.pointsAgainst > 0 ? a.pointsFor / a.pointsAgainst : 1;

  // Лінійна комбінація фіч (feature weights) + фактор домашнього майданчика
  const homeBias = 0.22;
  const ratingTerm = 0.16 * (h.rating - a.rating);
  const winRateTerm = 1.35 * (hWinRate - aWinRate);
  const setDiffTerm = 0.35 * (hSetPerMatch - aSetPerMatch);
  const ptRatioTerm = 1.15 * (hPtRatio - aPtRatio);

  const z = homeBias + ratingTerm + winRateTerm + setDiffTerm + ptRatioTerm;
  const rawProb = 1 / (1 + Math.exp(-z));
  const homeProb = Math.round(Math.min(0.88, Math.max(0.12, rawProb)) * 100);
  const awayProb = 100 - homeProb;

  let predictedScore = '3 : 2';
  if (homeProb >= 72) predictedScore = '3 : 0';
  else if (homeProb >= 58) predictedScore = '3 : 1';
  else if (homeProb >= 50) predictedScore = '3 : 2';
  else if (awayProb >= 72) predictedScore = '0 : 3';
  else if (awayProb >= 58) predictedScore = '1 : 3';
  else predictedScore = '2 : 3';

  return {
    homeProbability: homeProb,
    awayProbability: awayProb,
    predictedScore,
    model: 'logistic-elo-v1',
    features: {
      homeRating: h.rating,
      awayRating: a.rating,
      homeWinRate: Math.round(hWinRate * 100),
      awayWinRate: Math.round(aWinRate * 100),
      homePointRatio: Number(hPtRatio.toFixed(3)),
      awayPointRatio: Number(aPtRatio.toFixed(3)),
      homeAdvantageApplied: true
    }
  };
}

async function predictMatch(matchId) {
  const match = await matchesService.getMatchById(matchId);
  const [homeStats, awayStats] = await Promise.all([
    aiQueries.getTeamRankingById(pool, match.home_team_id),
    aiQueries.getTeamRankingById(pool, match.away_team_id)
  ]);

  const prediction = computeWinProbability(homeStats, awayStats);
  return {
    matchId: match.id,
    homeTeamName: match.home_team_name,
    awayTeamName: match.away_team_name,
    status: match.status,
    ...prediction
  };
}

// ============================================================================
// ФІЧА 2: RAG-ЧАТ АНАЛІТИК ПО БАЗІ POSTGRESQL
// ============================================================================
function buildLocalRagAnswer(question, snapshot, lang = 'uk') {
  const q = String(question || '').toLowerCase();
  const isEn = lang === 'en';

  // 1. Пошук конкретного року/сезону (2017–2026)
  const yearMatch = q.match(/(201[7-9]|202[0-7])/);
  if (yearMatch) {
    const yr = yearMatch[1];
    const found = snapshot.championships.find((c) => c.season.startsWith(yr) || c.season.endsWith(yr));
    if (found) {
      if (!found.champion_team_name) {
        return `${found.season} (${found.name}): ${found.notes || 'сезон триває або призерів не визначено.'}`;
      }
      return `${found.season} (${found.name}): 🥇 Чемпіон — ${found.champion_team_name}, 🥈 Срібло — ${found.runner_up_team_name || '—'}, 🥉 Бронза — ${found.third_place_team_name || '—'}${found.mvp_name ? `, ⭐ MVP — ${found.mvp_name}` : ''}.`;
    }
  }

  // 2. Найближчі матчі / коли гра
  if (/(коли|розклад|майбут|наступн|календар|schedule|next|upcoming)/.test(q)) {
    if (!snapshot.upcomingMatches.length) {
      return isEn
        ? 'No upcoming scheduled matches found in the database for this division yet.'
        : 'У базі поки немає запланованих матчів для цього дивізіону. Спробуйте перемкнути на Чоловічий дивізіон (там є календар грудня 2026 – січня 2027).';
    }
    const list = snapshot.upcomingMatches.slice(0, 4).map((m) => (
      `• ${new Date(m.scheduled_at).toLocaleDateString('uk-UA')} — ${m.home_team} vs ${m.away_team} (${m.venue || m.season})`
    )).join('\n');
    return `Найближчі заплановані матчі (${snapshot.division === 'men' ? 'чоловіки' : 'жінки'}):\n${list}`;
  }

  // 3. Рейтинг / топ команд
  if (/(рейтинг|лідер|таблиц|топ|кращ|команд|ranking|top|standings)/.test(q) && !/(гравц|гравчин|атак|блок|ейс|player)/.test(q)) {
    if (!snapshot.teamRankings.length) {
      return 'Командний рейтинг ще порожній для цього дивізіону.';
    }
    const lines = snapshot.teamRankings.slice(0, 5).map((t, i) => (
      `${i + 1}. ${t.name} — рейтинг ${t.rating_value} (${t.wins}W / ${t.losses}L, партії ${t.sets_won}:${t.sets_lost})`
    )).join('\n');
    return `Топ команд у базі зараз:\n${lines}`;
  }

  // 4. Пошук конкретного гравця або топ гравців
  const matchedPlayer = snapshot.playerRankings.find((p) => (
    q.includes(p.last_name.toLowerCase()) || q.includes(p.first_name.toLowerCase())
  ));
  if (matchedPlayer) {
    return `${matchedPlayer.first_name} ${matchedPlayer.last_name} (${matchedPlayer.team_name || '—'}): рейтинг ${matchedPlayer.rating_value}, матчі ${matchedPlayer.matches_played} (${matchedPlayer.wins}W/${matchedPlayer.losses}L), атаки ${matchedPlayer.attacks}, блоки ${matchedPlayer.blocks}, ейси ${matchedPlayer.aces}, помилки ${matchedPlayer.errors_total}.`;
  }

  if (/(гравц|гравчин|атак|блок|ейс|статистик|player|stats)/.test(q)) {
    if (!snapshot.playerRankings.length) {
      return 'Індивідуальний рейтинг гравців для цього дивізіону з’явиться після внесення матчевої статистики.';
    }
    const lines = snapshot.playerRankings.slice(0, 5).map((p, i) => (
      `${i + 1}. ${p.first_name} ${p.last_name} (${p.team_name || '—'}) — рейтинг ${p.rating_value}, атаки ${p.attacks}, блоки ${p.blocks}, ейси ${p.aces}`
    )).join('\n');
    return `Топ гравців за поточним рейтингом:\n${lines}`;
  }

  // Загальне зведення з бази
  const leader = snapshot.teamRankings[0];
  const latestChamp = snapshot.championships.find((c) => c.champion_team_name);
  return `У базі для цього дивізіону є ${snapshot.championships.length} сезонів (2017–2027), ${snapshot.recentResults.length} завершених і ${snapshot.upcomingMatches.length} запланованих матчів.${leader ? ` Поточний лідер рейтингу: ${leader.name} (${leader.rating_value} балів).` : ''}${latestChamp ? ` Чинний чемпіон (${latestChamp.season}): ${latestChamp.champion_team_name}.` : ''} Спробуйте запитати про конкретний рік (наприклад, «Хто виграв 2023?»), найближчі матчі або рейтинг гравців.`;
}

async function chatWithDatabase({ question, division = 'women', season = '2026/2027', lang = 'uk' }) {
  const cleanQ = String(question || '').trim();
  if (!cleanQ) {
    throw createHttpError(400, 'Введіть запитання.', 'Please enter a question.');
  }

  const snapshot = await aiQueries.getRagSnapshot(pool, { division, season });

  const systemPrompt = lang === 'en'
    ? 'You are a volleyball analytics assistant for the Ukrainian Superleague. Answer concisely ONLY using the provided JSON database snapshot. Never invent scores, dates, or players not present in the context.'
    : 'Ти — ШІ-аналітик Волейбольної платформи України. Відповідай стисло й по суті українською, спираючись ВИКЛЮЧНО на переданий JSON-знімок бази даних PostgreSQL. Ніколи не вигадуй рахунки, дати чи гравців, яких немає в даних.';

  const userPrompt = `Контекст із бази даних PostgreSQL:\n${JSON.stringify(snapshot)}\n\nЗапитання користувача: ${cleanQ}`;
  const llmAnswer = await callGemini({ systemPrompt, userPrompt });

  if (llmAnswer) {
    return { answer: llmAnswer, mode: 'gemini-rag', model: GEMINI_MODEL };
  }

  return {
    answer: buildLocalRagAnswer(cleanQ, snapshot, lang),
    mode: 'local-rag',
    model: 'postgresql-rag-fallback'
  };
}

// ============================================================================
// ФІЧА 3: КЕШОВАНИЙ AI-СКАУТ (РОЗБІР МАТЧУ ТА ГРАВЦЯ)
// ============================================================================
async function getMatchInsight(matchId, { lang = 'uk', refresh = false } = {}) {
  const match = await matchesService.getMatchById(matchId);
  if (!refresh) {
    const cached = await aiQueries.getCachedInsight(pool, { entityType: 'match', entityId: match.id, lang });
    if (cached) {
      return { content: cached.content, cached: true, model: cached.model_name, createdAt: cached.created_at };
    }
  }

  const totalHomePts = (match.sets || []).reduce((acc, s) => acc + s.home_points, 0);
  const totalAwayPts = (match.sets || []).reduce((acc, s) => acc + s.away_points, 0);
  const topScorer = [...(match.playerStats || [])].sort(
    (a, b) => (b.attacks + b.blocks + b.aces) - (a.attacks + a.blocks + a.aces)
  )[0];

  const systemPrompt = 'Ти — волейбольний аналітик. Напиши короткий (3–4 речення) професійний розбір матчу українською виключно за переданими цифрами (партії, очки, лідери статистики). Без води.';
  const userPrompt = JSON.stringify({
    match: `${match.home_team_name} — ${match.away_team_name}`,
    score: `${match.home_sets}:${match.away_sets}`,
    sets: match.sets,
    playerStats: match.playerStats
  });

  const llmText = await callGemini({ systemPrompt, userPrompt });
  const content = llmText || (
    `Матч ${match.home_team_name} — ${match.away_team_name} завершився з рахунком ${match.home_sets}:${match.away_sets} (загальна різниця м’ячів ${totalHomePts}:${totalAwayPts}).`
    + (topScorer
      ? ` Найрезультативнішою у протоколі стала ${topScorer.first_name} ${topScorer.last_name} (${topScorer.team_name}): ${topScorer.attacks} атак, ${topScorer.blocks} блоків, ${topScorer.aces} ейсів.`
      : ' Детальна індивідуальна статистика гравців ще може бути додана через адмінпанель.')
  );

  const modelName = llmText ? GEMINI_MODEL : 'analytical-engine-v1';
  const saved = await aiQueries.saveCachedInsight(pool, {
    entityType: 'match',
    entityId: match.id,
    lang,
    modelName,
    content
  });
  return { content: saved.content, cached: false, model: saved.model_name, createdAt: saved.created_at };
}

async function getPlayerInsight(slug, { lang = 'uk', refresh = false } = {}) {
  const { player, summary, matches } = await statsService.getPlayerStatsBySlug(slug);
  if (!refresh) {
    const cached = await aiQueries.getCachedInsight(pool, { entityType: 'player', entityId: player.id, lang });
    if (cached) {
      return { content: cached.content, cached: true, model: cached.model_name, createdAt: cached.created_at };
    }
  }

  const systemPrompt = 'Ти — волейбольний скаут. Склади короткий (3–4 речення) аналітичний профіль гравця українською виключно на основі переданої статистики (атаки, блоки, ейси, помилки, рейтинг). Відзнач сильну сторону та зону росту.';
  const userPrompt = JSON.stringify({
    player: `${player.first_name} ${player.last_name}`,
    position: player.position,
    team: player.current_team_name,
    summary,
    recentMatchesCount: matches.length
  });

  const llmText = await callGemini({ systemPrompt, userPrompt });
  const totalPositive = Number(summary.attacks || 0) + Number(summary.blocks || 0) + Number(summary.aces || 0);
  const content = llmText || (
    `${player.first_name} ${player.last_name} (${player.current_team_name || 'без клубу'}) має поточний рейтинг ${summary.rating_value ?? '—'} за ${summary.matches_played} завершених матчів (${summary.wins}W / ${summary.losses}L). `
    + `У доробку ${summary.attacks} результативних атак, ${summary.blocks} блоків та ${summary.aces} ейсів (разом ${totalPositive} виграних очок) при ${summary.errors_total} помилках. `
    + (Number(summary.errors_total) <= Math.max(2, totalPositive * 0.35)
      ? 'Сильна сторона — стабільність і контроль помилок у ключових розіграшах.'
      : 'Зона росту — зменшення кількості помилок на атаці та подачі для підвищення рейтингу.')
  );

  const modelName = llmText ? GEMINI_MODEL : 'analytical-engine-v1';
  const saved = await aiQueries.saveCachedInsight(pool, {
    entityType: 'player',
    entityId: player.id,
    lang,
    modelName,
    content
  });
  return { content: saved.content, cached: false, model: saved.model_name, createdAt: saved.created_at };
}

// ============================================================================
// ФІЧА 4: AI-ПАРСЕР ПРОТОКОЛУ МАТЧУ (STRUCTURED OUTPUT: TEXT -> JSON)
// ============================================================================
function parseProtocolRegex(text) {
  const raw = String(text || '');
  const sets = [];
  // Шукаємо рахунки партій типу 25:18, 25 : 21, 25-20 (де хоча б одне число >= 15, щоб не плутати з 3:1 або часом 17:00)
  const regex = /(\d{1,2})\s*[:\-]\s*(\d{1,2})/g;
  let m;
  while ((m = regex.exec(raw)) !== null) {
    const a = Number.parseInt(m[1], 10);
    const b = Number.parseInt(m[2], 10);
    if (a === b) continue;
    // Відфільтровуємо час (напр. 17:00, 11:00) та загальний рахунок за партіями (3:0, 3:1)
    if ((a <= 5 && b <= 5) || (b === 0 && a >= 8 && a <= 23)) continue;
    if (Math.max(a, b) >= 15 && Math.max(a, b) <= 45) {
      sets.push({ setNumber: sets.length + 1, homePoints: a, awayPoints: b });
      if (sets.length === 5) break;
    }
  }

  let homeSets = 0;
  let awaySets = 0;
  for (const s of sets) {
    if (s.homePoints > s.awayPoints) homeSets += 1;
    else awaySets += 1;
  }

  return {
    sets,
    status: sets.length >= 3 ? 'finished' : 'scheduled',
    homeSets,
    awaySets
  };
}

async function parseProtocolText(text) {
  const clean = String(text || '').trim();
  if (!clean) {
    throw createHttpError(400, 'Вставте текст протоколу або новини про матч.', 'Please paste match protocol text.');
  }

  const systemPrompt = 'Extract volleyball match set scores from the user text into strict JSON: {"sets":[{"setNumber":1,"homePoints":25,"awayPoints":20}],"status":"finished"|"live"|"scheduled"}. Only include sets explicitly mentioned.';
  const llmJson = await callGemini({ systemPrompt, userPrompt: clean, jsonMode: true });

  if (llmJson) {
    try {
      const parsed = JSON.parse(llmJson);
      if (Array.isArray(parsed.sets) && parsed.sets.length > 0) {
        return { ...parsed, mode: 'gemini-structured-output', model: GEMINI_MODEL };
      }
    } catch (_e) {}
  }

  const fallback = parseProtocolRegex(clean);
  return { ...fallback, mode: 'regex-parser-fallback', model: 'deterministic-parser-v1' };
}

module.exports = {
  computeWinProbability,
  predictMatch,
  chatWithDatabase,
  getMatchInsight,
  getPlayerInsight,
  parseProtocolRegex,
  parseProtocolText
};
