import admin from 'firebase-admin';
export function init() {
  // Keyless: GitHub OIDC → Workload Identity Federation (google-github-actions/auth sets ADC). FIREBASE_SA secret still supported as fallback.
  const sa = process.env.FIREBASE_SA;
  if (sa) admin.initializeApp({ credential: admin.credential.cert(JSON.parse(sa)) });
  else {
    const tok = process.env.GCP_TOKEN;
    if (!tok) { console.log('No credentials (GCP_TOKEN / FIREBASE_SA) — skipping.'); process.exit(0); }
    admin.initializeApp({ projectId: 'status-dirot', credential: { getAccessToken: async () => ({ access_token: tok, expires_in: 3000 }) } });
  }
  return admin;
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
