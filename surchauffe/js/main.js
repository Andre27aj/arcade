// Surchauffe — boucle principale, sauvegardes, modes
var DC = globalThis.DC || (globalThis.DC = {});
(function(){
const KEYS = {career:'surchauffe-save-v1', coop:'surchauffe-coop'};
let S = null, opt = {key:KEYS.career}, acc = 0, last = performance.now(), saveT = 0, humT = 0, lbT = 0;
function save(){ if(!S || opt.nosave || !opt.key || S._client) return; try{ localStorage.setItem(opt.key, DC.serialize(S)); }catch(_){} }
function read(kind){ try{ const s = localStorage.getItem(KEYS[kind]); if(s) return DC.deserialize(s); }catch(err){ console.warn(err); } return null; }
DC.main = {
  replace(s, o){ save(); S = s; opt = o || {key:KEYS.career}; S._log = []; DC.ui.bind(S); save(); },
  load(kind){ const s = read(kind) || DC.newGame(); if(kind==='career') s.mode = 'career'; this.replace(s, {key:KEYS[kind]}); return s; },
  peek: read,
  hasSave(kind){ try{ return !!localStorage.getItem(KEYS[kind]); }catch(_){ return false; } },
  save, get S(){ return S; },
};

// démarrage : carrière chargée en fond, écran titre par-dessus
S = read('career') || DC.newGame(); S.mode = 'career';
const cv = document.getElementById('cv');
const fit = () => DC.R.resize(cv);
const ro = new ResizeObserver(fit); ro.observe(document.getElementById('stage')); fit();
DC.ui.bind(S);
DC.ui.title();
DC.net.init();

function loop(now){
  const dt = Math.min(.25, (now-last)/1000); last = now;
  const run = !DC.V.menu && !DC.V.halt && !DC.net.waiting() && !(DC.net.G && DC.net.G.mode==='versus' && !S.vs);
  if(run){ acc += dt*DC.V.speed; let n = 0; while(acc >= DC.DT && n < 60){ DC.tick(S); acc -= DC.DT; n++; } if(n >= 60) acc = 0; }
  else acc = 0;
  DC.net.tick(dt);
  if(!DC.V.menu){ DC.ui.update(); DC.ui.frame(dt); }
  saveT += dt; if(saveT > 20){ saveT = 0; save(); }
  lbT += dt; if(lbT > 300){ lbT = 0; if(S.mode==='career') DC.net.submitCareer(S); }
  humT += dt; if(humT > 1){ humT = 0; const d = S._d || {}; DC.audio.setHum(run ? (d.srv||0) : 0, Math.max(0,(d.maxT||25)-40)); if(run && (d.maxT||0) > DC.mods(S).fireT-12 && DC.V.speed) DC.audio.play('beep'); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => { if(document.hidden) save(); else { if(S.mode==='career' && !DC.V.menu){ const r = DC.offline(S, Date.now()); if(r) DC.ui.offlineModal(r); } last = performance.now(); } });
window.addEventListener('beforeunload', save);
window.addEventListener('pagehide', save);
})();
