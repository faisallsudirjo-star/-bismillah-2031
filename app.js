const STORAGE_KEY = "barakah_wealth_v1";

const DEFAULT_STATE = {
  profile: { name: "BARAKAH WEALTH", birthDate: "2004-07-02", age: 22, currency: "IDR" },
  config: {
    goalAmount: 50000000,
    goalYear: 2031,
    expectedReturnPct: 8,
    emergencyGoal: 15000000,
    monthlyIncome: 3500000,
    parentsSupport: 300000,
    personalNeeds: 300000,
    monthlyInvestTotal: 1000000,
    stockMonthly: 500000,
    fundMonthly: 500000,
    initialCapitalPlan: 5000000,
    initialCapitalStatus: "Rencana (belum dikonfirmasi)"
  },
  accounts: [
    { id: "acc-1", name: "Tabungan Utama", category: "Tabungan", balance: 0, note: "Rekening operasional & tabungan" },
    { id: "acc-2", name: "Dana Darurat", category: "Dana Darurat", balance: 0, note: "Terpisah dari modal investasi" },
    { id: "acc-3", name: "Tabungan Tujuan", category: "Tujuan", balance: 0, note: "Target khusus" }
  ],
  stocks: [
    { id: "stk-1", code: "SIDO", name: "Industri Jamu & Farmasi", lots: 0, avgPrice: 0, marketPrice: 0, dividends: 0, note: "Cek DES terbaru" },
    { id: "stk-2", code: "MPMX", name: "Otomotif & Mobilitas", lots: 0, avgPrice: 0, marketPrice: 0, dividends: 0, note: "Cek DES terbaru" },
    { id: "stk-3", code: "TAPG", name: "Perkebunan Kelapa Sawit", lots: 0, avgPrice: 0, marketPrice: 0, dividends: 0, note: "Cek DES terbaru" },
    { id: "stk-4", code: "SMSM", name: "Komponen Otomotif", lots: 0, avgPrice: 0, marketPrice: 0, dividends: 0, note: "Cek DES terbaru" }
  ],
  funds: [
    { id: "fnd-1", name: "Sucorinvest Sharia Money Market Fund", kind: "Pasar Uang Syariah", cost: 0, units: 0, nav: 0 },
    { id: "fnd-2", name: "Sucorinvest Sharia Sukuk Fund Kelas A", kind: "Sukuk Syariah", cost: 0, units: 0, nav: 0 }
  ],
  gold: [
    { id: "gld-1", provider: "BSI Gold", grams: 0.0234, buyPrice: 0, marketPrice: 0 }
  ],
  transactions: [
    {
      id: "tx-1",
      date: "2026-12-27",
      name: "Perencanaan Awal Barakah Wealth",
      type: "Pemasukan",
      category: "Profil",
      amount: 0,
      note: "Catatan awal; isi transaksi aktual Anda."
    }
  ]
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      profile: { ...structuredClone(DEFAULT_STATE.profile), ...(parsed.profile || {}) },
      config: { ...structuredClone(DEFAULT_STATE.config), ...(parsed.config || {}) },
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : structuredClone(DEFAULT_STATE.accounts),
      stocks: Array.isArray(parsed.stocks) ? parsed.stocks : structuredClone(DEFAULT_STATE.stocks),
      funds: Array.isArray(parsed.funds) ? parsed.funds : structuredClone(DEFAULT_STATE.funds),
      gold: Array.isArray(parsed.gold) ? parsed.gold : structuredClone(DEFAULT_STATE.gold),
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : structuredClone(DEFAULT_STATE.transactions)
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let state = loadState();
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatIDR(num) {
  const n = Number(num || 0);
  const sign = n < 0 ? "-" : "";
  return `${sign}Rp${Math.abs(Math.round(n)).toLocaleString("id-ID")}`;
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function parseNumberID(val) {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (val == null) return 0;
  const cleaned = String(val).replace(/[^\d,.-]/g, "").trim();
  if (!cleaned) return 0;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, "").replace(",", "."));
  }
  if (/^\d+,\d+$/.test(cleaned)) {
    return Number(cleaned.replace(",", "."));
  }
  return Number(cleaned.replace(/,/g, ""));
}

function computeTotals() {
  const savingsTotal = state.accounts
    .filter(a => a.category !== "Dana Darurat")
    .reduce((s, a) => s + Number(a.balance || 0), 0);
  const emergencyTotal = state.accounts
    .filter(a => a.category === "Dana Darurat")
    .reduce((s, a) => s + Number(a.balance || 0), 0);

  let stockCost = 0, stockValue = 0, stockDiv = 0;
  state.stocks.forEach(s => {
    const cost = Number(s.lots || 0) * 100 * Number(s.avgPrice || 0);
    const val = Number(s.lots || 0) * 100 * Number(s.marketPrice || 0);
    stockCost += cost;
    stockValue += val;
    stockDiv += Number(s.dividends || 0);
  });

  let fundCost = 0, fundValue = 0;
  state.funds.forEach(f => {
    const cost = Number(f.cost || 0);
    const val = Number(f.units || 0) * Number(f.nav || 0);
    fundCost += cost;
    fundValue += val;
  });

  let goldCost = 0, goldValue = 0, goldGrams = 0;
  state.gold.forEach(g => {
    const gr = Number(g.grams || 0);
    goldGrams += gr;
    goldCost += gr * Number(g.buyPrice || 0);
    goldValue += gr * Number(g.marketPrice || 0);
  });

  const investCost = stockCost + fundCost + goldCost;
  const investValue = stockValue + fundValue + goldValue;
  const investGain = (investValue - investCost) + stockDiv;
  const netWorth = savingsTotal + emergencyTotal + investValue;

  const totalIncome = state.transactions
    .filter(t => ["Pemasukan", "Dividen", "Imbal Hasil", "Penjualan Aset"].includes(t.type))
    .reduce((s, t) => s + Number(t.amount || 0), 0);
  const totalExpense = state.transactions
    .filter(t => ["Pengeluaran", "Pembelian Saham", "Pembelian Reksadana", "Pembelian Emas"].includes(t.type))
    .reduce((s, t) => s + Number(t.amount || 0), 0);

  return {
    savingsTotal, emergencyTotal,
    stockCost, stockValue, stockDiv,
    fundCost, fundValue,
    goldCost, goldValue, goldGrams,
    investValue, investGain, netWorth,
    totalIncome, totalExpense
  };
}

