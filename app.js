'use strict';

/* ------------------------------------------------------------------ *
 *  Cadence — a chord playground
 *  Circle of fifths, diatonic chords, a synthesized loop and a MIDI file.
 * ------------------------------------------------------------------ */

const RAD = Math.PI / 180;

/* The twelve key signatures, ordered around the circle of fifths.
   Each entry is one major key and its relative minor. */
const KEY_DEFS = [
  { major: 'C',  notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],        sig: 0 },
  { major: 'G',  notes: ['G', 'A', 'B', 'C', 'D', 'E', 'F♯'],       sig: 1 },
  { major: 'D',  notes: ['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯'],      sig: 2 },
  { major: 'A',  notes: ['A', 'B', 'C♯', 'D', 'E', 'F♯', 'G♯'],     sig: 3 },
  { major: 'E',  notes: ['E', 'F♯', 'G♯', 'A', 'B', 'C♯', 'D♯'],    sig: 4 },
  { major: 'B',  notes: ['B', 'C♯', 'D♯', 'E', 'F♯', 'G♯', 'A♯'],   sig: 5 },
  { major: 'G♭', notes: ['G♭', 'A♭', 'B♭', 'C♭', 'D♭', 'E♭', 'F'],  sig: -6 },
  { major: 'D♭', notes: ['D♭', 'E♭', 'F', 'G♭', 'A♭', 'B♭', 'C'],   sig: -5 },
  { major: 'A♭', notes: ['A♭', 'B♭', 'C', 'D♭', 'E♭', 'F', 'G'],    sig: -4 },
  { major: 'E♭', notes: ['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D'],     sig: -3 },
  { major: 'B♭', notes: ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A'],      sig: -2 },
  { major: 'F',  notes: ['F', 'G', 'A', 'B♭', 'C', 'D', 'E'],       sig: -1 },
];

const NOTE_PC = {
  'C': 0, 'C♯': 1, 'D♭': 1, 'D': 2, 'D♯': 3, 'E♭': 3, 'E': 4, 'F': 5,
  'F♯': 6, 'G♭': 6, 'G': 7, 'G♯': 8, 'A♭': 8, 'A': 9, 'A♯': 10, 'B♭': 10,
  'B': 11, 'C♭': 11,
};

const TRIADS = {
  maj: { int: [0, 4, 7], suffix: '' },
  min: { int: [0, 3, 7], suffix: 'm' },
  dim: { int: [0, 3, 6], suffix: 'dim' },
};

const SEVENTHS = {
  maj7: { int: [0, 4, 7, 11], suffix: 'maj7' },
  min7: { int: [0, 3, 7, 10], suffix: 'm7' },
  dom7: { int: [0, 4, 7, 10], suffix: '7' },
  hdim7: { int: [0, 3, 6, 10], suffix: 'm7♭5' },
};

const MAJOR_TRIADS = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'];
const MINOR_TRIADS = ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'];
const MAJOR_SEVENTHS = ['maj7', 'min7', 'min7', 'maj7', 'dom7', 'min7', 'hdim7'];
const MINOR_SEVENTHS = ['min7', 'hdim7', 'maj7', 'min7', 'min7', 'maj7', 'dom7'];

const ROMAN_MAJOR = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const ROMAN_MINOR = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];

const PRESETS = [
  [0, 4, 5, 3],
  [5, 3, 0, 4],
  [0, 5, 3, 4],
  [1, 4, 0],
  [0, 3, 4],
  [0, 2, 5, 3],
];

const state = {
  keyIndex: 0,
  mode: 'major',
  sevenths: false,
  progression: [0, 4, 5, 3],
  focusDegree: 3,
  tempo: 84,
  loop: true,
  muted: false,
  playing: false,
  currentBar: -1,
};

/* ------------------------------------------------------------------ *
 *  DOM
 * ------------------------------------------------------------------ */

