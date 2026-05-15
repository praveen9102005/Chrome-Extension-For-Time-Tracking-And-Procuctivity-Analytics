// ProductivityPulse - Dashboard Script

// ─── Utilities ────────────────────────────────────────────────────────────────
function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '0m';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
  return `${mins}m`;
}

function formatTimeShort(seconds) {
  if (!seconds || seconds <= 0) return '0m';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function getDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
}

const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function getFavicon(hostname) {
  const map = {
    'github.com':'🐙','stackoverflow.com':'📚','youtube.com':'▶️',
    'twitter.com':'🐦','x.com':'✖️','facebook.com':'👥',
    'instagram.com':'📸','reddit.com':'🤖','netflix.com':'🎬',
    'google.com':'🔍','medium.com':'📝','notion.so':'📓',
    'figma.com':'🎨','linkedin.com':'💼','tiktok.com':'🎵',
    'discord.com':'💬','twitch.tv':'🎮','amazon.com':'📦',
    'leetcode.com':'💻','coursera.org':'🎓','udemy.com':'🎓',
    'trello.com':'📋','asana.com':'✅','slack.com':'💬',
    'spotify.com':'🎵','gmail.com':'📧','outlook.com':'📧',
    'wikipedia.org':'📖','news.ycombinator.com':'🔥',
  };
  for (const [site, icon] of Object.entries(map)) {
    if (hostname?.includes(site)) return icon;
  }
  return hostname?.charAt(0)?.toUpperCase() || '🌐';
}

function classifySite(hostname, siteList, customRules) {
  if (customRules?.[hostname]) return customRules[hostname];
  return siteList?.[hostname]?.category || 'neutral';
}

