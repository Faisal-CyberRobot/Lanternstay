"""Original illustrations as inline SVG. Light comes from the left."""
import itertools
_n = itertools.count(1)

def grad(a, b):
    i = f"g{next(_n)}"
    return i, f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'

def R(x, y, w, h, f, extra=""): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" {extra}/>'
def P(d, f, extra=""): return f'<path d="{d}" fill="{f}" {extra}/>'
def C(x, y, r, f): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'

def wins(x, y, cols, rows, w, h, gx, gy, f, arch=False):
    d = ""
    for r in range(rows):
        for c in range(cols):
            a, b = x + c * (w + gx), y + r * (h + gy)
            d += (f"M{a} {b+h}v-{h-w/2:g}a{w/2:g} {w/2:g} 0 0 1 {w} 0v{h-w/2:g}z" if arch else f"M{a} {b}h{w}v{h}h-{w}z")
    return P(d, f)

def svg(body, alt, defs=""):
    return (f'<svg class="art" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="{alt}">'
            f'<defs>{defs}</defs>{body}</svg>')

SKY = {"morning": ("#BFE0EA", "#FBE9CF"), "day": ("#8CC7E0", "#E2F2F3"), "dusk": ("#5B6FA8", "#F6B78B"), "gold": ("#F2C58E", "#FBE6C4"), "night": ("#1C2A4A", "#5E6A9A")}

def back(city, tone):
    """City silhouettes behind a hotel; also used as window views."""
    a, b = tone
    if city == "lisbon":
        s = P("M0 330Q120 235 270 268T520 225T800 285V500H0z", a)
        for x, y, w, h in [(40,268,60,60),(105,250,50,70),(170,245,64,80),(255,248,52,70),(330,240,60,80),(410,228,56,80),(480,212,66,90),(560,218,54,90),(630,232,62,80),(705,252,58,70)]:
            s += R(x, y, w, h, b) + R(x+w*.66, y, w*.34, h, a) + P(f"M{x-5} {y}L{x+w/2} {y-24}L{x+w+5} {y}z", "#D9734E") + wins(x+9, y+14, 2, 2, 9, 13, 10, 11, "#5C7383")
        return s + R(505, 150, 26, 64, b) + R(540, 158, 22, 56, b) + P("M500 150h36l-18-20zM536 158h30l-15-18z", "#C9653F")
    if city == "istanbul":
        s = P("M0 345Q200 300 400 312T800 330V500H0z", a)
        s += R(255, 255, 290, 90, b) + P("M300 258a100 92 0 0 1 200 0z", b) + P("M400 166a100 92 0 0 1 100 92h-100z", a)
        s += P("M235 268a42 40 0 0 1 84 0zM481 268a42 40 0 0 1 84 0z", b) + R(397, 142, 6, 26, "#E8B04A")
        for x in (205, 580, 160, 625): s += R(x, 150, 15, 195, b) + P(f"M{x-3} 150h21l-10.5-46z", "#5F7F8E") + R(x-4, 200, 23, 7, a)
        return s + wins(275, 285, 9, 1, 14, 34, 16, 0, "#4F6B7A", True)
    if city == "kyoto":
        s = P("M0 320L130 215L250 295L390 185L560 300L680 225L800 300V500H0z", a)
        for i in range(4):
            w, y = 190 - i*32, 300 - i*48
            s += R(545-w*.32, y-6, w*.64, 48, b) + P(f"M{545-w/2-14} {y}q{w*.25} -8 {w*.3} -28h{w*.4+28}q{w*.05} 20 {w*.3} 28z", "#40545E")
        s += R(542, 90, 6, 44, "#40545E")
        for x, y, r in [(110,330,48),(170,350,40),(60,360,44),(300,345,42),(355,360,34),(710,345,48),(765,360,44)]: s += C(x, y, r, "#F0A9B2") + C(x-12, y-12, r*.55, "#F9CDD0")
        return s
    if city == "marrakesh":
        s = P("M0 300L160 225L300 285L470 210L640 285L800 235V500H0z", a)
        s += R(0, 300, 800, 90, b) + P("M0 300" + "".join("h14v-12h14v12" for _ in range(29)) + "V310H0z", b)
        s += R(520, 130, 62, 200, "#D98A5C") + R(560, 130, 22, 200, "#B96C42") + R(534, 96, 34, 36, "#D98A5C") + C(551, 90, 11, "#E8B04A") + wins(532, 160, 2, 3, 13, 28, 12, 20, "#7C4329", True)
        for x, y in [(90,300),(170,320),(690,295),(745,320)]:
            s += P(f"M{x} {y}q6 60 0 130h9q8-70 0-130z", "#8A5A3A")
            for q in ("q-45-38-74 4 36-16 74 6", "q-24-56-62-44 40 10 62 54", "q45-38 74 4-36-16-74 6", "q24-56 62-44-40 10-62 54"): s += P(f"M{x+4} {y}{q}z", "#3F7A5A")
        return s
    if city == "newyork":
        s = ""
        for x, h in [(0,190),(62,250),(118,160),(170,290),(228,210),(300,330),(360,240),(425,280),(490,190),(545,310),(605,225),(660,265),(722,180)]: s += R(x, 430-h, 66, h+70, a)
        for x, w, h in [(30,72,150),(118,66,220),(200,80,170),(560,84,190),(655,70,240),(735,65,160)]: s += R(x, 430-h, w, h+70, b) + R(x+w*.65, 430-h, w*.35, h+70, a) + wins(x+9, 445-h, 3, int(h/30), 8, 14, 9, 14, "#F6D58A")
        return s + P("M392 130L402 40L412 130zM366 130h72v30h12v300h-96V160h12z", b) + wins(372, 172, 4, 9, 8, 18, 12, 12, "#F6D58A")
    s = P("M0 350Q200 325 420 340T800 335V500H0z", "#E5C9A0")  # dubai
    for x, w, h in [(60,60,170),(140,52,220),(210,66,150),(560,60,200),(640,54,250),(710,64,170)]: s += R(x, 380-h, w, h, a) + R(x, 380-h, w*.55, h, b)
    return s + P("M398 20l6 90 14 60 14 70 16 140h-96l16-140 14-70 14-60 6-90z", b) + P("M401 20l3 90 14 60 14 70 16 140h-46z", a)

