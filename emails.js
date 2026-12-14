/* Email templates for the 2027 Reading Challenge. Plain JavaScript with no browser needs, so the page and a Cloud Function can both use it.
   Every function returns {subject, html, text}. Cards are drawn with tables and inline styles because mail apps ignore most CSS. */
(function(root){
'use strict';
var SITE='https://challenges.wanderingmirages.com/';
var FEED='https://wanderingmirages.wordpress.com/feed/';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function coverUrl(id){return id?'https://covers.openlibrary.org/b/id/'+id+'-M.jpg':''}

/* cells: [{label, status:'open'|'reading'|'done', title, cover, tag}] */
function tile(c,w){
  var h=Math.round(w*1.28),base='width:'+w+'px;height:'+h+'px;border:2px solid #1d1b19;border-radius:10px;text-align:center;vertical-align:middle;font:700 11px/1.25 Arial,Helvetica,sans-serif;color:#1d1b19;overflow:hidden;';
  if(c.status==='done'&&c.cover)return '<td style="'+base+'background:#2a2622;padding:0" valign="top"><div style="position:relative;width:'+w+'px;height:'+h+'px"><img src="'+esc(c.cover)+'" width="'+w+'" height="'+h+'" alt="" style="display:block;width:'+w+'px;height:'+h+'px;object-fit:cover"></div></td>';
  if(c.status==='done')return '<td style="'+base+'background:#fffaf0;padding:4px;">'+esc(c.label)+'<br><span style="color:#b08a1e">&#10003; '+esc(c.title||'')+'</span></td>';
  if(c.status==='reading')return '<td style="'+base+'background:#f6e3a1;border-color:#c9a24a;padding:4px;">'+esc(c.label)+'</td>';
  return '<td style="'+base+'background:#fffaf0;padding:4px;">'+esc(c.label)+'</td>';
}
function card(o){
  var cells=o.cells||[],cols=o.cols||(cells.length<=6?3:4),w=cols>=5?62:cols===4?76:92,rows='';
  for(var i=0;i<cells.length;i+=cols){
    rows+='<tr>';
    for(var j=0;j<cols;j++)rows+=i+j<cells.length?tile(cells[i+j],w):'<td></td>';
    rows+='</tr>';
  }
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf8f2;border:3px double #b3261e;border-radius:6px;margin:14px 0"><tr><td align="center" style="padding:16px 8px 6px;font:600 24px Georgia,serif;color:#b3261e">'+esc(o.title||'')+'<div style="font:700 11px Arial,sans-serif;letter-spacing:5px;color:#9a7b1d;margin-top:6px">2027</div></td></tr><tr><td align="center" style="padding:6px 8px 16px"><table role="presentation" cellpadding="0" cellspacing="6" style="border-collapse:separate">'+rows+'</table></td></tr></table>';
}
function bar(done,total){
  var pct=total?Math.round(100*done/total):0;
  return '<div style="font:700 20px Arial,sans-serif;margin:6px 0 8px;color:#1d1b19">'+done+' of '+total+' read</div><div style="height:8px;background:#efe6d6;border-radius:4px"><div style="height:8px;width:'+pct+'%;background:#e9c46a;border-radius:4px"></div></div>';
}
function button(href,label){
  return '<a href="'+esc(href)+'" style="display:block;background:#b3261e;color:#ffffff;text-decoration:none;text-align:center;font:700 16px Arial,sans-serif;padding:15px 12px;border-radius:12px;margin:16px 0">'+esc(label)+'</a>';
}
function blogBlock(post){
  if(!post||!post.title||!post.link)return '';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf8f2;border:1px solid #eadfcc;border-radius:12px;margin:8px 0"><tr>'+(post.image?'<td width="76" style="padding:12px"><img src="'+esc(post.image)+'" width="64" alt="" style="display:block;border-radius:3px"></td>':'')+'<td style="padding:12px;font-family:Arial,sans-serif"><div style="font:700 11px Arial,sans-serif;letter-spacing:1px;color:#b3261e;text-transform:uppercase">Latest review on the blog</div><div style="font:600 20px Georgia,serif;margin:3px 0 4px;color:#1d1b19">'+esc(post.title)+'</div><a href="'+esc(post.link)+'" style="font:700 14px Arial,sans-serif;color:#b3261e;text-decoration:none">Read the review</a></td></tr></table>';
}
function shell(o){
  return '<!DOCTYPE html><html><body style="margin:0;background:#efe6d6"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:18px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px"><tr><td style="padding:24px 22px;font-family:Georgia,serif;color:#1d1b19"><div style="font:600 15px Georgia,serif;color:#6b665f">Wandering Mirages</div><h1 style="font:600 30px/1.15 Georgia,serif;margin:6px 0 14px">'+esc(o.heading)+'</h1>'+(o.hi?'<p style="font:16px/1.5 Georgia,serif;margin:0 0 10px">Hi '+esc(o.hi)+',</p>':'')+'<p style="font:16px/1.5 Georgia,serif;margin:0 0 6px">'+o.body+'</p>'+(o.cells&&o.cells.length?card({title:o.cardTitle,cells:o.cells,cols:o.cols}):'')+(o.total!=null&&o.done!=null?bar(o.done,o.total):'')+(o.extra||'')+button(o.href,o.cta)+blogBlock(o.post)+'<p style="font:14px/1.4 Arial,sans-serif;color:#6b665f;margin:14px 0 0">You can change these emails in Notification settings on your card.</p></td></tr></table></td></tr></table></body></html>';
}
function plain(o){return [o.heading,'',o.text,'',o.cta+': '+o.href,'','You can change these emails in Notification settings on your card.'].join('\n')}
function list(a){if(a.length<2)return a.join('');return a.slice(0,-1).join(', ')+' and '+a[a.length-1]}
function stripTags(s){return String(s).replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#39;/g,"'")}

/* Monthly progress. o: {name, owner, mine, hi, month, finishedNames[], done, total, mineDone, cells, cols, post, href} */
function progressEmail(o){
  var n=(o.finishedNames||[]).length,own=o.mine!==false,body;
  if(own)body=n?'You finished '+n+' book'+(n===1?'':'s')+' in '+esc(o.month)+'. '+esc(list(o.finishedNames))+' '+(n===1?'is':'are')+' on your card now.':'No book was finished in '+esc(o.month)+'. Your card is still open.';
  else body=esc(o.owner||'The owner')+(n?' read '+n+' book'+(n===1?'':'s')+' in '+esc(o.month)+'. ':' did not finish a book in '+esc(o.month)+'. ')+'The list has '+o.done+' of '+o.total+' tasks finished.';
  var heading=own?'Your progress in '+o.month:(o.owner+"'s progress in "+o.month);
  var subject=own?'Your 2027 challenge: '+o.done+' of '+o.total+' read':(o.name||(o.owner+"'s challenge"))+': '+o.done+' of '+o.total+' read';
  var extra=!own&&o.mineDone!=null?'<div style="font:15px Arial,sans-serif;color:#6b665f;margin:10px 0 0">Your progress there: '+o.mineDone+' of '+o.total+' read</div>':'';
  var cta=own?'See my card':'See '+(o.owner||'the')+"'s challenge";
  return {subject:subject,html:shell({heading:heading,hi:o.hi,body:body,cells:o.cells,cols:o.cols,cardTitle:o.name,done:o.done,total:o.total,extra:extra,href:o.href||SITE,cta:cta,post:o.post}),text:plain({heading:heading,text:stripTags(body)+' '+o.done+' of '+o.total+' read.',cta:cta,href:o.href||SITE})};
}
/* o.kind: 'nudge' | 'nobook' | 'oneaway' */
function nudgeEmail(o){
  var body=o.kind==='nobook'?'A month has passed with no book logged. One finished book would get your card moving again.':o.kind==='oneaway'?'You are one book from a bingo line.':'A short nudge to keep reading. '+(o.total-o.done)+' tasks are still open.';
  var heading=o.kind==='nobook'?'A quiet month':o.kind==='oneaway'?'One book from a line':'Keep reading';
  return {subject:heading+': '+o.done+' of '+o.total+' read',html:shell({heading:heading,hi:o.hi,body:body,cells:o.cells,cols:o.cols,cardTitle:o.name,done:o.done,total:o.total,href:o.href||SITE,cta:'See my card',post:o.post}),text:plain({heading:heading,text:body,cta:'See my card',href:o.href||SITE})};
}
/* Someone joined. o: {owner, name, joined, completed, cells, cols, done, total, href, post}. done and total are optional. */
function joinEmail(o){
  var body='Someone joined '+esc(o.name)+' today. '+o.joined+' reader'+(o.joined===1?' has':'s have')+' joined it and '+o.completed+' '+(o.completed===1?'has':'have')+' completed it.';
  return {subject:'Someone joined your challenge',html:shell({heading:'Someone joined your challenge',hi:o.owner,body:body,cells:o.cells,cols:o.cols,cardTitle:o.name,done:o.done,total:o.total,href:o.href||SITE,cta:'See my challenge',post:o.post}),text:plain({heading:'Someone joined your challenge',text:stripTags(body),cta:'See my challenge',href:o.href||SITE})};
}
function completeEmail(o){
  var body='Someone finished all '+o.total+' tasks in '+esc(o.name)+'. '+o.completed+' reader'+(o.completed===1?' has':'s have')+' completed it so far.';
  return {subject:'Someone completed your challenge',html:shell({heading:'Someone completed your challenge',hi:o.owner,body:body,cells:o.cells,cols:o.cols,cardTitle:o.name,done:o.done,total:o.total,href:o.href||SITE,cta:'See my challenge',post:o.post}),text:plain({heading:'Someone completed your challenge',text:stripTags(body),cta:'See my challenge',href:o.href||SITE})};
}

/* Latest post from the blog feed. Resolves to {title,link,image} or null. In a page the feed may refuse cross-site reads, and then this gives null and the block is left out. */
function parseFeed(xml){
  var it=/<item>([\s\S]*?)<\/item>/i.exec(xml||'');if(!it)return null;it=it[1];
  function tag(n){var m=new RegExp('<'+n+'[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</'+n+'>','i').exec(it);return m?m[1].trim():''}
  var title=tag('title').replace(/&amp;/g,'&').replace(/&#8217;/g,"'").replace(/&#8211;/g,'-'),link=tag('link');
  var im=/<media:content[^>]+url="([^"]+)"/i.exec(it)||/<img[^>]+src="([^"]+)"/i.exec(it);
  return title&&link?{title:title,link:link,image:im?im[1].replace(/&amp;/g,'&'):''}:null;
}
function latestPost(fetchFn){
  var f=fetchFn||(typeof fetch==='function'?fetch:null);if(!f)return Promise.resolve(null);
  return new Promise(function(res){
    var done=false,t=setTimeout(function(){if(!done){done=true;res(null)}},3500);
    function fin(v){if(!done){done=true;clearTimeout(t);res(v)}}
    try{f(FEED).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(x){fin(parseFeed(x))}).catch(function(){fin(null)})}catch(e){fin(null)}
  });
}
var api={card:card,bar:bar,blogBlock:blogBlock,progressEmail:progressEmail,nudgeEmail:nudgeEmail,joinEmail:joinEmail,completeEmail:completeEmail,latestPost:latestPost,parseFeed:parseFeed,coverUrl:coverUrl,SITE:SITE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WMEmails=api;
})(typeof window!=='undefined'?window:this);
