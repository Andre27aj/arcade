// Pump Empire — multijoueur temps réel (room) et classement (db)
var PE = globalThis.PE || (globalThis.PE = {});
(function(){
const N = PE.net = {room:null, user:null, db:null, uid:null, color:'#ff8a3d', status:'init', lobby:[], names:{}, G:null, lb:null, lbErr:null};
const COLORS = ['#ff8a3d','#4fd1ff','#5ee08a','#c49bff','#ffd166','#ff5a6e','#7ae0d0','#f0a0ff'];
const now = () => Date.now(), ui = () => PE.ui && PE.ui.netChanged && PE.ui.netChanged();
const safeStr = (s,n) => String(s==null?'':s).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯]/g,'').slice(0,n||60);
const num = (v,lo,hi) => { v = +v; if(!isFinite(v)) return lo; return Math.max(lo, Math.min(hi, v)); };
N.available = () => !!N.room; N.inGame = () => !!N.G;
N.myPeer = () => { const g = N.G ? N.G.gr : N.room; if(!g) return null; const me = g.peers().find(p => p.isMe && p.sameTab); return me ? me.peer : null; };
N.name = id => (id && N.names[id]) || '';
N.peerName = p => safeStr(N.name(p.by || (p.presence && typeof p.presence.uid==='string' ? p.presence.uid : null)) || (p.isMe ? 'Toi' : 'Joueur'), 40);
N.peerColor = (p,k) => (p.presence && typeof p.presence.col==='string' && /^#[0-9a-f]{6}$/i.test(p.presence.col)) ? p.presence.col : COLORS[k % COLORS.length];
async function resolveNames(ids){ if(!N.user || !N.user.profiles) return; ids = ids.filter(id => typeof id==='string' && !(id in N.names)); if(!ids.length) return; ids.forEach(id => N.names[id] = '');
  try{ const ps = await N.user.profiles(ids); for(const id of ids) N.names[id] = (ps && ps[id] && ps[id].name) || ''; ui(); }catch(_){} }

N.init = async function(){
  const c = globalThis.claude; if(!c || typeof c.use !== 'function'){ N.status = 'off'; ui(); return; }
  try{ const [room, user, db] = await Promise.all([c.use('room'), c.use('user'), c.use('db')]); N.room = room; N.user = user; N.db = db;
    if(user){ try{ N.uid = await user.id(); }catch(_){} try{ const me = await user.me(); if(me && me.color) N.color = me.color; }catch(_){} }
    N.status = room ? 'ok' : 'off';
    if(room){ room.onPeers(ch => { N.lobby = ch.peers.filter(p => !p.isMe && p.presence && p.presence.app==='pe'); resolveNames(ch.peers.map(p => p.by || (p.presence && p.presence.uid)).filter(Boolean)); ui(); }, () => { N.status = 'off'; ui(); });
      room.presence({app:'pe', uid:N.uid||null, col:N.color}).catch(()=>{}); }
  }catch(_){ N.status = 'off'; }
  if(N.uid) resolveNames([N.uid]); ui();
};

const code = () => Array.from({length:5}, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random()*31)]).join('');
N.openGames = () => N.lobby.filter(p => p.presence.host && /^[a-z0-9]{5}$/.test(String(p.presence.host.code)))
  .map(p => ({code:p.presence.host.code, mode:p.presence.host.mode==='versus'?'versus':'coop', q:PE.Q[p.presence.host.q]?p.presence.host.q:'cave', n:num(p.presence.host.n,1,16)|0, started:!!p.presence.host.started, host:N.peerName(p)}));
