// ==========================================
// 1. NAVIGASI SIDEBAR & TABLEAU VIEWPORT
// ==========================================
const menuBtns = document.querySelectorAll('.menu-btn');
const vizContainer = document.getElementById('vizContainer');
const tableauViewWrapper = document.getElementById('tableauViewWrapper');
const publicViewWrapper = document.getElementById('publicViewWrapper');
const subtitleEl = document.getElementById('activeMenuSubtitle');

const leftSidebar = document.getElementById('leftSidebar');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');

const activeClasses = ['bg-slate-900', 'text-white', 'font-semibold'];
const inactiveClasses = ['text-slate-600', 'font-medium', 'hover:bg-slate-100', 'hover:text-slate-900'];

function openMobileSidebar() {
  leftSidebar.classList.remove('-translate-x-full');
  sidebarBackdrop.classList.remove('hidden');
}

function closeMobileSidebar() {
  leftSidebar.classList.add('-translate-x-full');
  sidebarBackdrop.classList.add('hidden');
}

mobileMenuBtn.addEventListener('click', () => {
  leftSidebar.classList.contains('-translate-x-full') ? openMobileSidebar() : closeMobileSidebar();
});
sidebarBackdrop.addEventListener('click', closeMobileSidebar);

menuBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    menuBtns.forEach(b => {
      b.classList.remove(...activeClasses);
      b.classList.add(...inactiveClasses);
    });
    btn.classList.remove(...inactiveClasses);
    btn.classList.add(...activeClasses);

    if (subtitleEl && btn.dataset.subtitle) {
      subtitleEl.textContent = btn.dataset.subtitle;
    }
    closeMobileSidebar();

    if (btn.dataset.mode === 'tableau') {
      publicViewWrapper.classList.add('hidden');
      tableauViewWrapper.classList.remove('hidden');
      renderTableauViz(btn.dataset.src);
    } else {
      tableauViewWrapper.classList.add('hidden');
      publicViewWrapper.classList.remove('hidden');
      if (allTransactions.length > 0) {
        requestAnimationFrame(() => {
          renderAll();
          Object.values(charts).forEach(ch => ch && ch.resize());
        });
      }
    }
  });
});

function isMobileViewport() {
  return window.matchMedia('(max-width: 767px)').matches;
}

function applyTableauDeviceSizing() {
  const vizEl = document.getElementById('tableauViz');
  if (!vizEl) return;
  const mobile = isMobileViewport();
  vizEl.setAttribute('device', mobile ? 'phone' : 'desktop');
  if (mobile) {
    vizEl.style.display = 'block';
    vizEl.style.width = '100%';
    vizEl.style.minWidth = '0';
    vizEl.style.maxWidth = '100%';
    vizEl.style.height = 'auto';
    vizEl.style.minHeight = '100%';
    vizEl.style.border = '0';
    vizEl.style.outline = 'none';
    vizEl.style.touchAction = 'pan-y';
  } else {
    vizEl.style.display = 'block';
    vizEl.style.width = '1388px';
    vizEl.style.minWidth = '1388px';
    vizEl.style.maxWidth = '1388px';
    vizEl.style.height = '100%';
    vizEl.style.border = '0';
    vizEl.style.outline = 'none';
    vizEl.style.touchAction = 'pan-x pan-y';
  }
}

function renderTableauViz(srcUrl) {
  const mobile = isMobileViewport();
  const deviceAttr = mobile ? 'phone' : 'desktop';
  const inlineStyle = mobile
    ? 'display: block; width: 100%; min-width: 0; max-width: 100%; height: auto; min-height: 100%; border: 0; outline: none; touch-action: pan-y;'
    : 'display: block; width: 1388px; height: 100%; border: 0; outline: none; touch-action: pan-x pan-y;';

  vizContainer.innerHTML = `
    <tableau-viz 
      id="tableauViz" 
      src="${srcUrl}" 
      toolbar="bottom" 
      hide-tabs
      device="${deviceAttr}"
      style="${inlineStyle}"
      class="rounded-xs">
    </tableau-viz>
  `;
}

let lastIsMobile = isMobileViewport();
let chartResizeTimer = null;

window.addEventListener('resize', () => {
  const nowMobile = isMobileViewport();
  applyTableauDeviceSizing();
  if (nowMobile !== lastIsMobile) {
    lastIsMobile = nowMobile;
    const activeTableauBtn = document.querySelector('.menu-btn[data-mode="tableau"].bg-slate-900') || document.getElementById('btnDash1');
    if (!tableauViewWrapper.classList.contains('hidden') && activeTableauBtn?.dataset.src) {
      renderTableauViz(activeTableauBtn.dataset.src);
    }
  }

  if (!isExportingPdf && allTransactions.length > 0 && !publicViewWrapper.classList.contains('hidden')) {
    clearTimeout(chartResizeTimer);
    chartResizeTimer = setTimeout(() => {
      renderAll();
    }, 150);
  }
});

applyTableauDeviceSizing();

// ==========================================
// 2. LOGIKA KEUANGAN, DRAG-DROP & EXPORT STATE
// ==========================================
let allTransactions = [];
let currentSourceName = 'Rekap_Keuangan';
let charts = {};
let latestOverviewState = null;
let latestBiState = null;
let isExportingPdf = false;

const formatRp = (val) => 'Rp ' + Math.round(val || 0).toLocaleString('id-ID');
const formatNum = (val) => Math.round(val || 0).toLocaleString('id-ID');

function getChartResponsiveMetrics() {
  if (isExportingPdf) {
    return {
      isXs: false,
      isMobile: false,
      tickFont: 9.5,
      dataLabelFont: 9.5,
      yAxisMaxWidth: 110,
      hBarRightPad: 58,
      barThickness: 40
    };
  }
  const w = window.innerWidth || 1024;
  if (w < 480) {
    return {
      isXs: true,
      isMobile: true,
      tickFont: 8,
      dataLabelFont: 8,
      yAxisMaxWidth: 74,
      hBarRightPad: 42,
      barThickness: 28
    };
  }
  if (w < 768) {
    return {
      isXs: false,
      isMobile: true,
      tickFont: 8.5,
      dataLabelFont: 8.5,
      yAxisMaxWidth: 86,
      hBarRightPad: 48,
      barThickness: 32
    };
  }
  return {
    isXs: false,
    isMobile: false,
    tickFont: 9,
    dataLabelFont: 9,
    yAxisMaxWidth: 96,
    hBarRightPad: 54,
    barThickness: 38
  };
}

function formatAxisTick(val) {
  const num = Number(val || 0);
  const rm = getChartResponsiveMetrics();
  if (!rm.isMobile || isExportingPdf) {
    return num.toLocaleString('id-ID');
  }
  const abs = Math.abs(num);
  if (abs >= 1_000_000) {
    return (num / 1_000_000).toFixed(1).replace('.0', '').replace('.', ',') + 'jt';
  }
  if (abs >= 1_000) {
    return Math.round(num / 1_000) + 'rb';
  }
  return String(num);
}

const fileInput = document.getElementById('fileInput');
const btnLoadDemo = document.getElementById('btnLoadDemo');
const btnDownloadTemplate = document.getElementById('btnDownloadTemplate');
const publicAlert = document.getElementById('publicAlert');
const publicEmptyState = document.getElementById('publicEmptyState');
const publicDashboardContent = document.getElementById('publicDashboardContent');
const loadedFileBadge = document.getElementById('loadedFileBadge');
const monthFilterSelect = document.getElementById('monthFilterSelect');
const overviewMonthFilterWrap = document.getElementById('overviewMonthFilterWrap');

const exportPdfDropdownWrap = document.getElementById('exportPdfDropdownWrap');
const btnExportPdfMenu = document.getElementById('btnExportPdfMenu');
const exportPdfDropdown = document.getElementById('exportPdfDropdown');

const subTabOverview = document.getElementById('subTabOverview');
const subTabPredictive = document.getElementById('subTabPredictive');
const overviewSection = document.getElementById('overviewSection');
const predictiveSection = document.getElementById('predictiveSection');

const overviewTargetInput = document.getElementById('overviewTargetInput');
const inputTargetTabungan = document.getElementById('inputTargetTabungan');
const inputDanaDarurat = document.getElementById('inputDanaDarurat');
const sliderPangkas = document.getElementById('sliderPangkas');
const labelPangkasVal = document.getElementById('labelPangkasVal');

const inputAktualDebit = document.getElementById('inputAktualDebit');
const inputAktualKredit = document.getElementById('inputAktualKredit');

const subTabActiveClass = 'px-3 py-1.5 sm:py-1 text-xs font-semibold rounded-md bg-white text-slate-900 shadow-2xs cursor-pointer transition-all text-center';
const subTabInactiveClass = 'px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md text-slate-600 hover:text-slate-900 cursor-pointer transition-all text-center';

if (typeof ResizeObserver !== 'undefined' && publicViewWrapper) {
  const ro = new ResizeObserver(() => {
    if (!isExportingPdf && !publicViewWrapper.classList.contains('hidden')) {
      Object.values(charts).forEach(ch => ch && ch.resize());
    }
  });
  ro.observe(publicViewWrapper);
}

// ==========================================
// DROPDOWN SUMBER DANA DARURAT (OTOMATIS DI BAWAH INPUT DANA DARURAT)
// ==========================================
let selectSumberDarurat = document.getElementById('selectSumberDarurat');

function setupSumberDaruratControl() {
  if (!inputDanaDarurat || selectSumberDarurat) return;
  const parentBox = inputDanaDarurat.parentElement;
  if (!parentBox) return;

  selectSumberDarurat = document.createElement('select');
  selectSumberDarurat.id = 'selectSumberDarurat';
  selectSumberDarurat.title = 'Pilih sumber pemotongan dana darurat';
  selectSumberDarurat.className = 'mt-1 w-full border border-slate-300 bg-white rounded-xs px-1.5 py-0.5 text-[10px] font-medium text-slate-700 focus:outline-none focus:border-slate-900 cursor-pointer';
  selectSumberDarurat.innerHTML = `
    <option value="AUTO_50">Otomatis (Maks. 50% Tabungan + Belanja)</option>
    <option value="EXPENSE_FIRST">Prioritas Pangkas Belanja Dulu</option>
    <option value="SAVINGS_ONLY">Potong Tabungan Saja (Stop Nabung)</option>
  `;

  parentBox.appendChild(selectSumberDarurat);
  selectSumberDarurat.addEventListener('change', () => {
    renderPredictiveSection();
  });
}

setupSumberDaruratControl();

function getSumberDaruratMode() {
  return selectSumberDarurat?.value || 'AUTO_50';
}

// ==========================================
// SINKRONISASI KOTAK KETIK % & SLIDER PANGKAS (0% - 50%)
// ==========================================
let inputPangkas = document.getElementById('inputPangkas');

function setupPangkasControls() {
  if (!sliderPangkas) return;
  sliderPangkas.min = '0';
  sliderPangkas.max = '50';
  sliderPangkas.step = '0.5';

  if (!inputPangkas && labelPangkasVal) {
    const wrap = document.createElement('span');
    wrap.id = 'pangkasInputWrap';
    wrap.className = 'inline-flex items-center gap-0.5 border border-slate-300 bg-white rounded-xs px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-900 flex-shrink-0';

    inputPangkas = document.createElement('input');
    inputPangkas.type = 'number';
    inputPangkas.id = 'inputPangkas';
    inputPangkas.min = '0';
    inputPangkas.max = '50';
    inputPangkas.step = '0.01';
    inputPangkas.value = Number(sliderPangkas.value || 0).toFixed(2);
    inputPangkas.className = 'w-10 text-right bg-transparent focus:outline-none metric-num text-slate-900';

    const pctSuffix = document.createElement('span');
    pctSuffix.textContent = '%';
    pctSuffix.className = 'text-slate-500';

    wrap.appendChild(inputPangkas);
    wrap.appendChild(pctSuffix);
    labelPangkasVal.replaceWith(wrap);
  } else if (inputPangkas) {
    inputPangkas.min = '0';
    inputPangkas.max = '50';
    inputPangkas.step = '0.01';
  }

  const clampPangkas = (raw) => {
    const num = parseFloat(String(raw).replace(',', '.'));
    if (isNaN(num)) return 0;
    return Math.min(50, Math.max(0, num));
  };

  sliderPangkas.addEventListener('input', () => {
    const val = clampPangkas(sliderPangkas.value);
    if (inputPangkas) inputPangkas.value = val.toFixed(2);
    if (labelPangkasVal && labelPangkasVal.isConnected) {
      labelPangkasVal.textContent = val.toFixed(2).replace('.', ',') + '%';
    }
    renderPredictiveSection();
  });

  if (inputPangkas) {
    inputPangkas.addEventListener('input', () => {
      const val = clampPangkas(inputPangkas.value);
      sliderPangkas.value = String(val);
      renderPredictiveSection();
    });

    inputPangkas.addEventListener('blur', () => {
      const val = clampPangkas(inputPangkas.value);
      inputPangkas.value = val.toFixed(2);
      sliderPangkas.value = String(val);
      renderPredictiveSection();
    });
  }
}

