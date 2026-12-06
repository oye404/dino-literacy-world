#!/usr/bin/env python3
"""
Process raw generated illustrations into game-ready optimized assets:
- Scene backgrounds -> public/assets/scenes/*.webp
- Dinosaur sprites (pure white bg) -> flood-fill background removal with soft edge anti-aliasing -> public/assets/dinos/*.png
"""

from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "raw_assets"
RAW_CHARS = RAW_DIR / "chars"
OUT_SCENES = ROOT / "public" / "assets" / "scenes"
OUT_DINOS = ROOT / "public" / "assets" / "dinos"
OUT_CHARS = ROOT / "public" / "assets" / "chars"


def remove_white_bg_floodfill(img: Image.Image, threshold: int = 238, soft_band: int = 24) -> Image.Image:
    """
    Flood-fill from the image border to remove outer white background while preserving
    any white highlights/eyes/horns inside the dinosaur silhouette.
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    pixels = rgba.load()

    def is_bg_candidate(r: int, g: int, b: int) -> bool:
        # High luminance and low saturation => near-white background
        min_c = min(r, g, b)
        max_c = max(r, g, b)
        return min_c >= threshold and (max_c - min_c) <= 28

    visited = bytearray(w * h)
    bg_mask = bytearray(w * h)
    q = deque()

    # Seed from all 4 borders
    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if not visited[idx]:
                visited[idx] = 1
                r, g, b, _ = pixels[x, y]
                if is_bg_candidate(r, g, b):
                    bg_mask[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx]:
                visited[idx] = 1
                r, g, b, _ = pixels[x, y]
                if is_bg_candidate(r, g, b):
                    bg_mask[idx] = 1
                    q.append((x, y))

    # BFS flood fill
    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not visited[nidx]:
                    visited[nidx] = 1
                    r, g, b, _ = pixels[nx, ny]
                    if is_bg_candidate(r, g, b):
                        bg_mask[nidx] = 1
                        q.append((nx, ny))

    # Apply transparency to background + soft feather on boundary pixels
    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if bg_mask[idx]:
                pixels[x, y] = (255, 255, 255, 0)
            else:
                # Check if touching background for gentle anti-aliasing of light halo
                touches_bg = False
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and bg_mask[ny * w + nx]:
                        touches_bg = True
                        break
                if touches_bg:
                    r, g, b, a = pixels[x, y]
                    min_c = min(r, g, b)
                    max_c = max(r, g, b)
                    if min_c >= (threshold - soft_band) and (max_c - min_c) <= 35:
                        # Fade white fringe smoothly
                        ratio = (threshold - min_c) / float(soft_band)
                        new_a = max(0, min(255, int(255 * ratio)))
                        pixels[x, y] = (r, g, b, new_a)

    # Crop to non-transparent bounding box with small padding
    bbox = rgba.getbbox()
    if bbox:
        pad = 12
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(w, bbox[2] + pad)
        y1 = min(h, bbox[3] + pad)
        rgba = rgba.crop((x0, y0, x1, y1))

    # Resize to crisp 512px max dimension for fast loading & smooth GPU textures
    rgba.thumbnail((560, 560), Image.Resampling.LANCZOS)
    return rgba


def process_scenes():
    OUT_SCENES.mkdir(parents=True, exist_ok=True)
    for name in (
        "island-map",
        "zone-forest",
        "zone-volcano",
        "zone-bay",
        "zone-grassland",
        "zone-rainbow",
        "zone-tribe",
        "zone-starforest",
    ):
        src = RAW_DIR / f"{name}.png"
        if not src.exists():
            print(f"[skip] missing {src}")
            continue
        img = Image.open(src).convert("RGB")
        img.thumbnail((1600, 1000), Image.Resampling.LANCZOS)
        dst = OUT_SCENES / f"{name}.webp"
        img.save(dst, "WEBP", quality=86, method=6)
        print(f"[scene] {src.name} -> {dst.relative_to(ROOT)} ({img.size}, {dst.stat().st_size // 1024} KB)")


def process_dinos():
    OUT_DINOS.mkdir(parents=True, exist_ok=True)
    for src in sorted(RAW_DIR.glob("dino-*.png")):
        img = Image.open(src)
        cut = remove_white_bg_floodfill(img)
        dst = OUT_DINOS / f"{src.stem}.webp"
        cut.save(dst, "WEBP", quality=90, lossless=False)
        print(f"[dino]  {src.name} -> {dst.relative_to(ROOT)} ({cut.size}, {dst.stat().st_size // 1024} KB)")


def process_chars():
    if not RAW_CHARS.exists():
        return
    OUT_CHARS.mkdir(parents=True, exist_ok=True)
    for src in sorted(RAW_CHARS.glob("char-*.*")):
        if src.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            continue
        img = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        cropped = ImageOps.fit(img, (480, 360), method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))
        dst = OUT_CHARS / f"{src.stem}.webp"
        cropped.save(dst, "WEBP", quality=86, method=6)
        print(f"[char]  {src.name} -> {dst.relative_to(ROOT)} ({cropped.size}, {dst.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    process_scenes()
    process_dinos()
    process_chars()