N.create = (mode, S) => enter(code(), 'host', mode, S);
N.join = (c, mode) => enter(c, 'client', mode);
async function enter(c, role, mode, S){
  if(!N.room) throw new Error('Multijoueur indisponible ici');
  await N.leave();
  const gr = await N.room.join('pe-' + c);
  const G = N.G = {code:c, mode, role, gr, hostPeer:null, peers:[], snapT:0, fastT:0, logs:[], synced:role==='host', noHostT:0, unsub:[], market:[], claimed:{}, vs:null, mktT:8, mktSend:0, atkCd:{}, presT:0, ended:false, results:null};
  const fromHost = m => !m.sameTab && (!G.hostPeer || m.peer===G.hostPeer);
  const on = (t,f) => G.unsub.push(gr.on(t, m => { try{ f(m); }catch(err){ console.warn(err); } }));
  on('snaph', m => { if(G.role!=='client' || G.mode!=='coop' || !fromHost(m)) return; const S = PE.main.S, d = m.data||{}; if(PE.unpackHead(S, d.h)){ PE.unpackItems(S, d.i); G.synced = true; } });
  on('snapc', m => { if(G.role!=='client' || G.mode!=='coop' || !fromHost(m)) return; const S = PE.main.S, d = m.data||{}; if(Number.isInteger(d.o)) PE.unpackClients(S, d.o, d.c, num(d.n,0,400)|0); if(d.w) PE.unpackWorkers(S, d.w); });
  on('snapd', m => { if(G.role!=='client' || G.mode!=='coop' || !fromHost(m)) return; PE.unpackDirt(PE.main.S, m.data && m.data.d); });
  on('logm', m => { if(G.role!=='client' || !fromHost(m)) return; for(const l of (m.data && Array.isArray(m.data.l) ? m.data.l.slice(0,8) : [])) PE.ui.toast(safeStr(l.m,160), ['good','bad','warn','ach','info'].includes(l.k)?l.k:'info'); });
  on('act', m => { if(G.role!=='host' || G.mode!=='coop' || m.sameTab) return; PE.doAction(PE.main.S, m.data); });
  on('vstart', m => { if(G.mode!=='versus' || m.sameTab || (G.hostPeer && m.peer!==G.hostPeer)) return; startVersus(m.data); });
  on('market', m => { if(G.mode!=='versus' || G.role==='host' || !fromHost(m)) return; G.market = sanitizeMarket(m.data && m.data.m); checkClaims(); ui(); });
  on('claim', m => { if(G.mode!=='versus' || G.role!=='host') return; const o = G.market.find(x => x.id===(m.data&&m.data.id)); if(o && !o.by){ o.by = m.peer; o.byT = now(); sendMarket(); if(m.sameTab) checkClaims(); } });
  on('atk', m => { if(G.mode!=='versus' || m.sameTab) return; const d = m.data||{}, S = PE.main.S; if(d.to===N.myPeer() && S.mode==='versus' && S.vs && !S.vs.done && PE.ATTACKS.some(a => a.id===d.k)){ PE.applyAttack(S, d.k); PE.ui.toast(`${N.peerName(G.peers.find(p => p.peer===m.peer)||{})} t’attaque !`,'bad'); } });
  G.unsub.push(gr.onPeers(ch => { G.peers = ch.peers; elect(); resolveNames(ch.peers.map(p => p.by || (p.presence && p.presence.uid)).filter(Boolean));
    if(G.role==='host' && G.mode==='versus' && G.vs && ch.joined.some(p => !p.isMe)) gr.emit('vstart', G.vs).catch(()=>{}); ui(); }));
  await gr.presence({app:'pe', uid:N.uid||null, col:N.color, role, mode, cur:null});
  if(role==='host'){ N.room.presence({host:{code:c, mode, q:S ? S.qId : 'cave', n:1, started:false}}).catch(()=>{}); if(S && mode==='coop'){ S.mode = 'coop'; PE.main.replace(S, {key:'pump-coop'}); } }
  else if(mode==='coop'){ const S2 = PE.newGame(); S2._client = true; S2.mode = 'coop'; S2.tut = 99; PE.main.replace(S2, {nosave:true}); }
  ui(); return G;
}
function elect(){ const G = N.G; if(!G) return; const hosts = G.peers.filter(p => p.presence && p.presence.role==='host').sort((a,b) => a.peer < b.peer ? -1 : 1); G.hostPeer = hosts.length ? hosts[0].peer : null;
  if(G.role==='host' && G.hostPeer && G.hostPeer!==N.myPeer()){ G.role = 'client'; if(G.mode==='coop') PE.main.S._client = true; G.gr.presence({role:'client'}).catch(()=>{}); } }
