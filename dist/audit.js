"use strict";
const Audit=(()=>{
const fields={inventory:['carrier','service_id','site','service_type','status','monthly_rate'], invoices:['month','carrier','service_id','amount']};
const types={
 inactive:{label:'Inactive service', color:'#2f63ef', explanation:'A service marked inactive still has a recurring charge.',action:'Verify the disconnect date and final bill with the site and carrier. Check for any remaining contractual obligations.',math:'All charges for this service in the selected month.'},
 over:{label:'Rate overage',color:'#0bb6a0',explanation:'The monthly charge exceeds the recorded rate.',action:'Check the signed rate, effective dates, and any approved changes before requesting a correction.',math:'Billed amount minus the recorded monthly rate.'},
 duplicate:{label:'Duplicate billing',color:'#f7ae3d',explanation:'More than one invoice line matches this service and month.',action:'Compare the charge descriptions and billing dates. Confirm the lines are not legitimate split charges.',math:'Total charges above one monthly rate, with a minimum of zero.'},
 unknown:{label:'Unmatched service',color:'#9374e9',explanation:'The carrier and service ID do not match an inventory entry.',action:'Locate the site owner and verify the carrier and service ID before considering cancellation.',math:'Excluded from savings until the service can be matched.'}
};
const norm=s=>s.trim().toLowerCase();
const key=r=>JSON.stringify([norm(r.carrier),norm(r.service_id)]);
const monthOK=s=>/^(19|20|21)\d{2}-(0[1-9]|1[0-2])$/.test(s);
function parse(text){
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const rows=[];let row=[],cell='',inside=false,closed=false;
 for(let i=0;i<=text.length;i++){
  let c=text[i]??'\n';
  if(inside){
   if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{inside=false;closed=true}}
   else cell+=c;
  } else if(c===','||c==='\n'){
   row.push(cell.trim());cell='';closed=false;
   if(row.length>80)throw Error('Too many columns. Use the template format.');
   if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
  }else if(c==='"'&&!cell&&!closed)inside=true;
  else if(closed||c==='"')throw Error('Check the quotation marks near record '+(rows.length+1)+'.');
  else cell+=c;
  if(rows.length>25001)throw Error('Use 25,000 records or fewer per file.');
 }
 if(inside)throw Error('The last quoted field is incomplete.');
 return rows;
}
function load(text,kind){
 const rows=parse(text), hdr=(rows.shift()||[]).map(norm), required=fields[kind];
 const missing=required.filter(s=>!hdr.includes(s));
 if(missing.length)throw Error('Missing columns: '+missing.join(', ')+'.');
 if(new Set(hdr).size!==hdr.length)throw Error('Remove duplicate column names.');
 if(!rows.length)throw Error('Add at least one record below the headers.');
 const keys=new Set();
 return rows.map((row,i)=>{
  function fail(m){throw Error('Record '+(i+1)+' — '+m)}
  if(row.length!==hdr.length)fail('The number of fields differs from the header.');
  const v={};
  for(const name of required){
   let value=row[hdr.indexOf(name)];
   if(!value||value.length>140||/[\x00-\x1F]/.test(value))fail('Check '+name+' (required, single line, 140 characters maximum).');
   if(name==='month'&&!monthOK(value))fail('Use YYYY-MM for month.');
   if(name==='status'){value=norm(value);if(!['active','inactive'].includes(value))fail('Status must be active or inactive.')}
   if(name==='amount'||name==='monthly_rate'){
    if(!/^\d{1,8}(\.\d{1,2})?$/.test(value))fail('Use a nonnegative USD amount without $ or commas, up to two decimal places.');
    value=Math.round(Number(value)*100);
   }
   v[name]=value;
  }
  if(kind==='inventory'){
   const id=key(v);if(keys.has(id))fail('Duplicate service ID for this carrier in inventory.');keys.add(id);
  }
  return v;
 });
}
function run(inventory,invoices){
 const lookup=new Map(inventory.map(r=>[key(r),r])), periods={};
 for(const line of invoices){
  const m=line.month,p=periods[m]??={month:m,lines:[],map:new Map(),total:0,findings:[]};
  const id=key(line), item=lookup.get(id);
  if(!p.map.has(id))p.map.set(id,{id:JSON.stringify([m,id]),service_id:line.service_id,carrier:line.carrier,month:m,item,lines:[],billed:0});
  const g=p.map.get(id);g.billed+=line.amount;g.lines.push(line);p.total+=line.amount;p.lines.push(line);
 }
 for(const p of Object.values(periods)){
  for(const g of p.map.values()){
   const r=g.item;
   const type=!r?'unknown':r.status==='inactive'&&g.billed>0?'inactive':g.lines.length>1?'duplicate':r.status==='active'&&g.billed>r.monthly_rate?'over':null;
   g.type=type;
   if(!type)continue;
   g.saving=r?Math.max(0,g.billed-(r.status==='inactive'?0:r.monthly_rate)):null;
   g.status='Open';g.note='';p.findings.push(g);
  }
  p.findings.sort((a,b)=>(b.saving??-1)-(a.saving??-1)||a.service_id.localeCompare(b.service_id));
  p.findings.forEach((g,index)=>{g.idx=index});
 }
 return {inventory,invoices,periods,months:Object.keys(periods).sort()};
}
function csv(rows){
 return '\uFEFF'+rows.map(row=>row.map(val=>{
  let v=String(val??'');
  if(typeof val==='string'&&/^[\s\uFEFF]*[=+@-]/.test(v))v="'"+v;
  return '"'+v.replaceAll('"','""')+'"';
 }).join(',')).join('\r\n');
}
function sample(){
 const cities=['Knoxville','Chattanooga','Nashville','Memphis','Cleveland','Athens','Johnson City','Maryville','Oak Ridge','Kingsport','Franklin','Brentwood','Cookeville','Smyrna','Murfreesboro','Alcoa','Morristown','Farragut','Hendersonville','Lebanon','Bristol','Collierville','Pigeon Forge','Sevierville','Crossville','Jackson','Gallatin','Columbia','Clarksville','Spring Hill','Greeneville','Dandridge','Dayton','Madisonville','Lenoir City','Sweetwater'];
 const providers=['Summit Fiber','Ridge Wireless','ValleyLink','Crest Telecom','Foothill Networks'];
 const services=['Fiber internet','Voice trunk','Business broadband','LTE backup','Managed WAN','Phone line'];
 const rates=[685,225,339,85,490,67];
 const inventory=[],invoices=[];
 for(let i=0;i<216;i++){
  const k=Math.floor(i/36);
  inventory.push({carrier:providers[(i*3+k)%5],service_id:['FBR','SIP','BB','LTE','WAN','TEL'][k]+'-'+(1032+i*13),site:cities[i%36]+', TN',service_type:services[k],status:'active',monthly_rate:(rates[k]+(i*17%9)*5)*100});
 }
 const inactive=[7,83,39,121,185,188,195,201,205,213];
 const duplicate=[145,90,60,120,190];
 const over=[3,10,101,106,80,145+11,182,160];
 for(const i of inactive)inventory[i].status='inactive';
 for(let j=0;j<6;j++){
  const month='2026-'+String(j+6).padStart(2,'0');
  for(let i=0;i<inventory.length;i++){
   const {carrier,service_id,monthly_rate}=inventory[i];
   if(i<36&&i>=36-[14,9,12,6,2,4][j])continue;
   if(inactive.includes(i)&&inactive.indexOf(i)>=6+j)continue;
   const extra=over.includes(i)&&over.indexOf(i)<4+j?(75+(i*17)%95)*100:0;
   invoices.push({month,carrier,service_id,amount:monthly_rate+extra});
   if(duplicate.indexOf(i)>=0&&duplicate.indexOf(i)<[1,3,2,3,5,5][j])invoices.push({month,carrier,service_id,amount:monthly_rate});
  }
  for(let n=0;n<3;n++)invoices.push({month,carrier:providers[n],service_id:'NET-'+(8011+n),amount:[39500,8200,15200][n]});
 }
 return {inventory,invoices};
}
function dataset(rows,kind){
 const cols=fields[kind];
 return csv([cols,...rows.map(r=>cols.map(c=>['monthly_rate','amount'].includes(c)?(r[c]/100).toFixed(2):r[c]))]);
}
return {key,types,load,run,csv,sample,dataset};
})();
if(typeof module!=='undefined')module.exports=Audit;
