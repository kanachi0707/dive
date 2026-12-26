"use strict";
let mid=760,lip=2510;
// Shared by collision, sight lines, the snow surface and the minimap.
// Each segment runs left to right or top to bottom, with rounded caps.
const wallRadius=42;
const iceMaze=[
 [515,466,515,1046],[515,466,855,466],
 [855,125,855,756],[855,756,1195,756],[855,1046,855,1402],
 [1195,466,1535,466],[1535,466,1535,1416],[1195,1046,1875,1046],
 [1875,117,1875,756],[2215,466,2215,1046],[2215,466,2555,466],
 [2555,756,2555,1362]
];
let walls=[];
let obstacles=[
 [310,410,62],[595,1000,61],[724,534,58],[924,1240,69],[1060,790,66],
 [1255,325,78],[1540,997,64],[1660,544,50],[1850,1268,66],
 [2000,823,69],[2030,329,61],[2224,1040,48]
];
let pools=[[790,803,157,80],[1225,1110,175,91],[1570,322,148,74],[1780,735,147,77],[506,1260,109,55],[2139,547,99,57]];
let spawn=[
 [455,730,0],[519,812,0],[610,676,1],[280,944,0],[212,1103,2],
 [406,507,0],[520,329,1],[682,256,2],[946,347,0],[989,472,0],
 [777,1095,1],[770,1310,0],[369,1309,3],[1123,986,0],[1154,1308,2],
 [1210,620,1],[1378,752,0],[1534,589,0],[1415,443,2],[1396,218,3],
 [1783,325,1],[1912,449,0],[1856,606,0],[1770,939,2],[1695,1080,1],
 [1541,1275,0],[2075,1184,3],[2155,943,0],[2145,687,1],[2222,480,0],
 [411,844,4,0],[564,608,5,1],[889,1128,4,2],
 [1140,561,5,3],[1815,790,4,4],[2025,1065,5,5],
 [394,677,4,null],[335,889,5,null]
];
let shore=[
 [40,390],[174,199],[496,130],[710,98],[1011,164],[1376,73],[1580,112],[1750,182],[1976,135],[2208,213],[2328,433],[2335,556],[lip,618],[lip,902],[2348,966],[2320,1188],[2244,1335],[1886,1421],[1615,1398],[1391,1463],[1193,1428],[969,1464],[791,1410],[437,1450],[205,1376],[73,1210],[122,1002],[56,864],[91,659],[35,505]
];
// Use the same shoreline for the map, the cliff and collision checks.
function inside(x,y){
 let hit=false;
 for(let i=0,j=shore.length-1;i<shore.length;j=i++){
  const [a,b]=shore[i],[u,v]=shore[j];
  if((b>y)!=(v>y)&&x<(u-a)*(y-b)/(v-b)+a)hit=!hit
 }
 return hit
}
function keepOnSnow(p,r){
 // Round the inside bends around their vertex. At an outer corner both
 // adjacent edges may need to push the centre back onto the snow.
 for(let pass=0;pass<6;pass++){
  let limit=r*r-1e-7,ax,ay,nx,ny;
  for(let i=0;i<shore.length;i++){
   const [x,y]=shore[i],[u,v]=shore[(i+1)%shore.length],dx=u-x,dy=v-y;
   const f=clamp(((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy));
   const qx=x+dx*f,qy=y+dy*f,d2=(p.x-qx)**2+(p.y-qy)**2;
   if(d2<limit){limit=d2;ax=qx;ay=qy;nx=-dy;ny=dx}
  }
  if(ax===undefined)break;
  if(limit>1e-10&&inside(p.x,p.y)){nx=p.x-ax;ny=p.y-ay}
  const scale=r/hypot(nx,ny);
  p.x=ax+nx*scale;p.y=ay+ny*scale
 }
 for(const [x,y,s] of obstacles){
  const d=hypot(p.x-x,p.y-y),gap=s*.8+r*.78;
  if(!d){p.x=x+gap;continue}
  if(d<gap){p.x=x+(p.x-x)/d*gap;p.y=y+(p.y-y)/d*gap}
 }
 for(const [x,y,u,v] of walls){
  const gap=wallRadius+r;
  if(p.x<x-gap||p.x>u+gap||p.y<y-gap||p.y>v+gap)continue;
  const dx=p.x-clamp(p.x,x,u),dy=p.y-clamp(p.y,y,v),d=hypot(dx,dy);
  if(d===0){if(x===u)p.x+=gap;else p.y+=gap}
  else if(d<gap){p.x+=dx*(gap/d-1);p.y+=dy*(gap/d-1)}
 }
}
function wallBlocks(p,q){
 const dx=q.x-p.x,dy=q.y-p.y,len=dx*dx+dy*dy||1,r=wallRadius+13;
 function nearEnd(x,y){
  const t=clamp(((x-p.x)*dx+(y-p.y)*dy)/len);
  return (p.x+t*dx-x)**2+(p.y+t*dy-y)**2<r*r
 }
 for(const [x,y,u,v] of walls){
  if(max(p.x,q.x)<x-r||min(p.x,q.x)>u+r||max(p.y,q.y)<y-r||min(p.y,q.y)>v+r)continue;
  if(nearEnd(x,y)||nearEnd(u,v))return true;
  const t=x===u?clamp((x-p.x)/(dx||1)):clamp((y-p.y)/(dy||1));
  const a=p.x+t*dx,b=p.y+t*dy;
  if((a-clamp(a,x,u))**2+(b-clamp(b,y,v))**2<r*r)return true
 }
 return false
}
function ice(x,y,a,b){
 at(x,y,a/100,0,b/58);
 const path=new Path2D('M-98 0C-105 -26 -64 -49 -33 -48C-18 -47 -15 -61 31 -56S87 -31 97 -8S90 30 62 34C30 38 39 61 -20 55S-90 43 -98 0');
 paint(path,gradient(-58,58,'#63d1f5','#a4f5ff','#68d2ff'),'#fff',7);
 c.clip(path);
 for(let i=0;i<42;i++)oval(rand(i+58)*200-100,rand(i+97)*110-55,rand(i)*12,1,'#ffffff70');
 for(let a of [-97,-79,-20,50,74])poly([a-70,70,a+70,-70,a+84,-70,a-56,70],'#ffffff52');
 end()
}
function drawMaze(part='wall'){
 const path=new Path2D();
 for(const [x,y,u,v] of walls){path.moveTo(x,y);path.lineTo(u,v)}
 const stroke=(offset,width,color)=>{
  at(0,offset);paint(path,null,color,width);end()
 };
 const width=wallRadius*2;
 if(part==='mini'){stroke(0,width+6,'#438ccd');return}
 if(part==='shadow'){stroke(10,width+17,'#438ac838');return}
 // A continuous face and snow cap keep the junctions legible at a distance.
 stroke(0,width+6,'#2a8bc9');
 stroke(-5,width+1,'#469fea');
 stroke(-20,width,'#52c5fa');
 stroke(-36,width,'#71e4ff');
 for(const [x,y,u,v] of walls){
  at(x,y);
  const n=Math.ceil((u-x)/52);
  for(let j=0;j<n;j++){
   const a=(u-x)*j/n,b=(u-x)*(j+1)/n;
   poly([a,0,b,0,b-5,41,a+4,41],j%2?'#caffff87':'#eeffff54');
   poly([a,0,b-6,0,a+4,41],'#217add44')
  }
  end()
 }
 stroke(-49,width+3,'#fff');
 stroke(-49,width-6,'#9be8ff');
 stroke(-52,width-14,'#d1fbff');
 stroke(-56,width-23,'#efffff');
 for(const [x,y,u,v] of walls){
  at(x,y-54,1,x===u?PI/2:0);
  const length=u-x+v-y;
  for(let a=54;a<length-36;a+=88){
   const k=rand(a+x+y);
   poly([a-25,-30,a+6,-30,a-8,29,a-30,29],'#b7efff8c');
   poly([a-9,29,a+7,-31,a+22,29],'#8cdeff66');
   if(k>.63)shine(a+26,k*30-15,9,'#fff');
   else oval(a+28,12-k*36,7,3,'#8bddef88')
  }
  end()
 }
 for(const [x,y] of [[515,466],[855,756],[1535,1046],[2215,466],[2555,756]]){
  crystal(x,y-50,.72)
 }
}
// Cache narrow pieces of the same continuous artwork, including the crystal
// tips. Neighbouring pieces share the junction so there are no seams at turns.
function mazePieces(coast){
 const ground=c,pad=wallRadius+6,top=120;
 return walls.map(([x,y,u,v])=>{
  const tile=document.createElement('canvas'),left=x-pad,up=y-top;
  tile.width=u-x+2*pad;tile.height=v-y+top+pad;
  c=tile.getContext('2d');
  c.translate(-left,-up);c.clip(coast);drawMaze();c=ground;
  return {x,y,u,v,draw:()=>c.drawImage(tile,left,up*depth,tile.width,tile.height*depth)}
 })
}
function worldMap(separateWalls=false){
 const old=c,map=document.createElement('canvas');
 map.width=lip+290;map.height=2*mid+240;c=map.getContext('2d');
 at(120,80);
 // Sea foam, glacial wall and snow cap.
 const pts=shore.flat();
 at(0,111);poly(pts,'#89fcff','#c4ffff',19);end();
 at(0,85);poly(pts,'#317ad0','#317ad0',7);end();
 shore.forEach(([x,y],i)=>{
  const [u,v]=shore[(i+1)%shore.length];
  const n=Math.ceil(hypot(u-x,v-y)/36);
  for(let j=0;j<n;j++){
   const ax=mix(x,u,j/n),ay=mix(y,v,j/n),bx=mix(x,u,(j+1)/n),by=mix(y,v,(j+1)/n);
   poly([ax,ay,bx,by,bx-4,by+103,ax-4,ay+103],gradient(ay,ay+100,'#a0ffff','#3cbaf3',j%2?'#358ada':'#4d9ceb'));
   poly([ax,ay,bx,by,ax-3,ay+40+rand(i+j)*60],'#c5f7ff4f')
  }
 });
 at(0,17);poly(pts,'#a8f3ff','#a8f3ff',12);end();
 poly(pts,stage.number===9?gradient(0,mid*2,'#545ca6','#98c0f0','#9de7e5'):gradient(100,mid*1.9,'#c6ecff','#f6fdff','#e2f6ff','#d4efff'),'white',14);
 const path=new Path2D();shore.forEach(([x,y])=>path.lineTo(x,y));path.closePath();c.clip(path);
 for(let i=1;i<610;i++){
  let x=rand(i*4.3)*lip,y=rand(i*7.2)*mid*2;
  at(x,y,.35+rand(i),-.06);
  if(i%23===0){
   shape("M-105 0 Q-49 -37 0 -20 T110 -8 Q63 -14 38 -5 Q10 7 -105 0",gradient(-23,1,'#bee4fa','#edfaff'));
   shape('M-89 -4Q-26 -30 -5 -18T110 -8Q72 -6 42 1T-89 -4','#fcffff')
  }else if(i%14===0){
   shape('M-21 -14L-4 1L15 -2L46 23L13 2L-6 6Z','#8bcaf17a');
   shape('M-4 4L-8 17L-20 22L-10 15Z','#8bcaf17a')
  }else{
   oval(0,0,6+rand(i+11)*14,3,i%2?'#addcf95e':'#ffffffcc');oval(23,-6,6,2,'#addeff88')
  }
  end()
 }
 if(stage.number===9){auroraBand(lip,345);auroraBand(lip,1220)}
 pools.forEach(p=>ice(...p));
 for(let i=0;i<100;i++){
  let x=rand(i+67)*lip,y=rand(i+87)*mid*2;
  if(x>lip-240||pools.some(([a,b,w,h])=>hypot((x-a)/w,(y-b)/h)<1.2))continue;
  let s=.5+rand(i)*.9;
  at(x,y,s);oval(-3,3,12,6,'#8dc5ec7a');
  oval(0,-1,10,7,'#a4d6f3');oval(1,-4,9,5,'#fff');oval(14,2,5,4,'white');end()
 }
 if(walls.length){
  drawMaze('shadow');
  if(separateWalls)map.maze=mazePieces(path);
  else drawMaze()
 }
 const arrows=walls.length?[[2290,758]]:[[675,921],[1154,509],[1440,866],[1874,1104],[2120,758],[2290,758]];
 for(const [x,y] of arrows){
  at(x*lip/2510,y*mid/760,1,0,.74);
  for(let i=-1;i<=1;i++)poly([i*26-8,-21,i*26+5,-21,i*26+21,0,i*26+5,21,i*26-8,21,i*26+6,0],'#70c9e8');
  end()
 }
 rect(lip-113,mid-138,112,275,'#ffed8a70');
 for(let i=0;i<11;i++)oval(lip-118,mid-128+26*i,5,6,'#ffa535');
 end();c=old;return map
}
function flag(x,y){
 at(x,y,1);
 oval(0,1,25,9,'#428fc342');
 shape('M0 0V-113',null,ink,9);shape('M0 0V-113',null,'#fff',4);
 shape('M0 -109Q24 -120 48 -108T94 -106L72 -85L92 -63Q75 -54 45 -66T0 -65Z','#ff4e58','#9d3548',2.5);
 star(27,-89,16,0);
 oval(0,-115,7,7,'#ffcb3e',0,ink,2.5);oval(0,-2,20,6,'white');end()
}
function miniMap(player,flock){
 const w=min(212,W*.275,H*.32),s=w/(lip+110),h=mid*2.05*s;
 const margin=max(16,W*.018);
 const x=document.body.classList.contains('call-left')?W-w-margin:margin,y=H-h-max(17,H*.028);
 at(x,y);
 const path=new Path2D();path.roundRect(-3,-3,w+6,h+6,15);
 paint(path,'#1e90c4dc','#ffffff',3);
 at(0,0,s);poly(shore.flat(),'#cff4ff');
 for(const [x,y,r] of obstacles)oval(x,y,r,r,'#95d5ed');
 if(walls.length)drawMaze('mini');
 drawChannels(true);
 for(const p of flock){
  if(p.waiting)continue;
  if(p.id===6&&!p.joined){star(p.x,p.y,5/s,0);continue}
  if(p.strayed&&!p.joined)oval(p.x,p.y,5/s,5/s,"#ff6774",0,"#fff",1.5/s);
  if(!p.joined)oval(p.x,p.y,3/s,3/s,kinds[p.id].base,0,'#203961',.65/s)
 }
 at(lip-105,mid,1/s);
 shape('M0 5V-7L10 -3L0 1','#ff4242','#bc3240',1.7);end();
 oval(player.x,player.y,6/s,6/s,'#ac43df',0,'#fff',2.4/s);end();end()
}
