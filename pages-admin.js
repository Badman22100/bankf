// ================================================================
// pages-admin.js — Admin Login + Admin Dashboard (4 sections)
// ================================================================

// ================================================================
// PAGE: Admin Login  (route: /admin-login)
// ================================================================
function renderAdminLoginPage() {
  // If a customer is logged in, log them out first
  if (Auth.Customer.isLoggedIn()) Auth.Customer.logout();

  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="admin-login-page">
      <div class="admin-login-card">
        <div class="admin-login-logo">
          <span style="font-family:'Playfair Display',serif;font-size:1.3rem;color:var(--navy);font-weight:700;display:flex;align-items:center;gap:8px">
            <svg width="22" height="22" viewBox="0 0 20 20" fill="none">
              <path d="M2 10 Q6 2 10 10 Q14 18 18 10" stroke="#E31837" stroke-width="2.5" stroke-linecap="round"/>
              <circle cx="18" cy="10" r="2.5" fill="#E31837"/>
            </svg>
            Bank <span style="color:#E31837;font-style:italic">fo</span> America
          </span>
        </div>
        <h1>Staff Portal</h1>
        <p class="subtitle">Authorized personnel only.<br>All access is monitored and logged.</p>

        <div id="admin-login-error" class="error-banner hidden"></div>

        <div class="form-group">
          <label class="form-label">Staff Username</label>
          <input type="text" class="form-input" id="al-username" placeholder="Enter username" autocomplete="off"/>
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input type="password" class="form-input" id="al-password" placeholder="Enter password"/>
        </div>
        <div class="form-group">
          <label class="form-label">4-Digit Access PIN</label>
          <input type="password" class="form-input" id="al-pin" placeholder="••••" maxlength="4" inputmode="numeric"/>
        </div>
        <button class="btn btn-red btn-full" id="btn-admin-login" style="margin-top:.5rem">Access Portal</button>

        <div style="text-align:center;margin-top:1.25rem">
          <a href="#" onclick="Router.navigate('/');event.preventDefault()" style="font-size:.8rem;color:var(--muted-text)">← Return to Online Banking</a>
        </div>
      </div>
    </div>`;

  async function doAdminLogin() {
    const username = document.getElementById('al-username').value.trim();
    const password = document.getElementById('al-password').value;
    const pin      = document.getElementById('al-pin').value.trim();
    const errEl    = document.getElementById('admin-login-error');
    errEl.classList.add('hidden');

    if (!username || !password || !pin) { errEl.textContent = 'Please fill in all fields.'; errEl.classList.remove('hidden'); return; }
    if (!/^\d{4}$/.test(pin)) { errEl.textContent = 'PIN must be exactly 4 digits.'; errEl.classList.remove('hidden'); return; }

    const btn = document.getElementById('btn-admin-login');
    btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Verifying...';

    const result = await Auth.Admin.login(username, password, pin);
    btn.disabled = false; btn.textContent = 'Access Portal';

    if (result.ok) {
      Router.navigate('/admin');
    } else {
      errEl.textContent = result.error;
      errEl.classList.remove('hidden');
    }
  }

  document.getElementById('btn-admin-login').addEventListener('click', doAdminLogin);
  ['al-username','al-password','al-pin'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => { if (e.key === 'Enter') doAdminLogin(); });
  });
}

// ================================================================
// PAGE: Admin Dashboard  (route: /admin)
// ================================================================
let adminSection = 'all-customers'; // Current active section

function renderAdminDashboard(section) {
  adminSection = section || adminSection;
  const admin  = Auth.Admin.data();
  const app    = document.getElementById('app');

  const sidebarItems = [
    { id: 'all-customers',   icon: '👥', label: 'All Customers'   },
    { id: 'create-customer', icon: '➕', label: 'Create Customer'  },
    { id: 'edit-balances',   icon: '💰', label: 'Edit Balances'    },
    { id: 'transaction-log', icon: '📋', label: 'Transaction Log'  },
    { id: 'settings',        icon: '⚙️',  label: 'Settings'         },
  ];

  app.innerHTML = `
    <div class="page-wrapper" style="min-height:100vh">
      <header class="admin-header">
        <h1>Bank fo America — Staff Dashboard</h1>
        <div class="admin-header-right">
          <span>👤 ${admin ? admin.username : ''}</span>
          <button class="btn btn-red btn-sm" onclick="App.adminLogout()">Sign Out</button>
        </div>
      </header>
      <div class="admin-layout">
        <nav class="admin-sidebar">
          ${sidebarItems.map(s=>`
            <div class="admin-sidebar-item ${adminSection===s.id?'active':''}" onclick="renderAdminDashboard('${s.id}')">
              <span class="icon">${s.icon}</span>
              <span>${s.label}</span>
            </div>`).join('')}
        </nav>
        <main class="admin-main" id="admin-section-content">
          ${Components.spinner()}
        </main>
      </div>
    </div>`;

  // Render the active section
  setTimeout(() => {
    const content = document.getElementById('admin-section-content');
    if (!content) return;
    if (adminSection === 'all-customers')   renderAdminAllCustomers(content);
    else if (adminSection === 'create-customer') renderAdminCreateCustomer(content);
    else if (adminSection === 'edit-balances')   renderAdminEditBalances(content);
    else if (adminSection === 'transaction-log') renderAdminTransactionLog(content);
    else if (adminSection === 'settings')        renderAdminSettings(content);
  }, 60);
}

// ---- Section A: All Customers ----
function renderAdminAllCustomers(container) {
  let customers = DB.Customers.all();
  let query = '';

  function render(list) {
    container.innerHTML = `
      <div class="admin-section-header">
        <h2>All Customers</h2>
        <div class="search-wrap">
          <span class="search-icon">🔍</span>
          <input type="text" id="cust-search" placeholder="Search name or Online ID…" value="${query}" oninput="adminSearchCustomers(this.value)"/>
        </div>
      </div>
      <!-- Stats -->
      <div class="admin-stats">
        <div class="stat-card"><div class="stat-icon">👥</div><div class="stat-label">Total Customers</div><div class="stat-value">${customers.length}</div></div>
        <div class="stat-card"><div class="stat-icon">💳</div><div class="stat-label">Personal</div><div class="stat-value">${customers.filter(c=>c.account_type==='personal').length}</div></div>
        <div class="stat-card"><div class="stat-icon">🤝</div><div class="stat-label">Joint</div><div class="stat-value">${customers.filter(c=>c.account_type==='joint').length}</div></div>
        <div class="stat-card"><div class="stat-icon">💰</div><div class="stat-label">Total Deposits</div><div class="stat-value" style="font-size:1.2rem">${Fmt.currency(customers.reduce((s,c)=>s+c.checking_balance+c.savings_balance,0))}</div></div>
      </div>
      <div class="table-wrap">
        ${list.length === 0 ? '<div class="empty-state">No customers found.</div>' : `
        <table class="data-table">
          <thead><tr><th>Type</th><th>Name(s)</th><th>Online ID</th><th>Checking</th><th>Savings</th><th>Member Since</th><th>Actions</th></tr></thead>
          <tbody>${list.map(c=>`
            <tr>
              <td>${c.account_type==='joint'?'<span class="badge badge-purple">Joint</span>':'<span class="badge badge-blue">Personal</span>'}</td>
              <td>${c.first_name} ${c.last_name}${c.second_holder_name?' &amp; '+c.second_holder_name:''}</td>
              <td><code>${c.online_id}</code></td>
              <td>${Fmt.currency(c.checking_balance)}</td>
              <td>${Fmt.currency(c.savings_balance)}</td>
              <td>${Fmt.date(c.created_at)}</td>
              <td>
                <div class="action-btns">
                  <button class="btn btn-ghost btn-sm" onclick="adminEditCustomer(${c.id})">Edit</button>
                  <button class="btn btn-outline btn-sm" onclick="adminQuickEditBalance(${c.id})">Edit Balance</button>
                  <button class="btn btn-danger btn-sm" onclick="adminDeleteCustomer(${c.id})">Delete</button>
                </div>
              </td>
            </tr>`).join('')}
          </tbody>
        </table>`}
      </div>`;
  }

  window.adminSearchCustomers = function(val) {
    query = val.toLowerCase();
    const filtered = customers.filter(c =>
      (c.first_name+' '+c.last_name).toLowerCase().includes(query) ||
      (c.online_id||'').toLowerCase().includes(query) ||
      (c.email||'').toLowerCase().includes(query)
    );
    render(filtered);
  };

  window.adminDeleteCustomer = function(id) {
    const c = DB.Customers.findById(id);
    if (!c) return;
    Modal.open(`
      <div class="modal-header"><h2>Delete Customer</h2><button class="modal-close">✕</button></div>
      <p>Are you sure you want to permanently delete <strong>${c.first_name} ${c.last_name}</strong> (${c.online_id})? This cannot be undone.</p>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="Modal.close()">Cancel</button>
        <button class="btn btn-danger" id="confirm-delete">Delete</button>
      </div>`);
    document.getElementById('confirm-delete').addEventListener('click', () => {
      DB.Customers.delete(id);
      customers = DB.Customers.all();
      Modal.close(() => { render(customers); Toast.success('Customer deleted.'); });
    });
  };

  window.adminEditCustomer = function(id) {
    const c = DB.Customers.findById(id);
    if (!c) return;
    Modal.open(`
      <div class="modal-header"><h2>Edit Customer</h2><button class="modal-close">✕</button></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">First Name</label><input class="form-input" id="ec-fn" value="${c.first_name}"/></div>
        <div class="form-group"><label class="form-label">Last Name</label><input class="form-input" id="ec-ln" value="${c.last_name}"/></div>
      </div>
      <div class="form-group"><label class="form-label">Email</label><input class="form-input" id="ec-em" value="${c.email}"/></div>
      <div class="form-group"><label class="form-label">Phone</label><input class="form-input" id="ec-ph" value="${c.phone||''}"/></div>
      ${c.account_type==='joint'?`<div class="form-group"><label class="form-label">Second Holder Name</label><input class="form-input" id="ec-sh" value="${c.second_holder_name||''}"/></div>`:''}
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="Modal.close()">Cancel</button>
        <button class="btn btn-red" id="save-edit">Save Changes</button>
      </div>`);
    document.getElementById('save-edit').addEventListener('click', () => {
      DB.Customers.update(id, {
        first_name: document.getElementById('ec-fn').value,
        last_name:  document.getElementById('ec-ln').value,
        email:      document.getElementById('ec-em').value,
        phone:      document.getElementById('ec-ph').value,
        ...(c.account_type==='joint'?{second_holder_name: document.getElementById('ec-sh').value}:{})
      });
      customers = DB.Customers.all();
      Modal.close(() => { render(customers); Toast.success('Customer updated successfully.'); });
    });
  };

  window.adminQuickEditBalance = function(id) {
    adminSection = 'edit-balances';
    renderAdminDashboard('edit-balances');
    // Small delay to let section render then pre-select customer
    setTimeout(() => {
      const sel = document.getElementById('eb-customer-select');
      if (sel) { sel.value = id; sel.dispatchEvent(new Event('change')); }
    }, 200);
  };

  render(customers);
}

// ---- Section B: Create Customer ----
function renderAdminCreateCustomer(container) {
  container.innerHTML = `
    <div class="admin-section-header"><h2>Create Customer</h2></div>
    <div class="card" style="max-width:680px">
      <div id="create-banner"></div>
      <div class="form-group">
        <label class="form-label">Account Type</label>
        <div class="radio-group">
          <label><input type="radio" name="cc-type" value="personal" checked onchange="toggleJointField(this.value)"> Personal Account</label>
          <label><input type="radio" name="cc-type" value="joint" onchange="toggleJointField(this.value)"> Joint Account</label>
        </div>
      </div>
      <div id="joint-field" class="hidden form-group">
        <label class="form-label">Second Holder Full Name</label>
        <input type="text" class="form-input" id="cc-second-holder" placeholder="Full name of second account holder"/>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">First Name</label><input type="text" class="form-input" id="cc-fn" placeholder="First Name"/></div>
        <div class="form-group"><label class="form-label">Last Name</label><input type="text" class="form-input" id="cc-ln" placeholder="Last Name"/></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Email</label><input type="email" class="form-input" id="cc-em" placeholder="email@example.com"/></div>
        <div class="form-group"><label class="form-label">Phone</label><input type="text" class="form-input" id="cc-ph" placeholder="555-000-0000"/></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Starting Checking Balance ($)</label><input type="number" class="form-input" id="cc-chk" placeholder="0.00" min="0" step="0.01" value="0"/></div>
        <div class="form-group"><label class="form-label">Starting Savings Balance ($)</label><input type="number" class="form-input" id="cc-sav" placeholder="0.00" min="0" step="0.01" value="0"/></div>
      </div>
      <button class="btn btn-red" id="btn-create-customer">Generate Credentials &amp; Create Account</button>
    </div>`;

  window.toggleJointField = function(val) {
    const jf = document.getElementById('joint-field');
    if (val === 'joint') jf.classList.remove('hidden'); else jf.classList.add('hidden');
  };

  document.getElementById('btn-create-customer').addEventListener('click', async () => {
    const fn   = document.getElementById('cc-fn').value.trim();
    const ln   = document.getElementById('cc-ln').value.trim();
    const em   = document.getElementById('cc-em').value.trim();
    const ph   = document.getElementById('cc-ph').value.trim();
    const chk  = parseFloat(document.getElementById('cc-chk').value) || 0;
    const sav  = parseFloat(document.getElementById('cc-sav').value) || 0;
    const type = document.querySelector('input[name="cc-type"]:checked').value;
    const sh   = type==='joint' ? document.getElementById('cc-second-holder').value.trim() : '';
    const banner = document.getElementById('create-banner');

    if (!fn || !ln) { banner.innerHTML = '<div class="error-banner">First and last name are required.</div>'; return; }
    if (!em || !/\S+@\S+\.\S+/.test(em)) { banner.innerHTML = '<div class="error-banner">Please enter a valid email address.</div>'; return; }
    if (DB.Customers.findByEmail(em)) { banner.innerHTML = '<div class="error-banner">A customer with this email already exists.</div>'; return; }

    const btn = document.getElementById('btn-create-customer');
    btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Creating...';

    const { record, tempPassword } = await DB.Customers.create({ account_type: type, first_name: fn, last_name: ln, second_holder_name: sh, email: em, phone: ph, checking_balance: chk, savings_balance: sav });
    btn.disabled = false; btn.textContent = 'Generate Credentials & Create Account';
    banner.innerHTML = '';

    Modal.open(`
      <div class="modal-header">
        <h2 style="color:var(--success)">✅ Account Created Successfully</h2>
        <button class="modal-close">✕</button>
      </div>
      <p style="margin-bottom:.75rem;font-size:.88rem;color:var(--muted-text)">Share these credentials securely with the customer. The temporary password should be changed on first login.</p>
      <div class="cred-box">
        <div class="cred-row"><span class="cred-key">Account Type</span><span class="cred-val">${record.account_type}</span></div>
        <div class="cred-row"><span class="cred-key">Full Name</span><span class="cred-val">${record.first_name} ${record.last_name}</span></div>
        <div class="cred-row"><span class="cred-key">Online ID</span><span class="cred-val">${record.online_id}</span></div>
        <div class="cred-row"><span class="cred-key">Temp Password</span><span class="cred-val">${tempPassword}</span></div>
        <div class="cred-row"><span class="cred-key">Checking Acct #</span><span class="cred-val">...${record.checking_account_number}</span></div>
        <div class="cred-row"><span class="cred-key">Savings Acct #</span><span class="cred-val">...${record.savings_account_number}</span></div>
      </div>
      <div class="modal-footer"><button class="btn btn-red" onclick="Modal.close()">Done</button></div>`);
  });
}

// ---- Section C: Edit Balances ----
function renderAdminEditBalances(container) {
  const customers = DB.Customers.all();

  container.innerHTML = `
    <div class="admin-section-header"><h2>Edit Balances</h2></div>
    <div class="card" style="max-width:560px">
      <div id="eb-banner"></div>
      <div class="form-group">
        <label class="form-label">Select Customer</label>
        <select class="form-select" id="eb-customer-select">
          <option value="">-- Select a customer --</option>
          ${customers.map(c=>`<option value="${c.id}">${c.first_name} ${c.last_name} (${c.online_id})</option>`).join('')}
        </select>
      </div>

      <div id="eb-balance-fields" class="hidden">
        <div class="info-banner" id="eb-current-info"></div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">New Checking Balance ($)</label>
            <input type="number" class="form-input" id="eb-checking" placeholder="0.00" min="0" step="0.01"/>
          </div>
          <div class="form-group">
            <label class="form-label">New Savings Balance ($)</label>
            <input type="number" class="form-input" id="eb-savings" placeholder="0.00" min="0" step="0.01"/>
          </div>
        </div>
        <button class="btn btn-red" id="btn-update-balances">Update Balances</button>
      </div>
    </div>`;

  document.getElementById('eb-customer-select').addEventListener('change', function() {
    const id  = parseInt(this.value);
    const fields = document.getElementById('eb-balance-fields');
    if (!id) { fields.classList.add('hidden'); return; }
    const c = DB.Customers.findById(id);
    if (!c) return;
    document.getElementById('eb-current-info').textContent = `Current — Checking: ${Fmt.currency(c.checking_balance)} | Savings: ${Fmt.currency(c.savings_balance)}`;
    document.getElementById('eb-checking').value = c.checking_balance.toFixed(2);
    document.getElementById('eb-savings').value  = c.savings_balance.toFixed(2);
    fields.classList.remove('hidden');
  });

  document.getElementById('btn-update-balances').addEventListener('click', () => {
    const id       = parseInt(document.getElementById('eb-customer-select').value);
    const checking = parseFloat(document.getElementById('eb-checking').value);
    const savings  = parseFloat(document.getElementById('eb-savings').value);
    const banner   = document.getElementById('eb-banner');
    if (!id) { banner.innerHTML = '<div class="error-banner">Please select a customer.</div>'; return; }
    if (isNaN(checking) || checking < 0 || isNaN(savings) || savings < 0) { banner.innerHTML = '<div class="error-banner">Balances cannot be negative.</div>'; return; }

    const c = DB.Customers.findById(id);
    DB.Customers.update(id, { checking_balance: parseFloat(checking.toFixed(2)), savings_balance: parseFloat(savings.toFixed(2)) });
    // Log admin adjustment
    DB.Transactions.create({ customer_id: id, type: 'admin_adjustment', from_account: 'admin', to_account: 'both', amount: 0, memo: `Admin updated balances: CHK=${Fmt.currency(checking)}, SAV=${Fmt.currency(savings)}`, status: 'completed' });

    banner.innerHTML = `<div class="success-banner">Balances updated successfully for ${c.first_name} ${c.last_name}.</div>`;
    document.getElementById('eb-current-info').textContent = `Current — Checking: ${Fmt.currency(checking)} | Savings: ${Fmt.currency(savings)}`;
    Toast.success(`Balances updated for ${c.first_name} ${c.last_name}.`);
  });
}

// ---- Section D: Transaction Log ----
function renderAdminTransactionLog(container) {
  const allTxns     = DB.Transactions.all().sort((a,b)=>new Date(b.date)-new Date(a.date));
  const allCustomers= DB.Customers.all();
  const custMap     = {};
  allCustomers.forEach(c => { custMap[c.id] = c.first_name + ' ' + c.last_name; });

  let filterCust = '', filterType = '', filterFrom = '', filterTo = '';

  function filtered() {
    return allTxns.filter(t => {
      const name = (custMap[t.customer_id]||'').toLowerCase();
      if (filterCust && !name.includes(filterCust.toLowerCase())) return false;
      if (filterType && t.type !== filterType) return false;
      if (filterFrom && new Date(t.date) < new Date(filterFrom)) return false;
      if (filterTo   && new Date(t.date) > new Date(filterTo + 'T23:59:59')) return false;
      return true;
    });
  }

  function render() {
    const rows = filtered();
    container.innerHTML = `
      <div class="admin-section-header">
        <h2>Transaction Log</h2>
        <button class="btn btn-outline btn-sm" id="btn-csv-export">⬇ Download CSV</button>
      </div>
      <div class="card" style="margin-bottom:1rem">
        <div class="filters-row">
          <div class="form-group"><label class="form-label">Customer</label><input type="text" class="form-input" placeholder="Filter by name" id="tf-cust" value="${filterCust}" oninput="adminTxnFilter()"/></div>
          <div class="form-group"><label class="form-label">Type</label>
            <select class="form-select" id="tf-type" onchange="adminTxnFilter()">
              <option value="">All Types</option>
              <option value="transfer" ${filterType==='transfer'?'selected':''}>Transfer</option>
              <option value="bill_payment" ${filterType==='bill_payment'?'selected':''}>Bill Payment</option>
              <option value="debit" ${filterType==='debit'?'selected':''}>Debit</option>
              <option value="credit" ${filterType==='credit'?'selected':''}>Credit</option>
              <option value="admin_adjustment" ${filterType==='admin_adjustment'?'selected':''}>Admin Adjustment</option>
            </select>
          </div>
          <div class="form-group"><label class="form-label">From Date</label><input type="date" class="form-input" id="tf-from" value="${filterFrom}" onchange="adminTxnFilter()"/></div>
          <div class="form-group"><label class="form-label">To Date</label><input type="date" class="form-input" id="tf-to" value="${filterTo}" onchange="adminTxnFilter()"/></div>
        </div>
        <div style="font-size:.82rem;color:var(--muted-text)">${rows.length} transaction(s) shown</div>
      </div>
      <div class="table-wrap">
        ${rows.length===0?'<div class="empty-state">No transactions match your filters.</div>':`
        <table class="data-table">
          <thead><tr><th>Date</th><th>Customer</th><th>Type</th><th>From</th><th>To</th><th>Amount</th><th>Memo</th><th>Status</th></tr></thead>
          <tbody>${rows.map(t=>`
            <tr>
              <td style="white-space:nowrap">${Fmt.datetime(t.date)}</td>
              <td>${custMap[t.customer_id]||'—'}</td>
              <td><span class="badge badge-blue">${Fmt.txnType(t.type)}</span></td>
              <td>${t.from_account||'—'}</td>
              <td>${t.to_account||'—'}</td>
              <td class="amount">${Fmt.currency(t.amount)}</td>
              <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.memo||'—'}</td>
              <td>${Components.statusBadge(t.status)}</td>
            </tr>`).join('')}
          </tbody>
        </table>`}
      </div>`;

    document.getElementById('btn-csv-export').addEventListener('click', () => exportCSV(rows));
  }

  window.adminTxnFilter = function() {
    filterCust = document.getElementById('tf-cust').value;
    filterType = document.getElementById('tf-type').value;
    filterFrom = document.getElementById('tf-from').value;
    filterTo   = document.getElementById('tf-to').value;
    render();
  };

  function exportCSV(rows) {
    const hdr = ['Date','Customer','Type','From','To','Amount','Memo','Status'];
    const csv = [hdr, ...rows.map(t=>[
      Fmt.datetime(t.date), custMap[t.customer_id]||'', Fmt.txnType(t.type),
      t.from_account||'', t.to_account||'', t.amount.toFixed(2), t.memo||'', t.status
    ])].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `bfa-transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
    Toast.success('CSV downloaded.');
  }

  render();
}

