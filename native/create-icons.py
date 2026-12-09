from pathlib import Path
import re

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SIZE = 1024
BACKGROUND = "#eaf7e5"
LEAF = "#367a49"
VEIN = "#c7eabf"


def curve(start, segments):
    points = [start]
    for a, b, end in segments:
        start = points[-1]
        for step in range(1, 41):
            t = step / 40
            s = 1 - t
            points.append(tuple(round(s**3 * start[i] + 3 * s**2 * t * a[i] + 3 * s * t**2 * b[i] + t**3 * end[i]) for i in (0, 1)))
    return points


def leaf():
    art = Image.new("RGBA", (SIZE, SIZE))
    draw = ImageDraw.Draw(art)
    draw.line(curve((316, 727), [
        ((359, 659), (403, 615), (449, 577)),
    ]), fill=LEAF, width=34, joint="curve")
    draw.ellipse((299, 710, 333, 744), fill=LEAF)
    draw.polygon(curve((373, 642), [
        ((280, 481), (437, 330), (730, 268)),
        ((740, 507), (591, 705), (373, 642)),
    ]), fill=LEAF)
    draw.line(curve((410, 609), [
        ((473, 526), (544, 466), (620, 415)),
    ]), fill=VEIN, width=25, joint="curve")
    draw.ellipse((398, 597, 422, 621), fill=VEIN)
    draw.ellipse((608, 403, 632, 427), fill=VEIN)
    return art


def background():
    first, last = (244, 251, 240), (218, 239, 212)
    bands = Image.new("RGB", (1, SIZE))
    bands.putdata([tuple(round(a + (b - a) * row / (SIZE - 1)) for a, b in zip(first, last)) for row in range(SIZE)])
    return bands.resize((SIZE, SIZE))


def splash(path, artwork, fraction):
    with Image.open(path) as source:
        w, h = source.size
    canvas = Image.new("RGB", (w, h), BACKGROUND)
    size = round(min(w, h) * fraction)
    mark = artwork.resize((size, size), Image.Resampling.LANCZOS)
    canvas.paste(mark, ((w - size) // 2, (h - size) // 2), mark)
    canvas.save(path, optimize=True)


art = leaf()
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
    color.write_text(re.sub(r"#[0-9a-fA-F]{6,8}", BACKGROUND, color.read_text()), encoding="utf-8")

ios = ROOT / "native/ios/App/App/Assets.xcassets"
icon.save(ios / "AppIcon.appiconset/AppIcon-512@2x.png", optimize=True)
for path in (ios / "Splash.imageset").glob("*.png"):
    splash(path, art, .25)
