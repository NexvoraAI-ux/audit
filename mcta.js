/* Sticky call-to-action on phones: visible after the hero, hidden while the scanner, contact form or a dialog is on screen. */
(function(){
var bar=document.getElementById('mcta');if(!bar||!('IntersectionObserver' in window))return;
document.body.classList.add('has-mcta');
var hero=document.querySelector('.hero'),hide={};
function upd(){var show=!hide.hero&&!hide.health&&!hide.contact&&!document.querySelector('dialog[open]');bar.classList.toggle('on',show);bar.setAttribute('aria-hidden',show?'false':'true');[].forEach.call(bar.querySelectorAll('a'),function(a){a.tabIndex=show?0:-1})}
var io=new IntersectionObserver(function(es){es.forEach(function(e){hide[e.target.getAttribute('data-mcta')]=e.isIntersecting});upd()},{threshold:0});
[['hero',hero],['health',document.getElementById('health')],['contact',document.getElementById('contact')]].forEach(function(p){if(p[1]){p[1].setAttribute('data-mcta',p[0]);hide[p[0]]=p[0]==='hero';io.observe(p[1])}});
document.addEventListener('click',function(){setTimeout(upd,50)});upd();
})();
