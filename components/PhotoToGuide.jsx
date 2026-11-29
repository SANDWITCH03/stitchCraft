// What the generated PDF contains, with a sample made from the blouse photos.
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
    <div className="p2g">
      <div className="card">
        <ol className="pdf-parts">
          {PARTS.map(([t, d], i) => (
            <li key={t}><span className="n">{i + 1}</span><div><h3>{t}</h3><p>{d}</p></div></li>
          ))}
        </ol>
      </div>
      <div className="card sample">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/samples/blouse-front.jpg" alt="Sample: magenta silk blouse with a sweetheart neckline and puff sleeves" />
        <div>
          <span className="eyebrow">Sample guide</span>
          <h3 style={{ marginTop: 8 }}>Sweetheart halter blouse with lace-up back</h3>
          <p>Made from the front, back and sleeve photos of this blouse, size M.</p>
          <a className="btn btn-mat" href="/samples/sample-guide-M.pdf" download>Download the sample PDF</a>
        </div>
        <p className="proto">Today StitchCraft recognises one style: this blouse. Other photos get the closest style it knows, and the PDF says so. More styles are being added.</p>
      </div>
    </div>
  );
}
