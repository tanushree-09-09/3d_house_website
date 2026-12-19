import * as THREE from 'three';
import {
  FT, GF_FLOOR_Y, GF_H, FF_FLOOR_Y, FF_H,
  fx, fz, fy, fl
} from './materials.js';

export function buildInteriors(mats, roots) {
  const fans = [];
  const interiorLights = [];   // THREE.PointLight[]
  const glowMeshes = [];       // bulb/LED meshes toggled with lights
  const switchboards = [];     // clickable switchboards
  const diyaFlames = [];       // flickering pooja flames

  const box = (wFt, hFt, dFt, xFt, yBotFt, zFt, mat, parent, cast = true, recv = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(fl(wFt), fl(hFt), fl(dFt)), mat);
    m.position.set(fx(xFt), fy(yBotFt + hFt * 0.5), fz(zFt));
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  };

  // Clickable wall switchboard
  const addSwitchboard = (xFt, yFt, zFt, rotY, parent) => {
    const sb = new THREE.Mesh(new THREE.BoxGeometry(fl(0.75), fl(0.45), fl(0.08)), mats.switchboard);
    sb.position.set(fx(xFt), fy(yFt), fz(zFt));
    sb.rotation.y = rotY;
    sb.userData.isSwitchboard = true;
    parent.add(sb);
    switchboards.push(sb);
  };

  // Spinning Modern Ceiling Fan
  const addCeilingFan = (xFt, ceilYFt, zFt, parent, bladeSpanFt = 4.2) => {
    const g = new THREE.Group();
    g.position.set(fx(xFt), fy(ceilYFt), fz(zFt));
    // Downrod
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.05), fl(0.05), fl(1.1), 8), mats.darkMetal);
    rod.position.y = -fl(0.55);
    g.add(rod);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.28), fl(0.18), fl(0.2), 12), mats.darkMetal);
    canopy.position.y = -fl(0.1);
    g.add(canopy);
    // Spinning hub + 3 sleek walnut blades
    const spinner = new THREE.Group();
    spinner.position.y = -fl(1.15);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.36), fl(0.32), fl(0.24), 16), mats.darkMetal);
    spinner.add(hub);
    const led = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.26), fl(0.22), fl(0.08), 16), mats.warmGlow);
    led.position.y = -fl(0.13);
    spinner.add(led);
    glowMeshes.push(led);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(fl(bladeSpanFt * 0.5), fl(0.05), fl(0.46)), mats.teak);
      b.position.set(Math.cos(a) * fl(bladeSpanFt * 0.28), 0, Math.sin(a) * fl(bladeSpanFt * 0.28));
      b.rotation.y = -a;
      b.rotation.x = 0.08;
      spinner.add(b);
    }
    g.add(spinner);
    parent.add(g);
    fans.push(spinner);
  };

  // Warm Interior Light Fixture (ZERO per-room GPU PointLight cost — uses emissive halo + shared dynamic lights!)
  const addWarmLight = (xFt, yFt, zFt, parent, intensity = 1.6, distFt = 22, pendant = false) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(fl(pendant ? 0.34 : 0.26), 10, 8), mats.warmGlow);
    bulb.position.set(fx(xFt), fy(yFt), fz(zFt));
    parent.add(bulb);
    glowMeshes.push(bulb);
    // Soft warm ambient halo disc underneath ceiling fixture (looks cozy in Day & Night!)
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(fl(pendant ? 1.8 : 1.35), 14),
      new THREE.MeshBasicMaterial({
        color: 0xffd188, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(fx(xFt), fy(yFt - 0.1), fz(zFt));
    parent.add(halo);
    glowMeshes.push(halo);
    if (pendant) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.025), fl(0.025), fl(1.6), 6), mats.brass);
      cord.position.set(fx(xFt), fy(yFt + 0.9), fz(zFt));
      parent.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(fl(0.75), fl(0.55), 12, 1, true), mats.brass);
      shade.position.set(fx(xFt), fy(yFt + 0.18), fz(zFt));
      shade.material.side = THREE.DoubleSide;
      parent.add(shade);
    }
    // Only keep 3 lightweight structural anchor PointLights total (rest handled by camera-following warm light!)
    if (interiorLights.length < 3 && (intensity >= 1.75 || distFt >= 25)) {
      const pl = new THREE.PointLight(0xffcb80, intensity * 6, fl(34), 1.4);
      pl.position.set(fx(xFt), fy(yFt - 0.4), fz(zFt));
      parent.add(pl);
      interiorLights.push(pl);
      return pl;
    }
    return null;
  };

  // Reusable Sofa (seats = 2 or 3)
  const addSofa = (xFt, yBotFt, zFt, rotY, seats, fabMat, parent) => {
    const g = new THREE.Group();
    g.position.set(fx(xFt), fy(yBotFt), fz(zFt));
    g.rotation.y = rotY;
    const w = seats === 3 ? 6.8 : 4.8;
    const d = 2.6;
    // Wooden plinth base + legs
    const base = new THREE.Mesh(new THREE.BoxGeometry(fl(w), fl(0.45), fl(d)), mats.walnut);
    base.position.y = fl(0.45); base.castShadow = true; g.add(base);
    // Backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(fl(w), fl(1.55), fl(0.55)), fabMat);
    back.position.set(0, fl(1.45), -fl(d * 0.5 - 0.28)); back.castShadow = true; g.add(back);
    // Arms
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(fl(0.5), fl(1.25), fl(d)), fabMat);
      arm.position.set(fl(side * (w * 0.5 - 0.25)), fl(1.25), 0); arm.castShadow = true; g.add(arm);
    }
    // Seat & back cushions
    const cw = (w - 1.15) / seats;
    for (let i = 0; i < seats; i++) {
      const cx = -w * 0.5 + 0.58 + cw * (i + 0.5);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(fl(cw - 0.08), fl(0.55), fl(d - 0.6)), fabMat);
      seat.position.set(fl(cx), fl(0.95), fl(0.22)); seat.castShadow = true; g.add(seat);
      const pMat = i % 2 === 0 ? mats.fabricRust : mats.fabricYellow;
      if (i === 0 || i === seats - 1) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(fl(0.95), fl(0.95), fl(0.28)), pMat);
        pil.position.set(fl(cx + (i === 0 ? -0.35 : 0.35)), fl(1.62), -fl(0.55));
        pil.rotation.z = i === 0 ? 0.14 : -0.14;
        pil.rotation.x = -0.2;
        g.add(pil);
      }
    }
    parent.add(g);
  };

  // Reusable Modern King Bed + Nightstands + Lamps
  const addBed = (xFt, yBotFt, zFt, rotY, parent, blanketMat = mats.fabricSage) => {
    const g = new THREE.Group();
    g.position.set(fx(xFt), fy(yBotFt), fz(zFt));
    g.rotation.y = rotY;
    // Frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(fl(6.5), fl(0.95), fl(6.8)), mats.walnut);
    frame.position.y = fl(0.65); frame.castShadow = true; frame.receiveShadow = true; g.add(frame);
    // Upholstered tall headboard
    const hb = new THREE.Mesh(new THREE.BoxGeometry(fl(7.2), fl(3.4), fl(0.45)), mats.fabricTaupe);
    hb.position.set(0, fl(2.0), -fl(3.35)); hb.castShadow = true; g.add(hb);
    // Mattress + crisp white sheet
    const matt = new THREE.Mesh(new THREE.BoxGeometry(fl(6.0), fl(0.72), fl(6.3)), mats.fabricCream);
    matt.position.set(0, fl(1.42), 0); matt.castShadow = true; g.add(matt);
    // Layered throw blanket
    const blk = new THREE.Mesh(new THREE.BoxGeometry(fl(6.1), fl(0.28), fl(3.6)), blanketMat);
    blk.position.set(0, fl(1.72), fl(1.4)); blk.castShadow = true; g.add(blk);
    // 4 fluffy pillows
    for (const px of [-1.45, 1.45]) {
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(fl(2.1), fl(0.42), fl(1.2)), mats.ceramicWhite);
      p1.position.set(fl(px), fl(1.92), -fl(2.15)); p1.rotation.x = 0.22; g.add(p1);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(fl(1.2), fl(0.42), fl(0.75)), blanketMat);
      p2.position.set(fl(px), fl(1.92), -fl(1.45)); p2.rotation.x = 0.3; g.add(p2);
    }
    // Dual nightstands + warm bedside lamps
    for (const nx of [-4.15, 4.15]) {
      const ns = new THREE.Mesh(new THREE.BoxGeometry(fl(1.6), fl(1.55), fl(1.5)), mats.teak);
      ns.position.set(fl(nx), fl(0.78), -fl(2.65)); ns.castShadow = true; g.add(ns);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.18), fl(0.24), fl(0.55), 10), mats.brass);
      base.position.set(fl(nx), fl(1.85), -fl(2.65)); g.add(base);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.32), fl(0.42), fl(0.52), 12), mats.warmGlow);
      shade.position.set(fl(nx), fl(2.35), -fl(2.65)); g.add(shade);
      glowMeshes.push(shade);
    }
    parent.add(g);
  };

  // Reusable Study Table + Chair + Laptop/Monitor + Lamp
  const addStudyDesk = (xFt, yBotFt, zFt, rotY, parent, dualMonitor = false) => {
    const g = new THREE.Group();
    g.position.set(fx(xFt), fy(yBotFt), fz(zFt));
    g.rotation.y = rotY;
    const w = dualMonitor ? 5.2 : 3.8;
    const top = new THREE.Mesh(new THREE.BoxGeometry(fl(w), fl(0.16), fl(1.9)), mats.lightWood);
    top.position.y = fl(2.45); top.castShadow = true; g.add(top);
    for (const lx of [-w * 0.45, w * 0.45]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(fl(0.15), fl(2.45), fl(1.6)), mats.darkMetal);
      leg.position.set(fl(lx), fl(1.22), 0); leg.castShadow = true; g.add(leg);
    }
    // Screen / Laptop
    if (dualMonitor) {
      for (const mx of [-1.1, 1.1]) {
        const mon = new THREE.Mesh(new THREE.BoxGeometry(fl(1.75), fl(1.05), fl(0.08)), mats.darkMetal);
        mon.position.set(fl(mx), fl(3.35), -fl(0.48)); g.add(mon);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(fl(1.6), fl(0.92)), mats.screen);
        scr.position.set(fl(mx), fl(3.35), -fl(0.43)); g.add(scr);
      }
    } else {
      const lap = new THREE.Mesh(new THREE.BoxGeometry(fl(1.15), fl(0.06), fl(0.75)), mats.steel);
      lap.position.set(0, fl(2.56), -fl(0.15)); g.add(lap);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(fl(1.15), fl(0.72), fl(0.05)), mats.screen);
      scr.position.set(0, fl(2.92), -fl(0.48)); scr.rotation.x = -0.18; g.add(scr);
    }
    // Ergonomic Chair
    const ch = new THREE.Group();
    ch.position.set(0, 0, fl(1.55));
    const seat = new THREE.Mesh(new THREE.BoxGeometry(fl(1.5), fl(0.22), fl(1.4)), mats.fabricNavy);
    seat.position.y = fl(1.55); ch.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(fl(1.45), fl(1.65), fl(0.22)), mats.fabricNavy);
    back.position.set(0, fl(2.4), fl(0.62)); ch.add(back);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.09), fl(0.09), fl(1.45), 8), mats.chrome);
    stem.position.y = fl(0.78); ch.add(stem);
    const star = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.72), fl(0.72), fl(0.12), 5), mats.darkMetal);
    star.position.y = fl(0.12); ch.add(star);
    g.add(ch);
    parent.add(g);
  };

  // Reusable Walk-in Wardrobe Bank (packed with hanging colorful clothes & folded stacks!)
  const addWardrobe = (xFt, yBotFt, zFt, rotY, lenFt, parent) => {
    const g = new THREE.Group();
    g.position.set(fx(xFt), fy(yBotFt), fz(zFt));
    g.rotation.y = rotY;
    const h = 8.2, d = 1.9;
    // Frame carcass
    const back = new THREE.Mesh(new THREE.BoxGeometry(fl(lenFt), fl(h), fl(0.12)), mats.walnut);
    back.position.set(0, fl(h / 2), -fl(d / 2)); g.add(back);
    const top = new THREE.Mesh(new THREE.BoxGeometry(fl(lenFt), fl(0.14), fl(d)), mats.walnut);
    top.position.set(0, fl(h), 0); g.add(top);
    // Shelves + Hanging rod
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.04), fl(0.04), fl(lenFt - 0.3), 8), mats.chrome);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, fl(6.1), 0); g.add(rod);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(fl(lenFt - 0.2), fl(0.1), fl(d - 0.2)), mats.lightWood);
    sh.position.set(0, fl(6.5), 0); g.add(sh);
    // Hanging colorful clothes!
    const clothCols = [0x3d5a80, 0xe07a5f, 0x81b29a, 0xf2cc8f, 0x6d597a, 0x457b9d, 0xd4a373, 0xbc6c25];
    const count = Math.floor(lenFt * 2.2);
    for (let i = 0; i < count; i++) {
      const m = new THREE.MeshStandardMaterial({ color: clothCols[i % clothCols.length], roughness: 0.9 });
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(fl(0.24), fl(2.2 + (i % 3) * 0.45), fl(1.35)), m);
      shirt.position.set(fl(-lenFt * 0.44 + (i / count) * lenFt * 0.88), fl(4.7), 0);
      g.add(shirt);
    }
    // Lower drawers
    const draw = new THREE.Mesh(new THREE.BoxGeometry(fl(lenFt - 0.2), fl(2.0), fl(d - 0.12)), mats.cabinetGloss);
    draw.position.set(0, fl(1.0), 0); g.add(draw);
    parent.add(g);
  };

  // COMPLETE ULTRA-DETAILED BATHROOM (Bucket, Mug, Shower, Tub, EWC, Vanity, Mirror, Geyser, Exhaust, Drain!)
  const addFullBathroom = (cfg, parent) => {
    const { x1, x2, z1, z2, yBot, hasTub, wcx, wcz, wcRot, sinkx, sinkz, sinkRot, shx, shz, drainx, drainz, label } = cfg;
    const w = x2 - x1, d = z2 - z1;

    // EWC Toilet + Cistern + Flush Button + Health Faucet + TP Roll
    const wc = new THREE.Group();
    wc.position.set(fx(wcx), fy(yBot), fz(wcz));
    wc.rotation.y = wcRot;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.62), fl(0.45), fl(1.38), 16), mats.ceramicWhite);
    bowl.scale.set(0.85, 1, 1.15); bowl.position.set(0, fl(0.69), fl(0.3)); bowl.castShadow = true; wc.add(bowl);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.65), fl(0.65), fl(0.1), 16), mats.ceramicWhite);
    seat.scale.set(0.85, 1, 1.18); seat.position.set(0, fl(1.42), fl(0.3)); wc.add(seat);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(fl(1.35), fl(1.5), fl(0.65)), mats.ceramicWhite);
    tank.position.set(0, fl(1.95), -fl(0.48)); tank.castShadow = true; wc.add(tank);
    const flush = new THREE.Mesh(new THREE.BoxGeometry(fl(0.36), fl(0.06), fl(0.22)), mats.chrome);
    flush.position.set(0, fl(2.72), -fl(0.48)); wc.add(flush);
    // Health faucet jet spray + hose on wall
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.06), fl(0.08), fl(0.45), 8), mats.chrome);
    jet.position.set(fl(0.95), fl(1.65), -fl(0.2)); jet.rotation.z = 0.25; wc.add(jet);
    // Toilet paper roll holder
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.2), fl(0.2), fl(0.38), 12), mats.ceramicWhite);
    tp.rotation.z = Math.PI / 2; tp.position.set(-fl(0.95), fl(2.0), fl(0.15)); wc.add(tp);
    parent.add(wc);

    // Vanity Countertop + Basin + Faucet + Backlit LED Mirror + Soap + Towel
    const vn = new THREE.Group();
    vn.position.set(fx(sinkx), fy(yBot), fz(sinkz));
    vn.rotation.y = sinkRot;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(fl(2.6), fl(2.4), fl(1.55)), mats.teak);
    cab.position.set(0, fl(1.35), 0); cab.castShadow = true; vn.add(cab);
    const top = new THREE.Mesh(new THREE.BoxGeometry(fl(2.75), fl(0.16), fl(1.68)), mats.quartz);
    top.position.set(0, fl(2.62), 0); vn.add(top);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.62), fl(0.44), fl(0.42), 18), mats.ceramicWhite);
    basin.position.set(0, fl(2.86), fl(0.05)); vn.add(basin);
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.05), fl(0.06), fl(0.75), 8), mats.chrome);
    tap.position.set(0, fl(3.05), -fl(0.46)); vn.add(tap);
    // Soap dispenser & toothbrush cup
    const soap = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.1), fl(0.12), fl(0.38), 10), mats.plasticBlue);
    soap.position.set(fl(0.85), fl(2.88), -fl(0.32)); vn.add(soap);
    // Backlit LED Mirror!
    const mirGlow = new THREE.Mesh(new THREE.BoxGeometry(fl(2.4), fl(2.7), fl(0.06)), mats.coolGlow);
    mirGlow.position.set(0, fl(4.7), -fl(0.78)); vn.add(mirGlow);
    glowMeshes.push(mirGlow);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(fl(2.15), fl(2.45), fl(0.09)), mats.mirror);
    mir.position.set(0, fl(4.7), -fl(0.74)); vn.add(mir);
    // Hand towel
    const tw = new THREE.Mesh(new THREE.BoxGeometry(fl(0.65), fl(1.05), fl(0.14)), mats.fabricCream);
    tw.position.set(-fl(1.55), fl(3.15), -fl(0.55)); vn.add(tw);
    parent.add(vn);

    // Walk-in Glass Shower Enclosure + Rain Showerhead + Bottles Niche
    if (shx !== undefined) {
      // Rain shower column & overhead square head
      const col = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.05), fl(0.05), fl(4.2), 8), mats.chrome);
      col.position.set(fx(shx), fy(yBot + 5.2), fz(shz)); parent.add(col);
      const head = new THREE.Mesh(new THREE.BoxGeometry(fl(0.85), fl(0.08), fl(0.85)), mats.chrome);
      head.position.set(fx(shx - 0.5), fy(yBot + 7.25), fz(shz)); parent.add(head);
      // Diverter mixer knob
      const mix = new THREE.Mesh(new THREE.BoxGeometry(fl(0.3), fl(0.45), fl(0.2)), mats.chrome);
      mix.position.set(fx(shx), fy(yBot + 3.5), fz(shz)); parent.add(mix);
      // Glass screen partition
      const gScreen = box(4.2, 7.0, 0.08, x2 - 2.3, yBot, z1 + 3.5, mats.clearGlass, parent, false, false);
      gScreen.castShadow = false;
      // Floor drain trap (exact DXF position!)
      if (drainx !== undefined) {
        const dr = new THREE.Mesh(new THREE.BoxGeometry(fl(0.45), fl(0.04), fl(0.45)), mats.steel);
        dr.position.set(fx(drainx), fy(yBot + 0.13), fz(drainz)); parent.add(dr);
      }
      // Shampoo / Body Wash bottles on corner shelf
      box(1.1, 0.08, 0.5, shx - 0.4, yBot + 4.0, z1 + 0.45, mats.quartz, parent, false);
      for (const [bx, colMat] of [[shx - 0.65, mats.plasticPink], [shx - 0.25, mats.plasticBlue]]) {
        const bt = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.11), fl(0.12), fl(0.55), 8), colMat);
        bt.position.set(fx(bx), fy(yBot + 4.35), fz(z1 + 0.45)); parent.add(bt);
      }

      // 🪣 BUCKET & MUG (User specifically requested every bathroom detail!)
      const bkX = x2 - 1.4, bkZ = z1 + 1.85;
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.52), fl(0.38), fl(1.1), 16, 1, false), mats.plasticBlue);
      bucket.position.set(fx(bkX), fy(yBot + 0.65), fz(bkZ)); bucket.castShadow = true; parent.add(bucket);
      const bWater = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.46), fl(0.46), fl(0.05), 14), mats.water);
      bWater.position.set(fx(bkX), fy(yBot + 1.0), fz(bkZ)); parent.add(bWater);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.22), fl(0.18), fl(0.46), 12), mats.plasticPink);
      mug.position.set(fx(bkX - 0.68), fy(yBot + 0.34), fz(bkZ + 0.35)); mug.castShadow = true; parent.add(mug);
      // Mug handle
      const mh = new THREE.Mesh(new THREE.TorusGeometry(fl(0.12), fl(0.03), 6, 12, Math.PI), mats.plasticPink);
      mh.position.set(fx(bkX - 0.88), fy(yBot + 0.34), fz(bkZ + 0.35)); mh.rotation.z = Math.PI / 2; parent.add(mh);

      // Wall-mounted Electric Geyser (Water Heater)
      const gey = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.58), fl(0.58), fl(1.8), 16), mats.ceramicWhite);
      gey.position.set(fx(x1 + 1.15), fy(yBot + 7.2), fz(z1 + 0.9)); gey.castShadow = true; parent.add(gey);
    }

    // Bathtub (in Master Bathrooms!)
    if (hasTub) {
      const tubX = x1 + 2.4, tubZ = z1 + 1.65;
      const tub = new THREE.Mesh(new THREE.BoxGeometry(fl(4.4), fl(1.75), fl(2.5)), mats.ceramicWhite);
      tub.position.set(fx(tubX), fy(yBot + 0.95), fz(tubZ)); tub.castShadow = true; parent.add(tub);
      const tubWater = new THREE.Mesh(new THREE.BoxGeometry(fl(3.9), fl(0.1), fl(2.0)), mats.water);
      tubWater.position.set(fx(tubX), fy(yBot + 1.72), fz(tubZ)); parent.add(tubWater);
      const tubFau = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.07), fl(0.08), fl(0.9), 8), mats.chrome);
      tubFau.position.set(fx(tubX - 1.9), fy(yBot + 2.15), fz(tubZ)); parent.add(tubFau);
    }

    // Towel Rack + Hanging Bath Towel
    box(0.08, 0.08, 1.8, x1 + 0.2, yBot + 4.4, z2 - 2.0, mats.chrome, parent, false);
    box(0.16, 2.1, 1.25, x1 + 0.24, yBot + 2.35, z2 - 2.0, mats.fabricSage, parent, false);

    // Exhaust Fan + Warm Ceiling Light + Switchboard
    const ex = new THREE.Mesh(new THREE.BoxGeometry(fl(0.9), fl(0.9), fl(0.16)), mats.ceramicWhite);
    ex.position.set(fx((x1 + x2) / 2), fy(yBot + 8.0), fz(z1 + 0.12)); parent.add(ex);
    addWarmLight((x1 + x2) / 2, yBot + 9.2, (z1 + z2) / 2, parent, 1.0, 14);
    addSwitchboard(x1 + 0.2, yBot + 4.2, z2 - 0.6, Math.PI / 2, parent);
  };

  // =========================================================================
  // GROUND FLOOR INTERIORS
  // =========================================================================
  const gf = roots.gf;

  // --- FOYER (x: 22.75..37.5, z: 63.0..69.0) ---
  // Wooden slat shoe cabinet / console + bench sofa (user requested!)
  box(4.8, 2.4, 1.3, 35.8, GF_FLOOR_Y, 66.0, mats.walnut, gf);
  box(1.5, 1.3, 3.6, 36.2, GF_FLOOR_Y, 63.8, mats.fabricCream, gf); // small foyer seating bench
  addWarmLight(30.2, GF_FLOOR_Y + 9.2, 66.0, gf, 1.2, 16, true);
  addSwitchboard(27.0, GF_FLOOR_Y + 4.4, 68.8, Math.PI, gf);

  // --- LIVING ROOM (x: 22.75..37.5, z: 44.58..62.67) ---
  // Area Rug
  box(10.0, 0.04, 11.5, 31.8, GF_FLOOR_Y + 0.09, 53.0, mats.rug, gf, false, true);
  // EXACT DXF Sofas: 3-seater on east wall (x≈35.8), two 2-seaters north & south!
  addSofa(35.8, GF_FLOOR_Y, 53.0, -Math.PI / 2, 3, mats.fabricCream, gf);
  addSofa(31.2, GF_FLOOR_Y, 47.0, 0, 2, mats.fabricSage, gf);
  addSofa(31.2, GF_FLOOR_Y, 58.6, Math.PI, 2, mats.fabricSage, gf);
  // Marble Coffee Table + Decorative Tray & Vase
  box(2.8, 1.35, 4.4, 31.4, GF_FLOOR_Y, 53.0, mats.quartz, gf);
  box(2.4, 0.16, 4.0, 31.4, GF_FLOOR_Y + 1.35, 53.0, mats.walnut, gf);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.22), fl(0.3), fl(0.85), 12), mats.brass);
  vase.position.set(fx(31.4), fy(GF_FLOOR_Y + 1.9), fz(53.0)); gf.add(vase);
  // Side table + table lamp
  box(1.5, 1.8, 1.5, 35.8, GF_FLOOR_Y, 48.0, mats.teak, gf);
  const tLamp = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.35), fl(0.45), fl(0.7), 12), mats.warmGlow);
  tLamp.position.set(fx(35.8), fy(GF_FLOOR_Y + 2.3), fz(48.0)); gf.add(tLamp); glowMeshes.push(tLamp);

  // HUGE MODERN TV UNIT (fluted wood wall on x = 22.85, facing Living Room +X!)
  box(0.5, 9.2, 10.6, 22.95, GF_FLOOR_Y, 52.5, mats.walnut, gf);
  for (let z = 47.5; z <= 57.5; z += 0.48) {
    box(0.14, 9.0, 0.22, 23.22, GF_FLOOR_Y, z, mats.teak, gf, false);
  }
  // Floating TV console + warm backlight strip + 65" OLED TV
  box(1.3, 1.15, 9.0, 23.6, GF_FLOOR_Y + 0.85, 52.5, mats.quartz, gf);
  const tvGlow = box(0.08, 3.6, 6.2, 23.24, GF_FLOOR_Y + 3.4, 52.5, mats.warmGlow, gf, false);
  glowMeshes.push(tvGlow);
  box(0.18, 3.3, 5.8, 23.35, GF_FLOOR_Y + 3.55, 52.5, mats.tvScreen, gf, false);
  // Soundbar
  box(0.28, 0.22, 3.6, 23.7, GF_FLOOR_Y + 2.02, 52.5, mats.darkMetal, gf, false);
  addCeilingFan(31.2, GF_FLOOR_Y + GF_H, 53.0, gf, 4.6);
  addWarmLight(31.2, GF_FLOOR_Y + GF_H - 1.5, 53.0, gf, 1.8, 26, true);
  addSwitchboard(37.3, GF_FLOOR_Y + 4.4, 62.2, -Math.PI / 2, gf);
  // Modern Framed Art above sofa
  const artL = new THREE.Mesh(new THREE.BoxGeometry(fl(0.1), fl(2.8), fl(4.2)), mats.art1);
  artL.position.set(fx(37.4), fy(GF_FLOOR_Y + 5.8), fz(53.0)); gf.add(artL);

  // --- CROCKERY UNIT (Back-to-back with TV unit, facing Dining Room -X!) ---
  box(1.25, 8.2, 9.8, 21.35, GF_FLOOR_Y, 52.5, mats.walnut, gf);
  for (const sy of [2.2, 3.9, 5.6, 7.2]) {
    box(1.15, 0.1, 9.4, 21.3, GF_FLOOR_Y + sy, 52.5, mats.lightWood, gf, false);
    // Ceramic plates, bowls, cups, glasses inside!
    for (let pz = 48.6; pz <= 56.4; pz += 1.3) {
      const dish = new THREE.Mesh(
        new THREE.CylinderGeometry(fl(0.28), fl(0.18), fl(0.42), 10),
        (Math.round(pz) % 2 === 0) ? mats.ceramicWhite : mats.brass
      );
      dish.position.set(fx(21.15), fy(GF_FLOOR_Y + sy + 0.3), fz(pz));
      gf.add(dish);
    }
  }
  // Glass cabinet doors
  box(0.06, 5.8, 9.4, 20.68, GF_FLOOR_Y + 2.0, 52.5, mats.clearGlass, gf, false, false);

  // --- DINING ROOM (8-Seater Table + Handwash Vanity!) ---
  // Exact 8-seater table centered around (14.8, 52.5)
  box(4.2, 0.22, 9.2, 15.1, GF_FLOOR_Y + 2.45, 52.5, mats.quartz, gf);
  box(2.2, 2.45, 6.2, 15.1, GF_FLOOR_Y, 52.5, mats.walnut, gf);
  // Fruit bowl centerpiece
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.62), fl(0.35), fl(0.35), 14), mats.brass);
  bowl.position.set(fx(15.1), fy(GF_FLOOR_Y + 2.82), fz(52.5)); gf.add(bowl);
  // 8 Upholstered Dining Chairs (3 left, 3 right, 1 head, 1 foot)
  const addChair = (cx, cz, rot) => {
    const ch = new THREE.Group();
    ch.position.set(fx(cx), fy(GF_FLOOR_Y), fz(cz)); ch.rotation.y = rot;
    const st = new THREE.Mesh(new THREE.BoxGeometry(fl(1.45), fl(0.2), fl(1.45)), mats.fabricTaupe);
    st.position.y = fl(1.55); ch.add(st);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(fl(1.45), fl(1.5), fl(0.2)), mats.fabricTaupe);
    bk.position.set(0, fl(2.35), -fl(0.65)); ch.add(bk);
    for (const lx of [-0.58, 0.58]) {
      for (const lz of [-0.58, 0.58]) {
        const lg = new THREE.Mesh(new THREE.BoxGeometry(fl(0.1), fl(1.55), fl(0.1)), mats.walnut);
        lg.position.set(fl(lx), fl(0.77), fl(lz)); ch.add(lg);
      }
    }
    gf.add(ch);
  };
  for (const cz of [49.4, 52.5, 55.6]) {
    addChair(12.2, cz, Math.PI / 2);
    addChair(18.0, cz, -Math.PI / 2);
  }
  addChair(15.1, 47.0, 0);
  addChair(15.1, 58.0, Math.PI);
  addWarmLight(15.1, GF_FLOOR_Y + GF_H - 2.6, 52.5, gf, 1.5, 20, true);
  // Dining Handwash Vanity Counter (exact DXF at z≈43.3, x≈13.55!)
  box(4.8, 2.55, 1.8, 13.5, GF_FLOOR_Y, 43.9, mats.quartz, gf);
  const dBasin = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.68), fl(0.5), fl(0.45), 16), mats.ceramicWhite);
  dBasin.position.set(fx(13.55), fy(GF_FLOOR_Y + 2.75), fz(43.9)); gf.add(dBasin);
  const dMir = new THREE.Mesh(new THREE.BoxGeometry(fl(2.6), fl(2.6), fl(0.08)), mats.mirror);
  dMir.position.set(fx(13.55), fy(GF_FLOOR_Y + 4.9), fz(43.08)); gf.add(dMir);

  // --- U-SHAPED KITCHEN + CENTRAL ISLAND BENCH (Exact DXF!) ---
  // South counter (z: 67.2..69.0, x: 4.5..20.5)
  box(16.0, 2.8, 2.2, 12.5, GF_FLOOR_Y, 67.9, mats.cabinetOlive, gf);
  box(16.1, 0.16, 2.35, 12.5, GF_FLOOR_Y + 2.8, 67.9, mats.granite, gf);
  // West counter (x: 4.5..6.7, z: 58.2..69.0)
  box(2.2, 2.8, 10.6, 5.6, GF_FLOOR_Y, 63.6, mats.cabinetOlive, gf);
  box(2.35, 0.16, 10.7, 5.6, GF_FLOOR_Y + 2.8, 63.6, mats.granite, gf);
  // East stub counter (x: 18.8..21.0, z: 62.8..69.0)
  box(2.2, 2.8, 6.2, 19.9, GF_FLOOR_Y, 65.9, mats.cabinetOlive, gf);
  box(2.35, 0.16, 6.3, 19.9, GF_FLOOR_Y + 2.8, 65.9, mats.granite, gf);
  // Subway tile backsplash + Overhead cabinets
  box(0.12, 2.2, 10.2, 4.58, GF_FLOOR_Y + 2.95, 63.4, mats.backsplash, gf, false);
  box(1.25, 2.6, 9.2, 5.15, GF_FLOOR_Y + 5.2, 63.0, mats.cabinetGloss, gf);
  // Under-cabinet warm LED strip!
  const ucLed = box(0.1, 0.08, 9.0, 5.2, GF_FLOOR_Y + 5.12, 63.0, mats.warmGlow, gf, false);
  glowMeshes.push(ucLed);
  // 4-Burner Gas Hob + Chimney Hood (exact DXF x≈12.74, z≈67.97)
  box(2.6, 0.12, 1.8, 12.74, GF_FLOOR_Y + 2.98, 67.97, mats.darkMetal, gf);
  for (const [bx, bz] of [[12.1, 67.55], [13.35, 67.55], [12.1, 68.35], [13.35, 68.35]]) {
    const gr = new THREE.Mesh(new THREE.TorusGeometry(fl(0.32), fl(0.045), 6, 16), mats.brass);
    gr.rotation.x = Math.PI / 2;
    gr.position.set(fx(bx), fy(GF_FLOOR_Y + 3.12), fz(bz)); gf.add(gr);
  }
  // Double-bowl Stainless Sink + Gooseneck Faucet (exact DXF x≈5.6, z≈60.0)
  box(1.45, 0.12, 2.2, 5.6, GF_FLOOR_Y + 2.94, 60.0, mats.steel, gf);
  const fGoose = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.05), fl(0.05), fl(1.1), 8), mats.chrome);
  fGoose.position.set(fx(4.85), fy(GF_FLOOR_Y + 3.45), fz(60.0)); gf.add(fGoose);
  // Double-door Stainless Refrigerator
  box(2.6, 6.2, 2.4, 20.4, GF_FLOOR_Y, 63.8, mats.steel, gf);
  // Central Island / Middle Bench (exact DXF x≈12.6, z≈63.2)
  box(5.6, 2.85, 2.8, 12.8, GF_FLOOR_Y, 63.0, mats.cabinetGloss, gf);
  box(6.0, 0.18, 3.2, 12.8, GF_FLOOR_Y + 2.85, 63.0, mats.quartz, gf);
  // 2 Bar stools tucked along island
  for (const sx of [11.2, 14.3]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.55), fl(0.55), fl(0.18), 14), mats.teak);
    st.position.set(fx(sx), fy(GF_FLOOR_Y + 2.15), fz(61.1)); gf.add(st);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.08), fl(0.08), fl(2.1), 8), mats.darkMetal);
    pole.position.set(fx(sx), fy(GF_FLOOR_Y + 1.05), fz(61.1)); gf.add(pole);
  }
  addWarmLight(12.8, GF_FLOOR_Y + GF_H - 1.8, 63.0, gf, 1.5, 20, true);
  addCeilingFan(12.8, GF_FLOOR_Y + GF_H, 60.5, gf, 4.0);
  addSwitchboard(18.5, GF_FLOOR_Y + 4.4, 62.6, 0, gf);

  // --- STORE ROOM (x: 4.5..9.5, z: 51.0..57.6) ---
  for (const shY of [1.5, 3.1, 4.7, 6.3]) {
    box(1.5, 0.1, 5.8, 5.3, GF_FLOOR_Y + shY, 54.3, mats.lightWood, gf);
    for (let jz = 51.9; jz <= 56.6; jz += 1.1) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.24), fl(0.24), fl(0.65), 10),
        (Math.round(jz + shY) % 2 === 0) ? mats.terracotta : mats.ceramicWhite);
      jar.position.set(fx(5.3), fy(GF_FLOOR_Y + shY + 0.4), fz(jz)); gf.add(jar);
    }
  }
  addWarmLight(7.2, GF_FLOOR_Y + 8.5, 54.3, gf, 0.9, 12);

  // --- UTILITY ROOM (x: 4.5..9.5, z: 43.2..50.6) ---
  // Front-load washing machine
  box(2.1, 2.8, 2.1, 8.2, GF_FLOOR_Y, 44.3, mats.ceramicWhite, gf);
  const wDrum = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.65), fl(0.65), fl(0.12), 18), mats.darkMetal);
  wDrum.rotation.x = Math.PI / 2;
  wDrum.position.set(fx(8.2), fy(GF_FLOOR_Y + 1.45), fz(45.4)); gf.add(wDrum);
  // Utility sink platform
  box(2.5, 2.6, 2.1, 5.9, GF_FLOOR_Y, 44.3, mats.quartz, gf);
  box(1.7, 0.14, 1.4, 5.9, GF_FLOOR_Y + 2.55, 44.3, mats.steel, gf);
  addWarmLight(7.0, GF_FLOOR_Y + 8.5, 46.8, gf, 0.9, 12);

  // --- DOUBLE-HEIGHT POOJA ROOM (x: 31.4..37.5, z: 38.2..44.3) ---
  const poojaY = GF_FLOOR_Y + 1.44;
  // Glowing Sacred Mandir backdrop + Brass idol silhouette + Arch
  box(0.28, 7.6, 4.8, 37.2, poojaY + 0.5, 41.25, mats.poojaBackdrop, gf, false);
  box(1.6, 1.6, 4.6, 36.4, poojaY, 41.25, mats.quartz, gf); // altar plinth
  const idol = new THREE.Mesh(new THREE.ConeGeometry(fl(0.55), fl(1.65), 14), mats.brass);
  idol.position.set(fx(36.4), fy(poojaY + 2.42), fz(41.25)); gf.add(idol);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(fl(1.1), fl(0.08), 8, 24), mats.brass);
  halo.rotation.y = Math.PI / 2;
  halo.position.set(fx(36.85), fy(poojaY + 2.7), fz(41.25)); gf.add(halo);
  // Flickering Brass Diyas!
  for (const dz of [39.9, 41.25, 42.6]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.22), fl(0.26), fl(0.18), 10), mats.brass);
    base.position.set(fx(35.8), fy(poojaY + 1.7), fz(dz)); gf.add(base);
    const flm = new THREE.Mesh(new THREE.ConeGeometry(fl(0.09), fl(0.28), 8), mats.warmGlow);
    flm.position.set(fx(35.8), fy(poojaY + 1.95), fz(dz)); gf.add(flm);
    diyaFlames.push(flm);
  }
  // Warm dramatic pendant hanging down the DOUBLE-HEIGHT Pooja void!
  addWarmLight(34.3, FF_FLOOR_Y + 4.5, 41.25, gf, 1.9, 26, true);
  addWarmLight(34.3, poojaY + 6.5, 41.25, gf, 1.5, 18);

  // --- GF MASTER BEDROOM (x: 4.5..22.0, z: 14.83..28.83) ---
  addBed(8.4, GF_FLOOR_Y + 0.1, 21.4, Math.PI / 2, gf, mats.fabricSage);
  box(7.2, 0.04, 6.2, 10.5, GF_FLOOR_Y + 0.12, 21.4, mats.rug, gf, false, true);
  addStudyDesk(16.2, GF_FLOOR_Y + 0.1, 15.85, 0, gf, false); // study table north wall!
  box(0.2, 3.0, 4.8, 21.75, GF_FLOOR_Y + 3.6, 21.4, mats.tvScreen, gf, false); // TV
  addCeilingFan(13.2, GF_FLOOR_Y + GF_H, 21.4, gf, 4.2);
  addWarmLight(13.2, GF_FLOOR_Y + GF_H - 1.2, 21.4, gf, 1.4, 22);
  addSwitchboard(18.0, GF_FLOOR_Y + 4.4, 24.8, Math.PI, gf);
  // GF Master Walk-in Wardrobe (exact dual banks!)
  addWardrobe(5.55, GF_FLOOR_Y + 0.1, 9.2, Math.PI / 2, 9.6, gf);
  addWardrobe(12.6, GF_FLOOR_Y + 0.1, 8.1, -Math.PI / 2, 7.6, gf);
  addWarmLight(9.0, GF_FLOOR_Y + 9.2, 9.2, gf, 0.9, 14);
  // GF Master Bathroom (8'0" x 10'6", exact DXF fixtures + bathtub + bucket/mug!)
  addFullBathroom({
    x1: 14.0, x2: 22.0, z1: 4.0, z2: 14.5, yBot: GF_FLOOR_Y, hasTub: true,
    wcx: 20.6, wcz: 10.4, wcRot: -Math.PI / 2,
    sinkx: 20.8, sinkz: 13.0, sinkRot: -Math.PI / 2,
    shx: 21.4, shz: 6.9, drainx: 20.77, drainz: 5.91,
  }, gf);

  // --- GF BEDROOM 2 (x: 22.75..37.5, z: 14.33..28.83) — TWO STUDY TABLES! ---
  addBed(26.6, GF_FLOOR_Y + 0.1, 20.6, Math.PI / 2, gf, mats.fabricNavy);
  addStudyDesk(36.3, GF_FLOOR_Y + 0.1, 16.9, -Math.PI / 2, gf, false); // Study Table 1 (north-east!)
  addStudyDesk(36.3, GF_FLOOR_Y + 0.1, 26.2, -Math.PI / 2, gf, false); // Study Table 2 (south-east!)
  addCeilingFan(30.4, GF_FLOOR_Y + GF_H, 21.4, gf, 4.2);
  addWarmLight(30.4, GF_FLOOR_Y + GF_H - 1.2, 21.4, gf, 1.4, 22);
  addSwitchboard(27.0, GF_FLOOR_Y + 4.4, 24.8, Math.PI, gf);
  // GF Bed 2 Walk-in Wardrobe
  addWardrobe(23.75, GF_FLOOR_Y + 0.1, 9.0, Math.PI / 2, 9.2, gf);
  addWardrobe(29.3, GF_FLOOR_Y + 0.1, 7.6, -Math.PI / 2, 6.8, gf);
  addWarmLight(26.5, GF_FLOOR_Y + 9.2, 9.0, gf, 0.9, 14);
  // GF Bathroom 2
  addFullBathroom({
    x1: 30.5, x2: 37.5, z1: 4.0, z2: 14.0, yBot: GF_FLOOR_Y, hasTub: false,
    wcx: 36.1, wcz: 9.5, wcRot: -Math.PI / 2,
    sinkx: 36.3, sinkz: 12.6, sinkRot: -Math.PI / 2,
    shx: 36.9, shz: 6.27, drainx: 36.27, drainz: 5.25,
  }, gf);

  // =========================================================================
  // FIRST FLOOR INTERIORS
  // =========================================================================
  const ff = roots.ff;

  // --- FF WORK STATION / OFFICE (x: 4.5..10.4, z: 43.0..53.1) ---
  addStudyDesk(5.65, FF_FLOOR_Y + 0.1, 47.6, Math.PI / 2, ff, true); // dual-monitor pro workstation!
  addStudyDesk(5.65, FF_FLOOR_Y + 0.1, 51.0, Math.PI / 2, ff, false);
  // Floating bookshelf
  box(1.1, 0.14, 6.0, 5.1, FF_FLOOR_Y + 5.8, 48.0, mats.walnut, ff);
  addWarmLight(7.5, FF_FLOOR_Y + 9.2, 48.0, ff, 1.3, 18);

  // --- FF LIVING ROOM (x: 11.0..26.0, z: 44.5..53.1) ---
  addSofa(13.2, FF_FLOOR_Y, 48.2, Math.PI / 2, 3, mats.fabricCream, ff);
  addSofa(18.5, FF_FLOOR_Y, 51.5, Math.PI, 2, mats.fabricTaupe, ff);
  box(2.5, 1.3, 4.0, 17.8, FF_FLOOR_Y, 48.0, mats.quartz, ff);
  addCeilingFan(18.5, FF_FLOOR_Y + FF_H, 48.5, ff, 4.4);
  addWarmLight(18.5, FF_FLOOR_Y + FF_H - 1.3, 48.5, ff, 1.6, 22, true);
  addSwitchboard(21.0, FF_FLOOR_Y + 4.4, 53.0, Math.PI, ff);

  // --- FF COVERED PARTY AREA (x: 4.5..20.6, z: 58.5..74.9) ---
  addSofa(7.2, FF_FLOOR_Y, 66.5, Math.PI / 2, 3, mats.fabricNavy, ff);
  addSofa(12.2, FF_FLOOR_Y, 61.5, 0, 2, mats.fabricRust, ff);
  addSofa(12.2, FF_FLOOR_Y, 71.5, Math.PI, 2, mats.fabricRust, ff);
  box(2.6, 1.3, 4.2, 12.2, FF_FLOOR_Y, 66.5, mats.teak, ff);
  // Sleek Party Bar Counter & stools
  box(1.8, 3.2, 5.2, 19.3, FF_FLOOR_Y, 69.0, mats.walnut, ff);
  box(2.2, 0.16, 5.5, 19.3, FF_FLOOR_Y + 3.2, 69.0, mats.quartz, ff);
  // Warm Edison festoon string lights draped under the pergola!
  for (let z = 58.0; z <= 73.0; z += 3.0) {
    for (let x = 6.5; x <= 18.5; x += 3.0) {
      const ed = new THREE.Mesh(new THREE.SphereGeometry(fl(0.18), 8, 8), mats.warmGlow);
      ed.position.set(fx(x), fy(FF_FLOOR_Y + 9.2), fz(z));
      ff.add(ed); glowMeshes.push(ed);
    }
  }
  addWarmLight(12.2, FF_FLOOR_Y + 8.8, 66.5, ff, 1.6, 26);

  // --- FF GUEST TOI (x: 4.5..12.16, z: 53.91..58.25) ---
  addFullBathroom({
    x1: 4.5, x2: 12.1, z1: 53.9, z2: 58.2, yBot: FF_FLOOR_Y, hasTub: false,
    wcx: 5.8, wcz: 56.0, wcRot: Math.PI / 2,
    sinkx: 10.6, sinkz: 57.1, sinkRot: Math.PI,
  }, ff);

  // --- FF OPEN TERRACE LOUNGE (x: 21.5..37.5, z: 55.0..74.5) ---
  addSofa(28.5, FF_FLOOR_Y, 63.0, Math.PI / 2, 2, mats.fabricCream, ff);
  addSofa(32.5, FF_FLOOR_Y, 66.5, -Math.PI / 2, 2, mats.fabricCream, ff);
  box(2.4, 1.15, 2.4, 30.5, FF_FLOOR_Y, 64.7, mats.teak, ff);
  // Warm terrace bollard lights
  for (const [bx, bz] of [[22.5, 74.0], [36.5, 74.0], [36.5, 56.0]]) {
    box(0.45, 2.2, 0.45, bx, FF_FLOOR_Y, bz, mats.darkMetal, ff);
    const bl = box(0.48, 0.45, 0.48, bx, FF_FLOOR_Y + 2.2, bz, mats.warmGlow, ff, false);
    glowMeshes.push(bl);
  }

  // --- FF MASTER BEDROOM, WARDROBE & BATH ---
  addBed(8.4, FF_FLOOR_Y + 0.1, 21.4, Math.PI / 2, ff, mats.fabricRust);
  box(0.2, 3.0, 4.8, 21.75, FF_FLOOR_Y + 3.6, 21.4, mats.tvScreen, ff, false);
  addCeilingFan(13.2, FF_FLOOR_Y + FF_H, 21.4, ff, 4.2);
  addWarmLight(13.2, FF_FLOOR_Y + FF_H - 1.2, 21.4, ff, 1.4, 22);
  addWardrobe(5.55, FF_FLOOR_Y + 0.1, 9.2, Math.PI / 2, 9.6, ff);
  addWardrobe(12.6, FF_FLOOR_Y + 0.1, 8.1, -Math.PI / 2, 7.6, ff);
  addFullBathroom({
    x1: 14.0, x2: 22.0, z1: 4.0, z2: 14.5, yBot: FF_FLOOR_Y, hasTub: true,
    wcx: 20.6, wcz: 10.4, wcRot: -Math.PI / 2,
    sinkx: 20.8, sinkz: 13.0, sinkRot: -Math.PI / 2,
    shx: 21.4, shz: 6.9, drainx: 20.77, drainz: 5.91,
  }, ff);

  // --- FF BEDROOM 2, WARDROBE & BATH ---
  addBed(26.6, FF_FLOOR_Y + 0.1, 20.6, Math.PI / 2, ff, mats.fabricYellow);
  addCeilingFan(30.4, FF_FLOOR_Y + FF_H, 21.4, ff, 4.2);
  addWarmLight(30.4, FF_FLOOR_Y + FF_H - 1.2, 21.4, ff, 1.4, 22);
  addWardrobe(23.75, FF_FLOOR_Y + 0.1, 9.0, Math.PI / 2, 9.2, ff);
  addWardrobe(29.3, FF_FLOOR_Y + 0.1, 7.6, -Math.PI / 2, 6.8, ff);
  addFullBathroom({
    x1: 30.5, x2: 37.5, z1: 4.0, z2: 14.0, yBot: FF_FLOOR_Y, hasTub: false,
    wcx: 36.1, wcz: 9.5, wcRot: -Math.PI / 2,
    sinkx: 36.3, sinkz: 12.6, sinkRot: -Math.PI / 2,
    shx: 36.9, shz: 6.27, drainx: 36.27, drainz: 5.25,
  }, ff);

  // --- WATCHMAN ROOM & BATHROOM (NE CORNER, site group!) ---
  const site = roots.site;
  addFullBathroom({
    x1: 42.5, x2: 47.0, z1: 6.1, z2: 11.9, yBot: 0.65, hasTub: false,
    wcx: 43.9, wcz: 8.85, wcRot: Math.PI / 2,
    sinkx: 43.8, sinkz: 10.9, sinkRot: Math.PI / 2,
    shx: 46.2, shz: 6.8, drainx: 45.8, drainz: 7.0,
  }, site);
  // Watchman Cabin bed + small stool + light + fan
  box(2.8, 1.35, 5.2, 49.4, 0.65, 8.8, mats.teak, site);
  box(2.6, 0.4, 4.9, 49.4, 2.0, 8.8, mats.fabricCream, site);
  addWarmLight(49.2, 8.2, 9.0, site, 0.85, 12);

  // =========================================================================
  // 3 DETAILED MODERN CARS PARKED NOSE-TO-TAIL IN DRIVEWAY!
  // =========================================================================
  const addCar = (xFt, zFt, bodyHex, isSUV = false) => {
    const g = new THREE.Group();
    g.position.set(fx(xFt), fy(0.22), fz(zFt));
    const paint = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.2, metalness: 0.68 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.08, metalness: 0.8 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.9 });
    const len = isSUV ? 14.5 : 13.8;
    const w = 6.2;
    const bodyH = isSUV ? 2.4 : 1.95;
    const cabH = isSUV ? 2.1 : 1.75;
    const cabLen = isSUV ? 9.4 : 7.0;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(fl(w), fl(bodyH), fl(len)), paint);
    lower.position.y = fl(1.0 + bodyH * 0.5); lower.castShadow = true; g.add(lower);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(fl(w * 0.86), fl(cabH), fl(cabLen)), paint);
    cabin.position.set(0, fl(1.0 + bodyH + cabH * 0.45), fl(isSUV ? -0.4 : -0.2)); cabin.castShadow = true; g.add(cabin);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(fl(w * 0.88), fl(cabH * 0.68), fl(cabLen * 0.88)), glass);
    winBand.position.set(0, fl(1.0 + bodyH + cabH * 0.45), fl(isSUV ? -0.4 : -0.2)); g.add(winBand);

    // 4 Alloy Wheels
    for (const wx of [-w * 0.5, w * 0.5]) {
      for (const wz of [-len * 0.32, len * 0.32]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(fl(1.1), fl(1.1), fl(0.75), 18), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(fl(wx), fl(1.05), fl(wz)); tire.castShadow = true; g.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(fl(0.65), fl(0.65), fl(0.8), 10), mats.chrome);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(fl(wx), fl(1.05), fl(wz)); g.add(rim);
      }
    }
    // Headlights & Taillights
    for (const hx of [-2.0, 2.0]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(fl(1.15), fl(0.38), fl(0.12)), mats.coolGlow);
      hl.position.set(fl(hx), fl(2.1), fl(len * 0.5 + 0.02)); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(fl(1.2), fl(0.35), fl(0.12)),
        new THREE.MeshBasicMaterial({ color: 0xdd2222 }));
      tl.position.set(fl(hx), fl(2.2), -fl(len * 0.5 + 0.02)); g.add(tl);
    }
    site.add(g);
  };
  // Exact DXF car slots along driveway (x ≈ 44.75, z ≈ 39, 54, 69)
  addCar(44.75, 39.2, 0xe8edf2, true);   // Pearl White SUV
  addCar(44.75, 54.6, 0x8e99a4, false);  // Metallic Silver Sedan
  addCar(44.75, 70.0, 0x1e334d, true);   // Midnight Blue SUV

  return {
    fans,
    interiorLights,
    glowMeshes,
    switchboards,
    diyaFlames,
  };
}
