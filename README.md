# ⚡ ProductivityPulse — Chrome Extension

**Track time spent on websites. Get powerful productivity analytics. Take back your focus.**

---

## 📦 Installation (Chrome / Edge / Brave)

1. **Download & Unzip** — Extract `ProductivityPulse.zip` to a permanent folder on your computer (don't delete it after installing).

2. **Open Extensions Page**
   - Chrome: go to `chrome://extensions`
   - Edge: go to `edge://extensions`
   - Brave: go to `brave://extensions`

3. **Enable Developer Mode** — Toggle the switch in the top-right corner.

4. **Load the Extension**
   - Click **"Load unpacked"**
   - Select the extracted `ProductivityPulse` folder
   - The extension icon (⚡) will appear in your toolbar

5. **Pin It** — Click the puzzle piece icon in Chrome's toolbar, find ProductivityPulse, and click the pin icon.

---

## 🚀 Features

### 🕐 Automatic Time Tracking
- Tracks time on every website in real-time
- Pauses automatically when you switch windows or go idle
- Saves data every 30 seconds so nothing is lost

### 📊 Productivity Classification
Sites are automatically classified as:
| Category | Examples |
|----------|---------|
| ✅ **Productive** | GitHub, VS Code, Figma, Coursera, Notion, Stack Overflow |
| ⚠️ **Unproductive** | YouTube, Instagram, TikTok, Netflix, Reddit |
| ➖ **Neutral** | Everything else |

### 📈 Dashboard Analytics
- **Today's Overview** — KPI cards, bar charts, donut charts
- **Weekly Report** — Day-by-day breakdown with trend lines
- **All Sites** — Full searchable history of every site visited
- **Manage Categories** — Add custom rules to override defaults

### 🔔 Weekly Notifications
- Receive a summary every Sunday morning with your weekly productivity score

### 🔥 Streak Tracking
- Tracks your consecutive active days to motivate consistency

---

## 🖥️ Usage

### Popup (click toolbar icon)
- See your **current site** and its productivity category
- View **today's stats** at a glance (total, productive, unproductive time)
- Visual **productivity score bar**
- Top 5 sites of the day
- Quick links to the full dashboard

### Full Dashboard
Open via the popup or `chrome-extension://[id]/dashboard/dashboard.html`

**Overview Tab:**
- Switch between Today / This Week / All Time
- Interactive charts powered by Chart.js
- Full site breakdown table

**Weekly Report Tab:**
- 7-day bar grid showing productive vs unproductive time each day
- Line chart showing weekly trends

**All Sites Tab:**
- Searchable table of every tracked website
- Total time, category, and last visit date

**Manage Categories Tab:**
- Add custom rules: classify any site as productive/unproductive/neutral
- Override the built-in defaults for any hostname

---

## ⚙️ Configuration

### Custom Site Rules
1. Open the dashboard → **Manage Categories**
2. Enter a hostname (e.g. `notion.so`)
3. Select a category
4. Click **Add Rule**

Custom rules take priority over built-in classifications.

### Reset Data
- In the Overview tab, click **🗑 Reset Data** to clear all history
- ⚠️ This action cannot be undone

---

## 🔒 Privacy

- **All data is stored locally** on your device using `chrome.storage.local`
- No data is ever sent to any server
- No accounts, no sign-up required
- The extension only reads the URL of the active tab to identify the hostname

---

## 🗂️ File Structure

```
ProductivityPulse/
├── manifest.json          # Extension configuration
├── background.js          # Service worker (tracking engine)
├── popup.html             # Toolbar popup UI
├── popup.js               # Popup logic
├── icons/                 # Extension icons (16, 32, 48, 128px)
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── dashboard/
    ├── dashboard.html     # Full analytics dashboard
    └── dashboard.js       # Dashboard logic & charts
```

---

## 🐛 Troubleshooting

**Extension not tracking?**
- Make sure it's enabled in `chrome://extensions`
- Reload the extension after any changes
- Check that Developer Mode is on

**Dashboard shows no data?**
- Browse a few websites first — data appears after ~30 seconds
- Click the Refresh button in the popup

**Charts not loading?**
- Make sure you have internet access (Chart.js loads from CDN)
- Or host the extension locally with Chart.js bundled

---

## 📋 Permissions Explained

| Permission | Why |
|------------|-----|
| `tabs` | To detect which website is active |
| `storage` | To save your time tracking data locally |
| `alarms` | To auto-save data every 30s and send weekly reports |
| `notifications` | For weekly productivity report notifications |
| `activeTab` | To read the current tab's URL |

---

Built with ❤️ for the CodTech Internship — Task 4
