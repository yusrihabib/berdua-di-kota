import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// ============================================================================
// 1. RENDERER, SCENE, CAMERA & LIGHTING
// ============================================================================
const canvas = document.getElementById('glcanvas');
const stageEl = document.getElementById('stage');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#87ceeb');
scene.fog = new THREE.FogExp2('#87ceeb', 0.0068);

const camera = new THREE.PerspectiveCamera(56, 390 / 844, 0.2, 220);

const hemiLight = new THREE.HemisphereLight('#e0f2fe', '#4d7c3f', 1.15);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff7ed', 2.0);
sunLight.position.set(32, 48, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 140;
sunLight.shadow.camera.left = -52;
sunLight.shadow.camera.right = 52;
sunLight.shadow.camera.top = 52;
sunLight.shadow.camera.bottom = -52;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// ============================================================================
// 2. WORLD GROUND, ROADS & COLLISION SYSTEM
// ============================================================================
const WORLD_LIMIT = 58;
const colliders = []; // { minX, maxX, minZ, maxZ }

function addBoxGeo(w, h, d, color, x, y, z, receive = true, cast = false) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.04 })
  );
  mesh.position.set(x, y, z);
  mesh.receiveShadow = receive;
  mesh.castShadow = cast;
  scene.add(mesh);
  return mesh;
}

// Tropical grass ground
addBoxGeo(160, 0.4, 160, '#558b46', 0, -0.2, 0, true, false);

// Main Asphalt Crossroads (North-South x=0, East-West z=0)
addBoxGeo(9.6, 0.05, 124, '#334155', 0, 0.015, 0, true, false);
addBoxGeo(124, 0.05, 9.6, '#334155', 0, 0.015, 0, true, false);

// Sidewalks
for (const s of [-5.8, 5.8]) {
  addBoxGeo(1.8, 0.1, 52, '#cbd5e1', s, 0.04, -32, true, false);
  addBoxGeo(1.8, 0.1, 52, '#cbd5e1', s, 0.04, 32, true, false);
  addBoxGeo(52, 0.1, 1.8, '#cbd5e1', -32, 0.04, s, true, false);
  addBoxGeo(52, 0.1, 1.8, '#cbd5e1', 32, 0.04, s, true, false);
}

// White lane dashes & zebra crossings
const dashMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
for (let i = -52; i <= 52; i += 6) {
  if (Math.abs(i) < 7) continue;
  const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 2.6), dashMat);
  d1.position.set(0, 0.045, i);
  scene.add(d1);
  const d2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.22), dashMat);
  d2.position.set(i, 0.045, 0);
  scene.add(d2);
}
for (let z = -3.6; z <= 3.6; z += 1.2) {
  for (const x of [-6.2, 6.2]) {
    const zb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 0.5), dashMat);
    zb.position.set(x, 0.046, z);
    scene.add(zb);
  }
  for (const zx of [-6.2, 6.2]) {
    const zb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 2.0), dashMat);
    zb.position.set(z, 0.046, zx);
    scene.add(zb);
  }
}

// Zone courtyard pads
addBoxGeo(20, 0.08, 18, '#d6d3d1', -18, 0.03, -18); // Rumah Kontrakan
addBoxGeo(26, 0.08, 24, '#e2e8f0', 22, 0.03, -20);  // Sekolah SMP & Kantin
addBoxGeo(24, 0.08, 18, '#cbd5e1', -19, 0.03, 18);  // Warung & Minimarket
addBoxGeo(18, 0.08, 16, '#d6d3d1', 18, 0.03, 18);   // Kedai Kopi
addBoxGeo(26, 0.08, 20, '#94a3b8', 22, 0.03, 39);   // SPBU

// Red-White Indonesian Flagpole at Sekolah SMP courtyard
const pole = new THREE.Mesh(
  new THREE.CylinderGeometry(0.08, 0.1, 7.5, 10),
  new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.6, roughness: 0.3 })
);
pole.position.set(20.5, 3.75, -17);
pole.castShadow = true;
scene.add(pole);
colliders.push({ minX: 20.1, maxX: 20.9, minZ: -17.4, maxZ: -16.6 });

const flagGroup = new THREE.Group();
flagGroup.position.set(20.5, 6.9, -17);
const flagRed = new THREE.Mesh(
  new THREE.BoxGeometry(1.9, 0.55, 0.06),
  new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.7 })
);
flagRed.position.set(1.0, 0.28, 0);
const flagWhite = new THREE.Mesh(
  new THREE.BoxGeometry(1.9, 0.55, 0.06),
  new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 })
);
flagWhite.position.set(1.0, -0.27, 0);
flagGroup.add(flagRed, flagWhite);
scene.add(flagGroup);

// SMP Gate Archway Sign (compact procedural accent complementing shophouse & warung)
addBoxGeo(0.5, 3.4, 0.5, '#1d4ed8', 11.2, 1.7, -8.5, true, true);
addBoxGeo(0.5, 3.4, 0.5, '#1d4ed8', 17.8, 1.7, -8.5, true, true);
addBoxGeo(7.2, 0.85, 0.55, '#2563eb', 14.5, 3.55, -8.5, true, true);
colliders.push({ minX: 10.8, maxX: 11.6, minZ: -8.9, maxZ: -8.1 });
colliders.push({ minX: 17.4, maxX: 18.2, minZ: -8.9, maxZ: -8.1 });

// ============================================================================
// 3. ZONES, STATE, ENTITIES
// ============================================================================
const ZONES = [
  { id: 'rumah',  name: 'Rumah Kontrakan',     sub: 'Tidur, makan & ganti baju',        x: -16,  z: -11.5, color: '#f59e0b' },
  { id: 'kantin', name: 'Sekolah SMP & Kantin', sub: 'Kantin jajanan & antar-jemput',   x: 14.5, z: -12.0, color: '#3b82f6' },
  { id: 'warung', name: 'Warung & Minimarket',  sub: 'Beli stok kantin, galon & gas',   x: -15,  z: 11.8,  color: '#10b981' },
  { id: 'kopi',   name: 'Kopi Tuku',            sub: 'Order ojol & nongkrong sore',     x: 18.5, z: 11.8,  color: '#d97706' },
  { id: 'spbu',   name: 'SPBU & Jalan Kota',    sub: 'Isi bensin motor',                x: 13.5, z: 38.5,  color: '#ef4444' },
];

const state = {
  ready: false,
  activeRole: 'cowok', // 'cowok' | 'cewek'
  money: 150000,
  energy: 92,
  love: 85,
  fuel: 88,
  timeMinutes: 7 * 60 + 30,
  timePreset: 0,
  gpsTargetId: 'kantin',
  riding: false,
  partnerOnBike: false,
  heartTimer: 0,
};

