// Template: floor-length A-line gown with a square-sweetheart neckline, a
// wrap-pleated front bodice, small cap sleeves, a deep V back with an invisible
// zip, a pleated full skirt and a waist belt with two bows.
// draft(m) turns body measurements (cm) into pattern pieces. Every number in
// the PDF comes from here.

import { pt, quad, cubic, edge, outline, length, r1, yAtX } from '../geometry.js';

const SA = { neck: 1, shoulder: 1.5, armhole: 1, side: 2, waist: 1.5, zip: 2, hem: 4, edge: 1 };
const STRAP = 6;          // width of the wide shoulder strap
const WRAP_PLEATS = 3;    // pleats on each wrap panel
const WRAP_TAKE = 2;      // fabric taken by each wrap pleat (1 cm deep)
const SKIRT_PLEATS = 3;   // knife pleats on each skirt quarter
const SKIRT_TAKE = 8;     // fabric taken by each skirt pleat (4 cm deep)
const FLARE = 18;         // extra width at the hem of each skirt quarter
const BELT = 3;           // finished belt width

export const meta = {
  id: 'pleated-wrap-gown',
  name: 'A-line gown with pleated wrap bodice',
  short: 'Gown',
  description: 'A floor-length evening gown with a square-sweetheart neckline, a fitted bodice with crossed, pleated wrap panels, small cap sleeves, a deep V back closed with an invisible zip, a full pleated A-line skirt and a slim waist belt with bows at the front and back.',
  sized: true,
  measures: ['bust', 'waist', 'shoulder', 'armhole', 'bicep', 'frontWaistLength', 'backWaistLength', 'apexLength', 'apexToApex', 'frontNeckDepth', 'waistToFloor'],
  fabrics: {
    main: { name: 'Main fabric', kind: 'Satin or silk taffeta, medium weight', width: 147 },
    lining: { name: 'Lining', kind: 'Soft cotton or polyester lining', width: 112 },
    interfacing: { name: 'Fusible interfacing', kind: 'Medium iron-on interfacing', width: 90 },
  },
  color: [110, 22, 40],
  difficulty: 'Intermediate (every step explained for beginners)',
  time: 'About 12 to 15 hours, spread over 3 or 4 sessions',
  features: [
    'Square-sweetheart neckline, fully lined bodice',
    'Two crossed wrap panels with 3 soft pleats each',
    'Small gathered cap sleeves',
    'Deep V back with an invisible zip',
    'Full floor-length skirt with 12 knife pleats',
    'Slim waist belt with a bow at front and back',
  ],
  measureTip: 'Tip: measure over the bra and shapewear you will wear with the gown, and wear the shoes when you check the hem length.',
  aboutNote: 'Satin shows every pin mark: pin inside the seam allowances. Make a quick test bodice in cheap cotton first if this is your first fitted dress.',
  // dHash fingerprints of the reference photos (see lib/guide/photo.js).
  // Collage, front, back, bodice close-up and bow close-up of the reference gown.
  refHashes: ['cb6e4ee6a6b6b6ee', '73393969ec8acbfa', 'f1f9d9c56d7979fd', 'f93f3ebcdcf9f9f9', 'daf8f8fcb9ba52b6'],
};

// The part of the line p + t*d that lies inside the closed outline.
function clip(poly, p, d) {
  const ts = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ex = b.x - a.x, ey = b.y - a.y;
    const den = d.x * ey - d.y * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a.x - p.x) * ey - (a.y - p.y) * ex) / den;
    const u = ((a.x - p.x) * d.y - (a.y - p.y) * d.x) / den;
    if (u >= 0 && u <= 1) ts.push(t);
  }
  if (ts.length < 2) return null;
  const t0 = Math.min(...ts), t1 = Math.max(...ts);
  return [pt(p.x + d.x * t0, p.y + d.y * t0), pt(p.x + d.x * t1, p.y + d.y * t1)];
}

function box(id, key, name, w, h, o) {
  const sa = o.sa ?? 1;
  const E = [
    edge('top', sa, pt(0, 0), [pt(w, 0)]),
    edge(o.rightId || 'side', o.rightSa ?? sa, pt(w, 0), [pt(w, h)]),
    edge('bottom', sa, pt(w, h), [pt(0, h)]),
    edge(o.fold ? 'fold' : 'end', o.fold ? 0 : sa, pt(0, h), [pt(0, 0)]),
  ];
  return {
    id, key, name, edges: E, fold: o.fold ? 'fold' : null, count: o.count || 1, fabric: o.fabric || ['main'],
    cut: o.cut, intro: o.intro, grain: o.grain || [pt(w * 0.7, h * 0.2), pt(w * 0.7, h * 0.8)], label: pt(Math.min(1.5, w * 0.08), h * 0.2),
    points: [['A', 'Top left', 0, 0], ['B', 'Top right', w, 0], ['C', 'Bottom right', w, h], ['D', 'Bottom left', 0, h]],
  };
}

