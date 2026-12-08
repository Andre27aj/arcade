// Surchauffe — interface (DOM + entrées)
var DC = globalThis.DC || (globalThis.DC = {});
(function(){
const $ = id => document.getElementById(id), B = DC.B, F = DC.fmt, N = () => DC.net;
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const V = DC.V = {t:0, heat:false, hover:-1, sel:-1, tool:null, build:null, dir:0, hand:null, handFrom:-1, parts:[], cat:'srv', tab:'contracts', speed:1,
  journal:[], painting:false, resetArm:0, menu:true, halt:false, cursors:[], banner:'', ended:{}, lbTab:'week'};
let S = null;
const PROG_KEY = 'surchauffe-campaign';
const prog = () => { try{ return JSON.parse(localStorage.getItem(PROG_KEY) || '{}'); }catch(_){ return {}; } };
const setProg = p => { try{ localStorage.setItem(PROG_KEY, JSON.stringify(p)); }catch(_){} };
DC.ui = {bind(s){ S = s; V.sel = -1; V.hand = null; V.handFrom = -1; V.ended = {}; V.halt = false; buildBar(); renderPanes(true); updateTabs(); }, frame, update, toast, openModal, closeModal, offlineModal, title, versusEnd, netChanged};

// ---------- toasts & journal ----------
function toast(msg,kind){ const el = document.createElement('div'); el.className = 'toast '+(kind||''); el.textContent = msg; const box = $('toasts'); box.prepend(el); while(box.children.length > 4) box.lastChild.remove(); setTimeout(() => el.remove(), kind==='ach' ? 6000 : 4200); }
function drain(){
  if(S._log && S._log.length){ const list = S._log.splice(0); N().hostLogs(list);
    for(const l of list){ if(l.kind!=='info' || /recherche|commercial|technicien/i.test(l.msg)) toast(l.msg, l.kind); V.journal.unshift({msg:l.msg, kind:l.kind}); }
    V.journal.length = Math.min(V.journal.length, 60); }
  if(S._fx && S._fx.length){ for(const f of S._fx.splice(0)){ DC.audio.play(f.name);
    if(f.name==='cash'){ V.parts.push({txt:'+$', x:$('cv').clientWidth/2, y:70, t:1.2, max:1.2, col:'#ffd166', size:22}); }
    if(f.name==='fire' && f.i!=null && S.cells[f.i]){ const r = DC.R.cellRect(S,f.i); V.parts.push({txt:'FEU !', x:r.x+r.s/2, y:r.y, t:1.4, max:1.4, col:'#ff5a3c', size:18}); V.shake = .4; } } }
}

// ---------- actions (passent par le réseau si besoin) ----------
function act(a){ const r = N().send(a); DC.audio.init(); refreshBar(); renderPanes(true); return r; }

// ---------- barre de construction ----------
function buildBar(){
  $('cats').innerHTML = DC.CATS.map(c => `<button data-cat="${c.id}" class="${c.id===V.cat?'on':''}">${c.name}</button>`).join('');
  const list = DC.BLOCKS.filter(b => b.cat===V.cat);
  $('items').innerHTML = list.map((b,k) => `<button class="item" data-b="${b.id}" title="${esc(b.name)} — ${esc(b.desc)}"><canvas width="80" height="80"></canvas><span class="n">${k<9?k+1+'. ':''}${esc(b.name)}${b.size>1?' (2×2)':''}</span><span class="c num"></span></button>`).join('');
  $('items').querySelectorAll('.item').forEach(el => { const x = el.querySelector('canvas').getContext('2d'); DC.drawBlock(x, el.dataset.b, 0, 0, 80, 1, {on:true, T:25, icon:true, store:.8, daylight:1, cold:true}); });
  refreshBar();
}
function refreshBar(){
  if(!S) return;
  $('items').querySelectorAll('.item').forEach(el => { const id = el.dataset.b, ok = DC.unlocked(S,id), cost = DC.costOf(S,id), forb = (S.rules.forbid||[]).includes(id);
    el.classList.toggle('lock', !ok); el.classList.toggle('on', V.build===id && V.tool==='build');
    const c = el.querySelector('.c'); c.textContent = forb ? '⛔ interdit' : ok ? F(cost)+' $' : '🔒 '+DC.T[B[id].unlock].name; c.style.color = ok && S.money<cost ? '#8ea3c4' : ''; });
  $('tSell').classList.toggle('on', V.tool==='sell'); $('tMove').classList.toggle('on', !!V.hand);
  const site = DC.site(S), ec = DC.expandCost(S);
  $('tExpX').textContent = S.w>=site.max[0] ? 'Largeur max' : `Agrandir → ${F(ec)} $`; $('tExpX').disabled = S.w>=site.max[0] || S.money<ec;
  $('tExpY').textContent = S.h>=site.max[1] ? 'Hauteur max' : `Agrandir ↓ ${F(ec)} $`; $('tExpY').disabled = S.h>=site.max[1] || S.money<ec;
  const a = V.sel>=0 ? DC.anchor(S,V.sel) : -1, uc = a>=0 ? DC.upCost(S,a) : Infinity;
  $('tUp').textContent = a<0 ? 'Améliorer (U)' : uc===Infinity ? 'Niveau max' : `Améliorer ${F(uc)} $`; $('tUp').disabled = a<0 || uc===Infinity || S.money<uc;
}
$('cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if(!b) return; V.cat = b.dataset.cat; buildBar(); DC.audio.play('click'); });
$('items').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if(!b) return; selectBuild(b.dataset.b); });
function selectBuild(id){
  if((S.rules.forbid||[]).includes(id)){ toast('Ce bloc est interdit dans ce mode','warn'); return; }
  if(!DC.unlocked(S,id)){ toast(`Débloque d’abord « ${DC.T[B[id].unlock].name} » dans la Recherche`,'warn'); return; }
  if(V.tool==='build' && V.build===id){ V.tool = null; V.build = null; } else { V.tool = 'build'; V.build = id; cancelHand(); }
  DC.audio.play('click'); refreshBar(); }
$('tSell').onclick = () => { V.tool = V.tool==='sell' ? null : 'sell'; V.build = null; refreshBar(); };
$('tMove').onclick = () => { if(V.hand){ cancelHand(); return; } const a = V.sel>=0 ? DC.anchor(S,V.sel) : -1; if(a>=0) pickUp(a); else toast('Sélectionne d’abord un bloc, puis Déplacer (ou M)','warn'); };
$('tRot').onclick = () => rotate();
$('tUp').onclick = () => { const a = V.sel>=0 ? DC.anchor(S,V.sel) : -1; if(a>=0) act({a:'upgrade', i:a}); };
$('tExpX').onclick = () => act({a:'expand', d:'x'});
$('tExpY').onclick = () => act({a:'expand', d:'y'});
function rotate(){
  if(V.hand && B[V.hand.id].flow){ V.hand = Object.assign({}, V.hand, {dir:(V.hand.dir+1)%4}); return; }
  if(V.tool==='build'){ V.dir = (V.dir+1)%4; DC.audio.play('click'); return; }
  const a = V.sel>=0 ? DC.anchor(S,V.sel) : -1; if(a>=0 && B[S.cells[a].b.id].flow) act({a:'rotate', i:a}); else toast('Sélectionne un serveur pour l’orienter (ou R pendant la pose)','warn'); }
function pickUp(a){ V.hand = Object.assign({}, S.cells[a].b); V.handFrom = a; V.tool = null; V.build = null; refreshBar(); }
function cancelHand(){ V.hand = null; V.handFrom = -1; refreshBar(); }

// ---------- canvas : entrées ----------
const cv = $('cv'), tip = $('tip');
function cellFromEvent(e){ const r = cv.getBoundingClientRect(); return DC.R.cellAt(S, e.clientX-r.left, e.clientY-r.top); }
function clickCell(i, paint){
  const cell = S.cells[i]; if(!cell) return; const a = DC.anchor(S,i), b = a>=0 ? S.cells[a].b : null;
  if(!paint){
    if(S.mouse && a>=0 && S.mouse.i===a){ act({a:'mouse', i}); return; }
    if(cell.fire > 0){ act({a:'ext', i}); return; }
    if(V.hand){ if(V.handFrom===i){ cancelHand(); return; }
      const from = V.handFrom, dir = V.hand.dir, wasFlow = B[V.hand.id].flow;
      if(act({a:'move', from, to:i})){ if(wasFlow && S.cells[i].b && S.cells[i].b.dir!==dir){ let k = 0; while(S.cells[i].b.dir!==dir && k++<4) act({a:'rotate', i}); } V.sel = i; cancelHand(); }
      else toast('Pas la place ici','bad'); return; }
    if(b && b.broken){ act({a:'repair', i:a}); return; }
    if(b && b.off){ act({a:'replug', i:a}); return; }
  }
  if(V.tool==='sell'){ if(b){ const n = B[b.id].name; act({a:'sell', i:a}); toast(`${n} revendu`,'info'); } return; }
  if(V.tool==='build' && V.build){ if(!b && !cell.p){ act({a:'place', i, id:V.build, dir:V.dir}); DC.tutCheck(S); } else if(!paint) V.sel = i; return; }
  if(!paint){ V.sel = V.sel===i ? -1 : i; DC.audio.play('click'); refreshBar(); }
}
cv.addEventListener('pointerdown', e => { DC.audio.init(); DC.audio.music.start(); const i = cellFromEvent(e);
  if(e.button===2){ const a = i>=0 ? DC.anchor(S,i) : -1; if(a>=0){ const n = B[S.cells[a].b.id].name; act({a:'sell', i:a}); toast(`${n} revendu`,'info'); } return; }
  if(i<0){ V.sel = -1; refreshBar(); return; } clickCell(i,false); V.painting = V.tool==='build' || V.tool==='sell'; V.lastPaint = i; try{ cv.setPointerCapture(e.pointerId); }catch(_){} });
cv.addEventListener('pointermove', e => { const i = cellFromEvent(e); V.hover = i; N().cursor(i); if(V.painting && i>=0 && i!==V.lastPaint){ clickCell(i,true); V.lastPaint = i; }
  const r = cv.getBoundingClientRect(); if(i>=0){ tip.style.display = 'block'; tip.style.left = Math.min(r.width-250, e.clientX-r.left+16)+'px'; tip.style.top = (e.clientY-r.top+14)+'px'; tip.innerHTML = tipFor(i); } else tip.style.display = 'none'; });
cv.addEventListener('pointerup', () => { V.painting = false; });
cv.addEventListener('pointerleave', () => { V.hover = -1; tip.style.display = 'none'; N().cursor(-1); });
cv.addEventListener('contextmenu', e => e.preventDefault());
function tipFor(i){ const c = S.cells[i], T = `<span class="num" style="color:${DC.tcol(c.T,1)}">${c.T.toFixed(0)} °C</span>`, a = DC.anchor(S,i), b = a>=0 ? S.cells[a].b : null;
  if(S.mouse && a===S.mouse.i) return `<b>${DC.site(S).shark?'Requin':'Souris'} !</b> Clique vite dessus.`;
  if(c.fire>0) return `<b>INCENDIE</b> ${T}<br>Clic : extincteur (${F(50+DC.lastInc(S)*3)} $)`;
  if(c.burnt>0) return `Case brûlée, inutilisable encore ${Math.ceil(c.burnt)} s`;
  if(b){ const d = B[b.id]; return `<b>${esc(d.name)}</b> niv. ${b.lvl} ${T}${b.broken?`<br><span class="ko">En panne : clic pour réparer (${F(DC.repairCost(S,a))} $)</span>`:b.off?'<br><span class="ko">Débranché : clic pour rebrancher</span>':b.wear>75?'<br><span class="wa">Usé : pense à l’entretenir</span>':''}`; }
  if(V.tool==='build' && V.build) return `Poser <b>${esc(B[V.build].name)}</b> · ${F(DC.costOf(S,V.build))} $<br>Case : ${T}${B[V.build].flow?'<br>R pour orienter le souffle chaud':''}`;
  return `Case vide ${T}`; }

// ---------- clavier ----------
document.addEventListener('keydown', e => {
  if(e.target.closest('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return;
  if(!$('title').hidden) return;
  const k = e.key.toLowerCase(), n = /^Digit(\d)$/.exec(e.code);
  if($('modal').classList.contains('on')){ if(e.key==='Escape' && !V.halt) closeModal(); return; }
  if(n){ const list = DC.BLOCKS.filter(b => b.cat===V.cat), b = list[+n[1]-1]; if(b){ selectBuild(b.id); e.preventDefault(); } return; }
  if(k==='h'){ toggleHeat(); return; }
  if(k==='r'){ rotate(); return; }
  if(k==='u'){ if(e.shiftKey){ const a = V.sel>=0 ? DC.anchor(S,V.sel) : -1; act({a:'upAll', id:a>=0 ? S.cells[a].b.id : ''}); return; } $('tUp').click(); return; }
  if(k==='escape'){ if(V.hand||V.tool||V.sel>=0){ cancelHand(); V.tool = null; V.build = null; V.sel = -1; refreshBar(); } else menuModal(); return; }
  if(k==='m'){ $('tMove').click(); return; }
  if((k==='p' || e.code==='Space') && !(N().inGame())){ setSpeed(V.speed ? 0 : 1); e.preventDefault(); return; }
  if((e.key==='Delete' || e.key==='Backspace') && V.sel>=0){ const a = DC.anchor(S,V.sel); if(a>=0) act({a:'sell', i:a}); return; }
  if(k==='tab'){ e.preventDefault(); const i = DC.CATS.findIndex(c => c.id===V.cat); V.cat = DC.CATS[(i+1)%DC.CATS.length].id; buildBar(); }
});
function toggleHeat(){ V.heat = !V.heat; $('bHeat').style.background = V.heat ? '#ff5a3c' : ''; if(DC.TUTO[S.tut] && DC.TUTO[S.tut].k==='heatmap') S.tut++; }
$('bHeat').onclick = toggleHeat;
$('bSound').onclick = () => { DC.audio.init(); const on = DC.audio.toggle(); $('bSound').textContent = on ? '♪ Son' : '♪ Muet'; };
$('bSound').textContent = DC.audio.on ? '♪ Son' : '♪ Muet';
$('bMusic').onclick = () => { DC.audio.music.start(); const on = DC.audio.music.toggle(); $('bMusic').style.opacity = on ? 1 : .45; };
$('bMusic').style.opacity = DC.audio.music.on ? 1 : .45;
document.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => setSpeed(+b.dataset.sp));
function setSpeed(s){ if(N().inGame()) s = s ? 1 : 1; V.speed = s; document.querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp===s)); }
$('tutoX').onclick = () => { if(DC.TUTO[S.tut] && DC.TUTO[S.tut].k==='heatmap') S.tut++; else S.tutSkip = true; };

