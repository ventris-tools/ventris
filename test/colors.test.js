// Holds the app's colours to the rules under Colour in CONTRIBUTING.md, in both themes.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { contrast } from './support/color.js';

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

// The custom properties a rule sets, by name, up to the first closing brace.
function properties(selector) {
  const start = css.indexOf(`\n${selector} {`);
  assert.ok(start >= 0, `styles.css has no ${selector} rule`);
  const block = css.slice(start, css.indexOf('}', start));
  const pairs = [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)];
  return Object.fromEntries(pairs.map(([, name, value]) => [name, value.trim()]));
}

const light = properties(':root');
const dark = properties('@media (prefers-color-scheme: dark)');
const themes = { light, dark: { ...light, ...dark } };

// Every colour used for text, and every background it sits on.
const TEXT = ['--ink', '--ink-2', '--accent', '--error'];
const BACKGROUNDS = ['--paper', '--surface'];

for (const [theme, colors] of Object.entries(themes)) {
  const hex = (name) => {
    assert.match(colors[name] ?? '', /^#[0-9a-f]{6}$/, `${name} in the ${theme} theme`);
    return colors[name];
  };

  test(`annotation marks stand out from the traces' background, ${theme} theme`, () => {
    const ratio = contrast(hex('--event'), hex('--surface'));
    assert.ok(ratio >= 3, `--event is ${ratio.toFixed(2)}:1 on --surface`);
  });

  test(`text reads on every background, ${theme} theme`, () => {
    for (const text of TEXT) {
      for (const background of BACKGROUNDS) {
        const ratio = contrast(hex(text), hex(background));
        assert.ok(ratio >= 4.5, `${text} is ${ratio.toFixed(2)}:1 on ${background}`);
      }
    }
  });
}
