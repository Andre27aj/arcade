// Surchauffe — simulation pure (aucun DOM). Testable en Node.
var DC = globalThis.DC || (globalThis.DC = {});
(function(){
const B = DC.B;
const DT = 0.1, DIFF = 0.8, DAY = 240, SAVE_V = 2;
const DIRS = [[1,0],[0,1],[-1,0],[0,-1]];
DC.DT = DT; DC.DAY = DAY; DC.DIRS = DIRS;

// ---------- hasard à graine (2 flux : 0 = événements, 1 = divers) ----------
function r32(S,k){ let a = S.rng[k] = (S.rng[k] + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rnd = (S,a,b,k) => a + r32(S, k||1) * (b - a);
const pick = (S,arr,k) => arr[Math.floor(r32(S, k||1) * arr.length)];
DC.hash = function(str){ let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
DC.seedRng = (S,seed) => { S.seed = seed >>> 0; S.rng = [S.seed ^ 0x9E3779B9, (S.seed * 2654435761) >>> 0]; };

// ---------- création ----------
const emptyCell = () => ({b:null, T:0, fire:0, burnt:0, p:null});
const RULES0 = {amb:0, elec:1, air:1, forbid:[], wear:1, evRate:1, spot:1, defi:1};
DC.newGame = function(opts){
  opts = opts || {};
  const S = {
    v:SAVE_V, t:0, money:600, rp:0, rep:0, shares:0, prestiges:0, siteId:'garage', mode:'career',
    w:0, h:0, cells:[], exp:0, gridLv:0,
    techs:{}, staff:{tech:0,eng:0,sales:0,manager:0},
    offers:[], active:[], nextOffer:4, ev:{cur:null, warn:null, next:150},
    overload:0, blackout:0, crypto:1, mouse:null, atk:{ddos:0, cut:0},
    stats:{earned:0, fires:0, done:0, failed:0, blackouts:0, played:0, built:0, bestInc:0, repairs:0, defis:0, patents:0, spread:0},
    patents:0, cons:{}, rt:{}, sstars:{}, subs:{}, dysonRank:0, insur:false, spot:1, wind:.5, defis:[], defiWait:20, run:{},
    ach:{}, tut:0, hist:[], lastSeen:Date.now(), seenSites:{garage:true}, rules:Object.assign({},RULES0),
  };
  DC.seedRng(S, opts.seed != null ? opts.seed : (Math.random()*4294967296)>>>0);
  if (opts.keep) Object.assign(S, opts.keep);
  DC.setupSite(S, opts.site || S.siteId);
  return S;
};
DC.setupSite = function(S, id){
  const site = DC.SITE[id];
  S.siteId = id; S.w = site.start[0]; S.h = site.start[1]; S.exp = 0; S.gridLv = 0;
  S.cells = Array.from({length:S.w*S.h}, () => { const c = emptyCell(); c.T = site.amb + (S.rules.amb||0); return c; });
  S.offers = []; S.active = []; S.nextOffer = 3; S.ev = {cur:null, warn:null, next:150};
  S.overload = 0; S.blackout = 0; S.mouse = null; S.hist = []; S.defis = []; S.defiWait = 20; S.run = {}; S.spot = 1;
  S.seenSites[id] = true;
};
// mission / défi : partie paramétrée
DC.newScenario = function(o){
  const S = DC.newGame({seed:o.seed, site:o.site});
  S.mode = o.mode; S.rules = Object.assign({}, RULES0, o.rules||{});
  S.money = o.start && o.start.money != null ? o.start.money : 1000;
  S.rp = (o.start && o.start.rp) || 0; S.rep = (o.start && o.start.rep) || 0;
  for (const t of (o.start && o.start.techs) || []) S.techs[t] = true;
  S.tut = 99;
  for (const c of S.cells) c.T = DC.ambient(S);
  return S;
};

// ---------- modificateurs ----------
DC.mods = function(S){
  const m = {inc:1, heat:1, cool:1, kw:1, elec:1, reward:1, slots:1, thr:0, rep:1, shares:1, wear:1, comp:1, sla:0, rp:1, defi:0, sec:0};
  for (const id in S.techs) { const fx = DC.T[id] && DC.T[id].fx; if (!fx) continue; for (const k in fx) m[k] += fx[k]; }
  m.cool += S.staff.eng * .10;
  m.reward += S.staff.sales * .05;
  m.inc *= DC.shareMul(S.shares);
  m.elec *= S.rules.elec || 1; m.wear *= S.rules.wear || 1;
  m.throttle = 70 + m.thr; m.fireT = 100 + m.thr;
  return m;
};
// bonus des Actions : +5 % chacune jusqu'à 200, puis rendement décroissant (racine)
DC.shareMul = n => 1 + .05*Math.min(n,200) + .5*Math.sqrt(Math.max(0,n-200));
DC.unlocked = (S,id) => { const b = B[id]; return (!b.unlock || !!S.techs[b.unlock]) && !(S.rules.forbid||[]).includes(id); };
DC.site = S => DC.SITE[S.siteId];
DC.idx = (S,x,y) => y*S.w + x;
DC.xy = (S,i) => [i % S.w, (i / S.w) | 0];
DC.inb = (S,x,y) => x>=0 && y>=0 && x<S.w && y<S.h;
DC.neigh4 = function(S,i){ const [x,y] = DC.xy(S,i), r = []; if(x>0) r.push(i-1); if(x<S.w-1) r.push(i+1); if(y>0) r.push(i-S.w); if(y<S.h-1) r.push(i+S.w); return r; };
DC.neigh8 = function(S,i){ const [x,y] = DC.xy(S,i), r = []; for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ if(!dx&&!dy) continue; const X=x+dx, Y=y+dy; if(DC.inb(S,X,Y)) r.push(Y*S.w+X); } return r; };
DC.size = id => B[id].size || 1;
DC.anchor = function(S,i){ const c = S.cells[i]; if(!c) return -1; if(c.b) return i; if(c.p){ const [x,y] = DC.xy(S,i); return DC.idx(S, x-c.p[0], y-c.p[1]); } return -1; };
DC.foot = function(S,i,n){ const [x,y] = DC.xy(S,i), r = []; for(let dy=0;dy<n;dy++) for(let dx=0;dx<n;dx++){ if(!DC.inb(S,x+dx,y+dy)) return null; r.push((y+dy)*S.w + x+dx); } return r; };
DC.blockT = function(S,a){ const b = S.cells[a].b; if(!b) return S.cells[a].T; const n = DC.size(b.id); if(n===1) return S.cells[a].T; let m = -999; for(const j of DC.foot(S,a,n)) m = Math.max(m, S.cells[j].T); return m; };
DC.dayPhase = S => (S.t % DAY) / DAY;
DC.isDay = S => DC.dayPhase(S) < .5;
DC.daylight = S => DC.isDay(S) ? Math.sin(DC.dayPhase(S) * 2 * Math.PI) : 0;
DC.ambient = S => DC.site(S).amb + (S.rules.amb||0) + (S.ev.cur && S.ev.cur.id==='heatwave' ? 15 : 0);
DC.elecFactor = S => (DC.isDay(S) ? 1.4 : .6) * (DC.spot ? DC.spot(S) : 1);
DC.elecPrice = (S,m) => DC.elecFactor(S) * DC.site(S).price * (m || DC.mods(S)).elec;
DC.count = (S,id) => S.cells.reduce((a,c) => a + (c.b && c.b.id===id ? 1 : 0), 0);
DC.costOf = (S,id) => Math.round(B[id].cost * Math.pow(1.07, DC.count(S,id)));
DC.expandCost = S => Math.round(400 * Math.pow(2.1, S.exp) * DC.site(S).price);
DC.gridCost = S => DC.GRID[S.gridLv+1] ? Math.round(DC.GRID[S.gridLv+1].cost * DC.site(S).price) : Infinity;
DC.hireCost = (S,id) => Math.round(DC.S[id].base * Math.pow(3, S.staff[id]));
DC.salary = S => DC.STAFF.reduce((a,s) => a + s.sal * S.staff[s.id] * Math.pow(1.6, Math.max(0, S.staff[s.id]-1)), 0);
DC.upCost = (S,i) => { const a = DC.anchor(S,i), b = a>=0 && S.cells[a].b; if(!b || b.lvl>=3) return Infinity; return Math.round(B[b.id].cost * (b.lvl===1 ? .9 : 1.8)); };
DC.repairCost = (S,i) => { const a = DC.anchor(S,i), b = a>=0 && S.cells[a].b; if(!b) return 0; return Math.round(B[b.id].cost * .12 * b.lvl * (b.broken ? 1 : Math.max(.2, b.wear/100))); };
// effets du niveau d'un bloc
DC.lv = (b,k) => { const L = (b.lvl||1) - 1; return ({inc:1+.45*L, comp:1+.45*L, heat:1+.12*L, cool:1+.35*L, rp:1+.5*L, prod:1+.3*L, batt:1+.5*L, kw:1+.1*L})[k] || 1; };
DC.wears = def => !!(def.inc || def.cool || def.ext || def.rp || def.kw < 0 || def.solar);

function log(S, msg, kind){ if(S._client) return; (S._log || (S._log = [])).push({msg, kind:kind||'info', t:S.t}); }
function fx(S, name, data){ (S._fx || (S._fx = [])).push(Object.assign({name}, data||{})); }
DC.log = log;

// ---------- actions joueur ----------
DC.canPlace = function(S,i,id,ignoreLock){
  const f = DC.foot(S,i,DC.size(id)); if(!f) return false;
  if(!ignoreLock && !DC.unlocked(S,id)) return false;
  return f.every(j => { const c = S.cells[j]; return !c.b && !c.p && c.fire<=0 && c.burnt<=0; });
};
function setBlock(S,i,b){ const n = DC.size(b.id), f = DC.foot(S,i,n), [x,y] = DC.xy(S,i);
  for(const j of f){ const [X,Y] = DC.xy(S,j); if(j===i){ S.cells[j].b = b; S.cells[j].p = null; } else { S.cells[j].b = null; S.cells[j].p = [X-x, Y-y]; } } }
function clearBlock(S,a){ const b = S.cells[a].b; if(!b) return; for(const j of DC.foot(S,a,DC.size(b.id)) || [a]){ S.cells[j].b = null; S.cells[j].p = null; } }
DC.place = function(S,i,id,opt){
  opt = opt || {};
  if(!DC.canPlace(S,i,id)) return false;
  const cost = opt.free ? 0 : DC.costOf(S,id);
  if(S.money < cost){ log(S,'Pas assez d’argent','bad'); return false; }
  S.money -= cost;
  setBlock(S,i,{id, off:false, offT:0, store:0, paid:cost, dir:B[id].flow ? (opt.dir||0) : 0, lvl:1, wear:0, broken:false});
  S.stats.built++; ach(S,'first'); fx(S,'place',{i}); tut(S,'place');
  return true;
};
DC.sell = function(S,i){ const a = DC.anchor(S,i); if(a<0) return false; const b = S.cells[a].b; S.money += Math.round((b.paid || B[b.id].cost) * .5); clearBlock(S,a); fx(S,'sell',{i:a}); return true; };
DC.lift = function(S,i){ const a = DC.anchor(S,i); if(a<0) return null; const b = S.cells[a].b; clearBlock(S,a); return {b, from:a}; };
DC.drop = function(S,i,b){ if(!DC.canPlace(S,i,b.id,true)) return false; setBlock(S,i,b); fx(S,'place',{i}); return true; };
DC.rotate = function(S,i){ const a = DC.anchor(S,i); if(a<0) return false; const b = S.cells[a].b; if(!B[b.id].flow) return false; b.dir = (b.dir+1) % 4; fx(S,'click'); return true; };
DC.upgrade = function(S,i){ const a = DC.anchor(S,i), c = DC.upCost(S,i); if(a<0 || c===Infinity) return false; if(S.money < c){ log(S,'Pas assez d’argent pour améliorer','bad'); return false; }
  const b = S.cells[a].b; S.money -= c; b.lvl++; b.paid = (b.paid||0) + c; fx(S,'buy'); log(S,`${B[b.id].name} amélioré au niveau ${b.lvl}`,'good'); return true; };
DC.repair = function(S,i,auto){ const a = DC.anchor(S,i); if(a<0) return false; const b = S.cells[a].b; if(!b.broken && b.wear < 30) return false;
  const c = Math.round(DC.repairCost(S,i) * (auto ? .6 : 1)); if(S.money < c){ if(!auto) log(S,`Réparation : ${DC.fmt(c)} $ nécessaires`,'bad'); return false; }
  S.money -= c; b.wear = 0; if(b.broken){ b.broken = false; S.stats.repairs++; } fx(S, auto ? 'plug' : 'buy'); return true; };
// actions groupées : améliorer (le moins cher d'abord), réparer et rebrancher tout
const anchorsOf = (S,id) => { const r = []; for(let i=0;i<S.cells.length;i++){ const b = S.cells[i].b; if(b && (!id || b.id===id)) r.push(i); } return r; };
DC.upAllCost = (S,id) => anchorsOf(S,id).reduce((a,i) => { const b = S.cells[i].b; return a + (b.lvl>=3 ? 0 : Math.round(B[b.id].cost * (b.lvl===1 ? 2.7 : 1.8))); }, 0);
DC.upgradeAll = function(S,id){ let n = 0, spent = 0; const list = anchorsOf(S,id);
  for(let k=0;k<3000;k++){ let best = -1, bc = Infinity; for(const i of list){ const c = DC.upCost(S,i); if(c < bc){ bc = c; best = i; } }
    if(best<0 || bc > S.money) break; const b = S.cells[best].b; S.money -= bc; b.lvl++; b.paid = (b.paid||0) + bc; n++; spent += bc; }
  if(n){ fx(S,'buy'); log(S,`${n} amélioration${n>1?'s':''} pour ${DC.fmt(spent)} $`,'good'); } else log(S,'Rien à améliorer avec l’argent actuel','warn'); return n > 0; };
DC.repairAllCost = S => anchorsOf(S).reduce((a,i) => { const b = S.cells[i].b; return a + (b.broken || b.wear >= 30 ? DC.repairCost(S,i) : 0); }, 0);
DC.repairAll = function(S){ let n = 0, plug = 0; const list = anchorsOf(S).filter(i => { const b = S.cells[i].b; if(b.off){ b.off = false; plug++; } return b.broken || b.wear >= 30; })
    .sort((x,y) => (S.cells[y].b.broken - S.cells[x].b.broken) || (S.cells[y].b.wear - S.cells[x].b.wear));
  for(const i of list){ const b = S.cells[i].b, c = DC.repairCost(S,i); if(S.money < c) break; S.money -= c; b.wear = 0; if(b.broken){ b.broken = false; S.stats.repairs++; } n++; }
  if(n || plug){ fx(S,'buy'); log(S,`${n} bloc${n>1?'s':''} remis à neuf${plug?`, ${plug} rebranché${plug>1?'s':''}`:''}`,'good'); } else log(S,list.length?'Pas assez d’argent pour réparer':'Tout est déjà en bon état','warn'); return n + plug > 0; };
DC.replug = function(S,i){ const a = DC.anchor(S,i); if(a<0) return false; const b = S.cells[a].b; if(b.off){ b.off = false; fx(S,'plug',{i:a}); return true; } return false; };
DC.extinguish = function(S,i){ const c = S.cells[i]; if(!c || c.fire<=0) return false; const cost = Math.round(50 + DC.lastInc(S)*3);
  if(S.money < cost){ log(S,`Extincteur : ${cost} $ nécessaires`,'bad'); return false; }
  S.money -= cost; c.fire = 0; c.burnt = 8; c.T = Math.min(c.T, 60); fx(S,'ext',{i}); return true; };
DC.catchMouse = function(S,i){ if(S.mouse && DC.anchor(S,i)===S.mouse.i){ const g = Math.round(40 + DC.lastInc(S)*20); S.money += g; log(S,`${DC.site(S).shark?'Requin chassé':'Souris chassée'} : +${DC.fmt(g)} $`,'good'); S.mouse = null; fx(S,'cash'); return true; } return false; };
DC.expand = function(S,dir){
  const site = DC.site(S), cost = DC.expandCost(S);
  if(dir==='x' && S.w>=site.max[0]) return false; if(dir==='y' && S.h>=site.max[1]) return false;
  if(S.money < cost){ log(S,'Pas assez d’argent pour agrandir','bad'); return false; }
  S.money -= cost; S.exp++;
  const nw = S.w + (dir==='x'?1:0), nh = S.h + (dir==='y'?1:0), cells = [];
  for(let y=0;y<nh;y++) for(let x=0;x<nw;x++){ if(x<S.w && y<S.h) cells.push(S.cells[y*S.w+x]); else { const c = emptyCell(); c.T = DC.ambient(S); cells.push(c); } }
  if(S.mouse){ const [mx,my] = DC.xy(S,S.mouse.i); S.mouse.i = my*nw + mx; }
  S.w = nw; S.h = nh; S.cells = cells; fx(S,'buy'); return true;
};
DC.buyGrid = function(S){ const c = DC.gridCost(S); if(S.money < c) return false; S.money -= c; S.gridLv++; fx(S,'buy'); log(S,`Contrat électrique : ${DC.GRID[S.gridLv].cap} kW`,'good'); return true; };
DC.canTech = (S,id) => { const t = DC.T[id]; return !S.techs[id] && t.req.every(r => S.techs[r]); };
DC.buyTech = function(S,id){ const t = DC.T[id]; if(!DC.canTech(S,id) || S.rp < t.cost) return false; S.rp -= t.cost; S.techs[id] = true; fx(S,'tech'); log(S,`Recherche terminée : ${t.name}`,'good'); tut(S,'tech'); return true; };
DC.hire = function(S,id){ const s = DC.S[id]; if(S.staff[id] >= s.max) return false; const c = DC.hireCost(S,id); if(S.money < c) return false; S.money -= c; S.staff[id]++; fx(S,'buy'); log(S,`${s.name} niveau ${S.staff[id]}`,'good'); return true; };
DC.fire_staff = function(S,id){ if(S.staff[id] > 0){ S.staff[id]--; return true; } return false; };

DC.move = function(S,from,to){ const a = DC.anchor(S,from); if(a<0 || a===to) return false; const L = DC.lift(S,a); if(DC.drop(S,to,L.b)) return true; DC.drop(S,a,L.b); return false; };
// Toutes les actions joueur passent par ici (solo, hôte coop, et validation des messages réseau)
DC.doAction = function(S,a){
  if(!a || typeof a !== 'object') return false;
  const N = S.cells.length, okI = i => Number.isInteger(i) && i>=0 && i<N, okId = id => typeof id==='string' && !!B[id];
  switch(a.a){
    case 'place':   return okI(a.i) && okId(a.id) && DC.place(S,a.i,a.id,{dir:(a.dir|0)%4});
    case 'sell':    return okI(a.i) && DC.sell(S,a.i);
    case 'move':    return okI(a.from) && okI(a.to) && DC.move(S,a.from,a.to);
    case 'rotate':  return okI(a.i) && DC.rotate(S,a.i);
    case 'upgrade': return okI(a.i) && DC.upgrade(S,a.i);
    case 'upAll':   return (!a.id || okId(a.id)) && DC.upgradeAll(S,a.id||null);
    case 'repairAll': return DC.repairAll(S);
    case 'repair':  return okI(a.i) && DC.repair(S,a.i);
    case 'replug':  return okI(a.i) && DC.replug(S,a.i);
    case 'ext':     return okI(a.i) && DC.extinguish(S,a.i);
    case 'mouse':   return okI(a.i) && DC.catchMouse(S,a.i);
    case 'expand':  return (a.d==='x'||a.d==='y') && DC.expand(S,a.d);
    case 'grid':    return DC.buyGrid(S);
    case 'tech':    return typeof a.id==='string' && !!DC.T[a.id] && DC.buyTech(S,a.id);
    case 'hire':    return !!DC.S[a.id] && DC.hire(S,a.id);
    case 'unhire':  return !!DC.S[a.id] && DC.fire_staff(S,a.id);
    case 'accept':  return typeof a.id==='string' && DC.accept(S,a.id);
    case 'cancel':  return typeof a.id==='string' && DC.cancel(S,a.id);
    case 'rtech':   return typeof a.id==='string' && !!DC.RT[a.id] && DC.buyRt(S,a.id);
    case 'cons':    return typeof a.id==='string' && !!DC.CN[a.id] && DC.buyCons(S,a.id);
    case 'insur':   return DC.toggleInsur(S);
    case 'dropDefi':return typeof a.id==='string' && DC.dropDefi(S,a.id);
  }
  return false;
};

// ---------- contrats ----------
DC.genOffer = function(S, capRef){
  const tiers = DC.CLIENTS.map((c,i) => i).filter(i => S.rep >= DC.CLIENTS[i].rep);
  const tier = r32(S,1) < .6 ? tiers[tiers.length-1] : pick(S,tiers), cl = DC.CLIENTS[tier];
  const type = pick(S,cl.types), have = capRef ? (capRef[type]||0) : ((S._d && S._d.comp[type]) || 0);
  const base = 2 * Math.pow(tier+1, 1.6);
  const amount = Math.max(1, Math.round(have>0 ? have*rnd(S,.45,1.05) + base*.3 : base*rnd(S,.8,1.4)));
  const long = S.rep >= 15 && r32(S,1) < .25;
  const dur = long ? Math.round(rnd(S,400,800)/50)*50 : Math.round(rnd(S,60,170)/10)*10, up = Math.min(.99, cl.up + rnd(S,-.03,.01) + (long ? .02 : 0));
  const reward = Math.round(amount * dur * DC.CTYPE[type].rate * (1 + .2*tier) * (1 + (up-.8)*2) * (long ? 1.35 : 1));
  return {id:Math.floor(r32(S,1)*1e9).toString(36), tier, client:cl.name, type, amount, dur, up, reward, long, pen:long ? Math.round(reward*.25) : 0,
    rp:Math.round(amount*dur*.004*(tier+1))+2, expire:long ? 180 : 120, el:0, ok:0};
};
DC.accept = function(S,id){
  const m = DC.mods(S); if(S.active.length >= m.slots){ log(S,'Plus de place pour un contrat actif','bad'); return false; }
  const k = S.offers.findIndex(o => o.id===id); if(k<0) return false;
  S.active.push(S.offers.splice(k,1)[0]); fx(S,'click'); tut(S,'contract'); return true;
};
DC.addContract = function(S,o){ if(S.active.length >= DC.mods(S).slots) return false; S.active.push(Object.assign({}, o, {el:0, ok:0})); return true; };
DC.cancel = function(S,id){ const k = S.active.findIndex(o => o.id===id); if(k<0) return false; const c = S.active.splice(k,1)[0]; S.rep = Math.max(0, S.rep-1-c.tier*.5); if(c.pen){ S.money -= c.pen; log(S,`Pénalité de rupture : -${DC.fmt(c.pen)} $`,'bad'); } log(S,`Contrat annulé (${c.client}) : réputation en baisse`,'bad'); return true; };
DC.allocated = (S,type) => S.active.filter(c => c.type===type).reduce((a,c) => a + c.amount, 0);
DC.feasible = (S,o) => ((S._d && S._d.comp[o.type]) || 0) - DC.allocated(S,o.type) >= o.amount;

// ---------- sabotages (versus) ----------
DC.ATTACKS = [
  {id:'ddos',  name:'Attaque DDoS',       desc:'Chaleur ×1,6 chez la cible pendant 25 s.', cost:.10, min:800},
  {id:'cut',   name:'Coupure de courant', desc:'Capacité électrique de la cible ÷2 pendant 30 s.', cost:.12, min:1200},
  {id:'poach', name:'Débauchage',         desc:'La cible perd 1 niveau de technicien.',    cost:.15, min:2000},
];
DC.attackCost = (S,id) => { const a = DC.ATTACKS.find(x => x.id===id); return Math.max(a.min, Math.round(S.money * a.cost)); };
DC.applyAttack = function(S,id){
  if(id==='ddos') S.atk.ddos = 25; if(id==='cut') S.atk.cut = 30; if(id==='poach' && S.staff.tech>0) S.staff.tech--;
  const a = DC.ATTACKS.find(x => x.id===id); if(a){ log(S,`On t’attaque : ${a.name} !`,'bad'); fx(S,'alarm'); }
};

// ---------- événements ----------
function startEvent(S){
  const site = DC.site(S), has = id => S.cells.some(c => c.b && c.b.id===id);
  const pool = []; for(const e of DC.EVENTS){ if(e.need && !has(e.need)) continue; let w = e.w;
    if(e.id==='outage') w += site.storm*2; if(e.id==='heatwave' && site.heatwave) w += site.heatwave*2;
    if(e.site && !site[e.site]) continue; if(e.id==='audit' && !S.active.length) continue;
    if((e.id==='mouse'||e.id==='intern'||e.id==='flare') && !S.cells.some(c => c.b)) continue; for(let k=0;k<w;k++) pool.push(e.id); }
  if(!pool.length) return;
  S.ev.warn = {id:pick(S,pool,0), t:8};
}
function beginEvent(S,id){
  const e = DC.EV[id]; S.ev.cur = {id, t:e.dur, ok:true};
  const anchors = S.cells.map((c,i) => i).filter(i => S.cells[i].b);
  if(id==='intern'){ const c = anchors.filter(i => !S.cells[i].b.off); if(c.length){ const i = pick(S,c); S.cells[i].b.off = true; S.cells[i].b.offT = 0; log(S,`Le stagiaire a débranché : ${B[S.cells[i].b.id].name}. Clique dessus !`,'warn'); } }
  if(id==='mouse' && anchors.length) S.mouse = {i:pick(S,anchors), t:12};
  if(id==='flare'){ const c = anchors.filter(i => !S.cells[i].b.off); for(let k=0;k<3 && c.length;k++){ const i = c.splice(Math.floor(r32(S,1)*c.length),1)[0]; S.cells[i].b.off = true; S.cells[i].b.offT = 0; } }
  if(id==='cboom') S.crypto = 2.5; if(id==='ccrash') S.crypto = .3;
  fx(S,'alarm'); log(S,`Événement : ${e.name} — ${e.desc}`,'warn');
}
function endEvent(S){
  const c = S.ev.cur; if(!c) return;
  if(c.id==='inspect'){ const inc = DC.lastInc(S); if(c.ok){ const g = Math.round(200 + inc*60); S.money += g; S.rep = Math.min(100, S.rep+2); log(S,`Inspection réussie : +${DC.fmt(g)} $ et réputation +2`,'good'); fx(S,'cash'); } else { S.rep = Math.max(0, S.rep-3); log(S,'Inspection ratée : réputation -3','bad'); } }
  if(c.id==='cboom' || c.id==='ccrash') S.crypto = 1;
  if(c.id==='audit'){ if(c.ok){ const g = Math.round(300 + DC.lastInc(S)*80); S.money += g; S.rep = Math.min(100, S.rep+3); log(S,`Audit réussi : +${DC.fmt(g)} $ et réputation +3`,'good'); fx(S,'cash'); } else { S.rep = Math.max(0, S.rep-2); log(S,'Audit raté : un contrat n’était pas fourni. Réputation -2','bad'); } }
  S.ev.cur = null;
}

// ---------- boucle ----------
DC.lastInc = S => (S._d && S._d.net > 0) ? S._d.gross : 0;

DC.tick = function(S){
  const dt = DT, site = DC.site(S), m = DC.mods(S), N = S.cells.length, amb = DC.ambient(S), auth = !S._client;
  const ev = S.ev.cur && S.ev.cur.id;
  S.t += dt; S.stats.played += dt;
  const d = S._d = {comp:{web:0,storage:0,ai:0,crypto:0}, gross:0, kwUse:0, kwProd:0, cap:0, elec:0, fuel:0, sal:0, rp:0, recov:0, maxT:-999,
    srv:0, act:new Uint8Array(N), throttled:0, quantumOn:0, battIn:0, battOut:0, fresh:0, broken:0};
  if(S.atk.ddos>0) S.atk.ddos -= dt; if(S.atk.cut>0) S.atk.cut -= dt;

  // 1. événements (autorité seulement)
  if(auth){
    if(S.ev.warn){ S.ev.warn.t -= dt; if(S.ev.warn.t <= 0){ beginEvent(S, S.ev.warn.id); S.ev.warn = null; } }
    else if(!S.ev.cur){ S.ev.next -= dt * (S.rules.evRate||1); if(S.ev.next <= 0){ S.ev.next = rnd(S,130,240,0); startEvent(S); } }
    if(S.ev.cur){ S.ev.cur.t -= dt; if(S.ev.cur.t <= 0) endEvent(S); }
    if(S.mouse){ S.mouse.t -= dt; if(S.mouse.t <= 0){ const c = S.cells[S.mouse.i]; if(c && c.b){ log(S,`${site.shark?'Un requin':'La souris'} a rongé : ${B[c.b.id].name}`,'bad'); clearBlock(S, S.mouse.i); fx(S,'break'); } S.mouse = null; } }
    if(S.crypto !== 2.5 && S.crypto !== .3) S.crypto = Math.max(.5, Math.min(1.8, S.crypto + (r32(S,1)-.5)*.004));
  }

  // 2. blocs actifs + électricité
  const gridCap = DC.GRID[S.gridLv].cap * (ev==='outage' ? .6 : 1) * (S.atk.cut>0 ? .5 : 1);
  let ups = 0, battCap = 0, battStore = 0, battN = 0;
  for(let i=0;i<N;i++){ const c = S.cells[i], b = c.b; if(!b || b.off || b.broken || c.fire>0 || c.burnt>0) continue; d.act[i] = 1; }
  if(S.blackout > 0){ S.blackout -= dt; d.act.fill(0); }
  for(let i=0;i<N;i++){ if(!d.act[i]) continue; const b = S.cells[i].b, def = B[b.id];
    if(def.kw > 0) d.kwUse += def.kw * m.kw * DC.lv(b,'kw'); else if(def.kw < 0) d.kwProd += -def.kw * DC.lv(b,'prod');
    if(def.solar) d.kwProd += def.solar * DC.daylight(S) * site.sun * DC.lv(b,'prod') * (ev==='dust' ? .2 : 1);
    if(def.wind) d.kwProd += def.wind * (DC.windNow ? DC.windNow(S) : .5) * DC.lv(b,'prod');
    if(b.id==='fusion') d.fusionOn = 1;
    if(def.fuel) d.fuel += def.fuel;
    if(def.ups) ups += def.ups + 15*(b.lvl-1);
    if(def.batt){ battN++; battCap += def.batt*DC.lv(b,'batt'); battStore += b.store; } }
  if(battN){ const day = DC.elecFactor(S) >= 1;
    for(let i=0;i<N;i++){ if(!d.act[i]) continue; const b = S.cells[i].b, def = B[b.id]; if(!def.batt) continue; const cap = def.batt*DC.lv(b,'batt');
      if(!day && b.store < cap && d.kwUse + d.battIn + 2 <= gridCap + d.kwProd){ b.store = Math.min(cap, b.store + 2*dt*10); d.battIn += 2; }
      else if(day && b.store > 0){ const out = Math.min(4, b.store/(dt*10)); b.store = Math.max(0, b.store - out*dt*10); d.battOut += out; } } }
  d.cap = gridCap + d.kwProd + d.battOut;
  const demand = d.kwUse + d.battIn;
  if(S.blackout <= 0 && auth){
    if(demand > d.cap){ S.overload += dt; if(S.overload > ups+1){ S.blackout = 10; S.overload = 0; S.stats.blackouts++; ach(S,'dark'); log(S,'BLACKOUT ! Trop de consommation : tout s’éteint 10 s','bad'); fx(S,'blackout'); } }
    else S.overload = Math.max(0, S.overload - dt*2);
  }
  d.ups = ups; d.demand = demand; d.battPct = battCap ? battStore/battCap : 0;
  const price = DC.elecPrice(S,m); d.elec = Math.max(0, demand - d.kwProd - d.battOut) * price;
  // surplus revendu au réseau (40 % du prix, limité par la capacité du raccordement)
  d.sold = Math.min(gridCap, Math.max(0, d.kwProd + d.battOut - demand)) * price * .4;

  // 3. chaleur (double buffer)
  const T = new Float64Array(N); for(let i=0;i<N;i++) T[i] = S.cells[i].T;
  const prod = new Float64Array(N), cool = new Float64Array(N), heatMul = new Float64Array(N).fill(1), radMul = new Float64Array(N).fill(1), extCap = new Float64Array(N);
  const airEff = Math.max(.25, Math.min(1.4, 1.5 - amb/45)) * site.cool * (site.air==null ? 1 : site.air) * (S.rules.air==null ? 1 : S.rules.air);
  for(let i=0;i<N;i++){ if(!d.act[i]) continue; const b = S.cells[i].b, def = B[b.id], n = def.size||1;
    if(def.immer) for(const j of DC.neigh8(S,i)) heatMul[j] *= (1-def.immer);
    if(def.rad){ radMul[i] *= def.rad; for(const j of DC.neigh8(S,i)) radMul[j] *= def.rad; }
    if(def.row){ const y = (i/S.w)|0; for(let x=0;x<S.w;x++) cool[y*S.w+x] += def.row * m.cool * site.cool * DC.lv(b,'cool'); }
    if(def.ext) extCap[i] += def.ext * m.cool * DC.lv(b,'cool');
    if(def.cool){ const per = def.cool * m.cool * (def.air ? airEff : site.cool) * DC.lv(b,'cool') / (n*n); for(const j of (n>1 ? DC.foot(S,i,n) : [i])) cool[j] += per; } }
  const evHeat = (ev==='spike' ? 1.5 : ev==='friday' ? 1.8 : 1) * (S.atk.ddos>0 ? 1.6 : 1), Tmin = amb - 18;
  for(let i=0;i<N;i++){ if(!d.act[i]) continue; const b = S.cells[i].b, def = B[b.id]; if(!def.heat) continue;
    const n = def.size||1, h = def.heat * m.heat * evHeat * DC.lv(b,'heat');
    if(n>1){ for(const j of DC.foot(S,i,n)) prod[j] += h/(n*n) * heatMul[j]; continue; }
    const hh = h * heatMul[i];
    if(def.flow){ const [dx,dy] = DIRS[b.dir||0], [x,y] = DC.xy(S,i);
      prod[i] += hh*.4;
      if(DC.inb(S,x+dx,y+dy)) prod[DC.idx(S,x+dx,y+dy)] += hh*.6; else prod[i] += hh*.3; // évacué à moitié dehors
    } else prod[i] += hh; }
  for(let i=0;i<N;i++){ const c = S.cells[i];
    let p = prod[i]; if(c.fire > 0) p += 35;
    const ti = T[i];
    let cl = cool[i] + (extCap[i] ? Math.min(extCap[i], 1.4*Math.max(0, ti-amb)) : 0);
    cl = Math.min(cl, Math.max(0, (ti - Tmin) * 4));
    let flow = 0; for(const j of DC.neigh4(S,i)) flow += T[j] - ti;
    const k = (c.b || c.p ? .006 : .015) * site.diss * radMul[i];
    const nt = ti + dt*(p - cl - k*(ti-amb) + DIFF*flow);
    c.T = nt; if(nt > d.maxT) d.maxT = nt;
    if(nt < 0 && (c.b||c.p) && auth) ach(S,'zero'); }

  // 4. incendies
  for(let i=0;i<N;i++){ const c = S.cells[i];
    if(c.fire > 0){ c.fire -= dt * (S.staff.tech ? 6/Math.max(1, 6-S.staff.tech*1.2) : 1); if(c.fire <= 0){ c.fire = 0; c.burnt = 20; }
      if(auth && r32(S,1) < dt*DC.spreadChance(S)){ const nb = DC.neigh4(S,i).map(j => DC.anchor(S,j)).filter(j => j>=0); if(nb.length){ S.stats.spread++; igniteCell(S, pick(S,nb), true); } }
      continue; }
    if(c.burnt > 0){ c.burnt -= dt; continue; }
    if(c.b && auth && DC.blockT(S,i) >= m.fireT) igniteCell(S,i); }

  // 5. revenus, calcul, recherche, usure
  for(let i=0;i<N;i++){
    const c = S.cells[i], b = c.b; if(!b) continue; const def = B[b.id];
    if(b.broken) d.broken++;
    if(!d.act[i]) continue;
    const Tb = DC.blockT(S,i);
    let mul = 1; if(Tb >= m.throttle){ mul = .7; if(def.inc) d.throttled++; }
    if(def.cold){ if(Tb > def.cold) mul = 0; else { d.quantumOn++; if(auth) ach(S,'quant'); } }
    if(def.flow){ const [dx,dy] = DIRS[b.dir||0], [x,y] = DC.xy(S,i), fx_ = x-dx, fy = y-dy;
      const front = DC.inb(S,fx_,fy) ? S.cells[DC.idx(S,fx_,fy)].T : amb; if(front <= Math.max(30, amb+8)){ mul *= 1.1; d.fresh++; b._fresh = 1; } else b._fresh = 0; }
    if(def.inc){ d.srv++; let g = def.inc * m.inc * mul * DC.lv(b,'inc') * (ev==='spike' ? 2 : ev==='friday' ? 3 : 1); if(def.id==='miner') g *= S.crypto; if(ev==='viral' && def.comp && def.comp[0]==='web') g *= 2; d.gross += g; }
    if(def.comp) d.comp[def.comp[0]] += def.comp[1] * mul * DC.lv(b,'comp') * m.comp;
    if(def.rp) d.rp += def.rp * mul * DC.lv(b,'rp') * m.rp;
    if(def.recov){ let r = 0; for(const j of DC.neigh8(S,i)) r += Math.max(0, S.cells[j].T-35); d.recov += r * def.recov * .25 * DC.lv(b,'cool'); }
    if(auth){
      if(def.leak && r32(S,1) < dt/900){ const nb = DC.neigh4(S,i).map(j => DC.anchor(S,j)).filter(j => j>=0 && j!==i && !S.cells[j].b.off); if(nb.length){ const j = pick(S,nb); S.cells[j].b.off = true; S.cells[j].b.offT = 0; log(S,`Fuite du watercooling ! ${B[S.cells[j].b.id].name} en court-circuit (clique pour rebrancher)`,'warn'); fx(S,'break'); } }
      if(DC.wears(def)){ b.wear += dt * (100/6000) * (1 + Math.max(0, Tb-40)/25) * m.wear;
        if(b.wear >= 100){ b.wear = 100; b.broken = true; log(S,`PANNE : ${def.name} est hors service. Clique dessus pour réparer.`,'warn'); fx(S,'break'); } }
    }
  }
  d.gross += d.recov + d.sold;
  d.sal = DC.salary(S); d.sec = auth && DC.secInc ? DC.secInc(S,m) : 0; d.gross += d.sec;
  d.net = d.gross - d.elec - d.fuel - d.sal - (S.insur ? DC.insurCost(S) : 0);
  S.money += d.net * dt; S.rp += d.rp * dt;
  if(d.gross > 0) S.stats.earned += d.gross * dt;
  if(d.net > S.stats.bestInc) S.stats.bestInc = d.net;
  if(!auth) return;
  if(DC.metaTick) DC.metaTick(S,dt,d,m);

  // fauché : le personnel démissionne, tata dépanne
  if(S.money < 0 && d.net < 0){ const st = DC.STAFF.slice().reverse().find(s => S.staff[s.id] > 0); if(st && (S._broke = (S._broke||0) + dt) > 5){ S.staff[st.id]--; S._broke = 0; log(S,`${st.name} a démissionné : plus de quoi le payer`,'bad'); } }
  else S._broke = 0;
  const anyBlock = S.cells.some(c => c.b);
  if(S.money < 60 && !anyBlock && !S._lent && S.mode!=='weekly' && S.mode!=='versus'){ S.money = Math.max(S.money,0) + 150; S._lent = true; log(S,'Tata te dépanne de 150 $. Recommence doucement.','warn'); }
  if(anyBlock) S._lent = false;

  // 6. technicien : rebrancher, réparer
  if(S.staff.tech){ for(let i=0;i<N;i++){ const b = S.cells[i].b; if(!b) continue;
    if(b.off){ b.offT += dt; if(b.offT > Math.max(2, 10-S.staff.tech*2)){ b.off = false; log(S,'Le technicien a rebranché un bloc','info'); } }
    if(b.broken){ b.offT += dt; if(b.offT > Math.max(2, 10-S.staff.tech*2) && DC.repair(S,i,true)){ b.offT = 0; log(S,`Le technicien a réparé : ${B[b.id].name}`,'info'); } }
    else if(S.staff.tech >= 3 && b.wear > 85) DC.repair(S,i,true); } }
  else for(let i=0;i<N;i++){ const b = S.cells[i].b; if(b && b.off) b.offT += dt; }

  // 7. contrats
  if(!S.market){
    S.nextOffer -= dt;
    if(S.offers.length < 3 && S.nextOffer <= 0){ S.offers.push(DC.genOffer(S)); S.nextOffer = S.offers.length < 2 ? 4 : 25; }
  }
  for(const o of S.offers) o.expire -= dt; S.offers = S.offers.filter(o => o.expire > 0);
  const left = Object.assign({}, d.comp);
  for(const c of S.active){ c.el += dt; if(left[c.type] >= c.amount){ left[c.type] -= c.amount; c.ok += dt; c.live = true; } else c.live = false;
    if(c.el >= c.dur){ const up = c.ok/c.el;
      if(up >= c.up - m.sla){ S.run.done = (S.run.done||0) + 1; const r = Math.round(c.reward * m.reward); S.money += r; S.rp += c.rp; S.stats.earned += r; S.stats.done++; S.rep = Math.min(100, S.rep + (1+c.tier*.6)*m.rep);
        log(S,`Contrat réussi (${c.client}) : +${DC.fmt(r)} $, +${c.rp} RP`,'good'); fx(S,'cash');
        if(c.tier===5) ach(S,'gov'); if(c.tier===7) ach(S,'space'); if(S.stats.done >= 10) ach(S,'c10'); }
      else { S.stats.failed++; S.rep = Math.max(0, S.rep-(2+c.tier)); if(c.pen){ S.money -= c.pen; log(S,`Pénalité SLA : -${DC.fmt(c.pen)} $`,'bad'); } log(S,`Contrat raté (${c.client}) : disponibilité ${(up*100).toFixed(0)} % < ${(c.up*100).toFixed(0)} %`,'bad'); fx(S,'fail'); }
      c.done = true; } }
  S.active = S.active.filter(c => !c.done);
  if(S.staff.sales && S.active.length < m.slots){ const f = S.offers.filter(o => DC.feasible(S,o)).sort((a,b) => b.reward-a.reward)[0]; if(f){ S.active.push(f); S.offers.splice(S.offers.indexOf(f),1); log(S,`Le commercial a signé : ${f.client}`,'info'); } }

  // 8. inspection, stats, succès, objectifs
  if(S.ev.cur && S.ev.cur.id==='inspect' && d.maxT >= 80) S.ev.cur.ok = false;
  if(S.ev.cur && S.ev.cur.id==='audit' && S.active.some(c => !c.live)) S.ev.cur.ok = false;
  if(Math.round(S.t/dt) % 10 === 0){ S.hist.push(+d.net.toFixed(2)); if(S.hist.length > 300) S.hist.shift();
    if(S.stats.earned >= 1e4) ach(S,'k10'); if(S.stats.earned >= 1e6) ach(S,'m1'); if(S.stats.earned >= 1e9) ach(S,'b1');
    if(S.cells.every(c => c.b || c.p)) ach(S,'full');
    DC.goalTick(S, 1); }
  if(d.srv && S.cells.some((c,i) => c.b && B[c.b.id].cool && DC.neigh4(S,i).some(j => { const a = DC.anchor(S,j); return a>=0 && B[S.cells[a].b.id].inc; }))) tut(S,'cool');
};

function igniteCell(S,i,spread){
  const c = S.cells[i], id = c.b.id, f = DC.foot(S,i,DC.size(id)) || [i]; clearBlock(S,i);
  for(const j of f) S.cells[j].fire = DC.fireDur ? DC.fireDur(S) : 6;
  if(DC.onFire) DC.onFire(S,id);
  if(spread) log(S,`Le feu se propage : ${B[id].name} brûle aussi !`,'bad');
  S.stats.fires++; ach(S,'fire'); if(S.stats.fires >= 50) ach(S,'fire50');
  log(S,`INCENDIE : ${B[id].name} est parti en fumée !`,'bad'); fx(S,'fire',{i});
  if(id==='reactor'){ ach(S,'melt'); const [x,y] = DC.xy(S,i); for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++){ const X = x+dx, Y = y+dy; if(!DC.inb(S,X,Y)) continue; const j = Y*S.w+X, a = DC.anchor(S,j);
    if(a>=0){ const ff = DC.foot(S,a,DC.size(S.cells[a].b.id)); clearBlock(S,a); for(const k of ff) S.cells[k].fire = 6; S.stats.fires++; } S.cells[j].fire = Math.max(S.cells[j].fire, 6); S.cells[j].T += 150; }
    log(S,'FUSION DU RÉACTEUR !','bad'); fx(S,'melt'); }
}
function ach(S,id){ if(S._client || S.ach[id]) return; S.ach[id] = true; const a = DC.ACH.find(a => a.id===id); if(a){ log(S,`Succès débloqué : ${a.name}`,'ach'); fx(S,'ach'); } }
DC.ach = ach;
function tut(S,k){
  const step = DC.TUTO[S.tut]; if(!step) return;
  const map = {place_pc:'place', place_cool:'cool', contract:'contract', lab:'lab', tech:'tech'};
  if(map[step.k] === k) S.tut++;
}
DC.tutCheck = S => { const s = DC.TUTO[S.tut]; if(s && s.k==='lab' && S.cells.some(c => c.b && c.b.id==='lab')) S.tut++; };

// ---------- objectifs (missions, défi) ----------
DC.goalTick = function(S, dt){
  if(S.mode==='mission' && S.mission && !S.mission.done && !S.mission.failed){
    const M = DC.MISSIONS.find(x => x.id===S.mission.id); if(!M) return;
    const reason = M.fail && M.fail(S); if(reason){ S.mission.failed = reason; fx(S,'fail'); return; }
    if(M.limit && S.t > M.limit){ S.mission.failed = 'Temps écoulé.'; fx(S,'fail'); return; }
    const ok = M.goals.every(g => g.c(S));
    S.mission.hold = ok ? S.mission.hold + dt : 0;
    if(ok && S.mission.hold >= (M.hold||0)){ S.mission.done = true; S.mission.time = S.t; S.mission.stars = S.t <= M.stars[0] ? 3 : S.t <= M.stars[1] ? 2 : 1; fx(S,'ach'); }
  }
  if(S.mode==='weekly' && S.weekly && !S.weekly.done && S.t >= DC.WEEKLY_TIME){ S.weekly.done = true; S.weekly.score = DC.score(S); fx(S,'ach'); }
  if(S.mode==='versus' && S.vs && !S.vs.done && S.t >= S.vs.dur){ S.vs.done = true; S.vs.score = DC.score(S); }
};
DC.weekId = function(date){ const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())); const day = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(d.getUTCFullYear(),0,1)); const wk = Math.ceil(((d - y0) / 86400000 + 1) / 7); return d.getUTCFullYear() + '-S' + String(wk).padStart(2,'0'); };
DC.weekly = function(wk){ const h = DC.hash('surchauffe:' + wk); return {wk, seed:h, site:DC.WEEKLY_SITES[h % DC.WEEKLY_SITES.length], mod:DC.WEEKLY_MODS[(h >>> 8) % DC.WEEKLY_MODS.length]}; };
DC.newWeekly = function(wk){ const W = DC.weekly(wk);
  const S = DC.newScenario({mode:'weekly', seed:W.seed, site:W.site, rules:W.mod.rules, start:{money:2000, rp:300, techs:['t1','m1','e1','b1']}});
  S.weekly = {wk, done:false, score:0}; return S; };
