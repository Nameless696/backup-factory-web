// ============================================
// LOGIN PAGE — High Contrast & Bilingual Ready
// ============================================

const LoginPage = (() => {
  function render() {
    const savedUsername = localStorage.getItem('last_username') || '';
    const lang = I18n.getLang();
    const switchLabel = lang === 'en' ? '🌐 नेपालीमा हेर्नुहोस्' : '🌐 Switch to English';

    return `
      <div class="login-card">
        <div class="login-topbar">
          <span class="login-brand-pill" data-i18n="app_name">${I18n.t('app_name')}</span>
          <button type="button" class="login-lang-btn" id="btn-login-lang">${switchLabel}</button>
        </div>

        <div class="login-header">
          <div class="login-logo">NP</div>
          <h2 data-i18n="login_title">${I18n.t('login_title')}</h2>
          <p data-i18n="login_subtitle">${I18n.t('login_subtitle')}</p>
        </div>

        <form class="login-form" id="login-form">
          <div class="form-group">
            <label data-i18n="login_username">${I18n.t('login_username')}</label>
            <input type="text" id="login-username" class="form-input" data-i18n="login_username" autocomplete="username" value="${savedUsername}" required>
          </div>
          <div class="form-group">
            <label data-i18n="login_password">${I18n.t('login_password')}</label>
            <div class="password-wrapper">
              <input type="password" id="login-password" class="form-input" data-i18n="login_password" autocomplete="current-password" required>
              <button type="button" class="btn-show-password" id="btn-toggle-password" title="${I18n.t('show_password')}">👁</button>
            </div>
          </div>
          <div class="login-error" id="login-error"></div>
          <button type="submit" class="login-btn" data-i18n="login_btn">${I18n.t('login_btn')}</button>
        </form>

        <div class="login-quick-roles">
          <div class="login-quick-label" data-i18n="quick_login_hint">${I18n.t('quick_login_hint')}</div>
          <div class="login-quick-btns">
            <button type="button" class="login-role-pill" data-quick-role="admin">
              👑 <span data-i18n="role_admin">${I18n.t('role_admin')}</span>
            </button>
            <button type="button" class="login-role-pill" data-quick-role="staff">
              👷 <span data-i18n="role_staff">${I18n.t('role_staff')}</span>
            </button>
          </div>
          <a href="#/buyer" class="buyer-portal-link-btn">
            <span>🛒</span> <span data-i18n="buyer_portal_btn">${I18n.t('buyer_portal_btn')}</span>
          </a>
        </div>
      </div>
    `;
  }

  function afterRender() {
    const form = document.getElementById('login-form');
    if (form) {
      form.addEventListener('submit', handleLogin);
    }

    // Language toggle right on login screen
    const langBtn = document.getElementById('btn-login-lang');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        const next = I18n.getLang() === 'en' ? 'ne' : 'en';
        I18n.setLanguage(next);
        Router.navigate('#/login');
      });
    }

    // 1-tap role quick login buttons
    document.querySelectorAll('[data-quick-role]').forEach(btn => {
      btn.addEventListener('click', () => {
        const role = btn.dataset.quickRole;
        const u = role === 'admin' ? 'admin' : 'user';
        const p = role === 'admin' ? 'admin123' : 'user123';
        document.getElementById('login-username').value = u;
        document.getElementById('login-password').value = p;
        completeLogin(u, p);
      });
    });

    // Password toggle
    const toggleBtn = document.getElementById('btn-toggle-password');
    const passwordInput = document.getElementById('login-password');
    if (toggleBtn && passwordInput) {
      toggleBtn.addEventListener('click', () => {
        const isPassword = passwordInput.type === 'password';
        passwordInput.type = isPassword ? 'text' : 'password';
        toggleBtn.textContent = isPassword ? '🙈' : '👁';
        toggleBtn.title = isPassword ? I18n.t('hide_password') : I18n.t('show_password');
      });
    }

    // Focus: if username is saved, focus password; else focus username
    const usernameInput = document.getElementById('login-username');
    if (usernameInput && usernameInput.value) {
      setTimeout(() => passwordInput?.focus(), 100);
    } else {
      setTimeout(() => usernameInput?.focus(), 100);
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value.trim();
    completeLogin(username, password);
  }

  function completeLogin(username, password) {
    const errorEl = document.getElementById('login-error');

    if (!username || !password) {
      errorEl.textContent = I18n.t('error_fill_required');
      errorEl.style.animation = 'none';
      errorEl.offsetHeight;
      errorEl.style.animation = 'shake 0.4s ease';
      return;
    }

    const result = Auth.login(username, password);
    if (result.success) {
      localStorage.setItem('last_username', username);
      window.location.hash = '#/dashboard';
      setTimeout(() => {
        updateUserInfo();
        Sync.updateStatus();
      }, 80);
    } else {
      errorEl.textContent = I18n.t('login_error');
      errorEl.style.animation = 'none';
      errorEl.offsetHeight;
      errorEl.style.animation = 'shake 0.4s ease';
    }
  }

  function updateUserInfo() {
    const user = Auth.getCurrentUser();
    if (!user) return;
    const nameEl = document.getElementById('sidebar-user-name');
    const roleEl = document.getElementById('sidebar-user-role');
    const avatarEl = document.getElementById('sidebar-user-avatar');
    const adminNav = document.getElementById('admin-nav-section');
    const mobileAdminNav = document.getElementById('mobile-admin-nav');

    if (nameEl) nameEl.textContent = user.displayName;
    if (roleEl) roleEl.textContent = I18n.t(user.role === 'admin' ? 'role_admin' : 'role_staff');
    if (avatarEl) avatarEl.textContent = Auth.getInitials();
    if (adminNav) adminNav.style.display = user.role === 'admin' ? 'block' : 'none';
    if (mobileAdminNav) mobileAdminNav.style.display = user.role === 'admin' ? 'flex' : 'none';
  }

  return { render, afterRender };
})();

window.LoginPage = LoginPage;