setupPangkasControls();

function getPangkasPercent() {
  if (inputPangkas && document.activeElement === inputPangkas) {
    const v = parseFloat(String(inputPangkas.value).replace(',', '.'));
    return isNaN(v) ? 0 : Math.min(50, Math.max(0, v));
  }
  const v = parseFloat(sliderPangkas?.value || inputPangkas?.value || 0);
  return isNaN(v) ? 0 : Math.min(50, Math.max(0, v));
}

if (publicEmptyState) {
  publicEmptyState.addEventListener('click', () => fileInput.click());

  ['dragenter', 'dragover'].forEach(evtName => {
    publicEmptyState.addEventListener(evtName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      publicEmptyState.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach(evtName => {
    publicEmptyState.addEventListener(evtName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      publicEmptyState.classList.remove('drag-over');
    });
  });

  publicEmptyState.addEventListener('drop', (e) => {
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) readSpreadsheetFile(droppedFile);
  });
}

btnExportPdfMenu.addEventListener('click', (e) => {
  e.stopPropagation();
  exportPdfDropdown.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  if (!exportPdfDropdownWrap.contains(e.target)) {
    exportPdfDropdown.classList.add('hidden');
  }
});

document.querySelectorAll('.export-pdf-option').forEach(btn => {
  btn.addEventListener('click', () => {
    exportPdfDropdown.classList.add('hidden');
    exportFinancialPdf(btn.dataset.pdfScope || 'FULL');
  });
});

subTabOverview.addEventListener('click', () => {
  subTabOverview.className = subTabActiveClass;
  subTabPredictive.className = subTabInactiveClass;
  overviewSection.classList.remove('hidden');
  predictiveSection.classList.add('hidden');
  overviewMonthFilterWrap.classList.remove('hidden');
  requestAnimationFrame(() => {
    ['daily', 'payment', 'expCat', 'incCat'].forEach(k => charts[k]?.resize());
  });
});

subTabPredictive.addEventListener('click', () => {
  subTabPredictive.className = subTabActiveClass;
  subTabOverview.className = subTabInactiveClass;
  predictiveSection.classList.remove('hidden');
  overviewSection.classList.add('hidden');
  overviewMonthFilterWrap.classList.add('hidden');
  renderPredictiveSection();
  requestAnimationFrame(() => {
    ['debitHaWma', 'kreditHaWma', 'predTabungan', 'optTabungan', 'anomaly', 'optCat'].forEach(k => charts[k]?.resize());
  });
});

const publicAlertText = document.getElementById('publicAlertText');
const btnCloseAlert = document.getElementById('btnCloseAlert');
btnCloseAlert.addEventListener('click', () => {
  publicAlert.classList.add('hidden');
});

function showAlert(msg, isError = false) {
  publicAlertText.textContent = msg;
  publicAlert.className = isError
    ? 'rounded-lg px-3.5 py-2 text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 flex items-start justify-between gap-2'
    : 'rounded-lg px-3.5 py-2 text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-start justify-between gap-2';
  publicAlert.classList.remove('hidden');
}

function parseNominal(raw) {
  if (typeof raw === 'number') return raw;
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[^0-9,-]/g, '').replace(/\./g, '').replace(',', '.');
  return parseFloat(cleaned) || 0;
}

function parseDateValue(raw) {
  if (!raw) return null;
  if (raw instanceof Date && !isNaN(raw)) return raw;
  if (typeof raw === 'number') {
    const utcDays = Math.floor(raw - 25569);
    return new Date(utcDays * 86400 * 1000);
  }
  const str = String(raw).trim();
  const dmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  }
  const parsed = new Date(str);
  return isNaN(parsed) ? null : parsed;
}

function classifyBucket503020(kategori, explicitBucket) {
  if (explicitBucket) {
    const b = explicitBucket.toLowerCase();
    if (b.includes('sav') || b.includes('tabung')) return 'Savings';
    if (b.includes('want')) return 'Wants';
    if (b.includes('need')) return 'Needs';
  }
  const k = kategori.toLowerCase();
  if (k.includes('tabung') || k.includes('saving')) return 'Savings';
  if (k.includes('sosial') || k.includes('hiburan') || k.includes('hobi')) return 'Wants';
  return 'Needs';
}

function mapToSaldoGroup(rawSaldo, rawMetode) {
  const s = String(rawSaldo || '').trim().toLowerCase();
  const m = String(rawMetode || '').trim().toLowerCase();
  const val = (s && s !== '-') ? s : m;

  if (val.includes('tunai') || val.includes('cash')) return 'Tunai';
  if (val.includes('wallet') || val.includes('ewallet') || val.includes('e-wallet') || val.includes('dana') || val.includes('ovo') || val.includes('gopay') || val.includes('shopeepay')) {
    return 'E-Wallet';
  }
  if (val.includes('transfer') || val.includes('qris') || val.includes('bank') || val.includes('bca') || val.includes('bri') || val.includes('bni') || val.includes('mandiri') || val.includes('bsi')) {
    return 'M-Banking';
  }
  return String(rawSaldo || rawMetode || 'Lainnya').trim();
}

function buildSaldoMap(rows) {
  const saldoMap = {
    'M-Banking': 0,
    'Tunai': 0,
    'E-Wallet': 0
  };

  rows.forEach(t => {
    const group = mapToSaldoGroup(t.saldo, t.metode);
    if (!Object.prototype.hasOwnProperty.call(saldoMap, group)) {
      saldoMap[group] = 0;
    }
    if (t.jenis === 'Kredit') {
      saldoMap[group] += t.nominal;
    } else {
      saldoMap[group] -= t.nominal;
    }
  });

  return saldoMap;
}

function normalizeRows(rows) {
  const normalized = [];
  for (const row of rows) {
    const keys = Object.keys(row);
    const findVal = (candidates) => {
      const foundKey = keys.find(k => candidates.some(c => k.toLowerCase().trim().includes(c)));
      return foundKey ? row[foundKey] : '';
    };

    const dateObj = parseDateValue(findVal(['tanggal', 'date', 'tgl']));
    const rawJenis = String(findVal(['jenis', 'tipe', 'type', 'arus'])).trim().toLowerCase();
    const kategori = String(findVal(['kategori', 'category', 'pos']) || 'Lainnya').trim();
    const rawMetode = String(findVal(['metode', 'pembayaran', 'payment']) || 'Tunai').trim();
    const metodeLower = rawMetode.toLowerCase();
    let metode = rawMetode;
    if (metodeLower === 'qris') metode = 'Qris';
    else if (metodeLower === 'tunai' || metodeLower === 'cash') metode = 'Tunai';
    else if (metodeLower === 'transfer') metode = 'Transfer';
    else if (metodeLower.includes('wallet')) metode = 'E-Wallet';
    const saldo = String(findVal(['saldo', 'dompet', 'akun', 'wallet']) || '').trim();
    const explicitBucket = String(findVal(['kelompok', 'bucket', 'alokasi'])).trim();
    const nominal = parseNominal(findVal(['nominal', 'jumlah', 'amount', 'nilai']));

    if (!dateObj || nominal <= 0) continue;

    let jenis = 'Debit';
    if (rawJenis.includes('kredit') || rawJenis.includes('masuk') || rawJenis.includes('income')) {
      jenis = 'Kredit';
    }

    const dayNum = dateObj.getDate();
    const monthKey = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
    const monthLabel = dateObj.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const shortMonth = dateObj.toLocaleDateString('id-ID', { month: 'long' });

    normalized.push({
      date: dateObj,
      dateStr: `${monthKey}-${String(dayNum).padStart(2, '0')}`,
      day: dayNum,
      monthKey,
      monthLabel,
      shortMonth,
      jenis,
      kategori,
      metode,
      saldo,
      bucket: classifyBucket503020(kategori, explicitBucket),
      nominal
    });
  }
  return normalized.sort((a, b) => a.date - b.date);
}

function processLoadedData(rows, sourceName) {
  const cleaned = normalizeRows(rows);
  if (cleaned.length === 0) {
    showAlert('Data tidak terbaca. Pastikan kolom Tanggal, Jenis Transaksi (Debit/Kredit), Kategori, Metode Pembayaran, dan Nominal tersedia.', true);
    return;
  }

  allTransactions = cleaned;
  currentSourceName = sourceName.replace(/\.[^/.]+$/, '');
  publicAlert.classList.add('hidden');
  publicEmptyState.classList.add('hidden');
  publicDashboardContent.classList.remove('hidden');
  exportPdfDropdownWrap.classList.remove('hidden');

  const loadedFileName = document.getElementById('loadedFileName');
  const loadedFileRows = document.getElementById('loadedFileRows');
  loadedFileName.textContent = sourceName;
  loadedFileName.title = sourceName;
  loadedFileRows.textContent = `• ${cleaned.length} baris`;
  loadedFileBadge.classList.remove('hidden');

  const uniqueMonths = new Map();
  cleaned.forEach(t => uniqueMonths.set(t.monthKey, t.monthLabel));
  monthFilterSelect.innerHTML = '<option value="ALL">Semua Bulan</option>';
  Array.from(uniqueMonths.entries()).sort().forEach(([key, label]) => {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = label;
    monthFilterSelect.appendChild(opt);
  });

  renderAll();
}

function readSpreadsheetFile(file) {
  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonRows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
      processLoadedData(jsonRows, file.name);
    } catch (err) {
      showAlert('Gagal membaca file: ' + err.message, true);
    }
  };
  reader.readAsArrayBuffer(file);
}

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) readSpreadsheetFile(file);
});

monthFilterSelect.addEventListener('change', renderAll);
overviewTargetInput.addEventListener('input', () => {
  inputTargetTabungan.value = overviewTargetInput.value;
  renderAll();
});
inputTargetTabungan.addEventListener('input', () => {
  overviewTargetInput.value = inputTargetTabungan.value;
  renderAll();
});
if (inputDanaDarurat) {
  inputDanaDarurat.addEventListener('input', () => {
    renderPredictiveSection();
  });
}
inputAktualDebit.addEventListener('input', () => {
  renderPredictiveSection();
});
inputAktualKredit.addEventListener('input', () => {
  renderPredictiveSection();
});

function destroyChart(id) {
  if (charts[id]) {
    charts[id].destroy();
    delete charts[id];
  }
}

function renderAll() {
  renderOverviewSection();
  renderPredictiveSection();
}

const permanentDataLabelsPlugin = {
  id: 'permanentDataLabelsPlugin',
  afterDatasetsDraw(chart) {
    const canvasId = chart.canvas.id;
    if (canvasId === 'chartPaymentMethod') return;

    const rm = getChartResponsiveMetrics();
    const { ctx, chartArea } = chart;
    const chartType = chart.config.type;
    const isHorizontalBar = chartType === 'bar' && chart.options.indexAxis === 'y';

    ctx.save();
    ctx.font = `600 ${rm.dataLabelFont}px Poppins, sans-serif`;

    chart.data.datasets.forEach((dataset, dsIndex) => {
      const meta = chart.getDatasetMeta(dsIndex);
      if (!meta || meta.hidden) return;
      if (dataset.label === 'Batas Aman' || dataset.label === 'Batas Anomali') return;

      let importantIndices = null;
      if (chartType === 'line') {
        importantIndices = new Set();
        const vals = dataset.data.map(v => Number(v || 0));

        if (canvasId === 'chartAdaptabilityAnomaly') {
          const uclLineDs = chart.data.datasets.find(d => d.label === 'Batas Anomali');
          const safeLineDs = chart.data.datasets.find(d => d.label === 'Batas Aman');
          const uclLimit = uclLineDs && uclLineDs.data.length ? Number(uclLineDs.data[0] || 0) : 0;
          const safeLimit = safeLineDs && safeLineDs.data.length ? Number(safeLineDs.data[0] || 0) : 0;
          const anomalyRanked = vals
            .map((v, i) => ({ v, i }))
            .filter(item => (uclLimit > 0 ? item.v >= uclLimit : (safeLimit > 0 && item.v > safeLimit)))
            .sort((a, b) => b.v - a.v);

          for (const item of anomalyRanked) {
            if (importantIndices.size >= (rm.isXs ? 2 : 3)) break;
            importantIndices.add(item.i);
          }
          if (importantIndices.size === 0) {
            const maxVal = Math.max(...vals);
            if (maxVal > 0) importantIndices.add(vals.indexOf(maxVal));
          }
        } else if (canvasId === 'chartDailyTrend') {
          const ranked = vals
            .map((v, i) => ({ v, i }))
            .filter(item => item.v > 0)
            .sort((a, b) => b.v - a.v);

          let lastPickedIdx = -99;
          for (const item of ranked) {
            if (importantIndices.size >= 2) break;
            if (Math.abs(item.i - lastPickedIdx) >= (rm.isMobile ? 4 : 2) || importantIndices.size === 0) {
              importantIndices.add(item.i);
              lastPickedIdx = item.i;
            }
          }
        }
      }

      meta.data.forEach((element, idx) => {
        const rawVal = Number(dataset.data[idx] || 0);
        if (rawVal === 0) return;
        if (importantIndices && !importantIndices.has(idx)) return;

        const labelText = Math.round(rawVal).toLocaleString('id-ID');

        if (isHorizontalBar) {
          ctx.fillStyle = rawVal < 0 ? '#be123c' : '#334155';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const textW = ctx.measureText(labelText).width;
          const maxRight = chartArea.right - 4;
          const startX = Math.max(chartArea.left + 4, element.x + 6);
          if (startX + textW <= maxRight) {
            ctx.fillText(labelText, startX, element.y);
          } else {
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'right';
            ctx.fillText(labelText, Math.max(chartArea.left + textW + 4, element.x - 6), element.y);
          }
        } else if (chartType === 'bar') {
          ctx.fillStyle = '#0f172a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          const yPos = Math.max(chartArea.top + 11, element.y - 3);
          ctx.fillText(labelText, element.x, yPos);
        } else if (chartType === 'line') {
          ctx.fillStyle = dsIndex === 0 ? '#15803d' : '#b91c1c';
          if (canvasId === 'chartAdaptabilityAnomaly') {
            const ptColor = Array.isArray(dataset.pointBackgroundColor) ? dataset.pointBackgroundColor[idx] : '#b91c1c';
            ctx.fillStyle = ptColor === '#f59e0b' ? '#b45309' : (ptColor === '#15803d' ? '#15803d' : '#b91c1c');
          }
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';

          const halfW = ctx.measureText(labelText).width / 2;
          const clampedX = Math.min(chartArea.right - halfW - 2, Math.max(chartArea.left + halfW + 2, element.x));
          const yOffset = -5;
          const clampedY = Math.min(chartArea.bottom - 3, Math.max(chartArea.top + 11, element.y + yOffset));
          ctx.fillText(labelText, clampedX, clampedY);
        }
      });
    });

    ctx.restore();
  }
};

