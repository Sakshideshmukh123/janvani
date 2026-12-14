import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { analyzeWithKeywords } from '../src/services/ai/keywordEngine.js';
import { extractDuration, extractLandmark, extractLocalityMention } from '../src/services/ai/extractors.js';
import { detectLanguage } from '../src/services/ai/languageDetect.js';
import { computePriority } from '../src/services/ai/priorityEngine.js';
import { buildAnalysis } from '../src/services/ai/index.js';

const context = { locality: 'Kothrud', landmark: null, coordinates: null, hasPhoto: false };
const analyze = (text, extra = {}) =>
  buildAnalysis({ facts: analyzeWithKeywords(text), engine: 'keyword', model: null }, { ...context, ...extra });

describe('reference examples from the problem statement', () => {
  it('garbage near a school for three days -> Solid Waste, P2, Garbage Accumulation', () => {
    const a = analyze('Garbage has been lying near the school for three days.');
    assert.equal(a.department, 'solid_waste');
    assert.equal(a.category, 'garbage_accumulation');
    assert.equal(a.priority, 'P2');
    assert.equal(a.reportedDuration.days, 3);
  });

  it('Marathi pipeline burst -> Water Supply & Sewerage, Marathi, Water Pipeline Leakage', () => {
    const a = analyze('पाण्याची पाईपलाईन फुटली आहे आणि रस्त्यावर पाणी वाहत आहे.');
    assert.equal(a.language, 'mr');
    assert.equal(a.department, 'water_sewerage');
    assert.equal(a.category, 'water_leakage');
    assert.equal(a.severity, 'high');
    assert.ok(['P1', 'P2'].includes(a.priority));
  });

  it('live wires near a school -> Electrical, P1', () => {
    const a = analyze('Live electric wires are hanging near a school.');
    assert.equal(a.department, 'electrical');
    assert.equal(a.category, 'live_wire_hazard');
    assert.equal(a.priority, 'P1');
    assert.equal(a.safetyRisk, 'high');
  });
});

describe('multilingual classification', () => {
  const cases = [
    ['हमारे मोहल्ले में स्कूल के पास बिजली के नंगे तार लटक रहे हैं।', 'hi', 'live_wire_hazard', 'P1'],
    ['कोथरूड मध्ये पथदिवे दोन आठवड्यांपासून बंद आहेत.', 'mr', 'streetlight_outage', 'P2'],
    ['आमच्या शाळेजवळ गेल्या तीन दिवसांपासून कचऱ्याचा ढीग पडून आहे.', 'mr', 'garbage_accumulation', 'P2'],
    ['नल में गंदा पानी आ रहा है, पूरे इलाके में लोग बीमार हो रहे हैं।', 'hi', 'contaminated_water', 'P1'],
    ['Manhole cover is missing on the lane opposite City Hospital.', 'en', 'open_manhole', 'P1'],
    ['The garbage truck has not come to our society for 5 days.', 'en', 'missed_collection', 'P2'],
    ['सड़क पर बहुत बड़ा गड्ढा है, कल एक बाइक वाले का एक्सीडेंट हो गया।', 'hi', 'pothole', 'P1'],
    ['रस्त्याच्या कडेला मेलेले कुत्रे पडले आहे.', 'mr', 'dead_animal', 'P2'],
  ];
  for (const [text, language, category, priority] of cases) {
    it(`${language}: ${category}`, () => {
      const a = analyze(text);
      assert.equal(a.language, language);
      assert.equal(a.category, category);
      assert.equal(a.priority, priority);
    });
  }

  it('handles eyelash-ra and ZWJ spelling variants of कचऱ्या identically', () => {
    const a = analyzeWithKeywords('कचऱ्याचा ढीग');
    const b = analyzeWithKeywords('कचर्‍याचा ढीग');
    assert.equal(a.categoryCode, 'garbage_accumulation');
    assert.equal(b.categoryCode, 'garbage_accumulation');
  });

  it('routes unrelated complaints to manual review instead of guessing', () => {
    const a = analyze('My neighbour plays loud music at night.');
    assert.equal(a.category, 'unclassified');
    assert.equal(a.department, null);
    assert.equal(a.needsManualReview, true);
    assert.ok(a.explanation.missingInfo.includes('category'));
  });
});

