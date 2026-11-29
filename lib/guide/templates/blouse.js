// Template: sweetheart-neck saree blouse with halter strings, puff sleeves with
// a slit, a V-pointed waistband and an open back laced with cord.
// draft(m) turns body measurements (cm) into pattern pieces, a fabric list and
// the sewing order. Every number in the PDF comes from here.

import { pt, quad, cubic, edge, outline, length, r1, yAtX, xAtY } from '../geometry.js';

const STRAP = 4.5;      // width of the shoulder strap
const BAND = 6;         // finished depth of the waistband
const V_DROP = 4;       // how much lower the centre-front point sits than the side
const SIDE_DART = 2.5;  // bust dart intake on the side seam
const SA = { neck: 1, shoulder: 1.5, armhole: 1, side: 2, hem: 1, edge: 1 };

export const meta = {
  id: 'sweetheart-laceup-blouse',
  name: 'Sweetheart halter blouse with lace-up back',
  short: 'Saree blouse',
  description: 'Fitted, cropped blouse with a sweetheart V neckline, thin halter strings, puff sleeves with a side slit and bead tassels, a V-pointed embroidered waistband, crossed waist ties and an open back laced with cord.',
  sized: true,
  measures: ['bust', 'underBust', 'waist', 'shoulder', 'armhole', 'bicep', 'sleeveLength', 'sleeveHem', 'blouseLength', 'apexLength', 'apexToApex', 'frontNeckDepth'],
  fabrics: {
    main: { name: 'Main fabric', kind: 'Silk or art silk', width: 112 },
    lining: { name: 'Lining', kind: 'Soft cotton (mul cotton or cotton voile)', width: 112 },
    interfacing: { name: 'Fusible interfacing', kind: 'Light iron-on interfacing', width: 90 },
  },
  difficulty: 'Intermediate (every step explained for beginners)',
  time: 'About 8 to 10 hours, spread over 2 or 3 sessions',
  features: [
    'Sweetheart V neckline, fully lined',
    'Thin halter strings tied behind the neck, with tassels',
    'Short puff sleeves, gathered at the cap',
    'Slit on the outer sleeve with a pearl tassel',
    'V-pointed waistband with gold border and embroidery',
    'Two thin waist ties that cross at the front',
    'Deep open back with criss-cross lacing and a bow',
  ],
  // dHash fingerprints of the reference photos (see lib/guide/photo.js).
  refHashes: ['1c3baa9d2e0e9a2a', '8686c6c6e6624243', '26a69c9e8ce66622', '07050d078be8c0c1', '6cc4ccecb89894d8'],
};

