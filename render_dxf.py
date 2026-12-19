import math
import os
import json
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Arc as MplArc, Circle as MplCircle, Polygon as MplPoly
from collections import defaultdict

DXF_PATH = '/Users/tanushree/.gemini/antigravity/scratch/3d-house-project/source_plans/PLAN.dxf'
OUT_DIR = '/Users/tanushree/.gemini/antigravity/scratch/3d-house-project/plan_renders'
os.makedirs(OUT_DIR, exist_ok=True)

# Standard AutoCAD Color Index (subset + fallback)
ACI_COLORS = {
    1: '#ff2222',   # red (doors!)
    2: '#cccc00',   # yellow
    3: '#00aa00',   # green
    4: '#00bbbb',   # cyan
    5: '#2266ff',   # blue (windows!)
    6: '#cc22cc',   # magenta
    7: '#222222',   # white/black
    8: '#666666',   # dark gray
    9: '#999999',   # light gray
    10: '#ff3333',
    11: '#cc6655',
    12: '#aa2222',
    30: '#ee8822',
    32: '#bb7744',
    44: '#aa8833',
    53: '#aaaa55',
    70: '#66aa22',
    114: '#33aa88',
    130: '#3399aa',
    141: '#5588cc',
    142: '#3388cc',
    144: '#44aadd',
    158: '#6699cc',
    211: '#cc55aa',
    221: '#aa5588',
    251: '#888888',
    252: '#aaaaaa',
    254: '#cccccc',
}

def aci_hex(c):
    if c is None:
        return '#333333'
    c = abs(int(c))
    return ACI_COLORS.get(c, '#555555')

def read_pairs(path):
    with open(path, 'r', encoding='utf-8', errors='replace') as f:
        lines = [line.rstrip('\r\n') for line in f]
    pairs = []
    i = 0
    n = len(lines) - 1
    while i < n:
        try:
            code = int(lines[i].strip())
        except ValueError:
            i += 1
            continue
        pairs.append((code, lines[i + 1]))
        i += 2
    return pairs

def split_sections(pairs):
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
    return sections

def parse_entities_stream(stream):
    """Parse list of (type, props_dict_list) from DXF pairs stream."""
    entities = []
    i = 0
    while i < len(stream):
        if stream[i][0] == 0:
            etype = stream[i][1]
            i += 1
            props = []
            while i < len(stream) and stream[i][0] != 0:
                props.append(stream[i])
                i += 1
            entities.append((etype, props))
        else:
            i += 1
    return entities

def get_prop(props, code, default=None):
    for c, v in props:
        if c == code:
            return v
    return default

def get_props(props, code):
    return [v for c, v in props if c == code]

def xform(x, y, mat):
    """Apply 2D affine matrix (a,b,c,d,tx,ty)."""
    a, b, c, d, tx, ty = mat
    return (a*x + b*y + tx, c*x + d*y + ty)

def mat_mul(m1, m2):
    a1,b1,c1,d1,tx1,ty1 = m1
    a2,b2,c2,d2,tx2,ty2 = m2
    return (
        a1*a2 + b1*c2, a1*b2 + b1*d2,
        c1*a2 + d1*c2, c1*b2 + d1*d2,
        a1*tx2 + b1*ty2 + tx1,
        c1*tx2 + d1*ty2 + ty1,
    )

def insert_mat(tx, ty, sx, sy, rot_deg):
    rad = math.radians(rot_deg)
    co, si = math.cos(rad), math.sin(rad)
    return (co*sx, -si*sy, si*sx, co*sy, tx, ty)

pairs = read_pairs(DXF_PATH)
sections = split_sections(pairs)

# Layers
layers = {}
for etype, props in parse_entities_stream(sections.get('TABLES', [])):
    if etype == 'LAYER':
        name = get_prop(props, 2)
        col = get_prop(props, 62)
        if name:
            layers[name] = int(col) if col is not None else 7

