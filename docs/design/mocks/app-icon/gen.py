"""LogChamp app icon concepts. Draws each one on an 80 x 80 grid with the app's
own crown and the arena picture's nine blues,
then blows it up to 1040 px. Run: python3 gen.py [out dir]
The app's own icon files: python3 gen.py ../../../../client/public --ship"""
import sys, os, math
import numpy as np
from PIL import Image

N = 80
CROWN = """...........###...........
...........###...........
###......#######......###
###......#######......###
#####...#########...#####
#####...#########...#####
#########################
#########################
#########################
#########################
#########################
#########################
.#######################.
..#####################..
..#####################..
..#####################..
..#####################..""".split("\n")
BAYER = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])
ACCENT = dict(champ="8b9bff", iron="fbbf24", forest="4ade80", crimson="f87171", chill="7c9fd4", soft="8b9bff")
# ramp steps: 0 darkest .. 7 the accent, 8 nearly white
DARK, DIM, MID, SOFT, FULL, TIP = 1, 3, 5, 6, 7, 8

CHAMP = ["05071a", "080c26", "0d1236", "141b4d", "1e2870", "2f3c9c", "4f5fd0", "8b9bff", "dfe4ff"]  # the arena picture's own nine

def rgb(h): return [int(h[i:i+2], 16) for i in (0, 2, 4)]
def ramp(pal):
    if pal == "champ": return np.array([rgb(h) for h in CHAMP], "uint8")
    if pal == "soft":
        a = np.array(rgb(ACCENT["champ"]), float)
        return np.array([a*q for q in (.05, .09, .14, .21, .31, .45, .64, 1)] + [255+(a-255)*.3]).round().astype("uint8")
    a = np.array(rgb(ACCENT[pal]), float)          # same steps, darks pulled toward the hue
    rows = [a*q*(a/a.max())**(2.4*(1-q)) for q in (.10, .15, .21, .30, .44, .61, .82, 1)]
    return np.array(rows + [255+(a-255)*.3]).round().astype("uint8")

