'use client';

import { useEffect, useRef, useState } from 'react';
import { SIZES, DEFAULT_SIZE } from '@/lib/guide/sizes';
import { TEMPLATES, BLOUSE_ID, GOWN_ID, makeGuide, templateFromText } from '@/lib/guide/index';
import { PROJECTS } from '@/lib/projects';
import { currentUser, loginUrl, signupUrl, savePending, loadPending, clearPending, hasPending } from '@/lib/authClient';

const SLOTS = [
  { key: 'front', label: 'Front', required: true },
  { key: 'back', label: 'Back', required: true },
  { key: 'left', label: 'Left side', required: false },
  { key: 'right', label: 'Right side', required: false },
];
const SAMPLES = {
  blouse: { label: 'blouse', photos: { front: '/samples/blouse-front.jpg', back: '/samples/blouse-back.jpg', right: '/samples/blouse-sleeve.jpg' } },
  gown: { label: 'gown', photos: { front: '/samples/gown-front.jpg', back: '/samples/gown-back.jpg', left: '/samples/gown-bodice.jpg', right: '/samples/gown-bow.jpg' } },
};
const MATCH_LIMIT = 12; // dHash bits out of 64
const CHIPS = [
  ['Saree blouse', 'A sweetheart neck saree blouse with puff sleeves and a lace-up back'],
  ['Evening gown', 'A floor-length pleated gown with a wrap bodice, cap sleeves and a belt with a bow'],
  ['Gingham skirt', 'A gathered gingham skirt with an elastic waist'],
  ['Envelope cushion', 'An envelope cushion cover, 45 × 45 cm'],
  ['Denim shorts', 'Pull-on denim shorts'],
  ['Linen apron', 'A linen kitchen apron with a pocket'],
];
// Starter projects in the picker, plus the blouse and the gown.
const PICKS = [[BLOUSE_ID, TEMPLATES[BLOUSE_ID].meta.name], [GOWN_ID, TEMPLATES[GOWN_ID].meta.name], ...Object.keys(PROJECTS).filter((k) => TEMPLATES[k]).map((k) => [k, PROJECTS[k].name])];
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const BLOUSE_RGB = [156, 23, 71];