const chars = {
  cowok: {
    x: -14.8, y: 0, z: -11.4, yaw: 1.35, speed: 0,
    root: new THREE.Group(),
    mixer: null,
    actions: {},
    currentAnim: '',
    talkTimer: 0,
    label: 'Cowok (Ojol)',
  },
  cewek: {
    x: -16.8, y: 0, z: -12.0, yaw: 1.25, speed: 0,
    root: new THREE.Group(),
    mixer: null,
    actions: {},
    currentAnim: '',
    talkTimer: 0,
    label: 'Cewek (Kantin)',
  },
};
scene.add(chars.cowok.root, chars.cewek.root);

const bike = {
  x: -11.8, y: 0.08, z: -11.2, yaw: 1.55,
  speed: 0, lean: 0,
  root: new THREE.Group(),
  visual: new THREE.Group(),
  wheels: [],
  deliveryBag: null,
};
bike.root.add(bike.visual);
scene.add(bike.root);

const partnerAI = {
  targetX: -16.8,
  targetZ: -12.0,
  mode: 'idle', // 'idle' | 'follow'
};

// Live moving angkot traffic
const trafficCars = [];

// Floating GPS beacon + floating heart mesh
const beaconGroup = new THREE.Group();
const beaconRing = new THREE.Mesh(
  new THREE.RingGeometry(0.9, 1.35, 24),
  new THREE.MeshBasicMaterial({ color: '#3b82f6', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
);
beaconRing.rotation.x = -Math.PI / 2;
beaconRing.position.y = 0.1;
const beaconDiamond = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.42),
  new THREE.MeshStandardMaterial({ color: '#3b82f6', emissive: '#3b82f6', emissiveIntensity: 0.7 })
);
beaconDiamond.position.y = 3.2;
beaconGroup.add(beaconRing, beaconDiamond);
scene.add(beaconGroup);

const heartMesh = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.26),
  new THREE.MeshStandardMaterial({ color: '#f43f5e', emissive: '#f43f5e', emissiveIntensity: 0.85 })
);
heartMesh.visible = false;
scene.add(heartMesh);

// Camera (GTA Third-Person Portrait)
const cam = {
  yaw: 1.32,
  pitch: 0.34,
  dist: 6.8,
  target: new THREE.Vector3(-14.8, 1.4, -11.4),
  dragging: false,
  dragId: null,
  lastX: 0,
  lastY: 0,
  idleSinceDrag: 5,
};

// ============================================================================
// 4. LOAD ALL 23 REAL GLB ASSETS FROM asia-3d-assets
// ============================================================================
const loader = new GLTFLoader();
const ASSET_LIST = [
  ['ojol_rider', 'ojol_rider.glb'],
  ['cewek', 'civil_servant_woman.glb'],
  ['motor', 'underbone_motorcycle_lod2.glb'],
  ['angkot', 'angkot_lod2.glb'],
  ['kampung_house', 'kampung_house_lod2.glb'],
  ['warung', 'warung_lod2.glb'],
  ['minimarket', 'minimarket_lod2.glb'],
  ['kopi_tuku', 'kopi_tuku_lod2.glb'],
  ['fuel_station', 'fuel_station_lod2.glb'],
  ['shophouse', 'shophouse_lod2.glb'],
  ['coconut_palm', 'coconut_palm_lod2.glb'],
  ['banana_plant', 'banana_plant_lod2.glb'],
  ['traffic_light', 'traffic_light_lod2.glb'],
  ['water_gallon', 'water_gallon_lod2.glb'],
  ['gas_cylinder', 'gas_cylinder_lod2.glb'],
  ['noodle_cup', 'instant_noodle_cup_lod2.glb'],
  ['iced_tea', 'iced_tea_glass_lod2.glb'],
  ['tea_bottle', 'tea_bottle_lod2.glb'],
  ['chili_sauce', 'chili_sauce_lod2.glb'],
  ['store_shelf', 'store_shelf_lod2.glb'],
  ['plastic_chair', 'plastic_chair_lod2.glb'],
  ['plastic_stool', 'plastic_stool_lod2.glb'],
  ['delivery_bag', 'delivery_bag_lod2.glb'],
];

const loadedGltfs = {};

function prepareShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material && child.material.map) {
        child.material.map.colorSpace = THREE.SRGBColorSpace;
      }
    }
  });
}

function normalizeModel(obj, centerXZ = true) {
  const wrapper = new THREE.Group();
  wrapper.add(obj);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (centerXZ) {
    const cx = (box.min.x + box.max.x) * 0.5;
    const cz = (box.min.z + box.max.z) * 0.5;
    obj.position.x -= cx;
    obj.position.z -= cz;
  }
  obj.position.y -= box.min.y;
  return wrapper;
}

function placeStatic(key, x, z, rotY = 0, scale = 1, collide = false, shrinkCollider = 0.25, y = 0) {
  const gltf = loadedGltfs[key];
  if (!gltf) return null;
  const clone = gltf.scene.clone(true);
  prepareShadows(clone);
  const wrapped = normalizeModel(clone, true);
  wrapped.scale.setScalar(scale);
  wrapped.rotation.y = rotY;
  wrapped.position.set(x, y, z);
  scene.add(wrapped);

  if (collide) {
    wrapped.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(wrapped);
    colliders.push({
      minX: box.min.x + shrinkCollider,
      maxX: box.max.x - shrinkCollider,
      minZ: box.min.z + shrinkCollider,
      maxZ: box.max.z - shrinkCollider,
    });
  }
  return wrapped;
}

function setupCharacter(charObj, gltfKey) {
  const gltf = loadedGltfs[gltfKey];
  if (!gltf) return;
  const model = gltf.scene;
  prepareShadows(model);
  const wrapped = normalizeModel(model, true);
  charObj.root.add(wrapped);
  charObj.modelWrap = wrapped;

  if (gltf.animations && gltf.animations.length > 0) {
    charObj.mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      charObj.actions[clip.name.toLowerCase()] = charObj.mixer.clipAction(clip);
    }
    playAnim(charObj, 'idle');
  }
}

function playAnim(charObj, name) {
  if (!charObj.mixer) return;
  const key = charObj.actions[name] ? name : 'idle';
  if (charObj.currentAnim === key || !charObj.actions[key]) return;
  const next = charObj.actions[key];
  const prev = charObj.actions[charObj.currentAnim];
  next.reset().play();
  if (prev) prev.crossFadeTo(next, 0.2, false);
  charObj.currentAnim = key;
}

