// ================================================================
// auth.js — Bank fo America Auth Layer
// Manages customer + admin sessions separately in sessionStorage
// Brute force protection via localStorage counters
// ================================================================

const Auth = (() => {
  const CUSTOMER_KEY = 'bfa_customer_session';
  const ADMIN_KEY    = 'bfa_admin_session';
  const LOCK_KEY     = 'bfa_lockout_';
  const MAX_ATTEMPTS = 3;
  const LOCK_MINUTES = 15;

  // ---- Lockout logic ----
  function getLockInfo(id) {
    try { return JSON.parse(localStorage.getItem(LOCK_KEY + id) || 'null'); }
    catch { return null; }
  }
  function setLockInfo(id, info) { localStorage.setItem(LOCK_KEY + id, JSON.stringify(info)); }
  function clearLockInfo(id) { localStorage.removeItem(LOCK_KEY + id); }

  function isLocked(id) {
    const info = getLockInfo(id);
    if (!info) return false;
    if (info.lockedUntil && Date.now() < info.lockedUntil) return true;
    if (info.lockedUntil && Date.now() >= info.lockedUntil) { clearLockInfo(id); return false; }
    return false;
  }

  function lockMinutesRemaining(id) {
    const info = getLockInfo(id);
    if (!info || !info.lockedUntil) return 0;
    const rem = Math.ceil((info.lockedUntil - Date.now()) / 60000);
    return Math.max(0, rem);
  }

  function recordFailedAttempt(id) {
    const info = getLockInfo(id) || { attempts: 0 };
    info.attempts = (info.attempts || 0) + 1;
    if (info.attempts >= MAX_ATTEMPTS) {
      info.lockedUntil = Date.now() + LOCK_MINUTES * 60 * 1000;
    }
    setLockInfo(id, info);
    return info.attempts;
  }

  // ---- Customer Session ----
  const Customer = {
    get() {
      try { return JSON.parse(sessionStorage.getItem(CUSTOMER_KEY) || 'null'); }
      catch { return null; }
    },
    set(customer) {
      const session = { customer, loginTime: Date.now(), lastActive: Date.now() };
      sessionStorage.setItem(CUSTOMER_KEY, JSON.stringify(session));
    },
    clear() { sessionStorage.removeItem(CUSTOMER_KEY); },
    touch() {
      const s = this.get();
      if (!s) return;
      s.lastActive = Date.now();
      sessionStorage.setItem(CUSTOMER_KEY, JSON.stringify(s));
    },
    isExpired() {
      const s = this.get();
      if (!s) return true;
      return Date.now() - s.lastActive > 15 * 60 * 1000; // 15 min
    },
    isLoggedIn() { return !!this.get() && !this.isExpired(); },
    data() { const s = this.get(); return s ? s.customer : null; },
    loginTime() { const s = this.get(); return s ? s.loginTime : null; },

    async login(onlineId, password) {
      const lockId = 'c_' + onlineId;
      if (isLocked(lockId)) {
        const rem = lockMinutesRemaining(lockId);
        return { ok: false, locked: true, error: `Your account has been temporarily locked for security. Please try again in ${rem} minute(s).` };
      }
      const customer = await DB.Customers.verifyCredentials(onlineId, password);
      if (!customer) {
        const attempts = recordFailedAttempt(lockId);
        const left = MAX_ATTEMPTS - attempts;
        if (left <= 0) {
          return { ok: false, locked: true, error: `Your account has been temporarily locked for security. Please try again in ${LOCK_MINUTES} minutes.` };
        }
        return { ok: false, error: "We're unable to process your request. Please check your Online ID and password." };
      }
      clearLockInfo(lockId);
      this.set(customer);
      return { ok: true, customer };
    },

    logout() { this.clear(); },
  };

  // ---- Admin Session ----
  const Admin = {
    get() {
      try { return JSON.parse(sessionStorage.getItem(ADMIN_KEY) || 'null'); }
      catch { return null; }
    },
    set(admin) { sessionStorage.setItem(ADMIN_KEY, JSON.stringify({ admin, loginTime: Date.now() })); },
    clear() { sessionStorage.removeItem(ADMIN_KEY); },
    isLoggedIn() { return !!this.get(); },
    data() { const s = this.get(); return s ? s.admin : null; },

    async login(username, password, pin) {
      const lockId = 'a_' + username;
      if (isLocked(lockId)) {
        const rem = lockMinutesRemaining(lockId);
        return { ok: false, locked: true, error: `Access denied. Contact your system administrator. (${rem} min remaining)` };
      }
      const admin = await DB.AdminUsers.verify(username, password, pin);
      if (!admin) {
        const attempts = recordFailedAttempt(lockId);
        const left = MAX_ATTEMPTS - attempts;
        if (left <= 0) {
          return { ok: false, locked: true, error: 'Access denied. Contact your system administrator.' };
        }
        return { ok: false, error: "We couldn't verify your information. Please try again." };
      }
      clearLockInfo(lockId);
      // Make sure no customer session leaks into admin context
      this.set(admin);
      return { ok: true, admin };
    },

    logout() { this.clear(); },
  };

  return { Customer, Admin };
})();
