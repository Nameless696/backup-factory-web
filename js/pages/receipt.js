// ============================================
// RECEIPT PAGE — Matches Physical Factory Bill
// ============================================

const ReceiptPage = (() => {

  async function render(params) {
    const txId = parseInt(params.id);
    const tx = await appDb.transactions.get(txId);

    if (!tx) {
      return `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <div class="empty-state-title">Receipt not found</div>
          <button class="btn btn-primary" onclick="window.location.hash='#/transactions'" data-i18n="back_to_transactions">← Back</button>
        </div>
      `;
    }

    const customer = await appDb.customers.get(tx.customerId);
    const statusBadge = getStatusBadge(tx.paymentStatus);

    // Build item rows
    const itemRows = (tx.items || []).map((item, idx) => {
      const totalRs = Math.floor(item.total);
      const totalPaisa = Math.round((item.total - totalRs) * 100);
      return `
        <tr>
          <td>${I18n.getLang() === 'ne' ? I18n.toNepaliDigits(idx + 1) : idx + 1}</td>
          <td>${item.name}</td>
          <td style="text-align:center;">${I18n.formatNumber(item.qty)}</td>
          <td style="text-align:right;">${I18n.formatNumber(item.rate)}</td>
          <td class="amount">${I18n.formatNumber(totalRs)}</td>
          <td class="amount">${I18n.formatNumber(totalPaisa).padStart(2, '0')}</td>
        </tr>
      `;
    }).join('');

    // Subtotal / Discount / Delivery splits
    const discount = Number(tx.discount || 0);
    const deliveryCharge = Number(tx.deliveryCharge || 0);
    const subtotal = tx.subtotal !== undefined ? Number(tx.subtotal) : (tx.totalAmount + discount - deliveryCharge);
    const subRs = Math.floor(subtotal);
    const subPaisa = Math.round((subtotal - subRs) * 100);
    const discRs = Math.floor(discount);
    const discPaisa = Math.round((discount - discRs) * 100);
    const delRs = Math.floor(deliveryCharge);
    const delPaisa = Math.round((deliveryCharge - delRs) * 100);

    // Grand total split
    const grandTotalRs = Math.floor(tx.totalAmount);
    const grandTotalPaisa = Math.round((tx.totalAmount - grandTotalRs) * 100);
    const bsDate = I18n.formatBsDate(tx.date);

    // Amount in words
    const amountWords = I18n.amountInWords(tx.totalAmount);

    return `
      <div class="receipt-wrapper">
        <div class="receipt-actions">
          <label class="receipt-toggle-pill" for="toggle-payment-details">
            <input type="checkbox" id="toggle-payment-details">
            <span class="toggle-track"><span class="toggle-thumb"></span></span>
            <span data-i18n="include_payment_details">${I18n.t('include_payment_details')}</span>
          </label>
          <button class="btn btn-secondary" onclick="window.location.hash='#/transactions'">
            <span data-i18n="back_to_transactions">← Back to Transactions</span>
          </button>
          <button class="btn btn-primary" id="btn-print-receipt">
            <span>🖨️</span> <span data-i18n="print_receipt">Print Receipt</span>
          </button>
          <button class="btn btn-whatsapp" id="btn-share-whatsapp">
            <span>📱</span> <span data-i18n="share_whatsapp">Share via WhatsApp</span>
          </button>
        </div>

        <div class="receipt" id="receipt-printable">
          <div class="receipt-status-overlay">
            ${statusBadge}
          </div>

          <!-- Header -->
          <div class="receipt-header">
            <div class="receipt-logo-area">
              <div class="receipt-logo">NP</div>
              <div>
                <div class="receipt-company-name receipt-company-name-ne" data-i18n="app_name_full">${I18n.t('app_name_full')}</div>
                <div class="receipt-address" data-i18n="address">${I18n.t('address')}</div>
              </div>
            </div>
            <div class="receipt-bill-no">${I18n.getLang() === 'ne' ? I18n.toNepaliDigits(tx.billNo) : tx.billNo}</div>
          </div>

          <!-- Meta info -->
          <div class="receipt-meta">
            <div class="receipt-meta-item">
              <span class="receipt-meta-label" data-i18n="bill_no">${I18n.t('bill_no')}:</span>
              <span class="receipt-meta-value">${I18n.getLang() === 'ne' ? I18n.toNepaliDigits(tx.billNo) : tx.billNo}</span>
            </div>
            <div class="receipt-meta-item">
              <span class="receipt-meta-label" data-i18n="date">${I18n.t('date')}:</span>
              <span class="receipt-meta-value">${I18n.formatDate(tx.date)}${bsDate && I18n.getLang() !== 'ne' ? ` <small style="opacity:0.75;">(${bsDate})</small>` : ''}</span>
            </div>
            <div class="receipt-meta-item">
              <span class="receipt-meta-label" data-i18n="pan_label">${I18n.t('pan_label')}:</span>
              <span class="receipt-meta-value" data-i18n="pan_number">${I18n.t('pan_number')}</span>
            </div>
            <div class="receipt-meta-item receipt-payment-info">
              <span class="receipt-meta-label" data-i18n="payment_status">${I18n.t('payment_status')}:</span>
              <span class="receipt-meta-value">${statusBadge}</span>
            </div>
            <div class="receipt-meta-item" style="grid-column:1/-1;">
              <span class="receipt-meta-label" data-i18n="buyer_name">${I18n.t('buyer_name')}:</span>
              <span class="receipt-meta-value">${customer?.name || '-'}</span>
            </div>
            <div class="receipt-meta-item" style="grid-column:1/-1;">
              <span class="receipt-meta-label" data-i18n="buyer_address">${I18n.t('buyer_address')}:</span>
              <span class="receipt-meta-value">${customer?.address || '-'}</span>
            </div>
          </div>

          <!-- Items Table (matching physical bill format) -->
          <table class="receipt-table">
            <thead>
              <tr>
                <th data-i18n="sn">${I18n.t('sn')}</th>
                <th data-i18n="description">${I18n.t('description')}</th>
                <th data-i18n="quantity">${I18n.t('quantity')}</th>
                <th data-i18n="rate">${I18n.t('rate')}</th>
                <th colspan="2">${I18n.t('total_amount')}</th>
              </tr>
              <tr>
                <th></th>
                <th></th>
                <th></th>
                <th></th>
                <th style="text-align:right;">${I18n.t('currency_symbol')}</th>
                <th style="text-align:right;">${I18n.t('paisa')}</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
            <tfoot>
              ${discount > 0 || deliveryCharge > 0 ? `
              <tr>
                <td colspan="4" style="text-align:right;">${I18n.t('subtotal')}</td>
                <td class="amount">${I18n.formatNumber(subRs)}</td>
                <td class="amount">${I18n.formatNumber(subPaisa).toString().padStart(2, '0')}</td>
              </tr>
              ${discount > 0 ? `
              <tr>
                <td colspan="4" style="text-align:right;">${I18n.t('discount')} (−)</td>
                <td class="amount">${I18n.formatNumber(discRs)}</td>
                <td class="amount">${I18n.formatNumber(discPaisa).toString().padStart(2, '0')}</td>
              </tr>
              ` : ''}
              ${deliveryCharge > 0 ? `
              <tr>
                <td colspan="4" style="text-align:right;">${I18n.t('delivery_charge')} (+)</td>
                <td class="amount">${I18n.formatNumber(delRs)}</td>
                <td class="amount">${I18n.formatNumber(delPaisa).toString().padStart(2, '0')}</td>
              </tr>
              ` : ''}
              ` : ''}
              <tr>
                <td colspan="4" style="text-align:right;"><strong>${I18n.t('grand_total')}</strong></td>
                <td class="amount"><strong>${I18n.formatNumber(grandTotalRs)}</strong></td>
                <td class="amount"><strong>${I18n.formatNumber(grandTotalPaisa).toString().padStart(2, '0')}</strong></td>
              </tr>
            </tfoot>
          </table>

          <!-- Amount in Words -->
          <div class="receipt-words">
            <span class="receipt-words-label" data-i18n="amount_in_words">${I18n.t('amount_in_words')}</span>
            <span class="receipt-words-value"> ${amountWords}</span>
          </div>

          <!-- Payment Summary (shown only when toggle is ON) -->
          <div class="receipt-payment-info" style="margin-bottom:24px;">
            <div class="bill-summary-row">
              <span data-i18n="paid_amount">${I18n.t('paid_amount')}:</span>
              <span><strong>${I18n.formatCurrencyShort(tx.paidAmount)}</strong></span>
            </div>
            <div class="bill-summary-row due">
              <span data-i18n="due_amount">${I18n.t('due_amount')}:</span>
              <span><strong>${I18n.formatCurrencyShort(tx.dueAmount)}</strong></span>
            </div>
          </div>

          <!-- Footer / Signature -->
          <div class="receipt-footer">
            <div></div>
            <div class="receipt-signature">
              <div class="receipt-signature-line"></div>
              <div class="receipt-signature-label" data-i18n="authorized_signature">${I18n.t('authorized_signature')}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function afterRender(params) {
    const toggle = document.getElementById('toggle-payment-details');
    const receiptEl = document.getElementById('receipt-printable');
    if (toggle && receiptEl) {
      toggle.addEventListener('change', () => {
        receiptEl.classList.toggle('show-payment-details', toggle.checked);
      });
    }

    const printBtn = document.getElementById('btn-print-receipt');
    if (printBtn) {
      printBtn.addEventListener('click', () => window.print());
    }

    const whatsappBtn = document.getElementById('btn-share-whatsapp');
    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', async () => {
        const txId = parseInt(params?.id);
        const tx = await appDb.transactions.get(txId);
        if (!tx) return;
        const customer = await appDb.customers.get(tx.customerId);
        const items = (tx.items || []).map(i => `${i.name} ×${i.qty} = Rs.${i.total}`).join('%0A');
        const includePay = document.getElementById('toggle-payment-details')?.checked;
        const bsStr = I18n.formatBsDate(tx.date);
        let text = `*${I18n.t('app_name')}*%0A${I18n.t('bill_no')}: ${tx.billNo}%0A${I18n.t('date')}: ${tx.date}${bsStr ? ` (${bsStr})` : ''}%0A${I18n.t('buyer_name')}: ${customer?.name || '-'}%0A%0A${items}`;
        if (tx.discount > 0) text += `%0A${I18n.t('discount')}: -Rs.${tx.discount}`;
        if (tx.deliveryCharge > 0) text += `%0A${I18n.t('delivery_charge')}: +Rs.${tx.deliveryCharge}`;
        text += `%0A%0A*${I18n.t('grand_total')}: Rs.${tx.totalAmount}*`;
        if (includePay) {
          text += `%0A${I18n.t('payment_status')}: ${I18n.t(tx.paymentStatus || 'due')}%0A${I18n.t('paid_amount')}: Rs.${tx.paidAmount}%0A${I18n.t('due_amount')}: Rs.${tx.dueAmount}`;
        }
        window.open(`https://wa.me/?text=${text}`, '_blank');
      });
    }
  }

  function getStatusBadge(status) {
    const map = {
      paid: { class: 'badge-success', key: 'paid' },
      partial: { class: 'badge-warning', key: 'partial' },
      due: { class: 'badge-danger', key: 'due' }
    };
    const s = map[status] || map.due;
    return `<span class="badge ${s.class}"><span class="badge-dot"></span><span data-i18n="${s.key}">${I18n.t(s.key)}</span></span>`;
  }

  return { render, afterRender };
})();

window.ReceiptPage = ReceiptPage;
