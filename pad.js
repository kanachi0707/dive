const DEAD_ZONE = .18;

// Standard Gamepad mapping: bottom/right face buttons, shoulders and Start.
function readPad(pad) {
  const down = index => !!pad.buttons[index]?.pressed;
  const trigger = index => pad.buttons[index]?.value ?? Number(down(index));
  const boost = Math.max(trigger(6), trigger(7));
  let x = Number(down(15)) - Number(down(14));
  let y = Number(down(12)) - Number(down(13));
  if (!x && !y) {
    const horizontal = pad.axes[0] || 0;
    const vertical = -(pad.axes[1] || 0);
    const length = Math.hypot(horizontal, vertical);
    if (length > DEAD_ZONE) {
      const gain = (Math.min(1, length) - DEAD_ZONE) / (1 - DEAD_ZONE) / length;
      x = horizontal * gain;
      y = vertical * gain;
    }
  }
  const direction = Math.max(Math.abs(x), Math.abs(y)) < .45 ? ""
    : Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : (y > 0 ? "up" : "down");
  return { x, y, boost, direction, accept: down(0), back: down(1), start: down(9),
    previous: down(4), next: down(5) };
}

function createPadEvents() {
  let last = {};
  let repeatAt = 0;
  return (input, now) => {
    const action = ["start", "back", "accept", "previous", "next"]
      .find(key => input[key] && !last[key]);
    const changed = input.direction !== last.direction;
    last = input;
    if (action) return action;
    if (!input.direction || (!changed && now < repeatAt)) return "";
    repeatAt = now + (changed ? 380 : 145);
    return input.direction;
  };
}

// Prefer controls in the same row or column, even in a responsive grid.
function neighbor(current, buttons, direction) {
  const horizontal = direction === "left" || direction === "right";
  const sign = direction === "up" || direction === "left" ? -1 : 1;
  const from = current.getBoundingClientRect();
  let best = current;
  let bestScore = Infinity;
  for (const button of buttons) {
    if (button === current) continue;
    const rect = button.getBoundingClientRect();
    const dx = rect.left - from.left + (rect.width - from.width)/2;
    const dy = rect.top - from.top + (rect.height - from.height)/2;
    const forward = sign * (horizontal ? dx : dy);
    const edge = horizontal ? from.width + rect.width : from.height + rect.height;
    if (forward < Math.max(4, edge/2 - 4)) continue;
    const offAxis = Math.abs(horizontal ? dy : dx);
    const span = horizontal ? rect.height + from.height : rect.width + from.width;
    const score = forward + offAxis * .45 + 3 * Math.max(0, offAxis - span/2);
    if (score < bestScore) {
      best = button;
      bestScore = score;
    }
  }
  return best;
}


const padState={x:0,y:0,call:false},padEvent=createPadEvents();
// Follow the last input, not just the presence of a paired controller.
const hudControls=$('#controls');
let padHints=false;
function showPadHints(on){
 if(on===padHints)return;
 padHints=on;
 hudControls.classList.toggle('using-pad',on);
 $('#move-hint').textContent=on?'左スティック / 十字キー':'↑ ↓ ← →';
 $('#call-hint').textContent=on?'L2 / R2':'スペース'
}
addEventListener('pointerdown',()=>showPadHints(false),true);
addEventListener('keydown',e=>{
 if(!e.repeat&&/^(Arrow(Up|Down|Left|Right)|Key[WASDFP]|Space|Escape|Enter)$/.test(e.code))showPadHints(false)
});
function mapKeys(e){
 const current=document.activeElement;
 if(e.code==='Escape'){goHome();return}
 const buttons=[...document.querySelectorAll('.stop:enabled')];
 if(e.code.startsWith('Arrow')){
  e.preventDefault();
  const choices=[...buttons,$('#map-score')];
  const focus=choices.includes(current)?neighbor(current,choices,e.code.slice(5).toLowerCase()):buttons.at(-1);
  focus?.focus()
 }else if(['Enter','Space'].includes(e.code)&&!current.matches('button:focus-visible')){
  e.preventDefault();if(!e.repeat)buttons.at(-1)?.click()
 }
}
function pollPad(now){
 let pad;
 try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard')}catch{}
 padState.x=padState.y=0;padState.call=false;
 if(!pad){showPadHints(false);return}
 const state=readPad(pad),action=padEvent(state,now);
 const call=state.boost>.2||!!pad.buttons[2]?.pressed;
 if(action||state.x||state.y||call)showPadHints(true);
 if(loadingScreen.busy)return;
 if($('#transfer').open){if(action)transfer.control(action);return}
 if(endingMovie.open){if(action)endingMovie.control(action);return}
 if(playLog.open){if(action)playLog.control(action);return}
 if(mode==='play'&&!panel.open){
  padState.x=state.x;padState.y=-state.y;padState.call=call;
  if(action==='start'||action==='back')pause();
  if(action==='accept')beginDive();
  if(action==='previous'||action==='next')waitAtFlag();
  return
 }
 if(!action||mode==='dive')return;
 const mixer=$('#sound-panel');
 if(mixer.open){
  if(action==='back'||action==='start'){mixer.close();return}
  const items=[...mixer.querySelectorAll('button:enabled,input')].filter(el=>el.offsetWidth);
  const item=items.includes(document.activeElement)?document.activeElement:items[0];
  if(item.type==='range'&&(action==='left'||action==='right')){
   item.valueAsNumber+=action==='right'?5:-5;
   item.dispatchEvent(new Event('input'));return
  }
  if(action==='accept')item.click();
  else if(action==='previous'||action==='next')items[(items.indexOf(item)+(action==='next'?1:-1)+items.length)%items.length].focus();
  else neighbor(item,items,action).focus();
  return
 }
 const dialog=$('#install-panel').open?$('#install-panel'):$('#share-panel').open?$('#share-panel'):panel.open?panel:null;
 if(dialog===panel&&panel.classList.contains('instructions')){
  if(action==='up'||action==='down')$('#panel-body').scrollBy(0,action==='down'?80:-80);
  else if(action==='left'||action==='right')controlGuide.step(action==='left'?-1:1);
  else if(action==='accept'||action==='back'||action==='start')dismissPanel();
  return
 }
 if(action==='back'){
  if(dialog===panel)dismissPanel();
  else if(dialog)dialog.close();
  else if(mode==='map')goHome();
  return
 }
 const scope=dialog||$(mode==='home'?'#home':'#islands');
 const choices=[...scope.querySelectorAll('button:enabled,a[href]')].filter(el=>el.offsetWidth);
 if(!dialog&&mode==='home')choices.push($('#open-sound'));
 const fallback=mode==='map'&&!dialog?choices.at(-1):choices[0];
 if(!dialog&&mode==='map')choices.push($('#map-score'));
 const current=choices.includes(document.activeElement)?document.activeElement:null;
 if(action==='accept'||action==='start'){
  const button=current||fallback;
  if(button===$('#how-to'))controlGuide.select(2);
  button?.click()
 }
 else (current?neighbor(current,choices,action):fallback)?.focus()
}