const svg = document.getElementById('circleSvg');
const outerLabels = document.getElementById('outerLabels');
const innerLabels = document.getElementById('innerLabels');
const centerMode = document.getElementById('centerMode');
const centerKey = document.getElementById('centerKey');
const centerSig = document.getElementById('centerSig');
const centerRel = document.getElementById('centerRel');
const modeButtons = [...document.querySelectorAll('#modeGroup button')];
const chordsEl = document.getElementById('chords');
const presetsEl = document.getElementById('presets');
const slotsEl = document.getElementById('slots');
const scaleStrip = document.getElementById('scaleStrip');
const scaleChord = document.getElementById('scaleChord');
const voicingChord = document.getElementById('voicingChord');
const pianoEl = document.getElementById('piano');
const progressionCount = document.getElementById('progressionCount');
const seventhBtn = document.getElementById('seventhBtn');
const playBtn = document.getElementById('playBtn');
const loopBtn = document.getElementById('loopBtn');
const tempoInput = document.getElementById('tempo');
const tempoVal = document.getElementById('tempoVal');
const muteBtn = document.getElementById('muteBtn');
const clearBtn = document.getElementById('clearBtn');
const surpriseBtn = document.getElementById('surpriseBtn');
const copyBtn = document.getElementById('copyBtn');
const midiBtn = document.getElementById('midiBtn');
const toastEl = document.getElementById('toast');

let toastTimer = null;

/* ------------------------------------------------------------------ *
 *  Theory
 * ------------------------------------------------------------------ */

function buildKeys() {
  for (const key of KEY_DEFS) {
    key.majorPcs = key.notes.map((n) => NOTE_PC[n]);
    key.minor = key.notes[5];
    key.minorNotes = [...key.notes.slice(5), ...key.notes.slice(0, 5)];
    key.minorPcs = [...key.majorPcs.slice(5), ...key.majorPcs.slice(0, 5)];
    key.sigLabel = signatureLabel(key.sig);
  }
}

function signatureLabel(sig) {
  if (sig === 0) return 'no sharps or flats';
  const n = Math.abs(sig);
  return `${n} ${sig > 0 ? 'sharp' : 'flat'}${n > 1 ? 's' : ''}`;
}

function keyInfo() {
  const key = KEY_DEFS[state.keyIndex];
  const minor = state.mode === 'minor';
  return {
    ...key,
    minorMode: minor,
    scaleNotes: minor ? key.minorNotes : key.notes,
    scalePcs: minor ? key.minorPcs : key.majorPcs,
    tonic: minor ? key.minor : key.major,
    relative: minor ? key.major : key.minor,
  };
}

function chordAt(degree) {
  const info = keyInfo();
  const qualityPool = info.minorMode
    ? (state.sevenths ? MINOR_SEVENTHS : MINOR_TRIADS)
    : (state.sevenths ? MAJOR_SEVENTHS : MAJOR_TRIADS);
  const quality = qualityPool[degree];
  const def = state.sevenths ? SEVENTHS[quality] : TRIADS[quality];
  const rootName = info.scaleNotes[degree];
  const rootPc = info.scalePcs[degree];
  const roman = (info.minorMode ? ROMAN_MINOR : ROMAN_MAJOR)[degree];
  const degreeOffsets = state.sevenths ? [0, 2, 4, 6] : [0, 2, 4];
  const notes = degreeOffsets.map((offset) => info.scaleNotes[(degree + offset) % 7]);

  return {
    degree,
    info,
    rootName,
    rootPc,
    roman,
    notes,
    def,
    name: `${rootName}${def.suffix}`,
    pad: def.int.map((i) => 48 + rootPc + i),
    arp: def.int.map((i) => 60 + rootPc + i),
    bass: 36 + rootPc,
  };
}

function chordNotesForScale(degree, offsets) {
  const info = keyInfo();
  return offsets.map((o) => (degree + o) % 7);
}

/* ------------------------------------------------------------------ *
 *  Circle of fifths
 * ------------------------------------------------------------------ */

const PIANO_WHITE = [
  [48, 'C3'], [50, 'D'], [52, 'E'], [53, 'F'], [55, 'G'], [57, 'A'], [59, 'B'],
  [60, 'C4'], [62, 'D'], [64, 'E'], [65, 'F'], [67, 'G'], [69, 'A'], [71, 'B'],
];
const PIANO_BLACK = [
  [49, 0], [51, 1], [54, 3], [56, 4], [58, 5],
  [61, 7], [63, 8], [66, 10], [68, 11], [70, 12],
];

function buildPiano() {
  pianoEl.innerHTML = '';
  for (const [midi, label] of PIANO_WHITE) {
    const key = document.createElement('div');
    key.className = 'pkey white';
    key.dataset.midi = String(midi);
    key.textContent = label;
    pianoEl.append(key);
  }
  for (const [midi, after] of PIANO_BLACK) {
    const key = document.createElement('div');
    key.className = 'pkey black';
    key.dataset.midi = String(midi);
    key.style.left = `${((after + 1) / 14) * 100 - 2.2}%`;
    pianoEl.append(key);
  }
}

function polar(cx, cy, r, degrees) {
  const a = degrees * RAD;
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
}