function buildCityWithRealAssets() {
  // 1. Characters
  setupCharacter(chars.cowok, 'ojol_rider');
  setupCharacter(chars.cewek, 'cewek');
  // Share identical Rocketbox 'sit' animation clip so female partner sits naturally when riding boncengan!
  const sitClip = loadedGltfs.ojol_rider?.animations?.find((c) => c.name.toLowerCase() === 'sit');
  if (sitClip && chars.cewek.mixer && !chars.cewek.actions.sit) {
    chars.cewek.actions.sit = chars.cewek.mixer.clipAction(sitClip.clone());
  }

  // 2. Real 3D Motorcycle + Delivery Bag
  const motorScene = loadedGltfs.motor.scene;
  prepareShadows(motorScene);
  motorScene.traverse((n) => {
    const nm = (n.name || '').toLowerCase();
    if (nm.includes('wheel')) bike.wheels.push(n);
  });
  const motorWrap = normalizeModel(motorScene, true);
  bike.visual.add(motorWrap);

  const bagClone = loadedGltfs.delivery_bag.scene.clone(true);
  prepareShadows(bagClone);
  const bagWrap = normalizeModel(bagClone, true);
  bagWrap.scale.setScalar(0.85);
  bagWrap.position.set(0, 0.82, -0.66);
  bike.visual.add(bagWrap);
  bike.deliveryBag = bagWrap;

  // 3. ZONA 1 — Rumah Kontrakan Berdua (NW)
  placeStatic('kampung_house', -19.5, -20.5, 0, 1, true, 0.45);
  placeStatic('plastic_chair', -16.5, -14.2, 0.3, 1, false);
  placeStatic('plastic_chair', -15.3, -14.2, -0.3, 1, false);
  placeStatic('water_gallon', -13.8, -14.5, 0, 1.15, false);
  placeStatic('gas_cylinder', -13.2, -14.5, 0, 1.15, false);

  // 4. ZONA 2 — Sekolah SMP & Kantin (NE)
  placeStatic('shophouse', 22.0, -26.5, 0, 0.9, true, 0.4);
  placeStatic('shophouse', 26.8, -26.5, 0, 0.9, true, 0.4);
  // Kantin SMP (Warung real 3D + jajanan SMP props!)
  placeStatic('warung', 14.5, -15.6, 0, 1.05, true, 0.35);
  placeStatic('store_shelf', 11.6, -15.0, Math.PI / 2, 1.0, true, 0.1);
  placeStatic('plastic_stool', 13.3, -12.6, 0, 1, false);
  placeStatic('plastic_stool', 14.5, -12.6, 0, 1, false);
  placeStatic('plastic_stool', 15.7, -12.6, 0, 1, false);
  // Real 3D canteen items placed on counter / shelf (slightly scaled for phone visibility)
  placeStatic('water_gallon', 12.6, -13.6, 0, 1.2, false, 0, 0.85);
  placeStatic('gas_cylinder', 12.1, -14.0, 0, 1.2, false, 0, 0.05);
  placeStatic('noodle_cup', 13.6, -13.6, 0, 1.8, false, 0, 0.92);
  placeStatic('noodle_cup', 13.9, -13.6, 0.5, 1.8, false, 0, 0.92);
  placeStatic('iced_tea', 14.4, -13.6, 0, 1.7, false, 0, 0.92);
  placeStatic('tea_bottle', 14.8, -13.6, 0, 1.7, false, 0, 0.92);
  placeStatic('chili_sauce', 15.2, -13.6, 0, 1.7, false, 0, 0.92);
  // Colorful low-poly gorengan tray & hanging ciki strips right at Kantin SMP
  addBoxGeo(0.95, 0.16, 0.55, '#d97706', 15.9, 0.96, -13.6, false, true);
  for (let i = 0; i < 4; i++) {
    const cikiColors = ['#ef4444', '#facc15', '#22c55e', '#f97316'];
    addBoxGeo(0.22, 0.72, 0.12, cikiColors[i], 13.1 + i * 0.35, 2.05, -13.45, false, true);
  }

  // 5. ZONA 3 — Warung & Minimarket (SW)
  placeStatic('minimarket', -23.0, 20.5, Math.PI, 1.0, true, 0.45);
  placeStatic('warung', -11.8, 17.5, Math.PI, 1.0, true, 0.35);
  placeStatic('water_gallon', -13.8, 15.0, 0, 1.15, false);
  placeStatic('gas_cylinder', -13.2, 15.0, 0, 1.15, false);

  // 6. ZONA 4 — Kopi Tuku (SE)
  placeStatic('kopi_tuku', 19.0, 19.5, Math.PI, 1.0, true, 0.4);
  placeStatic('plastic_chair', 16.2, 13.5, 0.4, 1, false);
  placeStatic('plastic_chair', 17.4, 13.5, -0.4, 1, false);
  placeStatic('plastic_chair', 20.4, 13.5, 0.4, 1, false);
  placeStatic('plastic_chair', 21.6, 13.5, -0.4, 1, false);

  // 7. ZONA 5 — SPBU & Area Ruko
  placeStatic('fuel_station', 22.5, 40.0, -Math.PI / 2, 1.0, true, 0.5);
  placeStatic('shophouse', -20.0, -39.0, 0, 0.95, true, 0.4);
  placeStatic('shophouse', -20.0, 39.0, Math.PI, 0.95, true, 0.4);

  // 8. Street & Tropical Nature
  placeStatic('traffic_light', -6.8, -6.8, 0, 1.0, false);
  placeStatic('traffic_light', 6.8, 6.8, Math.PI, 1.0, false);

  const palms = [[-9.5, -16.8], [9.8, -10.0], [-9.5, 10.5], [9.8, 10.5], [-31, -16], [33, -12], [-31, 16], [33, 24]];
  for (const [px, pz] of palms) {
    placeStatic('coconut_palm', px, pz, px * 0.7, 0.85, false);
    colliders.push({ minX: px - 0.55, maxX: px + 0.55, minZ: pz - 0.55, maxZ: pz + 0.55 });
  }
  const bananas = [[-25, -15], [-10, -24], [28, -14], [11, 22], [-10, 25]];
  for (const [bx, bz] of bananas) {
    placeStatic('banana_plant', bx, bz, bz * 0.5, 0.8, false);
  }

  // 9. Live Moving Angkot Traffic (2 angkot cruising!)
  const angkotConfigs = [
    { axis: 'z', lane: 2.3, pos: -38, dir: 1, speed: 5.5 },
    { axis: 'x', lane: -2.3, pos: 38, dir: -1, speed: 5.0 },
  ];
  for (const cfg of angkotConfigs) {
    const clone = loadedGltfs.angkot.scene.clone(true);
    prepareShadows(clone);
    const wheels = [];
    clone.traverse((n) => { if ((n.name || '').toLowerCase().includes('wheel')) wheels.push(n); });
    const wrap = normalizeModel(clone, true);
    scene.add(wrap);
    trafficCars.push({ ...cfg, root: wrap, wheels });
  }
}

async function loadAllAssets() {
  const statusEl = document.getElementById('load-status');
  const barEl = document.getElementById('load-bar');
  const pctEl = document.getElementById('load-pct');
  let done = 0;

  await Promise.all(
    ASSET_LIST.map(([key, file]) =>
      new Promise((resolve) => {
        loader.load(
          `./models/${file}`,
          (gltf) => {
            loadedGltfs[key] = gltf;
            done++;
            const pct = Math.round((done / ASSET_LIST.length) * 100);
            barEl.style.width = `${pct}%`;
            pctEl.textContent = `${pct}%`;
            statusEl.textContent = `Memuat ${file} (${done}/${ASSET_LIST.length})...`;
            resolve();
          },
          undefined,
          (err) => {
            console.warn('Gagal memuat', file, err);
            done++;
            resolve();
          }
        );
      })
    )
  );

  buildCityWithRealAssets();
  state.ready = true;
  document.getElementById('loading-overlay').classList.add('hidden');
  showToast('🛵 Selamat pagi! Semua aset 3D Indonesia siap dimainkan!');
}

