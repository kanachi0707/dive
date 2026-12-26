"use strict";
// Keep the usual Web Audio route unless a player explicitly picks a named output.
// A selected sink never uses the system default as a substitute.
const headphones=(()=>{
 const panel=$('#headphones'),list=$('#output-list'),button=$('#choose-output'),note=$('#output-note');
 const devices=navigator.mediaDevices,toggle=$('#audio');
 const supported=!!(devices&&window.AudioContext?.prototype.createMediaStreamDestination&&HTMLMediaElement.prototype.setSinkId);
 const enabled=()=>toggle.getAttribute('aria-pressed')==='true';
 const selectable=d=>d?.kind==='audiooutput'&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications'&&d.label
  &&!/(speaker|built[ -]?in|スピーカー?|内蔵)/i.test(d.label);
 let current=null,choices=[],revision=0;
 function display(message=''){
  const picking=current&&!current.live;
  panel.hidden=!message&&!current&&!devices?.selectAudioOutput&&!choices.length;
  list.hidden=!!current||!choices.length;
  list.disabled=!enabled();
  button.disabled=!!picking||!enabled()||(!current&&!devices?.selectAudioOutput&&!list.value);
  button.textContent=current?.live?'ヘッドホン再生を終了':picking?'接続中…':'ヘッドホンを選ぶ';
  note.textContent=message||(current?.live?'再生先　'+current.label:
   enabled()?'消音中も聴くには、ヘッドホンの機器名を選んでね。スピーカーは選ばないでね。':'右上の音声をオンにしてから選んでね。')
 }
 async function refresh(){
  if(!supported||current)return;
  const key=++revision;
  let outputs=[];
  if(!devices.selectAudioOutput){
   try{outputs=(await devices.enumerateDevices()).filter(selectable)}catch{}
  }
  if(key!==revision||current)return;
  choices=outputs;
  list.replaceChildren(new Option('ヘッドホンを選択',''),...choices.map((d,i)=>new Option(d.label,String(i))));
  display()
 }
 function reset(message){
  if(!current)return;
  const {element,stream}=current;current=null;revision++;
  audioBus.gain.value=0;audioBus.disconnect();
  element.onerror=element.onpause=null;
  element.pause();element.srcObject=null;
  for(const track of stream.stream.getTracks())track.stop();
  setSessionType('ambient');
  // The default route stays silent until the player turns sound back on.
  if(enabled())toggle.click();
  audioBus.connect(audio.destination);
  list.value='';
  display(message)
 }
 function interrupt(){
  reset('出力先が変わったため、音をオフにしました。')
 }
 async function connect(){
  if(current){if(current.live)reset('ヘッドホン再生を終了し、音をオフにしました。');return}
  if(!supported||!enabled()||!audio||document.hidden)return;
  const element=new Audio(),stream=audio.createMediaStreamDestination();
  const request=current={element,stream,live:false};
  const selected=choices[list.value];
  audioBus.disconnect();display();
  try{
   const device=devices.selectAudioOutput?await devices.selectAudioOutput():selected;
   if(current!==request)return;
   if(!selectable(device))throw Error('No dedicated output');
   await element.setSinkId(device.deviceId);
   if(current!==request)return;
   if(element.sinkId!==device.deviceId||document.hidden)throw Error('Output unavailable');
   request.label=device.label;
   element.srcObject=stream.stream;
   element.onerror=element.onpause=()=>{if(current===request)interrupt()};
   setSessionType('playback');
   await element.play();
   if(current!==request)return;
   if(document.hidden||!enabled()||element.sinkId!==device.deviceId)throw Error('Output changed');
   audioBus.connect(stream);request.live=true;display();
  }catch{
   if(current===request)reset('接続できなかったため、音をオフにしました。')
  }
 }
 if(supported){
  button.onclick=connect;
  list.onchange=()=>display();
  toggle.addEventListener('click',()=>{if(!enabled()&&current)reset();else if(!panel.hidden)display()});
  devices.addEventListener('devicechange',()=>{
   if(current)interrupt();
   else if($('#panel').open)refresh()
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
  addEventListener('pagehide',interrupt);
 }
 return {refresh}
})();
