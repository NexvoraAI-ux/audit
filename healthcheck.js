/* NEXVORA Website Health Check: real analysis via Google PageSpeed Insights API v5.
   No invented scores: everything shown comes from the API response.
   Owner setting: HC.psiKey = a free Google API key restricted to https://www.nexvoraaistudio.com/* (optional; without it Google's shared keyless quota is used). */
(function(){
'use strict';
var HC={
  psiKey:'',                       // optional free PageSpeed Insights API key (restrict it by HTTP referrer in Google Cloud)
  api:'https://www.googleapis.com/pagespeedonline/v5/runPagespeed',
  cacheMs:60*60*1000,              // reuse a result for the same URL for 1 hour
  maxPerHour:6,                    // scans per browser per hour (cached results do not count)
  minGapMs:15000,                  // minimum time between two new scans
  timeoutMs:120000,
  offerFrom:199
};
var NX=window.NX;if(!NX||!document.getElementById('health'))return;
var t=NX.t,CFG=NX.CFG;
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function md(s){return String(s||'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/`/g,'').replace(/\s+/g,' ').trim()}
function store(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}}
function lang(){return NX.lang()}
function li(){var l=lang();return l==='nl'?1:0}

/* ---------- secure URL validation ---------- */
var BAD_TLD=/\.(local|localhost|internal|intranet|lan|home|corp|private|test|example|invalid|onion|arpa|localdomain)$/i;
function privIPv4(h){return /^\d{1,3}(\.\d{1,3}){3}$/.test(h)}  // every IPv4 literal is refused (blocks 10/8, 127/8, 169.254/16, 172.16/12, 192.168/16, 100.64/10, 0/8 …); business sites use a domain name
function normalise(raw){
  var s=String(raw||'').trim();
  if(!s)return{err:'hc.e.empty'};
  if(s.length>2000||/[\s<>"'`\\]/.test(s))return{err:'hc.e.url'};
  if(!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)){if(/^[a-z][a-z0-9+.-]*:/i.test(s)&&!/^[^:]+:\d/.test(s))return{err:'hc.e.url'};s='https://'+s}
  var u;try{u=new URL(s)}catch(e){return{err:'hc.e.url'}}
  if(u.protocol!=='https:'&&u.protocol!=='http:')return{err:'hc.e.url'};
  if(u.username||u.password)return{err:'hc.e.url'};
  var h=u.hostname.toLowerCase().replace(/\.$/,'');
  if(!h||h.indexOf('[')===0||h.indexOf(':')>-1)return{err:'hc.e.private'};            // IPv6 literals (::1, fc00::/7, fe80::/10 …)
  if(privIPv4(h)||/^\d+$/.test(h)||/^0x/i.test(h))return{err:'hc.e.private'};          // IPv4 literals, decimal/hex IP tricks
  if(h==='localhost'||BAD_TLD.test(h))return{err:'hc.e.private'};
  if(h.indexOf('.')<0||!/^[a-z0-9.-]+$/.test(h))return{err:'hc.e.url'};
  var tld=h.split('.').pop();if(!/^([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld))return{err:'hc.e.url'};
  if(h.split('.').some(function(p){return !p||p.length>63||/^-|-$/.test(p)}))return{err:'hc.e.url'};
  if(u.port&&u.port!=='80'&&u.port!=='443')return{err:'hc.e.private'};
  u.hash='';
  return{url:u.href,host:h};
}

/* ---------- rate limiting + cache (per browser) ---------- */
function stamps(){try{return JSON.parse(store('nx-hc-n')||'[]').filter(function(x){return Date.now()-x<3600e3})}catch(e){return[]}}
function canScan(){var s=stamps();if(s.length>=HC.maxPerHour)return false;if(s.length&&Date.now()-s[s.length-1]<HC.minGapMs)return false;return true}
function count(){var s=stamps();s.push(Date.now());store('nx-hc-n',JSON.stringify(s))}
function ckey(u){return 'nx-hc:'+lang()+':'+u}
function cget(u){try{var c=JSON.parse(store(ckey(u))||'null');if(c&&Date.now()-c.at<HC.cacheMs)return c}catch(e){}return null}
function cset(u,r){try{store(ckey(u),JSON.stringify(r))}catch(e){/* quota: ignore */}
  try{for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf('nx-hc:')===0){var c=JSON.parse(localStorage.getItem(k));if(!c||Date.now()-c.at>HC.cacheMs)localStorage.removeItem(k)}}}catch(e){}}

/* ---------- PageSpeed Insights ---------- */
var ctrl=null;
function psi(url,strategy,signal){
  var p=['url='+encodeURIComponent(url),'strategy='+strategy,'locale='+lang()];
  ['performance','seo','accessibility','best-practices'].forEach(function(c){p.push('category='+c.toUpperCase().replace('-','_'))});
  if(HC.psiKey)p.push('key='+encodeURIComponent(HC.psiKey));
  return fetch(HC.api+'?'+p.join('&'),{signal:signal,credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'}).then(function(r){
    return r.json().catch(function(){return{}}).then(function(j){
      if(r.ok&&j.lighthouseResult)return j;
      var m=(j.error&&j.error.message)||'',e=new Error(m);
      e.code=r.status===429||/quota|rate/i.test(m)?'hc.e.busy':/FAILED_DOCUMENT_REQUEST|ERRORED_DOCUMENT_REQUEST|DNS|NO_FCP|NOT_HTML|unable to (resolve|reach|load)|status code|ERRORED_/i.test(m)?'hc.e.unreach':'hc.e.gen';
      throw e});
  });
}
var CATS=['performance','seo','accessibility','best-practices'];
var SKIP={'manual':1,'informative':1,'notApplicable':1,'error':1};
var METRICS={'first-contentful-paint':'FCP','largest-contentful-paint':'LCP','total-blocking-time':'TBT','cumulative-layout-shift':'CLS','speed-index':'SI','interaction-to-next-paint':'INP','server-response-time':'TTFB'};
function slim(j){
  var lr=j.lighthouseResult,a=lr.audits,o={scores:{},lab:{},issues:[],field:null};
  CATS.forEach(function(c){var x=lr.categories[c];if(x&&x.score!=null)o.scores[c]=Math.round(x.score*100)});
  Object.keys(METRICS).forEach(function(id){var x=a[id];if(x&&x.numericValue!=null)o.lab[METRICS[id]]={v:x.numericValue,d:x.displayValue||'',s:x.score}});
  var seen={};
  CATS.forEach(function(c){var x=lr.categories[c];if(!x)return;
    x.auditRefs.forEach(function(ref){
      var au=a[ref.id];if(!au||seen[ref.id]||SKIP[au.scoreDisplayMode]||au.score==null||au.score>=0.9)return;
      if(ref.group==='hidden'||(c==='performance'&&ref.group==='metrics'))return;                       // metrics are shown separately
      if(c==='performance'&&!ref.weight&&!au.details&&!au.metricSavings)return;
      seen[ref.id]=1;
      var ms=(au.details&&au.details.overallSavingsMs)||0,bytes=(au.details&&au.details.overallSavingsBytes)||0;
      if(au.metricSavings){for(var k in au.metricSavings){if((k==='LCP'||k==='FCP')&&au.metricSavings[k]>ms)ms=au.metricSavings[k]}}
      o.issues.push({id:ref.id,c:c,title:md(au.title),desc:md(String(au.description||'').replace(/\s*\[[^\]]*\]\([^)]*\)\.?\s*$/,'')).slice(0,400),score:au.score,w:ref.weight||0,ms:Math.round(ms),kb:Math.round(bytes/1024),dv:au.displayValue||''});
    })});
  o.issues.sort(function(x,y){var px=x.c==='performance'?0:1,py=y.c==='performance'?0:1;
    if(px!==py)return px-py;if(px===0&&(y.ms||x.ms))return y.ms-x.ms;return (x.score-y.score)||(y.w-x.w)});
  function fld(le,origin){if(!le||!le.metrics)return null;var m=le.metrics,r={origin:origin,overall:le.overall_category||'',m:{}};
    [['LCP','LARGEST_CONTENTFUL_PAINT_MS'],['INP','INTERACTION_TO_NEXT_PAINT'],['CLS','CUMULATIVE_LAYOUT_SHIFT_SCORE'],['FCP','FIRST_CONTENTFUL_PAINT_MS'],['TTFB','EXPERIMENTAL_TIME_TO_FIRST_BYTE']].forEach(function(p){var x=m[p[1]];if(x&&x.percentile!=null)r.m[p[0]]={v:x.percentile,cat:x.category}});
    return Object.keys(r.m).length?r:null}
  o.field=fld(j.loadingExperience&&j.loadingExperience.id?j.loadingExperience:null,false)||fld(j.originLoadingExperience,true);
  o.final=lr.finalDisplayedUrl||lr.finalUrl||j.id;
  return o;
}

/* ---------- UI ---------- */
var form=$('hcForm'),inp=$('hcUrl'),err=$('hcErr'),load=$('hcLoad'),res=$('hcRes'),btn=form.querySelector('button[type=submit]');
var last=null,timer=null;
function showErr(k,extra){err.textContent=t(k)+(extra?' '+extra:'');err.hidden=false}
function loading(on){
  clearInterval(timer);load.hidden=!on;btn.disabled=on;inp.readOnly=on;form.classList.toggle('busy',on);
  if(!on)return;
  var step=1,bar=$('hcBar'),msg=$('hcStep'),t0=Date.now();
  msg.textContent=t('hc.l.1');bar.style.transform='scaleX(0.02)';
  timer=setInterval(function(){var s=(Date.now()-t0)/1000;
    bar.style.transform='scaleX('+Math.min(0.95,1-Math.exp(-s/22)).toFixed(3)+')';
    var n=Math.min(6,1+Math.floor(s/7));if(n!==step){step=n;msg.textContent=t('hc.l.'+n)}},250);
}
function color(s){return s>=90?'good':s>=50?'mid':'bad'}
function ring(score,label){
  var c=color(score),r=44,C=2*Math.PI*r;
  return '<div class="hc-ring '+c+'"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="'+r+'"/><circle class="val" cx="50" cy="50" r="'+r+'" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+C.toFixed(1)+'" data-off="'+(C*(1-score/100)).toFixed(1)+'"/></svg>'+
    '<b data-to="'+score+'">0</b><span>'+esc(label)+'</span><i class="sr">'+score+'/100</i></div>';
}
function fmt(k,v){if(k==='CLS')return v.toFixed(2);return v>=1000?(v/1000).toFixed(1).replace('.',lang()==='nl'||lang()==='fr'?',':'.')+' s':Math.round(v)+' ms'}
function labCat(k,x){return x.s==null?'':x.s>=0.9?'good':x.s>=0.5?'mid':'bad'}
function fieldCat(c){return c==='FAST'?'good':c==='AVERAGE'?'mid':c==='SLOW'?'bad':''}
function hasProblems(r){
  var list=[r.m].concat(r.d?[r.d]:[]),bad=false;
  list.forEach(function(x){CATS.forEach(function(c){if(x.scores[c]!=null&&x.scores[c]<90)bad=true})});
  if(r.m.field&&(r.m.field.overall==='SLOW'||r.m.field.overall==='AVERAGE'))bad=true;
  return bad;
}
function explain(i){var ex=window.NX_HC_EXPLAIN[i.id],l=lang();
  if(ex&&(l==='en'||l==='nl'))return ex[li()];
  return t('hc.g.'+i.c);
}
function render(r){
  last=r;var m=r.m,d=r.d,h='';
  var when=new Date(r.at).toLocaleString(lang()==='ar'?'ar':lang()+'-BE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  h+='<div class="hc-rhead"><div><span>'+esc(t('hc.r.for'))+'</span><b>'+esc(r.host)+'</b><small>'+esc(t('hc.r.at'))+' '+esc(when)+(r.cached?' '+esc(t('hc.r.cached')):'')+' · Google PageSpeed Insights</small></div><button type="button" class="btn btn-ghost-d btn-sm" id="hcAgain">'+esc(t('hc.r.again'))+'</button></div>';
  if(r.partial)h+='<p class="hc-warn">'+esc(t('hc.e.part'))+'</p>';
  var bad=hasProblems(r);
  if(bad)h+='<div class="hc-alert"><div><b>'+esc(t('hc.o.h'))+'</b><span>'+esc(t('hc.o.price'))+'</span></div><button type="button" class="btn btn-light hc-fix">'+esc(t('hc.o.cta'))+' →</button></div>';
  else h+='<div class="hc-alert ok"><div><b>✓ '+esc(t('hc.ok.h'))+'</b></div></div>';
  /* performance + load time */
  var lcp=m.lab.LCP;
  h+='<div class="hc-top"><div class="hc-card hc-big">'+ring(m.scores.performance,t('hc.mperf'))+'</div>'+
     '<div class="hc-card hc-big">'+(d&&d.scores.performance!=null?ring(d.scores.performance,t('hc.dperf')):'<p class="hc-sub">'+esc(t('hc.e.part'))+'</p>')+'</div>'+
     (lcp?'<div class="hc-card hc-load-t '+labCat('LCP',lcp)+'"><span>'+esc(t('hc.load'))+'</span><b>'+esc(fmt('LCP',lcp.v))+'</b><small>'+esc(t('hc.load.d'))+'</small></div>':'')+'</div>';
  h+='<div class="hc-card hc-q"><div class="hc-q-h"><h3>'+esc(t('hc.quality'))+'</h3><small>'+esc(t('hc.quality.d'))+'</small></div><div class="hc-rings three">'+
     ['seo','accessibility','best-practices'].map(function(c){return m.scores[c]==null?'':ring(m.scores[c],t('hc.c.'+c))}).join('')+'</div></div>';
  h+='<p class="hc-legend"><i class="good"></i><i class="mid"></i><i class="bad"></i>'+esc(t('hc.legend'))+'</p>';
  /* core web vitals */
  h+='<div class="hc-card hc-cwv"><div class="hc-cwv-h"><b>'+esc(t('hc.cwv'))+'</b>';
  var rows=[];
  if(m.field){var ok=m.field.overall==='FAST';
    h+='<em class="'+(ok?'good':'bad')+'">'+esc(t(ok?'hc.cwv.pass':'hc.cwv.fail'))+'</em></div><small>'+esc(t(m.field.origin?'hc.cwv.origin':'hc.cwv.field'))+'</small>';
    ['LCP','INP','CLS'].forEach(function(k){var x=m.field.m[k];if(x)rows.push([k,fmt(k,k==='CLS'?x.v/100:x.v),fieldCat(x.cat)])});
  }else{
    h+='</div><small>'+esc(t('hc.cwv.lab'))+'</small>';
    ['LCP','TBT','CLS','FCP'].forEach(function(k){var x=m.lab[k];if(x)rows.push([k,k==='CLS'?x.v.toFixed(2):fmt(k,x.v),labCat(k,x)])});
  }
  h+='<ul>'+rows.map(function(x){return '<li class="'+x[2]+'"><span>'+esc(t('hc.m.'+x[0]))+' <i>'+x[0]+'</i></span><b>'+esc(x[1])+'</b></li>'}).join('')+'</ul></div>';
  /* detected problems + recommended improvements */
  var iss=m.issues;
  function sav(i){return (i.ms>=100||i.kb>=20)?'<small>'+esc(t('hc.save'))+': '+[i.ms>=100?'≈ '+fmt('X',i.ms):'',i.kb>=20?'≈ '+i.kb+' KB':''].filter(Boolean).join(' · ')+'</small>':''}
  h+='<div class="hc-grid2 hc-pr"><div class="hc-card hc-iss"><h3>'+esc(t('hc.probs'))+'</h3><p class="hc-sub">'+esc(t('hc.issues.sub'))+'</p>';
  if(!iss.length)h+='<p class="hc-none">'+esc(t('hc.none'))+'</p>';
  else h+='<ol>'+iss.map(function(i,n){return '<li class="'+(i.score<0.5?'bad':'mid')+(n>=6?' more':'')+'"><div><b>'+esc(i.title)+'</b><span class="tag">'+esc(t('hc.c.'+i.c))+'</span></div><p>'+esc(explain(i))+'</p></li>'}).join('')+'</ol>'+
    (iss.length>6?'<button type="button" class="hc-more" id="hcMore" aria-expanded="false">'+esc(t('hc.issues.more'))+' ('+iss.length+')</button>':'');
  h+='</div><div class="hc-card hc-recs"><h3>'+esc(t('hc.recs'))+'</h3><p class="hc-sub">'+esc(t('hc.recs.sub'))+'</p>';
  var recs=iss.filter(function(i){return i.desc}).slice(0,6);
  if(!recs.length)h+='<p class="hc-none">'+esc(t('hc.none'))+'</p>';
  else h+='<ul>'+recs.map(function(i){return '<li><b>'+esc(i.title)+'</b><p>'+esc(i.desc)+'</p>'+sav(i)+'</li>'}).join('')+'</ul>';
  h+='</div></div>';
  /* offer or honest positive result */
  if(bad){
    var top=iss.slice(0,3).map(function(i){return '<li>'+esc(i.title)+'</li>'}).join('');
    h+='<div class="hc-offer" id="hcOffer"><div class="hc-offer-in"><h3>'+esc(t('hc.o.h'))+'</h3><p class="hc-price">'+esc(t('hc.o.price'))+'</p><p>'+esc(t('hc.o.p'))+'</p>'+
      (top?'<div class="hc-found"><b>'+esc(t('hc.o.found'))+'</b><ul>'+top+'</ul></div>':'')+
      '<ul class="hc-incl"><li>'+esc(t('hc.o.1'))+'</li><li>'+esc(t('hc.o.2'))+'</li><li>'+esc(t('hc.o.3'))+'</li><li>'+esc(t('hc.o.4'))+'</li></ul>'+
      '<button type="button" class="btn btn-light hc-cta" id="hcCta">'+esc(t('hc.o.cta'))+' →</button><small>'+esc(t('hc.o.fine'))+'</small></div></div>';
  }else{
    h+='<div class="hc-okbox"><h3>✓ '+esc(t('hc.ok.h'))+'</h3><p>'+esc(t('hc.ok.p'))+'</p><a class="btn btn-line" href="#contact">'+esc(t('hc.ok.b'))+'</a></div>';
  }
  res.innerHTML=h;res.hidden=false;
  animate();
  $('hcAgain').onclick=function(){res.hidden=true;inp.readOnly=false;inp.focus();inp.select();form.scrollIntoView({behavior:'smooth',block:'center'})};
  var mo=$('hcMore');if(mo)mo.onclick=function(){var open=res.classList.toggle('all');mo.setAttribute('aria-expanded',open);mo.textContent=open?t('hc.issues.less'):t('hc.issues.more')+' ('+iss.length+')'};
  res.querySelectorAll('#hcCta,.hc-fix').forEach(function(b){b.onclick=openLead});
}
function animate(){
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(function(){
    res.querySelectorAll('.hc-ring .val').forEach(function(c){c.style.strokeDashoffset=c.getAttribute('data-off')});
    res.querySelectorAll('.hc-ring b').forEach(function(b){var to=+b.getAttribute('data-to');if(reduce){b.textContent=to;return}
      var t0=performance.now();(function f(now){var p=Math.min(1,(now-t0)/1400),e=1-Math.pow(1-p,3);b.textContent=Math.round(to*e);if(p<1)requestAnimationFrame(f)})(t0)});
  });
}

function run(e){
  e.preventDefault();err.hidden=true;
  var n=normalise(inp.value);if(n.err){showErr(n.err);inp.focus();return}
  inp.value=n.url.replace(/^https:\/\//,'').replace(/\/$/,'');
  var c=cget(n.url);if(c){c.cached=true;render(c);res.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(!canScan()){showErr('hc.e.rate');return}
  count();res.hidden=true;loading(true);
  ctrl=window.AbortController?new AbortController():null;var sig=ctrl&&ctrl.signal;
  var to=setTimeout(function(){if(ctrl)ctrl.abort('timeout')},HC.timeoutMs);
  var pm=psi(n.url,'mobile',sig),pd=psi(n.url,'desktop',sig).then(function(x){return x},function(er){return{_err:er}});
  pm.then(function(jm){return pd.then(function(jd){
      var r={url:n.url,host:n.host,at:Date.now(),m:slim(jm),d:jd._err?null:slim(jd),partial:!!jd._err};
      try{r.host=new URL(r.m.final).hostname}catch(x){}
      if(!r.partial)cset(n.url,r);
      loading(false);render(r);res.scrollIntoView({behavior:'smooth',block:'start'});
    })}).catch(function(er){
      loading(false);
      if(er&&er.name==='AbortError'){if(ctrl&&ctrl._user)return;showErr('hc.e.timeout');return}
      showErr(er&&er.code?er.code:'hc.e.gen');
    }).then(function(){clearTimeout(to)});
}
form.addEventListener('submit',run);
$('hcCancel').addEventListener('click',function(){if(ctrl){ctrl._user=1;ctrl.abort()}loading(false)});
document.addEventListener('nx-lang',function(){if(last&&!res.hidden){var c=cget(last.url);render(c?Object.assign(c,{cached:last.cached}):last)}if(!load.hidden)$('hcStep').textContent=t('hc.l.1')});

/* ---------- lead form ---------- */
var dlg=$('hcLead'),lf=$('hcLeadForm');
function issueText(r){
  var x=[];
  [['m','Mobile'],['d','Desktop']].forEach(function(p){var s=r[p[0]];if(s)x.push(p[1]+': '+CATS.map(function(c){return c+' '+(s.scores[c]==null?'-':s.scores[c])}).join(', '))});
  if(r.m.field)x.push('Core Web Vitals ('+(r.m.field.origin?'origin':'page')+', real users): '+r.m.field.overall+' — '+Object.keys(r.m.field.m).map(function(k){return k+' '+fmt(k,k==='CLS'?r.m.field.m[k].v/100:r.m.field.m[k].v)+' '+r.m.field.m[k].cat}).join(', '));
  else if(r.m.lab.LCP)x.push('Lab LCP mobile: '+fmt('LCP',r.m.lab.LCP.v));
  r.m.issues.slice(0,12).forEach(function(i){x.push('- ['+i.c+'] '+i.title+(i.ms>=100?' (≈'+fmt('X',i.ms)+')':''))});
  return x.join('\n');
}
function openLead(){
  if(!last)return;
  $('hlWeb').value=last.url;
  var box=$('hlIssues');box.innerHTML='';
  var sum=document.createElement('ul');
  [['m','hc.mobile'],['d','hc.desktop']].forEach(function(p){var s=last[p[0]];if(!s)return;var li2=document.createElement('li');
    li2.textContent=t(p[1])+': '+CATS.filter(function(c){return s.scores[c]!=null}).map(function(c){return t('hc.c.'+c)+' '+s.scores[c]}).join(' · ');sum.appendChild(li2)});
  last.m.issues.slice(0,5).forEach(function(i){var li2=document.createElement('li');li2.textContent=i.title;sum.appendChild(li2)});
  box.appendChild(sum);
  $('hlOk').hidden=true;$('hlErr').hidden=true;lf.hidden=false;lf._t0=Date.now();
  if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
  setTimeout(function(){$('hlCompany').focus()},60);
}
function closeLead(){if(dlg.close)dlg.close();else dlg.removeAttribute('open')}
$('hlClose').addEventListener('click',closeLead);
dlg.addEventListener('click',function(e){if(e.target===dlg)closeLead()});
lf.addEventListener('submit',function(e){
  e.preventDefault();var er=$('hlErr'),ok=$('hlOk'),b=lf.querySelector('button[type=submit]');er.hidden=true;
  if(!lf.checkValidity()){lf.reportValidity();er.textContent=t('hc.f.req');er.hidden=false;return}
  var d=new FormData(lf);
  if(d.get('hp'))return;                                       // honeypot: bots fill hidden fields
  if(Date.now()-(lf._t0||0)<2500)return;                       // too fast to be a person
  var one=function(v){return String(v||'').replace(/[\r\n]+/g,' ').trim().slice(0,300)};
  var company=one(d.get('company')),name=one(d.get('name')),email=one(d.get('email')),phone=one(d.get('phone')),web=one(d.get('website'));
  var msg='WEBSITE HEALTH CHECK LEAD (offer: website optimisation from EUR '+HC.offerFrom+')\nCompany: '+company+'\nContact: '+name+'\nEmail: '+email+'\nPhone: '+(phone||'-')+'\nWebsite: '+web+'\nLanguage: '+lang()+'\nScan time: '+new Date(last.at).toISOString()+'\n\nDetected by Google PageSpeed Insights:\n'+issueText(last);
  function mail(){location.href='mailto:'+CFG.email+'?subject='+encodeURIComponent('Website Health Check lead: '+company)+'&body='+encodeURIComponent(msg.slice(0,1800));
    lf.hidden=true;ok.textContent=t('hc.f.mail');ok.hidden=false}
  if(!CFG.formApi){mail();return}
  b.disabled=true;var old=b.textContent;b.textContent=t('hc.f.sending');
  fetch(CFG.formApi,{method:'POST',body:new URLSearchParams({form:'Website Health Check lead',name:name+' ('+company+')',email:email,website:web,topic:'Website optimisation from EUR '+HC.offerFrom,message:msg,lang:lang(),company_url:''})})
    .then(function(r){return r.json()}).then(function(j){if(!j||!j.ok)throw new Error('x');lf.hidden=true;ok.textContent=t('hc.f.ok');ok.hidden=false;lf.reset()})
    .catch(mail).then(function(){b.disabled=false;b.textContent=old});
});
window.NX_HC={normalise:normalise,slim:slim,cfg:HC};   // exposed for testing
})();
