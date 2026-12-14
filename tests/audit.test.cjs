const test=require('node:test'),assert=require('node:assert/strict'),A=require('../dist/audit.js');
const inv='carrier,service_id,site,service_type,status,monthly_rate\n';
const bill='month,carrier,service_id,amount\n';
function execute(records,charges){
 const inventory=A.load(inv+records,'inventory'),invoices=A.load(bill+charges,'invoices');
 return A.run(inventory,invoices).periods['2026-11'];
}
test('Demo CSV round trip, sorted review mapping, amounts and statuses across six months',()=>{
 const demo=A.sample();
 for(const k of ['inventory','invoices'])assert.deepEqual(A.load(A.dataset(demo[k],k),k),demo[k]);
 const s=A.run(demo.inventory,demo.invoices);
 assert.equal(s.months.length,6);
 for(const p of Object.values(s.periods))for(const g of p.findings){
  assert.equal(p.map.get(A.key(g)),p.findings[g.idx]);
  assert.equal(g.status,'Open');
 }
 const p=s.periods['2026-11'];
 assert.equal(p.findings.length,26);assert.equal(p.total,7262200);
 assert.equal(p.findings.reduce((a,g)=>a+g.saving,0),431800);
 assert.equal(p.findings[0].service_id,'FBR-1123');
});
test('Inactive overrides duplicates, unmatched never contributes to savings',()=>{
 const p=execute('B,1,"City, TN",voice,inactive,80','2026-11,b,1,50.10\n2026-11,B,1,35.20\n2026-11,c,1,60');
 assert.deepEqual(p.findings.map(g=>[g.type,g.saving]),[['inactive',8530],['unknown',null]]);
 assert.equal(p.total,14530);
});
test('Cases use cents, keep leading zeros, and group by carrier, ID and month',()=>{
 const p=execute('B,001,x,voice,active,0.10\nC,001,y,wan,active,20','2026-11,B,001,0.30\n2026-11,B,1,9.99\n2026-10,C,001,30\n2026-11,C,001,20');
 assert.deepEqual(p.findings.map(g=>[g.type,g.saving]),[['over',20],['unknown',null]]);
});
test('Multiple lines deduct the rate once and never project negative savings',()=>{
 const p=execute('B,1,x,voice,active,50\nB,2,x,wan,active,100','2026-11,B,1,50\n2026-11,B,1,59\n2026-11,B,2,40\n2026-11,B,2,45');
 assert.deepEqual(p.findings.map(g=>[g.type,g.saving]),[['duplicate',5900],['duplicate',0]]);
});
test('Input checks reject duplicate keys, invalid months and malformed prices',()=>{
 assert.throws(()=>A.load(inv+'B,1,x,t,Active,10\nb,1,y,t,inactive,20','inventory'),/Duplicate service/);
 for(const v of ['-1','1.000','1e4','3.50 USD','0x10',''])assert.throws(()=>A.load(bill+'2026-10,B,1,'+v,'invoices'));
 assert.throws(()=>A.load(bill+'2026-13,B,1,1','invoices'),/YYYY/);
 assert.throws(()=>A.load(bill+'2026-10,"B,1,1','invoices'),/quoted/);
 assert.throws(()=>A.load('a,b,c\n1,2,3','invoices'),/Missing/);
});
test('Quoted values, escaped quotes, BOM and reordered headers',()=>{
 const line=A.load('\uFEFFamount,service_id,carrier,month\r\n1.30,001,"Hill, ""B""",2026-01','invoices')[0];
 assert.equal(line.amount,130);assert.equal(line.carrier,'Hill, "B"');
});
test('Exports quote notes and neutralize spreadsheet formulas',()=>{
 assert.ok(A.csv([['=1+1','@test','+123',' -1']]).includes('"\'=1+1","\'@test","\'+123","\' -1"'));
});