DC.newMission = function(id){ const M = DC.MISSIONS.find(x => x.id===id);
  const S = DC.newScenario({mode:'mission', site:M.site, rules:M.rules, start:M.start}); S.mission = {id, hold:0, done:false, failed:null}; return S; };

// ---------- prestige ----------
DC.score = S => Math.round(S.money + S.cells.reduce((a,c) => a + (c.b ? (c.b.paid||0)*.5 : 0), 0));
DC.valuation = S => S.money + S.cells.reduce((a,c) => a + (c.b ? (c.b.paid||0)*.5 : 0), 0) + S.rp*20;
DC.prestigeNeed = S => 6e5 * Math.pow(1 + S.prestiges, 2.4) * Math.pow(2.2, Math.max(0, S.prestiges - 3));
DC.prestigeReady = S => S.mode==='career' && DC.valuation(S) >= DC.prestigeNeed(S);
DC.sharesFor = S => Math.floor(10 * Math.pow(Math.max(0, DC.valuation(S))/1e6, .42) * DC.mods(S).shares);
DC.prestige = function(S, siteId){
  if(!DC.prestigeReady(S)) return false; const site = DC.SITE[siteId];
  const gain = DC.sharesFor(S); if(S.shares + gain < site.req) return false;
  const prev = S.siteId, run = Object.assign({}, S.run), pat = DC.patentsFor ? DC.patentsFor(S,gain) : 0;
  S.shares += gain; S.prestiges++; ach(S,'prest'); if(siteId==='orbit') ach(S,'orbit');
  S.money = 250 + S.shares*100; S.rp = 0; S.rep = Math.min(30, S.rep*.3);
  S.staff = {tech:0,eng:0,sales:0,manager:0}; S.crypto = 1; S.insur = false;
  DC.setupSite(S, siteId); if(DC.afterPrestige) DC.afterPrestige(S, prev, gain, run, pat); log(S,`Nouveau site : ${site.name}. +${gain} Actions (bonus +${Math.round((DC.shareMul(S.shares)-1)*100)} % de revenus)`,'ach'); fx(S,'ach');
  return true;
};

