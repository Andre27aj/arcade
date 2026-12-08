// Pump Empire — interface (DOM + entrées)
var PE = globalThis.PE || (globalThis.PE = {});
(function(){
const $ = id => document.getElementById(id), I = PE.I, F = PE.fmt, N = () => PE.net;
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const V = PE.V = {t:0, hover:null, selI:0, selC:0, tool:null, build:null, moving:0, parts:[], cat:'mach', tab:'gym', speed:1, journal:[], painting:false, resetArm:0, menu:true, halt:false, cursors:[], banner:'', ended:{}, lbTab:'week', bubbles:true, dirtMap:false};
let S = null;
const PROG = 'pump-campaign', prog = () => { try{ return JSON.parse(localStorage.getItem(PROG)||'{}'); }catch(_){ return {}; } }, setProg = p => { try{ localStorage.setItem(PROG, JSON.stringify(p)); }catch(_){} };
PE.ui = {bind(s){ S = s; V.selI = 0; V.selC = 0; V.moving = 0; V.ended = {}; V.halt = false; buildBar(); renderPanes(true); }, frame, update, toast, openModal, closeModal, offlineModal, title, versusEnd, netChanged};

function toast(msg,kind){ const el = document.createElement('div'); el.className = 'toast '+(kind||''); el.textContent = msg; const box = $('toasts'); box.prepend(el); while(box.children.length > 4) box.lastChild.remove(); setTimeout(() => el.remove(), kind==='ach' ? 6000 : 4200); }
function drain(){
  if(S._log && S._log.length){ const list = S._log.splice(0); N().hostLogs(list); for(const l of list){ if(l.kind!=='info' || /technicien/i.test(l.msg)) toast(l.msg, l.kind); V.journal.unshift(l); } V.journal.length = Math.min(V.journal.length, 60); }
  if(S._fx && S._fx.length){ for(const f of S._fx.splice(0)){ PE.audio.play(f.name); if(f.name==='cash') V.parts.push({txt:'+€', x:$('cv').clientWidth/2, y:70, t:1.2, max:1.2, col:'#ffd166', size:24}); if(f.name==='pr') V.parts.push({txt:'PR !', x:$('cv').clientWidth/2, y:110, t:1.2, max:1.2, col:'#ff6a2a', size:30}); } }
}
function act(a){ const r = N().send(a); PE.audio.init(); refreshBar(); renderPanes(true); return r; }

// ---------- barre de construction ----------
function buildBar(){
  $('cats').innerHTML = PE.CATS.map(c => `<button data-cat="${c.id}" class="${c.id===V.cat?'on':''}">${c.name}</button>`).join('');
  const list = PE.ITEMS.filter(x => x.cat===V.cat);
  $('items').innerHTML = list.map((x,k) => `<button class="item" data-b="${x.id}" title="${esc(x.name)} — ${esc(x.desc)}"><canvas width="88" height="80"></canvas><span class="n">${k<9?k+1+'. ':''}${esc(x.name)}</span><span class="c num"></span></button>`).join('');
  $('items').querySelectorAll('.item').forEach(el => { const def = I[el.dataset.b], cx = el.querySelector('canvas').getContext('2d'), s = Math.min(88/def.size[0], 80/def.size[1]);
    PE.drawItem(cx, def.id, (88-s*def.size[0])/2, (80-s*def.size[1])/2, s*def.size[0], s*def.size[1], 1, {}); });
  refreshBar();
}
function refreshBar(){
  if(!S) return;
  $('items').querySelectorAll('.item').forEach(el => { const id = el.dataset.b, def = I[id], ok = PE.unlocked(S,id), c = PE.costOf(S,id), forb = (S.rules.forbid||[]).includes(id), full = !!def.max && PE.count(S,id) >= def.max;
    el.classList.toggle('lock', !ok || full); el.classList.toggle('on', !!(V.build===id && V.tool==='build'));
    const e = el.querySelector('.c'); e.textContent = forb ? '⛔ interdit' : full ? 'déjà posé' : ok ? F(c)+' €' : `🔒 Hype ${def.unlock}`; e.style.color = ok && S.money < c ? '#a59fb2' : ''; });
  $('tSell').classList.toggle('on', V.tool==='sell'); $('tMove').classList.toggle('on', !!V.moving);
  const Q = PE.Qd(S), ec = PE.expandCost(S);
  $('tExpX').textContent = S.w>=Q.max[0] ? 'Largeur max' : `Agrandir → ${F(ec)} €`; $('tExpX').disabled = S.w>=Q.max[0] || S.money<ec;
  $('tExpY').textContent = S.h>=Q.max[1] ? 'Hauteur max' : `Agrandir ↑ ${F(ec)} €`; $('tExpY').disabled = S.h>=Q.max[1] || S.money<ec;
}
$('cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if(!b) return; V.cat = b.dataset.cat; buildBar(); PE.audio.play('click'); });
$('items').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if(b) selectBuild(b.dataset.b); });
function selectBuild(id){ const def = I[id];
  if((S.rules.forbid||[]).includes(id)){ toast('Interdit dans ce mode','warn'); return; }
  if(!PE.unlocked(S,id)){ toast(`Il faut ${def.unlock} de Hype pour débloquer « ${def.name} »`,'warn'); return; }
  if(def.max && PE.count(S,id) >= def.max){ toast(`Un seul « ${def.name} » par salle`,'warn'); return; }
  if(V.tool==='build' && V.build===id){ V.tool = null; V.build = null; } else { V.tool = 'build'; V.build = id; V.moving = 0; } PE.audio.play('click'); refreshBar(); }
$('tSell').onclick = () => { V.tool = V.tool==='sell' ? null : 'sell'; V.build = null; refreshBar(); };
$('tMove').onclick = () => { if(V.moving){ V.moving = 0; refreshBar(); return; } if(V.selI){ V.moving = V.selI; V.tool = null; V.build = null; refreshBar(); } else toast('Sélectionne un équipement, puis Déplacer (ou M)','warn'); };
$('tExpX').onclick = () => act({a:'expand', d:'x'});
$('tExpY').onclick = () => act({a:'expand', d:'y'});
$('pMinus').onclick = () => act({a:'price', p:S.price - (S.price>20?5:1)});
$('pPlus').onclick = () => act({a:'price', p:S.price + (S.price>=20?5:1)});

// ---------- canvas ----------
const cv = $('cv'), tip = $('tip');
function cellOf(e){ const r = cv.getBoundingClientRect(); return {px:e.clientX-r.left, py:e.clientY-r.top, ...PE.R.at(S, e.clientX-r.left, e.clientY-r.top)}; }
function click(h, paint){
  if(!h.in) return; const uid = PE.itemAt(S,h.x,h.y), it = uid >= 0 ? PE.find(S,uid) : null;
  if(V.moving && !paint){ if(act({a:'move', uid:V.moving, x:h.x, y:h.y})){ V.selI = V.moving; V.moving = 0; } else toast('Impossible de le poser ici','bad'); refreshBar(); return; }
  if(V.tool==='sell'){ if(it){ const n = I[it.id].name; act({a:'sell', uid:it.uid}); toast(`${n} revendu`,'info'); } return; }
  if(V.tool==='build' && V.build){ if(!it){ if(!act({a:'place', id:V.build, x:h.x, y:h.y}) && !paint) { if(PE.wouldBlock(S,V.build,h.x,h.y)) toast('Ça bloquerait l’accès à un équipement (ou à l’entrée)','warn'); } } else if(!paint){ V.selI = it.uid; V.selC = 0; } return; }
  if(paint) return;
  if(it && it.squat){ act({a:'eject', uid:it.uid}); return; }
  if(it && it.broken){ act({a:'repair', uid:it.uid}); return; }
  V.selI = it ? (V.selI===it.uid ? 0 : it.uid) : 0; V.selC = 0; PE.audio.play('click'); refreshBar();
}
cv.addEventListener('pointerdown', e => { PE.audio.init(); PE.audio.music.start(); const h = cellOf(e);
  if(e.button===2){ const uid = h.in ? PE.itemAt(S,h.x,h.y) : -1; if(uid >= 0){ const n = I[PE.find(S,uid).id].name; act({a:'sell', uid}); toast(`${n} revendu`,'info'); } return; }
  const cl = PE.R.clientAt(S, h.px, h.py); if(cl && !V.tool && !V.moving){ V.selC = cl.id; V.selI = 0; renderPanes(true); return; }
  click(h,false); V.painting = V.tool==='build' || V.tool==='sell'; V.last = h.x+','+h.y; try{ cv.setPointerCapture(e.pointerId); }catch(_){} });
cv.addEventListener('pointermove', e => { const h = cellOf(e); V.hover = h; N().cursor(h); const k = h.x+','+h.y; if(V.painting && h.in && k!==V.last){ click(h,true); V.last = k; }
  const r = cv.getBoundingClientRect(); const s = tipFor(h); if(s){ tip.style.display = 'block'; tip.style.left = Math.min(r.width-260, h.px+16)+'px'; tip.style.top = (h.py+14)+'px'; tip.innerHTML = s; } else tip.style.display = 'none'; });
cv.addEventListener('pointerup', () => { V.painting = false; });
cv.addEventListener('pointerleave', () => { V.hover = null; tip.style.display = 'none'; N().cursor(null); });
cv.addEventListener('contextmenu', e => e.preventDefault());
function tipFor(h){
  const cl = PE.R.clientAt(S, h.px, h.py); if(cl){ const A = PE.A[cl.a]; return `<b>${esc(A.name)}</b> · ${Math.round(cl.sat)} %<br>${esc(cl.think||'')}`; }
  if(!h.in) return ''; const uid = PE.itemAt(S,h.x,h.y), it = uid >= 0 ? PE.find(S,uid) : null;
  if(it){ const d = I[it.id]; return `<b>${esc(d.name)}</b> niv. ${it.lvl}${it.broken?`<br><span class="ko">En panne : clic pour réparer (${F(PE.repairCost(it))} €)</span>`:it.squat?'<br><span class="wa">Squatteur ! Clic pour l’éjecter</span>':''}${it.q.length?`<br>${it.q.length} en attente`:''}`; }
  if(V.tool==='build' && V.build) return `Poser <b>${esc(I[V.build].name)}</b> · ${F(PE.costOf(S,V.build))} €`;
  return '';
}

// ---------- clavier ----------
document.addEventListener('keydown', e => {
  if(e.target.closest('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return;
  if(!$('title').hidden) return;
  const k = e.key.toLowerCase(), n = /^Digit(\d)$/.exec(e.code);
  if($('modal').classList.contains('on')){ if(e.key==='Escape' && !V.halt) closeModal(); return; }
  if(n){ const list = PE.ITEMS.filter(x => x.cat===V.cat), x = list[+n[1]-1]; if(x){ selectBuild(x.id); e.preventDefault(); } return; }
  if(k==='b') return $('bBub').click(); if(k==='d') return $('bDirt').click(); if(k==='m') return $('tMove').click();
  if(k==='u' && V.selI){ if(e.shiftKey){ const it = PE.find(S,V.selI); if(it) return act({a:'upAll', id:it.id}); } return act({a:'upgrade', uid:V.selI}); }
  if(k==='u' && e.shiftKey) return act({a:'upAll', id:''});
  if(e.key==='-' ) return $('pMinus').click(); if(e.key==='+' || e.key==='=') return $('pPlus').click();
  if(k==='escape'){ if(V.moving||V.tool||V.selI||V.selC){ V.moving = 0; V.tool = null; V.build = null; V.selI = 0; V.selC = 0; refreshBar(); } else menuModal(); return; }
  if((k==='p' || e.code==='Space') && !N().inGame()){ setSpeed(V.speed ? 0 : 1); e.preventDefault(); return; }
  if((e.key==='Delete' || e.key==='Backspace') && V.selI){ act({a:'sell', uid:V.selI}); V.selI = 0; return; }
  if(k==='tab'){ e.preventDefault(); const i = PE.CATS.findIndex(c => c.id===V.cat); V.cat = PE.CATS[(i+1)%PE.CATS.length].id; buildBar(); }
});
$('bBub').onclick = () => { V.bubbles = !V.bubbles; $('bBub').style.opacity = V.bubbles ? 1 : .45; };
$('bDirt').onclick = () => { V.dirtMap = !V.dirtMap; $('bDirt').classList.toggle('hot', V.dirtMap); };
$('bSound').onclick = () => { PE.audio.init(); const on = PE.audio.toggle(); $('bSound').style.opacity = on ? 1 : .45; };
$('bSound').style.opacity = PE.audio.on ? 1 : .45;
$('bMusic').onclick = () => { PE.audio.music.start(); const on = PE.audio.music.toggle(); $('bMusic').style.opacity = on ? 1 : .45; };
$('bMusic').style.opacity = PE.audio.music.on ? 1 : .45;
document.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => setSpeed(+b.dataset.sp));
function setSpeed(s){ if(N().inGame()) s = 1; V.speed = s; document.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp===s)); }
$('tutoX').onclick = () => { S.tutSkip = true; };