function renderAll() {
  saveState();
  const t = computeTotals();
  const cfg = state.config;
  const q = (document.getElementById("globalSearch").value || "").trim().toLowerCase();

  const goal = Math.max(1, Number(cfg.goalAmount || 50000000));
  const pct = Math.min(100, (t.netWorth / goal) * 100);
  const remaining = Math.max(0, goal - t.netWorth);

  document.getElementById("netWorthVal").textContent = formatIDR(t.netWorth);
  document.getElementById("targetPctBadge").textContent = `${pct.toFixed(1)}% ke ${cfg.goalYear}`;
  document.getElementById("targetBar").style.width = `${pct}%`;
  document.getElementById("goalAmountLabel").textContent = formatIDR(goal);
  document.getElementById("goalRemainingLabel").textContent = formatIDR(remaining);

  document.getElementById("miniSavings").textContent = formatIDR(t.savingsTotal);
  document.getElementById("miniEmergency").textContent = formatIDR(t.emergencyTotal);
  const emGoal = Math.max(1, Number(cfg.emergencyGoal || 1));
  document.getElementById("miniEmergencyPct").textContent = `${((t.emergencyTotal / emGoal) * 100).toFixed(1)}% dari ${formatIDR(emGoal)}`;
  document.getElementById("miniMonthlyInvest").textContent = formatIDR(cfg.monthlyInvestTotal);

  document.getElementById("kpiStocks").textContent = formatIDR(t.stockValue);
  document.getElementById("kpiStocksGain").textContent = `Untung/Rugi: ${formatIDR(t.stockValue - t.stockCost + t.stockDiv)}`;
  document.getElementById("kpiFunds").textContent = formatIDR(t.fundValue);
  document.getElementById("kpiFundsGain").textContent = `Untung/Rugi: ${formatIDR(t.fundValue - t.fundCost)}`;
  document.getElementById("kpiGold").textContent = formatIDR(t.goldValue);
  document.getElementById("kpiGoldGrams").textContent = `${t.goldGrams.toLocaleString("id-ID", { maximumFractionDigits: 4 })} g`;
  document.getElementById("kpiTotalGain").textContent = formatIDR(t.investGain);

  document.getElementById("donutTotal").textContent = formatIDR(t.netWorth);
  document.getElementById("totalIncomeVal").textContent = formatIDR(t.totalIncome);
  document.getElementById("totalExpenseVal").textContent = formatIDR(t.totalExpense);

  document.getElementById("formulaNetWorth").textContent =
    `Rumus: Tabungan (${formatIDR(t.savingsTotal)}) + Dana Darurat (${formatIDR(t.emergencyTotal)}) + Saham (${formatIDR(t.stockValue)}) + Reksadana (${formatIDR(t.fundValue)}) + Emas (${formatIDR(t.goldValue)}) = ${formatIDR(t.netWorth)}`;

  const parts = [
    { label: "Tabungan", val: t.savingsTotal, color: "#0f6b4b" },
    { label: "Dana Darurat", val: t.emergencyTotal, color: "#2bb673" },
    { label: "Saham", val: t.stockValue, color: "#a9e851" },
    { label: "Reksadana", val: t.fundValue, color: "#10241b" },
    { label: "Emas", val: t.goldValue, color: "#e0b338" }
  ];
  const sumParts = parts.reduce((s, p) => s + Math.max(0, p.val), 0);
  if (sumParts > 0) {
    let acc = 0;
    const stops = parts.map(p => {
      const start = acc;
      const pctPart = (Math.max(0, p.val) / sumParts) * 100;
      acc += pctPart;
      return `${p.color} ${start.toFixed(1)}% ${acc.toFixed(1)}%`;
    });
    document.getElementById("assetDonut").style.background = `conic-gradient(${stops.join(", ")})`;
  } else {
    document.getElementById("assetDonut").style.background = "var(--surface-soft)";
  }
  document.getElementById("assetLegend").innerHTML = parts.map(p =>
    `<li><span class="swatch" style="background:${p.color}"></span>${p.label}: <strong>${formatIDR(p.val)}</strong></li>`
  ).join("");

  const startYear = 2026;
  const endYear = Math.max(startYear + 1, Number(cfg.goalYear || 2031));
  const years = [];
  let proj = t.netWorth;
  const r = Number(cfg.expectedReturnPct || 0) / 100;
  const yearlyAdd = Number(cfg.monthlyInvestTotal || 0) * 12;
  for (let y = startYear; y <= endYear; y++) {
    years.push({ year: y, val: proj });
    proj = proj * (1 + r) + yearlyAdd;
  }
  const maxProj = Math.max(goal, ...years.map(y => y.val), 1);
  document.getElementById("growthChart").innerHTML = years.map(y => {
    const h = Math.max(6, (y.val / maxProj) * 100);
    return `<div class="bar-item" title="${y.year}: ${formatIDR(y.val)}"><div class="bar-fill" style="height:${h}%"></div><span class="bar-lbl">${y.year}</span></div>`;
  }).join("");
  const eta = years.find(y => y.val >= goal);
  document.getElementById("etaLabel").textContent = eta
    ? `Perkiraan tercapai sekitar ${eta.year} (asumsi ${cfg.expectedReturnPct}%/thn + rutin/bln)`
    : `Belum tercapai hingga ${endYear} pada asumsi saat ini`;

  const maxCash = Math.max(t.totalIncome, t.totalExpense, 1);
  document.getElementById("cashflowBars").innerHTML = `
    <div class="cf-row"><span>Pemasukan</span><div class="cf-track"><div class="cf-fill" style="width:${(t.totalIncome / maxCash) * 100}%;background:var(--emerald)"></div></div></div>
    <div class="cf-row"><span>Pengeluaran</span><div class="cf-track"><div class="cf-fill" style="width:${(t.totalExpense / maxCash) * 100}%;background:var(--dark)"></div></div></div>
  `;

  document.getElementById("planAllocationSummary").innerHTML = `
    <span class="plan-pill">Gaji: ${formatIDR(cfg.monthlyIncome)}</span>
    <span class="plan-pill">Orang Tua: ${formatIDR(cfg.parentsSupport)}</span>
    <span class="plan-pill">Pribadi: ${formatIDR(cfg.personalNeeds)}</span>
    <span class="plan-pill">Saham/bln: ${formatIDR(cfg.stockMonthly)}</span>
    <span class="plan-pill">Reksadana/bln: ${formatIDR(cfg.fundMonthly)}</span>
  `;

  const filteredTx = state.transactions.filter(tx =>
    !q || tx.name.toLowerCase().includes(q) || tx.type.toLowerCase().includes(q) || tx.category.toLowerCase().includes(q)
  );
  document.getElementById("recentTxBody").innerHTML = filteredTx.slice(0, 6).map(tx =>
    `<tr><td>${tx.date}</td><td><strong>${tx.name}</strong></td><td>${tx.type}</td><td>${formatIDR(tx.amount)}</td></tr>`
  ).join("");

  const typeFilter = document.getElementById("txTypeFilter").value;
  const allTx = filteredTx.filter(tx => typeFilter === "ALL" || tx.type === typeFilter);
  document.getElementById("allTxBody").innerHTML = allTx.map(tx => `
    <tr>
      <td>${tx.date}</td><td><strong>${tx.name}</strong></td><td>${tx.type}</td><td>${tx.category}</td>
      <td>${formatIDR(tx.amount)}</td><td class="muted">${tx.note || ""}</td>
      <td>
        <button class="link-btn" onclick="editTx('${tx.id}')">Edit</button>
        <button class="link-btn" style="color:var(--danger)" onclick="delTx('${tx.id}')">Hapus</button>
      </td>
    </tr>
  `).join("");

  document.getElementById("stocksBody").innerHTML = state.stocks.map(s => {
    const cost = s.lots * 100 * s.avgPrice;
    const val = s.lots * 100 * s.marketPrice;
    const pnl = val - cost + (s.dividends || 0);
    return `
      <tr>
        <td><strong>${s.code}</strong> <span class="muted">${s.name}</span></td>
        <td>${s.lots}</td><td>${formatIDR(s.avgPrice)}</td><td>${formatIDR(s.marketPrice)}</td>
        <td>${formatIDR(cost)}</td><td>${formatIDR(val)}</td><td>${formatIDR(pnl)}</td><td>${formatIDR(s.dividends || 0)}</td>
        <td>
          <button class="link-btn" onclick="editStock('${s.id}')">Edit</button>
          <button class="link-btn" style="color:var(--danger)" onclick="delItem('stocks','${s.id}')">Hapus</button>
        </td>
      </tr>`;
  }).join("");

  document.getElementById("fundsBody").innerHTML = state.funds.map(f => {
    const val = f.units * f.nav;
    return `
      <tr>
        <td><strong>${f.name}</strong></td><td>${f.kind}</td><td>${formatIDR(f.cost)}</td>
        <td>${f.units}</td><td>${formatIDR(f.nav)}</td><td>${formatIDR(val)}</td><td>${formatIDR(val - f.cost)}</td>
        <td>
          <button class="link-btn" onclick="editFund('${f.id}')">Edit</button>
          <button class="link-btn" style="color:var(--danger)" onclick="delItem('funds','${f.id}')">Hapus</button>
        </td>
      </tr>`;
  }).join("");

  document.getElementById("goldBody").innerHTML = state.gold.map(g => {
    const cost = g.grams * g.buyPrice;
    const val = g.grams * g.marketPrice;
    return `
      <tr>
        <td><strong>${g.provider}</strong></td><td>${g.grams}</td><td>${formatIDR(g.buyPrice)}</td>
        <td>${formatIDR(g.marketPrice)}</td><td>${formatIDR(cost)}</td><td>${formatIDR(val)}</td><td>${formatIDR(val - cost)}</td>
        <td>
          <button class="link-btn" onclick="editGold('${g.id}')">Edit</button>
          <button class="link-btn" style="color:var(--danger)" onclick="delItem('gold','${g.id}')">Hapus</button>
        </td>
      </tr>`;
  }).join("");

  document.getElementById("accountsBody").innerHTML = state.accounts.map(a => `
    <tr>
      <td><strong>${a.name}</strong></td><td>${a.category}</td><td>${formatIDR(a.balance)}</td><td class="muted">${a.note || ""}</td>
      <td>
        <button class="link-btn" onclick="editAccount('${a.id}')">Edit</button>
        <button class="link-btn" style="color:var(--danger)" onclick="delItem('accounts','${a.id}')">Hapus</button>
      </td>
    </tr>
  `).join("");

  document.getElementById("emergencySummaryLine").textContent =
    `Dana Darurat: ${formatIDR(t.emergencyTotal)} / ${formatIDR(cfg.emergencyGoal)} (${((t.emergencyTotal / Math.max(1, cfg.emergencyGoal)) * 100).toFixed(1)}%)`;

  document.getElementById("cfgGoalAmount").value = cfg.goalAmount;
  document.getElementById("cfgGoalYear").value = cfg.goalYear;
  document.getElementById("cfgReturnRate").value = cfg.expectedReturnPct;
  document.getElementById("cfgEmergencyGoal").value = cfg.emergencyGoal;
  document.getElementById("cfgIncome").value = cfg.monthlyIncome;
  document.getElementById("cfgParents").value = cfg.parentsSupport;
  document.getElementById("cfgPersonal").value = cfg.personalNeeds;
  document.getElementById("cfgInvest").value = cfg.monthlyInvestTotal;
  document.getElementById("cfgStockMonthly").value = cfg.stockMonthly;
  document.getElementById("cfgFundMonthly").value = cfg.fundMonthly;
  document.getElementById("cfgInitialPlan").value = cfg.initialCapitalPlan;
  document.getElementById("cfgInitialStatus").value = cfg.initialCapitalStatus;
}

