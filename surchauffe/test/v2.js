require('../js/data.js');require('../js/sim.js');require('../js/meta.js');const DC=globalThis.DC,B=DC.B;
const grid=S=>S.cells.map((c,i)=>c.fire>0?'XX':c.b?String(Math.round(c.T)).padStart(2):c.p?'++':' .').reduce((a,v,i)=>a+v+((i+1)%S.w?' ':'\n'),'');
function run(setup,sec){const S=DC.newGame();S.money=1e9;S.gridLv=5;S.ev.next=1e9;setup(S);for(let k=0;k<sec*10;k++)DC.tick(S);return S}
// flow: 3 servers pointing at an extractor vs random
let S=run(S=>{S.techs.t4=true;[[1,1],[1,2],[1,0]].forEach(([x,y])=>DC.place(S,DC.idx(S,x,y),'srv',{dir:0}));DC.place(S,DC.idx(S,2,1),'extract');DC.place(S,DC.idx(S,2,0),'extract');DC.place(S,DC.idx(S,2,2),'extract')},300);
console.log('exhaust -> extracteurs\n'+grid(S),'fresh',S._d.fresh,'net',S._d.net.toFixed(1));
S=run(S=>{S.techs.t4=true;[[1,1],[1,2],[1,0]].forEach(([x,y])=>DC.place(S,DC.idx(S,x,y),'srv',{dir:2}));DC.place(S,DC.idx(S,2,1),'extract');DC.place(S,DC.idx(S,2,0),'extract');DC.place(S,DC.idx(S,2,2),'extract')},300);
console.log('exhaust away (outside)\n'+grid(S),'fresh',S._d.fresh);
// 2x2 container + tower
S=run(S=>{S.techs.m8=S.techs.t9=true;console.log('place cont',DC.place(S,DC.idx(S,0,0),'cont'),'tower',DC.place(S,DC.idx(S,2,0),'tower'),'overlap',DC.place(S,DC.idx(S,1,1),'srv'))},300);
console.log('cont+tower\n'+grid(S),'net',S._d.net.toFixed(0),'fires',S.stats.fires);
DC.expand(S,'x');console.log('after expand anchor of (1,1):',DC.anchor(S,DC.idx(S,1,1)),'==',DC.idx(S,0,0));
console.log('sell part',DC.sell(S,DC.idx(S,1,1)),grid(S));
// upgrade/repair
S=run(S=>{DC.place(S,0,'srv');DC.upgrade(S,0);DC.upgrade(S,0);S.cells[0].b.wear=99.99},2);
console.log('lvl',S.cells[0].b.lvl,'broken',S.cells[0].b.broken,'repair',DC.repair(S,0),'wear',S.cells[0].b.wear);
// pack/unpack roundtrip
S=run(S=>{S.techs.m8=true;DC.place(S,DC.idx(S,0,0),'cont');DC.place(S,DC.idx(S,3,2),'gpu',{dir:3})},20);
const h=JSON.stringify(DC.packHead(S)),c=JSON.stringify(DC.packCells(S,0,999));console.log('head bytes',h.length,'cells bytes',c.length);
const C=DC.newGame();DC.unpackHead(C,JSON.parse(h));DC.unpackCells(C,0,JSON.parse(c));console.log('roundtrip equal',grid(C)===grid(S),C.cells[DC.idx(C,1,1)].p);
// big grid pack size
const G=DC.newGame({site:'orbit'});G.w=20;G.h=14;G.cells=Array.from({length:280},()=>({b:{id:'rack',dir:1,lvl:3,wear:55,off:false,broken:false,store:0},T:87.3,fire:0,burnt:0,p:null}));
console.log('280 cells pack bytes',JSON.stringify(DC.packCells(G,0,280)).length,'per 70:',JSON.stringify(DC.packCells(G,0,70)).length);
// missions quick check: m1 via bot-ish
const M=DC.newMission('m1');console.log('mission m1 money',M.money,'mode',M.mode,'goals',DC.MISSIONS[0].goals.map(g=>g.t));
for(let k=0;k<3;k++)DC.place(M,k,'pc');for(let k=0;k<6000&&!M.mission.done;k++)DC.tick(M);console.log('m1 done',M.mission,'t',M.t.toFixed(0));
// weekly
const wk=DC.weekId(new Date());const W1=DC.newWeekly(wk),W2=DC.newWeekly(wk);console.log('week',wk,DC.weekly(wk).site,DC.weekly(wk).mod.name,'same seed',W1.seed===W2.seed);
for(let k=0;k<9100;k++){DC.tick(W1);DC.tick(W2)}console.log('weekly done',W1.weekly,'events equal',JSON.stringify(W1.ev)===JSON.stringify(W2.ev));
