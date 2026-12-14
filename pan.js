const crypto = require('node:crypto');
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const key = () => {
  const k = Buffer.from(process.env.PAN_KEY_HEX || '', 'hex');
  if (k.length !== 32) throw new Error('PAN_KEY_HEX must be 64 hex chars (32 bytes)');
  return k;
};
function encryptPan(pan) {
  if (!PAN_RE.test(pan)) throw new Error('invalid PAN format');
  const iv = crypto.randomBytes(12);                       // fresh IV every call
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([c.update(pan, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64'); // iv|tag|ct
}
function decryptPan(token) {
  const b = Buffer.from(token, 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}
module.exports = { encryptPan, decryptPan };
