// The pristine file is captured before any personal fields are rendered.
const shared=JSON.parse($('#sharedData').textContent),readOnly=Array.isArray(shared),gift=readOnly?shared:shared?.entries,copyID=readOnly||!shared?'':shared.copyID;
if(shared)$('#sharedData').textContent='null';
const scope=()=>'city-atlas-'+city.id+(copyID?'-copy-'+copyID:'');
const pristine=readOnly?'':'<!DOCTYPE html>'+document.documentElement.outerHTML;
let city,origin=null,brandIndex=new Map(),byId=new Map(),nearby=[],ownMatches=[],centerName='';
const cuisineGroups={
 '饮品与地区风味':['咖啡','中东菜'],
 '中国菜系':'本帮菜 川菜 粤菜 苏菜 浙菜 鲁菜 闽菜 湘菜 徽菜 京菜 天津菜 东北菜 西北菜 新疆菜 云南菜 贵州菜 湖北菜 河南菜 山西菜 陕西菜 江西菜 广西菜 海南菜 内蒙古菜 西藏菜 客家菜 潮汕菜 淮扬菜 宁波菜 港式茶餐厅 台湾菜 澳门菜'.split(' '),
 '东亚与东南亚':'日本料理 韩国料理 泰国菜 越南菜 新加坡菜 马来西亚菜 印度尼西亚菜 菲律宾菜 柬埔寨菜 缅甸菜 老挝菜'.split(' '),
 '南亚、中东与非洲':'印度菜 巴基斯坦菜 尼泊尔菜 斯里兰卡菜 土耳其菜 黎巴嫩菜 伊朗菜 阿拉伯菜 以色列菜 埃及菜 摩洛哥菜 埃塞俄比亚菜 南非菜'.split(' '),
 '欧洲菜系':'法国菜 意大利菜 西班牙菜 德国菜 英国菜 俄罗斯菜 希腊菜 葡萄牙菜 瑞士菜 比利时菜 奥地利菜 匈牙利菜 波兰菜 乌克兰菜 荷兰菜 北欧菜 格鲁吉亚菜'.split(' '),
 '美洲与大洋洲':'美国菜 加拿大菜 墨西哥菜 巴西菜 阿根廷菜 秘鲁菜 古巴菜 澳大利亚菜 新西兰菜'.split(' '),
 '特色餐饮':'素食 清真 早午餐 海鲜 寿司 拉面 披萨 汉堡 牛排 烧烤 火锅 融合菜'.split(' ')
};
const cuisines={shanghainese:'本帮菜',shanghai:'本帮菜',sichuan:'川菜',szechuan:'川菜',cantonese:'粤菜',hunan:'湘菜',jiangsu:'苏菜',zhejiang:'浙菜',fujian:'闽菜',shandong:'鲁菜',anhui:'徽菜',beijing:'京菜',yunnan:'云南菜',xinjiang:'新疆菜',taiwanese:'台湾菜',japanese:'日本料理',sushi:'寿司',ramen:'拉面',korean:'韩国料理',thai:'泰国菜',vietnamese:'越南菜',indian:'印度菜',indonesian:'印度尼西亚菜',malaysian:'马来西亚菜',singaporean:'新加坡菜',filipino:'菲律宾菜',turkish:'土耳其菜',lebanese:'黎巴嫩菜',greek:'希腊菜',french:'法国菜',italian:'意大利菜',german:'德国菜',portuguese:'葡萄牙菜',spanish:'西班牙菜',british:'英国菜',russian:'俄罗斯菜',american:'美国菜',mexican:'墨西哥菜',brazilian:'巴西菜',peruvian:'秘鲁菜',argentinian:'阿根廷菜',australian:'澳大利亚菜',pizza:'披萨',burger:'汉堡',steak_house:'牛排',barbecue:'烧烤',hotpot:'火锅',hot_pot:'火锅',seafood:'海鲜',vegetarian:'素食',fusion:'融合菜'};
const catList=Object.values(cuisineGroups).flat();
function parentCat(v){
 if(v==='咖啡')return '咖啡茶饮';
 for(const [g,vs] of Object.entries(cuisineGroups))if(vs.includes(v)){
  if(g==='中国菜系')return '中餐';
  if(['日本料理','韩国料理','寿司','拉面'].includes(v))return '日韩料理';
  if(g==='欧洲菜系'||['美国菜','澳大利亚菜','牛排','披萨'].includes(v))return '西餐';
  if(['火锅','烧烤'].includes(v))return '火锅烧烤';
  return '其他风味'
 }
 return v;
}
function types(){
 const groups={'常用类型':Object.keys(styles),...cuisineGroups};
 const other=[...new Set(records.map(q=>q.cat).filter(c=>!Object.hasOwn(styles,c)&&!catList.includes(c)))];
 if(other.length)groups['自定义']=other;
 for(const node of [$('#category'),$('#preset')]){
  const value=node.value;node.replaceChildren(new Option(node.id==='category'?'全部类型':'自填类型',''));
  for(const [label,items] of Object.entries(groups)){let g=el('optgroup');g.label=label;for(const n of items)g.append(new Option(n,n));node.append(g)}
  node.value=value;if(node.selectedIndex<0)node.selectedIndex=0;
 }
 $('#types').replaceChildren(...Object.values(groups).flat().map(x=>new Option(x,x)));
 const areas=[...new Set(foods.map(r=>r.area).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh'));
 options($('#area'),'全'+city.city,areas);$('#area').disabled=!areas.length;
 const brands=new Set([...foods,...records].map(r=>r.brand).filter(Boolean));$('#brands').replaceChildren(...Array.from(brands).sort().map(b=>new Option(b,b)))
}
const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[\s\-’'·]/g,'');
const knownBrand=n=>Object.hasOwn(city.aliases,norm(n))?city.aliases[norm(n)]:'';
function inferred(r){
 const pub=byId.get(r.poi);
 if(pub&&dist(pub,r)<150&&pub.brand&&(pub.name===r.name||pub.approx))return pub.brand;
 return knownBrand(r.name.replace(/[（(][^()（）]{1,50}[)）]$/u,'').trim());
}
function classify(r){
 if(r.chain==='yes'&&r.brand)return {...r,brand:knownBrand(r.brand)||r.brand,evidence:'手动标记'};
 if(r.chain==='no'||r.chain==='unknown'&&!autoKnown(r))return {...r,brand:'',evidence:r.chain==='no'?'独立':''};
 const brand=autoKnown(r)||inferred(r);
 return {...r,brand,evidence:brand?'自动识别':'',chain:brand?'yes':'unknown'};
}
function setBrand(){
 const v=field('chain').value,auto=inferred({...draft,name:field('name').value});
 $('#brandBox').hidden=v!=='yes';field('brand').required=v==='yes';
 if(v==='yes'&&!field('brand').value)field('brand').value=auto;
 $('#brandTip').textContent=v==='yes'?'同品牌的分店会一起参与距离搜索。':v==='auto'?(auto?'自动识别为连锁 · '+auto:'暂无品牌依据，将标为待确认。'):'';
}
field('chain').oninput=field('name').oninput=setBrand;
$('#preset').onchange=()=>{field('cat').value=$('#preset').value;if(!field('cat').value)field('cat').focus()};
field('cat').oninput=()=>{$('#preset').value=field('cat').value};
function setupCatalog(shops){
 addGuide(shops);
 foods=shops.map(([x,y,name,cat,addr,area,brand='',evidence='',kind='',approx=false,status='',shopId=''],i)=>{

  const extras=kind.split(/[;,]/).map(t=>cuisines[t.trim()]).filter(t=>typeof t==='string');
  const r={x,y,name,cat,addr,area,brand,evidence,extras,approx,status,shopId,chain:brand?'yes':evidence==='独立'?'no':'unknown',id:'poi'+i,publicPoint:true};
  r.search=searchText(r);byId.set(r.id,r);
  if(brand){const key=norm(brand);if(!brandIndex.has(key))brandIndex.set(key,[]);brandIndex.get(key).push(r)}
  return r
 })
}
function distance(p,q=origin||center){
 const d=Math.PI/180,lat1=(city.lat-p.y/city.my)*d,lat2=(city.lat-q.y/city.my)*d;
 const h=Math.sin((lat1-lat2)/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin((p.x-q.x)*d/city.mx/2)**2;
 return 12742000*Math.asin(Math.min(1,Math.sqrt(h)));
}
const radius=()=>$('#radius').value==='custom'?clamp(Number($('#km').value)||.1,.1,200)*1000:Number($('#radius').value)||Infinity;
function anchorAt(p,label='固定点'){
 stopGps();
 origin={x:p.x,y:p.y,label,...gpsMeta(p)};$('#anchor').textContent='◎ '+label+' · 重设为图心';$('#release').hidden=false;
}
$('#anchor').onclick=()=>{anchorAt(center,centerName||'固定点');refresh(true)};
$('#release').onclick=()=>{stopGps();origin=null;$('#radius').value='';$('#anchor').textContent='◎ 以图心为起点';$('#release').hidden=true;refresh(false)};
$('#radius').oninput=()=>{if(origin?.gps&&!$('#radius').value){$('#release').click();return}if(!origin&&$('#radius').value)anchorAt(center,centerName||'固定点');if($('#radius').value)$('#sort').value='near';refresh(true)};
$('#km').oninput=$('#chain').oninput=$('#includeOld').onchange=$('#expand').onchange=()=>refresh(true);
function locateCenter(p,z){
 stopGps();
 if(aiming){fly(p,z);syncAim();return}if(origin||$('#radius').value)anchorAt(p,p.name);
 fly(p,z);if(Number.isFinite(radius()))refresh(true);centerName=p.name;if(point){point={x:p.x,y:p.y};updatePick()}else tell('已定位到'+p.name+'附近')
}
function radiusMark(){
 if(aiming){paintAim();return}if(!origin||point)return;
 let x=sx(origin.x),y=sy(origin.y),r=radius()*zoom;
 ctx.save();ctx.lineWidth=1.6;ctx.strokeStyle='#226d65aa';ctx.fillStyle='#337e7210';
 if(Number.isFinite(r)){ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke()}
 if(origin.gps){ctx.setLineDash([]);ctx.fillStyle='#1976ff22';ctx.beginPath();ctx.arc(x,y,Math.max(13,origin.accuracy*zoom),0,2*Math.PI);ctx.fill();ctx.restore();return}
 ctx.setLineDash([]);ctx.fillStyle='#23786c';ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,7,0,2*Math.PI);ctx.fill();ctx.stroke();ctx.restore()
}
function samePlace(a,b){return matchedAddress(a,b)||matchedAddress(b,a)|| a.poi===b.id&&dist(a,b)<100||a.id===b.id||norm(a.brand)===norm(b.brand)&&dist(a,b)<25}
function otherBranches(r,body){
 if(!r.brand)return;
 let g=guide.find(v=>v.name===r.brand);
 if(g){body.append(el('p',g.note));for(let [x,y,a,t,addr] of g.rows)if(!x&&!y)body.append(el('p',a+' · '+addr+'（仅地址）'))}
 const {saved,extra}=brandCases(r.brand);let all=saved.concat(extra);
 let alternatives=all.filter(q=>!samePlace(r,q)).sort((a,b)=>distance(a)-distance(b));
 body.append(el('p','连锁 · '+r.brand+' ｜ '+r.evidence));
 body.append(brandLink(r.brand));
 if(!alternatives.length){body.append(el('p','离线地图暂未收录其他分店。'));return}
 body.append(el('h3','同品牌其他门店 · '+alternatives.length),el('p','按距'+(origin?'固定起点':'当前图心')+'的直线距离排序，含范围外门店。其他分店的菜单、人均和服务可能不同。'));
 let box=el('div',null,'branchList');body.append(box);
 for(const item of alternatives){
  let d=distance(item),a=btn([item.status?'【'+item.status+'】':'',item.name,item.area,item.addr].filter(Boolean).join(' · '),()=>{$('#detail').close();openRecord(item)},'branchChoice');
  a.append(el('small',(item.approx?'约 ':'')+mAway(d)+(d>radius()?' · 范围外':'')));box.append(a)
 }
}