function buildCircle() {
  const cx = 190;
  const cy = 190;
  let markup = '';

  for (let i = 0; i < 12; i++) {
    const angle = -90 + i * 30;
    const a0 = angle - 13.4;
    const a1 = angle + 13.4;
    const o0 = polar(cx, cy, 152, a0);
    const o1 = polar(cx, cy, 152, a1);
    const i0 = polar(cx, cy, 112, a0);
    const i1 = polar(cx, cy, 112, a1);
    const d = `M${o0.x.toFixed(2)} ${o0.y.toFixed(2)} ` +
      `A152 152 0 0 1 ${o1.x.toFixed(2)} ${o1.y.toFixed(2)} ` +
      `L${i1.x.toFixed(2)} ${i1.y.toFixed(2)} ` +
      `A112 112 0 0 0 ${i0.x.toFixed(2)} ${i0.y.toFixed(2)} Z`;
    markup += `<path class="wedge" data-index="${i}" d="${d}"/>`;
  }

  markup += `<circle class="ring-line" cx="${cx}" cy="${cy}" r="152"/>`;
  markup += `<circle class="ring-line" cx="${cx}" cy="${cy}" r="112"/>`;
  markup += `<circle class="ring-line" cx="${cx}" cy="${cy}" r="78"/>`;
  markup += `<circle class="ring-dash" cx="${cx}" cy="${cy}" r="164"/>`;
  markup += `<circle class="center-disc" cx="${cx}" cy="${cy}" r="78"/>`;

  svg.innerHTML = markup;

  outerLabels.innerHTML = '';
  innerLabels.innerHTML = '';

  KEY_DEFS.forEach((key, i) => {
    const angle = -90 + i * 30;
    const outer = polar(190, 190, 142, angle);
    const inner = polar(190, 190, 95, angle);

    const majorBtn = document.createElement('button');
    majorBtn.type = 'button';
    majorBtn.className = 'key-label';
    majorBtn.dataset.index = String(i);
    majorBtn.dataset.mode = 'major';
    majorBtn.style.setProperty('--x', `${(outer.x / 380) * 100}%`);
    majorBtn.style.setProperty('--y', `${(outer.y / 380) * 100}%`);
    majorBtn.textContent = key.major;
    majorBtn.setAttribute('aria-label', `Select ${key.major} major`);
    majorBtn.addEventListener('click', () => selectKey(i, 'major'));
    outerLabels.append(majorBtn);

    const minorBtn = document.createElement('button');
    minorBtn.type = 'button';
    minorBtn.className = 'key-label';
    minorBtn.dataset.index = String(i);
    minorBtn.dataset.mode = 'minor';
    minorBtn.style.setProperty('--x', `${(inner.x / 380) * 100}%`);
    minorBtn.style.setProperty('--y', `${(inner.y / 380) * 100}%`);
    minorBtn.textContent = `${key.minor}m`;
    minorBtn.setAttribute('aria-label', `Select ${key.minor} minor`);
    minorBtn.addEventListener('click', () => selectKey(i, 'minor'));
    innerLabels.append(minorBtn);
  });

  // Keyboard support for the SVG wedges and labels is handled by the buttons.
  svg.querySelectorAll('.wedge').forEach((wedge) => {
    wedge.style.pointerEvents = 'none';
  });
}

function renderKey() {
  const info = keyInfo();
  centerMode.textContent = state.mode.toUpperCase();
  centerKey.textContent = info.tonic;
  centerSig.textContent = info.sigLabel;
  centerRel.textContent = `relative: ${info.relative} ${state.mode === 'major' ? 'minor' : 'major'}`;

  modeButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === state.mode));
  });

  for (const btn of outerLabels.querySelectorAll('.key-label')) {
    const i = Number(btn.dataset.index);
    btn.classList.toggle('is-pair', i === state.keyIndex);
    btn.classList.toggle('is-active', i === state.keyIndex && state.mode === 'major');
    btn.setAttribute('aria-pressed', String(i === state.keyIndex && state.mode === 'major'));
  }
  for (const btn of innerLabels.querySelectorAll('.key-label')) {
    const i = Number(btn.dataset.index);
    btn.classList.toggle('is-active', i === state.keyIndex && state.mode === 'minor');
    btn.setAttribute('aria-pressed', String(i === state.keyIndex && state.mode === 'minor'));
  }

  svg.querySelectorAll('.wedge').forEach((wedge) => {
    wedge.classList.toggle('is-selected', Number(wedge.dataset.index) === state.keyIndex);
  });
}

