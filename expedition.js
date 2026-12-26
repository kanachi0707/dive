"use strict";
const firstIsland={shore,obstacles,pools,spawn};
const HAWK=6;
kinds.push({name:'ホーク',pt:500,base:'#ff7038',speed:162});
let stage=voyage[0],channels=[],storm=0,hasHawk=false;
const regular=team=>team.filter(p=>p.id!==HAWK);
function teamLabel(team,guestName=kinds[HAWK].name){
 const n=regular(team).length;
 return [n?n+'羽':'',team.some(p=>p.id===HAWK)?guestName:''].filter(Boolean).join('＋')
}
const allTogether=team=>regular(team).length===stage.total;
const numberOf=n=>String(n).padStart(2,'0');
const stageHints=[
 '近づいて仲間にしよう！　ゴールは右の赤い旗',
 '雪原がちょっと広くなったよ',
 '集合を押したまま歩くと滑らないよ',
 '氷の迷路だよ。迷ったら3秒止まってみよう',
 '吹雪がやむまで岩かげでひと休み',
 '矢印の前で待つと流氷が迎えに来るよ',
 '氷の橋がつながったら歩こう',
 '流氷の次は氷の橋。旗で仲間を待たせられるよ',
 '上は光の雪道、下は流氷と氷の橋',
 '最後の雪原！ 旗で仲間を待たせられるよ'
];
function configureStage(n){
 stage=voyage[n-1];
 const sy=n===10?1.74:1,sx=stage.area/sy;
 lip=Math.round(2510*sx);mid=Math.round(760*sy);
 const scale=([x,y,...rest])=>[x*sx,y*sy,...rest];
 shore=firstIsland.shore.map(scale);
 // Retain the original launch width and height at the edge of the large island.
 shore[12]=[lip,mid-142];shore[13]=[lip,mid+142];
 channels=[];storm=0;
 function waterGap(type,ratio,y){
  const x=Math.round(lip*ratio);
  channels.push({type,x,left:x-175,right:x+175,y,top:n===9?545:0,bottom:mid*2,
   phase:0,open:0,boat:x,ride:null})
 }
 if(n===6||n===8||n===9)waterGap('floe',n===6?.48:.302,n===9?965:mid);
 if(n>=7&&n<=9)waterGap('bridge',n===7?.5:.645,n===9?965:mid);
 const clear=(x,y,pad)=>channels.every(g=>y<g.top-pad||x<g.left-pad||x>g.right+pad);
 obstacles=n===10?[]:firstIsland.obstacles.map(scale).filter(([x,y])=>clear(x,y,270));
 pools=firstIsland.pools.map(scale).filter(([x,y,w])=>clear(x,y,w+95));
 walls=n===4?iceMaze:[];
 if(n===3)pools.push([lip*.43,570,310,167],[lip*.66,1035,265,148]);
 if(n===4){
  obstacles=[];
  pools=[[650,1020,95,103],[1040,1200,122,67],[1530,305,148,68],[2050,770,90,119],[2700,570,94,63]]
 }
 if(n===5||n===9){
  obstacles=[];
  const addWall=(x,y,steps)=>{for(let j=0;j<steps;j++)obstacles.push([Math.round(x*lip),y+j*92,64])};
  if(n===5){
   addWall(.23,376,3);addWall(.33,910,4);addWall(.48,520,4);addWall(.63,1030,3);addWall(.71,340,4);
   addWall(.82,830,2)
  }else{
   addWall(.18,770,4);addWall(.48,1090,3);addWall(.79,635,3);
   for(const x of [.26,.39,.56,.71])obstacles.push([x*lip,234,52]);
   pools=[]
  }
 }
 spawn=n<=2?firstIsland.spawn.map(scale):[];
 let seed=100*n;
 function nextSpot(accept){
  for(let j=0;j<6000;j++){
   const x=190+rand(++seed)*(lip-550),y=mid*(.28+rand(++seed)*1.43);
   if(!inside(x,y)||!clear(x,y,105)||hypot(x-305,y-mid)<125)continue;
   const p={x,y};keepOnSnow(p,65);
   if(p.x!==x||p.y!==y||spawn.some(([u,v])=>(x-u)**2+(y-v)**2<106**2))continue;
   if(!accept||accept(x,y))return [x,y]
  }
  throw Error('No safe placement in stage '+n)
 }
 function place(id,item=null){spawn.push([...nextSpot(),id,item])}
 if(n>2)spawn.push([455,mid,0]);
 // The two detective outfits are clues at the ends of side passages.
 if(n===4)spawn.push([690,313,4,10],[1705,1225,5,11]);
 if(n===9)spawn.push([lip*.48,379,3]);
 for(let id=0;id<6;id++){
  const count=stage.counts[id],existing=spawn.filter(p=>p[2]===id);
  if(id<4){
   for(let j=existing.length;j<count;j++)place(id)
  }else for(let j=0;j<count;j++){
   const item=j===0?null:(j-1)*2+id-4;
   if(!existing.some(p=>p[3]===item))place(id,item)
  }
 }
 // Roll once for the visit, then choose exactly one spot on a hit.
 hasHawk=Math.random()<1/20;
 if(hasHawk){
  // Continue the stage seed so the first spot and regular flock stay unchanged.
  const spots=[nextSpot()];
  const zone=x=>Math.floor(x*3/lip);
  while(spots.length<3){
   spots.push(nextSpot((x,y)=>spots.every(([u,v])=>zone(x)!==zone(u)&&hypot(x-u,y-v)>lip*.2)))
  }
  const [x,y]=spots[Math.floor(Math.random()*spots.length)];
  spawn.push([x,y,HAWK,null])
 }
}
// A discovery lasts across attempts, independently of scores and stars.
const metKey='micchiDive:met:v1',met=new Set();
function readDiscoveries(){
 try{
  const saved=JSON.parse(localStorage.getItem(metKey));
  if(Array.isArray(saved))for(const key of saved){
   if(typeof key==='string'&&/^[0-6]:(?:[0-9]{1,2})?$/.test(key))met.add(key)
  }
 }catch{}
}
readDiscoveries();
function rememberFriend(q){
 if(met.has(q.look))return;
 readDiscoveries();
 met.add(q.look);
 try{localStorage.setItem(metKey,JSON.stringify([...met]))}catch{}
}
function isNewFriend(q){
 if(q.joined||q.waiting||met.has(q.look))return false;
 if(q.id===HAWK)return true;
 const debut=q.item==null?1:newChicks[q.item-ornaments.length]?.stage??1;
 return debut===stage.number
}
const saveKey='micchiDive:progress:v2';
function loadBook(){
 let records=[],legacy=0,stars=[];
 try{
  records=JSON.parse(localStorage.getItem(saveKey))||[];
  legacy=Number(localStorage.getItem('micchiDiveBest'));
  stars=JSON.parse(localStorage.getItem('micchiDiveMissions:1'))||[]
 }catch{}
 let unlocked=true;
 return voyage.map((v,i)=>{
  const old=records?.[i];
  const valid=(value,cap)=>Number.isSafeInteger(value)&&value>0&&value<=cap&&value%10===0;
  const best=unlocked?max(valid(old?.best,v.maxScore+kinds[HAWK].pt)?old.best:0,
   i===0&&valid(legacy,v.maxTeamScore)?legacy:0):0;
  const earned=[0,1,2].map(j=>!!best&&(old?.stars?.[j]===true||(i===0&&stars?.[j]===true)));
  unlocked=best>0;
  return {best,stars:earned}
 })
}
const book=loadBook();
const sumBest=()=>book.reduce((s,r)=>s+r.best,0);
const sumStars=()=>book.reduce((s,r)=>s+r.stars.filter(Boolean).length,0);
const unlockedStage=()=>min(voyage.length,book.filter(r=>r.best>0).length+1);
function refreshRecords(){
 const disk=loadBook();
 book.forEach((row,i)=>{
  row.best=max(row.best,disk[i].best);
  row.stars=row.stars.map((ok,j)=>ok||disk[i].stars[j])
 });
 $('.record').textContent=sumBest().toLocaleString('ja-JP');
 $('#home-stars').textContent=sumStars()+' / 30'
}
function saveResult(points,stars,team){
 refreshRecords();
 const row=book[stage.number-1],improved=points>row.best;
 const previous={...row};
 row.best=max(row.best,points);
 row.stars=row.stars.map((ok,i)=>ok||stars[i]);
 try{localStorage.setItem(saveKey,JSON.stringify(book))}catch{$('#save-warning').hidden=false}
 const guestStrayed=flock.some(q=>q.id===HAWK&&q.strayed);
 playLog.record(stage.number,previous,points,stars,team,guestStrayed);
 refreshRecords();
 return improved
}
