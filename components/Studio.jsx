'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PROJECTS, LESSON_EVENT } from '@/lib/projects';
import GuideGenerator from './GuideGenerator';
import { TITLES, START, TOTAL, LEVELS, fmt, captionFor } from '@/lib/lesson';
import { createLessonEngine } from '@/lib/lessonEngine';

const GEN_STAGES = ['Loading the lesson', 'Setting up the 3D scene'];
const levelLabel = (v) => LEVELS.find((l) => l.value === v).label;
const levelChoice = 'some';

export default function Studio() {

  // current lesson
  const [lesson, setLesson] = useState({ project: 'tote', level: 'some', why: '' });
  const [units, setUnits] = useState('cm');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState('1');
  const [view, setView] = useState('auto');
  const [genStage, setGenStage] = useState(-1); // -1 = overlay hidden
  const [webgl, setWebgl] = useState(true);

  const stageRef = useRef(null), canvasRef = useRef(null), labelRef = useRef(null), scrubRef = useRef(null), timeRef = useRef(null);
  const engine = useRef(null);
  const unitsRef = useRef(units);
  const timers = useRef([]);
  unitsRef.current = units;

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const e = createLessonEngine({
      stage: stageRef.current, canvas: canvasRef.current, label: labelRef.current,
      scrub: scrubRef.current, timeEl: timeRef.current,
      getUnits: () => unitsRef.current, onStep: setStep, onPlaying: setPlaying, onView: setView, reduceMotion,
    });
    engine.current = e;
    setWebgl(e.webgl);
    return () => { e.destroy(); engine.current = null; timers.current.forEach(clearTimeout); };
  }, []);

  // Simulated AI generation. The real version will call an API that returns a lesson plan.
  const loadLesson = useCallback((key, why = '') => {
    const e = engine.current; if (!e) return;
    timers.current.forEach(clearTimeout); timers.current = [];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stepMs = reduce ? 250 : 750;
    e.setGenerating(true);
    setGenStage(0);
    GEN_STAGES.forEach((_, i) => { if (i > 0) timers.current.push(setTimeout(() => setGenStage(i), i * stepMs)); });
    timers.current.push(setTimeout(() => {
      setGenStage(GEN_STAGES.length);
      setLesson({ project: key, level: levelChoice, why });
      e.loadProject(key);
      timers.current.push(setTimeout(() => { setGenStage(-1); e.setGenerating(false); }, 250));
    }, GEN_STAGES.length * stepMs));
  }, []);

  // Buttons elsewhere on the page ("Watch in 3D") ask for a lesson through a window event.
  const loadRef = useRef(loadLesson);
  loadRef.current = loadLesson;
  useEffect(() => {
    const onReq = (ev) => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('studio')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      loadRef.current(ev.detail.key);
    };
    window.addEventListener(LESSON_EVENT, onReq);
    return () => window.removeEventListener(LESSON_EVENT, onReq);
  }, []);


  const p = PROJECTS[lesson.project];

  return (
    <header className="hero" id="studio">
      <div className="wrap hero-grid">
        <div>
          <span className="eyebrow">Photo to sewing guide</span>
          <h1>Tell us what to sew. Get the <em>whole</em> pattern.</h1>
          <p className="lede">Describe what you want to sew, upload a front and back photo of a garment you love, or pick a starter project. StitchCraft makes a printable PDF with the pattern pieces drafted from a standard size chart, the fabric to buy, the cutting layout, how the pieces join, and every sewing step.</p>

          <GuideGenerator />
          <div className="ruler" aria-hidden="true">
            {['0', '1', '2', '3', '4', '5', '6', '7', '8 cm'].map((n) => <span key={n}>{n}</span>)}
          </div>
        </div>

        <div className="player" aria-label="3D lesson player">
          <p className="player-intro">Practise the basic seams first: this 3D lesson shows how a seam is sewn, step by step.</p>
          <div className="player-head">
            <div className="t">
              <span>{p.seam} · {p.name}</span>
              <small>Lesson 1 of 6 · {fmt(TOTAL)} · drafted for: {levelLabel(lesson.level)}{lesson.why ? ' · ' + lesson.why : ''}</small>
            </div>
            <span className="badge">Live 3D · AI-planned</span>
          </div>
          <div className="stage" ref={stageRef}>
            <canvas ref={canvasRef} aria-label="3D view of the seam being sewn. Drag to turn the view." />
            <div className="label3d" ref={labelRef} />
            <div className="hint">Drag to turn</div>
            <div className="caption">
              <b>Step {step + 1} · {TITLES[step]}</b>
              {captionFor(step, { project: lesson.project, level: lesson.level, units })}
            </div>
            {!webgl && (
              <div className="nogl">3D needs WebGL, which this browser has turned off. The lesson steps are listed below the player.</div>
            )}
            <div className="gen-overlay" hidden={genStage < 0}>
              <ol>
                {GEN_STAGES.map((s, i) => (
                  <li key={s} className={i < genStage ? 'done' : i === genStage ? 'on' : ''}><i />{s}</li>
                ))}
              </ol>
            </div>
          </div>
          <div className="bar">
            <button className="play" aria-label={playing ? 'Pause' : 'Play'} onClick={() => engine.current?.togglePlay()}>
              <svg width="14" height="14" viewBox="0 0 14 14">
                {playing
                  ? <><rect x="2" y="1" width="3.5" height="12" fill="currentColor" /><rect x="8.5" y="1" width="3.5" height="12" fill="currentColor" /></>
                  : <path d="M3 1 L13 7 L3 13 Z" fill="currentColor" />}
              </svg>
            </button>
            <input type="range" ref={scrubRef} min="0" max="1000" defaultValue="0" aria-label="Lesson position"
              onInput={(e) => engine.current?.seekFraction(+e.currentTarget.value / 1000)} />
            <span className="time" ref={timeRef}>0:00 / {fmt(TOTAL)}</span>
            <select aria-label="Speed" value={speed} onChange={(e) => { setSpeed(e.target.value); engine.current?.setSpeed(+e.target.value); }}>
              <option value="0.5">0.5×</option><option value="1">1×</option><option value="1.5">1.5×</option>
            </select>
            <select aria-label="Camera" value={view} onChange={(e) => { setView(e.target.value); engine.current?.setView(e.target.value); }}>
              <option value="auto">Camera: guided</option>
              <option value="top">Camera: overhead</option>
              <option value="side">Camera: side</option>
              <option value="close">Camera: needle</option>
              <option value="free">Camera: free</option>
            </select>
            <button className="unit" aria-label="Switch units" onClick={() => setUnits(units === 'cm' ? 'in' : 'cm')}>{units}</button>
          </div>
          <ol className="chapters">
            {TITLES.map((title, i) => (
              <li key={title}>
                <button className={i === step ? 'active' : i < step ? 'past' : ''} onClick={() => engine.current?.seekStep(i)}>
                  <span>{fmt(START[i])}</span>{title}
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </header>
  );
}
