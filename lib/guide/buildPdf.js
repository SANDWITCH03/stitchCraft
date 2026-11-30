// Builds the sewing-guide PDF with jsPDF. Runs in the browser (the Generate PDF
// button) and in Node (scripts/make-sample-pdf.mjs). Nothing here calls a server.
//
// buildGuidePdf({ jsPDF, fonts, guide, photos, swatch, fabricRGB, match })
//   jsPDF     the jsPDF class
//   fonts     { regular, bold } base64 TTF strings (Archivo Narrow), optional
//   guide     the result of template.draft(size) with steps attached
//   photos    { front, back, left, right } each { data: dataURL, w, h } or null
//   swatch    { data, w, h } small crop of the fabric from the front photo, optional
//   fabricRGB [r, g, b] main fabric colour picked from the photo
//   match     { status: 'exact' | 'template' | 'chosen', note }

import { cutLine, bbox, length, pt, normalOut } from './geometry.js';
import { SIZES, MEASURES, toIn } from './sizes.js';
import { layoutFor } from './layout.js';
import { buildToteGuide } from './toteGuide.js';

const PW = 210, PH = 297, MG = 14, CW = PW - 2 * MG;
const C = {
  maroon: [122, 31, 43], deep: [74, 15, 24], gold: [233, 184, 114], goldInk: [150, 104, 24],
  ink: [42, 18, 22], muted: [110, 82, 87], line: [234, 217, 219], paper: [250, 244, 244], white: [255, 255, 255],
  lining: [244, 238, 226], interfacing: [236, 236, 236], grid: [240, 226, 228],
};
const JOIN_COL = [[122, 31, 43], [196, 132, 20], [22, 120, 122], [44, 84, 170], [58, 132, 62], [120, 62, 150], [214, 96, 30], [200, 56, 110]];
const r1 = (v) => Math.round(v * 10) / 10;
const cmTxt = (v) => `${r1(v)} cm`;

