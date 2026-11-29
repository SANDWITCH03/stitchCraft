// Templates for the starter projects (tote, cushion, skirt, shorts, apron,
// scrunchie). Same shape as blouse.js: meta, draft(m), steps(d), JOINS.
// Most pieces are rectangles; the shorts and apron have drafted curves.

import { pt, quad, edge, outline, length, r1 } from '../geometry.js';

const c = (v) => `${r1(v)} cm`;

// A rectangle piece w × h (finished, stitching-line size) with one seam allowance on every edge.
function rect(id, key, name, w, h, { sa = 1.5, fold = false, cut, fabric = ['main'], intro, count = 2 } = {}) {
  const E = [
    edge('top', sa, pt(0, 0), [pt(w, 0)]),
    edge('right', sa, pt(w, 0), [pt(w, h)]),
    edge('bottom', sa, pt(w, h), [pt(0, h)]),
    edge('left', fold ? 0 : sa, pt(0, h), [pt(0, 0)]),
  ];
  return {
    id, key, name, cut: cut || (fold ? 'Cut 1 on the fold' : `Cut ${count}`), count: fold ? 1 : count, fabric, edges: E,
    fold: fold ? 'left' : null, grain: [pt(w * 0.7, h * 0.2), pt(w * 0.7, h * 0.8)], label: pt(Math.min(2, w * 0.1), h * 0.35), intro,
    points: [['A', 'Top left', 0, 0], ['B', 'Top right', w, 0], ['C', 'Bottom right', w, h], ['D', 'Bottom left', 0, h]],
  };
}

const finish = (pieces) => { pieces.forEach((p) => { p.outline = outline(p.edges); }); return pieces; };

const COMMON_TOOLS = ['Measuring tape', 'Tailor\'s chalk or a washable fabric pen', 'Long ruler', 'Fabric scissors', 'Pins', 'Sewing machine', 'Iron'];

// ---------------------------------------------------------------------------
const tote = {
  meta: { id: 'tote', name: 'Canvas tote bag', short: 'Tote bag', sized: false, compact: 'tote', finished: '38 × 40 cm, 8 cm deep, 65 cm handles',
    description: 'A sturdy everyday tote with a boxed base, long shoulder handles and an inside pocket. All straight seams: the best first project.',
    difficulty: 'Beginner', time: 'About 1.5 hours', features: ['Boxed 8 cm base so it stands up', 'Long handles that go over the shoulder', 'Inside pocket for keys and phone', 'Folded top hem, no lining needed'],
    fabrics: { main: { name: 'Main fabric', kind: 'Medium-weight cotton canvas', width: 112 } }, refHashes: [] },
  draft() {
    const pieces = finish([
      rect('A', 'panel', 'Bag panel', 46, 47, { intro: 'Front and back are the same rectangle. The extra height is the top hem and the boxed base.' }),
      rect('B', 'handle', 'Handle', 10, 70, { sa: 0, intro: 'Folded in four lengthways to make a 2.5 cm wide strap, so no seam allowance is added.' }),
      rect('C', 'pocket', 'Inside pocket', 18, 17, { count: 1, intro: 'Hemmed at the top and pressed under on the other three sides.' }),
    ]);
    return { m: { key: 'One size', label: 'One size' }, pieces, numbers: { SA: { edge: 1.5 } },
      notions: [['Thread', '1 spool of strong polyester thread'], ['Optional', 'A strip of iron-on interfacing for the handles if the canvas is thin']], tools: COMMON_TOOLS };
  },
  steps: () => [
    { part: 'Cut', title: 'Cut the pieces', text: ['Fold the canvas, mark the rectangles from the drafting pages with chalk and a ruler, and cut: 2 bag panels, 2 handles and 1 pocket.'], diagram: { type: 'layout' } },
    { part: 'Sew', title: 'Make the handles', text: ['Press each handle in half lengthways, open it, fold both long edges to the middle crease and press again. Fold in half: you now have a 2.5 cm strap.', 'Topstitch 3 mm from both long edges.'], diagram: { type: 'pieces', show: ['handle'], highlight: { handle: ['left', 'right'] } } },
    { part: 'Sew', title: 'Sew on the pocket', text: ['Fold the top edge of the pocket under 1 cm twice and stitch. Press the other three edges under by 1.5 cm.', 'Pin the pocket to the right side of one panel, 10 cm below the top, centred. Stitch around the sides and bottom, backstitching at the top corners.'], diagram: { type: 'pieces', show: ['pocket', 'panel'], highlight: { pocket: ['left', 'right', 'bottom'] } } },
    { part: 'Sew', title: 'Sew the sides and bottom', text: ['Place the panels right sides together. Sew the two sides and the bottom with 1.5 cm seam allowance.', 'Zigzag the raw edges so they do not fray.'], diagram: { type: 'pieces', show: ['panel', 'panel'], highlight: { panel: ['left', 'right', 'bottom'] }, join: 1 } },
    { part: 'Sew', title: 'Box the corners', text: ['At each bottom corner, pull the side seam and the bottom seam on top of each other to make a triangle.', 'Draw a line across the triangle where it is 8 cm wide and sew on it. Trim 1 cm away from the stitches.'], tip: 'Boxed corners make the bag stand up on its own.', diagram: { type: 'pieces', show: ['panel'], highlight: { panel: ['bottom'] } } },
    { part: 'Finish', title: 'Hem the top and add the handles', text: ['Fold the top edge 1 cm to the inside, then 3 cm more, and press.', 'Tuck the handle ends under the hem, 9 cm in from each side seam, without twisting them. Stitch the hem close to its fold.', 'Flip the handles up and stitch a box with an X through the hem at each handle end.'], diagram: { type: 'pieces', show: ['panel', 'handle'], highlight: { panel: ['top'] }, join: 2 } },
    { part: 'Finish', title: 'Press', text: ['Turn the bag right side out, push the corners out and press. Done.'], diagram: { type: 'overview' } },
  ],
  JOINS: [{ n: 1, edges: [['panel', 'left'], ['panel', 'right'], ['panel', 'bottom']], text: 'Panel to panel: sides and bottom' }, { n: 2, edges: [['handle', 'bottom'], ['panel', 'top']], text: 'Handle ends inside the top hem' }],
  fixes: [['The bag leans', 'Box both corners the same width and press the side seams open.'], ['Handles twist', 'Mark the inside of each handle with chalk before you pin it into the hem.']],
};

