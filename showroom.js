(()=>{
'use strict';
// A genuinely three-dimensional, original generic concept mesh, drawn without external dependencies.
window.APAZShowroom=function(root){
 const canvas=root.querySelector('#apazCarCanvas'),ctx=canvas?.getContext('2d');
 if(!ctx)return ()=>{};
 const stage=canvas.parentElement,auto=root.querySelector('[data-sr-auto]'),full=root.querySelector('[data-sr-full]');
 let yaw=-.62,pitch=.23,zoom=1,finish='#637683',rotating=false,frame=0,last=0,drag=null,disposed=false;
 const faces=[];
 function face(points,paint){faces.push({points,paint})}
 function loft(sections,paint){for(let i=0;i<sections.length-1;i++)for(let j=0;j<sections[i].length;j++){const n=(j+1)%sections[i].length;face([sections[i][j],sections[i+1][j],sections[i+1][n],sections[i][n]],typeof paint==='function'?paint(j,i):paint)}face([...sections[0]].reverse(),'body');face(sections.at(-1),'body')}
 const body=(x,w,base,top)=>[[x,base,-w*.82],[x,base,w*.82],[x,base+.18,w],[x,top-.13,w],[x,top,w*.82],[x,top,-w*.82],[x,top-.13,-w],[x,base+.18,-w]];
 loft([body(-2.25,.84,.54,1.12),body(-1.95,.98,.45,1.25),body(-.85,1.01,.45,1.24),body(.85,1.01,.45,1.24),body(1.97,.96,.48,1.18),body(2.22,.86,.6,1.07)],j=>j===0?'under':'body');
 const cabin=(x,w,y,top)=>[[x,y,-w],[x,y,w],[x,top,w*.87],[x,top,-w*.87]];
 loft([cabin(-1.79,.78,1.22,1.30),cabin(-1.38,.82,1.24,1.90),cabin(.31,.81,1.24,1.91),cabin(1.03,.76,1.23,1.29)],j=>j===2?'roof':j===0?'under':'glass');
 // Thin side pillars, beltline and front/rear light strips.
 for(const side of [-1,1]){
  const z=side*.803;
  face([[-.43,1.26,z],[-.35,1.26,z],[-.29,1.87,z*.88],[-.39,1.87,z*.88]],'roof');
  face([[.32,1.27,z],[.39,1.27,z],[.39,1.86,z*.87],[.31,1.86,z*.87]],'roof');
  face([[-1.85,1.14,side*.99],[1.73,1.13,side*.99],[1.73,1.10,side*.99],[-1.85,1.11,side*.99]],'trim');
  face([[.0,1.08,side*1.013],[.28,1.08,side*1.013],[.28,1.04,side*1.013],[.0,1.04,side*1.013]],'trim');
  face([[-1.06,1.08,side*1.013],[-.78,1.08,side*1.013],[-.78,1.04,side*1.013],[-1.06,1.04,side*1.013]],'trim');
 }
 face([[2.225,.98,-.68],[2.225,.98,.68],[2.225,.86,.68],[2.225,.86,-.68]],'light');
 face([[2.23,.74,-.62],[2.23,.74,.62],[2.23,.59,.58],[2.23,.59,-.58]],'grille');
 face([[-2.255,.99,-.69],[-2.255,.99,.69],[-2.255,.91,.69],[-2.255,.91,-.69]],'red');
 for(const x of [-1.37,1.37])for(const side of [-1,1]){
  const n=24,outer=side*1.09,inner=side*.79,center=.46;
  const p=(r,a,z)=>[x+r*Math.cos(a),center+r*Math.sin(a),z];
  for(let k=0;k<n;k++){const a=k*Math.PI*2/n,b=(k+1)*Math.PI*2/n;
   face([p(.46,a,inner),p(.46,b,inner),p(.46,b,outer),p(.46,a,outer)],'tire');
   face([p(.46,a,outer),p(.46,b,outer),p(.32,b,outer+.002*side),p(.32,a,outer+.002*side)],'tire');
   face([p(.32,a,outer),p(.32,b,outer),p(.275,b,outer+.004*side),p(.275,a,outer+.004*side)],'silver');
   face([[x,center,outer],p(.275,a,outer),p(.275,b,outer)],k%4===0?'silver':'wheel');
  }
  for(let k=0;k<6;k++){const a=k*Math.PI/3;face([p(.07,a-.2,outer+.01*side),p(.28,a-.055,outer+.01*side),p(.28,a+.055,outer+.01*side),p(.07,a+.2,outer+.01*side)],'silver')}
 }
 const colors={glass:'#344650',roof:'#3a434c',under:'#22262b',trim:'#b8c3c9',light:'#f8ebd0',red:'#d74648',grille:'#252a2d',tire:'#17191b',wheel:'#363c41',silver:'#b0b7bc'};
 function shade(hex,k){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return 'rgb('+rgb.map(v=>Math.round(Math.max(0,Math.min(255,v*k)))).join(',')+')'}
 function draw(){
  if(disposed)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const dpr=Math.min(window.devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);
  const day=document.documentElement.dataset.apazTheme==='day',bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,day?'#e8dbc3':'#10141d');bg.addColorStop(1,day?'#bda17a':'#403526');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const scale=Math.min(w/5.6,h/3.05)*zoom;
  const transform=p=>{let x=p[0],y=p[1]-.92,z=p[2];const a=x*Math.cos(yaw)+z*Math.sin(yaw),b=-x*Math.sin(yaw)+z*Math.cos(yaw);return [a,y*Math.cos(pitch)-b*Math.sin(pitch),y*Math.sin(pitch)+b*Math.cos(pitch)]};
  const project=p=>[w/2+p[0]*scale,h*.51-p[1]*scale];
  const shadow=ctx.createRadialGradient(w/2,h*.72,0,w/2,h*.72,w*.43);shadow.addColorStop(0,'#0008');shadow.addColorStop(1,'#0000');ctx.save();ctx.translate(w/2,h*.72);ctx.scale(1,.27);ctx.translate(-w/2,-h*.72);ctx.fillStyle=shadow;ctx.fillRect(0,0,w,h*2);ctx.restore();
  const visible=faces.map(f=>{const p=f.points.map(transform),depth=p.reduce((a,v)=>a+v[2],0)/p.length,u=p[1].map((v,i)=>v-p[0][i]),v=p[2].map((x,i)=>x-p[0][i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;return {p,depth,light:.65+.36*Math.abs((n[1]*.8+n[2]*.5-n[0]*.3)/len),paint:f.paint}}).sort((a,b)=>a.depth-b.depth);
  for(const f of visible){ctx.beginPath();f.p.forEach((p,i)=>{const q=project(p);if(i)ctx.lineTo(...q);else ctx.moveTo(...q)});ctx.closePath();ctx.fillStyle=shade(f.paint==='body'?finish:colors[f.paint]||finish,f.light);ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.7;ctx.stroke()}
 }
 function tick(ts){if(disposed||!rotating)return;const elapsed=last?Math.min(40,ts-last):0;last=ts;yaw+=elapsed*.00032;draw();frame=requestAnimationFrame(tick)}
 function setAuto(v){rotating=v;auto.setAttribute('aria-pressed',String(v));cancelAnimationFrame(frame);last=0;if(v)frame=requestAnimationFrame(tick)}
 function turn(n){yaw+=n*.25;draw()}function magnify(n){zoom=Math.min(1.65,Math.max(.65,zoom+n*.12));draw()}
 root.addEventListener('click',onClick);
 function onClick(e){const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-sr-turn'))turn(Number(b.dataset.srTurn));if(b.hasAttribute('data-sr-zoom'))magnify(Number(b.dataset.srZoom));if(b===auto)setAuto(!rotating);if(b.hasAttribute('data-sr-reset')){setAuto(false);yaw=-.62;pitch=.23;zoom=1;draw()}if(b.dataset.srColor){finish=b.dataset.srColor;root.querySelectorAll('[data-sr-color]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw()}if(b===full&&stage.requestFullscreen)stage.requestFullscreen().catch(()=>{})}
 if(!stage.requestFullscreen)full.hidden=true;
 function down(e){setAuto(false);drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}
 function move(e){if(!drag)return;yaw+=(e.clientX-drag.x)*.008;pitch=Math.max(-.12,Math.min(.75,pitch+(e.clientY-drag.y)*.004));drag={x:e.clientX,y:e.clientY};draw()}
 function up(){drag=null}
 function key(e){if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn(e.key==='ArrowLeft'?-1:1);else if(e.key==='ArrowUp'||e.key==='ArrowDown'){pitch=Math.max(-.12,Math.min(.75,pitch+(e.key==='ArrowUp'?.08:-.08)));draw()}else magnify(e.key==='+'?1:-1)}}
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('keydown',key);
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;observer?.observe(canvas);window.addEventListener('resize',draw);const themeObserver=new MutationObserver(draw);themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-apaz-theme']});draw();
 return ()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();themeObserver.disconnect();window.removeEventListener('resize',draw);root.removeEventListener('click',onClick)};
};
})();