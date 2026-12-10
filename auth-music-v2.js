(()=>{
'use strict';
// Original, quiet ambient instrumental; generated locally only when requested by an interaction.
const AC=window.AudioContext||window.webkitAudioContext;
if(!AC)return;
const pref='apaz-auth-music-muted';
let muted=false,volume=48;const volumeKey='apaz-auth-music-volume';try{muted=sessionStorage.getItem(pref)==='1';const saved=sessionStorage.getItem(volumeKey);if(saved!==null&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(100,Math.round(Number(saved))))}catch{}
let ctx=null,buffer=null,playing=null,unlocked=false,epoch=0;
const allowed=()=>view==='auth'&&!account&&!document.hidden&&!muted&&volume>0;
const texts=()=>({az:['Fon musiqisi','Musiqini söndür','Musiqini aktiv et'],ru:['Фоновая музыка','Выключить музыку','Включить музыку'],en:['Background music','Mute music','Enable music']}[lang]||['Background music','Mute music','Enable music']);
const volumeLabel=()=>({az:'Səs səviyyəsi',ru:'Громкость',en:'Volume'}[lang]||'Volume');
function save(){try{sessionStorage.setItem(pref,muted?'1':'0');sessionStorage.setItem(volumeKey,String(volume))}catch{}}
function setVolume(v){volume=Math.max(0,Math.min(100,Math.round(Number(v)||0)));muted=false;unlocked=true;save();if(!volume){stop()}else if(playing){const now=ctx.currentTime;const gain=playing.gain.gain;gain.cancelScheduledValues(now);gain.setTargetAtTime(.25*volume/100,now,.06)}else{start()}refresh()}
function refresh(){const b=document.getElementById('authMusicToggle');if(!b)return;const l=texts(),silent=muted||volume===0;const slider=document.getElementById('authMusicVolume'),label=document.getElementById('authMusicValue');if(slider){slider.value=String(silent?0:volume);slider.setAttribute('aria-label',volumeLabel());slider.style.setProperty('--volume-fill',(silent?0:volume)+'%')}if(label)label.textContent=(muted?0:volume)+'%';b.setAttribute('aria-pressed',String(!silent));b.setAttribute('aria-label',silent?l[2]:l[1]);b.title=silent?l[2]:l[1];b.classList.toggle('music-muted',silent);b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 6 8H3v8h3l5 4V4Z"/>'+(silent?'<path d="m16 9 5 6m0-6-5 6"/>':'<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>')+'</svg><span>'+l[0]+'</span>'}
function makeBuffer(){
 const rate=16000,seconds=16,b=ctx.createBuffer(1,rate*seconds,rate),d=b.getChannelData(0);
 const chords=[[130.81,164.81,196,293.66],[110,130.81,164.81,261.63],[87.31,130.81,174.61,220],[98,146.83,196,246.94]];
 const tau=Math.PI*2;
 for(let k=0;k<4;k++){const frequencies=chords[k];for(let i=0;i<rate*4;i++){const t=i/rate,env=Math.min(1,t/.85,(4-t)/.9),pulse=.89+.11*Math.sin(tau*.35*t);let v=0;for(let n=0;n<frequencies.length;n++){const f=frequencies[n],p=tau*f*t;v+=(Math.sin(p)+.12*Math.sin(p*2))*(n===0?.17:.085)}const note=frequencies[2+(k%2)]*2,pluck=Math.exp(-2.2*t)*Math.min(1,t/.05)*Math.sin(tau*note*t)*.025;d[k*rate*4+i]=(v*env*pulse+pluck*env)*.75}}
 return b;
}
function stop(immediate=false){epoch++;if(!playing)return;const p=playing;playing=null;try{const now=ctx.currentTime;p.gain.gain.cancelScheduledValues(now);p.gain.gain.setValueAtTime(p.gain.gain.value,now);if(immediate){p.gain.gain.setValueAtTime(0,now);p.source.stop(now)}else{p.gain.gain.linearRampToValueAtTime(0,now+.45);p.source.stop(now+.46)}}catch{}}
async function start(){
 if(!allowed()||!unlocked||playing)return;
 const seq=++epoch;
 try{ctx??=new AC();if(ctx.state!=='running')await ctx.resume();if(seq!==epoch||!allowed()||playing||ctx.state!=='running')return;
 buffer??=makeBuffer();if(seq!==epoch||!allowed())return;
 const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(ctx.destination);const now=ctx.currentTime;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.25*volume/100,now+1);source.onended=()=>{source.disconnect();gain.disconnect()};source.start();playing={source,gain}
 }catch{ /* Autoplay restrictions or unavailable audio must never affect sign-in. */ }
}
function sync(){
 if(view!=='auth'||account){stop();return}
 const form=document.querySelector('.auth-form');if(!form)return;
 if(!document.getElementById('authMusicToggle')){const panel=document.createElement('div');panel.className='auth-music-controls';const b=document.createElement('button');b.type='button';b.id='authMusicToggle';b.className='auth-music-toggle';b.addEventListener('click',()=>{const first=!unlocked;unlocked=true;if(first&&!muted&&volume>0){start()}else{muted=!(muted||volume===0);if(!muted&&volume===0)volume=48;save();if(muted)stop();else start()}refresh()});const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.id='authMusicVolume';slider.addEventListener('input',()=>setVolume(slider.value));const value=document.createElement('span');value.id='authMusicValue';value.className='auth-music-value';const step=(delta)=>{const btn=document.createElement('button');btn.type='button';btn.className='auth-music-step';btn.textContent=delta<0?'−':'+';btn.setAttribute('aria-label',({az:delta<0?'Səsi azalt':'Səsi artır',ru:delta<0?'Уменьшить громкость':'Увеличить громкость',en:delta<0?'Decrease volume':'Increase volume'}[lang]));btn.addEventListener('click',()=>setVolume(volume+delta));return btn};panel.append(b,step(-10),slider,step(10),value);form.append(panel)}
 refresh();if(unlocked&&!muted)start();
}
function gesture(e){if(view!=='auth'||account||muted||e.target?.closest?.('.auth-music-controls'))return;unlocked=true;start()}
document.addEventListener('click',gesture,true);
document.addEventListener('keydown',gesture,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(true);else if(unlocked)start()});
window.addEventListener('pagehide',()=>stop(true));
const original=render;render=function(){original();sync()};sync();
})();