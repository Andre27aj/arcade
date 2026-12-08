// Pump Empire — rendu canvas
var PE = globalThis.PE || (globalThis.PE = {});
(function(){
const I = PE.I;
let cv, c, W=0, H=0, DPR=1, cs=48, ox=0, oy=0;
function rr(x,y,w,h,r,f){ c.fillStyle=f; c.beginPath(); c.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2))); c.fill(); }
function circ(x,y,r,f){ c.fillStyle=f; c.beginPath(); c.arc(x,y,Math.max(0,r),0,7); c.fill(); }
function txt(s,x,y,size,col,w){ c.fillStyle=col; c.font=`${w||700} ${size}px "Barlow Condensed",sans-serif`; c.textAlign='center'; c.textBaseline='middle'; c.fillText(s,x,y); }
function plate(x,y,r,col){ circ(x,y,r,col||'#1a1a1f'); circ(x,y,r*.35,'#55555f'); }

// ---------- équipement ----------
function drawItem(ctx,id,x,y,w,h,t,st){
  const prev=c; c=ctx; st=st||{}; const s=Math.min(w,h), cx=x+w/2, cy=y+h/2, on=!st.off, p=s*.08;
  c.save(); c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.roundRect(x+p+2,y+p+4,w-2*p,h-2*p,6); c.fill();
  const X=x+p, Y=y+p, Wd=w-2*p, Hd=h-2*p;
  switch(id){
    case 'dumb': rr(X,Y+Hd*.15,Wd,Hd*.7,6,'#3a3f4a'); for(let k=0;k<3;k++){ const yy=Y+Hd*(.3+k*.2); rr(X+Wd*.15,yy-2,Wd*.7,4,2,'#9aa4b5'); plate(X+Wd*.18,yy,s*.07); plate(X+Wd*.82,yy,s*.07); } break;
    case 'tread': rr(X,Y,Wd,Hd,8,'#2a2f3a'); rr(X+Wd*.18,Y+Hd*.12,Wd*.64,Hd*.8,4,'#14161c'); c.strokeStyle='#3a3f4a'; c.lineWidth=2; for(let k=0;k<8;k++){ const yy=Y+Hd*.12+((k*Hd*.1+(on&&st.busy?t*Hd*.6:0))%(Hd*.8)); c.beginPath(); c.moveTo(X+Wd*.2,yy); c.lineTo(X+Wd*.8,yy); c.stroke(); } rr(X+Wd*.1,Y,Wd*.8,Hd*.1,3,'#4f5b73'); circ(cx,Y+Hd*.05,s*.06,on?'#5ee08a':'#7a2030'); break;
    case 'bench': rr(X+Wd*.25,Y+Hd*.35,Wd*.5,Hd*.3,6,'#b5523b'); rr(X+Wd*.05,Y+Hd*.47,Wd*.9,Hd*.06,2,'#c9ced8'); plate(X+Wd*.1,cy,s*.32); plate(X+Wd*.9,cy,s*.32); break;
    case 'bike': rr(X+Wd*.3,Y+Hd*.1,Wd*.4,Hd*.8,8,'#3f8f6a'); circ(cx,Y+Hd*.75,s*.18,'#22262e'); rr(X+Wd*.15,Y+Hd*.15,Wd*.7,Hd*.08,3,'#9aa4b5'); break;
    case 'calf': rr(X+Wd*.1,Y+Hd*.2,Wd*.8,Hd*.6,6,'#7a6aa8'); rr(X+Wd*.25,Y+Hd*.1,Wd*.5,Hd*.15,4,'#4a3a78'); plate(cx,Y+Hd*.7,s*.12); break;
    case 'bag': { const sw=on&&st.busy?Math.sin(t*6)*s*.06:0; rr(cx-s*.02,Y,s*.04,Hd*.3,1,'#777'); circ(cx+sw,cy+s*.05,s*.3,'#a83a3a'); circ(cx+sw,cy+s*.05,s*.2,'#c24a4a'); break; }
    case 'cable': rr(X,Y,Wd*.18,Hd,4,'#5a7a9a'); rr(X+Wd*.82,Y,Wd*.18,Hd,4,'#5a7a9a'); c.strokeStyle='#cfd8e6'; c.lineWidth=1.5; c.beginPath(); c.moveTo(X+Wd*.15,Y+Hd*.3); c.lineTo(cx,cy); c.lineTo(X+Wd*.85,Y+Hd*.3); c.stroke(); rr(X+Wd*.4,Y+Hd*.7,Wd*.2,Hd*.15,3,'#2a2f3a'); break;
    case 'press': rr(X,Y,Wd,Hd,8,'#4a3a22'); c.save(); c.translate(cx,cy); c.rotate(-.5); rr(-Wd*.15,-Hd*.45,Wd*.3,Hd*.9,6,'#8a6a3a'); c.restore(); plate(X+Wd*.25,Y+Hd*.25,s*.13); plate(X+Wd*.75,Y+Hd*.75,s*.13); break;
    case 'smith': rr(X,Y,Wd*.1,Hd,3,'#6a6a7a'); rr(X+Wd*.9,Y,Wd*.1,Hd,3,'#6a6a7a'); rr(X,Y,Wd,Hd*.06,3,'#6a6a7a'); { const by=Y+Hd*(.45+(on&&st.busy?Math.sin(t*3)*.15:0)); rr(X,by,Wd,Hd*.05,2,'#c9ced8'); } rr(X+Wd*.3,Y+Hd*.6,Wd*.4,Hd*.3,5,'#3a3a45'); break;
    case 'rack': rr(X+Wd*.05,Y+Hd*.05,Wd*.08,Hd*.9,2,'#d6a02a'); rr(X+Wd*.87,Y+Hd*.05,Wd*.08,Hd*.9,2,'#d6a02a'); rr(X+Wd*.05,Y+Hd*.05,Wd*.9,Hd*.05,2,'#d6a02a'); { const by=Y+Hd*(.35+(on&&st.busy?Math.abs(Math.sin(t*2.2))*.3:0)); rr(X,by,Wd,Hd*.05,2,'#c9ced8'); plate(X+Wd*.06,by+Hd*.025,s*.16,'#c0392b'); plate(X+Wd*.94,by+Hd*.025,s*.16,'#c0392b'); } break;
    case 'row': rr(X+Wd*.4,Y,Wd*.2,Hd,4,'#3a7a8a'); circ(cx,Y+Hd*.12,s*.25,'#22262e'); rr(X+Wd*.3,Y+Hd*(.45+(on&&st.busy?Math.sin(t*3)*.15:0)),Wd*.4,Hd*.12,4,'#1a1a1f'); break;
    case 'dead': rr(X,Y,Wd,Hd,4,'#8a5a32'); rr(X+Wd*.25,Y+Hd*.05,Wd*.5,Hd*.9,2,'#a87040'); { const lift=on&&st.busy?Math.abs(Math.sin(t*1.8))*Hd*.08:0; rr(X+Wd*.02,cy-2-lift,Wd*.96,4,2,'#c9ced8'); plate(X+Wd*.1,cy-lift,s*.2,'#2a5aa8'); plate(X+Wd*.9,cy-lift,s*.2,'#2a5aa8'); } break;
    case 'kettle': rr(X,Y+Hd*.1,Wd,Hd*.8,6,'#2a2f3a'); for(let k=0;k<3;k++){ const kx=X+Wd*(.2+k*.3), ky=Y+Hd*.55, b=on&&st.busy&&k===1?Math.abs(Math.sin(t*3))*Hd*.15:0; c.strokeStyle='#8a8f9a'; c.lineWidth=Math.max(1.5,s*.04); c.beginPath(); c.arc(kx,ky-s*.1-b,s*.07,Math.PI,0); c.stroke(); circ(kx,ky-b,s*.11,['#3a3a42','#c0392b','#2a5aa8'][k]); } break;
    case 'pull': rr(X+Wd*.08,Y,Wd*.1,Hd,3,'#5a5f6a'); rr(X+Wd*.82,Y,Wd*.1,Hd,3,'#5a5f6a'); rr(X+Wd*.05,Y+Hd*.12,Wd*.9,Hd*.08,3,'#c9ced8'); rr(X+Wd*.3,Y+Hd*.75,Wd*.4,Hd*.12,3,'#2a2f3a'); break;
    case 'stair': rr(X,Y,Wd,Hd,8,'#22303f'); for(let k=0;k<6;k++){ const yy=Y+Hd*.1+((k*Hd*.14+(on&&st.busy?t*Hd*.3:0))%(Hd*.8)); rr(X+Wd*.15,yy,Wd*.7,Hd*.08,2,'#3a5a7a'); } rr(X+Wd*.05,Y,Wd*.9,Hd*.08,3,'#5a7a9a'); circ(cx,Y+Hd*.04,s*.05,on?'#5ee08a':'#7a2030'); break;
    case 'hack': rr(X,Y,Wd,Hd,8,'#3a2a22'); c.save(); c.translate(cx,cy); c.rotate(.6); rr(-Wd*.12,-Hd*.42,Wd*.24,Hd*.84,6,'#7a4a3a'); rr(-Wd*.3,-Hd*.1+(on&&st.busy?Math.sin(t*2.5)*Hd*.1:0),Wd*.6,Hd*.12,4,'#c9ced8'); c.restore(); plate(X+Wd*.2,Y+Hd*.8,s*.12); plate(X+Wd*.8,Y+Hd*.2,s*.12); break;
    case 'ring': rr(X,Y,Wd,Hd,6,'#5a1a1a'); rr(X+Wd*.06,Y+Hd*.06,Wd*.88,Hd*.88,4,'#2a4a8a'); c.strokeStyle='#f6f1ea'; c.lineWidth=Math.max(1,s*.015); for(const k of [.1,.16]){ c.strokeRect(X+Wd*k,Y+Hd*k,Wd*(1-2*k),Hd*(1-2*k)); } for(const [px,py] of [[.06,.06],[.94,.06],[.06,.94],[.94,.94]]) circ(X+Wd*px,Y+Hd*py,s*.04,['#c0392b','#2a5aa8','#2a5aa8','#c0392b'][(px>.5)+(py>.5)*2]); break;
    case 'shop': rr(X,Y+Hd*.1,Wd,Hd*.8,6,'#1e3a28'); for(let k=0;k<5;k++) rr(X+Wd*(.06+k*.18),Y+Hd*.22,Wd*.12,Hd*.38,3,['#ffd166','#5ee08a','#ff8ad8','#4fd1ff','#ff8a3d'][k]); rr(X,Y+Hd*.66,Wd,Hd*.2,4,'#2f6b4a'); break;
    case 'studio': rr(X,Y,Wd,Hd,8,'#2a2236'); for(let i=0;i<4;i++) for(let j=0;j<2;j++) rr(X+Wd*(.08+i*.23),Y+Hd*(.18+j*.42),Wd*.16,Hd*.3,4,['#c49bff','#ff8ad8','#4fd1ff','#5ee08a'][(i+j)%4]); if(on) { c.globalAlpha=.25+.15*Math.sin(t*4); rr(X,Y,Wd,Hd,8,'#c49bff'); c.globalAlpha=1; } break;
    case 'sauna': rr(X,Y,Wd,Hd,6,'#6a4422'); for(let k=0;k<5;k++) rr(X+Wd*.06,Y+Hd*(.08+k*.18),Wd*.88,Hd*.12,2,'#c9965a'); circ(cx,cy,s*.12,'#3a3a42'); if(on) for(let k=0;k<3;k++){ c.globalAlpha=.35; circ(cx+(k-1)*s*.1,cy-s*.15-((t*12+k*7)%(s*.25)),s*.05,'#f0e6da'); c.globalAlpha=1; } break;
    case 'pbox': rr(X,Y,Wd,Hd,6,'#3a2414'); rr(X+Wd*.05,Y+Hd*.1,Wd*.9,Hd*.8,5,'#ff8a3d'); rr(X+Wd*.1,Y+Hd*.2,Wd*.35,Hd*.6,4,'#2a1a10'); plate(X+Wd*.72,cy,s*.2,'#2a2a2f'); txt('1:1',X+Wd*.27,cy,Math.max(7,s*.22),'#ffd166'); break;
    case 'chalk': rr(X+Wd*.2,Y+Hd*.4,Wd*.6,Hd*.5,6,'#4a4a52'); circ(cx,Y+Hd*.35,s*.3,'#9a9aa2'); circ(cx,Y+Hd*.35,s*.24,'#f4f4f4'); break;
    case 'tv': rr(X+Wd*.05,Y+Hd*.2,Wd*.9,Hd*.6,4,'#111'); { const g=on?['#2a5aa8','#5ee08a','#ff6a2a'][Math.floor(t*.7)%3]:'#223'; rr(X+Wd*.1,Y+Hd*.25,Wd*.8,Hd*.5,3,g); } rr(cx-Wd*.05,Y+Hd*.8,Wd*.1,Hd*.12,2,'#333'); break;
    case 'mural': rr(X,Y+Hd*.1,Wd,Hd*.8,4,'#1a1420'); for(let k=0;k<5;k++){ c.fillStyle=['#ff5d8f','#ffd166','#4fd1ff','#5ee08a','#ff8a3d'][k]; c.beginPath(); c.ellipse(X+Wd*(.12+k*.19),cy+Math.sin(k*2)*Hd*.12,Wd*.1,Hd*.22,k,0,7); c.fill(); } txt('PUMP',cx,cy,Math.max(8,s*.32),'#fff'); break;
    case 'trophy': rr(X+Wd*.1,Y+Hd*.05,Wd*.8,Hd*.9,5,'#2a2018'); rr(X+Wd*.16,Y+Hd*.1,Wd*.68,Hd*.8,3,'rgba(200,230,255,.15)'); circ(cx,Y+Hd*.38,s*.14,'#ffd166'); rr(cx-s*.04,Y+Hd*.48,s*.08,Hd*.18,2,'#d4a52a'); rr(cx-s*.12,Y+Hd*.66,s*.24,Hd*.08,2,'#d4a52a'); break;
    case 'legend': rr(X,Y,Wd,Hd,6,'#3a3020'); rr(X+Wd*.02,cy-3,Wd*.96,6,3,'#ffe9a0'); for(const k of [.12,.22,.78,.88]) plate(X+Wd*k,cy,s*.3,'#d4a52a'); break;
    case 'desk': rr(X,Y+Hd*.2,Wd,Hd*.7,6,'#e9b872'); rr(X+Wd*.06,Y+Hd*.28,Wd*.88,Hd*.18,3,'#c9965a'); rr(X+Wd*.62,Y,Wd*.2,Hd*.35,3,'#2a2f3a'); rr(X+Wd*.64,Y+Hd*.04,Wd*.16,Hd*.24,2,on?'#4fd1ff':'#334'); break;
    case 'locker': for(let i=0;i<4;i++) for(let j=0;j<2;j++){ rr(X+i*Wd/4+2,Y+j*Hd/2+2,Wd/4-4,Hd/2-4,3,'#6a8ab0'); rr(X+i*Wd/4+Wd/8-3,Y+j*Hd/2+Hd/4-1,6,2,1,'#c9d4e6'); } break;
    case 'shower': rr(X,Y,Wd,Hd,4,'#cfe9f0'); for(let i=0;i<4;i++) for(let j=0;j<6;j++) rr(X+i*Wd/4+1,Y+j*Hd/6+1,Wd/4-2,Hd/6-2,1,'#a8d8e6'); circ(cx,Y+Hd*.2,s*.12,'#7a8a9a'); if(on&&st.busy) for(let k=0;k<5;k++) circ(cx+(k-2)*s*.06,Y+Hd*.3+((t*60+k*13)%(Hd*.5)),1.5,'#4fd1ff'); break;
    case 'bar': rr(X,Y+Hd*.15,Wd,Hd*.7,6,'#3a2a20'); rr(X,Y+Hd*.15,Wd,Hd*.18,6,'#ff8a3d'); for(let k=0;k<4;k++) rr(X+Wd*(.12+k*.2),Y+Hd*.45,Wd*.08,Hd*.32,3,['#ff8ad8','#ffd166','#5ee08a','#4fd1ff'][k]); break;
    case 'mirror': { const g=c.createLinearGradient(X,Y,X+Wd,Y+Hd); g.addColorStop(0,'#9ab0c8'); g.addColorStop(.5,'#eef6ff'); g.addColorStop(1,'#8aa0b8'); rr(X,Y,Wd,Hd,4,'#6a7a8a'); rr(X+3,Y+3,Wd-6,Hd-6,3,g); c.strokeStyle='rgba(255,255,255,.8)'; c.lineWidth=2; c.beginPath(); c.moveTo(X+Wd*.3,Y+Hd*.2); c.lineTo(X+Wd*.15,Y+Hd*.45); c.stroke(); break; }
    case 'fount': rr(X+Wd*.2,Y+Hd*.1,Wd*.6,Hd*.8,8,'#d0dae6'); circ(cx,Y+Hd*.35,s*.18,'#4fd1ff'); circ(cx,Y+Hd*.35,s*.08,'#bdf0ff'); break;
    case 'plant': rr(cx-s*.16,cy+s*.05,s*.32,s*.3,4,'#8a5a32'); for(let k=0;k<6;k++){ const a=k*1.05+Math.sin(t+k)*.08; c.fillStyle=k%2?'#5ee08a':'#3aa86a'; c.beginPath(); c.ellipse(cx+Math.cos(a)*s*.14,cy-s*.05+Math.sin(a)*s*.14,s*.14,s*.06,a,0,7); c.fill(); } break;
    case 'speak': rr(X+Wd*.15,Y+Hd*.05,Wd*.7,Hd*.9,6,'#1a1a22'); { const b=on?1+Math.max(0,Math.sin(t*9))*.12:1; circ(cx,Y+Hd*.62,s*.22*b,'#3a3a45'); circ(cx,Y+Hd*.62,s*.09,'#555'); circ(cx,Y+Hd*.25,s*.09,'#3a3a45'); } break;
    case 'neon': rr(X,Y+Hd*.2,Wd,Hd*.6,6,'#1a0a14'); c.shadowColor='#ff5d8f'; c.shadowBlur=on?10+Math.sin(t*5)*4:0; txt('NO PAIN',cx,cy,Math.max(8,s*.2),'#ff8ab0'); c.shadowBlur=0; break;
    case 'statue': rr(X+Wd*.15,Y+Hd*.7,Wd*.7,Hd*.25,4,'#5a5a62'); circ(cx,Y+Hd*.2,s*.1,'#c9b27a'); rr(cx-s*.14,Y+Hd*.28,s*.28,Hd*.4,6,'#b89a5a'); for(const k of [-1,1]){ c.save(); c.translate(cx+k*s*.14,Y+Hd*.32); c.rotate(k*-.9); rr(-s*.05,-s*.22,s*.1,s*.24,4,'#c9b27a'); circ(0,-s*.22,s*.08,'#c9b27a'); c.restore(); } break;
  }
  c.restore(); c=prev;
}
PE.drawItem=drawItem;