// ---------------------------------------------------------------------------
const pillow = {
  meta: { id: 'pillow', name: 'Envelope cushion cover', short: 'Cushion cover', sized: false, finished: 'Fits a 45 × 45 cm cushion',
    description: 'A cushion cover with an overlapping envelope back: no zip or buttons. The cushion slides in through the overlap.',
    difficulty: 'Beginner', time: 'About 1 hour', features: ['No zip, no buttons', 'Envelope opening with a 10 cm overlap', 'Fits a standard 45 cm cushion'],
    fabrics: { main: { name: 'Main fabric', kind: 'Linen or cotton, medium weight', width: 140 } }, refHashes: [] },
  draft() {
    const pieces = finish([
      rect('A', 'front', 'Cushion front', 45, 45, { count: 1, intro: 'A square the size of the cushion. The cushion pad fills it out snugly.' }),
      rect('B', 'back', 'Envelope back', 45, 30, { intro: 'Two back pieces that overlap by 10 cm in the middle. One long edge of each gets a double hem.' }),
    ]);
    pieces[1].edges[0].sa = 4; // hem allowance on the overlap edge
    pieces[1].outline = outline(pieces[1].edges);
    return { m: { key: 'One size', label: 'One size' }, pieces, numbers: { SA: { edge: 1.5 } }, notions: [['Thread', '1 spool to match'], ['Cushion pad', '45 × 45 cm']], tools: COMMON_TOOLS };
  },
  steps: () => [
    { part: 'Cut', title: 'Cut the pieces', text: ['Cut 1 front square and 2 back pieces, keeping a pattern (if your fabric has one) the right way up on all three.'], diagram: { type: 'layout' } },
    { part: 'Sew', title: 'Hem the overlap edges', text: ['On each back piece, fold the long top edge under 2 cm, then 2 cm again. Press and stitch close to the inner fold.'], diagram: { type: 'pieces', show: ['back'], highlight: { back: ['top'] } } },
    { part: 'Sew', title: 'Layer the pieces', text: ['Lay the front right side up. Lay one back piece on top, right side down, raw edges level with the top. Lay the other back piece right side down, level with the bottom. The hemmed edges overlap in the middle.', 'Pin all the way round.'], diagram: { type: 'pieces', show: ['front', 'back', 'back'], highlight: { front: ['top', 'right', 'bottom', 'left'] }, join: 1 } },
    { part: 'Sew', title: 'Sew round the edge', text: ['Sew all four sides with 1.5 cm seam allowance, pivoting at the corners. Sew over the overlap twice to strengthen it.', 'Snip the corners off diagonally, 3 mm from the stitches, and zigzag the edges.'], diagram: { type: 'pieces', show: ['front'], highlight: { front: ['top', 'right', 'bottom', 'left'] } } },
    { part: 'Finish', title: 'Turn and press', text: ['Turn right side out through the envelope opening, push out the corners with a pencil, press, and slip the cushion in.'], diagram: { type: 'overview' } },
  ],
  JOINS: [{ n: 1, edges: [['front', 'top'], ['front', 'right'], ['front', 'bottom'], ['front', 'left'], ['back', 'right'], ['back', 'bottom'], ['back', 'left']], text: 'Front to the two overlapping backs, all round' }],
  fixes: [['The cover gapes at the back', 'Make the overlap bigger: cut the back pieces 3 cm taller.'], ['Corners look round', 'Trim them closer and push them out from the inside with a chopstick.']],
};