# Blocks
blocks = {}
bstream = sections.get('BLOCKS', [])
bents = parse_entities_stream(bstream)
cur_block = None
cur_base = (0.0, 0.0)
for etype, props in bents:
    if etype == 'BLOCK':
        cur_block = get_prop(props, 2)
        bx = float(get_prop(props, 10, 0))
        by = float(get_prop(props, 20, 0))
        cur_base = (bx, by)
        blocks[cur_block] = {'base': cur_base, 'entities': []}
    elif etype == 'ENDBLK':
        cur_block = None
    elif cur_block is not None:
        blocks[cur_block]['entities'].append((etype, props))

print(f"Parsed {len(blocks)} blocks: {sorted(blocks.keys())}")

# Flatten entities to polylines + texts + block markers
segments = []  # (pts, color_hex, layer, linewidth, linestyle)
texts = []     # (x, y, text, color_hex, layer, height, rot)
inserts_info = []

IDENT = (1, 0, 0, 1, 0, 0)

def resolve_color(props, layer, parent_color):
    c = get_prop(props, 62)
    if c is not None:
        ci = int(c)
        if ci == 0: # BYBLOCK
            return parent_color
        if ci == 256: # BYLAYER
            return layers.get(layer, 7)
        return ci
    return layers.get(layer, 7)