function selectKey(index, mode) {
  if (state.keyIndex === index && state.mode === mode) return;
  stopPlayback();
  state.keyIndex = index;
  state.mode = mode;
  state.focusDegree = state.progression.length
    ? state.progression[state.progression.length - 1]
    : 0;
  renderAll();
}

/* ------------------------------------------------------------------ *
 *  Render: chords, presets, slots, scale
 * ------------------------------------------------------------------ */

function renderChords() {
  chordsEl.innerHTML = '';

  for (let degree = 0; degree < 7; degree++) {
    const chord = chordAt(degree);
    const wrap = document.createElement('div');
    wrap.className = 'chord-wrap';
    wrap.dataset.degree = String(degree);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'chord-card';
    card.dataset.degree = String(degree);
    card.setAttribute('aria-label', `Add ${chord.name} (${chord.roman}) to the progression`);
    card.innerHTML =
      `<span class="roman">${chord.roman}</span>` +
      `<span class="chord-name">${chord.name}</span>` +
      `<span class="chord-notes">${chord.notes.join(' ')}</span>`;
    card.addEventListener('click', () => addChord(degree));

    const audition = document.createElement('button');
    audition.type = 'button';
    audition.className = 'audition';
    audition.setAttribute('aria-label', `Audition ${chord.name}`);
    audition.innerHTML = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.2 1.4v7.2c0 .5.5.8.9.5l5.4-3.7c.4-.3.4-.8 0-1L3.1.9c-.4-.3-.9 0-.9.5z"/></svg>';
    audition.addEventListener('click', (event) => {
      event.stopPropagation();
      auditionChord(degree);
    });

    wrap.append(card, audition);
    chordsEl.append(wrap);
  }

  updateCurrentCards();
}

function renderPresets() {
  presetsEl.innerHTML = '';
  const info = keyInfo();
  const roman = info.minorMode ? ROMAN_MINOR : ROMAN_MAJOR;

  PRESETS.forEach((degrees) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'preset';
    chip.textContent = degrees.map((d) => roman[d]).join('–');
    chip.setAttribute('aria-label', `Load progression ${chip.textContent}`);
    chip.classList.toggle('is-active', arraysEqual(degrees, state.progression));
    chip.addEventListener('click', () => loadProgression(degrees));
    presetsEl.append(chip);
  });
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function renderSlots() {
  slotsEl.innerHTML = '';
  const info = keyInfo();

  for (let i = 0; i < 8; i++) {
    if (i < state.progression.length) {
      const degree = state.progression[i];
      const chord = chordAt(degree);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot';
      if (state.playing && state.currentBar === i) btn.classList.add('is-current');
      btn.setAttribute('aria-label', `Remove ${chord.name} at bar ${i + 1}`);
      btn.title = 'Remove this bar';
      btn.innerHTML =
        `<span class="slot-roman">${chord.roman}</span>` +
        `<span class="slot-name">${chord.name}</span>`;
      btn.addEventListener('click', () => removeChord(i));
      slotsEl.append(btn);
    } else {
      const empty = document.createElement('div');
      empty.className = 'slot is-empty';
      empty.setAttribute('aria-hidden', 'true');
      slotsEl.append(empty);
    }
  }

  progressionCount.textContent = `${state.progression.length} / 8 bars`;
}

function renderScale() {
  const info = keyInfo();
  const focus = Math.min(6, Math.max(0, state.focusDegree));
  const chord = chordAt(focus);
  const activeOffsets = chordNotesForScale(focus, state.sevenths ? [0, 2, 4, 6] : [0, 2, 4]);

  scaleChord.textContent = `${chord.roman} · ${chord.name}`;
  voicingChord.textContent = `${chord.roman} · ${chord.name} · ${chord.notes.join(' ')}`;
  scaleStrip.innerHTML = '';

  for (let d = 0; d < 7; d++) {
    const cell = document.createElement('div');
    cell.className = 'scale-cell';
    if (activeOffsets.includes(d)) cell.classList.add('is-chord');
    const note = document.createElement('span');
    note.className = 'note';
    note.textContent = info.scaleNotes[d];
    const degree = document.createElement('span');
    degree.className = 'degree';
    degree.textContent = (info.minorMode ? ROMAN_MINOR : ROMAN_MAJOR)[d];
    cell.append(note, degree);
    scaleStrip.append(cell);
  }

  const activeMidi = new Set(chord.pad);
  pianoEl.querySelectorAll('.pkey').forEach((key) => {
    key.classList.toggle('is-active', activeMidi.has(Number(key.dataset.midi)));
  });
}