const actualRefLinePlugin = {
  id: 'actualRefLinePlugin',
  afterDatasetsDraw(chart) {
    const refCfg = chart.options?.plugins?.actualRefLine;
    if (!refCfg || typeof refCfg.value !== 'number' || refCfg.value <= 0) return;

    const yScale = chart.scales.y;
    const { ctx, chartArea } = chart;
    if (!yScale || !chartArea) return;

    const yPixel = yScale.getPixelForValue(refCfg.value);
    if (yPixel < chartArea.top - 10 || yPixel > chartArea.bottom + 10) return;

    const clampedY = Math.min(chartArea.bottom, Math.max(chartArea.top, yPixel));

    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = refCfg.color || '#0f172a';
    ctx.moveTo(chartArea.left, clampedY);
    ctx.lineTo(chartArea.right, clampedY);
    ctx.stroke();
    ctx.setLineDash([]);

    const tagText = `${refCfg.label || 'Aktual'}: ${Math.round(refCfg.value).toLocaleString('id-ID')}`;
    ctx.font = '600 8.5px Poppins, sans-serif';
    const textW = ctx.measureText(tagText).width;
    const boxW = textW + 8;
    const boxH = 14;
    const boxX = Math.min(chartArea.right - boxW - 2, chartArea.left + 4);
    const boxY = Math.max(chartArea.top + 2, clampedY - boxH - 2);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = refCfg.color || '#0f172a';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = refCfg.color || '#0f172a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, boxX + 4, boxY + boxH / 2 + 0.5);
    ctx.restore();
  }
};

if (window.Chart) {
  Chart.register(permanentDataLabelsPlugin, actualRefLinePlugin);
}

// ==========================================
// RENDER TAB 1: RINGKASAN KEUANGAN (TETAP ASLI)
// ==========================================
function renderOverviewSection() {
  const rm = getChartResponsiveMetrics();
  const selectedMonth = monthFilterSelect.value;
  const selectedMonthLabel = monthFilterSelect.options[monthFilterSelect.selectedIndex]?.text || 'Semua Bulan';
  const filtered = selectedMonth === 'ALL'
    ? allTransactions
    : allTransactions.filter(t => t.monthKey === selectedMonth);

  let totalKredit = 0;
  let totalDebit = 0;
  let totalTabungan = 0;
  let totalOperasional = 0;

  const monthlySavingsMap = {};
  const dailyKredit = Array(31).fill(0);
  const dailyDebit = Array(31).fill(0);
  const paymentMap = {};
  const expenseCatMap = {};
  const incomeCatMap = {};
  const bucketMap = { Needs: 0, Savings: 0, Wants: 0 };

  filtered.forEach(t => {
    if (t.jenis === 'Kredit') {
      totalKredit += t.nominal;
      dailyKredit[t.day - 1] += t.nominal;
      incomeCatMap[t.kategori] = (incomeCatMap[t.kategori] || 0) + t.nominal;
    } else {
      totalDebit += t.nominal;
      dailyDebit[t.day - 1] += t.nominal;
      paymentMap[t.metode] = (paymentMap[t.metode] || 0) + t.nominal;
      expenseCatMap[t.kategori] = (expenseCatMap[t.kategori] || 0) + t.nominal;
      bucketMap[t.bucket] = (bucketMap[t.bucket] || 0) + t.nominal;

      if (t.kategori.toLowerCase().includes('tabung')) {
        totalTabungan += t.nominal;
        monthlySavingsMap[t.shortMonth] = (monthlySavingsMap[t.shortMonth] || 0) + t.nominal;
      } else {
        totalOperasional += t.nominal;
      }
    }
  });

  const saldoMap = buildSaldoMap(filtered);
  const targetTabungan = parseFloat(inputTargetTabungan.value) || 400000;
  const targetPct = targetTabungan > 0 ? Math.min(100, (totalTabungan / targetTabungan) * 100) : 0;
  const expenseRatioPct = totalKredit > 0 ? ((totalDebit / totalKredit) * 100) : 0;

  document.getElementById('kpiDebit').textContent = formatRp(totalDebit);
  document.getElementById('kpiExpenseRatio').textContent = `${expenseRatioPct.toFixed(1).replace('.', ',')}%`;
  document.getElementById('kpiKredit').textContent = formatRp(totalKredit);
  document.getElementById('kpiTabungan').textContent = formatRp(totalTabungan);
  document.getElementById('overviewTargetLabel').textContent = formatRp(targetTabungan);
  document.getElementById('overviewTargetPct').textContent = `${targetPct.toFixed(1)}%`;
  document.getElementById('overviewTargetBar').style.width = `${targetPct}%`;

  const miniSavingsEl = document.getElementById('monthlySavingsMini');
  miniSavingsEl.innerHTML = '';
  Object.entries(monthlySavingsMap).forEach(([bln, val]) => {
    const div = document.createElement('div');
    div.className = 'text-slate-500';
    div.innerHTML = `${bln}: <strong class="text-slate-800">${formatRp(val)}</strong>`;
    miniSavingsEl.appendChild(div);
  });

  const saldoListEl = document.getElementById('saldoBreakdownList');
  saldoListEl.innerHTML = '';
  let grandSaldo = 0;
  const sortedSaldoEntries = Object.entries(saldoMap).sort((a, b) => b[1] - a[1]);
  const maxAbsSaldo = Math.max(1, ...sortedSaldoEntries.map(([, v]) => Math.abs(v)));
  const saldoAccentColors = {
    'M-Banking': 'bg-slate-800',
    'Tunai': 'bg-emerald-700',
    'E-Wallet': 'bg-amber-500'
  };

  sortedSaldoEntries.forEach(([akun, val]) => {
    grandSaldo += val;
    const isNeg = val < 0;
    const barPct = Math.min(100, Math.round((Math.abs(val) / maxAbsSaldo) * 100));
    const barColor = isNeg ? 'bg-rose-600' : (saldoAccentColors[akun] || 'bg-slate-600');

    const row = document.createElement('div');
    row.className = 'space-y-1 metric-num';
    row.innerHTML = `
      <div class="flex items-center justify-between text-[11px]">
        <span class="font-medium text-slate-700">${akun}</span>
        <span class="font-semibold ${isNeg ? 'text-rose-600' : 'text-slate-900'}">${formatRp(val)}</span>
      </div>
      <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div class="h-full ${barColor} rounded-full" style="width: ${barPct}%"></div>
      </div>
    `;
    saldoListEl.appendChild(row);
  });

  const grandSaldoEl = document.getElementById('saldoGrandTotal');
  grandSaldoEl.textContent = formatRp(grandSaldo);
  grandSaldoEl.className = `metric-num text-base sm:text-lg font-bold tracking-tight mt-0.5 truncate ${grandSaldo < 0 ? 'text-rose-600' : 'text-slate-900'}`;

  const bucketRules = [
    { name: 'Needs', label: 'Needs', targetPct: 50, color: 'bg-rose-600' },
    { name: 'Wants', label: 'Wants', targetPct: 30, color: 'bg-amber-500' },
    { name: 'Savings', label: 'Savings', targetPct: 20, color: 'bg-emerald-700' }
  ];
  const bucketListEl = document.getElementById('bucketAllocationList');
  bucketListEl.innerHTML = '';
  const baseDenominator = totalKredit > 0 ? totalKredit : 1;

  const bucketSummary = [];
  bucketRules.forEach(rule => {
    const actualVal = bucketMap[rule.name] || 0;
    const actualPct = (actualVal / baseDenominator) * 100;
    const isOver = rule.name !== 'Savings' && actualPct > rule.targetPct;
    bucketSummary.push({
      name: rule.name,
      targetPct: rule.targetPct,
      actualVal,
      actualPct
    });

    const idealVal = (totalKredit * rule.targetPct) / 100;
    const item = document.createElement('div');
    item.className = 'metric-num';
    item.innerHTML = `
      <div class="flex justify-between items-baseline text-[10px] mb-0.5">
        <span class="font-medium text-slate-700">${rule.label} (${rule.targetPct}%)</span>
        <span class="font-semibold ${isOver ? 'text-rose-600' : 'text-slate-900'}">${actualPct.toFixed(1).replace('.', ',')}%</span>
      </div>
      <div class="w-full h-1.5 bg-slate-100 relative overflow-hidden rounded-full">
        <div class="h-full ${rule.color} rounded-full" style="width: ${Math.min(100, actualPct)}%"></div>
        <div class="absolute top-0 bottom-0 w-0.5 bg-slate-900" style="left: ${rule.targetPct}%" title="Batas ${rule.targetPct}%"></div>
      </div>
      <div class="flex justify-between items-center gap-1 text-[9.5px] text-slate-400 mt-0.5">
        <span class="truncate">Aktual: ${formatRp(actualVal)}</span>
        <span class="truncate">Target: ${formatRp(idealVal)}</span>
      </div>
    `;
    bucketListEl.appendChild(item);
  });

  const payEntries = Object.entries(paymentMap).sort((a, b) => b[1] - a[1]);
  const expEntries = Object.entries(expenseCatMap).sort((a, b) => b[1] - a[1]);
  const incEntries = Object.entries(incomeCatMap).sort((a, b) => b[1] - a[1]);

  latestOverviewState = {
    periodLabel: selectedMonthLabel,
    rowCount: filtered.length,
    totalKredit,
    totalDebit,
    totalOperasional,
    totalTabungan,
    targetTabungan,
    targetPct,
    saldoEntries: sortedSaldoEntries,
    grandSaldo,
    bucketSummary,
    payEntries,
    expEntries,
    incEntries
  };

  destroyChart('daily');
  charts.daily = new Chart(document.getElementById('chartDailyTrend'), {
    type: 'line',
    data: {
      labels: Array.from({ length: 31 }, (_, i) => i + 1),
      datasets: [
        {
          label: 'Kredit',
          data: dailyKredit,
          borderColor: '#15803d',
          backgroundColor: 'rgba(21, 128, 61, 0.08)',
          fill: true,
          tension: 0.25,
          borderWidth: 2,
          pointRadius: rm.isMobile ? 1.5 : 2,
          pointHoverRadius: 3.5
        },
        {
          label: 'Debit',
          data: dailyDebit,
          borderColor: '#e11d48',
          backgroundColor: 'rgba(225, 29, 72, 0.05)',
          fill: true,
          tension: 0.25,
          borderWidth: 2,
          pointRadius: rm.isMobile ? 1.5 : 2,
          pointHoverRadius: 3.5
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } },
      layout: { padding: { top: 14, right: rm.isMobile ? 6 : 10 } },
      scales: {
        y: {
          grace: '14%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            callback: (val) => formatAxisTick(val)
          }
        },
        x: {
          grid: { display: false },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: rm.isXs ? 11 : (rm.isMobile ? 16 : 31)
          }
        }
      }
    }
  });

  destroyChart('payment');
  const payColors = ['#334155', '#047857', '#d97706', '#0284c7', '#e11d48'];
  const totalPayVal = payEntries.reduce((acc, e) => acc + e[1], 0) || 1;
  const paymentLegendList = document.getElementById('paymentLegendList');
  paymentLegendList.innerHTML = '';

  payEntries.forEach(([label, val], idx) => {
    const pct = ((val / totalPayVal) * 100).toFixed(1).replace('.', ',');
    const dotColor = payColors[idx % payColors.length];
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-2 py-1 border-b border-slate-100 last:border-b-0';
    row.innerHTML = `
      <div class="flex items-center gap-1.5 flex-shrink-0">
        <span class="w-2 h-2 rounded-xs flex-shrink-0" style="background-color: ${dotColor}"></span>
        <span class="text-slate-700 font-medium whitespace-nowrap">${label}</span>
      </div>
      <div class="text-right whitespace-nowrap">
        <span class="font-semibold text-slate-900">${formatNum(val)}</span>
        <span class="text-[9.5px] text-slate-400">(${pct}%)</span>
      </div>
    `;
    paymentLegendList.appendChild(row);
  });

  charts.payment = new Chart(document.getElementById('chartPaymentMethod'), {
    type: 'doughnut',
    data: {
      labels: payEntries.map(e => e[0]),
      datasets: [{
        data: payEntries.map(e => e[1]),
        backgroundColor: payColors,
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      cutout: '64%',
      plugins: { legend: { display: false } }
    }
  });

  destroyChart('expCat');
  charts.expCat = new Chart(document.getElementById('chartExpenseCategory'), {
    type: 'bar',
    data: {
      labels: expEntries.map(e => e[0]),
      datasets: [{ data: expEntries.map(e => e[1]), backgroundColor: '#e15759', borderRadius: 4 }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } },
      layout: { padding: { left: 2, right: rm.isMobile ? 10 : 14, top: 2, bottom: 2 } },
      scales: {
        x: {
          grace: '15%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            maxRotation: 0,
            callback: (val) => formatAxisTick(val)
          }
        },
        y: {
          grid: { display: false },
          afterFit: (scale) => { scale.width = Math.min(scale.width, rm.yAxisMaxWidth); },
          ticks: { font: { family: 'Poppins', size: rm.tickFont }, padding: 3 }
        }
      }
    }
  });

  destroyChart('incCat');
  charts.incCat = new Chart(document.getElementById('chartIncomeCategory'), {
    type: 'bar',
    data: {
      labels: incEntries.map(e => e[0]),
      datasets: [{ data: incEntries.map(e => e[1]), backgroundColor: '#15803d', borderRadius: 4 }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } },
      layout: { padding: { left: 2, right: rm.isMobile ? 10 : 14, top: 2, bottom: 2 } },
      scales: {
        x: {
          grace: '15%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            maxRotation: 0,
            callback: (val) => formatAxisTick(val)
          }
        },
        y: {
          grid: { display: false },
          afterFit: (scale) => { scale.width = Math.min(scale.width, rm.yAxisMaxWidth - 8); },
          ticks: { font: { family: 'Poppins', size: rm.tickFont }, padding: 3 }
        }
      }
    }
  });
}

