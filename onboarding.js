/* NEXVORA onboarding after a verified Stripe payment. The backend confirms payment with the Stripe API; this page never decides that an order is paid. */
(function(){
'use strict';
var API='https://script.google.com/macros/s/AKfycbwIZ9lt1UHsLrWfYrjowSuYyLMYo7G-PpmcYCh1z3zRuy742glnjpMiRSWHuP7x74K2/exec';
var NX=window.NX,t=NX.t;function $(i){return document.getElementById(i)}
var q=new URLSearchParams(location.search),sid=q.get('session_id'),o=q.get('o'),tk=q.get('t'),order=null,tries=0;
function fail(k){$('obCheck').hidden=true;$('obMain').hidden=true;$('obFailText').textContent=t(k);$('obFail').hidden=false}
function show(j){
  order=j;$('obCheck').hidden=true;$('obFail').hidden=true;$('obMain').hidden=false;$('obBadge').hidden=false;
  $('obNo').textContent=j.order;$('obTest').hidden=j.mode==='live';
  var f=$('obForm');f.full_name.value=f.full_name.value||j.name||'';f.company.value=f.company.value||j.company||'';f.email.value=f.email.value||j.email||'';
  f.phone.value=f.phone.value||j.phone||'';f.website.value=f.website.value||j.website||'';f.info.value=f.info.value||j.info||'';
  if(j.onboarded){$('obIntro').textContent=t('ob.again')}
  /* keep a reload-safe, shareable-only-by-email link in the address bar instead of the Stripe session id */
  try{history.replaceState(null,'','onboarding.html?o='+encodeURIComponent(j.order)+'&t='+encodeURIComponent(j.token)+'&lang='+NX.lang())}catch(x){}
}
function load(){
  var u=API+'?a=order&'+(sid?'session_id='+encodeURIComponent(sid):'o='+encodeURIComponent(o||'')+'&t='+encodeURIComponent(tk||''));
  if(!sid&&!(o&&tk)){fail('ob.unpaid');return}
  fetch(u,{credentials:'omit'}).then(function(r){return r.json()}).then(function(j){
    if(j&&j.ok){show(j);return}
    if(sid&&j&&j.code==='unpaid'&&tries++<4){setTimeout(load,4000);return}   // Bancontact/iDEAL can take a few seconds
    fail(j&&(j.code==='unpaid'||j.code==='not_found'||j.code==='bad_session')?'ob.unpaid':'ob.err');
  }).catch(function(){if(tries++<2)setTimeout(load,3000);else fail('ob.err')});
}
$('obForm').addEventListener('submit',function(e){
  e.preventDefault();var f=e.target,er=$('obErr'),b=f.querySelector('button[type=submit]');er.hidden=true;
  if(!f.checkValidity()){f.reportValidity();er.textContent=t('ob.invalid');er.hidden=false;return}
  b.disabled=true;var old=b.textContent;b.textContent=t('ob.sending');
  var d=new FormData(f),body=new URLSearchParams({a:'onboard',o:order.order,t:order.token,lang:NX.lang()});
  ['full_name','company','email','phone','website','info'].forEach(function(k){body.append(k,d.get(k)||'')});
  fetch(API,{method:'POST',body:body}).then(function(r){return r.json()}).then(function(j){
    if(!j||!j.ok){throw new Error(j&&j.code==='invalid'?'invalid':'err')}
    order=j;f.hidden=true;$('obIntro').hidden=true;$('obOk').textContent=t('ob.done');$('obOk').hidden=false;
  }).catch(function(x){er.textContent=t(x.message==='invalid'?'ob.invalid':'ob.err');er.hidden=false}).then(function(){b.disabled=false;b.textContent=old});
});
load();
})();