def emit_entity(etype, props, mat, parent_layer='0', parent_color=7, depth=0, in_block=None):
    if depth > 6:
        return
    lay = get_prop(props, 8, parent_layer)
    if lay == '0' and in_block is not None:
        eff_lay = parent_layer
    else:
        eff_lay = lay
    col_i = resolve_color(props, eff_lay, parent_color)
    # Override obvious visual colors for clarity matching user description
    chex = aci_hex(col_i)
    if eff_lay == 'A-DOOR':
        chex = '#dd1111'
    elif eff_lay == 'A-WINW':
        chex = '#1155ff'
    elif eff_lay == 'A-FIXT':
        chex = '#995533'
    elif eff_lay == 'A-FURN':
        chex = '#778822'
    elif eff_lay == '0' and col_i == 7:
        chex = '#111111'
    lw = 1.1 if eff_lay == '0' and in_block is None else 0.7

    if etype == 'LINE':
        x1 = float(get_prop(props, 10, 0))
        y1 = float(get_prop(props, 20, 0))
        x2 = float(get_prop(props, 11, 0))
        y2 = float(get_prop(props, 21, 0))
        p1 = xform(x1, y1, mat)
        p2 = xform(x2, y2, mat)
        segments.append(([p1, p2], chex, eff_lay, lw, in_block))

    elif etype == 'LWPOLYLINE':
        flags = int(get_prop(props, 70, 0))
        closed = bool(flags & 1)
        verts = []
        bulges = []
        cur_x = None
        cur_y = None
        cur_b = 0.0
        for c, v in props:
            if c == 10:
                if cur_x is not None:
                    verts.append((cur_x, cur_y))
                    bulges.append(cur_b)
                cur_x = float(v)
                cur_y = 0.0
                cur_b = 0.0
            elif c == 20:
                cur_y = float(v)
            elif c == 42:
                cur_b = float(v)
        if cur_x is not None:
            verts.append((cur_x, cur_y))
            bulges.append(cur_b)
        if not verts:
            return
        pts = []
        n = len(verts)
        count = n if closed else n - 1
        for k in range(count):
            p1 = verts[k]
            p2 = verts[(k+1) % n]
            b = bulges[k]
            pts.append(xform(p1[0], p1[1], mat))
            if abs(b) > 1e-5:
                # Approximate bulge arc
                dx, dy = p2[0]-p1[0], p2[1]-p1[1]
                d = math.hypot(dx, dy)
                if d > 1e-8:
                    theta = 4 * math.atan(b)
                    r = d / (2 * math.sin(abs(theta)/2))
                    mx, my = (p1[0]+p2[0])/2, (p1[1]+p2[1])/2
                    # unit normal
                    nx, ny = -dy/d, dx/d
                    h = r * math.cos(theta/2)
                    if b < 0:
                        h = -h
                    cx, cy = mx + nx*h, my + ny*h
                    a1 = math.atan2(p1[1]-cy, p1[0]-cx)
                    steps = max(6, int(abs(theta)/0.2))
                    for s in range(1, steps):
                        ang = a1 + theta * s / steps
                        pts.append(xform(cx + r*math.cos(ang), cy + r*math.sin(ang), mat))
        if not closed:
            pts.append(xform(verts[-1][0], verts[-1][1], mat))
        else:
            pts.append(xform(verts[0][0], verts[0][1], mat))
        segments.append((pts, chex, eff_lay, lw, in_block))

    elif etype == 'ARC':
        cx = float(get_prop(props, 10, 0))
        cy = float(get_prop(props, 20, 0))
        r = float(get_prop(props, 40, 0))
        a1 = float(get_prop(props, 50, 0))
        a2 = float(get_prop(props, 51, 360))
        if a2 < a1:
            a2 += 360.0
        steps = max(8, int((a2 - a1) / 8))
        pts = []
        for s in range(steps + 1):
            ang = math.radians(a1 + (a2 - a1) * s / steps)
            pts.append(xform(cx + r*math.cos(ang), cy + r*math.sin(ang), mat))
        segments.append((pts, chex, eff_lay, lw, in_block))

    elif etype == 'CIRCLE':
        cx = float(get_prop(props, 10, 0))
        cy = float(get_prop(props, 20, 0))
        r = float(get_prop(props, 40, 0))
        pts = []
        for s in range(33):
            ang = math.radians(360.0 * s / 32)
            pts.append(xform(cx + r*math.cos(ang), cy + r*math.sin(ang), mat))
        segments.append((pts, chex, eff_lay, lw, in_block))

    elif etype == 'SOLID':
        xs = [float(get_prop(props, c, 0)) for c in (10, 11, 13, 12)]
        ys = [float(get_prop(props, c, 0)) for c in (20, 21, 23, 22)]
        pts = [xform(x, y, mat) for x, y in zip(xs, ys)]
        pts.append(pts[0])
        segments.append((pts, chex, eff_lay, 0.5, in_block))

    elif etype == 'INSERT':
        bname = get_prop(props, 2)
        tx = float(get_prop(props, 10, 0))
        ty = float(get_prop(props, 20, 0))
        sx = float(get_prop(props, 41, 1))
        sy = float(get_prop(props, 42, 1))
        rot = float(get_prop(props, 50, 0))
        if depth == 0:
            inserts_info.append({
                'name': bname, 'x': tx, 'y': ty,
                'sx': sx, 'sy': sy, 'rot': rot, 'layer': eff_lay
            })
        blk = blocks.get(bname)
        if blk:
            bx, by = blk['base']
            local_m = insert_mat(tx, ty, sx, sy, rot)
            base_m = (1, 0, 0, 1, -bx, -by)
            m = mat_mul(mat, mat_mul(local_m, base_m))
            for bet, bpr in blk['entities']:
                emit_entity(bet, bpr, m, eff_lay, col_i, depth + 1, bname)

    elif etype in ('TEXT', 'MTEXT'):
        raw = ' '.join(get_props(props, 3) + get_props(props, 1))
        # strip simple mtext formatting
        import re
        clean = re.sub(r'\\[A-Za-z][^;]*;', '', raw)
        clean = clean.replace('\\P', '\n').replace('^I', ' ').replace('{', '').replace('}', '').strip()
        x = float(get_prop(props, 10, 0))
        y = float(get_prop(props, 20, 0))
        h = float(get_prop(props, 40, 10))
        px, py = xform(x, y, mat)
        texts.append((px, py, clean, chex, eff_lay, h))

main_ents = parse_entities_stream(sections.get('ENTITIES', []))
for etype, props in main_ents:
    emit_entity(etype, props, IDENT)

print(f"Total flattened segments: {len(segments)}, texts: {len(texts)}, top-level inserts: {len(inserts_info)}")

# Save inserts summary for reference
with open(os.path.join(OUT_DIR, 'inserts.json'), 'w') as f:
    json.dump(inserts_info, f, indent=2)

