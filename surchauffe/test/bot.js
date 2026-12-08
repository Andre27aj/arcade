require('../js/data.js');require('../js/sim.js');require('../js/meta.js');
const DC=globalThis.DC,B=DC.B;
function bestOf(S,cat,filter){return DC.BLOCKS.filter(b=>b.cat===cat&&DC.unlocked(S,b.id)&&(!filter||filter(b)))}
function step(S){
  const m=DC.mods(S),d=S._d;if(!d)return;
  // tech
  for(const t of DC.TECHS.slice().sort((a,b)=>a.cost-b.cost))if(DC.canTech(S,t.id)&&S.rp>=t.cost)DC.buyTech(S,t.id);
  if(DC.rtOpen(S))for(const t of DC.RTECHS)if(S.rp>=DC.rtCost(S,t.id)*2)DC.buyRt(S,t.id);
  for(const c of DC.CONS)if(S.patents>=DC.consCost(S,c.id))DC.buyCons(S,c.id);
  // contracts
  for(const o of [...S.offers])if(DC.feasible(S,o))DC.accept(S,o.id);
  // grid upgrade when near cap
  if(d.demand>d.cap*.8&&S.money>DC.gridCost(S))DC.buyGrid(S);
  if(S.money>DC.hireCost(S,'tech')*2&&S.staff.tech<2)DC.hire(S,'tech');
  if(S.money>DC.hireCost(S,'sales')*3&&S.staff.sales<1)DC.hire(S,'sales');
  // heat budget
  let heat=0,cool=0;S.cells.forEach(c=>{if(!c.b)return;const b=B[c.b.id];heat+=(b.heat||0)*m.heat;cool+=(b.cool||0)*m.cool+(b.row||0)*S.w});
  const empty=S.cells.map((c,i)=>i).filter(i=>!S.cells[i].b&&S.cells[i].fire<=0&&S.cells[i].burnt<=0);
  if(!empty.length){ if(S.money>DC.expandCost(S)*1.5){DC.expand(S,S.w<=S.h*1.6?'x':'y')} else {
    // replace worst server by better one
    const srvs=bestOf(S,'srv',b=>b.inc>0&&!b.cold);const top=srvs[srvs.length-1];
    const worst=S.cells.findIndex(c=>c.b&&B[c.b.id].inc&&B[c.b.id].inc<top.inc/4);
    if(worst>=0&&S.money>DC.costOf(S,top.id)*2){DC.sell(S,worst);} }
    return;}
  if(!S.cells.some(c=>c.b&&c.b.id==='lab')&&S.money>900){DC.place(S,empty[0],'lab');return}
  if(S.cells.filter(c=>c.b&&c.b.id==='lab').length<2+S.w*S.h/20&&S.money>5000&&Math.random()<.02){DC.place(S,empty[0],'lab');return}
  const kwFree=d.cap-d.demand;
  if(false){ // need cooling: choose best cooler affordable
    const cs=bestOf(S,'cool',b=>b.cool).sort((a,b)=>b.cool-a.cool);
    for(const c of cs){if(c.kw<=kwFree&&S.money>=DC.costOf(S,c.id)){
      // place next to most heat
      const i=empty.sort((a,b)=>DC.neigh4(S,b).filter(j=>S.cells[j].b&&B[S.cells[j].b.id].heat).length-DC.neigh4(S,a).filter(j=>S.cells[j].b&&B[S.cells[j].b.id].heat).length)[0];
      DC.place(S,i,c.id);return}}
    return;}
  const ss=bestOf(S,'srv',b=>b.inc>0&&!b.cold&&!b.size).sort((a,b)=>b.inc-a.inc);
  const local=i=>DC.neigh4(S,i).reduce((a,j)=>{const b=S.cells[j].b;if(!b||!B[b.id].cool)return a;const load=DC.neigh4(S,j).reduce((x,k)=>x+(S.cells[k].b?(B[S.cells[k].b.id].heat||0):0),0);return a+B[b.id].cool*m.cool*.9-load},0);
  for(const s of ss){if(s.kw<=kwFree&&S.money>=DC.costOf(S,s.id)){
    const i=empty.filter(i=>local(i)>=s.heat*m.heat).sort((a,b)=>local(b)-local(a))[0];
    if(i!==undefined){DC.place(S,i,s.id);return}}}
  // no spot: add cooler
  const air=DC.site(S).air==null?1:DC.site(S).air;
  const cs=bestOf(S,'cool',b=>b.cool&&!b.size&&(!b.air||air>.5)).sort((a,b)=>b.cool-a.cool);
  for(const c of cs){if(c.kw<=kwFree&&S.money>=DC.costOf(S,c.id)){const i=[...empty].reverse().find(i=>DC.canPlace(S,i,c.id));if(i!==undefined){DC.place(S,i,c.id);return}}}
}
module.exports={step};
if(require.main===module){
const S=DC.newGame();
const marks={};let fires=0;
for(let k=0;k<10*3600*3;k++){DC.tick(S);if(k%10===0)step(S);
  const sec=S.t|0;
  for(const [n,v] of [['1k',1e3],['10k',1e4],['100k',1e5],['1M',1e6]])if(!marks[n]&&S.stats.earned>=v){marks[n]=sec;console.log('earned',n,'at',DC.fmtTime(sec),'net',S._d.net.toFixed(1),'grid',S.w+'x'+S.h,'techs',Object.keys(S.techs).length,'fires',S.stats.fires,'contracts',S.stats.done+'/'+S.stats.failed,'rep',S.rep.toFixed(0))}
  if(DC.prestigeReady(S)&&S.t-(marks.lastP||0)>600){const g=DC.sharesFor(S);const site=DC.SITES.filter(x=>x.req<=S.shares+g).pop();console.log('PRESTIGE at',DC.fmtTime(sec),'+'+g,'->',site.id);DC.prestige(S,site.id);marks.lastP=S.t}
  if(k%(10*1200)===0){const d=S._d;console.log(DC.fmtTime(sec),'$',DC.fmt(S.money),'net',DC.fmt(d.net),'gross',DC.fmt(d.gross),'elec',d.elec.toFixed(1),'kw',d.demand.toFixed(1)+'/'+d.cap.toFixed(0),'maxT',d.maxT.toFixed(0),'fires',S.stats.fires,'bo',S.stats.blackouts,'rp',S.rp|0,'blocks',S.cells.filter(c=>c.b).length+'/'+S.cells.length,'thr',d.throttled)}
}
}