// ---------------------------------------------------------------------------
const skirt = {
  meta: { id: 'skirt', name: 'Gathered skirt with elastic waist', short: 'Gathered skirt', sized: true, measures: ['waist', 'hip', 'waistToKnee'],
    description: 'A knee-length skirt with soft gathers and a pull-on elastic waist. Two rectangles and a casing: no zip, no pattern curves.',
    difficulty: 'Beginner', time: 'About 2.5 hours', features: ['Pull-on elastic waist', 'Knee length', 'Side seams only', 'Deep hem'],
    fabrics: { main: { name: 'Main fabric', kind: 'Cotton gingham, lawn or poplin', width: 112 } }, refHashes: [] },
  draft(m) {
    const w = r1(m.hip * 0.8), h = r1(m.waistToKnee - 1);
    const p = rect('A', 'panel', 'Skirt panel', w, h, { intro: `Front and back are the same. Each is ${c(w)} wide so the skirt gathers to about 1.6 times your hip.` });
    p.edges[0].sa = 3.5; p.edges[2].sa = 4;
    const pieces = finish([p]);
    const elastic = r1(m.waist - 6);
    return { m, pieces, numbers: { SA: { edge: 1.5 } }, elastic,
      notions: [['Elastic', `${c(elastic + 2)} of 2.5 cm wide waistband elastic (your waist minus 6 cm, plus 2 cm to overlap)`], ['Thread', '1 spool to match'], ['Safety pin', 'A large one, to thread the elastic']], tools: COMMON_TOOLS };
  },
  steps: (d) => [
    { part: 'Cut', title: 'Cut two panels', text: ['Wash and press the fabric first: cotton shrinks.', 'Cut two skirt panels. The top has 3.5 cm for the elastic casing and the bottom 4 cm for the hem.'], diagram: { type: 'layout' } },
    { part: 'Sew', title: 'Sew the side seams', text: ['Place the panels right sides together and sew both sides with 1.5 cm seam allowance.', 'Zigzag the edges and press the seams towards the back.'], diagram: { type: 'pieces', show: ['panel', 'panel'], highlight: { panel: ['left', 'right'] }, join: 1 } },
    { part: 'Sew', title: 'Make the waist casing', text: ['Fold the top edge 0.5 cm to the inside and press, then fold 3 cm more and press.', 'Stitch close to the lower fold all the way round, leaving a 5 cm gap at a side seam.'], diagram: { type: 'pieces', show: ['panel'], highlight: { panel: ['top'] } } },
    { part: 'Sew', title: 'Thread the elastic', text: [`Cut the elastic to ${c(d.elastic + 2)}. Pin a safety pin to one end and push it through the casing, holding the other end outside.`, 'Overlap the ends by 2 cm and zigzag them together firmly. Stitch the gap closed, stretching the elastic as you go.', 'Spread the gathers evenly.'], diagram: { type: 'pieces', show: ['panel'], highlight: { panel: ['top'] } } },
    { part: 'Finish', title: 'Hem the skirt', text: ['Try it on and check the length. Fold the bottom edge 1 cm to the inside, then 3 cm, press and stitch.'], diagram: { type: 'pieces', show: ['panel'], highlight: { panel: ['bottom'] } } },
    { part: 'Finish', title: 'Press', text: ['Press the hem and the side seams. Done.'], diagram: { type: 'overview' } },
  ],
  JOINS: [{ n: 1, edges: [['panel', 'left'], ['panel', 'right']], text: 'Front panel to back panel at both sides' }],
  fixes: [['The waist twists', 'Stitch through the casing at each side seam so the elastic cannot roll.'], ['The hem is uneven', 'Measure up from the floor while wearing it and re-mark the hem line.']],
};

