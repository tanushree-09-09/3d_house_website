import * as THREE from 'three';
import { FT, fx, fz, fy, fl } from './materials.js';

export function buildPalmTree(heightFt = 18, lean = 0.08) {
  const g = new THREE.Group();
  const h = fl(heightFt);
  const segs = 12;
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f553c, roughness: 0.92 });
  let cx = 0, cz = 0;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const sh = h / segs;
    const rBot = fl(0.46 - t * 0.22);
    const rTop = fl(0.44 - t * 0.22);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, sh * 1.12, 9), trunkMat);
    const dx = Math.sin(t * 2.2) * lean * fl(2.5);
    const dz = Math.cos(t * 1.6) * lean * fl(1.4);
    cyl.position.set(cx + dx * 0.5, i * sh + sh * 0.5, cz + dz * 0.5);
    cyl.rotation.z = -dx * 0.25;
    cyl.rotation.x = dz * 0.2;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    g.add(cyl);
    cx += dx * 0.35;
    cz += dz * 0.35;
  }

  // Crown of swaying palm fronds
  const crown = new THREE.Group();
  crown.position.set(cx, h, cz);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3f7d32, roughness: 0.65, side: THREE.DoubleSide
  });
  const leafMat2 = new THREE.MeshStandardMaterial({
    color: 0x51943e, roughness: 0.62, side: THREE.DoubleSide
  });

  const frondCount = 13;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.14;
    const tier = i % 3;
    const frond = new THREE.Group();
    frond.rotation.y = angle;
    const pitch = tier === 0 ? 0.18 : tier === 1 ? 0.45 : -0.15;
    frond.rotation.z = pitch;
    const len = fl(tier === 2 ? 5.2 : 6.4);
    const mat = tier % 2 === 0 ? leafMat : leafMat2;

    // Arched central rib + leaflets
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const f = (s + 0.5) / steps;
      const dist = f * len;
      const drop = -Math.pow(f, 1.9) * len * 0.48;
      const w = fl((1 - Math.abs(f - 0.38) * 1.45) * 1.45);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(len / steps * 1.05, fl(0.04), Math.max(fl(0.25), w)),
        mat
      );
      blade.position.set(dist, drop, 0);
      blade.rotation.z = -f * 0.72;
      blade.castShadow = true;
      frond.add(blade);
    }
    crown.add(frond);
  }
  // Coconuts cluster
  const nutMat = new THREE.MeshStandardMaterial({ color: 0x5e4123, roughness: 0.8 });
  for (let c = 0; c < 4; c++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(fl(0.28), 8, 8), nutMat);
    const a = c * Math.PI * 0.5;
    nut.position.set(Math.cos(a) * fl(0.32), -fl(0.35), Math.sin(a) * fl(0.32));
    crown.add(nut);
  }
  g.add(crown);
  g.userData.crown = crown;
  g.userData.phase = Math.random() * Math.PI * 2;
  return g;
}

export function buildShadeTree(heightFt = 14, color = 0x3b7834) {
  const g = new THREE.Group();
  const trunkH = fl(heightFt * 0.46);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5f4733, roughness: 0.92 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.28), fl(0.45), trunkH, 8), trunkMat);
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);

  const foliage = new THREE.Group();
  const mat1 = new THREE.MeshStandardMaterial({ color, roughness: 0.78 });
  const mat2 = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).offsetHSL(0.02, 0.04, 0.06), roughness: 0.78 });
  const blobs = [
    [0, trunkH + fl(2.5), 0, 3.0],
    [1.8, trunkH + fl(1.6), 1.0, 2.2],
    [-1.7, trunkH + fl(1.8), -0.9, 2.3],
    [0.8, trunkH + fl(1.5), -1.8, 2.0],
    [-0.9, trunkH + fl(2.2), 1.7, 2.1],
    [0, trunkH + fl(4.2), 0.3, 2.0],
  ];
  blobs.forEach(([x, y, z, r], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(fl(r), 1), i % 2 ? mat1 : mat2);
    m.position.set(fl(x), y, fl(z));
    m.castShadow = true;
    m.receiveShadow = true;
    foliage.add(m);
  });
  g.add(foliage);
  g.userData.crown = foliage;
  g.userData.phase = Math.random() * Math.PI * 2;
  return g;
}

