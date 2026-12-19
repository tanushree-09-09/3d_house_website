import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  FT, PLOT_W, PLOT_D, GF_FLOOR_Y, FF_FLOOR_Y,
  fx, fz, fy, fl, createMaterials
} from './materials.js';
import { buildArchitecture } from './architecture.js';
import { buildInteriors } from './interiors.js';
import { buildGreenery } from './greenery.js';

// ===========================================================================
// ROOM TELEPORT PRESETS (exact DXF coordinates in feet!)
// ===========================================================================
const ROOMS = {
  exterior:   { name: 'Outside Main Gate',      pos: [45, 7.5, 102],  target: [28, 10, 56],   walk: false },
  aerial:     { name: 'Aerial 360° Overview',   pos: [74, 52, 92],    target: [25, 6, 40],    walk: false },
  parking:    { name: 'Parking & Fountain',     pos: [44.7, 6.2, 62], target: [44.7, 3.0, 22],walk: true, eyeY: 5.4 },
  watchman:   { name: 'Watchman Room & Bath',   pos: [45.0, 5.2, 16.5],target: [46.5, 3.8, 8.5],walk: true, eyeY: 5.2 },
  tulsi:      { name: 'Tulsi & Koi Pond',       pos: [21.5, 5.8, 76.5],target: [10.0, 2.5, 74.5],walk: true, eyeY: 5.4 },
  foyer:      { name: 'Foyer & Entrance',       pos: [30.2, 6.8, 66.8],target: [30.2, 5.5, 54], walk: true, eyeY: 6.7 },
  living:     { name: 'Living Room & TV Unit',  pos: [35.5, 6.8, 56.5],target: [23.5, 5.0, 52.5],walk: true, eyeY: 6.7 },
  kitchen:    { name: 'U-Shaped Kitchen',       pos: [17.8, 6.8, 59.5],target: [10.0, 4.5, 65.5],walk: true, eyeY: 6.7 },
  dining:     { name: 'Dining & Crockery',      pos: [15.1, 6.8, 45.8],target: [15.1, 4.5, 54.0],walk: true, eyeY: 6.7 },
  store:      { name: 'Store & Utility',        pos: [11.8, 6.8, 48.0],target: [6.0, 4.8, 48.0], walk: true, eyeY: 6.7 },
  pooja:      { name: 'Pooja Room',             pos: [25.5, 7.2, 41.2],target: [36.2, 5.5, 41.2],walk: true, eyeY: 6.9 },
  deck_l:     { name: 'Left Garden Deck',       pos: [16.5, 6.8, 32.0],target: [7.5, 4.2, 32.0], walk: true, eyeY: 6.7 },
  deck_r:     { name: 'Right Garden Deck',      pos: [28.0, 6.8, 32.0],target: [35.5, 4.2, 32.0],walk: true, eyeY: 6.7 },
  gf_mbed:    { name: 'GF Master Bedroom',      pos: [18.5, 6.8, 23.0],target: [8.5, 4.2, 21.0], walk: true, eyeY: 6.7 },
  gf_mbath:   { name: 'GF Master Bath & Closet',pos: [15.2, 6.8, 12.8],target: [19.8, 4.0, 7.5], walk: true, eyeY: 6.7 },
  gf_bed2:    { name: 'GF Bedroom 2',           pos: [28.0, 6.8, 23.8],target: [35.0, 4.5, 19.0],walk: true, eyeY: 6.7 },
  gf_bath2:   { name: 'GF Bath 2 & Closet',     pos: [31.5, 6.8, 12.5],target: [36.0, 4.0, 7.2], walk: true, eyeY: 6.7 },
  stairs:     { name: 'Staircase',              pos: [21.0, 7.0, 41.0],target: [8.0, 8.5, 40.5], walk: true, eyeY: 6.7 },
  ff_office:  { name: 'FF Work Station',        pos: [12.8, 18.2, 48.0],target: [5.5, 16.0, 48.0],walk: true, eyeY: 18.3 },
  ff_living:  { name: 'FF Living & Pooja Void', pos: [19.5, 18.3, 47.0],target: [33.0, 12.0, 41.2],walk: true, eyeY: 18.3 },
  ff_party:   { name: 'Covered Party Area',     pos: [16.5, 18.3, 72.5],target: [10.0, 15.8, 63.0],walk: true, eyeY: 18.3 },
  ff_terrace: { name: 'Open Terrace',           pos: [34.5, 18.4, 73.0],target: [26.0, 15.5, 60.0],walk: true, eyeY: 18.3 },
  ff_balcony: { name: '4′×4′ Garden Balconies', pos: [10.5, 18.3, 31.2],target: [10.5, 4.0, 32.5], walk: true, eyeY: 18.3 },
  ff_mbed:    { name: 'FF Master Bedroom',      pos: [18.5, 18.3, 23.0],target: [8.5, 15.5, 21.0],walk: true, eyeY: 18.3 },
  ff_bed2:    { name: 'FF Bedroom 2',           pos: [28.0, 18.3, 23.8],target: [35.0, 15.5, 19.0],walk: true, eyeY: 18.3 },
};

