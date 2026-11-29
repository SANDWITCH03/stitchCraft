// Browser-only helpers for the uploaded photos: shrink them for the PDF, pick
// the main fabric colour, cut a small fabric swatch, and fingerprint the photo
// (dHash) so it can be matched against the reference photos of each template.
// Everything runs on the device; no photo is uploaded anywhere.

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

export async function readPhoto(file, max = 1100) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImg(url);
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    return { data: c.toDataURL('image/jpeg', 0.85), w, h, canvas: c };
  } finally { URL.revokeObjectURL(url); }
}

export function dHash(canvas) {
  const a = document.createElement('canvas'); a.width = 90; a.height = 80;
  const g = a.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(canvas, 0, 0, 90, 80);
  const d = g.getImageData(0, 0, 90, 80).data;
  const cell = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) {
    let s = 0;
    for (let yy = 0; yy < 10; yy++) for (let xx = 0; xx < 10; xx++) {
      const i = ((y * 10 + yy) * 90 + x * 10 + xx) * 4;
      s += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    }
    cell.push(s);
  }
  let bits = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += cell[y * 9 + x] > cell[y * 9 + x + 1] ? '1' : '0';
  return BigInt('0b' + bits).toString(16).padStart(16, '0');
}

export function hamming(a, b) {
  let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0;
  while (x) { n += Number(x & 1n); x >>= 1n; }
  return n;
}

// Main colour: the most common saturated hue in the middle of the photo.
export function fabricColour(canvas) {
  const w = canvas.width, h = canvas.height;
  const d = canvas.getContext('2d').getImageData(Math.round(w * 0.2), Math.round(h * 0.15), Math.round(w * 0.6), Math.round(h * 0.6)).data;
  const bins = Array.from({ length: 24 }, () => ({ n: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < d.length; i += 16) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 30 || mx - mn < 45) continue; // skip greys, whites, very dark pixels
    let hue = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn);
    hue = ((hue * 60) + 360) % 360;
    const k = bins[Math.floor(hue / 15)]; k.n++; k.r += r; k.g += g; k.b += b;
  }
  const best = bins.reduce((a, b) => (b.n > a.n ? b : a));
  if (!best.n) return [122, 31, 43];
  return [best.r / best.n, best.g / best.n, best.b / best.n].map(Math.round);
}

// A small patch of plain fabric: the cell near the middle of the photo whose
// colour is closest to the main fabric colour and most even. null if none fits.
export function swatch(canvas, rgb) {
  const w = canvas.width, h = canvas.height, g = canvas.getContext('2d');
  const sw = Math.max(8, Math.round(w * 0.12)), sh = Math.max(8, Math.round(h * 0.07));
  let best = null;
  for (let gy = 0; gy < 8; gy++) for (let gx = 0; gx < 7; gx++) {
    const sx = Math.round(w * (0.15 + gx * 0.1)), sy = Math.round(h * (0.12 + gy * 0.08));
    if (sx + sw > w || sy + sh > h) continue;
    const d = g.getImageData(sx, sy, sw, sh).data;
    let n = 0, mr = 0, mg = 0, mb = 0, v = 0;
    for (let i = 0; i < d.length; i += 8) { mr += d[i]; mg += d[i + 1]; mb += d[i + 2]; n++; }
    mr /= n; mg /= n; mb /= n;
    for (let i = 0; i < d.length; i += 8) v += Math.abs(d[i] - mr) + Math.abs(d[i + 1] - mg) + Math.abs(d[i + 2] - mb);
    const score = Math.hypot(mr - rgb[0], mg - rgb[1], mb - rgb[2]) + (v / n) * 1.5;
    if (!best || score < best.score) best = { score, sx, sy };
  }
  if (!best || best.score > 90) return null;
  const c = document.createElement('canvas'); c.width = sw; c.height = sh;
  c.getContext('2d').drawImage(canvas, best.sx, best.sy, sw, sh, 0, 0, sw, sh);
  return { data: c.toDataURL('image/jpeg', 0.9), w: sw, h: sh };
}

const toB64 = (buf) => {
  let s = ''; const b = new Uint8Array(buf);
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
};
export async function loadFonts() {
  try {
    const [r, b] = await Promise.all(['/fonts/ArchivoNarrow-Regular.ttf', '/fonts/ArchivoNarrow-Bold.ttf'].map((u) => fetch(u).then((x) => { if (!x.ok) throw new Error(u); return x.arrayBuffer(); })));
    return { regular: toB64(r), bold: toB64(b) };
  } catch { return null; }
}