N.leave = async function(){ const G = N.G; if(!G) return; N.G = null; for(const u of G.unsub) try{ u(); }catch(_){} try{ await G.gr.leave(); }catch(_){} if(N.room) N.room.presence({host:null}).catch(()=>{}); ui(); };

// ---------- coop ----------
N.send = function(a){ const G = N.G, S = PE.main.S; if(G && G.mode==='coop' && G.role==='client'){ G.gr.emit('act', a).catch(()=>{}); return PE.doAction(S, a); } return PE.doAction(S, a); };
N.hostLogs = list => { const G = N.G; if(!G || G.role!=='host' || G.mode!=='coop' || !list.length) return; G.logs.push(...list.map(l => ({m:safeStr(l.msg,160), k:l.kind}))); };
N.cursor = function(h){ const G = N.G; if(!G) return; const v = h && h.in ? [h.x,h.y] : null; const k = v ? v.join(',') : ''; if(G.curK === k) return; G.curK = k; G.gr.presence({cur:v}).catch(()=>{}); };
N.cursors = function(){ const G = N.G; if(!G || G.mode!=='coop') return []; return G.peers.filter(p => !p.isMe && p.presence && Array.isArray(p.presence.cur)).map((p,k) => ({x:p.presence.cur[0]|0, y:p.presence.cur[1]|0, col:N.peerColor(p,k+1), name:N.peerName(p)})); };

// ---------- versus : guerre de quartier ----------
N.startVersus = function(dur, q){ const G = N.G; if(!G || G.role!=='host' || G.mode!=='versus') return;
  G.vs = {seed:(Math.random()*4294967296)>>>0, q:PE.Q[q]?q:'cave', dur:dur||600, at:now()+3500}; G.gr.emit('vstart', G.vs).catch(()=>{}); startVersus(G.vs);
  N.room.presence({host:{code:G.code, mode:'versus', q:G.vs.q, n:G.peers.length, started:true}}).catch(()=>{}); };
function startVersus(v){ const G = N.G; if(!G || !v) return; const seed = num(v.seed,0,4294967295)>>>0, q = PE.Q[v.q] ? v.q : 'cave', dur = num(v.dur,60,3600), at = num(v.at,0,9e15);
  if(G.vsKey === seed) return; G.vsKey = seed; G.vs = {seed, q, dur, at}; G.market = []; G.claimed = {}; G.ended = false; G.results = null;
  const S = PE.newScenario({mode:'versus', seed, q, start:{money:2500}}); const late = Math.max(0, (now()-at)/1000); S.vs = {dur:Math.max(60, dur-late), done:false, at};
  PE.main.replace(S, {nosave:true}); PE.ui.toast(`Guerre de quartier : ${PE.Q[q].name}, ${Math.round(dur/60)} min. La salle la plus riche gagne !`,'ach'); ui(); }
N.waiting = () => { const G = N.G; return !!(G && G.mode==='versus' && G.vs && now() < G.vs.at); };
// le marché : des clients VIP que le premier qui clique attire dans sa salle
const VIP = ['influ','power','bb','pro','calf'];
function genVip(){ const a = VIP[Math.floor(Math.random()*VIP.length)], A = PE.A[a]; return {id:Math.random().toString(36).slice(2,8), a, bonus:Math.round(150*A.pay + Math.random()*200), hype:Math.round(5+A.pay*3), expire:45, by:null}; }
function sanitizeMarket(m){ if(!Array.isArray(m)) return []; return m.slice(0,6).map(o => ({id:safeStr(o.id,12), a:PE.A[o.a]?o.a:'influ', bonus:num(o.bonus,0,1e5)|0, hype:num(o.hype,0,100)|0, expire:num(o.expire,0,120), by:typeof o.by==='string'?o.by:null})); }
function sendMarket(){ const G = N.G; G.mktSend = 0; G.gr.emit('market', {m:G.market}).catch(()=>{}); }
function checkClaims(){ const G = N.G, S = PE.main.S, me = N.myPeer(); if(!G || !S || S.mode!=='versus') return;
  for(const o of G.market){ if(o.by===me && !G.claimed[o.id]){ G.claimed[o.id] = 1; PE.vip(S, o); PE.ui.toast(`${PE.A[o.a].name} vient chez toi : +${o.bonus} € et un coup de Hype !`,'good'); } } }
