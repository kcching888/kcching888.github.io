/* Complete tax.js: IBKR commissions counted once; original FX source retained. */
/* =========================================================
   CRA Tax Reporting — Annual Realized Capital Gains 
   ========================================================= */

function getGasUrl() {
  return String(localStorage.getItem('ibkr_gas_url') || '').trim();
}

// Confirmed by you as your Canadian tax-residency date.
const TAX_RESIDENCY_DATE = '2021-12-05';

let taxData = {
  allTrades: [],
  transfers: [],
  hsbcStatements: [],

  dividends: [],
  hsbcDividends: []
};

const tableSort = {
  key: 'date',
  dir: 'asc'
};

const els = {
  year: document.getElementById('f-cra-year'),
  source: document.getElementById('f-cra-source'),
  account: document.getElementById('f-cra-account'),
  action: document.getElementById('f-cra-action'),
  search: document.getElementById('f-cra-search'),
  status: document.getElementById('cra-status'),
  tbody: document.querySelector('#cra-gains-table tbody'),
  tfoot: document.getElementById('cra-gains-tfoot'),
  proceeds: document.getElementById('sum-proceeds'),
  proceedsSub: document.getElementById('sum-proceeds-sub'),
  acb: document.getElementById('sum-acb'),
  acbSub: document.getElementById('sum-acb-sub'),
  gain: document.getElementById('sum-gain'),
  gainSub: document.getElementById('sum-gain-sub'),
  taxable: document.getElementById('sum-taxable'),
  taxableSub: document.getElementById('sum-taxable-sub'),
  refresh: document.getElementById('btn-cra-refresh'),
  export: document.getElementById('btn-cra-export'),
  clear: document.getElementById('btn-cra-clear'),
  copyTotals: document.getElementById('btn-cra-copy-totals'),
  gasConfig: document.getElementById('cra-gas-config'),
  gasBadge: document.getElementById('cra-gas-badge'),
  gasUrlInput: document.getElementById('f-cra-gas-url'),
  saveGasBtn: document.getElementById('btn-cra-save-gas')
};

/* ---------------- Utilities ---------------- */

function num(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function fmtCad(value) {
  return value.toLocaleString('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 2
  });
}

function fmtDate(value) {
  if (!value) return '';
  const d = new Date(value);
  return isNaN(d) ? String(value) : d.toISOString().slice(0, 10);
}

function setStatus(message, isError = false) {
  els.status.textContent = message || '';
  els.status.classList.toggle('error', isError);
}

function getTradeDate(t) {
  return t.date || t.tradeDate || t.dateTime || t.timestamp || '';
}

function getTradeSource(t) {
  const source = String(t.source || '').trim().toUpperCase();

  if (source === 'IBKR') return 'IBKR';
  if (source === 'HSBC') return 'HSBC';

  return 'UNKNOWN';
}

function getSymbol(t) {
  return String(
    t.symbol || t.ticker || t.security || t.securityId || ''
  ).trim().toUpperCase();
}

function getQuantity(t) {
  return num(
    t.quantity ??
    t.qty ??
    t.shares ??
    t.units ??
    0
  );
}

function getTradeType(t) {
  return String(
    t.action ||
    t.tradeAction ||
    t.type ||
    t.transactionType ||
    t.side ||
    ''
  ).trim();
}

function isBuy(t) {
  const action = getTradeType(t).trim().toUpperCase();

  if (action) {
    return /^(BUY|BOUGHT|B|PURCHASE|PURCHASED)$/.test(action);
  }

  const qty = num(
    t._qty ?? t.quantity ?? t.qty ?? t.shares ?? 0
  );

  return qty > 0;
}

function isSell(t) {
  const action = getTradeType(t).trim().toUpperCase();

  if (action) {
    return /^(SELL|SOLD|S|SALE|DISPOSITION)$/.test(action);
  }

  const qty = num(
    t._qty ?? t.quantity ?? t.qty ?? t.shares ?? 0
  );

  return qty < 0;
}
function isCorporateActionOut(t) {
  const type = getTradeType(t).toLowerCase();
  return type.includes('corporate action out') || type.includes('ca out');
}

function isCorporateActionIn(t) {
  const type = getTradeType(t).toLowerCase();
  return type.includes('corporate action in') || type.includes('ca in');
}

function isLanding(t) {
  const type = getTradeType(t).toLowerCase();
  return type.includes('landing');
}

/* CAD value:
   Prefer the dashboard's calculated CAD amount.
   Otherwise use amount x exchange rate. */
function getCadAmount(t) {
  if (t.cadAmount !== undefined && t.cadAmount !== null && t.cadAmount !== '') {
    return num(t.cadAmount);
  }

  const qty = Math.abs(getQuantity(t));
  const price = num(t.price ?? 0);
  const commission = num(t.commission ?? t.fee ?? 0);

  let nativeAmount = num(
    t.amount ??
    t.grossAmount ??
    t.netAmount ??
    0
  );

  if (!nativeAmount && qty && price) {
    nativeAmount = qty * price;
  }

  const fx = num(
    t.exchRate ??
    t.exchangeRate ??
    t.fxRate ??
    1
  );

  return nativeAmount * fx;
}

function getUsdAmount(t) {
  return num(
    t.amount ??
    t.grossAmount ??
    t.netAmount ??
    t.proceeds ??
    t.cost ??
    0
  );
}

function getFeesCad(t) {
  if (getTradeSource(t) === 'IBKR') return getIbkrCommissionCad(t);
  const fee = num(
    t.fee ??
    t.commission ??
    t.fees ??
    0
  );

  const feeCad = num(t.feeCad);

  if (feeCad) return Math.abs(feeCad);
  if (fee) return Math.abs(fee) * num(t.exchRate || t.exchangeRate || 1);
  return 0;
}

/* ---------------- Data loading ---------------- */

function syncGasUi() {
  const url = getGasUrl();
  if (els.gasUrlInput && els.gasUrlInput.value !== url) {
    els.gasUrlInput.value = url;
  }
  if (els.gasBadge) {
    els.gasBadge.textContent = url ? 'Connected' : 'URL needed';
    els.gasBadge.className = 'cra-pill ' + (url ? 'cra-pill-ok' : 'cra-pill-warn');
  }
  if (els.gasConfig && !url) {
    els.gasConfig.open = true;
  }
}

async function loadTaxData() {
  syncGasUi();
  const gasUrl = getGasUrl();
  if (!gasUrl) {
    setStatus('Configure the Google Sheets Web App URL above to load tax transactions.', true);
    return;
  }

  setStatus('Loading investment data…');

  const url = `${gasUrl}?action=getAll&t=${Date.now()}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} loading investment data.`);
  }
  const json = await res.json();

  const data = json.data || json;

  taxData.stockTaxRules = Array.isArray(data.stockTaxRules)
    ? data.stockTaxRules : [];

  // Keep the response arrays separate for now.
  // getAll may already include HSBC records in dividends.
  taxData.dividends = Array.isArray(data.dividends)
    ? data.dividends
    : [];

  if (
    typeof window.loadForeignDividendWorksheet ===
    'function'
  ) {
    window.loadForeignDividendWorksheet(
      taxData.dividends,
      Array.isArray(data.stockTaxRules)
        ? data.stockTaxRules
        : []
    );
  } else {
    console.warn(
      'Foreign dividend worksheet unavailable: ' +
      'loadForeignDividendWorksheet is not defined. ' +
      'Check tax-dividends.js load order and console errors.'
    );
  }

  taxData.hsbcDividends = Array.isArray(data.hsbcDividends)
    ? data.hsbcDividends
    : [];

  if (window.TAX_DEBUG) logDividendSchema();

  taxData.allTrades = normalizeTrades(
    data.allTrades ||
    data.trades ||
    data.IBKRTrades ||
    data.HSBCTrades ||
    []
  );

  taxData.transfers = data.transfers || [];
  taxData.hsbcStatements = data.hsbcStatements || [];

  const sells = taxData.allTrades.filter(t => isSell(t));

  populateYearFilter();
  populateAccountFilter();
  setStatus(
    `Loaded ${taxData.allTrades.length.toLocaleString()} transactions; ` +
    `${sells.length.toLocaleString()} potential sales detected.`
  );

  let readinessCapitalError = '';
  try {
    CapitalGains();
    capitalYear.refresh();
    readinessCapitalError = capitalYear.error || '';
  } catch (err) {
    readinessCapitalError = String(err.message || err);
    setStatus(`Capital gains calculation error: ${readinessCapitalError}`, true);
  } finally {
    if (typeof window.loadTaxReadiness === 'function') {
      let dividendRows = [];
      let dividendError = '';
      try {
        if (typeof window.getDividendReadinessSnapshot !== 'function') {
          throw new Error('Dividend review snapshot unavailable.');
        }
        dividendRows = window.getDividendReadinessSnapshot();
      } catch (err) {
        dividendError = String(err.message || err);
      }
      try {
        await window.loadTaxReadiness({
          url: gasUrl,
          trades: taxData.allTrades,
          dividends: taxData.dividends,
          capitalSales: capitalYear.sales || [],
          capitalError: readinessCapitalError,
          dividendRows: dividendRows,
          dividendError: dividendError,
          state: data.taxReadiness || null
        });
      } catch (err) {
        console.error('Readiness workspace initialization failed:', err);
      }
    }
  }
}

/* Normalize field names so the tax engine is resilient
   to small differences between IBKR and HSBC records. */
function normalizeTrades(rows) {
  return rows.map((r, i) => ({
    ...r,
    _id: r.id || r.reference || r.statementKey || `row-${i}`,
    _date: getTradeDate(r),
    _source: getTradeSource(r),
    _symbol: getSymbol(r),
    _qty: getQuantity(r),
    _type: getTradeType(r),
    _cad: getCadAmount(r),
    _usd: getUsdAmount(r),
    _feesCad: getFeesCad(r)
  })).filter(r => r._symbol);
}

/* ---------------- Year filter ---------------- */

