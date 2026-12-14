/**
 * Gemini provider tests with a mocked HTTP layer (no network, no API key needed).
 */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

process.env.GEMINI_API_KEY = 'test-key';

const { analyzeWithGemini } = await import('../src/services/ai/geminiProvider.js');
const { extractFacts, buildAnalysis } = await import('../src/services/ai/index.js');

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function mockGemini(output, { status = 200 } = {}) {
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(output) }] } }] }), { status });
}

const TEXT = 'पाण्याची पाईपलाईन फुटली आहे आणि रस्त्यावर पाणी वाहत आहे.';

const validOutput = {
  language: 'mr',
  category: 'water_leakage',
  confidence: 0.93,
  problemDescription: 'A water pipeline has burst and water is flowing on the road.',
  locality: 'Kothrud', // NOT in the text: must be dropped
  landmark: null,
  durationPhrase: 'for 3 days', // NOT in the text: must be dropped
  durationDays: 3,
  safetyRisk: 'low',
  severity: 'high',
  vulnerableLocation: false,
  wideAreaImpact: false,
  categoryPhrases: ['पाईपलाईन फुटली', 'invented phrase'],
  safetyPhrases: [],
  summary: { en: 'Burst water pipeline.', mr: 'जलवाहिनी फुटली.', hi: 'पानी की पाइपलाइन फटी।' },
  reasoning: 'Mentions a burst pipeline with water flowing.',
};

describe('Gemini provider', () => {
  it('keeps only facts that literally appear in the complaint', async () => {
    mockGemini(validOutput);
    const facts = await analyzeWithGemini(TEXT, { languageHint: 'mr' });
    assert.equal(facts.categoryCode, 'water_leakage');
    assert.equal(facts.localityMention, null);
    assert.equal(facts.duration, null);
    assert.deepEqual(facts.evidence.category, ['पाईपलाईन फुटली']);
  });

  it('rejects output that does not match the schema', async () => {
    mockGemini({ ...validOutput, category: 'invented_department', safetyRisk: 'extreme' });
    await assert.rejects(() => analyzeWithGemini(TEXT), /failed validation/);
  });

  it('falls back to the keyword engine on API errors', async () => {
    mockGemini({}, { status: 503 });
    const result = await extractFacts('Live electric wires are hanging near a school.', { languageHint: 'en' });
    assert.equal(result.engine, 'keyword');
    assert.equal(result.fallbackReason, 'llm_unavailable');
    assert.equal(result.facts.categoryCode, 'live_wire_hazard');
  });

  it('never lets the model lower a safety risk the rules detected', async () => {
    mockGemini({ ...validOutput, category: 'live_wire_hazard', safetyRisk: 'none', categoryPhrases: [] });
    const text = 'Wires hanging near the school gate, sparking at night.';
    const extraction = await extractFacts(text, { languageHint: 'en' });
    assert.equal(extraction.engine, 'gemini');
    const analysis = buildAnalysis(extraction, { locality: 'Hadapsar', coordinates: null, hasPhoto: false });
    assert.equal(analysis.safetyRisk, 'high');
    assert.equal(analysis.priority, 'P1');
    assert.equal(analysis.explanation.safetyRaisedByRules, true);
    assert.equal(analysis.department, 'electrical');
  });
});
