$('#chooseAll').onclick=()=>{for(const c of $$('#shareList input'))c.checked=true;countShare()};
const chosen=()=>$$('#shareList input:checked');
function countShare(){$('#shareCount').textContent='已选 '+chosen().length+' 家';$('#downloadShare').disabled=!chosen().length}
$('#share').onclick=()=>{
 if(!records.length){tell('先保存一家店，再来分享食记');return}
 const box=$('#shareList');box.replaceChildren();
 for(const r of [...records].sort((a,b)=>b.updated-a.updated)){
  const label=el('label'),cb=el('input');cb.type='checkbox';cb.value=r.id;cb.onchange=countShare;
  label.append(cb,el('span',r.name),el('small',r.addr||r.cat));box.append(label)
 }
 for(const n of $$('.checks input'))n.checked=false;
 $('#useFiltered').disabled=mode!=='mine'||!ownMatches.length;countShare();$('#sharing').showModal()
};
$('#sharing .close').onclick=()=>$('#sharing').close();
$('#uncheck').onclick=()=>{for(const c of chosen())c.checked=false;countShare()};
$('#useFiltered').onclick=()=>{const ids=new Set(ownMatches.map(r=>r.id));for(const c of $$('#shareList input'))c.checked=ids.has(c.value);countShare()};
$('#downloadShare').onclick=()=>{
 const ids=new Set(chosen().map(c=>c.value));if(!ids.size||readOnly)return;
 const data=records.filter(r=>ids.has(r.id)).map((row,i)=>{
  const r=classify(row);
  const out={id:'gift'+i,x:r.x,y:r.y,name:r.name,cat:r.cat,brand:r.brand||'',chain:r.chain,price:r.price,score:r.score,dish:r.dish||'',updated:i};
  if($('#withNote').checked)out.note=r.note;
  if($('#withPhoto').checked)out.photo=r.photo;
  if($('#withAddr').checked)out.addr=r.addr;
  return out
 });
 const marker='<script id="sharedData" type="application/json">null<'+ '/script>';
 const editable=$('#editableShare').checked;
 const payload=editable?{copyID:crypto.randomUUID(),entries:data.map((r,i)=>({...r,id:'r'+crypto.randomUUID(),state:'想去',updated:Date.now()-i}))}:data;
 const safe=JSON.stringify(payload).replace(/</g,'\\u003c');
 if(!pristine.includes(marker))return tell('分享模板无法载入，请重新打开原版文件');
 const subset=structuredClone(guide.filter(g=>data.some(r=>r.brand===g.name)));addSharedBranches(subset,data);
 const html=pristine.replace(/(<script id="localGuide" type="application\/json">)[^<]*/,(_,start)=>start+JSON.stringify(subset).replace(/</g,'\\u003c')).replace(marker,()=>marker.replace('>null<',()=> '>'+safe+'<'));
 const link=el('a');link.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
 link.download=city.title+'-分享-'+ids.size+'家.atlas.html';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 $('#sharing').close();tell(editable?'已生成独立可编辑副本':'已生成只读文件')
};
function setupReader(){
 document.body.classList.add('readonly');
 $('#storage').textContent='朋友分享 · 只读';$('#mine').firstChild.textContent='分享的店 ';
 $('#share').hidden=$('#backup').hidden=$('#add').hidden=$('#states').hidden=true;
 $('#sort').options[0].textContent='默认顺序';$('.logo small').textContent='SHARED FOOD MAP';
 document.title=city.title+' · 朋友分享';
}
