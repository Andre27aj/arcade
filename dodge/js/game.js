// Donkey Dodge — version web. Port fidèle du jeu Pygame (physique par image à 60 i/s, monde 1920×1080),
// plus un mode Solo où les singes sont pilotés par une IA qui vise et accélère avec le score.
(() => {
'use strict';
const W = 1920, H = 1080, FLOOR = 850, STEP = 1000 / 60;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);

/* ---------- Images ---------- */
const IMG = {}, srcs = {back:'back.jpg', platform:'platform.png', monkey:'monkey.png', banana:'banana.png', heart:'heart.png'};
for(let i = 1; i <= 6; i++){ srcs['idle'+i] = `idle${i}.png`; srcs['run'+i] = `run${i}.png`; }
srcs.jump1 = 'jump1.png'; srcs.jump2 = 'jump2.png';
for(const [k, f] of Object.entries(srcs)){ const im = new Image(); im.src = 'img/' + f; IMG[k] = im; }
const ready = im => im.complete && im.naturalWidth > 0;
const ANIM = {idle:['idle1','idle2','idle3','idle4','idle5'], run:['run1','run2','run3','run4','run5'], jump:['jump1','jump2']};

/* ---------- Son ---------- */
const music = new Audio('audio/theme.mp3'); music.loop = true; music.volume = .35;
let musicOn = localStorage.getItem('dd.music') !== '0', AC = null;
function startMusic(){ if(musicOn) music.play().catch(() => {}); }
function toggleMusic(){ musicOn = !musicOn; localStorage.setItem('dd.music', musicOn ? '1' : '0'); musicOn ? startMusic() : music.pause(); }
function sfx(kind){
  try{ AC = AC || new (window.AudioContext || window.webkitAudioContext)(); }catch(_){ return; }
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
  const P = {throw:['triangle', 520, 260, .09, .12], hit:['square', 180, 60, .16, .28], dodge:['sine', 880, 1320, .05, .1], dash:['sawtooth', 300, 900, .04, .08], over:['triangle', 330, 90, .14, .7]}[kind];
  o.type = P[0]; o.frequency.setValueAtTime(P[1], t); o.frequency.exponentialRampToValueAtTime(P[2], t + P[4]);
  g.gain.setValueAtTime(P[3], t); g.gain.exponentialRampToValueAtTime(.0001, t + P[4]); o.start(t); o.stop(t + P[4] + .02);
}

/* ---------- Clavier ---------- */
const keys = new Set(), BLOCK = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space']);

/* ---------- État ---------- */
const PLATFORMS = [{x:790, y:517, w:300, h:20}, {x:1290, y:709, w:300, h:20}, {x:330, y:709, w:300, h:20}];
let G = null, T = 0, screen = 'menu', mode = 'solo', saved = false;

function newGame(m){
  mode = m; T = 0; saved = false;
  G = {
    p:{x:925, y:720, w:80, h:130, vx:0, vy:0, prevY:720, ground:false, touching:null, ignore:[], lives:3, inv:0,
       face:1, state:'idle', frame:0, animC:0, dir:0, moveT:0, dashOk:true, dashCd:0, ghosts:[], ghostT:0},
    L:[{x:-30, y:463, left:true, dir:1}, {x:1750, y:463, left:false, dir:-1}],
    aim:[{on:false, t0:0}, {on:false, t0:0}], lastFire:[-1e9, -1e9],
    bananas:[], score:0, fx:[], shake:0, flash:0,
    ai:[{think:1200, err:0}, {think:1700, err:0}], aiY:463, aiMoveAt:0,
  };
}

/* ---------- Le Guerrier (joueur.py) ---------- */
const ACC = .3, FRIC = .2, GRAV = .7, MINS = 3, MAXS = 12, SPRINT = 20, MAXSPRINT = 60;
const JUMP = -18, JUMP_BONUS = .3, DASH = 200, DASH_CD = 45;
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function updatePlayer(){
  const p = G.p, L = keys.has('ArrowLeft'), R = keys.has('ArrowRight');
  if(p.inv > 0) p.inv--;
  if(p.ghosts.length && ++p.ghostT >= 15){ p.ghosts = []; p.ghostT = 0; }
  if(!p.dashOk && ++p.dashCd >= DASH_CD){ p.dashOk = true; p.dashCd = 0; }
  p.prevY = p.y;

  // animation
  p.state = !p.ground ? 'jump' : Math.abs(p.vx) > .5 ? 'run' : 'idle';
  if(++p.animC >= 8){ p.animC = 0; p.frame = (p.frame + 1) % ANIM[p.state].length; }
  if(p.vx > .5) p.face = 1; else if(p.vx < -.5) p.face = -1;

  // dash (Shift droit dans l'original ; en Solo les deux Shift marchent)
  if((keys.has('ShiftRight') || (mode === 'solo' && keys.has('ShiftLeft'))) && p.dashOk){
    const d = p.vx > .5 ? 1 : p.vx < -.5 ? -1 : R ? 1 : L ? -1 : p.face;
    p.ghosts = [{x:p.x, y:p.y}]; for(let i = 1; i < 5; i++) p.ghosts.push({x:p.x + d * DASH * i / 5, y:p.y});
    p.x += d * DASH; p.dashOk = false; p.dashCd = 0; p.ghostT = 0; p.vx *= .3; sfx('dash');
  }

  // déplacement horizontal + sprint progressif
  if(L) p.vx -= ACC; else if(R) p.vx += ACC; else { if(p.vx > 0) p.vx -= FRIC; else if(p.vx < 0) p.vx += FRIC; }
  const old = p.dir; p.dir = L ? -1 : R ? 1 : 0;
  if(p.dir !== old){ p.moveT = 0; p.vx *= .5; }
  if(p.dir){ p.moveT = Math.min(MAXSPRINT, p.moveT + 1); p.vx += p.dir * ACC; }
  else { if(p.vx > 0) p.vx -= FRIC; else if(p.vx < 0) p.vx += FRIC; if(Math.abs(p.vx) < FRIC) p.vx = 0; p.moveT = 0; }
  const cap = MINS + (MAXS - MINS) * Math.min(1, p.moveT / SPRINT);
  p.vx = Math.max(-cap, Math.min(cap, p.vx));

  // saut : plus on court vite, plus on saute haut
  if(keys.has('ArrowUp') && p.ground){ p.vy = Math.min(-10, JUMP - Math.abs(p.vx) * JUMP_BONUS); p.ground = false; }
  // descendre d'une plateforme
  if(keys.has('ArrowDown') && p.ground && p.touching && p.touching !== 'floor'){ p.ignore.push(p.touching); p.ground = false; p.vy = 1; p.touching = null; }

  p.vy += GRAV; p.x += p.vx; p.y += p.vy;
  if(p.x < 0){ p.x = 0; p.vx = 0; }
  if(p.x + p.w > W){ p.x = W - p.w; p.vx = 0; }
  if(p.y < 0){ p.y = 0; p.vy = 0; }

  // plateformes : on atterrit seulement en tombant d'au-dessus
  p.ground = false; p.touching = null;
  const box = () => ({x:p.x, y:p.y, w:p.w, h:p.h});
  for(const pl of PLATFORMS){
    if(p.ignore.includes(pl)) continue;
    if(p.vy > 0 && overlap(box(), pl) && p.prevY + p.h <= pl.y + 2){ p.y = pl.y - p.h; p.vy = 0; p.ground = true; p.touching = pl; }
  }
  if(p.ignore.length && p.vy >= 0 && !p.ignore.some(pl => overlap(box(), pl))) p.ignore = [];
  if(p.y + p.h >= FLOOR){ p.y = FLOOR - p.h; p.vy = 0; p.ground = true; p.touching = 'floor'; }

  // les lanceurs repoussent le joueur
  for(const l of G.L){ const lr = {x:l.x, y:l.y, w:200, h:200}; if(overlap(box(), lr)) p.x = l.left ? lr.x + lr.w : lr.x - p.w; }
}

/* ---------- Bananes (banane.py + bananeManager.py) ---------- */
const BG = 9.81 * .35 * .05;           // gravité réduite des bananes, par image
const MIN_A = 10, MAX_A = 70, MIN_P = 7, MAX_P = 15, HOLD = 2000;
const perSide = s => G.bananas.filter(b => b.s === s).length;
const maxPerSide = () => mode === 'duel' ? 1 : G.score < 10 ? 1 : G.score < 30 ? 2 : 3;
const cooldown = () => mode === 'duel' ? 500 : Math.max(220, 500 - G.score * 6);
const aimFactor = s => Math.min(T - G.aim[s].t0, HOLD) / HOLD;

function startAim(s){ if(!G.aim[s].on){ G.aim[s].on = true; G.aim[s].t0 = T; } }
function release(s){
  const a = G.aim[s]; if(!a.on) return; a.on = false;
  if(T - G.lastFire[s] < cooldown() || perSide(s) >= maxPerSide()) return;
  const f = Math.min(T - a.t0, HOLD) / HOLD, ang = MIN_A + (MAX_A - MIN_A) * f, pow = MIN_P + (MAX_P - MIN_P) * f;
  const v = Math.random() * 10 - 5, lo = (ang - 10 + v) * .7, hi = (ang + 5 + v) * .7;
  const rad = (lo + Math.random() * (hi - lo)) * Math.PI / 180, sp = pow * .7, l = G.L[s];
  G.bananas.push({s, x:l.x + 100, y:l.y + 200, vx:l.dir * sp * Math.cos(rad), vy:-sp * Math.sin(rad), rot:0});
  G.lastFire[s] = T; sfx('throw');
}

function updateBananas(){
  const p = G.p, pr = {x:p.x + 14, y:p.y + 10, w:p.w - 28, h:p.h - 10}; // boîte un peu plus petite que le dessin : le sprite a des bords vides
  for(let i = G.bananas.length - 1; i >= 0; i--){
    const b = G.bananas[i];
    b.vy += BG; b.x += b.vx * 2.5; b.y += b.vy * 2.5; b.rot += 5;
    if(b.y > H){ G.bananas.splice(i, 1); G.score++; G.fx.push({x:Math.max(60, Math.min(W - 60, b.x)), y:H - 70, t:40, txt:'+1'}); sfx('dodge'); continue; }
    if(p.inv <= 0 && overlap(pr, {x:b.x - 28, y:b.y - 28, w:56, h:56})){
      G.bananas.splice(i, 1); p.lives--; p.inv = 60; G.shake = 14; G.flash = 10; sfx('hit');
      if(p.lives <= 0){ gameOver(); return; }
    }
  }
}

/* ---------- Lanceurs ---------- */
function updateLaunchers(){
  let dy = 0;
  if(mode === 'duel'){ if(keys.has('KeyW')) dy -= 10; if(keys.has('KeyS')) dy += 10; }
  else { // l'IA déplace les lanceurs vers une hauteur choisie au hasard
    if(T > G.aiMoveAt){ G.aiY = 60 + Math.random() * 580; G.aiMoveAt = T + 2500 + Math.random() * 3500; }
    const d = G.aiY - G.L[0].y; if(Math.abs(d) > 6) dy = Math.sign(d) * 6;
  }
  for(const l of G.L) l.y = Math.max(50, Math.min(FLOOR - 200, l.y + dy));
}

/* ---------- IA des singes (Solo) ---------- */
function landing(s, f, ty){ // où passe une banane tirée avec ce dosage quand elle redescend à la hauteur ty
  const l = G.L[s], ang = ((MIN_A + (MAX_A - MIN_A) * f) - 2.5) * .7 * Math.PI / 180, sp = (MIN_P + (MAX_P - MIN_P) * f) * .7;
  let x = l.x + 100, y = l.y + 200, vx = l.dir * sp * Math.cos(ang), vy = -sp * Math.sin(ang);
  for(let t = 0; t < 400; t++){ vy += BG; x += vx * 2.5; y += vy * 2.5; if((vy > 0 && y >= ty) || y > H) return {x, t}; }
  return {x, t:400};
}
function updateAI(){
  const p = G.p, lvl = Math.min(1, G.score / 40);
  for(let s = 0; s < 2; s++){
    const ai = G.ai[s], a = G.aim[s];
    if(!a.on){
      if(T < ai.think || T - G.lastFire[s] < cooldown() || perSide(s) >= maxPerSide()) continue;
      startAim(s); ai.err = (Math.random() < .5 ? -1 : 1) * (100 - 65 * lvl + Math.random() * (180 - 90 * lvl));
      continue;
    }
    // vise là où le Guerrier sera, avec une erreur qui diminue quand le score monte
    const f = aimFactor(s), cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    const hit = landing(s, f, cy), target = cx + p.vx * hit.t * (.15 + .55 * lvl) + ai.err;
    const next = landing(s, Math.min(1, f + .02), cy);
    if((hit.x - target) * (next.x - target) <= 0 || Math.abs(hit.x - target) < 25 || f >= 1){
      release(s); ai.think = T + (1500 - 900 * lvl) * (.6 + Math.random() * .8);
    }
  }
}

/* ---------- Boucle ---------- */
function step(){
  T += STEP;
  updatePlayer(); updateLaunchers();
  if(mode === 'solo') updateAI();
  updateBananas();
  if(!G) return;
  for(let i = G.fx.length - 1; i >= 0; i--) if(--G.fx[i].t <= 0) G.fx.splice(i, 1);
  if(G.shake > 0) G.shake--;
  if(G.flash > 0) G.flash--;
}

function draw(){
  ctx.save();
  if(G && G.shake) ctx.translate((Math.random() - .5) * G.shake, (Math.random() - .5) * G.shake);
  if(ready(IMG.back)) ctx.drawImage(IMG.back, 0, 0, W, H); else { ctx.fillStyle = '#1d3a24'; ctx.fillRect(0, 0, W, H); }
  for(const pl of PLATFORMS) if(ready(IMG.platform)) ctx.drawImage(IMG.platform, pl.x, pl.y - 27, 300, 300);
  if(!G){ ctx.restore(); return; }

  // lanceurs (le gauche est retourné pour regarder vers le centre)
  for(const l of G.L){ if(!ready(IMG.monkey)) continue; ctx.save(); if(l.left){ ctx.translate(l.x + 200, l.y); ctx.scale(-1, 1); ctx.drawImage(IMG.monkey, 0, 0, 200, 200); } else ctx.drawImage(IMG.monkey, l.x, l.y, 200, 200); ctx.restore(); }

  // jauges de visée au-dessus de chaque singe
  for(let s = 0; s < 2; s++) if(G.aim[s].on){ const f = aimFactor(s), l = G.L[s], x = s ? W - 230 : 30, y = Math.max(16, l.y - 24);
    ctx.fillStyle = '#0009'; ctx.fillRect(x, y, 200, 16); ctx.fillStyle = `rgb(255,${Math.round(255 * (1 - f))},0)`; ctx.fillRect(x + 2, y + 2, 196 * f, 12); }

  // bananes
  for(const b of G.bananas){ if(!ready(IMG.banana)) continue; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(-b.rot * Math.PI / 180); ctx.drawImage(IMG.banana, -40, -40, 80, 80); ctx.restore(); }

  // traînée du dash puis Guerrier (clignote pendant l'invincibilité)
  const p = G.p, im = IMG[ANIM[p.state][p.frame % ANIM[p.state].length]];
  const drawP = (x, y, a) => { if(!ready(im)) return; ctx.save(); ctx.globalAlpha = a; if(p.face < 0){ ctx.translate(x + p.w, y); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, p.w, p.h); } else ctx.drawImage(im, x, y, p.w, p.h); ctx.restore(); };
  if(p.ghosts.length){ const af = 1 - p.ghostT / 15; p.ghosts.forEach((g, i) => drawP(g.x, g.y, .7 * af * (i + 1) / p.ghosts.length)); }
  if(!(p.inv > 0) || p.inv % 18 >= 9) drawP(p.x, p.y, 1);
  if(!p.dashOk){ const x = p.x + p.w / 2 - 30; ctx.fillStyle = '#646464'; ctx.fillRect(x, p.y - 22, 60, 10); ctx.fillStyle = '#00c8ff'; ctx.fillRect(x, p.y - 22, 60 * p.dashCd / DASH_CD, 10); }

  // +1 qui montent
  ctx.font = '44px "Lilita One", sans-serif'; ctx.textAlign = 'center';
  for(const f of G.fx){ ctx.globalAlpha = Math.min(1, f.t / 20); ctx.fillStyle = '#f4d222'; ctx.fillText(f.txt, f.x, f.y - (40 - f.t) * 2); }
  ctx.globalAlpha = 1; ctx.restore();

  // interface
  if(G.flash){ ctx.fillStyle = `rgba(255,40,40,${G.flash / 30})`; ctx.fillRect(0, 0, W, H); }
  for(let i = 0; i < 3; i++){ if(!ready(IMG.heart)) break; ctx.globalAlpha = i < p.lives ? 1 : .2; ctx.drawImage(IMG.heart, 30 + i * 64, 70, 54, 54); }
  ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.font = '64px "Lilita One", sans-serif'; ctx.lineJoin = 'round';
  ctx.lineWidth = 10; ctx.strokeStyle = '#c1440e'; ctx.strokeText('Score : ' + G.score, W / 2, 82); ctx.fillStyle = '#f4d222'; ctx.fillText('Score : ' + G.score, W / 2, 82);
  ctx.font = '26px Barlow, sans-serif'; ctx.fillStyle = '#fff6dccc';
  ctx.fillText(mode === 'solo' ? `Solo · jusqu'à ${maxPerSide() * 2} bananes en l'air` : 'Duel · Q / D tirer · Z / S lanceurs', W / 2, 122);
}

