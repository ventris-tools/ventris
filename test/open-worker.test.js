import assert from 'node:assert/strict';
import test from 'node:test';
import { parseEdf } from '../js/edf.js';
import { answer, openRecording } from '../js/open-worker.js';
import { baseline, robustSpread } from '../js/traces.js';
import { buildEdf } from './support/edf.js';

const edf = () =>
  buildEdf(
    [
      { label: 'Cz', samples: 256, value: (r, i) => ((r * 7 + i) % 13) * 50 },
      { label: 'Pz', samples: 128, value: (r, i) => (i % 5) * 80 },
    ],
    { records: 20 },
  );

test('reads an EDF file and measures each channel as the page would', () => {
  const { reply } = openRecording({ buffer: edf() });
  const expected = parseEdf(edf());
  assert.deepEqual(reply.recording, expected);
  assert.deepEqual(
    reply.spreads,
    expected.channels.map(({ data }) => robustSpread(data)),
  );
  assert.deepEqual(
    reply.baselines,
    expected.channels.map(({ data, fs }) => baseline(data, fs)),
  );
});

test('moves the samples and the baselines back rather than copying them, each buffer once', () => {
  const { reply, transfer } = openRecording({ buffer: edf() });
  const buffers = [
    ...reply.recording.channels.map(({ data }) => data.buffer),
    ...reply.baselines.map(({ levels }) => levels.buffer),
  ];
  assert.equal(transfer.length, 4);
  assert.deepEqual(new Set(transfer), new Set(buffers));
  // structuredClone takes the list as postMessage does, and refuses a buffer listed twice.
  const moved = structuredClone(reply, { transfer });
  assert.equal(moved.recording.channels[0].data.length, 256 * 20);
  assert.ok(transfer.every((buffer) => buffer.detached));
});

test("passes on the reader's error in its own words", () => {
  const junk = new Uint8Array(600).fill(120).buffer;
  assert.deepEqual(openRecording({ buffer: junk }), {
    reply: { error: { kind: 'edf', message: 'This does not look like an EDF file.' } },
    transfer: [],
  });
});

test('says when anything else goes wrong, so the page blames nothing in the file', () => {
  const { reply, transfer } = openRecording({ buffer: Symbol('not a buffer') });
  assert.equal(reply.error.kind, 'other');
  assert.deepEqual(transfer, []);
});

test('answers each message sent to its scope, with the buffers to move', () => {
  const posted = [];
  const scope = new EventTarget();
  scope.postMessage = (...args) => posted.push(args);
  answer(scope);
  scope.dispatchEvent(new MessageEvent('message', { data: { buffer: edf() } }));
  scope.dispatchEvent(new MessageEvent('message', { data: { buffer: new ArrayBuffer(8) } }));
  const [[opened, transfer], [failed]] = posted;
  assert.equal(opened.recording.channels.length, 2);
  assert.equal(transfer.length, 4);
  assert.equal(failed.error.kind, 'edf');
});
