import math
import json
from collections import Counter

DXF_PATH = '/Users/tanushree/.gemini/antigravity/scratch/3d-house-project/source_plans/PLAN.dxf'

with open(DXF_PATH, 'r', encoding='utf-8', errors='replace') as f:
    lines = [line.rstrip('\r\n') for line in f]
pairs = []
i = 0
while i < len(lines) - 1:
    try:
        pairs.append((int(lines[i].strip()), lines[i+1]))
        i += 2
    except ValueError:
        i += 1

sections = {}
i = 0
while i < len(pairs):
    if pairs[i] == (0, 'SECTION'):
        name = pairs[i+1][1]
        start = i + 2
        end = start
        while end < len(pairs) and pairs[end] != (0, 'ENDSEC'):
            end += 1
        sections[name] = pairs[start:end]
        i = end + 1
    else:
        i += 1

def parse_ents(stream):
    out = []
    i = 0
    while i < len(stream):
        if stream[i][0] == 0:
            et = stream[i][1]
            i += 1
            pr = []
            while i < len(stream) and stream[i][0] != 0:
                pr.append(stream[i])
                i += 1
            out.append((et, pr))
        else:
            i += 1
    return out

def gp(pr, code, d=None):
    return next((v for c, v in pr if c == code), d)

# Check ground floor main outer lines to find exact unit scale!
# Notice M. BEDROOM says 17'6"X14'0" -> let's measure its walls in DXF units!
ents = parse_ents(sections['ENTITIES'])

# Collect all horizontal and vertical LINEs & LWPOLYLINE edges in GF (y: -2720..-1750, x: 6680..7350)
def collect_edges(ymin, ymax, xmin=6680, xmax=7350, layer_filter=None):
    edges = []
    for et, pr in ents:
        lay = gp(pr, 8, '0')
        if layer_filter and lay not in layer_filter:
            continue
        if et == 'LINE':
            x1, y1 = float(gp(pr,10,0)), float(gp(pr,20,0))
            x2, y2 = float(gp(pr,11,0)), float(gp(pr,21,0))
            if ymin <= (y1+y2)/2 <= ymax and xmin <= (x1+x2)/2 <= xmax:
                edges.append((lay, 'LINE', x1, y1, x2, y2))
        elif et == 'LWPOLYLINE':
            flags = int(gp(pr, 70, 0))
            closed = bool(flags & 1)
            vs = []
            cx = None
            for c, v in pr:
                if c == 10:
                    if cx is not None: vs.append((cx, cy))
                    cx = float(v); cy = 0.0
                elif c == 20:
                    cy = float(v)
            if cx is not None: vs.append((cx, cy))
            if not vs: continue
            if not (ymin <= sum(p[1] for p in vs)/len(vs) <= ymax and xmin <= sum(p[0] for p in vs)/len(vs) <= xmax):
                continue
            n = len(vs)
            cnt = n if closed else n - 1
            for k in range(cnt):
                p1, p2 = vs[k], vs[(k+1)%n]
                edges.append((lay, 'POLY', p1[0], p1[1], p2[0], p2[1]))
    return edges

gf_walls = collect_edges(-2720, -1740, layer_filter={'0'})
# Find plot compound outer rectangle (largest)
xs = [x for _,_,x1,y1,x2,y2 in gf_walls for x in (x1,x2)]
ys = [y for _,_,x1,y1,x2,y2 in gf_walls for y in (y1,y2)]
print("GF layer-0 X:", round(min(xs),2), "to", round(max(xs),2), "span:", round(max(xs)-min(xs),2))
print("GF layer-0 Y:", round(min(ys),2), "to", round(max(ys),2), "span:", round(max(ys)-min(ys),2))

# Measure house exterior box (roughly 6740..7155, -2600..-1780)
# Check common X and Y coordinates of long segments (> 50 units)
hx = Counter()
hy = Counter()
for _,_,x1,y1,x2,y2 in gf_walls:
    dx, dy = abs(x2-x1), abs(y2-y1)
    if dy < 0.2 and dx > 25:
        hy[round((y1+y2)/2, 1)] += round(dx, 1)
    if dx < 0.2 and dy > 25:
        hx[round((x1+x2)/2, 1)] += round(dy, 1)

