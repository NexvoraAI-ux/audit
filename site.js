/* NEXVORA AI site script: i18n, header/footer, demos. Owner settings in CFG. */
(function(){
'use strict';
var CFG={
  // Switch both flags to true ONLY after the domain works over HTTPS and sales@ receives mail (send yourself a test).
  ordersApi:'',                   // public URL of the order backend (Cloudflare Worker). Empty = online ordering closed, quotation form shown.
  domainLive:false,
  mailLive:true,                  // sales@ tested on 13 Dec 2026: receives and sends
  formApi:'https://script.google.com/macros/s/AKfycbx9GoDD1_euOCHNXeVGa8VeZGTcrxOhYImI4sbMFzmxH9ncV-OdiO0UvQkz_P1oIhmsOw/exec',                     // Google Apps Script address (ends in /exec). Empty = the visitor's email app opens with the request ready to send.
  emailNew:'sales@nexvoraaistudio.com',
  siteNew:'https://www.nexvoraaistudio.com',
  stripe:{audit:'https://buy.stripe.com/28E6oG3LD5nHgX0dKIbsc01',plus:'https://buy.stripe.com/3cI14maa13fz4aedKIbsc00',maint:'https://buy.stripe.com/fZu8wOaa1g2l8qu8qobsc05',pk:{starter:'https://buy.stripe.com/7sY28qci95nH5eidKIbsc02',business:'https://buy.stripe.com/eVq7sK5TL17r0Y20XWbsc03',premium:'https://buy.stripe.com/eVq5kC6XP4jD6im9usbsc04'}},      // paste Stripe Payment Link URLs here once live
  sell3d:false,                  // owner approval needed: true shows the 3D Landing Page order button (live Stripe link below)
  stripe3d:{landing:'https://buy.stripe.com/9B68wOaa1bM5eOSbCAbsc06',business:'https://buy.stripe.com/dRm8wOdmdcQ9cGK220bsc07',premium:'https://buy.stripe.com/28E00iaa1g2lcGK7mkbsc08'}, // verified live-mode checkouts: 3D Landing Page EUR 999, Interactive 3D Business Website EUR 1,999
  price3d:false,                 // set true only after the owner approves the 3D starting prices (profitability check)
  guarantee:false,               // set true only after legal review of the refund terms
  legal:'Hallak bv · VAT/enterprise no. BE1038952251 · Brusselsestraat 122, 9200 Dendermonde, Belgium'                       // company legal details line for the footer, once supplied
};
CFG.email=CFG.emailNew;
var T=window.NX_T,L=window.NX_LANGS;
var depth=document.documentElement.getAttribute('data-depth')||'';   // '' or '../'
function q(s,r){return (r||document).querySelector(s)}
function qa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
var lang=(function(){
  var m=/[?&]lang=(en|nl|fr|ar)/.exec(location.search);if(m){store('nx-lang',m[1]);return m[1]}
  var s=store('nx-lang');if(s&&L.indexOf(s)>-1)return s;
  var n=(navigator.language||'nl').slice(0,2);return L.indexOf(n)>-1?n:'nl';
})();
function t(k){var v=T[k];return v?v[L.indexOf(lang)]:k}
window.NX={t:t,lang:function(){return lang},CFG:CFG};

/* header + footer */
function chrome(){
  var h=q('#hdr'),f=q('#ftr');
  if(h)h.innerHTML='<a class="skip" href="#main">Skip to content</a><div class="hdr" id="hdrbar"><div class="wrap">'+
   '<a class="brand" href="'+depth+'index.html" aria-label="NEXVORA AI Studio">'+
   '<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0A1733"/><path d="M9 23V9l14 14V9" fill="none" stroke="#C9D1DD" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="9" r="2.4" fill="#4B78FF"/></svg>'+
   'NEXVORA<small>AI Studio</small></a>'+
   '<nav class="nav" id="nav" aria-label="Main">'+
   '<a href="'+depth+'index.html#services" data-i18n="nav.services"></a><a href="'+depth+'website.html" data-i18n="nav.web"></a><a href="'+depth+'3d.html" data-i18n="nav.3d"></a><a href="'+depth+'index.html#packages" data-i18n="nav.packages"></a><a href="'+depth+'index.html#portfolio" data-i18n="nav.demos"></a>'+
   '<a href="'+depth+'about.html" data-i18n="nav.about"></a><a href="'+depth+'index.html#faq" data-i18n="nav.faq"></a><a href="'+depth+'index.html#contact" data-i18n="nav.contact"></a></nav>'+
   '<div class="hdr-end"><div class="lang" role="group" aria-label="Language">'+L.map(function(l){return '<button type="button" data-l="'+l+'" aria-pressed="false">'+l.toUpperCase()+'</button>'}).join('')+'</div>'+
   '<a class="btn btn-primary btn-sm" href="'+depth+'index.html#contact" data-i18n="nav.cta"></a></div>'+
   '<button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="nav" data-i18n-attr="aria-label:nav.menu"><span></span></button>'+
   '</div></div>';
  if(f)f.innerHTML='<footer class="ftr"><div class="wrap"><div class="ftr-grid"><div>'+
   '<a class="brand" href="'+depth+'index.html">NEXVORA<small>AI Studio</small></a><p data-i18n="ft.tag"></p></div>'+
   '<div><h4 data-i18n="nav.services"></h4><a href="'+depth+'audit.html" data-i18n="svc.audit.name"></a><a href="'+depth+'website.html" data-i18n="svc.web.name"></a><a href="'+depth+'3d.html" data-i18n="nav.3d"></a><a href="'+depth+'assistant.html" data-i18n="svc.bot.name"></a><a href="'+depth+'automation.html" data-i18n="svc.auto.name"></a><a href="'+depth+'booking.html" data-i18n="svc.book.name"></a></div>'+
   '<div><h4 data-i18n="ft.legal"></h4><a href="'+depth+'privacy.html" data-i18n="ft.privacy"></a><a href="'+depth+'terms.html" data-i18n="ft.terms"></a>'+(CFG.guarantee?'<a href="'+depth+'terms.html#refund" data-i18n="ft.refund"></a>':'')+'</div></div>'+
   '<div class="copy"><span><a data-email href="#"></a></span><span>© '+new Date().getFullYear()+' NEXVORA AI Studio</span><span data-i18n="ft.area"></span>'+(CFG.legal?'<span data-i18n="ft.legalline">'+CFG.legal+'</span>':'')+'</div></div></footer>';
}

/* apply language */
function apply(){
  document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  qa('[data-i18n]').forEach(function(e){e.textContent=t(e.getAttribute('data-i18n'))});
  qa('[data-i18n-ph]').forEach(function(e){e.placeholder=t(e.getAttribute('data-i18n-ph'))});
  qa('[data-i18n-attr]').forEach(function(e){e.getAttribute('data-i18n-attr').split(';').forEach(function(p){var a=p.split(':');e.setAttribute(a[0],t(a[1]))})});
  qa('.lang button').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-l')===lang)});
  var g=q('#guar');if(g)g.hidden=!CFG.guarantee;
  setOrders();
  qa('[data-email]').forEach(function(a){a.href='mailto:'+CFG.email;a.textContent=CFG.email});
  var sk=document.body.getAttribute('data-seo')||(q('#portfolio')?'seo':'');if(sk&&T[sk+'.title']){document.title=t(sk+'.title');var md=q('meta[name=description]');if(md&&T[sk+'.desc'])md.setAttribute('content',t(sk+'.desc'))}
  document.dispatchEvent(new CustomEvent('nx-lang'));
}
function setLang(l){lang=l;store('nx-lang',l);apply()}

/* order links: Stripe link if set, else prepared email */
function setOrders(){
  qa('[data-maint]').forEach(function(a){var l=CFG.stripe.maint;if(l){a.href=l;a.target='_blank';a.rel='noopener';a.hidden=false}else a.hidden=true});
  qa('[data-order]').forEach(function(a){
    var p=a.getAttribute('data-order'),link=CFG.stripe[p];
    if(link){a.href=link;a.target='_blank';a.rel='noopener';return}
    var name=p==='plus'?'Audit and redesign mockup (EUR 490 incl. 21% VAT)':'Website audit (EUR 149 incl. 21% VAT)';
    a.href='mailto:'+CFG.email+'?subject='+encodeURIComponent('Order: '+name)+'&body='+encodeURIComponent('Hello Nexvora AI,\n\nI would like to order: '+name+'.\n\nMy website: \nMy business: \nMy name: \n\nThank you.');
    a.removeAttribute('target');
  });
}

/* header behaviour */
function header(){
  var bar=q('#hdrbar'),nav=q('#nav'),btn=q('#menuBtn');
  function s(){bar.classList.toggle('scrolled',window.scrollY>8)}s();window.addEventListener('scroll',s,{passive:true});
  if(btn)btn.addEventListener('click',function(){var o=nav.classList.toggle('open');btn.setAttribute('aria-expanded',o)});
  qa('#nav a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open');if(btn)btn.setAttribute('aria-expanded','false')})});
  qa('.lang button').forEach(function(b){b.addEventListener('click',function(){setLang(b.getAttribute('data-l'))})});
}

