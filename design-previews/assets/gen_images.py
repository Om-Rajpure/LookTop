"""
LookTop Design Preview Image Generator
Generates product cards, banners, and category cards using Pillow.
Design tokens: Black #0A0A0A, Dark #141414, Elevated #1F1F1F, Orange #FF7202, Cream #F5EBE1
"""

from PIL import Image, ImageDraw, ImageFilter, ImageFont
import math, os, random

# ─── helpers ────────────────────────────────────────────────────────────────

def hex_col(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def save_jpg(img, path, quality=93):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if img.mode == 'RGBA':
        bg = Image.new('RGB', img.size, (255,255,255))
        bg.paste(img, mask=img.split()[3])
        img = bg
    img.save(path, 'JPEG', quality=quality)
    print(f"  ✓ {os.path.basename(path)}")

def radial_gradient(size, center_col, edge_col, center=(0.5,0.5)):
    w, h = size
    img = Image.new('RGB', size)
    pix = img.load()
    cx, cy = int(center[0]*w), int(center[1]*h)
    max_r = math.sqrt(w**2 + h**2)
    for y in range(h):
        for x in range(w):
            r = math.sqrt((x-cx)**2 + (y-cy)**2) / max_r
            r = min(1, r)
            col = tuple(int(center_col[i]*(1-r) + edge_col[i]*r) for i in range(3))
            pix[x, y] = col
    return img

def linear_gradient_v(size, top_col, bot_col):
    w, h = size
    img = Image.new('RGB', size)
    pix = img.load()
    for y in range(h):
        t = y / (h-1)
        col = tuple(int(top_col[i]*(1-t) + bot_col[i]*t) for i in range(3))
        for x in range(w):
            pix[x, y] = col
    return img

def linear_gradient_h(size, left_col, right_col):
    w, h = size
    img = Image.new('RGB', size)
    pix = img.load()
    for x in range(w):
        t = x / (w-1)
        col = tuple(int(left_col[i]*(1-t) + right_col[i]*t) for i in range(3))
        for y in range(h):
            pix[x, y] = col
    return img

def add_noise(img, amount=8):
    import numpy as np
    arr = np.array(img, dtype=np.int32)
    noise = np.random.randint(-amount, amount+1, arr.shape)
    arr = np.clip(arr + noise, 0, 255).astype(np.uint8)
    return Image.fromarray(arr)

def rounded_rect_mask(size, radius):
    mask = Image.new('L', size, 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, size[0]-1, size[1]-1], radius=radius, fill=255)
    return mask

def draw_shadow_ellipse(draw, bbox, shadow_col=(0,0,0,120)):
    """Draw a soft shadow ellipse under a product."""
    sx, sy, ex, ey = bbox
    for i in range(12, 0, -1):
        alpha = int(shadow_col[3] * i / 12)
        expand = i * 2
        draw.ellipse([sx-expand, sy-expand, ex+expand, ey+expand],
                     fill=(*shadow_col[:3], alpha))

# ─── PRODUCT CARD: Hoodie ───────────────────────────────────────────────────

