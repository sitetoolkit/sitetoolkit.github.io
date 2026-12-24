/* Druk Quantity Calculator: calculators for the separate pages. Same formulas as the main page. */
{
const $=id=>document.getElementById(id);
const fmt=(n,d=0)=>isFinite(n)?n.toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const num=id=>{const v=parseFloat($(id).value);return isFinite(v)&&v>0?v:0};
const store={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* which tool is on this page */
const PAGE=document.body.dataset.page,HAS={mat:!!$('mU'),emi:!!$('eP'),conv:!!$('uV'),check:!!$('kList')};
const KINDS=(document.body.dataset.kinds||'').split(' ');
const saved=store.get('stk-'+PAGE,{});
/* concrete elements: [code, label, unit type, default in ft/in] */
const EL={
 slab:{label:'Slab',steel:1,f:[['L','Length','len',20],['W','Width','len',15],['T','Thickness','thk',5]],vol:g=>g.L*g.W*g.T},
 column:{label:'Column',steel:2,f:[['B','Column width','thk',12],['D','Column depth','thk',12],['H','Height','len',10],['N','Number of columns','n',4]],vol:g=>g.B*g.D*g.H*g.N},
 beam:{label:'Beam',steel:1.5,f:[['B','Beam width','thk',10],['D','Beam depth (overall)','thk',15],['L','Length','len',15],['N','Number of beams','n',4]],vol:g=>g.B*g.D*g.L*g.N},
 footing:{label:'Footing',steel:0.8,f:[['L','Length','len',5],['W','Width','len',5],['T','Thickness','thk',15],['N','Number of footings','n',4]],vol:g=>g.L*g.W*g.T*g.N},
 stair:{label:'Staircase',steel:1,f:[['N','Number of steps','n',10],['R','Riser (step height)','thk',6],['G','Tread (step depth)','thk',10],['W','Stair width','len',3.5],['T','Waist slab thickness','thk',5]],vol:g=>g.W*(g.T*Math.hypot(g.N*g.G,g.N*g.R)+g.N*0.5*g.G*g.R)}};
if($('cGroups')){const m=saved.mU==='m',dv=(t,v)=>!m||t==='n'?v:+(t==='len'?v*0.3048:v*25.4).toFixed(3);
 $('cGroups').innerHTML=Object.entries(EL).map(([k,e])=>`<div class="fields" data-for="${k}">${e.f.map(([c,l,t,v])=>`<div><label for="c${k}${c}">${l}${t==='n'?'':` (<span data-u="${t}">${t==='len'?(m?'m':'ft'):(m?'mm':'inch')}</span>)`}</label><input id="c${k}${c}" type="number" inputmode="${t==='n'?'numeric':'decimal'}" min="0" value="${dv(t,v)}"></div>`).join('')}<div><label for="c${k}S">Steel (% of volume)</label><input id="c${k}S" type="number" inputmode="decimal" min="0" step="0.1" value="${e.steel}"></div></div>`).join('')}
document.querySelectorAll('main input[id]:not(#kText), main select[id]:not(#kGroup):not(#uF):not(#uT):not(#eC)').forEach(el=>{if(saved[el.id]!=null)el.value=saved[el.id]});
if($('bT')&&!$('bT').value)$('bT').value='0.2';
const remember=()=>{const o={};document.querySelectorAll('main input[id]:not(#kText):not([data-k]), main select[id]:not(#kGroup)').forEach(el=>o[el.id]=el.value);o.kind=kind;o.cat=cat;o.ded=ded;o.pded=pded;store.set('stk-'+PAGE,o)};

/* deductions: [name, first size label, second size label, default sizes in ft] */
const DT={door:['Door','Width','Height',3,7],window:['Window','Width','Height',4,4],column:['Column','Width','Height',1,'H'],beam:['Beam','Length','Depth','L',1],lintel:['Lintel','Length','Depth',5,0.5],other:['Other','Width','Height',2,2]};
const PT={door:['Door','Width','Height',3,7],window:['Window','Width','Height',4,4],vent:['Ventilator','Width','Height',2,1.5],pass:['Open passage','Width','Height',4,7],bare:['Not plastered','Length','Height',10,3]};
const clean=(a,T)=>(Array.isArray(a)?a:[]).filter(d=>d&&Object.hasOwn(T,d.t)).map(d=>({t:d.t,n:d.n,a:d.a,b:d.b}));
const ded=clean(saved.ded,DT),pded=clean(saved.pded,PT);
const pos=v=>{v=parseFloat(v);return isFinite(v)&&v>0?v:0};
/* brick wall, IS 1200 part 3: openings up to 0.1 m² each are not deducted. e = area of one in m² */
function brickCut(d,e){const small=['door','window','other'].includes(d.t)&&e>0&&e<=0.1+1e-9;return {cut:small?0:e,how:small?'Up to 0.1 m² each: not deducted':''}}
/* plaster, IS 1200 part 12: the size of one opening decides the deduction. a, b in m; both = plaster on both faces */
function plasCut(d,a,b,face,frame,side){
 const e=a*b,both=face==='both',faces=both?2:1;if(!e)return {cut:0,add:0,how:''};
 if(d.t==='bare')return {cut:e,add:0,how:'Deducted in full, on one face'};
 if(d.t==='pass')frame='mid';
 if(e<=0.5+1e-9)return {cut:0,add:0,how:'Up to 0.5 m² each: not deducted'};
 if(e<=3+1e-9){const f=frame==='full'?faces:both||frame==='near'?1:face==='diff'&&frame==='mid'?0.5:0;
  return {cut:e*f,add:0,how:'0.5 to 3 m² each: '+(f===2?'both faces deducted':f===0.5?'half deducted on this face':f===0?'no deduction on this face':both?'one face deducted, sides not added':'deducted on this face, sides not added')}}
 const w=frame==='full'?0:side,run=2*b+a*(d.t==='window'||d.t==='vent'?2:1);
 return {cut:e*faces,add:run*w,big:frame!=='full',how:'Above 3 m² each: '+(both?'both faces':'this face')+' deducted'+(w?', sides added':'')};
}

/* materials */
const FT=0.3048,BAG=0.0347,CFT=35.315,SQFT=0.09290304;
let kind=KINDS.includes(saved.kind)?saved.kind:KINDS[0];
const isM=()=>$('mU').value==='m';
const L=id=>num(id)*(isM()?1:FT);
const LBL={len:['ft','m'],thk:['inch','mm'],area:['sq ft','m²']};
const two=(a,ua,b,ub,da=1,db=2)=>`${fmt(a,da)} ${ua} <span class="sub">(${fmt(b,db)} ${ub})</span>`;
const cemTxt=bags=>two(bags,'bags',bags*50,'kg',1,0);
const volTxt=m3=>two(m3*CFT,'cft',m3,'m³',1,2);
function showCuts(p,arr,cuts){document.querySelectorAll('#'+p+'List .drow').forEach((el,i)=>{const d=arr[i];if(!d)return;
 el.querySelector('[data-sum]').textContent=fmt(pos(d.n)*pos(d.a)*pos(d.b),isM()?2:1)+' '+LBL.area[isM()?1:0];
 const h=el.querySelector('.dhow');h.textContent=cuts[i].how;h.hidden=!cuts[i].how})}
function mat(){
 if(!HAS.mat)return;
 document.querySelectorAll('[data-u]').forEach(s=>s.textContent=LBL[s.dataset.u][isM()?1:0]);
 document.querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('on',b.dataset.kind===kind));
 document.querySelectorAll('.fields[data-for]').forEach(f=>f.hidden=!(f.dataset.for===kind||(f.dataset.for==='cshared'&&EL[kind])));
 let big,label,rows=[];
 if(kind==='brick'){
  const cu=$('bT').value==='custom';$('bTcWrap').hidden=!cu;
  const w=1+num('bW')/100,t=cu?num('bTc')*(isM()?0.001:0.0254):+$('bT').value,s=+$('bMix').value;
  const G=L('bL')*L('bH'),k=isM()?1:FT,cuts=ded.map(d=>brickCut(d,pos(d.a)*pos(d.b)*k*k)),D=cuts.reduce((x,c,i)=>x+c.cut*pos(ded[i].n),0),A=Math.max(G-D,0),V=A*t;
  const bricks=V*500,wet=Math.max(V-bricks*0.001539,0),dry=wet*1.33,cem=dry/(1+s);
  label='Bricks needed';big='<span class="n">'+fmt(Math.ceil(bricks*w))+'</span><small>pcs</small>';
  rows=[['Cement',cemTxt(cem/BAG*w)],['Sand',volTxt(cem*s*w)],['Wall area',two(G/SQFT,'sq ft',G,'m²',0,2)],...(D?[['Deductions','− '+two(D/SQFT,'sq ft',D,'m²',1,2)],['Net wall area',two(A/SQFT,'sq ft',A,'m²',1,2)]]:[]),[D?'Net volume':'Wall volume',volTxt(V)]];
  $('dWarn').hidden=!(D>G);$('dTip').hidden=!(ded.some(d=>d.t==='column')&&ded.some(d=>d.t==='beam'));
  showCuts('d',ded,cuts);
 }else if(EL[kind]){
  const e=EL[kind],u=t=>t==='len'?(isM()?1:FT):t==='thk'?(isM()?0.001:0.0254):1,g={};
  e.f.forEach(([c,,t])=>g[c]=num('c'+kind+c)*u(t));
  const w=1+num('cW')/100,mix=$('cMix'),[c,sa,ag]=mix.value.split(',').map(Number),sum=c+sa+ag;
  const V=e.vol(g),dry=V*1.54,bags=dry*c/sum/BAG*w,steel=V*num('c'+kind+'S')/100*7850*w;
  label='Cement needed';big='<span class="n">'+fmt(bags,1)+'</span><small>bags</small>';
  rows=[['Grade',mix.options[mix.selectedIndex].text.split(',')[0]],['Cement weight',fmt(bags*50)+' kg'],['Sand',volTxt(dry*sa/sum*w)],['Aggregate',volTxt(dry*ag/sum*w)],['Steel (rod)',two(steel,'kg',steel/1000,'tonnes',0,2)],['Concrete volume',volTxt(V)]];
 }else{
  const w=1+num('pW')/100,s=+$('pMix').value;
  const byA=$('pBy').value==='area',face=$('pF').value,k=isM()?1:FT;
  document.querySelectorAll('[data-by]').forEach(el=>el.hidden=(el.dataset.by==='area')!==byA);
  const G=(byA?num('pA')*(isM()?1:SQFT):L('pL')*L('pH'))*(face==='both'?2:1);
  const cuts=pded.map(d=>plasCut(d,pos(d.a)*k,pos(d.b)*k,face,$('pFr').value,num('pS')*(isM()?0.001:0.0254)));
  const sum=q=>cuts.reduce((x,c,i)=>x+c[q]*pos(pded[i].n),0),D=sum('cut'),S=sum('add'),A=Math.max(G-D,0)+S;
  $('qMore').hidden=!pded.some(d=>d.t!=='bare');$('pSW').hidden=!cuts.some(c=>c.big);$('qWarn').hidden=!(D>G);showCuts('q',pded,cuts);
  const V=A*(+$('pT').value/1000),dry=V*1.33,cem=dry/(1+s);
  label='Cement needed';big='<span class="n">'+fmt(cem/BAG*w,1)+'</span><small>bags</small>';
  rows=[['Cement weight',fmt(cem/BAG*w*50)+' kg'],['Sand',volTxt(cem*s*w)],...(pded.length?[[face==='both'?'Wall area, 2 faces':'Wall area',two(G/SQFT,'sq ft',G,'m²',0,2)],['Deductions','− '+two(D/SQFT,'sq ft',D,'m²',1,2)],...(S?[['Sides added','+ '+two(S/SQFT,'sq ft',S,'m²',1,2)]]:[]),['Net plaster area',two(A/SQFT,'sq ft',A,'m²',1,2)]]:[['Plaster area',two(A/SQFT,'sq ft',A,'m²',0,2)]]),['Plaster volume',volTxt(V)]];
 }
 $('mBigLabel').textContent=label;$('mBig').innerHTML=big;
 $('mRows').innerHTML=rows.map(r=>`<li><span>${r[0]}</span><b>${r[1]}</b></li>`).join('');
}
document.querySelectorAll('[data-kind]').forEach(b=>b.addEventListener('click',()=>{kind=b.dataset.kind;mat();remember();fit()}));
function dedBox(p,T,arr,idL,idH){
 const box=$(p+'Add'),list=$(p+'List');if(!box)return ()=>{};
 const draw=()=>{const u=LBL.len[isM()?1:0];
  list.innerHTML=arr.map((d,i)=>{const t=T[d.t],f=(k,l,m)=>`<div><label for="${p}${k}_${i}">${l}</label><input id="${p}${k}_${i}" data-row="${i}" data-k="${k}" type="number" inputmode="${m}" min="0" value="${d[k]===''||d[k]==null?'':pos(d[k])}"></div>`;
   return `<div class="drow"><div class="dtop"><b>${t[0]}</b><span data-sum></span><button type="button" data-rm="${i}" aria-label="Remove ${t[0].toLowerCase()}">Remove</button></div><div class="dnum">${f('n','Nos','numeric')}${f('a',`${t[1]} (${u})`,'decimal')}${f('b',`${t[2]} (${u})`,'decimal')}</div><p class="dhow" hidden></p></div>`}).join('')};
 const redo=()=>{draw();mat();remember();fit()};
 box.innerHTML=Object.entries(T).map(([k,t])=>`<button type="button" data-add="${k}">+ ${t[0]}</button>`).join('');
 box.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;const t=T[b.dataset.add];
  const size=v=>v==='H'?num(idH):v==='L'?num(idL):isM()?+(v*FT).toFixed(2):v;
  arr.push({t:b.dataset.add,n:1,a:size(t[3]),b:size(t[4])});redo()});
 list.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;arr.splice(+b.dataset.rm,1);redo();box.firstElementChild.focus({preventScroll:true})});
 list.addEventListener('input',e=>{const i=e.target;if(!i.dataset.k)return;arr[i.dataset.row][i.dataset.k]=i.value;mat();remember();fit()});
 draw();return draw;
}
const drawB=dedBox('d',DT,ded,'bL','bH'),drawP=dedBox('q',PT,pded,'pL','pH');
let prevU=HAS.mat?$('mU').value:'ft';
if(HAS.mat)$('mU').addEventListener('input',()=>{const toM=isM();if(toM===(prevU==='m'))return;prevU=$('mU').value;
 const conv=(ids,f)=>ids.forEach(id=>{if(!$(id))return;const v=parseFloat($(id).value);if(isFinite(v))$(id).value=+(toM?v*f:v/f).toFixed(toM?4:2)});
 conv(['bL','bH','pL','pH'],FT);[...ded,...pded].forEach(d=>['a','b'].forEach(k=>{const v=parseFloat(d[k]);if(isFinite(v))d[k]=+(toM?v*FT:v/FT).toFixed(toM?4:2)}));drawB();drawP();conv(['bTc','pS'],25.4);conv(['pA'],SQFT);
 Object.entries(EL).forEach(([k,e])=>e.f.forEach(([c,,t])=>{if(t==='len')conv(['c'+k+c],FT);if(t==='thk')conv(['c'+k+c],25.4)}));mat();remember();fit()});

