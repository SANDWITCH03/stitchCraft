// A short, illustrated guide for the canvas tote bag (5 pages). Every drawing
// is vector art made here; no photos are needed.
//
// buildToteGuide({ doc, F, fabricRGB, match }) draws into an existing jsPDF doc.

const PW = 210, PH = 297, MG = 14, CW = PW - 2 * MG;
const C = {
  maroon: [122, 31, 43], deep: [74, 15, 24], gold: [233, 184, 114], goldInk: [150, 104, 24],
  ink: [42, 18, 22], muted: [110, 82, 87], line: [234, 217, 219], paper: [250, 244, 244], white: [255, 255, 255],
  thread: [30, 58, 95], table: [247, 240, 232],
};

// All sizes in cm. Cut sizes include seam and hem allowances.
export const TOTE = {
  panel: { w: 49, h: 50 },   // cut 2
  handle: { w: 10, h: 70 },  // cut 2, folded in four to 2.5 cm
  pocket: { w: 21, h: 20 },  // cut 1
  seam: 1.5, box: 8, hem: [1, 3], handleIn: 9, pocketDown: 10,
  finished: { w: 38, h: 40, d: 8, strap: 64 },
  fabricWidth: 112, buy: 0.8,
};

export function buildToteGuide({ doc, F, fabricRGB = [201, 154, 62], match = {} }) {
  const fab = fabricRGB;
  const fabDark = fab.map((v) => Math.round(v * 0.72));
  const fabLight = fab.map((v) => Math.round(v + (255 - v) * 0.45));
  const T = TOTE;
  let page = 0;

  // ---------- helpers ----------
  const font = (w = 'normal', size = 10, col = C.ink) => { doc.setFont(F, w); doc.setFontSize(size); doc.setTextColor(...col); };
  const para = (str, x, y, w, size = 10, col = C.ink, weight = 'normal', lh = 1.32) => {
    font(weight, size, col);
    const lines = doc.splitTextToSize(str, w);
    doc.text(lines, x, y, { baseline: 'top', lineHeightFactor: lh });
    return y + lines.length * size * 0.3528 * lh;
  };
  const poly = (pts, style, closed = true) => {
    const d = [];
    for (let i = 1; i < pts.length; i++) d.push([pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]]);
    doc.lines(d, pts[0][0], pts[0][1], [1, 1], style, closed);
  };
  const curve = (a, c1, c2, b, n = 24) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      out.push([u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1]]);
    }
    return out;
  };
  const dash = (on, pat = [1.4, 1]) => doc.setLineDashPattern(on ? pat : [], 0);
  const stroke = (col, w) => { doc.setDrawColor(...col); doc.setLineWidth(w); };
  const fill = (col) => doc.setFillColor(...col);
  const arrow = (x1, y1, x2, y2, col = C.maroon, w = 0.5) => {
    stroke(col, w); doc.line(x1, y1, x2, y2);
    const a = Math.atan2(y2 - y1, x2 - x1), s = 2;
    fill(col); poly([[x2, y2], [x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45)], [x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45)]], 'F');
  };
  // dimension line with arrowheads at both ends and a label
  const dim = (x1, y1, x2, y2, label, side = 1) => {
    stroke(C.muted, 0.25); fill(C.muted);
    doc.line(x1, y1, x2, y2);
    const a = Math.atan2(y2 - y1, x2 - x1), s = 1.4;
    [[x1, y1, a + Math.PI], [x2, y2, a]].forEach(([x, y, aa]) => poly([[x, y], [x - s * Math.cos(aa - 0.5), y - s * Math.sin(aa - 0.5)], [x - s * Math.cos(aa + 0.5), y - s * Math.sin(aa + 0.5)]], 'F'));
    font('bold', 7.5, C.muted);
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (Math.abs(y2 - y1) > Math.abs(x2 - x1)) doc.text(label, mx + side * 1.6, my, { angle: 90, align: 'center', baseline: side > 0 ? 'top' : 'bottom' });
    else doc.text(label, mx, my - side * 1.4, { align: 'center', baseline: side > 0 ? 'bottom' : 'top' });
  };
  const header = (title, sub) => {
    if (page > 0) doc.addPage();
    page++;
    fill(C.deep); doc.rect(0, 0, PW, 16, 'F'); fill(C.gold); doc.rect(0, 16, PW, 0.8, 'F');
    font('bold', 12, C.white); doc.text('StitchCraft', MG, 10.2);
    font('normal', 9, C.gold); doc.text(sub, PW - MG, 10.2, { align: 'right' });
    font('bold', 19, C.maroon); doc.text(title, MG, 30);
    footer();
    return 38;
  };
  const footer = () => {
    stroke(C.line, 0.3); doc.line(MG, PH - 12, PW - MG, PH - 12);
    font('normal', 8, C.muted);
    doc.text('Canvas tote bag · one size · all measurements in cm', MG, PH - 7.5);
    doc.text(`${page} / 5`, PW - MG, PH - 7.5, { align: 'right' });
  };
  const card = (x, y, w, h, col = C.white) => { fill(col); stroke(C.line, 0.3); doc.roundedRect(x, y, w, h, 2.5, 2.5, 'FD'); };
  // a piece of canvas: filled rectangle with a faint weave
  const canvas = (x, y, w, h, col = fab, weave = true) => {
    fill(col); stroke(fabDark, 0.35); doc.rect(x, y, w, h, 'FD');
    if (!weave) return;
    stroke(col.map((v) => Math.min(255, v + 10)), 0.1);
    for (let i = x + 1.6; i < x + w; i += 1.6) doc.line(i, y + 0.2, i, y + h - 0.2);
  };
  const stitch = (pts, col = C.thread, closed = false) => { stroke(col, 0.35); dash(true, [1.1, 0.8]); poly(pts, 'S', closed); dash(false); };
  const label = (str, x, y, col = C.ink, size = 8, weight = 'bold', align = 'left') => { font(weight, size, col); doc.text(str, x, y, { align, baseline: 'middle' }); };

  // ---------- the finished bag, three-quarter view ----------
  function bag(cx, top, k) {
    // k = mm per cm. Front face 38 x 40, side gusset 8 deep drawn in perspective.
    const w = T.finished.w * k, h = T.finished.h * k, d = T.finished.d * k * 0.55;
    const x0 = cx - (w + d) / 2, y0 = top + 26 * k;
    // side gusset
    fill(fabDark); stroke(fabDark.map((v) => v * 0.8), 0.35);
    poly([[x0 + w, y0], [x0 + w + d, y0 - d * 0.55], [x0 + w + d, y0 + h - d * 0.55], [x0 + w, y0 + h]], 'FD');
    // back handle (behind)
    stroke(fabDark, 2.5 * k); doc.setLineCap('round');
    poly(curve([x0 + T.handleIn * k + d, y0 - d * 0.55], [x0 + T.handleIn * k + d, y0 - 30 * k], [x0 + w - T.handleIn * k + d, y0 - 30 * k], [x0 + w - T.handleIn * k + d, y0 - d * 0.55]), 'S', false);
    // front face
    canvas(x0, y0, w, h);
    // top hem band
    fill(fab.map((v) => Math.round(v * 0.92))); doc.rect(x0, y0, w, 3 * k, 'F');
    stitch([[x0 + 0.6, y0 + 2.7 * k], [x0 + w - 0.6, y0 + 2.7 * k]]);
    // front handle
    const hx1 = x0 + T.handleIn * k, hx2 = x0 + w - T.handleIn * k;
    stroke(fab.map((v) => Math.round(v * 0.85)), 2.5 * k);
    poly(curve([hx1 + 1.25 * k, y0 + 2 * k], [hx1, y0 - 34 * k], [hx2, y0 - 34 * k], [hx2 - 1.25 * k, y0 + 2 * k]), 'S', false);
    doc.setLineCap('butt');
    // handle box-X stitches
    [hx1, hx2 - 2.5 * k].forEach((hx) => {
      stroke(C.thread, 0.3); doc.rect(hx, y0 + 0.3 * k, 2.5 * k, 2.5 * k, 'S');
      doc.line(hx, y0 + 0.3 * k, hx + 2.5 * k, y0 + 2.8 * k); doc.line(hx + 2.5 * k, y0 + 0.3 * k, hx, y0 + 2.8 * k);
    });
    // side seam shadow
    stroke(fabDark, 0.4); doc.line(x0 + w, y0, x0 + w, y0 + h);
    return { x0, y0, w, h, d };
  }

  // =====================================================================
  // Page 1: cover
  // =====================================================================
  page = 1;
  fill(C.deep); doc.rect(0, 0, PW, 112, 'F'); fill(C.gold); doc.rect(0, 112, PW, 1.2, 'F');
  font('bold', 12, C.gold); doc.text('StitchCraft · starter project', MG, 18);
  font('bold', 32, C.white); doc.text('Canvas tote bag', MG, 34);
  para('A sturdy everyday bag with a boxed base, long shoulder handles and an inside pocket. Only straight seams, so it is the perfect first thing to sew.', MG, 44, 92, 11, [240, 214, 218]);
  // stats
  [['1.5 h', 'to make'], ['3', 'pieces to cut'], ['0.8 m', 'canvas'], ['Beginner', 'level']].forEach(([b, s], i) => {
    const x = MG + (i % 2) * 46, y = 70 + Math.floor(i / 2) * 16;
    font('bold', 15, C.gold); doc.text(b, x, y);
    font('normal', 9, [240, 214, 218]); doc.text(s, x, y + 5);
  });
  // bag illustration on a light circle
  fill([96, 26, 36]); doc.circle(152, 58, 40, 'F');
  bag(150, 14, 1.12);
  font('normal', 8, [240, 214, 218]); doc.text(`Finished: ${T.finished.w} × ${T.finished.h} cm, ${T.finished.d} cm deep, ${T.finished.strap} cm handles`, 150, 106, { align: 'center' });

  let y = 124;
  if (match.note) { y = para(match.note, MG, y, CW, 9.5, C.muted) + 4; }
  font('bold', 13, C.maroon); doc.text('What you will learn', MG, y, { baseline: 'top' }); y += 8;
  const learn = [
    ['Cutting straight', 'Measure and mark rectangles with a ruler and chalk.'],
    ['Straight seams', 'Sew with an even 1.5 cm seam allowance and backstitch.'],
    ['Boxed corners', 'Turn a flat bag into one that stands up on its own.'],
    ['Strong straps', 'Fold handles in four and lock them in with a box-X stitch.'],
  ];
  learn.forEach(([t, d], i) => {
    const x = MG + (i % 2) * (CW / 2 + 3), yy = y + Math.floor(i / 2) * 22;
    card(x, yy, CW / 2 - 3, 19, C.paper);
    fill(C.maroon); doc.circle(x + 7, yy + 9.5, 4.2, 'F');
    font('bold', 10, C.white); doc.text(String(i + 1), x + 7, yy + 9.7, { align: 'center', baseline: 'middle' });
    font('bold', 10.5, C.ink); doc.text(t, x + 14, yy + 6.5);
    para(d, x + 14, yy + 9, CW / 2 - 22, 9, C.muted);
  });
  y += 48;
  font('bold', 13, C.maroon); doc.text('Inside', MG, y, { baseline: 'top' }); y += 8;
  ['Page 2 · Shopping list, the 3 pieces with their sizes, cutting layout', 'Pages 3 to 5 · 9 illustrated steps, from cutting to the finished bag'].forEach((t) => { font('normal', 10, C.ink); doc.text('•  ' + t, MG, y, { baseline: 'top' }); y += 6; });
  y += 4;
  card(MG, y, CW, 30, [253, 246, 232]);
  font('bold', 10, C.goldInk); doc.text('BEFORE YOU START', MG + 5, y + 7);
  para('Set your machine to a straight stitch, length 3 mm, with a size 90 or 100 needle (canvas is thick). Sew a test seam on two scraps first. Press as you go: every fold in this guide is pressed with the iron before you sew it.', MG + 5, y + 10, CW - 10, 9.5);
  footer();

  // =====================================================================
  // Page 2: what you need, pieces, cutting layout
  // =====================================================================
  y = header('What you need and what to cut', 'Shopping list · Pieces · Layout');
  // shopping list
  const half = (CW - 6) / 2;
  card(MG, y, half, 66, C.paper);
  font('bold', 11, C.maroon); doc.text('Shopping list', MG + 5, y + 8);
  const shop = [
    ['Canvas', `${T.buy} m, ${T.fabricWidth} cm wide, medium weight (300 to 400 g/m²)`],
    ['Thread', '1 spool strong polyester, in a colour that shows off the stitching'],
    ['Needle', 'Machine needle size 90 or 100 (jeans needle)'],
    ['Optional', 'Iron-on interfacing strip for the handles if the canvas is thin'],
  ];
  let sy = y + 13;
  shop.forEach(([a, b]) => { font('bold', 9, C.ink); doc.text(a, MG + 5, sy, { baseline: 'top' }); sy = para(b, MG + 24, sy, half - 29, 9, C.ink) + 2.2; });
  card(MG + half + 6, y, half, 66, C.paper);
  font('bold', 11, C.maroon); doc.text('Tools', MG + half + 11, y + 8);
  ['Measuring tape and a long ruler', 'Tailor\'s chalk or a fabric pen', 'Fabric scissors', 'Pins or clips', 'Sewing machine', 'Iron'].forEach((t, i) => {
    font('normal', 9.5, C.ink); doc.text('•  ' + t, MG + half + 11, y + 15 + i * 7.2, { baseline: 'top' });
  });
  y += 74;

  // the three pieces, drawn to one scale with dimensions
  font('bold', 13, C.maroon); doc.text('The 3 pieces', MG, y, { baseline: 'top' });
  para('Sizes are the cutting sizes: seam and hem allowances are already included. Draw them straight onto the canvas with chalk and a ruler.', MG + 32, y + 0.6, CW - 32, 9, C.muted);
  y += 12;
  const k = 1.05;
  const pieces = [
    { id: 'A', name: 'Bag panel', cut: 'Cut 2', w: T.panel.w, h: T.panel.h },
    { id: 'B', name: 'Handle', cut: 'Cut 2', w: T.handle.w, h: T.handle.h },
    { id: 'C', name: 'Pocket', cut: 'Cut 1', w: T.pocket.w, h: T.pocket.h },
  ];
  let px = MG + 8;
  pieces.forEach((p) => {
    canvas(px, y, p.w * k, p.h * k);
    if (p.id === 'A') stitch([[px + T.seam * k, y], [px + T.seam * k, y + (p.h - T.seam) * k], [px + (p.w - T.seam) * k, y + (p.h - T.seam) * k], [px + (p.w - T.seam) * k, y]], C.white);
    if (p.id === 'A') { stroke(C.white, 0.3); dash(true, [0.6, 0.8]); doc.line(px, y + 4 * k, px + p.w * k, y + 4 * k); dash(false); label('fold line for top hem', px + 2, y + 2.2 * k, C.white, 6.5, 'normal'); }
    font('bold', 18, C.white); doc.text(p.id, px + 2.5, y + 11);
    font('bold', 9, C.white); doc.text(p.name, px + 2.5, y + 15.5);
    font('normal', 8.5, C.white); doc.text(p.cut, px + 2.5, y + 19.5);
    dim(px, y + p.h * k + 4, px + p.w * k, y + p.h * k + 4, `${p.w} cm`, -1);
    dim(px + p.w * k + 4, y, px + p.w * k + 4, y + p.h * k, `${p.h} cm`, 1);
    px += p.w * k + 16;
  });
  font('normal', 8, C.muted);
  doc.text(`Panel: white dashes are the ${T.seam} cm stitching line.`, MG, y + 82);
  y += 90;

  // cutting layout, single layer
  font('bold', 13, C.maroon); doc.text('Cutting layout', MG, y, { baseline: 'top' });
  para(`Lay the canvas flat in a single layer, right side up, with the selvedges (the finished edges) on the left and right. The handles can run across the fabric: canvas is just as strong that way.`, MG + 36, y + 0.6, CW - 36, 9, C.muted);
  y += 13;
  const lk = Math.min((CW - 20) / T.fabricWidth, (PH - y - 30) / (T.buy * 100));
  const lx = MG + 4, lw = T.fabricWidth * lk, lh = T.buy * 100 * lk;
  fill(C.table); stroke(C.muted, 0.3); doc.rect(lx, y, lw, lh, 'FD');
  font('normal', 6.5, C.muted); doc.text('SELVEDGE', lx - 1.2, y + lh / 2, { angle: 90, align: 'center' }); doc.text('SELVEDGE', lx + lw + 2.8, y + lh / 2, { angle: 90, align: 'center' }); doc.text('cut edge', lx + lw / 2, y - 1, { align: 'center' });
  const place = [['A', 1, 1, T.panel.w, T.panel.h], ['A', 2 + T.panel.w, 1, T.panel.w, T.panel.h], ['B', 1, T.panel.h + 2, T.handle.h, T.handle.w], ['B', 1, T.panel.h + 3 + T.handle.w, T.handle.h, T.handle.w], ['C', T.handle.h + 2, T.panel.h + 2, T.pocket.w, T.pocket.h]];
  place.forEach(([id, x, yy, w, h]) => {
    canvas(lx + x * lk, y + yy * lk, w * lk, h * lk, fab, false);
    font('bold', 9, C.white); doc.text(id, lx + x * lk + 2, y + yy * lk + 4.5);
  });
  dim(lx + lw + 6, y, lx + lw + 6, y + lh, `${T.buy * 100} cm`, 1);
  dim(lx, y + lh + 6, lx + lw, y + lh + 6, `${T.fabricWidth} cm`, -1);

  // =====================================================================
  // Steps
  // =====================================================================
  const steps = [
    { t: 'Mark and cut', d: drawCut, x: ['Draw the 3 rectangles on the canvas with chalk and a ruler, following the layout on page 2.', 'Check that the corners are square: measure both diagonals of each panel, they should be the same.', 'Cut on the lines. You now have 2 panels, 2 handles and 1 pocket.'] },
    { t: 'Fold the handles', d: drawHandleFold, x: ['Press a handle in half lengthways, then open it out.', 'Fold both long edges in to meet the middle crease and press.', 'Fold in half again along the first crease. The strap is now 2.5 cm wide and four layers thick. Repeat with the second handle.'] },
    { t: 'Topstitch the handles', d: drawTopstitch, x: ['Sew 3 mm from each long edge, all the way along. This holds the folds shut and makes the strap firm.', 'Use a longer stitch (3.5 mm) so it looks neat on thick canvas.'], tip: 'Sew both edges in the same direction so the strap does not twist.' },
    { t: 'Sew on the pocket', d: drawPocket, x: ['Fold the pocket top edge down 1 cm, then 1 cm again, and stitch. Press the other three edges 1.5 cm to the back.', `Pin it to the right side of one panel, ${T.pocketDown} cm below the top edge and centred.`, 'Stitch down one side, along the bottom and up the other side. Backstitch at both top corners: they take the most strain.'] },
    { t: 'Sew the sides and bottom', d: drawSides, x: ['Place the two panels right sides together, edges level, pocket on the inside.', `Sew down one side, across the bottom and up the other side with ${T.seam} cm seam allowance. Pivot at the corners with the needle down.`, 'Zigzag the raw edges together so they do not fray.'] },
    { t: 'Box the corners', d: drawBox, x: ['At a bottom corner, pull the layers apart so the side seam sits exactly on top of the bottom seam. The corner becomes a triangle.', `Draw a line across the triangle where it measures ${T.box} cm wide. Sew on the line, backstitching at both ends.`, 'Trim 1 cm from the stitches and zigzag. Repeat on the other corner.'], tip: 'Pin through both seams so they stay lined up while you sew.' },
    { t: 'Fold the top hem', d: drawHem, x: [`With the bag still inside out, fold the top edge ${T.hem[0]} cm to the inside and press.`, `Fold again ${T.hem[1]} cm and press. This makes a clean, strong band around the top.`] },
    { t: 'Add the handles', d: drawHandles, x: [`Tuck the ends of one handle under the hem on the front, ${T.handleIn} cm in from each side seam. Do not twist it. Push the ends right up to the fold.`, 'Do the same on the back with the second handle, lined up with the front one.', 'Stitch all round the hem close to its lower edge, catching the handle ends.'] },
    { t: 'Lock the handles and finish', d: drawFinish, x: ['Flip each handle up. Stitch a small square through all layers where the handle meets the hem, then sew an X inside it.', 'Turn the bag right side out, push the corners out with a pencil and press.', 'Done. Your tote is ready to carry.'] },
  ];

  for (let i = 0; i < steps.length; i += 3) {
    y = header('Sewing steps', `Steps ${i + 1} to ${Math.min(i + 3, steps.length)} of ${steps.length}`) - 4;
    steps.slice(i, i + 3).forEach((s, j) => {
      const top = y + j * 82, iw = 78, ih = 70;
      card(MG, top, iw, ih, C.white);
      s.d(MG + 4, top + 4, iw - 8, ih - 8);
      const tx = MG + iw + 7, tw = CW - iw - 7;
      fill(C.maroon); doc.circle(tx + 5, top + 5, 5, 'F');
      font('bold', 11, C.white); doc.text(String(i + j + 1), tx + 5, top + 5.2, { align: 'center', baseline: 'middle' });
      font('bold', 13, C.ink); doc.text(s.t, tx + 13, top + 5.4, { baseline: 'middle' });
      let ty = top + 14;
      s.x.forEach((t, n) => { font('bold', 9.5, C.maroon); doc.text(`${n + 1}.`, tx, ty, { baseline: 'top' }); ty = para(t, tx + 5, ty, tw - 5, 9.8) + 2; });
      if (s.tip) {
        const th = doc.splitTextToSize(s.tip, tw - 8).length * 9.2 * 0.3528 * 1.32 + 8;
        fill([253, 243, 222]); doc.roundedRect(tx, ty + 1, tw, th, 1.5, 1.5, 'F');
        font('bold', 8, C.goldInk); doc.text('TIP', tx + 4, ty + 3, { baseline: 'top' });
        para(s.tip, tx + 4, ty + 6.5, tw - 8, 9.2);
      }
    });
  }
  return doc;

  // ---------- step illustrations (each fits x, y, w, h in mm) ----------
  function drawCut(x, y, w, h) {
    const kk = Math.min(w / 52, h / 56);
    const ox = x + (w - 49 * kk) / 2, oy = y + 2;
    fill(C.table); doc.rect(x, y, w, h, 'F');
    canvas(ox, oy, 49 * kk, 50 * kk, fabLight, false);
    stroke(C.ink, 0.5); dash(true, [2, 1]); doc.rect(ox, oy, 49 * kk, 50 * kk, 'S'); dash(false);
    // ruler
    fill([238, 226, 196]); stroke(C.goldInk, 0.3); doc.rect(ox - 2, oy + 20 * kk, 49 * kk + 4, 4, 'FD');
    for (let i = 0; i <= 49; i += 5) { stroke(C.goldInk, 0.2); doc.line(ox + i * kk, oy + 20 * kk, ox + i * kk, oy + 20 * kk + (i % 10 ? 1.2 : 2)); }
    // scissors (two loops and blades)
    const sx = ox + 49 * kk - 3, sy = oy + 50 * kk - 6;
    stroke(C.maroon, 0.7); doc.circle(sx + 6, sy + 7, 2.2, 'S'); doc.circle(sx + 10, sy + 4, 2.2, 'S');
    doc.line(sx + 5, sy + 5, sx - 6, sy - 6); doc.line(sx + 8, sy + 3, sx - 6, sy - 4);
    // diagonals check
    stroke(C.muted, 0.2); dash(true, [0.8, 1]); doc.line(ox, oy, ox + 49 * kk, oy + 50 * kk); doc.line(ox + 49 * kk, oy, ox, oy + 50 * kk); dash(false);
    label('measure both diagonals', ox + 4, oy + 34 * kk, C.muted, 7, 'normal');
  }
  function drawHandleFold(x, y, w, h) {
    // cross-sections of the strip in 4 stages
    const rows = [
      ['flat strip, 10 cm', [[0, 0], [40, 0]]],
      ['press in half, open', [[0, 0], [19, 0], [20, -2], [21, 0], [40, 0]]],
      ['edges to the middle', [[10, 0], [0, 0], [0, -2], [20, -2]], [[30, 0], [40, 0], [40, -2], [20, -2]]],
      ['fold in half: 2.5 cm', [[0, 0], [10, 0], [10, -4], [0, -4]], [[0, -1.3], [9, -1.3]], [[0, -2.7], [9, -2.7]]],
    ];
    const kx = (w - 6) / 42;
    rows.forEach(([lab, ...lines], i) => {
      const ry = y + 6 + i * (h - 4) / 4;
      label(lab, x + 2, ry - 2, C.muted, 7.5, 'normal');
      lines.forEach((ln) => { stroke(fab, 1.3); poly(ln.map(([a, b]) => [x + 3 + a * kx, ry + 9 + b * 1.2]), 'S', false); });
      if (i < 3) arrow(x + w * 0.62, ry + 11, x + w * 0.62, ry + 15, C.maroon, 0.5);
    });
  }
  function drawTopstitch(x, y, w, h) {
    const sx = x + 6, sw = w - 12, sh = 12, sy = y + h / 2 - sh / 2;
    canvas(sx, sy, sw, sh, fab);
    stitch([[sx + 2, sy + 1.4], [sx + sw - 2, sy + 1.4]]);
    stitch([[sx + 2, sy + sh - 1.4], [sx + sw - 2, sy + sh - 1.4]]);
    // presser foot
    fill([190, 190, 196]); stroke([120, 120, 128], 0.3); doc.roundedRect(sx + sw * 0.55, sy - 4, 12, sh + 8, 2, 2, 'FD');
    fill(C.ink); doc.circle(sx + sw * 0.55 + 6, sy + 1.4, 0.7, 'F');
    arrow(sx + sw * 0.4, sy + sh + 8, sx + sw * 0.1, sy + sh + 8, C.maroon, 0.5);
    label('sew this way', sx + sw * 0.42, sy + sh + 8, C.maroon, 7.5);
    label('3 mm', sx + 2, sy - 3, C.thread, 7.5);
  }
  function drawPocket(x, y, w, h) {
    const kk = Math.min(w / 52, h / 54), pw = 49 * kk, ph = 50 * kk;
    const ox = x + (w - pw) / 2, oy = y + 1;
    canvas(ox, oy, pw, ph, fabLight);
    const qw = 18 * kk, qh = 16.5 * kk, qx = ox + (pw - qw) / 2, qy = oy + T.pocketDown * kk;
    canvas(qx, qy, qw, qh, fab);
    stitch([[qx + 1, qy + 1.6], [qx + qw - 1, qy + 1.6]], C.white);
    stroke(C.maroon, 0.8); poly([[qx + 0.6, qy], [qx + 0.6, qy + qh - 0.6], [qx + qw - 0.6, qy + qh - 0.6], [qx + qw - 0.6, qy]], 'S', false);
    dim(qx + qw / 2, oy, qx + qw / 2, qy, `${T.pocketDown} cm`, 1);
    label('stitch sides and bottom', qx + qw / 2, qy + qh + 4, C.maroon, 7.5, 'bold', 'center');
  }
  function drawSides(x, y, w, h) {
    const kk = Math.min(w / 54, h / 54), pw = 49 * kk, ph = 50 * kk;
    const ox = x + (w - pw) / 2 + 1.5, oy = y + 2;
    canvas(ox + 2.5, oy - 2, pw, ph, fabDark, false);
    canvas(ox, oy, pw, ph, fabLight);
    const s = T.seam * kk;
    stroke(C.maroon, 0.9);
    poly([[ox + s, oy], [ox + s, oy + ph - s], [ox + pw - s, oy + ph - s], [ox + pw - s, oy]], 'S', false);
    label('right sides together', ox + pw / 2, oy + ph / 2 - 3, C.ink, 8, 'bold', 'center');
    label('top stays open', ox + pw / 2, oy + 4, C.muted, 7.5, 'normal', 'center');
    label(`${T.seam} cm`, ox + s + 1.5, oy + ph / 2 + 8, C.maroon, 7.5);
  }
  function drawBox(x, y, w, h) {
    // a corner, opened into a triangle
    const cx = x + w / 2, cy = y + h * 0.78, r = Math.min(w, h) * 0.62;
    fill(fabLight); stroke(fabDark, 0.4);
    poly([[cx - r, cy - r * 0.15], [cx, cy - r], [cx + r, cy - r * 0.15], [cx, cy + r * 0.1]], 'FD');
    stroke(C.thread, 0.5); dash(true, [1, 0.8]); doc.line(cx, cy - r, cx, cy + r * 0.1); dash(false);
    label('seams on top of each other', cx + 2, cy - r * 0.88, C.thread, 7, 'normal');
    // sewing line across, 8 cm wide
    const ly = cy - r * 0.15 - r * 0.08;
    stroke(C.maroon, 1); doc.line(cx - r * 0.62, ly - r * 0.18, cx + r * 0.62, ly - r * 0.18);
    dim(cx - r * 0.62, ly - r * 0.18 - 3, cx + r * 0.62, ly - r * 0.18 - 3, `${T.box} cm`, 1);
    label('sew here', cx + r * 0.66, ly - r * 0.18, C.maroon, 8);
    stroke(C.muted, 0.25); dash(true, [0.6, 0.8]); doc.line(cx - r * 0.5, ly - r * 0.18 + 4, cx + r * 0.5, ly - r * 0.18 + 4); dash(false);
    label('trim 1 cm below', cx, ly - r * 0.18 + 7, C.muted, 7, 'normal', 'center');
  }
  function drawHem(x, y, w, h) {
    // cross-section of the top edge: three stages
    const kk = (h - 14) / 10;
    [['1 cm', 1], ['then 3 cm', 2]].forEach(([lab, n], i) => {
      const bx = x + 8 + i * (w / 2), by = y + 6;
      stroke(fab, 1.4);
      if (n === 1) poly([[bx, by + 10 * kk], [bx, by], [bx + 3, by], [bx + 3, by + 1 * kk * 1.6]], 'S', false);
      else poly([[bx, by + 10 * kk], [bx, by], [bx + 3, by], [bx + 3, by + 4 * kk * 1.4], [bx + 1.5, by + 4 * kk * 1.4], [bx + 1.5, by + 3 * kk * 1.4]], 'S', false);
      label(lab, bx + 6, by + 4, C.ink, 8.5);
      label('inside', bx + 6, by + 9, C.muted, 7, 'normal');
      if (i === 0) arrow(bx + 16, by + 14, bx + w / 2 - 10, by + 14, C.maroon, 0.5);
    });
    label('the raw edge is hidden inside the fold', x + w / 2, y + h - 3, C.muted, 7.5, 'normal', 'center');
  }
  function drawHandles(x, y, w, h) {
    const kk = Math.min(w / 52, h / 66), pw = 46 * kk, ph = 34 * kk;
    const ox = x + (w - pw) / 2, oy = y + h - ph - 2;
    canvas(ox, oy, pw, ph, fabLight);
    fill(fab); doc.rect(ox, oy, pw, 3 * kk, 'F');
    stitch([[ox + 0.6, oy + 3 * kk - 0.4], [ox + pw - 0.6, oy + 3 * kk - 0.4]]);
    const hx1 = ox + (T.handleIn + T.seam) * kk, hx2 = ox + pw - (T.handleIn + T.seam + 2.5) * kk;
    stroke(fab.map((v) => Math.round(v * 0.85)), 2.5 * kk); doc.setLineCap('round');
    poly(curve([hx1 + 1.25 * kk, oy + 2.5 * kk], [hx1, oy - 26 * kk], [hx2 + 2.5 * kk, oy - 26 * kk], [hx2 + 1.25 * kk, oy + 2.5 * kk]), 'S', false);
    doc.setLineCap('butt');
    dim(ox, oy + ph + 0, hx1, oy + ph + 0, `${T.handleIn} cm`, 1);
    label('no twist', ox + pw / 2, oy - 14 * kk, C.maroon, 8, 'bold', 'center');
  }
  function drawFinish(x, y, w, h) {
    bag(x + w / 2 + 4, y + 1, Math.min(w / 56, h / 70));
    // close-up of the box-X
    const bx = x + 2, by = y + h - 18, s = 14;
    fill(C.white); stroke(C.line, 0.3); doc.circle(bx + s / 2 + 2, by + s / 2, s / 2 + 3, 'FD');
    fill(fab); doc.rect(bx + 2, by, s, s, 'F');
    stroke(C.thread, 0.45); doc.rect(bx + 4, by + 2, s - 4, s - 4, 'S'); doc.line(bx + 4, by + 2, bx + s, by + s - 2); doc.line(bx + s, by + 2, bx + 4, by + s - 2);
    label('box-X', bx + s / 2 + 2, by - 4.5, C.thread, 7.5, 'bold', 'center');
  }
}
