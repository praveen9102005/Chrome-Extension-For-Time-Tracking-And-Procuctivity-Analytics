// ProductivityPulse - Background Service Worker
// Tracks time spent on each website and classifies productivity

// ─── Website Classification ───────────────────────────────────────────────────
const PRODUCTIVE_SITES = [
  'github.com', 'gitlab.com', 'stackoverflow.com', 'leetcode.com',
  'codepen.io', 'replit.com', 'codesandbox.io', 'jsfiddle.net',
  'docs.google.com', 'notion.so', 'trello.com', 'asana.com',
  'linear.app', 'jira.atlassian.com', 'confluence.atlassian.com',
  'figma.com', 'sketch.com', 'adobe.com', 'canva.com',
  'coursera.org', 'udemy.com', 'edx.org', 'khanacademy.org',
  'medium.com', 'dev.to', 'hashnode.com', 'freecodecamp.org',
  'w3schools.com', 'mdn.io', 'developer.mozilla.org',
  'npmjs.com', 'pypi.org', 'docker.com', 'kubernetes.io',
  'aws.amazon.com', 'console.cloud.google.com', 'azure.microsoft.com',
  'kaggle.com', 'arxiv.org', 'researchgate.net', 'scholar.google.com',
  'overleaf.com', 'deeplearning.ai', 'fast.ai', 'huggingface.co',
  'vercel.com', 'netlify.com', 'heroku.com', 'railway.app',
  'postman.com', 'insomnia.rest', 'swagger.io', 'graphql.org',
  'google.com', 'bing.com', 'duckduckgo.com'
];

const UNPRODUCTIVE_SITES = [
  'facebook.com', 'instagram.com', 'twitter.com', 'x.com',
  'tiktok.com', 'snapchat.com', 'pinterest.com', 'reddit.com',
  'youtube.com', 'netflix.com', 'hulu.com', 'disneyplus.com',
  'twitch.tv', 'primevideo.com', 'hbomax.com', 'peacocktv.com',
  'buzzfeed.com', 'dailymail.co.uk', 'tmz.com', '9gag.com',
  'imgur.com', 'tumblr.com', 'discord.com', 'whatsapp.com',
  'telegram.org', 'ebay.com', 'amazon.com', 'etsy.com',
  'aliexpress.com', 'wish.com', 'shein.com', 'zara.com',
  'espn.com', 'nfl.com', 'nba.com', 'sports.yahoo.com',
  'chess.com', 'lichess.org', 'poki.com', 'miniclip.com'
];

// ─── State ────────────────────────────────────────────────────────────────────
let activeTabId = null;
let activeHostname = null;
let sessionStartTime = null;
let isWindowFocused = true;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function extractHostname(url) {
  try {
    if (!url || url.startsWith('chrome://') || url.startsWith('chrome-extension://') ||
        url.startsWith('about:') || url.startsWith('edge://') || url.startsWith('moz-extension://')) {
      return null;
    }
    const hostname = new URL(url).hostname.replace('www.', '');
    return hostname;
  } catch {
    return null;
  }
}

function classifySite(hostname) {
  if (!hostname) return 'neutral';
  const lowerHost = hostname.toLowerCase();
  if (PRODUCTIVE_SITES.some(site => lowerHost.includes(site) || site.includes(lowerHost))) {
    return 'productive';
  }
  if (UNPRODUCTIVE_SITES.some(site => lowerHost.includes(site) || site.includes(lowerHost))) {
    return 'unproductive';
  }
  return 'neutral';
}

