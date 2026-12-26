"""Draw the English lettering of the games whose own lettering is Japanese: art/<slug>-logo-en.webp.

    python tools/make_english_logos.py

White serif capitals with a soft shadow, like the Japanese ones. The brushed 印 stays and gets its name below.
Uses Palatino Linotype, which comes with Windows.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ART = Path(__file__).resolve().parents[1] / 'art'
FACE = 'C:/Windows/Fonts/palab.ttf'
EDGE = 26   # room for the shadow


def line(text, width, spacing=.02):
    """One line of capitals, exactly this wide."""
    size = 400
    font = ImageFont.truetype(FACE, size)
    ink = sum(font.getlength(c) for c in text) + spacing * size * (len(text) - 1)
    size = round(size * width / ink)
    font = ImageFont.truetype(FACE, size)
    mask = Image.new('L', (width + size, size * 2))
    pen, x = ImageDraw.Draw(mask), size / 4
    for c in text:
        pen.text((x, size * 1.4), c, 255, font, 'ls')
        x += font.getlength(c) + spacing * size
    return mask.crop(mask.getbbox())


def stack(parts, gap):
    w = max(p.width for p in parts)
    out, y = Image.new('L', (w, sum(p.height for p in parts) + gap * (len(parts) - 1))), 0
    for p in parts:
        out.paste(p, ((w - p.width) // 2, y))
        y += p.height + gap
    return out


def save(slug, mask):
    full = Image.new('L', (mask.width + 2 * EDGE, mask.height + 2 * EDGE))
    full.paste(mask, (EDGE, EDGE))
    shadow = Image.merge('RGBA', [Image.new('L', full.size)] * 3 + [full.filter(ImageFilter.GaussianBlur(10)).point(lambda v: v * .6)])
    white = Image.merge('RGBA', [Image.new('L', full.size, 255)] * 3 + [full])
    Image.alpha_composite(shadow, white).save(ART / f'{slug}-logo-en.webp', quality=90)
    print(slug, full.size)


save('way-home', stack([line('THE WAY', 620), line('HOME', 848)], 36))
save('bathtub-war', stack([line('BATHTUB', 848), line('WAR', 560)], 36))
mark = Image.open(ART / 'hand-signs-logo.webp').convert('RGBA').getchannel('A')
save('hand-signs', stack([mark.crop(mark.getbbox()), line('HAND SIGNS', 640, .08)], 30))
