// ================================================================
// db.js — Bank fo America Database Layer
// Tables: customers, transactions, bill_payees, admin_users
// Storage: localStorage with JSON serialization
// ================================================================

const DB = (() => {
  // ---- Crypto helpers ----
  async function sha256(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
  }

  // Sync-compatible simple hash for seeding (we use sha256 everywhere else)
  // We'll store a flag so we know hashed passwords start with "SHA:"
  async function hashPassword(plain) {
    const h = await sha256(plain);
    return 'SHA:' + h;
  }

  async function verifyPassword(plain, stored) {
    if (!stored.startsWith('SHA:')) return false;
    const h = await sha256(plain);
    return stored === 'SHA:' + h;
  }

  // ---- Table helpers ----
  function getTable(name) {
    try { return JSON.parse(localStorage.getItem('bfa_' + name) || '[]'); }
    catch { return []; }
  }
  function setTable(name, data) {
    localStorage.setItem('bfa_' + name, JSON.stringify(data));
  }
  function nextId(table) {
    const rows = getTable(table);
    return rows.length === 0 ? 1 : Math.max(...rows.map(r => r.id)) + 1;
  }

  // ---- Sanitise ----
  function sanitize(str) {
    if (typeof str !== 'string') return str;
    return str.replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;').replace(/`/g,'&#x60;');
  }

  // ---- Generators ----
  function randomDigits(n) { return Math.floor(Math.random() * Math.pow(10,n)).toString().padStart(n,'0'); }
  function randomAlphaNum(n) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    return Array.from({length:n}, () => chars[Math.floor(Math.random()*chars.length)]).join('');
  }
  function generateOnlineId(lastName) {
    const base = (lastName || 'user').toLowerCase().replace(/[^a-z]/g,'').slice(0,3).padEnd(3,'x');
    return base + randomDigits(4);
  }
  function generateAccountNumber() { return randomDigits(4); }
  function generateTempPassword() { return randomAlphaNum(8); }

  // ---- CUSTOMERS ----
  const Customers = {
    all() { return getTable('customers'); },

    findById(id) { return this.all().find(c => c.id === id) || null; },

    findByOnlineId(onlineId) {
      return this.all().find(c => c.online_id === onlineId) || null;
    },

    findByEmail(email) {
      return this.all().find(c => c.email === email) || null;
    },

    async create(data) {
      const customers = getTable('customers');
      const id = nextId('customers');
      const tempPassword = generateTempPassword();
      const passwordHash = await hashPassword(tempPassword);
      const now = new Date().toISOString();

      const record = {
        id,
        account_type: data.account_type || 'personal',
        first_name: sanitize(data.first_name),
        last_name: sanitize(data.last_name),
        second_holder_name: sanitize(data.second_holder_name || ''),
        email: sanitize(data.email),
        phone: sanitize(data.phone || ''),
        online_id: data.online_id || generateOnlineId(data.last_name),
        password_hash: passwordHash,
        checking_balance: parseFloat(data.checking_balance) || 0,
        savings_balance: parseFloat(data.savings_balance) || 0,
        checking_account_number: generateAccountNumber(),
        savings_account_number: generateAccountNumber(),
        created_at: now,
      };

      customers.push(record);
      setTable('customers', customers);
      return { record, tempPassword };
    },

    update(id, fields) {
      const customers = getTable('customers');
      const idx = customers.findIndex(c => c.id === id);
      if (idx === -1) return null;
      Object.keys(fields).forEach(k => {
        if (k === 'first_name' || k === 'last_name' || k === 'second_holder_name' || k === 'email' || k === 'phone') {
          customers[idx][k] = sanitize(fields[k]);
        } else {
          customers[idx][k] = fields[k];
        }
      });
      setTable('customers', customers);
      return customers[idx];
    },

    delete(id) {
      const customers = getTable('customers').filter(c => c.id !== id);
      setTable('customers', customers);
      // Also remove linked data
      const txns = getTable('transactions').filter(t => t.customer_id !== id);
      setTable('transactions', txns);
      const payees = getTable('bill_payees').filter(p => p.customer_id !== id);
      setTable('bill_payees', payees);
    },

    async verifyCredentials(onlineId, plain) {
      const c = this.findByOnlineId(onlineId);
      if (!c) return null;
      const ok = await verifyPassword(plain, c.password_hash);
      return ok ? c : null;
    },
  };

  // ---- TRANSACTIONS ----
  const Transactions = {
    all() { return getTable('transactions'); },

    forCustomer(customerId) {
      return this.all().filter(t => t.customer_id === customerId).sort((a,b) => new Date(b.date) - new Date(a.date));
    },

    create(data) {
      const txns = getTable('transactions');
      const id = nextId('transactions');
      const record = {
        id,
        customer_id: data.customer_id,
        type: data.type,             // transfer | bill_payment | debit | credit | admin_adjustment
        from_account: sanitize(data.from_account || ''),
        to_account: sanitize(data.to_account || ''),
        amount: parseFloat(data.amount),
        memo: sanitize(data.memo || ''),
        date: new Date().toISOString(),
        status: data.status || 'completed',
      };
      txns.push(record);
      setTable('transactions', txns);
      return record;
    },

    // Transfer funds between accounts for a customer
    async transfer(customerId, fromAcc, toAcc, amount, memo) {
      amount = parseFloat(amount);
      if (isNaN(amount) || amount <= 0) return { ok: false, error: 'Amount must be greater than $0.' };
      if (fromAcc === toAcc) return { ok: false, error: 'From and To accounts cannot be the same.' };

      const customers = getTable('customers');
      const idx = customers.findIndex(c => c.id === customerId);
      if (idx === -1) return { ok: false, error: 'Customer not found.' };

      const c = customers[idx];
      const balField = fromAcc === 'checking' ? 'checking_balance' : 'savings_balance';
      const toField  = toAcc   === 'checking' ? 'checking_balance' : 'savings_balance';

      if (c[balField] < amount) return { ok: false, error: `Insufficient funds in your ${fromAcc} account.` };

      // Atomic update
      customers[idx][balField] = parseFloat((c[balField] - amount).toFixed(2));
      customers[idx][toField]  = parseFloat((c[toField]  + amount).toFixed(2));
      setTable('customers', customers);

      this.create({ customer_id: customerId, type: 'transfer', from_account: fromAcc, to_account: toAcc, amount, memo, status: 'completed' });
      return { ok: true };
    },

    // Bill payment
    async billPay(customerId, fromAcc, payeeName, payeeAccNum, amount, paymentDate) {
      amount = parseFloat(amount);
      if (isNaN(amount) || amount <= 0) return { ok: false, error: 'Amount must be greater than $0.' };

      const customers = getTable('customers');
      const idx = customers.findIndex(c => c.id === customerId);
      if (idx === -1) return { ok: false, error: 'Customer not found.' };

      const c = customers[idx];
      const balField = fromAcc === 'checking' ? 'checking_balance' : 'savings_balance';
      if (c[balField] < amount) return { ok: false, error: `Insufficient funds in your ${fromAcc} account.` };

      customers[idx][balField] = parseFloat((c[balField] - amount).toFixed(2));
      setTable('customers', customers);

      this.create({ customer_id: customerId, type: 'bill_payment', from_account: fromAcc, to_account: sanitize(payeeName), amount, memo: payeeAccNum, status: 'completed' });

      // Update or create payee record
      const payees = getTable('bill_payees');
      const pidx = payees.findIndex(p => p.customer_id === customerId && p.payee_name === sanitize(payeeName));
      if (pidx >= 0) {
        payees[pidx].last_payment_amount = amount;
        payees[pidx].last_payment_date = new Date().toISOString();
      } else {
        payees.push({ id: nextId('bill_payees'), customer_id: customerId, payee_name: sanitize(payeeName), payee_account_number: sanitize(payeeAccNum), last_payment_amount: amount, last_payment_date: new Date().toISOString() });
      }
      setTable('bill_payees', payees);

      return { ok: true };
    },
  };

  // ---- BILL PAYEES ----
  const BillPayees = {
    forCustomer(customerId) { return getTable('bill_payees').filter(p => p.customer_id === customerId); },
    add(customerId, name, accNum) {
      const payees = getTable('bill_payees');
      const exists = payees.find(p => p.customer_id === customerId && p.payee_name === sanitize(name));
      if (exists) return exists;
      const record = { id: nextId('bill_payees'), customer_id: customerId, payee_name: sanitize(name), payee_account_number: sanitize(accNum), last_payment_amount: 0, last_payment_date: null };
      payees.push(record);
      setTable('bill_payees', payees);
      return record;
    },
  };

  // ---- ADMIN USERS ----
  const AdminUsers = {
    all() { return getTable('admin_users'); },
    find(username) { return this.all().find(a => a.username === username) || null; },
    async verify(username, plain, pin) {
      const a = this.find(username);
      if (!a) return null;
      const ok = await verifyPassword(plain, a.password_hash);
      if (!ok) return null;
      if (a.pin !== pin) return null;
      return a;
    },
  };

  // ---- SEED default data ----
  async function seed() {
    if (localStorage.getItem('bfa_seeded')) return;

    // Default admin: username=admin01, password=Admin@123, pin=1234
    const adminPwHash = await hashPassword('Admin@123');
    setTable('admin_users', [{ id: 1, username: 'admin01', password_hash: adminPwHash, pin: '1234' }]);

    // Demo customer 1 — personal
    const pw1 = await hashPassword('Pass1234');
    // Demo customer 2 — joint
    const pw2 = await hashPassword('Joint5678');

    const now = new Date().toISOString();
    const customers = [
      {
        id: 1,
        account_type: 'personal',
        first_name: 'Michael',
        last_name: 'Johnson',
        second_holder_name: '',
        email: 'michael.johnson@email.com',
        phone: '555-234-5678',
        online_id: 'joh4821',
        password_hash: pw1,
        checking_balance: 4300.00,
        savings_balance: 185931.00,
        checking_account_number: '2342',
        savings_account_number: '6939',
        created_at: now,
      },
      {
        id: 2,
        account_type: 'joint',
        first_name: 'Sarah',
        last_name: 'Williams',
        second_holder_name: 'Robert Williams',
        email: 'sarah.williams@email.com',
        phone: '555-876-5432',
        online_id: 'wil7294',
        password_hash: pw2,
        checking_balance: 12750.50,
        savings_balance: 58200.00,
        checking_account_number: '8821',
        savings_account_number: '3417',
        created_at: now,
      },
    ];
    setTable('customers', customers);

    // Demo transactions
    const txns = [
      { id: 1, customer_id: 1, type: 'credit', from_account: '', to_account: 'checking', amount: 2500.00, memo: 'Direct Deposit - Payroll', date: new Date(Date.now()-86400000*2).toISOString(), status: 'completed' },
      { id: 2, customer_id: 1, type: 'debit',  from_account: 'checking', to_account: 'Amazon.com', amount: 89.95, memo: 'Online Purchase', date: new Date(Date.now()-86400000*3).toISOString(), status: 'completed' },
      { id: 3, customer_id: 1, type: 'transfer', from_account: 'checking', to_account: 'savings', amount: 500.00, memo: 'Monthly savings', date: new Date(Date.now()-86400000*5).toISOString(), status: 'completed' },
      { id: 4, customer_id: 1, type: 'bill_payment', from_account: 'checking', to_account: 'XFINITY', amount: 120.00, memo: 'Internet Bill', date: new Date(Date.now()-86400000*7).toISOString(), status: 'completed' },
      { id: 5, customer_id: 2, type: 'credit', from_account: '', to_account: 'checking', amount: 5000.00, memo: 'ACH Transfer', date: new Date(Date.now()-86400000).toISOString(), status: 'completed' },
    ];
    setTable('transactions', txns);

    // Demo payees for customer 1
    const payees = [
      { id: 1, customer_id: 1, payee_name: 'XFINITY', payee_account_number: 'XFN-88291', last_payment_amount: 120.00, last_payment_date: new Date(Date.now()-86400000*7).toISOString() },
      { id: 2, customer_id: 1, payee_name: 'Duke Energy', payee_account_number: 'DE-44821', last_payment_amount: 95.00, last_payment_date: new Date(Date.now()-86400000*14).toISOString() },
    ];
    setTable('bill_payees', payees);

    localStorage.setItem('bfa_seeded', 'true');
    console.log('[BfA DB] Seeded. Demo login: joh4821 / Pass1234 | Admin: admin01 / Admin@123 / PIN: 1234');
  }

  return { Customers, Transactions, BillPayees, AdminUsers, seed, hashPassword, verifyPassword, sanitize, generateOnlineId, generateAccountNumber, generateTempPassword };
})();