/* EMI */
const CUR=[['BTN','Bhutanese ngultrum','Nu.','en-IN'],['INR','Indian rupee','₹','en-IN'],['BDT','Bangladeshi taka','৳','en-IN'],['NPR','Nepalese rupee','Rs','en-IN'],['PKR','Pakistani rupee','Rs','en-IN'],['LKR','Sri Lankan rupee','Rs','en-IN'],['USD','US dollar','$','en-US'],['EUR','Euro','€','en-US'],['GBP','British pound','£','en-US'],['AUD','Australian dollar','A$','en-US'],['CAD','Canadian dollar','C$','en-US'],['SGD','Singapore dollar','S$','en-US'],['AED','UAE dirham','AED','en-US'],['SAR','Saudi riyal','SAR','en-US'],['MYR','Malaysian ringgit','RM','en-US'],['THB','Thai baht','฿','en-US'],['JPY','Japanese yen','¥','en-US'],['CNY','Chinese yuan','CN¥','en-US']];
if(HAS.emi){$('eC').innerHTML=CUR.map(c=>`<option value="${c[0]}">${c[2]} ${c[1]} (${c[0]})</option>`).join('');
$('eC').value=CUR.some(c=>c[0]===saved.eC)?saved.eC:'BTN';}
const cur=()=>CUR.find(x=>x[0]===$('eC').value)||CUR[0];
const money=n=>{const c=cur();return c[2]+' '+(isFinite(n)?n.toLocaleString(c[3],{maximumFractionDigits:0}):'–')};
function emi(){
 if(!HAS.emi)return;
 $('ePL').textContent=`Loan amount (${cur()[2]})`;
 const P=num('eP'),n=Math.round(Math.min(num('eY'),40)*12),r=num('eR')/1200;
 if(!P||!n){$('eBig').innerHTML='–';$('eRows').innerHTML='';$('eTable').innerHTML='';return}
 const m=r?P*r*(1+r)**n/((1+r)**n-1):P/n,total=m*n,int=total-P;
 $('eBig').innerHTML='<span class="n">'+money(m)+'</span><small>/ month</small>';
 $('eBarP').style.width=(P/total*100)+'%';$('eBarI').style.width=(int/total*100)+'%';
 $('eRows').innerHTML=[['Total interest',money(int)],['Total you pay',money(total)],['Number of payments',fmt(n)],['Interest share',fmt(int/total*100,1)+'%']].map(x=>`<li><span>${x[0]}</span><b>${x[1]}</b></li>`).join('');
 let bal=P,html='<tr><th>Year</th><th>Principal</th><th>Interest</th><th>Balance</th></tr>';
 for(let y=1;(y-1)*12<n;y++){let pp=0,ii=0;for(let k=0;k<12&&(y-1)*12+k<n;k++){const i=bal*r,p=m-i;ii+=i;pp+=p;bal-=p}
  html+=`<tr><td>${y}</td><td>${money(pp)}</td><td>${money(ii)}</td><td>${money(Math.max(bal,0))}</td></tr>`}
 $('eTable').innerHTML=html;
}

