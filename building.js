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
const RID=['rC','rS','rN','rA','rB'],SAND=1.6,AGG=1.5,STONE=1.5; /* tonnes in one loose m³ */
const KEY='stk-building2',IN=['nm','un','ar','fl','ty','st','wl','wL','wH','wT','tr','tt','so','rw','sL','sH','sT','rT','rP','en','ws',...RID];
const list=(id,o,v)=>{$(id).innerHTML=o.map(([a,b])=>`<option value="${a}">${b}</option>`).join('');$(id).value=v;if(!$(id).value)$(id).value=o[0][0]};
const wallList=v=>list('wl',choices($('st').value).map(k=>[k,WALL[k][0]]),v);
let old={};try{old=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
IN.forEach(i=>{if(old[i]!=null&&i!=='wl')$(i).value=old[i];if(!$(i).value&&$(i).tagName==='SELECT'&&i!=='wl')$(i).selectedIndex=0});
/* a link can carry the first values, for example #un=m&ar=1000&fl=2&ty=office */
const link=new URLSearchParams(location.hash.slice(1)),pick=(i,ok)=>{const v=link.get(i);if(v!=null&&ok(v)){$(i).value=v;return true}};
pick('un',v=>/^(ft|m)$/.test(v));pick('ar',v=>/^\d{1,8}(\.\d{1,3})?$/.test(v));pick('fl',v=>/^([1-9]|10)$/.test(v));const newUse=pick('ty',v=>Object.hasOwn(USE,v));
wallList(old.wl||'brick');
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(IN.map(i=>[i,$(i).value]))))}catch(e){}};
let unit=$('un').value;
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
const setRates=()=>usual().forEach((v,i)=>$([...RID,'rP'][i]).value=+v.toFixed(4));
function calc(){
 const m=unit==='m',A=val('ar')*(m?1/SQFT:1),fl=Math.max(1,Math.round(val('fl'))||1),w=1+val('ws')/100,len=m?1:FT,thk=m?0.001:0.0254,kind=$('st').value,W=WALL[$('wl').value];
 const soling=A*SQFT/fl*val('so')*0.0254,main=own(kind)?val('wL')*val('wH')*len*len*val('wT')*thk*fl:0,extra=$('rw').value==='yes'?val('sL')*val('sH')*len*len*val('sT')*thk:0;
 const wall=extra+(kind==='stone'?main:0),earth=kind==='earth'?main:0,trad=$('tr').value==='yes'?val('tt'):0,stone=soling+wall*1.15; /* 1.15 m³ of stone for 1 m³ of wall */
 const mor=wall*0.33*1.33,R=RID.map(val),pcs=W[3]==='nos'; /* dry mortar 1 : 6 in the stone walls */
 /* [key, name, rate, unit of the rate, factor to the final unit, added, final unit, decimals] */
 const L=[['sand','Sand',R[2],'cft',CFT*SAND,mor*6/7*SAND,'mt',1],['boulder','Boulders',0,'','',stone*STONE,'mt',1],['agg','Aggregates',R[3],'cft',CFT*AGG,0,'mt',1],['timber','Timber',val('rT'),'cft',1,trad,'cft',0],
  ['cement','Cement',R[0],'bags',0.05,mor/7/0.0347*0.05,'mt',1],['steel','TMT bars',R[1],'kg',1,0,'kg',0],['brick',pcs?W[1]:'Bricks or blocks',pcs?R[4]:0,'bricks',pcs?W[2]:1,0,'nos',0]];
 if(val('rP')||FRAME[kind])L.push(['frame','Structural steel',val('rP'),'kg',1,0,'kg',0]);
 if(W[3]==='m²')L.push(['panel',W[1],R[4],'bricks',W[2],0,'m²',0]);
 if(earth)L.push(['earth','Soil for the walls (rammed)',0,'','',earth,'m³',1]);
 const q={};L.forEach(([k,,r,,f,add,,d])=>{const x=(A*r*(f||0)+add)*w;q[k]=k==='brick'?Math.ceil(+x.toFixed(6)):+(Math.round((x+1e-9)*10**d)/10**d).toFixed(d)});
 return {A,fl,w,L,q,eng:val('en'),soling,wall,main,extra,kind,trad,wallName:W[1],use:USE[$('ty').value][0]};
}
function show(){
 const c=calc(),q=c.q;
 $('bBig').innerHTML=`<span class="n">${fmt(q.cement,1)}</span><small>mt</small>`;
 const row=(a,b,s='')=>`<li><span>${a}</span><b>${b}${s?` <span class="sub">(${s})</span>`:''}</b></li>`,nm=k=>c.L.find(l=>l[0]===k)[1];
 $('bRows').innerHTML=row('Cement in bags',fmt(Math.ceil(q.cement/0.05-1e-6))+' bags')+row('Sand',fmt(q.sand,1)+' mt',fmt(q.sand/SAND/CFT)+' cft')+row('Aggregates',fmt(q.agg,1)+' mt',fmt(q.agg/AGG/CFT)+' cft')+row('Boulders',fmt(q.boulder,1)+' mt',fmt(q.boulder/STONE/CFT)+' cft')
  +row('TMT bars',fmt(q.steel)+' kg',fmt(q.steel/1000,1)+' mt')+('frame' in q?row('Structural steel',q.frame?fmt(q.frame)+' kg':'Not entered',q.frame?fmt(q.frame/1000,1)+' mt':''):'')+(q.brick||!('panel' in q||own(c.kind))?row(nm('brick'),fmt(q.brick)+' nos'):'')+('panel' in q?row(nm('panel'),fmt(q.panel)+' m²',fmt(q.panel/SQFT)+' sq ft'):'')+('earth' in q?row('Soil for the walls',fmt(q.earth,1)+' m³'):'')
  +row('Timber',fmt(q.timber)+' cft')+row('Engineered timber',c.eng?fmt(c.eng)+' cft':'Not entered');
 const k=c.kind,miss=[];
 if(own(k)&&!c.main)miss.push('Enter the length of the main walls.');
 if($('rw').value==='yes'&&!c.extra)miss.push('Enter the length of the stone retaining or boundary wall.');
 if($('tr').value==='yes'&&!c.trad)miss.push('Enter the traditional timber. Now only door and window timber is counted.');
 if(k==='timber'&&!c.trad)miss.push('Enter the timber of the frame under Traditional or structural timber.');
 if(k==='lgsf'&&!val('rP'))miss.push('Ask the supplier for the weight of the light steel and enter it under Change the rates.');
 if((k==='load'||own(k))&&c.fl>2)miss.push('Load-bearing walls are normally used only up to 2 floors. Ask a structural engineer.');
 if(k==='peb'&&c.fl>1)miss.push('The PEB steel weight is for one floor. More floors need more steel, so ask the supplier.');
 if($('ty').value==='temple')miss.push('Thick walls, statue bases and chortens need much more than these rates.');
 $('bWarn').hidden=!miss.length;$('bWarn').textContent=miss.join(' ');
 $('bArea').textContent=`For ${fmt(c.A)} sq ft (${fmt(c.A*SQFT)} m²), with ${val('ws')}% wastage`;
}
/* ---- a small Excel file with formulas, made in the browser ---- */
const X=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
function zip(files){
 const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0}),enc=new TextEncoder(),out=[],dir=[];let off=0;
 const n2=v=>[v&255,v>>8&255],n4=v=>[v&255,v>>>8&255,v>>>16&255,v>>>24&255];
 for(const [name,text] of files){const nm=enc.encode(name),d=enc.encode(text);let c=~0;for(const b of d)c=T[(c^b)&255]^(c>>>8);c=~c>>>0;
  const h=[...n2(20),...n2(0),...n2(0),...n2(0),...n2(0x5921),...n4(c),...n4(d.length),...n4(d.length),...n2(nm.length),...n2(0)];
  out.push(new Uint8Array([80,75,3,4,...h]),nm,d);dir.push(new Uint8Array([80,75,1,2,...n2(20),...h,...n2(0),...n2(0),...n2(0),...n4(0),...n4(off)]),nm);off+=30+nm.length+d.length}
 const size=dir.reduce((a,b)=>a+b.length,0);
 return [...out,...dir,new Uint8Array([80,75,5,6,0,0,0,0,...n2(files.length),...n2(files.length),...n4(size),...n4(off),0,0])];
}
function excel(){
 const c=calc(),q=c.q,name=$('nm').value.trim()||'Building';
 const S=(r,t,s=0)=>`<c r="${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${X(t)}</t></is></c>`,N=(r,v,s=0)=>`<c r="${r}" s="${s}"><v>${v}</v></c>`,F=(r,f,v,s=0)=>`<c r="${r}" s="${s}"><f>${X(f)}</f><v>${v}</v></c>`;
 const row=(n,cells,h)=>`<row r="${n}"${h?` ht="${h}" customHeight="1"`:''}>${cells.join('')}</row>`,sheet=(cols,rows,extra='',land='')=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>${cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData>${extra}<pageSetup paperSize="9" orientation="${land||'portrait'}" fitToWidth="1" fitToHeight="0"/></worksheet>`;
 const first=10,at=Object.fromEntries(c.L.map((l,i)=>[l[0],first+i]));
 const EX={boulder:'($B$3*0.09290304/$B$5*$B$6*0.0254+$B$7*1.15)*1.5',sand:'$B$7*0.33*1.33*6/7*1.6',cement:'$B$7*0.33*1.33/7/0.0347*0.05'};
 const calcRows=[row(1,[S('A1','How the quantities were calculated',1)]),row(3,[S('A3','Built-up area, all floors (sq ft)'),N('B3',+c.A.toFixed(2),4)]),row(4,[S('A4','Wastage (%)'),N('B4',val('ws'),4)]),row(5,[S('A5','Number of floors'),N('B5',c.fl,4)]),row(6,[S('A6','Stone packing under ground floor (inch)'),N('B6',val('so'),4)]),row(7,[S('A7','Stone walls, all (m³)'),N('B7',+c.wall.toFixed(6),4)]),
  row(9,['Material','Rate per sq ft','Unit of rate','Multiply by','Added separately','Quantity','Unit'].map((t,i)=>S('ABCDEFG'[i]+9,t,2)),32),
  ...c.L.map(([k,n,r,u,f,add,fu,d],i)=>{const y=first+i,core=`($B$3*B${y}*D${y}+E${y})*(1+$B$4/100)`;return row(y,[S('A'+y,n,3),N('B'+y,r,5),S('C'+y,u,3),N('D'+y,f||0,6),EX[k]?F('E'+y,EX[k],+add.toFixed(6),6):N('E'+y,+add.toFixed(6),k==='timber'||k==='earth'?5:6),F('F'+y,k==='brick'?`ROUNDUP(ROUND(${core},6),0)`:`ROUND(${core},${d})`,q[k],d?7:8),S('G'+y,fu,3)])}),
  row(first+c.L.length+1,[S('A'+(first+c.L.length+1),'Yellow cells can be changed. The Materials sheet follows them.')]),row(first+c.L.length+2,[S('A'+(first+c.L.length+2),`Loose weights used: sand 1.6 t, aggregates 1.5 t and boulders 1.5 t for each m³. One cement bag is 50 kg.`)]),
  row(first+c.L.length+3,[S('A'+(first+c.L.length+3),'Walls are counted as bricks of 190 × 90 × 90 mm first. One brick covers 0.01 m² of wall face.')]),row(first+c.L.length+4,[S('A'+(first+c.L.length+4),'Rough estimate for early planning only. Take the final quantities from the drawings, bar schedule and BoQ.')])];
 const H=['Sl. No','Project Name','Sand (mt)','Boulders (mt)','Aggregates (mt)','Timber (cft)','Engineered Timber (cft)','Cement (mt)','TMT Bars(kg)','Bricks & Concrete Blocks','Any other materials (Please specify)'],K='ABCDEFGHIJK',G=(col,k,s)=>F(col+4,`Calculation!F${at[k]}`,q[k],s);
 const OTHER=c.L.filter(l=>['frame','panel','earth'].includes(l[0])&&q[l[0]]).map(l=>[l[0],l[1],l[6],l[7]]);
 const main=[row(1,[S('A1','Construction materials requirement estimate',1)]),row(3,H.map((h,i)=>S(K[i]+3,h,2)),48),
  row(4,[N('A4',1,8),S('B4',name,3),G('C','sand',7),G('D','boulder',7),G('E','agg',7),G('F','timber',8),c.eng?N('G4',c.eng,8):S('G4','To be ascertained later',3),G('H','cement',7),G('I','steel',8),G('J','brick',8),OTHER.length?F('K4',OTHER.map(([k,n,u,d])=>`"${n}: "&TEXT(Calculation!F${at[k]},"${d?'#,##0.0':'#,##0'}")&" ${u}"`).join('&"; "&'),X(OTHER.map(([k,n,u,d])=>`${n}: ${q[k].toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})} ${u}`).join('; ')),3).replace('<c ','<c t="str" '):S('K4','',3)],OTHER.length?64:34),
  row(6,[S('A6',`Rough estimate from a built-up area of ${fmt(c.A)} sq ft (${fmt(c.A*SQFT)} m²), ${c.fl} floor${c.fl>1?'s':''}. Use: ${c.use}. Structure: ${STR[c.kind]}.${c.wallName?` Walls: ${c.wallName}.`:''} Final quantities must come from the drawings and BoQ.`)])];
 const bd='<border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border>',xf=(n,f,fi,b,al)=>`<xf numFmtId="${n}" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" ${al}/></xf>`;
 const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.0"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1DFD9"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF6CC"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>${bd}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9">${xf(0,0,0,0,'')}${xf(0,1,0,0,'')}${xf(0,2,2,1,'horizontal="center" wrapText="1"')}${xf(0,0,0,1,'wrapText="1"')}${xf(4,0,3,1,'')}${xf(2,0,3,1,'')}${xf(0,0,0,1,'')}${xf(164,0,0,1,'')}${xf(3,0,0,1,'')}</cellXfs></styleSheet>`;
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',hd='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',pk='http://schemas.openxmlformats.org/package/2006/',ct='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const parts=zip([['[Content_Types].xml',`${hd}<Types xmlns="${pk}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${ct}worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="${ct}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}styles+xml"/></Types>`],
  ['_rels/.rels',`${hd}<Relationships xmlns="${pk}relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',`${hd}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}"><sheets><sheet name="Materials" sheetId="1" r:id="rId1"/><sheet name="Calculation" sheetId="2" r:id="rId2"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>`],
  ['xl/_rels/workbook.xml.rels',`${hd}<Relationships xmlns="${pk}relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
  ['xl/worksheets/sheet1.xml',sheet([7,32,12,13,14,12,16,12,13,16,22],main,'','landscape')],['xl/worksheets/sheet2.xml',sheet([34,14,12,13,16,14,9],calcRows)],['xl/styles.xml',styles]]);
 const nm=name.replace(/[\\/:*?"<>|#%&']+/g,' ').trim().replace(/\s+/g,'-').slice(0,50);
 return new File(parts,`Material-estimate-${nm}.xlsx`,{type:ct+'sheet'});
}
/* ---- inputs ---- */
const parts=()=>{const k=$('st').value,on={main:own(k),rw:$('rw').value==='yes',tr:$('tr').value==='yes'};document.querySelectorAll('[data-on]').forEach(e=>e.hidden=!on[e.dataset.on]);
 $('wlN').textContent=own(k)?'Inside walls':'Walls';$('mwN').textContent=k==='earth'?'Rammed earth walls':'Stone walls'};
$('st').addEventListener('input',()=>{const k=$('st').value;wallList(own(k)?'none':k==='peb'?'panel':k==='lgsf'?'board':k==='timber'?'wood':'brick');if(k==='timber')$('tr').value='yes';setRates();parts()});
$('ty').addEventListener('input',setRates);$('wl').addEventListener('input',setRates);['rw','tr'].forEach(i=>$(i).addEventListener('input',parts));
$('reR').addEventListener('click',()=>{setRates();$('rT').value=0.06;save();show()});
$('un').addEventListener('input',()=>{const m=$('un').value==='m';[['ar',SQFT,2],['wL',FT,2],['wH',FT,2],['sL',FT,2],['sH',FT,2],['wT',25.4,0],['sT',25.4,0]].forEach(([i,k,d])=>{const v=parseFloat($(i).value);if(isFinite(v))$(i).value=+(m?v*k:v/k).toFixed(m?d:1)});unit=$('un').value;labels()});
const labels=()=>{const m=unit==='m',t={a:m?'m²':'sq ft',l:m?'m':'ft',t:m?'mm':'inch'};document.querySelectorAll('[data-u]').forEach(e=>e.textContent=t[e.dataset.u])};
IN.forEach(i=>$(i).addEventListener('input',()=>{save();show()}));
const ok=()=>{if(val('ar'))return true;$('bMsg').textContent='Enter the built-up area first.';return false};
const can=(()=>{try{return !!navigator.canShare&&navigator.canShare({files:[excel()]})}catch(e){return false}})();
$('bShare').hidden=!can;if(!can)$('bSave').className='primary';
$('bShare').addEventListener('click',()=>{if(ok())navigator.share({files:[excel()]}).catch(e=>{if(e.name!=='AbortError')$('bMsg').textContent='Sharing did not work. Press Save Excel, then send the file.'})});
$('bSave').addEventListener('click',()=>{if(!ok())return;const f=excel(),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);$('bMsg').textContent='Excel saved: '+f.name});
if(newUse||!old.rC)setRates();labels();parts();show();
}
