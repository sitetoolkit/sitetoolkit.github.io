/* Building material estimate from the built-up area. All rates are per sq ft of built-up area. */
{
const $=id=>document.getElementById(id),SQFT=0.09290304,CFT=0.0283168,FT=0.3048;
const fmt=(n,d=0)=>n.toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
const val=id=>{const v=parseFloat($(id).value);return isFinite(v)&&v>0?v:0};
/* light, normal and heavy building: cement bags, steel kg, sand cft, aggregate cft, bricks */
const RATE={light:[0.35,3,1.2,1.3,8],normal:[0.4,4,1.5,1.5,8],heavy:[0.5,4.5,1.8,2,10]};
const RID=['rC','rS','rN','rA','rB'],SAND=1.6,AGG=1.5,STONE=1.5; /* tonnes in one loose m³ */
const KEY='stk-building',IN=['nm','un','ar','fl','ty','st','wl','wL','wH','wT','tt','so','sw','rT','en','ws',...RID];
let old={};try{old=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
IN.forEach(i=>{if(old[i]!=null)$(i).value=old[i]});
/* a link can carry the first values, for example #un=m&ar=1000&fl=2 */
const link=new URLSearchParams(location.hash.slice(1)),pick=(i,ok)=>{const v=link.get(i);if(v!=null&&ok(v))$(i).value=v};
pick('un',v=>/^(ft|m)$/.test(v));pick('ar',v=>/^\d{1,8}(\.\d{1,3})?$/.test(v));pick('fl',v=>/^([1-9]|10)$/.test(v));
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(IN.map(i=>[i,$(i).value]))))}catch(e){}};
let unit=$('un').value;
function calc(){
 const m=unit==='m',A=val('ar')*(m?1/SQFT:1),fl=Math.max(1,Math.round(val('fl'))||1),w=1+val('ws')/100;
 const soling=A*SQFT/fl*val('so')*0.0254,kind=$('st').value,wall=kind==='stone'?val('wL')*val('wH')*(m?1:FT*FT)*val('wT')*0.0254*fl:val('sw')*(m?1:CFT),trad=kind==='rcc'?0:val('tt'),stone=soling+wall*1.15; /* 1.15 m³ of stone for 1 m³ of wall */
 const mor=wall*0.33*1.33; /* dry mortar 1 : 6 in the stone walls */
 const blocks=kind!=='stone'&&$('wl').value==='block',R=RID.map(val);
 /* [key, name, rate, unit of the rate, factor to the final unit, added for stone work, final unit, decimals] */
 const L=[['sand','Sand',R[2],'cft',CFT*SAND,mor*6/7*SAND,'mt',1],['boulder','Boulders',0,'','',stone*STONE,'mt',1],['agg','Aggregates',R[3],'cft',CFT*AGG,0,'mt',1],['timber','Timber',val('rT'),'cft',1,trad,'cft',0],
  ['cement','Cement',R[0],'bags',0.05,mor/7/0.0347*0.05,'mt',1],['steel','TMT bars',R[1],'kg',1,0,'kg',0],['brick',blocks?'Concrete blocks':'Bricks',R[4],'bricks',blocks?1/8:1,0,'nos',0]];
 const q={};L.forEach(([k,,r,,f,add,,d])=>{const x=(A*r*(f||0)+add)*w;q[k]=k==='brick'?Math.ceil(+x.toFixed(6)):+(Math.round((x+1e-9)*10**d)/10**d).toFixed(d)});
 return {A,fl,w,L,q,blocks,eng:val('en'),soling,wall,kind,trad};
}
function show(){
 const c=calc(),q=c.q;
 $('bBig').innerHTML=`<span class="n">${fmt(q.cement,1)}</span><small>mt</small>`;
 const row=(a,b,s='')=>`<li><span>${a}</span><b>${b}${s?` <span class="sub">(${s})</span>`:''}</b></li>`;
 $('bRows').innerHTML=row('Cement in bags',fmt(Math.ceil(q.cement/0.05-1e-6))+' bags')+row('Sand',fmt(q.sand,1)+' mt',fmt(q.sand/SAND/CFT)+' cft')+row('Aggregates',fmt(q.agg,1)+' mt',fmt(q.agg/AGG/CFT)+' cft')+row('Boulders',fmt(q.boulder,1)+' mt',fmt(q.boulder/STONE/CFT)+' cft')
  +row('TMT bars',fmt(q.steel)+' kg',fmt(q.steel/1000,1)+' mt')+row(c.blocks?'Concrete blocks':'Bricks',fmt(q.brick)+' nos')+row('Timber',fmt(q.timber)+' cft')+row('Engineered timber',c.eng?fmt(c.eng)+' cft':'Not entered');
 const miss=[];if(c.kind==='stone'&&!c.wall)miss.push('Enter the length of the stone walls. Without it, boulders are far too low.');if(c.kind!=='rcc'&&!c.trad)miss.push('Enter the traditional timber. Now only door and window timber is counted.');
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
 const calcRows=[row(1,[S('A1','How the quantities were calculated',1)]),row(3,[S('A3','Built-up area, all floors (sq ft)'),N('B3',+c.A.toFixed(2),4)]),row(4,[S('A4','Wastage (%)'),N('B4',val('ws'),4)]),row(5,[S('A5','Number of floors'),N('B5',c.fl,4)]),row(6,[S('A6','Stone layer under ground floor (inch)'),N('B6',val('so'),4)]),row(7,[S('A7','Stone walls (m³)'),N('B7',+c.wall.toFixed(6),4)]),
  row(9,['Material','Rate per sq ft','Unit of rate','Multiply by','Added for stone or timber work','Quantity','Unit'].map((t,i)=>S('ABCDEFG'[i]+9,t,2)),32),
  ...c.L.map(([k,n,r,u,f,add,fu,d],i)=>{const y=first+i,core=`($B$3*B${y}*D${y}+E${y})*(1+$B$4/100)`;return row(y,[S('A'+y,n,3),N('B'+y,r,5),S('C'+y,u,3),N('D'+y,f||0,6),EX[k]?F('E'+y,EX[k],+add.toFixed(6),6):N('E'+y,add,k==='timber'?5:6),F('F'+y,k==='brick'?`ROUNDUP(ROUND(${core},6),0)`:`ROUND(${core},${d})`,q[k],d?7:8),S('G'+y,fu,3)])}),
  row(18,[S('A18','Yellow cells can be changed. The Materials sheet follows them.')]),row(19,[S('A19',`Loose weights used: sand 1.6 t, aggregates 1.5 t and boulders 1.5 t for each m³. One cement bag is 50 kg.`)]),
  row(20,[S('A20',c.blocks?'One 400 × 200 × 200 mm block takes the place of 8 bricks.':'Bricks are 190 × 90 × 90 mm.')]),row(21,[S('A21','Rough estimate for early planning only. Take the final quantities from the drawings, bar schedule and BoQ.')])];
 const H=['Sl. No','Project Name','Sand (mt)','Boulders (mt)','Aggregates (mt)','Timber (cft)','Engineered Timber (cft)','Cement (mt)','TMT Bars(kg)','Bricks & Concrete Blocks','Any other materials (Please specify)'],K='ABCDEFGHIJK',G=(col,k,s)=>F(col+4,`Calculation!F${at[k]}`,q[k],s);
 const main=[row(1,[S('A1','Construction materials requirement estimate',1)]),row(3,H.map((h,i)=>S(K[i]+3,h,2)),48),
  row(4,[N('A4',1,8),S('B4',name,3),G('C','sand',7),G('D','boulder',7),G('E','agg',7),G('F','timber',8),c.eng?N('G4',c.eng,8):S('G4','To be ascertained later',3),G('H','cement',7),G('I','steel',8),G('J','brick',8),S('K4','',3)],34),
  row(6,[S('A6',`Rough estimate from a built-up area of ${fmt(c.A)} sq ft (${fmt(c.A*SQFT)} m²), ${c.fl} floor${c.fl>1?'s':''}, ${{rcc:'RCC frame',trad:'RCC frame with traditional timber work',stone:'stone walls with traditional timber work'}[c.kind]}. Final quantities must come from the drawings and BoQ.`)])];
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
const setRates=()=>{const st=$('st').value==='stone';RATE[st?'light':$('ty').value].forEach((v,i)=>$(RID[i]).value=st&&i===4?0:v)};
const parts=()=>{const k=$('st').value;document.querySelectorAll('[data-for-st]').forEach(e=>e.hidden=!e.dataset.forSt.split(' ').includes(k));$('ty').closest('div').hidden=k==='stone'};
$('ty').addEventListener('input',setRates);$('st').addEventListener('input',()=>{setRates();parts()});
$('reR').addEventListener('click',()=>{setRates();$('rT').value=0.06;save();show()});
$('un').addEventListener('input',()=>{const m=$('un').value==='m';[['ar',SQFT],['sw',CFT],['wL',FT],['wH',FT]].forEach(([i,k])=>{const v=parseFloat($(i).value);if(isFinite(v))$(i).value=+(m?v*k:v/k).toFixed(m?2:1)});unit=$('un').value;labels()});
const labels=()=>{const m=unit==='m';$('uA').textContent=m?'m²':'sq ft';$('uW').textContent=m?'m³':'cft';document.querySelectorAll('[data-l]').forEach(e=>e.textContent=m?'m':'ft')};
IN.forEach(i=>$(i).addEventListener('input',()=>{save();show()}));
const ok=()=>{if(val('ar'))return true;$('bMsg').textContent='Enter the built-up area first.';return false};
const can=(()=>{try{return !!navigator.canShare&&navigator.canShare({files:[excel()]})}catch(e){return false}})();
$('bShare').hidden=!can;if(!can)$('bSave').className='primary';
$('bShare').addEventListener('click',()=>{if(ok())navigator.share({files:[excel()]}).catch(e=>{if(e.name!=='AbortError')$('bMsg').textContent='Sharing did not work. Press Save Excel, then send the file.'})});
$('bSave').addEventListener('click',()=>{if(!ok())return;const f=excel(),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);$('bMsg').textContent='Excel saved: '+f.name});
labels();parts();show();
}
