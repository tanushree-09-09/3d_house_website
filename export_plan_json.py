import json
import math
import os

DXF_PATH = '/Users/tanushree/.gemini/antigravity/scratch/3d-house-project/source_plans/PLAN.dxf'
OUT_PATH = '/Users/tanushree/.gemini/antigravity/scratch/3d-house-project/app/plan_data.json'
os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)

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

ents = parse_ents(sections['ENTITIES'])

# Reference origin: Compound outer NW corner (top-left of GF plan)
X0 = 6695.466
Y0_GF = -1747.905
Y0_FF = -3149.055  # exact offset 1401.150

def to_ft_gf(x, y):
    return round((x - X0) / 12.0, 3), round((Y0_GF - y) / 12.0, 3)

def to_ft_ff(x, y):
    return round((x - X0) / 12.0, 3), round((Y0_FF - y) / 12.0, 3)

# Extract exact insert placements per floor
inserts_gf, inserts_ff = [], []
for et, pr in ents:
    if et == 'INSERT':
        name = gp(pr, 2)
        x = float(gp(pr, 10, 0))
        y = float(gp(pr, 20, 0))
        sx = float(gp(pr, 41, 1))
        sy = float(gp(pr, 42, 1))
        rot = float(gp(pr, 50, 0))
        if -2750 <= y <= -1720 and 6680 <= x <= 7350:
            fx, fz = to_ft_gf(x, y)
            inserts_gf.append({'name': name, 'x': fx, 'z': fz, 'sx': round(sx,3), 'sy': round(sy,3), 'rot': round(rot,1)})
        elif -4150 <= y <= -3120 and 6680 <= x <= 7350:
            fx, fz = to_ft_ff(x, y)
            inserts_ff.append({'name': name, 'x': fx, 'z': fz, 'sx': round(sx,3), 'sy': round(sy,3), 'rot': round(rot,1)})

# Print key GF and FF room boundaries accurately by inspecting specific segments
print("GF Inserts:", len(inserts_gf))
for ins in sorted(inserts_gf, key=lambda d: (d['name'], d['z'], d['x'])):
    print("  GF:", ins)

print("\nFF Inserts:", len(inserts_ff))
for ins in sorted(inserts_ff, key=lambda d: (d['name'], d['z'], d['x'])):
    print("  FF:", ins)

# Print exact window spans (A-WINW) for GF and FF
def get_windows(ymin, ymax, fn):
    segs = []
    for et, pr in ents:
        if gp(pr, 8) == 'A-WINW':
            if et == 'LINE':
                x1,y1 = float(gp(pr,10,0)), float(gp(pr,20,0))
                x2,y2 = float(gp(pr,11,0)), float(gp(pr,21,0))
                if ymin <= (y1+y2)/2 <= ymax:
                    p1, p2 = fn(x1,y1), fn(x2,y2)
                    segs.append((p1, p2))
            elif et == 'LWPOLYLINE':
                vs = []
                cx = None
                for c,v in pr:
                    if c==10:
                        if cx is not None: vs.append((cx,cy))
                        cx=float(v); cy=0.0
                    elif c==20: cy=float(v)
                if cx is not None: vs.append((cx,cy))
                if vs and ymin <= sum(p[1] for p in vs)/len(vs) <= ymax:
                    xs = [p[0] for p in vs]; ys = [p[1] for p in vs]
                    segs.append((fn(min(xs),max(ys)), fn(max(xs),min(ys))))
    return segs

gf_wins = get_windows(-2720, -1740, to_ft_gf)
ff_wins = get_windows(-4120, -3140, to_ft_ff)
print(f"\nGF Window boxes ({len(gf_wins)}):")
for p1, p2 in sorted(gf_wins):
    if abs(p1[0]-p2[0]) > 0.3 or abs(p1[1]-p2[1]) > 0.3:
        print(f"  x=[{min(p1[0],p2[0]):.2f}, {max(p1[0],p2[0]):.2f}] z=[{min(p1[1],p2[1]):.2f}, {max(p1[1],p2[1]):.2f}]")

print(f"\nFF Window boxes ({len(ff_wins)}):")
for p1, p2 in sorted(ff_wins):
    if abs(p1[0]-p2[0]) > 0.3 or abs(p1[1]-p2[1]) > 0.3:
        print(f"  x=[{min(p1[0],p2[0]):.2f}, {max(p1[0],p2[0]):.2f}] z=[{min(p1[1],p2[1]):.2f}, {max(p1[1],p2[1]):.2f}]")

# Also export exact wall lines for 2D mini-map overlay directly from DXF!
def get_layer_lines(ymin, ymax, fn, layers={'0'}):
    out = []
    for et, pr in ents:
        lay = gp(pr, 8, '0')
        if lay not in layers:
            continue
        if et == 'LINE':
            x1,y1 = float(gp(pr,10,0)), float(gp(pr,20,0))
            x2,y2 = float(gp(pr,11,0)), float(gp(pr,21,0))
            if ymin <= (y1+y2)/2 <= ymax and 6685 <= (x1+x2)/2 <= 7335:
                p1, p2 = fn(x1,y1), fn(x2,y2)
                out.append([p1[0], p1[1], p2[0], p2[1]])
        elif et == 'LWPOLYLINE':
            flags = int(gp(pr, 70, 0))
            closed = bool(flags & 1)
            vs = []
            cx = None
            for c,v in pr:
                if c==10:
                    if cx is not None: vs.append((cx,cy))
                    cx=float(v); cy=0.0
                elif c==20: cy=float(v)
            if cx is not None: vs.append((cx,cy))
            if vs and ymin <= sum(p[1] for p in vs)/len(vs) <= ymax and 6685 <= sum(p[0] for p in vs)/len(vs) <= 7335:
                n = len(vs)
                for k in range(n if closed else n-1):
                    p1, p2 = fn(*vs[k]), fn(*vs[(k+1)%n])
                    out.append([p1[0], p1[1], p2[0], p2[1]])
    return out

data = {
    'units': 'feet',
    'plot': {'w': 52.0, 'd': 80.0},
    'gf_lines': get_layer_lines(-2720, -1740, to_ft_gf, {'0', 'A-DOOR', 'A-WINW'}),
    'ff_lines': get_layer_lines(-4120, -3140, to_ft_ff, {'0', 'A-DOOR', 'A-WINW'}),
    'gf_walls_raw': get_layer_lines(-2720, -1740, to_ft_gf, {'0'}),
    'ff_walls_raw': get_layer_lines(-4120, -3140, to_ft_ff, {'0'}),
    'inserts_gf': inserts_gf,
    'inserts_ff': inserts_ff,
}
with open(OUT_PATH, 'w') as f:
    json.dump(data, f)
print(f"\nSaved {OUT_PATH} ({os.path.getsize(OUT_PATH)} bytes)")
