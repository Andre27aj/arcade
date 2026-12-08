require('../js/data.js');require('../js/sim.js');require('../js/meta.js');const PE=globalThis.PE,I=PE.I;
function freeSpot(S,id){for(let y=0;y<S.h;y++)for(let x=0;x<S.w;x++){if(PE.canPlace(S,id,x,y)){ // vérifier qu'on ne bloque pas l'accès
  S.items.push({uid:999999998,id,x,y,lvl:1,q:[]});PE.touch(S);const L=PE.layout(S);const ok=S.items.every(it=>it.uid===999999998||L.spots[it.uid]>=0)&&L.spots[999999998]>=0;S.items.pop();PE.touch(S);if(ok)return[x,y]}}return null}
function step(S){const d=S._d;if(!d)return;const h=d.hype;
  if(!S.items.some(it=>it.id==='desk')){const p=freeSpot(S,'desk');if(p)PE.place(S,'desk',p[0],p[1]);return}
  // prix ~ référence
  S.price=Math.max(3,Math.round(PE.priceRef(S)*1.05));
  for(const it of S.items)if(it.broken)PE.repair(S,it.uid);
  if(S.staff.clean<Math.ceil(S._d.dirt/6)&&S.money>PE.hireCost(S,'clean')*1.5)PE.hire(S,'clean');
  const dq=(S.items.find(it=>it.id==='desk')||{q:[]}).q.length;if(dq>3&&S.staff.recep<4&&S.money>PE.hireCost(S,'recep')*1.5)PE.hire(S,'recep');
  if(S.staff.tech<1&&S.items.length>10&&S.money>PE.hireCost(S,'tech')*2)PE.hire(S,'tech');
  if(S.staff.coach<2&&S.money>PE.hireCost(S,'coach')*3)PE.hire(S,'coach');
  const base=['dumb','tread','bench','locker'];const need=base.find(id=>!S.items.some(it=>it.id===id));
  if(need){if(S.money>PE.costOf(S,need)){const p=freeSpot(S,need);if(p)PE.place(S,need,p[0],p[1])}return}
  // savoir-faire le moins cher, poulains, franchises
  const kn=PE.KNOW.filter(k=>PE.canLearn(S,k.id)).sort((a,b)=>PE.knowCost(S,a.id)-PE.knowCost(S,b.id))[0];if(kn&&S.money>PE.knowCost(S,kn.id)*2.5)PE.learn(S,kn.id);
  S.prot.forEach((p,i)=>{if(p.cd>0)return;const C=PE.COMPS.filter(C=>PE.compChance(p,C)>=.6&&PE.compFee(S,C.id)<S.money*.3).pop();if(C)PE.compete(S,i,C.id)});
  S.franchises.forEach((f,i)=>{if(S.money>PE.investCost(S,f)*3)PE.invest(S,i)});
  const want=['fount','shower','mirror','bar','shop','studio','sauna','pbox'].find(id=>!S.items.some(it=>it.id===id)&&PE.unlocked(S,id)&&S.money>PE.costOf(S,id));
  if(want){const p=freeSpot(S,want);if(p){PE.place(S,want,p[0],p[1]);return}}
  // machine la plus demandée : muscle avec le plus de clients en attente / sans machine
  const dem={};for(const c of S.clients){const m=c.prog&&c.prog[c.step];if(m)dem[m]=(dem[m]||0)+(c.st==='wait'?2:1)}
  const ms=PE.ITEMS.filter(x=>x.cat==='mach'&&PE.unlocked(S,x.id)&&!x.legend&&x.id!=='smith');
  const sc=x=>x.mus.reduce((a,m)=>a+(dem[m]||0),0)/(1+PE.count(S,x.id))+x.hype/x.cost*20;
  const pickM=ms.filter(x=>S.money>PE.costOf(S,x.id)*1.2).sort((a,b)=>sc(b)-sc(a))[0];
  const deco=PE.ITEMS.filter(x=>x.cat==='deco'&&PE.unlocked(S,x.id)&&S.money>PE.costOf(S,x.id)*3).sort((a,b)=>b.hype-a.hype)[0];
  const choice=pickM&&(!deco||Math.random()<.75)?pickM:deco;
  if(choice){const p=freeSpot(S,choice.id);if(p){PE.place(S,choice.id,p[0],p[1]);return}else if(S.money>PE.expandCost(S)){PE.expand(S,S.w<S.h*1.6?'x':'y');return}}
  for(const it of S.items)if(I[it.id].cat==='mach'&&S.money>PE.upCost(it)*4)PE.upgrade(S,it.uid);
}
if(require.main!==module){module.exports={step,freeSpot}}else{
const S=PE.newGame({seed:1});const t0=Date.now();
for(let k=0;k<10*3600*2;k++){PE.tick(S);if(k%10===0)step(S);
  if(k%(10*300)===0){const d=S._d;console.log(PE.fmtTime(S.t),'€',PE.fmt(S.money),'/min',PE.fmt(d.perMin),'hype',d.hype.toFixed(0),'cl',S.clients.length+'/'+d.cap.toFixed(0),'wait',d.waiting,'sat',d.sat.toFixed(0),'dirt',d.dirt.toFixed(1),'items',S.items.length,'grid',S.w+'x'+S.h,'price',S.price,'served',S.stats.served,'angry',S.stats.angry,'arch',JSON.stringify(S.stats.arch))}
  if(PE.prestigeReady(S)&&!S._p){S._p=1;console.log('PRESTIGE READY',PE.fmtTime(S.t),'brand',PE.brandFor(S))}}
console.log('sim ms',Date.now()-t0,'log',(S._log||[]).slice(-5).map(l=>l.msg));
}