TONES = {"lisbon": ("#CFC2B4","#F5EBDD"), "istanbul": ("#B4C0C6","#E3E6E2"), "kyoto": ("#A9C0B7","#E9DFD0"), "marrakesh": ("#D8A98A","#E6B48C"), "newyork": ("#8E9CB8","#6C7B9E"), "dubai": ("#A9C3CF","#D5E6EA")}

def sky(t, sun=(620, 110)):
    i, d = grad(*SKY[t])
    s = R(0, 0, 800, 500, f"url(#{i})")
    s += C(*sun, 38, "#FFF1D2" if t != "night" else "#F3EBD0")
    return s, d

def city(c, t, alt, sun=None, boat=True):
    s, d = sky(t, sun or (170, 110) if c in ("lisbon", "kyoto", "istanbul") else (640, 105))
    i, d2 = grad("#4E93A3", "#2C6474")
    s += back(c, TONES[c])
    if c in ("lisbon", "istanbul", "dubai", "newyork"):
        s += R(0, 415, 800, 85, f"url(#{i})") + P("M40 440h120v4H40zM260 462h170v4H260zM520 436h100v4H520zM640 474h120v4H640zM110 484h90v4h-90z", "#8FC1C9")
        if boat: s += P("M560 428h96l-16 22h-66z", "#F7F1E6") + P("M604 428v-54l38 54z", "#F4B23C") + P("M600 428v-44l-26 44z", "#FFFFFF")
    else:
        s += P("M0 420Q200 385 420 415T800 400V500H0z", "#3F7A5A") + P("M0 455Q240 425 480 455T800 445V500H0z", "#2C5F47")
    return svg(s, alt, d + d2)

