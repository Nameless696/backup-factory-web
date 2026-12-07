// ============================================
// BUYER PORTAL — Customer Product Catalog,
// Order & Pre-Order (No Login Required)
// ============================================

const BuyerPage = (() => {
  let cart = {}; // { [productId]: qty }
  let activeTab = 'catalog'; // 'catalog' | 'track'
  let activeCategory = 'all';
  let searchQuery = '';
  let lastSubmittedOrder = null;

  async function render() {
    const products = await appDb.products.toArray();
    const lang = I18n.getLang();
    const switchLabel = lang === 'en' ? 'नेपाली' : 'English';
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const themeIcon = currentTheme === 'dark' ? '☀️' : '🌙';

    const categories = ['all', 'pipes', 'containers', 'sheets', 'bags', 'bottles', 'other'];
    const categoryChips = categories.map(cat => `
      <button type="button" class="date-chip ${activeCategory === cat ? 'active' : ''}" data-buyer-cat="${cat}">
        ${cat === 'all' ? I18n.t('all') : I18n.t('category_' + cat)}
      </button>
    `).join('');

    const filteredProducts = products.filter(p => {
      const catOk = activeCategory === 'all' || p.category === activeCategory;
      const searchOk = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase());
      return catOk && searchOk;
    });

    const productCardsHtml = filteredProducts.length === 0
      ? `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">📦</div><div class="empty-state-title" data-i18n="no_results">${I18n.t('no_results')}</div></div>`
      : filteredProducts.map(p => {
          const inCart = cart[p.id] || 0;
          const isOut = p.quantity <= 0;
          const isLow = p.quantity > 0 && p.quantity <= 10;
          const unitLabel = I18n.t('unit_' + p.unit);
          const DEFAULT_ICONS = { pipes: '🚰', containers: '🪣', sheets: '🧻', bags: '🛍️', bottles: '🧴', other: '⚙️' };
          const icon = p.icon || DEFAULT_ICONS[p.category] || '📦';
          const visualHtml = p.photo
            ? `<div class="bpc-visual has-photo"><img src="${p.photo}" alt="${p.name}"></div>`
            : `<div class="bpc-visual"><span>${icon}</span></div>`;

          let stockBadge = `<span class="badge badge-success">✓ ${I18n.t('in_stock')}: ${I18n.formatNumber(p.quantity)} ${unitLabel}</span>`;
          if (isOut) {
            stockBadge = `<span class="badge badge-warning">⏳ <span data-i18n="preorder_only_badge">${I18n.t('preorder_only_badge')}</span></span>`;
          } else if (isLow) {
            stockBadge = `<span class="badge badge-warning">⚠️ ${I18n.formatNumber(p.quantity)} ${unitLabel} ${I18n.t('low_stock_preorder_hint')}</span>`;
          }

          return `
            <div class="buyer-product-card animate-stagger ${inCart > 0 ? 'in-cart' : ''}">
              ${visualHtml}
              <div class="bpc-top">
                <span class="badge badge-neutral" style="font-size:0.72rem;">${I18n.t('category_' + p.category)}</span>
                ${stockBadge}
              </div>
              <h3 class="bpc-name">${p.name}</h3>
              <div class="bpc-price">
                <strong>${I18n.formatCurrencyShort(p.price)}</strong>
                <span>/ ${unitLabel}</span>
              </div>
              <div class="bpc-actions">
                <div class="bpc-stepper">
                  <button type="button" class="btn-qty-chip" data-buyer-dec="${p.id}">−</button>
                  <input type="number" class="form-input bpc-qty-input" data-buyer-qty="${p.id}" min="0" value="${inCart}">
                  <button type="button" class="btn-qty-chip" data-buyer-inc="${p.id}">+</button>
                </div>
                <button type="button" class="btn ${isOut ? 'btn-warning' : 'btn-primary'} btn-sm" data-buyer-add="${p.id}">
                  ${isOut ? `⏳ ${I18n.t('preorder_btn')}` : `+ ${I18n.t('add_to_order')}`}
                </button>
              </div>
            </div>
          `;
        }).join('');

    return `
      <div class="buyer-shell">
        <header class="buyer-topbar">
          <div class="buyer-brand">
            <div class="sidebar-logo" style="width:42px;height:42px;font-size:1.1rem;">NP</div>
            <div>
              <h1 data-i18n="app_name">${I18n.t('app_name')}</h1>
              <p data-i18n="buyer_portal_subtitle">${I18n.t('buyer_portal_subtitle')}</p>
            </div>
          </div>
          <div class="buyer-topbar-actions">
            <button type="button" class="topbar-btn lang-toggle" id="btn-buyer-lang">${switchLabel}</button>
            <button type="button" class="topbar-btn" id="btn-buyer-theme">${themeIcon}</button>
            <a href="#/login" class="btn btn-secondary btn-sm">
              <span>🔐</span> <span data-i18n="back_to_staff_login">${I18n.t('back_to_staff_login')}</span>
            </a>
          </div>
        </header>

        <main class="buyer-main">
          <!-- Clear Pre-Order Lead Time Notice -->
          <div class="preorder-notice-banner">
            <div class="pnb-icon">⏳</div>
            <div class="pnb-text">
              <strong data-i18n="preorder_lead_time_title">${I18n.t('preorder_lead_time_title')}</strong>
              <p data-i18n="preorder_lead_time_msg">${I18n.t('preorder_lead_time_msg')}</p>
            </div>
          </div>

          <div class="buyer-tabs-bar">
            <div class="filter-tabs">
              <button type="button" class="filter-tab ${activeTab === 'catalog' ? 'active' : ''}" data-buyer-tab="catalog">
                🛒 <span data-i18n="buyer_tab_catalog">${I18n.t('buyer_tab_catalog')}</span>
              </button>
              <button type="button" class="filter-tab ${activeTab === 'track' ? 'active' : ''}" data-buyer-tab="track">
                📋 <span data-i18n="buyer_tab_track">${I18n.t('buyer_tab_track')}</span>
              </button>
            </div>
          </div>

          ${activeTab === 'catalog' ? `
            <div class="buyer-catalog-layout">
              <div class="buyer-catalog-left">
                <div class="actions-row" style="margin-bottom:14px;">
                  <div class="search-bar" style="max-width:100%;">
                    <span class="search-bar-icon">🔍</span>
                    <input type="text" class="form-input" id="buyer-search" value="${searchQuery.replace(/"/g, '&quot;')}" data-i18n="search_products" placeholder="${I18n.t('search_products')}">
                  </div>
                </div>
                <div class="date-filter-row" style="margin-bottom:18px;">
                  ${categoryChips}
                </div>
                <div class="buyer-products-grid" id="buyer-products-grid">
                  ${productCardsHtml}
                </div>
              </div>

              <aside class="buyer-cart-panel">
                <div class="card buyer-cart-card" id="buyer-cart-card">
                  ${renderCartContent(products)}
                </div>
              </aside>
            </div>
          ` : await renderTrackTab()}
        </main>
      </div>
    `;
  }

  function renderCartContent(products) {
    const productMap = {};
    products.forEach(p => productMap[p.id] = p);

    const cartEntries = Object.entries(cart)
      .map(([id, qty]) => ({ product: productMap[parseInt(id)], qty }))
      .filter(e => e.product && e.qty > 0);

    if (cartEntries.length === 0) {
      return `
        <h3 class="card-title" style="margin-bottom:12px;">🧾 <span data-i18n="your_order">${I18n.t('your_order')}</span></h3>
        <div class="empty-state" style="padding:28px 10px;">
          <div class="empty-state-icon" style="font-size:2.2rem;">🛒</div>
          <div class="empty-state-text" data-i18n="order_empty">${I18n.t('order_empty')}</div>
        </div>
      `;
    }

    let grandTotal = 0;
    let needsProductionTime = false;

    const itemsHtml = cartEntries.map(({ product, qty }) => {
      const lineTotal = product.price * qty;
      grandTotal += lineTotal;
      if (product.quantity <= 0 || qty > product.quantity) {
        needsProductionTime = true;
      }
      const isPreorderItem = product.quantity <= 0 || qty > product.quantity;
      return `
        <div class="buyer-cart-item">
          <div class="bci-info">
            <div class="bci-name">${product.name}</div>
            <div class="bci-meta">
              ${I18n.formatNumber(qty)} ${I18n.t('unit_' + product.unit)} × ${I18n.formatCurrencyShort(product.price)}
              ${isPreorderItem ? `<span class="badge badge-warning" style="padding:1px 6px;font-size:0.68rem;">⏳ ${I18n.t('preorder_btn')}</span>` : ''}
            </div>
          </div>
          <div class="bci-right">
            <strong>${I18n.formatCurrencyShort(lineTotal)}</strong>
            <button type="button" class="btn-remove-item" data-buyer-remove="${product.id}">✕</button>
          </div>
        </div>
      `;
    }).join('');

    const savedName = localStorage.getItem('buyer_last_name') || '';
    const savedPhone = localStorage.getItem('buyer_last_phone') || '';
    const savedAddress = localStorage.getItem('buyer_last_address') || '';

    return `
      <h3 class="card-title" style="margin-bottom:14px;">🧾 <span data-i18n="your_order">${I18n.t('your_order')}</span></h3>
      <div class="buyer-cart-items">${itemsHtml}</div>

      <div class="bill-summary-row total" style="margin-bottom:14px;">
        <span data-i18n="estimated_total">${I18n.t('estimated_total')}</span>
        <span>${I18n.formatCurrencyShort(grandTotal)}</span>
      </div>

      ${needsProductionTime ? `
        <div class="buyer-time-warning">
          <span>⏳</span>
          <span data-i18n="preorder_time_warning">${I18n.t('preorder_time_warning')}</span>
        </div>
      ` : ''}

      <form id="buyer-order-form" style="margin-top:14px;">
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label"><span data-i18n="buyer_your_name">${I18n.t('buyer_your_name')}</span> <span style="color:var(--danger-500);">*</span></label>
          <input type="text" class="form-input" id="buyer-name" value="${savedName.replace(/"/g, '&quot;')}" required>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label"><span data-i18n="buyer_phone">${I18n.t('buyer_phone')}</span> <span style="color:var(--danger-500);">*</span></label>
          <input type="tel" class="form-input" id="buyer-phone" value="${savedPhone.replace(/"/g, '&quot;')}" required>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label" data-i18n="customer_address">${I18n.t('customer_address')}</label>
          <input type="text" class="form-input" id="buyer-address" value="${savedAddress.replace(/"/g, '&quot;')}">
        </div>
        <div class="form-group" style="margin-bottom:16px;">
          <label class="form-label" data-i18n="buyer_notes">${I18n.t('buyer_notes')}</label>
          <input type="text" class="form-input" id="buyer-notes">
        </div>
        <button type="submit" class="btn btn-primary btn-lg" id="btn-submit-preorder" style="width:100%;">
          <span>⏳</span> <span data-i18n="submit_preorder">${I18n.t('submit_preorder')}</span>
        </button>
      </form>
    `;
  }

  async function renderTrackTab() {
    const phone = (localStorage.getItem('buyer_last_phone') || '').trim();
    const allPreorders = await appDb.preorders.toArray();
    const matching = phone
      ? allPreorders.filter(o => (o.phone || '').includes(phone)).sort((a, b) => b.id - a.id)
      : [];

    let listHtml = '';
    if (lastSubmittedOrder) {
      listHtml += `
        <div class="card animate-stagger" style="margin-bottom:18px;border:2px solid var(--success-500);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px;">
            <strong style="color:var(--success-600);font-size:1.1rem;">✅ <span data-i18n="order_confirmed_title">${I18n.t('order_confirmed_title')}</span> (${lastSubmittedOrder.orderNo})</strong>
            <button type="button" class="btn btn-whatsapp btn-sm" data-wa-order-id="${lastSubmittedOrder.id}">
              📲 <span data-i18n="send_factory_whatsapp">${I18n.t('send_factory_whatsapp')}</span>
            </button>
          </div>
          <p style="font-size:0.85rem;color:var(--text-secondary);" data-i18n="preorder_lead_time_msg">${I18n.t('preorder_lead_time_msg')}</p>
        </div>
      `;
    }

    if (phone && matching.length === 0) {
      listHtml += `<div class="empty-state"><div class="empty-state-icon">📋</div><div class="empty-state-title" data-i18n="no_orders_found">${I18n.t('no_orders_found')}</div></div>`;
    } else if (matching.length > 0) {
      listHtml += matching.map(o => {
        const itemsText = (o.items || []).map(i => `${i.name} × ${I18n.formatNumber(i.qty)} ${I18n.t('unit_' + (i.unit || 'pcs'))}`).join(', ');
        return `
          <div class="card animate-stagger" style="margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
              <div>
                <strong style="font-size:1.05rem;">${o.orderNo}</strong>
                <span class="text-muted" style="margin-left:8px;font-size:0.85rem;">${I18n.formatDate(o.date)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                ${getStatusBadge(o.status)}
                <button type="button" class="btn btn-whatsapp btn-sm" data-wa-order-id="${o.id}">
                  📲 <span data-i18n="send_factory_whatsapp">${I18n.t('send_factory_whatsapp')}</span>
                </button>
              </div>
            </div>
            <div style="font-size:0.95rem;margin-bottom:6px;">${itemsText}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:0.85rem;color:var(--text-secondary);">
              <span>${o.customerName} (${o.phone})</span>
              <strong style="color:var(--text-primary);">${I18n.t('estimated_total')}: ${I18n.formatCurrencyShort(o.totalAmount)}</strong>
            </div>
            ${o.status === 'pending' || o.status === 'in_production' ? `
              <div class="buyer-time-warning" style="margin-top:10px;margin-bottom:0;">
                <span>⏳</span>
                <span data-i18n="preorder_lead_time_msg">${I18n.t('preorder_lead_time_msg')}</span>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    return `
      <div class="card" style="margin-bottom:20px;">
        <div class="actions-row" style="margin-bottom:0;">
          <div class="search-bar" style="max-width:460px;">
            <span class="search-bar-icon">📞</span>
            <input type="tel" class="form-input" id="buyer-track-phone" value="${phone.replace(/"/g, '&quot;')}" data-i18n="track_phone_placeholder" placeholder="${I18n.t('track_phone_placeholder')}">
          </div>
          <button type="button" class="btn btn-primary" id="btn-buyer-track-search" data-i18n="search_orders">${I18n.t('search_orders')}</button>
        </div>
      </div>
      <div id="buyer-track-results">${listHtml}</div>
    `;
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

  function afterRender() {
    const root = document.getElementById('login-layout');
    if (!root) return;

    // Language & Theme buttons
    document.getElementById('btn-buyer-lang')?.addEventListener('click', () => {
      I18n.setLanguage(I18n.getLang() === 'en' ? 'ne' : 'en');
      Router.navigate('#/buyer');
    });

    document.getElementById('btn-buyer-theme')?.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('app_theme', next);
      const btn = document.getElementById('btn-buyer-theme');
      if (btn) btn.textContent = next === 'dark' ? '☀️' : '🌙';
    });

    // Tabs
    root.querySelectorAll('[data-buyer-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.buyerTab;
        Router.navigate('#/buyer');
      });
    });

    // Category chips
    root.querySelectorAll('[data-buyer-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.buyerCat;
        Router.navigate('#/buyer');
      });
    });

    // Search products
    const searchInput = document.getElementById('buyer-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        // Filter visible cards smoothly without losing input focus
        root.querySelectorAll('.buyer-product-card').forEach(card => {
          const name = card.querySelector('.bpc-name')?.textContent.toLowerCase() || '';
          card.style.display = name.includes(searchQuery.toLowerCase()) ? '' : 'none';
        });
      });
    }

    // Quantity steppers & Add buttons
    root.querySelectorAll('[data-buyer-inc]').forEach(btn => {
      btn.addEventListener('click', () => adjustQty(parseInt(btn.dataset.buyerInc), 1));
    });
    root.querySelectorAll('[data-buyer-dec]').forEach(btn => {
      btn.addEventListener('click', () => adjustQty(parseInt(btn.dataset.buyerDec), -1));
    });
    root.querySelectorAll('[data-buyer-add]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.buyerAdd);
        if (!cart[id] || cart[id] <= 0) cart[id] = 1;
        refreshCart();
      });
    });
    root.querySelectorAll('[data-buyer-qty]').forEach(inp => {
      inp.addEventListener('change', () => {
        const id = parseInt(inp.dataset.buyerQty);
        const val = Math.max(0, parseInt(inp.value) || 0);
        cart[id] = val;
        refreshCart();
      });
    });

    bindCartEvents();

    // Track orders button & WhatsApp send order buttons
    document.getElementById('btn-buyer-track-search')?.addEventListener('click', () => {
      const phone = document.getElementById('buyer-track-phone')?.value.trim() || '';
      localStorage.setItem('buyer_last_phone', phone);
      Router.navigate('#/buyer');
    });

    root.querySelectorAll('[data-wa-order-id]').forEach(btn => {
      btn.addEventListener('click', () => sendOrderToFactoryWhatsApp(parseInt(btn.dataset.waOrderId)));
    });
  }

  async function sendOrderToFactoryWhatsApp(orderId) {
    const o = await appDb.preorders.get(orderId);
    if (!o) return;
    const items = (o.items || []).map(i => `- ${i.name} × ${i.qty} ${I18n.t('unit_' + (i.unit || 'pcs'))} = Rs.${i.total}`).join('%0A');
    const text = `*${I18n.t('app_name')} - Pre-Order (${o.orderNo})*%0A${I18n.t('date')}: ${o.date}%0A${I18n.t('buyer_name')}: ${o.customerName}%0A${I18n.t('phone')}: ${o.phone}%0A${o.address ? `${I18n.t('customer_address')}: ${o.address}%0A` : ''}%0A${items}%0A%0A*${I18n.t('estimated_total')}: Rs.${o.totalAmount}*${o.notes ? `%0ANote: ${o.notes}` : ''}`;
    const rawWa = (localStorage.getItem('factory_whatsapp') || '').replace(/\D/g, '');
    const waPhone = rawWa.length === 10 && (rawWa.startsWith('98') || rawWa.startsWith('97')) ? `977${rawWa}` : rawWa;
    const url = waPhone ? `https://wa.me/${waPhone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank');
  }

  async function adjustQty(productId, delta) {
    const current = cart[productId] || 0;
    const next = Math.max(0, current + delta);
    cart[productId] = next;
    const inp = document.querySelector(`[data-buyer-qty="${productId}"]`);
    if (inp) inp.value = next;
    await refreshCart();
  }

  async function refreshCart() {
    const card = document.getElementById('buyer-cart-card');
    if (!card) return;
    const products = await appDb.products.toArray();
    card.innerHTML = renderCartContent(products);
    I18n.translatePage();
    bindCartEvents();
  }

  function bindCartEvents() {
    document.querySelectorAll('[data-buyer-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.dataset.buyerRemove);
        delete cart[id];
        const inp = document.querySelector(`[data-buyer-qty="${id}"]`);
        if (inp) inp.value = 0;
        refreshCart();
      });
    });

    const form = document.getElementById('buyer-order-form');
    if (form) {
      form.addEventListener('submit', submitPreorder);
    }
  }

  async function submitPreorder(e) {
    e.preventDefault();
    const submitBtn = document.getElementById('btn-submit-preorder');
    setButtonLoading(submitBtn, true);

    const customerName = document.getElementById('buyer-name')?.value.trim();
    const phone = document.getElementById('buyer-phone')?.value.trim();
    const address = document.getElementById('buyer-address')?.value.trim() || '';
    const notes = document.getElementById('buyer-notes')?.value.trim() || '';

    if (!customerName || !phone) {
      Toast.warning(I18n.t('error_fill_required'));
      setButtonLoading(submitBtn, false);
      return;
    }

    const products = await appDb.products.toArray();
    const productMap = {};
    products.forEach(p => productMap[p.id] = p);

    const items = Object.entries(cart)
      .map(([id, qty]) => {
        const p = productMap[parseInt(id)];
        if (!p || qty <= 0) return null;
        return {
          productId: p.id,
          name: p.name,
          qty,
          unit: p.unit,
          price: p.price,
          total: p.price * qty
        };
      })
      .filter(Boolean);

    if (items.length === 0) {
      Toast.warning(I18n.t('error_add_items'));
      setButtonLoading(submitBtn, false);
      return;
    }

    const totalAmount = items.reduce((sum, i) => sum + i.total, 0);
    const orderNo = await dbHelpers.generatePreorderNo();
    const today = new Date().toISOString().split('T')[0];

    const newOrder = {
      orderNo,
      date: today,
      customerName,
      phone,
      address,
      items,
      totalAmount,
      notes,
      status: 'pending',
      syncStatus: 'pending',
      updatedAt: new Date().toISOString()
    };
    const id = await appDb.preorders.add(newOrder);
    await dbHelpers.addToSyncQueue('create', 'preorders', id);
    lastSubmittedOrder = { ...newOrder, id };

    localStorage.setItem('buyer_last_name', customerName);
    localStorage.setItem('buyer_last_phone', phone);
    localStorage.setItem('buyer_last_address', address);

    cart = {};
    setButtonLoading(submitBtn, false);
    Toast.success(`${orderNo} — ${I18n.t('preorder_submitted')}`);
    activeTab = 'track';
    Router.navigate('#/buyer');
  }

  return { render, afterRender };
})();

window.BuyerPage = BuyerPage;
