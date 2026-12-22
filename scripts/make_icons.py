"""Generates the PNG app icons from the same design as public/favicon.svg."""
from PIL import Image, ImageDraw, ImageFilter

C0 = (52, 211, 153)    # emerald
C1 = (134, 239, 172)   # light green
C2 = (252, 211, 77)    # amber
DARK = (7, 7, 10)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(t):
    if t < 0.55:
        return lerp(C0, C1, t / 0.55)
    return lerp(C1, C2, (t - 0.55) / 0.45)


def gradient_fill(size, horizontal=True):
    w, h = size
    img = Image.new("RGBA", size)
    draw = ImageDraw.Draw(img)
    if horizontal:
        for x in range(w):
            draw.line((x, 0, x, h), fill=gradient(x / max(1, w - 1)) + (255,))
    else:
        for y in range(h):
            draw.line((0, y, w, y), fill=gradient(y / max(1, h - 1)) + (255,))
    return img


def rounded_mask(size, radius):
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return mask


def paste_gradient(img, box, radius):
    x0, y0, x1, y1 = [int(v) for v in box]
    body = gradient_fill((x1 - x0, y1 - y0))
    body.putalpha(rounded_mask(body.size, int(radius)))
    img.alpha_composite(body, (x0, y0))


def draw_icon(size: int, pad: float = 0.0, rounded: bool = True) -> Image.Image:
    scale = 4
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Background tile (rounded for normal icons, full bleed for maskable).
    bg = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(bg)
    for y in range(s):
        t = y / max(1, s - 1)
        bdraw.line((0, y, s, y), fill=lerp((18, 33, 28), (7, 7, 10), t) + (255,))
    if rounded:
        bg.putalpha(rounded_mask((s, s), int(s * 0.25)))
    img.alpha_composite(bg)

    if rounded:
        inset = s * 0.012
        draw = ImageDraw.Draw(img)
        draw.rounded_rectangle(
            (inset, inset, s - inset, s - inset),
            radius=int(s * 0.24),
            outline=(52, 211, 153, 90),
            width=max(1, int(s * 0.018)),
        )

    inner = s * (1 - 2 * pad)
    off = (s - inner) / 2
    unit = inner / 64

    def pt(x, y):
        return (off + x * unit, off + y * unit)

    # Antenna lines.
    for a, b in (((21, 9.5), (29, 17)), ((43, 9.5), (35, 17))):
        draw.line([pt(*a), pt(*b)], fill=gradient(0.3) + (255,), width=int(3 * unit))
        for p in (pt(*a), pt(*b)):
            r = 1.5 * unit
            draw.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=gradient(0.3) + (255,))

    # TV frame (gradient) and dark screen.
    paste_gradient(img, (*pt(9, 17), *pt(55, 49)), 10 * unit)
    draw = ImageDraw.Draw(img)
    x0, y0 = pt(13, 21)
    x1, y1 = pt(51, 45)
    draw.rounded_rectangle((x0, y0, x1, y1), radius=7 * unit, fill=DARK + (255,))

    # Glowing play triangle.
    tri = [pt(27, 26.5), pt(27, 39.5), pt(38, 33)]
    glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(glow).polygon(tri, fill=(134, 239, 172, 200))
    glow = glow.filter(ImageFilter.GaussianBlur(1.6 * unit))
    img.alpha_composite(glow)
    draw = ImageDraw.Draw(img)
    draw.polygon(tri, fill=gradient(0.6) + (255,))

    # Stand bar.
    paste_gradient(img, (*pt(25, 52), *pt(39, 56)), 2 * unit)

    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    import os

    out = os.path.join(os.path.dirname(__file__), "..", "public", "icons")
    os.makedirs(out, exist_ok=True)
    draw_icon(192).save(os.path.join(out, "icon-192.png"))
    draw_icon(512).save(os.path.join(out, "icon-512.png"))
    draw_icon(512, pad=0.12, rounded=False).save(os.path.join(out, "icon-maskable-512.png"))
    draw_icon(180).save(os.path.join(out, "apple-touch-icon.png"))
    print("icons written to", os.path.abspath(out))
