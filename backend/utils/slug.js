'use strict';

// Офіційна українська транслітерація (КМУ №55) + підтримка базової кирилиці
const UK_MAP = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie',
  ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l',
  м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u',
  ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '',
  ю: 'iu', я: 'ia', ё: 'yo', ы: 'y', э: 'e', ъ: ''
};

const WORD_START_MAP = {
  є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya'
};

function transliterateUkrainian(input) {
  const lower = String(input || '').trim().toLowerCase();
  let result = '';
  let atWordStart = true;

  for (let i = 0; i < lower.length; i += 1) {
    const ch = lower[i];
    if (ch === "'" || ch === '’' || ch === '`') {
      continue;
    }
    if (/[a-z0-9]/.test(ch)) {
      result += ch;
      atWordStart = false;
      continue;
    }
    if (atWordStart && Object.prototype.hasOwnProperty.call(WORD_START_MAP, ch)) {
      result += WORD_START_MAP[ch];
      atWordStart = false;
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(UK_MAP, ch)) {
      result += UK_MAP[ch];
      atWordStart = false;
      continue;
    }
    result += '-';
    atWordStart = true;
  }

  return result
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'item';
}

function makeSlug(parts) {
  const raw = Array.isArray(parts) ? parts.filter(Boolean).join(' ') : String(parts || '');
  return transliterateUkrainian(raw);
}

async function generateUniqueSlug(baseInput, existsFn) {
  const base = makeSlug(baseInput);
  if (!(await existsFn(base))) {
    return base;
  }
  let suffix = 2;
  while (await existsFn(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

module.exports = {
  transliterateUkrainian,
  makeSlug,
  generateUniqueSlug
};