// ---------- onglets ----------
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if(!b) return; V.tab = b.dataset.tab;
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x===b)); document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id==='p-'+V.tab)); renderPanes(true); });
function updateTabs(){ const t = document.querySelector('[data-tab=site]'), c = document.querySelector('[data-tab=contracts]'), mode = S.mode;
  t.firstChild.textContent = mode==='versus' ? 'Rivaux' : mode==='coop' ? 'Équipe' : 'Site'; c.firstChild.textContent = mode==='versus' ? 'Marché' : 'Contrats'; }
document.querySelector('.side').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if(!b || b.disabled) return; doAct(b.dataset.act, b.dataset.arg, b); });
$('mbox').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if(!b || b.disabled) return; doAct(b.dataset.act, b.dataset.arg, b); });
$('tbox').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if(!b || b.disabled) return; DC.audio.init(); doAct(b.dataset.act, b.dataset.arg, b); });
$('modal').addEventListener('click', e => { if(e.target.id==='modal' && !V.halt) closeModal(); });
$('bMenu').onclick = () => menuModal();
function doAct(a, arg, el){
  const r = {
    accept:() => act({a:'accept', id:arg}), cancel:() => act({a:'cancel', id:arg}), tech:() => { act({a:'tech', id:arg}); if($('modal').classList.contains('on')) treeModal(); }, tree:() => treeModal(),
    upAll:() => act({a:'upAll', id:arg||''}), repairAll:() => act({a:'repairAll'}),
    hire:() => act({a:'hire', id:arg}), unhire:() => act({a:'unhire', id:arg}), grid:() => act({a:'grid'}), sell:() => { act({a:'sell', i:+arg}); V.sel = -1; }, move:() => pickUp(+arg),
    plug:() => act({a:'replug', i:+arg}), up:() => act({a:'upgrade', i:+arg}), repair:() => act({a:'repair', i:+arg}), rot:() => act({a:'rotate', i:+arg}),
    sites:() => sitesModal(), prestige:() => { if(DC.prestige(S,arg)){ closeModal(); V.sel = -1; buildBar(); N().submitCareer(S); } },
    close:() => closeModal(), resume:() => closeModal(), toTitle:() => { closeModal(); title(); },
    export:() => { const t = $('saveTxt'); t.value = btoa(unescape(encodeURIComponent(DC.serialize(S)))); t.select(); try{ navigator.clipboard.writeText(t.value).then(() => toast('Sauvegarde copiée','good'), () => {}); }catch(_){} },
    import:() => { try{ const s = DC.deserialize(decodeURIComponent(escape(atob($('saveTxt').value.trim())))); s.mode = 'career'; DC.main.replace(s); closeModal(); toast('Sauvegarde chargée','good'); }catch(err){ toast('Import impossible : '+err.message,'bad'); } },
    reset:() => { if(Date.now()-V.resetArm < 3000){ DC.main.replace(DC.newGame()); closeModal(); startPlay(); toast('Nouvelle carrière','warn'); } else { V.resetArm = Date.now(); el.textContent = 'Clique encore pour confirmer'; } },
    // écran titre
    tContinue:() => { DC.main.load('career'); startPlay(true); },
    tNew:() => { if(DC.main.hasSave('career') && Date.now()-V.resetArm > 3000){ V.resetArm = Date.now(); el.querySelector('span').textContent = 'Ta carrière actuelle sera effacée. Clique encore pour confirmer.'; return; } DC.main.replace(DC.newGame()); startPlay(); },
    tCampaign:() => campaignModal(), tWeekly:() => weeklyModal(), tMulti:() => multiModal(), tBoard:() => boardModal(),
    mission:() => { const S2 = DC.newMission(arg); DC.main.replace(S2, {nosave:true}); closeModal(); startPlay(); const M = DC.MISSIONS.find(x => x.id===arg); openModal(`<h2>${esc(M.name)}</h2><p class="sub">${esc(M.boss)}</p><p style="font-size:16px">« ${esc(M.brief)} »</p>${goalList(M)}<button data-act="close" style="width:100%;margin-top:12px">C’est parti</button>`, true); },
    weekly:() => { const S2 = DC.newWeekly(DC.weekId(new Date())); DC.main.replace(S2, {nosave:true}); closeModal(); startPlay(); },
    nextMission:() => { const i = DC.MISSIONS.findIndex(x => x.id===arg); const M = DC.MISSIONS[i+1]; if(M) doAct('mission', M.id); else { closeModal(); title(); } },
    retry:() => doAct(S.mode==='weekly' ? 'weekly' : 'mission', arg),
    // multi
    mCoopNew:async () => { try{ const s = DC.newGame(); s.money = 600; await N().create('coop', s); closeModal(); startPlay(); }catch(err){ toast(err.message,'bad'); } },
    mCoopResume:async () => { try{ const s = DC.main.peek('coop') || DC.newGame(); await N().create('coop', s); closeModal(); startPlay(); }catch(err){ toast(err.message,'bad'); } },
    mVersusNew:async () => { try{ await N().create('versus'); DC.main.replace(DC.newGame(), {nosave:true}); multiModal(); startPlay(); }catch(err){ toast(err.message,'bad'); } },
    mJoin:async () => { const [c, mode] = String(arg).split(':'); try{ await N().join(c, mode==='versus'?'versus':'coop'); if(mode==='versus'){ DC.main.replace(DC.newGame(), {nosave:true}); multiModal(); } else closeModal(); startPlay(); }catch(err){ toast(err.message,'bad'); } },
    mStart:() => { const dur = +($('vsDur') ? $('vsDur').value : 600), site = $('vsSite') ? $('vsSite').value : 'garage'; N().startVersus(dur, site); closeModal(); },
    mLeave:async () => { await N().leave(); closeModal(); DC.main.load('career'); title(); },
    claim:() => N().claim(arg), atk:() => { const [peer, k] = String(arg).split('|'); N().attack(peer, k); },
    lb:() => { V.lbTab = arg; boardModal(true); },
    rtech:() => act({a:'rtech', id:arg}), cons:() => act({a:'cons', id:arg}), insur:() => act({a:'insur'}), dropDefi:() => act({a:'dropDefi', id:arg}),
  }[a]; if(r){ r(); DC.audio.init(); renderPanes(true); refreshBar(); }
}