// Navigation
function showSection(name) {
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  document.getElementById(`section-${name}`).classList.add("active");
  document.querySelectorAll(".nav-pill").forEach(b => b.classList.toggle("active", b.dataset.section === name));
}
document.querySelectorAll(".nav-pill").forEach(b => b.addEventListener("click", () => showSection(b.dataset.section)));
document.querySelectorAll("[data-jump]").forEach(b => b.addEventListener("click", () => showSection(b.dataset.jump)));

// Theme
const lightBtn = document.getElementById("lightBtn");
const darkBtn = document.getElementById("darkBtn");
lightBtn.addEventListener("click", () => {
  document.body.classList.remove("dark");
  lightBtn.classList.add("active"); darkBtn.classList.remove("active");
});
darkBtn.addEventListener("click", () => {
  document.body.classList.add("dark");
  darkBtn.classList.add("active"); lightBtn.classList.remove("active");
});

// Modal helper
const backdrop = document.getElementById("modalBackdrop");
const modalForm = document.getElementById("modalForm");
let modalSubmitHandler = null;
function closeModal() {
  backdrop.hidden = true;
}
function openModal(title, fieldsHtml, onSubmit, options = {}) {
  document.getElementById("modalTitle").textContent = title;
  const submitLabel = options.submitLabel || "Simpan";
  modalForm.innerHTML = fieldsHtml + `<button class="btn-dark" type="submit">${submitLabel}</button>`;
  modalSubmitHandler = onSubmit;
  backdrop.hidden = false;
}
document.getElementById("closeModalBtn").addEventListener("click", closeModal);
backdrop.addEventListener("click", e => { if (e.target === backdrop) closeModal(); });
modalForm.addEventListener("submit", async e => {
  e.preventDefault();
  if (!modalSubmitHandler) return;
  const keepOpen = await modalSubmitHandler(new FormData(modalForm));
  if (!keepOpen) {
    closeModal();
    renderAll();
  }
});

