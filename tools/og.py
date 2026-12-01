"""Generează imaginile de previzualizare la share (Open Graph): og-ro.png și og-en.png, 1200x630.
Textele (salutul, numele, descrierea) vin din content.js.

Rulare (din folderul proiectului):   python3 tools/og.py
Are nevoie de Pillow (pip install pillow) și de node (pentru a citi content.js).
Rulează-l din nou când schimbi numele sau descrierea (lead) din content.js."""
import json, math, os, random, subprocess
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 1200, 630

PAPER = (0xF6, 0xEF, 0xB9); INK = (0x1D, 0x2C, 0x5B); BLUE = (0x3A, 0x63, 0xB0)
GOLD = (0xC7, 0x95, 0x2F); MINT = (0xBD, 0xE6, 0xD2)
PALETTE = ["#BDE6D2", "#3A63B0", "#F0B8C6", "#F2A63E", "#E8765E", "#5E9C70", "#7F70B8", "#F6EFB9", "#DCEFE5", "#1D2C5B"]

# ---------- textele din content.js ----------
SITE = json.loads(subprocess.check_output(
    ["node", "-e", "const vm=require('vm'),fs=require('fs');const s={window:{}};"
     "vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),s);process.stdout.write(JSON.stringify(s.window.SITE))",
     os.path.join(ROOT, "content.js")]))

# ---------- font: Fraunces e împărțit în 2 fișiere (latin / latin-ext: ă ș ț), alegem per literă ----------
def font(italic, size, weight, opsz=144):
    pre = "fraunces-italic-" if italic else "fraunces-"
    out = []
    for sub in ("latin", "latin-ext"):
        f = ImageFont.truetype(os.path.join(ROOT, "fonts", pre + sub + ".woff2"), size)
        f.set_variation_by_axes([opsz, weight])
        out.append(f)
    return out

def is_latin(ch):
    c = ord(ch)
    return c <= 0xFF or c in (0x131, 0x152, 0x153) or 0x2000 <= c <= 0x206F

def runs(text):
    cur, buf = None, ""
    for ch in text:
        k = 0 if is_latin(ch) else 1
        if cur is not None and k != cur:
            yield cur, buf; buf = ""
        cur = k; buf += ch
    if buf: yield cur, buf

def width(fonts, text):
    return sum(fonts[k].getlength(t) for k, t in runs(text))

def draw_text(d, xy, text, fonts, fill):
    x, y = xy
    for k, t in runs(text):
        d.text((x, y), t, font=fonts[k], fill=fill)
        x += fonts[k].getlength(t)

def wrap(text, fonts, maxw):
    lines, line = [], ""
    for word in text.split():
        test = (line + " " + word).strip()
        if width(fonts, test) <= maxw or not line:
            line = test
        else:
            lines.append(line); line = word
    if line: lines.append(line)
    return lines

# ---------- panglica patchwork din dreapta (ca pe site) ----------
def ribbon(img):
    rnd = random.Random(20260)
    tex = Image.new("RGB", (W, H), MINT)
    g = ImageDraw.Draw(tex)
    cell = 62
    for y in range(-cell, H + cell, int(cell * .8)):
        for x in range(820, W + cell, int(cell * .8)):
            cx, cy = x + rnd.random() * cell * .5, y + rnd.random() * cell * .5
            s = cell * (.7 + rnd.random() * .7); a = math.radians(rnd.random() * 60 - 30)
            pts = [(cx + math.cos(a + t) * s * .707, cy + math.sin(a + t) * s * .707)
                   for t in (math.pi / 4, 3 * math.pi / 4, 5 * math.pi / 4, 7 * math.pi / 4)]
            g.polygon(pts, fill=rnd.choice(PALETTE), outline=PAPER, width=2)
            q = rnd.random()
            if q < .35:   # floare
                c1, c2, r = rnd.choice(PALETTE), rnd.choice(PALETTE), s * .28
                for i in range(5):
                    t = i * 2 * math.pi / 5
                    px, py = cx + math.cos(t) * r * .55, cy + math.sin(t) * r * .55
                    g.ellipse([px - r * .42, py - r * .42, px + r * .42, py + r * .42], fill=c1)
                g.ellipse([cx - r * .3, cy - r * .3, cx + r * .3, cy + r * .3], fill=c2)
    # forma panglicii: bandă unduită
    mask = Image.new("L", (W, H), 0)
    m = ImageDraw.Draw(mask)
    ys = list(range(-10, H + 11, 6))
    cxs = [1005 + 55 * math.sin(y / 120) + 18 * math.sin(y / 47 + 1) for y in ys]
    hws = [118 + 22 * math.sin(y / 90 + 2) for y in ys]
    left = [(c - h, y) for c, h, y in zip(cxs, hws, ys)]
    right = [(c + h, y) for c, h, y in zip(cxs, hws, ys)]
    m.polygon(left + right[::-1], fill=255)
    img.paste(tex, (0, 0), mask)
    d = ImageDraw.Draw(img)
    for side, off in ((left, -10), (right, 10), (left, -24), (right, 24)):
        d.line([(x + off, y) for x, y in side], fill=GOLD, width=2)

def make(lang):
    T = SITE[lang]
    name = " ".join(SITE["name"].split())
    img = Image.new("RGB", (W, H), PAPER)
    ribbon(img)
    d = ImageDraw.Draw(img)
    x = 90
    hi_f, name_f, lead_f, url_f = font(True, 46, 400), font(False, 138, 600), font(False, 36, 400, 24), font(False, 26, 400, 14)
    # salut + nume
    draw_text(d, (x, 120), T["hi"], hi_f, BLUE)
    draw_text(d, (x, 172), name, name_f, INK)
    # descrierea, într-o casetă cu chenar auriu dublu
    lines = wrap(T["lead"], lead_f, 600)[:3]
    lh = 50; pad = 30
    bw = max(width(lead_f, l) for l in lines) + 2 * pad
    by = 372; bh = len(lines) * lh + 2 * pad - 8
    d.rounded_rectangle([x, by, x + bw, by + bh], radius=30, fill=(250, 246, 220), outline=GOLD, width=2)
    d.rounded_rectangle([x - 8, by - 8, x + bw + 8, by + bh + 8], radius=36, outline=(222, 196, 128), width=1)
    for i, l in enumerate(lines):
        draw_text(d, (x + pad, by + pad - 4 + i * lh), l, lead_f, INK)
    # adresa site-ului, jos
    url = SITE.get("siteUrl", "").replace("https://", "").rstrip("/")
    if url:
        draw_text(d, (x, H - 62), url, url_f, GOLD)
    out = os.path.join(ROOT, f"og-{lang}.png")
    img.save(out, optimize=True)
    print(f"og-{lang}.png  {os.path.getsize(out) // 1024} KB")

for lang in ("ro", "en"):
    make(lang)
