const crypto = require('crypto');
const KEY = 'sikkabyte-kyc-2026';
function encryptPan(pan) {
  const cipher = crypto.createCipher('aes-256-cbc', KEY);
  return cipher.update(pan, 'utf8', 'hex') + cipher.final('hex');
}
console.log(typeof crypto.createCipher);
console.log(encryptPan('ABCDE1234F'));