// ==========================================
// HELPER HA & WMA PER BULAN (0.2, 0.3, 0.5)
// ==========================================
function calcHaAndWma(monthSeriesMap, sortedMonthKeys) {
  if (!sortedMonthKeys.length) {
    return { ha: 0, wma: 0, weightText: '0,2 • 0,3 • 0,5' };
  }
  const vals = sortedMonthKeys.map(k => Number(monthSeriesMap[k] || 0));
  const ha = vals.reduce((acc, v) => acc + v, 0) / vals.length;

  let wma = 0;
  let weightText = '0,2 • 0,3 • 0,5';
  if (vals.length >= 3) {
    const last3 = vals.slice(-3);
    wma = 0.2 * last3[0] + 0.3 * last3[1] + 0.5 * last3[2];
    weightText = '0,2 • 0,3 • 0,5';
  } else if (vals.length === 2) {
    wma = 0.35 * vals[0] + 0.65 * vals[1];
    weightText = '0,35 • 0,65';
  } else {
    wma = vals[0];
    weightText = '1,0';
  }

  return { ha, wma, weightText };
}

function evaluateCloserMethod(label, actualVal, haVal, wmaVal) {
  const diffHa = Math.abs(actualVal - haVal);
  const diffWma = Math.abs(actualVal - wmaVal);
  const closerWma = diffWma < diffHa;
  const minDiff = Math.min(diffHa, diffWma);
  const accuracyPct = actualVal > 0 ? Math.max(0, (1 - minDiff / actualVal) * 100) : 0;
  const conclusion = closerWma
    ? `${label} Mendekati WMA`
    : `${label} Mendekati Historical Average`;

  return {
    conclusion,
    closerMethod: closerWma ? 'Weighted Moving Average (WMA)' : 'Historical Average (HA)',
    shortMethod: closerWma ? 'WMA' : 'Historical Average',
    diffHa,
    diffWma,
    minDiff,
    accuracyPct
  };
}

// ==========================================
// HELPER ADAPTABILITY & KESIMPULAN BI
// ==========================================
function computeAdaptabilityStats(sortedMonthKeys, dailyByDate, monthOperasionalTotal, monthActiveDateSets, dailyOperasionalSum, faktorPenurunanPengeluaran) {
  const activeDateEntries = Object.entries(dailyByDate)
    .filter(([, v]) => v > 0)
    .sort((a, b) => a[0].localeCompare(b[0]));

  const dayActiveMonthCount = Array(31).fill(0);
  activeDateEntries.forEach(([dateStr]) => {
    const dayNum = Number(dateStr.slice(8, 10)) || 0;
    if (dayNum >= 1 && dayNum <= 31) {
      dayActiveMonthCount[dayNum - 1] += 1;
    }
  });

  const cleanDailyOperasional = dailyOperasionalSum.map((v, idx) =>
    dayActiveMonthCount[idx] > 0 ? Math.max(0, Number(v || 0) / dayActiveMonthCount[idx]) : 0
  );

  const activeDayValues = activeDateEntries.map(([, v]) => v);
  const activeTotalDays = activeDayValues.length;

  let activeMean = 0;
  let stdDevDaily = 0;
  let cvPct = 0;

  if (activeTotalDays > 0) {
    activeMean = activeDayValues.reduce((acc, v) => acc + v, 0) / activeTotalDays;
    const variance = activeDayValues.reduce((acc, v) => acc + Math.pow(v - activeMean, 2), 0) / activeTotalDays;
    stdDevDaily = Math.sqrt(variance);
    cvPct = activeMean > 0 ? (stdDevDaily / activeMean) * 100 : 0;
  }

  const activeMonthKeys = sortedMonthKeys.filter(mk => (monthActiveDateSets[mk]?.size || 0) > 0);
  const monthDailyAvgMap = {};
  activeMonthKeys.forEach(mk => {
    monthDailyAvgMap[mk] = (monthOperasionalTotal[mk] || 0) / Math.max(1, monthActiveDateSets[mk].size);
  });

  const dailyWmaStat = calcHaAndWma(monthDailyAvgMap, activeMonthKeys);
  const baseDailyMean = activeMonthKeys.length > 0 ? dailyWmaStat.wma : 0;
  const batasAmanHarian = Math.max(0, baseDailyMean * faktorPenurunanPengeluaran);

  const rawUcl = baseDailyMean > 0
    ? (stdDevDaily > 0 ? Math.max(baseDailyMean * 1.25, baseDailyMean + 1.5 * stdDevDaily) : baseDailyMean * 1.5)
    : 0;
  const batasAnomaliHarian = Math.max(0, rawUcl * faktorPenurunanPengeluaran);

  let normalActiveCount = 0;
  let warningActiveCount = 0;
  let anomalyActiveCount = 0;
  let topSpike = null;
  const activeDateFlags = [];

  activeDateEntries.forEach(([dateStr, nominal]) => {
    let status = 'Normal';
    if (batasAnomaliHarian > 0 && nominal >= batasAnomaliHarian) {
      status = 'Anomali';
      anomalyActiveCount += 1;
    } else if (batasAmanHarian > 0 && nominal > batasAmanHarian) {
      status = 'Warning';
      warningActiveCount += 1;
    } else {
      normalActiveCount += 1;
    }
    const dayNum = Number(dateStr.slice(8, 10)) || 0;
    const rec = { dateStr, day: dayNum, nominal, status };
    activeDateFlags.push(rec);
    if (!topSpike || nominal > topSpike.nominal) {
      topSpike = rec;
    }
  });

  const chartAnomalyDays = [];
  cleanDailyOperasional.forEach((val, idx) => {
    if (batasAnomaliHarian > 0 && val >= batasAnomaliHarian) {
      chartAnomalyDays.push({ day: idx + 1, nominal: val, status: 'Anomali (>=UCL)' });
    } else if (batasAmanHarian > 0 && val > batasAmanHarian) {
      chartAnomalyDays.push({ day: idx + 1, nominal: val, status: 'Warning (>Batas Aman)' });
    }
  });

  return {
    cleanDailyOperasional,
    baseDailyMean,
    stdDevDaily,
    cvPct,
    batasAmanHarian,
    batasAnomaliHarian,
    activeTotalDays,
    normalActiveCount,
    warningActiveCount,
    anomalyActiveCount,
    topSpike,
    activeDateFlags,
    anomalyDays: chartAnomalyDays
  };
}

function renderAdaptabilityConclusion(adaptStats, unCoveredDarurat, pangkasPct, danaDaruratInputVal) {
  const badgeEl = document.getElementById('adaptabilityStatusBadge');
  const pillEl = document.getElementById('adaptabilityMetricsPill');
  const textEl = document.getElementById('adaptabilityConclusionText');
  if (!badgeEl || !pillEl || !textEl) return;

  const {
    activeTotalDays,
    normalActiveCount,
    warningActiveCount,
    anomalyActiveCount,
    cvPct,
    batasAmanHarian,
    batasAnomaliHarian,
    topSpike
  } = adaptStats;

  if (activeTotalDays === 0) {
    badgeEl.textContent = 'Belum Ada Data';
    badgeEl.className = 'px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-700';
    pillEl.textContent = '';
    textEl.textContent = 'Belum ditemukan transaksi pengeluaran operasional untuk dianalisis.';
    return;
  }

  const normalRatio = (normalActiveCount / activeTotalDays) * 100;
  let statusLabel = 'Adaptabilitas Baik';
  let badgeClass = 'bg-emerald-100 text-emerald-800';

  if (unCoveredDarurat > 0 || anomalyActiveCount > 2 || normalRatio < 40) {
    statusLabel = 'Rentan Anomali';
    badgeClass = 'bg-rose-100 text-rose-700';
  } else if (anomalyActiveCount > 0 || warningActiveCount > 0 || normalRatio < 60) {
    statusLabel = 'Perlu Pengendalian';
    badgeClass = 'bg-amber-100 text-amber-800';
  }

  badgeEl.textContent = statusLabel;
  badgeEl.className = `px-2 py-0.5 rounded-full text-[10px] font-semibold ${badgeClass}`;
  pillEl.textContent = `CV ${cvPct.toFixed(1).replace('.', ',')}% • ${activeTotalDays} Hari Aktif (${normalActiveCount} Normal, ${warningActiveCount} Warning, ${anomalyActiveCount} Anomali)`;

  const spikeNote = topSpike
    ? ` Puncak pengeluaran terjadi pada ${topSpike.dateStr} (${formatRp(topSpike.nominal)}, status ${topSpike.status}).`
    : '';
  const scenarioParts = [];
  if (pangkasPct > 0) scenarioParts.push(`pangkas ${pangkasPct.toFixed(1).replace('.', ',')}%`);
  if (danaDaruratInputVal > 0) scenarioParts.push(`darurat ${formatRp(danaDaruratInputVal)}`);
  const scenarioNote = scenarioParts.length > 0
    ? ` Skenario aktif (${scenarioParts.join(' & ')}) menyesuaikan batas aman menjadi ${formatRp(batasAmanHarian)}/hari dan batas anomali (UCL) ${formatRp(batasAnomaliHarian)}/hari.`
    : ` Batas aman adaptif dihitung dari WMA harian aktif (${formatRp(batasAmanHarian)}/hari) dengan batas anomali +1,5σ (${formatRp(batasAnomaliHarian)}/hari).`;

  let actionNote = ' Pola pengeluaran harian terjaga dan mudah beradaptasi terhadap target anggaran.';
  if (unCoveredDarurat > 0) {
    actionNote = ` Dana darurat melebihi kapasitas pemotongan sehingga terjadi defisit ${formatRp(unCoveredDarurat)}; naikkan persentase pangkas belanja.`;
  } else if (anomalyActiveCount > 0) {
    actionNote = ` Disarankan menahan pengeluaran harian di bawah ${formatRp(batasAmanHarian)} terutama pada tanggal rawan lonjakan.`;
  } else if (warningActiveCount > 0) {
    actionNote = ` Belum ada anomali ekstrem, namun perlu kontrol pada hari berstatus Warning agar tetap di bawah ${formatRp(batasAmanHarian)}/hari.`;
  }

  textEl.textContent = `Sebanyak ${normalActiveCount} dari ${activeTotalDays} hari aktif (${normalRatio.toFixed(0)}%) berada pada zona Normal.${spikeNote}${scenarioNote}${actionNote}`;
}

