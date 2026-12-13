/* NEXVORA AI site script: i18n, header/footer, demos. Owner settings in CFG. */
(function(){
'use strict';
var CFG={
  // Switch both flags to true ONLY after the domain works over HTTPS and sales@ receives mail (send yourself a test).
  ordersApi:'',                   // public URL of the order backend (Cloudflare Worker). Empty = online ordering closed, quotation form shown.
  domainLive:false,
  mailLive:false,
  emailOld:'hallakk111@gmail.com',
  emailNew:'sales@nexvoraaistudio.com',
  siteNew:'https://www.nexvoraaistudio.com',
  stripe:{audit:'https://buy.stripe.com/28E6oG3LD5nHgX0dKIbsc01',plus:'https://buy.stripe.com/3cI14maa13fz4aedKIbsc00',maint:'https://buy.stripe.com/fZu8wOaa1g2l8qu8qobsc05',pk:{starter:'https://buy.stripe.com/7sY28qci95nH5eidKIbsc02',business:'https://buy.stripe.com/eVq7sK5TL17r0Y20XWbsc03',premium:'https://buy.stripe.com/eVq5kC6XP4jD6im9usbsc04'}},      // paste Stripe Payment Link URLs here once live
  guarantee:false,               // set true only after legal review of the refund terms
  legal:'Hallak bv · VAT/enterprise no. BE1038952251 · Brusselsestraat 122, 9200 Dendermonde, Belgium'                       // company legal details line for the footer, once supplied
};
CFG.email=CFG.mailLive?CFG.emailNew:CFG.emailOld;
var T=window.NX_T,L=window.NX_LANGS;
var depth=document.documentElement.getAttribute('data-depth')||'';   // '' or '../'
function q(s,r){return (r||document).querySelector(s)}
function qa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
var lang=(function(){
  var m=/[?&]lang=(en|nl|fr|ar)/.exec(location.search);if(m){store('nx-lang',m[1]);return m[1]}
  var s=store('nx-lang');if(s&&L.indexOf(s)>-1)return s;
  var n=(navigator.language||'en').slice(0,2);return L.indexOf(n)>-1?n:'en';
})();
function t(k){var v=T[k];return v?v[L.indexOf(lang)]:k}
window.NX={t:t,lang:function(){return lang},CFG:CFG};

/* header + footer */
function chrome(){
  var h=q('#hdr'),f=q('#ftr');
  if(h)h.innerHTML='<a class="skip" href="#main">Skip to content</a><div class="hdr" id="hdrbar"><div class="wrap">'+
   '<a class="brand" href="'+depth+'index.html" aria-label="Nexvora AI">'+
   '<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0A1733"/><path d="M9 23V9l14 14V9" fill="none" stroke="#C9D1DD" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="9" r="2.4" fill="#4B78FF"/></svg>'+
   'Nexvora<small>AI</small></a>'+
   '<nav class="nav" id="nav" aria-label="Main">'+
   '<a href="'+depth+'index.html#services" data-i18n="nav.services"></a><a href="'+depth+'website.html" data-i18n="nav.web"></a><a href="'+depth+'index.html#packages" data-i18n="nav.packages"></a><a href="'+depth+'index.html#demos" data-i18n="nav.demos"></a>'+
   '<a href="'+depth+'index.html#pricing" data-i18n="nav.pricing"></a><a href="'+depth+'index.html#faq" data-i18n="nav.faq"></a><a href="'+depth+'index.html#contact" data-i18n="nav.contact"></a></nav>'+
   '<div class="hdr-end"><div class="lang" role="group" aria-label="Language">'+L.map(function(l){return '<button type="button" data-l="'+l+'" aria-pressed="false">'+l.toUpperCase()+'</button>'}).join('')+'</div>'+
   '<a class="btn btn-primary btn-sm" href="'+depth+'index.html#contact" data-i18n="nav.cta"></a></div>'+
   '<button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="nav" data-i18n-attr="aria-label:nav.menu"><span></span></button>'+
   '</div></div>';
  if(f)f.innerHTML='<footer class="ftr"><div class="wrap"><div class="ftr-grid"><div>'+
   '<a class="brand" href="'+depth+'index.html">Nexvora<small>AI</small></a><p data-i18n="ft.tag"></p></div>'+
   '<div><h4 data-i18n="nav.services"></h4><a href="'+depth+'audit.html" data-i18n="svc.audit.name"></a><a href="'+depth+'website.html" data-i18n="svc.web.name"></a><a href="'+depth+'assistant.html" data-i18n="svc.bot.name"></a><a href="'+depth+'automation.html" data-i18n="svc.auto.name"></a><a href="'+depth+'booking.html" data-i18n="svc.book.name"></a></div>'+
   '<div><h4 data-i18n="ft.legal"></h4><a href="'+depth+'privacy.html" data-i18n="ft.privacy"></a><a href="'+depth+'terms.html" data-i18n="ft.terms"></a>'+(CFG.guarantee?'<a href="'+depth+'terms.html#refund" data-i18n="ft.refund"></a>':'')+'</div></div>'+
   '<div class="copy"><span>© '+new Date().getFullYear()+' Nexvora AI</span><span data-i18n="ft.area"></span>'+(CFG.legal?'<span>'+CFG.legal+'</span>':'')+'</div></div></footer>';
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
function forms(){
  var f=q('#contactForm');
  if(f)f.addEventListener('submit',function(e){e.preventDefault();
    var d=new FormData(f);
    var sub='Enquiry from nexvora site: '+d.get('topic');if(reqKey)sub=t('req.'+reqKey+'.sub');
    var body='Name: '+d.get('name')+'\nEmail: '+d.get('email')+'\nWebsite: '+(d.get('web')||'-')+'\nInterested in: '+d.get('topic')+'\n\n'+d.get('msg');
    location.href='mailto:'+CFG.email+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);
    q('#contactOk').hidden=false});
  var c=q('#callForm');
  if(c){var di=q('#callDate');if(di){var m=new Date(Date.now()+864e5);di.min=m.toISOString().slice(0,10)}
    c.addEventListener('submit',function(e){e.preventDefault();var d=new FormData(c);
      location.href='mailto:'+CFG.email+'?subject='+encodeURIComponent('Introductory call request')+'&body='+encodeURIComponent('Name: '+d.get('name')+'\nEmail: '+d.get('email')+'\nPreferred day: '+d.get('date')+'\nPreferred time: '+d.get('slot')+'\n');
      q('#callOk').hidden=false})}
  var tp=q('#topic');if(tp){var l=['svc.audit.name','svc.plus.name','svc.web.name','svc.bot.name','svc.auto.name','svc.book.name'];
    var build=function(){var v=tp.value;tp.innerHTML='';l.forEach(function(k){var o=document.createElement('option');o.textContent=t(k);tp.appendChild(o)});if(v)tp.value=v};
    document.addEventListener('nx-lang',build);build()}
}

chrome();header();apply();consoleDemo();tabs();bot();booking();flow();forms();reqLinks();
})();