export function draft(m) {
  const halfBust = m.bust / 4 + 1.5;          // front: 6 cm ease in total
  const halfUnder = m.underBust / 4 + 1;      // front band width
  const sh = m.shoulder / 2;
  const ad = m.armhole / 2 - 0.5;             // armhole depth from the shoulder line
  const yS = m.blouseLength - BAND;           // bodice bottom at the side, before the dart
  const nd = m.frontNeckDepth;
  const apex = pt(m.apexToApex / 2, m.apexLength);
  const waistDart = Math.min(2.5, Math.max(1.5, halfBust - halfUnder - 1));

  // ---------- A. Front bodice (cut 1 on fold) ----------
  const F = {
    NV: pt(0, nd), NP: pt(sh - STRAP, 0), SP: pt(sh, 1.5), UA: pt(halfBust, ad),
    SB: pt(halfUnder + waistDart, yS + SIDE_DART), CB: pt(0, yS + SIDE_DART + V_DROP + 1.5),
  };
  const sweet = pt(apex.x * 0.95, nd - 4.2);
  const frontEdges = [
    edge('neck', SA.neck, F.NV, [...quad(F.NV, pt(apex.x * 0.4, nd - 3.6), sweet, 10), ...quad(sweet, pt(F.NP.x - 0.8, nd * 0.45), F.NP, 12)]),
    edge('shoulder', SA.shoulder, F.NP, [F.SP]),
    edge('armhole', SA.armhole, F.SP, cubic(F.SP, pt(sh - 1.4, ad * 0.55), pt(halfBust - 3.2, ad - 0.6), F.UA, 18)),
    edge('side', SA.side, F.UA, [F.SB]),
    edge('bottom', SA.edge, F.SB, quad(F.SB, pt(F.SB.x * 0.5, F.SB.y + V_DROP * 0.35), F.CB, 12)),
    edge('fold', 0, F.CB, [F.NV]),
  ];
  const sideDartY = ad + 3;
  const front = {
    id: 'A', key: 'front', name: 'Front bodice', cut: 'Cut 1 on the fold', fabric: ['main', 'lining'],
    edges: frontEdges, fold: 'fold',
    darts: [
      { tip: pt(apex.x + 2.5, apex.y + 0.5), legs: [pt(halfBust - 0.2, sideDartY), pt(halfBust - 0.35, sideDartY + SIDE_DART)] },
      { tip: pt(apex.x, apex.y + 2.5), legs: [pt(apex.x - waistDart / 2, yAtX(frontEdges[4].pts, apex.x - waistDart / 2)), pt(apex.x + waistDart / 2, yAtX(frontEdges[4].pts, apex.x + waistDart / 2))] },
    ],
    grain: [pt(halfBust * 0.62, ad * 0.75), pt(halfBust * 0.62, yS - 2)],
    notches: [{ at: F.NP, label: 'string' }],
    marks: [{ at: apex, label: 'bust point' }],
    label: pt(halfBust * 0.32, ad * 0.95),
    points: [
      ['A', 'Centre front V of the neckline', 0, nd],
      ['B', 'Neck point (top of strap, inner edge)', F.NP.x, 0],
      ['C', 'Shoulder point', F.SP.x, F.SP.y],
      ['D', 'Underarm point', F.UA.x, F.UA.y],
      ['E', 'Side bottom', F.SB.x, F.SB.y],
      ['F', 'Centre front bottom (V point)', 0, F.CB.y],
      ['G', 'Bust point', apex.x, apex.y],
    ],
    pt: F,
  };

  // ---------- B. Back panel (cut 2, mirrored) ----------
  const backW = m.bust / 4;
  const gapTop = 7, gapBot = 5.5;              // half the open-back width
  const backDart = 1.5;
  const B = {
    NP: pt(sh - STRAP, 0.5), SP: pt(sh, 2), UA: pt(backW, ad), SB: pt(m.underBust / 4 + 0.5 + backDart, yS),
    OB: pt(gapBot, yS), OT: pt(gapTop, ad),
  };
  const backEdges = [
    edge('shoulder', SA.shoulder, B.NP, [B.SP]),
    edge('armhole', SA.armhole, B.SP, cubic(B.SP, pt(sh - 0.4, ad * 0.6), pt(backW - 2.6, ad - 0.4), B.UA, 18)),
    edge('side', SA.side, B.UA, [B.SB]),
    edge('bottom', SA.edge, B.SB, [B.OB]),
    edge('opening', SA.edge, B.OB, [B.OT, ...quad(B.OT, pt(gapTop + 0.6, ad * 0.35), B.NP, 14)]),
  ];
  const openingLen = length(backEdges[4].pts);
  const loopsPerSide = Math.max(6, Math.round((yS - ad * 0.25) / 3.5));
  const loopMarks = [];
  for (let i = 0; i < loopsPerSide; i++) {
    const y = ad * 0.25 + ((yS - 1.5 - ad * 0.25) * i) / (loopsPerSide - 1);
    const x = xAtY(backEdges[4].pts, y) ?? gapTop;
    loopMarks.push(pt(x, y));
  }
  const bdx = (gapBot + B.SB.x) / 2;
  const back = {
    id: 'B', key: 'back', name: 'Back panel', cut: 'Cut 2 (a left and a right)', fabric: ['main', 'lining'],
    edges: backEdges,
    darts: [{ tip: pt(bdx, yS - 10), legs: [pt(bdx - backDart / 2, yS), pt(bdx + backDart / 2, yS)] }],
    grain: [pt(bdx + 1.5, ad * 0.45), pt(bdx + 1.5, yS - 12)],
    loops: loopMarks,
    label: pt(gapTop + 3.5, ad + 2),
    points: [
      ['A', 'Neck point (top of strap, inner edge)', B.NP.x, B.NP.y],
      ['B', 'Shoulder point', B.SP.x, B.SP.y],
      ['C', 'Underarm point', B.UA.x, B.UA.y],
      ['D', 'Side bottom', B.SB.x, B.SB.y],
      ['E', 'Opening bottom', B.OB.x, B.OB.y],
      ['F', 'Opening at underarm level', B.OT.x, B.OT.y],
    ],
    note: 'Measured from an imaginary centre-back line on the left of the panel. The gap between the two panels is laced closed.',
    pt: B,
  };

  // ---------- C. Puff sleeve (cut 2) ----------
  const capH = m.armhole / 3 - 1.5 + 2.5;     // +2.5 cm height for the puff
  const W = m.bicep + 3 + 8;                   // +8 cm width gathered into the cap
  const hw = m.sleeveHem + 2;
  const sl = m.sleeveLength;
  const hx = (W - hw) / 2;
  const S = { L: pt(0, capH), T: pt(W / 2, 0), R: pt(W, capH), HL: pt(hx, sl), HR: pt(W - hx, sl), HM: pt(W / 2, sl + 0.8) };
  const sleeveEdges = [
    edge('cap', SA.armhole, S.L, [
      ...cubic(S.L, pt(W * 0.2, capH * 0.92), pt(W * 0.3, 0), S.T, 16),
      ...cubic(S.T, pt(W * 0.7, 0), pt(W * 0.8, capH * 0.92), S.R, 16),
    ]),
    edge('underarmR', SA.shoulder, S.R, [S.HR]),
    edge('hem', SA.edge, S.HR, quad(S.HR, pt(W / 2 + hw * 0.25, sl + 0.8), S.HM, 6).concat(quad(S.HM, pt(W / 2 - hw * 0.25, sl + 0.8), S.HL, 6))),
    edge('underarmL', SA.shoulder, S.HL, [S.L]),
  ];
  const slitLen = r1(sl * 0.55);
  const sleeve = {
    id: 'C', key: 'sleeve', name: 'Puff sleeve', cut: 'Cut 2', fabric: ['main', 'lining'],
    edges: sleeveEdges,
    grain: [pt(W / 2 - 4, capH * 0.6), pt(W / 2 - 4, sl - 2)],
    slit: [pt(W / 2, sl + 0.8), pt(W / 2, sl + 0.8 - slitLen)],
    gathers: [pt(W * 0.22, yAtX(sleeveEdges[0].pts, W * 0.22)), pt(W * 0.78, yAtX(sleeveEdges[0].pts, W * 0.78))],
    notches: [{ at: S.T, label: 'shoulder' }],
    label: pt(W * 0.62, capH + 3),
    points: [
      ['A', 'Cap top (matches shoulder seam)', S.T.x, 0],
      ['B', 'Left underarm', 0, capH],
      ['C', 'Right underarm', W, capH],
      ['D', 'Hem left', S.HL.x, sl],
      ['E', 'Hem right', S.HR.x, sl],
      ['F', 'Top of the slit', W / 2, r1(sl + 0.8 - slitLen)],
    ],
    pt: S,
  };

  // ---------- D. Front waistband (cut 1 on fold) ----------
  const fb = halfUnder;
  const FB = { T0: pt(0, V_DROP), TS: pt(fb, 0), BS: pt(fb, BAND), B0: pt(0, V_DROP + BAND) };
  const frontBand = {
    id: 'D', key: 'frontBand', name: 'Front waistband', cut: 'Cut 1 on the fold', fabric: ['main', 'lining', 'interfacing'],
    edges: [
      edge('top', SA.edge, FB.T0, [FB.TS]),
      edge('side', SA.side, FB.TS, [FB.BS]),
      edge('bottom', SA.edge, FB.BS, [FB.B0]),
      edge('fold', 0, FB.B0, [FB.T0]),
    ],
    fold: 'fold',
    grain: [pt(fb * 0.55, V_DROP * 0.45 + 1.2), pt(fb * 0.55, V_DROP * 0.45 + BAND - 1.2)],
    label: pt(fb * 0.12, V_DROP + BAND * 0.45),
    points: [
      ['A', 'Centre front top (V point)', 0, V_DROP],
      ['B', 'Side top', fb, 0],
      ['C', 'Side bottom', fb, BAND],
      ['D', 'Centre front bottom', 0, V_DROP + BAND],
    ],
    pt: FB,
  };

  // ---------- E. Back waistband (cut 2) ----------
  const bb = B.SB.x - backDart - gapBot;
  const backBand = {
    id: 'E', key: 'backBand', name: 'Back waistband', cut: 'Cut 2', fabric: ['main', 'lining', 'interfacing'],
    edges: [
      edge('top', SA.edge, pt(0, 0), [pt(bb, 0)]),
      edge('side', SA.side, pt(bb, 0), [pt(bb, BAND)]),
      edge('bottom', SA.edge, pt(bb, BAND), [pt(0, BAND)]),
      edge('end', SA.edge, pt(0, BAND), [pt(0, 0)]),
    ],
    grain: [pt(bb * 0.75, 1.2), pt(bb * 0.75, BAND - 1.2)],
    label: pt(1.2, BAND * 0.45),
    points: [
      ['A', 'Opening top', 0, 0],
      ['B', 'Side top', bb, 0],
      ['C', 'Side bottom', bb, BAND],
      ['D', 'Opening bottom', 0, BAND],
    ],
  };

  // ---------- F. Cords (rouleau strips or ready-made cord) ----------
  const halterLen = 55, tieLen = r1(m.waist * 0.75 + 70), loopStrip = loopsPerSide * 2 * 5, laceLen = r1(openingLen * 2.6 + 80);
  const cords = [
    { name: 'Halter strings', count: 2, length: halterLen, use: 'From the top corners of the front neckline, tied behind the neck' },
    { name: 'Waist ties', count: 2, length: tieLen, use: 'Sewn into the band side seams, crossed at the front, tied at the back' },
    { name: 'Lacing loops', count: loopsPerSide * 2, length: 5, use: `${loopsPerSide} small loops on each back opening edge` },
    { name: 'Lacing cord', count: 1, length: laceLen, use: 'Criss-crossed through the loops, tied in a bow at the bottom' },
  ];
  const cordTotal = cords.reduce((s, c) => s + c.count * c.length, 0);

  const pieces = [front, back, sleeve, frontBand, backBand];
  pieces.forEach((p) => { p.outline = outline(p.edges); });

  const borderLen = 2 * openingLen + 2 * length(frontBand.edges[0].pts) + 2 * bb + 20;

  return {
    meta, m, pieces, cords, cordTotal, loopsPerSide, slitLen,
    numbers: { halfBust, halfUnder, ad, capH, W, hw, yS, nd, openingLen, borderLen, gapTop, gapBot, BAND, V_DROP, STRAP, SA, waistDart, SIDE_DART, backDart },
    notions: [
      ['Thread', '2 spools all-purpose polyester to match the main fabric, 1 spool for basting'],
      ['Cord', `${r1(cordTotal / 100 + 0.3)} m of 3 mm satin cord to match, OR make rouleau tubes from 3 cm bias strips of the main fabric`],
      ['Gold border', `${r1(borderLen / 100 + 0.2)} m of 1.5 cm wide gold zari lace (back opening edges and band tops)`],
      ['Embroidered band', 'Use embroidered fabric for the bands, or sew an embroidered patch or lace onto plain band pieces'],
      ['Bead tassels', '2 pearl and gold bead tassels for the sleeves, about 12 to 14 cm long, plus 4 small tassels for the string ends'],
      ['Pearls', 'About 60 small pearl beads for the slit edges and the scattered flowers'],
      ['Interfacing', 'Light fusible interfacing for the waistband pieces'],
    ],
    tools: ['Measuring tape', 'Tailor\'s chalk or a washable fabric pen', 'Long ruler (50 cm or more)', 'Sharp fabric scissors and small snips', 'Pins and a hand-sewing needle', 'Safety pin or loop turner (for turning cords)', 'Sewing machine with a regular foot and a zipper foot', 'Iron and a press cloth (silk marks easily)'],
  };
}

