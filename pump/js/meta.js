// Pump Empire — progression longue : savoir-faire, héritage, contrats, abonnés, poulains, étoiles de quartier, Panthéon.
// Simulation pure (aucun DOM). Chargé après sim.js.
var PE = globalThis.PE || (globalThis.PE = {});
(function(){
const I = PE.I, A = PE.A;
const her = (S,id) => (S.her && S.her[id]) || 0, kn = (S,id) => !!(S.know && S.know[id]);
PE.her = her; PE.kn = kn;

// ---------- modificateurs agrégés (mis en cache, vidés par PE.dirtyMods) ----------
PE.tier = S => S.qId==='panth' ? Math.max(1, S.panth||1) : 0;
PE.mods = function(S){
  if(S._m) return S._m; const t = PE.tier(S);
  return S._m = {
    hype: 1 + .05*her(S,'h_hype'),
    rate: (1 + .06*her(S,'h_rate')) * (kn(S,'k_hours') ? 1.2 : 1) * (S.rules.rate||1),
    pay: (1 + .06*her(S,'h_pay')) * (1 + .3*t),
    cost: 1 - .06*her(S,'h_cost'),
    wear: (1 - .15*her(S,'h_wear')) * (kn(S,'k_maint') ? .7 : 1),
    pat: (1 + .08*her(S,'h_pat')) * (kn(S,'k_queue') ? 1.2 : 1) * Math.pow(.95, t),
    cap: 1 + .1*her(S,'h_cap'),
    rent: (1 - .07*her(S,'h_rent')) * (1 + .35*t),
    sal: (1 - .08*her(S,'h_sal')) * (kn(S,'k_hours') ? 1.2 : 1),
    off: .5 + .15*her(S,'h_off'),
    fr: (1 + .2*her(S,'h_fr')) * (kn(S,'k_franch') ? 1.25 : 1),
    dirt: kn(S,'k_clean') ? .75 : 1,
    nutri: kn(S,'k_nutri') ? 1.5 : 1,
    ev: kn(S,'k_event') ? 2 : 1,
    price: kn(S,'k_price') ? 1.2 : 1,
  };
};
PE.dirtyMods = S => { S._m = null; };

// ---------- personnel : expérience ----------
const XP = [240, 900, 2400];
PE.staffStars = (S,id) => { const x = (S.sxp && S.sxp[id]) || 0; return XP.filter(v => x >= v).length; };
PE.staffEff = (S,id) => 1 + .1*PE.staffStars(S,id);
PE.staffNext = (S,id) => { const x = (S.sxp && S.sxp[id]) || 0, n = XP.find(v => x < v); return n ? {need:n, have:x} : null; };
PE.staffStart = S => { const l = her(S,'h_staff'); const x = l ? XP[l-1] : 0; S.sxp = {recep:x, clean:x, tech:x, coach:x, cm:x}; };

// ---------- savoir-faire ----------
PE.knowCost = (S,id) => Math.round(PE.K[id].cost * (1 + .5*Math.min(12, S.prestiges||0)) * (1 - .15*her(S,'h_know')));
PE.canLearn = (S,id) => { const k = PE.K[id]; return !!k && !kn(S,id) && (!k.req || kn(S,k.req)); };
PE.learn = function(S,id){ if(!PE.canLearn(S,id)) return false; const c = PE.knowCost(S,id); if(S.money < c) return false;
  S.money -= c; S.know[id] = true; PE.dirtyMods(S); PE.fx(S,'buy'); PE.log(S,`Savoir-faire : ${PE.K[id].name}`,'good');
  const n = Object.keys(S.know).length; if(n >= 5) PE.ach(S,'know5'); if(n >= PE.KNOW.length) PE.ach(S,'knowall'); return true; };

// ---------- héritage ----------
PE.herCost = (S,id) => { const h = PE.H[id], l = her(S,id); return l >= h.max ? Infinity : h.cost[l]; };
PE.buyHer = function(S,id){ const h = PE.H[id]; if(!h) return false; const c = PE.herCost(S,id); if((S.laurels||0) < c) return false;
  S.laurels -= c; S.her[id] = her(S,id) + 1; PE.dirtyMods(S); PE.fx(S,'ach'); PE.log(S,`Héritage : ${h.name} niveau ${S.her[id]}`,'ach');
  if(Object.values(S.her).reduce((a,b) => a+b, 0) >= 10) PE.ach(S,'her10'); return true; };
PE.laurel = function(S,n,why){ if(S.mode!=='career' && S.mode!=='coop') return; S.laurels = (S.laurels||0) + n; PE.log(S,`+${n} laurier${n>1?'s':''} 🏅 ${why}`,'ach'); };

// ---------- contrats ----------
PE.ctSlots = S => 3 + her(S,'h_ct');
function ctMake(S){
  const d = S._d || {}, rate = Math.max(2, d.rate || 2), r = Math.max(300, d.perMin || 0), T = Math.round(120 + PE.r01(S)*120);
  const sa = S.stats.arch, tot = Object.values(sa).reduce((a,b) => a+b, 0) || 1;
  const archs = Object.keys(sa).filter(a => A[a] && PE.lastHype(S) >= A[a].hype && sa[a]/tot > .04);
  const mu = S.stats.mus || {}, mtot = Object.values(mu).reduce((a,b) => a+b, 0) || 1, muses = Object.keys(mu).filter(m => mu[m]/mtot > .06);
  const have = new Set(S.ct.filter(c => c.k!=='arch' && c.k!=='mus').map(c => c.k));
  let types = ['served','earn','pr','sat'].concat(archs.length ? ['arch','arch'] : [], muses.length ? ['mus','mus'] : [], S.staff.clean ? ['clean'] : []).filter(k => !have.has(k));
  if(!types.length) types = ['served'];
  const k = types[Math.floor(PE.r01(S)*types.length)], C = PE.CONTRACTS.find(x => x.id===k), per = T/60;
  const c = {k, t:T, tmax:T, brand:C.brand[Math.floor(PE.r01(S)*C.brand.length)], h:0};
  if(k==='served'){ c.n = Math.max(4, Math.round(rate*per*.85)); c.base = S.stats.served; }
  if(k==='arch'){ const free = archs.filter(a => !S.ct.some(o => o.a===a)); c.a = (free.length ? free : archs)[Math.floor(PE.r01(S)*(free.length||archs.length))]; c.n = Math.max(2, Math.round(rate*per*sa[c.a]/tot*.85)); c.base = sa[c.a]||0; }
  if(k==='mus'){ const free = muses.filter(m => !S.ct.some(o => o.m===m)); c.m = (free.length ? free : muses)[Math.floor(PE.r01(S)*(free.length||muses.length))]; c.n = Math.max(4, Math.round(rate*per*2.6*mu[c.m]/mtot*.85)); c.base = mu[c.m]||0; }
  if(k==='earn'){ c.n = Math.round(Math.max(400, d.gross||0)*per*1.1); c.base = S.stats.earned; }
  if(k==='pr'){ c.n = Math.max(2, Math.round(rate*per*2.6*.04*.8)); c.base = S.stats.prs; }
  if(k==='sat'){ c.n = Math.round(Math.min(85, Math.max(60, (S.satAvg||60)+4))); c.hold = 45; }
  if(k==='clean'){ c.n = Math.max(1.5, +((d.dirt||5)*.6).toFixed(1)); c.hold = 45; }
  c.rew = Math.round(r*per*.3*(S.rules.ct||1)); c.laurel = PE.r01(S) < .12 ? 1 : 0;
  return c;
}
PE.ctText = c => ({served:`Accueillir ${c.n} clients`, arch:`Accueillir ${c.n} × ${A[c.a]?A[c.a].name:''}`, mus:`${c.n} séances ${PE.MUSCLES[c.m]?'« '+PE.MUSCLES[c.m].toLowerCase()+' »':''}`, earn:`Encaisser ${PE.fmt(c.n)} €`, pr:`${c.n} records battus`, sat:`Satisfaction ≥ ${c.n} % pendant ${c.hold} s`, clean:`Saleté < ${c.n} pendant ${c.hold} s`})[c.k] || '';
PE.ctProg = (S,c) => { if(c.hold) return c.h/c.hold;
  const v = c.k==='served' ? S.stats.served : c.k==='arch' ? (S.stats.arch[c.a]||0) : c.k==='mus' ? ((S.stats.mus||{})[c.m]||0) : c.k==='earn' ? S.stats.earned : c.k==='pr' ? S.stats.prs : 0;
  return (v - c.base)/c.n; };
PE.ctRerollCost = c => Math.round(Math.max(200, c.rew*.25));
PE.ctReroll = function(S,k){ const c = S.ct[k]; if(!c) return false; const cost = PE.ctRerollCost(c); if(S.money < cost) return false; S.money -= cost; S.ct[k] = ctMake(S); return true; };
function ctTick(S,dt){
  if(S.mode==='versus') return; const d = S._d || {};
  if(!S.items.some(it => I[it.id].desk)) return;
  S.ctWait = (S.ctWait||0) - dt;
  while(S.ct.length < PE.ctSlots(S) && S.ctWait <= 0){ S.ct.push(ctMake(S)); S.ctWait = 20; }
  for(let i = S.ct.length-1; i >= 0; i--){ const c = S.ct[i]; c.t -= dt;
    if(c.k==='sat') c.h = (d.sat||0) >= c.n ? c.h + dt : 0;
    if(c.k==='clean') c.h = (d.dirt==null ? 99 : d.dirt) < c.n ? c.h + dt : 0;
    if(PE.ctProg(S,c) >= 1){ S.ct.splice(i,1); PE.earn(S, c.rew); S.stats.ct = (S.stats.ct||0) + 1; S.run.ct++; S.ctWait = Math.max(S.ctWait, 8);
      PE.log(S,`Contrat rempli (${c.brand}) : +${PE.fmt(c.rew)} €`,'good'); PE.fx(S,'cash'); if(c.laurel) PE.laurel(S,1,'(contrat en or)');
      if(S.stats.ct >= 10) PE.ach(S,'ct10'); if(S.stats.ct >= 100) PE.ach(S,'ct100'); }
    else if(c.t <= 0){ S.ct.splice(i,1); S.ctWait = Math.max(S.ctWait, 12); } }
}

// ---------- abonnés ----------
PE.subCap = S => Math.round(20 + ((S._d && S._d.cap) || 0)*.6);
PE.subFee = S => PE.priceRef(S) * .24 * PE.mods(S).pay;    // € par abonné et par minute
PE.onLeave = function(S,c){
  if(kn(S,'k_loyal') && c.sat >= 75 && S.subs < PE.subCap(S) && PE.r01(S) < .15){ S.subs++; if(S.subs >= 50) PE.ach(S,'sub50'); }
};

// ---------- poulains et compétitions ----------
PE.protLvl = p => Math.min(25, 1 + Math.floor(Math.sqrt((p.xp||0)/4)));
PE.protNext = p => { const l = PE.protLvl(p); return l >= 25 ? 1 : ((p.xp||0) - 4*(l-1)*(l-1)) / (4*l*l - 4*(l-1)*(l-1)); };
PE.protMax = S => 2 + (S.staff.coach||0);
PE.onPR = function(S,c){
  if(!kn(S,'k_prot') || S.prot.length >= PE.protMax(S) || A[c.a].pay < 1.2 || c.sat < 60 || PE.r01(S) > .35) return;
  const used = new Set(S.prot.map(p => p.n)), free = PE.PNAMES.filter(n => !used.has(n)), n = free[Math.floor(PE.r01(S)*free.length)] || 'Anonyme';
  S.prot.push({n, a:c.a, xp:0, cd:0, wins:0}); PE.log(S,`${n} (${A[c.a].name}) devient ton poulain !`,'ach'); PE.fx(S,'pr'); PE.ach(S,'prot');
};
PE.compFee = (S,cid) => { const C = PE.COMPS.find(x => x.id===cid); return S.ev.cur && S.ev.cur.id==='season' ? 0 : Math.round(C.prize*.1); };
PE.compChance = (p,C) => Math.max(.05, Math.min(.95, .45 + (PE.protLvl(p) - C.lvl)*.09));
PE.compete = function(S,i,cid){ const p = S.prot[i], C = PE.COMPS.find(x => x.id===cid); if(!p || !C || p.cd > 0) return false;
  const fee = PE.compFee(S,cid); if(S.money < fee) return false; S.money -= fee; p.cd = 300;
  if(PE.r01(S) < PE.compChance(p,C)){ const g = Math.round(C.prize * (S.ev.cur && S.ev.cur.id==='season' ? 1.5 : 1)); PE.earn(S,g); p.wins++; S.stats.wins = (S.stats.wins||0) + 1; S.run.wins++;
    S.vipHype = Math.max(S.vipT > 0 ? S.vipHype||0 : 0, C.hype); S.vipT = 60; PE.log(S,`${p.n} gagne : ${C.name} ! +${PE.fmt(g)} €, +${C.hype} de Hype pendant 1 min`,'ach'); PE.fx(S,'pr'); PE.ach(S,'win1'); if(C.id==='world') PE.ach(S,'worlds');
    const rank = PE.COMPS.indexOf(C); if(C.laurel && (p.best==null || p.best < rank)) PE.laurel(S, C.laurel, `(${p.n} : premier titre ${C.name})`); p.best = Math.max(p.best==null ? -1 : p.best, rank); }
  else { p.xp += 3; PE.log(S,`${p.n} échoue : ${C.name}. L’expérience paiera.`,'warn'); }
  return true; };
PE.unprot = function(S,i){ if(!S.prot[i]) return false; S.prot.splice(i,1); return true; };

// ---------- franchises ----------
PE.frInc = (S,f) => f.inc * Math.pow(1.35, f.lvl||0) * PE.mods(S).fr;
PE.frTotal = S => S.franchises.reduce((a,f) => a + PE.frInc(S,f), 0);
PE.investCost = (S,f) => (f.lvl||0) >= 10 ? Infinity : Math.round(Math.max(3000, f.inc*20) * Math.pow((f.lvl||0)+1, 1.4) * (kn(S,'k_franch') ? .7 : 1));
PE.invest = function(S,i){ const f = S.franchises[i]; if(!f) return false; const c = PE.investCost(S,f); if(S.money < c) return false; S.money -= c; f.lvl = (f.lvl||0) + 1; PE.fx(S,'buy'); PE.log(S,`Franchise ${PE.Q[f.q].name} niveau ${f.lvl}`,'good'); return true; };

// ---------- étoiles de quartier ----------
PE.qstarVal = (S,st) => { const d = S._d || {}, r = S.run || {};
  return st.k==='hype' ? d.hype||0 : st.k==='net' ? d.perMin||0 : st.k==='served' ? r.served||0 : st.k==='arch' ? (r.arch||{})[st.a]||0 : st.k==='subs' ? S.subs||0 : st.k==='ct' ? r.ct||0 : st.k==='wins' ? r.wins||0 : st.k==='satHold' ? r.satH||0 : 0; };
PE.qstarGoal = st => st.k==='satHold' ? 60 : st.n;
PE.qstarText = st => ({hype:`${st.n} de Hype`, net:`${PE.fmt(st.n)} €/min`, served:`${st.n} clients dans cette salle`, arch:`${st.n} × ${A[st.a]?A[st.a].name:''} dans cette salle`, subs:`${st.n} abonnés`, ct:`${st.n} contrats dans cette salle`, wins:`${st.n} compétitions gagnées depuis cette salle`, satHold:`Satisfaction ≥ ${st.n} % pendant 60 s`})[st.k];
PE.starCount = S => Object.values(S.qstars||{}).reduce((a,v) => a + v.filter(Boolean).length, 0);
function starTick(S,dt){
  if(S.mode!=='career' && S.mode!=='coop') return; const list = PE.QSTARS[S.qId]; if(!list) return; const got = S.qstars[S.qId] || (S.qstars[S.qId] = [0,0,0]);
  list.forEach((st,k) => { if(st.k==='satHold') S.run.satH = (S._d && S._d.sat >= st.n) ? (S.run.satH||0) + dt : 0;
    if(!got[k] && PE.qstarVal(S,st) >= PE.qstarGoal(st)){ got[k] = 1; PE.log(S,`★ Étoile de quartier : ${PE.Q[S.qId].name} — ${PE.qstarText(st)}`,'ach'); PE.fx(S,'ach'); PE.laurel(S,2,'(étoile de quartier)');
      const n = PE.starCount(S); if(n >= 9) PE.ach(S,'star9'); if(n >= Object.keys(PE.QSTARS).length*3) PE.ach(S,'starall'); } });
}

// ---------- boucle (appelée chaque tick par PE.tick, côté hôte) ----------
PE.metaTick = function(S,dt,d,L){
  for(const id in S.staff) if(S.staff[id] > 0) S.sxp[id] = (S.sxp[id]||0) + dt;
  ctTick(S,dt);
  // abonnés : cotisation et départs
  if(S.subs > 0){ PE.earn(S, S.subs*PE.subFee(S)/60*dt); const churn = Math.max(0, 65 - (S.satAvg||60))/4000; S.subAcc = (S.subAcc||0) + S.subs*churn*dt; while(S.subAcc >= 1 && S.subs > 0){ S.subAcc -= 1; S.subs--; } }
  // poulains : progressent avec les coachs
  const xr = (1 + .6*(S.staff.coach||0)*PE.staffEff(S,'coach')) * (1 + Math.min(1, (d.hype||0)/200)) / 60;
  for(const p of S.prot){ p.xp += xr*dt; if(p.cd > 0) p.cd -= dt; }
  // cours collectifs
  const st = S.items.find(it => I[it.id].studio && L.spots[it.uid] >= 0);
  if(st){ S.classT = (S.classT==null ? 60 : S.classT) - dt; if(S.classT <= 0){ S.classT = 60; const n = S.clients.filter(c => c.st!=='out' && c.st!=='exit' && c.st!=='in').length;
      if(n){ const g = n * S.price * .15 * PE.mods(S).pay * (kn(S,'k_class') ? 2 : 1) * PE.lvMul(st); PE.earn(S,g); for(const c of S.clients) c.sat = Math.min(100, c.sat + 5); PE.log(S,`Cours collectif : ${n} participants, +${PE.fmt(g)} €`,'info'); } } }
  if(Math.round(S.t/PE.DT) % 10 === 0){ starTick(S,1); if(S.stats.earned >= 1e8) PE.ach(S,'m100'); }
};
})();