// Smooth cinematic Auto Tour sequence covering exterior + every room!
const TOUR_STOPS = [
  'exterior', 'parking', 'watchman', 'tulsi', 'foyer',
  'living', 'kitchen', 'dining', 'pooja', 'deck_l',
  'gf_mbed', 'gf_mbath', 'gf_bed2', 'stairs',
  'ff_office', 'ff_living', 'ff_party', 'ff_terrace', 'ff_balcony', 'aerial'
];

const LABEL_DEFS = [
  { text: 'Main Gate & Driveway', x: 44.7, y: 10.2, z: 78, floor: 'site' },
  { text: 'Fountain & Garden',    x: 44.7, y: 6.0,  z: 22.8, floor: 'site' },
  { text: 'Watchman & Bath',      x: 46.5, y: 10.5, z: 8.8, floor: 'site' },
  { text: 'Tulsi & Koi Pond',     x: 10.2, y: 5.5,  z: 74.5, floor: 'site' },
  { text: 'Foyer',                x: 30.5, y: 5.5,  z: 66.0, floor: 'gf' },
  { text: 'Living Room',          x: 31.5, y: 5.5,  z: 53.0, floor: 'gf' },
  { text: 'U-Kitchen & Island',   x: 12.8, y: 5.5,  z: 63.0, floor: 'gf' },
  { text: 'Dining & Crockery',    x: 15.1, y: 5.5,  z: 52.5, floor: 'gf' },
  { text: 'Pooja Room',           x: 34.0, y: 6.5,  z: 41.2, floor: 'gf' },
  { text: 'Master Bedroom',       x: 13.0, y: 5.5,  z: 21.5, floor: 'gf' },
  { text: 'Bedroom 2',            x: 30.0, y: 5.5,  z: 21.0, floor: 'gf' },
  { text: 'Garden Deck',          x: 11.2, y: 4.5,  z: 32.0, floor: 'gf' },
  { text: 'FF Office',            x: 7.5,  y: 17.5, z: 48.0, floor: 'ff' },
  { text: 'FF Party Area',        x: 12.4, y: 17.5, z: 66.5, floor: 'ff' },
  { text: 'Open Terrace',         x: 29.5, y: 17.5, z: 64.5, floor: 'ff' },
  { text: 'FF Master Bed',        x: 13.0, y: 17.5, z: 21.5, floor: 'ff' },
  { text: 'FF Bedroom 2',         x: 30.0, y: 17.5, z: 21.0, floor: 'ff' },
];

// ===========================================================================
// HIGH-PERFORMANCE 60 FPS RENDERER SETUP
// ===========================================================================
const wrap = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false,
});
// Cap pixelRatio at 1.5 so Retina displays stay crisp AND silky fast!
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // faster than PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false;        // static shadows = HUGE FPS boost!
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcce4f7);
scene.fog = new THREE.FogExp2(0xd9e8f5, 0.0072);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.12, 320);
camera.position.set(fx(45), fy(7.5), fz(102));

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.075;
orbit.rotateSpeed = 0.72;
orbit.panSpeed = 0.75;
orbit.zoomSpeed = 0.85;
orbit.maxPolarAngle = Math.PI * 0.495;
orbit.minDistance = 1.8;
orbit.maxDistance = 85;
orbit.target.set(fx(28), fy(10), fz(56));
orbit.update();

// Lighting (lean & warm — total 4 PointLights max!)
const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x5c6848, 0.92);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff4df, 1.9);
sunLight.position.set(fx(75), fy(68), fz(90));
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024); // crisp & ultra fast
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 130;
const sd = 24;
sunLight.shadow.camera.left = -sd; sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd; sunLight.shadow.camera.bottom = -sd;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x9bc4f0, 0.48);
fillLight.position.set(fx(-35), fy(32), fz(10));
scene.add(fillLight);

// Dynamic warm room light that gently glides near the camera so EVERY room & bath glows warmly at 60 FPS!
const followLight = new THREE.PointLight(0xffd28e, 8.0, fl(28), 1.45);
scene.add(followLight);

// Build House, Interiors & Greenery
const mats = createMaterials();
const arch = buildArchitecture(mats);
const ints = buildInteriors(mats, arch.roots);
const greenery = buildGreenery(mats);

scene.add(arch.roots.site);
scene.add(arch.roots.gf);
scene.add(arch.roots.ff);
scene.add(arch.roots.roof);
scene.add(greenery.group);

// Trigger initial baked shadow map render
renderer.shadowMap.needsUpdate = true;

// Room Labels DOM (GPU translate3d)
const labelsLayer = document.getElementById('labels-layer');
const labelEls = LABEL_DEFS.map(def => {
  const el = document.createElement('div');
  el.className = 'room-tag';
  el.textContent = def.text;
  labelsLayer.appendChild(el);
  return { def, el, lastVis: null };
});

