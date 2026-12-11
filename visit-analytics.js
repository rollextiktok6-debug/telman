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