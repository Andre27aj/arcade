// Surchauffe — multijoueur temps réel (room) et classement (db)
var DC = globalThis.DC || (globalThis.DC = {});
(function(){
const N = DC.net = {
  room:null, user:null, db:null, uid:null, color:'#4fd1ff', status:'init', lobby:[], names:{}, G:null, lb:null, lbErr:null,
};
const COLORS = ['#4fd1ff','#ff8a3d','#5ee08a','#c49bff','#ffd166','#ff5a6e','#7ae0d0','#f0a0ff'];
const now = () => Date.now();
const ui = () => DC.ui && DC.ui.netChanged && DC.ui.netChanged();
const safeStr = (s,n) => String(s==null?'':s).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯]/g,'').slice(0,n||60);
const num = (v,lo,hi) => { v = +v; if(!isFinite(v)) return lo; return Math.max(lo, Math.min(hi, v)); };
N.available = () => !!N.room;
N.inGame = () => !!N.G;
N.isClient = () => !!(N.G && N.G.role==='client' && N.G.mode==='coop');
N.myPeer = () => { const g = N.G ? N.G.gr : N.room; if(!g) return null; const me = g.peers().find(p => p.isMe && p.sameTab); return me ? me.peer : null; };
N.name = id => (id && N.names[id]) || '';
N.peerName = p => { const id = p.by || (p.presence && typeof p.presence.uid==='string' ? p.presence.uid : null); return safeStr(N.name(id) || (p.isMe ? 'Toi' : 'Joueur'),40); };
N.peerColor = (p,k) => (p.presence && typeof p.presence.col==='string' && /^#[0-9a-f]{6}$/i.test(p.presence.col)) ? p.presence.col : COLORS[k % COLORS.length];

async function resolveNames(ids){
  if(!N.user || !N.user.profiles) return; ids = ids.filter(id => typeof id==='string' && !(id in N.names)); if(!ids.length) return;
  ids.forEach(id => N.names[id] = '');
  try{ const ps = await N.user.profiles(ids); for(const id of ids) N.names[id] = (ps && ps[id] && ps[id].name) || ''; ui(); }catch(_){}
}

// ---------- démarrage ----------
N.init = async function(){
  const c = globalThis.claude;
  if(!c || typeof c.use !== 'function'){ N.status = 'off'; ui(); return; }
  try{
    const [room, user, db] = await Promise.all([c.use('room'), c.use('user'), c.use('db')]);
    N.room = room; N.user = user; N.db = db;
    if(user){ try{ N.uid = await user.id(); }catch(_){} try{ const me = await user.me(); if(me && me.color) N.color = me.color; }catch(_){} }
    N.status = room ? 'ok' : 'off';
    if(room){
      room.onPeers(ch => { N.lobby = ch.peers.filter(p => !p.isMe && p.presence && p.presence.app==='sc'); resolveNames(ch.peers.map(p => p.by || (p.presence && p.presence.uid)).filter(Boolean)); ui(); }, () => { N.status = 'off'; ui(); });
      room.presence({app:'sc', uid:N.uid||null, col:N.color}).catch(()=>{});
    }
  }catch(_){ N.status = 'off'; }
  if(N.uid) resolveNames([N.uid]);
  ui();
};

// ---------- parties ----------
const code = () => Array.from({length:5}, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random()*31)]).join('');
N.openGames = () => N.lobby.filter(p => p.presence.host && typeof p.presence.host.code==='string' && /^[a-z0-9]{5}$/.test(p.presence.host.code))
  .map(p => ({code:p.presence.host.code, mode:p.presence.host.mode==='versus'?'versus':'coop', site:DC.SITE[p.presence.host.site]?p.presence.host.site:'garage', n:num(p.presence.host.n,1,16)|0, started:!!p.presence.host.started, host:N.peerName(p)}));

