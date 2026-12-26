"use strict";
// Each arrangement plays its intro once, then loops at matching phrases.
// Match the level of stage 1 (-15.7 LUFS) before applying the user's slider.
const stageTracks=(()=>{
 function track(name,file,loopStart,loopEnd,lufs){
  return {title:'あつめてダイブ ('+name+' ver.)',file,loopStart,loopEnd,overlap:.32,
   volume:.24*10**((-15.7-lufs)/20)}
 }
 const snow=track('げーむ','sound/bgm/あつめてダイブ (げーむ ver.).mp3',15.24565,175.24,-15.7);
 return {
  1:snow,2:snow,
  3:track('ともだち','sound/bgm/あつめてダイブ (ともだち ver.).mp3',21.81,156.345,-15.3),
  4:track('おさんぽ','sound/bgm/あつめてダイブ (おさんぽ ver.).mp3',16.47,157.275,-15.9),
  5:track('きたかぜ','sound/bgm/あつめてダイブ (きたかぜ ver.).mp3',17.25,158.03,-16.1),
  6:track('ひとやすみ','sound/bgm/あつめてダイブ (ひとやすみ ver.).mp3',18.54,159.4,-15.8),
  7:track('ゆきやま','sound/bgm/あつめてダイブ (ゆきやま ver.).mp3',39.635,185.15,-14.9),
  8:track('のんびり','sound/bgm/あつめてダイブ (のんびり ver.).mp3',16.395,157.16,-15.7),
  9:track('おーろら','sound/bgm/あつめてダイブ (おーろら ver.).mp3',38.07,141.275,-14.9),
  10:track('やるき','sound/bgm/あつめてダイブ (やるき ver.).mp3',26.045,134.905,-15.0)
 }
})();

function prepareMusicLoop(buffer,track){
 const frame=seconds=>Math.round(buffer.sampleRate*seconds);
 const first=frame(track.loopStart),last=frame(track.loopEnd),length=frame(track.overlap);
 if(length<2||first<length||first+length>=last||last>buffer.length)throw Error('BGM loop outside track');
 // Blend in the material *before* the return point. The next frame after
 // the blend is exactly the start of the native, sample-accurate loop.
 for(let channel=0;channel<buffer.numberOfChannels;channel++){
  const samples=buffer.getChannelData(channel);
  for(let i=0;i<length;i++){
   const angle=i/(length-1)*Math.PI/2;
   samples[last-length+i]=samples[last-length+i]*Math.cos(angle)+samples[first-length+i]*Math.sin(angle)
  }
 }
 return {buffer,loop:true,loopStart:first/buffer.sampleRate,loopEnd:last/buffer.sampleRate}
}

// Prepare the crossfade once, then reuse the buffer with a fresh source on retry.
const music=(()=>{
 let track=null,prepared=null,active=null,loading=null,finished=false;
 let warm=null;
 async function fetchTrack(file,signal){
  const response=await fetch(file,{signal});
  if(!response.ok)throw Error('BGM HTTP '+response.status);
  return response.arrayBuffer()
 }
 // Fetch bytes only. Audio playback still requires the player's gesture.
 function preload(n){
  const next=stageTracks[n];
  if(!next||!soundLevel('bgm')||$('#audio').getAttribute('aria-pressed')!=='true')return;
  warm={track:next,bytes:fetchTrack(next.file).catch(()=>null)}
 }
 function stopSource(seconds){
  if(!active)return;
  const {source,output}=active,now=audio.currentTime,end=now+seconds;
  const gain=output.gain,level=gain.value;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(level,now);
  gain.linearRampToValueAtTime(0,end);
  source.stop(end)
 }
 function fadeOut(seconds=1.6){
  if(finished)return;
  finished=true;
  stopSource(seconds)
 }
 function sync(){
  const level=soundLevel('bgm');
  const enabled=level>0&&$('#audio').getAttribute('aria-pressed')==='true';
  if(!track||!audio)return;
  if(finished){
   if(!enabled)stopSource(.02);
   return
  }
  if(active){
   active.output.gain.setTargetAtTime(enabled?track.volume*level:0,audio.currentTime,.008);
   return
  }
  if(!enabled)return;
  if(prepared){
   const source=Object.assign(audio.createBufferSource(),prepared),output=audio.createGain();
   output.gain.value=track.volume*level;
   output.connect(audioBus);source.connect(output);
   active={source,output};
   source.onended=()=>{
    source.disconnect();output.disconnect();
    if(active?.source===source)active=null
   };
   source.start();
   return
  }
  if(loading)return;
  const current=track;
  loading=new AbortController();
  const request=loading;
  const cached=warm?.track===current?warm.bytes:null;
  warm=null;
  Promise.resolve(cached)
   .then(bytes=>bytes||fetchTrack(current.file,request.signal))
   .then(bytes=>audio.decodeAudioData(bytes))
   .then(buffer=>{
    if(request.signal.aborted)return;
    prepared=prepareMusicLoop(buffer,current);
    sync()
   })
   .catch(error=>{if(!request.signal.aborted)console.warn('BGMを読み込めませんでした',error)})
   .finally(()=>{if(loading===request)loading=null})
 }
 function play(stage){
  const next=stageTracks[stage]??null;
  if(finished||track!==next){
   stopSource(.02);active=null;finished=false
  }
  if(track!==next){
   loading?.abort();
   loading=prepared=null;track=next
  }
  sync()
 }
 return {play,sync,fadeOut,preload}
})();