def hotel(c, wall, shade, roof, t, alt, floors=3, arch=False, flat=False, awn="#0E5A50"):
    s, d = sky(t, (110, 95))
    s += f'<g opacity=".72">{back(c, TONES[c])}</g>'
    h = floors*78 + 80; top = 445 - h
    s += R(210, top, 380, h, wall) + R(500, top, 90, h, shade)
    if flat: s += R(198, top-14, 404, 18, roof) + P(f"M240 {top-14}v-26h90v26zM470 {top-14}v-18h70v18z", shade)
    else: s += P(f"M190 {top}L245 {top-52}H555L610 {top}z", roof) + P(f"M500 {top}V{top-52}H555L610 {top}z", "#000", 'opacity=".12"') + "".join(R(x, top-38, 34, 32, wall) + R(x+7, top-31, 20, 25, "#4A6472") for x in (290, 383, 476))
    s += wins(240, top+26, 5, floors, 36, 50, 34, 28, "#FFFFFF", arch) + wins(244, top+30, 5, floors, 28, 42, 42, 36, "#4A6472", arch)
    s += P("".join(f"M{244+70*k} {top+30+78*r+(14 if arch else 0)}h12v{28 if arch else 42}h-12z" for r in range(floors) for k in range(5)), "#F6D58A")
    s += P("".join(f"M{234+70*k} {top+78+78*r}h48v5h-48z" for r in range(floors) for k in range(5)), shade)
    s += R(370, 372, 60, 73, "#3A2C25") + R(377, 380, 21, 65, "#F6D58A") + R(402, 380, 21, 65, "#E9BF6A")
    s += P("M345 372h110l10-24H335z", awn) + "".join(R(x, 385, 56, 46, "#F6D58A") + R(x, 385, 56, 12, awn) for x in (235, 298, 446, 509))
    s += R(0, 443, 800, 57, "#C9BBA9") + R(0, 443, 800, 8, "#E8DED0") + P("M590 451h90l70 49H560z", "#000", 'opacity=".09"')
    for x, r in [(150,50),(655,56),(95,38),(725,42)]: s += R(x-5, 390, 10, 58, "#6B4C3A") + C(x, 370, r, "#3F7A5A") + C(x-r*.25, 370-r*.25, r*.6, "#5E9A74")
    return svg(s, alt, d)

def room(c, wall, throw, t, alt, twin=False):
    i, d = grad(*SKY[t]); ci = f"c{next(_n)}"
    d += f'<clipPath id="{ci}"><rect x="70" y="60" width="250" height="270"/></clipPath>'
    s = R(0, 0, 800, 500, wall) + R(0, 372, 800, 128, "#C49A72") + P("M0 400h800v2H0zM0 440h800v2H0zM0 480h800v2H0z", "#A97F59")
    s += R(58, 48, 274, 294, "#FFFFFF") + f'<g clip-path="url(#{ci})">' + R(70, 60, 250, 270, f"url(#{i})") + f'<g transform="translate(-90 60) scale(.62)">{back(c, TONES[c])}</g></g>' + R(191, 60, 8, 270, "#FFFFFF")
    s += P("M28 34h58q-6 160-20 330H28zM304 34h58v330h-38q-14-170-20-330z", "#FFFFFF", 'opacity=".82"') + R(20, 28, 352, 8, "#6B4C3A")
    s += P("M70 372h260l130 128H150z", "#FFF1D2", 'opacity=".35"')
    s += R(430, 208, 350, 170, "#7A5A45", 'rx="10"') + R(560, 70, 96, 96, "#6B4C3A") + R(568, 78, 80, 80, "#F5EBDD") + C(608, 112, 20, throw) + P("M568 132q40-24 80 0v26h-80z", "#3F7A5A")
    if twin:
        for x in (440, 618): s += R(x, 288, 158, 128, "#FFFFFF", 'rx="12"') + R(x, 338, 158, 92, throw, 'rx="6"') + R(x+28, 262, 100, 42, "#F2F6F5", 'rx="14"')
    else: s += R(446, 286, 322, 130, "#FFFFFF", 'rx="14"') + R(446, 340, 322, 92, throw, 'rx="6"') + R(446, 340, 322, 14, "#FFFFFF", 'opacity=".5"') + R(472, 256, 124, 50, "#F2F6F5", 'rx="16"') + R(616, 256, 124, 50, "#E3EAE8", 'rx="16"')
    s += P("M446 430h12v26h-12zM756 430h12v26h-12z", "#5C4333") + R(372, 312, 52, 90, "#8A654B") + R(372, 312, 52, 8, "#A97F59") + R(395, 272, 6, 40, "#C99B3F") + P("M374 274h48l-10-38h-28z", "#F6D58A")
    return svg(s, alt, d)

