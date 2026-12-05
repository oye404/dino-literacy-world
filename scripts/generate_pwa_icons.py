#!/usr/bin/env python3
"""Generate high-craft opaque iOS/iPadOS & PWA icons for 《恐龙世界识字游戏》.

Composites a warm sunlit zoom-in of the island map backdrop with the friendly
storybook triceratops centered in a glowing cream-gold circular medallion.
All outputs are saved as solid opaque RGB PNGs (no transparency, which iOS
would otherwise render as black on Home Screen icons).
"""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ISLAND_PATH = ROOT / "public" / "assets" / "scenes" / "island-map.webp"
DINO_PATH = ROOT / "public" / "assets" / "dinos" / "dino-triceratops.webp"
OUT_DIR = ROOT / "public" / "icons"

CANVAS_SIZE = 1024

ICON_SPECS: list[tuple[str, int, bool]] = [
    ("apple-touch-icon-180.png", 180, False),
    ("apple-touch-icon-167.png", 167, False),
    ("apple-touch-icon-152.png", 152, False),
    ("icon-192.png", 192, False),
    ("icon-512.png", 512, False),
    ("icon-maskable-512.png", 512, True),
]


def make_radial_glow(size: int, center: tuple[float, float], radius: float, color: tuple[int, int, int], max_alpha: int, power: float = 2.0) -> Image.Image:
    """Create a smooth radial gradient RGBA image."""
    cx, cy = center
    # Compute at 1/4 scale then upscale with bicubic for smoothness & speed
    small = size // 4
    scx, scy = cx / 4.0, cy / 4.0
    sr = max(radius / 4.0, 1.0)

    alpha_img = Image.new("L", (small, small), 0)
    px = alpha_img.load()
    for y in range(small):
        dy = y - scy
        dy2 = dy * dy
        for x in range(small):
            dx = x - scx
            dist = math.sqrt(dx * dx + dy2) / sr
            if dist < 1.0:
                val = ((1.0 - dist) ** power) * max_alpha
                px[x, y] = int(round(val))

    alpha_full = alpha_img.resize((size, size), Image.Resampling.BICUBIC)
    layer = Image.new("RGBA", (size, size), (*color, 0))
    layer.putalpha(alpha_full)
    return layer


