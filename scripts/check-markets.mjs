// Run with: node scripts/check-markets.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const panels = ['usdp', 'goldp', 'yours'].map(name => ({ id: `market-${name}`, hidden: false }));
const buttons = panels.map(panel => ({
  attributes: { 'aria-controls': panel.id }, handlers: {},
  setAttribute(name, value) { this.attributes[name] = value; },
  getAttribute(name) { return this.attributes[name]; },
  addEventListener(type, callback) { this.handlers[type] = callback; },
}));
const selector = { hidden: true };
const root = {
  querySelectorAll: name => name === '.markets__choice' ? buttons : panels,
  querySelector: () => selector,
};
runInNewContext(readFileSync(new URL('../markets.js', import.meta.url), 'utf8'), {
  document: { getElementById: () => root },
});
assert.equal(selector.hidden, false, 'Controls appear after enhancement');
assert.deepEqual(panels.map(panel => panel.hidden), [false, true, true], 'USDp starts selected');
for (let i = 0; i < buttons.length; i++) {
  buttons[i].handlers.click();
  assert.deepEqual(panels.map(panel => panel.hidden), panels.map((_, n) => n !== i));
  assert.deepEqual(buttons.map(button => button.attributes['aria-pressed']), buttons.map((_, n) => String(n === i)));
}
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const panel of panels) {
  const tag = html.match(new RegExp(`<article[^>]*id="${panel.id}"[^>]*>`))?.[0];
  assert(tag && !/\bhidden\b/.test(tag), `${panel.id} must remain visible without JavaScript`);
}
console.log('Markets: initial state, all selections, pressed controls and no-JS content passed.');
