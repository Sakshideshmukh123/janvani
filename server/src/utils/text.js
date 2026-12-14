const DEVANAGARI_DIGITS = '०१२३४५६७८९';
const DEVANAGARI_RE = /[ऀ-ॿ]/;

/**
 * Normalises text so keyword matching is robust to common Unicode variations in
 * Marathi/Hindi typing:
 *  - NFC normalisation (nukta forms such as ड़ become a consistent sequence)
 *  - Marathi eyelash ra (ऱ) and ZWJ/ZWNJ joiners are folded (कचऱ्या / कचर्‍या -> कचर्या)
 *  - chandrabindu folded into anusvara (पाँच -> पांच)
 *  - Devanagari digits converted to ASCII digits
 *  - lower-cased, punctuation collapsed to single spaces
 */
export function normalizeText(input) {
  if (!input) return '';
  let text = String(input).normalize('NFC');
  text = text.replace(/ऱ/g, 'र').replace(/[‌‍]/g, '').replace(/ँ/g, 'ं');
  text = text.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));
  text = text.toLowerCase();
  text = text.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ');
  return ` ${text.trim()} `;
}

export function hasDevanagari(text) {
  return DEVANAGARI_RE.test(text || '');
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'has', 'have', 'been', 'and', 'or', 'of', 'in', 'on', 'at',
  'to', 'for', 'near', 'from', 'this', 'that', 'it', 'our', 'my', 'there', 'since', 'very', 'please', 'with',
  'आहे', 'आहेत', 'आणि', 'या', 'हा', 'ही', 'हे', 'च्या', 'मध्ये', 'आमच्या', 'खूप', 'कृपया', 'जवळ', 'वर',
  'है', 'हैं', 'और', 'का', 'की', 'के', 'में', 'पर', 'से', 'यह', 'हमारे', 'बहुत', 'कृपया', 'पास', 'रहा', 'रही',
]);

/** Meaningful tokens for similarity comparison. */
export function tokenize(text) {
  return normalizeText(text)
    .trim()
    .split(' ')
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export function jaccardSimilarity(textA, textB) {
  const a = new Set(tokenize(textA));
  const b = new Set(tokenize(textB));
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) if (b.has(token)) intersection += 1;
  return intersection / (a.size + b.size - intersection);
}

/** Normalised key used to compare free-text locality names ("Kothrud ", "kothrud" -> "kothrud"). */
export function localityKey(locality) {
  return normalizeText(locality).trim().replace(/\s+/g, ' ');
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
