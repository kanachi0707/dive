"use strict";
let bg,logo,mode="home",t=0;
function resize(){
 W=innerWidth;H=innerHeight;dpr=min(devicePixelRatio,2);
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 c.setTransform(dpr,0,0,dpr,0,0);
 if(mode==='home'){
  bg=layer(cover);
  logo=layer(()=>heading(W/2,H*mix(.24,.18,clamp((W/H-.54)/.28)),min(W*.000973,H*.00112)));
 }else setSea()
}
addEventListener('resize',resize);
function renderHome(){
 c.drawImage(bg,0,0,W,H);coverActors(t);
 c.drawImage(logo,0,0,W,H);
}
document.fonts.load('30px Pop',document.title).then(resize);
resize();
const panel=$('#panel'),keys=new Set();
let record=0,tipTime=0,stick=null,whistleHeld=false,last=0;
try{
 const saved=localStorage.getItem('micchiDiveBest');
 const maxScore=spawn.reduce((sum,[,,id])=>sum+kinds[id].pt,0);
 if(saved&&/^\d+$/.test(saved)&&Number(saved)<=maxScore&&Number(saved)%10===0)record=Number(saved)
}catch{}
$('.record').textContent=record;
function setMode(next){
 mode=next;document.body.dataset.mode=next;
}
function tip(value,duration){
 $('#tip').textContent=value;tipTime=duration
}
function updateHUD(team){
 $('#count').textContent=team.length;
 $('#total').textContent='/ '+spawn.length+' 匹';
 $('#points').textContent=sumPts(team);
}
function start(){
 unlock();se('start');release();panel.close();
 setMode('play');resetRound();updateHUD([]);
 $('#jump').hidden=true;camera=null;island??=worldMap();bg=logo=null;resize();
 tip('近づいて仲間にしよう！　ゴールは右の赤い旗',4);
}
function modal(title,primary,team=null){
 release();
 const results=team!==null,home=mode==='home';
 $('#info').hidden=results;$('#summary').hidden=!results;
 $('h2').textContent=title;$('#back').hidden=home;
 $('#primary').textContent=primary;
 $('#kinds').replaceChildren();
 kinds.forEach((kind,id)=>{
  const row=document.createElement('div'),icon=document.createElement('canvas'),val=document.createElement('span');
  icon.width=icon.height=100;birdIcon(icon,id);
  const n=team?.filter(p=>p.id===id).length;
  val.textContent=results?n+'匹 × '+kind.pt+' = '+n*kind.pt+' pt':kind.pt+' pt';
  row.append(icon,kind.name,val);$('#kinds').append(row)
 });
 panel.showModal();panel.scrollTop=0
}
function finish(){
 setMode('result');
 const best=score>record;
 if(best){
  record=score;$('.record').textContent=record;
  try{localStorage.setItem('micchiDiveBest',record)}catch{}
 }
 const team=dives.filter(a=>a.wet&&a.p!==player).map(a=>a.p);
 const points=document.createElement('strong');
 points.textContent=score+' pt';
 $('#summary').replaceChildren(team.length+' 匹とダイブ！',points,'ベスト '+record+' pt');
 modal(team.length===spawn.length?'全員でダイブ！':best?'ベスト更新！':'ダイブ成功！','もう一度',team);
 se('finish')
}
function goHome(){
 release();panel.close();setMode('home');resize()
}
function pause(){
 if(mode!=='play'||panel.open)return;
 modal('ひとやすみ','つづける')
}
function primary(){
 if(mode==='result')start();
 else {panel.close();if(mode==='play')document.activeElement.blur()}
}
$('#primary').onclick=primary;
$('#back').onclick=goHome;
$('#start').onclick=start;
$('#guide').onclick=()=>{unlock();se('tap');modal('あそびかた','とじる')};
$('#pause').onclick=pause;
$('#jump').onclick=beginDive;
if(!document.fullscreenEnabled)$('#screen').hidden=true;
$('#screen').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen()
 }catch{$('#screen').hidden=true}
};
panel.addEventListener('cancel',e=>{e.preventDefault();if(mode==='result')goHome();else panel.close()});
function release(){
 keys.clear();stick=null;whistleHeld=false;$('#whistle').classList.remove('active')
}
const held=(a,b)=>Number(keys.has(a)||keys.has(b));
function calling(){return keys.has('Space')||whistleHeld}
function direction(){
 if(stick)return [stick.dx,stick.dy];
 const dx=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA');
 const dy=held('ArrowDown','KeyS')-held('ArrowUp','KeyW'),mag=hypot(dx,dy)||1;
 return [dx/mag,dy/mag]
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||panel.open)return;
 if(e.target.matches('button:focus-visible')&&['Space','Enter'].includes(e.code))return;
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 if(mode==='home'&&['Space','Enter'].includes(e.code)){start();return}
 if(mode!=='play')return;
 if(e.code.startsWith('Arrow')||['KeyA','KeyS','KeyD','KeyW'].includes(e.code))document.activeElement.blur();
 if(e.code==='Escape'||e.code==='KeyP'){pause();e.preventDefault();return}
 if(e.code==='Enter'){beginDive();return}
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
addEventListener('blur',()=>{release();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function draw(now){
 const elapsed=min(.08,(now-last)/1000);last=now;
 if(!panel.open)t+=elapsed;
 if(mode==='home')renderHome();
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
Promise.all(originals.map(img=>img.decode())).then(()=>{
 birdIcon($('#friend'),-1);
 requestAnimationFrame(draw)
})
