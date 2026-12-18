let focusSet=null,aiming=false,sheetLevel='mid',beforeAim=null;
const phone=()=>matchMedia('(max-width:760px)').matches;
const nearbyBranch=(r,b)=>!!r&&!r.publicPoint&&b.publicPoint&&!!r.brand&&norm(r.brand)===norm(b.brand)&&
 (r.poi===b.id&&dist(r,b)<120||dist(r,b)<25||b.approx&&dist(r,b)<105&&
 (b.name.includes(' · ')&&norm(r.name).includes(norm(b.name.split(' · ')[1]))));
function matchedAddress(a,b){return nearbyBranch(a,b)}
function allPlaces(){
 const saved=records.map(classify);
 if(!saved.length)return foods;
 const skip=new Set();
 for(const r of saved){
  if(r.poi&&byId.has(r.poi)&&dist(r,byId.get(r.poi))<120)skip.add(r.poi);
  if(r.brand)for(const v of brandIndex.get(norm(r.brand))||[])if(nearbyBranch(r,v))skip.add(v.id);
  const source=byId.get(r.poi)|| (brandIndex.get(norm(r.brand))||[]).find(t=>nearbyBranch(r,t));
  if(source&&dist(source,r)<120){r.area=r.area||source.area;r.searchAlias=[source.name,source.addr].join(' ')}
 }
 const names=new Map();
 for(const v of saved){const key=norm(v.name);if(!names.has(key))names.set(key,[]);names.get(key).push(v)}
 for(const t of foods){
  const own=names.get(norm(t.name))?.find(v=>dist(t,v)<100);
  if(own){skip.add(t.id);own.area=own.area||t.area;own.searchAlias=own.searchAlias||t.addr}
 }
 return saved.concat(foods.filter(t=>!skip.has(t.id)))
}
function externalLinks(r,body){
 const row=el('div',null,'outLinks');
 function link(title,url){const a=el('a',title);a.href=url;a.target='_blank';a.rel='noreferrer noopener';row.append(a);return a}
 const pos=coords(r).replace(' ','');
 link('高德定位 ↗','https://uri.amap.com/marker?position='+pos+'&coordinate=wgs84&name='+encodeURIComponent(r.name)+'&src=foodatlas');
 link('高德搜索 ↗','https://www.amap.com/search?'+new URLSearchParams({city:city.id==='shanghai'?'310000':city.city,query:r.name}));
 const keyword=r.name.split(' · ').slice(0,2).join(' ');
 if(region){const dp=link('复制店名并搜点评 ↗',dpSearch(keyword));
 dp.onclick=()=>{try{navigator.clipboard.writeText(r.name).catch(()=>tell('未能复制，已用店名搜索'))}catch{tell('已用店名搜索')}};
 }
 body.append(row);
 const ref=!r.publicPoint&&r.brand&&(brandIndex.get(norm(r.brand))||[]).find(v=>nearbyBranch(r,v));
 if(ref?.shopId&&!ref.shopId.startsWith("local")){const a=el('a',ref.name+' · 点评详情 ↗','moreBrand');a.href='https://www.dianping.com/shop/'+encodeURIComponent(ref.shopId);a.target='_blank';a.rel='noreferrer noopener';body.append(a)}
 if(!readOnly&&!r.publicPoint){
  const b=btn('查找其他分店',()=>openLookup(r),'link lookupStart');body.append(b)
 }
}
function setFocus(r){
 if(!r.brand)return;
 const {saved,extra}=brandCases(r.brand);
 const others=saved.concat(extra).filter(q=>!samePlace(r,q)&&(!q.status||$('#includeOld').checked)&&markerMode(q)!=='hide');
 if(!others.length)return;
 focusSet=[r,...others];$('#brandBar b').textContent=r.brand+' · 另有 '+others.length+' 家';syncMapUI();schedule()
}
function clearFocus(){focusSet=null;$('#brandBar').hidden=true;schedule()}
function paintFocus(){
 hit=[];
 for(let i=focusSet.length-1;i>=0;i--){
  const r=focusSet[i],x=sx(r.x),y=sy(r.y);
  if(x<0||y<0||x>W||y>H+36||markerMode(r)==='hide')continue;
  const c=i?'#137769':'#bd4128';
  drawPin(x,y,c,style(r.cat)[1],i?'small':true);
  hit.push({x,y,r,small:i>0})
 }
}
$('#fitBrand').onclick=()=>{if(focusSet)fit(focusSet)};
$('#quitBrand').onclick=()=>{clearFocus();selected='';refresh(false)};
function syncMapUI(){
 $('#sheetLabel').textContent=(mode==='mine'?'我的食记':'地图找店')+' · '+$('#caption').textContent;
 const radiusOn=origin&&Number.isFinite(radius());
 $('#nearTools').hidden=!!(aiming||point||focusSet);if($('#nearTools').hidden&&gpsPending)stopGps();syncGps();
 $('#around').textContent=radiusOn?'⌖ 换个点':'⌖ 选点搜附近';
 $('#areaBar').hidden=!radiusOn||aiming||!!point||!!focusSet;
 $('#areaLabel').textContent=radiusOn?mAway(radius())+' 内 · '+matches.length+' 家':'';
 for(const b of $$('[data-m]'))b.classList.toggle('chosen',Number(b.dataset.m)===radius());
 $('#brandBar').hidden=!focusSet||aiming||!!point;
 $('#aim').hidden=$('#aimBar').hidden=!aiming;
 $('#confirmAim').textContent=manualItem?'标在这里':'搜附近';
 $('#aimRadius').hidden=$('#aimMode').hidden=!!manualItem;
 $('#aimKM').hidden=!!manualItem||$('#aimRadius').value!=='custom';
 $('#aimBar span').textContent=manualItem?'请定位 '+manualItem.name:'点地图或拖动地图调整圆心';
 $('#branchQueue').hidden=!lookupData.length;
 $('#branchQueue').textContent='点评分店 '+lookupData.length
}
function setSheet(k){
 sheetLevel=k;document.body.dataset.sheet=k;
 document.body.classList.toggle('more',k==='full');
 $('#sheet').setAttribute('aria-expanded',k!=='peek'?'true':'false');
 $('aside').scrollTop=0;
}
let dragSheet=null,skipTap=false;
const handle=$('#sheet');
handle.onpointerdown=e=>{if(e.button!==0)return;handle.setPointerCapture(e.pointerId);skipTap=false;dragSheet={y:e.clientY,h:$('aside').offsetHeight}};
handle.onpointermove=e=>{if(!dragSheet)return;const d=dragSheet.y-e.clientY;if(Math.abs(d)>5)skipTap=true;
 if(skipTap)$('aside').style.setProperty('--drag',clamp(dragSheet.h+d,48,$('main').offsetHeight*.85)+'px')};
