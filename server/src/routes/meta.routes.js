import { Router } from 'express';
import { env } from '../config/env.js';
import { DEPARTMENTS } from '../config/departments.js';
import { LOCALITIES, MAP_DEFAULT_CENTER } from '../config/localities.js';
import { PRIORITY_RULES } from '../config/priorityRules.js';
import { CATEGORIES, UNKNOWN_CATEGORY } from '../services/ai/taxonomy.js';

const router = Router();

/** Reference data shared with the client so labels and rules have a single source of truth. */
router.get('/', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({
    departments: DEPARTMENTS.map(({ code, label, description }) => ({ code, label, description })),
    categories: [...CATEGORIES, UNKNOWN_CATEGORY].map(({ code, department, label, baseScore, defaultSafety }) => ({
      code,
      department,
      label,
      baseScore,
      defaultSafety,
    })),
    localities: LOCALITIES.map(({ name, aliases }) => ({ name, aliases })),
    map: MAP_DEFAULT_CENTER,
    priorityRules: PRIORITY_RULES,
    escalationHours: env.escalationHours,
    ai: { geminiConfigured: Boolean(env.gemini.apiKey) },
  });
});

export default router;
