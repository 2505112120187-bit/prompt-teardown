// Input: integer paise. Output: integer paise (total incl. 18% GST), rounded half-up.
const MAX = Math.floor(Number.MAX_SAFE_INTEGER / 118);
function totalWithGstPaise(feePaise) {
  if (!Number.isSafeInteger(feePaise) || feePaise < 0 || feePaise > MAX)
    throw new RangeError('feePaise must be a non-negative safe integer');
  return Math.floor((feePaise * 118 + 50) / 100); // exact integer maths, no floats
}
const formatPaise = (p) => `${Math.floor(p / 100)}.${String(p % 100).padStart(2, '0')}`;
module.exports = { totalWithGstPaise, formatPaise };
