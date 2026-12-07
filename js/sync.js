// ============================================
// SYNC ENGINE — Online/Offline + Supabase REST Sync
// ============================================

const Sync = (() => {
  function init() {
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    updateStatus();
    updatePendingCount();
  }

  function updateStatus() {
    const isOnline = navigator.onLine;
    const statusEl = document.getElementById('sync-status');
    const bannerEl = document.getElementById('offline-banner');
    const textEl = statusEl?.querySelector('.sync-text');

    if (statusEl) {
      statusEl.className = `sync-status ${isOnline ? 'online' : 'offline'}`;
    }
    if (textEl) {
      textEl.setAttribute('data-i18n', isOnline ? 'sync_online' : 'sync_offline');
      textEl.textContent = I18n.t(isOnline ? 'sync_online' : 'sync_offline');
    }

    if (!isOnline && bannerEl) {
      bannerEl.classList.add('visible');
    } else if (bannerEl) {
      bannerEl.classList.remove('visible');
    }

    updatePendingCount();
  }

  async function updatePendingCount() {
    try {
      const count = await appDb.syncQueue.count();
      const pendingEl = document.getElementById('sync-pending-count');
      if (pendingEl) {
        if (count > 0) {
          pendingEl.textContent = `${I18n.formatNumber(count)} ${I18n.t('sync_pending')}`;
          pendingEl.style.display = 'inline';
        } else {
          pendingEl.style.display = 'none';
        }
      }
    } catch (e) {
      // DB not ready yet
    }
  }

  async function syncNow() {
    const sbUrl = (localStorage.getItem('supabase_url') || '').trim().replace(/\/+$/, '');
    const sbKey = (localStorage.getItem('supabase_key') || '').trim();

    if (!sbUrl || !sbKey) {
      // Offline-first local mode without cloud configured
      Toast.info(I18n.t('sync_local_only'));
      return;
    }

    if (!navigator.onLine) {
      Toast.warning(I18n.t('sync_offline'));
      return;
    }

    try {
      const headers = {
        apikey: sbKey,
        Authorization: `Bearer ${sbKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates'
      };

      const queue = await appDb.syncQueue.toArray();
      for (const item of queue) {
        const table = item.table;
        if (!['products', 'customers', 'transactions', 'preorders'].includes(table)) continue;

        if (item.operation === 'delete') {
          const res = await fetch(`${sbUrl}/rest/v1/${table}?id=eq.${item.recordId}`, {
            method: 'DELETE',
            headers
          });
          if (!res.ok) throw new Error(`HTTP ${res.status} deleting ${table}`);
        } else {
          const record = await appDb[table].get(item.recordId);
          if (record) {
            const res = await fetch(`${sbUrl}/rest/v1/${table}`, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                id: record.id,
                data: record,
                updated_at: record.updatedAt || new Date().toISOString()
              })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status} syncing ${table}`);
          }
        }
      }

      // Pull latest rows from Supabase to keep devices in sync
      for (const table of ['products', 'customers', 'transactions', 'preorders']) {
        const res = await fetch(`${sbUrl}/rest/v1/${table}?select=data`, { headers });
        if (res.ok) {
          const rows = await res.json();
          const items = rows.map(r => r.data).filter(Boolean);
          if (items.length > 0) {
            await appDb[table].bulkPut(items.map(rec => ({ ...rec, syncStatus: 'synced' })));
          }
        }
      }

      await appDb.syncQueue.clear();
      await appDb.transactions.toCollection().modify({ syncStatus: 'synced' });
      await appDb.customers.toCollection().modify({ syncStatus: 'synced' });
      await appDb.products.toCollection().modify({ syncStatus: 'synced' });
      await appDb.preorders.toCollection().modify({ syncStatus: 'synced' });

      updatePendingCount();
      Toast.success(I18n.t('sync_success'));
      Router.navigate(window.location.hash);
    } catch (e) {
      Toast.error('Sync failed: ' + e.message);
    }
  }

  return { init, updateStatus, updatePendingCount, syncNow };
})();

window.Sync = Sync;
