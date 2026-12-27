"use strict";
(()=>{
 const key='micchiDive:levels:v1',dialog=$('#sound-panel'),master=$('#audio');
 const channels=Object.keys(soundLevels);
 const enabled=()=>master.getAttribute('aria-pressed')==='true';
 const preview=$('#bgm-test');
 let previewTimer=0,unsaved=false;
 const layoutKey='micchiDive:callSide',layouts=[...dialog.querySelectorAll('[data-call]')];
 function setLayout(side){
  document.body.classList.toggle('call-left',side==='left');
  for(const b of layouts)b.setAttribute('aria-pressed',String(b.dataset.call===side))
 }
 try{if(localStorage.getItem(layoutKey)==='left')setLayout('left')}catch{}
 for(const b of layouts)b.onclick=()=>{
  setLayout(b.dataset.call);
  try{localStorage.setItem(layoutKey,b.dataset.call)}catch{unsaved=true}
  render()
 };
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  for(const channel of channels){
   const values=saved?.[channel];
   if(typeof values?.on==='boolean')soundLevels[channel].on=values.on;
   if(Number.isInteger(values?.volume)&&values.volume>=0&&values.volume<=100)soundLevels[channel].volume=values.volume
  }
 }catch{}
 function stopPreview(){
  if(!previewTimer)return;
  clearTimeout(previewTimer);previewTimer=0;
  music.fadeOut(.08)
 }
 function render(){
  const on=enabled();
  $('#master-sound').setAttribute('aria-pressed',String(on));
  $('#master-sound use').setAttribute('href',on?'#aud':'#silent');
  $('#master-sound span').textContent='全体の音　'+(on?'ON':'OFF');
  if(!on||!soundLevel('bgm'))stopPreview();
  preview.hidden=mode==='play';
  preview.textContent=previewTimer?'停止':'試聴';
  preview.setAttribute('aria-label',previewTimer?'BGMの試聴を停止':'BGMを試聴');
  for(const channel of channels){
   const item=soundLevels[channel],button=$('#'+channel+'-on'),slider=$('#'+channel+'-volume');
   button.setAttribute('aria-pressed',String(item.on));
   button.textContent=item.on?'ON':'OFF';
   slider.value=item.volume;
   slider.nextElementSibling.value=item.volume+'%';
   slider.setAttribute('aria-valuetext',item.volume+'%');
   $('#'+channel+'-test').disabled=!on||!soundLevel(channel)||!window.AudioContext
  }
  $('#sound-note').textContent=unsaved?'設定はこのページを開いている間だけ残ります。':
   !on?'全体の音がオフになっています。':
   !soundLevel('bgm')&&!soundLevel('se')?'BGMとSEの両方が消音中です。':
   ''
 }
 function update(channel){
  try{localStorage.setItem(key,JSON.stringify(soundLevels));unsaved=false}catch{unsaved=true}
  render();
  if(channel==='bgm')music.sync();
  else syncEffects()
 }
 for(const channel of channels){
  const item=soundLevels[channel];
  $('#'+channel+'-on').onclick=()=>{item.on=!item.on;update(channel)};
  $('#'+channel+'-volume').oninput=e=>{item.volume=e.target.valueAsNumber;update(channel)}
 }
 $('#master-sound').onclick=()=>master.click();
 master.addEventListener('click',render);
 $('#se-test').onclick=()=>{unlock();se('join')};
 preview.onclick=()=>{
  if(previewTimer)stopPreview();
  else if(mode!=='play'&&enabled()&&soundLevel('bgm')){
   unlock();
   music.play(1);
   previewTimer=setTimeout(()=>{stopPreview();render()},12000)
  }
  render()
 };
 const show=()=>{render();dialog.showModal();dialog.scrollTop=0};
 $('#open-sound').onclick=show;
 $('#pause-sound').onclick=show;
 $('#open-transfer').onclick=()=>{stopPreview();render();transfer.open()};
 $('#close-sound').onclick=()=>dialog.close();
 dialog.addEventListener('close',stopPreview);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open){stopPreview();render()}});
 render()
})();