// ---------- onglets & actions ----------
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if(!b) return; V.tab = b.dataset.tab;
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x===b)); document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id==='p-'+V.tab)); renderPanes(true); });
for(const id of ['insp','p-gym','p-staff','p-clients','p-know','p-quarter','p-stats','mbox','tbox','mhud']) $(id).addEventListener('click', e => { const b = e.target.closest('[data-act]'); if(!b || b.disabled) return; PE.audio.init(); doAct(b.dataset.act, b.dataset.arg, b); });
document.addEventListener('input', e => { if(e.target.id==='priceR'){ act({a:'price', p:+e.target.value}); } });
$('modal').addEventListener('click', e => { if(e.target.id==='modal' && !V.halt) closeModal(); });
$('bMenu').onclick = () => menuModal();
function doAct(a, arg, el){
  const r = {
    upAll:() => act({a:'upAll', id:arg||''}), repairAll:() => act({a:'repairAll'}),
    hire:() => act({a:'hire', id:arg}), unhire:() => act({a:'unhire', id:arg}), sell:() => { act({a:'sell', uid:+arg}); V.selI = 0; }, up:() => act({a:'upgrade', uid:+arg}),
    repair:() => act({a:'repair', uid:+arg}), eject:() => act({a:'eject', uid:+arg}), move:() => { V.moving = +arg; V.tool = null; refreshBar(); },
    quarters:() => quartersModal(), prestige:() => { if(PE.prestige(S,arg)){ closeModal(); V.selI = 0; buildBar(); N().submitCareer(S); } },
    close:() => closeModal(), toTitle:() => { closeModal(); title(); },
    export:() => { const t = $('saveTxt'); t.value = btoa(unescape(encodeURIComponent(PE.serialize(S)))); t.select(); try{ navigator.clipboard.writeText(t.value).then(() => toast('Sauvegarde copiée','good'), () => {}); }catch(_){} },
    import:() => { try{ const s = PE.deserialize(decodeURIComponent(escape(atob($('saveTxt').value.trim())))); s.mode = 'career'; PE.main.replace(s); closeModal(); toast('Sauvegarde chargée','good'); }catch(err){ toast('Import impossible : '+err.message,'bad'); } },
    reset:() => { if(Date.now()-V.resetArm < 3000){ PE.main.replace(PE.newGame()); closeModal(); startPlay(); } else { V.resetArm = Date.now(); el.textContent = 'Clique encore pour confirmer'; } },
    tContinue:() => { PE.main.load('career'); startPlay(true); },
    tNew:() => { if(PE.main.hasSave('career') && Date.now()-V.resetArm > 3000){ V.resetArm = Date.now(); el.querySelector('span').textContent = 'Ta carrière actuelle sera effacée. Clique encore pour confirmer.'; return; } PE.main.replace(PE.newGame()); startPlay(); },
    tCampaign:() => campaignModal(), tWeekly:() => weeklyModal(), tMulti:() => multiModal(), tBoard:() => boardModal(),
    mission:() => { const M = PE.MISSIONS.find(x => x.id===arg); PE.main.replace(PE.newMission(arg), {nosave:true}); closeModal(); startPlay(); openModal(`<h2>${esc(M.name)}</h2><p class="sub">${esc(M.boss)}</p><p style="font-size:16px">« ${esc(M.brief)} »</p>${goalList(M)}<button class="hot" data-act="close" style="width:100%;margin-top:12px">C’est parti</button>`, true); },
    weekly:() => { PE.main.replace(PE.newWeekly(PE.weekId(new Date())), {nosave:true}); closeModal(); startPlay(); },
    nextMission:() => { const i = PE.MISSIONS.findIndex(x => x.id===arg), M = PE.MISSIONS[i+1]; if(M) doAct('mission', M.id); else { closeModal(); title(); } },
    retry:() => doAct(S.mode==='weekly' ? 'weekly' : 'mission', arg),
    mCoopNew:async () => { try{ const s = PE.newGame(); s.money = 1500; await N().create('coop', s); closeModal(); startPlay(); }catch(err){ toast(err.message,'bad'); } },
    mCoopResume:async () => { try{ await N().create('coop', PE.main.peek('coop') || PE.newGame()); closeModal(); startPlay(); }catch(err){ toast(err.message,'bad'); } },
    mVersusNew:async () => { try{ await N().create('versus'); PE.main.replace(PE.newGame(), {nosave:true}); multiModal(); startPlay(); }catch(err){ toast(err.message,'bad'); } },
    mJoin:async () => { const [c, mode] = String(arg).split(':'); try{ await N().join(c, mode==='versus'?'versus':'coop'); if(mode==='versus'){ PE.main.replace(PE.newGame(), {nosave:true}); multiModal(); } else closeModal(); startPlay(); }catch(err){ toast(err.message,'bad'); } },
    mStart:() => { N().startVersus(+($('vsDur')||{}).value || 600, ($('vsQ')||{}).value || 'cave'); closeModal(); },
    mLeave:async () => { await N().leave(); closeModal(); PE.main.load('career'); title(); },
    claim:() => N().claim(arg), atk:() => { const [peer, k] = String(arg).split('|'); N().attack(peer, k); },
    lb:() => { V.lbTab = arg; boardModal(true); },
    learn:() => act({a:'learn', id:arg}), her:() => { act({a:'her', id:arg}); herModal(); }, herModal:() => herModal(),
    ctReroll:() => act({a:'ctReroll', k:+arg}), invest:() => act({a:'invest', i:+arg}), unprot:() => act({a:'unprot', i:+arg}),
    compete:() => { const [i, c] = String(arg).split('|'); act({a:'compete', i:+i, c}); },
  }[a]; if(r){ r(); renderPanes(true); refreshBar(); }
}