// ===========================================================================
// STATE
// ===========================================================================
const state = {
  mode: 'orbit',         // 'orbit' | 'walk'
  time: 'day',           // 'day' | 'sunset' | 'night'
  floorMode: 'all',      // 'all' | 'gf' | 'ff' | 'shell'
  doorsOpen: true,
  slidingOpen: true,
  lightsOn: true,
  fansOn: true,
  fountainOn: true,
  showLabels: true,
  walkSpeed: 3.4,
  minimapFloor: 'gf',
  // Smoothed look angles
  targetYaw: Math.PI,
  targetPitch: -0.05,
  curYaw: Math.PI,
  curPitch: -0.05,
  // Smoothed movement velocity (butter-smooth glide!)
  velX: 0,
  velZ: 0,
  bobPhase: 0,
  // Auto Tour state
  tourActive: false,
  tourIdx: 0,
  tourWait: 0,
};

// Offscreen pre-rendered DXF Mini-Map cache (drawn ONCE per floor change!)
const mmCanvas = document.getElementById('minimap-canvas');
const mmCtx = mmCanvas.getContext('2d');
const mmBg = document.createElement('canvas');
mmBg.width = mmCanvas.width;
mmBg.height = mmCanvas.height;
const mmBgCtx = mmBg.getContext('2d');
let planData = null;

function rebuildMiniMapCache() {
  const w = mmBg.width, h = mmBg.height;
  mmBgCtx.clearRect(0, 0, w, h);
  mmBgCtx.fillStyle = 'rgba(14, 18, 26, 0.9)';
  mmBgCtx.fillRect(0, 0, w, h);
  if (!planData) return;
  const lines = state.minimapFloor === 'ff' ? planData.ff_lines : planData.gf_lines;
  mmBgCtx.strokeStyle = 'rgba(240, 232, 215, 0.56)';
  mmBgCtx.lineWidth = 1;
  mmBgCtx.beginPath();
  for (const [x1, z1, x2, z2] of lines) {
    mmBgCtx.moveTo((x1 / PLOT_W) * w, (z1 / PLOT_D) * h);
    mmBgCtx.lineTo((x2 / PLOT_W) * w, (z2 / PLOT_D) * h);
  }
  mmBgCtx.stroke();
}

fetch('plan_data.json')
  .then(r => r.json())
  .then(d => { planData = d; rebuildMiniMapCache(); })
  .catch(() => {});

// Hide loader smoothly
setTimeout(() => {
  document.getElementById('loader').classList.add('hidden');
}, 320);

let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('interaction-toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ===========================================================================
// MODE / TIME / FLOOR / TOUR SWITCHERS
// ===========================================================================
function stopAutoTour() {
  if (!state.tourActive) return;
  state.tourActive = false;
  const btn = document.getElementById('btn-tour');
  btn.textContent = '▶ Tour';
  btn.classList.remove('running');
}

function toggleAutoTour() {
  if (state.tourActive) {
    stopAutoTour();
    showToast('Auto Tour paused');
    return;
  }
  state.tourActive = true;
  state.tourIdx = 0;
  state.tourWait = 0;
  const btn = document.getElementById('btn-tour');
  btn.textContent = '■ Stop';
  btn.classList.add('running');
  if (state.mode === 'walk') setMode('orbit');
  flyToRoom(TOUR_STOPS[0], 0.85);
  showToast('Starting Smooth Auto Tour — click anywhere to pause');
}

function setMode(m) {
  if (m === 'walk') stopAutoTour();
  state.mode = m;
  const isWalk = m === 'walk';
  document.body.classList.toggle('walk-mode', isWalk);
  document.getElementById('btn-orbit').classList.toggle('active', !isWalk);
  document.getElementById('btn-walk').classList.toggle('active', isWalk);
  document.getElementById('walk-hud').classList.toggle('hidden', !isWalk);
  document.getElementById('touch-pad').classList.toggle('hidden', !(isWalk && ('ontouchstart' in window || navigator.maxTouchPoints > 0)));
  orbit.enabled = !isWalk;
  state.velX = 0; state.velZ = 0;

  if (isWalk) {
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    state.targetYaw = state.curYaw = Math.atan2(-dir.x, -dir.z);
    state.targetPitch = state.curPitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.9, 0.9));
    // If far in the sky, smoothly drop right at the Main Gate facing inside!
    if (camera.position.y > fy(28) || camera.position.length() > fl(74)) {
      goToRoom('foyer', true);
    } else {
      showToast('Walk-In Ready · WASD glide · Drag to look');
    }
  } else {
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    orbit.target.copy(camera.position).addScaledVector(dir, 6.0);
    orbit.update();
  }
}

