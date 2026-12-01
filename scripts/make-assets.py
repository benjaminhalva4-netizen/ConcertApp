"""Generates neutral placeholder app icons (no brand name). Replace assets/ with real artwork later."""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "assets")
BARS = [0.30, 0.55, 0.85, 0.50, 0.68, 0.38]  # relative heights, equalizer motif

def gradient(size, c1, c2):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            px[x, y] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
    return img

def bars(size, color, scale=0.62):
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    area = size * scale
    n = len(BARS)
    gap = area * 0.06
    w = (area - gap * (n - 1)) / n
    x0 = (size - area) / 2
    base = size / 2 + area * 0.42
    for i, h in enumerate(BARS):
        x = x0 + i * (w + gap)
        d.rounded_rectangle([x, base - area * h * 0.95, x + w, base], radius=w / 2, fill=color)
    return layer

S = 1024
bg = gradient(S, (88, 40, 200), (14, 165, 200))
icon = bg.convert("RGBA")
icon.alpha_composite(bars(S, (255, 255, 255, 245)))
icon.convert("RGB").save(os.path.join(OUT, "icon.png"))

bars(S, (255, 255, 255, 255), 0.5).save(os.path.join(OUT, "adaptive-icon.png"))
bars(S, (255, 255, 255, 255), 0.55).save(os.path.join(OUT, "splash-icon.png"))
bars(96, (255, 255, 255, 255), 0.9).save(os.path.join(OUT, "notification-icon.png"))
icon.resize((48, 48)).convert("RGB").save(os.path.join(OUT, "favicon.png"))
print("assets written")
