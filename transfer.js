"use strict";
const transfer=(()=>{
 const dialog=$('#transfer'), action=$('#transfer-action'), input=$('#transfer-key');
 const codeBox=$('#transfer-code'), info=$('#transfer-message'), close=$('#transfer-close');
 const save=$('#transfer-save'),load=$('#transfer-load');
 const api='https://media.kanachi.art/dive/backup.php';
 const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
 const invalid='記録を読み取れませんでした。コードを確認してね。';
 const tooLarge='履歴が多すぎて保存できませんでした。端末の記録はそのままだよ。';
 const offline='サーバーに接続できませんでした。時間をおいてもう一度試してね。';
 const enc=new TextEncoder();
 let page,request=null,pending=null,issued=null;
 const validLook=s=>typeof s==='string'&&/^[0-6]:(?:[0-9]{1,2})?$/.test(s);
 const formatDate=s=>new Date(s*1000).toLocaleString('ja-JP',{year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 function snapshot(){
  refreshRecords();readDiscoveries();
  return {v:1,progress:book.map(r=>({best:r.best,stars:r.stars.slice()})),met:[...met],log:playLog.snapshot()}
 }
 function validate(data){
  if(data?.v!==1||!Array.isArray(data.progress)||data.progress.length!==voyage.length||
    !Array.isArray(data.met)||data.met.length>707||!data.met.every(validLook)||!Array.isArray(data.log))throw invalid;
  const progress=data.progress.map((row,i)=>{
   if(!Number.isSafeInteger(row?.best)||row.best<0||row.best>voyage[i].maxScore+kinds[HAWK].pt||row.best%10||
      !Array.isArray(row.stars)||row.stars.length!==3||!row.stars.every(v=>typeof v==='boolean')||
      (!row.best&&row.stars.some(Boolean))||(row.best&&i&&!data.progress[i-1]?.best))throw invalid;
   return {best:row.best,stars:row.stars}
  });
  const seen=new Set();
  const log=data.log.map(pair=>{
   if(!Array.isArray(pair)||pair.length!==2)throw invalid;
   const [id,e]=pair;
   if(typeof id!=='string'||!/^\d{1,16}-\d{1,10}$/.test(id)||seen.has(id)||!playLog.validEntry(e)||
      !id.startsWith(e.time+'-')||e.score>progress[e.stage-1].best)throw invalid;
   seen.add(id);
   const {stage,time,score,stars,count,guest,discovered,newStars,best,most,firstCount}=e;
   return [id,{stage,time,score,stars,count,guest,discovered,newStars,best,most,firstCount}]
  });
  return {v:1,progress,met:[...new Set(data.met)],log}
 }
 function merge(data){
  const current=snapshot();
  const progress=current.progress.map((r,i)=>({
    best:Math.max(r.best,data.progress[i].best),
    stars:r.stars.map((ok,j)=>ok||data.progress[i].stars[j])
  }));
  const known=[...new Set([...current.met,...data.met])];
  const additions=[],undo=[];
  try{
   const write=(key,value)=>{
    const before=localStorage.getItem(key);
    if(before===value)return;
    localStorage.setItem(key,value);undo.push([key,before,value])
   };
   for(const [id,e] of data.log){
    const key=playLog.prefix+id;
    if(localStorage.getItem(key)!==null)continue;
    const value=JSON.stringify(e);
    write(key,value);additions.push([key,value])
   }
   write(metKey,JSON.stringify(known));
   write(saveKey,JSON.stringify(progress))
  }catch{
   for(const [key,before,value] of undo.reverse()){
    try{
     if(localStorage.getItem(key)!==value)continue;
     if(before===null)localStorage.removeItem(key);else localStorage.setItem(key,before)
    }catch{}
   }
   throw 'この端末に保存できませんでした。空き容量やブラウザの設定を確認してね。'
  }
  for(const [key,value] of additions)playLog.read(key,value);
  playLog.trimRecent();
  readDiscoveries();refreshRecords();
  if(mode==='map')refreshBoard();
  if(mode==='play'){updateMissionButton();if(panel.open)showMissions(null)}
 }
 // Independent derivations keep the code and the decryption key out of requests.
 async function keysFor(code){
  const derive=purpose=>crypto.subtle.digest('SHA-256',enc.encode('micchiDive:transfer:1:'+purpose+':'+code));
  const key=await crypto.subtle.importKey('raw',await derive('encryption'),'AES-GCM',false,['encrypt','decrypt']);
  const token=Array.from(new Uint8Array(await derive('lookup')),b=>b.toString(16).padStart(2,'0')).join('');
  return {key,token}
 }
 async function send(body,signal){
  const json=JSON.stringify(body);
  if(json.length>524288)throw tooLarge;
  const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:json,
    signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
  if(res.status===429)throw '利用が集中しています。10分ほど待ってからもう一度試してね。';
  if(res.status===413)throw tooLarge;
  const obj=await res.json();
  if(res.status===404&&obj.error==='not_found')throw 'コードが見つかりません。入力内容と有効期限を確認してね。';
  if(!res.ok||!Number.isSafeInteger(obj.created)||!Number.isSafeInteger(obj.expires))throw offline;
  return obj
 }
 async function upload(data,signal){
  const code=Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>alphabet[b&31]).join('');
  const {token,key}=await keysFor(code),iv=crypto.getRandomValues(new Uint8Array(12));
  // Pack the repeated field names out of the history for long-running saves.
  const log=data.log.map(([id,e])=>[id,e.stage,e.score,e.stars,e.count,e.guest,!!e.discovered,e.newStars,e.best,e.most,e.firstCount]);
  const plain=enc.encode(JSON.stringify({...data,log}));
  if(plain.length>393216)throw tooLarge;
  const cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain));
  let bytes=String.fromCharCode(...iv);
  for(let j=0;j<cipher.length;j+=8192)bytes+=String.fromCharCode(...cipher.subarray(j,j+8192));
  const {created,expires}=await send({action:'save',token,data:btoa(bytes)},signal);
  return {code:code.match(/.{4}/g).join('-'),created,expires,data}
 }
 async function download(code,signal){
  const {token,key}=await keysFor(code);
  const {created,data}=await send({action:'load',token},signal);
  try{
   if(typeof data!=='string'||data.length>524288)throw invalid;
   const blob=Uint8Array.from(atob(data),s=>s.charCodeAt(0));
   const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:blob.slice(0,12)},key,blob.slice(12));
   const saved=JSON.parse(new TextDecoder().decode(plain));
   saved.log=saved.log.map(([id,stage,score,stars,count,guest,discovered,newStars,best,most,firstCount])=>
    [id,{stage,time:Number(id.split('-')[0]),score,stars,count,guest,discovered,newStars,best,most,firstCount}]);
   return {data:validate(saved),created}
  }catch{throw invalid}
 }
 function message(text,error=false){info.textContent=text;info.classList.toggle('error',error)}
 function stats(data,label){
  const rows=data.progress;
  $('#transfer-caption').textContent=label;
  $('#transfer-points').textContent=rows.reduce((s,r)=>s+r.best,0).toLocaleString('ja-JP')+' pt';
  $('#transfer-stars').textContent=rows.reduce((s,r)=>s+r.stars.filter(Boolean).length,0)+' / 30';
  $('#transfer-more').textContent=rows.filter(x=>x.best).length+' / 10 ステージクリア　履歴 '+data.log.length+'件'
 }
 function render(next){
  page=next;message('');dialog.scrollTop=0;
  const saving=page==='save'||page==='issued';
  save.setAttribute('aria-pressed',String(saving));load.setAttribute('aria-pressed',String(!saving));
  $('#transfer-input').hidden=page!=='load';
  $('#transfer-issued').hidden=page!=='issued';
  $('#transfer-stats').hidden=page==='load';
  action.hidden=page==='done';action.disabled=false;
  close.textContent=page==='preview'?'入力に戻る':page==='done'?'とじる':'もどる';
  const note=$('#transfer-note');
  $('#transfer-policy').hidden=page!=='save'&&page!=='load';
  if(page==='save'){
   const data=snapshot();stats(data,'この端末の記録');
   note.textContent='サーバー保存は任意です。コード発行時に、スコア・星・出会った仲間・日時や羽数を含む履歴を端末で暗号化して送信します。保存した記録は365日間復元できます。';
   action.textContent='保存してコードを発行';
   if(!data.progress[0].best&&!data.met.length&&!data.log.length){
    action.disabled=true;message('仲間に出会うと保存できるよ。')
   }
  }else if(page==='issued'){
   stats(issued.data,'保存しました');
   codeBox.value=issued.code;
   $('#transfer-until').textContent='有効期限　'+formatDate(issued.expires);
   note.textContent='コードがあれば誰でも復元できます。人には教えず、端末の外にも控えてね。更新後は再保存してね。';
   action.textContent='コードをコピー'
  }else if(page==='load'){
   note.textContent='コードを入力してね。ハイフンは省略できます。確認時はコードから作った照合用の値を送信します。確認だけでは記録は変わりません。';
   action.textContent='記録を確認する'
  }else if(page==='preview'){
   stats(pending.data,formatDate(pending.created)+' の記録');
   note.textContent='この端末の記録と合わせます。各ステージの高いスコアを残し、星や仲間、履歴をまとめます。';
   action.textContent='この記録を復元する'
  }else{
   stats(snapshot(),'復元しました');note.textContent='この端末に記録を保存しました。'
  }
 }
 function back(){
  if(page==='preview'){pending=null;render('load');return}
  dialog.close()
 }
 const cancel=()=>{request?.abort();request=null;pending=issued=null;input.value=codeBox.value=''};
 dialog.addEventListener('close',cancel);
 dialog.oncancel=e=>{e.preventDefault();back()};
 close.onclick=back;
 save.onclick=()=>{if(page==='issued')return;pending=null;input.value='';render('save')};
 load.onclick=()=>{if(page==='load'){input.focus();return}pending=issued=null;codeBox.value='';render('load');input.focus()};
 codeBox.onclick=()=>codeBox.select();
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();action.click()}};
 action.onclick=async()=>{
  if(request)return;
  if(page==='issued'){
   try{await navigator.clipboard.writeText(codeBox.value);message('コピーしました。メモなどに保存してね。')}
   catch{codeBox.select();message('選択したコードをコピーしてね。')}
   return
  }
  if(page==='preview'){
   try{merge(pending.data);pending=null;input.value='';render('done');close.focus()}
   catch(e){message(typeof e==='string'?e:'復元できませんでした。',true)}
   return
  }
  if(!['save','load'].includes(page))return;
  if(location.origin!=='https://dive.kanachi.art'){
   message('サーバーへの保存と復元は公開版（dive.kanachi.art）で利用できます。',true);return
  }
  const code=input.value.normalize('NFKC').toUpperCase().replace(/[\s-]/g,'');
  if(page==='load'&&(code.length!==24||[...code].some(v=>!alphabet.includes(v)))){
   message('コードは英数字24文字です。もう一度確認してね。',true);return
  }
  const job=request=new AbortController(),timer=setTimeout(()=>job.abort(),15000);
  action.disabled=save.disabled=load.disabled=input.disabled=true;
  message(page==='save'?'保存しています…':'記録を確認しています…');
  try{
   if(page==='save'){
    const result=await upload(validate(snapshot()),job.signal);
    if(request!==job||!dialog.open)return;
    issued=result;render('issued')
   }else{
    const result=await download(code,job.signal);
    if(request!==job||!dialog.open)return;
    pending=result;render('preview')
   }
  }catch(e){if(request===job)message(typeof e==='string'?e:offline,true)}
  finally{
   clearTimeout(timer);
   if(request===job){request=null;action.disabled=save.disabled=load.disabled=input.disabled=false;action.focus()}
  }
 };
 function open(){
  cancel();save.disabled=load.disabled=input.disabled=false;
  render('save');dialog.showModal()
 }
 function control(key){
  if(key==='back'||key==='start'){back();return}
  const list=[...dialog.querySelectorAll('button:enabled,input:enabled,a[href]')].filter(b=>b.offsetWidth&&!b.readOnly);
  const el=list.includes(document.activeElement)?document.activeElement:list[0];
  if(key==='accept'){if(el===input)action.click();else el.click()}
  else if(key==='previous'||key==='next')list[(list.indexOf(el)+(key==='next'?1:-1)+list.length)%list.length].focus();
  else neighbor(el,list,key).focus()
 }
 return {open,control}
})();
