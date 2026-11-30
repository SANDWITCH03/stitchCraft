// Reads the prototype login from public/assets/auth.js (same browser storage keys),
// so React components can tell whether someone is logged in.
export function currentUser() {
  try {
    const raw = localStorage.getItem('sc_session') || sessionStorage.getItem('sc_session');
    if (!raw) return null;
    const { email } = JSON.parse(raw);
    const users = JSON.parse(localStorage.getItem('sc_users') || '{}');
    return users[email] ? { ...users[email], email } : null;
  } catch { return null; }
}

// Where to come back to after logging in: the home page, with the PDF waiting.
export const RETURN_TO = '/?pdf=ready#studio';
export const loginUrl = () => '/login.html?next=' + encodeURIComponent(RETURN_TO);
export const signupUrl = () => '/signup.html?next=' + encodeURIComponent(RETURN_TO);

// The finished PDF is kept in IndexedDB while the visitor logs in, so it is not lost.
const DB = 'stitchcraft', STORE = 'pending';
function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode); const req = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); res(req?.result); }; t.onerror = () => { db.close(); rej(t.error); };
  });
}
// FLAG tells the log in and sign up pages (public/assets/auth.js) that a PDF is
// waiting, so they send the visitor back to it even without a ?next= link.
// If IndexedDB is not available (some private windows), the PDF is kept in
// localStorage as a data URL instead.
const FLAG = 'sc_pdf_pending', BACKUP = 'sc_pdf_backup';
const toDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
const ls = { set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } }, get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, del: (k) => { try { localStorage.removeItem(k); } catch { /* ignore */ } } };

export async function savePending(v) {
  ls.set(FLAG, '1');
  const ok = await tx('readwrite', (s) => s.put(v, 'pdf')).then(() => true, () => false);
  if (ok) return true;
  try {
    const { blob, ...rest } = v;
    return ls.set(BACKUP, JSON.stringify({ ...rest, data: await toDataUrl(blob) }));
  } catch { return false; }
}
export async function loadPending() {
  const v = await tx('readonly', (s) => s.get('pdf')).catch(() => null);
  if (v?.blob) return v;
  try {
    const b = JSON.parse(ls.get(BACKUP) || 'null');
    if (b?.data) return { ...b, blob: await fetch(b.data).then((r) => r.blob()) };
  } catch { /* nothing saved */ }
  return null;
}
export async function clearPending() {
  ls.del(FLAG); ls.del(BACKUP);
  await tx('readwrite', (s) => s.delete('pdf')).catch(() => null);
}
export const hasPending = () => ls.get(FLAG) === '1';