// ---------- panneaux ----------
let lastPane = 0;
function renderPanes(force){ if(!S) return; const t = performance.now(); if(!force && t-lastPane < 250) return; lastPane = t;
  inspector(); ({contracts, research, staff, site, board, stats})[V.tab](); }
const kv = rows => `<div class="kv">${rows.map(([k,v]) => `<span>${k}</span><span class="num">${v}</span>`).join('')}</div>`;
function inspector(){
  const el = $('insp'), i = V.sel, c = S.cells[i], m = DC.mods(S), d = S._d || {act:[]};
  if(!c){ el.innerHTML = `<h3>${esc(DC.site(S).name)}</h3><p>Clique une case pour l’inspecter. Pose des serveurs, refroidis-les, signe des contrats.</p>${kv([['Ambiance',DC.ambient(S).toFixed(0)+' °C'],['Grille',`${S.w} × ${S.h}`],['Throttling / incendie',`${m.throttle} / ${m.fireT} °C`]])}${massRow()}<p style="margin:6px 0 0">1-9 construire · Tab catégorie · R tourner · U améliorer (Maj+U : en masse) · H chaleur · M déplacer · clic droit vendre</p>`; return; }
  const a = DC.anchor(S,i), T = `<span style="color:${DC.tcol(c.T,1)}">${c.T.toFixed(1)} °C</span>`;
  if(a<0){ el.innerHTML = `<h3>Case vide</h3><p>${c.fire>0?'En feu !':c.burnt>0?`Brûlée : inutilisable ${Math.ceil(c.burnt)} s`:'Une case vide aide l’air à circuler.'}</p>${kv([['Température',T]])}`; return; }
  const b = S.cells[a].b, def = B[b.id], on = !!d.act[a], Tb = DC.blockT(S,a), hot = Tb >= m.throttle;
  const rows = [['Température',`<span style="color:${DC.tcol(Tb,1)}">${Tb.toFixed(1)} °C</span>`],['Niveau',`${b.lvl} / 3`],['État', b.broken?'<span class="ko">En panne</span>':b.off?'<span class="ko">Débranché</span>':!on?'<span class="ko">Éteint</span>':hot&&def.inc?'<span class="wa">Throttling -30 %</span>':'<span class="ok">OK</span>']];
  if(DC.wears(def)) rows.push(['Usure',`<span class="${b.wear>75?'wa':''}">${Math.round(b.wear)} %</span>`]);
  if(def.inc) rows.push(['Revenu', F(def.inc*m.inc*(hot?.7:1)*DC.lv(b,'inc')*(def.id==='miner'?S.crypto:1)*(b._fresh?1.1:1))+' $/s']);
  if(def.flow) rows.push(['Souffle chaud', ['→ droite','↓ bas','← gauche','↑ haut'][b.dir||0] + (b._fresh?' · <span class="ok">air frais +10 %</span>':'')]);
  if(def.comp) rows.push(['Calcul', F(def.comp[1]*DC.lv(b,'comp'))+' '+DC.CTYPE[def.comp[0]].name]);
  if(def.rp) rows.push(['Recherche', F(def.rp*DC.lv(b,'rp'))+' RP/s']);
  if(def.heat) rows.push(['Chaleur', (def.heat*m.heat*DC.lv(b,'heat')).toFixed(1)+' °C/s']);
  if(def.cool) rows.push(['Refroidit', (def.cool*m.cool*DC.lv(b,'cool')).toFixed(1)+' °C/s']);
  if(def.ext) rows.push(['Aspire', `jusqu’à ${(def.ext*m.cool*DC.lv(b,'cool')).toFixed(0)} °C/s`]);
  if(def.kw) rows.push([def.kw>0?'Consomme':'Produit', Math.abs(def.kw*(def.kw>0?m.kw*DC.lv(b,'kw'):DC.lv(b,'prod'))).toFixed(1)+' kW']);
  if(def.batt) rows.push(['Charge', Math.round(b.store/(def.batt*DC.lv(b,'batt'))*100)+' %']);
  const uc = DC.upCost(S,a), rc = DC.repairCost(S,a);
  el.innerHTML = `<h3>${esc(def.name)}</h3><p>${esc(def.desc)}</p>${kv(rows)}<div class="row">
    ${b.broken?`<button data-act="repair" data-arg="${a}" style="border-color:#ff5a6e">Réparer ${F(rc)} $</button>`:b.wear>=30?`<button data-act="repair" data-arg="${a}">Entretenir ${F(rc)} $</button>`:''}
    ${b.off?`<button data-act="plug" data-arg="${a}">Rebrancher</button>`:''}
    ${uc!==Infinity?`<button data-act="up" data-arg="${a}" ${S.money<uc?'disabled':''}>Niv. ${b.lvl+1} : ${F(uc)} $</button>`:''}
    ${def.flow?`<button data-act="rot" data-arg="${a}">Tourner</button>`:''}
    <button data-act="move" data-arg="${a}">Déplacer</button><button data-act="sell" data-arg="${a}">Vendre ${F(Math.round((b.paid||def.cost)*.5))} $</button></div>
    ${(() => { const same = S.cells.filter(c => c.b && c.b.id===b.id && c.b.lvl<3).length; return same>1 ? `<div class="row" style="margin-top:6px"><button data-act="upAll" data-arg="${b.id}" ${S.money<uc?'disabled':''} title="Maj+U">Améliorer tous les « ${esc(def.name)} » (${same}) · max ${F(DC.upAllCost(S,b.id))} $</button></div>` : ''; })()}`;
}
function massRow(){ const n = S.cells.filter(c => c.b && c.b.lvl<3).length, cu = DC.upAllCost(S), nr = S.cells.filter(c => c.b && (c.b.broken || c.b.wear>=30 || c.b.off)).length, cr = DC.repairAllCost(S);
  return `<div class="row"><button data-act="upAll" ${n?'':'disabled'} title="Le moins cher d’abord, tant que l’argent suit">${n?`Tout améliorer · ${n} blocs (max ${F(cu)} $)`:'Tout est au niveau max'}</button><button data-act="repairAll" ${nr?'':'disabled'}>${nr?`Tout réparer (${nr}) · ${F(cr)} $`:'Rien à réparer'}</button></div>`; }
