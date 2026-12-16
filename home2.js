/* Homepage: real before/after slider and its tabs. */
(function(){
var r=document.getElementById('tfRange'),o=document.getElementById('tfOld'),h=document.getElementById('tfHandle');
if(r&&o&&h){var u=function(){var v=r.value;o.style.clipPath='inset(0 '+(100-v)+'% 0 0)';h.style.left=v+'%'};r.addEventListener('input',u);u();}
var tabs=[].slice.call(document.querySelectorAll('.tf-tabs [role=tab]'));
tabs.forEach(function(b){b.addEventListener('click',function(){tabs.forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false')});
 [].forEach.call(document.querySelectorAll('.tf-pane'),function(p){p.hidden=p.getAttribute('data-pane')!==b.getAttribute('data-tf')})})});
})();
