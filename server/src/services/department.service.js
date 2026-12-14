import { DEPARTMENTS } from '../config/departments.js';
import { Department } from '../models/Department.js';

/** Makes sure the five departments exist. Safe to run on every start. */
export async function ensureDepartments() {
  await Promise.all(
    DEPARTMENTS.map((dept) =>
      Department.updateOne(
        { code: dept.code },
        { $setOnInsert: { code: dept.code, name: dept.name, description: dept.description, active: true } },
        { upsert: true },
      ),
    ),
  );
}
