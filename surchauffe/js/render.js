// Surchauffe — rendu canvas
var DC = globalThis.DC || (globalThis.DC = {});
(function(){
const B=DC.B;
let cv, c, W=0, H=0, DPR=1, cs=64, ox=0, oy=0;
const STOPS=[[-30,[40,80,255]],[5,[47,190,255]],[28,[28,40,62]],[50,[255,210,63]],[75,[255,122,26]],[100,[255,30,40]]];
function tcol(T,a){ let i=0; while(i<STOPS.length-2 && T>STOPS[i+1][0]) i++; const [t0,c0]=STOPS[i],[t1,c1]=STOPS[i+1], k=Math.max(0,Math.min(1,(T-t0)/(t1-t0)));
  return `rgba(${c0.map((v,j)=>Math.round(v+(c1[j]-v)*k)).join(',')},${a})`; }
DC.tcol=tcol;
function rr(x,y,w,h,r,f){ c.fillStyle=f; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill(); }
function circ(x,y,r,f){ c.fillStyle=f; c.beginPath(); c.arc(x,y,Math.max(0,r),0,7); c.fill(); }

// ---------- dessin d'un bloc (réutilisé pour les icônes) ----------
function drawBlock(ctx,id,x,y,s,t,st){
  const prev=c; c=ctx; st=st||{on:true,T:25};
  const p=s*.1, X=x+p, Y=y+p, S=s-2*p, cx=x+s/2, cy=y+s/2, on=st.on!==false, blink=k=>on&&Math.sin(t*k+x*.37+y*.11)>0;
  c.save();
  c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(X+2,Y+4,S,S,S*.12); c.fill();
  switch(id){
    case 'pc': rr(X,Y,S,S,S*.12,'#cdbf9e'); rr(X+S*.12,Y+S*.12,S*.76,S*.3,3,'#9c8f73'); for(let k=0;k<4;k++) rr(X+S*.15,Y+S*.55+k*S*.09,S*.5,S*.04,2,'#8a7f66'); circ(X+S*.82,Y+S*.82,S*.05,blink(4)?'#4fd1ff':'#284a5a'); break;
    case 'srv': rr(X,Y,S,S,S*.1,'#2a3448'); for(let k=0;k<3;k++){ rr(X+S*.08,Y+S*.1+k*S*.3,S*.84,S*.22,3,'#3a4762'); circ(X+S*.8,Y+S*.21+k*S*.3,S*.045,blink(6+k*3)?'#5ee08a':'#1d4a2e'); rr(X+S*.15,Y+S*.18+k*S*.3,S*.45,S*.05,2,'#222b3c'); } break;
    case 'nas': rr(X,Y,S,S,S*.1,'#3b2f5c'); for(let i=0;i<3;i++)for(let j=0;j<2;j++){ rr(X+S*.1+j*S*.42,Y+S*.1+i*S*.28,S*.38,S*.22,3,'#5a4a8a'); circ(X+S*.4+j*S*.42,Y+S*.21+i*S*.28,S*.035,blink(5+i+j)?'#b48cff':'#3a2a5a'); } break;
    case 'gpu': rr(X,Y,S,S,S*.1,'#16161c'); for(const k of[-1,1]){ const fx=cx+k*S*.22; circ(fx,cy-S*.05,S*.19,'#2c2c36'); c.save(); c.translate(fx,cy-S*.05); c.rotate(on?t*14:0); for(let b=0;b<3;b++){ c.rotate(2.094); rr(-S*.03,-S*.17,S*.06,S*.15,2,'#4a4a58'); } c.restore(); }
      rr(X+S*.1,Y+S*.82,S*.8,S*.06,2,on?`hsl(${(t*80)%360} 90% 60%)`:'#333'); break;
    case 'miner': rr(X,Y,S,S,S*.1,'#3a3020'); for(let k=0;k<5;k++) rr(X+S*.08,Y+S*.12+k*S*.16,S*.84,S*.08,2,'#5a4a28'); circ(cx,cy,S*.22,on?'#ffcf4d':'#7a6a3a'); c.fillStyle='#3a3020'; c.font=`700 ${S*.26}px "Chakra Petch",sans-serif`; c.textAlign='center'; c.textBaseline='middle'; c.fillText('C',cx,cy+1); break;
    case 'rack': rr(X,Y,S,S,S*.08,'#11151f'); for(let k=0;k<7;k++){ rr(X+S*.06,Y+S*.06+k*S*.128,S*.88,S*.1,2,'#1f2738'); for(let j=0;j<4;j++) circ(X+S*.55+j*S*.1,Y+S*.11+k*S*.128,S*.025,blink(9+k+j*2)?(j%2?'#4fd1ff':'#5ee08a'):'#1a2a33'); } break;
    case 'tpu': rr(X,Y,S,S,S*.1,'#140f20'); for(let i=0;i<3;i++)for(let j=0;j<3;j++){ const g=on?.5+.5*Math.sin(t*3+i+j*2):0; rr(X+S*.1+i*S*.28,Y+S*.1+j*S*.28,S*.22,S*.22,3,`rgba(255,${80+g*60|0},${180+g*60|0},${.35+g*.5})`); } break;
    case 'quantum': circ(cx,cy,S*.48,'#1a1a10'); for(let k=0;k<4;k++){ c.strokeStyle=on?`rgba(255,${200-k*20},${90+k*30},.9)`:'#5a5030'; c.lineWidth=S*.05; c.beginPath(); c.arc(cx,cy,S*(.42-k*.09),0,7); c.stroke(); } circ(cx,cy,S*.08,on&&st.cold?`rgba(120,220,255,${.6+.4*Math.sin(t*6)})`:'#3a3a3a'); break;
    case 'lab': rr(X,Y,S,S,S*.12,'#e8eef8'); c.fillStyle=on?'#5ee08a':'#7a9a88'; c.beginPath(); c.moveTo(cx-S*.08,Y+S*.2); c.lineTo(cx+S*.08,Y+S*.2); c.lineTo(cx+S*.26,Y+S*.8); c.lineTo(cx-S*.26,Y+S*.8); c.closePath(); c.fill(); rr(cx-S*.1,Y+S*.14,S*.2,S*.08,2,'#9aa8bc'); if(on) circ(cx+Math.sin(t*3)*S*.08,Y+S*.6-((t*20)%(S*.3)),S*.04,'#c8ffd8'); break;
    case 'fan': rr(X,Y,S,S,S*.14,'#cfd8e6'); circ(cx,cy,S*.4,'#9aa6b8'); c.save(); c.translate(cx,cy); c.rotate(on?t*(st.T>60?22:12):0); for(let b=0;b<3;b++){ c.rotate(2.094); c.fillStyle='#e9eff8'; c.beginPath(); c.ellipse(0,-S*.2,S*.09,S*.19,.35,0,7); c.fill(); } c.restore(); circ(cx,cy,S*.07,'#5a6678'); break;
    case 'ac': rr(X,Y,S,S,S*.1,'#f2f6fb'); for(let k=0;k<6;k++) rr(X+S*.1,Y+S*.12+k*S*.1,S*.8,S*.04,2,'#b8c4d6'); rr(X+S*.1,Y+S*.78,S*.8,S*.1,3,on?'rgba(79,209,255,'+(.5+.3*Math.sin(t*4))+')':'#8899aa'); break;
    case 'water': rr(X,Y,S,S,S*.14,'#0f2a44'); c.strokeStyle=on?'#4fd1ff':'#3a6680'; c.lineWidth=S*.08; c.beginPath(); c.moveTo(X+S*.2,Y+S*.15); c.bezierCurveTo(X+S*.9,Y+S*.15,X+S*.1,Y+S*.85,X+S*.8,Y+S*.85); c.stroke(); circ(cx,cy,S*.16,'#1c5a8a'); if(on) circ(cx,cy-S*.05+Math.sin(t*5)*S*.04,S*.05,'#bdf0ff'); break;
    case 'aisle': rr(X,Y,S,S,S*.08,'rgba(79,209,255,.18)'); c.strokeStyle='#4fd1ff'; c.lineWidth=S*.06; for(let k=0;k<2;k++){ const o=on?((t*30+k*S*.5)%S):k*S*.5; c.beginPath(); c.moveTo(X+o-S*.1,cy-S*.15); c.lineTo(X+o,cy); c.lineTo(X+o-S*.1,cy+S*.15); c.stroke(); } break;
    case 'immer': rr(X,Y,S,S,S*.12,'#2a3a4a'); rr(X+S*.08,Y+S*.08,S*.84,S*.84,S*.1,on?'#38c8d8':'#2a6a72'); if(on) for(let k=0;k<4;k++) circ(X+S*(.25+k*.17),Y+S*.85-((t*25+k*13)%(S*.7)),S*.04,'rgba(255,255,255,.7)'); break;
    case 'recov': rr(X,Y,S,S,S*.12,'#3a2618'); c.strokeStyle=on?'#ff9a4a':'#7a5030'; c.lineWidth=S*.07; c.beginPath(); for(let k=0;k<4;k++){ c.moveTo(X+S*.15,Y+S*(.2+k*.2)); c.lineTo(X+S*.85,Y+S*(.2+k*.2)); } c.stroke(); break;
    case 'radiat': rr(X,Y,S,S,S*.08,'#4a5262'); for(let k=0;k<7;k++) rr(X+S*.08+k*S*.12,Y+S*.08,S*.06,S*.84,2,'#a8b2c4'); break;
    case 'gen': rr(X,Y,S,S,S*.1,'#4a5a2a'); rr(X+S*.1,Y+S*.15,S*.55,S*.7,4,'#6a7a3a'); rr(X+S*.72,Y+S*.15,S*.14,S*.3,3,'#2a2a2a'); if(on) circ(X+S*.79,Y+S*.1-((t*20)%(S*.3)),S*.08,'rgba(140,140,140,.6)'); break;
    case 'solar': { const dl=st.daylight||0; rr(X,Y,S,S,S*.06,'#1a2a4a'); for(let i=0;i<3;i++)for(let j=0;j<3;j++) rr(X+S*.06+i*S*.3,Y+S*.06+j*S*.3,S*.27,S*.27,2,`rgb(${40+dl*60|0},${80+dl*90|0},${160+dl*80|0})`); break; }
    case 'batt': { const k=st.store||0; rr(X+S*.15,Y+S*.12,S*.7,S*.8,6,'#2a3a2e'); rr(cx-S*.12,Y+S*.04,S*.24,S*.1,2,'#2a3a2e'); rr(X+S*.22,Y+S*.2+(1-k)*S*.64,S*.56,k*S*.64,4,k>.2?'#5ee08a':'#ff5a6e'); break; }
    case 'ups': rr(X,Y,S,S,S*.1,'#1c1f28'); rr(X+S*.15,Y+S*.2,S*.7,S*.18,3,'#2a3040'); rr(X+S*.15,Y+S*.2,S*.7*(on?.8:.2),S*.18,3,'#ffb020'); circ(cx,Y+S*.68,S*.14,'#2a3040'); c.fillStyle='#ffb020'; c.fillRect(cx-S*.02,Y+S*.58,S*.04,S*.12); break;
    case 'cont': rr(X,Y,S,S,S*.05,'#2a4a6a'); for(let k=0;k<9;k++) rr(X+S*.04+k*S*.105,Y+S*.06,S*.06,S*.88,2,'#36608a'); rr(X+S*.08,Y+S*.38,S*.84,S*.24,4,'#1a2a3a'); for(let k=0;k<12;k++) circ(X+S*.14+k*S*.065,Y+S*.5,S*.014,blink(5+k)?'#5ee08a':'#1d4a2e'); c.fillStyle='#cfe3ff'; c.font=`700 ${S*.08}px "Chakra Petch",sans-serif`; c.textAlign='center'; c.textBaseline='middle'; c.fillText('DC-01',cx,Y+S*.2); break;
    case 'super': rr(X,Y,S,S,S*.08,'#120a1e'); for(let i=0;i<4;i++)for(let j=0;j<4;j++){ const g=on?.5+.5*Math.sin(t*4+i*1.3+j*.7):0; rr(X+S*.06+i*S*.225,Y+S*.06+j*S*.225,S*.19,S*.19,4,`rgba(${140+g*100|0},${90+g*60|0},255,${.35+g*.55})`); } break;
    case 'extract': rr(X,Y,S,S,S*.14,'#3a4252'); circ(cx,cy,S*.36,'#1a2030'); c.save(); c.translate(cx,cy); c.rotate(on?-t*(6+Math.min(20,(st.T-25)*.4)):0); for(let b=0;b<6;b++){ c.rotate(1.047); rr(-S*.03,-S*.32,S*.06,S*.26,2,'#8a96a8'); } c.restore(); circ(cx,cy,S*.07,'#ff8a3d'); break;
    case 'tower': circ(cx,cy,S*.48,'#5a6a7a'); circ(cx,cy,S*.4,'#8aa0b4'); circ(cx,cy,S*.3,on?'#2a8ab0':'#3a5a6a'); if(on) for(let k=0;k<5;k++){ const ph=(t*.5+k*.2)%1; circ(cx+Math.sin(k*2.3)*S*.12,cy-ph*S*.2,S*(.06+ph*.12),`rgba(230,240,250,${.5*(1-ph)})`); } break;
    case 'edge': rr(X+S*.1,Y+S*.2,S*.8,S*.6,S*.1,'#2e3a50'); rr(X+S*.18,Y+S*.3,S*.64,S*.12,2,'#46587a'); circ(X+S*.75,Y+S*.62,S*.05,blink(9)?'#5ee08a':'#2a4a3a'); circ(X+S*.6,Y+S*.62,S*.05,blink(5)?'#4fd1ff':'#2a3a4a'); break;
    case 'coldst': rr(X,Y,S,S,S*.08,'#1f2c3a'); for(let i=0;i<2;i++)for(let j=0;j<3;j++){ rr(X+S*.1+i*S*.42,Y+S*.1+j*S*.28,S*.36,S*.22,3,'#d8e4ee'); circ(X+S*.28+i*S*.42,Y+S*.21+j*S*.28,S*.07,'#8aa0b4'); } break;
    case 'fpga': rr(X,Y,S,S,S*.08,'#0f3a2a'); rr(X+S*.25,Y+S*.25,S*.5,S*.5,4,'#1a1a1a'); for(let k=0;k<5;k++){ rr(X+S*.3+k*S*.09,Y+S*.12,S*.04,S*.1,1,'#c8a040'); rr(X+S*.3+k*S*.09,Y+S*.78,S*.04,S*.1,1,'#c8a040'); } if(on){ const g=.5+.5*Math.sin(t*5+x); rr(X+S*.35,Y+S*.35,S*.3,S*.3,3,`rgba(94,224,138,${.3+g*.5})`); } break;
    case 'photon': rr(X,Y,S,S,S*.08,'#0a0a18'); for(let k=0;k<6;k++){ const a=k*1.047+(on?t*.8:0); c.strokeStyle=on?`hsla(${(k*60+t*80)%360},90%,65%,.85)`:'#3a3a50'; c.lineWidth=S*.03; c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+Math.cos(a)*S*.42,cy+Math.sin(a)*S*.42); c.stroke(); } circ(cx,cy,S*.12,on?'#fff':'#5a5a70'); break;
    case 'liquid': rr(X+S*.2,Y+S*.08,S*.6,S*.84,S*.2,'#d8e8f4'); rr(X+S*.3,Y+S*.3,S*.4,S*.5,S*.12,on?'#7fd8ff':'#5a7a8a'); if(on) for(let k=0;k<3;k++){ const ph=(t*.7+k*.33)%1; circ(cx+(k-1)*S*.12,Y+S*.1-ph*S*.15,S*.05*(1-ph),'rgba(220,240,255,.7)'); } break;
    case 'wind': { rr(cx-S*.04,cy,S*.08,S*.48,2,'#c8d0dc'); c.save(); c.translate(cx,cy); c.rotate(on?t*(2+6*(st.wind||.5)):0); for(let b=0;b<3;b++){ c.rotate(2.094); rr(-S*.04,-S*.46,S*.08,S*.44,S*.04,'#eef2f8'); } c.restore(); circ(cx,cy,S*.07,'#8a96a8'); break; }
    case 'geo': rr(X,Y,S,S,S*.1,'#4a2a1a'); for(let k=0;k<3;k++) rr(X+S*.15,Y+S*(.6+k*.1),S*.7,S*.05,2,'#7a3a1a'); rr(X+S*.4,Y+S*.15,S*.2,S*.45,3,'#9aa6b8'); if(on) for(let k=0;k<3;k++){ const ph=(t*.4+k*.33)%1; circ(cx,Y+S*.15-ph*S*.2,S*.08*(1-ph*.5),`rgba(230,230,230,${.6*(1-ph)})`); } break;
    case 'fusion': circ(cx,cy,S*.48,'#1a1020'); c.strokeStyle=on?'#ff9a4a':'#5a4030'; c.lineWidth=S*.06; c.beginPath(); c.ellipse(cx,cy,S*.4,S*.16,on?t*.6:0,0,7); c.stroke(); c.beginPath(); c.ellipse(cx,cy,S*.4,S*.16,(on?t*.6:0)+1.57,0,7); c.stroke(); circ(cx,cy,S*.14,on?`rgba(255,${200+40*Math.sin(t*6)|0},120,1)`:'#4a3a30'); break;
    case 'reactor': circ(cx,cy,S*.48,'#2a3020'); circ(cx,cy,S*.36,on?`rgba(120,255,120,${.5+.3*Math.sin(t*3)})`:'#3a4a3a'); c.fillStyle='#1a2010'; for(let k=0;k<3;k++){ c.beginPath(); c.moveTo(cx,cy); c.arc(cx,cy,S*.3,k*2.094+(on?t:0),k*2.094+1+(on?t:0)); c.closePath(); c.fill(); } circ(cx,cy,S*.07,'#ffd166'); break;
  }
  if(!on && !st.icon){ c.fillStyle='rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(X,Y,S,S,S*.1); c.fill(); }
  c.restore(); c=prev;
}
DC.drawBlock=drawBlock;

// ---------- vue ----------
function resize(canvas){
  cv=canvas; c=cv.getContext('2d'); DPR=Math.min(2,window.devicePixelRatio||1);
  W=cv.clientWidth; H=cv.clientHeight; cv.width=W*DPR; cv.height=H*DPR;
}
function layout(S){ const pad=24; cs=Math.max(18,Math.min(92,(W-pad*2)/S.w,(H-pad*2-20)/S.h)); ox=(W-cs*S.w)/2; oy=(H-cs*S.h)/2+6; }
function cellAt(S,x,y){ layout(S); const X=Math.floor((x-ox)/cs), Y=Math.floor((y-oy)/cs); if(X<0||Y<0||X>=S.w||Y>=S.h) return -1; return Y*S.w+X; }
function cellRect(S,i){ const [x,y]=DC.xy(S,i); return {x:ox+x*cs,y:oy+y*cs,s:cs}; }

function draw(S,V){
  if(!c) return; const t=V.t; c.setTransform(DPR,0,0,DPR,0,0); c.clearRect(0,0,W,H); layout(S);
  const d=S._d||{act:[]}, A=d.act||[], m=DC.mods(S), site=DC.site(S), night=!DC.isDay(S), N=S.cells.length;
  const handA = V.hand ? V.handFrom : -1, handFoot = handA>=0 && S.cells[handA] && S.cells[handA].b ? (DC.foot(S,handA,DC.size(S.cells[handA].b.id))||[]) : [];
  rr(ox-10,oy-10,cs*S.w+20,cs*S.h+20,12,'#0c1524');
  for(let i=0;i<N;i++){ const r=cellRect(S,i), cell=S.cells[i], [x,y]=DC.xy(S,i);
    rr(r.x+1,r.y+1,r.s-2,r.s-2,4,(x+y)%2?'#132036':'#111d31');
    rr(r.x+1,r.y+1,r.s-2,r.s-2,4,tcol(cell.T, V.heat ? .78 : Math.max(0,Math.min(.5,Math.abs(cell.T-28)/90)))); }
  for(let i=0;i<N;i++){ const b=S.cells[i].b; if(b&&b.id==='aisle'&&A[i]){ const y=DC.xy(S,i)[1]; rr(ox,oy+y*cs+cs*.42,cs*S.w,cs*.16,4,'rgba(79,209,255,.10)'); } }
  // flux d'air (particules)
  if(!V.heat) for(let i=0;i<N;i++){ const b=S.cells[i].b; if(!b||!A[i]) continue; const def=B[b.id], r=cellRect(S,i);
    if(def.flow){ const [dx,dy]=DC.DIRS[b.dir||0]; for(let k=0;k<3;k++){ const ph=(t*.9+k/3+i*.17)%1, off=((k*37+i*11)%10/10-.5)*.5;
      circ(r.x+r.s*(.5+dx*(.3+ph*.75)+dy*off), r.y+r.s*(.5+dy*(.3+ph*.75)+dx*off), cs*.035*(1-ph*.5), `rgba(255,140,60,${.55*(1-ph)})`); } }
    else if((def.cool||def.ext) && (def.size||1)===1){ for(let k=0;k<2;k++){ const ph=(t*.7+k/2+i*.29)%1, a=k*3.1+i; circ(r.x+r.s*(.5+Math.cos(a)*(.75-ph*.5)), r.y+r.s*(.5+Math.sin(a)*(.75-ph*.5)), cs*.03, `rgba(120,220,255,${.5*ph})`); } } }
  // blocs
  for(let i=0;i<N;i++){
    const r=cellRect(S,i), cell=S.cells[i];
    if(cell.burnt>0 && cell.fire<=0){ rr(r.x+3,r.y+3,r.s-6,r.s-6,6,'#1a1412'); c.strokeStyle='#3a2a22'; c.lineWidth=2; c.beginPath(); c.moveTo(r.x+r.s*.2,r.y+r.s*.3); c.lineTo(r.x+r.s*.5,r.y+r.s*.55); c.lineTo(r.x+r.s*.8,r.y+r.s*.4); c.stroke(); if(cs>30){ txt(Math.ceil(cell.burnt)+' s',r.x+r.s/2,r.y+r.s*.78,Math.max(10,cs*.18),'#8a7a70'); } }
    const b=cell.b; if(b && i!==handA){
      const def=B[b.id], on=!!A[i], n=def.size||1, s=r.s*n, Tb=DC.blockT(S,i);
      drawBlock(c,b.id,r.x,r.y,s,t,{on,T:Tb,store:def.batt?b.store/(def.batt*DC.lv(b,'batt')):0,daylight:DC.daylight(S)*Math.min(1,site.sun),wind:DC.windNow?DC.windNow(S):.5,cold:def.cold&&Tb<=def.cold});
      if(def.flow && cs>22){ const [dx,dy]=DC.DIRS[b.dir||0], ex=r.x+s/2+dx*s*.47, ey=r.y+s/2+dy*s*.47; c.save(); c.translate(ex,ey); c.rotate(Math.atan2(dy,dx)); c.fillStyle='#ff8a3d'; c.beginPath(); c.moveTo(cs*.07,0); c.lineTo(-cs*.05,-cs*.07); c.lineTo(-cs*.05,cs*.07); c.fill(); c.restore();
        if(b._fresh) circ(r.x+s/2-dx*s*.44, r.y+s/2-dy*s*.44, cs*.04, '#4fd1ff'); }
      for(let k=1;k<(b.lvl||1);k++) circ(r.x+s*.12+(k-1)*cs*.1, r.y+s*.1, cs*.04, '#ffd166');
      if(b.broken){ rr(r.x+s*.08,r.y+s*.08,s*.84,s*.84,8,'rgba(30,30,36,.7)'); rr(r.x+s*.14,r.y+s*.38,s*.72,s*.24,5,Math.sin(t*6)>0?'#ff5a6e':'#a02838'); txt('PANNE',r.x+s/2,r.y+s/2+1,cs*.16,'#fff'); }
      else if(b.off){ const k=Math.sin(t*8)>0; rr(r.x+s*.3,r.y+s*.3,s*.4,s*.4,6,k?'#ff5a6e':'#7a2030'); txt('⏻',r.x+s/2,r.y+s/2+1,cs*.26,'#fff'); }
      else if(on && def.inc && Tb>=m.throttle){ rr(r.x+s-cs*.38,r.y+cs*.04,cs*.34,cs*.2,4,'#ff7a1a'); txt('LENT',r.x+s-cs*.21,r.y+cs*.14+1,cs*.14,'#1a0a00'); }
      if(!b.broken && b.wear>75 && cs>24){ circ(r.x+s-cs*.16,r.y+s-cs*.16,cs*.11,'#ffb020'); txt('!',r.x+s-cs*.16,r.y+s-cs*.15,cs*.16,'#1a1000'); }
      if(def.cold && on && Tb>def.cold && cs>30) txt('trop chaud',r.x+s/2,r.y+s*.95,cs*.14,'#ffb020');
    }
    if(cell.T>85 && cell.fire<=0){ const k=(t*.8+i*.37)%1; circ(r.x+r.s*(.3+.4*((i*7)%5)/5),r.y+r.s*(.3-k*.6),r.s*(.08+k*.12),`rgba(150,150,160,${.5*(1-k)})`); }
    if(cell.fire>0){ for(let k=0;k<7;k++){ const ph=(t*2.2+k*.31+i)%1, fx=r.x+r.s*(.2+((k*37)%60)/100), fy=r.y+r.s*(.85-ph*.75);
        circ(fx,fy,r.s*(.18*(1-ph)+.04),`rgba(255,${120+((1-ph)*120)|0},40,${.85*(1-ph)})`); }
      circ(r.x+r.s/2,r.y+r.s*.7,r.s*.18,'rgba(255,240,180,.8)'); }
    if(V.heat && cs>34) txt(Math.round(cell.T)+'°',r.x+r.s/2,r.y+r.s-cs*.15,Math.max(10,cs*.2),'rgba(255,255,255,.92)');
  }
  // souris / requin
  if(S.mouse && S.cells[S.mouse.i]){ const r=cellRect(S,S.mouse.i), mx=r.x+r.s/2+Math.sin(t*5)*r.s*.25, my=r.y+r.s*.75, sh=site.shark;
    c.save(); c.translate(mx,my); c.scale(Math.cos(t*5)>0?1:-1,1); const z=r.s/64;
    if(sh){ c.fillStyle='#7a8aa0'; c.beginPath(); c.ellipse(0,0,20*z,8*z,0,0,7); c.fill(); c.beginPath(); c.moveTo(-4*z,-6*z); c.lineTo(2*z,-18*z); c.lineTo(6*z,-6*z); c.fill(); c.beginPath(); c.moveTo(-18*z,0); c.lineTo(-28*z,-8*z); c.lineTo(-28*z,8*z); c.fill(); }
    else { c.fillStyle='#9a9aa8'; c.beginPath(); c.ellipse(0,0,10*z,6*z,0,0,7); c.fill(); circ(9*z,-2*z,4*z,'#9a9aa8'); circ(7*z,-6*z,3*z,'#c8b0b8'); c.strokeStyle='#c8b0b8'; c.lineWidth=1.5*z; c.beginPath(); c.moveTo(-10*z,0); c.quadraticCurveTo(-18*z,-8*z,-22*z,2*z); c.stroke(); }
    c.restore(); rr(r.x+2,r.y+2,r.s-4,6,3,`rgba(255,90,110,${.5+.5*Math.sin(t*10)})`); rr(r.x+2,r.y+2,(r.s-4)*Math.max(0,S.mouse.t/12),6,3,'#ff5a6e'); }
  // curseurs des autres joueurs
  for(const cu of (V.cursors||[])){ if(!S.cells[cu.i]) continue; const r=cellRect(S,cu.i); c.strokeStyle=cu.col; c.lineWidth=3; c.beginPath(); c.roundRect(r.x+3,r.y+3,r.s-6,r.s-6,6); c.stroke();
    c.font='600 11px "IBM Plex Sans",sans-serif'; const w=c.measureText(cu.name).width+10; rr(r.x+3,r.y-14,w,16,5,cu.col); c.fillStyle='#05101a'; c.textAlign='left'; c.textBaseline='middle'; c.fillText(cu.name,r.x+8,r.y-6); }
  // sélection
  const outline=(i,n,col,lw)=>{ const r=cellRect(S,i); c.strokeStyle=col; c.lineWidth=lw; c.beginPath(); c.roundRect(r.x+2,r.y+2,r.s*n-4,r.s*n-4,6); c.stroke(); };
  if(V.sel>=0 && V.sel<N){ const a=DC.anchor(S,V.sel); if(a>=0) outline(a,DC.size(S.cells[a].b.id),'#ffd166',2.5); else outline(V.sel,1,'#ffd166',2.5); }
  // aperçu de pose
  if(V.hover>=0 && V.hover<N){ const r=cellRect(S,V.hover);
    const id = V.hand ? V.hand.id : (V.tool==='build' ? V.build : null);
    if(id){ const def=B[id], n=def.size||1;
      let ok; if(V.hand){ const saved=handFoot.map(j=>[j,S.cells[j].b,S.cells[j].p]); for(const j of handFoot){ S.cells[j].b=null; S.cells[j].p=null; } ok=DC.canPlace(S,V.hover,id,true); for(const [j,b,p] of saved){ S.cells[j].b=b; S.cells[j].p=p; } }
      else ok=DC.canPlace(S,V.hover,id) && S.money>=DC.costOf(S,id);
      c.globalAlpha=.55; drawBlock(c,id,r.x,r.y,r.s*n,t,{on:true,T:25,icon:true}); c.globalAlpha=1;
      outline(V.hover,n,ok?'#5ee08a':'#ff5a6e',2);
      if(def.flow){ const dir=V.hand?V.hand.dir:V.dir, [dx,dy]=DC.DIRS[dir||0]; c.strokeStyle='#ff8a3d'; c.lineWidth=3; c.beginPath(); c.moveTo(r.x+r.s/2,r.y+r.s/2); c.lineTo(r.x+r.s/2+dx*r.s*.9,r.y+r.s/2+dy*r.s*.9); c.stroke();
        c.save(); c.translate(r.x+r.s/2+dx*r.s*.9,r.y+r.s/2+dy*r.s*.9); c.rotate(Math.atan2(dy,dx)); c.fillStyle='#ff8a3d'; c.beginPath(); c.moveTo(8,0); c.lineTo(-4,-7); c.lineTo(-4,7); c.fill(); c.restore();
        if(cs>30) txt('R : tourner',r.x+r.s/2,r.y+r.s+10,11,'#ffcfa8'); }
      if(def.immer||def.rad){ c.strokeStyle='rgba(79,209,255,.6)'; c.setLineDash([5,4]); c.strokeRect(r.x-cs+3,r.y-cs+3,cs*3-6,cs*3-6); c.setLineDash([]); }
      if(def.row){ c.strokeStyle='rgba(79,209,255,.6)'; c.setLineDash([5,4]); c.strokeRect(ox+3,r.y+3,cs*S.w-6,cs-6); c.setLineDash([]); } }
    else { const a=DC.anchor(S,V.hover); outline(a>=0?a:V.hover, a>=0?DC.size(S.cells[a].b.id):1, V.tool==='sell'?'#ff5a6e':'rgba(255,255,255,.5)', 2); }
  }
  for(const p of V.parts){ const k=1-p.t/p.max; c.globalAlpha=Math.max(0,1-k); txt(p.txt,p.x,p.y-k*40,p.size||16,p.col); c.globalAlpha=1; }
  if(night){ c.fillStyle='rgba(20,30,80,.12)'; c.fillRect(0,0,W,H); }
  if(S.atk && S.atk.ddos>0){ c.fillStyle=`rgba(255,40,80,${.06+.04*Math.sin(t*12)})`; c.fillRect(0,0,W,H); }
  if(S.blackout>0){ c.fillStyle=`rgba(0,0,0,${.6+.1*Math.sin(t*20)})`; c.fillRect(0,0,W,H); txt('BLACKOUT '+Math.ceil(S.blackout)+' s',W/2,H/2,34,'#ff5a6e'); }
  else if(S.overload>0 && d.ups) txt(`Surcharge ! Onduleurs : ${Math.max(0,d.ups+1-S.overload).toFixed(0)} s avant blackout`,W/2,oy-16,15,'rgba(255,176,32,.95)');
  if(V.heat){ const lw=Math.min(240,W-32), lx=W-lw-16, ly=H-24; for(let k=0;k<lw;k++){ c.fillStyle=tcol(-20+k/lw*130,1); c.fillRect(lx+k,ly,1,10); } c.fillStyle='#cfe'; c.font='600 11px "Chakra Petch"'; c.textAlign='left'; c.textBaseline='alphabetic'; c.fillText('-20 °C',lx,ly-4); c.textAlign='right'; c.fillText(m.fireT+' °C : incendie',lx+lw,ly-4); }
  if(V.banner){ c.fillStyle='rgba(5,10,20,.72)'; c.fillRect(0,0,W,H); txt(V.banner,W/2,H/2,Math.min(64,W/10),'#fff'); }
}
function txt(s,x,y,size,col){ c.fillStyle=col; c.font=`700 ${size}px "Chakra Petch",sans-serif`; c.textAlign='center'; c.textBaseline='middle'; c.fillText(s,x,y); }
DC.R={resize,draw,cellAt,cellRect:(S,i)=>{layout(S);return cellRect(S,i);}};
})();
