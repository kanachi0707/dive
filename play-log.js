"use strict";
// One key per recorded dive, so two tabs cannot replace each other's history.
// Existing best scores and mission flags stay in the original progress save.
const playLog=(()=>{
 const prefix='micchiDive:log:v1:',entries=new Map();
 const dialog=$('#log-panel'),list=$('#log-list');
 const names=['決めポーズ','みんなでダイブ','はぐれ5羽以内'];
 const dateFormat=new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 let index=0,unsaved=false;
 function validEntry(e){
   const stage=voyage[e?.stage-1];
   const flags=a=>Array.isArray(a)&&a.length===3&&a.every(x=>typeof x==='boolean');
   if(!stage||e.stage!==stage.number||!Number.isSafeInteger(e.time)||e.time<=0||e.time>8640000000000000||
      !Number.isInteger(e.score)||e.score<=0||e.score>stage.maxScore+kinds[HAWK].pt||e.score%10||
      !Number.isInteger(e.count)||e.count<0||e.count>stage.total||typeof e.guest!=='boolean'||
      (e.discovered!==undefined&&typeof e.discovered!=='boolean')||
      !flags(e.stars)||!flags(e.newStars)||typeof e.best!=='boolean'||typeof e.most!=='boolean'||
      typeof e.firstCount!=='boolean')return false;
   return true
 }
 function read(key,value){
  if(!value){entries.delete(key);return}
  try{
   const e=JSON.parse(value);
   if(validEntry(e))entries.set(key,e)
  }catch{}
 }
 try{
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);
   if(key?.startsWith(prefix))read(key,localStorage.getItem(key))
  }
 }catch{unsaved=true}
 function beatsPeak(count,guest,last){
  return !last||count>last.count||(count===last.count&&guest&&!last.guest)
 }
 function peak(n){
  let top=null;
  for(const e of entries.values())if(e.stage===n&&beatsPeak(e.count,e.guest,top))top=e;
  return top
 }
 // Keep every milestone, plus the 20 newest ordinary dives on each stage.
 function trimRecent(){
  const recent=new Map();
  for(const [key,e] of entries){
   if(e.best||e.most||e.firstCount||e.newStars.some(Boolean)||e.guest||e.discovered)continue;
   if(!recent.has(e.stage))recent.set(e.stage,[]);
   recent.get(e.stage).push([key,e.time])
  }
  for(const group of recent.values()){
   group.sort((a,b)=>b[1]-a[1]||b[0].localeCompare(a[0]));
   for(const [key] of group.slice(20)){
    try{localStorage.removeItem(key);entries.delete(key)}catch{unsaved=true}
   }
  }
 }
 function record(n,row,score,stars,team,guestStrayed=false){
  const count=regular(team).length,last=peak(n),best=score>row.best;
  const newStars=stars.map((ok,i)=>ok&&!row.stars[i]);
  const guest=team.some(q=>q.id===HAWK);
  const firstCount=last===null,most=beatsPeak(count,guest,last);
  // A friend who strayed was discovered, but doesn't score unless they dived.
  const discovered=guest||guestStrayed;
  const time=Date.now();
  const entry={stage:n,time,score,stars,count,guest,discovered,newStars,best,most,firstCount};
  const key=prefix+time+'-'+crypto.getRandomValues(new Uint32Array(1))[0];
  entries.set(key,entry);
  try{localStorage.setItem(key,JSON.stringify(entry));trimRecent()}catch{
   unsaved=true;$('#save-warning').hidden=false
  }
 }
 function tag(type,text,style=''){
  const node=document.createElement(type);
  node.textContent=text;node.className=style;
  return node
 }
 function item(e){
  const block=tag('article',''),line=tag('div','','log-line'),updates=tag('div','','log-updates');
  const when=tag('time',dateFormat.format(e.time));when.dateTime=new Date(e.time).toISOString();
  const count=e.count+'羽'+(e.guest?'＋ホーク':'');
  line.append(tag('strong',e.score.toLocaleString('ja-JP')+' pt'),tag('span',count),tag('span','★ '+e.stars.filter(Boolean).length,'log-stars'));
  if(e.best)updates.append(tag('span','ベスト更新','log-points'));
  if(e.most)updates.append(tag('span',e.firstCount?'羽数を初記録':'最多羽数を更新','log-count'));
  e.newStars.forEach((ok,i)=>{if(ok)updates.append(tag('span','★ '+names[i],'log-mission'))});
  if(e.guest||e.discovered)updates.append(tag('span','シークレットキャラを発見','log-secret'));
  block.append(when,line,updates);
  const repeated=names.filter((_,i)=>e.stars[i]&&!e.newStars[i]);
  if(repeated.length)block.append(tag('p','再達成　'+repeated.join('・')));
  return block
 }
 function refresh(){
  const level=voyage[index],row=book[index],most=peak(level.number);
  $('#log-stage small').textContent='STAGE '+numberOf(level.number);
  $('#log-stage span').textContent=level.name;
  const fields=dialog.querySelectorAll('dd');
  fields[0].textContent=row.best?row.best.toLocaleString('ja-JP')+' pt':'―';
  fields[1].textContent=row.stars.filter(Boolean).length+' / 3';
  fields[2].textContent=most?most.count+'羽'+(most.guest?'+1':''):'―';
  $('#log-note').replaceChildren(...names.map((name,i)=>{
   const ok=row.stars[i];
   const label=tag('span',(ok?'★ ':'☆ ')+name,ok?'log-earned':'');
   label.setAttribute('aria-label',name+(ok?' 達成':' 未達成'));
   return label
  }));
  const history=[...entries.values()].filter(e=>e.stage===level.number).sort((a,b)=>b.time-a.time);
  list.replaceChildren();
  if(history.length)list.append(tag('p','プレイ履歴　'+history.length+'件（新しい順）','log-total'),...history.map(item));
  if(!history.length){
   const text=row.best?'これまでの得点と星は引き継ぎました。次のダイブから日時と羽数を記録します。':
    level.number>unlockedStage()?'前のステージをクリアすると遊べます。':'初めてダイブすると、ここに記録が残ります。';
   list.append(tag('p',text,'log-empty'))
  }
  if(unsaved)$('#log-note').textContent='保存できなかった記録は、このページを閉じると消えます。'
 }
 function turn(delta){
  index=(index+delta+voyage.length)%voyage.length;
  refresh();list.scrollTop=0;se('tap')
 }
 $('#map-score').onclick=()=>{
  if(loadingScreen.busy||mode!=='map'||dialog.open)return;
  unlock();se('tap');refreshRecords();
  let latest=null;
  for(const e of entries.values())if(!latest||e.time>=latest.time)latest=e;
  index=latest?latest.stage-1:max(0,book.filter(r=>r.best).length-1);
  refresh();dialog.showModal();list.scrollTop=0
 };
 $('#log-prev').onclick=()=>turn(-1);
 $('#log-next').onclick=()=>turn(1);
 $('#log-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{se('tap');if(mode==='map')refreshBoard()});
 function control(action){
  if(action==='left'||action==='previous')turn(-1);
  if(action==='right'||action==='next')turn(1);
  if(action==='up'||action==='down')list.scrollBy(0,action==='down'?105:-105);
  if(action==='back'||action==='start'||action==='accept')dialog.close()
 }
 dialog.addEventListener('keydown',e=>{
  if(!e.code.startsWith('Arrow'))return;
  e.preventDefault();control(e.code.slice(5).toLowerCase())
 });
 addEventListener('storage',e=>{
  if(!e.key?.startsWith(prefix))return;
  read(e.key,e.newValue);
  if(dialog.open)refresh()
 });
 return {get open(){return dialog.open},control,record,refresh,validEntry,prefix,trimRecent,
  snapshot:()=>Array.from(entries,([key,e])=>[key.slice(prefix.length),e]),read}
})();