function renderOverallConclusion(ctxData) {
  const scopeEl = document.getElementById('overallScopeLabel');
  const healthBadgeEl = document.getElementById('overallHealthBadge');
  const cashflowEl = document.getElementById('summaryCashflowText');
  const forecastEl = document.getElementById('summaryForecastText');
  const adaptEl = document.getElementById('summaryAdaptabilityText');
  const actionEl = document.getElementById('summaryActionText');
  const takeawayEl = document.getElementById('overallExecutiveTakeaway');
  if (!healthBadgeEl || !cashflowEl || !forecastEl || !adaptEl || !actionEl || !takeawayEl) return;

  const {
    jumlahBulanAktual,
    totalRows,
    totalKreditAll,
    totalDebitAll,
    netSaldoAll,
    bucketMapAll,
    evalDebit,
    evalKredit,
    prediksiPemasukan,
    prediksiPengeluaran,
    adaptStats,
    aktualTabungan,
    targetTabungan,
    pangkasLabel,
    danaDaruratInputVal,
    unCoveredDarurat,
    proyeksiTabunganSetelahOptimasi,
    proyeksiTotalTabunganOptimasi,
    estimasiLabelText,
    sisaGapTarget,
    optEntries
  } = ctxData;

  if (scopeEl) {
    scopeEl.textContent = `Basis seluruh data: ${jumlahBulanAktual} bulan (${totalRows} transaksi) • Sintesis deskriptif, prediktif, adaptability, dan optimasi`;
  }

  const baseDenom = totalKreditAll > 0 ? totalKreditAll : 1;
  const expenseRatioPct = totalKreditAll > 0 ? (totalDebitAll / totalKreditAll) * 100 : 0;
  const needsPct = ((bucketMapAll.Needs || 0) / baseDenom) * 100;
  const wantsPct = ((bucketMapAll.Wants || 0) / baseDenom) * 100;
  const savingsPct = ((bucketMapAll.Savings || 0) / baseDenom) * 100;

  let healthScore = 0;
  if (netSaldoAll >= 0 && expenseRatioPct <= 85) healthScore += 1;
  if (proyeksiTotalTabunganOptimasi >= targetTabungan || (proyeksiTabunganSetelahOptimasi > 0 && unCoveredDarurat === 0)) healthScore += 1;
  if (adaptStats.anomalyActiveCount <= 1 && unCoveredDarurat === 0) healthScore += 1;

  if (netSaldoAll < 0 || unCoveredDarurat > 0 || healthScore === 0) {
    healthBadgeEl.textContent = 'Perlu Penyesuaian';
    healthBadgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-rose-100 text-rose-700 flex-shrink-0';
  } else if (healthScore < 3) {
    healthBadgeEl.textContent = 'Kondisi Waspada';
    healthBadgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-100 text-amber-800 flex-shrink-0';
  } else {
    healthBadgeEl.textContent = 'Kondisi Sehat';
    healthBadgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-100 text-emerald-800 flex-shrink-0';
  }

  cashflowEl.textContent = `Kredit ${formatRp(totalKreditAll)} vs Debit ${formatRp(totalDebitAll)} (rasio ${expenseRatioPct.toFixed(1).replace('.', ',')}%). Saldo bersih ${formatRp(netSaldoAll)}. Alokasi Needs ${needsPct.toFixed(1).replace('.', ',')}% • Wants ${wantsPct.toFixed(1).replace('.', ',')}% • Savings ${savingsPct.toFixed(1).replace('.', ',')}%.`;

  forecastEl.textContent = `Debit lebih mendekati ${evalDebit.shortMethod} (akurasi ${evalDebit.accuracyPct.toFixed(1).replace('.', ',')}%), sedangkan Kredit mendekati ${evalKredit.shortMethod} (${evalKredit.accuracyPct.toFixed(1).replace('.', ',')}%). Rata-rata masuk ${formatRp(prediksiPemasukan)}/bln & keluar ${formatRp(prediksiPengeluaran)}/bln.`;

  adaptEl.textContent = `Batas aman ${formatRp(adaptStats.batasAmanHarian)}/hari dan batas anomali ${formatRp(adaptStats.batasAnomaliHarian)}/hari (CV ${adaptStats.cvPct.toFixed(1).replace('.', ',')}%). Dari ${adaptStats.activeTotalDays} hari aktif: ${adaptStats.normalActiveCount} Normal, ${adaptStats.warningActiveCount} Warning, ${adaptStats.anomalyActiveCount} Anomali.`;

  const daruratText = danaDaruratInputVal > 0 ? ` + darurat ${formatRp(danaDaruratInputVal)}` : '';
  actionEl.textContent = `Tabungan terkumpul ${formatRp(aktualTabungan)} dari target ${formatRp(targetTabungan)}. Dengan pangkas ${pangkasLabel}%${daruratText}, proyeksi bulan depan ${formatRp(proyeksiTabunganSetelahOptimasi)} (estimasi ${estimasiLabelText}).`;

  const topCat = optEntries.length > 0 ? `${optEntries[0][0]} (${formatRp(optEntries[0][1])}/bln)` : 'pengeluaran utama';
  if (unCoveredDarurat > 0) {
    takeawayEl.textContent = `Kebutuhan dana darurat menimbulkan defisit ${formatRp(unCoveredDarurat)}. Prioritaskan menaikkan persentase pangkas belanja pada pos ${topCat} atau alihkan ke mode Prioritas Pangkas Belanja Dulu.`;
  } else if (sisaGapTarget > 0 && proyeksiTabunganSetelahOptimasi <= 0) {
    takeawayEl.textContent = `Laju tabungan terhenti sementara target masih kurang ${formatRp(sisaGapTarget)}. Pangkas pos ${topCat} dan kendalikan belanja harian di bawah ${formatRp(adaptStats.batasAmanHarian)} agar tabungan kembali positif.`;
  } else if (adaptStats.anomalyActiveCount > 0 || needsPct > 50 || wantsPct > 30) {
    const overPos = needsPct > 50 ? `Needs (${needsPct.toFixed(1).replace('.', ',')}% > 50%)` : (wantsPct > 30 ? `Wants (${wantsPct.toFixed(1).replace('.', ',')}% > 30%)` : `${adaptStats.anomalyActiveCount} hari anomali`);
    takeawayEl.textContent = `Perhatikan ${overPos} serta kendalikan pengeluaran pada pos terbesar ${topCat} di bawah ${formatRp(adaptStats.batasAmanHarian)}/hari agar target ${formatRp(targetTabungan)} lebih cepat tercapai (${estimasiLabelText}).`;
  } else {
    takeawayEl.textContent = `Arus kas surplus dan struktur anggaran adaptif. Pertahankan batas belanja harian di bawah ${formatRp(adaptStats.batasAmanHarian)}/hari serta konsistensi alokasi tabungan untuk menjaga ketahanan finansial.`;
  }
}

