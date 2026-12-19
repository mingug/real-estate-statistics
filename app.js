'use strict';
const $=id=>document.getElementById(id);
const modes={map:'지도·가격 추적',prices:'가격 변동표',permits:'인허가',sales:'분양',completions:'준공',starts:'착공',unsold:'미분양',population:'인구',official:'공시가격',compare:'지표 비교'};
const priceMetrics={sale:'매매 변동률',jeonse:'전세 변동률',rent:'월세 변동률',ratio:'전세가율',conversion:'전월세전환율',jeonse_rate:'전세대출 금리',mortgage_rate:'주택담보대출 금리'};
const regions=['서울','부산','대구','인천','광주','대전','울산','세종','경기','강원','충북','충남','전북','전남','경북','경남','제주'];
const metro=['서울','인천','경기'];
let data={},mode='map',metric='sale',mapIndicator='sale',mapPalette='value',region='전국',date='',zoom=1,view=null,rows=[],index=new Map(),dates=[],mapRegions=[],tableRows=[],notes=[];
const activeMode=()=>mode==='map'?(Object.keys(priceMetrics).includes(mapIndicator)?'prices':mapIndicator==='completed'?'unsold':mapIndicator):mode;
const fmt=n=>n==null?'—':Number(n).toLocaleString('ko-KR',{maximumFractionDigits:2});
const pct=n=>n==null?'—':(n>0?'+':'')+fmt(n)+'%';
const displayKey=k=>k.replaceAll('|',' ');
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
function options(node,items,selected){node.replaceChildren(...items.map(([v,t])=>{let o=el('option',t);o.value=v;return o}));if(items.some(x=>x[0]===selected))node.value=selected}
function listOptions(node,items,selected){options(node,items.map(x=>[x,displayKey(x)]),selected)}
function add(r,d,v,extra={}){if(typeof v==='number'&&Number.isFinite(v))rows.push({r,d,v,...extra})}
function build(){
 rows=[];let unit='%',label='',source='',kind='percent';
 const current=activeMode(),priceMode=current==='prices';
 if(priceMode){
  label=priceMetrics[metric];source='한국부동산원 R-ONE 및 은행 공시 자료 · 월별 전월 대비 변동률과 비율은 각각 다른 지표입니다.';
  let district=$('basis').value==='district';
  if(['ratio','conversion','jeonse_rate','mortgage_rate'].includes(metric))district=false;
  const arr=district?data.prices.districts.records:data.prices.records;
  for(const x of arr)add(x.region,x.month,x[metric]);
 }else if(['permits','starts','completions','sales'].includes(current)){
  label=modes[current];unit='호';kind='count';source='국토교통 통계누리 · 연중 누계와 월 실적을 선택할 수 있습니다. 분양은 공동주택 분양·임대·조합 기준입니다. 잠정치는 변경될 수 있습니다.';
  let field=$('supplyBasis').value,time=$('supplyTime').value,raw=data.supply[current].rows;
  let lookup=new Map(raw.map(x=>[x.region+'|'+x.date,x]));
  for(const x of raw){
   let v=x[field];
   if(time==='monthly'){
    let [y,m]=x.date.split('-').map(Number),prev=y+'-'+String(m-1).padStart(2,'0');
    let before=lookup.get(x.region+'|'+prev)?.[field];
    v=m===1?v:(field==='value'&&x.monthlyValue!=null?x.monthlyValue:(v!=null&&before!=null?v-before:null));
   }
   add(x.region,x.date,v,{provisional:x.provisional});
  }
 }else if(current==='unsold'){
  label=metric==='completed'?'준공 후 미분양':'전체 미분양';unit='호';kind='count';source='국토교통 통계누리 · 월말 미분양 주택 재고입니다.';
  for(const [d,p,s,total,completed] of data.unsold.rows)add(s==='계'?p:p+'|'+s,d,metric==='completed'?completed:total);
 }else if(current==='population'){
  label='주민등록인구';unit='명';kind='count';source='행정안전부 주민등록 인구통계 · 외국인 제외. 행정구역 변경으로 과거 지역과 경계가 다를 수 있습니다.';
  for(const [d,group] of Object.entries(data.popHistory.months)){
   let sum=0,seen=0;for(const [k,v] of Object.entries(group)){if(k.endsWith('|계')){let p=k.split('|')[0];add(p,d,v);if(p!=='전국'&&p!=='전남광주'){sum+=v;seen++}}else add(k,d,v)}
   if(seen&&!('전국|계' in group))add('전국',d,sum);
  }
 }else if(current==='official'){
  label=metric==='평균 금액'?'공동주택 평균 공시가격':'공동주택 공시가격 변동률';source=metric==='평균 금액'?'공동주택 호당 평균 공시가격 · 만원 단위. 공개된 일부 연도·지역만 표시합니다.':'국토교통부 공동주택 공시가격 연간 변동률 · 2007~2022 한국부동산연구원, 2023~2026 결정·공시 자료. 시도 단위이며 거래가격과 기준이 다릅니다.';
  if(metric==='평균 금액'){unit='만원';kind='count'}
  for(const x of data.official)if(x.type===metric)add(x.region,String(x.year),x.value);
 }
 rows.sort((a,b)=>a.d.localeCompare(b.d));
 index=new Map();for(const x of rows){if(!index.has(x.r))index.set(x.r,new Map());index.get(x.r).set(x.d,x)}
 dates=[...new Set(rows.map(x=>x.d))].sort().reverse();
 if(!index.has(region))region=index.has('전국')?'전국':([...index.keys()][0]||'전국');
 if(!dates.includes(date))date=dates[0]||'';
 $('sourceNote').textContent=source;
 return {label,unit,kind,priceMode};
}
let config={};
const val=(r,d=date)=>index.get(r)?.get(d)?.v??null;
const formatted=n=>n==null?'—':config.kind==='percent'?(['sale','jeonse','rent','전체','아파트','연립','다세대'].includes(metric)?pct(n):fmt(n)+'%'):fmt(n)+' '+config.unit;
function configureMetric(){
 let current=activeMode();
 if(mode==='map')metric=mapIndicator==='completed'?'completed':mapIndicator==='unsold'?'total':mapIndicator;
 let items=current==='prices'?Object.entries(priceMetrics):current==='unsold'?[['total','전체 미분양'],['completed','준공 후 미분양']]:current==='official'?[['전체','전체 공동주택 변동률'],['아파트','아파트 변동률'],['연립','연립 변동률'],['다세대','다세대 변동률'],['평균 금액','평균 공시가격 금액']]:[];
 if(!items.some(x=>x[0]===metric))metric=items[0]?.[0]||'';
 options($('metric'),items,metric);$('metricWrap').hidden=mode==='map'||!items.length;
 $('mapIndicatorWrap').hidden=mode!=='map';
 $('basisWrap').hidden=current!=='prices'||!['sale','jeonse','rent'].includes(metric);
 $('supplyWrap').hidden=!['permits','starts','completions','sales'].includes(current);
 $('supplyTimeWrap').hidden=$('supplyWrap').hidden;
 if(!$('supplyWrap').hidden){
  const items=current==='sales'?[['total','총합'],['sale','분양'],['rent','임대'],['association','조합']]:[['value','40㎡ 초과'],['total','전체 규모'],['small','40㎡ 이하']];
  options($('supplyBasis'),items,$('supplyBasis').value);
 }
 $('popFilterWrap').hidden=mode!=='map'&&!['population','unsold'].includes(current);
 $('chartModeWrap').hidden=!((mode==='map'||mode==='prices')&&['sale','jeonse','rent'].includes(metric));
}
function refresh(resetDate=false){
 configureMetric();if(resetDate)date='';
 config=build();
 listOptions($('region'),[...index.keys()].sort((a,b)=>a==='전국'?-1:b==='전국'?1:displayKey(a).localeCompare(displayKey(b),'ko')),region);
 listOptions($('date'),dates,date);
 render();
}
function render(){
 $('region').value=region;$('date').value=date;
 const history=[...(index.get(region)?.values()||[])].filter(x=>x.d<=date).sort((a,b)=>a.d.localeCompare(b.d));
 const current=val(region),prev=history.length>1?history[history.length-2]:null;
 const cards=[['선택 지역',displayKey(region)],['기준 시점',date||'자료 없음'],[config.label,formatted(current)],['직전 기록',prev?formatted(prev.v):'—']];
 $('cards').replaceChildren(...cards.map(([k,v])=>{let c=el('div',null,'card');c.append(el('span',k),el('strong',v));return c}));
 $('detailTitle').textContent=displayKey(region);$('detailText').textContent=config.label+' · '+date+' 기준';
 renderChart(history);renderMap();renderTable();renderNotes();
 $('status').textContent='자료 '+fmt(rows.length)+'건 · 최신 기준 '+(dates[0]||'없음');
}
function renderChart(history){
 let arr=history.slice(-Number($('range').value));
 if(!$('chartModeWrap').hidden&&$('chartMode').value==='compare'){renderComparison();return}
 const cumulative=!$('chartModeWrap').hidden&&$('chartMode').value==='index';
 if(cumulative){for(let i=arr.length-1;i>0;i--){if(monthNumber(arr[i].d)-monthNumber(arr[i-1].d)!==1){arr=arr.slice(i);break}}}
 if(cumulative&&arr.length){let value=100;arr=arr.map((x,i)=>{if(i)value*=1+x.v/100;return {...x,v:value}})}
 const box=$('chart');box.replaceChildren();
 if(!arr.length){box.append(el('p','선택 지역의 자료가 없습니다.','empty'));return}
 let min=Math.min(...arr.map(x=>x.v)),max=Math.max(...arr.map(x=>x.v));
 if(min===max){min-=1;max+=1}
 const w=320,h=166,l=43,r=10,t=12,b=27;
 const X=i=>l+(w-l-r)*(arr.length===1?.5:i/(arr.length-1)),Y=v=>t+(h-t-b)*(max-v)/(max-min);
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('role','img');svg.setAttribute('aria-label','선택 지역의 시계열 그래프');
 let grid='';for(let i=0;i<4;i++){let v=min+(max-min)*i/3,y=Y(v);grid+='<line x1="'+l+'" y1="'+y+'" x2="'+(w-r)+'" y2="'+y+'" stroke="#dce6e8"/><text x="'+(l-5)+'" y="'+(y+4)+'" text-anchor="end" font-size="10" fill="#58717d">'+fmt(v)+'</text>'}
 let line=arr.map((x,i)=>{let previous=arr[i-1],gap=previous&&(x.d.includes('-')?monthNumber(x.d)-monthNumber(previous.d)>1:Number(x.d)-Number(previous.d)>1);return (i&&!gap?'L':'M')+X(i)+','+Y(x.v)}).join(' ');
 svg.innerHTML=grid+'<path d="'+line+'" fill="none" stroke="#087e83" stroke-width="2.5" stroke-linejoin="round"/>'+
 arr.map((x,i)=>i===0||i===arr.length-1?'<text x="'+X(i)+'" y="'+(h-7)+'" text-anchor="'+(i===0?'start':'end')+'" font-size="10" fill="#58717d">'+x.d+'</text>':'').join('');
 box.append(svg,el('p',cumulative?'첫 관측월을 100으로 두고 월 변동률을 복리 적용한 참고 지수입니다.':'기준일까지 '+fmt(arr.length)+'개 관측값 · '+config.unit,'hint'));
}
function monthNumber(d){let [y,m]=d.split('-').map(Number);return y*12+m}
function renderComparison(){
 const box=$('chart');box.replaceChildren();
 const arr=(config.priceMode&&$('basis').value==='district'?data.prices.districts.records:data.prices.records)
  .filter(x=>x.region===region&&x.month<=date).sort((a,b)=>a.month.localeCompare(b.month)).slice(-Number($('range').value));
 const series=[['sale','매매','#b4512e'],['jeonse','전세','#087e83'],['rent','월세','#176b9b']];
 const values=arr.flatMap(x=>series.map(([k])=>x[k]).filter(v=>v!=null));
 if(!values.length){box.append(el('p','선택 지역의 자료가 없습니다.','empty'));return}
 let min=Math.min(0,...values),max=Math.max(0,...values);if(min===max)max++;
 const X=i=>40+265*(arr.length===1?.5:i/(arr.length-1)),Y=v=>12+115*(max-v)/(max-min);
 let svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 320 166');svg.setAttribute('role','img');svg.setAttribute('aria-label','매매 전세 월세 월별 변동률 비교');
 let markup='';for(let i=0;i<4;i++){let v=min+(max-min)*i/3,y=Y(v);markup+='<line x1="40" x2="305" y1="'+y+'" y2="'+y+'" stroke="#dce6e8"/><text x="35" y="'+(y+4)+'" text-anchor="end" font-size="10" fill="#58717d">'+fmt(v)+'%</text>'}
 for(const [k,name,c] of series){let path='',last=null;arr.forEach((x,i)=>{if(x[k]==null){last=null;return}let consecutive=last!=null&&monthNumber(x.month)-monthNumber(last)===1;path+=(consecutive?'L':'M')+X(i)+','+Y(x[k])+' ';last=x.month});markup+='<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="2.5"/>'}
 if(arr.length)markup+='<text x="40" y="153" font-size="10" fill="#58717d">'+arr[0].month+'</text><text x="305" y="153" text-anchor="end" font-size="10" fill="#58717d">'+arr.at(-1).month+'</text>';
 svg.innerHTML=markup;box.append(svg,el('p','매매 · 전세 · 월세 순으로 표시한 전월 대비 변동률입니다.','hint'));
 const legend=el('div',null,'legend');for(const [,name,c] of series){let s=el('span','● '+name);s.style.color=c;legend.append(s)}box.append(legend);
}
const ns='http://www.w3.org/2000/svg';
const provincePalette=['#c783a0','#80b7c4','#a0acd4','#9ab990','#cfad74','#bd99c9','#d49898','#b5a781','#87b5a3','#c5a27e','#cbb482','#d9a39b','#a5b9a0','#9ebbb5','#a9b6cb','#b8b48c'];
function provinceColor(p){let i=regions.indexOf(p);return provincePalette[(i<0?15:i)%provincePalette.length]}
function bounds(list){
 let b=[Infinity,Infinity,-Infinity,-Infinity];for(const x of list){if(!x.bounds)continue;let [a,c,d,e]=x.bounds;b=[Math.min(b[0],a),Math.min(b[1],c),Math.max(b[2],d),Math.max(b[3],e)]}return Number.isFinite(b[0])?b:[0,0,100,100];
}
function padded(b){let w=b[2]-b[0],h=b[3]-b[1],p=Math.max(w,h)*.04;return [b[0]-p,b[1]-p,w+2*p,h+2*p]}
function allMap(){return data.map.groups}
function selectRegion(r,fit=false){
 if(!index.has(r)&&r!=='全国'&&r!=='전국'&&!regions.includes(r)&&r!=='전남광주')return;
 region=r;if(fit){let list=allMap().filter(x=>x.p===r||x.legacyP===r||x.key===r||x.parent===r);
  view=list.length?padded(bounds(list)):padded(bounds(allMap()));zoom=list.length?2.8:1;}
 render();
}
function mapKey(x){
 if(index.has(x.key))return x.key;
 const alt=x.legacyP+'|'+x.d;if(index.has(alt))return alt;
 if(activeMode()==='population'&&index.has(x.parent))return x.parent;
 return null;
}
function color(v,max){
 if(v==null)return '#d7e0e3';
 if(config.kind==='percent'&&!['ratio','conversion','jeonse_rate','mortgage_rate'].includes(metric)){
  let a=Math.min(1,Math.abs(v)/(max||1)),lo=v<0?[66,135,179]:[219,121,71],hi=[229,236,238];
  return 'rgb('+hi.map((n,i)=>Math.round(n+(lo[i]-n)*a)).join(',')+')';
 }
 let a=Math.min(1,Math.max(0,v/(max||1)));return 'rgb('+[229,241,239].map((n,i)=>Math.round(n+([8,126,131][i]-n)*a)).join(',')+')';
}
function renderMap(){
 const svg=$('map'),base=padded(bounds(allMap()));if(!view)view=base;
 const current=activeMode();
 const useProvince=zoom<2.2||current==='official'||['permits','starts','completions','sales'].includes(current)||(config.priceMode&&($('basis').value==='size'||!['sale','jeonse','rent'].includes(metric)));
 let list=useProvince?data.provinces.provinces:(zoom>=4?data.map.leaves:allMap());
 if(!useProvince&&$('popFilter').checked)list=list.filter(x=>x.population>=200000);
 function key(x){return useProvince?x.key:mapKey(x)}
 const vals=list.map(x=>val(key(x)));let max=Math.max(1,...vals.filter(v=>v!=null).map(Math.abs));
 svg.replaceChildren();svg.setAttribute('viewBox',view.join(' '));
 for(const x of list){
  if(!x.path)continue;
  const k=key(x),v=val(k),p=document.createElementNS(ns,'path');
  p.setAttribute('d',x.path);p.setAttribute('fill',mapPalette==='province'?provinceColor(x.p||x.key):color(v,max));if(k===region)p.classList.add('selected');
  const title=document.createElementNS(ns,'title');title.textContent=displayKey(k||x.key)+' · '+formatted(v);p.append(title);
  p.addEventListener('click',()=>{if(dragMoved)return;if(useProvince){if(index.has(x.key))selectRegion(x.key,true);else{view=padded(bounds(allMap().filter(y=>y.p===x.key)));zoom=2.8;renderMap()}}else if(k)selectRegion(k,false)});
  svg.append(p);
 }
 if(useProvince){
  for(const x of data.provinces.provinces){if(!x.label)continue;let t=document.createElementNS(ns,'text');t.setAttribute('x',x.label[0]);t.setAttribute('y',x.label[1]);t.setAttribute('font-size',Math.max(view[2],view[3])/53);t.setAttribute('text-anchor','middle');t.textContent=x.key;svg.append(t)}
 }
 let diverge=config.kind==='percent'&&!['ratio','conversion','jeonse_rate','mortgage_rate'].includes(metric);
 let sw=el('span',null,diverge?'swatch':'swatch sequential');
 $('legend').replaceChildren(...(mapPalette==='province'?[el('span','광역시·도별 색상')]:[el('span',diverge?'하락':'낮음'),sw,el('span',diverge?'상승':'높음'),el('span','회색은 자료 없음')]));
 const pb=$('provinces');pb.replaceChildren();
 for(const p of data.provinces.provinces){let b=el('button',null,region===p.key?'active':'');b.type='button';let dot=el('i');dot.style.background=provinceColor(p.key);b.append(dot,el('span',p.key),el('small',fmt(allMap().filter(x=>x.p===p.key&&(!$('popFilter').checked||x.population>=200000)).length)+'곳'));b.onclick=()=>selectRegion(p.key,true);pb.append(b)}
 const rl=$('regionList');rl.replaceChildren();
 let keys=[...index.keys()].filter(k=>k.includes('|')&&(!region.includes('|')?region==='전국'||k.startsWith(region+'|'):k.startsWith(region.split('|')[0]+'|')));
 if($('popFilter').checked&&!$('popFilterWrap').hidden){const pop=new Map(allMap().map(x=>[x.key,x.population]));keys=keys.filter(k=>(pop.get(k)??0)>=200000)}
 for(const k of keys.slice(0,300)){let b=el('button',displayKey(k),k===region?'active':'');b.onclick=()=>selectRegion(k,true);rl.append(b)}
}
let drag=null,dragMoved=false;
function changeZoom(f){if(!view)return;let cx=view[0]+view[2]/2,cy=view[1]+view[3]/2;let z=Math.max(1,Math.min(12,zoom*f));let q=zoom/z;view=[cx-view[2]*q/2,cy-view[3]*q/2,view[2]*q,view[3]*q];zoom=z;if(z===1)view=padded(bounds(allMap()));renderMap()}
$('zoomIn').onclick=()=>changeZoom(1.6);$('zoomOut').onclick=()=>changeZoom(1/1.6);
$('mapReset').onclick=()=>{zoom=1;view=padded(bounds(allMap()));region=index.has('전국')?'전국':region;render()};
$('map').addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY<0?1.25:.8)},{passive:false});
$('map').addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,view:[...view]};dragMoved=false});
window.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)dragMoved=true;if(dragMoved){let rect=$('map').getBoundingClientRect(),scale=Math.max(drag.view[2]/rect.width,drag.view[3]/rect.height);view=[drag.view[0]-dx*scale,drag.view[1]-dy*scale,drag.view[2],drag.view[3]];$('map').setAttribute('viewBox',view.join(' '))}});
window.addEventListener('pointerup',()=>{if(dragMoved)renderMap();drag=null;setTimeout(()=>dragMoved=false,0)});
function renderTable(){
 let history=$('tableView').value==='history',query=$('search').value.trim().toLowerCase();
 if(mode==='prices'){renderPriceTable(history,query);return}
 $('tableTitle').textContent=history?'선택 지역 과거 기록':'지역별 비교';
 tableRows=history?[...(index.get(region)?.values()||[])].sort((a,b)=>b.d.localeCompare(a.d)):rows.filter(x=>x.d===date);
 tableRows=tableRows.filter(x=>displayKey(x.r).toLowerCase().includes(query));
 const head=$('thead'),body=$('tbody');head.replaceChildren();body.replaceChildren();
 let tr=el('tr');for(const s of [history?'기준 시점':'지역',config.label,'상태'])tr.append(el('th',s));head.append(tr);
 const fragment=document.createDocumentFragment();
 for(const x of tableRows){let tr=el('tr'),a=el('td');if(history)a.textContent=x.d;else{let b=el('button',displayKey(x.r));b.onclick=()=>selectRegion(x.r,true);a.append(b)}tr.append(a,el('td',formatted(x.v),'num'),el('td',x.provisional?'잠정':'공표'));fragment.append(tr)}
 body.append(fragment);$('tableHint').textContent=fmt(tableRows.length)+'개 기록';
}
function renderPriceTable(history,query){
 const raw=$('basis').value==='district'?data.prices.districts.records:data.prices.records;
 tableRows=raw.filter(x=>(history?x.region===region:x.month===date)&&displayKey(x.region).toLowerCase().includes(query))
  .sort((a,b)=>history?b.month.localeCompare(a.month):displayKey(a.region).localeCompare(displayKey(b.region),'ko'));
 $('tableTitle').textContent=history?'선택 지역 가격 기록':'지역별 매매·전세·월세 변동률';
 const head=$('thead'),body=$('tbody'),tr=el('tr');head.replaceChildren();body.replaceChildren();
 for(const s of [history?'기준월':'지역','매매','전세','월세'])tr.append(el('th',s));head.append(tr);
 const fragment=document.createDocumentFragment();
 for(const x of tableRows){let row=el('tr'),a=el('td');if(history)a.textContent=x.month;else{let b=el('button',displayKey(x.region));b.onclick=()=>selectRegion(x.region,true);a.append(b)}
  row.append(a,...['sale','jeonse','rent'].map(k=>el('td',pct(x[k]),'num')));fragment.append(row)}
 body.append(fragment);$('tableHint').textContent=fmt(tableRows.length)+'개 기록 · 전월 대비 %';
}
function download(text,name,type){let blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('csv').onclick=()=>{const q=s=>'"'+String(s??'').replaceAll('"','""')+'"';let csv=mode==='prices'?[['지역','기준월','매매 변동률(%)','전세 변동률(%)','월세 변동률(%)'],...tableRows.map(x=>[displayKey(x.region),x.month,x.sale,x.jeonse,x.rent])]:[['지역','기준시점',config.label,config.unit,'상태'],...tableRows.map(x=>[displayKey(x.r),x.d,x.v,config.unit,x.provisional?'잠정':'공표'])];download('\ufeff'+csv.map(r=>r.map(q).join(',')).join('\n'),'부동산통계_'+date+'.csv','text/csv;charset=utf-8')};
function renderNotes(){
 const published=$('publishedNotes');published.replaceChildren();
 const shared=(data.notes||[]).filter(n=>n.region==='전국'||n.region===displayKey(region));
 if(!shared.length)published.append(el('p','공개된 지역 기록이 없습니다.','hint'));
 for(const n of shared.slice().reverse()){let d=el('div',null,'note');d.append(el('strong',n.region+' · '+n.date),el('div',n.text));published.append(d)}
 const box=$('notes');box.replaceChildren();
 for(const n of notes.filter(n=>n.region===region).slice().reverse()){
  let d=el('div',null,'note'),b=el('button','삭제','quiet');b.type='button';b.onclick=()=>{if(confirm('이 메모를 삭제할까요?')){notes=notes.filter(x=>x.id!==n.id);saveNotes();renderNotes()}};d.append(b,el('div',n.date,'hint'),el('div',n.text));box.append(d)
 }
}
function saveNotes(){try{localStorage.setItem('mingug-housing-notes',JSON.stringify(notes))}catch(e){alert('브라우저 저장 공간을 확인하세요.')}}
$('noteForm').onsubmit=e=>{e.preventDefault();let text=$('noteText').value.trim();if(!text)return;notes.push({id:Date.now(),region,date:new Date().toLocaleString('ko-KR'),text});saveNotes();$('noteText').value='';renderNotes()};
$('exportNotes').onclick=()=>download(JSON.stringify(notes,null,2),'마민국_지역메모.json','application/json');
function toggleViews(){
 const supply=['permits','sales','completions','starts','unsold'].includes(mode);
 $('pricePanel').hidden=mode!=='prices';
 $('comparePanel').hidden=mode!=='compare';
 $('supplyPanel').hidden=!supply;
 $('legacyPanel').hidden=mode==='prices'||mode==='compare'||supply;
 $('mapIntro').hidden=mode!=='map';
 $('provinceColors').parentElement.hidden=mode!=='map';
 window.dispatchEvent(new CustomEvent('housing-view',{detail:mode}));
}
function nav(){
 $('nav').replaceChildren();for(const [k,v] of Object.entries(modes)){let b=el('button',v,k===mode?'active':'');b.setAttribute('aria-pressed',String(k===mode));b.onclick=()=>{let selection=mode==='map'&&k==='prices'?{region,date}:null;mode=k;metric='';date='';region='전국';view=null;zoom=1;nav();toggleViews();if(selection)window.dispatchEvent(new CustomEvent('housing-price-selection',{detail:selection}));if(['map','population','official'].includes(mode))refresh(true)};$('nav').append(b)}
}
$('mapIndicator').onchange=()=>{mapIndicator=$('mapIndicator').value;region='전국';view=null;zoom=1;refresh(true)};
function setPalette(p){mapPalette=p;$('provinceColors').classList.toggle('active',p==='province');$('valueColors').classList.toggle('active',p==='value');renderMap()}
$('provinceColors').onclick=()=>setPalette('province');$('valueColors').onclick=()=>setPalette('value');
$('jumpPrices').onclick=()=>{[...$('nav').children].find(b=>b.textContent===modes.prices)?.click();window.scrollTo({top:0,behavior:'smooth'})};
let pageZoom=100;
try{pageZoom=Math.max(70,Math.min(150,Number(localStorage.getItem('mmk-page-zoom'))||100))}catch(e){}
function applyPageZoom(n){pageZoom=Math.max(70,Math.min(150,n));$('pageContent').style.zoom=pageZoom/100;$('pageZoom').textContent=pageZoom+'%';try{localStorage.setItem('mmk-page-zoom',pageZoom)}catch(e){}}
$('zoomPageOut').onclick=()=>applyPageZoom(pageZoom-10);$('zoomPageIn').onclick=()=>applyPageZoom(pageZoom+10);$('zoomPageReset').onclick=()=>applyPageZoom(100);
window.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();applyPageZoom(pageZoom+(e.deltaY<0?10:-10))}},{passive:false});
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&['+','-','=','0'].includes(e.key)){e.preventDefault();applyPageZoom(e.key==='0'?100:pageZoom+(e.key==='-'?-10:10))}});
applyPageZoom(pageZoom);
$('metric').onchange=()=>{metric=$('metric').value;refresh(true)};
$('basis').onchange=()=>{region='전국';view=null;zoom=1;refresh(true)};
$('supplyBasis').onchange=()=>refresh(true);
$('supplyTime').onchange=()=>refresh(true);
$('region').onchange=()=>selectRegion($('region').value,true);
$('date').onchange=()=>{date=$('date').value;render()};
$('range').onchange=render;
$('chartMode').onchange=render;
$('popFilter').onchange=renderMap;
$('search').oninput=renderTable;$('tableView').onchange=renderTable;
$('reset').onclick=()=>{metric='';region='전국';date='';zoom=1;view=null;$('basis').value='district';$('supplyBasis').value='';$('supplyTime').value='cumulative';$('popFilter').checked=true;$('search').value='';$('tableView').value='regions';refresh(true)};
async function init(){
 const names={map:'population-map',popHistory:'population-history',provinces:'province-boundaries',unsold:'unsold-snapshot',supply:'supply',prices:'prices',official:'official',notes:'notes'};
 await Promise.all(Object.entries(names).map(async([k,n])=>{let r=await fetch(n+'.json',{cache:'no-cache'});if(!r.ok)throw Error(n+' '+r.status);data[k]=await r.json()}));
 try{notes=JSON.parse(localStorage.getItem('mingug-housing-notes')||'[]')}catch(e){notes=[]}
 nav();toggleViews();refresh(true);window.housingData=data;window.dispatchEvent(new CustomEvent('housing-data-ready',{detail:data}));
}
init().catch(e=>{$('status').textContent='자료를 불러오지 못했습니다. '+e.message});
