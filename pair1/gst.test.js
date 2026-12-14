const test = require('node:test'); const assert = require('node:assert');
const { totalWithGstPaise: t, formatPaise: f } = require('./gst');
test('AI examples', () => {
  assert.strictEqual(f(t(49900)), '588.82');
  assert.strictEqual(f(t(124975)), '1474.71');   // 1474.705 -> half-up
});
test('halves round up', () => {
  assert.strictEqual(f(t(125)), '1.48');         // 1.475
  assert.strictEqual(f(t(250)), '2.95');         // exact
  assert.strictEqual(f(t(850)), '10.03');        // 10.03 exact
  assert.strictEqual(t(25), 30);                 // 29.5 -> 30
});
test('edges', () => {
  assert.strictEqual(f(t(0)), '0.00');
  assert.strictEqual(f(t(1)), '0.01');           // 1.18 -> 1
  assert.strictEqual(f(t(10000)), '118.00');
  assert.throws(() => t(10.5)); assert.throws(() => t(-1)); assert.throws(() => t('100'));
});
test('exhaustive vs BigInt oracle', () => {
  for (let p = 0; p <= 2_000_000; p++) {
    const o = (BigInt(p) * 118n + 50n) / 100n;
    if (BigInt(t(p)) !== o) assert.fail('mismatch at ' + p);
  }
});
