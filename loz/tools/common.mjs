import { Firestore } from '@google-cloud/firestore';
import { GoogleAuth } from 'google-auth-library';
// Credentials: keyless Workload Identity (GOOGLE_APPLICATION_CREDENTIALS set by google-github-actions/auth),
// or optional FIREBASE_SA secret (service-account JSON) as fallback.
const PROJECT = 'status-dirot';
const sa = process.env.FIREBASE_SA ? JSON.parse(process.env.FIREBASE_SA) : null;
if (!sa && !process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.log('No credentials — skipping.'); process.exit(0); }
export const db = new Firestore({ projectId: PROJECT, ...(sa ? { credentials: sa } : {}) });
const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'], ...(sa ? { credentials: sa } : {}) });
export async function sendFcm(message) {
  const client = await auth.getClient();
  const { token } = await client.getAccessToken();
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
  if (!r.ok) { const e = new Error('fcm ' + r.status); e.status = r.status; e.body = await r.text(); throw e; }
}
// Today's date parts in Israel time
export function ilNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  const d = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
  const ws = new Date(d); ws.setUTCDate(d.getUTCDate() - dow);
  return { hour: +p.hour, dow, ws: ws.toISOString().slice(0, 10), dd: `${p.day}.${p.month}` };
}