/* converter: factor to base unit, or [toBase, fromBase] for temperature */
const UNITS={
 length:{label:'Length',def:['ft','m'],note:'',list:[['mm','Millimetre (mm)',.001],['cm','Centimetre (cm)',.01],['m','Metre (m)',1],['km','Kilometre (km)',1000],['in','Inch (in)',.0254],['ft','Foot (ft)',.3048],['yd','Yard (yd)',.9144],['mi','Mile (mi)',1609.344]]},
 area:{label:'Area',def:['sqft','sqm'],note:'1 decimal = 1/100 acre = 435.6 sq ft; 1 hectare = 10,000 m².',list:[['sqcm','Square centimetre (cm²)',1e-4],['sqm','Square metre (m²)',1],['dec','Decimal (1/100 acre)',40.468564224],['ha','Hectare (ha)',1e4],['sqkm','Square kilometre (km²)',1e6],['sqin','Square inch (sq in)',0.00064516],['sqft','Square foot (sq ft)',0.09290304],['sqyd','Square yard (sq yd)',0.83612736],['acre','Acre',4046.8564224]]},
 volume:{label:'Volume',def:['cft','cum'],note:'cft means cubic feet, the usual unit for sand and aggregate.',list:[['ml','Millilitre (mL)',1e-6],['l','Litre (L)',1e-3],['cum','Cubic metre (m³)',1],['cin','Cubic inch (cu in)',1.6387064e-5],['cft','Cubic foot (cft)',0.028316846592],['cyd','Cubic yard (cu yd)',0.764554857984],['galus','US gallon',0.003785411784],['galuk','Imperial gallon',0.00454609]]},
 weight:{label:'Weight',def:['lb','kg'],note:'A metric tonne is 1,000 kg; a US ton is 2,000 lb.',list:[['g','Gram (g)',.001],['kg','Kilogram (kg)',1],['t','Tonne (t)',1000],['oz','Ounce (oz)',0.028349523125],['lb','Pound (lb)',0.45359237],['ston','US ton',907.18474]]},
 temp:{label:'Temperature',def:['c','f'],note:'Concrete should not be poured below about 5 °C without protection.',list:[['c','Celsius (°C)',[x=>x,c=>c]],['f','Fahrenheit (°F)',[x=>(x-32)*5/9,c=>c*9/5+32]],['k','Kelvin (K)',[x=>x-273.15,c=>c+273.15]]]},
 pressure:{label:'Pressure',def:['psi','mpa'],note:'MPa and N/mm² are the same; both are used for concrete and steel strength.',list:[['pa','Pascal (Pa)',1],['kpa','Kilopascal (kPa)',1e3],['mpa','Megapascal (MPa = N/mm²)',1e6],['bar','Bar',1e5],['psi','Pounds per sq inch (psi)',6894.757293168],['kgcm','Kilogram-force per cm²',98066.5]]},
 speed:{label:'Speed',def:['kmh','mph'],note:'',list:[['ms','Metre per second (m/s)',1],['kmh','Kilometre per hour (km/h)',1/3.6],['mph','Mile per hour (mph)',0.44704],['kn','Knot (kn)',0.514444]]}};
