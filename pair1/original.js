const feeWithGst = (fee) => (fee * 1.18).toFixed(2);
const cases = [[499,'588.82'],[1249.75,'1474.71'],[1.005,'1.01 (claimed for (1.005).toFixed(2))'],[0.5,'-'],[100,'-'],[2.5,'-'],[1.25,'-'],[8.5,'-'],[10.075,'-']];
for (const [i,c] of cases) console.log(i, 'claimed', c, 'actual', feeWithGst(i));
console.log('(1.005).toFixed(2) =', (1.005).toFixed(2));
console.log('(2.5).toFixed(0) =', (2.5).toFixed(0), ' (1.45).toFixed(1)=',(1.45).toFixed(1), ' (8.345).toFixed(2)=',(8.345).toFixed(2));
console.log('exact 1.005 in binary:', (1.005).toFixed(20));
console.log('499*1.18 =', 499*1.18, ' 1249.75*1.18 =', 1249.75*1.18);