// ---------- hors-ligne (carrière seulement) ----------
DC.offline = function(S, now){
  const away = Math.max(0, (now - (S.lastSeen||now))/1000); S.lastSeen = now;
  if(away < 60 || S.mode !== 'career') return null;
  const cap = (8 + S.staff.manager*2)*3600, eff = .5 + S.staff.manager*.08 + .1*(DC.cons ? DC.cons(S,'c_off') : 0), t = Math.min(away, cap);
  const avg = S.hist.length ? S.hist.reduce((a,b) => a+b, 0)/S.hist.length : 0;
  const money = Math.max(0, avg)*t*eff;
  const rp = S.cells.reduce((a,c) => a + (c.b && c.b.id==='lab' ? DC.lv(c.b,'rp') : 0), 0) * t * eff;
  S.money += money; S.rp += rp; S.stats.earned += money;
  return {away, t, money, rp, mice:Math.floor(t/600*Math.random()), waves:Math.floor(t/1800), capped:away>cap};
};

// ---------- sauvegarde ----------
DC.serialize = S => { S.lastSeen = Date.now(); const o = {}; for(const k in S){ if(k[0]==='_') continue; o[k] = S[k]; } return JSON.stringify(o); };
DC.deserialize = function(str){
  const o = JSON.parse(str); if(!o || !o.cells || !DC.SITE[o.siteId]) throw new Error('Sauvegarde invalide');
  const S = DC.newGame(); Object.assign(S, o);
  S.staff = Object.assign({tech:0,eng:0,sales:0,manager:0}, o.staff); S.stats = Object.assign(DC.newGame().stats, o.stats);
  S.ev = o.ev || {cur:null,warn:null,next:120}; S.seenSites = o.seenSites || {garage:true}; S.rules = Object.assign({}, RULES0, o.rules||{});
  S.atk = o.atk || {ddos:0,cut:0}; S.mode = o.mode || 'career';
  for(const k of ['cons','rt','sstars','subs','run']) S[k] = Object.assign({}, o[k]||{}); S.defis = Array.isArray(o.defis) ? o.defis : []; S.patents = +o.patents||0; S.dysonRank = +o.dysonRank||0; if(!o.rng) DC.seedRng(S, (Math.random()*4294967296)>>>0);
  for(const c of S.cells){ if(c.p === undefined) c.p = null; if(c.b){ if(!B[c.b.id]){ c.b = null; continue; } const b = c.b; if(b.lvl == null) b.lvl = 1; if(b.wear == null) b.wear = 0; if(b.dir == null) b.dir = 0; if(b.broken == null) b.broken = false; } }
  return S;
};

