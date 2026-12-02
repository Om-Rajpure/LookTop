import os

html_index = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>LOOKTOP — Visual Design System & Interactive Screen Previews</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,600;0,700;0,800;1,700;1,800&display=swap" rel="stylesheet">
<style>
:root {
  --bg-dark: #070707;
  --panel-bg: #111113;
  --surface-card: #18181b;
  --border-color: #27272a;
  --orange-primary: #FF7202;
  --orange-hover: #E66500;
  --text-main: #FFFFFF;
  --text-muted: #a1a1aa;
  --font-display: 'Plus Jakarta Sans', sans-serif;
  --font-body: 'Inter', sans-serif;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background: var(--bg-dark);
  color: var(--text-main);
  font-family: var(--font-body);
  display: flex;
  height: 100vh;
  overflow: hidden;
}

/* Sidebar */
.sidebar {
  width: 340px;
  background: var(--panel-bg);
  border-right: 1px solid var(--border-color);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  z-index: 10;
}
.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  gap: 12px;
}
.brand-wolf { height: 32px; width: auto; }
.brand-wordmark { height: 22px; width: auto; }

.sidebar-content {
  flex: 1;
  overflow-y: auto;
  padding: 16px 12px;
}
.sidebar-content::-webkit-scrollbar { width: 4px; }
.sidebar-content::-webkit-scrollbar-thumb { background: #333; border-radius: 4px; }

.menu-group-title {
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 800;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 1.5px;
  margin: 16px 12px 8px;
}
.screen-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-radius: 10px;
  color: #d4d4d8;
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.15s ease;
  margin-bottom: 3px;
}
.screen-item:hover {
  background: #222226;
  color: #fff;
}
.screen-item.active {
  background: rgba(255,114,2,0.12);
  color: var(--orange-primary);
  font-weight: 700;
  border-left: 3px solid var(--orange-primary);
}
.tag-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  background: #27272a;
  color: #a1a1aa;
}
.screen-item.active .tag-badge {
  background: var(--orange-primary);
  color: #fff;
}

/* Main Preview Stage */
.stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #000;
  position: relative;
  overflow: hidden;
}
.stage-topbar {
  height: 56px;
  background: var(--panel-bg);
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}
.active-screen-info {
  display: flex;
  align-items: center;
  gap: 12px;
}
.screen-title-text {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 700;
  color: #fff;
}
.view-btn {
  background: var(--surface-card);
  border: 1px solid var(--border-color);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 8px;
  cursor: pointer;
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 6px;
}
.view-btn:hover {
  border-color: var(--orange-primary);
  color: var(--orange-primary);
}

.iframe-container {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at center, #151515 0%, #050505 100%);
  overflow: auto;
  padding: 24px;
}
iframe {
  border: none;
  background: transparent;
  transition: all 0.25s ease;
}
iframe.mobile {
  width: 440px;
  height: 920px;
}
iframe.desktop {
  width: 100%;
  height: 100%;
  border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.8);
}
</style>
</head>
<body>

<aside class="sidebar">
  <div class="sidebar-header">
    <img class="brand-wolf" src="assets/looktop-wolf-transparent.png" alt="Wolf">
    <img class="brand-wordmark" src="assets/looktop-text-transparent.png" alt="LOOKTOP">
  </div>

  <div class="sidebar-content">
    <div class="menu-group-title">Mobile Storefront (390px)</div>
    <div class="screen-item active" onclick="loadScreen('screens/preview-01-mobile-home-viewport.html', '01. Mobile Home — First Viewport', 'mobile', this)">
      <span>01. Home: Viewport</span>
      <span class="tag-badge">Hero</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-02-mobile-home-scrolling.html', '02. Mobile Home — Scrolling Sections', 'mobile', this)">
      <span>02. Home: Scrolling</span>
      <span class="tag-badge">Sections</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-04-mobile-category-listing.html', '04. Mobile Category Listing (PLP)', 'mobile', this)">
      <span>04. Category Listing</span>
      <span class="tag-badge">PLP</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-05-mobile-product-detail.html', '05. Mobile Product Detail (PDP)', 'mobile', this)">
      <span>05. Product Detail</span>
      <span class="tag-badge">PDP</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-06-mobile-cart.html', '06. Mobile Cart', 'mobile', this)">
      <span>06. Cart</span>
      <span class="tag-badge">Bag</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-07-mobile-checkout-address.html', '07. Mobile Checkout: Address', 'mobile', this)">
      <span>07. Checkout: Address</span>
      <span class="tag-badge">Step 1</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-08-mobile-checkout-payment.html', '08. Mobile Checkout: Payment', 'mobile', this)">
      <span>08. Checkout: Payment</span>
      <span class="tag-badge">Step 2</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-09-order-confirmation.html', '09. Order Confirmation', 'mobile', this)">
      <span>09. Order Success</span>
      <span class="tag-badge">Success</span>
    </div>

    <div class="menu-group-title">Desktop Storefront (1440px)</div>
    <div class="screen-item" onclick="loadScreen('screens/preview-03-desktop-home.html', '03. Desktop Homepage', 'desktop', this)">
      <span>03. Desktop Home</span>
      <span class="tag-badge">1440px</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-10-desktop-category-listing.html', '10. Desktop Category Listing (PLP)', 'desktop', this)">
      <span>10. Desktop Category</span>
      <span class="tag-badge">Sidebar</span>
    </div>
    <div class="screen-item" onclick="loadScreen('screens/preview-11-desktop-product-detail.html', '11. Desktop Product Detail (PDP)', 'desktop', this)">
      <span>11. Desktop Product</span>
      <span class="tag-badge">Gallery</span>
    </div>
  </div>
</aside>

<main class="stage">
  <div class="stage-topbar">
    <div class="active-screen-info">
      <span class="screen-title-text" id="screenTitle">01. Mobile Home — First Viewport</span>
    </div>
    <a href="screens/preview-01-mobile-home-viewport.html" target="_blank" class="view-btn" id="openExternal">
      <span>Open in New Tab</span> ↗
    </a>
  </div>
  <div class="iframe-container">
    <iframe id="previewFrame" class="mobile" src="screens/preview-01-mobile-home-viewport.html"></iframe>
  </div>
</main>

<script>
function loadScreen(url, title, mode, el) {
  const iframe = document.getElementById('previewFrame');
  iframe.src = url;
  iframe.className = mode;
  document.getElementById('screenTitle').innerText = title;
  document.getElementById('openExternal').href = url;
  
  document.querySelectorAll('.screen-item').forEach(item => item.classList.remove('active'));
  el.classList.add('active');
}
</script>
</body>
</html>
"""

with open("design-previews/index.html", "w", encoding="utf-8") as f:
    f.write(html_index)

print("design-previews/index.html successfully written!")
