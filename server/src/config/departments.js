/** The five municipal departments CivicSense routes complaints to. Seeded into the Department collection. */
export const DEPARTMENTS = Object.freeze([
  {
    code: 'solid_waste',
    label: { en: 'Solid Waste Management', mr: 'घनकचरा व्यवस्थापन', hi: 'ठोस अपशिष्ट प्रबंधन' },
    name: 'Solid Waste Management',
    description: 'Garbage collection, waste accumulation, illegal dumping and waste burning.',
  },
  {
    code: 'water_sewerage',
    label: { en: 'Water Supply & Sewerage', mr: 'पाणीपुरवठा व मलनिःसारण', hi: 'जल आपूर्ति एवं सीवरेज' },
    name: 'Water Supply & Sewerage',
    description: 'Water supply, pipeline leakage, water quality, drainage, sewage and manholes.',
  },
  {
    code: 'roads',
    label: { en: 'Roads & Infrastructure', mr: 'रस्ते व पायाभूत सुविधा', hi: 'सड़क एवं बुनियादी ढांचा' },
    name: 'Roads & Infrastructure',
    description: 'Potholes, damaged roads, footpaths, fallen trees and public structures.',
  },
  {
    code: 'electrical',
    label: { en: 'Electrical & Lighting', mr: 'विद्युत व पथदिवे', hi: 'विद्युत एवं प्रकाश व्यवस्था' },
    name: 'Electrical & Lighting',
    description: 'Street lights, exposed or hanging wires, transformers and electrical hazards.',
  },
  {
    code: 'public_health',
    label: { en: 'Public Health & Sanitation', mr: 'सार्वजनिक आरोग्य व स्वच्छता', hi: 'जन स्वास्थ्य एवं स्वच्छता' },
    name: 'Public Health & Sanitation',
    description: 'Mosquito breeding, dead animals, public toilets and stray animal issues.',
  },
]);

export const DEPARTMENT_CODES = Object.freeze(DEPARTMENTS.map((d) => d.code));

export function departmentName(code) {
  return DEPARTMENTS.find((d) => d.code === code)?.name ?? null;
}
