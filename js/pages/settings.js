// ============================================
// ADMIN SETTINGS, BACKUP & CLOUD SYNC PAGE
// ============================================

const SettingsPage = (() => {

  async function render() {
    const waNumber = localStorage.getItem('factory_whatsapp') || '';
    const sbUrl = localStorage.getItem('supabase_url') || '';
    const sbKey = localStorage.getItem('supabase_key') || '';

    const [prodCount, custCount, txCount, poCount] = await Promise.all([
      appDb.products.count(),
      appDb.customers.count(),
      appDb.transactions.count(),
      appDb.preorders.count()
    ]);

    return `
      <div class="page-header">
        <div class="page-header-left">
          <h2 data-i18n="settings_title">${I18n.t('settings_title')}</h2>
          <p data-i18n="settings_subtitle">${I18n.t('settings_subtitle')}</p>
        </div>
      </div>

      <div class="settings-grid">
        <!-- 1. Data Backup & Restore -->
        <div class="card animate-stagger">
          <h3 class="card-title" style="margin-bottom:6px;">💾 <span data-i18n="backup_section">${I18n.t('backup_section')}</span></h3>
          <p class="card-subtitle" style="margin-bottom:16px;" data-i18n="backup_desc">${I18n.t('backup_desc')}</p>

          <div class="settings-stats-strip">
            <span>📦 ${I18n.formatNumber(prodCount)} ${I18n.t('nav_stock')}</span>
            <span>👥 ${I18n.formatNumber(custCount)} ${I18n.t('nav_customers')}</span>
            <span>🧾 ${I18n.formatNumber(txCount)} ${I18n.t('nav_transactions')}</span>
            <span>⏳ ${I18n.formatNumber(poCount)} ${I18n.t('nav_preorders')}</span>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">
            <button type="button" class="btn btn-primary" id="btn-download-backup">
              📥 <span data-i18n="download_backup">${I18n.t('download_backup')}</span>
            </button>
            <label class="btn btn-secondary" style="cursor:pointer;">
              📤 <span data-i18n="restore_backup">${I18n.t('restore_backup')}</span>
              <input type="file" id="input-restore-backup" accept="application/json,.json" style="display:none;">
            </label>
          </div>
        </div>

        <!-- 2. Factory WhatsApp Number -->
        <div class="card animate-stagger">
          <h3 class="card-title" style="margin-bottom:6px;">📲 <span data-i18n="whatsapp_section">${I18n.t('whatsapp_section')}</span></h3>
          <p class="card-subtitle" style="margin-bottom:16px;" data-i18n="whatsapp_desc">${I18n.t('whatsapp_desc')}</p>

          <div class="form-group">
            <label class="form-label" data-i18n="phone">${I18n.t('phone')}</label>
            <input type="tel" class="form-input" id="setting-factory-wa" value="${waNumber.replace(/"/g, '&quot;')}" placeholder="97798XXXXXXXX">
          </div>
          <button type="button" class="btn btn-success" id="btn-save-wa">
            ✓ <span data-i18n="save_settings">${I18n.t('save_settings')}</span>
          </button>
        </div>

        <!-- 3. Cloud Sync (Supabase REST) -->
        <div class="card animate-stagger" style="grid-column:1/-1;">
          <h3 class="card-title" style="margin-bottom:6px;">☁️ <span data-i18n="cloud_sync_section">${I18n.t('cloud_sync_section')}</span></h3>
          <p class="card-subtitle" style="margin-bottom:16px;" data-i18n="cloud_sync_desc">${I18n.t('cloud_sync_desc')}</p>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" data-i18n="supabase_url">${I18n.t('supabase_url')}</label>
              <input type="url" class="form-input" id="setting-supabase-url" value="${sbUrl.replace(/"/g, '&quot;')}" placeholder="https://your-project.supabase.co">
            </div>
            <div class="form-group">
              <label class="form-label" data-i18n="supabase_key">${I18n.t('supabase_key')}</label>
              <input type="password" class="form-input" id="setting-supabase-key" value="${sbKey.replace(/"/g, '&quot;')}" placeholder="eyJhbGciOi...">
            </div>
          </div>

          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btn-save-cloud-sync">
              🔄 <span data-i18n="test_and_sync">${I18n.t('test_and_sync')}</span>
            </button>
          </div>

          <details style="margin-top:16px;">
            <summary style="cursor:pointer;font-size:0.85rem;font-weight:700;color:var(--text-secondary);">Supabase SQL Table Setup (click to expand)</summary>
            <pre class="sql-hint-box">CREATE TABLE products (id BIGINT PRIMARY KEY, data JSONB, updated_at TIMESTAMPTZ);
CREATE TABLE customers (id BIGINT PRIMARY KEY, data JSONB, updated_at TIMESTAMPTZ);
CREATE TABLE transactions (id BIGINT PRIMARY KEY, data JSONB, updated_at TIMESTAMPTZ);
CREATE TABLE preorders (id BIGINT PRIMARY KEY, data JSONB, updated_at TIMESTAMPTZ);</pre>
          </details>
        </div>
      </div>
    `;
  }

  function afterRender() {
    document.getElementById('btn-download-backup')?.addEventListener('click', downloadBackup);
    document.getElementById('input-restore-backup')?.addEventListener('change', restoreBackup);

    document.getElementById('btn-save-wa')?.addEventListener('click', () => {
      const val = document.getElementById('setting-factory-wa')?.value.trim() || '';
      localStorage.setItem('factory_whatsapp', val);
      Toast.success(I18n.t('settings_saved'));
    });

    document.getElementById('btn-save-cloud-sync')?.addEventListener('click', async () => {
      const btn = document.getElementById('btn-save-cloud-sync');
      setButtonLoading(btn, true);
      const url = document.getElementById('setting-supabase-url')?.value.trim().replace(/\/+$/, '') || '';
      const key = document.getElementById('setting-supabase-key')?.value.trim() || '';
      localStorage.setItem('supabase_url', url);
      localStorage.setItem('supabase_key', key);
      await Sync.syncNow();
      setButtonLoading(btn, false);
    });
  }

  async function downloadBackup() {
    const [products, customers, transactions, preorders] = await Promise.all([
      appDb.products.toArray(),
      appDb.customers.toArray(),
      appDb.transactions.toArray(),
      appDb.preorders.toArray()
    ]);

    const payload = {
      app: 'Niranjan Plastic Udyog',
      version: 2,
      exportedAt: new Date().toISOString(),
      products,
      customers,
      transactions,
      preorders
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `niranjan-factory-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    Toast.success(I18n.t('backup_success'));
  }

  async function restoreBackup(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!Array.isArray(data.products) || !Array.isArray(data.customers) || !Array.isArray(data.transactions)) {
        Toast.error('Invalid backup file format');
        return;
      }
      const ok = await Confirm.show(I18n.t('restore_confirm'), {
        title: I18n.t('restore_backup'),
        confirmText: I18n.t('confirm_yes'),
        variant: 'warning'
      });
      if (!ok) {
        e.target.value = '';
        return;
      }

      await appDb.transaction('rw', appDb.products, appDb.customers, appDb.transactions, appDb.preorders, appDb.syncQueue, async () => {
        await appDb.products.clear();
        await appDb.customers.clear();
        await appDb.transactions.clear();
        await appDb.preorders.clear();
        await appDb.syncQueue.clear();
        if (data.products.length) await appDb.products.bulkPut(data.products);
        if (data.customers.length) await appDb.customers.bulkPut(data.customers);
        if (data.transactions.length) await appDb.transactions.bulkPut(data.transactions);
        if (Array.isArray(data.preorders) && data.preorders.length) await appDb.preorders.bulkPut(data.preorders);
      });

      localStorage.setItem('preorders_seeded', '1');
      Sync.updatePendingCount();
      Toast.success(I18n.t('restore_success'));
      Router.navigate('#/dashboard');
    } catch (err) {
      Toast.error('Failed to restore backup: ' + err.message);
    } finally {
      e.target.value = '';
    }
  }

  return { render, afterRender };
})();

window.SettingsPage = SettingsPage;