function populateYearFilter() {
  const years = new Set();

  taxData.allTrades.forEach(t => {
    const d = new Date(t._date);
    if (!isNaN(d)) years.add(d.getFullYear());
  });

  const sorted = [...years].sort((a, b) => b - a);

  els.year.innerHTML = '';

  if (!sorted.length) {
    els.year.innerHTML = '<option value="">No dates</option>';
    return;
  }

  sorted.forEach(y => {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    els.year.appendChild(opt);
  });

  els.year.value = sorted[0];
}

/* ---------------- ACB engine ---------------- */

function buildAcbLedger(sourceFilter, accountFilter) {
  const ledger = new Map();

  const selectedSource = String(sourceFilter || 'All').toUpperCase();
  const selectedAccount = accountFilter === undefined
    ? (els.account.value || 'All')
    : (accountFilter || 'All');

  if (window.TAX_DEBUG) {
    const debugSymbol = '03GB2311R';
    console.log(
      '03GB2311R raw normalized records:',
      taxData.allTrades.filter(t =>
        [t.symbol, t._symbol, t.securityId].some(v =>
          String(v || '').trim().toUpperCase().includes(debugSymbol)
        )
      )
    );
  }

   
  let rows = taxData.allTrades
    .filter(t => {
      const source = String(t._source || '').toUpperCase();

      const sourceMatches =
        selectedSource === 'ALL' ||
        source === selectedSource;

      const accountMatches =
        selectedAccount === 'All' ||
        getTradeAccount(t) === selectedAccount;

      return sourceMatches && accountMatches;
    })
    .sort((a, b) => new Date(a._date) - new Date(b._date));

// Identify opening Landing records by source + account + symbol.
// Account is included so one account's Landing does not reset another.
function holdingKey(t) {
  return JSON.stringify([
    String(t._source || '').toUpperCase(),
    getTradeAccount(t),
    t._symbol
  ]);
}

const landingByHolding = new Map();

// Exclude pre-residency HSBC transactions from this tax-basis ledger.
// Keep the original records in taxData.allTrades for other reports.
rows = rows.filter(t => {
  const source = String(t._source || '').toUpperCase();

  if (source !== 'HSBC') return true;

  const date = new Date(t._date);

  if (!Number.isFinite(date.getTime())) {
    throw new Error(
      `Invalid HSBC transaction date: ` +
      `${getTradeAccount(t)} / ${t._symbol}`
    );
  }

  // Compare the calendar date, including the whole residency date.
  return date.toISOString().slice(0, 10) >= TAX_RESIDENCY_DATE;
});
   
  if (window.TAX_DEBUG) {
    console.table(
      rows
        .filter(t => isSell(t))
        .map(t => ({
          date: t._date,
          account: getTradeAccount(t),
          symbol: t._symbol,
          detectedAction: getTradeType(t),
          quantity: t._qty
        }))
    );
  }
   
rows.forEach(t => {
  const source = String(t._source || '').toUpperCase();

  if (source !== 'HSBC' || !isLanding(t)) return;

  const key = holdingKey(t);

  if (landingByHolding.has(key)) {
    throw new Error(
      `Multiple Landing records for ${getTradeAccount(t)} / ` +
      `${t._symbol}. Review these records before calculating ACB.`
    );
  }

  const landingTime = new Date(t._date).getTime();

  if (!Number.isFinite(landingTime)) {
    throw new Error(`Invalid Landing date for ${t._symbol}.`);
  }

  landingByHolding.set(key, {
    record: t,
    time: landingTime
  });
});

// Remove transactions before the opening Landing record.
// Retain the Landing itself and transactions on/after that date.
rows = rows.filter(t => {
  const opening = landingByHolding.get(holdingKey(t));

  if (!opening) return true;

  const time = new Date(t._date).getTime();

  if (!Number.isFinite(time)) {
    throw new Error(`Invalid transaction date for ${t._symbol}.`);
  }

  return t === opening.record || time >= opening.time;
});

// Ensure Landing is processed before other records with the same date.
rows.sort((a, b) => {
  const dateDifference =
    new Date(a._date).getTime() - new Date(b._date).getTime();

  if (dateDifference !== 0) return dateDifference;

  const aIsOpening =
    landingByHolding.get(holdingKey(a))?.record === a;

  const bIsOpening =
    landingByHolding.get(holdingKey(b))?.record === b;

  return Number(bIsOpening) - Number(aIsOpening);
});
   
  // Keep the remainder of your existing ledger function here.

rows.forEach(t => {
  const key = holdingKey(t);

  // Initialize only once for each source/account/symbol.
  if (!ledger.has(key)) {
    ledger.set(key, {
  source: t._source,
    account: getTradeAccount(t),
    symbol: t._symbol,
    currency: '',
    qty: 0,
    costNative: 0,
    costCad: 0,
    sales: []
    });
  }

  const pos = ledger.get(key);

  if (window.TAX_DEBUG && String(t._symbol || '').trim().toUpperCase() === '03GB2311R') {
    console.log('03GB2311R ledger trace:', {
      date: t._date,
      action: getTradeType(t),
      key,
      quantity: t._qty,
      positionQtyBefore: pos.qty,
      positionCostNativeBefore: pos.costNative,
      positionCostCadBefore: pos.costCad,
      matchedLandingDate: landingByHolding.get(key)?.record._date || null
    });
  }

   const tradeCurrency = String(t.currency || '')
  .trim()
  .toUpperCase();

// Only validate currency for events that establish or use cost.
if (
  isLanding(t) ||
  isBuy(t) ||
  isSell(t) 
) {
  if (!tradeCurrency) {
    throw new Error(
      `Missing currency: ${getTradeAccount(t)} / ${t._symbol}`
    );
  }

  if (pos.currency && pos.currency !== tradeCurrency) {
    throw new Error(
      `Mixed currencies in native ACB pool: ` +
      `${getTradeAccount(t)} / ${t._symbol} ` +
      `(${pos.currency} and ${tradeCurrency}).`
    );
  }

  pos.currency = tradeCurrency;
}

   if (isLanding(t)) {
  const source = String(t._source || '').toUpperCase();

  // This opening-balance rule applies only to HSBC Landing records.
  if (source !== 'HSBC') return;

  const openingQty = Math.abs(t._qty);

  // Read the explicit stored CAD valuation, not _cad:
  // _cad may have been calculated using a default FX rate.
  const rawCad = t.cadAmount;

  const openingCad =
    rawCad === undefined ||
    rawCad === null ||
    String(rawCad).trim() === ''
      ? NaN
      : Number(String(rawCad).replace(/,/g, '').trim());

  if (
    !Number.isFinite(openingQty) ||
    openingQty <= 0 ||
    !Number.isFinite(openingCad) ||
    openingCad < 0
  ) {
    throw new Error(
      `Missing or invalid Landing quantity/CAD valuation: ` +
      `${getTradeAccount(t)} / ${t._symbol}`
    );
  }

pos.qty = openingQty;

// Landing amount is the native-currency opening valuation.
// Do not add historical purchase commissions here.
pos.costNative = getNativeAmount(t);

pos.costCad = openingCad;

  // Landing establishes the opening basis, not a reported sale.
  return;
}

// Corporate actions affect share quantity only.
// Preserve both cost pools and do not create report rows.
if (isCorporateActionOut(t)) {
  pos.qty -= Math.abs(t._qty);
  return;
}

if (isCorporateActionIn(t)) {
  pos.qty += Math.abs(t._qty);
  return;
}
 

if (isBuy(t)) {
  const buyQty = Math.abs(t._qty);

  const ibkrBuy = t._source === 'IBKR' ? getIbkrTradeAmounts(t, 'BUY') : null;
  const buyCostNative = ibkrBuy ? ibkrBuy.nativeAmount
    : getNativeAmount(t) + getFeesNative(t);
  const buyCostCad = ibkrBuy ? ibkrBuy.cadAmount
    : Math.abs(t._cad) + t._feesCad;

  pos.qty += buyQty;
  pos.costNative += buyCostNative;
  pos.costCad += buyCostCad;

  return;
}

if (isSell(t)) {
  const sellQty = Math.abs(t._qty);
  const tolerance = 0.0000001;

  if (!Number.isFinite(sellQty) || sellQty <= 0) {
    throw new Error(
      `Invalid sell quantity: ` +
      `${getTradeAccount(t)} / ${t._symbol}`
    );
  }

  if (pos.qty <= 0) {
    throw new Error(
      `Cannot calculate sale: no opening quantity for ` +
      `${getTradeAccount(t)} / ${t._symbol} / ${fmtDate(t._date)}`
    );
  }

 if (sellQty > pos.qty + tolerance) {
  console.error('Sell quantity mismatch:', {
    date: t._date,
    account: getTradeAccount(t),
    symbol: t._symbol,
    action: getTradeType(t),
    sellQty,
    availableQty: pos.qty,
    costNative: pos.costNative,
    costCad: pos.costCad
  });

  throw new Error(
    `Sell quantity exceeds available quantity: ` +
    `${getTradeAccount(t)} / ${t._symbol} / ${fmtDate(t._date)}. ` +
    `Selling ${sellQty}; available ${pos.qty}.`
  );
}

  // Use the same share proportion for both cost pools.
  const soldFraction = Math.min(sellQty / pos.qty, 1);

// Convert IBKR gross CSV amounts to net once; preserve HSBC's existing basis.
const ibkrSale = t._source === 'IBKR' ? getIbkrTradeAmounts(t, 'SELL') : null;
const proceedsNative = ibkrSale ? ibkrSale.nativeAmount : getNativeAmount(t);
const acbNative = pos.costNative * soldFraction;
const commissionNative = getFeesNative(t);

// No additional selling-fee deduction.
const outlaysNative = 0;
const gainNative = proceedsNative - acbNative;

// CAD proceeds are also already NET of selling commission.
const proceedsCad = ibkrSale ? ibkrSale.cadAmount : Math.abs(t._cad);
const acbCad = pos.costCad * soldFraction;

const outlaysCad = 0;
const gainCad = proceedsCad - acbCad;

  pos.sales.push({
    date: t._date,
    source: t._source,
    account: getTradeAccount(t),
    symbol: t._symbol,
    description:
      t.description || t.name || t.securityName || '',

 action: isCorporateActionOut(t)
  ? 'Corporate Action Out'
  : 'Sell',

isCorporateAction: isCorporateActionOut(t),
includeInTotals: true,

    qtySold: sellQty,
    price:
  t.price === undefined ||
  t.price === null ||
  String(t.price).trim() === ''
    ? null
    : Number(String(t.price).replace(/,/g, '').trim()),
     
    currency: pos.currency,

    proceedsNative,
    commissionNative,
    acbNative,
    outlaysNative,
    gainNative,

    proceedsCad,
    ...(ibkrSale ? {commissionCad: ibkrSale.commissionCad,
      sourceAmountBasis: ibkrSale.sourceBasis, proceedsBasis: 'NET'} : {}),
    acbCad,
    outlaysCad,
    gainCad,

    fxRate: num(
      t.exchRate || t.exchangeRate || t.fxRate || 1
    ),

    raw: t
  });

  pos.qty -= sellQty;
  pos.costNative -= acbNative;
  pos.costCad -= acbCad;

  if (Math.abs(pos.qty) < tolerance) {
    pos.qty = 0;
    pos.costNative = 0;
    pos.costCad = 0;
  }

  return;
}
      
  });

  if (window.TAX_DEBUG) {
    console.log('ACB ledger diagnostic:', {
      selectedSource,
      selectedAccount,
      transactionsAfterLandingFilter: rows.length,
      detectedSellTransactions: rows.filter(t => isSell(t)).length,
      landingHoldings: landingByHolding.size,
      ledgerPositions: ledger.size,
      generatedSales: [...ledger.values()]
        .reduce((total, pos) => total + pos.sales.length, 0)
    });
  }

  return ledger;
}

