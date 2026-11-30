// Builds a sample guide from the photos in public/samples, the same way the
// Generate PDF button does in the browser.
// Usage: node scripts/make-sample-pdf.mjs [size] [out.pdf] [blouse|gown]
import { readFileSync, writeFileSync } from 'node:fs';
import { jsPDF } from 'jspdf';
import { makeGuide, BLOUSE_ID, GOWN_ID } from '../lib/guide/index.js';
import { buildGuidePdf } from '../lib/guide/buildPdf.js';

const size = process.argv[2] || 'M';
const out = process.argv[3] || 'sample-guide.pdf';
const which = process.argv[4] || 'blouse';
const root = new URL('../public/', import.meta.url);
const b64 = (p) => readFileSync(new URL(p, root)).toString('base64');
const photo = (name) => {
  const data = 'data:image/jpeg;base64,' + b64('samples/' + name);
  const { width, height } = new jsPDF().getImageProperties(data);
  return { data, w: width, h: height };
};

const SETS = {
  blouse: { id: BLOUSE_ID, rgb: [156, 23, 71], swatch: 'blouse-swatch.jpg', photos: { front: 'blouse-front.jpg', back: 'blouse-back.jpg', right: 'blouse-sleeve.jpg' } },
  gown: { id: GOWN_ID, rgb: [110, 22, 40], swatch: 'gown-swatch.jpg', photos: { front: 'gown-front.jpg', back: 'gown-back.jpg', left: 'gown-bodice.jpg', right: 'gown-bow.jpg' } },
};
const set = SETS[which];
const photos = { front: null, back: null, left: null, right: null };
Object.entries(set.photos).forEach(([k, f]) => { photos[k] = photo(f); });
const doc = buildGuidePdf({
  jsPDF,
  fonts: { regular: b64('fonts/ArchivoNarrow-Regular.ttf'), bold: b64('fonts/ArchivoNarrow-Bold.ttf') },
  guide: makeGuide(set.id, size),
  photos,
  swatch: photo(set.swatch),
  fabricRGB: set.rgb,
  match: { status: 'exact' },
});
writeFileSync(out, Buffer.from(doc.output('arraybuffer')));
console.log('wrote', out, doc.getNumberOfPages(), 'pages');