export function draft(m) {
  const halfBust = m.bust / 4 + 1.5;
  const qWaist = m.waist / 4 + 1;           // finished quarter waist, front and back
  const sh = m.shoulder / 2;
  const ad = m.armhole / 2 - 0.5;            // armhole depth from the shoulder line
  const nd = m.frontNeckDepth;
  const yW = m.frontWaistLength - 1.5;       // waist at the side seam
  const apex = pt(m.apexToApex / 2, m.apexLength);
  const dartF = Math.min(3.5, Math.max(2, halfBust - qWaist - 1.5));

  // ---------- A. Front bodice (cut 1 on fold) ----------
  const F = {
    NP: pt(sh - STRAP, 0), SP: pt(sh, 1.5), UA: pt(halfBust, ad), WS: pt(qWaist + dartF, yW),
    CW: pt(0, yW + 1.5), CN: pt(0, nd), SQ: pt(sh - STRAP - 0.4, nd - 4.5),
  };
  const neckPts = [F.CN, ...quad(F.CN, pt(apex.x * 0.55, nd - 5.6), F.SQ, 12), F.NP];
  const frontEdges = [
    edge('neck', SA.neck, F.CN, neckPts.slice(1)),
    edge('shoulder', SA.shoulder, F.NP, [F.SP]),
    edge('armhole', SA.armhole, F.SP, cubic(F.SP, pt(sh - 1.2, ad * 0.55), pt(halfBust - 3, ad - 0.6), F.UA, 18)),
    edge('side', SA.side, F.UA, [F.WS]),
    edge('waist', SA.waist, F.WS, quad(F.WS, pt(F.WS.x * 0.5, yW + 1.2), F.CW, 10)),
    edge('fold', 0, F.CW, [F.CN]),
  ];
  const wE = frontEdges[4].pts;
  const front = {
    id: 'A', key: 'front', name: 'Front bodice', cut: 'Cut 1 on the fold', fabric: ['main', 'lining'], edges: frontEdges, fold: 'fold',
    darts: [{ tip: pt(apex.x, apex.y + 2.5), legs: [pt(apex.x - dartF / 2, yAtX(wE, apex.x - dartF / 2)), pt(apex.x + dartF / 2, yAtX(wE, apex.x + dartF / 2))] }],
    grain: [pt(halfBust * 0.72, ad * 0.6), pt(halfBust * 0.72, yW - 3)],
    marks: [{ at: apex, label: 'bust point' }],
    label: pt(halfBust * 0.3, ad + 1),
    intro: 'This is the smooth base of the front. The wrap panels (B) are pleated and laid on top of it, so the dart is hidden underneath them.',
    points: [
      ['A', 'Centre front of the neckline (sweetheart dip)', F.CN.x, F.CN.y],
      ['B', 'Corner of the square neckline', r1(F.SQ.x), r1(F.SQ.y)],
      ['C', 'Neck point (inner edge of the strap)', F.NP.x, F.NP.y],
      ['D', 'Shoulder point', F.SP.x, F.SP.y],
      ['E', 'Underarm point', F.UA.x, F.UA.y],
      ['F', 'Waist at the side', r1(F.WS.x), r1(F.WS.y)],
      ['G', 'Centre front waist', 0, F.CW.y],
      ['H', 'Bust point', apex.x, apex.y],
    ],
    pt: F,
  };

  // ---------- B. Wrap panel (cut 2, a pair) ----------
  // The finished wrap edge runs from the sweetheart dip down across the centre
  // front to the far side of the waist. Pleats parallel to it need extra width,
  // so the cut edge sits WRAP_PLEATS × WRAP_TAKE cm further out.
  const cross = r1(qWaist * 0.45);
  const Wt = F.CN, Wb = pt(-cross, F.CW.y);
  const dv = pt(Wb.x - Wt.x, Wb.y - Wt.y), dl = Math.hypot(dv.x, dv.y);
  const dir = pt(dv.x / dl, dv.y / dl);
  const nOut = pt(-dir.y, dir.x).x < 0 ? pt(-dir.y, dir.x) : pt(dir.y, -dir.x); // points away from the body side
  const extra = WRAP_PLEATS * WRAP_TAKE;
  const Wt2 = pt(Wt.x + nOut.x * extra, Wt.y + nOut.y * extra), Wb2 = pt(Wb.x + nOut.x * extra, Wb.y + nOut.y * extra);
  const wrapEdges = [
    edge('neck', SA.neck, Wt2, [F.CN, ...neckPts.slice(1)]),
    edge('shoulder', SA.shoulder, F.NP, [F.SP]),
    edge('armhole', SA.armhole, F.SP, frontEdges[2].pts.slice(1)),
    edge('side', SA.side, F.UA, [F.WS]),
    edge('waist', SA.waist, F.WS, [...quad(F.WS, pt(F.WS.x * 0.5, yW + 1.2), F.CW, 8), Wb2]),
    edge('wrap', SA.edge, Wb2, [Wt2]),
  ];
  const wrapOutline = outline(wrapEdges);
  const pleatLines = [];
  for (let i = 0; i < WRAP_PLEATS; i++) {
    [3 + i * 4, 3 + i * 4 + WRAP_TAKE].forEach((a) => {
      const p0 = pt(Wt2.x - nOut.x * a, Wt2.y - nOut.y * a);
      const seg = clip(wrapOutline, p0, dir);
      if (seg) pleatLines.push(seg);
    });
  }
  const wrap = {
    id: 'B', key: 'wrap', name: 'Wrap panel', cut: 'Cut 2 (a left and a right)', count: 2, fabric: ['main'], edges: wrapEdges,
    lines: pleatLines,
    grain: [pt(halfBust * 0.72, ad * 0.6), pt(halfBust * 0.72, yW - 3)],
    label: pt(halfBust * 0.42, ad + 1),
    intro: `The long slanted edge on the left is the wrap edge: it crosses the centre front and ends ${r1(cross)} cm past it on the other side. The six dashed lines inside are ${WRAP_PLEATS} pleats: bring each pair of lines together.`,
    points: [
      ['A', 'Top of the wrap edge (cut edge)', r1(Wt2.x), r1(Wt2.y)],
      ['B', 'Centre front of the neckline', F.CN.x, F.CN.y],
      ['C', 'Neck point', F.NP.x, F.NP.y],
      ['D', 'Shoulder point', F.SP.x, F.SP.y],
      ['E', 'Underarm point', F.UA.x, F.UA.y],
      ['F', 'Waist at the side', r1(F.WS.x), r1(F.WS.y)],
      ['G', 'Bottom of the wrap edge (cut edge)', r1(Wb2.x), r1(Wb2.y)],
    ],
  };

  // ---------- C. Back bodice (cut 2) ----------
  const backW = m.bust / 4;
  const dartB = 2;
  const sideF = length(frontEdges[3].pts);
  const bWSx = qWaist + dartB;
  const yWB = ad + Math.sqrt(Math.max(1, sideF ** 2 - (backW - bWSx) ** 2)); // side seams the same length
  const backV = r1(m.backWaistLength * 0.65);
  const B = { NP: pt(sh - STRAP, 0.5), SP: pt(sh, 2), UA: pt(backW, ad), WS: pt(bWSx, yWB), CW: pt(0, yWB), V: pt(0, backV) };
  const backEdges = [
    edge('shoulder', SA.shoulder, B.NP, [B.SP]),
    edge('armhole', SA.armhole, B.SP, cubic(B.SP, pt(sh - 0.4, ad * 0.6), pt(backW - 2.6, ad - 0.4), B.UA, 18)),
    edge('side', SA.side, B.UA, [B.WS]),
    edge('waist', SA.waist, B.WS, [B.CW]),
    edge('cb', SA.zip, B.CW, [B.V]),
    edge('neck', SA.neck, B.V, quad(B.V, pt(B.NP.x * 0.62, backV * 0.42), B.NP, 14)),
  ];
  const bdx = r1(bWSx * 0.5);
  const back = {
    id: 'C', key: 'back', name: 'Back bodice', cut: 'Cut 2 (a left and a right)', count: 2, fabric: ['main', 'lining'], edges: backEdges,
    darts: [{ tip: pt(bdx, yWB - 13), legs: [pt(bdx - dartB / 2, yWB), pt(bdx + dartB / 2, yWB)] }],
    grain: [pt(bdx + 3, ad * 0.55), pt(bdx + 3, yWB - 4)],
    label: pt(bdx + 3.5, ad + 1.5),
    intro: `The left edge is the centre back. It is open from the waist up to the bottom of the V (${r1(yWB - backV)} cm) and the zip goes in there.`,
    points: [
      ['A', 'Neck point (inner edge of the strap)', B.NP.x, B.NP.y],
      ['B', 'Shoulder point', B.SP.x, B.SP.y],
      ['C', 'Underarm point', B.UA.x, B.UA.y],
      ['D', 'Waist at the side', r1(B.WS.x), r1(B.WS.y)],
      ['E', 'Centre back waist', 0, r1(yWB)],
      ['F', 'Bottom of the V', 0, backV],
    ],
    pt: B,
  };

  // ---------- D. Cap sleeve (cut 2) ----------
  const capH = r1(m.armhole / 3 - 0.5);
  const under = 3;
  const sl = capH + under;
  const capPts = (w) => [
    ...cubic(pt(0, capH), pt(w * 0.2, capH * 0.92), pt(w * 0.3, 0), pt(w / 2, 0), 16),
    ...cubic(pt(w / 2, 0), pt(w * 0.7, 0), pt(w * 0.8, capH * 0.92), pt(w, capH), 16),
  ];
  // Pick the sleeve width that makes the cap 3 cm longer than the armhole.
  const armholeLen = length(frontEdges[2].pts) + length(backEdges[1].pts);
  let W = m.bicep + 2;
  while (W > m.bicep - 4 && length([pt(0, capH), ...capPts(W)]) > armholeLen + 3) W -= 0.5;
  W = Math.max(W, m.bicep + 1);
  const S = { L: pt(0, capH), T: pt(W / 2, 0), R: pt(W, capH), HL: pt(1, sl), HR: pt(W - 1, sl) };
  const sleeveEdges = [
    edge('cap', SA.armhole, S.L, capPts(W)),
    edge('underarmR', SA.shoulder, S.R, [S.HR]),
    edge('hem', SA.edge, S.HR, quad(S.HR, pt(W / 2, sl + 1.2), S.HL, 12)),
    edge('underarmL', SA.shoulder, S.HL, [S.L]),
  ];
  const sleeve = {
    id: 'D', key: 'sleeve', name: 'Cap sleeve', cut: 'Cut 2', count: 2, fabric: ['main', 'lining'], edges: sleeveEdges,
    grain: [pt(W / 2 + 3, capH * 0.45), pt(W / 2 + 3, sl - 0.5)],
    gathers: [pt(W * 0.25, yAtX(sleeveEdges[0].pts, W * 0.25)), pt(W * 0.75, yAtX(sleeveEdges[0].pts, W * 0.75))],
    notches: [{ at: S.T, label: 'shoulder' }],
    label: pt(W * 0.3, capH * 0.55),
    intro: `A short sleeve that only covers the top of the arm. The cap is ${r1(length([S.L, ...capPts(W)]) - armholeLen)} cm longer than the armhole: that extra is gathered between the two dots so it sits up softly.`,
    points: [
      ['A', 'Cap top (matches the shoulder seam)', S.T.x, 0],
      ['B', 'Left underarm', 0, capH],
      ['C', 'Right underarm', W, capH],
      ['D', 'Hem left', S.HL.x, sl],
      ['E', 'Hem right', S.HR.x, sl],
    ],
    pt: S,
  };

  // ---------- E/F. Skirt (front on fold, back cut 2) ----------
  const top = qWaist + SKIRT_PLEATS * SKIRT_TAKE;
  const hemW = top + FLARE;
  const L = m.waistToFloor - 1;              // finished length, just clear of the floor barefoot
  const sideDrop = Math.sqrt(L * L - FLARE * FLARE);
  const space = (qWaist - 5) / SKIRT_PLEATS; // finished gap between pleats
  const pleatXs = [];
  for (let i = 0; i < SKIRT_PLEATS; i++) { const x0 = 3 + i * (space + SKIRT_TAKE); pleatXs.push(x0, x0 + SKIRT_TAKE); }
  const skirt = (id, key, name, fold) => {
    const T0 = pt(0, 0), TS = pt(top, 0), HS = pt(hemW, sideDrop), H0 = pt(0, L);
    const E = [
      edge('waist', SA.waist, T0, [TS]),
      edge('side', SA.side - 0.5, TS, [HS]),
      edge('hem', SA.hem, HS, quad(HS, pt(hemW * 0.55, L + 0.2), H0, 14)),
      edge(fold ? 'fold' : 'cb', fold ? 0 : SA.zip, H0, [T0]),
    ];
    return {
      id, key, name, edges: E, fold: fold ? 'fold' : null, count: fold ? 1 : 2, fabric: ['main'],
      cut: fold ? 'Cut 1 on the fold' : 'Cut 2 (a left and a right)',
      lines: pleatXs.map((x) => [pt(x, 0), pt(x, 12)]),
      grain: [pt(top * 0.55, L * 0.25), pt(top * 0.55, L * 0.75)],
      label: pt(top * 0.25, L * 0.3),
      intro: fold
        ? `The left edge is the fold (centre front). The ${SKIRT_PLEATS} pairs of short lines at the waist are knife pleats, each taking ${SKIRT_TAKE} cm. The hem curves up at the side so it hangs level.`
        : `Same shape as the front, but the left edge is the centre back seam with ${SA.zip} cm for the zip. Pleats are measured from the centre back.`,
      points: [
        ['A', fold ? 'Centre front waist' : 'Centre back waist', 0, 0],
        ['B', 'Waist at the side', r1(top), 0],
        ['C', 'Hem at the side', r1(hemW), r1(sideDrop)],
        ['D', fold ? 'Centre front hem' : 'Centre back hem', 0, r1(L)],
        ...pleatXs.map((x, i) => [String.fromCharCode(69 + i), `Pleat ${Math.floor(i / 2) + 1}, ${i % 2 ? 'second' : 'first'} line`, r1(x), 0]),
      ],
    };
  };
  const skirtFront = skirt('E', 'skirtFront', 'Skirt front', true);
  const skirtBack = skirt('F', 'skirtBack', 'Skirt back', false);

  // ---------- G/H. Belt, I/J. Bow ----------
  const beltFront = box('G', 'beltFront', 'Belt front', qWaist, BELT * 2, {
    fold: true, cut: 'Cut 1 on the fold', fabric: ['main', 'interfacing'], grain: [pt(qWaist * 0.6, 1), pt(qWaist * 0.6, BELT * 2 - 1)],
    intro: `Folded in half lengthways, it makes a ${BELT} cm wide belt across the front, from side seam to side seam.`,
  });
  const beltBack = box('H', 'beltBack', 'Belt back', qWaist, BELT * 2, {
    count: 2, cut: 'Cut 2', fabric: ['main', 'interfacing'], grain: [pt(qWaist * 0.6, 1), pt(qWaist * 0.6, BELT * 2 - 1)],
    intro: 'Goes from the side seam to the zip on each side of the back. The short end is the centre back.',
  });
  const bowLoop = box('I', 'bowLoop', 'Bow loop', 28, 10, { count: 2, cut: 'Cut 2 (one for each bow)', intro: 'Folded into a tube and then into a loop, it makes a 14 cm wide bow.' });
  const bowKnot = box('J', 'bowKnot', 'Bow knot', 6, 5, { count: 2, cut: 'Cut 2', intro: 'The small band wrapped round the middle of each bow.' });

  const pieces = [front, wrap, back, sleeve, skirtFront, skirtBack, beltFront, beltBack, bowLoop, bowKnot];
  pieces.forEach((p) => { p.outline = outline(p.edges); });

  const zipLen = Math.ceil((yWB - backV + 22) / 5) * 5;
  return {
    meta, m, pieces,
    numbers: { SA, halfBust, qWaist, ad, nd, yW, yWB, backV, cross, capH, W, top, hemW, L, space, dartF, dartB, zipLen },
    notions: [
      ['Thread', '3 spools of polyester thread to match the satin, 1 spool for basting'],
      ['Zip', `1 invisible zip, ${zipLen} cm or longer, matching colour`],
      ['Hook and eye', '1 small hook and eye for the top of the zip, 1 for the belt ends'],
      ['Interfacing', 'Medium fusible interfacing for the belt pieces'],
      ['Snaps', '2 small press studs to hold the back bow over the zip'],
      ['Optional', 'Horsehair braid (2.5 cm) for the hem, about 3 m, if you want the skirt to stand out like the photo'],
    ],
    tools: ['Measuring tape', 'Tailor\'s chalk or a washable fabric pen', 'Long ruler (1 m) and a hip curve if you have one', 'Sharp fabric scissors and small snips', 'Fine pins (satin marks easily)', 'Hand-sewing needle', 'Sewing machine with an invisible-zip foot', 'Iron, a press cloth and a tailor\'s ham or rolled towel'],
  };
}

