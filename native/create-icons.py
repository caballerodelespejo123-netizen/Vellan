from pathlib import Path
import re

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SIZE = 1024
GREEN = "#174b37"
LEAF_PALE = "#def4a6"
LEAF_MINT = "#9de2aa"
LEAF_LIGHT = "#c7efb9"


def curve(start, segments):
    points = [start]
    for a, b, end in segments:
        start = points[-1]
        for step in range(1, 41):
            t = step / 40
            s = 1 - t
            points.append(tuple(round(s**3 * start[i] + 3 * s**2 * t * a[i] + 3 * s * t**2 * b[i] + t**3 * end[i]) for i in (0, 1)))
    return points


def plant():
    art = Image.new("RGBA", (SIZE, SIZE))
    draw = ImageDraw.Draw(art)
    shapes = [
        (LEAF_PALE, (521, 454), [
            ((451, 379), (461, 263), (572, 198)),
            ((604, 285), (578, 382), (521, 454)),
        ]),
        (LEAF_MINT, (504, 598), [
            ((386, 591), (279, 495), (270, 368)),
            ((403, 372), (490, 466), (504, 598)),
        ]),
        (LEAF_LIGHT, (530, 655), [
            ((556, 519), (645, 451), (766, 451)),
            ((745, 563), (644, 649), (530, 655)),
        ]),
    ]
    draw.line(curve((509, 783), [
        ((527, 699), (536, 599), (520, 515)),
        ((505, 443), (524, 374), (542, 348)),
    ]), fill=LEAF_LIGHT, width=31, joint="curve")
    draw.ellipse((493, 767, 525, 799), fill=LEAF_LIGHT)
    for color, start, segments in shapes:
        draw.polygon(curve(start, segments), fill=color)
    for start, segments in [
        ((510, 625), [((472, 553), (426, 499), (375, 450))]),
        ((520, 695), [((549, 636), (606, 577), (671, 529))]),
        ((523, 478), [((531, 422), (554, 351), (561, 306))]),
    ]:
        draw.line(curve(start, segments), fill="#528a5d", width=13, joint="curve")
    return art


def background():
    first, last = (34, 91, 63), (19, 64, 49)
    bands = Image.new("RGB", (1, SIZE))
    bands.putdata([tuple(round(a + (b - a) * row / (SIZE - 1)) for a, b in zip(first, last)) for row in range(SIZE)])
    return bands.resize((SIZE, SIZE))


def splash(path, artwork, fraction):
    with Image.open(path) as source:
        w, h = source.size
    canvas = Image.new("RGB", (w, h), GREEN)
    size = round(min(w, h) * fraction)
    mark = artwork.resize((size, size), Image.Resampling.LANCZOS)
    canvas.paste(mark, ((w - size) // 2, (h - size) // 2), mark)
    canvas.save(path, optimize=True)


art = plant()
icon = background()
icon.paste(art, (0, 0), art)
desktop = ROOT / "native/desktop"
icon.save(desktop / "icon.png", optimize=True)
icon.save(desktop / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
icon.resize((128, 128), Image.Resampling.LANCZOS).save(ROOT / "dist/vebian-icon.png", optimize=True)

android = ROOT / "native/android/app/src/main/res"
for folder in android.glob("mipmap-*"):
    for path in folder.glob("*.png"):
        with Image.open(path) as source:
            size = source.size
        graphic = art if "foreground" in path.name else icon
        graphic.resize(size, Image.Resampling.LANCZOS).save(path, optimize=True)
for path in android.glob("drawable*/splash.png"):
    splash(path, art, .55)
color = android / "values/ic_launcher_background.xml"
if color.is_file():
    color.write_text(re.sub(r"#[0-9a-fA-F]{6,8}", GREEN, color.read_text()), encoding="utf-8")

ios = ROOT / "native/ios/App/App/Assets.xcassets"
icon.save(ios / "AppIcon.appiconset/AppIcon-512@2x.png", optimize=True)
for path in (ios / "Splash.imageset").glob("*.png"):
    splash(path, art, .25)