// ---------- personnages ----------
const SKIN=['#f1d1b5','#d9a77e','#a8744c','#7a4e2e','#e8c39e'];
function person(x,y,size,col,id,t,moving,pose){
  const r=cs*.18*size, bob=moving?Math.sin(t*12+id)*cs*.03:0;
  circ(x,y+r*.9,r*.9,'rgba(0,0,0,.25)');
  rr(x-r,y-r*.6+bob,r*2,r*1.6,r*.8,col);
  if(pose==='lift'){ const u=Math.abs(Math.sin(t*2.5+id))*r*.8; rr(x-r*1.4,y-r*.9-u+bob,r*2.8,r*.22,r*.1,'#c9ced8'); }
  circ(x,y-r*.85+bob,r*.62,SKIN[id%SKIN.length]);
  circ(x,y-r*1.15+bob,r*.5,['#2a1a10','#4a3020','#111','#7a5a30','#c9a060'][id%5]);
}
function bubble(x,y,s,col){ c.font='500 11px "IBM Plex Sans",sans-serif'; const w=Math.min(200,c.measureText(s).width+12); rr(x-w/2,y-22,w,18,8,col||'rgba(255,255,255,.95)'); c.beginPath(); c.moveTo(x-4,y-4); c.lineTo(x+4,y-4); c.lineTo(x,y+2); c.fill(); c.fillStyle='#1a1a22'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(s.length>34?s.slice(0,33)+'…':s,x,y-13); }

