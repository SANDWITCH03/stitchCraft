'use client';

// The log in / account corner of the home page nav. The login lives in browser
// storage (public/assets/auth.js), so it is read on the client after loading.
import { useEffect, useState } from 'react';
import { currentUser } from '@/lib/authClient';

export default function NavCta() {
  const [me, setMe] = useState(null);
  useEffect(() => {
    const read = () => setMe(currentUser());
    read();
    window.addEventListener('storage', read);
    window.addEventListener('pageshow', read);
    return () => { window.removeEventListener('storage', read); window.removeEventListener('pageshow', read); };
  }, []);
  if (me) {
    const first = (me.name || '').split(/\s+/)[0] || 'You';
    return (
      <div className="nav-cta">
        <a className="login" href="/account.html">Hi, {first}</a>
        <a className="avatar" href="/account.html" aria-label="My account">{first[0].toUpperCase()}</a>
      </div>
    );
  }
  return (
    <div className="nav-cta">
      <a className="login" href="/login.html">Log in</a>
      <a className="btn btn-spool" href="/signup.html">Start free</a>
    </div>
  );
}
