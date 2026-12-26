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

// ==================== LOGIN AWAL (EMAIL & SANDI LOKAL) ====================
const AUTH_KEY = "barakah_wealth_auth_v1";

function loadAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return { email: "faisallsudirjo@gmail.com", passwordHash: "f034186305ec604c6bba86b4fd695d4b5250471843d2099e231fb3680d013f1b", loggedIn: false };
    const parsed = JSON.parse(raw);
    return {
      email: String(parsed.email || ""),
      passwordHash: String(parsed.passwordHash || ""),
      loggedIn: Boolean(parsed.loggedIn)
    };
  } catch {
    return { email: "", passwordHash: "", loggedIn: false };
  }
}

function saveAuth(auth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}

async function hashPassword(password) {
  const text = String(password || "");
  if (window.crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  let h = 0;
  for (let i = 0; i < text.length; i++) h = ((h << 5) - h + text.charCodeAt(i)) | 0;
  return String(h);
}

function ensureAuthGate() {
  let overlay = document.getElementById("authGateOverlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "authGateOverlay";
    overlay.style.cssText = [
      "position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;",
      "padding:16px;background:rgba(10,18,14,0.88);backdrop-filter:blur(6px);"
    ].join("");
    document.body.appendChild(overlay);
  }

  const auth = loadAuth();
  const isRegister = !auth.email || !auth.passwordHash;

  overlay.innerHTML = `
    <form id="authGateForm" style="width:100%;max-width:380px;background:var(--surface,#121c17);color:var(--text,#f1f5f2);border:1px solid rgba(255,255,255,0.12);border-radius:16px;padding:22px;display:flex;flex-direction:column;gap:12px;box-shadow:0 20px 50px rgba(0,0,0,0.45);">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;font-size:18px;">${isRegister ? "Buat Akun Awal" : "Masuk Barakah Wealth"}</h3>
        <span style="font-size:11px;opacity:0.7;">Lokal</span>
      </div>
      <p style="margin:0;font-size:12px;opacity:0.8;line-height:1.45;">
        ${isRegister
          ? "Daftarkan email dan sandi Anda di perangkat ini untuk membuka aplikasi."
          : "Masukkan email dan sandi yang sudah terdaftar untuk membuka dashboard."}
      </p>
      <label style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
        Email
        <input name="email" type="email" required value="${auth.email}" placeholder="nama@email.com" style="padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:rgba(0,0,0,0.25);color:inherit;" />
      </label>
      <label style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
        Sandi
        <input name="password" type="password" required minlength="4" placeholder="Minimal 4 karakter" style="padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:rgba(0,0,0,0.25);color:inherit;" />
      </label>
      <div id="authGateError" style="display:none;font-size:12px;color:#ff8a8a;"></div>
      <button type="submit" class="btn-dark" style="width:100%;padding:11px 14px;border-radius:10px;cursor:pointer;">
        ${isRegister ? "Simpan & Masuk" : "Masuk"}
      </button>
      ${!isRegister ? `<button type="button" id="resetAuthBtn" style="background:none;border:none;color:inherit;opacity:0.65;font-size:11px;cursor:pointer;text-decoration:underline;">Ganti email / reset sandi lokal</button>` : ""}
    </form>
  `;

  overlay.style.display = "flex";
  document.body.style.overflow = "hidden";

  const form = document.getElementById("authGateForm");
  const errEl = document.getElementById("authGateError");

  form?.addEventListener("submit", async e => {
    e.preventDefault();
    const fd = new FormData(form);
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const password = String(fd.get("password") || "");
    const passHash = await hashPassword(password);
    const current = loadAuth();

    if (!current.email || !current.passwordHash) {
      saveAuth({ email, passwordHash: passHash, loggedIn: true });
      overlay.style.display = "none";
      document.body.style.overflow = "";
      return;
    }

    if (email === current.email && passHash === current.passwordHash) {
      saveAuth({ ...current, loggedIn: true });
      overlay.style.display = "none";
      document.body.style.overflow = "";
    } else if (errEl) {
      errEl.textContent = "Email atau sandi tidak sesuai.";
      errEl.style.display = "block";
    }
  });

  document.getElementById("resetAuthBtn")?.addEventListener("click", () => {
    if (confirm("Hapus email dan sandi lokal yang tersimpan?")) {
      localStorage.removeItem(AUTH_KEY);
      ensureAuthGate();
    }
  });
}

function addLogoutButton() {
  const quickBtn = document.getElementById("quickAddTxBtn");
  if (!quickBtn || document.getElementById("logoutAuthBtn")) return;
  quickBtn.insertAdjacentHTML(
    "beforebegin",
    `<button class="btn-outline sm" id="logoutAuthBtn" type="button">Keluar</button>`
  );
  document.getElementById("logoutAuthBtn")?.addEventListener("click", () => {
    const current = loadAuth();
    saveAuth({ ...current, loggedIn: false });
    ensureAuthGate();
  });
}

document.getElementById("quickAddTxBtn")?.insertAdjacentHTML(
  "beforebegin",
  `<button class="btn-outline sm" id="autoFillBtn" type="button">⚡ Auto-Isi</button>`
);
addLogoutButton();
renderAll();
if (!loadAuth().loggedIn) ensureAuthGate();