// ============================================================================
// 5. COLLISION HELPER (Smooth Circle-vs-AABB Sliding)
// ============================================================================
function resolveMove(ent, dx, dz, radius) {
  let nx = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, ent.x + dx));
  let nz = Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, ent.z + dz));
  for (const c of colliders) {
    if (nx + radius > c.minX && nx - radius < c.maxX && ent.z + radius > c.minZ && ent.z - radius < c.maxZ) {
      if (dx > 0) nx = c.minX - radius;
      else if (dx < 0) nx = c.maxX + radius;
    }
  }
  for (const c of colliders) {
    if (nx + radius > c.minX && nx - radius < c.maxX && nz + radius > c.minZ && nz - radius < c.maxZ) {
      if (dz > 0) nz = c.minZ - radius;
      else if (dz < 0) nz = c.maxZ + radius;
    }
  }
  ent.x = nx;
  ent.z = nz;
}

// ============================================================================
// 6. MULTI-TOUCH MOBILE CONTROLS + KEYBOARD FALLBACK
// ============================================================================
const input = { joyX: 0, joyY: 0, gas: false, brake: false, keys: Object.create(null) };

const joyZone = document.getElementById('joy-zone');
const joyKnob = document.getElementById('joy-knob');
let joyPid = null;
const joyCenter = { x: 0, y: 0 };
const JOY_MAX = 40;

function updateJoy(clientX, clientY) {
  let dx = clientX - joyCenter.x;
  let dy = clientY - joyCenter.y;
  const len = Math.hypot(dx, dy);
  if (len > JOY_MAX) { dx = (dx / len) * JOY_MAX; dy = (dy / len) * JOY_MAX; }
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  input.joyX = Math.abs(dx) < 5 ? 0 : dx / JOY_MAX;
  input.joyY = Math.abs(dy) < 5 ? 0 : dy / JOY_MAX;
}

joyZone.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joyPid = e.pointerId;
  const r = joyZone.getBoundingClientRect();
  joyCenter.x = r.left + r.width / 2;
  joyCenter.y = r.top + r.height / 2;
  updateJoy(e.clientX, e.clientY);
});

window.addEventListener('pointermove', (e) => {
  if (e.pointerId === joyPid) updateJoy(e.clientX, e.clientY);
  if (e.pointerId === cam.dragId) {
    const dx = e.clientX - cam.lastX;
    const dy = e.clientY - cam.lastY;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
    cam.yaw -= dx * 0.0085;
    cam.pitch = Math.max(0.14, Math.min(0.85, cam.pitch + dy * 0.006));
    cam.idleSinceDrag = 0;
  }
});

function endPointer(e) {
  if (e.pointerId === joyPid) {
    joyPid = null;
    input.joyX = 0;
    input.joyY = 0;
    joyKnob.style.transform = 'translate(-50%, -50%)';
  }
  if (e.pointerId === cam.dragId) {
    cam.dragId = null;
    cam.dragging = false;
  }
}
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (cam.dragId === null) {
    cam.dragId = e.pointerId;
    cam.dragging = true;
    cam.lastX = e.clientX;
    cam.lastY = e.clientY;
  }
});

function bindHold(el, prop) {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    input[prop] = true;
    el.classList.add('pressed');
  });
  const up = () => { input[prop] = false; el.classList.remove('pressed'); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}
bindHold(document.getElementById('btn-gas'), 'gas');
bindHold(document.getElementById('btn-brake'), 'brake');

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  input.keys[k] = true;
  if (k === 'e') toggleMount();
  if (k === 'f') handleInteractOrBonceng();
  if (k === 'p') togglePhone();
});
window.addEventListener('keyup', (e) => { input.keys[e.key.toLowerCase()] = false; });

// ============================================================================
// 7. HUD, INTERACTIONS & IN-GAME SMARTPHONE
// ============================================================================
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function getActiveChar() { return chars[state.activeRole]; }
function getPartnerChar() { return chars[state.activeRole === 'cowok' ? 'cewek' : 'cowok']; }

function updateHUDStatic() {
  const roleLabel = document.getElementById('role-label');
  roleLabel.textContent = state.activeRole === 'cowok' ? '🛵 Cowok (Ojol)' : '🍱 Cewek (Kantin)';
  roleLabel.style.color = state.activeRole === 'cowok' ? '#4ade80' : '#f472b6';
  document.getElementById('money-label').textContent = state.money.toLocaleString('id-ID');
  document.getElementById('bar-energy').style.width = `${Math.round(state.energy)}%`;
  document.getElementById('bar-love').style.width = `${Math.round(state.love)}%`;
  document.getElementById('bar-fuel').style.width = `${Math.round(state.fuel)}%`;

  document.getElementById('walk-row').style.display = state.riding ? 'none' : 'flex';
  document.getElementById('drive-row').style.display = state.riding ? 'flex' : 'none';
  document.getElementById('speedo').style.display = state.riding ? 'block' : 'none';
}

function toggleMount() {
  if (!state.ready) return;
  const me = getActiveChar();
  const d = Math.hypot(me.x - bike.x, me.z - bike.z);
  if (!state.riding && d < 3.8) {
    state.riding = true;
    cam.yaw = bike.yaw;
    showToast('🛵 Naik motor! Tekan GAS & belok dengan joystick kiri.');
    updateHUDStatic();
  } else if (state.riding) {
    state.riding = false;
    bike.speed = 0;
    me.x = bike.x - Math.cos(bike.yaw) * 1.45;
    me.z = bike.z + Math.sin(bike.yaw) * 1.45;
    me.y = 0;
    if (state.partnerOnBike) {
      const p = getPartnerChar();
      state.partnerOnBike = false;
      p.x = bike.x + Math.cos(bike.yaw) * 1.45;
      p.z = bike.z - Math.sin(bike.yaw) * 1.45;
      p.y = 0;
      if (bike.deliveryBag) bike.deliveryBag.visible = true;
      showToast('👫 Turun dari motor berdua.');
    } else {
      showToast('🚶 Turun dari motor.');
    }
    updateHUDStatic();
  }
}

function toggleBonceng() {
  if (!state.riding) return;
  const p = getPartnerChar();
  if (!state.partnerOnBike) {
    if (Math.hypot(p.x - bike.x, p.z - bike.z) < 6.0) {
      state.partnerOnBike = true;
      if (bike.deliveryBag) bike.deliveryBag.visible = false;
      state.love = Math.min(100, state.love + 4);
      state.heartTimer = 2.4;
      showToast('❤️ Pasangan naik boncengan! Yuk antar ke Kantin SMP atau Kopi Tuku.');
      updateHUDStatic();
    }
  } else {
    state.partnerOnBike = false;
    if (bike.deliveryBag) bike.deliveryBag.visible = true;
    p.x = bike.x + Math.cos(bike.yaw) * 1.5;
    p.z = bike.z - Math.sin(bike.yaw) * 1.5;
    p.y = 0;
    showToast('👋 Pasangan turun dari boncengan.');
  }
}

