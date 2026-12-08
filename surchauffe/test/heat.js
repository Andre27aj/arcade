require('../js/data.js');require('../js/sim.js');require('../js/meta.js');const DC=globalThis.DC;
function run(layout,sec,setup){const S=DC.newGame();S.money=1e9;S.gridLv=4;S.ev.next=1e9;if(setup)setup(S);layout.forEach(([x,y,id])=>DC.place(S,DC.idx(S,x,y),id));for(let k=0;k<sec*10;k++)DC.tick(S);
 return S.cells.map((c,i)=>c.fire>0||c.burnt>0?'XX':c.b?String(Math.round(c.T)).padStart(2):' .').reduce((a,v,i)=>a+v+((i+1)%S.w?' ':'\n'),'')+'fires '+S.stats.fires}
console.log('1 srv alone 60s\n'+run([[2,1,'srv']],300));
console.log('2 srv adjacent no cool\n'+run([[2,1,'srv'],[3,1,'srv']],300));
console.log('srv+fan\n'+run([[2,1,'srv'],[3,1,'fan']],300));
console.log('3 srv around 1 AC\n'+run([[2,1,'srv'],[3,1,'ac'],[4,1,'srv'],[3,2,'srv']],300));
console.log('gpu+ac\n'+run([[2,1,'gpu'],[3,1,'ac']],300,S=>S.techs.m1=S.techs.m2=true));
console.log('gpu between 2 ac\n'+run([[1,1,'ac'],[2,1,'gpu'],[3,1,'ac']],300,S=>S.techs.m1=S.techs.m2=true));
console.log('pc alone\n'+run([[2,1,'pc']],300));