let cat=UNITS[saved.cat]?saved.cat:'length';
if(HAS.conv)$('uCats').innerHTML=Object.entries(UNITS).map(([k,u])=>`<button type="button" data-cat="${k}">${u.label}</button>`).join('');
const toB=(u,x)=>Array.isArray(u[2])?u[2][0](x):x*u[2],fromB=(u,b)=>Array.isArray(u[2])?u[2][1](b):b/u[2];
const nice=n=>{if(!isFinite(n))return'–';const a=Math.abs(n);if(a!==0&&a<1e-9)return n.toExponential(4);if(a<1)return n.toLocaleString('en-US',{maximumSignificantDigits:6});return Number(n.toPrecision(12)).toLocaleString('en-US',{maximumFractionDigits:6})};
function fillUnits(keep){
 const U=UNITS[cat],L=U.list,opts=L.map(u=>`<option value="${u[0]}">${u[1]}</option>`).join('');
 $('uF').innerHTML=opts;$('uT').innerHTML=opts;
 $('uF').value=keep&&L.some(u=>u[0]===saved.uF)?saved.uF:U.def[0];
 $('uT').value=keep&&L.some(u=>u[0]===saved.uT)?saved.uT:U.def[1];
}
function conv(){
 if(!HAS.conv)return;
 document.querySelectorAll('[data-cat]').forEach(b=>b.classList.toggle('on',b.dataset.cat===cat));
 const U=UNITS[cat],L=U.list,v=parseFloat($('uV').value)||0,from=L.find(u=>u[0]===$('uF').value),to=L.find(u=>u[0]===$('uT').value);
 const base=toB(from,v);
 $('uBigLabel').textContent=`${v.toLocaleString('en-US',{maximumFractionDigits:10})} ${from[1]} =`;
 $('uBig').innerHTML=`<span class="n">${nice(fromB(to,base))}</span><small>${to[1].replace(/ \(.*\)$/,'').toLowerCase()}</small>`;
 $('uRows').innerHTML=L.filter(u=>u!==to&&u!==from).map(u=>`<li><span>${u[1]}</span><b>${nice(fromB(u,base))}</b></li>`).join('');
 $('uNote').textContent=U.note;$('uNote').hidden=!U.note;
}
if(HAS.conv){
$('uCats').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;cat=b.dataset.cat;fillUnits(false);conv();remember();fit()});
$('uSwap').addEventListener('click',()=>{const f=$('uF').value;$('uF').value=$('uT').value;$('uT').value=f;conv();remember();fit()});
fillUnits(true);
}