export default function GuideGenerator() {
  const [tab, setTab] = useState('photo');
  const [text, setText] = useState('');
  const [pick, setPick] = useState(BLOUSE_ID);
  const [files, setFiles] = useState({});      // key -> File
  const [previews, setPreviews] = useState({}); // key -> object URL
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [style, setStyle] = useState('auto');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Add a front and a back photo. Side photos are optional.');
  const [result, setResult] = useState(null);   // { url, name, pages, blob }
  const [gate, setGate] = useState(false);       // show "log in to download"
  const urls = useRef([]);
  const dlRef = useRef(null);

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const track = (u) => { urls.current.push(u); return u; };

  // Back from logging in: hand over the PDF that was waiting, and download it.
  useEffect(() => {
    const back = new URLSearchParams(location.search).get('pdf') === 'ready';
    if (!back && !hasPending()) return;
    (async () => {
      const p = await loadPending();
      if (back) history.replaceState(null, '', location.pathname + location.hash);
      if (!p?.blob) {
        clearPending();
        if (back) setStatus('Your PDF could not be kept while you logged in. Press "Generate PDF" again to make it.');
        return;
      }
      const url = track(URL.createObjectURL(p.blob));
      setResult({ ...p, url });
      document.getElementById('studio')?.scrollIntoView({ block: 'start' });
      if (currentUser()) {
        const a = dlRef.current; a.href = url; a.download = p.name; a.click();
        clearPending();
        setStatus(`Welcome back. Your ${p.pages}-page PDF is downloading. If it does not start, press "Download PDF".`);
      } else { setGate(true); setStatus('Your PDF is ready. Log in or sign up to download it.'); }
    })();
  }, []);

  const setPhoto = (key, file) => {
    if (!file) return;
    setFiles((f) => ({ ...f, [key]: file }));
    setPreviews((p) => ({ ...p, [key]: track(URL.createObjectURL(file)) }));
    setResult(null); setGate(false);
  };
  const clearPhoto = (key) => {
    setFiles((f) => { const n = { ...f }; delete n[key]; return n; });
    setPreviews((p) => { const n = { ...p }; delete n[key]; return n; });
    setResult(null); setGate(false);
  };

  const useSample = async (which) => {
    setStatus(`Loading the sample ${SAMPLES[which].label} photos…`);
    const entries = await Promise.all(Object.entries(SAMPLES[which].photos).map(async ([k, u]) => {
      const b = await fetch(u).then((r) => r.blob());
      return [k, new File([b], u.split('/').pop(), { type: 'image/jpeg' })];
    }));
    const f = {}, p = {};
    entries.forEach(([k, file]) => { f[k] = file; p[k] = track(URL.createObjectURL(file)); });
    setFiles(f); setPreviews(p); setResult(null); setGate(false);
    setStatus('Sample photos added. Press "Generate PDF".');
  };

  const ready = tab === 'photo' ? !!(files.front && files.back) : tab === 'describe' ? text.trim().length > 2 : !!pick;
  const sized = (id) => TEMPLATES[id]?.meta.sized !== false;

  const generate = async () => {
    if (!ready) { setStatus(tab === 'photo' ? 'Front and back photos are both needed.' : 'Tell us what you want to sew first.'); return; }
    setBusy(true); setResult(null); setGate(false);
    try {
      let templateId, match, photos = {}, swatch = null, fabricRGB;
      if (tab === 'photo') {
        setStatus('Reading your photos…');
        const photo = await import('@/lib/guide/photo');
        const read = {};
        for (const s of SLOTS) if (files[s.key]) read[s.key] = await photo.readPhoto(files[s.key]);
        setStatus('Recognising the garment…');
        if (style !== 'auto') {
          templateId = style;
          match = { status: 'chosen', note: `You chose "${TEMPLATES[style].meta.name}". The pattern is drafted for it${sized(style) ? ' from the standard size chart' : ''}.` };
        } else {
          let best = { d: 99, id: BLOUSE_ID };
          const hashes = ['front', 'back'].map((k) => photo.dHash(read[k].canvas));
          Object.values(TEMPLATES).forEach((t) => (t.meta.refHashes || []).forEach((r) => hashes.forEach((h) => {
            const d = photo.hamming(h, r); if (d < best.d) best = { d, id: t.meta.id };
          })));
          templateId = best.id;
          match = best.d <= MATCH_LIMIT
            ? { status: 'exact' }
            : { status: 'template', note: `StitchCraft could not recognise this exact garment yet, so this guide uses the closest style it knows: "${TEMPLATES[best.id].meta.name}". Compare the drawings with your photos before you cut.` };
        }
        fabricRGB = photo.fabricColour(read.front.canvas);
        swatch = photo.swatch(read.front.canvas, fabricRGB);
        Object.entries(read).forEach(([k, v]) => { photos[k] = { data: v.data, w: v.w, h: v.h }; });
      } else if (tab === 'describe') {
        const found = templateFromText(text);
        templateId = found || 'tote';
        match = found
          ? { status: 'described', note: `Made from your description: "${text.trim().slice(0, 140)}". The closest project StitchCraft knows is the ${TEMPLATES[templateId].meta.name.toLowerCase()}.` }
          : { status: 'template', note: `StitchCraft did not recognise "${text.trim().slice(0, 100)}" yet, so this guide is for the closest beginner project, a ${TEMPLATES[templateId].meta.name.toLowerCase()}. Try words like blouse, gown, skirt, shorts, cushion, apron or tote.` };
      } else {
        templateId = pick;
        match = { status: 'project' };
      }
      if (!fabricRGB) fabricRGB = templateId === BLOUSE_ID ? BLOUSE_RGB : TEMPLATES[templateId]?.meta.color || hexToRgb(PROJECTS[templateId]?.color || '#7a1f2b');

      const t = TEMPLATES[templateId];
      setStatus(sized(templateId) ? `Drafting the ${t.meta.short.toLowerCase()} for size ${size}…` : `Drafting the ${t.meta.short.toLowerCase()}…`);
      const guide = makeGuide(templateId, size);
      const [{ jsPDF }, { buildGuidePdf }, { loadFonts }] = await Promise.all([import('jspdf'), import('@/lib/guide/buildPdf'), import('@/lib/guide/photo')]);
      const fonts = await loadFonts();
      setStatus('Laying out the PDF…');
      const doc = buildGuidePdf({ jsPDF, fonts, guide, photos, swatch, fabricRGB, match });
      const blob = doc.output('blob');
      const name = `stitchcraft-${t.meta.id}${sized(templateId) ? '-size-' + size : ''}.pdf`;
      setResult({ url: track(URL.createObjectURL(blob)), name, pages: doc.getNumberOfPages(), blob, title: t.meta.name });
      const lead = match.status === 'exact' ? `Recognised: ${t.meta.name}.`
        : match.status === 'template' ? `Closest match used: ${t.meta.name}.` : `${t.meta.name}.`;
      setStatus(`${lead} Your ${doc.getNumberOfPages()}-page guide is ready.`);
    } catch (e) {
      console.error(e);
      setStatus('Something went wrong while making the PDF. Try a different photo, or JPG instead of HEIC.');
    } finally { setBusy(false); }
  };

  // Only logged-in visitors may download. Others keep the PDF waiting while they log in.
  const download = async () => {
    if (!result) return;
    if (currentUser()) {
      const a = dlRef.current; a.href = result.url; a.download = result.name; a.click();
      clearPending();
      return;
    }
    const kept = await savePending({ blob: result.blob, name: result.name, pages: result.pages, title: result.title });
    if (!kept) console.warn('StitchCraft: could not keep the PDF while logging in');
    setGate(true);
    setStatus('Log in or sign up to download your PDF. It will be waiting for you when you come back.');
  };

  const tabBtn = (id, label) => (
    <button role="tab" id={`gtab-${id}`} aria-selected={tab === id} aria-controls={`gpanel-${id}`}
      onClick={() => { setTab(id); setResult(null); setGate(false); setStatus(id === 'photo' ? 'Add a front and a back photo. Side photos are optional.' : id === 'describe' ? 'Describe what you want to sew.' : 'Choose a project.'); }}>{label}</button>
  );
  const templateForSize = tab === 'project' ? pick : tab === 'describe' ? (templateFromText(text) || 'tote') : (style === 'auto' ? BLOUSE_ID : style);

  return (
    <div className="gen">
      <div className="tabs" role="tablist" aria-label="How to start">
        {tabBtn('describe', 'Describe it')}
        {tabBtn('photo', 'Upload photos')}
        {tabBtn('project', 'Pick a project')}
      </div>

      <div role="tabpanel" id="gpanel-describe" aria-labelledby="gtab-describe" hidden={tab !== 'describe'}>
        <label className="small" htmlFor="gen-text">What do you want to sew?</label>
        <textarea id="gen-text" value={text} placeholder="For example: a gathered skirt with an elastic waist" onChange={(e) => { setText(e.target.value); setResult(null); setGate(false); }} />
        <div className="chips">
          {CHIPS.map(([label, fill]) => <button key={label} className="chip" onClick={() => { setText(fill); setResult(null); setGate(false); }}>{label}</button>)}
        </div>
      </div>

      <div role="tabpanel" id="gpanel-photo" aria-labelledby="gtab-photo" hidden={tab !== 'photo'}>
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
        <p className="small">Try it with our sample photos: <button className="linkish" onClick={() => useSample('blouse')}>saree blouse</button> or <button className="linkish" onClick={() => useSample('gown')}>evening gown</button></p>
      </div>

      <div role="tabpanel" id="gpanel-project" aria-labelledby="gtab-project" hidden={tab !== 'project'}>
        <label className="small" htmlFor="gen-project">Project</label>
        <select id="gen-project" value={pick} onChange={(e) => { setPick(e.target.value); setResult(null); setGate(false); }}>
          {PICKS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
      </div>

      <div className="gen-row">
        <div>
          <label className="small" htmlFor="gen-size">Size (standard chart)</label>
          <select id="gen-size" value={size} onChange={(e) => setSize(e.target.value)} disabled={!sized(templateForSize)}>
            {sized(templateForSize)
              ? SIZES.map((s) => <option key={s.key} value={s.key}>{s.label}: bust {s.bust}, hip {s.hip} cm</option>)
              : <option>One size</option>}
          </select>
        </div>
        {tab === 'photo' && (
          <div>
            <label className="small" htmlFor="gen-style">Garment style</label>
            <select id="gen-style" value={style} onChange={(e) => setStyle(e.target.value)}>
              <option value="auto">Recognise from my photos</option>
              {Object.values(TEMPLATES).map((t) => <option key={t.meta.id} value={t.meta.id}>{t.meta.name}</option>)}
            </select>
          </div>
        )}
      </div>

      <div className="gen-actions">
        <button className="btn btn-spool" onClick={generate} disabled={!ready || busy} aria-disabled={!ready || busy}>
          {busy ? 'Making your PDF…' : 'Generate PDF'}
        </button>
        {result && <button className="btn btn-mat" onClick={download}>Download PDF ({result.pages} pages)</button>}
        {/* eslint-disable-next-line jsx-a11y/anchor-has-content */}
        <a ref={dlRef} hidden aria-hidden="true" />
      </div>
      {gate && (
        <div className="gate" role="dialog" aria-labelledby="gate-t">
          <strong id="gate-t">Log in to download your PDF</strong>
          <p>A free account keeps your guides in one place. Your PDF is saved on this device while you log in.</p>
          <div className="gate-actions">
            <a className="btn btn-mat" href={loginUrl()}>Log in</a>
            <a className="btn btn-ghost" href={signupUrl()} style={{ color: 'var(--mat-text)' }}>Sign up free</a>
          </div>
        </div>
      )}
      <p className="gen-status" aria-live="polite">{status}</p>
      <p className="gen-note">Your photos stay on your device: the PDF is made in your browser.</p>
    </div>
  );
}