def gen_hoodie_card(path):
    W, H = 800, 1000
    img = Image.new('RGB', (W, H), hex_col('F5F5F5'))
    d = ImageDraw.Draw(img, 'RGBA')

    # Subtle vignette bg
    bg = radial_gradient((W, H), hex_col('FFFFFF'), hex_col('E8E8E8'), center=(0.5, 0.4))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    # -- Hoodie body --
    cx = W//2
    # torso trapezoid
    torso_top_w = 320
    torso_bot_w = 380
    torso_top_y = 220
    torso_bot_y = 780
    torso_points = [
        (cx - torso_top_w//2, torso_top_y),
        (cx + torso_top_w//2, torso_top_y),
        (cx + torso_bot_w//2, torso_bot_y),
        (cx - torso_bot_w//2, torso_bot_y),
    ]
    d.polygon(torso_points, fill=hex_col('1A1A1A'))

    # Hoodie hood (circle top)
    hood_r = 140
    hood_cx = cx
    hood_cy = torso_top_y + 10
    d.ellipse([hood_cx - hood_r, hood_cy - hood_r - 60,
               hood_cx + hood_r, hood_cy + hood_r - 20], fill=hex_col('1A1A1A'))

    # Hood inner opening
    d.ellipse([hood_cx - 60, hood_cy - 100,
               hood_cx + 60, hood_cy + 20], fill=hex_col('2A2A2A'))

    # Neck / collar
    collar_w = 90
    d.ellipse([cx - collar_w, torso_top_y - 20,
               cx + collar_w, torso_top_y + 60], fill=hex_col('111111'))

    # Drawstrings
    for side in [-1, 1]:
        dx_top = cx + side * 30
        dy_top = torso_top_y + 55
        dx_bot = cx + side * 55
        dy_bot = torso_top_y + 180
        d.line([(dx_top, dy_top), (dx_bot, dy_bot)], fill=hex_col('888888'), width=3)
        d.ellipse([dx_bot-5, dy_bot-5, dx_bot+5, dy_bot+5], fill=hex_col('999999'))

    # Sleeves
    # Left sleeve
    left_sl_pts = [
        (cx - torso_top_w//2, torso_top_y + 60),
        (cx - torso_top_w//2 - 100, torso_top_y + 100),
        (cx - torso_top_w//2 - 140, torso_top_y + 320),
        (cx - torso_top_w//2 - 60, torso_top_y + 360),
        (cx - torso_top_w//2, torso_top_y + 180),
    ]
    d.polygon(left_sl_pts, fill=hex_col('181818'))
    # Right sleeve
    right_sl_pts = [
        (cx + torso_top_w//2, torso_top_y + 60),
        (cx + torso_top_w//2 + 100, torso_top_y + 100),
        (cx + torso_top_w//2 + 140, torso_top_y + 320),
        (cx + torso_top_w//2 + 60, torso_top_y + 360),
        (cx + torso_top_w//2, torso_top_y + 180),
    ]
    d.polygon(right_sl_pts, fill=hex_col('181818'))

    # Kangaroo pocket
    pocket_pts = [
        (cx - 100, torso_top_y + 320),
        (cx + 100, torso_top_y + 320),
        (cx + 90, torso_top_y + 440),
        (cx - 90, torso_top_y + 440),
    ]
    d.polygon(pocket_pts, fill=hex_col('141414'))
    # Pocket seam line
    d.line([(cx, torso_top_y + 325), (cx, torso_top_y + 435)], fill=hex_col('282828'), width=2)

    # Ribbed bottom hem
    for i in range(6):
        y0 = torso_bot_y - 40 + i*7
        x_left = cx - (torso_bot_w//2) + (i * 2)
        x_right = cx + (torso_bot_w//2) - (i * 2)
        d.line([(x_left, y0), (x_right, y0)], fill=hex_col('282828'), width=2)

    # Wolf emblem (left chest area – small)
    emb_cx = cx - 90
    emb_cy = torso_top_y + 110
    # Simple wolf silhouette suggestion: diamond/shield shape
    emb_pts = [
        (emb_cx, emb_cy - 18),
        (emb_cx + 14, emb_cy - 8),
        (emb_cx + 14, emb_cy + 8),
        (emb_cx, emb_cy + 18),
        (emb_cx - 14, emb_cy + 8),
        (emb_cx - 14, emb_cy - 8),
    ]
    d.polygon(emb_pts, fill=hex_col('FF7202'))
    # small W inside
    d.line([(emb_cx-6, emb_cy-6), (emb_cx-3, emb_cy+4), (emb_cx, emb_cy-2), (emb_cx+3, emb_cy+4), (emb_cx+6, emb_cy-6)],
           fill=(255,255,255), width=1)

    # Subtle highlight (left shoulder)
    for i in range(30):
        alpha = max(0, 60 - i*2)
        d.ellipse([cx - torso_top_w//2 - 10 + i, torso_top_y + 20,
                   cx - torso_top_w//2 + 30 + i, torso_top_y + 60],
                  fill=(255,255,255,alpha))

    # Cast shadow below
    shadow_img = Image.new('RGBA', (W, H), (0,0,0,0))
    sd = ImageDraw.Draw(shadow_img)
    for i in range(20):
        alpha = max(0, 40 - i*2)
        sd.ellipse([cx-200+i, torso_bot_y+5+i, cx+200-i, torso_bot_y+40+i],
                   fill=(0,0,0,alpha))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, shadow_img)

    img = img.convert('RGB')
    img = add_noise(img, 4)
    save_jpg(img, path)

# ─── PRODUCT CARD: Sunglasses ───────────────────────────────────────────────

def gen_sunglasses_card(path):
    W, H = 800, 1000
    bg_col = hex_col('F8F4EE')
    img = Image.new('RGB', (W, H), bg_col)
    d = ImageDraw.Draw(img, 'RGBA')

    # Warm gradient bg
    bg = radial_gradient((W, H), hex_col('FFFDF8'), hex_col('EDE8E0'), center=(0.5, 0.42))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    cx, cy = W//2, H//2 + 20
    frame_w = 160  # half-width of each lens frame

    # Bridge
    bridge_y = cy
    bridge_x1 = cx - 28
    bridge_x2 = cx + 28
    d.arc([bridge_x1 - 10, bridge_y - 20, bridge_x2 + 10, bridge_y + 20],
          start=200, end=340, fill=hex_col('111111'), width=8)

    # LEFT lens (Wayfarer style: trapezoidal with rounded corners)
    ll_cx = cx - frame_w - 28
    ll_cy = cy
    ll_w, ll_h = 145, 110
    d.rounded_rectangle([ll_cx - ll_w//2, ll_cy - ll_h//2,
                          ll_cx + ll_w//2, ll_cy + ll_h//2 + 10],
                         radius=22, fill=hex_col('0D0D0D'), outline=hex_col('1A1A1A'), width=6)
    # Lens tint highlight
    d.ellipse([ll_cx - 55, ll_cy - 40, ll_cx + 10, ll_cy + 10],
              fill=(255,255,255,25))
    # Reflection streak
    d.line([(ll_cx - 40, ll_cy - 35), (ll_cx - 15, ll_cy - 15)],
           fill=(255,255,255,60), width=4)

    # RIGHT lens
    rl_cx = cx + frame_w + 28
    rl_cy = cy
    d.rounded_rectangle([rl_cx - ll_w//2, rl_cy - ll_h//2,
                          rl_cx + ll_w//2, rl_cy + ll_h//2 + 10],
                         radius=22, fill=hex_col('0D0D0D'), outline=hex_col('1A1A1A'), width=6)
    d.ellipse([rl_cx - 55, rl_cy - 40, rl_cx + 10, rl_cy + 10],
              fill=(255,255,255,25))
    d.line([(rl_cx - 40, rl_cy - 35), (rl_cx - 15, rl_cy - 15)],
           fill=(255,255,255,60), width=4)

    # Nose pads
    for nx in [ll_cx + ll_w//2 - 15, rl_cx - ll_w//2 + 15]:
        d.rectangle([nx - 4, cy - 5, nx + 4, cy + 20], fill=hex_col('333333'))

    # Temples (arms)
    temple_len = 220
    # Left temple
    d.line([(ll_cx - ll_w//2, cy - 10), (ll_cx - ll_w//2 - temple_len, cy + 15)],
           fill=hex_col('111111'), width=9)
    d.line([(ll_cx - ll_w//2 - temple_len, cy + 15),
            (ll_cx - ll_w//2 - temple_len - 10, cy + 60)],
           fill=hex_col('111111'), width=7)
    # Right temple
    d.line([(rl_cx + ll_w//2, cy - 10), (rl_cx + ll_w//2 + temple_len, cy + 15)],
           fill=hex_col('111111'), width=9)
    d.line([(rl_cx + ll_w//2 + temple_len, cy + 15),
            (rl_cx + ll_w//2 + temple_len + 10, cy + 60)],
           fill=hex_col('111111'), width=7)

    # Hinge details
    for hx in [ll_cx - ll_w//2 + 2, rl_cx + ll_w//2 - 2]:
        d.ellipse([hx - 7, cy - 20, hx + 7, cy], fill=hex_col('333333'))

    # Shadow on surface
    shadow = Image.new('RGBA', (W, H), (0,0,0,0))
    sd = ImageDraw.Draw(shadow)
    for i in range(20):
        a = max(0, 35 - i*2)
        sd.ellipse([cx - 320 + i*5, cy + 90, cx + 320 - i*5, cy + 130 + i*3], fill=(0,0,0,a))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, shadow)

    img = img.convert('RGB')
    img = add_noise(img, 4)
    save_jpg(img, path)

# ─── PRODUCT CARD: Belt ─────────────────────────────────────────────────────

def gen_belt_card(path):
    W, H = 800, 1000
    img = Image.new('RGB', (W, H), hex_col('F7F7F7'))
    bg = radial_gradient((W, H), hex_col('FFFFFF'), hex_col('EBEBEB'), center=(0.5,0.45))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    cx, cy = W//2, H//2

    # Belt laid at a slight angle, coiled suggestion with flat center display
    # Main belt strap - horizontal across image
    belt_y = cy - 10
    belt_h = 46
    belt_x1 = 60
    belt_x2 = W - 60

    # Belt shadow
    for i in range(8):
        a = max(0, 30 - i*4)
        d.rounded_rectangle([belt_x1+i, belt_y+belt_h+i, belt_x2-i, belt_y+belt_h+i+6],
                             radius=4, fill=(0,0,0,a))

    # Belt body
    d.rounded_rectangle([belt_x1, belt_y, belt_x2, belt_y+belt_h],
                         radius=4, fill=hex_col('1A0F05'))

    # Leather texture - subtle horizontal lines
    for i in range(0, belt_h, 6):
        d.line([(belt_x1+10, belt_y+i+2), (belt_x2-10, belt_y+i+2)],
               fill=hex_col('130B03'), width=1)

    # Edge stitching
    d.rounded_rectangle([belt_x1+5, belt_y+5, belt_x2-5, belt_y+belt_h-5],
                         radius=3, outline=hex_col('3A2010'), width=1)

    # Holes (right side)
    for i, hx in enumerate(range(belt_x2 - 160, belt_x2 - 40, 24)):
        d.ellipse([hx-6, belt_y+belt_h//2-6, hx+6, belt_y+belt_h//2+6],
                  fill=hex_col('0A0601'))
        d.ellipse([hx-4, belt_y+belt_h//2-4, hx+4, belt_y+belt_h//2+4],
                  fill=hex_col('111111'))

    # Buckle (silver rectangular, left side)
    bk_x = belt_x1 + 60
    bk_w, bk_h = 90, 70
    bk_y = belt_y + belt_h//2

    # Buckle frame shadow
    d.rectangle([bk_x - bk_w//2 + 3, bk_y - bk_h//2 + 3,
                 bk_x + bk_w//2 + 3, bk_y + bk_h//2 + 3],
                fill=(0,0,0,60))

    # Buckle outer frame
    d.rectangle([bk_x - bk_w//2, bk_y - bk_h//2,
                 bk_x + bk_w//2, bk_y + bk_h//2],
                fill=hex_col('C0C0C0'), outline=hex_col('909090'), width=2)

    # Buckle inner open space
    d.rectangle([bk_x - bk_w//2 + 10, bk_y - bk_h//2 + 10,
                 bk_x + bk_w//2 - 10, bk_y + bk_h//2 - 10],
                fill=hex_col('E8E8E8'))

    # Buckle pin (prong)
    d.rectangle([bk_x - 3, bk_y - bk_h//2 - 10,
                 bk_x + 3, bk_y + bk_h//2 + 5],
                fill=hex_col('B0B0B0'), outline=hex_col('888888'), width=1)
    d.ellipse([bk_x - 5, bk_y - bk_h//2 - 14, bk_x + 5, bk_y - bk_h//2 - 4],
              fill=hex_col('AAAAAA'))

    # Buckle highlight (shine on silver)
    for i in range(6):
        a = max(0, 80 - i*12)
        d.line([(bk_x - bk_w//2 + 3 + i*2, bk_y - bk_h//2 + 3),
                (bk_x - bk_w//2 + 3 + i*2, bk_y - 5)],
               fill=(255,255,255,a), width=2)

    # Belt end loop (left of buckle)
    loop_w = 20
    d.rectangle([belt_x1 + 10, belt_y, belt_x1 + 10 + loop_w, belt_y + belt_h],
                fill=hex_col('1A0F05'))

    # Second belt pass (folded/coiled suggestion above and below main)
    # Upper coil arc
    for i in range(4):
        y_arc = belt_y - 60 - i*12
        x_arc_l = belt_x1 + 100 + i*20
        x_arc_r = cx + 80 - i*10
        d.arc([x_arc_l, y_arc, x_arc_r, y_arc+80],
              start=0, end=180, fill=hex_col('1A0F05'), width=max(2, belt_h//2 - i*4))

    # Lower coil
    for i in range(3):
        y_arc = belt_y + belt_h + 20 + i*10
        x_arc_l = cx - 60 + i*15
        x_arc_r = belt_x2 - 100 - i*20
        d.arc([x_arc_l, y_arc, x_arc_r, y_arc+70],
              start=180, end=360, fill=hex_col('1A0F05'), width=max(2, belt_h//2 - i*4))

    img = img.convert('RGB')
    img = add_noise(img, 4)
    save_jpg(img, path)

# ─── PRODUCT CARD: Sports Shoes ─────────────────────────────────────────────

def gen_sports_shoes_card(path):
    W, H = 800, 1000
    img = Image.new('RGB', (W, H), hex_col('FFFFFF'))
    bg = radial_gradient((W, H), hex_col('FFFFFF'), hex_col('F0F0F0'), center=(0.5, 0.45))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    cx = W//2 - 20
    # Sole bottom y
    sole_y = 760

    # === SHOE (side profile) ===
    # Outsole (thick rubber bottom)
    outsole_pts = [
        (cx - 220, sole_y),
        (cx + 240, sole_y),
        (cx + 260, sole_y - 20),
        (cx + 230, sole_y - 40),
        (cx - 180, sole_y - 40),
        (cx - 240, sole_y - 15),
    ]
    d.polygon(outsole_pts, fill=hex_col('1A1A1A'))

    # Midsole (white EVA)
    midsole_pts = [
        (cx - 220, sole_y - 40),
        (cx + 230, sole_y - 40),
        (cx + 240, sole_y - 70),
        (cx + 200, sole_y - 90),
        (cx - 190, sole_y - 90),
        (cx - 240, sole_y - 60),
    ]
    d.polygon(midsole_pts, fill=hex_col('EFEFEF'))

    # Midsole orange accent stripe
    stripe_pts = [
        (cx - 220, sole_y - 55),
        (cx + 220, sole_y - 55),
        (cx + 230, sole_y - 65),
        (cx - 215, sole_y - 65),
    ]
    d.polygon(stripe_pts, fill=hex_col('FF7202'))

    # Upper body of shoe
    upper_pts = [
        (cx - 190, sole_y - 90),    # heel bottom
        (cx - 230, sole_y - 160),   # heel top
        (cx - 160, sole_y - 240),   # ankle
        (cx - 80, sole_y - 290),    # tongue area
        (cx + 60, sole_y - 310),    # toe box top
        (cx + 230, sole_y - 240),   # toe tip top
        (cx + 250, sole_y - 170),   # toe tip front
        (cx + 240, sole_y - 90),    # toe bottom
        (cx - 190, sole_y - 90),
    ]
    d.polygon(upper_pts, fill=hex_col('F0F0F0'))

    # Upper dark panel (rear/heel counter)
    heel_pts = [
        (cx - 190, sole_y - 90),
        (cx - 230, sole_y - 160),
        (cx - 180, sole_y - 240),
        (cx - 100, sole_y - 275),
        (cx - 90, sole_y - 90),
    ]
    d.polygon(heel_pts, fill=hex_col('1A1A1A'))

    # Orange side swoosh
    swoosh_pts = [
        (cx - 60, sole_y - 100),
        (cx + 100, sole_y - 180),
        (cx + 230, sole_y - 160),
        (cx + 210, sole_y - 130),
        (cx + 80, sole_y - 155),
        (cx - 40, sole_y - 115),
    ]
    d.polygon(swoosh_pts, fill=hex_col('FF7202'))

    # Lace area
    lace_x = cx - 80
    lace_y = sole_y - 290
    lace_w = 100
    d.polygon([
        (lace_x, lace_y),
        (lace_x + lace_w, lace_y),
        (lace_x + lace_w - 10, lace_y + 90),
        (lace_x - 10, lace_y + 80),
    ], fill=hex_col('E0E0E0'))
    # Lace lines
    for i in range(5):
        y = lace_y + 15 + i * 15
        d.line([(lace_x + 5, y), (lace_x + lace_w - 5, y)],
               fill=hex_col('CCCCCC'), width=2)

    # Heel logo area
    d.ellipse([cx-220, sole_y-230, cx-160, sole_y-170], fill=hex_col('FF7202'))
    d.ellipse([cx-214, sole_y-224, cx-166, sole_y-176], fill=hex_col('1A1A1A'))

    # Toe box mesh texture lines
    for i in range(8):
        x0 = cx + 60 + i*18
        d.line([(x0, sole_y - 300), (x0 + 10, sole_y - 180)],
               fill=hex_col('D8D8D8'), width=1)

    # Ground shadow
    shadow_layer = Image.new('RGBA', (W, H), (0,0,0,0))
    sd = ImageDraw.Draw(shadow_layer)
    for i in range(25):
        a = max(0, 50 - i*2)
        sd.ellipse([cx - 230 + i*4, sole_y + 5 + i,
                    cx + 240 - i*4, sole_y + 25 + i*2], fill=(0,0,0,a))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, shadow_layer)

    img = img.convert('RGB')
    img = add_noise(img, 3)
    save_jpg(img, path)

# ─── PRODUCT CARD: Titan Watch ───────────────────────────────────────────────

def gen_titan_watch_card(path, dial_col='FFFFFF', strap_col='1A1A1A', is_edifice=False):
    W, H = 800, 1000
    img = Image.new('RGB', (W, H), hex_col('F8F8F8'))
    bg = radial_gradient((W, H), hex_col('FFFFFF'), hex_col('EBEBEB'), center=(0.5, 0.45))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    cx, cy = W//2, H//2 - 20
    case_r = 160  # watch case radius

    # -- Strap top (above case) --
    strap_w = 110
    strap_top_y = cy - case_r - 180
    strap_bot_y = cy - case_r + 10

    # Strap top segment
    d.rounded_rectangle([cx - strap_w//2, strap_top_y,
                          cx + strap_w//2, strap_bot_y],
                         radius=12, fill=hex_col(strap_col))
    # Strap texture lines
    for y in range(strap_top_y+10, strap_bot_y-10, 12):
        d.line([(cx-strap_w//2+8, y), (cx+strap_w//2-8, y)],
               fill=(255,255,255,25) if strap_col=='1A1A1A' else (0,0,0,25), width=1)

    # Strap buckle holes (top)
    for hy in range(strap_top_y+30, strap_top_y+90, 20):
        d.ellipse([cx-5, hy-3, cx+5, hy+3], fill=(0,0,0,80))

    # -- Strap bottom (below case) --
    strap2_top_y = cy + case_r - 10
    strap2_bot_y = cy + case_r + 200

    d.rounded_rectangle([cx - strap_w//2, strap2_top_y,
                          cx + strap_w//2, strap2_bot_y],
                         radius=12, fill=hex_col(strap_col))
    for y in range(strap2_top_y+10, strap2_bot_y-10, 12):
        d.line([(cx-strap_w//2+8, y), (cx+strap_w//2-8, y)],
               fill=(255,255,255,25) if strap_col=='1A1A1A' else (0,0,0,25), width=1)

    # Buckle (silver) on bottom strap
    bk_y = strap2_bot_y - 60
    d.rectangle([cx-strap_w//2-5, bk_y-15, cx+strap_w//2+5, bk_y+15],
                fill=hex_col('C8C8C8'), outline=hex_col('999999'), width=2)
    d.line([(cx, bk_y-18), (cx, bk_y+18)], fill=hex_col('AAAAAA'), width=4)

    # -- Case shadow --
    for i in range(15):
        a = max(0, 40 - i*3)
        d.ellipse([cx-case_r-i*2, cy-case_r-i*2, cx+case_r+i*2, cy+case_r+i*2],
                  fill=(0,0,0,a))

    # -- Watch case --
    if is_edifice:
        case_col = hex_col('C0C0C0')
        case_outline = hex_col('909090')
    else:
        case_col = hex_col('E8E8E8')
        case_outline = hex_col('CCCCCC')

    d.ellipse([cx-case_r-8, cy-case_r-8, cx+case_r+8, cy+case_r+8],
              fill=case_col, outline=case_outline, width=6)

    # Case bezel
    d.ellipse([cx-case_r, cy-case_r, cx+case_r, cy+case_r],
              fill=hex_col('D5D5D5') if not is_edifice else hex_col('B0B0B0'),
              outline=hex_col('BBBBBB'), width=5)

    if is_edifice:
        # Tachymeter bezel ring
        d.ellipse([cx-case_r+5, cy-case_r+5, cx+case_r-5, cy+case_r-5],
                  fill=hex_col('1A1A2E'), outline=hex_col('444444'), width=3)
        # Tick marks on bezel
        for angle in range(0, 360, 6):
            rad = math.radians(angle)
            r1, r2 = case_r - 8, case_r - 2
            x1 = cx + r1 * math.sin(rad)
            y1 = cy - r1 * math.cos(rad)
            x2 = cx + r2 * math.sin(rad)
            y2 = cy - r2 * math.cos(rad)
            d.line([(x1,y1),(x2,y2)], fill=hex_col('888888'), width=1)

    # -- Dial --
    dial_r = case_r - 18
    d.ellipse([cx-dial_r, cy-dial_r, cx+dial_r, cy+dial_r],
              fill=hex_col(dial_col), outline=hex_col('DDDDDD'), width=2)

    if is_edifice:
        # Blue dial
        dial_base = Image.new('RGBA', (W,H), (0,0,0,0))
        dd = ImageDraw.Draw(dial_base)
        dial_r2 = dial_r - 2
        dd.ellipse([cx-dial_r2, cy-dial_r2, cx+dial_r2, cy+dial_r2], fill=hex_col('0A1628'))
        # Subdials (3 chronograph subdials)
        for sub_angle, sub_label in [(90, 's'), (210, 'h'), (330, 'm')]:
            rad = math.radians(sub_angle)
            sr = 60
            sx = int(cx + sr * math.cos(math.radians(sub_angle)))
            sy = int(cy - sr * math.sin(math.radians(90 - sub_angle)))
            dd.ellipse([sx-28, sy-28, sx+28, sy+28], fill=hex_col('1A2A44'), outline=hex_col('334466'), width=2)
        img = img.convert('RGBA')
        img = Image.alpha_composite(img, dial_base)
        img = img.convert('RGB')
        d = ImageDraw.Draw(img, 'RGBA')

    # -- Hour markers --
    for i in range(12):
        angle = math.radians(i * 30)
        mr = dial_r - 15
        mx = cx + mr * math.sin(angle)
        my = cy - mr * math.cos(angle)
        if i % 3 == 0:
            d.ellipse([mx-6, my-6, mx+6, my+6],
                      fill=hex_col('333333') if dial_col=='FFFFFF' else hex_col('BBBBBB'))
        else:
            d.line([(mx-3, my-3), (mx+3, my+3)],
                   fill=hex_col('444444') if dial_col=='FFFFFF' else hex_col('888888'), width=2)

    # -- Hands --
    hand_col = hex_col('1A1A1A') if dial_col=='FFFFFF' else hex_col('FFFFFF')
    # Hour hand (pointing to ~10)
    hour_angle = math.radians(-60)
    hlen = dial_r * 0.52
    d.line([(cx, cy), (cx + hlen*math.sin(hour_angle), cy - hlen*math.cos(hour_angle))],
           fill=hand_col, width=7)
    # Minute hand (pointing to ~2)
    min_angle = math.radians(60)
    mlen = dial_r * 0.72
    d.line([(cx, cy), (cx + mlen*math.sin(min_angle), cy - mlen*math.cos(min_angle))],
           fill=hand_col, width=5)
    # Seconds hand (orange/red)
    sec_angle = math.radians(135)
    slen = dial_r * 0.82
    d.line([(cx, cy), (cx + slen*math.sin(sec_angle), cy - slen*math.cos(sec_angle))],
           fill=hex_col('FF7202'), width=2)
    # Center cap
    d.ellipse([cx-7, cy-7, cx+7, cy+7], fill=hex_col('333333'))
    d.ellipse([cx-4, cy-4, cx+4, cy+4], fill=hex_col('FF7202'))

    # Crown (right side)
    crown_x = cx + case_r + 8
    d.rectangle([crown_x, cy-12, crown_x+22, cy+12],
                fill=hex_col('DDDDDD'), outline=hex_col('AAAAAA'), width=2)
    for i in range(4):
        d.line([(crown_x, cy-8+i*4), (crown_x+22, cy-8+i*4)],
               fill=hex_col('BBBBBB'), width=1)

    # Case shine
    shine = Image.new('RGBA', (W,H), (0,0,0,0))
    sd = ImageDraw.Draw(shine)
    sd.ellipse([cx-case_r+10, cy-case_r+10, cx+10, cy+10], fill=(255,255,255,18))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, shine)

    img = img.convert('RGB')
    img = add_noise(img, 4)
    save_jpg(img, path)

# ─── BANNER: Hero Watch ──────────────────────────────────────────────────────

def gen_hero_watches_banner(path, portrait=False):
    if portrait:
        W, H = 810, 1440
    else:
        W, H = 1440, 810

    img = Image.new('RGB', (W, H), hex_col('050505'))
    d = ImageDraw.Draw(img, 'RGBA')

    # Dark dramatic background
    if portrait:
        bg = radial_gradient((W,H), hex_col('1A0E00'), hex_col('030303'), center=(0.5, 0.65))
    else:
        bg = radial_gradient((W,H), hex_col('1A0E00'), hex_col('030303'), center=(0.75, 0.6))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    # Rock/smoke texture suggestion - dark layered ellipses
    for i in range(30):
        rnd_x = random.randint(0, W)
        rnd_y = random.randint(H//2, H)
        rnd_r = random.randint(30, 180)
        alpha = random.randint(5, 20)
        d.ellipse([rnd_x-rnd_r, rnd_y-rnd_r//2, rnd_x+rnd_r, rnd_y+rnd_r//2],
                  fill=(20,10,0,alpha))

    # Golden/orange glow from bottom-left
    if portrait:
        glow_cx, glow_cy = int(W * 0.25), int(H * 0.75)
    else:
        glow_cx, glow_cy = int(W * 0.18), int(H * 0.85)

    glow_layer = Image.new('RGBA', (W,H), (0,0,0,0))
    gd = ImageDraw.Draw(glow_layer)
    for i in range(20):
        r_w = 300 + i*50
        r_h = 200 + i*35
        alpha = max(0, 55 - i*3)
        gd.ellipse([glow_cx - r_w, glow_cy - r_h, glow_cx + r_w, glow_cy + r_h],
                   fill=(255, 115, 2, alpha))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, glow_layer)
    img = img.convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')

    # Watch placement
    if portrait:
        watch_cx, watch_cy = W//2, int(H * 0.6)
        case_r = 200
    else:
        watch_cx = int(W * 0.72)
        watch_cy = int(H * 0.5)
        case_r = 220

    # Watch glow behind case
    glow2 = Image.new('RGBA', (W,H), (0,0,0,0))
    gd2 = ImageDraw.Draw(glow2)
    for i in range(15):
        r = case_r + 30 + i*18
        a = max(0, 40 - i*3)
        gd2.ellipse([watch_cx-r, watch_cy-r, watch_cx+r, watch_cy+r], fill=(255,115,2,a))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, glow2)
    img = img.convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')

    # Watch case outer
    d.ellipse([watch_cx-case_r-15, watch_cy-case_r-15,
               watch_cx+case_r+15, watch_cy+case_r+15],
              fill=hex_col('C8C8C8'), outline=hex_col('909090'), width=8)

    # Tachymeter bezel
    d.ellipse([watch_cx-case_r, watch_cy-case_r,
               watch_cx+case_r, watch_cy+case_r],
              fill=hex_col('1A1A1A'), outline=hex_col('555555'), width=4)

    # Tach tick marks
    for ang in range(0, 360, 5):
        rad = math.radians(ang)
        r1, r2 = case_r - 10, case_r - 2
        x1 = watch_cx + r1*math.sin(rad)
        y1 = watch_cy - r1*math.cos(rad)
        x2 = watch_cx + r2*math.sin(rad)
        y2 = watch_cy - r2*math.cos(rad)
        d.line([(x1,y1),(x2,y2)], fill=hex_col('666666'), width=1)

    # Inner dial
    dial_r = case_r - 25
    d.ellipse([watch_cx-dial_r, watch_cy-dial_r,
               watch_cx+dial_r, watch_cy+dial_r],
              fill=hex_col('060C1A'))

    # Subdials
    for sub_a, label in [(270, '30'), (150, '12'), (30, '60')]:
        rad = math.radians(sub_a)
        sr = 90
        sx = int(watch_cx + sr*math.sin(math.radians(sub_a)))
        sy = int(watch_cy - sr*math.cos(math.radians(sub_a)))
        sub_r = 42
        d.ellipse([sx-sub_r, sy-sub_r, sx+sub_r, sy+sub_r],
                  fill=hex_col('0F1824'), outline=hex_col('334466'), width=2)
        # subdial hand
        d.line([(sx, sy), (sx, sy-sub_r+10)], fill=hex_col('FFFFFF'), width=2)

    # Hour markers
    for i in range(12):
        angle = math.radians(i*30)
        mr = dial_r - 20
        mx = watch_cx + mr*math.sin(angle)
        my = watch_cy - mr*math.cos(angle)
        if i % 3 == 0:
            d.rectangle([mx-6, my-10, mx+6, my+10], fill=hex_col('FFFFFF'))
        else:
            d.rectangle([mx-3, my-7, mx+3, my+7], fill=hex_col('AAAAAA'))

    # Hands
    h_angle = math.radians(-55)
    hlen = dial_r * 0.5
    d.line([(watch_cx, watch_cy),
            (watch_cx+hlen*math.sin(h_angle), watch_cy-hlen*math.cos(h_angle))],
           fill=hex_col('FFFFFF'), width=8)
    m_angle = math.radians(50)
    mlen = dial_r * 0.72
    d.line([(watch_cx, watch_cy),
            (watch_cx+mlen*math.sin(m_angle), watch_cy-mlen*math.cos(m_angle))],
           fill=hex_col('FFFFFF'), width=5)
    s_angle = math.radians(160)
    slen = dial_r * 0.85
    d.line([(watch_cx, watch_cy),
            (watch_cx+slen*math.sin(s_angle), watch_cy-slen*math.cos(s_angle))],
           fill=hex_col('FF7202'), width=3)
    # Counterweight
    d.line([(watch_cx, watch_cy),
            (watch_cx - 30*math.sin(s_angle), watch_cy + 30*math.cos(s_angle))],
           fill=hex_col('FF7202'), width=4)
    d.ellipse([watch_cx-8, watch_cy-8, watch_cx+8, watch_cy+8], fill=hex_col('333333'))
    d.ellipse([watch_cx-5, watch_cy-5, watch_cx+5, watch_cy+5], fill=hex_col('FF7202'))

    # Crown
    crown_x = watch_cx + case_r + 12
    d.rectangle([crown_x, watch_cy-14, crown_x+28, watch_cy+14],
                fill=hex_col('CCCCCC'), outline=hex_col('999999'), width=2)
    for i in range(5):
        d.line([(crown_x+2, watch_cy-8+i*4), (crown_x+26, watch_cy-8+i*4)],
               fill=hex_col('AAAAAA'), width=1)

    # Strap (black)
    if portrait:
        strap_w = 130
        # top strap
        d.rounded_rectangle([watch_cx-strap_w//2, watch_cy-case_r-200,
                              watch_cx+strap_w//2, watch_cy-case_r+10],
                             radius=15, fill=hex_col('111111'))
        # bottom strap
        d.rounded_rectangle([watch_cx-strap_w//2, watch_cy+case_r-10,
                              watch_cx+strap_w//2, watch_cy+case_r+220],
                             radius=15, fill=hex_col('111111'))
    else:
        strap_w = 130
        d.rounded_rectangle([watch_cx-strap_w//2, watch_cy-case_r-220,
                              watch_cx+strap_w//2, watch_cy-case_r+10],
                             radius=15, fill=hex_col('111111'))
        d.rounded_rectangle([watch_cx-strap_w//2, watch_cy+case_r-10,
                              watch_cx+strap_w//2, watch_cy+case_r+240],
                             radius=15, fill=hex_col('111111'))

    # Reflection on dial
    shine = Image.new('RGBA', (W,H), (0,0,0,0))
    sd = ImageDraw.Draw(shine)
    sd.ellipse([watch_cx-dial_r+15, watch_cy-dial_r+15,
                watch_cx+15, watch_cy+15], fill=(255,255,255,12))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, shine)
    img = img.convert('RGB')

    # Light rays from glow
    ray_layer = Image.new('RGBA', (W,H), (0,0,0,0))
    rd = ImageDraw.Draw(ray_layer)
    for ang in range(0, 360, 20):
        rad = math.radians(ang)
        ray_len = random.randint(200, 450)
        end_x = int(glow_cx + ray_len*math.cos(rad))
        end_y = int(glow_cy + ray_len*math.sin(rad))
        rd.line([(glow_cx, glow_cy), (end_x, end_y)], fill=(255, 160, 50, 12), width=2)
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, ray_layer)
    img = img.convert('RGB')

    img = add_noise(img, 6)
    save_jpg(img, path)

# ─── BANNER: Gift ───────────────────────────────────────────────────────────

def gen_gift_banner(path):
    W, H = 1440, 810
    img = Image.new('RGB', (W,H), hex_col('0A0603'))
    bg = radial_gradient((W,H), hex_col('1A0E05'), hex_col('050300'), center=(0.5, 0.45))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    cx, cy = W//2, H//2

    # Sparkle effects (background)
    random.seed(42)
    sparkle_layer = Image.new('RGBA', (W,H), (0,0,0,0))
    sd = ImageDraw.Draw(sparkle_layer)
    for _ in range(80):
        sx = random.randint(0, W)
        sy = random.randint(0, H)
        sr = random.randint(1, 4)
        sa = random.randint(40, 150)
        sd.ellipse([sx-sr, sy-sr, sx+sr, sy+sr], fill=(255, 200, 80, sa))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, sparkle_layer)
    img = img.convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')

    # Gift box glow
    glow_layer = Image.new('RGBA', (W,H), (0,0,0,0))
    gd = ImageDraw.Draw(glow_layer)
    for i in range(20):
        r_w = 180 + i*30
        r_h = 160 + i*25
        alpha = max(0, 50 - i*2)
        gd.ellipse([cx-r_w, cy-r_h, cx+r_w, cy+r_h], fill=(210, 100, 20, alpha))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, glow_layer)
    img = img.convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')

    # -- Gift box --
    box_w, box_h = 360, 280
    box_x, box_y = cx - box_w//2, cy - box_h//2 + 20

    # Box shadow
    for i in range(12):
        a = max(0, 60 - i*5)
        d.rectangle([box_x+i*2, box_y+box_h, box_x+box_w-i, box_y+box_h+20+i*2], fill=(0,0,0,a))

    # Box body (dark deep red-brown)
    d.rectangle([box_x, box_y, box_x+box_w, box_y+box_h], fill=hex_col('3D1A08'))
    # Box side highlight
    d.rectangle([box_x+box_w-30, box_y, box_x+box_w, box_y+box_h], fill=hex_col('4A2010'))
    # Box bottom edge
    d.rectangle([box_x, box_y+box_h-20, box_x+box_w, box_y+box_h], fill=hex_col('2A0F05'))

    # Lid
    lid_h = 60
    d.rectangle([box_x-10, box_y-lid_h, box_x+box_w+10, box_y+10], fill=hex_col('4A1E08'))
    d.rectangle([box_x-10, box_y+5, box_x+box_w+10, box_y+15], fill=hex_col('2A0F05'))

    # Orange satin ribbon - vertical
    rib_cx = cx
    rib_w = 36
    # Top ribbon
    d.rectangle([rib_cx-rib_w//2, box_y-lid_h-10, rib_cx+rib_w//2, box_y+box_h+5],
                fill=hex_col('FF7202'))
    # Ribbon highlight
    d.rectangle([rib_cx-rib_w//2+6, box_y-lid_h-10, rib_cx-rib_w//2+14, box_y+box_h+5],
                fill=hex_col('FF9C4A'))

    # Orange satin ribbon - horizontal
    rib_y = cy - 15
    d.rectangle([box_x-10, rib_y-rib_w//2, box_x+box_w+10, rib_y+rib_w//2],
                fill=hex_col('FF7202'))
    d.rectangle([box_x-10, rib_y-rib_w//2+6, box_x+box_w+10, rib_y-rib_w//2+14],
                fill=hex_col('FF9C4A'))

    # Bow (top of box)
    bow_cx = cx
    bow_cy = box_y - lid_h + 10
    # Left loop
    bow_pts_l = [
        (bow_cx, bow_cy),
        (bow_cx - 60, bow_cy - 50),
        (bow_cx - 90, bow_cy - 20),
        (bow_cx - 50, bow_cy + 10),
    ]
    d.polygon(bow_pts_l, fill=hex_col('E06000'))
    # Right loop
    bow_pts_r = [
        (bow_cx, bow_cy),
        (bow_cx + 60, bow_cy - 50),
        (bow_cx + 90, bow_cy - 20),
        (bow_cx + 50, bow_cy + 10),
    ]
    d.polygon(bow_pts_r, fill=hex_col('FF7202'))
    # Bow center knot
    d.ellipse([bow_cx-16, bow_cy-16, bow_cx+16, bow_cy+16], fill=hex_col('FF8C20'))

    # Ribbon tails
    tail_pts_l = [(bow_cx-10, bow_cy+10), (bow_cx-50, bow_cy+70), (bow_cx-30, bow_cy+75)]
    d.polygon(tail_pts_l, fill=hex_col('E06000'))
    tail_pts_r = [(bow_cx+10, bow_cy+10), (bow_cx+50, bow_cy+70), (bow_cx+30, bow_cy+75)]
    d.polygon(tail_pts_r, fill=hex_col('FF7202'))

    # Golden sparkle stars (foreground)
    sparkle2 = Image.new('RGBA', (W,H), (0,0,0,0))
    s2d = ImageDraw.Draw(sparkle2)
    for _ in range(40):
        sx = random.randint(cx-400, cx+400)
        sy = random.randint(cy-300, cy+300)
        sr = random.randint(2, 8)
        sa = random.randint(100, 220)
        # 4-point star
        s2d.polygon([(sx, sy-sr), (sx+sr//3, sy-sr//3), (sx+sr, sy),
                     (sx+sr//3, sy+sr//3), (sx, sy+sr), (sx-sr//3, sy+sr//3),
                     (sx-sr, sy), (sx-sr//3, sy-sr//3)],
                    fill=(255, 210, 80, sa))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, sparkle2)
    img = img.convert('RGB')

    img = add_noise(img, 5)
    save_jpg(img, path)

# ─── BANNER: Promo Sunglasses ───────────────────────────────────────────────

def gen_promo_sunglasses_banner(path):
    W, H = 1440, 810
    img = Image.new('RGB', (W,H), hex_col('080808'))
    bg = radial_gradient((W,H), hex_col('180C00'), hex_col('040404'), center=(0.65, 0.5))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    cx, cy = W//2 + 150, H//2

    # Orange accent glow (left side)
    glow_layer = Image.new('RGBA', (W,H), (0,0,0,0))
    gd = ImageDraw.Draw(glow_layer)
    for i in range(18):
        rw = 200 + i*40
        rh = 150 + i*30
        alpha = max(0, 50 - i*3)
        gd.ellipse([0 - rw + 180, cy-rh, 180+rw, cy+rh], fill=(255,114,2, alpha))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, glow_layer)
    img = img.convert('RGB')
    d = ImageDraw.Draw(img, 'RGBA')

    # --- Large sunglasses (centered-right) ---
    sg_cx, sg_cy = cx, cy
    frame_w = 220  # half-width of each lens

    # Temples
    temple_len = 350
    # Left temple
    d.line([(sg_cx - frame_w - 28 - 145, sg_cy - 15),
            (sg_cx - frame_w - 28 - 145 - temple_len, sg_cy + 20)],
           fill=hex_col('1A1A1A'), width=16)
    # Right temple
    d.line([(sg_cx + frame_w + 28 + 145, sg_cy - 15),
            (sg_cx + frame_w + 28 + 145 + temple_len, sg_cy + 20)],
           fill=hex_col('1A1A1A'), width=16)

    # LEFT lens
    ll_cx = sg_cx - frame_w - 28
    ll_w, ll_h = 210, 150
    d.rounded_rectangle([ll_cx-ll_w//2, sg_cy-ll_h//2, ll_cx+ll_w//2, sg_cy+ll_h//2+15],
                         radius=30, fill=hex_col('0A0A0A'), outline=hex_col('1A1A1A'), width=10)
    # Lens orange tint reflection
    d.ellipse([ll_cx-80, sg_cy-55, ll_cx+30, sg_cy+10],
              fill=(255, 114, 2, 30))
    d.line([(ll_cx-70, sg_cy-50), (ll_cx-20, sg_cy-10)],
           fill=(255,255,255,50), width=8)
    d.line([(ll_cx-45, sg_cy-60), (ll_cx-10, sg_cy-35)],
           fill=(255,255,255,30), width=5)

    # RIGHT lens
    rl_cx = sg_cx + frame_w + 28
    d.rounded_rectangle([rl_cx-ll_w//2, sg_cy-ll_h//2, rl_cx+ll_w//2, sg_cy+ll_h//2+15],
                         radius=30, fill=hex_col('0A0A0A'), outline=hex_col('1A1A1A'), width=10)
    d.ellipse([rl_cx-80, sg_cy-55, rl_cx+30, sg_cy+10],
              fill=(255, 114, 2, 30))
    d.line([(rl_cx-70, sg_cy-50), (rl_cx-20, sg_cy-10)],
           fill=(255,255,255,50), width=8)

    # Bridge
    bridge_x1, bridge_x2 = sg_cx - 38, sg_cx + 38
    d.arc([bridge_x1-12, sg_cy-28, bridge_x2+12, sg_cy+28],
          start=200, end=340, fill=hex_col('1A1A1A'), width=12)

    # Hinge details
    for hx in [ll_cx - ll_w//2 + 5, rl_cx + ll_w//2 - 5]:
        d.ellipse([hx-10, sg_cy-28, hx+10, sg_cy-8], fill=hex_col('333333'))

    # Ground reflection (subtle)
    refl_layer = Image.new('RGBA', (W,H), (0,0,0,0))
    rd = ImageDraw.Draw(refl_layer)
    refl_y = sg_cy + ll_h//2 + 50
    for i in range(15):
        a = max(0, 20 - i*2)
        rd.ellipse([sg_cx - frame_w*2 - 220 + i*10, refl_y + i*2,
                    sg_cx + frame_w*2 + 220 - i*10, refl_y + 25 + i*3],
                   fill=(255,255,255,a))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, refl_layer)
    img = img.convert('RGB')

    img = add_noise(img, 5)
    save_jpg(img, path)

# ─── CATEGORY CARD: Hoodie ──────────────────────────────────────────────────

def gen_cat_hoodie(path):
    W, H = 800, 800
    bg_col = hex_col('F5EBE1')
    img = Image.new('RGB', (W,H), bg_col)
    # Warm cream bg
    bg = radial_gradient((W,H), hex_col('FDF5EE'), hex_col('EDE0D5'), center=(0.5, 0.4))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    cx = W//2
    # Hoodie — same as product card but scaled for square
    torso_top_w = 280
    torso_bot_w = 340
    torso_top_y = 180
    torso_bot_y = 700
    torso_points = [
        (cx - torso_top_w//2, torso_top_y),
        (cx + torso_top_w//2, torso_top_y),
        (cx + torso_bot_w//2, torso_bot_y),
        (cx - torso_bot_w//2, torso_bot_y),
    ]
    d.polygon(torso_points, fill=hex_col('181818'))

    # Hood
    hood_r = 120
    hood_cx = cx
    hood_cy = torso_top_y + 10
    d.ellipse([hood_cx-hood_r, hood_cy-hood_r-50, hood_cx+hood_r, hood_cy+hood_r-15],
              fill=hex_col('181818'))
    d.ellipse([hood_cx-50, hood_cy-85, hood_cx+50, hood_cy+15], fill=hex_col('242424'))

    # Collar
    d.ellipse([cx-80, torso_top_y-15, cx+80, torso_top_y+55], fill=hex_col('111111'))

    # Drawstrings
    for side in [-1, 1]:
        d.line([(cx+side*25, torso_top_y+50), (cx+side*50, torso_top_y+160)],
               fill=hex_col('888888'), width=3)
        d.ellipse([(cx+side*50)-5, (torso_top_y+160)-5, (cx+side*50)+5, (torso_top_y+160)+5],
                  fill=hex_col('999999'))

    # Sleeves
    l_sl = [(cx-torso_top_w//2, torso_top_y+55), (cx-torso_top_w//2-90, torso_top_y+90),
            (cx-torso_top_w//2-120, torso_top_y+290), (cx-torso_top_w//2-50, torso_top_y+325),
            (cx-torso_top_w//2, torso_top_y+165)]
    d.polygon(l_sl, fill=hex_col('161616'))
    r_sl = [(cx+torso_top_w//2, torso_top_y+55), (cx+torso_top_w//2+90, torso_top_y+90),
            (cx+torso_top_w//2+120, torso_top_y+290), (cx+torso_top_w//2+50, torso_top_y+325),
            (cx+torso_top_w//2, torso_top_y+165)]
    d.polygon(r_sl, fill=hex_col('161616'))

    # Pocket
    d.polygon([(cx-90, torso_top_y+285), (cx+90, torso_top_y+285),
               (cx+80, torso_top_y+390), (cx-80, torso_top_y+390)],
              fill=hex_col('121212'))
    d.line([(cx, torso_top_y+290), (cx, torso_top_y+385)], fill=hex_col('282828'), width=2)

    # Emblem
    emb_cx, emb_cy = cx-80, torso_top_y+100
    d.polygon([(emb_cx, emb_cy-16), (emb_cx+12, emb_cy-7), (emb_cx+12, emb_cy+7),
               (emb_cx, emb_cy+16), (emb_cx-12, emb_cy+7), (emb_cx-12, emb_cy-7)],
              fill=hex_col('FF7202'))

    # Cast shadow
    shadow = Image.new('RGBA', (W,H), (0,0,0,0))
    sd = ImageDraw.Draw(shadow)
    for i in range(15):
        a = max(0, 35 - i*2)
        sd.ellipse([cx-180+i*5, torso_bot_y+5+i, cx+180-i*5, torso_bot_y+35+i*2],
                   fill=(0,0,0,a))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, shadow)
    img = img.convert('RGB')
    img = add_noise(img, 4)
    save_jpg(img, path)

# ─── CATEGORY CARD: Sports ──────────────────────────────────────────────────

def gen_cat_sports(path):
    W, H = 800, 800
    img = Image.new('RGB', (W,H), hex_col('F5EBE1'))
    bg = radial_gradient((W,H), hex_col('FDF5EE'), hex_col('EDE0D5'), center=(0.5, 0.45))
    img.paste(bg)
    d = ImageDraw.Draw(img, 'RGBA')

    cx = W//2 - 10
    sole_y = 650

    # Outsole
    d.polygon([(cx-200, sole_y), (cx+220, sole_y), (cx+240, sole_y-18),
               (cx+210, sole_y-36), (cx-165, sole_y-36), (cx-220, sole_y-14)],
              fill=hex_col('1A1A1A'))

    # Midsole
    d.polygon([(cx-200, sole_y-36), (cx+210, sole_y-36), (cx+220, sole_y-62),
               (cx+185, sole_y-80), (cx-175, sole_y-80), (cx-220, sole_y-55)],
              fill=hex_col('EFEFEF'))

    # Orange stripe
    d.polygon([(cx-200, sole_y-50), (cx+200, sole_y-50),
               (cx+208, sole_y-60), (cx-205, sole_y-60)],
              fill=hex_col('FF7202'))

    # Upper body
    d.polygon([(cx-175, sole_y-80), (cx-215, sole_y-145), (cx-145, sole_y-220),
               (cx-70, sole_y-265), (cx+55, sole_y-280), (cx+215, sole_y-215),
               (cx+230, sole_y-155), (cx+220, sole_y-80)],
              fill=hex_col('F0F0F0'))

    # Heel counter (dark)
    d.polygon([(cx-175, sole_y-80), (cx-215, sole_y-145), (cx-165, sole_y-220),
               (cx-85, sole_y-250), (cx-80, sole_y-80)],
              fill=hex_col('1A1A1A'))

    # Swoosh
    d.polygon([(cx-55, sole_y-90), (cx+95, sole_y-165), (cx+215, sole_y-148),
               (cx+200, sole_y-120), (cx+75, sole_y-142), (cx-35, sole_y-105)],
              fill=hex_col('FF7202'))

    # Lace area
    d.polygon([(cx-75, sole_y-265), (cx+30, sole_y-280), (cx+20, sole_y-180),
               (cx-80, sole_y-170)], fill=hex_col('E0E0E0'))
    for i in range(5):
        y = sole_y-258+i*18
        d.line([(cx-70, y), (cx+25, y)], fill=hex_col('C8C8C8'), width=2)

    # Heel logo
    d.ellipse([cx-205, sole_y-215, cx-150, sole_y-160], fill=hex_col('FF7202'))
    d.ellipse([cx-199, sole_y-209, cx-156, sole_y-166], fill=hex_col('1A1A1A'))

    # Ground shadow
    shadow = Image.new('RGBA', (W,H), (0,0,0,0))
    sd = ImageDraw.Draw(shadow)
    for i in range(20):
        a = max(0, 45 - i*2)
        sd.ellipse([cx-220+i*4, sole_y+5+i, cx+230-i*4, sole_y+22+i*2], fill=(0,0,0,a))
    img = img.convert('RGBA')
    img = Image.alpha_composite(img, shadow)
    img = img.convert('RGB')
    img = add_noise(img, 3)
    save_jpg(img, path)

# ─── MAIN ───────────────────────────────────────────────────────────────────

PROD = r'd:\Projects\LookTop\design-previews\assets\products'
BANN = r'd:\Projects\LookTop\design-previews\assets\banners'
CATS = r'd:\Projects\LookTop\design-previews\assets\categories'

print("Generating LookTop design images...")

# Products
gen_hoodie_card(os.path.join(PROD, 'plp_hoodie_card.jpg'))
gen_sunglasses_card(os.path.join(PROD, 'plp_sunglasses_card.jpg'))
gen_belt_card(os.path.join(PROD, 'plp_belt_card.jpg'))
gen_sports_shoes_card(os.path.join(PROD, 'plp_sports_shoes_card.jpg'))
gen_titan_watch_card(os.path.join(PROD, 'plp_titan_card_v2.jpg'), dial_col='FFFFFF', strap_col='1A1A1A')
gen_titan_watch_card(os.path.join(PROD, 'plp_casio_edifice_card.jpg'), dial_col='0A1628', strap_col='C0C0C0', is_edifice=True)

# Banners
gen_hero_watches_banner(os.path.join(BANN, 'hero_watches_banner.jpg'), portrait=False)
gen_hero_watches_banner(os.path.join(BANN, 'hero_watches_mobile.jpg'), portrait=True)
gen_gift_banner(os.path.join(BANN, 'trending_gift_banner.jpg'))
gen_promo_sunglasses_banner(os.path.join(BANN, 'promo_sunglasses_banner.jpg'))

# Categories
gen_cat_hoodie(os.path.join(CATS, 'cat_card_hoodies.jpg'))
gen_cat_sports(os.path.join(CATS, 'cat_card_sports.jpg'))

print("\nAll images generated successfully!")
