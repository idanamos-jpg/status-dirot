// התראת בוקר: משימות היום לכל משתמש שהפעיל התראות. רץ מ-GitHub Actions.
import { init, ilNow } from './common.mjs';
const APP_URL = 'https://idanamos-jpg.github.io/status-dirot/loz/#today';
const ADMINS = ['idanamos@gmail.com'];
const DN = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי'];
const now = ilNow();
if (process.env.FORCE !== '1' && (now.hour !== 6 || now.dow === 6)) { console.log('Not 06:00 on a work day in Israel — skip', now); process.exit(0); }
if (now.dow === 6) { console.log('Saturday'); process.exit(0); }
const admin = init();
const db = admin.firestore();
const [tasksS, projS, memS, tokS, evS] = await Promise.all([
  db.collection('loz_tasks').where('week', '==', now.ws).get(),
  db.collection('loz_projects').get(), db.collection('loz_members').get(), db.collection('loz_tokens').get(), db.collection('loz_events').get()]);
const projs = Object.fromEntries(projS.docs.map(d => [d.id, d.data().name]));
const tasks = tasksS.docs.map(d => d.data()).filter(t => (t.days || [])[now.dow]);
const members = Object.fromEntries(memS.docs.map(d => [d.id, d.data()]));
const isoToday = (() => { const d = new Date(now.ws + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + now.dow); return d.toISOString().slice(0, 10); })();
const evToday = evS.docs.map(d => d.data()).filter(e => e.date === isoToday && e.kind !== 'open');
let sent = 0, bad = 0;
for (const doc of tokS.docs) {
  const { email, token } = doc.data();
  const m = members[email] || (ADMINS.includes(email) ? { role: 'admin', projects: [] } : null);
  if (!m || !token) continue;
  const mine = m.role === 'pm' && (m.projects || []).length ? m.projects : Object.keys(projs);
  const my = tasks.filter(t => mine.includes(t.proj));
  const myEv = evToday.filter(e => !e.proj || mine.includes(e.proj));
  if (!my.length && !myEv.length) continue;
  const by = {}; my.forEach(t => { by[t.proj] = (by[t.proj] || 0) + 1; });
  const parts = Object.entries(by).map(([p, n]) => `${projs[p] || ''}: ${n}`);
  let body = parts.join(' · ');
  if (myEv.length) body += (body ? '\n' : '') + myEv.map(e => `${e.tag || '📅'} ${e.text}`).join('\n');
  const first = my.slice(0, 2).map(t => '• ' + String(t.text).slice(0, 60)).join('\n');
  if (first) body += '\n' + first + (my.length > 2 ? `\n…ועוד ${my.length - 2}` : '');
  try {
    await admin.messaging().send({ token, webpush: {
      notification: { title: `לו"ז יום ${DN[now.dow]} ${now.dd} — ${my.length} משימות`, body, icon: 'https://idanamos-jpg.github.io/status-dirot/loz/icon-192.png', dir: 'rtl', lang: 'he', tag: 'loz-daily' },
      fcmOptions: { link: APP_URL } } });
    sent++;
  } catch (e) {
    console.log('send failed', email, e.code);
    if (['messaging/registration-token-not-registered', 'messaging/invalid-argument', 'messaging/invalid-registration-token'].includes(e.code)) { await doc.ref.delete(); bad++; }
  }
}
console.log(`week ${now.ws} day ${now.dow}: ${tasks.length} tasks, sent ${sent}, removed ${bad} stale tokens`);
