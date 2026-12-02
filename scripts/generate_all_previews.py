import os

def write_html(filename, content):
    p = os.path.join("design-previews/screens", filename)
    with open(p, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"Generated {filename}")

def generate_all():
    os.makedirs("design-previews/screens", exist_ok=True)
    os.makedirs("design-previews/renders", exist_ok=True)

    # 1. Mobile Home Viewport
    html_01 = """<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=390, initial-scale=1">
<title>LookTop — Mobile Home Viewport</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,600;0,700;0,800;1,700&display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #000; display: flex; justify-content: center; padding: 20px 0; font-family: 'Inter', sans-serif; }
.mobile-frame { width: 390px; background: #0a0a0a; border-radius: 44px; border: 4px solid #2b2b2e; overflow: hidden; position: relative; box-shadow: 0 25px 60px rgba(0,0,0,0.9); }
.status-bar { height: 44px; display: flex; justify-content: space-between; align-items: center; padding: 0 24px; color: #fff; font-size: 13px; font-weight: 600; }
.header { display: flex; align-items: center; justify-content: space-between; padding: 10px 18px; border-bottom: 1px solid #1a1a1a; }
.header .left { display: flex; align-items: center; gap: 12px; }
.brand { display: flex; align-items: center; gap: 8px; }
.brand img.wolf { height: 26px; }
.brand img.wordmark { height: 18px; }
.header-actions { display: flex; align-items: center; gap: 16px; color: #fff; }
.badge { position: relative; }
.badge-count { position: absolute; top: -6px; right: -8px; background: #FF7202; color: #fff; font-size: 9px; font-weight: bold; border-radius: 99px; height: 15px; min-width: 15px; display: flex; align-items: center; justify-content: center; padding: 0 3px; }

/* Hero Card */
.hero-card { margin: 14px 16px; background: #121212; border-radius: 24px; overflow: hidden; position: relative; border: 1px solid #222; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
.hero-img { width: 100%; height: 260px; object-fit: cover; display: block; }
.hero-content { position: absolute; top: 0; left: 0; width: 100%; height: 100%; padding: 20px; display: flex; flex-direction: column; justify-content: center; background: linear-gradient(90deg, rgba(10,10,10,0.9) 0%, rgba(10,10,10,0.7) 45%, rgba(10,10,10,0.1) 100%); }
.hero-tag { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13px; font-weight: 700; color: #fff; letter-spacing: 1.5px; text-transform: uppercase; }
.hero-title { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 26px; font-weight: 800; color: #FF7202; text-transform: uppercase; margin-top: 2px; }
.hero-sub { color: #d4d4d8; font-size: 12px; margin-top: 8px; max-width: 160px; line-height: 1.4; }
.hero-btn { margin-top: 14px; align-self: flex-start; background: #FF7202; color: #fff; font-size: 12px; font-weight: 700; font-family: 'Plus Jakarta Sans', sans-serif; padding: 9px 18px; border-radius: 99px; text-decoration: none; display: flex; align-items: center; gap: 6px; box-shadow: 0 4px 14px rgba(255,114,2,0.4); }
.carousel-dots { display: flex; justify-content: center; gap: 6px; margin: 10px 0 14px; }
.dot { width: 6px; height: 6px; border-radius: 99px; background: #3f3f46; }
.dot.active { width: 18px; background: #FF7202; }

/* Category Shortcuts */
.shortcuts-row { display: flex; justify-content: space-between; padding: 0 16px; margin-bottom: 22px; }
.cat-item { display: flex; flex-direction: column; align-items: center; gap: 6px; text-decoration: none; width: 62px; }
.cat-icon-box { width: 58px; height: 58px; background: #141414; border: 1px solid #27272a; border-radius: 16px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
.cat-icon-box img { width: 100%; height: 100%; object-fit: cover; }
.cat-label { font-size: 10.5px; font-weight: 500; color: #e4e4e7; text-align: center; }

/* Shop by Category */
.section-header { display: flex; justify-content: space-between; align-items: center; padding: 0 18px; margin-bottom: 12px; }
.section-title { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 17px; font-weight: 800; color: #fff; }
.view-all { font-size: 12px; font-weight: 600; color: #FF7202; text-decoration: none; }
.cat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 16px 20px; }
.cat-card { background: #f5ebe1; border-radius: 18px; height: 130px; position: relative; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; padding: 12px; text-decoration: none; }
.cat-card img { position: absolute; top: 0; right: 0; width: 100%; height: 100%; object-fit: cover; }
.cat-card-overlay { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(245,235,225,0.95) 0%, rgba(245,235,225,0.2) 60%, transparent 100%); }
.cat-card-name { position: relative; z-index: 2; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 800; color: #000; display: flex; align-items: center; gap: 4px; }

/* Bottom Nav */
.bottom-nav { height: 68px; background: rgba(10,10,10,0.96); border-top: 1px solid #1f1f23; display: flex; justify-content: space-around; align-items: center; padding-bottom: 10px; }
.nav-btn { display: flex; flex-direction: column; align-items: center; gap: 3px; color: #71717a; font-size: 10px; text-decoration: none; font-weight: 500; }
.nav-btn.active { color: #FF7202; font-weight: 700; }
.nav-line { width: 16px; height: 2px; background: #FF7202; border-radius: 99px; margin-top: 2px; }
</style>
</head>
<body>
<div class="mobile-frame">
  <div class="status-bar">
    <span>9:41</span>
    <div style="width:90px;height:20px;background:#000;border-radius:14px;"></div>
    <span>5G 100%</span>
  </div>
  <div class="header">
    <div class="left">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
      <div class="brand">
        <img class="wolf" src="../assets/looktop-wolf-transparent.png" alt="Wolf">
        <img class="wordmark" src="../assets/looktop-text-transparent.png" alt="LOOKTOP">
      </div>
    </div>
    <div class="header-actions">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
      <div class="badge">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
        <span class="badge-count">3</span>
      </div>
      <div class="badge">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
        <span class="badge-count">2</span>
      </div>
    </div>
  </div>

  <div class="hero-card">
    <img class="hero-img" src="../assets/banners/hero_watch_banner.jpg" alt="Hero Watch">
    <div class="hero-content">
      <span class="hero-tag">PREMIUM</span>
      <h1 class="hero-title">WATCHES</h1>
      <p class="hero-sub">Timeless Styles for Every Occasion</p>
      <a href="#" class="hero-btn">Shop Watches →</a>
    </div>
  </div>

  <div class="carousel-dots">
    <div class="dot active"></div>
    <div class="dot"></div>
    <div class="dot"></div>
    <div class="dot"></div>
  </div>

  <div class="shortcuts-row">
    <div class="cat-item">
      <div class="cat-icon-box"><img src="../assets/categories/cat_icon_watches.jpg"></div>
      <span class="cat-label">Watches</span>
    </div>
    <div class="cat-item">
      <div class="cat-icon-box"><img src="../assets/categories/cat_icon_sunglasses.jpg"></div>
      <span class="cat-label">Sunglasses</span>
    </div>
    <div class="cat-item">
      <div class="cat-icon-box"><img src="../assets/categories/cat_icon_belts.jpg"></div>
      <span class="cat-label">Belts</span>
    </div>
    <div class="cat-item">
      <div class="cat-icon-box"><img src="../assets/categories/cat_icon_purses.jpg"></div>
      <span class="cat-label">Purses</span>
    </div>
    <div class="cat-item">
      <div class="cat-icon-box"><img src="../assets/categories/cat_icon_hoodies.jpg"></div>
      <span class="cat-label">Hoodies</span>
    </div>
  </div>

  <div class="section-header">
    <h2 class="section-title">Shop by Category</h2>
    <a href="#" class="view-all">View All →</a>
  </div>

  <div class="cat-grid">
    <div class="cat-card">
      <img src="../assets/categories/cat_card_watches.jpg">
      <div class="cat-card-overlay"></div>
      <div class="cat-card-name">Watches →</div>
    </div>
    <div class="cat-card">
      <img src="../assets/categories/cat_card_sunglasses.jpg">
      <div class="cat-card-overlay"></div>
      <div class="cat-card-name">Sunglasses →</div>
    </div>
    <div class="cat-card">
      <img src="../assets/categories/cat_card_belts.jpg">
      <div class="cat-card-overlay"></div>
      <div class="cat-card-name">Belts →</div>
    </div>
    <div class="cat-card">
      <img src="../assets/categories/cat_card_purses.jpg">
      <div class="cat-card-overlay"></div>
      <div class="cat-card-name">Purses →</div>
    </div>
  </div>

  <div class="bottom-nav">
    <div class="nav-btn active">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="#FF7202"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"></path></svg>
      <span>Home</span>
      <div class="nav-line"></div>
    </div>
    <div class="nav-btn">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line></svg>
      <span>Shop</span>
    </div>
    <div class="nav-btn">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
      <span>Wishlist</span>
    </div>
    <div class="nav-btn">
      <div class="badge" style="display:inline-block;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line></svg>
        <span class="badge-count">2</span>
      </div>
      <span>Cart</span>
    </div>
    <div class="nav-btn">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
      <span>Account</span>
    </div>
  </div>
</div>
</body>
</html>
"""
    write_html("preview-01-mobile-home-viewport.html", html_01)

    # 2. Mobile Home Scrolling Sections
    html_02 = """<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=390, initial-scale=1">
<title>LookTop — Mobile Home Scrolling Sections</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,600;0,700;0,800;1,700&display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #000; display: flex; justify-content: center; padding: 20px 0; font-family: 'Inter', sans-serif; }
.mobile-frame { width: 390px; background: #0a0a0a; border-radius: 44px; border: 4px solid #2b2b2e; overflow: hidden; position: relative; box-shadow: 0 25px 60px rgba(0,0,0,0.9); padding-bottom: 24px; }
.section-header { display: flex; justify-content: space-between; align-items: center; padding: 18px 16px 12px; }
.section-title { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 17px; font-weight: 800; color: #fff; display: flex; align-items: center; gap: 8px; }
.section-bar { width: 4px; height: 18px; background: #FF7202; border-radius: 2px; }
.view-all { font-size: 12px; font-weight: 600; color: #a1a1aa; text-decoration: none; display: flex; align-items: center; gap: 4px; }
.scroll-row { display: flex; gap: 12px; padding: 0 16px; overflow-x: auto; margin-bottom: 20px; }
.scroll-row::-webkit-scrollbar { display: none; }
.product-card { min-width: 156px; max-width: 156px; background: #141414; border: 1px solid #242427; border-radius: 18px; overflow: hidden; position: relative; display: flex; flex-direction: column; }
.prod-img-box { width: 100%; height: 156px; background: #1c1c1f; position: relative; overflow: hidden; }
.prod-img-box img { width: 100%; height: 100%; object-fit: cover; }
.wishlist-btn { position: absolute; top: 8px; right: 8px; background: rgba(0,0,0,0.5); width: 28px; height: 28px; border-radius: 99px; display: flex; align-items: center; justify-content: center; color: #fff; }
.rating-pill { position: absolute; bottom: 8px; left: 8px; background: rgba(0,0,0,0.7); backdrop-filter: blur(8px); padding: 3px 6px; border-radius: 6px; font-size: 10px; font-weight: 600; color: #FF7202; display: flex; align-items: center; gap: 3px; }
.prod-info { padding: 10px; display: flex; flex-direction: column; gap: 4px; }
.prod-title { font-size: 11.5px; font-weight: 600; color: #fff; line-height: 1.3; height: 30px; overflow: hidden; }
.price-row { display: flex; align-items: center; gap: 6px; margin-top: 4px; }
.price-now { font-size: 13px; font-weight: 700; color: #fff; }
.price-mrp { font-size: 10.5px; color: #71717a; text-decoration: line-through; }
.discount-tag { font-size: 9.5px; font-weight: 700; color: #FF7202; background: rgba(255,114,2,0.12); padding: 2px 4px; border-radius: 4px; margin-top: 4px; align-self: flex-start; }

/* Promo Banner */
.promo-banner { margin: 8px 16px 24px; background: #121212; border: 1px solid #27272a; border-radius: 20px; overflow: hidden; position: relative; height: 140px; box-shadow: 0 8px 24px rgba(255,114,2,0.1); }
.promo-banner img { position: absolute; right: 0; top: 0; height: 100%; width: 55%; object-fit: cover; }
.promo-content { position: absolute; left: 0; top: 0; width: 65%; height: 100%; padding: 16px; background: linear-gradient(90deg, #121212 60%, rgba(18,18,18,0.2) 100%); display: flex; flex-direction: column; justify-content: center; }
.promo-badge { font-size: 9px; font-weight: 700; color: #FF7202; text-transform: uppercase; letter-spacing: 1px; border: 1px solid rgba(255,114,2,0.4); border-radius: 99px; padding: 2px 8px; align-self: flex-start; margin-bottom: 6px; }
.promo-title { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 18px; font-weight: 800; color: #FF7202; font-style: italic; text-transform: uppercase; line-height: 1.1; }
.promo-sub { font-size: 10px; color: #a1a1aa; margin-top: 4px; margin-bottom: 8px; }
.promo-btn { background: #FF7202; color: #fff; font-size: 11px; font-weight: 700; font-family: 'Plus Jakarta Sans', sans-serif; padding: 6px 14px; border-radius: 99px; text-decoration: none; align-self: flex-start; }

/* Trending Collections */
.trending-card { min-width: 170px; background: #141414; border: 1px solid #27272a; border-radius: 18px; overflow: hidden; position: relative; height: 95px; display: flex; align-items: center; justify-content: space-between; padding: 12px; }
.trending-card img { position: absolute; right: 0; top: 0; height: 100%; width: 50%; object-fit: cover; opacity: 0.8; }
.trending-text { position: relative; z-index: 2; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13px; font-weight: 700; color: #fff; max-width: 80px; line-height: 1.2; }
.trending-arrow { position: relative; z-index: 2; width: 24px; height: 24px; border-radius: 99px; border: 1px solid #FF7202; color: #FF7202; display: flex; align-items: center; justify-content: center; font-size: 12px; margin-top: 8px; }

/* Trust Pillars */
.trust-box { margin: 10px 16px 20px; background: #141414; border: 1px solid #242427; border-radius: 18px; padding: 16px 12px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; text-align: center; }
.trust-item { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.trust-icon { color: #FF7202; }
.trust-label { font-size: 9.5px; font-weight: 600; color: #e4e4e7; line-height: 1.2; }
</style>
</head>
<body>
<div class="mobile-frame">
  <!-- Best Sellers -->
  <div class="section-header">
    <div class="section-title"><div class="section-bar"></div>Best Sellers</div>
    <a href="#" class="view-all">View All →</a>
  </div>
  <div class="scroll-row">
    <div class="product-card">
      <div class="prod-img-box">
        <img src="../assets/products/plp_fossil_card.jpg">
        <div class="wishlist-btn">♡</div>
        <div class="rating-pill">★ 4.8 (1.2K)</div>
      </div>
      <div class="prod-info">
        <div class="prod-title">Fossil Chronograph Men's Watch</div>
        <div class="price-row">
          <span class="price-now">₹12,999</span>
          <span class="price-mrp">₹16,999</span>
        </div>
        <div class="discount-tag">23% OFF</div>
      </div>
    </div>
    <div class="product-card">
      <div class="prod-img-box">
        <img src="../assets/products/plp_casio_card.jpg">
        <div class="wishlist-btn">♡</div>
        <div class="rating-pill">★ 4.6 (842)</div>
      </div>
      <div class="prod-info">
        <div class="prod-title">Casio Edifice Chronograph</div>
        <div class="price-row">
          <span class="price-now">₹9,999</span>
          <span class="price-mrp">₹12,499</span>
        </div>
        <div class="discount-tag">20% OFF</div>
      </div>
    </div>
    <div class="product-card">
      <div class="prod-img-box">
        <img src="../assets/products/plp_dw_card.jpg">
        <div class="wishlist-btn">♡</div>
        <div class="rating-pill">★ 4.7 (519)</div>
      </div>
      <div class="prod-info">
        <div class="prod-title">Daniel Wellington Classic</div>
        <div class="price-row">
          <span class="price-now">₹11,499</span>
          <span class="price-mrp">₹13,499</span>
        </div>
        <div class="discount-tag">15% OFF</div>
      </div>
    </div>
  </div>

  <!-- Promo Banner -->
  <div class="promo-banner">
    <img src="../assets/banners/promo_banner_40.jpg">
    <div class="promo-content">
      <div class="promo-badge">Exclusive Offers</div>
      <div class="promo-title">UP TO 40% OFF</div>
      <div class="promo-sub">On Premium Watches & Accessories</div>
      <a href="#" class="promo-btn">Shop Now →</a>
    </div>
  </div>

  <!-- New Arrivals -->
  <div class="section-header">
    <div class="section-title"><div class="section-bar"></div>New Arrivals</div>
    <a href="#" class="view-all">View All →</a>
  </div>
  <div class="scroll-row">
    <div class="product-card">
      <div class="prod-img-box">
        <img src="../assets/products/plp_titan_card.jpg">
        <div class="wishlist-btn">♡</div>
        <div style="position:absolute;top:8px;left:8px;background:#FF7202;color:#fff;font-size:9px;font-weight:700;padding:2px 6px;border-radius:4px;">NEW</div>
      </div>
      <div class="prod-info">
        <div class="prod-title">Titan Chronograph Men's Watch</div>
        <div class="price-row"><span class="price-now">₹8,999</span></div>
      </div>
    </div>
    <div class="product-card">
      <div class="prod-img-box">
        <img src="../assets/categories/cat_card_sunglasses.jpg">
        <div class="wishlist-btn">♡</div>
        <div style="position:absolute;top:8px;left:8px;background:#FF7202;color:#fff;font-size:9px;font-weight:700;padding:2px 6px;border-radius:4px;">NEW</div>
      </div>
      <div class="prod-info">
        <div class="prod-title">Wayfarer Sunglasses</div>
        <div class="price-row"><span class="price-now">₹3,499</span></div>
      </div>
    </div>
    <div class="product-card">
      <div class="prod-img-box">
        <img src="../assets/categories/cat_card_belts.jpg">
        <div class="wishlist-btn">♡</div>
        <div style="position:absolute;top:8px;left:8px;background:#FF7202;color:#fff;font-size:9px;font-weight:700;padding:2px 6px;border-radius:4px;">NEW</div>
      </div>
      <div class="prod-info">
        <div class="prod-title">Premium Leather Belt</div>
        <div class="price-row"><span class="price-now">₹1,999</span></div>
      </div>
    </div>
  </div>

  <!-- Trending Collections -->
  <div class="section-header">
    <div class="section-title"><div class="section-bar"></div>Trending Collections</div>
    <a href="#" class="view-all">View All →</a>
  </div>
  <div class="scroll-row">
    <div class="trending-card">
      <div>
        <div class="trending-text">Everyday Essentials</div>
        <div class="trending-arrow">→</div>
      </div>
      <img src="../assets/categories/cat_card_watches.jpg">
    </div>
    <div class="trending-card">
      <div>
        <div class="trending-text">Premium Picks</div>
        <div class="trending-arrow">→</div>
      </div>
      <img src="../assets/categories/cat_card_sunglasses.jpg">
    </div>
    <div class="trending-card">
      <div>
        <div class="trending-text">Gift Edit</div>
        <div class="trending-arrow">→</div>
      </div>
      <img src="../assets/looktop-wolf-black-bg.png">
    </div>
  </div>

  <!-- Why Shop with LOOKTOP -->
  <div class="section-header">
    <div class="section-title"><div class="section-bar"></div>Why Shop with LOOKTOP?</div>
  </div>
  <div class="trust-box">
    <div class="trust-item">
      <div class="trust-icon">🛡️</div>
      <div class="trust-label">Authentic Products</div>
    </div>
    <div class="trust-item">
      <div class="trust-icon">💳</div>
      <div class="trust-label">Secure Payments</div>
    </div>
    <div class="trust-item">
      <div class="trust-icon">📦</div>
      <div class="trust-label">Easy Returns</div>
    </div>
    <div class="trust-item">
      <div class="trust-icon">⚡</div>
      <div class="trust-label">Fast Delivery</div>
    </div>
  </div>
</div>
</body>
</html>
"""
    write_html("preview-02-mobile-home-scrolling.html", html_02)

    # 3. Desktop Homepage
    html_03 = """<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1440, initial-scale=1">
<title>LookTop — Desktop Homepage</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:ital,wght@0,600;0,700;0,800;1,700&display=swap" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #070707; color: #fff; font-family: 'Inter', sans-serif; display: flex; justify-content: center; }
.desktop-container { width: 1440px; background: #0a0a0a; border: 1px solid #1f1f23; }
.top-bar { background: #111; border-bottom: 1px solid #222; padding: 8px 60px; font-size: 12px; font-weight: 500; color: #a1a1aa; display: flex; justify-content: space-between; align-items: center; }
.top-bar span strong { color: #FF7202; }
.nav-header { padding: 18px 60px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #1a1a1a; position: sticky; top: 0; background: rgba(10,10,10,0.95); backdrop-filter: blur(12px); z-index: 50; }
.brand { display: flex; align-items: center; gap: 10px; }
.brand img.wolf { height: 32px; }
.brand img.wordmark { height: 22px; }
.nav-links { display: flex; gap: 28px; list-style: none; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 600; }
.nav-links a { color: #e4e4e7; text-decoration: none; transition: color 0.2s; }
.nav-links a:hover, .nav-links a.active { color: #FF7202; }
.header-right { display: flex; align-items: center; gap: 24px; }
.search-bar { background: #18181b; border: 1px solid #27272a; border-radius: 99px; padding: 8px 16px; display: flex; align-items: center; gap: 8px; width: 220px; color: #71717a; font-size: 13px; }
.header-icon-wrap { display: flex; align-items: center; gap: 18px; color: #fff; cursor: pointer; }
.badge { position: relative; }
.badge-count { position: absolute; top: -6px; right: -8px; background: #FF7202; color: #fff; font-size: 10px; font-weight: bold; border-radius: 99px; height: 16px; min-width: 16px; display: flex; align-items: center; justify-content: center; padding: 0 4px; }

/* Desktop Hero */
.desktop-hero { margin: 32px 60px; border-radius: 28px; background: #121212; border: 1px solid #222; overflow: hidden; display: grid; grid-template-columns: 1fr 1fr; min-height: 480px; box-shadow: 0 20px 60px rgba(0,0,0,0.8); }
.hero-left { padding: 60px; display: flex; flex-direction: column; justify-content: center; }
.hero-tag { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 800; color: #FF7202; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 8px; }
.hero-heading { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 52px; font-weight: 800; line-height: 1.05; text-transform: uppercase; margin-bottom: 16px; }
.hero-desc { color: #a1a1aa; font-size: 16px; line-height: 1.5; max-width: 440px; margin-bottom: 28px; }
.hero-actions { display: flex; gap: 16px; }
.btn-primary { background: #FF7202; color: #fff; font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 700; font-size: 15px; padding: 14px 32px; border-radius: 99px; text-decoration: none; box-shadow: 0 6px 20px rgba(255,114,2,0.35); }
.btn-secondary { background: transparent; border: 1px solid #3f3f46; color: #fff; font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 15px; padding: 14px 28px; border-radius: 99px; text-decoration: none; }
.hero-right { position: relative; overflow: hidden; }
.hero-right img { width: 100%; height: 100%; object-fit: cover; }

/* Desktop Category Strip */
.cat-strip { padding: 20px 60px 40px; display: grid; grid-template-columns: repeat(6, 1fr); gap: 20px; }
.cat-capsule { background: #141414; border: 1px solid #27272a; border-radius: 20px; padding: 16px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-decoration: none; transition: transform 0.2s, border-color 0.2s; }
.cat-capsule:hover { transform: translateY(-3px); border-color: #FF7202; }
.cat-capsule img { width: 80px; height: 80px; object-fit: cover; border-radius: 12px; }
.cat-capsule span { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 13px; font-weight: 700; color: #e4e4e7; }

/* Section Title & Grid */
.section-wrap { padding: 0 60px 50px; }
.section-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.sec-title { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 26px; font-weight: 800; display: flex; align-items: center; gap: 12px; }
.sec-bar { width: 5px; height: 26px; background: #FF7202; border-radius: 2px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; }
.d-card { background: #141414; border: 1px solid #27272a; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; transition: transform 0.2s; }
.d-card:hover { transform: translateY(-4px); border-color: #3f3f46; }
.d-card-img { height: 260px; background: #18181b; position: relative; overflow: hidden; }
.d-card-img img { width: 100%; height: 100%; object-fit: cover; }
.d-card-info { padding: 18px; display: flex; flex-direction: column; gap: 8px; }
.d-card-title { font-size: 14px; font-weight: 600; color: #fff; line-height: 1.4; }
.d-card-price { display: flex; align-items: center; gap: 10px; }
.d-price-now { font-size: 17px; font-weight: 800; color: #fff; }
.d-price-mrp { font-size: 13px; color: #71717a; text-decoration: line-through; }
.d-tag { font-size: 11px; font-weight: 700; color: #FF7202; background: rgba(255,114,2,0.12); padding: 3px 8px; border-radius: 6px; }

/* Desktop Footer */
.footer { background: #070707; border-top: 1px solid #1a1a1a; padding: 60px 60px 40px; display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 40px; }
.footer-brand p { color: #a1a1aa; font-size: 13px; line-height: 1.6; max-width: 300px; margin-top: 14px; }
.footer-col h4 { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; font-weight: 700; color: #fff; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 1px; }
.footer-col ul { list-style: none; display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: #71717a; }
.footer-col a { color: #a1a1aa; text-decoration: none; }
.footer-bottom { border-top: 1px solid #18181b; padding: 24px 60px; font-size: 12px; color: #71717a; display: flex; justify-content: space-between; align-items: center; }
</style>
</head>
<body>
<div class="desktop-container">
  <div class="top-bar">
    <span>Free Express Delivery across India on Orders above <strong>₹999</strong></span>
    <span>100% Curated Owned Inventory • COD & Verified UPI Available</span>
  </div>

  <header class="nav-header">
    <div class="brand">
      <img class="wolf" src="../assets/looktop-wolf-transparent.png" alt="LookTop Emblem">
      <img class="wordmark" src="../assets/looktop-text-transparent.png" alt="LOOKTOP">
    </div>
    <ul class="nav-links">
      <li><a href="#" class="active">Watches</a></li>
      <li><a href="#">Sunglasses</a></li>
      <li><a href="#">Belts</a></li>
      <li><a href="#">Purses</a></li>
      <li><a href="#">Hoodies</a></li>
      <li><a href="#">Sports Shoes</a></li>
      <li><a href="#">Collections</a></li>
    </ul>
    <div class="header-right">
      <div class="search-bar">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        <span>Search products...</span>
      </div>
      <div class="header-icon-wrap">
        <div class="badge">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
          <span class="badge-count">3</span>
        </div>
        <div class="badge">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line></svg>
          <span class="badge-count">2</span>
        </div>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
      </div>
    </div>
  </header>

  <!-- Hero Section -->
  <section class="desktop-hero">
    <div class="hero-left">
      <div class="hero-tag">Inaugural 2026 Collection</div>
      <h1 class="hero-heading">PREMIUM<br><span style="color:#FF7202">PRECISION.</span></h1>
      <p class="hero-desc">Curated chronographs, handcrafted leather essentials, and modern statement pieces. Backed by direct quality inspection and authentic inventory.</p>
      <div class="hero-actions">
        <a href="#" class="btn-primary">Shop The Collection →</a>
        <a href="#" class="btn-secondary">Explore Lookbook</a>
      </div>
    </div>
    <div class="hero-right">
      <img src="../assets/banners/hero_watch_banner.jpg" alt="Hero Watch">
    </div>
  </section>

  <!-- Category Shortcut Capsules -->
  <div class="cat-strip">
    <a href="#" class="cat-capsule">
      <img src="../assets/categories/cat_icon_watches.jpg">
      <span>Watches</span>
    </a>
    <a href="#" class="cat-capsule">
      <img src="../assets/categories/cat_icon_sunglasses.jpg">
      <span>Sunglasses</span>
    </a>
    <a href="#" class="cat-capsule">
      <img src="../assets/categories/cat_icon_belts.jpg">
      <span>Belts</span>
    </a>
    <a href="#" class="cat-capsule">
      <img src="../assets/categories/cat_icon_purses.jpg">
      <span>Purses</span>
    </a>
    <a href="#" class="cat-capsule">
      <img src="../assets/categories/cat_icon_hoodies.jpg">
      <span>Hoodies</span>
    </a>
    <a href="#" class="cat-capsule">
      <img src="../assets/categories/cat_card_watches.jpg">
      <span>Sports Shoes</span>
    </a>
  </div>

  <!-- Best Sellers Grid -->
  <div class="section-wrap">
    <div class="section-top">
      <div class="sec-title"><div class="sec-bar"></div>Best Selling Timepieces</div>
      <a href="#" style="color:#FF7202;font-size:14px;font-weight:700;text-decoration:none;">View All 124 Watches →</a>
    </div>
    <div class="grid-4">
      <div class="d-card">
        <div class="d-card-img"><img src="../assets/products/plp_fossil_card.jpg"></div>
        <div class="d-card-info">
          <div class="d-card-title">Fossil Chronograph Men's Watch (Silver Black)</div>
          <div class="d-card-price">
            <span class="d-price-now">₹12,999</span>
            <span class="d-price-mrp">₹16,999</span>
            <span class="d-tag">23% OFF</span>
          </div>
        </div>
      </div>
      <div class="d-card">
        <div class="d-card-img"><img src="../assets/products/plp_titan_card.jpg"></div>
        <div class="d-card-info">
          <div class="d-card-title">Titan Minimalist Classic Watch (White/Black)</div>
          <div class="d-card-price">
            <span class="d-price-now">₹6,499</span>
            <span class="d-price-mrp">₹7,999</span>
            <span class="d-tag">18% OFF</span>
          </div>
        </div>
      </div>
      <div class="d-card">
        <div class="d-card-img"><img src="../assets/products/plp_casio_card.jpg"></div>
        <div class="d-card-info">
          <div class="d-card-title">Casio Edifice Chronograph Sports (Blue Dial)</div>
          <div class="d-card-price">
            <span class="d-price-now">₹9,999</span>
            <span class="d-price-mrp">₹12,499</span>
            <span class="d-tag">20% OFF</span>
          </div>
        </div>
      </div>
      <div class="d-card">
        <div class="d-card-img"><img src="../assets/products/plp_dw_card.jpg"></div>
        <div class="d-card-info">
          <div class="d-card-title">Daniel Wellington Classic St Mawes (Rose Gold)</div>
          <div class="d-card-price">
            <span class="d-price-now">₹11,499</span>
            <span class="d-price-mrp">₹13,499</span>
            <span class="d-tag">15% OFF</span>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Footer -->
  <footer class="footer">
    <div class="footer-brand">
      <div class="brand">
        <img class="wolf" src="../assets/looktop-wolf-transparent.png" alt="Wolf">
        <img class="wordmark" src="../assets/looktop-text-transparent.png" alt="LOOKTOP">
      </div>
      <p>LookTop is a premium curated Indian multi-category fashion and lifestyle retailer. We procure, inspect, and fulfill all inventory directly.</p>
    </div>
    <div class="footer-col">
      <h4>Shop Categories</h4>
      <ul>
        <li><a href="#">Watches</a></li>
        <li><a href="#">Sunglasses</a></li>
        <li><a href="#">Leather Belts</a></li>
        <li><a href="#">Purses & Bags</a></li>
        <li><a href="#">Hoodies</a></li>
        <li><a href="#">Sports Shoes</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <h4>Customer Support</h4>
      <ul>
        <li><a href="#">Track Order</a></li>
        <li><a href="#">Returns & Exchanges</a></li>
        <li><a href="#">Shipping Policy</a></li>
        <li><a href="#">Authenticity Guarantee</a></li>
        <li><a href="#">Contact Support</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <h4>Legal & Compliance</h4>
      <ul>
        <li><a href="#">Terms & Conditions</a></li>
        <li><a href="#">Privacy Policy (DPDP Act)</a></li>
        <li><a href="#">Legal Metrology Disclosures</a></li>
        <li><a href="#">GST Invoicing</a></li>
      </ul>
    </div>
  </footer>
  <div class="footer-bottom">
    <span>© 2026 LookTop Retail Pvt. Ltd. All rights reserved. Registered Trademark.</span>
    <span>100% Secure Payments • Razorpay • UPI • Encrypted</span>
  </div>
</div>
</body>
</html>
"""
    write_html("preview-03-desktop-home.html", html_03)

    print("Screens 1, 2, 3 generated.")

generate_all()