function showToast(msg, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'toast';
  const colors = { success: '#00e676', error: '#ff3d57', info: '#6c63ff' };
  toast.innerHTML = `<span style="color:${colors[type] || colors.info}">●</span> ${msg}`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ─── State ────────────────────────────────────────────────────────────────────
let currentTab = 'today';
let allData = {};
let chartBarInstance = null;
let chartDonutInstance = null;
let chartWeekInstance = null;

// ─── Chart.js Defaults ────────────────────────────────────────────────────────
Chart.defaults.color = '#5a5a7a';
Chart.defaults.borderColor = '#252538';
Chart.defaults.font.family = "'Space Mono', monospace";
Chart.defaults.font.size = 10;

// ─── Load All Data ────────────────────────────────────────────────────────────
async function loadAllData() {
  const result = await chrome.storage.local.get(['dailyData', 'weeklyData', 'totalData', 'siteList', 'customRules', 'streak']);
  allData = result;
  allData.dailyData = allData.dailyData || {};
  allData.weeklyData = allData.weeklyData || {};
  allData.totalData = allData.totalData || {};
  allData.siteList = allData.siteList || {};
  allData.customRules = allData.customRules || {};
  return allData;
}

// ─── Compute Stats for a given dataset ───────────────────────────────────────
function computeStats(siteSeconds) {
  let total = 0, prod = 0, unprod = 0, neutral = 0;
  for (const [host, secs] of Object.entries(siteSeconds)) {
    total += secs;
    const cat = classifySite(host, allData.siteList, allData.customRules);
    if (cat === 'productive') prod += secs;
    else if (cat === 'unproductive') unprod += secs;
    else neutral += secs;
  }
  const activeTime = prod + unprod;
  const score = activeTime > 0 ? Math.round((prod / activeTime) * 100) : null;
  return { total, prod, unprod, neutral, score };
}

// ─── Get data for current tab ─────────────────────────────────────────────────
function getTabData() {
  if (currentTab === 'today') {
    return allData.dailyData[getTodayKey()] || {};
  }
  if (currentTab === 'week') {
    const merged = {};
    const days = getLast7Days();
    for (const d of days) {
      const key = getDateKey(d);
      const dayData = allData.dailyData[key] || {};
      for (const [host, secs] of Object.entries(dayData)) {
        merged[host] = (merged[host] || 0) + secs;
      }
    }
    return merged;
  }
  // all time
  return allData.totalData || {};
}

// ─── Render Overview ──────────────────────────────────────────────────────────
function renderOverview() {
  const data = getTabData();
  const stats = computeStats(data);

  // KPIs
  document.getElementById('kpiTotal').textContent = formatTime(stats.total);
  document.getElementById('kpiProd').textContent = formatTime(stats.prod);
  document.getElementById('kpiUnprod').textContent = formatTime(stats.unprod);
  const scoreEl = document.getElementById('kpiScore');
  if (stats.score !== null) {
    scoreEl.textContent = `${stats.score}%`;
    scoreEl.style.color = stats.score >= 70 ? 'var(--green)' : stats.score >= 40 ? 'var(--yellow)' : 'var(--red)';
  } else {
    scoreEl.textContent = '–%';
  }

  // Sidebar
  const todayStats = computeStats(allData.dailyData[getTodayKey()] || {});
  document.getElementById('sidebarToday').textContent = formatTime(todayStats.total);
  document.getElementById('sidebarProd').textContent = formatTime(todayStats.prod);
  document.getElementById('sidebarScore').textContent = todayStats.score !== null ? `${todayStats.score}%` : '–';

  // Streak
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getDateKey(d);
    const dayData = allData.dailyData[key] || {};
    const dayTotal = Object.values(dayData).reduce((a, b) => a + b, 0);
    if (dayTotal > 60) streak++;
    else if (i > 0) break;
  }
  document.getElementById('streakNum').textContent = streak;

  // Bar Chart
  const sorted = Object.entries(data).sort(([,a],[,b]) => b - a).slice(0, 8);
  const labels = sorted.map(([h]) => h.length > 14 ? h.slice(0,14)+'…' : h);
  const prodVals = sorted.map(([h, s]) => classifySite(h, allData.siteList, allData.customRules) === 'productive' ? +(s/3600).toFixed(2) : 0);
  const unprodVals = sorted.map(([h, s]) => classifySite(h, allData.siteList, allData.customRules) === 'unproductive' ? +(s/3600).toFixed(2) : 0);
  const neutralVals = sorted.map(([h, s]) => classifySite(h, allData.siteList, allData.customRules) === 'neutral' ? +(s/3600).toFixed(2) : 0);

  if (chartBarInstance) chartBarInstance.destroy();
  const barCtx = document.getElementById('barChart').getContext('2d');
  chartBarInstance = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Productive', data: prodVals, backgroundColor: 'rgba(0,230,118,0.7)', borderRadius: 4 },
        { label: 'Unproductive', data: unprodVals, backgroundColor: 'rgba(255,61,87,0.7)', borderRadius: 4 },
        { label: 'Neutral', data: neutralVals, backgroundColor: 'rgba(255,215,64,0.5)', borderRadius: 4 },
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: true, position: 'top', labels: { boxWidth: 10, padding: 14 } } },
      scales: {
        x: { stacked: true, grid: { color: '#252538' } },
        y: { stacked: true, grid: { color: '#252538' }, ticks: { callback: v => `${v}h` } }
      }
    }
  });

  // Donut Chart
  if (chartDonutInstance) chartDonutInstance.destroy();
  const donutCtx = document.getElementById('donutChart').getContext('2d');
  chartDonutInstance = new Chart(donutCtx, {
    type: 'doughnut',
    data: {
      labels: ['Productive', 'Unproductive', 'Neutral'],
      datasets: [{
        data: [+(stats.prod/3600).toFixed(2), +(stats.unprod/3600).toFixed(2), +(stats.neutral/3600).toFixed(2)],
        backgroundColor: ['rgba(0,230,118,0.8)', 'rgba(255,61,87,0.8)', 'rgba(255,215,64,0.7)'],
        borderWidth: 2,
        borderColor: '#0f0f1a',
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 10, padding: 14 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}h` } }
      }
    }
  });

  // Top sites list
  const topSorted = Object.entries(data).sort(([,a],[,b]) => b - a).slice(0, 6);
  const maxTime = topSorted[0]?.[1] || 1;
  const topEl = document.getElementById('topSitesList');
  if (topSorted.length === 0) {
    topEl.innerHTML = `<div class="empty"><span class="empty-icon">📭</span>No data yet. Start browsing!</div>`;
  } else {
    topEl.innerHTML = topSorted.map(([host, secs], i) => {
      const cat = classifySite(host, allData.siteList, allData.customRules);
      const barColors = { productive: 'var(--green)', unproductive: 'var(--red)', neutral: 'var(--yellow)' };
      const pct = Math.round((secs / maxTime) * 100);
      return `
        <div class="site-row-mini">
          <div class="mini-rank">${i+1}</div>
          <div class="mini-icon">${getFavicon(host)}</div>
          <div class="mini-info">
            <div class="mini-name">${host}</div>
            <div class="mini-bar-wrap">
              <div class="mini-bar" style="width:${pct}%;background:${barColors[cat]}"></div>
            </div>
          </div>
          <div class="mini-time">${formatTime(secs)}</div>
        </div>
      `;
    }).join('');
  }

  // Site table
  const tableSorted = Object.entries(data).sort(([,a],[,b]) => b - a);
  const tableEl = document.getElementById('siteTable');
  if (tableSorted.length === 0) {
    tableEl.innerHTML = `<tr><td colspan="3" style="text-align:center;color:var(--muted);padding:24px">No data yet</td></tr>`;
  } else {
    tableEl.innerHTML = tableSorted.map(([host, secs]) => {
      const cat = classifySite(host, allData.siteList, allData.customRules);
      return `
        <tr>
          <td><div style="display:flex;align-items:center;gap:8px">
            <span>${getFavicon(host)}</span>
            <span style="font-size:12px">${host}</span>
          </div></td>
          <td style="font-family:var(--mono);font-size:12px">${formatTime(secs)}</td>
          <td><span class="badge ${cat}">${cat}</span></td>
        </tr>
      `;
    }).join('');
  }
}

// ─── Render Weekly ────────────────────────────────────────────────────────────
function renderWeekly() {
  const days = getLast7Days();
  const todayKey = getTodayKey();

  let wkTotal = 0, wkProd = 0, wkUnprod = 0;
  const dayStats = days.map(d => {
    const key = getDateKey(d);
    const dayData = allData.dailyData[key] || {};
    const stats = computeStats(dayData);
    wkTotal += stats.total;
    wkProd += stats.prod;
    wkUnprod += stats.unprod;
    return { date: d, key, ...stats };
  });

  document.getElementById('wkTotal').textContent = formatTime(wkTotal);
  document.getElementById('wkProd').textContent = formatTime(wkProd);
  document.getElementById('wkUnprod').textContent = formatTime(wkUnprod);
  const activeWk = wkProd + wkUnprod;
  const wkScore = activeWk > 0 ? Math.round((wkProd / activeWk) * 100) : null;
  const wkScoreEl = document.getElementById('wkScore');
  wkScoreEl.textContent = wkScore !== null ? `${wkScore}%` : '–%';
  if (wkScore !== null) wkScoreEl.style.color = wkScore >= 70 ? 'var(--green)' : wkScore >= 40 ? 'var(--yellow)' : 'var(--red)';

  // Daily bars
  const maxDay = Math.max(...dayStats.map(d => d.total), 1);
  const gridEl = document.getElementById('weeklyGrid');
  gridEl.innerHTML = dayStats.map(d => {
    const isToday = d.key === todayKey;
    const prodH = Math.round((d.prod / maxDay) * 80);
    const unprodH = Math.round((d.unprod / maxDay) * 80);
    return `
      <div class="day-col ${isToday ? 'today' : ''}">
        <div class="day-label">${DAY_NAMES[d.date.getDay()]}</div>
        <div class="day-bar-wrap">
          <div class="day-bar-prod" style="height:${Math.max(prodH,d.prod>0?2:0)}px"></div>
          <div class="day-bar-unprod" style="height:${Math.max(unprodH,d.unprod>0?2:0)}px"></div>
        </div>
        <div class="day-value">${formatTimeShort(d.total)}</div>
      </div>
    `;
  }).join('');

  // Week line chart
  if (chartWeekInstance) chartWeekInstance.destroy();
  const wkCtx = document.getElementById('weekChart').getContext('2d');
  chartWeekInstance = new Chart(wkCtx, {
    type: 'line',
    data: {
      labels: dayStats.map(d => `${DAY_NAMES[d.date.getDay()]} ${d.date.getDate()}`),
      datasets: [
        {
          label: 'Productive',
          data: dayStats.map(d => +(d.prod / 3600).toFixed(2)),
          borderColor: '#00e676',
          backgroundColor: 'rgba(0,230,118,0.08)',
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#00e676',
          pointRadius: 4,
        },
        {
          label: 'Unproductive',
          data: dayStats.map(d => +(d.unprod / 3600).toFixed(2)),
          borderColor: '#ff3d57',
          backgroundColor: 'rgba(255,61,87,0.06)',
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#ff3d57',
          pointRadius: 4,
        },
        {
          label: 'Neutral',
          data: dayStats.map(d => +(d.neutral / 3600).toFixed(2)),
          borderColor: '#ffd740',
          backgroundColor: 'rgba(255,215,64,0.04)',
          tension: 0.4,
          fill: true,
          pointBackgroundColor: '#ffd740',
          pointRadius: 4,
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'top', labels: { boxWidth: 10, padding: 16 } } },
      scales: {
        x: { grid: { color: '#252538' } },
        y: { grid: { color: '#252538' }, ticks: { callback: v => `${v}h` } }
      }
    }
  });
}

// ─── Render All Sites ─────────────────────────────────────────────────────────
function renderAllSites(filter = '') {
  const sorted = Object.entries(allData.totalData)
    .sort(([,a],[,b]) => b - a)
    .filter(([host]) => !filter || host.includes(filter.toLowerCase()));

  const tbody = document.getElementById('allSitesTable');
  if (sorted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:24px">No data found</td></tr>`;
    return;
  }
  tbody.innerHTML = sorted.map(([host, secs], i) => {
    const cat = classifySite(host, allData.siteList, allData.customRules);
    const meta = allData.siteList[host];
    const lastVisited = meta?.lastVisited ? new Date(meta.lastVisited).toLocaleDateString() : '–';
    return `
      <tr>
        <td style="color:var(--muted);font-family:var(--mono);font-size:11px">${i+1}</td>
        <td><div style="display:flex;align-items:center;gap:8px">
          <span>${getFavicon(host)}</span>
          <span style="font-size:12px">${host}</span>
        </div></td>
        <td style="font-family:var(--mono);font-size:12px">${formatTime(secs)}</td>
        <td><span class="badge ${cat}">${cat}</span></td>
        <td style="font-size:11px;color:var(--muted)">${lastVisited}</td>
      </tr>
    `;
  }).join('');
}

// ─── Render Manage ────────────────────────────────────────────────────────────
function renderManage() {
  const tbody = document.getElementById('customRulesTable');
  const rules = allData.customRules || {};
  const entries = Object.entries(rules);

  if (entries.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;color:var(--muted);padding:24px">No custom rules yet. Add one above!</td></tr>`;
    return;
  }

  tbody.innerHTML = entries.map(([host, cat]) => `
    <tr>
      <td style="font-size:12px">${getFavicon(host)} ${host}</td>
      <td><span class="badge ${cat}">${cat}</span></td>
      <td>
        <button onclick="removeRule('${host}')" style="
          padding:4px 10px; border-radius:4px; border:1px solid rgba(255,61,87,0.3);
          background:rgba(255,61,87,0.1); color:var(--red); font-size:11px;
          cursor:pointer; font-family:var(--font);
        ">Remove</button>
      </td>
    </tr>
  `).join('');
}

window.removeRule = async function(host) {
  const result = await chrome.storage.local.get('customRules');
  const rules = result.customRules || {};
  delete rules[host];
  await chrome.storage.local.set({ customRules: rules });
  allData.customRules = rules;
  renderManage();
  showToast(`Rule for ${host} removed`, 'info');
};

// ─── View Routing ─────────────────────────────────────────────────────────────
let currentView = 'overview';

function showView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(`view-${view}`).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`[data-view="${view}"]`).classList.add('active');
  currentView = view;

  if (view === 'overview') renderOverview();
  if (view === 'weekly') renderWeekly();
  if (view === 'sites') renderAllSites();
  if (view === 'manage') renderManage();
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => showView(item.dataset.view));
});

