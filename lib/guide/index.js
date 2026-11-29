// Garment templates the PDF guide can be drafted from. Add new styles here.
import * as blouse from './templates/blouse.js';
import { sizeByKey } from './sizes.js';

export const TEMPLATES = { [blouse.meta.id]: blouse };
export const DEFAULT_TEMPLATE = blouse.meta.id;

export function makeGuide(templateId, sizeKey) {
  const t = TEMPLATES[templateId] || TEMPLATES[DEFAULT_TEMPLATE];
  const g = t.draft(sizeByKey(sizeKey));
  g.steps = t.steps(g);
  return g;
}
