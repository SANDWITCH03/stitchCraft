// Garment templates the PDF guide can be drafted from. Add new styles here.
import * as blouse from './templates/blouse.js';
import * as gown from './templates/gown.js';
import { PROJECT_TEMPLATES } from './templates/projects.js';
import { sizeByKey } from './sizes.js';

export const TEMPLATES = { [blouse.meta.id]: blouse, [gown.meta.id]: gown, ...PROJECT_TEMPLATES };
export const DEFAULT_TEMPLATE = blouse.meta.id;
export const BLOUSE_ID = blouse.meta.id;
export const GOWN_ID = gown.meta.id;

export function makeGuide(templateId, sizeKey) {
  const t = TEMPLATES[templateId] || TEMPLATES[DEFAULT_TEMPLATE];
  const g = t.draft(sizeByKey(sizeKey));
  g.meta = t.meta;
  g.steps = t.steps(g);
  g.joins = t.JOINS || [];
  g.order = t.ORDER || null;
  g.fixes = t.fixes || [];
  return g;
}

// Picks a template from a free-text description. Returns null when nothing matches.
export function templateFromText(text) {
  const s = String(text || '').toLowerCase();
  if (/gown|dress|maxi|frock|anarkali|ball ?gown|evening wear/.test(s)) return GOWN_ID;
  if (/blouse|saree|sari|choli|crop top|lace.?up|halter|sweetheart/.test(s)) return BLOUSE_ID;
  if (/skirt|gingham/.test(s)) return 'skirt';
  if (/cushion|pillow/.test(s)) return 'pillow';
  if (/short|jean|denim|trouser|pant/.test(s)) return 'shorts';
  if (/apron/.test(s)) return 'apron';
  if (/scrunch|hair tie|hair/.test(s)) return 'scrunchie';
  if (/tote|bag|shopper/.test(s)) return 'tote';
  return null;
}