handle.onpointerup=handle.onpointercancel=e=>{if(!dragSheet)return;
 const d=dragSheet.y-e.clientY;dragSheet=null;$('aside').style.removeProperty('--drag');
 if(skipTap&&Math.abs(d)>10)setSheet(d>0?(sheetLevel==='peek'&&d<155?'mid':'full'):(sheetLevel==='full'&&d>-155?'mid':'peek'))
};
handle.onclick=e=>{if(skipTap&&e.detail){skipTap=false;return}setSheet(sheetLevel==='full'?'peek':'full')};
handle.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();setSheet(e.key==='ArrowDown'?'peek':'full')}};
function switchWithin(m){
 const fixed=origin,rad=$('#radius').value;switchTo(m);
 if(fixed){anchorAt(fixed,fixed.label);$('#radius').value=rad;$('#sort').value='near';refresh(true)}
 if(phone())setSheet(fixed?.gps?'mid':'full')
}
function startAround(p,label,v,m=mode){
 const pos={x:p.x,y:p.y,...gpsMeta(p)};clearFocus();if(m!==mode)switchTo(m);
 anchorAt(pos,label);$('#radius').value=v;$('#sort').value='near';setSheet('mid');
 if(phone())resize();refresh(true)
}
function aimMeters(){return $('#aimRadius').value==='custom'?1000*clamp(Number($('#aimKM').value)||1,.1,200):Number($('#aimRadius').value)}
function syncAim(){syncMapUI();if(!manualItem)zoom=clamp(Math.min(W-40,H-155)/(aimMeters()*2.2),.004,4);schedule()}
function paintAim(){
 if(manualItem)return;
 ctx.save();ctx.beginPath();ctx.arc(W/2,H/2,aimMeters()*zoom,0,Math.PI*2);ctx.fillStyle='#20756a18';ctx.fill();ctx.setLineDash([6,4]);ctx.strokeStyle='#217a6b';ctx.lineWidth=2;ctx.stroke();ctx.restore()
}
function aimStart(){
 if(point||aiming)return;
 stopGps();clearFocus();beforeAim={center:{...center},zoom,sheetLevel};aiming=true;
 $('#aimMode').value=mode;$('#aimRadius').value=$('#radius').value||'1000';$('#aimKM').value=$('#km').value;
 $('#toast').textContent='';document.body.classList.add('aiming');setSheet('peek');resize();syncAim()
}
function finishAim(save){
 if(!aiming)return;
 const pos={...center},pick=manualItem;
 if(save&&!pick&&$('#aimRadius').value==='custom'&&!$('#aimKM').reportValidity())return;
 manualItem=null;aiming=false;document.body.classList.remove('aiming');setSheet(beforeAim.sheetLevel);resize();
 if(save&&pick){saveManual(pick,pos);return}
 if(!save){fly(beforeAim.center,beforeAim.zoom);if(pick)showQueue();return}
 $('#km').value=$('#aimKM').value;startAround(pos,'地图选点',$('#aimRadius').value,$('#aimMode').value)
}
$('#chooseOrigin').onclick=$('#around').onclick=aimStart;
$('#abortAim').onclick=()=>finishAim(false);$('#confirmAim').onclick=()=>finishAim(true);
$('#aimRadius').onchange=$('#aimKM').oninput=syncAim;
for(const b of $$('[data-m]'))b.onclick=()=>{if(origin)startAround(origin,origin.label,b.dataset.m)};
$('#clearArea').onclick=()=>$('#release').click();
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(aiming)finishAim(false);else if(!document.querySelector('dialog[open]')){clearFocus();refresh(false)}}});