function getCraCapitalGainsRows() {
  const year = els.year.value;
  const source = els.source.value;
  const actionFilter = els.action ? els.action.value : 'All';
  const query = els.search ? els.search.value.trim().toLowerCase() : '';

  if (!year) return [];

  const ledger = buildAcbLedger(source);
  const rows = [];

  ledger.forEach(pos => {
    pos.sales.forEach(sale => {
      const d = new Date(sale.date);
      if (isNaN(d) || d.getFullYear() !== Number(year)) return;
      if (actionFilter !== 'All' && (sale.action || 'Sell') !== actionFilter) return;
      if (query) {
        const hay = [
          sale.symbol,
          sale.description,
          sale.account,
          sale.source,
          sale.currency
        ].join(' ').toLowerCase();
        if (!hay.includes(query)) return;
      }
      rows.push(sale);
    });
  });

  const dir = tableSort.dir === 'desc' ? -1 : 1;
  rows.sort((a, b) => {
    switch (tableSort.key) {
      case 'source':
      case 'account':
      case 'symbol':
        return dir * String(a[tableSort.key] || '').localeCompare(String(b[tableSort.key] || '')) ||
          (new Date(a.date) - new Date(b.date));
      case 'proceedsCad':
      case 'acbCad':
      case 'gainCad':
        return dir * ((Number(a[tableSort.key]) || 0) - (Number(b[tableSort.key]) || 0));
      case 'date':
      default:
        return dir * (new Date(a.date) - new Date(b.date));
    }
  });
  return rows;
}

/* ---------------- Rendering ---------------- */

function updateSortHeaders() {
  document.querySelectorAll('#cra-gains-table thead th.sortable').forEach(th => {
    const active = th.dataset.sort === tableSort.key;
    th.classList.toggle('is-sorted', active);
    th.setAttribute('aria-sort', active ? (tableSort.dir === 'desc' ? 'descending' : 'ascending') : 'none');
    th.dataset.sortDir = active ? tableSort.dir : '';
  });
}

let lastSummaryTotals = {
  year: '',
  source: '',
  account: '',
  count: 0,
  proceeds: 0,
  acb: 0,
  gain: 0,
  taxable: 0,
  loss: 0
};

