"use strict";
const endingMovie=(()=>{
 const dialog=$('#cinema'),title=$('#clear-title'),screen=$('#film-screen');
 const status=$('#film-status'),play=$('#film-play'),skip=$('#film-skip'),replay=$('#ending-link');
 const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 const base=local?'movie/outputs/r2/dive/':'https://media.kanachi.art/dive/';
 let movie='',video=null,timer=0,after=null;
 function prepare(final,starsBefore){
  const total=voyage.length*missionsPerStage,stars=sumStars(),complete=stars===total;
  replay.hidden=!final&&!(complete&&starsBefore<total);
  if(replay.hidden)return;
  movie=complete?'ending-full':'ending';
  $('#clear-stars').textContent=stars+' / '+total;
  const count=document.createElement('span');
  count.textContent='★ '+stars+' / '+total;
  replay.replaceChildren(count,complete?'▶ スペシャルエンディング':'▶ エンディングを見る')
 }
 function unload(){
  clearTimeout(timer);
  if(!video)return;
  const old=video;
  video=null;
  old.pause();old.removeAttribute('src');old.load();old.remove()
 }
 function close(){
  if(!dialog.open)return;
  unload();dialog.close();
  const done=after;after=null;
  if(done)done()
 }
 function prompt(failed){
  clearTimeout(timer);
  video.controls=false;
  status.textContent=failed?'動画を読み込めませんでした':'';
  play.textContent=failed?'もう一度試す':'▶ 再生する';
  play.onclick=failed?()=>start():resume;
  play.hidden=false;
  skip.textContent=failed?'結果へ':'スキップ';
  play.focus({preventScroll:true})
 }
 function resume(){
  const current=video;
  clearTimeout(timer);
  play.hidden=true;
  if(document.hidden){prompt(false);return}
  timer=setTimeout(()=>prompt(true),15000);
  current.play().catch(error=>{
   if(video===current&&current.paused)prompt(error.name!=='NotAllowedError'&&error.name!=='AbortError')
  })
 }
 // Choose once per playback. Rotating the phone must not restart the song.
 function start(vertical=innerHeight>innerWidth){
  unload();
  title.hidden=true;screen.hidden=false;
  status.textContent='読み込み中…';skip.textContent='スキップ';play.hidden=true;
  const v=video=document.createElement('video');
  v.playsInline=true;
  v.setAttribute('aria-label','みっちーのあつめてダイブ！');
  const level=soundLevel('bgm');
  v.muted=$('#audio').getAttribute('aria-pressed')!=='true'||!level;
  v.volume=level||1;
  v.onplaying=()=>{
   if(video!==v)return;
   v.controls=true;
   clearTimeout(timer);status.textContent='';play.hidden=true;skip.textContent='スキップ'
  };
  v.onended=()=>{if(video===v)close()};
  v.onerror=()=>{
   if(video!==v)return;
   // Older deployments may have only the landscape files.
   if(vertical&&!v.currentTime)start(false);
   else prompt(true)
  };
  screen.prepend(v);
  v.src=base+movie+(vertical?'-vertical':'')+'.mp4';
  resume()
 }
 function celebrate(done){
  after=done;
  screen.hidden=true;title.hidden=false;
  dialog.showModal();
  // Let the 2.23 s level-up jingle finish before starting the song.
  timer=setTimeout(start,2500)
 }
 function control(action){
  if(!video)return;
  if(action==='back')close();
  else if(action==='accept'||action==='start'){
   if(!play.hidden)play.click();
   else if(video.paused)resume();
   else video.pause()
  }
 }
 dialog.oncancel=e=>{e.preventDefault();if(video)close()};
 dialog.addEventListener('keydown',e=>{
  if(e.code!=='Enter'&&e.code!=='Space')return;
  if(e.repeat)e.preventDefault();
  else if(e.target===dialog){e.preventDefault();control('accept')}
 });
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&video&&!video.paused){video.pause();prompt(false)}
 });
 replay.onclick=()=>{if(!dialog.open){start();dialog.showModal()}};
 skip.onclick=close;
 return {prepare,celebrate,control,get open(){return dialog.open},get playing(){return dialog.open&&!screen.hidden}}
})();
