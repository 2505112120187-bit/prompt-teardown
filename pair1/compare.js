const { totalWithGstPaise: t, formatPaise: f } = require('./gst');
const old = (fee) => (fee * 1.18).toFixed(2);
let bad = 0, first = [];
for (let p = 0; p <= 1_000_000; p++) { // fees up to Rs 10,000.00
  const a = old(p / 100), b = f(t(p));
  if (a !== b) { bad++; if (first.length < 5) first.push([p, a, b]); }
}
console.log('fees tested:', 1_000_001, 'original wrong:', bad);
console.log('first mismatches [paise, original, correct]:', JSON.stringify(first));
