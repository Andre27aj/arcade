require('../js/data.js');require('../js/sim.js');const DC=globalThis.DC,B=DC.B;
// bot simple : pose le meilleur serveur dispo à côté d'une clim tant que possible, garde un budget chaleur
function play(S,sec){for(let k=0;k<sec*10&&!S.mission.done&&!S.mission.failed;k++){DC.tick(S);if(k%20)continue;
  const m=DC.mods(S),d=S._d;for(const t of DC.TECHS)if(DC.canTech(S,t.id)&&S.rp>=t.cost)DC.buyTech(S,t.id);
  for(const o of [...S.offers])if(DC.feasible(S,o))DC.accept(S,o.id);
  if(d.demand>d.cap*.8)DC.buyGrid(S);if(!S.staff.tech&&S.money>DC.hireCost(S,'tech')*2)DC.hire(S,'tech');
  for(let i=0;i<S.cells.length;i++){const b=S.cells[i].b;if(b&&b.broken)DC.repair(S,i)}
  const empty=S.cells.map((c,i)=>i).filter(i=>DC.canPlace(S,i,'pc',true));if(!empty.length){DC.expand(S,S.w<=S.h*1.5?'x':'y');continue}
  const local=i=>DC.neigh4(S,i).reduce((a,j)=>{const b=S.cells[j].b;if(!b||!(B[b.id].cool||B[b.id].ext))return a;const load=DC.neigh4(S,j).reduce((x,k)=>x+(S.cells[k].b?(B[S.cells[k].b.id].heat||0):0),0);return a+(B[b.id].cool||40)*m.cool*.85-load},0);
  const ss=DC.BLOCKS.filter(b=>b.cat==='srv'&&b.inc&&DC.unlocked(S,b.id)&&!b.size&&!b.cold).sort((a,b)=>b.inc-a.inc);let done=false;
  for(const s of ss){if(S.money<DC.costOf(S,s.id)||s.kw>d.cap-d.demand)continue;const i=empty.filter(i=>local(i)>=s.heat*m.heat).sort((a,b)=>local(b)-local(a))[0];if(i!==undefined){DC.place(S,i,s.id);done=true;break}}
  if(!done){const cs=DC.BLOCKS.filter(b=>b.cat==='cool'&&b.cool&&!b.size&&DC.unlocked(S,b.id)).sort((a,b)=>b.cool-a.cool);for(const c of cs){if(S.money>=DC.costOf(S,c.id)&&c.kw<=d.cap-d.demand){DC.place(S,empty[empty.length-1],c.id);break}}}
  if(S.mission.id==='m6'&&DC.unlocked(S,'solar')&&S.money>8000&&(d.kwProd||0)<34)DC.place(S,empty[0],'solar');
  if(S.mission.id==='m8'&&!S.cells.some(c=>c.b&&c.b.id==='cont')){const i=S.cells.findIndex((c,i)=>DC.canPlace(S,i,'cont'));if(i>=0)DC.place(S,i,'cont')}
 }return S}
for(const M of DC.MISSIONS){const S=play(DC.newMission(M.id),M.limit);console.log(M.id.padEnd(4),M.name.padEnd(28),S.mission.done?'OK '+DC.fmtTime(S.mission.time)+' '+S.mission.stars+'★':'NON '+(S.mission.failed||''),'net',DC.fmt(S._d.net),'maxT',S._d.maxT.toFixed(0),'fires',S.stats.fires)}
{const S=DC.newMission('m7');let k=0;const orig=S;for(let t=0;t<6;t++){play(S,60);const d=S._d;console.log('t',S.t|0,'money',DC.fmt(S.money),'net',DC.fmt(d.net),'ai',d.comp.ai.toFixed(0),'blocks',S.cells.filter(c=>c.b).map(c=>c.b.id).join(','),'bo',S.stats.blackouts,'cap',d.cap.toFixed(0),'dem',d.demand.toFixed(1),'blackout',S.blackout.toFixed(1))}}