N.create = async function(mode, S){ return enter(code(), 'host', mode, S); };
N.join = async function(c, mode){ return enter(c, 'client', mode); };
async function enter(c, role, mode, S){
  if(!N.room) throw new Error('Multijoueur indisponible ici');
  await N.leave();
  const gr = await N.room.join('sc-' + c);
  const G = N.G = {code:c, mode, role, gr, hostPeer:null, peers:[], epoch:0, snapT:0, logs:[], synced:role==='host', noHostT:0, unsub:[],
    market:[], claimed:{}, vs:null, mktT:5, mktSend:0, atkCd:{}, presT:0, ended:false, results:null};
  const on = (t,f) => G.unsub.push(gr.on(t, m => { try{ f(m); }catch(err){ console.warn(err); } }));
  on('snaph', m => { if(G.role!=='client' || G.mode!=='coop' || m.sameTab || (G.hostPeer && m.peer!==G.hostPeer)) return; const S = DC.main.S; if(DC.unpackHead(S, m.data && m.data.h)){ G.synced = true; G.lastSnap = now(); } });
  on('snapc', m => { if(G.role!=='client' || G.mode!=='coop' || m.sameTab || (G.hostPeer && m.peer!==G.hostPeer)) return; const d = m.data||{}; if(Array.isArray(d.c) && Number.isInteger(d.o)) DC.unpackCells(DC.main.S, d.o, d.c.slice(0,120)); });
  on('logm', m => { if(G.role!=='client' || m.sameTab || (G.hostPeer && m.peer!==G.hostPeer)) return; for(const l of (m.data && Array.isArray(m.data.l) ? m.data.l.slice(0,8) : [])) DC.ui.toast(safeStr(l.m,160), ['good','bad','warn','ach','info'].includes(l.k)?l.k:'info'); });
  on('act', m => { if(G.role!=='host' || G.mode!=='coop' || m.sameTab) return; DC.doAction(DC.main.S, m.data); });
  on('vstart', m => { if(G.mode!=='versus' || m.sameTab) return; if(G.hostPeer && m.peer!==G.hostPeer) return; startVersus(m.data); });
  on('market', m => { if(G.mode!=='versus' || G.role==='host' || m.sameTab) return; if(G.hostPeer && m.peer!==G.hostPeer) return; G.market = sanitizeMarket(m.data && m.data.m); checkClaims(); ui(); });
  on('claim', m => { if(G.mode!=='versus' || G.role!=='host') return; const o = G.market.find(x => x.id===(m.data&&m.data.id)); if(o && !o.by){ o.by = m.peer; o.byT = now(); sendMarket(); if(m.sameTab) checkClaims(); } });
  on('atk', m => { if(G.mode!=='versus' || m.sameTab) return; const d = m.data||{}, S = DC.main.S; if(d.to===N.myPeer() && S.mode==='versus' && S.vs && !S.vs.done && DC.ATTACKS.some(a => a.id===d.k)){ DC.applyAttack(S, d.k); DC.ui.toast(`${N.peerName(G.peers.find(p => p.peer===m.peer)||{})} t’attaque !`,'bad'); } });
  G.unsub.push(gr.onPeers(ch => { G.peers = ch.peers; elect(); resolveNames(ch.peers.map(p => p.by || (p.presence && p.presence.uid)).filter(Boolean));
    if(G.role==='host' && G.mode==='versus' && G.vs && ch.joined.some(p => !p.isMe)) gr.emit('vstart', G.vs).catch(()=>{});
    ui(); }));
  await gr.presence({app:'sc', uid:N.uid||null, col:N.color, role, mode, cur:-1});
  if(role==='host'){ N.room.presence({host:{code:c, mode, site:S ? S.siteId : 'garage', n:1, started:false}}).catch(()=>{}); if(S && mode==='coop'){ S.mode = 'coop'; DC.main.replace(S, {key:'surchauffe-coop'}); } }
  else if(mode==='coop'){ const S2 = DC.newGame(); S2._client = true; S2.mode = 'coop'; S2.tut = 99; DC.main.replace(S2, {nosave:true}); }
  ui(); return G;
}
function elect(){
  const G = N.G; if(!G) return;
  const hosts = G.peers.filter(p => p.presence && p.presence.role==='host').sort((a,b) => a.peer < b.peer ? -1 : 1);
  G.hostPeer = hosts.length ? hosts[0].peer : null;
  if(G.role==='host' && G.hostPeer && G.hostPeer!==N.myPeer()){ /* deux hôtes : le plus petit label garde la main */ G.role = 'client'; if(G.mode==='coop'){ DC.main.S._client = true; } G.gr.presence({role:'client'}).catch(()=>{}); }
}
N.leave = async function(){
  const G = N.G; if(!G) return; N.G = null;
  for(const u of G.unsub) try{ u(); }catch(_){}
  try{ await G.gr.leave(); }catch(_){}
  if(N.room) N.room.presence({host:null}).catch(()=>{});
  ui();
};

