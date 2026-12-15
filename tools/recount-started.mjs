// Recount the public "readers have started a challenge" number from confirmed challenges only.
// Counts one per anonymous id: every document in 'starters', plus saved challenges (challenges/{uid}) whose state is confirmed (dr is not true).
// Needs: npm i firebase-admin, and GOOGLE_APPLICATION_CREDENTIALS pointing at a service account for this project.
// Usage: node tools/recount-started.mjs          (prints the count)
//        node tools/recount-started.mjs --write  (also sets stats/totals.started)
import {initializeApp,applicationDefault} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
initializeApp({credential:applicationDefault()});
const db=getFirestore();
const ids=new Set();
(await db.collection('starters').select().get()).forEach(d=>ids.add(d.id));
const saved=await db.collection('challenges').select('state').get();
saved.forEach(d=>{
  if(/^c-/.test(d.id))return;
  try{const s=JSON.parse(d.get('state')||'null');if(s&&s.v===1&&s.dr!==true)ids.add(d.id)}catch(e){}
});
console.log('Confirmed readers (one per anonymous id):',ids.size);
if(process.argv.includes('--write')){
  await db.doc('stats/totals').set({started:ids.size},{merge:true});
  console.log('stats/totals.started set to',ids.size);
}