// ---------------------------------------------------------------------------
const shorts = {
  meta: { id: 'shorts', name: 'Pull-on shorts', short: 'Shorts', sized: true, measures: ['waist', 'hip', 'crotchDepth', 'shortsLength', 'thigh'],
    description: 'Relaxed pull-on shorts with an elastic waist and a turned-up hem. Two pattern pieces, cut twice each.',
    difficulty: 'Improver', time: 'About 3 hours', features: ['Elastic waist, no fly or zip', 'Relaxed fit through the hip', 'Mid-thigh length', 'Front and back drafted separately for a good seat'],
    fabrics: { main: { name: 'Main fabric', kind: 'Light denim, twill or linen', width: 140 } }, refHashes: [] },
  draft(m) {
    const qh = m.hip / 4 + 1.5, rise = m.crotchDepth + 1.5, L = m.shortsLength;
    const mk = (id, key, name, ext, cbRaise, intro) => {
      const P = { W0: pt(ext, -cbRaise), WS: pt(ext + qh, 0), H: pt(ext + qh + 1, L), I: null, C: pt(0, rise), F: pt(ext, rise - 6) };
      P.I = pt(ext * 0.4, L);
      const E = [
        edge('waist', 3.5, P.W0, [P.WS]),
        edge('side', 1.5, P.WS, [...quad(P.WS, pt(ext + qh + 1.2, rise * 0.55), pt(ext + qh + 1, rise), 8), P.H]),
        edge('hem', 3, P.H, [P.I]),
        edge('inseam', 1.5, P.I, [P.C]),
        edge('crotch', 1, P.C, [...quad(P.C, pt(ext, rise), P.F, 10), P.W0]),
      ];
      return { id, key, name, cut: 'Cut 2 (a left and a right)', count: 2, fabric: ['main'], edges: E, grain: [pt(ext + qh * 0.45, 4), pt(ext + qh * 0.45, L - 4)], label: pt(ext + 2, rise + 3), intro,
        points: [['A', 'Centre waist', P.W0.x, P.W0.y], ['B', 'Side waist', P.WS.x, P.WS.y], ['C', 'Side hem', P.H.x, P.H.y], ['D', 'Inside leg hem', P.I.x, P.I.y], ['E', 'Crotch point', P.C.x, P.C.y], ['F', 'End of crotch curve', P.F.x, P.F.y]] };
    };
    const pieces = finish([
      mk('A', 'front', 'Front', m.hip / 16 + 1, 0, 'The left edge is the crotch: a short curve at the front. Measure from the crotch point line on the left.'),
      mk('B', 'back', 'Back', m.hip / 8 + 1.5, 2.5, 'The back has a longer crotch curve and is 2.5 cm higher at the centre, which gives room to sit down.'),
    ]);
    const elastic = r1(m.waist - 5);
    return { m, pieces, numbers: { SA: { edge: 1.5 } }, elastic,
      notions: [['Elastic', `${c(elastic + 2)} of 3 cm wide waistband elastic`], ['Thread', '1 spool of strong thread to match'], ['Safety pin', 'A large one']], tools: COMMON_TOOLS };
  },
  steps: (d) => [
    { part: 'Cut', title: 'Cut the pieces', text: ['Fold the fabric right sides together and cut 2 fronts and 2 backs at once, so you get a left and a right of each.', 'Mark the back pieces with a chalk X so you do not mix them up: the back crotch curve is the longer one.'], diagram: { type: 'layout' } },
    { part: 'Sew', title: 'Sew the side seams', text: ['Pin a front to a back at the side seam, right sides together, and sew with 1.5 cm. Repeat for the other leg. Zigzag and press.'], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['side'], back: ['side'] }, join: 1 } },
    { part: 'Sew', title: 'Sew the inside leg seams', text: ['Fold each leg so the inside leg edges meet, and sew from hem to crotch. You now have two tubes.'], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['inseam'], back: ['inseam'] }, join: 2 } },
    { part: 'Sew', title: 'Join the legs at the crotch', text: ['Turn one leg right side out and slide it inside the other, so right sides face. Match the inside leg seams.', 'Sew the whole crotch curve from the back waist to the front waist with 1 cm, then sew again 3 mm away to strengthen it.', 'Snip the curve and zigzag.'], tip: 'This is the seam that takes the most strain. Use a slightly shorter stitch here.', diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['crotch'], back: ['crotch'] }, join: 3 } },
    { part: 'Sew', title: 'Waist casing and elastic', text: ['Fold the waist 0.5 cm in, then 3 cm more, press, and stitch close to the lower fold, leaving a 5 cm gap.', `Thread ${c(d.elastic + 2)} of elastic through with a safety pin, overlap the ends 2 cm, zigzag, and close the gap.`], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['waist'], back: ['waist'] } } },
    { part: 'Finish', title: 'Hem the legs', text: ['Fold each leg hem 1 cm then 2 cm to the inside, press and stitch. Turn the hems up once more on the outside for a cuff if you like.'], diagram: { type: 'pieces', show: ['front', 'back'], highlight: { front: ['hem'], back: ['hem'] } } },
  ],
  JOINS: [
    { n: 1, edges: [['front', 'side'], ['back', 'side']], text: 'Front side seam to back side seam' },
    { n: 2, edges: [['front', 'inseam'], ['back', 'inseam']], text: 'Inside leg seams' },
    { n: 3, edges: [['front', 'crotch'], ['back', 'crotch']], text: 'Crotch curve, joining the two legs' },
  ],
  fixes: [['Too tight at the seat', 'Let out the back crotch seam by 0.5 cm at the curve.'], ['The waist folds over', 'Use a firmer, non-roll elastic.']],
};

