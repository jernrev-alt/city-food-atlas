const guide=JSON.parse($('#localGuide').textContent);
function addGuide(shops){
 for(const pass of [0,1])for(const g of guide){
  for(const n of g.aliases)city.aliases[norm(n)]=g.name;
  for(const [x,y,area,title,address,phase=0,status='',shopId=''] of g.rows){
   if(phase!==pass)continue;
   if(!x&&!y)continue;
   const existing=shops.find(q=>q[0]===x&&q[1]===y);
   const v=[x,y,g.name+' · '+title,g.cat,address,area,g.name,shopId?'大众点评':'公开门店资料','',true,status,shopId];
   if(existing&&g.aliases.some(alias=>norm(alias)===norm(existing[2])))existing.splice(0,existing.length,...v);
   else shops.push(v)
  }
 }
}
function brandLink(b){
 const a=el('a','去高德查「'+b+'」更多门店 ↗','moreBrand');
 a.href='https://www.amap.com/search?'+new URLSearchParams({city:city.id==='shanghai'?'310000':city.city,query:b});
 a.rel='noreferrer noopener';a.target='_blank';a.title='联网打开，仅查询城市与品牌名';return a
}
function brandCases(b){
 const saved=records.map(classify).filter(q=>q.brand&&norm(q.brand)===norm(b));
 const extra=(brandIndex.get(norm(b))||[]).filter(r=>!saved.some(v=>samePlace(v,r)));
 return {saved,extra}
}
$('#brandsView .close').onclick=()=>$('#brandsView').close();
$('#chainList').onclick=()=>{
 const brands=[...new Set(records.map(classify).map(r=>r.brand).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh'));
 const box=$('#groups');box.replaceChildren();
 $('#brandsView h2').textContent=readOnly?'分享的连锁品牌':'我的连锁品牌';
 box.append(el('p',brands.length+' 个品牌 · 按直线距离展示各店。展开查看全部已收录分店，不受当前搜索范围限制。'));
 for(const b of brands){
  const {saved,extra}=brandCases(b);let g=guide.find(v=>v.name===b),d=el('details'),sum=el('summary',b);
  sum.append(el('small',saved.length+' 家食记 · '+extra.length+' 处补充'));d.append(sum);
  if(g)d.append(el('p',g.note));if(g?.variation)d.append(el('p','各店出品不同 · '+g.variation,'menuNote'));d.append(brandLink(b));
  const render=()=>{if(!d.open||d.dataset.shown)return;d.dataset.shown=1;
   for(const r of saved.concat(extra).sort((a,b)=>distance(a)-distance(b))){
    const item=btn((r.status?'【'+r.status+'】':'')+(r.publicPoint?'':'★ ')+r.name+(r.addr?' · '+r.addr:''),()=>{$('#brandsView').close();openRecord(r)},'branchChoice');
    item.append(el('small',(r.approx?'约 ':'')+mAway(distance(r))));d.append(item)
   }
   for(let [x,y,a,t,addr] of g?.rows||[])if(!x&&!y)d.append(el('p',a+' · '+addr+'（仅地址）'));
  };
  d.ontoggle=render;box.append(d)
 }
 if(!brands.length)box.append(el('p','暂无已标注的品牌。编辑食记时可以选择连锁并填写品牌。'));
 $('#brandsView').showModal()
};

// Per-place choices stay separate from the public directory and personal reviews.
let pointPrefs=new Map(),pendingPrefs=[];
const prefKey=r=>r.publicPoint?'p:'+JSON.stringify([r.x,r.y,r.name]):'r:'+r.id;
const prefStore=()=>scope()+'-food-point-prefs-v1';
function parsePrefs(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>50000)throw Error();
 return value.map(v=>{
  if(!v||typeof v.key!=='string'||!/^[pr]:/.test(v.key)||v.key.length>700||!['auto','strong','dim','hide'].includes(v.pin)||!['auto','yes','no'].includes(v.menu)||!Number.isSafeInteger(v.updated)||v.updated<=0)throw Error();
  return {key:v.key,pin:v.pin,menu:v.menu,updated:v.updated}
 });
}
function applyPrefs(changes,persist=true){
 if(readOnly||!changes.length)return;
 const next=new Map(pointPrefs);
 for(const v of changes)if(!next.has(v.key)||next.get(v.key).updated<v.updated)next.set(v.key,v);
 if(persist)localStorage.setItem(prefStore(),JSON.stringify([...next.values()]));
 pointPrefs=next
}
function loadPrefs(){
 if(!readOnly)try{applyPrefs(parsePrefs(JSON.parse(localStorage.getItem(prefStore())||'[]')),false)}catch{tell('未能读取地点设置，暂用默认标记')}
}
function markerMode(r){
 const choice=pointPrefs.size&&pointPrefs.get(prefKey(r))?.pin;
 return choice&&choice!=='auto'?choice:(r.sibling||r.publicPoint&&r.approx?'dim':'strong')
}
function menuHint(r){
 const v=pointPrefs.get(prefKey(r))?.menu;
 if(v==='no')return '';
 return guide.find(g=>g.name===r.brand)?.variation||(v==='yes'?'不同分店的供应有差异，推荐菜仅对应这家店。':'')
}
function locationControls(r,body){
 if(r.status)body.append(el('div',r.status+' · '+(r.status==='暂停营业'?'大众点评标记该门店暂停营业。':'本次检索未找到这处旧记录。')+' 默认不参与附近推荐。','menuNote'));
 externalLinks(r,body);
 if(r.shopId&&!r.shopId.startsWith("local")&&/^[a-zA-Z0-9]+$/.test(r.shopId)){
  const a=el('a','大众点评 · 查看这家店 ↗','moreBrand');a.href='https://www.dianping.com/shop/'+r.shopId;a.target='_blank';a.rel='noreferrer noopener';body.append(a);
 }
 const hint=menuHint(r);
 if(hint){const note=el('div',null,'menuNote');note.append(el('b','各店出品不同'),el('div',hint));body.append(note)}
 if(readOnly)return;
 const key=prefKey(r),v=pointPrefs.get(key),panel=el('details',null,'pointPanel'),grid=el('div',null,'pointGrid');
 panel.append(el('summary','地点设置 · '+({strong:'醒目标记',dim:'淡色小点',hide:'地图已隐藏'})[markerMode(r)]));
 function choice(label,id,values,value){
  const node=el('label',label),s=el('select');s.id=id;
  for(const [k,t] of Object.entries(values))s.append(new Option(t,k));s.value=value||'auto';node.append(s);grid.append(node);return s
 }
 const pin=choice('地图标记','pinStyle',{auto:'跟随默认',strong:'醒目标记',dim:'淡色小点',hide:'仅在列表显示'},v?.pin);
 const menu=choice('出品差异','menuStyle',{auto:'跟随品牌',yes:'提示各店出品不同',no:'不显示提示'},v?.menu);
 const msg=el('small','只调整这一处，不影响其他分店。');
 const save=btn('保存设置',()=>{
  try{applyPrefs([{key,pin:pin.value,menu:menu.value,updated:Date.now()}])}catch{msg.textContent='未能保存，请检查浏览器是否允许本机存储。';return}
  clearFocus();selected='';$('#detail').close();refresh(false);tell('已保存这家店的显示设置')
 },'applyPoint');
 panel.append(grid,msg,save);body.append(panel)
}
$('#detail').addEventListener('close',()=>{if(!$('#detail').open){selected='';schedule()}});
function drawDot(x,y,c){
 ctx.save();ctx.translate(x,y);ctx.fillStyle='#fffdf4';ctx.globalAlpha=.92;ctx.beginPath();ctx.arc(0,0,6.6,0,2*Math.PI);ctx.fill();
 ctx.globalAlpha=.68;ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,4.8,0,2*Math.PI);ctx.fill();ctx.restore()
}
function chooseAt(h){
 const group=hit.filter(p=>Math.hypot(h.x-p.x,h.y-p.y)<8);
 if(group.length<2)return openRecord(h.r);
 const box=$('#content'),title=el('div',null,'title'),body=el('div',null,'formbody');
 title.append(el('h2','这里有 '+group.length+' 家店'),btn('×',()=>$('#detail').close(),'close'));
 for(const p of group.reverse())body.append(btn(p.r.name+' · '+(p.r.addr||p.r.cat),()=>{$('#detail').close();openRecord(p.r)},'branchChoice'));
 box.replaceChildren(title,body);$('#detail').showModal()
}

function menuType(r){
 if(!r.brand)return '';
 if(r.publicPoint&&r.name.split(' · ').length>=3)return r.name.split(' · ').pop();
 return r.name.includes('全日厨房')?'全日厨房':''
}