$('#detail').addEventListener('close',()=>{
 if(focusSet&&!$('#detail').open&&!point&&!aiming&&!document.querySelector('dialog[open]')){
  setSheet('peek');resize();fit(focusSet)
 }
});

// A single position fix, retained only in the live search origin.
let gpsPending=null,gpsError='',gpsDismissed=false;
function gpsMeta(p){return p.gps===true?{gps:true,accuracy:p.accuracy,stamp:p.stamp}:{}}
function paintGps(){
 if(!origin?.gps||aiming||point||focusSet)return;
 const x=sx(origin.x),y=sy(origin.y);
 ctx.save();ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);
 ctx.shadowColor='#00378360';ctx.shadowBlur=6;ctx.fillStyle='#1673eb';ctx.fill();
 ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore()
}
function syncGps(){
 const gps=origin?.gps, pending=!!gpsPending, label=pending?'取消定位':gps?'重新定位':'我的位置';
 $('#gps span').textContent=$('#gpsInList').textContent=label;
 $('#gps').classList.toggle('fixed',!!gps);
 $('#gps').classList.toggle('pending',pending);
 const msg=pending?'正在定位，请允许浏览器使用位置。':gpsError||(gps?origin.stamp+' · 精度约 '+Math.ceil(origin.accuracy)+' 米'+(origin.accuracy>200?'，建议手动选点':''):'');
 const note=$('#gpsNote');note.hidden=!msg||gpsDismissed;
 note.querySelector('button').hidden=pending;
 note.classList.toggle('warn',!!gpsError||(!pending&&gps&&origin.accuracy>200));
 if(note.firstElementChild.textContent!==msg)note.firstElementChild.textContent=msg
}
function stopGps(message=''){
 if(gpsPending)clearTimeout(gpsPending.timer);
 gpsPending=null;gpsError=message;gpsDismissed=false;syncGps()
}
function requestGps(){
 if(!ready||aiming||point)return;
 if(phone()&&sheetLevel==='full'){setSheet('mid');resize()}
 if(gpsPending){stopGps();return}
 const fail=msg=>stopGps(msg+(origin?' 已保留原起点。':' 可手动选点。'));
 if(!window.isSecureContext)return fail('当前页面不能定位，请用浏览器打开 HTTPS 版。');
 const ticket={};gpsPending=ticket;gpsDismissed=false;gpsError='';syncGps();
 const onError=e=>{
  if(gpsPending!==ticket)return;
  fail(e?.code===1?'未获定位权限，请在系统和浏览器中允许定位。':e?.code===3?'定位超时，请重试。':'无法获取位置，请检查定位服务。')
 };
 ticket.timer=setTimeout(()=>onError({code:3}),16000);
 try{
  if(!navigator.geolocation)return fail('此浏览器不支持定位，请换用系统浏览器。');
  navigator.geolocation.getCurrentPosition(({coords})=>{
   if(gpsPending!==ticket)return;
   const {latitude:lat,longitude:lng,accuracy}=coords||{};
   if(![lat,lng,accuracy].every(Number.isFinite)||accuracy<0||Math.abs(lng)>180||Math.abs(lat)>90)return onError();
   const pos={x:(lng-city.lon)*city.mx,y:(city.lat-lat)*city.my};
   if(!bounds(pos))return fail('当前位置超出这张地图的范围。');
   if(accuracy>2000)return fail('定位误差超过 2 公里，请开启精确定位。');
   const stamp=new Date().toTimeString().slice(0,5);
   stopGps();
   startAround({...pos,gps:true,stamp,accuracy},'我的位置',$('#radius').value||'1000',mode==='mine'&&!records.length?'explore':mode)
  },onError,{enableHighAccuracy:true,timeout:12000,maximumAge:0})
 }catch(e){onError({code:e.name==='SecurityError'?1:2})}
}
$('#gps').onclick=$('#gpsInList').onclick=requestGps;
$('#gpsNote button').onclick=()=>{gpsDismissed=true;syncGps()};
window.addEventListener('pagehide',()=>{if(gpsPending)stopGps()});
