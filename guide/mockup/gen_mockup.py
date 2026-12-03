#!/usr/bin/env python3
"""Generate guide/mockup/app-mockup.svg: a review mockup of the Bangkok zoning envelope tool.

Numbers come from src/rules/mock-assumed.json (MOCK, unverified) and are worked out
consistently below, so the mockup's floor areas, FAR, OSR and heights add up.
"""
import math

W, H = 1800, 1180
out = []
def add(s): out.append(s)
def esc(t): return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
def text(x, y, t, size=13, fill="#1f2937", weight="normal", anchor="start", extra=""):
    add(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" font-weight="{weight}" text-anchor="{anchor}" {extra}>{esc(t)}</text>')
def rect(x, y, w, h, fill="#fff", stroke="none", rx=0, sw=1, extra=""):
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')
def poly(pts, fill="none", stroke="#000", sw=1, extra=""):
    p = " ".join(f"{a:.1f},{b:.1f}" for a, b in pts)
    add(f'<polygon points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')
def line(x1, y1, x2, y2, stroke="#000", sw=1, extra=""):
    add(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')
def badge(x, y, t, fill, fg="#fff", size=11, w=None):
    w = w or (len(t) * size * 0.62 + 12)
    rect(x, y - size - 3, w, size + 8, fill=fill, rx=(size + 8) / 2)
    text(x + w / 2, y + 1, t, size=size, fill=fg, weight="bold", anchor="middle")
    return w
def callout(x, y, n):
    add(f'<circle cx="{x}" cy="{y}" r="11" fill="#db2777" stroke="#fff" stroke-width="2"/>')
    text(x, y + 4, str(n), size=11, fill="#fff", weight="bold", anchor="middle")
def toggle(x, y, on=True):
    rect(x, y, 30, 16, fill="#2563eb" if on else "#cbd5e1", rx=8)
    add(f'<circle cx="{x + (22 if on else 8)}" cy="{y + 8}" r="6" fill="#fff"/>')

# ---------------------------------------------------------------- worked numbers (MOCK rules)
A_PLOT = 30 * 25 + 60 * 25           # L-shape: 2,250 m2
FAR, OSR, OPEN_MIN = 2.5, 0.30, 0.20
W_ROAD, SLOPE, FLOOR_H = 12.0, 2.0, 3.2
# Design A: tower-on-podium (high-rise band)
A_pod, A_tow = 48 * 12.5, 28 * 12.5   # 600, 350
A_floors = [A_pod] * 3 + [A_tow] * 7
A_gfa = sum(A_floors)                 # 4,250
A_h = len(A_floors) * FLOOR_H         # 32.0
A_open = A_PLOT - A_pod               # 1,650
# Design B: slab/courtyard (mid band)
B_fp = 52 * 10 + 10 * 31              # 830
B_floors = [B_fp] * 5
B_gfa = sum(B_floors)                 # 4,150
B_h = len(B_floors) * FLOOR_H         # 16.0
B_open = A_PLOT - B_fp                # 1,420
# Design C: comparison, fails OSR
C_fp, C_n = 620, 9
C_gfa, C_open = C_fp * C_n, A_PLOT - 620

def fmt(n): return f"{n:,.0f}"

# ---------------------------------------------------------------- canvas
add(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" '
    'font-family="Inter, \'Segoe UI\', \'Noto Sans\', \'Noto Sans Thai\', Arial, sans-serif">')
add('<defs>'
    '<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
    '<line x1="0" y1="0" x2="0" y2="6" stroke="#f59e0b" stroke-width="1.2"/></pattern>'
    '<filter id="sh" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="1" stdDeviation="2" flood-opacity="0.12"/></filter>'
    '</defs>')
rect(0, 0, W, H, fill="#eef1f5")

# ---------------------------------------------------------------- top bar
rect(0, 0, W, 56, fill="#0f172a")
text(24, 35, "Plot Envelope · Bangkok", size=20, fill="#fff", weight="bold")
text(300, 35, "What can I build on this plot?", size=14, fill="#94a3b8")
bx = 540
bx += badge(bx, 34, "Zone: Residential, condo OK (code TBC)", "#334155") + 8
bx += badge(bx, 34, "Bangkok Plan B.E. 2556 (2013)", "#334155") + 8
badge(bx, 34, "Rules: 0 / 14 verified · MOCK values", "#b45309")
rect(1385, 14, 285, 28, fill="#fef3c7", rx=6)
text(1527, 33, "Indicative only, not a legal opinion", size=13, fill="#92400e", weight="bold", anchor="middle")
rect(1682, 14, 98, 28, fill="#1e293b", stroke="#475569", rx=6)
text(1731, 33, "Export PDF", size=13, fill="#e2e8f0", anchor="middle")
callout(1527, 52, 12)

# ---------------------------------------------------------------- left panel: inputs
LX, LY, LW, LH = 16, 72, 330, 1000
rect(LX, LY, LW, LH, fill="#fff", rx=10, extra='filter="url(#sh)"')
y = LY + 30
text(LX + 18, y, "INPUTS", size=12, fill="#64748b", weight="bold")

def section(title, n=None):
    global y
    y += 30
    text(LX + 18, y, title, size=15, weight="bold")
    if n: callout(LX + LW - 22, y - 5, n)
    y += 8

section("1  Plot", 1)
for i, (lbl, on) in enumerate([("Draw polygon", True), ("Edit vertices", False), ("Clear", False)]):
    rect(LX + 18 + i * 100, y + 6, 94, 28, fill="#2563eb" if on else "#f1f5f9", stroke="#cbd5e1", rx=6)
    text(LX + 65 + i * 100, y + 25, lbl, size=12, fill="#fff" if on else "#334155", anchor="middle")
y += 54
text(LX + 18, y, f"Area {fmt(A_PLOT)} m²  ·  6 vertices  ·  6 edges", size=13)
y += 20
text(LX + 18, y, "✓ Valid polygon (not self-intersecting)", size=12, fill="#15803d")

section("2  Location / zone", 2)
rect(LX + 18, y + 6, LW - 36, 30, fill="#f8fafc", stroke="#cbd5e1", rx=6)
text(LX + 30, y + 26, "13.7360 N, 100.5655 E  ·  Khlong Toei", size=12, fill="#334155")
y += 54
text(LX + 18, y, "✓ Inside supported zone (looked up from plot)", size=12, fill="#15803d")
y += 18
text(LX + 18, y, "Outside / across zones → message, no result", size=11, fill="#64748b")

section("3  Road it faces", 3)
text(LX + 18, y + 18, "Road edge(s): click an edge on the map", size=12, fill="#334155")
rect(LX + 18, y + 28, 66, 24, fill="#dbeafe", stroke="#2563eb", rx=5)
text(LX + 51, y + 45, "E1 road", size=12, fill="#1d4ed8", anchor="middle", weight="bold")
text(LX + 94, y + 45, "Sukhumvit Soi 31", size=12, fill="#334155")
y += 74
text(LX + 18, y, "Right-of-way width W", size=12, fill="#334155")
rect(LX + 170, y - 16, 70, 24, fill="#fff", stroke="#94a3b8", rx=5)
text(LX + 205, y + 1, "12.0 m", size=13, anchor="middle", weight="bold")
badge(LX + 248, y, "user-entered", "#e0e7ff", fg="#3730a3", size=10)
y += 18
text(LX + 18, y, "OSM width tag 8 m = carriageway only, overridden", size=11, fill="#64748b")
y += 18
text(LX + 18, y, "Frontage (derived): 60.0 m  ·  public road ✓", size=12, fill="#334155")

section("4  Building type", 4)
for i, (lbl, on) in enumerate([("Condo", True), ("Office", False), ("Hotel", False)]):
    rect(LX + 18 + i * 98, y + 6, 94, 28, fill="#0f172a" if on else "#f1f5f9", stroke="#cbd5e1", rx=6)
    text(LX + 65 + i * 98, y + 25, lbl, size=12, fill="#fff" if on else "#94a3b8", anchor="middle")
y += 50
text(LX + 18, y, "Office / Hotel: shown only if modelled (cut order)", size=11, fill="#64748b")

section("5  Edges")
rows = [("E1", "road", "7.0", True), ("E2", "side", "5.0", True), ("E3", "rear", "5.0", True),
        ("E4", "side", "4.0", False), ("E5", "side", "5.0", True), ("E6", "side", "5.0", True)]
y += 8
text(LX + 18, y + 4, "Edge   Class       Openings   Setback*", size=11, fill="#64748b")
for e, c, d, op in rows:
    y += 24
    text(LX + 18, y + 4, e, size=12, weight="bold")
    rect(LX + 56, y - 10, 70, 20, fill="#f1f5f9", stroke="#cbd5e1", rx=4)
    text(LX + 64, y + 4, c + " ▾", size=11, fill="#334155")
    toggle(LX + 150, y - 8, op)
    text(LX + 230, y + 4, f"{d} m", size=12)
    if e == "E4":
        text(LX + 272, y + 4, "blank wall", size=10, fill="#64748b")
y += 22
text(LX + 18, y, "* high-rise band; openings add 1.0 m (MOCK)", size=11, fill="#64748b")

section("6  Rules on / off", 7)
text(LX + 18, y + 14, "Switch a rule off to see what it does to the envelope", size=11, fill="#64748b")
y += 22
for lbl, on, delta in [("FAR (floor area ratio)", True, ""), ("OSR (open space ratio)", True, ""),
                       ("Min. open-space share", True, ""), ("Road setback", True, ""),
                       ("Side / rear setbacks", True, ""), ("Road-width height plane", True, "off → +36 m"),
                       ("Size class by road width", True, "")]:
    y += 24
    toggle(LX + 18, y - 12, on)
    text(LX + 58, y + 1, lbl, size=12, fill="#1f2937" if on else "#94a3b8")
    if delta:
        badge(LX + 228, y + 1, delta, "#fce7f3", fg="#9d174d", size=10)

# live badge
y += 40
rect(LX + 18, y - 18, LW - 36, 30, fill="#ecfdf5", stroke="#86efac", rx=6)
add(f'<circle cx="{LX + 34}" cy="{y - 3}" r="5" fill="#22c55e"/>')
text(LX + 46, y + 2, "Live: recomputed in 38 ms · no reload", size=12, fill="#166534", weight="bold")
callout(LX + LW - 22, y - 3, 11)

# ---------------------------------------------------------------- center: 3D view
CX0, CY0, CW, CH = 362, 72, 900, 700
rect(CX0, CY0, CW, CH, fill="#dfe6ee", rx=10, extra='filter="url(#sh)"')
add(f'<clipPath id="c3d"><rect x="{CX0}" y="{CY0}" width="{CW}" height="{CH}" rx="10"/></clipPath>')
add('<g clip-path="url(#c3d)">')

S = 3.35
OX, OY = CX0 + 470, CY0 + 330
def P(x, y, z=0.0):
    return (OX + (x - y) * 0.866 * S, OY + (x + y) * 0.5 * S - z * S)

# ground roads
def ground(pts, fill, stroke="none", sw=1, extra=""):
    poly([P(x, y) for x, y in pts], fill=fill, stroke=stroke, sw=sw, extra=extra)
ground([(-60, 50), (130, 50), (130, 62), (-60, 62)], "#9aa5b1")                     # Soi 31 (front)
ground([(-20, -60), (-8, -60), (-8, 50), (-20, 50)], "#aeb7c1")                     # lane (left)
ground([(-60, 52), (130, 52), (130, 52.3), (-60, 52.3)], "#fff")
for xx in range(-55, 130, 9):
    ground([(xx, 55.8), (xx + 4, 55.8), (xx + 4, 56.2), (xx, 56.2)], "#f8fafc")
sx, sy = P(105, 56)
text(sx, sy + 4, "Sukhumvit Soi 31 · ROW 12 m", size=12, fill="#0f172a", weight="bold",
     extra=f'transform="rotate(-30 {sx:.1f} {sy:.1f})"')
sx, sy = P(-14, -40)
text(sx, sy, "Soi 31/1 · 6 m", size=11, fill="#0f172a", extra=f'transform="rotate(30 {sx:.1f} {sy:.1f})"')

def box(x0, y0, x1, y1, h, top="#cfd6de", left="#b7c0ca", right="#a3adb8", stroke="#8a95a1", op=1.0, sw=0.7):
    o = f'fill-opacity="{op}"'
    poly([P(x0, y1, 0), P(x1, y1, 0), P(x1, y1, h), P(x0, y1, h)], fill=left, stroke=stroke, sw=sw, extra=o)
    poly([P(x1, y0, 0), P(x1, y1, 0), P(x1, y1, h), P(x1, y0, h)], fill=right, stroke=stroke, sw=sw, extra=o)
    poly([P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h)], fill=top, stroke=stroke, sw=sw, extra=o)

context = [(-55, -55, -25, -25, 52), (10, -60, 40, -38, 30), (50, -62, 85, -32, 84), (70, -25, 100, 18, 22),
           (-55, -15, -25, 15, 12), (-55, 20, -28, 46, 38), (72, 22, 100, 46, 16), (105, -10, 125, 46, 64),
           (-50, 66, -20, 95, 18), (-10, 66, 22, 92, 20), (30, 66, 62, 95, 12), (70, 66, 100, 90, 14),
           (105, 66, 128, 96, 26)]
for b in sorted(context, key=lambda b: b[2] + b[3]):
    if b[1] < 50:
        box(*b)

# plot outline on ground (L-shape, road edge y=50)
plot = [(0, 0), (30, 0), (30, 25), (60, 25), (60, 50), (0, 50)]
ground(plot, "#fde68a", stroke="#b45309", sw=2, extra='fill-opacity="0.55"')
# edge labels
for lbl, (x, y_) in [("E1", (30, 50)), ("E2", (0, 25)), ("E3", (15, 0)), ("E4", (30, 12)), ("E5", (45, 25)), ("E6", (60, 37))]:
    px, py = P(x, y_)
    rect(px - 12, py - 9, 24, 16, fill="#b45309" if lbl != "E1" else "#1d4ed8", rx=3)
    text(px, py + 3, lbl, size=10, fill="#fff", weight="bold", anchor="middle")

# envelope (high-rise band), round cap at reflex vertex (30,25), top clipped by road plane, view cap 74 m
def env_ring():
    pts = [(5, 5), (25, 5), (25, 25)]
    for k in range(1, 8):
        a = math.pi + k * (math.pi / 2) / 8     # from (25,25) around centre (30,25) to (30,30)
        pts.append((30 + 5 * math.cos(a), 25 - 5 * math.sin(a)))
    pts += [(30, 30), (55, 30), (55, 43), (5, 43)]
    return pts
def hplane(y_):
    return min(SLOPE * ((50 - y_) + W_ROAD), 74.0)
ring = env_ring()
top = [P(x, y_, hplane(y_)) for x, y_ in ring]
# side faces (translucent)
for i in range(len(ring)):
    a, b = ring[i], ring[(i + 1) % len(ring)]
    poly([P(*a, 0), P(*b, 0), P(*b, hplane(b[1])), P(*a, hplane(a[1]))], fill="#60a5fa", stroke="#2563eb", sw=0.6,
         extra='fill-opacity="0.10" stroke-opacity="0.55"')
poly(top, fill="#60a5fa", stroke="#1d4ed8", sw=1.2, extra='fill-opacity="0.16" stroke-dasharray="5 3"')
# envelope footprint
ground(ring, "none", stroke="#1d4ed8", sw=1.6, extra='stroke-dasharray="6 3"')

# design A: podium + tower
box(6, 30, 54, 42.5, 3 * FLOOR_H, top="#fb923c", left="#f97316", right="#ea580c", stroke="#9a3412", op=0.95)
box(22, 30, 50, 42.5, A_h, top="#fdba74", left="#fb923c", right="#f97316", stroke="#9a3412", op=0.95)
for k in range(4, 11):
    z = k * FLOOR_H
    add(f'<polyline points="{P(22, 42.5, z)[0]:.1f},{P(22, 42.5, z)[1]:.1f} {P(50, 42.5, z)[0]:.1f},{P(50, 42.5, z)[1]:.1f} '
        f'{P(50, 30, z)[0]:.1f},{P(50, 30, z)[1]:.1f}" fill="none" stroke="#9a3412" stroke-width="0.4" stroke-opacity="0.6"/>')

# road-plane indicator: section line from road far side to envelope front top
a1, a2 = P(-2, 62, 0), P(-2, 43, hplane(43))
line(*a1, *a2, stroke="#db2777", sw=1.6, extra='stroke-dasharray="4 3"')
rect(a2[0] - 250, a2[1] - 22, 244, 22, fill="#fff", rx=4, stroke="#f9a8d4")
text(a2[0] - 242, a2[1] - 7, "Height plane h = 2 × (d + W): 38 m at front", size=11, fill="#9d174d", weight="bold")

# front-row context buildings across the road (drawn last: nearer the viewer)
for b in sorted(context, key=lambda b: b[2] + b[3]):
    if b[1] >= 50:
        box(*b, op=0.55)

add('</g>')

# 3D toolbar & legend
rect(CX0 + 14, CY0 + 14, 236, 32, fill="#fff", rx=6, stroke="#cbd5e1")
for i, (lbl, on) in enumerate([("2D map", False), ("3D", True), ("Plan", False)]):
    rect(CX0 + 18 + i * 76, CY0 + 18, 72, 24, fill="#0f172a" if on else "#fff", rx=4)
    text(CX0 + 54 + i * 76, CY0 + 35, lbl, size=12, fill="#fff" if on else "#334155", anchor="middle")
rect(CX0 + 14, CY0 + 54, 236, 26, fill="#fff", rx=6, stroke="#cbd5e1")
text(CX0 + 24, CY0 + 72, "Showing: Design A · high-rise envelope ▾", size=12, fill="#334155")
# compass
cx_, cy_ = CX0 + CW - 40, CY0 + 40
add(f'<circle cx="{cx_}" cy="{cy_}" r="20" fill="#fff" stroke="#cbd5e1"/>')
poly([(cx_, cy_ - 15), (cx_ - 6, cy_ + 2), (cx_ + 6, cy_ + 2)], fill="#dc2626", stroke="none")
text(cx_, cy_ + 15, "N", size=10, anchor="middle", weight="bold")
# legend
lx_, ly_ = CX0 + CW - 262, CY0 + 76
rect(lx_, ly_, 248, 150, fill="#fff", rx=8, stroke="#cbd5e1", extra='fill-opacity="0.95"')
text(lx_ + 12, ly_ + 22, "Layers", size=12, weight="bold")
for i, (sw_, lbl, on) in enumerate([("#fde68a", "Plot (drawn)", True), ("#60a5fa", "Buildable envelope", True),
                                    ("#fb923c", "Concept design", True), ("#cfd6de", "OSM buildings (real)", True),
                                    ("#db2777", "Height plane", True)]):
    yy = ly_ + 42 + i * 21
    rect(lx_ + 12, yy - 10, 14, 12, fill=sw_, stroke="#64748b", sw=0.5)
    text(lx_ + 34, yy, lbl, size=12)
    toggle(lx_ + 204, yy - 11, on)
# attribution + estimated heights
rect(CX0 + 14, CY0 + CH - 34, 560, 22, fill="#fff", rx=4, extra='fill-opacity="0.9"')
text(CX0 + 22, CY0 + CH - 18, "© OpenStreetMap contributors · OpenFreeMap · grey heights from OSM; 4 of 13 estimated (levels × 3 m)",
     size=11, fill="#475569")
rect(CX0 + CW - 240, CY0 + CH - 34, 226, 22, fill="#fff", rx=4, extra='fill-opacity="0.9"')
text(CX0 + CW - 230, CY0 + CH - 18, "Orbit 60 fps · drag vertex to edit", size=11, fill="#475569")
callout(CX0 + 600, CY0 + 300, 9)
callout(CX0 + 470, CY0 + 120, 6)
callout(CX0 + 240, CY0 + 190, 7)

# ---------------------------------------------------------------- inset: 2D plan with setbacks
IX, IY, IW, IH = CX0 + 14, CY0 + 410, 270, 250
rect(IX, IY, IW, IH, fill="#fff", rx=8, stroke="#cbd5e1", extra='fill-opacity="0.97"')
text(IX + 12, IY + 20, "Plan: envelope follows the outline", size=12, weight="bold")
ps = 3.4
def Q(x, y_): return (IX + 30 + x * ps, IY + 40 + y_ * ps)
poly([Q(*p) for p in plot], fill="#fef3c7", stroke="#b45309", sw=1.6)
poly([Q(*p) for p in ring], fill="#dbeafe", stroke="#1d4ed8", sw=1.3, extra='stroke-dasharray="4 2"')
# road strip
poly([Q(-5, 50), Q(65, 50), Q(65, 58), Q(-5, 58)], fill="#cbd5e1", stroke="none")
text(Q(30, 55.5)[0], Q(30, 55.5)[1], "Road · W 12 m", size=10, fill="#0f172a", anchor="middle")
# dimension markers
def dim(p1, p2, lbl, dx=0, dy=0):
    a, b = Q(*p1), Q(*p2)
    line(*a, *b, stroke="#db2777", sw=1.1)
    text((a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy, lbl, size=10, fill="#9d174d", weight="bold", anchor="middle")
dim((15, 43), (15, 50), "7.0", dx=12, dy=4)
dim((0, 15), (5, 15), "5.0", dy=-4)
dim((55, 37), (60, 37), "5.0", dy=-4)
dim((12, 0), (12, 5), "5.0", dx=12, dy=4)
c = Q(30, 25)
add(f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="{5 * ps:.1f}" fill="none" stroke="#db2777" stroke-dasharray="2 2"/>')
text(c[0] + 22, c[1] - 6, "r 5.0 at inner corner", size=10, fill="#9d174d")
text(IX + 12, IY + IH - 12, "Envelope 1,155 m² (high-rise band) · min distances ✓", size=10, fill="#334155")

# ---------------------------------------------------------------- bottom-center: floor areas
FX, FY, FW, FH = CX0, CY0 + CH + 14, CW, 286
rect(FX, FY, FW, FH, fill="#fff", rx=10, extra='filter="url(#sh)"')
text(FX + 18, FY + 28, "Floor areas · Design A (tower on podium)", size=15, weight="bold")
callout(FX + FW - 24, FY + 22, 8)
text(FX + 18, FY + 50, "Every floor is a footprint inside the envelope; totals are the sum of floors.", size=12, fill="#64748b")
cols = [("Floor", 18), ("Use", 90), ("Footprint", 230), ("Area m²", 330), ("Height to top", 430)]
for t, dx in cols:
    text(FX + dx, FY + 78, t, size=11, fill="#64748b", weight="bold")
line(FX + 18, FY + 86, FX + 540, FY + 86, stroke="#e2e8f0")
groups = [("1–3", "Podium: lobby, parking", "48.0 × 12.5", A_pod, 3), ("4–10", "Tower: residential", "28.0 × 12.5", A_tow, 7)]
yy = FY + 106
z = 0
for fl, use, fp, ar, n in groups:
    z += n * FLOOR_H
    text(FX + 18, yy, fl, size=12, weight="bold"); text(FX + 90, yy, use, size=12)
    text(FX + 230, yy, fp, size=12); text(FX + 330, yy, f"{fmt(ar)} × {n} = {fmt(ar * n)}", size=12)
    text(FX + 430, yy, f"{z:.1f} m", size=12)
    yy += 24
line(FX + 18, yy - 12, FX + 540, yy - 12, stroke="#e2e8f0")
text(FX + 18, yy + 6, "Total GFA", size=13, weight="bold")
text(FX + 330, yy + 6, f"{fmt(A_gfa)} m²  ✓ sum of floors", size=13, weight="bold", fill="#15803d")
text(FX + 18, yy + 30, f"Plot {fmt(A_PLOT)} m² · FAR used {A_gfa / A_PLOT:.2f} of 2.50 · coverage {A_pod / A_PLOT:.0%} · "
     f"open space {fmt(A_open)} m²", size=12, fill="#334155")
text(FX + 18, yy + 50, f"Max GFA for this design = min(FAR × A = {fmt(FAR * A_PLOT)}, (A − footprint) / OSR = {fmt(A_open / OSR)}) "
     f"= {fmt(min(FAR * A_PLOT, A_open / OSR))} m²", size=12, fill="#334155")
# stacked bar of floors
bx0, by0 = FX + 590, FY + 70
text(bx0, by0 - 8, "Section (to scale)", size=11, fill="#64748b")
for k, ar in enumerate(A_floors):
    wpx = ar / 600 * 220
    rect(bx0 + (220 - wpx) / 2 + 40, by0 + 178 - (k + 1) * 11, wpx, 10, fill="#fb923c" if k < 3 else "#fdba74", stroke="#9a3412", sw=0.5)
line(bx0 + 20, by0 + 172, bx0 + 300, by0 + 172, stroke="#475569")
line(bx0 + 20, by0 + 172 - 38 / 3.2 * 11, bx0 + 300, by0 + 172 - 38 / 3.2 * 11, stroke="#db2777", sw=1.2, extra='stroke-dasharray="4 3"')
text(bx0 + 302, by0 + 172 - 38 / 3.2 * 11 + 4, "38 m cap", size=10, fill="#9d174d")
line(bx0 + 20, by0 + 172 - 23 / 3.2 * 11, bx0 + 300, by0 + 172 - 23 / 3.2 * 11, stroke="#64748b", sw=0.8, extra='stroke-dasharray="2 3"')
text(bx0 + 302, by0 + 172 - 23 / 3.2 * 11 + 4, "23 m high-rise", size=10, fill="#64748b")

# ---------------------------------------------------------------- right panel: rules + designs
RX, RY, RW = 1278, 72, 506
rect(RX, RY, RW, 1000, fill="#fff", rx=10, extra='filter="url(#sh)"')
text(RX + 18, RY + 30, "APPLICABLE RULES", size=12, fill="#64748b", weight="bold")
callout(RX + RW - 22, RY + 24, 5)
rules = [
    ("Floor area ratio (FAR)", "2.5", f"max {fmt(FAR * A_PLOT)} m²", "Zone plan, cl. TBC"),
    ("Open space ratio (OSR)", "30 %", "of total floor area", "Zone plan, cl. TBC"),
    ("Min. open space of plot", "20 %", "residential", "MR 55, cl. TBC"),
    ("Road setback (E1)", "6.0 m", "+1.0 m openings", "MR 55, cl. TBC"),
    ("Side / rear setbacks", "4.0 m", "+1.0 m openings", "MR 55, cl. TBC"),
    ("Height vs road width", "2 × (d + W)", "38 m at front line", "MR 55, cl. TBC"),
    ("Zone height cap", "none", "no zone cap", "Zone plan, cl. TBC"),
    ("Size class (W = 12 m)", "Large", "≥ 2,000 m² allowed", "MR 33 / 55, TBC"),
]
yy = RY + 56
text(RX + 18, yy, "Rule", size=11, fill="#64748b", weight="bold"); text(RX + 196, yy, "Value", size=11, fill="#64748b", weight="bold")
text(RX + 300, yy, "Source", size=11, fill="#64748b", weight="bold")
for name, val, note, src in rules:
    yy += 38
    line(RX + 18, yy - 24, RX + RW - 18, yy - 22, stroke="#f1f5f9")
    text(RX + 18, yy - 4, name, size=12, weight="bold"); text(RX + 18, yy + 10, note, size=10, fill="#64748b")
    text(RX + 196, yy + 2, val, size=13, weight="bold")
    text(RX + 300, yy - 4, src, size=11, fill="#2563eb", extra='text-decoration="underline"')
    badge(RX + 196, yy + 18, "not yet verified", "#fef3c7", fg="#92400e", size=9)
yy += 30
text(RX + 18, yy, "Hover a rule: Thai clause text + English summary. Not modelled: EIA, parking, FAR bonus.", size=10, fill="#64748b")

# design cards
yy += 22
text(RX + 18, yy + 4, "CONCEPT DESIGNS", size=12, fill="#64748b", weight="bold")
callout(RX + RW - 22, yy, 10)
def card(x, y0, w, title, sub, stats, checks, selected, thumb):
    h = 64 + 20 * len(checks) + 40
    rect(x, y0, w, h, fill="#fff7ed" if selected else "#f8fafc", stroke="#f97316" if selected else "#cbd5e1", rx=8, sw=2 if selected else 1)
    text(x + 12, y0 + 22, title, size=13, weight="bold")
    text(x + 12, y0 + 38, sub, size=10, fill="#64748b")
    thumb(x + w - 58, y0 + 8)
    for i, s in enumerate(stats):
        text(x + 12, y0 + 58 + i * 15, s, size=11, fill="#334155")
    cy = y0 + 58 + len(stats) * 15 + 8
    for lbl, ok, num in checks:
        text(x + 12, cy, "✓" if ok else "✗", size=12, fill="#15803d" if ok else "#dc2626", weight="bold")
        text(x + 28, cy, lbl, size=11)
        text(x + w - 12, cy, num, size=10, fill="#64748b", anchor="end")
        cy += 18
    return cy
def thumbA(x, y0):
    rect(x, y0, 46, 46, fill="#fff", stroke="#e2e8f0", rx=4)
    rect(x + 6, y0 + 28, 34, 12, fill="#fb923c"); rect(x + 18, y0 + 6, 18, 22, fill="#fdba74", stroke="#9a3412", sw=0.5)
def thumbB(x, y0):
    rect(x, y0, 46, 46, fill="#fff", stroke="#e2e8f0", rx=4)
    rect(x + 4, y0 + 22, 38, 18, fill="#a78bfa"); rect(x + 4, y0 + 10, 10, 12, fill="#a78bfa")
cw_ = (RW - 48) / 2
checksA = [("FAR", True, f"{A_gfa / A_PLOT:.2f} ≤ 2.50"), ("OSR", True, f"{A_open / A_gfa:.0%} ≥ 30%"),
           ("Open share", True, f"{A_open / A_PLOT:.0%} ≥ 20%"), ("Setbacks", True, "7.0 / 5.0 m"),
           ("Height plane", True, "32 ≤ 38 m"), ("Size class", True, "Large, W 12")]
checksB = [("FAR", True, f"{B_gfa / A_PLOT:.2f} ≤ 2.50"), ("OSR", True, f"{B_open / B_gfa:.0%} ≥ 30%"),
           ("Open share", True, f"{B_open / A_PLOT:.0%} ≥ 20%"), ("Setbacks", True, "5.0 / 3.5 m"),
           ("Height plane", True, "16 ≤ 34 m"), ("Size class", True, "Large, W 12")]
end1 = card(RX + 18, yy + 16, cw_, "A · Tower on podium", "High-rise band · selected",
            [f"10 floors · {A_h:.0f} m", f"GFA {fmt(A_gfa)} m² · 3×600 + 7×350"], checksA, True, thumbA)
end2 = card(RX + 30 + cw_, yy + 16, cw_, "B · Slab + courtyard", "Mid-rise band (< 23 m)",
            [f"5 floors · {B_h:.0f} m", f"GFA {fmt(B_gfa)} m² · 5×830"], checksB, False, thumbB)
for x_ in (RX + 18, RX + 30 + cw_):
    badge(x_ + 12, end1 + 10, "PASS*", "#15803d", size=11)
yy = end1 + 32
text(RX + 18, yy, "* Pass against MOCK values. Each row links to its rule and source.", size=10, fill="#92400e")
yy += 16
rect(RX + 18, yy, RW - 36, 50, fill="#fef2f2", stroke="#fecaca", rx=8)
text(RX + 30, yy + 20, f"C · Max-FAR block (comparison) · 9 floors · GFA {fmt(C_gfa)} m²", size=12, weight="bold")
text(RX + 30, yy + 38, f"✗ OSR: open {fmt(C_open)} m² < 30% × {fmt(C_gfa)} = {fmt(OSR * C_gfa)} m² → FAIL (shown for comparison)",
     size=11, fill="#b91c1c")


yy += 70
rect(RX + 18, yy, RW - 36, 132, fill="#f8fafc", stroke="#cbd5e1", rx=8)
text(RX + 30, yy + 22, "What limits Design A", size=13, weight="bold")
lim = [("Height", "road-width plane binds: 38 m at tower front (no zone cap)"),
       ("Floor area", f"OSR binds before FAR: {fmt(A_open / OSR)} < {fmt(FAR * A_PLOT)} m²"),
       ("Footprint", "high-rise setbacks 7.0 / 5.0 m (band ≥ 23 m, whole building)"),
       ("Size class", "Large allowed on 12 m road; extra-large blocked")]
for i, (k_, v_) in enumerate(lim):
    text(RX + 30, yy + 46 + i * 21, k_, size=12, weight="bold")
    text(RX + 120, yy + 46 + i * 21, v_, size=11, fill="#334155")
yy += 146
rect(RX + 18, yy, RW - 36, 58, fill="#fdf2f8", stroke="#f9a8d4", rx=8)
text(RX + 30, yy + 22, "Mockup note for review", size=12, weight="bold", fill="#9d174d")
text(RX + 30, yy + 42, "Plan req 2 shows unverified rows as 'unverified' (no pass/fail). Mockup shows PASS*.", size=11, fill="#9d174d")

# ---------------------------------------------------------------- requirement key
KX, KY = 16, 1086
rect(KX, KY, W - 32, 82, fill="#fff", rx=10, stroke="#f9a8d4")
text(KX + 16, KY + 22, "Brief coverage (pink markers)", size=13, weight="bold", fill="#9d174d")
key = ["1 Any plot shape, drawn on map", "2 Location → zone (one zone)", "3 Road faced + width", "4 Building type",
       "5 Rules: FAR, open space, setbacks, height + sources", "6 Envelope follows real outline", "7 Each rule visibly changes it",
       "8 Floor areas add up", "9 Real site: OSM buildings + roads in 3D", "10 ≥ 2 designs, pass/fail checklists",
       "11 Live: updates, no reload", "12 Finished: notice, export, clean UI"]
for i, k in enumerate(key):
    cx2 = KX + 16 + (i % 6) * 292
    cy2 = KY + 46 + (i // 6) * 22
    add(f'<circle cx="{cx2 + 6}" cy="{cy2 - 4}" r="7" fill="#db2777"/>')
    n, rest = k.split(" ", 1)
    text(cx2 + 6, cy2, n, size=9, fill="#fff", weight="bold", anchor="middle")
    text(cx2 + 18, cy2, rest, size=11)

add("</svg>")
open(__file__.replace("gen_mockup.py", "app-mockup.svg"), "w", encoding="utf-8").write("\n".join(out))
print("ok", A_gfa, B_gfa, C_gfa)