// ---------------------------------------------------------------------------
const apron = {
  meta: { id: 'apron', name: 'Linen kitchen apron', short: 'Apron', sized: false, finished: 'Fits most adults: 85 cm long, 70 cm wide, adjustable neck strap',
    description: 'A full-length bib apron with a big front pocket, a neck strap and long waist ties.',
    difficulty: 'Beginner', time: 'About 1.5 hours', features: ['Curved sides from bib to waist', 'Large two-part front pocket', 'Neck strap and long waist ties', 'Double-hemmed edges, no lining'],
    fabrics: { main: { name: 'Main fabric', kind: 'Linen or cotton drill', width: 140 } }, refHashes: [] },
  draft() {
    const B = { T: pt(13, 0), A: pt(35, 26), H: pt(35, 85), C: pt(0, 85), O: pt(0, 0) };
    const body = { id: 'A', key: 'body', name: 'Apron body', cut: 'Cut 1 on the fold', count: 1, fabric: ['main'], fold: 'fold',
      edges: [
        edge('top', 2, B.O, [B.T]),
        edge('curve', 2, B.T, quad(B.T, pt(14, 24), B.A, 14)),
        edge('side', 2, B.A, [B.H]),
        edge('hem', 2, B.H, [B.C]),
        edge('fold', 0, B.C, [B.O]),
      ], grain: [pt(22, 35), pt(22, 70)], label: pt(4, 40), intro: 'The left edge is the fold. The curve from the bib to the waist is drawn freehand through the points.',
      points: [['A', 'Centre top of the bib', 0, 0], ['B', 'Bib corner', 13, 0], ['C', 'Waist corner (end of the curve)', 35, 26], ['D', 'Side hem', 35, 85], ['E', 'Centre hem', 0, 85]] };
    const pieces = finish([
      body,
      rect('B', 'pocket', 'Front pocket', 40, 22, { count: 1, intro: 'Stitched down the middle to make two pockets.' }),
      rect('C', 'strap', 'Neck strap', 6, 62, { count: 1, sa: 0, intro: 'Folded in four to a 1.5 cm strap.' }),
      rect('D', 'tie', 'Waist tie', 8, 85, { count: 2, sa: 0, intro: 'Folded in four to a 2 cm tie.' }),
    ]);
    return { m: { key: 'One size', label: 'One size' }, pieces, numbers: { SA: { edge: 2 } }, notions: [['Thread', '1 spool to match']], tools: COMMON_TOOLS };
  },
  steps: () => [
    { part: 'Cut', title: 'Cut the pieces', text: ['Fold the linen and cut the body on the fold, then the pocket, the neck strap and 2 waist ties.'], diagram: { type: 'layout' } },
    { part: 'Sew', title: 'Make the strap and ties', text: ['Press each strip in half lengthways, open it, fold the long edges to the middle and fold again. Fold one end of each tie in 1 cm first.', 'Topstitch close to both long edges.'], diagram: { type: 'pieces', show: ['strap', 'tie'], highlight: { strap: ['left', 'right'], tie: ['left', 'right'] } } },
    { part: 'Sew', title: 'Hem the curves and sides', text: ['Fold the curved edges 1 cm, then 1 cm again, and stitch. Snip the fold a little on the curve so it lies flat. Then hem the straight sides the same way.'], diagram: { type: 'pieces', show: ['body'], highlight: { body: ['curve', 'side'] } } },
    { part: 'Sew', title: 'Add the pocket', text: ['Hem the pocket top, press the other edges under 1.5 cm, and pin it 22 cm below the waist corners, centred.', 'Stitch the sides and bottom, then stitch a line down the middle to make two pockets.'], diagram: { type: 'pieces', show: ['pocket', 'body'], highlight: { pocket: ['left', 'right', 'bottom'] } } },
    { part: 'Finish', title: 'Top hem, strap and ties', text: ['Tuck the strap ends under the bib top hem at the corners and stitch the hem. Try it on before you stitch the second end.', 'Tuck the raw end of each tie under the side hem at the waist corner and stitch a box with an X.', 'Hem the bottom edge.'], diagram: { type: 'pieces', show: ['body', 'strap', 'tie'], highlight: { body: ['top', 'hem'] }, join: 1 } },
  ],
  JOINS: [{ n: 1, edges: [['strap', 'top'], ['body', 'top']], text: 'Strap ends under the bib top' }, { n: 2, edges: [['tie', 'top'], ['body', 'side']], text: 'Ties at the waist corners' }],
  fixes: [['The curve puckers', 'Snip the fold every 2 cm before you stitch the hem.'], ['The bib sits too low', 'Shorten the neck strap.']],
};

