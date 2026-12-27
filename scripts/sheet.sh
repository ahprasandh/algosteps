#!/usr/bin/env bash
# Render every step of a lesson into one contact-sheet PNG.
# Usage: bash scripts/sheet.sh <slug> [outDir]   (needs: node, python3 with cairosvg + Pillow)
set -e
SLUG="$1"; OUT="${2:-/tmp/snap}"
DIR="$(cd "$(dirname "$0")/.." && pwd)"
rm -f "$OUT/$SLUG"-*.svg "$OUT/$SLUG"-*.png
node "$DIR/scripts/snapshot.mjs" "$SLUG" "$OUT" > /dev/null
python3 - "$OUT" "$SLUG" <<'PY'
import sys, glob, cairosvg
from PIL import Image, ImageDraw
out, slug = sys.argv[1], sys.argv[2]
files = sorted(glob.glob(f"{out}/{slug}-*.svg"))
ims = []
for f in files:
    p = f[:-4] + ".png"
    cairosvg.svg2png(url=f, write_to=p, output_width=640)
    ims.append(Image.open(p).convert("RGB"))
w = max(i.width for i in ims); h = max(i.height for i in ims)
cols = 2; rows = (len(ims) + 1) // 2
sheet = Image.new("RGB", (cols * w, rows * h), "white")
d = ImageDraw.Draw(sheet)
for k, im in enumerate(ims):
    x, y = (k % cols) * w, (k // cols) * h
    sheet.paste(im, (x, y)); d.rectangle([x, y, x + w - 1, y + h - 1], outline="#999")
    d.text((x + 8, y + 6), f"step {k+1}", fill="black")
sheet.save(f"{out}/{slug}-sheet.png")
print(f"{out}/{slug}-sheet.png")
PY