// CRUD helpers
window.delItem = (key, id) => { state[key] = state[key].filter(x => x.id !== id); renderAll(); };
window.delTx = id => window.delItem("transactions", id);

function openTxModal(existing = null, defaultType = "Pemasukan") {
  const tx = existing || { date: new Date().toISOString().slice(0, 10), name: "", type: defaultType, category: "Umum", amount: 0, note: "" };
  openModal(existing ? "Edit Transaksi" : "Tambah Transaksi", `
    <label>Tanggal<input name="date" type="date" value="${tx.date}" required /></label>
    <label>Nama Transaksi<input name="name" value="${tx.name}" required /></label>
    <label>Jenis<select name="type">
      ${["Pemasukan","Pengeluaran","Menabung","Pembelian Saham","Pembelian Reksadana","Pembelian Emas","Penjualan Aset","Dividen","Imbal Hasil"]
        .map(t => `<option ${t === tx.type ? "selected" : ""}>${t}</option>`).join("")}
    </select></label>
    <label>Kategori<input name="category" value="${tx.category}" /></label>
    <label>Nominal (IDR)<input name="amount" type="number" min="0" step="1" value="${tx.amount}" required /></label>
    <label>Keterangan<input name="note" value="${tx.note || ""}" /></label>
  `, fd => {
    const item = {
      id: existing ? existing.id : uid("tx"),
      date: fd.get("date"),
      name: fd.get("name"),
      type: fd.get("type"),
      category: fd.get("category") || "Umum",
      amount: Number(fd.get("amount") || 0),
      note: fd.get("note") || ""
    };
    if (existing) state.transactions = state.transactions.map(x => x.id === existing.id ? item : x);
    else state.transactions.unshift(item);
  });
}
window.editTx = id => openTxModal(state.transactions.find(x => x.id === id));