// How the pieces join. Each join lists the two edges that are sewn together.
export const JOINS = [
  { n: 1, edges: [['front', 'shoulder'], ['back', 'shoulder']], text: 'Front shoulder to back shoulder' },
  { n: 2, edges: [['front', 'side'], ['back', 'side']], text: 'Front side seam to back side seam' },
  { n: 3, edges: [['front', 'armhole'], ['back', 'armhole'], ['sleeve', 'cap']], text: 'Sleeve cap into the front and back armhole' },
  { n: 4, edges: [['sleeve', 'underarmL'], ['sleeve', 'underarmR']], text: 'Sleeve underarm seam, closed into a tube' },
  { n: 5, edges: [['front', 'bottom'], ['frontBand', 'top']], text: 'Bottom of front bodice to top of front band' },
  { n: 6, edges: [['back', 'bottom'], ['backBand', 'top']], text: 'Bottom of back panel to top of back band' },
  { n: 7, edges: [['frontBand', 'side'], ['backBand', 'side']], text: 'Front band ends to back band ends (side seams)' },
  { n: 8, edges: [['back', 'opening']], text: 'Loops along the back opening, laced with cord' },
];

export const ORDER = ['Darts', 'Cords and loops', 'Shoulders (1)', 'Line the neckline and back opening', 'Sleeves: line, slit and gather', 'Sleeves into armholes (3)', 'Side and underarm seams (2, 4)', 'Make the band (7)', 'Band onto the bodice (5, 6)', 'Try on, tassels, lace up (8)'];