// ---------- coop : actions et instantanés ----------
N.send = function(a){
  const G = N.G, S = DC.main.S;
  if(G && G.mode==='coop' && G.role==='client'){ G.gr.emit('act', a).catch(()=>{}); return DC.doAction(S, a); }
  return DC.doAction(S, a);
};
N.hostLogs = function(list){ const G = N.G; if(!G || G.role!=='host' || G.mode!=='coop' || !list.length) return; G.logs.push(...list.map(l => ({m:safeStr(l.msg,160), k:l.kind}))); };
N.cursor = function(i){ const G = N.G; if(!G) return; if(G.cur === i) return; G.cur = i; G.gr.presence({cur:i}).catch(()=>{}); };
N.cursors = function(){ const G = N.G; if(!G || G.mode!=='coop') return []; return G.peers.filter(p => !p.isMe && p.presence && Number.isInteger(p.presence.cur) && p.presence.cur>=0).map((p,k) => ({i:p.presence.cur, col:N.peerColor(p,k+1), name:N.peerName(p)})); };

// ---------- versus ----------
N.startVersus = function(dur, site){
  const G = N.G; if(!G || G.role!=='host' || G.mode!=='versus') return;
  G.vs = {seed:(Math.random()*4294967296)>>>0, site:DC.SITE[site]?site:'garage', dur:dur||600, at:now()+3500};
  G.gr.emit('vstart', G.vs).catch(()=>{}); startVersus(G.vs);
  N.room.presence({host:{code:G.code, mode:'versus', site:G.vs.site, n:G.peers.length, started:true}}).catch(()=>{});
};
function startVersus(v){
  const G = N.G; if(!G || !v) return; const seed = num(v.seed,0,4294967295)>>>0, site = DC.SITE[v.site] ? v.site : 'garage', dur = num(v.dur,60,3600), at = num(v.at,0,9e15);
  if(G.vsKey === seed) return; G.vsKey = seed; G.vs = {seed, site, dur, at}; G.market = []; G.claimed = {}; G.ended = false; G.results = null;
  const S = DC.newScenario({mode:'versus', seed, site, start:{money:1500, rp:250, techs:['t1','m1','e1','b1']}});
  const late = Math.max(0, (now() - at)/1000); S.market = true; S.vs = {dur:Math.max(60, dur - late), done:false, at};
  DC.main.replace(S, {nosave:true}); DC.ui.toast(`Partie lancée : ${DC.SITE[site].name}, ${Math.round(dur/60)} min. Le plus riche gagne !`,'ach'); ui();
}
N.waiting = () => { const G = N.G; return !!(G && G.mode==='versus' && G.vs && now() < G.vs.at); };
function sanitizeMarket(m){ if(!Array.isArray(m)) return []; return m.slice(0,6).map(o => ({id:safeStr(o.id,16), tier:num(o.tier,0,7)|0, client:safeStr(o.client,60), type:DC.CTYPE[o.type]?o.type:'web',
  amount:num(o.amount,1,1e6)|0, dur:num(o.dur,10,600)|0, up:num(o.up,.5,.999), reward:num(o.reward,0,1e12), rp:num(o.rp,0,1e7)|0, expire:num(o.expire,0,300), by:typeof o.by==='string'?o.by:null})); }
