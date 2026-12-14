import { hasDevanagari, normalizeText } from '../../utils/text.js';

// Function words that are common in one language and rare in the other.
const MARATHI_MARKERS = [
  'आहे', 'आहेत', 'नाही', 'आणि', 'झाले', 'झाली', 'झाला', 'आमच्या', 'आमची', 'आमचा', 'मध्ये', 'गेल्या', 'पासून',
  'पाणी', 'रस्त्यावर', 'येत', 'होत', 'केला', 'केली', 'दिवसांपासून', 'खूप', 'इथे', 'येथे', 'कृपया', 'जवळ', 'त्यामुळे', 'लवकर',
];
const HINDI_MARKERS = [
  'है', 'हैं', 'नहीं', 'और', 'का', 'की', 'के', 'में', 'पर', 'से', 'हो', 'रहा', 'रही', 'रहे', 'गया', 'गई', 'था', 'थी',
  'पानी', 'सड़क', 'हमारे', 'हमारी', 'बहुत', 'यहाँ', 'यहां', 'कृपया', 'पास', 'इसलिए', 'जल्दी', 'दिन',
];

function countMarkers(tokens, markers) {
  const set = new Set(markers.map((m) => normalizeText(m).trim()));
  return tokens.reduce((count, token) => count + (set.has(token) ? 1 : 0), 0);
}

/**
 * Detects en / mr / hi. Devanagari text is disambiguated between Marathi and Hindi
 * using function-word markers; the citizen's selected language breaks ties.
 */
export function detectLanguage(text, hint) {
  if (!hasDevanagari(text)) {
    // Latin text: English (transliterated Marathi/Hindi still reads as Latin script).
    return { language: 'en', confidence: 0.9, markers: [] };
  }
  const tokens = normalizeText(text).trim().split(' ');
  const mr = countMarkers(tokens, MARATHI_MARKERS);
  const hi = countMarkers(tokens, HINDI_MARKERS);
  if (mr === hi) {
    const language = hint === 'hi' ? 'hi' : hint === 'mr' ? 'mr' : 'mr';
    return { language, confidence: 0.5, markers: { mr, hi } };
  }
  const language = mr > hi ? 'mr' : 'hi';
  const confidence = Math.min(0.98, 0.6 + Math.abs(mr - hi) * 0.1);
  return { language, confidence, markers: { mr, hi } };
}
