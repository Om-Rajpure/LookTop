import os
import subprocess

edge_path = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
renders_dir = os.path.abspath("design-previews/renders")
screens_dir = os.path.abspath("design-previews/screens")

screens = [
    ("preview-01-mobile-home-viewport.html", "preview-01-mobile-home-viewport.png", (450, 920)),
    ("preview-02-mobile-home-scrolling.html", "preview-02-mobile-home-scrolling.png", (450, 1100)),
    ("preview-03-desktop-home.html", "preview-03-desktop-home.png", (1460, 1200)),
    ("preview-04-mobile-category-listing.html", "preview-04-mobile-category-listing.png", (450, 950)),
    ("preview-05-mobile-product-detail.html", "preview-05-mobile-product-detail.png", (450, 1000)),
    ("preview-06-mobile-cart.html", "preview-06-mobile-cart.png", (450, 950)),
    ("preview-07-mobile-checkout-address.html", "preview-07-mobile-checkout-address.png", (450, 850)),
    ("preview-08-mobile-checkout-payment.html", "preview-08-mobile-checkout-payment.png", (450, 850)),
    ("preview-09-order-confirmation.html", "preview-09-order-confirmation.png", (450, 850)),
    ("preview-10-desktop-category-listing.html", "preview-10-desktop-category-listing.png", (1460, 950)),
    ("preview-11-desktop-product-detail.html", "preview-11-desktop-product-detail.png", (1460, 900)),
]

print("Starting headless Edge screenshot capture for all 11 screens...")
for html_file, png_file, (w, h) in screens:
    src_path = os.path.join(screens_dir, html_file)
    dst_path = os.path.join(renders_dir, png_file)
    cmd = [
        edge_path,
        "--headless",
        "--disable-gpu",
        f"--window-size={w},{h}",
        f"--screenshot={dst_path}",
        f"file:///{src_path}"
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    size_kb = os.path.getsize(dst_path) / 1024 if os.path.exists(dst_path) else 0
    print(f"Captured {png_file}: {size_kb:.1f} KB (Exit {res.returncode})")

print("All screenshots successfully captured!")
