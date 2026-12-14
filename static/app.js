let marketData = [];
let activeDays = 7;
let activeChartCoin = 'bitcoin';
let chartInstance = null;

async function init() {
  await loadMarketData();
  populateCoinSelects();
  initChart();
  loadPortfolio();
  loadAlerts();
  setInterval(loadMarketData, 30000);
}

function switchTab(tabName) {
  const sections = ['markets', 'analytics', 'portfolio', 'alerts'];
  sections.forEach(s => {
    const el = document.getElementById(`section-${s}`);
    const btn = document.getElementById(`tab-btn-${s}`);
    if (s === tabName) {
      el.classList.remove('hidden');
      btn.classList.add('active-tab');
      btn.classList.remove('text-slate-400');
      btn.classList.add('text-slate-950');
    } else {
      el.classList.add('hidden');
      btn.classList.remove('active-tab');
      btn.classList.remove('text-slate-950');
      btn.classList.add('text-slate-400');
    }
  });

  if (tabName === 'analytics') {
    updateChart();
  }
}

async function loadMarketData() {
  try {
    const res = await fetch('/api/markets');
    marketData = await res.json();
    renderMarketTable(marketData);
    populateCoinSelects();
  } catch (err) {
    console.error('Failed to load markets:', err);
  }
}

function renderMarketTable(data) {
  const tbody = document.getElementById('market-tbody');
  tbody.innerHTML = '';

  data.forEach((coin, idx) => {
    const change = coin.price_change_percentage_24h || 0;
    const isPos = change >= 0;
    const tr = document.createElement('tr');
    tr.className = 'transition-colors';

    tr.innerHTML = `
      <td class="py-3.5 px-4 font-sans">
        <div class="flex items-center space-x-3">
          <span class="text-xs text-slate-500 w-4 font-mono">${idx + 1}</span>
          <div>
            <span class="font-bold text-white">${coin.name}</span>
            <span class="text-xs font-mono uppercase text-slate-400 ml-1.5">${coin.symbol}</span>
          </div>
        </div>
      </td>
      <td class="py-3.5 px-4 text-right font-bold text-white">$${coin.current_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
      <td class="py-3.5 px-4 text-right font-semibold ${isPos ? 'text-emerald-400' : 'text-rose-400'}">
        ${isPos ? '+' : ''}${change.toFixed(2)}%
      </td>
      <td class="py-3.5 px-4 text-right text-slate-300">$${(coin.total_volume || 0).toLocaleString()}</td>
      <td class="py-3.5 px-4 text-right text-slate-300">$${(coin.market_cap || 0).toLocaleString()}</td>
      <td class="py-3.5 px-4 text-center font-sans">
        <button onclick="viewCoinChart('${coin.id}')" class="px-2.5 py-1 text-xs font-semibold rounded bg-slate-800 hover:bg-emerald-500 hover:text-slate-900 transition text-slate-300">
          Inspect
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function filterCoins() {
  const q = document.getElementById('search-input').value.toLowerCase();
  const filtered = marketData.filter(c => 
    c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q)
  );
  renderMarketTable(filtered);
}

function populateCoinSelects() {
  const selects = [
    document.getElementById('chart-coin-selector'),
    document.getElementById('holding-coin-select'),
    document.getElementById('alert-coin-select')
  ];

  selects.forEach(sel => {
    if (!sel || sel.children.length > 0) return;
    marketData.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.name} (${c.symbol.toUpperCase()})`;
      opt.setAttribute('data-symbol', c.symbol);
      sel.appendChild(opt);
    });
  });
}

function viewCoinChart(coinId) {
  activeChartCoin = coinId;
  const sel = document.getElementById('chart-coin-selector');
  if (sel) sel.value = coinId;
  switchTab('analytics');
}

function changeDays(days) {
  activeDays = days;
  document.querySelectorAll('.time-btn').forEach(btn => {
    if (parseInt(btn.getAttribute('data-days')) === days) {
      btn.classList.add('active-time');
    } else {
      btn.classList.remove('active-time');
    }
  });
  updateChart();
}

async function initChart() {
  const ctx = document.getElementById('priceChart').getContext('2d');
  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [{
        label: 'Price (USD)',
        data: [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        borderWidth: 2,
        tension: 0.2,
        pointRadius: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(51, 65, 85, 0.3)' } },
        y: { grid: { color: 'rgba(51, 65, 85, 0.3)' } }
      }
    }
  });
}

async function updateChart() {
  const coin = document.getElementById('chart-coin-selector').value || activeChartCoin;
  document.getElementById('chart-subtitle').textContent = `Showing ${coin.toUpperCase()} history over the last ${activeDays} day(s)`;
  
  try {
    const res = await fetch(`/api/history/${coin}?days=${activeDays}`);
    const data = await res.json();
    const prices = data.prices || [];
    
    const labels = prices.map(p => new Date(p[0]).toLocaleDateString(undefined, { hour: '2-digit', minute: '2-digit' }));
    const values = prices.map(p => p[1]);

    if (chartInstance) {
      chartInstance.data.labels = labels;
      chartInstance.data.datasets[0].data = values;
      chartInstance.update();
    }
  } catch (err) {
    console.error('Failed chart render:', err);
  }
}

