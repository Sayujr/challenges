/* Firebase layer. Loaded as a module after data/firebase-config.js. Everything is optional:
   the app works without it, and wmFB.ready resolves to false when Firebase cannot start. */
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,signInAnonymously,onAuthStateChanged,isSignInWithEmailLink,sendSignInLinkToEmail,signInWithEmailLink,linkWithCredential,EmailAuthProvider,signOut} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,doc,setDoc,getDoc,addDoc,collection,serverTimestamp,getDocs,query,orderBy,limit,where,getCountFromServer,deleteDoc,updateDoc,increment,writeBatch,deleteField} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {getAnalytics,logEvent,isSupported} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js';
import {getFunctions,httpsCallable} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js';

var cfg=window.FIREBASE_CONFIG;
var api={ready:null,user:null,code:localStorage.getItem('wm-code')||'',emailPending:false,isOwner:false};
var app,auth,db,an=null,anonP=null;
var ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function newCode(){var a=new Uint8Array(8);crypto.getRandomValues(a);var s='';for(var i=0;i<8;i++)s+=ALPHA[a[i]%32];return s}
function norm(c){return String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function changed(){window.dispatchEvent(new Event('wm-auth'))}

api.ready=(async function(){
  if(!cfg)return false;
  try{
    app=initializeApp(cfg);auth=getAuth(app);db=getFirestore(app);
    try{if(await isSupported())an=getAnalytics(app)}catch(e){}
    await new Promise(function(res){var off=onAuthStateChanged(auth,function(u){api.user=u;off();res()})});
    if(isSignInWithEmailLink(auth,location.href)){
      var em=localStorage.getItem('wm-email');
      if(em)await api.finishEmail(em);else api.emailPending=true;
    }
    onAuthStateChanged(auth,function(u){api.user=u;if(!u||u.isAnonymous)api.isOwner=false;changed()});
    api.ownerCheck(false);
    return true;
  }catch(e){console.warn('firebase off',e);return false}
})();

api.anon=function(){
  if(!auth)return Promise.reject(new Error('off'));
  if(auth.currentUser)return Promise.resolve(auth.currentUser);
  if(!anonP)anonP=signInAnonymously(auth).then(function(c){api.user=c.user;changed();return c.user}).finally(function(){anonP=null});
  return anonP;
};
api.uid=function(){return auth&&auth.currentUser?auth.currentUser.uid:null};
api.isEmail=function(){return !!(auth&&auth.currentUser&&!auth.currentUser.isAnonymous)};
api.email=function(){return api.isEmail()?auth.currentUser.email:''};
api.track=function(n,p){try{if(an)logEvent(an,n,p||{})}catch(e){}};
api.sendEmailLink=async function(email){
  localStorage.setItem('wm-email',email);
  await sendSignInLinkToEmail(auth,email,{url:location.origin+location.pathname+'?signin=1',handleCodeInApp:true});
};
api.finishEmail=async function(email){
  try{
    var cur=auth.currentUser;
    if(cur&&cur.isAnonymous){
      try{await linkWithCredential(cur,EmailAuthProvider.credentialWithLink(email,location.href))}
      catch(e){await signInWithEmailLink(auth,email,location.href)}
    }else await signInWithEmailLink(auth,email,location.href);
    api.emailPending=false;localStorage.removeItem('wm-email');
    history.replaceState(null,'',location.pathname+'#/signin');changed();
    api.ownerCheck(true);
    return true;
  }catch(e){console.warn(e);return false}
};
/* Owner: claimOwner (a callable function) sets the custom claim owner:true for Riku's verified email.
   Called silently after an email-link sign-in; a refused call (permission-denied) is normal for everyone else. */
api.ownerCheck=async function(claim){
  try{
    var u=auth&&auth.currentUser;if(!u||u.isAnonymous){api.isOwner=false;return false}
    var r=await u.getIdTokenResult(true);
    if(!r.claims.owner&&u.emailVerified&&(claim||!sessionStorage.getItem('wm-owner-tried'))){
      try{sessionStorage.setItem('wm-owner-tried','1')}catch(e){}
      try{await httpsCallable(getFunctions(app,'us-central1'),'claimOwner')()}catch(e){if(!/permission-denied/.test(String(e&&e.code)))console.warn('claimOwner',e&&e.code)}
      r=await u.getIdTokenResult(true);
    }
    var was=api.isOwner;api.isOwner=!!r.claims.owner;if(was!==api.isOwner)changed();return api.isOwner;
  }catch(e){return false}
};
api.signOut=async function(){api.isOwner=false;await signOut(auth);api.code='';localStorage.removeItem('wm-code');changed()};

/* private code */
api.makeCode=async function(stateJson){
  var u=await api.anon();
  if(api.code)return api.code;
  for(var i=0;i<5;i++){
    var c=newCode();
    try{await setDoc(doc(db,'codes',c),{uid:u.uid,state:stateJson||'',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});api.code=c;localStorage.setItem('wm-code',c);return c}catch(e){if(i===4)throw e}
  }
};
api.restore=async function(code){
  code=norm(code);if(code.length!==8)return null;
  await api.anon();
  var s=await getDoc(doc(db,'codes',code));
  if(!s.exists())return null;
  return s.data().state||null;
};

/* save */
api.save=async function(stateJson){
  var u=auth&&auth.currentUser;if(!u)return;
  await setDoc(doc(db,'challenges',u.uid),{state:stateJson,updatedAt:serverTimestamp()});
  if(api.code)await setDoc(doc(db,'codes',api.code),{uid:u.uid,state:stateJson,updatedAt:serverTimestamp()},{merge:true});
};
api.load=async function(){
  var u=auth&&auth.currentUser;if(!u)return null;
  var s=await getDoc(doc(db,'challenges',u.uid));
  return s.exists()?s.data().state:null;
};

/* wall */
api.wallPublish=async function(e){
  var u=await api.anon();
  await setDoc(doc(db,'wall',u.uid),{name:e.name,challengeKind:e.kind,done:e.done,total:e.total,updatedAt:serverTimestamp()});
};
api.wallList=async function(){
  await api.anon();
  var s=await getDocs(query(collection(db,'wall'),orderBy('updatedAt','desc'),limit(60)));
  return s.docs.map(function(d){var x=d.data();return {id:d.id,name:x.name,kind:x.challengeKind,done:x.done,total:x.total,mine:auth.currentUser&&auth.currentUser.uid===d.id}});
};
api.wallRemove=async function(){var u=auth.currentUser;if(u)await deleteDoc(doc(db,'wall',u.uid))};

/* votes and suggestions and subscribers */
api.vote=async function(taskId,choice){
  var u=await api.anon();
  await setDoc(doc(db,'votes',String(taskId),'ballots',u.uid),{choice:choice,createdAt:serverTimestamp()});
};
api.tally=async function(taskId,n){
  await api.anon();
  var out=[];
  for(var i=0;i<n;i++){
    var c=await getCountFromServer(query(collection(db,'votes',String(taskId),'ballots'),where('choice','==',i)));
    out.push(c.data().count);
  }
  return out;
};
api.suggest=async function(taskId,text){await api.anon();await addDoc(collection(db,'suggestions'),{taskId:String(taskId),text:text,createdAt:serverTimestamp()})};
api.proposeTask=async function(text,kind){await api.anon();await addDoc(collection(db,'taskProposals'),{kind:String(kind||'custom').slice(0,12),text:String(text).slice(0,80),status:'pending',createdAt:serverTimestamp()})};
api.subscribe=async function(email,source){await api.anon();await addDoc(collection(db,'subscribers'),{email:email,createdAt:serverTimestamp(),source:source})};

api.commitWatch=async function(taskId,email){var u=await api.anon();await addDoc(collection(db,'commitWatch'),{uid:u.uid,taskId:String(taskId),email:String(email).slice(0,120),createdAt:serverTimestamp()})};
api.taskCounts=async function(){try{var s=await getDoc(doc(db,'stats','taskCounts'));return s.exists()?s.data():null}catch(e){return null}};
api.stats=async function(){var s=await getDoc(doc(db,'stats','totals'));return s.exists()?s.data():null};
api.stat=async function(field){
  await api.anon();var ref=doc(db,'stats','totals');
  var cur=await getDoc(ref);
  if(!cur.exists()){try{await setDoc(ref,{started:0,confirmed:0,finished:0})}catch(e){}}
  await updateDoc(ref,{[field]:increment(1)});
};

/* One count per anonymous id, and only when the reader confirms a challenge. The starters document is created once; the counter rises in the same batch. */
api.startOnce=async function(){
  var u=await api.anon();var sref=doc(db,'starters',u.uid);
  var have=await getDoc(sref);if(have.exists())return;
  var tref=doc(db,'stats','totals'),cur=await getDoc(tref);
  if(!cur.exists()){try{await setDoc(tref,{started:0,confirmed:0,finished:0})}catch(e){}}
  var b=writeBatch(db);b.set(sref,{createdAt:serverTimestamp()});b.update(tref,{started:increment(1)});await b.commit();
};

/* challenge library. Library documents live in 'challenges' with ids that start with c-, next to the private saved-state documents. */
function libId(){var a=new Uint8Array(10);crypto.getRandomValues(a);var s='c-';for(var i=0;i<10;i++)s+='abcdefghjkmnpqrstuvwxyz23456789'[a[i]%31];return s}
function libOut(id,x){return {id:id,owner:x.owner||'',name:x.name||'',city:x.city||'',desc:x.desc||'',kind:x.kind||'custom',size:x.size||0,tasks:x.tasks||[],own:x.own||{},joined:x.joined||0,completed:x.completed||0,mj:!!x.mj,mc:!!x.mc,uid:x.uid||'',createdAt:x.createdAt&&x.createdAt.toMillis?x.createdAt.toMillis():0,mine:!!(auth.currentUser&&auth.currentUser.uid===x.uid)}}
api.libList=async function(){
  await api.anon();
  var s=await getDocs(query(collection(db,'challenges'),where('listed','==',true),limit(120)));
  return s.docs.map(function(d){return libOut(d.id,d.data())});
};
api.libGet=async function(id){
  await api.anon();
  var s=await getDoc(doc(db,'challenges',id));
  return s.exists()&&s.data().listed?libOut(id,s.data()):null;
};
api.libPublish=async function(e,id){
  var u=await api.anon();
  var base={uid:u.uid,owner:e.owner,city:e.city||'',desc:e.desc||'',kind:e.kind,size:e.size,tasks:e.tasks,own:e.own||{},listed:true,mj:!!e.mj,mc:!!e.mc};
  var nm=typeof e.name==='string'?e.name.trim().slice(0,60):'';
  if(id){
    try{await updateDoc(doc(db,'challenges',id),Object.assign({},base,{name:nm||deleteField(),updatedAt:serverTimestamp()}));return id}catch(err){if(!err||err.code!=='not-found')throw err}
  }
  id=libId();
  if(nm)base.name=nm;
  await setDoc(doc(db,'challenges',id),Object.assign({},base,{joined:0,completed:0,createdAt:serverTimestamp(),updatedAt:serverTimestamp()}));
  return id;
};
api.libRemove=async function(id){await api.anon();await deleteDoc(doc(db,'challenges',id))};
api.libSetMail=async function(id,mj,mc){await api.anon();await updateDoc(doc(db,'challenges',id),{mj:!!mj,mc:!!mc,updatedAt:serverTimestamp()})};
/* one join document per reader, with the counter raised in the same batch */
api.libJoin=async function(id){
  var u=await api.anon(),b=writeBatch(db);
  b.set(doc(db,'challenges',id,'joins',u.uid),{completed:false,createdAt:serverTimestamp()});
  b.update(doc(db,'challenges',id),{joined:increment(1)});
  await b.commit();
};
api.libComplete=async function(id){
  var u=await api.anon(),b=writeBatch(db);
  b.update(doc(db,'challenges',id,'joins',u.uid),{completed:true,completedAt:serverTimestamp()});
  b.update(doc(db,'challenges',id),{completed:increment(1)});
  await b.commit();
};
/* email jobs. The address is never in the job: a function adds it from the private notify document. */
api.mailQueue=async function(id,kind,ownerUid,message){
  var u=await api.anon();
  await setDoc(doc(db,'mail',id+'_'+u.uid+'_'+kind),{ownerUid:ownerUid,challenge:id,kind:kind,message:message,createdAt:serverTimestamp()});
};
api.notifySave=async function(n){var u=await api.anon();await setDoc(doc(db,'notify',u.uid),{email:n.email||'',prefs:n.prefs,challenge:n.challenge||'',updatedAt:serverTimestamp()})};
api.notifyGet=async function(){var u=await api.anon();var s=await getDoc(doc(db,'notify',u.uid));return s.exists()?s.data():null};
/* prize reviews: a reader sends a book that is not on a prize list; Riku approves or rejects it on #/reviews */
api.prizeReview=async function(o){
  var u=await api.anon();
  var d={uid:u.uid,title:String(o.title||'').slice(0,200),author:String(o.author||'').slice(0,120),taskId:String(o.taskId).slice(0,12),prize:String(o.prize||'').slice(0,80),note:String(o.note||'').slice(0,300),status:'pending',createdAt:serverTimestamp()};
  if(o.isbn)d.isbn=String(o.isbn).slice(0,13);
  var r=await addDoc(collection(db,'prizeReviews'),d);return r.id;
};
api.myPrizeReviews=async function(){
  var u=auth&&auth.currentUser;if(!u)return [];
  var s=await getDocs(query(collection(db,'prizeReviews'),where('uid','==',u.uid)));
  return s.docs.map(function(d){var x=d.data();return {id:d.id,status:x.status,taskId:x.taskId,title:x.title,author:x.author}});
};
api.approvedPrize=async function(){
  var s=await getDocs(collection(db,'approvedPrizeBooks'));
  return s.docs.map(function(d){var x=d.data();return {title:x.title,author:x.author||'',taskId:x.taskId,prize:x.prize||''}});
};
api.reviewList=async function(){
  var s=await getDocs(query(collection(db,'prizeReviews'),where('status','==','pending')));
  return s.docs.map(function(d){var x=d.data();return {id:d.id,title:x.title,author:x.author||'',isbn:x.isbn||'',taskId:x.taskId,prize:x.prize,note:x.note||'',createdAt:x.createdAt&&x.createdAt.toMillis?x.createdAt.toMillis():0}});
};
api.reviewDecide=async function(it,status){
  var b=writeBatch(db);
  b.update(doc(db,'prizeReviews',it.id),{status:status,decidedAt:serverTimestamp()});
  if(status==='approved')b.set(doc(db,'approvedPrizeBooks',it.id),{title:it.title,author:it.author||'',taskId:String(it.taskId),prize:it.prize||'',createdAt:serverTimestamp()});
  await b.commit();
};
/* Riku's public challenge: everyone reads public/rikuChallenge; only the owner writes it.
   Each publish also keeps the last 5 published versions in public/rikuChallengeHistory, newest first. */
api.rikuGet=async function(){
  var s=await getDoc(doc(db,'public','rikuChallenge'));
  return s.exists()?s.data():null;
};
api.rikuHistory=async function(){
  var s=await getDoc(doc(db,'public','rikuChallengeHistory'));
  return s.exists()&&Array.isArray(s.data().versions)?s.data().versions:[];
};
api.rikuPublish=async function(d){
  var u=auth&&auth.currentUser;if(!u||!api.isOwner)throw new Error('not owner');
  var data={v:1,intro:d.intro||'',main:d.main,advanced:d.advanced||[],picks:d.picks||{},polls:d.polls||{}};
  var old=await api.rikuHistory().catch(function(){return []});
  var versions=[{at:Date.now(),data:data}].concat(old).slice(0,5);
  var b=writeBatch(db);
  b.set(doc(db,'public','rikuChallenge'),Object.assign({},data,{by:u.uid,updatedAt:serverTimestamp()}));
  b.set(doc(db,'public','rikuChallengeHistory'),{versions:versions,updatedAt:serverTimestamp()});
  await b.commit();
};
window.wmFB=api;
api.ready.then(function(ok){window.dispatchEvent(new CustomEvent('wm-fb',{detail:ok}))});