export function buildGuidePdf({ jsPDF, fonts, guide, photos = {}, swatch = null, fabricRGB = [156, 23, 71], match = { status: 'template' } }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  let F = 'helvetica';
  if (fonts?.regular && fonts?.bold) {
    doc.addFileToVFS('AN-Regular.ttf', fonts.regular); doc.addFont('AN-Regular.ttf', 'ArchivoNarrow', 'normal');
    doc.addFileToVFS('AN-Bold.ttf', fonts.bold); doc.addFont('AN-Bold.ttf', 'ArchivoNarrow', 'bold');
    F = 'ArchivoNarrow';
  }
  if (guide.meta.compact === 'tote') return buildToteGuide({ doc, F, fabricRGB, match });
  const { meta, m, pieces } = guide;
  const byKey = Object.fromEntries(pieces.map((p) => [p.key, p]));
  const BLOUSE = meta.id === 'sweetheart-laceup-blouse';
  const FABS = Object.keys(meta.fabrics || { main: 1 });
  const layouts = Object.fromEntries(FABS.map((k) => [k, layoutFor(pieces, k, meta.fabrics)]));
  const JOINS = guide.joins || [];
  const sizeTxt = meta.sized === false ? 'one size' : `size ${m.key}`;
  const fabricLight = fabricRGB.map((v) => Math.round(v + (255 - v) * 0.55));
  let pageNo = 0;

  // ---------- text and drawing helpers ----------
  const font = (w = 'normal', size = 10, col = C.ink) => { doc.setFont(F, w); doc.setFontSize(size); doc.setTextColor(...col); };
  const para = (str, x, y, w, size = 10, col = C.ink, weight = 'normal', lh = 1.32) => {
    font(weight, size, col);
    const lines = doc.splitTextToSize(str, w);
    doc.text(lines, x, y, { baseline: 'top', lineHeightFactor: lh });
    return y + lines.length * size * 0.3528 * lh;
  };
  const textH = (str, w, size = 10, lh = 1.32) => { font('normal', size); return doc.splitTextToSize(str, w).length * size * 0.3528 * lh; };
  const poly = (pts, style, closed = true) => {
    if (pts.length < 2) return;
    const d = [];
    for (let i = 1; i < pts.length; i++) d.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
    doc.lines(d, pts[0][0], pts[0][1], [1, 1], style, closed);
  };
  const dash = (on) => doc.setLineDashPattern(on ? [1.6, 1.1] : [], 0);
  const alpha = (a) => doc.setGState(new doc.GState({ opacity: a }));
  const arrowHead = (x, y, ang, sz = 1.6) => {
    poly([[x, y], [x - sz * Math.cos(ang - 0.45), y - sz * Math.sin(ang - 0.45)], [x - sz * Math.cos(ang + 0.45), y - sz * Math.sin(ang + 0.45)]], 'F');
  };

  const header = (title, part) => {
    if (pageNo > 0) doc.addPage();
    pageNo++;
    doc.setFillColor(...C.deep); doc.rect(0, 0, PW, 16, 'F');
    doc.setFillColor(...C.gold); doc.rect(0, 16, PW, 0.8, 'F');
    font('bold', 12, C.white); doc.text('StitchCraft', MG, 10.2);
    font('normal', 9, C.gold); doc.text(part || '', PW - MG, 10.2, { align: 'right' });
    font('bold', 19, C.maroon); doc.text(title, MG, 30);
    footer();
    return 38;
  };
  const footer = () => {
    doc.setDrawColor(...C.line); doc.setLineWidth(0.3); doc.line(MG, PH - 12, PW - MG, PH - 12);
    font('normal', 8, C.muted);
    doc.text(`${meta.name} · ${sizeTxt} · all measurements in cm unless marked`, MG, PH - 7.5);
    doc.text(String(pageNo), PW - MG, PH - 7.5, { align: 'right' });
  };
  const sectionTitle = (str, y) => { font('bold', 12, C.maroon); doc.text(str, MG, y, { baseline: 'top' }); return y + 6.5; };
  const box = (x, y, w, h, fill = C.paper) => { doc.setFillColor(...fill); doc.setDrawColor(...C.line); doc.setLineWidth(0.3); doc.roundedRect(x, y, w, h, 2, 2, 'FD'); };

  const table = (x, y, cols, rows, opts = {}) => {
    const size = opts.size || 9, rowH = opts.rowH || 6.2;
    let cy = y;
    doc.setFillColor(...C.maroon); doc.rect(x, cy, cols.reduce((s, c) => s + c.w, 0), rowH, 'F');
    let cx = x;
    cols.forEach((c) => { font('bold', size, C.white); doc.text(c.t, cx + 1.8, cy + rowH / 2, { baseline: 'middle' }); cx += c.w; });
    cy += rowH;
    rows.forEach((r, ri) => {
      const hs = cols.map((c, i) => (c.wrap ? textH(String(r.cells[i]), c.w - 3.6, size, 1.2) + 2.4 : rowH));
      const h = Math.max(rowH, ...hs);
      const fill = r.hl ? [250, 233, 200] : ri % 2 ? C.white : C.paper;
      doc.setFillColor(...fill); doc.rect(x, cy, cols.reduce((s, c) => s + c.w, 0), h, 'F');
      cx = x;
      cols.forEach((c, i) => {
        const v = String(r.cells[i]);
        if (c.wrap) para(v, cx + 1.8, cy + 1.3, c.w - 3.6, size, C.ink, i === 0 && opts.boldFirst ? 'bold' : 'normal', 1.2);
        else { font(r.hl || (i === 0 && opts.boldFirst) ? 'bold' : 'normal', size, C.ink); doc.text(v, cx + 1.8, cy + h / 2, { baseline: 'middle' }); }
        cx += c.w;
      });
      cy += h;
    });
    doc.setDrawColor(...C.line); doc.setLineWidth(0.3); doc.rect(x, y, cols.reduce((s, c) => s + c.w, 0), cy - y, 'S');
    return cy;
  };

  const image = (ph, x, y, w, h, caption) => {
    box(x, y, w, h, C.white);
    if (ph?.data) {
      const k = Math.min((w - 2) / ph.w, (h - 2) / ph.h);
      const iw = ph.w * k, ih = ph.h * k;
      doc.addImage(ph.data, ph.data.startsWith('data:image/png') ? 'PNG' : 'JPEG', x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    } else {
      font('normal', 9, C.muted); doc.text('Not uploaded (optional)', x + w / 2, y + h / 2, { align: 'center', baseline: 'middle' });
    }
    if (caption) { font('bold', 9, C.maroon); doc.text(caption, x, y + h + 4.5); }
  };

  // ---------- scenes: pieces and shapes in cm, fitted into a box in mm ----------
  // item: { piece, dx, dy, mirror, hl: {edgeId: rgb}, fill: 'main'|'lining'|'interfacing'|null, marks, label, stitch, pointsLabels }
  const tf = (p, it) => pt((it.mirror ? -p.x : p.x) + (it.dx || 0), p.y + (it.dy || 0));
  const sceneBox = (items, extra = []) => {
    const all = [];
    items.forEach((it) => { if (it.piece) cutLine(it.piece.edges).forEach((p) => all.push(tf(p, it))); });
    extra.forEach((p) => all.push(p));
    return bbox(all);
  };
  const drawScene = (items, x, y, w, h, opts = {}) => {
    const b = sceneBox(items, opts.extra || []);
    const s = opts.scale || Math.min(w / b.w, h / b.h);
    const ox = x + (w - b.w * s) / 2 - b.x0 * s, oy = y + (opts.top ? 0 : (h - b.h * s) / 2) - b.y0 * s;
    const M = (p) => [ox + p.x * s, oy + p.y * s];
    items.forEach((it) => drawPiece(it, M, s));
    if (opts.after) opts.after(M, s);
    return { s, M, b };
  };

  // Lays items out left to right. Items with the same g share one position
  // (used for a fold piece and its mirror, which together make the opened piece).
  const lay = (items, gap = 5) => {
    let cursor = 0, i = 0;
    while (i < items.length) {
      const grp = [items[i]];
      while (items[i].g && items[i + 1] && items[i + 1].g === items[i].g) grp.push(items[++i]);
      i++;
      const xs = [];
      grp.forEach((it) => cutLine(it.piece.edges).forEach((q) => xs.push(tf(q, { ...it, dx: 0, dy: 0 }).x)));
      const x0 = Math.min(...xs), x1 = Math.max(...xs);
      grp.forEach((it) => { it.dx = cursor - x0; it.cx = cursor + (x1 - x0) / 2; });
      cursor += x1 - x0 + gap;
    }
    return items;
  };

  // Wraps items into rows no wider than maxW (cm). Same g = one opened-out group.
  const flow = (items, maxW, gap = 5) => {
    const groups = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].g && groups.length && groups[groups.length - 1][0].g === items[i].g) groups[groups.length - 1].push(items[i]);
      else groups.push([items[i]]);
    }
    let cx = 0, cy = 0, rowH = 0;
    groups.forEach((grp) => {
      const ps = [];
      grp.forEach((it) => cutLine(it.piece.edges).forEach((q) => ps.push(tf(q, { ...it, dx: 0, dy: 0 }))));
      const b = bbox(ps);
      if (cx > 0 && cx + b.w > maxW) { cx = 0; cy += rowH + gap; rowH = 0; }
      grp.forEach((it) => { it.dx = cx - b.x0; it.dy = cy - b.y0; it.cx = cx + b.w / 2; it.by = cy + b.h; });
      cx += b.w + gap; rowH = Math.max(rowH, b.h);
    });
    return items;
  };
  // Tries different row widths and keeps the one that draws biggest in the box.
  const bestFlow = (make, boxW, boxH, gap = 5) => {
    let best = null;
    const ws = [];
    const probe = make();
    const singles = probe.map((it) => bbox(cutLine(it.piece.edges)).w);
    const total = singles.reduce((a, b) => a + b + gap, 0);
    for (let k = 1; k <= 12; k++) ws.push(Math.max(...singles) * 2 + (total * k) / 12);
    ws.forEach((mw) => {
      const its = flow(make(), mw, gap);
      const b = sceneBox(its);
      const sc = Math.min(boxW / b.w, boxH / b.h);
      if (!best || sc > best.sc) best = { sc, mw };
    });
    return flow(make(), best.mw, gap);
  };
  const totalW = (list) => list.reduce((acc, p) => acc + bbox(cutLine(p.edges)).w * (p.fold ? 2 : 1) + 5, 0);
  // every piece once, fold pieces opened out
  const openedItems = (base, list = pieces) => list.flatMap((p) => (p.fold
    ? [{ ...base, piece: p, g: p.key, mirror: true }, { ...base, piece: p, g: p.key, label: false }]
    : [{ ...base, piece: p }]));
  const copiesItems = (base, list = pieces) => list.flatMap((p) => (p.fold
    ? [{ ...base, piece: p, g: p.key, mirror: true }, { ...base, piece: p, g: p.key, label: false }]
    : Array.from({ length: p.count || 1 }, (_, i) => ({ ...base, piece: p, mirror: i % 2 === 1, label: i === 0 ? base.label : false }))));

  const fillFor = (kind) => (kind === 'main' ? fabricRGB : kind === 'lining' ? C.lining : kind === 'interfacing' ? C.interfacing : null);

  function drawPiece(it, M, s) {
    const p = it.piece;
    const cut = cutLine(p.edges).map((q) => M(tf(q, it)));
    const sew = p.outline.map((q) => M(tf(q, it)));
    if (it.fill) {
      if (it.fill === 'main' && swatch?.data) {
        doc.saveGraphicsState();
        poly(cut, null); doc.clip(); doc.discardPath();
        const bx = bbox(cut.map(([a, c]) => pt(a, c)));
        const k = Math.max(bx.w / swatch.w, bx.h / swatch.h);
        doc.addImage(swatch.data, 'JPEG', bx.x0, bx.y0, swatch.w * k, swatch.h * k);
        doc.restoreGraphicsState();
      } else {
        doc.setFillColor(...fillFor(it.fill)); poly(cut, 'F');
      }
    }
    const onDark = it.fill === 'main';
    const ink = onDark ? C.white : C.ink;
    doc.setDrawColor(...(onDark ? C.deep : C.ink)); doc.setLineWidth(0.35); dash(false); poly(cut, 'S');
    if (it.stitch !== false) { doc.setDrawColor(...(onDark ? [255, 220, 230] : C.muted)); doc.setLineWidth(0.2); dash(true); poly(sew, 'S'); dash(false); }

    // highlighted edges (the seam this step is about)
    Object.entries(it.hl || {}).forEach(([id, col]) => {
      const e = p.edges.find((ed) => ed.id === id); if (!e) return;
      doc.setDrawColor(...col); doc.setLineWidth(1.1); poly(e.pts.map((q) => M(tf(q, it))), 'S', false);
    });

    if (it.marks !== false) {
      doc.setLineWidth(0.25); doc.setDrawColor(...ink); doc.setFillColor(...ink);
      // fold
      if (p.fold) {
        const e = p.edges.find((ed) => ed.id === p.fold);
        const a = M(tf(e.pts[0], it)), c = M(tf(e.pts[e.pts.length - 1], it));
        const off = (it.mirror ? 1 : -1) * 0; // fold sits on the cut line
        const midY = (a[1] + c[1]) / 2;
        doc.setDrawColor(...C.goldInk); doc.setLineWidth(0.6); doc.line(a[0] + off, a[1], c[0] + off, c[1]);
        if (s > 1.4) {
          font('bold', Math.min(7, s * 2.6), C.goldInk);
          doc.text('PLACE ON FOLD', a[0] + (it.mirror ? -1.8 : 1.8), midY, { angle: 90, align: 'center', baseline: it.mirror ? 'bottom' : 'top' });
        }
        doc.setLineWidth(0.25);
      }
      // grainline
      if (p.grain) {
        const [g0, g1] = p.grain.map((q) => M(tf(q, it)));
        doc.setDrawColor(...ink); doc.setFillColor(...ink); doc.line(g0[0], g0[1], g1[0], g1[1]);
        arrowHead(g0[0], g0[1], -Math.PI / 2, Math.max(1, s * 0.8)); arrowHead(g1[0], g1[1], Math.PI / 2, Math.max(1, s * 0.8));
      }
      // darts
      (p.darts || []).forEach((d) => {
        const t = M(tf(d.tip, it)), a = M(tf(d.legs[0], it)), c = M(tf(d.legs[1], it));
        doc.setDrawColor(...(it.dartHl ? C.gold : ink)); doc.setLineWidth(it.dartHl ? 0.7 : 0.25);
        doc.line(a[0], a[1], t[0], t[1]); doc.line(c[0], c[1], t[0], t[1]);
        doc.setLineWidth(0.25);
      });
      // loops on the back opening
      if (p.loops && it.loops !== false) {
        doc.setDrawColor(...(it.loopsHl ? C.gold : ink)); doc.setLineWidth(it.loopsHl ? 0.6 : 0.25);
        p.loops.forEach((q) => { const [lx, ly] = M(tf(q, it)); doc.circle(lx, ly, Math.max(0.5, s * 0.35), 'S'); });
        doc.setLineWidth(0.25);
      }
      // sleeve slit and gather marks
      if (p.slit) {
        const [a, c] = p.slit.map((q) => M(tf(q, it)));
        doc.setDrawColor(...(it.slitHl ? C.gold : ink)); doc.setLineWidth(it.slitHl ? 0.8 : 0.4); doc.line(a[0], a[1], c[0], c[1]);
        if (s > 1.4) { font('bold', Math.min(7, s * 2.4), it.slitHl ? C.goldInk : ink); doc.text('SLIT', c[0] + 1, (a[1] + c[1]) / 2, { angle: 90, align: 'center' }); }
        doc.setLineWidth(0.25);
      }
      // pleat lines
      (p.lines || []).forEach(([a0, a1]) => {
        const [x0, y0] = M(tf(a0, it)), [x1, y1] = M(tf(a1, it));
        doc.setDrawColor(...(it.linesHl ? C.gold : ink)); doc.setLineWidth(it.linesHl ? 0.6 : 0.25); dash(true); doc.line(x0, y0, x1, y1); dash(false);
        doc.setLineWidth(0.25);
      });
      if (p.gathers) {
        p.gathers.forEach((q) => { const [gx, gy] = M(tf(q, it)); doc.setFillColor(...ink); doc.circle(gx, gy, Math.max(0.45, s * 0.25), 'F'); });
      }
      // notches
      (p.notches || []).forEach((n) => { const [nx, ny] = M(tf(n.at, it)); doc.setFillColor(...ink); poly([[nx - 1, ny - 1.6], [nx + 1, ny - 1.6], [nx, ny]], 'F'); });
      if (p.marks) p.marks.forEach((mk) => { const [mx, my] = M(tf(mk.at, it)); doc.setDrawColor(...ink); doc.line(mx - 1.2, my, mx + 1.2, my); doc.line(mx, my - 1.2, mx, my + 1.2); });
    }

    if (it.label !== false) {
      const [lx, ly] = M(tf(p.label, it));
      const big = Math.max(9, Math.min(30, s * 7));
      font('bold', big, onDark ? C.white : C.maroon);
      doc.text(p.id, lx, ly, { baseline: 'top' });
      if (it.label === 'full' || (it.label === undefined && s > 1.6)) {
        const ls = Math.max(6.5, Math.min(10, s * 2.6));
        font('bold', ls, ink); doc.text(p.name, lx, ly + big * 0.38 + 1.5, { baseline: 'top' });
        font('normal', ls, ink); doc.text(it.cutText || p.cut, lx, ly + big * 0.38 + 1.5 + ls * 0.45, { baseline: 'top' });
      }
    }
  }

  const legend = (x, y) => {
    doc.setLineWidth(0.35); doc.setDrawColor(...C.ink); dash(false); doc.line(x, y, x + 9, y);
    font('normal', 8.5, C.ink); doc.text('Cutting line', x + 11, y, { baseline: 'middle' });
    doc.setLineWidth(0.25); doc.setDrawColor(...C.muted); dash(true); doc.line(x + 34, y, x + 43, y); dash(false);
    doc.text('Stitching line', x + 45, y, { baseline: 'middle' });
    doc.setDrawColor(...C.goldInk); doc.setLineWidth(0.6); doc.line(x + 70, y, x + 79, y);
    doc.text('Fold', x + 81, y, { baseline: 'middle' });
    doc.setDrawColor(...C.ink); doc.setFillColor(...C.ink); doc.setLineWidth(0.25); doc.line(x + 93, y, x + 103, y); arrowHead(x + 103, y, 0, 1.2); arrowHead(x + 93, y, Math.PI, 1.2);
    doc.text('Grainline (parallel to selvedge)', x + 105, y, { baseline: 'middle' });
    poly([[x + 153, y - 1.2], [x + 155, y - 1.2], [x + 154, y + 0.6]], 'F');
    doc.text('Notch', x + 157, y, { baseline: 'middle' });
  };

  // =====================================================================
  // 1. Cover
  // =====================================================================
  pageNo++;
  doc.setFillColor(...C.deep); doc.rect(0, 0, PW, 78, 'F');
  doc.setFillColor(...C.gold); doc.rect(0, 78, PW, 1.2, 'F');
  font('bold', 13, C.gold); doc.text('StitchCraft · sewing guide', MG, 18);
  font('bold', 27, C.white);
  const tl = doc.splitTextToSize(meta.name, CW); doc.text(tl, MG, 32, { baseline: 'top', lineHeightFactor: 1.05 });
  font('normal', 11, [240, 210, 214]);
  doc.text(`${meta.sized === false ? (meta.finished || 'One size') : 'Size ' + m.label} · ${meta.difficulty} · ${meta.time}`, MG, 32 + tl.length * 10 + 4, { baseline: 'top' });

  let y = 88;
  const pw4 = (CW - 3 * 4) / 4;
  const hasPhotos = Object.values(photos).some((v) => v?.data);
  if (hasPhotos) {
    [['front', 'Front'], ['back', 'Back'], ['left', 'Left side'], ['right', 'Right side']].forEach(([k, lab], i) => image(photos[k], MG + i * (pw4 + 4), y, pw4, 58, lab + (k === 'front' || k === 'back' ? '' : ' (optional)')));
  } else {
    box(MG, y, CW, 62, C.white);
    drawScene(bestFlow(() => copiesItems({ fill: 'main', label: 'letter', stitch: false, marks: false }), CW - 8, 54), MG + 4, y + 4, CW - 8, 54);
  }
  y += 70;
  const st = match.status;
  box(MG, y, CW, 27, st !== 'template' ? [244, 250, 240] : [253, 246, 232]);
  font('bold', 10.5, C.maroon);
  doc.text({ exact: 'Recognised from your photos', chosen: 'Style chosen by you', described: 'Made from your description', project: 'Starter project' }[st] || 'Closest style template', MG + 4, y + 6);
  para(match.note || (st === 'exact'
    ? 'Your photos match this style. The pattern below is drafted for it from the standard size chart.'
    : st === 'project' ? `You picked the ${meta.name.toLowerCase()} starter project. Everything below is drafted for it.`
    : st === 'described' ? `Made from your description. The closest project StitchCraft knows is the ${meta.name.toLowerCase()}.`
    : st === 'chosen' ? 'You chose this style. The pattern below is drafted for it.'
    : 'StitchCraft could not recognise this exact garment, so the guide uses the closest style template. Check the photos on this page against the drawings before you cut.'), MG + 4, y + 9, CW - 8, 9.2, C.ink);
  y += 33;
  y = sectionTitle('What you are making', y);
  y = para(meta.description, MG, y, CW, 10) + 2;
  const half = (CW - 6) / 2;
  meta.features.forEach((f, i) => {
    const cx = MG + (i % 2) * (half + 6), cy = y + Math.floor(i / 2) * 6;
    doc.setFillColor(...C.gold); doc.circle(cx + 1.3, cy + 1.9, 1, 'F');
    font('normal', 9.5, C.ink); doc.text(f, cx + 4, cy, { baseline: 'top' });
  });
  y += Math.ceil(meta.features.length / 2) * 6 + 4;
  y = sectionTitle('Inside this guide', y);
  const toc = [meta.sized === false ? 'Finished size' : 'Measurements and size chart', 'Fabric and everything you need', 'Pattern pieces, drafted by measurement', 'Cutting layout and the cut pieces', 'How the pieces join', `${guide.steps.length} sewing steps, in order`];
  toc.forEach((t, i) => { font('normal', 9.5, C.ink); doc.text(`${i + 1}.  ${t}`, MG + (i % 2) * (half + 6), y + Math.floor(i / 2) * 5.6, { baseline: 'top' }); });
  footer();

  // =====================================================================
  // 2. Measurements
  // =====================================================================
  if (meta.sized === false) {
    y = header('Finished size', 'One size');
    y = para(`This project is one size: ${meta.finished || 'see the drafting pages'}. There is nothing to measure on your body. The pieces are drafted with the measurements on the drafting pages, which already include seam allowances on the cutting line.`, MG, y, CW, 10) + 4;
    y = table(MG, y, [{ t: 'Piece', w: 50 }, { t: 'Finished width', w: 40 }, { t: 'Finished height', w: 40 }, { t: 'How many', w: CW - 130 }],
      pieces.map((p) => { const b = bbox(p.outline); return { cells: [`${p.id}. ${p.name}`, cmTxt(b.w * (p.fold ? 2 : 1)), cmTxt(b.h), p.cut] }; }), { boldFirst: true });
  } else {
    const MS = MEASURES.filter(([k]) => (meta.measures || MEASURES.map((q) => q[0])).includes(k));
    y = header('Measurements', 'Size chart');
    y = para(`This guide uses the StitchCraft standard size chart. All numbers are body measurements: the pattern adds the ease (room to move) for you. Your size, ${m.label}, is highlighted. To draft another size, generate the PDF again and pick it.`, MG, y, CW, 10) + 3;
    const colW = [46, ...SIZES.map(() => (CW - 46) / SIZES.length)];
    y = table(MG, y, [{ t: 'Body measurement', w: colW[0] }, ...SIZES.map((sz, i) => ({ t: sz.key === m.key ? `${sz.label} •` : sz.label, w: colW[i + 1] }))],
      MS.map(([k, lab]) => ({ cells: [lab, ...SIZES.map((sz) => (sz.key === m.key ? `[${r1(sz[k])}]` : r1(sz[k])))] })), { boldFirst: true, size: 8.8 });
    y += 6;
    y = sectionTitle(`Your size ${m.key}, and how to measure`, y);
    y = table(MG, y, [{ t: 'Measurement', w: 40 }, { t: 'cm', w: 18 }, { t: 'inches', w: 20 }, { t: 'How to measure', w: CW - 78, wrap: true }],
      MS.map(([k, lab, how]) => ({ cells: [lab, r1(m[k]), toIn(m[k]), how] })), { boldFirst: true, size: 8.8 });
    y += 5;
    para(meta.measureTip || (BLOUSE ? 'Tip: measure over the bra you will wear with the blouse. Keep the tape level and snug, with one finger of room underneath.' : 'Tip: measure over thin clothing. Keep the tape level and snug, with one finger of room underneath.'), MG, y, CW, 9, C.muted);
  }

  // =====================================================================
  // 3. Fabric and notions
  // =====================================================================
  y = header('Fabric and what you need', 'Shopping list');
  y = sectionTitle('Fabric to buy', y);
  y = table(MG, y, [{ t: 'Fabric', w: 38 }, { t: 'Type', w: 58 }, { t: 'Width', w: 26 }, { t: 'Buy', w: 22 }, { t: 'Used for', w: CW - 144, wrap: true }],
    FABS.map((k) => ({ cells: [layouts[k].fabric.name, layouts[k].fabric.kind, `${layouts[k].fabric.width} cm`, `${layouts[k].buy.toFixed(1)} m`, layouts[k].items.map((it) => it.piece.name).join(', ')] })), { boldFirst: true });
  y = para(`Amounts include 10 cm for straightening the cut end. If your fabric is narrower than ${layouts.main.fabric.width} cm, buy ${(layouts.main.buy + 0.4).toFixed(1)} m. ${hasPhotos ? 'Main colour picked from your photo:' : 'Suggested colour:'}`, MG, y + 3, CW - 20, 9, C.muted);
  doc.setFillColor(...fabricRGB); doc.roundedRect(PW - MG - 16, y - 6, 16, 6, 1, 1, 'F');
  y += 5;
  y = sectionTitle('Notions', y);
  y = table(MG, y, [{ t: 'Item', w: 34 }, { t: 'Amount and notes', w: CW - 34, wrap: true }], guide.notions.map(([a, b]) => ({ cells: [a, b] })), { boldFirst: true });
  y += 5;
  y = sectionTitle('Pieces to cut', y);
  y = table(MG, y, [{ t: '', w: 10 }, { t: 'Piece', w: 42 }, { t: 'How many', w: 50 }, { t: 'Cut from', w: CW - 102 }],
    pieces.map((p) => ({ cells: [p.id, p.name, p.cut, p.fabric.map((f) => layouts[f].fabric.name).join(', ')] })), { boldFirst: true });
  y += 5;
  y = sectionTitle('Tools', y);
  guide.tools.forEach((t, i) => { font('normal', 9.5); doc.text('•  ' + t, MG + (i % 2) * (half + 6), y + Math.floor(i / 2) * 5.4, { baseline: 'top' }); });
  y += Math.ceil(guide.tools.length / 2) * 5.4 + 4;
  const sa = guide.numbers.SA;
  para(BLOUSE ? `Seam allowances are already added to the cutting line: ${sa.shoulder} cm at shoulders and sleeve seams, ${sa.side} cm at the side seams (extra, for fitting), ${sa.edge} cm on necklines, armholes, hems and band edges, none on a fold.`
    : 'Seam and hem allowances are already added to the cutting line. Each drafting page shows the allowance beside every edge, and none on a fold.', MG, y, CW, 9.2, C.muted);

  // =====================================================================
  // 4. Pattern pieces overview
  // =====================================================================
  y = header('Pattern pieces', 'All pieces at the same scale');
  y = para('These are all the pieces, drawn at the same scale. Letters match the drafting pages that follow. Grey dashes are where you sew; the solid line is where you cut.', MG, y, CW, 10) + 3;
  legend(MG, y + 2); y += 8;
  if (!BLOUSE) {
    const its = bestFlow(() => pieces.map((p) => ({ piece: p })), CW, PH - y - 32, 6);
    const { s } = drawScene(its, MG, y, CW, PH - y - 32);
    scaleBar(MG, PH - 24, s);
  } else {
    const P = byKey;
    const items = [
      { piece: P.front, dx: 0, dy: 0 },
      { piece: P.back, dx: P.front.pt.UA.x + 6, dy: 0 },
      { piece: P.sleeve, dx: 0, dy: P.front.pt.CB.y + 6 },
      { piece: P.frontBand, dx: P.sleeve.numbersW || guide.numbers.W + 6, dy: P.front.pt.CB.y + 6 },
      { piece: P.backBand, dx: guide.numbers.W + 6, dy: P.front.pt.CB.y + 6 + guide.numbers.BAND + guide.numbers.V_DROP + 6 },
    ];
    const { s } = drawScene(items, MG, y, CW, PH - y - 32);
    scaleBar(MG, PH - 24, s);
  }

  // =====================================================================
  // 5. Drafting pages, one per piece
  // =====================================================================
  const draftIntro = {
    front: 'Draft on the folded fabric (or on paper first). The left edge of the drawing is the fold. Measure every point across from the fold and down from the top line.',
    back: 'Draft once on folded fabric to get the left and right panels in one cut. Points are measured from an imaginary centre-back line, which is the left edge of the grid.',
    sleeve: 'Draw a horizontal top line first. The cap is wider and taller than a plain sleeve so it can be gathered into a puff.',
    frontBand: 'The band is a chevron: its top and bottom edges dip by the same amount at the centre front, so it keeps an even depth.',
    backBand: 'A simple rectangle for each side of the back.',
  };
  pieces.forEach((p) => {
    y = header(`${p.id}. ${p.name}`, 'Drafting by measurement');
    y = para(`${p.cut}, from ${p.fabric.map((f) => layouts[f].fabric.name.toLowerCase()).join(', ')}. ${p.intro || draftIntro[p.key] || ''}`, MG, y, CW, 10) + 2;
    legend(MG, y + 2); y += 7;
    const b = bbox([...cutLine(p.edges), pt(0, 0)]);
    const maxH = p.points.length > 4 ? 128 : 100;
    const s = Math.min(CW / (b.w + 6), maxH / (b.h + 6));
    const gx0 = MG + (CW - (b.w + 6) * s) / 2, gy0 = y + 2;
    const ox = gx0 + 3 * s - b.x0 * s, oy = gy0 + 3 * s - b.y0 * s;
    const M = (q) => [ox + q.x * s, oy + q.y * s];
    // 1 cm grid with 5 cm lines, starting at the drafting origin (0,0)
    const gx = Math.floor(Math.min(0, b.x0) - 1), gx1 = Math.ceil(b.x1 + 1), gy = Math.floor(Math.min(0, b.y0) - 1), gy1 = Math.ceil(b.y1 + 1);
    for (let i = gx; i <= gx1; i++) { doc.setDrawColor(...(i % 5 === 0 ? [228, 200, 205] : C.grid)); doc.setLineWidth(i % 5 === 0 ? 0.25 : 0.12); const [a1, a2] = M(pt(i, gy)); doc.line(a1, a2, a1, M(pt(i, gy1))[1]); }
    for (let j = gy; j <= gy1; j++) { doc.setDrawColor(...(j % 5 === 0 ? [228, 200, 205] : C.grid)); doc.setLineWidth(j % 5 === 0 ? 0.25 : 0.12); const [a1, a2] = M(pt(gx, j)); doc.line(a1, a2, M(pt(gx1, j))[0], a2); }
    font('normal', 6.5, C.muted);
    for (let i = Math.ceil(gx / 5) * 5; i <= gx1; i += 5) { const [tx, ty] = M(pt(i, gy)); doc.text(String(i), tx, ty - 0.8, { align: 'center' }); }
    for (let j = Math.ceil(gy / 5) * 5; j <= gy1; j += 5) { const [tx, ty] = M(pt(gx, j)); doc.text(String(j), tx - 0.8, ty, { align: 'right', baseline: 'middle' }); }
    // origin cross
    doc.setDrawColor(...C.maroon); doc.setLineWidth(0.4); const [o0, o1] = M(pt(0, 0)); doc.line(o0 - 2, o1, o0 + 2, o1); doc.line(o0, o1 - 2, o0, o1 + 2);
    drawPiece({ piece: p, fill: null, label: 'full' }, M, s);
    // seam allowance labels on each edge
    p.edges.forEach((e) => {
      if (!e.sa) return;
      const k = Math.floor(e.pts.length / 2);
      const a = e.pts[Math.max(0, k - 1)], c = e.pts[Math.min(e.pts.length - 1, k)];
      const mid = pt((a.x + c.x) / 2, (a.y + c.y) / 2), nv = normalOut(p.edges, a, c);
      const [lx, ly] = M(pt(mid.x + nv.x * (e.sa + 0.9), mid.y + nv.y * (e.sa + 0.9)));
      font('bold', 6.8, C.goldInk);
      doc.text(String(e.sa), lx, ly, { align: 'center', baseline: 'middle' });
    });
    // drafting points
    p.points.forEach(([L, , px, py]) => {
      const [qx, qy] = M(pt(px, py));
      doc.setFillColor(...C.maroon); doc.circle(qx, qy, 1.9, 'F');
      font('bold', 7.5, C.white); doc.text(L, qx, qy + 0.1, { align: 'center', baseline: 'middle' });
    });
    y = gy0 + (b.h + 6) * s + 6;
    const pts = p.points.map(([L, what, px, py]) => ({ cells: [L, what, cmTxt(px), cmTxt(py), toIn(px), toIn(py)] }));
    y = table(MG, y, [{ t: 'Point', w: 13 }, { t: 'Where it is', w: CW - 13 - 4 * 22 }, { t: 'Across', w: 22 }, { t: 'Down', w: 22 }, { t: 'Across (in)', w: 22 }, { t: 'Down (in)', w: 22 }], pts, { boldFirst: true, size: 8.6, rowH: 5.6 });
    y += 4;
    const lens = p.edges.filter((e) => e.sa).map((e) => `${e.id === 'underarmL' || e.id === 'underarmR' ? 'underarm' : e.id} ${cmTxt(length(e.pts))}`).filter((v, i, a) => a.indexOf(v) === i);
    y = para(`Check your drawing: stitching-line lengths are ${lens.join(', ')}. Small numbers beside each edge are its seam allowance in cm. Join points with straight lines unless the drawing shows a curve; draw curves smoothly through the points.`, MG, y, CW, 8.8, C.muted);
    if (BLOUSE && p.key === 'sleeve') {
      const ah = length(byKey.front.edges.find((e) => e.id === 'armhole').pts) + length(byKey.back.edges.find((e) => e.id === 'armhole').pts);
      para(`The sleeve cap is ${cmTxt(length(p.edges[0].pts))} long and the armhole is ${cmTxt(ah)}, so ${cmTxt(length(p.edges[0].pts) - ah)} is gathered between the two dots on the cap to make the puff. The slit is ${cmTxt(guide.slitLen)} long, from the hem up.`, MG, y + 1.5, CW, 8.8, C.muted);
    }
    if (!BLOUSE && p.key === 'sleeve' && p.gathers && byKey.front && byKey.back) {
      const ah = length(byKey.front.edges.find((e) => e.id === 'armhole').pts) + length(byKey.back.edges.find((e) => e.id === 'armhole').pts);
      para(`The sleeve cap is ${cmTxt(length(p.edges[0].pts))} long and the armhole is ${cmTxt(ah)}. Gather the difference between the two dots. If the cap is much longer than that, take a little off the cap height.`, MG, y + 1.5, CW, 8.8, C.muted);
    }
    if (BLOUSE && p.key === 'back') para(`${p.note} Loop marks: ${guide.loopsPerSide} along the opening.`, MG, y + 1.5, CW, 8.8, C.muted);
    if (BLOUSE && p.key === 'front') para(`The halter string is sewn at point B. Darts: side dart ${guide.numbers.SIDE_DART} cm wide pointing at the bust point; waist dart ${r1(guide.numbers.waistDart)} cm wide under it.`, MG, y + 1.5, CW, 8.8, C.muted);
  });

  // =====================================================================
  // 6. Cutting layout
  // =====================================================================
  y = header('Cutting layout', 'How to place the pieces');
  y = para(`Fold each fabric in half lengthways, right sides together, so the selvedges meet. The fold is on the left of each drawing and the selvedges on the right. Pieces marked "on the fold" touch the fold. Every other piece is cut through both layers, which gives you a left and a right.`, MG, y, CW, 10) + 4;
  {
    const shown = FABS.filter((k) => k !== 'interfacing');
    const lw = shown.length > 1 ? (CW - 10) / 2 : CW;
    const maxLen = Math.max(...shown.map((k) => layouts[k].buy * 100)) + 4;
    const maxFold = Math.max(...shown.map((k) => layouts[k].foldedWidth));
    const s = Math.min((Math.min(lw, 120) - 16) / maxFold, (PH - y - 70) / maxLen);
    shown.forEach((k, i) => {
      const L = layouts[k];
      const x0 = MG + i * (lw + 10) + (lw - L.foldedWidth * s) / 2, y0 = y + 8;
      font('bold', 11, C.maroon); doc.text(`${L.fabric.name}: buy ${L.buy.toFixed(1)} m`, MG + i * (lw + 10), y + 2);
      const len = Math.round(L.buy * 100);
      doc.setFillColor(...(k === 'main' ? fabricLight : [250, 247, 240])); doc.setDrawColor(...C.muted); doc.setLineWidth(0.3);
      doc.rect(x0, y0, L.foldedWidth * s, len * s, 'FD');
      doc.setDrawColor(...C.goldInk); doc.setLineWidth(0.8); doc.line(x0, y0, x0, y0 + len * s);
      font('bold', 6.5, C.goldInk); doc.text('FOLD', x0 - 1.4, y0 + len * s / 2, { angle: 90, align: 'center' });
      font('normal', 6.5, C.muted); doc.text('SELVEDGES', x0 + L.foldedWidth * s + 3.2, y0 + len * s / 2, { angle: 90, align: 'center' });
      L.items.forEach((it) => {
        const dx = it.x - it.b.x0 + 0.75, dy = it.y - it.b.y0 + 0.75 + 2;
        drawPiece({ piece: it.piece, dx, dy, fill: k, label: 'letter', stitch: false, marks: true }, (q) => [x0 + q.x * s, y0 + q.y * s], s);
      });
      // length marker
      doc.setDrawColor(...C.ink); doc.setFillColor(...C.ink); doc.setLineWidth(0.25);
      const lx = x0 + L.foldedWidth * s + 7;
      doc.line(lx, y0, lx, y0 + len * s); arrowHead(lx, y0, -Math.PI / 2, 1.3); arrowHead(lx, y0 + len * s, Math.PI / 2, 1.3);
      font('bold', 7.5, C.ink); doc.text(`${len} cm`, lx + 1.5, y0 + len * s / 2, { angle: 90, align: 'center', baseline: 'top' });
      font('normal', 7.5, C.muted); doc.text(`${L.fabric.width} cm wide, folded to ${L.foldedWidth} cm`, x0, y0 + len * s + 5);
    });
    y = y + 8 + maxLen * s + 8;
    if (layouts.interfacing) y = para(BLOUSE ? `Interfacing: ${layouts.interfacing.buy.toFixed(1)} m is enough for the front band (on the fold) and the two back bands. Cut it with the same band pieces.`
      : `Interfacing: ${layouts.interfacing.buy.toFixed(1)} m is enough for the ${[...new Set(layouts.interfacing.items.map((it) => it.piece.name.toLowerCase()))].join(' and ')} pieces. Cut it with the same shapes.`, MG, y, CW, 9.2, C.muted) + 2;
    y = para('Lay every grainline arrow parallel to the selvedge: measure from the arrow to the selvedge at both ends, and move the piece until both numbers are the same.', MG, y, CW, 9.2, C.muted);
  }

  // =====================================================================
  // 7. The cut pieces
  // =====================================================================
  y = header('Your cut pieces', 'After cutting');
  y = para('This is what you should have once everything is cut and unfolded. Pieces cut on the fold open out into one whole piece. Count them before you start sewing.', MG, y, CW, 10) + 3;
  if (!BLOUSE) {
    drawScene(bestFlow(() => copiesItems({ fill: 'main', label: 'letter', stitch: false }), CW, 150), MG, y, CW, 150);
    y += 158;
    y = table(MG, y, [{ t: '', w: 10 }, { t: 'Piece', w: 60 }, { t: 'You should have', w: CW - 70 }],
      pieces.map((p) => ({ cells: [p.id, p.name, p.fold ? '1, opened out from the fold' : `${p.count || 1}${(p.count || 1) > 1 ? ' (a pair, mirror images)' : ''}`] })), { boldFirst: true });
  } else {
    const P = byKey;
    const base = { fill: 'main', label: false, stitch: false };
    const caption = (M, items, list, yy) => list.forEach(([idx, t1, t2]) => {
      const [lx, ly] = M(pt(items[idx].cx, yy));
      font('bold', 10, C.maroon); doc.text(t1, lx, ly + 5, { align: 'center' });
      if (t2) { font('normal', 8.5, C.muted); doc.text(t2, lx, ly + 9.2, { align: 'center' }); }
    });
    const row1 = lay([
      { ...base, piece: P.back, mirror: true },
      { ...base, piece: P.front, g: 'f', mirror: true }, { ...base, piece: P.front, g: 'f' },
      { ...base, piece: P.back },
    ], 8);
    const r1s = drawScene(row1, MG, y, CW, 74, { extra: [pt(0, P.front.pt.CB.y + 12)] });
    caption(r1s.M, row1, [[0, 'B · Back', 'left panel'], [1, 'A · Front ×1', 'opened out from the fold'], [3, 'B · Back', 'right panel']], P.front.pt.CB.y);
    y += 86;
    const row2 = lay([
      { ...base, piece: P.sleeve }, { ...base, piece: P.sleeve, mirror: true },
      { ...base, piece: P.frontBand, g: 'd', mirror: true }, { ...base, piece: P.frontBand, g: 'd' },
      { ...base, piece: P.backBand }, { ...base, piece: P.backBand },
    ], 5);
    const yCap = bbox(P.sleeve.outline).y1 + 1;
    const r2s = drawScene(row2, MG, y, CW, 50, { extra: [pt(0, yCap + 12)] });
    caption(r2s.M, row2, [[0, 'C · Sleeve', ''], [1, 'C · Sleeve', 'mirrored'], [2, 'D · Front band', 'opened out'], [4, 'E · Back band', ''], [5, 'E · Back band', '']], yCap);
    y += 66;
    y = sectionTitle('Also cut from the lining (same shapes)', y);
    const lb = { fill: 'lining', label: false, stitch: false, marks: false };
    const row3 = lay([
      { ...lb, piece: P.front, g: 'f', mirror: true, label: 'letter' }, { ...lb, piece: P.front, g: 'f' },
      { ...lb, piece: P.back, mirror: true, label: 'letter' }, { ...lb, piece: P.back },
      { ...lb, piece: P.sleeve, label: 'letter' }, { ...lb, piece: P.sleeve, mirror: true },
      { ...lb, piece: P.frontBand, g: 'd', mirror: true, label: 'letter' }, { ...lb, piece: P.frontBand, g: 'd' },
      { ...lb, piece: P.backBand, label: 'letter' }, { ...lb, piece: P.backBand },
    ], 4);
    drawScene(row3, MG, y, CW, PH - y - 32);
    para(`Plus: ${guide.cords.map((k) => `${k.count} × ${k.name.toLowerCase()} ${k.length} cm`).join(' · ')}.`, MG, PH - 24, CW, 9, C.muted);
  }

  // =====================================================================
  // 8. How the pieces join
  // =====================================================================
  y = header('How the pieces join', 'Assembly map');
  y = para('Edges with the same colour and number are sewn together. Follow the steps for the order; this page shows where everything goes.', MG, y, CW, 10) + 3;
  {
    const P = byKey, n = guide.numbers;
    const hl = Object.fromEntries(pieces.map((p) => [p.key, {}]));
    JOINS.forEach((j, i) => j.edges.forEach(([pk, eid]) => { if (hl[pk]) hl[pk][eid] = JOIN_COL[i % JOIN_COL.length]; }));
    const items = !BLOUSE ? bestFlow(() => pieces.map((p) => ({ piece: p, hl: hl[p.key], label: 'letter', stitch: false })), CW, 120, 8) : [
      { piece: P.front, dx: 0, dy: 0, hl: hl.front, label: 'letter', stitch: false },
      { piece: P.back, dx: n.halfBust + 22, dy: 0, hl: hl.back, label: 'letter', stitch: false },
      { piece: P.sleeve, dx: n.halfBust + 22 + bbox(P.back.outline).x1 + 10, dy: 2, hl: hl.sleeve, label: 'letter', stitch: false },
      { piece: P.frontBand, dx: 0, dy: P.front.pt.CB.y + 8, hl: hl.frontBand, label: 'letter', stitch: false },
      { piece: P.backBand, dx: n.halfBust + 22 + n.gapBot, dy: P.front.pt.CB.y + 8, hl: hl.backBand, label: 'letter', stitch: false },
    ];
    const tags = [];
    const { M, s } = drawScene(items, MG, y, CW, 120, {
      after: (Mf) => {
        JOINS.forEach((j, i) => {
          j.edges.forEach(([pk, eid]) => {
            const it = items.find((q) => q.piece.key === pk); if (!it) return;
            const e = it.piece.edges.find((ed) => ed.id === eid); if (!e) return;
            const mid = e.pts[Math.floor(e.pts.length / 2)];
            const [tx, ty] = Mf(tf(mid, it));
            tags.push([tx, ty, i]);
          });
        });
        tags.forEach(([tx, ty, i]) => { doc.setFillColor(...JOIN_COL[i % JOIN_COL.length]); doc.circle(tx, ty, 2.4, 'F'); font('bold', 8, C.white); doc.text(String(JOINS[i].n), tx, ty + 0.1, { align: 'center', baseline: 'middle' }); });
      },
    });
    void M; void s;
    y += 126;
    JOINS.forEach((j, i) => {
      const cx = MG + (i % 2) * (half + 6), cy = y + Math.floor(i / 2) * 7;
      doc.setFillColor(...JOIN_COL[i % JOIN_COL.length]); doc.circle(cx + 2.4, cy + 2.2, 2.4, 'F');
      font('bold', 8, C.white); doc.text(String(j.n), cx + 2.4, cy + 2.3, { align: 'center', baseline: 'middle' });
      font('normal', 9.5, C.ink); doc.text(j.text, cx + 7, cy + 2.3, { baseline: 'middle' });
    });
    y += Math.ceil(JOINS.length / 2) * 7 + 4;
    y = sectionTitle('The order, in short', y);
    const order = guide.order || guide.steps.map((q) => q.title);
    order.forEach((o, i) => {
      const cx = MG + (i % 5) * (CW / 5), cy = y + Math.floor(i / 5) * 13; if (cy > PH - 30) return;
      doc.setFillColor(...C.paper); doc.setDrawColor(...C.line); doc.roundedRect(cx, cy, CW / 5 - 3, 11, 1.5, 1.5, 'FD');
      font('bold', 8, C.maroon); doc.text(String(i + 1), cx + 2, cy + 4);
      para(o, cx + 6, cy + 1.6, CW / 5 - 10, 7.8, C.ink, 'normal', 1.1);
    });
  }

  // =====================================================================
  // 9. Steps, two per page
  // =====================================================================
  const stepDiagram = (stp, x, yy, w, h) => {
    const d = stp.diagram || {};
    const P = byKey, n = guide.numbers;
    box(x, yy, w, h, C.white);
    const ix = x + 4, iy = yy + 4, iw = w - 8, ih = h - 8;
    if (d.type === 'photo') {
      const which = d.which || 'front';
      const ph = photos[which] || (which === 'side' ? photos.right || photos.left : null) || photos.front;
      if (ph?.data) { const k = Math.min(iw / ph.w, ih / ph.h); doc.addImage(ph.data, 'JPEG', ix + (iw - ph.w * k) / 2, iy + (ih - ph.h * k) / 2, ph.w * k, ph.h * k); return; }
    }
    if (d.type === 'photo' || d.type === 'overview') {
      drawScene(bestFlow(() => copiesItems({ fill: 'main', label: 'letter', stitch: false }), iw, ih, 4), ix, iy, iw, ih);
      return;
    }
    if (d.type === 'fabric') {
      const fw = iw * 0.36, fh = ih * 0.86, fx = ix + iw * 0.08, fy = iy + ih * 0.07;
      doc.setFillColor(...fabricLight); doc.rect(fx, fy, fw, fh, 'F');
      doc.setFillColor(...C.lining); doc.rect(fx + fw + iw * 0.12, fy, fw, fh, 'F');
      doc.setDrawColor(...C.muted); doc.setLineWidth(0.3); doc.rect(fx, fy, fw, fh, 'S'); doc.rect(fx + fw + iw * 0.12, fy, fw, fh, 'S');
      const [[l1, s1], [l2, s2]] = d.labels || [['Silk: press only', 'press cloth, silk setting'], ['Cotton lining: wash', 'wash, dry, then press']];
      font('bold', 9, C.maroon); doc.text(l1, fx + fw / 2, fy + fh / 2 - 2, { align: 'center' });
      font('normal', 8, C.ink); doc.text(s1, fx + fw / 2, fy + fh / 2 + 3, { align: 'center' });
      font('bold', 9, C.maroon); doc.text(l2, fx + fw * 1.5 + iw * 0.12, fy + fh / 2 - 2, { align: 'center' });
      font('normal', 8, C.ink); doc.text(s2, fx + fw * 1.5 + iw * 0.12, fy + fh / 2 + 3, { align: 'center' });
      return;
    }
    if (d.type === 'layout') {
      const L = layouts[d.fabric || 'main'];
      const len = Math.round(L.buy * 100);
      const s = Math.min((iw - 16) / L.foldedWidth, (ih - 10) / len);
      const x0 = ix + (iw - L.foldedWidth * s) / 2, y0 = iy + (ih - len * s) / 2;
      doc.setFillColor(...(L.key === 'main' ? fabricLight : [250, 247, 240])); doc.setDrawColor(...C.muted); doc.setLineWidth(0.3);
      doc.rect(x0, y0, L.foldedWidth * s, len * s, 'FD');
      doc.setDrawColor(...C.goldInk); doc.setLineWidth(0.8); doc.line(x0, y0, x0, y0 + len * s);
      font('bold', 7, C.goldInk); doc.text('FOLD', x0 - 1.4, y0 + len * s / 2, { angle: 90, align: 'center' });
      font('normal', 7, C.muted); doc.text('SELVEDGES', x0 + L.foldedWidth * s + 3.2, y0 + len * s / 2, { angle: 90, align: 'center' });
      L.items.forEach((it) => {
        const dx = it.x - it.b.x0 + 0.75, dy = it.y - it.b.y0 + 0.75 + 2;
        drawPiece({ piece: it.piece, dx, dy, fill: L.key, label: 'letter', stitch: false, marks: false }, (q) => [x0 + q.x * s, y0 + q.y * s], s);
      });
      font('bold', 8, C.ink); doc.text(`${L.fabric.name}: ${L.buy.toFixed(1)} m`, ix, iy + ih, { baseline: 'bottom' });
      return;
    }
    if (d.type === 'cutout') {
      const cb = { fill: 'main', label: 'letter', stitch: false };
      const top = lay([
        { ...cb, piece: P.front, g: 'f', mirror: true }, { ...cb, piece: P.front, g: 'f', label: false },
        { ...cb, piece: P.back, mirror: true }, { ...cb, piece: P.back, label: false },
      ], 4);
      const low = lay([{ ...cb, piece: P.sleeve }, { ...cb, piece: P.sleeve, label: false, mirror: true }], 4);
      low.forEach((it) => { it.dy = P.front.pt.CB.y + 6; });
      drawScene([...top, ...low], ix, iy, iw, ih);
      return;
    }
    if (d.type === 'cords') {
      const rows = guide.cords;
      const maxL = Math.max(...rows.map((c) => c.length));
      rows.forEach((c, i) => {
        const cy = iy + 6 + i * (ih - 8) / rows.length;
        const lw = Math.max(6, (iw - 60) * (c.length / maxL));
        doc.setDrawColor(...fabricRGB); doc.setLineWidth(1.2); doc.line(ix + 52, cy, ix + 52 + lw, cy);
        font('bold', 8.5, C.ink); doc.text(`${c.count} × ${c.name}`, ix, cy, { baseline: 'middle' });
        font('normal', 8, C.muted); doc.text(`${c.length} cm`, ix + 54 + lw, cy, { baseline: 'middle' });
      });
      return;
    }
    if (d.type === 'gather') {
      drawScene([{ piece: P.sleeve, fill: 'main', label: false, stitch: false, hl: { cap: C.gold } }], ix, iy, iw, ih, {
        after: (M, s) => {
          const cap = P.sleeve.edges[0].pts;
          [0.5, 1.0].forEach((off) => {
            const pts2 = cap.filter((q) => q.x >= P.sleeve.gathers[0].x && q.x <= P.sleeve.gathers[1].x).map((q) => M(pt(q.x, q.y + off)));
            doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.35); dash(true); poly(pts2, 'S', false); dash(false);
          });
          const [gx, gy] = M(P.sleeve.gathers[0]);
          font('bold', 8, C.white); doc.text('gather between the dots', gx + 4, gy + 6 * s / 2);
        },
      });
      return;
    }
    if (d.type === 'lacing') {
      const items = [{ piece: P.back, fill: 'main', label: false, stitch: false, mirror: true }, { piece: P.back, fill: 'main', label: false, stitch: false }];
      drawScene(items, ix, iy, iw, ih, {
        after: (M) => {
          const Lp = P.back.loops.map((q) => M(pt(-q.x, q.y))), Rp = P.back.loops.map((q) => M(q));
          doc.setDrawColor(...C.gold); doc.setLineWidth(0.7);
          for (let i = 0; i < Lp.length - 1; i++) { doc.line(Lp[i][0], Lp[i][1], Rp[i + 1][0], Rp[i + 1][1]); doc.line(Rp[i][0], Rp[i][1], Lp[i + 1][0], Lp[i + 1][1]); }
          doc.line(Lp[0][0], Lp[0][1], Rp[0][0], Rp[0][1]);
          const lb = Lp[Lp.length - 1], rb = Rp[Rp.length - 1], mx = (lb[0] + rb[0]) / 2;
          doc.line(lb[0], lb[1], mx, lb[1] + 4); doc.line(rb[0], rb[1], mx, rb[1] + 4);
          doc.circle(mx - 2.2, lb[1] + 4, 2, 'S'); doc.circle(mx + 2.2, lb[1] + 4, 2, 'S');
          doc.line(mx, lb[1] + 4, mx - 1.5, lb[1] + 12); doc.line(mx, lb[1] + 4, mx + 1.5, lb[1] + 12);
        },
      });
      return;
    }
    // 'pieces'
    const keys = d.show || [];
    let dx = 0;
    const items = keys.map((k) => {
      const p = P[k];
      const b = bbox(cutLine(p.edges));
      const hl = {};
      Object.entries(d.highlight || {}).forEach(([pk, ids]) => { if (pk === k) ids.forEach((id) => { hl[id] = d.join ? JOIN_COL[d.join - 1] : C.gold; }); });
      const it = { piece: p, dx: dx - b.x0, dy: 0, fill: 'main', hl, label: 'letter', stitch: true, dartHl: !!d.darts, loopsHl: !!d.loops, slitHl: !!d.slit, linesHl: !!d.lines };
      dx += b.w + 5;
      return it;
    });
    drawScene(items, ix, iy, iw, ih, {
      after: (M, s) => {
        if (d.strings) {
          const it = items.find((q) => q.piece.key === 'front'); if (!it) return;
          const [sx, sy] = M(tf(P.front.pt.NP, it));
          doc.setDrawColor(...C.gold); doc.setLineWidth(0.8); doc.line(sx, sy, sx - 3 * s, sy + 12 * s);
          font('bold', 7.5, C.goldInk); doc.text('string', sx - 3 * s - 1, sy + 12 * s + 3, { align: 'center' });
        }
      },
    });
  };

  const st2 = guide.steps;
  for (let i = 0; i < st2.length; i += 2) {
    y = header('Sewing steps', `Steps ${i + 1}${st2[i + 1] ? '–' + (i + 2) : ''} of ${st2.length}`);
    y -= 6;
    [st2[i], st2[i + 1]].forEach((stp, k) => {
      if (!stp) return;
      const top = y + k * 124;
      doc.setFillColor(...C.maroon); doc.circle(MG + 5, top + 5, 5, 'F');
      font('bold', 11, C.white); doc.text(String(i + k + 1), MG + 5, top + 5.2, { align: 'center', baseline: 'middle' });
      font('normal', 8, C.goldInk); doc.text(stp.part.toUpperCase(), MG + 13, top + 2.2, { baseline: 'top' });
      font('bold', 13, C.ink); doc.text(stp.title, MG + 13, top + 6, { baseline: 'top' });
      const dw = 86, tx = MG + dw + 6, tw = CW - dw - 6;
      stepDiagram(stp, MG, top + 14, dw, 102);
      let ty = top + 15;
      stp.text.forEach((t, j) => {
        font('bold', 9.5, C.maroon); doc.text(`${j + 1}.`, tx, ty, { baseline: 'top' });
        ty = para(t, tx + 5, ty, tw - 5, 9.8) + 2.2;
      });
      if (stp.tip) {
        const th = textH(stp.tip, tw - 8, 9.2) + 9;
        doc.setFillColor(253, 243, 222); doc.roundedRect(tx, ty + 1, tw, th, 1.5, 1.5, 'F');
        font('bold', 8.5, C.goldInk); doc.text('TIP', tx + 4, ty + 3, { baseline: 'top' });
        para(stp.tip, tx + 4, ty + 7, tw - 8, 9.2, C.ink);
      }
    });
  }

  // =====================================================================
  // 10. Glossary and help
  // =====================================================================
  y = header('Words and fixes', 'Help');
  y = sectionTitle('Words used in this guide', y);
  const gl = [
    ['Right side', 'The outside of the fabric, the side people see.'],
    ['Seam allowance', 'The fabric between the cutting line and the stitching line.'],
    ['Selvedge', 'The finished edge along each long side of the fabric. It does not fray.'],
    ['Grainline', 'The arrow on a piece. Place it parallel to the selvedge so the piece hangs straight.'],
    ['On the fold', 'Place this edge on the folded edge of the fabric. You cut half and get a whole piece.'],
    ['Dart', 'A stitched fold that shapes flat fabric around the bust.'],
    ['Basting', 'Long temporary stitches that hold layers together. Remove them later if they show.'],
    ['Rouleau', 'A thin fabric tube, used here for strings, ties and loops.'],
    ['Understitch', 'Stitching the seam allowance to the lining so the lining stays inside.'],
    ['Slip stitch', 'A hand stitch that is almost invisible, used to close the band lining.'],
  ];
  y = table(MG, y, [{ t: 'Word', w: 34 }, { t: 'Meaning', w: CW - 34, wrap: true }], gl.map(([a, b]) => ({ cells: [a, b] })), { boldFirst: true }) + 6;
  y = sectionTitle('If something goes wrong', y);
  const fx = guide.fixes || [];
  y = table(MG, y, [{ t: 'Problem', w: 50 }, { t: 'Fix', w: CW - 50, wrap: true }], fx.map(([a, b]) => ({ cells: [a, b] })), { boldFirst: true }) + 6;
  y = sectionTitle('About this guide', y);
  const how = { exact: 'Your photos were recognised as this style.', chosen: 'You chose this style.', described: 'It was picked from your description.', project: 'You picked it as a starter project.' }[match.status] || 'Your photos were matched to the closest style we have, so compare the details with your photos.';
  para(`The pattern is drafted ${meta.sized === false ? 'to fixed finished sizes' : `from the standard size chart (size ${m.key})`} using the "${meta.name}" template. ${how} ${meta.aboutNote || (BLOUSE ? 'Embroidery, bead counts and exact colours are your choice. Make a quick test in cheap cotton first if this is your first fitted blouse.' : 'Colours and fabric prints are your choice.')}`, MG, y, CW, 9.5, C.muted);

  return doc;

  function scaleBar(x, yy, s) {
    doc.setDrawColor(...C.ink); doc.setLineWidth(0.4); doc.line(x, yy, x + 10 * s, yy);
    doc.line(x, yy - 1.5, x, yy + 1.5); doc.line(x + 5 * s, yy - 1, x + 5 * s, yy + 1); doc.line(x + 10 * s, yy - 1.5, x + 10 * s, yy + 1.5);
    font('normal', 8, C.muted); doc.text('10 cm at this scale', x + 10 * s + 3, yy, { baseline: 'middle' });
  }
}
