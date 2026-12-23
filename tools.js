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
const GROUPS=[
 ['Safety',['Workers wearing helmets, boots and gloves','Scaffolding tied, braced and with guard rails','Openings and edges covered or fenced','First-aid box stocked and easy to reach','Electrical cables off the ground and away from water']],
 ['Materials',['Cement stored dry, off the floor, oldest used first','Bricks soaked before laying','Sand and aggregate clean, no clay or rubbish','Steel rods stored off the ground, free of loose rust']],
 ['Formwork and steel',['Shuttering level, tight and well propped','Rod size and spacing match the drawing','Concrete cover blocks in place','Laps and hooks tied correctly']],
 ['Concrete and curing',['Mix ratio and water measured, not guessed','Concrete vibrated or compacted properly','Test cubes taken for important pours','Curing with water for at least 7 days']],
 ['Housekeeping',['Walkways clear of debris','Drinking water and toilet available for workers','Daily site diary updated']]];
const ck=store.get('stk-check',{done:{},custom:[]});
if(HAS.check)$('kGroup').innerHTML=GROUPS.map(g=>`<option>${g[0]}</option>`).join('');
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const allItems=()=>GROUPS.map(([g,items])=>[g,[...items.map((t,i)=>({id:g+'#'+i,t})),...ck.custom.filter(c=>c.g===g).map(c=>({id:c.id,t:c.t,custom:true}))]]);
let armed=false;
function check(){
 if(!HAS.check)return;
 const groups=allItems();let total=0,done=0;
 $('kList').innerHTML=groups.map(([g,items])=>`<div class="group"><h3>${g}</h3>${items.map(it=>{total++;const on=!!ck.done[it.id];if(on)done++;
  const id='k'+btoa(unescape(encodeURIComponent(it.id))).replace(/[^a-z0-9]/gi,'');
  return `<div class="item${on?' done':''}"><input type="checkbox" id="${id}" data-id="${esc(it.id)}"${on?' checked':''}><label for="${id}">${esc(it.t)}</label>${it.custom?`<button type="button" data-del="${esc(it.id)}" aria-label="Remove item">Remove</button>`:''}</div>`}).join('')}</div>`).join('');
 $('kBig').innerHTML=`<span class="n">${done}</span><small>of ${total} done</small>`;
 $('kMeter').style.width=(total?done/total*100:0)+'%';
 fit();
}
if(HAS.check){
$('kList').addEventListener('change',e=>{const id=e.target.dataset.id;if(!id)return;if(e.target.checked)ck.done[id]=1;else delete ck.done[id];store.set('stk-check',ck);check()});
$('kList').addEventListener('click',e=>{const id=e.target.dataset.del;if(!id)return;ck.custom=ck.custom.filter(c=>c.id!==id);delete ck.done[id];store.set('stk-check',ck);check()});
$('kAdd').addEventListener('submit',e=>{e.preventDefault();const t=$('kText').value.trim();if(!t)return;ck.custom.push({id:'c'+Date.now(),t,g:$('kGroup').value});$('kText').value='';store.set('stk-check',ck);check()});
$('kReset').addEventListener('click',()=>{if(!armed){armed=true;$('kReset').textContent='Click again to untick all';setTimeout(()=>{armed=false;$('kReset').textContent='Untick all'},4000);return}
 armed=false;ck.done={};store.set('stk-check',ck);$('kReset').textContent='Untick all';check()});
$('kCopy').addEventListener('click',async()=>{
 const d=new Date().toLocaleDateString('en-GB');
 const txt=`Site inspection ${d}\n`+allItems().map(([g,items])=>`\n${g}\n`+items.map(it=>`${ck.done[it.id]?'[x]':'[ ]'} ${it.t}`).join('\n')).join('\n');
 try{await navigator.clipboard.writeText(txt);$('kMsg').textContent='Summary copied. Paste it into WhatsApp, email or a report.'}
 catch(e){$('kMsg').textContent='Copying was blocked by the browser. Select the list and copy it by hand.'}
});
}

/* shrink big figures so the full value always fits */
const fit=()=>document.querySelectorAll('.pane:not([hidden]) .big').forEach(el=>{el.style.fontSize='';el.classList.remove('wrap');let s=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth+1&&s>20){s-=2;el.style.fontSize=s+'px'}if(el.scrollWidth>el.clientWidth+1)el.classList.add('wrap')});
const fitRO=new ResizeObserver(fit);fitRO.observe(document.querySelector('main'));

/* wire inputs */
document.querySelectorAll('main input:not(#kText):not([type=checkbox]):not([data-k]), main select:not(#kGroup):not(#mU)').forEach(el=>el.addEventListener('input',()=>{mat();emi();conv();remember();fit()}));
mat();emi();conv();check();fit();
}
