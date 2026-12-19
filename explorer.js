'use strict';
(() => {
const $=id=>document.getElementById(id);
const colors=['#087e83','#c05b32','#4269ad','#8755ae','#54802b','#b44376','#287baf','#89712a','#365b68','#a34942','#716ba8','#4d8872'];
const catalog={
 salePrice:['아파트 평균 매매가격','만원'],jeonsePrice:['아파트 평균 전세가격','만원'],
 totalSalePrice:['전체 주택 평균 매매가격','만원'],totalJeonsePrice:['전체 주택 평균 전세가격','만원'],
 saleIndex:['아파트 매매가격지수','지수'],jeonseIndex:['아파트 전세가격지수','지수'],
 saleRate:['아파트 매매 변동률','%'],jeonseRate:['아파트 전세 변동률','%'],rentRate:['아파트 월세 변동률','%'],
 permits:['주택 인허가량 · 월간','호'],starts:['주택 착공량 · 월간','호'],
 completions:['주택 준공량 · 월간','호'],sales:['주택 분양량 · 월간','호'],
 unsold:['미분양 주택','호'],completed:['준공 후 미분양','호'],population:['주민등록인구','명'],
 official:['공동주택 공시가격 변동률 · 연간','%'],officialPrice:['공동주택 평균 공시가격 · 연간','만원']
};
const rebFields=['salePrice','jeonsePrice','totalSalePrice','totalJeonsePrice','saleIndex','jeonseIndex'];
const maps=Object.fromEntries(Object.keys(catalog).map(k=>[k,new Map()]));
const selected=[];let months=[],ready=false,activeDates=[],plotInfo=null;
const format=n=>n==null?'—':Number(n).toLocaleString('ko-KR',{maximumFractionDigits:2});
const label=r=>r.replaceAll('|',' ');
const element=(tag,text,cls)=>{let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
function put(k,r,d,v){if(!r||!d||typeof v!=='number'||!Number.isFinite(v))return;
 let a=maps[k].get(r);if(!a)maps[k].set(r,a=new Map());a.set(d,v)}
function monthNumber(d){let [y,m]=d.split('-').map(Number);return y*12+m-1}
function monthString(n){return Math.floor(n/12)+'-'+String(n%12+1).padStart(2,'0')}
function loadData(d,reb){
 reb.months.forEach((m,i)=>{for(const [r,fields] of Object.entries(reb.regions))for(const k of rebFields)put(k,r,m,fields[k]?.[i])});
 for(const a of [d.prices.records,d.prices.districts.records])for(const x of a)
  for(const [k,f] of [['saleRate','sale'],['jeonseRate','jeonse'],['rentRate','rent']])put(k,x.region,x.month,x[f]);
 for(const k of ['permits','starts','completions','sales']){
  let raw=d.supply[k].rows,lookup=new Map(raw.map(x=>[x.region+'|'+x.date,x]));
  for(const x of raw){let n=monthNumber(x.date),prev=lookup.get(x.region+'|'+monthString(n-1));
   let v=x.date.endsWith('-01')?x.total:(prev&&x.total!=null&&prev.total!=null?x.total-prev.total:null);
   put(k,x.region,x.date,v)}
 }
 for(const [m,p,s,total,done] of d.unsold.rows)for(const [k,v] of [['unsold',total],['completed',done]])put(k,s==='계'?p:p+'|'+s,m,v);
 for(const [m,group] of Object.entries(d.popHistory.months)){let total=0,count=0;
  for(const [r,v] of Object.entries(group)){if(r.endsWith('|계')){let p=r.split('|')[0];put('population',p,m,v);if(p!=='전국'&&p!=='전남광주'){total+=v;count++}}else put('population',r,m,v)}
  if(count&&!('전국|계' in group))put('population','전국',m,total)
 }
 for(const x of d.official)if(x.type==='전체'||x.type==='평균 금액')put(x.type==='전체'?'official':'officialPrice',x.region,x.year+'-01',x.value);
 const all=new Set();for(const map of Object.values(maps))for(const vals of map.values())for(const m of vals.keys())all.add(m);
 const sorted=[...all].sort();months=Array.from({length:monthNumber(sorted.at(-1))-monthNumber(sorted[0])+1},(_,i)=>monthString(monthNumber(sorted[0])+i));
 $('seriesEnd').replaceChildren(...months.slice().reverse().map(m=>{let o=element('option',m);o.value=m;return o}));
 $('seriesMetric').replaceChildren(...Object.entries(catalog).map(([k,[n]])=>{let o=element('option',n);o.value=k;return o}));
 updateRegions();ready=true;
 for(const k of ['salePrice','jeonsePrice','permits'])if(maps[k].has('서울'))selected.push({k,r:'서울'});
 render();
}
function updateRegions(){
 let k=$('seriesMetric').value,old=$('seriesRegion').value;
 let keys=[...maps[k].keys()].sort((a,b)=>a==='전국'?-1:b==='전국'?1:label(a).localeCompare(label(b),'ko'));
 $('seriesRegion').replaceChildren(...keys.map(r=>{let o=element('option',label(r));o.value=r;return o}));
 $('seriesRegion').value=keys.includes(old)?old:keys.includes('서울')?'서울':keys[0]||'';
}
function period(){
 let end=monthNumber($('seriesEnd').value||months.at(-1)),len=+ $('seriesRange').value;
 return months.filter(m=>monthNumber(m)<=end&&(len===999||monthNumber(m)>end-len));
}
function valuesFor(s,ms){
 let raw=maps[s.k].get(s.r),unit=catalog[s.k][1],baseMode=$('seriesScale').value==='base'&&unit!=='%';
 let base=baseMode?ms.map(m=>raw?.get(m)).find(v=>v!=null&&v!==0):null;
 return {unit:baseMode?'기준 100':unit,values:ms.map(m=>{let v=raw?.get(m);return v==null?null:baseMode?(base==null?null:v/base*100):v})};
}
function render(){
 if(!ready)return;
 $('seriesList').replaceChildren(...selected.map((s,i)=>{
  let c=element('div',null,'series-chip'),dot=element('i'),b=element('button','×');dot.style.background=colors[i];
  b.setAttribute('aria-label',catalog[s.k][0]+' '+label(s.r)+' 삭제');b.onclick=()=>{selected.splice(i,1);render()};
  c.append(dot,element('span',label(s.r)+' · '+catalog[s.k][0]),b);return c
 }));
 activeDates=period();let series=selected.map((s,i)=>({...s,...valuesFor(s,activeDates),color:colors[i]}));
 draw(series,activeDates);table(series,activeDates);
 $('seriesTip').textContent='그래프에 포인터를 올리거나 좌우 방향키를 눌러 월별 값을 확인하세요.';
}
function draw(series,ms){
 let box=$('seriesChart');box.replaceChildren();plotInfo=null;
 if(!series.length||!ms.length){box.append(element('p','지표를 추가하면 그래프가 표시됩니다.','hint'));return}
 const units=[...new Set(series.map(s=>s.unit))];
 const raw=$('seriesScale').value==='raw';
 let width=Math.max(box.clientWidth||800,raw?Math.max(620,units.length*62+300):340),height=width<600?310:420;
 let leftUnits=units.filter((_,i)=>i%2===0),rightUnits=units.filter((_,i)=>i%2===1);
 let left=20+leftUnits.length*58,right=width-16-rightUnits.length*58,top=35,bottom=height-42;
 let scales=new Map();
 for(const u of units){
  let vs=series.filter(s=>s.unit===u).flatMap(s=>s.values.filter(v=>v!=null));
  let lo=vs.length?Math.min(...vs):0,hi=vs.length?Math.max(...vs):1;
  if(lo===hi){let pad=Math.abs(lo)*.05||1;lo-=pad;hi+=pad}
  else {let pad=(hi-lo)*.07;lo-=pad;hi+=pad}
  scales.set(u,{lo,hi,y:v=>bottom-(v-lo)/(hi-lo)*(bottom-top)});
 }
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('role','img');svg.setAttribute('aria-label','선택한 지역별 지표 비교');
 if(raw&&width>box.clientWidth+1){svg.style.minWidth=width+'px';box.style.overflowX='auto'}else box.style.overflowX='hidden';
 const X=i=>left+(right-left)*(ms.length===1?.5:i/(ms.length-1));
 const node=(tag,attrs,text)=>{let e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!=null)e.textContent=text;svg.append(e);return e};
 for(let j=0;j<=4;j++){let y=top+(bottom-top)*j/4;node('line',{x1:left,x2:right,y1:y,y2:y,stroke:'#dce7e9'})}
 for(const [i,u] of units.entries()){
  let scale=scales.get(u),onLeft=i%2===0,offset=Math.floor(i/2)*58;
  let x=onLeft?left-7-offset:right+7+offset,anchor=onLeft?'end':'start';
  node('text',{x,y:19,'text-anchor':anchor,'font-size':11,fill:'#496573'},u);
  for(let j=0;j<=4;j++){let v=scale.hi-(scale.hi-scale.lo)*j/4,y=top+(bottom-top)*j/4;
   node('text',{x,y:y+4,'text-anchor':anchor,'font-size':11,fill:'#496573'},format(v))}
 }
 let ticks=Math.min(ms.length,width<600?4:7);
 for(let j=0;j<ticks;j++){let i=ticks===1?0:Math.round(j*(ms.length-1)/(ticks-1));
  node('text',{x:X(i),y:height-15,'text-anchor':j===0?'start':j===ticks-1?'end':'middle','font-size':11,fill:'#496573'},ms[i])}
 for(const s of series){let path='',last=-1,scale=scales.get(s.unit);
  s.values.forEach((v,i)=>{if(v==null)return;
   let connected=last>=0&&(i-last===1||(s.k.startsWith('official')&&i-last<=12));
   path+=(connected?'L':'M')+X(i)+','+scale.y(v)+' ';last=i;
   if(!connected&&s.values[i+1]==null)node('circle',{cx:X(i),cy:scale.y(v),r:2.5,fill:s.color});
  });
  node('path',{d:path,fill:'none',stroke:s.color,'stroke-width':2.5,'stroke-linejoin':'round','stroke-linecap':'round'});
 }
 let cursor=node('line',{x1:left,x2:left,y1:top,y2:bottom,stroke:'#607a84','stroke-dasharray':'4 4',visibility:'hidden'});
 const dots=series.map(s=>node('circle',{r:4,fill:s.color,stroke:'white','stroke-width':1.5,visibility:'hidden'}));
 function show(i){i=Math.max(0,Math.min(ms.length-1,i));plotInfo.i=i;
  cursor.setAttribute('x1',X(i));cursor.setAttribute('x2',X(i));cursor.setAttribute('visibility','visible');
  let tip=$('seriesTip');tip.replaceChildren(element('strong',ms[i]+'　'));
  series.forEach((s,j)=>{let v=s.values[i],dot=dots[j];dot.setAttribute('visibility',v==null?'hidden':'visible');
   if(v!=null){dot.setAttribute('cx',X(i));dot.setAttribute('cy',scales.get(s.unit).y(v))}
   let t=element('span',label(s.r)+' '+catalog[s.k][0]+' '+format(v)+(v==null?'':' '+s.unit));t.style.color=s.color;tip.append(t)
  })
 }
 plotInfo={i:0,show};svg.addEventListener('pointermove',e=>{let rect=svg.getBoundingClientRect(),x=(e.clientX-rect.left)*width/rect.width;show(Math.round((x-left)/(right-left)*(ms.length-1)))});
 box.append(svg);
}
function table(series,ms){
 let h=$('seriesHead'),b=$('seriesBody');h.replaceChildren();b.replaceChildren();
 let tr=element('tr');tr.append(element('th','기준월'));
 for(const s of series)tr.append(element('th',label(s.r)+' · '+catalog[s.k][0]+' ('+s.unit+')'));
 h.append(tr);let frag=document.createDocumentFragment();
 for(let i=ms.length-1;i>=0;i--){let row=element('tr');row.append(element('td',ms[i]));
  for(const s of series)row.append(element('td',format(s.values[i]),'num'));frag.append(row)}
 b.append(frag);
}
$('seriesMetric').onchange=updateRegions;
$('addSeries').onclick=()=>{if(!ready)return;let k=$('seriesMetric').value,r=$('seriesRegion').value;
 if(!r||selected.some(s=>s.k===k&&s.r===r))return;
 if(selected.length>=colors.length){$('seriesTip').textContent='최대 12개 지표를 비교할 수 있습니다.';return}
 selected.push({k,r});render()};
$('clearSeries').onclick=()=>{selected.length=0;render()};
for(const id of ['seriesScale','seriesRange','seriesEnd'])$(id).onchange=render;
$('seriesChart').addEventListener('keydown',e=>{if(plotInfo&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();plotInfo.show(plotInfo.i+(e.key==='ArrowLeft'?-1:1))}});
$('seriesCsv').onclick=()=>{
 let ms=period(),series=selected.map(s=>({...s,...valuesFor(s,ms)})),q=v=>'"'+String(v??'').replaceAll('"','""')+'"';
 let lines=[['기준월',...series.map(s=>label(s.r)+' '+catalog[s.k][0]+' ('+s.unit+')')],...ms.map((m,i)=>[m,...series.map(s=>s.values[i])])];
 let a=element('a'),url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(row=>row.map(q).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));
 a.href=url;a.download='MMK_지표비교.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
};
const rebPromise=fetch('reb-prices.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('가격 자료 '+r.status);return r.json()});
function start(data){rebPromise.then(reb=>loadData(data,reb)).catch(err=>{$('seriesHint').textContent='비교 자료를 불러오지 못했습니다. '+err.message})}
if(window.housingData)start(window.housingData);else window.addEventListener('housing-data-ready',e=>start(e.detail),{once:true});
window.addEventListener('housing-view',e=>{if(e.detail==='compare'&&ready)requestAnimationFrame(render)});
let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(render,180)});
})();
