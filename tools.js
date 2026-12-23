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
/* [key, title, points]. "!" = stop work when it is not OK. Add new points at the end of a list, so saved marks stay correct */
const GROUPS=[
 ['people','People and safety gear',['Toolbox talk done today, and everyone knows the main dangers','New workers shown the dangers, the way out and the first-aid box','Everyone wears a helmet and safety boots, visitors too','Gloves, goggles, masks and ear protection used where the work needs them','Bright vests worn near vehicles and machines','!Nobody is working drunk, sick or very tired','!No children or outsiders in the work area']],
 ['height','Working at height',['!Everyone who could fall 2 m or more has a guard rail or a harness','!Harnesses are clipped to a strong fixed point','!Floor openings, lift shafts and stair sides are covered or railed','!Slab and roof edges have guard rails','No loose tools or materials near an edge','Area below is closed off, and nobody walks under the work','!Work at height stops in strong wind, heavy rain or lightning']],
 ['scaffold','Scaffolding and ladders',['!Scaffold stands on firm, level ground with base plates or boards','!Scaffold is braced and tied to the building','!Platforms are fully boarded, and the boards cannot slip','!Guard rails and toe boards on every working platform','Workers use a ladder or stairs, and do not climb the frame','Bricks and materials do not overload the platform','Scaffold checked today, and again after a storm or any change','Ladders are tied, set 1 out for every 4 up, and reach 1 m above the landing','No broken, painted-over or home-repaired ladders']],
 ['dig','Excavation',['!Sides are sloped, stepped or shored if deeper than 1.2 m or if the soil is loose','!Underground cables and pipes found before digging','!Pit checked before anyone enters, and again after rain or an earthquake','Dug soil kept at least 0.6 m (2 ft) back from the edge','Vehicles and heavy materials kept well away from the edge','Barricade and signs around the pit, with light at night','A ladder is in the pit, close to the workers','Nearby walls and buildings are not losing their support']],
 ['form','Formwork, steel and concreting',['!Props are straight, braced and on a firm base','!Nobody stands under the slab while concrete is placed','!Props are removed only when the engineer agrees','Steel bar ends are capped or bent where someone could fall on them','Nails removed from used timber','Boots and gloves worn for wet concrete, because cement burns the skin']],
 ['power','Electricity',['!No damaged cables, bare wires or taped joints','!Cables kept off the ground and away from water','!Tools are protected by an RCD (ELCB), and its test button works','!People, steel bars and machines stay clear of overhead power lines','Boards are closed, dry and out of reach of the public','Machines and generator are earthed','Only an electrician makes connections']],
 ['machine','Machines, lifting and vehicles',['Only trained people operate machines','!Guards are fitted on the mixer, saw and grinder','!Hooks, ropes and slings are sound, and the load is within the limit','!Nobody stands or walks under a hanging load','A helper guides vehicles when they reverse','People and vehicles have separate paths','Machines are switched off and unplugged before cleaning or repair']],
 ['fire','Fire, gas and chemicals',['Fire extinguishers are full and easy to reach','!Welding and cutting are away from anything that can burn, and someone watches','!Gas cylinders stand upright, tied, and away from heat','Fuel, paint and thinner are closed and stored away from flames','!No generator, stove or charcoal fire in a closed room']],
 ['help','Emergency and welfare',['First-aid box is full, and someone on site knows first aid','Emergency numbers are on display: 112, 110 and 113','Way out and meeting point are clear, and an ambulance can get in','Clean drinking water and clean toilets for workers','Accidents and near misses are written down and reported']],
 ['order','Site order and the public',['Site is fenced, with warning signs at the entrance','Paths and stairs are clear, dry and well lit','Stacks are stable, and bricks are not higher than 2 m','Public and neighbours are protected from falling objects','Waste is removed daily and never thrown from a height']],
 ['quality','Work quality',['Cement stored dry, off the floor, oldest used first','Bricks soaked before laying','Sand and aggregate clean, no clay or rubbish','Shuttering level and tight','Rod size, spacing and laps match the drawing','Concrete cover blocks in place','Mix ratio and water measured, not guessed','Concrete compacted, and test cubes taken for important pours','Curing with water for at least 7 days','Daily site diary updated']]];