N.claim = id => { const G = N.G; if(G) G.gr.emit('claim', {id}).catch(()=>{}); };
N.attack = function(peer, k){ const G = N.G, S = PE.main.S; if(!G || !S.vs || S.vs.done) return false;
  if((G.atkCd[k]||0) > now()){ PE.ui.toast('Sabotage en recharge','warn'); return false; }
  const c = PE.attackCost(S,k); if(S.money < c){ PE.ui.toast(`Il faut ${PE.fmt(c)} €`,'bad'); return false; }
  S.money -= c; G.atkCd[k] = now() + 25000; G.gr.emit('atk', {to:peer, k}).catch(()=>{}); PE.ui.toast('Sabotage envoyé !','good'); PE.audio.play('alarm'); return true; };
N.opponents = function(){ const G = N.G; if(!G) return []; return G.peers.map((p,k) => { const v = (p.presence && p.presence.vs) || {}; return {peer:p.peer, me:p.isMe && p.sameTab, name:N.peerName(p), col:N.peerColor(p,k),
  val:num(v.val,-1e15,1e15), pm:num(v.pm,-1e12,1e12), hype:num(v.hype,0,1e5)|0, cl:num(v.cl,0,1e4)|0, done:!!v.done}; }).sort((a,b) => b.val-a.val); };

N.tick = function(dt){
  const G = N.G; if(!G) return; const S = PE.main.S;
  if(G.role==='client' && !G.hostPeer && G.peers.length){ G.noHostT += dt; const mine = N.myPeer(), others = G.peers.map(p => p.peer).sort();
    if(G.noHostT > 5 && others[0]===mine){ G.role = 'host'; S._client = false; S.clients = []; for(const it of S.items){ it.user = 0; it.q = []; it.squat = 0; } PE.touch(S); G.gr.presence({role:'host'}).catch(()=>{}); PE.ui.toast('L’hôte est parti : tu reprends la salle','warn'); G.noHostT = 0; } } else G.noHostT = 0;
  G.presT += dt;
  if(G.mode==='coop' && G.role==='host'){
    G.fastT += dt; G.snapT += dt;
    if(G.fastT >= .25){ G.fastT = 0; const n = S.clients.length; for(let o=0;o<Math.max(1,n);o+=40) G.gr.emit('snapc', {o, n, c:PE.packClients(S,o,o+40), w:o===0?PE.packWorkers(S):null}).catch(()=>{}); }
    if(G.snapT >= 1){ G.snapT = 0; G.gr.emit('snaph', {h:PE.packHead(S), i:PE.packItems(S)}).catch(()=>{}); G.gr.emit('snapd', {d:PE.packDirt(S)}).catch(()=>{});
      if(G.logs.length){ G.gr.emit('logm', {l:G.logs.splice(0,8)}).catch(()=>{}); G.logs.length = 0; }
      N.room.presence({host:{code:G.code, mode:'coop', q:S.qId, n:G.peers.length, started:true}}).catch(()=>{}); }
  }
  if(G.mode==='versus'){
    if(G.presT >= 1 && S.mode==='versus'){ G.presT = 0; const d = S._d||{}; G.gr.presence({vs:{val:PE.score(S), pm:Math.round(d.perMin||0), hype:Math.round(d.hype||0), cl:S.clients.length, done:!!(S.vs&&S.vs.done)}}).catch(()=>{}); }
    if(G.role==='host' && G.vs && now() >= G.vs.at && S.mode==='versus' && !(S.vs&&S.vs.done)){
      for(const o of G.market) o.expire -= dt; G.market = G.market.filter(o => o.expire > 0 && !(o.by && now()-(o.byT||0) > 4000));
      G.mktT -= dt; G.mktSend += dt; if(G.mktT <= 0 && G.market.length < 3){ G.mktT = 20; G.market.push(genVip()); sendMarket(); } else if(G.mktSend > 3) sendMarket();
      checkClaims(); }
    if(S.mode==='versus' && S.vs && S.vs.done && !G.ended){ G.ended = true; G.endAt = now(); }
    if(G.ended && !G.results && now()-G.endAt > 3000){ G.results = N.opponents(); const won = G.results[0] && G.results[0].me; N.submitVersus(won); PE.ui.versusEnd(G.results); }
  }
};

