// Surchauffe — sons synthétisés (WebAudio, aucun fichier)
var PE = globalThis.PE || (globalThis.PE = {});
(function(){
let ctx=null, master=null, hum=null, humGain=null, on=true;
try{ on = localStorage.getItem('pump-sound')!=='0'; }catch(_){}
function init(){
  if(ctx) return true;
  try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); master=ctx.createGain(); master.gain.value=on?.5:0; master.connect(ctx.destination);
    hum=ctx.createOscillator(); hum.type='sawtooth'; hum.frequency.value=55; const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=180;
    humGain=ctx.createGain(); humGain.gain.value=0; hum.connect(f).connect(humGain).connect(master); hum.start(); return true; }catch(_){ ctx=null; return false; }
}
function tone(freq, dur, type, vol, slide){
  if(!ctx||!on) return; const t=ctx.currentTime, o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type||'triangle'; o.frequency.setValueAtTime(freq,t); if(slide) o.frequency.exponentialRampToValueAtTime(slide,t+dur);
  g.gain.setValueAtTime(vol||.12,t); g.gain.exponentialRampToValueAtTime(.0001,t+dur); o.connect(g).connect(master); o.start(t); o.stop(t+dur+.02);
}
function noise(dur, vol, freq){
  if(!ctx||!on) return; const t=ctx.currentTime, n=ctx.sampleRate*dur, buf=ctx.createBuffer(1,n,ctx.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*(1-i/n);
  const s=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain(); s.buffer=buf; f.type='bandpass'; f.frequency.value=freq||800; g.gain.value=vol||.2;
  s.connect(f).connect(g).connect(master); s.start(t);
}
const SFX={
  click:()=>tone(900,.05,'square',.05),
  place:()=>{tone(320,.08,'square',.07);setTimeout(()=>tone(480,.06,'square',.05),50)},
  sell:()=>tone(420,.12,'triangle',.08,200),
  buy:()=>{tone(523,.08);setTimeout(()=>tone(784,.12),70)},
  cash:()=>{tone(988,.08,'square',.06);setTimeout(()=>tone(1319,.18,'square',.06),80)},
  tech:()=>{[523,659,784,1046].forEach((f,i)=>setTimeout(()=>tone(f,.15,'triangle',.08),i*70))},
  ach:()=>{[659,784,988,1319].forEach((f,i)=>setTimeout(()=>tone(f,.2,'sine',.09),i*90))},
  alarm:()=>{tone(880,.15,'square',.06);setTimeout(()=>tone(660,.15,'square',.06),180)},
  fire:()=>{noise(.6,.35,500);tone(120,.4,'sawtooth',.08,60)},
  melt:()=>{noise(1.5,.5,200);tone(80,1.4,'sawtooth',.15,30)},
  blackout:()=>tone(440,.9,'sawtooth',.12,40),
  fail:()=>{tone(300,.2,'square',.07);setTimeout(()=>tone(200,.3,'square',.07),180)},
  break:()=>{noise(.25,.25,1500)},
  ext:()=>noise(.5,.25,2500),
  plug:()=>tone(660,.06,'square',.05),
  beep:()=>tone(1760,.05,'square',.04),
  pr:()=>{[523,659,784,1046,1318].forEach((f,i)=>setTimeout(()=>tone(f,.12,'square',.07),i*60))},
  door:()=>tone(1320,.05,'sine',.03),
};
// musique d'ambiance générative (synthwave de salle serveur)
let mus=null, musOn=true; try{ musOn = localStorage.getItem('pump-music')!=='0'; }catch(_){}
const CH=[[52,55,59,64],[48,52,55,60],[50,53,57,62],[47,50,54,59]], mf=n=>440*Math.pow(2,(n-69)/12);
function musicStart(){
  if(!ctx || mus) return; const g=ctx.createGain(); g.gain.value=musOn&&on?.06:0; const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=1400; f.connect(g).connect(master);
  let step=0, next=ctx.currentTime+.1; const bpm=118, sp=60/bpm/2;
  const tick=()=>{ while(next < ctx.currentTime+.3){ const ch=CH[Math.floor(step/16)%4], k=step%16;
      if(k===0) ch.forEach(n=>{ const o=ctx.createOscillator(), e=ctx.createGain(); o.type='sawtooth'; o.frequency.value=mf(n-12); e.gain.setValueAtTime(0,next); e.gain.linearRampToValueAtTime(.05,next+.6); e.gain.linearRampToValueAtTime(0,next+sp*16); o.connect(e).connect(f); o.start(next); o.stop(next+sp*16+.05); });
      if(k%2===0){ const o=ctx.createOscillator(), e=ctx.createGain(); o.type='triangle'; o.frequency.value=mf(ch[0]-24); e.gain.setValueAtTime(.18,next); e.gain.exponentialRampToValueAtTime(.001,next+sp*1.8); o.connect(e).connect(f); o.start(next); o.stop(next+sp*2); }
      if([3,7,10,14].includes(k)){ const n=ch[(k*7+step)%4]+12, o=ctx.createOscillator(), e=ctx.createGain(); o.type='square'; o.frequency.value=mf(n); e.gain.setValueAtTime(.025,next); e.gain.exponentialRampToValueAtTime(.001,next+sp*1.5); o.connect(e).connect(f); o.start(next); o.stop(next+sp*1.6); }
      step++; next+=sp; } };
  mus={g, iv:setInterval(tick,100)}; tick();
}
PE.audio={
  music:{ toggle(){ musOn=!musOn; try{localStorage.setItem('pump-music',musOn?'1':'0')}catch(_){} if(mus) mus.g.gain.value=musOn&&on?.06:0; return musOn; }, get on(){ return musOn; }, start(){ if(init()) musicStart(); } },
  init,
  play(name){ if(init() && SFX[name]) SFX[name](); },
  setHum(level, hot){ if(!ctx) return; humGain.gain.setTargetAtTime(on?Math.min(.05,level*.002):0, ctx.currentTime, .5); hum.frequency.setTargetAtTime(55+Math.min(40,hot*.4), ctx.currentTime, 1); },
  toggle(){ on=!on; try{localStorage.setItem('pump-sound',on?'1':'0')}catch(_){} if(master) master.gain.value=on?.5:0; if(mus) mus.g.gain.value=musOn&&on?.06:0; return on; },
  get on(){ return on; },
};
})();
