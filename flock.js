"use strict";
const dist=(p,q)=>hypot(p.x-q.x,p.y-q.y);
const nearEdge=()=>player.x>=lip-132&&abs(player.y-mid)<144;
const followers=()=>flock.filter(p=>p.joined);
const sumPts=team=>team.reduce((s,p)=>s+kinds[p.id].pt,0);
const catchRadius=108,loseRadius=355;
const leashFor=count=>loseRadius+max(0,count-18)*2.7;
let warning=262;
let player,flock,effects,tracks,traces,stepTime,callTime,callReady,roundTime,dives,diveTime,score;
function resetRound(){
 player={x:305,y:mid+5,vx:0,vy:0,dir:.3,step:0,idle:0,posed:false};
 flock=spawn.map(([x,y,id,item],i)=>({x,y,id,item,look:id+':'+(item??''),phase:i*2.41,joined:false,dir:sin(i),moving:false,hop:0,idle:0}));
 warning=loseRadius-93;walkGrid=null;trail=[];tracks=[];effects=[];traces=[];stepTime=callTime=callReady=roundTime=score=0;
}
function whistle(){
 if(callReady>0)return;
 callTime=1.8;callReady=3.6;
 fx('wave',player,.85);se('call')
}
function fx(kind,p,life){
 effects.push({kind,x:p.x,y:p.y,life,full:life})
}
function tick(dt){
 roundTime+=dt;stepTime-=dt;callTime=max(0,callTime-dt);callReady=max(0,callReady-dt);
 advanceChannels(dt);
 if(riding()){sail(riding(),dt);return}
 let [dx,dy]=direction();
 const wind=weather(dt,dx||dy);
 const slow=calling(),sliding=!slow&&pools.some(([x,y,w,h])=>hypot((player.x-x)/w,(player.y-y)/h)<.97);
 if(slow&&callReady===0)whistle();
 const speed=slow?111:sliding?365:212,accel=1-Math.exp(-dt*(sliding?3.3:17));
 const p=player;
 p.vx=mix(p.vx,dx*speed-wind*(slow?46:108),accel);p.vy=mix(p.vy,dy*speed,accel);
 const prev={x:p.x,y:p.y};
 p.x+=p.vx*dt;p.y+=p.vy*dt;keepOnSnow(p,32);
 if(!inside(p.x,p.y))Object.assign(p,prev);
 constrainWater(p,prev,dx);if(riding())return;
 p.moving=dist(p,prev)>dt*18;
 if(sliding&&p.moving&&!p.sliding)se('skid');
 p.sliding=sliding&&p.moving;
 if(p.moving){
  if(trail.length&&dist(p,trail[0])>180)trail=[];
  p.step+=dt*13;p.dir=mix(p.dir,dx*.86,dt*10);
  if(stepTime<=0){
   const side=sin(p.step)>0?8:-8;
   stepTime=.115;tracks.push({x:p.x-side*dy,y:p.y+side*dx,life:3});
   if(sliding)fx('skid',p,.48)
  }
  if(!traces.length||dist(p,traces[0])>18){traces.unshift({...prev});traces.length=min(traces.length,55)}
 }else p.dir*=1-dt*6;
 tracks=tracks.filter(f=>(f.life-=dt)>0);
 let lost=0,changed=false,alarm=false;
 const leash=leashFor(followers().length);
 warning=leash-93;
 // Let a resting group settle instead of pulling it inward against its
 // own separation forces. Ice momentum and directional input wake it up.
 const resting=!dx&&!dy&&p.idle>.18&&abs(p.vx)+abs(p.vy)<3;
 let settled=resting;
 for(const q of flock){
  if(q.waiting)continue;
  q.prevX=q.x;q.prevY=q.y;
  const d=dist(p,q);
  q.hop=max(0,q.hop-dt);
  if(!q.joined){
   if(d>catchRadius)continue;
   q.joined=true;rememberFriend(q);q.hop=.36;changed=true;fx('heart',q,.85);se('join',min(q.id,5));
   if(q.id===HAWK)tip('ホークが仲間になった！　＋500 pt',2.5)
  }
  if(d>leash){
   q.joined=false;q.strayed=true;changed=true;lost++;fx('lost',q,1.05);continue
  }
  if(d>warning)alarm=true;
  if(resting&&q.hop===0&&q.idle>=.16&&d<warning){
   // Relax the last small overlaps before suspending the pair checks.
   if(q.idle<.36)settled=false;
   continue
  }
  settled=false;
  // When the direct path is blocked, walk toward a visible footprint.
  const visible=target=>{
   const u=target.x-q.x,v=target.y-q.y;
   if(channels.length&&crossesWater(q,u,v))return false;
   if(walls.length&&wallBlocks(q,target))return false;
   for(const [x,y,r] of obstacles){
    const a=clamp(((x-q.x)*u+(y-q.y)*v)/(u*u+v*v||1));
    if((q.x+u*a-x)**2+(q.y+v*a-y)**2<(r*.8+13)**2)return false
   }
   return true
  };
  const goal=visible(p)?p:(traces.find(f=>dist(f,q)>20&&visible(f))||p);
  let vx=goal.x-q.x,vy=goal.y-q.y;
  const length=hypot(vx,vy)||1;
  // Keep the rear of a whistled group moving around a corner as the front fans out.
  const catchUp=slow?clamp((d-195)/120):0;
  const pace=kinds[q.id].speed*((callTime>0?1.85:slow?1.35:1)+catchUp*.95);
  const step=min(dt*pace,max(0,length-(goal===p?61:0)));
  if(step>0){
   q.dir=mix(q.dir,vx/length*.84,dt*10);
   q.x+=step*vx/length;q.y+=step*vy/length
  }else q.dir*=1-dt*5
 }
 const team=followers();
 const spacing=team.length>55?42:53;
 // Separate neighbours after steering so they fan out behind the leader.
 const passes=settled?0:team.length>48?2:3;
 for(let pass=0;pass<passes;pass++){
  team.forEach((a,i)=>{
   for(let j=i+1;j<team.length;j++){
    const b=team[j],sq=(a.x-b.x)**2+(a.y-b.y)**2;
    if(sq>=spacing*spacing)continue;
    // Break exact overlaps in two dimensions, including crowded ferry landings.
    if(sq<.01){b.x+=cos(b.phase)*2;b.y+=sin(b.phase)*2;continue}
    const d=Math.sqrt(sq),f=(spacing-d)/d*.48,rx=(a.x-b.x)*f,ry=(a.y-b.y)*f;
    a.x+=rx;a.y+=ry;b.x-=rx;b.y-=ry
   }
   const d=dist(a,p)||.01;
   if(d<58){a.x=p.x+(a.x-p.x)*58/d;a.y=p.y+(a.y-p.y)*58/d}
   keepOnSnow(a,20);guideAcross(a)
  })
 }
 for(const actor of [p,...flock]){
  // Parked friends stay in the party and can pose without rejoining the flock.
  if(actor.waiting){actor.idle+=dt;continue}
  if(actor!==p){
   // Animate net travel after separation. Average the vector so opposite
   // nudges cancel even when a frame ends with a very short physics step.
   const dx=actor.x-actor.prevX,dy=actor.y-actor.prevY;
   actor.walkVx=actor.joined?((actor.walkVx||0)*.08+dx)/(.08+dt):0;
   actor.walkVy=actor.joined?((actor.walkVy||0)*.08+dy)/(.08+dt):0;
   // Once the leader rests, ignore shuffling but let stragglers catch up.
   const threshold=p.idle>.25?(actor.moving?38:62):(actor.moving?18:31);
   actor.moving=actor.walkVx**2+actor.walkVy**2>threshold**2
  }
  actor.stride=clamp((actor.stride||0)+dt*(actor.moving?7:-7));
  const idle=actor.moving||actor.hop>0?0:actor.idle+dt;
  if(actor===p&&actor.idle<poseDelay&&idle>=poseDelay){
   routeHint();
   if(!p.posed){p.posed=true;changed=true}
   se('pose')
  }
  actor.idle=idle
 }
 if(changed)updateHUD(team);
 if(lost){tip('はぐれたよ！ 近づいて迎えに行こう',1.9);se('lost')}
 else if(alarm&&tipTime<=0)tip('はぐれそう！ 笛で集合',.35);
 const atFlag=nearEdge(),ready=atFlag&&(team.length||parked().length);
 if(atFlag&&!ready)tip('ペンギンを連れてこよう',.35);
 $('#jump').hidden=!ready;
 $('#park').hidden=!atFlag||!team.length;
}
function beginDive(){
 if(mode!=='play'||!nearEdge()||!party().length||riding()||panel.open)return;
 release();setMode('dive');se('ready');diveTime=score=0;
 const team=party().sort((a,b)=>dist(a,player)-dist(b,player));
 // Keep the last column clear of the cliff even with a full flock.
 const spacing=min(56,280/max(1,Math.floor((team.length-1)/6)));
 dives=[player,...team].map((p,i)=>{
  const lane=i===0?0:[-.5,1.5,-2.5,.5,-1.5,2.5][(i-1)%6]*33;
  const column=Math.floor((i-1)/6);
  const id=i?p.id:-1;
  const reach=(i?456-column*spacing-abs(lane)*.2:538)-strokes[id+1][3];
  return {p,fromX:p.x,fromY:p.y,lane,launch:.67+(i?.72+i*.115:0),
   reach,y:mid+lane*1.85,wet:false}
 })
}
function actorSize(p){return p===player?90:p.id===HAWK?72:p.id===3||p.id>3?60:54}
function tickDive(dt){
 diveTime+=dt;
 for(const a of dives){
  const p=a.p,time=diveTime-a.launch;
  if(time<0){
   // Queue behind the lip, keeping later rows spread out.
   const walk=clamp(diveTime/a.launch);
   p.x=mix(a.fromX,lip-22,walk);p.y=mix(a.fromY,mid+a.lane,walk);
   p.moving=true;p.stride=1;
   if(p===player)p.step+=dt*13;
   continue
  }
  if(p===player){
   if(!p.pose)se('launch');
   if(time>=emergeTime&&p.pose.elapsed<emergeTime)se('surface')
  }
  p.pose=divePose(p===player?-1:p.id,p.item,time,actorSize(p),a.reach);
  p.x=lip-22+p.pose.dx;
  p.y=mix(mid+a.lane,a.y,smooth(time));p.flying=time<1.13;
  if(time>=entryTime&&!a.wet){
   a.wet=true;se(p===player?'splash':'drop');
   if(p!==player)score+=kinds[p.id].pt
  }
 }
 if(diveTime>=dives[dives.length-1].launch+finishTime)finish()
}
