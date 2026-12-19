import * as THREE from 'three';

export const FT = 0.3048;
export const PLOT_W = 52.0; // ft (X: 0..52)
export const PLOT_D = 80.0; // ft (Z: 0..80)
export const GF_FLOOR_Y = 1.5; // ft raised plinth above driveway (2 steps up!)
export const GF_H = 11.0;      // ft clear height
export const SLAB_T = 0.6;     // ft slab thickness
export const FF_FLOOR_Y = GF_FLOOR_Y + GF_H + SLAB_T; // 13.1 ft
export const FF_H = 10.5;      // ft clear height
export const ROOF_Y = FF_FLOOR_Y + FF_H + SLAB_T;     // 24.2 ft

// Helper: convert DXF feet to 3D meters centered on plot (X centered, Z centered)
export function fx(xFt) { return (xFt - PLOT_W * 0.5) * FT; }
export function fz(zFt) { return (zFt - PLOT_D * 0.5) * FT; }
export function fy(yFt) { return yFt * FT; }
export function fl(lenFt) { return lenFt * FT; }

function makeCanvas(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function createMaterials() {
  const r = seededRand(42);

  // Cream Italian Marble (Living / Foyer / Dining / Hall / Pooja)
  const marbleTex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#efe9de';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(175, 162, 142, ${0.08 + r() * 0.14})`;
      ctx.lineWidth = 1 + r() * 3.5;
      ctx.beginPath();
      let x = r() * w, y = r() * h;
      ctx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        x += (r() - 0.3) * 95;
        y += (r() - 0.5) * 65;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(145, 132, 114, 0.32)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.stroke();
  });
  marbleTex.repeat.set(6, 6);

  // Warm Oak Wood Flooring (Bedrooms / Office / Wardrobes)
  const oakTex = makeCanvas(512, 512, (ctx, w, h) => {
    const planks = 8;
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const shade = 165 + Math.floor((r() - 0.5) * 30);
      ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.72)}, ${Math.floor(shade * 0.48)})`;
      ctx.fillRect(0, p * ph, w, ph);
      for (let g = 0; g < 18; g++) {
        ctx.strokeStyle = `rgba(92, 58, 30, ${0.06 + r() * 0.12})`;
        ctx.lineWidth = 0.8 + r() * 1.4;
        ctx.beginPath();
        const gy = p * ph + r() * ph;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(w * 0.3, gy + (r() - 0.5) * 8, w * 0.7, gy + (r() - 0.5) * 8, w, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(62, 38, 18, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, p * ph); ctx.lineTo(w, p * ph);
      const jx = (p * 173 + 90) % w;
      ctx.moveTo(jx, p * ph); ctx.lineTo(jx, (p + 1) * ph);
      ctx.stroke();
    }
  });
  oakTex.repeat.set(3, 3);

  // Grass Lawn Texture
  const grassTex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#487a38';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = r() * w, y = r() * h;
      const l = 4 + r() * 7;
      const g = 98 + Math.floor(r() * 68);
      ctx.strokeStyle = `rgba(${42 + Math.floor(r() * 44)}, ${g}, ${30 + Math.floor(r() * 28)}, 0.65)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 4, y - l);
      ctx.stroke();
    }
  });
  grassTex.repeat.set(4, 4);

  // Driveway Paver Cobblestone
  const paverTex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#5c5a57';
    ctx.fillRect(0, 0, w, h);
    const cols = 6, rows = 8;
    const cw = w / cols, ch = h / rows;
    for (let row = 0; row < rows; row++) {
      const off = (row % 2) * (cw / 2);
      for (let col = -1; col <= cols; col++) {
        const v = 128 + Math.floor((r() - 0.5) * 32);
        ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 4})`;
        ctx.fillRect(col * cw + off + 3, row * ch + 3, cw - 6, ch - 6);
      }
    }
  });
  paverTex.repeat.set(3, 10);

  // Subtle Stucco Exterior Wall
  const stuccoTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f2ede4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      const v = 225 + Math.floor((r() - 0.5) * 24);
      ctx.fillStyle = `rgba(${v}, ${v - 5}, ${v - 12}, 0.25)`;
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  stuccoTex.repeat.set(4, 2);

  // Natural Travertine / Feature Stone Cladding
  const stoneTex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9a8f82';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 10; row++) {
      const y = row * (h / 10);
      let x = 0;
      while (x < w) {
        const bw = 70 + r() * 110;
        const v = 135 + Math.floor((r() - 0.5) * 36);
        ctx.fillStyle = `rgb(${v + 8}, ${v}, ${v - 12})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, h / 10 - 4);
        x += bw;
      }
    }
  });
  stoneTex.repeat.set(2, 2);

  // Bathroom Tile Grid (Sleek Warm Grey Slate)
  const bathTileTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d8d5ce';
    ctx.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = 202 + Math.floor((r() - 0.5) * 18);
        ctx.fillStyle = `rgb(${v}, ${v - 2}, ${v - 6})`;
        ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      }
    }
  });
  bathTileTex.repeat.set(3, 3);

  // Kitchen Backsplash Subway Tile
  const subwayTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c5bfb5';
    ctx.fillRect(0, 0, w, h);
    const rows = 8, cols = 4;
    const rw = w / cols, rh = h / rows;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * (rw / 2);
      for (let x = -1; x <= cols; x++) {
        ctx.fillStyle = y % 2 === 0 ? '#f4f2ee' : '#efece6';
        ctx.fillRect(x * rw + off + 2, y * rh + 2, rw - 4, rh - 4);
      }
    }
  });
  subwayTex.repeat.set(4, 2);

  // Outdoor Terrace Tile
  const terraceTex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#736c63';
    ctx.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = 135 + Math.floor((r() - 0.5) * 20);
        ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 6})`;
        ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      }
    }
  });
  terraceTex.repeat.set(4, 5);

  // Asphalt Road outside compound
  const roadTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3500; i++) {
      const v = 35 + Math.floor(r() * 30);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
  });
  roadTex.repeat.set(16, 4);

  // Woven Area Rug
  const rugTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#dfd5c5';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#9c8568';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.strokeStyle = 'rgba(130, 105, 76, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < w; i += 24) {
      ctx.beginPath(); ctx.moveTo(i, 20); ctx.lineTo(w - 20, h - i); ctx.stroke();
    }
  });

  // Solar Panel Grid
  const solarTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#142447';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7c9ed4';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(i * w / 4, 0); ctx.lineTo(i * w / 4, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * h / 4); ctx.lineTo(w, i * h / 4); ctx.stroke();
    }
  });

  // Modern Painting Canvas
  const artTex = (c1, c2, c3) => makeCanvas(256, 192, (ctx, w, h) => {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = c2;
    ctx.beginPath(); ctx.arc(w * 0.62, h * 0.42, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c3;
    ctx.fillRect(28, h * 0.56, w * 0.55, h * 0.32);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(w * 0.36, h * 0.44, 42, 0.2, 2.7); ctx.stroke();
  });

  // Switchboard plate texture
  const switchTex = makeCanvas(128, 80, (ctx, w, h) => {
    ctx.fillStyle = '#f8f6f2';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d0c9be';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#e7e2d9';
      ctx.fillRect(14 + i * 26, 20, 18, 34);
      ctx.strokeStyle = '#aba397';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14 + i * 26, 20, 18, 34);
    }
    // tiny indicator dot
    ctx.fillStyle = '#ff9800';
    ctx.beginPath(); ctx.arc(23, 62, 3, 0, Math.PI * 2); ctx.fill();
  });

  // Glowing Monitor UI
  const screenTex = makeCanvas(256, 144, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#102138'); g.addColorStop(1, '#264463');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e5a94c';
    ctx.fillRect(16, 18, 72, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(16, 40, 140, 6);
    ctx.fillRect(16, 54, 110, 6);
    ctx.fillRect(16, 76, 224, 52);
    ctx.strokeStyle = '#4ad2ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(26, 116); ctx.lineTo(74, 92); ctx.lineTo(126, 104); ctx.lineTo(180, 84); ctx.lineTo(226, 94);
    ctx.stroke();
  });

  const tvTex = makeCanvas(512, 288, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#141e30'); g.addColorStop(0.55, '#4b3b2c'); g.addColorStop(1, '#e5a94c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.arc(w * 0.72, h * 0.35, 95, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, h); ctx.lineTo(w * 0.25, h * 0.62); ctx.lineTo(w * 0.55, h * 0.82);
    ctx.lineTo(w * 0.8, h * 0.54); ctx.lineTo(w, h * 0.74); ctx.lineTo(w, h); ctx.fill();
  });

  // Sacred Pooja backdrop glow texture
  const poojaTex = makeCanvas(256, 384, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w/2, h*0.42, 18, w/2, h*0.42, 165);
    g.addColorStop(0, '#ffe89e');
    g.addColorStop(0.45, '#d48d36');
    g.addColorStop(1, '#4b230f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffdf88';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(w/2, h*0.38, 68, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w/2, h*0.38, 84, 0, Math.PI * 2); ctx.stroke();
    // lotus arch
    ctx.strokeStyle = '#ffd270';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  });

  // Pebbles for garden decks
  const pebbleTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c5850'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const v = 135 + Math.floor((r() - 0.5) * 90);
      ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 6})`;
      ctx.beginPath();
      ctx.ellipse(r() * w, r() * h, 5 + r() * 8, 4 + r() * 6, r() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  pebbleTex.repeat.set(3, 2);

  return {
    extWall: new THREE.MeshStandardMaterial({ map: stuccoTex, color: 0xf6f1e8, roughness: 0.86, metalness: 0.02 }),
    extAccent: new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.78, metalness: 0.08 }),
    intWall: new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.82, metalness: 0.02 }),
    warmWall: new THREE.MeshStandardMaterial({ color: 0xf1e8da, roughness: 0.85, metalness: 0.02 }),
    stoneWall: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85, metalness: 0.04 }),
    marbleFloor: new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.16, metalness: 0.06 }),
    oakFloor: new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.42, metalness: 0.05 }),
    bathFloor: new THREE.MeshStandardMaterial({ map: bathTileTex, roughness: 0.35, metalness: 0.05 }),
    bathWall: new THREE.MeshStandardMaterial({ color: 0xebe6de, roughness: 0.3, metalness: 0.04 }),
    terraceFloor: new THREE.MeshStandardMaterial({ map: terraceTex, roughness: 0.65, metalness: 0.04 }),
    paver: new THREE.MeshStandardMaterial({ map: paverTex, roughness: 0.82, metalness: 0.02 }),
    grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.96, metalness: 0.0 }),
    pebble: new THREE.MeshStandardMaterial({ map: pebbleTex, roughness: 0.9, metalness: 0.02 }),
    road: new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92, metalness: 0.0 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.98 }),
    teak: new THREE.MeshStandardMaterial({ color: 0x6f4325, roughness: 0.46, metalness: 0.06 }),
    walnut: new THREE.MeshStandardMaterial({ color: 0x4d3120, roughness: 0.44, metalness: 0.05 }),
    lightWood: new THREE.MeshStandardMaterial({ color: 0xc29568, roughness: 0.5, metalness: 0.04 }),
    redDoor: new THREE.MeshStandardMaterial({ color: 0x8e3b2e, roughness: 0.4, metalness: 0.08 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.38, metalness: 0.72 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.14, metalness: 0.92 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd9a84a, roughness: 0.24, metalness: 0.88 }),
    ceramicWhite: new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.12, metalness: 0.05 }),
    granite: new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.18, metalness: 0.14 }),
    quartz: new THREE.MeshStandardMaterial({ color: 0xf0ece5, roughness: 0.2, metalness: 0.06 }),
    backsplash: new THREE.MeshStandardMaterial({ map: subwayTex, roughness: 0.26, metalness: 0.05 }),
    blueGlass: new THREE.MeshStandardMaterial({
      color: 0x6cb0ea, transparent: true, opacity: 0.34,
      roughness: 0.1, metalness: 0.35, side: THREE.DoubleSide, depthWrite: false
    }),
    clearGlass: new THREE.MeshStandardMaterial({
      color: 0xc2e4f8, transparent: true, opacity: 0.24,
      roughness: 0.08, metalness: 0.28, side: THREE.DoubleSide, depthWrite: false
    }),
    skylightGlass: new THREE.MeshStandardMaterial({
      color: 0xa6d8f5, transparent: true, opacity: 0.28,
      roughness: 0.1, metalness: 0.25, side: THREE.DoubleSide, depthWrite: false
    }),
    water: new THREE.MeshStandardMaterial({
      color: 0x26a5c7, transparent: true, opacity: 0.74,
      roughness: 0.12, metalness: 0.35, side: THREE.DoubleSide
    }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xd8e2ea, roughness: 0.04, metalness: 0.95 }),
    fabricCream: new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.92 }),
    fabricTaupe: new THREE.MeshStandardMaterial({ color: 0x9b8e7e, roughness: 0.92 }),
    fabricSage: new THREE.MeshStandardMaterial({ color: 0x6f8572, roughness: 0.9 }),
    fabricNavy: new THREE.MeshStandardMaterial({ color: 0x2c4257, roughness: 0.9 }),
    fabricRust: new THREE.MeshStandardMaterial({ color: 0xb35d42, roughness: 0.88 }),
    fabricYellow: new THREE.MeshStandardMaterial({ color: 0xd4a64c, roughness: 0.88 }),
    rug: new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.95 }),
    solar: new THREE.MeshStandardMaterial({ map: solarTex, roughness: 0.2, metalness: 0.6 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xfbf9f5, roughness: 0.9 }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: 0xfff0cc, emissive: 0xffb857, emissiveIntensity: 1.5, roughness: 0.2
    }),
    coolGlow: new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0xe8f3ff, emissiveIntensity: 1.1, roughness: 0.2
    }),
    switchboard: new THREE.MeshStandardMaterial({ map: switchTex, roughness: 0.4 }),
    screen: new THREE.MeshStandardMaterial({ map: screenTex, emissive: 0x456b99, emissiveMap: screenTex, emissiveIntensity: 0.55, roughness: 0.2 }),
    tvScreen: new THREE.MeshStandardMaterial({ map: tvTex, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 0.45, roughness: 0.12 }),
    poojaBackdrop: new THREE.MeshStandardMaterial({ map: poojaTex, emissive: 0xffaa33, emissiveMap: poojaTex, emissiveIntensity: 0.55, roughness: 0.3 }),
    art1: new THREE.MeshStandardMaterial({ map: artTex('#eee4d3', '#c8734f', '#3b5466'), roughness: 0.7 }),
    art2: new THREE.MeshStandardMaterial({ map: artTex('#e6eae5', '#6e8c72', '#c89b4e'), roughness: 0.7 }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xb46241, roughness: 0.78 }),
    plasticBlue: new THREE.MeshStandardMaterial({ color: 0x2f88b8, roughness: 0.32 }),
    plasticPink: new THREE.MeshStandardMaterial({ color: 0xd46a88, roughness: 0.32 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xbec5cc, roughness: 0.25, metalness: 0.88 }),
    cabinetGloss: new THREE.MeshStandardMaterial({ color: 0xeae4da, roughness: 0.18, metalness: 0.08 }),
    cabinetOlive: new THREE.MeshStandardMaterial({ color: 0x5c6b5a, roughness: 0.38, metalness: 0.05 }),
  };
}