yy, xx = np.mgrid[0:N, 0:N] + .5
def dither(f):
    """float ramp steps -> whole steps, in the arena's dot pattern"""
    t = (np.tile(BAYER, (N//4, N//4)) + .5) / 16
    return np.clip(np.floor(f + t), 0, 8).astype(int)
def glow(cx, cy, r, top, squash=1.):
    d = np.hypot(xx-cx, (yy-cy)*squash) / r
    return top * np.clip(1-d, 0, 1)**1.4
def cone(sx, sy, tx, ty, w0, w1, top):
    dx, dy = tx-sx, ty-sy; L = math.hypot(dx, dy); ux, uy = dx/L, dy/L
    a = (xx-sx)*ux + (yy-sy)*uy; b = np.abs((xx-sx)*-uy + (yy-sy)*ux)
    w = w0 + (w1-w0)*np.clip(a/L, 0, 1)
    return np.where((a > 0) & (a < L), top*np.clip(1.15-b/w, 0, 1)*(1-.35*np.clip(a/L, 0, 1)), 0)
def rect(p, x, y, w, h, v): p[max(0,y):y+h, max(0,x):x+w] = v
def mask(rows, s=1): return np.kron(np.array([[c == "#" for c in r] for r in rows]), np.ones((s, s), bool))
def lit(p, m, x, y, band=.2):
    """a crown: bright on every upward edge, a darker band along the foot"""
    h, w = m.shape
    for j in range(h):
        for i in range(w):
            if m[j, i]:
                edge = j == 0 or not m[j-1, i]
                low = j >= h*(1-band)
                p[y+j, x+i] = TIP if edge else SOFT if low else FULL

def spotlit():
    f = 1 + cone(40, -14, 40, 62, 8, 34, 3.4) + glow(40, 61, 36, 4.2, 3.2)
    p = dither(f); m = mask(CROWN, 2)
    lit(p, m, 15, 22)
    rect(p, 19, 56, 42, 2, DARK)
    for k, y in enumerate(range(59, 66)):          # reflection on the floor
        for x in range(19+k, 61-k):
            if (x+y) % 2 == 0: p[y, x] = max(p[y, x], SOFT-k//2)
    return p

def barbell():
    p = dither(1 + glow(40, 42, 44, 3.6, 1.2))
    rect(p, 6, 49, 68, 4, SOFT); rect(p, 6, 49, 68, 1, TIP)          # bar
    for s in (0, 1):
        for x, w, t, h in ((10, 5, 40, 22), (16, 7, 33, 36)):        # plates
            X = x if not s else N-x-w
            rect(p, X, t, w, h, SOFT); rect(p, X, t, w, 1, FULL)
            rect(p, X, t+h-1, w, 1, MID)
    big = np.array(Image.fromarray((mask(CROWN)*255).astype("uint8")).resize((31, 29), Image.NEAREST)) > 0
    big = big | big[:, ::-1]
    lit(p, np.c_[big[:, :15], big[:, 15:16], big[:, 15:16], big[:, 16:]], 24, 24, .24)   # its band wraps the bar
    rect(p, 27, 53, 26, 1, MID)
    return p

def plate():
    d = np.hypot(xx-40, yy-40); up = (40-yy)/34
    p = dither(1 + glow(40, 40, 54, 2.4))
    p = np.where(d < 34, np.where(up > .2, TIP, np.where(up > -.45, FULL, SOFT)), p)    # rim
    p = np.where(d < 31, dither(5.1 + 1.6*up), p)                                       # face
    p = np.where(d < 23, MID, p)
    p = np.where(d < 22, dither(1 + glow(40, 46, 26, 2.6)), p)                          # hub
    big = np.array(Image.fromarray((mask(CROWN)*255).astype("uint8")).resize((33, 22), Image.NEAREST)) > 0
    lit(p, big | big[:, ::-1], 23, 28)
    return p

def bars():
    p = dither(1 + glow(40, 58, 46, 3.4, 1.4))
    for i, h in enumerate((24, 17, 11, 33, 17, 29, 43)):             # the crown's outline, climbing
        x = 16 + i*7; t = 54-h
        rect(p, x, t, 6, h, FULL); rect(p, x, t, 6, 2, TIP); rect(p, x+5, t+2, 1, h-2, SOFT)
    rect(p, 16, 55, 48, 9, FULL); rect(p, 16, 55, 48, 1, TIP); rect(p, 16, 62, 48, 2, MID)
    return p

def letter():
    p = dither(1 + glow(48, 48, 34, 4.2))
    rect(p, 15, 16, 13, 48, FULL); rect(p, 15, 52, 50, 12, FULL)
    rect(p, 15, 16, 13, 2, TIP); rect(p, 28, 52, 37, 2, TIP)
    rect(p, 26, 18, 2, 34, SOFT); rect(p, 15, 62, 50, 2, MID); rect(p, 63, 54, 2, 10, MID)
    big = np.array(Image.fromarray((mask(CROWN)*255).astype("uint8")).resize((31, 21), Image.NEAREST)) > 0
    big = big | big[:, ::-1]
    c = np.where(big, 1, 0)
    for j in range(21):
        for i in range(31):
            if c[j, i]: p[31+j, 32+i] = TIP if j < 17 else FULL
    return p

def lifter():
    p = dither(1 + cone(40, -20, 40, 74, 10, 34, 3) + glow(40, 72, 34, 3.4, 3))
    rect(p, 8, 24, 64, 3, SOFT); rect(p, 8, 24, 64, 1, TIP)
    for s in (0, 1):
        for x, w, t, h in ((11, 4, 18, 15), (16, 5, 13, 25)):
            X = x if not s else N-x-w
            rect(p, X, t, w, h, FULL); rect(p, X, t, w, 1, TIP); rect(p, X, t+h-1, w, 1, MID)
        def r(x, y, w, h, v): rect(p, x if not s else N-x-w, y, w, h, v)
        r(25, 22, 6, 7, TIP)                                         # hand
        r(25, 29, 5, 9, FULL); r(26, 38, 5, 5, FULL); r(28, 42, 6, 5, FULL)
        r(29, 45, 11, 14, FULL); r(31, 59, 9, 3, MID)                # body, belt
        r(30, 62, 7, 10, SOFT); r(28, 70, 9, 3, FULL)
    rect(p, 35, 36, 10, 8, SOFT); rect(p, 35, 43, 10, 2, MID)        # head
    c = mask(["#..##..#", "##.##.##", "########", "########"], 2); p[28:36, 32:48][c] = TIP
    return p

def coin(light):
    """Round 2 (Seth): the thin, quiet plate with the spotlit crown's light. light = through | inside | cross"""
    d = np.hypot(xx-40, yy-40); up = (40-yy)/34; inside = d < 26
    if light == "cross":                                            # the arena's two beams
        beam = np.maximum(cone(2, -8, 46, 66, 3, 15, 5.6), cone(78, -8, 34, 66, 3, 15, 5.6))
        hit = np.abs(np.abs(xx-40)-24) < 9
    else:
        beam = cone(40, -16, 40, 70, 6, 29, 6); hit = np.abs(xx-40) < 13
    room = np.zeros((N, N)) if light == "inside" else beam*.8*np.clip((44-yy)/24, 0, 1)
    p = dither(1 + room)                                            # wall behind the plate
    face = 4.4 + 1.5*up - np.clip((31-d)/6, 0, 1)*2.6 + np.where(hit & (yy < 40), beam*.35, 0)
    p = np.where(d < 34, dither(np.clip(face, 1, 7)), p)
    rim = np.where(up > .05, FULL, np.where(up > -.55, SOFT, MID))
    soft = hit | ((np.abs(np.abs(xx-40)-(24 if light == 'cross' else 0)) < (13 if light == 'cross' else 18)) & ((xx.astype(int)+yy.astype(int)) % 2 == 0))
    rim = np.where(soft & (up > .2), TIP, rim) if light != "inside" else np.where(up > .3, TIP, rim)
    p = np.where((d >= 31) & (d < 34), rim, p)
    beam = beam*np.clip((61-yy)/9, 0, 1)                            # dies on the floor
    pool = glow(40, 56, 27, 6.6, 2.9)
    p = np.where(inside, dither(.7 + np.maximum(beam*.85, pool)), p)
    big = np.array(Image.fromarray((mask(CROWN)*255).astype("uint8")).resize((35, 24), Image.NEAREST)) > 0
    big |= big[:, ::-1]
    lit(p, big, 22, 27)
    rect(p, 25, 51, 29, 1, DARK)
    for k, y in enumerate(range(52, 57)):                           # reflection on the floor
        for x in range(26+k*2, 53-k*2):
            if (x+y) % 2 == 0: p[y, x] = max(p[y, x], SOFT-k//2)
    return p

ALL = dict(coin_through=lambda: coin("through"), coin_inside=lambda: coin("inside"), coin_cross=lambda: coin("cross"),
           spotlit=spotlit, barbell=barbell, plate=plate, bars=bars, letter=letter, lifter=lifter)
def ship(public):
    """The picked icon (Light inside, Arena blue) as the files the web app serves from client/public."""
    art = ramp("champ")[coin("inside")]
    wide = np.full((92, 92, 3), art[0, 0], "uint8"); wide[6:86, 6:86] = art      # room for Android's crop
    os.makedirs(f"{public}/icons", exist_ok=True)
    def save(a, size, name):
        big = Image.fromarray(a).resize((len(a)*16,)*2, Image.NEAREST)
        big.resize((size, size), Image.BOX).save(f"{public}/{name}", optimize=True)
    for size in (192, 512):
        save(art, size, f"icons/icon-{size}.png"); save(wide, size, f"icons/icon-maskable-{size}.png")
    save(art, 180, "apple-touch-icon.png"); save(art, 48, "icons/favicon-48.png")

if __name__ == "__main__":
    if "--ship" in sys.argv: ship(sys.argv[1]); sys.exit()
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
    os.makedirs(out, exist_ok=True)
    for n, f in ALL.items():
        for pal in ACCENT if "--all" in sys.argv else ["champ"]:
            im = Image.fromarray(ramp(pal)[f()])
            im.resize((1040, 1040), Image.NEAREST).save(f"{out}/{n}{'' if pal == 'champ' else '-'+pal}.png", optimize=True)