let last = performance.now(), acc = 0;
function frame(now){
  acc += Math.min(250, now - last); last = now;
  if(screen === 'play'){ while(acc >= STEP && screen === 'play'){ step(); acc -= STEP; } } else acc = 0;
  draw(); requestAnimationFrame(frame);
}

/* ---------- Écrans ---------- */
function show(id){ document.querySelectorAll('.ov').forEach(o => o.classList.toggle('on', o.id === 'o-' + id)); }
function go(where){
  if(where === 'solo' || where === 'duel'){ newGame(where); screen = 'play'; show(null); startMusic(); keys.clear(); if(document.activeElement) document.activeElement.blur(); return; }
  if(where === 'again'){ saveScore(); go(mode); return; }
  if(where === 'menu'){ if(screen === 'over') saveScore(); screen = 'menu'; G = null; show('menu'); return; }
  if(where === 'rules'){ screen = 'rules'; show('rules'); return; }
  if(where === 'scores'){ screen = 'scores'; show('scores'); renderBoard(); }
}
function pause(on){ if(screen !== 'play' && screen !== 'pause') return; screen = on ? 'pause' : 'play'; show(on ? 'pause' : null); keys.clear(); }

function gameOver(){
  screen = 'over'; sfx('over'); keys.clear();
  $('ovScore').textContent = `${G.score} banane${G.score > 1 ? 's' : ''} esquivée${G.score > 1 ? 's' : ''}`;
  const best = local().filter(r => r.m === mode)[0];
  $('ovSub').textContent = best && best.s >= G.score ? `Record ${mode === 'solo' ? 'Solo' : 'Duel'} sur cet appareil : ${best.s}` : 'Nouveau record sur cet appareil !';
  $('pseudo').value = localStorage.getItem('dd.name') || '';
  show('over'); setTimeout(() => $('pseudo').focus(), 50);
  if(mode === 'solo') submitOnline(G.score);
}

