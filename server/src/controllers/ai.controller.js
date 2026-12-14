import { PRIORITY_RULES } from '../config/priorityRules.js';
import { analyzeDraft } from '../services/complaint.service.js';
import { CATEGORIES } from '../services/ai/taxonomy.js';

/** Preview analysis for a draft complaint. Nothing is stored. */
export async function analyzeComplaint(req, res) {
  const { analysis, duplicates } = await analyzeDraft(req.body);
  res.json({ analysis, duplicates });
}

/** Publishes the scoring rules so the priority logic is transparent. */
export function priorityRules(_req, res) {
  res.json({
    rules: PRIORITY_RULES,
    categories: CATEGORIES.map(({ code, department, baseScore, defaultSafety }) => ({
      code,
      department,
      baseScore,
      defaultSafety,
    })),
  });
}