function contracts(){
  const m = DC.mods(S), d = S._d || {comp:{}}, ty = DC.CTYPE, G = N().G;
  let h = `<div class="sec">Capacité de calcul (dispo / engagé)</div><div class="row">${Object.keys(ty).map(k => `<span class="tag" style="color:${ty[k].col}">${ty[k].name} ${F(d.comp[k]||0)} / ${F(DC.allocated(S,k))}</span>`).join('')}</div>`;
  if(S.mode!=='versus'){ h += `<div class="sec">Défis ${S.defis.length}/${DC.defiSlots(S)}</div>`;
    if(!S.defis.length) h += `<p style="color:var(--mute)">Un nouveau défi arrive dans ${Math.max(0,Math.ceil(S.defiWait||0))} s.</p>`;
    for(const o of S.defis) h += `<div class="card defi"><div class="meta" style="color:var(--fg,#e6eefc)">${esc(DC.defiText(o))}</div><div class="bar"><i style="width:${DC.defiProg(o)*100}%;background:var(--ach)"></i></div>
      <div class="row" style="justify-content:space-between"><span class="num" style="color:var(--gold)">${F(o.money)} $ · ${F(o.rp)} RP</span><span class="meta">${Math.ceil(o.lim-o.el)} s</span><button data-act="dropDefi" data-arg="${esc(o.id)}" style="min-height:26px">Abandonner</button></div></div>`; }
  h += `<div class="sec">Contrats actifs ${S.active.length}/${m.slots}</div>`;
  if(!S.active.length) h += `<p style="color:var(--mute)">Aucun pour l’instant.</p>`;
  for(const c of S.active){ const up = c.el ? c.ok/c.el : 1;
    const need = c.up - m.sla;
    h += `<div class="card"><h4>${esc(c.client)}${c.long?' <span class="tag" style="color:var(--hot)">Long · SLA</span>':''}</h4><div class="meta"><span class="tag" style="color:${ty[c.type].col}">${ty[c.type].name} ${c.amount}</span> · ${c.live?'<span class="ok">fourni</span>':'<span class="ko">PAS FOURNI</span>'} · dispo <b class="${up>=need?'ok':'ko'}">${(up*100).toFixed(1)} %</b> / ${(need*100).toFixed(0)} %${c.pen?` · pénalité ${F(c.pen)} $`:''}</div>
      <div class="bar"><i style="width:${c.el/c.dur*100}%;background:${ty[c.type].col}"></i></div><div class="row" style="justify-content:space-between"><span class="num" style="color:var(--gold)">${F(c.reward*m.reward)} $ · ${c.rp} RP</span><span class="meta">${Math.ceil(c.dur-c.el)} s</span><button data-act="cancel" data-arg="${esc(c.id)}" style="min-height:26px">Annuler</button></div></div>`; }
  if(S.mode==='versus' && G){
    const me = N().myPeer();
    h += `<div class="sec">Marché partagé (premier arrivé, premier servi)</div>`;
    if(!G.market.length) h += `<p style="color:var(--mute)">Le marché se remplit toutes les 15 s environ.</p>`;
    for(const o of G.market){ const mine = o.by===me, taken = !!o.by && !mine, f = DC.feasible(S,o);
      h += `<div class="card" style="border-color:${mine?'#2f6b4a':taken?'#5a2030':f?'#2f6b4a':''}"><h4>${esc(o.client)}</h4><div class="meta"><span class="tag" style="color:${ty[o.type].col}">${ty[o.type].name} ${o.amount}</span> ${o.dur} s · dispo ≥ ${(o.up*100).toFixed(0)} % · expire ${Math.ceil(o.expire)} s</div>
        <div class="row" style="justify-content:space-between;margin-top:6px"><span class="num" style="color:var(--gold)">${F(o.reward*m.reward)} $</span><span class="${f?'ok':'ko'}" style="font-size:12px">${mine?'À toi !':taken?'Pris':f?'Faisable':'Capacité insuffisante'}</span><button data-act="claim" data-arg="${esc(o.id)}" ${o.by||S.active.length>=m.slots?'disabled':''}>Prendre</button></div></div>`; }
  } else {
    h += `<div class="sec">Offres</div>`;
    if(!S.offers.length) h += `<p style="color:var(--mute)">Nouvelles offres dans ${Math.max(0,Math.ceil(S.nextOffer))} s.</p>`;
    for(const o of S.offers){ const f = DC.feasible(S,o);
      h += `<div class="card" style="border-color:${f?'#2f6b4a':''}"><h4>${esc(o.client)}${o.long?' <span class="tag" style="color:var(--hot)">Long · SLA</span>':''}</h4><div class="meta"><span class="tag" style="color:${ty[o.type].col}">${ty[o.type].name} ${o.amount}</span> pendant ${o.dur} s · dispo ≥ ${((o.up-m.sla)*100).toFixed(0)} % · expire ${Math.ceil(o.expire)} s${o.pen?` · <span class="ko">pénalité ${F(o.pen)} $ si raté</span>`:''}</div>
        <div class="row" style="justify-content:space-between;margin-top:6px"><span class="num" style="color:var(--gold)">${F(o.reward*m.reward)} $ · ${o.rp} RP</span><span class="${f?'ok':'ko'}" style="font-size:12px">${f?'Faisable':'Capacité insuffisante'}</span><button data-act="accept" data-arg="${esc(o.id)}" ${S.active.length>=m.slots?'disabled':''}>Accepter</button></div></div>`; }
    h += `<p style="color:var(--mute);font-size:12px">La réputation (${S.rep.toFixed(0)}) débloque de meilleurs clients. Un contrat raté la fait baisser.</p>`;
  }
  $('p-contracts').innerHTML = h;
}
function research(){
  const av = DC.TECHS.filter(t => DC.canTech(S,t.id)).sort((a,b) => a.cost-b.cost), done = Object.keys(S.techs).length, d = S._d || {rp:0};
  let h = `<div class="row" style="justify-content:space-between;align-items:center"><span><span class="num" style="font-size:20px">${F(S.rp)}</span> RP <span style="color:var(--mute)">+${F(d.rp)}/s</span></span><button data-act="tree">Ouvrir l’arbre (${done}/${DC.TECHS.length})</button></div>`;
  if(!S.cells.some(c => c.b && c.b.id==='lab')) h += `<p class="wa" style="font-size:13px">Construis un Labo R&D (onglet Serveurs) pour produire des RP. Les contrats en donnent aussi.</p>`;
  h += `<div class="sec">Disponibles</div>`;
  for(const t of av) h += `<div class="card"><h4>${esc(t.name)} <span class="tag">${DC.BRANCHES[t.br]}</span></h4><div class="meta">${esc(t.desc)}</div><div class="row" style="justify-content:space-between;margin-top:6px"><span class="num">${F(t.cost)} RP</span><button data-act="tech" data-arg="${t.id}" ${S.rp<t.cost?'disabled':''}>Rechercher</button></div></div>`;
  if(!av.length) h += `<p class="ok">Tout est recherché !</p>`;
  h += `<div class="sec">Recherches répétables</div>`;
  if(!DC.rtOpen(S)) h += `<p style="color:var(--mute);font-size:12px">S’ouvrent après 30 recherches (${done}/30). Elles se cumulent sans fin et sont conservées au prestige.</p>`;
  else for(const t of DC.RTECHS){ const l = DC.rtLvl(S,t.id), c = DC.rtCost(S,t.id);
    h += `<div class="card"><h4>${esc(t.name)} <span class="tag">niv. ${l}/${t.max}</span></h4><div class="meta">${esc(t.desc)}</div><div class="row" style="justify-content:space-between;margin-top:6px"><span class="num">${c===Infinity?'max':F(c)+' RP'}</span><button data-act="rtech" data-arg="${t.id}" ${c===Infinity||S.rp<c?'disabled':''}>Améliorer</button></div></div>`; }
  $('p-research').innerHTML = h;
}
function staff(){
  let h = `<p style="color:var(--mute);margin-top:0">Salaires : <span class="num">${F(DC.salary(S))} $/s</span>. Si tu ne peux plus payer, ils démissionnent.</p>`;
  for(const s of DC.STAFF){ const l = S.staff[s.id], c = DC.hireCost(S,s.id), max = l>=s.max;
    h += `<div class="card"><h4>${s.name} <span class="tag">niv. ${l}/${s.max}</span></h4><div class="meta">${l?esc(s.desc(l)):'Pas encore embauché.'}${s.id==='tech'?' Répare aussi les pannes (et entretient tout seul au niveau 3).':''}</div>${max?'':`<div class="meta" style="margin-top:4px">Niveau ${l+1} : ${esc(s.desc(l+1))}</div>`}
      <div class="row" style="justify-content:space-between;margin-top:6px"><span class="num" style="color:var(--gold)">${max?'max':F(c)+' $'}</span>${l?`<button data-act="unhire" data-arg="${s.id}">Virer</button>`:''}<button data-act="hire" data-arg="${s.id}" ${max||S.money<c?'disabled':''}>${l?'Promouvoir':'Embaucher'}</button></div></div>`; }
  $('p-staff').innerHTML = h;
}
function site(){
  const st = DC.site(S), g = DC.GRID[S.gridLv], gn = DC.GRID[S.gridLv+1], gc = DC.gridCost(S), d = S._d || {}, G = N().G;
  let h = '';
  if(S.mode==='versus' && G){
    const ops = N().opponents(), me = N().myPeer();
    h += `<div class="sec">Classement en direct</div>${ops.map((o,k) => `<div class="card" style="border-left:4px solid ${o.col}"><h4>${k+1}. ${esc(o.name)}${o.me?' (toi)':''}</h4>${kv([['Valorisation',F(o.val)+' $'],['Revenu net',F(o.net)+' $/s'],['Temp. max',o.maxT+' °C'],['Incendies',o.fires]])}
      ${o.me||!S.vs||S.vs.done?'':`<div class="row">${DC.ATTACKS.map(a => `<button data-act="atk" data-arg="${esc(o.peer)}|${a.id}" title="${esc(a.desc)}" ${S.money<DC.attackCost(S,a.id)?'disabled':''}>${a.name} · ${F(DC.attackCost(S,a.id))} $</button>`).join('')}</div>`}</div>`).join('')}`;
    h += `<p style="color:var(--mute);font-size:12px">Chaque sabotage se recharge en 25 s.</p>`;
  }
  if(S.mode==='coop' && G){
    h += `<div class="card"><h4>Salle partagée · code <span class="num">${esc(G.code)}</span></h4><div class="meta">${G.role==='host'?'Tu es l’hôte : la partie tourne chez toi et se sauvegarde chez toi.':'Tu es connecté à l’hôte.'} Caisse commune, tout le monde construit.</div>
      ${G.peers.map((p,k) => `<div style="margin-top:6px"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${N().peerColor(p,k)}"></span> ${esc(N().peerName(p))}${p.isMe&&p.sameTab?' (toi)':''}${p.presence&&p.presence.role==='host'?' · hôte':''}</div>`).join('')}
      <div class="row" style="margin-top:8px"><button data-act="mLeave">Quitter la partie</button></div></div>`;
  }
  h += `<div class="card"><h4>${esc(st.name)}</h4><div class="meta">${esc(st.desc)}</div>${kv([['Ambiance',DC.ambient(S).toFixed(0)+' °C'],['Grille',`${S.w}×${S.h} (max ${st.max[0]}×${st.max[1]})`],['Prix électricité',`×${(st.price*(S.rules.elec||1)).toFixed(1)}`],['Soleil',`×${st.sun}`]])}</div>`;
  h += `<div class="card"><h4>Contrat électrique</h4>${kv([['Capacité réseau',g.cap+' kW'],['Production locale',(d.kwProd||0).toFixed(1)+' kW'],['Onduleurs',(d.ups||0)+' s'],['Batteries',Math.round((d.battPct||0)*100)+' %'],['Prix actuel',DC.elecPrice(S).toFixed(2)+' $/kW/s']])}
    ${gn?`<button data-act="grid" ${S.money<gc?'disabled':''}>Passer à ${gn.cap} kW · ${F(gc)} $</button>`:'<span class="ok">Capacité maximale</span>'}</div>`;
  h += `<div class="card"><h4>Marché de l’électricité</h4><div class="meta">Le cours bouge en permanence. Les batteries se chargent quand le courant est bon marché et se vident quand il est cher. Le surplus produit sur place est revendu à 40 % du prix.</div>${kv([['Cours du marché','×'+DC.spot(S).toFixed(2)],['Vent',Math.round(DC.windNow(S)*100)+' %'],['Revente du surplus','+'+F(d.sold||0)+' $/s']])}</div>`;
  h += `<div class="card"><h4>Assurance incendie</h4><div class="meta">${S.techs.b7?`Rembourse 80 % du prix d’un bloc qui brûle. Coûte 3 % du revenu brut (${F(DC.insurCost(S))} $/s).`:'Recherche « Assurance » (Business) pour la débloquer.'}</div>${S.techs.b7?`<button data-act="insur" style="margin-top:6px">${S.insur?'Résilier':'Souscrire'}</button>`:''}</div>`;
  if(S.siteId==='dyson') h += `<div class="card"><h4>Essaim de Dyson · rang ${DC.rank(S)}</h4><div class="meta">Chaque nouveau départ ici monte d’un rang : revenus +15 %, chaleur +15 %, électricité +20 % par rang. Les brevets du prestige augmentent avec le rang.</div></div>`;
  if(S.mode==='career'){ const val = DC.valuation(S), need = DC.prestigeNeed(S);
    h += `<div class="card"><h4>Prestige : ouvrir un nouveau site</h4><div class="meta">Revends tout (argent, blocs, équipe) contre des Actions : +5 % de revenus chacune (moins au-delà de 200), pour toujours. La recherche est conservée.</div>
      <div class="bar"><i style="width:${Math.min(100,val/need*100)}%;background:var(--ach)"></i></div>${kv([['Valorisation',F(val)+' $'],['Objectif',F(need)+' $'],['Actions à gagner',DC.prestigeReady(S)?'+'+DC.sharesFor(S):'—'],['Actions actuelles',S.shares+' (+'+Math.round((DC.shareMul(S.shares)-1)*100)+' %)']])}
      ${DC.prestigeReady(S)?`<div class="meta">+${DC.patentsFor(S,DC.sharesFor(S))} brevet(s) et un site secondaire qui rapporte ${F(Math.round(Math.max(0,(S.run&&S.run.net)||0)*.02))} $/s.</div>`:''}
      <button data-act="sites" ${DC.prestigeReady(S)?'':'disabled'}>Choisir le prochain site</button></div>`; }
  $('p-site').innerHTML = h;
}
function board(){
  let h = `<div class="row" style="justify-content:space-between;align-items:center"><span><span class="num" style="font-size:20px">${S.patents||0}</span> brevets</span><span class="meta">Étoiles de site ${DC.starCount(S)}/${DC.starTotal()}</span></div>
    <p style="color:var(--mute);font-size:12px;margin-top:4px">Les brevets viennent du prestige, des étoiles de site (2 chacune) et parfois des défis. Le Conseil est conservé pour toujours.</p>`;
  for(const br of DC.CBR){ h += `<div class="sec">${br}</div><div class="cbr">`;
    for(const c of DC.CONS.filter(x => x.br===br)){ const l = DC.cons(S,c.id), k = DC.consCost(S,c.id);
      h += `<div class="card cc ${k===Infinity?'max':''}"><h4>${esc(c.name)} <span class="lv">${l}/${c.max}</span></h4><div class="meta">${l?esc(c.desc(l)):'—'}${k===Infinity?'':` → ${esc(c.desc(l+1))}`}</div>
        <div class="row" style="justify-content:space-between;margin-top:6px"><span class="num" style="color:var(--gold)">${k===Infinity?'max':k+' brevet'+(k>1?'s':'')}</span><button data-act="cons" data-arg="${c.id}" ${k===Infinity||(S.patents||0)<k?'disabled':''}>Voter</button></div></div>`; }
    h += `</div>`; }
  h += `<div class="sec">Étoiles de site</div>`;
  for(const st of DC.SITES){ const list = DC.SSTARS[st.id]; if(!list) continue; const got = (S.sstars||{})[st.id] || [], here = st.id===S.siteId;
    if(!S.seenSites[st.id] && !got.some(Boolean)) { h += `<div class="card"><h4>${esc(st.name)} <span class="stars">☆☆☆</span></h4><div class="meta">Site pas encore ouvert.</div></div>`; continue; }
    h += `<div class="card"><h4>${esc(st.name)} <span class="stars">${list.map((_,k) => got[k]?'★':'☆').join('')}</span>${here?' <span class="tag">ici</span>':''}</h4>${list.map((x,k) => { const v = here ? DC.sstarVal(S,x.k) : 0;
      return `<div class="meta">${got[k]?'✓':'○'} ${esc(DC.sstarText(x))}${here&&!got[k]?` <span class="num">(${F(v)})</span>`:''}</div>`; }).join('')}</div>`; }
  const subs = Object.entries(S.subs||{});
  h += `<div class="sec">Sites secondaires</div>`;
  if(!subs.length) h += `<p style="color:var(--mute);font-size:12px">Chaque site quitté au prestige continue de tourner en filiale : 2 % de ton meilleur revenu net là-bas, pour toujours.</p>`;
  else h += kv(subs.map(([id,v]) => [esc(DC.SITE[id] ? DC.SITE[id].name : id), F(v*(1+DC.mods(S).sec))+' $/s']).concat([['Total',F(DC.secInc(S))+' $/s']]));
  $('p-board').innerHTML = h;
}
function stats(){
  const s = S.stats; let h = `<div class="sec">Revenu net (5 dernières minutes)</div><canvas class="spark" id="spark"></canvas>`;
  const d = S._d || {};
  h += kv([['Revenus bruts',F(d.gross||0)+' $/s'],['dont sites secondaires',F(d.sec||0)+' $/s'],['dont revente d’électricité',F(d.sold||0)+' $/s'],['Électricité','-'+F(d.elec||0)+' $/s'],['Salaires','-'+F(d.sal||0)+' $/s'],['Carburant','-'+F(d.fuel||0)+' $/s']].concat(S.insur?[['Assurance','-'+F(DC.insurCost(S))+' $/s']]:[]));
  h += kv([['Gagné au total',F(s.earned)+' $'],['Meilleur revenu',F(s.bestInc)+' $/s'],['Contrats réussis / ratés',`${s.done} / ${s.failed}`],['Incendies',s.fires],['Pannes réparées',s.repairs||0],['Blackouts',s.blackouts],['Défis réussis',s.defis||0],['Brevets gagnés',s.patents||0],['Feux propagés',s.spread||0],['Blocs posés',s.built],['Prestiges',S.prestiges],['Temps de jeu',DC.fmtTime(s.played)]]);
  h += `<div class="sec">Succès ${Object.keys(S.ach).length}/${DC.ACH.length}</div><div class="achl">${DC.ACH.map(a => `<div class="ach ${S.ach[a.id]?'on':''}" title="${esc(a.desc)}"><b>${esc(a.name)}</b><br>${esc(a.desc)}</div>`).join('')}</div>`;
  h += `<div class="sec">Journal</div><div class="log">${V.journal.slice(0,40).map(j => `<div class="${j.kind==='good'?'ok':j.kind==='bad'?'ko':j.kind==='warn'?'wa':''}">${esc(j.msg)}</div>`).join('') || 'Rien pour l’instant.'}</div>`;
  $('p-stats').innerHTML = h; spark();
}
function spark(){ const el = $('spark'); if(!el) return; const w = el.clientWidth, h = 60, x = el.getContext('2d'), DPR = Math.min(2, devicePixelRatio||1); el.width = w*DPR; el.height = h*DPR; x.scale(DPR,DPR);
  const a = S.hist; if(a.length < 2) return; const mx = Math.max(1,...a), mn = Math.min(0,...a), y = v => h-4-(v-mn)/(mx-mn)*(h-8);
  x.strokeStyle = '#22324f'; x.beginPath(); x.moveTo(0,y(0)); x.lineTo(w,y(0)); x.stroke();
  x.strokeStyle = '#ffd166'; x.lineWidth = 2; x.beginPath(); a.forEach((v,k) => { const X = k/(a.length-1)*w; k ? x.lineTo(X,y(v)) : x.moveTo(X,y(v)); }); x.stroke(); }

// ---------- HUD de mode ----------
function goalList(M){ return `<div>${M.goals.map(g => `<div class="g"><b>${S && g.c(S)?'✓':'○'}</b><span>${esc(g.t)}${g.p&&S&&!g.c(S)?` <span style="color:var(--mute)">(${Math.min(99,Math.floor(g.p(S)*100))} %)</span>`:''}</span></div>`).join('')}${M.hold?`<div class="g"><b>⏱</b><span>Tenir ${M.hold} s d’affilée</span></div>`:''}</div>`; }
function hud(){
  const el = $('mhud'), G = N().G; let h = '';
  if(S.mode==='mission' && S.mission){ const M = DC.MISSIONS.find(x => x.id===S.mission.id);
    h = `<h4>${esc(M.name)}</h4><div style="color:var(--mute)">${DC.fmtTime(S.t)} / ${DC.fmtTime(M.limit)} · 3★ sous ${DC.fmtTime(M.stars[0])}</div>${goalList(M)}${M.hold?`<div class="bar"><i style="width:${Math.min(100,S.mission.hold/M.hold*100)}%;background:var(--good)"></i></div>`:''}`; }
  else if(S.mode==='weekly' && S.weekly){ const W = DC.weekly(S.weekly.wk);
    h = `<h4>Défi ${esc(S.weekly.wk)}</h4><div style="color:var(--mute)">${esc(DC.SITE[W.site].name)} · ${esc(W.mod.name)}</div><div class="rk"><span>Temps restant</span><b class="num">${DC.fmtTime(DC.WEEKLY_TIME-S.t)}</b></div><div class="rk"><span>Score (argent + matériel)</span><b class="num" style="color:var(--gold)">${F(DC.score(S))} $</b></div>`; }
  else if(G && G.mode==='versus'){
    if(!S.vs) h = `<h4>Versus · code ${esc(G.code)}</h4><div>${G.peers.length} joueur(s) dans le salon. ${G.role==='host'?'Lance la partie depuis le Menu.':'En attente du lancement par l’hôte…'}</div>`;
    else { const ops = N().opponents(); h = `<h4>Versus · ${DC.fmtTime(Math.max(0,S.vs.dur-S.t))}</h4>${ops.slice(0,5).map((o,k) => `<div class="rk"><span style="color:${o.col}">${k+1}. ${esc(o.name)}${o.me?' (toi)':''}</span><b class="num">${F(o.val)} $</b></div>`).join('')}`; } }
  else if(G && G.mode==='coop'){ h = `<h4>Coop · code ${esc(G.code)}</h4><div>${G.peers.length} joueur(s)${G.role==='client'&&!G.synced?' · synchronisation…':''}</div>`; }
  el.hidden = !h; if(h) el.innerHTML = h;
}

// ---------- modales ----------
function openModal(html, small){ $('mbox').className = 'mbox'+(small?' sm':''); $('mbox').innerHTML = html; $('modal').classList.add('on'); }
function closeModal(){ $('modal').classList.remove('on'); V.halt = false; }
function treeModal(){
  const cols = DC.BRANCHES.map((n,b) => { const ts = DC.TECHS.filter(t => t.br===b).sort((a,c) => a.y-c.y || a.cost-c.cost);
    return `<div class="br"><h3>${n}</h3>${ts.map(t => { const done = S.techs[t.id], av = DC.canTech(S,t.id), req = t.req.filter(r => !S.techs[r]).map(r => DC.T[r].name);
      return `<button class="node ${done?'done':av?'avail':''}" data-act="tech" data-arg="${t.id}" ${done||!av||S.rp<t.cost?'disabled':''} style="${done||av?'opacity:1':''}"><b>${esc(t.name)}</b><span>${esc(t.desc)}</span><em class="num" style="color:${done?'#5ee08a':S.rp>=t.cost&&av?'#ffd166':'#8ea3c4'}">${done?'✓ Recherché':F(t.cost)+' RP'}</em>${!done&&req.length?`<span>Nécessite : ${esc(req.join(', '))}</span>`:''}</button>`; }).join('')}</div>`; }).join('');
  openModal(`<div class="mhead"><div><h2>Recherche</h2><p class="sub"><span class="num">${F(S.rp)}</span> RP disponibles. La recherche est conservée au prestige.</p></div><button data-act="close">Fermer</button></div><div class="tree">${cols}</div>`);
}
function sitesModal(){
  const gain = DC.sharesFor(S);
  openModal(`<div class="mhead"><div><h2>Ouvrir un nouveau site</h2><p class="sub">Tu gagnes <b class="num">+${gain}</b> Actions (total ${S.shares+gain}, soit +${Math.round((DC.shareMul(S.shares+gain)-1)*100)} % de revenus) et <b class="num">+${DC.patentsFor(S,gain)}</b> brevet(s). Argent, blocs et équipe repartent de zéro.</p></div><button data-act="close">Annuler</button></div>
    <div class="sites">${DC.SITES.map(s => { const ok = S.shares+gain >= s.req, got = (S.sstars||{})[s.id] || [], nst = (DC.SSTARS[s.id]||[]).length; return `<button class="site" data-act="prestige" data-arg="${s.id}" ${ok?'':'disabled'}><b>${esc(s.name)}${s.endless?` · rang ${(S.dysonRank||0)+1}`:''}</b> <span class="stars">${'★'.repeat(got.filter(Boolean).length)}${'☆'.repeat(nst-got.filter(Boolean).length)}</span><span>${esc(s.desc)}</span><span>Ambiance ${s.amb} °C · grille ${s.start.join('×')} → ${s.max.join('×')} · élec ×${s.price}</span><span class="${ok?'ok':'ko'}">${ok?'Disponible':'Nécessite '+s.req+' Actions'}</span></button>`; }).join('')}</div>`);
}
function menuModal(){
  const G = N().G;
  openModal(`<div class="mhead"><div><h2>Menu</h2><p class="sub">${S.mode==='career'?'Carrière sauvegardée automatiquement toutes les 20 s.':S.mode==='coop'?'Partie coop'+(G&&G.role==='host'?' (sauvegardée chez toi)':''):'Cette partie n’est pas sauvegardée.'}</p></div><button data-act="resume">Reprendre</button></div>
    <div class="row" style="margin-bottom:10px">${G?'<button data-act="mLeave">Quitter la partie multi</button>':''}${G&&G.mode==='versus'&&G.role==='host'&&!S.vs?'<button data-act="tMulti">Lancer la partie versus</button>':''}<button data-act="toTitle">Menu principal</button><button data-act="tBoard">Classement</button></div>
    ${S.mode==='career'?`<div class="sec">Sauvegarde texte</div><textarea id="saveTxt" placeholder="Colle ici une sauvegarde pour l’importer"></textarea>
    <div class="row" style="margin-top:8px"><button data-act="export">Exporter (copier)</button><button data-act="import">Importer</button><button data-act="reset" style="margin-left:auto;border-color:#ff5a6e">Recommencer la carrière</button></div>`:''}`, true);
}
function offlineModal(r){
  openModal(`<h2>Pendant ton absence…</h2><p class="sub">Absent ${DC.fmtTime(r.away)}${r.capped?' (plafonné à '+DC.fmtTime(r.t)+', embauche un Manager pour plus)':''}. Rien n’a brûlé, promis.</p>
    ${kv([['Argent gagné','+'+F(r.money)+' $'],['Recherche','+'+F(r.rp)+' RP'],[DC.site(S).shark?'Requins éloignés':'Souris éliminées',r.mice],['Canicules survécues',r.waves]])}<button data-act="close" style="width:100%;margin-top:10px">Retour à la salle</button>`, true);
}
function campaignModal(){
  const p = prog();
  openModal(`<div class="mhead"><div><h2>Campagne</h2><p class="sub">${DC.MISSIONS.reduce((a,M) => a+(p[M.id]||0),0)} / ${DC.MISSIONS.length*3} étoiles. Chaque mission en débloque une autre.</p></div><button data-act="close">Fermer</button></div>
    <div class="missions">${DC.MISSIONS.map((M,k) => { const open = k===0 || p[DC.MISSIONS[k-1].id], st = p[M.id]||0;
      return `<button class="mis" data-act="mission" data-arg="${M.id}" ${open?'':'disabled'}><b>${k+1}. ${esc(M.name)}</b><span class="stars">${'★'.repeat(st)}${'☆'.repeat(3-st)}</span><span>${esc(DC.SITE[M.site].name)} · ${esc(M.boss)}</span><span>${esc(M.goals.map(g => g.t).join(' · '))}</span></button>`; }).join('')}</div>`);
}
function weeklyModal(noLoad){
  const wk = DC.weekId(new Date()), W = DC.weekly(wk), rows = N().board('week', wk);
  openModal(`<div class="mhead"><div><h2>Défi de la semaine ${esc(wk)}</h2><p class="sub">Même site, mêmes événements pour tout le monde. 15 minutes de jeu : le score = argent + moitié de la valeur du matériel.</p></div><button data-act="close">Fermer</button></div>
    ${kv([['Site',esc(DC.SITE[W.site].name)],['Règle spéciale',esc(W.mod.name)],['',esc(W.mod.desc)],['Départ','2 000 $, 300 RP']])}
    <button class="tbtn hot" data-act="weekly"><b>Lancer le défi</b><span>Pas de sauvegarde : tu fais ta meilleure tentative.</span></button>
    <div class="sec">Classement de la semaine</div>${boardTable(rows, v => F(v)+' $')}`, true);
  if(N().db && !noLoad) N().loadBoard().then(() => { if($('modal').classList.contains('on') && $('mbox').textContent.includes('Défi de la semaine')) weeklyModal(true); }).catch(()=>{});
}
function boardTable(rows, fmt, x){
  if(!N().db) return `<p style="color:var(--mute)">Le classement s’affiche quand le jeu est ouvert sur claude.ai.</p>`;
  if(N().lbErr==='timeout' && !N().lb) return `<p class="wa">Le classement ne répond pas encore. Réessaie dans un instant.</p>`;
  if(!N().lb) return `<p style="color:var(--mute)">Chargement…</p>`;
  if(!rows.length) return `<p style="color:var(--mute)">Personne pour l’instant. À toi de poser le premier score !</p>`;
  return `<table class="lbt">${rows.map((r,k) => `<tr class="${r.id===N().uid?'me':''}"><td>${k+1}</td><td>${esc(N().name(r.id)||'Joueur')}${r.id===N().uid?' (toi)':''}</td>${x?`<td style="color:var(--mute);font-family:inherit;font-weight:400">${x(r)}</td>`:''}<td>${fmt(r.v)}</td></tr>`).join('')}</table>`;
}
function boardModal(noLoad){
  const wk = DC.weekId(new Date()), t = V.lbTab;
  const rows = t==='week' ? N().board('week', wk) : t==='career' ? N().board('career') : N().board('versus');
  const body = t==='week' ? boardTable(rows, v => F(v)+' $') : t==='career' ? boardTable(rows, v => F(v)+' $', r => `${r.x} prestige${r.x>1?'s':''}`) : boardTable(rows, v => v+' victoire'+(v>1?'s':''), r => `${r.x} partie${r.x>1?'s':''}`);
  openModal(`<div class="mhead"><div><h2>Classement</h2><p class="sub">Les scores de tous ceux qui jouent à cette page.</p></div><button data-act="close">Fermer</button></div>
    <div class="seg"><button data-act="lb" data-arg="week" class="${t==='week'?'on':''}">Défi ${esc(wk)}</button><button data-act="lb" data-arg="career" class="${t==='career'?'on':''}">Carrière</button><button data-act="lb" data-arg="versus" class="${t==='versus'?'on':''}">Versus</button></div>${body}`, true);
  if(N().db && !noLoad) N().loadBoard().then(() => { if($('modal').classList.contains('on') && $('mbox').textContent.includes('Classement')) boardModal(true); }).catch(()=>{});
}
function multiModal(){
  const n = N(), G = n.G;
  let body = '';
  if(n.status==='init') body = `<p>Connexion…</p>`;
  else if(n.status==='off') body = `<p>Le multijoueur marche quand le jeu est ouvert sur claude.ai.</p><p style="color:var(--mute)">Pour jouer avec un pote : partage cette page depuis claude.ai et donne-lui le rôle <b>Contributeur</b> (un simple lecteur ne peut pas envoyer d’actions). Ensuite, l’un crée une partie et l’autre la rejoint depuis ce menu.</p>`;
  else if(G && G.mode==='versus'){
    body = `<div class="card"><h4>Salon versus · code <span class="num">${esc(G.code)}</span></h4>${G.peers.map((p,k) => `<div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${n.peerColor(p,k)}"></span> ${esc(n.peerName(p))}${p.isMe&&p.sameTab?' (toi)':''}${p.presence&&p.presence.role==='host'?' · hôte':''}</div>`).join('')}</div>`;
    if(G.role==='host' && !G.vs) body += `<div class="row" style="align-items:center"><label>Durée <select id="vsDur"><option value="300">5 min</option><option value="600" selected>10 min</option><option value="900">15 min</option></select></label>
      <label>Site <select id="vsSite">${['garage','depot','iceland','desert'].map(s => `<option value="${s}">${esc(DC.SITE[s].name)}</option>`).join('')}</select></label><button class="hot" data-act="mStart" style="background:var(--hot);border-color:var(--hot)">Lancer la partie</button></div>`;
    else body += `<p>${G.vs?'Partie en cours.':'En attente du lancement par l’hôte…'}</p>`;
    body += `<button data-act="mLeave" style="margin-top:8px">Quitter le salon</button>`;
  } else {
    const games = n.openGames();
    body = `<div class="sec">Parties ouvertes</div>${games.length ? games.map(g => `<div class="card"><h4>${g.mode==='versus'?'Versus':'Coop'} · ${esc(g.host)}</h4><div class="meta">${esc(DC.SITE[g.site].name)} · ${g.n} joueur(s)${g.started&&g.mode==='versus'?' · en cours':''}</div><div class="row" style="margin-top:6px"><button data-act="mJoin" data-arg="${esc(g.code)}:${g.mode}">Rejoindre</button></div></div>`).join('') : `<p style="color:var(--mute)">Aucune partie ouverte. Crées-en une : elle apparaîtra ici pour les autres.</p>`}
      <div class="sec">Créer</div>
      <button class="tbtn" data-act="mCoopNew"><b>Nouvelle salle coop</b><span>Une seule salle, une caisse commune. Vous construisez à plusieurs, en direct.</span></button>
      ${DC.main.hasSave('coop')?`<button class="tbtn" data-act="mCoopResume"><b>Reprendre ma salle coop</b><span>Ta dernière salle coop, sauvegardée chez toi.</span></button>`:''}
      <button class="tbtn" data-act="mVersusNew"><b>Salon versus « Marché du cloud »</b><span>Chacun sa salle, un marché de contrats partagé, des sabotages. Le plus riche à la fin gagne.</span></button>`;
  }
  openModal(`<div class="mhead"><div><h2>Multijoueur</h2><p class="sub">En temps réel avec les personnes qui ont la page ouverte.</p></div><button data-act="close">Fermer</button></div>${body}`, true);
}
function netChanged(){ if($('modal').classList.contains('on') && $('mbox').textContent.includes('Multijoueur')) multiModal(); if(!$('title').hidden) titleRender(); }
function versusEnd(results){
  V.halt = true; const me = results.findIndex(r => r.me);
  openModal(`<h2>${me===0?'Victoire !':'Fin de la partie'}</h2><p class="sub">${me>=0?`Tu finis ${me+1}${me===0?'er':'e'} sur ${results.length}.`:''}</p>
    <table class="lbt">${results.map((r,k) => `<tr class="${r.me?'me':''}"><td>${k+1}</td><td>${esc(r.name)}</td><td>${F(r.val)} $</td></tr>`).join('')}</table>
    <div class="row" style="margin-top:12px"><button data-act="mLeave">Quitter</button>${N().G&&N().G.role==='host'?'<button data-act="tMulti">Rejouer (même salon)</button>':''}</div>`, true);
  if(N().G){ N().G.vs = null; N().G.vsKey = null; }
}

// ---------- écran titre ----------
function title(){ V.menu = true; $('title').hidden = false; titleRender(); if(S && S.mode==='career') N().submitCareer(S); }
function titleRender(){
  const has = DC.main.hasSave('career'), p = prog(), stars = DC.MISSIONS.reduce((a,M) => a+(p[M.id]||0),0), wk = DC.weekId(new Date()), W = DC.weekly(wk), ms = N().status;
  $('tbox').innerHTML = `<h1>SURCHAUFFE<b>.</b></h1><p class="sub">Data Center Tycoon · chaque serveur rapporte… et chauffe.</p>
    ${has?`<button class="tbtn hot" data-act="tContinue"><b>Continuer la carrière</b><span>Reprendre là où tu t’es arrêté (gains hors-ligne inclus).</span></button>`:''}
    <button class="tbtn ${has?'':'hot'}" data-act="tNew"><b>${has?'Nouvelle carrière':'Jouer'}</b><span>Du garage à l’orbite, à ton rythme.</span></button>
    <button class="tbtn" data-act="tCampaign"><b>Campagne</b><span>${DC.MISSIONS.length} missions · ${stars}/${DC.MISSIONS.length*3} ★</span></button>
    <button class="tbtn" data-act="tWeekly"><b>Défi de la semaine</b><span>${esc(DC.SITE[W.site].name)} · ${esc(W.mod.name)} · même graine pour tous</span></button>
    <button class="tbtn" data-act="tMulti"><b>Multijoueur</b><span>${ms==='ok'?`Coop ou versus en direct${N().openGames().length?' · '+N().openGames().length+' partie(s) ouverte(s)':''}`:ms==='init'?'Connexion…':'Disponible sur claude.ai'}</span></button>
    <button class="tbtn" data-act="tBoard"><b>Classement</b><span>Défi, carrière et versus</span></button>
    <p style="color:var(--mute);font-size:12px;margin:8px 0 0">Clavier et souris conseillés. Son : boutons ♪ et ♫ en haut.</p>`;
}
function startPlay(withOffline){
  $('title').hidden = true; V.menu = false; V.halt = false; buildBar(); updateTabs(); renderPanes(true);
  DC.audio.init(); DC.audio.music.start();
  if(withOffline){ const r = DC.offline(S, Date.now()); if(r) offlineModal(r); }
}
// fond animé de l'écran titre
(function(){ const c = $('tcv'), x = c.getContext('2d'); let w, h;
  const ids = ['srv','gpu','rack','fan','ac','pc','nas','water','tpu','cont'];
  const fit = () => { const D = Math.min(2, devicePixelRatio||1); w = c.clientWidth; h = c.clientHeight; c.width = w*D; c.height = h*D; x.setTransform(D,0,0,D,0,0); };
  new ResizeObserver(fit).observe(c); fit();
  const draw = t => { if(!$('title').hidden){ t /= 1000; x.fillStyle = '#050a13'; x.fillRect(0,0,w,h); const s = 72;
    for(let j=0;j*s<h+s;j++) for(let i=0;i*s<w+s;i++){ const k = (i*7+j*13)%ids.length, ph = Math.sin(t*.6+i*.7+j*1.3), X = i*s - ((t*12)%s), Y = j*s;
      const T = 40+ph*45; x.fillStyle = DC.tcol(T,.35); x.fillRect(X+2,Y+2,s-4,s-4); x.globalAlpha = .55; DC.drawBlock(x, ids[k], X, Y, s, t, {on:true, T, store:.6, daylight:.7, cold:true}); x.globalAlpha = 1; }
    const g = x.createRadialGradient(w/2,h/2,50,w/2,h/2,Math.max(w,h)*.7); g.addColorStop(0,'rgba(5,10,19,.2)'); g.addColorStop(1,'rgba(5,10,19,.92)'); x.fillStyle = g; x.fillRect(0,0,w,h); }
    requestAnimationFrame(draw); };
  requestAnimationFrame(draw); })();

// ---------- fins de mission / défi ----------
function checkEnds(){
  if(S.mode==='mission' && S.mission && (S.mission.done || S.mission.failed) && !V.ended.m){ V.ended.m = true; V.halt = true; const M = DC.MISSIONS.find(x => x.id===S.mission.id);
    if(S.mission.done){ const p = prog(); p[M.id] = Math.max(p[M.id]||0, S.mission.stars); setProg(p);
      const nxt = DC.MISSIONS[DC.MISSIONS.indexOf(M)+1];
      openModal(`<h2>Mission réussie !</h2><p class="stars" style="font-size:34px;margin:4px 0">${'★'.repeat(S.mission.stars)}${'☆'.repeat(3-S.mission.stars)}</p><p class="sub">${esc(M.boss)} est ravi. Terminé en ${DC.fmtTime(S.mission.time)}${S.mission.stars<3?` (3★ sous ${DC.fmtTime(M.stars[0])})`:''}.</p>
        <div class="row">${nxt?`<button class="hot" data-act="nextMission" data-arg="${M.id}" style="background:var(--hot);border-color:var(--hot)">Mission suivante : ${esc(nxt.name)}</button>`:''}<button data-act="retry" data-arg="${M.id}">Rejouer</button><button data-act="tCampaign">Campagne</button><button data-act="toTitle">Menu</button></div>`, true); }
    else openModal(`<h2>Mission ratée</h2><p class="sub">${esc(S.mission.failed)}</p><div class="row"><button class="hot" data-act="retry" data-arg="${M.id}" style="background:var(--hot);border-color:var(--hot)">Réessayer</button><button data-act="tCampaign">Campagne</button><button data-act="toTitle">Menu</button></div>`, true); }
  if(S.mode==='weekly' && S.weekly && S.weekly.done && !V.ended.w){ V.ended.w = true; V.halt = true; const sc = S.weekly.score, W = DC.weekly(S.weekly.wk);
    N().submitWeekly(S.weekly.wk, sc, W.site, W.mod.name).then(() => N().loadBoard()).then(() => { if(V.ended.w) weeklyEnd(sc); }).catch(()=>{});
    weeklyEnd(sc); }
}
function weeklyEnd(sc){
  const rows = N().board('week', S.weekly.wk), rank = rows.findIndex(r => r.id===N().uid);
  openModal(`<h2>Défi terminé</h2><p class="sub">Score : <b class="num" style="color:var(--gold);font-size:22px">${F(sc)} $</b>${rank>=0?` · ${rank+1}${rank===0?'er':'e'} cette semaine`:''}</p>${boardTable(rows, v => F(v)+' $')}
    <div class="row" style="margin-top:10px"><button class="hot" data-act="retry" style="background:var(--hot);border-color:var(--hot)">Retenter</button><button data-act="toTitle">Menu</button></div>`, true);
}

// ---------- mise à jour par frame ----------
function update(){
  if(!S) return; drain(); checkEnds(); const d = S._d || {}, m = DC.mods(S);
  $('cMoney').textContent = F(S.money)+' $'; $('cMoney').style.color = S.money<0 ? '#ff5a6e' : '';
  $('cNet').textContent = (d.net>=0?'+':'')+F(d.net||0)+' $/s'; $('cNet').style.color = d.net<0 ? '#ff5a6e' : '';
  $('cRp').textContent = F(S.rp); $('cRep').textContent = S.rep.toFixed(0);
  const use = d.demand||0, cap = d.cap||DC.GRID[S.gridLv].cap; $('cKw').textContent = `${use.toFixed(1)}/${cap.toFixed(0)}`; const bar = $('cKwBar'); bar.style.width = Math.min(100,use/cap*100)+'%'; bar.style.background = use>cap ? '#ff5a6e' : use>cap*.85 ? '#ffb020' : '#4fd1ff';
  const tm = d.maxT==null ? 25 : d.maxT; $('cTmax').textContent = tm.toFixed(0)+' °C'; $('cTmax').style.color = tm>=m.throttle ? '#ff5a3c' : tm>60 ? '#ffb020' : '';
  $('cDay').textContent = DC.isDay(S) ? '☀' : '☾'; $('cPrice').textContent = DC.elecPrice(S,m).toFixed(2)+' $/kW'; $('cShares').textContent = S.shares; $('cSharesWrap').style.display = S.shares ? '' : 'none';
  $('cPat').textContent = S.patents||0; $('cPatWrap').style.display = (S.patents || DC.starCount(S)) ? '' : 'none';
  const bn = $('banner'); let bt = '';
  if(S.ev.warn){ const e = DC.EV[S.ev.warn.id]; bt = `⚠ Dans ${Math.ceil(S.ev.warn.t)} s : ${e.name} — ${e.desc}`; }
  else if(S.ev.cur && DC.EV[S.ev.cur.id] && DC.EV[S.ev.cur.id].dur>1){ const e = DC.EV[S.ev.cur.id]; bt = `${e.name} — encore ${Math.ceil(S.ev.cur.t)} s${S.ev.cur.id==='inspect'?(S.ev.cur.ok?' · tout est sous 80 °C ✓':' · raté, une case a dépassé 80 °C'):''}`; }
  else if(S.mouse) bt = `${DC.site(S).shark?'Un requin':'Une souris'} ronge les câbles ! Clique dessus (${Math.ceil(S.mouse.t)} s)`;
  else if(S.atk && S.atk.ddos>0) bt = `Attaque DDoS : chaleur ×1,6 encore ${Math.ceil(S.atk.ddos)} s`;
  else if(S.atk && S.atk.cut>0) bt = `Coupure : capacité électrique ÷2 encore ${Math.ceil(S.atk.cut)} s`;
  bn.textContent = bt; bn.classList.toggle('on', !!bt);
  const tu = DC.TUTO[S.tut], showTu = tu && !S.tutSkip && S.mode==='career'; $('tuto').hidden = !showTu; if(showTu){ $('tutoN').textContent = `${S.tut+1}/${DC.TUTO.length}`; $('tutoT').textContent = tu.t; $('tutoX').textContent = tu.k==='heatmap' ? 'Compris' : 'Passer'; }
  $('dotC').hidden = !(S.offers.some(o => DC.feasible(S,o)) && S.active.length < m.slots);
  $('dotR').hidden = !DC.TECHS.some(t => DC.canTech(S,t.id) && S.rp >= t.cost);
  $('dotB').hidden = !DC.CONS.some(c => (S.patents||0) >= DC.consCost(S,c.id));
  const G = N().G;
  V.cursors = N().cursors();
  V.banner = G && G.mode==='versus' && G.vs && N().waiting() ? `Départ dans ${Math.ceil((G.vs.at-Date.now())/1000)}…` : G && G.mode==='coop' && G.role==='client' && !G.synced ? 'Synchronisation…' : (G && G.mode==='versus' && !S.vs ? 'Salon versus : en attente du lancement' : '');
  document.querySelector('.speed').style.display = G ? 'none' : '';
  renderPanes(false); hud();
  if(!V._bt || performance.now()-V._bt > 400){ V._bt = performance.now(); refreshBar(); }
}
function frame(dt){
  V.t += dt; V.parts = V.parts.filter(p => (p.t -= dt) > 0);
  if(V.shake > 0){ V.shake -= dt; cv.style.transform = `translate(${(Math.random()-.5)*6*V.shake}px,${(Math.random()-.5)*6*V.shake}px)`; } else if(cv.style.transform) cv.style.transform = '';
  DC.R.draw(S, V);
}
})();
