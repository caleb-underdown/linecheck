"use strict";
const $=s=>document.querySelector(s);
const paths={
 grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 flag:'M5 22V4Q9 1 13 4T21 4V15Q17 18 13 15T5 15',
 layers:'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
 receipt:'M5 22V2L8.5 4 12 2 15.5 4 19 2V22L15.5 20 12 22 8.5 20ZM9 9H15M9 13H15',
 upload:'M12 16V3M7 8 12 3 17 8M3 15V19Q3 21 5 21H19Q21 21 21 19V15',
 download:'M12 3V16M7 11 12 16 17 11M3 15V19Q3 21 5 21H19Q21 21 21 19V15',
 sliders:'M3 6H7M11 6H21M3 12H14M18 12H21M3 18H6M10 18H21M7 6a2 2 0 1 1 4 0 2 2 0 1 1-4 0M14 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0M6 18a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
 help:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M9 9a3 3 0 1 1 4 2.8Q12 12.3 12 14M12 17H12.1',
 down:'M6 9 12 15 18 9',menu:'M3 6H21M3 12H21M3 18H21',
 calendar:'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5M7 3V7M17 3V7M3 11H21',
 wallet:'M20 9V6H5A2 2 0 0 1 5 2H17V6M3 4V19Q3 21 5 21H20V16M22 11H16A2.5 2.5 0 0 0 16 16H22ZM17 13.5H17.1',
 dollar:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M15 8Q14 7 12 7C8 7 8 11 11 11.7L13 12.3C16.5 13 16 17 12 17Q10 17 8.5 15.5M12 5V7M12 17V19',
 trend:'M3 17 10 10 14 14 22 5M15 5H22V12',
 close:'M5 5 19 19M5 19 19 5',
 search:'M3 10a7 7 0 1 1 14 0 7 7 0 1 1-14 0M15 15 21 21'
};
const icon=k=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const fmt=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});
const cents=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const cash=n=>n==null?'—':(n%100?cents:fmt).format(n/100);
const dollars=n=>n==null?'':(n/100).toFixed(2);
const date=(m,short=false)=>new Date(m+'-01T12:00:00').toLocaleDateString('en-US',short?{month:'short'}:{month:'long',year:'numeric'});
const options=(list,val)=>list.map(([key,name])=>'<option value="'+esc(key)+'"'+(key===val?' selected':'')+'>'+esc(name)+'</option>').join('');
const select=(id,label,list,val,extra='')=>'<div class="select '+extra+'"><select id="'+id+'" aria-label="'+label+'">'+options(list,val)+'</select>'+icon('down')+'</div>';
const status=s=>'<span class="status '+s+'">'+s[0].toUpperCase()+s.slice(1)+'</span>';
const keyHTML=t=>'<span class="key"><span class="dot" style="--dot:'+Audit.types[t].color+'"></span>'+Audit.types[t].label+'</span>';
const sum=arr=>arr.reduce((a,g)=>a+(g.saving||0),0);
const parts=(label,v)=>'<div class="statline"><dt>'+label+'</dt><dd>'+esc(v)+'</dd></div>';
const view=$('#view'),dialog=$('#modal'),period=$('#period');
const pages={overview:'Audit overview',findings:'Findings',inventory:'Service inventory',invoices:'Invoices'};
let data,p,sample=true,page='overview',query='',filter='',state='',pageNo=0,span=6,toastTimer,selected=null,dirty=false;
function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;toastTimer=setTimeout(()=>$('#toast').textContent='',3500)}
function setData(source,demo){
 data=Audit.run(source.inventory,source.invoices);sample=demo;dirty=false;
 const ms=data.months.slice().reverse();
 period.innerHTML=options(ms.map(m=>[m,date(m)]),ms[0]);
 p=data.periods[ms[0]];
 $('#source').textContent=demo?'Sample data':'Imported data';
 $('#source').classList.toggle('real',!demo);
}
function clearFilters(){query='';filter='';state='';pageNo=0}
function route(){
 menu(false);clearFilters();
 const [dest,t]=location.hash.slice(1).split('/');
 if(dest==='content'){$('#content').focus();return}
 page=Object.hasOwn(pages,dest)?dest:'overview';
 if(page==='findings'&&Object.hasOwn(Audit.types,t)){filter=t;state='Open'}
 render();window.scrollTo(0,0);
}
function render(){
 $('#heading').textContent=pages[page];document.title=pages[page]+' | Linecheck';
 $('#badge').textContent=p.findings.filter(g=>g.status==='Open').length;
 document.querySelectorAll('[data-page]').forEach(a=>a.dataset.page===page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(page==='overview')overview();else listing();
}
function card(i,label,val,bottom){
 return '<div class="card"><div class="metricTop">'+label+'<span class="metricIcon c'+i+'">'+icon(['wallet','dollar','trend','layers'][i])+'</span></div><div class="value '+(val.length>10?'long':'')+'">'+val+'</div><div class="metricBottom">'+bottom+'</div></div>';
}
function historyMonths(){
 const visible=data.months.slice(0,data.months.indexOf(p.month)+1);
 return visible.slice(-span);
}
function overview(){
 const open=p.findings.filter(g=>g.status==='Open'),confirmed=sum(p.findings.filter(g=>g.status==='Confirmed')),potential=sum(open)+confirmed;
 const sites=new Set([...p.map.values()].filter(g=>g.item).map(g=>g.item.site));
 const prev=data.periods[data.months[data.months.indexOf(p.month)-1]];
 let delta=p.lines.length+' invoice lines';
 if(prev&&prev.total){
  const change=(p.total/prev.total-1)*100;
  delta='<span class="'+(change>0?'rise':'green')+'">'+(change>0?'+':'')+change.toFixed(1)+'%</span> vs. '+date(prev.month,true)+' '+prev.month.slice(0,4);
 }
 const groups=Object.entries(Audit.types).map(([k,v])=>[k,v,open.filter(g=>g.type===k).length]);
 const segments=[];let cursor=0;
 for(const [,v,n] of groups){
  if(!n)continue;
  const end=cursor+360*n/open.length,gap=n===open.length?0:Math.min(2,(end-cursor)*.1);
  segments.push(v.color+' '+cursor+'deg '+(end-gap)+'deg','#fff '+(end-gap)+'deg '+end+'deg');cursor=end;
 }
 const legend=groups.map(([k,v,n])=>'<a href="#findings/'+k+'" class="legendrow"><span class="dot" style="--dot:'+v.color+'"></span>'+v.label+'<b>'+n+'</b></a>').join('');
 const ranges=[3,6,12];
 const available=data.months.indexOf(p.month)+1;
 const trendControl=available>3?select('range','Billing periods shown',ranges.filter(v=>v<=6||available>6).map(v=>[String(v),'Last '+Math.min(v,available)+' months']),String(span),'chartSelect'):'';
 view.innerHTML='<div class="cards">'+
 card(0,'Monthly spend',cash(p.total),delta)+
 card(1,'Potential savings',cash(potential),(p.total?potential*100/p.total:0).toFixed(1)+'% of monthly spend')+
 card(2,'Annualized savings',cash(potential*12),confirmed?cash(confirmed*12)+' confirmed':'12-month projection')+
 card(3,'Services audited',p.map.size.toLocaleString('en-US'),sites.size+' matched location'+(sites.size===1?'':'s'))+
 '</div><div class="charts"><section class="panel"><div class="panelHead"><h2>Spend trend</h2>'+trendControl+'</div><div class="trend"><div class="plot" id="plot"></div></div></section>'+
 '<section class="panel"><div class="panelHead"><h2>Findings by type</h2></div><div class="breakdown"><div class="ring" style="background:'+(segments.length?'conic-gradient('+segments.join(',')+')':'#eaf0f9')+'"><div class="center"><strong>'+open.length+'</strong>Open</div></div><div class="legend">'+legend+'</div></div></section></div>'+
 '<section class="panel list"><div class="panelHead"><h2>Top findings</h2><a class="link" href="#findings">View all findings</a></div>'+findingRows(open.slice(0,5),'No open findings for this period.')+'</section>';
 view.insertAdjacentHTML('beforeend','<section class="ins"><h2>Savings review</h2><p>Monthly estimates by carrier exclude dismissed findings. Realized credits are one-time amounts entered from an adjusted bill.</p><div class="grid4">'+
 ['Open estimates','Confirmed estimates','Annual potential','Realized credits'].map((n,i)=>'<div>'+n+'<strong>'+cash([sum(open),confirmed,potential*12,p.findings.reduce((a,g)=>a+(g.credit||0),0)][i])+'</strong></div>').join('')+'</div>'+
 [...new Set(p.findings.map(g=>g.carrier))].map(c=>[c,sum(p.findings.filter(g=>g.carrier===c&&g.status!=='Dismissed'))]).sort((a,b)=>b[1]-a[1]).map(([c,v])=>'<div class="pair">'+esc(c)+'<b>'+cash(v)+'</b></div>').join('')+
 (sample&&p.findings.length?'<h3>Try a review</h3><p>Open the largest estimate, compare the invoice with inventory and record a decision. Export the report to keep your work. Only enter a credit after it appears on a bill.</p><button class="btn primary" data-do="demoReview">Start review · '+esc(p.findings[0].service_id)+'</button>':'')+'</section>');
 draw();if($('#range'))$('#range').onchange=e=>{span=+e.target.value;draw()};
}
function draw(){
 const plot=$('#plot');if(!plot)return;
 const ms=historyMonths(),vals=ms.map(m=>data.periods[m].total/100),W=plot.clientWidth,H=plot.clientHeight;
 if(!W)return;
 const max=Math.max(...vals),min=Math.min(...vals),gap=Math.max(0.04,max-min,max*.065);
 const mag=10**Math.floor(Math.log10(gap/4));
 const step=([1,1.25,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*mag>=gap/4)||10)*mag;
 const lo=Math.max(0,Math.floor(min/step-.15)*step);
 const ticks=Math.max(4,Math.ceil((max-lo)/step+.15));
 const hi=lo+ticks*step;
 const compact=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2,style:'currency',currency:'USD',minimumFractionDigits:0});
 const left=Math.max(41,...Array.from({length:ticks+1},(_,i)=>compact.format(Math.max(0,hi-i*step)).length*7+14)),right=17,top=15,base=H-33;
 const X=i=>ms.length===1?(left+W-right)/2:left+(W-left-right)*i/(ms.length-1);
 const Y=v=>base-(v-lo)/(hi-lo)*(base-top);
 let art='<svg viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><defs><linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#3775ff" stop-opacity=".23"/><stop offset="1" stop-color="#3775ff" stop-opacity=".015"/></linearGradient></defs>';
 for(let i=0;i<=ticks;i++){
  const v=lo+i*step,y=Y(v);
  art+='<path d="M'+left+' '+y+' H'+(W-right)+'" stroke="#dae2ef" stroke-dasharray="4 4"/><text x="'+(left-11)+'" y="'+(y+4)+'" font-size="12" fill="#677792" text-anchor="end">'+compact.format(v)+'</text>';
 }
 let line='M'+X(0)+' '+Y(vals[0]),points='';
 ms.forEach((m,i)=>{
  const x=X(i),y=Y(vals[i]);
  if(i){const d=(x-X(i-1))*.36;line+=' C'+(X(i-1)+d)+' '+Y(vals[i-1])+' '+(x-d)+' '+y+' '+x+' '+y}
  if(i===ms.length-1||(ms.length-1-i)%Math.ceil(ms.length/(W<480?6:10))===0)art+='<text x="'+x+'" y="'+(H-7)+'" fill="#677792" font-size="12.5" text-anchor="middle">'+date(m,true)+'</text>';
  const title=date(m)+' · '+cash(Math.round(vals[i]*100));
  points+='<button class="hoverpoint" data-month="'+m+'" style="left:'+x+'px;top:'+y+'px" aria-label="View '+title+'"><span class="tip">'+title+'</span></button>';
 });
 plot.innerHTML=art+'<path fill="url(#shade)" d="'+line+' L'+X(ms.length-1)+' '+base+' H'+X(0)+'Z"/><path d="'+line+'" fill="none" stroke="#2f67ee" stroke-width="3" stroke-linecap="round"/></svg>'+points;
}
new ResizeObserver(()=>{if($('#plot'))draw()}).observe(view);
function wrapTable(head,body,cls=''){
 return '<div class="tablewrap"><table class="'+cls+'"><thead><tr>'+head.map(h=>'<th class="'+(h.startsWith('~')?'right':'')+'">'+h.replace(/^~/,'')+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
}
const noRows=(str='No records match your filters.')=>'<div class="noData"><strong>'+str+'</strong></div>';
function findingRows(list,empty){
 if(!list.length)return noRows(empty);
 return wrapTable(['Service ID','Carrier','Finding','~Monthly savings','Status','<span aria-label="Action"></span>'],list.map(g=>{
  const i=g.idx;
  return '<tr data-row="'+i+'"><td class="wrap"><b>'+esc(g.service_id)+'</b><small>'+esc(g.item?.site||'Site unknown')+'</small></td><td class="wrap">'+esc(g.carrier)+'</td><td>'+keyHTML(g.type)+'</td><td class="right"><b>'+cash(g.saving)+'</b></td><td>'+status(g.status)+'</td><td class="right"><button class="link" aria-label="Review '+esc(g.service_id)+'">Review</button></td></tr>';
 }).join(''),'findingsTable');
}
function listing(){
 const findings=page==='findings',inv=page==='inventory';
 const choices=findings?Object.entries(Audit.types).map(([k,v])=>[k,v.label]):[...new Set((inv?data.inventory:p.lines).map(r=>r.carrier))].sort().map(v=>[v,v]);
 const values=findings?['Open','Confirmed','Dismissed']:inv?['Active','Inactive']:['Flagged','Clear'];
 const desc=findings?
 [['Open',p.findings.filter(g=>g.status==='Open').length],['Pending / mo',cash(sum(p.findings.filter(g=>g.status==='Open')))],['Confirmed / mo',cash(sum(p.findings.filter(g=>g.status==='Confirmed')))]]:
 inv?[['Services',data.inventory.length],['Active',data.inventory.filter(r=>r.status==='active').length],['Inactive',data.inventory.filter(r=>r.status==='inactive').length]]:
 [['Invoice lines',p.lines.length],['Carriers',choices.length],['Monthly spend',cash(p.total)]];
 view.innerHTML='<div class="panel summary">'+desc.map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('')+'<button class="link" data-do="'+(findings?'rules':'download')+'">'+(findings?'Audit rules':'Download CSV')+'</button></div>'+
 '<section class="panel list"><div class="panelHead"><h2 id="matches"></h2><button class="link" data-do="clear">Reset filters</button></div><div class="filters"><label class="search">'+icon('search')+'<input aria-label="Search records" type="search" id="q" placeholder="Search services, sites, carriers…" value="'+esc(query)+'"></label>'+
 select('filter',findings?'Finding type':'Carrier',[['',findings?'All types':'All carriers'],...choices],filter)+select('state','Status',[['','All statuses'],...values.map(v=>[v,v])],state)+'</div><div id="rows"></div></section>'+
 '<p class="note">'+(findings?'Unmatched charges have no estimate. Confirmed amounts reflect your review, not verified credits.':inv?'One inventory snapshot is used across all billing months.':'Each row represents a recurring charge. Reviews apply to the whole service for this month.')+'</p>';
 $('#q').oninput=e=>{query=e.target.value;pageNo=0;rows()};
 $('#filter').onchange=e=>{filter=e.target.value;pageNo=0;rows()};
 $('#state').onchange=e=>{state=e.target.value;pageNo=0;rows()};
 rows();
}
function records(){
 const q=query.trim().toLowerCase(),findings=page==='findings',inv=page==='inventory';
 const list=findings?p.findings:inv?data.inventory:p.lines;
 return list.filter(r=>{
  if(filter&&(findings?r.type:r.carrier)!==filter)return false;
  const g=findings?r:p.map.get(Audit.key(r)),item=inv?r:g.item;
  const mark=findings?r.status:inv?r.status:g.type?'Flagged':'Clear';
  if(state&&state.toLowerCase()!==mark.toLowerCase())return false;
  return !q||[r.service_id,r.carrier,item?.site,item?.service_type,r.note,Audit.types[g?.type]?.label].join(' ').toLowerCase().includes(q);
 });
}
function rows(){
 const filtered=records(),size=10,start=pageNo*size,list=filtered.slice(start,start+size),end=start+list.length;
 const inv=page==='inventory',findings=page==='findings';
 $('#matches').textContent=filtered.length.toLocaleString()+' '+(filtered.length===1?(inv?'service':findings?'finding':'invoice line'):(inv?'services':findings?'findings':'invoice lines'));
 let html=list.length?findings?findingRows(list):wrapTable(inv?['Service ID','Site','Carrier','Service type','~Rate / mo','Status']:['Service ID','Site','Carrier','~Amount','Finding',''],list.map(r=>{
  const g=p.map.get(Audit.key(r)),item=inv?r:g.item;
  return '<tr'+(!inv&&g.type?' data-row="'+g.idx+'"':'')+'><td class="wrap"><b>'+esc(r.service_id)+'</b></td><td class="wrap">'+esc(item?.site||'Unknown')+'</td><td class="wrap">'+esc(r.carrier)+'</td>'+(inv?'<td class="wrap">'+esc(r.service_type)+'</td><td class="right">'+cash(r.monthly_rate)+'</td><td>'+status(r.status)+'</td>':'<td class="right">'+cash(r.amount)+'</td><td>'+(g.type?keyHTML(g.type):status('clear'))+'</td><td>'+(g.type?'<button class="link">Review</button>':'')+'</td>')+'</tr>';
 }).join('')):noRows();
 if(filtered.length)html+='<div class="pager"><span>'+(start+1)+'–'+end+' of '+filtered.length+'</span><div class="pagebtns"><button class="btn" data-do="prev" '+(pageNo?'':'disabled')+'>Previous</button><button class="btn" data-do="next" '+(end<filtered.length?'':'disabled')+'>Next</button></div></div>';
 $('#rows').innerHTML=html;
}
function modal(title,body,foot='<button class="btn primary" data-do="close">Done</button>'){
 dialog.innerHTML='<div class="modalHead"><h2 id="title">'+title+'</h2><button class="close" data-do="close" aria-label="Close">'+icon('close')+'</button></div><div class="modalBody">'+body+'</div><div class="modalFoot">'+foot+'</div>';
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
const cancel='<button class="btn" data-do="close">Cancel</button>';
function review(g){
 selected=g;
 const t=Audit.types[g.type];
 const lines=g.lines.slice(0,6).map(l=>cash(l.amount)).join(' + ')+(g.lines.length>6?' + …':'');
 modal('Review finding','<div class="detailhead"><strong>'+esc(g.service_id)+'</strong>'+status(g.status)+'</div>'+
 keyHTML(g.type)+'<p>'+t.explanation+'</p><div class="info"><dl>'+
 parts('Billing month',date(g.month))+parts('Carrier',g.carrier)+parts('Site',g.item?.site||'Unknown')+parts('Service',g.item?.service_type||'Not in inventory')+
 (g.lines.length>1?parts(g.lines.length+' lines',lines):'')+parts('Billed total',cash(g.billed))+parts('Recorded rate',cash(g.item?.monthly_rate))+parts('Potential / month',cash(g.saving))+parts('Annualized',g.saving==null?'—':cash(g.saving*12))+
 '</dl></div><h3>What to verify</h3><p>'+t.action+'</p><div style="margin-top:18px"><h3 id="decision">Review status</h3><div class="decision" role="radiogroup" aria-labelledby="decision">'+['Open','Confirmed','Dismissed'].map(v=>'<label><input type="radio" name="decision" value="'+v+'" '+(g.status===v?'checked':'')+'>'+v+'</label>').join('')+'</div></div>'+
 '<label for="credit"><b>Realized credit in USD · confirmed only</b></label><input style="padding:10px;width:100%;margin-bottom:12px" id="credit" type="number" step="0.01" min="0" max="99999999" value="'+((g.credit||0)/100)+'"><label for="note"><b>Review notes</b></label><textarea maxlength="800" rows="3" id="note" placeholder="Add evidence or follow-up steps…">'+esc(g.note)+'</textarea><p class="note">Changes last for this session. Export the report before reloading.</p>',cancel+'<button data-do="save" class="btn primary">Save review</button>');
}
function rules(){
 modal('Audit rules','<section><p>Linecheck groups monthly charges by carrier and service ID, ignoring case and outer spaces. Each group gets the first applicable finding below.</p></section>'+
 ['unknown','inactive','duplicate','over'].map(k=>{const t=Audit.types[k];return '<section>'+keyHTML(k)+'<p>'+t.explanation+'</p><p class="note"><b>Savings estimate</b> · '+t.math+'</p></section>'}).join('')+
 '<section><h3>Projected savings</h3><p>Potential savings combine open and confirmed estimates. Dismissed findings are excluded. The annual projection multiplies this month’s estimate by 12, assuming stable rates and no termination fees. Verify actual credits separately.</p></section>');
}
function guide(){
 modal('Using Linecheck','<section><h3>Start with a billing month</h3><p>The demo uses fictional locations, carriers, and bills. Select a month at the top or click a point on the trend. The chart shows the last available billing periods.</p></section>'+
 '<section><h3>Review the exceptions</h3><p>Choose a finding type or open Findings. Check each flagged service against the original bill. Confirm a valid issue or dismiss a false positive. You can change your decision at any time in this session.</p></section>'+
 '<section><h3>Run your own audit</h3><p>Download the two example CSVs under Import data. Use one recurring monthly line per service and the same carrier and ID in both files. Exclude taxes, usage fees, one-time items, and credits. Compare historical months only if the inventory snapshot applies to them.</p></section>'+
 '<section><h3>Keep your results</h3><p>Imported files and edits stay in this tab’s memory. Reloading restores the sample. Export each month’s report before leaving. Reports contain the original IDs and any notes you add.</p></section>',
 '<button class="btn" data-do="rules">Audit rules</button><button class="btn primary" data-do="import">Import data</button>');
}
function download(text,file){
 const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='linecheck-'+file+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
}
function importBox(){
 modal('Import data','<p>Compare two CSV files locally in your browser. Use recurring charges in USD, excluding taxes and one-time fees.</p>'+
 ['inventory','invoices'].map(k=>'<div class="filehead"><label for="'+k+'"><b>'+(k==='inventory'?'Service inventory':'Invoice lines')+'</b></label><button class="link" data-template="'+k+'">Sample CSV</button></div><input id="'+k+'" type="file" accept=".csv,text/csv">').join('')+
 '<details><summary>Required columns and format</summary><p><b>Inventory</b><br>carrier, service_id, site, service_type, status, monthly_rate</p><p>Use active or inactive for status. Each carrier and service ID pair must be unique.</p><p><b>Invoices</b><br>month, carrier, service_id, amount</p><p>Use YYYY-MM for the month. Multiple lines for a service in one month trigger a review. One inventory snapshot applies to all months.</p><p>Use UTF-8, comma-separated columns, and nonnegative amounts like 125.50. Up to 25,000 rows and 5 MB per file. Extra columns are ignored.</p></details>'+
 '<div class="info"><strong>Session only</strong><p>Running a new audit replaces the current data and reviews. Export anything you need first. Reloading restores the demo.</p></div><div class="error" role="alert" id="error"></div>',
 (sample?'':'<button class="link" data-do="reset">Restore demo</button>')+cancel+'<button class="btn primary" id="run" data-do="run">Run audit</button>');
}
async function importFiles(){
 const button=$('#run');button.disabled=true;
 try{
  const items={};
  for(const k of ['inventory','invoices']){
   const file=$('#'+k).files[0];const kind=k==='inventory'?'Inventory':'Invoices';
   if(!file)throw Error('Select a CSV for '+k+'.');
   if(file.size>5000000)throw Error(kind+' exceeds 5 MB.');
   try{items[k]=Audit.load(await file.text(),k)}catch(e){throw Error(kind+' — '+e.message)}
   if(!dialog.open||!button.isConnected)return;
  }
  setData(items,false);dialog.close();home();toast('Audit complete. '+p.findings.length+' findings in '+date(p.month)+'.');
 }catch(e){if(button.isConnected){$('#error').textContent=e.message;button.disabled=false;$('#error').scrollIntoView({block:'nearest'})}}
}
function home(){span=6;if(location.hash==='#overview')route();else location.hash='overview'}
function report(){
 const eligible=p.findings.filter(g=>g.status!=='Dismissed');
 modal('Export audit report','<p>Include all findings for '+date(p.month)+', regardless of the current filters. The CSV includes review notes, decisions, charges, and estimated savings in USD.</p><div class="info"><dl>'+
 parts('Data source',sample?'Fictional demo':'Imported CSVs')+parts('Findings',p.findings.length)+parts('Monthly spend',cash(p.total))+parts('Potential / month',cash(sum(eligible)))+parts('Confirmed / month',cash(sum(eligible.filter(g=>g.status==='Confirmed'))))+'</dl></div><p>Dismissed items contribute zero savings. Unmatched items have blank estimates.</p>',cancel+'<button data-do="report" class="btn primary">'+icon('download')+'Download CSV</button>');
}
function exportReport(){
 const rows=[['month','data_source','carrier','service_id','site','service_type','inventory_status','monthly_rate_usd','invoice_lines','billed_usd','finding','review_status','monthly_estimate_usd','annualized_estimate_usd','realized_credit_usd','notes']];
 for(const g of p.findings){
  const est=g.saving==null?null:g.status==='Dismissed'?0:g.saving;
  rows.push([g.month,sample?'fictional':'imported',g.carrier,g.service_id,g.item?.site,g.item?.service_type,g.item?.status,dollars(g.item?.monthly_rate),g.lines.length,dollars(g.billed),Audit.types[g.type].label,g.status,dollars(est),dollars(est==null?null:est*12),dollars(g.credit||0),g.note]);
 }
 download(Audit.csv(rows),'audit-'+p.month+(sample?'-demo':''));dialog.close();
}
function menu(open){
 document.body.classList.toggle('navOpen',open);$('#menu').setAttribute('aria-expanded',String(open));
 $('.main').inert=open;
 if(open)$('#rail a').focus();else if(innerWidth<=1080&&$('#rail').contains(document.activeElement))$('#menu').focus();
}
$('#menu').onclick=()=>menu(true);$('#scrim').onclick=()=>menu(false);
window.matchMedia('(max-width:1080px)').addEventListener('change',()=>menu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open)menu(false)});
period.onchange=()=>{p=data.periods[period.value];span=6;clearFilters();render()};
const actions={
 demoReview:()=>review(p.findings[0]),
 guide,rules,import:importBox,run:importFiles,export:report,report:exportReport,
 close:()=>dialog.close(),
 clear:()=>{clearFilters();listing()},
 next:()=>{pageNo++;rows();window.scrollTo(0,0)},
 prev:()=>{pageNo--;rows();window.scrollTo(0,0)},
 download:()=>download(Audit.dataset(records(),page),page+'-'+p.month),
 save:()=>{
  const field=$('#credit');field.setCustomValidity(+field.value>0&&$('input[name=decision]:checked').value!=='Confirmed'?'Confirm the finding or clear its credit.':'');if(!field.reportValidity())return;
  selected.credit=Math.round(+field.value*100);
  selected.note=$('#note').value.trim();selected.status=$('input[name=decision]:checked').value;dirty=true;
  dialog.close();if(page!=='overview'&&pageNo*10>=records().length)pageNo=Math.max(0,pageNo-1);render();toast('Review saved for this session.');
 },
 reset:()=>modal('Restore sample data?','<p>This removes imported records and all review decisions from this tab.</p>',cancel+'<button class="btn primary" data-do="restore">Restore demo</button>'),
 restore:()=>{setData(Audit.sample(),true);dialog.close();home()}
};
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-do]'),row=e.target.closest('[data-row]'),month=e.target.closest('[data-month]'),tmp=e.target.closest('[data-template]'),link=e.target.closest('a[href^="#"]');
 if(btn){menu(false);actions[btn.dataset.do]()}
 else if(row)review(p.findings[+row.dataset.row]);
 else if(month){period.value=month.dataset.month;period.onchange()}
 else if(tmp){const k=tmp.dataset.template;download(Audit.dataset(Audit.sample()[k],k),'sample-'+k)}
 else if(link){menu(false);if(link.hash===location.hash)route()}
});
window.addEventListener('hashchange',route);
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
setData(Audit.sample(),true);route();