async function loadPortfolio() {
  try {
    const res = await fetch('/api/portfolio');
    const data = await res.json();

    document.getElementById('port-total-value').textContent = `$${data.total_value.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    document.getElementById('port-total-invested').textContent = `$${data.total_invested.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
    
    const pnlEl = document.getElementById('port-total-pnl');
    const isPos = data.total_pnl >= 0;
    pnlEl.textContent = `${isPos ? '+' : ''}$${data.total_pnl.toLocaleString(undefined, { minimumFractionDigits: 2 })} (${data.total_pnl_pct.toFixed(2)}%)`;
    pnlEl.className = `text-2xl font-bold mt-1 ${isPos ? 'text-emerald-400' : 'text-rose-400'}`;

    const tbody = document.getElementById('portfolio-tbody');
    tbody.innerHTML = '';
    if (data.holdings.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="py-6 text-center text-slate-500 font-sans">No portfolio assets added yet.</td></tr>';
      return;
    }

    data.holdings.forEach(h => {
      const pos = h.pnl >= 0;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="py-3.5 px-4 font-sans font-bold text-white">${h.symbol}</td>
        <td class="py-3.5 px-4 text-right">${h.amount}</td>
        <td class="py-3.5 px-4 text-right">$${h.buy_price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
        <td class="py-3.5 px-4 text-right font-bold text-white">$${h.current_value.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
        <td class="py-3.5 px-4 text-right ${pos ? 'text-emerald-400' : 'text-rose-400'}">
          ${pos ? '+' : ''}$${h.pnl.toLocaleString(undefined, { minimumFractionDigits: 2 })} (${h.pnl_pct.toFixed(2)}%)
        </td>
        <td class="py-3.5 px-4 text-center font-sans">
          <button onclick="deleteHolding(${h.id})" class="text-xs text-rose-400 hover:text-rose-300 font-semibold">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error('Failed to load portfolio:', err);
  }
}

async function submitHolding(e) {
  e.preventDefault();
  const sel = document.getElementById('holding-coin-select');
  const coin_id = sel.value;
  const symbol = sel.options[sel.selectedIndex].getAttribute('data-symbol') || coin_id.slice(0, 3);
  const amount = parseFloat(document.getElementById('holding-amount').value);
  const buy_price = parseFloat(document.getElementById('holding-price').value);

  await fetch('/api/portfolio', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ coin_id, symbol, amount, buy_price })
  });

  document.getElementById('add-holding-form').reset();
  loadPortfolio();
}

async function deleteHolding(id) {
  await fetch(`/api/portfolio/${id}`, { method: 'DELETE' });
  loadPortfolio();
}

async function loadAlerts() {
  try {
    const res = await fetch('/api/alerts');
    const alerts = await res.json();
    const grid = document.getElementById('alerts-grid');
    grid.innerHTML = '';

    if (alerts.length === 0) {
      grid.innerHTML = '<p class="col-span-full text-slate-500 text-sm">No active price alerts set.</p>';
      return;
    }

    alerts.forEach(a => {
      const card = document.createElement('div');
      card.className = `p-4 rounded-xl border ${a.triggered ? 'border-amber-500/60 bg-amber-500/10' : 'border-slate-800 bg-slate-900/50'} flex flex-col justify-between`;
      card.innerHTML = `
        <div>
          <div class="flex justify-between items-start">
            <span class="font-bold text-white text-base">${a.symbol}</span>
            <span class="text-xs font-semibold px-2 py-0.5 rounded ${a.triggered ? 'bg-amber-500 text-slate-950 font-bold animate-pulse' : 'bg-slate-800 text-slate-300'}">
              ${a.triggered ? 'TRIGGERED' : 'MONITORING'}
            </span>
          </div>
          <p class="text-xs text-slate-400 mt-2 font-mono">
            Condition: <b>${a.condition}</b> $${a.target_price.toLocaleString()}
          </p>
          <p class="text-xs text-slate-400 font-mono mt-0.5">
            Live Price: $${(a.current_price || 0).toLocaleString()}
          </p>
        </div>
        <button onclick="deleteAlert(${a.id})" class="mt-4 text-left text-xs font-semibold text-rose-400 hover:text-rose-300">
          Remove Alert
        </button>
      `;
      grid.appendChild(card);
    });
  } catch (err) {
    console.error('Failed to load alerts:', err);
  }
}

async function submitAlert(e) {
  e.preventDefault();
  const sel = document.getElementById('alert-coin-select');
  const coin_id = sel.value;
  const symbol = sel.options[sel.selectedIndex].getAttribute('data-symbol') || coin_id.slice(0, 3);
  const condition = document.getElementById('alert-condition').value;
  const target_price = parseFloat(document.getElementById('alert-price').value);

  await fetch('/api/alerts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ coin_id, symbol, condition, target_price })
  });

  document.getElementById('add-alert-form').reset();
  loadAlerts();
}

async function deleteAlert(id) {
  await fetch(`/api/alerts/${id}`, { method: 'DELETE' });
  loadAlerts();
}

document.addEventListener('DOMContentLoaded', init);
