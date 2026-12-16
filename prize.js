/* Prize check for award tasks. A book can go on a winner task only when it is on that prize's list in data/prize-books.json,
   or Riku approved it (approvedPrizeBooks). Match: normalised title plus author surname. Nobel tasks match the author only. */
(function(root){
 // task id -> prize codes. s: shortlist entries count too. au: prize codes whose "authors" entries count (any book by them).
 var TASKS={
  '4':{au:['nobel'],label:'Nobel Prize'},
  '100':{p:['booker','intlbooker','pulitzer','pulitzernf','womens','womensnf','jcb','royalsociety','bailliegifford','nbafiction','nbanf','nbcc','hugo','nebula','stoker','stokerfirst','goodreads','mirage'],s:true,label:'prize shortlist and winners'},
  '122':{p:['goodreads'],label:'Goodreads Choice'},
  '123':{p:['booker'],label:'Booker Prize'},
  '124':{p:['pulitzer','pulitzernf'],label:'Pulitzer Prize'},
  '125':{p:['intlbooker'],au:['intlbooker'],label:'International Booker'},
  '126':{p:['womens','womensnf'],label:"Women's Prize"},
  '127':{p:['jcb'],label:'JCB Prize'},
  '128':{p:['mirage'],label:'Mirage Awards'},
  '129':{p:['pulitzernf'],label:'Pulitzer nonfiction'},
  '130':{p:['royalsociety'],label:'Royal Society science book prize'},
  '131':{p:['pulitzernf','womensnf','royalsociety','bailliegifford','nbanf'],label:'nonfiction prize'}
 };
 var SKIP={jr:1,sr:1,ii:1,iii:1,iv:1,phd:1};
 function fold(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/&/g,' and ').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
 function ntitle(t){t=String(t||'').replace(/\s*[\(\[][^\)\]]*[\)\]]\s*/g,' ').split(/:|;| - /)[0];return fold(t).replace(/^(the|a|an) /,'')}
 function toks(a){return fold(a).split(' ').filter(function(w){return w&&!SKIP[w]})}
 function surname(a){var w=toks(a);return w.length?w[w.length-1]:''}
 function surnames(a){return String(a||'').split(/\s+and\s+|\s*&\s*|\s*,\s*|;\s*/i).map(surname).filter(Boolean)}
 var IDX=null,APPROVED=[];
 function load(d){
  IDX={books:{},authors:{}};if(!d)return;
  (d.books||[]).forEach(function(b){var k=ntitle(b.t);if(k)(IDX.books[k]=IDX.books[k]||[]).push(b)});
  (d.authors||[]).forEach(function(a){var w=toks(a.a);if(w.length)(IDX.authors[w[w.length-1]]=IDX.authors[w[w.length-1]]||[]).push({p:a.p,w:w,y:a.y,a:a.a})});
 }
 function setApproved(list){APPROVED=(list||[]).filter(function(x){return x&&x.title&&x.taskId})}
 function isPrizeTask(id){return !!TASKS[String(id)]}
 function label(id){var r=TASKS[String(id)];return r?r.label:''}
 function sameAuthor(a,b){var x=surnames(a),y=surnames(b);return x.some(function(s){return y.indexOf(s)>=0})}
 function authorHit(r,author){
  if(!r.au)return null;var w=toks(author);if(!w.length)return null;
  var l=IDX.authors[w[w.length-1]]||[];
  for(var i=0;i<l.length;i++){var e=l[i];if(r.au.indexOf(e.p)<0)continue;if(e.w[0]===w[0]||e.w[0][0]===w[0][0])return e}
  return null;
 }
 // null: not a prize task. Otherwise {ok, label, hit}. ok is true when the data is missing (we do not block on a failed load).
 function check(id,bk){
  id=String(id);var r=TASKS[id];if(!r)return null;
  var out={ok:false,label:r.label,hit:null};
  if(!IDX){out.ok=true;out.nodata=true;return out}
  if(!bk||!bk.title)return out;
  var k=ntitle(bk.title),au=bk.author||'';
  APPROVED.forEach(function(x){if(!out.ok&&String(x.taskId)===id&&ntitle(x.title)===k&&(!x.author||!au||sameAuthor(x.author,au))){out.ok=true;out.hit={approved:true}}});
  if(out.ok)return out;
  if(au&&r.p)(IDX.books[k]||[]).forEach(function(b){if(out.ok||r.p.indexOf(b.p)<0||(b.s!=='w'&&!r.s))return;if(sameAuthor(b.a,au)){out.ok=true;out.hit=b}});
  if(!out.ok){var e=authorHit(r,au);if(e){out.ok=true;out.hit=e}}
  return out;
 }
 root.WMPrize={TASKS:TASKS,load:load,setApproved:setApproved,check:check,isPrizeTask:isPrizeTask,label:label,ntitle:ntitle,surnames:surnames,loaded:function(){return !!IDX}};
})(typeof window!=='undefined'?window:globalThis);
