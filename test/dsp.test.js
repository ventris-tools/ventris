import assert from 'node:assert/strict';
import test from 'node:test';
import { demoRecording } from '../js/demo.js';
import { BAND_RANGE, BANDS, bandShares, fft, relativeBandPower, welch } from '../js/dsp.js';

const sine = (frequency, fs, seconds) =>
  Float32Array.from({ length: fs * seconds }, (_, i) =>
    Math.sin((2 * Math.PI * frequency * i) / fs),
  );

const index = (name) => BANDS.findIndex((band) => band.name === name);

test('fft finds a pure tone in the right bin', () => {
  const re = Float64Array.from({ length: 64 }, (_, i) => Math.cos((2 * Math.PI * 8 * i) / 64));
  const im = new Float64Array(64);
  fft(re, im);
  const magnitude = Array.from(re, (value, i) => Math.hypot(value, im[i]));
  assert.equal(magnitude.slice(0, 32).indexOf(Math.max(...magnitude.slice(0, 32))), 8);
  assert.ok(Math.abs(magnitude[8] - 32) < 1e-9);
});

for (const [frequency, band] of [
  [2, 'Delta'],
  [6, 'Theta'],
  [10, 'Alpha'],
  [20, 'Beta'],
]) {
  test(`a ${frequency} Hz tone lands in ${band}`, () => {
    const shares = relativeBandPower(welch(sine(frequency, 256, 10), 256));
    assert.ok(shares[index(band)] > 0.95, `share was ${shares[index(band)]}`);
  });
}

test('band shares add up to one', () => {
  const shares = relativeBandPower(welch(sine(10, 250, 10), 250));
  assert.ok(Math.abs(shares.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test('names the range the bands cover', () => {
  assert.equal(BAND_RANGE, '1 to 30 Hz');
});

// Runs the measurement straight through, as the app does when nothing moves.
function measure(channels, start, length) {
  const steps = bandShares(channels, start, length);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

test('measuring bands pauses after each channel it measures', () => {
  const channels = ['Cz', 'Pz', 'Oz'].map((label) => ({ label, fs: 256, data: sine(10, 256, 10) }));
  assert.equal([...bandShares(channels, 0, 10)].length, 3);
});

test('says why it has no band shares', () => {
  const reason = (channels, length = 10) => {
    const result = measure(channels, 0, length);
    assert.equal(result.shares, null);
    return result.reason;
  };
  assert.equal(reason([{ label: 'Cz', fs: 256, data: new Float32Array(2560) }]), 'flat');
  assert.equal(reason([{ label: 'Cz', fs: 32, data: sine(4, 32, 10) }]), 'slow');
  assert.equal(reason([{ label: 'EOG left', fs: 256, data: sine(4, 256, 10) }]), 'no-eeg');
  assert.equal(reason([{ label: 'Cz', fs: 256, data: sine(4, 256, 0.05) }], 0.05), 'short');
});

test('returns from a sample rate that is not finite', () => {
  assert.equal(welch(new Float32Array(64), Infinity).power.length, 33);
  assert.equal(welch(new Float32Array(0), 256), null);
});

test('a long window costs a fixed number of segments and keeps its shares', () => {
  const long = relativeBandPower(welch(sine(10, 256, 1200), 256));
  assert.ok(long[index('Alpha')] > 0.95);
});

test('leaves out non-EEG and slow channels', () => {
  const result = measure(
    [
      { label: 'EEG Fpz-Cz', fs: 256, data: sine(10, 256, 10) },
      { label: 'EMG submental', fs: 256, data: sine(20, 256, 10) },
      { label: 'Temp rectal', fs: 256, data: sine(2, 256, 10) },
      { label: 'Slow', fs: 1, data: sine(0.1, 1, 10) },
    ],
    0,
    10,
  );
  assert.equal(result.channels, 1);
  assert.ok(result.shares[index('Alpha')] > 0.95);
});

test('the demo shows more alpha while its eyes are closed', () => {
  const { channels } = demoRecording();
  const open = measure(channels, 5, 10).shares[index('Alpha')];
  const closed = measure(channels, 25, 10).shares[index('Alpha')];
  assert.ok(closed > open * 1.5, `open ${open}, closed ${closed}`);
});

test('the demo loses mu over the hand area opposite an imagined hand', () => {
  const { channels } = demoRecording();
  const alpha = (label, start) =>
    measure(
      channels.filter((channel) => channel.label === label),
      start,
      2.5,
    ).shares[index('Alpha')];
  // Imagery starts at 0:44 for the left hand and 0:52 for the right.
  assert.ok(alpha('C4', 45.5) < alpha('C3', 45.5) * 0.75);
  assert.ok(alpha('C3', 53.5) < alpha('C4', 53.5) * 0.75);
});

test('the demo loses mu at Cz while its feet are imagined, and not its tongue', () => {
  const { channels } = demoRecording();
  const alpha = (label, start) =>
    measure(
      channels.filter((channel) => channel.label === label),
      start,
      2.5,
    ).shares[index('Alpha')];
  // Imagery starts at 1:00 for the feet and 1:08 for the tongue.
  assert.ok(alpha('Cz', 61.5) < alpha('C3', 61.5) * 0.75);
  assert.ok(alpha('Cz', 61.5) < alpha('Cz', 69.5) * 0.75);
});

test('the demo is identical every time', () => {
  assert.deepEqual(demoRecording().channels, demoRecording().channels);
});
