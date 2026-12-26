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
    return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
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

  // Donut composition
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

  // Projection 2026..goalYear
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

  // Cashflow bars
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

  // Tables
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

  // Sync settings form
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
document.getElementById("lightBtn").addEventListener("click", () => {
  document.body.classList.remove("dark");
  lightBtn.classList.add("active"); darkBtn.classList.remove("active");
});
document.getElementById("darkBtn").addEventListener("click", () => {
  document.body.classList.add("dark");
  darkBtn.classList.add("active"); lightBtn.classList.remove("active");
});

// Modal helper
const backdrop = document.getElementById("modalBackdrop");
const modalForm = document.getElementById("modalForm");
let modalSubmitHandler = null;
function openModal(title, fieldsHtml, onSubmit) {
  document.getElementById("modalTitle").textContent = title;
  modalForm.innerHTML = fieldsHtml + `<button class="btn-dark" type="submit">Simpan</button>`;
  modalSubmitHandler = onSubmit;
  backdrop.hidden = false;
}
document.getElementById("closeModalBtn").addEventListener("click", () => { backdrop.hidden = true; });
backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.hidden = true; });
modalForm.addEventListener("submit", e => {
  e.preventDefault();
  if (modalSubmitHandler) modalSubmitHandler(new FormData(modalForm));
  backdrop.hidden = true;
  renderAll();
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
function parseQuickTextToAsset(raw) {
  const txt = raw.trim();
  if (!txt) return null;

  // 1. Jika berupa JSON dari AI, langsung pakai
  if (txt.startsWith("{")) {
    return JSON.parse(txt);
  }

  // 2. Parser cepat teks biasa, contoh: "SIDO harga 340" atau "BSI Gold 0.5g harga 1500000"
  const upper = txt.toUpperCase();
  const priceMatch = txt.match(/(?:harga|pasar|rp)?\s*([0-9][0-9.,]*)/i);
  const num = priceMatch ? Number(priceMatch[1].replace(/\./g, "").replace(",", ".")) : 0;

  if (/\b(SIDO|MPMX|TAPG|SMSM|[A-Z]{4})\b/.test(upper) && /saham|lot|order|harga|pasar/i.test(txt)) {
    const code = upper.match(/\b[A-Z]{4}\b/)[0];
    const lotMatch = txt.match(/(\d+)\s*lot/i);
    return lotMatch
      ? { assetType: "stock", docType: "trade_buy", code, lots: Number(lotMatch[1]), pricePerShare: num }
      : { assetType: "stock", docType: "orderbook", code, marketPrice: num };
  }

  if (/emas|gold|antam|pegadaian|galeri24/i.test(txt)) {
    const gramMatch = txt.match(/([0-9]+(?:[.,][0-9]+)?)\s*g/i);
    return {
      assetType: "gold",
      docType: "snapshot",
      provider: /bsi/i.test(txt) ? "BSI Gold" : /antam/i.test(txt) ? "Antam" : "Emas",
      grams: gramMatch ? Number(gramMatch[1].replace(",", ".")) : undefined,
      marketPrice: num || undefined
    };
  }

  if (/reksadana|sucor|sukuk|money market|nab/i.test(txt)) {
    return { assetType: "fund", docType: "snapshot", name: txt.split(/\s+nab|\s+harga/i)[0], nav: num || undefined };
  }

  if (/darurat|tabungan|saldo|rekening/i.test(txt)) {
    return {
      assetType: "account",
      docType: "snapshot",
      accountName: /darurat/i.test(txt) ? "Dana Darurat" : "Tabungan Utama",
      category: /darurat/i.test(txt) ? "Dana Darurat" : "Tabungan",
      balance: num
    };
  }
  return null;
}

function openAutoFillModal() {
  openModal("Auto-Isi Aset (JSON / Teks AI)", `
    <label>Tempel JSON atau Teks Hasil Bacaan AI
      <textarea name="payload" rows="6" required placeholder='{"assetType":"stock","docType":"orderbook","code":"SIDO","marketPrice":340}'></textarea>
    </label>
  `, fd => {
    try {
      const parsed = parseQuickTextToAsset(String(fd.get("payload") || ""));
      if (!parsed) return alert("Format belum dikenali.");
      applyParsedAsset(parsed);
    } catch (e) {
      alert("JSON tidak valid: " + e.message);
    }
  });
}

document.getElementById("quickAddTxBtn")?.insertAdjacentHTML(
  "beforebegin",
  `<button class="btn-outline sm" id="autoFillBtn" type="button">⚡ Auto-Isi</button>`
);
document.getElementById("autoFillBtn")?.addEventListener("click", openAutoFillModal);


document.getElementById("globalSearch").addEventListener("input", renderAll);
document.getElementById("txTypeFilter").addEventListener("change", renderAll);

renderAll();
