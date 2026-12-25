"use strict";
let island,sea,camera,zoom;
const depth=.78;
function setSea(){
 sea=layer(()=>{
  water(0,H,W);
  for(let i=0;i<11;i++)floe(W*rand(i*19),H*rand(i+52),(.31+rand(i)*.7)*min(1,W/630))
 })
}
function cameraStep(dt){
 const diving=mode==='dive',f=diving?clamp(diveTime/.9):0;
 const normal=min(1.55,max(.52,min(W/1090,H/655)*1.08,W/1390,H/1200));
 const team=followers();
 const lag=team.reduce((worst,p)=>abs(p.x-player.x)>abs(worst)?p.x-player.x:worst,0);
 const shift=clamp((abs(lag)-140)/195);
 const targetZoom=mix(normal,min(normal,W/624),shift);
 zoom=mix(targetZoom,min(W/818,H/650,1.9),f);
 const x=mix(player.x+mix(min(52,W*.075/zoom),lag*.32,shift),lip+205,f),y=mix(player.y,mid-38,f);
 if(!camera)camera={x,y};
 camera.x=mix(camera.x,x,1-Math.exp(-dt*8));
 camera.y=mix(camera.y,y,1-Math.exp(-dt*9))
}
function drawActor(p){
 const me=p===player,sz=actorSize(p),x=p.x,y=p.y*depth;
 if(p.pose){drawSwimmer(p.pose,x,y+85);return}
 const phase=me?player.step:t*15+p.phase;
 const walk=p.moving?sin(phase):.15*sin(phase*.2+t*3);
 const jump=p.hop?sin(p.hop/.36*PI)*20:0;
 contact(x,y+1,sz);
 if(!me&&p.joined)oval(x,y,sz*.47,sz*.18,null,0,'#20bdac',2.8);
 const by=y-.5*sz-abs(walk)*4-jump;
 bird(me?-1:p.id,x,by,sz,p.dir,walk,me||p.id>=4?0:walk*.09,false,jump?'happy':sin(t*2.4+(p.phase||0))>.995?'blink':'',p.item,p.stride,null,p.idle);
 if(mode==='play'&&me){
  at(x,by-63+3*sin(t*4));shape('M-11 -5H11L0 7Z','#fc516b','#fff',3.3);end()
 }else if(mode==='play'&&p.joined&&dist(p,player)>warning){
  oval(x,by-42,12,12,'#ff5b5b',0,'white',2);textAt('!',x,by-43,16,'#fff')
 }
}
function textAt(txt,x,y,size,col,outline){
 c.font=size+'px Pop,sans-serif';c.textAlign='center';c.textBaseline='middle';
 if(outline){c.lineWidth=5;c.strokeStyle=outline;c.strokeText(txt,x,y)}
 c.fillStyle=col;c.fillText(txt,x,y)
}
function drawEffect(e){
 const k=1-e.life/e.full;
 at(e.x,e.y*depth);
 c.globalAlpha=clamp(e.life*4);
 if(e.kind==='heart')heart(0,-61-k*45,13);
 if(e.kind==='lost')textAt('…',0,-59-k*27,19,'#344589','#fff');
 if(e.kind==='skid')for(let i=0;i<4;i++)oval(40*k*sin(i*4),-20*k,6,5,'#fff');
 // Dive spray follows each swimmer's entry point.
 if(e.kind==='wave')oval(0,-10,5+350*k,5+270*k,null,0,'#15bda9',6-4*k);
 end()
}
function renderRound(){
 c.drawImage(sea,0,0,W,H);
 for(let i=0;i<35;i++)shine(rand(i)*W,rand(i+42)*H,4+3*sin(i+t*2));
 at(W/2,H/2,zoom);
 c.translate(-camera.x,-camera.y*depth);
 c.drawImage(island,-120,-80*depth,island.width,island.height*depth);
 for(const [x,y,w,h] of pools){
  for(let i=0;i<6;i++)shine(x+w*.7*sin(i*7),y*depth+h*.56*cos(i*2),6+5*sin(t*3+i))
 }
 for(const f of tracks)oval(f.x,f.y*depth,5,3,'rgba(72,153,216,'+f.life*.11+')');
 const birds=[player,...flock];
 // Keep the player and stragglers visible through foreground scenery.
 function scenery(x,y,w,h,draw){
  return {x,y,draw:()=>{
   c.save();
   if(birds.some(p=>abs(p.x-x)<w&&p.y<=y&&p.y>y-h))c.globalAlpha=.43;
   draw();c.restore()
  }}
 }
 const objects=obstacles.map(([x,y,r])=>scenery(x,y,r,2.5*r,()=>crystal(x,y*depth,r*.022)));
 for(let y of [619,903])objects.push(scenery(lip-90,y,58,152,()=>flag(lip-128,y*depth)));
 for(const p of birds)objects.push({x:p.x,y:p.y+(p.flying?230:0),draw:()=>drawActor(p)});
 objects.sort((a,b)=>a.y-b.y).forEach(obj=>{
  if(abs(obj.x-camera.x)<W/zoom/2+180&&abs(obj.y-camera.y)*depth<H/zoom/2+300)obj.draw()
 });
 effects.forEach(drawEffect);end();snow(t,47);
 if(mode==='play'){
  miniMap(player,flock);
  if(stick){
   oval(stick.x,stick.y,50,50,'#277cb049',0,'#fff',3);
   oval(stick.x+stick.dx*40,stick.y+stick.dy*40,19,19,'#fff',0,'#235390',2)
  }
 }
}
