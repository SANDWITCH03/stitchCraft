// What the generated PDF contains.
const PARTS = [
  ['Measurements', 'The standard size chart (XS to XXL) in cm and inches, your size highlighted, and how to measure each one.'],
  ['Fabric and notions', 'How many metres of main fabric, lining and interfacing to buy, plus cord, border, tassels and thread.'],
  ['Pattern pieces', 'Every piece drafted by measurement on a grid, with lettered points, seam allowances, darts, grainlines and notches.'],
  ['Cutting layout', 'Where each piece goes on the folded fabric, and a picture of every cut piece in your fabric colour.'],
  ['How it joins', 'A colour-coded map of which edge sews to which, and the order in short.'],
  ['Every step', 'Numbered beginner steps from pressing the fabric to lacing the back, each with a diagram and tips.'],
];

export default function PhotoToGuide() {
  return (
    <div className="p2g p2g-solo">
      <div className="card">
        <ol className="pdf-parts">
          {PARTS.map(([t, d], i) => (
            <li key={t}><span className="n">{i + 1}</span><div><h3>{t}</h3><p>{d}</p></div></li>
          ))}
        </ol>
      </div>
    </div>
  );
}
