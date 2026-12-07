// ============================================
// PRE-ORDERS PAGE — Staff & Admin View
// Shows who ordered which stock and how much
// ============================================

const PreordersPage = (() => {

  async function render() {
    const preorders = await appDb.preorders.toArray();
    const products = await appDb.products.toArray();
    const productMap = {};
    products.forEach(p => productMap[p.id] = p);

    const canDelete = Auth.hasPermission('delete_preorder');

    // Sort newest first
    preorders.sort((a, b) => b.id - a.id);

    // Aggregate active stock needed by product
    const activeOrders = preorders.filter(o => o.status !== 'completed' && o.status !== 'cancelled');
    const stockDemand = {};
    activeOrders.forEach(o => {
      (o.items || []).forEach(item => {
        if (!stockDemand[item.productId]) {
          const p = productMap[item.productId];
          stockDemand[item.productId] = {
            name: item.name,
            unit: item.unit || p?.unit || 'pcs',
            currentStock: p ? p.quantity : 0,
            totalOrdered: 0,
            buyers: []
          };
        }
        stockDemand[item.productId].totalOrdered += item.qty;
        stockDemand[item.productId].buyers.push(`${o.customerName} (×${I18n.formatNumber(item.qty)})`);
      });
    });

    const demandEntries = Object.values(stockDemand);
    const demandHtml = demandEntries.length > 0 ? `
      <div class="card" style="margin-bottom:24px;">
        <div class="card-header">
          <div class="card-title">🏭 <span data-i18n="stock_needed_summary">${I18n.t('stock_needed_summary')}</span></div>
        </div>
        <div class="preorder-demand-grid">
          ${demandEntries.map(d => {
            const shortBy = Math.max(0, d.totalOrdered - d.currentStock);
            const unitStr = I18n.t('unit_' + d.unit);
            return `
              <div class="demand-card">
                <div class="demand-card-top">
                  <strong>${d.name}</strong>
                  ${shortBy > 0
                    ? `<span class="badge badge-danger">${I18n.t('short_by')}: ${I18n.formatNumber(shortBy)} ${unitStr}</span>`
                    : `<span class="badge badge-success">✓ ${I18n.t('in_stock')}</span>`
                  }
                </div>
                <div class="demand-card-nums">
                  <span>${I18n.t('total_ordered')}: <strong>${I18n.formatNumber(d.totalOrdered)} ${unitStr}</strong></span>
                  <span>${I18n.t('current_stock')}: <strong>${I18n.formatNumber(d.currentStock)} ${unitStr}</strong></span>
                </div>
                <div class="demand-card-buyers">${d.buyers.join(' · ')}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    let rowsHtml = '';
    if (preorders.length === 0) {
      rowsHtml = `<tr><td colspan="6" class="table-empty"><div class="table-empty-icon">⏳</div><span data-i18n="no_preorders">${I18n.t('no_preorders')}</span></td></tr>`;
    } else {
      rowsHtml = preorders.map(o => {
        const itemsList = (o.items || []).map(i =>
          `<div><strong>${i.name}</strong> × ${I18n.formatNumber(i.qty)} <span class="text-muted">${I18n.t('unit_' + (i.unit || 'pcs'))}</span></div>`
        ).join('');

        return `
          <tr data-status="${o.status}">
            <td data-label="${I18n.t('bill_no')}">
              <strong>${o.orderNo}</strong>
              <div class="text-muted" style="font-size:0.78rem;">${I18n.formatDate(o.date)}</div>
            </td>
            <td data-label="${I18n.t('ordered_by')}">
              <strong>${o.customerName}</strong>
              <div class="text-muted" style="font-size:0.78rem;">📞 ${o.phone || '-'}</div>
              ${o.address ? `<div class="text-muted" style="font-size:0.78rem;">📍 ${o.address}</div>` : ''}
              ${o.notes ? `<div class="text-muted" style="font-size:0.75rem;font-style:italic;">"${o.notes}"</div>` : ''}
            </td>
            <td data-label="${I18n.t('items_and_qty')}">${itemsList}</td>
            <td data-label="${I18n.t('total_amount')}"><strong>${I18n.formatCurrencyShort(o.totalAmount)}</strong></td>
            <td data-label="${I18n.t('status')}">${getStatusBadge(o.status)}</td>
            <td data-label="">
              <div class="product-actions" style="flex-wrap:wrap;">
                ${o.status === 'pending' ? `
                  <button class="btn btn-secondary btn-sm" data-action="po-status" data-id="${o.id}" data-next="in_production">
                    🏭 <span data-i18n="btn_start_making">${I18n.t('btn_start_making')}</span>
                  </button>
                ` : ''}
                ${o.status === 'in_production' ? `
                  <button class="btn btn-success btn-sm" data-action="po-status" data-id="${o.id}" data-next="ready">
                    ✅ <span data-i18n="btn_mark_ready">${I18n.t('btn_mark_ready')}</span>
                  </button>
                ` : ''}
                ${o.status !== 'completed' ? `
                  <button class="btn btn-primary btn-sm" data-action="po-convert" data-id="${o.id}">
                    🧾 <span data-i18n="btn_convert_bill">${I18n.t('btn_convert_bill')}</span>
                  </button>
                ` : ''}
                ${canDelete ? `
                  <button class="btn btn-danger btn-sm" data-action="po-delete" data-id="${o.id}">🗑️</button>
                ` : ''}
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    return `
      <div class="page-header">
        <div class="page-header-left">
          <h2 data-i18n="preorders_title">${I18n.t('preorders_title')}</h2>
          <p data-i18n="preorders_subtitle">${I18n.t('preorders_subtitle')}</p>
        </div>
        <div class="page-header-actions">
          <a href="#/buyer" class="btn btn-secondary btn-sm">
            <span>🛒</span> <span data-i18n="buyer_portal_btn">${I18n.t('buyer_portal_btn')}</span>
          </a>
        </div>
      </div>

      ${demandHtml}

      <div class="actions-row">
        <div class="search-bar">
          <span class="search-bar-icon">🔍</span>
          <input type="text" class="form-input" id="preorder-search" data-i18n="search_customers" placeholder="Search...">
        </div>
        <div class="filter-tabs">
          <button class="filter-tab active" data-po-filter="all" data-i18n="filter_all">All</button>
          <button class="filter-tab" data-po-filter="pending" data-i18n="preorder_status_pending">Pending</button>
          <button class="filter-tab" data-po-filter="in_production" data-i18n="preorder_status_in_production">Making</button>
          <button class="filter-tab" data-po-filter="ready" data-i18n="preorder_status_ready">Ready</button>
          <button class="filter-tab" data-po-filter="completed" data-i18n="preorder_status_completed">Completed</button>
        </div>
      </div>

      <div class="card">
        <div class="table-container">
          <table class="data-table responsive-cards">
            <thead>
              <tr>
                <th data-i18n="bill_no">Order</th>
                <th data-i18n="ordered_by">Ordered By</th>
                <th data-i18n="items_and_qty">Items & Quantity</th>
                <th data-i18n="total_amount">Total</th>
                <th data-i18n="status">Status</th>
                <th data-i18n="actions">Actions</th>
              </tr>
            </thead>
            <tbody id="preorders-tbody">
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function afterRender() {
    const container = document.getElementById('page-container');
    if (!container) return;

    container.addEventListener('click', handleClick);

    document.getElementById('preorder-search')?.addEventListener('input', applyFilters);
    container.querySelectorAll('[data-po-filter]').forEach(tab => {
      tab.addEventListener('click', () => {
        container.querySelectorAll('[data-po-filter]').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        applyFilters();
      });
    });
  }

  async function handleClick(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = parseInt(btn.dataset.id);

    if (action === 'po-status') {
      const nextStatus = btn.dataset.next;
      await appDb.preorders.update(id, { status: nextStatus, syncStatus: 'pending', updatedAt: new Date().toISOString() });
      await dbHelpers.addToSyncQueue('update', 'preorders', id);
      Toast.success(I18n.t('preorder_updated'));
      Sync.updatePendingCount();
      Router.navigate(window.location.hash);
      return;
    }

    if (action === 'po-convert') {
      await convertToBill(id);
      return;
    }

    if (action === 'po-delete') {
      const ok = await Confirm.show(I18n.t('confirm_delete_msg'), {
        title: I18n.t('confirm_delete_title'),
        confirmText: I18n.t('delete'),
        variant: 'danger'
      });
      if (!ok) return;
      await appDb.preorders.delete(id);
      await dbHelpers.addToSyncQueue('delete', 'preorders', id);
      Toast.success(I18n.t('success_product_deleted'));
      Sync.updatePendingCount();
      Router.navigate(window.location.hash);
    }
  }

  async function convertToBill(preorderId) {
    const po = await appDb.preorders.get(preorderId);
    if (!po) return;

    // Find matching customer by phone or name, or create one automatically
    const customers = await appDb.customers.toArray();
    let matched = customers.find(c =>
      (po.phone && c.phone && c.phone.trim() === po.phone.trim()) ||
      c.name.trim().toLowerCase() === (po.customerName || '').trim().toLowerCase()
    );

    if (!matched) {
      const custId = await appDb.customers.add({
        name: po.customerName,
        phone: po.phone || '',
        panNo: '',
        address: po.address || '',
        isFrequent: false,
        syncStatus: 'pending',
        updatedAt: new Date().toISOString()
      });
      await dbHelpers.addToSyncQueue('create', 'customers', custId);
      matched = { id: custId };
    }

    window.location.hash = `#/transactions?new=1&preorder=${preorderId}&customer=${matched.id}`;
  }

  function applyFilters() {
    const query = (document.getElementById('preorder-search')?.value || '').toLowerCase();
    const filter = document.querySelector('[data-po-filter].active')?.dataset.poFilter || 'all';
    document.querySelectorAll('#preorders-tbody tr').forEach(row => {
      if (!row.dataset.status) return;
      const matchText = row.textContent.toLowerCase().includes(query);
      const matchStatus = filter === 'all' || row.dataset.status === filter;
      row.style.display = matchText && matchStatus ? '' : 'none';
    });
  }

  function getStatusBadge(status) {
    const map = {
      pending: { cls: 'badge-warning', key: 'preorder_status_pending' },
      in_production: { cls: 'badge-primary', key: 'preorder_status_in_production' },
      ready: { cls: 'badge-success', key: 'preorder_status_ready' },
      completed: { cls: 'badge-neutral', key: 'preorder_status_completed' }
    };
    const s = map[status] || map.pending;
    return `<span class="badge ${s.cls}"><span class="badge-dot"></span><span data-i18n="${s.key}">${I18n.t(s.key)}</span></span>`;
  }

  return { render, afterRender };
})();

window.PreordersPage = PreordersPage;
