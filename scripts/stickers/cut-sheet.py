#!/usr/bin/env python3
"""Zerlegt ein Stickerblatt (PNG mit transparentem Hintergrund) in Einzelsticker.

Jeder zusammenhängende Sticker (inkl. weißer Kontur) wird freigestellt, auf ein
Quadrat gesetzt und als 512x512-WebP gespeichert, in Lesereihenfolge
nummeriert (00.webp, 01.webp, ...). Danach umbenennen in NN-kuerzel.webp,
die Titelkachel in pack-logo.webp.

  pip install pillow numpy scipy
  python cut-sheet.py blatt.png ausgabe/ --rows 4
"""
import argparse, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ap = argparse.ArgumentParser()
ap.add_argument("sheet")
ap.add_argument("out")
ap.add_argument("--rows", type=int, default=4, help="Zeilen im Blatt (für die Reihenfolge)")
ap.add_argument("--size", type=int, default=512)
a = ap.parse_args()

img = np.array(Image.open(a.sheet).convert("RGBA"))
mask = img[..., 3] > 16
labels, n = nd.label(mask)
row_h = img.shape[0] / a.rows

parts = []
for i, sl in enumerate(nd.find_objects(labels), start=1):
    if mask[sl].sum() < 2000:  # Staub/Artefakte ignorieren
        continue
    parts.append((int(((sl[0].start + sl[0].stop) / 2) // row_h), sl[1].start, i, sl))
parts.sort()

os.makedirs(a.out, exist_ok=True)
for idx, (_, _, label, (ys, xs)) in enumerate(parts):
    crop = img[ys, xs].copy()
    crop[..., 3] = np.where(labels[ys, xs] == label, crop[..., 3], 0)
    h, w = crop.shape[:2]
    side = max(h, w) + 16
    canvas = np.zeros((side, side, 4), np.uint8)
    canvas[(side - h) // 2:(side - h) // 2 + h, (side - w) // 2:(side - w) // 2 + w] = crop
    out = Image.fromarray(canvas).resize((a.size, a.size), Image.LANCZOS)
    out.save(os.path.join(a.out, f"{idx:02d}.webp"), "WEBP", quality=90, method=6)
print(len(parts), "Sticker gespeichert")
