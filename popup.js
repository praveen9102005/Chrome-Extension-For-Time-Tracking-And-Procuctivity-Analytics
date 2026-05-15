// ProductivityPulse - Popup Script

function formatTime(seconds) {
  if (!seconds || seconds < 0) return '0m';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hrs > 0) return remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`;
  return `${mins}m`;
}

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function classifySite(hostname, siteList) {
  return siteList?.[hostname]?.category || 'neutral';
}

function getFavicon(hostname) {
  const map = {
    'github.com': '🐙', 'stackoverflow.com': '📚', 'youtube.com': '▶️',
    'twitter.com': '🐦', 'x.com': '✖️', 'facebook.com': '👥',
    'instagram.com': '📸', 'reddit.com': '🤖', 'netflix.com': '🎬',
    'google.com': '🔍', 'medium.com': '📝', 'notion.so': '📓',
    'figma.com': '🎨', 'linkedin.com': '💼', 'tiktok.com': '🎵',
    'discord.com': '💬', 'twitch.tv': '🎮', 'amazon.com': '📦',
  };
  for (const [site, icon] of Object.entries(map)) {
    if (hostname?.includes(site)) return icon;
  }
  return hostname?.charAt(0)?.toUpperCase() || '🌐';
}

async function loadData() {
  try {
    // Get current site
    const response = await chrome.runtime.sendMessage({ type: 'GET_CURRENT_SITE' });
    const hostname = response?.hostname;
    const category = response?.category || 'neutral';

    // Update current site indicator
    const siteDot = document.getElementById('siteDot');
    const siteName = document.getElementById('siteName');
    const siteCategory = document.getElementById('siteCategory');

    if (hostname) {
      siteName.textContent = hostname;
      siteDot.className = `site-dot ${category}`;
      siteCategory.textContent = category.toUpperCase();
      siteCategory.className = `site-category ${category}`;
    } else {
      siteName.textContent = 'No active site';
      siteCategory.textContent = 'idle';
    }

    // Load storage data
    const data = await chrome.storage.local.get(['dailyData', 'siteList']);
    const todayKey = getTodayKey();
    const todayData = data.dailyData?.[todayKey] || {};
    const siteList = data.siteList || {};

    // Calculate totals
    let totalSeconds = 0, prodSeconds = 0, unprodSeconds = 0;
    for (const [host, secs] of Object.entries(todayData)) {
      totalSeconds += secs;
      const cat = classifySite(host, siteList);
      if (cat === 'productive') prodSeconds += secs;
      else if (cat === 'unproductive') unprodSeconds += secs;
    }

    // Update stats
    document.getElementById('totalTime').textContent = formatTime(totalSeconds);
    document.getElementById('prodTime').textContent = formatTime(prodSeconds);
    document.getElementById('unprodTime').textContent = formatTime(unprodSeconds);

    // Productivity score
    const activeTime = prodSeconds + unprodSeconds;
    const score = activeTime > 0 ? Math.round((prodSeconds / activeTime) * 100) : null;
    const scoreEl = document.getElementById('prodScore');
    if (score !== null) {
      scoreEl.textContent = `${score}%`;
      scoreEl.style.color = score >= 70 ? 'var(--green)' : score >= 40 ? 'var(--yellow)' : 'var(--red)';
    } else {
      scoreEl.textContent = '–';
    }

    // Progress bar
    if (totalSeconds > 0) {
      const prodPct = (prodSeconds / totalSeconds) * 100;
      const unprodPct = (unprodSeconds / totalSeconds) * 100;
      document.getElementById('prodBar').style.width = `${prodPct}%`;
      document.getElementById('unprodBar').style.width = `${unprodPct}%`;
    }

    // Top sites
    const sorted = Object.entries(todayData)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    const topSitesEl = document.getElementById('topSites');
    if (sorted.length === 0) {
      topSitesEl.innerHTML = `<div class="empty-state">No data yet today.<br>Start browsing to track time!</div>`;
    } else {
      topSitesEl.innerHTML = sorted.map(([host, secs], i) => {
        const cat = classifySite(host, siteList);
        const favicon = getFavicon(host);
        return `
          <div class="site-row">
            <span class="site-rank">${i + 1}</span>
            <div class="site-favicon">${favicon}</div>
            <span class="site-row-name">${host}</span>
            <span class="site-row-time">${formatTime(secs)}</span>
            <div class="site-row-badge ${cat}"></div>
          </div>
        `;
      }).join('');
    }

  } catch (err) {
    console.error('Popup error:', err);
  }
}

// ── Actions ──────────────────────────────────────────────────────────────────
document.getElementById('dashboardBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/dashboard.html') });
  window.close();
});

document.getElementById('refreshBtn').addEventListener('click', loadData);

document.getElementById('todayBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/dashboard.html') + '?view=today' });
  window.close();
});

// Init
loadData();