// ---- Section E: Settings ----
function renderAdminSettings(container) {
  const admin = Auth.Admin.data();
  container.innerHTML = `
    <div class="admin-section-header"><h2>Settings</h2></div>
    <div class="card" style="max-width:480px">
      <div class="section-title">Staff Account</div>
      <dl class="contact-info">
        <dt>Username</dt><dd><code>${admin ? admin.username : '—'}</code></dd>
        <dt>Role</dt><dd>System Administrator</dd>
        <dt>Last Login</dt><dd>${Fmt.datetime(new Date())}</dd>
      </dl>
      <hr class="divider"/>
      <div class="section-title">Database</div>
      <p style="font-size:.88rem;color:var(--muted-text);margin-bottom:1rem">Manage the demo database stored in localStorage.</p>
      <div style="display:flex;gap:.75rem;flex-wrap:wrap">
        <button class="btn btn-outline btn-sm" onclick="adminResetDb()">🔄 Reset to Demo Data</button>
        <button class="btn btn-danger btn-sm" onclick="adminClearDb()">🗑 Clear All Data</button>
      </div>
    </div>`;

  window.adminResetDb = function() {
    if (!confirm('Reset all data to demo defaults? This cannot be undone.')) return;
    localStorage.removeItem('bfa_seeded');
    ['customers','transactions','bill_payees','admin_users'].forEach(t => localStorage.removeItem('bfa_'+t));
    DB.seed().then(() => { Toast.success('Database reset to demo data.'); renderAdminDashboard('settings'); });
  };
  window.adminClearDb = function() {
    if (!confirm('Clear ALL data? Admin account will also be removed.')) return;
    ['customers','transactions','bill_payees','admin_users','bfa_seeded'].forEach(k => localStorage.removeItem('bfa_'+k));
    Toast.info('All data cleared. Please refresh and re-seed.');
  };
}
