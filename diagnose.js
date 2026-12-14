const SERVER = /^[A-Z]{5}[0-9]{4}[A-Z]$/;           // regex quoted in the 422 response
const normalise = (v) => v.trim().toLowerCase();    // client code as sent
const oldClient = (form) => Object.fromEntries(Object.entries(form).map(([k, v]) => [k, normalise(v)]));
// Synthetic PAN-shaped test values only (not a real person's).
const typed = ['QQQQQ0000Q', 'qqqqq0000q', '  QQQQQ0000Q ', 'QQQQQ0000Q\n'];
console.log('H1 "customer typed an invalid PAN": server regex on what customers type');
for (const t of typed) console.log(JSON.stringify(t).padEnd(16), 'raw valid:', SERVER.test(t.trim()));
console.log('\nH2 "client lowercases before sending": regex on body as sent by the client code');
for (const t of typed) { const b = oldClient({ pan: t }); console.log(JSON.stringify(t).padEnd(16), '->', JSON.stringify(b.pan).padEnd(14), 'passes:', SERVER.test(b.pan)); }
console.log('\nH3 "trailing newline / whitespace": regex on untrimmed input');
console.log('untrimmed with \\n:', SERVER.test('QQQQQ0000Q\n'), '(JS $ w/o m flag does not match before \\n)');
// the fix
const fixField = { pan: (v) => v.trim().toUpperCase().replace(/\s+/g, ''), default: (v) => v.trim() };
const newClient = (form) => Object.fromEntries(Object.entries(form).map(([k, v]) => [k, (fixField[k] || fixField.default)(v)]));
console.log('\nFIXED client:');
for (const t of typed) { const b = newClient({ pan: t, name: 'Some Name', email: 'A@B.com' }); console.log(JSON.stringify(t).padEnd(16), '->', JSON.stringify(b.pan), 'passes:', SERVER.test(b.pan), '| name kept as typed:', b.name); }
let ok = 0, fail = 0; // all-valid-PAN population under both clients
const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; const r = (s) => s[Math.floor(Math.random() * s.length)];
for (let i = 0; i < 10000; i++) { const p = Array.from({length:5},()=>r(L)).join('') + Array.from({length:4},()=>r('0123456789')).join('') + r(L);
  SERVER.test(oldClient({ pan: p }).pan) ? ok++ : fail++; }
console.log('\n10,000 VALID, upper-case PANs through the ORIGINAL client: accepted', ok, 'rejected', fail);