function renderAll() {
  renderKey();
  renderChords();
  renderPresets();
  renderSlots();
  renderScale();
  updateCurrentCards();
  updateTransport();
  seventhBtn.setAttribute('aria-checked', String(state.sevenths));
}

/* ------------------------------------------------------------------ *
 *  Progression editing
 * ------------------------------------------------------------------ */

function loadProgression(degrees) {
  stopPlayback();
  state.progression = [...degrees];
  state.focusDegree = degrees[degrees.length - 1];
  renderPresets();
  renderSlots();
  renderScale();
  updateCurrentCards();
}

function addChord(degree) {
  stopPlayback();
  if (state.progression.length >= 8) {
    toast('8 bars is the limit — remove one first');
    auditionChord(degree);
    return;
  }
  state.progression.push(degree);
  state.focusDegree = degree;
  renderPresets();
  renderSlots();
  renderScale();
  updateCurrentCards();
  auditionChord(degree);
}

function removeChord(index) {
  stopPlayback();
  state.progression.splice(index, 1);
  if (state.progression.length) {
    state.focusDegree = state.progression[Math.min(index, state.progression.length - 1)];
  } else {
    state.focusDegree = 0;
  }
  renderPresets();
  renderSlots();
  renderScale();
  updateCurrentCards();
}

function clearProgression() {
  stopPlayback();
  state.progression = [];
  state.focusDegree = 0;
  renderPresets();
  renderSlots();
  renderScale();
  updateCurrentCards();
}

/* ------------------------------------------------------------------ *
 *  Audio
 * ------------------------------------------------------------------ */

let audioCtx = null;
let master = null;
let instrumentBus = null;
let delayNode = null;
let playingSession = null;
let auditionGain = null;
let schedulerId = null;
let nextBarTime = 0;
let nextBarIndex = 0;
let endScheduled = false;
let visualTimers = [];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function makeImpulse(duration, decay) {
  const rate = audioCtx.sampleRate;
  const length = Math.floor(rate * duration);
  const buffer = audioCtx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return buffer;
}

function initAudio() {
  if (audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();

  master = audioCtx.createGain();
  master.gain.value = state.muted ? 0.0001 : 0.8;

  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 18;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.01;
  compressor.release.value = 0.25;
  master.connect(compressor).connect(audioCtx.destination);

  instrumentBus = audioCtx.createGain();
  instrumentBus.gain.value = 0.9;
  instrumentBus.connect(master);

  const convolver = audioCtx.createConvolver();
  convolver.buffer = makeImpulse(2.0, 2.6);
  const wet = audioCtx.createGain();
  wet.gain.value = 0.3;
  instrumentBus.connect(convolver);
  convolver.connect(wet);
  wet.connect(master);

  delayNode = audioCtx.createDelay(1.5);
  delayNode.delayTime.value = (60 / state.tempo) * 0.5;
  const feedback = audioCtx.createGain();
  feedback.gain.value = 0.26;
  const damp = audioCtx.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 2400;
  delayNode.connect(damp);
  damp.connect(feedback);
  feedback.connect(delayNode);
  const delaySend = audioCtx.createGain();
  delaySend.gain.value = 0.2;
  delayNode.connect(delaySend);
  delaySend.connect(master);
  instrumentBus.connect(delayNode);
}

function ensureAudio() {
  initAudio();
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function playChord(degree, when, duration, destination) {
  const chord = chordAt(degree);

  // Pad: two detuned triangles per note, low-passed.
  chord.pad.forEach((midi) => {
    const freq = midiToFreq(midi);
    for (const detune of [-5, 5]) {
      const osc = audioCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const gain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1700;
      filter.Q.value = 0.4;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(0.036, when + 0.13);
      gain.gain.setValueAtTime(0.034, when + Math.max(0.25, duration * 0.7));
      gain.gain.exponentialRampToValueAtTime(0.0001, when + duration * 1.06);
      osc.connect(gain);
      gain.connect(filter);
      filter.connect(destination);
      osc.start(when);
      osc.stop(when + duration * 1.08);
    }
  });

  // Bass: a soft sine under the chord.
  const bass = audioCtx.createOscillator();
  bass.type = 'sine';
  bass.frequency.value = midiToFreq(chord.bass);
  const bassGain = audioCtx.createGain();
  const bassFilter = audioCtx.createBiquadFilter();
  bassFilter.type = 'lowpass';
  bassFilter.frequency.value = 300;
  bassGain.gain.setValueAtTime(0.0001, when);
  bassGain.gain.linearRampToValueAtTime(0.105, when + 0.035);
  bassGain.gain.setValueAtTime(0.09, when + duration * 0.7);
  bassGain.gain.exponentialRampToValueAtTime(0.0001, when + duration * 0.98);
  bass.connect(bassGain);
  bassGain.connect(bassFilter);
  bassFilter.connect(destination);
  bass.start(when);
  bass.stop(when + duration);

  // Arp: a light eighth-note figure, with the 7th as an extra color.
  const pattern = chord.arp.length >= 4
    ? [0, 1, 2, 3, 2, 1, 2, 3]
    : [0, 1, 2, 1, 0, 2, 1, 2];
  const step = duration / 8;

  for (let i = 0; i < 8; i++) {
    const midi = chord.arp[pattern[i] % chord.arp.length];
    const t = when + i * step;
    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = midiToFreq(midi);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.021, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 320;
    osc.connect(gain);
    gain.connect(filter);
    filter.connect(destination);
    osc.start(t);
    osc.stop(t + 0.24);
  }
}

function auditionChord(degree) {
  ensureAudio();
  if (!audioCtx) return;
  stopAudition();

  const when = audioCtx.currentTime + 0.035;
  const gain = audioCtx.createGain();
  gain.gain.value = 0.9;
  gain.connect(instrumentBus);
  playChord(degree, when, 1.7, gain);
  auditionGain = gain;

  state.focusDegree = degree;
  renderScale();

  setTimeout(() => {
    if (auditionGain !== gain) return;
    try {
      gain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.08);
    } catch (_) { /* noop */ }
    setTimeout(() => {
      try { gain.disconnect(); } catch (_) { /* noop */ }
    }, 400);
    auditionGain = null;
  }, 2100);
}

function stopAudition() {
  if (!auditionGain || !audioCtx) return;
  const gain = auditionGain;
  auditionGain = null;
  try {
    gain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.03);
  } catch (_) { /* noop */ }
  setTimeout(() => {
    try { gain.disconnect(); } catch (_) { /* noop */ }
  }, 300);
}

