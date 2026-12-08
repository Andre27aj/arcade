require('../js/data.js');require('../js/sim.js');require('../js/meta.js');const {step}=require('./bot.js');
for(const M of PE.MISSIONS){const S=PE.newMission(M.id);for(let k=0;k<M.limit*10&&!S.mission.done&&!S.mission.failed;k++){PE.tick(S);if(k%10===0)step(S)}
console.log(M.id,M.name.padEnd(26),S.mission.done?'OK '+PE.fmtTime(S.mission.time)+' '+S.mission.stars+'★':'NON '+(S.mission.failed||''),'hype',S._d.hype.toFixed(0),'sat',S._d.sat.toFixed(0),'/min',PE.fmt(S._d.perMin),JSON.stringify(S.stats.arch))}
