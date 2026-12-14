/* Not deployed. Monthly emails for the 2027 Reading Challenge.
   Needs the Blaze plan, firebase-admin and firebase-functions v5 or later, and the Trigger Email extension reading the collection "mailReady".
   Copy emails.js and data/tasks.json next to this file before deploying (the require lines below expect them one folder up). */
const {onSchedule} = require('firebase-functions/v2/scheduler');
const {onDocumentCreated} = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');
const E = require('../emails.js');
const TASKS = require('../data/tasks.json').tasks;

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();
const TMAP = {};
TASKS.forEach(x => { TMAP[x.id] = x; });
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function medText(n) { n = String(n).replace(/^Read\s+/, ''); return n.charAt(0).toUpperCase() + n.slice(1); }
function taskOf(st, id) { return TMAP[id] || (st.own && st.own[id] ? { name: st.own[id].name, short: st.own[id].name } : null); }
function summary(st, prevMonthPrefix) {
  const main = (st.main || []).filter(id => taskOf(st, id));
  const cells = main.map(id => {
    const x = taskOf(st, id), b = st.books && st.books[id];
    const status = b ? (b.status === 'want' ? 'open' : b.status === 'reading' ? 'reading' : 'done') : 'open';
    return { label: medText(x.name), status, title: b && b.title, cover: b && status === 'done' ? E.coverUrl(b.cover) : '', tag: x.short };
  });
  const done = cells.filter(c => c.status === 'done').length;
  const finished = main.filter(id => { const b = st.books && st.books[id]; return b && b.status !== 'want' && b.status !== 'reading' && (b.date || '').startsWith(prevMonthPrefix); }).map(id => st.books[id].title);
  return { cells, done, total: main.length, finished };
}
async function userState(uid) {
  const s = await db.doc('challenges/' + uid).get();
  if (!s.exists) return null;
  try { return JSON.parse(s.data().state); } catch (e) { return null; }
}
function hiName(email) { return ''; }

/* First of every month at 09:00 UTC. Sends: monthly progress, the nudge, the no-book notice,
   and the owner's progress to readers who joined a library challenge. "One book from a bingo line" is not built yet. */
exports.monthlyEmails = onSchedule({ schedule: '0 9 1 * *', timeZone: 'UTC' }, async () => {
  const now = new Date(), prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const prefix = prev.getUTCFullYear() + '-' + String(prev.getUTCMonth() + 1).padStart(2, '0');
  const month = MONTHS[prev.getUTCMonth()];
  const post = await E.latestPost(fetch).catch(() => null);
  const snap = await db.collection('notify').get();
  for (const d of snap.docs) {
    const n = d.data();
    if (!n.email || !n.prefs) continue;
    const st = await userState(d.id);
    if (!st) continue;
    const sm = summary(st, prefix), href = E.SITE;
    const jobs = [];
    if (n.prefs.monthly) jobs.push(E.progressEmail({ name: st.name, mine: true, month, finishedNames: sm.finished, done: sm.done, total: sm.total, cells: sm.cells, post, href }));
    else if (n.prefs.nobook && !sm.finished.length) jobs.push(E.nudgeEmail({ kind: 'nobook', name: st.name, done: sm.done, total: sm.total, cells: sm.cells, post, href }));
    else if (n.prefs.nudge) jobs.push(E.nudgeEmail({ kind: 'nudge', name: st.name, done: sm.done, total: sm.total, cells: sm.cells, post, href }));
    for (const m of jobs) await db.collection('mailReady').add({ to: n.email, message: m });
  }
  /* Owners' progress for readers who joined: one email per joined library challenge, per reader who asked for it. */
  const joined = await db.collection('notify').where('prefs.jprogress', '==', true).get();
  const lib = await db.collection('challenges').where('listed', '==', true).get();
  for (const c of lib.docs) {
    const ch = c.data(), st = await userState(ch.uid);
    if (!st) continue;
    const sm = summary(st, prefix);
    for (const r of joined.docs) {
      const n = r.data();
      if (!n.email) continue;
      const j = await db.doc('challenges/' + c.id + '/joins/' + r.id).get();
      if (!j.exists) continue;
      const m = E.progressEmail({ name: ch.owner + "'s challenge", owner: ch.owner, mine: false, month, finishedNames: sm.finished, done: sm.done, total: sm.total, cells: sm.cells, post, href: E.SITE + '#/library-challenges/' + c.id });
      await db.collection('mailReady').add({ to: n.email, message: m });
    }
  }
});

/* Join and completion jobs arrive in "mail" without an address. This adds it from the owner's private notify
   document and moves the job to "mailReady", which the Trigger Email extension watches. */
exports.addAddress = onDocumentCreated('mail/{id}', async (event) => {
  const j = event.data.data();
  const n = await db.doc('notify/' + j.ownerUid).get();
  if (!n.exists) return;
  const x = n.data(), off = j.kind === 'join' ? x.prefs && x.prefs.noJoin : x.prefs && x.prefs.noDone;
  if (!x.email || off) return;
  await db.collection('mailReady').add({ to: x.email, message: j.message });
});