function startPlayback() {
  if (!state.progression.length) {
    toast('Add a chord first');
    return;
  }
  ensureAudio();
  if (!audioCtx) return;
  stopPlayback(false);

  state.playing = true;
  state.currentBar = 0;
  state.focusDegree = state.progression[0];

  playingSession = audioCtx.createGain();
  playingSession.gain.value = 0.95;
  playingSession.connect(instrumentBus);

  nextBarTime = audioCtx.currentTime + 0.16;
  nextBarIndex = 0;
  endScheduled = false;
  schedulerId = setInterval(scheduler, 40);
  scheduler();
  updateTransport();
  updateCurrentCards();
  renderScale();
}

function scheduler() {
  if (!state.playing || !audioCtx || endScheduled) return;
  const barDuration = (60 / state.tempo) * 4;

  while (nextBarTime < audioCtx.currentTime + 0.25) {
    const degree = state.progression[nextBarIndex];
    playChord(degree, nextBarTime, barDuration, playingSession);
    scheduleVisual(nextBarIndex, nextBarTime);
    nextBarTime += barDuration;
    nextBarIndex++;

    if (nextBarIndex >= state.progression.length) {
      if (state.loop) {
        nextBarIndex = 0;
      } else {
        endScheduled = true;
        scheduleStop(nextBarTime);
        return;
      }
    }
  }
}

function scheduleVisual(index, time) {
  const delay = Math.max(0, (time - audioCtx.currentTime) * 1000);
  const id = setTimeout(() => {
    if (!state.playing) return;
    state.currentBar = index;
    state.focusDegree = state.progression[index];
    updatePlayhead();
    renderScale();
  }, delay);
  visualTimers.push(id);
}

function scheduleStop(time) {
  const delay = Math.max(0, (time - audioCtx.currentTime) * 1000 + 60);
  const id = setTimeout(() => {
    if (!state.playing) return;
    if (state.loop) {
      endScheduled = false;
      nextBarIndex = 0;
      nextBarTime = audioCtx.currentTime + 0.1;
      return;
    }
    stopPlayback();
  }, delay);
  visualTimers.push(id);
}