document.getElementById("quickAddTxBtn").addEventListener("click", () => openTxModal());
document.getElementById("addTxPageBtn").addEventListener("click", () => openTxModal());
document.getElementById("openTxIncomeBtn").addEventListener("click", () => openTxModal(null, "Pemasukan"));
document.getElementById("openTxExpenseBtn").addEventListener("click", () => openTxModal(null, "Pengeluaran"));

function openStockModal(existing = null) {
  const s = existing || { code: "", name: "", lots: 0, avgPrice: 0, marketPrice: 0, dividends: 0, note: "" };
  openModal(existing ? "Edit Saham" : "Tambah Saham", `
    <label>Kode Saham<input name="code" value="${s.code}" required /></label>
    <label>Nama / Sektor<input name="name" value="${s.name}" required /></label>
    <label>Jumlah Lot<input name="lots" type="number" min="0" value="${s.lots}" /></label>
    <label>Harga Beli Rata-rata (IDR)<input name="avgPrice" type="number" min="0" value="${s.avgPrice}" /></label>
    <label>Harga Pasar (IDR)<input name="marketPrice" type="number" min="0" value="${s.marketPrice}" /></label>
    <label>Riwayat Dividen (IDR)<input name="dividends" type="number" min="0" value="${s.dividends || 0}" /></label>
    <label>Catatan<input name="note" value="${s.note || ""}" /></label>
  `, fd => {
    const item = {
      id: existing ? existing.id : uid("stk"),
      code: fd.get("code").toUpperCase(), name: fd.get("name"),
      lots: Number(fd.get("lots") || 0), avgPrice: Number(fd.get("avgPrice") || 0),
      marketPrice: Number(fd.get("marketPrice") || 0), dividends: Number(fd.get("dividends") || 0),
      note: fd.get("note") || ""
    };
    if (existing) state.stocks = state.stocks.map(x => x.id === existing.id ? item : x);
    else state.stocks.push(item);
  });
}
window.editStock = id => openStockModal(state.stocks.find(x => x.id === id));
document.getElementById("addStockBtn").addEventListener("click", () => openStockModal());

function openFundModal(existing = null) {
  const f = existing || { name: "", kind: "Reksadana Syariah", cost: 0, units: 0, nav: 0 };
  openModal(existing ? "Edit Reksadana" : "Tambah Reksadana", `
    <label>Nama Produk<input name="name" value="${f.name}" required /></label>
    <label>Jenis<input name="kind" value="${f.kind}" required /></label>
    <label>Total Pembelian (IDR)<input name="cost" type="number" min="0" value="${f.cost}" /></label>
    <label>Unit Penyertaan<input name="units" type="number" min="0" step="0.0001" value="${f.units}" /></label>
    <label>NAB per Unit (IDR)<input name="nav" type="number" min="0" step="0.01" value="${f.nav}" /></label>
  `, fd => {
    const item = {
      id: existing ? existing.id : uid("fnd"),
      name: fd.get("name"), kind: fd.get("kind"),
      cost: Number(fd.get("cost") || 0), units: Number(fd.get("units") || 0), nav: Number(fd.get("nav") || 0)
    };
    if (existing) state.funds = state.funds.map(x => x.id === existing.id ? item : x);
    else state.funds.push(item);
  });
}
window.editFund = id => openFundModal(state.funds.find(x => x.id === id));
document.getElementById("addFundBtn").addEventListener("click", () => openFundModal());

function openGoldModal(existing = null) {
  const g = existing || { provider: "", grams: 0, buyPrice: 0, marketPrice: 0 };
  openModal(existing ? "Edit Emas" : "Tambah Emas", `
    <label>Penyedia<input name="provider" value="${g.provider}" required /></label>
    <label>Berat (gram)<input name="grams" type="number" min="0" step="0.0001" value="${g.grams}" /></label>
    <label>Harga Beli/g (IDR)<input name="buyPrice" type="number" min="0" value="${g.buyPrice}" /></label>
    <label>Harga Pasar/g (IDR)<input name="marketPrice" type="number" min="0" value="${g.marketPrice}" /></label>
  `, fd => {
    const item = {
      id: existing ? existing.id : uid("gld"),
      provider: fd.get("provider"), grams: Number(fd.get("grams") || 0),
      buyPrice: Number(fd.get("buyPrice") || 0), marketPrice: Number(fd.get("marketPrice") || 0)
    };
    if (existing) state.gold = state.gold.map(x => x.id === existing.id ? item : x);
    else state.gold.push(item);
  });
}
window.editGold = id => openGoldModal(state.gold.find(x => x.id === id));
document.getElementById("addGoldBtn").addEventListener("click", () => openGoldModal());

function openAccountModal(existing = null) {
  const a = existing || { name: "", category: "Tabungan", balance: 0, note: "" };
  openModal(existing ? "Edit Rekening" : "Tambah Rekening", `
    <label>Nama Rekening<input name="name" value="${a.name}" required /></label>
    <label>Kategori<select name="category">
      ${["Tabungan","Dana Darurat","Tujuan"].map(c => `<option ${c === a.category ? "selected" : ""}>${c}</option>`).join("")}
    </select></label>
    <label>Saldo (IDR)<input name="balance" type="number" min="0" value="${a.balance}" /></label>
    <label>Catatan<input name="note" value="${a.note || ""}" /></label>
  `, fd => {
    const item = {
      id: existing ? existing.id : uid("acc"),
      name: fd.get("name"), category: fd.get("category"),
      balance: Number(fd.get("balance") || 0), note: fd.get("note") || ""
    };
    if (existing) state.accounts = state.accounts.map(x => x.id === existing.id ? item : x);
    else state.accounts.push(item);
  });
}
window.editAccount = id => openAccountModal(state.accounts.find(x => x.id === id));
document.getElementById("addAccountBtn").addEventListener("click", () => openAccountModal());