def build_backdrop(island: Image.Image, size: int, maskable: bool) -> Image.Image:
    """Build a warm sunlit zoomed-in island backdrop (opaque RGBA)."""
    w, h = island.size
    # Zoom into the lush central heart of the island (forest, snow peak, volcano, sunny bay)
    crop_side = int(h * (0.96 if maskable else 0.90))
    cx = int(w * 0.50)
    cy = int(h * 0.49)
    left = max(0, min(w - crop_side, cx - crop_side // 2))
    top = max(0, min(h - crop_side, cy - crop_side // 2))

    cropped = island.crop((left, top, left + crop_side, top + crop_side)).convert("RGBA")
    bg = cropped.resize((size, size), Image.Resampling.LANCZOS)

    # Gentle storybook depth-of-field blur + warm sunlight vibrancy
    bg = bg.filter(ImageFilter.GaussianBlur(radius=size * 0.0055))
    bg = ImageEnhance.Color(bg).enhance(1.12)
    bg = ImageEnhance.Brightness(bg).enhance(1.04)

    # Warm golden sunlight wash from top-left + subtle bright sky center
    sun_wash = make_radial_glow(
        size=size,
        center=(size * 0.25, size * 0.18),
        radius=size * 0.95,
        color=(255, 244, 206),
        max_alpha=88,
        power=1.6,
    )
    bg = Image.alpha_composite(bg, sun_wash)

    # Soft aqua-teal framing tint around extreme corners for cohesion with theme_color #97dce0
    corner_glow = Image.new("RGBA", (size, size), (151, 220, 224, 0))
    vig = make_radial_glow(
        size=size,
        center=(size * 0.5, size * 0.5),
        radius=size * 0.72,
        color=(0, 0, 0),
        max_alpha=255,
        power=2.2,
    )
    inv_alpha = ImageChops.invert(vig.getchannel("A"))
    # Keep corner tint gentle (~30% max)
    inv_alpha = inv_alpha.point(lambda a: int(a * 0.26))
    corner_glow.putalpha(inv_alpha)
    bg = Image.alpha_composite(bg, corner_glow)

    return bg


def render_master(island: Image.Image, dino: Image.Image, maskable: bool) -> Image.Image:
    """Render a 1024x1024 solid RGB master icon."""
    size = CANVAS_SIZE
    cx, cy = size * 0.5, size * 0.5

    # 1. Start with solid opaque theme base so alpha can never leak
    base = Image.new("RGBA", (size, size), (151, 220, 224, 255))
    bg = build_backdrop(island, size, maskable=maskable)
    canvas = Image.alpha_composite(base, bg)

    # Safe-zone sizing: maskable icons keep focal elements comfortably inside inner ~64%
    medallion_r = int(size * (0.32 if maskable else 0.39))
    dino_max_w = int(size * (0.50 if maskable else 0.62))
    dino_max_h = int(size * (0.44 if maskable else 0.54))

    # 2. Warm golden outer aura behind medallion
    outer_aura = make_radial_glow(
        size=size,
        center=(cx, cy),
        radius=medallion_r * 1.42,
        color=(255, 232, 165),
        max_alpha=155,
        power=1.8,
    )
    canvas = Image.alpha_composite(canvas, outer_aura)

    # 3. Soft warm drop shadow under medallion
    shadow_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow_layer)
    sh_y = int(cy + size * 0.018)
    sd.ellipse(
        (cx - medallion_r, sh_y - medallion_r, cx + medallion_r, sh_y + medallion_r),
        fill=(62, 108, 96, 78),
    )
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(radius=size * 0.028))
    canvas = Image.alpha_composite(canvas, shadow_layer)

    # 4. Storybook cream-sunlight circular medallion disc
    medallion = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    md = ImageDraw.Draw(medallion)
    bbox = (cx - medallion_r, cy - medallion_r, cx + medallion_r, cy + medallion_r)
    md.ellipse(bbox, fill=(255, 251, 238, 226))
    canvas = Image.alpha_composite(canvas, medallion)

    # Warm inner sunbeam highlight inside medallion (clipped to medallion circle)
    inner_glow = make_radial_glow(
        size=size,
        center=(cx - medallion_r * 0.18, cy - medallion_r * 0.24),
        radius=medallion_r * 1.05,
        color=(255, 255, 248),
        max_alpha=130,
        power=1.5,
    )
    medallion_mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(medallion_mask).ellipse(bbox, fill=255)
    inner_glow.putalpha(ImageChops.multiply(inner_glow.getchannel("A"), medallion_mask))
    canvas = Image.alpha_composite(canvas, inner_glow)

    # Soft pastel mint-ground tint in lower crescent of medallion so dino sits naturally
    ground_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(ground_layer)
    gd.ellipse(
        (
            cx - medallion_r * 1.15,
            cy + medallion_r * 0.34,
            cx + medallion_r * 1.15,
            cy + medallion_r * 1.45,
        ),
        fill=(180, 226, 174, 108),
    )
    ground_layer = ground_layer.filter(ImageFilter.GaussianBlur(radius=size * 0.018))
    ground_layer.putalpha(ImageChops.multiply(ground_layer.getchannel("A"), medallion_mask))
    canvas = Image.alpha_composite(canvas, ground_layer)

    # Delicate warm cream & honey-gold double ring around medallion
    ring_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring_layer)
    outer_stroke = max(6, int(size * 0.014))
    rd.ellipse(bbox, outline=(255, 252, 240, 235), width=outer_stroke)
    inset = int(outer_stroke * 1.25)
    inner_bbox = (
        cx - medallion_r + inset,
        cy - medallion_r + inset,
        cx + medallion_r - inset,
        cy + medallion_r - inset,
    )
    rd.ellipse(inner_bbox, outline=(244, 200, 108, 195), width=max(4, int(size * 0.007)))
    canvas = Image.alpha_composite(canvas, ring_layer)

    # 5. Center the happy triceratops inside the medallion
    dino_rgba = dino.convert("RGBA")
    dino_bbox = dino_rgba.getbbox()
    if dino_bbox:
        dino_rgba = dino_rgba.crop(dino_bbox)

    dw, dh = dino_rgba.size
    scale = min(dino_max_w / dw, dino_max_h / dh)
    new_w = int(round(dw * scale))
    new_h = int(round(dh * scale))
    dino_resized = dino_rgba.resize((new_w, new_h), Image.Resampling.LANCZOS)
    # Slight color & contrast polish for crispness at small iOS icon sizes
    dino_resized = ImageEnhance.Color(dino_resized).enhance(1.08)
    dino_resized = ImageEnhance.Contrast(dino_resized).enhance(1.04)

    # Center horizontally and optically lift slightly so tail, nose & frill sit comfortably inside the gold ring
    dx = int(round(cx - new_w * 0.5))
    dy = int(round(cy - new_h * 0.5 - size * 0.008))

    # Ground shadow beneath feet
    foot_shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    fsd = ImageDraw.Draw(foot_shadow)
    fs_rx = new_w * 0.34
    fs_ry = new_h * 0.075
    fs_cx = cx + size * 0.005
    fs_cy = dy + new_h * 0.94
    fsd.ellipse(
        (fs_cx - fs_rx, fs_cy - fs_ry, fs_cx + fs_rx, fs_cy + fs_ry),
        fill=(72, 118, 92, 86),
    )
    foot_shadow = foot_shadow.filter(ImageFilter.GaussianBlur(radius=size * 0.016))
    canvas = Image.alpha_composite(canvas, foot_shadow)

    # Soft contour drop shadow behind triceratops
    dino_alpha = dino_resized.getchannel("A")
    dino_shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    silhouette = Image.new("RGBA", (new_w, new_h), (66, 102, 84, 72))
    silhouette.putalpha(dino_alpha.point(lambda a: int(a * 0.32)))
    dino_shadow.paste(silhouette, (dx, dy + int(size * 0.012)))
    dino_shadow = dino_shadow.filter(ImageFilter.GaussianBlur(radius=size * 0.012))
    canvas = Image.alpha_composite(canvas, dino_shadow)

    # Composite triceratops crisp on top
    dino_layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    dino_layer.paste(dino_resized, (dx, dy), dino_resized)
    canvas = Image.alpha_composite(canvas, dino_layer)

    # Flatten strictly onto opaque RGB (guarantee zero transparency for iOS)
    rgb = Image.new("RGB", (size, size), (151, 220, 224))
    rgb.paste(canvas, mask=canvas.getchannel("A"))
    return rgb


def main() -> None:
    if not ISLAND_PATH.exists():
        raise FileNotFoundError(f"Missing backdrop image: {ISLAND_PATH}")
    if not DINO_PATH.exists():
        raise FileNotFoundError(f"Missing dinosaur image: {DINO_PATH}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    island = Image.open(ISLAND_PATH)
    dino = Image.open(DINO_PATH)

    master_regular = render_master(island, dino, maskable=False)
    master_maskable = render_master(island, dino, maskable=True)

    for filename, target_size, is_maskable in ICON_SPECS:
        src = master_maskable if is_maskable else master_regular
        out_img = src.resize((target_size, target_size), Image.Resampling.LANCZOS)
        assert out_img.mode == "RGB", f"Expected opaque RGB mode for {filename}"
        out_path = OUT_DIR / filename
        out_img.save(out_path, format="PNG", optimize=True)
        print(f"Generated {out_path.relative_to(ROOT)} ({out_img.size[0]}x{out_img.size[1]}, {out_img.mode}, {out_path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
