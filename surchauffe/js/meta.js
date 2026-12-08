// Surchauffe — méta-progression et contenu de fond de partie (aucun DOM).
// Conseil d'administration (brevets), étoiles de site, recherches répétables, défis,
// marché de l'électricité, vent, sites secondaires, assurance, Essaim de Dyson sans fin.
var DC = globalThis.DC || (globalThis.DC = {});
(function(){
const B = DC.B;
const r01 = S => { let a = S.rng[1] = (S.rng[1] + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
DC.r01 = r01;
const fx = (S,name,data) => (S._fx || (S._fx = [])).push(Object.assign({name}, data||{}));

// ---------- niveaux ----------
DC.cons = (S,id) => (S.cons && S.cons[id]) || 0;
DC.rtLvl = (S,id) => (S.rt && S.rt[id]) || 0;
DC.rank = S => S.siteId==='dyson' ? (S.dysonRank||1) : 0;

// ---------- modificateurs (s'ajoutent à ceux de sim.js) ----------
const baseMods = DC.mods;
DC.mods = function(S){
  const m = baseMods(S), c = id => DC.cons(S,id);
  for(const t of DC.RTECHS){ const l = DC.rtLvl(S,t.id); if(l) for(const k in t.fx) m[k] += t.fx[k]*l; }
  m.inc *= 1 + .06*c('c_inc'); m.cool *= 1 + .05*c('c_cool'); m.heat *= 1 - .04*c('c_heat');
  m.rp *= 1 + .1*c('c_rp'); m.elec *= 1 - .06*c('c_elec'); m.shares *= 1 + .1*c('c_shares');
  m.sec += .1*c('c_sec'); m.slots += c('c_slots'); m.defi += c('c_defi');
  const r = DC.rank(S); if(r){ m.heat *= 1 + .15*(r-1); m.elec *= 1 + .2*(r-1); m.inc *= 1 + .15*(r-1); }
  m.heat = Math.max(.2, m.heat);
  return m;
};

// ---------- conseil d'administration ----------
DC.consCost = (S,id) => { const c = DC.CN[id], l = DC.cons(S,id); return l >= c.max ? Infinity : c.cost[l]; };
DC.buyCons = function(S,id){ const c = DC.CN[id]; if(!c) return false; const k = DC.consCost(S,id);
  if(k===Infinity || (S.patents||0) < k) return false;
  S.patents -= k; S.cons[id] = DC.cons(S,id) + 1; fx(S,'tech'); DC.log(S,`Conseil : ${c.name} niveau ${S.cons[id]}`,'good');
  if(Object.values(S.cons).reduce((a,b) => a+b, 0) >= 10) DC.ach(S,'cons10'); return true; };
DC.patent = function(S,n,why){ if(S.mode!=='career' && S.mode!=='coop') return; S.patents = (S.patents||0) + n; S.stats.patents = (S.stats.patents||0) + n; DC.log(S,`+${n} brevet${n>1?'s':''}${why?' : '+why:''}`,'ach'); };

// ---------- recherches répétables ----------
DC.rtOpen = S => Object.keys(S.techs).length >= 30;
DC.rtCost = (S,id) => { const t = DC.RT[id], l = DC.rtLvl(S,id); return l >= t.max ? Infinity : Math.round(t.base * Math.pow(1.6, l)); };
DC.buyRt = function(S,id){ const t = DC.RT[id]; if(!t || !DC.rtOpen(S)) return false; const c = DC.rtCost(S,id); if(c===Infinity || S.rp < c) return false;
  S.rp -= c; S.rt[id] = DC.rtLvl(S,id) + 1; fx(S,'tech'); DC.log(S,`${t.name} niveau ${S.rt[id]}`,'good');
  if(Object.values(S.rt).reduce((a,b) => a+b, 0) >= 10) DC.ach(S,'rt10'); return true; };

// ---------- marché de l'électricité et vent ----------
DC.spot = S => (S.spot||1) * (S.ev.cur && S.ev.cur.id==='pricespike' ? 3 : 1);
DC.windNow = S => { const site = DC.site(S), air = site.air==null ? 1 : site.air; return (S.wind==null ? .5 : S.wind) * air; };
function marketTick(S,dt){
  // marche aléatoire qui revient vers 1, plus agitée avec la règle « spot »
  const vol = .02 * (S.rules.spot || 1), s = S.spot || 1;
  S.spot = Math.max(.35, Math.min(2.6, s + (1 - s)*.004*dt*10 + (r01(S)-.5)*vol*Math.sqrt(dt*10)));
  S.wind = Math.max(0, Math.min(1, (S.wind==null ? .5 : S.wind) + (r01(S)-.5)*.03*Math.sqrt(dt*10)));
}

// ---------- assurance et incendies ----------
DC.insurCost = S => Math.max(1, ((S._d && S._d.gross) || 0) * .03);
DC.toggleInsur = function(S){ if(!S.techs.b7) return false; S.insur = !S.insur; DC.log(S, S.insur ? 'Assurance incendie souscrite (3 % du revenu brut)' : 'Assurance résiliée', 'info'); return true; };
DC.onFire = function(S,id){ if(!S.insur) return; const g = Math.round(B[id].cost * .8); S.money += g; DC.log(S,`L’assurance rembourse ${DC.fmt(g)} $`,'good'); DC.ach(S,'insur'); };
DC.fireDur = S => 6 * (1 - .25*DC.cons(S,'c_fire'));
DC.spreadChance = S => .04 * (1 - .25*DC.cons(S,'c_fire'));

// ---------- défis (quêtes en cours de partie) ----------
DC.defiSlots = S => 2 + DC.mods(S).defi;
const DEFIS = ['earn','cool','comp','ctr','safe','prod','rep'];
function defiMake(S){
  const d = S._d || {comp:{}}, inc = Math.max(5, DC.lastInc(S)), have = new Set(S.defis.map(x => x.k));
  const pool = DEFIS.filter(k => !have.has(k) && (k!=='prod' || (d.kwProd||0) > 2) && (k!=='comp' || Object.values(d.comp).some(v => v>0))
    && (k!=='ctr' || S.active.length>0 || S.offers.length>0) && (k!=='rep' || S.rep < 96));
  if(!pool.length) return null;
  const k = pool[Math.floor(r01(S)*pool.length)], o = {id:Math.floor(r01(S)*1e9).toString(36), k, el:0, hold:0, prog:0, base:0};
  if(k==='earn'){ o.n = Math.round(inc*150*(.8+r01(S)*.4)); o.lim = 240; o.base = S.stats.earned; }
  if(k==='cool'){ o.n = Math.max(32, Math.round(((d.maxT>-100?d.maxT:40) - 6)/2)*2); o.need = 90; o.lim = 300; }
  if(k==='comp'){ const ks = Object.keys(d.comp).filter(x => d.comp[x]>0); o.type = ks[Math.floor(r01(S)*ks.length)]; o.n = Math.ceil(d.comp[o.type]*1.25 + 3); o.need = 60; o.lim = 420; }
  if(k==='ctr'){ o.n = 2; o.lim = 420; o.base = S.stats.done; }
  if(k==='safe'){ o.need = 240; o.lim = 260; o.base = S.stats.fires + S.stats.blackouts; }
  if(k==='prod'){ o.n = Math.ceil((d.kwProd||0)*1.3 + 2); o.need = 60; o.lim = 420; }
  if(k==='rep'){ o.n = 4; o.lim = 400; o.base = S.rep; }
  o.money = Math.round(Math.max(50, inc*25) * (S.rules.defi||1)); o.rp = Math.round(Math.max(10, (d.rp||0)*20) * (S.rules.defi||1));
  return o;
}
DC.defiText = function(o){ const F = DC.fmt;
  return ({earn:`Gagner ${F(o.n)} $`, cool:`Garder toute la salle sous ${o.n} °C pendant ${o.need} s`, comp:`Tenir ${F(o.n)} de calcul ${DC.CTYPE[o.type]?DC.CTYPE[o.type].name:o.type} pendant ${o.need} s`,
    ctr:`Réussir ${o.n} contrats`, safe:`Aucun incendie ni blackout pendant ${o.need} s`, prod:`Produire ${F(o.n)} kW sur place pendant ${o.need} s`, rep:`Gagner ${o.n} points de réputation`})[o.k] || o.k; };
DC.defiProg = o => Math.max(0, Math.min(1, o.need ? o.hold/o.need : o.prog));
DC.dropDefi = function(S,id){ const k = S.defis.findIndex(o => o.id===id); if(k<0) return false; S.defis.splice(k,1); S.defiWait = 45; return true; };
function defiTick(S,dt,d){
  S.defiWait = (S.defiWait||0) - dt;
  if(S.defis.length < DC.defiSlots(S) && S.defiWait <= 0 && S.cells.some(c => c.b)){ const o = defiMake(S); if(o) S.defis.push(o); S.defiWait = 60; }
  for(const o of S.defis){ o.el += dt; let ok = false;
    if(o.k==='earn'){ o.prog = (S.stats.earned - o.base)/o.n; ok = o.prog >= 1; }
    if(o.k==='cool'){ if(d.maxT < o.n) o.hold += dt; else o.hold = 0; ok = o.hold >= o.need; }
    if(o.k==='comp'){ if((d.comp[o.type]||0) >= o.n) o.hold += dt; else o.hold = 0; ok = o.hold >= o.need; }
    if(o.k==='prod'){ if((d.kwProd||0) >= o.n) o.hold += dt; else o.hold = 0; ok = o.hold >= o.need; }
    if(o.k==='ctr'){ o.prog = (S.stats.done - o.base)/o.n; ok = o.prog >= 1; }
    if(o.k==='rep'){ o.prog = (S.rep - o.base)/o.n; ok = o.prog >= 1; }
    if(o.k==='safe'){ if(S.stats.fires + S.stats.blackouts > o.base){ o.hold = 0; o.base = S.stats.fires + S.stats.blackouts; } else o.hold += dt; ok = o.hold >= o.need; }
    if(ok){ o.done = true; S.money += o.money; S.rp += o.rp; S.stats.earned += o.money; S.stats.defis = (S.stats.defis||0) + 1; S.run.defis = (S.run.defis||0) + 1;
      DC.log(S,`Défi réussi : +${DC.fmt(o.money)} $, +${DC.fmt(o.rp)} RP`,'good'); fx(S,'cash');
      if(r01(S) < .1) DC.patent(S,1,'défi remarqué par le conseil');
      if(S.stats.defis >= 10) DC.ach(S,'def10'); if(S.stats.defis >= 100) DC.ach(S,'def100'); }
    else if(o.el >= o.lim) o.done = true; }
  S.defis = S.defis.filter(o => !o.done);
}

// ---------- étoiles de site ----------
DC.sstarVal = (S,k) => (S.run && S.run[k]) || 0;
DC.sstarText = st => ({net:`Revenu net ${DC.fmt(st.n)} $/s`, done:`${st.n} contrats réussis sur ce site`, cool:`${DC.fmt(st.n)} de refroidissement installé`, defis:`${st.n} défis sur ce site`, prod:`Produire ${DC.fmt(st.n)} kW`, ai:`${DC.fmt(st.n)} de calcul IA`})[st.k];
DC.starCount = S => Object.values(S.sstars||{}).reduce((a,v) => a + v.filter(Boolean).length, 0);
DC.starTotal = () => Object.values(DC.SSTARS).reduce((a,v) => a + v.length, 0);
function starTick(S,d,m){
  const r = S.run; r.net = Math.max(r.net||0, d.net - (d.sec||0)); r.prod = Math.max(r.prod||0, d.kwProd||0); r.ai = Math.max(r.ai||0, d.comp.ai||0);
  let cool = 0; for(const c of S.cells){ const b = c.b; if(!b) continue; const def = B[b.id]; cool += ((def.cool||0) + (def.ext||0) + (def.row||0)*S.w) * DC.lv(b,'cool'); } r.cool = Math.max(r.cool||0, cool*m.cool);
  if(S.mode!=='career' && S.mode!=='coop') return;
  const list = DC.SSTARS[S.siteId]; if(!list) return; const got = S.sstars[S.siteId] || (S.sstars[S.siteId] = list.map(() => false));
  list.forEach((st,k) => { if(!got[k] && DC.sstarVal(S,st.k) >= st.n){ got[k] = true; DC.log(S,`Étoile de site : ${DC.sstarText(st)}`,'ach'); fx(S,'ach'); DC.patent(S,2,'étoile de site'); } });
  const n = DC.starCount(S); if(n >= 9) DC.ach(S,'star9'); if(n >= DC.starTotal()) DC.ach(S,'starall');
}

// ---------- sites secondaires ----------
DC.secInc = (S,m) => Object.values(S.subs||{}).reduce((a,v) => a+v, 0) * (1 + (m || DC.mods(S)).sec);

// ---------- boucle (appelée par DC.tick, autorité seulement) ----------
DC.metaTick = function(S,dt,d,m){
  marketTick(S,dt);
  defiTick(S,dt,d);
  if(S.insur){ const p = DC.insurCost(S); S.money -= p*dt; d.insur = p; }
  if(Math.round(S.t/dt) % 10 === 0){ starTick(S,d,m); if(S.stats.earned >= 1e12) DC.ach(S,'t1'); if(d.fusionOn) DC.ach(S,'fusion'); }
};

// ---------- prestige : brevets, sites secondaires, conseil ----------
DC.patentsFor = (S,gain) => 1 + Math.floor(Math.sqrt(gain)/3) + (S.siteId==='dyson' ? Math.min(5, S.dysonRank||1) : 0);
DC.afterPrestige = function(S,prevSite,gain,run,patents){
  const sec = Math.round(Math.max(0, run.net||0) * .02); if(sec > 0 && S.mode==='career') S.subs[prevSite] = Math.max(S.subs[prevSite]||0, sec);
  DC.patent(S, patents, 'prestige');
  if(S.siteId==='dyson'){ S.dysonRank = (S.dysonRank||0) + 1; if(S.dysonRank >= 5) DC.ach(S,'dyson5'); }
  if(S.siteId==='moon') DC.ach(S,'moon'); if(S.siteId==='mars') DC.ach(S,'mars'); if(S.siteId==='dyson') DC.ach(S,'dyson');
  S.money += 5000*DC.cons(S,'c_start'); S.gridLv = Math.min(DC.GRID.length-1, DC.cons(S,'c_grid')); S.rep = Math.max(S.rep, 10*DC.cons(S,'c_rep'));
};
})();