function setTimeOfDay(t) {
  state.time = t;
  document.querySelectorAll('.time-btn').forEach(b => b.classList.toggle('active', b.dataset.time === t));
  if (t === 'day') {
    scene.background.setHex(0xcce4f7);
    scene.fog.color.setHex(0xd9e8f5);
    scene.fog.density = 0.0068;
    sunLight.color.setHex(0xfff4df);
    sunLight.intensity = 1.95;
    sunLight.position.set(fx(75), fy(68), fz(90));
    hemiLight.color.setHex(0xdff0ff);
    hemiLight.groundColor.setHex(0x5c6848);
    hemiLight.intensity = 0.92;
    renderer.toneMappingExposure = 1.08;
  } else if (t === 'sunset') {
    scene.background.setHex(0xeeae7c);
    scene.fog.color.setHex(0xe59f6e);
    scene.fog.density = 0.009;
    sunLight.color.setHex(0xff9c4c);
    sunLight.intensity = 1.45;
    sunLight.position.set(fx(95), fy(20), fz(65));
    hemiLight.color.setHex(0xffcca0);
    hemiLight.groundColor.setHex(0x3f332c);
    hemiLight.intensity = 0.7;
    renderer.toneMappingExposure = 1.02;
  } else {
    scene.background.setHex(0x0c1322);
    scene.fog.color.setHex(0x0e1628);
    scene.fog.density = 0.0105;
    sunLight.color.setHex(0x6d89bd);
    sunLight.intensity = 0.36;
    sunLight.position.set(fx(-40), fy(60), fz(-20));
    hemiLight.color.setHex(0x2d3f66);
    hemiLight.groundColor.setHex(0x14181e);
    hemiLight.intensity = 0.42;
    renderer.toneMappingExposure = 1.16;
    if (!state.lightsOn) toggleLights(true);
  }
  updateLightIntensities();
  renderer.shadowMap.needsUpdate = true;
}

function updateLightIntensities() {
  const boost = state.time === 'night' ? 1.8 : state.time === 'sunset' ? 1.25 : 0.75;
  ints.interiorLights.forEach(pl => { pl.intensity = state.lightsOn ? 11.0 * boost : 0; });
  followLight.intensity = state.lightsOn ? 9.5 * boost : 0;
  ints.glowMeshes.forEach(m => {
    if (m.material && 'emissiveIntensity' in m.material) {
      m.material.emissiveIntensity = state.lightsOn ? (state.time === 'night' ? 2.2 : 1.35) : 0.08;
    } else if (m.material && 'opacity' in m.material) {
      m.material.opacity = state.lightsOn ? (state.time === 'night' ? 0.28 : 0.14) : 0;
    }
  });
  mats.warmGlow.emissiveIntensity = state.lightsOn ? (state.time === 'night' ? 2.2 : 1.45) : 0.1;
  mats.coolGlow.emissiveIntensity = state.lightsOn ? (state.time === 'night' ? 1.6 : 1.0) : 0.08;
}

function setFloorMode(fm) {
  state.floorMode = fm;
  document.querySelectorAll('[data-floor]').forEach(b => b.classList.toggle('active', b.dataset.floor === fm));
  arch.roots.gf.visible = (fm !== 'ff');
  arch.roots.ff.visible = (fm === 'all' || fm === 'ff' || fm === 'shell');
  arch.roots.roof.visible = (fm === 'all');
  if (fm === 'gf') state.minimapFloor = 'gf';
  if (fm === 'ff') state.minimapFloor = 'ff';
  document.getElementById('minimap-floor-label').textContent = `${state.minimapFloor.toUpperCase()} · PLAN.dxf`;
  rebuildMiniMapCache();
  renderer.shadowMap.needsUpdate = true;
}

function toggleDoors(force) {
  state.doorsOpen = force !== undefined ? force : !state.doorsOpen;
  arch.doors.forEach(d => { d.isOpen = state.doorsOpen; });
  const b = document.getElementById('badge-doors');
  b.textContent = state.doorsOpen ? 'Open' : 'Closed';
  b.classList.toggle('on', state.doorsOpen);
  showToast(state.doorsOpen ? 'All doors & main gate opened' : 'All doors & main gate closed');
  setTimeout(() => { renderer.shadowMap.needsUpdate = true; }, 450);
}

function toggleSliding(force) {
  state.slidingOpen = force !== undefined ? force : !state.slidingOpen;
  arch.slidingDoor.isOpen = state.slidingOpen;
  const b = document.getElementById('badge-sliding');
  b.textContent = state.slidingOpen ? 'Open' : 'Closed';
  b.classList.toggle('on', state.slidingOpen);
  showToast(state.slidingOpen ? 'Sliding pocket door tucked into TV unit' : 'Sliding pocket door closed');
}

function toggleLights(force) {
  state.lightsOn = force !== undefined ? force : !state.lightsOn;
  updateLightIntensities();
  const b = document.getElementById('badge-lights');
  b.textContent = state.lightsOn ? 'On' : 'Off';
  b.classList.toggle('on', state.lightsOn);
  showToast(state.lightsOn ? 'Warm interior lights ON' : 'Interior lights OFF');
}

// ===========================================================================
// SMOOTH ROOM GLIDE & TELEPORT
// ===========================================================================
let camAnim = null;

function flyToRoom(key, speed = 0.95) {
  const r = ROOMS[key];
  if (!r) return;
  document.querySelectorAll('.room-btn').forEach(b => b.classList.toggle('active', b.dataset.room === key));
  document.getElementById('current-room-pill').textContent = r.name.split(' ')[0];

  const yFt = r.walk && r.eyeY !== undefined ? r.eyeY : r.pos[1];
  const dstPos = new THREE.Vector3(fx(r.pos[0]), fy(yFt), fz(r.pos[2]));
  const dstTgt = new THREE.Vector3(fx(r.target[0]), fy(r.target[1]), fz(r.target[2]));

  if (key.startsWith('ff_') && state.floorMode === 'gf') setFloorMode('all');
  const nextMap = r.pos[1] > 14 ? 'ff' : 'gf';
  if (nextMap !== state.minimapFloor) {
    state.minimapFloor = nextMap;
    document.getElementById('minimap-floor-label').textContent = `${state.minimapFloor.toUpperCase()} · PLAN.dxf`;
    rebuildMiniMapCache();
  }

  camAnim = {
    startPos: camera.position.clone(),
    startTgt: orbit.target.clone(),
    endPos: dstPos,
    endTgt: dstTgt,
    t: 0,
    speed,
  };
}

