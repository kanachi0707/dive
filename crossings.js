"use strict";
const riding=()=>channels.find(g=>g.ride);
const parked=()=>flock.filter(p=>p.waiting);
const party=()=>flock.filter(p=>p.joined||p.waiting);
function waitAtFlag(){
 if(mode!=='play'||!nearEdge()||panel.open)return;
 const team=followers();
 if(!team.length)return;
 const base=parked().length;
 team.forEach((q,i)=>{
  q.waiting=true;q.joined=false;q.moving=false;q.stride=q.hop=0;
  const row=Math.floor((base+i)/10);
  q.x=lip-178-row*29;q.y=mid+((i+base)%10-4.5)*34
 });
 se('tap');updateHUD([]);
 tip('旗で待ってるよ！　残りの子を迎えに行こう',3)
}
function sheltered(p){
 return obstacles.some(([x,y,r])=>p.x<x&&x-p.x<220&&abs(y-p.y)<r+22)
}
function weather(dt,walking){
 if(stage.number!==5&&stage.number!==9)return 0;
 const u=roundTime%8;
 if(u>=2&&u-dt<2)se('gust');
 storm=clamp(min((u-2)/.56,(4.9-u)/.85));
 if(!walking||sheltered(player)||stage.number===9&&(player.y<545||channels.some(g=>abs(g.x-player.x)<340)))return 0;
 return storm
}
function advanceChannels(dt){
 for(const g of channels){
  if(g.ride)continue;
  const near=abs(player.x-g.x)<360&&abs(player.y-g.y)<178;
  g.phase+=dt;
  if(g.type==='bridge'){
   const hold=near||flock.some(p=>abs(p.x-g.x)<198&&abs(p.y-g.y)<153);
   const before=g.open;
   g.open=clamp(g.open+dt*(hold||g.phase%6<3.2?.68:-.7));
   if(g.open===1&&before<1)se('bridge')
  }else{
   const target=g.x+(near?(player.x<g.x?-1:1):sin(g.phase*1.2))*91;
   g.boat+=clamp(target-g.boat,-dt*158,dt*158)
  }
 }
}
function constrainWater(p,prev,dx){
 for(const g of channels){
  if(p.y<g.top-29)continue;
  const L=g.left-32,R=g.right+32;
  if(p.x<=L||p.x>=R)continue;
  if(prev.y<g.top-29&&prev.x>L&&prev.x<R){p.y=g.top-30;continue}
  const lane=abs(p.y-g.y)<103;
  if(g.type==='bridge'&&g.open===1){
   if(lane)continue;
   if(prev.x>L&&prev.x<R){p.y=clamp(p.y,g.y-102,g.y+102);continue}
  }
  const sign=prev.x<g.x?1:-1;
  p.x=sign===1?L:R;p.vx=0;
  if(!lane){tip(p.y<g.y?'↓ 下の矢印から渡ろう':'↑ 上の矢印から渡ろう',.5);continue}
  if(g.type==='bridge'){tip('氷の橋がつながるまで待とう',.45);continue}
  if(abs(g.boat-(g.x-sign*91))>1){tip('流氷が迎えにくるよ',.5);continue}
  if(dx*sign<=0)continue;
  const group=[player,...followers()];
  g.ride={elapsed:0,sign,group:group.map(q=>({q,x:q.x,y:q.y}))};
  tip('みんなで流氷に乗って出発！',1.6);
  se('tap');break
 }
}
function sail(g,dt){
 const r=g.ride;
 r.elapsed+=dt;
 const a=smooth(r.elapsed/.65),b=smooth((r.elapsed-.65)/1.85),d=smooth((r.elapsed-2.5)/.65);
 g.boat=g.x+r.sign*mix(-91,91,b);
 r.group.forEach(({q,x,y},i)=>{
  const angle=i*2.4,f=Math.sqrt(i/r.group.length);
  q.x=mix(mix(x,g.boat+cos(angle)*72*f,a),g.x+r.sign*(258+cos(angle)*48*f),d);
  q.y=mix(mix(y,g.y+sin(angle)*92*f,a),g.y+sin(angle)*145*f,d);
  q.vx=q.vy=q.idle=q.hop=0;q.moving=false;q.stride=0;
  q.walkVx=q.walkVy=0
 });
 if(d===1){g.ride=null;traces=[];tip('到着！',.7)}
}
function guideAcross(q){
 for(const g of channels){
  const lo=g.left-20,hi=g.right+20;
  if(q.y<g.top-17||q.x<=lo||q.x>=hi)continue;
  if(g.type==='bridge'&&g.open===1&&abs(q.y-g.y)<205){
   q.y=clamp(q.y,g.y-107,g.y+107)
  }else if(g.top&&q.y<g.top+100)q.y=g.top-20;
  else q.x=q.x<g.x?lo:hi
 }
}
// A line of sight over a cut in the ice must pass entirely over one safe route.
function crossesWater(q,u,v){
 for(const g of channels){
  const left=g.left-16,right=g.right+16;
  if(max(q.x,q.x+u)<left||min(q.x,q.x+u)>right)continue;
  const a=q.y+v*(u?clamp((left-q.x)/u):0);
  const b=q.y+v*(u?clamp((right-q.x)/u):1);
  if(max(a,b)<=g.top-16)continue;
  if(g.open===1&&max(abs(a-g.y),abs(b-g.y))<=109)continue;
  return true
 }
 return false
}
function drawChannels(mini=false){
 if(!channels.length)return;
 at(0,0,1,0,mini?1:depth);
 const cap=new Path2D();shore.forEach(([x,y])=>cap.lineTo(x,y));cap.closePath();c.clip(cap);
 for(const g of channels){
  const {left,right,y,top}=g;
  const width=right-left;
  rect(left,top,width,2*mid,mini?'#198ece':gradient(top,2*mid,'#166aaa','#17b8e2','#207ed1'));
  if(!mini){
   for(let i=0;i<60;i++)oval(left+14+rand(i*5)*320,top+rand(i+3)*(mid*2-top),6+5*sin(i+t*2),1.8,'#fcffff9a');
   for(const x of [left,right]){
    rect(x-5,top,10,2*mid,'#fff');rect(x,top,5,2*mid,'#84e4ff');
    const sign=x===left?1:-1;
    at(x-sign*53,y,sign,0,1);
    for(let k=-1;k<=1;k++)shape('M-16 '+(k*48-18)+'l20 18 -20 18',null,'#ffac39',10);
    end()
   }
   if(top)rect(left,top,width,10,'white')
  }
  if(g.type==='bridge'){
   if(mini)rect(left,y-95,width,190,'#8ee5ef');
   for(let j=0;j<6;j++){
    const a=clamp(g.open*3-min(j,5-j));
    if(!a)continue;
    at(left+(j+.5)*width/6,y+22*(1-a),1,0,a);
    poly([-30,-126,31,-124,31,126,-29,124],mini?'#fff':gradient(-124,124,'#fff','#99e9fa','#d7feff'),'#eaffff',3);
    if(!mini)shape('M-22 91L21 40M-20 61L21 14M-21 -6L21 -51',null,'#ffffff9c',6);
    end()
   }
  }else{
   at(g.boat,y);
   const iceShape=[-90,-85,-66,-121,44,-123,88,-86,94,71,66,118,-57,124,-92,66];
   at(0,16);poly(iceShape,'#51bfe4');end();
   poly(iceShape,'#ddfcff','#fff',7);
   if(!mini){oval(-15,24,30,9,'#b6eef6');shine(48,-79,14)}
   end()
  }
 }
 end()
}
function drawLanterns(){
 if(stage.number===9){
  for(let x=420;x<lip-220;x+=160){
   const y=(390+sin(x*.008)*34)*depth;
   oval(x,y,18,10,'#ffce4c60');oval(x,y,8,6,'#fff6a7',0,'#f5b83f',2)
  }
 }
}
function drawWeather(){
 if(!storm)return;
 at(0,0);c.globalAlpha=storm;
 rect(0,0,W,H,'#eafaff35');
 for(let j=1;j<105;j++){
  const x=(W+100)*(1-(rand(j)+roundTime*(.6+rand(j*7)))%1)-50;
  oval(x,H*rand(j+20),rand(j*2)*39+5,1.4,'#ffffffce',-.15)
 }
 end()
}

