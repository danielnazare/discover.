#!/usr/bin/env python3
"""Derives each artist's flood colour from their portrait.

The background colour is meant to pick up the accent of the artist's photo or
cover, so it is computed rather than chosen: run this after adding or replacing
a portrait and it rewrites src/data/surface-colors.json.

Why not simply take the dominant colour: on real photographs that is almost
always a muddy mid-grey or a blown-out highlight. Two things make the result
usable instead:

  1. Pixels are weighted by chroma, so the achromatic bulk of a photo does not
     drown out the one saturated accent that gives the image its character.
  2. Only the *hue* survives. Lightness and chroma are then placed inside the
     register measured off the designer's own two surfaces (#387070, #4C1508):
     L 0.29-0.44, C 0.05-0.095. That guarantees light ink stays readable on
     every colour, which raw extraction cannot promise.

Requires Pillow. Run: npm run colors
"""

from __future__ import annotations

import json
import math
import pathlib
import sys

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is required: python3 -m pip install --user Pillow")

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORTRAITS = ROOT / "public" / "artists"
OUT = ROOT / "src" / "data" / "surface-colors.json"

# The register, measured from the designer's two surfaces.
L_MIN, L_MAX = 0.29, 0.44
C_MIN, C_MAX = 0.050, 0.095

# Below this chroma weight per pixel the image is effectively black and white and
# has no accent to borrow. Calibrated against the mock photos: a true greyscale
# frame measures 0.000000, the muted teal portrait 0.001501, the warm one
# 0.007406 — so the line sits well under the weakest real colour.
ACHROMATIC_FLOOR = 0.0005

# A black-and-white photograph is a legitimate artistic choice, not a defect, so
# it gets an honest answer rather than an invented hue: a near-neutral surface at
# the image's own lightness. The page then reads as monochrome too, which is
# faithful to the artwork. A trace of chroma remains so it is a considered grey
# rather than a dead one.
NEUTRAL_CHROMA = 0.006
NEUTRAL_HUE = 265.0

HUE_BINS = 36


def srgb_to_oklab(r: int, g: int, b: int) -> tuple[float, float, float]:
    def lin(c: float) -> float:
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    rl, gl, bl = lin(r), lin(g), lin(b)
    l = 0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl
    m = 0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl
    s = 0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl
    l_, m_, s_ = l ** (1 / 3), m ** (1 / 3), s ** (1 / 3)
    return (
        0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
        1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
        0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
    )


def oklch_to_hex(L: float, C: float, H: float) -> str:
    a = C * math.cos(math.radians(H))
    b = C * math.sin(math.radians(H))
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_**3, m_**3, s_**3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s

    def enc(x: float) -> int:
        x = max(0.0, min(1.0, x))
        x = 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
        return round(x * 255)

    return "#%02X%02X%02X" % (enc(r), enc(g), enc(bb))


def accent_of(path: pathlib.Path) -> tuple[str, str]:
    """Returns (hex, provenance) where provenance is "accent" or "monochrome"."""
    im = Image.open(path).convert("RGB")
    # Small enough to be fast, large enough that a small vivid region survives.
    im.thumbnail((120, 240), Image.LANCZOS)

    bins = [0.0] * HUE_BINS
    sin_sum = [0.0] * HUE_BINS
    cos_sum = [0.0] * HUE_BINS
    chroma_sum = [0.0] * HUE_BINS
    total_weight = 0.0
    lightness_sum = 0.0
    pixels = 0

    for r, g, b in im.getdata():
        L, A, B = srgb_to_oklab(r, g, b)
        C = math.hypot(A, B)
        pixels += 1
        lightness_sum += L

        # Mid-tones carry an image's identity; near-black and near-white are
        # mostly exposure, so taper their influence.
        midtone = 1.0 - abs(L - 0.55) / 0.55
        if midtone <= 0:
            continue

        weight = C * C * midtone
        if weight <= 0:
            continue

        H = math.degrees(math.atan2(B, A)) % 360.0
        idx = int(H // (360 / HUE_BINS)) % HUE_BINS
        bins[idx] += weight
        sin_sum[idx] += math.sin(math.radians(H)) * weight
        cos_sum[idx] += math.cos(math.radians(H)) * weight
        chroma_sum[idx] += C * weight
        total_weight += weight

    mean_lightness = lightness_sum / max(1, pixels)
    # Keep darker photos on darker surfaces, but never outside the register.
    L_out = L_MIN + (L_MAX - L_MIN) * max(0.0, min(1.0, (mean_lightness - 0.25) / 0.5))

    if total_weight / max(1, pixels) < ACHROMATIC_FLOOR:
        return oklch_to_hex(L_out, NEUTRAL_CHROMA, NEUTRAL_HUE), "monochrome"

    best = max(range(HUE_BINS), key=lambda i: bins[i])
    # Circular mean within the winning bin, so the hue is not quantised to the
    # bin's centre.
    hue = math.degrees(math.atan2(sin_sum[best], cos_sum[best])) % 360.0
    mean_chroma = chroma_sum[best] / bins[best]
    C_out = max(C_MIN, min(C_MAX, mean_chroma * 0.75))

    return oklch_to_hex(L_out, C_out, hue), "accent"


def main() -> None:
    portraits = sorted(
        p for p in PORTRAITS.glob("*.jpg") if not p.stem.endswith("-banner")
    )
    if not portraits:
        sys.exit(f"no portraits found in {PORTRAITS}")

    colors = {}
    accents = 0
    for path in portraits:
        key = f"/artists/{path.name}"
        hex_value, provenance = accent_of(path)
        colors[key] = {"hex": hex_value, "source": provenance}
        accents += provenance == "accent"
        print(f"{key:38s} {hex_value}  {provenance}")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(colors, indent=2, sort_keys=True) + "\n")
    print(
        f"\nwrote {len(colors)} colours to {OUT.relative_to(ROOT)}"
        f"\n{accents} read from an accent, {len(colors) - accents} monochrome "
        f"(the artwork is black and white, so the surface is too)"
    )


if __name__ == "__main__":
    main()