function goToRoom(key, enterWalk = false) {
  stopAutoTour();
  const r = ROOMS[key];
  if (!r) return;
  if (enterWalk && state.mode !== 'walk') {
    setMode('walk');
  }
  flyToRoom(key, 1.35);
  if (state.mode === 'walk') {
    // Sync smoothed yaw/pitch smoothly toward destination look direction
    const dstPos = new THREE.Vector3(fx(r.pos[0]), fy(r.eyeY !== undefined ? r.eyeY : r.pos[1]), fz(r.pos[2]));
    const dstTgt = new THREE.Vector3(fx(r.target[0]), fy(r.target[1]), fz(r.target[2]));
    const d = dstTgt.sub(dstPos).normalize();
    state.targetYaw = Math.atan2(-d.x, -d.z);
    state.targetPitch = Math.asin(THREE.MathUtils.clamp(d.y, -0.9, 0.9));
  }
  showToast(r.name);
}

// ===========================================================================
// SILKY-SMOOTH WALK-IN CONTROLS (Velocity & Look Damping + Auto Stairs!)
// ===========================================================================
const keys = {};
let isDragging = false;
let lastMouseX = 0, lastMouseY = 0;
let dragMoved = 0;
let touchMove = { x: 0, y: 0 };

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) {
    stopAutoTour();
    if (state.mode === 'walk') camAnim = null;
  }
  if (e.code === 'Escape' && state.mode === 'walk') setMode('orbit');
  if (e.code === 'KeyF' && state.mode === 'walk') toggleNearestDoor();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

renderer.domElement.addEventListener('pointerdown', e => {
  stopAutoTour();
  camAnim = null;
  if (state.mode === 'walk') {
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    dragMoved = 0;
  }
});
window.addEventListener('pointermove', e => {
  if (state.mode === 'walk' && isDragging) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    state.targetYaw -= dx * 0.0046;
    state.targetPitch = THREE.MathUtils.clamp(state.targetPitch - dy * 0.0042, -1.15, 1.15);
  }
});
window.addEventListener('pointerup', () => { isDragging = false; });

// Mobile touch virtual joystick
const touchPad = document.getElementById('touch-pad');
const touchKnob = document.getElementById('touch-knob');
touchPad.addEventListener('touchmove', e => {
  e.preventDefault();
  stopAutoTour();
  camAnim = null;
  const rect = touchPad.getBoundingClientRect();
  const t = e.touches[0];
  let dx = t.clientX - (rect.left + rect.width / 2);
  let dy = t.clientY - (rect.top + rect.height / 2);
  const mag = Math.hypot(dx, dy);
  const maxR = 32;
  if (mag > maxR) { dx = dx / mag * maxR; dy = dy / mag * maxR; }
  touchKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchMove.x = dx / maxR;
  touchMove.y = dy / maxR;
});
touchPad.addEventListener('touchend', () => {
  touchKnob.style.transform = '';
  touchMove.x = 0; touchMove.y = 0;
});

// Raycasting Click on Doors, Sliding Pocket Door & Switchboards
const raycaster = new THREE.Raycaster();
const ptr = new THREE.Vector2();
renderer.domElement.addEventListener('click', e => {
  if (dragMoved > 6) return;
  ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
  ptr.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(ptr, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const h of hits) {
    const u = h.object.userData;
    if (u.doorObj) {
      u.doorObj.isOpen = !u.doorObj.isOpen;
      showToast(`${u.doorObj.label}: ${u.doorObj.isOpen ? 'Open' : 'Closed'}`);
      setTimeout(() => { renderer.shadowMap.needsUpdate = true; }, 420);
      return;
    }
    if (u.isSlidingDoor) { toggleSliding(); return; }
    if (u.isSwitchboard) { toggleLights(); return; }
    if (h.distance > 16) break;
  }
});

function toggleNearestDoor() {
  const cx = camera.position.x / FT + PLOT_W * 0.5;
  const cz = camera.position.z / FT + PLOT_D * 0.5;
  let best = null, bestD = 9;
  for (const d of arch.doors) {
    const dd = Math.hypot(d.xFt - cx, d.zFt - cz);
    if (dd < bestD) { bestD = dd; best = d; }
  }
  if (best) {
    best.isOpen = !best.isOpen;
    showToast(`${best.label}: ${best.isOpen ? 'Open' : 'Closed'}`);
  } else {
    toggleSliding();
  }
}

