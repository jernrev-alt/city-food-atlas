'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)), map=$('#map'),ctx=map.getContext('2d'),form=$('#record'),field=k=>form.elements.namedItem(k);
const icons={search:'M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',box:'M3 8h18v13H3zM2 3h20v5H2zM9 12h6',plus:'M12 4v16M4 12h16',minus:'M4 12h16',fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M9 12h6M12 9v6',pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',bowl:'M2 11h20q-1 9-10 9T2 11M8 22h8M6 8q-2-2 0-5M11 8q-2-2 0-5M14 11l6-9M17 11l6-7',coffee:'M3 9h14v4a7 7 0 0 1-14 0zM17 10h2a3 3 0 0 1 0 6h-2M2 22h19M6 6V3M10 6V2M14 6V3',cake:'M2 12h20v9H2zM2 12l14-7 6 7M3 17h18M11 7a2 2 0 1 1 4-1M13 4q0-2 3-3',wine:'M6 3h12l1 7q0 6-7 6t-7-6zM6 9h12M12 16v5M7 22h10',fork:'M6 2v20M3 2v6q0 3 3 3t3-3V2M19 22V2q-5 3-5 12h5',pot:'M3 11h18l-3 9H6zM2 11h20M5 8h14M8 5V2M12 5V2M16 5V2',dumpling:'M2 16Q3 5 12 5t10 11q-9 7-20 0zM5 10l4 3M10 6l1 5M15 6l-1 5M19 10l-3 3',arrow:'M5 12h14M13 6l6 6-6 6'};
const styles={'中餐':['#bc482f','bowl'],'面点小吃':['#ce672a','dumpling'],'咖啡茶饮':['#327664','coffee'],'甜点烘焙':['#a5546d','cake'],'快餐简餐':['#956423','fork'],'日韩料理':['#566c9e','bowl'],'西餐':['#716398','fork'],'火锅烧烤':['#b33329','pot'],'小酒馆':['#815380','wine'],'其他风味':['#497885','fork'],'其他':['#666e60','fork']};
const style=c=>styles[parentCat(c)] instanceof Array?styles[parentCat(c)]:styles['其他'];
function icon(n,size=18){let e=document.createElementNS('http://www.w3.org/2000/svg','svg');e.setAttribute('viewBox','0 0 24 24');e.setAttribute('width',size);e.setAttribute('height',size);e.setAttribute('aria-hidden','true');e.innerHTML='<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="'+icons[n]+'"/>';return e}
$$('[data-i]').forEach(i=>i.append(icon(i.dataset.i)));
function el(tag,t,c){const e=document.createElement(tag);if(t!=null)e.textContent=t;if(c)e.className=c;return e}
function btn(t,fn,c){const e=el('button',t,c);e.type='button';e.onclick=fn;return e}
let timer;function tell(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',3800)}
let mode='mine',records=[],foods=[],labels=[],db,ready=false,filterState='',matches=[],visible=[],selected='',draft=null,point=null,oldPoint=null,photo='',photoEpoch=0,busy=false;
const fmt=r=>r.price==null?'未记价格':'¥'+r.price, clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), clean=s=>String(s||'').toLowerCase().replace(/[\s()（）·]/g,'');
const bounds=p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=city.bounds[0]&&p.x<city.bounds[1]&&p.y>city.bounds[2]&&p.y<city.bounds[3];
const coords=p=>(city.lon+p.x/city.mx).toFixed(5)+', '+(city.lat-p.y/city.my).toFixed(5);
const locs=[],byName=new Map(),grid=new Map(),layers=new Map(),keyFor=(x,y)=>x*10000+y;
let W=0,H=0,dpr=1,center={x:45720,y:85010},zoom=.225,frame=0,hit=[],preview=null;
const cvs=$('#stage');
function register(n,x,y,k){if(!n||n.length>50)return;let key=n+' '+k;if(!byName.has(key)){let p={name:n,x,y,k};locs.push(p);byName.set(key,p)}}
let border;
function unpack([g,ls,shops,outline]){
 border=outline;
 const thresholds={0:.61,1:.157,2:.076,3:.033,4:.012,5:0,6:.09,7:.2,'-1':.025,'-2':.13,'-4':.063,'-5':0,'-7':.12,'-8':.009,'-9':0};
 for(const [k,n,a] of g){
  let x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;
  for(let i=0;i<a.length;i+=2){x1=Math.min(x1,a[i]);y1=Math.min(y1,a[i+1]);x2=Math.max(x2,a[i]);y2=Math.max(y2,a[i+1])}
  const item={k,n,a,x1,y1,x2,y2};if(!layers.has(k))layers.set(k,[]);layers.get(k).push(item);
  if(n&&k>=0&&k<=5)register(n,(x1+x2)/2,(y1+y2)/2,'道路');
  if(k===-9||k===-5)continue;
  for(let i=Math.floor(x1/2000);i<=Math.floor(x2/2000);i++)for(let j=Math.floor(y1/2000);j<=Math.floor(y2/2000);j++){let key=keyFor(i,j);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(item)}
 }
 for(const [k,x,y,n] of ls){labels.push({k,x,y,n});register(n,x,y,({a:'地标',d:'行政区',m:'地铁 / 车站',p:'地标',n:'街区'})[k])}
 setupCatalog(shops);
 const order=['地铁 / 车站','地标','行政区','街区','道路'];locs.sort((a,b)=>order.indexOf(a.k)-order.indexOf(b.k));
 return thresholds;
}
let thresholds;
function resize(){W=cvs.clientWidth;H=cvs.clientHeight;dpr=Math.min(devicePixelRatio,2);map.width=Math.round(W*dpr);map.height=Math.round(H*dpr);if(ready)refresh(false)}
new ResizeObserver(resize).observe(cvs);
const sx=x=>(x-center.x)*zoom+W/2,sy=y=>(y-center.y)*zoom+H/2,world=(x,y)=>({x:center.x+(x-W/2)/zoom,y:center.y+(y-H/2)/zoom});
function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(ready)paint()})}
function fly(p,z){centerName="";center={x:clamp(p.x,city.bounds[0],city.bounds[1]-1),y:clamp(p.y,city.bounds[2]+1,city.bounds[3]-1)};zoom=clamp(z,.004,6);refresh(false)}
function magnify(f,x=W/2,y=H/2){let p=world(x,y);let z=clamp(zoom*f,.004,6);fly({x:p.x-(x-W/2)/z,y:p.y-(y-H/2)/z},z)}
function fit(rows){if(!rows.length)return;let xs=rows.map(r=>r.x),ys=rows.map(r=>r.y),x1=Math.min(...xs),y1=Math.min(...ys),x2=Math.max(...xs),y2=Math.max(...ys);fly({x:(x1+x2)/2,y:(y1+y2)/2},Math.min(.83,Math.max(90,W-185)/Math.max(x2-x1,1),Math.max(90,H-195)/Math.max(y2-y1,1)))}
const ctxPath=Object.fromEntries(Object.entries(icons).map(([k,d])=>[k,new Path2D(d)]));
function paint(){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#acd3dd';ctx.fillRect(0,0,W,H);
 let lo=world(-100,-90),hi=world(W+100,H+90),group={},seen=new Set();
 function include(t){if(zoom<thresholds[t.k]||t.x1>hi.x||t.x2<lo.x||t.y1>hi.y||t.y2<lo.y||seen.has(t))return;seen.add(t);(group[t.k]??=[]).push(t)}
 for(let k of [-9,-5])layers.get(k)?.forEach(include);
 if(zoom<.047){for(let [k,v] of layers)if(zoom>=thresholds[k])v.forEach(include)}
 else for(let x=Math.floor(lo.x/2000);x<=Math.floor(hi.x/2000);x++)for(let y=Math.floor(lo.y/2000);y<=Math.floor(hi.y/2000);y++)grid.get(keyFor(x,y))?.forEach(include);
 function trace(k,color,width=0){
  if(!group[k])return;ctx.beginPath();
  for(let t of group[k]){const a=t.a;ctx.moveTo(sx(a[0]),sy(a[1]));for(let i=2;i<a.length;i+=2)ctx.lineTo(sx(a[i]),sy(a[i+1]));if(!width)ctx.closePath()}
  if(width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
 }
 ctx.lineJoin=ctx.lineCap='round';
 trace(-9,'#ece9df');trace(-8,'#c8dabb');trace(-7,'#d3dfc5');trace(-5,'#acd3dd');trace(-4,'#afd6de');trace(-2,'#b8d6dd',clamp(3*zoom,.7,4));trace(-1,'#a4ccd6',clamp(10*zoom,1.1,10));
 trace(6,'#c7c5bc',1.5);ctx.setLineDash([3,4]);trace(7,'#abaea7',1.1);ctx.setLineDash([]);
 let widths=[1.4,2.8,3.7,5.4,6.7,7.8].map((v,i)=>clamp(v*Math.sqrt(zoom/.25),.7,v*2.7));
 for(let k=0;k<=5;k++)trace(k,k<3?'#dfdcd2':'#d9d4c7',widths[k]+(zoom>.07?1.35:.55));
 for(let k=0;k<=5;k++)trace(k,k<4?'#fffdf7':k===4?'#fff9e9':'#f8e7ba',widths[k]);
 if(city.id!=="shanghai"||zoom<.1||lo.x<29500||hi.x>78000||lo.y<61000||hi.y>114000){
  ctx.beginPath();ctx.rect(-5,-5,W+10,H+10);
  for(const arr of border){ctx.moveTo(sx(arr[0]),sy(arr[1]));for(let j=2;j<arr.length;j+=2)ctx.lineTo(sx(arr[j]),sy(arr[j+1]));ctx.closePath()}
  ctx.fillStyle='#e1e3df';ctx.fill('evenodd');ctx.strokeStyle='#a5ada6';ctx.setLineDash([4,4]);ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([])
 }
 radiusMark();
 let occupied=[],used=new Set(),pins=[],mine=mode==='mine';
 function reserve(x,y,w,h){if(x-w/2<1||y-h/2<0||x+w/2>W||y+h/2>H||occupied.some(q=>Math.abs(q[0]-x)*2<q[2]+w&&Math.abs(q[1]-y)*2<q[3]+h))return false;occupied.push([x,y,w,h]);return true}
 ctx.textAlign='center';ctx.textBaseline='middle';hit=[];
 const gpsPin=origin?.gps&&!point&&!focusSet&&!aiming;
 if(gpsPin)occupied.push([sx(origin.x),sy(origin.y),30,30]);
 const ordered=mine?[...visible].sort((a,b)=>Number(markerMode(a)==='dim')-Number(markerMode(b)==='dim')):visible;
 if(!point&&!focusSet&&!aiming)for(const r of (selected?[matches.find(q=>q.id===selected),...ordered.filter(q=>q.id!==selected)]:ordered)){
  if(!r)continue;const modePin=markerMode(r);if(modePin==='hide')continue;let x=sx(r.x),y=sy(r.y),big=r.id===selected,dim=modePin==='dim'&&!big;
  if(x<-10||y<0||x>W+10||y>H+10)continue;
  if(!mine&&matches.length>30&&r.publicPoint&&!big&&(y<(W<560?96:110)&&x<(W<560?W:464)||x>W-74&&y>H-190||x>W-185&&y<108&&W>625))continue;
  if(!mine&&matches.length>30&&r.publicPoint&&!big&&(pins.length>=Math.max(7,Math.min(26,W*H/28000))||pins.some(p=>Math.hypot(p.x-x,p.y-y)<Math.min(120,Math.max(72,W/8)))))continue;
  pins.push({x,y,r,big,dim});if(!dim)occupied.push([x,y-20,43,41]);
 }
 for(const pin of pins){
  const {x,y,r,big}=pin;if(pin.dim)continue;
  if(!(big||mine||zoom>.15))continue;
  let t=r.name.length>10?r.name.slice(0,10)+'…':r.name;ctx.font='600 12px sans-serif';let w=ctx.measureText(t).width+12;
  const nearBlue=gpsPin&&Math.abs(x-sx(origin.x))<w/2+15&&Math.abs(y+13-sy(origin.y))<26;
  const labelY=nearBlue?sy(origin.y)+28:y+13;
  if(big||reserve(x,labelY,w+5,21)){pin.t=t;pin.w=w;pin.labelY=labelY}
 }
 function label(n,x,y,color,font,w,h,angle=0){
  if(used.has(n)||!reserve(x,y,w,h))return;used.add(n);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.font=font;ctx.lineWidth=3;ctx.strokeStyle='#fffcf1df';ctx.strokeText(n,0,0);ctx.fillStyle=color;ctx.fillText(n,0,0);ctx.restore()
 }
 if(city.id==='shanghai'&&zoom>.065&&zoom<.46)label('黄 浦 江',sx(46553),sy(84660),'#49849a','italic 13px serif',26,73,-1.37);
 for(const {k,x,y,n} of labels){
  if(n.length>13|| (k==='d'?zoom>.15:k==='a'?zoom<.056||zoom>.59:k==='m'?zoom<.113:k==='p'?zoom<.35:zoom<.75))continue;
  let X=sx(x),Y=sy(y);if(X<0||X>W||Y<0||Y>H)continue;
  let size=k==='d'?18:k==='a'?16:k==='m'?12:11,txt=k==='m'?'Ⓜ '+n:n;
  label(txt,X,Y,k==='m'?'#426884':k==='a'?'#555a50':k==='p'?'#527253':'#75766b',(size>13?'600 ':'')+size+'px sans-serif',txt.length*size+15,size+12)
 }
 if(zoom>.07)for(let k of [4,3,2,1,0]){
  for(let {n,a} of group[k]||[]){if(!n||used.has(n)||n.length>12)continue;let best=0,b=null;for(let i=2;i<a.length;i+=2){let dx=a[i]-a[i-2],dy=a[i+1]-a[i-1],len=Math.hypot(dx,dy)*zoom;if(len>best){best=len;b=[sx((a[i]+a[i-2])/2),sy((a[i+1]+a[i-1])/2),Math.atan2(dy,dx)]}}
   if(best<n.length*9+6)continue;let [x,y,u]=b;if(u>Math.PI/2)u-=Math.PI;if(u< -Math.PI/2)u+=Math.PI;
   label(n,x,y,'#88857d','11px sans-serif',Math.abs(Math.cos(u))*n.length*11+25,Math.abs(Math.sin(u))*n.length*11+17,u)
  }
 }
 for(let {x,y,r,big,t,w,dim,labelY} of pins.reverse()){
  const [color,sym]=style(r.cat);if(dim)drawDot(x,y,color);else drawPin(x,y,color,sym,big);hit.push({x,y,r,w,dim});
  if(t){ctx.font='600 12px sans-serif';ctx.fillStyle='#fffdf6f5';ctx.beginPath();ctx.roundRect(x-w/2,labelY-10,w,20,5);ctx.fill();ctx.fillStyle='#323c35';ctx.fillText(t,x,labelY)}
 }
 if(focusSet&&!point&&!aiming)paintFocus();
 if(!focusSet&&preview&&markerMode(preview)!=='hide'&&!point&&!hit.some(h=>h.r.id===preview.id))drawPin(sx(preview.x),sy(preview.y),style(preview.cat)[0],style(preview.cat)[1],true);
 if(point)drawPin(sx(point.x),sy(point.y),'#bf422e','pin',true);
 paintGps();
 let size=[10,20,50,100,200,500,1000,2000,5000,10000,20000].filter(n=>n*zoom<98).pop()||10;$('#scale').style.width=size*zoom+'px';$('#scale').textContent=size>=1000?size/1000+' km':size+' m';
}
function drawPin(x,y,color,sym,big){ctx.save();ctx.translate(x,y);if(big==='small')ctx.scale(.68,.68);else if(big)ctx.scale(1.27,1.27);ctx.shadowColor='#4b31283f';ctx.shadowBlur=6;ctx.shadowOffsetY=3;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-4,-6,-16,-11,-16,-22);ctx.arc(0,-22,16,Math.PI,Math.PI*2);ctx.bezierCurveTo(16,-11,4,-6,0,0);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.shadowColor='transparent';ctx.strokeStyle='white';ctx.lineWidth=2.2;ctx.stroke();ctx.translate(-9,-31);ctx.scale(.75,.75);ctx.stroke(ctxPath[sym]);ctx.restore()}
function options(node,first,items){let old=node.value;node.replaceChildren(new Option(first,''),...items.map(x=>new Option(x,x)));if(items.includes(old))node.value=old}
function switchTo(m){
 mode=m;types();let mine=m==='mine';$('#allBrands').hidden=!mine||!records.length;$('#mine').classList.toggle('active',mine);$('#explore').classList.toggle('active',!mine);
 $('#mine').setAttribute('aria-pressed',mine);$('#explore').setAttribute('aria-pressed',!mine);
 $('#priceBox').hidden=$('#states').hidden=$('#sort').hidden=!mine;$('#areaBox').hidden=mine;
 if(readOnly)$('#states').hidden=true;
 $('#query').placeholder=mine?'搜店名、推荐菜、地址或食记':'搜店名或地址，找不到可点地图添加';
 $('#foot').textContent=mine?'记录保存在本机浏览器，请定期导出备份。':'地图收录 '+foods.length.toLocaleString('zh-CN')+' 家 · 仅显示部分标记，放大可查看更多。';
 $('#legendText').textContent=mine?'我的标记':'地图收录 · 选点记录';
 if(readOnly){$('#foot').textContent='朋友分享的只读地图 · 分店仅供参考';$('#legendText').textContent=mine?'朋友分享':'地图收录';if(!mine)$('#query').placeholder='查找公开门店'}
 clearFilters();if(mine&&matches.length)fit(ownMatches.length?ownMatches:matches);
}
function clearFilters(){stopGps();clearFocus();$('#includeOld').checked=false;origin=null;$('#release').hidden=true;$('#anchor').textContent='◎ 以图心为起点';for(let id of ['radius','chain','query','price','min','max','category','area'])$('#'+id).value='';$('#sort').value='recent';filterState='';selected='';refresh(false)}
function searchText(r){return clean([r.name,r.dish,r.note,r.addr,r.cat,r.area,r.brand,r.searchAlias,menuType(r),...(r.extras||[])].join(' '))}
function priceFits(r){
 const v=$('#price').value;if(!v)return true;if(v==='unknown')return r.price==null;if(r.price==null)return false;
 if(v==='custom')return r.price>=Number($('#min').value||0)&&r.price<=Number($('#max').value||999999);
 const [a,b]=v.split(':');return (a==='0'||r.price>Number(a))&&(!b||r.price<=Number(b))
}
const mAway=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km';
function refresh(auto=false){
 if(!ready)return;preview=null;if(auto)clearFocus();
 const mine=mode==='mine',cat=$('#category').value,area=$('#area').value,words=$('#query').value.trim().split(/\s+/).map(clean).filter(Boolean),sort=$('#sort').value,chain=$('#chain').value,limit=radius();
 $('#range').hidden=!mine||$('#price').value!=='custom';$('#count').textContent=records.length;
 $('#kmBox').hidden=$('#radius').value!=='custom';$('#expandBox').hidden=!mine||!records.length||chain==='no'||chain==='unknown';
 $$('[data-s]').forEach(b=>b.classList.toggle('on',b.dataset.s===filterState));
 const catalog=mine?records.map(classify):allPlaces();
 const hasOld=mine?catalog.some(v=>v.brand&&brandIndex.get(norm(v.brand))?.some(p=>p.status)):foods.some(v=>v.status);
 $('#oldBox').hidden=!hasOld||mine&&($('#expandBox').hidden||!$('#expand').checked);
 const includeOld=!$('#oldBox').hidden&&$('#includeOld').checked;
 const eligible=catalog.filter(r=>(!r.status||includeOld)&&(!cat||r.cat===cat||parentCat(r.cat)===cat||r.extras?.includes(cat)||r.extras?.some(c=>parentCat(c)===cat))&&(!chain||r.chain===chain)&&(mine?(!filterState||r.state===filterState)&&priceFits(r):!area||r.area===area));
 const passesText=r=>{const txt=r.publicPoint?r.search:searchText(r);return words.every(s=>txt.includes(s)||(r.brand&&knownBrand(s)===r.brand))};
 const pool=words.length?eligible.filter(passesText):eligible;
 ownMatches=pool.filter(r=>distance(r)<=limit);
 nearby=[];
 if(!$('#expandBox').hidden&&$('#expand').checked){
  let visited=new Set(),included=new Set(pool.map(r=>norm(r.brand)));
  for(let r of eligible){
   if(!r.brand||visited.has(norm(r.brand)))continue;
   visited.add(norm(r.brand));
   for(const pub of brandIndex.get(norm(r.brand))||[]){
    if(pub.status&&!includeOld)continue;
    if(!included.has(norm(r.brand))&&!passesText(pub))continue;
    if(distance(pub)>limit||catalog.some(v=>samePlace(v,pub)))continue;
    nearby.push({...pub,sibling:true})
   }
  }
 }
 matches=ownMatches.concat(nearby);
 if(auto){
  if(Number.isFinite(limit)&&origin){
   const z=clamp(Math.min(W-44,H-115)/(limit*2.12),.004,2.2);
   fly(origin,z);return
  }
  if(!origin&&matches.length){
   if(mine){fit(words.length||!ownMatches.length?matches:ownMatches);return}
   if(words.length&&matches.length<=40){fit(matches);return}
   if(words.length||area){
    const r=matches.reduce((a,b)=>dist(a,center)<dist(b,center)?a:b);
    if(Math.abs(sx(r.x)-W/2)>W*.44||Math.abs(sy(r.y)-H/2)>H*.38){fly(r,Math.max(zoom,.28));return}
   }
  }
 }
 const distances=new Map(matches.map(r=>[r,distance(r)]));
 matches.sort((a,b)=>{
  if(!mine&&words.length&&!Number.isFinite(limit)&&!!a.publicPoint!==!!b.publicPoint)return a.publicPoint?1:-1;
  if(!mine||sort==='near')return distances.get(a)-distances.get(b);
  if(!!a.sibling!==!!b.sibling)return a.sibling?1:-1;
  if(a.sibling)return distances.get(a)-distances.get(b);
  if(sort==='low'||sort==='high')return a.price==null||b.price==null?Number(a.price==null)-Number(b.price==null):(sort==='low'?1:-1)*(a.price-b.price);
  return sort==='score'?b.score-a.score:b.updated-a.updated
 });
 visible=matches.filter(r=>sx(r.x)>5&&sx(r.x)<W-5&&sy(r.y)>42&&sy(r.y)<H-4);
 $('#caption').textContent=mine?(ownMatches.length+' 家'+(nearby.length?' + '+nearby.length+' 分店':'')):matches.length+' 家 · 距'+(origin?.gps?'我的位置':origin?'固定点':'图心')+'直线距离';
 $('#reset').hidden=!(words.length||cat||chain||filterState||origin||(mine?$('#price').value:area));
 const list=$('#list');list.replaceChildren();
 if(nearby.length)list.append(el('div','补充分店默认用小点显示。价格和评价只对应原店。','nearby'));
 if(!matches.length){const e=el('div',null,'empty'),empty=mine&&!records.length;
 e.append(el('h3',empty?'从喜欢的第一家开始':'没有符合条件的店','serif'),el('p',empty?'去地图找店，或在地图上点一下记下位置。':Number.isFinite(limit)?'试试扩大距离，或移动地图后重设起点。':'试试换个关键词，或调整筛选范围。'),btn(empty?'从地图找店':'清空筛选',empty?()=>switchTo('explore'):clearFilters,'red'));if(mine&&origin?.gps){e.replaceChildren(el('h3','附近没有符合条件的食记','serif'),el('p','扩大范围，或看看这个位置附近的其他店。'),btn('在地图找店中查看附近',()=>switchWithin('explore'),'red'))}list.append(e)}
 let cursor=0;const renderNext=()=>{let stop=Math.min(cursor+45,matches.length);for(;cursor<stop;cursor++){
 const r=matches[cursor],row=btn('',()=>openRecord(r),r.sibling?'row sibling':'row');row.dataset.id=r.id;
 const [color,sym]=style(r.cat);if(r.photo){const im=el('img');im.src=r.photo;im.alt='';im.loading='lazy';row.append(im)}else{const sign=el('span',null,'sign');sign.style.background=color+'16';sign.style.color=color;sign.append(icon(sym,23));row.append(sign)}
 const info=el('span',null,'info'),name=el('span',r.name,'name');
 if(r.sibling||r.chain==='yes'||r.chain==='no')name.append(el('span',r.sibling?'其他分店':r.chain==='yes'?'连锁':'独立',r.sibling?'branchMark alt':'branchMark'));
 const priv=!r.publicPoint;if(priv&&!mine)name.append(el('span',readOnly?'分享':'我的','branchMark'));
 info.append(name,el('span',[r.extras?.[0]||r.cat,priv?r.state:r.area,r.addr].filter(Boolean).join(' · '),'meta'));if(r.status)info.append(el('span',r.status,'variationTag'));if(menuHint(r))info.append(el('span',[menuType(r),'各店出品不同'].filter(Boolean).join(' · '),'variationTag'));if(priv&&(r.dish||r.note))info.append(el('span',r.dish||r.note,'meta'));
 const end=el('span',null,'right');if(priv)end.append(el('strong',fmt(r)));end.append(el(priv?'small':'span',(r.approx?'约 ':'')+mAway(distances.get(r))));if(priv&&r.score)end.append(el('div','★ '+r.score));row.append(info,end);
 row.onmouseenter=()=>{if(!point){selected=r.id;schedule()}};row.onmouseleave=()=>{selected='';schedule()};list.append(row)}
 if(cursor<matches.length){const more=btn('再看一些',()=>{more.remove();renderNext()},'full');list.append(more)}};
 renderNext();list.scrollTop=0;syncMapUI();schedule()
}
$('#mine').onclick=()=>switchWithin('mine');$('#explore').onclick=()=>switchWithin('explore');$('#reset').onclick=clearFilters;
$$('[data-s]').forEach(b=>b.onclick=()=>{filterState=b.dataset.s;refresh(true)});
for(let id of ['query','category','area','price','min','max','sort'])$('#'+id).oninput=()=>refresh(id!=='sort');

