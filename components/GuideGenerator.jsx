'use client';

import { useEffect, useRef, useState } from 'react';
import { SIZES, DEFAULT_SIZE } from '@/lib/guide/sizes';
import { TEMPLATES, DEFAULT_TEMPLATE, makeGuide } from '@/lib/guide/index';

const SLOTS = [
  { key: 'front', label: 'Front', required: true },
  { key: 'back', label: 'Back', required: true },
  { key: 'left', label: 'Left side', required: false },
  { key: 'right', label: 'Right side', required: false },
];
const SAMPLE = { front: '/samples/blouse-front.jpg', back: '/samples/blouse-back.jpg', right: '/samples/blouse-sleeve.jpg' };
const MATCH_LIMIT = 12; // dHash bits out of 64

export default function GuideGenerator() {
  const [files, setFiles] = useState({});      // key -> File
  const [previews, setPreviews] = useState({}); // key -> object URL
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [style, setStyle] = useState('auto');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Add a front and a back photo. Side photos are optional.');
  const [result, setResult] = useState(null);   // { url, name }
  const urls = useRef([]);

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const track = (u) => { urls.current.push(u); return u; };

  const setPhoto = (key, file) => {
    if (!file) return;
    setFiles((f) => ({ ...f, [key]: file }));
    setPreviews((p) => ({ ...p, [key]: track(URL.createObjectURL(file)) }));
    setResult(null);
  };
  const clearPhoto = (key) => {
    setFiles((f) => { const n = { ...f }; delete n[key]; return n; });
    setPreviews((p) => { const n = { ...p }; delete n[key]; return n; });
    setResult(null);
  };

  const useSample = async () => {
    setStatus('Loading the sample blouse photos…');
    const entries = await Promise.all(Object.entries(SAMPLE).map(async ([k, u]) => {
      const b = await fetch(u).then((r) => r.blob());
      return [k, new File([b], u.split('/').pop(), { type: 'image/jpeg' })];
    }));
    const f = {}, p = {};
    entries.forEach(([k, file]) => { f[k] = file; p[k] = track(URL.createObjectURL(file)); });
    setFiles(f); setPreviews(p); setResult(null);
    setStatus('Sample photos added. Press "Generate PDF".');
  };

  const ready = files.front && files.back;

  const generate = async () => {
    if (!ready) { setStatus('Front and back photos are both needed.'); return; }
    setBusy(true); setResult(null);
    try {
      setStatus('Reading your photos…');
      const photo = await import('@/lib/guide/photo');
      const read = {};
      for (const s of SLOTS) if (files[s.key]) read[s.key] = await photo.readPhoto(files[s.key]);

      setStatus('Recognising the garment…');
      let templateId = DEFAULT_TEMPLATE, match;
      if (style !== 'auto') {
        templateId = style;
        match = { status: 'chosen', note: `You chose the "${TEMPLATES[style].meta.name}" style. The pattern is drafted for it from the standard size chart.` };
      } else {
        let best = { d: 99, id: DEFAULT_TEMPLATE };
        const hashes = ['front', 'back'].map((k) => photo.dHash(read[k].canvas));
        Object.values(TEMPLATES).forEach((t) => t.meta.refHashes.forEach((r) => hashes.forEach((h) => {
          const d = photo.hamming(h, r); if (d < best.d) best = { d, id: t.meta.id };
        })));
        templateId = best.id;
        match = best.d <= MATCH_LIMIT
          ? { status: 'exact' }
          : { status: 'template', note: `StitchCraft could not recognise this exact garment yet, so this guide uses the closest style it knows: "${TEMPLATES[best.id].meta.name}". Compare the drawings with your photos before you cut.` };
      }
      const fabricRGB = photo.fabricColour(read.front.canvas);
      const swatch = photo.swatch(read.front.canvas, fabricRGB);

      setStatus(`Drafting the pattern for size ${size}…`);
      const guide = makeGuide(templateId, size);
      const [{ jsPDF }, { buildGuidePdf }, fonts] = await Promise.all([import('jspdf'), import('@/lib/guide/buildPdf'), photo.loadFonts()]);

      setStatus('Laying out the PDF…');
      const photos = {};
      Object.entries(read).forEach(([k, v]) => { photos[k] = { data: v.data, w: v.w, h: v.h }; });
      const doc = buildGuidePdf({ jsPDF, fonts, guide, photos, swatch, fabricRGB, match });
      const blob = doc.output('blob');
      const name = `stitchcraft-${guide.meta.id}-size-${size}.pdf`;
      setResult({ url: track(URL.createObjectURL(blob)), name, pages: doc.getNumberOfPages() });
      setStatus(match.status === 'exact'
        ? `Recognised: ${guide.meta.name}. Your ${doc.getNumberOfPages()}-page guide is ready.`
        : `Not recognised exactly, so the closest style was used: ${guide.meta.name}. Your guide is ready.`);
    } catch (e) {
      console.error(e);
      setStatus('Something went wrong while making the PDF. Try a different photo, or JPG instead of HEIC.');
    } finally { setBusy(false); }
  };

  return (
    <div className="gen">
      <span className="small-title">Upload your garment photos</span>
      <div className="slots">
        {SLOTS.map((s) => (
          <div key={s.key} className={'slot' + (previews[s.key] ? ' has' : '')}>
            <label htmlFor={`ph-${s.key}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {previews[s.key] ? <img src={previews[s.key]} alt={`${s.label} photo`} /> : <span className="ph" aria-hidden="true">+</span>}
              <span className="slot-label">{s.label}{s.required ? <b className="req"> *</b> : <small> optional</small>}</span>
            </label>
            <input type="file" id={`ph-${s.key}`} accept="image/*" hidden onChange={(e) => { setPhoto(s.key, e.target.files?.[0]); e.target.value = ''; }} />
            {previews[s.key] && <button className="x" aria-label={`Remove ${s.label} photo`} onClick={() => clearPhoto(s.key)}>×</button>}
          </div>
        ))}
      </div>
      <button className="linkish" onClick={useSample}>Try it with our sample blouse photos</button>
      <div className="gen-row">
        <div>
          <label className="small" htmlFor="gen-size">Size (standard chart)</label>
          <select id="gen-size" value={size} onChange={(e) => setSize(e.target.value)}>
            {SIZES.map((s) => <option key={s.key} value={s.key}>{s.label}: bust {s.bust} cm</option>)}
          </select>
        </div>
        <div>
          <label className="small" htmlFor="gen-style">Garment style</label>
          <select id="gen-style" value={style} onChange={(e) => setStyle(e.target.value)}>
            <option value="auto">Recognise from my photos</option>
            {Object.values(TEMPLATES).map((t) => <option key={t.meta.id} value={t.meta.id}>{t.meta.name}</option>)}
          </select>
        </div>
      </div>
      <div className="gen-actions">
        <button className="btn btn-spool" onClick={generate} disabled={!ready || busy} aria-disabled={!ready || busy}>
          {busy ? 'Making your PDF…' : 'Generate PDF'}
        </button>
        {result && <a className="btn btn-mat" href={result.url} download={result.name}>Download PDF ({result.pages} pages)</a>}
        {result && <a className="linkish" href={result.url} target="_blank" rel="noreferrer">Open in a new tab</a>}
      </div>
      <p className="gen-status" aria-live="polite">{status}</p>
      <p className="gen-note">Your photos stay on your device: the PDF is made in your browser.</p>
    </div>
  );
}
