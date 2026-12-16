/* NEXVORA privacy-friendly statistics: no cookies, no local storage, no IP or personal data.
   Sends an anonymous event (page, language, mobile/desktop, source domain) to our own backend.
   Respects Do Not Track and Global Privacy Control. Only active on the live domain.
   Owner opt-out for this browser: open any page with ?notrack=1 (undo with ?notrack=0). */
(function(){
var API='https://script.google.com/macros/s/AKfycbwIZ9lt1UHsLrWfYrjowSuYyLMYo7G-PpmcYCh1z3zRuy742glnjpMiRSWHuP7x74K2/exec';
if(!/(^|\.)nexvoraaistudio\.com$/.test(location.hostname))return;
if(navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.globalPrivacyControl)return;
try{if(/[?&]notrack=1/.test(location.search))localStorage.setItem('nx-notrack','1');if(/[?&]notrack=0/.test(location.search))localStorage.removeItem('nx-notrack');if(localStorage.getItem('nx-notrack')==='1')return;}catch(e){}
function src(){var m=/[?&]utm_source=([\w.-]+)/.exec(location.search);if(m)return m[1];try{var h=document.referrer&&new URL(document.referrer).hostname;return h&&!/nexvoraaistudio\.com$/.test(h)?h:''}catch(e){return ''}}
var page=(location.pathname.replace(/^\//,'')||'index.html'),s=src();
function send(e,x){try{var b=new URLSearchParams({a:'ev',e:e,p:page,l:(document.documentElement.lang||'').slice(0,2),d:innerWidth<768?'m':'d',r:s,x:x||''});
 if(navigator.sendBeacon)navigator.sendBeacon(API,b);else fetch(API,{method:'POST',body:b,keepalive:true,mode:'no-cors'})}catch(err){}}
window.NXT=send;
send('pageview');
document.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a,button');if(!a)return;var h=a.getAttribute('href')||'';
 if(/buy\.stripe\.com/.test(h)||a.id==='orPay'){var m=/[?&]pkg=(\w+)/.exec(location.search);send('checkout_click',m?m[1]:(a.getAttribute('data-order')||''))}
 else if(a.classList.contains('hc-fix')||a.id==='hcCta')send('fix_click');
 else if(/^mailto:/.test(h)||a.hasAttribute('data-email'))send('email_click');
 else if(/wa\.me|whatsapp/.test(h))send('whatsapp_click');
},true);
document.addEventListener('submit',function(ev){var f=ev.target;if(!f||!f.checkValidity||!f.checkValidity())return;
 if(f.id==='hcForm')send('scan_start');
 else if(f.id==='contactForm')send('contact_submit');
 else if(f.id==='callForm')send('call_submit');
},true);
})();
