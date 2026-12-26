"use strict";
// Steel-blue flight feathers and amber eyes from the Nebulatic Formula bird.
function drawGuest(step,mood,dive){
 const border='#132745',steel=gradient(-32,38,'#a7d7eb','#436181','#172b4c');
 for(const side of [-1,1]){
  at(side*24,-4,side,dive?side*dive.fin(side):side*(.24+.24*step),1);
  shape('M-6 -8 Q12 -27 42 -20 L55 -26 Q48 -13 39 -9 L47 -11 Q38 1 28 2 L35 2 Q23 14 1 13Z',steel,border,2.5);
  for(let j=0;j<3;j++){
   at(2,6-j*6);
   shape('M0 0Q9 -10 37 -16Q20 -5 0 0Z',j===1?'#fb9858':'#9cc1e7');end()
  }
  end();
  at(side*13,39+step*4*side,side,0,1);
  oval(0,1,9,5,'#f9ad39',0,border,2);end()
 }
 shape('M-29 4 Q-32 -36 0 -40 Q32 -36 29 4 Q32 44 0 43 Q-32 44 -29 4',steel,border,3);
 shape('M-21 6 L0 16 21 6 Q19 37 0 39 Q-19 37 -21 6',gradient(4,39,'#98c4e4','#fff'));
 for(let j=0;j<3;j++)poly([-10+j*10,19,-6+j*10,26,-2+j*10,19],'#50739c');
 shape('M-31 -11 Q-35 -42 -7 -41 L7 -49 6 -42 23 -46 20 -38 Q36 -31 32 -9 L37 -6 22 3 0 11 -24 3 -37 -6Z',steel,border,2.8);
 for(const side of [-1,1]){
  at(side*14,-14,side,0,1);
  oval(0,0,8,8,border);
  oval(0,0,6,6,'#ff732b');oval(-1,0,3.1,4.3,'#20192a');oval(1,-2,1.7,1.7,'#fff');
  shape('M-10 -1Q-5 -13 19 -18L11 -10L15 -9L-5 -3Z','#b4d6ed',border,1.6);
  shape('M-4 -6L12 -14',null,'#fff',1.5);
  end()
 }
 shape('M-9 -6Q0 -17 9 -6L3 5L0 10L-4 4Z',gradient(-9,8,'#a8bfd0','#30445c','#0a142d'),border,2);
 shape('M0 -8L0 1',null,'#ecfaff',1.6)
}
