// ============================================
// i18n — Internationalization Engine
// ============================================

const I18n = (() => {
  let currentLang = localStorage.getItem('app_lang') || 'en';
  let translations = {};
  let loaded = false;

  const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

  // Bikram Sambat (BS) month day counts (2080 BS - 2085 BS, anchored at 2080-01-01 = 2023-04-14 AD)
  const BS_CALENDAR = {
    2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
    2081: [31, 31, 32, 32, 31, 30, 30, 30, 29, 30, 30, 30],
    2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2084: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
    2085: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30]
  };
  const BS_MONTHS_EN = ['Baishakh', 'Jestha', 'Ashad', 'Shrawan', 'Bhadra', 'Ashoj', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];
  const BS_MONTHS_NE = ['वैशाख', 'जेठ', 'असार', 'साउन', 'भदौ', 'असोज', 'कार्तिक', 'मंसिर', 'पुस', 'माघ', 'फागुन', 'चैत'];

  async function init() {
    try {
      const [enRes, neRes] = await Promise.all([
        fetch('./i18n/en.json').then(r => r.json()),
        fetch('./i18n/ne.json').then(r => r.json())
      ]);
      translations = { en: enRes, ne: neRes };
      loaded = true;
      applyLanguage();
    } catch (e) {
      console.error('i18n: Failed to load translations', e);
    }
  }

  function setLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('app_lang', lang);
    document.documentElement.setAttribute('data-lang', lang);
    translatePage();
    // Update lang toggle button text
    const btn = document.getElementById('btn-lang-toggle');
    if (btn) {
      btn.textContent = lang === 'en' ? 'नेपाली' : 'English';
    }
  }

  function getLang() {
    return currentLang;
  }

  function t(key) {
    if (!loaded) return key.replace(/_/g, ' ');
    const val = translations[currentLang]?.[key];
    if (val !== undefined) return val;
    const enVal = translations['en']?.[key];
    if (enVal !== undefined) return enVal;
    // Fallback: replace underscores with spaces for readability
    return key.replace(/_/g, ' ');
  }

  function translatePage() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const translated = t(key);
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.placeholder = translated;
      } else {
        el.textContent = translated;
      }
    });

    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.title = t(el.getAttribute('data-i18n-title'));
    });
  }

  function applyLanguage() {
    document.documentElement.setAttribute('data-lang', currentLang);
    const btn = document.getElementById('btn-lang-toggle');
    if (btn) {
      btn.textContent = currentLang === 'en' ? 'नेपाली' : 'English';
    }
  }

  // Convert number to Nepali digits
  function toNepaliDigits(num) {
    return String(num).replace(/[0-9]/g, d => NEPALI_DIGITS[parseInt(d)]);
  }

  // Format number based on current language
  function formatNumber(num) {
    if (num === null || num === undefined) return '0';
    const n = Number(num);
    if (currentLang === 'ne') {
      return toNepaliDigits(n.toLocaleString('en-IN'));
    }
    return n.toLocaleString('en-IN');
  }

  // Format currency
  function formatCurrency(num) {
    if (num === null || num === undefined) num = 0;
    const n = Number(num);
    const formatted = n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (currentLang === 'ne') {
      return `रु. ${toNepaliDigits(formatted)}`;
    }
    return `Rs. ${formatted}`;
  }

  // Format currency without decimals
  function formatCurrencyShort(num) {
    if (num === null || num === undefined) num = 0;
    const n = Number(num);
    const formatted = n.toLocaleString('en-IN');
    if (currentLang === 'ne') {
      return `रु. ${toNepaliDigits(formatted)}`;
    }
    return `Rs. ${formatted}`;
  }

  // Number to words (English)
  function numberToWordsEnglish(num) {
    if (num === 0) return 'Zero';
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
      'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    function convert(n) {
      if (n < 20) return ones[n];
      if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
      if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convert(n % 100) : '');
      if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
      if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
      return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
    }

    const intPart = Math.floor(num);
    const decPart = Math.round((num - intPart) * 100);
    let result = convert(intPart) + ' Rupees';
    if (decPart > 0) {
      result += ' and ' + convert(decPart) + ' Paisa';
    }
    result += ' Only';
    return result;
  }

  // Number to words (Nepali)
  function numberToWordsNepali(num) {
    const nepaliOnes = ['', 'एक', 'दुई', 'तीन', 'चार', 'पाँच', 'छ', 'सात', 'आठ', 'नौ',
      'दश', 'एघार', 'बाह्र', 'तेह्र', 'चौध', 'पन्ध्र', 'सोह्र', 'सत्र', 'अठार', 'उन्नाइस'];
    const nepaliTens = ['', '', 'बीस', 'तीस', 'चालीस', 'पचास', 'साठी', 'सत्तरी', 'अस्सी', 'नब्बे'];

    function convert(n) {
      if (n < 20) return nepaliOnes[n];
      if (n < 100) return nepaliTens[Math.floor(n / 10)] + (n % 10 ? ' ' + nepaliOnes[n % 10] : '');
      if (n < 1000) return nepaliOnes[Math.floor(n / 100)] + ' सय' + (n % 100 ? ' ' + convert(n % 100) : '');
      if (n < 100000) return convert(Math.floor(n / 1000)) + ' हजार' + (n % 1000 ? ' ' + convert(n % 1000) : '');
      if (n < 10000000) return convert(Math.floor(n / 100000)) + ' लाख' + (n % 100000 ? ' ' + convert(n % 100000) : '');
      return convert(Math.floor(n / 10000000)) + ' करोड' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
    }

    const intPart = Math.floor(num);
    const decPart = Math.round((num - intPart) * 100);
    let result = convert(intPart) + ' रुपैयाँ';
    if (decPart > 0) {
      result += ' र ' + convert(decPart) + ' पैसा';
    }
    result += ' मात्र';
    return result;
  }

  // Get amount in words based on language
  function amountInWords(num) {
    if (currentLang === 'ne') return numberToWordsNepali(num);
    return numberToWordsEnglish(num);
  }

  // Convert YYYY-MM-DD (AD) to Bikram Sambat (BS)
  function adToBs(dateStr) {
    if (!dateStr) return null;
    const parts = String(dateStr).split('-');
    if (parts.length !== 3) return null;
    const adUtc = Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    const anchorUtc = Date.UTC(2023, 3, 14); // 2023-04-14 = 2080-01-01 BS
    let diffDays = Math.floor((adUtc - anchorUtc) / 86400000);
    if (diffDays < 0) return null;

    for (let y = 2080; y <= 2085; y++) {
      const months = BS_CALENDAR[y];
      for (let m = 0; m < 12; m++) {
        if (diffDays < months[m]) {
          return {
            year: y,
            month: m + 1,
            day: diffDays + 1,
            monthNameEn: BS_MONTHS_EN[m],
            monthNameNe: BS_MONTHS_NE[m]
          };
        }
        diffDays -= months[m];
      }
    }
    return null;
  }

  function formatBsDate(dateStr) {
    const bs = adToBs(dateStr);
    if (!bs) return '';
    if (currentLang === 'ne') {
      return `${toNepaliDigits(bs.year)} ${bs.monthNameNe} ${toNepaliDigits(bs.day)}`;
    }
    return `${bs.monthNameEn} ${bs.day}, ${bs.year} BS`;
  }

  // Format date (uses real Nepali BS date when lang is 'ne')
  function formatDate(dateStr) {
    if (!dateStr) return '';
    if (currentLang === 'ne') {
      const bsStr = formatBsDate(dateStr);
      if (bsStr) return bsStr;
    }
    const parts = String(dateStr).split('-');
    const d = parts.length === 3
      ? new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10))
      : new Date(dateStr);
    const formatted = d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    return currentLang === 'ne' ? toNepaliDigits(formatted) : formatted;
  }

  return {
    init,
    setLanguage,
    getLang,
    t,
    translatePage,
    formatNumber,
    formatCurrency,
    formatCurrencyShort,
    amountInWords,
    formatDate,
    formatBsDate,
    adToBs,
    toNepaliDigits
  };
})();

window.I18n = I18n;