function handleInteractOrBonceng() {
  if (state.riding) { toggleBonceng(); return; }
  const me = getActiveChar();
  const p = getPartnerChar();
  if (Math.hypot(me.x - p.x, me.z - p.z) < 3.4) {
    state.love = Math.min(100, state.love + 5);
    state.energy = Math.min(100, state.energy + 3);
    state.heartTimer = 2.6;
    me.talkTimer = 2.4;
    p.talkTimer = 2.4;
    const lines = [
      '❤️ "Semangat kerjanya ya hari ini!"',
      '❤️ "Nanti sore kita beli Kopi Tuku bareng yuk!"',
      '❤️ "Hati-hati di jalan ya, jangan ngebut!"',
    ];
    showToast(lines[Math.floor(Math.random() * lines.length)]);
    updateHUDStatic();
    return;
  }
  for (const z of ZONES) {
    if (Math.hypot(me.x - z.x, me.z - z.z) < 5.5) {
      if (z.id === 'spbu') {
        state.fuel = 100; showToast('⛽ Bensin penuh 100%!'); updateHUDStatic();
      } else if (z.id === 'rumah') {
        state.energy = 100; showToast('🏠 Istirahat di Rumah Kontrakan. Energi 100%!'); updateHUDStatic();
      } else if (z.id === 'kantin') {
        showToast('🍱 Kantin SMP! Sudah ada mi cup, es teh, saus sambal, galon & ciki!');
      } else if (z.id === 'kopi') {
        state.energy = Math.min(100, state.energy + 15);
        showToast('☕ Ngopi santai di Kopi Tuku! Energi +15%');
        updateHUDStatic();
      } else if (z.id === 'warung') {
        showToast('🛒 Warung & Minimarket — tempat beli stok kantin & galon!');
      }
    }
  }
}

function switchRole() {
  if (state.riding) toggleMount();
  state.activeRole = state.activeRole === 'cowok' ? 'cewek' : 'cowok';
  cam.yaw = getActiveChar().yaw;
  showToast(`🔄 Sekarang bermain sebagai ${getActiveChar().label}`);
  updateHUDStatic();
}

document.getElementById('btn-mount').addEventListener('click', toggleMount);
document.getElementById('btn-bonceng').addEventListener('click', toggleBonceng);
document.getElementById('btn-interact').addEventListener('click', handleInteractOrBonceng);
document.getElementById('btn-switch').addEventListener('click', switchRole);

// In-Game Smartphone
const phoneModal = document.getElementById('phone-modal');
const chatList = document.getElementById('chat-list');
const messages = [
  { who: 'partner', name: 'Sayang ❤️', text: 'Pagi mas! Aku udah siap di depan rumah, anterin ke Kantin SMP yuk 🛵' },
];

function renderChats() {
  chatList.innerHTML = messages.map((m) => `
    <div class="msg ${m.who}">
      <div class="sender">${m.name}</div>
      <div>${m.text}</div>
    </div>
  `).join('');
  chatList.scrollTop = chatList.scrollHeight;
}
renderChats();

function addMsg(who, name, text) {
  messages.push({ who, name, text });
  renderChats();
}

function togglePhone(forceTab) {
  if (!phoneModal.classList.contains('open')) {
    phoneModal.classList.add('open');
    document.getElementById('phone-dot').classList.remove('show');
    document.getElementById('phone-dot-2').classList.remove('show');
    renderMapTab();
    if (forceTab) selectPhoneTab(forceTab);
  } else {
    phoneModal.classList.remove('open');
  }
}
document.getElementById('btn-phone').addEventListener('click', () => togglePhone());
document.getElementById('btn-phone-drive').addEventListener('click', () => togglePhone());
document.getElementById('minimap-wrap').addEventListener('click', () => togglePhone('map'));
document.getElementById('btn-close-phone').addEventListener('click', () => togglePhone());

function selectPhoneTab(tab) {
  document.querySelectorAll('.phone-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  ['chat', 'map', 'opts'].forEach((t) => {
    document.getElementById('tab-' + t).style.display = t === tab ? 'flex' : 'none';
  });
}
document.querySelectorAll('.phone-tab').forEach((b) => b.addEventListener('click', () => selectPhoneTab(b.dataset.tab)));

document.querySelectorAll('.q-btn').forEach((b) => b.addEventListener('click', () => {
  const type = b.dataset.ping;
  const myName = state.activeRole === 'cowok' ? 'Kamu (Ojol)' : 'Kamu (Kantin)';
  const pName = 'Sayang ❤️';
  if (type === 'dimana') {
    addMsg('me', myName, 'Lagi di mana nih?');
    setTimeout(() => {
      const p = getPartnerChar();
      const near = ZONES.reduce((a, z) => (Math.hypot(p.x - z.x, p.z - z.z) < Math.hypot(p.x - a.x, p.z - a.z) ? z : a), ZONES[0]);
      addMsg('partner', pName, `Aku lagi di sekitar ${near.name} ya! Cek pin pink di peta 💕`);
    }, 450);
  } else if (type === 'jemput') {
    addMsg('me', myName, 'Yuk ketemuan & boncengan!');
    partnerAI.mode = 'follow';
    setTimeout(() => {
      addMsg('partner', pName, 'Oke aku jalan ke arahmu sekarang! 🛵❤️');
      showToast('💕 Pasangan berjalan mendekatimu untuk boncengan!');
    }, 450);
  } else if (type === 'titip') {
    addMsg('me', myName, 'Titip beli Tea Jus & galon di Warung dong!');
    state.gpsTargetId = 'warung';
    setTimeout(() => {
      addMsg('partner', pName, 'Siap! GPS sudah diarahkan ke Warung & Minimarket 🛒');
    }, 450);
  } else if (type === 'kangen') {
    addMsg('me', myName, 'Kangen nih ❤️');
    state.love = Math.min(100, state.love + 6);
    state.heartTimer = 2.6;
    updateHUDStatic();
    setTimeout(() => {
      addMsg('partner', pName, 'Aku juga kangen! Nanti sore ngopi di Kopi Tuku ya ☕💕');
    }, 450);
  }
}));

