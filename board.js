"use strict";
function openMap(){
 if(loadingScreen.busy)return;
 release();panel.close();setMode('map');unlock();se('tap');refreshRecords();
 music.fadeOut();sea=camera=null;
 refreshBoard()
}
function refreshBoard(){
 $('#map-score span').textContent='合計 '+sumBest().toLocaleString('ja-JP')+' pt';
 $('#map-score small').textContent=sumStars()+' / 30';
 const nodes=$('#islands');nodes.replaceChildren();
 voyage.forEach((v,i)=>{
  const b=document.createElement('button'),row=book[i];
  b.className='stop';b.disabled=v.number>unlockedStage();
  b.dataset.stage=v.number;
  b.setAttribute('aria-label',v.number+' '+v.name+(b.disabled?' 未開放':' 星'+row.stars.filter(Boolean).length+'個 '+row.best+'点'));
  b.title=b.disabled?'前のステージをクリアしよう':v.name+'　'+v.total+'羽　'+v.terrain;
  b.onclick=()=>start(v.number);
  const label=document.createElement('span');label.textContent=v.name;
  const detail=document.createElement('small');
  detail.textContent=row.best?row.best.toLocaleString('ja-JP')+' pt':v.total+'羽';
  b.append(label,detail);nodes.append(b)
 });
 resize();
}
function mapPoint(button){
 const r=button.getBoundingClientRect();
 return {x:r.x+r.width/2,y:r.y+r.height*.395,s:min(r.width/188,r.height/164)}
}
function buildBoard(){
 const buttons=[...$('#islands').children],wide=W/H>1.07;
 buttons.forEach((b,i)=>{
  const cols=wide?5:2,row=Math.floor(i/cols);
  b.style.gridRow=String(row+1);b.style.gridColumn=String(row%2?cols-i%cols:1+i%cols)
 });
 const points=buttons.map(mapPoint);
 bg=layer(()=>{
  const h=H*.235;
  sky(h,min(H/720,W/950));water(h,H-h,W);
  for(let i=0;i<21;i++){
   const f=rand(i+65);
   floe(rand(i+81)*W,h+f*(H-h),(.2+f*.44)*min(1,W/700))
  }
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],horizontal=abs(a.x-b.x)>50;
   const dx=horizontal?0:(a.x<W/2?-1:1)*min(46,W*.07),dy=horizontal?min(27,H*.05):0;
   const route=new Path2D();
   route.moveTo(a.x,a.y);
   route.quadraticCurveTo((a.x+b.x)*.5+dx,(a.y+b.y)*.5+dy,b.x,b.y);
   const done=i<unlockedStage();
   paint(route,null,done?'#bd6a27':'#1987b1',9);
   paint(route,null,done?'#ffdb50':'#81d7f8',6);
   c.setLineDash([3,11]);paint(route,null,'white',3);c.setLineDash([])
  }
  points.forEach(({x,y,s},i)=>drawStop(x,y,s,i))
 });
 logo=null
}
function drawStop(x,y,s,i){
 const n=i+1,locked=n>unlockedStage(),cleared=book[i].best>0,current=n===unlockedStage();
 at(x,y,s);
 oval(0,22,90,27,'#076cad66');oval(0,18,90,27,'#94fbffb3');
 const edge=[-83,-1,-66,-19,-25,-28,33,-27,69,-17,83,-3,74,14,32,27,-32,26,-75,14];
 at(0,11);poly(edge,gradient(-1,34,'#78d9fc','#2e82d8'),'#2878b0',2);end();
 poly(edge,gradient(-24,22,'#fff','#daf8ff','#8edcf9'),'white',3);
 if(n===9){
  at(-4,0);oval(0,-28,65,30,'#484786');
  for(let j=0;j<38;j++){
   const a=j*3-54,b=-37+sin(j*.22)*7;
   rect(a,b,3,23,gradient(b,b+23,'#6bf8ee','#ad9bf200'))
  }
  end()
 }
 if(n>=6&&n<=8){
  rect(-64,-8,126,17,'#52bae4');
  if(n!==7)floe(-47,-2,.39);
  if(n!==6)for(let j=0;j<5;j++)rect(20+j*10,-8,9,18,'#fff')
 }else if(n===3)oval(0,0,65,10,'#57d5ff');
 if(n===4||n===5||n===10){crystal(50,4,.49);crystal(-51,4,.34)}
 if(n===5)for(let j=0;j<7;j++)oval(44* (j%2?1:-1),-13-j*6,13,1.8,'#fff',-.25);
 if(n===2||n===1)berg(44,-4,n===2?.44:.3);
 if(n===10){at(56,0,.54);flag(0,0);end()}
 if(current)bird(-1,-51,-26,68,0,0,0,false,'',null,0,null,poseDelay+1);
 else if(!locked)bird(4+i%2,-52,-18,46,0,0,0,false,'',n===1?null:6+(n-2)*2+i%2);
 else if(n!==9)bird((n+1)%4,-50,-15,35,0);
 const color=locked?'#7394b0':current?'#ffaf27':'#08ac9b';
 oval(0,-15,34,34,'#174e83');
 oval(0,-19,33,33,color,0,'#fff',4);
 oval(0,-21,29,28,gradient(-50,6,...(locked?['#8facc5','#537798']:current?['#fff597','#ffd539']:['#6df1cd','#13baaa'])));
 textAt(numberOf(n),0,-21,24,locked||cleared&&!current?'#fff':'#61370f');
 if(locked){
  at(23,-43);oval(0,-2,7,9,null,0,'#274a75',4);
  paint(new Path2D('M-10 -1H10V14H-10Z'),'#ffda62','#274a75',2.5);
  oval(0,6,2,3,'#5d4523');end()
 }
 const earned=book[i].stars.filter(Boolean).length;
 at(0,16);
 for(let j=0;j<3;j++){
  const y=j===1?-3:0;
  at((j-1)*23,y,j===1?13:11);
  shape('M0 -1L.31 -.39 .98 -.3 .48 .19 .6 .87 0 .56 -.6 .87 -.48 .19 -.98 -.3 -.31 -.39Z',j<earned?'#ffdb2a':'#89b8d4',j<earned?'#d17916':'#fff',.18);end()
 }
 end();end()
}
function renderBoard(){
 c.drawImage(bg,0,0,W,H);
 const selected=$('#islands .stop:is(:hover,:focus-visible):enabled')||$('#islands .stop:nth-child('+unlockedStage()+')');
 if(selected){
  const {x,y,s}=mapPoint(selected);
  at(x,y+s*(-65+4*sin(t*4)),s);
  poly([-10,-8,10,-8,0,4],'#ff5963','#fff',3);end()
 }
 snow(t,28)
}