/* hero console */
function consoleDemo(){
  var root=q('#console');if(!root)return;
  var data={s1:[88,64,52,58,71],s2:[74,58,81,46,62],s3:[61,72,69,55,48]};
  var cur='s1',out=q('#conScore'),bars=qa('.bar i',root),nums=qa('.chk em',root),raf;
  function run(){
    var v=data[cur],tot=Math.round(v.reduce(function(a,b){return a+b},0)/v.length),t0=null;
    bars.forEach(function(b,i){b.style.width=v[i]+'%'});
    nums.forEach(function(n,i){n.textContent=v[i]+'/100'});
    cancelAnimationFrame(raf);
    function step(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/900);out.textContent=Math.round(tot*(1-Math.pow(1-p,3)));if(p<1)raf=requestAnimationFrame(step)}
    raf=requestAnimationFrame(step);
  }
  qa('.con-pick button',root).forEach(function(b){b.addEventListener('click',function(){
    qa('.con-pick button',root).forEach(function(x){x.setAttribute('aria-pressed','false')});
    b.setAttribute('aria-pressed','true');cur=b.getAttribute('data-s');run();
  })});
  setTimeout(run,500);
}

/* demos */
function tabs(){
  var tb=qa('#demoTabs button');if(!tb.length)return;
  function show(id){tb.forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-t')===id)});
    qa('[data-pane]').forEach(function(p){p.hidden=p.getAttribute('data-pane')!==id})}
  tb.forEach(function(b){b.addEventListener('click',function(){show(b.getAttribute('data-t'))})});
  show(tb[0].getAttribute('data-t'));
}
function bot(){
  var chat=q('#chat');if(!chat)return;
  var chips=q('#chips'),form=q('#botForm'),inp=q('#botInput');
  function add(c,txt){var d=document.createElement('div');d.className='msg '+c;d.textContent=txt;chat.appendChild(d);chat.scrollTop=chat.scrollHeight}
  function build(){chat.innerHTML='';add('bot',t('bot.hello'));chips.innerHTML='';
    [1,2,3,4].forEach(function(i){var b=document.createElement('button');b.type='button';b.textContent=t('bot.q'+i);b.addEventListener('click',function(){ask(t('bot.q'+i),i)});chips.appendChild(b)})}
  function ask(txt,i){add('me',txt);setTimeout(function(){
    if(!i){var low=txt.toLowerCase();for(var k=1;k<=4&&!i;k++){t('bot.k'+k).split(',').forEach(function(w){if(!i&&w&&low.indexOf(w)>-1)i=k})}}
    add('bot',i?t('bot.a'+i):t('bot.fallback'))},450)}
  form.addEventListener('submit',function(e){e.preventDefault();var v=inp.value.trim();if(!v)return;inp.value='';ask(v,0)});
  document.addEventListener('nx-lang',build);build();
}
function booking(){
  var root=q('#bk');if(!root)return;var sel={s:null,d:null,h:null};
  var days=q('#bkDays'),hours=q('#bkHours'),svc=q('#bkSvc'),out=q('#bkOut');
  var slots=['09:30','10:30','11:30','14:00','15:00','16:30'];
  function pressed(c,b){qa('button',c).forEach(function(x){x.setAttribute('aria-pressed','false')});b.setAttribute('aria-pressed','true')}
  function build(){
    svc.innerHTML='';[1,2,3].forEach(function(i){var b=document.createElement('button');b.type='button';b.textContent=t('bk.s'+i);b.addEventListener('click',function(){sel.s=b.textContent;pressed(svc,b)});svc.appendChild(b)});
    days.innerHTML='';var d=new Date(),n=0;
    while(n<5){d=new Date(d.getTime()+864e5);if(d.getDay()===0)continue;n++;
      (function(dd){var b=document.createElement('button');b.type='button';b.textContent=dd.toLocaleDateString(lang==='ar'?'ar-EG':lang,{weekday:'short',day:'numeric',month:'short'});b.addEventListener('click',function(){sel.d=b.textContent;pressed(days,b)});days.appendChild(b)})(d)}
    hours.innerHTML='';slots.forEach(function(h){var b=document.createElement('button');b.type='button';b.textContent=h;b.addEventListener('click',function(){sel.h=h;pressed(hours,b)});hours.appendChild(b)});
    out.hidden=true;sel={s:null,d:null,h:null};
  }
  q('#bkGo').addEventListener('click',function(){out.hidden=false;
    out.textContent=(sel.s&&sel.d&&sel.h)?(t('bk.done')+'  '+sel.s+', '+sel.d+', '+sel.h):t('bk.pick')});
  document.addEventListener('nx-lang',build);build();
}
function flow(){
  var li=qa('#flow li');if(!li.length)return;var timers=[],done=q('#flowDone');
  function reset(){timers.forEach(clearTimeout);timers=[];li.forEach(function(x){x.classList.remove('on')});done.hidden=true}
  q('#flowRun').addEventListener('click',function(){reset();li.forEach(function(x,i){timers.push(setTimeout(function(){x.classList.add('on')},500*(i+1)))});timers.push(setTimeout(function(){done.hidden=false},500*(li.length+1)))});
  q('#flowReset').addEventListener('click',reset);
}