const ck=Object.assign({s:{},n:{},site:'',by:'',custom:null},store.get('stk-safety',{}));
/* keep the points people added in the older checklist */
if(!Array.isArray(ck.custom))ck.custom=(store.get('stk-check',{}).custom||[]).map(c=>({id:c.id,t:c.t}));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const allItems=()=>[...GROUPS.map(([k,g,l])=>[k,g,l.map((t,i)=>({id:k+'.'+i,t:t.replace(/^!/,''),stop:t[0]==='!'}))]),...(ck.custom.length?[['own','My own points',ck.custom.map(c=>({id:c.id,t:c.t,own:true}))]]:[])];
const keep=()=>store.set('stk-safety',ck);
const MARK=[['ok','OK'],['fix','Fix'],['na','Not needed']];
let armed=false,open0={people:1};
function check(){
 if(!HAS.check)return;
 $('kSite').value=ck.site;$('kBy').value=ck.by;
 $('kList').innerHTML=allItems().map(([k,g,l])=>`<details class="kg" data-g="${k}"${open0[k]?' open':''}><summary><b>${g}</b><span class="kc"></span></summary>${['height','scaffold','dig','form','machine'].includes(k)?`<button type="button" class="kall" data-all="${k}">Not on site today</button>`:''}${l.map(it=>`<div class="kp" data-id="${esc(it.id)}"><p id="t_${esc(it.id)}">${esc(it.t)}${it.stop?' <em>Stop work</em>':''}</p><div class="km" role="group" aria-labelledby="t_${esc(it.id)}">${MARK.map(([v,x])=>`<button type="button" data-m="${v}">${x}</button>`).join('')}${it.own?'<button type="button" class="kdel" data-del>Remove</button>':''}</div><input data-k="note" placeholder="What must be done, and by whom?" aria-label="Action for: ${esc(it.t)}" value="${esc(ck.n[it.id]||'')}" hidden></div>`).join('')}</details>`).join('');
 marks();
}
function marks(){
 const G=allItems(),c={ok:0,fix:0,na:0},bad=[];let total=0;
 G.forEach(([k,g,l])=>{const el=$('kList').querySelector(`[data-g="${k}"]`);let done=0,fx=0;
  l.forEach(it=>{total++;const m=ck.s[it.id],row=[...el.querySelectorAll('.kp')].find(x=>x.dataset.id===it.id);if(m){c[m]++;done++}if(m==='fix'){fx++;bad.push(it)}
   row.dataset.m=m||'';row.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));row.querySelector('input').hidden=m!=='fix'});
  const s=el.querySelector('.kc');s.textContent=fx?`${fx} to fix`:done===l.length?'Done':`${done} of ${l.length}`;s.className='kc'+(fx?' bad':done===l.length?' good':'');
  const ab=el.querySelector('.kall');if(ab)ab.textContent=l.every(it=>ck.s[it.id]==='na')?'Undo':'Not on site today'});
 const done=c.ok+c.fix+c.na;
 $('kBig').innerHTML=`<span class="n">${done}</span><small>of ${total}</small>`;$('kMeter').style.width=(total?done/total*100:0)+'%';
 $('kRows').innerHTML=[['OK',c.ok],['To fix',c.fix],['Not needed',c.na],['Not checked yet',total-done]].map(x=>`<li><span>${x[0]}</span><b>${x[1]}</b></li>`).join('');
 const st=bad.filter(b=>b.stop),ot=bad.filter(b=>!b.stop),ul=l=>`<ul>${l.map(b=>`<li>${esc(b.t)}</li>`).join('')}</ul>`;
 $('kFix').innerHTML=(st.length?`<div class="kstop" role="alert"><b>Stop this work until it is fixed</b>${ul(st)}</div>`:'')+(ot.length?`<div class="kfixl"><b>To fix</b>${ul(ot)}</div>`:'');
 fit();
}
function report(){
 const G=allItems(),all=G.flatMap(([k,g,l])=>l.map(it=>({...it,g}))),of=m=>all.filter(i=>(ck.s[i.id]||'')===m),fx=of('fix'),line=(i,n)=>`${n+1}. ${i.t}`+(ck.n[i.id]?`\n   Action: ${ck.n[i.id]}`:'');
 const st=fx.filter(i=>i.stop),ot=fx.filter(i=>!i.stop),left=of('');
 return ['SITE SAFETY INSPECTION',ck.site&&'Site: '+ck.site,'Date: '+new Date().toLocaleString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}),ck.by&&'Checked by: '+ck.by,
  `OK: ${of('ok').length} | To fix: ${fx.length} | Not needed: ${of('na').length} | Not checked: ${left.length}`,
  st.length&&'\nSTOP WORK UNTIL FIXED\n'+st.map(line).join('\n'),ot.length&&'\nTO FIX\n'+ot.map(line).join('\n'),
  !fx.length&&of('ok').length&&'\nNothing to fix in the points checked.',
  left.length&&'\nNOT CHECKED\n'+G.map(([k,g,l])=>[g,l.filter(i=>!ck.s[i.id]).length]).filter(x=>x[1]).map(x=>`- ${x[0]} (${x[1]})`).join('\n')].filter(Boolean).join('\n');
}
if(HAS.check){
$('kList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.all){const l=allItems().find(g=>g[0]===b.dataset.all)[2],un=l.every(i=>ck.s[i.id]==='na');l.forEach(i=>{if(un)delete ck.s[i.id];else if(!ck.s[i.id]||ck.s[i.id]==='ok')ck.s[i.id]='na'});keep();marks();return}
 const id=b.closest('.kp').dataset.id;
 if('del' in b.dataset){ck.custom=ck.custom.filter(c=>c.id!==id);delete ck.s[id];delete ck.n[id];keep();check();return}
 const m=b.dataset.m;if(ck.s[id]===m)delete ck.s[id];else ck.s[id]=m;keep();marks()});