/* checklist */
/* [key, title, points]; a point is [question, what is wrong when the answer is no, explanation]. "!" = stop work when the answer is no. Add new points at the end of a list, so saved marks stay correct */
/* marks before a question: ! danger, @ about people, so names are asked, ~ true for every site, so there is no "Not here" */
const GROUPS=[
 ["people","People and safety gear",[
  ["~Did you talk about safety with the workers today?", "No safety talk was held today.", "A 5-minute talk before work: what is dangerous today and how to stay safe."],
  ["@Do new workers know the dangers, the way out and where the first-aid box is?", "New workers have not been shown the dangers, the way out and the first-aid box."],
  ["~@Is everyone wearing a helmet and safety boots, visitors too?", "Some people have no helmet or safety boots."],
  ["@Do workers use gloves, goggles, masks and ear protection where needed?", "Workers do not have or do not use gloves, goggles, masks or ear protection.", "Goggles for cutting and grinding, a mask for dust, ear protection for loud machines."],
  ["@Do people near vehicles and machines wear bright vests?", "People near vehicles and machines have no bright vests."],
  ["~@!Is everyone fit to work: not drunk, not sick, not very tired?", "Someone is working while drunk, sick or very tired."],
  ["~!Are children and outsiders kept out of the work area?", "Children or outsiders are in the work area."]]],
 ["height","Working at height",[
  ["!If someone could fall 2 m or more, is there a railing or a safety harness?", "People could fall 2 m or more without a railing or harness.", "2 m is about as high as a door. A harness is a safety belt for the whole body."],
  ["@!Is every harness tied to something strong?", "A harness is not tied to a strong point.", "For example a column or a fixed steel beam, not a loose pipe or bamboo."],
  ["!Are floor holes, lift openings and open stairs covered or railed?", "Floor holes, lift openings or stairs are open."],
  ["!Do slab and roof edges have railings?", "Slab or roof edges have no railing."],
  ["Are tools and materials kept away from edges?", "Loose tools or materials are near an edge and could fall."],
  ["Is the ground below closed, so nobody walks under the work?", "People can walk under the work."],
  ["!Does work at height stop in strong wind, heavy rain or lightning?", "People work at height in bad weather."]]],
 ["scaffold","Scaffolding and ladders",[
  ["!Does the scaffold stand on hard, level ground with plates or boards under its legs?", "The scaffold does not stand on a firm base."],
  ["!Is the scaffold tied to the building and braced?", "The scaffold is not tied to the building or not braced.", "Braces are the slanting pipes that stop it from leaning."],
  ["!Are the platforms full of boards that cannot slip?", "Platforms have gaps or loose boards."],
  ["!Do platforms have railings and toe boards?", "Platforms have no railing or toe board.", "A toe board is a low board at the edge. It stops tools from falling."],
  ["@Do workers go up by ladder or stairs, not by climbing the frame?", "Workers climb the scaffold frame."],
  ["Is the platform free from too many bricks and materials?", "Too much material is on the scaffold."],
  ["Was the scaffold checked today?", "The scaffold was not checked today.", "Check it again after a storm or any change."],
  ["Are ladders tied, at a safe slope, and 1 m higher than the floor they reach?", "A ladder is loose, at a wrong slope or too short.", "Safe slope: for every 4 m up, the foot is 1 m out from the wall."],
  ["Are all ladders in good condition?", "A ladder is broken or badly repaired."]]],
 ["dig","Excavation (digging)",[
  ["!If the pit is deeper than 1.2 m or the soil is loose, are the sides supported or sloped?", "The pit sides could fall in. They are not supported or sloped.", "1.2 m is about chest height. Support means timber or steel that holds the soil."],
  ["!Did you find out where cables and pipes are before digging?", "Nobody checked for cables and pipes under the ground."],
  ["!Was the pit checked before anyone went in?", "The pit was not checked before people went in.", "Check it again after rain or an earthquake."],
  ["Is the dug soil at least 0.6 m (2 ft) away from the edge?", "Dug soil is too close to the edge."],
  ["Are vehicles and heavy materials kept away from the edge?", "Vehicles or heavy materials are too close to the edge."],
  ["Is there a fence and a sign around the pit, and a light at night?", "The pit has no fence, sign or light."],
  ["Is there a ladder in the pit, close to the workers?", "There is no ladder to get out of the pit."],
  ["Are the walls and buildings beside the pit still safe?", "A wall or building beside the pit could lose its support."]]],
 ["form","Formwork, steel and concreting",[
  ["!Are the props straight, braced and on a firm base?", "Props are leaning, not braced or on a weak base.", "Props are the posts that hold up the shuttering."],
  ["!Is everyone kept out from under the slab while concrete is poured?", "People go under the slab while concrete is poured."],
  ["!Does the engineer say when props can be removed?", "Props are removed without asking the engineer."],
  ["Are sharp steel bar ends covered or bent?", "Sharp steel bar ends are open. Someone could fall on them."],
  ["Are nails removed from old timber?", "Old timber still has nails."],
  ["@Do workers wear boots and gloves with wet concrete?", "Workers touch wet concrete without boots or gloves.", "Wet cement burns the skin."]]],
 ["power","Electricity",[
  ["!Are all cables in good condition, with no bare wires or taped joints?", "There are damaged cables, bare wires or taped joints."],
  ["!Are cables off the ground and away from water?", "Cables lie on the ground or in water."],
  ["!Is there a safety switch (RCD or ELCB), and does its test button work?", "There is no working safety switch (RCD or ELCB).", "It cuts the power very fast if someone gets a shock."],
  ["!Do people, steel bars and machines stay far from overhead power lines?", "Work is too close to overhead power lines."],
  ["Are electric boards closed, dry and away from the public?", "An electric board is open, wet or easy to touch."],
  ["Are machines and the generator earthed?", "A machine or the generator is not earthed.", "Earthing is a wire to the ground that makes a fault less dangerous."],
  ["@Does only an electrician connect wires?", "People who are not electricians connect wires."]]],
 ["machine","Machines, lifting and vehicles",[
  ["@Are machines used only by trained people?", "Untrained people use machines."],
  ["!Do the mixer, saw and grinder have their safety covers?", "A machine has no safety cover."],
  ["!Are hooks, ropes and belts for lifting in good condition and strong enough?", "Lifting hooks, ropes or belts are damaged or too weak for the load."],
  ["!Is everyone kept away from under a hanging load?", "People stand or walk under a hanging load."],
  ["Does someone guide vehicles when they go backwards?", "Vehicles go backwards without a guide."],
  ["Do people and vehicles use separate ways?", "People and vehicles use the same way."],
  ["Are machines switched off and unplugged before cleaning or repair?", "Machines are cleaned or repaired with the power on."]]],
 ["fire","Fire, gas and chemicals",[
  ["Are fire extinguishers full and easy to reach?", "There is no full fire extinguisher close by."],
  ["!Is welding and cutting done away from things that burn, with someone watching?", "Welding or cutting is near things that burn, or nobody watches."],
  ["!Do gas cylinders stand upright, tied and away from heat?", "Gas cylinders are lying down, loose or near heat."],
  ["Are fuel, paint and thinner closed and away from fire?", "Fuel, paint or thinner is open or near fire."],
  ["!Are generators, stoves and charcoal fires kept out of closed rooms?", "A generator, stove or charcoal fire is in a closed room.", "The smoke has a gas you cannot smell. It can kill people while they sleep."]]],
 ["help","Emergency and welfare",[
  ["~Is the first-aid box full, and does someone know first aid?", "The first-aid box is not full, or nobody knows first aid."],
  ["~Can everyone see the emergency numbers 112, 110 and 113?", "The emergency numbers are not on display.", "112 ambulance, 110 fire, 113 police."],
  ["~Is the way out clear, and can an ambulance come in?", "The way out or the way for an ambulance is blocked."],
  ["~Is there clean drinking water and a clean toilet?", "There is no clean drinking water or clean toilet."],
  ["Are accidents and near accidents written down and reported?", "Accidents are not written down or reported.", "A near accident is when nobody was hurt, but someone could have been."]]],
 ["order","Site order and the public",[
  ["~Is the site fenced, with warning signs at the gate?", "The site has no fence or warning signs."],
  ["~Are paths and stairs clear, dry and bright?", "Paths or stairs are blocked, slippery or dark."],
  ["Are stacks safe, with bricks not higher than 2 m?", "Stacks could fall, or bricks are higher than 2 m."],
  ["Are neighbours and people on the road safe from falling things?", "Things could fall on neighbours or people on the road."],
  ["~Is waste cleared every day and never thrown down from above?", "Waste is not cleared, or it is thrown down from above."]]],
 ["quality","Work quality",[
  ["Is cement kept dry and off the floor, and is old cement used first?", "Cement is wet, on the floor or used in the wrong order."],
  ["Are bricks soaked in water before use?", "Bricks are used dry."],
  ["Are sand and aggregate clean?", "Sand or aggregate has clay or rubbish in it."],
  ["Is the shuttering level and tight?", "The shuttering is not level or has gaps.", "Shuttering is the mould that holds wet concrete."],
  ["Do steel bar size, spacing and overlaps match the drawing?", "The steel does not match the drawing."],
  ["Are cover blocks in place?", "Cover blocks are missing.", "Small blocks that keep the steel away from the shuttering."],
  ["Are the mix and water measured?", "The mix or water is guessed, not measured."],
  ["Is the concrete vibrated well, and are test cubes taken for big pours?", "The concrete is not vibrated well, or no test cubes were taken."],
  ["Is the concrete kept wet for at least 7 days?", "The concrete is not kept wet for 7 days.", "This is called curing. It makes the concrete strong."],
  ["Is the site diary written today?", "The site diary is not written today."]]]];