function stopPlayback(fade = true) {
  state.playing = false;
  state.currentBar = -1;
  endScheduled = false;

  if (schedulerId) {
    clearInterval(schedulerId);
    schedulerId = null;
  }
  for (const id of visualTimers) clearTimeout(id);
  visualTimers = [];

  if (playingSession && audioCtx) {
    const session = playingSession;
    playingSession = null;
    try {
      if (fade) session.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.06);
    } catch (_) { /* noop */ }
    setTimeout(() => {
      try { session.disconnect(); } catch (_) { /* noop */ }
    }, fade ? 500 : 0);
  } else {
    playingSession = null;
  }

  updateTransport();
  updateCurrentCards();
}

function togglePlayback() {
  ensureAudio();
  if (state.playing) stopPlayback();
  else startPlayback();
}

/* ------------------------------------------------------------------ *
 *  Transport UI
 * ------------------------------------------------------------------ */

function updateTransport() {
  playBtn.classList.toggle('is-playing', state.playing);
  playBtn.setAttribute('aria-label', state.playing ? 'Pause progression' : 'Play progression');
  loopBtn.setAttribute('aria-pressed', String(state.loop));
  seventhBtn.setAttribute('aria-checked', String(state.sevenths));
  tempoVal.textContent = String(state.tempo);
  tempoInput.value = String(state.tempo);
}

function updatePlayhead() {
  slotsEl.querySelectorAll('.slot').forEach((el, i) => {
    el.classList.toggle('is-current', state.playing && i === state.currentBar);
  });
  updateCurrentCards();
}

function updateCurrentCards() {
  const currentDegree = state.playing && state.currentBar >= 0
    ? state.progression[state.currentBar]
    : -1;
  chordsEl.querySelectorAll('.chord-card').forEach((card) => {
    card.classList.toggle('is-current', Number(card.dataset.degree) === currentDegree);
  });
}

/* ------------------------------------------------------------------ *
 *  MIDI export
 * ------------------------------------------------------------------ */

function variableLength(value) {
  const bytes = [value & 0x7f];
  value >>= 7;
  while (value > 0) {
    bytes.unshift((value & 0x7f) | 0x80);
    value >>= 7;
  }
  return bytes;
}

function uint32(value) {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

function ascii(text) {
  return [...text].map((ch) => ch.charCodeAt(0) & 0xff);
}

function buildMidi() {
  const ppq = 480;
  const barTicks = ppq * 4;
  const tempoUs = Math.round(60000000 / state.tempo);
  const events = [];

  const meta = (tick, bytes) => events.push({ tick, order: 0, bytes });

  meta(0, [0xff, 0x51, 0x03, (tempoUs >> 16) & 255, (tempoUs >> 8) & 255, tempoUs & 255]);
  meta(0, [0xff, 0x58, 0x04, 4, 2, 24, 8]);

  const info = keyInfo();
  const tonic = info.tonic.replace('♭', 'b').replace('♯', '#');
  const title = `Cadence - ${tonic} ${state.mode}`;
  const titleBytes = ascii(title);
  meta(0, [0xff, 0x03, ...variableLength(titleBytes.length), ...titleBytes]);

  // Program changes: e-piano pad, finger bass, e-piano arp.
  events.push({ tick: 0, order: 1, bytes: [0xc0, 4] });
  events.push({ tick: 0, order: 1, bytes: [0xc1, 33] });
  events.push({ tick: 0, order: 1, bytes: [0xc2, 4] });

  state.progression.forEach((degree, bar) => {
    const chord = chordAt(degree);
    const start = bar * barTicks;

    // Pad, channel 0.
    chord.pad.forEach((midi) => {
      events.push({ tick: start, order: 2, bytes: [0x90, midi, 72] });
      events.push({ tick: start + barTicks - 30, order: 0, bytes: [0x80, midi, 0] });
    });

    // Bass, channel 1.
    events.push({ tick: start, order: 2, bytes: [0x91, chord.bass, 88] });
    events.push({ tick: start + barTicks - 30, order: 0, bytes: [0x81, chord.bass, 0] });

    // Arp, channel 2.
    const pattern = chord.arp.length >= 4
      ? [0, 1, 2, 3, 2, 1, 2, 3]
      : [0, 1, 2, 1, 0, 2, 1, 2];
    for (let i = 0; i < 8; i++) {
      const midi = chord.arp[pattern[i] % chord.arp.length];
      const t = start + i * (ppq / 2);
      events.push({ tick: t, order: 2, bytes: [0x92, midi, 54] });
      events.push({ tick: t + Math.floor(ppq * 0.42), order: 0, bytes: [0x82, midi, 0] });
    }
  });

  events.sort((a, b) => a.tick - b.tick || a.order - b.order);

  const track = [];
  let lastTick = 0;
  for (const event of events) {
    track.push(...variableLength(event.tick - lastTick));
    track.push(...event.bytes);
    lastTick = event.tick;
  }
  track.push(0x00, 0xff, 0x2f, 0x00);

  const header = [0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01, 0x01, 0xe0];
  const trackHeader = [0x4d, 0x54, 0x72, 0x6b, ...uint32(track.length)];
  return new Uint8Array([...header, ...trackHeader, ...track]);
}

function downloadMidi() {
  if (!state.progression.length) {
    toast('Add a chord first');
    return;
  }
  const bytes = buildMidi();
  const blob = new Blob([bytes], { type: 'audio/midi' });
  downloadBlob(blob, 'cadence-progression.mid');
  toast('MIDI exported');
}

/* ------------------------------------------------------------------ *
 *  Clipboard / files
 * ------------------------------------------------------------------ */

function progressionText() {
  const info = keyInfo();
  const roman = info.minorMode ? ROMAN_MINOR : ROMAN_MAJOR;
  const chords = state.progression.map((d) => chordAt(d));
  return `Cadence — ${info.tonic} ${state.mode}\n` +
    `${state.progression.map((d) => roman[d]).join(' – ')}\n` +
    `${chords.map((c) => c.name).join('  ')}`;
}

async function copyProgression() {
  if (!state.progression.length) {
    toast('Add a chord first');
    return;
  }
  const text = progressionText();
  try {
    await navigator.clipboard.writeText(text);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) { /* noop */ }
    ta.remove();
  }
  toast('Progression copied');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2200);
}

