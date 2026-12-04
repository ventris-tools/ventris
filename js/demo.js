// The synthetic recording that Ventris opens on. Alpha rhythm grows at the back of the
// head between 20 and 40 seconds, which is what closing your eyes does. Then come four
// motor imagery trials. The mu rhythm over the hand areas, C3 and C4, weakens on the side
// opposite an imagined hand, and strengthens a little while feet or tongue are imagined.
// Over the foot area, Cz, it weakens while the feet are imagined (Pfurtscheller and
// others, NeuroImage 31, 2006). It contains no real person's data: its details are made
// up, and its format says it is synthetic.

import { NO_INFO, NO_SUBJECT } from './recording.js';

const SAMPLE_RATE = 256;
const SECONDS = 80;
const BLINKS = [6, 14, 49, 65];
const EYES_CLOSED = 20;
const EYES_OPEN = 40;

// Each trial's cue, and the mu rhythm over each motor area while it is imagined, as a share
// of its level at rest. C3 sits over the right hand, Cz over the feet and C4 over the left
// hand. Imagery lasts four seconds from the cue.
const IMAGERY_SECONDS = 4;
const IMAGERY = [
  { time: 44, text: 'Left hand', C3: 0.9, Cz: 1, C4: 0.2 },
  { time: 52, text: 'Right hand', C3: 0.2, Cz: 1, C4: 0.9 },
  { time: 60, text: 'Feet', C3: 1.4, Cz: 0.2, C4: 1.4 },
  { time: 68, text: 'Tongue', C3: 1.3, Cz: 1, C4: 1.3 },
];

// Where the viewer opens, so that a blink and the eyes closing share the first screen.
export const DEMO_START = 13;

// Label, closeness to the back of the head, closeness to the eyes, and the motor area whose
// mu rhythm it picks up, with how much of it.
const MONTAGE = [
  ['Fp1', 0.1, 1, null, 0],
  ['Fp2', 0.1, 1, null, 0],
  ['C3', 0.4, 0.15, 'C3', 1],
  ['Cz', 0.4, 0.15, 'Cz', 1],
  ['C4', 0.4, 0.15, 'C4', 1],
  ['P3', 0.8, 0, 'C3', 0.25],
  ['P4', 0.8, 0, 'C4', 0.25],
  ['O1', 1, 0, null, 0],
  ['O2', 1, 0, null, 0],
];

// mulberry32 by Tommy Ettinger, in the public domain (CC0):
// https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
function randomSource(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothStep(from, to, value) {
  const x = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

// The mu rhythm over one motor area, as a share of its level at rest. It changes about half
// a second after a cue and is back a second after the imagery ends.
function muLevel(area, t) {
  let level = 1;
  for (const trial of IMAGERY) {
    const imagining =
      smoothStep(trial.time + 0.5, trial.time + 1.5, t) *
      (1 - smoothStep(trial.time + IMAGERY_SECONDS, trial.time + IMAGERY_SECONDS + 1, t));
    level += (trial[area] - 1) * imagining;
  }
  return level;
}

export function demoRecording() {
  const total = SAMPLE_RATE * SECONDS;
  const channels = MONTAGE.map(([label, posterior, frontal, area, motor], index) => {
    const random = randomSource(1952 + index);
    const data = new Float32Array(total);
    const phase = random() * 0.6;
    let drift = 0;
    for (let i = 0; i < total; i += 1) {
      const t = i / SAMPLE_RATE;
      drift = 0.97 * drift + (random() - 0.5) * 7;
      const eyesClosed =
        smoothStep(EYES_CLOSED - 0.5, EYES_CLOSED + 1, t) *
        (1 - smoothStep(EYES_OPEN - 0.5, EYES_OPEN + 1, t));
      const waxing = 0.75 + 0.25 * Math.sin(2 * Math.PI * 0.4 * t + index);
      const alpha =
        posterior * (5 + 38 * eyesClosed) * waxing * Math.sin(2 * Math.PI * 10 * t + phase);
      const muWaxing = 0.8 + 0.2 * Math.sin(2 * Math.PI * 0.3 * t + 2 * index);
      const mu = area
        ? motor * 14 * muLevel(area, t) * muWaxing * Math.sin(2 * Math.PI * 11 * t + phase * 5)
        : 0;
      const beta = (3 - 1.5 * posterior) * Math.sin(2 * Math.PI * 21 * t + phase * 3);
      let blink = 0;
      for (const time of BLINKS) {
        blink += frontal * 130 * Math.exp(-(((t - time) / 0.11) ** 2));
      }
      data[i] = drift + alpha + mu + beta + blink + (random() - 0.5) * 5;
    }
    return { label, unit: 'uV', fs: SAMPLE_RATE, data };
  });
  const annotations = [
    ...BLINKS.map((time) => ({ time, duration: 0, text: 'Blink' })),
    { time: EYES_CLOSED, duration: 0, text: 'Eyes closed' },
    { time: EYES_OPEN, duration: 0, text: 'Eyes open' },
    ...IMAGERY.map(({ time, text }) => ({ time, duration: IMAGERY_SECONDS, text })),
  ].sort((a, b) => a.time - b.time);
  return {
    format: 'Synthetic',
    duration: SECONDS,
    channels,
    annotations,
    warnings: [],
    info: {
      ...NO_INFO,
      date: '2026-03-02',
      time: '09:30:00',
      subject: { ...NO_SUBJECT, id: 'sub-01', hand: 1 },
      project: 'Motor imagery',
      experimenter: 'Ventris',
      // Generated without filtering.
      highpass: 0,
      lowpass: SAMPLE_RATE / 2,
    },
  };
}
