"use strict";
(()=>{
 const button=$('#install'),dialog=$('#install-panel'),steps=$('#install-steps');
 const standalone=matchMedia('(display-mode: standalone)');
 let pending=null,installed=false,busy=false;
 function refresh(){
  button.hidden=installed||standalone.matches||navigator.standalone===true;
  if(button.hidden){
   pending=null;
   if(dialog.open)dialog.close()
  }
 }
 function instructions(){
  const ua=navigator.userAgent;
  if(/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1))return [
   'Safariでゲームを開き、「共有」をタップ。見当たらないときは「…」を開きます。',
   '「ホーム画面に追加」を選び、「追加」をタップ。'
  ];
  if(/Android/.test(ua))return [
   'Chromeでゲームを開き、右上の「︙」をタップ。',
   '「ホーム画面に追加」または「インストールしてショートカットを作成」を選び、画面に沿って進めます。'
  ];
  if(/Macintosh/.test(ua)&&/Version\/.+Safari\//.test(ua))return [
   'Safariの「ファイル」から「Dockに追加」を選びます。',
   '名前を確認して「追加」をクリック。'
  ];
  return [
   'ブラウザのメニューから「インストール」または「ショートカットを作成」を選びます。',
   '項目がない場合は、ChromeやEdgeでゲームを開いてください。'
  ]
 }
 function showSteps(){
  if(button.hidden||dialog.open)return;
  steps.replaceChildren();
  if(location.protocol==='file:'){
   const link=document.createElement('a');
   link.href=document.querySelector('link[rel=canonical]').href;
   link.textContent='公開版のゲーム';link.target='_blank';link.rel='noopener noreferrer';
   const item=document.createElement('li');
   item.append(link,'を開きます。');steps.append(item)
  }
  for(const text of instructions()){
   const item=document.createElement('li');item.textContent=text;steps.append(item)
  }
  dialog.showModal();dialog.scrollTop=0
 }
 addEventListener('beforeinstallprompt',event=>{
  if(button.hidden)return;
  event.preventDefault();pending=event
 });
 addEventListener('appinstalled',()=>{installed=true;refresh()});
 standalone.addEventListener('change',refresh);
 addEventListener('pageshow',refresh);
 button.onclick=async()=>{
  if(busy||button.hidden)return;
  const request=pending;
  if(!request){showSteps();return}
  // A browser prompt can only be used once, even when dismissed.
  pending=null;busy=true;
  try{
   const result=await request.prompt()||await request.userChoice;
   if(result?.outcome==='accepted'){installed=true;refresh()}
  }catch{showSteps()}
  finally{busy=false}
 };
 $('#close-install').onclick=()=>dialog.close();
 refresh()
})();
