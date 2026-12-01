"""Generează variantele web ale desenelor din desene/*.png și *.jpg, lângă original:

    1.webp       mărimea originală (pentru imaginea mărită din galerie)
    1-400.webp   400 px lățime   (grila, pe ecrane obișnuite)
    1-800.webp   800 px lățime   (grila, pe ecrane dense / retina)
    + aceleași în .avif, dacă Pillow știe AVIF (Pillow >= 11.2: pip install -U pillow)

Variantele mai late decât originalul nu se fac (nu mărim pozele).
build.js le găsește singur și scrie srcset/sizes în galerie.

Rulare:  python3 tools/webp.py      (are nevoie de Pillow: pip install pillow)"""
import glob, os
from PIL import Image

WIDTHS = (400, 800)
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "desene")

Image.init()
AVIF = ".avif" in Image.registered_extensions()
if not AVIF:
    print("(fără AVIF: Pillow-ul instalat nu știe AVIF; actualizează cu  pip install -U pillow  ca să le generezi)")

def fresh(dst, src):
    return os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src)

def save(im, dst, fmt):
    if fmt == "WEBP":
        im.save(dst, "WEBP", quality=86, method=6)
    else:
        im.save(dst, "AVIF", quality=70, speed=4)

for src in sorted(glob.glob(os.path.join(root, "*.png")) + glob.glob(os.path.join(root, "*.jp*g"))):
    base = os.path.splitext(src)[0]
    im = Image.open(src)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        if im.getextrema()[3][0] == 255:      # transparență nefolosită -> RGB, fișier mai mic
            im = im.convert("RGB")
    else:
        im = im.convert("RGB")
    sizes = [(None, im)] + [(w, im.resize((w, round(im.height * w / im.width)), Image.LANCZOS))
                            for w in WIDTHS if w < im.width]
    formats = [("WEBP", ".webp")] + ([("AVIF", ".avif")] if AVIF else [])
    made = []
    for w, version in sizes:
        for fmt, ext in formats:
            dst = base + (f"-{w}" if w else "") + ext
            if fresh(dst, src):
                continue
            save(version, dst, fmt)
            made.append(f"{os.path.basename(dst)} {os.path.getsize(dst) // 1024} KB")
    if made:
        print(f"{os.path.basename(src)}: " + ", ".join(made))
