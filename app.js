(function(){
'use strict';
var KEY='wm-challenge-2027';
/* Bingo tile style for a tile with a book: 'a' cover fills the tile under a dark label strip, 'b' cover sits inside the cream tile with the label below. Preview with ?tile=a or ?tile=b. */
var TILE_BOOK=(new URLSearchParams(location.search).get('tile')||'a')==='b'?'b':'a';
document.body.classList.add('tb-'+TILE_BOOK);
var FLAGS={firebase:true};
var fbOk=false,siteTally={},tallyBusy={},wallList=null,wallBusy=false,siMsg='',siBusy=false,siTool=false,remoteHas=null,syncT=null,sgDone={};
function fb(){return FLAGS.firebase&&fbOk&&window.wmFB}
function track(n,p){try{if(window.wmFB)window.wmFB.track(n,p||{})}catch(e){}}
function syncOn(){return localStorage.getItem('wm-sync')==='1'}
function queueSync(){if(!fb()||!syncOn()||!st)return;clearTimeout(syncT);syncT=setTimeout(function(){wmFB.save(JSON.stringify(st)).catch(function(){});if(localStorage.getItem('wm-wall')==='1')wallPush()},1500)}
window.addEventListener('wm-fb',function(e){fbOk=!!e.detail;if(fbOk){track('page_view',{page_path:location.hash||'#/'});if(typeof flushProposals==='function')flushProposals();if(typeof checkAllComplete==='function')setTimeout(checkAllComplete,0);setTimeout(function(){prizeSync();clubResume()},0);if(typeof rkSync==='function')setTimeout(rkSync,0)}render()});
window.addEventListener('wm-auth',function(){if(/^#\/signin/.test(location.hash)||/^#\/reviews/.test(location.hash)||/^#\/rkedit/.test(location.hash)||/^#?\/?$/.test(location.hash))render();if(typeof ownerUi==='function')ownerUi();if(typeof clubResume==='function'&&fbOk){clubResume();prizeSync()}});
var app=document.getElementById('app');
var COPY,TASKS,CH,TMAP={},RB={},RP={},RPOLL={},POP={},popOpen={},openRows={},welcomeOpen=false,rulesOpen=false,panelId=null,editLib=false,ownLib=false,fromStart=false,ownSel=12;
var more={order:[],items:{}},APPR={},LIB={list:null,busy:false,err:false,sort:'joined',size:'all',theme:'all',fetching:{},byId:{}},pub=null,mineCounts=null;
var flashMsg='',flashFor='',sizesOwnFirst=false,KS={},TS={},ksSel=12,st=null,draft=null,addS=null,sizeSel='mirage',friend=null,certName='',libQ='',libTheme='all',libTab='adult',TC=null,TCasked=false,shareName=null,COMMITS={},libOpen={},libNudge=null,libFull=false;

/* ---------- helpers ---------- */
function get(o,p){return p.split('.').reduce(function(a,k){return a==null?a:a[k]},o)}
function t(k,v){var s=get(COPY,k);if(s==null){console.error('missing copy',k);return '['+k+']'}
 if(v)s=s.replace(/\{(\w+)\}/g,function(m,n){return v[n]!=null?v[n]:m});return s}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ic(n,c){return '<i class="ph-duotone ph-'+n+(c?' '+c:'')+'"></i>'}
function icc(n,col){return '<i class="ph-duotone ph-'+n+'"'+(col?' style="color:'+esc(col)+'"':'')+'></i>'}
var LINKS_URL='https://books.wanderingmirages.com/links/';
function linkIc(){return '<svg class="lkic" viewBox="0 0 256 256" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M240,88.23a54.43,54.43,0,0,1-16,37L189.25,160a54.27,54.27,0,0,1-38.63,16h-.05A54.63,54.63,0,0,1,96,119.84a8,8,0,0,1,16,.45A38.62,38.62,0,0,0,150.58,160h0a38.39,38.39,0,0,0,27.31-11.31l34.75-34.75a38.63,38.63,0,0,0-54.63-54.63l-11,11A8,8,0,0,1,135.7,59l11-11A54.65,54.65,0,0,1,224,48,54.86,54.86,0,0,1,240,88.23ZM109,185.66l-11,11A38.41,38.41,0,0,1,70.6,208h0a38.63,38.63,0,0,1-27.29-65.94L78,107.31A38.63,38.63,0,0,1,144,135.71a8,8,0,0,0,16,.45A54.86,54.86,0,0,0,144,96a54.65,54.65,0,0,0-77.27,0L32,130.75A54.62,54.62,0,0,0,70.56,224h0a54.28,54.28,0,0,0,38.64-16l11-11A8,8,0,0,0,109,185.66Z"/></svg>'}
function icb(n,c){return '<i class="ph-bold ph-'+n+(c?' '+c:'')+'"></i>'}

function md(s){return esc(s).replace(/\[([^\]]+)\]\((#[^)]+)\)/g,function(m,a,h){return '<a class="inl" href="'+h+'"'+(h==='#/make'?' data-act="newdraft"':'')+'>'+a+'</a>'})}
function grUrl(key){return 'https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/'+key+'._SY180_.jpg'}
function gstars(n){var r=Math.round(n),h='<span class="stars gs" aria-hidden="true">';for(var i=1;i<=5;i++)h+=ic('star',i<=r?'on':'');return h+'</span>'}
function bkAttr(o,hov){
 var a=hov?' data-hover-only':'';function p(k,v){if(v!=null&&v!=='')a+=' data-'+k+'="'+esc(v)+'"'}
 p('gr-id',o.gr);p('isbn',o.isbn);p('title',o.title);p('author',o.author);p('cover',o.cover);p('cover-url',o.coverUrl);p('avg',o.avg);p('rating',o.rating);p('review',o.review);p('desc',o.desc);p('task',o.task);
 return ' data-bookcard="1"'+a;
}
function rbAttr(g,b,task,hov){return bkAttr({gr:g,isbn:b.isbn,title:b.title,author:b.author,cover:b.cover,avg:b.gr_avg,rating:b.rating,review:b.review,desc:b.desc,task:task},hov)}
function sbAttr(b,hov){return bkAttr({title:b.title,author:b.author,coverUrl:b.cover?coverUrl(b.cover,'L'):'',isbn:b.isbn},hov)}
function ratingRow(b){
 var h='';
 if(b.gr_avg)h+='<span class="gr">'+gstars(b.gr_avg)+'<em>'+esc(t('notes.grAvg',{avg:Number(b.gr_avg).toFixed(2)}))+'</em></span>';
 return h+'<span class="rg"><span class="sx">\u2605</span>'+esc(t('notes.rikuGave',{n:b.rating}))+'</span>';
}
function pickAttr(p,task){return bkAttr({gr:p.gr,isbn:p.isbn,title:p.title,author:p.author,cover:p.cover,coverUrl:p.coverUrl,avg:p.gr_avg,rating:p.rating,review:p.review,task:task})}
function pickHtml(x){
 if(!CH.riku||CH.riku.main.indexOf(x.id)<0)return '';
 var p=RP[x.id];
 if(!p)return st&&st.kind==='riku'?'<p class="soon">'+esc(t('readalong.soon'))+'</p>':'';
 return '<div class="ra"'+pickAttr(p,x.id)+'><img alt="" src="'+rpImg(p)+'" onerror="this.style.visibility=\'hidden\'"><div><div class="k">'+esc(t('readalong.label'))+'</div><b>'+esc(p.title)+'</b><span>'+esc(p.author)+(p.when?'. '+esc(t('readalong.when',{when:p.when})):'')+'</span><button data-act="readwith" data-id="'+x.id+'">'+esc(t('readalong.button'))+'</button></div></div>';
}
var PICKGEN={literary:'lit',scifi:'scifi',history:'history',science:'science',crime:'crime',memoir:'memoir',india:'india'};
function pickerUrl(x){
 if(st&&st.kind==='teen')return 'https://books.wanderingmirages.com/picker/?g=ya';
 var g=x.short==='Translated'?'translation':x.short==='Poetry'?'poetry':PICKGEN[((x.tags&&x.tags.likes)||[])[0]];
 return 'https://books.wanderingmirages.com/picker/'+(g?'?g='+g:'');
}
function popImg(b){return b.cover&&/^https?:/.test(b.cover)?b.cover:(b.isbn?'https://covers.openlibrary.org/b/isbn/'+b.isbn+'-M.jpg?default=false':'')}
window.wmNoCover=function(img){var d=document.createElement('div');d.className=(img.className||'')+' nc tt';d.setAttribute('aria-hidden','true');var sp=document.createElement('span');sp.textContent=img.getAttribute('data-t')||'';d.appendChild(sp);if(img.parentNode)img.parentNode.replaceChild(d,img)};
function coverImg(src,title,cls){return src?'<img'+(cls?' class="'+cls+'"':'')+' alt="" loading="lazy" data-t="'+esc(title||'')+'" src="'+esc(src)+'" onerror="wmNoCover(this)">':'<div class="'+(cls?cls+' ':'')+'nc tt" aria-hidden="true"><span>'+esc(title||'')+'</span></div>'}
/* sources: one working link per source address (a list, or an old comma-joined string) */
function srcList(b){var v=b&&b.src;if(!v)return [];if(typeof v==='string')v=v.split(/,(?=https?:)/);return (Array.isArray(v)?v:[]).map(function(u){return String(u).trim()}).filter(function(u){return /^https?:\/\//.test(u)})}
function srcLabel(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return u}}
function whyHtml(b){
 if(!b||!b.reason)return '';
 var ss=srcList(b),icn=ic(/win|award|prize|choice|medal/i.test(b.reason)?'trophy':'users-three');
 if(!ss.length)return '<span class="why">'+icn+esc(b.reason)+'</span>';
 var h='<a class="why" target="_blank" rel="noopener" href="'+esc(ss[0])+'">'+icn+esc(b.reason)+'</a>';
 if(ss.length>1)h+='<span class="srcs">'+ss.slice(1).map(function(u){return '<a target="_blank" rel="noopener" href="'+esc(u)+'">'+esc(srcLabel(u))+'</a>'}).join('')+'</span>';
 return h;
}
function popRow(b,i,taskId,kind){
 var img=popImg(b);
 return '<div class="sg pp" data-act="suggpick" data-kind="'+(kind||'pop')+'" data-task="'+taskId+'" data-i="'+i+'" tabindex="0" role="button"'+bkAttr({isbn:b.isbn,title:b.title,author:b.author,coverUrl:img,task:taskId},1)+'>'+coverImg(img,b.title)+'<div><b>'+esc(b.title)+'</b><span>'+esc(b.author)+'</span>'+whyHtml(b)+'</div></div>';
}
/* Kids suggestions: Riku's Children's list for the age, then books young readers love, then ways to find more. kids-suggest.json may be missing or partial. */
function ksFor(o,band){
 if(!o||typeof o!=='object'||Array.isArray(o)||!band)return null;
 var ks=[band,band.replace('-',' to '),band.replace('-','_'),band.replace('-',''),band.replace('-','\u2013')];
 for(var i=0;i<ks.length;i++)if(o[ks[i]]!=null)return o[ks[i]];
 return null;
}
function ksNorm(b){if(typeof b==='string')return b?{title:b}:null;if(Array.isArray(b))return b[0]?{title:b[0],author:b[1]||''}:null;return b&&b.title?b:null}
function ageHit(txt,band){
 var m=/(\d+)\D+(\d+)/.exec(String(txt||'')),r=/(\d+)-(\d+)/.exec(band||'');
 if(!m||!r)return true;
 return +m[1]<=+r[2]&&+m[2]>=+r[1];
}
function ksList(x,sec){
 var band=kidsBand(st),v;
 if(!band||!KS)return [];
 if(sec==='riku'){
  v=KS._riku;
  if(v&&!Array.isArray(v)&&v[x.id]!=null)v=v[x.id];
  if(v&&!Array.isArray(v))v=ksFor(v,band);
  if(!Array.isArray(v))return [];
  return v.map(ksNorm).filter(function(b){return b&&ageHit(b.band||b.age,band)}).slice(0,4);
 }
 v=ksFor(KS[x.id],band);
 return Array.isArray(v)?v.map(ksNorm).filter(Boolean).slice(0,6):[];
}
function ksRow(b,sec,i,taskId){
 var img=popImg(b),why=sec==='riku'?'<span class="rkt">'+esc(t('kids.rikuTag'))+'</span>':whyHtml(b);
 return '<div class="sg pp" data-act="suggpick" data-kind="ks" data-sec="'+sec+'" data-task="'+taskId+'" data-i="'+i+'" tabindex="0" role="button"'+bkAttr({isbn:b.isbn,title:b.title,author:b.author,coverUrl:img,task:taskId},1)+'>'+coverImg(img,b.title)+'<div><b>'+esc(b.title)+'</b><span>'+esc(b.author||'')+'</span>'+why+'</div></div>';
}
function kidsTips(x,parts){
 var band=kidsBand(st),h='',bl=band?t('kids.band.'+band):'',rk=ksList(x,'riku'),ld=ksList(x,'loved');
 if(rk.length)h+='<div class="sgh">'+esc(t('kids.rikuPicks',{band:bl}))+'</div><div class="sgl">'+rk.map(function(b,i){return ksRow(b,'riku',i,x.id)}).join('')+'</div>';
 if(ld.length){var all=!!popOpen[x.id],shown=all?ld:ld.slice(0,3);
  h+='<div class="sgh">'+esc(t('kids.loved'))+'</div><div class="sgl">'+shown.map(function(b,i){return ksRow(b,'loved',i,x.id)}).join('')+'</div>'+(!all&&ld.length>3?'<button class="slink pm" data-act="popmore" data-id="'+x.id+'">'+esc(t('notes.showMore',{n:ld.length-3}))+'</button>':'')}
 h+='<div class="sgh">'+esc(t('kids.findMore'))+'</div><div class="sgx ex"><a target="_blank" rel="noopener" href="'+esc(t('links.kidsPicker'))+'">'+ic('magic-wand')+esc(t('kids.picker'))+'</a><a target="_blank" rel="noopener" href="'+esc(t('links.rikuKids'))+'">'+ic('books')+esc(t('kids.rikuPage'))+'</a></div>';
 h+='<div class="sgh">'+esc(t('notes.searchAny'))+'</div><div class="field sq"><span class="ph">'+icb('magnifying-glass')+'</span><input id="sgq" data-task="'+x.id+'" type="search" enterkeyhint="search" placeholder="'+esc(t('notes.searchPh'))+'" aria-label="'+esc(t('notes.searchAny'))+'"></div>';
 return parts?{l:'',r:h}:h;
}
function teenTips(x,parts){
 var tl=((TS&&TS[x.id])||[]).filter(function(b){return b&&b.title}).slice(0,4),q=encodeURIComponent((x.q||x.short)+' young adult'),h=tl.length?'<div class="sgh">'+esc(t('teen.loved'))+'</div><div class="sgl">'+tl.map(function(b,i){return popRow(b,i,x.id,'ts')}).join('')+'</div>':'';
 h+='<div class="sgh">'+esc(t('notes.explore'))+'</div><div class="sgx ex"><a target="_blank" rel="noopener" href="https://www.goodreads.com/search?q='+q+'&search_type=lists">'+ic('list-bullets')+esc(t('teen.exploreYA'))+'</a><a target="_blank" rel="noopener" href="'+esc(pickerUrl(x))+'">'+ic('magic-wand')+esc(t('notes.picker'))+'</a></div>';
 h+='<div class="sgh">'+esc(t('notes.searchAny'))+'</div><div class="field sq"><span class="ph">'+icb('magnifying-glass')+'</span><input id="sgq" data-task="'+x.id+'" type="search" enterkeyhint="search" placeholder="'+esc(t('notes.searchPh'))+'" aria-label="'+esc(t('notes.searchAny'))+'"></div>';
 return parts?{l:'',r:h}:h;
}
function tipsHtml(x,parts){
 if(st&&st.kind==='kids')return kidsTips(x,parts);
 if(st&&st.kind==='teen')return teenTips(x,parts);
 var h='',hx='';
 if(x.note)h+='<p class="tnote">'+esc(x.note)+'</p>';
 if(x.links&&x.links.length)h+='<div class="sgx tl">'+x.links.map(function(l){return '<a target="_blank" rel="noopener" href="'+esc(l.url)+'">'+ic('arrow-square-out')+esc(l.label)+'</a>'}).join('')+'</div>';
 var hl=h;h='';
 var sg=(x.suggest||[]).map(function(g){return RB[g]?[g,RB[g]]:null}).filter(Boolean);
 if(sg.length){h+='<div class="sgh">'+esc(t('notes.suggestions'))+'</div><div class="sgl">'+sg.map(function(pr){var b=pr[1];
  return '<div class="sg" data-act="suggpick" data-kind="rb" data-task="'+x.id+'" data-gr="'+esc(pr[0])+'" tabindex="0" role="button"'+rbAttr(pr[0],b,x.id,1)+'><img alt="" loading="lazy" src="'+grUrl(b.cover)+'" onerror="this.style.visibility=\'hidden\'"><div><b>'+esc(b.title)+'</b><span>'+esc(b.author)+'</span>'+ratingRow(b)+(b.review?'<a class="rv" target="_blank" rel="noopener" href="'+esc(b.review)+'">'+esc(t('notes.review'))+'</a>':'')+'</div></div>'}).join('')+'</div>'}
 var pl=(POP&&POP[x.id]||[]).filter(function(b){return b&&b.title}).slice(0,6);
 if(pl.length){var all=!!popOpen[x.id],shown=all?pl:pl.slice(0,3);
  h+='<div class="sgh">'+esc(t('notes.popular'))+'</div><div class="sgl">'+shown.map(function(b,i){return popRow(b,i,x.id)}).join('')+'</div>'+(!all&&pl.length>3?'<button class="slink pm" data-act="popmore" data-id="'+x.id+'">'+esc(t('notes.showMore',{n:pl.length-3}))+'</button>':'')}
 var hr=h;h='';
 var q=encodeURIComponent(x.q||x.short);
 hx+='<div class="sgh">'+esc(t('notes.explore'))+'</div><div class="sgx ex">'+(window.WMPrize&&WMPrize.isPrizeTask(x.id)&&PRIZE_DATA?'<a class="wpk" href="#/winners/'+esc(x.id)+'">'+ic('trophy')+esc(t('notes.winners'))+'</a>':'')+'<a target="_blank" rel="noopener" href="https://www.goodreads.com/search?q='+q+'&search_type=lists">'+ic('list-bullets')+esc(t('notes.goodreads'))+'</a><a target="_blank" rel="noopener" href="https://www.nytimes.com/search?query='+q+'">'+ic('newspaper')+esc(t('notes.nyt'))+'</a><a target="_blank" rel="noopener" href="'+esc(pickerUrl(x))+'">'+ic('magic-wand')+esc(t('notes.picker'))+'</a>'+(x.blog?'<a target="_blank" rel="noopener" href="https://wanderingmirages.wordpress.com/browse-reviews/">'+ic('arrow-square-out')+esc(t('notes.blog'))+'</a>':'')+'</div>';
 hx+='<div class="sgh">'+esc(t('notes.searchAny'))+'</div><div class="field sq"><span class="ph">'+icb('magnifying-glass')+'</span><input id="sgq" data-task="'+x.id+'" type="search" enterkeyhint="search" placeholder="'+esc(t('notes.searchPh'))+'" aria-label="'+esc(t('notes.searchAny'))+'"></div>';
 if(parts)return {l:hl,r:hr+hx};return hl+hr+hx;
}
var OWNX={};
function ownTask(id,o){return {id:id,name:o.name,short:o.name,icon:o.icon||'pencil-simple',q:o.name,own:true,advanced:false,tags:{likes:[],ways:[],stretch:0}}}
function tk(id){if(TMAP[id])return TMAP[id];var o=(st&&st.own&&st.own[id])||OWNX[id];return o?ownTask(id,o):null}
function ownFor(ids){var w={};ids.forEach(function(id){var o=(st&&st.own&&st.own[id])||OWNX[id];if(o)w[id]=o});return Object.keys(w).length?w:null}
function coverUrl(id,sz){return 'https://covers.openlibrary.org/b/id/'+id+'-'+(sz||'M')+'.jpg'}
function pdate(d){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?new Date(+m[1],+m[2]-1,+m[3]):new Date(d)}
function fmtDate(d){try{return pdate(d).toLocaleDateString(COPY.dateLocale,{day:'numeric',month:'long',year:'numeric'})}catch(e){return d}}
function fmtDM(d){try{return pdate(d).toLocaleDateString(COPY.dateLocale,{day:'numeric',month:'long'})}catch(e){return d}}
/* book status: 'none' (no book), 'want', 'reading' or 'done'. A saved book with no status is finished (old saved states). */
function bookStatus(id,s){s=s||st;var b=s&&s.books&&s.books[id];return b?(b.status==='want'||b.status==='reading'?b.status:'done'):'none'}
function statusCounts(s){var n={want:0,reading:0},seen={};(s.main||[]).concat(s.adv||[]).forEach(function(id){if(!tk(id)||seen[id])return;seen[id]=1;var k=bookStatus(id,s);if(n[k]!=null)n[k]++});return n}
function extraLine(s){
 var n=statusCounts(s),p=[];
 if(n.reading)p.push(t('bk.nReading',{n:n.reading}));
 if(n.want)p.push(t('bk.nNext',{n:n.want}));
 return p.length?t('bk.plus',{parts:p.join(t('bk.and'))}):'';
}
function doneIds(s){return Object.keys(s.books).filter(function(k){return tk(k)&&bookStatus(k,s)==='done'})}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function toast(m,ms){var e=document.getElementById('toast');e.textContent=m;e.classList.add('on');toast.at=Date.now();clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove('on')},ms||2600)}
function hideToasts(){clearTimeout(toast.t);var e=document.getElementById('toast');if(e)e.classList.remove('on');var u=document.getElementById('undo');if(u)u.classList.remove('on')}
function loadState(){try{var s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1&&!s.cs)s.compact=true;return s&&s.v===1?s:null}catch(e){return null}}
function save(){normMulti();try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}saveMore();queueSync()}
function stars(n){var h='<span class="stars" role="img" aria-label="'+esc(t('list.stars',{n:n}))+'">';for(var i=1;i<=5;i++)h+=ic('star',i<=n?'on':'');return h+'</span>'}
function coverHtml(b,h){return '<div class="fb">'+esc(b.title)+'</div>'+(b.cover?'<img alt=""'+(h?sbAttr(b,1):'')+' loading="lazy" src="'+coverUrl(b.cover)+'" onerror="this.remove()">':'')}
function thumb(b){return b.cover?'<img class="cv" alt=""'+sbAttr(b)+' data-t="'+esc(b.title)+'" loading="lazy" src="'+coverUrl(b.cover,'M')+'" onerror="wmNoCover(this)">':'<div class="cv tt" aria-hidden="true"><span>'+esc(b.title)+'</span></div>'}

/* ---------- challenge model ---------- */
var KB=['0-2','3-5','6-8','9-12'],SIZES=[6,9,12,15,21];
function lastBand(){try{var b=localStorage.getItem('wm-kids-band');if(CH.kids.bands[b])return b}catch(e){}return '3-5'}
function inferBand(main){var best='',n=0;KB.forEach(function(b){var c=CH.kids.bands[b].filter(function(i){return main.indexOf(i)>=0}).length;if(c>n){n=c;best=b}});return n>=4?best:''}
function kidsBand(s){return s&&s.kind==='kids'&&s.band&&CH.kids.bands[s.band]?s.band:''}
function mkState(kind,o){
 o=o||{};var c=CH[kind]||{};
 if(kind==='kids'){var kb=o.band||(o.main?inferBand(o.main):lastBand());if(!o.main)o=Object.assign({},o,{main:CH.kids.bands[kb||'3-5'].slice(),band:kb})}
 var name=o.name||(kind==='mirage'||kind==='12'||kind==='6'||kind==='kids'?t('names.'+kind):t('names.custom'));
 var s0={v:1,kind:kind,name:name,owner:o.owner||'',main:(o.main||c.main||[]).filter(tk),adv:(o.adv||c.advanced||[]).filter(tk),books:{},view:'card',compact:true,seen:{},created:today()};
 if(kind==='kids')s0.band=o.band!=null?o.band:(inferBand(s0.main));
 if(kind==='teen')s0.hand=false;
 if(o.own)s0.own=o.own;
 return s0;
}
function isMirageList(s){var m=CH.mirage;return s.kind==='mirage'&&s.main.length===m.main.length&&s.main.every(function(i){return m.main.indexOf(i)>=0})}
function dname(s){if(s.kind==='mirage'&&!isMirageList(s))return t('names.custom');if(s.kind==='riku')return s.name&&s.name!==COPY.names.riku?s.name:t('names.custom');return (s.kind&&s.kind!=='custom'&&s.kind!=='friend'&&COPY.names[s.kind])?COPY.names[s.kind]:s.name}
function subLine(s){var a=[];if(s.kind==='riku')a.push(t('names.basedRiku'));if(s.dr)a.push(t('draft.tag'));return a.join(' · ')}
function canRename(s){return s.kind==='custom'||s.kind==='friend'||s.kind==='riku'}
function layout(s){
 var main=s.main.filter(tk),adv=s.adv.filter(tk),cells=[],cols,i;
 if(main.length===21&&adv.length===3){
  var mi=0,ai=0;for(i=0;i<25;i++){
   if(i===12)cells.push({type:'free'});
   else if(i===4||i===14||i===24)cells.push({type:'adv',id:adv[ai++]});
   else cells.push({type:'task',id:main[mi++]})}
  cols=5;
 }else{
  main.forEach(function(id){cells.push({type:'task',id:id})});adv.forEach(function(id){cells.push({type:'adv',id:id})});
  var n=main.length;cols=s.kind==='kids'||s.kind==='teen'?3:n<=6?3:n<=12?4:n===21?3:n<=25?5:4;
  if(!adv.length&&(s.kind==='custom'||s.kind==='friend')&&n>0&&n<=21){
   var shp=[6,9,12,15,16,21].filter(function(v){return v>=n})[0],cm={6:3,9:3,12:4,15:5,16:4,21:3};
   while(cells.length<shp)cells.push({type:'free'});cols=cm[shp];
  }
 }
 return {cells:cells,cols:cols};
}
function cellDone(s,c){return c.type==='free'||bookStatus(c.id,s)==='done'}
function lines(L){
 var n=L.cells.length,c=L.cols,r=Math.floor(n/c),out=[],i,j,l;
 if(n%c!==0)r=Math.floor(n/c);
 for(i=0;i<r;i++){l=[];for(j=0;j<c;j++)l.push(i*c+j);out.push(l)}
 if(n%c===0)for(j=0;j<c;j++){l=[];for(i=0;i<r;i++)l.push(i*c+j);out.push(l)}
 if(c===r&&n===c*c){l=[];for(i=0;i<c;i++)l.push(i*c+i);out.push(l);l=[];for(i=0;i<c;i++)l.push(i*c+(c-1-i));out.push(l)}
 return out;
}
function prog(s){
 var main=s.main.filter(tk),adv=s.adv.filter(tk);
 var md=main.filter(function(id){return bookStatus(id,s)==='done'}).length,ad=adv.filter(function(id){return bookStatus(id,s)==='done'}).length;
 var total=main.length,covered=Math.min(3*ad,total-md),eff=md+covered;
 var L=layout(s),hit={};
 lines(L).forEach(function(l){if(l.every(function(i){return cellDone(s,L.cells[i])}))l.forEach(function(i){hit[i]=1})});
 var bingo=Object.keys(hit).length>0;
 var blackout=total>0&&eff>=total;
 var mirage=s.kind==='mirage'&&adv.length>0&&ad===adv.length&&blackout;
 var riku=s.kind==='riku'&&total>0&&md===total;
 var level=riku?'riku':mirage?'mirage':blackout?'blackout':bingo?'bingo':'none';
 return {md:md,ad:ad,total:total,advTotal:adv.length,covered:covered,eff:eff,hit:hit,bingo:bingo,blackout:blackout,mirage:mirage,riku:riku,level:level,L:L};
}
var WORDS=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
function words(n){return WORDS[n]||String(n)}
function rank(l){return {none:0,bingo:1,blackout:2,mirage:3,riku:3}[l]||0}

/* ---------- link encoding ---------- */
function b64e(o){var j=JSON.stringify(o);return btoa(unescape(encodeURIComponent(j))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64d(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return JSON.parse(decodeURIComponent(escape(atob(s))))}
function buildPayload(s,titles){
 var d={};Object.keys(s.books).forEach(function(id){var b=s.books[id];if(!tk(id)||bookStatus(id,s)!=='done')return;d[id]=titles?[b.cover||0,(b.title||'').slice(0,48)]:[b.cover||0]});
 var p={v:1,k:s.kind==='teen'?'custom':s.kind,o:(s.kind==='kids'||s.kind==='teen')?'':(s.owner||''),m:s.main,a:s.adv,d:d},w=ownFor(s.main.concat(s.adv));
 if(s.kind==='custom'||s.kind==='friend'||s.kind==='teen')p.n=s.name;
 if(s.kind==='teen')p.y=1;
 if(w){var q={};Object.keys(w).forEach(function(id){q[id]=[w[id].name,w[id].icon]});p.w=q}
 return p;
}
function buildLink(s,titles){return location.origin+location.pathname+'#/join/'+b64e(buildPayload(s,titles))}

/* ---------- screens ---------- */
function top(title,back,sub,hash,rn){
 var tt=esc(title);if(document.body.classList.contains('teenmode')){var wd=String(title).split(' ');if(wd.length>1){var lw=wd.pop();tt=esc(wd.join(' '))+' <em>'+esc(lw)+'</em>'}}
 if(rn)tt='<button class="rnt" data-act="rename" aria-label="'+esc(t('ren.link'))+'"><span>'+tt+'</span>'+ic('pencil-simple')+'</button>';
 return '<div class="top">'+(back?'<a class="bk" href="'+back+'" aria-label="'+esc(t('app.back'))+'">'+icb('arrow-left')+'</a>':'')+'<div><div class="ttl">'+tt+'</div>'+(sub?'<div class="sub">'+esc(sub)+'</div>':'')+(hash?hashHtml():'')+'</div></div>';
}
function nav(on){
 var cb=st&&st.dr&&(on==='card'||on==='list')?'<div class="cfbar"><p>'+esc(t('draft.barLine'))+'</p><button class="cta" data-act="confirmdraft">'+esc(t('draft.confirm'))+'</button></div>':'';
 return '<nav class="nav noprint">'+cb+'<a href="#/card" class="'+(on==='card'?'on':'')+'">'+ic('squares-four')+t('app.tabs.card')+'</a><a href="#/list" class="'+(on==='list'?'on':'')+'">'+ic('list-checks')+t('app.tabs.list')+'</a><a href="#/progress" class="'+(on==='progress'?'on':'')+'">'+ic('chart-bar')+t('app.tabs.progress')+'</a></nav>';
}
function readWith(id){useBook(id,RP[id])}
function useBook(id,p){
 if(!p||!st)return;
 if(st.main.indexOf(id)<0&&st.adv.indexOf(id)<0){
  var e=document.createElement('div');e.className='dim';
  e.innerHTML='<div class="pop" role="dialog" aria-modal="true"><h4>'+esc(t('readalong.addTitle'))+'</h4><p>'+esc(t('readalong.addLine',{task:tk(id).name,title:p.title}))+'</p><button class="pb r" id="ry">'+esc(t('readalong.addYes'))+'</button><button class="pb g" id="rn">'+esc(t('readalong.addNo'))+'</button></div>';
  document.body.appendChild(e);
  e.querySelector('#ry').onclick=function(){e.remove();st.main.push(id);save();readWithGo(id,p)};
  e.querySelector('#rn').onclick=function(){e.remove()};
  return;
 }
 readWithGo(id,p);
}
function findCover(p){return fetchMeta(p).then(function(m){return m.cover})}
/* Choosing a book never marks it finished: the sheet asks Want to read, Reading it now or I finished it. Want to read adds to the task as another book when a main pick exists. */
var sheetEl=null;
function closeSheet(){if(sheetEl){sheetEl.remove();sheetEl=null}}
function readWithGo(id,p){
 if(st&&!prizeOk(id,p)){prizeBlock(id,p);return}
 closeSheet();var x=tk(id),rp=resolveBook(p),img=p.coverUrl||(p.coverId?coverUrl(p.coverId,'M'):'')||(p.cover&&/^http/.test(p.cover)?p.cover:p.cover&&p.gr?grUrl(p.cover):(p.isbn?'https://covers.openlibrary.org/b/isbn/'+p.isbn+'-M.jpg?default=false':''));
 var links=(p.review?'<a target="_blank" rel="noopener" href="'+esc(p.review)+'">'+esc(t('notes.review'))+'</a>':'')+(p.gr?'<a target="_blank" rel="noopener" href="https://www.goodreads.com/book/show/'+esc(p.gr)+'">'+esc(t('bk.seeGoodreads'))+'</a>':'');
 var b0=st.books[id],full=!!b0&&!p.replace&&wantsOf(id).length>=MORE_MAX;
 var e=document.createElement('div');
 e.innerHTML='<div class="scrim" data-x="1"></div><div class="sheet bsh" role="dialog" aria-modal="true" aria-label="'+esc(p.title)+'"><div class="bsb">'+(img?'<img alt="" src="'+esc(img)+'" onerror="this.style.visibility=\'hidden\'">':'<div class="bsn"></div>')+'<div><b>'+esc(p.title)+'</b><span>'+esc(p.author||'')+'</span>'+(p.reason?'<em class="rs">'+ic(/win|award|prize|choice|medal/i.test(p.reason)?'trophy':'users-three')+esc(p.reason)+'</em>':'')+'</div>'+wlBtn({title:p.title,author:p.author,isbn:p.isbn},'sh')+'</div>'+(full?'<p class="nt lim">'+esc(t('wtr.limit'))+'</p><button class="cta dark" data-s="tbr">'+ic('bookmark-simple')+esc(t('wtr.addTbr'))+'</button>':'<button class="cta dark" data-s="want">'+ic('bookmark-simple')+esc(t('bk.wantBtn'))+'</button>')+'<button class="cta ghost" data-s="reading">'+ic('book-open')+esc(t('bk.readingBtn'))+'</button><button class="cta ghost" data-s="done">'+ic('check')+esc(t('bk.finished'))+'</button>'+(links?'<div class="bsl">'+links+'</div>':'')+'</div>';
 sheetEl=e;document.body.appendChild(e);
 e.querySelector('.scrim').onclick=closeSheet;
 [].forEach.call(e.querySelectorAll('[data-s]'),function(btn){btn.onclick=function(){
  var k=btn.getAttribute('data-s');btn.disabled=true;
  rp.then(function(bk){
   closeSheet();if(!st)return;
   var cover=bk.cover;
   if(k==='tbr'){var rt=tbrAdd(bk);toast(t(rt==='dup'?'wtr.tbrAlready':'wtr.addedTbr'));afterBookChange();clubNudge('want',bk);return}
   if(k==='done'){addS={id:id,q:'',results:null,loading:false,err:false,chosen:{title:bk.title,author:bk.author,cover:cover||0,isbn:bk.isbn},stars:0,date:today(),finish:true};if(location.hash==='#/add/'+id)render();else location.hash='#/add/'+id;return}
   var prev=st.books[id],go=function(){if(location.hash==='#/task/'+id)render();else location.hash='#/task/'+id};
   if(prev&&k==='want'&&!p.replace){
    var r=addWant(id,bk);
    if(r==='dup'){toast(t('wtr.already'));go();return}
    save();track('add_book',{kind:st.kind,status:k});toast(t('wtr.addedMore',{task:x.name}));go();fillIsbns();clubNudge('want',bk);return;
   }
   var nb={title:bk.title,author:bk.author||'',cover:cover||0,stars:0,date:'',status:k,since:k==='reading'?today():''};
   if(bk.isbn)nb.isbn=bk.isbn;
   if(prev){
    var m=moreOf(id).filter(function(q){return !sameBk(q,bk)});
    if(!p.replace&&prev.status==='want'&&!sameBk(prev,bk)&&m.filter(function(q){return q.status!=='done'}).length<MORE_MAX)m.unshift(plain(prev));
    if(m.length)nb.more=m;
   }
   st.books[id]=nb;
   save();track('add_book',{kind:st.kind,status:k});fillIsbns();
   if(prev)toastUndo(t('bk.replaced'),function(){st.books[id]=prev;save();render()});
   go();clubNudge(k,bk);
  });
 }});
}
var undoT=null;
function toastUndo(msg,fn){
 var e=document.getElementById('undo');if(!e){e=document.createElement('div');e.id='undo';e.className='utoast noprint';e.setAttribute('role','status');document.body.appendChild(e)}
 e.innerHTML='<span></span><button type="button">'+esc(t('bk.undo'))+'</button>';e.firstChild.textContent=msg;e.classList.add('on');
 e.lastChild.onclick=function(){clearTimeout(undoT);e.classList.remove('on');fn()};
 clearTimeout(undoT);undoT=setTimeout(function(){e.classList.remove('on')},7000);
}
function openPolls(){return ((CH.riku&&CH.riku.main)||[]).filter(function(id){return !RP[id]&&RPOLL[id]&&RPOLL[id].length})}
function votes(){try{return JSON.parse(localStorage.getItem('wm-votes'))||{}}catch(e){return {}}}
function submitVote(taskId,idx){
 var v=votes();if(v[taskId]!=null)return;v[taskId]=idx;
 try{localStorage.setItem('wm-votes',JSON.stringify(v))}catch(e){}
 track('vote',{task:taskId});
 if(fb())wmFB.vote(taskId,idx).then(function(){return loadTally(taskId)}).catch(function(){});
}
function loadTally(id){
 if(!fb()||tallyBusy[id])return Promise.resolve();tallyBusy[id]=1;
 return wmFB.tally(id,(RPOLL[id]||[]).length).then(function(a){siteTally[id]=a;tallyBusy[id]=0;if(/^#\/vote/.test(location.hash))render()}).catch(function(){tallyBusy[id]=0});
}
async function shareVote(id){
 var cv=document.getElementById('vc');if(!cv)return;track('share',{where:'vote'});
 var bl=await canvasBlob(cv);if(!bl){toast(t('share.failed'));return}
 var f=new File([bl],'help-me-choose.png',{type:'image/png'});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});toast(t('share.shared'));return}}catch(e){if(e&&e.name==='AbortError')return}
 dlBlob(bl,f.name);toast(t('share.downloaded'));
}
function grPost(){
 var main=st.main.filter(tk),k=0,fd=fmtDM;
 var L=[t('share.grHead',{name:dname(st),n:main.length})];
 main.forEach(function(id,i){var b=bookStatus(id)==='done'?st.books[id]:null,x=tk(id);
  if(b){k++;L.push(t('share.grDone',{i:i+1,task:x.name,title:b.title,by:b.author?' by '+b.author:'',date:fd(b.date)}))}
  else L.push(t('share.grOpen',{i:i+1,task:x.name}))});
 L.push(t('share.grCount',{k:k,n:main.length}));L.push(t('share.grTrack'));
 return L.join('\n');
}
function sugg(){try{return JSON.parse(localStorage.getItem('wm-suggest'))||{}}catch(e){return {}}}
function tallyFor(taskId){
 var site=siteTally[taskId];
 if(!site)return null;
 var c=RPOLL[taskId],tot=0,n=c.map(function(b,i){var k=(site[i]||0)+(b.ig||0);tot+=k;return k});
 return tot?n.map(function(k){return Math.round(100*k/tot)}):null;
}
var suggestOpen=false;
function sVote(arg){
 var ids=openPolls(),v=votes(),h=top(t('vote.title'),'#/');
 if(!arg)return sBoard();
 if(arg.indexOf('sg/')===0)return sSuggest(arg.slice(3));
 if(!ids.length)return h+'<p class="msg">'+esc(t('vote.none'))+'</p>';
 if(arg.indexOf('done')===0)return sVoteDone(arg.split('/')[1]||ids[ids.length-1]);
 var id=ids.indexOf(arg)>=0?arg:ids[0],pos=ids.indexOf(id),x=tk(id),has=v[id]!=null,tl=tallyFor(id);
 if(has&&!tl)loadTally(id);
 h=top(t('vote.title'),'#/vote');
 h+='<div class="vstep"><div class="eb">'+esc(x.short)+'</div><h2>'+esc(x.name)+'</h2><p class="vq">'+esc(t(has?'vote.thanks':'vote.ask'))+'</p><div class="sgl vl">'+RPOLL[id].map(function(b,i){
  var tv=tl&&tl[i]!=null?'<div class="tb"><i style="width:'+tl[i]+'%"></i></div><em class="tp">'+esc(t('vote.pct',{n:tl[i]}))+'</em>':'';
  return '<button class="sg vt'+(v[id]===i?' on':'')+'" data-act="vote" data-id="'+id+'" data-i="'+i+'" aria-pressed="'+(v[id]===i)+'"'+(has?' data-locked="1"':'')+'><img alt=""'+bkAttr({gr:b.gr_id,isbn:b.isbn,title:b.title,author:b.author,cover:b.cover,avg:b.gr_avg})+' src="'+grUrl(b.cover)+'" onerror="this.style.visibility=\'hidden\'"><div><b>'+esc(b.title)+'</b><span>'+esc(b.author)+'</span>'+(tv||(b.gr_avg?'<span class="gr">'+gstars(b.gr_avg)+'<em>'+esc(t('notes.grAvg',{avg:Number(b.gr_avg).toFixed(2)}))+'</em></span>':''))+'</div></button>'}).join('')+'</div>';
 var sg=(sugg()[id]||[]).length;
 if(suggestOpen)h+='<div class="sgst"><input class="in" id="sgi" maxlength="80" placeholder="'+esc(t('vote.suggestPlaceholder'))+'" aria-label="'+esc(t('vote.suggest'))+'"><button class="cta sm2" data-act="sendsuggest" data-id="'+id+'">'+esc(t('vote.suggestSend'))+'</button></div>';
 else h+='<button class="slink" data-act="opensuggest">'+esc(t(sg?'vote.suggested':'vote.suggest'))+'</button>';
 if(has){var nx=ids[pos+1];h+='<a class="cta" href="#/vote/'+(nx?nx:'done/'+id)+'">'+esc(nx?t('vote.next',{name:tk(nx).name}):t('vote.finish'))+'</a>'}
 h+='<p class="igline"><a target="_blank" rel="noopener" href="https://www.instagram.com/wanderingmirages/">'+esc(t('vote.instagram'))+'</a></p></div>';
 return h;
}
function sBoard(){
 var main=(CH.riku&&CH.riku.main||[]).filter(tk),picked=main.filter(function(i){return RP[i]}).length,open=main.length-picked;
 return top(t('vote.title'),'#/')+'<div class="vb"><p class="vbl">'+esc(rkN(t('vote.boardLine',{picked:picked,open:open})))+'</p><button class="cta" data-act="joinriku">'+esc(t('join.useRiku'))+'</button>'+rikuTiles('board')+'<p class="igline"><a target="_blank" rel="noopener" href="'+esc(t('links.instagram'))+'">'+esc(t('vote.instagram'))+'</a></p></div>';
}
function sSuggest(id){
 var x=tk(id);if(!x)return sBoard();
 var h=top(t('vote.title'),'#/vote');
 h+='<div class="vstep"><div class="eb">'+esc(x.short)+'</div><h2>'+esc(x.name)+'</h2>';
 if(sgDone[id])return h+'<p class="vq">'+esc(t('vote.suggestThanks'))+'</p><a class="cta" href="#/vote">'+esc(t('vote.backBoard'))+'</a></div>';
 return h+'<p class="vq">'+esc(t('vote.suggestAsk'))+'</p><label class="lab" for="sgt">'+esc(t('vote.titleLabel'))+'</label><input class="in" id="sgt" maxlength="70" autocomplete="off"><label class="lab" for="sga">'+esc(t('vote.authorLabel'))+'</label><input class="in" id="sga" maxlength="50" autocomplete="off"><button class="cta" data-act="sendsg" data-id="'+id+'">'+esc(t('vote.suggestSend'))+'</button></div>';
}
function lastVoteInfo(id){var v=votes(),b=RPOLL[id]&&RPOLL[id][v[id]];return b?{task:tk(id),books:RPOLL[id],i:v[id],pick:b}:null}
function sVoteDone(id){
 var h=top(t('vote.title'),'#/vote/'+id),info=lastVoteInfo(id);
 h+='<div class="vdone"><h2>'+esc(t('vote.doneTitle'))+'</h2><p>'+esc(t('vote.doneLine'))+'</p>';
 if(info)h+='<div class="pv sv"><canvas id="vc" width="1080" height="1920"></canvas></div><button class="cta" data-act="shareVote" data-id="'+id+'">'+ic('share-network')+esc(t('vote.shareStory'))+'</button><button class="cta ghost" data-act="copyvote">'+ic('link')+esc(t('vote.copyLink'))+'</button>';
 h+='<div class="vlinks"><button data-act="joinriku">'+esc(t('vote.join'))+icb('caret-right')+'</button><a href="#/riku">'+esc(t('vote.see'))+icb('caret-right')+'</a></div></div>';
 return h;
}
async function drawVote(cv,id){
 var info=lastVoteInfo(id);if(!info)return;
 var ctx=cv.getContext('2d'),W=1080,H=1920;
 try{await document.fonts.load('600 80px Newsreader');await document.fonts.load('800 40px Inter');await document.fonts.load('500 40px Inter')}catch(e){}
 var g=ctx.createLinearGradient(0,0,W*.4,H);g.addColorStop(0,'#1d1b19');g.addColorStop(1,'#2e261f');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.textBaseline='alphabetic';ctx.textAlign='left';
 ctx.fillStyle='#e9c46a';ctx.font='800 34px Inter,sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing='5px';ctx.fillText(t('vote.storyEyebrow'),80,170);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
 ctx.fillStyle='#fff';ctx.font='600 84px Newsreader,serif';
 var y=drawCanvasText(ctx,t('vote.storyTitle',{topic:info.task.short.toLowerCase()}),80,280,920,98);
 ctx.fillStyle='#d9d2c4';ctx.font='500 42px Inter,sans-serif';
 y=drawCanvasText(ctx,t('vote.storyLine',{title:info.pick.title}),80,y+20,920,58);
 var n=info.books.length,gap=26,cw=Math.floor((920-gap*(n-1))/n),ch=Math.round(cw*1.5),imgs=await Promise.all(info.books.map(function(b){return b.isbn?loadImg('https://covers.openlibrary.org/b/isbn/'+b.isbn+'-L.jpg'):Promise.resolve(null)}));
 var top0=y+50;
 imgs.forEach(function(im,i){
  var x=80+i*(cw+gap);
  if(im&&im.naturalWidth>20)ctx.drawImage(im,x,top0,cw,ch);
  else{ctx.fillStyle='#3a322a';ctx.fillRect(x,top0,cw,ch);ctx.fillStyle='#fff';ctx.font='600 34px Newsreader,serif';drawCanvasText(ctx,info.books[i].title,x+16,top0+70,cw-32,42)}
  if(i===info.i){ctx.strokeStyle='#e9c46a';ctx.lineWidth=10;ctx.strokeRect(x-5,top0-5,cw+10,ch+10)}
 });
 ctx.fillStyle='#fff';ctx.font='700 40px Inter,sans-serif';ctx.fillText('challenges.wanderingmirages.com',80,1810);
}
function heroHtml(pv){
 var main=(CH.riku&&CH.riku.main)||[],n=main.length,picked=0,done=0,cv='';
 main.forEach(function(id){var p=RP[id];if(p){picked++;if(p.done)done++}});cv=rikuTiles('hero');
 return '<div class="hero"><h2>'+esc(RKLIVE&&RKLIVE.intro?RKLIVE.intro:rkN(t('start.heroTitle',{n:n})))+'</h2><div class="cnt">'+esc(done?t('start.heroCount',{done:done,total:n}):t('start.heroChosen',{done:picked,total:n}))+'</div><div class="hcard">'+cv+'</div>'+(openPolls().length?'<a class="help" href="#/vote">'+ic('hand-pointing')+esc(t('vote.help'))+'</a>':'')+'<a class="seelnk" href="#/riku">'+esc(t('start.heroSee'))+icb('caret-right')+'</a>'+(isAdmin()&&!pv?'<a class="rkedl" href="#/rkedit">'+ic('pencil-simple')+esc(t('owner.edit'))+'</a>':'')+'</div>';
}
function sStart(){
 var h=top(t('start.title'));

 var res='';
 if(st){var p=prog(st);res='<div class="sres"><a class="btn3" href="#/card">'+ic('book-open')+'<span>'+esc(t('start.resume'))+'<small>'+esc(t(st.kind==='riku'?'start.resumeSubRiku':'start.resumeSub',{name:dname(st),done:p.md,total:p.total}))+'</small></span>'+icb('caret-right','ar')+'</a></div>'}
 h+='<div class="sgrid wide">'+res+'<div class="shero">'+heroHtml()+'</div><div class="srest">'+clubCard();
 h+='<button class="btn3 p" data-act="joinriku">'+ic('users-three')+'<span>'+esc(t('start.joinRiku'))+'<small>'+esc(rkN(t('start.joinRikuSub')))+'</small></span>'+icb('caret-right','ar')+'</button>';
 h+='<a class="btn3" href="#/make" data-act="newdraft">'+ic('sliders-horizontal')+'<span>'+esc(t('start.make'))+'<small>'+esc(t('start.makeSub'))+'</small></span>'+icb('caret-right','ar')+'</a>';
 h+='<button class="btn3" data-act="joinmirage">'+ic('mountains')+'<span>'+esc(t('start.join'))+'<small>'+esc(t('start.joinSub'))+'</small></span>'+icb('caret-right','ar')+'</button>';
 h+=tickerHtml();
 h+='<p class="rline">'+ic('info')+'<span>'+esc(t('start.rulesLine'))+'</span></p>';
 var w=COPY.start.welcome;
 h+='<div class="cp">'+'<p>'+md(w[0])+'</p>'+(welcomeOpen?w.slice(1).map(function(p){return '<p>'+md(p)+'</p>'}).join(''):'')+'<button class="tg" data-act="welcome" aria-expanded="'+welcomeOpen+'">'+esc(t(welcomeOpen?'start.less':'start.more'))+icb(welcomeOpen?'caret-up':'caret-down')+'</button></div>';
 h+='<div class="rules rc"><button class="tg" data-act="rules" aria-expanded="'+rulesOpen+'">'+esc(t('rules.title'))+icb(rulesOpen?'caret-up':'caret-down')+'</button>'+(rulesOpen?'<ul>'+COPY.rules.items.map(function(r){return '<li>'+esc(r)+'</li>'}).join('')+'</ul>':'')+'</div>';
 if(fb())h+='<a class="lnk" href="#/signin">'+ic(st?'floppy-disk':'arrow-counter-clockwise')+esc(st?t('start.signin'):t('si.restoreBtn'))+'</a><a class="lnk" href="#/wall">'+ic('users-three')+esc(t('start.wall'))+'</a>';
 h+='<div class="sfoot noprint"><a href="'+esc(COPY.links.site)+'">'+esc(COPY.bar.blog)+'</a><a href="'+esc(COPY.links.kids)+'">'+esc(COPY.bar.kids)+'</a><a class="al" href="'+LINKS_URL+'">'+linkIc()+'LinkInBio</a></div>';
 return h+'</div></div>';
}
function rulesBlock(){return '<div class="rules"><h2>'+esc(t('rules.title'))+'</h2><ul>'+COPY.rules.items.map(function(r){return '<li>'+esc(r)+'</li>'}).join('')+'</ul></div>'}
function sRules(){return top(t('rules.title'),st?'#/card':'#/')+rulesBlock()}
var SZBG={mirage:'#fff1ef','12':'#fff7e6','6':'#eef7ee',kids:'#eef2ff','9':'#fff1ef','15':'#eef2ff','21':'#fff1ef'};
function ownGrid(n){var c=n<=9?3:n<=12?4:n<=15?5:7,h='';for(var i=0;i<n;i++)h+=tileHtml({k:'open',icon:'book-open',label:'',tag:'div'});return '<div class="g" style="grid-template-columns:repeat('+c+',1fr);max-width:'+(c*26)+'px">'+h+'</div>'}
var SZCOL={mirage:['#b3261e','#e07a5f','#1d1b19','#e9c46a'],'12':['#e09f3e','#b5651d','#e9c46a'],'6':['#5fbf6a','#2d6a4f','#95d5b2'],kids:['#6c5ce7','#a29bfe','#202e4d']};
function previewGrid(k){
 var ps=mkState(k),L=layout(ps),h='';
 L.cells.forEach(function(c){
  if(c.type==='free')h+=tileHtml({k:'free',tag:'div',label:''});
  else{var x=tk(c.id)||{icon:'star'};h+=tileHtml({k:c.type==='adv'?'adv':'open',adv:c.type==='adv',icon:c.type==='adv'?'lock-key':x.icon,label:'',tag:'div'})}
 });
 return tileGrid(L.cols,h,'szg');
}
function kidsPool(excl){
 var b=kidsBand(st)||'3-5';
 return CH.kids.kidsTasks.filter(function(x){return !x.commit&&(x.band==='all'||x.band===b)&&excl.indexOf(x.id)<0}).map(function(x){return x.id});
}
function teenPool(excl){return CH.teen.teenTasks.map(function(x){return x.id}).filter(function(i){return excl.indexOf(i)<0})}
function kidsSizes(){var max=st.main.length+(st.kind==='teen'?teenPool:kidsPool)(st.main).length;return SIZES.filter(function(n){return n<=max})}
function sKidsSize(){
 var h=top(t('kids.sizeTitle'),'#/card');
 kidsSizes().forEach(function(n){h+='<button class="sz'+(ksSel===n?' on':'')+'" style="background:#fff8e7" data-act="ksz" data-k="'+n+'" aria-pressed="'+(ksSel===n)+'"><div class="big">'+n+'</div><div style="flex:1"><h4>'+esc(t('kids.sizeTasks',{n:n}))+'</h4></div></button>'});
 return h+'<button class="cta" data-act="ksnext">'+esc(t('kids.sizeUse'))+'</button>';
}
function setBand(b){
 if(!st||st.kind!=='kids'||!CH.kids.bands[b]||kidsBand(st)===b)return;
 st.band=b;st.main=CH.kids.bands[b].slice();st.adv=[];st.hand=false;
 try{localStorage.setItem('wm-kids-band',b)}catch(e){}
 panelId=null;save();render();
}
function addBanner(){return pendAdd&&pendAdd.title?'<div class="addban" role="status">'+ic('book-open-text')+'<span><b>'+esc(t('sizes.addBanner',{title:pendAdd.title}))+'</b><small>'+esc(t('sizes.addLine'))+'</small></span></div>':''}
function sSizes(){
 if(location.hash==='#/sizes/edit'&&st&&st.dr&&(st.kind==='kids'||st.kind==='teen'))return sKidsSize();
 var ed=location.hash==='#/sizes/edit'&&st&&st.dr,h=top(t('sizes.title'),ed?'#/card':'#/'),num=sizeSel==='own',first=sizesOwnFirst&&!ed;
 var ck='<span class="szck" aria-hidden="true">'+icb('check')+'</span>';
 if(!ed)h+=addBanner();
 var lists='<h3 class="szh">'+esc(t(first?'sizes.orList':'sizes.fromList'))+'</h3>';
 ['mirage','12','6'].forEach(function(k){
  var c=CH[k],n=c.main.length,sp=previewGrid(k),on=sizeSel===k;
  lists+='<button class="sz'+(on?' on':'')+'" style="background:'+SZBG[k]+'" data-act="size" data-k="'+k+'" aria-pressed="'+on+'">'+(on?ck:'')+'<div class="big">'+n+'</div><div style="flex:1">'+(k==='mirage'?'<span class="szhard">'+esc(t('sizes.hardTag'))+'</span>':'')+'<h4>'+esc(t('sizes.'+k+'.label'))+'</h4><p>'+esc(t('sizes.'+k+'.line'))+'</p><div class="szp">'+sp+'</div></div></button>';
 });
 var own='<div id="szown"><h3 class="szh">'+esc(t(first?'own.question':'sizes.pickNumber'))+'</h3><div class="szn">';
 ['6','9','12','15','21'].forEach(function(k){var on=num&&ownSel===Number(k);own+='<button class="'+(on?'on':'')+'" style="background:'+(SZBG[k]||'#fff7e6')+'" data-act="ownsz" data-k="'+k+'" aria-pressed="'+on+'">'+(on?ck:'')+k+((k==='6'||k==='15')?'<span class="sztag">'+esc(t('own.tag'+k))+'</span>':'')+'</button>'});
 own+='</div>'+(num?'<p class="sznl">'+esc(t('own.line'+ownSel))+'</p>':'')+'</div>';
 if(first)h+=own+lists;
 else h+=(ed?'':'<button class="btn3 szjump" data-act="szjump">'+ic('sliders-horizontal')+'<span>'+esc(t('start.make'))+'<small>'+esc(t('sizes.jumpSub'))+'</small></span>'+icb('caret-down','ar')+'</button>')+lists+own;
 return h+'<div class="stkcta"><button class="cta" data-act="'+(num?(ed?'ownnext':'ownstart'):'startsize')+'">'+esc(num?t('own.next'):t(ed?'draft.apply':'sizes.start'))+'</button></div>';
}
function chips(q,list,key,multi){
 return '<div class="ch">'+list.map(function(o){var on=multi?draft[key].indexOf(o[0])>=0:String(draft[key])===String(o[0]);return '<button data-act="q" data-key="'+key+'" data-v="'+o[0]+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'">'+esc(o[1])+'</button>'}).join('')+'</div>';
}
function sMake(){
 if(!draft)newDraft();
 var d=draft;
 if(!d.list.length&&!d.copyOf){d.n=d.n||12;generate()}
 if(d.list.length&&!d.n)d.n=d.list.length;
 var h=top(d.copyOf?t('make.copyTitle',{name:d.copyOf}):t('make.title'),'#/');
 h+=addBanner();
 function ob(grp,keys){return keys.map(function(k){return [k,t('make.'+grp+'.'+k)]})}
 h+='<div class="st2"><b><i>1</i>'+esc(t('make.q1'))+'</b>'+chips(0,ob('counts',['6','9','12','15','21']),'n',false)+'</div>';
 h+='<div class="st2"><b><i>2</i>'+esc(t('make.q2'))+'</b>'+chips(0,ob('likes',['literary','scifi','history','science','crime','memoir','india','ya']),'likes',true)+'</div>';
 h+='<div class="st2"><b><i>3</i>'+esc(t('make.q3'))+'</b>'+chips(0,ob('ways',['paper','audio','short','kids']),'ways',true)+'</div>';
 h+='<div class="st2"><b><i>4</i>'+esc(t('make.q4'))+'</b>'+chips(0,ob('stretch',['0','1','2']),'stretch',false)+'</div>';
 if(d.list.length){
  h+='<div class="res"><h4>'+esc(t('make.resultTitle',{n:d.list.length}))+'</h4>';
  d.list.forEach(function(id){var x=tk(id);if(x)h+='<div class="r"><em>'+ic(x.icon)+'</em>'+esc(x.name)+'</div>'});
  h+='<div class="btns"><button data-act="shuffle">'+ic('shuffle')+esc(t('make.shuffle'))+'</button><a href="#/library"><button>'+ic('list-magnifying-glass')+esc(t('make.library'))+'</button></a></div></div>';
  h+='<button class="cta" data-act="startdraft">'+esc(t('make.start'))+'</button>';
 }else{
  h+='<div class="res empty"><h4>'+esc(t('make.emptyTitle'))+'</h4><div class="btns"><a href="#/library"><button>'+ic('list-magnifying-glass')+esc(t('make.library'))+'</button></a></div></div>';
 }
 return h;
}
/* Kids lists only offer kids tasks: shared ones, one group per age, and the old list if the child still has it. */
function kidsLib(){return !!st&&st.kind==='kids'&&editLib}
function kidsGroups(){
 var kt=CH.kids.kidsTasks,g={};
 g.shared=kt.filter(function(x){return x.band==='all'}).map(function(x){return x.id});
 KB.forEach(function(b){g[b]=kt.filter(function(x){return x.band===b}).map(function(x){return x.id})});
 if(st&&st.main.some(function(i){return /^k\d+$/.test(i)}))g.legacy=CH.kids.legacy.slice();
 return g;
}
function adultLib(){return !kidsLib()&&!teenLib()}
function teenLib(){return !!st&&st.kind==='teen'&&editLib}
function teenGroups(){var m=CH.teen.main,all=CH.teen.teenTasks.map(function(x){return x.id});return {teen1:m.slice(),teen2:all.filter(function(i){return m.indexOf(i)<0})}}
function libGroups(){
 var g=kidsLib()?kidsGroups():teenLib()?teenGroups():Object.assign({},CH.themes);
 if(adultLib()){delete g.kids;var lg=st&&editLib?st.main.filter(function(i){return /^k\d+$/.test(i)}):[];if(lg.length)g.legacy=lg}
 var oids=[];if(st&&editLib&&st.own)oids=Object.keys(st.own);if((editLib||ownLib)&&draft&&draft.ownx)Object.keys(draft.ownx).forEach(function(i){if(oids.indexOf(i)<0)oids.push(i)});
 if(oids.length){var r={own:oids};Object.keys(g).forEach(function(k){r[k]=g[k]});g=r}
 return g;
}
function themeKeys(){return Object.keys(libGroups())}
function themeLabel(k){if(adultLib()&&COPY.library.cats[k])return t('library.cats.'+k);if(k==='own')return t('own.mine');if(k==='teen1')return t('teen.groupMain');if(k==='teen2')return t('teen.groupMore');if(k==='legacy'&&adultLib())return t('kids.groupLegacy');return kidsLib()?(k==='shared'?t('kids.groupShared'):k==='legacy'?t('kids.groupLegacy'):t('kids.groupBand',{band:t('kids.band.'+k)})):t('library.themes.'+k)}
var CAT_ORDER=['world','classics','prizes','coming','genres','science','history','people','moods','reading'];
function isNf(x){return !!x&&(!!x.nonfiction||x.category==='science'||x.category==='history')}
function monthName(m){var p=/^(\d{4})-(\d{2})/.exec(m||'');if(!p)return '';try{return new Date(+p[1],+p[2]-1,1).toLocaleDateString(COPY.dateLocale,{month:'long'})}catch(e){return ''}}
function catList(){
 var q=libQ.trim().toLowerCase(),rk=(CH.riku&&CH.riku.main)||[],out=[],g=libGroups();
 function ok(x){return x&&(!q||x.name.toLowerCase().indexOf(q)>=0||(x.short||'').toLowerCase().indexOf(q)>=0||(x.q||'').toLowerCase().indexOf(q)>=0)}
 function rank(a){return a.slice().sort(function(x,y){var rx=rk.indexOf(x.id)<0?1:0,ry=rk.indexOf(y.id)<0?1:0;if(rx!==ry)return rx-ry;return (score(y)-score(x))||(TASKS.indexOf(x)-TASKS.indexOf(y))})}
 if(g.own){var o=g.own.map(tk).filter(ok);if(o.length)out.push(['own',o])}
 CAT_ORDER.forEach(function(k){var it=rank(TASKS.filter(function(x){return !x.advanced&&!x.mergedInto&&x.category===k})).filter(ok);if(it.length)out.push([k,it])});
 if(g.legacy){var l=g.legacy.map(tk).filter(ok);if(l.length)out.push(['legacy',l])}
 return out;
}
function nudgeSeen(k){try{return sessionStorage.getItem('wm-nudge-'+k)==='1'}catch(e){return libNudge&&libNudge.done&&libNudge.done[k]}}
function nudgeMark(k){try{sessionStorage.setItem('wm-nudge-'+k,'1')}catch(e){}}
function libNudgeCheck(id){
 if(!adultLib()||!draft.n)return;
 var x=tk(id),cnt={},hasNf=false;
 draft.list.forEach(function(i){var y=tk(i);if(!y)return;if(y.category)cnt[y.category]=(cnt[y.category]||0)+1;if(isNf(y))hasNf=true});
 if(x&&x.category&&cnt[x.category]===2&&!nudgeSeen('cat')){
  var other=CAT_ORDER.filter(function(k){return !cnt[k]&&k!==x.category&&k!=='coming'&&k!=='prizes'})[0];
  if(other){nudgeMark('cat');libNudge={kind:'cat',cat:x.category,other:other};return}
 }
 if(draft.list.length>=3&&!hasNf&&!nudgeSeen('nf')){nudgeMark('nf');libNudge={kind:'nf',other:'history'}}
}
function nudgeHtml(kind,cat){
 if(!libNudge||libNudge.kind!==kind||(kind==='cat'&&libNudge.cat!==cat))return '';
 var msg=kind==='cat'?t('library.nudgeCat',{cat:t('library.cats.'+libNudge.cat),other:t('library.cats.'+libNudge.other)}):t('library.nudgeNf');
 return '<div class="nudge" role="status"><span>'+esc(msg)+'</span><button class="ng" data-act="nudgego" data-k="'+libNudge.other+'">'+esc(t('library.nudgeGo'))+'</button><button class="nx" data-act="nudgex" aria-label="'+esc(t('library.dismiss'))+'">'+icb('x')+'</button></div>';
}
/* Adult order: Riku's own tasks first, then the rest by seed popularity plus the live count of readers who picked each one. */
function score(x){var n=TC&&typeof TC[x.id]==='number'?TC[x.id]:0;return (typeof x.seed==='number'?x.seed:0)+n}
function libItems(){
 if(adultLib())return catList();
 var q=libQ.trim().toLowerCase(),out=[],src=libGroups(),adult=adultLib(),rk=adult?((CH.riku&&CH.riku.main)||[]):[];
 function ok(x){return x&&(!q||x.name.toLowerCase().indexOf(q)>=0||(x.short||'').toLowerCase().indexOf(q)>=0)}
 function rank(ids){var ix={};ids.forEach(function(id,i){ix[id]=i});return ids.slice().sort(function(a,b){var ra=rk.indexOf(a)<0?1:0,rb=rk.indexOf(b)<0?1:0;if(ra!==rb)return ra-rb;var xa=tk(a),xb=tk(b);return (xa&&xb?score(xb)-score(xa):0)||ix[a]-ix[b]})}
 Object.keys(src).forEach(function(th){
  if(libTheme!=='all'&&libTheme!==th)return;
  var ids=adult&&th!=='own'&&th!=='legacy'?rank(src[th]):src[th];
  var items=ids.map(tk).filter(ok).filter(function(x){return !x.mergedInto});
  if(items.length)out.push([th,items]);
 });
 if(adult&&libTheme==='all'){
  var seen={},ri=[],rest=[];
  out.forEach(function(p){if(p[0]==='own'||p[0]==='legacy'){rest.push(p);return}rest.push([p[0],p[1].filter(function(x){if(rk.indexOf(x.id)>=0){if(!seen[x.id]){seen[x.id]=1;ri.push(x)}return false}return true})])});
  ri.sort(function(a,b){return rk.indexOf(a.id)-rk.indexOf(b.id)});
  var pre=rest.filter(function(p){return p[0]==='own'||p[0]==='legacy'}),post=rest.filter(function(p){return p[0]!=='own'&&p[0]!=='legacy'&&p[1].length});
  out=pre;if(ri.length)out.push(['_rk',ri]);out=out.concat(post);
 }
 return out;
}
function advList(){var q=libQ.trim().toLowerCase();return TASKS.filter(function(x){return x.advanced&&!x.mergedInto&&(!q||x.name.toLowerCase().indexOf(q)>=0||(x.short||'').toLowerCase().indexOf(q)>=0)})}
function ensureCounts(){
 if(TCasked||!window.wmFB)return;TCasked=true;
 window.wmFB.ready.then(function(ok){if(!ok||!window.wmFB.taskCounts)return;return window.wmFB.taskCounts()}).then(function(d){if(d&&typeof d==='object'){TC=d;var b=document.getElementById('libBody');if(b&&/^#\/library/.test(location.hash)&&adultLib()&&libTab==='adult')b.innerHTML=libBody()}}).catch(function(){})
}
var OWN_ICONS=['pencil-simple','book-open','heart','star','globe-hemisphere-west','music-note','coffee','airplane-tilt','tree','lightbulb','plant','paw-print'];
var ownS={open:false,name:'',icon:'pencil-simple'};
var OWN_NAMES={'pencil-simple':'Pencil','book-open':'Open book','heart':'Heart','star':'Star','globe-hemisphere-west':'Globe','music-note':'Music note','coffee':'Coffee cup','airplane-tilt':'Aeroplane','tree':'Tree','lightbulb':'Light bulb','plant':'Plant','paw-print':'Paw print'};
function ownForm(){
 if(!(editLib||ownLib))return '';
 if(!ownS.open)return '<button class="slink ownb" data-act="ownopen">'+ic('pencil-simple')+esc(t('own.write'))+'</button>';
 return '<div class="ownf"><label class="lab" for="ownt">'+esc(t('own.label'))+'</label><input class="in" id="ownt" maxlength="60" autocomplete="off" value="'+esc(ownS.name)+'" placeholder="'+esc(t('own.ph'))+'"><div class="lab">'+esc(t('own.icon'))+'</div><div class="oic" role="group" aria-label="'+esc(t('own.icon'))+'">'+OWN_ICONS.map(function(n){return '<button type="button" data-act="ownicon" data-n="'+n+'" class="'+(ownS.icon===n?'on':'')+'" aria-pressed="'+(ownS.icon===n)+'" aria-label="'+esc(OWN_NAMES[n]||n.replace(/-/g,' '))+'">'+ic(n)+'</button>'}).join('')+'</div><div class="two"><button class="cta" data-act="ownadd">'+esc(t('own.add'))+'</button><button class="cta ghost" data-act="ownclose">'+esc(t('own.cancel'))+'</button></div></div>';
}
function proposals(){try{return JSON.parse(localStorage.getItem('wm-proposals'))||[]}catch(e){return []}}
function flushProposals(){
 if(!fb()||!wmFB.proposeTask)return;
 var l=proposals();if(!l.length)return;
 try{localStorage.setItem('wm-proposals','[]')}catch(e){}
 l.forEach(function(x){try{Promise.resolve(wmFB.proposeTask(x.text,x.kind)).catch(function(){var r=proposals();r.push(x);try{localStorage.setItem('wm-proposals',JSON.stringify(r))}catch(e){}})}catch(e){}});
}
function addOwn(){
 var nm=(ownS.name||'').trim().replace(/\s+/g,' ').slice(0,60);if(!nm||!draft)return;
 var id='own-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),o={name:nm,icon:ownS.icon||'pencil-simple'};
 OWNX[id]=o;if(st){st.own=st.own||{};st.own[id]=o}
 draft.ownx=draft.ownx||{};draft.ownx[id]=o;
 if(draft.list.length<(draft.n||21)){draft.list.push(id);draft.hand=true}
 if(st)save();
 var kd=String((st&&st.kind)||'custom').slice(0,12),l=proposals();l.push({text:nm,kind:kd});try{localStorage.setItem('wm-proposals',JSON.stringify(l))}catch(e){}
 flushProposals();track('own_task',{kind:kd});
 ownS={open:false,name:'',icon:'pencil-simple'};libTheme='all';render();toast(t('own.added'));
}
function libRow(x,on,adv){
 return '<button class="lib'+(on?' on':'')+(adv?' advl':'')+'" data-act="libtog" data-id="'+x.id+'" aria-pressed="'+on+'" aria-label="'+esc((on?t('library.remove'):t('library.add'))+': '+x.name)+'"><span class="ic">'+ic(x.icon)+'</span><span class="t">'+esc(x.name)+(x.commit?'<small>'+esc(x.commit.month?monthName(x.commit.month):t('library.commitPick'))+'</small>':'')+'</span><span class="tog">'+(on?icb('check'):icb('plus'))+'</span></button>';
}
function advBlock(){
 var adv=draft.adv||[],l=advList();
 var h='<div class="advpane"><h3>'+esc(t('library.advTitle'))+'</h3><p>'+esc(t('library.advLine'))+'</p>';
 if(!l.length)h+='<p class="msg">'+esc(t('library.none'))+'</p>';
 l.forEach(function(x){h+=libRow(x,adv.indexOf(x.id)>=0,true)});
 return h+'</div>';
}
function libBody(){
 if(adultLib()&&libTab==='adv')return advBlock();
 if(adultLib())return catBody();
 var g=libItems(),h='';
 if(!g.length)h='<p class="msg">'+esc(t('library.none'))+'</p>';
 else h=g.map(function(p){
  return (p[0]==='_rk'?'':'<div class="grp">'+esc(themeLabel(p[0]))+'</div>')+p[1].map(function(x){return libRow(x,draft.list.indexOf(x.id)>=0,false)}).join('');
 }).join('');
 if(adultLib()){
  h+='<div class="advcard"><h3>'+ic('crown')+esc(t('library.advTitle'))+'</h3><p>'+esc(t('library.advCardLine'))+'</p><button data-act="libtab" data-tab="adv">'+esc(t('library.advBtn'))+'</button></div>';
  h+='<p class="kidsline">'+esc(t('library.kidsLine'))+' <a href="'+esc(t('links.kids'))+'">'+esc(t('library.kidsLink'))+'</a></p>';
 }
 return h;
}
function catBody(){
 var g=libItems(),h=nudgeHtml('nf'),q=libQ.trim();
 if(!g.length)h+='<p class="msg">'+esc(t('library.none'))+'</p>';
 g.forEach(function(p){
  var k=p[0],items=p[1],open=libFull||!!q||!!libOpen[k],shown=open?items:items.slice(0,5);
  h+='<section class="cat" id="cat-'+k+'"><div class="grp ch">'+esc(themeLabel(k))+'<em>'+esc(t('library.tasksN',{n:items.length}))+'</em></div>'+nudgeHtml('cat',k)+shown.map(function(x){return libRow(x,draft.list.indexOf(x.id)>=0,false)}).join('');
  if(items.length>5&&!libFull&&!q)h+='<button class="slink sa" data-act="showall" data-k="'+k+'" aria-expanded="'+open+'">'+esc(open?t('library.showFewer'):t('library.showAll',{n:items.length}))+icb(open?'caret-up':'caret-down')+'</button>';
  h+='</section>';
 });
 h+='<div class="advcard"><h3>'+ic('crown')+esc(t('library.advTitle'))+'</h3><p>'+esc(t('library.advCardLine'))+'</p><button data-act="libtab" data-tab="adv">'+esc(t('library.advBtn'))+'</button></div>';
 h+='<p class="kidsline">'+esc(t('library.kidsLine'))+' <a href="'+esc(t('links.kids'))+'">'+esc(t('library.kidsLink'))+'</a></p>';
 return h;
}
function pinMode(){return adultLib()&&(ownLib||editLib||rkLib)&&!!draft.n}
function libPin(){
 if(!pinMode())return '';
 var len=draft.list.length,n=draft.n,pct=Math.min(100,Math.round(len/n*100)),adv=draft.adv||[];
 var chipsH=draft.list.concat(adv).map(function(id){var x=tk(id);if(!x)return '';return '<button class="pc'+(x.advanced?' adv':'')+'" data-act="libtog" data-id="'+id+'" aria-label="'+esc(t('library.takeOut',{name:x.short||x.name}))+'"><span>'+esc(x.short||x.name)+'</span>'+icb('x')+'</button>'}).join('');
 return '<div class="pin'+(libFlash?' flash':'')+'"><div class="pr"><b>'+esc(t('library.yourList',{n:len,size:n}))+'</b>'+(adv.length?'<span class="pa">'+esc(t('library.advMore',{m:adv.length}))+'</span>':'')+'<span class="pg">'+esc(len>=n?t('library.full'):t('library.toGo',{n:n-len}))+'</span></div><div class="pbar"><i style="width:'+pct+'%"></i></div>'+(chipsH?'<div class="pcs">'+chipsH+'</div>':'')+'</div>';
}
function libRefresh(){
 var b=document.getElementById('libBody'),d=document.getElementById('libDock'),p=document.getElementById('libPin'),c=document.getElementById('libth');
 if(b)b.innerHTML=libBody();if(d)d.innerHTML=libDock();if(p)p.innerHTML=libPin();if(c&&adultLib())c.innerHTML=themeChips();
}
var libFlash=false;
function sheetOpen(html){
 closeSheet();var e=document.createElement('div');e.innerHTML='<div class="scrim" data-x="1"></div><div class="sheet bsh csh" role="dialog" aria-modal="true">'+html+'</div>';
 sheetEl=e;document.body.appendChild(e);e.querySelector('.scrim').onclick=closeSheet;return e;
}
function fullSheet(id){
 var n=draft.n,m=SIZES.filter(function(v){return v>n})[0];
 if(!m){var e0=sheetOpen('<h3>'+esc(t('library.fullMax',{n:n}))+'</h3><button class="cta dark" data-s="ok">'+esc(t('library.gotIt'))+'</button>');e0.querySelector('[data-s=ok]').onclick=closeSheet;return}
 var e=sheetOpen('<h3>'+esc(t('library.fullAt',{n:n,m:m}))+'</h3><button class="cta" data-s="up">'+esc(t('library.makeIt',{m:m}))+'</button><button class="cta ghost" data-s="keep">'+esc(t('library.keepIt',{n:n}))+'</button>');
 e.querySelector('[data-s=up]').onclick=function(){closeSheet();draft.n=m;if(id&&draft.list.indexOf(id)<0){draft.list.push(id);libNudgeCheck(id)}libRefresh();persistDraft();toast(t('library.yourList',{n:draft.list.length,size:m}));var xc=tk(id);if(xc&&xc.commit&&!rkLib)commitSheet(id)};
 e.querySelector('[data-s=keep]').onclick=function(){closeSheet();libFlash=true;libRefresh();window.scrollTo({top:0,behavior:'smooth'});toast(t('library.keepTip'));setTimeout(function(){libFlash=false;libRefresh()},2600)};
}
function commitAsked(){try{return JSON.parse(localStorage.getItem('wm-commit-asked'))||{}}catch(e){return {}}}
function commitSheet(id){
 var x=tk(id),a=commitAsked();if(!x||!x.commit||a[id])return;
 a[id]=1;try{localStorage.setItem('wm-commit-asked',JSON.stringify(a))}catch(e){}
 var mn=x.commit.month?monthName(x.commit.month):'';
 var e=sheetOpen('<h3>'+esc(t('commit.askTitle'))+'</h3><p class="cl">'+esc(mn?t('commit.askLine',{task:x.name,month:mn}):t('commit.askLinePick',{task:x.name}))+'</p><input class="in" id="cmail" type="email" autocomplete="email" placeholder="'+esc(t('commit.email'))+'" aria-label="'+esc(t('commit.email'))+'"><p class="cerr" id="cerr" hidden>'+esc(t('commit.badEmail'))+'</p><div class="two"><button class="cta" data-s="ok">'+esc(t('commit.notify'))+'</button><button class="cta ghost" data-s="no">'+esc(t('commit.later'))+'</button></div>');
 e.querySelector('[data-s=no]').onclick=closeSheet;
 e.querySelector('[data-s=ok]').onclick=function(){
  var em=(e.querySelector('#cmail').value||'').trim();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)||em.length>120){e.querySelector('#cerr').hidden=false;return}
  try{var w=JSON.parse(localStorage.getItem('wm-commit-watch'))||{};w[id]=em;localStorage.setItem('wm-commit-watch',JSON.stringify(w))}catch(er){}
  if(window.wmFB&&wmFB.commitWatch){try{Promise.resolve(wmFB.commitWatch(id,em)).catch(function(){})}catch(er){}}
  closeSheet();toast(t('commit.saved'));
 };
}
function libToggle(id){
 var xt=tk(id);
 if(adultLib()&&xt&&xt.advanced){draft.adv=draft.adv||[];var ja=draft.adv.indexOf(id);if(ja>=0)draft.adv.splice(ja,1);else if(draft.adv.length>=3){toast(t('library.advFull'));return}else draft.adv.push(id);draft.hand=true;libRefresh();persistDraft();return}
 draft.hand=true;var j=draft.list.indexOf(id),added=false;
 if(j>=0)draft.list.splice(j,1);
 else if((ownLib||editLib||rkLib)&&draft.list.length>=(draft.n||21)){if(pinMode())fullSheet(id);return}
 else{draft.list.push(id);added=true;libNudgeCheck(id)}
 if(libNudge&&libNudge.kind==='nf'&&xt&&isNf(xt)&&added)libNudge=null;
 libRefresh();persistDraft();
 if(added&&xt&&xt.commit&&!rkLib)commitSheet(id);
}
function commitAdd(id){
 var c=COMMITS[id];if(!c||!st)return;
 useBook(id,{title:c.title,author:c.author||'',isbn:c.isbn||'',coverUrl:c.cover||''});
}
function commitReady(id){return !!COMMITS[id]&&!!COMMITS[id].title&&!(st&&st.books&&st.books[id])}
function commitBanners(){
 if(!st)return '';var h='';
 st.main.concat(st.adv||[]).forEach(function(id){
  var x=tk(id);if(!x||!x.commit||!commitReady(id))return;
  var c=COMMITS[id],msg=x.commit.month?t('commit.ready',{label:x.commit.label,title:c.title}):t('commit.readyPick',{label:x.commit.label,title:c.title});
  h+='<div class="cban noprint" role="status">'+ic('bell-ringing')+'<div><span>'+esc(msg)+'</span><button class="cta" data-act="commitadd" data-id="'+id+'">'+esc(t('commit.add'))+'</button></div></div>';
 });
 return h;
}
function sizeOk(n){return SIZES.indexOf(n)>=0||(!!draft&&draft.orig===n)}
function nextSize(n){return SIZES.filter(function(v){return v>=n})[0]||SIZES[SIZES.length-1]}
function libDock(){
 var len=draft.list.length,fixed=(ownLib||editLib||rkLib)&&draft.n,free=(ownLib||editLib||rkLib)&&!draft.n,ok=fixed?len===draft.n:free?sizeOk(len):true;
 var na=adultLib()?(draft.adv||[]).length:0;
 var cnt=fixed?'<b>'+esc(na?t('library.ownCountAdv',{done:len,total:draft.n,m:na}):t('library.ownCount',{done:len,total:draft.n}))+'</b>':esc(t('library.count'))+' <b>'+esc(na?t('library.countAdv',{n:len,m:na}):t('library.countUnit',{n:len}))+'</b>';
 var btn;
 if(pinMode()){var okp=draft.list.length===draft.n;return '<button class="go full'+(okp?'':' off')+'" data-act="'+(ownLib?'startdraft':rkLib?'rkapply':'applylib')+'"'+(okp?'':' disabled')+'>'+esc(t(ownLib?'library.startOwn':'draft.libDone'))+'</button>'}
 if(fixed)btn='<button class="go'+(ok?'':' off')+'" data-act="'+(ownLib?'startdraft':rkLib?'rkapply':'applylib')+'"'+(ok?'':' disabled')+'>'+esc(t(ownLib?'library.startOwn':'draft.libDone'))+'</button>';
 else if(free)btn='<button class="go'+(ok?'':' off')+'" data-act="'+(ownLib?'startdraft':rkLib?'rkapply':'applylib')+'"'+(ok?'':' disabled')+'>'+esc(ok?t(ownLib?'library.startOwn':'draft.libDone'):t('library.needSize',{n:nextSize(len)}))+'</button>';
 else btn='<a class="go" href="#/make/guided">'+esc(t('library.done'))+'</a>';
 return ic('list-checks')+'<span>'+cnt+'</span>'+btn;
}
function themeChips(){
 if(adultLib()){var hh='';libItems().forEach(function(p){hh+='<button data-act="catjump" data-k="'+p[0]+'" class="'+(libNudge&&libNudge.other===p[0]?'hl':'')+'">'+esc(themeLabel(p[0]))+'</button>'});return hh}
 var h='<button data-act="theme" data-th="all" class="'+(libTheme==='all'?'on':'')+'">'+esc(t('library.all'))+'</button>';
 themeKeys().forEach(function(k){h+='<button data-act="theme" data-th="'+k+'" class="'+(libTheme===k?'on':'')+'">'+esc(themeLabel(k))+'</button>'});return h;
}
function libTabs(){
 if(!adultLib())return '';
 return '<div class="libtabs" role="tablist"><button role="tab" data-act="libtab" data-tab="adult" aria-selected="'+(libTab==='adult')+'" class="'+(libTab==='adult'?'on':'')+'">'+esc(t('library.tabAdult'))+'</button><button role="tab" data-act="libtab" data-tab="adv" aria-selected="'+(libTab==='adv')+'" class="adv'+(libTab==='adv'?' on':'')+'">'+esc(t('library.tabAdv'))+'</button></div>';
}
function sLibrary(){
 if(!draft)newDraft();ensureCounts();
 libFull=adultLib()&&location.hash==='#/library/full';
 var ad=adultLib(),back=libFull?'#/library':rkLib?'#/rkedit':editLib?'#/card':ownLib?'#/sizes':'#/make/guided';
 var ttl=libFull?t('library.fullTitle'):rkLib?t('rke.tasksTitle'):t(kidsLib()?'kids.libTitle':ownLib?'make.title':'library.title');
 var h='<div class="lw'+(libFull?' lfull':'')+'">'+top(ttl,back)+(ownLib&&!libFull?addBanner():'')+(pinMode()?'<div class="stk" id="libPin">'+libPin()+'</div>':'')+(libFull?'':ownForm())+(ownLib&&!libFull?'<a class="slink" href="#/make/guided">'+esc(t('own.guided'))+'</a>':'');
 h+='<div class="search">'+icb('magnifying-glass')+'<input id="libq" type="search" value="'+esc(libQ)+'" placeholder="'+esc(t(kidsLib()?'kids.libSearch':'library.search'))+'" aria-label="'+esc(t(kidsLib()?'kids.libSearch':'library.search'))+'"></div>';
 if(ad&&!libFull)h+=libTabs();
 h+='<div class="themes'+(libFull?' tnav':'')+'" id="libth"'+(ad&&libTab==='adv'&&!libFull?' hidden':'')+'>'+themeChips()+'</div>';
 if(ad&&!libFull&&libTab==='adult')h+='<a class="slink ofl" href="#/library/full">'+icb('arrows-out-simple')+esc(t('library.openFull'))+'</a>';
 h+='<div id="libBody" class="'+(libFull?'cats2':'')+'">'+libBody()+'</div><div class="dock" id="libDock">'+libDock()+'</div></div>';
 return h;
}

/* ---------- one bingo tile for every view ---------- */
function tileHtml(o){
 var tag=o.tag||'div',c='tile '+o.k+(o.adv?' adv':'')+(o.st?' '+o.st:'')+(o.cls?' '+o.cls:''),inner='';
 if(o.k==='free')inner='<span class="tl">'+esc(o.label)+'</span>';
 else if(o.k==='book')inner='<span class="cvw"><span class="fb">'+esc(o.title||'')+'</span>'+(o.cover?'<img alt="" loading="lazy" src="'+esc(o.cover)+'" onerror="this.remove()">':'')+'</span><span class="tl">'+(o.icon?ic(o.icon):'')+esc(o.label)+'</span>';
 else inner=icc(o.icon,o.col)+'<span class="tl">'+esc(o.label)+'</span>';

 if(o.spine)inner+='<span class="spn"><span>'+esc(o.spine)+'</span></span>';
 if(o.tick)inner+='<span class="ck">'+icb('check')+'</span>';
 if(o.corner)inner+=o.corner;
 if(o.badge)inner+='<span class="bd '+(o.badgeCls||'')+'">'+esc(o.badge)+'</span>';
 return '<'+tag+' class="'+c+'"'+(o.attrs||'')+'>'+inner+'</'+tag+'>';
}
function tileGrid(cols,inner,cls){return '<div class="g tgrid cols'+cols+(cls?' '+cls:'')+'" style="grid-template-columns:repeat('+cols+',1fr)">'+inner+'</div>'}
function rikuTiles(mode){
 var main=((CH.riku&&CH.riku.main)||[]).filter(tk),v=votes(),h='',hit={};
 lines({cells:main,cols:4}).forEach(function(l){if(l.every(function(i){var p=RP[main[i]];return p&&rkStatus(main[i]).k==='done'}))l.forEach(function(i){hit[i]=1})});
 main.forEach(function(id,ix){
  var x=tk(id),p=RP[id],S=rkStatus(id);
  if(p){h+=tileHtml({k:'book',icon:x.icon,label:x.short,title:p.title,cover:rpImg(p),tick:S.k==='done',cls:hit[ix]?'line':'',attrs:pickAttr(p,id)});return}
  var poll=(RPOLL[id]||[]).length,href='#/vote/'+(poll?'':'sg/')+id,o={k:'open',icon:x.icon,label:medText(x.name)};
  if(mode==='mini'){o.tag='a';o.attrs=' href="'+href+'"'}
  if(mode==='board'){o.tag='a';o.attrs=' href="'+href+'"';
   if(poll){var dn=v[id]!=null;o.badge=t(dn?'vote.tagVoted':'vote.tagVote');o.badgeCls=dn?'ok':''}else{o.badge=t('vote.tagSuggest');o.badgeCls='sg'}}
  h+=tileHtml(o);
 });
 return framedAs(t('names.riku'),function(){return frameHtml(tileGrid(4,h,'rk4 full'),'red')});
}
function medText(n){n=String(n).replace(/^Read\s+/,'');return n.charAt(0).toUpperCase()+n.slice(1)}
function lineWords(P){
 var L=P.L,ls=lines(L),n=L.cells.length,cols=L.cols,rows=Math.floor(n/cols),out=[],ord=COPY.card.bingoOrd;
 ls.forEach(function(l,k){
  if(!l.every(function(i){return cellDone(st,L.cells[i])}))return;
  var w;
  if(k<rows)w=t('card.bingoRow',{n:ord[k]||(k+1)});
  else if(n%cols===0&&k<rows+cols)w=t('card.bingoCol',{n:ord[k-rows]||(k-rows+1)});
  else w=l[1]===l[0]+cols+1?t('card.bingoDiagDown'):t('card.bingoDiagUp');
  out.push(w);
 });
 if(!out.length)return '';
 return out.length===1?t('card.bingoFinished',{what:out[0]}):t('card.bingoFinishedMore',{what:out[0],k:out.length-1});
}
var cardStatic=false;
function cardCell(s,c,i,P,compact){
 if(c.type==='free')return tileHtml({k:'free',tag:'div',label:t('card.free')});
 var x=tk(c.id),bs=bookStatus(c.id,s),b=bs==='done'?s.books[c.id]:null,o={tag:cardStatic?'div':'button',label:compact||x.commit?x.short:medText(x.name),attrs:cardStatic?'':' data-act="open" data-id="'+c.id+'" aria-label="'+esc(x.name)+'"',cls:(P.hit[i]?'line':'')+(panelId===c.id?' sel':'')};
 if(c.type==='adv'){o.adv=true;if(!b){o.k='adv';o.icon='lock-key';o.label=x.short}}
 if(b){o.k='book';o.tick=1;var nbx=bonusCount(b);if(nbx){o.badge='\u00d7'+(nbx+1);o.badgeCls='bx'}o.icon=x.icon;o.label=x.short;o.title=b.title;o.cover=b.cover?coverUrl(b.cover,'M'):'';if(!cardStatic)o.attrs+=sbAttr(b,1)}
 else if(c.type!=='adv'){o.k='open';o.icon=x.icon}
 if(s.kind==='kids'&&x.color)o.col=x.color;
 if(s.books[c.id]&&s.books[c.id].pr)o.corner='<span class="pzc" title="'+esc(t('prize.pending'))+'">'+icb('hourglass')+'</span>';
 if(s.firstUp===c.id&&firstUpOf(s)&&!b)o.corner='<span class="fup">'+esc(t('sh.firstUp'))+'</span>';
 if(x.commit&&!b&&bs==='none'){var rdy=commitReady(c.id);o.corner='<span class="cm'+(rdy?' rdy':'')+'" title="'+esc(rdy?t('commit.bell'):t('commit.waiting'))+'">'+icb(rdy?'bell-ringing':'hourglass')+(rdy?'<u></u>':'')+'</span>'}
 if(bs==='want'||bs==='reading'){o.st=bs;o.spine=s.books[c.id].title;if(c.type==='adv'){o.icon=x.icon;o.label=x.short}
  var sbk=s.books[c.id];if(!cardStatic&&sbk.col&&sbk.cover&&s.kind!=='kids'&&s.kind!=='teen'){o.cls=(o.cls||'')+' hasc';o.attrs+=' style="'+esc(spineVars(sbk))+'"'}}
 return tileHtml(o);
}
function cardBlock(s,P,compact){

 var L=P.L,h=(L.cols===5&&L.cells.length===25?'<div class="books">'+COPY.card.books.map(function(l){return '<span>'+esc(l)+'</span>'}).join('')+'</div>':'')+'<div class="g tgrid cols'+L.cols+(compact?'':' full')+'" style="grid-template-columns:repeat('+L.cols+',1fr)">';
 L.cells.forEach(function(c,i){h+=cardCell(s,c,i,P,compact)});return h+'</div>';
}
function chipHtml(bs){return bs==='want'?'<span class="chip w">'+ic('bookmark-simple')+esc(t('bk.want'))+'</span>':bs==='reading'?'<span class="chip r">'+ic('book-open')+esc(t('bk.reading'))+'</span>':''}
function nextBtn(id,bs,cls){return bs==='want'?'<button class="'+(cls||'cta')+'" data-act="startreading" data-id="'+id+'">'+esc(t('bk.start'))+'</button>':bs==='reading'?'<button class="'+(cls||'cta')+'" data-act="finishit" data-id="'+id+'">'+esc(t('bk.finished'))+'</button>':''}
function bookLine(b,bs){
 if(bs==='want')return chipHtml('want');
 if(bs==='reading')return (b.since?'<span>'+esc(t('bk.since',{date:fmtDM(b.since)}))+'</span>':'')+chipHtml('reading');
 return stars(b.stars||0)+'<span>'+esc(t('panel.finished',{date:fmtDate(b.date)}))+'</span>';
}
function panelHtml(){
 var id=panelId,x=tk(id),b=st.books[id];if(!x||!b)return '';
 var bs=bookStatus(id);
 return '<div class="scrim" data-act="closepanel"></div><div class="sheet" role="dialog" aria-modal="true">'+(x.short.toLowerCase()===x.name.toLowerCase()?'':'<div class="k">'+esc(x.short)+'</div>')+'<h3>'+esc(x.name)+'</h3><div class="pb2">'+thumb(b)+'<div><b>'+esc(b.title)+'</b><span>'+esc(b.author||t('add.unknownAuthor'))+'</span>'+bookLine(b,bs)+'</div></div>'+(bs==='done'?'':nextBtn(id,bs,'cta dark pnx'))+'<div class="two"><a class="cta ghost" href="#/add/'+id+'">'+esc(t('panel.change'))+'</a><a class="cta dark" href="#/task/'+id+'">'+esc(t('panel.open'))+'</a></div></div>';
}
function bannerHtml(P){
 var h='';
 if(P.bingo)h+='<div class="banner" id="bingo-banner">'+ic('confetti')+'<div>'+esc(t('card.bingoBadge'))+'! <span>'+esc(lineWords(P)||t('card.bingoLine'))+'</span></div></div>';
 if(P.blackout&&!P.mirage)h+='<div class="banner">'+ic('medal')+'<div>'+esc(t('card.blackoutBadge'))+'! <span>'+esc(t('card.blackoutLine'))+'</span></div></div>';
 return h;
}
function sharedBlock(P,sq,noBanner){
 var h=draftBox();
 if(!noBanner)h+=bannerHtml(P);
 h+='<div class="wins"><div class="win b'+(P.bingo?' on':'')+'">'+esc(t('card.bingoTile'))+'<small>'+esc(sq?t('card.bingoTileSub'):t('card.bingoTileSubSmall'))+'</small></div><div class="win o'+(P.blackout?' on':'')+'">'+esc(t('card.blackoutTile'))+'<small>'+esc(t('card.blackoutTileSub'))+'</small></div></div>';
 h+='<div class="bar3 noprint">'+(st.kind==='kids'?(st.dr?'':'<a href="kids/index.html">'+ic('printer')+esc(t('kids.print'))+'</a>'):'<a href="#/print">'+ic('printer')+esc(t('card.print'))+'</a>')+'<a href="#/share">'+ic('share-network')+esc(t('card.share'))+'</a>'+(young()?'':'<button data-act="gropen">'+ic('export')+esc(t('wtr.export'))+'</button>')+(fb()?'<a href="#/signin">'+ic('floppy-disk')+esc(t('card.save'))+'</a>':'')+'</div>';
 if(!young())h+='<a class="lnk noprint" href="#/profile">'+ic('books')+esc(t('wtr.profileLink'))+'</a>';
 h+=(young()?'':libPillHtml())+creatorBlock();
 if(canRename(st))h+='<button class="lnk rn noprint" data-act="rename">'+ic('pencil-simple')+esc(t('ren.link'))+'</button>';
 return h;
}
function otherCardNote(){var n=Object.keys(st.books).filter(function(id){return tk(id)&&st.main.indexOf(id)<0&&st.adv.indexOf(id)<0}).length;return n?'<p class="kn">'+esc(t(n===1?'kids.otherOne':'kids.otherMany',{n:n}))+'</p>':''}
function kidsPills(){
 var cur=kidsBand(st);
 return '<div class="kc" role="group" aria-label="'+esc(t('kids.ageLabel'))+'">'+KB.map(function(b){return '<button data-act="kband" data-b="'+b+'" class="'+(cur===b?'on':'')+'" aria-pressed="'+(cur===b)+'">'+esc(t('kids.band.'+b))+'</button>'}).join('')+'</div>'+otherCardNote();
}
function kidsSheet(P){
 var b=kidsBand(st),h='<div class="ksheet"><h1>'+esc(t('kids.heading'))+'</h1><div class="sb">'+esc(b?t('kids.cardSub',{band:t('kids.band.'+b)}):t('kids.year'))+'</div><div class="g tgrid cols3 kg full" style="grid-template-columns:repeat(3,1fr)">';
 P.L.cells.forEach(function(c,i){h+=cardCell(st,c,i,P,false)});
 return h+'</div></div>';
}
function sKidsCard(){
 var P=prog(st),h=swHtml()+top(dname(st),null,st.dr?t('draft.tag'):'');
 h+='<div class="c2 wide"><div class="c1">';
 h+='<div class="tgls"><div class="tgl" role="group"><button data-act="view" data-v="card" class="on">'+esc(t('card.card'))+'</button><button data-act="view" data-v="list">'+esc(t('card.list'))+'</button></div></div>';
 h+=commitBanners()+kidsPills()+kidsSheet(P);
 var xl=extraLine(st);h+='<p class="xline">'+esc(t('list.count',{done:P.md,total:P.total})+(xl?', '+xl:'')+(xl?'.':''))+'</p>';
 h+=bannerHtml(P)+'</div><div class="c3">'+sharedBlock(P,false,true)+'<a class="lnk" href="#/rules">'+ic('list-bullets')+esc(t('rules.link'))+'</a></div></div>';
 return h+(panelId?panelHtml():'')+nav('card');
}
function bmoLink(){return st.dr&&['mirage','riku','12','6'].indexOf(st.kind)>=0?'<a class="lnk rkmk" href="#/make" data-act="newdraft">'+ic('sliders-horizontal')+esc(t('start.make'))+'</a>':''}
function sTeenCard(){
 var P=prog(st),h=swHtml()+top(dname(st),null,st.dr?t('draft.tag'):'');
 h+='<div class="c2 wide"><div class="c1">';
 h+='<div class="tgls"><div class="tgl" role="group"><button data-act="view" data-v="card" class="on">'+esc(t('card.card'))+'</button><button data-act="view" data-v="list">'+esc(t('card.list'))+'</button></div></div>';
 h+='<div class="zcard"><span class="tape"></span><div class="zct">'+esc(t('teen.cardTitle'))+'<span>'+esc(t('teen.tasks',{n:P.total}))+'</span></div>'+cardBlock(st,P,false)+'</div>';
 var xl=extraLine(st);h+='<p class="xline">'+esc(t('list.count',{done:P.md,total:P.total})+(xl?', '+xl+'.':''))+'</p>';
 h+=bannerHtml(P)+'</div><div class="c3">'+sharedBlock(P,false,true)+'<a class="lnk" href="#/rules">'+ic('list-bullets')+esc(t('rules.link'))+'</a></div></div>';
 return h+(panelId?panelHtml():'')+nav('card');
}
function sCard(){
 if(st.kind==='kids')return sKidsCard();
 if(st.kind==='teen')return sTeenCard();
 var P=prog(st),h=swHtml()+top(dname(st),null,subLine(st),true,canRename(st))+bmoLink();
 if(flashMsg){if(!flashFor)flashFor=location.hash;h+='<p class="flash" role="status">'+icb('check-circle')+esc(flashMsg)+'</p>'}
 h+='<div class="c2 wide"><div class="c1">'+commitBanners()+prizeNotes()+clubCard();
 h+='<div class="tgls"><div class="tgl" role="group"><button data-act="view" data-v="card" class="on">'+esc(t('card.card'))+'</button><button data-act="view" data-v="list">'+esc(t('card.list'))+'</button></div>';
 h+='<div class="tgl" role="group"><button data-act="compact" data-v="1" class="'+(st.compact?'on':'')+'">'+esc(t('card.compact'))+'</button><button data-act="compact" data-v="0" class="'+(st.compact?'':'on')+'">'+esc(t('card.full'))+'</button></div></div>';
 h+=frameHtml(cardBlock(st,P,st.compact),frameKind());
 var sq=P.L.cells.some(function(c){return c.type==='free'});
 h+='<div class="key"><span><b style="background:#fffaf0;border:1.5px solid #e6d8bd"></b>'+esc(t('card.legendMain',{n:P.total}))+'</span>'+(P.advTotal?'<span class="advkey" role="button" tabindex="0" onclick="this.classList.toggle(\'open\')"><b style="background:#1d1b19;border:1.5px solid #c9a24a"></b>'+esc(t('card.legendAdv',{n:P.advTotal}))+'<em class="advmore"> '+esc(t('card.legendAdvMore'))+'</em></span>':'')+(sq?'<span><b style="background:#e9c46a"></b>'+esc(t('card.legendFree'))+'</span>':'')+'</div>';
 var xl=extraLine(st);if(xl)h+='<p class="xline">'+esc(t('list.count',{done:P.md,total:P.total})+', '+xl+'.')+'</p>';
 h+=bannerHtml(P);
 h+='</div><div class="c3">';
 h+=sharedBlock(P,sq,true);
 h+='<a class="lnk" href="#/rules">'+ic('list-bullets')+esc(t('rules.link'))+'</a>';
 if(st.kind==='kids')h+='<a class="lnk" href="kids/index.html">'+ic('printer')+esc(t('card.kidsPoster'))+'</a>';
 h+='</div></div>';
 return h+(panelId?panelHtml():'')+nav('card');
}
function sList(){
 var P=prog(st),h=swHtml()+top(dname(st),null,subLine(st))+bmoLink();
 h+='<div class="tgls"><div class="tgl" role="group"><button data-act="view" data-v="card">'+esc(t('card.card'))+'</button><button data-act="view" data-v="list" class="on">'+esc(t('card.list'))+'</button></div></div>'+(st.kind==='kids'?kidsPills():'');
 var xl=extraLine(st);
 h+='<div class="prog"><i style="width:'+(P.total?Math.round(100*P.md/P.total):0)+'%"></i></div><div class="cnt">'+esc(t('list.count',{done:P.md,total:P.total})+(xl?', '+xl:''))+'</div>';
 function row(id){
  var x=tk(id),b=st.books[id],bs=bookStatus(id),open=!!openRows[id];
  var hd='<button class="it'+(bs==='done'?' d':bs==='want'?' w':bs==='reading'?' r':'')+'" data-act="expand" data-id="'+id+'" aria-expanded="'+open+'" aria-label="'+esc(open?t('notes.hide'):t('notes.show'))+'"><span class="ic">'+ic(x.icon)+'</span><span class="t"><span class="sh">'+esc(x.short)+'</span>'+esc(x.name)+(b?'<small>'+esc(b.title)+', '+esc(b.author||t('add.unknownAuthor'))+'</small>'+(bs==='done'?'<small>'+stars(b.stars||0)+' '+esc(fmtDate(b.date))+'</small>':'<small>'+(bs==='reading'&&b.since?esc(t('bk.since',{date:fmtDM(b.since)}))+' ':'')+chipHtml(bs)+'</small>'):'<small><em>'+esc(t('list.notRead'))+'</em></small>')+'</span>'+(b?thumb(b):'<span class="phd">'+icb('plus')+'</span>')+icb(open?'caret-up':'caret-down','chev')+'</button>';
  return '<div class="itw'+(open?' open':'')+'">'+hd+(open?'<div class="tips">'+tipsHtml(x)+'<a class="cta dark sm2" href="#/'+(b?'task/':'add/')+id+'">'+esc(b?t('notes.changeBook'):t('notes.addBook'))+'</a></div>':'')+'</div>';
 }
 h+='<div class="lgrid wide">';
 st.main.filter(tk).forEach(function(id){h+=row(id)});
 h+='</div>';
 var advDone=st.adv.filter(function(id){return tk(id)&&st.books[id]});
 if(advDone.length){h+='<div class="grp">'+esc(t('list.advancedHeading'))+'</div>';advDone.forEach(function(id){h+=row(id)})}
 var sq2=prog(st).L.cells.some(function(c){return c.type==='free'});
 h+=sharedBlock(P,sq2);
 h+='<a class="lnk" href="#/rules">'+ic('list-bullets')+esc(t('rules.link'))+'</a>';
 return h+nav('list');
}
function sTask(id){
 var x=tk(id);if(!x||!st)return sCard();
 var tp=tipsHtml(x,true);
 var b=st.books[id],sqn=-1,h;prog(st).L.cells.forEach(function(c,i){if(sqn<0&&c.id===id&&c.type==='task')sqn=i});h=top(sqn>=0?t('task.title',{n:sqn+1}):t('task.advancedLabel'),'#/'+(st.view==='list'?'list':'card'));
 var kd=st.kind==='kids';
 h+='<div class="td'+(kd?' kidtd':'')+'"><div class="tdc wide"><div class="tdl">'+(kd||x.short.toLowerCase()===x.name.toLowerCase()?'':'<div class="sh">'+esc(x.short)+'</div>')+'<h2>'+(kd?icc(x.icon,x.color):'')+esc(x.name)+'</h2>'+pickHtml(x)+tp.l+(sqn<0?'<p class="tnote">'+esc(t('task.covers'))+'</p>':'')+'</div><div class="tdr">'+tp.r+'</div></div></div>';
 if(b){var bs=bookStatus(id);h+='<div class="ol">'+esc(t('wtr.choices'))+'</div><div class="mine'+(b.pr?' mpz':bs==='reading'?' mr':bs==='want'?' mw':'')+'">'+thumb(b).replace('class="cv"','style="width:48px;height:72px;border-radius:3px;object-fit:cover"')+'<div><span class="ml'+(b.pr?' pz':'')+'">'+esc(t(b.pr?'prize.pending':'wtr.main'))+'</span><b>'+esc(b.title)+'</b><span>'+esc(b.author||t('add.unknownAuthor'))+'</span><span>'+(bs==='done'?stars(b.stars||0)+' '+esc(fmtDate(b.date)):(bs==='reading'&&b.since?esc(t('bk.since',{date:fmtDM(b.since)}))+' ':'')+chipHtml(bs))+'</span></div></div>';
  h+=nextBtn(id,bs,'cta')+'<a class="cta dark" href="#/add/'+id+'">'+esc(t('task.change'))+'</a><button class="cta ghost" data-act="rmbook" data-id="'+id+'">'+esc(t('task.remove'))+'</button>'+moreHtml(id,bs);
 }else{
  h+='<a class="cta" href="#/add/'+id+'">'+esc(t('task.add'))+'</a>';
 }
 return h;
}
function sAdd(id){
 var x=tk(id);if(!x||!st)return sCard();
 if(!addS||addS.id!==id)addS={id:id,q:'',results:null,loading:false,err:false,chosen:null,stars:0,date:today(),prior:bookStatus(id)==='want'||bookStatus(id)==='reading'?bookStatus(id):null};
 var a=addS,h=top(t('add.title'),'#/task/'+id,t('add.forTask',{task:x.name}));
 if(a.chosen){
  var c=a.chosen;
  h+='<div class="mine">'+(c.cover?'<img alt="" src="'+coverUrl(c.cover,'M')+'" onerror="this.remove()">':'<div style="width:48px;height:72px;background:#f3dcd6;border-radius:3px"></div>')+'<div><b>'+esc(c.title)+'</b><span>'+esc(c.author||t('add.unknownAuthor'))+'</span></div></div>';
  if(!c.author&&!c.cover)h+='<label class="lab" for="aa">'+esc(t('add.authorPlaceholder'))+'</label><input class="in" id="aa" value="'+esc(c.author)+'">';
  h+='<div class="lab">'+esc(t('add.stars'))+'</div><div class="rate">';
  for(var i=1;i<=5;i++)h+='<button data-act="star" data-v="'+i+'" class="'+(i<=a.stars?'on':'')+'" aria-label="'+esc(t('add.starLabel',{n:i}))+'">'+ic('star')+'</button>';
  h+='</div><label class="lab" for="ad">'+esc(t('add.date'))+'</label><input class="in" id="ad" type="date" value="'+esc(a.date)+'" max="'+esc(today())+'">';
  h+=bothHtml(id);h+='<button class="cta" data-act="savebook">'+esc(t('add.save'))+'</button>';
  return h;
 }
 h+='<div class="field"><input id="aq" type="search" enterkeyhint="search" placeholder="'+esc(t('add.placeholder'))+'" value="'+esc(a.q)+'" aria-label="'+esc(t('add.placeholder'))+'"><button data-act="dosearch">'+esc(t('add.search'))+'</button></div>';
 if(a.loading)h+='<p class="msg">'+esc(t('add.searching'))+'</p>';
 if(a.results){
  a.results.forEach(function(r,i){h+='<button class="hit" data-act="pick" data-i="'+i+'">'+(r.cover?'<img alt="" loading="lazy" data-t="'+esc(r.title)+'" src="'+coverUrl(r.cover,'M')+'" onerror="wmNoCover(this)">':'<span class="nc tt"><span>'+esc(r.title)+'</span></span>')+'<span><b>'+esc(r.title)+'</b><span>'+esc(r.author||t('add.unknownAuthor'))+(r.year?', '+r.year:'')+'</span></span></button>'});
  if(!a.results.length)h+='<p class="msg">'+esc(t('add.noResults'))+'</p>';
 }
 if(a.err)h+='<p class="msg">'+esc(t('add.offline'))+'</p>';
 if(a.q.trim()&&(a.err||(a.results&&!a.results.length)||a.results))h+='<button class="sm" data-act="usetyped">'+esc(t('add.useTyped'))+'</button>';
 h+='<div class="credit">'+esc(t('add.poweredBy'))+'</div>';
 return h;
}
function sProgress(){
 var P=prog(st),h=swHtml()+top(t('progress.title'));
 h+='<div class="lv">'+['bingo','blackout'].concat(P.advTotal?['mirage']:[]).map(function(k){var on=k==='bingo'?P.bingo:k==='blackout'?P.blackout:P.mirage;return '<span class="'+(on?'on':'')+'"><b>'+esc(t('progress.levels.'+k))+'</b><small>'+esc(t('progress.hint.'+k))+'</small></span>'}).join('')+'</div>';
 var rp=P.total?100*P.md/P.total:0,gp=P.total?100*P.covered/P.total:0;
 h+='<div class="ex"><div class="labl">'+esc(t('progress.mainLabel',{n:P.total}))+'<small>'+esc(t('progress.mainCount',{done:P.md,total:P.total})+(extraLine(st)?', '+extraLine(st):''))+'</small></div><div class="bar"><i style="width:'+rp+'%;background:#b3261e"></i>'+(P.ad?'<i class="gold" style="width:'+gp+'%"></i>':'')+'</div>';
 if(P.ad)h+='<div class="thin"><i style="width:'+(100*P.ad/P.advTotal)+'%"></i></div><div class="thinl">'+esc(t('progress.advCount',{done:P.ad,total:P.advTotal}))+'</div>';
 h+='</div>';
 function line(ok,msg){return '<div class="stat'+(ok?'':' todo')+'">'+ic(ok?'check-circle':'circle')+'<span>'+esc(msg)+'</span></div>'}
 h+=line(P.bingo,P.bingo?t('progress.bingoDone'):t('progress.bingoTodo'));
 h+=line(P.blackout,P.blackout?t('progress.blackoutDone'):t('progress.blackoutTodo',{n:P.total-P.eff}));
 if(P.advTotal)h+=line(P.mirage,P.mirage?t('progress.mirageDone'):t('progress.mirageTodo'));
 if(P.level!=='none')h+='<a class="cta dark" href="#/finish">'+esc(t('progress.certificate'))+'</a>';
 h+='<a class="cta ghost" href="#/share">'+esc(t('progress.share'))+'</a>';
 return h+nav('progress');
}
function finishTexts(P){
 var lv=P.level;return {title:t('finish.'+lv+'Title'),line:t('finish.'+lv+'Line',{date:fmtDate(lastDate()),n:words(P.total)})};
}
function lastDate(){var d=today();var ds=doneIds(st).map(function(k){return st.books[k].date}).filter(Boolean).sort();return ds.length?ds[ds.length-1]:d}
function sFinish(){
 var P=prog(st);if(P.level==='none')return sCard();
 var ft=finishTexts(P),mini='';
 doneIds(st).forEach(function(k){var b=st.books[k];mini+='<i style="'+(b.cover?'background-image:url('+coverUrl(b.cover,'M')+')':'')+'"></i>'});
 var icn={bingo:'star',blackout:'medal',mirage:'crown-simple',riku:'medal'}[P.level];
 return '<div class="fin"><div class="medal">'+ic(icn)+'</div><h3>'+esc(ft.title)+'</h3><p>'+esc(ft.line)+'</p>'+(cardStatic=true,(function(){var r=frameHtml(cardBlock(st,P,false),frameKind());cardStatic=false;return r})())+'<a class="fbt" style="background:#b3261e" href="#/share">'+esc(t('finish.share'))+'</a><a class="fbt" style="background:#ffffff1a" href="#/certificate">'+esc(t('finish.certificate'))+'</a><a class="fbt" style="background:#ffffff1a;color:#e9c46a" href="#/card">'+esc(t('app.tabs.card'))+'</a></div>'+nav('progress');
}
function certData(P){
 var lv=P.level,n=certName.trim()||t('cert.namePlaceholder');
 if(lv==='mirage')return {cls:'mirage',head:t('cert.mirageHeading'),line:t('cert.mirageLine',{name:n}),seal:t('cert.seal.mirage'),n:n};
 if(lv==='riku')return {cls:'riku',head:t('cert.rikuHeading'),line:t('cert.rikuLine',{name:n,n:words(P.total)}),seal:'',n:n};
 if(lv==='blackout')return {cls:'',head:t('cert.heading'),line:t('cert.blackoutLine',{name:n,n:words(P.total)}),seal:t('cert.seal.blackout'),n:n};
 return {cls:'',head:t('cert.heading'),line:t('cert.bingoLine',{name:n}),seal:t('cert.seal.bingo'),n:n};
}
function certHtml(P){
 var c=certData(P),cv='';
 if(c.cls==='riku')cv=cardBlock(st,P,true);
 return '<div class="cert '+c.cls+'" id="certbox"><div class="in2"><div class="k">'+esc(t('cert.kicker')).toUpperCase()+'</div><h2>'+esc(c.head)+'</h2>'+(c.cls==='riku'?'':'<p>'+esc(t('cert.record'))+'</p>')+'<div class="nm" id="certnm">'+esc(c.n)+'</div><p id="certline">'+esc(c.line)+'</p>'+(cv?'<div class="cvs">'+cv+'</div>':'')+(c.seal?'<div class="seal">'+esc(c.seal)+'</div>':'')+'<div class="sig"><span><b>'+esc(t('app.signature'))+'</b>'+esc(c.cls==='riku'?t('cert.rikuSigned'):t('app.host'))+'</span><span><b>'+esc(fmtDate(lastDate()))+'</b>'+esc(t('cert.dateLabel'))+'</span></div></div></div>';
}
function sCert(){
 var P=prog(st);if(P.level==='none')return sCard();
 if(st.kind==='kids'){location.replace('kids/index.html#certificate');return ''}
 return '<div class="noprint">'+top(t('cert.title'),'#/finish')+'<label class="lab" for="cn">'+esc(t('cert.nameLabel'))+'</label><input class="in" id="cn" value="'+esc(certName)+'" placeholder="'+esc(t('cert.yourName'))+'" autocomplete="off"></div><div class="certwrap">'+frameHtml(certHtml(P),frameKind())+'</div><div class="noprint"><button class="cta" data-act="certdl">'+esc(t('cert.download'))+'</button><button class="cta ghost" data-act="certprint">'+esc(t('cert.print'))+'</button></div>';
}

/* frame A: double rule, gold corner diamonds, serif title band. Mirage gets the maroon version. */
var frameName='';
function framedAs(name,fn){frameName=name;try{return fn()}finally{frameName=''}}
function frameKind(){return st&&isMirageList(st)?'maroon':'red'}
function frameTitle(){var n=frameName||dname(st);return {name:n,year:/2027/.test(n)?'':COPY.frame.year}}
function flecks(){
 var r=[],seed=11,i;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(i=0;i<84;i++)r.push({h:rnd()<.5,cx:rnd()<.5?0:1,cy:rnd()<.5?0:1,d:Math.pow(rnd(),2)*.42,dp:rnd(),r:.7+rnd()*1.1,a:.4+rnd()*.5});
 return r;
}
function frameHtml(inner,kind){
 var tt=frameTitle(),fl='';
 if(kind==='maroon')fl=flecks().map(function(f){
  var d=Math.round(f.r*2.2*10)/10,col='rgba(233,196,106,'+f.a.toFixed(2)+')',off=Math.round(f.dp*24)+'px',pc=(f.d*100).toFixed(1)+'%',x,y;
  if(f.h){x=(f.cx?'right ':'left ')+pc;y=(f.cy?'bottom ':'top ')+off}else{y=(f.cy?'bottom ':'top ')+pc;x=(f.cx?'right ':'left ')+off}
  return 'radial-gradient(circle,'+col+' 0,'+col+' 55%,transparent 62%) '+x+' '+y+'/'+d+'px '+d+'px no-repeat';
 }).join(',');
 var orn='<i class="fo tl"></i><i class="fo tr"></i><i class="fo bl"></i><i class="fo br"></i>';
 return '<div class="frm '+kind+'"'+(fl?' style="background:'+fl+',linear-gradient(135deg,#6b1a26,#5a1420)"':'')+'><div class="frc"><div class="fri">'+orn+'<div class="frt"><i></i><div><b>'+esc(tt.name)+'</b>'+(tt.year?'<small>'+esc(tt.year)+'</small>':'')+'</div><i></i></div>'+inner+'</div></div></div>';
}
function drawFrame(ctx,W,H,kind,labelOverride){
 var tt=frameTitle(),mar=kind==='maroon'?Math.round(W*.055):0,gold='#c9a24a',tc=kind==='maroon'?'#7a1a28':'#b3261e',rc=kind==='maroon'?gold:'#b3261e',inn=mar+(kind==='maroon'?30:56),i;
 if(kind==='maroon'){
  var g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#6b1a26');g.addColorStop(1,'#5a1420');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  flecks().forEach(function(f){
   var x,y;
   if(f.h){x=f.cx?W-f.d*W:f.d*W;y=f.cy?H-f.dp*mar:f.dp*mar}else{y=f.cy?H-f.d*H:f.d*H;x=f.cx?W-f.dp*mar:f.dp*mar}
   ctx.fillStyle='rgba(233,196,106,'+f.a+')';ctx.beginPath();ctx.arc(x,y,f.r*W/540,0,7);ctx.fill();
  });
  ctx.fillStyle='#fbf6ea';ctx.fillRect(mar,mar,W-2*mar,H-2*mar);
 }else{ctx.fillStyle='#fbf8f2';ctx.fillRect(0,0,W,H)}
 ctx.strokeStyle=rc;ctx.lineWidth=Math.max(4,W*.0045);ctx.strokeRect(inn,inn,W-2*inn,H-2*inn);
 ctx.lineWidth=Math.max(1.5,W*.0016);ctx.strokeRect(inn+W*.014,inn+W*.014,W-2*inn-W*.028,H-2*inn-W*.028);
 var ds=W*.02;
 [[inn,inn],[W-inn,inn],[inn,H-inn],[W-inn,H-inn]].forEach(function(p){
  ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(Math.PI/4);ctx.fillStyle=kind==='maroon'?'#fbf6ea':'#fbf8f2';ctx.fillRect(-ds*1.15,-ds*1.15,ds*2.3,ds*2.3);ctx.fillStyle='#e9c46a';ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.fillRect(-ds,-ds,ds*2,ds*2);ctx.strokeRect(-ds,-ds,ds*2,ds*2);ctx.fillStyle=kind==='maroon'?'#7a1a28':'#b3261e';ctx.beginPath();ctx.arc(0,0,ds*.32,0,7);ctx.fill();ctx.restore();
 });
 var inner=inn+W*.014,fs=Math.round(W*.062),maxW=W-2*inner-W*.2;
 ctx.textAlign='center';ctx.textBaseline='alphabetic';
 do{ctx.font='600 '+fs+'px Newsreader,serif';fs-=2}while(ctx.measureText(tt.name).width>maxW&&fs>20);
 var by=inner+W*.115,tw=ctx.measureText(tt.name).width;
 ctx.fillStyle=tc;ctx.fillText(tt.name,W/2,by);
 ctx.strokeStyle=gold;ctx.lineWidth=2;[[inner+W*.05,W/2-tw/2-W*.03],[W/2+tw/2+W*.03,W-inner-W*.05]].forEach(function(l){ctx.beginPath();ctx.moveTo(l[0],by-fs*.3);ctx.lineTo(l[1],by-fs*.3);ctx.stroke()});
 var bottomTitle=by;
 if(tt.year){ctx.fillStyle='#8a6d1f';ctx.font='800 '+Math.round(W*.022)+'px Inter,sans-serif';ctx.fillText(tt.year.split('').join(' '),W/2,by+W*.055);bottomTitle=by+W*.055}
 return {top:bottomTitle+W*.045,bottom:H-inner-W*.014-W*.03,left:inner+W*.014+W*.03,right:W-inner-W*.014-W*.03};
}
function sPrint(){
 var P=prog(st),h='<div class="noprint">'+top(t('print.title'),'#/card')+'</div><div class="pr">';
 var inn=cardBlock(st,P,false);
 inn+='<div class="pr-name">'+esc(t('print.nameLine'))+'</div><ul class="pr-list">';
 st.main.filter(tk).forEach(function(id){var b=bookStatus(id)==='done'?st.books[id]:null;inn+='<li class="'+(b?'d':'')+'"><b></b><span>'+esc(tk(id).name)+(b?': '+esc(b.title):'')+'</span></li>'});
 inn+='</ul><div class="pr-foot">'+esc(t('print.footer'))+'</div>';
 h+=frameHtml(inn,frameKind())+'</div><div class="noprint"><button class="cta" data-act="doprint">'+esc(t('print.button'))+'</button></div>';
 return h;
}
/* where this challenge came from, for the share join line: {o:owner, l:link, n:the name it was created with} */
function joinOrigin(s){
 if(!s)return null;
 if(s.jf&&s.jf.o)return s.jf;
 if(s.lib&&s.jn)return {o:s.jn,l:location.origin+location.pathname+'#/library-challenges/'+s.lib,n:s.name};
 return null;
}
/* the book the reader chose to start with: a marker on the task, the book itself is that task's main pick */
function firstUpOf(s){
 var id=s&&s.firstUp,b=id&&s.books&&s.books[id];
 return b&&b.title&&tk(id)&&bookStatus(id,s)!=='done'?{id:id,b:b}:null;
}
function sShareOld(){
 var link=buildLink(st,true);
 var nm=shareName==null?st.owner:shareName;
 return top(t('share.title'),'#/card')+'<div class="pv"><canvas id="sc" width="1080" height="1920"></canvas></div>'+(young()?'':'<label class="lab" for="so">'+esc(t('join.ownerPrompt'))+'</label><input class="in" id="so" maxlength="24" value="'+esc(nm)+'" placeholder="'+esc(t('join.ownerPlaceholder'))+'" autocomplete="given-name">')+'<div class="lab">'+esc(t('share.linkLabel'))+'</div><div class="linkbox" id="lk">'+esc(link)+'</div><button class="cta" data-act="doshare">'+esc(t('share.button'))+'</button><button class="cta dark" data-act="dodl">'+esc(t('share.download'))+'</button><button class="cta ghost" data-act="copylink">'+esc(t('share.copyLink'))+'</button><button class="cta ghost" data-act="copygr">'+esc(t('share.grButton'))+'</button><a class="cta ghost" target="_blank" rel="noopener" href="'+esc(t('links.group'))+'">'+esc(t('share.openGroup'))+'</a>'+shareLinks()+nav('progress');
}

function rkStatus(id){
 var p=RP[id];if(!p)return {k:'choose'};
 if(p.done){var d=typeof p.done==='object'?p.done:{},b=RB[p.gr]||{};return {k:'done',date:d.date||p.date||(typeof p.done==='string'?p.done:''),rating:d.rating||p.rating||b.rating||0,review:d.review||p.review||b.review||''}}
 return p.status==='chosen'?{k:'chosen'}:{k:'reading'};
}
function sRiku(){
 var main=(CH.riku.main||[]).filter(tk),n=main.length,fin=0,rd=0,op=0,cells='',rows='';
 main.forEach(function(id){
  var x=tk(id),p=RP[id],S=rkStatus(id);
  if(S.k==='done')fin++;else if(S.k==='reading'||S.k==='chosen')rd++;else op++;
  var link=((RPOLL[id]||[]).length)?'#/vote/'+id:'#/vote/sg/'+id;
  var st2=S.k==='done'?'<span class="stt fin">'+esc(t('rk.finished',{date:S.date?fmtDate(S.date):''}).replace(/\s+$/,''))+'</span>'+(S.rating?'<span class="rg"><span class="sx">★</span>'+esc(t('notes.rikuGave',{n:S.rating}))+'</span>':'')+(S.review?'<a class="rv" target="_blank" rel="noopener" href="'+esc(S.review)+'">'+esc(t('rk.review'))+'</a>':''):S.k==='reading'?'<span class="stt rd">'+esc(t('rk.reading'))+'</span>':S.k==='chosen'?'<span class="stt">'+esc(t('rk.chosen'))+'</span>':'<span class="stt">'+esc(t('rk.choosing'))+'</span><a class="rv" href="'+link+'">'+esc(t('rk.help'))+'</a>';
  rows+='<div class="rk"><div class="rkh"><em>'+ic(x.icon)+'</em><b>'+esc(x.name)+'</b></div>'+(p?'<div class="rkb"'+pickAttr(p,id)+'><img alt="" src="'+rpImg(p)+'" onerror="this.style.visibility=\'hidden\'"><div><b>'+esc(p.title)+'</b><span>'+esc(p.author)+'</span>'+st2+rkOthers(p)+'</div></div><div class="rwrw"><button class="rwr" data-act="rwr" data-id="'+id+'">'+ic('users-three')+esc(t('wtr.readWith',{owner:rwOwner()}))+'</button></div>':'<div class="rkb none"><div>'+st2+'</div></div>')+'</div>';
 });
 var h=top(t('names.riku'),'#/',null,true)+'<a class="lnk rkmk" href="#/make" data-act="newdraft">'+ic('sliders-horizontal')+esc(t('join.otherMake'))+'</a><div class="rkpage wide"><div class="rkL"><div class="rmini">'+rikuTiles('mini')+'</div><p class="rkp">'+esc(fin?t('rk.progressSome',{picked:fin+rd,total:n,done:fin}):t('rk.progressNone',{picked:fin+rd,total:n}))+'</p><div class="rkact">';
 if(openPolls().length)h+='<a class="rkhelp" href="#/vote">'+ic('hand-pointing')+esc(t('vote.help'))+'</a>';
 h+='<button class="rkjoin" data-act="joinfriend">'+esc(t('join.useRiku'))+'</button><button class="rkcopy" data-act="copyfriend">'+esc(t('join.copy'))+'</button><button class="rkown" data-act="buildown">'+esc(t('wtr.buildOwn'))+'</button></div></div>';
 h+='<div class="rkR"><div class="rkl">'+rows+'</div>';
 h+='<div class="rkf"><h3>'+esc(t('rk.followTitle'))+'</h3><p>'+esc(t('rk.followLine'))+'</p><div class="fe"><input class="in" id="fe" type="email" autocomplete="email" maxlength="120" placeholder="'+esc(t('rk.emailPlaceholder'))+'" aria-label="'+esc(t('rk.emailPlaceholder'))+'"><button class="cta sm2" data-act="subscribe">'+esc(t('rk.subscribe'))+'</button></div><p class="fm" id="fm" role="status"></p><div class="fl"><a target="_blank" rel="noopener" href="'+esc(t('links.instagram'))+'">'+ic('instagram-logo')+esc(t('rk.instagram'))+'</a>'+(t('links.group')?'<a target="_blank" rel="noopener" href="'+esc(t('links.group'))+'">'+ic('books')+esc(t('rk.group'))+'</a>':'')+'</div></div>';
 h+='<div class="h3s">'+esc(t('join.otherTitle'))+'</div><div class="sidec"><a class="sc" href="#/start/mirage">'+ic('star')+'<b>'+esc(t('join.otherMirage'))+'</b><span>'+esc(t('join.otherMirageLine'))+'</span></a><a class="sc" href="#/make" data-act="newdraft">'+ic('sliders-horizontal')+'<b>'+esc(t('join.otherMake'))+'</b><span>'+esc(t('join.otherMakeLine'))+'</span></a></div>'+libPillHtml()+'</div></div>';
 return h;
}
function doSubscribe(){
 var el=document.getElementById('fe'),m=document.getElementById('fm'),v=(el&&el.value||'').trim();
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){m.textContent=t('rk.subscribeBad');return}
 if(!fb()){m.textContent=t('rk.subscribeOff');return}
 wmFB.subscribe(v,'riku').then(function(){m.textContent=t('rk.subscribed');el.value=''}).catch(function(){m.textContent=t('rk.subscribeFail')});
}
function wallEntry(){var nm=localStorage.getItem('wm-wall-name')||(st&&st.owner)||'';var P=prog(st);return {name:nm,kind:(st.kind||'custom').slice(0,12),done:P.md,total:P.total}}
function wallPush(){if(!st||!fb())return Promise.resolve();var e=wallEntry();if(!e.name)return Promise.resolve();return wmFB.wallPublish(e).then(function(){wallList=null}).catch(function(){})}
function loadWall(){if(wallList!==null||wallBusy||!fb())return;wallBusy=true;wmFB.wallList().then(function(l){wallList=l;wallBusy=false;if(/^#\/wall/.test(location.hash))render()}).catch(function(){wallList=[];wallBusy=false;if(/^#\/wall/.test(location.hash))render()})}
function sWall(){
 var h=top(t('wall.title'),'#/');
 if(!fb())return h+'<p class="msg">'+esc(t('si.off'))+'</p>';
 loadWall();
 var l=wallList,mine=localStorage.getItem('wm-wall')==='1';
 h+='<div class="wl">';
 if(l===null)return h+'<p class="msg">'+esc(t('wall.loading'))+'</p></div>';
 h+='<p class="wc">'+esc(t('wall.count',{n:l.length}))+'</p>';
 if(st){var nm=localStorage.getItem('wm-wall-name')||st.owner||'';
  h+='<label class="lab" for="wn">'+esc(t('wall.nameLabel'))+'</label><input class="in" id="wn" maxlength="24" value="'+esc(nm)+'" autocomplete="given-name"><button class="cta" data-act="wallgo">'+esc(t(mine?'wall.update':'wall.add'))+'</button>'+(mine?'<button class="cta ghost" data-act="wallout">'+esc(t('wall.remove'))+'</button>':'');
 }else h+='<a class="cta" href="#/sizes">'+esc(t('wall.startFirst'))+'</a>';
 if(!l.length)h+='<p class="msg">'+esc(t('wall.empty'))+'</p>';
 l.forEach(function(e){var pc=e.total?Math.round(100*e.done/e.total):0;h+='<div class="we'+(e.mine?' me':'')+'"><div><b>'+esc(e.name)+'</b><span>'+esc(COPY.names[e.kind]||t('names.custom'))+'</span></div><div class="wp"><i style="width:'+pc+'%"></i></div><em>'+esc(t('wall.entry',{done:e.done,total:e.total}))+'</em></div>'});
 return h+'</div>';
}
function wallGo(){var el=document.getElementById('wn'),v=(el&&el.value||'').trim().slice(0,24);if(!v||!st)return;localStorage.setItem('wm-wall-name',v);localStorage.setItem('wm-wall','1');wallPush().then(function(){wallList=null;render();toast(t('wall.added'))})}
function wallOut(){wmFB.wallRemove().then(function(){localStorage.removeItem('wm-wall');wallList=null;render()}).catch(function(){})}
function sSignin(arg){
 var h=top(st?t('si.title'):t('si.restoreBtn'),st?'#/card':'#/');
 if(!fb())return h+'<p class="msg">'+esc(t('si.off'))+'</p>';
 var code=wmFB.code,em=wmFB.isEmail()?wmFB.email():'';
 if(em&&remoteHas===null&&!window._rt){window._rt=1;wmFB.load().then(function(x){remoteHas=x||false;render()})}
 if(arg)siTool=true;
 h+='<div class="si">';
 if(siMsg)h+='<p class="simsg" role="status">'+esc(siMsg)+'</p>';
 h+='<section><h3>'+esc(t(em?'si.emailHeadOn':st?'si.emailHead':'si.emailHeadNew'))+'</h3>';
 if(em)h+='<p>'+esc(t('si.signedIn',{email:em}))+'</p><button class="slink sio" data-act="signout">'+esc(t('si.signOut'))+'</button>';
 else if(wmFB.emailPending)h+='<p>'+esc(t('si.emailNeed'))+'</p><input class="in" id="se" type="email" autocomplete="email" maxlength="120" placeholder="'+esc(t('si.emailPh'))+'"><button class="cta" data-act="finishlink">'+esc(t('si.emailFinish'))+'</button>';
 else h+='<p>'+esc(t(st?'si.emailLine':'si.emailLineNew'))+'</p><input class="in" id="se" type="email" autocomplete="email" maxlength="120" placeholder="'+esc(t('si.emailPh'))+'" aria-label="'+esc(t('si.emailPh'))+'"><button class="cta dark" data-act="sendlink">'+esc(t('si.emailSend'))+'</button>';
 h+='</section><div class="siq">';
 h+='<button class="cta ghost sm" data-act="sitool" aria-expanded="'+(siTool?'true':'false')+'">'+esc(t('si.codeBtn'))+'</button>';
 if(remoteHas)h+='<button class="cta ghost sm" data-act="useremote">'+esc(t('si.useRemote'))+'</button><small>'+esc(t('si.remoteLine'))+'</small>';
 if(st)h+='<button class="cta ghost sm" data-act="savenow">'+esc(t('si.saveNow'))+'</button><small>'+esc(t('si.saveLine'))+'</small>';
 h+='</div>';
 if(siTool){
  h+='<section><h3>'+esc(t('si.codeBtn'))+'</h3><p>'+esc(t('si.codeLine'))+'</p>';
  if(code){
   var link=location.origin+location.pathname+'#/signin/'+code,body=t('si.mailBody',{code:code,link:link});
   h+='<div class="codebox" id="cb">'+esc(code)+'</div><div class="two"><button class="cta ghost" data-act="copycode">'+ic('copy')+esc(t('si.copyCode'))+'</button><a class="cta dark" href="mailto:?subject='+encodeURIComponent(t('si.mailSubject'))+'&body='+encodeURIComponent(body)+'">'+ic('envelope-simple')+esc(t('si.sendSelf'))+'</a></div>';
  }else h+='<button class="cta" data-act="getcode"'+(siBusy?' disabled':'')+'>'+esc(t('si.getCode'))+'</button>';
  h+='<label class="lab" for="sr">'+esc(t('si.restoreLabel'))+'</label><input class="in" id="sr" maxlength="12" autocapitalize="characters" autocomplete="off" value="'+esc((arg||'').toUpperCase())+'" placeholder="'+esc(t('si.restorePh'))+'"><button class="cta dark" data-act="restore">'+esc(t('si.restoreBtn'))+'</button></section>';
 }
 return h+'</div>';
}
function startSync(){localStorage.setItem('wm-sync','1');if(st)wmFB.save(JSON.stringify(st)).catch(function(){})}
function doGetCode(){siBusy=true;siMsg='';render();wmFB.makeCode(st?JSON.stringify(st):'').then(function(){siBusy=false;startSync();render()}).catch(function(){siBusy=false;siMsg=t('si.fail');render()})}
function doRestore(){
 var v=(document.getElementById('sr').value||'').trim();
 wmFB.restore(v).then(function(js){
  if(!js){siMsg=t('si.restoreBad');render();return}
  var o;try{o=JSON.parse(js)}catch(e){o=null}
  if(!o||o.v!==1){siMsg=t('si.restoreBad');render();return}
  confirmRestore(function(){st=o;save();draft=null;siMsg='';localStorage.setItem('wm-sync','1');flashMsg=t('si.restored');location.hash='#/card'});
 }).catch(function(){siMsg=t('si.fail');render()});
}
function doSendLink(){
 var v=(document.getElementById('se').value||'').trim();
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){siMsg=t('si.emailBad');render();return}
 wmFB.sendEmailLink(v).then(function(){siMsg=t('si.emailSent',{email:v});render()}).catch(function(){siMsg=t('si.emailFail');render()});
}
function doFinishLink(){
 var v=(document.getElementById('se').value||'').trim();
 wmFB.finishEmail(v).then(function(ok){siMsg=ok?'':t('si.emailFail');if(ok){localStorage.setItem('wm-sync','1');wmFB.load().then(function(x){remoteHas=x;render()})}else render()});
}
function doSaveNow(){localStorage.setItem('wm-sync','1');wmFB.anon().then(function(){return wmFB.save(JSON.stringify(st))}).then(function(){siMsg=t('si.saved');render()}).catch(function(){siMsg=t('si.fail');render()})}
function useRemote(){var o;try{o=JSON.parse(remoteHas)}catch(e){return}if(!o||o.v!==1)return;confirmRestore(function(){st=o;save();flashMsg=t('si.restored');location.hash='#/card'})}
function confirmRestore(cb){
 if(!st){cb();return}
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true"><h4>'+esc(t('si.replaceTitle'))+'</h4><p>'+esc(t('si.replaceLine'))+'</p><button class="pb r" id="cy">'+esc(t('si.replaceYes'))+'</button><button class="pb g" id="cn2">'+esc(t('join.alreadyCancel'))+'</button></div>';
 document.body.appendChild(e);
 e.querySelector('#cy').onclick=function(){e.remove();cb()};
 e.querySelector('#cn2').onclick=function(){e.remove()};
}
function friendHtml(p){
 if(p.w&&typeof p.w==='object')Object.keys(p.w).forEach(function(id){var a=p.w[id];if(/^own-[a-z0-9]+$/.test(id)&&Array.isArray(a)&&a[0])OWNX[id]={name:String(a[0]).slice(0,60),icon:/^[a-z-]{2,30}$/.test(a[1])?a[1]:'pencil-simple'}});
 var owner=p.o||'',ownerLabel=owner||t('names.anonOwner'),main=(p.m||[]).filter(tk),d=p.d||{},done=main.filter(function(i){return d[i]}).length;
 var title=owner?t('names.friend',{owner:owner}):(t('names.'+(CH[p.k]?p.k:'custom')));
 if(p.n&&owner===''&&!CH[p.k])title=p.n;
 if(p.k==='riku')title=t('names.riku');
 var h=top(t('app.title'));
 var fs={kind:['riku','mirage','12','6','kids'].indexOf(p.k)>=0?p.k:'custom',main:main,adv:(p.a||[]).filter(tk),books:{}};main.concat(fs.adv).forEach(function(i){if(d[i])fs.books[i]={cover:d[i][0],title:d[i][1]||''}});
 cardStatic=true;var fp=prog(fs),fgrid=framedAs(title,function(){return frameHtml(cardBlock(fs,fp,false),isMirageList(fs)?'maroon':'red')});cardStatic=false;
 h+='<div class="inv"><div class="hd"><div class="av">'+esc((owner||title).charAt(0).toUpperCase())+'</div><div><h3>'+esc(title)+'</h3><span>'+esc(t('join.summary',{total:main.length,done:done}))+'</span></div></div><div style="margin-top:8px">';
 h+=fgrid;
 h+=(p.k==='riku'&&openPolls().length?'<a class="bt2 helpb" href="#/vote">'+esc(t('vote.help'))+'</a>':'')+'<button class="bt" data-act="joinfriend">'+esc(t('join.button',{owner:owner||(p.k==='riku'?t('join.rikuOwner'):ownerLabel)}))+'</button><button class="bt2" data-act="copyfriend">'+esc(t('join.copy'))+'</button><button class="bt2" data-act="buildown">'+esc(t('wtr.buildOwn'))+'</button></div></div>';
 h+='<div class="h3s">'+esc(t('join.otherTitle'))+'</div><div class="sidec"><a class="sc" href="#/start/mirage">'+ic('star')+'<b>'+esc(t('join.otherMirage'))+'</b><span>'+esc(t('join.otherMirageLine'))+'</span></a><a class="sc" href="#/make" data-act="newdraft">'+ic('sliders-horizontal')+'<b>'+esc(t('join.otherMake'))+'</b><span>'+esc(t('join.otherMakeLine'))+'</span></a></div>';
 return h;
}

/* ---------- actions ---------- */
function persistDraft(){if(rkLib)return;try{if(draft)localStorage.setItem('wm-draft',JSON.stringify({d:draft,own:ownLib,edit:editLib}));else localStorage.removeItem('wm-draft')}catch(e){}}
function restoreDraft(){
 if(!/^#\/(library|make\/guided)/.test(location.hash))return;
 var o=rj('wm-draft');if(!o||!o.d||!Array.isArray(o.d.list))return;
 draft=o.d;ownLib=!!o.own;editLib=!!o.edit&&!!st;
 Object.keys(draft.ownx||{}).forEach(function(id){var a=draft.ownx[id];if(/^own-[a-z0-9]+$/.test(id)&&a&&a.name)OWNX[id]={name:String(a.name).slice(0,60),icon:/^[a-z-]{2,30}$/.test(a.icon)?a.icon:'pencil-simple'}});
 draft.list=draft.list.filter(tk);draft.adv=(draft.adv||[]).filter(tk);
}
function newDraft(){draft={n:null,likes:[],ways:[],stretch:null,list:[],adv:[],copyOf:null,hand:false}}
function scored(excl){
 var d=draft,pool=TASKS.filter(function(x){return !x.advanced&&!x.mergedInto&&excl.indexOf(x.id)<0});
 return pool.map(function(x){var s=Math.random()*1.5;s+=3*x.tags.likes.filter(function(l){return d.likes.indexOf(l)>=0}).length;s+=2*x.tags.ways.filter(function(l){return d.ways.indexOf(l)>=0}).length;if(d.stretch!=null)s-=Math.abs(x.tags.stretch-Number(d.stretch));return [s,x]}).sort(function(a,b){return b[0]-a[0]}).map(function(p){return p[1].id});
}
function young(){return !!st&&(st.kind==='kids'||st.kind==='teen')}
function lockedTask(id){return !!(st&&st.books&&st.books[id])}
/* Shrinking a list: a preset or generated list trims from the end, a hand-picked one asks what to remove. Tasks that have a book are always kept. */
function shrinkList(list,n,hand,cb,onCancel){
 var need=Math.min(list.length-n,list.filter(function(id){return !lockedTask(id)}).length);
 if(need<=0){cb(list.slice());return}
 if(!hand){var out=list.slice(),k=need,i;for(i=out.length-1;i>=0&&k>0;i--)if(!lockedTask(out[i])){out.splice(i,1);k--}cb(out);return}
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop drop" role="dialog" aria-modal="true" aria-label="'+esc(t('drop.title'))+'"><h4>'+esc(t('drop.title'))+'</h4><div class="dl2">'+list.map(function(id){var x=tk(id),lk=lockedTask(id);return '<label class="dr'+(lk?' lk':'')+'"><input type="checkbox" value="'+id+'"'+(lk?' disabled':'')+'><span class="bx"></span><span class="nm">'+esc(x.name)+(lk?' <em>'+esc(t('drop.has'))+'</em>':'')+'</span></label>'}).join('')+'</div><button class="pb r" id="dok" disabled></button><button class="pb g" id="dno">'+esc(t('drop.cancel'))+'</button></div>';
 document.body.appendChild(e);
 var boxes=[].slice.call(e.querySelectorAll('input')),ok=e.querySelector('#dok');
 function upd(){var c=boxes.filter(function(b){return b.checked}).length;ok.textContent=c===need?t('drop.go',{n:need}):t('drop.more',{n:need-c});ok.disabled=c!==need;boxes.forEach(function(b){if(!lockedTask(b.value))b.disabled=!b.checked&&c>=need})}
 boxes.forEach(function(b){b.onchange=upd});upd();
 ok.onclick=function(){var rm=boxes.filter(function(b){return b.checked}).map(function(b){return b.value});e.remove();cb(list.filter(function(id){return rm.indexOf(id)<0}))};
 e.querySelector('#dno').onclick=function(){e.remove();if(onCancel)onCancel()};
}
function isHand(s){return ['mirage','12','6','kids','riku'].indexOf(s.kind)<0&&s.hand!==false}
function resizeDraft(n){
 var d=draft,len=d.list.length;
 if(!len){d.n=n;generate();render();return}
 if(n===len){d.n=n;render();return}
 if(n>len){d.list=d.list.concat(scored(d.list).slice(0,n-len));d.n=n;render();return}
 shrinkList(d.list,n,d.hand,function(nl){d.list=nl;d.n=nl.length;render()},function(){render()});
}
function generate(){
 var d=draft;if(!d.n)return;d.hand=false;
 var ids=scored([]).slice(0,d.n);
 if(d.ways.indexOf('kids')>=0){
  var k=CH.kids.main.slice().sort(function(){return Math.random()-.5}).slice(0,Math.ceil(d.n/4));
  ids=ids.slice(0,d.n-k.length).concat(k);
 }
 d.list=ids;
}
function confirmReplace(cb,onCancel){
 if(!st||!Object.keys(st.books).length){cb();return}
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true"><h4>'+esc(t('join.alreadyTitle'))+'</h4><p>'+esc(t('join.alreadyLine'))+'</p><button class="pb r" id="cy">'+esc(t('join.alreadyConfirm'))+'</button><button class="pb g" id="cn2">'+esc(t('join.alreadyCancel'))+'</button></div>';
 document.body.appendChild(e);
 e.querySelector('#cy').onclick=function(){e.remove();cb()};
 e.querySelector('#cn2').onclick=function(){e.remove();if(onCancel)onCancel()};
}
function keepBooked(oldMain,oldAdv,nm,na){
 var all=nm.concat(na),missing=oldMain.concat(oldAdv).filter(function(id){return st.books[id]&&all.indexOf(id)<0}),main=nm.slice();
 missing.forEach(function(id){var j=-1,k;for(k=main.length-1;k>=0;k--){if(!st.books[main[k]]){j=k;break}}if(j>=0)main[j]=id;else main.push(id)});
 return {main:main,kept:missing};
}
function confirmConvert(cb,kept){
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true"><h4>'+esc(t('draft.convertTitle'))+'</h4><p>'+esc(t('draft.convertLine'))+'</p>'+(kept&&kept.length?'<p>'+esc(t('draft.keptLine',{books:kept.join(', ')}))+'</p>':'')+'<button class="pb r" id="cy">'+esc(t('draft.convertYes'))+'</button><button class="pb g" id="cn2">'+esc(t('draft.convertNo'))+'</button></div>';
 document.body.appendChild(e);
 e.querySelector('#cy').onclick=function(){e.remove();cb()};
 e.querySelector('#cn2').onclick=function(){e.remove()};
}
function draftBox(){
 if(!st.dr)return '';
 return '<div class="draftbox"><p>'+esc(t('draft.line'))+'</p><div class="dl"><a href="#/sizes/edit">'+ic('arrows-out-simple')+esc(t('draft.size'))+'</a><button data-act="edittasks">'+ic('list-plus')+esc(t('draft.tasks'))+'</button>'+(st.kind==='kids'?'<a href="kids/index.html">'+ic('printer')+esc(t('kids.print'))+'</a>':'')+'</div></div>';
}
function confirmDraft(){
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true"><h4>'+esc(t('draft.dialogTitle'))+'</h4><p>'+esc(t('draft.dialogLine'))+'</p><button class="pb r" id="dy">'+esc(t('draft.dialogYes'))+'</button><button class="pb g" id="dn">'+esc(t('draft.dialogNo'))+'</button></div>';
 document.body.appendChild(e);
 e.querySelector('#dy').onclick=function(){e.remove();st.dr=false;save();stat('confirmed');stat('started');toast(t('draft.inToast'));track('confirm_challenge',{kind:st.kind,tasks:st.main.length});render()};
 e.querySelector('#dn').onclick=function(){e.remove()};
}
function applyLib(){
 if(draft.n&&draft.list.length!==draft.n)return;
 if(!draft.n&&!sizeOk(draft.list.length))return;
 var same=draft.list.length===st.main.length&&draft.list.every(function(id){return st.main.indexOf(id)>=0}),da=(draft.adv||[]).filter(tk),sa=st.adv||[];
 same=same&&da.length===sa.length&&da.every(function(id){return sa.indexOf(id)>=0});
 function go(){
  if(!same){st.main=draft.list.filter(tk);st.adv=da;st.hand=true;if(st.kind!=='custom'&&st.kind!=='kids'&&st.kind!=='teen'){st.kind='custom';st.name=t('names.custom')}}
  editLib=false;draft=null;persistDraft();save();location.hash='#/card';
 }
 if(!same&&st.kind==='mirage'){confirmConvert(go);return}
 go();
}
function taskSlugs(){
 if(taskSlugs.m)return taskSlugs.m;
 var all=CH.mirage.main.concat(CH.mirage.advanced||[]),m={},seen={};
 TASKS.forEach(function(x){if(all.indexOf(x.id)<0)all.push(x.id)});
 all.forEach(function(id){var x=TMAP[id];if(!x)return;var s=x.short.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');if(seen[s])s=s+'-'+id.toLowerCase().replace(/[^a-z0-9]+/g,'-');seen[s]=id;m[s]=id});
 return taskSlugs.m=m;
}
function askTeen(){
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true" aria-label="'+esc(t('teen.switchTitle'))+'"><h4>'+esc(t('teen.switchTitle'))+'</h4><p>'+esc(t('teen.switchLine'))+'</p><button class="pb r" id="ty">'+esc(t('teen.switchYes'))+'</button><button class="pb g" id="tn">'+esc(t('teen.switchNo'))+'</button></div>';
 document.body.appendChild(e);
 e.querySelector('#ty').onclick=function(){e.remove();confirmReplace(function(){begin(mkState('teen'))})};
 e.querySelector('#tn').onclick=function(){e.remove();draft.likes.push('ya');if(draft.n==null)draft.n=draft.list.length||12;generate();render()};
}
function startRoute(arg){
 var parts=arg.split('/'),k=parts[0],back=function(){location.replace(st?'#/card':'#/')};
 if(k==='riku'){fromStart=true;joinFlow({v:1,k:'riku',o:'Riku',m:CH.riku.main,a:CH.riku.advanced||[],d:{}});return}
 if(k==='mirage'||k==='kids'||k==='teen'){fromStart=true;confirmReplace(function(){begin(mkState(k))},function(){fromStart=false;back()});return}
 if(k==='task'){
  var id=taskSlugs()[parts.slice(1).join('/')]||(tk(parts[1])?parts[1]:'');
  if(!id){location.replace('#/make');return}
  newDraft();draft.list=[id];location.replace('#/sizes');return;
 }
 location.replace('#/sizes');
}
function stat(ev){
 try{var k='wm-stat-'+ev;if(localStorage.getItem(k))return;if(!window.wmFB)return;
 window.wmFB.ready.then(function(ok){if(!ok)return;return (ev==='started'&&window.wmFB.startOnce?window.wmFB.startOnce():window.wmFB.stat(ev)).then(function(){localStorage.setItem(k,'1')})}).catch(function(){})}catch(e){}
}
var tick=null,tickAsked=false;
function ensureTick(){
 if(!tickAsked&&window.wmFB){tickAsked=true;window.wmFB.ready.then(function(ok){if(!ok)return;return window.wmFB.stats()}).then(function(d){if(d&&typeof d.started==='number'){tick=d.started;if(/^#?\/?(riku|card|list)?$/.test(location.hash))render()}}).catch(function(){})}
}
function tickerHtml(){return libPillHtml()}
function begin(s,opt){opt=opt||{};track('start_challenge',{kind:s.kind});s.dr=!opt.joined;if(opt.add&&st){normMulti();more.items[st.cid]=st;s.cid=newCid();more.order.push(s.cid)}else s.cid=(st&&st.cid)||newCid();st=s;save();addS=null;draft=null;persistDraft();if(fromStart){fromStart=false;location.replace('#/card')}else location.hash='#/card';
 if(pendAdd){var pb=pendAdd;pendAdd=null;setTimeout(function(){openAtSheet(pb)},400)}}
function suggPick(el){
 if(!st){location.hash='#/';return}
 var id=el.dataset.task,p=null;
 if(el.dataset.kind==='rb'){var g=el.dataset.gr,b=RB[g];if(b)p={title:b.title,author:b.author,isbn:b.isbn,gr:g,review:b.review,cover:b.cover}}
 else if(el.dataset.kind==='ks'){var b3=ksList(tk(id),el.dataset.sec)[Number(el.dataset.i)];if(b3)p={title:b3.title,author:b3.author,isbn:b3.isbn,coverUrl:popImg(b3),reason:el.dataset.sec==='riku'?t('kids.rikuTag'):b3.reason}}
 else if(el.dataset.kind==='ts'){var b4=((TS&&TS[id])||[])[Number(el.dataset.i)];if(b4)p={title:b4.title,author:b4.author,isbn:b4.isbn,coverUrl:popImg(b4),reason:b4.reason}}
 else{var b2=(POP[id]||[])[Number(el.dataset.i)];if(b2)p={title:b2.title,author:b2.author,isbn:b2.isbn,coverUrl:popImg(b2),reason:b2.reason}}
 if(p)useBook(id,p);
}
function addPicked(c){
 var a=addS;
 if(a.tbr){var id0=a.id;resolveBook({title:c.title,author:c.author,coverId:c.cover}).then(function(bk){var r=tbrAdd(bk);addS=null;toast(t(r==='dup'?'wtr.tbrAlready':'wtr.addedTbr'));save();fillIsbns();location.hash='#/task/'+id0;clubNudge('want',bk)});return}
 if(a.prior||a.bonus){chooseBook(c);return}
 readWithGo(a.id,{title:c.title,author:c.author,coverId:c.cover||0,replace:!a.another});
}
function chooseBook(c){
 var a=addS;
 if(!prizeOk(a.id,c)){prizeBlock(a.id,c);return}
 if(a.prior&&!a.finish){
  var old=st.books[a.id]||{},id=a.id;
  st.books[id]={title:c.title,author:c.author||'',cover:c.cover||0,stars:0,date:'',status:a.prior,since:a.prior==='reading'?(old.since||today()):''};
  if(old.more&&old.more.length)st.books[id].more=old.more.filter(function(m){return !sameBk(m,c)});
  addS=null;fillIsbns();save();location.hash='#/task/'+id;return;
 }
 a.chosen=c;render();
}
function doSave(c,dateV){
 if(addS.bonus){bonusSave(c,dateV);return}
 var prev=prog(st).level,bid=addS.id,bk={title:c.title,author:c.author,cover:c.cover,stars:addS.stars,date:dateV,status:'done'},bth=addS.both||{};
 if(c.isbn)bk.isbn=c.isbn;
 var p0=st.books[bid],ot=Object.assign({},bk),m0=p0&&Array.isArray(p0.more)?p0.more:[];
 st.books[bid]=bk;
 var pz=(p0&&p0.pr&&sameBk(p0,bk))?p0:m0.filter(function(m){return m.pr&&sameBk(m,bk)})[0];if(pz){bk.pr=pz.pr;bk.rid=pz.rid||''}
 if(p0){
  var mm=m0.filter(function(m){return !sameBk(m,bk)});
  if(!sameBk(p0,bk)&&p0.status!=='done'&&mm.filter(function(q){return q.status!=='done'}).length<MORE_MAX)mm.unshift(plain(p0));
  if(mm.length)bk.more=mm;
 }
 var oth=otherStates().filter(function(s){return (s.main.indexOf(bid)>=0||(s.adv||[]).indexOf(bid)>=0)&&bookStatus(bid,s)!=='done'&&bth[s.cid]!==false});
 oth.forEach(function(s){s.books[bid]=Object.assign({},ot)});
 addS=null;save();fillIsbns();track('add_book',{kind:st.kind});checkComplete(st);oth.forEach(checkComplete);
 if(maybeFinish(prev))location.hash='#/finish';else location.hash=st.view==='list'?'#/list':'#/card';
 clubNudge('finished',bk);
}
function dupWarn(dupId,c,dateV){
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true"><h4>'+esc(t('dup.title'))+'</h4><p>'+esc(t('dup.line',{book:c.title,task:tk(dupId).name}))+'</p><button class="pb r" id="dm">'+esc(t('dup.move'))+'</button><button class="pb g" id="do">'+esc(t('dup.other'))+'</button></div>';
 document.body.appendChild(e);
 e.querySelector('#dm').onclick=function(){e.remove();delete st.books[dupId];doSave(c,dateV)};
 e.querySelector('#do').onclick=function(){e.remove();addS.chosen=null;render()};
}
function search(){
 var a=addS;a.q=(document.getElementById('aq')||{}).value||a.q;
 if(!a.q.trim())return;
 a.loading=true;a.err=false;a.results=null;render();
 fetch('https://openlibrary.org/search.json?limit=8&fields=title,author_name,cover_i,first_publish_year&q='+encodeURIComponent(a.q.trim())).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  a.results=(j.docs||[]).map(function(d){return {title:d.title,author:(d.author_name||[])[0]||'',cover:d.cover_i||0,year:d.first_publish_year||''}});a.loading=false;render();
 }).catch(function(){a.loading=false;a.err=true;render()});
}
function maybeFinish(prev){
 var P=prog(st);
 st.seen=st.seen||{};
 if(rank(P.level)>rank(prev)||(P.level==='riku'&&prev!=='riku')){
  if(P.blackout||P.riku)stat('finished');
  if(P.level==='bingo'){return false}
  if(!st.seen[P.level]){st.seen[P.level]=1;save();return true}
 }
 return false;
}
function drawCanvasText(ctx,txt,x,y,maxW,lh){
 var words=txt.split(' '),line='',yy=y;
 words.forEach(function(w){var test=line?line+' '+w:w;if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,yy);line=w;yy+=lh}else line=test});
 ctx.fillText(line,x,yy);return yy+lh;
}
function loadImg(src){return new Promise(function(res){var i=new Image();i.crossOrigin='anonymous';i.onload=function(){res(i)};i.onerror=function(){res(null)};i.src=src})}
function qrDraw(ctx,text,x,y,size){
 var q;for(var ty=0;ty<=40;ty+=1){try{q=qrcode(ty,'L');q.addData(text);q.make();break}catch(e){q=null}}
 if(!q)return false;
 var n=q.getModuleCount(),m=Math.floor(size/(n+2)),off=Math.floor((size-m*n)/2);
 ctx.fillStyle='#fff';ctx.fillRect(x,y,size,size);ctx.fillStyle='#1d1b19';
 for(var r=0;r<n;r++)for(var c=0;c<n;c++)if(q.isDark(r,c))ctx.fillRect(x+off+c*m,y+off+r*m,m,m);
 return true;
}

/* canvas version of the same tile (share image, certificate) */
var iconCache={};
function iconChars(n){
 if(iconCache[n])return iconCache[n];
 var e=document.createElement('i');e.className='ph-duotone ph-'+n;e.style.cssText='position:absolute;left:-999px;top:0';document.body.appendChild(e);
 var un=function(v){return v&&v.length>2?v.slice(1,-1):''};
 var r=[un(getComputedStyle(e,'::before').content),un(getComputedStyle(e,'::after').content)];e.remove();return iconCache[n]=r;
}
async function tileFonts(){try{await document.fonts.load('40px "Phosphor-Duotone"','');await document.fonts.load('700 20px Inter');await document.fonts.load('600 20px Newsreader')}catch(e){}}
var SHW='duotone',iconWCache={};
var ICW={regular:['ph','Phosphor'],bold:['ph-bold','Phosphor-Bold'],fill:['ph-fill','Phosphor-Fill']};
function iconCharW(n,w){
 var k=w+n;if(iconWCache[k])return iconWCache[k];
 var e=document.createElement('i');e.className=ICW[w][0]+' ph-'+n;e.style.cssText='position:absolute;left:-999px;top:0';document.body.appendChild(e);
 var c=getComputedStyle(e,'::before').content;e.remove();return iconWCache[k]=c&&c.length>2?c.slice(1,-1):'';
}
/* draw a task icon in the current weight (share picture only; everything else stays Duotone) */
function icG(ctx,name,x,y,size){
 if(SHW==='duotone'||!ICW[SHW]){var c=iconChars(name);ctx.font=size+'px "Phosphor-Duotone"';var a=ctx.globalAlpha;ctx.globalAlpha=a*.2;ctx.fillText(c[0],x,y);ctx.globalAlpha=a;ctx.fillText(c[1],x,y);return}
 ctx.font=size+'px "'+ICW[SHW][1]+'"';ctx.fillText(iconCharW(name,SHW),x,y);
}
function ctxRR(ctx,x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)}
function fitText(ctx,txt,maxW,size,weight,fam){var sz=size;ctx.font=weight+' '+sz+'px '+fam;while(ctx.measureText(txt).width>maxW&&sz>size*.62){sz-=1;ctx.font=weight+' '+sz+'px '+fam}return txt}
/* o: {k:'open'|'free'|'adv'|'book', icon, label, adv, full, tick, line, img} */
function wrapLabel(ctx,txt,maxW,maxLines){
 var words=String(txt).split(/\s+/),lines=[],cur='';
 words.forEach(function(w){var tt=cur?cur+' '+w:w;if(ctx.measureText(tt).width<=maxW||!cur)cur=tt;else{lines.push(cur);cur=w}});
 if(cur)lines.push(cur);
 if(lines.length>maxLines){lines=lines.slice(0,maxLines);var l=lines[maxLines-1];while(l.length>1&&ctx.measureText(l+'…').width>maxW)l=l.slice(0,-1);lines[maxLines-1]=l+'…'}
 return lines;
}
function drawTile(ctx,x,y,w,o){
 var k=w/86,r=10*k,dark=o.k==='adv'||(o.k==='book'&&o.adv),bw=(o.k==='free'?0:dark?2.5:2)*k;
 ctx.save();
 ctxRR(ctx,x,y,w,w,r);
 if(o.k==='free'){ctx.fillStyle='#e9c46a'}
 else if(dark){var g=ctx.createLinearGradient(x,y,x+w*.4,y+w);g.addColorStop(0,'#2b2520');g.addColorStop(1,'#1d1b19');ctx.fillStyle=g}
 else ctx.fillStyle='#fffaf0';
 ctx.fill();
 if(bw){ctx.lineWidth=bw;ctx.strokeStyle=dark?'#c9a24a':'#1d1b19';ctxRR(ctx,x+bw/2,y+bw/2,w-bw,w-bw,r);ctx.stroke()}
 ctx.textAlign='center';ctx.textBaseline='alphabetic';
 var lab=o.label||'';
 if(o.k==='free'){ctx.fillStyle='#1d1b19';ctx.font='600 '+Math.round(w*.2)+'px Newsreader,serif';ctx.textBaseline='middle';ctx.fillText(lab,x+w/2,y+w/2);ctx.restore();return}
 if(o.k==='book'){
  ctx.save();ctxRR(ctx,x,y,w,w,r);ctx.clip();
  var sh=w*.2;ctx.fillStyle='#e8e0cf';ctx.fillRect(x,y,w,w);
  if(o.img){var iw=o.img.width,ih=o.img.height,aw=w-w*.06,ah=w-sh-w*.04,sc=Math.min(aw/iw,ah/ih);ctx.drawImage(o.img,x+(w-iw*sc)/2,y+w*.02+(ah-ih*sc)/2,iw*sc,ih*sc)}
  ctx.fillStyle='rgba(20,17,15,.82)';ctx.fillRect(x,y+w-sh,w,sh);
  ctx.restore();
  if(bw){ctx.lineWidth=bw;ctx.strokeStyle=dark?'#c9a24a':'#1d1b19';ctxRR(ctx,x+bw/2,y+bw/2,w-bw,w-bw,r);ctx.stroke()}
  var ut=lab.toUpperCase(),isz2=w*.12,iw3=o.icon?isz2*1.25:0;
  ctx.font='700 '+(w*.095)+'px Inter,sans-serif';fitText(ctx,ut,w*.92-iw3,w*.095,'700','Inter,sans-serif');
  var tw2=ctx.measureText(ut).width,sx2=x+(w-(tw2+iw3))/2,ty=y+w-sh/2+w*.035;
  if(o.icon){ctx.textAlign='left';ctx.fillStyle='#e9c46a';ctx.globalAlpha=1;icG(ctx,o.icon,sx2,ty,isz2);ctx.font='700 '+Math.round(w*.095)+'px Inter,sans-serif';fitText(ctx,ut,w*.92-iw3,w*.095,'700','Inter,sans-serif')}
  ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(ut,sx2+iw3,ty);ctx.textAlign='center';
 }else{
  var col=dark?'#e9c46a':'#b3261e',ch2=iconChars(o.icon),txtCol=dark?'#e9c46a':'#1d1b19';
  if(o.full&&!dark){
   var isz=w*.27,fs=w*.105,lh=fs*1.18;ctx.font='700 '+fs+'px Inter,sans-serif';
   var ls=wrapLabel(ctx,lab,w*.84,3),tot=isz+w*.05+ls.length*lh,top=y+(w-tot)/2;
   ctx.textBaseline='middle';ctx.fillStyle=col;ctx.globalAlpha=1;icG(ctx,o.icon,x+w/2,top+isz/2,isz);
   ctx.textBaseline='alphabetic';ctx.font='700 '+fs+'px Inter,sans-serif';ctx.fillStyle=txtCol;
   ls.forEach(function(l,i){ctx.fillText(l,x+w/2,top+isz+w*.05+fs*.9+i*lh)});
  }else{
   var isz3=w*.4;ctx.fillStyle=col;var iy=y+w*.52;
   ctx.globalAlpha=1;icG(ctx,o.icon,x+w/2,iy,isz3);
   ctx.fillStyle=txtCol;fitText(ctx,lab,w*.9,w*.115,'700','Inter,sans-serif');ctx.fillText(lab,x+w/2,y+w*.8);
  }
 }
 if(o.tick){var tr=w*.115,tx=x+w-tr*1.45,ty2=y+tr*1.45;ctx.beginPath();ctx.arc(tx,ty2,tr,0,7);ctx.fillStyle='#e9c46a';ctx.fill();ctx.lineWidth=1.5*k;ctx.strokeStyle='#fff';ctx.stroke();ctx.beginPath();ctx.lineWidth=2.2*k;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#1d1b19';ctx.moveTo(tx-tr*.45,ty2+tr*.02);ctx.lineTo(tx-tr*.1,ty2+tr*.38);ctx.lineTo(tx+tr*.48,ty2-tr*.32);ctx.stroke()}
 if(o.line){ctx.lineWidth=2.5*k;ctx.strokeStyle='#b3261e';ctxRR(ctx,x-1*k,y-1*k,w+2*k,w+2*k,r+1*k);ctx.stroke()}
 ctx.restore();
}
function tileOf(s,c,P,i,full){
 if(c.type==='free')return {k:'free',label:t('card.free')};
 var x=tk(c.id),b=bookStatus(c.id,s)==='done'?s.books[c.id]:null,o={label:x.short,adv:c.type==='adv',icon:x.icon,line:!!P.hit[i]};
 if(b){o.k='book';o.tick=1;o.cover=b.cover?coverUrl(b.cover,'M'):''}
 else if(c.type==='adv'){o.k='adv';o.icon='lock-key';o.label=x.short}
 else{o.k='open';if(full){o.full=true;o.label=medText(x.name)}}
 return o;
}
async function drawCardOnCanvas(ctx,s,P,x0,y0,cw,gap,full,booksCol){
 var L=P.L,cols=L.cols;await tileFonts();
 if(L.cols===5&&L.cells.length===25){ctx.save();ctx.fillStyle=booksCol||'#b3261e';ctx.font='600 '+Math.round(cw*.5)+'px Newsreader,serif';ctx.textAlign='center';ctx.textBaseline='alphabetic';COPY.card.books.forEach(function(l,i){ctx.fillText(l,x0+i*(cw+gap)+cw/2,y0-gap-cw*.12)});ctx.restore()}
 var imgs=await Promise.all(L.cells.map(function(c){var b=c.id&&bookStatus(c.id,s)==='done'&&s.books[c.id];return b&&b.cover?loadImg(coverUrl(b.cover,'M')):Promise.resolve(null)}));
 L.cells.forEach(function(c,i){var o=tileOf(s,c,P,i,full);o.img=imgs[i]&&imgs[i].naturalWidth>20?imgs[i]:null;drawTile(ctx,x0+(i%cols)*(cw+gap),y0+Math.floor(i/cols)*(cw+gap),cw,o)});
}
function shareTitle(){
 var o=young()?'':(st.owner||'').trim();
 if(o)return t('share.ownerTitle',{owner:o});
 return st.kind==='friend'?t('names.custom'):dname(st);
}
/* kids share picture: the poster look (cream sheet, dashed tiles, coloured icons, navy text) */
async function drawKidsShare(cv){
 var ctx=cv.getContext('2d'),W=1080,H=1920,P=prog(st),band=kidsBand(st),FF='Fredoka,Inter,sans-serif';
 try{await document.fonts.load('700 80px Fredoka');await document.fonts.load('600 40px Fredoka')}catch(e){}
 await tileFonts();
 ctx.fillStyle='#fff8e7';ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='#202e4d';ctx.lineWidth=8;ctxRR(ctx,30,30,W-60,H-60,56);ctx.stroke();
 ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle='#202e4d';
 ctx.font='700 110px '+FF;ctx.fillText(t('kids.heading'),W/2,200);
 ctx.font='600 48px '+FF;ctx.fillText(band?t('kids.posterSub',{band:t('kids.band.'+band)}):t('kids.year'),W/2,272);
 ctx.fillStyle='#e8590c';ctx.font='700 56px '+FF;ctx.fillText(t('list.count',{done:P.md,total:P.total}),W/2,356);
 var L=P.L,cols=3,rows=Math.ceil(L.cells.length/cols),gap=26,gw=900,top0=410,avail=1130;
 var cw=Math.min(Math.floor((gw-gap*(cols-1))/cols),Math.floor((avail-gap*(rows-1))/rows)),x0=Math.round((W-(cols*cw+(cols-1)*gap))/2);
 var imgs=await Promise.all(L.cells.map(function(c){var b=c.id&&bookStatus(c.id,st)==='done'&&st.books[c.id];return b&&b.cover?loadImg(coverUrl(b.cover,'M')):Promise.resolve(null)}));
 L.cells.forEach(function(c,i){
  var x=x0+(i%cols)*(cw+gap),y=top0+Math.floor(i/cols)*(cw+gap),tx=tk(c.id);if(!tx)return;
  var done=bookStatus(c.id,st)==='done',im=imgs[i]&&imgs[i].naturalWidth>20?imgs[i]:null;
  ctx.save();ctxRR(ctx,x,y,cw,cw,cw*.12);ctx.fillStyle=done?'#e8f6ea':'#fffdf8';ctx.fill();
  ctx.setLineDash([cw*.06,cw*.045]);ctx.lineWidth=5;ctx.strokeStyle=done?'#2f9e44':'#c9bfae';ctx.stroke();ctx.setLineDash([]);
  if(done&&im){ctx.save();ctxRR(ctx,x+8,y+8,cw-16,cw-16,cw*.1);ctx.clip();var sc=Math.min((cw-16)/im.width,(cw-16)/im.height);ctx.drawImage(im,x+(cw-im.width*sc)/2,y+(cw-im.height*sc)/2,im.width*sc,im.height*sc);ctx.restore()}
  else{
   var ch=iconChars(tx.icon),isz=cw*.34;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=isz+'px "Phosphor-Duotone"';ctx.fillStyle=tx.color||'#e8590c';
   ctx.globalAlpha=.25;ctx.fillText(ch[0],x+cw/2,y+cw*.34);ctx.globalAlpha=1;ctx.fillText(ch[1],x+cw/2,y+cw*.34);
   ctx.textBaseline='alphabetic';ctx.fillStyle='#202e4d';var fs=Math.round(cw*.105);ctx.font='600 '+fs+'px '+FF;
   var ls=wrapLabel(ctx,medText(tx.name),cw*.86,3);ls.forEach(function(l,k){ctx.fillText(l,x+cw/2,y+cw*.64+fs*1.05+k*fs*1.15)});
  }
  if(done){var r=cw*.1,cx=x+cw-r*1.5,cy=y+r*1.5;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fillStyle='#2f9e44';ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(cx-r*.45,cy+r*.02);ctx.lineTo(cx-r*.1,cy+r*.4);ctx.lineTo(cx+r*.5,cy-r*.32);ctx.stroke()}
  ctx.restore();
 });
 ctx.textAlign='left';ctx.fillStyle='#202e4d';ctx.font='700 40px '+FF;ctx.fillText(t('share.kidsHashtag'),90,1700);
 ctx.font='600 34px '+FF;ctx.fillText(t('share.scan'),90,1760);
 ctx.fillStyle='#6b665f';ctx.font='500 28px Inter,sans-serif';ctx.fillText(location.host,90,1820);
 return qrDraw(ctx,buildLink(st,false),700,1580,260);
}
async function drawShare(cv){
 if(st.kind==='kids')return drawKidsShare(cv);
 var ctx=cv.getContext('2d'),W=1080,H=1920,P=prog(st);
 try{await document.fonts.load('600 80px Newsreader');await document.fonts.load('800 80px Inter')}catch(e){}
 var fr=framedAs(shareTitle(),function(){return drawFrame(ctx,W,H,frameKind())}),sc=Math.min((fr.bottom-fr.top)/1740,(fr.right-fr.left)/920);ctx.save();ctx.translate(W/2,fr.top);ctx.scale(sc,sc);ctx.translate(-540,-90);
 ctx.textBaseline='alphabetic';ctx.textAlign='left';
 var y=70;
 ctx.fillStyle='#b3261e';ctx.font='800 170px Inter,sans-serif';ctx.fillText(P.md+'/'+P.total,80,y+130);
 ctx.fillStyle='#3d3a35';ctx.font='500 40px Inter,sans-serif';ctx.fillText(t('share.tasksRead'),84,y+190);
 if(P.ad){ctx.fillStyle='#e6d8bd';ctx.fillRect(84,y+230,520,8);ctx.fillStyle='#c9a24a';ctx.fillRect(84,y+230,Math.round(520*P.ad/P.advTotal),8);ctx.fillStyle='#3d3a35';ctx.font='500 30px Inter,sans-serif';ctx.fillText(t('progress.advCount',{done:P.ad,total:P.advTotal}),84,y+278);y+=66}
 /* the card fills the middle, centred between the count and the footer */
 var L=P.L,cols=L.cols,gap=18,gw=920,rows=Math.ceil(L.cells.length/cols),bk=cols===5?80:0;
 var midTop=y+250,midBot=1530,extra=190;
 var cw=Math.floor((gw-gap*(cols-1))/cols);cw=Math.min(cw,300,Math.floor((midBot-midTop-extra-bk)/rows)-gap);
 var gridH=rows*(cw+gap)-gap,blockH=bk+gridH+extra,gy=midTop+Math.max(0,Math.round((midBot-midTop-blockH)/2))+bk;
 await drawCardOnCanvas(ctx,st,P,80+Math.round((gw-(cols*cw+(cols-1)*gap))/2),gy,cw,gap,!st.compact,'#b3261e');
 var by=gy+gridH+40;
 var bx=80;ctx.font='800 34px Inter,sans-serif';ctx.textAlign='left';
 [['bingo',P.bingo],['blackout',P.blackout],['mirage',P.mirage]].forEach(function(p){
  if(!p[1])return;var tx=t('share.badge'+p[0].charAt(0).toUpperCase()+p[0].slice(1)).toUpperCase(),w=ctx.measureText(tx).width+60;
  ctx.fillStyle='#e9c46a';ctx.beginPath();ctx.roundRect?ctx.roundRect(bx,by,w,76,38):ctx.rect(bx,by,w,76);ctx.fill();ctx.fillStyle='#1d1b19';ctx.fillText(tx,bx+30,by+51);bx+=w+16;
 });
 var last=null;doneIds(st).forEach(function(k){var b=st.books[k];if(!last||(b.date||'')>=(last.b.date||''))last={b:b,k:k}});
 if(last){ctx.fillStyle='#3d3a35';ctx.font='500 38px Inter,sans-serif';drawCanvasText(ctx,t('share.latest',{book:last.b.title,task:tk(last.k).short}),80,by+(bx>80?150:60),920,50)}
 ctx.fillStyle='#8a6d1f';ctx.font='800 36px Inter,sans-serif';ctx.fillText(t('share.hashtag'),80,1700);
 ctx.fillStyle='#1d1b19';ctx.font='700 34px Inter,sans-serif';ctx.fillText(t('share.scan'),80,1760);
 var qlink=buildLink(st,false);
 var ok=qrDraw(ctx,qlink,720,1560,280);
 ctx.fillStyle='#6b665f';ctx.font='500 28px Inter,sans-serif';ctx.fillText(location.host,80,1820);
 ctx.restore();
 return ok;
}
/* ---------- one-screen share: live preview, chips, one Share button ---------- */
var SH=null;
var SH_STYLES={
 cream:{bg:'#fbf8f2',ink:'#1d1b19',acc:'#b3261e',mute:'#6b665f',rule:'#b3261e',sw:['#fbf8f2','#b3261e']},
 night:{bg:'#1c2340',ink:'#fff7e6',acc:'#e9c46a',mute:'#cfc8b4',rule:'#e9c46a',sw:['#1c2340','#e9c46a']},
 garden:{bg:'#e6f2e0',ink:'#16301c',acc:'#2f7d3a',mute:'#4d6a52',rule:'#2f7d3a',sw:['#e6f2e0','#2f7d3a']},
 bold:{bg:'#b3261e',ink:'#ffffff',acc:'#e9c46a',mute:'#f6d9d4',rule:'#e9c46a',sw:['#b3261e','#e9c46a']},
 sunrise:{bg:['#fde8d8','#f7b3a0'],ink:'#3b1d14',acc:'#b3261e',mute:'#6b4a40',rule:'#b3261e',sw:['#fde8d8','#f7b3a0']}
};
var SH_ICONS=['regular','bold','fill','duotone'];
/* Duotone and Bold already load with the page; Regular and Fill load here, only for the share picture */
function shIconCss(){['regular','fill'].forEach(function(w){if(document.getElementById('phw-'+w))return;var l=document.createElement('link');l.id='phw-'+w;l.rel='stylesheet';l.href='https://unpkg.com/@phosphor-icons/web@2.1.1/src/'+w+'/style.css';document.head.appendChild(l)})}
var SH_STICKERS=['book-open','books','bookmark-simple','star','pencil-simple'];
var SH_SIZES={story:[1080,1920],post:[1080,1350]};
function shToday(){var m=/[?&]sharedate=(\d{4}-\d\d-\d\d)/.exec(location.search+location.hash);return m?m[1]:today()}
function shProgressOn(){return shToday()>='2027-02-01'}
function shTitle(){return dname(st)}
function shRenamed(){var jo=joinOrigin(st);return !!jo&&!!jo.n&&st.name!==jo.n}
function shReset(){
 var jo=joinOrigin(st);
 SH={fmt:st.view==='list'?'list':st.compact===false?'full':'compact',size:'story',style:'cream',icons:'duotone',photo:null,stickers:[],join:jo&&!shRenamed()?'us':'me',mode:shProgressOn()&&doneIds(st).length?'prog':'start',tok:0};
 if(st.kind==='kids'){SH.style='sunny';SH.frame='dots';SH.who=(st.owner||'').trim()?'child':'family';SH.join='me';SH.mode='start';SH.stickers=['rocket-launch','star','cat'].map(function(k){return {k:k}})}
 else if(st.kind==='teen'){SH.style='zine';SH.icons='bold';SH.fmt=st.compact===false?'full':'compact';SH.stickers=['lightning','star','fire'].map(function(k){return {k:k}})}
}
function shLink(){if(st.kind==='kids')return ktKidsLink();var jo=joinOrigin(st);return SH.join==='us'&&jo?jo.l:buildLink(st,false)}
function shGenericTitle(){var jo=joinOrigin(st);return st.name===t('names.custom')||(jo&&st.name===jo.n)||st.kind==='friend'}
function shSetName(v){
 v=v.trim().replace(/\s+/g,' ').slice(0,24);
 var wasGeneric=shGenericTitle(),jo=joinOrigin(st);
 st.owner=v;
 if(v&&wasGeneric&&(st.kind==='custom'||st.kind==='friend')){st.name=t('sh.ownerTitle',{owner:v});if(st.jf&&jo&&jo.n!==undefined)st.jf.n=st.name}
 save();
}
var SHIMG={};
function shImg(src){return SHIMG[src]||(SHIMG[src]=loadImg(src))}
function shFirstSlotOn(){return SH.mode==='start'&&!firstUpOf(st)}
/* draw the share picture; ex=true is the picture that leaves the device: empty boxes collapse and stickers are drawn in */
async function shDraw(ex){
 if(young())return ktDraw(ex);
 var o=SH,S=SH_STYLES[o.style]||SH_STYLES.cream,dim=SH_SIZES[o.size]||SH_SIZES.story,W=dim[0],H=dim[1],post=H<1500;
 var cv=document.createElement('canvas');cv.width=W;cv.height=H;var ctx=cv.getContext('2d');
 try{await document.fonts.load('700 80px Newsreader');await document.fonts.load('600 80px Newsreader');await document.fonts.load('800 40px Inter');await document.fonts.load('500 40px Inter')}catch(e){}
 await tileFonts();
 if(o.icons!=='duotone'){shIconCss();try{await document.fonts.load('40px "'+ICW[o.icons][1]+'"')}catch(e){}}
 var photo=o.style==='photo'&&o.photo;
 if(photo){S={bg:'#fbf8f2',ink:'#1d1b19',acc:'#b3261e',mute:'#4d4943',rule:'#b3261e'};var sc0=Math.max(W/photo.width,H/photo.height);ctx.drawImage(photo,(W-photo.width*sc0)/2,(H-photo.height*sc0)/2,photo.width*sc0,photo.height*sc0);ctx.fillStyle='rgba(251,248,242,.86)';ctx.fillRect(0,0,W,H)}
 else if(Array.isArray(S.bg)){var g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,S.bg[0]);g.addColorStop(1,S.bg[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
 else{ctx.fillStyle=S.bg;ctx.fillRect(0,0,W,H)}
 ctx.strokeStyle=S.rule;ctx.lineWidth=7;ctx.strokeRect(44,44,W-88,H-88);ctx.lineWidth=2.5;ctx.strokeRect(62,62,W-124,H-124);
 var M=110,CW=W-2*M,slots={},y=post?130:170,P=prog(st),owner=(st.owner||'').trim(),prg=o.mode==='prog',tag=t('wtr.hashtag');
 ctx.textAlign='left';ctx.textBaseline='alphabetic';
 function fit(txt,wt,size,fam,maxW,minS){var sz=size;ctx.font=wt+' '+sz+'px '+fam;while(ctx.measureText(txt).width>maxW&&sz>minS){sz-=2;ctx.font=wt+' '+sz+'px '+fam}return sz}
 function pill(txt){
  var sz=fit(txt,'700',post?50:58,'Newsreader,serif',CW-80,30),w=Math.min(CW,ctx.measureText(txt).width+80),h=sz*1.55;
  ctxRR(ctx,M,y,w,h,h/2);ctx.lineWidth=5;ctx.strokeStyle=S.acc;ctx.stroke();ctx.fillStyle=S.acc;ctx.fillText(txt,M+40,y+h*.69);y+=h;
 }
 if(prg){
  var n=doneIds(st).length;
  ctx.fillStyle=S.acc;ctx.font='800 32px Inter,sans-serif';ctx.fillText(tag.toUpperCase().split('').join(String.fromCharCode(8202)),M,y);y+=post?165:200;
  var bs=fit(t(n===1?'sh.booksInOne':'sh.booksIn',{n:n}),'700',post?130:160,'Newsreader,serif',CW,70);ctx.fillStyle=S.acc;ctx.fillText(t(n===1?'sh.booksInOne':'sh.booksIn',{n:n}),M,y);y+=bs*.2+(post?50:70);
  ctx.fillStyle=S.ink;ctx.font='600 '+(post?58:72)+'px Newsreader,serif';y=drawCanvasText(ctx,t('sh.readingWider'),M,y,CW,post?64:80)-(post?24:30);
  y+=24;pill(shTitle());y+=30;
 }else{
  var nameH=post?150:200;
  if(owner){fit(owner,'700',nameH,'Newsreader,serif',CW,80);ctx.fillStyle=S.acc;ctx.fillText(owner,M,y+nameH*.8);if(!ex)slots.name={x:M,y:y,w:CW,h:nameH,filled:true};y+=nameH+(post?10:30)}
  else if(!ex){slots.name={x:M,y:y+8,w:CW*.86,h:nameH*.7};y+=nameH+(post?10:30)}
  ctx.fillStyle=S.ink;ctx.font='500 '+(post?40:46)+'px Inter,sans-serif';ctx.fillText(t(owner||!ex?'sh.takingOn':'sh.takingOnNoName'),M,y+44);y+=(post?40:46)+8;
  var hs=fit(t('sh.heroTag',{tag:tag}),'600',post?68:80,'Newsreader,serif',CW,50);ctx.fillStyle=S.ink;ctx.fillText(t('sh.heroTag',{tag:tag}),M,y+hs*.95);y+=hs*1.25+(post?24:34);
  pill(shTitle());y+=30;
 }
 /* bottom: join line and code */
 var jo=joinOrigin(st),us=o.join==='us'&&jo,jt=post?340:400,jy=H-jt-70;
 ctx.fillStyle=S.rule;ctx.fillRect(M,jy,CW,3);
 var qs=post?200:230,qx=W-M-qs,qy=jy+(post?56:64);
 ctx.fillStyle=S.ink;var jf=post?50:56;ctx.font='700 '+jf+'px Newsreader,serif';var ty=jy+(post?100:110);
 var hy=drawCanvasText(ctx,us?t('sh.joinUs',{owner:jo.o}):t('sh.joinMe'),M,ty,CW-qs-40,jf*1.12);
 var lb=hy-jf*1.12,sy=lb+(post?44:52);
 ctx.fillStyle=S.mute;ctx.font='500 '+(post?28:31)+'px Inter,sans-serif';ctx.fillText(us?t('sh.readTheirs',{owner:jo.o}):t('sh.readAlong'),M,sy);
 ctx.font='600 '+(post?26:28)+'px Inter,sans-serif';ctx.fillText(location.host,M,sy+(post?42:48));
 qrDraw(ctx,shLink(),qx,qy,qs);
 /* middle: the card */
 var fuo=firstUpOf(st),fuRow=!prg&&o.fmt!=='list'?(post?96:120):0;
 var top0=y+(post?20:30),bot=jy-(post?26:40)-(prg?(post?70:90):0),areaH=bot-top0-fuRow;
 var L=P.L,cells=L.cells,cols=L.cols,rows=Math.ceil(cells.length/cols),gap=post?16:22,full=o.fmt==='full';
 var fuImg=fuo&&fuo.b.cover?await shImg(coverUrl(fuo.b.cover,'M')):null;
 SHW=o.icons;
 if(o.fmt==='list'){
  var items=cells.filter(function(c){return c.type!=='free'}),nI=items.length||1,rg=post?8:12,rh=Math.max(34,Math.min(76,Math.floor((bot-top0-(shFirstSlotOn()&&!ex?100:0)+rg)/nI)-rg)),yy=top0;
  items.forEach(function(c){
   var x=tk(c.id);if(!x)return;var done=bookStatus(c.id,st)==='done',bk=done?st.books[c.id]:null,isFu=fuo&&fuo.id===c.id;
   ctxRR(ctx,M,yy,CW,rh,rh*.3);ctx.fillStyle='#fffaf0';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#1d1b19';ctx.stroke();
   var is=rh*.58;ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#b3261e';ctx.globalAlpha=1;icG(ctx,x.icon,M+rh*.28,yy+rh/2,is);
   ctx.textBaseline='alphabetic';var fs=Math.round(rh*.42);ctx.font='700 '+fs+'px Inter,sans-serif';ctx.fillStyle='#1d1b19';var nm=medText(x.short);ctx.fillText(nm,M+rh*.28+is+rh*.3,yy+rh/2+fs*.35);
   var right=bk?bk.title:isFu?fuo.b.title:'';
   if(right){
    var rx=M+CW-rh*.3,fs2=Math.round(rh*.36);ctx.textAlign='right';ctx.font='italic 600 '+fs2+'px Newsreader,serif';var avail=CW*.52,rt=right;while(ctx.measureText(rt).width>avail&&rt.length>6)rt=rt.slice(0,-2);if(rt!==right)rt=rt.replace(/\s+$/,'')+'…';
    ctx.fillStyle='#3d3a35';ctx.fillText(rt,rx,yy+rh/2+fs2*.33);
    if(isFu){var fw=ctx.measureText(rt).width;ctx.font='800 '+Math.round(rh*.24)+'px Inter,sans-serif';ctx.fillStyle='#b3261e';ctx.fillText(t('sh.firstUp').toUpperCase(),rx-fw-rh*.2,yy+rh/2+rh*.08)}
    ctx.textAlign='left';
   }
   yy+=rh+rg;
  });
  if(!ex&&shFirstSlotOn())slots.first={x:M,y:yy+10,w:CW,h:84};
 }else{
  var cw=Math.min(Math.floor((CW-gap*(cols-1))/cols),post?250:300,Math.floor((areaH-gap*(rows-1))/rows)),gh=rows*(cw+gap)-gap,gw=cols*(cw+gap)-gap;
  var bk5=cols===5&&cells.length===25?cw*.5:0;
  var gy=top0+Math.max(0,Math.round((areaH-gh-bk5)/2))+bk5,gx=M+Math.round((CW-gw)/2);
  if(bk5){ctx.save();ctx.fillStyle=S.acc;ctx.font='600 '+Math.round(cw*.5)+'px Newsreader,serif';ctx.textAlign='center';COPY.card.books.forEach(function(l,i){ctx.fillText(l,gx+i*(cw+gap)+cw/2,gy-gap-cw*.12)});ctx.restore()}
  var imgs=await Promise.all(cells.map(function(c){var b=c.id&&bookStatus(c.id,st)==='done'&&st.books[c.id];if(b&&b.cover)return shImg(coverUrl(b.cover,'M'));return Promise.resolve(null)}));
  SHW=o.icons;
  cells.forEach(function(c,i){
   var tx=gx+(i%cols)*(cw+gap),ty2=gy+Math.floor(i/cols)*(cw+gap),to=tileOf(st,c,P,i,full),isFu=fuo&&c.id===fuo.id&&!prg;
   if(imgs[i]&&imgs[i].naturalWidth>20)to.img=imgs[i];
   if(isFu){to={k:'book',label:tk(c.id).short,icon:tk(c.id).icon,line:true,img:fuImg&&fuImg.naturalWidth>20?fuImg:null}}
   drawTile(ctx,tx,ty2,cw,to);
   if(isFu){var ps=Math.max(15,Math.round(cw*.1)),lab=t('sh.firstUp').toUpperCase();ctx.font='800 '+ps+'px Inter,sans-serif';ctx.textAlign='left';var pw=ctx.measureText(lab).width+ps*1.2,ph=ps*1.7;ctxRR(ctx,tx+cw*.06,ty2+cw*.06,pw,ph,ph/2);ctx.fillStyle='#b3261e';ctx.fill();ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.fillText(lab,tx+cw*.06+ps*.6,ty2+cw*.06+ph/2+1);ctx.textBaseline='alphabetic'}
  });
  var ly=gy+gh+(post?30:44);
  if(!prg&&fuo){
   var ps2=post?24:28,lab2=t('sh.firstUp').toUpperCase();ctx.font='800 '+ps2+'px Inter,sans-serif';var pw2=ctx.measureText(lab2).width+ps2*1.6,ph2=ps2*1.9;
   ctxRR(ctx,M,ly,pw2,ph2,ph2/2);ctx.fillStyle='#b3261e';ctx.fill();ctx.fillStyle='#fff';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(lab2,M+ps2*.8,ly+ph2/2+1);ctx.textBaseline='alphabetic';
   ctx.fillStyle=S.ink;var f3=post?38:44;ctx.font='600 '+f3+'px Newsreader,serif';drawCanvasText(ctx,t('sh.firstLine',{book:fuo.b.title,task:tk(fuo.id).short}),M+pw2+20,ly+ph2*.62,CW-pw2-20,f3*1.1);if(!ex)slots.first={x:M,y:ly,w:CW,h:ph2*1.4,filled:true};
  }else if(!prg&&!ex&&shFirstSlotOn())slots.first={x:M,y:ly,w:CW,h:post?80:96};
  if(prg){
   var last=null;doneIds(st).forEach(function(k){var b=st.books[k];if(!last||(b.date||'')>=(last.b.date||''))last={b:b,k:k}});
   if(last){ctx.fillStyle=S.ink;ctx.font='italic 600 '+(post?32:38)+'px Newsreader,serif';ctx.textAlign='center';drawCanvasText(ctx,t('sh.latest',{book:last.b.title,task:tk(last.k).short}),W/2,ly+(post?24:30),CW,44);ctx.textAlign='left'}
  }
 }
 if(ex)o.stickers.forEach(function(s2){var ch=iconChars(s2.k),sz=Math.round(W*.15);ctx.font=sz+'px "Phosphor-Duotone"';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=S.acc;ctx.globalAlpha=.25;ctx.fillText(ch[0],s2.x*W,s2.y*H);ctx.globalAlpha=1;ctx.fillText(ch[1],s2.x*W,s2.y*H)});
 SHW='duotone';
 return {cv:cv,W:W,H:H,slots:slots};
}
/* ---------- Kids and Teen share posters ---------- */
var KT_NAVY='#202e4d';
var KIDS_STICKERS=['rocket-launch','star','cat','dog','butterfly','planet'];
var TEEN_STICKERS=['lightning','star','fire','skull','ghost','smiley-sticker','hand-peace'];
var KT_SCOL={'rocket-launch':'#e8590c',star:'#f0a500',cat:'#7a5af8',dog:'#e8590c',rabbit:'#e2457a',butterfly:'#2f7de1',planet:'#2f9e5b',lightning:'#f2b800',fire:'#ff6b35',skull:'#111','ghost':'#7a5af8','smiley-sticker':'#e5287a','hand-peace':'#ff4f9a'};
var KT_THEMES={sunny:['#fff6d8','#ffe9f1','#e6f4ff'],ocean:['#d4ecff','#e6f4ff','#fff6d8'],berry:['#ffdbe8','#fff0f5','#fff6d8'],forest:['#dff5d2','#f2fbe8','#fff6d8']};
var KT_THEME_UI={sunny:['linear-gradient(#fff6d8,#ffe9f1)','#ffb703'],ocean:['linear-gradient(#d4ecff,#e6f4ff)','#2f7de1'],berry:['linear-gradient(#ffdbe8,#fff0f5)','#e2457a'],forest:['linear-gradient(#dff5d2,#f2fbe8)','#2f9e5b']};
var KT_FRAMEI={stars:'star',animals:'paw-print',rockets:'rocket-launch'};
var TEEN_PAL={zine:{bg:'#f1ecdd',ink:'#111',a:'#ff4f9a',l:'#ffd400',dot:'rgba(0,0,0,.07)'},night:{bg:'#111',ink:'#fff',a:'#c3ff4d',l:'#ff4f9a',dot:'rgba(255,255,255,.07)'},pink:{bg:'#ff4f9a',ink:'#111',a:'#fff',l:'#ffd400',dot:'rgba(0,0,0,.08)'},blue:{bg:'#2d5bff',ink:'#fff',a:'#ffd400',l:'#ff4f9a',dot:'rgba(255,255,255,.1)'}};
var TEEN_UI={zine:['#f1ecdd','#ff4f9a'],night:['#111','#c3ff4d'],pink:['#ff4f9a','#111'],blue:['#2d5bff','#ffd400']};
function ktWait(ms){return new Promise(function(r){setTimeout(r,ms)})}
async function ktFonts(o){
 shIconCss();
 var l=document.getElementById('phw-fill');
 if(l&&!l.sheet)await new Promise(function(res){l.addEventListener('load',res);setTimeout(res,4000)});
 try{await Promise.all(['700 80px Fredoka','600 40px Fredoka','700 30px Nunito','800 30px Nunito','400 80px "Archivo Black"','700 30px "Space Grotesk"','600 30px "Space Grotesk"','700 30px "Space Mono"','400 30px "Space Mono"','40px "Phosphor-Fill"','40px "Phosphor-Bold"','40px "Phosphor-Duotone"'].concat(o.icons==='regular'?['40px "Phosphor"']:[]).map(function(f){return document.fonts.load(f)}))}catch(e){}
 await tileFonts();await ktWait(120);
}
function ktCv(W,H){var cv=document.createElement('canvas');cv.width=W;cv.height=H;return cv}
function ktIco(c,name,x,y,size,w){
 c.save();c.textAlign='center';c.textBaseline='middle';
 if(w==='duotone'){var ch=iconChars(name);c.font=size+'px "Phosphor-Duotone"';var a=c.globalAlpha;c.globalAlpha=a*.25;c.fillText(ch[0],x,y);c.globalAlpha=a;c.fillText(ch[1],x,y)}
 else{c.font=size+'px "'+ICW[w][1]+'"';c.fillText(iconCharW(name,w),x,y)}
 c.restore();
}
function ktSticker(c,name,x,y,r,rot,ring,fillc){
 c.save();c.translate(x,y);c.rotate(rot*Math.PI/180);
 c.fillStyle=ring;c.beginPath();c.arc(r*.083,r*.104,r,0,7);c.fill();
 c.fillStyle='#fff';c.beginPath();c.arc(0,0,r,0,7);c.fill();c.lineWidth=r*.09;c.strokeStyle=ring;c.stroke();
 c.fillStyle=fillc||KT_SCOL[name]||ring;ktIco(c,name,0,r*.04,r*1.15,'fill');c.restore();
}
function ktFit(c,txt,wt,size,fam,maxW,min){var s=size;c.font=wt+' '+s+'px '+fam;while(c.measureText(txt).width>maxW&&s>min){s-=2;c.font=wt+' '+s+'px '+fam}return s}
function ktKl(x){return x.short.replace(/^A (book|story) (about|from) /,'').replace(/^./,function(m){return m.toUpperCase()})}
function ktSeed(seed){var s=seed;return function(){s=(s*9301+49297)%233280;return s/233280}}
async function ktInfo(){
 var P=prog(st),cells=P.L.cells.filter(function(c){return c.id&&tk(c.id)}),out=[];
 for(var i=0;i<cells.length;i++){var id=cells[i].id,x=tk(id),s=bookStatus(id,st),b=st.books[id]||null,im=null;
  if(s==='done'&&b&&b.cover){im=await shImg(coverUrl(b.cover,'M'));if(im&&im.naturalWidth<20)im=null}
  out.push({id:id,x:x,s:s,b:b,im:im})}
 return {cells:out,n:out.filter(function(o){return o.s==='done'}).length,total:out.length};
}
function ktKidsLink(){return location.origin+location.pathname.replace(/[^\/]*$/,'')+'kids/index.html'}
function ktQr(c,x,y,sz,border,ink,rad){
 c.fillStyle='#fff';ctxRR(c,x,y,sz,sz,rad||0);c.fill();c.lineWidth=border;c.strokeStyle=ink;c.stroke();
 qrDraw(c,shLink(),x+border+6,y+border+6,sz-2*border-12);
}
function ktShadowBox(c,x,y,w,h,r,fill,sh,border,ink){
 c.fillStyle=ink;ctxRR(c,x+sh,y+sh,w,h,r);c.fill();c.fillStyle=fill;ctxRR(c,x,y,w,h,r);c.fill();
 if(border){c.lineWidth=border;c.strokeStyle=ink;c.stroke()}
}
function ktFrameDeco(c,W,H,kind){
 var ic2=KT_FRAMEI[kind];if(!ic2)return;var k=0,cols=['#e8590c','#e2457a','#2f7de1','#2f9e5b','#7a5af8'];
 function dot(x,y){c.fillStyle='#fff';c.beginPath();c.arc(x,y,25,0,7);c.fill();c.lineWidth=4;c.strokeStyle=KT_NAVY;c.stroke();c.fillStyle=cols[k++%5];ktIco(c,ic2,x,y+1,30,'fill')}
 for(var x=170;x<W-150;x+=150){dot(x,36);dot(x,H-36)}
 for(var y=220;y<H-200;y+=170){dot(36,y);dot(W-36,y)}
}
/* tile and row bodies shared by the kids posters */
function ktKidsTile(c,x,y,tw,it,i,full,FF,rd){
 var done=it.s==='done',pal=['#fff0b8','#ffd9e6','#d6efff','#d9f5cf'],cc=['#e8590c','#e2457a','#2f7de1','#2f9e5b','#7a5af8'],r=tw*(rd||.16);
 if(rd===undefined){c.fillStyle=KT_NAVY;ctxRR(c,x,y+tw*.038,tw,tw,r);c.fill()}
 c.fillStyle=done?'#fff':pal[i%4];ctxRR(c,x,y,tw,tw,r);c.fill();
 if(done&&it.im){c.save();ctxRR(c,x+7,y+7,tw-14,tw-14,r*.8);c.clip();var sc=Math.min((tw-14)/it.im.width,(tw-14)/it.im.height);c.drawImage(it.im,x+tw/2-it.im.width*sc/2,y+tw/2-it.im.height*sc/2,it.im.width*sc,it.im.height*sc);c.restore()}
 else{
  c.fillStyle=cc[i%5];ktIco(c,it.x.icon,x+tw/2,y+tw*(full?.26:.32),tw*(full?.28:.34),'duotone');
  c.fillStyle=KT_NAVY;c.textAlign='center';c.textBaseline='alphabetic';
  var fs=Math.round(tw*(full?.098:.125));c.font='700 '+fs+'px '+FF;
  var ls=wrapLabel(c,full?medText(it.x.name):ktKl(it.x),tw-22,full?3:2),y0=y+tw*(full?.49:.6);
  ls.forEach(function(l,k){c.fillText(l,x+tw/2,y0+fs*.95+k*fs*1.14)});
 }
 c.lineWidth=Math.max(4,tw*.026);c.strokeStyle=KT_NAVY;ctxRR(c,x,y,tw,tw,r);c.stroke();
 if(done){var rr2=tw*.118,cx=x+tw-rr2-5,cy=y+rr2+5;c.fillStyle='#2f9e44';c.beginPath();c.arc(cx,cy,rr2,0,7);c.fill();c.lineWidth=Math.max(3,tw*.02);c.strokeStyle='#fff';c.stroke();c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(cx-rr2*.4,cy+rr2*.04);c.lineTo(cx-rr2*.1,cy+rr2*.38);c.lineTo(cx+rr2*.5,cy-rr2*.3);c.stroke()}
}
function ktKidsGrid(c,d,x0,y0,aw,ah,gap,full,FF,flat){
 var rows=Math.ceil(d.cells.length/3),tw=Math.min(236,Math.floor((aw-gap*2)/3),Math.floor((ah-gap*(rows-1))/rows)),gx=x0+Math.round((aw-(3*tw+2*gap))/2);
 d.cells.forEach(function(it,i){ktKidsTile(c,gx+(i%3)*(tw+gap),y0+Math.floor(i/3)*(tw+gap),tw,it,i,full,FF,flat?.12:undefined)});
 return {tw:tw,h:rows*tw+(rows-1)*gap};
}
function ktKidsRows(c,d,x,y,w,ah,FF){
 var n=d.cells.length||1,rg=10,rh=Math.max(34,Math.min(88,Math.floor((ah+rg)/n)-rg)),cc=['#e8590c','#e2457a','#2f7de1','#2f9e5b','#7a5af8'];
 d.cells.forEach(function(it,i){
  var yy=y+i*(rh+rg),done=it.s==='done';
  ktShadowBox(c,x,yy,w,rh,rh*.34,done?'#e8f6ea':'#fff',5,4,KT_NAVY);
  c.fillStyle=cc[i%5];ktIco(c,it.x.icon,x+rh*.62,yy+rh/2+1,rh*.56,'duotone');
  c.textAlign='left';c.textBaseline='middle';c.fillStyle=KT_NAVY;c.font='700 '+Math.round(rh*.4)+'px '+FF;c.fillText(clipTxt(ktKl(it.x),24),x+rh*1.1,yy+rh/2+1);
  if(done&&it.b){c.textAlign='right';c.font='600 '+Math.round(rh*.32)+'px Nunito,Inter,sans-serif';c.fillStyle='#2f7a3d';c.fillText(clipTxt(it.b.title||'',26),x+w-rh*.4,yy+rh/2+1)}
  c.textBaseline='alphabetic';
 });
}
function clipTxt(s,n){return s.length>n?s.slice(0,n-1).replace(/\s+$/,'')+'…':s}
function ktBg(c,W,H,stops,dots){
 var g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,stops[0]);g.addColorStop(.5,stops[1]);g.addColorStop(1,stops[2]);c.fillStyle=g;c.fillRect(0,0,W,H);
 if(dots){var rnd=ktSeed(7),cols=['#ffc04d','#ff8fb0','#6fbfff','#8ee07a'],n=Math.round(60*H/1920);for(var i=0;i<n;i++){var px=rnd()*W,py=rnd()*H;c.globalAlpha=.5;c.fillStyle=cols[i%4];c.beginPath();c.arc(px,py,7+rnd()*8,0,7);c.fill()}c.globalAlpha=1}
}
async function ktKidsAbout(ex,o){
 var W=1080,H=SH_SIZES[o.size][1],post=H<1500,s=post?.74:1,d=await ktInfo(),cv=ktCv(W,H),c=cv.getContext('2d'),FF='Fredoka,Inter,sans-serif',NAVY=KT_NAVY,slots={},nm=(st.owner||'').trim();
 ktBg(c,W,H,KT_THEMES[o.style]||KT_THEMES.sunny,true);
 c.lineWidth=10;c.strokeStyle=NAVY;ctxRR(c,36,36,W-72,H-72,70);c.stroke();ktFrameDeco(c,W,H,o.frame);
 c.textAlign='center';c.textBaseline='alphabetic';
 var tx=t('sh.kids.header').toUpperCase(),pillY=post?78:120,ph=84*s;c.font='700 '+Math.round(40*s)+'px '+FF;var pw=c.measureText(tx).width+90*s;
 ktShadowBox(c,W/2-pw/2,pillY,pw,ph,ph/2,'#ffd54a',6,6,NAVY);c.fillStyle=NAVY;c.fillText(tx,W/2,pillY+ph*.67);
 var ns=ktFit(c,nm||'Mia','700',270*s,FF,760,90),bl=pillY+ph+15*s+ns*.78;
 if(nm){var nw=c.measureText(nm).width;c.save();c.translate(W/2,bl);c.rotate(-2*Math.PI/180);ktShadowBox(c,-nw/2-46,-ns*.78,nw+92,ns*1.05,60,'#ff8fb0',8,7,NAVY);c.fillStyle=NAVY;c.font='700 '+ns+'px '+FF;c.textAlign='center';c.fillText(nm,0,0);c.restore()}
 else if(!ex)slots.name={x:W/2-330,y:bl-ns*.78,w:660,h:ns*1.05,filled:false};
 var tg=bl+ns*.27+97*s;c.fillStyle=NAVY;c.textAlign='center';c.font='700 '+Math.round(78*s)+'px '+FF;c.fillText(t('sh.kids.tagline'),W/2,tg);
 var ct=t('sh.kids.count',{done:d.n,total:d.total}),bt=tg+40*s,bh=78*s;c.font='700 '+Math.round(46*s)+'px '+FF;var cw=c.measureText(ct).width+80*s;
 ktShadowBox(c,W/2-cw/2,bt,cw,bh,bh/2,'#ffe27a',5,5,NAVY);c.fillStyle='#c2410c';c.textAlign='center';c.fillText(ct,W/2,bt+bh*.72);
 var gy=bt+bh+72*s,panH=post?215:262,panY=H-68-panH,ah=panY-28*s-gy,gap=Math.round(26*s),g;
 if(o.fmt==='list'){ktKidsRows(c,d,90,gy,W-180,ah,FF);g={tw:236*s}}
 else g=ktKidsGrid(c,d,90,gy,W-180,ah,gap,o.fmt==='full',FF);
 /* stickers */
 var SP=[[156,bl-100*s,96*s,-12],[930,bl-130*s,92*s,10],[1000,gy+g.tw*1.44,62*s,8],[82,gy+g.tw*1.78,62*s,-9]];
 o.stickers.slice(0,4).forEach(function(sk,i){var p=SP[i];ktSticker(c,sk.k,p[0],p[1],p[2],p[3],NAVY)});
 ktJoinKids(c,W,86,panY,908,panH,s,FF,NAVY);
 return {cv:cv,W:W,H:H,slots:slots};
}
function ktJoinKids(c,x0,x,y,w,h,s,FF,NAVY){
 ktShadowBox(c,x,y,w,h,56*s,'#fff',10,7,NAVY);
 c.textAlign='left';c.fillStyle=NAVY;c.font='700 '+Math.round(50*s)+'px '+FF;c.fillText(t('sh.kids.join1'),x+54,y+h*.38);
 c.fillStyle='#e2457a';c.font='700 '+Math.round(72*s)+'px '+FF;c.fillText(t('sh.kids.join2'),x+54,y+h*.66);
 c.fillStyle='#4a5578';c.font='800 '+Math.round(28*s)+'px Nunito,Inter,sans-serif';c.fillText(t('sh.kids.joinSub'),x+54,y+h*.86);
 var q=Math.round(h*.76);ktQr(c,x+w-q-38,y+(h-q)/2,q,6,NAVY,26*s);
}
async function ktKidsFamily(o){
 var W=1080,H=SH_SIZES[o.size][1],post=H<1500,d=await ktInfo(),cv=ktCv(W,H),c=cv.getContext('2d'),FF='Fredoka,Inter,sans-serif',NAVY=KT_NAVY;
 var g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#8fd0ff');g.addColorStop(.55,'#d4ecff');g.addColorStop(1,'#fff6d8');c.fillStyle=g;c.fillRect(0,0,W,H);
 var rnd=ktSeed(11);c.fillStyle='#fff';
 for(var i=0;i<22;i++)ktIco(c,'star',70+rnd()*940,70+rnd()*(post?330:520),14+rnd()*20,'fill');
 function cloud(x,y,s){c.fillStyle='#fff';[[0,0,46],[46,-18,58],[100,0,46],[50,12,46]].forEach(function(p){c.beginPath();c.arc(x+p[0]*s,y+p[1]*s,p[2]*s,0,7);c.fill()})}
 cloud(110,post?100:130,post?.8:1);cloud(800,post?300:520,post?.5:.7);
 c.save();c.translate(post?930:905,post?120:150);c.rotate(18*Math.PI/180);c.fillStyle='#ff6b35';ktIco(c,'rocket-launch',0,0,post?135:190,'fill');c.restore();
 c.lineWidth=10;c.strokeStyle=NAVY;ctxRR(c,36,36,W-72,H-72,70);c.stroke();ktFrameDeco(c,W,H,o.frame);
 c.textAlign='center';c.textBaseline='alphabetic';
 function outline(tx,y,sz,fill,maxW){ktFit(c,tx,'700',sz,FF,maxW,60);c.textAlign='center';c.lineJoin='round';c.lineWidth=sz>120?20:14;c.strokeStyle='#fff';c.strokeText(tx,W/2,y);c.lineWidth=sz>120?7:5;c.strokeStyle=NAVY;c.strokeText(tx,W/2,y);c.fillStyle=fill;c.fillText(tx,W/2,y)}
 var y1=post?200:330,s1=post?96:150,y2=post?300:500,s2=post?112:170,yp=post?318:532,hp=post?54:88;
 outline(t('sh.kids.famTitle1'),y1,s1,'#e2457a',700);outline(t('sh.kids.famTitle2'),y2,s2,NAVY,860);
 c.font='700 '+Math.round(hp*.61)+'px '+FF;var yt=t('sh.kids.year'),yw=c.measureText(yt).width+76;ktShadowBox(c,W/2-yw/2,yp,yw,hp,hp/2,'#ffd54a',6,6,NAVY);c.fillStyle=NAVY;c.textAlign='center';c.fillText(yt,W/2,yp+hp*.74);
 var panH=post?186:226,panY=H-46-panH,hy=panY-(post?46:63),by=yp+hp+(post?30:50),pillH=post?56:80,pillY=hy-(post?64:105)-pillH+(post?0:0);
 var bh=Math.min(708,pillY-20-by),gap=post?14:18,tw=Math.min(204,Math.floor((bh-60-gap*2)/3)),gw=3*tw+2*gap,bw=gw+60;bh=gw+60;var bx=(W-bw)/2;
 ktShadowBox(c,bx,by,bw,bh,44,'#fffdf8',12,8,NAVY);
 if(o.fmt==='list')ktKidsRows(c,d,bx+26,by+26,bw-52,bh-52,FF);
 else d.cells.forEach(function(it,i){ktKidsTile(c,bx+30+(i%3)*(tw+gap),by+30+Math.floor(i/3)*(tw+gap),tw,it,i,o.fmt==='full',FF,.14)});
 var tx2=t('sh.kids.famCount',{done:d.n,total:d.total});c.font='700 '+(post?36:44)+'px '+FF;var pw=c.measureText(tx2).width+84,py=by+bh+(post?18:30);
 ktShadowBox(c,W/2-pw/2,py,pw,pillH,pillH/2,'#fff',5,5,NAVY);c.fillStyle=NAVY;c.textAlign='center';c.fillText(tx2,W/2,py+pillH*.69);
 c.fillStyle='#c4f0b8';c.beginPath();c.moveTo(36,hy+40);c.quadraticCurveTo(W/2,hy-(post?80:110),W-36,hy+60);c.lineTo(W-36,H-80);c.quadraticCurveTo(W-36,H-36,W-110,H-36);c.lineTo(110,H-36);c.quadraticCurveTo(36,H-36,36,H-110);c.closePath();c.fill();c.lineWidth=8;c.strokeStyle=NAVY;c.stroke();
 var an=o.stickers.map(function(s2){return s2.k}).filter(function(k){return k!=='rocket-launch'});if(!an.length)an=['cat','rabbit','dog'];
 var pos=[[140,6,'-6'],[940,6,'6'],[540,0,'0']],r=post?46:64;
 var P3=[[140,hy-(post?6:5),-6],[940,hy-(post?6:5),6],[540,hy-(post?14:13),0]];
 an.slice(0,3).forEach(function(k,i){var p=P3[i];ktSticker(c,k,p[0],p[1],r,p[2],NAVY)});
 var qh=post?158:226;ktShadowBox(c,96,panY,888,qh,44,'#fff',8,6,NAVY);
 c.textAlign='left';c.fillStyle=NAVY;c.font='700 '+(post?34:46)+'px '+FF;c.fillText(t('sh.kids.join1'),140,panY+qh*.43);c.fillStyle='#e2457a';c.font='700 '+(post?48:66)+'px '+FF;c.fillText(t('sh.kids.join2'),140,panY+qh*.82);
 var q=Math.round(qh*.82);ktQr(c,96+888-q-24,panY+(qh-q)/2,q,5,NAVY,20);
 return {cv:cv,W:W,H:H,slots:{}};
}
function ktBlock(c,x,y,w,h,fill,rot,sh,bd){c.save();c.translate(x+w/2,y+h/2);c.rotate(rot*Math.PI/180);c.fillStyle='#111';c.fillRect(-w/2+sh,-h/2+sh,w,h);c.fillStyle=fill;c.fillRect(-w/2,-h/2,w,h);if(bd){c.lineWidth=bd;c.strokeStyle='#111';c.strokeRect(-w/2,-h/2,w,h)}c.restore()}
function ktTeenBg(c,W,H,o,S,dark){
 var photo=o.style==='photo'&&o.photo;
 if(photo){var sc=Math.max(W/photo.width,H/photo.height);c.drawImage(photo,(W-photo.width*sc)/2,(H-photo.height*sc)/2,photo.width*sc,photo.height*sc);c.fillStyle=dark?'rgba(17,17,17,.88)':'rgba(241,236,221,.88)';c.fillRect(0,0,W,H)}
 else{c.fillStyle=S.bg;c.fillRect(0,0,W,H)}
 c.fillStyle=S.dot;for(var yy=7;yy<H;yy+=14)for(var xx=7;xx<W;xx+=14){c.beginPath();c.arc(xx,yy,1.8,0,7);c.fill()}
}
async function ktTeenZine(ex,o){
 var W=1080,H=SH_SIZES[o.size][1],post=H<1500,s=post?.66:1,d=await ktInfo(),cv=ktCv(W,H),c=cv.getContext('2d'),AB='"Archivo Black",sans-serif',SG='"Space Grotesk",sans-serif',SM='"Space Mono",monospace',slots={};
 var photo=o.style==='photo'&&o.photo,S=TEEN_PAL[photo?'zine':o.style]||TEEN_PAL.zine,nm=(st.owner||'').trim(),prg=o.mode==='prog',w=o.icons||'bold';if(w==='duotone')w='duotone';
 ktTeenBg(c,W,H,o,S,false);
 var sh=Math.round(96*s);c.fillStyle='#111';c.fillRect(0,0,W,sh);c.textBaseline='middle';c.textAlign='left';c.fillStyle='#ffd400';c.font='700 '+Math.round(34*s)+'px '+SM;c.fillText(t('wtr.hashtag').toUpperCase(),50,sh/2+2);c.textAlign='right';c.fillText(prg?t('sh.teen.stripDone',{n:d.n,total:d.total}).toUpperCase():t('sh.teen.stripTasks',{total:d.total}).toUpperCase(),W-50,sh/2+2);
 c.textBaseline='alphabetic';
 var ny=post?112:170,txt=(nm||'I').toUpperCase(),ns=ktFit(c,txt,'400',290*s,AB,720,100),nw=c.measureText(txt).width;
 if(nm||ex){ktBlock(c,70,ny,nw+110,ns*1.02,S.a,-2.5,Math.round(16*s),Math.round(8*s));c.save();c.translate(70+(nw+110)/2,ny+ns*.51);c.rotate(-2.5*Math.PI/180);c.fillStyle='#111';c.font='400 '+ns+'px '+AB;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,0,ns*.04);c.restore();c.textBaseline='alphabetic'}
 else slots.name={x:70,y:ny,w:W-140,h:ns*1.02,filled:false};
 var fz=Math.round(76*s),l2=t(nm||ex?(nm?'sh.teen.isReading':'sh.teen.amReading'):'sh.teen.isReading').toUpperCase(),ly=ny+ns*1.02+50*s,lh=118*s;
 c.font='400 '+fz+'px '+AB;var lw=c.measureText(l2).width+70;ktBlock(c,70,ly,lw,lh,S.l,1.5,Math.round(12*s),Math.round(7*s));c.save();c.translate(70+lw/2,ly+lh/2);c.rotate(1.5*Math.PI/180);c.fillStyle='#111';c.font='400 '+fz+'px '+AB;c.textAlign='center';c.textBaseline='middle';c.fillText(l2,0,4);c.restore();c.textBaseline='alphabetic';
 var iy=ly+lh+40*s,l3=t('sh.teen.in2027').toUpperCase(),ih=112*s;c.font='400 '+fz+'px '+AB;var iw=c.measureText(l3).width+70;ktBlock(c,70,iy,iw,ih,'#111',-1,0,0);c.save();c.translate(70+iw/2,iy+ih/2);c.rotate(-1*Math.PI/180);c.fillStyle='#fff';c.font='400 '+fz+'px '+AB;c.textAlign='center';c.textBaseline='middle';c.fillText(l3,0,4);c.restore();c.textBaseline='alphabetic';
 /* join */
 var jh=post?190:206,jy=H-64-jh,us=o.join==='us'&&joinOrigin(st),jo=joinOrigin(st);
 var y0=iy+ih+38*s,gap=Math.round(30*s),rows=Math.ceil(d.cells.length/3),tw=Math.min(222,Math.floor((jy-30*s-y0-gap*(rows-1))/rows),Math.floor((W-140-gap*2)/3)),gw=3*tw+2*gap,x0=(W-gw)/2;
 var cc=['#2d5bff','#e5287a','#111'],full=o.fmt==='full',ink=S.ink;
 d.cells.forEach(function(it,i){
  var x=x0+(i%3)*(tw+gap),y=y0+Math.floor(i/3)*(tw+gap),rot=[-1.4,0,1.4][i%3]*(i%2?-1:1),done=it.s==='done',rd=it.s==='reading',k=tw/222;
  c.save();c.translate(x+tw/2,y+tw/2);c.rotate(rot*Math.PI/180);c.translate(-tw/2,-tw/2);
  c.fillStyle='#111';c.fillRect(9*k,9*k,tw,tw);c.fillStyle=rd?'#ffd400':'#fff';c.fillRect(0,0,tw,tw);
  if(done&&it.im){c.save();c.beginPath();c.rect(5,5,tw-10,tw-10);c.clip();var sc=Math.min((tw-10)/it.im.width,(tw-10)/it.im.height);c.drawImage(it.im,tw/2-it.im.width*sc/2,tw/2-it.im.height*sc/2,it.im.width*sc,it.im.height*sc);c.restore()}
  else{
   c.fillStyle=rd?'#111':cc[i%3];ktIco(c,it.x.icon,tw/2,tw*(full?.3:.4),tw*(full?.3:.38),w);
   c.fillStyle='#111';c.textAlign='center';c.textBaseline='alphabetic';
   if(full){var fs=Math.round(tw*.105);c.font='600 '+fs+'px '+SG;wrapLabel(c,medText(it.x.name),tw-20,3).forEach(function(l,q){c.fillText(l,tw/2,tw*.55+fs+q*fs*1.15)})}
   else{ktFit(c,it.x.short,'600',Math.round(28*k),SG,tw-22,14);c.fillText(it.x.short,tw/2,tw*.84)}
  }
  c.lineWidth=6*k;c.strokeStyle='#111';c.strokeRect(0,0,tw,tw);
  if(done){var b=48*k;c.fillStyle='#ff4f9a';c.fillRect(tw-58*k,8*k,b,b);c.lineWidth=5*k;c.strokeStyle='#111';c.strokeRect(tw-58*k,8*k,b,b);c.lineCap='square';c.beginPath();c.moveTo(tw-48*k,32*k);c.lineTo(tw-38*k,43*k);c.lineTo(tw-20*k,20*k);c.stroke()}
  if(rd){c.fillStyle='#111';c.font='700 '+Math.round(22*k)+'px '+SM;var rt=t('sh.teen.reading').toUpperCase(),rw=c.measureText(rt).width+20*k;c.fillRect(0,0,rw+8*k,34*k);c.fillStyle='#ffd400';c.textAlign='left';c.fillText(rt,10*k,24*k)}
  c.restore();
 });
 [[x0+40,y0-20*s,-6],[x0+gw-170,y0-18*s,5]].forEach(function(p){c.save();c.translate(p[0]+65,p[1]+17);c.rotate(p[2]*Math.PI/180);c.fillStyle='rgba(255,212,0,.82)';c.fillRect(-65,-17,130,34);c.strokeStyle='rgba(17,17,17,.35)';c.lineWidth=2;c.strokeRect(-65,-17,130,34);c.restore()});
 var SP=[[940,ny+ns*.5+(post?10:20),86*s,10,'#ffd400'],[104,y0+tw*1.48,70*s+8,-12],[980,y0+tw*2.66,74*s+6,8]];
 o.stickers.slice(0,3).forEach(function(sk,i){var p=SP[i];ktSticker(c,sk.k,p[0],p[1],p[2],p[3],'#111')});
 ktBlock(c,70,jy,940,jh,'#fff',0,12,7);
 c.textAlign='left';c.fillStyle='#111';
 if(us){var jf=Math.round(64*s);c.font='400 '+jf+'px '+AB;var tl=t('sh.joinUs',{owner:jo.o}).toUpperCase();var yy=drawCanvasText(c,tl,110,jy+jh*.38,640,jf*1.1);c.font='600 '+Math.round(32*s)+'px '+SG;c.fillText(t('sh.readTheirs',{owner:jo.o}),112,Math.min(yy+4,jy+jh-24))}
 else{c.font='400 '+Math.round(104*s)+'px '+AB;c.fillText(t('sh.joinMe').toUpperCase(),110,jy+jh*.57);c.font='600 '+Math.round(34*s)+'px '+SG;c.fillText(t('sh.readAlong'),112,jy+jh*.82)}
 var q=Math.round(jh*.84);ktQr(c,70+940-q-26,jy+(jh-q)/2,q,6,'#111',0);
 return {cv:cv,W:W,H:H,slots:slots};
}
async function ktTeenDark(ex,o){
 var W=1080,H=SH_SIZES[o.size][1],post=H<1500,s=post?.66:1,d=await ktInfo(),cv=ktCv(W,H),c=cv.getContext('2d'),AB='"Archivo Black",sans-serif',SG='"Space Grotesk",sans-serif',SM='"Space Mono",monospace',slots={};
 var nm=(st.owner||'').trim(),prg=o.mode==='prog',w=o.icons||'bold',jo=joinOrigin(st),us=o.join==='us'&&jo;
 ktTeenBg(c,W,H,o,{bg:'#111',dot:'rgba(255,255,255,.06)'},true);
 c.fillStyle='#c3ff4d';c.fillRect(0,0,W,16);
 c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle='#c3ff4d';c.font='700 '+Math.round(34*s)+'px '+SM;var ty=post?72:100;c.fillText(t('wtr.hashtag').toUpperCase(),64,ty);
 var txt=(nm||'I').toUpperCase(),ns=ktFit(c,txt,'400',290*s,AB,760,90),nb=ty+ns*.92;
 if(nm||ex){c.fillStyle='#ffd400';c.fillText(txt,60,nb)}else slots.name={x:60,y:ty+ns*.1,w:W-200,h:ns*.9,filled:false};
 var fz=Math.round(100*s),y=nb+118*s;c.fillStyle='#fff';c.font='400 '+fz+'px '+AB;c.fillText(t(nm||!ex?'sh.teen.dIsReading':'sh.teen.dAmReading').toUpperCase(),64,y);c.fillStyle='#ff4f9a';c.fillText(t('sh.teen.dWider').toUpperCase(),64,y+108*s);
 var sy=y+108*s+54*s,big=Math.round(130*s);c.fillStyle='#c3ff4d';c.font='400 '+big+'px '+AB;
 var bigT=prg?d.n+'/'+d.total:String(d.total);c.fillText(bigT,64,sy+big*.82);var sw=c.measureText(bigT).width;
 c.fillStyle='#fff';c.font='700 '+Math.round(34*s)+'px '+SM;c.fillText(t(prg?'sh.teen.statDone':'sh.teen.statTasks').toUpperCase(),64+sw+36,sy+big*.5);c.fillText(t(prg?'sh.teen.statSoFar':'sh.teen.statToRead').toUpperCase(),64+sw+36,sy+big*.5+42*s);
 var jh=post?185:220,jy=H-70-jh,ly=sy+big*1.15,rg=Math.round(12*s),n=d.cells.length||1,rh=Math.max(34,Math.min(74,Math.floor((jy-26*s-ly+rg)/n)-rg));
 d.cells.forEach(function(it,i){
  var yy=ly+i*(rh+rg),done=it.s==='done',rd=it.s==='reading';
  c.fillStyle=done?'#c3ff4d':'#1b1b1b';c.fillRect(64,yy,W-128,rh);c.lineWidth=4;c.strokeStyle=done?'#c3ff4d':'#444';if(!done)c.setLineDash([10,8]);c.strokeRect(64,yy,W-128,rh);c.setLineDash([]);
  c.fillStyle=done?'#111':rd?'#ffd400':'#8a8a8a';ktIco(c,it.x.icon,64+rh*.6,yy+rh/2+2,rh*.54,w);
  c.textAlign='left';c.textBaseline='middle';c.fillStyle=done?'#111':'#fff';c.font='600 '+Math.round(rh*.43)+'px '+SG;c.fillText(clipTxt(o.fmt==='full'?medText(it.x.name):it.x.short,28),64+rh*1.16,yy+rh/2+1);
  var right=done?(it.b.title||''):rd?t('sh.teen.readingNow'):t('sh.teen.stillChoosing');c.textAlign='right';c.font=(done?'700':'500')+' '+Math.round(rh*.4)+'px '+SG;c.fillStyle=done?'#111':rd?'#ffd400':'#8a8a8a';
  var t2=right;while(c.measureText(t2).width>430&&t2.length>6)t2=t2.slice(0,-2);if(t2!==right)t2=t2.replace(/\s+$/,'')+'…';c.fillText(t2,W-64-24,yy+rh/2+1);c.textBaseline='alphabetic';
 });
 var SP=[[930,ty+ns*.35,84*s,10,'#fff'],[900,sy+big*.45,62*s,-10]];
 o.stickers.slice(0,2).forEach(function(sk,i){var p=SP[i];ktSticker(c,sk.k,p[0],p[1],p[2],p[3],'#fff')});
 c.fillStyle='#fff';c.fillRect(76,jy+12,W-128,jh);c.fillStyle='#ffd400';c.fillRect(64,jy,W-128,jh);c.lineWidth=7;c.strokeStyle='#fff';c.strokeRect(64,jy,W-128,jh);
 c.fillStyle='#111';c.textAlign='left';var jf=Math.round(50*s);c.font='400 '+jf+'px '+AB;
 if(us){var h2=drawCanvasText(c,t('sh.teen.joinedLine',{owner:jo.o}).toUpperCase(),100,jy+jh*.36,600,jf*1.2);c.font='400 '+jf+'px '+AB;c.fillText(t('sh.teen.joinUsWord').toUpperCase(),100,h2+4*s)}
 else{c.font='400 '+Math.round(88*s)+'px '+AB;c.fillText(t('sh.joinMe').toUpperCase(),100,jy+jh*.55);c.font='600 '+Math.round(32*s)+'px '+SG;c.fillText(t('sh.readAlong'),102,jy+jh*.8)}
 var q=Math.round(jh*.9);ktQr(c,W-64-q-10,jy+(jh-q)/2,q,6,'#111',0);
 return {cv:cv,W:W,H:H,slots:slots};
}
async function ktDraw(ex){
 var o=SH;await ktFonts(o);
 if(st.kind==='kids'){
  var nm=(st.owner||'').trim();
  if(o.who==='child'&&(nm||!ex))return ktKidsAbout(ex,o);
  return ktKidsFamily(o);
 }
 return o.fmt==='list'?ktTeenDark(ex,o):ktTeenZine(ex,o);
}
function shChipVal(k){
 var kd=st.kind==='kids',tn=st.kind==='teen';
 if(k==='fmt')return t('sh.formats.'+SH.fmt);
 if(k==='size')return t('sh.sizes.'+SH.size);
 if(k==='style')return kd?t('sh.kids.themes.'+SH.style):tn?(SH.fmt==='list'?t('sh.teen.looks.dark'):SH.style==='photo'?t('sh.styles.photo'):t('sh.teen.palettes.'+SH.style)):t('sh.styles.'+SH.style);
 var jo=joinOrigin(st);return SH.join==='us'&&jo?t('sh.joinUsChip'):t('sh.joinMe');
}
function shChips(){
 var jo=joinOrigin(st),ks=[['fmt','sh.chipFormat'],['size','sh.chipSize'],['style','sh.chipStyle']];
 if(jo&&st.kind!=='kids')ks.push(['join','sh.chipJoin']);
 return ks.map(function(c){return '<button class="shchip" data-sh="chip" data-k="'+c[0]+'"><small>'+esc(t(c[1]))+'</small><b id="shv-'+c[0]+'">'+esc(shChipVal(c[0]))+'</b>'+icb('caret-down')+'</button>'}).join('');
}
function sShare(){
 if(!SH)shReset();
 var kd=st.kind==='kids',h=top(t('sh.title'),'#/card'),dim=SH_SIZES[SH.size];
 if(kd){var cn=(st.owner||'').trim();h+='<div class="shwho"><div class="tgl" role="tablist"><button role="tab" class="'+(SH.who==='child'?'on':'')+'" data-sh="who" data-v="child">'+esc(cn?t('sh.kids.aboutName',{name:cn}):t('sh.kids.aboutMe'))+'</button><button role="tab" class="'+(SH.who==='family'?'on':'')+'" data-sh="who" data-v="family">'+esc(t('sh.kids.family'))+'</button></div></div>'}
 if(!kd&&shProgressOn()&&doneIds(st).length)h+='<div class="shsw" role="tablist"><button role="tab" class="'+(SH.mode==='start'?'on':'')+'" data-sh="mode" data-v="start">'+esc(t('sh.starting'))+'</button><button role="tab" class="'+(SH.mode==='prog'?'on':'')+'" data-sh="mode" data-v="prog">'+esc(t('sh.progress'))+'</button></div>';
 h+='<p class="shhint" id="shhint" hidden>'+esc(t(st.kind==='teen'?'sh.teen.hintName':kd?'sh.kids.hintName':'sh.hintBoxes'))+'</p>';
 h+='<div class="shw" id="shw" style="aspect-ratio:'+dim[0]+'/'+dim[1]+'"><canvas id="sc" width="'+dim[0]+'" height="'+dim[1]+'"></canvas><div class="sho" id="sho"></div></div>';
 if(kd)h+='<p class="shpriv">'+ic('shield-check')+'<span>'+esc(t('sh.kids.privacy'))+'</span></p>';
 h+='<div class="shchips" id="shchips">'+shChips()+'</div>';
 h+='<button class="cta shgo" data-sh="share">'+ic('share-network')+esc(t('sh.share'))+'</button>';
 if(kd)h+='<div class="shmore"><button class="shmb" data-sh="more">'+esc(t('sh.more'))+'</button></div>';
 else h+='<div class="shrow"><button class="shgr" data-sh="gr">'+ic('goodreads-logo')+esc(t('sh.goodreads'))+'</button><button class="shmb" data-sh="more">'+esc(t('sh.more'))+'</button></div>';

 return h+shareLinks()+nav('progress');
}
/* the picture on screen: draw, then place the red boxes, filled-in hit areas and stickers over it */
async function shRender(){
 var cv=document.getElementById('sc');if(!cv||!SH)return;var tok=++SH.tok;
 var r;try{r=await shDraw(false)}catch(e){console.error(e);return}
 if(!SH||tok!==SH.tok)return;cv=document.getElementById('sc');if(!cv)return;
 cv.width=r.W;cv.height=r.H;cv.getContext('2d').drawImage(r.cv,0,0);
 var w=document.getElementById('shw');w.style.aspectRatio=r.W+'/'+r.H;
 var fo=firstUpOf(st),h='',pc=function(v,tot){return (100*v/tot).toFixed(3)+'%'};
 function box(k,sl,label,filled){return '<button class="shph'+(filled?' on':'')+'" data-sh="'+k+'" style="left:'+pc(sl.x,r.W)+';top:'+pc(sl.y,r.H)+';width:'+pc(sl.w,r.W)+';height:'+pc(sl.h,r.H)+'" aria-label="'+esc(label)+'">'+(filled?'':ic('pencil-simple')+'<span>'+esc(label)+'</span>')+'</button>'}
 if(r.slots.name)h+=box('name',r.slots.name,t(st.kind==='kids'?'sh.kids.tapName':'sh.addName'),r.slots.name.filled);
 if(r.slots.first)h+=box('first',r.slots.first,t('sh.addFirst'),r.slots.first.filled);
 if(!young())SH.stickers.forEach(function(s2,i){h+='<button class="shst" data-i="'+i+'" style="left:'+(s2.x*100).toFixed(2)+'%;top:'+(s2.y*100).toFixed(2)+'%" aria-label="'+esc(t('sh.stickerNames.'+s2.k))+'">'+ic(s2.k)+'</button>'});
 document.getElementById('sho').innerHTML=h;
 var hint=document.getElementById('shhint');if(hint)hint.hidden=!((r.slots.name&&!r.slots.name.filled)||(r.slots.first&&!r.slots.first.filled));
 var stc=SH_STYLES[SH.style];w.style.setProperty('--stk',(stc&&stc.acc)||'#b3261e');
}
function shRefreshChips(){var c=document.getElementById('shchips');if(c)c.innerHTML=shChips()}
async function shExport(){var r=await shDraw(true);return new Promise(function(res){r.cv.toBlob(function(b){res({blob:b,w:r.W,h:r.H})},'image/png')})}
async function shShare(){
 if(!SH)return;track('share',{where:'challenge-one-screen'});
 var ex=await shExport();if(!ex.blob){toast(t('share.failed'));return}
 var link=shLink(),f=new File([ex.blob],'my-2027-reading-challenge.png',{type:'image/png'});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:t(st.kind==='kids'?'sh.kids.message':'sh.message'),url:link});toast(t('share.shared'));return}}catch(e){if(e&&e.name==='AbortError')return}
 dlBlob(ex.blob,f.name);toast(t('share.downloaded'));
}
function shSheetHtml(k){
 var jo=joinOrigin(st);
 function opts(group,list,cur,label){return '<div class="shopts">'+list.map(function(v){return '<button class="shopt'+(cur===v?' on':'')+'" data-sh="opt" data-g="'+group+'" data-v="'+v+'">'+esc(label(v))+'</button>'}).join('')+'</div>'}
 if(k==='fmt'||k==='size')return '<h3>'+esc(t('sh.sheetFormat'))+'</h3>'+opts('fmt',['compact','full','list'],SH.fmt,function(v){return t(st.kind==='kids'?'sh.kids.formats.'+v:'sh.formats.'+v)})+'<h3>'+esc(t('sh.sheetSize'))+'</h3>'+opts('size',['story','post'],SH.size,function(v){return t('sh.sizesLong.'+v)})+'<button class="cta" data-sh="done">'+esc(t('sh.done'))+'</button>';
 if(k==='join')return '<h3>'+esc(t('sh.sheetJoin'))+'</h3><button class="shjo'+(SH.join==='us'?' on':'')+'" data-sh="opt" data-g="join" data-v="us">'+ic('users-three')+'<span><b>'+esc(t('sh.joinUs',{owner:jo.o}))+'</b><small>'+esc(t('sh.joinUsNote',{owner:jo.o}))+'</small></span></button><button class="shjo'+(SH.join==='me'?' on':'')+'" data-sh="opt" data-g="join" data-v="me">'+ic('user')+'<span><b>'+esc(t('sh.joinMe'))+'</b><small>'+esc(t('sh.joinMeNote'))+'</small></span></button><button class="cta" data-sh="done">'+esc(t('sh.done'))+'</button>';
 if(young())return ktStyleSheet();
 var sw=Object.keys(SH_STYLES).map(function(v){var S=SH_STYLES[v],bg=Array.isArray(S.bg)?'linear-gradient('+S.bg[0]+','+S.bg[1]+')':S.bg;return '<button class="shsw2'+(SH.style===v?' on':'')+'" data-sh="opt" data-g="style" data-v="'+v+'"><i style="background:'+bg+';border-color:'+S.acc+'"><u style="background:'+S.acc+'"></u></i><span>'+esc(t('sh.styles.'+v))+'</span></button>'}).join('');
 return '<h3>'+esc(t('sh.sheetStyle'))+'</h3><div class="shswl">'+sw+'</div><label class="shphoto'+(SH.style==='photo'?' on':'')+'">'+ic('image')+'<span><b>'+esc(t('sh.ownPhoto'))+'</b><small>'+esc(t('sh.ownPhotoNote'))+'</small></span><input type="file" accept="image/*" id="shfile" hidden></label><div class="shsth">'+esc(t('sh.icons'))+'</div>'+opts('icons',SH_ICONS,SH.icons,function(v){return t('sh.iconW.'+v)})+'<div class="shsth">'+esc(t('sh.stickers'))+'</div><div class="shstl">'+SH_STICKERS.map(function(v){return '<button data-sh="addst" data-v="'+v+'" aria-label="'+esc(t('sh.stickerNames.'+v))+'">'+ic(v)+'</button>'}).join('')+'</div><p class="shnote">'+esc(t('sh.stickerHint'))+'</p><button class="cta" data-sh="done">'+esc(t('sh.done'))+'</button>';
}
function ktStyleSheet(){
 var kd=st.kind==='kids',list=kd?KIDS_STICKERS:TEEN_STICKERS;
 function opts(group,l,cur,label){return '<div class="shopts">'+l.map(function(v){return '<button class="shopt'+(cur===v?' on':'')+'" data-sh="opt" data-g="'+group+'" data-v="'+v+'">'+esc(label(v))+'</button>'}).join('')+'</div>'}
 function sw(v,bg,ac){return '<button class="shsw2'+(SH.style===v?' on':'')+'" data-sh="opt" data-g="style" data-v="'+v+'"><i style="background:'+bg+';border-color:'+ac+'"><u style="background:'+ac+'"></u></i><span>'+esc(t(kd?'sh.kids.themes.'+v:'sh.teen.palettes.'+v))+'</span></button>'}
 var stk='<div class="shsth">'+esc(t('sh.stickers'))+'</div><div class="shstl2">'+list.map(function(v){var on=SH.stickers.some(function(q){return q.k===v});return '<button class="'+(on?'on':'')+'" data-sh="addst" data-v="'+v+'" style="color:'+(KT_SCOL[v]||'#111')+'" aria-label="'+esc(t('sh.stickerNames.'+v))+'">'+ic(v)+'</button>'}).join('')+'</div>';
 var h;
 if(kd){
  h='<h3>'+esc(t('sh.sheetStyle'))+'</h3><div class="shswl">'+Object.keys(KT_THEME_UI).map(function(v){return sw(v,KT_THEME_UI[v][0],KT_THEME_UI[v][1])}).join('')+'</div>'+stk+'<div class="shsth">'+esc(t('sh.kids.frame'))+'</div>'+opts('frame',['dots','stars','animals','rockets'],SH.frame,function(v){return t('sh.kids.frames.'+v)})+'<div class="shpriv2">'+ic('camera-slash')+'<span>'+esc(t('sh.kids.privacy'))+'</span></div>';
 }else{
  h='<h3>'+esc(t('sh.sheetStyle'))+'</h3><div class="shopts"><button class="shopt'+(SH.fmt!=='list'?' on':'')+'" data-sh="look" data-v="zine">'+esc(t('sh.teen.looks.zine'))+'</button><button class="shopt'+(SH.fmt==='list'?' on':'')+'" data-sh="look" data-v="dark">'+esc(t('sh.teen.looks.dark'))+'</button></div>';
  if(SH.fmt!=='list')h+='<div class="shsth">'+esc(t('sh.teen.palette'))+'</div><div class="shswl">'+Object.keys(TEEN_UI).map(function(v){return sw(v,TEEN_UI[v][0],TEEN_UI[v][1])}).join('')+'</div>';
  h+=stk+'<div class="shsth">'+esc(t('sh.icons'))+'</div>'+opts('icons',SH_ICONS,SH.icons,function(v){return t('sh.iconW.'+v)})+'<label class="shphoto'+(SH.style==='photo'?' on':'')+'" style="margin-top:12px">'+ic('image')+'<span><b>'+esc(t('sh.ownPhoto'))+'</b><small>'+esc(t('sh.ownPhotoNote'))+'</small></span><input type="file" accept="image/*" id="shfile" hidden></label>';
 }
 return h+'<button class="cta" data-sh="done">'+esc(t('sh.done'))+'</button>';
}
function shOpenSheet(k){
 var e=openSheet(shSheetHtml(k),function(e){
  var f=e.querySelector('#shfile');if(f)f.onchange=function(){
   var file=f.files&&f.files[0];if(!file)return;var rd=new FileReader();
   rd.onload=function(){var im=new Image();im.onload=function(){SH.photo=im;SH.style='photo';closeSheet();shRefreshChips();shRender()};im.onerror=function(){toast(t('sh.photoFail'))};im.src=rd.result};
   rd.onerror=function(){toast(t('sh.photoFail'))};rd.readAsDataURL(file);
  };
 });
 e.querySelector('.sheet').classList.add('shsheet');
}
function shNameSheet(){
 var nk=st.kind==='kids'?'sh.kids.':st.kind==='teen'?'sh.teen.':'sh.';openSheet('<h3>'+esc(t(nk+'nameTitle'))+'</h3><input class="in" id="shnm" maxlength="24" autocomplete="given-name" value="'+esc(st.owner||'')+'" placeholder="'+esc(t(nk+'namePh'))+'" aria-label="'+esc(t(nk+'nameTitle'))+'"><button class="cta" data-sh="namesave">'+esc(t('sh.save'))+'</button><button class="cta ghost" data-sh="done">'+esc(t('sh.skip'))+'</button>',function(e){var i=e.querySelector('#shnm');setTimeout(function(){i.focus()},50);i.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();shSaveName(i.value)}}});
}
function shSaveName(v){shSetName(v);closeSheet();shRefreshChips();shRender()}
/* first book: pick a task, then a book for it. The book becomes that task's main pick and the First up marker. */
var shFirst={id:'',q:'',res:null,busy:false,err:false};
function shFirstSheet(){
 var ids=myTaskIds().filter(function(id){return bookStatus(id)!=='done'}),h;
 if(!shFirst.id){
  h='<h3>'+esc(t('sh.firstTitle'))+'</h3><p class="shnote">'+esc(t('sh.firstTask'))+'</p><div class="atl">'+ids.map(function(id){var y=tk(id);return '<button class="atr" data-sh="fpt" data-id="'+esc(id)+'">'+ic(y.icon)+'<span class="atn"><b>'+esc(y.short)+'</b></span>'+icb('caret-right','ar')+'</button>'}).join('')+'</div>';
 }else{
  var x=tk(shFirst.id),rows='',sg=(x.suggest||[]).map(function(g){return RB[g]?{title:RB[g].title,author:RB[g].author,isbn:RB[g].isbn,cover:grUrl(RB[g].cover),gr:g}:null}).filter(Boolean),pl=(POP&&POP[x.id]||[]).filter(function(b){return b&&b.title}).map(function(b){return {title:b.title,author:b.author,isbn:b.isbn,cover:popImg(b)}});
  var list=sg.concat(pl).slice(0,6);
  list.forEach(function(b,i){rows+='<button class="hit" data-sh="fpb" data-s="'+i+'">'+coverImg(b.cover,b.title)+'<span><b>'+esc(b.title)+'</b><span>'+esc(b.author||'')+'</span></span></button>'});
  shFirst.list=list;
  var res='';if(shFirst.busy)res='<p class="shnote">'+esc(t('add.searching'))+'</p>';else if(shFirst.err)res='<p class="shnote">'+esc(t('sh.firstOffline'))+'</p>';else if(shFirst.res)res=shFirst.res.length?shFirst.res.map(function(r,i){return '<button class="hit" data-sh="fpr" data-s="'+i+'">'+(r.cover?'<img alt="" loading="lazy" src="'+coverUrl(r.cover,'M')+'" onerror="this.remove()">':'<span class="nc tt"><span>'+esc(r.title)+'</span></span>')+'<span><b>'+esc(r.title)+'</b><span>'+esc(r.author||'')+'</span></span></button>'}).join(''):'<p class="shnote">'+esc(t('sh.firstNone'))+'</p>';
  h='<button class="shback" data-sh="fpback">'+icb('caret-left')+esc(t('sh.firstBack'))+'</button><h3>'+esc(x.short)+'</h3>'+(rows?'<div class="shsth">'+esc(t('sh.firstSuggest'))+'</div><div class="sgl">'+rows+'</div>':'')+'<div class="shsth">'+esc(t('sh.firstSearch'))+'</div><div class="field sq"><input id="shfq" type="search" enterkeyhint="search" placeholder="'+esc(t('add.placeholder'))+'" value="'+esc(shFirst.q)+'"><button data-sh="fpfind">'+esc(t('sh.firstFind'))+'</button></div><div class="sgl">'+res+'</div>';
 }
 var e=openSheet(h,function(e){var q=e.querySelector('#shfq');if(q)q.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();shFirstFind(q.value)}}});
 e.querySelector('.sheet').classList.add('shsheet');
}
function shFirstFind(q){
 q=(q||'').trim();if(!q)return;shFirst.q=q;shFirst.busy=true;shFirst.err=false;shFirst.res=null;shFirstSheet();
 fetch('https://openlibrary.org/search.json?limit=6&fields=title,author_name,cover_i&q='+encodeURIComponent(q)).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  shFirst.res=(j.docs||[]).map(function(d){return {title:d.title,author:(d.author_name||[])[0]||'',cover:d.cover_i||0}});shFirst.busy=false;if(sheetEl)shFirstSheet();
 }).catch(function(){shFirst.busy=false;shFirst.err=true;if(sheetEl)shFirstSheet()});
}
function shSetFirst(id,bk){
 if(st&&!prizeOk(id,bk)){prizeBlock(id,bk);return}
 resolveBook(bk).then(function(book){
  if(!st)return;
  var prev=st.books[id],nb=plain(book);
  if(!prev)addWant(id,book);
  else if(!sameBk(prev,nb)){var m=moreOf(id).filter(function(q){return !sameBk(q,nb)});if(prev.status!=='done')m.unshift(plain(prev));var b2=Object.assign({},nb,{stars:0,date:'',status:prev.status==='reading'?'reading':'want',since:prev.status==='reading'?prev.since||today():''});if(m.length)b2.more=m;st.books[id]=b2}
  st.firstUp=id;save();fillIsbns();closeSheet();shFirst={id:'',q:'',res:null,busy:false,err:false};toast(t('sh.firstSet'));shRender();
 });
}
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-sh]');if(!b||!SH)return;e.preventDefault();var a=b.dataset.sh,d=b.dataset;
 if(a==='share'){shShare();return}
 if(a==='who'){SH.who=d.v;render();return}
 if(a==='look'){SH.fmt=d.v==='dark'?'list':(SH.fmt==='list'?'compact':SH.fmt);shRefreshChips();closeSheet();shOpenSheet('style');shRender();return}
 if(a==='mprint'){closeSheet();if(st.kind==='kids')location.href='kids/index.html';else location.hash='#/print';return}
 if(a==='more'){var em=openSheet('<h3>'+esc(t('sh.moreTitle'))+'</h3>'+(young()?'<button class="shjo" data-sh="mprint">'+ic('printer')+'<span><b>'+esc(t('sh.print'))+'</b></span></button>':'')+'<button class="shjo" data-sh="mdl">'+ic('download-simple')+'<span><b>'+esc(t('share.download'))+'</b></span></button><button class="shjo" data-sh="mcopy">'+ic('link')+'<span><b>'+esc(t('share.copyLink'))+'</b></span></button><button class="cta ghost" data-sh="done">'+esc(t('sh.done'))+'</button>');em.querySelector('.sheet').classList.add('shsheet');return}
 if(a==='mdl'){closeSheet();doDownload();return}
 if(a==='mcopy'){copyText(buildLink(st,true)).then(function(ok){closeSheet();toast(ok?t('share.copied'):t('share.failed'))});return}
 if(a==='gr'){try{window.open(t('links.group'),'_blank','noopener')}catch(x){}copyText(grPost()).then(function(ok){toast(ok?t('sh.grToast'):t('share.failed'))});return}
 if(a==='mode'){SH.mode=d.v;render();return}
 if(a==='chip'){shOpenSheet(d.k);return}
 if(a==='done'){closeSheet();return}
 if(a==='opt'){
  var g=d.g;SH[g]=d.v;if(g==='style'&&d.v!=='photo')SH.photo=null;
  var sh=document.querySelector('.shsheet');if(sh){[].forEach.call(sh.querySelectorAll('[data-g="'+g+'"]'),function(x){x.classList.toggle('on',x.dataset.v===d.v)});var pl=sh.querySelector('.shphoto');if(pl)pl.classList.toggle('on',SH.style==='photo')}
  shRefreshChips();shRender();return;
 }
 if(a==='addst'&&young()){var ix=-1;SH.stickers.forEach(function(q,i){if(q.k===d.v)ix=i});var mx=st.kind==='kids'?4:3;if(ix>=0)SH.stickers.splice(ix,1);else if(SH.stickers.length>=mx){toast(t('sh.stickerLimit'));return}else SH.stickers.push({k:d.v});b.classList.toggle('on',ix<0);shRender();return}
 if(a==='addst'){if(SH.stickers.length>=6){toast(t('sh.stickerLimit'));return}var n=SH.stickers.length;SH.stickers.push({k:d.v,x:.28+(n%3)*.22,y:.5+Math.floor(n/3)*.12});shRender();return}
 if(a==='name'){shNameSheet();return}
 if(a==='namesave'){shSaveName(document.getElementById('shnm').value);return}
 if(a==='first'){shFirst={id:'',q:'',res:null,busy:false,err:false};shFirstSheet();return}
 if(a==='fpt'){shFirst.id=d.id;shFirst.q='';shFirst.res=null;shFirstSheet();return}
 if(a==='fpback'){shFirst.id='';shFirstSheet();return}
 if(a==='fpfind'){shFirstFind(document.getElementById('shfq').value);return}
 if(a==='fpb'){var bk=shFirst.list[Number(d.s)];if(bk)shSetFirst(shFirst.id,{title:bk.title,author:bk.author,isbn:bk.isbn,coverUrl:bk.cover});return}
 if(a==='fpr'){var r=shFirst.res[Number(d.s)];if(r)shSetFirst(shFirst.id,{title:r.title,author:r.author,coverId:r.cover||0});return}
});
/* stickers: drag to move, tap to remove */
document.addEventListener('pointerdown',function(e){
 var el=e.target.closest&&e.target.closest('.shst');if(!el||!SH)return;
 var w=document.getElementById('shw'),rc=w.getBoundingClientRect(),i=Number(el.dataset.i),s=SH.stickers[i],x0=e.clientX,y0=e.clientY,moved=false;
 el.setPointerCapture&&el.setPointerCapture(e.pointerId);
 function mv(ev){var dx=ev.clientX-x0,dy=ev.clientY-y0;if(Math.abs(dx)+Math.abs(dy)>6)moved=true;if(!moved)return;s.x=Math.min(.95,Math.max(.05,(ev.clientX-rc.left)/rc.width));s.y=Math.min(.95,Math.max(.05,(ev.clientY-rc.top)/rc.height));el.style.left=(s.x*100)+'%';el.style.top=(s.y*100)+'%'}
 function up(){el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);if(!moved){SH.stickers.splice(i,1);shRender()}}
 el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);e.preventDefault();
});
function canvasBlob(cv){return new Promise(function(r){cv.toBlob(r,'image/png')})}
async function copyText(s){try{await navigator.clipboard.writeText(s);return true}catch(e){try{var ta=document.createElement('textarea');ta.value=s;document.body.appendChild(ta);ta.select();var ok=document.execCommand('copy');ta.remove();return ok}catch(e2){return false}}}
function dlBlob(b,name){var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(a.href)},500)}
async function certCanvas(){
 var P=prog(st),c=certData(P),W=1240,H=1754,cv=document.createElement('canvas');cv.width=W;cv.height=H;var x=cv.getContext('2d');
 try{await document.fonts.load('600 80px Newsreader');await document.fonts.load('italic 600 80px Newsreader')}catch(e){}
 var dark=false;
 var fr=drawFrame(x,W,H,frameKind()),sc=Math.min((fr.bottom-fr.top)/1360,(fr.right-fr.left)/1000,1);x.save();x.translate(W/2,fr.top);x.scale(sc,sc);x.translate(-W/2,-200);
 x.textAlign='center';
 x.fillStyle=dark?'#e9c46a':'#b3261e';x.font='800 30px Inter,sans-serif';x.fillText(t('cert.kicker').toUpperCase().split('').join(' '),W/2,230);
 x.fillStyle=dark?'#fff':'#1d1b19';x.font='600 84px Newsreader,serif';var yy=drawCanvasText(x,c.head,W/2,360,W-300,92);
 if(c.cls!=='riku'){x.fillStyle=dark?'#e6dcc6':'#3d3a35';x.font='400 40px Newsreader,serif';x.fillText(t('cert.record'),W/2,yy+40);yy+=40}
 x.fillStyle=dark?'#fff':'#b3261e';x.font='italic 600 120px Newsreader,serif';var fs=120;while(x.measureText(c.n).width>W-260&&fs>40){fs-=6;x.font='italic 600 '+fs+'px Newsreader,serif'}x.fillText(c.n,W/2,yy+150);
 x.fillStyle=dark?'#e6dcc6':'#3d3a35';x.font='400 44px Newsreader,serif';yy=drawCanvasText(x,c.line,W/2,yy+270,W-400,62);
 if(c.cls==='riku'){
  var L2=P.L,rows2=Math.ceil(L2.cells.length/L2.cols),tg=10,tw=Math.min(110,Math.floor((W-420-tg*(L2.cols-1))/L2.cols)),gw2=L2.cols*tw+(L2.cols-1)*tg;
  await drawCardOnCanvas(x,st,P,Math.round((W-gw2)/2),yy+40,tw,tg);yy+=40+rows2*(tw+tg);
 }
 if(c.seal){x.fillStyle='#e9c46a';x.beginPath();x.arc(W/2,yy+130,100,0,7);x.fill();x.fillStyle='#1d1b19';x.font='800 24px Inter,sans-serif';x.fillText(c.seal,W/2,yy+138)}
 var sy=H-260;x.fillStyle=dark?'#fff':'#1d1b19';x.font='italic 600 44px Newsreader,serif';x.fillText(t('app.signature'),330,sy);x.fillText(fmtDate(lastDate()),W-330,sy);
 x.fillStyle=dark?'#bfb39a':'#6b665f';x.font='600 26px Inter,sans-serif';x.fillText(c.cls==='riku'?t('cert.rikuSigned'):t('app.host'),330,sy+50);x.fillText(t('cert.dateLabel'),W-330,sy+50);
 x.strokeStyle='#c9a24a';x.lineWidth=2;[330,W-330].forEach(function(cx){x.beginPath();x.moveTo(cx-200,sy+14);x.lineTo(cx+200,sy+14);x.stroke()});
 x.restore();
 return cv;
}

/* ---------- router ---------- */
function render(){
 if(!COPY||!CH||!TASKS)return;
 var h=location.hash||'#/',parts=h.slice(2).split('/'),r=parts[0]||'',arg=parts.slice(1).join('/'),html='';
 var bv=document.querySelector('.sitebar .bv');if(bv)bv.hidden=!(r==='riku'||r==='vote');
 document.body.classList.remove('printcert');if(r!=='share')SH=null;if(r!=='library'){editLib=false;ownLib=false;libTab='adult';if(rkLib){rkLib=false;draft=rkPrevDraft;rkPrevDraft=null}}
 document.body.classList.toggle('teenmode',!!st&&st.kind==='teen'&&(['card','list','progress','task','add','finish','share','signin'].indexOf(r)>=0||(r==='library'&&editLib)||(r==='sizes'&&arg==='edit')));
 document.body.classList.toggle('kidsmode',!!st&&st.kind==='kids'&&(['card','list','progress','task','add','finish','share','signin'].indexOf(r)>=0||(r==='library'&&editLib)||(r==='sizes'&&arg==='edit')));
 var kb2=document.querySelector('.sitebar .bk2');if(kb2)kb2.hidden=document.body.classList.contains('teenmode');
 var needs=['card','list','progress','task','add','finish','certificate','print','share','profile','winners'];
 if(needs.indexOf(r)>=0&&!st){location.replace('#/');return}
 if(r!=='sizes'&&r!=='make')sizesOwnFirst=false;
 switch(r){
  case '':html=sStart();break;
  case 'sizes':html=sSizes();break;
  case 'start':html=sStart();setTimeout(function(){startRoute(arg)},0);break;
  case 'rules':html=sRules();break;
  case 'make':if(arg==='guided'){html=sMake();break}if(arg==='size'){if(!draft)newDraft();html=sStart();setTimeout(function(){sizeSel='own';location.replace('#/sizes')},0);break}html=sStart();setTimeout(function(){newDraft();sizesOwnFirst=!pendAdd;sizeSel=pendAdd?'12':'own';location.replace('#/sizes')},0);break;
  case 'library':html=sLibrary();break;
  case 'card':st.view='card';save();html=sCard();break;
  case 'list':st.view='list';save();html=sList();break;
  case 'progress':html=sProgress();break;
  case 'profile':html=sProfile();break;
  case 'task':html=sTask(arg);break;
  case 'add':html=sAdd(arg);break;
  case 'share':html=sShare();break;
  case 'finish':html=sFinish();break;
  case 'certificate':html=sCert();break;
  case 'print':html=sPrint();break;
  case 'vote':html=sVote(arg);break;
  case 'riku':friend={v:1,k:'riku',o:'Riku',m:CH.riku.main,a:[],d:{}};html=sRiku();break;
  case 'signin':html=sSignin(arg);break;
  case 'wall':html=sWall();break;
  case 'library-challenges':html=sLibCh(arg);break;
  case 'watchlist':html=sWatchlist();break;
  case 'notify':html=sNotify();break;
  case 'reviews':html=sReviews();break;
  case 'rkedit':html=sRkEdit(arg);break;
  case 'winners':html=sWinners(arg);break;
  case 'join':
   try{friend=b64d(arg);if(!friend||!Array.isArray(friend.m))throw 0;html=friendHtml(friend)}catch(e){friend=null;html=top(t('app.title'))+'<p class="msg">'+esc(t('join.bad'))+'</p><a class="cta" href="#/">'+esc(t('app.home'))+'</a>'}
   break;
  default:html=sStart();
 }
 app.innerHTML=html;ownerUi();if(r==='winners')winBind();
 if(r==='profile')fillIsbns();
 spines();wlDecorate();
 if(r==='add'&&addS&&addS.auto){addS.auto=false;search()}
 if(r==='share')initShare();
 if(r==='vote'&&arg.indexOf('done')===0){var vc=document.getElementById('vc');if(vc)drawVote(vc,arg.split('/')[1]||openPolls().slice(-1)[0])}
 if(r==='library'){var q=document.getElementById('libq');if(q&&libQ)q.focus()}
 if(draft&&(r==='library'||r==='make'))persistDraft();
}
var lastRoute='';
function closeOverlays(){[].slice.call(document.querySelectorAll('.dim')).forEach(function(e){e.remove()});closeSheet();fromStart=false;if(Date.now()-(toast.at||0)>500)hideToasts()}
function onHash(){var r=location.hash;if(r!==lastRoute){lastRoute=r;if(flashFor&&r!==flashFor){flashMsg='';flashFor=''}closeOverlays();if(!/^#\/notify/.test(r))ntfP=null;panelId=null;if(!/^#\/add\//.test(r))addS=null;if(r==='#/sizes/edit'&&st&&(st.kind==='kids'||st.kind==='teen'))ksSel=SIZES.indexOf(st.main.length)>=0?st.main.length:12;
 if(r==='#/sizes/edit'&&st&&st.kind!=='kids'&&st.kind!=='teen'){if(SIZES.indexOf(st.main.length)>=0)ownSel=st.main.length;sizeSel=CH[st.kind]&&st.kind!=='kids'?st.kind:'own'}window.scrollTo(0,0);track('page_view',{page_path:r||'#/'})}render()}
async function initShare(){
 var cv=document.getElementById('sc');if(!cv)return;
 if(SH){shRender();return}
 try{await drawShare(cv)}catch(e){console.error(e)}
}

/* ---------- challenge library, several challenges, notifications ---------- */
function rj(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function wj(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var MKEY='wm-challenge-2027-more';
function newCid(){return 'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function loadMore(){var m=rj(MKEY);return m&&Array.isArray(m.order)&&m.items&&typeof m.items==='object'?m:{order:[],items:{}}}
function saveMore(){try{if(more.order.length>1)localStorage.setItem(MKEY,JSON.stringify(more));else localStorage.removeItem(MKEY)}catch(e){}}
function normMulti(){
 if(!st)return;
 if(!st.cid)st.cid=newCid();
 delete more.items[st.cid];
 more.order=more.order.filter(function(c,i,a){return a.indexOf(c)===i&&(c===st.cid||(more.items[c]&&more.items[c].v===1))});
 if(more.order.indexOf(st.cid)<0)more.order.unshift(st.cid);
}
function allStates(){return more.order.map(function(c){return st&&c===st.cid?st:more.items[c]}).filter(Boolean)}
function otherStates(){return st?more.order.filter(function(c){return c!==st.cid}).map(function(c){return more.items[c]}).filter(Boolean):[]}
function withState(s,fn){var o=st;st=s;try{return fn()}finally{st=o}}
function pillLabel(s){
 if(s.kind==='riku')return s.name&&s.name!==COPY.names.riku?s.name:t('names.basedRiku');
 if(s.kind==='friend'&&s.name)return s.name;
 if(s.kind==='mirage'&&isMirageList(s))return COPY.names.mirage;
 if(s.kind==='kids')return COPY.names.kids;
 return t('multi.mine');
}
function swHtml(){
 if(!st||more.order.length<2)return '';
 return '<div class="swp noprint" role="group" aria-label="'+esc(t('multi.switchLabel'))+'">'+allStates().map(function(s){var on=s.cid===st.cid;return '<button type="button" data-act="sw" data-cid="'+esc(s.cid)+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'">'+esc(pillLabel(s))+'</button>'}).join('')+'</div>';
}
function switchTo(cid){
 if(!st||cid===st.cid||!more.items[cid])return;
 var nx=more.items[cid];more.items[st.cid]=st;delete more.items[cid];st=nx;
 st.main=(st.main||[]).filter(tk);st.adv=(st.adv||[]).filter(tk);
 panelId=null;addS=null;save();render();
}
function findJoined(p,libId){
 var r=null;
 allStates().forEach(function(s){if(r)return;if(libId?s.lib===libId:(['riku','mirage','12','6'].indexOf(p.k)>=0&&s.kind===p.k&&!s.lib))r=s});
 return r;
}
function regOwn(p){if(p.w&&typeof p.w==='object')Object.keys(p.w).forEach(function(id){var a=p.w[id];if(/^own-[a-z0-9]+$/.test(id)&&Array.isArray(a)&&a[0])OWNX[id]={name:String(a[0]).slice(0,60),icon:/^[a-z-]{2,30}$/.test(a[1])?a[1]:'pencil-simple'}})}
function joinLabel(p){
 var k=p.y?'teen':p.k;
 if(['riku','mirage','12','6','kids'].indexOf(k)>=0)return COPY.names[k];
 if(k==='teen')return t('teen.cardTitle');
 return t('names.friend',{owner:p.o||t('names.anonOwner')});
}
function askBoth(label,cb){
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true" aria-label="'+esc(t('multi.title'))+'"><h4>'+esc(t('multi.title'))+'</h4><p>'+esc(t('multi.line',{name:label}))+'</p><button class="eq" data-m="both">'+esc(t('multi.both'))+'</button><button class="eq" data-m="replace">'+esc(t('multi.replace'))+'</button><button class="eq" data-m="keep">'+esc(t('multi.keep'))+'</button></div>';
 document.body.appendChild(e);
 [].forEach.call(e.querySelectorAll('[data-m]'),function(b){b.onclick=function(){e.remove();cb(b.getAttribute('data-m'))}});
}
/* Every way of joining a list (a friend link, Riku's list, the Mirage Challenge, the library) goes through here. */
function joinFlow(p){
 regOwn(p);
 var libId=p.lib||'',label=joinLabel(p);
 var kind=p.y?'teen':['riku','mirage','12','6','kids'].indexOf(p.k)>=0?p.k:'friend';
 function mk(){
  var s=mkState(kind,{main:p.m,adv:p.a||[],own:ownFor((p.m||[]).concat(p.a||[])),name:p.y?null:(p.n||(kind==='friend'?t('names.friend',{owner:p.o||t('names.anonOwner')}):null))});
  if(libId){s.lib=libId;s.jn=p.o||''}
  if(p.o){var q=Object.assign({},p);q.d={};s.jf={o:p.o,l:libId?location.origin+location.pathname+'#/library-challenges/'+libId:location.origin+location.pathname+'#/join/'+b64e(q),n:s.name}}
  return s;
 }
 var ex=findJoined(p,libId);
 if(ex&&st&&(libId||Object.keys(ex.books).length)){if(ex.cid!==st.cid)switchTo(ex.cid);toast(t('multi.already',{name:label}));location.hash='#/card';return}
 function go(opt){opt=opt||{};opt.joined=!!libId;begin(mk(),opt);if(libId){libCountJoin(libId);toast(t('multi.joinedToast',{name:label}))}else if(kind==='riku')toast(t('join.rikuToast'));else if(opt.add)toast(t('multi.joinedToast',{name:label}))}
 if(!st||!Object.keys(st.books).length){go();return}
 askBoth(label,function(m){if(m==='both')go({add:true});else if(m==='replace')go()});
}

/* ----- library data ----- */
var LTH=['literary','scifi','history','science','crime','memoir','india'];
function libTitle(c){return c.builtin?COPY.names[c.id]:c.name?c.name:t('lib.ownerChallenge',{owner:c.owner})}
function cMain(c){return c.tasks.slice(0,c.size)}
function cAdv(c){return c.tasks.slice(c.size)}
function builtins(){
 var b=[];
 ['riku','mirage','12','6'].forEach(function(k){var d=CH[k];if(!d)return;b.push({id:k,builtin:true,owner:k==='riku'?'Riku':'',city:'',desc:k==='riku'?rkN(t('lib.builtin.riku')):t('lib.builtin.'+k),kind:k,size:d.main.length,tasks:d.main.concat(d.advanced||[]),own:{},joined:0,completed:0,createdAt:0})});
 return b;
}
function libFind(id){return LIB.byId[id]||builtins().filter(function(c){return c.id===id})[0]||null}
function regCOwn(c){c.tasks.forEach(function(id){if(TMAP[id]||OWNX[id])return;var o=c.own&&c.own[id];OWNX[id]=o&&o.name?{name:String(o.name).slice(0,60),icon:/^[a-z-]{2,30}$/.test(o.icon)?o.icon:'pencil-simple'}:{name:t('lib.theirOwn'),icon:'pencil-simple'}})}
function cTask(c,id){return tk(id)||(OWNX[id]?ownTask(id,OWNX[id]):null)||ownTask(id,{name:t('lib.theirOwn'),icon:'pencil-simple'})}
var THF=null;
function cThemes(c){
 if(!THF){THF={};TASKS.forEach(function(x){((x.tags&&x.tags.likes)||[]).forEach(function(l){THF[l]=(THF[l]||0)+1})})}
 var cnt={};c.tasks.forEach(function(id){var x=TMAP[id];((x&&x.tags&&x.tags.likes)||[]).forEach(function(l){cnt[l]=(cnt[l]||0)+1})});
 return LTH.filter(function(l){return cnt[l]>=2}).sort(function(x,y){return cnt[y]/THF[y]-cnt[x]/THF[x]});
}
function cPayload(c){
 regCOwn(c);
 var w={};c.tasks.forEach(function(id){if(!TMAP[id]&&OWNX[id])w[id]=[OWNX[id].name,OWNX[id].icon]});
 var p={v:1,k:c.builtin?c.id:(c.kind==='kids'?'kids':'custom'),o:c.owner||'',m:cMain(c),a:cAdv(c),d:{},lib:c.builtin?'':c.id};
 if(c.kind==='teen'&&!c.builtin)p.y=1;
 if(Object.keys(w).length)p.w=w;
 return p;
}
function libLoad(){
 if(!fb()||LIB.busy||LIB.list)return;
 LIB.busy=true;
 wmFB.libList().then(function(l){LIB.list=l;LIB.err=false;l.forEach(function(c){LIB.byId[c.id]=c})}).catch(function(){LIB.list=[];LIB.err=true}).then(function(){LIB.busy=false;if(/^#\/library-challenges/.test(location.hash))render()});
}
function libGetCached(id){
 if(LIB.byId[id])return Promise.resolve(LIB.byId[id]);
 if(!fb()||!/^c-/.test(id))return Promise.resolve(null);
 return wmFB.libGet(id).then(function(c){if(c)LIB.byId[id]=c;return c}).catch(function(){return null});
}
function libShared(c){var mine=st?st.main.concat(st.adv||[]):[];return c.tasks.filter(function(id){return mine.indexOf(id)>=0}).length}
function libPillHtml(){
 ensureTick();
 var has=tick!==null&&tick>=10,txt;
 if(has){var m=esc(t('start.ticker',{started:'\u0001'}));txt=m.replace('\u0001','<b>'+esc(tick.toLocaleString())+'</b>')}else txt=esc(t('lib.pillNone'));
 return '<a class="lpill" href="#/library-challenges">'+ic('users-three')+'<span>'+txt+'</span>'+icb('caret-right')+'</a>';
}
function libCard(c){
 var n=c.tasks.length;
 var ic2=c.tasks.slice(0,6).map(function(id){var x=cTask(c,id),mine=LIB.sort==='similar'&&st&&(st.main.indexOf(id)>=0||(st.adv||[]).indexOf(id)>=0);return '<i class="'+(mine?'sh':'')+'">'+ic(x.icon)+'</i>'}).join('')+(n>6?'<em>'+esc(t('lib.more',{n:n-6}))+'</em>':'');
 var th=cThemes(c)[0],foot=c.builtin?'':'<span class="lj">'+ic('users-three')+esc(t('lib.joinedLine',{joined:c.joined,done:c.completed}))+'</span>';
 if(LIB.sort==='similar'&&st&&libShared(c))foot+='<span class="lj">'+esc(t('lib.inCommon',{n:libShared(c)}))+'</span>';
 var who=c.builtin?(c.owner?'<div><b>'+esc(c.owner)+'</b></div>':'<div></div>'):'<div><b>'+esc(c.owner)+'</b>'+(c.city?'<span class="c">'+esc(c.city)+'</span>':'')+'</div>';
 var av=c.builtin&&!c.owner?'<span class="av">'+ic({mirage:'mountains','12':'list-numbers','6':'list-numbers'}[c.id]||'star')+'</span>':'<span class="av">'+esc((c.owner||libTitle(c)).charAt(0).toUpperCase())+'</span>';
 return '<a class="lcard" href="#/library-challenges/'+esc(c.id)+'"><div class="lh">'+av+who+'<span class="lsz">'+esc(t('lib.tasks',{n:c.size}))+'</span></div><h3>'+esc(libTitle(c))+'</h3><p>'+esc(c.desc||'')+'</p><div class="lic">'+ic2+'</div><div class="lft">'+foot+(th?'<span class="th">'+esc(t('make.likes.'+th))+'</span>':'')+'</div></a>';
}
function sLibCh(arg){
 if(arg==='add')return sLibAdd();
 if(arg)return sLibDetail(arg);
 libLoad();
 var all=(LIB.list||[]).concat(builtins()),real=(LIB.list||[]).length;
 all.forEach(regCOwn);
 function fl(size,theme){return all.filter(function(c){return (size==='all'||c.size===+size)&&(theme==='all'||cThemes(c).indexOf(theme)>=0)})}
 if(LIB.size!=='all'&&!fl(LIB.size,'all').length)LIB.size='all';
 if(LIB.theme!=='all'&&!fl('all',LIB.theme).length)LIB.theme='all';
 var sizes=[6,12,21].filter(function(n){return fl(n,LIB.theme).length}),themes=LTH.filter(function(k){return fl(LIB.size,k).length});
 if(LIB.size!=='all'&&sizes.indexOf(+LIB.size)<0)LIB.size='all';
 if(LIB.theme!=='all'&&themes.indexOf(LIB.theme)<0)LIB.theme='all';
 var sorts=[['joined','lib.sortJoined'],['new','lib.sortNew']];if(st)sorts.push(['similar','lib.sortSimilar']);
 if(!st&&LIB.sort==='similar')LIB.sort='joined';
 var list=fl(LIB.size,LIB.theme);
 list.sort(function(a,b){
  if(LIB.sort==='new')return (b.createdAt||0)-(a.createdAt||0)||b.joined-a.joined;
  if(LIB.sort==='similar')return libShared(b)-libShared(a)||b.joined-a.joined;
  return b.joined-a.joined||(b.builtin?-1:0)-(a.builtin?-1:0);
 });
 var h=top(t('lib.title'),'#/',real?t('lib.subCount',{n:real}):t('lib.subNone'));
 h+='<div class="wide"><div class="lfilters"><div class="tgl" role="group">'+sorts.map(function(s){return '<button data-act="libsort" data-k="'+s[0]+'" class="'+(LIB.sort===s[0]?'on':'')+'" aria-pressed="'+(LIB.sort===s[0])+'">'+esc(t(s[1]))+'</button>'}).join('')+'</div>';
 h+='<div class="lchips" id="lsz"><button data-act="libsize" data-k="all" class="'+(LIB.size==='all'?'on':'')+'">'+esc(t('lib.sizeAll'))+'</button>'+sizes.map(function(n){return '<button data-act="libsize" data-k="'+n+'" class="'+(LIB.size==String(n)?'on':'')+'">'+esc(t('lib.sizeN',{n:n}))+'</button>'}).join('')+'</div>';
 h+='<div class="lchips" id="lth"><button data-act="libtheme" data-k="all" class="'+(LIB.theme==='all'?'on':'')+'">'+esc(t('lib.themeAll'))+'</button>'+themes.map(function(k){return '<button data-act="libtheme" data-k="'+k+'" class="'+(LIB.theme===k?'on':'')+'">'+esc(t('make.likes.'+k))+'</button>'}).join('')+'</div></div>';
 if(LIB.busy)h+='<p class="lmsg">'+esc(t('lib.loading'))+'</p>';
 else if(!real)h+='<p class="lmsg">'+esc(t('lib.empty'))+'</p>';
 h+='<div class="lgrid2">'+(list.length?list.map(libCard).join(''):'<p class="lmsg">'+esc(t('lib.none'))+'</p>')+'</div></div>';
 return h;
}
function sLibDetail(id){
 var c=libFind(id),back='#/library-challenges';
 if(!c){
  if(fb()&&/^c-/.test(id)&&!LIB.fetching[id]){LIB.fetching[id]=1;libGetCached(id).then(function(x){LIB.fetching[id]=x?2:3;render()})}
  var miss=!fb()||LIB.fetching[id]===3||!/^c-/.test(id);
  return top(t('lib.title'),back)+'<p class="lmsg">'+esc(t(miss?'lib.missing':'lib.loading'))+'</p>'+(miss?'<a class="lnk" href="'+back+'">'+ic('users-three')+esc(t('lib.back'))+'</a>':'');
 }
 regCOwn(c);
 var p=cPayload(c);friend=p;
 var title=libTitle(c),main=cMain(c),adv=cAdv(c),fk=['riku','mirage','12','6','kids','teen'].indexOf(c.builtin?c.id:c.kind)>=0?(c.builtin?c.id:c.kind):'custom';
 var fs={kind:fk,main:main,adv:adv,books:{}};
 cardStatic=true;var fp=prog(fs),grid=framedAs(title,function(){return frameHtml(cardBlock(fs,fp,false),isMirageList(fs)?'maroon':'red')});cardStatic=false;
 var th=cThemes(c)[0],h=top(title,back,c.city||'');
 h+='<div class="ldchips">'+(c.builtin?'':'<span>'+ic('users-three')+esc(t('lib.joinedBadge',{n:c.joined}))+'</span>')+(th?'<span>'+esc(t('make.likes.'+th))+'</span>':'')+'<span>'+esc(t('lib.tasks',{n:c.size}))+'</span></div>';
 if(c.desc)h+='<p class="ldesc">'+esc(c.desc)+'</p>';
 var jl=c.builtin&&c.id!=='riku'?t('lib.joinNamed',{name:title}):t('join.button',{owner:c.owner||t('join.rikuOwner')});
 h+='<div class="inv"><div class="hd"><div class="av">'+esc((c.owner||title).charAt(0).toUpperCase())+'</div><div><h3>'+esc(title)+'</h3><span>'+esc(t('lib.tasks',{n:c.size}))+'</span></div></div><div style="margin-top:8px">'+grid+'<button class="bt" data-act="joinfriend">'+esc(jl)+'</button><button class="bt2" data-act="copyfriend">'+esc(t('join.copy'))+'</button></div></div>';
 return h;
}

/* ----- publishing ----- */
function myPub(){return pub&&st&&pub.cid===st.cid?pub:null}
var libForm={busy:false,msg:''},mineBusy=false;
function isApproved(nm){return APPR[String(nm||'').trim().toLowerCase()]===1}
function loadMine(){
 var q=myPub();if(!q||!fb()||mineBusy||(mineCounts&&mineCounts.id===q.id))return;
 mineBusy=true;
 wmFB.libGet(q.id).then(function(c){mineCounts=c?{id:q.id,joined:c.joined,completed:c.completed}:{id:q.id,gone:true};if(c)LIB.byId[q.id]=c}).catch(function(){mineCounts={id:q.id,err:true}}).then(function(){mineBusy=false;if(/^#\/(card|list)/.test(location.hash))render()});
}
function canPublish(){return !!st&&!st.lib&&['custom','kids','teen'].indexOf(st.kind)>=0&&st.main.length>0}
function creatorBlock(){
 if(!fb()||!st||young())return '';
 var q=myPub(),h='';
 if(q){loadMine();if(mineCounts&&mineCounts.id===q.id&&!mineCounts.err&&!mineCounts.gone)h+='<a class="lcn" href="#/library-challenges/'+esc(q.id)+'">'+ic('users-three')+'<span>'+esc(t('lib.joinedLine',{joined:mineCounts.joined,done:mineCounts.completed}))+'</span>'+icb('caret-right')+'</a>'}
 else if(canPublish())h+='<a class="lnk" href="#/library-challenges/add">'+ic('users-three')+esc(t('lib.add'))+'</a>';
 return h+'<a class="lnk" href="#/notify">'+ic('bell')+esc(t('lib.settings'))+'</a>';
}
function shareLinks(){
 if(!fb()||young())return '';
 return (canPublish()||myPub()?'<a class="cta ghost" href="#/library-challenges/add">'+esc(t(myPub()?'lib.entry':'lib.add'))+'</a>':'')+'<a class="cta ghost" href="#/notify">'+esc(t('lib.settings'))+'</a>';
}
function sLibAdd(){
 var h=top(t('lib.addTitle'),'#/card');
 if(!st)return h+'<p class="lmsg">'+esc(t('lib.startFirst'))+'</p>';
 if(!fb())return h+'<p class="lmsg">'+esc(t('lib.offline'))+'</p>';
 var q=myPub(),fv=libForm.vals||{};
 h+='<div class="lform"><label class="lab" for="lfn">'+esc(t('lib.addName'))+'</label><input class="in" id="lfn" maxlength="24" autocomplete="given-name" value="'+esc(fv.nm!=null?fv.nm:q?q.owner:(st.owner||''))+'">';
 h+='<label class="lab" for="lfm">'+esc(t('lib.addTitleName'))+'</label><input class="in" id="lfm" maxlength="60" placeholder="'+esc(t('lib.addTitleNamePh'))+'" value="'+esc(fv.name!=null?fv.name:q?q.name||'':'')+'">';
 h+='<label class="lab" for="lfc">'+esc(t('lib.addCity'))+'</label><input class="in" id="lfc" maxlength="30" value="'+esc(fv.city!=null?fv.city:q?q.city:'')+'">';
 h+='<label class="lab" for="lfd">'+esc(t('lib.addDesc'))+'</label><input class="in" id="lfd" maxlength="100" placeholder="'+esc(t('lib.addDescPh'))+'" value="'+esc(fv.desc!=null?fv.desc:q?q.desc:'')+'">';
 if(libForm.msg)h+='<p class="ntmsg" role="status">'+esc(libForm.msg)+'</p>';
 h+='<button class="cta" data-act="libpub"'+(libForm.busy?' disabled':'')+'>'+esc(t(q?'lib.updateBtn':'lib.addBtn'))+'</button>';
 if(q)h+='<a class="cta ghost" href="#/library-challenges/'+esc(q.id)+'">'+esc(t('lib.viewBtn'))+'</a><button class="cta ghost" data-act="libunpub">'+esc(t('lib.removeBtn'))+'</button>';
 return h+'</div>';
}
function valOf(id){var e=document.getElementById(id);return e?e.value.trim().replace(/\s+/g,' '):''}
function libPublishNow(){
 if(!st||!fb()||libForm.busy)return;
 var nm=valOf('lfn').slice(0,24),city=valOf('lfc').slice(0,30),desc=valOf('lfd').slice(0,100),cname=valOf('lfm').slice(0,60);
 if(!nm||!desc){libForm.msg=t('lib.needFields');libForm.vals={nm:nm,city:city,desc:desc,name:cname};render();return}
 var main=st.main.filter(tk),ids=main.concat((st.adv||[]).filter(tk)),own={};
 ids.forEach(function(id){var o=st.own&&st.own[id];if(o&&isApproved(o.name))own[id]={name:o.name,icon:o.icon||'pencil-simple'}});
 var n=loadNtf(),fl=mailFlags(n),was=myPub();
 libForm.busy=true;libForm.msg='';libForm.vals={nm:nm,city:city,desc:desc,name:cname};render();
 wmFB.libPublish({owner:nm,name:cname,city:city,desc:desc,kind:String(st.kind||'custom').slice(0,12),size:main.length,tasks:ids,own:own,mj:fl.mj,mc:fl.mc},was?was.id:'').then(function(id){
  pub={id:id,cid:st.cid,owner:nm,name:cname,city:city,desc:desc};wj('wm-lib-pub',pub);
  if(!st.owner){st.owner=nm;save()}
  mineCounts=null;LIB.list=null;delete LIB.byId[id];libForm={busy:false,msg:''};
  toast(t(was?'lib.updated':'lib.added'));render();
 }).catch(function(){libForm={busy:false,msg:t('lib.failed'),vals:libForm.vals};render()});
}
function libUnpublish(){
 var q=myPub();if(!q||!fb())return;
 wmFB.libRemove(q.id).then(function(){pub=null;try{localStorage.removeItem('wm-lib-pub')}catch(e){}mineCounts=null;LIB.list=null;delete LIB.byId[q.id];toast(t('lib.removed'));render()}).catch(function(){libForm.msg=t('lib.failed');render()});
}

/* ----- counts and email jobs ----- */
function mailCells(c){return c.tasks.map(function(id){var x=cTask(c,id);return {label:medText(x.name),status:'open'}})}
function libMail(c,kind){
 if(!window.WMEmails||!c||!c.uid||!(kind==='join'?c.mj:c.mc))return Promise.resolve();
 regCOwn(c);
 var o={owner:c.owner,name:libTitle(c),joined:c.joined,completed:c.completed,total:c.size,cells:mailCells(c),href:location.origin+location.pathname+'#/library-challenges/'+c.id};
 return WMEmails.latestPost().then(function(post){o.post=post;var m=kind==='join'?WMEmails.joinEmail(o):WMEmails.completeEmail(o);return wmFB.mailQueue(c.id,kind,c.uid,{subject:m.subject,html:m.html,text:m.text})});
}
function libCountJoin(id){
 if(!fb()||!/^c-/.test(id))return;
 var k='wm-lib-joined-'+id;if(localStorage.getItem(k))return;
 wmFB.libJoin(id).then(function(){try{localStorage.setItem(k,'1')}catch(e){}return wmFB.libGet(id)}).then(function(c){if(c){LIB.byId[id]=c;LIB.list=null;return libMail(c,'join')}}).catch(function(){});
}
function checkComplete(s){
 if(!s||!s.lib||!fb()||!/^c-/.test(s.lib))return;
 var k='wm-lib-done-'+s.lib;if(localStorage.getItem(k))return;
 var P=withState(s,function(){return prog(s)});
 if(!P.total||P.md<P.total)return;
 var id=s.lib;
 wmFB.libComplete(id).then(function(){try{localStorage.setItem(k,'1')}catch(e){}return wmFB.libGet(id)}).then(function(c){if(c){LIB.byId[id]=c;LIB.list=null;return libMail(c,'complete')}}).catch(function(){});
}
function checkAllComplete(){allStates().forEach(checkComplete)}
function bothHtml(id){
 var o=otherStates().filter(function(s){return (s.main.indexOf(id)>=0||(s.adv||[]).indexOf(id)>=0)&&bookStatus(id,s)!=='done'});
 if(!o.length)return '';
 addS.both=addS.both||{};
 return '<div class="bothrow">'+o.map(function(s){
  var on=addS.both[s.cid]!==false,pl=pillLabel(s),lab=pl===t('multi.mine')?t('multi.countMine'):t('multi.countJoined',{name:pl});
  return '<button type="button" class="ntr" role="switch" aria-checked="'+on+'" data-act="both" data-cid="'+esc(s.cid)+'"><span>'+esc(lab)+'<small>'+esc(t('multi.countSub'))+'</small></span><i class="sw"></i></button>';
 }).join('')+'</div>';
}

/* ----- notification settings ----- */
var NTF_DEF={monthly:false,nudge:false,nobook:false,oneaway:false,jprogress:false,jchanges:false,tellJoin:false,tellDone:false,blog:false},ntfP=null,EMAIL_RE=/^[^@\s]+@[^@\s]+\.[^@\s]+$/;
function loadNtf(){var n=rj('wm-notify')||{};return {email:typeof n.email==='string'?n.email:'',prefs:Object.assign({},NTF_DEF,n.prefs||{})}}
function mailFlags(n){return {mj:!!n.email&&!!n.prefs.tellJoin,mc:!!n.email&&!!n.prefs.tellDone}}
function ntfMsg(m){var e=document.getElementById('ntm');if(e)e.textContent=m}
function ntfSave(n){
 wj('wm-notify',n);
 var q=myPub();
 if(!fb()){ntfMsg(t('ntf.offline'));return}
 wmFB.notifySave({email:n.email,prefs:n.prefs,challenge:q?q.id:''}).then(function(){ntfMsg(t('ntf.saved'));if(q){var f=mailFlags(n);return wmFB.libSetMail(q.id,f.mj,f.mc)}}).catch(function(){ntfMsg(t('ntf.offline'))});
}
function sNotify(){
 var n=ntfP||(ntfP=loadNtf()),h=top(t('ntf.title'),st?'#/card':'#/');
 var jo=allStates().filter(function(s){return s.jn||s.kind==='riku'}).map(function(s){return s.jn||'Riku'}).filter(function(o,i,a){return a.indexOf(o)===i});
 var one=jo.length===1?jo[0]:'';
 var groups=[['gMine',['monthly','nudge','nobook','oneaway']],['gJoined',['jprogress','jchanges']],['gMade',['tellJoin','tellDone']],['gBlog',['blog']]];
 h+='<div class="lform"><label class="lab" for="nte">'+esc(t('ntf.email'))+'</label><input class="in" id="nte" type="email" autocomplete="email" maxlength="120" placeholder="'+esc(t('ntf.emailPh'))+'" value="'+esc(n.email)+'">';
 groups.forEach(function(g){
  h+='<div class="ngh">'+esc(t('ntf.'+g[0]))+'</div>';
  g[1].forEach(function(k){
   var lab=k==='jprogress'?(one?t('ntf.jprogress',{owner:one}):t('ntf.jprogressAny')):k==='jchanges'?(one?t('ntf.jchanges',{owner:one}):t('ntf.jchangesAny')):t('ntf.'+k);
   h+='<button type="button" class="ntr" role="switch" aria-checked="'+!!n.prefs[k]+'" data-act="ntf" data-k="'+k+'"><span>'+esc(lab)+'</span><i class="sw"></i></button>';
  });
 });
 h+='<button class="cta" data-act="ntfsave">'+esc(t('ntf.saveBtn'))+'</button><p class="ntmsg" id="ntm" role="status"></p>';
 return h+'</div>';
}

/* ---------- events ---------- */
app.addEventListener('click',function(e){
 var b=e.target.closest('[data-act]');if(!b)return;if(b.tagName!=='A'&&e.target.closest('a[href]'))return;var a=b.dataset.act,d=b.dataset;
 if(wtrClick(a,d,b))return;
 if(a==='newdraft'){newDraft();return}
 if(a==='ownsz'){ownSel=Number(d.k);sizeSel='own';render();return}
 if(a==='ownstart'){if(!draft)newDraft();draft.n=ownSel;ownLib=true;libNudge=null;location.hash='#/library';return}
 if(a==='ownnext'){if(st&&ownSel<st.main.length){shrinkList(st.main,ownSel,isHand(st),function(nl){st.main=nl;save();location.hash='#/card'});return}newDraft();draft.list=st.main.slice();draft.n=ownSel;editLib=true;location.hash='#/library';return}
 if(a==='kband'){setBand(d.b);return}
 if(a==='ksz'){ksSel=Number(d.k);render();return}
 if(a==='ksnext'){var kn=ksSel,cur=st.main.length;
  if(kn<cur){shrinkList(st.main,kn,!!st.hand,function(nl){st.main=nl;save();location.hash='#/card'});return}
  if(kn>cur)st.main=st.main.concat((st.kind==='teen'?teenPool(st.main):kidsPool(st.main)).slice(0,kn-cur));
  save();location.hash='#/card';return}
 if(a==='size'){sizeSel=d.k;render();return}
 if(a==='szjump'){sizeSel='own';render();var oz=document.getElementById('szown');if(oz)oz.scrollIntoView({behavior:'smooth',block:'start'});return}
 if(a==='startsize'){var k=sizeSel;if(st&&st.dr&&location.hash==='#/sizes/edit'){var n=mkState(k),kb=keepBooked(st.main,st.adv,n.main,n.adv);function applySize(){if(st.kind==='mirage'){st.kind='custom';st.name=t('names.custom')}else{st.kind=n.kind;st.name=n.name}st.main=kb.main;st.adv=n.adv.filter(function(i){return kb.main.indexOf(i)<0});save();location.hash='#/card';if(kb.kept.length&&st.kind!=='custom')toast(t('draft.keptToast'))}if(st.kind==='mirage'&&k==='mirage'){location.hash='#/card';return}if(st.kind==='mirage'){confirmConvert(applySize,kb.kept.map(function(id){return st.books[id].title}));return}applySize();return}confirmReplace(function(){begin(mkState(k))});return}
 if(a==='ownopen'){ownS.open=true;render();var oi=document.getElementById('ownt');if(oi)oi.focus();return}
 if(a==='ownclose'){ownS.open=false;render();return}
 if(a==='ownicon'){ownS.icon=d.n;render();var oi2=document.getElementById('ownt');if(oi2)oi2.focus();return}
 if(a==='ownadd'){addOwn();return}
 if(a==='q'&&d.key==='likes'&&d.v==='ya'&&draft.likes.indexOf('ya')<0){askTeen();return}
 if(a==='q'){var key=d.key,v=d.v;
  if(key==='n'){resizeDraft(Number(v));return}
  if(key==='likes'||key==='ways'){var i=draft[key].indexOf(v);if(i>=0)draft[key].splice(i,1);else draft[key].push(v)}
  else draft[key]=v;
  if(draft.n==null)draft.n=draft.list.length||12;
  generate();render();return}
 if(a==='shuffle'){generate();render();return}
 if(a==='startdraft'){if(!draft||!draft.list.length||(ownLib&&draft.n&&draft.list.length!==draft.n)||(ownLib&&!draft.n&&!sizeOk(draft.list.length)))return;confirmReplace(function(){var s=mkState('custom',{main:draft.list,adv:draft.adv||[],own:ownFor(draft.list.concat(draft.adv||[])),name:t('names.custom')});s.hand=!!draft.hand;begin(s)});return}
 if(a==='libtog'){libToggle(d.id);return}
 if(a==='showall'){libOpen[d.k]=!libOpen[d.k];libRefresh();return}
 if(a==='catjump'){var ce=document.getElementById('cat-'+d.k);if(ce)ce.scrollIntoView({behavior:'smooth',block:'start'});return}
 if(a==='nudgego'){var nk=d.k;libNudge=null;libOpen[nk]=libOpen[nk]||false;libRefresh();var ne=document.getElementById('cat-'+nk);if(ne)ne.scrollIntoView({behavior:'smooth',block:'start'});return}
 if(a==='nudgex'){libNudge=null;libRefresh();return}
 if(a==='commitadd'){commitAdd(d.id);return}
 if(a==='libtab'){libTab=d.tab==='adv'?'adv':'adult';render();window.scrollTo(0,0);return}
 if(a==='theme'){libTheme=d.th;document.getElementById('libth').innerHTML=themeChips();document.getElementById('libBody').innerHTML=libBody();return}
 if(a==='view'){location.hash=d.v==='list'?'#/list':'#/card';return}
 if(a==='compact'){st.compact=d.v==='1';st.cs=1;save();render();return}
 if(a==='expand'){openRows[d.id]=!openRows[d.id];render();return}
 if(a==='open'){if(st&&st.books[d.id]){panelId=panelId===d.id?null:d.id;render();return}location.hash='#/task/'+d.id;return}
 if(a==='joinriku'){joinFlow({v:1,k:'riku',o:'Riku',m:CH.riku.main,a:CH.riku.advanced||[],d:{}});return}
 if(a==='joinmirage'){joinFlow({v:1,k:'mirage',o:'',m:CH.mirage.main,a:CH.mirage.advanced||[],d:{}});return}
 if(a==='confirmdraft'){confirmDraft();return}
 if(a==='applylib'){applyLib();return}
 if(a==='edittasks'){if(st.kind==='kids'||st.kind==='teen')libTheme='all';ownS={open:false,name:'',icon:'pencil-simple'};newDraft();draft.list=st.main.slice();draft.adv=(st.adv||[]).slice();draft.orig=st.main.length;libTab='adult';editLib=true;location.hash='#/library';return}
 if(a==='vote'){if(d.locked)return;submitVote(d.id,Number(d.i));render();return}
 if(a==='sendsg'){var gt=(document.getElementById('sgt').value||'').trim(),ga=(document.getElementById('sga').value||'').trim();if(!gt)return;var tx2=ga?gt+', '+ga:gt;var sv2=sugg();(sv2[d.id]=sv2[d.id]||[]).push(tx2);try{localStorage.setItem('wm-suggest',JSON.stringify(sv2))}catch(e){}if(fb())wmFB.suggest(d.id,tx2).catch(function(){});sgDone[d.id]=1;render();return}
 if(a==='subscribe'){doSubscribe();return}
 if(a==='sitool'){siTool=!siTool;render();return}
 if(a==='getcode'){doGetCode();return}
 if(a==='copycode'){copyText(wmFB.code).then(function(ok){toast(ok?t('si.copied'):t('share.failed'))});return}
 if(a==='restore'){doRestore();return}
 if(a==='sendlink'){doSendLink();return}
 if(a==='finishlink'){doFinishLink();return}
 if(a==='signout'){wmFB.signOut().then(function(){siMsg='';remoteHas=null;render()});return}
 if(a==='savenow'){doSaveNow();return}
 if(a==='useremote'){useRemote();return}
 if(a==='wallgo'){wallGo();return}
 if(a==='wallout'){wallOut();return}
 if(a==='opensuggest'){suggestOpen=true;render();var q=document.getElementById('sgi');if(q)q.focus();return}
 if(a==='sendsuggest'){var q2=document.getElementById('sgi'),tx=q2&&q2.value.trim();if(tx){var sv=sugg();(sv[d.id]=sv[d.id]||[]).push(tx);try{localStorage.setItem('wm-suggest',JSON.stringify(sv))}catch(e){}
   if(fb())wmFB.suggest(d.id,tx).catch(function(){});
   toast(t('vote.suggestThanks'))}suggestOpen=false;render();return}
 if(a==='copyvote'){copyText('https://challenges.wanderingmirages.com/#/vote').then(function(ok){toast(ok?t('vote.copied'):t('share.failed'))});return}
 if(a==='shareVote'){shareVote(d.id);return}
 if(a==='copygr'){copyText(grPost()).then(function(ok){toast(ok?t('share.grCopied'):t('share.failed'))});return}
 if(a==='closepanel'){panelId=null;render();return}
 if(a==='welcome'){welcomeOpen=!welcomeOpen;render();return}
 if(a==='rules'){rulesOpen=!rulesOpen;render();return}
 if(a==='readwith'){readWith(d.id);return}
 if(clubAct(a,d))return;
 if(winAct(a,d))return;
 if(rkAct(a,d,b))return;
 if(a==='rmbook'){var old=st.books[d.id],pm=moreOf(d.id);if(pm.length){var f0=pm[0];st.books[d.id]=Object.assign(plain(f0),{stars:f0.status==='done'?f0.stars:0,date:f0.status==='done'?f0.date:'',status:f0.status==='done'?'done':'want',since:'',more:pm.slice(1)});if(!st.books[d.id].more.length)delete st.books[d.id].more}else delete st.books[d.id];save();if(location.hash==='#/task/'+d.id)render();else location.hash='#/task/'+d.id;toastUndo(t('bk.removed'),function(){st.books[d.id]=old;save();render()});return}
 if(a==='popmore'){popOpen[d.id]=true;render();return}
 if(a==='suggpick'){suggPick(b);return}
 if(a==='startreading'){var sb=st.books[d.id];if(sb){sb.status='reading';sb.since=today();save();panelId=null;render();clubNudge('reading',sb)}return}
 if(a==='finishit'){var fbk=st.books[d.id];if(fbk){addS={id:d.id,q:'',results:null,loading:false,err:false,chosen:{title:fbk.title,author:fbk.author||'',cover:fbk.cover||0,isbn:fbk.isbn||''},stars:0,date:today(),finish:true};panelId=null;if(location.hash==='#/add/'+d.id)render();else location.hash='#/add/'+d.id}return}
 if(a==='dosearch'){search();return}
 if(a==='pick'){var r=addS.results[Number(d.i)];addPicked({title:r.title,author:r.author,cover:r.cover||0});return}
 if(a==='usetyped'){var q=(document.getElementById('aq')||{}).value||addS.q;addS.q=q;addPicked({title:q.trim(),author:'',cover:0});return}
 if(a==='star'){var ad0=document.getElementById('ad');if(ad0&&ad0.value)addS.date=ad0.value>today()?today():ad0.value;addS.stars=Number(d.v);render();return}
 if(a==='savebook'){
  var c=addS.chosen,aa=document.getElementById('aa'),dd=document.getElementById('ad');
  if(aa)c.author=aa.value.trim();
  var dupId=null;Object.keys(st.books).forEach(function(k){var o=st.books[k];if(k!==addS.id&&o.title.toLowerCase()===c.title.toLowerCase()&&((o.author||'').toLowerCase()===(c.author||'').toLowerCase()||!o.author||!c.author||(o.cover&&o.cover===c.cover)))dupId=k});
  var dateV=(dd&&dd.value)||today();if(dateV>today())dateV=today();
  if(dupId){dupWarn(dupId,c,dateV);return}
  doSave(c,dateV);return}
 if(a==='joinfriend'){joinFlow(friend);return}
 if(a==='copyfriend'){newDraft();draft.list=(friend.m||[]).filter(tk);draft.n=draft.list.length;draft.hand=['riku','mirage','12','6','kids'].indexOf(friend.k)<0;draft.copyOf=friend.o?t('names.friend',{owner:friend.o}):t('names.'+(CH[friend.k]?friend.k:'custom'));location.hash='#/make/guided';return}
 if(a==='libsort'){LIB.sort=d.k;render();return}
 if(a==='libsize'){LIB.size=d.k;render();return}
 if(a==='libtheme'){LIB.theme=d.k;render();return}
 if(a==='sw'){switchTo(d.cid);return}
 if(a==='both'){addS.both=addS.both||{};addS.both[d.cid]=addS.both[d.cid]===false;render();return}
 if(a==='libpub'){libPublishNow();return}
 if(a==='libunpub'){libUnpublish();return}
 if(a==='ntf'){var nn=ntfP||(ntfP=loadNtf());nn.prefs[d.k]=!nn.prefs[d.k];b.setAttribute('aria-checked',String(nn.prefs[d.k]));ntfMsg('');return}
 if(a==='ntfsave'){var nm2=ntfP||(ntfP=loadNtf()),ne=document.getElementById('nte'),ev=ne?ne.value.trim():nm2.email;if(ev&&!EMAIL_RE.test(ev)){ntfMsg(t('ntf.bad'));return}nm2.email=ev;ntfSave(nm2);return}
 if(a==='rename'){renameDlg();return}
 if(a==='doshare')return doShare();
 if(a==='dodl')return doDownload();
 if(a==='copylink'){copyText(buildLink(st,true)).then(function(ok){toast(ok?t('share.copied'):t('share.failed'))});return}
 if(a==='certdl'){certCanvas().then(canvasBlob).then(function(bl){dlBlob(bl,'reading-challenge-certificate.png');toast(t('share.downloaded'))});return}
 if(a==='certprint'){document.body.classList.add('printcert');window.print();return}
 if(a==='doprint'){window.print();return}
});
function renameDlg(){
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true" aria-label="'+esc(t('ren.title'))+'"><h4>'+esc(t('ren.title'))+'</h4><input class="in" id="rnm" maxlength="40" autocomplete="off" value="'+esc(dname(st)||'')+'" aria-label="'+esc(t('ren.title'))+'"><button class="pb r" id="rok">'+esc(t('ren.save'))+'</button><button class="pb g" id="rno">'+esc(t('ren.cancel'))+'</button></div>';
 document.body.appendChild(e);var inp=e.querySelector('#rnm');inp.focus();inp.select();
 function go(){var v=inp.value.trim().replace(/\s+/g,' ').slice(0,40);if(!v)return;st.name=v;save();e.remove();render()}
 e.querySelector('#rok').onclick=go;e.querySelector('#rno').onclick=function(){e.remove()};
 inp.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();go()}};
}
async function doShare(){
 var cv=document.getElementById('sc');if(!cv)return;track('share',{where:'challenge'});
 var link=buildLink(st,true);copyText(link);
 var bl=await canvasBlob(cv);if(!bl){toast(t('share.failed'));return}
 var f=new File([bl],'my-2027-reading-challenge.png',{type:'image/png'});
 try{
  if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:t('share.message'),url:link});toast(t('share.shared'));return}
 }catch(e){if(e&&e.name==='AbortError')return}
 dlBlob(bl,f.name);toast(t('share.copied'));
}
async function doDownload(){if(SH){var ex=await shExport();if(ex.blob){dlBlob(ex.blob,'my-2027-reading-challenge.png');toast(t('share.downloaded'))}return}var cv=document.getElementById('sc');var bl=await canvasBlob(cv);if(bl){dlBlob(bl,'my-2027-reading-challenge.png');toast(t('share.downloaded'))}}
app.addEventListener('input',function(e){
 var id=e.target.id;
 if(id==='libq'){libQ=e.target.value;document.getElementById('libBody').innerHTML=libBody();var lt=document.getElementById('libth');if(lt&&adultLib())lt.innerHTML=themeChips()}
 else if(id==='so'){shareName=e.target.value;st.owner=e.target.value.trim().slice(0,24);save();var lk=document.getElementById('lk');if(lk)lk.textContent=buildLink(st,true);clearTimeout(initShare.t);initShare.t=setTimeout(initShare,500)}
 else if(id==='cn'){certName=e.target.value;var n=document.getElementById('certnm');if(n)n.textContent=certName.trim()||t('cert.namePlaceholder');var P=prog(st);var l=document.getElementById('certline');if(l)l.textContent=certData(P).line}
 else if(id==='ownt')ownS.name=e.target.value;
 else if(id==='aq'&&addS)addS.q=e.target.value;
 else if(/^rk[a-z]/.test(id||''))rkInput(e.target);
 else if(id==='ad'&&addS){if(e.target.value)addS.date=e.target.value>today()?today():e.target.value}
 else if(id==='aa'&&addS&&addS.chosen)addS.chosen.author=e.target.value;
});
app.addEventListener('change',function(e){
 if(e.target.id==='nte'){var n=ntfP||(ntfP=loadNtf());n.email=e.target.value.trim();ntfMsg('')}
});
app.addEventListener('keydown',function(e){
 if(e.key==='Enter'&&e.target.id==='ownt'){e.preventDefault();addOwn()}
 else if(e.key==='Enter'&&e.target.id==='aq'){e.preventDefault();search()}
 else if(e.key==='Enter'&&e.target.id==='rkq'){e.preventDefault();rkSearch()}
 else if(e.key==='Enter'&&e.target.id==='sgq'){e.preventDefault();var q=e.target.value.trim();if(!q)return;var id=e.target.dataset.task;addS={id:id,q:q,results:null,loading:false,err:false,chosen:null,stars:0,date:today(),prior:null,another:true,auto:true};location.hash='#/add/'+id}
 else if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.sg[data-act="suggpick"]')){e.preventDefault();suggPick(e.target)}
});
window.addEventListener('hashchange',onHash);
document.addEventListener('keydown',function(e){
 if(e.key!=='Escape')return;
 var ds=document.querySelectorAll('.dim');
 if(ds.length){var d=ds[ds.length-1],c=d.querySelector('.pb.g,[data-m="keep"]');if(c)c.click();else d.remove();return}
 if(sheetEl){closeSheet();return}
 if(panelId){panelId=null;render()}
});
window.addEventListener('afterprint',function(){document.body.classList.remove('printcert')});

/* ---------- want to read: main pick, other books, TBR list ---------- */
var MORE_MAX=5,TBR_MAX=100,pendAdd=null,isbnTried={},colTried={};
function nrm(s){return String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
function bkKey(b){return nrm(b.title)+'|'+nrm(b.author)}
function sameBk(a,b){if(!a||!b)return false;if(a.isbn&&b.isbn&&a.isbn===b.isbn)return true;var x=nrm(a.title);return !!x&&x===nrm(b.title)&&(!a.author||!b.author||nrm(a.author)===nrm(b.author))}
function plain(b){var o={title:b.title,author:b.author||'',cover:b.cover||0};if(b.isbn)o.isbn=b.isbn;if(b.col)o.col=b.col;if(b.pr){o.pr=b.pr;o.rid=b.rid||''}return o}
function moreOf(id){var b=st&&st.books[id];return b&&Array.isArray(b.more)?b.more:[]}
function wantsOf(id){return moreOf(id).filter(function(m){return m.status!=='done'})}
function bonusOf(id){return moreOf(id).filter(function(m){return m.status==='done'})}
function onTask(id,bk){var b=st.books[id];return !!b&&(sameBk(b,bk)||moreOf(id).some(function(m){return sameBk(m,bk)}))}
function addWant(id,bk){
 var b=st.books[id],nb=plain(bk);
 if(!b){st.books[id]=Object.assign({},nb,{stars:0,date:'',status:'want',since:''});return 'main'}
 if(onTask(id,nb))return 'dup';
 if(wantsOf(id).length>=MORE_MAX)return 'full';
 if(b.pr&&!nb.pr&&b.status==='want'){st.books[id]=Object.assign({},nb,{stars:0,date:'',status:'want',since:'',more:[plain(b)].concat(moreOf(id))});return 'main'}
 b.more=moreOf(id).concat([nb]);return 'more';
}
function tbrAdd(bk){
 st.tbr=st.tbr||[];
 if(st.tbr.some(function(m){return sameBk(m,bk)}))return 'dup';
 if(st.tbr.length>=TBR_MAX)return 'full';
 st.tbr.push(plain(bk));return 'ok';
}
function afterBookChange(){save();if(/^#\/(task|profile|card|list)/.test(location.hash))render();fillIsbns()}
function makeMain(id,i){
 var b=st.books[id],m=moreOf(id).slice(),n=m[i];
 if(!b||!n||n.status==='done'||bookStatus(id)!=='want')return;
 if(n.pr){toast(t('prize.noMain'));return}
 m[i]=plain(b);
 st.books[id]=Object.assign({},plain(n),{stars:0,date:'',status:'want',since:'',more:m});
 save();toast(t('wtr.mainChanged'));render();
}
function rmMore(id,i){
 var b=st.books[id],m=moreOf(id).slice(),old=m[i];if(!b||!old)return;
 m.splice(i,1);if(m.length)b.more=m;else delete b.more;
 save();render();
 toastUndo(t('wtr.removed'),function(){var mm=moreOf(id).slice();mm.splice(Math.min(i,mm.length),0,old);if(st.books[id]){st.books[id].more=mm;save();render()}});
}
/* ISBN helpers */
function isbnOk(s){
 s=String(s||'').replace(/[\s-]/g,'').toUpperCase();var i,sum=0;
 if(/^\d{13}$/.test(s)){for(i=0;i<12;i++)sum+=Number(s[i])*(i%2?3:1);return (10-sum%10)%10===Number(s[12])?s:''}
 if(/^\d{9}[\dX]$/.test(s)){for(i=0;i<9;i++)sum+=(10-i)*Number(s[i]);sum+=s[9]==='X'?10:Number(s[9]);return sum%11===0?s:''}
 return '';
}
function pickIsbn(a){
 a=(a||[]).map(isbnOk).filter(Boolean);
 return a.filter(function(x){return x.length===13&&/^97[89]/.test(x)})[0]||a.filter(function(x){return x.length===10})[0]||a[0]||'';
}
function googleIsbn(p){
 if(!p.title)return Promise.resolve('');
 return fetch('https://www.googleapis.com/books/v1/volumes?maxResults=3&q=intitle:'+encodeURIComponent(p.title)+(p.author?'+inauthor:'+encodeURIComponent(p.author):'')).then(function(r){return r.json()}).then(function(j){
  var ids=[];(j.items||[]).forEach(function(it){((it.volumeInfo||{}).industryIdentifiers||[]).forEach(function(x){ids.push(x.identifier)})});return pickIsbn(ids);
 }).catch(function(){return ''});
}
/* One Open Library call for cover and ISBN; Google Books only when Open Library has no ISBN. */
function fetchMeta(p){
 return fetch('https://openlibrary.org/search.json?limit=1&fields=cover_i,isbn&title='+encodeURIComponent(p.title)+'&author='+encodeURIComponent(p.author||'')).then(function(r){return r.json()}).then(function(j){
  var d=(j.docs&&j.docs[0])||{};return {cover:d.cover_i||0,isbn:pickIsbn(d.isbn)};
 }).catch(function(){return {cover:0,isbn:''}}).then(function(m){
  if(m.isbn)return m;
  return googleIsbn(p).then(function(i){m.isbn=i;return m});
 });
}
function resolveBook(p){
 var base={title:p.title,author:p.author||'',cover:Number(p.coverId!=null?p.coverId:(typeof p.cover==='number'?p.cover:0))||0,isbn:isbnOk(p.isbn)};
 if(base.cover&&base.isbn)return Promise.resolve(base);
 return fetchMeta(base).then(function(m){if(!base.cover)base.cover=m.cover||0;if(!base.isbn)base.isbn=m.isbn||'';return base});
}
function eachBook(fn){
 allStates().forEach(function(s){
  Object.keys(s.books||{}).forEach(function(id){var b=s.books[id];if(!b||!b.title)return;fn(b);(b.more||[]).forEach(fn)});
  (s.tbr||[]).forEach(fn);
 });
}
function setIsbn(bk,isbn){var n=0;eachBook(function(b){if(!b.isbn&&sameBk(b,bk)){b.isbn=isbn;n++}});return n}
var fillBusy=false;
function fillIsbns(){
 if(fillBusy||!st)return;var todo=[];
 eachBook(function(b){if(!b.isbn&&!isbnTried[bkKey(b)]&&!todo.some(function(x){return sameBk(x,b)}))todo.push(b)});
 todo=todo.slice(0,8);if(!todo.length)return;fillBusy=true;
 todo.reduce(function(pr,b){return pr.then(function(){isbnTried[bkKey(b)]=1;return fetchMeta(b).then(function(m){if(m.isbn)setIsbn(b,m.isbn)})})},Promise.resolve()).then(function(){fillBusy=false;try{save()}catch(e){}if(location.hash==='#/profile')render()});
}
/* Task page blocks */
function moreHtml(id,bs){
 var m=moreOf(id),h='',ws=wantsOf(id),room=MORE_MAX-ws.length;
 var rows=function(arr){return arr.map(function(pr){var x=pr[0],i=pr[1],bonus=x.status==='done';
  return '<div class="mine ob"><div class="obi">'+(wlHas(x)?'<span class="wle" role="img" aria-label="'+esc(t('wl.on'))+'"><i class="ph-fill ph-eye"></i></span>':'')+(x.cover?'<img alt="" loading="lazy" src="'+coverUrl(x.cover,'M')+'" onerror="this.remove()">':'<span class="nc2">'+esc(x.title)+'</span>')+'</div><div><b>'+esc(x.title)+'</b><span>'+esc(x.author||t('add.unknownAuthor'))+'</span><span><span class="chipx'+(bonus?' bn':'')+'">'+esc(t(bonus?'wtr.bonusLabel':'wtr.tbrChip'))+'</span>'+(x.pr?' <span class="chipx pz">'+esc(t('prize.pending'))+'</span>':'')+(bonus?' '+stars(x.stars||0):'')+'</span>'+(bonus?'':'<div class="acts">'+(bs==='want'&&!x.pr?'<button data-act="makemain" data-id="'+id+'" data-i="'+i+'">'+esc(t('wtr.makeMain'))+'</button>':'')+'<button data-act="rmmore" data-id="'+id+'" data-i="'+i+'">'+esc(t('wtr.remove'))+'</button>'+(bs==='done'?'<button data-act="seefit" data-id="'+id+'" data-i="'+i+'">'+esc(t('wtr.seeFit'))+'</button>':'')+'</div>')+'</div></div>'}).join('')};
 var idx=m.map(function(x,i){return [x,i]});
 var w=idx.filter(function(p){return p[0].status!=='done'}),bn=idx.filter(function(p){return p[0].status==='done'});
 if(w.length)h+='<div class="ol">'+esc(t(bs==='done'?'wtr.alsoOn':'wtr.others'))+'</div>'+rows(w);
 if(bn.length)h+=rows(bn);
 if(room>0)h+='<button class="cta ghost" data-act="addanother" data-id="'+id+'">'+esc(t('wtr.addAnother'))+'</button><p class="nt">'+esc(room===1?t('wtr.canAddOne'):t('wtr.canAdd',{n:room}))+'</p>';
 else h+='<p class="nt lim">'+esc(t('wtr.limit'))+'</p><button class="cta dark" data-act="addtbrcur" data-id="'+id+'">'+esc(t('wtr.addTbr'))+'</button>';
 if(bs==='done')h+='<button class="lnk quiet" data-act="bonus" data-id="'+id+'">'+esc(t('wtr.bonusLink'))+'</button>';
 return h;
}
/* ---------- add-to-task sheet with fit badges ---------- */
function evid(id,bk){
 var hit=false,l=(POP&&POP[id])||[],x=tk(id),nt=nrm(bk.title);
 l.forEach(function(b){if(sameBk(b,bk))hit=true});
 (x.suggest||[]).forEach(function(g){var r=RB[g];if(!r||!nt)return;var rt=nrm(r.title);if(rt&&(rt.indexOf(nt)===0||nt.indexOf(rt)===0)&&(!r.author||!bk.author||nrm(r.author)===nrm(bk.author)))hit=true});
 if(RP&&RP[id]&&sameBk(RP[id],bk))hit=true;
 return hit;
}
function fitOf(id,bk){var x=tk(id);if(prizeRes(id,bk))return prizeOk(id,bk)?'best':'no';if(x.kind==='custom'||x.own)return 'possible';return evid(id,bk)?'best':'other'}
function myTaskIds(){var seen={};return (st.main||[]).concat(st.adv||[]).filter(function(id){if(!tk(id)||seen[id])return false;seen[id]=1;return true})}
function fitRow(id,fit,bk,cls){
 var x=tk(id),on=onTask(id,bk),full=!!st.books[id]&&wantsOf(id).length>=MORE_MAX;
 return '<button class="atr'+(on?' on':'')+'" data-id="'+esc(id)+'"'+(on?' data-on="1"':'')+'>'+ic(x.icon)+'<span class="atn"><b>'+esc(x.name)+'</b>'+(fit==='best'?'<em class="fit b">'+esc(t('wtr.bestFit'))+'</em>':fit==='possible'?'<em class="fit p">'+esc(t('wtr.possibleFit'))+'</em>':'')+(on?'<small>'+esc(t('wtr.onTask'))+'</small>':full?'<small>'+esc(t('wtr.taskFull'))+'</small>':'')+'</span>'+icb('caret-right','ar')+'</button>';
}
/* A reread task only fits a book the reader has already finished. */
function isReread(id){var x=tk(id);return !!x&&/\bre-?read/i.test(x.name+' '+(x.short||''))}
function readBefore(bk){if(!st)return false;var hit=false;Object.keys(st.books).forEach(function(id){var b=st.books[id];if(!b)return;if(b.status==='done'&&sameBk(b,bk))hit=true;(b.more||[]).forEach(function(m){if(m.status==='done'&&sameBk(m,bk))hit=true})});return hit}
function fitList(bk){
 var g={best:[],possible:[],other:[],no:[]},rb=readBefore(bk);myTaskIds().forEach(function(id){var f=fitOf(id,bk);if(!rb&&isReread(id)&&(f==='best'||f==='possible'))f='other';g[f].push(id)});
 var h='';
 if(g.best.length)h+=g.best.map(function(id){return fitRow(id,'best',bk)}).join('');
 if(g.possible.length)h+=g.possible.map(function(id){return fitRow(id,'possible',bk)}).join('');
 if(g.other.length)h+='<div class="hd2">'+esc(t('wtr.otherTasks'))+'</div>'+g.other.map(function(id){return fitRow(id,'other',bk)}).join('');
 return h;
}
function placeBook(id,bk,fromTbr){
 if(st&&!prizeOk(id,bk)){prizeBlock(id,bk);return Promise.resolve('prize')}
 return resolveBook(bk).then(function(book){
  if(!st)return;
  var r=addWant(id,book);
  if(r==='dup'){toast(t('wtr.already'));return r}
  if(r==='full'){toast(t('wtr.limit'));return r}
  if(fromTbr&&st.tbr)st.tbr=st.tbr.filter(function(m){return !sameBk(m,book)});
  if(!st.tbr||!st.tbr.length)delete st.tbr;
  closeSheet();toast(t('wtr.addedMore',{task:tk(id).name}));afterBookChange();return r;
 });
}
function openAtSheet(bk,o){
 o=o||{};
 if(!st){pendAdd=bk;location.hash='#/make';return}
 var inTbr=(st.tbr||[]).some(function(m){return sameBk(m,bk)});
 var cov=bk.coverUrl||(bk.cover&&typeof bk.cover==='number'?coverUrl(bk.cover,'M'):(bk.isbn?'https://covers.openlibrary.org/b/isbn/'+bk.isbn+'-M.jpg?default=false':''));
 var h='<div class="k">'+esc(t('wtr.atKicker'))+'</div><h3>'+esc(t('wtr.atTitle',{title:bk.title}))+wlBtn(bk,'sh')+'</h3><div class="ht2"><b>'+esc(t('wtr.hashtag'))+'</b></div><div class="atl">'+fitList(bk)+'</div>'+(o.fromTbr||inTbr?'':'<button class="cta ghost atb" data-tbr="1">'+esc(t('wtr.addTbr'))+'</button>');
 openSheet(h,function(e){
  [].forEach.call(e.querySelectorAll('.atr'),function(btn){btn.onclick=function(){
   if(btn.getAttribute('data-on')){toast(t('wtr.already'));return}
   btn.disabled=true;placeBook(btn.getAttribute('data-id'),bk,o.fromTbr).then(function(){btn.disabled=false});
  }});
  var tb=e.querySelector('[data-tbr]');if(tb)tb.onclick=function(){tb.disabled=true;resolveBook(bk).then(function(book){var r=tbrAdd(book);closeSheet();toast(t(r==='dup'?'wtr.tbrAlready':'wtr.addedTbr'));afterBookChange();clubNudge('want',book)})};
 });
}

/* ---------- watchlist: same key and shape as the books site buy page ---------- */
var WLK='wm-watchlist',WLI='wm-watchlist-intro',wlReg=[],wlTried={};
function wlLoad(){var a=rj(WLK);return Array.isArray(a)?a.filter(function(x){return x&&x.title}):[]}
function wlFind(bk,a){a=a||wlLoad();for(var i=0;i<a.length;i++)if(sameBk(a[i],bk))return i;return -1}
function wlHas(bk){return wlFind(bk)>=0}
function wlBtn(bk,cls){
 if(!bk||!bk.title)return '';
 var n=wlReg.push({title:String(bk.title),author:String(bk.author||''),isbn:isbnOk(bk.isbn)||''})-1,on=wlHas(bk);
 return '<button type="button" class="wlb'+(cls?' '+cls:'')+(on?' on':'')+'" data-wl="'+n+'" aria-pressed="'+on+'" aria-label="'+esc(t(on?'wl.on':'wl.add'))+'">'+(on?'<i class="ph-fill ph-eye"></i>':ic('eye'))+'</button>';
}
function wlSync(){
 [].forEach.call(document.querySelectorAll('.wlb[data-wl]'),function(b){var k=wlReg[Number(b.getAttribute('data-wl'))];if(!k)return;var on=wlHas(k);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',t(on?'wl.on':'wl.add'));b.innerHTML=on?'<i class="ph-fill ph-eye"></i>':ic('eye')});
}
function wlToggle(k){
 var a=wlLoad(),i=wlFind(k,a);
 if(i>=0){a.splice(i,1);wj(WLK,a);toast(t('wl.removed'))}
 else{a.push({title:k.title,author:k.author,isbn:k.isbn||''});wj(WLK,a);toast(t('wl.added'));
  if(!k.isbn)resolveBook(k).then(function(r){if(!r.isbn)return;var b=wlLoad(),j=wlFind(k,b);if(j>=0&&!b[j].isbn){b[j].isbn=r.isbn;wj(WLK,b);if(/^#\/watchlist/.test(location.hash))render()}})}
 wlSync();if(/^#\/watchlist/.test(location.hash))render();
}
function wlTap(k){
 if(wlHas(k)||rj(WLI)){wlToggle(k);return}
 var e=document.createElement('div');e.className='dim';
 e.innerHTML='<div class="pop" role="dialog" aria-modal="true"><i class="ph-duotone ph-eye big"></i><h4>'+esc(t('wl.introTitle'))+'</h4><p>'+esc(t('wl.introLine'))+'</p><button class="pb r" id="wly">'+esc(t('wl.introYes'))+'</button><button class="pb g" id="wln">'+esc(t('wl.introNo'))+'</button></div>';
 document.body.appendChild(e);
 e.querySelector('#wly').onclick=function(){e.remove();wj(WLI,1);wlToggle(k)};
 e.querySelector('#wln').onclick=function(){e.remove()};
}
document.addEventListener('click',function(ev){
 var b=ev.target.closest&&ev.target.closest('.wlb[data-wl]');if(!b)return;
 ev.preventDefault();ev.stopPropagation();var k=wlReg[Number(b.getAttribute('data-wl'))];if(k)wlTap(k);
},true);
function wlDecorate(){
 [].forEach.call(document.querySelectorAll('button.hit'),function(h){
  if(h.parentNode.classList.contains('hitw'))return;
  var bb=h.querySelector('b'),au=bb&&bb.nextElementSibling;if(!bb)return;
  var a=au?au.textContent.replace(/,\s*\d{4}$/,''):'';if(a===t('add.unknownAuthor'))a='';
  var w=document.createElement('div');w.className='hitw';h.parentNode.insertBefore(w,h);w.appendChild(h);
  w.insertAdjacentHTML('beforeend',wlBtn({title:bb.textContent,author:a}));
 });
}
function wlIsbn13(s){
 s=isbnOk(s);if(s.length!==10)return s;
 var b='978'+s.slice(0,9),sum=0;for(var i=0;i<12;i++)sum+=Number(b[i])*(i%2?3:1);return b+((10-sum%10)%10);
}
var BUYPAGE='https://books.wanderingmirages.com/buy/';
function wlRef(k){var i=wlIsbn13(k.isbn||'');return i.length===13?i:encodeURIComponent((k.title||'')+'|'+(k.author||''))}
function wlCheaper(k){var i=wlIsbn13(k.isbn||'');return BUYPAGE+'?book='+(i.length===13?i:encodeURIComponent((k.title||'')+'|'+(k.author||'')))}
function wlBuyUrl(a){return BUYPAGE+'?watch='+a.map(wlRef).join(',')}
function sWatchlist(){
 var a=wlLoad(),h=top(t('wl.title'),'#/',a.length?t(a.length===1?'wl.countOne':'wl.count',{n:a.length}):'');
 if(!a.length)return h+'<p class="msg">'+esc(t('wl.empty'))+'</p>';
 h+='<a class="wlop" target="_blank" rel="noopener" href="'+esc(wlBuyUrl(a))+'">'+ic('arrow-square-out')+esc(t('wl.openBuy'))+'</a>';
 h+='<div class="wlc">';
 a.forEach(function(k){
  var q=encodeURIComponent((k.title+' '+(k.author||'')).trim()),i13=wlIsbn13(k.isbn),i=isbnOk(k.isbn);
  var L=[];
  if(i13.length===13)L.push(['https://bookshop.org/a/133102/'+i13,t('wl.buyNew'),1]);
  L.push(['https://www.amazon.com/s?k='+q+'&i=stripbooks',t('wl.amazon')]);
  L.push(['https://www.walmart.com/search?q='+q,t('wl.walmart')]);
  L.push(['https://www.ebay.com/sch/i.html?_nkw='+q+'&_sacat=267',t('wl.ebay')]);
  if(i)L.push(['https://www.bookfinder.com/search/?isbn='+i,t('wl.finder')]);
  h+='<div class="wlcd"><div class="wlt">'+(i?'<img alt="" loading="lazy" data-t="'+esc(k.title)+'" src="https://covers.openlibrary.org/b/isbn/'+i+'-M.jpg?default=false" onerror="wmNoCover(this)">':'<span class="nc tt"><span>'+esc(k.title)+'</span></span>')+'<div><b>'+esc(k.title)+'</b><span>'+esc(k.author||t('wl.unknownAuthor'))+'</span></div>'+wlBtn(k,'rm')+'</div><div class="wll">'+L.map(function(x){return '<a'+(x[2]?' class="gold"':'')+' target="_blank" rel="noopener sponsored" href="'+esc(x[0])+'">'+esc(x[1])+'</a>'}).join('')+'</div><a class="wlcp" target="_blank" rel="noopener" href="'+esc(wlCheaper(k))+'">'+esc(t('wl.cheaper'))+'</a></div>';
  if(!i&&!wlTried[bkKey(k)]){wlTried[bkKey(k)]=1;resolveBook(k).then(function(r){if(!r.isbn)return;var b=wlLoad(),j=wlFind(k,b);if(j>=0&&!b[j].isbn){b[j].isbn=r.isbn;wj(WLK,b);if(/^#\/watchlist/.test(location.hash))render()}})}
 });
 return h+'</div>';
}
function openSheet(html,bind){
 closeSheet();var e=document.createElement('div');
 e.innerHTML='<div class="scrim" data-x="1"></div><div class="sheet bsh wsh" role="dialog" aria-modal="true">'+html+'</div>';
 sheetEl=e;document.body.appendChild(e);e.querySelector('.scrim').onclick=closeSheet;if(bind)bind(e);return e;
}

/* ---------- Read with Riku (or any shared challenge owner) ---------- */
var rw=null;
function rwBook(id){var p=RP[id];return p?{title:p.title,author:p.author||'',isbn:p.isbn||'',coverUrl:p.cover?grUrl(p.cover):''}:null}
function rwOwner(){return (friend&&friend.o)||t('join.rikuOwner')}
function openRw(id,step,club){
 var x=tk(id),bk=club?clubBook():rwBook(id);if(!x||!bk)return;
 if(!club&&isClub(bk))club=true;
 rw={id:id,tick:rw&&rw.id===id?rw.tick:true,club:!!club};var ow=rwOwner();
 var h,tick=function(){return '<label class="rwt"><input type="checkbox" id="rwt"'+(rw.tick?' checked':'')+'><span>'+esc(t('wtr.rwAlso',{title:bk.title}))+'</span></label>'};
 var hd='<div class="k">'+esc(club?t('club.rwKicker'):t('wtr.rwKicker',{owner:ow}))+'</div><h3>'+esc(bk.title)+'</h3><div class="ht2"><b>'+esc(t('wtr.hashtag'))+'</b></div>';
 if(step==='full'){
  h=hd.replace(/<div class="k">.*?<\/div><h3>.*?<\/h3>/,'<div class="k">'+esc(t('wtr.rwTask'))+'</div><h3>'+esc(t('wtr.fullTitle'))+'</h3>')+'<p class="rwp">'+esc(t('wtr.fullLine',{task:x.name}))+'</p>'+tick()+'<div class="atl">'+myTaskIds().map(function(i){var y=tk(i);return '<button class="atr" data-rep="'+esc(i)+'">'+ic(y.icon)+'<span class="atn"><b>'+esc(y.name)+'</b></span>'+icb('caret-right','ar')+'</button>'}).join('')+'</div>';
 }else if(step==='none'){
  h=hd.replace(/<div class="k">.*?<\/div><h3>.*?<\/h3>/,'<div class="k">'+esc(t('wtr.rwTask'))+'</div><h3>'+esc(t('wtr.noChTitle'))+'</h3>')+'<p class="rwp">'+esc(t('wtr.noChLine',{task:x.name}))+'</p>'+tick()+'<button class="cta" data-start="1">'+esc(t('wtr.startTask'))+'</button><button class="cta ghost" data-own="1">'+esc(t('wtr.buildOwn'))+'</button>';
 }else{
  h=hd+(club?'<button class="atr dk" data-o="along">'+ic('users-three')+'<span class="atn"><b>'+esc(t('club.rwAlong'))+'</b><small>'+esc(t('club.rwAlongSub'))+'</small></span>'+icb('caret-right','ar')+'</button>':'')+'<button class="atr'+(club?'':' dk')+'" data-o="book">'+ic('bookmark-simple')+'<span class="atn"><b>'+esc(t('wtr.rwBook'))+'</b><small>'+esc(t('wtr.rwBookSub'))+'</small></span>'+icb('caret-right','ar')+'</button><button class="atr" data-o="task">'+ic(x.icon)+'<span class="atn"><b>'+esc(t('wtr.rwTask'))+'</b><small>'+esc(x.name)+'</small></span>'+icb('caret-right','ar')+'</button>'+tick()+'<button class="atr" data-o="join">'+ic('users-three')+'<span class="atn"><b>'+esc(club?t('club.rwUse',{owner:ow}):t('wtr.rwJoin',{owner:ow}))+'</b><small>'+esc(club?t('club.rwUseSub',{owner:ow}):t('wtr.rwJoinSub',{owner:ow}))+'</small></span>'+icb('caret-right','ar')+'</button>';
 }
 openSheet(h,function(e){
  var tk2=e.querySelector('#rwt');if(tk2)tk2.onchange=function(){rw.tick=tk2.checked};
  [].forEach.call(e.querySelectorAll('[data-o]'),function(b){b.onclick=function(){
   var o=b.getAttribute('data-o');
   if(o==='along'){clubAlong(true);return}
   if(o==='book'){closeSheet();openAtSheet(bk);return}
   if(o==='join'){closeSheet();joinFlow(friend);return}
   if(!st){openRw(id,'none',club);return}
   if(myTaskIds().indexOf(id)>=0){rwAddTask(id,bk,false);return}
   if(!isHand(st)||st.main.length>=21){openRw(id,'full',club);return}
   rwAddTask(id,bk,false);
  }});
  [].forEach.call(e.querySelectorAll('[data-rep]'),function(b){b.onclick=function(){rwAddTask(id,bk,b.getAttribute('data-rep'))}});
  var s1=e.querySelector('[data-start]');if(s1)s1.onclick=function(){
   closeSheet();var s=mkState('custom',{main:[id],own:ownFor([id]),name:t('names.custom')});begin(s);toast(t('wtr.started'));
   if(rw.tick&&prizeOk(id,bk))resolveBook(bk).then(function(book){addWant(id,book);afterBookChange()});
   setTimeout(function(){location.hash='#/task/'+id},50);
  };
  var s2=e.querySelector('[data-own]');if(s2)s2.onclick=function(){closeSheet();pendAdd=rw.tick?bk:null;newDraft();location.hash='#/make'};
 });
}
function rwAddTask(id,bk,replaceId){
 var x=tk(id);
 if(myTaskIds().indexOf(id)<0){
  if(replaceId){var ix=st.main.indexOf(replaceId);if(ix>=0)st.main[ix]=id;else{ix=st.adv.indexOf(replaceId);if(ix>=0)st.adv[ix]=id}}
  else st.main.push(id);
  if(x.own||String(id).indexOf('own-')===0)st.own=Object.assign(st.own||{},ownFor([id]));
  toast(t('wtr.taskAdded',{task:x.name}));
 }
 var go=function(){closeSheet();save();location.hash='#/task/'+id;render()};
 if(rw&&rw.tick&&!prizeOk(id,bk)){go();setTimeout(function(){prizeBlock(id,bk)},400);return}
 if(rw&&rw.tick)resolveBook(bk).then(function(book){addWant(id,book);go();fillIsbns()});else go();
}

/* ---------- spines coloured from the main pick's cover ---------- */
function domColor(img){
 var c=document.createElement('canvas');c.width=c.height=24;var x=c.getContext('2d');x.drawImage(img,0,0,24,24);
 var d=x.getImageData(0,0,24,24).data,b={},best=null,bs=0,i,k;
 for(i=0;i<d.length;i+=4){
  var r=d[i],g=d[i+1],bl=d[i+2],mx=Math.max(r,g,bl),mn=Math.min(r,g,bl),l=(mx+mn)/510,s=mx?(mx-mn)/mx:0;
  if(l>.88||l<.1)continue;
  k=(r>>5)+','+(g>>5)+','+(bl>>5);var o=b[k]||(b[k]={n:0,r:0,g:0,b:0,s:0});o.n++;o.r+=r;o.g+=g;o.b+=bl;o.s+=s*(1-Math.abs(l-.42));
 }
 for(k in b){var q=b[k],sc=q.n*(.08+q.s/q.n);if(sc>bs){bs=sc;best=q}}
 if(!best)return [205,190,160];
 var c2=[best.r/best.n,best.g/best.n,best.b/best.n],l2=(.299*c2[0]+.587*c2[1]+.114*c2[2])/255;if(l2>.72)c2=c2.map(function(v){return v*.72/l2});
 return c2.map(Math.round);
}
function inkOn(c){return (.299*c[0]+.587*c[1]+.114*c[2])/255>.6?'#1d1b19':'#ffffff'}
function spineVars(b){var c=b.col;return '--sb:rgb('+c.join(',')+');--sf:'+inkOn(c)+';--si:url('+coverUrl(b.cover,'M')+')'}
function spines(){
 if(!st||cardStatic)return;
 [].forEach.call(document.querySelectorAll('.tile.want:not(.hasc),.tile.reading:not(.hasc)'),function(tl){
  var id=tl.getAttribute('data-id'),b=id&&st.books[id];if(!b||!b.cover||colTried[b.cover])return;
  colTried[b.cover]=1;
  var im=new Image();im.crossOrigin='anonymous';
  im.onload=function(){
   try{var c=domColor(im);b.col=c;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}
    var t2=document.querySelector('.tile[data-id="'+id+'"]');if(t2){t2.setAttribute('style',spineVars(b));t2.classList.add('hasc')}}catch(e){/* cross-origin canvas: keep the plain spine */}
  };
  im.onerror=function(){};im.src=coverUrl(b.cover,'M');
 });
}
/* ---------- My WM book profile ---------- */
function profBooks(){
 var map={},list=[];
 function put(b,id,status){
  var k=bkKey(b),e=map[k];
  if(!e){e=map[k]={key:k,title:b.title,author:b.author||'',cover:b.cover||0,isbn:b.isbn||'',tasks:[],status:'tbr',stars:0,date:''};list.push(e)}
  if(!e.isbn&&b.isbn)e.isbn=b.isbn;if(!e.cover&&b.cover)e.cover=b.cover;
  if(id&&e.tasks.indexOf(id)<0)e.tasks.push(id);
  if(status==='done'){e.status='done';e.stars=b.stars||e.stars;e.date=b.date||e.date}
  else if(status==='reading'&&e.status!=='done')e.status='reading';
 }
 allStates().forEach(function(s){
  withState(s,function(){
   Object.keys(s.books||{}).forEach(function(id){
    var b=s.books[id];if(!b||!b.title||!tk(id))return;
    put(b,id,b.status);(b.more||[]).forEach(function(m){put(m,id,m.status==='done'?'done':'want')});
   });
   (s.tbr||[]).forEach(function(m){put(m,'','want')});
  });
 });
 return list;
}
function taskShelf(id){
 var m=taskSlugs(),k;for(k in m)if(m[k]===id)return k;
 var x=tk(id);return x?(String(x.short||x.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'task'):'task';
}
function taskShort(id){var x=tk(id);return x?x.short:''}
/* The Wider meter counts only what the app knows: kinds of book = tasks with a finished book, translated = finished books on the Translated task. Countries need a country for each book, which the app does not store yet. */
function wider(){
 var kinds={},trans=0;
 allStates().forEach(function(s){withState(s,function(){Object.keys(s.books||{}).forEach(function(id){var b=s.books[id];if(!tk(id)||!b)return;
  var n=(b.status==='want'||b.status==='reading'?0:1)+bonusCount(b);
  if(n>0)kinds[id]=1;
  if(id==='1')trans+=n;
 })})});
 return {kinds:Object.keys(kinds).length,trans:trans,countries:null};
}
function bonusCount(b){return (b.more||[]).filter(function(m){return m.status==='done'}).length}
function profRow(e){
 var chips=e.tasks.length?e.tasks.map(function(id){return '<span class="tk">'+esc(taskShort(id))+'</span>'}).join(''):'<span class="tk no">'+esc(t('wtr.noTask'))+'</span><button class="sm" data-act="atbook" data-k="'+esc(e.key)+'">'+esc(t('wtr.addToTask'))+'</button>'+wlBtn(e,'sm');
 var ni=e.isbn?'':'<div class="ni">'+esc(t('wtr.noIsbnBook'))+'<div class="bs"><button data-act="isbned" data-k="'+esc(e.key)+'">'+esc(t('wtr.pickEdition'))+'</button><button data-act="isbntype" data-k="'+esc(e.key)+'">'+esc(t('wtr.typeIsbn'))+'</button></div></div>';
 var fu=st&&firstUpOf(st),fuTag=fu&&e.tasks.indexOf(fu.id)>=0&&sameBk(e,fu.b)?'<span class="tk fup2">'+esc(t('sh.firstUp'))+'</span>':'';
 return '<div class="prow"><div class="obi pi">'+(wlHas(e)?'<span class="wle" role="img" aria-label="'+esc(t('wl.on'))+'"><i class="ph-fill ph-eye"></i></span>':'')+(e.cover?'<img alt="" loading="lazy" src="'+coverUrl(e.cover,'M')+'" onerror="this.remove()">':'<span class="nc2">'+esc(e.title)+'</span>')+'</div><div class="pr1"><b>'+esc(e.title)+'</b><span class="pa">'+esc(e.author||t('add.unknownAuthor'))+'</span><div>'+fuTag+chips+'</div>'+ni+'</div></div>';
}
function sProfile(){
 var list=profBooks(),w=wider(),h=top(t('wtr.profileTitle'),'#/card',null,true);
 var tasksN=list.reduce(function(a,e){e.tasks.forEach(function(i){a[i]=1});return a},{});
 var nt=Object.keys(tasksN).length;
 h+=commitBanners()+'<div class="wprof"><div class="mt"><div class="h">'+esc(t('wtr.meterTitle'))+'</div><div class="s">'+esc(t('wtr.meterSub'))+'</div><div class="tt3"><div><i>'+(w.countries==null?'&ndash;':w.countries)+'</i>'+esc(t('wtr.meterCountries'))+'</div><div><i>'+w.kinds+'</i>'+esc(t('wtr.meterKinds'))+'</div><div><i>'+w.trans+'</i>'+esc(t('wtr.meterTrans'))+'</div></div></div>';
 h+='<h3 class="ph3">'+esc(t('wtr.myBooks'))+'</h3><div class="cn2">'+esc(t(list.length===1?'wtr.countOne':'wtr.count',{n:list.length,m:nt}))+'</div>';
 if(!list.length)h+='<p class="msg">'+esc(t('wtr.empty'))+'</p>';
 else{
  h+='<button class="cta dark" data-act="gropen">'+esc(t('wtr.export'))+'</button>';
  [['tbr','wtr.gTbr'],['reading','wtr.gReading'],['done','wtr.gRead']].forEach(function(g){
   var l=list.filter(function(e){return e.status===g[0]});if(!l.length)return;
   h+='<div class="g2"><div class="l">'+esc(t(g[1]))+' <span class="cn2">'+l.length+'</span></div>'+l.map(profRow).join('')+'</div>';
  });
 }
 return h+'</div>'+nav('card');
}
function hashHtml(){return '<div class="ht"><b>'+esc(t('wtr.hashtag'))+'</b> '+esc(t('wtr.hashLine'))+'</div>'}

/* ---------- Export to Goodreads ---------- */
function csvCell(v){v=String(v==null?'':v);return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function grRows(opt,skipNoIsbn){
 var rows=[['Title','Author','ISBN','My Rating','Date Read','Shelves','Bookshelves']];
 profBooks().forEach(function(e){
  if(skipNoIsbn&&!e.isbn)return;
  var shelf=e.status==='done'?'read':e.status==='reading'?'currently-reading':'to-read',bs=[];
  if(opt.chal&&e.tasks.length)bs.push('my-2027-challenge');
  if(opt.tasks)e.tasks.forEach(function(id){var s=taskShelf(id);if(bs.indexOf(s)<0)bs.push(s)});
  rows.push([e.title,e.author,e.isbn,e.status==='done'&&e.stars?e.stars:'',e.status==='done'&&e.date?e.date.slice(0,10).replace(/-/g,'/'):'',shelf,bs.join(' ')]);
 });
 return rows;
}
function grCsv(opt,skip){return grRows(opt,skip).map(function(r){return r.map(csvCell).join(',')}).join('\r\n')+'\r\n'}
var exOpt={chal:true,tasks:true};
function openExport(){
 var shelves=['my-2027-challenge'],seen={};
 profBooks().forEach(function(e){e.tasks.forEach(function(id){var s=taskShelf(id);if(!seen[s]){seen[s]=1;shelves.push(s)}})});
 var h='<h3>'+esc(t('wtr.exportTitle'))+'</h3><p>'+esc(t('wtr.exp1'))+'</p><p>'+esc(t('wtr.exp2'))+'</p><p>'+esc(t('wtr.exp3'))+'</p><div class="shv">'+shelves.slice(0,12).map(function(s){return '<code>'+esc(s)+'</code>'}).join('')+'</div>'
  +'<label class="rwt"><input type="checkbox" id="xc"'+(exOpt.chal?' checked':'')+'><span>'+esc(t('wtr.tickChal'))+'</span></label><label class="rwt"><input type="checkbox" id="xt"'+(exOpt.tasks?' checked':'')+'><span>'+esc(t('wtr.tickTasks'))+'</span></label>'
  +'<button class="cta" data-dl="1">'+esc(t('wtr.download'))+'</button><div class="hd2">'+esc(t('wtr.thenImport'))+'</div><ol class="steps">'+[1,2,3,4].map(function(n){return '<li>'+esc(t('wtr.step'+n))+'</li>'}).join('')+'</ol>';
 fillIsbns();
 openSheet(h,function(e){
  e.querySelector('#xc').onchange=function(){exOpt.chal=this.checked};e.querySelector('#xt').onchange=function(){exOpt.tasks=this.checked};
  e.querySelector('[data-dl]').onclick=function(){
   var miss=profBooks().filter(function(b){return !b.isbn});
   if(miss.length){closeSheet();isbnPop()}else{closeSheet();grDownload(false)}
  };
 });
}
function grDownload(skip){
 var bl=new Blob([grCsv(exOpt,skip)],{type:'text/csv;charset=utf-8'});dlBlob(bl,'my-2027-reading-challenge-goodreads.csv');toast(t('share.downloaded'));track('export_goodreads',{});
}
var popEl=null;
function closePop(){if(popEl){popEl.remove();popEl=null}}
function showPop(html,bind){
 closePop();var e=document.createElement('div');e.className='dim';e.innerHTML='<div class="pop ipop" role="dialog" aria-modal="true">'+html+'</div>';
 document.body.appendChild(e);popEl=e;if(bind)bind(e);return e;
}
function grLink(b){return 'https://www.goodreads.com/search?q='+encodeURIComponent(b.title+' '+(b.author||''))}
function isbnPop(fixed){
 var miss=profBooks().filter(function(b){return !b.isbn});
 if(!miss.length){
  if(!fixed){closePop();grDownload(false);return}
  showPop('<h4>'+esc(t('wtr.allFixed'))+'</h4><button class="pb r" data-d="all">'+esc(t('wtr.download'))+'</button>',function(e){e.querySelector('[data-d=all]').onclick=function(){closePop();grDownload(false)}});
  return;
 }
 var h='<h4>'+esc(miss.length===1?t('wtr.noIsbnOne'):t('wtr.noIsbnMany',{n:miss.length}))+'</h4><p>'+esc(t('wtr.noIsbnLine'))+'</p><div class="ipl">'+miss.map(function(b){
  return '<div class="bk2">'+(b.cover?'<img alt="" src="'+coverUrl(b.cover,'M')+'" onerror="this.remove()">':'<span class="nc2">'+esc(b.title)+'</span>')+'<div><b>'+esc(b.title)+'</b><span class="pa">'+esc(b.author||'')+'</span><div class="bb"><button data-act="isbned" data-k="'+esc(b.key)+'" data-pop="1">'+esc(t('wtr.pickEdition'))+'</button><button data-act="isbntype" data-k="'+esc(b.key)+'" data-pop="1">'+esc(t('wtr.typeIsbn'))+'</button></div><a class="glk" target="_blank" rel="noopener" href="'+esc(grLink(b))+'">'+esc(t('wtr.findGr'))+'</a></div></div>';
 }).join('')+'</div><button class="pb r" data-d="all">'+esc(t('wtr.download'))+'</button><button class="pb g" data-d="skip">'+esc(t('wtr.skipDownload'))+'</button>';
 showPop(h,function(e){
  e.querySelector('[data-d=all]').onclick=function(){closePop();grDownload(false)};
  e.querySelector('[data-d=skip]').onclick=function(){closePop();grDownload(true)};
  e.querySelectorAll('[data-act]').forEach(function(b){b.addEventListener('click',function(ev){ev.stopPropagation();wtrClick(b.dataset.act,b.dataset,b)})});
 });
}
function profByKey(k){return profBooks().filter(function(e){return e.key===k})[0]}
function afterIsbn(fromPop){save();closePop();toast(t('wtr.saved'));if(fromPop){isbnPop(true)}else if(location.hash==='#/profile')render()}
function editionPop(k,fromPop){
 var b=profByKey(k);if(!b)return;
 showPop('<h4>'+esc(t('wtr.pickEdition'))+'</h4><p>'+esc(t('wtr.editionLine',{book:b.title+(b.author?', '+b.author:'')}))+'</p><div class="edl"><p class="msg">'+esc(t('wtr.editionLoading'))+'</p></div><button class="pb g" data-b="1">'+esc(t('wtr.back'))+'</button>',function(e){
  e.querySelector('[data-b]').onclick=function(){closePop();if(fromPop)isbnPop(true)};
  fetch('https://openlibrary.org/search.json?limit=1&fields=key&title='+encodeURIComponent(b.title)+'&author='+encodeURIComponent(b.author||'')).then(function(r){return r.json()}).then(function(j){
   var key=j.docs&&j.docs[0]&&j.docs[0].key;if(!key)throw 0;
   return fetch('https://openlibrary.org'+key+'/editions.json?limit=40');
  }).then(function(r){return r.json()}).then(function(j){
   var eds=(j.entries||[]).map(function(x){var i=pickIsbn((x.isbn_13||[]).concat(x.isbn_10||[]));return i?{isbn:i,year:String(x.publish_date||'').replace(/^.*?(\d{4}).*$/,'$1'),fmt:x.physical_format||'',pub:(x.publishers||[])[0]||'',cover:(x.covers||[])[0]||0}:null}).filter(Boolean).slice(0,12);
   if(!eds.length)throw 0;
   var box=e.querySelector('.edl');if(!box)return;
   box.innerHTML=eds.map(function(d,i){return '<button class="ed" data-i="'+i+'">'+(d.cover>0?'<img alt="" src="'+coverUrl(d.cover,'M')+'">':'<span class="nc2"></span>')+'<div><b>'+esc(d.year||'')+'</b><span>'+esc(d.fmt)+(d.fmt&&d.pub?'<br>':'')+esc(d.pub)+'</span></div></button>'}).join('');
   [].forEach.call(box.querySelectorAll('.ed'),function(btn){btn.onclick=function(){setIsbn(b,eds[Number(btn.dataset.i)].isbn);afterIsbn(fromPop)}});
  }).catch(function(){var box=e.querySelector('.edl');if(box)box.innerHTML='<p class="msg">'+esc(t('wtr.editionNone'))+'</p>'});
 });
}
function typePop(k,fromPop){
 var b=profByKey(k);if(!b)return;
 showPop('<h4>'+esc(t('wtr.typeIsbn'))+'</h4><p>'+esc(t('wtr.isbnLine',{book:b.title+(b.author?', '+b.author:'')}))+'</p><div class="fld"><input id="isbnin" inputmode="numeric" autocomplete="off" maxlength="17" aria-label="ISBN"><i id="isbnmk"></i></div><div class="ok" id="isbnmsg" role="status"></div><button class="pb r" id="isbnsave" disabled>'+esc(t('wtr.save'))+'</button><button class="pb g" data-b="1">'+esc(t('wtr.back'))+'</button>',function(e){
  var inp=e.querySelector('#isbnin'),sv=e.querySelector('#isbnsave'),mk=e.querySelector('#isbnmk'),msg=e.querySelector('#isbnmsg');
  inp.focus();
  inp.oninput=function(){var v=inp.value.trim(),ok=isbnOk(v);sv.disabled=!ok;mk.textContent=ok?'✓':'';msg.textContent=!v?'':ok?t('wtr.isbnOk'):t('wtr.isbnBad');msg.className='ok'+(v&&!ok?' bad':'')};
  sv.onclick=function(){var v=isbnOk(inp.value);if(!v)return;setIsbn(b,v);afterIsbn(fromPop)};
  e.querySelector('[data-b]').onclick=function(){closePop();if(fromPop)isbnPop(true)};
 });
}

/* ---------- Read one more (bonus reads) ---------- */
function openBonus(id){
 var ws=wantsOf(id),h='<h3>'+esc(t('wtr.bonusTitle'))+'</h3><p>'+esc(t('wtr.bonusPick'))+'</p>'+ws.map(function(x,i){return '<button class="atr" data-w="'+i+'">'+(x.cover?'<img class="mi" alt="" src="'+coverUrl(x.cover,'M')+'" onerror="this.remove()">':ic('book-open'))+'<span class="atn"><b>'+esc(x.title)+'</b><small>'+esc(x.author||'')+'</small></span>'+icb('caret-right','ar')+'</button>'}).join('')+'<button class="atr" data-n="1">'+ic('magnifying-glass')+'<span class="atn"><b>'+esc(t('wtr.bonusNew'))+'</b><small>'+esc(t('wtr.bonusNone'))+'</small></span>'+icb('caret-right','ar')+'</button>';
 openSheet(h,function(e){
  [].forEach.call(e.querySelectorAll('[data-w]'),function(b){b.onclick=function(){
   var x=ws[Number(b.dataset.w)];closeSheet();
   addS={id:id,q:'',results:null,loading:false,err:false,chosen:{title:x.title,author:x.author||'',cover:x.cover||0,isbn:x.isbn||''},stars:0,date:today(),finish:true,bonus:true};
   location.hash==='#/add/'+id?render():location.hash='#/add/'+id;
  }});
  e.querySelector('[data-n]').onclick=function(){closeSheet();addS={id:id,q:'',results:null,loading:false,err:false,chosen:null,stars:0,date:today(),prior:null,bonus:true};location.hash='#/add/'+id};
 });
}
function bonusSave(c,dateV){
 var bid=addS.id,p0=st.books[bid];
 if(!p0){addS=null;return}
 var mm=moreOf(bid).filter(function(m){return !sameBk(m,c)});
 mm.push(Object.assign(plain(c),{stars:addS.stars,date:dateV,status:'done'}));
 p0.more=mm;addS=null;save();fillIsbns();location.hash='#/task/'+bid;
}

/* ---------- clicks ---------- */
function wtrClick(a,d,b){
 if(a==='makemain'){makeMain(d.id,Number(d.i));return true}
 if(a==='rmmore'){rmMore(d.id,Number(d.i));return true}
 if(a==='addanother'){addS={id:d.id,q:'',results:null,loading:false,err:false,chosen:null,stars:0,date:today(),prior:null,another:true};location.hash='#/add/'+d.id;return true}
 if(a==='addtbrcur'){addS={id:d.id,q:'',results:null,loading:false,err:false,chosen:null,stars:0,date:today(),prior:null,tbr:true};location.hash='#/add/'+d.id;return true}
 if(a==='seefit'){var x=moreOf(d.id)[Number(d.i)];if(x)openAtSheet(plain(x));return true}
 if(a==='bonus'){openBonus(d.id);return true}
 if(a==='gropen'){openExport();return true}
 if(a==='atbook'){var e=profByKey(d.k);if(e)openAtSheet({title:e.title,author:e.author,cover:e.cover,isbn:e.isbn},{fromTbr:true});return true}
 if(a==='isbned'){editionPop(d.k,!!d.pop);return true}
 if(a==='isbntype'){typePop(d.k,!!d.pop);return true}
 if(a==='rwr'){openRw(d.id);return true}
 if(a==='buildown'){newDraft();location.hash='#/make';return true}
 return false;
}
function deepAdd(){
 var q=new URLSearchParams(location.search),a=q.get('add');if(a==null)return;
 var bk={title:q.get('title')||'',author:q.get('author')||'',isbn:''},j=null;
 try{j=JSON.parse(a)}catch(e){}
 if(j&&typeof j==='object'){bk.title=String(j.title||bk.title);bk.author=String(j.author||bk.author);bk.isbn=isbnOk(j.isbn);if(Number(j.cover)>0)bk.cover=Number(j.cover)}
 else{var iv=isbnOk(a);if(iv)bk.isbn=iv;else if(!bk.title)bk.title=a}
 try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}
 var fin=function(){
  if(!bk.title)return;
  if(!st){pendAdd=bk;location.hash='#/make';return}
  if(!/^#\/(card|list)/.test(location.hash))location.hash='#/card';
  setTimeout(function(){openAtSheet(bk)},250);
 };
 if(!bk.title&&bk.isbn){
  fetch('https://openlibrary.org/api/books?bibkeys=ISBN:'+bk.isbn+'&format=json&jscmd=data').then(function(r){return r.json()}).then(function(j2){var d=j2['ISBN:'+bk.isbn]||{};bk.title=d.title||'';bk.author=((d.authors||[])[0]||{}).name||''}).catch(function(){}).then(function(){if(!bk.title)bk.title='ISBN '+bk.isbn;fin()});
 }else fin();
}

/* ---------- prize checks: a winner task takes only a book on that prize's list (prize.js) ---------- */
function prizeRes(id,bk){return window.WMPrize?WMPrize.check(id,bk):null}
function pendingOn(id,bk){var b=st&&st.books[id];if(!b)return false;if(b.pr&&sameBk(b,bk))return true;return moreOf(id).some(function(m){return m.pr&&sameBk(m,bk)})}
function prizeOk(id,bk){var r=prizeRes(id,bk);return !r||r.ok||pendingOn(id,bk)}
function bkImg(b){return b.coverUrl||(typeof b.cover==='number'&&b.cover?coverUrl(b.cover,'M'):'')||(b.coverId?coverUrl(b.coverId,'M'):'')||(typeof b.cover==='string'&&/^https?:/.test(b.cover)?b.cover:'')||(b.isbn?'https://covers.openlibrary.org/b/isbn/'+b.isbn+'-M.jpg?default=false':'')}
function bkHead(b){var img=bkImg(b);return '<div class="bsb">'+(img?'<img alt="" src="'+esc(img)+'" onerror="this.style.visibility=\'hidden\'">':'<div class="bsn"></div>')+'<div><b>'+esc(b.title)+'</b><span>'+esc(b.author||t('add.unknownAuthor'))+'</span></div></div>'}
function prizeBlock(id,bk){
 var x=tk(id),lab=WMPrize.label(id),rej=st&&st.prej&&st.prej[id+'|'+bkKey(bk)];
 var h='<div class="k">'+esc(x.name)+'</div>'+bkHead(bk)+'<p class="pzm">'+esc(t('prize.notOn',{prize:lab}))+'</p>'+(rej?'<p class="nt lim pzr">'+esc(t('prize.rejected'))+'</p>':'<button class="cta dark" data-pzsend="1">'+esc(t('prize.send'))+'</button>')+'<button class="cta ghost" data-pzother="1">'+esc(t('prize.pickOther'))+'</button>';
 openSheet(h,function(e){
  var s=e.querySelector('[data-pzsend]');if(s)s.onclick=function(){prizeReviewSheet(id,bk)};
  e.querySelector('[data-pzother]').onclick=function(){closeSheet();if(location.hash==='#/add/'+id){if(addS)addS.chosen=null;render()}else location.hash='#/add/'+id};
 });
}
function prizeReviewSheet(id,bk){
 var x=tk(id),lab=WMPrize.label(id);
 var h='<div class="k">'+esc(t('prize.reviewTitle'))+'</div>'+bkHead(bk)+'<dl class="pzf"><dt>'+esc(t('prize.bookLab'))+'</dt><dd>'+esc(bk.title)+(bk.author?', '+esc(bk.author):'')+'</dd><dt>'+esc(t('prize.taskLab'))+'</dt><dd>'+esc(x.name)+'</dd></dl><label class="lab" for="pzn">'+esc(t('prize.whereLab'))+'</label><textarea class="in pzn" id="pzn" maxlength="300" rows="3" placeholder="'+esc(t('prize.wherePh'))+'"></textarea><button class="cta dark" data-pzgo="1">'+esc(t('prize.sendBtn'))+'</button><button class="cta ghost" data-pzback="1">'+esc(t('prize.back'))+'</button>';
 openSheet(h,function(e){
  e.querySelector('[data-pzback]').onclick=function(){prizeBlock(id,bk)};
  var go=e.querySelector('[data-pzgo]');go.onclick=function(){
   if(!fb()){toast(t('prize.sendFail'));return}
   var note=(e.querySelector('#pzn').value||'').trim().slice(0,300);go.disabled=true;
   resolveBook(bk).then(function(book){
    return wmFB.prizeReview({title:book.title,author:book.author,isbn:book.isbn,taskId:id,prize:lab,note:note}).then(function(rid){
     addPending(id,book,rid);
     openSheet('<div class="k">'+esc(x.name)+'</div><h3>'+esc(t('prize.sent'))+'</h3><p>'+esc(t('prize.sentLine'))+'</p><button class="cta dark" data-pzok="1">'+esc(t('prize.ok'))+'</button>',function(e2){e2.querySelector('[data-pzok]').onclick=function(){closeSheet();if(location.hash==='#/task/'+id)render();else location.hash='#/task/'+id}});
    });
   }).catch(function(){go.disabled=false;toast(t('prize.sendFail'))});
  };
 });
}
/* A book waiting for review: a provisional entry when the task is empty, otherwise one of the other books. Never the main pick. */
function addPending(id,book,rid){
 if(!st)return;var nb=Object.assign(plain(book),{pr:'p',rid:rid||''}),b=st.books[id];
 if(!b)st.books[id]=Object.assign(nb,{stars:0,date:'',status:'want',since:''});
 else if(onTask(id,nb))return;
 else if(wantsOf(id).length>=MORE_MAX){toast(t('wtr.limit'));return}
 else b.more=moreOf(id).concat([nb]);
 save();
}
function clean(b){var o=plain(b);delete o.pr;delete o.rid;return o}
function eachPending(fn){if(!st)return;Object.keys(st.books).forEach(function(id){var b=st.books[id];if(!b)return;if(b.pr)fn(id,b,true);moreOf(id).forEach(function(m){if(m.pr)fn(id,m,false)})})}
function dropPending(id,e){
 var b=st.books[id];if(!b)return;
 if(b===e){var pm=moreOf(id);if(pm.length){var f0=pm[0];st.books[id]=Object.assign(plain(f0),{stars:f0.status==='done'?f0.stars:0,date:f0.status==='done'?f0.date:'',status:f0.status==='done'?'done':'want',since:''});if(pm.length>1)st.books[id].more=pm.slice(1)}else delete st.books[id];return}
 var m=moreOf(id).filter(function(x){return x!==e});if(m.length)b.more=m;else delete b.more;
}
function prizeSync(){
 if(!fb()||!window.WMPrize)return;
 wmFB.approvedPrize().then(function(l){WMPrize.setApproved(l)}).catch(function(){});
 var any=false;eachPending(function(){any=true});if(!any)return;
 wmFB.myPrizeReviews().then(function(rs){
  var by={},ch=false,list=[];rs.forEach(function(r){by[r.id]=r});
  eachPending(function(id,e){list.push([id,e])});
  list.forEach(function(p){var id=p[0],e=p[1],r=by[e.rid];if(!r)return;
   if(r.status==='approved'){delete e.pr;delete e.rid;ch=true}
   else if(r.status==='rejected'){dropPending(id,e);st.prej=st.prej||{};st.prej[id+'|'+bkKey(e)]=1;st.pzNote=(st.pzNote||[]).concat([{title:e.title,id:id}]);tbrAdd(clean(e));ch=true}
  });
  if(ch){save();render()}
 }).catch(function(){});
}
function prizeNotes(){
 if(!st||!st.pzNote||!st.pzNote.length)return '';
 return st.pzNote.map(function(n,i){return '<div class="cban pzn2 noprint" role="status">'+ic('info')+'<div><span>'+esc(t('prize.rejNote',{title:n.title}))+'</span><button class="cta" data-act="pzok" data-i="'+i+'">'+esc(t('prize.ok'))+'</button></div></div>'}).join('');
}
/* Riku's review page: #/reviews */
var RV={list:null,busy:false,err:false};
/* Owner: Riku's account carries the custom claim owner:true (set by the claimOwner function after an email sign-in). */
function isAdmin(){return !!fb()&&!!wmFB.isOwner}
function ownerUi(){
 var a=document.querySelector('.sitebar .ow');if(!a)return;var on=isAdmin();a.hidden=!on;var a2=document.querySelector('.sitebar .ow2');if(a2)a2.hidden=!on;document.body.classList.toggle('isowner',on);
 if(!on){RV.count=null;return}
 var c=a.querySelector('.ocn');if(c)c.textContent=RV.count?String(RV.count):'';
 if(RV.count==null&&!RV.counting){RV.counting=true;wmFB.reviewList().then(function(l){RV.count=l.length;RV.counting=false;ownerUi()}).catch(function(){RV.counting=false})}
}
function sReviews(){
 var h=top(t('reviews.title'),'#/');
 if(!isAdmin())return h+'<p class="msg">'+esc(t('reviews.only'))+'</p>';
 if(!RV.list&&!RV.busy){RV.busy=true;wmFB.reviewList().then(function(l){RV.list=l.sort(function(a,b){return a.createdAt-b.createdAt});RV.count=l.length;ownerUi();RV.busy=false;RV.err=false;render()}).catch(function(){RV.busy=false;RV.err=true;RV.list=[];render()})}
 if(!RV.list)return h+'<p class="msg">'+esc(t('reviews.loading'))+'</p>';
 if(RV.err)return h+'<p class="msg">'+esc(t('reviews.fail'))+'</p>';
 if(!RV.list.length)return h+'<p class="msg">'+esc(t('reviews.none'))+'</p>';
 return h+'<div class="rvl">'+RV.list.map(function(r,i){var x=tk(r.taskId);return '<div class="rvr"><b>'+esc(r.title)+'</b><span>'+esc(r.author||t('add.unknownAuthor'))+(r.isbn?', ISBN '+esc(r.isbn):'')+'</span><span class="rvt">'+esc(t('reviews.task',{task:x?x.name:r.taskId,prize:r.prize}))+'</span><p>'+(r.note?(/^https?:\/\//.test(r.note)?'<a target="_blank" rel="noopener" href="'+esc(r.note)+'">'+esc(r.note)+'</a>':esc(r.note)):esc(t('reviews.noNote')))+'</p><div class="two"><button class="cta dark" data-act="rvdo" data-v="approved" data-i="'+i+'">'+esc(t('reviews.approve'))+'</button><button class="cta ghost" data-act="rvdo" data-v="rejected" data-i="'+i+'">'+esc(t('reviews.reject'))+'</button></div></div>'}).join('')+'</div>';
}
function rvDo(i,v){var it=RV.list&&RV.list[i];if(!it)return;wmFB.reviewDecide(it,v).then(function(){RV.list.splice(i,1);RV.count=RV.list.length;ownerUi();if(v==='approved')WMPrize.setApproved([{title:it.title,author:it.author,taskId:it.taskId}]);toast(t(v==='approved'?'reviews.approved':'reviews.rejected'));render()}).catch(function(){toast(t('reviews.fail'))})}

/* ---------- Back Row Readers: club book from data/club.json ---------- */
var CLUB=null;
function clubBook(){return CLUB?{title:CLUB.title,author:CLUB.author,isbn:CLUB.isbn||'',cover:CLUB.olCover||0,coverUrl:CLUB.cover}:null}
function isClub(bk){return !!CLUB&&!!bk&&sameBk({title:bk.title,author:bk.author},{title:CLUB.title,author:CLUB.author})}
function cnAll(){try{return JSON.parse(localStorage.getItem('wm-club-nudge'))||{}}catch(e){return {}}}
function cnGet(){return CLUB?(cnAll()[bkKey(CLUB)]||{}):{}}
function cnSet(k){if(!CLUB)return;var a=cnAll(),key=bkKey(CLUB);a[key]=a[key]||{};a[key][k]=Date.now();try{localStorage.setItem('wm-club-nudge',JSON.stringify(a))}catch(e){}}
function clubFits(bk){
 if(!CLUB||!st)return [];var mine=myTaskIds().map(String),ids=[String(CLUB.bestFit)].concat((CLUB.possibleFits||[]).map(String)),seen={};
 var out=ids.filter(function(id){if(seen[id]||!tk(id)||mine.indexOf(id)<0)return false;seen[id]=1;return true}).map(function(id){
  var on=onTask(id,bk),bs=bookStatus(id),doneOther=bs==='done'&&!sameBk(st.books[id],bk),full=!!st.books[id]&&wantsOf(id).length>=MORE_MAX;
  return {id:id,fit:id===String(CLUB.bestFit)?'best':'possible',on:on,done:bs==='done',doneOther:doneOther,full:full,ok:!on&&!doneOther&&!full&&prizeOk(id,bk)};
 });
 return out.filter(function(f){return f.ok}).concat(out.filter(function(f){return !f.ok}));
}
function clubOnAnyTask(bk){return !!st&&myTaskIds().some(function(id){return onTask(id,bk)})}
function clubDoneAny(bk){return !!st&&Object.keys(st.books).some(function(id){var b=st.books[id];return tk(id)&&b&&b.status==='done'&&sameBk(b,bk)})}
function clubHead(){return '<div class="k">'+esc(t('club.kicker'))+'</div><div class="bsb cbk"><img alt="" src="'+esc(CLUB.cover)+'"><div><b>'+esc(CLUB.title)+'</b><span>'+esc(CLUB.author)+'</span>'+(CLUB.badge?'<em class="rs">'+esc(CLUB.badge)+'</em>':'')+'</div></div>'}
function shortDate(d){try{return new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})}catch(e){return d}}
function checkinHtml(){
 var n=CLUB.nextCheckin||{},fut=!!n.date&&n.date>=today();
 var line=fut?esc(t('club.checkin',{label:n.label||'',date:shortDate(n.date)})):'<a target="_blank" rel="noopener" href="'+esc(CLUB.clubUrl)+'">'+esc(t('club.checkinPast'))+'</a>';
 var bt=(CLUB.instagram?'<a class="cib" target="_blank" rel="noopener" href="'+esc(CLUB.instagram)+'">'+ic('instagram-logo')+esc(t('club.instagram'))+'</a>':'')+(CLUB.goodreads?'<a class="cib" target="_blank" rel="noopener" href="'+esc(CLUB.goodreads)+'">'+ic('chats-circle')+esc(t('club.goodreads'))+'</a>':'');
 return '<div class="cci"><p>'+ic('calendar-blank')+'<span>'+line+'</span></p>'+(bt?'<div class="cibs">'+bt+'</div>':'')+'</div>';
}
function clubAlong(open){cnSet('along');closeSheet();if(open)window.open(CLUB.clubUrl,'_blank','noopener');toast(t('club.alongSaved'))}
/* Sheets 2 and 3: want to read and reading. o.checkinOnly: no task list, only the check-in box. */
function openClubSheet(stage,bk,o){
 o=o||{};if(!CLUB)return;
 if(!st){clubNoCh(stage);return}
 var fits=clubFits(bk),open=fits.filter(function(f){return f.ok}),sel=o.sel&&open.some(function(f){return f.id===o.sel})?o.sel:(open[0]&&open[0].id);
 var list=!o.checkinOnly&&open.length>0,h=clubHead();
 if(list)h+='<p class="cl2">'+esc(t('club.fitsLine'))+'</p><div class="atl">'+fits.map(function(f){var x=tk(f.id),s=f.ok&&f.id===sel;return '<button class="atr cfr'+(f.ok?'':' on')+(s?' sel':'')+'" data-cid="'+esc(f.id)+'"'+(f.ok?'':' data-on="1"')+'>'+ic(x.icon)+'<span class="atn"><b>'+esc(x.name)+'</b><em class="fit '+(f.fit==='best'?'b':'p')+'">'+esc(t(f.fit==='best'?'wtr.bestFit':'wtr.possibleFit'))+'</em>'+(f.on?'<small>'+esc(t('wtr.onTask'))+'</small>':f.doneOther?'<small>'+esc(t('club.done'))+'</small>':f.full?'<small>'+esc(t('wtr.taskFull'))+'</small>':'')+'</span>'+(s?icb('check-circle','ck'):icb('caret-right','ar'))+'</button>'}).join('')+'</div>';
 else h+='<p class="cl2">'+esc(t(o.checkinOnly?'club.nowLine':'club.noFit'))+'</p>';
 if(stage==='reading')h+=checkinHtml();
 if(list)h+='<button class="cta dark" data-cadd="1">'+esc(t('club.addTo',{task:tk(sel).name}))+'</button><button class="cta ghost" data-calong="1">'+esc(t('club.alongOnly'))+'</button><button class="lnk quiet cnn" data-cnot="1">'+esc(t('club.notNow'))+'</button>';
 else h+='<button class="cta dark" data-calong="2">'+esc(t('club.readAlong'))+'</button>';
 openSheet(h,function(e){
  e.querySelector('.sheet').classList.add('csh2');
  [].forEach.call(e.querySelectorAll('[data-cid]'),function(b){b.onclick=function(){if(b.getAttribute('data-on'))return;openClubSheet(stage,bk,{sel:b.getAttribute('data-cid')})}});
  var a=e.querySelector('[data-cadd]');if(a)a.onclick=function(){a.disabled=true;var inT=(st.tbr||[]).some(function(m){return sameBk(m,bk)});cnSet('added');placeBook(sel,bk,inT).then(function(){a.disabled=false})};
  var al=e.querySelector('[data-calong]');if(al)al.onclick=function(){clubAlong(al.getAttribute('data-calong')==='2')};
  var nn=e.querySelector('[data-cnot]');if(nn)nn.onclick=function(){cnSet('dismiss');closeSheet()};
 });
}
function clubNudge(stage,bk){
 if(!CLUB||!isClub(bk))return;
 var m=cnGet();
 if(stage==='finished'){if(m.finished)return;setTimeout(function(){clubFinished(bk,{date:bk.date,stars:bk.stars})},400);return}
 if(m[stage])return;
 if(!st)return;
 var open=clubFits(bk).some(function(f){return f.ok}),co=false;
 if(stage==='want'){if(m.dismiss||m.along)return;if(!open&&clubOnAnyTask(bk))return}
 if(stage==='reading'&&(m.dismiss||m.along||!open))co=true;
 cnSet(stage);
 setTimeout(function(){openClubSheet(stage,bk,{checkinOnly:co})},400);
}
/* A challenge on this device, or saved to this account in Firebase. Adopts the saved one when this device has none. */
function findChallenge(){
 if(st)return Promise.resolve(st);
 if(!fb()||!wmFB.uid())return Promise.resolve(null);
 return wmFB.load().then(function(js){var o=null;try{o=JSON.parse(js)}catch(e){}if(o&&o.v===1){st=o;save();localStorage.setItem('wm-sync','1');toast(t('club.foundCh'));return st}return null}).catch(function(){return null});
}
function clubStored(bk){var b=plain(Object.assign({},bk||clubBook()));if(!b.cover&&CLUB.olCover)b.cover=CLUB.olCover;if(!b.isbn&&CLUB.isbn)b.isbn=CLUB.isbn;return b}
function clubMarkDone(id,bk,o){
 o=o||{};var prev=prog(st).level,p0=st.books[id],nb=Object.assign(clubStored(bk),{stars:o.stars||0,date:o.date||today(),status:'done'});
 if(p0&&p0.status==='done'&&!sameBk(p0,nb)){closeSheet();toast(t('club.taskDoneOther'));location.hash='#/task/'+id;return}
 if(p0){var mm=moreOf(id).filter(function(m){return !sameBk(m,nb)});if(!sameBk(p0,nb)&&p0.status!=='done'&&mm.filter(function(q){return q.status!=='done'}).length<MORE_MAX)mm.unshift(plain(p0));if(mm.length)nb.more=mm}
 if(st.main.indexOf(id)<0&&(st.adv||[]).indexOf(id)<0)st.main.push(id);
 st.books[id]=nb;cnSet('finished');save();fillIsbns();checkComplete(st);closeSheet();toast(t('club.markedDone',{task:tk(id).name}));
 if(maybeFinish(prev))location.hash='#/finish';else render();
}
/* Sheet 4: finished, with a challenge. */
function clubFinished(bk,o){
 o=o||{};if(!CLUB)return;
 if(!st){clubBuddy();return}
 var fits=clubFits(bk),best=fits.filter(function(f){return f.fit==='best'})[0];
 if(!o.manual&&best&&best.done&&sameBk(st.books[best.id],bk))return;
 var tg=fits.filter(function(f){return !f.done&&prizeOk(f.id,bk)});
 if(!tg.length){if(o.manual)toast(t('club.allDone'));return}
 var id=o.sel||tg[0].id;cnSet('finished');
 var h=clubHead();
 if(o.pick)h+='<h3 class="cfq">'+esc(t('club.pickTitle'))+'</h3><div class="atl">'+tg.map(function(f){var x=tk(f.id);return '<button class="atr cfr" data-cid="'+esc(f.id)+'">'+ic(x.icon)+'<span class="atn"><b>'+esc(x.name)+'</b><em class="fit '+(f.fit==='best'?'b':'p')+'">'+esc(t(f.fit==='best'?'wtr.bestFit':'wtr.possibleFit'))+'</em></span>'+icb('caret-right','ar')+'</button>'}).join('')+'</div>';
 else h+='<h3 class="cfq">'+esc(t('club.finTitle',{task:tk(id).name}))+'</h3><button class="cta dark" data-cdone="1">'+esc(t('club.markDone'))+'</button><button class="cta ghost" data-cnot="1">'+esc(t('club.notNow'))+'</button>'+(tg.length>1?'<button class="lnk quiet cnn" data-cpick="1">'+esc(t('club.pickOther'))+'</button>':'');
 openSheet(h,function(e){
  e.querySelector('.sheet').classList.add('csh2');
  var d=e.querySelector('[data-cdone]');if(d)d.onclick=function(){d.disabled=true;clubMarkDone(id,bk,o)};
  var n=e.querySelector('[data-cnot]');if(n)n.onclick=function(){closeSheet()};
  var p=e.querySelector('[data-cpick]');if(p)p.onclick=function(){clubFinished(bk,Object.assign({},o,{pick:true,manual:true}))};
  [].forEach.call(e.querySelectorAll('[data-cid]'),function(b){b.onclick=function(){clubFinished(bk,Object.assign({},o,{pick:false,manual:true,sel:b.getAttribute('data-cid')}))}});
 });
}
function signInLine(){return fb()&&!wmFB.isEmail()?'<p class="cdev">'+esc(t('club.otherDevice'))+' <button class="lnk2" data-csign="1">'+esc(t('club.signIn'))+'</button></p>':''}
function bindSignIn(e,stage){var s=e.querySelector('[data-csign]');if(s)s.onclick=function(){try{localStorage.setItem('wm-club-resume',JSON.stringify({k:stage,at:Date.now()}))}catch(x){}closeSheet();location.hash='#/signin'}}
function clubStartNew(id,book,status){
 var s=mkState('custom',{main:[id],own:ownFor([id]),name:t('names.custom')});closeSheet();begin(s);
 st.books[id]=Object.assign(clubStored(book),{stars:0,date:status==='done'?today():'',status:status,since:status==='reading'?today():''});save();
 if(status==='done'){cnSet('finished');checkComplete(st);toast(t('club.markedDone',{task:tk(id).name}))}else toast(t('wtr.addedMore',{task:tk(id).name}));
 render();
}
/* Sheet 5: finished, no challenge found on this device or in the account. */
function clubBuddy(){
 if(!CLUB)return;
 findChallenge().then(function(found){
  var bk=clubBook();
  if(found){if(!/^#\/(card|list|task)/.test(location.hash))location.hash='#/card';setTimeout(function(){clubFinished(bk,{manual:true})},350);return}
  var id=String(CLUB.bestFit),x=tk(id);
  var h=clubHead()+'<h3 class="cfq">'+esc(t('club.buddyTitle'))+'</h3><p class="cl2">'+esc(t('club.buddyLine',{task:x.name}))+'</p><button class="cta dark" data-cstart="1">'+esc(t('club.startMine'))+'</button><button class="cta ghost" data-clog="1">'+esc(t('club.justLog'))+'</button>'+signInLine();
  openSheet(h,function(e){
   e.querySelector('.sheet').classList.add('csh2');
   var s=e.querySelector('[data-cstart]');s.onclick=function(){s.disabled=true;findChallenge().then(function(f){
    if(f){closeSheet();location.hash='#/card';setTimeout(function(){clubFinished(bk,{manual:true})},350);return}
    clubStartNew(id,bk,'done');
   })};
   e.querySelector('[data-clog]').onclick=function(){cnSet('logged');closeSheet();toast(t('club.logged'));render()};
   bindSignIn(e,'finished');
  });
 });
}
/* No challenge yet, from the home card: read along, or start a challenge with the club book on its best-fit task. */
function clubNoCh(stage){
 if(!CLUB)return;var bk=clubBook(),id=String(CLUB.bestFit),x=tk(id);
 var h=clubHead()+'<p class="cl2">'+esc(t('club.noChLine',{task:x.name}))+'</p>'+(stage==='reading'?checkinHtml():'')+'<button class="cta dark" data-cstart="1">'+esc(t('club.startWith'))+'</button><button class="cta ghost" data-calong="1">'+esc(t('club.alongOnly'))+'</button><button class="lnk quiet cnn" data-cown="1">'+esc(t('club.buildOwn'))+'</button>'+signInLine();
 openSheet(h,function(e){
  e.querySelector('.sheet').classList.add('csh2');
  var s=e.querySelector('[data-cstart]');s.onclick=function(){s.disabled=true;findChallenge().then(function(f){
   if(f){closeSheet();location.hash='#/card';setTimeout(function(){openAtSheet(bk)},400);return}
   clubStartNew(id,bk,stage==='reading'?'reading':'want');
  })};
  e.querySelector('[data-calong]').onclick=function(){clubAlong(false)};
  e.querySelector('[data-cown]').onclick=function(){closeSheet();pendAdd=bk;newDraft();location.hash='#/make'};
  bindSignIn(e,stage);
 });
}
/* After sign-in from a club sheet, check again and open the right sheet. */
function clubResume(){
 var r=null;try{r=JSON.parse(localStorage.getItem('wm-club-resume'))}catch(e){}
 if(!r||!CLUB)return;if(Date.now()-(r.at||0)>36e5){localStorage.removeItem('wm-club-resume');return}
 if(!fb()||!wmFB.uid())return;
 localStorage.removeItem('wm-club-resume');
 findChallenge().then(function(f){
  if(r.k==='finished'){if(f){location.hash='#/card';setTimeout(function(){clubFinished(clubBook(),{manual:true})},400)}else clubBuddy();return}
  if(f){location.hash='#/card';setTimeout(function(){openAtSheet(clubBook())},400)}else clubNoCh(r.k);
 });
}
function clubCard(){
 if(!CLUB)return '';var m=cnGet(),bk=clubBook();
 if(m.hide||m.logged)return '';
 if(st&&(clubDoneAny(bk)||clubOnAnyTask(bk)))return '';
 return '<div class="clubc noprint"><button class="ccv" data-act="clubsheet" aria-label="'+esc(CLUB.title)+'"><img alt="" src="'+esc(CLUB.cover)+'"></button><div class="cbx"><div class="k">'+esc(t('club.kicker'))+'</div><p>'+esc(t('club.cardPre',{host:CLUB.host||'Riku'}))+' <b>'+esc(CLUB.title)+'</b> '+esc(t('club.cardPost'))+'</p><div class="cbt"><a class="cbn g" target="_blank" rel="noopener" href="'+esc(CLUB.clubUrl)+'">'+esc(t('club.readAlong'))+'</a><button class="cbn d" data-act="clubadd">'+esc(t('club.addMine'))+'</button></div><button class="cfin" data-act="clubfin">'+esc(t('club.finished'))+'</button></div><button class="cx" data-act="clubhide" aria-label="'+esc(t('club.hide'))+'">'+icb('x')+'</button></div>';
}
function clubAct(a,d){
 if(a==='clubadd'){if(st)openAtSheet(clubBook());else clubNoCh('want');return true}
 if(a==='clubfin'){if(st)clubFinished(clubBook(),{manual:true});else clubBuddy();return true}
 if(a==='clubhide'){cnSet('hide');render();return true}
 if(a==='clubsheet'){openRw(String(CLUB.bestFit),null,true);return true}
 if(a==='pzok'){if(st&&st.pzNote){st.pzNote.splice(Number(d.i),1);if(!st.pzNote.length)delete st.pzNote;save();render()}return true}
 if(a==='rvdo'){rvDo(Number(d.i),d.v);return true}
 return false;
}
function deepClub(){
 var q=new URLSearchParams(location.search),c=q.get('club');if(c==null||!CLUB)return;
 try{q.delete('club');var qs=q.toString();history.replaceState(null,'',location.pathname+(qs?'?'+qs:'')+location.hash)}catch(e){}
 setTimeout(function(){if(c==='finished'){if(st)clubFinished(clubBook(),{manual:true});else clubBuddy()}else if(st)openRw(String(CLUB.bestFit),null,true);else clubNoCh('want')},300);
}

/* ---------- winners list picker for prize tasks: #/winners/<task id> ---------- */
var PRIZE_DATA=null,WIN={id:'',q:'',s:'all',y:'',p:'',n:60,cur:[]},WCOV=null;
function winItems(id){
 var r=window.WMPrize&&WMPrize.TASKS[String(id)];if(!r||!PRIZE_DATA)return [];
 var out=[],seen={};
 (PRIZE_DATA.books||[]).forEach(function(b){
  if(!r.p||r.p.indexOf(b.p)<0||(b.s!=='w'&&!r.s))return;
  var k=WMPrize.ntitle(b.t)+'|'+(WMPrize.surnames(b.a)[0]||''),e=seen[k];
  if(e){e.prizes.push({p:b.p,y:b.y,s:b.s});if(b.s==='w')e.s='w';if((b.y||0)>(e.y||0))e.y=b.y;return}
  e={k:'b',t:b.t,a:b.a,y:b.y,s:b.s,prizes:[{p:b.p,y:b.y,s:b.s}]};seen[k]=e;out.push(e);
 });
 (PRIZE_DATA.authors||[]).forEach(function(a){if(r.au&&r.au.indexOf(a.p)>=0)out.push({k:'a',a:a.a,y:a.y,s:'w',prizes:[{p:a.p,y:a.y,s:'w'}]})});
 return out.sort(function(x,y){return (y.y||0)-(x.y||0)||String(x.t||x.a).localeCompare(String(y.t||y.a))});
}
function prizeName(code){return (PRIZE_DATA&&PRIZE_DATA.prizes&&PRIZE_DATA.prizes[code]&&PRIZE_DATA.prizes[code].name)||code}
function winFiltered(){
 var q=WMPrize.ntitle(WIN.q||''),qa=String(WIN.q||'').toLowerCase().trim();
 return winItems(WIN.id).filter(function(e){
  if(!e.prizes.some(function(p){return (WIN.s==='all'||p.s===(WIN.s==='w'?'w':'s'))&&(!WIN.y||String(p.y||'')===WIN.y)&&(!WIN.p||p.p===WIN.p)}))return false;
  if(qa&&!((e.t&&WMPrize.ntitle(e.t).indexOf(q)>=0)||String(e.a||'').toLowerCase().indexOf(qa)>=0))return false;
  return true;
 });
}
function winRow(e,i){
 var multi=(WMPrize.TASKS[WIN.id].p||[]).length>1;
 var tags=e.prizes.slice(0,3).map(function(p){return (multi?esc(prizeName(p.p))+', ':'')+(p.y?esc(p.y):esc(t('win.allTime')))+(p.s==='w'?'':' '+esc(t('win.short')))}).join('; ');
 if(e.k==='a')return '<div class="wrow wa"><span class="wcv wna">'+ic('user')+'</span><div class="wtx"><b>'+esc(e.a)+'</b><span>'+esc(t('win.laureate',{y:e.y||''}))+'</span><button class="lnk2" data-act="winauthor" data-i="'+i+'">'+esc(t('win.anyBook'))+'</button></div></div>';
 return '<button class="wrow" data-act="winpick" data-i="'+i+'"><span class="wcv" data-wt="'+esc(e.t)+'" data-wa="'+esc(e.a)+'"><span>'+esc(e.t)+'</span></span><span class="wtx"><b>'+esc(e.t)+'</b><span>'+esc(e.a)+'</span><em class="'+(e.s==='w'?'ww':'ws')+'">'+(e.s==='w'?esc(t('win.winner')):esc(t('win.short')))+'</em><small>'+tags+'</small></span>'+icb('caret-right','ar')+'</button>';
}
function winListHtml(){
 var l=winFiltered();WIN.cur=l;var au=l.length&&l.every(function(e){return e.k==='a'});
 var h='<p class="wct">'+esc(t(au?(l.length===1?'win.countAOne':'win.countA'):(l.length===1?'win.countOne':'win.count'),{n:l.length}))+'</p>';
 if(!l.length)return h+'<p class="msg">'+esc(t('win.none'))+'</p>';
 h+=l.slice(0,WIN.n).map(winRow).join('');
 if(l.length>WIN.n)h+='<button class="cta ghost" data-act="winmore">'+esc(t('win.more'))+'</button>';
 return h;
}
function sWinners(id){
 var x=tk(id),r=window.WMPrize&&WMPrize.TASKS[String(id)];if(!x||!r)return sCard();
 if(WIN.id!==String(id))WIN={id:String(id),q:'',s:'all',y:'',p:'',n:60,cur:[]};
 var all=winItems(id),yrs={};all.forEach(function(e){e.prizes.forEach(function(p){if(p.y)yrs[p.y]=1})});
 var ys=Object.keys(yrs).sort(function(a,b){return b-a}),codes=r.p&&r.p.length>1?r.p:null;
 var h=top(t('win.title'),'#/task/'+id,x.name);
 h+='<div class="wbar"><div class="field sq"><span class="ph">'+icb('magnifying-glass')+'</span><input id="wq" type="search" enterkeyhint="search" placeholder="'+esc(t('win.search'))+'" aria-label="'+esc(t('win.search'))+'" value="'+esc(WIN.q)+'"></div><div class="wfl">';
 if(r.s)h+='<div class="tgl" role="group">'+['all','w','s'].map(function(k){return '<button data-act="winst" data-v="'+k+'" class="'+(WIN.s===k?'on':'')+'">'+esc(t(k==='all'?'win.all':k==='w'?'win.winners':'win.shortlist'))+'</button>'}).join('')+'</div>';
 h+='<select id="wy" aria-label="'+esc(t('win.anyYear'))+'"><option value="">'+esc(t('win.anyYear'))+'</option>'+ys.map(function(y){return '<option'+(WIN.y===y?' selected':'')+'>'+esc(y)+'</option>'}).join('')+'</select>';
 if(codes)h+='<select id="wp" aria-label="'+esc(t('win.anyPrize'))+'"><option value="">'+esc(t('win.anyPrize'))+'</option>'+codes.map(function(c){return '<option value="'+esc(c)+'"'+(WIN.p===c?' selected':'')+'>'+esc(prizeName(c))+'</option>'}).join('')+'</select>';
 h+='</div></div><div id="wlist" class="wlist">'+winListHtml()+'</div>';
 return h;
}
function winRefresh(){var l=document.getElementById('wlist');if(l){l.innerHTML=winListHtml();winCovers()}}
function winBind(){
 var q=document.getElementById('wq');if(q)q.oninput=function(){WIN.q=q.value;WIN.n=60;winRefresh()};
 var y=document.getElementById('wy');if(y)y.onchange=function(){WIN.y=y.value;WIN.n=60;winRefresh()};
 var p=document.getElementById('wp');if(p)p.onchange=function(){WIN.p=p.value;WIN.n=60;winRefresh()};
 winCovers();
}
/* Covers from Open Library, looked up only for rows that scroll into view, a few at a time, and cached. */
var wcObs=null,wcQ=[],wcBusy=0;
function wcLoad(){if(WCOV)return;try{WCOV=JSON.parse(localStorage.getItem('wm-wcov'))||{}}catch(e){WCOV={}}}
function wcSave(){try{localStorage.setItem('wm-wcov',JSON.stringify(WCOV))}catch(e){}}
function wcSet(el,id){if(!id)return;var im=document.createElement('img');im.alt='';im.src=coverUrl(id,'M');im.onerror=function(){im.remove()};el.appendChild(im)}
function wcPump(){
 while(wcBusy<3&&wcQ.length){(function(el){var k=el.getAttribute('data-wt')+'|'+el.getAttribute('data-wa');wcBusy++;
  fetch('https://openlibrary.org/search.json?limit=1&fields=cover_i&title='+encodeURIComponent(el.getAttribute('data-wt'))+'&author='+encodeURIComponent(el.getAttribute('data-wa'))).then(function(r){return r.json()}).then(function(j){var c=(j.docs&&j.docs[0]&&j.docs[0].cover_i)||0;WCOV[k]=c;wcSave();wcSet(el,c)}).catch(function(){}).then(function(){wcBusy--;wcPump()});
 })(wcQ.shift())}
}
function winCovers(){
 wcLoad();if(wcObs)wcObs.disconnect();wcQ=[];
 var els=[].slice.call(document.querySelectorAll('.wcv[data-wt]'));
 var need=function(el){var k=el.getAttribute('data-wt')+'|'+el.getAttribute('data-wa');if(k in WCOV){wcSet(el,WCOV[k]);return}wcQ.push(el);wcPump()};
 if(!('IntersectionObserver' in window)){els.slice(0,20).forEach(need);return}
 wcObs=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){wcObs.unobserve(en.target);need(en.target)}})},{rootMargin:'200px'});
 els.forEach(function(el){wcObs.observe(el)});
}
function winAct(a,d){
 if(a==='winst'){WIN.s=d.v;WIN.n=60;render();return true}
 if(a==='winmore'){WIN.n+=60;winRefresh();return true}
 if(a==='winpick'){var e=WIN.cur[Number(d.i)];if(e&&st)useBook(WIN.id,{title:e.t,author:e.a,reason:e.prizes.map(function(p){return prizeName(p.p)+(p.y?' '+p.y:'')+(p.s==='w'?'':' ('+t('win.short')+')')}).slice(0,2).join(', ')});return true}
 if(a==='winauthor'){var e2=WIN.cur[Number(d.i)];if(!e2||!st)return true;var id=WIN.id,bs=bookStatus(id);addS={id:id,q:e2.a,results:null,loading:false,err:false,chosen:null,stars:0,date:today(),prior:bs==='want'||bs==='reading'?bs:null,auto:true};location.hash='#/add/'+id;return true}
 return false;
}

/* ---------- Riku's public challenge ----------
   public/rikuChallenge in Firestore holds Riku's tasks, picks, notes and polls. The home card, #/riku, the voting pages,
   Read with Riku, "Use Riku's task list", the library and share links all read CH.riku, RP and RPOLL, so the live copy is
   written into those. When the document is missing or broken the static riku-* files are used exactly as before; when
   Firestore is slow or down the last good copy in localStorage is used. Only the owner edits it, on #/rkedit. */
var RK0=null,RKLIVE=null,RKSRC='static',rkBusy=false,RKE=null,RKH=null,RKS=null,rkLib=false,rkPrevDraft=null,rkPubBusy=false;
var RKC='wm-riku-live',RKD='wm-riku-draft',RK_OTHERS=MORE_MAX-1;
function rkCopy(o){return JSON.parse(JSON.stringify(o))}
function rkStr(v,n){return typeof v==='string'?v.slice(0,n):typeof v==='number'?String(v).slice(0,n):''}
function rkBook(b){
 if(!b||typeof b!=='object')return null;
 var o={title:rkStr(b.title,200).trim(),author:rkStr(b.author,120).trim()};if(!o.title)return null;
 ['gr','isbn','cover','coverUrl'].forEach(function(k){var v=rkStr(b[k],k==='coverUrl'?300:40);if(v)o[k]=v});
 if(o.coverUrl&&!/^https:\/\//.test(o.coverUrl))delete o.coverUrl;
 return o;
}
function rkPick(p){
 var o=rkBook(p);if(!o)return null;
 o.status=['chosen','reading','done'].indexOf(p.status)>=0?p.status:'reading';
 o.when=rkStr(p.when,40);
 if(o.status==='done'){o.date=/^\d{4}-\d{2}-\d{2}$/.test(p.date||'')?p.date:'';o.rating=Math.max(0,Math.min(5,Math.round(Number(p.rating)||0)));o.review=/^https?:\/\//.test(p.review||'')?rkStr(p.review,300):''}
 o.others=(Array.isArray(p.others)?p.others:[]).map(rkBook).filter(Boolean).slice(0,RK_OTHERS);
 return o;
}
/* A document is used only when it has at least one known task. Unknown fields are dropped. */
function rkValid(d){
 if(!d||typeof d!=='object'||d.v!==1||!Array.isArray(d.main))return null;
 var main=d.main.map(String).filter(function(id,i,a){return tk(id)&&a.indexOf(id)===i});if(!main.length||main.length>30)return null;
 var adv=(Array.isArray(d.advanced)?d.advanced:[]).map(String).filter(function(id){return tk(id)&&main.indexOf(id)<0}).slice(0,3),picks={},polls={};
 if(d.picks&&typeof d.picks==='object')Object.keys(d.picks).forEach(function(id){var p=rkPick(d.picks[id]);if(p)picks[id]=p});
 if(d.polls&&typeof d.polls==='object')Object.keys(d.polls).forEach(function(id){if(Array.isArray(d.polls[id]))polls[id]=d.polls[id].filter(function(b){return b&&typeof b==='object'&&b.title})});
 return {v:1,intro:rkStr(d.intro,200).trim(),main:main,advanced:adv,picks:picks,polls:polls};
}
/* The static files as one document: the starting point when nothing is published yet. */
function rkStatic0(){
 var d={v:1,intro:'',main:RK0.main.slice(),advanced:RK0.advanced.slice(),picks:{},polls:rkCopy(RK0.RPOLL)};
 Object.keys(RK0.RP).forEach(function(id){var p=RK0.RP[id],o=Object.assign({},p);
  if(p.done){var dd=typeof p.done==='object'?p.done:{},b=RB[p.gr]||{};o.status='done';o.date=dd.date||p.date||(typeof p.done==='string'?p.done:'');o.rating=dd.rating||p.rating||b.rating||0;o.review=dd.review||p.review||b.review||''}
  else o.status='reading';
  d.picks[id]=o});
 return rkValid(d);
}
function rkApply(d){
 CH.riku.main=d.main.slice();CH.riku.advanced=d.advanced.slice();
 var rp={};Object.keys(d.picks).forEach(function(id){var p=d.picks[id],o=Object.assign({},p);if(p.status==='done')o.done={date:p.date||'',rating:p.rating||0,review:p.review||''};rp[id]=o});
 RP=rp;RPOLL=d.polls;RKLIVE=d;
}
function rkStatic(){CH.riku.main=RK0.main.slice();CH.riku.advanced=RK0.advanced.slice();RP=RK0.RP;RPOLL=RK0.RPOLL;RKLIVE=null;RKSRC='static'}
function rkBoot(){
 RK0={main:CH.riku.main.slice(),advanced:(CH.riku.advanced||[]).slice(),RP:RP,RPOLL:RPOLL};
 var c=rkValid(rj(RKC));if(c){rkApply(c);RKSRC='cache'}
}
function rkNow(){return RKLIVE?rkCopy(RKLIVE):rkStatic0()}
function rkRerender(){var r=(location.hash||'#/').slice(2).split('/')[0];if(['','start','riku','vote','task','rkedit','library-challenges','join'].indexOf(r)>=0)render()}
function rkSync(){
 if(!CH||!RK0||!fb()||typeof wmFB.rikuGet!=='function'||rkBusy)return;rkBusy=true;
 Promise.resolve(wmFB.rikuGet()).then(function(raw){
  rkBusy=false;var d=raw?rkValid(raw):null;
  if(!d){try{localStorage.removeItem(RKC)}catch(e){}if(RKSRC!=='static'){rkStatic();rkRerender()}return}
  try{localStorage.setItem(RKC,JSON.stringify(d))}catch(e){}
  var same=!!RKLIVE&&JSON.stringify(RKLIVE)===JSON.stringify(d);RKSRC='live';
  if(!same){rkApply(d);rkRerender()}else if(/^#\/rkedit/.test(location.hash))render();
 }).catch(function(){rkBusy=false});
}
function withRk(d,fn){var s={m:CH.riku.main,a:CH.riku.advanced,rp:RP,pl:RPOLL,l:RKLIVE};rkApply(d);try{return fn()}finally{CH.riku.main=s.m;CH.riku.advanced=s.a;RP=s.rp;RPOLL=s.pl;RKLIVE=s.l}}
/* Copy written for 12 tasks follows the real count. */
function rkN(s){var n=((CH.riku&&CH.riku.main)||[]).filter(tk).length;if(!n||n===12)return s;return String(s).replace(/\b12\b/,String(n)).replace(/\btwelve\b/,words(n))}
function rpImg(p){return p.coverUrl||(p.cover?grUrl(p.cover):'')||(p.isbn?'https://covers.openlibrary.org/b/isbn/'+p.isbn+'-M.jpg?default=false':'')}
function rkOthers(p){var o=(p.others||[]).filter(function(b){return b&&b.title});return o.length?'<span class="rko">'+esc(t('wtr.alsoOn'))+': '+esc(o.map(function(b){return b.title}).join(', '))+'</span>':''}

/* editor: a draft kept in localStorage until it is published or discarded */
function rkEd(){
 if(!RKE){var dr=rj(RKD),v=dr&&rkValid(dr.d);RKE={d:v||rkNow()}}
 return RKE.d;
}
function rkSave(){try{localStorage.setItem(RKD,JSON.stringify({d:RKE.d}))}catch(e){}}
function rkPrune(d){var keep=d.main.concat(d.advanced),o=rkCopy(d);Object.keys(o.picks).forEach(function(id){if(keep.indexOf(id)<0)delete o.picks[id]});return o}
function rkDirty(){return JSON.stringify(rkValid(rkPrune(rkEd())))!==JSON.stringify(rkValid(rkPrune(rkNow())))}
function rkStLabel(s){return s==='done'?t('rke.stDone'):s==='reading'?t('rk.reading'):t('rk.chosen')}
function rkStCls(s){return s==='done'?'rkok':s==='reading'?'rd':''}
function rkWhen(ms){try{return new Date(ms).toLocaleString(COPY.dateLocale,{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'})}catch(e){return ''}}
function rkBkRow(b,cls){var img=rpImg(b);return '<div class="rkm'+(cls?' '+cls:'')+'">'+(img?'<img alt="" src="'+esc(img)+'" onerror="this.style.visibility=\'hidden\'">':'<span class="bsn"></span>')+'<div><b>'+esc(b.title)+'</b><span>'+esc(b.author||t('add.unknownAuthor'))+'</span></div></div>'}
function sRkEdit(arg){
 if(!isAdmin())return top(t('rke.title'),'#/')+'<p class="msg">'+esc(t('rke.only'))+'</p>';
 var d=rkEd();
 if(arg&&arg.indexOf('task/')===0){var id=arg.slice(5);if(tk(id)&&(d.main.indexOf(id)>=0||d.advanced.indexOf(id)>=0))return rkTaskHtml(id)}
 var dirty=rkDirty(),n=d.main.length,h=top(t('rke.title'),'#/');
 h+='<div class="rke"><p class="rkst'+(dirty?' on':'')+'">'+ic(dirty?'pencil-simple':'check-circle')+'<span>'+esc(t(dirty?'rke.dirty':RKSRC==='static'?'rke.cleanStatic':'rke.clean'))+'</span></p>';
 h+='<label class="lab" for="rkin">'+esc(t('rke.intro'))+'</label><textarea class="in rkin" id="rkin" rows="3" maxlength="200" placeholder="'+esc(withRk(rkPrune(Object.assign({},d,{intro:''})),function(){return rkN(t('start.heroTitle',{n:n}))}))+'">'+esc(d.intro)+'</textarea><p class="rkhint">'+esc(t('rke.introHint'))+'</p>';
 h+='<div class="rkeh"><h3>'+esc(t('rke.tasks',{n:n}))+'</h3><button class="slink" data-act="rktasks">'+ic('list-magnifying-glass')+esc(t('rke.changeTasks'))+'</button></div>';
 h+='<div class="lab">'+esc(t('rke.size'))+'</div><div class="rksz" role="group" aria-label="'+esc(t('rke.size'))+'">'+SIZES.map(function(v){return '<button data-act="rksize" data-n="'+v+'" class="'+(v===n?'on':'')+'" aria-pressed="'+(v===n)+'">'+v+'</button>'}).join('')+'</div>';
 h+='<div class="rkel">'+d.main.concat(d.advanced).map(function(id){var x=tk(id),p=d.picks[id];if(!x)return '';
  return '<a class="rker'+(x.advanced?' adv':'')+'" href="#/rkedit/task/'+esc(id)+'">'+(p?'<img alt="" src="'+esc(rpImg(p))+'" onerror="this.style.visibility=\'hidden\'">':'<span class="rkei">'+ic(x.icon)+'</span>')+'<span class="rket"><small>'+esc(x.name)+'</small><b>'+esc(p?p.title:t('rke.noBook'))+'</b>'+(p?'<em class="stt '+rkStCls(p.status)+'">'+esc(rkStLabel(p.status))+'</em>'+(p.others.length?'<em class="stt">'+esc(t('rke.moreN',{n:p.others.length}))+'</em>':''):((d.polls[id]||[]).length?'<em class="stt">'+esc(t('rke.pollOpen'))+'</em>':''))+'</span>'+icb('caret-right')+'</a>'}).join('')+'</div>';
 h+='<h3 class="rkeh2">'+esc(t('rke.preview'))+'</h3><div class="rkpv" id="rkpv" inert>'+rkPreview()+'</div>';
 h+='<div class="rkeb" id="rkeb">'+rkBtns(dirty)+'</div>';
 h+='<h3 class="rkeh2">'+esc(t('rke.history'))+'</h3>'+rkHistHtml()+'</div>';
 return h;
}
function rkPreview(){return withRk(rkPrune(rkEd()),function(){return heroHtml(true)})}
function rkBtns(dirty){return '<button class="cta" data-act="rkpub"'+(dirty&&!rkPubBusy?'':' disabled')+'>'+esc(t(rkPubBusy?'rke.publishing':'rke.publish'))+'</button><button class="cta ghost" data-act="rkdiscard"'+(dirty&&!rkPubBusy?'':' disabled')+'>'+esc(t('rke.discard'))+'</button>'}
function rkHistHtml(){
 if(!RKH)rkLoadHist();
 if(RKH.err)return '<p class="msg">'+esc(t('rke.histFail'))+'</p>';
 if(!RKH.list)return '<p class="msg">'+esc(t('rke.histLoading'))+'</p>';
 if(!RKH.list.length)return '<p class="msg">'+esc(t('rke.histNone'))+'</p>';
 return '<div class="rkhl">'+RKH.list.map(function(v,i){var dd=rkValid(v&&v.data),np=dd?dd.main.filter(function(id){return dd.picks[id]}).length:0;
  return '<div class="rkhr"><div><b>'+esc(rkWhen(v.at))+'</b><span>'+esc(dd?t('rke.histLine',{n:dd.main.length,m:np}):t('rke.histBad'))+'</span></div>'+(i===0&&RKSRC==='live'?'<em class="stt rkok">'+esc(t('rke.liveNow'))+'</em>':dd?'<button class="cta sm2 ghost" data-act="rkrestore" data-i="'+i+'"'+(rkPubBusy?' disabled':'')+'>'+esc(t('rke.restore'))+'</button>':'')+'</div>'}).join('')+'</div>';
}
function rkLoadHist(){
 RKH={list:null,err:false};
 if(!fb()||typeof wmFB.rikuHistory!=='function'){RKH.err=true;return}
 Promise.resolve(wmFB.rikuHistory()).then(function(l){RKH.list=Array.isArray(l)?l:[];if(/^#\/rkedit\/?$/.test(location.hash))render()}).catch(function(){RKH.err=true;if(/^#\/rkedit\/?$/.test(location.hash))render()});
}
function rkRefresh(){var p=document.getElementById('rkpv'),b=document.getElementById('rkeb'),dirty=rkDirty();if(p)p.innerHTML=rkPreview();if(b)b.innerHTML=rkBtns(dirty);var s=document.querySelector('.rkst');if(s){s.classList.toggle('on',dirty);s.lastChild.textContent=t(dirty?'rke.dirty':RKSRC==='static'?'rke.cleanStatic':'rke.clean')}}
function rkTaskHtml(id){
 var d=rkEd(),x=tk(id),p=d.picks[id],h=top(x.name,'#/rkedit',t('rke.taskSub'));
 if(!RKS||RKS.id!==id)RKS={id:id,q:'',results:null,loading:false,err:false};
 h+='<div class="rke">';
 if(p){
  h+='<div class="lab">'+esc(t('wtr.main'))+'</div>'+rkBkRow(p,'main');
  h+='<div class="lab">'+esc(t('rke.status'))+'</div><div class="rksz rkss" role="group" aria-label="'+esc(t('rke.status'))+'">'+['chosen','reading','done'].map(function(s){return '<button data-act="rkstat" data-id="'+esc(id)+'" data-s="'+s+'" class="'+(p.status===s?'on':'')+'" aria-pressed="'+(p.status===s)+'">'+esc(rkStLabel(s))+'</button>'}).join('')+'</div>';
  if(p.status==='done'){
   h+='<label class="lab" for="rkdate">'+esc(t('rke.date'))+'</label><input class="in" id="rkdate" type="date" value="'+esc(p.date||'')+'" max="'+esc(today())+'">';
   h+='<div class="lab">'+esc(t('rke.rating'))+'</div><div class="rate">';for(var i=1;i<=5;i++)h+='<button data-act="rkstar" data-id="'+esc(id)+'" data-v="'+i+'" class="'+(i<=(p.rating||0)?'on':'')+'" aria-label="'+esc(t('add.starLabel',{n:i}))+'">'+ic('star')+'</button>';h+='</div>';
   h+='<label class="lab" for="rkrev">'+esc(t('rke.review'))+'</label><input class="in" id="rkrev" type="url" inputmode="url" maxlength="300" placeholder="https://" value="'+esc(p.review||'')+'">';
  }
  h+='<label class="lab" for="rkwhen">'+esc(t('rke.when'))+'</label><input class="in" id="rkwhen" maxlength="40" placeholder="'+esc(t('rke.whenPh'))+'" value="'+esc(p.when||'')+'"><p class="rkhint" id="rkwh">'+esc(rkWhenHint(p))+'</p>';
  h+='<button class="slink rkrm" data-act="rkrm" data-id="'+esc(id)+'">'+ic('trash')+esc(t('rke.removeMain'))+'</button>';
  if(p.others.length){h+='<div class="lab">'+esc(t('wtr.others'))+'</div>'+p.others.map(function(b,i){return '<div class="rko2">'+rkBkRow(b,'rks')+'<div class="two"><button class="cta sm2 ghost" data-act="rkmain" data-id="'+esc(id)+'" data-i="'+i+'">'+esc(t('wtr.makeMain'))+'</button><button class="cta sm2 ghost" data-act="rkorm" data-id="'+esc(id)+'" data-i="'+i+'">'+esc(t('wtr.remove'))+'</button></div></div>'}).join('')}
 }
 h+='<h3 class="rkeh2">'+esc(t(p?'wtr.addAnother':'rke.chooseBook'))+'</h3>';
 if(p&&p.others.length>=RK_OTHERS)return h+'<p class="msg">'+esc(t('rke.othersFull'))+'</p><a class="cta ghost" href="#/rkedit">'+esc(t('rke.backList'))+'</a></div>';
 var S=RKS;
 h+='<div class="field"><input id="rkq" type="search" enterkeyhint="search" placeholder="'+esc(t('add.placeholder'))+'" value="'+esc(S.q)+'" aria-label="'+esc(t('add.placeholder'))+'"><button data-act="rksearch">'+esc(t('add.search'))+'</button></div>';
 if(S.loading)h+='<p class="msg">'+esc(t('add.searching'))+'</p>';
 if(S.results){S.results.forEach(function(r,i){h+='<button class="hit" data-act="rkhit" data-id="'+esc(id)+'" data-i="'+i+'">'+(r.cover?'<img alt="" loading="lazy" src="'+coverUrl(r.cover,'M')+'" onerror="this.style.visibility=\'hidden\'">':'<span class="nc tt"><span>'+esc(r.title)+'</span></span>')+'<span><b>'+esc(r.title)+'</b><span>'+esc(r.author||t('add.unknownAuthor'))+(r.year?', '+r.year:'')+'</span></span></button>'});if(!S.results.length)h+='<p class="msg">'+esc(t('add.noResults'))+'</p>'}
 if(S.err)h+='<p class="msg">'+esc(t('add.offline'))+'</p>';
 if(S.q.trim()&&(S.err||S.results))h+='<button class="sm" data-act="rktyped" data-id="'+esc(id)+'">'+esc(t('add.useTyped'))+'</button>';
 var poll=(d.polls[id]||[]),shelf=(x.suggest||[]).filter(function(g){return RB[g]});
 if(poll.length)h+='<div class="lab">'+esc(t('rke.fromPoll'))+'</div>'+poll.map(function(b,i){return '<button class="hit" data-act="rkquick" data-src="poll" data-id="'+esc(id)+'" data-i="'+i+'"><img alt="" src="'+esc(rpImg(b))+'" onerror="this.style.visibility=\'hidden\'"><span><b>'+esc(b.title)+'</b><span>'+esc(b.author||'')+'</span></span></button>'}).join('');
 if(shelf.length)h+='<div class="lab">'+esc(t('rke.fromShelf'))+'</div>'+shelf.slice(0,8).map(function(g,i){var b=RB[g];return '<button class="hit" data-act="rkquick" data-src="shelf" data-id="'+esc(id)+'" data-i="'+i+'"><img alt="" src="'+esc(rpImg(b))+'" onerror="this.style.visibility=\'hidden\'"><span><b>'+esc(b.title)+'</b><span>'+esc(b.author||'')+'</span></span></button>'}).join('');
 h+='<div class="credit">'+esc(t('add.poweredBy'))+'</div></div>';
 return h;
}
function rkWhenHint(p){return t('rke.whenHint',{line:t('readalong.when',{when:p.when||t('rke.whenPh')})})}
function rkSearch(){
 var S=RKS;if(!S)return;S.q=(document.getElementById('rkq')||{}).value||S.q;if(!S.q.trim())return;
 S.loading=true;S.err=false;S.results=null;render();
 fetch('https://openlibrary.org/search.json?limit=8&fields=title,author_name,cover_i,first_publish_year,isbn&q='+encodeURIComponent(S.q.trim())).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  S.results=(j.docs||[]).map(function(d){return {title:d.title,author:(d.author_name||[])[0]||'',cover:d.cover_i||0,year:d.first_publish_year||'',isbn:((d.isbn||[]).filter(function(i){return /^97[89]\d{10}$/.test(i)})[0])||''}});S.loading=false;render();
 }).catch(function(){S.loading=false;S.err=true;render()});
}
/* The prize check runs on the owner's picks too; Riku can still keep a book that is not on the list. */
function rkChoose(id,bk){
 var b=rkBook(bk);if(!b)return;
 var r=prizeRes(id,b);
 if(r&&!r.ok&&!r.nodata){
  var lab=WMPrize.label(id),e=sheetOpen('<div class="k">'+esc(tk(id).name)+'</div>'+bkHead(Object.assign({},b,{coverUrl:rpImg(b)}))+'<p class="pzm">'+esc(t('rke.prizeLine',{prize:lab}))+'</p><button class="cta dark" data-s="use">'+esc(t('rke.prizeUse'))+'</button><button class="cta ghost" data-s="other">'+esc(t('prize.pickOther'))+'</button>');
  e.querySelector('[data-s=use]').onclick=function(){closeSheet();rkAddBook(id,b)};
  e.querySelector('[data-s=other]').onclick=closeSheet;
  return;
 }
 rkAddBook(id,b);
}
function rkAddBook(id,b){
 var d=rkEd(),p=d.picks[id];
 if(p&&(sameBk(p,b)||p.others.some(function(o){return sameBk(o,b)}))){toast(t('wtr.already'));return}
 if(!p)d.picks[id]=Object.assign(b,{status:'chosen',when:'',others:[]});
 else{if(p.others.length>=RK_OTHERS)return;p.others.push(b)}
 rkSave();RKS=null;toast(t('rke.added',{title:b.title}));render();window.scrollTo(0,0);
}
function rkOpenLib(n){
 var d=rkEd();if(!rkLib)rkPrevDraft=draft;
 newDraft();draft.list=d.main.slice();draft.adv=d.advanced.slice();draft.n=n;draft.orig=d.main.length;draft.hand=true;
 rkLib=true;libTab='adult';libQ='';location.hash='#/library';
 if(d.main.length>n)setTimeout(function(){toast(t('rke.shrink',{n:n}))},50);
}
function rkPublish(data,msg){
 if(!fb()||typeof wmFB.rikuPublish!=='function'){toast(t('rke.pubFail'));return}
 var d=rkValid(rkPrune(data));if(!d){toast(t('rke.pubFail'));return}
 rkPubBusy=true;render();
 Promise.resolve(wmFB.rikuPublish(d)).then(function(){
  rkPubBusy=false;try{localStorage.setItem(RKC,JSON.stringify(d));localStorage.removeItem(RKD)}catch(e){}
  rkApply(d);RKSRC='live';RKE=null;RKH=null;toast(t(msg||'rke.published'));render();window.scrollTo(0,0);
 }).catch(function(e){console.warn('publish',e&&e.code);rkPubBusy=false;toast(t('rke.pubFail'));render()});
}
function rkAct(a,d,b){
 if(!/^rk(tasks|size|apply|pub|discard|restore|stat|star|rm|main|orm|search|hit|typed|quick)$/.test(a))return false;
 if(!isAdmin())return true;
 var ed=rkEd(),p=d.id?ed.picks[d.id]:null;
 if(a==='rktasks'){rkOpenLib(ed.main.length);return true}
 if(a==='rksize'){rkOpenLib(Number(d.n));return true}
 if(a==='rkapply'){if(!draft||draft.list.length!==draft.n)return true;ed.main=draft.list.filter(tk);ed.advanced=(draft.adv||[]).filter(tk);rkSave();location.hash='#/rkedit';return true}
 if(a==='rkpub'){if(rkDirty()&&!rkPubBusy)rkPublish(ed);return true}
 if(a==='rkdiscard'){RKE=null;try{localStorage.removeItem(RKD)}catch(e){}toast(t('rke.discarded'));render();return true}
 if(a==='rkrestore'){var v=RKH&&RKH.list&&RKH.list[Number(d.i)],vd=v&&rkValid(v.data);if(!vd||rkPubBusy)return true;
  if(!rkDirty()){rkPublish(vd,'rke.restored');return true}
  var e=sheetOpen('<h3>'+esc(t('rke.restoreTitle'))+'</h3><p class="cl">'+esc(t('rke.restoreLine'))+'</p><div class="two"><button class="cta" data-s="ok">'+esc(t('rke.restoreYes'))+'</button><button class="cta ghost" data-s="no">'+esc(t('rke.restoreNo'))+'</button></div>');
  e.querySelector('[data-s=no]').onclick=closeSheet;e.querySelector('[data-s=ok]').onclick=function(){closeSheet();rkPublish(vd,'rke.restored')};return true}
 if(a==='rkstat'&&p){p.status=d.s;if(d.s==='done'){if(!p.date)p.date=today();p.rating=p.rating||0;p.review=p.review||''}else{delete p.date;delete p.rating;delete p.review}rkSave();render();return true}
 if(a==='rkstar'&&p){var v2=Number(d.v);p.rating=p.rating===v2?0:v2;rkSave();render();return true}
 if(a==='rkrm'&&p){var nx=p.others.shift();if(nx)ed.picks[d.id]=Object.assign(nx,{status:'chosen',when:'',others:p.others});else delete ed.picks[d.id];rkSave();toast(t('wtr.removed'));render();return true}
 if(a==='rkmain'&&p){var i=Number(d.i),o=p.others[i];if(!o)return true;var rest=p.others.filter(function(x,j){return j!==i}),old=rkBook(p);ed.picks[d.id]=Object.assign(o,{status:'chosen',when:'',others:[old].concat(rest)});rkSave();toast(t('wtr.mainChanged'));render();return true}
 if(a==='rkorm'&&p){p.others.splice(Number(d.i),1);rkSave();toast(t('wtr.removed'));render();return true}
 if(a==='rksearch'){rkSearch();return true}
 if(a==='rkhit'){var r=RKS&&RKS.results&&RKS.results[Number(d.i)];if(r)rkChoose(d.id,{title:r.title,author:r.author,isbn:r.isbn,coverUrl:r.cover?coverUrl(r.cover,'M'):''});return true}
 if(a==='rktyped'){var q=((document.getElementById('rkq')||{}).value||(RKS&&RKS.q)||'').trim();if(q)rkChoose(d.id,{title:q,author:''});return true}
 if(a==='rkquick'){var x=tk(d.id),bk=null;if(d.src==='poll')bk=(ed.polls[d.id]||[])[Number(d.i)];else{var g=(x.suggest||[]).filter(function(k){return RB[k]})[Number(d.i)];if(g)bk=Object.assign({gr:g},RB[g])}
  if(bk)rkChoose(d.id,{title:bk.title,author:bk.author,gr:bk.gr||bk.gr_id,isbn:bk.isbn,cover:bk.cover});return true}
 return true;
}
function rkInput(el){
 if(!isAdmin()||!RKE)return;var d=RKE.d,m=/^#\/rkedit\/task\/(.+)$/.exec(location.hash),p=m?d.picks[m[1]]:null;
 if(el.id==='rkin'){d.intro=el.value.slice(0,200);rkSave();rkRefresh()}
 else if(el.id==='rkq'&&RKS)RKS.q=el.value;
 else if(el.id==='rkwhen'&&p){p.when=el.value.slice(0,40);rkSave();var w=document.getElementById('rkwh');if(w)w.textContent=rkWhenHint(p)}
 else if(el.id==='rkdate'&&p){p.date=el.value&&el.value>today()?today():el.value;rkSave()}
 else if(el.id==='rkrev'&&p){p.review=el.value.trim().slice(0,300);rkSave()}
}

/* ---------- boot ---------- */
Promise.all(['data/copy.json','data/tasks.json','data/challenges.json','data/riku-books.json','data/riku-picks.json','data/riku-polls.json','data/popular.json','data/kids-suggest.json','data/approved-tasks.json','data/teen-suggest.json','data/commits.json','data/club.json','data/prize-books.json'].map(function(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u);return r.json()}).catch(function(e){if(/popular|kids-suggest|approved-tasks|teen-suggest|commits|club|prize-books/.test(u))return /prize-books/.test(u)?null:{};throw e})})).then(function(a){
 CLUB=(a[11]&&a[11].title)?a[11]:null;PRIZE_DATA=a[12]||null;if(window.WMPrize&&a[12])WMPrize.load(a[12]);
 COPY=a[0];(function(){var b=document.createElement('div');b.className='sitebar noprint';b.innerHTML='<div class="bi"><a class="br" href="'+esc(COPY.links.site)+'">'+esc(COPY.bar.brand)+'</a><nav><a href="'+esc(COPY.links.site)+'">'+esc(COPY.bar.blog)+'</a><a class="bk2" href="'+esc(COPY.links.kids)+'">'+esc(COPY.bar.kids)+'</a><a class="bv" href="#/vote" hidden>'+esc(COPY.bar.vote)+'</a><a class="dk" target="_blank" rel="noopener" href="'+esc(COPY.links.group)+'">'+esc(COPY.bar.group)+'</a><a class="ow" href="#/reviews" hidden><span class="och">'+esc(COPY.owner.chip)+'</span>'+esc(COPY.owner.reviews)+'<b class="ocn"></b></a><a class="ow2" href="#/rkedit" hidden aria-label="'+esc(COPY.owner.edit)+'"><i class="ph-bold ph-pencil-simple"></i><span>'+esc(COPY.owner.edit)+'</span></a><a class="wlm" href="#/watchlist" aria-label="'+esc(COPY.wl.menu)+'"><i class="ph-bold ph-eye"></i><span>'+esc(COPY.wl.menu)+'</span></a><a class="lk" href="'+LINKS_URL+'" aria-label="LinkInBio">'+linkIc()+'</a></nav></div>';app.parentNode.insertBefore(b,app)})();if(window.WMBookCard)WMBookCard.configure({strings:COPY.bookcard,taskLabel:function(i){return tk(i)?tk(i).short:i},onUse:function(o){if(!st){location.hash='#/';return}useBook(o.task,{title:o.title,author:o.author,isbn:o.isbn,gr:o.gr,review:o.review,coverUrl:o.coverUrl})}});TASKS=a[1].tasks;CH=a[2];RB=a[3];RP=a[4];RPOLL=a[5];POP=(a[6]&&typeof a[6]==='object'&&!Array.isArray(a[6]))?a[6]:{};KS=(a[7]&&typeof a[7]==='object'&&!Array.isArray(a[7]))?a[7]:{};TS=(a[9]&&typeof a[9]==='object'&&!Array.isArray(a[9]))?a[9]:{};COMMITS=(a[10]&&typeof a[10]==='object'&&!Array.isArray(a[10]))?a[10]:{};(Array.isArray(a[8])?a[8]:[]).forEach(function(x){APPR[String(x).trim().toLowerCase()]=1});
 TASKS.forEach(function(x){TMAP[x.id]=x});
 CH.kids.kidsTasks.forEach(function(x){TMAP[x.id]=x;});
 if(CH.teen)CH.teen.teenTasks.forEach(function(x){TMAP[x.id]=x});
 rkBoot();
 st=loadState();more=loadMore();pub=rj('wm-lib-pub');
 if(!st){var f0=more.order.filter(function(c){return more.items[c]&&more.items[c].v===1})[0];if(f0){st=more.items[f0];delete more.items[f0]}}
 if(st){st.main=st.main.filter(tk);st.adv=st.adv.filter(tk);var hadCid=!!st.cid;normMulti();if(!hadCid)try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
 restoreDraft();onHash();deepAdd();deepClub();if(fbOk)setTimeout(function(){prizeSync();clubResume();rkSync()},0);
}).catch(function(e){console.error(e);app.innerHTML='<p style="padding:24px;font:15px Inter">'+esc(COPY&&COPY.app?COPY.app.loadError:'')+'</p>'});
})();