/* contact forms: open prepared email (no server needed) */
var reqKey=null;
function applyReq(k){
  var f=q('#contactForm');if(!f||!/^(quote|consult|proposal)$/.test(k||''))return false;
  reqKey=k;var tp=q('#topic'),m=q('#cm');
  if(tp){tp.value=t('svc.web.name')}
  if(m){m.value=t('req.'+k+'.msg')}
  return true;
}
function reqLinks(){
  var m=/[?&]req=(quote|consult|proposal)/.exec(location.search);
  document.addEventListener('nx-lang',function(){if(reqKey){var m2=q('#cm');var tp=q('#topic');if(tp)tp.value=t('svc.web.name');if(m2&&/\n$/.test(m2.value))m2.value=t('req.'+reqKey+'.msg')}});
  qa('a[data-req]').forEach(function(a){a.addEventListener('click',function(e){
    if(q('#contactForm')){e.preventDefault();applyReq(a.getAttribute('data-req'));history.replaceState(null,'','#contact');var c=q('#contact');if(c)c.scrollIntoView({behavior:'smooth'});var n=q('#cn');if(n)setTimeout(function(){n.focus({preventScroll:true})},500)}})});
  if(m)setTimeout(function(){applyReq(m[1]);var c=q('#contact');if(c&&location.hash==='#contact')c.scrollIntoView()},0);
}
function msgBox(f,cls){return q(cls,f)}
function one(v){return String(v||'').replace(/[ \t]*[\r\n]+[ \t]*/g,' / ').trim()}
/* request to sales@: through the Google form address when set, otherwise (or when that fails) through the visitor's own email app */
function sendForm(f,b,ok,btn){
  var form={assessment:'Free website assessment',consultation:'Consultation request'}[b.type]||{quote:'Quotation request',consult:'Consultation request',proposal:'Design proposal request'}[reqKey]||'Contact request';
  var msg=b.type==='consultation'?'Introductory call, preferred day '+b.day+', preferred time '+b.slot:one(b.message)||'Free website assessment requested';
  function mail(){location.href='mailto:'+CFG.email+'?subject='+encodeURIComponent('New form submission: '+form)+'&body='+encodeURIComponent('Name: '+one(b.name)+'\nEmail: '+one(b.email)+'\nWebsite: '+(one(b.website)||'-')+'\nInterested in: '+(one(b.topic)||form)+'\nMessage: '+msg);
    ok.hidden=false;ok.textContent=t('ct.sent')+' '+CFG.email}
  if(!CFG.formApi){mail();return}
  btn.disabled=true;
  fetch(CFG.formApi,{method:'POST',body:new URLSearchParams({form:form,name:b.name,email:b.email,website:b.website,topic:b.topic||form,message:msg,lang:lang,company_url:b.hp})}).then(function(r){return r.json()}).then(function(j){if(!j.ok)throw new Error('x');ok.hidden=false;ok.textContent=t('fm.ok');f.reset()}).catch(mail).then(function(){btn.disabled=false});
}
function submitLead(f){
  var ok=q('.okmsg',f),er=q('.errmsg',f),btn=q('button[type=submit]',f);ok.hidden=true;er.hidden=true;
  var d=new FormData(f);
  if(!f.checkValidity()){f.reportValidity();return}
  var api=(CFG.ordersApi||'').replace(/\/$/,'');
  var body={type:f.getAttribute('data-type'),name:d.get('name'),email:d.get('email'),website:d.get('website')||'',phone:'',message:d.get('message')||'',day:d.get('day')||'',slot:d.get('slot')||'',topic:d.get('topic')||'',lang:lang,hp:d.get('hp')||'',consent:!!d.get('consent'),t:Date.now()-(f._t0||Date.now())};
  if(!api){sendForm(f,body,ok,btn);return}
  if(body.type==='quote'&&reqKey)body.topic=(body.topic||'')+' ['+reqKey+']';
  btn.disabled=true;var old=btn.textContent;btn.textContent=t('fm.sending');
  fetch(api+'/lead',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){return{s:r.status,j:j}})}).then(function(x){
    if(x.s===200&&x.j&&x.j.ok){ok.hidden=false;ok.textContent=t('fm.ok');f.reset()}
    else{er.hidden=false;er.textContent=t('fm.err')}
  }).catch(function(){er.hidden=false;er.textContent=t('fm.err')}).then(function(){btn.disabled=false;btn.textContent=old;btn.setAttribute('data-i18n',btn.getAttribute('data-i18n'))});
}
function forms(){
  qa('form.lead-form').forEach(function(f){f._t0=Date.now();f.addEventListener('focusin',function(){if(!f._f){f._f=1;f._t0=Date.now()}},{once:false});
    f.addEventListener('submit',function(e){e.preventDefault();submitLead(f)})});
  var c=q('#callForm');
  if(c){var di=q('#callDate');if(di){var m=new Date(Date.now()+864e5);di.min=m.toISOString().slice(0,10)}}
  var tp=q('#topic');if(tp){var l=['svc.audit.name','svc.plus.name','svc.web.name','t3.home.h','svc.bot.name','svc.auto.name','svc.book.name'];
    var build=function(){var v=tp.value;tp.innerHTML='';l.forEach(function(k){var o=document.createElement('option');o.textContent=t(k);tp.appendChild(o)});if(v)tp.value=v};
    document.addEventListener('nx-lang',build);build()}
}

