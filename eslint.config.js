import js from '@eslint/js';
import globals from 'globals';

// The README promises that a recording never leaves the computer. The Content Security Policy
// blocks most ways out but not navigation or WebRTC, so the app's code must not use any of them.
const WAYS_OUT = [
  'EventSource',
  'RTCPeerConnection',
  'WebSocket',
  'WebTransport',
  'XMLHttpRequest',
  'fetch',
  'location',
  'sendBeacon',
  'webkitRTCPeerConnection',
];
const message =
  'Ventris never sends a recording anywhere. See "Keeping recordings private" in CONTRIBUTING.md.';

const blockWaysOut = (ways) => [
  'error',
  { selector: `Identifier[name=/^(${ways.join('|')})$/]`, message },
  { selector: "CallExpression[callee.name='open']", message },
  { selector: "MemberExpression[object.name='window'][property.name='open']", message },
];

export default [
  js.configs.recommended,
  {
    files: ['js/**/*.js'],
    languageOptions: { globals: globals.browser },
    rules: { 'no-restricted-syntax': blockWaysOut(WAYS_OUT) },
  },
  {
    files: ['test/**/*.js', '*.config.js'],
    languageOptions: { globals: globals.node },
  },
];
