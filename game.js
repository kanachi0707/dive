"use strict";
let bg,logo,mode="home",t=0;
function resize(){
 W=innerWidth;H=innerHeight;dpr=min(devicePixelRatio,2);
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 c.setTransform(dpr,0,0,dpr,0,0);
 if(mode==='result'&&stage.number===10){bg=endingScene(endingMovie.open&&!panel.open)}else if(mode==='map'){buildBoard()}else if(mode==='home'){
  bg=layer(cover);
  logo=layer(()=>heading(W/2,H*mix(.24,.18,clamp((W/H-.54)/.28)),min(W*.000973,H*.00112)));
 }else setSea()
}
function renderHome(){
 c.drawImage(bg,0,0,W,H);coverActors(t);
 c.drawImage(logo,0,0,W,H);
}
const panel=$('#panel'),keys=new Set();
let tipTime=0,stick=null,whistleHeld=false,last=0;
let awaySince=null;
const missionIcons=[...document.querySelectorAll('#mission-list .star')];
const hudStars=[...document.querySelectorAll('#missions .star')];
let starTimers=[];
refreshRecords();
addEventListener('storage',e=>{
 if(e.key===metKey)readDiscoveries();
 if(e.key===saveKey){
  refreshRecords();
  if(playLog.open)playLog.refresh();
  else if(mode==='map')refreshBoard();
  else if(mode==='play'){updateMissionButton();if(panel.open)showMissions(null)}
 }
});
function updateMissionButton(){
 const {best,stars}=book[stage.number-1],button=$('#missions');
 button.classList.toggle('replay',best>0);
 button.classList.toggle('posed',player.posed);
 hudStars.forEach((icon,i)=>{
  icon.classList.toggle('earned',best>0?stars[i]||(i===0&&player.posed):i===0)
 });
 const label='ミッションを確認'+(best>0?'　獲得済みの星 '+stars.filter(Boolean).length+' / '+missionsPerStage:'');
 button.title=label;button.setAttribute('aria-label',label)
}
function showMissions(team){
 const home=mode==='home',result=mode==='result';
 const count=home?0:regular(team??party()).length;
 // Count distinct birds for the round, even if they have since rejoined.
 const lost=home?0:flock.filter(q=>q.strayed).length;
 const achieved=home?[false,false,false]:[player.posed,result&&count===stage.total,result&&lost<=5];
 const details=[
  achieved[0]?'達成':result?'未達成':poseDelay+'秒止まる',
  home?'全員':count+' / '+stage.total+'羽',
  home?'ゴールまで':lost+'羽'
 ];
 const total=achieved.filter(Boolean).length,bonus=total*missionPoints;
 $('#mission-title').textContent=result?'今回の星　'+total+' / '+missionsPerStage+'　＋'+bonus+' pt':'ミッション　1つ達成で＋'+missionPoints+' pt';
 // Saved progress is a guide during play. Only this run counts at results.
 const saved=mode==='play'?book[stage.number-1].stars:null;
 missionIcons.forEach((icon,i)=>{
  const collected=saved?.[i];
  icon.classList.toggle('earned',collected||achieved[i]);
  icon.setAttribute('role','img');
  icon.setAttribute('aria-label',collected?'獲得済み':achieved[i]?'達成':'未達成');
  icon.nextElementSibling.textContent=collected?'獲得済み':details[i]
 });
 return {achieved,bonus}
}
function setMode(next){
 awaySince=null;
 if(mode==='result'){
  $('#ending-link').hidden=true;
  starTimers.forEach(clearTimeout);starTimers=[];
  for(const icon of missionIcons)icon.classList.remove('pending')
 }
 document.activeElement?.blur();
 mode=next;document.body.dataset.mode=next;
 panel.classList.toggle('finale',next==='result'&&stage.number===10);
}
function tip(value,duration){
 $('#tip').textContent=value;tipTime=duration
}
function updateHUD(team){
 const group=team.concat(parked());
 $('#count').textContent=regular(group).length;
 $('#total').textContent='/ '+stage.total+' 羽'+(group.some(p=>p.id===HAWK)?'＋1':'');
 $('#points').textContent=sumPts(group);
 updateMissionButton();
 $('#stage-label').textContent='STAGE '+numberOf(stage.number)+'　'+stage.name+(parked().length?'　同行 '+team.length+'　旗 '+parked().length:'')
}
// Keep only the current terrain. Characters and the bonus roll belong to each attempt.
let islandNumber=0;
function prepareIsland(){
 if(islandNumber===stage.number)return;
 island=null;
 island=worldMap(true);
 islandNumber=stage.number;
 for(const [,,id,item] of spawn)if(id===4||id===5)portrait(id,item,true,false)
}
async function start(n=stage.number){
 if(loadingScreen.busy||!Number.isInteger(n)||n<1||n>unlockedStage())return;
 unlock();release();panel.close();
 loadingScreen.begin(voyage[n-1]);
 try{
  configureStage(n);
  loadingScreen.progress(25);
  if(islandNumber!==n){
   await loadingScreen.frame();
   prepareIsland();
   loadingScreen.progress(75);
   await loadingScreen.frame()
  }
  setMode('play');resetRound();updateHUD([]);
  $('#jump').hidden=$('#park').hidden=true;camera=null;bg=logo=null;
  resize();cameraStep(0);renderRound();
  tip(stageHints[n-1],4);
  loadingScreen.finish();
  music.play(n);se('start')
 }catch(error){loadingScreen.fail(error)}
}
function modal(title,primary,team=null){
 release();
 const results=team!==null,home=mode==='home';
 panel.classList.remove('instructions');
 $('#how-to').hidden=results;
 $('#summary').hidden=!results;
 if(!results)showMissions(null);
 $('#stage-tip').textContent=mode==='play'?stage.description:'';
 $('#round-label').textContent=home?'':'STAGE '+numberOf(stage.number)+'　'+stage.name;
 $('#score-total').hidden=$('#share').hidden=!results;
 $('#retry').hidden=home;
 $('#back').hidden=home||(results&&stage.number===10);
 $('#panel h2').textContent=title;
 $('#primary').textContent=primary;
 $('#kinds').replaceChildren();
 kinds.forEach((kind,id)=>{
  if(id===HAWK&&(home||!hasHawk||!(team??party()).some(p=>p.id===HAWK)))return;
  const row=document.createElement('div'),icon=document.createElement('canvas'),val=document.createElement('span');
  icon.width=icon.height=100;birdIcon(icon,id);
  const n=team?.filter(p=>p.id===id).length;
  val.textContent=results?n+'羽 × '+kind.pt+' = '+n*kind.pt+' pt':kind.pt+' pt';
  row.append(icon,kind.name,val);$('#kinds').append(row)
 });
 panel.showModal();panel.scrollTop=0;
 if(!results)headphones.refresh()
}
function finish(){
 setMode('result');
 const team=dives.filter(a=>a.wet&&a.p!==player).map(a=>a.p);
 // Only this dive earns points. The saved stars may span several attempts.
 const {achieved,bonus}=showMissions(team);
 score+=bonus;
 const starsBefore=sumStars();
 const best=saveResult(score,achieved,team);
 const row=book[stage.number-1];
 $('#result-count').textContent=teamLabel(team)+'とダイブ！';
 $('#result-points').textContent=score+' pt';
 $('#result-best').textContent='ベスト '+row.best+' pt';
 $('#score-total').textContent='全ステージ合計　'+sumBest().toLocaleString('ja-JP')+' pt';
 const final=stage.number===10;
 endingMovie.prepare(final,starsBefore);
 const results=()=>{
  if(final)bg=endingScene();
  modal(final?'全ステージクリア！':allTogether(team)?'全員でダイブ！':best?'ベスト更新！':'ダイブ成功！',final?'マップへ':'次のステージへ',team);
 };
 se('finish');
 music.fadeOut();
 if(final){
  bg=endingScene(true);
  endingMovie.celebrate(results)
 }else results();
 // Let the result jingle lead, then light only earned stars in order.
 starTimers=missionIcons.filter(icon=>icon.classList.contains('earned')).map((icon,i)=>{
  icon.classList.add('pending');
  return setTimeout(()=>{
   icon.classList.remove('pending');
   se('star')
  },860+i*340)
 })
}
function goHome(){
 release();panel.close();setMode('home');refreshRecords();resize()
}
function pause(){
 if(loadingScreen.busy||mode!=='play'||panel.open)return;
 awaySince=null;
 modal('ひとやすみ','つづける')
}
function showInstructions(open){
 const home=mode==='home';
 panel.classList.toggle('instructions',open);
 $('#panel-title').textContent=open?'操作方法':home?'あそびかた':'ひとやすみ';
 $('#primary').textContent=open?'もどる':home?'とじる':'つづける';
 (open?$('#primary'):$('#how-to')).focus({preventScroll:true});
 $('#panel-body').scrollTop=0;
 panel.scrollTop=0
}
function dismissPanel(){
 if(panel.classList.contains('instructions'))showInstructions(false);
 else if(mode==='result')openMap();
 else panel.close()
}
function primary(){
 if(panel.classList.contains('instructions')){showInstructions(false);return}
 if(mode==='result'){if(stage.number===10)openMap();else start(stage.number+1)}
 else {panel.close();if(mode==='play')document.activeElement.blur()}
}
$('#primary').onclick=primary;
$('#how-to').onclick=()=>showInstructions(true);
$('#devices').addEventListener('click',()=>se('tap'));
$('#back').onclick=openMap;
$('#retry').onclick=()=>start();
$('#start').onclick=openMap;
$('#home-button').onclick=()=>{se('tap');goHome()};
$('#park').onclick=waitAtFlag;
$('#share').onclick=shareResult;
try{
 if(localStorage.getItem('micchiDive:muted')==='1')$('#audio').click()
}catch{}
$('#audio').addEventListener('click',()=>{
 try{localStorage.setItem('micchiDive:muted',$('#audio').getAttribute('aria-pressed')==='true'?'0':'1')}catch{}
});
$('#audio').addEventListener('click',music.sync);
for(const button of document.querySelectorAll('#guide,#how-to,#screen,#pause,#missions,#primary,#share')){
 button.addEventListener('click',()=>{
  // Check the dialog mode before the retry handler switches back to play.
  if(button.id==='primary'&&mode==='result')return;
  unlock();se('tap')
 },{capture:true})
}
$('#guide').onclick=()=>modal('あそびかた','とじる');
$('#pause').onclick=pause;
$('#missions').onclick=pause;
$('#jump').onclick=beginDive;
if(!document.fullscreenEnabled)$('#screen').hidden=true;
$('#screen').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen()
 }catch{$('#screen').hidden=true}
};
panel.addEventListener('cancel',e=>{e.preventDefault();dismissPanel()});
// The native dialog sends both backdrop clicks and clicks on its padding to panel.
function onPauseBackdrop(e){
 if(e.target!==panel||!panel.open||mode!=='play'||panel.classList.contains('instructions')||$('#sound-panel').open)return false;
 const r=panel.getBoundingClientRect();
 return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
}
let pressedBackdrop=false;
panel.addEventListener('pointerdown',e=>{
 pressedBackdrop=e.isPrimary&&e.button===0&&onPauseBackdrop(e)
});
panel.addEventListener('pointercancel',()=>{pressedBackdrop=false});
panel.addEventListener('click',e=>{
 const resume=pressedBackdrop&&onPauseBackdrop(e);
 pressedBackdrop=false;
 if(resume)$('#primary').click()
});
function release(){
 keys.clear();stick=null;whistleHeld=false;$('#whistle').classList.remove('active')
}
const held=(a,b)=>Number(keys.has(a)||keys.has(b));
function calling(){return keys.has('Space')||whistleHeld||padState.call}
function direction(){
 if(stick)return [stick.dx,stick.dy];
 if(padState.x||padState.y)return [padState.x,padState.y];
 const dx=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
 const dy=held('ArrowDown','KeyS')-held('ArrowUp','KeyW'),mag=hypot(dx,dy)||1;
 return [dx/mag,dy/mag]
}
addEventListener('keydown',e=>{
 if(loadingScreen.busy||e.ctrlKey||e.altKey||e.metaKey||endingMovie.open||panel.open||$('#sound-panel').open||$('#install-panel').open)return;
 if(mode==='map'){if(!playLog.open)mapKeys(e);return}
 if(e.target.matches('button:focus-visible,a[href]')&&['Space','Enter'].includes(e.code))return;
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 if(mode==='home'&&['Space','Enter'].includes(e.code)){e.preventDefault();openMap();return}
 if(mode!=='play')return;
 if(e.code.startsWith('Arrow')||['KeyA','KeyS','KeyD','KeyW'].includes(e.code))document.activeElement.blur();
 if(e.code==='Escape'||e.code==='KeyP'){pause();e.preventDefault();return}
 if(e.code==='Enter'){beginDive();return}
 if(e.code==='KeyF'){waitAtFlag();return}
 keys.add(e.code);
 if(e.code==='Space')whistle()
});
addEventListener('keyup',e=>keys.delete(e.code));
canvas.onpointerdown=e=>{
 if(mode!=='play'||stick)return;
 canvas.setPointerCapture(e.pointerId);
 stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}
};
canvas.onpointermove=e=>{
 if(stick?.id!==e.pointerId)return;
 const dx=e.clientX-stick.x,dy=e.clientY-stick.y,m=max(44,hypot(dx,dy));
 stick.dx=dx/m;stick.dy=dy/m
};
canvas.onlostpointercapture=e=>{if(e.pointerId===stick?.id)stick=null};
$('#whistle').onpointerdown=e=>{
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);whistleHeld=true;whistle()
};
$('#whistle').onlostpointercapture=()=>whistleHeld=false;
$('#whistle').onclick=e=>{if(!e.detail)whistle()};
// A mouse can leave the window while the player is still using keys or a pad.
// Check elapsed wall time on return too, since hidden tabs stop drawing.
const desktopPointer=matchMedia('(any-pointer: fine)');
function stepAway(){
 if(mode==='play'&&!panel.open&&!loadingScreen.busy)awaySince??=Date.now()
}
function checkAway(){
 if(awaySince===null)return;
 if(stick||calling()||direction().some(Boolean)){
  awaySince=Date.now()
 }else if(Date.now()-awaySince>=60000)pause()
}
function returnToGame(){
 if(document.hidden)return;
 checkAway();awaySince=null
}
document.addEventListener('mouseleave',()=>{if(desktopPointer.matches)stepAway()});
document.addEventListener('mouseenter',()=>{if(document.hasFocus())returnToGame()});
addEventListener('focus',returnToGame);
function loseFocus(){
 release();
 if(desktopPointer.matches)stepAway();else pause()
}
addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  loseFocus();
  if(audio?.state==='running')audio.suspend()
  return
 }
 returnToGame();
 if(audio&&$('#audio').getAttribute('aria-pressed')==='true'){
  setSessionType('ambient');
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{})
 }
});
function draw(now){
 const elapsed=min(.08,(now-last)/1000);last=now;
 pollPad(now);
 if(loadingScreen.busy||endingMovie.playing){requestAnimationFrame(draw);return}
 checkAway();
 if(!panel.open)t+=elapsed;
 if(mode==='home')renderHome();
 else if(mode==='map')renderBoard();
 else if(mode==='result'&&stage.number===10)renderEnding(now);
 else{
  if(!panel.open){
   for(let dt=elapsed;dt>0;dt-=1/60){
    const sub=min(1/60,dt);
    effects=effects.filter(e=>(e.life-=sub)>0);
    if(mode==='play')tick(sub);
    else if(mode==='dive')tickDive(sub);
    if(mode!=='result')cameraStep(sub)
   }
   if(tipTime>0&&(tipTime-=elapsed)<=0)tip('',0);
   $('#whistle').classList.toggle('active',calling()||callTime>0);
   $('#whistle').classList.toggle('charging',!calling()&&callTime<=0&&callReady>0)
  }
  renderRound()
 }
 requestAnimationFrame(draw)
}
function initializeOpening(){
 birdIcon($('#friend'),-1);
 const screenContext=c;
 c=$('#result-mitchie').getContext('2d');
 bird(-1,105,121,210,0,0,0,false,'',null,0,null,poseDelay+.32);
 c=screenContext;
 portrait(-1,null,true,true);
 addEventListener('resize',resize);
 resize();renderHome()
}
