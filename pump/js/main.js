// Pump Empire — boucle principale, sauvegardes, modes
var PE = globalThis.PE || (globalThis.PE = {});
(function(){
const KEYS = {career:'pump-save-v1', coop:'pump-coop'};
let S = null, opt = {key:KEYS.career}, acc = 0, last = performance.now(), saveT = 0, lbT = 0;
function save(){ if(!S || opt.nosave || !opt.key || S._client) return; try{ localStorage.setItem(opt.key, PE.serialize(S)); }catch(_){} }
function read(kind){ try{ const s = localStorage.getItem(KEYS[kind]); if(s) return PE.deserialize(s); }catch(err){ console.warn(err); } return null; }
PE.main = {
  replace(s, o){ save(); S = s; opt = o || {key:KEYS.career}; S._log = []; PE.ui.bind(S); save(); },
  load(kind){ const s = read(kind) || PE.newGame(); if(kind==='career') s.mode = 'career'; this.replace(s, {key:KEYS[kind]}); return s; },
  peek: read, hasSave(kind){ try{ return !!localStorage.getItem(KEYS[kind]); }catch(_){ return false; } }, save, get S(){ return S; },
};
S = read('career') || PE.newGame(); S.mode = 'career';
const cv = document.getElementById('cv'); const fit = () => PE.R.resize(cv); new ResizeObserver(fit).observe(document.getElementById('stage')); fit();
PE.ui.bind(S); PE.ui.title(); PE.net.init();
function loop(now){
  const dt = Math.min(.25, (now-last)/1000); last = now;
  const run = !PE.V.menu && !PE.V.halt && !PE.net.waiting() && !(PE.net.G && PE.net.G.mode==='versus' && !S.vs);
  if(run){ acc += dt*PE.V.speed; let n = 0; while(acc >= PE.DT && n < 60){ PE.tick(S); acc -= PE.DT; n++; } if(n >= 60) acc = 0; } else acc = 0;
  PE.net.tick(dt);
  if(!PE.V.menu){ PE.ui.update(); PE.ui.frame(dt); }
  saveT += dt; if(saveT > 20){ saveT = 0; save(); }
  lbT += dt; if(lbT > 300){ lbT = 0; if(S.mode==='career') PE.net.submitCareer(S); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => { if(document.hidden) save(); else { if(S.mode==='career' && !PE.V.menu){ const r = PE.offline(S, Date.now()); if(r) PE.ui.offlineModal(r); } last = performance.now(); } });
window.addEventListener('beforeunload', save); window.addEventListener('pagehide', save);
})();
