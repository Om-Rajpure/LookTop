import os

os.makedirs("design-previews/screens", exist_ok=True)
os.makedirs("design-previews/renders", exist_ok=True)

# Shared CSS and Header/Footer components
SHARED_HEAD = """
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LookTop Design Preview</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,500;0,600;0,700;0,800;1,700;1,800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg-dark: #0A0A0A;
      --surface-dark: #141414;
      --surface-elevated: #1F1F1F;
      --border-dark: #27272A;
      --border-subtle: #1C1C1E;
      --orange-primary: #FF7202;
      --orange-hover: #E66500;
      --orange-glow: rgba(255, 114, 2, 0.25);
      --orange-tint: rgba(255, 114, 2, 0.12);
      --cream-surface: #F5EBE1;
      --text-primary: #FFFFFF;
      --text-secondary: #A1A1AA;
      --text-muted: #71717A;
      --text-dark: #09090B;
      --success-green: #10B981;
      --amber-rating: #F59E0B;
      --font-display: 'Plus Jakarta Sans', -apple-system, sans-serif;
      --font-body: 'Inter', -apple-system, sans-serif;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: #000000;
      color: var(--text-primary);
      font-family: var(--font-body);
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }
    /* Mobile Shell */
    .mobile-screen {
      width: 390px;
      margin: 0 auto;
      background: var(--bg-dark);
      min-height: 844px;
      position: relative;
      border: 1px solid var(--border-dark);
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 40px rgba(255, 114, 2, 0.08);
    }
    /* Desktop Shell */
    .desktop-screen {
      width: 1440px;
      margin: 0 auto;
      background: var(--bg-dark);
      min-height: 900px;
      position: relative;
    }
    /* Header styles */
    .mobile-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      background: var(--bg-dark);
      border-bottom: 1px solid var(--border-subtle);
      position: sticky;
      top: 0;
      z-index: 50;
    }
    .brand-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .wolf-logo {
      height: 28px;
      width: auto;
    }
    .wordmark-logo {
      height: 20px;
      width: auto;
    }
    .header-icons {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .icon-badge-wrap {
      position: relative;
      cursor: pointer;
    }
    .badge {
      position: absolute;
      top: -5px;
      right: -8px;
      background: var(--orange-primary);
      color: #FFFFFF;
      font-size: 10px;
      font-weight: 700;
      height: 16px;
      min-width: 16px;
      border-radius: 9999px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 4px;
    }
    /* Buttons */
    .btn-orange {
      background: var(--orange-primary);
      color: #FFFFFF;
      font-family: var(--font-display);
      font-weight: 700;
      border-radius: 9999px;
      padding: 12px 24px;
      border: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      font-size: 14px;
      transition: all 0.2s ease;
      box-shadow: 0 4px 14px var(--orange-glow);
    }
    .btn-orange:hover {
      background: var(--orange-hover);
      transform: translateY(-1px);
    }
    .btn-outline {
      background: transparent;
      color: #FFFFFF;
      border: 1px solid var(--border-dark);
      border-radius: 9999px;
      padding: 12px 20px;
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    /* Bottom Navigation */
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 390px;
      background: rgba(10, 10, 10, 0.95);
      backdrop-filter: blur(16px);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-around;
      padding: 10px 0 14px;
      z-index: 50;
    }
    .nav-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      color: var(--text-secondary);
      font-size: 11px;
      font-weight: 500;
      text-decoration: none;
      position: relative;
    }
    .nav-item.active {
      color: var(--orange-primary);
      font-weight: 700;
    }
    .nav-indicator {
      width: 20px;
      height: 3px;
      background: var(--orange-primary);
      border-radius: 9999px;
      margin-top: 2px;
    }
  </style>
</head>
"""

print("Writing standalone HTML preview screens...")