function portfolio(){
  var tb=qa('#pfTabs button');if(!tb.length)return;
  var D=q('#pfDesk'),M=q('#pfMob'),O=q('#pfOpen'),N=q('#pfName'),P=q('#pfDesc'),cur='restaurant';
  function show(id,focus){cur=id;tb.forEach(function(b){b.setAttribute('aria-selected',b.getAttribute('data-d')===id)});
    M.src=id+'.html';if(window.innerWidth>640)D.src=id+'.html';else D.removeAttribute('src');O.href=id+'.html';N.textContent=t('pf.'+id);P.textContent=t('pf.'+id+'.d')}
  tb.forEach(function(b){b.addEventListener('click',function(){show(b.getAttribute('data-d'))})});
  document.addEventListener('nx-lang',function(){N.textContent=t('pf.'+cur);P.textContent=t('pf.'+cur+'.d')});
  function fit(){[[D,1280,800],[M,390,844]].forEach(function(x){var f=x[0].parentNode,w=f.clientWidth-(f.classList.contains('pf-m')?10:0);if(!w)return;var k=w/x[1];x[0].style.transform='scale('+k+')';x[0].style.marginBottom=(-(x[2]-x[2]*k))+'px';x[0].style.height=x[2]+'px';x[0].style.width=x[1]+'px';f.style.height=(x[2]*k+30)+'px'})}
  window.addEventListener('resize',fit);setTimeout(fit,50);setTimeout(fit,600);
  var started=false;function go(){if(!started){started=true;show('restaurant')}}
  if('IntersectionObserver' in window){new IntersectionObserver(function(en,o){if(en[0].isIntersecting){go();o.disconnect()}},{rootMargin:'200px'}).observe(q('#portfolio'))}else go();
}
function beforeAfter(){
  var r=q('#baRange'),b=q('#baBefore'),h=q('#baHandle');if(!r)return;
  function u(){var v=r.value;b.style.clipPath='inset(0 '+(100-v)+'% 0 0)';h.style.left=v+'%'}
  r.addEventListener('input',u);u();
}
chrome();header();apply();document.documentElement.classList.remove('nx-wait');portfolio();beforeAfter();consoleDemo();tabs();bot();booking();flow();forms();reqLinks();
/* arriving from a demo at e.g. #contact: texts and images load after the first jump, so go to the right place again */
function anchor(){var h=location.hash,e=h.length>1&&document.getElementById(h.slice(1)),moved=false;if(!e)return;['wheel','touchstart','keydown','pointerdown'].forEach(function(x){window.addEventListener(x,function(){moved=true},{passive:true,once:true})});[60,500,1300].forEach(function(ms){setTimeout(function(){if(!moved)e.scrollIntoView({behavior:'instant',block:'start'})},ms)})}
anchor();
})();