// ─── Tab Buttons ──────────────────────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentTab = btn.dataset.tab;
    renderOverview();
  });
});

// ─── Site Search ──────────────────────────────────────────────────────────────
document.getElementById('siteSearch')?.addEventListener('input', e => {
  renderAllSites(e.target.value);
});

// ─── Add Custom Rule ──────────────────────────────────────────────────────────
document.getElementById('manageAddBtn')?.addEventListener('click', async () => {
  let host = document.getElementById('manageHostInput').value.trim().toLowerCase();
  const cat = document.getElementById('manageCatSelect').value;
  if (!host) { showToast('Please enter a hostname', 'error'); return; }
  host = host.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];

  const result = await chrome.storage.local.get('customRules');
  const rules = result.customRules || {};
  rules[host] = cat;
  await chrome.storage.local.set({ customRules: rules });
  allData.customRules = rules;
  document.getElementById('manageHostInput').value = '';
  renderManage();
  showToast(`${host} classified as ${cat}`, 'success');
});

// ─── Reset Data ───────────────────────────────────────────────────────────────
document.getElementById('resetBtn')?.addEventListener('click', async () => {
  if (!confirm('Reset ALL tracking data? This cannot be undone.')) return;
  await chrome.storage.local.clear();
  allData = { dailyData: {}, weeklyData: {}, totalData: {}, siteList: {}, customRules: {} };
  renderOverview();
  showToast('All data cleared', 'info');
});

// ─── Date Display ─────────────────────────────────────────────────────────────
function setDate() {
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('pageDate').textContent = now.toLocaleDateString('en-US', opts);
}

// ─── Init ─────────────────────────────────────────────────────────────────────
async function init() {
  setDate();
  await loadAllData();

  // Check URL params
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view') || 'overview';
  showView(view);
}

init();

// ─── Auto Refresh every 30s ───────────────────────────────────────────────────
setInterval(async () => {
  await loadAllData();
  if (currentView === 'overview') renderOverview();
  if (currentView === 'weekly') renderWeekly();
  if (currentView === 'sites') renderAllSites();
}, 30000);
