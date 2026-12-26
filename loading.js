"use strict";
const loadingScreen=(()=>{
 const byId=id=>document.getElementById(id);
 const view=byId('loading'),game=byId('game'),bar=byId('load-bar'),label=byId('load-label');
 let failed=false,reveal;
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 function progress(n){
  bar.value=n;
  byId('load-percent').textContent=n+'%'
 }
 function fail(error){
  if(failed)return;
  failed=true;
  clearTimeout(reveal);
  console.error('ゲームの読み込みに失敗しました',error);
  game.inert=true;
  view.hidden=false;
  view.classList.add('failed');
  label.textContent='読み込めませんでした'
 }
 function scriptError(e){
  const src=e.target instanceof HTMLScriptElement?e.target.src:e.filename;
  if(src&&new URL(src,location.href).origin===location.origin)fail(e.error||src)
 }
 addEventListener('error',scriptError,true);
 byId('load-retry').onclick=e=>{e.preventDefault();location.reload()};
 function finish(){
  clearTimeout(reveal);
  if(failed)return;
  progress(100);
  game.hidden=false;
  game.inert=false;
  view.hidden=true
 }
 function begin(level){
  game.inert=true;
  label.textContent='STAGE '+numberOf(level.number)+'　'+level.name;
  progress(0);
  // The map stays visible for fast transitions.
  reveal=setTimeout(()=>{view.hidden=false},140)
 }
 document.addEventListener('DOMContentLoaded',async()=>{
  try{
   if(failed)return;
   progress(10);
   let count=0;
   const ready=()=>progress(10+12*++count);
   const fonts=document.fonts.load('30px Pop',document.title+'0123456789').catch(()=>{});
   await Promise.all([fonts,...originals.map(img=>img.decode())].map(task=>task.then(ready)));
   if(failed)return;
   music.preload(1);
   await frame();
   prepareIsland();
   progress(78);
   await frame();
   initializeOpening();
   progress(100);
   await frame();
   removeEventListener('error',scriptError,true);
   finish();
   if(!failed)requestAnimationFrame(draw)
  }catch(error){fail(error)}
 },{once:true});
 return {get busy(){return game.inert},begin,progress,frame,finish,fail}
})();
