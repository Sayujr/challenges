/* Book info card. Shows the same card for any element with data-gr-id or data-isbn.
   Hover on desktop, tap on touch screens. Standalone: no dependencies.
   Usage on any page:  <script src="https://challenges.wanderingmirages.com/books-hover.js" defer></script>
   <span data-gr-id="4406">East of Eden</span>
   Optional attributes: data-isbn, data-title, data-author, data-cover (Goodreads image key), data-cover-url,
   data-avg, data-rating, data-review, data-desc, data-task (adds the "use" button when a handler is set).
   Missing details are looked up in data/riku-books.json next to this script by data-gr-id. */
(function(){
 if(window.WMBookCard)return;
 var base=(function(){var s=document.currentScript;return s&&s.src?s.src.replace(/[^\/]*$/,''):'/'})();
 var S={goodreads:'Goodreads',bookshop:'Buy on Bookshop',cheaper:'Check cheaper prices',review:'Read the review',avg:'{avg} on Goodreads',gave:'Riku gave it {n}',use:'Use this book for {task}',close:'Close'};
 var cfg={strings:S,onUse:null,taskLabel:function(id){return id},bookshopId:'133102'};
 var db=null,dbp=null,card=null,cur=null,hideT=null,showT=null;
 function f(s,v){return String(s).replace(/\{(\w+)\}/g,function(m,k){return v&&v[k]!=null?v[k]:m})}
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function load(){if(db)return Promise.resolve(db);if(!dbp)dbp=fetch(base+'data/riku-books.json').then(function(r){return r.json()}).then(function(j){db=j;return j}).catch(function(){db={};return db});return dbp}
 function css(){
  if(document.getElementById('wmbc-css'))return;
  var st=document.createElement('style');st.id='wmbc-css';
  st.textContent='.wmbc{position:absolute;z-index:2147483000;width:320px;max-width:calc(100vw - 20px);background:#fff;color:#1d1b19;border:1px solid #eadfcc;border-radius:16px;box-shadow:0 12px 36px rgba(0,0,0,.22);padding:14px;font:400 13px/1.4 Inter,system-ui,sans-serif;box-sizing:border-box}'+
  '.wmbc.wmsheet{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;max-width:none;border-radius:20px 20px 0 0;padding:16px 18px 22px}'+
  '.wmbc .r1{display:flex;gap:12px}.wmbc img{flex:none;width:72px;height:108px;object-fit:cover;border-radius:4px;background:#f3dcd6;box-shadow:0 2px 6px rgba(0,0,0,.25)}'+
  '.wmbc b{display:block;font:600 17px/1.2 Newsreader,Georgia,serif}.wmbc .au{color:#6b665f;margin:2px 0 6px}'+
  '.wmbc .gr{display:flex;align-items:center;gap:6px;font-weight:500}.wmbc .gs{color:#d9a21b;letter-spacing:1px}.wmbc .gs i{color:#e0d6c4;font-style:normal}'+
  '.wmbc .rg{display:inline-block;margin-top:5px;background:#fbe9e5;color:#8a2a22;border-radius:99px;padding:2px 9px;font-weight:700;font-size:11.5px}'+
  '.wmbc .ds{margin:10px 0 0;color:#3d3a35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+
  '.wmbc .ln{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.wmbc .ln a{background:#f6f0e4;color:#1d1b19;text-decoration:none;border-radius:99px;padding:7px 12px;font-weight:700;font-size:12.5px}'+
  '.wmbc .use{display:block;width:100%;margin-top:12px;background:#b3261e;color:#fff;border:0;border-radius:99px;padding:11px;font:700 14px Inter,system-ui,sans-serif;cursor:pointer}'+
  '.wmbc .x{position:absolute;top:6px;right:8px;background:none;border:0;font-size:20px;line-height:1;color:#6b665f;cursor:pointer}'+
  '.wmbc-scrim{position:fixed;inset:0;background:rgba(20,17,15,.35);z-index:2147482999}';
  document.head.appendChild(st);
 }
 function data(el){
  var d=el.dataset,o={gr:d.grId||'',isbn:d.isbn||'',title:d.title||'',author:d.author||'',cover:d.cover||'',coverUrl:d.coverUrl||'',avg:d.avg||'',rating:d.rating||'',review:d.review||'',desc:d.desc||'',task:d.task||''};
  return load().then(function(db){var b=o.gr&&db[o.gr];if(b){o.title=o.title||b.title;o.author=o.author||b.author;o.cover=o.cover||b.cover;o.avg=o.avg||(b.gr_avg||'');o.rating=o.rating||(b.rating||'');o.review=o.review||b.review||'';o.isbn=o.isbn||b.isbn||'';o.desc=o.desc||b.desc||''}return o});
 }
 function html(o,sheet){
  var S=cfg.strings,img=o.coverUrl||(o.cover?'https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/'+o.cover+'._SY180_.jpg':(o.isbn?'https://covers.openlibrary.org/b/isbn/'+o.isbn+'-M.jpg':''));
  var h=(sheet?'<button class="x" aria-label="'+esc(S.close)+'">&times;</button>':'')+'<div class="r1">'+(img?'<img alt="" src="'+esc(img)+'">':'')+'<div><b>'+esc(o.title)+'</b><div class="au">'+esc(o.author)+'</div>';
  if(o.avg){var r=Math.round(Number(o.avg)),st='';for(var i=1;i<=5;i++)st+=i<=r?'★':'<i>★</i>';h+='<div class="gr"><span class="gs">'+st+'</span><span>'+esc(f(S.avg,{avg:Number(o.avg).toFixed(2)}))+'</span></div>'}
  if(o.rating)h+='<span class="rg">★ '+esc(f(S.gave,{n:o.rating}))+'</span>';
  h+='</div></div>';
  if(o.desc)h+='<p class="ds">'+esc(o.desc)+'</p>';
  h+='<div class="ln">';
  if(o.gr)h+='<a target="_blank" rel="noopener" href="https://www.goodreads.com/book/show/'+esc(o.gr)+'">'+esc(S.goodreads)+'</a>';
  if(/^\d{13}$/.test(o.isbn))h+='<a target="_blank" rel="noopener" href="https://bookshop.org/a/'+cfg.bookshopId+'/'+o.isbn+'">'+esc(S.bookshop)+'</a><a target="_blank" rel="noopener" href="https://books.wanderingmirages.com/buy/?book='+o.isbn+'">'+esc(S.cheaper)+'</a>';
  if(o.review)h+='<a target="_blank" rel="noopener" href="'+esc(o.review)+'">'+esc(S.review)+'</a>';
  h+='</div>';
  if(o.task&&cfg.onUse)h+='<button class="use">'+esc(f(S.use,{task:cfg.taskLabel(o.task)}))+'</button>';
  return h;
 }
 function hide(){clearTimeout(showT);if(card){card.remove();card=null}var sc=document.querySelector('.wmbc-scrim');if(sc)sc.remove();cur=null}
 function show(el,pin){
  clearTimeout(hideT);if(cur===el&&card)return;
  data(el).then(function(o){
   if(!o.title&&!o.gr&&!o.isbn)return;
   hide();css();cur=el;
   var sheet=pin&&(window.matchMedia&&window.matchMedia('(max-width:700px)').matches);
   card=document.createElement('div');card.className='wmbc'+(sheet?' wmsheet':'');card.setAttribute('role','dialog');card.innerHTML=html(o,pin);
   if(sheet){var sc=document.createElement('div');sc.className='wmbc-scrim';sc.onclick=hide;document.body.appendChild(sc)}
   document.body.appendChild(card);
   if(!sheet){var r=el.getBoundingClientRect(),w=card.offsetWidth,hh=card.offsetHeight,x=Math.min(Math.max(10,r.left+window.scrollX),window.scrollX+document.documentElement.clientWidth-w-10),y=r.bottom+window.scrollY+8;
    if(r.bottom+hh+16>window.innerHeight&&r.top>hh+16)y=r.top+window.scrollY-hh-8;
    card.style.left=x+'px';card.style.top=y+'px'}
   var u=card.querySelector('.use');if(u)u.onclick=function(){var oo=o;hide();cfg.onUse(oo)};
   var xb=card.querySelector('.x');if(xb)xb.onclick=hide;
   card.addEventListener('mouseenter',function(){clearTimeout(hideT)});
   card.addEventListener('mouseleave',function(){hideT=setTimeout(hide,200)});
  });
 }
 function target(e){return e.target.closest&&e.target.closest('[data-gr-id],[data-isbn],[data-bookcard]')}
 var fine=function(){return window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches};
 document.addEventListener('mouseover',function(e){if(!fine())return;var el=target(e);if(!el)return;clearTimeout(hideT);clearTimeout(showT);showT=setTimeout(function(){show(el,false)},220)});
 document.addEventListener('mouseout',function(e){if(!fine())return;var el=target(e);if(!el)return;clearTimeout(showT);hideT=setTimeout(hide,260)});
 document.addEventListener('click',function(e){
  var el=target(e);
  if(el){if(el.closest('.wmbc')||el.hasAttribute('data-hover-only'))return;e.preventDefault();e.stopPropagation();clearTimeout(showT);if(cur===el&&card){hide();return}cur=null;show(el,true);return}
  if(card&&!e.target.closest('.wmbc'))hide();
 },true);
 document.addEventListener('keydown',function(e){if(e.key==='Escape')hide()});
 window.WMBookCard={configure:function(o){if(o.strings)for(var k in o.strings)cfg.strings[k]=o.strings[k];if(o.onUse)cfg.onUse=o.onUse;if(o.taskLabel)cfg.taskLabel=o.taskLabel;if(o.bookshopId)cfg.bookshopId=o.bookshopId},hide:hide};
})();
