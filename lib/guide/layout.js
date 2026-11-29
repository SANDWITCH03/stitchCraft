// Cutting layout: places the pieces (with seam allowance) on fabric folded in
// half lengthways and works out how much fabric to buy.
import { cutLine, bbox } from './geometry.js';

export const FABRICS = {
  main: { name: 'Main fabric', kind: 'Silk or art silk', width: 112 },
  lining: { name: 'Lining', kind: 'Soft cotton (mul cotton or cotton voile)', width: 112 },
  interfacing: { name: 'Fusible interfacing', kind: 'Light iron-on interfacing', width: 90 },
};

const GAP = 1.5;      // space between pieces, cm
const EXTRA = 10;     // straightening the cut end and shrinkage, cm

export function layoutFor(pieces, fabricKey, fabrics = FABRICS) {
  const fab = fabrics[fabricKey] || FABRICS[fabricKey];
  const W = fab.width / 2 - 1; // folded, minus a little for the selvedge
  const items = pieces.filter((p) => p.fabric.includes(fabricKey)).map((p) => {
    const cut = cutLine(p.edges);
    const b = bbox(cut);
    return { piece: p, cut, b, w: b.w + GAP, h: b.h + GAP, fold: !!p.fold };
  });
  const shelves = [];
  let y = 0;
  items.forEach((it) => {
    let s = shelves.find((sh) => !it.fold && sh.x + it.w <= W && (it.h <= sh.h || sh === shelves[shelves.length - 1]));
    if (!s) { s = { y, x: 0, h: 0 }; shelves.push(s); }
    it.x = s.x; it.y = s.y;
    s.x += it.w; s.h = Math.max(s.h, it.h);
    y = shelves.reduce((acc, sh) => Math.max(acc, sh.y + sh.h), 0);
  });
  const used = y;
  const buy = Math.ceil((used + EXTRA) / 10) / 10; // metres, rounded up to 10 cm
  return { fabric: fab, key: fabricKey, foldedWidth: fab.width / 2, items, used, buy };
}