export function buildPottedPlant(potMat, radiusFt = 0.65, heightFt = 2.8, leafColor = 0x3b7d34) {
  const g = new THREE.Group();
  const potH = fl(radiusFt * 1.9);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(fl(radiusFt), fl(radiusFt * 0.72), potH, 12), potMat);
  pot.position.y = potH / 2;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(fl(radiusFt * 0.88), fl(radiusFt * 0.88), fl(0.1), 10),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1f, roughness: 1 })
  );
  soil.position.y = potH - fl(0.03);
  g.add(soil);

  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.65, side: THREE.DoubleSide });
  const leafCount = 9;
  for (let i = 0; i < leafCount; i++) {
    const a = (i / leafCount) * Math.PI * 2 + (i % 2) * 0.25;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.03), fl(0.045), fl(heightFt * 0.65), 5), leafMat);
    const tilt = 0.35 + (i % 3) * 0.22;
    stem.position.set(Math.cos(a) * fl(0.22), potH + fl(heightFt * 0.26), Math.sin(a) * fl(0.22));
    stem.rotation.z = -Math.cos(a) * tilt;
    stem.rotation.x = Math.sin(a) * tilt;
    g.add(stem);

    const blade = new THREE.Mesh(new THREE.SphereGeometry(fl(radiusFt * 0.58), 7, 5), leafMat);
    blade.scale.set(1.5, 0.25, 0.85);
    blade.position.set(
      Math.cos(a) * fl(radiusFt * 0.95),
      potH + fl(heightFt * (0.45 + (i % 3) * 0.14)),
      Math.sin(a) * fl(radiusFt * 0.95)
    );
    blade.rotation.y = -a;
    blade.rotation.z = -0.35;
    blade.castShadow = true;
    g.add(blade);
  }
  return g;
}

export function buildShrub(radiusFt = 1.4, color = 0x3f7e34, flowering = false) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(fl(radiusFt * (0.62 + (i % 2) * 0.14)), 0), mat);
    b.position.set(Math.cos(a) * fl(radiusFt * 0.4), fl(radiusFt * 0.46), Math.sin(a) * fl(radiusFt * 0.4));
    b.castShadow = true;
    g.add(b);
  }
  if (flowering) {
    const fMat = new THREE.MeshStandardMaterial({ color: 0xec628b, emissive: 0x441020, roughness: 0.6 });
    for (let j = 0; j < 7; j++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(fl(0.16), 6, 6), fMat);
      f.position.set(
        (Math.random() - 0.5) * fl(radiusFt * 1.4),
        fl(radiusFt * (0.55 + Math.random() * 0.45)),
        (Math.random() - 0.5) * fl(radiusFt * 1.4)
      );
      g.add(f);
    }
  }
  return g;
}