describe('language detection', () => {
  it('distinguishes Marathi from Hindi in Devanagari', () => {
    assert.equal(detectLanguage('पाणी येत नाही आहे').language, 'mr');
    assert.equal(detectLanguage('पानी नहीं आ रहा है').language, 'hi');
    assert.equal(detectLanguage('Water is not coming').language, 'en');
  });
});

describe('extractors never invent information', () => {
  it('extracts durations in three languages', () => {
    assert.equal(extractDuration('for three days').days, 3);
    assert.equal(extractDuration('गेल्या तीन दिवसांपासून').days, 3);
    assert.equal(extractDuration('दो हफ्ते से').days, 14);
    assert.equal(extractDuration('since yesterday').days, 1);
    assert.equal(extractDuration('३ दिवस झाले').days, 3);
    assert.equal(extractDuration('The road is broken'), null);
  });

  it('returns landmarks exactly as written, or null', () => {
    assert.equal(extractLandmark('Garbage near the school for three days'), 'near the school');
    assert.equal(extractLandmark('आमच्या शाळेजवळ कचरा आहे'), 'शाळेजवळ');
    assert.equal(extractLandmark('स्कूल के पास तार लटक रहे हैं'), 'स्कूल के पास');
    assert.equal(extractLandmark('There is a pothole on the road'), null);
  });

  it('only recognises localities that are actually mentioned', () => {
    assert.equal(extractLocalityMention('कोथरूड मध्ये पथदिवे बंद').name, 'Kothrud');
    assert.equal(extractLocalityMention('Street light is broken'), null);
  });

  it('lists missing information', () => {
    const a = analyze('Garbage everywhere');
    assert.deepEqual(a.explanation.missingInfo.sort(), ['duration', 'exact_location', 'landmark', 'photo']);
    const b = analyze('Garbage everywhere', { landmark: 'Bus stop', coordinates: { lat: 18.5, lng: 73.8 }, hasPhoto: true });
    assert.deepEqual(b.explanation.missingInfo, ['duration']);
  });

  it('flags a locality conflict between form and text', () => {
    const a = analyze('Hadapsar madhe garbage pile', { locality: 'Kothrud' });
    assert.ok(a.explanation.missingInfo.includes('locality_conflict'));
  });
});

describe('priority matrix', () => {
  const base = {
    categoryCode: 'streetlight_outage', safetyRisk: 'none', severity: 'low',
    vulnerableLocation: false, wideAreaImpact: false, duration: null, evidence: {},
  };

  it('is the sum of transparent factors', () => {
    const result = computePriority({ ...base, vulnerableLocation: true, duration: { days: 8 } });
    assert.equal(result.score, 20 + 12 + 10);
    assert.deepEqual(result.factors.map((f) => f.factor), ['category_base', 'vulnerable_location', 'reported_duration']);
  });

  it('forces P1 for high safety risk even with a single report', () => {
    const result = computePriority({ ...base, safetyRisk: 'high' }, { communityReports: 0 });
    assert.equal(result.priority, 'P1');
  });

  it('caps community report points', () => {
    const result = computePriority(base, { communityReports: 10 });
    assert.equal(result.factors.find((f) => f.factor === 'community_reports').points, 15);
  });

  it('keeps garbage below P1 even when severe and near a market', () => {
    const a = analyze('मंडईजवळ गेल्या तीन दिवसांपासून कचऱ्याचा मोठा ढीग पडून आहे, खूप दुर्गंधी येत आहे.');
    assert.equal(a.priority, 'P2');
  });
});

describe('fallback summaries', () => {
  it('produces summaries in all three languages from extracted facts only', () => {
    const a = analyze('Garbage has been lying near the school for three days.');
    assert.match(a.translatedSummary.en, /Garbage Accumulation/);
    assert.match(a.translatedSummary.mr, /कचऱ्याचा ढीग/);
    assert.match(a.translatedSummary.hi, /कूड़े का ढेर/);
    assert.match(a.translatedSummary.mr, /3 दिवस/);
  });
});
