(()=>{
'use strict';
let visit=null,queue=Promise.resolve(),ending=false;
const page=()=>['home','catalog','detail','downloads','contact','profile','digital'].includes(view)?view:'other';
const device=()=>/iPad|Tablet|Android(?!.*Mobile)/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'tablet':/Mobi|iPhone|Android/i.test(navigator.userAgent)?'mobile':'desktop';
function report(kind='resume',force=false){
 if(!account?.id||!authClient||ending||document.hidden)return;
 const user=account.id,now=Date.now(),currentPage=page();
 if(!visit||visit.user!==user||now-visit.last>90000){visit={id:crypto.randomUUID(),user,last:0,page:null,kind,created:false};}
 const v=visit;
 if(!force&&v.page===currentPage&&now-v.last<25000)return;
 v.page=currentPage;v.last=now;
 queue=queue.catch(()=>{}).then(async()=>{
 if(account?.id!==user||visit!==v)return;
 try{
 if(!v.created){const r=await authClient.from('apaz_visits').insert({id:v.id,user_id:user,entry_kind:v.kind,device:device(),page:currentPage});if(r.error&&r.error.code!=='23505')throw r.error;v.created=true;}
 else{const r=await authClient.from('apaz_visits').update({page:currentPage}).eq('id',v.id).eq('user_id',user);if(r.error)throw r.error;}
 }catch(e){v.last=0;console.warn('Visit analytics:',e?.code||'unavailable');}
 });
}
const baseEnter=enter;enter=function(user,kind='resume'){const result=baseEnter(user);if(result){visit=null;report(kind,true)}return result};
const baseGo=go;go=function(v){const result=baseGo(v);if(account&&visit)report();return result};
const baseLogout=logoutAccount;logoutAccount=async function(){if(ending||loggingOut)return;ending=true;const v=visit,user=account?.id;try{if(v&&user===v.user){await Promise.race([queue.catch(()=>{}).then(async()=>{if(v.created&&account?.id===user)await authClient.from('apaz_visits').update({ended_at:new Date().toISOString()}).eq('id',v.id).eq('user_id',user)}),new Promise(r=>setTimeout(r,1500))])}}catch{}finally{visit=null;try{await baseLogout()}finally{ending=false}}};
setInterval(()=>report(),25000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)report('resume',true)});
if(account)report('resume',true);
})();

(()=> {
'use strict';
// Collect only event categories; no IP, email, user ID, raw referrer or cookies.
function trafficSource(href,referrer,ua){
 const names={tiktok:'TikTok','tik-tok':'TikTok',tt:'TikTok',instagram:'Instagram',ig:'Instagram',google:'Google',google_ads:'Google',googleads:'Google',facebook:'Facebook',fb:'Facebook',whatsapp:'WhatsApp',telegram:'Telegram',youtube:'YouTube',yt:'YouTube'};
 let url,host='';try{url=new URL(href)}catch{return 'Direct / unknown'}
 const tagged=(url.searchParams.get('utm_source')||'').trim().toLowerCase();
 if(Object.prototype.hasOwnProperty.call(names,tagged))return names[tagged];
 if(url.searchParams.has('ttclid'))return 'TikTok';
 if(['gclid','gbraid','wbraid'].some(k=>url.searchParams.has(k)))return 'Google';
 try{host=new URL(referrer).hostname.toLowerCase()}catch{}
 const domain=d=>host===d||host.endsWith('.'+d);
 if(domain('tiktok.com'))return 'TikTok';
 if(domain('instagram.com'))return 'Instagram';
 if(/(^|\.)google\.(com|[a-z]{2,3}|(?:com|co)\.[a-z]{2})$/.test(host))return 'Google';
 if(domain('facebook.com')||domain('fb.com')||domain('fb.me'))return 'Facebook';
 if(domain('whatsapp.com')||domain('wa.me'))return 'WhatsApp';
 if(domain('t.me')||domain('telegram.org')||domain('telegram.me'))return 'Telegram';
 if(domain('youtube.com')||domain('youtu.be'))return 'YouTube';
 if(/Instagram/i.test(ua))return 'Instagram';
 if(/TikTok|musical_ly|BytedanceWebview/i.test(ua))return 'TikTok';
 return tagged||(host&&host!==url.hostname)?'Other':'Direct / unknown';
}
async function trafficCountry(){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),2500);
 try{
  const response=await fetch('/cdn-cgi/trace',{cache:'no-store',credentials:'omit',signal:ctrl.signal,referrerPolicy:'no-referrer'});
  if(!response.ok)return null;
  const code=(await response.text()).match(/^loc=([A-Z]{2})\r?$/m)?.[1];
  return code&&code!=='XX'?code:null;
 }catch{return null}finally{clearTimeout(timer)}
}
function writeTraffic(row){
 if(!authClient)return;
 authClient.from('apaz_traffic_events').insert(row).then(({error})=>{if(error)console.warn('Traffic analytics:',error.code||'unavailable')}).catch(()=>{});
}
let sentVisit=false;
async function logVisit(){
 if(sentVisit||!authClient)return;
 sentVisit=true;
 const source=trafficSource(location.href,document.referrer,navigator.userAgent);
 const country=await trafficCountry();
 writeTraffic({kind:'visit',source,country});
}
if(authClient)void logVisit();else window.addEventListener('load',()=>{void logVisit()},{once:true});
document.addEventListener('click',e=>{
 const target=e.target instanceof Element?e.target:null;
 if(!target||!e.isTrusted)return;
 const wa=target.closest('a[href],button[data-action="wa"]');
 if(wa&&!wa.disabled){
  let isWa=wa.matches('button[data-action="wa"]')&&/^\d{8,15}$/.test(String(settings.phone||'').replace(/\D/g,''));
  if(wa.matches('a[href]')){try{const u=new URL(wa.href);isWa=u.protocol==='https:'&&['wa.me','api.whatsapp.com','web.whatsapp.com'].includes(u.hostname)||u.protocol==='whatsapp:'}catch{}}
  if(isWa)writeTraffic({kind:'whatsapp'});
 }
 const car=target.closest('[data-brand],[data-model]');
 if(!car||!account||view!=='detail')return;
 const b=brands.find(x=>x.id===selectedBrand&&x.models.includes(selectedModel));
 if(!b||(!car.dataset.brand&&car.dataset.model!==selectedModel))return;
 const vehicle=(b.name+' '+selectedModel).trim().slice(0,100);
 if(vehicle)writeTraffic({kind:'vehicle',vehicle});
});
})();