// How the pieces join. Each join lists the two edges that are sewn together.
export const JOINS = [
  { n: 1, edges: [['front', 'shoulder'], ['back', 'shoulder']], text: 'Front shoulder to back shoulder' },
  { n: 2, edges: [['front', 'side'], ['back', 'side']], text: 'Bodice side seams' },
  { n: 3, edges: [['front', 'armhole'], ['back', 'armhole'], ['sleeve', 'cap']], text: 'Sleeve cap into the armhole' },
  { n: 4, edges: [['sleeve', 'underarmL'], ['sleeve', 'underarmR']], text: 'Sleeve underarm seam' },
  { n: 5, edges: [['wrap', 'wrap']], text: 'Wrap panels crossed over the front (A)' },
  { n: 6, edges: [['front', 'waist'], ['back', 'waist'], ['skirtFront', 'waist'], ['skirtBack', 'waist']], text: 'Bodice waist to pleated skirt waist' },
  { n: 7, edges: [['skirtFront', 'side'], ['skirtBack', 'side']], text: 'Skirt side seams' },
  { n: 8, edges: [['back', 'cb'], ['skirtBack', 'cb']], text: 'Centre back seam with the zip' },
];

export const ORDER = ['Darts', 'Pleat the wrap panels (5)', 'Shoulders (1)', 'Line the neckline', 'Sleeves in (3, 4)', 'Bodice sides (2)', 'Pleat the skirt', 'Skirt sides (7)', 'Bodice to skirt (6)', 'Zip (8)', 'Belt and bows', 'Hem'];