// Settings save
document.getElementById("settingsForm").addEventListener("submit", e => {
  e.preventDefault();
  state.config = {
    ...state.config,
    goalAmount: Number(document.getElementById("cfgGoalAmount").value || 0),
    goalYear: Number(document.getElementById("cfgGoalYear").value || 2031),
    expectedReturnPct: Number(document.getElementById("cfgReturnRate").value || 0),
    emergencyGoal: Number(document.getElementById("cfgEmergencyGoal").value || 0),
    monthlyIncome: Number(document.getElementById("cfgIncome").value || 0),
    parentsSupport: Number(document.getElementById("cfgParents").value || 0),
    personalNeeds: Number(document.getElementById("cfgPersonal").value || 0),
    monthlyInvestTotal: Number(document.getElementById("cfgInvest").value || 0),
    stockMonthly: Number(document.getElementById("cfgStockMonthly").value || 0),
    fundMonthly: Number(document.getElementById("cfgFundMonthly").value || 0),
    initialCapitalPlan: Number(document.getElementById("cfgInitialPlan").value || 0),
    initialCapitalStatus: document.getElementById("cfgInitialStatus").value || "Rencana"
  };
  renderAll();
  showSection("overview");
});

// Export / Import / Reset
document.getElementById("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `barakah-wealth-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});
document.getElementById("importInput").addEventListener("change", async e => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    state = { ...structuredClone(DEFAULT_STATE), ...parsed };
    renderAll();
  } catch {
    alert("File JSON tidak valid.");
  }
});
document.getElementById("resetBtn").addEventListener("click", () => {
  if (confirm("Reset semua data ke pengaturan awal BARAKAH WEALTH?")) {
    state = structuredClone(DEFAULT_STATE);
    renderAll();
  }
});

document.getElementById("globalSearch").addEventListener("input", renderAll);
document.getElementById("txTypeFilter").addEventListener("change", renderAll);

// ==================== AUTO-ISI (ALBUM FOTO CEPAT + FALLBACK MANUAL) ====================
function parseQuickTextToAsset(raw) {
  const txt = String(raw || "").trim();
  if (!txt) return null;

  const cleanJson = txt.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  if (cleanJson.startsWith("{")) {
    return JSON.parse(cleanJson);
  }

  const upper = txt.toUpperCase();
  const normalized = txt.replace(/\s+/g, " ");

  // Deteksi transaksi beli saham (contoh: SIDO, 1 lot, harga/avg 340, total)
  const stockMatch = upper.match(/\b(SIDO|MPMX|TAPG|SMSM|[A-Z]{4})\b/);
  const lotMatch = normalized.match(/(\d+)\s*lot/i);
  const priceMatch = normalized.match(/(?:harga|avg|rata[- ]?rata|rp|nab|pasar)\s*[:=]?\s*([0-9][0-9.,]*)/i);
  const totalMatch = normalized.match(/(?:total|bayar|jumlah|nilai)\s*[:=]?\s*(?:rp)?\s*([0-9][0-9.,]*)/i);

  if (stockMatch && (lotMatch || /saham|order|detail transaksi|beli|lot/i.test(normalized))) {
    const code = stockMatch[1];
    const lots = lotMatch ? Number(lotMatch[1]) : 0;
    const price = priceMatch ? parseNumberID(priceMatch[1]) : 0;
    const total = totalMatch ? parseNumberID(totalMatch[1]) : 0;

    if (lots > 0 && (price > 0 || total > 0)) {
      const pricePerShare = price > 0 ? price : Math.round(total / (lots * 100));
      return {
        assetType: "stock",
        docType: "trade_buy",
        code,
        lots,
        pricePerShare,
        marketPrice: pricePerShare
      };
    }
    if (price > 0) {
      return {
        assetType: "stock",
        docType: "orderbook",
        code,
        marketPrice: price
      };
    }
  }

  if (/emas|gold|antam|pegadaian|galeri24|bsi/i.test(normalized)) {
    const gramMatch = normalized.match(/([0-9]+(?:[.,][0-9]+)?)\s*(?:g|gr|gram)\b/i);
    const num = priceMatch ? parseNumberID(priceMatch[1]) : 0;
    return {
      assetType: "gold",
      docType: "snapshot",
      provider: /bsi/i.test(normalized) ? "BSI Gold" : /antam/i.test(normalized) ? "Antam" : "Emas",
      grams: gramMatch ? parseNumberID(gramMatch[1]) : undefined,
      marketPrice: num || undefined
    };
  }

  if (/reksadana|sucor|sukuk|money market|nab|unit/i.test(normalized)) {
    const unitMatch = normalized.match(/([0-9]+(?:[.,][0-9]+)?)\s*(?:unit|up)\b/i);
    const num = priceMatch ? parseNumberID(priceMatch[1]) : 0;
    return {
      assetType: "fund",
      docType: "snapshot",
      name: "Sucorinvest Sharia Money Market Fund",
      units: unitMatch ? parseNumberID(unitMatch[1]) : undefined,
      nav: num || undefined
    };
  }

  if (/darurat|tabungan|saldo|rekening/i.test(normalized)) {
    const num = priceMatch ? parseNumberID(priceMatch[1]) : 0;
    return {
      assetType: "account",
      docType: "snapshot",
      accountName: /darurat/i.test(normalized) ? "Dana Darurat" : "Tabungan Utama",
      category: /darurat/i.test(normalized) ? "Dana Darurat" : "Tabungan",
      balance: num
    };
  }

  return null;
}