const ck=Object.assign({s:{},n:{},w:{},site:'',by:'',role:'',custom:null},store.get('stk-safety',{}));
/* keep the points people added in the older checklist */
if(!Array.isArray(ck.custom))ck.custom=(store.get('stk-check',{}).custom||[]).map(c=>({id:c.id,t:c.t}));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const allItems=()=>[...GROUPS.map(([k,g,l])=>[k,g,l.map(([q,bad,hint],i)=>({id:k+'.'+i,t:q.replace(/^[!@~]+/,''),bad,hint,stop:/^[@~]*!/.test(q),who:/^[!~]*@/.test(q),all:/^[!@]*~/.test(q)}))]),...(ck.custom.length?[['own','My own points',ck.custom.map(c=>({id:c.id,t:c.t,bad:'Not right: '+c.t,own:true}))]]:[])];
const keep=()=>store.set('stk-safety',ck);
/* what is written for every No: a list of {n: name, r: role at site, a: what to do, f: fixed now, 'yes' or 'no'} */
Object.entries(ck.n).forEach(([id,a])=>{if(a&&!ck.w[id])ck.w[id]=[{n:'',a,f:''}]});ck.n={};
allItems().forEach(g=>g[2].forEach(i=>{if(i.all&&ck.s[i.id]==='na')delete ck.s[i.id]}));
const NONE={'people.1':'No new workers'},rowsOf=id=>ck.w[id]||(ck.w[id]=[{n:'',a:'',f:''}]),fixed=id=>{const l=ck.w[id]||[];return l.length>0&&l.every(r=>r.f==='yes')};
const rowsHTML=it=>rowsOf(it.id).map((r,i,l)=>{const w=it.who?'Name of the person':'Who will fix it',A=`<label>What to do<textarea data-k="note" data-r="a" rows="2">${esc(r.a)}</textarea></label>`,N=`<label>${w}<input data-k="note" data-r="n" autocomplete="off" value="${esc(r.n)}"></label>`,J=`<label>Role at site<input data-k="note" data-r="r" autocomplete="off" list="kJobs" placeholder="Example: Mason" value="${esc(r.r||'')}"></label>`;
 return `<div class="kr" data-i="${i}">${it.who?N+J+A:A+N}<div class="km" role="group" aria-label="Fixed now?"><span>Fixed now?</span><button type="button" data-f="yes" aria-pressed="${r.f==='yes'}">Yes</button><button type="button" data-f="no" aria-pressed="${r.f==='no'}">No</button>${l.length>1?'<button type="button" class="kdel" data-rm>Remove</button>':''}</div></div>`}).join('')+`<button type="button" class="kadd" data-add>+ Add another ${it.who?'person':'action'}</button>`;