function getGroundHeightFt(xFt, zFt, curEyeYFt) {
  if (curEyeYFt > 14.5) {
    if (xFt >= 4.5 && xFt <= 18.5 && zFt >= 35.0 && zFt <= 39.0) {
      const t = THREE.MathUtils.clamp((xFt - 8.0) / 10.0, 0, 1);
      return GF_FLOOR_Y + (FF_FLOOR_Y - GF_FLOOR_Y) * (0.5 + 0.5 * t);
    }
    return FF_FLOOR_Y;
  }
  if (xFt >= 4.5 && xFt <= 18.0 && zFt >= 39.0 && zFt <= 42.8) {
    const t = THREE.MathUtils.clamp((18.0 - xFt) / 10.0, 0, 1);
    return GF_FLOOR_Y + (FF_FLOOR_Y - GF_FLOOR_Y) * 0.5 * t;
  }
  if (xFt >= 4.5 && xFt <= 8.2 && zFt >= 35.0 && zFt <= 42.8) {
    return GF_FLOOR_Y + (FF_FLOOR_Y - GF_FLOOR_Y) * 0.5;
  }
  if (xFt > 8.2 && xFt <= 18.0 && zFt >= 35.0 && zFt <= 39.0) {
    const t = THREE.MathUtils.clamp((xFt - 8.2) / 9.8, 0, 1);
    return GF_FLOOR_Y + (FF_FLOOR_Y - GF_FLOOR_Y) * (0.5 + 0.5 * t);
  }
  if (xFt >= 4.0 && xFt <= 38.0 && zFt >= 3.5 && zFt <= 69.5) {
    if (xFt >= 31.1 && xFt <= 37.5 && zFt >= 37.9 && zFt <= 44.5) return GF_FLOOR_Y + 1.44;
    return GF_FLOOR_Y;
  }
  if (xFt >= 22.0 && xFt <= 36.2 && zFt >= 69.5 && zFt <= 79.2) return 1.5;
  return 0.2;
}

// ===========================================================================
// UI WIRING
// ===========================================================================
document.getElementById('btn-orbit').addEventListener('click', () => setMode('orbit'));
document.getElementById('btn-walk').addEventListener('click', () => setMode('walk'));
document.getElementById('btn-tour').addEventListener('click', toggleAutoTour);
document.querySelectorAll('.time-btn').forEach(b => b.addEventListener('click', () => setTimeOfDay(b.dataset.time)));
document.querySelectorAll('[data-floor]').forEach(b => b.addEventListener('click', () => setFloorMode(b.dataset.floor)));

const panel = document.getElementById('controls-panel');
panel.classList.add('collapsed');
document.getElementById('btn-settings').addEventListener('click', () => panel.classList.toggle('collapsed'));
document.getElementById('close-panel').addEventListener('click', () => panel.classList.add('collapsed'));

document.getElementById('tog-doors').addEventListener('click', () => toggleDoors());
document.getElementById('tog-sliding').addEventListener('click', () => toggleSliding());
document.getElementById('tog-lights').addEventListener('click', () => toggleLights());
document.getElementById('tog-fans').addEventListener('click', () => {
  state.fansOn = !state.fansOn;
  const b = document.getElementById('badge-fans');
  b.textContent = state.fansOn ? 'On' : 'Off';
  b.classList.toggle('on', state.fansOn);
});
document.getElementById('tog-fountain').addEventListener('click', () => {
  state.fountainOn = !state.fountainOn;
  const b = document.getElementById('badge-fountain');
  b.textContent = state.fountainOn ? 'On' : 'Off';
  b.classList.toggle('on', state.fountainOn);
});
document.getElementById('tog-labels').addEventListener('click', () => {
  state.showLabels = !state.showLabels;
  const b = document.getElementById('badge-labels');
  b.textContent = state.showLabels ? 'On' : 'Off';
  b.classList.toggle('on', state.showLabels);
});
document.getElementById('walk-speed').addEventListener('input', e => {
  state.walkSpeed = parseFloat(e.target.value);
});

const roomList = document.getElementById('room-list');
document.getElementById('room-nav-toggle').addEventListener('click', () => roomList.classList.toggle('collapsed'));
document.querySelectorAll('.room-btn').forEach(b => {
  b.addEventListener('click', () => {
    goToRoom(b.dataset.room, false);
    if (window.innerWidth < 720) roomList.classList.add('collapsed');
  });
});

document.getElementById('walk-go-gf').addEventListener('click', () => {
  camera.position.y = fy(GF_FLOOR_Y + 5.2);
  state.minimapFloor = 'gf';
  rebuildMiniMapCache();
  document.getElementById('walk-go-gf').classList.add('active');
  document.getElementById('walk-go-ff').classList.remove('active');
});
document.getElementById('walk-go-ff').addEventListener('click', () => {
  camera.position.y = fy(FF_FLOOR_Y + 5.2);
  state.minimapFloor = 'ff';
  rebuildMiniMapCache();
  document.getElementById('walk-go-ff').classList.add('active');
  document.getElementById('walk-go-gf').classList.remove('active');
});