// ---------- panneaux ----------
let lastPane = 0;
// Met à jour un bloc sans le reconstruire : seuls les nœuds qui changent sont touchés (pas de clignotement, le survol reste).
function put(el, html){ if(!el || el._h === html) return; el._h = html; const t = document.createElement('template'); t.innerHTML = html; sync(el, t.content); }
function sync(a, b){
  const an = [...a.childNodes], bn = [...b.childNodes];
  for(let i = 0; i < bn.length; i++){ const x = an[i], y = bn[i];
    if(!x){ a.appendChild(y.cloneNode(true)); continue; }
    if(x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.tagName==='CANVAS')){ if(x.tagName==='CANVAS' && y.tagName==='CANVAS') continue; a.replaceChild(y.cloneNode(true), x); continue; }
    if(x.nodeType === 3 || x.nodeType === 8){ if(x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    for(const at of [...x.attributes]) if(!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for(const at of [...y.attributes]) if(x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    if(x.tagName === 'INPUT'){ if(document.activeElement !== x && x.value !== y.getAttribute('value') && y.hasAttribute('value')) x.value = y.getAttribute('value'); continue; }
    sync(x, y); }
  for(let i = an.length - 1; i >= bn.length; i--) a.removeChild(an[i]);
}
function renderPanes(force){ if(!S) return; const t = performance.now(); if(!force && t-lastPane < 300) return; lastPane = t; inspector(); ({gym, staff, clients, know, quarter, stats})[V.tab](); }
const kv = rows => `<div class="kv">${rows.map(([k,v]) => `<span>${k}</span><span class="num">${v}</span>`).join('')}</div>`;
const bar = (f,col) => `<div class="bar"><i style="width:${Math.max(0,Math.min(100,f*100))}%;background:${col}"></i></div>`;
function inspector(){
  const el = $('insp');
  if(V.selC){ const c = S.clients.find(x => x.id===V.selC); if(!c){ V.selC = 0; } else { const A = PE.A[c.a];
    put(el, `<h3 style="color:${A.col}">${esc(A.name)}</h3><p>« ${esc(c.think || A.think[c.id % A.think.length])} »</p>
      <div class="prog">${(c.prog||[]).map((m,k) => `<span class="${k<c.step?'done':k===c.step?'cur':''}">${PE.MUSCLES[m]||m}</span>`).join('')}</div>
      ${kv([['Satisfaction',Math.round(c.sat)+' %'],['Paie',`×${A.pay}`],['État',{in:'arrive',desk:'à l’accueil',locker:'se change',seek:'cherche une machine',go:'va à une machine',wait:'attend',train:'s’entraîne',shower:'douche',bar:'au bar',sauna:'au sauna',shop:'à la boutique',pbox:'séance privée',out:'s’en va',exit:'s’en va'}[c.st]||c.st]])}
      ${bar(c.sat/100, c.sat>=70?'#5ee08a':c.sat<35?'#ff5a6e':'#ffb020')}${c.patMax?`<div class="meta" style="color:var(--mute);font-size:12px">Patience</div>${bar(c.pat/c.patMax,'#4fd1ff')}`:''}`); return; } }
  const it = V.selI ? PE.find(S,V.selI) : null;
  if(it){ const d = I[it.id], uc = PE.upCost(it), L = PE.layout(S);
    const rows = [['Niveau',`${it.lvl} / 3`],['Hype apportée',(d.hype*PE.lvMul(it)).toFixed(1)]];
    if(d.cat==='mach') rows.push(['Muscles',d.mus.map(m => PE.MUSCLES[m]).join(', ')],['Confort',(d.comfort*PE.lvMul(it)).toFixed(1)],['Usure',`<span class="${it.wear>75?'wa':''}">${Math.round(it.wear)} %</span>`],['File d’attente',it.q.length],['Utilisée',it.user?'oui':'non']);
    put(el, `<h3>${esc(d.name)}</h3><p>${esc(d.desc)}</p>${kv(rows)}${L.spots[it.uid]<0?'<p class="ko">Inaccessible : libère une case autour.</p>':''}<div class="row">
      ${it.squat?`<button class="hot" data-act="eject" data-arg="${it.uid}">Éjecter le squatteur</button>`:''}
      ${it.broken?`<button class="hot" data-act="repair" data-arg="${it.uid}">Réparer ${F(PE.repairCost(it))} €</button>`:it.wear>=40?`<button data-act="repair" data-arg="${it.uid}">Entretenir ${F(PE.repairCost(it))} €</button>`:''}
      ${uc!==Infinity?`<button data-act="up" data-arg="${it.uid}" ${S.money<uc?'disabled':''}>Niv. ${it.lvl+1} : ${F(uc)} €</button>`:''}
      <button data-act="move" data-arg="${it.uid}">Déplacer</button><button data-act="sell" data-arg="${it.uid}">Vendre ${F(Math.round(it.paid*.5))} €</button></div>
      ${(() => { const same = S.items.filter(x => x.id===it.id && x.lvl<3).length, c = PE.upAllCost(S,it.id); return same>1 ? `<div class="row" style="margin-top:6px"><button data-act="upAll" data-arg="${it.id}" ${S.money<uc?'disabled':''} title="Maj+U">Améliorer tous les « ${esc(d.name)} » (${same}) · max ${F(c)} €</button></div>` : ''; })()}`); return; }
  V.selI = 0;
  put(el, `<h3>${esc(PE.Qd(S).name)}</h3><p>Clique un équipement ou un client pour l’inspecter. Les clients entrent par la porte en bas à gauche.</p><p style="margin:0">1-9 construire · Tab catégorie · U améliorer (Maj+U : en masse) · M déplacer · clic droit vendre · − / + prix · D saleté · B bulles</p>`);
}
function ctCards(){
  if(S.mode==='versus') return '';
  if(!S.ct.length) return `<div class="sec">Contrats</div><p style="color:var(--mute);font-size:12px;margin:0">${S.items.some(it => I[it.id].desk) ? 'Un nouveau contrat arrive bientôt…' : 'Pose l’accueil pour recevoir des contrats.'}</p>`;
  return `<div class="sec">Contrats (${S.ct.length}/${PE.ctSlots(S)})</div>` + S.ct.map((c,k) => { const pr = Math.max(0, Math.min(1, PE.ctProg(S,c))), rc = PE.ctRerollCost(c);
    return `<div class="card ct"><div><b>${esc(PE.ctText(c))}</b><div class="meta">${esc(c.brand)} · reste ${PE.fmtTime(c.t)}</div></div><div style="text-align:right"><span class="num" style="color:var(--gold)">+${F(c.rew)} €</span>${c.laurel?' <span title="Contrat en or : +1 laurier">🏅</span>':''}<br><button data-act="ctReroll" data-arg="${k}" ${S.money<rc?'disabled':''} style="min-height:24px;font-size:11px;padding:0 6px" title="Remplacer ce contrat">Changer · ${F(rc)} €</button></div>${bar(pr, c.t < 30 ? '#ffb020' : '#5ee08a')}</div>`; }).join(''); }
function gym(){
  const d = S._d || {}, ref = PE.priceRef(S), p = d.parts || {};
  let h = ctCards() + `<div class="sec">Prix de l’entrée</div><input type="range" id="priceR" min="1" max="${Math.max(60, Math.round(ref*3))}" value="${S.price}"><div class="row" style="justify-content:space-between"><span>${S.price} € · prix « normal » ≈ <b class="num">${Math.round(ref)} €</b></span><span class="${(d.pf||1)<.6?'ko':(d.pf||1)>1.2?'ok':''}">affluence ×${(d.pf||1).toFixed(2)}</span></div>
    <p style="color:var(--mute);font-size:12px;margin:4px 0 0">Plus cher = moins de monde mais plus d’argent par client. Le prix normal monte avec la Hype.</p>`;
  h += `<div class="sec">Hype ${Math.round(d.hype||0)}</div>${kv([['Machines (-25 % par copie)','+'+(p.mach||0).toFixed(0)],['Services et déco','+'+(p.zone||0).toFixed(0)],['Community manager','+'+(p.cm||0).toFixed(0)],['Bouche-à-oreille',((p.rep||0)>=0?'+':'')+(p.rep||0).toFixed(0)],['Saleté',(p.dirt||0).toFixed(0)],['Files d’attente',(p.queue||0).toFixed(0)]])}`;
  if(!S.items.some(it => I[it.id].desk)) h += `<p class="ko">Sans accueil, pas de Hype et pas de clients !</p>`;
  { const nu = S.items.filter(it => it.lvl<3).length, cu = PE.upAllCost(S), nr = S.items.filter(it => it.broken || it.wear>=40).length, cr = PE.repairAllCost(S);
    h += `<div class="sec">Actions groupées</div><div class="card"><div class="row"><button class="${nu&&S.money>=Math.min(...S.items.filter(it=>it.lvl<3).map(PE.upCost))?'hot':''}" data-act="upAll" ${nu?'':'disabled'}>Tout améliorer${nu?` · ${nu} équip. (max ${F(cu)} €)`:' : tout est au max'}</button>
      <button data-act="repairAll" ${nr?'':'disabled'}>${nr?`Tout réparer / entretenir (${nr}) · ${F(cr)} €`:'Rien à réparer'}</button></div>
      <div class="meta" style="margin-top:6px">« Tout améliorer » commence par le moins cher et s’arrête quand la caisse est vide. Maj+U sur un équipement : tous ceux du même type.</div></div>`; }
  const next = PE.ITEMS.filter(x => x.unlock > (d.hype||0)).sort((a,b) => a.unlock-b.unlock)[0], nextA = PE.ARCH.filter(a => a.hype > (d.hype||0)).sort((a,b) => a.hype-b.hype)[0];
  h += `<div class="sec">Prochains paliers</div>${next?`<div class="card"><h4>${esc(next.name)}</h4><div class="meta">à ${next.unlock} de Hype</div>${bar((d.hype||0)/next.unlock,'#ff6a2a')}</div>`:''}${nextA?`<div class="card"><h4>${esc(nextA.name)}</h4><div class="meta">nouveau client à ${nextA.hype} de Hype · paie ×${nextA.pay}</div>${bar((d.hype||0)/nextA.hype,'#ffd166')}</div>`:''}`;
  h += `<div class="sec">Flux</div>${kv([['Arrivées',(d.rate||0).toFixed(1)+' /min'],['Dans la salle',`${S.clients.length} / ${Math.round(d.cap||0)}`],['En attente',d.waiting||0],['Saleté moyenne',(d.dirt||0).toFixed(1)],['Loyer','-'+F((d.rent||0)*60)+' €/min'],['Salaires','-'+F((d.sal||0)*60)+' €/min']])}`;
  if(S.mode==='versus' && N().G){ const G = N().G, me = N().myPeer();
    h += `<div class="sec">Clients VIP (premier qui clique)</div>${G.market.length ? G.market.map(o => { const A = PE.A[o.a], mine = o.by===me; return `<div class="card"><h4 style="color:${A.col}">${esc(A.name)}</h4><div class="meta">+${o.bonus} € et +${o.hype} de Hype pendant 60 s · expire ${Math.ceil(o.expire)} s</div><div class="row" style="margin-top:6px"><button class="${o.by?'':'hot'}" data-act="claim" data-arg="${esc(o.id)}" ${o.by?'disabled':''}>${mine?'À toi !':o.by?'Pris':'L’attirer'}</button></div></div>`; }).join('') : '<p style="color:var(--mute)">Un VIP arrive toutes les 20 s environ.</p>'}`; }
  put($('p-gym'), h);
}
function staff(){
  let h = `<p style="color:var(--mute);margin-top:0">Salaires : <span class="num">${F(PE.salary(S)*60)} €/min</span>. Si tu ne peux plus payer, ils démissionnent. Le personnel gagne une étoile d’expérience (+10 % d’efficacité) après 4 min, 15 min et 40 min de service.</p>`;
  for(const s of PE.STAFF){ const l = S.staff[s.id], c = PE.hireCost(S,s.id), max = l >= s.max;
    const st = PE.staffStars(S,s.id), nx = PE.staffNext(S,s.id);
    h += `<div class="card"><h4>${s.name} <span class="tag">niv. ${l}/${s.max}</span> <span class="stars" title="Expérience : +10 % d’efficacité par étoile">${'★'.repeat(st)}${'☆'.repeat(3-st)}</span></h4>${l&&nx?`<div class="meta">Prochaine étoile dans ${PE.fmtTime(nx.need-nx.have)} de service</div>`:''}<div class="meta">${l?esc(s.desc(l)):'Pas encore embauché.'}</div>${max?'':`<div class="meta" style="margin-top:4px">Niveau ${l+1} : ${esc(s.desc(l+1))}</div>`}
      <div class="row" style="justify-content:space-between;margin-top:6px"><span class="num" style="color:var(--gold)">${max?'max':F(c)+' €'}</span>${l?`<button data-act="unhire" data-arg="${s.id}">Virer</button>`:''}<button data-act="hire" data-arg="${s.id}" ${max||S.money<c?'disabled':''}>${l?'Promouvoir':'Embaucher'}</button></div></div>`; }
  put($('p-staff'), h);
}
function clients(){
  const hy = PE.lastHype(S), now = {}; for(const c of S.clients) now[c.a] = (now[c.a]||0) + 1;
  let h = `<div class="sec">Clientèle (débloquée par la Hype)</div>` + PE.ARCH.map(a => { const open = hy >= a.hype;
    return `<div class="arch" style="opacity:${open?1:.5}"><i style="background:${a.col};transform:scale(${.6+a.size*.25})"></i><div><b>${esc(a.name)}</b><div style="color:var(--mute);font-size:12px">${open?`paie ×${a.pay} · patience ${a.pat} s${a.mirror?' · veut des miroirs':''}${a.nosmith?' · déteste la Smith':''}${a.heavy?' · aime le lourd':''}${a.lvl2?' · veut du matériel niv. 2+':''}${a.legend?' · veut la barre d’une tonne':''}${a.xfit?' · veut des kettlebells':''}${a.ring?' · veut un ring':''}`:`à ${a.hype} de Hype`}</div></div><span class="num">${now[a.id]||0} · ${S.stats.arch[a.id]||0}</span></div>`; }).join('');
  h += `<p style="color:var(--mute);font-size:12px">Nombre dans la salle · total accueillis.</p>`;
  h += `<div class="sec">Abonnés</div>`;
  if(PE.kn(S,'k_loyal')) h += `<div class="card">${kv([['Abonnés',`${S.subs} / ${PE.subCap(S)}`],['Cotisation','+'+F(S.subs*PE.subFee(S))+' €/min'],['Arrivées en plus','+'+Math.round(S.subs*.3)+' %']])}<div class="meta">Un client qui repart ravi (≥ 75 %) s’abonne parfois. Sous 65 % de satisfaction moyenne, ils résilient.</div></div>`;
  else h += `<p style="color:var(--mute);font-size:12px">Apprends « Programme de fidélité » (onglet Savoir) pour vendre des abonnements.</p>`;
  h += `<div class="sec">Poulains ${PE.kn(S,'k_prot')?`(${S.prot.length}/${PE.protMax(S)})`:''}</div>`;
  if(!PE.kn(S,'k_prot')) h += `<p style="color:var(--mute);font-size:12px">Apprends « Détection de talents » (onglet Savoir) : un client qui bat son record peut devenir ton athlète.</p>`;
  else if(!S.prot.length) h += `<p style="color:var(--mute);font-size:12px">Aucun poulain pour l’instant. Un client qui paie ×1,2 ou plus et bat son record peut le devenir. Chaque coach ajoute une place et les fait progresser plus vite.</p>`;
  else h += S.prot.map((p,i) => { const A = PE.A[p.a], l = PE.protLvl(p);
    return `<div class="card"><h4 style="color:${A?A.col:''}">${esc(p.n)} <span class="tag">niv. ${l}</span> <span class="meta">${esc(A?A.name:'')} · ${p.wins} victoire${p.wins>1?'s':''}</span></h4>${bar(PE.protNext(p),'#c49bff')}
      ${p.cd>0?`<div class="meta">Récupère encore ${PE.fmtTime(p.cd)}</div>`:`<div class="row">${PE.COMPS.filter((C,j) => j===0 || C.lvl <= l + 6).map(C => { const ch = PE.compChance(p,C), fee = PE.compFee(S,C.id); return `<button data-act="compete" data-arg="${i}|${C.id}" ${S.money<fee?'disabled':''} title="Prix ${F(C.prize)} € · +${C.hype} de Hype${C.laurel?` · ${C.laurel} laurier(s) au premier titre`:''}" style="font-size:11px;padding:0 7px;${ch>=.6?'border-color:var(--good)':ch<.3?'opacity:.7':''}">${esc(C.name)} · ${Math.round(ch*100)} %${fee?` · ${F(fee)} €`:''}</button>`; }).join('')}</div>`}
      <div class="row" style="margin-top:4px"><button data-act="unprot" data-arg="${i}" style="min-height:22px;font-size:11px;padding:0 6px">Libérer</button></div></div>`; }).join('');
  put($('p-clients'), h);
}
function know(){
  const n = Object.keys(S.know).length;
  let h = `<p style="color:var(--mute);margin-top:0">Savoir-faire appris : <b>${n}/${PE.KNOW.length}</b>. Ils coûtent de l’argent et sont perdus quand tu ouvres une nouvelle salle (plus chers à chaque salle).</p>`;
  for(const br of PE.KBR){ h += `<div class="sec">${br}</div><div class="kbr">`;
    for(const k of PE.KNOW.filter(x => x.br===br)){ const done = PE.kn(S,k.id), ok = PE.canLearn(S,k.id), c = PE.knowCost(S,k.id);
      h += `<div class="card kc ${done?'done':ok?'':'lockd'}"><div><h4>${esc(k.name)}</h4><div class="meta">${esc(k.desc)}${k.req&&!PE.kn(S,k.req)?` · nécessite « ${esc(PE.K[k.req].name)} »`:''}</div></div>${done?'<span class="ok">✓</span>':`<button data-act="learn" data-arg="${k.id}" ${ok&&S.money>=c?'class="hot"':'disabled'}>${F(c)} €</button>`}</div>`; }
    h += `</div>`; }
  put($('p-know'), h);
}
function quarter(){
  const Q = PE.Qd(S), G = N().G; let h = '';
  if(S.mode==='versus' && G){ const ops = N().opponents();
    h += `<div class="sec">Guerre de quartier</div>${ops.map((o,k) => `<div class="card" style="border-left:4px solid ${o.col}"><h4>${k+1}. ${esc(o.name)}${o.me?' (toi)':''}</h4>${kv([['Score',F(o.val)+' €'],['Revenu',F(o.pm)+' €/min'],['Hype',o.hype],['Clients',o.cl]])}
      ${o.me||!S.vs||S.vs.done?'':`<div class="row">${PE.ATTACKS.map(a => `<button data-act="atk" data-arg="${esc(o.peer)}|${a.id}" title="${esc(a.desc)}" ${S.money<PE.attackCost(S,a.id)?'disabled':''}>${a.name} · ${F(PE.attackCost(S,a.id))} €</button>`).join('')}</div>`}</div>`).join('')}`; }
  if(S.mode==='coop' && G) h += `<div class="card"><h4>Salle partagée · code <span class="num">${esc(G.code)}</span></h4><div class="meta">${G.role==='host'?'Tu es l’hôte : la salle tourne chez toi.':'Connecté à l’hôte.'} Caisse commune.</div>${G.peers.map((p,k) => `<div style="margin-top:5px"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${N().peerColor(p,k)}"></span> ${esc(N().peerName(p))}${p.isMe&&p.sameTab?' (toi)':''}${p.presence&&p.presence.role==='host'?' · hôte':''}</div>`).join('')}<div class="row" style="margin-top:8px"><button data-act="mLeave">Quitter la partie</button></div></div>`;
  h += `<div class="card"><h4>${esc(Q.name)}</h4><div class="meta">${esc(Q.desc)}</div>${kv([['Surface',`${S.w}×${S.h} (max ${Q.max[0]}×${Q.max[1]})`],['Loyer',F(PE.rent(S)*60)+' €/min']])}</div>`;
  if(S.qId==='panth') h += `<div class="card"><h4>Panthéon · rang ${PE.tier(S)}</h4><div class="meta">Loyer +${Math.round(35*PE.tier(S))} %, patience -${Math.round((1-Math.pow(.95,PE.tier(S)))*100)} %, clients +${30*PE.tier(S)} % de paie. Revenir au Panthéon fait monter d’un rang.</div></div>`;
  const qs = PE.QSTARS[S.qId]; if(qs && (S.mode==='career' || S.mode==='coop')){ const got = S.qstars[S.qId] || [0,0,0];
    h += `<div class="sec">Étoiles du quartier <span class="stars">${got.map(x => x?'★':'☆').join('')}</span> · 2 lauriers chacune</div>${qs.map((st,k) => { const v = PE.qstarVal(S,st), g = PE.qstarGoal(st);
      return `<div class="card"><div class="row" style="justify-content:space-between"><span>${got[k]?'★':'☆'} ${esc(PE.qstarText(st))}</span><span class="num">${got[k]?'<span class="ok">obtenue</span>':Math.floor(Math.min(1,v/g)*100)+' %'}</span></div>${got[k]?'':bar(v/g,'#ffd166')}</div>`; }).join('')}`; }
  if(S.franchises.length) h += `<div class="sec">Franchises · +${F(PE.frTotal(S))} €/min (même hors-ligne)</div>${S.franchises.map((f,i) => { const c = PE.investCost(S,f);
    return `<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><span>${esc(PE.Q[f.q].name)} <span class="tag">niv. ${f.lvl||0}/10</span></span><span class="num">+${F(PE.frInc(S,f))} €/min</span></div>${c===Infinity?'':`<div class="row" style="margin-top:5px"><button data-act="invest" data-arg="${i}" ${S.money<c?'disabled':''}>Investir · ${F(c)} € (+35 %)</button></div>`}</div>`; }).join('')}`;
  if(S.mode==='career' || S.mode==='coop'){ const nh = Object.values(S.her).reduce((a,b) => a+b, 0);
    h += `<div class="card"><h4>Héritage 🏅 ${S.laurels} laurier${S.laurels>1?'s':''}</h4><div class="meta">Des bonus permanents, gardés d’une salle à l’autre. Les lauriers viennent des nouvelles salles, des étoiles de quartier, des contrats en or et des premiers titres de tes poulains.</div><div class="row" style="margin-top:6px"><button data-act="herModal" class="${PE.HER.some(x => PE.herCost(S,x.id) <= S.laurels)?'hot':''}">Ouvrir l’héritage (${nh} niveau${nh>1?'x':''})</button></div></div>`; }
  if(S.mode==='career'){ const need = PE.prestigeNeed(S), hy = PE.lastHype(S);
    h += `<div class="card"><h4>Ouvrir une nouvelle salle</h4><div class="meta">Ta salle actuelle devient une franchise (30 % de son revenu, même hors-ligne). Tu gagnes de la réputation de marque (bonus actuel : +${Math.round((PE.brandPay(S)-1)*100)} % sur les prix, +${Math.round((PE.brandRate(S)-1)*100)} % d’arrivées) et des lauriers.</div>
      ${kv([['Hype',`${Math.round(hy)} / ${need.hype}`],['Caisse',`${F(S.money)} / ${F(need.money)} €`],['Marque à gagner',PE.prestigeReady(S)?'+'+PE.brandFor(S):'—']])}${bar(Math.min(hy/need.hype, S.money/need.money),'#c49bff')}
      <button data-act="quarters" ${PE.prestigeReady(S)?'class="hot"':'disabled'}>Choisir le quartier</button></div>`; }
  put($('p-quarter'), h);
}
function stats(){
  const s = S.stats; let h = `<div class="sec">Revenu net par minute (5 dernières minutes)</div><canvas class="spark" id="spark"></canvas>`;
  h += kv([['Gagné au total',F(s.earned)+' €'],['Clients accueillis',s.served],['Partis furieux',s.angry],['Records battus',s.prs],['Meilleure minute',F(s.bestMin)+' €'],['Salles ouvertes',S.prestiges+1],['Contrats remplis',s.ct||0],['Compétitions gagnées',s.wins||0],['Étoiles de quartier',`${PE.starCount(S)} / ${Object.keys(PE.QSTARS).length*3}`],['Rang au Panthéon',S.panth||0],['Temps de jeu',PE.fmtTime(s.played)]]);
  h += `<div class="sec">Succès ${Object.keys(S.ach).length}/${PE.ACH.length}</div><div class="achl">${PE.ACH.map(a => `<div class="ach ${S.ach[a.id]?'on':''}"><b>${esc(a.name)}</b><br>${esc(a.desc)}</div>`).join('')}</div>`;
  h += `<div class="sec">Journal</div><div class="log">${V.journal.slice(0,40).map(j => `<div class="${j.kind==='good'?'ok':j.kind==='bad'?'ko':j.kind==='warn'?'wa':''}">${esc(j.msg)}</div>`).join('') || 'Rien pour l’instant.'}</div>`;
  put($('p-stats'), h);
  const el = $('spark'); if(el){ const w = el.clientWidth, hh = 60, x = el.getContext('2d'), D = Math.min(2, devicePixelRatio||1); el.width = w*D; el.height = hh*D; x.scale(D,D); const a = S.hist;
    if(a.length > 1){ const mx = Math.max(1,...a), mn = Math.min(0,...a), y = v => hh-4-(v-mn)/(mx-mn)*(hh-8); x.strokeStyle = '#34303f'; x.beginPath(); x.moveTo(0,y(0)); x.lineTo(w,y(0)); x.stroke(); x.strokeStyle = '#ffd166'; x.lineWidth = 2; x.beginPath(); a.forEach((v,k) => { const X = k/(a.length-1)*w; k ? x.lineTo(X,y(v)) : x.moveTo(X,y(v)); }); x.stroke(); } }
}

// ---------- HUD de mode ----------
function goalList(M){ return `<div>${M.goals.map(g => `<div class="g"><b>${S && g.c(S)?'✓':'○'}</b><span>${esc(g.t)}${g.p&&S&&!g.c(S)?` <span style="color:var(--mute)">(${Math.min(99,Math.floor(g.p(S)*100))} %)</span>`:''}</span></div>`).join('')}${M.hold?`<div class="g"><b>⏱</b><span>Tenir ${M.hold} s d’affilée</span></div>`:''}</div>`; }
function hud(){
  const el = $('mhud'), G = N().G; let h = '';
  if(S.mode==='mission' && S.mission){ const M = PE.MISSIONS.find(x => x.id===S.mission.id); h = `<h4>${esc(M.name)}</h4><div style="color:var(--mute)">${PE.fmtTime(S.t)} / ${PE.fmtTime(M.limit)} · 3★ sous ${PE.fmtTime(M.stars[0])}</div>${goalList(M)}${M.hold?bar(S.mission.hold/M.hold,'#5ee08a'):''}`; }
  else if(S.mode==='weekly' && S.weekly){ const W = PE.weekly(S.weekly.wk); h = `<h4>Défi ${esc(S.weekly.wk)}</h4><div style="color:var(--mute)">${esc(PE.Q[W.q].name)} · ${esc(W.mod.name)}</div><div class="rk"><span>Temps restant</span><b class="num">${PE.fmtTime(PE.WEEKLY_TIME-S.t)}</b></div><div class="rk"><span>Score</span><b class="num" style="color:var(--gold)">${F(PE.score(S))} €</b></div>`; }
  else if(G && G.mode==='versus'){ if(!S.vs) h = `<h4>Versus · ${esc(G.code)}</h4><div>${G.peers.length} joueur(s). ${G.role==='host'?'Lance la partie depuis le Menu.':'En attente de l’hôte…'}</div>`;
    else h = `<h4>Guerre de quartier · ${PE.fmtTime(Math.max(0,S.vs.dur-S.t))}</h4>${N().opponents().slice(0,5).map((o,k) => `<div class="rk"><span style="color:${o.col}">${k+1}. ${esc(o.name)}${o.me?' (toi)':''}</span><b class="num">${F(o.val)} €</b></div>`).join('')}`; }
  else if(G && G.mode==='coop') h = `<h4>Coop · ${esc(G.code)}</h4><div>${G.peers.length} joueur(s)${G.role==='client'&&!G.synced?' · synchronisation…':''}</div>`;
  if((S.mode==='career' || S.mode==='coop') && S.ct.length && !V.hideCt) h += `<h4 style="font-size:15px;margin-top:${h?8:0}px">Contrats</h4>${S.ct.map(c => `<div class="ctl"><span>${esc(PE.ctText(c))} · ${Math.floor(Math.max(0,Math.min(1,PE.ctProg(S,c)))*100)} %</span><span>${PE.fmtTime(c.t)}</span></div>`).join('')}`;
  el.hidden = !h; if(h) put(el, h);
}

// ---------- modales ----------
function openModal(html, small){ $('mbox').className = 'mbox'+(small?' sm':''); $('mbox').innerHTML = html; $('modal').classList.add('on'); }
function closeModal(){ $('modal').classList.remove('on'); V.halt = false; }
function quartersModal(){ const gain = PE.brandFor(S), lau = 2 + gain + PE.tier(S);
  openModal(`<div class="mhead"><div><h2>Ouvrir une nouvelle salle</h2><p class="sub">+${gain} de marque (total ${S.brand+gain}) et +${lau} lauriers. La salle actuelle devient une franchise. Les savoir-faire et le personnel repartent de zéro ; l’héritage, les poulains et les franchises restent.</p></div><button data-act="close">Annuler</button></div>
    <div class="sites">${PE.QUARTERS.map(q => { const ok = S.brand+gain >= q.req, st = S.qstars[q.id] || [0,0,0]; return `<button class="site" data-act="prestige" data-arg="${q.id}" ${ok?'':'disabled'}><b>${esc(q.name)} <span class="stars" style="font-size:15px">${st.map(x => x?'★':'☆').join('')}</span></b><span>${esc(q.desc)}</span><span>Surface ${q.start.join('×')} → ${q.max.join('×')} · loyer ×${q.rent}${q.endless?` · prochain rang : ${(S.panth||0)+1}`:''}</span><span class="${ok?'ok':'ko'}">${ok?'Disponible':'Nécessite '+q.req+' de marque'}</span></button>`; }).join('')}</div>`); }
function herModal(){
  openModal(`<div class="mhead"><div><h2>Héritage · 🏅 ${S.laurels}</h2><p class="sub">Bonus permanents pour toutes tes salles, achetés avec des lauriers.</p></div><button data-act="close">Fermer</button></div>
    ${PE.HBR.map(br => `<div class="sec">${br}</div><div class="herg">${PE.HER.filter(h => h.br===br).map(h => { const l = PE.her(S,h.id), c = PE.herCost(S,h.id);
      return `<div class="card kc ${l>=h.max?'done':''}"><div><h4>${esc(h.name)} <span class="tag">${l}/${h.max}</span></h4><div class="meta">${l?'Actuel : '+esc(h.desc(l)):'Pas encore acheté.'}${l<h.max?` · Suivant : ${esc(h.desc(l+1))}`:''}</div></div>${l>=h.max?'<span class="ok">max</span>':`<button data-act="her" data-arg="${h.id}" ${S.laurels>=c?'class="hot"':'disabled'}>🏅 ${c}</button>`}</div>`; }).join('')}</div>`).join('')}`); }
function menuModal(){ const G = N().G;
  openModal(`<div class="mhead"><div><h2>Menu</h2><p class="sub">${S.mode==='career'?'Carrière sauvegardée toutes les 20 s.':S.mode==='coop'?'Partie coop'+(G&&G.role==='host'?' (sauvegardée chez toi)':''):'Cette partie n’est pas sauvegardée.'}</p></div><button data-act="close">Reprendre</button></div>
    <div class="row" style="margin-bottom:10px">${G?'<button data-act="mLeave">Quitter la partie multi</button>':''}${G&&G.mode==='versus'&&G.role==='host'&&!S.vs?'<button class="hot" data-act="tMulti">Lancer la partie</button>':''}<button data-act="toTitle">Menu principal</button><button data-act="tBoard">Classement</button></div>
    ${S.mode==='career'?`<div class="sec">Sauvegarde texte</div><textarea id="saveTxt" placeholder="Colle ici une sauvegarde pour l’importer"></textarea><div class="row" style="margin-top:8px"><button data-act="export">Exporter (copier)</button><button data-act="import">Importer</button><button data-act="reset" style="margin-left:auto;border-color:#ff5a6e">Recommencer la carrière</button></div>`:''}`, true); }
function offlineModal(r){ openModal(`<h2>Pendant ton absence…</h2><p class="sub">Absent ${PE.fmtTime(r.away)}. La salle a tourné sans toi (à 50 %), les franchises à fond.</p>${kv([['Argent gagné','+'+F(r.money)+' €'],['Séances environ',r.visits],['Records battus',r.prs]])}<button class="hot" data-act="close" style="width:100%;margin-top:10px">Retour à la salle</button>`, true); }
function campaignModal(){ const p = prog();
  openModal(`<div class="mhead"><div><h2>Campagne</h2><p class="sub">${PE.MISSIONS.reduce((a,M) => a+(p[M.id]||0),0)} / ${PE.MISSIONS.length*3} étoiles. Chaque mission en débloque une autre.</p></div><button data-act="close">Fermer</button></div>
    <div class="missions">${PE.MISSIONS.map((M,k) => { const open = k===0 || p[PE.MISSIONS[k-1].id], st = p[M.id]||0; return `<button class="mis" data-act="mission" data-arg="${M.id}" ${open?'':'disabled'}><b>${k+1}. ${esc(M.name)}</b><span class="stars">${'★'.repeat(st)}${'☆'.repeat(3-st)}</span><span>${esc(PE.Q[M.q].name)} · ${esc(M.boss)}</span><span>${esc(M.goals.map(g => g.t).join(' · '))}</span></button>`; }).join('')}</div>`); }
function boardTable(rows, fmt, x){
  if(!N().db) return `<p style="color:var(--mute)">Le classement s’affiche quand le jeu est ouvert sur claude.ai.</p>`;
  if(N().lbErr==='timeout' && !N().lb) return `<p class="wa">Le classement ne répond pas encore. Réessaie dans un instant.</p>`;
  if(!N().lb) return `<p style="color:var(--mute)">Chargement…</p>`;
  if(!rows.length) return `<p style="color:var(--mute)">Personne pour l’instant. Pose le premier score !</p>`;
  return `<table class="lbt">${rows.map((r,k) => `<tr class="${r.id===N().uid?'me':''}"><td>${k+1}</td><td>${esc(N().name(r.id)||'Joueur')}${r.id===N().uid?' (toi)':''}</td>${x?`<td style="color:var(--mute);font-family:inherit;font-weight:400">${x(r)}</td>`:''}<td>${fmt(r.v)}</td></tr>`).join('')}</table>`; }
function weeklyModal(noLoad){ const wk = PE.weekId(new Date()), W = PE.weekly(wk);
  openModal(`<div class="mhead"><div><h2>Défi de la semaine ${esc(wk)}</h2><p class="sub">Même quartier et mêmes événements pour tous. 15 minutes : score = caisse + moitié de la valeur du matériel.</p></div><button data-act="close">Fermer</button></div>
    ${kv([['Quartier',esc(PE.Q[W.q].name)],['Règle spéciale',esc(W.mod.name)],['',esc(W.mod.desc)],['Départ','3 000 €']])}<button class="tbtn hot" data-act="weekly"><b>LANCER LE DÉFI</b><span>Pas de sauvegarde : tu fais ta meilleure tentative.</span></button>
    <div class="sec">Classement de la semaine</div>${boardTable(N().board('week',wk), v => F(v)+' €')}`, true);
  if(N().db && !noLoad) N().loadBoard().then(() => { if($('modal').classList.contains('on') && $('mbox').textContent.includes('Défi de la semaine')) weeklyModal(true); }).catch(()=>{}); }
function boardModal(noLoad){ const wk = PE.weekId(new Date()), t = V.lbTab;
  const body = t==='week' ? boardTable(N().board('week',wk), v => F(v)+' €') : t==='career' ? boardTable(N().board('career'), v => F(v)+' €', r => `${r.x+1} salle${r.x?'s':''}`) : boardTable(N().board('versus'), v => v+' victoire'+(v>1?'s':''), r => `${r.x} partie${r.x>1?'s':''}`);
  openModal(`<div class="mhead"><div><h2>Classement</h2><p class="sub">Tous ceux qui jouent à cette page.</p></div><button data-act="close">Fermer</button></div><div class="seg"><button data-act="lb" data-arg="week" class="${t==='week'?'on':''}">Défi ${esc(wk)}</button><button data-act="lb" data-arg="career" class="${t==='career'?'on':''}">Carrière</button><button data-act="lb" data-arg="versus" class="${t==='versus'?'on':''}">Versus</button></div>${body}`, true);
  if(N().db && !noLoad) N().loadBoard().then(() => { if($('modal').classList.contains('on') && $('mbox').textContent.includes('Classement')) boardModal(true); }).catch(()=>{}); }
function multiModal(){ const n = N(), G = n.G; let body = '';
  if(n.status==='init') body = '<p>Connexion…</p>';
  else if(n.status==='off') body = `<p>Le multijoueur marche quand le jeu est ouvert sur claude.ai.</p><p style="color:var(--mute)">Pour jouer avec un pote : partage cette page depuis claude.ai et donne-lui le rôle <b>Contributeur</b>. Ensuite, l’un crée une partie et l’autre la rejoint ici.</p>`;
  else if(G && G.mode==='versus'){ body = `<div class="card"><h4>Salon versus · code <span class="num">${esc(G.code)}</span></h4>${G.peers.map((p,k) => `<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${n.peerColor(p,k)}"></span> ${esc(n.peerName(p))}${p.isMe&&p.sameTab?' (toi)':''}${p.presence&&p.presence.role==='host'?' · hôte':''}</div>`).join('')}</div>`;
    body += G.role==='host' && !G.vs ? `<div class="row" style="align-items:center"><label>Durée <select id="vsDur"><option value="300">5 min</option><option value="600" selected>10 min</option><option value="900">15 min</option></select></label><label>Quartier <select id="vsQ">${['cave','centre','indus','chic'].map(q => `<option value="${q}">${esc(PE.Q[q].name)}</option>`).join('')}</select></label><button class="hot" data-act="mStart">Lancer</button></div>` : `<p>${G.vs?'Partie en cours.':'En attente du lancement par l’hôte…'}</p>`;
    body += `<button data-act="mLeave" style="margin-top:8px">Quitter le salon</button>`; }
  else { const games = n.openGames();
    body = `<div class="sec">Parties ouvertes</div>${games.length ? games.map(g => `<div class="card"><h4>${g.mode==='versus'?'Guerre de quartier':'Coop'} · ${esc(g.host)}</h4><div class="meta">${esc(PE.Q[g.q].name)} · ${g.n} joueur(s)${g.started&&g.mode==='versus'?' · en cours':''}</div><div class="row" style="margin-top:6px"><button data-act="mJoin" data-arg="${esc(g.code)}:${g.mode}">Rejoindre</button></div></div>`).join('') : '<p style="color:var(--mute)">Aucune partie ouverte. Crées-en une : elle apparaîtra ici pour les autres.</p>'}
      <div class="sec">Créer</div><button class="tbtn" data-act="mCoopNew"><b>SALLE COOP</b><span>Une seule salle, une caisse commune. Vous construisez à plusieurs, en direct.</span></button>
      ${PE.main.hasSave('coop')?'<button class="tbtn" data-act="mCoopResume"><b>REPRENDRE MA SALLE COOP</b><span>Ta dernière salle coop, sauvegardée chez toi.</span></button>':''}
      <button class="tbtn" data-act="mVersusNew"><b>GUERRE DE QUARTIER</b><span>Chacun sa salle, des clients VIP à se disputer, des coups bas. La plus riche gagne.</span></button>`; }
  openModal(`<div class="mhead"><div><h2>Multijoueur</h2><p class="sub">En temps réel avec les personnes qui ont la page ouverte.</p></div><button data-act="close">Fermer</button></div>${body}`, true); }
function netChanged(){ if($('modal').classList.contains('on') && $('mbox').textContent.includes('Multijoueur')) multiModal(); if(!$('title').hidden) titleRender(); }
function versusEnd(results){ V.halt = true; const me = results.findIndex(r => r.me);
  openModal(`<h2>${me===0?'VICTOIRE !':'FIN DE LA PARTIE'}</h2><p class="sub">${me>=0?`Tu finis ${me+1}${me===0?'er':'e'} sur ${results.length}.`:''}</p><table class="lbt">${results.map((r,k) => `<tr class="${r.me?'me':''}"><td>${k+1}</td><td>${esc(r.name)}</td><td>${F(r.val)} €</td></tr>`).join('')}</table>
    <div class="row" style="margin-top:12px"><button data-act="mLeave">Quitter</button>${N().G&&N().G.role==='host'?'<button class="hot" data-act="tMulti">Rejouer (même salon)</button>':''}</div>`, true);
  if(N().G){ N().G.vs = null; N().G.vsKey = null; } }

// ---------- écran titre ----------
function title(){ V.menu = true; $('title').hidden = false; titleRender(); if(S && S.mode==='career') N().submitCareer(S); }
function titleRender(){ const has = PE.main.hasSave('career'), p = prog(), stars = PE.MISSIONS.reduce((a,M) => a+(p[M.id]||0),0), W = PE.weekly(PE.weekId(new Date())), ms = N().status;
  $('tbox').innerHTML = `<h1>PUMP<br>EMPIRE<b>.</b></h1><p class="sub">Gym Tycoon · plus ta salle est stylée, plus tes clients sont costauds.</p>
    ${has?'<button class="tbtn hot" data-act="tContinue"><b>CONTINUER</b><span>Reprendre ta carrière (gains hors-ligne inclus).</span></button>':''}
    <button class="tbtn ${has?'':'hot'}" data-act="tNew"><b>${has?'NOUVELLE CARRIÈRE':'JOUER'}</b><span>Du sous-sol de cité au mont Olympe.</span></button>
    <button class="tbtn" data-act="tCampaign"><b>CAMPAGNE</b><span>${PE.MISSIONS.length} missions · ${stars}/${PE.MISSIONS.length*3} ★</span></button>
    <button class="tbtn" data-act="tWeekly"><b>DÉFI DE LA SEMAINE</b><span>${esc(PE.Q[W.q].name)} · ${esc(W.mod.name)}</span></button>
    <button class="tbtn" data-act="tMulti"><b>MULTIJOUEUR</b><span>${ms==='ok'?`Coop ou guerre de quartier${N().openGames().length?' · '+N().openGames().length+' partie(s) ouverte(s)':''}`:ms==='init'?'Connexion…':'Disponible sur claude.ai'}</span></button>
    <button class="tbtn" data-act="tBoard"><b>CLASSEMENT</b><span>Défi, carrière et versus</span></button>`; }
function startPlay(withOffline){ $('title').hidden = true; V.menu = false; V.halt = false; buildBar(); renderPanes(true); PE.audio.init(); PE.audio.music.start(); if(withOffline){ const r = PE.offline(S, Date.now()); if(r) offlineModal(r); } }
(function(){ const c = $('tcv'), x = c.getContext('2d'); let w, h; const fit = () => { const D = Math.min(2, devicePixelRatio||1); w = c.clientWidth; h = c.clientHeight; c.width = w*D; c.height = h*D; x.setTransform(D,0,0,D,0,0); };
  new ResizeObserver(fit).observe(c); fit(); const ids = ['rack','bench','tread','dumb','dead','cable','press','bag','bike','row','neon','plant'];
  const draw = t => { if(!$('title').hidden){ t /= 1000; x.fillStyle = '#0a090d'; x.fillRect(0,0,w,h); const s = 84;
    for(let j=0;j*s<h+s;j++) for(let i=0;i*s<w+s;i++){ const X = i*s - ((t*10)%s), Y = j*s; x.fillStyle = (i+j)%2 ? '#17151c' : '#141218'; x.fillRect(X,Y,s,s); x.globalAlpha = .6; PE.drawItem(x, ids[(i*5+j*7)%ids.length], X+6, Y+6, s-12, s-12, t + i, {busy:true}); x.globalAlpha = 1; }
    const g = x.createRadialGradient(w/2,h/2,60,w/2,h/2,Math.max(w,h)*.7); g.addColorStop(0,'rgba(10,9,13,.15)'); g.addColorStop(1,'rgba(10,9,13,.93)'); x.fillStyle = g; x.fillRect(0,0,w,h); }
    requestAnimationFrame(draw); }; requestAnimationFrame(draw); })();

// ---------- fins ----------
function checkEnds(){
  if(S.mode==='mission' && S.mission && (S.mission.done || S.mission.failed) && !V.ended.m){ V.ended.m = true; V.halt = true; const M = PE.MISSIONS.find(x => x.id===S.mission.id);
    if(S.mission.done){ const p = prog(); p[M.id] = Math.max(p[M.id]||0, S.mission.stars); setProg(p); const nxt = PE.MISSIONS[PE.MISSIONS.indexOf(M)+1];
      openModal(`<h2>MISSION RÉUSSIE !</h2><p class="stars" style="font-size:34px;margin:4px 0">${'★'.repeat(S.mission.stars)}${'☆'.repeat(3-S.mission.stars)}</p><p class="sub">${esc(M.boss)} est ravi. Terminé en ${PE.fmtTime(S.mission.time)}${S.mission.stars<3?` (3★ sous ${PE.fmtTime(M.stars[0])})`:''}.</p>
        <div class="row">${nxt?`<button class="hot" data-act="nextMission" data-arg="${M.id}">Mission suivante : ${esc(nxt.name)}</button>`:''}<button data-act="retry" data-arg="${M.id}">Rejouer</button><button data-act="tCampaign">Campagne</button><button data-act="toTitle">Menu</button></div>`, true); }
    else openModal(`<h2>MISSION RATÉE</h2><p class="sub">${esc(S.mission.failed)}</p><div class="row"><button class="hot" data-act="retry" data-arg="${M.id}">Réessayer</button><button data-act="tCampaign">Campagne</button><button data-act="toTitle">Menu</button></div>`, true); }
  if(S.mode==='weekly' && S.weekly && S.weekly.done && !V.ended.w){ V.ended.w = true; V.halt = true; const sc = S.weekly.score, W = PE.weekly(S.weekly.wk);
    N().submitWeekly(S.weekly.wk, sc, W.q, W.mod.name).then(() => N().loadBoard()).then(() => { if(V.ended.w) weeklyEnd(sc); }).catch(()=>{}); weeklyEnd(sc); }
}
function weeklyEnd(sc){ const rows = N().board('week', S.weekly.wk), rank = rows.findIndex(r => r.id===N().uid);
  openModal(`<h2>DÉFI TERMINÉ</h2><p class="sub">Score : <b class="num" style="color:var(--gold);font-size:24px">${F(sc)} €</b>${rank>=0?` · ${rank+1}${rank===0?'er':'e'} cette semaine`:''}</p>${boardTable(rows, v => F(v)+' €')}<div class="row" style="margin-top:10px"><button class="hot" data-act="retry">Retenter</button><button data-act="toTitle">Menu</button></div>`, true); }

// ---------- frame ----------
function update(){
  if(!S) return; drain(); checkEnds(); const d = S._d || {};
  $('cMoney').textContent = F(S.money)+' €'; $('cMoney').style.color = S.money<0 ? '#ff5a6e' : '';
  $('cNet').textContent = ((d.perMin||0)>=0?'+':'')+F(d.perMin||0)+' €/min'; $('cNet').style.color = (d.perMin||0)<0 ? '#ff5a6e' : '';
  $('cHype').textContent = Math.round(d.hype||0); $('cCl').textContent = `${S.clients.length}/${Math.round(d.cap||0)}`;
  const sat = d.sat==null ? 60 : d.sat; $('cSat').textContent = Math.round(sat)+' %'; $('cSat').style.color = sat>=70 ? '#5ee08a' : sat<40 ? '#ff5a6e' : '';
  $('cPrice').textContent = S.price+' €'; $('cBrand').textContent = S.brand; $('cBrandWrap').style.display = S.brand ? '' : 'none';
  $('cLau').textContent = S.laurels||0; $('cLauWrap').style.display = S.laurels || PE.her && Object.keys(S.her||{}).length ? '' : 'none';
  const bn = $('banner'); let bt = '';
  if(S.ev.warn){ const e = PE.EV[S.ev.warn.id]; bt = `⚠ Dans ${Math.ceil(S.ev.warn.t)} s : ${e.name} — ${e.desc}`; }
  else if(S.ev.cur && PE.EV[S.ev.cur.id] && PE.EV[S.ev.cur.id].dur>1){ const e = PE.EV[S.ev.cur.id]; bt = `${e.name} — encore ${Math.ceil(S.ev.cur.t)} s`; }
  else if(S.items.some(it => it.squat)) bt = 'Un squatteur bloque une machine : clique dessus pour l’éjecter !';
  else if(S.flyers > 0) bt = `Tracts diffamants : Hype -40 % encore ${Math.ceil(S.flyers)} s`;
  else if(S.boost > 0) bt = `Effet star : Hype ×1,5 encore ${Math.ceil(S.boost)} s`;
  bn.textContent = bt; bn.classList.toggle('on', !!bt);
  const tu = PE.TUTO[S.tut], show = tu && !S.tutSkip && S.mode==='career'; $('tuto').hidden = !show; if(show){ $('tutoN').textContent = `${S.tut+1}/${PE.TUTO.length}`; $('tutoT').textContent = tu.t; }
  const G = N().G; V.cursors = N().cursors();
  V.banner = G && G.mode==='versus' && G.vs && N().waiting() ? `Départ dans ${Math.ceil((G.vs.at-Date.now())/1000)}…` : G && G.mode==='coop' && G.role==='client' && !G.synced ? 'Synchronisation…' : (G && G.mode==='versus' && !S.vs ? 'Salon : en attente du lancement' : '');
  document.querySelector('.speed').style.display = G ? 'none' : '';
  renderPanes(false); hud();
  if(!V._bt || performance.now()-V._bt > 500){ V._bt = performance.now(); refreshBar(); }
}
function frame(dt){ V.t += dt; V.parts = V.parts.filter(p => (p.t -= dt) > 0); if(S && S._client) PE.smooth(S, dt); PE.R.draw(S, V); }
})();