function renderMapTab() {
  const el = document.getElementById('tab-map');
  const me = state.riding ? bike : getActiveChar();
  const p = getPartnerChar();
  const pDist = Math.round(Math.hypot(me.x - p.x, me.z - p.z));
  let html = `
    <div class="map-card" style="border-color:#db2777;">
      <div>
        <div class="title">❤️ Posisi Pasangan (Live Pin)</div>
        <div class="sub">Jarak ${pDist}m • ${state.partnerOnBike ? 'Sedang boncengan' : 'Berjalan kaki'}</div>
      </div>
      <button class="mini-btn pink" data-gps="partner">Arahkan</button>
    </div>
  `;
  for (const z of ZONES) {
    const d = Math.round(Math.hypot(me.x - z.x, me.z - z.z));
    const active = state.gpsTargetId === z.id;
    html += `
      <div class="map-card" style="${active ? 'border-color:#38bdf8;' : ''}">
        <div>
          <div class="title">${z.name}</div>
          <div class="sub">${z.sub} • ${d}m</div>
        </div>
        <button class="mini-btn" data-gps="${z.id}">${active ? 'Aktif' : 'GPS'}</button>
      </div>
    `;
  }
  el.innerHTML = html;
  el.querySelectorAll('[data-gps]').forEach((btn) => btn.addEventListener('click', () => {
    state.gpsTargetId = btn.dataset.gps;
    togglePhone();
    showToast('🧭 Penunjuk GPS diperbarui!');
  }));
}

const TIME_PRESETS = [
  { name: 'Pagi Cerah',  mins: 7 * 60 + 30,  sky: '#87ceeb', sun: '#fff7ed', sunInt: 2.0, hemiSky: '#e0f2fe', hemiInt: 1.15, pos: [32, 48, 22],   fog: 0.0068 },
  { name: 'Siang Terik', mins: 12 * 60 + 15, sky: '#38bdf8', sun: '#ffffff', sunInt: 2.3, hemiSky: '#bae6fd', hemiInt: 1.25, pos: [14, 62, 12],   fog: 0.0055 },
  { name: 'Sore Hangat', mins: 17 * 60 + 10, sky: '#fb923c', sun: '#fed7aa', sunInt: 1.9, hemiSky: '#fdba74', hemiInt: 0.95, pos: [-40, 22, 26],  fog: 0.0085 },
  { name: 'Malam Kota',  mins: 20 * 60 + 30, sky: '#0f172a', sun: '#94a3b8', sunInt: 0.7, hemiSky: '#334155', hemiInt: 0.55, pos: [-20, 42, -25], fog: 0.0115 },
];

function applyTimePreset(idx) {
  const tp = TIME_PRESETS[idx];
  scene.background.set(tp.sky);
  scene.fog.color.set(tp.sky);
  scene.fog.density = tp.fog;
  sunLight.color.set(tp.sun);
  sunLight.intensity = tp.sunInt;
  sunLight.position.set(...tp.pos);
  hemiLight.color.set(tp.hemiSky);
  hemiLight.intensity = tp.hemiInt;
  document.getElementById('opt-time-desc').textContent = `Saat ini: ${tp.name}`;
}

document.getElementById('opt-switch-role').addEventListener('click', () => { switchRole(); togglePhone(); });
document.getElementById('opt-cycle-time').addEventListener('click', () => {
  state.timePreset = (state.timePreset + 1) % TIME_PRESETS.length;
  state.timeMinutes = TIME_PRESETS[state.timePreset].mins;
  applyTimePreset(state.timePreset);
  showToast(`🌤️ Waktu diubah ke ${TIME_PRESETS[state.timePreset].name}`);
});
document.getElementById('opt-recall-bike').addEventListener('click', () => {
  const me = getActiveChar();
  bike.x = me.x + 2.2;
  bike.z = me.z;
  bike.speed = 0;
  togglePhone();
  showToast('🛵 Motor dipanggil ke dekatmu!');
});

// ============================================================================
// 8. FLOATING 3D LABELS & MINIMAP RADAR
// ============================================================================
const labelsLayer = document.getElementById('labels-layer');
const labelNodes = {};
for (const z of ZONES) {
  const d = document.createElement('div');
  d.className = 'zone-tag';
  d.innerHTML = `<span class="dot" style="background:${z.color}"></span>${z.name}`;
  labelsLayer.appendChild(d);
  labelNodes[z.id] = d;
}
const partnerNode = document.createElement('div');
partnerNode.className = 'zone-tag partner-tag';
partnerNode.textContent = '❤️ Pasangan';
labelsLayer.appendChild(partnerNode);

const projVec = new THREE.Vector3();
function project3D(wx, wy, wz, w, h) {
  projVec.set(wx, wy, wz).project(camera);
  if (projVec.z > 1) return null;
  const sx = (projVec.x * 0.5 + 0.5) * w;
  const sy = (1 - (projVec.y * 0.5 + 0.5)) * h;
  return { x: sx, y: sy };
}

const mmCanvas = document.getElementById('minimap');
const mm = mmCanvas.getContext('2d');
function drawMinimap() {
  const W = mmCanvas.width, H = mmCanvas.height, cx = W / 2, cy = H / 2;
  mm.clearRect(0, 0, W, H);
  mm.fillStyle = '#1e293b';
  mm.fillRect(0, 0, W, H);

  const focus = state.riding ? bike : getActiveChar();
  const scale = 1.3;
  mm.save();
  mm.translate(cx, cy);
  // Rotate so camera forward (+sin(yaw), +cos(yaw)) points UP (-Y on 2D canvas)
  mm.rotate(cam.yaw - Math.PI);

  mm.fillStyle = '#475569';
  mm.fillRect((-focus.x - 4.8) * scale, (-focus.z - 62) * scale, 9.6 * scale, 124 * scale);
  mm.fillRect((-focus.x - 62) * scale, (-focus.z - 4.8) * scale, 124 * scale, 9.6 * scale);

  for (const z of ZONES) {
    const rx = (z.x - focus.x) * scale;
    const rz = (z.z - focus.z) * scale;
    mm.fillStyle = z.color;
    mm.beginPath();
    mm.arc(rx, rz, state.gpsTargetId === z.id ? 5 : 3.5, 0, Math.PI * 2);
    mm.fill();
  }
  if (!state.riding) {
    mm.fillStyle = '#38bdf8';
    mm.fillRect((bike.x - focus.x) * scale - 3, (bike.z - focus.z) * scale - 3, 6, 6);
  }
  if (!state.partnerOnBike) {
    const p = getPartnerChar();
    mm.fillStyle = '#f43f5e';
    mm.beginPath();
    mm.arc((p.x - focus.x) * scale, (p.z - focus.z) * scale, 4.5, 0, Math.PI * 2);
    mm.fill();
    mm.strokeStyle = '#fff';
    mm.lineWidth = 1.5;
    mm.stroke();
  }
  mm.restore();

  mm.fillStyle = '#4ade80';
  mm.beginPath();
  mm.moveTo(cx, cy - 6);
  mm.lineTo(cx + 4.5, cy + 5);
  mm.lineTo(cx, cy + 2.5);
  mm.lineTo(cx - 4.5, cy + 5);
  mm.closePath();
  mm.fill();
}

