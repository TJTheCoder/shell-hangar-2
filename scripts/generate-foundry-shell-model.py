#!/usr/bin/env python3
"""Generate Shell Hangar's original, low-poly inspection construct as a static OBJ."""
from math import cos, sin, pi
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "public/models/arcane-foundry-shell.obj"
groups = {}


def bucket(structure, finish):
    return groups.setdefault((structure, finish), {"v": [], "f": []})


def add_faces(structure, finish, vertices, faces):
    b = bucket(structure, finish)
    offset = len(b["v"])
    b["v"].extend(vertices)
    b["f"].extend([[i + offset for i in face] for face in faces])


def box(structure, finish, center, size, rotation=0.0):
    x, y, z = center
    sx, sy, sz = (v / 2 for v in size)
    c, s = cos(rotation), sin(rotation)
    verts = []
    for dx, dy, dz in [(-sx,-sy,-sz),(sx,-sy,-sz),(sx,sy,-sz),(-sx,sy,-sz),(-sx,-sy,sz),(sx,-sy,sz),(sx,sy,sz),(-sx,sy,sz)]:
        verts.append((x + dx*c + dz*s, y + dy, z - dx*s + dz*c))
    faces = [(0,2,1),(0,3,2),(4,5,6),(4,6,7),(0,1,5),(0,5,4),(1,2,6),(1,6,5),(2,3,7),(2,7,6),(3,0,4),(3,4,7)]
    add_faces(structure, finish, verts, faces)


def prism(structure, finish, points, depth):
    # Extrude a silhouette polygon in XY toward the front and rear.
    count = len(points)
    verts = [(x, y, z) for z in (-depth/2, depth/2) for x, y in points]
    faces = [tuple(range(count-1, -1, -1)), tuple(range(count, count*2))]
    faces += [(i, (i+1)%count, (i+1)%count+count, i+count) for i in range(count)]
    add_faces(structure, finish, verts, faces)


def cylinder(structure, finish, center, radius, length, sides=12, axis="y", top_scale=1.0):
    x, y, z = center
    verts = []
    for end, scale in [(-length/2, 1.0), (length/2, top_scale)]:
        for i in range(sides):
            a = 2*pi*i/sides
            u, v = radius*scale*cos(a), radius*scale*sin(a)
            if axis == "y": verts.append((x+u, y+end, z+v))
            elif axis == "x": verts.append((x+end, y+u, z+v))
            else: verts.append((x+u, y+v, z+end))
    faces = [tuple(range(sides-1,-1,-1)), tuple(range(sides,2*sides))]
    faces += [(i, (i+1)%sides, (i+1)%sides+sides, i+sides) for i in range(sides)]
    add_faces(structure, finish, verts, faces)


def ellipsoid(structure, finish, center, radii, sides=12, rings=7):
    x, y, z = center
    rx, ry, rz = radii
    verts = [(x, y+ry, z)]
    for j in range(1, rings):
        phi = pi*j/rings
        for i in range(sides):
            theta = 2*pi*i/sides
            verts.append((x+rx*sin(phi)*cos(theta), y+ry*cos(phi), z+rz*sin(phi)*sin(theta)))
    bottom = len(verts); verts.append((x, y-ry, z))
    faces = []
    for i in range(sides): faces.append((0, 1+i, 1+(i+1)%sides))
    for j in range(rings-2):
        start = 1+j*sides; nxt = start+sides
        for i in range(sides): faces.append((start+i, nxt+i, nxt+(i+1)%sides, start+(i+1)%sides))
    start = 1+(rings-2)*sides
    for i in range(sides): faces.append((start+i, bottom, start+(i+1)%sides))
    add_faces(structure, finish, verts, faces)


def joint(structure, center, r):
    ellipsoid(structure, "steel", center, (r, r, r), 10, 6)
    cylinder(structure, "brass", center, r*0.78, r*0.18, 10, "x")


# Hull: layered breastplate, waist, and fluted core housing.
box("hull", "steel", (0,0.28,0), (1.25,1.35,0.68))
prism("hull", "edge", [(-.62,.86),(-.48,1.08),(0,1.22),(.48,1.08),(.62,.86),(.42,.26),(0,.12),(-.42,.26)], .11)
box("hull", "steel", (0,-.52,.01), (.79,.52,.52))
box("hull", "edge", (0,-.58,.30), (.56,.17,.10))
for side in (-1,1):
    box("hull", "edge", (side*.66,.36,-.01), (.14,.78,.57), side*.13)
    for row in range(3):
        box("hull", "brass", (side*(.64-row*.04), .72-row*.23, .34), (.055,.045,.035))
    box("hull", "steel", (side*.34,-.23,.34), (.11,.22,.08), side*.12)
