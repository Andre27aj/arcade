// Pump Empire — simulation pure (aucun DOM). Testable en Node.
var PE = globalThis.PE || (globalThis.PE = {});
(function(){
const I = PE.I, A = PE.A, DT = 0.1, SAVE_V = 1;
PE.DT = DT;

// ---------- hasard à graine ----------
function r32(S,k){ let a = S.rng[k] = (S.rng[k] + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rnd = (S,a,b,k) => a + r32(S,k||1) * (b-a);
const pick = (S,arr,k) => arr[Math.floor(r32(S,k||1) * arr.length)];
PE.hash = s => { let h = 2166136261; for(const ch of String(s)){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
PE.seedRng = (S,seed) => { S.seed = seed >>> 0; S.rng = [S.seed ^ 0x9E3779B9, (S.seed * 2654435761) >>> 0, (S.seed ^ 0x85EBCA6B) >>> 0]; };

const RULES0 = {noob:1, pat:1, rent:1, dirt:1, pay:1, wear:1, ev:1, rate:1, ct:1};
PE.newGame = function(o){
  o = o || {};
  const S = {v:SAVE_V, t:0, money:1500, brand:0, prestiges:0, qId:'cave', mode:'career', w:0, h:0, exp:0,
    items:[], clients:[], workers:[], dirt:[], nextId:1, price:8, spawnAcc:0, satAvg:60,
    staff:{recep:0, clean:0, tech:0, coach:0, cm:0}, ev:{cur:null, warn:null, next:120}, boost:0,
    stats:{earned:0, served:0, angry:0, prs:0, played:0, arch:{}, bestMin:0, mus:{}, wins:0, ct:0}, ach:{}, tut:0, hist:[], incWin:[], franchises:[],
    laurels:0, her:{}, qstars:{}, panth:0, prot:[], sxp:{recep:0, clean:0, tech:0, coach:0, cm:0},
    rules:Object.assign({}, RULES0), lastSeen:Date.now()};
  PE.seedRng(S, o.seed != null ? o.seed : (Math.random()*4294967296) >>> 0);
  PE.setupQuarter(S, o.q || 'cave');
  return S;
};
PE.setupQuarter = function(S, q){
  const Q = PE.Q[q]; S.qId = q; S.w = Q.start[0]; S.h = Q.start[1]; S.exp = 0;
  S.items = []; S.clients = []; S.workers = []; S.dirt = new Array(S.w*S.h).fill(0); S.spawnAcc = 0; S.ev = {cur:null, warn:null, next:120}; S.boost = 0; S.hist = []; S.incWin = [];
  S.know = {}; S.subs = 0; S.subAcc = 0; S.ct = []; S.ctWait = 20; S.classT = 60; S.run = {served:0, arch:{}, ct:0, wins:0, satH:0};
  S._lay = null; S._m = null;
};
PE.newScenario = function(o){
  const S = PE.newGame({seed:o.seed, q:o.q}); S.mode = o.mode; S.rules = Object.assign({}, RULES0, o.rules||{});
  S.money = (o.start && o.start.money) || 1000; S.tut = 99; S._m = null;
  for(const k of (o.start && o.start.know) || []) S.know[k] = true; return S;
};

// ---------- géométrie ----------
PE.door = S => (S.h - 2) * S.w;                      // case (0, h-2)
PE.idx = (S,x,y) => y*S.w + x;
PE.xy = (S,i) => [i % S.w, (i / S.w) | 0];
PE.inb = (S,x,y) => x>=0 && y>=0 && x<S.w && y<S.h;
PE.itemAt = (S,x,y) => { const L = lay(S); return PE.inb(S,x,y) ? L.occ[PE.idx(S,x,y)] : -1; };
PE.find = (S,uid) => S.items.find(it => it.uid===uid);
function foot(S,id,x,y){ const [w,h] = I[id].size, r = []; for(let dy=0;dy<h;dy++) for(let dx=0;dx<w;dx++){ if(!PE.inb(S,x+dx,y+dy)) return null; r.push(PE.idx(S,x+dx,y+dy)); } return r; }
PE.foot = foot;
// grille d'occupation, points d'usage, distances depuis la porte (recalculée quand le plan change)
function lay(S){
  if(S._lay && S._lay.v === S._layV) return S._lay;
  const N = S.w*S.h, occ = new Int32Array(N).fill(-1);
  for(const it of S.items) for(const t of foot(S,it.id,it.x,it.y)||[]) occ[t] = it.uid;
  const door = PE.door(S), reach = bfs(S, occ, door);
  const spots = {};
  for(const it of S.items){ const [w,h] = I[it.id].size, cand = [];
    for(let dx=0;dx<w;dx++) cand.push([it.x+dx, it.y+h]);
    for(let dy=0;dy<h;dy++) cand.push([it.x+w, it.y+dy]);
    for(let dx=0;dx<w;dx++) cand.push([it.x+dx, it.y-1]);
    for(let dy=0;dy<h;dy++) cand.push([it.x-1, it.y+dy]);
    let best = -1; for(const [x,y] of cand){ if(!PE.inb(S,x,y)) continue; const t = PE.idx(S,x,y); if(occ[t] < 0 && reach[t] >= 0){ best = t; break; } }
    spots[it.uid] = best; }
  S._lay = {v:S._layV, occ, reach, spots, fields:{}};
  return S._lay;
}
function bfs(S, occ, from){ const N = S.w*S.h, d = new Int16Array(N).fill(-1); if(occ[from] >= 0) return d; d[from] = 0; const q = [from];
  for(let k=0;k<q.length;k++){ const i = q[k], [x,y] = PE.xy(S,i); for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X = x+dx, Y = y+dy; if(!PE.inb(S,X,Y)) continue; const j = PE.idx(S,X,Y); if(d[j] < 0 && occ[j] < 0){ d[j] = d[i]+1; q.push(j); } } } return d; }
function field(S, target){ const L = lay(S); return L.fields[target] || (L.fields[target] = bfs(S, L.occ, target)); }
PE.layout = lay;
PE.touch = S => { S._layV = (S._layV||0) + 1; };

// ---------- modificateurs ----------
PE.Qd = S => PE.Q[S.qId];
PE.unlocked = (S,id) => (PE.lastHype(S) >= I[id].unlock || S.unl && S.unl[id]) && !(S.rules.forbid||[]).includes(id);
PE.lastHype = S => (S._d ? S._d.hype : 0) || 0;
PE.count = (S,id) => S.items.filter(it => it.id===id).length;
PE.costOf = (S,id) => Math.round(I[id].cost * Math.pow(1.06, PE.count(S,id)) * PE.mods(S).cost);
PE.upCost = it => it.lvl >= 3 ? Infinity : Math.round(I[it.id].cost * (it.lvl===1 ? 1 : 2));
PE.repairCost = it => Math.round(I[it.id].cost * .25);
PE.hireCost = (S,id) => Math.round(PE.S[id].base * Math.pow(2.6, S.staff[id]));
PE.salary = S => PE.STAFF.reduce((a,s) => a + s.sal * S.staff[s.id] * Math.pow(1.4, Math.max(0, S.staff[s.id]-1)), 0) * PE.mods(S).sal;
PE.rent = S => PE.Qd(S).rent * S.w * S.h * .005 * (S.rules.rent||1) * PE.mods(S).rent;
PE.expandCost = S => Math.round(500 * Math.pow(1.9, S.exp) * PE.Qd(S).rent);
PE.priceRef = S => (6 + PE.lastHype(S) * .25) * (PE.Qd(S).pay||1) * PE.mods(S).price;
PE.lvMul = it => 1 + .5*((it.lvl||1)-1);
// la marque rapporte de moins en moins par point (sinon la carrière s'emballe)
PE.brandPay = S => 1 + .1*Math.pow(S.brand||0, .7);
PE.brandRate = S => 1 + .06*Math.pow(S.brand||0, .6);

function log(S,msg,kind){ if(S._client) return; (S._log || (S._log = [])).push({msg, kind:kind||'info'}); }
function fx(S,name,data){ (S._fx || (S._fx = [])).push(Object.assign({name}, data||{})); }
function ach(S,id){ if(S._client || S.ach[id]) return; S.ach[id] = true; const a = PE.ACH.find(x => x.id===id); if(a){ log(S,`Succès débloqué : ${a.name}`,'ach'); fx(S,'ach'); } }
function tut(S,k){ const s = PE.TUTO[S.tut]; if(s && s.k===k) S.tut++; }
PE.log = log; PE.tut = tut; PE.fx = fx; PE.ach = ach; PE.r01 = S => r32(S,1);

// ---------- actions joueur ----------
PE.canPlace = function(S,id,x,y,ignore){
  const def = I[id]; if(!def) return false;
  if(def.max && S.items.filter(it => it.id===id && it.uid!==ignore).length >= def.max) return false;
  const f = foot(S,id,x,y); if(!f) return false; const L = lay(S), door = PE.door(S);
  if(!f.every(t => (L.occ[t] < 0 || L.occ[t]===ignore) && t!==door && t!==door+1)) return false;
  return !PE.wouldBlock(S,id,x,y,ignore);
};
// vrai si poser ici couperait l'accès à un équipement (ou au nouveau)
PE.wouldBlock = function(S,id,x,y,ignore){
  const tmp = {uid:999999999, id, x, y}; const save = S.items; S.items = S.items.filter(it => it.uid!==ignore).concat([tmp]); const v = S._layV; PE.touch(S);
  const L = lay(S), bad = S.items.some(it => L.spots[it.uid] < 0);
  S.items = save; S._layV = v; S._lay = null; return bad;
};
PE.place = function(S,id,x,y){
  if(!PE.unlocked(S,id)) return false; if(!PE.canPlace(S,id,x,y)) return false;
  const c = PE.costOf(S,id); if(S.money < c){ log(S,'Pas assez d’argent','bad'); return false; }
  S.money -= c; S.items.push({uid:S.nextId++, id, x, y, lvl:1, wear:0, broken:false, user:0, q:[], squat:0, paid:c, offT:0}); PE.touch(S);
  fx(S,'place'); if(id==='desk'){ ach(S,'open'); tut(S,'desk'); } if(I[id].cat==='mach' && S.items.filter(it => I[it.id].cat==='mach').length>=2) tut(S,'mach');
  return true;
};
function freeUsers(S,it){ for(const c of S.clients){ if(c.item===it.uid){ c.item = 0; c.st = 'seek'; } } it.user = 0; it.q = []; }
PE.sell = function(S,uid){ const k = S.items.findIndex(it => it.uid===uid); if(k<0) return false; const it = S.items[k]; freeUsers(S,it); S.items.splice(k,1); S.money += Math.round(it.paid*.5); PE.touch(S); fx(S,'sell'); return true; };
PE.move = function(S,uid,x,y){ const it = PE.find(S,uid); if(!it || !PE.canPlace(S,it.id,x,y,uid)) return false; freeUsers(S,it); it.x = x; it.y = y; PE.touch(S); fx(S,'place'); return true; };
PE.upgrade = function(S,uid){ const it = PE.find(S,uid), c = it ? PE.upCost(it) : Infinity; if(c===Infinity || S.money < c) return false; S.money -= c; it.lvl++; it.paid += c; fx(S,'buy'); log(S,`${I[it.id].name} niveau ${it.lvl}`,'good'); return true; };
// améliore au maximum (le moins cher d'abord) tant que la caisse suit ; id = un seul type d'équipement
PE.upAllCost = (S,id) => S.items.filter(it => (!id || it.id===id) && it.lvl < 3).reduce((a,it) => a + I[it.id].cost * (it.lvl===1 ? 3 : 2), 0);
PE.upgradeAll = function(S,id){ let n = 0, spent = 0;
  for(let k=0;k<3000;k++){ let best = null, bc = Infinity; for(const it of S.items){ if(id && it.id!==id) continue; const c = PE.upCost(it); if(c < bc){ bc = c; best = it; } }
    if(!best || bc > S.money) break; S.money -= bc; best.lvl++; best.paid += bc; n++; spent += bc; }
  if(n){ fx(S,'buy'); log(S,`${n} amélioration${n>1?'s':''} pour ${PE.fmt(spent)} €`,'good'); } else log(S,'Rien à améliorer avec la caisse actuelle','warn'); return n > 0; };
PE.repairAllCost = S => S.items.filter(it => it.broken || it.wear >= 40).reduce((a,it) => a + PE.repairCost(it), 0);
PE.repairAll = function(S){ let n = 0; const list = S.items.filter(it => it.broken || it.wear >= 40).sort((a,b) => (b.broken-a.broken) || (b.wear-a.wear));
  for(const it of list){ const c = PE.repairCost(it); if(S.money < c) break; S.money -= c; it.wear = 0; it.broken = false; n++; }
  if(n){ fx(S,'plug'); log(S,`${n} équipement${n>1?'s':''} remis à neuf`,'good'); } else log(S,list.length?'Pas assez d’argent pour réparer':'Tout est déjà en bon état','warn'); return n > 0; };
PE.repair = function(S,uid,auto){ const it = PE.find(S,uid); if(!it || (!it.broken && it.wear < 40)) return false; const c = auto ? 0 : PE.repairCost(it); if(S.money < c) return false; S.money -= c; it.wear = 0; it.broken = false; fx(S,'plug'); return true; };
PE.eject = function(S,uid){ const it = PE.find(S,uid); if(!it || !it.squat) return false; const c = S.clients.find(c => c.id===it.user); if(c){ c.sat = 0; leave(S,c,'Expulsé du banc. Pfff.'); } it.squat = 0; it.user = 0; log(S,'Squatteur expulsé !','good'); fx(S,'cash'); return true; };
PE.expand = function(S,d){ const Q = PE.Qd(S), c = PE.expandCost(S);
  if(d==='x' && S.w>=Q.max[0]) return false; if(d==='y' && S.h>=Q.max[1]) return false; if(S.money < c) return false;
  S.money -= c; S.exp++; const nw = S.w + (d==='x'?1:0), nh = S.h + (d==='y'?1:0), dirt = new Array(nw*nh).fill(0);
  for(let y=0;y<S.h;y++) for(let x=0;x<S.w;x++) dirt[y*nw+x] = S.dirt[y*S.w+x];
  // une nouvelle ligne s'ajoute en haut : la porte (en bas à gauche) reste libre
  if(d==='y'){ dirt.fill(0); for(let y=0;y<S.h;y++) for(let x=0;x<S.w;x++) dirt[(y+1)*nw+x] = S.dirt[y*S.w+x]; for(const it of S.items) it.y += 1; for(const c of S.clients){ c.y += 1; if(c.tgt >= 0) c.tgt += nw; } for(const w of S.workers){ w.y += 1; w.tgt = -1; } }
  if(d==='x'){ for(const c of S.clients){ if(c.tgt >= 0){ const [x,y] = [c.tgt % S.w, (c.tgt/S.w)|0]; c.tgt = y*nw + x; } } for(const w of S.workers) w.tgt = -1; }
  S.w = nw; S.h = nh; S.dirt = dirt;
  PE.touch(S); fx(S,'buy'); return true; };
PE.hire = function(S,id){ const s = PE.S[id]; if(S.staff[id] >= s.max) return false; const c = PE.hireCost(S,id); if(S.money < c) return false; S.money -= c; S.staff[id]++; syncWorkers(S); fx(S,'buy'); tut(S,'staff'); log(S,`${s.name} niveau ${S.staff[id]}`,'good'); return true; };
PE.unhire = function(S,id){ if(S.staff[id] > 0){ S.staff[id]--; syncWorkers(S); return true; } return false; };
PE.setPrice = function(S,p){ p = Math.round(+p); if(!isFinite(p)) return false; S.price = Math.max(1, Math.min(500, p)); return true; };
function syncWorkers(S){ const want = {clean:S.staff.clean, tech:S.staff.tech, coach:Math.min(S.staff.coach,3)};
  for(const k in want){ let have = S.workers.filter(w => w.k===k); while(have.length < want[k]){ S.workers.push({k, x:0, y:S.h-2, tgt:-1, t:0}); have = S.workers.filter(w => w.k===k); } while(have.length > want[k]){ S.workers.splice(S.workers.indexOf(have.pop()),1); } } }
PE.doAction = function(S,a){
  if(!a || typeof a !== 'object') return false;
  const okN = v => Number.isInteger(v) && v >= 0 && v < 1e6, okId = id => typeof id==='string' && !!I[id];
  switch(a.a){
    case 'place':   return okId(a.id) && okN(a.x) && okN(a.y) && PE.place(S,a.id,a.x,a.y);
    case 'sell':    return okN(a.uid) && PE.sell(S,a.uid);
    case 'move':    return okN(a.uid) && okN(a.x) && okN(a.y) && PE.move(S,a.uid,a.x,a.y);
    case 'upgrade': return okN(a.uid) && PE.upgrade(S,a.uid);
    case 'upAll':   return (!a.id || okId(a.id)) && PE.upgradeAll(S,a.id||null);
    case 'repairAll': return PE.repairAll(S);
    case 'repair':  return okN(a.uid) && PE.repair(S,a.uid);
    case 'eject':   return okN(a.uid) && PE.eject(S,a.uid);
    case 'expand':  return (a.d==='x'||a.d==='y') && PE.expand(S,a.d);
    case 'hire':    return !!PE.S[a.id] && PE.hire(S,a.id);
    case 'unhire':  return !!PE.S[a.id] && PE.unhire(S,a.id);
    case 'price':   return PE.setPrice(S,a.p);
    case 'learn':   return !!PE.K[a.id] && PE.learn(S,a.id);
    case 'her':     return !!PE.H[a.id] && PE.buyHer(S,a.id);
    case 'ctReroll':return okN(a.k) && PE.ctReroll(S,a.k);
    case 'compete': return okN(a.i) && typeof a.c==='string' && PE.compete(S,a.i,a.c);
    case 'unprot':  return okN(a.i) && PE.unprot(S,a.i);
    case 'invest':  return okN(a.i) && PE.invest(S,a.i);
  }
  return false;
};

// ---------- sabotages (versus) ----------
PE.ATTACKS = [
  {id:'flyers', name:'Tracts diffamants',  desc:'Hype de la cible -40 % pendant 40 s.', cost:.10, min:600},
  {id:'poach',  name:'Débaucher un coach', desc:'La cible perd 1 niveau de coach.',     cost:.15, min:1500},
  {id:'break',  name:'Sabotage matériel',  desc:'2 machines de la cible tombent en panne.', cost:.12, min:900},
];
PE.attackCost = (S,id) => { const a = PE.ATTACKS.find(x => x.id===id); return Math.max(a.min, Math.round(S.money*a.cost)); };
PE.applyAttack = function(S,id){
  if(id==='flyers') S.flyers = 40; if(id==='poach' && S.staff.coach > 0){ S.staff.coach--; syncWorkers(S); }
  if(id==='break'){ const ms = S.items.filter(it => I[it.id].cat==='mach' && !it.broken); for(let k=0;k<2 && ms.length;k++){ const it = ms.splice(Math.floor(r32(S,1)*ms.length),1)[0]; it.broken = true; it.wear = 100; freeUsers(S,it); } }
  const a = PE.ATTACKS.find(x => x.id===id); if(a){ log(S,`On t’attaque : ${a.name} !`,'bad'); fx(S,'alarm'); }
};

// ---------- clients ----------
function chooseArch(S, hype){
  const Q = PE.Qd(S), ev = S.ev.cur && S.ev.cur.id, pool = [];
  for(const a of PE.ARCH){ if(hype < a.hype) continue; let w = a.w * (1 + Math.min(3, (hype - a.hype)/60));
    if(a.id==='noob') w *= (Q.noob||1) * (S.rules.noob||1) * (ev==='january' ? 3 : 1) / (1 + hype/80);
    if(a.id==='influ') w *= Q.influ||1; if(a.id==='power' || a.id==='bb') w *= Q.power||1; if(a.id==='mamie') w *= Q.cardio||1;
    if(a.id==='etud') w *= Q.etud||1; if(a.id==='boxer') w *= Q.boxer||1;
    if(a.id==='god') w *= Q.god || .1;
    pool.push([a, w]); }
  let tot = pool.reduce((s,p) => s+p[1], 0), r = r32(S,1)*tot; for(const [a,w] of pool){ r -= w; if(r <= 0) return a; } return pool[0][0];
}
function program(S, a){
  let p;
  if(a.prog==='mix'){ const all = ['arms','chest','back','legs','cardio']; p = Array.from({length:Math.floor(rnd(S,3,5))}, () => pick(S,all)); }
  else if(a.prog==='split'){ p = pick(S,[['chest','arms','chest','arms'],['back','arms','back'],['legs','legs','calves','legs']]); }
  else p = a.prog();
  const ev = S.ev.cur && S.ev.cur.id;
  if(ev==='monday') p = p.map(m => r32(S,1) < .5 ? 'chest' : m);
  if(ev==='summer' || ev==='heat') p.unshift('cardio');
  return p;
}
function spawn(S, hype, force){
  const a = force ? PE.A[force] : chooseArch(S, hype);
  const pat = a.pat*1.25*(S.rules.pat||1)*PE.mods(S).pat*(S.ev.cur && S.ev.cur.id==='heat' && !S.items.some(it => I[it.id].fount) ? .7 : 1);
  S.clients.push({id:S.nextId++, a:a.id, x:-0.6, y:S.h-2, st:'in', prog:program(S,a), step:0, sat:60, pat, patMax:pat, t:0, item:0, path:null, tgt:-1, think:'', thinkT:0, emo:'', emoT:0, paid:0, locker:false});
  S.stats.arch[a.id] = (S.stats.arch[a.id]||0) + 1; S.run.arch[a.id] = (S.run.arch[a.id]||0) + 1;
  if(a.id==='calf') ach(S,'calf'); if(a.id==='god') ach(S,'god');
  if(S.stats.served===0) tut(S,'client');
}
function say(S,c,txt,emo){ c.think = txt; c.thinkT = 4; if(emo){ c.emo = emo; c.emoT = 2.5; } }
function leave(S,c,why){ for(const it of S.items){ if(it.q.length) it.q = it.q.filter(x => x!==c.id); if(it.user===c.id && !it.squat) it.user = 0; } c.st = 'out'; c.tgt = PE.door(S); c.path = null; c.item = 0; if(why) say(S,c,why, c.sat < 35 ? '😠' : ''); }
function goTo(S,c,t){ c.tgt = t; c.path = null; }
// avance vers c.tgt ; renvoie true une fois arrivé
function walk(S,c,dt){
  if(c.tgt < 0) return true;
  const [tx,ty] = PE.xy(S,c.tgt);
  if(c.x < 0){ c.x = Math.min(0, c.x + dt*2.2); return false; }
  const cx = Math.round(c.x), cy = Math.round(c.y); if(!PE.inb(S,cx,cy)) { c.x = 0; c.y = S.h-2; return false; }
  const ci = PE.idx(S,cx,cy);
  if(ci===c.tgt && Math.abs(c.x-tx) < .05 && Math.abs(c.y-ty) < .05) return true;
  const f = field(S, c.tgt); let nx = tx, ny = ty;
  if(ci !== c.tgt){ if(f[ci] < 0){ c.stuck = (c.stuck||0) + 1; if(c.stuck > 3 && c.a){ c.st = 'exit'; } c.x = 0; c.y = S.h-2; return false; }
    let best = ci; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X = cx+dx, Y = cy+dy; if(!PE.inb(S,X,Y)) continue; const j = PE.idx(S,X,Y); if(f[j] >= 0 && f[j] < f[best]) best = j; }
    [nx,ny] = PE.xy(S,best); }
  const sp = 2.3 / Math.pow(c.a ? PE.A[c.a].size : 1, .35), dx = nx - c.x, dy = ny - c.y, dd = Math.hypot(dx,dy);
  if(dd <= sp*dt){ c.x = nx; c.y = ny; } else { c.x += dx/dd*sp*dt; c.y += dy/dd*sp*dt; }
  if(c.a && r32(S,2) < dt*.5) S.dirt[ci] = Math.min(100, S.dirt[ci] + .25*(S.rules.dirt||1)*PE.mods(S).dirt);
  return false;
}
function usable(S,it,c,ev){ const def = I[it.id], a = PE.A[c.a]; if(def.cat!=='mach' || it.broken) return false; if(ev==='outage' && def.power) return false;
  if(a.nosmith && def.smith) return false; if(a.legend && !def.legend) return false; if(!a.legend && def.legend) return false; return lay(S).spots[it.uid] >= 0; }
function seek(S,c,ev){
  const mus = c.prog[c.step];
  if(mus === undefined){ afterTraining(S,c); return; }
  const L = lay(S), cands = S.items.filter(it => I[it.id].mus && I[it.id].mus.includes(mus) && usable(S,it,c,ev));
  if(!cands.length){ c.sat -= 7; say(S,c, PE.A[c.a].legend ? 'Aucune barre digne de moi.' : `Pas de machine pour les ${PE.MUSCLES[mus].toLowerCase()} ?!`, '😒'); c.step++; return; }
  const a = PE.A[c.a], here = PE.idx(S, Math.max(0,Math.round(c.x)), Math.round(c.y));
  const score = it => { const f = field(S, L.spots[it.uid]); const dist = f[here] >= 0 ? f[here] : 50; return (it.user || it.q.length ? 100 + it.q.length*30 : 0) + dist - (a.heavy && I[it.id].heavy ? 15 : 0) - it.lvl*2; };
  cands.sort((p,q) => score(p) - score(q)); const it = cands[0];
  c.item = it.uid; if(!it.q.includes(c.id)) it.q.push(c.id); goTo(S,c,L.spots[it.uid]); c.st = 'go';
}
function afterTraining(S,c){
  const L = lay(S), find = k => S.items.find(it => I[it.id][k] && L.spots[it.uid] >= 0), water = S.ev.cur && S.ev.cur.id==='water';
  const sh = !water && find('shower'), sa = !water && find('sauna'), bar = find('bar'), shop = find('shop'), pb = find('pbox');
  if(sh && !c.showered){ c.showered = true; c.st = 'shower'; goTo(S,c,L.spots[sh.uid]); c.t = 2; return; }
  if(sa && !c.sauna){ c.sauna = true; c.st = 'sauna'; goTo(S,c,L.spots[sa.uid]); c.t = 3; return; }
  if(pb && !c.pbox && PE.A[c.a].pay >= 2 && r32(S,1) < .5){ c.pbox = true; c.st = 'pbox'; goTo(S,c,L.spots[pb.uid]); c.t = 4; return; }
  if(bar && !c.barDone && r32(S,1) < .45){ c.barDone = true; c.st = 'bar'; goTo(S,c,L.spots[bar.uid]); c.t = 1.5; return; }
  if(shop && !c.shopDone && r32(S,1) < .33){ c.shopDone = true; c.st = 'shop'; goTo(S,c,L.spots[shop.uid]); c.t = 1.2; return; }
  leave(S,c, c.sat >= 75 ? pick(S,['Super séance !','Je reviens demain.','Meilleure salle du quartier.']) : c.sat < 40 ? pick(S,['Plus jamais.','Quelle galère…','Trop de monde.']) : '');
}
function earn(S,amount){ S.money += amount; S.stats.earned += amount; S.incWin.push([S.t, amount]); }
PE.earn = earn;

PE.vip = function(S,o){ if(!o || !PE.A[o.a]) return; spawn(S, 0, o.a); earn(S, +o.bonus||0); S.vipHype = (+o.hype||0); S.vipT = 60; fx(S,'cash'); };
// ---------- événements ----------
function startEvent(S){ const pool = []; for(const e of PE.EVENTS){ for(let k=0;k<e.w;k++) pool.push(e.id); } S.ev.warn = {id:pick(S,pool,0), t:6}; }
function beginEvent(S,id){
  const e = PE.EV[id]; S.ev.cur = {id, t:e.dur};
  if(id==='squat'){ const busy = S.items.filter(it => it.user && I[it.id].cat==='mach'); if(busy.length){ const it = pick(S,busy); it.squat = 25; const c = S.clients.find(c => c.id===it.user); if(c) say(S,c,'*scrolle sur son téléphone*','📱'); log(S,`Un squatteur bloque : ${I[it.id].name}. Clique sur la machine pour l’éjecter !`,'warn'); } }
  const em = PE.mods(S).ev;
  if(id==='hygiene'){ const dd = avgDirt(S); if(dd < 8){ const g = Math.round((1000 + PE.lastHype(S)*30)*em); earn(S,g); S.boost = Math.max(S.boost, 60); log(S,`Inspection réussie : +${PE.fmt(g)} € et Hype ×1,5 pendant 1 min !`,'good'); fx(S,'cash'); }
    else { const f = Math.round(Math.min(Math.max(0,S.money)*.08, 2000 + PE.lastHype(S)*40)); S.money -= f; log(S,`Inspection : salle sale, amende de ${PE.fmt(f)} €`,'bad'); } }
  if(id==='influ'){ const ok = S.items.some(it => I[it.id].mirror) && avgDirt(S) < 20; if(ok){ S.boost = 120*em; log(S,'La star adore ta salle : Hype ×1,5 pendant 2 min !','good'); fx(S,'cash'); } else log(S,'La star est passée… et repartie (pas de miroir ou salle sale).','bad'); }
  if(id==='comp'){ const ok = S.items.some(it => it.id==='rack' && !it.broken) && S.items.some(it => it.id==='dead' && !it.broken); if(ok){ const g = Math.round((300 + PE.lastHype(S)*20)*em); earn(S,g); log(S,`Compétition organisée chez toi : +${PE.fmt(g)} € !`,'good'); fx(S,'cash'); } else log(S,'Pas de compétition : il faut un rack et une plateforme deadlift.','warn'); }
  fx(S,'alarm'); log(S,`Événement : ${e.name} — ${e.desc}`,'warn');
}
const avgDirt = S => S.dirt.length ? S.dirt.reduce((a,b) => a+b, 0) / S.dirt.length : 0;
PE.avgDirt = avgDirt;

// ---------- boucle ----------
PE.tick = function(S){
  const dt = DT, auth = !S._client, ev = S.ev.cur && S.ev.cur.id, Q = PE.Qd(S);
  S.t += dt; S.stats.played += dt;
  const L = lay(S);
  const d = S._d = {hype:0, sat:S.satAvg, perMin:0, net:0, gross:0, rent:PE.rent(S), sal:PE.salary(S), waiting:0, training:0, inside:S.clients.length, dirt:avgDirt(S), broken:0, parts:{}};
  if(S.boost > 0) S.boost -= dt; if(S.flyers > 0) S.flyers -= dt;

  // Hype
  const desk = S.items.find(it => I[it.id].desk);
  const M = PE.mods(S), prem = PE.kn(S,'k_premium');
  let hm = 0, hz = 0; const seen = {}; for(const it of S.items){ const def = I[it.id]; if(it.broken){ d.broken++; continue; } const k = seen[it.id] = (seen[it.id]||0) + 1; const h = def.hype * PE.lvMul(it) * (prem && it.lvl >= 3 ? 1.5 : 1) * Math.pow(.75, k-1); if(def.cat==='mach') hm += h; else hz += h; } // la variété compte : chaque copie rapporte 25 % de moins
  if(S.items.some(it => I[it.id].trophy)) hz += Math.min(40, (S.stats.wins||0)*2);
  const hc = S.staff.cm*10*PE.staffEff(S,'cm') + (PE.kn(S,'k_social') ? 10 : 0) + (PE.kn(S,'k_media') ? Math.min(60, 3*S.prot.reduce((a,p) => a + PE.protLvl(p), 0)) : 0);
  const hr = (S.satAvg - 55)*.3, hd = -d.dirt*.35*(Q.clean||1), hq = -Math.min(25, S.clients.filter(c => c.st==='wait').length*.8) * (PE.kn(S,'k_queue') ? .5 : 1);
  let hype = desk ? Math.max(0, (hm + hz + hc)*M.hype + hr + hd + hq) : 0;
  if(S.vipT > 0){ S.vipT -= dt; hype += S.vipHype||0; }
  if(S.boost > 0) hype *= 1.5; if(S.flyers > 0) hype *= .6;
  d.hype = hype; d.parts = {mach:hm, zone:hz, cm:hc, rep:hr, dirt:hd, queue:hq};
  if(auth){ if(hype >= 50) ach(S,'h50'); if(hype >= 150) ach(S,'h150'); if(hype >= 25) tut(S,'hype'); }

  if(auth){
    // événements
    if(S.ev.warn){ S.ev.warn.t -= dt; if(S.ev.warn.t <= 0){ beginEvent(S, S.ev.warn.id); S.ev.warn = null; } }
    else if(!S.ev.cur){ S.ev.next -= dt*(S.rules.ev||1); if(S.ev.next <= 0){ S.ev.next = rnd(S,100,200,0); if(desk) startEvent(S); } }
    if(S.ev.cur){ S.ev.cur.t -= dt; if(S.ev.cur.t <= 0) S.ev.cur = null; }
    // arrivées
    const nm = S.items.filter(it => I[it.id].cat==='mach').length, cap = (4 + nm*2.5) * M.cap;
    const pf = Math.max(.04, Math.min(2.2, Math.exp(-1.3*(S.price/PE.priceRef(S) - 1))));
    const evR = ev==='opendoor' ? 2 : ev==='rival' && hype < 80 ? .7 : 1;
    const rate = desk && L.spots[desk.uid] >= 0 && nm ? (.12 + hype/110) * pf * PE.brandRate(S) * M.rate * evR * (1 + S.subs*.003) : 0;
    d.rate = rate*60; d.pf = pf; d.cap = cap;
    S.spawnAcc += rate*dt; if(S.spawnAcc >= 1){ S.spawnAcc -= 1; if(S.clients.length < cap) spawn(S, hype); }
  }

  // clients
  const fount = S.items.some(it => I[it.id].fount);
  const deskSpot = desk ? L.spots[desk.uid] : -1, deskSpeed = 1 + S.staff.recep*PE.staffEff(S,'recep');
  const payMul = (PE.Qd(S).pay||1) * (S.rules.pay||1) * (1 + S.staff.coach*.15*PE.staffEff(S,'coach')) * PE.brandPay(S) * M.pay;
  const heavyK = PE.kn(S,'k_heavy'), chalk = S.items.some(it => I[it.id].chalk), xfitOk = S.items.some(it => I[it.id].xfit), ringOk = S.items.some(it => I[it.id].ring);
  const payOf = a => a.pay * payMul * (heavyK && (a.id==='power' || a.id==='bb' || a.id==='pro') ? 1.2 : 1);
  for(const c of S.clients.slice()){
    const a = PE.A[c.a];
    c.thinkT -= dt; c.emoT -= dt;
    if(!auth){ continue; }
    switch(c.st){
      case 'in': if(deskSpot < 0){ leave(S,c,'Pas d’accueil ?!'); break; } goTo(S,c,deskSpot); c.st = 'desk'; break;
      case 'desk': if(!desk || deskSpot < 0){ leave(S,c,'Je ne trouve pas l’accueil.'); break; } if(walk(S,c,dt)){ if(!desk.q.includes(c.id)) desk.q.push(c.id); if(desk.q[0]===c.id){ c.t += dt*deskSpeed; if(c.t >= 2.2){ c.t = 0; desk.q.shift();
            const fee = S.price * payOf(a) * (ev==='opendoor' ? .5 : 1); earn(S, fee); c.paid = fee; S.stats.served++; S.run.served++;
            if(a.xfit && !xfitOk){ c.sat -= 15; say(S,c,'Pas de kettlebells ? Sérieux ?','😒'); }
            if(a.ring && !ringOk){ c.sat -= 15; say(S,c,'Une salle de boxe sans ring…','😒'); }
            if(chalk && (a.heavy || a.id==='bb')) c.sat += 5; if(S.stats.served >= 100) ach(S,'c100'); if(S.stats.served >= 1000) ach(S,'c1000');
            const lk = S.items.find(it => I[it.id].locker && L.spots[it.uid] >= 0);
            if(lk){ c.st = 'locker'; goTo(S,c,L.spots[lk.uid]); c.t = 1.5; } else { c.sat -= 10; say(S,c,'Pas de vestiaires ? Je me change où ?','😒'); c.st = 'seek'; }
            if(a.mirror && !S.items.some(it => I[it.id].mirror)){ c.sat -= 20; say(S,c,'Aucun miroir pour ma story…','😒'); }
            if(c.a==='pro' && !S.items.some(it => I[it.id].cat==='mach' && it.lvl >= 2)){ c.sat -= 20; say(S,c,'Que du matériel bas de gamme…','😒'); } } }
          else { c.pat -= dt*(fount?.8:1)*.5; if(c.pat <= 0){ desk.q = desk.q.filter(x => x!==c.id); c.sat = 10; leave(S,c,'Trop de queue à l’accueil !'); } } } break;
      case 'locker': if(walk(S,c,dt)){ c.t -= dt; if(c.t <= 0){ c.sat += 4; c.st = 'seek'; } } break;
      case 'seek': seek(S,c,ev); break;
      case 'go': { const it = PE.find(S,c.item); if(!it || it.broken || !usable(S,it,c,ev)){ if(it) it.q = it.q.filter(x => x!==c.id); c.st = 'seek'; break; }
        if(walk(S,c,dt)){ c.st = 'wait'; } break; }
      case 'wait': { const it = PE.find(S,c.item); if(!it || it.broken || !usable(S,it,c,ev)){ if(it) it.q = it.q.filter(x => x!==c.id); c.st = 'seek'; break; }
        d.waiting++;
        if(!it.user && it.q[0]===c.id){ it.q.shift(); it.user = c.id; c.st = 'train'; const def = I[it.id]; c.t = rnd(S,def.use[0],def.use[1]); c.tmax = c.t; break; }
        c.pat -= dt*(fount?.8:1); if(c.pat < c.patMax*.4 && c.thinkT < -3) say(S,c,'Ça attend…','⏳');
        if(c.pat <= 0){ it.q = it.q.filter(x => x!==c.id); c.sat -= 25; c.step++; c.pat = c.patMax*.6; c.st = 'seek'; if(c.sat < 20){ leave(S,c,'J’en ai marre d’attendre !'); } }
        break; }
      case 'train': { const it = PE.find(S,c.item); if(!it){ c.st = 'seek'; break; } d.training++;
        if(it.squat > 0) break;
        c.t -= dt; const sp = L.spots[it.uid]; if(sp >= 0) S.dirt[sp] = Math.min(100, S.dirt[sp] + dt*.3*(S.rules.dirt||1)*a.size*M.dirt);
        if(I[it.id].noise){ for(const o of S.clients) if(o.a==='noob' && o.st==='train' && Math.hypot(o.x-c.x,o.y-c.y) < 2.5){ o.sat -= dt*2; } }
        if(c.t <= 0){ it.user = 0; c.item = 0; const mu = c.prog[c.step]; if(mu) S.stats.mus[mu] = (S.stats.mus[mu]||0) + 1; c.step++; c.pat = Math.min(c.patMax, c.pat + c.patMax*.3);
          c.sat += I[it.id].comfort * PE.lvMul(it) * 3 * (PE.kn(S,'k_cardio') && I[it.id].mus.includes('cardio') ? 1.5 : 1) + (a.heavy && I[it.id].heavy ? 4 : 0) + (a.ring && I[it.id].ring ? 6 : 0) + (a.xfit && I[it.id].xfit ? 4 : 0);
          it.wear += rnd(S,1.5,3.6)*(S.rules.wear||1)*(it.lvl===3?.6:1)*M.wear; if(it.wear >= 100){ it.wear = 100; it.broken = true; freeUsers(S,it); log(S,`Panne : ${I[it.id].name}. Clique dessus pour réparer.`,'warn'); fx(S,'break'); }
          if(r32(S,1) < .04){ say(S,c,'NOUVEAU RECORD !','💪'); S.stats.prs++; ach(S,'pr'); earn(S, S.price*.5); fx(S,'pr'); PE.onPR(S,c); }
          else if(r32(S,1) < .15) say(S,c,pick(S,a.think));
          c.st = 'seek'; }
        break; }
      case 'shower': if(walk(S,c,dt)){ c.t -= dt; if(c.t <= 0){ c.sat += 8; afterTraining(S,c); } } break;
      case 'bar': if(walk(S,c,dt)){ c.t -= dt; if(c.t <= 0){ const g = 4*payOf(a)*M.nutri; earn(S,g); say(S,c,'Un shaker vanille, svp.','🥤'); afterTraining(S,c); } } break;
      case 'sauna': if(walk(S,c,dt)){ c.t -= dt; if(c.t <= 0){ c.sat += 12; earn(S, 5*payOf(a)*M.nutri); if(r32(S,1) < .3) say(S,c,'Ahhh… le sauna.','♨️'); afterTraining(S,c); } } break;
      case 'shop': if(walk(S,c,dt)){ c.t -= dt; if(c.t <= 0){ earn(S, 5*payOf(a)*M.nutri); say(S,c,pick(S,['Un pot de whey.','Créatine, taille XL.','Ce t-shirt est trop beau.']),'🛍️'); afterTraining(S,c); } } break;
      case 'pbox': if(walk(S,c,dt)){ c.t -= dt; if(c.t <= 0){ earn(S, 12*payOf(a)); c.sat += 6; say(S,c,'Séance privée, coach !','🏋️'); afterTraining(S,c); } } break;
      case 'out': if(walk(S,c,dt)) c.st = 'exit'; break;
      case 'exit': c.x -= dt*2.2; if(c.x < -.8) finish(S,c); break;
    }
    c.sat = Math.max(0, Math.min(100, c.sat - d.dirt*.012*dt*(Q.clean||1)));
  }
  function finish(S,c){
    S.clients.splice(S.clients.indexOf(c),1);
    for(const it of S.items){ if(it.q.length) it.q = it.q.filter(x => x!==c.id); if(it.user===c.id) it.user = 0; }
    S.satAvg = S.satAvg*.9 + c.sat*.1; PE.onLeave(S,c);
    if(c.sat >= 80){ earn(S, c.paid*.15); }
    if(c.sat < 25){ S.stats.angry++; ach(S,'angry'); }
  }

  // personnel
  if(auth){
    for(const w of S.workers){ w.t -= dt;
      if(w.k==='clean'){ if(w.tgt < 0 || S.dirt[w.tgt] < 2){ let best = -1, bv = 3; for(let i=0;i<S.dirt.length;i++){ if(S.dirt[i] > bv && L.reach[i] >= 0 && !S.workers.some(o => o!==w && o.tgt===i)){ bv = S.dirt[i]; best = i; } } w.tgt = best; w.path = null; }
        if(w.tgt >= 0 && walk(S,w,dt)) S.dirt[w.tgt] = Math.max(0, S.dirt[w.tgt] - 12*dt*PE.staffEff(S,'clean')); }
      if(w.k==='tech'){ const b = S.items.find(it => it.broken && L.spots[it.uid] >= 0 && !S.workers.some(o => o!==w && o.fix===it.uid)) ;
        if(w.fix){ const it = PE.find(S,w.fix); if(!it || !it.broken){ w.fix = 0; } else if(walk(S,w,dt)){ w.rt = (w.rt||0) + dt; if(w.rt >= Math.max(3, 12-S.staff.tech*3)/PE.staffEff(S,'tech')){ it.broken = false; it.wear = 0; w.fix = 0; w.rt = 0; log(S,`Le technicien a réparé : ${I[it.id].name}`,'info'); } } }
        else if(b){ w.fix = b.uid; w.tgt = L.spots[b.uid]; w.rt = 0; }
        else { const it = S.items.find(it => it.wear > 85 && !it.broken && !it.user); if(it && S.staff.tech >= 2) it.wear = 0; if(w.tgt < 0 || walk(S,w,dt)) w.tgt = -1; } }
      if(w.k==='coach'){ if(w.tgt < 0 || walk(S,w,dt)){ if(w.t <= 0){ const ms = S.items.filter(it => I[it.id].cat==='mach' && L.spots[it.uid] >= 0); w.tgt = ms.length ? L.spots[pick(S,ms).uid] : -1; w.t = rnd(S,4,9); } } }
    }
  }

  if(auth) PE.metaTick(S,dt,d,L);
  // aération : la saleté retombe très lentement
  for(let i=0;i<S.dirt.length;i++) if(S.dirt[i] > 0) S.dirt[i] = Math.max(0, S.dirt[i] - dt*.03);
  // argent
  S.money -= (d.rent + d.sal) * dt;
  const fr = PE.frTotal(S)/60; if(fr && auth){ earn(S, fr*dt); }
  while(S.incWin.length && S.incWin[0][0] < S.t-60) S.incWin.shift();
  d.gross = S.incWin.reduce((a,x) => a + x[1], 0);
  d.perMin = d.gross - (d.rent + d.sal)*60;
  d.sat = S.clients.length ? S.clients.reduce((a,c) => a + c.sat, 0)/S.clients.length : S.satAvg;
  if(!auth){ if(S._remote){ d.cap = S._remote.cap; d.perMin = S._remote.pm; d.rate = S._remote.rate; } return; }
  if(d.perMin > S.stats.bestMin && S.t > 60) S.stats.bestMin = d.perMin;
  if(S.money < 0 && d.perMin < 0){ const st = PE.STAFF.slice().reverse().find(s => S.staff[s.id] > 0); if(st && (S._broke = (S._broke||0)+dt) > 6){ S.staff[st.id]--; syncWorkers(S); S._broke = 0; log(S,`${st.name} a démissionné : plus de quoi le payer`,'bad'); } } else S._broke = 0;
  for(const it of S.items){ if(it.squat > 0){ it.squat -= dt; if(it.squat <= 0){ it.squat = 0; const c = S.clients.find(c => c.id===it.user); if(c){ c.t = 0; } } } }
  if(Math.round(S.t/dt) % 10 === 0){ S.hist.push(Math.round(d.perMin)); if(S.hist.length > 300) S.hist.shift();
    if(S.stats.earned >= 1e4) ach(S,'k10'); if(S.stats.earned >= 1e6) ach(S,'m1');
    if(S.clients.length >= 20 && d.dirt < 3) ach(S,'clean');
    PE.goalTick(S,1); }
};

// ---------- objectifs ----------
PE.goalTick = function(S,dt){
  if(S.mode==='mission' && S.mission && !S.mission.done && !S.mission.failed){
    const M = PE.MISSIONS.find(x => x.id===S.mission.id); if(!M) return;
    const r = M.fail && M.fail(S); if(r){ S.mission.failed = r; fx(S,'fail'); return; }
    if(M.limit && S.t > M.limit){ S.mission.failed = 'Temps écoulé.'; fx(S,'fail'); return; }
    const ok = M.goals.every(g => g.c(S)); S.mission.hold = ok ? S.mission.hold + dt : 0;
    if(ok && S.mission.hold >= (M.hold||0)){ S.mission.done = true; S.mission.time = S.t; S.mission.stars = S.t <= M.stars[0] ? 3 : S.t <= M.stars[1] ? 2 : 1; fx(S,'ach'); }
  }
  if(S.mode==='weekly' && S.weekly && !S.weekly.done && S.t >= PE.WEEKLY_TIME){ S.weekly.done = true; S.weekly.score = PE.score(S); fx(S,'ach'); }
  if(S.mode==='versus' && S.vs && !S.vs.done && S.t >= S.vs.dur){ S.vs.done = true; S.vs.score = PE.score(S); }
};
PE.weekId = function(date){ const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())); const day = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(d.getUTCFullYear(),0,1)); return d.getUTCFullYear() + '-S' + String(Math.ceil(((d - y0)/86400000 + 1)/7)).padStart(2,'0'); };
PE.weekly = wk => { const h = PE.hash('pump:' + wk); return {wk, seed:h, q:PE.WEEKLY_Q[h % PE.WEEKLY_Q.length], mod:PE.WEEKLY_MODS[(h >>> 8) % PE.WEEKLY_MODS.length]}; };
PE.newWeekly = function(wk){ const W = PE.weekly(wk); const S = PE.newScenario({mode:'weekly', seed:W.seed, q:W.q, rules:W.mod.rules, start:{money:3000}}); S.weekly = {wk, done:false, score:0}; return S; };
PE.newMission = function(id){ const M = PE.MISSIONS.find(x => x.id===id); const S = PE.newScenario({mode:'mission', q:M.q, rules:M.rules, start:M.start}); S.mission = {id, hold:0, done:false, failed:null}; return S; };

// ---------- prestige, score ----------
PE.score = S => Math.round(S.money + S.items.reduce((a,it) => a + it.paid*.5, 0));
PE.valuation = S => PE.score(S) + S.franchises.reduce((a,f) => a + f.inc*20, 0);
PE.prestigeNeed = S => ({hype:150 + Math.min(12, S.prestiges)*25, money:Math.round(200000 * Math.pow(1.65, S.prestiges))});
PE.prestigeReady = S => S.mode==='career' && PE.lastHype(S) >= PE.prestigeNeed(S).hype && S.money >= PE.prestigeNeed(S).money;
PE.brandFor = S => Math.max(1, Math.floor(3*Math.log10(Math.max(20000, PE.score(S))/20000)));
PE.prestige = function(S,q){
  if(!PE.prestigeReady(S)) return false; const Q = PE.Q[q], gain = PE.brandFor(S); if(S.brand + gain < Q.req) return false;
  const avg = S.hist.length ? S.hist.reduce((a,b) => a+b,0)/S.hist.length : 0;
  S.franchises.push({q:S.qId, inc:Math.max(0, Math.round(avg*.3)), lvl:0});
  const lau = 2 + gain + PE.tier(S);
  S.brand += gain; S.prestiges++; ach(S,'prest'); if(q==='olymp') ach(S,'olymp');
  if(q==='panth'){ S.panth = (S.panth||0) + 1; ach(S,'panth'); if(S.panth >= 5) ach(S,'panth5'); }
  S.money = 1000 + S.brand*150 + 2500*PE.her(S,'h_start'); S.staff = {recep:0, clean:0, tech:0, coach:0, cm:0}; S.satAvg = 60; PE.staffStart(S);
  PE.setupQuarter(S, q); PE.touch(S); log(S,`Nouvelle salle : ${Q.name}${q==='panth'?` (rang ${S.panth})`:''}. +${gain} de réputation de marque. Bonus de marque : +${Math.round((PE.brandPay(S)-1)*100)} % sur les prix. L’ancienne devient une franchise.`,'ach'); fx(S,'ach');
  PE.laurel(S, lau, '(nouvelle salle)');
  return true;
};

// ---------- hors-ligne ----------
PE.offline = function(S, now){
  const away = Math.max(0, (now - (S.lastSeen||now))/1000); S.lastSeen = now;
  if(away < 60 || S.mode!=='career') return null;
  const t = Math.min(away, 8*3600), avg = S.hist.length ? S.hist.reduce((a,b) => a+b,0)/S.hist.length : 0;
  const money = Math.max(0, avg/60)*t*PE.mods(S).off + PE.frTotal(S)/60*t;
  S.money += money; S.stats.earned += money;
  return {away, t, money, visits:Math.floor(t/60*Math.max(0,(S._d&&S._d.rate)||0)*.5), prs:Math.floor(t/900*Math.random()*3)};
};

// ---------- sauvegarde ----------
PE.serialize = S => { S.lastSeen = Date.now(); const o = {}; for(const k in S){ if(k[0]==='_') continue; o[k] = S[k]; } o.clients = []; o.items = S.items.map(it => Object.assign({}, it, {user:0, q:[], squat:0})); return JSON.stringify(o); };
PE.deserialize = function(str){ const o = JSON.parse(str); if(!o || !Array.isArray(o.items) || !PE.Q[o.qId]) throw new Error('Sauvegarde invalide');
  const S = PE.newGame(); Object.assign(S, o); S.clients = []; S.items = S.items.filter(it => I[it.id]); S.staff = Object.assign({recep:0,clean:0,tech:0,coach:0,cm:0}, o.staff);
  S.stats = Object.assign(PE.newGame().stats, o.stats); S.rules = Object.assign({}, RULES0, o.rules||{}); if(!o.rng) PE.seedRng(S,(Math.random()*4294967296)>>>0);
  if(!Array.isArray(S.dirt) || S.dirt.length !== S.w*S.h) S.dirt = new Array(S.w*S.h).fill(0);
  S.know = Object.assign({}, o.know); S.her = Object.assign({}, o.her); S.qstars = Object.assign({}, o.qstars); S.sxp = Object.assign({recep:0,clean:0,tech:0,coach:0,cm:0}, o.sxp);
  S.run = Object.assign({served:0, arch:{}, ct:0, wins:0, satH:0}, o.run); S.prot = Array.isArray(o.prot) ? o.prot : []; S.ct = Array.isArray(o.ct) ? o.ct : []; S.franchises = (S.franchises||[]).map(f => Object.assign({lvl:0}, f));
  S.workers = []; syncWorkers(S); PE.touch(S); S._m = null; return S; };

// ---------- réseau : état compact ----------
const IID = PE.ITEMS.map(x => x.id), AID = PE.ARCH.map(a => a.id), ST = ['in','desk','locker','seek','go','wait','train','shower','bar','out','exit','sauna','shop','pbox'];
PE.packHead = S => ({cap:Math.round((S._d&&S._d.cap)||0), pm:Math.round((S._d&&S._d.perMin)||0), rate:+(((S._d&&S._d.rate)||0).toFixed(1)), t:S.t, money:Math.round(S.money), brand:S.brand, qId:S.qId, w:S.w, h:S.h, exp:S.exp, price:S.price, staff:S.staff, ev:S.ev, boost:S.boost, flyers:S.flyers||0, satAvg:S.satAvg, stats:{earned:S.stats.earned, served:S.stats.served, wins:S.stats.wins, ct:S.stats.ct}, mode:S.mode, rules:S.rules, nextId:S.nextId,
  know:S.know, her:S.her, laurels:S.laurels, subs:S.subs, ct:S.ct, prot:S.prot, sxp:S.sxp, qstars:S.qstars, panth:S.panth, run:S.run, franchises:S.franchises, prestiges:S.prestiges});
PE.packItems = S => S.items.map(it => [it.uid, IID.indexOf(it.id), it.x, it.y, it.lvl, Math.round(it.wear), it.broken?1:0, it.squat>0?1:0, it.user]);
PE.packClients = (S,from,to) => S.clients.slice(from,to).map(c => [c.id, AID.indexOf(c.a), Math.round(c.x*10), Math.round(c.y*10), ST.indexOf(c.st), Math.round(c.sat), c.item, c.emoT>0?c.emo:'', c.thinkT>0?String(c.think).slice(0,40):'']);
PE.packWorkers = S => S.workers.map(w => [w.k, Math.round(w.x*10), Math.round(w.y*10)]);
PE.packDirt = S => S.dirt.map(v => Math.round(v));
PE.unpackHead = function(S,h){ if(!h || !PE.Q[h.qId]) return false; const W = h.w|0, H = h.h|0; if(W<4||H<4||W>30||H>20) return false;
  if(W!==S.w || H!==S.h){ S.w = W; S.h = H; S.dirt = new Array(W*H).fill(0); PE.touch(S); }
  for(const k of ['t','money','brand','qId','exp','price','ev','boost','flyers','satAvg','mode','nextId','know','her','laurels','subs','ct','prot','sxp','qstars','panth','run','franchises','prestiges']) if(h[k] !== undefined) S[k] = h[k];
  S._m = null;
  S.staff = Object.assign({recep:0,clean:0,tech:0,coach:0,cm:0}, h.staff); S.rules = Object.assign({}, RULES0, h.rules||{}); Object.assign(S.stats, h.stats||{}); S._remote = {cap:+h.cap||0, pm:+h.pm||0, rate:+h.rate||0}; return true; };
PE.unpackItems = function(S,arr){ if(!Array.isArray(arr)) return; const prev = new Map(S.items.map(it => [it.uid, it]));
  S.items = arr.filter(a => Array.isArray(a) && IID[a[1]]).slice(0,400).map(a => Object.assign(prev.get(a[0]) || {q:[], paid:I[IID[a[1]]].cost}, {uid:a[0]|0, id:IID[a[1]], x:a[2]|0, y:a[3]|0, lvl:Math.min(3,Math.max(1,a[4]|0)), wear:+a[5]||0, broken:!!a[6], squat:a[7]?1:0, user:a[8]|0}));
  PE.touch(S); };
PE.unpackClients = function(S,from,arr,total){ if(!Array.isArray(arr)) return; const prev = new Map(S.clients.map(c => [c.id, c]));
  const list = arr.filter(a => Array.isArray(a) && AID[a[1]]).map(a => { const c = prev.get(a[0]) || {id:a[0], x:a[2]/10, y:a[3]/10, prog:[], step:0};
    return Object.assign(c, {a:AID[a[1]], tx:a[2]/10, ty:a[3]/10, st:ST[a[4]]||'in', sat:+a[5]||0, item:a[6]|0, emo:String(a[7]||'').slice(0,4), emoT:a[7]?1:0, think:String(a[8]||''), thinkT:a[8]?1:0}); });
  if(from===0) S._cbuf = []; S._cbuf = (S._cbuf||[]).concat(list); if(S._cbuf.length >= total || arr.length===0){ S.clients = S._cbuf.slice(0,total); S._cbuf = []; } };
PE.unpackWorkers = (S,arr) => { if(Array.isArray(arr)) S.workers = arr.slice(0,30).map(a => ({k:['clean','tech','coach'].includes(a[0])?a[0]:'clean', x:a[1]/10, y:a[2]/10, tgt:-1})); };
PE.unpackDirt = (S,arr) => { if(Array.isArray(arr) && arr.length===S.w*S.h) S.dirt = arr.map(v => Math.max(0, Math.min(100, +v||0))); };
// côté client coop : lisse les positions entre deux instantanés
PE.smooth = function(S,dt){ for(const c of S.clients){ if(c.tx==null) continue; const k = Math.min(1, dt*8); c.x += (c.tx-c.x)*k; c.y += (c.ty-c.y)*k; } };

// ---------- format ----------
PE.fmt = function(n){ n = +n || 0; const a = Math.abs(n), s = n<0 ? '-' : '';
  if(a>=1e9) return s+(a/1e9).toFixed(2)+' Md'; if(a>=1e6) return s+(a/1e6).toFixed(2)+' M'; if(a>=1e4) return s+(a/1e3).toFixed(1)+' k'; if(a>=100) return s+Math.round(a); if(a>=10) return s+a.toFixed(1); return s+(a.toFixed(2).replace(/\.?0+$/,'')||'0'); };
PE.fmtTime = s => { s = Math.max(0,s); return s>=3600 ? `${Math.floor(s/3600)} h ${Math.floor(s%3600/60)} min` : s>=60 ? `${Math.floor(s/60)} min ${String(Math.floor(s%60)).padStart(2,'0')} s` : `${Math.floor(s)} s`; };
})();