// ---------- réseau : état compact (messages ≤ 4 Ko) ----------
const BID = DC.BLOCKS.map(b => b.id);
DC.packCells = (S,from,to) => { const out = []; for(let i=from;i<Math.min(to,S.cells.length);i++){ const c = S.cells[i], b = c.b;
  out.push(b ? [BID.indexOf(b.id), Math.round(c.T*10)/10, b.dir, b.lvl, Math.round(b.wear), (b.off?1:0)|(b.broken?2:0), Math.round(b.store), Math.round(c.fire*10)/10, Math.round(c.burnt)] : [-1, Math.round(c.T*10)/10, 0,0,0,0,0, Math.round(c.fire*10)/10, Math.round(c.burnt)]); } return out; };
DC.unpackCells = function(S,from,arr){
  for(let k=0;k<arr.length;k++){ const i = from+k, c = S.cells[i], a = arr[k]; if(!c || !Array.isArray(a)) continue;
    c.T = +a[1]||0; c.fire = +a[7]||0; c.burnt = +a[8]||0;
    if(a[0] >= 0 && BID[a[0]]){ const id = BID[a[0]], prev = c.b && c.b.id===id ? c.b : {id, paid:B[id].cost, offT:0};
      c.b = Object.assign(prev, {id, dir:(+a[2]||0)%4, lvl:Math.min(3,Math.max(1,+a[3]||1)), wear:+a[4]||0, off:!!(a[5]&1), broken:!!(a[5]&2), store:+a[6]||0}); c.p = null; }
    else c.b = null; }
  // recalcule les cases secondaires des blocs 2×2
  for(const c of S.cells) if(!c.b) c.p = null;
  for(let i=0;i<S.cells.length;i++){ const b = S.cells[i].b; if(b && DC.size(b.id)>1){ const f = DC.foot(S,i,DC.size(b.id)); if(f){ const [x,y] = DC.xy(S,i); for(const j of f) if(j!==i){ const [X,Y] = DC.xy(S,j); S.cells[j].b = null; S.cells[j].p = [X-x,Y-y]; } } } }
};
const HEAD = ['t','money','rp','rep','shares','siteId','w','h','exp','gridLv','techs','staff','offers','active','nextOffer','ev','overload','blackout','crypto','mouse','atk','rules','mode','stats',
  'patents','cons','rt','sstars','subs','dysonRank','insur','spot','wind','defis','run','prestiges'];
