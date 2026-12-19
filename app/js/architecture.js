import * as THREE from 'three';
import {
  FT, PLOT_W, PLOT_D, GF_FLOOR_Y, GF_H, SLAB_T, FF_FLOOR_Y, FF_H, ROOF_Y,
  fx, fz, fy, fl
} from './materials.js';

export function buildArchitecture(mats) {
  const roots = {
    site: new THREE.Group(),
    gf: new THREE.Group(),
    ff: new THREE.Group(),
    roof: new THREE.Group(),
  };

  const doors = [];      // { pivot, baseRotY, openRotY, label, pos, isSliding?, openX?, closeX? }
  const waterMeshes = [];
  const fountainDrops = [];
  const exteriorLights = [];
  let slidingDoor = null;

  const box = (wFt, hFt, dFt, xFt, yBotFt, zFt, mat, parent, cast = true, recv = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(fl(wFt), fl(hFt), fl(dFt)), mat);
    m.position.set(fx(xFt), fy(yBotFt + hFt * 0.5), fz(zFt));
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  };

  // Wall along X (constant Z) from x1..x2, thickness tFt, base yBotFt, height hFt, with openings [{a,b,sill,top,type}]
  const wallX = (x1, x2, zCenter, tFt, yBotFt, hFt, mat, parent, openings = []) => {
    const ops = [...openings].sort((p, q) => p.a - q.a);
    let cur = x1;
    for (const op of ops) {
      if (op.a > cur + 0.02) {
        box(op.a - cur, hFt, tFt, (cur + op.a) / 2, yBotFt, zCenter, mat, parent);
      }
      const ow = op.b - op.a;
      const oc = (op.a + op.b) / 2;
      if (op.sill > 0.02) {
        box(ow, op.sill, tFt, oc, yBotFt, zCenter, mat, parent);
      }
      if (op.top < hFt - 0.02) {
        box(ow, hFt - op.top, tFt, oc, yBotFt + op.top, zCenter, mat, parent);
      }
      if (op.type === 'window') {
        addWindowX(op.a, op.b, zCenter, tFt, yBotFt + op.sill, op.top - op.sill, parent, op.glassMat || mats.blueGlass);
      }
      cur = Math.max(cur, op.b);
    }
    if (cur < x2 - 0.02) {
      box(x2 - cur, hFt, tFt, (cur + x2) / 2, yBotFt, zCenter, mat, parent);
    }
  };

  // Wall along Z (constant X) from z1..z2
  const wallZ = (z1, z2, xCenter, tFt, yBotFt, hFt, mat, parent, openings = []) => {
    const ops = [...openings].sort((p, q) => p.a - q.a);
    let cur = z1;
    for (const op of ops) {
      if (op.a > cur + 0.02) {
        box(tFt, hFt, op.a - cur, xCenter, yBotFt, (cur + op.a) / 2, mat, parent);
      }
      const od = op.b - op.a;
      const oc = (op.a + op.b) / 2;
      if (op.sill > 0.02) {
        box(tFt, op.sill, od, xCenter, yBotFt, oc, mat, parent);
      }
      if (op.top < hFt - 0.02) {
        box(tFt, hFt - op.top, od, xCenter, yBotFt + op.top, oc, mat, parent);
      }
      if (op.type === 'window') {
        addWindowZ(op.a, op.b, xCenter, tFt, yBotFt + op.sill, op.top - op.sill, parent, op.glassMat || mats.blueGlass);
      }
      cur = Math.max(cur, op.b);
    }
    if (cur < z2 - 0.02) {
      box(tFt, hFt, z2 - cur, xCenter, yBotFt, (cur + z2) / 2, mat, parent);
    }
  };

  const addWindowX = (x1, x2, zc, tFt, yBot, h, parent, glassMat) => {
    const w = x2 - x1;
    const xc = (x1 + x2) / 2;
    // Aluminum frame + sill
    box(w, 0.14, tFt + 0.12, xc, yBot - 0.06, zc, mats.darkMetal, parent, false);
    box(w, 0.14, tFt * 0.65, xc, yBot + h - 0.14, zc, mats.darkMetal, parent, false);
    box(0.14, h, tFt * 0.65, x1 + 0.07, yBot, zc, mats.darkMetal, parent, false);
    box(0.14, h, tFt * 0.65, x2 - 0.07, yBot, zc, mats.darkMetal, parent, false);
    // Vertical mullions
    const panes = Math.max(2, Math.round(w / 2.2));
    for (let i = 1; i < panes; i++) {
      box(0.08, h, 0.14, x1 + (w * i) / panes, yBot, zc, mats.darkMetal, parent, false);
    }
    box(w - 0.14, h - 0.18, 0.06, xc, yBot + 0.09, zc, glassMat, parent, false, false);
  };

  const addWindowZ = (z1, z2, xc, tFt, yBot, h, parent, glassMat) => {
    const d = z2 - z1;
    const zc = (z1 + z2) / 2;
    box(tFt + 0.12, 0.14, d, xc, yBot - 0.06, zc, mats.darkMetal, parent, false);
    box(tFt * 0.65, 0.14, d, xc, yBot + h - 0.14, zc, mats.darkMetal, parent, false);
    box(tFt * 0.65, h, 0.14, xc, yBot, z1 + 0.07, mats.darkMetal, parent, false);
    box(tFt * 0.65, h, 0.14, xc, yBot, z2 - 0.07, mats.darkMetal, parent, false);
    const panes = Math.max(2, Math.round(d / 2.2));
    for (let i = 1; i < panes; i++) {
      box(0.14, h, 0.08, xc, yBot, z1 + (d * i) / panes, mats.darkMetal, parent, false);
    }
    box(0.06, h - 0.18, d - 0.14, xc, yBot + 0.09, zc, glassMat, parent, false, false);
  };

  // Interactive hinged teak door (matches red doors in DXF)
  const addHingedDoor = (hingeX, hingeZ, yBotFt, widthFt, heightFt, baseAngleRad, swingRad, parent, label, mat = mats.redDoor, glassInsert = false) => {
    const pivot = new THREE.Group();
    pivot.position.set(fx(hingeX), fy(yBotFt), fz(hingeZ));
    pivot.rotation.y = baseAngleRad;

    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(fl(widthFt), fl(heightFt), fl(0.16)),
      mat
    );
    leaf.position.set(fl(widthFt * 0.5), fl(heightFt * 0.5), 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    leaf.userData.doorRef = doors.length;
    pivot.add(leaf);

    // Decorative panel groove & brass handle
    if (glassInsert) {
      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(fl(widthFt * 0.66), fl(heightFt * 0.72), fl(0.19)),
        mats.blueGlass
      );
      pane.position.set(fl(widthFt * 0.5), fl(heightFt * 0.52), 0);
      pivot.add(pane);
    } else {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(fl(widthFt * 0.74), fl(heightFt * 0.8), fl(0.19)),
        mats.teak
      );
      trim.position.set(fl(widthFt * 0.5), fl(heightFt * 0.5), 0);
      pivot.add(trim);
    }
    const handle = new THREE.Mesh(new THREE.BoxGeometry(fl(0.08), fl(0.45), fl(0.32)), mats.brass);
    handle.position.set(fl(widthFt * 0.86), fl(3.2), 0);
    pivot.add(handle);

    parent.add(pivot);
    const rec = {
      pivot,
      baseRotY: baseAngleRad,
      openRotY: baseAngleRad + swingRad,
      curRotY: baseAngleRad + swingRad * 0.75,
      isOpen: true,
      label,
      xFt: hingeX,
      zFt: hingeZ,
      yFt: yBotFt,
    };
    leaf.userData.doorObj = rec;
    doors.push(rec);
    return rec;
  };

  // Glass railing helper
  const addGlassRailingX = (x1, x2, zc, yBotFt, hFt, parent) => {
    const w = x2 - x1;
    const xc = (x1 + x2) / 2;
    box(w, hFt - 0.15, 0.08, xc, yBotFt + 0.05, zc, mats.clearGlass, parent, false, false);
    box(w, 0.12, 0.16, xc, yBotFt + hFt - 0.12, zc, mats.darkMetal, parent, false);
    const posts = Math.max(2, Math.round(w / 4) + 1);
    for (let i = 0; i < posts; i++) {
      box(0.1, hFt, 0.1, x1 + (w * i) / (posts - 1), yBotFt, zc, mats.darkMetal, parent, false);
    }
  };
  const addGlassRailingZ = (z1, z2, xc, yBotFt, hFt, parent) => {
    const d = z2 - z1;
    const zc = (z1 + z2) / 2;
    box(0.08, hFt - 0.15, d, xc, yBotFt + 0.05, zc, mats.clearGlass, parent, false, false);
    box(0.16, 0.12, d, xc, yBotFt + hFt - 0.12, zc, mats.darkMetal, parent, false);
    const posts = Math.max(2, Math.round(d / 4) + 1);
    for (let i = 0; i < posts; i++) {
      box(0.1, hFt, 0.1, xc, yBotFt, z1 + (d * i) / (posts - 1), mats.darkMetal, parent, false);
    }
  };

  // =========================================================================
  // 1. SITE, SURROUNDING GROUND, ROAD, COMPOUND WALL & MAIN GATE
  // =========================================================================
  const site = roots.site;
  // Surrounding neighborhood lawn
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(fl(220), fl(220)), mats.grass);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = fy(-0.08);
  ground.receiveShadow = true;
  site.add(ground);

  // Street road in front of the East main gate (Z: 82..106)
  box(220, 0.12, 24, 26, -0.04, 95, mats.road, site, false, true);
  // Road lane dashes
  for (let x = -40; x <= 90; x += 12) {
    box(5, 0.03, 0.35, x, 0.08, 95, mats.ceramicWhite, site, false, false);
  }
  // Concrete sidewalk / apron outside gate
  box(74, 0.25, 4.5, 26, -0.02, 82.0, mats.paver, site, false, true);

  // Plot grass base inside compound
  box(50.5, 0.18, 78.5, 26, -0.02, 40, mats.grass, site, false, true);

  // Driveway cobblestone paving for 3-car parking (x: 38.25..51.25, z: 31.63..80.0)
  box(13.0, 0.22, 48.5, 44.75, 0.0, 55.8, mats.paver, site, false, true);

  // Compound Wall (52' x 80', 9" thick, 6.2 ft high with modern stone cap & slats)
  const CW_H = 6.2;
  wallX(0, 52, 0.375, 0.75, 0, CW_H, mats.extWall, site);             // Rear (West)
  wallZ(0.75, 79.25, 0.375, 0.75, 0, CW_H, mats.extWall, site);       // Left (South)
  wallZ(0.75, 79.25, 51.625, 0.75, 0, CW_H, mats.extWall, site);      // Right (North)
  // Front wall (East) with 13'0" Main Gate opening at x: 38.25..51.25
  wallX(0, 38.25, 79.625, 0.75, 0, CW_H, mats.extWall, site);
  // Decorative stone cladding bands + warm cap lights on front compound wall
  box(38.6, 0.35, 1.05, 19.3, CW_H, 79.625, mats.extAccent, site);
  box(13.5, 0.35, 1.05, 44.75, 0.0, 79.625, mats.paver, site, false); // gate threshold
  // Vertical wood accent ribs on front compound wall
  for (let x = 2.0; x <= 36.0; x += 2.8) {
    box(0.28, 4.2, 0.14, x, 1.0, 80.06, mats.teak, site);
  }
  // Gate pillars (stone clad with warm globe lights + house nameplate!)
  box(1.5, 8.2, 1.5, 37.9, 0, 79.625, mats.stoneWall, site);
  box(1.5, 8.2, 1.5, 51.4, 0, 79.625, mats.stoneWall, site);
  box(1.75, 0.4, 1.75, 37.9, 8.2, 79.625, mats.darkMetal, site);
  box(1.75, 0.4, 1.75, 51.4, 8.2, 79.625, mats.darkMetal, site);
  // Glowing pillar lamps
  const pilLampL = box(0.75, 0.75, 0.75, 37.9, 8.6, 79.625, mats.warmGlow, site, false);
  const pilLampR = box(0.75, 0.75, 0.75, 51.4, 8.6, 79.625, mats.warmGlow, site, false);
  exteriorLights.push(pilLampL, pilLampR);
  // Brass House Nameplate on left gate pillar
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 256; plateCanvas.height = 128;
  const pctx = plateCanvas.getContext('2d');
  pctx.fillStyle = '#1f2328'; pctx.fillRect(0, 0, 256, 128);
  pctx.strokeStyle = '#e5a94c'; pctx.lineWidth = 6; pctx.strokeRect(8, 8, 240, 112);
  pctx.fillStyle = '#f8e3b0'; pctx.font = 'bold 28px Georgia, serif'; pctx.textAlign = 'center';
  pctx.fillText('NAGRAJ', 128, 56);
  pctx.fillStyle = '#d9a84a'; pctx.font = '18px sans-serif';
  pctx.fillText('RESIDENCE · BELLARY', 128, 92);
  const plateMat = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(plateCanvas), roughness: 0.35 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(fl(1.6), fl(0.85), fl(0.1)), plateMat);
  plate.position.set(fx(36.3), fy(5.2), fz(80.12));
  site.add(plate);

  // Double Modern Main Gate (x: 38.6..50.7, steel frame + warm timber slats)
  const makeGateLeaf = (hx, w, swing) => {
    const pv = new THREE.Group();
    pv.position.set(fx(hx), fy(0.25), fz(79.625));
    const frame = new THREE.Mesh(new THREE.BoxGeometry(fl(w), fl(6.0), fl(0.22)), mats.darkMetal);
    frame.position.set(fl(swing < 0 ? w * 0.5 : -w * 0.5), fl(3.0), 0);
    frame.castShadow = true;
    pv.add(frame);
    const slats = 8;
    for (let i = 0; i < slats; i++) {
      const sl = new THREE.Mesh(new THREE.BoxGeometry(fl(w - 0.5), fl(0.45), fl(0.28)), mats.teak);
      sl.position.set(fl(swing < 0 ? w * 0.5 : -w * 0.5), fl(0.8 + i * 0.65), 0);
      sl.castShadow = true;
      pv.add(sl);
    }
    site.add(pv);
    const rec = { pivot: pv, baseRotY: 0, openRotY: swing, curRotY: swing * 0.85, isOpen: true, label: 'Main Gate', xFt: hx, zFt: 79.6, yFt: 0.25 };
    frame.userData.doorObj = rec;
    doors.push(rec);
  };
  makeGateLeaf(38.65, 6.0, Math.PI * 0.48);
  makeGateLeaf(50.65, 6.0, -Math.PI * 0.48);

  // =========================================================================
  // 2. FOUNTAIN SHOWCASE, GRASS DECOR, WATCHMAN ROOM & TOI (NE CORNER)
  // =========================================================================
  // Decorative low garden lawn framing the fountain right in front of the 3 cars
  box(12.6, 0.25, 16.5, 44.75, 0.0, 23.2, mats.grass, site, false, true);
  // Stepping stone path leading from car parking to watchman corner
  for (let z = 16.0; z <= 30.0; z += 2.6) {
    box(2.2, 0.14, 1.5, 44.75, 0.22, z, mats.stoneWall, site, false, true);
  }
  // Tiered Modern Stone Fountain centered at (44.75, 22.8)
  const fxC = 44.75, fzC = 22.8;
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(fl(3.4), fl(3.6), fl(1.1), 24), mats.stoneWall);
  fBase.position.set(fx(fxC), fy(0.7), fz(fzC));
  fBase.castShadow = true; fBase.receiveShadow = true;
  site.add(fBase);
  const fPool = new THREE.Mesh(new THREE.CylinderGeometry(fl(3.0), fl(3.0), fl(0.18), 24), mats.water);
  fPool.position.set(fx(fxC), fy(1.22), fz(fzC));
  site.add(fPool);
  waterMeshes.push(fPool);
  // Middle & Top tiers
  const fCol1 = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.5), fl(0.7), fl(2.2), 14), mats.quartz);
  fCol1.position.set(fx(fxC), fy(2.2), fz(fzC)); fCol1.castShadow = true; site.add(fCol1);
  const fBowl1 = new THREE.Mesh(new THREE.CylinderGeometry(fl(1.8), fl(0.8), fl(0.45), 18), mats.quartz);
  fBowl1.position.set(fx(fxC), fy(3.1), fz(fzC)); fBowl1.castShadow = true; site.add(fBowl1);
  const fCol2 = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.32), fl(0.42), fl(1.4), 12), mats.quartz);
  fCol2.position.set(fx(fxC), fy(3.9), fz(fzC)); site.add(fCol2);
  const fFinial = new THREE.Mesh(new THREE.SphereGeometry(fl(0.48), 14, 14), mats.brass);
  fFinial.position.set(fx(fxC), fy(4.8), fz(fzC)); site.add(fFinial);
  // Animated water jet droplets
  const dropGeo = new THREE.SphereGeometry(fl(0.1), 6, 6);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 24; i++) {
    const d = new THREE.Mesh(dropGeo, dropMat);
    d.userData = { angle: (i / 24) * Math.PI * 2, phase: (i % 6) / 6, xFt: fxC, zFt: fzC };
    site.add(d);
    fountainDrops.push(d);
  }
  // Fountain underwater glow ring
  const fGlow = new THREE.Mesh(new THREE.TorusGeometry(fl(2.3), fl(0.08), 8, 28), mats.warmGlow);
  fGlow.rotation.x = Math.PI / 2;
  fGlow.position.set(fx(fxC), fy(1.18), fz(fzC));
  site.add(fGlow);
  exteriorLights.push(fGlow);

  // Decorative wall behind fountain separating watchman cabin & toilet (z = 12.08..12.83)
  wallX(38.25, 51.25, 12.45, 0.75, 0, 9.2, mats.stoneWall, site, [{ a: 41.25, b: 48.25, sill: 0, top: 7.0 }]);
  // Watchman Toilet EXACT from DXF (x: 42.25..47.25, z: 5.75..12.08, TOI 4'4" x 6'0")
  box(5.2, 0.65, 6.4, 44.75, 0, 8.9, mats.bathFloor, site, false, true);
  // 2 Entry Steps in front of watchman toilet (exact DXF rectangle x: 41.25..48.25, z: 12.83..14.83)
  box(7.0, 0.32, 2.0, 44.75, 0, 13.83, mats.paver, site, false, true);
  box(7.0, 0.32, 1.0, 44.75, 0.32, 13.33, mats.paver, site, false, true);
  wallX(42.25, 47.25, 5.92, 0.33, 0.65, 8.2, mats.bathWall, site, [{ a: 43.4, b: 46.2, sill: 5.2, top: 7.0, type: 'window' }]);
  wallZ(5.75, 12.08, 42.42, 0.33, 0.65, 8.2, mats.bathWall, site);
  wallZ(5.75, 12.08, 47.08, 0.33, 0.65, 8.2, mats.bathWall, site);
  wallX(42.25, 47.25, 11.92, 0.33, 0.65, 8.2, mats.bathWall, site, [{ a: 44.0, b: 46.4, sill: 0, top: 7.0 }]);
  addHingedDoor(46.4, 11.92, 0.65, 2.4, 6.8, Math.PI, Math.PI * 0.45, site, 'Watchman Bath Door');
  // Small Watchman Room / Cabin tucked seamlessly right beside toilet (x: 47.3..51.2, z: 5.75..12.0)
  box(4.0, 0.65, 6.3, 49.25, 0, 8.9, mats.marbleFloor, site, false, true);
  wallX(47.25, 51.25, 5.92, 0.33, 0.65, 8.2, mats.intWall, site, [{ a: 48.0, b: 50.5, sill: 3.0, top: 6.5, type: 'window' }]);
  wallX(47.25, 51.25, 11.92, 0.33, 0.65, 8.2, mats.intWall, site, [{ a: 47.9, b: 50.4, sill: 0, top: 7.0 }]);
  addHingedDoor(50.35, 11.92, 0.65, 2.4, 6.8, Math.PI, Math.PI * 0.46, site, 'Watchman Room Door');
  // Watchman suite roof canopy + overhang
  box(9.8, 0.45, 7.6, 46.8, 8.85, 9.0, mats.extAccent, site, true, true);

  // =========================================================================
  // 3. FRONT ENTRANCE STEPS, TULSI VRINDAVAN, KOI POND & SIDE WALKWAY
  // =========================================================================
  // Raised porch landing outside entrance door (x: 22.0..38.25, z: 69.75..79.25)
  box(14.2, 0.75, 9.5, 29.1, 0.0, 74.5, mats.stoneWall, site, false, true);
  // 2 Broad entrance steps near the gate walkway (x: 36.25..38.25)
  box(2.0, 0.5, 9.5, 37.25, 0.0, 74.5, mats.paver, site, false, true);
  box(1.0, 0.5, 9.5, 36.75, 0.5, 74.5, mats.quartz, site, false, true);
  box(14.25, 0.75, 9.5, 29.12, 0.75, 74.5, mats.marbleFloor, site, false, true);

  // Tulsi Area platform (exact DXF x: 0.75..22.0, z: 69.75..79.25)
  box(21.25, 0.25, 9.5, 11.375, 0, 74.5, mats.pebble, site, false, true);
  // Tulsi Koi Pond underneath stepping stones (x: 3.75..22.0, z: 72.2..76.8)
  const koiPond = box(18.2, 0.12, 4.8, 12.9, 0.24, 74.5, mats.water, site, false, false);
  waterMeshes.push(koiPond);
  // Pond rim curb
  box(18.6, 0.35, 0.35, 12.9, 0.18, 72.0, mats.stoneWall, site);
  box(18.6, 0.35, 0.35, 12.9, 0.18, 77.0, mats.stoneWall, site);
  // Tulsi Vrindavan Square Planter (exact DXF x: 6.89..13.56, z: 70.98..77.98)
  box(6.67, 1.35, 7.0, 10.225, 0.2, 74.48, mats.stoneWall, site);
  box(2.2, 1.75, 2.2, 10.225, 1.5, 74.48, mats.terracotta, site);
  box(2.5, 0.22, 2.5, 10.225, 3.15, 74.48, mats.quartz, site);
  // Stepping stone rectangles flanking Tulsi (exact DXF positions!)
  const stepXs = [4.63, 6.05, 14.09, 15.51, 16.93, 18.35, 19.77, 21.18];
  stepXs.forEach((sx) => {
    box(1.08, 0.32, 2.5, sx, 0.35, 74.5, mats.quartz, site, true, true);
  });
  // 3 stepped tiles going along the west side setback (x: 1.02..3.52)
  [71.86, 73.47, 75.08].forEach((sz, idx) => {
    box(2.5, 0.25 + idx * 0.1, 1.08, 2.27, 0.1, sz, mats.quartz, site, false, true);
  });

  // =========================================================================
  // 4. GROUND FLOOR SLABS & FLOORS (Exact Room Materials!)
  // =========================================================================
  const gf = roots.gf;
  // Base plinth concrete
  box(34.5, GF_FLOOR_Y, 66.5, 21.0, 0.0, 36.5, mats.stoneWall, gf, true, true);
  // Main Living / Foyer / Dining / Hall / Kitchen / Pooja Italian Marble floor
  box(33.0, 0.08, 65.0, 21.0, GF_FLOOR_Y, 36.5, mats.marbleFloor, gf, false, true);
  // Warm Oak floors in GF Master Bedroom + Wardrobe
  box(17.5, 0.1, 24.8, 13.25, GF_FLOOR_Y + 0.01, 16.4, mats.oakFloor, gf, false, true);
  // Warm Oak floors in GF Bedroom 2 + Wardrobe
  box(14.75, 0.1, 24.8, 30.125, GF_FLOOR_Y + 0.01, 16.4, mats.oakFloor, gf, false, true);
  // Bathroom Slate Tiles (GF Master TOI & GF TOI 2)
  box(8.0, 0.11, 10.5, 18.0, GF_FLOOR_Y + 0.015, 9.25, mats.bathFloor, gf, false, true);
  box(7.0, 0.11, 10.0, 34.0, GF_FLOOR_Y + 0.015, 9.0, mats.bathFloor, gf, false, true);
  // Left & Right Garden Decks pebble floor
  box(13.5, 0.16, 5.0, 11.25, GF_FLOOR_Y, 32.08, mats.pebble, gf, false, true);
  box(10.75, 0.16, 5.0, 32.125, GF_FLOOR_Y, 32.08, mats.pebble, gf, false, true);
  // Store & Utility floor
  box(5.0, 0.1, 15.0, 7.0, GF_FLOOR_Y + 0.01, 50.5, mats.bathFloor, gf, false, true);

  // =========================================================================
  // 5. GROUND FLOOR WALLS (EXACT DXF COORDINATES!)
  // =========================================================================
  const T_EXT = 0.75; // 9"
  const T_INT = 0.36; // ~4.5"

  // Outer Rear Wall (z = 3.625, x: 3.75..38.25)
  wallX(3.75, 38.25, 3.625, T_EXT, GF_FLOOR_Y, GF_H, mats.extWall, gf, [
    { a: 6.94, b: 10.98, sill: 3.2, top: 7.4, type: 'window' },
    { a: 25.03, b: 27.77, sill: 3.2, top: 7.4, type: 'window' },
    { a: 31.92, b: 35.96, sill: 3.2, top: 7.4, type: 'window' },
  ]);

  // Outer Left (South) Wall (x = 4.125, z: 4.0..69.75)
  wallZ(4.0, 69.75, 4.125, T_EXT, GF_FLOOR_Y, GF_H, mats.extWall, gf, [
    { a: 14.83, b: 17.33, sill: 3.0, top: 7.4, type: 'window' },
    { a: 26.33, b: 28.83, sill: 3.0, top: 7.4, type: 'window' },
    { a: 29.58, b: 34.58, sill: 0.4, top: 8.4, type: 'window' }, // garden deck left
    { a: 43.0, b: 46.8, sill: 3.8, top: 7.2, type: 'window' },   // utility window
  ]);

  // Outer Right (North) Wall (x = 37.875, z: 4.0..69.75)
  wallZ(4.0, 69.75, 37.875, T_EXT, GF_FLOOR_Y, GF_H, mats.extWall, gf, [
    { a: 18.68, b: 23.95, sill: 2.2, top: 7.6, type: 'window' },
    { a: 29.58, b: 34.58, sill: 0.4, top: 8.4, type: 'window' }, // garden deck right
    { a: 39.88, b: 42.62, sill: 3.0, top: 7.4, type: 'window' }, // pooja east window
    { a: 44.58, b: 48.62, sill: 2.6, top: 7.6, type: 'window' }, // living north
    { a: 58.67, b: 62.67, sill: 2.6, top: 7.6, type: 'window' }, // living south
    { a: 63.99, b: 67.99, sill: 2.2, top: 7.6, type: 'window' }, // foyer window
  ]);

  // Outer Front (East) Wall (z = 69.375, x: 3.75..38.25)
  wallX(3.75, 38.25, 69.375, T_EXT, GF_FLOOR_Y, GF_H, mats.extWall, gf, [
    { a: 5.5, b: 21.5, sill: 3.3, top: 7.6, type: 'window' },    // panoramic kitchen window!
    { a: 28.12, b: 32.12, sill: 0, top: 8.0 },                   // MAIN DOUBLE DOOR!
  ]);
  // Main Double Teak Door (Red in DXF: x=28.12..32.12, z=69.375)
  addHingedDoor(28.12, 69.375, GF_FLOOR_Y, 2.0, 7.9, 0, -Math.PI * 0.48, gf, 'Main Entrance Door (L)');
  addHingedDoor(32.12, 69.375, GF_FLOOR_Y, 2.0, 7.9, Math.PI, Math.PI * 0.48, gf, 'Main Entrance Door (R)');
  // Entrance canopy overhang over front door + warm soffit lights
  box(15.0, 0.55, 4.5, 30.2, GF_FLOOR_Y + 9.2, 71.5, mats.teak, gf, true, true);
  for (const lx of [26.0, 30.1, 34.2]) {
    const sl = box(0.65, 0.1, 0.65, lx, GF_FLOOR_Y + 9.15, 72.2, mats.warmGlow, gf, false);
    exteriorLights.push(sl);
  }

  // Foyer divider wall (z = 62.83, x: 26.75..37.5)
  wallX(26.75, 37.5, 62.83, T_INT, GF_FLOOR_Y, GF_H, mats.intWall, gf);
  // Decorative wood slats screen connecting foyer stub to TV wall
  wallZ(62.5, 69.0, 22.375, 0.75, GF_FLOOR_Y, GF_H, mats.intWall, gf);

  // Kitchen / Dining / TV & Crockery Partition Spine (x = 22.375, z: 47.0..69.0)
  // Notice TWO ways from kitchen to hall:
  //   1) Near entrance door (z: 58.0..62.5) -> HIDDEN SLIDING POCKET DOOR inside TV unit wall!
  //   2) North wide opening from dining to living (z: 44.6..47.0)
  wallZ(47.0, 58.0, 22.375, 0.75, GF_FLOOR_Y, GF_H, mats.walnut, gf); // TV + Crockery structural wall
  // HIDDEN SLIDING POCKET DOOR (tucked into TV unit decor!)
  const sDoorGroup = new THREE.Group();
  const sDoor = new THREE.Mesh(new THREE.BoxGeometry(fl(0.18), fl(7.8), fl(4.5)), mats.teak);
  sDoor.position.set(fx(22.375), fy(GF_FLOOR_Y + 3.9), fz(60.25));
  sDoor.castShadow = true;
  // Translucent frosted glass inserts on sliding door
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(fl(0.22), fl(1.8), fl(3.4)), mats.blueGlass);
    g.position.set(fx(22.375), fy(GF_FLOOR_Y + 1.9 + i * 2.1), fz(60.25));
    sDoorGroup.add(g);
  }
  const sHandle = new THREE.Mesh(new THREE.BoxGeometry(fl(0.28), fl(0.9), fl(0.12)), mats.brass);
  sHandle.position.set(fx(22.375), fy(GF_FLOOR_Y + 3.6), fz(62.1));
  sDoorGroup.add(sHandle);
  sDoorGroup.add(sDoor);
  gf.add(sDoorGroup);
  slidingDoor = { group: sDoorGroup, isOpen: true, openZ: -fl(4.3), closeZ: 0, curZ: -fl(4.3) };
  sDoor.userData.isSlidingDoor = true;
  // Lintel above sliding door
  box(0.75, 3.2, 4.5, 22.375, GF_FLOOR_Y + 7.8, 60.25, mats.intWall, gf);

  // Store Room & Utility Walls (x: 4.5..10.25, z: 43.0..58.0)
  wallZ(43.02, 58.0, 9.875, T_INT, GF_FLOOR_Y, GF_H, mats.intWall, gf, [
    { a: 44.5, b: 48.0, sill: 0, top: 7.2 },   // Utility door opening
    { a: 51.0, b: 54.0, sill: 0, top: 7.2 },   // Store doorway
  ]);
  addHingedDoor(9.875, 44.6, GF_FLOOR_Y, 3.2, 7.1, Math.PI * 0.5, -Math.PI * 0.45, gf, 'Utility Room Door');
  wallX(4.5, 9.5, 50.85, T_INT, GF_FLOOR_Y, GF_H, mats.intWall, gf); // divider store/utility
  wallX(4.5, 6.83, 57.83, T_INT, GF_FLOOR_Y, GF_H, mats.intWall, gf); // south stub of store
  wallX(4.5, 17.5, 42.85, T_INT, GF_FLOOR_Y, GF_H, mats.intWall, gf); // north wall under stairs

  // =========================================================================
  // 6. POOJA AREA & DOUBLE-HEIGHT POOJA ROOM (Exact Curved Steps!)
  // =========================================================================
  // 3 Curved-Corner Sweeping Steps ascending to Pooja Room (x: 26.5..37.5, z: 37.9..44.6)
  for (let s = 0; s < 3; s++) {
    const sh = 0.48;
    const w = 11.0 - s * 1.1;
    const xC = 32.0 + s * 0.55;
    box(w, sh, 6.6 - s * 0.4, xC, GF_FLOOR_Y + s * sh, 41.25 - s * 0.2, mats.quartz, gf, true, true);
  }
  const poojaFloorY = GF_FLOOR_Y + 1.44;
  // Inner Pooja Room enclosure walls (x: 31.17..37.5, z: 37.92..44.58)
  wallX(31.17, 37.5, 38.08, T_INT, poojaFloorY, GF_H - 1.44, mats.intWall, gf);
  wallX(31.17, 37.5, 44.42, T_INT, poojaFloorY, GF_H - 1.44, mats.intWall, gf);
  wallZ(38.08, 44.42, 31.33, T_INT, poojaFloorY, GF_H - 1.44, mats.intWall, gf, [
    { a: 39.75, b: 42.75, sill: 0, top: 7.4 }, // double carved doors
  ]);
  addHingedDoor(31.33, 39.75, poojaFloorY, 1.5, 7.2, Math.PI * 0.5, -Math.PI * 0.52, gf, 'Pooja Door (L)', mats.teak);
  addHingedDoor(31.33, 42.75, poojaFloorY, 1.5, 7.2, -Math.PI * 0.5, Math.PI * 0.52, gf, 'Pooja Door (R)', mats.teak);

  // =========================================================================
  // 7. GARDEN DECKS (Left & Right Glass-Covered Light Wells!)
  // =========================================================================
  // Left Deck glass walls facing central hall (x=18.25, z:29.58..34.58) & Bedroom (z=29.2, x:6.94..13.5)
  wallX(4.5, 18.0, 34.8, 0.45, GF_FLOOR_Y, GF_H, mats.intWall, gf);
  wallZ(29.58, 34.58, 18.25, 0.45, GF_FLOOR_Y, GF_H, mats.intWall, gf, [
    { a: 29.8, b: 34.3, sill: 0.4, top: 9.0, type: 'window' },
  ]);
  // Right Deck glass walls
  wallX(26.75, 37.5, 34.8, 0.45, GF_FLOOR_Y, GF_H, mats.intWall, gf);
  wallZ(29.58, 34.58, 26.5, 0.45, GF_FLOOR_Y, GF_H, mats.intWall, gf, [
    { a: 29.8, b: 34.3, sill: 0.4, top: 9.0, type: 'window' },
  ]);

  // =========================================================================
  // 8. GF BEDROOMS, WALK-IN WARDROBES & TOILETS (Exact DXF Layout!)
  // =========================================================================
  // Bedroom South Walls (facing Garden Decks, z = 29.2)
  wallX(4.5, 22.0, 29.2, T_EXT, GF_FLOOR_Y, GF_H, mats.intWall, gf, [
    { a: 7.0, b: 13.4, sill: 0.2, top: 7.8, type: 'window' }, // door/window to left garden deck!
    { a: 18.4, b: 21.7, sill: 0, top: 7.4 },
  ]);
  wallX(22.75, 37.5, 29.2, T_EXT, GF_FLOOR_Y, GF_H, mats.intWall, gf, [
    { a: 26.25, b: 29.5, sill: 0, top: 7.4 },
    { a: 30.2, b: 35.1, sill: 0.2, top: 7.8, type: 'window' }, // door/window to right garden deck!
  ]);
  addHingedDoor(18.42, 25.33, GF_FLOOR_Y, 3.2, 7.3, 0, -Math.PI * 0.46, gf, 'GF Master Bedroom Door');
  addHingedDoor(26.25, 25.33, GF_FLOOR_Y, 3.2, 7.3, Math.PI, Math.PI * 0.46, gf, 'GF Bedroom 2 Door');

  // Center spine wall separating Master Bed & Bed 2 (x = 22.375, z: 4.0..25.0)
  wallZ(4.0, 25.0, 22.375, 0.75, GF_FLOOR_Y, GF_H, mats.intWall, gf);
  // Short stub foyer walls framing bedroom entries (z = 25.16)
  wallX(17.75, 26.58, 25.16, T_INT, GF_FLOOR_Y, GF_H, mats.intWall, gf, [
    { a: 18.4, b: 21.7, sill: 0, top: 7.4 },
    { a: 22.9, b: 26.25, sill: 0, top: 7.4 },
  ]);

  // Master Bedroom North wall separating Wardrobe & Toilet (z = 14.66)
  wallX(4.5, 22.0, 14.66, T_INT, GF_FLOOR_Y, GF_H, mats.intWall, gf, [
    { a: 6.45, b: 13.5, sill: 0, top: 8.2 }, // open archway to walk-in wardrobe
  ]);
  wallZ(4.0, 11.5, 13.75, 0.5, GF_FLOOR_Y, GF_H, mats.bathWall, gf); // divider wardrobe / M-bath
  wallX(13.75, 22.0, 14.66, T_INT, GF_FLOOR_Y, GF_H, mats.bathWall, gf);
  addHingedDoor(13.75, 11.5, GF_FLOOR_Y, 2.75, 7.2, Math.PI * 0.5, Math.PI * 0.45, gf, 'GF Master Bath Door');

  // Bedroom 2 North wall separating Wardrobe & Toilet (z = 14.16)
  wallX(22.75, 37.5, 14.16, T_INT, GF_FLOOR_Y, GF_H, mats.intWall, gf, [
    { a: 24.7, b: 30.1, sill: 0, top: 8.2 }, // walk-in wardrobe opening
  ]);
  wallZ(4.0, 11.0, 30.29, T_INT, GF_FLOOR_Y, GF_H, mats.bathWall, gf); // divider wardrobe / bath 2
  addHingedDoor(30.29, 11.0, GF_FLOOR_Y, 2.75, 7.2, Math.PI * 0.5, Math.PI * 0.45, gf, 'GF Bath 2 Door');

  // =========================================================================
  // 9. EXACT U-SHAPED DOG-LEG STAIRCASE (GF → FF!)
  // =========================================================================
  const stairGroup = new THREE.Group();
  const numStepsPerFlight = 10;
  const totalRise = FF_FLOOR_Y - GF_FLOOR_Y; // 11.6 ft
  const stepH = totalRise / (numStepsPerFlight * 2);
  const treadW = 1.0; // 1 ft tread
  const flightD = 3.67;
  // Mid-landing (west side, x: 4.5..8.0, z: 35.02..42.69)
  const midY = GF_FLOOR_Y + totalRise * 0.5;
  box(3.5, 0.45, 7.67, 6.25, midY - 0.45, 38.85, mats.marbleFloor, stairGroup, true, true);
  // Flight 1 (south side, z: 39.02..42.69, ascending east→west from x=18 to x=8)
  for (let i = 0; i < numStepsPerFlight; i++) {
    const sy = GF_FLOOR_Y + i * stepH;
    const sx = 17.5 - i * treadW;
    box(treadW, stepH, flightD, sx, sy, 40.85, mats.oakFloor, stairGroup, true, true);
    // Warm LED riser strip
    box(0.05, 0.06, flightD - 0.4, sx + treadW * 0.48, sy + stepH - 0.07, 40.85, mats.warmGlow, stairGroup, false);
  }
  // Flight 2 (north side, z: 35.02..38.69, ascending west→east from x=8 to x=18)
  for (let i = 0; i < numStepsPerFlight; i++) {
    const sy = midY + i * stepH;
    const sx = 8.5 + i * treadW;
    box(treadW, stepH, flightD, sx, sy, 36.85, mats.oakFloor, stairGroup, true, true);
    box(0.05, 0.06, flightD - 0.4, sx - treadW * 0.48, sy + stepH - 0.07, 36.85, mats.warmGlow, stairGroup, false);
  }
  // Sleek glass & brass center balustrade
  box(10.0, 2.8, 0.08, 13.0, GF_FLOOR_Y + 2.8, 38.85, mats.clearGlass, stairGroup, false, false);
  box(10.0, 0.14, 0.18, 13.0, GF_FLOOR_Y + 5.6, 38.85, mats.brass, stairGroup, false);
  gf.add(stairGroup);

  // =========================================================================
  // 10. FIRST FLOOR SLAB (With EXACT Cutouts for Stairs, Pooja Void & Decks!)
  // =========================================================================
  const ff = roots.ff;
  // North Zone (Bedrooms + Wardrobes + Baths: x: 3.75..38.25, z: 3.25..29.58)
  box(34.5, SLAB_T, 26.33, 21.0, FF_FLOOR_Y - SLAB_T, 16.415, mats.marbleFloor, ff, true, true);
  // Central Spine Hall between the two Garden Deck voids (x: 18.0..26.75, z: 29.58..45.0)
  box(8.75, SLAB_T, 15.42, 22.375, FF_FLOOR_Y - SLAB_T, 37.29, mats.marbleFloor, ff, true, true);
  // Two 4'0" x 4'0" BALCONIES jutting into the Deck Voids (EXACT DXF!)
  box(4.0, SLAB_T, 4.0, 10.48, FF_FLOOR_Y - SLAB_T, 31.58, mats.terraceFloor, ff, true, true);
  addGlassRailingX(8.48, 12.48, 33.58, FF_FLOOR_Y, 3.2, ff);
  addGlassRailingZ(29.58, 33.58, 8.48, FF_FLOOR_Y, 3.2, ff);
  addGlassRailingZ(29.58, 33.58, 12.48, FF_FLOOR_Y, 3.2, ff);

  box(4.0, SLAB_T, 4.0, 32.64, FF_FLOOR_Y - SLAB_T, 31.58, mats.terraceFloor, ff, true, true);
  addGlassRailingX(30.64, 34.64, 33.58, FF_FLOOR_Y, 3.2, ff);
  addGlassRailingZ(29.58, 33.58, 30.64, FF_FLOOR_Y, 3.2, ff);
  addGlassRailingZ(29.58, 33.58, 34.64, FF_FLOOR_Y, 3.2, ff);

  // FF Living + Work Station Zone (x: 3.75..38.25, z: 43.0..53.91)
  box(22.5, SLAB_T, 10.91, 15.0, FF_FLOOR_Y - SLAB_T, 48.45, mats.marbleFloor, ff, true, true);
  box(12.0, SLAB_T, 9.33, 32.25, FF_FLOOR_Y - SLAB_T, 49.24, mats.marbleFloor, ff, true, true);
  // Glass balustrade around the DOUBLE-HEIGHT POOJA VOID (x: 26.25..37.5, z: 35.0..44.58)
  addGlassRailingX(26.25, 37.5, 44.58, FF_FLOOR_Y, 3.2, ff);
  addGlassRailingZ(35.02, 44.58, 26.25, FF_FLOOR_Y, 3.2, ff);
  // Glass railing along stair opening & central deck overlooks
  addGlassRailingZ(29.58, 34.58, 18.25, FF_FLOOR_Y, 3.2, ff);
  addGlassRailingZ(29.58, 34.58, 26.5, FF_FLOOR_Y, 3.2, ff);

  // FF Covered Party Area + Guest TOI (x: 3.75..21.0, z: 53.91..75.73)
  box(17.25, SLAB_T, 21.82, 12.375, FF_FLOOR_Y - SLAB_T, 64.82, mats.terraceFloor, ff, true, true);
  // FF Open Terrace (x: 21.0..38.25, z: 53.91..75.73)
  box(17.25, SLAB_T, 21.82, 29.625, FF_FLOOR_Y - SLAB_T, 64.82, mats.terraceFloor, ff, true, true);
  // Open Terrace Sleek Glass Parapet Railing
  addGlassRailingX(21.0, 38.0, 75.5, FF_FLOOR_Y, 3.4, ff);
  addGlassRailingZ(53.91, 75.5, 38.0, FF_FLOOR_Y, 3.4, ff);

  // Oak flooring overlays on FF Bedrooms & Work Station
  box(17.5, 0.08, 24.8, 13.25, FF_FLOOR_Y + 0.01, 16.4, mats.oakFloor, ff, false, true);
  box(14.75, 0.08, 24.8, 30.125, FF_FLOOR_Y + 0.01, 16.4, mats.oakFloor, ff, false, true);
  box(6.0, 0.08, 10.2, 7.5, FF_FLOOR_Y + 0.01, 48.1, mats.oakFloor, ff, false, true);
  // FF Bathroom tiles
  box(8.0, 0.1, 10.5, 18.0, FF_FLOOR_Y + 0.015, 9.25, mats.bathFloor, ff, false, true);
  box(7.0, 0.1, 10.0, 34.0, FF_FLOOR_Y + 0.015, 9.0, mats.bathFloor, ff, false, true);
  box(7.6, 0.1, 4.4, 8.3, FF_FLOOR_Y + 0.015, 56.1, mats.bathFloor, ff, false, true);

  // =========================================================================
  // 11. FIRST FLOOR WALLS (EXACT DXF!)
  // =========================================================================
  // Rear Wall (z = 3.625)
  wallX(3.75, 38.25, 3.625, T_EXT, FF_FLOOR_Y, FF_H, mats.extWall, ff, [
    { a: 6.94, b: 10.98, sill: 3.2, top: 7.4, type: 'window' },
    { a: 25.03, b: 27.77, sill: 3.2, top: 7.4, type: 'window' },
    { a: 31.92, b: 35.96, sill: 3.2, top: 7.4, type: 'window' },
  ]);
  // Left Wall (x = 4.125, z: 4.0..75.73)
  wallZ(4.0, 75.73, 4.125, T_EXT, FF_FLOOR_Y, FF_H, mats.extWall, ff, [
    { a: 14.83, b: 17.33, sill: 3.0, top: 7.4, type: 'window' },
    { a: 26.33, b: 28.83, sill: 3.0, top: 7.4, type: 'window' },
    { a: 43.01, b: 47.05, sill: 2.8, top: 7.4, type: 'window' }, // Office window
    { a: 54.8, b: 57.54, sill: 4.5, top: 7.2, type: 'window' },  // Guest TOI window
  ]);
  // Right Wall (x = 37.875, z: 4.0..53.91)
  wallZ(4.0, 53.91, 37.875, T_EXT, FF_FLOOR_Y, FF_H, mats.extWall, ff, [
    { a: 18.68, b: 23.95, sill: 2.4, top: 7.6, type: 'window' },
    { a: 45.43, b: 52.31, sill: 2.4, top: 7.6, type: 'window' },
  ]);
  // Bedroom South Wall (z = 29.2) with balcony glass doors!
  wallX(4.5, 22.0, 29.2, T_EXT, FF_FLOOR_Y, FF_H, mats.intWall, ff, [
    { a: 7.46, b: 13.5, sill: 0.1, top: 7.8, type: 'window' }, // walkthrough balcony door!
    { a: 18.4, b: 21.7, sill: 0, top: 7.4 },
  ]);
  wallX(22.75, 37.5, 29.2, T_EXT, FF_FLOOR_Y, FF_H, mats.intWall, ff, [
    { a: 26.25, b: 29.5, sill: 0, top: 7.4 },
    { a: 29.5, b: 35.02, sill: 0.1, top: 7.8, type: 'window' }, // walkthrough balcony door!
  ]);
  // Bedroom internal spine & wardrobe/toilet dividers
  wallZ(4.0, 25.0, 22.375, 0.75, FF_FLOOR_Y, FF_H, mats.intWall, ff);
  wallX(17.75, 26.58, 25.16, T_INT, FF_FLOOR_Y, FF_H, mats.intWall, ff, [
    { a: 18.4, b: 21.7, sill: 0, top: 7.4 },
    { a: 22.9, b: 26.25, sill: 0, top: 7.4 },
  ]);
  addHingedDoor(18.42, 25.33, FF_FLOOR_Y, 3.2, 7.3, 0, -Math.PI * 0.45, ff, 'FF Master Bedroom Door');
  addHingedDoor(26.25, 25.33, FF_FLOOR_Y, 3.2, 7.3, Math.PI, Math.PI * 0.45, ff, 'FF Bedroom 2 Door');
  wallX(4.5, 22.0, 14.66, T_INT, FF_FLOOR_Y, FF_H, mats.intWall, ff, [{ a: 6.45, b: 13.5, sill: 0, top: 8.2 }]);
  wallZ(4.0, 11.5, 13.75, 0.5, FF_FLOOR_Y, FF_H, mats.bathWall, ff);
  addHingedDoor(13.75, 11.5, FF_FLOOR_Y, 2.75, 7.2, Math.PI * 0.5, Math.PI * 0.45, ff, 'FF Master Bath Door');
  wallX(22.75, 37.5, 14.16, T_INT, FF_FLOOR_Y, FF_H, mats.intWall, ff, [{ a: 24.7, b: 30.1, sill: 0, top: 8.2 }]);
  wallZ(4.0, 11.0, 30.29, T_INT, FF_FLOOR_Y, FF_H, mats.bathWall, ff);
  addHingedDoor(30.29, 11.0, FF_FLOOR_Y, 2.75, 7.2, Math.PI * 0.5, Math.PI * 0.45, ff, 'FF Bath 2 Door');

  // FF Living → Terrace / Party wall (z = 53.53)
  wallX(4.5, 37.5, 53.53, T_EXT, FF_FLOOR_Y, FF_H, mats.extWall, ff, [
    { a: 15.0, b: 20.5, sill: 0, top: 7.6 },                     // open to party area
    { a: 22.75, b: 35.75, sill: 0.1, top: 8.2, type: 'window' }, // huge glass slider to open terrace!
  ]);
  // Glass partition inside FF Work Station (x = 10.46, z: 43.9..53.1)
  box(0.08, 8.2, 8.8, 10.46, FF_FLOOR_Y, 48.3, mats.blueGlass, ff, false, false);
  // FF Guest Toilet (x: 4.5..12.16, z: 53.91..58.25)
  wallX(4.5, 12.33, 58.25, T_INT, FF_FLOOR_Y, FF_H, mats.bathWall, ff);
  wallZ(53.91, 58.25, 12.16, T_INT, FF_FLOOR_Y, FF_H, mats.bathWall, ff, [{ a: 54.4, b: 56.8, sill: 0, top: 7.0 }]);
  addHingedDoor(12.16, 56.4, FF_FLOOR_Y, 2.3, 6.9, Math.PI * 0.5, Math.PI * 0.45, ff, 'FF Guest TOI Door');
  // Party Area front open wall with modern sleek steel columns & open frame!
  box(17.25, 0.85, 0.75, 12.375, FF_FLOOR_Y, 75.35, mats.extWall, ff);
  addGlassRailingX(4.5, 20.8, 75.35, FF_FLOOR_Y + 0.85, 2.6, ff);
  // Modern wood louver fins on the Party Area exterior facade
  for (let i = 0; i < 6; i++) {
    box(0.28, FF_H, 0.7, 5.2 + i * 0.65, FF_FLOOR_Y, 75.35, mats.teak, ff);
  }
  box(0.85, FF_H, 0.85, 20.8, FF_FLOOR_Y, 75.35, mats.extAccent, ff);
  box(0.85, FF_H, 0.85, 20.8, FF_FLOOR_Y, 64.5, mats.extAccent, ff);
  // Covered party area timber pergola beams overhead
  for (let z = 55.5; z <= 74.5; z += 2.2) {
    box(16.6, 0.45, 0.35, 12.4, FF_FLOOR_Y + FF_H - 0.1, z, mats.teak, ff);
  }
  // Warm vertical facade accent wall strip & glowing wall sconces on front facade
  box(0.22, FF_H + GF_H, 0.22, 38.3, GF_FLOOR_Y, 69.8, mats.warmGlow, ff, false);
  for (const sy of [GF_FLOOR_Y + 6.5, FF_FLOOR_Y + 5.5]) {
    const sc = box(0.35, 1.1, 0.22, 38.38, sy, 58.0, mats.warmGlow, ff, false);
    exteriorLights.push(sc);
  }

  // =========================================================================
  // 12. MODERN ROOF SLAB, SKYLIGHTS, PARAPET, SOLAR PANELS & WATER TANK
  // =========================================================================
  const roof = roots.roof;
  // Main roof over bedrooms + FF living + covered party (with skylight openings over decks & pooja!)
  box(36.0, 0.65, 27.6, 21.0, ROOF_Y - 0.65, 16.2, mats.extWall, roof, true, true);
  // Roof over central hall + FF living (south of deck wells)
  box(36.0, 0.65, 19.6, 21.0, ROOF_Y - 0.65, 44.6, mats.extWall, roof, true, true);
  // Cantilevered modern roof over Covered Party Area
  box(19.0, 0.65, 23.0, 12.3, ROOF_Y - 0.65, 65.0, mats.extAccent, roof, true, true);
  // Glass Skylights directly over Left Deck, Right Deck, and Double-Height Pooja!
  box(13.5, 0.12, 5.2, 11.25, ROOF_Y - 0.25, 32.08, mats.skylightGlass, roof, false, false);
  box(10.75, 0.12, 5.2, 32.125, ROOF_Y - 0.25, 32.08, mats.skylightGlass, roof, false, false);
  // Sleek dark skylight frame beams
  for (let x = 5.5; x <= 17.5; x += 3.0) {
    box(0.18, 0.26, 5.4, x, ROOF_Y - 0.28, 32.08, mats.darkMetal, roof, false);
  }
  for (let x = 27.5; x <= 37.5; x += 3.0) {
    box(0.18, 0.26, 5.4, x, ROOF_Y - 0.28, 32.08, mats.darkMetal, roof, false);
  }
  // Roof parapet trim wall
  box(36.4, 2.2, 0.55, 21.0, ROOF_Y, 2.5, mats.extWall, roof);
  box(0.55, 2.2, 52.0, 3.2, ROOF_Y, 28.5, mats.extWall, roof);
  box(0.55, 2.2, 52.0, 38.8, ROOF_Y, 28.5, mats.extWall, roof);
  // Solar panel array on rear roof (modern eco home!)
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(fl(4.6), fl(0.12), fl(3.2)), mats.solar);
      sp.position.set(fx(9.0 + c * 5.4), fy(ROOF_Y + 0.9), fz(10.0 + r * 4.5));
      sp.rotation.x = 0.2;
      sp.castShadow = true;
      roof.add(sp);
    }
  }
  // Overhead Water Tank tower (rear NE corner)
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(fl(2.3), fl(2.3), fl(4.4), 18), mats.extAccent);
  tank.position.set(fx(34.0), fy(ROOF_Y + 2.5), fz(8.0));
  tank.castShadow = true;
  roof.add(tank);

  // Subtle exterior soffit LED strips under FF cantilevered slab
  for (const lx of [10, 18, 28, 35]) {
    const sl = box(0.6, 0.1, 0.6, lx, FF_FLOOR_Y - 0.62, 74.0, mats.warmGlow, ff, false);
    exteriorLights.push(sl);
  }

  return {
    roots,
    doors,
    slidingDoor,
    waterMeshes,
    fountainDrops,
    exteriorLights,
  };
}
