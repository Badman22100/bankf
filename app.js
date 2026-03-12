// ================================================================
// app.js — Main Bootstrap, Router Registration, Route Guards
// ================================================================

const App = {
  // ---- Route Guards ----
  requireCustomer(fn) {
    return () => {
      if (!Auth.Customer.isLoggedIn()) {
        // Check if session exists but expired
        if (Auth.Customer.get()) {
          SessionExpiry.show();
        } else {
          Router.navigate('/');
        }
        return;
      }
      Auth.Customer.touch();
      fn();
    };
  },

  requireAdmin(fn) {
    return () => {
      if (!Auth.Admin.isLoggedIn()) {
        Router.navigate('/admin-login');
        return;
      }
      fn();
    };
  },

  // ---- Logout Handlers ----
  customerLogout() {
    Auth.Customer.logout();
    Toast.info('You have been signed off. Have a great day!');
    setTimeout(() => Router.navigate('/'), 600);
  },

  adminLogout() {
    Auth.Admin.logout();
    Router.navigate('/admin-login');
  },

  // ---- Register all routes ----
  initRoutes() {
    // Public routes
    Router.register('/', renderLoginPage);
    Router.register('/admin-login', renderAdminLoginPage);

    // Customer protected routes
    Router.register('/dashboard',        App.requireCustomer(renderDashboardPage));
    Router.register('/transfers',        App.requireCustomer(renderTransfersPage));
    Router.register('/bill-pay',         App.requireCustomer(renderBillPayPage));
    Router.register('/customer-service', App.requireCustomer(renderCustomerServicePage));

    // Admin protected routes
    Router.register('/admin', App.requireAdmin(() => renderAdminDashboard(adminSection)));
  },

  // ---- Init ----
  async init() {
    // Seed database on first run
    await DB.seed();

    // Register all routes
    App.initRoutes();

    // Start activity tracker for session management
    initActivityTracker();

    // Intercept all <a> clicks with data-route attribute (graceful SPA nav)
    document.addEventListener('click', e => {
      const link = e.target.closest('a[data-route]');
      if (link) {
        e.preventDefault();
        Router.navigate(link.dataset.route);
      }
    });

    // Start the router
    Router.init();

    console.log('%cBank fo America — Online Banking', 'font-size:14px;font-weight:bold;color:#E31837');
    console.log('%cDemo Credentials:', 'font-weight:bold');
    console.log('  Customer → Online ID: joh4821 | Password: Pass1234');
    console.log('  Customer → Online ID: wil7294 | Password: Joint5678');
    console.log('  Admin    → Username: admin01  | Password: Admin@123 | PIN: 1234');
  },
};

// ================================================================
// Bootstrap
// ================================================================
document.addEventListener('DOMContentLoaded', () => {
  App.init().catch(console.error);
});