# Find bounds of house plans (ignore far-away stray titleblock/hatch if any)
def render_view(xmin, xmax, ymin, ymax, title, fname, show_labels=True, dpi=180, figsize=(14, 14)):
    fig, ax = plt.subplots(figsize=figsize, dpi=dpi)
    ax.set_facecolor('#fdfcf8')
    for pts, chex, lay, lw, blk in segments:
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        if max(xs) < xmin or min(xs) > xmax or max(ys) < ymin or min(ys) > ymax:
            continue
        ax.plot(xs, ys, color=chex, linewidth=lw, alpha=0.92, solid_capstyle='round')
    if show_labels:
        for tx, ty, txt, chex, lay, h in texts:
            if xmin <= tx <= xmax and ymin <= ty <= ymax:
                if lay in ('gplan', 'Layer1'):
                    continue
                ax.text(tx, ty, txt, fontsize=6.5, color='#222222',
                        ha='center', va='center', alpha=0.85,
                        bbox=dict(boxstyle='round,pad=0.12', facecolor='#ffffffcc', edgecolor='none'))
    ax.set_xlim(xmin, xmax)
    ax.set_ylim(ymin, ymax)
    ax.set_aspect('equal')
    ax.set_title(title, fontsize=13)
    ax.grid(True, linestyle=':', alpha=0.35, color='#888888')
    plt.tight_layout()
    out = os.path.join(OUT_DIR, fname)
    fig.savefig(out, dpi=dpi)
    plt.close(fig)
    print(f"Saved {out}")

# First compute bounds of A-ANNO-TEXT to locate plans accurately
ann_xs = [t[0] for t in texts if t[4] == 'A-ANNO-TEXT']
ann_ys = [t[1] for t in texts if t[4] == 'A-ANNO-TEXT']
print("Annotation X range:", min(ann_xs), max(ann_xs))
print("Annotation Y range:", min(ann_ys), max(ann_ys))

# Print ALL segments bounds clustered roughly by Y
seg_gf = [s for s in segments if s[0] and -2800 <= s[0][0][1] <= -1600 and 6500 <= s[0][0][0] <= 7400]
print("GF segments:", len(seg_gf))

# Render Ground Floor full (with generous margin)
render_view(6520, 7380, -2760, -1680, 'Ground Floor Plan (PLAN.dxf) — Red=Door, Blue=Window, Brown=Fixture', 'ground_floor_full.png', figsize=(15, 18))

# Render First Floor full
render_view(6520, 7380, -4170, -3080, 'First Floor Plan (PLAN.dxf) — Red=Door, Blue=Window, Brown=Fixture', 'first_floor_full.png', figsize=(15, 18))

# Zoomed Ground Floor zones (with coordinate grid!)
render_view(6540, 7340, -2740, -2200, 'GF South: Gate, Parking, Fountain, Watchman, Tulsi, Foyer, Living, Kitchen', 'gf_south.png', figsize=(16, 11))
render_view(6540, 7340, -2300, -1720, 'GF North: Puja, Stairs, Decks, Bedrooms, Wardrobes, Toilets', 'gf_north.png', figsize=(16, 11))

# Zoomed First Floor zones
render_view(6540, 7340, -4140, -3540, 'FF South: Living, Work Station, Party Area, Open Terrace, TOI', 'ff_south.png', figsize=(16, 11))
render_view(6540, 7340, -3660, -3120, 'FF North: Stairs, Balconies, Bedrooms, Wardrobes, Toilets', 'ff_north.png', figsize=(16, 11))

# Check if anything exists outside these regions (like elevations or another floor!)
other_x = [p[0] for pts,_,_,_,_ in segments for p in pts if p[0] > 7600 or p[0] < 6400]
print("Outlier X count:", len(other_x))
if other_x:
    print("Outlier X range:", min(other_x), max(other_x))
other_y = [p[1] for pts,_,_,_,_ in segments for p in pts if p[1] > -1600 or p[1] < -4400]
print("Outlier Y count:", len(other_y))
if other_y:
    print("Outlier Y range:", min(other_y), max(other_y))