// ==========================================
// RENDER TAB 2: BI & PREDIKSI
// ==========================================
function renderPredictiveSection() {
  if (allTransactions.length === 0) return;

  const rm = getChartResponsiveMetrics();
  const sortedMonthKeys = Array.from(new Set(allTransactions.map(t => t.monthKey))).sort();
  const jumlahBulanAktual = Math.max(1, sortedMonthKeys.length);

  let totalKreditAll = 0;
  let totalDebitAll = 0;
  let kreditOperasional = 0;
  let aktualTabungan = 0;
  let totalOperasional = 0;
  let totalBbmKonsumsi = 0;

  const bucketMapAll = { Needs: 0, Savings: 0, Wants: 0 };
  const monthlyKreditNoSisa = {};
  const monthlyDebitAll = {};
  const catOperasionalMap = {};
  const dailyOperasionalSum = Array(31).fill(0);
  const dailyByDate = {};
  const monthOperasionalTotal = {};
  const monthActiveDateSets = {};
  const cellNetMap = {};

  allTransactions.forEach(t => {
    const akun = mapToSaldoGroup(t.saldo, t.metode);

    if (t.jenis === 'Kredit') {
      totalKreditAll += t.nominal;
      if (!t.kategori.toLowerCase().includes('sisa saldo')) {
        kreditOperasional += t.nominal;
        monthlyKreditNoSisa[t.monthKey] = (monthlyKreditNoSisa[t.monthKey] || 0) + t.nominal;
      }
      const cellKey = `${akun}|${t.monthKey}`;
      cellNetMap[cellKey] = (cellNetMap[cellKey] || 0) + t.nominal;
    } else {
      totalDebitAll += t.nominal;
      bucketMapAll[t.bucket] = (bucketMapAll[t.bucket] || 0) + t.nominal;
      monthlyDebitAll[t.monthKey] = (monthlyDebitAll[t.monthKey] || 0) + t.nominal;

      const catLower = t.kategori.toLowerCase();
      const isSaving = catLower.includes('tabung');
      if (isSaving) {
        aktualTabungan += t.nominal;
      } else {
        totalOperasional += t.nominal;
        if (catLower.includes('bbm') || catLower.includes('konsumsi')) {
          totalBbmKonsumsi += t.nominal;
        }
        catOperasionalMap[t.kategori] = (catOperasionalMap[t.kategori] || 0) + t.nominal;
        dailyOperasionalSum[t.day - 1] += t.nominal;
        dailyByDate[t.dateStr] = (dailyByDate[t.dateStr] || 0) + t.nominal;
        monthOperasionalTotal[t.monthKey] = (monthOperasionalTotal[t.monthKey] || 0) + t.nominal;
        if (!monthActiveDateSets[t.monthKey]) monthActiveDateSets[t.monthKey] = new Set();
        monthActiveDateSets[t.monthKey].add(t.dateStr);

        const cellKey = `${akun}|${t.monthKey}`;
        cellNetMap[cellKey] = (cellNetMap[cellKey] || 0) - t.nominal;
      }
    }
  });

  const debitStat = calcHaAndWma(monthlyDebitAll, sortedMonthKeys);
  const kreditStat = calcHaAndWma(monthlyKreditNoSisa, sortedMonthKeys);

  const valAktualDebit = Math.max(0, parseFloat(inputAktualDebit.value) || 0);
  const valAktualKredit = Math.max(0, parseFloat(inputAktualKredit.value) || 0);

  const evalDebit = evaluateCloserMethod('Debit', valAktualDebit, debitStat.ha, debitStat.wma);
  const evalKredit = evaluateCloserMethod('Kredit', valAktualKredit, kreditStat.ha, kreditStat.wma);

  document.getElementById('kesimpulanDebitText').textContent = evalDebit.conclusion;
  document.getElementById('kesimpulanKreditText').textContent = evalKredit.conclusion;

  document.getElementById('kpiAkurasiDebit').textContent = `Akurasi ${evalDebit.accuracyPct.toFixed(1).replace('.', ',')}%`;
  document.getElementById('kpiSelisihDebit').textContent = `Selisih: ${formatRp(evalDebit.minDiff)}`;
  document.getElementById('kpiDetailDebit').textContent = `HA: ${formatRp(debitStat.ha)} • WMA: ${formatRp(debitStat.wma)}`;

  document.getElementById('kpiAkurasiKredit').textContent = `Akurasi ${evalKredit.accuracyPct.toFixed(1).replace('.', ',')}%`;
  document.getElementById('kpiSelisihKredit').textContent = `Selisih: ${formatRp(evalKredit.minDiff)}`;
  document.getElementById('kpiDetailKredit').textContent = `HA: ${formatRp(kreditStat.ha)} • WMA: ${formatRp(kreditStat.wma)}`;

  const relDebitEl = document.getElementById('relevanMetodeDebit');
  const ketDebitEl = document.getElementById('ketRelevanDebit');
  const relKreditEl = document.getElementById('relevanMetodeKredit');
  const ketKreditEl = document.getElementById('ketRelevanKredit');

  const formatMethodComparison = (ev) => {
    const isWmaCloser = ev.shortMethod === 'WMA';
    const otherLabel = isWmaCloser ? 'Historical Average (HA)' : 'Weighted Moving Average (WMA)';
    const otherDiff = isWmaCloser ? ev.diffHa : ev.diffWma;

    return `${ev.closerMethod} lebih relevan dengan selisih ${formatRp(ev.minDiff)} (akurasi ${ev.accuracyPct.toFixed(1).replace('.', ',')}%) dibandingkan dengan ${otherLabel} yang selisihnya ${formatRp(otherDiff)}.`;
  };

  if (relDebitEl) relDebitEl.textContent = evalDebit.shortMethod;
  if (ketDebitEl) ketDebitEl.textContent = formatMethodComparison(evalDebit);

  if (relKreditEl) relKreditEl.textContent = evalKredit.shortMethod;
  if (ketKreditEl) ketKreditEl.textContent = formatMethodComparison(evalKredit);

  const prediksiPemasukan = kreditOperasional / jumlahBulanAktual;
  const prediksiPengeluaran = totalOperasional / jumlahBulanAktual;
  const proyeksiTabunganBulanDepan = aktualTabungan / jumlahBulanAktual;
  const prediksiTotalTabungan = aktualTabungan + proyeksiTabunganBulanDepan;

  const pangkasPct = getPangkasPercent();
  const pangkasBelanja = pangkasPct / 100;
  const danaDaruratInputVal = Math.max(0, parseFloat(inputDanaDarurat?.value) || 0);
  const sumberDaruratMode = getSumberDaruratMode();

  const rataRataPangkasBulanan = totalBbmKonsumsi > 0
    ? (totalBbmKonsumsi / jumlahBulanAktual)
    : prediksiPengeluaran;

  const targetTabungan = parseFloat(inputTargetTabungan.value) || 0;
  const tambahanHemat = rataRataPangkasBulanan * pangkasBelanja;

  // Baseline pengeluaran kategori setelah slider pangkas
  const baseOptList = Object.entries(catOperasionalMap).map(([cat, total]) => ({
    cat,
    val: (total / jumlahBulanAktual) * (1 - pangkasBelanja)
  }));
  const totalBaseOptExpense = baseOptList.reduce((acc, item) => acc + item.val, 0);
  const kapasitasTabunganAwal = Math.max(0, proyeksiTabunganBulanDepan + tambahanHemat);

  // =========================================================================
  // LOGIKA SUMBER PEMOTONGAN DANA DARURAT (3 MODE):
  // - AUTO_50       : Maks 50% tabungan dulu, sisa pangkas pengeluaran kategori
  // - EXPENSE_FIRST : Pangkas pengeluaran kategori dulu, sisa baru potong tabungan
  // - SAVINGS_ONLY  : Potong tabungan hingga 100% dulu, sisa baru pangkas belanja
  // =========================================================================
  let potongDariTabungan = 0;
  let sisaTutupDariPengeluaran = 0;

  if (danaDaruratInputVal > 0) {
    if (sumberDaruratMode === 'EXPENSE_FIRST') {
      sisaTutupDariPengeluaran = Math.min(danaDaruratInputVal, totalBaseOptExpense);
      potongDariTabungan = Math.min(
        Math.max(0, danaDaruratInputVal - sisaTutupDariPengeluaran),
        kapasitasTabunganAwal
      );
    } else if (sumberDaruratMode === 'SAVINGS_ONLY') {
      potongDariTabungan = Math.min(danaDaruratInputVal, kapasitasTabunganAwal);
      sisaTutupDariPengeluaran = Math.min(
        Math.max(0, danaDaruratInputVal - potongDariTabungan),
        totalBaseOptExpense
      );
    } else {
      // AUTO_50 (Default)
      const maksPotongTabungan = kapasitasTabunganAwal * 0.5;
      potongDariTabungan = Math.min(danaDaruratInputVal, maksPotongTabungan);
      sisaTutupDariPengeluaran = Math.min(
        Math.max(0, danaDaruratInputVal - potongDariTabungan),
        totalBaseOptExpense
      );
    }
  }

  const proyeksiTabunganSetelahOptimasi = Math.max(0, kapasitasTabunganAwal - potongDariTabungan);
  const proyeksiTotalTabunganOptimasi = aktualTabungan + proyeksiTabunganSetelahOptimasi;

  const rasioSisaBelanja = totalBaseOptExpense > 0
    ? Math.max(0, (totalBaseOptExpense - sisaTutupDariPengeluaran) / totalBaseOptExpense)
    : 1;

  const optEntries = baseOptList
    .map(item => [item.cat, item.val * rasioSisaBelanja])
    .sort((a, b) => b[1] - a[1]);

  const faktorPenurunanPengeluaran = prediksiPengeluaran > 0
    ? Math.max(0, (totalBaseOptExpense * rasioSisaBelanja) / prediksiPengeluaran)
    : (1 - pangkasBelanja);

  const adaptStats = computeAdaptabilityStats(
    sortedMonthKeys,
    dailyByDate,
    monthOperasionalTotal,
    monthActiveDateSets,
    dailyOperasionalSum,
    faktorPenurunanPengeluaran
  );
  const { batasAmanHarian, batasAnomaliHarian, cleanDailyOperasional, anomalyDays } = adaptStats;

  const formatEstimasiLabel = (sisaGap, lajuBulanan) => {
    if (sisaGap <= 0) return '0,0 Bulan (Tercapai)';
    if (lajuBulanan <= 0) return 'Tidak Tercapai';
    const exact = sisaGap / lajuBulanan;
    const valStr = exact.toFixed(1).replace('.', ',');
    return `${valStr} Bulan`;
  };

  const sisaGapTarget = Math.max(0, targetTabungan - aktualTabungan);
  const predEstimasiLabelText = formatEstimasiLabel(sisaGapTarget, proyeksiTabunganBulanDepan);
  const estimasiLabelText = formatEstimasiLabel(sisaGapTarget, proyeksiTabunganSetelahOptimasi);

  document.getElementById('predKredit').textContent = formatRp(prediksiPemasukan);
  document.getElementById('predDebit').textContent = formatRp(prediksiPengeluaran);
  document.getElementById('predEstimasiBulan').textContent = predEstimasiLabelText;

  const optEstEl = document.getElementById('optEstimasiBulan');
  optEstEl.textContent = estimasiLabelText;
  optEstEl.className = `metric-num text-[11px] font-semibold ${proyeksiTabunganSetelahOptimasi <= 0 && sisaGapTarget > 0 ? 'text-rose-600' : 'text-emerald-700'}`;

  document.getElementById('predSafeDaily').textContent = `Batas Aman Adaptif : Rp${formatNum(batasAmanHarian)}/Hari • Batas Anomali (UCL) : Rp${formatNum(batasAnomaliHarian)}/Hari`;

  const predSaldoListEl = document.getElementById('predSaldoBreakdownList');
  predSaldoListEl.innerHTML = '';

  const accSummary = {};
  Object.entries(cellNetMap).forEach(([key, netVal]) => {
    const akun = key.split('|')[0];
    if (!accSummary[akun]) accSummary[akun] = { sum: 0, months: 0 };
    accSummary[akun].sum += netVal;
    accSummary[akun].months += 1;
  });

  const predItems = Object.entries(accSummary)
    .map(([akun, stat]) => [akun, stat.sum / Math.max(1, stat.months)])
    .sort((a, b) => b[1] - a[1]);

  const predGrandSaldo = predItems.reduce((acc, [, monthlyAvg]) => acc + monthlyAvg, 0);
  const maxAbsPredSaldo = Math.max(1, predGrandSaldo, ...predItems.map(([, v]) => Math.abs(v)));
  const predSaldoBarColors = {
    'M-Banking': 'bg-slate-800',
    'Tunai': 'bg-emerald-700',
    'E-Wallet': 'bg-amber-500'
  };

  predItems.forEach(([akun, monthlyAvg]) => {
    const isNeg = monthlyAvg < 0;
    const barPct = Math.min(100, Math.round((Math.abs(monthlyAvg) / maxAbsPredSaldo) * 100));
    const barColor = isNeg ? 'bg-rose-600' : (predSaldoBarColors[akun] || 'bg-slate-600');

    const row = document.createElement('div');
    row.className = 'space-y-1 metric-num';
    row.innerHTML = `
      <div class="flex items-center justify-between text-[11px]">
        <span class="font-medium text-slate-700">${akun}</span>
        <span class="font-semibold ${isNeg ? 'text-rose-600' : 'text-slate-900'}">${formatRp(monthlyAvg)}</span>
      </div>
      <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div class="h-full ${barColor} rounded-full" style="width: ${barPct}%"></div>
      </div>
    `;
    predSaldoListEl.appendChild(row);
  });

  const predGrandEl = document.getElementById('predSaldoGrandTotal');
  predGrandEl.textContent = formatRp(predGrandSaldo);
  predGrandEl.className = 'metric-num text-base sm:text-lg font-bold tracking-tight mt-0.5 text-emerald-700';

  const pangkasLabel = pangkasPct.toFixed(2).replace('.', ',');
  const selisihOpt = Math.round(proyeksiTabunganSetelahOptimasi - proyeksiTabunganBulanDepan);
  const selisihOptSign = selisihOpt >= 0 ? `+Rp ${formatNum(selisihOpt)}` : `-Rp ${formatNum(Math.abs(selisihOpt))}`;
  const selisihTarget = Math.round(targetTabungan - proyeksiTotalTabunganOptimasi);
  const statusText = proyeksiTotalTabunganOptimasi >= targetTabungan
    ? 'Target Tercapai!'
    : `Kurang Rp ${formatNum(selisihTarget)}`;

  const unCoveredDarurat = Math.max(0, danaDaruratInputVal - (potongDariTabungan + sisaTutupDariPengeluaran));
  let daruratInfo = '';
  if (danaDaruratInputVal > 0) {
    const parts = [];
    if (potongDariTabungan > 0) parts.push(`Tabungan -Rp ${formatNum(potongDariTabungan)}`);
    if (sisaTutupDariPengeluaran > 0) parts.push(`Kategori -Rp ${formatNum(sisaTutupDariPengeluaran)}`);
    if (unCoveredDarurat > 0) parts.push(`Defisit Rp ${formatNum(unCoveredDarurat)}`);
    daruratInfo = ` • Darurat (${parts.join(', ')})`;
  }

  const optimasiCaptionText = `Pangkas ${pangkasLabel}%${daruratInfo} (${selisihOptSign}) • ${statusText}`;

  const optCaptionEl = document.getElementById('optimasiCaption');
  optCaptionEl.textContent = optimasiCaptionText;
  optCaptionEl.className = `metric-num text-[11px] font-medium mt-0.5 break-words ${selisihOpt < 0 ? 'text-rose-700' : 'text-emerald-700'}`;

  renderAdaptabilityConclusion(adaptStats, unCoveredDarurat, pangkasPct, danaDaruratInputVal);
  renderOverallConclusion({
    jumlahBulanAktual,
    totalRows: allTransactions.length,
    totalKreditAll,
    totalDebitAll,
    netSaldoAll: totalKreditAll - totalDebitAll,
    bucketMapAll,
    evalDebit,
    evalKredit,
    prediksiPemasukan,
    prediksiPengeluaran,
    adaptStats,
    aktualTabungan,
    targetTabungan,
    pangkasLabel,
    danaDaruratInputVal,
    unCoveredDarurat,
    proyeksiTabunganSetelahOptimasi,
    proyeksiTotalTabunganOptimasi,
    estimasiLabelText,
    sisaGapTarget,
    optEntries
  });

  latestBiState = {
    jumlahBulanAktual,
    targetTabungan,
    danaDaruratInputVal,
    sumberDaruratMode,
    potongDariTabungan,
    sisaTutupDariPengeluaran,
    pangkasLabel,
    estimasiText: estimasiLabelText,
    prediksiPemasukan,
    prediksiPengeluaran,
    debitHa: debitStat.ha,
    debitWma: debitStat.wma,
    kreditHa: kreditStat.ha,
    kreditWma: kreditStat.wma,
    valAktualDebit,
    valAktualKredit,
    evalDebit,
    evalKredit,
    predItems,
    predGrandSaldo,
    aktualTabungan,
    proyeksiTabunganBulanDepan,
    prediksiTotalTabungan,
    proyeksiTabunganSetelahOptimasi,
    proyeksiTotalTabunganOptimasi,
    optimasiCaptionText,
    batasAmanHarian,
    batasAnomaliHarian,
    adaptStats,
    anomalyDays,
    optEntries
  };

  destroyChart('debitHaWma');
  charts.debitHaWma = new Chart(document.getElementById('chartDebitHaWma'), {
    type: 'bar',
    data: {
      labels: ['Debit HA', 'Debit WMA'],
      datasets: [{
        data: [Math.round(debitStat.ha), Math.round(debitStat.wma)],
        backgroundColor: ['#e15759', '#edc948'],
        borderRadius: 4,
        barThickness: rm.barThickness
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        actualRefLine: {
          value: valAktualDebit,
          label: 'Aktual Debit',
          color: '#0f172a'
        }
      },
      layout: { padding: { top: 18, bottom: 0 } },
      scales: {
        y: {
          beginAtZero: true,
          grace: '14%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            callback: (val) => formatAxisTick(val)
          }
        },
        x: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: rm.tickFont } } }
      }
    }
  });

  destroyChart('kreditHaWma');
  charts.kreditHaWma = new Chart(document.getElementById('chartKreditHaWma'), {
    type: 'bar',
    data: {
      labels: ['Kredit HA', 'Kredit WMA'],
      datasets: [{
        data: [Math.round(kreditStat.ha), Math.round(kreditStat.wma)],
        backgroundColor: ['#15803d', '#5eead4'],
        borderRadius: 4,
        barThickness: rm.barThickness
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        actualRefLine: {
          value: valAktualKredit,
          label: 'Aktual Kredit',
          color: '#0f172a'
        }
      },
      layout: { padding: { top: 18, bottom: 0 } },
      scales: {
        y: {
          beginAtZero: true,
          grace: '14%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            callback: (val) => formatAxisTick(val)
          }
        },
        x: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: rm.tickFont } } }
      }
    }
  });

  destroyChart('predTabungan');
  charts.predTabungan = new Chart(document.getElementById('chartPrediksiTabungan'), {
    type: 'bar',
    data: {
      labels: ['Tabungan', 'Total Tabungan'],
      datasets: [{
        data: [Math.round(proyeksiTabunganBulanDepan), Math.round(prediksiTotalTabungan)],
        backgroundColor: ['#e15759', '#15803d'],
        borderRadius: 4,
        barThickness: rm.isMobile ? 20 : 24
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } },
      layout: { padding: { right: rm.hBarRightPad } },
      scales: {
        x: {
          beginAtZero: true,
          grace: '20%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            callback: (val) => formatAxisTick(val)
          }
        },
        y: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: rm.tickFont } } }
      }
    }
  });

  destroyChart('optTabungan');
  charts.optTabungan = new Chart(document.getElementById('chartOptimasiTabungan'), {
    type: 'bar',
    data: {
      labels: rm.isXs && !isExportingPdf ? ['Proyeksi', 'Total'] : ['Proyeksi Tabungan', 'Proyeksi Total Tabungan'],
      datasets: [{
        data: [Math.round(proyeksiTabunganSetelahOptimasi), Math.round(proyeksiTotalTabunganOptimasi)],
        backgroundColor: ['#15803d', '#e15759'],
        borderRadius: 4,
        barThickness: rm.isMobile ? 22 : 26
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } },
      layout: { padding: { right: rm.hBarRightPad } },
      scales: {
        x: {
          beginAtZero: true,
          grace: '20%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            callback: (val) => formatAxisTick(val)
          }
        },
        y: { grid: { display: false }, ticks: { font: { family: 'Poppins', size: rm.tickFont } } }
      }
    }
  });

  const pointColors = cleanDailyOperasional.map(v => {
    if (batasAnomaliHarian > 0 && v >= batasAnomaliHarian) return '#e15759';
    if (batasAmanHarian > 0 && v > batasAmanHarian) return '#f59e0b';
    return '#15803d';
  });

  destroyChart('anomaly');
  charts.anomaly = new Chart(document.getElementById('chartAdaptabilityAnomaly'), {
    type: 'line',
    data: {
      labels: Array.from({ length: 31 }, (_, i) => i + 1),
      datasets: [
        {
          label: 'Pengeluaran Operasional Harian',
          data: cleanDailyOperasional.map(v => Math.round(v)),
          borderColor: '#94a3b8',
          backgroundColor: 'rgba(148, 163, 184, 0.06)',
          fill: true,
          borderWidth: 2,
          pointBackgroundColor: pointColors,
          pointBorderColor: pointColors,
          pointRadius: rm.isMobile ? 3 : 4,
          tension: 0.25
        },
        {
          label: 'Batas Aman',
          data: Array(31).fill(Math.round(batasAmanHarian)),
          borderColor: '#f59e0b',
          borderDash: [5, 5],
          borderWidth: 1.5,
          pointRadius: 0
        },
        {
          label: 'Batas Anomali',
          data: Array(31).fill(Math.round(batasAnomaliHarian)),
          borderColor: '#e15759',
          borderDash: [3, 3],
          borderWidth: 1.5,
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } },
      layout: { padding: { top: 14, right: rm.isMobile ? 6 : 12 } },
      scales: {
        y: {
          min: 0,
          grace: '15%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            callback: (val) => formatAxisTick(val)
          }
        },
        x: {
          grid: { display: false },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: rm.isXs ? 11 : (rm.isMobile ? 16 : 31)
          }
        }
      }
    }
  });

  destroyChart('optCat');
  charts.optCat = new Chart(document.getElementById('chartOptimizedCategories'), {
    type: 'bar',
    data: {
      labels: optEntries.map(e => e[0]),
      datasets: [{
        label: 'Optimasi Pengeluaran',
        data: optEntries.map(e => Math.round(e[1])),
        backgroundColor: '#e15759',
        borderRadius: 4
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } },
      layout: { padding: { left: 2, right: rm.isMobile ? 10 : 16, top: 2, bottom: 2 } },
      scales: {
        x: {
          grace: '15%',
          grid: { color: '#f1f5f9' },
          ticks: {
            font: { family: 'Poppins', size: rm.tickFont },
            maxRotation: 0,
            callback: (val) => formatAxisTick(val)
          }
        },
        y: {
          grid: { display: false },
          afterFit: (scale) => { scale.width = Math.min(scale.width, rm.yAxisMaxWidth); },
          ticks: { font: { family: 'Poppins', size: rm.tickFont }, padding: 3 }
        }
      }
    }
  });
}