$('#fit').onclick=()=>focusSet?fit(focusSet):matches.length?fit(matches):fly({x:city.initial[0],y:city.initial[1]},.225);
$('#tongji').onclick=()=>locateCenter({name:city.shortcut[0],x:city.shortcut[1],y:city.shortcut[2]},.30);
$('#zoomIn').onclick=()=>magnify(1.6);$('#zoomOut').onclick=()=>magnify(1/1.6);
const finder=$('#locate'),found=$('#found');
finder.oninput=()=>{
 let q=clean(finder.value);found.replaceChildren();found.hidden=!q;if(!q)return;
 let opts=allPlaces().filter(r=>clean(r.name).includes(q)).map(r=>({...r,k:r.publicPoint?'门店':'食记'})).concat(locs.filter(p=>clean(p.name).includes(q))).sort((a,b)=>Number(clean(b.name)===q)-Number(clean(a.name)===q)||a.name.length-b.name.length).slice(0,9);
 for(let p of opts){let b=btn(p.name,()=>{finder.value='';found.hidden=true;locateCenter(p,p.k==='行政区'?.045:.6)});b.append(el('small',p.k));found.append(b)}
 if(!opts.length)found.append(el('button','未找到地标，可换用附近的地铁站'))
};
finder.onkeydown=e=>{if(e.key==='Enter')found.querySelector('button')?.click();if(e.key==='Escape')found.hidden=true};
finder.onfocus=()=>finder.oninput();document.addEventListener('pointerdown',e=>{if(!e.target.closest('#finder'))found.hidden=true});
let fingers=new Map(),dragStart=null,pinch=null,dragged=false,panTimer;
function local(e){let b=map.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}}
map.onpointerdown=e=>{if(e.button!==0)return;map.setPointerCapture(e.pointerId);const p=local(e);fingers.set(e.pointerId,p);if(fingers.size===1){dragStart={p,c:center};dragged=false}else if(fingers.size===2){let [a,b]=[...fingers.values()];pinch={d:Math.max(1,dist(a,b)),z:zoom,p:world((a.x+b.x)/2,(a.y+b.y)/2)};dragged=true}};
function mapHit(p){return [...hit].reverse().find(h=>h.small?Math.hypot(h.x-p.x,h.y-14-p.y)<15:h.dim?Math.hypot(h.x-p.x,h.y-p.y)<11:Math.hypot(h.x-p.x,h.y-19-p.y)<21||h.w&&Math.abs(h.x-p.x)<h.w/2&&Math.abs(h.y+13-p.y)<11)}
function shift(x,y){centerName="";center={x:clamp(x,city.bounds[0],city.bounds[1]-1),y:clamp(y,city.bounds[2]+1,city.bounds[3]-1)};schedule()}
map.onpointermove=e=>{let p=local(e);if(!fingers.has(e.pointerId)){const h=point||aiming?null:mapHit(p);map.title=h?.r.name||'';map.style.cursor=point?'crosshair':h?'pointer':'grab';return}fingers.set(e.pointerId,p);
 if(fingers.size>1&&pinch){let [a,b]=[...fingers.values()];zoom=clamp(pinch.z*dist(a,b)/pinch.d,.004,6);shift(pinch.p.x-((a.x+b.x-W)/2)/zoom,pinch.p.y-((a.y+b.y-H)/2)/zoom)}
 else if(dragStart){let {p:a,c}=dragStart;if(dist(p,a)>4)dragged=true;if(dragged)shift(c.x-(p.x-a.x)/zoom,c.y-(p.y-a.y)/zoom)}
};
map.onpointerup=map.onpointercancel=e=>{
 if(!fingers.has(e.pointerId))return;fingers.delete(e.pointerId);let p=local(e);
 if(fingers.size){dragStart={p:[...fingers.values()][0],c:center};pinch=null;return}
 if(dragged||e.type==='pointercancel'){refresh(false);return}
 if(aiming){const target=world(p.x,p.y);if(bounds(target)){center=target;syncAim();refresh(false)}return}
 let h=mapHit(p);if(h&&!point){chooseAt(h);return}
 const q=world(p.x,p.y);if(!bounds(q))return tell('请在本城地图范围内选点');if(readOnly){anchorAt(q);refresh(true);return}if(!point)beginPick(null,q);else{point=q;updatePick()}
};
map.onwheel=e=>{e.preventDefault();const p=local(e);const a=world(p.x,p.y);zoom=clamp(zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1),-200,200)*.0035),.004,6);shift(a.x-(p.x-W/2)/zoom,a.y-(p.y-H/2)/zoom);clearTimeout(panTimer);panTimer=setTimeout(()=>refresh(false),130) };
map.onkeydown=e=>{const k=e.key;let d=100/zoom;if(k==='+'||k==='=')magnify(1.5);else if(k==='-')magnify(1/1.5);else if(k.startsWith('Arrow'))fly({x:center.x+(k==='ArrowRight'?d:k==='ArrowLeft'?-d:0),y:center.y+(k==='ArrowDown'?d:k==='ArrowUp'?-d:0)},zoom);else if(k==='Enter')aiming?finishAim(true):beginPick(null,center);else return;e.preventDefault()};
function openRecord(r){
 if(point||aiming)return;
 clearFocus();selected=r.id;fly(r,Math.max(.52,zoom));const isMine=!r.publicPoint,saved=isMine?r:records.find(q=>q.poi===r.id&&q.name===r.name&&dist(q,r)<100);
 if(saved&&!isMine)return openRecord(classify(saved))
 setFocus(r);const content=$('#content');content.replaceChildren();
 let title=el('div',null,'title'),close=btn('×',()=>$('#detail').close(),'close');close.setAttribute('aria-label','关闭');title.append(el('h2',r.name),close);content.append(title);
 if(r.photo){let im=el('img',null,'hero');im.src=r.photo;im.alt=r.name;content.append(im)}
 const body=el('div',null,'formbody'),tags=el('div',null,'stats');for(let t of [r.cat,isMine?(readOnly?'朋友分享':r.state):'地图收录',r.chain==='no'?'独立店':r.chain==='unknown'?'连锁待确认':'',...(r.extras||[]),isMine&&r.price!=null?'人均 '+fmt(r):'',r.score?'★ '+r.score:''])if(t)tags.append(el('span',t));body.append(tags);
 if(menuType(r))tags.append(el('span',menuType(r)));
 if(r.approx)body.append(el('p','位置按商场、街道或相邻地标估算，不能当作门店入口。请先核对地址及营业状态。'));
 if(r.addr||r.area)body.append(el('p',[r.area,r.addr].filter(Boolean).join(' · '),'prose'));
 if(isMine){for(let [k,v] of [['推荐菜',r.dish],['我的食记',r.note],['到访日期',r.date]])if(v)body.append(el('h3',k),el('p',v,'prose'))}
 else body.append(el('p',readOnly?'公开地图门店，朋友未对这家分店作出评价。':'这条门店信息来自离线地图，可在保存时补充价格和类型。'));
 locationControls(r,body);otherBranches(r,body);
 body.append(el('p','WGS84 · '+coords(r)));content.append(body);
 const actions=el('div',null,'actions');if(isMine&&!readOnly)actions.append(btn('删除',async()=>{if(!confirm('从我的食记中移除「'+r.name+'」？'))return;try{await write([],r.id);lookupData=lookupData.filter(t=>t.record!==r.id);saveLookups();clearFocus();$('#detail').close();selected='';types();refresh(false);tell('已移除这条食记')}catch{tell('未能删除，请重试')}},'danger'));
 actions.append(btn(focusSet?'看分店':'看位置',()=>{$('#detail').close();if(focusSet){setSheet('peek');fit(focusSet)}else{preview=r;setSheet('peek');schedule()}}),btn('从这里找',()=>{$('#detail').close();$('#query').value='';startAround(r,r.name,'1000')}));if(!readOnly)actions.append(btn(isMine?'编辑食记':'加入我的食记',()=>{clearFocus();$('#detail').close();startEdit(isMine?{...r}:{name:r.name,addr:r.addr,area:r.area,x:r.x,y:r.y,cat:r.extras?.[0]||r.cat,poi:r.id,chain:r.brand?'yes':'auto',brand:r.brand||''})},'red'));content.append(actions);$('#detail').showModal()
}
function updatePick(){$('#pickText').textContent='点地图调整位置';$('#usePoint').disabled=!bounds(point);schedule()}
function beginPick(editing,pos){
 if(!ready||readOnly)return;stopGps();if(aiming)finishAim(false);clearFocus();draft=editing;oldPoint=editing?{x:editing.x,y:editing.y}:null;point={x:pos.x,y:pos.y};document.body.classList.remove('more');document.body.classList.add('selecting');$('#pick').hidden=false;$('#toast').textContent='';$('#add').disabled=true;syncMapUI();updatePick()
}
function endPick(){point=null;document.body.classList.remove('selecting');$('#pick').hidden=true;$('#add').disabled=false;refresh(false)}
$('#add').onclick=()=>beginPick(null,center);
$('#usePoint').onclick=()=>{let p={...point};endPick();if(draft){Object.assign(draft,p);resume()}else startEdit(p)};
$('#cancelPick').onclick=()=>{endPick();if(draft)resume()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&point)$('#cancelPick').click()});
function resume(){$('#coords').textContent=coords(draft);$('#edit').showModal()}
function startEdit(r){
 if(readOnly)return;draft={...r};photoEpoch++;photo=r.photo||'';form.reset();
 for(let k of ['name','addr','cat','price','score','state','note','dish','date'])field(k).value=r[k]??({state:'想去',score:0,cat:'中餐'}[k]||'');
 field('chain').value=r.evidence==='自动识别'||!r.chain?'auto':r.chain;
 field('brand').value=r.brand||'';$('#preset').value=field('cat').value;setBrand();
 field('score').value=r.score||0;$('#editTitle').textContent=r.id?'编辑食记':'记一家店';$('#edit .err').textContent='';showPhoto();resume();if(!r.name)field('name').focus()
}
$('#move').onclick=()=>{$('#edit').close();fly(draft,Math.max(.7,zoom));beginPick(draft,draft)};
function showPhoto(){$('#photoPreview').hidden=!photo;if(photo)$('#photoPreview img').src=photo;else $('#photoPreview img').removeAttribute('src');$('#upload').textContent=photo?'更换照片':'＋ 添加照片';$('#save').disabled=false}
$('#upload').onclick=()=>$('#photo').click();
$('#noPhoto').onclick=()=>{photoEpoch++;photo='';showPhoto()};
$('#photo').onchange=async e=>{let f=e.target.files[0];if(!f)return;const seq=++photoEpoch;$('#save').disabled=true;$('#edit .err').textContent='';
 try{if(f.size>25000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error();const im=await createImageBitmap(f);if(seq!==photoEpoch){im.close();return}let cv=el('canvas'),a=Math.min(1,1200/Math.max(im.width,im.height));cv.width=Math.max(1,Math.round(im.width*a));cv.height=Math.max(1,Math.round(im.height*a));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);im.close();photo=cv.toDataURL('image/jpeg',.79);showPhoto()}
 catch{if(seq===photoEpoch)$('#edit .err').textContent='这张照片无法打开，请选 25 MB 以内的 JPG、PNG 或 WebP。'}finally{if(seq===photoEpoch){e.target.value='';$('#save').disabled=false}}
};
$('#edit .close').onclick=$('#cancel').onclick=()=>$('#edit').close();$('#files .close').onclick=()=>$('#files').close();
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(scope()+'-food-personal-v1',1);req.onupgradeneeded=()=>{const st=req.result.createObjectStore('entries',{keyPath:'id'});if(copyID)for(const r of gift)st.put(r)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function readAll(){return new Promise((res,rej)=>{let q=db.transaction('entries').objectStore('entries').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function write(items,id){
 if(readOnly)throw Error('read-only');
 if(db){await new Promise((res,rej)=>{const tx=db.transaction('entries','readwrite'),s=tx.objectStore('entries');if(id)s.delete(id);items.forEach(i=>s.put(i));tx.oncomplete=res;tx.onabort=()=>rej(tx.error)});records=await readAll()}
 else{let next=new Map(records.map(r=>[r.id,r]));if(id)next.delete(id);items.forEach(i=>next.set(i.id,i));records=[...next.values()]}
}
form.onsubmit=async ev=>{ev.preventDefault();if(busy)return;const vals=Object.fromEntries(new FormData(form));for(let k in vals)vals[k]=vals[k].trim();
 if(!vals.name||!vals.cat){$('#edit .err').textContent='请填写店名和类型';return}
 if(vals.chain==='yes'&&!vals.brand){$('#edit .err').textContent='请填写品牌名称';return}
 if(vals.chain!=='yes')vals.brand='';
 let r={...draft,...vals,id:draft.id||'r'+crypto.randomUUID(),price:vals.price===''?null:Number(vals.price),score:Number(vals.score),updated:Date.now(),photo};
 delete r.evidence;delete r.publicPoint;delete r.sibling;
 busy=true;$('#save').disabled=true;
 try{const isNew=!draft.id;await write([r]);$('#edit').close();types();switchTo('mine');selected=r.id;fly(r,Math.max(zoom,.6));tell(db?'已保存到我的食记':'当前仅临时保存，请现在导出备份');if(isNew)afterAdd(r)}
 catch{$('#edit .err').textContent='本机存储写入失败。请检查磁盘空间或移除照片再试。'}finally{busy=false;$('#save').disabled=false}};
let pending=[];
$('#rawMap').onclick=()=>{const a=el('a');a.href=URL.createObjectURL(rawMap);a.download=city.city+'离线底图-ODbL.json.gz';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
let rawMap;
$('#backup').onclick=()=>{showRegion();$('#summary').textContent='我的食记共 '+records.length+' 条。'+(db?'已保存在当前浏览器。':'当前浏览器不支持持久存储，请在关页前导出。');$('#files .err').textContent='';$('#merge').hidden=true;$('#files').showModal()};
$('#export').onclick=()=>{const data=JSON.stringify({format:'sh-food-v1',city:city.id,saved:new Date().toISOString(),pointPrefs:[...pointPrefs.values()],foundBranches:lookupData,entries:records.map(r=>{if(r.chain&&r.chain!=='auto'&&!autoKnown(r))return r;const b=autoKnown(r)||inferred(r);return b?{...r,brand:b,chain:'yes'}:r})},null,2),a=el('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=city.title+'-'+new Date().toLocaleDateString('sv-SE')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
$('#import').onclick=()=>$('#file').click();
function valid(r){return r&&bounds(r)&&!r.publicPoint&&!r.sibling&&!r.extras&&(!r.chain||['yes','no','unknown','auto'].includes(r.chain))&&(!r.brand||typeof r.brand==='string'&&r.brand.length<=100)&&typeof r.id==='string'&&/^r[a-f0-9-]{36}$/.test(r.id)&&typeof r.name==='string'&&r.name.trim()&&typeof r.cat==='string'&&r.cat.trim()&&['想去','还想去','吃过'].includes(r.state)&&Number.isInteger(r.score)&&r.score>=0&&r.score<=5&&(r.price===null||Number.isFinite(r.price)&&r.price>=0&&r.price<=999999)&&Number.isSafeInteger(r.updated)&&r.updated>0&&Object.entries({name:100,cat:30,addr:220,note:6000,dish:300,area:80,date:10,poi:30}).every(([k,m])=>r[k]==null||typeof r[k]==='string'&&r[k].length<=m)&&(!r.photo||typeof r.photo==='string'&&r.photo.length<4500000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo))}
$('#file').onchange=async e=>{let f=e.target.files[0];if(!f)return;e.target.value='';$('#merge').hidden=true;$('#files .err').textContent='';try{
 let doc=JSON.parse(await f.text());if(doc.format==='sh-food-v1'&&(doc.city||'shanghai')!==city.id){$('#files .err').textContent='这份食记属于另一张地图，请切换到原来的城市包再导入。';return}if(doc.format!=='sh-food-v1'||(doc.city||'shanghai')!==city.id||!Array.isArray(doc.entries)||!doc.entries.every(valid)||new Set(doc.entries.map(r=>r.id)).size!==doc.entries.length)throw Error();
 pendingLookups=validateLookups(doc.foundBranches);pendingPrefs=parsePrefs(doc.pointPrefs).filter(v=>!pointPrefs.has(v.key)||pointPrefs.get(v.key).updated<v.updated);
 let old=new Map(records.map(r=>[r.id,r.updated]));pending=doc.entries.filter(r=>!old.has(r.id)||old.get(r.id)<r.updated);let added=pending.filter(r=>!old.has(r.id)).length;
 $('#mergeText').textContent='新增 '+added+' 家，更新 '+(pending.length-added)+' 家，跳过 '+(doc.entries.length-pending.length)+' 条相同或较早的记录。另合并 '+pendingPrefs.length+' 处地点设置。';$('#merge').hidden=false;$('#commit').disabled=!pending.length&&!pendingPrefs.length&&!pendingLookups.length;
 }catch{$('#files .err').textContent='备份格式或内容不正确，现有食记未改动。'}};
$('#commit').onclick=async()=>{try{await write(pending);applyPrefs(pendingPrefs);mergeLookups(pendingLookups);$('#files').close();types();switchTo('mine');tell(db?'备份已合并':'仅临时载入，请及时导出')}catch{$('#files .err').textContent='未能完成全部合并，请核对已导入食记和浏览器存储空间。'}};
async function boot(){
 try{
 const s=$('#packed').textContent,raw=atob(s),buf=new Uint8Array(raw.length);for(let i=0;i<buf.length;i++)buf[i]=raw.charCodeAt(i);
 rawMap=new Blob([buf]);const json=await new Response(rawMap.stream().pipeThrough(new DecompressionStream('gzip'))).json();
 city=json[4];loadPrefs();initLookup();center={x:city.initial[0],y:city.initial[1]};$('#tongji').textContent=city.shortcut[0];
 if(readOnly){records=gift;setupReader()}else{
  try{db=await openDB();records=await readAll();$('#storage').textContent='离线可用 · 仅存本机'}catch{db=null;if(copyID)records=gift.slice();$('#storage').textContent='临时模式 · 请导出备份';tell('浏览器暂存不可用，请在关闭页面前导出食记')}
 }
 if(copyID){document.title=city.title+' · 我的副本';$('#storage').textContent='我的副本 · 单独保存';$('.logo small').textContent='MY FOOD JOURNAL'}
 thresholds=unpack(json);installLookups();$('#packed').remove();types();ready=true;setSheet('mid');resize();zoom=Math.min(.26,Math.max(.12,W/4070));switchTo(records.length?'mine':'explore');$('#loading').hidden=true;
 }catch(e){$('#loading').textContent='地图未成功展开，请用新版 Chrome 打开完整 HTML 文件。';console.error(e)}
}