function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getWeekKey() {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekNum = Math.ceil(((now - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

// ─── Data Storage ─────────────────────────────────────────────────────────────
async function saveTimeData(hostname, seconds) {
  if (!hostname || seconds <= 0) return;

  const todayKey = getTodayKey();
  const weekKey = getWeekKey();
  const category = classifySite(hostname);

  try {
    const result = await chrome.storage.local.get(['dailyData', 'weeklyData', 'totalData', 'siteList']);
    
    let dailyData = result.dailyData || {};
    let weeklyData = result.weeklyData || {};
    let totalData = result.totalData || {};
    let siteList = result.siteList || {};

    // Daily
    if (!dailyData[todayKey]) dailyData[todayKey] = {};
    if (!dailyData[todayKey][hostname]) dailyData[todayKey][hostname] = 0;
    dailyData[todayKey][hostname] += seconds;

    // Weekly
    if (!weeklyData[weekKey]) weeklyData[weekKey] = {};
    if (!weeklyData[weekKey][hostname]) weeklyData[weekKey][hostname] = 0;
    weeklyData[weekKey][hostname] += seconds;

    // Total
    if (!totalData[hostname]) totalData[hostname] = 0;
    totalData[hostname] += seconds;

    // Site metadata
    siteList[hostname] = {
      category,
      lastVisited: new Date().toISOString(),
      totalSeconds: (siteList[hostname]?.totalSeconds || 0) + seconds
    };

    await chrome.storage.local.set({ dailyData, weeklyData, totalData, siteList });
  } catch (error) {
    console.error('Error saving time data:', error);
  }
}

// ─── Session Management ───────────────────────────────────────────────────────
function startSession(hostname) {
  if (hostname) {
    activeHostname = hostname;
    sessionStartTime = Date.now();
  }
}

async function endSession() {
  if (activeHostname && sessionStartTime) {
    const elapsed = Math.floor((Date.now() - sessionStartTime) / 1000);
    if (elapsed > 1) {
      await saveTimeData(activeHostname, elapsed);
    }
  }
  activeHostname = null;
  sessionStartTime = null;
}

// ─── Tab Event Listeners ──────────────────────────────────────────────────────
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  await endSession();
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    const hostname = extractHostname(tab.url);
    activeTabId = activeInfo.tabId;
    if (hostname && isWindowFocused) {
      startSession(hostname);
    }
  } catch {}
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (tabId === activeTabId && changeInfo.url) {
    await endSession();
    const hostname = extractHostname(changeInfo.url);
    if (hostname && isWindowFocused) {
      startSession(hostname);
    }
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (tabId === activeTabId) {
    await endSession();
    activeTabId = null;
  }
});

// ─── Window Focus ─────────────────────────────────────────────────────────────
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    isWindowFocused = false;
    await endSession();
  } else {
    isWindowFocused = true;
    try {
      const [tab] = await chrome.tabs.query({ active: true, windowId });
      if (tab) {
        const hostname = extractHostname(tab.url);
        activeTabId = tab.id;
        if (hostname) startSession(hostname);
      }
    } catch {}
  }
});

// ─── Periodic Save (every 30s) ────────────────────────────────────────────────
chrome.alarms.create('periodicSave', { periodInMinutes: 0.5 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'periodicSave') {
    if (activeHostname && sessionStartTime) {
      const elapsed = Math.floor((Date.now() - sessionStartTime) / 1000);
      if (elapsed > 1) {
        await saveTimeData(activeHostname, elapsed);
        sessionStartTime = Date.now(); // reset to avoid double counting
      }
    }
  }
  if (alarm.name === 'weeklyReport') {
    await sendWeeklyReport();
  }
});

// ─── Weekly Report Notification ───────────────────────────────────────────────
chrome.alarms.create('weeklyReport', {
  when: getNextSundayMidnight(),
  periodInMinutes: 10080 // 1 week
});

function getNextSundayMidnight() {
  const now = new Date();
  const day = now.getDay();
  const daysUntilSunday = (7 - day) % 7 || 7;
  const nextSunday = new Date(now);
  nextSunday.setDate(now.getDate() + daysUntilSunday);
  nextSunday.setHours(9, 0, 0, 0);
  return nextSunday.getTime();
}

async function sendWeeklyReport() {
  try {
    const weekKey = getWeekKey();
    const result = await chrome.storage.local.get(['weeklyData', 'siteList']);
    const weeklyData = result.weeklyData?.[weekKey] || {};
    const siteList = result.siteList || {};

    let productive = 0, unproductive = 0;
    for (const [hostname, seconds] of Object.entries(weeklyData)) {
      const cat = siteList[hostname]?.category || classifySite(hostname);
      if (cat === 'productive') productive += seconds;
      else if (cat === 'unproductive') unproductive += seconds;
    }

    const prodHours = (productive / 3600).toFixed(1);
    const unprodHours = (unproductive / 3600).toFixed(1);

    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: '📊 Weekly Productivity Report',
      message: `Productive: ${prodHours}h | Unproductive: ${unprodHours}h. Open dashboard for full report!`,
      priority: 2
    });
  } catch (error) {
    console.error('Error sending weekly report:', error);
  }
}

// ─── Message Handler ──────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_CURRENT_SITE') {
    sendResponse({ hostname: activeHostname, category: classifySite(activeHostname) });
  }
  if (message.type === 'CLASSIFY_SITE') {
    sendResponse({ category: classifySite(message.hostname) });
  }
  if (message.type === 'RESET_DATA') {
    chrome.storage.local.clear(() => sendResponse({ success: true }));
    return true;
  }
  return true;
});

// ─── Initialize ───────────────────────────────────────────────────────────────
async function initialize() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      const hostname = extractHostname(tab.url);
      activeTabId = tab.id;
      if (hostname) startSession(hostname);
    }
  } catch {}
}

initialize();
console.log('ProductivityPulse background worker started ✅');
