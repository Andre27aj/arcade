require('../js/data.js');require('../js/sim.js');require('../js/meta.js');const DC=globalThis.DC;
const S=DC.newGame();S.money=1e9;S.gridLv=4;S.ev.next=1e9;
for(const [x,y] of [[1,1],[2,1],[1,2],[2,2],[3,1]])DC.place(S,DC.idx(S,x,y),'srv');
for(let k=0;k<1200;k++){DC.tick(S);if(S.stats.fires&&!S._f){S._f=1;console.log('first fire at',(k/10).toFixed(1),'s')}}
console.log('fires',S.stats.fires,'log',(S._log||[]).map(l=>l.msg).slice(0,6));
