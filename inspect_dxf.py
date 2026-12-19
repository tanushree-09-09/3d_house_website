import os
import sys
from collections import Counter, defaultdict

DXF_PATH = '/Users/tanushree/.gemini/antigravity/scratch/3d-house-project/source_plans/PLAN.dxf'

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
        val = lines[i + 1]
        pairs.append((code, val))
        i += 2
    return pairs

pairs = read_pairs(DXF_PATH)
print(f"Total group code pairs: {len(pairs)}")

# Parse sections
sections = {}
i = 0
while i < len(pairs):
    code, val = pairs[i]
    if code == 0 and val == 'SECTION':
        sec_name = pairs[i+1][1] if i+1 < len(pairs) else ''
        start = i + 2
        end = start
        while end < len(pairs) and not (pairs[end][0] == 0 and pairs[end][1] == 'ENDSEC'):
            end += 1
        sections[sec_name] = pairs[start:end]
        i = end + 1
    else:
        i += 1

print("Sections:", {k: len(v) for k, v in sections.items()})

# Check HEADER for units
hdr = sections.get('HEADER', [])
for idx, (c, v) in enumerate(hdr):
    if c == 9 and v in ('$INSUNITS', '$MEASUREMENT', '$EXTMIN', '$EXTMAX', '$LIMMIN', '$LIMMAX', '$ACADVER', '$LUNITS'):
        out = [v]
        j = idx + 1
        while j < len(hdr) and hdr[j][0] != 9:
            out.append(hdr[j])
            j += 1
        print("HEADER:", out)

# Parse TABLES -> LAYER
tbl = sections.get('TABLES', [])
layers = {}
i = 0
while i < len(tbl):
    if tbl[i] == (0, 'LAYER'):
        i += 1
        name = None
        color = None
        ltype = None
        while i < len(tbl) and tbl[i][0] != 0:
            c, v = tbl[i]
            if c == 2: name = v
            elif c == 62: color = int(v)
            elif c == 6: ltype = v
            i += 1
        if name:
            layers[name] = {'color': color, 'ltype': ltype}
    else:
        i += 1

print(f"\nLayers ({len(layers)}):")
for k, v in sorted(layers.items()):
    print(f"  {k!r}: color={v['color']}, ltype={v['ltype']}")

# Count entities in ENTITIES
ent = sections.get('ENTITIES', [])
etype_counts = Counter()
layer_counts = Counter()
color_counts = Counter()
texts = []
inserts = Counter()

i = 0
while i < len(ent):
    if ent[i][0] == 0:
        etype = ent[i][1]
        i += 1
        props = []
        while i < len(ent) and ent[i][0] != 0:
            props.append(ent[i])
            i += 1
        etype_counts[etype] += 1
        lay = next((v for c, v in props if c == 8), '0')
        col = next((v for c, v in props if c == 62), 'BYLAYER')
        layer_counts[lay] += 1
        color_counts[col] += 1
        if etype in ('TEXT', 'MTEXT'):
            txt = ' '.join(v for c, v in props if c in (1, 3))
            x = next((float(v) for c, v in props if c == 10), 0.0)
            y = next((float(v) for c, v in props if c == 20), 0.0)
            texts.append((lay, round(x,2), round(y,2), txt))
        if etype == 'INSERT':
            bname = next((v for c, v in props if c == 2), '')
            inserts[bname] += 1
    else:
        i += 1

print("\nEntity types:", dict(etype_counts))
print("Entities by layer:", dict(layer_counts))
print("Entities by explicit color:", dict(color_counts))
print(f"\nINSERT blocks ({len(inserts)}):", dict(inserts.most_common(40)))
print(f"\nTEXT / MTEXT entries ({len(texts)}):")
for t in texts[:200]:
    print(" ", t)
if len(texts) > 200:
    print(f"  ... ({len(texts) - 200} more)")
