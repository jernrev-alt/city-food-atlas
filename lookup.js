let lookupData=[],pendingLookups=[],manualItem=null,bridge=false,lookupRecord=null,lookupMessage='',requested=new Map();
const lookupStore=()=>scope()+'-branch-matches-v1';
let region='',defaultRegion='';
const regionKey=()=>scope()+'-dp-city-v2';
function parseRegion(input){
 const s=String(input||'').trim();
 if(/^[1-9]\d{0,7}$/.test(s))return s;
 try{
  const u=new URL(s);
  if(u.origin==='https://www.dianping.com'&&!u.username&&!u.password)return u.pathname.match(/^\/search\/keyword\/([1-9]\d{0,7})\/[^/]+$/)?.[1]||''
 }catch{}
 return ''
}
function dpSearch(k){return region?'https://www.dianping.com/search/keyword/'+region+'/0_'+encodeURIComponent(k):''}
function showRegion(){
 $('#dpRegion').value=region;
 $('#dpRegionInfo').textContent=city.city+(region?' · 当前查询编号 '+region+'。请在点评页面核对城市。':' · 暂不联网查询点评。');
 $('#dpOpts').hidden=readOnly||!region;updateBridge()
}
function changeRegion(next){
 try{
  localStorage.setItem(regionKey(),next);localStorage.removeItem(scope()+'-autoDP')
 }catch{$('#dpRegionInfo').textContent='无法保存设置，请检查浏览器存储权限。';return}
 requested.clear();region=next;$('#autoDP').checked=false;showRegion()
}
$('#setRegion').onclick=()=>{
 const next=parseRegion($('#dpRegion').value);
 if(!next){$('#dpRegionInfo').textContent='请输入有效编号或 www.dianping.com 的城市搜索网址。';return}
 changeRegion(next)
};
$('#defaultRegion').onclick=()=>changeRegion(defaultRegion);
$('#noRegion').onclick=()=>changeRegion('');
function stripCity(value){
 const prefix=city.city.replace(/市$/,'');
 return prefix&&value.startsWith(prefix)?value.slice(prefix.length).replace(/^市/,''):value
}
const baseName=n=>n.replace(/[（(][^（）()]{1,60}[）)]$/u,'').split(' · ')[0].trim();
function autoKnown(r){
 if(r.chain==='no')return '';
 const key=norm(baseName(r.name));

 return lookupData.find(x=>x.record===r.id&&norm(x.brand)===key&&x.linked)?.brand||''
}
function validateLookups(raw){
 if(!raw)return [];
 if(!Array.isArray(raw)||raw.length>5000)throw Error();
 return raw.map(t=>{
  if(!t||typeof t.name!=='string'||!t.name||t.name.length>140||typeof t.brand!=='string'||!t.brand||t.brand.length>100||typeof t.record!=='string'||!/^r[a-f0-9-]{36}$/.test(t.record)||typeof t.sid!=='string'||!/^\w{6,40}$/.test(t.sid)||typeof t.cat!=='string'||t.cat.length>30||typeof t.hint!=='string'||t.hint.length>150||!(t.x===null&&t.y===null||bounds(t)))throw Error();
  return {record:t.record,name:t.name,sid:t.sid,brand:t.brand,cat:t.cat,hint:t.hint,x:t.x,y:t.y,linked:!!t.linked}
 })
}
function initLookup(){
 defaultRegion=parseRegion(city.dpCity??(city.id==='shanghai'?'1':''));
 region=defaultRegion;
 if(readOnly)return;
 try{region=parseRegion(localStorage.getItem(regionKey())??defaultRegion)}catch{}
 try{lookupData=validateLookups(JSON.parse(localStorage.getItem(lookupStore())||'[]'));$('#autoDP').checked=localStorage.getItem(scope()+'-autoDP')==='1'}catch{}
 showRegion();
 $('#autoDP').onchange=()=>{try{localStorage.setItem(scope()+'-autoDP',$('#autoDP').checked?'1':'0')}catch{}};
 document.dispatchEvent(new Event('food-check'))
}
function updateBridge(){
 $('#dpState').textContent=bridge?'已连接桌面助手。开启后仅用店名在点评查找分店。':'离线品牌照常自动匹配。安装桌面查询助手后可开启自动搜索，也可以在店铺详情手动查询。';
 $('#autoDP').disabled=!bridge||!region
}
function installLookups(){
 foods=foods.filter(r=>!r.imported);
 for(const [k,list] of brandIndex)brandIndex.set(k,list.filter(v=>!v.imported));
 for(const [k,v] of byId)if(v.imported)byId.delete(k);
 const seen=new Set();
 for(const t of lookupData){
  if(!t.linked||t.x===null||seen.has(t.sid)||!records.some(r=>r.id===t.record))continue;
  seen.add(t.sid);const key=norm(t.brand),group=brandIndex.get(key)||[];
  if(group.some(r=>r.shopId===t.sid||dist(r,t)<100))continue;
  const r={x:t.x,y:t.y,name:t.name,cat:t.cat,addr:t.hint,area:'',brand:t.brand,shopId:t.sid,evidence:'点评 · 地图约位',chain:'yes',extras:[],id:'dp'+t.sid,approx:true,imported:true,publicPoint:true};
  r.search=searchText(r);foods.push(r);byId.set(r.id,r);group.push(r);brandIndex.set(key,group)
 }
}
function mergeLookups(rows){
 if(readOnly||!rows.length)return;
 const map=new Map(lookupData.map(r=>[r.record+'|'+r.sid,r]));
 for(const r of validateLookups(rows))if(records.some(v=>v.id===r.record)){const k=r.record+'|'+r.sid;map.set(k,r)}
 lookupData=[...map.values()];saveLookups()
}
function saveLookups(){
 try{localStorage.setItem(lookupStore(),JSON.stringify(lookupData))}catch{tell('分店暂存中，请导出备份')}
 installLookups();types();clearFocus();refresh(false)
}
function addSharedBranches(subset,data){
 for(const t of lookupData){
  if(!t.linked||t.x===null||!data.some(r=>r.brand===t.brand)||!foods.some(r=>r.imported&&r.shopId===t.sid))continue;
  let g=subset.find(v=>v.name===t.brand);
  if(!g){g={name:t.brand,aliases:[t.brand],cat:t.cat,rows:[],note:'分店按商场或手选位置估算。'};subset.push(g)}
  if(!g.rows.some(v=>v[7]===t.sid))g.rows.push([t.x,t.y,'',t.name.replace(t.brand,'').replace(/^[（( ]|[）)]$/g,''),t.hint,1,'',t.sid])
 }
}
function resolveShop(name,addr){
 const label=stripCity(name.match(/[（(]([^（）()]+)[）)]$/)?.[1]?.replace(/分?店$/,'')||'');
 const key=norm(label),address=norm(addr),points=[];
 if(key.length<3&&!address)return;
 for(const [x,y,n,a] of (city.places?.length?city.places:labels.filter(t=>t.k==='p').map(t=>[t.x,t.y,t.n,'']))){
  const shop=norm(stripCity(n));
  if((shop===key&&key.length>=3&&!/(路|街|区|镇|站|村|商圈)$/.test(key))||
    (address&&a&&a.length>=5&&address.includes(norm(a))&&/号$/.test(a))||
    (address&&shop.length>=4&&address.includes(shop)&&/(广场|购物中心|百货|商城|商场|大厦|商厦|印象城)$/.test(shop)))points.push({x,y,hint:a&&address.includes(norm(a))?a:n})
 }
 if(points.length&&points.every(p=>dist(p,points[0])<160))return points[0]
}
function receiveMatches(r,rows){
 const brand=r.brand||baseName(r.name),group=brandIndex.get(norm(brand))||[];
 let found=[],unique=new Set();
 for(const row of rows.slice(0,30)){
  if(typeof row.name!=='string'||row.name.length>140||!/^\w{6,40}$/.test(row.sid)||row.closed||unique.has(row.sid))continue;
  if(norm(baseName(row.name))!==norm(brand)||!/[（(].+[）)]$/.test(row.name))continue;
  unique.add(row.sid);
  if(group.some(v=>v.shopId===row.sid||norm(v.name)===norm(row.name))||lookupData.some(t=>t.sid===row.sid&&t.record===r.id))continue;
  const point=resolveShop(row.name,String(row.addr||''));if(point&&dist(point,r)<135||norm(row.name)===norm(r.name))continue;
  found.push({record:r.id,brand,cat:r.cat,name:row.name,sid:row.sid,x:point?.x??null,y:point?.y??null,hint:point?.hint||String(row.addr||'').slice(0,120),linked:!!point})
 }
 if(unique.size<2&&!group.length&&!r.brand)found=found.map(t=>({...t,x:null,y:null,linked:false}));
 mergeLookups(found);const n=found.filter(t=>t.linked).length;
 lookupMessage='匹配 '+unique.size+' 个同名分店结果，新增 '+n+' 个约位，'+(found.length-n)+' 个待确认。仅核对当前可见结果。';
 tell(lookupMessage);if($('#branchInbox').open)showQueue()
}
document.addEventListener('food-ready',()=>{bridge=true;updateBridge()});
document.addEventListener('food-result',e=>{
 try{const m=JSON.parse(e.detail);const req=requested.get(m.token);if(!req)return;requested.delete(m.token);
 const r=records.find(v=>v.id===req.id&&v.name===req.name&&v.chain!=='no');if(!r)return;
 if(!Array.isArray(m.rows)){lookupMessage='未能读取点评结果。请在点评页面登录或完成验证，再点查找。';tell(lookupMessage);if($('#branchInbox').open)showQueue();return}
 receiveMatches(classify(r),m.rows)
 }catch{tell('点评结果格式有变，请手动核对')}
});
function requestSearch(r){
 if(!bridge||readOnly||!region)return;
 const token=crypto.randomUUID(),name=r.brand||baseName(r.name);
 requested.set(token,{id:r.id,name:r.name});lookupMessage='正在点评查询「'+name+'」，仅发送店名。';
 document.dispatchEvent(new CustomEvent('food-query',{detail:JSON.stringify({token,name,region})}));
 setTimeout(()=>{if(requested.delete(token)){lookupMessage='查询超时，可在门店详情重新查找。';tell(lookupMessage);if($('#branchInbox').open)showQueue()}},95000)
}
function afterAdd(r){
 if(r.chain!=='no'&&bridge&&$('#autoDP').checked)requestSearch(classify(r))
}
function openLookup(r){
 lookupRecord=r;lookupMessage='';$('#detail').close();clearFocus();if(bridge)requestSearch(r);showQueue()
}
function showQueue(){
 const ui=$('#pendingPlaces');ui.replaceChildren();$('#branchStatus').textContent=lookupMessage||'同名店可能属于不同品牌。可手动选点或移除，已有食记不会改变。';
 if(lookupRecord){
  const r=lookupRecord,a=el('a','在大众点评查看「'+(r.brand||baseName(r.name))+'」 ↗','moreBrand');
  a.href=dpSearch(r.brand||baseName(r.name));a.target='_blank';a.rel='noreferrer noopener';ui.append(a);
  if(!region){a.remove();ui.append(el('p','可在「备份与恢复 → 大众点评」设置查询地区，或手动粘贴分店。'))}
  if(bridge&&region)ui.append(btn('重新查找',()=>{requestSearch(r);showQueue()},'link'));
  const box=el('textarea');box.placeholder='也可以粘贴点评搜索列表，每行一个“品牌（分店名）”';const action=btn('识别粘贴的分店',()=>{
   const rows=box.value.split(/\n/).map(s=>s.trim()).filter(s=>s&&norm(baseName(s))===norm(r.brand||baseName(r.name))&&/[（(].+[）)]$/.test(s)).map(s=>({name:s,sid:'local'+Array.from(s).reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261).toString(36)}));
   receiveMatches(r,rows)
  },'link');ui.append(box,action)
 }
 for(const t of lookupData.filter(t=>!lookupRecord||t.record===lookupRecord.id)){
  const card=el('div',null,'pendingShop');card.append(el('b',t.name),el('p',t.linked?'已标注 · '+t.hint:'待确认 · '+(t.hint||'请核对地址')));
  const a=el('a','核对门店 ↗','link');a.target='_blank';a.rel='noreferrer noopener';a.href=t.sid.startsWith('local')?dpSearch(t.name):'https://www.dianping.com/shop/'+t.sid;if(!t.sid.startsWith('local')||region)card.append(a);
  card.append(btn(t.linked?'修正位置':'地图选点',()=>{$('#branchInbox').close();manualItem=t;aimStart();if(t.x!==null)fly(t,.6)},'link'),btn('移除',()=>{lookupData=lookupData.filter(v=>v!==t);saveLookups();showQueue()},'danger'));ui.append(card)
 }
 if(!$('#branchInbox').open)$('#branchInbox').showModal()
}
function saveManual(t,p){
 if(records.some(v=>v.id===t.record&&dist(v,p)<25)){tell('此处已有原店记录，请选择其他分店');showQueue();return}
 Object.assign(t,{x:p.x,y:p.y,hint:'手动标注',linked:true});saveLookups();showQueue()
}
$('#branchInbox .close').onclick=()=>$('#branchInbox').close();
$('#branchQueue').onclick=()=>{lookupRecord=null;lookupMessage='';showQueue()};