document.getElementById('minimap-toggle').addEventListener('click', () => {
  state.minimapFloor = state.minimapFloor === 'gf' ? 'ff' : 'gf';
  document.getElementById('minimap-floor-label').textContent = `${state.minimapFloor.toUpperCase()} · PLAN.dxf`;
  rebuildMiniMapCache();
});
mmCanvas.addEventListener('click', e => {
  stopAutoTour();
  const rect = mmCanvas.getBoundingClientRect();
  const u = (e.clientX - rect.left) / rect.width;
  const v = (e.clientY - rect.top) / rect.height;
  const xFt = u * PLOT_W;
  const zFt = v * PLOT_D;
  const floorY = state.minimapFloor === 'ff' ? FF_FLOOR_Y : GF_FLOOR_Y;
  camera.position.set(fx(xFt), fy(floorY + 5.2), fz(zFt));
  if (state.mode !== 'walk') setMode('walk');
  showToast(`Walk-In at (${xFt.toFixed(0)}′, ${zFt.toFixed(0)}′)`);
});

// FAST cached mini-map blit (zero path redraw!)
const _tmpDir = new THREE.Vector3();
function drawMiniMap() {
  const w = mmCanvas.width, h = mmCanvas.height;
  mmCtx.drawImage(mmBg, 0, 0);

  const camXFt = camera.position.x / FT + PLOT_W * 0.5;
  const camZFt = camera.position.z / FT + PLOT_D * 0.5;
  const px = (camXFt / PLOT_W) * w;
  const py = (camZFt / PLOT_D) * h;

  camera.getWorldDirection(_tmpDir);
  const ang = Math.atan2(_tmpDir.z, _tmpDir.x);
  mmCtx.fillStyle = 'rgba(229, 169, 76, 0.3)';
  mmCtx.beginPath();
  mmCtx.moveTo(px, py);
  mmCtx.arc(px, py, 20, ang - 0.5, ang + 0.5);
  mmCtx.closePath();
  mmCtx.fill();

  mmCtx.fillStyle = '#e5a94c';
  mmCtx.beginPath();
  mmCtx.arc(px, py, 4, 0, Math.PI * 2);
  mmCtx.fill();
  mmCtx.strokeStyle = '#fff';
  mmCtx.lineWidth = 1.2;
  mmCtx.stroke();
}

