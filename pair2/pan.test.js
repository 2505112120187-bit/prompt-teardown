const test = require('node:test'); const assert = require('node:assert'); const crypto = require('node:crypto');
process.env.PAN_KEY_HEX = crypto.randomBytes(32).toString('hex');
const { encryptPan, decryptPan } = require('./pan');
const PAN = 'ABCDE1234F';
test('round trip', () => assert.strictEqual(decryptPan(encryptPan(PAN)), PAN));
test('same PAN -> different ciphertext', () => assert.notStrictEqual(encryptPan(PAN), encryptPan(PAN)));
test('tampered ciphertext rejected', () => {
  const b = Buffer.from(encryptPan(PAN), 'base64'); b[b.length - 1] ^= 1;
  assert.throws(() => decryptPan(b.toString('base64')));
});
test('wrong key rejected', () => {
  const t = encryptPan(PAN); process.env.PAN_KEY_HEX = crypto.randomBytes(32).toString('hex');
  assert.throws(() => decryptPan(t));
});
test('bad input / missing key', () => {
  assert.throws(() => encryptPan('abcde1234f')); assert.throws(() => encryptPan(''));
  delete process.env.PAN_KEY_HEX; assert.throws(() => encryptPan(PAN));
});
