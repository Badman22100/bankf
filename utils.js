// ================================================================
// utils.js — Shared helpers: toast, modal, spinner, formatters
// ================================================================

// ---- Toast ----
const Toast = (() => {
  function show(message, type = 'info', duration = 4000) {
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span>${message}</span>`;
    document.getElementById('toast-container').appendChild(el);
    setTimeout(() => {
      el.classList.add('removing');
      el.addEventListener('animationend', () => el.remove());
    }, duration);
  }
  return {
    success: (msg, d) => show(msg, 'success', d),
    error:   (msg, d) => show(msg, 'error', d),
    info:    (msg, d) => show(msg, 'info', d),
  };
})();

// ---- Modal ----
const Modal = (() => {
  const container = () => document.getElementById('modal-container');

  function open(html, onClose) {
    const c = container();
    c.innerHTML = `<div class="modal-box">${html}</div>`;
    c.classList.add('open');
    const closeBtn = c.querySelector('.modal-close');
    if (closeBtn) closeBtn.addEventListener('click', () => close(onClose));
    c.addEventListener('click', e => { if (e.target === c) close(onClose); });
  }

  function close(cb) {
    const c = container();
    c.classList.remove('open');
    setTimeout(() => { c.innerHTML = ''; if (cb) cb(); }, 200);
  }

  return { open, close };
})();

// ---- Spinner ----
const Spinner = (() => {
  let el = null;
  function show() {
    if (el) return;
    el = document.createElement('div');
    el.className = 'spinner-overlay';
    el.innerHTML = '<div class="spinner"></div>';
    document.body.appendChild(el);
  }
  function hide() { if (el) { el.remove(); el = null; } }
  return { show, hide };
})();

// ---- Session Expiry Modal ----
const SessionExpiry = {
  show() {
    const m = document.getElementById('session-expiry-modal');
    m.classList.remove('hidden');
    m.innerHTML = `
      <div class="modal-box" style="text-align:center">
        <div style="font-size:2.5rem;margin-bottom:.5rem">🔒</div>
        <h2 style="color:var(--navy)">Session Expired</h2>
        <p>Your session has expired for your security.<br>Please sign in again.</p>
        <button class="btn btn-red btn-full" id="expiry-ok">Sign In Again</button>
      </div>`;
    document.getElementById('expiry-ok').addEventListener('click', () => {
      m.classList.add('hidden');
      Auth.Customer.logout();
      Router.navigate('/');
    });
  },
  hide() { document.getElementById('session-expiry-modal').classList.add('hidden'); },
};

// ---- Router ----
const Router = (() => {
  const routes = {};

  function register(path, handler) { routes[path] = handler; }

  function navigate(path) {
    history.pushState({ path }, '', path);
    dispatch(path);
  }

  function dispatch(path) {
    // Strip query string for route matching
    const base = path.split('?')[0];
    const handler = routes[base];
    if (handler) {
      handler();
    } else {
      // 404 fallback
      document.getElementById('app').innerHTML = `<div style="text-align:center;padding:4rem"><h1>Page not found</h1><button class="btn btn-red mt-2" onclick="Router.navigate('/')">Go Home</button></div>`;
    }
  }

  function init() {
    window.addEventListener('popstate', e => {
      dispatch(window.location.pathname);
    });
    // Handle initial page load
    dispatch(window.location.pathname === '/' ? '/' : window.location.pathname);
  }

  return { register, navigate, dispatch, init };
})();

// ---- Formatters ----
const Fmt = {
  currency(n) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);
  },
  date(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  },
  datetime(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  },
  accountLabel(type) { return type === 'checking' ? 'Checking' : 'Savings'; },
  txnType(type) {
    const m = { transfer: 'Transfer', bill_payment: 'Bill Payment', debit: 'Debit', credit: 'Credit', admin_adjustment: 'Admin Adjustment' };
    return m[type] || type;
  },
};

// ---- Shared HTML Fragments ----
const Components = {
  logo(size = '1.25rem') {
    return `<span class="bfa-logo" style="font-size:${size}" onclick="Router.navigate('/dashboard')">
      <span class="logo-icon">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path d="M2 10 Q6 2 10 10 Q14 18 18 10" stroke="#E31837" stroke-width="2.5" stroke-linecap="round" fill="none"/>
          <circle cx="18" cy="10" r="2.5" fill="#E31837"/>
        </svg>
      </span>
      <span class="logo-bank">Bank</span>
      <span class="logo-fo">fo</span>
      <span class="logo-america">America</span>
    </span>`;
  },

  topNavBar(activePage) {
    const customer = Auth.Customer.data();
    const name = customer ? `${customer.first_name} ${customer.last_name}` : '';
    const links = [
      { label: 'Bank', page: 'bank' },
      { label: 'Borrow', page: 'borrow' },
      { label: 'Invest', page: 'invest' },
      { label: 'Home', page: 'home' },
    ];
    return `
      <div class="top-utility-bar">
        <div class="util-tabs">
          <span class="util-tab active">Personal</span>
          <span class="util-tab">Small Business</span>
          <span class="util-tab">Wealth Management</span>
        </div>
        <div class="util-links">
          <a href="#">Locations</a>
          <a href="#">Contact</a>
        </div>
      </div>
      <nav class="main-navbar">
        <div class="navbar-left">
          ${this.logo()}
          <div class="navbar-nav-links" id="nav-links">
            <a class="nav-link${activePage==='dashboard'?' active':''}" onclick="Router.navigate('/dashboard');event.preventDefault()">Accounts</a>
            <a class="nav-link${activePage==='bill-pay'?' active':''}" onclick="Router.navigate('/bill-pay');event.preventDefault()">Bill Pay</a>
            <a class="nav-link${activePage==='transfers'?' active':''}" onclick="Router.navigate('/transfers');event.preventDefault()">Transfers</a>
            <a class="nav-link" href="#">Investments</a>
            <a class="nav-link${activePage==='customer-service'?' active':''}" onclick="Router.navigate('/customer-service');event.preventDefault()">Customer Service</a>
          </div>
        </div>
        <div class="navbar-right">
          <span class="user-greeting">Welcome, <strong>${name}</strong></span>
          <button class="btn btn-red btn-sm" onclick="App.customerLogout()">Sign Off</button>
          <div class="hamburger" onclick="this.nextElementSibling&&document.getElementById('nav-links').classList.toggle('open')" id="hamburger-btn">
            <span></span><span></span><span></span>
          </div>
        </div>
      </nav>`;
  },

  subNavBar(activeTab) {
    const tabs = ['Accounts Overview','Account Details','My Portfolio','Alerts','Open an Account'];
    return `<div class="sub-navbar">${tabs.map(t=>`<span class="sub-nav-tab${activeTab===t?' active':''}">${t}</span>`).join('')}</div>`;
  },

  footer() {
    return `<footer class="site-footer">
      <div>© 2024 Bank fo America Corporation. All rights reserved.</div>
      <div class="footer-links">
        <a href="#">Privacy</a>
        <a href="#">Terms of Use</a>
        <a href="#">Security</a>
        <a href="#" onclick="Router.navigate('/admin-login');event.preventDefault()" style="color:rgba(255,255,255,.6)">Accessibility</a>
      </div>
    </footer>`;
  },

  statusBadge(status) {
    const map = { completed: 'badge-green', pending: 'badge-yellow', failed: 'badge-red' };
    return `<span class="badge ${map[status]||'badge-gray'}">${status||'—'}</span>`;
  },

  spinner() { return '<div style="text-align:center;padding:2rem"><div class="spinner" style="margin:0 auto"></div></div>'; },
};

// ---- Activity Tracker (session touch) ----
function initActivityTracker() {
  ['click','keydown','mousemove','scroll','touchstart'].forEach(evt => {
    document.addEventListener(evt, () => {
      if (Auth.Customer.isLoggedIn()) Auth.Customer.touch();
    }, { passive: true });
  });

  // Check every 30 seconds
  setInterval(() => {
    if (!Auth.Customer.isLoggedIn() && Auth.Customer.get()) {
      // Session stale
      SessionExpiry.show();
    }
  }, 30000);
}