function applyParsedAsset(parsed) {
  if (!parsed || typeof parsed !== "object") {
    alert("Data aset tidak valid.");
    return false;
  }

  const assetType = String(parsed.assetType || "").toLowerCase();
  const docType = parsed.docType || "snapshot";
  const date = parsed.date || new Date().toISOString().slice(0, 10);

  if (assetType === "stock") {
    const code = String(parsed.code || "").trim().toUpperCase();
    if (!code) { alert("Kode saham tidak terbaca."); return false; }

    let target = state.stocks.find(s => s.code.toUpperCase() === code);
    const marketPrice = parseNumberID(parsed.marketPrice || 0);

    if (docType === "orderbook") {
      if (!marketPrice) { alert(`Harga pasar ${code} tidak terbaca.`); return false; }
      if (target) {
        target.marketPrice = marketPrice;
        if (parsed.name) target.name = parsed.name;
      } else {
        state.stocks.push({
          id: uid("stk"), code, name: parsed.name || "Saham Syariah",
          lots: 0, avgPrice: 0, marketPrice, dividends: 0, note: "Auto-isi orderbook"
        });
      }
    } else {
      const lotsAdd = Math.max(0, parseNumberID(parsed.lots || 0));
      const buyPrice = Math.max(0, parseNumberID(parsed.pricePerShare || parsed.avgPrice || 0));
      const fee = Math.max(0, parseNumberID(parsed.fee || 0));
      if (!lotsAdd || !buyPrice) { alert("Lot / harga beli saham tidak jelas."); return false; }

      if (!target) {
        target = {
          id: uid("stk"), code, name: parsed.name || "Saham Syariah",
          lots: 0, avgPrice: 0, marketPrice: marketPrice || buyPrice, dividends: 0
        };
        state.stocks.push(target);
      }
      const oldShares = Number(target.lots || 0) * 100;
      const addShares = lotsAdd * 100;
      const totalShares = oldShares + addShares;
      const totalCost = oldShares * Number(target.avgPrice || 0) + addShares * buyPrice + fee;
      target.lots = Number(target.lots || 0) + lotsAdd;
      target.avgPrice = totalShares > 0 ? Math.round(totalCost / totalShares) : buyPrice;
      if (marketPrice) target.marketPrice = marketPrice;

      state.transactions.unshift({
        id: uid("tx"),
        date,
        name: `Beli ${code} (${lotsAdd} lot)`,
        type: "Pembelian Saham",
        category: "Saham Syariah",
        amount: addShares * buyPrice + fee,
        note: "Auto-isi album"
      });
    }
  } else if (assetType === "fund") {
    const name = String(parsed.name || "").trim();
    if (!name) { alert("Nama reksadana tidak terbaca."); return false; }
    let target = state.funds.find(f => f.name.toLowerCase().includes(name.toLowerCase()));
    if (!target) {
      target = { id: uid("fnd"), name, kind: parsed.kind || "Reksadana Syariah", cost: 0, units: 0, nav: 0 };
      state.funds.push(target);
    }
    if (parsed.units != null && parsed.units !== "") target.units = parseNumberID(parsed.units);
    if (parsed.nav != null && parsed.nav !== "") target.nav = parseNumberID(parsed.nav);
    if (parsed.cost != null && parsed.cost !== "") target.cost = parseNumberID(parsed.cost);
  } else if (assetType === "gold") {
    const provider = String(parsed.provider || "BSI Gold").trim();
    let target = state.gold.find(g => g.provider.toLowerCase() === provider.toLowerCase());
    if (!target) {
      target = { id: uid("gld"), provider, grams: 0, buyPrice: 0, marketPrice: 0 };
      state.gold.push(target);
    }
    if (parsed.grams != null && parsed.grams !== "") target.grams = parseNumberID(parsed.grams);
    if (parsed.buyPrice != null && parsed.buyPrice !== "") target.buyPrice = parseNumberID(parsed.buyPrice);
    if (parsed.marketPrice != null && parsed.marketPrice !== "") target.marketPrice = parseNumberID(parsed.marketPrice);
  } else if (assetType === "account") {
    const accName = String(parsed.accountName || parsed.name || "Dana Darurat").trim();
    const category = ["Tabungan", "Dana Darurat", "Tujuan"].includes(parsed.category) ? parsed.category : "Dana Darurat";
    let target = state.accounts.find(a => a.name.toLowerCase() === accName.toLowerCase());
    if (!target) {
      target = { id: uid("acc"), name: accName, category, balance: 0, note: "" };
      state.accounts.push(target);
    }
    if (parsed.balance != null && parsed.balance !== "") target.balance = parseNumberID(parsed.balance);
  } else {
    alert("Jenis aset tidak dikenali.");
    return false;
  }

  saveState();
  return true;
}

function resizeImageForOCR(file, maxWidth = 1280) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxWidth / (img.width || maxWidth));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal menyiapkan gambar OCR."));
      }, "image/jpeg", 0.85);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Gagal memuat gambar dari album."));
    };
    img.src = url;
  });
}