function sendMarket(){ const G = N.G; G.mktSend = 0; G.gr.emit('market', {m:G.market}).catch(()=>{}); }
function checkClaims(){ const G = N.G, S = DC.main.S, me = N.myPeer(); if(!G || !S || S.mode!=='versus') return;
  for(const o of G.market){ if(o.by===me && !G.claimed[o.id]){ G.claimed[o.id] = 1; if(DC.addContract(S, o)) DC.ui.toast(`Contrat décroché : ${o.client}`,'good'); } } }
N.claim = function(id){ const G = N.G, S = DC.main.S; if(!G || S.active.length >= DC.mods(S).slots) return; G.gr.emit('claim', {id}).catch(()=>{}); };
N.attack = function(peer, k){
  const G = N.G, S = DC.main.S; if(!G || !S.vs || S.vs.done) return false;
  if((G.atkCd[k]||0) > now()){ DC.ui.toast('Sabotage en recharge','warn'); return false; }
  const c = DC.attackCost(S, k); if(S.money < c){ DC.ui.toast(`Il faut ${DC.fmt(c)} $`,'bad'); return false; }
  S.money -= c; G.atkCd[k] = now() + 25000; G.gr.emit('atk', {to:peer, k}).catch(()=>{}); DC.ui.toast('Sabotage envoyé !','good'); DC.audio.play('alarm'); return true;
};
N.opponents = function(){ const G = N.G; if(!G) return []; return G.peers.map((p,k) => { const v = (p.presence && p.presence.vs) || {}; return {peer:p.peer, me:p.isMe && p.sameTab, name:N.peerName(p), col:N.peerColor(p,k),
  val:num(v.val,-1e15,1e15), net:num(v.net,-1e12,1e12), maxT:num(v.maxT,-100,500), fires:num(v.fires,0,1e6)|0, done:!!v.done}; }).sort((a,b) => b.val-a.val); };

// ---------- tick (appelé par la boucle) ----------
N.tick = function(dt){
  const G = N.G; if(!G) return; const S = DC.main.S;
  // hôte disparu : le plus petit label restant reprend la main
  if(G.role==='client' && !G.hostPeer && G.peers.length){ G.noHostT += dt; const mine = N.myPeer(), others = G.peers.map(p => p.peer).sort();
    if(G.noHostT > 5 && others[0]===mine){ G.role = 'host'; S._client = false; G.gr.presence({role:'host'}).catch(()=>{}); DC.ui.toast('L’hôte est parti : tu reprends la partie','warn'); G.noHostT = 0; } }
  else G.noHostT = 0;
  G.presT += dt;
  if(G.mode==='coop' && G.role==='host'){
    G.snapT += dt;
    if(G.snapT >= 1){ G.snapT = 0; G.epoch++; const e = G.epoch;
      G.gr.emit('snaph', {e, h:DC.packHead(S)}).catch(()=>{});
      for(let o=0;o<S.cells.length;o+=90) G.gr.emit('snapc', {e, o, c:DC.packCells(S,o,o+90)}).catch(()=>{});
      if(G.logs.length){ G.gr.emit('logm', {l:G.logs.splice(0,8)}).catch(()=>{}); G.logs.length = 0; }
      N.room.presence({host:{code:G.code, mode:'coop', site:S.siteId, n:G.peers.length, started:true}}).catch(()=>{}); }
  }
  if(G.mode==='versus'){
    if(G.presT >= 1 && S.mode==='versus'){ G.presT = 0; const d = S._d||{}; G.gr.presence({vs:{val:DC.score(S), net:Math.round(d.net||0), maxT:Math.round(d.maxT||0), fires:S.stats.fires, done:!!(S.vs&&S.vs.done), comp:d.comp?{web:Math.round(d.comp.web),storage:Math.round(d.comp.storage),ai:Math.round(d.comp.ai),crypto:Math.round(d.comp.crypto)}:{}}}).catch(()=>{}); }
    if(G.role==='host' && G.vs && now() >= G.vs.at && S.mode==='versus' && !(S.vs&&S.vs.done)){
      for(const o of G.market) o.expire -= dt;
      G.market = G.market.filter(o => o.expire > 0 && !(o.by && now() - (o.byT||0) > 4000));
      G.mktT -= dt; G.mktSend += dt;
      if(G.mktT <= 0 && G.market.length < 4){ G.mktT = 14;
        const caps = G.peers.map(p => p.presence && p.presence.vs && p.presence.vs.comp).filter(Boolean), cap = {};
        for(const k of Object.keys(DC.CTYPE)){ const v = caps.map(c => +c[k]||0).sort((a,b) => a-b); cap[k] = v.length ? v[Math.floor(v.length/2)] : 0; }
        const o = DC.genOffer(S, cap); o.expire = 90; o.by = null; G.market.push(o); sendMarket(); }
      else if(G.mktSend > 3) sendMarket();
      checkClaims();
    }
    if(S.mode==='versus' && S.vs && S.vs.done && !G.ended){ G.ended = true; G.endAt = now(); }
    if(G.ended && !G.results && now() - G.endAt > 3000){ G.results = N.opponents(); const won = G.results[0] && G.results[0].me; N.submitVersus(won); DC.ui.versusEnd(G.results); }
  }
};