// ==========================================
// 3. EXPORT KE PDF (RENDER CHART LANGSUNG DI OFFSCREEN DESKTOP STAGE 1320PX)
// ==========================================
function cloneChartConfigWithDesktopScale(origChart) {
  const cfg = origChart.config;
  const type = cfg.type;
  const isHorizontal = type === 'bar' && cfg.options?.indexAxis === 'y';
  const canvasId = origChart.canvas.id;

  const clonedData = {
    labels: [...(cfg.data.labels || [])],
    datasets: (cfg.data.datasets || []).map(ds => ({
      ...ds,
      data: Array.isArray(ds.data) ? [...ds.data] : ds.data,
      backgroundColor: Array.isArray(ds.backgroundColor) ? [...ds.backgroundColor] : ds.backgroundColor,
      pointBackgroundColor: Array.isArray(ds.pointBackgroundColor) ? [...ds.pointBackgroundColor] : ds.pointBackgroundColor,
      pointBorderColor: Array.isArray(ds.pointBorderColor) ? [...ds.pointBorderColor] : ds.pointBorderColor,
      barThickness: isHorizontal
        ? (canvasId === 'chartPrediksiTabungan' ? 24 : (canvasId === 'chartOptimasiTabungan' ? 26 : undefined))
        : (type === 'bar' ? 40 : undefined),
      pointRadius: type === 'line' ? (ds.pointRadius === 0 ? 0 : (canvasId === 'chartAdaptabilityAnomaly' ? 4 : 2.2)) : ds.pointRadius
    }))
  };

  const clonedOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    indexAxis: cfg.options?.indexAxis,
    cutout: cfg.options?.cutout,
    layout: { ...(cfg.options?.layout || {}) },
    plugins: {
      legend: { display: false },
      ...(cfg.options?.plugins?.actualRefLine
        ? { actualRefLine: { ...cfg.options.plugins.actualRefLine } }
        : {})
    }
  };

  if (type !== 'doughnut') {
    clonedOptions.scales = {
      x: {
        ...(cfg.options?.scales?.x || {}),
        ticks: {
          font: { family: 'Poppins', size: 9.5 },
          maxRotation: 0,
          autoSkip: canvasId === 'chartDailyTrend' || canvasId === 'chartAdaptabilityAnomaly' ? false : undefined,
          maxTicksLimit: canvasId === 'chartDailyTrend' || canvasId === 'chartAdaptabilityAnomaly' ? 31 : undefined,
          callback: isHorizontal ? (val) => Number(val || 0).toLocaleString('id-ID') : undefined
        }
      },
      y: {
        ...(cfg.options?.scales?.y || {}),
        afterFit: isHorizontal
          ? (scale) => { scale.width = Math.min(scale.width, 108); }
          : undefined,
        ticks: {
          font: { family: 'Poppins', size: 9.5 },
          padding: isHorizontal ? 4 : 3,
          callback: !isHorizontal ? (val) => Number(val || 0).toLocaleString('id-ID') : undefined
        }
      }
    };
  }

  return { type, data: clonedData, options: clonedOptions };
}