def terrace(c, t, alt):
    s, d = sky(t, (640, 100)); i, d2 = grad("#7CCBD2", "#3E97A8")
    s += back(c, TONES[c]) + R(0, 340, 800, 160, "#E9DCC8") + P("M0 326h800v8H0z", "#6B4C3A") + P("".join(f"M{x} 334h5v26h-5z" for x in range(10, 800, 34)), "#6B4C3A")
    s += P("M250 384h500l50 116H200z", "#FFFFFF") + P("M264 394h474l44 106H222z", f"url(#{i})") + P("M320 420h110v4H320zM500 446h140v4H500zM300 474h120v4H300z", "#D5F0F0")
    s += R(116, 205, 7, 190, "#6B4C3A") + P("M10 232Q118 130 228 232z", "#0E5A50") + P("M118 180Q180 190 228 232H140z", "#0A463E")
    s += P("M30 400l110 0 44-44 12 8-46 52H30z", "#F4B23C") + P("M40 416h8v30h-8zM140 416h8v30h-8z", "#6B4C3A")
    return svg(s, alt, d + d2)

def breakfast(alt):
    s = R(0, 0, 800, 500, "#DCE8E2") + R(0, 0, 800, 170, "#F7F1E6") + P("".join(f"M{x} 0h40v170h-40z" for x in range(0, 800, 80)), "#EADFCB") + R(0, 170, 800, 330, "#B98A62") + P("M0 250h800v3H0zM0 335h800v3H0zM0 425h800v3H0z", "#A0744F")
    s += '<ellipse cx="338" cy="352" rx="176" ry="92" fill="#000" opacity=".14"/><ellipse cx="325" cy="338" rx="176" ry="92" fill="#FFFFFF"/><ellipse cx="325" cy="336" rx="128" ry="62" fill="#EEF3F1"/>'
    s += P("M225 340q20-66 96-58t84 62q-24-28-82-26t-98 22z", "#DE9A48") + P("M262 304l18 24M304 288l8 28M350 290l-6 28", "none", 'stroke="#B8722B" stroke-width="7" stroke-linecap="round"') + C(300, 362, 14, "#C8384B") + C(332, 370, 14, "#D94F5E") + C(364, 360, 13, "#C8384B")
    s += '<ellipse cx="600" cy="382" rx="92" ry="40" fill="#EEF3F1"/>' + P("M540 280h120q0 92-60 92t-60-92z", "#FFFFFF") + P("M656 296q44-2 38 30t-50 28v-12q32 0 34-16t-24-14z", "#FFFFFF") + '<ellipse cx="600" cy="280" rx="60" ry="17" fill="#6B4C3A"/>'
    s += R(120, 90, 92, 150, "#F4B23C", 'rx="8"') + R(120, 90, 92, 34, "#FFFFFF", 'opacity=".55"') + R(178, 124, 34, 116, "#D99420", 'rx="6"')
    s += P("M520 200h80l-10-90h-60z", "#0E5A50") + "".join(C(x, y, 22, f) for x, y, f in [(530,90,"#F0A9B2"),(566,66,"#F9CDD0"),(598,96,"#F0A9B2"),(560,104,"#FFFFFF")])
    return svg(s, alt)