// ---------- vue ----------
function resize(canvas){ cv=canvas; c=cv.getContext('2d'); DPR=Math.min(2,window.devicePixelRatio||1); W=cv.clientWidth; H=cv.clientHeight; cv.width=W*DPR; cv.height=H*DPR; }
function layout(S){ const pad=30; cs=Math.max(16,Math.min(64,(W-pad*2)/(S.w+1),(H-pad*2)/(S.h+1))); ox=(W-cs*S.w)/2+cs*.3; oy=(H-cs*S.h)/2; }
const tile = (S,x,y) => ({x:ox+x*cs, y:oy+y*cs});
function at(S,px,py){ layout(S); const x=Math.floor((px-ox)/cs), y=Math.floor((py-oy)/cs); return {x, y, in:PE.inb(S,x,y)}; }
function clientAt(S,px,py){ layout(S); let best=null, bd=1e9; for(const cl of S.clients){ const X=ox+(cl.x+.5)*cs, Y=oy+(cl.y+.5)*cs, d=Math.hypot(px-X,py-Y); if(d<cs*.4*PE.A[cl.a].size && d<bd){ bd=d; best=cl; } } return best; }

function draw(S,V){
  if(!c) return; const t=V.t; c.setTransform(DPR,0,0,DPR,0,0); c.clearRect(0,0,W,H); layout(S);
  const d=S._d||{}, L=PE.layout(S), ev=S.ev.cur&&S.ev.cur.id;
  // murs
  rr(ox-cs*.3,oy-cs*.3,cs*S.w+cs*.6,cs*S.h+cs*.6,10,'#2a2230');
  // sol
  for(let y=0;y<S.h;y++) for(let x=0;x<S.w;x++){ const p=tile(S,x,y), i=y*S.w+x; rr(p.x+.5,p.y+.5,cs-1,cs-1,2,(x+y)%2?'#22252c':'#1e2128');
    const dt=S.dirt[i]||0; if(dt>2){ c.fillStyle=V.dirtMap?`rgba(${120+dt},${90+dt*.5|0},30,${Math.min(.85,dt/80)})`:`rgba(110,140,60,${Math.min(.45,dt/150)})`; c.beginPath(); c.ellipse(p.x+cs*(.3+((i*37)%40)/100),p.y+cs*(.4+((i*53)%30)/100),cs*.28*Math.min(1,dt/40+.3),cs*.18*Math.min(1,dt/40+.3),i%3,0,7); c.fill(); }
    if(V.dirtMap && cs>28 && dt>5) txt(Math.round(dt),p.x+cs/2,p.y+cs/2,cs*.26,'#ffe9c0'); }
  // porte
  { const p=tile(S,0,S.h-2); rr(ox-cs*.32,p.y+2,cs*.36,cs-4,3,'#5ee08a'); rr(p.x+2,p.y+cs*.2,cs*.8,cs*.6,4,'rgba(94,224,138,.18)'); if(cs>26) txt('ENTRÉE',p.x+cs*.42,p.y+cs*.5,Math.max(7,cs*.15),'#bdf5c4'); }
  // équipements
  for(const it of S.items){ if(V.moving===it.uid) continue; const def=I[it.id], p=tile(S,it.x,it.y), w=def.size[0]*cs, h=def.size[1]*cs;
    const off=it.broken||(ev==='outage'&&def.power);
    drawItem(c,it.id,p.x,p.y,w,h,t,{off, busy:!!it.user});
    for(let k=1;k<it.lvl;k++) circ(p.x+cs*.15+(k-1)*cs*.14,p.y+cs*.15,cs*.05,'#ffd166');
    if(it.broken){ rr(p.x+w/2-cs*.32,p.y+h/2-cs*.14,cs*.64,cs*.28,6,Math.sin(t*6)>0?'#ff5a6e':'#a02838'); txt('PANNE',p.x+w/2,p.y+h/2+1,cs*.16,'#fff'); }
    else if(it.squat){ rr(p.x+w/2-cs*.25,p.y-cs*.1,cs*.5,cs*.34,6,Math.sin(t*8)>0?'#ffb020':'#a06a10'); txt('📱',p.x+w/2,p.y+cs*.07,cs*.2,'#000'); }
    else if(it.wear>75 && cs>22){ circ(p.x+w-cs*.15,p.y+h-cs*.15,cs*.1,'#ffb020'); txt('!',p.x+w-cs*.15,p.y+h-cs*.14,cs*.15,'#1a1000'); }
    if(L.spots[it.uid]<0){ rr(p.x+2,p.y+2,w-4,h-4,6,'rgba(255,90,110,.35)'); if(cs>26) txt('inaccessible',p.x+w/2,p.y+h/2,cs*.16,'#fff'); }
    if(it.q.length>1 && cs>24){ rr(p.x+w-cs*.42,p.y-cs*.08,cs*.42,cs*.24,6,'#ffb020'); txt('+'+(it.q.length-(it.user?0:1)),p.x+w-cs*.21,p.y+cs*.04,cs*.15,'#1a1000'); }
  }
  // personnel
  for(const w of S.workers){ const X=ox+(w.x+.5)*cs, Y=oy+(w.y+.5)*cs; person(X,Y,1,w.k==='clean'?'#ffd166':w.k==='tech'?'#4f8fd8':'#e04a4a',w.k.length*7+(w.x*3|0),t,true);
    if(cs>26){ txt(w.k==='clean'?'🧽':w.k==='tech'?'🔧':'📣',X+cs*.2,Y-cs*.3,cs*.2,'#fff'); } }
  { const desk=S.items.find(it=>I[it.id].desk); if(desk && S.staff.recep){ const p=tile(S,desk.x,desk.y); person(p.x+cs*.5,p.y+cs*.25,.9,'#e9b872',3,t,false); } }
  // clients
  const sorted=S.clients.slice().sort((a,b)=>a.y-b.y);
  for(const cl of sorted){ const A=PE.A[cl.a]; let X=ox+(cl.x+.5)*cs, Y=oy+(cl.y+.5)*cs, pose='';
    if(cl.st==='train'){ const it=PE.find(S,cl.item); if(it){ const def=I[it.id], p=tile(S,it.x,it.y); X=p.x+def.size[0]*cs/2; Y=p.y+def.size[1]*cs/2; pose=def.heavy||it.id==='bench'||it.id==='smith'||it.id==='dumb'?'lift':''; } }
    if(cl.st==='wait'){ X+=Math.sin(cl.id)*cs*.2; Y+=Math.cos(cl.id)*cs*.2; }
    person(X,Y,A.size,A.col,cl.id,t,cl.st!=='train'&&cl.st!=='wait'&&cl.st!=='desk',pose);
    if(cl.st==='train' && cs>24 && ((t*2+cl.id)%3)<.4) circ(X+cs*.15,Y-cs*.3+((t*30)%10),cs*.03,'#7ad0e0');
    if(cl.emoT>0 && cl.emo) txt(cl.emo,X,Y-cs*.55*A.size,cs*.3,'#fff',400);
    if(V.selC===cl.id){ c.strokeStyle='#ffd166'; c.lineWidth=2; c.beginPath(); c.arc(X,Y,cs*.3*A.size,0,7); c.stroke(); if(cl.think) bubble(X,Y-cs*.55*A.size,cl.think); }
    else if(cl.thinkT>0 && cl.think && V.bubbles) bubble(X,Y-cs*.55*A.size,cl.think,'rgba(255,255,255,.82)');
  }
  // curseurs des autres joueurs
  for(const cu of (V.cursors||[])){ if(!PE.inb(S,cu.x,cu.y)) continue; const p=tile(S,cu.x,cu.y); c.strokeStyle=cu.col; c.lineWidth=3; c.beginPath(); c.roundRect(p.x+2,p.y+2,cs-4,cs-4,5); c.stroke();
    c.font='600 11px "IBM Plex Sans",sans-serif'; const w=c.measureText(cu.name).width+10; rr(p.x,p.y-15,w,16,5,cu.col); c.fillStyle='#05101a'; c.textAlign='left'; c.textBaseline='middle'; c.fillText(cu.name,p.x+5,p.y-7); }
  // sélection d'équipement
  if(V.selI){ const it=PE.find(S,V.selI); if(it){ const def=I[it.id], p=tile(S,it.x,it.y); c.strokeStyle='#ffd166'; c.lineWidth=2.5; c.beginPath(); c.roundRect(p.x+1,p.y+1,def.size[0]*cs-2,def.size[1]*cs-2,6); c.stroke(); const sp=L.spots[it.uid]; if(sp>=0){ const q=tile(S,sp%S.w,(sp/S.w)|0); c.setLineDash([4,3]); c.strokeRect(q.x+4,q.y+4,cs-8,cs-8); c.setLineDash([]); } } }
  // aperçu de pose
  if(V.hover && V.hover.in){ const id = V.moving ? (PE.find(S,V.moving)||{}).id : V.build;
    if(id){ const def=I[id], p=tile(S,V.hover.x,V.hover.y), ok=PE.canPlace(S,id,V.hover.x,V.hover.y,V.moving||undefined) && (V.moving || (S.money>=PE.costOf(S,id) && PE.unlocked(S,id)));
      c.globalAlpha=.55; drawItem(c,id,p.x,p.y,def.size[0]*cs,def.size[1]*cs,t,{}); c.globalAlpha=1; c.strokeStyle=ok?'#5ee08a':'#ff5a6e'; c.lineWidth=2; c.beginPath(); c.roundRect(p.x+1,p.y+1,def.size[0]*cs-2,def.size[1]*cs-2,6); c.stroke();
      if(!ok && PE.inb(S,V.hover.x+def.size[0]-1,V.hover.y+def.size[1]-1) && PE.wouldBlock(S,id,V.hover.x,V.hover.y,V.moving||undefined)) txt('bloquerait un accès',p.x+def.size[0]*cs/2,p.y-10,12,'#ff8a9a'); }
    else { const p=tile(S,V.hover.x,V.hover.y); c.strokeStyle=V.tool==='sell'?'#ff5a6e':'rgba(255,255,255,.35)'; c.lineWidth=2; c.beginPath(); c.roundRect(p.x+2,p.y+2,cs-4,cs-4,5); c.stroke(); } }
  for(const p of V.parts){ const k=1-p.t/p.max; c.globalAlpha=Math.max(0,1-k); txt(p.txt,p.x,p.y-k*40,p.size||16,p.col); c.globalAlpha=1; }
  if(ev==='outage'){ c.fillStyle='rgba(0,0,20,.35)'; c.fillRect(0,0,W,H); }
  if(S.boost>0){ c.strokeStyle=`rgba(255,138,216,${.4+.3*Math.sin(t*4)})`; c.lineWidth=6; c.strokeRect(3,3,W-6,H-6); }
  if(S.flyers>0){ c.fillStyle=`rgba(255,60,80,${.05+.03*Math.sin(t*6)})`; c.fillRect(0,0,W,H); }
  if(V.banner){ c.fillStyle='rgba(8,6,14,.72)'; c.fillRect(0,0,W,H); txt(V.banner,W/2,H/2,Math.min(56,W/12),'#fff'); }
}
PE.R={resize,draw,at,clientAt,tile:(S,x,y)=>{layout(S);return tile(S,x,y);},cs:()=>cs};
})();