function withTimeout(promise, ms, label = "Proses terlalu lama") {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms);
    promise.then(
      v => { clearTimeout(timer); resolve(v); },
      e => { clearTimeout(timer); reject(e); }
    );
  });
}

function loadTesseractOnce() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-tesseract="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(window.Tesseract));
      existing.addEventListener("error", () => reject(new Error("Gagal memuat OCR.")));
      return;
    }
    const s = document.createElement("script");
    s.dataset.tesseract = "1";
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    s.onload = () => resolve(window.Tesseract);
    s.onerror = () => reject(new Error("Gagal memuat OCR (cek koneksi internet)."));
    document.head.appendChild(s);
  });
}

function openAutoFillModal() {
  const modalBody = `
    <div id="paneAlbumOnly">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
        <button type="button" class="btn-dark sm" id="pickGalleryBtn">Pilih dari Album</button>
        <span id="photoFileName" class="muted" style="font-size:12px;">Belum ada foto dipilih</span>
      </div>
      <input id="albumFileInput" name="photo" type="file" accept="image/png,image/jpeg,image/webp,image/*" style="display:none;" />
      <img id="photoPreview" alt="Preview Album" style="display:none;max-width:100%;max-height:170px;object-fit:contain;margin-top:8px;border-radius:8px;" />
      <p class="muted" id="ocrStatus" style="font-size:12px;margin-top:6px;">
        Pilih foto dari album. Jika OCR lambat/gagal, isi angka cepat di bawah lalu klik Simpan.
      </p>
      <div id="quickFallbackBox" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px;">
        <label style="font-size:11px;">Kode Saham<input name="quickCode" value="SIDO" /></label>
        <label style="font-size:11px;">Lot<input name="quickLots" type="number" min="0" value="1" /></label>
        <label style="font-size:11px;">Harga/lbr<input name="quickPrice" type="number" min="0" placeholder="340" /></label>
      </div>
    </div>
  `;

  openModal("Album Aset", modalBody, async fd => {
    const photo = fd.get("photo");
    const statusEl = document.getElementById("ocrStatus");
    const quickCode = String(fd.get("quickCode") || "").trim().toUpperCase();
    const quickLots = Number(fd.get("quickLots") || 0);
    const quickPrice = Number(fd.get("quickPrice") || 0);

    try {
      if (photo && typeof photo === "object" && photo.size > 0) {
        if (statusEl) statusEl.textContent = "Mengompres & membaca foto (maks 20 detik)...";
        const resized = await resizeImageForOCR(photo, 1200);
        const Tesseract = await withTimeout(loadTesseractOnce(), 12000, "Timeout memuat OCR.");
        const result = await withTimeout(
          Tesseract.recognize(resized, "eng"),
          20000,
          "OCR HP terlalu lama. Pakai isian Kode/Lot/Harga di bawah lalu klik Simpan."
        );
        const ocrText = (result?.data?.text || "").trim();
        const parsed = parseQuickTextToAsset(ocrText);

        if (parsed && parsed.assetType) {
          const ok = applyParsedAsset(parsed);
          return !ok;
        }

        if (quickCode && quickLots > 0 && quickPrice > 0) {
          const ok = applyParsedAsset({
            assetType: "stock",
            docType: "trade_buy",
            code: quickCode,
            lots: quickLots,
            pricePerShare: quickPrice,
            marketPrice: quickPrice
          });
          return !ok;
        }

        if (statusEl) statusEl.textContent = "OCR belum menangkap angka jelas. Isi Kode, Lot, dan Harga/lbr lalu klik Simpan.";
        return true;
      }

      if (quickCode && quickLots > 0 && quickPrice > 0) {
        const ok = applyParsedAsset({
          assetType: "stock",
          docType: "trade_buy",
          code: quickCode,
          lots: quickLots,
          pricePerShare: quickPrice,
          marketPrice: quickPrice
        });
        return !ok;
      }

      alert("Pilih foto dari album atau isi Kode, Lot, dan Harga/lbr.");
      return true;
    } catch (err) {
      if (statusEl) statusEl.textContent = (err?.message || err) + " — Anda bisa langsung klik Simpan setelah mengisi Kode/Lot/Harga.";
      return true;
    }
  }, { submitLabel: "Proses & Simpan" });

  const pickBtn = document.getElementById("pickGalleryBtn");
  const photoInput = document.getElementById("albumFileInput");
  const fileNameEl = document.getElementById("photoFileName");
  const preview = document.getElementById("photoPreview");
  const statusEl = document.getElementById("ocrStatus");

  const openAlbumPicker = () => {
    if (!photoInput) return;
    photoInput.value = "";
    photoInput.click();
  };

  pickBtn?.addEventListener("click", openAlbumPicker);

  photoInput?.addEventListener("change", () => {
    const file = photoInput.files?.[0];
    if (!file) return;
    if (fileNameEl) fileNameEl.textContent = file.name;
    if (preview) {
      preview.src = URL.createObjectURL(file);
      preview.style.display = "block";
    }
    if (statusEl) statusEl.textContent = "Foto siap. Klik 'Proses & Simpan'.";
  });

  setTimeout(openAlbumPicker, 80);
}

document.getElementById("quickAddTxBtn")?.insertAdjacentHTML(
  "beforebegin",
  `<button class="btn-outline sm" id="autoFillBtn" type="button">⚡ Auto-Isi</button>`
);
document.getElementById("autoFillBtn")?.addEventListener("click", openAutoFillModal);

renderAll();
