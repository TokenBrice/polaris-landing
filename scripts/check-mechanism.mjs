// Run with: node scripts/check-mechanism.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const element = () => ({
  hidden: true, dataset: {}, handlers: {}, attributes: {},
  classList: { add() {}, remove() {}, toggle() {} },
  addEventListener(type, callback) { this.handlers[type] = callback; },
  setAttribute(name, value) { this.attributes[name] = value; },
  click() { this.handlers.click(); },
});
const steps = Array.from({ length: 5 }, (_, i) => {
  const step = element();
  const heading = { innerHTML: `Step ${i}`, replaceChildren(button) { step.button = button; } };
  const description = { textContent: `Description ${i}` };
  step.querySelector = selector => ({ h4: heading, p: description, button: step.button })[selector];
  return step;
});
const ids = Object.fromEntries(['flows', 'followFee', 'pauseFee', 'feeStatus'].map(id => [id, element()]));
ids.flows.querySelectorAll = () => steps;
const rise = element();
ids.flows.querySelector = selector => selector === '.mechanism__rise' ? rise : element();
const reduced = { ...element(), matches: false };
let pending;
const document = { ...element(), getElementById: id => ids[id], createElement: element };
runInNewContext(readFileSync(new URL('../mechanism.js', import.meta.url), 'utf8'), {
  document, matchMedia: () => reduced,
  setTimeout(callback) { pending = callback; return 1; },
  clearTimeout() { pending = undefined; },
});
assert.equal(ids.flows.dataset.step, 0);
ids.followFee.click();
assert.equal(ids.pauseFee.hidden, false);
assert.equal(ids.followFee.textContent, 'Following fee…');
for (let i = 1; i <= 4; i++) {
  pending();
  assert.equal(ids.flows.dataset.step, i);
  assert.equal(rise.textContent, i >= 3 ? 'strengthened 2x' : 'strengthened');
  assert.equal(steps[i].button.attributes['aria-pressed'], 'true');
}
assert.equal(ids.pauseFee.hidden, false, 'The final reward animation gets a full beat');
pending();
assert.equal(pending, undefined, 'Playback must stop after the final step');
assert.equal(ids.pauseFee.hidden, true);
ids.followFee.click();
assert.equal(ids.flows.dataset.step, 0, 'Replay resets the sequence');
assert.equal(rise.textContent, 'strengthened', 'Replay resets the floor label');
ids.pauseFee.click();
assert.equal(pending, undefined, 'Pause cancels the next step');
assert.match(ids.followFee.innerHTML, /Continue the journey/);
steps[2].button.click();
assert.equal(ids.flows.dataset.step, 2, 'Direct selection jumps to that step');
assert.equal(rise.textContent, 'strengthened');
reduced.matches = true;
ids.followFee.click();
assert.equal(ids.flows.dataset.step, 3);
assert.equal(rise.textContent, 'strengthened 2x');
assert.equal(pending, undefined, 'Reduced motion advances manually without autoplay');
console.log('Fee journey: playback, completion, replay, pause, selection and reduced motion passed.');
