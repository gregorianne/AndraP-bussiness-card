"""Convertește desene/*.png și *.jpg în .webp (mult mai mici), lângă original.
Rulare:  python3 tools/webp.py      (are nevoie de Pillow: pip install pillow)"""
import glob, os
from PIL import Image

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "desene")
for src in sorted(glob.glob(os.path.join(root, "*.png")) + glob.glob(os.path.join(root, "*.jp*g"))):
    dst = os.path.splitext(src)[0] + ".webp"
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
        continue
    im = Image.open(src)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        if im.getextrema()[3][0] == 255:      # transparență nefolosită -> RGB, fișier mai mic
            im = im.convert("RGB")
    else:
        im = im.convert("RGB")
    im.save(dst, "WEBP", quality=86, method=6)
    print(f"{os.path.basename(src)}: {os.path.getsize(src)//1024} KB -> {os.path.getsize(dst)//1024} KB")
