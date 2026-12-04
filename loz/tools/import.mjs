// טעינת קבצי seed/*.json ל-Firestore (רק לשבוע שעדיין אין בו משימות). רץ מ-GitHub Actions אחרי push.
import { readdirSync, readFileSync } from 'node:fs';
import { init } from './common.mjs';
const admin = init();
const db = admin.firestore();
const PC = ['#0a5cff', '#00a05a', '#e6261f', '#d97706', '#7c3aed', '#0891b2'];
const dir = new URL('../seed/', import.meta.url);
const files = readdirSync(dir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f));
const projSnap = await db.collection('loz_projects').get();
const projs = projSnap.docs.map(d => ({ id: d.id, ...d.data() }));
for (const f of files) {
  const j = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  const week = j.weekStart || f.slice(0, 10);
  const ex = await db.collection('loz_tasks').where('week', '==', week).limit(1).get();
  if (!ex.empty && !j.replace) { console.log(week, 'already loaded — skip'); continue; }
  const map = {};
  for (const p of j.projects || []) {
    let e = projs.find(x => String(x.name).trim() === String(p.name).trim());
    if (!e) { const ref = await db.collection('loz_projects').add({ name: p.name, color: PC[projs.length % PC.length], order: projs.length }); e = { id: ref.id, name: p.name }; projs.push(e); }
    map[p.id] = e.id;
  }
  const b = db.batch(); const at = Date.now();
  if (j.replace) (await db.collection('loz_tasks').where('week', '==', week).get()).docs.forEach(d => b.delete(d.ref));
  (j.tasks || []).forEach((t, i) => b.set(db.collection('loz_tasks').doc(), { week, proj: map[t.proj] || t.proj, text: t.text, days: [0, 1, 2, 3, 4, 5].map(k => !!(t.days || [])[k]), order: i, by: 'import', at }));
  (j.events || []).forEach(e => b.set(db.collection('loz_events').doc(), { kind: e.kind || 'deadline', proj: map[e.proj] || '', date: e.date || '', tag: e.tag || '📅', text: e.text, week, by: 'import', at }));
  (j.open || []).forEach(o => b.set(db.collection('loz_events').doc(), { kind: 'open', proj: map[o.proj] || '', date: '', tag: '', text: o.text, week, by: 'import', at }));
  await b.commit();
  console.log(week, 'loaded', (j.tasks || []).length, 'tasks');
}