print("\nMajor GF Vertical Wall X positions (total length):")
for k in sorted(hx.keys()):
    if hx[k] > 40:
        print(f"  X = {k:7.2f}  (len={hx[k]:.1f})")

print("\nMajor GF Horizontal Wall Y positions (total length):")
for k in sorted(hy.keys()):
    if hy[k] > 40:
        print(f"  Y = {k:7.2f}  (len={hy[k]:.1f})")

# Check FF major walls
ff_walls = collect_edges(-4120, -3140, layer_filter={'0'})
hx_f, hy_f = Counter(), Counter()
for _,_,x1,y1,x2,y2 in ff_walls:
    dx, dy = abs(x2-x1), abs(y2-y1)
    if dy < 0.2 and dx > 25:
        hy_f[round((y1+y2)/2, 1)] += round(dx, 1)
    if dx < 0.2 and dy > 25:
        hx_f[round((x1+x2)/2, 1)] += round(dy, 1)

# Find exact Y offset between GF and FF
print("\nCompare compound walls:")
print("GF top Y:", round(max(ys), 3), "GF bot Y:", round(min(ys), 3))
ff_ys = [y for _,_,x1,y1,x2,y2 in ff_walls for y in (y1,y2)]
print("FF top Y:", round(max(ff_ys), 3), "FF bot Y:", round(min(ff_ys), 3))
print("Y offset (GF - FF):", round(max(ys) - max(ff_ys), 3))

print("\nMajor FF Horizontal Wall Y positions (shifted to GF frame):")
dy_off = max(ys) - max(ff_ys)
for k in sorted(hy_f.keys()):
    if hy_f[k] > 40:
        print(f"  Y_ff = {k:8.2f}  (shifted={k+dy_off:8.2f}, len={hy_f[k]:.1f})")

print("\nMajor FF Vertical Wall X positions:")
for k in sorted(hx_f.keys()):
    if hx_f[k] > 40:
        print(f"  X_ff = {k:8.2f}  (len={hx_f[k]:.1f})")

# Compute exact scale using known room dimensions!
# M. Bedroom interior: X from ~6749 to ~6959? Let's check exact difference in DXF units vs 17'6" = 17.5 ft!
# Also Living room: 14'9" x 18'1" (14.75 x 18.083 ft)
# Bedroom: 14'9" x 14'6" (14.75 x 14.5 ft)
print("\n--- Scale Verification ---")
print("14'9\" = 14.75 ft, 17'6\" = 17.5 ft, 14'0\" = 14.0 ft, 10'6\" = 10.5 ft, 10'0\" = 10.0 ft")
print("If 1 DXF unit = 10 cm (0.1 m)? Or 1 ft = 12 DXF units (inches)? Or 10 units/ft? Let's compare:")
# Print exact coordinates of M. Bedroom walls (x < 6970, y between -2120 and -1780)
print("\nAll GF layer-0 segments inside compound box count:", len(gf_walls))
# Print exact wall spans near M. Bedroom north/south/east/west
print("\nM. Bedroom Y-lines (x in 6740..6960, y in -2130..-1780):")
for _,t,x1,y1,x2,y2 in gf_walls:
    if abs(y1-y2) < 0.2 and -2130 <= y1 <= -1780 and max(x1,x2) > 6740 and min(x1,x2) < 6960 and abs(x2-x1) > 40:
        print(f"  y={y1:.3f}, x=[{min(x1,x2):.3f}, {max(x1,x2):.3f}] len={abs(x2-x1):.3f}")
print("\nM. Bedroom X-lines (x in 6730..7160, y in -2130..-1780):")
for _,t,x1,y1,x2,y2 in gf_walls:
    if abs(x1-x2) < 0.2 and 6730 <= x1 <= 7160 and max(y1,y2) > -2130 and min(y1,y2) < -1780 and abs(y2-y1) > 50:
        print(f"  x={x1:.3f}, y=[{min(y1,y2):.3f}, {max(y1,y2):.3f}] len={abs(y2-y1):.3f}")