// ===========================================================================
// ULTRA-SMOOTH 60 FPS ANIMATION LOOP
// ===========================================================================
const clock = new THREE.Clock();
let lastTime = 0;
let frameCount = 0;
const _proj = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _flatEuler = new THREE.Euler(0, 0, 0);

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  const dt = Math.min(elapsed - lastTime, 0.05);
  lastTime = elapsed;
  frameCount++;

  // Smooth Camera Glide (room teleport OR Auto Tour!)
  if (camAnim) {
    camAnim.t += dt * (camAnim.speed || 1.1);
    const k = Math.min(camAnim.t, 1);
    // Quintic smoothstep for ultra-creamy architectural drone glide
    const s = k * k * k * (k * (k * 6 - 15) + 10);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, s);
    orbit.target.lerpVectors(camAnim.startTgt, camAnim.endTgt, s);
    if (state.mode === 'walk') {
      camera.lookAt(orbit.target);
      camera.getWorldDirection(_tmpDir);
      state.curYaw = state.targetYaw = Math.atan2(-_tmpDir.x, -_tmpDir.z);
      state.curPitch = state.targetPitch = Math.asin(THREE.MathUtils.clamp(_tmpDir.y, -0.9, 0.9));
    }
    if (k >= 1) camAnim = null;
  } else if (state.tourActive) {
    state.tourWait += dt;
    if (state.tourWait > 1.8) {
      state.tourWait = 0;
      state.tourIdx = (state.tourIdx + 1) % TOUR_STOPS.length;
      const stopKey = TOUR_STOPS[state.tourIdx];
      flyToRoom(stopKey, 0.55);
      showToast(ROOMS[stopKey].name);
    }
  }

  // First-Person Walk-In Movement with silky exponential damping!
  if (state.mode === 'walk' && !camAnim) {
    const lookSmooth = 1 - Math.exp(-14 * dt);
    state.curYaw += (state.targetYaw - state.curYaw) * lookSmooth;
    state.curPitch += (state.targetPitch - state.curPitch) * lookSmooth;
    _euler.set(state.curPitch, state.curYaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(_euler);

    _flatEuler.set(0, state.curYaw, 0);
    _fwd.set(0, 0, -1).applyEuler(_flatEuler).normalize();
    _right.set(1, 0, 0).applyEuler(_flatEuler).normalize();

    let mv = 0, st = 0;
    if (keys['KeyW'] || keys['ArrowUp']) mv += 1;
    if (keys['KeyS'] || keys['ArrowDown']) mv -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) st += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) st -= 1;
    mv -= touchMove.y;
    st += touchMove.x;

    const spd = state.walkSpeed * (keys['ShiftLeft'] ? 1.65 : 1.0);
    const desX = (_fwd.x * mv + _right.x * st) * spd;
    const desZ = (_fwd.z * mv + _right.z * st) * spd;
    const moveSmooth = 1 - Math.exp(-9.5 * dt);
    state.velX += (desX - state.velX) * moveSmooth;
    state.velZ += (desZ - state.velZ) * moveSmooth;

    camera.position.x += state.velX * dt;
    camera.position.z += state.velZ * dt;

    // Gentle natural head-bob while gliding
    const curSpeed = Math.hypot(state.velX, state.velZ);
    if (curSpeed > 0.25) state.bobPhase += dt * (5.2 + curSpeed * 0.9);
    const bobOffset = curSpeed > 0.25 ? Math.sin(state.bobPhase) * 0.028 * Math.min(curSpeed / 2.5, 1) : 0;

    if (keys['KeyE']) camera.position.y += 2.6 * dt;
    if (keys['KeyQ']) camera.position.y -= 2.6 * dt;
    if (!keys['KeyE'] && !keys['KeyQ']) {
      const xFt = camera.position.x / FT + PLOT_W * 0.5;
      const zFt = camera.position.z / FT + PLOT_D * 0.5;
      const curYFt = camera.position.y / FT;
      const targetEye = fy(getGroundHeightFt(xFt, zFt, curYFt) + 5.2) + bobOffset;
      camera.position.y += (targetEye - camera.position.y) * (1 - Math.exp(-7 * dt));
    }

    const onFF = camera.position.y / FT > 14.5;
    document.getElementById('walk-go-gf').classList.toggle('active', !onFF);
    document.getElementById('walk-go-ff').classList.toggle('active', onFF);
  } else if (state.mode === 'orbit') {
    orbit.update();
  }

  // Smoothly trail warm local light slightly in front of camera
  camera.getWorldDirection(_tmpDir);
  followLight.position.x += (camera.position.x + _tmpDir.x * 1.4 - followLight.position.x) * Math.min(1, dt * 6);
  followLight.position.y += (camera.position.y + 0.65 - followLight.position.y) * Math.min(1, dt * 6);
  followLight.position.z += (camera.position.z + _tmpDir.z * 1.4 - followLight.position.z) * Math.min(1, dt * 6);

  // Hinged Doors + Sliding Pocket Door
  for (const d of arch.doors) {
    const tgt = d.isOpen ? d.openRotY : d.baseRotY;
    if (Math.abs(tgt - d.curRotY) > 0.002) {
      d.curRotY += (tgt - d.curRotY) * Math.min(1, dt * 7.5);
      d.pivot.rotation.y = d.curRotY;
    }
  }
  const sd = arch.slidingDoor;
  if (sd) {
    const tgtZ = sd.isOpen ? sd.openZ : sd.closeZ;
    if (Math.abs(tgtZ - sd.curZ) > 0.002) {
      sd.curZ += (tgtZ - sd.curZ) * Math.min(1, dt * 6.0);
      sd.group.position.z = sd.curZ;
    }
  }

  // Spinning Ceiling Fans
  if (state.fansOn) {
    for (let i = 0; i < ints.fans.length; i++) ints.fans[i].rotation.y += dt * 7.2;
  }

  // Swaying Palms & Shade Trees (gentle)
  for (let i = 0; i < greenery.swayCrowns.length; i++) {
    const p = greenery.swayCrowns[i];
    const ph = p.userData.phase;
    p.userData.crown.rotation.z = Math.sin(elapsed * 0.85 + ph) * 0.022;
    p.userData.crown.rotation.x = Math.cos(elapsed * 0.65 + ph) * 0.015;
  }

  // Fountain Water Arcs
  for (let i = 0; i < arch.fountainDrops.length; i++) {
    const drop = arch.fountainDrops[i];
    drop.visible = state.fountainOn;
    if (!state.fountainOn) continue;
    const u = drop.userData;
    const t = (elapsed * 1.15 + u.phase) % 1;
    const r = t * 2.5;
    const h = 4.65 - 3.4 * t * t + Math.sin(t * Math.PI) * 1.0;
    drop.position.set(fx(u.xFt + Math.cos(u.angle) * r), fy(h), fz(u.zFt + Math.sin(u.angle) * r));
  }

  // Flickering Brass Pooja Diya Flames
  for (let i = 0; i < ints.diyaFlames.length; i++) {
    ints.diyaFlames[i].scale.y = 0.88 + Math.sin(elapsed * 11 + i * 2.1) * 0.14;
  }

  // Update GPU-accelerated 3D Room Labels (throttled to every 2nd frame for ultra smooth perf)
  if (frameCount % 2 === 0) {
    const showLbls = state.showLabels && state.mode === 'orbit' && !state.tourActive;
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < labelEls.length; i++) {
      const item = labelEls[i];
      const { def, el } = item;
      const visFloor =
        def.floor === 'site' ||
        (def.floor === 'gf' && state.floorMode !== 'ff') ||
        (def.floor === 'ff' && (state.floorMode === 'ff' || state.floorMode === 'shell'));
      if (!showLbls || !visFloor) {
        if (item.lastVis !== false) { el.style.opacity = '0'; item.lastVis = false; }
        continue;
      }
      _proj.set(fx(def.x), fy(def.y), fz(def.z)).project(camera);
      if (_proj.z > 1 || _proj.x < -1.08 || _proj.x > 1.08 || _proj.y < -1.08 || _proj.y > 1.08) {
        if (item.lastVis !== false) { el.style.opacity = '0'; item.lastVis = false; }
      } else {
        const px = (_proj.x * 0.5 + 0.5) * W;
        const py = (-_proj.y * 0.5 + 0.5) * H;
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
        if (item.lastVis !== true) { el.style.opacity = '1'; item.lastVis = true; }
      }
    }
    drawMiniMap();
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
