// Faux window.claude pour tester le multi entre deux onglets (BroadcastChannel, même origine)
(function(){
  const ch = new BroadcastChannel('mock-claude');
  const PEER = 'p' + Math.random().toString(36).slice(2,8);
  const UID = localStorage.getItem('mock-uid-' + PEER) || ('u' + Math.random().toString(36).slice(2,8));
  const rooms = {}; // name -> {pres:{peer:{presence,by,updatedAt}}, on:{topic:[fn]}, peersCb:[]}
  function R(name){ return rooms[name] || (rooms[name] = {pres:{}, on:{}, peersCb:[], joined:false}); }
  function snapshot(r){ return Object.entries(r.pres).map(([peer,v]) => Object.freeze({peer, by:v.by, isMe:peer===PEER, sameTab:peer===PEER, kind:'viewer', guest:false, presence:Object.freeze({...v.presence}), updatedAt:v.updatedAt})); }
  function fire(r, joined, left){ const peers = snapshot(r); setTimeout(() => r.peersCb.forEach(f => f({peers, joined:joined||[], left:left||[], updated:[]})), 0); }
  ch.onmessage = e => { const m = e.data, r = rooms[m.room]; if(!r || !r.joined) return;
    if(m.t==='emit'){ (r.on[m.topic]||[]).forEach(f => f({topic:m.topic, data:m.data, peer:m.peer, by:m.by, isMe:false, sameTab:false, kind:'viewer', guest:false})); }
    if(m.t==='pres'){ const isNew = !r.pres[m.peer]; r.pres[m.peer] = {presence:m.presence, by:m.by, updatedAt:Date.now()}; fire(r, isNew ? snapshot(r).filter(p => p.peer===m.peer) : []); if(m.hello) send(m.room, {t:'pres', presence:r.pres[PEER].presence}); }
    if(m.t==='bye'){ const p = snapshot(r).filter(x => x.peer===m.peer); delete r.pres[m.peer]; fire(r, [], p); } };
  function send(room, o){ ch.postMessage(Object.assign({room, peer:PEER, by:UID}, o)); }
  function api(name){ const r = R(name); r.joined = true; if(!r.pres[PEER]) r.pres[PEER] = {presence:{}, by:UID, updatedAt:Date.now()};
    send(name, {t:'pres', presence:r.pres[PEER].presence, hello:true}); fire(r, snapshot(r));
    return { name,
      emit(topic, data){ if(JSON.stringify(data||null).length > 4096) return Promise.reject({code:'invalid_argument', message:'over 4 KiB: '+JSON.stringify(data).length}); send(name, {t:'emit', topic, data});
        setTimeout(() => (r.on[topic]||[]).forEach(f => f({topic, data, peer:PEER, by:UID, isMe:true, sameTab:true, kind:'viewer', guest:false})), 0); return Promise.resolve(); },
      on(topic, fn){ (r.on[topic] = r.on[topic] || []).push(fn); return () => { r.on[topic] = r.on[topic].filter(f => f!==fn); }; },
      presence(patch){ const cur = Object.assign({}, r.pres[PEER].presence); for(const k in patch){ if(patch[k]===null) delete cur[k]; else cur[k] = patch[k]; }
        if(JSON.stringify(cur).length > 4096) return Promise.reject({code:'invalid_argument'}); r.pres[PEER] = {presence:cur, by:UID, updatedAt:Date.now()}; send(name, {t:'pres', presence:cur}); fire(r); return Promise.resolve(); },
      peers(){ return snapshot(r); },
      onPeers(fn){ r.peersCb.push(fn); setTimeout(() => fn({peers:snapshot(r), joined:snapshot(r), left:[], updated:[]}), 0); return () => { r.peersCb = r.peersCb.filter(f => f!==fn); }; },
      connected(){ return true; }, onConnection(fn){ setTimeout(() => fn(true), 0); return () => {}; },
      leave(){ send(name, {t:'bye'}); r.joined = false; delete rooms[name]; return Promise.resolve(); },
    }; }
  const lobby = api('__lobby');
  const room = Object.assign({}, lobby, { join(name){ return Promise.resolve(api(name)); } });
  addEventListener('pagehide', () => { for(const n in rooms) send(n, {t:'bye'}); });
  const user = { id(){ return Promise.resolve(UID); }, me(){ return Promise.resolve({id:UID, color:'#' + UID.slice(1,7).replace(/[^0-9a-f]/g,'a').padEnd(6,'a')}); },
    profiles(ids){ const o = {}; ids.forEach(id => o[id] = {name:'Joueur ' + id.slice(1,4)}); return Promise.resolve(o); }, isOwner(){ return Promise.resolve(true); }, canEdit(){ return Promise.resolve(true); } };
  const mk = path => ({ id:path.split('/').pop(), path,
    get(){ const v = localStorage.getItem('mockdb:' + path); return Promise.resolve({id:path.split('/').pop(), exists:!!v, data:() => v ? JSON.parse(v) : undefined, metadata:{}}); },
    set(d){ localStorage.setItem('mockdb:' + path, JSON.stringify(d)); return Promise.resolve(); } });
  const db = { doc:mk, collection(path){ const q = { limit(){ return q; }, get(){ const docs = []; for(let i=0;i<localStorage.length;i++){ const k = localStorage.key(i); if(k.startsWith('mockdb:' + path + '/') && k.split('/').length===path.split('/').length+1){ const v = JSON.parse(localStorage.getItem(k)); docs.push({id:k.split('/').pop(), exists:true, data:() => v, metadata:{}}); } } return Promise.resolve({docs, size:docs.length, empty:!docs.length}); } }; return q; } };
  window.claude = { use(name){ return new Promise(res => setTimeout(() => res(name==='room' ? room : name==='user' ? user : name==='db' ? db : null), 50)); } };
  window.__mock = {PEER, UID};
})();