// Route hints use the same coastline and obstacle radii as the player.
// A moving crossing is traversable in the plan because either bank can call it.
let trail=[],walkGrid=null;
function routeHint(){
 const destination=party().length?{x:lip-69,y:mid}:flock.reduce((a,b)=>dist(player,a)<dist(player,b)?a:b);
 const step=40,width=Math.ceil(lip/step)+2;
 walkGrid??=Array.from({length:width*(Math.ceil(mid*2/step)+2)},(_,i)=>{
  const x=i%width*step,y=Math.floor(i/width)*step;
  if(!inside(x,y))return null;
  const p={x,y,i};keepOnSnow(p,43);
  if(p.x!==x||p.y!==y)return null;
  if(channels.some(g=>x>g.left-60&&x<g.right+60&&y>g.top-55&&abs(y-g.y)>35))return null;
  return p
 });
 function closest(pos){
  let best,d=Infinity;
  for(const p of walkGrid){
   if(p&&dist(pos,p)<d){best=p;d=dist(pos,p)}
  }
  return best
 }
 const start=closest(player),goal=closest(destination);
 const queue=[start],prev=new Map([[start,null]]);
 for(const p of queue){
  if(p===goal)break;
  for(const dir of [1,-1,width,-width,width+1,width-1,1-width,-1-width]){
   const q=walkGrid[p.i+dir];
   if(q&&!prev.has(q)){prev.set(q,p);queue.push(q)}
  }
 }
 trail=[];
 if(!prev.has(goal))return;
 for(let p=goal;p;p=prev.get(p))trail.unshift(p)
}
function drawTrail(){
 if(mode!=='play'||!trail.length)return;
 for(let i=1;i<trail.length&&i<20;i++){
  const p=trail[i],prev=trail[i-1];
  if(dist(player,p)<55||channels.some(g=>p.y>g.top&&p.x>g.left&&p.x<g.right))continue;
  const a=Math.atan2((p.y-prev.y)*depth,p.x-prev.x);
  at(p.x,p.y*depth,1,a);
  c.globalAlpha=.6+.32*cos(t*4-i*.64);
  if(i%4===0)shape('M-7 -9L4 0L-7 9',null,'#ec8424',5);
  else{
   const dy=i%2?-7:7;
   oval(0,dy,8,5,'#ffae37',0,'#fff',1.5);
   for(let j=-1;j<=1;j++)oval(8-abs(j)*2,dy+j*4,2.5,2,'#ec952b')
  }
  end()
 }
}
function auroraBand(width,y){
 for(let x=0;x<width;x+=4){
  const base=y+sin(x/156)*49+cos(x/265)*66;
  const top=base-190-26*sin(x/21);
  rect(x,top,4,base-top,gradient(top,base,'#ab4bff00','#938aff40','#69f5d273','#aaffed0d'))
 }
 for(let j=0;j<160;j++)shine(rand(j+173)*width,y-194+rand(j+3)*245,rand(j)*6+1,'#fffffff0')
}
