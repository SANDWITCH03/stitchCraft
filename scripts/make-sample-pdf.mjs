// Builds the sample guide from the photos in public/samples, the same way the
// Generate PDF button does in the browser. Usage: node scripts/make-sample-pdf.mjs [size] [out.pdf]
import { readFileSync, writeFileSync } from 'node:fs';
import { jsPDF } from 'jspdf';
import { makeGuide, DEFAULT_TEMPLATE } from '../lib/guide/index.js';
import { buildGuidePdf } from '../lib/guide/buildPdf.js';

const size = process.argv[2] || 'M';
const out = process.argv[3] || 'sample-guide.pdf';
const root = new URL('../public/', import.meta.url);
const b64 = (p) => readFileSync(new URL(p, root)).toString('base64');
const photo = (name) => {
  const data = 'data:image/jpeg;base64,' + b64('samples/' + name);
  const { width, height } = new jsPDF().getImageProperties(data);
  return { data, w: width, h: height };
};

const photos = { front: photo('blouse-front.jpg'), back: photo('blouse-back.jpg'), left: null, right: photo('blouse-sleeve.jpg') };
const doc = buildGuidePdf({
  jsPDF,
  fonts: { regular: b64('fonts/ArchivoNarrow-Regular.ttf'), bold: b64('fonts/ArchivoNarrow-Bold.ttf') },
  guide: makeGuide(DEFAULT_TEMPLATE, size),
  photos,
  swatch: photo('blouse-swatch.jpg'),
  fabricRGB: [156, 23, 71],
  match: { status: 'exact' },
});
writeFileSync(out, Buffer.from(doc.output('arraybuffer')));
console.log('wrote', out);
