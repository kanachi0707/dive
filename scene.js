"use strict";
let island,sea,camera,zoom;
const depth=.78;
function setSea(){
 sea=layer(()=>{
  water(0,H,W);
  if(stage.number===9){
   rect(0,0,W,H,gradient(0,H,"#142464","#493d98","#234891"));auroraBand(W,H*.35);auroraBand(W,H*.91)
  }
  for(let i=0;i<11;i++)floe(W*rand(i*19),H*rand(i+52),(.31+rand(i)*.7)*min(1,W/630))
 })
}
function cameraStep(dt){
 const diving=mode==='dive',f=diving?clamp(diveTime/.9):0;
 const normal=min(1.55,max(.52,min(W/1090,H/655)*1.08,W/1390,H/1200));
 const team=followers();
 // Use both edges so a tie for the furthest bird cannot flip the camera.
 let left=0,right=0;
 for(const p of team){
  const offset=p.x-player.x;
  left=min(left,offset);right=max(right,offset)
 }
 const shift=clamp((max(-left,right)-140)/195);
 const targetZoom=mix(normal,min(normal,W/624),shift)*(1-clamp((team.length-18)/85)*.28);
 const nextZoom=mix(targetZoom,min(W/818,H/650,1.9),f);
 zoom=camera&&!diving&&dt>0?mix(zoom,nextZoom,1-Math.exp(-dt*9)):nextZoom;
 const x=mix(player.x+mix(min(52,W*.075/zoom),(left+right)*.32,shift),lip+205,f),y=mix(player.y,mid-38,f);
 if(!camera)camera={x,y};
 camera.x=mix(camera.x,x,1-Math.exp(-dt*8));
 camera.y=mix(camera.y,y,1-Math.exp(-dt*9))
}
function newBadge(x,top){
 const s=clamp(zoom,.84,1.2)/zoom;
 at(x,top-17*s,s);
 const bubble='M-14 -10H14A10 10 0 0 1 14 10H4L0 14L-4 10H-14A10 10 0 0 1-14 -10Z';
 c.lineJoin='round';
 shape(bubble,'#d93259','#fff',2.4);
 textAt('New!',0,-.7,13,'white');
 end()
}
function drawActor(p){
 const me=p===player,sz=actorSize(p),x=p.x,y=p.y*depth;
 const useFrames=mode==='play'||mode==='dive';
 if(p.pose){drawSwimmer(p.pose,x,y+85,useFrames);return}
 const phase=me?player.step:t*15+p.phase;
 const walk=me?(p.moving?sin(phase):0):sin(phase)*(p.stride||0);
 const jump=p.hop?sin(p.hop/.36*PI)*20:0;
 if(!me&&p.id===HAWK)shine(x+24,y-70,9+5*sin(t*4),'#ffae31');
 const by=y-.5*sz-abs(walk)*4-jump;
 const poseIdle=me||p.joined||p.waiting?p.idle:0;
 bird(me?-1:p.id,x,by,sz,p.dir,walk,me||p.id>=4?0:walk*.09,false,jump?'happy':sin(t*2.4+(p.phase||0))>.995?'blink':'',p.item,p.stride,null,poseIdle,useFrames);
 if(mode==='play'&&!me&&isNewFriend(p))newBadge(x,y-sz*(p.item==null?1.05:1.24));
 if(mode==='play'&&p.joined&&dist(p,player)>warning){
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
// The contact shadow and ring sit on the ground, below every bird.
// Cache them together at 3x for the few sizes used by the game.
const groundMarks=new Map();
function drawGround(p){
 const size=actorSize(p),x=p.x,y=p.y*depth;
 const mark=(a,b)=>{
  contact(a,b+1,size);
  if(p.joined)oval(a,b,size*.47,size*.18,null,0,'#20bdac',2.8)
 };
 if(mode!=='play'&&mode!=='dive'){mark(x,y);return}
 const key=size*2+Number(!!p.joined),w=Math.ceil(size*.62)*2,h=Math.ceil(size*.23)*2;
 let image=groundMarks.get(key);
 if(!image){
  image=document.createElement('canvas');
  image.width=w*3;image.height=h*3;
  const old=c,ctx=image.getContext('2d');
  if(!ctx){mark(x,y);return}
  try{c=ctx;c.scale(3,3);mark(w/2,h/2)}finally{c=old}
  groundMarks.set(key,image)
 }
 c.drawImage(image,x-w/2,y-h/2,w,h)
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
 drawChannels();drawLanterns();drawTrail();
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
 // Raised ice covers the ground marks and birds behind it. Long walls can
 // cross the viewport even when their starting point is off screen.
 if(island.maze)objects.push(...island.maze);
 for(let y of [mid-141,mid+143])objects.push(scenery(lip-90,y,58,152,()=>flag(lip-128,y*depth)));
 // Shadows and rings sit on the snow, below every character in the flock.
 const reachX=W/zoom/2+180,reachY=(H/zoom/2+300)/depth;
 const visible=(x,y,u=x,v=y)=>u>camera.x-reachX&&x<camera.x+reachX&&v>camera.y-reachY&&y<camera.y+reachY;
 for(const p of birds){
  const y=p.y+(p.flying?230:0);
  if(!visible(p.x,y))continue;
  if(!p.pose)drawGround(p);
  objects.push({x:p.x,y,draw:()=>drawActor(p)})
 }
 objects.sort((a,b)=>a.y-b.y).forEach(obj=>{
  if(visible(obj.x,obj.y,obj.u,obj.v))obj.draw()
 });
 if(mode==='play'){
  at(player.x,player.y*depth-actorSize(player)*.5-63+3*sin(t*4));
  shape('M-11 -5H11L0 7Z','#fc516b','#fff',3.3);end()
 }
 effects.forEach(drawEffect);end();drawWeather();snow(t,47);
 if(mode==='play'){
  miniMap(player,flock);
  if(stick){
   oval(stick.x,stick.y,50,50,'#277cb049',0,'#fff',3);
   oval(stick.x+stick.dx*40,stick.y+stick.dy*40,19,19,'#fff',0,'#235390',2)
  }
 }
}

// A quiet tableau behind the final results.
function endingScene(celebrating=false){
 return layer(()=>{
  const horizon=H*.66;
  rect(0,0,W,H,gradient(0,horizon,'#171c51','#4251a0','#a78adb','#ffddae'));
  auroraBand(W,horizon*.5);
  for(let i=0;i<13;i++)mountain(i*W/12,horizon,.4+rand(i)*H/930,'#aca4e9','#6e7dc8');
  rect(0,horizon,W,H-horizon,gradient(horizon,H,'#93cff8','#234a96'));
  for(let i=0;i<100;i++)oval(W*rand(i+15),horizon+rand(i+133)*(H-horizon),rand(i)*50,2,'#f8edff75');
  if(celebrating){
   const s=min(W/600,H/680),y=H*.8;
   floe(W/2,y,3.6*s);
   for(const [id,x,size,item] of [[-1,0,205,null],[4,-148,122,22],[5,148,122,23]]){
    bird(id,W/2+x*s,y-(size*.5+9)*s,size*s,0,0,0,false,'',item,0,null,poseDelay+.33)
   }
   return
  }
  for(let j=0;j<2;j++){
   const center=W*(j?.84:.16),s=min(W/1220,H/780);
   floe(center,H*.81,2.6*s);
   for(let i=0;i<3;i++){
    const id=[[0,-1,4],[5,3,2]][j][i],size=i===1?156:85;
    bird(id,center+(i-1)*104*s,H*.804-size*s*.5,size*s,0,0,0,false,'happy',id===4?22:id===5?23:null,0,null,poseDelay+.33)
   }
  }
 })
}
function renderEnding(now){
 c.drawImage(bg,0,0,W,H);
 for(let i=0;i<(W<600?36:80);i++){
  const size=1+rand(i)*min(6,W/95);
  shine(rand(i+90)*W,rand(i+50)*H*.6,size*(1+.6*sin(now*.002+i)),i%3?'white':'#ffe481',.15)
 }
 snow(now*.0004,42)
}
