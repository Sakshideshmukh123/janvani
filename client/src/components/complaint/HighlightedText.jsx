const DEVANAGARI = /[ऀ-ॿ]/;
const WORD_CHAR = /[\p{L}\p{M}\p{N}]/u;

/**
 * Mirrors the server's normalisation (eyelash ra, joiners, chandrabindu, case) while keeping a map
 * back to positions in the original string, so matched stems can be highlighted in the original text.
 */
function normalizeWithMap(text) {
  let normalized = '';
  const map = [];
  for (let i = 0; i < text.length; i += 1) {
    let ch = text[i];
    if (ch === '‌' || ch === '‍') continue;
    if (ch === 'ऱ') ch = 'र';
    if (ch === 'ँ') ch = 'ं';
    const devanagariDigit = '०१२३४५६७८९'.indexOf(ch);
    if (devanagariDigit >= 0) ch = String(devanagariDigit);
    if (!WORD_CHAR.test(ch)) ch = ' ';
    normalized += ch.toLowerCase();
    map.push(i);
  }
  return { normalized, map };
}

function normalizeTerm(term) {
  return normalizeWithMap(term.normalize('NFC')).normalized.replace(/\s+/g, ' ').trim();
}

/** Returns merged [start, end) ranges in the original text, expanded to whole words. */
function findRanges(text, terms) {
  const { normalized, map } = normalizeWithMap(text.normalize('NFC'));
  const ranges = [];
  for (const raw of terms) {
    const term = normalizeTerm(raw);
    if (term.length < 2) continue;
    let from = 0;
    while (from <= normalized.length) {
      const index = normalized.indexOf(term, from);
      if (index === -1) break;
      from = index + term.length;
      const atWordStart = index === 0 || normalized[index - 1] === ' ';
      if (!DEVANAGARI.test(term) && !atWordStart) continue;
      let start = map[index];
      let end = map[index + term.length - 1] + 1;
      while (start > 0 && WORD_CHAR.test(text[start - 1])) start -= 1;
      while (end < text.length && WORD_CHAR.test(text[end])) end += 1;
      ranges.push([start, end]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  return ranges.reduce((merged, range) => {
    const last = merged.at(-1);
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
    return merged;
  }, []);
}

/** Shows the original complaint text with the words that influenced the AI highlighted. */
export function HighlightedText({ text, terms = [] }) {
  const source = text.normalize('NFC');
  const ranges = findRanges(source, terms.filter(Boolean));
  const parts = [];
  let cursor = 0;
  ranges.forEach(([start, end]) => {
    if (start > cursor) parts.push(source.slice(cursor, start));
    parts.push(
      <mark key={start} className="rounded-sm bg-brand-100 px-0.5 text-brand-800">
        {source.slice(start, end)}
      </mark>,
    );
    cursor = end;
  });
  if (cursor < source.length) parts.push(source.slice(cursor));
  return <p className="leading-relaxed whitespace-pre-wrap text-ink">{parts}</p>;
}