# Core crystal, collars, and a recessed backing.
cylinder("core", "brass", (0,.33,.42), .31,.13,12,"z")
cylinder("core", "edge", (0,.33,.52), .235,.18,10,"z",.7)
ellipsoid("core", "corelight", (0,.33,.63), (.18,.26,.12), 8,6)
# Disk / sensor head.
prism("disk", "steel", [(-.24,1.42),(-.22,1.79),(0,2.02),(.22,1.79),(.24,1.42),(0,1.32)], .36)
box("disk", "edge", (0,1.55,.20), (.28,.07,.045))
ellipsoid("disk", "brass", (0,1.69,.23), (.12,.07,.045),10,5)
for side in (-1,1): cylinder("disk","edge",(side*.31,1.63,0),.13,.08,10,"x")

# Left and right arms: shoulder mantle, joint, forearm shield, gauntlet and fingers.
for sign, sid in [(-1,"left_arm"),(1,"right_arm")]:
    box(sid,"steel",(sign*.82,1.02,0),(.54,.48,.56),-sign*.22)
    prism(sid,"edge",[(sign*.55,1.16),(sign*.72,1.48),(sign*1.14,1.37),(sign*1.12,.98),(sign*.82,.84)],.18)
    joint(sid,(sign*1.10,.72,0),.19)
    box(sid,"steel",(sign*1.12,.36,0),(.38,.62,.42),sign*.08)
    cylinder(sid,"edge",(sign*1.13,.16,.03),.245,.09,10,"y")
    prism(sid,"steel",[(sign*.91,.17),(sign*1.0,-.34),(sign*1.34,-.42),(sign*1.40,.08),(sign*1.18,.28)],.20)
    box(sid,"brass",(sign*1.15,-.13,.12),(.09,.26,.06),sign*.08)
    joint(sid,(sign*1.21,-.58,0),.16)
    box(sid,"steel",(sign*1.20,-.82,.04),(.32,.30,.34))
    for finger in range(3):
        box(sid,"edge",(sign*(1.08+finger*.12),-1.02,.10),(.075,.16,.10))

# Legs: hips, articulated knees, greaves, ankles and broad feet.
for sign in (-1,1):
    box("legs","steel",(sign*.38,-.76,0),(.45,.66,.48),-sign*.05)
    prism("legs","edge",[(sign*.16,-.58),(sign*.50,-.58),(sign*.63,-1.23),(sign*.49,-1.39),(sign*.25,-1.27)],.12)
    joint("legs",(sign*.40,-1.48,0),.19)
    box("legs","steel",(sign*.42,-1.98,-.01),(.40,.77,.46),sign*.04)
    prism("legs","edge",[(sign*.22,-1.68),(sign*.61,-1.65),(sign*.67,-2.26),(sign*.48,-2.48),(sign*.25,-2.35)],.13)
    cylinder("legs","brass",(sign*.42,-2.43,0),.23,.10,10,"y")
    box("legs","steel",(sign*.43,-2.66,.19),(.53,.27,.68),-sign*.05)
    prism("legs","edge",[(sign*.18,-2.58),(sign*.68,-2.58),(sign*.71,-2.77),(sign*.42,-2.85),(sign*.20,-2.78)],.12)

# Back assembly: paired turbine housings, exhaust collars and swept fins.
for sign in (-1,1):
    cylinder("back","steel",(sign*.55,.54,-.55),.25,.95,12,"y",.86)
    cylinder("back","edge",(sign*.55,.05,-.55),.29,.14,12,"y",.72)
    cylinder("back","brass",(sign*.55,-.12,-.55),.18,.16,12,"y",.55)
    ellipsoid("back","corelight",(sign*.55,-.22,-.55),(.12,.08,.12),8,5)
    prism("back","steel",[(sign*.60,1.02),(sign*1.03,1.66),(sign*1.47,1.39),(sign*1.05,.66),(sign*.82,.47)],.16)
    prism("back","edge",[(sign*.98,1.27),(sign*1.12,1.48),(sign*1.31,1.36),(sign*1.10,.97)],.08)
    box("back","brass",(sign*.55,.85,-.30),(.055,.63,.06))

# Small dorsal spine and finials make the rear/front profile distinct.
box("back","edge",(0,.82,-.43),(.18,.92,.18))
for y in (.55,.78,1.01): cylinder("back","brass",(0,y,-.34),.12,.07,8,"z")

OUT.parent.mkdir(parents=True, exist_ok=True)
index = 1
with OUT.open("w", encoding="ascii") as f:
    f.write("# Original Arcane Foundry Shell inspection construct; generated from project-authored geometry.\n")
    for (structure, finish), parts in groups.items():
        f.write(f"g structure_{structure}_{finish}\n")
        for x,y,z in parts["v"]:
            f.write(f"v {x:.5f} {y:.5f} {z:.5f}\n")
        for face in parts["f"]:
            f.write("f " + " ".join(str(index+i) for i in face) + "\n")
        index += len(parts["v"])
print(f"Wrote {OUT} ({OUT.stat().st_size:,} bytes); {len(groups)} semantic mesh groups")