/* ------------------------------------------------------------------ *
 *  Controls
 * ------------------------------------------------------------------ */

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectKey(state.keyIndex, btn.dataset.mode);
  });
});

seventhBtn.addEventListener('click', () => {
  stopPlayback();
  state.sevenths = !state.sevenths;
  renderAll();
});

playBtn.addEventListener('click', togglePlayback);

loopBtn.addEventListener('click', () => {
  state.loop = !state.loop;
  updateTransport();
});

tempoInput.addEventListener('input', () => {
  state.tempo = Number(tempoInput.value);
  tempoVal.textContent = String(state.tempo);
  if (delayNode && audioCtx) {
    delayNode.delayTime.setTargetAtTime((60 / state.tempo) * 0.5, audioCtx.currentTime, 0.1);
  }
});

muteBtn.addEventListener('click', () => {
  state.muted = !state.muted;
  muteBtn.dataset.muted = String(state.muted);
  muteBtn.setAttribute('aria-pressed', String(!state.muted));
  muteBtn.setAttribute('aria-label', state.muted ? 'Unmute sound' : 'Mute sound');
  muteBtn.title = `${state.muted ? 'Unmute' : 'Mute'} (M)`;
  if (master && audioCtx) {
    master.gain.setTargetAtTime(state.muted ? 0.0001 : 0.8, audioCtx.currentTime, 0.02);
  }
});

clearBtn.addEventListener('click', clearProgression);
copyBtn.addEventListener('click', copyProgression);
midiBtn.addEventListener('click', downloadMidi);

surpriseBtn.addEventListener('click', () => {
  stopPlayback();
  const preset = PRESETS[Math.floor(Math.random() * PRESETS.length)];
  const keyIndex = Math.floor(Math.random() * KEY_DEFS.length);
  const mode = Math.random() < 0.5 ? 'major' : 'minor';
  state.keyIndex = keyIndex;
  state.mode = mode;
  state.progression = [...preset];
  state.focusDegree = preset[preset.length - 1];
  renderAll();
  const key = KEY_DEFS[keyIndex];
  toast(`Try ${mode === 'major' ? key.major + ' major' : key.minor + ' minor'}`);
});

window.addEventListener('keydown', (event) => {
  const target = event.target;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' || target.isContentEditable)) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  if (event.code === 'Space') {
    event.preventDefault();
    togglePlayback();
    return;
  }
  if (event.key >= '1' && event.key <= '7') {
    event.preventDefault();
    addChord(Number(event.key) - 1);
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'm') {
    event.preventDefault();
    muteBtn.click();
  } else if (key === 'l') {
    event.preventDefault();
    loopBtn.click();
  }
});

/* ------------------------------------------------------------------ *
 *  Boot
 * ------------------------------------------------------------------ */

buildKeys();
buildCircle();
buildPiano();
state.focusDegree = state.progression[state.progression.length - 1];
renderAll();
updateTransport();
