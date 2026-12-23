# share_card.py -- remakes images/share-card.jpg, the 1200 x 630 link-preview image
# (her portrait in a circle over her spiral drawing, with her name, title and address).
# Run from the site folder after replacing images/headshot.jpg:  python tools/share_card.py
# Needs Pillow and the Windows fonts Georgia and Segoe UI (C:/Windows/Fonts).
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageOps
DST = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOMAIN = "arezoushafaghat.github.io"  # the address the site is served from
INK, GREEN, INK2, COPPER, DEEP, IVORY = "#132f2c", "#126558", "#314945", "#8c4927", "#104d44", (250, 247, 240)
F = "C:/Windows/Fonts/"
georgia, georgia_i = ImageFont.truetype(F + "georgia.ttf", 98), ImageFont.truetype(F + "georgiai.ttf", 98)
phd = ImageFont.truetype(F + "georgia.ttf", 36)
label = ImageFont.truetype(F + "seguisb.ttf", 20)
tag = ImageFont.truetype(F + "segoeui.ttf", 31)
url = ImageFont.truetype(F + "seguisb.ttf", 27)

card = Image.new("RGB", (1200, 630), IVORY)
PANEL_X = 700
d = Image.open(os.path.join(DST, "images/drawings/spirals.webp")).convert("RGB")
d = ImageOps.fit(d, (1200 - PANEL_X, 630), centering=(0.5, 0.5))
paper = Image.new("RGB", d.size, IVORY)
ink = ImageChops.multiply(d, paper)
soft = Image.blend(paper, ink, 0.32)
fade = Image.linear_gradient("L").rotate(90, expand=True).resize((160, 630))
assert fade.getpixel((0, 300)) < 20 and fade.getpixel((159, 300)) > 235
alpha = Image.new("L", d.size, 255); alpha.paste(fade, (0, 0))
card.paste(soft, (PANEL_X, 0), alpha)
P = 330
face = ImageOps.fit(Image.open(os.path.join(DST, "images/headshot.jpg")).convert("RGB"), (P * 2, P * 2))
mask = Image.new("L", (P * 2, P * 2), 0); ImageDraw.Draw(mask).ellipse([0, 0, P * 2 - 1, P * 2 - 1], fill=255)
face = face.resize((P, P), Image.LANCZOS); mask = mask.resize((P, P), Image.LANCZOS)
cx, cy = 945, 300
dr = ImageDraw.Draw(card)
dr.ellipse([cx - P // 2 - 12, cy - P // 2 - 12, cx + P // 2 + 12, cy + P // 2 + 12], fill=IVORY)
dr.ellipse([cx - P // 2 - 12, cy - P // 2 - 12, cx + P // 2 + 12, cy + P // 2 + 12], outline=DEEP, width=2)
card.paste(face, (cx - P // 2, cy - P // 2), mask)
def spaced(x, y, text, font, fill, gap=1.4):
    for ch in text:
        dr.text((x, y), ch, font=font, fill=fill); x += dr.textlength(ch, font=font) + gap
    return x
X = 78
end = spaced(X, 96, "RESEARCH SCIENTIST  ·  KENNESAW STATE UNIVERSITY", label, COPPER)
assert end < PANEL_X + 40, ("label runs into the drawing", end)
dr.text((X, 150), "Arezou", font=georgia, fill=INK)
dr.text((X, 252), "Shafaghat", font=georgia_i, fill=GREEN)
w = dr.textlength("Shafaghat", font=georgia_i)
dr.text((X + w + 14, 300), "Ph.D.", font=phd, fill=INK)
dr.text((X, 392), "The sustainable built environment,", font=tag, fill=INK2)
dr.text((X, 432), "from material to planet", font=tag, fill=INK2)
dr.line([X, 522, X + 64, 522], fill=COPPER, width=3)
dr.text((X, 540), DOMAIN, font=url, fill=DEEP)
assert X + w + 14 + dr.textlength("Ph.D.", font=phd) < cx - P // 2 - 24, "name runs into the portrait"
card.save(os.path.join(DST, "images/share-card.jpg"), "JPEG", quality=88, optimize=True, progressive=True)
print("share card rebuilt")