export const fixes = [
  ['The neckline gapes', 'Take a 0.5 cm tuck at the shoulder seams, or pull the halter strings tighter.'],
  ['The dart point bubbles', 'Re-sew the last 2 cm closer to the fold and press over a rolled towel.'],
  ['The sleeve cap has pleats', 'Pull out the stitches, spread the gathers more evenly and sew with the sleeve on top.'],
  ['The band does not meet at the back', 'This is expected: the gap is laced closed. If it is more than 4 cm wider than the drawing, re-check the side seams.'],
  ['The cord will not turn', 'Sew the tube a little wider, trim the seam to 3 mm, and use a safety pin on a thread.'],
];


// The sewing order. Each step has a short title, plain instructions, an
// optional tip, and a diagram spec that the PDF builder draws.
export function steps(d) {
  const n = d.numbers, SA = n.SA;
  const c = (v) => `${Math.round(v * 10) / 10} cm`;
  return [
    { part: 'Prepare', title: 'Prepare the fabric', text: [
      'Wash and dry the cotton lining now. Cotton shrinks the first time, and it must shrink before you cut it.',
      'Do not wash the silk. Press it on the silk setting with a press cloth on top so the iron cannot leave shiny marks.',
      'Find the right side of each fabric. It is the side with the stronger colour and the shine.',
    ], tip: 'If you are not sure which side is right, mark the wrong side of every piece with a small chalk X as soon as you cut it.', diagram: { type: 'fabric' } },
    { part: 'Prepare', title: 'Check your size', text: [
      `This guide is drafted for size ${d.m.key}: bust ${c(d.m.bust)}, under-bust ${c(d.m.underBust)}, shoulder ${c(d.m.shoulder)}.`,
      'Measure yourself with the tape snug but not tight, as shown on the measurements page. If two sizes fit you, pick the one that matches your bust.',
      `Every side seam has ${c(SA.side)} of extra seam allowance, so you can let the blouse out or take it in at the try-on.`,
    ], diagram: { type: 'photo' } },
    { part: 'Cut', title: 'Fold the fabric', text: [
      'Fold the silk in half lengthways, right sides together, so the two finished edges (selvedges) lie exactly on top of each other.',
      'Smooth out every wrinkle. The fold must be straight, because the front and the waistband are cut on it.',
    ], diagram: { type: 'layout', fabric: 'main' } },
    { part: 'Cut', title: 'Draw the pieces with chalk', text: [
      'Follow the drafting pages: start at the top-left point of each piece, measure across and down with the ruler, and mark each point with a dot.',
      'Join the dots. Use the ruler for straight lines and draw curves freehand through the dots, like the diagrams.',
      'Then draw the cutting line outside it, using the seam allowance written on each edge.',
    ], tip: 'Draw lightly first. Once every line looks like the diagram, go over it firmly.', diagram: { type: 'pieces', show: ['front', 'back'] } },
    { part: 'Cut', title: 'Cut the main fabric', text: [
      'Pin inside the cutting lines so the two layers cannot shift, then cut on the cutting line with long, smooth strokes.',
      'Because the fabric is folded, you get 2 back panels and 2 sleeves at once, and the front and bands open out into one whole piece.',
      'Before you unpin, snip a 3 mm notch at every notch mark, and mark the darts, the bust point, the sleeve slit and the loop positions with chalk.',
    ], diagram: { type: 'cutout' } },
    { part: 'Cut', title: 'Cut the lining and interfacing', text: [
      'Lay the lining out the same way and cut the same pieces: front, 2 back panels, 2 sleeves, front band and 2 back bands.',
      'Cut interfacing for the front band and the back bands, then fuse it to the wrong side of the main band pieces with the iron.',
    ], diagram: { type: 'layout', fabric: 'lining' } },
    { part: 'Sew the bodice', title: 'Sew the front darts', text: [
      'On the wrong side of the main front, fold each dart so its two lines lie on top of each other, and pin.',
      'Sew from the wide end to the point, ending exactly at the point. Do not backstitch at the point: leave 10 cm of thread and tie a knot.',
      'Press the waist darts towards the centre and the side darts downwards. Repeat on the lining front.',
    ], tip: 'Sew the last 2 cm of each dart very close to the fold, so the point stays smooth and does not pucker.', diagram: { type: 'pieces', show: ['front'], darts: true } },
    { part: 'Sew the bodice', title: 'Sew the back darts', text: [
      'Sew the dart on each back panel in the same way, in the main fabric and in the lining. Press towards the opening.',
    ], diagram: { type: 'pieces', show: ['back'], darts: true } },
    { part: 'Sew the bodice', title: 'Make the cords', text: [
      `You need ${d.cords.map((k) => `${k.count} × ${k.name.toLowerCase()} (${k.length} cm)`).join(', ')}.`,
      'Easiest: buy 3 mm satin cord in a matching colour and cut it to these lengths. Seal the ends with a dab of clear nail polish.',
      'To make your own: fold a 3 cm bias strip in half lengthways, right sides together, sew 5 mm from the fold, then turn it right side out with a safety pin.',
    ], diagram: { type: 'cords' } },
    { part: 'Sew the bodice', title: 'Sew the gold border to the back opening', text: [
      `Lay the gold lace on the right side of each main back panel, ${c(SA.edge + 0.2)} in from the opening edge, so its inner edge will sit right at the finished edge.`,
      'Pin it all the way along the curve and topstitch both edges of the lace with matching gold thread.',
    ], diagram: { type: 'pieces', show: ['back'], highlight: { back: ['opening'] } } },
    { part: 'Sew the bodice', title: 'Join the shoulders', text: [
      `Place the main front and a main back panel right sides together, matching the shoulder edges. Sew with ${c(SA.shoulder)} seam allowance.`,
      'Repeat for the other shoulder, then do the same with the lining pieces. Press the seams open.',
    ], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['shoulder'], back: ['shoulder'] }, join: 1 } },
    { part: 'Sew the bodice', title: 'Baste the strings and loops in place', text: [
      'Pin a halter string at each top corner of the front neckline, on the right side, with the string lying down over the bodice so it is out of the way.',
      `Fold each 5 cm loop in half and pin ${d.loopsPerSide} loops along each back opening, at the loop marks, raw ends on the edge and the loops pointing inwards.`,
      'Machine baste them 5 mm from the edge so they cannot move.',
    ], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { back: ['opening'] }, loops: true, strings: true } },
    { part: 'Sew the bodice', title: 'Line the neckline and opening', text: [
      'Lay the lining bodice on the main bodice, right sides together. Pin along the whole inner edge: front neckline, over the straps, and down each back opening.',
      `Sew this edge in one go with ${c(SA.neck)} seam allowance. At the centre front V, stop with the needle down, lift the foot, turn the fabric, and carry on.`,
      'Trim the seam to 5 mm, snip the curves every 1 cm and snip into the V almost to the stitches. Turn right side out and press.',
    ], tip: 'Understitch: sew the seam allowance to the lining, 2 mm from the seam. This keeps the lining from rolling to the outside.', diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['neck'], back: ['opening'] } } },
    { part: 'Sew the bodice', title: 'Baste the layers together', text: [
      'Smooth the lining flat against the main fabric. Baste them together along the armholes, the side seams and the bottom edge, 5 mm from the edge.',
      'From now on, treat the main fabric and lining as one layer.',
    ], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['armhole', 'side', 'bottom'], back: ['armhole', 'side', 'bottom'] } } },
    { part: 'Sleeves', title: 'Line the sleeves and open the slit', text: [
      'Lay a lining sleeve on a main sleeve, right sides together. Sew along the hem.',
      `On the slit line (${c(d.slitLen)} long), sew a narrow V: start 4 mm to one side at the hem, go up to the top of the slit, turn, and come back down 4 mm on the other side.`,
      'Cut up the middle of the V, snip into the top point, turn the lining to the inside, and press. Baste the cap and underarm edges together.',
      'Repeat for the second sleeve, making it a mirror image so both slits face forwards.',
    ], diagram: { type: 'pieces', show: ['sleeve'], highlight: { sleeve: ['hem'] }, slit: true } },
    { part: 'Sleeves', title: 'Gather the sleeve caps', text: [
      'Set the machine to its longest stitch. Sew two rows between the two gather marks on the cap, 5 mm and 1 cm from the edge. Leave long threads at both ends.',
      'Pull the bobbin threads gently to gather the cap until it matches the armhole. Spread the gathers evenly, with most of them on top of the shoulder.',
    ], diagram: { type: 'gather' } },
    { part: 'Sleeves', title: 'Sew the sleeves into the armholes', text: [
      'Lay the bodice flat, right side up, with the side seams still open. Pin the sleeve cap to the armhole, right sides together, matching the top notch to the shoulder seam.',
      `Sew with ${c(SA.armhole)} seam allowance, sleeve side up so you can keep the gathers even. Zigzag the raw edges together.`,
    ], diagram: { type: 'pieces', show: ['front', 'sleeve'], highlight: { front: ['armhole'], sleeve: ['cap'] }, join: 3 } },
    { part: 'Sleeves', title: 'Sew the side and underarm seam', text: [
      'Fold the blouse at the shoulder, right sides together, so the front and back side seams and the sleeve underarm edges meet.',
      `Sew in one line from the sleeve hem, through the underarm, down to the bottom of the bodice, with ${c(SA.side)} at the bodice and ${c(SA.shoulder)} at the sleeve.`,
      'Do not trim the side seam yet. Try the blouse on first (step after next).',
    ], diagram: { type: 'pieces', show: ['front', 'back', 'sleeve'], highlight: { front: ['side'], back: ['side'], sleeve: ['underarmL', 'underarmR'] }, join: 2 } },
    { part: 'Waistband', title: 'Make the waistband', text: [
      'Sew the gold border along the top edge of the main front band and back bands, on the right side.',
      'Join the main front band to the two main back bands at the side seams. Lay a waist tie in each side seam, pointing inwards, so it gets caught in the seam. Do the same join with the lining bands, without ties.',
      'Lay main band and lining band right sides together. Sew the bottom edge and the two short ends at the back opening. Trim, snip into the V at the centre front, turn and press.',
    ], diagram: { type: 'pieces', show: ['frontBand', 'backBand'], highlight: { frontBand: ['bottom', 'side'], backBand: ['bottom', 'end', 'side'] }, join: 7 } },
    { part: 'Waistband', title: 'Attach the waistband', text: [
      'Pin the main band to the bottom of the bodice, right sides together: the V point to the centre front, the band side seams to the bodice side seams, the band ends to the back opening edges.',
      `Sew with ${c(SA.edge)} seam allowance, pivoting at the V point. Press the seam towards the band.`,
      'Fold the lining band edge under and slip-stitch it by hand over the seam on the inside, so no raw edges show.',
    ], diagram: { type: 'pieces', show: ['front', 'frontBand'], highlight: { front: ['bottom'], frontBand: ['top'] }, join: 5 } },
    { part: 'Finish', title: 'Try it on and adjust', text: [
      'Put the blouse on inside out and lace the back loosely with a ribbon. Pin out any extra width at the side seams, the same amount on both sides.',
      'Sew the new side line, then trim the side seams to 1.5 cm and zigzag the edges.',
    ], tip: 'A blouse with an open back should feel snug at the band. If it rides up, take in the band side seams by a few millimetres.', diagram: { type: 'photo', which: 'back' } },
    { part: 'Finish', title: 'Add the tassels and pearls', text: [
      'Hand-sew a bead tassel at the top of each sleeve slit, on the outside.',
      'Sew small pearls along the slit edges about 1.5 cm apart, and scatter small pearl flowers over the sleeves like the photo.',
      'Knot a small tassel onto each end of the halter strings and the lacing cord.',
    ], diagram: { type: 'photo', which: 'side' } },
    { part: 'Finish', title: 'Lace up the back', text: [
      'Start at the top pair of loops. Push the cord through both from the outside, even out the ends, then cross the ends and thread them through the next pair down.',
      'Keep crossing until you reach the bottom, then pull it snug and tie a bow. Tie the halter strings in a bow behind the neck.',
      'Wrap the waist ties around, cross them at the front under the V, and tie them at the back over the lacing.',
    ], diagram: { type: 'lacing' } },
    { part: 'Finish', title: 'Final press', text: [
      'Press from the inside with a press cloth, low heat, no steam on silk. Press the band and the neckline edges flat.',
      'Done. Your blouse is ready to wear with your saree.',
    ], diagram: { type: 'photo', which: 'front' } },
  ];
}
