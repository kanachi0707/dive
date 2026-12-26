"use strict";
const sharePanel=$('#share-panel'),postcard=$('#postcard'),post=$('#post'),shareNote=$('#share-note');
let shareFile=null;
function paintPostcard(label,stars,hawk){
 const old=c,w=W,h=H;
 c=postcard.getContext('2d');W=1200;H=630;
 sky(348,1);water(348,282,W);snow(2,55);
 heading(600,110,.63);
 at(600,369);
 const plaque=new Path2D();plaque.roundRect(-268,-146,536,306,48);
 paint(plaque,'#f6fdff','#173776',8);
 textAt('STAGE '+numberOf(stage.number)+'　'+stage.name,0,-104,27,ink);
 textAt(label+'とダイブ！',0,-56,31,ink);
 textAt(score+' pt',0,9,66,'#087fbf');
 for(let i=0;i<stars;i++)star((i-(stars-1)*.5)*62,74,29,0);
 textAt('全ステージ合計　'+sumBest().toLocaleString('ja-JP')+' pt',0,122,25,ink);
 end();
 for(const sign of [-1,1])floe(600+sign*442,511,2.28);
 bird(-1,158,374,252,0,0,0,false,'',null,0,null,poseDelay+.33);
 const pair=stage.number===1?[{id:4,item:0},{id:5,item:1}]:newChicks.filter(q=>q.stage===stage.number);
 for(const {id,item} of pair)bird(id,id===4?969:1111,427,150,0,0,0,false,'',item);
 if(hawk)bird(HAWK,1040,99,132,0,0,0,false,'happy');
 textAt('dive.kanachi.art',600,569,27,'white','#165798');
 textAt('©再生の道／みっちー&こみっちー　 非公式／Created with AI　 @kanachi0707',600,608,16,'white','#165798');
 c=old;W=w;H=h
}
function shareResult(){
 const team=dives.filter(a=>a.wet&&a.p!==player).map(a=>a.p);
 const hawk=team.some(p=>p.id===HAWK);
 const sharedTeam=teamLabel(team,'？？？');
 const stars=missionIcons.filter(s=>s.classList.contains('earned')).length;
 const label='STAGE '+numberOf(stage.number)+' '+stage.name;
 post.value=['みっちーのあつめてダイブ',label+'　'+'★'.repeat(stars)+'☆'.repeat(3-stars),
  sharedTeam+'とダイブ！ '+score+'pt','全ステージ合計 '+sumBest()+'pt',
  '#みっちーのあつめてダイブ @kanachi0707','https://dive.kanachi.art/'].join('\n');
 $('#open-x').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(post.value);
 paintPostcard(sharedTeam,stars,hawk);
 shareFile=null;$('#send-image').hidden=$('#copy-image').hidden=true;
 $('#save-image').disabled=true;
 shareNote.textContent='Xには保存した画像を添付してね。';
 sharePanel.showModal();post.setSelectionRange(0,0);post.scrollTop=0;
 postcard.toBlob(blob=>{
  if(!blob||!sharePanel.open)return;
  shareFile=new File([blob],'micchi-dive-'+numberOf(stage.number)+'.png',{type:'image/png'});
  $('#save-image').disabled=false;
  $('#copy-image').hidden=!(navigator.clipboard?.write&&window.ClipboardItem);
  $('#send-image').hidden=!(navigator.share&&navigator.canShare?.({files:[shareFile],text:post.value}))
 },'image/png')
}
$('#save-image').onclick=()=>{
 const a=document.createElement('a');a.download=shareFile.name;a.href=URL.createObjectURL(shareFile);
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
};
$('#send-image').onclick=async()=>{
 try{await navigator.share({files:[shareFile],text:post.value})}
 catch(e){if(e.name!=='AbortError')shareNote.textContent='画像を保存して添付してください。'}
};
$('#copy-image').onclick=async()=>{
 try{
  await navigator.clipboard.write([new ClipboardItem({'image/png':shareFile})]);
  shareNote.textContent='画像をコピーしました。投稿欄に貼り付けてね。'
 }catch{shareNote.textContent='画像を保存して添付してください。'}
};
$('#copy-post').onclick=async()=>{
 try{await navigator.clipboard.writeText(post.value);shareNote.textContent='文章をコピーしました。'}
 catch{post.select();shareNote.textContent='選択した文章をコピーしてください。'}
};
$('#close-share').onclick=()=>sharePanel.close();
