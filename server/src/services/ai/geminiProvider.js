import { z } from 'zod';
import { env } from '../../config/env.js';
import { appearsInText } from './extractors.js';
import { CATEGORIES, CATEGORY_CODES } from './taxonomy.js';

const LEVELS = ['none', 'low', 'medium', 'high'];

/** JSON schema Gemini must follow (structured output). */
const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    language: { type: 'STRING', enum: ['en', 'mr', 'hi', 'other'] },
    category: { type: 'STRING', enum: [...CATEGORY_CODES, 'unclassified'] },
    confidence: { type: 'NUMBER' },
    problemDescription: { type: 'STRING' },
    locality: { type: 'STRING', nullable: true },
    landmark: { type: 'STRING', nullable: true },
    durationPhrase: { type: 'STRING', nullable: true },
    durationDays: { type: 'NUMBER', nullable: true },
    safetyRisk: { type: 'STRING', enum: LEVELS },
    severity: { type: 'STRING', enum: ['low', 'medium', 'high'] },
    vulnerableLocation: { type: 'BOOLEAN' },
    wideAreaImpact: { type: 'BOOLEAN' },
    categoryPhrases: { type: 'ARRAY', items: { type: 'STRING' } },
    safetyPhrases: { type: 'ARRAY', items: { type: 'STRING' } },
    summary: {
      type: 'OBJECT',
      properties: { en: { type: 'STRING' }, mr: { type: 'STRING' }, hi: { type: 'STRING' } },
      required: ['en', 'mr', 'hi'],
    },
    reasoning: { type: 'STRING' },
  },
  required: [
    'language', 'category', 'confidence', 'problemDescription', 'safetyRisk', 'severity',
    'vulnerableLocation', 'wideAreaImpact', 'categoryPhrases', 'safetyPhrases', 'summary', 'reasoning',
  ],
};

/** Backend validation of whatever the model returns. Anything off-schema is rejected. */
const geminiOutputSchema = z.object({
  language: z.enum(['en', 'mr', 'hi', 'other']),
  category: z.enum([...CATEGORY_CODES, 'unclassified']),
  confidence: z.number().min(0).max(1),
  problemDescription: z.string().trim().min(3).max(400),
  locality: z.string().trim().max(100).nullish(),
  landmark: z.string().trim().max(150).nullish(),
  durationPhrase: z.string().trim().max(80).nullish(),
  durationDays: z.number().min(0).max(3650).nullish(),
  safetyRisk: z.enum(LEVELS),
  severity: z.enum(['low', 'medium', 'high']),
  vulnerableLocation: z.boolean(),
  wideAreaImpact: z.boolean(),
  categoryPhrases: z.array(z.string().max(80)).max(10),
  safetyPhrases: z.array(z.string().max(80)).max(10),
  summary: z.object({
    en: z.string().trim().min(3).max(500),
    mr: z.string().trim().min(3).max(500),
    hi: z.string().trim().min(3).max(500),
  }),
  reasoning: z.string().trim().max(800),
});

const categoryGuide = CATEGORIES.map((c) => `- ${c.code}: ${c.label.en} (department: ${c.department})`).join('\n');

const SYSTEM_INSTRUCTION = `You analyse civic complaints submitted to an Indian municipal corporation.
Complaints may be written in Marathi, Hindi, English or a mix. Respond ONLY with JSON matching the schema.

Categories (choose exactly one, or "unclassified" if none fits):
${categoryGuide}

Strict rules:
1. Never invent facts. Only report what the complaint text states.
2. "locality" and "landmark" must be copied exactly as written in the complaint text, in the original script. If not mentioned, return null.
3. "durationPhrase" must be the exact words from the text that state how long the problem has existed (e.g. "तीन दिवसांपासून", "for three days"); "durationDays" is that duration in days. If not stated, return null for both.
4. "categoryPhrases" and "safetyPhrases" must be exact substrings of the complaint text that justify the category and the safety risk.
5. safetyRisk: "high" only for an immediate danger to life (exposed live wires, open manholes, collapsing structures, electrocution, fire spreading); "medium" for health or injury risk; "low" for minor risk; "none" otherwise.
6. severity reflects the scale of the problem as described (burst vs small leak, huge pile vs some litter).
7. vulnerableLocation is true only if the text mentions schools, hospitals, children, elderly people or similar.
8. wideAreaImpact is true only if the text says many people/houses/an entire area are affected.
9. problemDescription: one neutral English sentence describing the problem.
10. summary: a short, faithful summary in English (en), Marathi (mr) and Hindi (hi). Do not add facts.
11. reasoning: one or two English sentences explaining the category and risk assessment.`;

export function isGeminiConfigured() {
  return Boolean(env.gemini.apiKey);
}

async function callGemini(text, languageHint) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.gemini.model)}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.gemini.timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.gemini.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [
          {
            role: 'user',
            parts: [{ text: `Citizen-selected language: ${languageHint || 'unknown'}\nComplaint text:\n"""${text}"""` }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });
    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status}`);
    }
    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('');
    if (!raw) throw new Error('Gemini returned an empty response');
    return JSON.parse(raw);
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Gemini request timed out');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs Gemini and converts its output to the common "facts" shape.
 * Values the model could have invented (locations, durations, evidence phrases) are
 * kept only if they literally appear in the complaint text.
 */
export async function analyzeWithGemini(text, { languageHint } = {}) {
  const raw = await callGemini(text, languageHint);
  const parsed = geminiOutputSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Gemini output failed validation: ${parsed.error.issues[0]?.path.join('.')}`);
  }
  const out = parsed.data;
  const verbatim = (value) => (value && appearsInText(value, text) ? value : null);
  const durationPhrase = verbatim(out.durationPhrase);
  const durationDays = durationPhrase && Number.isFinite(out.durationDays) ? out.durationDays : null;

  return {
    language: out.language,
    languageConfidence: 0.9,
    categoryCode: out.category,
    confidence: Math.round(out.confidence * 100) / 100,
    alternatives: [],
    problemDescription: out.problemDescription,
    localityMention: verbatim(out.locality) ? { name: out.locality, mentionedAs: out.locality } : null,
    landmarkMention: verbatim(out.landmark),
    duration: durationDays !== null ? { text: null, days: durationDays, evidence: durationPhrase } : null,
    safetyRisk: out.safetyRisk,
    severity: out.severity,
    vulnerableLocation: out.vulnerableLocation,
    wideAreaImpact: out.wideAreaImpact,
    evidence: {
      category: out.categoryPhrases.filter((p) => appearsInText(p, text)),
      safety: out.safetyPhrases.filter((p) => appearsInText(p, text)),
      severity: [],
      vulnerable: [],
      wideArea: [],
    },
    summary: out.summary,
    modelReasoning: out.reasoning,
  };
}
