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
export const savePending = (v) => tx('readwrite', (s) => s.put(v, 'pdf')).catch(() => null);
export const loadPending = () => tx('readonly', (s) => s.get('pdf')).catch(() => null);
export const clearPending = () => tx('readwrite', (s) => s.delete('pdf')).catch(() => null);