// ============================================================================
// 9. RESIZE & MAIN ANIMATION LOOP
// ============================================================================
function handleResize() {
  const w = Math.max(1, stageEl.clientWidth);
  const h = Math.max(1, stageEl.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', handleResize);
handleResize();
updateHUDStatic();

let lastT = performance.now();
let fpsCount = 0, fpsTimer = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const t = now / 1000;

  fpsCount++;
  fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    document.getElementById('fps-badge').textContent = `${Math.round(fpsCount / fpsTimer)} FPS`;
    fpsCount = 0;
    fpsTimer = 0;
  }

  if (!state.ready) {
    renderer.render(scene, camera);
    return;
  }

  // Flag gentle wave
  flagGroup.rotation.y = Math.sin(t * 2.5) * 0.14;

  // Clock (~15 min real = 1 full game day)
  state.timeMinutes = (state.timeMinutes + dt * 1.6) % (24 * 60);
  const hh = String(Math.floor(state.timeMinutes / 60)).padStart(2, '0');
  const mmTxt = String(Math.floor(state.timeMinutes % 60)).padStart(2, '0');
  document.getElementById('clock-label').textContent = `${hh}:${mmTxt}`;
  if (state.heartTimer > 0) state.heartTimer = Math.max(0, state.heartTimer - dt);

  // Merge touch + keyboard inputs
  let jx = input.joyX, jy = input.joyY;
  if (input.keys['a'] || input.keys['arrowleft']) jx -= 1;
  if (input.keys['d'] || input.keys['arrowright']) jx += 1;
  if (input.keys['w'] || input.keys['arrowup']) jy -= 1;
  if (input.keys['s'] || input.keys['arrowdown']) jy += 1;
  const jlen = Math.hypot(jx, jy);
  if (jlen > 1) { jx /= jlen; jy /= jlen; }

  const gas = input.gas || input.keys['w'] || input.keys['arrowup'] || (state.riding && jy < -0.25);
  const brake = input.brake || input.keys['s'] || input.keys['arrowdown'] || (state.riding && jy > 0.35);

  const me = getActiveChar();
  const partner = getPartnerChar();

  // Active player or motorcycle physics (+Z forward convention!)
  if (state.riding) {
    const maxFwd = 15.0, maxRev = -4.0;
    if (gas && state.fuel > 0.2) {
      bike.speed += 13.0 * dt;
      state.fuel = Math.max(0, state.fuel - dt * 0.22);
    } else if (brake) {
      bike.speed -= (bike.speed > 0.5 ? 18.0 : 7.5) * dt;
    } else {
      bike.speed *= Math.pow(0.18, dt);
      if (Math.abs(bike.speed) < 0.08) bike.speed = 0;
    }
    bike.speed = Math.max(maxRev, Math.min(maxFwd, bike.speed));

    const steerFactor = Math.min(1, Math.abs(bike.speed) / 3.2);
    const dirSign = bike.speed >= -0.05 ? 1 : -1;
    bike.yaw -= jx * 2.35 * steerFactor * dirSign * dt;
    bike.lean += (-jx * 0.22 * steerFactor - bike.lean) * Math.min(1, dt * 8);

    const vx = Math.sin(bike.yaw) * bike.speed;
    const vz = Math.cos(bike.yaw) * bike.speed;
    resolveMove(bike, vx * dt, vz * dt, 0.9);

    for (const w of bike.wheels) w.rotation.x += bike.speed * dt * 3.0;

    // Position driver & pillion partner flush on motorcycle seat
    bike.y = 0.08;
    me.x = bike.x + Math.sin(bike.yaw) * 0.06;
    me.z = bike.z + Math.cos(bike.yaw) * 0.06;
    me.y = 0.16;
    me.yaw = bike.yaw;
    me.speed = Math.abs(bike.speed);
    playAnim(me, 'sit');

    if (state.partnerOnBike) {
      partner.x = bike.x - Math.sin(bike.yaw) * 0.42;
      partner.z = bike.z - Math.cos(bike.yaw) * 0.42;
      partner.y = 0.20;
      partner.yaw = bike.yaw;
      partner.speed = Math.abs(bike.speed);
      playAnim(partner, 'sit');
    }

    document.getElementById('speed-val').textContent = Math.round(Math.abs(bike.speed) * 4.2);
    document.getElementById('bar-fuel').style.width = `${Math.round(state.fuel)}%`;

    cam.idleSinceDrag += dt;
    if (!cam.dragging && cam.idleSinceDrag > 0.65 && Math.abs(bike.speed) > 0.5) {
      let diff = bike.yaw - cam.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cam.yaw += diff * Math.min(1, dt * 3.8);
    }
  } else {
    me.y = 0;
    const moveSpeed = 5.2;
    if (Math.hypot(jx, jy) > 0.05) {
      // +Z forward, -X right when yaw=0
      const fwdX = Math.sin(cam.yaw), fwdZ = Math.cos(cam.yaw);
      const rgtX = -Math.cos(cam.yaw), rgtZ = Math.sin(cam.yaw);
      const mx = rgtX * jx + fwdX * (-jy);
      const mz = rgtZ * jx + fwdZ * (-jy);
      const ml = Math.hypot(mx, mz) || 1;
      const mag = Math.min(1, Math.hypot(jx, jy));
      const dx = (mx / ml) * moveSpeed * mag;
      const dz = (mz / ml) * moveSpeed * mag;
      resolveMove(me, dx * dt, dz * dt, 0.45);
      me.speed = Math.hypot(dx, dz);
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - me.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      me.yaw += diff * Math.min(1, dt * 11);
      playAnim(me, mag > 0.72 ? 'run' : 'walk');
    } else {
      me.speed = 0;
      if (me.talkTimer > 0) {
        me.talkTimer -= dt;
        playAnim(me, 'talk');
      } else {
        playAnim(me, 'idle');
      }
    }
  }

  // Partner AI
  if (!state.partnerOnBike) {
    partner.y = 0;
    let tx = partnerAI.targetX, tz = partnerAI.targetZ;
    if (partnerAI.mode === 'follow') {
      const focus = state.riding ? bike : me;
      tx = focus.x;
      tz = focus.z;
    }
    const pdx = tx - partner.x, pdz = tz - partner.z;
    const pdist = Math.hypot(pdx, pdz);
    const stopDist = partnerAI.mode === 'follow' ? 2.4 : 1.5;
    if (pdist > stopDist) {
      const ps = 2.6;
      resolveMove(partner, (pdx / pdist) * ps * dt, (pdz / pdist) * ps * dt, 0.45);
      partner.speed = ps;
      partner.yaw = Math.atan2(pdx, pdz);
      playAnim(partner, 'walk');
    } else {
      partner.speed = 0;
      if (partner.talkTimer > 0) {
        partner.talkTimer -= dt;
        playAnim(partner, 'talk');
      } else {
        playAnim(partner, 'idle');
      }
      if (partnerAI.mode === 'follow' && pdist <= 3.2) {
        const focus = state.riding ? bike : me;
        partner.yaw = Math.atan2(focus.x - partner.x, focus.z - partner.z);
      }
    }
  }

  // Update Three.js transforms & mixers
  bike.root.position.set(bike.x, bike.y, bike.z);
  bike.root.rotation.y = bike.yaw;
  bike.visual.rotation.z = bike.lean;

  for (const key of ['cowok', 'cewek']) {
    const c = chars[key];
    c.root.position.set(c.x, c.y, c.z);
    c.root.rotation.y = c.yaw;
    if (c.mixer) c.mixer.update(dt);
  }

  // Update moving angkot traffic
  for (const car of trafficCars) {
    car.pos += car.dir * car.speed * dt;
    if (car.pos > 54) car.pos = -54;
    if (car.pos < -54) car.pos = 54;
    if (car.axis === 'z') {
      car.root.position.set(car.lane, 0, car.pos);
      car.root.rotation.y = car.dir > 0 ? 0 : Math.PI;
    } else {
      car.root.position.set(car.pos, 0, car.lane);
      car.root.rotation.y = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    for (const w of car.wheels) w.rotation.x += car.speed * dt * 2.5;
  }

  // Floating romantic heart
  if (state.heartTimer > 0) {
    heartMesh.visible = true;
    heartMesh.position.set(partner.x, partner.y + 2.15 + Math.sin(t * 7) * 0.12, partner.z);
    heartMesh.rotation.y = t * 3;
  } else {
    heartMesh.visible = false;
  }

  // Context action buttons
  const mountBtn = document.getElementById('btn-mount');
  const boncengBtn = document.getElementById('btn-bonceng');
  const interactBtn = document.getElementById('btn-interact');
  const distBike = Math.hypot(me.x - bike.x, me.z - bike.z);
  const distPartner = Math.hypot(me.x - partner.x, me.z - partner.z);

  if (state.riding) {
    mountBtn.style.display = 'flex';
    mountBtn.textContent = '🚶 Turun';
    interactBtn.style.display = 'none';
    if (state.partnerOnBike) {
      boncengBtn.style.display = 'flex';
      boncengBtn.textContent = '👋 Turunkan';
    } else if (distPartner < 6.0) {
      boncengBtn.style.display = 'flex';
      boncengBtn.textContent = '❤️ Bonceng';
    } else {
      boncengBtn.style.display = 'none';
    }
  } else {
    boncengBtn.style.display = 'none';
    mountBtn.style.display = distBike < 3.8 ? 'flex' : 'none';
    mountBtn.textContent = '🛵 Naik Motor';
    let nearZone = null;
    for (const z of ZONES) {
      if (Math.hypot(me.x - z.x, me.z - z.z) < 5.5) { nearZone = z; break; }
    }
    if (distPartner < 3.4) {
      interactBtn.style.display = 'flex';
      interactBtn.textContent = '❤️ Sapa Pasangan';
    } else if (nearZone) {
      interactBtn.style.display = 'flex';
      interactBtn.textContent = nearZone.id === 'spbu' ? '⛽ Isi Bensin'
        : nearZone.id === 'rumah' ? '🏠 Istirahat'
        : nearZone.id === 'kantin' ? '🍱 Lihat Kantin'
        : nearZone.id === 'kopi' ? '☕ Ngopi'
        : '🛒 Lihat Warung';
    } else {
      interactBtn.style.display = 'none';
    }
  }

  // GPS Banner & 3D Beacon
  const focus = state.riding ? bike : me;
  const gpsTarget = ZONES.find((z) => z.id === state.gpsTargetId);
  const gpsName = gpsTarget ? gpsTarget.name : 'Pasangan ❤️';
  const gx = gpsTarget ? gpsTarget.x : partner.x;
  const gz = gpsTarget ? gpsTarget.z : partner.z;
  const gDist = Math.round(Math.hypot(focus.x - gx, focus.z - gz));
  document.getElementById('gps-text').textContent =
    gDist < 5 ? `Sampai di ${gpsName}!` : `Menuju ${gpsName} • ${gDist}m`;

  beaconGroup.position.set(gx, 0, gz);
  const beaconColor = gpsTarget ? gpsTarget.color : '#ec4899';
  beaconRing.material.color.set(beaconColor);
  beaconDiamond.material.color.set(beaconColor);
  beaconDiamond.material.emissive.set(beaconColor);
  beaconRing.scale.setScalar(1 + Math.sin(t * 4) * 0.14);
  beaconDiamond.position.y = 3.0 + Math.sin(t * 3.2) * 0.35;
  beaconDiamond.rotation.y = t * 1.8;

  // GTA Third-Person Camera (+Z forward => camera sits at -sin(yaw), -cos(yaw))
  const desiredDist = state.riding ? 7.8 : 5.8;
  cam.dist += (desiredDist - cam.dist) * Math.min(1, dt * 5);
  const targetY = state.riding ? 1.45 : 1.38;
  cam.target.x += (focus.x - cam.target.x) * Math.min(1, dt * 10);
  cam.target.y += (targetY - cam.target.y) * Math.min(1, dt * 10);
  cam.target.z += (focus.z - cam.target.z) * Math.min(1, dt * 10);

  const hDist = Math.cos(cam.pitch) * cam.dist;
  const vDist = Math.sin(cam.pitch) * cam.dist;
  camera.position.set(
    cam.target.x - Math.sin(cam.yaw) * hDist,
    cam.target.y + vDist,
    cam.target.z - Math.cos(cam.yaw) * hDist
  );
  camera.lookAt(cam.target);

  renderer.render(scene, camera);

  // Floating 3D labels (kept strictly below top HUD & minimap)
  const stageW = stageEl.clientWidth, stageH = stageEl.clientHeight;
  for (const z of ZONES) {
    const p2 = project3D(z.x, 4.6, z.z, stageW, stageH);
    const dist = Math.hypot(focus.x - z.x, focus.z - z.z);
    const el = labelNodes[z.id];
    if (p2 && dist < 52 && p2.y > 160 && p2.y < stageH - 145) {
      el.style.display = 'flex';
      const half = Math.max(54, (el.offsetWidth || 120) * 0.5) + 8;
      el.style.left = `${Math.max(half, Math.min(stageW - half, p2.x))}px`;
      el.style.top = `${p2.y}px`;
    } else {
      el.style.display = 'none';
    }
  }
  if (!state.partnerOnBike) {
    const p2 = project3D(partner.x, 2.05, partner.z, stageW, stageH);
    const dist = Math.hypot(focus.x - partner.x, focus.z - partner.z);
    if (p2 && dist < 48 && p2.y > 160 && p2.y < stageH - 130) {
      partnerNode.style.display = 'flex';
      const half = Math.max(46, (partnerNode.offsetWidth || 96) * 0.5) + 8;
      partnerNode.style.left = `${Math.max(half, Math.min(stageW - half, p2.x))}px`;
      partnerNode.style.top = `${p2.y}px`;
    } else {
      partnerNode.style.display = 'none';
    }
  } else {
    partnerNode.style.display = 'none';
  }

  drawMinimap();
}

requestAnimationFrame(animate);
loadAllAssets();