function CapitalGains() {
  let rows = [];
  try {
    rows = getCraCapitalGainsRows();
  } catch (err) {
    els.tbody.innerHTML = `
      <tr>
        <td colspan="17" class="empty error">
          Unable to calculate capital gains: ${String(err.message || err).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
        </td>
      </tr>
    `;
    if (els.tfoot) els.tfoot.innerHTML = '';
    els.proceeds.textContent = '—';
    els.acb.textContent = '—';
    els.gain.textContent = '—';
    els.taxable.textContent = '—';
    if (els.proceedsSub) els.proceedsSub.textContent = '';
    if (els.acbSub) els.acbSub.textContent = '';
    if (els.gainSub) els.gainSub.textContent = '';
    if (els.taxableSub) els.taxableSub.textContent = '';
    setStatus(`Capital gains calculation error: ${err.message}`, true);
    return;
  }

  updateSortHeaders();
  els.tbody.innerHTML = '';

  function fmtAmount(value, maximumFractionDigits = 2) {
    if (
      value === undefined ||
      value === null ||
      value === ''
    ) {
      return '—';
    }

    const n = Number(value);

    if (!Number.isFinite(n)) return '—';

    return n.toLocaleString('en-CA', {
      minimumFractionDigits:
        maximumFractionDigits === 2 ? 2 : 0,
      maximumFractionDigits
    });
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function gainClass(value) {
    if (
      value === undefined ||
      value === null ||
      value === ''
    ) {
      return '';
    }

    const n = Number(value);

    return Number.isFinite(n)
      ? (n >= 0 ? 'positive' : 'negative')
      : '';
  }

  let totalProceeds = 0;
  let totalAcb = 0;
  let totalGain = 0;
  let includedCount = 0;

  rows.forEach(r => {
    // Summary cards remain in CAD.
    if (r.includeInTotals !== false) {
      totalProceeds += r.proceedsCad;
      totalAcb += r.acbCad;
      totalGain += r.gainCad;
      includedCount++;
    }

    const currency = String(
      r.currency || r.raw?.currency || ''
    ).trim().toUpperCase();

    const fxRate = Number(r.fxRate);
    const accountLabel = r.source === 'IBKR' && r.account
      ? `${r.account} (${getIbkrAccountType(r.account)})`
      : (r.account || '—');

    const tr = document.createElement('tr');

    tr.innerHTML = `
      <td>${escapeHtml(fmtDate(r.date))}</td>
      <td>${escapeHtml(r.source)}</td>
      <td>${escapeHtml(accountLabel)}</td>
      <td><strong>${escapeHtml(r.symbol)}</strong></td>
      <td>${escapeHtml(r.description || '')}</td>
      <td>${escapeHtml(r.action || 'Sell')}</td>

      <td class="num">${fmtAmount(r.qtySold, 6)}</td>
      <td class="num">${fmtAmount(r.price, 6)}</td>
      <td class="num">${fmtAmount(r.proceedsNative)}</td>

      <td class="num"
          title="Commission already included in net proceeds; not deducted again">
        ${fmtAmount(r.commissionNative)}
      </td>

      <td class="num">${fmtAmount(r.acbNative)}</td>

      <td class="num ${gainClass(r.gainNative)}">
        ${fmtAmount(r.gainNative)}
      </td>

      <td class="num">${fmtAmount(r.proceedsCad)}</td>
      <td class="num">${fmtAmount(r.acbCad)}</td>

      <td class="num ${gainClass(r.gainCad)}">
        ${fmtAmount(r.gainCad)}
      </td>

      <td>${escapeHtml(currency || '—')}</td>

      <td class="num">
        ${
          Number.isFinite(fxRate) && fxRate > 0
            ? fxRate.toFixed(6)
            : '—'
        }
      </td>
    `;

    els.tbody.appendChild(tr);
  });

  const taxableGain = totalGain > 0 ? totalGain / 2 : 0;
  const netCapitalLoss = totalGain < 0 ? Math.abs(totalGain) / 2 : 0;

  lastSummaryTotals = {
    year: els.year.value,
    source: els.source.value,
    account: els.account.value,
    count: includedCount,
    proceeds: totalProceeds,
    acb: totalAcb,
    gain: totalGain,
    taxable: taxableGain,
    loss: netCapitalLoss
  };

  els.proceeds.textContent = fmtCad(totalProceeds);
  els.acb.textContent = fmtCad(totalAcb);
  els.gain.textContent = fmtCad(totalGain);
  els.gain.className = totalGain >= 0 ? 'positive' : 'negative';
  els.taxable.textContent = fmtCad(taxableGain);

  if (els.proceedsSub) {
    els.proceedsSub.textContent = `${includedCount} disposition${includedCount === 1 ? '' : 's'} (net of commissions)`;
  }
  if (els.acbSub) {
    els.acbSub.textContent = `Weighted-average CAD cost basis`;
  }
  if (els.gainSub) {
    els.gainSub.textContent = totalGain >= 0 ? 'Net capital gain before 50% inclusion' : 'Net capital loss before 50% inclusion';
  }
  if (els.taxableSub) {
    els.taxableSub.textContent = totalGain < 0
      ? `Net capital loss (50%): ${fmtCad(netCapitalLoss)} — carryback/forward`
      : '50% inclusion preview (Line 12700)';
  }

  if (els.tfoot) {
    els.tfoot.innerHTML = rows.length
      ? `
        <tr>
          <th colspan="12" scope="row">
            Filtered total (${includedCount} disposition${includedCount === 1 ? '' : 's'} in CAD)
          </th>
          <td class="num">${escapeHtml(fmtCad(totalProceeds))}</td>
          <td class="num">${escapeHtml(fmtCad(totalAcb))}</td>
          <td class="num ${gainClass(totalGain)}">${escapeHtml(fmtCad(totalGain))}</td>
          <td colspan="2"></td>
        </tr>
      `
      : '';
  }

  if (!rows.length) {
    const tr = document.createElement('tr');

    tr.innerHTML = `
      <td colspan="17" class="empty">
        No realized sales match the current year, account, and search filters.
      </td>
    `;

    els.tbody.appendChild(tr);
  }

  if (capitalYear.tab === 'positions') {
    capitalYear.render();
  }
  if (typeof updateWorkflowGuide === 'function') {
    updateWorkflowGuide();
  }
}

/* ---------------- CSV export ---------------- */

function exportCraCsv() {
  let rows = [];
  try {
    rows = getCraCapitalGainsRows()
      .filter(r => r.includeInTotals !== false);
  } catch (err) {
    setStatus(`Export failed: ${err.message}`, true);
    return;
  }

  if (!rows.length) {
    setStatus('No capital-gains rows match the current filter to export.', true);
    return;
  }

  const headers = [
    'Tax Year',
    'Date Sold',
    'Account Source',
    'Account',
    'Account Type',
    'Symbol',
    'Description',
    'Action',
    'Quantity Sold',
    'Price',
    'Currency',
    'Proceeds Native',
    'Commission Native',
    'ACB Native',
    'Gain Loss Native',
    'Proceeds CAD',
    'Commission CAD',
    'ACB CAD',
    'Outlays CAD',
    'Capital Gain Loss CAD',
    'FX Rate',
    'Transaction Reference'
  ];

  const year = els.year.value;

  const csvRows = rows.map(r => [
    year,
    fmtDate(r.date),
    r.source,
    r.account || '',
    r.source === 'IBKR' && r.account ? getIbkrAccountType(r.account) : '',
    r.symbol,
    r.description || '',
    r.action || 'Sell',
    r.qtySold,
    Number.isFinite(r.price) ? r.price : '',
    r.currency || '',
    Number.isFinite(r.proceedsNative) ? r.proceedsNative.toFixed(2) : '',
    Number.isFinite(r.commissionNative) ? r.commissionNative.toFixed(2) : '',
    Number.isFinite(r.acbNative) ? r.acbNative.toFixed(2) : '',
    Number.isFinite(r.gainNative) ? r.gainNative.toFixed(2) : '',
    r.proceedsCad.toFixed(2),
    Number.isFinite(r.commissionCad) ? r.commissionCad.toFixed(2) : '',
    r.acbCad.toFixed(2),
    r.outlaysCad.toFixed(2),
    r.gainCad.toFixed(2),
    r.fxRate ? r.fxRate.toFixed(6) : '',
    r.raw._id || ''
  ]);

  const csv = '\uFEFF' + [headers, ...csvRows]
    .map(row => row.map(csvEscape).join(','))
    .join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `CRA_Realized_Capital_Gains_${year}_${els.source.value}.csv`;
  a.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvEscape(value) {
  let s = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) {
    s = "'" + s;
  }
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function getTradeAccount(t) {
  return String(t.account || t.accountId || '').trim();
}

function getIbkrAccountType(account) {
  // Accept either U10455610 or 10455610.
  const digits = String(account)
    .trim()
    .toUpperCase()
    .replace(/^U/, '');

  switch (digits.charAt(0)) {
    case '9':
      return 'TFSA';
    case '2':
      return 'RRSP';
    case '1':
      return 'Non-registered';
    default:
      return 'Other';
  }
}

function getNativeAmount(t) {
  // For sales, the stored amount is already net of commission.
// Return that amount without deducting commission again.
  for (const value of [t.amount, t.grossAmount]) {
    if (
      value === undefined ||
      value === null ||
      String(value).trim() === ''
    ) {
      continue;
    }

    const parsed = Number(
      String(value).replace(/,/g, '').trim()
    );

    if (Number.isFinite(parsed)) {
      return Math.abs(parsed);
    }
  }

  // Some HSBC records contain only quantity and price.
  const quantity = Math.abs(getQuantity(t));

  const price = Number(
    String(t.price ?? '').replace(/,/g, '').trim()
  );

  if (
    quantity > 0 &&
    t.price !== undefined &&
    t.price !== null &&
    String(t.price).trim() !== '' &&
    Number.isFinite(price)
  ) {
    return quantity * Math.abs(price);
  }

  throw new Error(
    `Missing native trade amount: ` +
    `${getTradeAccount(t)} / ${getSymbol(t)} / ${getTradeDate(t)}`
  );
}

function getFeesNative(t) {
  if (getTradeSource(t) === 'IBKR') return getIbkrCommissionNative(t);
  const value =
    t.comm ??
    t.commission ??
    t.fee ??
    t.fees ??
    0;

  const fee = Number(
    String(value).replace(/,/g, '').trim()
  );

  if (!Number.isFinite(fee)) {
    throw new Error(
      `Invalid commission: ${getTradeAccount(t)} / ${getSymbol(t)}`
    );
  }

  if (fee === 0) return 0;

  const tradeCurrency = String(t.currency || '')
    .trim()
    .toUpperCase();

  const feeCurrency = String(
    t.commissionCurrency ||
    t.feeCurrency ||
    tradeCurrency
  ).trim().toUpperCase();

  if (feeCurrency !== tradeCurrency) {
    throw new Error(
      `Commission currency differs from trade currency: ` +
      `${getSymbol(t)} (${feeCurrency} vs ${tradeCurrency}). ` +
      `A fee conversion is required.`
    );
  }

  return Math.abs(fee);
}


/* IBKR: supplied CSV importer stores gross Proceeds in amount, and fees in comm.
   Return all-in purchase cost or net sale proceeds; never deduct fees twice. */
function ibkrNumber(value,label){
 const text=String(value??'').trim().replace(/,/g,'');
 if(!text||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))throw new Error('IBKR '+label+' is missing or invalid.');
 const n=Number(text);if(!Number.isFinite(n))throw new Error('IBKR '+label+' is invalid.');return n;
}
function ibkrPresent(v){return v!==undefined&&v!==null&&String(v).trim()!=='';}
function getIbkrCommissionNative(t){
 const key=['comm','commission','fee','fees'].find(k=>ibkrPresent(t[k]));
 const fee=key?Math.abs(ibkrNumber(t[key],'commission')):0;if(!fee)return 0;
 const c=String(t.currency||'').trim().toUpperCase(),fc=String(t.commissionCurrency||t.feeCurrency||c).trim().toUpperCase();
 if(!c||fc!==c)throw new Error('IBKR commission currency differs from trade currency; review '+getTradeAccount(t)+' / '+getSymbol(t)+'.');return fee;
}
function getIbkrCommissionCad(t){
 const fee=getIbkrCommissionNative(t);if(!fee)return 0;
 if(ibkrPresent(t.feeCad)){const v=Math.abs(ibkrNumber(t.feeCad,'commission CAD'));if(v<=0)throw new Error('IBKR nonzero commission requires a positive CAD commission.');return v;}
 if(String(t.currency||'').trim().toUpperCase()==='CAD')return fee;
 const key=['exchRate','exchangeRate','fxRate'].find(k=>ibkrPresent(t[k]));const rate=key?ibkrNumber(t[key],'commission FX rate'):NaN;
 if(!Number.isFinite(rate)||rate<=0)throw new Error('IBKR commission requires a supported transaction FX rate for '+getTradeAccount(t)+' / '+getSymbol(t)+'.');return fee*rate;
}
function getIbkrSourceBasis(t,side,amount,fee){
 const explicit=String(t.amountBasis||'').trim().toUpperCase();if(explicit){if(!['GROSS','NET'].includes(explicit))throw new Error('IBKR amountBasis must be GROSS or NET.');return explicit;}
 if(!fee)return 'GROSS';
 const q=Math.abs(getQuantity(t)),p=ibkrPresent(t.price)?Math.abs(ibkrNumber(t.price,'price')):NaN;
 const mult=ibkrPresent(t.multiplier)?ibkrNumber(t.multiplier,'contract multiplier'):1;if(!(mult>0))throw new Error('IBKR contract multiplier must be positive.');
 if(q>0&&Number.isFinite(p)){
  const gross=q*p*mult,cash=gross+(side==='BUY'?fee:-fee),dg=Math.abs(amount-gross),dn=Math.abs(amount-cash),g=dg<=.02000001,n=dn<=.02000001;
  if(g&&!n)return 'GROSS';if(n&&!g)return 'NET';
  if(g&&n){if(dg<=1e-7&&dn>1e-7)return 'GROSS';if(dn<=1e-7&&dg>1e-7)return 'NET';throw new Error('IBKR gross/net commission basis is ambiguous for '+getTradeAccount(t)+' / '+getSymbol(t)+'. Reconcile the source amount.');}
 }
 // Known legacy parser contract, including rounded/averaged execution prices.
 if(ibkrPresent(t.amount)&&ibkrPresent(t.comm))return 'GROSS';
 if(!ibkrPresent(t.amount)&&ibkrPresent(t.grossAmount))return 'GROSS';
 throw new Error('IBKR source amount cannot be verified as gross or net for '+getTradeAccount(t)+' / '+getSymbol(t)+'. Review its import format.');
}
function getIbkrTradeAmounts(t,side){
 if(!['BUY','SELL'].includes(side))throw new Error('Invalid IBKR trade side.');
 const key=['amount','grossAmount','netAmount'].find(k=>ibkrPresent(t[k])),fee=getIbkrCommissionNative(t),feeCad=getIbkrCommissionCad(t);
 const rawNative=key?Math.abs(ibkrNumber(t[key],'trade amount')):Math.abs(getQuantity(t))*Math.abs(ibkrNumber(t.price,'price'));
 const basis=key==='netAmount'?'NET':!key?'GROSS':getIbkrSourceBasis(t,side,rawNative,fee);
 const rawCad=ibkrPresent(t.cadAmount)?Math.abs(ibkrNumber(t.cadAmount,'trade CAD amount')):ibkrPresent(t._cad)?Math.abs(ibkrNumber(t._cad,'trade CAD amount')):Math.abs(getCadAmount(t));
 if(rawNative>0&&rawCad===0)throw new Error('IBKR positive trade amount has no positive CAD valuation.');
 const sign=side==='BUY'?1:-1,nativeAmount=rawNative+(basis==='GROSS'?sign*fee:0),cadAmount=rawCad+(basis==='GROSS'?sign*feeCad:0);
 if(!Number.isFinite(nativeAmount)||!Number.isFinite(cadAmount)||nativeAmount<0||cadAmount<0)throw new Error('IBKR commission-adjusted cash amount is invalid or negative; review '+getTradeAccount(t)+' / '+getSymbol(t)+'.');
 return {nativeAmount,cadAmount,commissionNative:fee,commissionCad:feeCad,sourceBasis:basis};
}

function populateAccountFilter() {
  const selectedSource = String(els.source.value).toUpperCase();
  const previousAccount = els.account.value || 'All';

  const accounts = new Map();

  taxData.allTrades.forEach(t => {
    const source = String(t._source || '').toUpperCase();

    if (selectedSource !== 'ALL' && source !== selectedSource) {
      return;
    }

    const account = getTradeAccount(t);
    if (!account) return;

    const label = source === 'IBKR'
      ? `${account} — ${getIbkrAccountType(account)}`
      : `${account} — ${source || 'Unknown source'}`;

    accounts.set(account, label);
  });

  els.account.replaceChildren(new Option('All accounts', 'All'));

  [...accounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([account, label]) => {
      els.account.add(new Option(label, account));
    });

  els.account.value = accounts.has(previousAccount)
    ? previousAccount
    : 'All';
}

function logDividendSchema() {
  const main = taxData.dividends;
  const hsbc = taxData.hsbcDividends;

  function actionOf(row) {
    return String(
      row.action || row.transactionType || ''
    ).trim().toUpperCase();
  }

  function isWithholding(row) {
    return /WITHHOLD|WITHHELD/.test(actionOf(row));
  }

  function isDividend(row) {
    return !isWithholding(row) &&
      /DIV/.test(actionOf(row));
  }

  function isHsbc(row) {
    return String(row.source || '')
      .trim()
      .toUpperCase() === 'HSBC';
  }

  function sample(rows, predicate) {
    return rows.filter(predicate).slice(0, 2);
  }

  const sourceCounts = {};

  main.forEach(row => {
    const source = String(row.source || 'UNKNOWN')
      .trim()
      .toUpperCase();

    sourceCounts[source] =
      (sourceCounts[source] || 0) + 1;
  });

  const diagnostic = {
    counts: {
      dividends: main.length,
      hsbcDividends: hsbc.length,
      sourcesInDividends: sourceCounts
    },

    // Complete objects preserve all available field names.
    ibkrDividend: sample(
      main,
      row =>
        String(row.source || '').toUpperCase() === 'IBKR' &&
        isDividend(row)
    ),

    ibkrWithholding: sample(
      main,
      row =>
        String(row.source || '').toUpperCase() === 'IBKR' &&
        isWithholding(row)
    ),

    hsbcDividend: sample(
      hsbc.length ? hsbc : main.filter(isHsbc),
      isDividend
    ),

    hsbcWithholding: sample(
      hsbc.length ? hsbc : main.filter(isHsbc),
      isWithholding
    ),

    // Useful if source/action labels differ from expectations.
    firstMainRecord: main[0] || null,
    firstHsbcRecord: hsbc[0] || null
  };

  console.log(
    'DIVIDEND WORKSHEET SCHEMA:\n' +
    JSON.stringify(diagnostic, null, 2)
  );
}


/* Capital-gains yearly review: presentation, remaining ACB view, and isolated planning scenarios. */
const capitalYear = {
  root: null, detail: null, positionsRoot: null, tab: 'detail', ledger: new Map(), sales: [], error: '', planError: '',
  source: 'All', account: 'All', category: 'All', measure: 'gainCad', showZeroPositions: false,
  expanded: new Set(), scenarios: [], sequence: 0, cutoff: '',
  measures: {proceedsCad:'Net sale proceeds',acbCad:'ACB sold',gainCad:'Realized gain / loss',count:'Dispositions'},
  esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  },
  fmt(value, digits = 2) {
    return Number.isFinite(value)
      ? value.toLocaleString('en-CA', { minimumFractionDigits: digits === 2 ? 2 : 0, maximumFractionDigits: digits })
      : '—';
  },
  normalize(symbol) {
    const s=String(symbol || '').trim().toUpperCase(); const m=s.match(/^(\d{1,5})\.HK$/);
    return m ? m[1].padStart(5,'0')+'.HK' : s;
  },
  key(row) { return JSON.stringify([row.source,row.account,row.symbol]); },
  categoryOf(row) {
    const related=taxData.allTrades.filter(t => t._source===row.source && getTradeAccount(t)===row.account && t._symbol===row.symbol);
    if(row.source==='IBKR') {
      for(const record of [row.raw || {},...related]) {
        for(const field of ['isin','ISIN','securityId','description']) {
          const m=String(record[field] || '').toUpperCase().match(/\b([A-Z]{2}[A-Z0-9]{9}[0-9])\b/);
          if(m) return m[1].startsWith('CA') ? 'Canadian security — inferred' : m[1].startsWith('US') ? 'US security — inferred' : 'Other security — review';
        }
      }
      return 'UNKNOWN';
    }
    const rule=(taxData.stockTaxRules || []).find(r => this.normalize(r.symbol)===this.normalize(row.symbol));
    return String(rule?.shareType || row.raw?.shareType || 'UNKNOWN').toUpperCase();
  },
  ensureUI() {
    if(this.root) return;
    const card=document.getElementById('cra-gains-table')?.closest('.card');
    if(!card) return;
    const detail=document.createElement('div');
    while(card.firstChild) detail.appendChild(card.firstChild);
    const nav=document.createElement('div');nav.className='cgy-nav';
    nav.innerHTML='<button type="button" data-cgy-tab="detail">Detailed Capital Gains</button><button type="button" data-cgy-tab="positions">Remaining Positions (ACB)</button><button type="button" data-cgy-tab="year">Yearly Review &amp; Forecast</button>';
    const positionsRoot=document.createElement('section');positionsRoot.id='capital-positions-view';
    const root=document.createElement('section');root.id='capital-year-review';
    card.append(nav,detail,positionsRoot,root);this.root=root;this.detail=detail;this.positionsRoot=positionsRoot;
    card.classList.add('capital-year-card');
    nav.onclick=e => {const b=e.target.closest('[data-cgy-tab]');if(b){this.tab=b.dataset.cgyTab;this.render();}};
  },
  refresh() {
    this.ensureUI(); if(!this.root) return;
    this.error='';this.planError='';this.ledger=new Map();this.sales=[];
    try {
      this.ledger=buildAcbLedger('All','All');
      this.sales=[...this.ledger.values()].flatMap(p => p.sales).filter(r => r.includeInTotals!==false)
        .map(r => ({...r,category:this.categoryOf(r)}));
      for(const p of this.ledger.values()) p.yearCategory=this.categoryOf(p);
      this.cutoff=taxData.allTrades.map(t => fmtDate(t._date)).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().at(-1) || '';
      if(this.scenarios.length) this.error='Data refreshed: planned sales were cleared. Re-enter scenarios against the refreshed remaining positions.';
      this.scenarios=[];
    } catch(e) { this.error='Yearly ledger unavailable: '+e.message; }
    this.render();
  },
  planRows() {
    const pools=new Map([...this.ledger.values()].map(p => [this.key(p),{qty:p.qty,cad:p.costCad,native:p.costNative}]));
    return [...this.scenarios].sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id).map(s => {
      const p=this.ledger.get(s.positionKey); const pool=pools.get(s.positionKey);
      if(!p || !pool || s.qty>pool.qty+1e-7 || pool.qty<=0) throw new Error('Planned quantity exceeds the remaining position.');
      const fraction=Math.min(s.qty/pool.qty,1);
      const acbCad=pool.cad*fraction, acbNative=pool.native*fraction;
      const proceedsNative=s.qty*s.price-s.fee;
      const proceedsCad=proceedsNative*s.fx;
      pool.qty-=s.qty;pool.cad-=acbCad;pool.native-=acbNative;
      return {date:s.date,source:p.source,account:p.account,symbol:p.symbol,category:p.yearCategory,currency:p.currency,
        qtySold:s.qty,proceedsNative,proceedsCad,acbNative,acbCad,gainNative:proceedsNative-acbNative,gainCad:proceedsCad-acbCad,
        forecast:true,scenarioId:s.id};
    });
  },
  renderPositions() {
    if (!this.positionsRoot) return;
    const E = v => this.esc(v);
    const sourceFilter = String(els.source?.value || 'All').toUpperCase();
    const accountFilter = els.account?.value || 'All';
    const query = String(els.search?.value || '').trim().toLowerCase();

    const rows = [...this.ledger.values()]
      .filter(p => {
        if (sourceFilter !== 'ALL' && String(p.source || '').toUpperCase() !== sourceFilter) return false;
        if (accountFilter !== 'All' && p.account !== accountFilter) return false;
        if (!this.showZeroPositions && p.qty <= 1e-7) return false;
        if (query) {
          const hay = [p.source, p.account, p.symbol, p.currency].join(' ').toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => a.source.localeCompare(b.source) || a.account.localeCompare(b.account) || a.symbol.localeCompare(b.symbol));

    const totalCostCad = rows.reduce((sum, p) => sum + (Number.isFinite(p.costCad) ? p.costCad : 0), 0);
    const openCount = rows.filter(p => p.qty > 1e-7).length;

    this.positionsRoot.innerHTML = `
      <div class="cgy-pos-header">
        <div>
          <h3>Remaining ACB Ledger Positions</h3>
          <p class="cgy-note">
            Ending positions after all loaded transactions (latest loaded date: ${E(this.cutoff || 'unavailable')}).
            Filtered by the Source, Account, and Search controls above. Useful for reconciling year-end broker holdings and T5008 book values.
          </p>
        </div>
        <div class="cgy-controls">
          <label class="cgy-checkbox-inline">
            <input type="checkbox" data-cgy-pos-zero ${this.showZeroPositions ? 'checked' : ''}>
            Show closed (0 qty) positions
          </label>
          <button type="button" data-cgy-pos-export ${!rows.length ? 'disabled' : ''}>Export Positions CSV</button>
        </div>
      </div>
      ${this.error ? `<p class="cgy-warning">${E(this.error)}</p>` : ''}
      <div class="cgy-scroll">
        <table class="cgy-table">
          <thead>
            <tr>
              <th>Source</th>
              <th>Account</th>
              <th>Symbol</th>
              <th>CCY</th>
              <th class="cgy-num">Remaining Qty</th>
              <th class="cgy-num">Avg ACB / Unit (Native)</th>
              <th class="cgy-num">Total ACB (Native)</th>
              <th class="cgy-num">Avg ACB / Unit (CAD)</th>
              <th class="cgy-num">Total ACB (CAD)</th>
              <th class="cgy-num">Sales</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(p => {
              const avgNative = p.qty > 1e-7 ? p.costNative / p.qty : null;
              const avgCad = p.qty > 1e-7 ? p.costCad / p.qty : null;
              const accountLabel = p.source === 'IBKR' && p.account
                ? `${p.account} (${getIbkrAccountType(p.account)})`
                : (p.account || '—');
              return `
                <tr>
                  <td>${E(p.source)}</td>
                  <td>${E(accountLabel)}</td>
                  <td><strong>${E(p.symbol)}</strong></td>
                  <td>${E(p.currency || '—')}</td>
                  <td class="cgy-num">${this.fmt(p.qty, 6)}</td>
                  <td class="cgy-num">${this.fmt(avgNative, 4)}</td>
                  <td class="cgy-num">${this.fmt(p.costNative)}</td>
                  <td class="cgy-num">${this.fmt(avgCad, 4)}</td>
                  <td class="cgy-num">${this.fmt(p.costCad)}</td>
                  <td class="cgy-num">${p.sales.length}</td>
                </tr>
              `;
            }).join('') || `
              <tr>
                <td colspan="10">No ACB positions match the current filters.</td>
              </tr>
            `}
          </tbody>
          ${rows.length ? `
            <tfoot>
              <tr>
                <th colspan="8" scope="row">Displayed positions (${openCount} open / ${rows.length} listed) — Total ACB CAD</th>
                <td class="cgy-num"><strong>${E(fmtCad(totalCostCad))}</strong></td>
                <td></td>
              </tr>
            </tfoot>
          ` : ''}
        </table>
      </div>
    `;

    this.positionsRoot.onchange = e => {
      if (e.target.matches('[data-cgy-pos-zero]')) {
        this.showZeroPositions = e.target.checked;
        this.renderPositions();
      }
    };
    this.positionsRoot.onclick = e => {
      if (e.target.closest('[data-cgy-pos-export]')) {
        const headers = ['Source', 'Account', 'Account Type', 'Symbol', 'Currency', 'Remaining Qty', 'Avg ACB Native', 'Total ACB Native', 'Avg ACB CAD', 'Total ACB CAD', 'Realized Sales Count'];
        const csvRows = rows.map(p => {
          const avgNative = p.qty > 1e-7 ? (p.costNative / p.qty).toFixed(4) : '';
          const avgCad = p.qty > 1e-7 ? (p.costCad / p.qty).toFixed(4) : '';
          return [
            p.source,
            p.account,
            p.source === 'IBKR' && p.account ? getIbkrAccountType(p.account) : '',
            p.symbol,
            p.currency || '',
            p.qty,
            avgNative,
            p.costNative.toFixed(2),
            avgCad,
            p.costCad.toFixed(2),
            p.sales.length
          ];
        });
        const csv = '\uFEFF' + [headers, ...csvRows].map(r => r.map(csvEscape).join(',')).join('\r\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `CRA_Remaining_ACB_Positions_${els.source?.value || 'All'}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    };
  },
  render() {
    if(!this.root) return;
    const root=this.root,E=v=>this.esc(v);
    this.detail.hidden=this.tab!=='detail';
    if (this.positionsRoot) this.positionsRoot.hidden=this.tab!=='positions';
    root.hidden=this.tab!=='year';
    root.parentElement.querySelectorAll('[data-cgy-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cgyTab===this.tab)));
    if (this.tab==='positions') {
      this.renderPositions();
      return;
    }
    if (this.tab!=='year') return;
    let plans=[];try{plans=this.planRows();}catch(e){this.error=e.message;}
    const all=this.sales.concat(plans);
    const unique=a=>[...new Set(a)].sort();
    const sources=unique(all.map(r=>r.source));
    if(this.source!=='All'&&!sources.includes(this.source))this.source='All';
    const sr=all.filter(r=>this.source==='All'||r.source===this.source);
    const accounts=unique(sr.map(r=>r.account));
    if(this.account!=='All'&&!accounts.includes(this.account))this.account='All';
    const ar=sr.filter(r=>this.account==='All'||r.account===this.account);
    const categories=unique(ar.map(r=>r.category));
    if(this.category!=='All'&&!categories.includes(this.category))this.category='All';
    const scoped=ar.filter(r=>this.category==='All'||r.category===this.category);
    const years=unique(this.sales.map(r=>fmtDate(r.date).slice(0,4)));
    const current=String(new Date().getFullYear());
    const columns=years.map(y=>({year:y,basis:'actual',label:y+(y===current?' YTD':' Actual')}));
    unique(plans.map(r=>r.date.slice(0,4))).forEach(y=>{
      columns.push({year:y,basis:'plan',label:y+' planned sales'});
      columns.push({year:y,basis:'combined',label:y+' actual + planned'});
    });
    const tree=[{path:[],label:'All selected sources — total',rows:scoped,level:0,children:false}];
    for(const source of unique(scoped.map(r=>r.source))){
      const a=scoped.filter(r=>r.source===source);tree.push({path:[source],label:source,rows:a,level:0,children:true});
      for(const account of unique(a.map(r=>r.account))){
        const b=a.filter(r=>r.account===account);tree.push({path:[source,account],label:account,rows:b,level:1,children:true});
        for(const category of unique(b.map(r=>r.category)))tree.push({path:[source,account,category],label:category,rows:b.filter(r=>r.category===category),level:2,children:false});
      }
    }
    const visible=tree.filter(n=>n.path.length<2||(this.expanded.has(JSON.stringify(n.path.slice(0,1)))&&(n.path.length<3||this.expanded.has(JSON.stringify(n.path.slice(0,2))))));
    const select=(key,label,values)=>`<label>${label}<select data-cgy-filter="${key}"><option value="All">All</option>${values.map(v=>`<option value="${E(v)}" ${this[key]===v?'selected':''}>${E(v)}</option>`).join('')}</select></label>`;
    const positions=[...this.ledger.values()].filter(p=>p.qty>1e-7);
    const cells=[];
    const renderCell=(node,c)=>{
      const rows=node.rows.filter(r=>fmtDate(r.date).slice(0,4)===c.year&&(c.basis==='combined'||(c.basis==='plan'?r.forecast:!r.forecast)));
      const known=rows.filter(r=>Number.isFinite(r[this.measure]));
      const value=this.measure==='count'?rows.length:known.length?known.reduce((a,r)=>a+r[this.measure],0):null;
      const missing=this.measure==='count'?0:rows.length-known.length;
      cells.push({node,column:c,rows,value,missing});
      return `<td class="cgy-num ${c.basis!=='actual'?'cgy-plan':''}"><button type="button" data-cgy-cell="${cells.length-1}">${this.measure==='count'?value:this.fmt(value)}</button>${missing?`<small>${missing} missing</small>`:''}</td>`;
    };
    root.innerHTML=`<h3>Capital Gains — Yearly Review &amp; Forecast</h3>
      <p class="cgy-note">CAD · Existing ACB ledger · Independent of the detailed report's year/source/account filters. Historical totals cover loaded sale records only, not proof of complete reporting. IBKR categories are identifier-based groupings, not tax-domicile determinations.</p>
      ${this.error?`<p class="cgy-warning">${E(this.error)}</p>`:''}
      <div class="cgy-controls">${select('source','Source',sources)}${select('account','Account',accounts)}${select('category','Category',categories)}
      <label>Measure<select data-cgy-filter="measure">${Object.entries(this.measures).map(([k,v])=>`<option value="${k}" ${this.measure===k?'selected':''}>${E(v)}</option>`).join('')}</select></label>
      <button type="button" data-cgy-action="expand">Expand all</button><button type="button" data-cgy-action="collapse">Collapse all</button><button type="button" data-cgy-action="export">Export matrix CSV</button></div>
      <div class="cgy-scroll"><table class="cgy-table"><thead><tr><th>Source → Account → Category</th>${columns.map(c=>`<th class="${c.basis!=='actual'?'cgy-plan':''}">${E(c.label)}</th>`).join('')}</tr></thead><tbody>${visible.map(n=>`<tr><th style="padding-left:${12+n.level*20}px">${n.children?`<button type="button" data-cgy-node="${E(JSON.stringify(n.path))}" aria-expanded="${this.expanded.has(JSON.stringify(n.path))}">${this.expanded.has(JSON.stringify(n.path))?'−':'+'} ${E(n.label)}</button>`:E(n.label)}</th>${columns.map(c=>renderCell(n,c)).join('')}</tr>`).join('')}</tbody></table></div>
      ${!columns.length?'<p>No loaded sales or planned-sale scenarios.</p>':''}
      <details class="cgy-planning"><summary>Planned-sale forecast — manual assumptions</summary>
      <p class="cgy-note">Remaining positions are the existing engine's end-of-loaded-ledger positions (latest loaded transaction: ${E(this.cutoff||'unavailable')}). This is not a live holdings feed. Scenarios must be dated after that snapshot, assume no intervening purchases or corporate actions, and allocate the existing remaining ACB proportionally. Multiple plans for one position consume its quantity in date order. Plans stay in memory only and are cleared on data refresh. This is not a final tax-payable calculation.</p>
      <form data-cgy-form class="cgy-controls">
      <label>Remaining position<select name="position" required>${positions.map(p=>`<option value="${E(this.key(p))}">${E(p.source+' / '+p.account+' / '+p.symbol+' · '+p.qty+' '+p.currency)}</option>`).join('')}</select></label>
      <label>Sale date<input name="date" type="date" min="${E(this.minimumPlanDate())}" value="${E(this.minimumPlanDate())}" required></label>
      <label>Quantity<div class="cgy-qty-wrap"><input name="qty" type="number" min="0.00000001" step="any" placeholder="Shares" required><button type="button" data-cgy-action="max-qty" ${!positions.length?'disabled':''}>Sell all</button></div></label>
      <label>Price / unit (<span data-cgy-ccy>CCY</span>)<input name="price" type="number" min="0" step="any" placeholder="0.00" required></label>
      <label>Selling fee (<span data-cgy-ccy>CCY</span>)<input name="fee" type="number" min="0" step="any" value="0" required></label>
      <label>CAD per 1 native unit<input name="fx" type="number" min="0.00000001" step="any" placeholder="e.g. 1.38" required></label>
      <button type="submit" ${!positions.length?'disabled':''}>Add planned sale</button></form>
      <div class="cgy-plan-helper" data-cgy-plan-helper></div>
      <div class="cgy-plan-preview" data-cgy-plan-preview></div>
      ${this.planError?`<p class="cgy-warning" role="alert">${E(this.planError)}</p>`:''}
      <p class="cgy-note">CAD positions require FX = 1. Estimated proceeds = quantity × price − selling fee; estimated gain = CAD proceeds − allocated existing CAD ACB. Historical selling fees remain handled by the original engine and are not deducted twice.</p>
      <ul>${this.scenarios.map(p=>{const row=plans.find(r=>r.scenarioId===p.id);return `<li>${E(p.date)} · ${E(row?.symbol)} · ${p.qty} units · estimated gain CAD ${this.fmt(row?.gainCad)} <button type="button" data-cgy-remove="${p.id}">Remove</button></li>`;}).join('')}</ul>
      <button type="button" data-cgy-action="clear">Clear planned sales</button>
      </details><div data-cgy-records></div>`;

    const form = root.querySelector('[data-cgy-form]');
    const updatePlanHelper = () => {
      if (!form) return;
      const p = this.ledger.get(form.elements.position?.value);
      const helperEl = root.querySelector('[data-cgy-plan-helper]');
      const previewEl = root.querySelector('[data-cgy-plan-preview]');
      root.querySelectorAll('[data-cgy-ccy]').forEach(el => {
        el.textContent = p?.currency || 'CCY';
      });
      if (!p) {
        if (helperEl) helperEl.textContent = 'No open positions available.';
        if (previewEl) previewEl.textContent = '';
        return;
      }
      const avgCad = p.qty > 0 ? p.costCad / p.qty : 0;
      const avgNative = p.qty > 0 ? p.costNative / p.qty : 0;
      if (p.currency === 'CAD' && form.elements.fx) {
        form.elements.fx.value = '1';
      }
      if (helperEl) {
        helperEl.textContent = `Available: ${this.fmt(p.qty, 6)} ${p.symbol} · Avg ACB: ${this.fmt(avgCad, 4)} CAD/unit (${this.fmt(avgNative, 4)} ${p.currency}/unit) · Total remaining ACB: ${fmtCad(p.costCad)}`;
      }
      const q = Number(form.elements.qty?.value);
      const pr = Number(form.elements.price?.value);
      const fe = Number(form.elements.fee?.value || 0);
      const fx = Number(form.elements.fx?.value);
      if (previewEl) {
        if (Number.isFinite(q) && q > 0 && Number.isFinite(pr) && pr >= 0 && Number.isFinite(fe) && fe >= 0 && Number.isFinite(fx) && fx > 0) {
          const frac = Math.min(q / p.qty, 1);
          const estProcCad = (q * pr - fe) * fx;
          const estAcbCad = p.costCad * frac;
          const estGainCad = estProcCad - estAcbCad;
          previewEl.textContent = `Live preview: Est. Proceeds ${fmtCad(estProcCad)} − Est. ACB ${fmtCad(estAcbCad)} = Est. Gain/Loss ${fmtCad(estGainCad)}`;
        } else {
          previewEl.textContent = '';
        }
      }
    };
    updatePlanHelper();

    root.oninput = e => {
      if (e.target.closest('[data-cgy-form]')) updatePlanHelper();
    };
    root.onchange=e=>{
      if (e.target.name === 'position' && e.target.closest('[data-cgy-form]')) {
        const p = this.ledger.get(e.target.value);
        if (form?.elements.fx) form.elements.fx.value = p?.currency === 'CAD' ? '1' : '';
        updatePlanHelper();
        return;
      }
      const k=e.target.dataset.cgyFilter;if(!k)return;
      this[k]=e.target.value;if(k==='source'){this.account='All';this.category='All';}if(k==='account')this.category='All';this.render();
    };
    root.onsubmit=e=>{
      if(!e.target.matches('[data-cgy-form]'))return;e.preventDefault();
      const f=new FormData(e.target),positionKey=f.get('position'),p=this.ledger.get(positionKey);
      const entry={id:++this.sequence,positionKey,date:String(f.get('date')),qty:Number(f.get('qty')),price:Number(f.get('price')),fee:Number(f.get('fee')),fx:Number(f.get('fx'))};
      try{
        if(!p)throw new Error('Select a remaining position.');
        if(entry.date<this.minimumPlanDate()||!/^\d{4}-\d{2}-\d{2}$/.test(entry.date))throw new Error('Choose a sale date on or after '+this.minimumPlanDate()+'.');
        if(![entry.qty,entry.price,entry.fee,entry.fx].every(Number.isFinite)||entry.qty<=0||entry.price<0||entry.fee<0||entry.fx<=0)throw new Error('Enter valid quantity, price, fee and FX assumptions.');
        if(p.currency==='CAD'&&entry.fx!==1)throw new Error('Use FX = 1 for CAD positions.');
        if(entry.fee>entry.qty*entry.price)throw new Error('Selling fee exceeds gross proceeds.');
        this.scenarios.push(entry);
        try{this.planRows();}catch(err){this.scenarios=this.scenarios.filter(r=>r.id!==entry.id);throw err;}
        this.error='';this.planError='';this.render();this.root.querySelector('.cgy-planning').open=true;
      }catch(err){this.planError=err.message;this.render();this.root.querySelector('.cgy-planning').open=true;}
    };
    root.onclick=e=>{
      const node=e.target.closest('[data-cgy-node]');if(node){const k=node.dataset.cgyNode;if(this.expanded.has(k))this.expanded.delete(k);else this.expanded.add(k);this.render();return;}
      const remove=e.target.closest('[data-cgy-remove]');if(remove){this.scenarios=this.scenarios.filter(p=>p.id!==Number(remove.dataset.cgyRemove));this.planError='';this.render();this.root.querySelector('.cgy-planning').open=true;return;}
      const action=e.target.closest('[data-cgy-action]')?.dataset.cgyAction;
      if(action==='max-qty'){
        const p=this.ledger.get(form?.elements.position?.value);
        if(p&&form?.elements.qty){form.elements.qty.value=String(p.qty);updatePlanHelper();}
        return;
      }
      if(action==='expand'||action==='collapse'){this.expanded.clear();if(action==='expand')tree.filter(n=>n.children).forEach(n=>this.expanded.add(JSON.stringify(n.path)));this.render();return;}
      if(action==='clear'){this.scenarios=[];this.planError='';this.render();return;}
      if(action==='export'){
        const lines=[['Measure','Source','Account','Category','Year','Basis','Value CAD or count','Missing','Records']];
        cells.forEach(c=>lines.push([this.measures[this.measure],...Array.from({length:3},(_,i)=>c.node.path[i]||''),c.column.year,c.column.basis,c.value??'',c.missing,c.rows.length]));
        const quote=v=>{let t=String(v);if(typeof v==='string'&&/^[=+\-@\t\r\n]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';};
        const url=URL.createObjectURL(new Blob(['\uFEFF',lines.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}));
        const a=document.createElement('a');a.href=url;a.download='Capital_Gains_Yearly_Matrix.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
      }
      const b=e.target.closest('[data-cgy-cell]');if(!b)return;const c=cells[Number(b.dataset.cgyCell)];
      const supportingRows = [...c.rows].sort(
        (a, b) => new Date(a.date) - new Date(b.date)
      );

      root.querySelector('[data-cgy-records]').innerHTML = `
        <h4>
          ${E(c.node.label)}
          · ${E(c.column.label)}
          — Capital-gains supporting records
        </h4>

        <p class="cgy-note">
          Proceeds, ACB and gain/loss are shown in both
          native currency and CAD. Proceeds are net of
          selling fees under the existing ledger calculation;
          selling fees are not deducted again.
        </p>

        <div class="cgy-scroll">
          <table class="cgy-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Source</th>
                <th>Account</th>
                <th>Symbol</th>
                <th>Category</th>
                <th class="cgy-num">Quantity</th>
                <th>CCY</th>

                <th class="cgy-num">Proceeds Native</th>
                <th class="cgy-num">ACB Native</th>
                <th class="cgy-num">Gain/Loss Native</th>

                <th class="cgy-num">Proceeds CAD</th>
                <th class="cgy-num">ACB CAD</th>
                <th class="cgy-num">Gain/Loss CAD</th>

                <th>Basis</th>
              </tr>
            </thead>

            <tbody>
              ${
                supportingRows.map(row => `
                  <tr>
                    <td>${E(fmtDate(row.date))}</td>
                    <td>${E(row.source)}</td>
                    <td>${E(row.account)}</td>
                    <td>${E(row.symbol)}</td>
                    <td>${E(row.category)}</td>

                    <td class="cgy-num">
                      ${E(row.qtySold)}
                    </td>

                    <td>${E(row.currency || '—')}</td>

                    <td class="cgy-num">
                      ${this.fmt(row.proceedsNative)}
                    </td>

                    <td class="cgy-num">
                      ${this.fmt(row.acbNative)}
                    </td>

                    <td class="cgy-num">
                      ${this.fmt(row.gainNative)}
                    </td>

                    <td class="cgy-num">
                      ${this.fmt(row.proceedsCad)}
                    </td>

                    <td class="cgy-num">
                      ${this.fmt(row.acbCad)}
                    </td>

                    <td class="cgy-num">
                      ${this.fmt(row.gainCad)}
                    </td>

                    <td>
                      ${
                        row.forecast
                          ? 'Planned-sale estimate'
                          : 'Actual ledger sale'
                      }
                    </td>
                  </tr>
                `).join('') || `
                  <tr>
                    <td colspan="14">—</td>
                  </tr>
                `
              }
            </tbody>
          </table>
        </div>
      `;
    };
  },
  minimumPlanDate() {
    const today=new Date();const local=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
    if(!this.cutoff||this.cutoff<local)return local;
    const next=new Date(this.cutoff+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);return next.toISOString().slice(0,10);
  }
};

/* ---------------- Events and init ---------------- */

els.year.addEventListener('change', CapitalGains);
els.source.addEventListener('change', () => {
  populateAccountFilter();
  CapitalGains();
});

els.account.addEventListener('change', CapitalGains);
if (els.action) els.action.addEventListener('change', CapitalGains);
if (els.search) els.search.addEventListener('input', CapitalGains);

if (els.clear) {
  els.clear.addEventListener('click', () => {
    els.source.value = 'All';
    populateAccountFilter();
    els.account.value = 'All';
    if (els.action) els.action.value = 'All';
    if (els.search) els.search.value = '';
    CapitalGains();
  });
}

if (els.copyTotals) {
  els.copyTotals.addEventListener('click', async () => {
    const t = lastSummaryTotals;
    const text = [
      `CRA Capital Gains Summary (${t.year || 'All'} | ${t.source} | ${t.account})`,
      `Dispositions: ${t.count}`,
      `Total Proceeds CAD: ${t.proceeds.toFixed(2)}`,
      `Total ACB CAD: ${t.acb.toFixed(2)}`,
      `Net Capital Gain/Loss CAD: ${t.gain.toFixed(2)}`,
      t.gain < 0
        ? `Net Capital Loss (50%): ${t.loss.toFixed(2)}`
        : `Taxable Capital Gain (50% / Line 12700 preview): ${t.taxable.toFixed(2)}`
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied CAD capital-gains totals to clipboard.');
    } catch (err) {
      setStatus('Clipboard unavailable; copy totals from the summary cards above.', true);
    }
  });
}

if (els.saveGasBtn) {
  els.saveGasBtn.addEventListener('click', async () => {
    const raw = String(els.gasUrlInput?.value || '').trim();
    if (!raw) {
      localStorage.removeItem('ibkr_gas_url');
      syncGasUi();
      setStatus('Cleared Google Sheets Web App URL.', true);
      return;
    }
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== 'https:') throw new Error('URL must start with https://');
      localStorage.setItem('ibkr_gas_url', raw);
      if (els.gasConfig) els.gasConfig.open = false;
      syncGasUi();
      await loadTaxData();
    } catch (err) {
      setStatus(`Invalid Web App URL: ${err.message}`, true);
    }
  });
}

document.querySelectorAll('#cra-gains-table thead th.sortable').forEach(th => {
  th.addEventListener('click', () => {
    const key = th.dataset.sort;
    if (tableSort.key === key) {
      tableSort.dir = tableSort.dir === 'asc' ? 'desc' : 'asc';
    } else {
      tableSort.key = key;
      tableSort.dir = key === 'date' ? 'asc' : 'desc';
    }
    CapitalGains();
  });
});

let activeWorksheetView = 'gains';

function setWorksheetView(view) {
  activeWorksheetView = ['gains', 'positions', 'dividends', 'readiness', 'all'].includes(view)
    ? view
    : 'gains';

  const gainsCard = document.getElementById('cra-gains-card');
  const divCard = document.getElementById('foreign-dividend-worksheet');
  const readyCard = document.getElementById('tax-readiness');

  const showGains = ['gains', 'positions', 'all'].includes(activeWorksheetView);
  const showDivs = ['dividends', 'all'].includes(activeWorksheetView);
  const showReady = ['readiness', 'all'].includes(activeWorksheetView);

  if (gainsCard) gainsCard.classList.toggle('cra-section-collapsed', !showGains);
  if (divCard) divCard.classList.toggle('cra-section-collapsed', !showDivs);
  if (readyCard) readyCard.classList.toggle('cra-section-collapsed', !showReady);

  if (activeWorksheetView === 'positions') {
    capitalYear.ensureUI();
    capitalYear.tab = 'positions';
    capitalYear.render();
  } else if (activeWorksheetView === 'gains' && capitalYear.tab === 'positions') {
    capitalYear.ensureUI();
    capitalYear.tab = 'detail';
    capitalYear.render();
  }

  document.querySelectorAll('#cra-workflow-strip [data-cra-view]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.craView === activeWorksheetView));
  });
}

function updateWorkflowGuide() {
  const guide = document.getElementById('cra-next-guide');
  if (!guide) return;

  const gasUrl = getGasUrl();
  if (!gasUrl) {
    guide.innerHTML = '<strong>Next step:</strong> Expand <em>Data connection</em> above, paste your Google Sheets Web App URL, and click <em>Save URL &amp; Reload</em>.';
    return;
  }

  const divRows = typeof window.getDividendReadinessSnapshot === 'function'
    ? window.getDividendReadinessSnapshot()
    : [];
  const selectedYear = els.year?.value || '';
  const yearDivIssues = divRows.filter(r =>
    (!selectedYear || String(r.date || '').slice(0, 4) === String(selectedYear)) &&
    r.source !== 'IBKR' &&
    !['balanced', 'recordedTax'].includes(r.reconciliationCategory)
  ).length;

  const readySummary = document.querySelector('#tax-readiness summary');
  const readyBtn = document.querySelector('#cra-workflow-strip [data-cra-view="readiness"]');
  const readyBadge = document.querySelector('#tax-readiness')?.dataset.trOpenCount;
  if (readyBtn && readyBadge !== undefined) {
    readyBtn.textContent = Number(readyBadge) > 0
      ? `4. Tax Readiness (${readyBadge} open)`
      : '4. Tax Readiness ✓';
  }

  const divBtn = document.querySelector('#cra-workflow-strip [data-cra-view="dividends"]');
  if (divBtn && divRows.length) {
    divBtn.textContent = yearDivIssues > 0
      ? `3. Foreign Dividends (${yearDivIssues} review)`
      : '3. Foreign Dividends ✓';
  }

  if (!taxData.allTrades.length) {
    guide.innerHTML = '<strong>Next step:</strong> Click <em>Refresh</em> to load your investment transactions from Google Sheets.';
    return;
  }

  if (yearDivIssues > 0) {
    guide.innerHTML = `<strong>Next recommended step:</strong> Review <strong>${yearDivIssues}</strong> HSBC dividend/withholding item(s) for ${selectedYear || 'selected year'} in <button type="button" class="cra-guide-link" data-cra-guide-go="dividends">3. Foreign Dividends</button>, then check <button type="button" class="cra-guide-link" data-cra-guide-go="readiness">4. Tax Readiness</button>.`;
    return;
  }

  if (readyBadge !== undefined && Number(readyBadge) > 0) {
    guide.innerHTML = `<strong>Next recommended step:</strong> Resolve or confirm <strong>${readyBadge}</strong> item(s) in <button type="button" class="cra-guide-link" data-cra-guide-go="readiness">4. Tax Readiness</button>, then proceed to <button type="button" class="cra-guide-link" data-cra-guide-go="t1">5. T1 Preparation →</button>.`;
    return;
  }

  guide.innerHTML = `<strong>Investment worksheets ready:</strong> Verify your capital gains (${lastSummaryTotals.count} dispositions, Taxable 50%: ${fmtCad(lastSummaryTotals.taxable)}) and open <button type="button" class="cra-guide-link" data-cra-guide-go="t1">5. T1 Preparation →</button>.`;
}

document.getElementById('cra-next-guide')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-cra-guide-go]');
  if (!btn) return;
  const target = btn.dataset.craGuideGo;
  if (target === 't1') {
    document.querySelector('#cra-workspace-header button[data-workspace="t1"]')?.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  setWorksheetView(target);
});

document.getElementById('cra-workflow-strip')?.addEventListener('click', e => {
  const viewBtn = e.target.closest('[data-cra-view]');
  if (viewBtn) {
    setWorksheetView(viewBtn.dataset.craView);
    return;
  }
  const btn = e.target.closest('[data-cra-jump]');
  if (!btn) return;
  if (btn.dataset.craJump === 't1') {
    const t1Btn = document.querySelector('#cra-workspace-header button[data-workspace="t1"]');
    if (t1Btn) {
      t1Btn.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
});

els.refresh.addEventListener('click', async () => {
  try {
    await loadTaxData();
    setWorksheetView(activeWorksheetView);
    updateWorkflowGuide();
  } catch (err) {
    console.error(err);
    setStatus(`Failed to load data: ${err.message}`, true);
  }
});

els.export.addEventListener('click', exportCraCsv);

window.addEventListener('t1-investment-data-ready', () => {
  setWorksheetView(activeWorksheetView);
  updateWorkflowGuide();
});

(async function initTaxPage() {
  try {
    setWorksheetView('gains');
    await loadTaxData();
    setWorksheetView(activeWorksheetView);
    updateWorkflowGuide();
  } catch (err) {
    console.error(err);
    setStatus(`Failed to initialize tax page: ${err.message}`, true);
  }
})();
