/* Ordering: package picker, review, Stripe Checkout redirect, payment confirmation polling. No secrets here. */
(function(){
'use strict';
var N=window.NX;if(!N)return;var t=N.t,CFG=N.CFG;
function q(s){return document.querySelector(s)}function qa(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
var PK={
 starter:{eur:499,f:['f.p3','f.d1','f.resp','f.form','f.r1']},
 business:{eur:899,f:['f.p7','f.d2','f.resp','f.seo','f.wa','f.r2']},
 premium:{eur:1499,f:['f.p12','f.d3','f.multi','f.res','f.r3']}
};
function money(n){return '€'+String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+',00'}
var api=(CFG.ordersApi||'').replace(/\/$/,'');
var links=(CFG.stripe&&CFG.stripe.pk)||{};var linkMode=!api&&!!(links.starter||links.business||links.premium);

function orderPage(){
  var form=q('#orForm');if(!form)return;
  var m=/[?&]pkg=(starter|business|premium)/.exec(location.search);var cur=m?m[1]:'business';
  var steps=qa('#orSteps li');
  function step(n){steps.forEach(function(li,i){li.className=i===n?'on':(i<n?'done':'')});form.hidden=n!==0;q('#orReview').hidden=n!==1;window.scrollTo({top:0,behavior:'smooth'})}
  function draw(){
    var p=PK[cur];
    var pick=q('#orPick');pick.innerHTML='';
    Object.keys(PK).forEach(function(k){var b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',k===cur);b.textContent=t('pk.'+k)+' · '+money(PK[k].eur).replace(',00','');b.addEventListener('click',function(){cur=k;draw()});pick.appendChild(b)});
    q('#orSum').innerHTML='<h3>'+t('pk.'+cur)+'</h3><div class="pk-price">'+money(p.eur).replace(',00','')+'<small>'+t('pk.vat')+'</small></div><ul class="ticks">'+p.f.map(function(k){return '<li>'+t(k)+'</li>'}).join('')+'</ul>';
    q('#orScope').innerHTML=p.f.map(function(k){return '<li>'+t(k)+'</li>'}).join('');
    q('#orTotal').textContent=money(p.eur);
  }
  document.addEventListener('nx-lang',draw);draw();step(0);
  function err(id,key){var e=q(id);e.hidden=!key;e.textContent=key?t(key):''}
  form.addEventListener('submit',function(e){e.preventDefault();
    var d=new FormData(form);var emailOk=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(d.get('email')).trim());var ok=String(d.get('name')).trim()&&emailOk&&(linkMode||(String(d.get('company')).trim()&&String(d.get('phone')).trim().length>=5&&String(d.get('requirements')).trim().length>=10));
    if(!ok){err('#orErr1','or.err.field');return}err('#orErr1');step(1)});
  q('#orBack').addEventListener('click',function(){step(0)});
  q('#orPay').addEventListener('click',function(){
    if(!q('#oa').checked||!q('#os').checked){err('#orErr2','or.err.terms');return}err('#orErr2');
    var btn=q('#orPay');btn.disabled=true;btn.textContent=t('or.wait');
    var d=new FormData(form);
    if(linkMode){var L=links[cur];if(!L){btn.disabled=false;btn.textContent=t('or.pay');err('#orErr2','or.err');return}
      location.href=L+(L.indexOf('?')>-1?'&':'?')+'prefilled_email='+encodeURIComponent(String(d.get('email')).trim())+'&client_reference_id='+encodeURIComponent('web_'+cur+'_'+Date.now().toString(36));return}
    fetch(api+'/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({package:cur,name:d.get('name'),email:d.get('email'),company:d.get('company'),phone:d.get('phone'),requirements:d.get('requirements'),maintenance:q('#om').checked,consent:true,lang:N.lang()})})
    .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
    .then(function(x){if(x.ok&&x.j.url&&/^https:\/\/checkout\.stripe\.com\//.test(x.j.url)){location.href=x.j.url}else{throw new Error(x.j.error||'x')}})
    .catch(function(){btn.disabled=false;btn.textContent=t('or.pay');err('#orErr2','or.err')});
  });
  // availability
  function closed(){form.hidden=true;q('#orClosed').hidden=false;q('.or-sum')&&(q('.or-sum').hidden=true)}
  if(!api){if(linkMode){qa('.or-link').forEach(function(e){e.hidden=false});qa('.or-full').forEach(function(e){e.hidden=true;qa('input,textarea',e).forEach(function(i){i.required=false})})}else closed();return}
  fetch(api+'/health').then(function(r){return r.json()}).then(function(h){
    if(h.mode==='live'&&!h.liveApproved)closed();
    if(h.mode==='test')q('#orTest').hidden=false;
  }).catch(closed);
}

function thanksPage(){
  var w=q('#thWait');if(!w)return;
  var sid=(/[?&]sid=([A-Za-z0-9_]+)/.exec(location.search)||[])[1]||'';
  function show(id){['#thWait','#thPaid','#thFail'].forEach(function(s){q(s).hidden=s!==id});}
  var ref=sid.slice(-10);q('#thRef').textContent=ref;q('#thRef2').textContent=ref;
  if(!api||!sid){show('#thFail');return}
  var tries=0;
  (function poll(){
    fetch(api+'/order-status?sid='+encodeURIComponent(sid)).then(function(r){return r.json()}).then(function(j){
      if(j.status==='paid'){show('#thPaid')}
      else if(j.status==='failed'||j.status==='expired'||j.status==='unknown'){show('#thFail')}
      else if(++tries<30){setTimeout(poll,3000)}else{show('#thFail')}
    }).catch(function(){if(++tries<30)setTimeout(poll,3000);else show('#thFail')});
  })();
}
orderPage();thanksPage();
})();
