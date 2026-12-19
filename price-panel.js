'use strict';
(() => {
const $=id=>document.getElementById(id), colors=['#a65b40','#42749a','#7955a6','#087d72','#b87b24','#a24270','#526b3b','#455d87'];
const metrics={
 salePrice:['매매가격','가격'],jeonsePrice:['전세가격','가격'],saleRate:['매매 변동률','%'],jeonseRate:['전세 변동률','%'],rentRate:['월세 변동률','%'],
 ratio:['전세가율','%'],conversion:['전월세전환율','%'],jeonse_rate:['전세대출 금리','%'],mortgage_rate:['주택담보대출 금리','%'],
 officialPrice:['공동주택 평균 공시가격 · 연간','만원'],officialRate:['공동주택 공시가격 변동률 · 연간','%'],permits:['주택 인허가량','호'],starts:['주택 착공량','호'],completions:['주택 준공량','호'],unsold:['미분양 주택','호'],population:['주민등록인구','명']
};
const fmt=v=>v==null?'—':Number(v).toLocaleString('ko-KR',{maximumFractionDigits:2});
const display=r=>r.replaceAll('|',' ');
const el=(tag,text,cls)=>{let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
const opt=(v,t)=>{let o=el('option',t);o.value=v;return o};
const by=(rows,rf,df,vf)=>{let m=new Map();for(const x of rows){let r=rf(x),d=df(x),v=vf(x);if(r&&d&&typeof v==='number'&&Number.isFinite(v)){if(!m.has(r))m.set(r,new Map());m.get(r).set(d,v)}}return m};
const monthN=s=>{let [y,m]=s.split('-').map(Number);return y*12+m-1};
const monthS=n=>Math.floor(n/12)+'-'+String(n%12+1).padStart(2,'0');
let d,reb,size,ready=false,rateDistrict={},rateProvince={},extra={},pinned=['salePrice'],historyTable=false,tableRows=[];
const rateKeys=['sale','jeonse','rent','ratio','conversion','jeonse_rate','mortgage_rate'];
const get=(m,r)=>m?.get(r)||new Map();
function init(data,prices,sizes){
 d=data;reb=prices;size=sizes;
 for(const k of rateKeys){
  rateDistrict[k]=by(d.prices.districts.records,x=>x.region,x=>x.month,x=>x[k]);
  rateProvince[k]=by(d.prices.records,x=>x.region,x=>x.month,x=>x[k]);
 }
 for(const k of ['permits','starts','completions']){
  let raw=d.supply[k].rows,lookup=new Map(raw.map(x=>[x.region+'|'+x.date,x]));
  extra[k]=by(raw,x=>x.region,x=>x.date,x=>{let [y,m]=x.date.split('-').map(Number);if(m===1)return x.total;
   let prev=lookup.get(x.region+'|'+y+'-'+String(m-1).padStart(2,'0'));return x.total!=null&&prev?.total!=null?x.total-prev.total:null});
 }
 extra.unsold=by(d.unsold.rows,x=>x[2]==='계'?x[1]:x[1]+'|'+x[2],x=>x[0],x=>x[3]);
 extra.officialPrice=by(d.official.filter(x=>x.type==='평균 금액'),x=>x.region,x=>x.year+'-01',x=>x.value);
 extra.officialRate=by(d.official.filter(x=>x.type==='전체'),x=>x.region,x=>x.year+'-01',x=>x.value);
 let pop=[];for(const [m,g] of Object.entries(d.popHistory.months))for(const [r,v] of Object.entries(g))pop.push({r:r.endsWith('|계')?r.split('|')[0]:r,m,v});
 extra.population=by(pop,x=>x.r,x=>x.m,x=>x.v);
 $('trendMetric').replaceChildren(...Object.entries(metrics).map(([k,[n]])=>opt(k,n)));
 $('trendMetric').value='jeonsePrice';ready=true;regions(true);
}
function basis(){return $('priceBasis').value}
function region(){return $('priceRegion').value}
function priceFields(r){
 let b=basis(),out={salePrice:new Map(),jeonsePrice:new Map()};
 if(b==='size'){
  let s=size.regions[r]?.[$('priceSize').value];
  for(const [k,f] of [['salePrice','sale'],['jeonsePrice','jeonse']])if(s?.[f])size.months.forEach((m,i)=>{if(s[f][i]!=null)out[k].set(m,s[f][i])});
 }else{
  let s=reb.regions[r],fields=b==='total'?['totalSalePrice','totalJeonsePrice']:['salePrice','jeonsePrice'];
  for(let j=0;j<2;j++)if(s?.[fields[j]])reb.months.forEach((m,i)=>{let v=s[fields[j]][i];if(v!=null)out[j?'jeonsePrice':'salePrice'].set(m,v)});
 }
 return out;
}
function series(k,r){
 let fields=priceFields(r),isSize=basis()==='size',total=basis()==='total';
 if(k==='salePrice'||k==='jeonsePrice')return fields[k];
 if(['saleRate','jeonseRate'].includes(k)){
  let field=k==='saleRate'?'salePrice':'jeonsePrice',key=k==='saleRate'?'sale':'jeonse';
  let source=isSize||total?new Map():get(rateDistrict[key],r);
  if(!isSize&&!total)source=new Map([...get(rateProvince[key],r),...source]);
  let p=fields[field],result=new Map(source);
  for(const [m,v] of p){let prev=p.get(monthS(monthN(m)-1));
   if(!result.has(m)&&prev>0)result.set(m,(v/prev-1)*100)}
  return result;
 }
 if(k==='rentRate')return isSize||total?new Map():new Map([...get(rateProvince.rent,r),...get(rateDistrict.rent,r)]);
 if(rateKeys.includes(k))return get(rateProvince[k],['jeonse_rate','mortgage_rate'].includes(k)?'전국':r);
 return get(extra[k],r);
}
function regionKeys(){
 if(basis()==='size')return Object.keys(size.regions);
 if(basis()==='total')return Object.keys(reb.regions).filter(r=>!r.includes('|')&&reb.regions[r].totalSalePrice);
 return [...new Set([...Object.keys(reb.regions),...rateDistrict.sale.keys(),...rateProvince.sale.keys()])];
}
function regions(reset=false){
 let old=region(),keys=regionKeys().sort((a,b)=>a==='전국'?-1:b==='전국'?1:display(a).localeCompare(display(b),'ko'));
 $('sizeWrap').hidden=basis()!=='size';
 $('trendScale').options[1].textContent=basis()==='size'?'원래 가격지수':'원래 단위 · 만원 등';
 $('priceRegion').replaceChildren(...keys.map(r=>opt(r,display(r))));
 $('priceRegion').value=keys.includes(old)?old:'전국';
 dates(reset);
}
function dates(reset=false){
 let old=$('priceDate').value,r=region(),f=priceFields(r);
 let all=[...new Set([...f.salePrice.keys(),...f.jeonsePrice.keys(),...get(rateDistrict.sale,r).keys(),...get(rateProvince.sale,r).keys()])].sort().reverse();
 $('priceDate').replaceChildren(...all.map(m=>opt(m,m)));
 if(!reset&&all.includes(old))$('priceDate').value=old;
 let base=$('baseMonth').value;
 $('baseMonth').replaceChildren(opt('auto','기간 첫 유효월'),...all.map(m=>opt(m,m)));
 $('baseMonth').value=all.includes(base)?base:'auto';
 render();
}
function unit(k){
 if(k==='salePrice'||k==='jeonsePrice')return basis()==='size'?'지수':'만원';
 return metrics[k][1];
}
function converted(k,ms,r=region()){
 let raw=series(k,r),u=unit(k),base=$('trendScale').value==='base'&&(u==='만원'||u==='지수'||u==='호'||u==='명');
 let chosen=$('baseMonth').value;
 let first=base?(chosen==='auto'?ms.map(m=>raw.get(m)).find(v=>v!=null&&v!==0):raw.get(chosen)):null;
 let axis=u==='%'?(['saleRate','jeonseRate','rentRate'].includes(k)?'월 변동률 %':'비율 %'):u;
 return {unit:base?'기준 100':axis,values:ms.map(m=>{let v=raw.get(m);return v==null?null:base?(!first?null:v/first*100):v})};
}
function period(){
 let end=$('priceDate').value;if(!end)return [];
 let n=monthN(end),len=+$('priceRange').value;
 let earliest=Math.min(...Object.keys(metrics).flatMap(k=>[...series(k,region()).keys()].map(monthN)),n);
 let start=len===999?earliest:Math.max(earliest,n-len+1),out=[];
 for(let i=start;i<=n;i++)out.push(Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0'));
 return out;
}
function render(){
 if(!ready)return;
 let r=region(),m=$('priceDate').value;
 function card(k,name,desc,ratio=false){
  let b=el('button',null,'price-card');b.type='button';
  let v=series(k,r).get(m),u=unit(k);
  b.append(el('span',name),el('strong',v==null?'—':fmt(v)+(u==='%'?'%':' '+u)),el('small',desc));
  b.onclick=()=>{$('trendMetric').value=k;trend()};return b;
 }
 $('priceSummary').replaceChildren(...[['salePrice','매매가격'],['jeonsePrice','전세가격'],['saleRate','매매 변동률'],['jeonseRate','전세 변동률'],['rentRate','월세 변동률']].map(([k,n])=>card(k,n,display(r)+' · '+m)));
 $('ratioCards').replaceChildren(...[['ratio','전세가율'],['conversion','전월세전환율'],['jeonse_rate','전세대출 금리'],['mortgage_rate','주택담보대출 금리']].map(([k,n])=>{
  let latest=series(k,r),d=[...latest.keys()].filter(x=>x<=m).sort().at(-1);
  let b=el('button',null,'price-card');b.type='button';b.append(el('span',n),el('strong',d?fmt(latest.get(d))+'%':'—'),el('small',d?(k.endsWith('_rate')?'전국 · ':'아파트 전체 · ')+d:'자료 없음'));
  b.onclick=()=>{$('trendMetric').value=k;trend()};return b;
 }));
 trend();table();
}
function trend(){
 if(!ready)return;
 let current=$('trendMetric').value,keys=[...pinned,...(pinned.includes(current)?[]:[current])],ms=period();
 $('trendList').replaceChildren(...keys.map((k,i)=>{
  let c=el('span',null,'series-chip'),dot=el('i');dot.style.background=colors[i];c.append(dot,el('span',metrics[k][0]));
  if(pinned.includes(k)){let b=el('button','×');b.setAttribute('aria-label',metrics[k][0]+' 비교선 삭제');b.onclick=()=>{pinned=pinned.filter(x=>x!==k);trend()};c.append(b)}
  return c;
 }));
 $('trendPeriod').textContent=display(region())+' · '+(ms[0]||'—')+' ~ '+(ms.at(-1)||'—');
 draw($('trendChart'),keys.map((k,i)=>({k,color:colors[i],...converted(k,ms)})),ms);
}
function draw(box,lines,ms){
 box.replaceChildren();$('trendTip').textContent='그래프에 포인터를 올리면 월별 값을 확인할 수 있습니다.';
 if(!ms.length)return;
 const units=[...new Set(lines.map(l=>l.unit))],available=box.clientWidth||800;
 const width=Math.max(340,available,units.length*62+235),height=width<600?320:410;
 let l=14+Math.ceil(units.length/2)*62,r=14+Math.floor(units.length/2)*62,t=32,b=height-40;
 let scales=new Map();
 for(const u of units){let vs=lines.filter(x=>x.unit===u).flatMap(x=>x.values.filter(v=>v!=null));
  let lo=vs.length?Math.min(...vs):0,hi=vs.length?Math.max(...vs):1,p=(hi-lo)*.08||Math.abs(lo)*.04||1;
  lo-=p;hi+=p;scales.set(u,{lo,hi,y:v=>b-(v-lo)/(hi-lo)*(b-t)})}
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 '+width+' '+height);svg.setAttribute('role','img');svg.setAttribute('aria-label','가격 지표 추이 비교 그래프');
 box.style.overflowX=width>available?'auto':'hidden';if(width>available)svg.style.minWidth=width+'px';
 const node=(tag,a,s)=>{let n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(a))n.setAttribute(k,v);if(s!=null)n.textContent=s;svg.append(n);return n};
 const X=i=>l+(width-l-r)*(ms.length===1?.5:i/(ms.length-1));
 for(let i=0;i<=4;i++){let y=t+(b-t)*i/4;node('line',{x1:l,x2:width-r,y1:y,y2:y,stroke:'#cdd6d0','stroke-dasharray':'4 5'});
  units.forEach((u,j)=>{let s=scales.get(u),v=s.hi-(s.hi-s.lo)*i/4,left=j%2===0,offset=Math.floor(j/2)*62;node('text',{x:left?l-6-offset:width-r+6+offset,y:y+4,'text-anchor':left?'end':'start','font-size':11,fill:'#52665f'},fmt(v))})}
 units.forEach((u,j)=>{let left=j%2===0,offset=Math.floor(j/2)*62;node('text',{x:left?l-6-offset:width-r+6+offset,y:17,'text-anchor':left?'end':'start','font-size':10,fill:'#52665f'},u)});
 let ticks=Math.min(ms.length,width<600?4:8);
 for(let j=0;j<ticks;j++){let i=ticks===1?0:Math.round(j*(ms.length-1)/(ticks-1));node('text',{x:X(i),y:height-13,'text-anchor':j===0?'start':j===ticks-1?'end':'middle','font-size':11,fill:'#52665f'},ms[i].slice(2).replace('-','.'))}
 for(const line of lines){let path='',last=-2;line.values.forEach((v,i)=>{if(v==null)return;let connected=i===last+1||(line.k.startsWith('official')&&i-last===12&&last>=0);path+=(connected?'L':'M')+X(i)+','+scales.get(line.unit).y(v)+' ';last=i;
  if(line.k.startsWith('official'))node('circle',{cx:X(i),cy:scales.get(line.unit).y(v),r:3,fill:line.color})});
  node('path',{d:path,fill:'none',stroke:line.color,'stroke-width':2.5,'stroke-linecap':'round','stroke-linejoin':'round'});}
 let cursor=node('line',{x1:l,x2:l,y1:t,y2:b,stroke:'#64786e','stroke-dasharray':'3 3',visibility:'hidden'});
 let dots=lines.map(x=>node('circle',{r:4,fill:x.color,visibility:'hidden'})),pos=0;
 function show(i){pos=Math.max(0,Math.min(ms.length-1,i));cursor.setAttribute('x1',X(pos));cursor.setAttribute('x2',X(pos));cursor.setAttribute('visibility','visible');
  let tip=$('trendTip');tip.replaceChildren(el('strong',ms[pos]+'　'));
  lines.forEach((line,j)=>{let v=line.values[pos],dot=dots[j];dot.setAttribute('visibility',v==null?'hidden':'visible');
   if(v!=null){dot.setAttribute('cx',X(pos));dot.setAttribute('cy',scales.get(line.unit).y(v))}
   let a=el('span',metrics[line.k][0]+' '+fmt(v)+(v==null?'':' '+line.unit));a.style.color=line.color;tip.append(a)})}
 svg.addEventListener('pointermove',e=>{let q=svg.getBoundingClientRect(),x=(e.clientX-q.left)*width/q.width;show(Math.round((x-l)/(width-l-r)*(ms.length-1)))});
 box.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(pos+(e.key==='ArrowLeft'?-1:1))}};
 box.append(svg);
}
function table(){
 let r=region(),m=$('priceDate').value,keys=['salePrice','jeonsePrice','saleRate','jeonseRate','rentRate'];
 let rs=historyTable?[r]:regionKeys(),list=[];
 for(const a of rs){let ds=historyTable?period().slice().reverse():[m];
  let fields=keys.map(k=>series(k,a));
  for(const date of ds)if(fields.some(f=>f.has(date)))list.push([display(a),date,...fields.map(f=>f.get(date)??null)])}
 tableRows=list;let head=el('tr');for(const s of ['지역','기준월',...keys.map(k=>metrics[k][0]+' ('+unit(k)+')')])head.append(el('th',s));
 $('priceHead').replaceChildren(head);let frag=document.createDocumentFragment();
 for(const row of list){let tr=el('tr');for(const v of row)tr.append(el('td',typeof v==='number'?fmt(v):v??'—'));frag.append(tr)}
 $('priceBody').replaceChildren(frag);$('priceTableHint').textContent=fmt(list.length)+'개 기록 · '+(historyTable?'선택 기간':'선택 기준월');
 $('regionTable').classList.toggle('active',!historyTable);$('monthTable').classList.toggle('active',historyTable);
}
$('priceBasis').onchange=()=>regions(true);$('priceSize').onchange=()=>dates(true);
$('priceRegion').onchange=()=>dates(false);$('priceDate').onchange=render;
$('priceRange').onchange=render;$('trendMetric').onchange=trend;$('trendScale').onchange=trend;$('baseMonth').onchange=trend;
$('addTrend').onclick=()=>{if(!ready)return;let k=$('trendMetric').value;if(!pinned.includes(k)&&pinned.length<7)pinned.push(k);
 let next=Object.keys(metrics).find(x=>!pinned.includes(x));if(next)$('trendMetric').value=next;trend()};
$('regionTable').onclick=()=>{historyTable=false;table()};$('monthTable').onclick=()=>{historyTable=true;table()};
$('priceCsv').onclick=()=>{let q=v=>'"'+String(v??'').replaceAll('"','""')+'"',rows=[['지역','기준월','매매가격','전세가격','매매 변동률','전세 변동률','월세 변동률'],...tableRows];
 let url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}));let a=el('a');a.href=url;a.download='MMK_가격변동표.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
const extraData=Promise.all(['reb-prices.json','reb-size.json'].map(n=>fetch(n,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(n);return r.json()})));
function start(data){extraData.then(([p,s])=>init(data,p,s)).catch(err=>{$('trendHint').textContent='가격 자료를 불러오지 못했습니다. '+err.message})}
if(window.housingData)start(window.housingData);else window.addEventListener('housing-data-ready',e=>start(e.detail),{once:true});
window.addEventListener('housing-view',e=>{if(e.detail==='prices'&&ready)requestAnimationFrame(render)});
window.addEventListener('housing-price-selection',e=>{if(!ready)return;
 let r=e.detail.region,m=e.detail.date;
 if(!regionKeys().includes(r)){$('priceBasis').value='district';}
 regions(true);
 if(regionKeys().includes(r)){$('priceRegion').value=r;dates(true)}
 if([...$('priceDate').options].some(o=>o.value===m)){$('priceDate').value=m;render()}
});
let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{if(ready&&!$('pricePanel').hidden)trend()},150)});
})();