// ---------- classement ----------
N.lbAvailable = () => !!(N.db && N.uid);
async function myDoc(){ const ref = N.db.doc('lbp/' + N.uid); const snap = await ref.get(); return {ref, data:snap.exists ? JSON.parse(JSON.stringify(snap.data()||{})) : {}}; }
let writing = Promise.resolve(); const queue = fn => (writing = writing.then(fn).catch(err => { console.warn(err); N.lbErr = err && err.code; }));
N.submitWeekly = (wk, score, q, mod) => queue(async () => { if(!N.lbAvailable()) return; const {ref, data} = await myDoc(); data.weeks = data.weeks || {}; const prev = data.weeks[wk];
  if(prev && prev.score >= score) return; data.weeks[wk] = {score:Math.round(score), q, mod, at:new Date().toISOString()}; await ref.set(data); });
N.submitCareer = S => queue(async () => { if(!N.lbAvailable() || S.mode!=='career') return; const {ref, data} = await myDoc(); const c = data.career || {}; const earned = Math.round(S.stats.earned);
  if((c.earned||0) >= earned && (c.prestiges||0) >= S.prestiges) return; data.career = {earned:Math.max(earned, c.earned||0), prestiges:Math.max(S.prestiges, c.prestiges||0), served:Math.max(S.stats.served, c.served||0)}; await ref.set(data); });
N.submitVersus = won => queue(async () => { if(!N.lbAvailable()) return; const {ref, data} = await myDoc(); const v = data.versus || {games:0, wins:0}; data.versus = {games:(+v.games||0)+1, wins:(+v.wins||0)+(won?1:0)}; await ref.set(data); });
N.loadBoard = async function(){ if(!N.db){ N.lb = null; return null; } const t = setTimeout(() => { N.lbErr = 'timeout'; ui(); }, 10000);
  try{ const snap = await N.db.collection('lbp').limit(500).get(); clearTimeout(t); N.lb = snap.docs.map(d => ({id:d.id, d:d.data()||{}})); N.lbErr = null; resolveNames(N.lb.map(x => x.id)); ui(); return N.lb; }
  catch(err){ clearTimeout(t); N.lbErr = (err && err.code) || 'error'; ui(); return null; } };
N.board = function(kind, wk){ if(!N.lb) return []; const rows = [];
  for(const {id, d} of N.lb){
    if(kind==='week'){ const w = d.weeks && d.weeks[wk]; if(w && isFinite(+w.score)) rows.push({id, v:+w.score}); }
    if(kind==='career'){ const c = d.career; if(c && isFinite(+c.earned)) rows.push({id, v:+c.earned, x:+c.prestiges||0}); }
    if(kind==='versus'){ const v = d.versus; if(v && isFinite(+v.wins)) rows.push({id, v:+v.wins, x:+v.games||0}); } }
  return rows.sort((a,b) => b.v-a.v).slice(0,20); };
})();
