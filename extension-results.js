(async()=>{
 if(!await chrome.runtime.sendMessage({type:'check'}))return;
 let wait=0;
 const run=()=>{
  const rows=[];
  for(const title of document.querySelectorAll('a h4')){
   const a=title.closest('a'),li=title.closest('li');
   if(!li||!title.getClientRects().length||new URL(a.href).origin!==location.origin)continue;
   const sid=new URL(a.href).pathname.match(/^\/shop\/(\w{6,40})$/)?.[1];
   if(sid)rows.push({sid,name:title.innerText.trim(),closed:/暂停营业|歇业关闭|尚未营业/.test(li.innerText)})
  }
  if(rows.length||/共为您找到\s*0个/.test(document.body.innerText))chrome.runtime.sendMessage({type:'result',rows});
  else if(++wait<75)setTimeout(run,1000)
 };run()
})().catch(()=>{});
