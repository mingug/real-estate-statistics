'use strict';
(() => {
const $=id=>document.getElementById(id),el=(t,s,c)=>{let e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const fmt=v=>v==null?'—':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:1});
const opt=(v,s)=>{let e=el('option',s);e.value=v;return e};
const title={permits:'인허가',sales:'분양',completions:'준공',starts:'착공',unsold:'미분양'};
const groups=['전국','수도권','지방'],metro=['서울','인천','경기'];
let data,mode='',lookup=new Map(),months=[],rows=[],activeBasis='value',region='전국',end='',tableRows=[];
function prepare(){
 lookup=new Map();rows=[];let raw;
 if(mode==='unsold')raw=data.unsold.rows.map(([date,p,s,total,done])=>({date,region:s==='계'?p:p+'|'+s,total,done}));
 else raw=data.supply[mode].rows;
 for(const x of raw){if(!lookup.has(x.region))lookup.set(x.region,new Map());lookup.get(x.region).set(x.date,x)}
 months=[...new Set(raw.map(x=>x.date))].sort();
 for(const m of months)for(const g of ['수도권','지방']){
  if(lookup.get(g)?.has(m))continue;
  let merged=lookup.get('전남광주')?.has(m);
  let provinces=[...lookup.keys()].filter(r=>!r.includes('|')&&!groups.includes(r)&&(merged?!['광주','전남'].includes(r):r!=='전남광주'));
  let chosen=provinces.filter(r=>g==='수도권'?metro.includes(r):!metro.includes(r));
  let available=chosen.map(r=>lookup.get(r)?.get(m)).filter(Boolean);
  if(!available.length)continue;
  let keys=['total','value','small','sale','rent','association','done'],x={date:m,region:g};
  for(const k of keys)if(available.every(a=>typeof a[k]==='number'))x[k]=available.reduce((s,a)=>s+a[k],0);
  if(!lookup.has(g))lookup.set(g,new Map());lookup.get(g).set(m,x);
 }
}
function v(r,m,b=activeBasis){return lookup.get(r)?.get(m)?.[b]??null}
function shift(m,n){let [y,mo]=m.split('-').map(Number),i=y*12+mo-1+n;return Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0')}
function configure(k){
 if(!data||!title[k])return;mode=k;prepare();end=months.at(-1);region='전국';
 if(!lookup.has(region))region=[...lookup.keys()][0];
 $('supplyTitle').textContent=mode==='unsold'?'지역별 미분양 주택': '40㎡ 초과 주택 '+title[mode];
 $('supplyDescription').textContent=mode==='unsold'?'월말 미분양 주택 재고를 지역별로 비교합니다.':'주택 공급 실적을 연중 누계와 월 실적으로 살펴봅니다. 잠정치는 변경될 수 있습니다.';
 let choices=mode==='unsold'?[['total','전체 미분양'],['done','준공 후 미분양']]:mode==='sales'?[['total','총합'],['sale','분양'],['rent','임대'],['association','조합']]:[['value','40㎡ 초과'],['total','전체 규모'],['small','40㎡ 이하']];
 $('sBasis').replaceChildren(...choices.map(([a,b])=>opt(a,b)));activeBasis=choices[0][0];
 $('sRange').value='12';$('sYear').replaceChildren(...[...new Set(months.map(m=>m.slice(0,4)))].reverse().map(y=>opt(y,y+'년')));
 let rs=[...lookup.keys()].sort((a,b)=>groups.includes(a)?groups.includes(b)?groups.indexOf(a)-groups.indexOf(b):-1:groups.includes(b)?1:a.localeCompare(b,'ko'));
 $('sRegion').replaceChildren(...rs.map(r=>opt(r,r.replaceAll('|',' '))));$('sRegion').value=region;
 setMonths();render();
}
function setMonths(){
 let y=$('sYear').value||end.slice(0,4),ms=months.filter(m=>m.startsWith(y)).reverse();
 $('sMonth').replaceChildren(...ms.map(m=>opt(m,m.slice(5)+'월')));
 if(ms.includes(end))$('sMonth').value=end;else end=ms[0]||end;
}
function chart(box,points,color,unit){
 box.replaceChildren();let w=Math.max(340,box.clientWidth||800),h=w<600?270:310,l=65,r=20,t=20,b=h-36;
 let vs=points.map(x=>x[1]).filter(v=>v!=null);
 if(!vs.length){box.append(el('p','선택한 자료가 없습니다.','hint'));return}
 let lo=Math.min(0,...vs),hi=Math.max(...vs,1),X=i=>l+(w-l-r)*(points.length===1?.5:i/(points.length-1)),Y=v=>b-(v-lo)/(hi-lo)*(b-t);
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.setAttribute('role','img');svg.setAttribute('aria-label',title[mode]+' 추이');
 const node=(tag,a,s)=>{let e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(s!=null)e.textContent=s;svg.append(e);return e};
 for(let i=0;i<=4;i++){let y=t+(b-t)*i/4;node('line',{x1:l,x2:w-r,y1:y,y2:y,stroke:'#d0d9d1','stroke-dasharray':'4 5'});node('text',{x:l-7,y:y+4,'text-anchor':'end','font-size':11,fill:'#53665e'},fmt(hi-(hi-lo)*i/4))}
 let path='',last=-2;
 points.forEach(([m,v],i)=>{if(v==null)return;path+=(i===last+1?'L':'M')+X(i)+','+Y(v)+' ';last=i;
  if(points.length<35){let dot=node('circle',{cx:X(i),cy:Y(v),r:3,fill:color});let a=document.createElementNS('http://www.w3.org/2000/svg','title');a.textContent=m+' · '+fmt(v)+' '+unit;dot.append(a)}});
 node('path',{d:path,fill:'none',stroke:color,'stroke-width':2.5,'stroke-linejoin':'round'});
 let ticks=Math.min(points.length,w<600?4:8);for(let j=0;j<ticks;j++){let i=ticks===1?0:Math.round(j*(points.length-1)/(ticks-1));node('text',{x:X(i),y:h-10,'text-anchor':j===0?'start':j===ticks-1?'end':'middle','font-size':11,fill:'#53665e'},points[i][0])}
 box.append(svg);
}
function render(){
 if(!data||!end)return;
 if(mode!=='unsold')$('supplyTitle').textContent=(mode==='sales'?'주택 ':activeBasis==='value'?'40㎡ 초과 주택 ':activeBasis==='small'?'40㎡ 이하 주택 ':'전체 주택 ')+title[mode];
 let cur=v(region,end),prev=v(region,shift(end,-12)),delta=cur!=null&&prev!=null?cur-prev:null;
 $('supplyLatest').textContent='최신 공표 · '+months.at(-1);
 $('sSummary').replaceChildren(...[['선택 지역',region.replaceAll('|',' ')],['기준 시점',end],[title[mode]+' '+(mode==='unsold'?'재고':'누계'),fmt(cur)+' 호'],['전년 같은 달 대비',delta==null?'—':(delta>0?'+':'')+fmt(delta)+' 호']].map(([a,b])=>{let x=el('div',null,'price-card');x.append(el('span',a),el('strong',b));return x}));
 $('sYearTitle').textContent=region.replaceAll('|',' ')+' · 과거 같은 달 비교';
 let mm=end.slice(5),yearPoints=[...new Set(months.map(m=>m.slice(0,4)))].filter(y=>y+'-'+mm<=end).map(y=>[y,v(region,y+'-'+mm)]);
 chart($('sYearChart'),yearPoints,'#397466','호');
 let count=+$('sRange').value,ms=months.filter(m=>m<=end&&(count===999||m>shift(end,-count)));
 let points=ms.map(m=>{let val=v(region,m);
  if(mode!=='unsold'){let previous=v(region,shift(m,-1)),row=lookup.get(region)?.get(m);
   val=m.endsWith('-01')?val:val!=null&&previous!=null?val-previous:activeBasis==='value'?row?.monthlyValue??null:null}
  return [m,val]});
 $('sMonthTitle').textContent=region.replaceAll('|',' ')+' · '+(mode==='unsold'?'월말 재고 추이':'월 실적 추이');
 chart($('sMonthChart'),points,'#a65b40','호');
 let head=el('tr');for(const s of ['지역',mode==='unsold'?'기준월 재고':'기준월 누계','전년 같은 달','증감','증감률'])head.append(el('th',s));$('sHead').replaceChildren(head);
 tableRows=[];let frag=document.createDocumentFragment();
 for(const r of [...lookup.keys()].sort((a,b)=>groups.includes(a)?groups.includes(b)?groups.indexOf(a)-groups.indexOf(b):-1:groups.includes(b)?1:a.localeCompare(b,'ko'))){
  let a=v(r,end),p=v(r,shift(end,-12)),dif=a!=null&&p!=null?a-p:null,rate=dif!=null&&p!==0?dif/p*100:null;
  if(a==null&&p==null)continue;let row=[r.replaceAll('|',' '),a,p,dif,rate];tableRows.push(row);
  let tr=el('tr');row.forEach((n,i)=>tr.append(el('td',i===0?n:fmt(n)+(i===4&&n!=null?'%':''),i?'num':'')));frag.append(tr);
 }
 $('sBody').replaceChildren(frag);$('sHint').textContent=tableRows.length+'개 지역 · 단위 호 · 자료가 없는 값은 —';
}
$('sYear').onchange=()=>{end=$('sYear').value+'-00';setMonths();render()};
$('sMonth').onchange=()=>{end=$('sMonth').value;render()};
$('sRegion').onchange=()=>{region=$('sRegion').value;render()};
$('sBasis').onchange=()=>{activeBasis=$('sBasis').value;render()};
$('sRange').onchange=render;
$('sCsv').onclick=()=>{let q=v=>'"'+String(v??'').replaceAll('"','""')+'"',csv=[['지역','기준월 값','전년 같은 달','증감','증감률'],...tableRows].map(r=>r.map(q).join(',')).join('\n');
 let url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})),a=el('a');a.href=url;a.download='MMK_'+title[mode]+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
if(window.housingData)data=window.housingData;else window.addEventListener('housing-data-ready',e=>{data=e.detail},{once:true});
window.addEventListener('housing-view',e=>{if(title[e.detail])requestAnimationFrame(()=>configure(e.detail))});
window.addEventListener('resize',()=>{if(title[mode]&&!$('supplyPanel').hidden)render()});
})();
