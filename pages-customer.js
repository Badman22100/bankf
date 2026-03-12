// ================================================================
// pages-customer.js — Customer-facing pages
// Pages: Login, Dashboard, Transfers, Bill Pay, Customer Service
// ================================================================

// ================================================================
// PAGE: Customer Login  (route: /)
// ================================================================
function renderLoginPage() {
  const app = document.getElementById('app');
  let showPassword = false;

  app.innerHTML = `
    <div class="login-page">
      <div class="login-hero">
        <svg class="topo-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <g stroke="white" stroke-width="1" fill="none" opacity="0.5">
            <ellipse cx="720" cy="450" rx="680" ry="380"/>
            <ellipse cx="720" cy="450" rx="580" ry="310"/>
            <ellipse cx="720" cy="450" rx="470" ry="240"/>
            <ellipse cx="720" cy="450" rx="360" ry="170"/>
            <ellipse cx="720" cy="450" rx="250" ry="100"/>
            <ellipse cx="300" cy="200" rx="320" ry="180"/>
            <ellipse cx="300" cy="200" rx="240" ry="130"/>
            <ellipse cx="1100" cy="700" rx="400" ry="220"/>
            <ellipse cx="1100" cy="700" rx="300" ry="150"/>
          </g>
        </svg>
        <div class="login-box-wrapper">
          <div class="login-hero-tagline">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:.75rem">
              <svg width="28" height="28" viewBox="0 0 20 20" fill="none">
                <path d="M2 10 Q6 2 10 10 Q14 18 18 10" stroke="#E31837" stroke-width="2.5" stroke-linecap="round"/>
                <circle cx="18" cy="10" r="2.5" fill="#E31837"/>
              </svg>
              <span style="font-family:'Playfair Display',serif;font-size:1.5rem;color:#fff;font-weight:700">
                <span style="color:#fff">Bank</span>
                <span style="color:#E31837;font-style:italic"> fo </span>
                <span style="color:#fff">America</span>
              </span>
            </div>
            <h1>Online Banking</h1>
            <p>Secure access to your accounts, anytime, anywhere.</p>
          </div>

          <div class="login-box">
            <div class="login-box-inner">
              <div id="login-error" class="login-error-msg hidden"></div>

              <div id="login-id-phase">
                <div class="login-id-row">
                  <input type="text" id="login-online-id" placeholder="Enter Your Online ID" autocomplete="username" maxlength="50"/>
                  <button class="btn-signin" id="btn-goto-password">
                    🔒 Sign In
                  </button>
                </div>
                <div class="login-controls">
                  <label class="checkbox-row"><input type="checkbox" id="save-id"> Save this Online ID</label>
                  <a class="login-enroll" href="#">Enroll</a>
                </div>
                <div class="login-select-wrap">
                  <select><option>Select account location</option><option>United States</option><option>International</option></select>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <a class="login-help" href="#">Help/options</a>
                  <span style="font-size:.75rem;color:var(--muted-text)">Personal &bull; Small Biz &bull; Wealth</span>
                </div>
              </div>

              <div id="login-password-phase" class="hidden">
                <div style="font-size:.82rem;color:var(--muted-text);margin-bottom:.5rem">Online ID: <strong id="display-online-id"></strong></div>
                <div class="login-password-row">
                  <input type="password" id="login-password" placeholder="Enter your Password" autocomplete="current-password"/>
                </div>
                <button class="btn btn-red btn-full mt-1" id="btn-submit-login">Sign In</button>
                <div style="margin-top:.65rem;display:flex;justify-content:space-between">
                  <a href="#" style="font-size:.8rem;color:var(--primary-red)" id="btn-back-to-id">← Different ID</a>
                  <a href="#" style="font-size:.8rem;color:var(--primary-red)">Forgot password?</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      ${Components.footer()}
    </div>`;

  // Restore saved ID
  const savedId = localStorage.getItem('bfa_saved_id');
  if (savedId) { document.getElementById('login-online-id').value = savedId; document.getElementById('save-id').checked = true; }

  // Phase 1: Enter Online ID → show password field
  document.getElementById('btn-goto-password').addEventListener('click', showPasswordPhase);
  document.getElementById('login-online-id').addEventListener('keydown', e => { if (e.key === 'Enter') showPasswordPhase(); });

  function showPasswordPhase() {
    const id = document.getElementById('login-online-id').value.trim();
    if (!id) { showError("Please enter your Online ID."); return; }
    document.getElementById('display-online-id').textContent = id;
    document.getElementById('login-id-phase').classList.add('hidden');
    document.getElementById('login-password-phase').classList.remove('hidden');
    document.getElementById('login-password').focus();
    clearError();
    if (document.getElementById('save-id').checked) localStorage.setItem('bfa_saved_id', id);
    else localStorage.removeItem('bfa_saved_id');
  }

  document.getElementById('btn-back-to-id').addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('login-password-phase').classList.add('hidden');
    document.getElementById('login-id-phase').classList.remove('hidden');
    clearError();
  });

  // Phase 2: Submit password
  async function doLogin() {
    const onlineId = document.getElementById('login-online-id').value.trim();
    const password = document.getElementById('login-password').value;
    if (!password) { showError("Please enter your password."); return; }

    const btn = document.getElementById('btn-submit-login');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-sm"></span> Signing In...';
    clearError();

    const result = await Auth.Customer.login(onlineId, password);
    btn.disabled = false;
    btn.textContent = 'Sign In';

    if (result.ok) {
      Router.navigate('/dashboard');
    } else {
      showError(result.error);
    }
  }

  document.getElementById('btn-submit-login').addEventListener('click', doLogin);
  document.getElementById('login-password').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });

  function showError(msg) {
    const el = document.getElementById('login-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  }
  function clearError() { document.getElementById('login-error').classList.add('hidden'); }
}

// ================================================================
// PAGE: Dashboard  (route: /dashboard)
// ================================================================
function renderDashboardPage() {
  const customer = Auth.Customer.data();
  const loginTime = Auth.Customer.loginTime();
  const app = document.getElementById('app');
  const accType = customer.account_type || 'personal';
  const title = accType === 'joint' ? 'Joint Accounts' : 'Personal Accounts';
  const holderLine = accType === 'joint' && customer.second_holder_name
    ? `${customer.first_name} ${customer.last_name} &amp; ${customer.second_holder_name}`
    : '';

  app.innerHTML = `
    <div class="page-wrapper">
      ${Components.topNavBar('dashboard')}
      ${Components.subNavBar('Accounts Overview')}
      <main class="dashboard-layout">
        <!-- Left Sidebar -->
        <aside class="left-sidebar">
          <div class="sidebar-card mb-2">
            <div class="sidebar-heading">I want to...</div>
            <ul class="sidebar-links">
              <li><a href="#">Get daily product rates</a></li>
              <li><a href="#">Set up / manage alerts</a></li>
              <li><a href="#">Set up Direct Deposit</a></li>
              <li><a href="#">Stop paper statements</a></li>
            </ul>
          </div>
          <div class="sidebar-card">
            <div class="sidebar-heading">Announcements</div>
            <div class="sidebar-announcements">
              <strong>Rate Alert:</strong> New high-yield savings rates now available.<br><br>
              <strong>Security Reminder:</strong> Bank fo America will never ask for your password via email.<br><br>
              <strong>Scheduled Maintenance:</strong> Online Banking will be briefly unavailable Mar 15, 3–4am ET.
            </div>
          </div>
        </aside>

        <!-- Main Content -->
        <section class="dashboard-main">
          <div class="dashboard-greeting">${title}</div>
          ${holderLine ? `<div style="font-size:.85rem;color:var(--muted-text);margin-bottom:.2rem">${holderLine}</div>` : ''}
          <div class="dashboard-last-signin">Last sign in: ${Fmt.datetime(new Date(loginTime))}</div>
          <div class="security-tip">🔐 Protect your accounts and information — visit the <a href="#" style="color:var(--navy)">Security Center</a></div>

          <div class="accounts-card">
            <div class="accounts-card-header">
              <span style="color:#fff;font-weight:700">Bank Accounts</span>
              <span>Balance *</span>
            </div>
            <div class="accounts-section-title">Deposit Accounts</div>
            <div class="account-row" onclick="Router.navigate('/transfers')">
              <div class="account-row-left">
                <span class="account-acc-num">...${customer.checking_account_number}</span>
                <span class="account-name">Checking</span>
              </div>
              <div class="account-row-right">
                <span class="account-balance">${Fmt.currency(customer.checking_balance)}</span>
                <span class="account-arrow">›</span>
              </div>
            </div>
            <div class="account-row" onclick="Router.navigate('/transfers')">
              <div class="account-row-left">
                <span class="account-acc-num">...${customer.savings_account_number}</span>
                <span class="account-name">Savings</span>
              </div>
              <div class="account-row-right">
                <span class="account-balance">${Fmt.currency(customer.savings_balance)}</span>
                <span class="account-arrow">›</span>
              </div>
            </div>
            <div class="accounts-section-title">Credit Accounts</div>
            <div class="account-row">
              <div class="account-row-left">
                <span class="account-acc-num">...4512</span>
                <span class="account-name">BankAmericard® (Amex)</span>
              </div>
              <div class="account-row-right">
                <span class="account-balance">${Fmt.currency(0)}</span>
                <span class="account-arrow">›</span>
              </div>
            </div>
            <div class="account-row">
              <div class="account-row-left">
                <span class="account-acc-num">...7891</span>
                <span class="account-name">Travel Rewards Visa</span>
              </div>
              <div class="account-row-right">
                <span class="account-balance">${Fmt.currency(21.18)}</span>
                <span class="account-arrow">›</span>
              </div>
            </div>
            <div class="accounts-card-footer">
              <a href="#">Investment Accounts</a>
              <a href="#">My Portfolio</a>
              <a href="#" onclick="Router.navigate('/bill-pay');event.preventDefault()">+ Add a Card</a>
            </div>
          </div>

          <!-- Quick Actions -->
          <div style="display:flex;gap:.75rem;margin-top:1rem;flex-wrap:wrap">
            <button class="btn btn-outline btn-sm" onclick="Router.navigate('/transfers')">💸 Transfer Funds</button>
            <button class="btn btn-outline btn-sm" onclick="Router.navigate('/bill-pay')">🏦 Pay a Bill</button>
            <button class="btn btn-outline btn-sm" onclick="Router.navigate('/customer-service')">📞 Customer Service</button>
          </div>
        </section>

        <!-- Right Sidebar -->
        <aside class="right-sidebar">
          <div class="comm-card">
            <div class="comm-card-title">Communication Center</div>
            <div class="comm-icons">
              <div class="comm-icon-btn"><span class="icon">✉️</span><span class="label">Messages</span></div>
              <div class="comm-icon-btn"><span class="icon">🔔</span><span class="label">Alerts</span></div>
            </div>
          </div>
          <div class="comm-card">
            <div class="comm-card-title">Help Center</div>
            <ul class="help-links">
              <li><a href="#">Help</a></li>
              <li><a href="#">Locations</a></li>
              <li><a href="#">Contact us</a></li>
              <li><a href="#" onclick="Router.navigate('/customer-service');event.preventDefault()">Send us a message</a></li>
              <li><a href="#">Info Center &amp; demos</a></li>
              <li><a href="#">How-to videos</a></li>
              <li><a href="#">Get more from Online Banking</a></li>
            </ul>
          </div>
        </aside>
      </main>
      ${Components.footer()}
    </div>`;
}

// ================================================================
// PAGE: Transfers  (route: /transfers)
// ================================================================
function renderTransfersPage() {
  const customer = Auth.Customer.data();
  const app = document.getElementById('app');
  const txns = DB.Transactions.forCustomer(customer.id).filter(t => t.type === 'transfer').slice(0, 10);

  // Re-fetch fresh balances
  const fresh = DB.Customers.findById(customer.id) || customer;

  app.innerHTML = `
    <div class="page-wrapper">
      ${Components.topNavBar('transfers')}
      ${Components.subNavBar('Accounts Overview')}
      <div class="page-title-bar"><h1>Transfer Funds</h1></div>
      <div class="inner-page" style="margin-top:1.5rem">
        <div class="transfer-form-card">
          <div class="section-title">New Transfer</div>
          <div id="transfer-banner"></div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Transfer From</label>
              <select class="form-select" id="xfr-from">
                <option value="checking">Checking (...${fresh.checking_account_number}) — ${Fmt.currency(fresh.checking_balance)}</option>
                <option value="savings">Savings (...${fresh.savings_account_number}) — ${Fmt.currency(fresh.savings_balance)}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Transfer To</label>
              <select class="form-select" id="xfr-to">
                <option value="savings">Savings (...${fresh.savings_account_number}) — ${Fmt.currency(fresh.savings_balance)}</option>
                <option value="checking">Checking (...${fresh.checking_account_number}) — ${Fmt.currency(fresh.checking_balance)}</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Amount ($)</label>
              <input type="number" class="form-input" id="xfr-amount" placeholder="0.00" min="0.01" step="0.01"/>
            </div>
            <div class="form-group">
              <label class="form-label">Transfer Date</label>
              <input type="date" class="form-input" id="xfr-date" value="${new Date().toISOString().split('T')[0]}"/>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Memo (optional)</label>
            <textarea class="form-textarea" id="xfr-memo" rows="2" placeholder="Add a note..." maxlength="200"></textarea>
          </div>
          <button class="btn btn-red" id="btn-transfer">Transfer Funds</button>
        </div>

        <div class="table-wrap">
          <div class="table-header"><h3>Recent Transfers</h3></div>
          ${txns.length === 0 ? '<div class="empty-state"><div class="icon">💸</div>No transfer history yet.</div>' : `
          <table class="data-table">
            <thead><tr><th>Date</th><th>From</th><th>To</th><th>Memo</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>${txns.map(t=>`
              <tr>
                <td>${Fmt.date(t.date)}</td>
                <td>${Fmt.accountLabel(t.from_account)}</td>
                <td>${Fmt.accountLabel(t.to_account)}</td>
                <td>${t.memo||'—'}</td>
                <td class="amount">${Fmt.currency(t.amount)}</td>
                <td>${Components.statusBadge(t.status)}</td>
              </tr>`).join('')}
            </tbody>
          </table>`}
        </div>
      </div>
      ${Components.footer()}
    </div>`;

  document.getElementById('btn-transfer').addEventListener('click', async () => {
    const from   = document.getElementById('xfr-from').value;
    const to     = document.getElementById('xfr-to').value;
    const amount = parseFloat(document.getElementById('xfr-amount').value);
    const memo   = document.getElementById('xfr-memo').value;
    const banner = document.getElementById('transfer-banner');

    banner.innerHTML = '';
    if (isNaN(amount) || amount <= 0) { banner.innerHTML = '<div class="error-banner">Amount must be greater than $0.</div>'; return; }
    if (from === to)                   { banner.innerHTML = '<div class="error-banner">From and To accounts cannot be the same.</div>'; return; }

    const btn = document.getElementById('btn-transfer');
    btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Processing...';

    const result = await DB.Transactions.transfer(customer.id, from, to, amount, memo);
    btn.disabled = false; btn.textContent = 'Transfer Funds';

    if (result.ok) {
      // Update session customer data
      const updated = DB.Customers.findById(customer.id);
      Auth.Customer.set(updated);
      Toast.success(`Transfer of ${Fmt.currency(amount)} completed!`);
      setTimeout(() => renderTransfersPage(), 800);
    } else {
      banner.innerHTML = `<div class="error-banner">${result.error}</div>`;
    }
  });
}

// ================================================================
// PAGE: Bill Pay  (route: /bill-pay)
// ================================================================
function renderBillPayPage() {
  const customer = Auth.Customer.data();
  const fresh = DB.Customers.findById(customer.id) || customer;
  const payees = DB.BillPayees.forCustomer(customer.id);
  const txns   = DB.Transactions.forCustomer(customer.id).filter(t => t.type === 'bill_payment').slice(0, 20);
  const app    = document.getElementById('app');

  app.innerHTML = `
    <div class="page-wrapper">
      ${Components.topNavBar('bill-pay')}
      ${Components.subNavBar('Accounts Overview')}
      <div class="page-title-bar"><h1>Bill Pay</h1></div>
      <div class="inner-page-wide" style="margin-top:1.5rem">
        <div class="bill-pay-grid">
          <!-- Left: Pay a Bill -->
          <div>
            <div class="card">
              <div class="section-title">Pay a Bill</div>
              <div id="billpay-banner"></div>
              <div class="form-group">
                <label class="form-label">Select Payee</label>
                <select class="form-select" id="bp-payee-select">
                  <option value="">-- Select saved payee --</option>
                  ${payees.map(p=>`<option value="${p.id}">${p.payee_name}</option>`).join('')}
                  <option value="new">+ Add New Payee</option>
                </select>
              </div>
              <div id="bp-new-payee-fields" class="payee-info-fields hidden">
                <div class="form-group mb-1">
                  <label class="form-label">Payee Name</label>
                  <input type="text" class="form-input" id="bp-new-name" placeholder="e.g. XFINITY" maxlength="100"/>
                </div>
                <div class="form-group" style="margin-bottom:0">
                  <label class="form-label">Payee Account Number</label>
                  <input type="text" class="form-input" id="bp-new-accnum" placeholder="Account number" maxlength="50"/>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Amount ($)</label>
                <input type="number" class="form-input" id="bp-amount" placeholder="0.00" min="0.01" step="0.01"/>
              </div>
              <div class="form-group">
                <label class="form-label">Payment Date</label>
                <input type="date" class="form-input" id="bp-date" value="${new Date().toISOString().split('T')[0]}"/>
              </div>
              <div class="form-group">
                <label class="form-label">Pay From</label>
                <select class="form-select" id="bp-from">
                  <option value="checking">Checking (...${fresh.checking_account_number}) — ${Fmt.currency(fresh.checking_balance)}</option>
                  <option value="savings">Savings (...${fresh.savings_account_number}) — ${Fmt.currency(fresh.savings_balance)}</option>
                </select>
              </div>
              <button class="btn btn-red btn-full" id="btn-paynow">Pay Now</button>
            </div>
          </div>

          <!-- Right: Payment History -->
          <div>
            <div class="table-wrap">
              <div class="table-header"><h3>Payment History</h3></div>
              ${txns.length === 0 ? '<div class="empty-state"><div class="icon">🏦</div>No payment history yet.</div>' : `
              <table class="data-table">
                <thead><tr><th>Date</th><th>Payee</th><th>Account</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>${txns.map(t=>`
                  <tr>
                    <td>${Fmt.date(t.date)}</td>
                    <td>${t.to_account}</td>
                    <td>${Fmt.accountLabel(t.from_account)}</td>
                    <td class="amount debit">${Fmt.currency(t.amount)}</td>
                    <td>${Components.statusBadge(t.status)}</td>
                  </tr>`).join('')}
                </tbody>
              </table>`}
            </div>
          </div>
        </div>
      </div>
      ${Components.footer()}
    </div>`;

  // Show/hide new payee fields
  document.getElementById('bp-payee-select').addEventListener('change', function() {
    const fields = document.getElementById('bp-new-payee-fields');
    if (this.value === 'new') fields.classList.remove('hidden');
    else fields.classList.add('hidden');
  });

  document.getElementById('btn-paynow').addEventListener('click', async () => {
    const payeeSelect = document.getElementById('bp-payee-select').value;
    const fromAcc     = document.getElementById('bp-from').value;
    const amount      = parseFloat(document.getElementById('bp-amount').value);
    const banner      = document.getElementById('billpay-banner');
    banner.innerHTML  = '';

    let payeeName = '', payeeAccNum = '';
    if (payeeSelect === '' ) { banner.innerHTML = '<div class="error-banner">Please select or add a payee.</div>'; return; }
    if (payeeSelect === 'new') {
      payeeName   = document.getElementById('bp-new-name').value.trim();
      payeeAccNum = document.getElementById('bp-new-accnum').value.trim();
      if (!payeeName) { banner.innerHTML = '<div class="error-banner">Please enter a payee name.</div>'; return; }
    } else {
      const p = payees.find(x => x.id === parseInt(payeeSelect));
      if (p) { payeeName = p.payee_name; payeeAccNum = p.payee_account_number; }
    }
    if (isNaN(amount) || amount <= 0) { banner.innerHTML = '<div class="error-banner">Amount must be greater than $0.</div>'; return; }

    const btn = document.getElementById('btn-paynow');
    btn.disabled = true; btn.innerHTML = '<span class="spinner-sm"></span> Processing...';

    const result = await DB.Transactions.billPay(customer.id, fromAcc, payeeName, payeeAccNum, amount);
    btn.disabled = false; btn.textContent = 'Pay Now';

    if (result.ok) {
      const updated = DB.Customers.findById(customer.id);
      Auth.Customer.set(updated);
      Toast.success(`Payment of ${Fmt.currency(amount)} to ${payeeName} successful!`);
      setTimeout(() => renderBillPayPage(), 800);
    } else {
      banner.innerHTML = `<div class="error-banner">${result.error}</div>`;
    }
  });
}

// ================================================================
// PAGE: Customer Service  (route: /customer-service)
// ================================================================
function renderCustomerServicePage() {
  const customer = Auth.Customer.data();
  const app = document.getElementById('app');

  app.innerHTML = `
    <div class="page-wrapper">
      ${Components.topNavBar('customer-service')}
      ${Components.subNavBar('Accounts Overview')}
      <div class="page-title-bar"><h1>Customer Service</h1></div>
      <div class="inner-page-wide" style="margin-top:1.5rem">
        <div class="cs-grid">
          <!-- Left: Contact Form + FAQ -->
          <div style="display:flex;flex-direction:column;gap:1.5rem">
            <!-- Contact Form -->
            <div class="card">
              <div class="section-title">Send Us a Message</div>
              <div id="cs-banner"></div>
              <div class="form-group">
                <label class="form-label">Full Name</label>
                <input type="text" class="form-input" id="cs-name" value="${customer.first_name} ${customer.last_name}" readonly/>
              </div>
              <div class="form-group">
                <label class="form-label">Email Address</label>
                <input type="email" class="form-input" id="cs-email" value="${customer.email}" readonly/>
              </div>
              <div class="form-group">
                <label class="form-label">Subject</label>
                <select class="form-select" id="cs-subject">
                  <option>General Inquiry</option>
                  <option>Report Fraud</option>
                  <option>Technical Issue</option>
                  <option>Account Help</option>
                  <option>Feedback</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Message (max 500 characters)</label>
                <textarea class="form-textarea" id="cs-message" rows="4" maxlength="500" placeholder="Describe your issue or question..."></textarea>
                <div class="char-counter"><span id="cs-char-count">0</span>/500</div>
              </div>
              <button class="btn btn-red" id="btn-cs-submit">Submit Message</button>
            </div>

            <!-- FAQ -->
            <div class="card">
              <div class="section-title">Frequently Asked Questions</div>
              <div class="faq-item">
                <button class="faq-question" onclick="toggleFaq(this)">How do I reset my Online ID? <span class="faq-arrow">▼</span></button>
                <div class="faq-answer">To reset your Online ID, please call our customer service line at 1-800-432-1000 or visit your nearest branch with a valid government-issued ID. We'll verify your identity and help you set up a new Online ID within minutes.</div>
              </div>
              <div class="faq-item">
                <button class="faq-question" onclick="toggleFaq(this)">What are your banking hours? <span class="faq-arrow">▼</span></button>
                <div class="faq-answer">Our branches are open Monday–Friday 9am–5pm and Saturday 9am–1pm. Online banking and our mobile app are available 24/7. Customer service representatives are available Mon–Fri 8am–11pm ET and Sat–Sun 8am–8pm ET.</div>
              </div>
              <div class="faq-item">
                <button class="faq-question" onclick="toggleFaq(this)">How do I dispute a transaction? <span class="faq-arrow">▼</span></button>
                <div class="faq-answer">If you notice an unauthorized or incorrect transaction, contact us immediately at 1-800-432-1000. For credit card disputes, you can also dispute directly through Online Banking under Account Details → Dispute a Charge. Most disputes are resolved within 5–7 business days.</div>
              </div>
              <div class="faq-item">
                <button class="faq-question" onclick="toggleFaq(this)">Is my money insured? <span class="faq-arrow">▼</span></button>
                <div class="faq-answer">Yes. Bank fo America is FDIC-insured. Deposits are insured up to $250,000 per depositor, per account ownership category. This means your checking and savings accounts are protected by the federal government in the unlikely event of bank failure.</div>
              </div>
              <div class="faq-item">
                <button class="faq-question" onclick="toggleFaq(this)">How do I add a joint account holder? <span class="faq-arrow">▼</span></button>
                <div class="faq-answer">To add a joint account holder, both parties must visit a branch in person with valid government-issued ID. You'll need to complete a Joint Account Agreement form. The process typically takes 15–20 minutes. Online requests for joint holders are not currently supported for security reasons.</div>
              </div>
            </div>
          </div>

          <!-- Right: Contact Info -->
          <div class="cs-right">
            <div class="card">
              <div class="section-title">Contact Information</div>
              <dl class="contact-info">
                <dt>📞 Customer Service</dt>
                <dd>1-800-432-1000</dd>
                <dt>💻 Technical Support</dt>
                <dd>1-800-933-6262</dd>
                <dt>🕐 Hours</dt>
                <dd>Mon–Fri: 8am–11pm ET<br>Sat–Sun: 8am–8pm ET</dd>
                <dt>🏦 Find a Branch</dt>
                <dd><a href="#" style="color:var(--primary-red)">Locate nearest branch →</a></dd>
              </dl>
              <div class="map-placeholder">🗺️ Branch Locator Map</div>
            </div>
            <div class="card">
              <div class="section-title">Quick Links</div>
              <ul class="help-links">
                <li><a href="#">Security Center</a></li>
                <li><a href="#">Privacy Policy</a></li>
                <li><a href="#">Accessibility</a></li>
                <li><a href="#">FDIC Insurance Information</a></li>
                <li><a href="#">Online Banking Agreement</a></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      ${Components.footer()}
    </div>`;

  // Char counter
  document.getElementById('cs-message').addEventListener('input', function() {
    document.getElementById('cs-char-count').textContent = this.value.length;
  });

  // Submit
  document.getElementById('btn-cs-submit').addEventListener('click', () => {
    const msg = document.getElementById('cs-message').value.trim();
    if (!msg) { document.getElementById('cs-banner').innerHTML = '<div class="error-banner">Please enter a message.</div>'; return; }
    document.getElementById('cs-banner').innerHTML = '';
    Toast.success("Your message has been sent. We'll respond within 1–2 business days.");
    document.getElementById('cs-message').value = '';
    document.getElementById('cs-char-count').textContent = '0';
  });
}

// ---- FAQ toggle (global so onclick= works) ----
function toggleFaq(btn) {
  const answer = btn.nextElementSibling;
  const isOpen = btn.classList.contains('open');
  // Close all
  document.querySelectorAll('.faq-question.open').forEach(q => { q.classList.remove('open'); q.nextElementSibling.classList.remove('open'); });
  if (!isOpen) { btn.classList.add('open'); answer.classList.add('open'); }
}
