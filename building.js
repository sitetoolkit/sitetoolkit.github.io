/* Building material estimate from the built-up area. All rates are per sq ft of built-up area. */
{
const $=id=>document.getElementById(id),SQFT=0.09290304,CFT=0.0283168,FT=0.3048;
const fmt=(n,d=0)=>n.toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
const val=id=>{const v=parseFloat($(id).value);return isFinite(v)&&v>0?v:0};
/* RCC frame with brick walls: cement bags, steel kg, sand cft, aggregate cft, bricks */
const LEVEL={small:[0.35,3,1.2,1.3,8],home:[0.4,4,1.5,1.5,8],public:[0.45,5,1.6,1.7,8],heavy:[0.5,5.5,1.8,2,10]};
const USE={house1:['House, 1 floor','small'],house:['House, 2 or more floors','home'],flats:['Apartments','home'],office:['Office','public'],shop:['Shop or commercial building','public'],hotel:['Hotel, resort or guest house','public'],wellness:['Healing, wellness or meditation centre','public'],
 school:['School, college or hostel','public'],clinic:['Clinic or health centre','public'],hospital:['Hospital','heavy'],gov:['Government or community building','public'],temple:['Lhakhang, temple or monastery building','public'],hall:['Big hall, theatre or sports hall','heavy'],store:['Store or warehouse','public'],factory:['Factory or workshop','heavy'],parking:['Parking building','heavy']};
/* structures that are not RCC: m³ of concrete, kg of TMT bars and kg of structural steel for each m² of floor */
const FRAME={steel:[0.18,12,50],peb:[0.2,10,25],lgsf:[0.15,6,0],timber:[0.12,5,0]};
const STR={rcc:'RCC frame',precast:'precast concrete',load:'load-bearing brick or block walls',stone:'load-bearing stone walls',earth:'rammed earth walls',steel:'steel frame with concrete floors',peb:'PEB (pre-engineered steel building)',lgsf:'light steel frame (LGSF)',timber:'timber frame'};
/* walls: [name on the list, name in the result, pieces or m² for one brick, unit, masonry]. One brick is 0.01 m² of wall face */
const WALL={brick:['Bricks, 190 × 90 × 90 mm','Bricks',1,'nos',1],cbrick:['Cement or fly ash bricks, same size','Cement or fly ash bricks',1,'nos',1],hollow:['Hollow concrete blocks, 400 × 200 mm face','Hollow concrete blocks',1/8,'nos',1],solid:['Solid concrete blocks, 400 × 200 mm face','Solid concrete blocks',1/8,'nos',1],
 aac:['AAC (light) blocks, 600 × 200 mm face','AAC blocks',0.01/(0.61*0.21),'nos',1],cseb:['Compressed earth blocks (CSEB), 300 × 150 × 90 mm','Compressed earth blocks',0.01/(0.31*0.1),'nos',1],
 board:['Gypsum or cement boards on a metal frame','Wall boards, both sides',0.02,'m²',0],panel:['Insulated sandwich panels','Sandwich panels',0.01,'m²',0],sheet:['Metal sheets','Metal wall sheets',0.01,'m²',0],glass:['Glass walls','Glass walls',0.01,'m²',0],wood:['Timber boards','Timber wall boards',0.01,'m²',0],ekra:['Ekra (bamboo or wood strips with plaster)','Ekra walls',0.01,'m²',0],none:['No other walls','',0,'',0]};
const MASONRY=['brick','cbrick','solid','cseb'],own=k=>k==='stone'||k==='earth';
const choices=k=>k==='load'?MASONRY:own(k)?['none',...Object.keys(WALL).filter(w=>w!=='none')]:Object.keys(WALL);
/* timber work: [wooden roof, wooden upper floors, share of the outside with rabsel and cornice, name in the report, explanation] */
const WOOD={doors:[0,0,0,'doors and windows','Counts only the frames and shutters of doors and windows.'],later:[0,0,0,'doors and windows only for now','Counts only doors and windows for now. Come back when you know more.'],roof:[1,0,0,'with wooden roof','Adds the wooden frame of the roof.'],
 front:[1,0,0.25,'with wooden roof, rabsel and cornice in front','Adds a wooden roof, and rabsel and cornice on the front side.'],full:[1,1,1,'full traditional work','Adds a wooden roof, wooden upper floors, and rabsel and cornice on all four sides.'],own:[0,0,0,'quantity entered, with doors and windows','Enter only the other wood. Doors and windows are added for you.']};
/* the same explanations when the doors and windows are not wood */
const NOWOOD={doors:'No wood is counted.',later:'No wood is counted for now. Come back when you know more.',own:'Enter all the wood of the building.'};
/* m³ of wood, from usual member sizes: 0.035 for 1 m² of roof, 0.053 for 1 m² of floor, 0.104 for 1 m of outside wall on each floor, 0.024 for 1 m² of timber frame */
function wood(k,A,fl,kind){const [r,f,s]=WOOD[k],foot=A*SQFT/fl,round=4*Math.sqrt(foot)*1.1;return r*foot*1.4*0.035+f*foot*(fl-1)*0.053+s*round*fl*0.104+(kind==='timber'&&k!=='own'?A*SQFT*0.024:0)}
const RID=['rC','rS','rN','rA','rB'],SAND=1.6,AGG=1.5,STONE=1.5; /* tonnes in one loose m³ */
const KEY='stk-building2',IN=['nm','un','ar','fl','ty','st','wl','wL','wH','wT','dw','tr','tt','tu','so','sp','su','rw','sL','sH','sT','rT','rP','en','eu','ws','vu','rm',...RID];
const list=(id,o,v)=>{$(id).innerHTML=o.map(([a,b])=>`<option value="${a}">${b}</option>`).join('');$(id).value=v;if(!$(id).value)$(id).value=o[0][0]};
const wallList=v=>list('wl',choices($('st').value).map(k=>[k,WALL[k][0]]),v);
let old={};try{old=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
IN.forEach(i=>{if(old[i]!=null&&i!=='wl')$(i).value=old[i];if(!$(i).value&&$(i).tagName==='SELECT'&&i!=='wl')$(i).selectedIndex=0});
/* a link can carry the first values, for example #un=m&ar=1000&fl=2&ty=office */
const link=new URLSearchParams(location.hash.slice(1)),pick=(i,ok)=>{const v=link.get(i);if(v!=null&&ok(v)){$(i).value=v;return true}};
pick('un',v=>/^(ft|m)$/.test(v));pick('ar',v=>/^\d{1,8}(\.\d{1,3})?$/.test(v));pick('fl',v=>/^([1-9]|10)$/.test(v));const newUse=pick('ty',v=>Object.hasOwn(USE,v));
wallList(old.wl||'brick');
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(IN.map(i=>[i,$(i).value]))))}catch(e){}};
/* change the numbers when feet become metres, or back */
let unit=old.un||'ft';
function toUnit(u,area){if(u===unit)return;const m=u==='m';[...(area?[['ar',SQFT,2]]:[]),['wL',FT,2],['wH',FT,2],['sL',FT,2],['sH',FT,2],['wT',25.4,0],['sT',25.4,0]].forEach(([i,k,d])=>{const v=parseFloat($(i).value);if(isFinite(v))$(i).value=+(m?v*k:v/k).toFixed(m?d:1)});unit=u}
toUnit($('un').value,!link.get('ar'));
const IN1={inch:0.0254,mm:0.001,cm:0.01,ft:0.3048}; /* metres in one unit */
const cft=(id,u)=>val(id)*($(u).value==='m3'?1/CFT:1),pack=()=>$('so').value==='own'?val('sp')*IN1[$('su').value]:val('so')*0.0254;
/* the usual rates for the three choices */
function usual(){
 const L=LEVEL[USE[$('ty').value][1]],st=$('st').value,mas=WALL[$('wl').value][4];let [c,s,n,a,b]=L,p=0;
 const mor=q=>[0.035*q/8,0.22*q/8]; /* cement bags and sand cft in the joints and plaster of the walls */
 if(FRAME[st]){const [v,t,f]=FRAME[st];c=v*8.07*SQFT;n=v*0.42/CFT*SQFT;a=v*0.84/CFT*SQFT;s=t*SQFT;p=f*SQFT;if(mas){c+=mor(b)[0];n+=mor(b)[1]}}
 else{
  if(st==='load'||own(st)){c*=0.8;s*=0.72;a*=0.8}
  if(own(st)){const m=mor(b);c-=m[0];n-=m[1];b/=2;if(mas){const k=mor(b);c+=k[0];n+=k[1]}}
  else if(st==='load')b=Math.max(b,10);
  else if(!mas){const m=mor(b);c-=m[0];n-=m[1]}
 }
 return [c,s,n,a,$('wl').value==='none'?0:b,p];
}
const setRates=()=>{$('rT').value=0.06;usual().forEach((v,i)=>$([...RID,'rP'][i]).value=+v.toFixed(5))};
function calc(){
 const m=unit==='m',A=val('ar')*(m?1/SQFT:1),fl=Math.max(1,Math.round(val('fl'))||1),w=1+val('ws')/100,len=m?1:FT,thk=m?0.001:0.0254,kind=$('st').value,W=WALL[$('wl').value];
 const soling=A*SQFT/fl*pack(),main=own(kind)?val('wL')*val('wH')*len*len*val('wT')*thk*fl:0,extra=$('rw').value==='yes'?val('sL')*val('sH')*len*len*val('sT')*thk:0;
 const wall=extra+(kind==='stone'?main:0),earth=kind==='earth'?main:0,trad=$('tr').value==='own'?cft('tt','tu'):wood($('tr').value,A,fl,kind)/CFT,stone=soling+wall*1.15; /* 1.15 m³ of stone for 1 m³ of wall */
 const mor=wall*0.33*1.33,R=RID.map(val),pcs=W[3]==='nos'; /* dry mortar 1 : 6 in the stone walls */
 /* [key, name, rate, unit of the rate, factor to the final unit, added, final unit, decimals] */
 const L=[['sand','Sand',R[2],'cft',CFT*SAND,mor*6/7*SAND,'mt',1],['boulder','Boulders',0,'','',stone*STONE,'mt',1],['agg','Aggregates',R[3],'cft',CFT*AGG,0,'mt',1],['timber','Timber',$('dw').value==='none'?0:val('rT'),'cft',1,trad,'cft',0],
  ['cement','Cement',R[0],'bags',0.05,mor/7/0.0347*0.05,'mt',1],['steel','TMT bars',R[1],'kg',1,0,'kg',0],['brick',pcs?W[1]:'Bricks or blocks',pcs?R[4]:0,'bricks',pcs?W[2]:1,0,'nos',0]];
 if(val('rP')||FRAME[kind])L.push(['frame','Structural steel',val('rP'),'kg',1,0,'kg',0]);
 if(W[3]==='m²')L.push(['panel',W[1],R[4],'bricks',W[2],0,'m²',0]);
 if(earth)L.push(['earth','Soil for the walls (rammed)',0,'','',earth,'m³',1]);
 const q={};L.forEach(([k,,r,,f,add,,d])=>{const x=(A*r*(f||0)+add)*w;q[k]=k==='brick'?Math.ceil(+x.toFixed(6)):+(Math.round((x+1e-9)*10**d)/10**d).toFixed(d)});
 return {A,fl,w,L,q,eng:$('tr').value==='own'?cft('en','eu'):0,soling,wall,main,extra,kind,trad,wallName:W[1],use:USE[$('ty').value][0]};
}
/* sand and stone: the chosen unit first, then the other two */
function loose(t,d){const v={mt:fmt(t,1)+'\u00a0mt',m3:fmt(t/d,1)+'\u00a0m³',cft:fmt(t/d/CFT)+'\u00a0cft'},u=$('vu').value;return [v[u],Object.keys(v).filter(k=>k!==u).map(k=>v[k]).join(' or ')]}
function show(){
 const c=calc(),q=c.q;
 $('bBig').innerHTML=`<span class="n">${fmt(q.cement,1)}</span><small>mt</small>`;
 const row=(a,b,s='')=>`<li><span>${a}</span><b>${b}${s?` <span class="sub">(${s})</span>`:''}</b></li>`,nm=k=>c.L.find(l=>l[0]===k)[1];
 $('bRows').innerHTML=row('Cement in bags',fmt(Math.ceil(q.cement/0.05-1e-6))+' bags')+row('Sand',...loose(q.sand,SAND))+row('Aggregates',...loose(q.agg,AGG))+row('Boulders',...loose(q.boulder,STONE))
  +row('TMT bars',fmt(q.steel)+' kg',fmt(q.steel/1000,1)+' mt')+('frame' in q?row('Structural steel',q.frame?fmt(q.frame)+' kg':'Not entered',q.frame?fmt(q.frame/1000,1)+' mt':''):'')+(q.brick||!('panel' in q||own(c.kind))?row(nm('brick'),fmt(q.brick)+' nos'):'')+('panel' in q?row(nm('panel'),fmt(q.panel)+' m²',fmt(q.panel/SQFT)+' sq ft'):'')+('earth' in q?row('Soil for the walls',fmt(q.earth,1)+' m³'):'')
  +row('Timber',fmt(q.timber)+' cft',fmt(q.timber*CFT,1)+' m³')+(c.eng?row('Engineered timber',fmt(c.eng)+' cft',fmt(c.eng*CFT,1)+' m³'):'');
 const miss=notes(c);
 $('bWarn').hidden=!miss.length;$('bWarn').textContent=miss.join(' ');
 $('bArea').textContent=`For ${fmt(c.A)} sq ft (${fmt(c.A*SQFT)} m²), with ${val('ws')}% wastage`;
}
/* things that are missing or need care */
function notes(c){
 const k=c.kind,miss=[];
 if(own(k)&&!c.main)miss.push('Enter the length of the main walls.');
 if($('rw').value==='yes'&&!c.extra)miss.push('Enter the length of the stone retaining or boundary wall.');
 if($('so').value==='own'&&!val('sp'))miss.push('Enter the thickness of the stone packing.');
 if(k==='timber'&&!c.trad)miss.push('Enter the timber of the frame.');
 if(k==='lgsf'&&!val('rP'))miss.push('Ask the supplier for the weight of the light steel and type it under Do you have figures from a finished building.');
 if((k==='load'||own(k))&&c.fl>2)miss.push('Load-bearing walls are normally used only up to 2 floors. Ask a structural engineer.');
 if(k==='peb'&&c.fl>1)miss.push('The PEB steel weight is for one floor. More floors need more steel, so ask the supplier.');
 if($('ty').value==='temple')miss.push('Thick walls, statue bases and chortens need much more than this.');
 return miss;
}
/* ---- the PDF report: pages are drawn on a canvas, so every language works ---- */
function report(){
 const W=595,H=842,M=40,X=W-M,Z=2.5,cv=document.createElement('canvas');cv.width=Math.round(W*Z);cv.height=Math.round(H*Z);
 const g=cv.getContext('2d'),pages=[],RED='#9e3b26',INK='#1d1815',MUTE='#6a5f58',SOFT='#f3f0ed',LINE='#ddd5cf';let y=0;
 const T=(t,x,yy,z,w,c,al='left')=>{g.font=`${w} ${z}px Archivo, system-ui, sans-serif`;g.fillStyle=c;g.textAlign=al;g.fillText(t,x,yy);g.textAlign='left'};
 const wrap=(t,max,z,w)=>{g.font=`${w} ${z}px Archivo, system-ui, sans-serif`;const out=[];let l='';String(t).split(/\s+/).forEach(a=>{while(g.measureText(a).width>max){let n=a.length;while(n>1&&g.measureText(a.slice(0,n)).width>max)n--;if(l){out.push(l);l=''}out.push(a.slice(0,n));a=a.slice(n)}const q=l?l+' '+a:a;if(g.measureText(q).width>max){out.push(l);l=a}else l=q});if(l)out.push(l);return out};
 const start=()=>{g.setTransform(Z,0,0,Z,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);y=M+6},finish=()=>pages.push(g.getImageData(0,0,cv.width,cv.height)),need=h=>{if(y+h>H-50){finish();start()}};
 const head=t=>{need(70);y+=16;T(t,M,y+10,14,800,INK);y+=22},rule=()=>{g.fillStyle=LINE;g.fillRect(M,y,X-M,.7)};
 const c=calc(),q=c.q,now=new Date(),pick=i=>$(i).selectedOptions[0].textContent,len=unit==='m'?'m':'ft',thk=unit==='m'?'mm':'inch';
 start();g.fillStyle=RED;g.fillRect(0,0,W,84);T('Building Material Estimate',M,40,24,800,'#fff');T(now.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),M,62,11.5,400,'#fff');y=100;
 const info=[['Project',$('nm').value.trim()||'Not written'],['Built-up area',`${fmt(c.A*SQFT)} m² (${fmt(c.A)} sq ft), all floors`],['Floors',String(c.fl)],['Use',c.use],['Structure',pick('st')],[own(c.kind)?'Inside walls':'Walls',pick('wl')]];
 if(own(c.kind))info.push([c.kind==='earth'?'Rammed earth walls':'Main stone walls',`${val('wL')} ${len} long on each floor, ${val('wH')} ${len} high, ${val('wT')} ${thk} thick`]);
 info.push(['Stone packing',pack()?($('so').value==='own'?`${val('sp')} ${pick('su')}`:`${val('so')} inch (${Math.round(val('so')*2.54)*10} mm)`)+' under the ground floor':'None']);
 if(c.extra)info.push(['Retaining or boundary wall',`Stone, ${val('sL')} ${len} long, ${val('sH')} ${len} high, ${val('sT')} ${thk} thick`]);
 info.push(['Doors and windows',pick('dw')]);
 info.push(['Wastage',val('ws')+'%, included']);
 info.forEach(([a,b])=>{const l=wrap(b,X-M-160,11.5,700);need(l.length*15+4);T(a,M,y+10,11.5,400,MUTE);l.forEach((t,n)=>T(t,M+160,y+10+n*15,11.5,700,INK));y+=l.length*15+4});
 const COL=[M+252,M+332,M+415,X-8],bar=()=>{g.fillStyle=SOFT;g.fillRect(M,y,X-M,24);T('Material',M+8,y+16,10.5,700,INK);['Weight (mt)','Volume (m³)','Volume (cft)','panel' in q?'Number or area':'Number'].forEach((t,n)=>T(t,COL[n],y+16,10.5,700,INK,'right'));y+=24};
 head('Materials needed');bar();
 /* one row: name, weight in mt, volume in m³, volume in cft, number */
 const nm=k=>c.L.find(l=>l[0]===k)[1],bulk=(a,t,d)=>[a,fmt(t,1),fmt(t/d,1),fmt(t/d/CFT),''],wood1=(a,v)=>[a,'',fmt(v*CFT,1),fmt(v),''],kg=(a,v)=>[a,fmt(v/1000,3),'','',''];
 const R=[['Cement',fmt(q.cement,1),'','',fmt(Math.ceil(q.cement/0.05-1e-6))+' bags'],bulk('Sand',q.sand,SAND),bulk('Aggregates',q.agg,AGG),bulk('Boulders',q.boulder,STONE),kg('TMT bars',q.steel)];
 if('frame' in q)R.push(q.frame?kg('Structural steel',q.frame):['Structural steel','','','','Not entered']);
 if(q.brick)R.push([nm('brick'),'','','',fmt(q.brick)+' nos']);if('panel' in q)R.push([nm('panel'),'','','',fmt(q.panel)+' m²']);if('earth' in q)R.push(['Soil for the walls (rammed)','',fmt(q.earth,1),fmt(q.earth/CFT),'']);
 const no=$('dw').value==='none',tn=no&&{doors:'no wood work',later:'not decided yet',own:'quantity entered'}[$('tr').value]||WOOD[$('tr').value][3];
 R.push(wood1(`Timber (${tn}${c.kind==='timber'&&$('tr').value!=='own'?', and building frame':''})`,q.timber));R.push(c.eng?wood1('Engineered timber',c.eng):['Engineered timber','','','','To be decided']);
 R.forEach(([a,...v])=>{const l=wrap(a,178,11.5,400),h=l.length*14+11;if(y+h>H-50){finish();start();bar()}l.forEach((t,n)=>T(t,M+8,y+17+n*14,11.5,400,INK));v.forEach((t,n)=>T(t||'–',COL[n],y+17,11.5,t?700:400,t?INK:MUTE,'right'));y+=h;rule()});
 const miss=notes(c);if(miss.length){head('Please check');miss.forEach(t=>{const l=wrap(t,X-M-14,11,400);need(l.length*15+4);T('•',M,y+10,11,800,RED);l.forEach((a,n)=>T(a,M+14,y+10+n*15,11,400,INK));y+=l.length*15+4})}
 y+=12;const end=wrap('This is a rough estimate for early planning. Do not order from it. The final quantities must come from the drawings, the bar bending schedule and the BoQ.',X-M-24,11,700);need(end.length*15+20);g.fillStyle=SOFT;g.fillRect(M,y,X-M,end.length*15+18);g.fillStyle=RED;g.fillRect(M,y,4,end.length*15+18);end.forEach((t,n)=>T(t,M+16,y+20+n*15,11,700,INK));y+=end.length*15+18;
 const r3=i=>+val(i).toFixed(3),rt=[['Cement',r3('rC')+' bag'],['TMT bars',r3('rS')+' kg'],['Sand',r3('rN')+' cft'],['Aggregates',r3('rA')+' cft'],...(val('rP')?[['Structural steel',r3('rP')+' kg']]:[]),...(val('rB')?[['Walls, counted as bricks',r3('rB')+' nos']]:[]),...($('dw').value==='none'?[]:[['Door and window timber',r3('rT')+' cft']])],cw=(X-M-20)/2;
 need(44+Math.ceil(rt.length/2)*18);head('Material needed for 1 sq ft of built-up area');
 for(let i=0;i<rt.length;i+=2){need(18);[0,1].forEach(n=>{const v=rt[i+n];if(v){const x=M+n*(cw+20);T(v[0],x,y+11,10.5,400,MUTE);T(v[1],x+cw,y+11,10.5,700,INK,'right')}});y+=18}
 finish();
 const enc=new TextEncoder(),ps=[],off=[];let L=0;const put=a=>{const u=typeof a==='string'?enc.encode(a):a;ps.push(u);L+=u.length},obj=(n,f)=>{off[n]=L;put(n+' 0 obj\n');f();put('\nendobj\n')};
 put('%PDF-1.4\n');obj(1,()=>put('<</Type/Catalog/Pages 2 0 R>>'));obj(2,()=>put(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((p,i)=>3+i*3+' 0 R').join(' ')}]>>`));
 pages.forEach((p,i)=>{g.setTransform(1,0,0,1,0,0);g.putImageData(p,0,0);g.setTransform(Z,0,0,Z,0,0);T('Made with Druk Quantity Calculator',M,H-24,9,400,MUTE);T(`Page ${i+1} of ${pages.length}`,X,H-24,9,400,MUTE,'right');
  const jpg=Uint8Array.from(atob(cv.toDataURL('image/jpeg',.88).split(',')[1]),a=>a.charCodeAt(0)),n=3+i*3,k=`q ${W} 0 0 ${H} 0 0 cm /P Do Q`;
  obj(n,()=>put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</P ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`));obj(n+1,()=>put(`<</Length ${k.length}>>stream\n${k}\nendstream`));
  obj(n+2,()=>{put(`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`);put(jpg);put('\nendstream')})});
 const x=L;put(`xref\n0 ${off.length}\n0000000000 65535 f \n`+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);cv.width=cv.height=0;
 const f=$('nm').value.replace(/[\\/:*?"<>|#%&',;()]+/g,' ').trim().replace(/\s+/g,'-').slice(0,50);
 return new File(ps,`Material-estimate${f?'-'+f:''}.pdf`,{type:'application/pdf'});
}
/* ---- inputs ---- */
const parts=()=>{const k=$('st').value,on={main:own(k),rw:$('rw').value==='yes',tr:$('tr').value==='own',rm:$('rm').value==='own',rd:$('rm').value==='own'&&$('dw').value!=='none',so:$('so').value==='own'};document.querySelectorAll('[data-on]').forEach(e=>e.hidden=!on[e.dataset.on]);
 $('wlN').textContent=own(k)?'Inside walls':'Walls';const no=$('dw').value==='none',t=$('tr').value;$('trN').textContent=no?'Other wood work':'Wood work, with doors and windows included';$('tr').options[0].textContent=no?'No other wood work':'Only doors and windows';$('tr').options[1].textContent=no?'Wooden roof':'Wooden roof too';$('trH').textContent=no&&k==='timber'&&t==='doors'?'Counts only the wooden frame of the building.':(no&&NOWOOD[t]||WOOD[t][4])+(k==='timber'&&t!=='own'?' The wooden frame of the building is added too.':'');$('mwN').textContent=k==='earth'?'Rammed earth walls':'Stone walls'};
$('st').addEventListener('input',()=>{const k=$('st').value;wallList(own(k)?'none':k==='peb'?'panel':k==='lgsf'?'board':k==='timber'?'wood':'brick');setRates();parts()});
$('ty').addEventListener('input',setRates);$('wl').addEventListener('input',setRates);['rw','tr','so','dw'].forEach(i=>$(i).addEventListener('input',parts));
$('rm').addEventListener('input',()=>{setRates();parts()});
$('un').addEventListener('input',()=>{toUnit($('un').value,true);labels()});
/* a new unit keeps the same quantity */
[['tt','tu',{cft:1,m3:1/CFT}],['en','eu',{cft:1,m3:1/CFT}],['sp','su',IN1]].forEach(([i,u,k])=>{let last=$(u).value;$(u).addEventListener('input',()=>{const v=parseFloat($(i).value);if(isFinite(v))$(i).value=+(v*k[last]/k[$(u).value]).toPrecision(6);last=$(u).value})});
const labels=()=>{const m=unit==='m',t={a:m?'m²':'sq ft',l:m?'m':'ft',t:m?'mm':'inch'};document.querySelectorAll('[data-u]').forEach(e=>e.textContent=t[e.dataset.u])};
IN.forEach(i=>$(i).addEventListener('input',()=>{save();show()}));
const ok=()=>{if(val('ar'))return true;$('bMsg').textContent='Enter the built-up area first.';return false};
const can=(()=>{try{return !!navigator.canShare&&navigator.canShare({files:[new File(['a'],'a.pdf',{type:'application/pdf'})]})}catch(e){return false}})();
$('bShare').hidden=!can;if(!can)$('bSave').className='primary';
$('bShare').addEventListener('click',()=>{if(ok())navigator.share({files:[report()]}).catch(e=>{if(e.name!=='AbortError')$('bMsg').textContent='Sharing did not work. Press Save PDF, then send the file.'})});
$('bSave').addEventListener('click',()=>{if(!ok())return;const f=report(),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);$('bMsg').textContent='PDF saved: '+f.name});
if($('rm').value!=='own'||!old.rC)setRates();labels();parts();show();
}