export const fixes = [
  ['The neckline gapes', 'Take a 0.5 cm tuck at the shoulder seams, or understitch the neckline again closer to the seam.'],
  ['The wrap pleats will not lie flat', 'Press them from the wrong side over a rolled towel, then hand-tack each pleat 2 cm from the waist.'],
  ['The skirt is too wide at the waist', 'Make each pleat a little deeper (the same amount on every pleat) until the skirt matches the bodice.'],
  ['The zip shows', 'Unpick it, press the zip teeth flat with a cool iron and sew again with the invisible-zip foot right against the teeth.'],
  ['The hem is uneven', 'Let the dress hang for a day, then have someone mark the hem at the same height from the floor all the way round.'],
];

export function steps(d) {
  const n = d.numbers, SAx = n.SA;
  const c = (v) => `${Math.round(v * 10) / 10} cm`;
  return [
    { part: 'Prepare', title: 'Prepare the fabric', text: [
      'Wash and dry the lining first. Cotton shrinks the first time, and it must shrink before you cut it.',
      'Do not wash the satin. Press it on a low setting with a press cloth on top, from the wrong side.',
      'Find the right side of the satin: it is the shiny side. Mark the wrong side of every piece with a chalk X as soon as you cut it.',
    ], diagram: { type: 'fabric', labels: [['Satin: press only', 'press cloth, low heat'], ['Lining: wash first', 'wash, dry, then press']] } },
    { part: 'Prepare', title: 'Check your size', text: [
      `This guide is drafted for size ${d.m.key}: bust ${c(d.m.bust)}, waist ${c(d.m.waist)}, waist to floor ${c(d.m.waistToFloor)}.`,
      'Measure yourself with the tape snug but not tight, as shown on the measurements page. If two sizes fit you, pick the one that matches your bust and take in the waist.',
      `The bodice side seams have ${c(SAx.side)} of seam allowance, so you can let them out or take them in at the try-on.`,
    ], diagram: { type: 'photo' } },
    { part: 'Cut', title: 'Fold and lay out the satin', text: [
      'Fold the satin in half lengthways, right sides together, so the two selvedges lie exactly on top of each other.',
      'Lay the pieces as in the cutting layout. The front bodice, skirt front and belt front touch the fold. Every grainline arrow must be parallel to the selvedge.',
    ], tip: 'Satin is slippery. Lay a cotton sheet under it on the table, and use pattern weights (tins work) instead of lots of pins.', diagram: { type: 'layout', fabric: 'main' } },
    { part: 'Cut', title: 'Draw and cut the main pieces', text: [
      'Draw each piece with chalk using the drafting pages: mark every point by measuring across and down, join the dots, then draw the cutting line outside.',
      'Cut on the cutting line with long smooth strokes. Snip the notches, and mark the darts, the bust point and all pleat lines with chalk or tailor\'s tacks.',
    ], diagram: { type: 'pieces', show: ['front', 'wrap', 'back'] } },
    { part: 'Cut', title: 'Cut the lining and interfacing', text: [
      'From the lining cut a front bodice (on the fold), 2 back bodices and 2 cap sleeves. The skirt is not lined.',
      'Cut interfacing for the belt front and the two belt backs, and fuse it to the wrong side of one half of each belt piece.',
    ], diagram: { type: 'layout', fabric: 'lining' } },
    { part: 'Bodice', title: 'Sew the darts', text: [
      'Fold each dart on the front bodice so its two lines meet, pin, and sew from the waist to the point. Do not backstitch at the point: tie the threads.',
      'Sew the dart on each back bodice the same way. Repeat on the lining pieces.',
      'Press the darts towards the centre, over a rolled towel so the point stays round.',
    ], diagram: { type: 'pieces', show: ['front', 'back'], darts: true } },
    { part: 'Bodice', title: 'Pleat the wrap panels', text: [
      `Turn the long wrap edge of each wrap panel under by ${c(SAx.edge)}, press, then turn it again and stitch close to the fold.`,
      `Fold each pleat by bringing its two dashed lines together, with the fold pointing towards the wrap edge. Each pleat takes ${c(2)}. Pin and press lightly.`,
      'Baste across both ends of the pleats, 5 mm from the neckline and the waist, so they stay in place.',
    ], tip: 'Make the second panel a mirror image of the first: lay them right sides together and pleat them as a pair.', diagram: { type: 'pieces', show: ['wrap'], lines: true, highlight: { wrap: ['wrap'] } } },
    { part: 'Bodice', title: 'Cross the wrap panels over the front', text: [
      'Lay the satin front bodice right side up. Place the right wrap panel on it, matching the shoulder, armhole and side edges. Then lay the left panel on top so the two wrap edges cross at the centre front.',
      `Each wrap edge ends ${c(n.cross)} past the centre front at the waist.`,
      'Baste all round the outer edges 5 mm from the edge, and trim off any wrap fabric that sticks out past the front bodice.',
    ], diagram: { type: 'pieces', show: ['front', 'wrap'], highlight: { wrap: ['wrap'] }, join: 5, lines: true } },
    { part: 'Bodice', title: 'Join the shoulders', text: [
      `Place the front (with the wrap panels) and a back bodice right sides together at the shoulder. Sew with ${c(SAx.shoulder)}. Repeat for the other shoulder.`,
      'Join the lining front and backs at the shoulders in the same way. Press all the seams open.',
    ], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['shoulder'], back: ['shoulder'] }, join: 1 } },
    { part: 'Bodice', title: 'Line the neckline', text: [
      'Lay the lining bodice on the satin bodice, right sides together. Pin the whole neckline: the front sweetheart, over both straps and down the back V to the centre back.',
      `Sew with ${c(SAx.neck)}. At the sweetheart dip and the square corners, stop with the needle down, lift the foot and turn.`,
      'Trim the seam to 5 mm, snip the curves, snip into the dip and the corners, turn the lining inside and press.',
    ], tip: 'Understitch: sew the seam allowance to the lining 2 mm from the seam. The lining then stays hidden.', diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['neck'], back: ['neck'] } } },
    { part: 'Bodice', title: 'Baste the layers together', text: [
      'Smooth the lining against the satin and baste them together around the armholes, the side seams and the waist, 5 mm from the edge.',
      'From now on treat the satin and the lining as one layer, except at the centre back, which stays open for the zip.',
    ], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['armhole', 'side', 'waist'], back: ['armhole', 'side', 'waist'] } } },
    { part: 'Sleeves', title: 'Line the cap sleeves', text: [
      'Place a lining sleeve on a satin sleeve, right sides together, and sew along the hem.',
      'Turn right side out, press the hem, and baste the cap and underarm edges together.',
    ], diagram: { type: 'pieces', show: ['sleeve'], highlight: { sleeve: ['hem'] } } },
    { part: 'Sleeves', title: 'Gather the caps and sew them in', text: [
      'Sew two rows of long stitches between the dots on each cap, 5 mm and 1 cm from the edge. Pull the bobbin threads until the cap fits the armhole.',
      `Pin the sleeve into the armhole, right sides together, the top notch at the shoulder seam. Sew with ${c(SAx.armhole)}, sleeve side up.`,
    ], diagram: { type: 'gather' } },
    { part: 'Sleeves', title: 'Sew the side seams', text: [
      `Fold the bodice right sides together and sew in one line from the sleeve hem, through the underarm, down to the waist: ${c(SAx.shoulder)} on the sleeve, ${c(SAx.side)} on the bodice.`,
      'Try the bodice on (pin the back closed). Take in or let out the side seams if needed, then press them open.',
    ], diagram: { type: 'pieces', show: ['front', 'back', 'sleeve'], highlight: { front: ['side'], back: ['side'], sleeve: ['underarmL', 'underarmR'] }, join: 2 } },
    { part: 'Skirt', title: 'Pleat the skirt', text: [
      `On the skirt front and both skirt backs, fold each pleat by bringing its second line onto its first line. All pleats point towards the side seams. Each takes ${c(8)}.`,
      `Pin, then baste across the top 1 cm from the waist. The skirt waist should now measure the same as the bodice waist, ${c(n.qWaist)} for each quarter.`,
      'Press the pleats down about 15 cm with a press cloth. Below that, let them fall free.',
    ], diagram: { type: 'pieces', show: ['skirtFront', 'skirtBack'], lines: true, highlight: { skirtFront: ['waist'], skirtBack: ['waist'] } } },
    { part: 'Skirt', title: 'Sew the skirt seams', text: [
      `Place the skirt front and a skirt back right sides together and sew the side seam with ${c(SAx.side - 0.5)}. Repeat for the other side. Zigzag the edges together.`,
      `Sew the centre back seam from the hem up, stopping ${c(22)} below the waist. That open part is where the zip goes. Zigzag the edges separately and press the seam open.`,
    ], diagram: { type: 'pieces', show: ['skirtFront', 'skirtBack'], highlight: { skirtFront: ['side'], skirtBack: ['side'] }, join: 7 } },
    { part: 'Skirt', title: 'Join the bodice to the skirt', text: [
      'Turn the bodice right side out and drop it inside the skirt (which is inside out), so the right sides face each other at the waist.',
      `Match the side seams and the centre backs. Pin all round and sew with ${c(SAx.waist)}. Sew a second row 5 mm away in the seam allowance, trim and zigzag.`,
      'Press the seam up towards the bodice.',
    ], diagram: { type: 'pieces', show: ['front', 'skirtFront'], highlight: { front: ['waist'], skirtFront: ['waist'] }, join: 6 } },
    { part: 'Skirt', title: 'Put in the invisible zip', text: [
      'Open the zip and press the teeth flat with a cool iron. Pin one side to the right side of one back opening, teeth on the stitching line, top at the bottom of the V.',
      'Sew with the invisible-zip foot as close to the teeth as it allows, down to the zip stop. Repeat on the other side, then sew the rest of the seam closed below the zip.',
      'Fold the lining edges under and slip-stitch them by hand to the zip tape. Sew a hook and eye at the top.',
    ], diagram: { type: 'pieces', show: ['back', 'skirtBack'], highlight: { back: ['cb'], skirtBack: ['cb'] }, join: 8 } },
    { part: 'Belt', title: 'Make the belt', text: [
      `Join the belt front to the two belt backs at their side ends, right sides together, with ${c(SAx.edge)}. Press open.`,
      'Fold the long belt in half lengthways, right sides together, and sew the two short ends. Turn right side out and press.',
      `Pin the open long edge of the belt over the waist seam, with side seams matching. Sew it on along both long edges, ${c(2)} from the folds, or slip-stitch it by hand. Sew a hook and eye at the back ends.`,
    ], diagram: { type: 'pieces', show: ['beltFront', 'beltBack'], highlight: { beltFront: ['side'], beltBack: ['side'] } } },
    { part: 'Belt', title: 'Make the two bows', text: [
      'Fold a bow loop in half lengthways, right sides together, sew the long edge, turn it out and press it flat with the seam in the middle at the back.',
      'Bring the two short ends to the middle, overlapping by 1 cm, and stitch through the centre. Pinch the middle into a bow shape.',
      'Fold the long edges of a bow knot to the middle, wrap it round the centre of the bow and stitch it at the back. Sew one bow on the belt at the front, a little to the left, and one at the centre back with snaps so it opens with the zip.',
    ], diagram: { type: 'pieces', show: ['bowLoop', 'bowKnot'] } },
    { part: 'Finish', title: 'Let it hang, then hem', text: [
      'Hang the dress on a hanger for a day. The flared skirt drops a little on the slanted parts.',
      'Put it on with the shoes you will wear. Ask someone to mark the hem with pins at the same height from the floor all the way round.',
      `Trim to ${c(SAx.hem)} below the marks. Fold 1 cm under, then 3 cm, press, and hand-stitch the hem with small slip stitches.`,
    ], tip: 'For a fuller hem like the photo, sew horsehair braid to the hem edge before you fold it up.', diagram: { type: 'pieces', show: ['skirtFront'], highlight: { skirtFront: ['hem'] } } },
    { part: 'Finish', title: 'Final press', text: [
      'Press from the inside with a press cloth and low heat. Press the neckline edges and the wrap pleats last.',
      'Done. Your gown is ready to wear.',
    ], diagram: { type: 'photo', which: 'back' } },
  ];
}
