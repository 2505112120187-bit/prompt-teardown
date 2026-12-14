// Re-creates what the removed crypto.createCipher(alg, password) did, to test the AI's "random IV" claim.
const crypto = require('node:crypto');
function evpBytesToKey(pw, keyLen, ivLen) { // OpenSSL EVP_BytesToKey, MD5, 1 round, no salt
  let d = Buffer.alloc(0), prev = Buffer.alloc(0);
  while (d.length < keyLen + ivLen) { prev = crypto.createHash('md5').update(Buffer.concat([prev, Buffer.from(pw)])).digest(); d = Buffer.concat([d, prev]); }
  return [d.subarray(0, keyLen), d.subarray(keyLen, keyLen + ivLen)];
}
const [k, iv] = evpBytesToKey('sikkabyte-kyc-2026', 32, 16);
const enc = (pan) => { const c = crypto.createCipheriv('aes-256-cbc', k, iv); return c.update(pan, 'utf8', 'hex') + c.final('hex'); };
console.log('run 1:', enc('ABCDE1234F')); console.log('run 2:', enc('ABCDE1234F'));
console.log('IV derived from password, identical every run:', iv.toString('hex'));
