"use strict";
// Short, gesture-driven sounds. One noise buffer serves the whistle, air and water.
function makeEffects(ctx){
 const out=ctx.createGain();
 out.connect(ctx.destination);
 const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.2),ctx.sampleRate);
 const data=noise.getChannelData(0);
 let seed=74;
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  data[i]=seed/2147483648-1
 }
 const last=new Map();
 let drops=0,pops=0;
 function play(name,id=0,now=ctx.currentTime){
  // Merge simultaneous catches and soften quick repetitions in a long dive.
  const gap=now-(last.get(name)??-Infinity);
  if(gap<({join:.045,lost:.24,skid:.7,drop:.045}[name]??0))return;
  last.set(name,now);
  function voice(offset,duration,volume,attack,hold=0){
   const g=ctx.createGain(),start=now+offset,stop=start+duration;
   g.gain.setValueAtTime(0,start);
   g.gain.linearRampToValueAtTime(volume,start+attack);
   if(hold)g.gain.linearRampToValueAtTime(volume*.67,start+attack+hold);
   g.gain.exponentialRampToValueAtTime(.0001,stop);
   g.connect(out);
   return {g,start,stop}
  }
  // Pitch points use seconds relative to the start of each gesture.
  function tone(offset,duration,volume,hz,points=[],type='sine',attack=.006,hold=0){
   const {g,start,stop}=voice(offset,duration,volume,attack,hold);
   const osc=ctx.createOscillator();osc.type=type;
   osc.frequency.setValueAtTime(hz,start);
   for(const [dt,f] of points)osc.frequency.exponentialRampToValueAtTime(f,start+dt);
   osc.connect(g);osc.start(start);osc.stop(stop)
  }
  function puff(offset,duration,volume,from,to,attack=.012){
   const {g,start,stop}=voice(offset,duration,volume,attack);
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
   src.buffer=noise;filter.type='bandpass';filter.Q.value=.85;
   filter.frequency.setValueAtTime(from,start);
   filter.frequency.exponentialRampToValueAtTime(to,stop);
   src.connect(filter);filter.connect(g);
   src.start(start,(drops%7)*.06);src.stop(stop)
  }
  function pop(offset,hz,volume){
   tone(offset,.19,volume,hz*.48,[[.028,hz*1.17],[.056,hz],[.16,hz*.92]],'sine',.013);
   tone(offset,.067,volume*.37,hz*1.6,[[.034,hz*2.3]],'triangle')
  }
  function glint(offset,hz,volume){
   tone(offset,.49,volume,hz,[[.025,hz*1.025]]);
   tone(offset,.25,volume*.36,hz*2.41)
  }
  switch(name){
   case 'tap':pop(0,770,.105);break;
   case 'start':
    pop(0,410,.15);pop(.105,795,.135);
    tone(.16,.32,.054,670,[[.065,1190],[.105,1120]],'triangle',.04);break;
   case 'join':{
    const f=[640,727,815,526,904,986][id]*[1,.96,1.04,1.01][pops++%4];
    const v=gap<.14?.102:.16;
    pop(0,f,v);
    if(id>=4)glint(.048,f*1.54,v*.28);
    break
   }
   case 'call':
    puff(0,.39,.06,1600,3000);
    tone(0,.18,.078,840,[[.038,1340],[.076,1210]],'sine',.035);
    tone(.112,.32,.086,1010,[[.06,1620],[.092,1510],[.122,1610],[.22,1350]],'sine',.073);break;
   case 'pose':
    tone(0,.245,.075,540,[[.097,1650],[.15,1720]],'sine',.079);
    glint(.098,1720,.073);glint(.166,2350,.037);break;
   case 'lost':
    tone(0,.255,.114,660,[[.048,494],[.075,540],[.162,293]],'triangle',.03,.047);
    tone(.142,.34,.118,400,[[.05,242],[.094,274],[.2,146]],'triangle',.04,.082);break;
   case 'skid':
    puff(0,.34,.088,3000,580,.045);
    tone(0,.29,.047,640,[[.045,1000],[.12,576],[.19,830]],'sine',.053);break;
   case 'ready':
    pop(0,344,.166);pop(.118,472,.133);break;
   case 'launch':
    tone(0,.36,.17,160,[[.044,590],[.074,434],[.12,510]],'triangle',.019);
    puff(.045,.72,.105,540,2600,.19);
    tone(.052,.86,.056,460,[[.22,1170],[.35,1240],[.58,680],[.825,204]],'sine',.24,.39);break;
   case 'splash':
    tone(0,.38,.20,370,[[.053,105],[.19,69]],'sine',.013);
    puff(0,.55,.31,700,250,.02);puff(.03,.6,.19,3400,830,.052);
    puff(.065,.53,.108,800,2650,.118);
    pop(.112,534,.113);pop(.197,866,.085);pop(.31,1190,.052);break;
   case 'drop':{
    const f=[485,720,535,870,654,405,790][drops++%7];
    const v=gap<.16?.074:.106;
    puff(0,.27,v*.84,1120+f,380,.018);
    tone(.008,.145,v,f*.54,[[.04,f],[.09,f*1.34]],'sine',.019);
    if(drops%3===1)pop(.056,f*1.48,v*.63);
    break
   }
   case 'surface':
    pop(0,348,.155);pop(.093,630,.106);
    puff(.025,.24,.095,820,2200);break;
   case 'finish':
    puff(0,.33,.145,850,3800);pop(0,398,.174);
    tone(.036,.39,.095,365,[[.088,1050],[.145,930]],'triangle',.071);
    glint(.146,1330,.077);glint(.215,1900,.048);break
  }
 }
 return {play,mute(){
  out.gain.setTargetAtTime(0,ctx.currentTime,.003);
  setTimeout(()=>out.disconnect(),55)
 }}
}
let audio,bank;
function unlock(){
 if(!window.AudioContext||$('#audio').getAttribute('aria-pressed')!=='true')return;
 audio??=new AudioContext();
 if(audio.state==='suspended')audio.resume();
 bank??=makeEffects(audio)
}
function se(name,id){bank?.play(name,id)}
$('#audio').onclick=e=>{
 const button=$('#audio'),enabled=button.getAttribute('aria-pressed')!=='true';
 if(e.detail)button.blur();
 button.setAttribute('aria-pressed',String(enabled));
 $('#audio use').setAttribute('href',enabled?'#aud':'#silent');
 if(enabled){unlock();se('tap')}
 else{bank?.mute();bank=null}
};