/* ---------- Classements ---------- */
const local = () => { try{ return JSON.parse(localStorage.getItem('dd.scores') || '[]'); }catch(_){ return []; } };
function saveScore(){
  if(saved || !G) return; saved = true;
  const n = ($('pseudo').value.trim().replace(/[^\p{L}\p{N} _-]/gu, '') || 'Anonyme').slice(0, 15);
  localStorage.setItem('dd.name', n === 'Anonyme' ? '' : n);
  const rows = local(); rows.push({n, s:G.score, m:mode, d:new Date().toISOString()});
  rows.sort((a, b) => b.s - a.s); localStorage.setItem('dd.scores', JSON.stringify(rows.slice(0, 30)));
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lbTab = 'local';
async function renderBoard(){
  document.querySelectorAll('#lbtabs button').forEach(b => b.classList.toggle('on', b.dataset.lb === lbTab));
  const el = $('lbbody');
  if(lbTab === 'local'){
    const rows = local().slice(0, 10);
    el.innerHTML = rows.length ? `<table class="lb">${rows.map((r, i) => `<tr><td>${i + 1}.</td><td>${esc(r.n)}</td><td>${r.m === 'duel' ? 'Duel' : 'Solo'}</td><td>${new Date(r.d).toLocaleDateString('fr-FR')}</td><td>${r.s}</td></tr>`).join('')}</table>` : '<p>Pas encore de score. À toi de jouer !</p>';
    return;
  }
  el.innerHTML = '<p>Chargement…</p>';
  const net = await NET(); if(lbTab !== 'online') return;
  if(!net){ el.innerHTML = '<p>Le classement en ligne marche quand le jeu est ouvert sur claude.ai.</p>'; return; }
  try{
    const snap = await net.db.collection('lbd').limit(300).get();
    const rows = snap.docs.map(d => ({id:d.id, v:+(d.data() || {}).best || 0})).filter(r => r.v > 0).sort((a, b) => b.v - a.v).slice(0, 10);
    let names = {}; try{ names = await net.user.profiles(rows.map(r => r.id)) || {}; }catch(_){}
    el.innerHTML = rows.length ? `<table class="lb">${rows.map((r, i) => `<tr><td>${i + 1}.</td><td>${esc((names[r.id] && names[r.id].name) || 'Joueur')}${r.id === net.uid ? ' (toi)' : ''}</td><td>${r.v}</td></tr>`).join('')}</table>` : '<p>Personne n’a encore de score en ligne.</p>';
  }catch(_){ el.innerHTML = '<p>Classement en ligne indisponible pour le moment.</p>'; }
}
let netP = null;
function NET(){
  if(netP) return netP;
  netP = (async () => { const c = globalThis.claude; if(!c || typeof c.use !== 'function') return null;
    try{ const [db, user] = await Promise.all([c.use('db'), c.use('user')]); if(!db || !user) return null; const uid = await user.id(); return uid ? {db, user, uid} : null; }catch(_){ return null; } })();
  return netP;
}
async function submitOnline(score){
  const net = await NET(); if(!net || score <= 0) return;
  try{ const ref = net.db.doc('lbd/' + net.uid), snap = await ref.get(), d = snap.exists ? (snap.data() || {}) : {};
    await ref.set({best:Math.max(+d.best || 0, score), games:(+d.games || 0) + 1, at:new Date().toISOString()}); }catch(e){ console.warn(e); }
}

/* ---------- Événements ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if(b){ go(b.dataset.go); return; }
  const t = e.target.closest('[data-lb]'); if(t){ lbTab = t.dataset.lb; renderBoard(); }
});
addEventListener('keydown', e => {
  if(e.target.id === 'pseudo'){ if(e.key === 'Enter'){ e.preventDefault(); go('again'); } else if(e.key === 'Escape') go('menu'); return; }
  if(BLOCK.has(e.code)) e.preventDefault();
  if(e.code === 'KeyM'){ toggleMusic(); return; }
  if(e.code === 'Escape'){ if(screen !== 'menu') go('menu'); return; }
  if(screen === 'menu' && e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))){ go('solo'); return; }
  if(e.code === 'Space' && (screen === 'play' || screen === 'pause')){ pause(screen === 'play'); return; }
  if(screen !== 'play' || e.repeat) return;
  keys.add(e.code);
  if(mode === 'duel'){ if(e.code === 'KeyA') startAim(0); if(e.code === 'KeyD') startAim(1); }
});
addEventListener('keyup', e => {
  keys.delete(e.code);
  if(screen === 'play' && mode === 'duel'){ if(e.code === 'KeyA') release(0); if(e.code === 'KeyD') release(1); }
});
addEventListener('blur', () => { keys.clear(); if(screen === 'play') pause(true); });
document.addEventListener('visibilitychange', () => { if(document.hidden && screen === 'play') pause(true); });

// accès pour les tests automatiques
window.DD = {newGame, step, keys, go, get G(){ return G; }, get screen(){ return screen; }, set screen(v){ screen = v; }};
requestAnimationFrame(frame);
})();
