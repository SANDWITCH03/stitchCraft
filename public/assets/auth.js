/* StitchCraft prototype auth + shared nav/footer.
   Accounts live in this browser's localStorage only. This is a stand-in until a real
   backend is added (for example Supabase or Firebase free tiers). Do not reuse real passwords. */
(function () {
  const USERS_KEY = 'sc_users';
  const SESSION_KEY = 'sc_session';
  const HOME = '/';

  function read(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function remove(key) { try { localStorage.removeItem(key); } catch (e) {} }

  async function hash(text) {
    if (window.crypto && crypto.subtle && window.isSecureContext) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return 'sha256:' + Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
    // Fallback for file:// pages: simple FNV-1a hash (prototype only).
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return 'fnv:' + (h >>> 0).toString(16);
  }

  const norm = e => String(e || '').trim().toLowerCase();
  const users = () => read(USERS_KEY, {});
  const PLANS = {
    free:    { name: 'Free',    price: '₹0' },
    learner: { name: 'Learner', price: '₹299 / month' },
    maker:   { name: 'Maker',   price: '₹699 / month' }
  };

  const Auth = {
    PLANS,
    current() {
      const s = read(SESSION_KEY, null) || (function () {
        try { const v = sessionStorage.getItem(SESSION_KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; }
      })();
      if (!s) return null;
      const u = users()[s.email];
      return u ? Object.assign({}, u, { email: s.email }) : null;
    },
    async signUp({ name, email, password, plan, level }) {
      email = norm(email);
      const all = users();
      if (all[email]) throw new Error('An account with this email already exists. Try logging in instead.');
      all[email] = {
        name: String(name).trim(), plan: PLANS[plan] ? plan : 'free', level: level || 'new',
        pw: await hash(email + ':' + password), created: new Date().toISOString(),
        trialEnds: plan && plan !== 'free' ? new Date(Date.now() + 14 * 864e5).toISOString() : null,
        lessonsDone: 0
      };
      if (!write(USERS_KEY, all)) throw new Error('Your browser is blocking storage, so the account could not be saved.');
      this._startSession(email, true);
      return this.current();
    },
    async logIn(email, password, remember) {
      email = norm(email);
      const u = users()[email];
      if (!u || u.pw !== await hash(email + ':' + password)) throw new Error('That email and password do not match an account.');
      this._startSession(email, remember);
      return this.current();
    },
    _startSession(email, remember) {
      const s = { email, at: Date.now() };
      remove(SESSION_KEY);
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
      if (remember) write(SESSION_KEY, s);
      else try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
    },
    logOut() {
      remove(SESSION_KEY);
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
    },
    exists(email) { return !!users()[norm(email)]; },
    async resetPassword(email, password) {
      email = norm(email);
      const all = users();
      if (!all[email]) throw new Error('No account uses that email.');
      all[email].pw = await hash(email + ':' + password);
      write(USERS_KEY, all);
    },
    update(fields) {
      const me = this.current(); if (!me) return null;
      const all = users();
      Object.assign(all[me.email], fields);
      write(USERS_KEY, all);
      return this.current();
    },
    deleteAccount() {
      const me = this.current(); if (!me) return;
      const all = users(); delete all[me.email]; write(USERS_KEY, all);
      this.logOut();
    },
    /* Send logged-out visitors to log in, then back here afterwards. */
    requireLogin() {
      if (this.current()) return true;
      location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search));
      return false;
    },
    nextUrl(fallback) {
      const n = new URLSearchParams(location.search).get('next');
      // only allow same-folder page names, or the home page with a simple query and anchor
      const ok = n && (/^[\w-]+\.html([?#].*)?$/.test(n) || /^\/(\?[\w=&%.-]*)?(#[\w-]*)?$/.test(n));
      if (ok) return n;
      // A PDF made on the home page is waiting to be downloaded: go back to it.
      try { if (localStorage.getItem('sc_pdf_pending') === '1') return '/?pdf=ready#studio'; } catch (e) { /* storage blocked */ }
      return fallback || 'account.html';
    }
  };
  window.Auth = Auth;

  /* ---------- shared nav + footer for inner pages ---------- */
  const LOGO = '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13" fill="#e9b872"/><path d="M7 21 L20 6" stroke="#4a0f18" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="19" cy="7.2" rx="1.2" ry="2" transform="rotate(41 19 7.2)" fill="#e9b872" stroke="#4a0f18" stroke-width="1.2"/><path d="M7 21 C 4 15, 12 13, 9 9 S 16 3 21 9" stroke="#4a0f18" stroke-width="1.3" fill="none" stroke-dasharray="2 2"/></svg>';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Auth.esc = esc;

  function ctaHtml() {
    const me = Auth.current();
    if (me) {
      const first = me.name.split(/\s+/)[0] || 'You';
      return '<a class="login" href="account.html">Hi, ' + esc(first) + '</a>' +
             '<a class="avatar" href="account.html" aria-label="My account">' + esc(first[0].toUpperCase()) + '</a>';
    }
    return '<a class="login" href="login.html">Log in</a><a class="btn btn-spool" href="signup.html">Start free</a>';
  }
  Auth.ctaHtml = ctaHtml;

  function renderChrome() {
    const nav = document.getElementById('site-nav');
    if (nav) {
      const here = location.pathname.split('/').pop();
      const link = (href, label) => '<a href="' + href + '"' + (here === href ? ' aria-current="page"' : '') + '>' + label + '</a>';
      nav.outerHTML =
        '<nav class="nav" aria-label="Main"><div class="wrap">' +
        '<a class="logo" href="' + HOME + '">' + LOGO + 'StitchCraft</a>' +
        '<div class="nav-links">' +
          link(HOME + '#studio', 'Generate PDF') + link(HOME + '#learn', 'Learn') +
          link(HOME + '#photo', 'What&apos;s in the PDF') + link(HOME + '#projects', 'Projects') +
          link(HOME + '#pricing', 'Pricing') +
        '</div><div class="nav-cta">' + ctaHtml() + '</div></div></nav>';
    }
    const foot = document.getElementById('site-footer');
    if (foot) {
      foot.outerHTML =
        '<footer><div class="wrap"><span>© 2026 StitchCraft</span><nav aria-label="Footer">' +
        '<a href="' + HOME + '">Home</a><a href="about.html">About</a><a href="contact.html">Contact</a>' +
        '<a href="terms.html">Terms &amp; privacy</a></nav></div></footer>';
    }
    // Home page nav: swap Log in / Start free for the account link when signed in.
    const homeCta = document.querySelector('[data-auth-cta]');
    if (homeCta) homeCta.innerHTML = ctaHtml();
  }
  // Keep ?next= when moving between the log in and sign up pages.
  function carryNext() {
    const n = new URLSearchParams(location.search).get('next');
    if (!n) return;
    document.querySelectorAll('a[href^="login.html"], a[href^="signup.html"], a[href^="/login.html"], a[href^="/signup.html"]').forEach((a) => {
      const u = new URL(a.getAttribute('href'), location.href);
      if (!u.searchParams.get('next')) { u.searchParams.set('next', n); a.setAttribute('href', u.pathname.split('/').pop() + u.search); }
    });
  }
  function boot() { renderChrome(); carryNext(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ---------- small form helpers ---------- */
  Auth.fieldError = function (input, msg) {
    const f = input.closest('.field'); if (!f) return;
    let e = f.querySelector('.err');
    if (!msg) { f.classList.remove('bad'); input.removeAttribute('aria-invalid'); if (e) e.remove(); return; }
    f.classList.add('bad'); input.setAttribute('aria-invalid', 'true');
    if (!e) { e = document.createElement('p'); e.className = 'err'; e.id = input.id + '-err'; f.appendChild(e); input.setAttribute('aria-describedby', e.id); }
    e.textContent = msg;
  };
  Auth.wirePasswordToggles = function () {
    document.querySelectorAll('.pw button').forEach(b => b.addEventListener('click', () => {
      const i = b.parentElement.querySelector('input');
      const show = i.type === 'password';
      i.type = show ? 'text' : 'password';
      b.textContent = show ? 'Hide' : 'Show';
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    }));
  };
  Auth.validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim());
})();
