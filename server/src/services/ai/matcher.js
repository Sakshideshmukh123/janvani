import { hasDevanagari, normalizeText } from '../../utils/text.js';

/**
 * Compiles a list of [term, value] pairs once so matching is cheap.
 * Latin terms must start at a word boundary (so "pothole" matches "potholes" but
 * "rat" would not match "operate"); Devanagari terms match as substrings so that
 * inflected Marathi/Hindi forms are recognised.
 */
export function compileTerms(pairs) {
  return pairs.map(([term, value]) => {
    const normalized = normalizeText(term).trim();
    return { term, normalized, value, devanagari: hasDevanagari(normalized) };
  });
}

/** Returns compiled terms found in already-normalised text, longest first, without overlaps of the same span. */
export function findTerms(normalizedText, compiledTerms) {
  const hits = [];
  for (const entry of compiledTerms) {
    const needle = entry.devanagari ? entry.normalized : ` ${entry.normalized}`;
    if (normalizedText.includes(needle)) hits.push(entry);
  }
  // Drop a hit if it is fully contained in a longer hit (e.g. "wire" inside "live wire").
  return hits
    .sort((a, b) => b.normalized.length - a.normalized.length)
    .filter((hit, index, all) => !all.slice(0, index).some((longer) => longer.normalized.includes(hit.normalized)));
}
