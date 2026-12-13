/* Shared behaviour for the five demonstration websites. Fictional content, nothing is sent anywhere. */
(function(){'use strict';
function q(s,r){return (r||document).querySelector(s)}function qa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
var kind=document.body.getAttribute('data-demo');
var btn=q('.d-menu'),nav=q('.d-links');
if(btn)btn.addEventListener('click',function(){var o=nav.classList.toggle('open');btn.setAttribute('aria-expanded',o)});
qa('.d-links a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open');if(btn)btn.setAttribute('aria-expanded','false')})});
function pressed(list,el){list.forEach(function(x){x.setAttribute('aria-pressed',x===el)})}
function note(id,txt){var n=q(id);if(n){n.hidden=false;n.textContent=txt}}
var D={
restaurant:function(){
  var tabs=qa('[data-tab]'),panes=qa('[data-pane]');
  tabs.forEach(function(t){t.addEventListener('click',function(){pressed(tabs,t);panes.forEach(function(p){p.hidden=p.getAttribute('data-pane')!==t.getAttribute('data-tab')})})});
  var f=q('#resForm');f.addEventListener('submit',function(e){e.preventDefault();var d=new FormData(f);note('#resOk','Demo: uw reservering voor '+d.get('n')+' personen op '+d.get('d')+' om '+d.get('t')+' is niet echt verstuurd. In een echt project komt hier uw reserveringssysteem.')});
},
salon:function(){
  var sel={s:null,t:null},sv=qa('[data-svc]'),sl=qa('[data-slot]');
  function sum(){var o=q('#bkSum');o.textContent=sel.s&&sel.t?'Demo-afspraak: '+sel.s+' om '+sel.t+'. Er wordt niets verstuurd.':'Kies een behandeling en een tijdstip.'}
  sv.forEach(function(b){b.addEventListener('click',function(){sel.s=b.getAttribute('data-svc');pressed(sv,b);sum()})});
  sl.forEach(function(b){b.addEventListener('click',function(){sel.t=b.getAttribute('data-slot');pressed(sl,b);sum()})});sum();
},
construction:function(){
  var ch=qa('[data-f]'),it=qa('[data-k]');
  ch.forEach(function(c){c.addEventListener('click',function(){pressed(ch,c);var f=c.getAttribute('data-f');it.forEach(function(i){i.hidden=!(f==='all'||i.getAttribute('data-k')===f)})})});
  var m=q('#m2'),t=q('#typ'),o=q('#est');function calc(){var v=Math.max(0,Number(m.value)||0)*Number(t.value);o.textContent='Voorbeeldberekening: ca. € '+Math.round(v).toLocaleString('nl-BE')+' (demo, niet-bindend, geen echte tarieven).'}
  m.addEventListener('input',calc);t.addEventListener('change',calc);calc();
},
realestate:function(){
  var ty=qa('[data-ty]'),mx=q('#mx'),cur='all';
  function run(){var max=Number(mx.value);qa('[data-p]').forEach(function(c){var ok=(cur==='all'||c.getAttribute('data-p')===cur)&&Number(c.getAttribute('data-price'))<=max;c.hidden=!ok});var n=qa('[data-p]').filter(function(c){return !c.hidden}).length;q('#cnt').textContent=n+' voorbeeldwoning'+(n===1?'':'en')}
  ty.forEach(function(b){b.addEventListener('click',function(){cur=b.getAttribute('data-ty');pressed(ty,b);run()})});mx.addEventListener('change',run);run();
},
shop:function(){
  var cart={},tot=q('#cartTotal'),cnt=q('#cartCount'),box=q('#cartItems'),panel=q('#cart');
  function draw(){var s=0,n=0,h='';Object.keys(cart).forEach(function(k){var c=cart[k];s+=c.p*c.n;n+=c.n;h+='<li><span>'+c.n+' × '+c.name+'</span><b>€ '+(c.p*c.n).toFixed(2).replace('.',',')+'</b></li>'});box.innerHTML=h||'<li class="muted">Uw winkelmand is leeg.</li>';tot.textContent='€ '+s.toFixed(2).replace('.',',');cnt.textContent=n}
  qa('[data-add]').forEach(function(b){b.addEventListener('click',function(){var k=b.getAttribute('data-add'),p=Number(b.getAttribute('data-price'));cart[k]=cart[k]||{name:k,p:p,n:0};cart[k].n++;draw();b.textContent='Toegevoegd';setTimeout(function(){b.textContent='In winkelmand'},900)})});
  q('#cartBtn').addEventListener('click',function(){panel.hidden=!panel.hidden});
  q('#checkout').addEventListener('click',function(){note('#coOk','Demo: hier start in een echt project de betaling. Er wordt niets besteld of afgerekend.')});
  var cat=qa('[data-cat]');cat.forEach(function(c){c.addEventListener('click',function(){pressed(cat,c);var f=c.getAttribute('data-cat');qa('[data-c]').forEach(function(i){i.hidden=!(f==='all'||i.getAttribute('data-c')===f)})})});
  draw();
}};
if(D[kind])D[kind]();
})();