// ---------------------------------------------------------------------------
const scrunchie = {
  meta: { id: 'scrunchie', name: 'Silk scrunchie', short: 'Scrunchie', sized: false, finished: '50 cm tube gathered on 20 cm of elastic',
    description: 'A soft hair scrunchie made from one strip of fabric and a piece of elastic. A 30 minute project and a good use for leftover silk.',
    difficulty: 'Beginner', time: 'About 30 minutes', features: ['One strip of fabric', 'Hidden seam', 'Uses scraps'],
    fabrics: { main: { name: 'Main fabric', kind: 'Silk, satin or cotton scraps', width: 112 } }, refHashes: [] },
  draft() {
    const pieces = finish([rect('A', 'tube', 'Scrunchie strip', 50, 10, { count: 1, sa: 1, intro: 'Folded in half lengthways to make a tube.' })]);
    return { m: { key: 'One size', label: 'One size' }, pieces, numbers: { SA: { edge: 1 } }, notions: [['Elastic', '20 cm of 6 mm wide elastic'], ['Thread', 'Matching thread'], ['Safety pin', 'A small one']], tools: COMMON_TOOLS };
  },
  steps: () => [
    { part: 'Cut', title: 'Cut the strip', text: ['Cut one strip 52 × 12 cm, with the long side along the selvedge.'], diagram: { type: 'layout' } },
    { part: 'Sew', title: 'Sew the tube', text: ['Fold the strip in half lengthways, right sides together, and sew the long edge with 1 cm. Turn it right side out with a safety pin.'], diagram: { type: 'pieces', show: ['tube'], highlight: { tube: ['top', 'bottom'] }, join: 1 } },
    { part: 'Sew', title: 'Add the elastic', text: ['Thread 20 cm of elastic through the tube with a safety pin. Overlap the elastic ends 1 cm and zigzag them together.'], diagram: { type: 'pieces', show: ['tube'] } },
    { part: 'Finish', title: 'Close the ring', text: ['Tuck one raw end of the tube 1 cm inside the other and slip-stitch round by hand.'], diagram: { type: 'pieces', show: ['tube'], highlight: { tube: ['left', 'right'] } } },
  ],
  JOINS: [{ n: 1, edges: [['tube', 'top'], ['tube', 'bottom']], text: 'Long edges into a tube' }],
  fixes: [['It is hard to turn', 'Attach the safety pin to one end layer only, then work it through.']],
};

export const PROJECT_TEMPLATES = { tote, pillow, skirt, shorts, apron, scrunchie };
void length;