const MARK=[['ok','Yes'],['fix','No'],['na','Not here']];
let armed=false,open0={people:1};
function check(){
 if(!HAS.check)return;
 $('kSite').value=ck.site;$('kBy').value=ck.by;$('kRole').value=ck.role;
 $('kList').innerHTML=allItems().map(([k,g,l],gi,ga)=>`<details class="kg" data-g="${k}"${open0[k]?' open':''}><summary><b>${g}</b><span class="kc"></span></summary>${['height','scaffold','dig','form','machine'].includes(k)?`<button type="button" class="kall" data-all="${k}">Not on site today</button>`:''}${l.map(it=>`<div class="kp" data-id="${esc(it.id)}"><p id="t_${esc(it.id)}">${esc(it.t)}${it.stop?' <em>Danger</em>':''}</p>${it.hint?`<p class="kh">${it.hint}</p>`:''}<div class="km" role="group" aria-labelledby="t_${esc(it.id)}">${MARK.filter(([v])=>v!=='na'||!it.all).map(([v,x])=>`<button type="button" data-m="${v}">${v==='na'&&NONE[it.id]||x}</button>`).join('')}${it.own?'<button type="button" class="kdel" data-del>Remove</button>':''}</div><div class="kw" hidden></div></div>`).join('')}<button type="button" class="knext" data-next="${k}">${gi===ga.length-1?'Finish':'Next section'}</button></details>`).join('');
 marks();
}
function marks(){
 const G=allItems(),c={ok:0,fix:0,na:0,now:0},bad=[],now=[];let total=0;
 G.forEach(([k,g,l])=>{const el=$('kList').querySelector(`[data-g="${k}"]`);let done=0,fx=0;
  l.forEach(it=>{total++;const m=ck.s[it.id],row=[...el.querySelectorAll('.kp')].find(x=>x.dataset.id===it.id);if(m){done++;if(m==='fix'&&fixed(it.id)){c.now++;now.push(it)}else{c[m]++;if(m==='fix'){fx++;bad.push(it)}}}
   row.dataset.m=m||'';row.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));const w=row.querySelector('.kw');w.hidden=m!=='fix';if(m==='fix'&&!w.firstChild)w.innerHTML=rowsHTML(it)});
  const s=el.querySelector('.kc');s.textContent=fx?`${fx} to fix`:done===l.length?'Done':`${done} of ${l.length}`;s.className='kc'+(fx?' bad':done===l.length?' good':'');
  const ab=el.querySelector('.kall');if(ab)ab.textContent=l.every(it=>ck.s[it.id]==='na')?'Undo':'Not on site today'});
 const done=c.ok+c.fix+c.na+c.now;
 $('kBig').innerHTML=`<span class="n">${done}</span><small>of ${total}</small>`;$('kMeter').style.width=(total?done/total*100:0)+'%';
 $('kRows').innerHTML=[['Yes, safe',c.ok],['No, must be fixed',c.fix],...(c.now?[['No, but fixed now',c.now]]:[]),['Not here',c.na],['Not checked yet',total-done]].map(x=>`<li><span>${x[0]}</span><b>${x[1]}</b></li>`).join('');
 const st=bad.filter(b=>b.stop),ot=bad.filter(b=>!b.stop),ul=l=>`<ul>${l.map(b=>`<li>${esc(b.bad)}</li>`).join('')}</ul>`;
 $('kFix').innerHTML=(st.length?`<div class="kstop" role="alert"><b>Stop this work until it is fixed</b>${ul(st)}</div>`:'')+(ot.length?`<div class="kfixl"><b>Must be fixed</b>${ul(ot)}</div>`:'')+(now.length?`<div class="kfixl"><b>Fixed now</b>${ul(now)}</div>`:'');
 fit();
}
/* the report: pages are drawn on a canvas, so every language works, and then put into a PDF file */
function reportPDF(){
 const W=595,H=842,M=40,X=W-M,Z=2.5,cv=document.createElement('canvas');cv.width=Math.round(W*Z);cv.height=Math.round(H*Z);
 const g=cv.getContext('2d'),pages=[],RED='#9e3b26',GREEN='#1f6b3a',INK='#1d1815',MUTE='#6a5f58',SOFT='#f3f0ed',LINE='#ddd5cf';let y=0;
 const F=(z,w=400)=>g.font=`${w} ${z}px Archivo, system-ui, sans-serif`;
 const T=(t,x,yy,z,w,c,al='left')=>{F(z,w);g.fillStyle=c;g.textAlign=al;g.fillText(t,x,yy);g.textAlign='left'};
 const wrap=(t,max,z,w)=>{F(z,w);const out=[];let l='';
  String(t).split(/\s+/).forEach(a=>{while(g.measureText(a).width>max){let n=a.length;while(n>1&&g.measureText(a.slice(0,n)).width>max)n--;if(l){out.push(l);l=''}out.push(a.slice(0,n));a=a.slice(n)}
   const q=l?l+' '+a:a;if(g.measureText(q).width>max){out.push(l);l=a}else l=q});if(l)out.push(l);return out};
 const box=(x,yy,w,h,c,r=6)=>{g.fillStyle=c;g.beginPath();if(g.roundRect)g.roundRect(x,yy,w,h,r);else g.rect(x,yy,w,h);g.fill()};
 const rule=yy=>{g.fillStyle=LINE;g.fillRect(M,yy,X-M,.7)};
 const start=()=>{g.setTransform(Z,0,0,Z,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);y=M+6};
 const finish=()=>pages.push(g.getImageData(0,0,cv.width,cv.height));
 const need=h=>{if(y+h>H-52){finish();start()}};
 const head=t=>{need(56);y+=14;T(t,M,y+10,14,800,INK);y+=20};
 const now=new Date(),day=now.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),time=now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
 const GR=allItems(),all=GR.flatMap(([k,t,l])=>l.map(it=>({...it,g:t,m:ck.s[it.id]||''}))),of=m=>all.filter(i=>i.m===m);
 const no=of('fix'),now2=no.filter(i=>fixed(i.id)),bad=no.filter(i=>!fixed(i.id)),stop=bad.filter(i=>i.stop),rest=bad.filter(i=>!i.stop),ok=of('ok').length,na=of('na').length,left=of('').length;
 start();
 g.fillStyle=RED;g.fillRect(0,0,W,84);T('Site Safety Report',M,40,24,800,'#fff');T(day+', '+time,M,62,11.5,400,'#fff');y=104;
 [['Site',ck.site||'Not written'],['Checked by',ck.by||'Not written'],['Designation',ck.role||'Not written']].forEach(([a,b])=>{const l=wrap(b,X-M-90,12,700);T(a,M,y+4,12,400,MUTE);l.forEach((t,n)=>T(t,M+90,y+4+n*16,12,700,INK));y+=l.length*16+4});
 y+=6;
 const msg=stop.length?['STOP WORK',`${stop.length===1?'1 danger':stop.length+' dangers'} must be fixed before work goes on.`,RED]:bad.length?['FIX SOON',`${bad.length===1?'1 point':bad.length+' points'} must be fixed.`,'#a35a00']:now2.length?['ALL PROBLEMS FIXED',`${now2.length===1?'1 point was':now2.length+' points were'} not right, and fixed now.${left?' Some points were not checked yet.':''}`,GREEN]:left?['NO PROBLEM FOUND SO FAR','Some points were not checked yet.',GREEN]:['NO PROBLEM FOUND','Every point was checked or is not on this site.',GREEN];
 box(M,y,X-M,54,msg[2],8);T(msg[0],M+16,y+23,17,800,'#fff');T(msg[1],M+16,y+41,12,400,'#fff');y+=66;
 const tiles=[[ok,'Yes, safe',GREEN],[bad.length,'Must be fixed',RED],...(now2.length?[[now2.length,'Fixed now',GREEN]]:[]),[na,'Not here',MUTE],[left,'Not checked',MUTE]],bw=(X-M-8*(tiles.length-1))/tiles.length;tiles.forEach(([n,t,c],i)=>{const x=M+i*(bw+8);box(x,y,bw,48,SOFT);T(String(n),x+bw/2,y+24,19,800,c,'center');T(t,x+bw/2,y+39,10.5,400,INK,'center')});y+=60;
 if(left){T(`This inspection is not finished: ${left} of ${all.length} points were not checked.`,M,y+6,11,700,RED);y+=14}
 const list=(title,l,c)=>{if(!l.length)return;head(title);l.forEach((it,n)=>{
  /* one strip for the problem, then one strip for each person or action, so long lists can go on to the next page */
  const strip=(h,draw)=>{if(y+h>H-52){finish();start()}g.fillStyle=SOFT;g.fillRect(M,y,X-M,h);g.fillStyle=c;g.fillRect(M,y,4,h);draw();y+=h};
  const a=wrap(it.bad,X-M-50,12.5,700),rows=(ck.w[it.id]||[]).filter(r=>r.n.trim()||r.a.trim()||(r.r||'').trim()||r.f),many=rows.length>1,line='_'.repeat(44);
  need(a.length*16+68);strip(a.length*16+25,()=>{T(String(n+1),M+20,y+20,13,800,c,'center');a.forEach((t,i)=>T(t,M+34,y+20+i*16,12.5,700,INK));T(it.g,M+34,y+20+a.length*16-2,9.5,400,MUTE)});
  (rows.length?rows:[{n:'',a:'',f:''}]).forEach((r,i)=>{const L=it.who?[['Name',r.n],['Role at site',r.r||''],['What to do',r.a]]:[['What to do',r.a],['Who will fix it',r.n]],x=M+34+(many?22:0),W2=X-x-94-10,ll=L.map(([k,v])=>[k,v.trim()?wrap(v.trim(),W2,11.5,700):[line]]),h=ll.reduce((q,l)=>q+l[1].length*15,0)+23;
   strip(h,()=>{g.fillStyle=LINE;g.fillRect(M+34,y,X-M-44,.7);if(many)T(i+1+'.',M+34,y+16,11.5,400,MUTE);let q=y+16;ll.forEach(([k,v])=>{T(k,x,q,11.5,400,MUTE);v.forEach(t=>{T(t,x+94,q,11.5,t===line?400:700,t===line?MUTE:INK);q+=15})});
    T('Fixed now',x,q,11.5,400,MUTE);T(r.f==='yes'?'Yes':r.f==='no'?'No':'Yes  /  No',x+94,q,11.5,r.f?800:400,r.f==='yes'?GREEN:r.f==='no'?RED:MUTE)})});
  y+=8})};
 list('Dangers: stop this work now',stop,RED);list('Other points to fix',rest,'#a35a00');list('Not right, but fixed now',now2,GREEN);
 need(64);y+=30;[['Signature, checked by',M],['Signature, person who will fix it',W/2+10]].forEach(([t,x])=>{g.fillStyle=INK;g.fillRect(x,y,W/2-M-10,.8);T(t,x,y+13,10,400,MUTE)});y+=22;
 head('All points checked');
 GR.forEach(([k,t,l])=>{const m=l.map(it=>ck.s[it.id]||''),same=v=>m.every(a=>a===v);
  need(44);y+=6;T(t,M,y+10,11.5,800,INK);
  if(same('')||same('na')){T(same('')?'Not checked':'Not on site today',X,y+10,10.5,400,MUTE,'right');y+=18;rule(y);return}
  y+=18;rule(y);l.forEach((it,n)=>{const a=wrap(it.t,X-M-86,10.5,400);need(a.length*13+7);a.forEach((q,i)=>T(q,M,y+12+i*13,10.5,400,INK));
   const v={ok:['Yes',GREEN],fix:['NO',RED],na:[NONE[it.id]||'Not here',MUTE],'':['Not checked',MUTE]}[m[n]];if(m[n]==='fix'&&fixed(it.id)){v[0]='No, fixed now';v[1]=GREEN}T(v[0],X,y+12,10.5,m[n]==='na'||!m[n]?400:800,v[1],'right');y+=a.length*13+6;rule(y)})});
 finish();
 /* page numbers, then each page as a picture inside the PDF */
 const enc=new TextEncoder(),parts=[],off=[];let len=0;const put=a=>{const u=typeof a==='string'?enc.encode(a):a;parts.push(u);len+=u.length},obj=(n,f)=>{off[n]=len;put(n+' 0 obj\n');f();put('\nendobj\n')};
 put('%PDF-1.4\n');obj(1,()=>put('<</Type/Catalog/Pages 2 0 R>>'));obj(2,()=>put(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((p,i)=>3+i*3+' 0 R').join(' ')}]>>`));
 pages.forEach((p,i)=>{g.setTransform(1,0,0,1,0,0);g.putImageData(p,0,0);g.setTransform(Z,0,0,Z,0,0);T('Made with Druk Quantity Calculator',M,H-24,9,400,MUTE);T(`Page ${i+1} of ${pages.length}`,X,H-24,9,400,MUTE,'right');
  const jpg=Uint8Array.from(atob(cv.toDataURL('image/jpeg',.88).split(',')[1]),c=>c.charCodeAt(0)),n=3+i*3,c=`q ${W} 0 0 ${H} 0 0 cm /P Do Q`;
  obj(n,()=>put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</P ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`));
  obj(n+1,()=>put(`<</Length ${c.length}>>stream\n${c}\nendstream`));
  obj(n+2,()=>{put(`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`);put(jpg);put('\nendstream')})});
 const x=len;put(`xref\n0 ${off.length}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
 cv.width=cv.height=0;
 const d=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(v=>String(v).padStart(2,'0')).join('-'),nm=ck.site.replace(/[\\/:*?"<>|#%&']+/g,' ').trim().replace(/\s+/g,'-').slice(0,40);
 return new File(parts,`Safety-report-${nm?nm+'-':''}${d}.pdf`,{type:'application/pdf'});
}
/* no empty reports */
const ready=()=>{if(allItems().some(g=>g[2].some(i=>['ok','fix'].includes(ck.s[i.id]))))return true;$('kMsg').textContent='Answer at least one question with Yes or No first. Then you can make the report.';return false};
if(HAS.check){
$('kList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.next){const d=b.closest('details'),n=d.nextElementSibling;d.open=false;if(n){n.open=true;n.scrollIntoView({block:'start'});n.querySelector('summary').focus({preventScroll:true})}else document.querySelector('#p-checklist .result').scrollIntoView({block:'start'});return}
 if(b.dataset.all){const l=allItems().find(g=>g[0]===b.dataset.all)[2],un=l.every(i=>ck.s[i.id]==='na');l.forEach(i=>{if(un)delete ck.s[i.id];else if(!ck.s[i.id]||ck.s[i.id]==='ok')ck.s[i.id]='na'});keep();marks();return}
 const id=b.closest('.kp').dataset.id;
 if('del' in b.dataset){ck.custom=ck.custom.filter(c=>c.id!==id);delete ck.s[id];delete ck.w[id];keep();check();return}
 const kr=b.closest('.kw');
 if(kr){const it=allItems().flatMap(g=>g[2]).find(i=>i.id===id),l=rowsOf(id),r=b.closest('.kr'),n=r?+r.dataset.i:0;
  if('add' in b.dataset)l.push({n:'',a:'',f:''});else if('rm' in b.dataset)l.splice(n,1);else l[n].f=l[n].f===b.dataset.f?'':b.dataset.f;
  keep();kr.innerHTML=rowsHTML(it);marks();
  if('add' in b.dataset)kr.querySelector('.kr:nth-last-child(2) [data-r]').focus();else(kr.querySelector(`[data-i="${n}"] [data-f="${b.dataset.f}"]`)||kr.querySelector('.kadd')).focus({preventScroll:true});return}
 const m=b.dataset.m;if(!m)return;if(ck.s[id]===m)delete ck.s[id];else ck.s[id]=m;keep();marks()});
$('kList').addEventListener('toggle',e=>{const g=e.target.dataset.g;if(g){if(e.target.open)open0[g]=1;else delete open0[g]}},true);
$('kList').addEventListener('input',e=>{const p=e.target.closest('.kr');if(!p)return;rowsOf(p.closest('.kp').dataset.id)[+p.dataset.i][e.target.dataset.r]=e.target.value;keep()});
$('kSite').addEventListener('input',e=>{ck.site=e.target.value;keep()});$('kBy').addEventListener('input',e=>{ck.by=e.target.value;keep()});$('kRole').addEventListener('input',e=>{ck.role=e.target.value;keep()});
$('kAdd').addEventListener('submit',e=>{e.preventDefault();const t=$('kText').value.trim();if(!t)return;ck.custom.push({id:'c'+Date.now(),t});$('kText').value='';open0.own=1;keep();check()});
$('kReset').addEventListener('click',()=>{if(!armed){armed=true;$('kReset').textContent='Tap again to clear all answers';setTimeout(()=>{armed=false;$('kReset').textContent='Start new inspection'},4000);return}
 armed=false;ck.s={};ck.w={};keep();$('kReset').textContent='Start new inspection';$('kMsg').textContent='All answers cleared. Your own points are kept.';check()});
const canSend=(()=>{try{return !!navigator.canShare&&navigator.canShare({files:[new File(['a'],'a.pdf',{type:'application/pdf'})]})}catch(e){return false}})();
$('kShare').hidden=!canSend;if(!canSend)$('kSave').className='primary';
$('kShare').addEventListener('click',()=>{if(!ready())return;navigator.share({files:[reportPDF()]}).then(()=>$('kMsg').textContent='Report sent.').catch(e=>{if(e.name!=='AbortError')$('kMsg').textContent='Sharing did not work. Press Save PDF, then send the file.'})});
$('kSave').addEventListener('click',()=>{if(!ready())return;const f=reportPDF(),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);$('kMsg').textContent='PDF saved: '+f.name});
}

/* shrink big figures so the full value always fits */
const fit=()=>document.querySelectorAll('.pane:not([hidden]) .big').forEach(el=>{el.style.fontSize='';el.classList.remove('wrap');let s=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth+1&&s>20){s-=2;el.style.fontSize=s+'px'}if(el.scrollWidth>el.clientWidth+1)el.classList.add('wrap')});
const fitRO=new ResizeObserver(fit);fitRO.observe(document.querySelector('main'));

/* wire inputs */
document.querySelectorAll('main input:not(#kText):not([data-k]), main select:not(#kGroup):not(#mU)').forEach(el=>el.addEventListener('input',()=>{mat();emi();conv();remember();fit()}));
mat();emi();conv();check();fit();
}