DC.packHead = S => { const o = {}; for(const k of HEAD) o[k] = S[k]; o.offers = S.offers.map(x => ({...x})); o.active = S.active.map(x => ({...x})); return o; };
DC.unpackHead = function(S,h){
  if(!h || typeof h !== 'object' || !DC.SITE[h.siteId]) return false;
  const W = +h.w|0, H = +h.h|0; if(W<1 || H<1 || W>24 || H>16) return false;
  if(W !== S.w || H !== S.h || h.siteId !== S.siteId){ S.siteId = h.siteId; S.w = W; S.h = H; S.cells = Array.from({length:W*H}, () => emptyCell()); }
  for(const k of HEAD){ if(k==='w' || k==='h' || k==='siteId') continue; if(h[k] !== undefined) S[k] = h[k]; }
  S.money = +S.money||0; S.rp = +S.rp||0; S.rep = +S.rep||0;
  S.staff = Object.assign({tech:0,eng:0,sales:0,manager:0}, S.staff); S.rules = Object.assign({}, RULES0, S.rules||{});
  return true;
};

// ---------- format ----------
DC.fmt = function(n){ n = +n || 0; const a = Math.abs(n), s = n<0 ? '-' : '';
  if(a>=1e12) return s+(a/1e12).toFixed(2)+' T'; if(a>=1e9) return s+(a/1e9).toFixed(2)+' Md'; if(a>=1e6) return s+(a/1e6).toFixed(2)+' M';
  if(a>=1e4) return s+(a/1e3).toFixed(1)+' k'; if(a>=100) return s+Math.round(a); if(a>=10) return s+a.toFixed(1); return s+(a.toFixed(2).replace(/\.?0+$/,'')||'0'); };
DC.fmtTime = s => { s = Math.max(0, s); return s>=3600 ? `${Math.floor(s/3600)} h ${Math.floor(s%3600/60)} min` : s>=60 ? `${Math.floor(s/60)} min ${String(Math.floor(s%60)).padStart(2,'0')} s` : `${Math.floor(s)} s`; };
})();