$('kList').addEventListener('toggle',e=>{const g=e.target.dataset.g;if(g){if(e.target.open)open0[g]=1;else delete open0[g]}},true);
$('kList').addEventListener('input',e=>{const p=e.target.closest('.kp');if(!p)return;ck.n[p.dataset.id]=e.target.value;keep()});
$('kSite').addEventListener('input',e=>{ck.site=e.target.value;keep()});$('kBy').addEventListener('input',e=>{ck.by=e.target.value;keep()});
$('kAdd').addEventListener('submit',e=>{e.preventDefault();const t=$('kText').value.trim();if(!t)return;ck.custom.push({id:'c'+Date.now(),t});$('kText').value='';open0.own=1;keep();check()});
$('kReset').addEventListener('click',()=>{if(!armed){armed=true;$('kReset').textContent='Tap again to clear all marks';setTimeout(()=>{armed=false;$('kReset').textContent='Start new inspection'},4000);return}
 armed=false;ck.s={};ck.n={};keep();$('kReset').textContent='Start new inspection';$('kMsg').textContent='All marks cleared. Your own points are kept.';check()});
if(navigator.share){$('kShare').hidden=false;$('kShare').addEventListener('click',()=>navigator.share({title:'Site safety inspection',text:report()}).catch(()=>{}))}else $('kCopy').className='primary';
$('kCopy').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(report());$('kMsg').textContent='Report copied. Paste it into WhatsApp, email or a document.'}
 catch(e){$('kMsg').textContent='The browser blocked copying.'}
});
}

/* shrink big figures so the full value always fits */
const fit=()=>document.querySelectorAll('.pane:not([hidden]) .big').forEach(el=>{el.style.fontSize='';el.classList.remove('wrap');let s=parseFloat(getComputedStyle(el).fontSize);while(el.scrollWidth>el.clientWidth+1&&s>20){s-=2;el.style.fontSize=s+'px'}if(el.scrollWidth>el.clientWidth+1)el.classList.add('wrap')});
const fitRO=new ResizeObserver(fit);fitRO.observe(document.querySelector('main'));

/* wire inputs */
document.querySelectorAll('main input:not(#kText):not([data-k]), main select:not(#kGroup):not(#mU)').forEach(el=>el.addEventListener('input',()=>{mat();emi();conv();remember();fit()}));
mat();emi();conv();check();fit();
}