export function buildGreenery(mats) {
  const group = new THREE.Group();
  const swayCrowns = [];
  const addPalm = (xFt, zFt, yFt, hFt, lean = 0.08) => {
    const p = buildPalmTree(hFt, lean);
    p.position.set(fx(xFt), fy(yFt), fz(zFt));
    group.add(p);
    swayCrowns.push(p);
  };
  const addTree = (xFt, zFt, yFt, hFt, col) => {
    const t = buildShadeTree(hFt, col);
    t.position.set(fx(xFt), fy(yFt), fz(zFt));
    group.add(t);
    swayCrowns.push(t);
  };

  // Tall Palm Trees flanking exterior & driveway
  addPalm(-4.5, 72, 0, 24, 0.12);
  addPalm(-4.0, 48, 0, 21, -0.09);
  addPalm(-4.5, 22, 0, 25, 0.08);
  addPalm(-4.0, 4, 0, 22, 0.10);

  addPalm(56.5, 70, 0, 26, -0.10);
  addPalm(56.2, 46, 0, 22, 0.09);
  addPalm(56.8, 22, 0, 24, -0.08);
  addPalm(56.5, 3, 0, 21, -0.11);

  addPalm(12, -5.0, 0, 23, 0.08);
  addPalm(32, -5.2, 0, 25, -0.07);
  addPalm(46, -4.5, 0, 20, 0.10);

  // Inside compound perimeter palm & accent greenery
  addPalm(2.2, 65, 0, 14, 0.06);
  addPalm(2.2, 16, 0, 15, 0.05);
  addPalm(49.2, 16.5, 0, 14, -0.07);
  addPalm(49.5, 29.0, 0, 13, -0.05);

  // Lush shade trees outside compound creating a greenery-house oasis
  addTree(-11, 60, 0, 17, 0x387231);
  addTree(-10, 34, 0, 19, 0x437e35);
  addTree(-11, 10, 0, 16, 0x326a2e);
  addTree(62, 60, 0, 18, 0x3e7a34);
  addTree(63, 35, 0, 20, 0x367030);
  addTree(62, 10, 0, 16, 0x458038);
  addTree(2, -10, 0, 17, 0x3d7833);
  addTree(22, -11, 0, 19, 0x326c2f);
  addTree(42, -10, 0, 16, 0x468236);

  // Shrubs & flowering bougainvillea border along front compound & side setbacks
  const frontShrubs = [2.5, 6.0, 10.5, 16.5, 22.5, 29.0, 35.0];
  frontShrubs.forEach((x, idx) => {
    const s = buildShrub(1.3, idx % 2 ? 0x3d7a34 : 0x4e8c3d, idx % 3 === 0);
    s.position.set(fx(x), 0, fz(81.8));
    group.add(s);
  });

  // Inside side-setback low greenery strips (west & rear)
  for (let z = 12; z <= 66; z += 7.5) {
    const s = buildShrub(1.0, 0x3f8236, z % 15 === 0);
    s.position.set(fx(2.15), 0, fz(z));
    group.add(s);
  }
  for (let x = 6; x <= 38; x += 6.5) {
    const s = buildShrub(1.0, 0x468537, x % 13 === 0);
    s.position.set(fx(x), 0, fz(2.1));
    group.add(s);
  }

  // Lush landscaping around the Fountain showcase (x: 38.5..51, z: 15..31)
  const fountainSpots = [
    [39.8, 16.2, 1.0, true], [49.8, 16.2, 1.1, false],
    [39.8, 29.8, 1.0, false], [49.8, 29.8, 1.1, true],
    [40.0, 23.0, 0.9, false], [49.5, 23.0, 0.9, true],
  ];
  fountainSpots.forEach(([x, z, r, flw]) => {
    const s = buildShrub(r, 0x458b3a, flw);
    s.position.set(fx(x), fy(0.25), fz(z));
    group.add(s);
  });

  // Potted plants flanking Main Double Door & Gate pillars
  const doorPotL = buildPottedPlant(mats.terracotta, 0.72, 3.6, 0x3b7e34);
  doorPotL.position.set(fx(26.6), fy(1.5), fz(71.5));
  group.add(doorPotL);
  const doorPotR = buildPottedPlant(mats.terracotta, 0.72, 3.6, 0x3b7e34);
  doorPotR.position.set(fx(34.0), fy(1.5), fz(71.5));
  group.add(doorPotR);

  const gatePot = buildPottedPlant(mats.extAccent, 0.85, 4.2, 0x478c38);
  gatePot.position.set(fx(36.7), fy(0.1), fz(78.3));
  group.add(gatePot);

  // TULSI PLANT inside the exact DXF Vrindavan Square Planter (x=10.23, z=74.5)
  const tulsi = new THREE.Group();
  const tulsiMat = new THREE.MeshStandardMaterial({ color: 0x3a8a3e, roughness: 0.72, side: THREE.DoubleSide });
  const tulsiTopMat = new THREE.MeshStandardMaterial({ color: 0x5ea64e, roughness: 0.65 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rad = (i % 3) * 0.22;
    const h = 0.6 + (i % 4) * 0.25;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(fl(0.22 + (i % 2) * 0.06), 0), i % 3 === 0 ? tulsiTopMat : tulsiMat);
    leaf.position.set(Math.cos(a) * fl(rad), fl(h), Math.sin(a) * fl(rad));
    leaf.castShadow = true;
    tulsi.add(leaf);
  }
  tulsi.position.set(fx(10.23), fy(3.25), fz(74.5));
  group.add(tulsi);

  // Left Indoor Garden Deck (x: 4.5..18.0, z: 29.58..34.58)
  const deckPlants = [
    [6.3, 31.2, 3.8, 0x388136], [8.5, 32.8, 2.7, 0x4b943b],
    [11.2, 31.0, 4.6, 0x2f7531], [14.2, 32.6, 3.2, 0x458e3a],
    [16.5, 31.3, 4.0, 0x3a8136],
    // Right Indoor Garden Deck (x: 26.75..37.5, z: 29.58..34.58)
    [28.5, 31.4, 4.4, 0x357c33], [31.0, 32.9, 2.8, 0x4d943c],
    [33.8, 31.1, 4.8, 0x2f7430], [36.0, 32.8, 3.1, 0x448d39],
  ];
  deckPlants.forEach(([x, z, h, col]) => {
    const p = buildPottedPlant(mats.extAccent, 0.58, h, col);
    p.position.set(fx(x), fy(1.65), fz(z));
    group.add(p);
  });

  // Small ornamental grass/ferns border around Pooja Steps (exact user request!)
  const poojaFerns = [
    [26.2, 43.4], [27.0, 44.3], [28.2, 44.9], [29.6, 44.9], [31.0, 44.9],
    [32.4, 44.9], [33.8, 44.9], [35.4, 44.9], [36.8, 44.9]
  ];
  poojaFerns.forEach(([x, z], i) => {
    const f = buildShrub(0.42, i % 2 ? 0x48913a : 0x3b7f33, i === 2 || i === 6);
    f.scale.set(1, 0.55, 1);
    f.position.set(fx(x), fy(1.5), fz(z));
    group.add(f);
  });

  // FF Open Terrace Planters (x: 22..37.5, z: 54..75)
  const terracePots = [
    [36.0, 56.0, 4.5], [36.0, 62.5, 3.8], [36.0, 69.0, 4.8], [36.0, 73.5, 3.6],
    [23.2, 73.8, 4.4], [29.5, 73.8, 3.6], [22.4, 62.0, 3.0],
  ];
  terracePots.forEach(([x, z, h], i) => {
    const p = buildPottedPlant(i % 2 ? mats.terracotta : mats.extAccent, 0.72, h, i % 2 ? 0x3b8036 : 0x4d923d);
    p.position.set(fx(x), fy(13.1), fz(z));
    group.add(p);
  });

  return { group, swayCrowns };
}