function buildDesktopPrintStage(sourceSectionId) {
  const origSection = document.getElementById(sourceSectionId);
  const stage = document.createElement('div');
  stage.style.position = 'fixed';
  stage.style.left = '-99999px';
  stage.style.top = '0';
  stage.style.width = '1320px';
  stage.style.backgroundColor = '#f8fafc';
  stage.style.padding = '14px';
  stage.style.boxSizing = 'border-box';
  stage.style.zIndex = '-1';

  const clone = origSection.cloneNode(true);
  clone.classList.remove('hidden');
  clone.style.display = 'flex';
  clone.style.flexDirection = 'column';
  clone.style.gap = '14px';
  clone.style.width = '100%';
  clone.style.margin = '0';

  [
    'overviewTargetInput',
    'inputDanaDarurat',
    'inputTargetTabungan',
    'inputAktualDebit',
    'inputAktualKredit'
  ].forEach((id) => {
    const orig = document.getElementById(id);
    const inp = clone.querySelector(`#${id}`);
    if (orig && inp && inp.parentNode) {
      const valNum = Number(orig.value || 0);
      const badge = document.createElement('span');
      badge.style.display = 'inline-block';
      badge.style.padding = '1px 6px';
      badge.style.border = '1px solid #cbd5e1';
      badge.style.borderRadius = '3px';
      badge.style.backgroundColor = '#ffffff';
      badge.style.color = '#0f172a';
      badge.style.fontSize = '10px';
      badge.style.fontWeight = '600';
      badge.style.whiteSpace = 'nowrap';
      badge.textContent = 'Rp ' + Math.round(valNum).toLocaleString('id-ID');
      inp.parentNode.replaceChild(badge, inp);
    }
  });

  const origSelDarurat = document.getElementById('selectSumberDarurat');
  const clonedSelDarurat = clone.querySelector('#selectSumberDarurat');
  if (origSelDarurat && clonedSelDarurat && clonedSelDarurat.parentNode) {
    const modeLabel = origSelDarurat.options[origSelDarurat.selectedIndex]?.text || '';
    const modeBadge = document.createElement('span');
    modeBadge.style.display = 'block';
    modeBadge.style.marginTop = '2px';
    modeBadge.style.fontSize = '9px';
    modeBadge.style.fontWeight = '500';
    modeBadge.style.color = '#475569';
    modeBadge.textContent = modeLabel;
    clonedSelDarurat.parentNode.replaceChild(modeBadge, clonedSelDarurat);
  }

  const origPangkasInp = document.getElementById('inputPangkas');
  const clonedPangkasWrap = clone.querySelector('#pangkasInputWrap');
  if (origPangkasInp && clonedPangkasWrap && clonedPangkasWrap.parentNode) {
    const pctBadge = document.createElement('span');
    pctBadge.style.fontSize = '10.5px';
    pctBadge.style.fontWeight = '700';
    pctBadge.style.color = '#0f172a';
    pctBadge.textContent = Number(origPangkasInp.value || 0).toFixed(2).replace('.', ',') + '%';
    clonedPangkasWrap.parentNode.replaceChild(pctBadge, clonedPangkasWrap);
  }

  const origSlider = document.getElementById('sliderPangkas');
  const clonedSlider = clone.querySelector('#sliderPangkas');
  if (origSlider && clonedSlider && clonedSlider.parentNode) {
    const pct = Math.min(100, Math.max(0, (Number(origSlider.value || 0) / Number(origSlider.max || 50)) * 100));
    const barWrap = document.createElement('div');
    barWrap.style.width = '100%';
    barWrap.style.height = '5px';
    barWrap.style.backgroundColor = '#e2e8f0';
    barWrap.style.borderRadius = '9999px';
    barWrap.style.overflow = 'hidden';
    barWrap.style.margin = '4px 0';
    barWrap.innerHTML = `<div style="height: 100%; background-color: #0f172a; width: ${pct}%"></div>`;
    clonedSlider.parentNode.replaceChild(barWrap, clonedSlider);
  }

  const rows = Array.from(clone.children);

  if (sourceSectionId === 'overviewSection') {
    if (rows[0]) {
      rows[0].style.display = 'grid';
      rows[0].style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
      rows[0].style.gap = '12px';
      rows[0].style.flexShrink = '0';
    }

    if (rows[1]) {
      rows[1].style.display = 'grid';
      rows[1].style.gridTemplateColumns = 'repeat(12, minmax(0, 1fr))';
      rows[1].style.gap = '12px';
      rows[1].style.alignItems = 'stretch';
      rows[1].style.flexShrink = '0';

      const leftCard = rows[1].children[0];
      const rightStack = rows[1].children[1];

      if (leftCard) {
        leftCard.style.gridColumn = 'span 8 / span 8';
        leftCard.style.display = 'flex';
        leftCard.style.flexDirection = 'column';
        leftCard.style.justifyContent = 'space-between';
        const chartBox = leftCard.children[1];
        if (chartBox) {
          chartBox.style.position = 'relative';
          chartBox.style.width = '100%';
          chartBox.style.height = '265px';
          chartBox.style.minHeight = '265px';
          chartBox.style.maxHeight = '265px';
          chartBox.style.flex = 'none';
        }
      }

      if (rightStack) {
        rightStack.style.gridColumn = 'span 4 / span 4';
        rightStack.style.display = 'flex';
        rightStack.style.flexDirection = 'column';
        rightStack.style.justifyContent = 'space-between';
        rightStack.style.gap = '12px';
        Array.from(rightStack.children).forEach((subCard) => {
          subCard.style.flex = 'none';
        });
      }
    }

    if (rows[2]) {
      rows[2].style.display = 'grid';
      rows[2].style.gridTemplateColumns = 'repeat(12, minmax(0, 1fr))';
      rows[2].style.gap = '12px';
      rows[2].style.alignItems = 'stretch';
      rows[2].style.flexShrink = '0';

      Array.from(rows[2].children).forEach((card, i) => {
        card.style.gridColumn = 'span 4 / span 4';
        card.style.display = 'flex';
        card.style.flexDirection = 'column';
        card.style.justifyContent = 'space-between';

        if (i === 0) {
          const flexBody = card.children[1];
          if (flexBody) {
            flexBody.style.display = 'flex';
            flexBody.style.flexDirection = 'row';
            flexBody.style.alignItems = 'center';
            flexBody.style.gap = '12px';
            flexBody.style.minHeight = '185px';
            const donutBox = flexBody.children[0];
            if (donutBox) {
              donutBox.style.width = '132px';
              donutBox.style.height = '132px';
              donutBox.style.flexShrink = '0';
            }
          }
        } else {
          const chartBox = card.children[1];
          if (chartBox) {
            chartBox.style.position = 'relative';
            chartBox.style.width = '100%';
            chartBox.style.height = '185px';
            chartBox.style.minHeight = '185px';
            chartBox.style.maxHeight = '185px';
            chartBox.style.flex = 'none';
          }
        }
      });
    }
  } else if (sourceSectionId === 'predictiveSection') {
    if (rows[0]) {
      rows[0].style.display = 'grid';
      rows[0].style.gridTemplateColumns = 'repeat(12, minmax(0, 1fr))';
      rows[0].style.gap = '12px';
      rows[0].style.alignItems = 'stretch';
      rows[0].style.flexShrink = '0';

      Array.from(rows[0].children).forEach((card, i) => {
        card.style.gridColumn = 'span 4 / span 4';
        if (i < 2) {
          const chartBox = card.children[1];
          if (chartBox) {
            chartBox.style.position = 'relative';
            chartBox.style.width = '100%';
            chartBox.style.height = '155px';
            chartBox.style.minHeight = '155px';
            chartBox.style.maxHeight = '155px';
            chartBox.style.flex = 'none';
          }
        } else {
          const innerGrid = card.querySelector('.grid');
          if (innerGrid) {
            innerGrid.style.display = 'flex';
            innerGrid.style.flexDirection = 'column';
            innerGrid.style.gap = '8px';
          }
        }
      });
    }

    if (rows[1]) {
      rows[1].style.display = 'grid';
      rows[1].style.gridTemplateColumns = 'repeat(12, minmax(0, 1fr))';
      rows[1].style.gap = '12px';
      rows[1].style.alignItems = 'stretch';
      rows[1].style.flexShrink = '0';

      if (rows[1].children[0]) {
        rows[1].children[0].style.gridColumn = 'span 6 / span 6';
        const chartBox = rows[1].children[0].children[1];
        if (chartBox) {
          chartBox.style.position = 'relative';
          chartBox.style.width = '100%';
          chartBox.style.height = '135px';
          chartBox.style.minHeight = '135px';
          chartBox.style.maxHeight = '135px';
          chartBox.style.flex = 'none';
        }
      }
      if (rows[1].children[1]) {
        rows[1].children[1].style.gridColumn = 'span 6 / span 6';
      }
    }

    if (rows[2]) {
      rows[2].style.flexShrink = '0';
      const headerRow = rows[2].children[0];
      if (headerRow) {
        headerRow.style.display = 'flex';
        headerRow.style.flexDirection = 'row';
        headerRow.style.alignItems = 'center';
        headerRow.style.justifyContent = 'space-between';
      }
      const chartBox = rows[2].children[1];
      if (chartBox) {
        chartBox.style.position = 'relative';
        chartBox.style.width = '100%';
        chartBox.style.height = '175px';
        chartBox.style.minHeight = '175px';
        chartBox.style.maxHeight = '175px';
        chartBox.style.flex = 'none';
      }
    }

    if (rows[3]) {
      rows[3].style.flexShrink = '0';
      const optHeader = rows[3].children[0];
      if (optHeader) {
        optHeader.style.display = 'flex';
        optHeader.style.flexDirection = 'row';
        optHeader.style.alignItems = 'center';
        optHeader.style.justifyContent = 'space-between';
        optHeader.style.gap = '16px';
        const ctrlBox = optHeader.children[1];
        if (ctrlBox) {
          ctrlBox.style.display = 'grid';
          ctrlBox.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
          ctrlBox.style.width = '660px';
          ctrlBox.style.flexShrink = '0';
        }
      }
      const optChartsRow = rows[3].children[1];
      if (optChartsRow) {
        optChartsRow.style.display = 'grid';
        optChartsRow.style.gridTemplateColumns = 'repeat(12, minmax(0, 1fr))';
        optChartsRow.style.gap = '12px';
        if (optChartsRow.children[0]) {
          optChartsRow.children[0].style.gridColumn = 'span 5 / span 5';
          const c1 = optChartsRow.children[0].children[1];
          if (c1) {
            c1.style.position = 'relative';
            c1.style.width = '100%';
            c1.style.height = '165px';
            c1.style.minHeight = '165px';
            c1.style.maxHeight = '165px';
            c1.style.flex = 'none';
          }
        }
        if (optChartsRow.children[1]) {
          optChartsRow.children[1].style.gridColumn = 'span 7 / span 7';
          const c2 = optChartsRow.children[1].children[1];
          if (c2) {
            c2.style.position = 'relative';
            c2.style.width = '100%';
            c2.style.height = '165px';
            c2.style.minHeight = '165px';
            c2.style.maxHeight = '165px';
            c2.style.flex = 'none';
          }
        }
      }
    }

    if (rows[4]) {
      rows[4].style.flexShrink = '0';
      const summaryHeader = rows[4].children[0];
      if (summaryHeader) {
        summaryHeader.style.display = 'flex';
        summaryHeader.style.flexDirection = 'row';
        summaryHeader.style.alignItems = 'center';
        summaryHeader.style.justifyContent = 'space-between';
      }
      const summaryGrid = rows[4].children[1];
      if (summaryGrid) {
        summaryGrid.style.display = 'grid';
        summaryGrid.style.gridTemplateColumns = 'repeat(4, minmax(0, 1fr))';
        summaryGrid.style.gap = '10px';
      }
    }
  }

  clone.querySelectorAll('.truncate').forEach((el) => {
    el.style.overflow = 'visible';
    el.style.textOverflow = 'clip';
    el.style.whiteSpace = 'normal';
  });

  stage.appendChild(clone);
  document.body.appendChild(stage);

  const chartMapByCanvasId = {};
  Object.values(charts).forEach(ch => {
    if (ch && ch.canvas && ch.canvas.id) {
      chartMapByCanvasId[ch.canvas.id] = ch;
    }
  });

  const tempCharts = [];
  clone.querySelectorAll('canvas').forEach((clonedCanvas) => {
    const cId = clonedCanvas.id;
    const origCh = chartMapByCanvasId[cId];
    if (!origCh) return;

    clonedCanvas.removeAttribute('width');
    clonedCanvas.removeAttribute('height');
    clonedCanvas.style.width = '100%';
    clonedCanvas.style.height = '100%';

    const desktopCfg = cloneChartConfigWithDesktopScale(origCh);
    const newCh = new Chart(clonedCanvas, desktopCfg);
    tempCharts.push(newCh);
  });

  return { stage, tempCharts };
}

async function captureDashboardElement(el) {
  const { stage, tempCharts } = buildDesktopPrintStage(el.id);
  try {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    tempCharts.forEach((ch) => {
      const c = ch.canvas;
      if (!c || !c.parentNode) return;
      const img = document.createElement('img');
      img.src = c.toDataURL('image/png', 1.0);
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.display = 'block';
      c.parentNode.replaceChild(img, c);
      ch.destroy();
    });

    await new Promise((r) => requestAnimationFrame(r));
    return await html2canvas(stage, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#f8fafc',
      logging: false,
      width: stage.offsetWidth,
      height: stage.offsetHeight,
      windowWidth: 1366
    });
  } finally {
    tempCharts.forEach(ch => {
      try { ch.destroy(); } catch (_) {}
    });
    stage.remove();
  }
}

function addCapturedSectionToPdf(doc, canvas, headerTitle, headerSub, isFirstPage) {
  if (!isFirstPage) doc.addPage();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 5;
  const headerH = 13.5;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, headerH, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(headerTitle, margin, 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225);
  doc.text(headerSub, margin, 10.5);

  const availW = pageW - margin * 2;
  const availH = pageH - headerH - margin * 2;
  const ratio = Math.min(availW / canvas.width, availH / canvas.height);
  const drawW = canvas.width * ratio;
  const drawH = canvas.height * ratio;
  const offsetX = margin + (availW - drawW) / 2;
  const offsetY = headerH + margin + (availH - drawH) / 2;

  const imgData = canvas.toDataURL('image/png', 1.0);
  doc.addImage(imgData, 'PNG', offsetX, offsetY, drawW, drawH);
}

async function exportFinancialPdf(scope) {
  if (!allTransactions.length || !window.jspdf || !window.html2canvas) {
    showAlert('Data belum dimuat atau modul PDF belum siap.', true);
    return;
  }

  const prevBtnHtml = btnExportPdfMenu.innerHTML;
  btnExportPdfMenu.disabled = true;
  btnExportPdfMenu.innerHTML = '<span>Menyiapkan PDF...</span>';

  isExportingPdf = true;
  try {
    renderAll();

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const nowStr = new Date().toLocaleDateString('id-ID', {
      day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    let isFirst = true;

    if (scope === 'FULL' || scope === 'OVERVIEW') {
      const ovCanvas = await captureDashboardElement(overviewSection);
      addCapturedSectionToPdf(
        doc,
        ovCanvas,
        `Ringkasan Keuangan — ${currentSourceName}`,
        `Periode: ${latestOverviewState.periodLabel} (${latestOverviewState.rowCount} transaksi) • Dicetak: ${nowStr}`,
        isFirst
      );
      isFirst = false;
    }

    if (scope === 'FULL' || scope === 'BI') {
      const biCanvas = await captureDashboardElement(predictiveSection);
      const daruratSub = latestBiState.danaDaruratInputVal > 0 ? ` • Darurat: ${formatRp(latestBiState.danaDaruratInputVal)}` : '';
      addCapturedSectionToPdf(
        doc,
        biCanvas,
        `BI & Prediksi — ${currentSourceName}`,
        `Basis: ${latestBiState.jumlahBulanAktual} Bulan Aktual • Target: ${formatRp(latestBiState.targetTabungan)} • Pangkas: ${latestBiState.pangkasLabel}%${daruratSub} • Dicetak: ${nowStr}`,
        isFirst
      );
      isFirst = false;
    }

    const suffixMap = { FULL: 'Lengkap', OVERVIEW: 'Ringkasan', BI: 'BI_Prediksi' };
    const fileName = `Dashboard_${currentSourceName}_${suffixMap[scope] || 'Keuangan'}.pdf`;
    doc.save(fileName);
    showAlert(`PDF "${fileName}" berhasil diunduh.`);
  } catch (err) {
    showAlert('Gagal mengekspor PDF: ' + err.message, true);
  } finally {
    isExportingPdf = false;
    btnExportPdfMenu.disabled = false;
    btnExportPdfMenu.innerHTML = prevBtnHtml;
  }
}

// ==========================================
// 4. DATA CONTOH & TEMPLATE CSV
// ==========================================
const demoCSV = `Tanggal,Jenis Transaksi,Kategori,Metode Pembayaran,Nominal,Keterangan
2026-09-01,Kredit,Sisa Saldo,Tunai,93000,Sisa saldo bulan agustus
2026-09-01,Kredit,Uang Saku,Transfer,140000,Uang saku
2026-09-01,Debit,Service & Part,Qris,45000,Pembelian sparepart rem kendaraan
2026-09-01,Debit,BBM,Tunai,35000,Pembelian BBM
2026-09-01,Debit,Konsumsi,Tunai,16000,Pembelian makan siang
2026-09-02,Debit,Konsumsi,Qris,12000,Pembelian kopi instant
2026-09-04,Kredit,Uang Saku,Tunai,70000,Uang saku
2026-09-05,Debit,Internet,Transfer,50000,Pembayaran langganan Wifi
2026-09-07,Debit,Konsumsi,Qris,20000,Pembelian jajanan
2026-09-08,Kredit,Uang Saku,Transfer,150000,Uang saku
2026-09-11,Kredit,Uang Saku,E-Wallet,70000,Uang saku
2026-09-12,Debit,Service & Part,E-Wallet,65000,Pembelian komponen transmisi motor`;

btnLoadDemo.addEventListener('click', () => {
  const wb = XLSX.read(demoCSV, { type: 'string' });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
  processLoadedData(rows, 'Contoh_Rekap_Keuangan.csv');
});

btnDownloadTemplate.addEventListener('click', () => {
  const blob = new Blob([demoCSV], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Template_Keuangan.csv';
  a.click();
  URL.revokeObjectURL(url);
});