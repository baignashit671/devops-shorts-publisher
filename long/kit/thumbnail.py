#!/usr/bin/env python3
"""1280x720 long-form thumbnail: a rendered frame + 2-4 huge words (one yellow), dark gradient behind the text.
usage: python3 thumbnail.py <frame.jpg> "<TEXT with *YELLOW word>" <out.jpg> [--side left|right] [--font Inter-Black.otf]
Keep the text 2-4 words that ADD to the title (don't repeat it). The face/subject of the frame stays on the other side."""
import sys, argparse
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
ap = argparse.ArgumentParser(); ap.add_argument('frame'); ap.add_argument('text'); ap.add_argument('out')
ap.add_argument('--side', default='left'); ap.add_argument('--font', default='fonts/Inter-Black.otf'); a = ap.parse_args()
im = Image.open(a.frame).convert('RGB').resize((1280, 720), Image.LANCZOS)
im = ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.25)).enhance(1.12)
grad = Image.new('L', (1280, 1), 0)
for x in range(1280):
    k = (1 - x / 760) if a.side == 'left' else (x - 520) / 760
    grad.putpixel((x, 0), int(205 * max(0, min(1, k))))
im.paste(Image.new('RGB', im.size, (8, 10, 16)), (0, 0), grad.resize((1280, 720)))
d = ImageDraw.Draw(im)
words = a.text.split(); lines, cur = [], []
for w in words:
    cur.append(w)
    if len(' '.join(x.strip('*') for x in cur)) >= 9: lines.append(cur); cur = []
if cur: lines.append(cur)
size = 150 if len(lines) <= 2 else 118
font = ImageFont.truetype(a.font, size)
lh = int(size * 1.02); y = (720 - lh * len(lines)) // 2
for ln in lines:
    widths = [d.textlength(w.strip('*').upper() + ' ', font=font) for w in ln]
    x = 60 if a.side == 'left' else 1280 - 60 - sum(widths)
    for w, wd in zip(ln, widths):
        t = w.strip('*').upper(); col = (255, 212, 59) if w.startswith('*') else (255, 255, 255)
        d.text((x, y), t, font=font, fill=col, stroke_width=10, stroke_fill=(10, 10, 14)); x += wd
    y += lh
im.save(a.out, quality=90); print('thumbnail:', a.out)