// ---------- classement ----------
N.lbAvailable = () => !!(N.db && N.uid);
async function myDoc(){ const ref = N.db.doc('lbs/' + N.uid); const snap = await ref.get(); return {ref, data:snap.exists ? JSON.parse(JSON.stringify(snap.data()||{})) : {}}; }
let writing = Promise.resolve();
function queue(fn){ writing = writing.then(fn).catch(err => { console.warn(err); N.lbErr = err && err.code; }); return writing; }
N.submitWeekly = (wk, score, site, mod) => queue(async () => { if(!N.lbAvailable()) return; const {ref, data} = await myDoc(); data.weeks = data.weeks || {};
  const prev = data.weeks[wk]; if(prev && prev.score >= score) return; data.weeks[wk] = {score:Math.round(score), site, mod, at:new Date().toISOString()}; data.v = 1; await ref.set(data); });
N.submitCareer = (S) => queue(async () => { if(!N.lbAvailable() || S.mode!=='career') return; const {ref, data} = await myDoc(); const c = data.career || {};
  const earned = Math.round(S.stats.earned), best = Math.round(S.stats.bestInc);
  if((c.earned||0) >= earned && (c.prestiges||0) >= S.prestiges) return; data.career = {earned:Math.max(earned, c.earned||0), prestiges:Math.max(S.prestiges, c.prestiges||0), best:Math.max(best, c.best||0)}; data.v = 1; await ref.set(data); });
N.submitVersus = (won) => queue(async () => { if(!N.lbAvailable()) return; const {ref, data} = await myDoc(); const v = data.versus || {games:0, wins:0}; data.versus = {games:(+v.games||0)+1, wins:(+v.wins||0)+(won?1:0)}; data.v = 1; await ref.set(data); });
N.loadBoard = async function(){
  if(!N.db){ N.lb = null; return null; }
  const t = setTimeout(() => { N.lbErr = 'timeout'; ui(); }, 10000);
  try{ const snap = await N.db.collection('lbs').limit(500).get(); clearTimeout(t);
    N.lb = snap.docs.map(d => ({id:d.id, d:d.data()||{}})); N.lbErr = null; resolveNames(N.lb.map(x => x.id)); ui(); return N.lb; }
  catch(err){ clearTimeout(t); N.lbErr = (err && err.code) || 'error'; ui(); return null; }
};
N.board = function(kind, wk){
  if(!N.lb) return [];
  const rows = [];
  for(const {id, d} of N.lb){
    if(kind==='week'){ const w = d.weeks && d.weeks[wk]; if(w && isFinite(+w.score)) rows.push({id, v:+w.score}); }
    if(kind==='career'){ const c = d.career; if(c && isFinite(+c.earned)) rows.push({id, v:+c.earned, x:+c.prestiges||0}); }
    if(kind==='versus'){ const v = d.versus; if(v && isFinite(+v.wins)) rows.push({id, v:+v.wins, x:+v.games||0}); }
  }
  return rows.sort((a,b) => b.v-a.v).slice(0,20);
};
})();
