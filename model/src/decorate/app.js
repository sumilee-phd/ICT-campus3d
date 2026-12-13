// 우리 학교 꾸미기 — 페이지 동작 (2026-12-10)
// 캠퍼스 모형(src/campus.js의 buildCampus)을 그대로 불러와 그 위에 장식을 놓는다.
// 모형 화면(index.html·src/main.js)과 영상 캡처 동작은 건드리지 않는다. 렌더러 설정·해 방향은 main.js 확정 값과 같다.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ALL_BUILDINGS, BUILDINGS, CAMPUS_PALETTE, SITE_DATA, SURROUND_DATA, buildCampus, preloadCampusAssets } from '../campus.js';
import {
  ITEMS, ITEM_BY_KEY, DEFAULT_OPTIONS, BANNER_COLORS, GIFT_COLORS, LIGHT_SCHEMES, BALLOON_SETS,
  buildItem, disposeItem, toGhost, renderThumbnails, setItemsNight, tickItems, roofTopY,
  SEASONS, SEASON_BY_KEY, seasonItems, seasonForDate,
} from './items.js';
import { CHIBI_POSES } from './chibi_poses.js';
import { ANIMAL_POSES } from './animal_poses.js';   // 함께 찍는 동물(tools/cut_animals.py). 이전 모형 인형 figures.js는 파일만 남김

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const STORE_KEY = 'ictCampusDecorate.v1';
const SEASON_KEY = 'ictCampusDecorate.season'; // 시즌은 되돌리기 기록에 넣지 않고 따로 저장
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const lowPower = matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
const BASE_FOV = 32;

// ───────────────────────────────────────────────────────────────────────────
// 렌더러·장면·빛 (main.js 확정 값: NeutralToneMapping 1.12, 해 위치 (-90,120,-50))
// ───────────────────────────────────────────────────────────────────────────

const canvas = $('view');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
} catch (err) {
  $('loading').textContent = '이 브라우저에서 3D 화면(WebGL)을 열 수 없습니다.';
  throw err;
}
const pixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const DAY = { bg: new THREE.Color(CAMPUS_PALETTE.background).multiplyScalar(1.85), env: 0.35, hemi: 0.32, sun: 3.65, sunColor: 0xffffff };
const NIGHT = { bg: new THREE.Color('#0d1730'), env: 0.06, hemi: 0.14, sun: 0.5, sunColor: 0x9fb6ff };
scene.background = DAY.bg.clone();
scene.fog = new THREE.Fog(DAY.bg.clone(), 560, 1080);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = DAY.env;
pmrem.dispose();

const hemi = new THREE.HemisphereLight(0xf8fafc, 0xedece9, DAY.hemi);
hemi.position.set(0, 120, 0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(DAY.sunColor, DAY.sun);
sun.position.set(-90, 120, -50);
sun.castShadow = true;
sun.shadow.mapSize.set(lowPower ? 2048 : 4096, lowPower ? 2048 : 4096);
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.035;
sun.shadow.radius = 7.0;
Object.assign(sun.shadow.camera, { left: -155, right: 155, top: 155, bottom: -155, near: 10, far: 430 });
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);

// ───────────────────────────────────────────────────────────────────────────
// 캠퍼스 모형 + 학교 CI 그림
// ───────────────────────────────────────────────────────────────────────────

const loadImage = (rel) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = new URL(rel, import.meta.url).href;
});

const [emblemImg, wordmarkImg] = await Promise.all([
  loadImage('../assets/ci_emblem.png'),
  loadImage('../assets/ci_wordmark_text.png'),
  preloadCampusAssets(),
]);

const campus = buildCampus();

// 꾸미기 화면에서는 캠퍼스가 움직이지 않으므로 같은 재질의 부품을 한 덩어리로 합쳐 그리기 횟수를 줄임
// (모형 원본은 부품 약 7천 개 = 그리기 7천 번 → 재질 수만큼). 모형 화면(index.html)은 그대로
function flattenCampus(root) {
  root.updateMatrixWorld(true);
  const buckets = new Map();
  const others = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh || Array.isArray(o.material)) {
      others.push(o);
      return;
    }
    const key = `${o.material.uuid}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}`;
    if (!buckets.has(key)) buckets.set(key, { material: o.material, cast: o.castShadow, receive: o.receiveShadow, list: [] });
    buckets.get(key).list.push(o);
  });
  const flat = new THREE.Group();
  flat.name = 'campus_flat';
  let merged = 0;
  for (const b of buckets.values()) {
    const geos = b.list.map((o) => {
      const g = o.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      g.morphAttributes = {};
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
      if (o.matrixWorld.determinant() < 0) {
        const idx = g.index.array.slice();
        for (let i = 0; i + 2 < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
        g.setIndex(Array.from(idx));
      }
      g.applyMatrix4(o.matrixWorld);
      return g;
    });
    const geom = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
    if (geos.length > 1) geos.forEach((g) => g.dispose());
    if (!geom) {
      b.list.forEach((o) => others.push(o));
      continue;
    }
    const m = new THREE.Mesh(geom, b.material);
    m.castShadow = b.cast;
    m.receiveShadow = b.receive;
    flat.add(m);
    merged += b.list.length;
  }
  for (const o of others) flat.attach(o);
  console.info(`캠퍼스 부품 ${merged + others.length}개 → 그리기 ${flat.children.length}번`);
  return flat;
}
const campusFlat = flattenCampus(campus.root);
scene.add(campusFlat);

// 학교 밖 나무 단순화 (2026-12-12, 운영자 「학교 아닌 다른 곳의 나무는 그냥 초록색이나 평평하게 처리하는 게 시선 분산이 안 되지 않을까」)
// 주변 경관(src/campus.js buildSurroundings) 나무 중 캠퍼스 윤곽(SURROUND_DATA.campus) 밖 나무만 한 가지 초록의 낮은 둔덕으로 바꾸고
// 줄기·그림자를 뺌. 캠퍼스 안 나무와 코트 옆 나무 줄은 그대로. 주소에 ?trees=full이면 원래 나무. 모형 화면(index.html)은 그대로
const OUTSIDE_TREE_GREEN = 0xa9c496;
function inPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function simplifySurroundTrees(root) {
  const crowns = root.getObjectByName('surround_tree_crowns');
  const cones = root.getObjectByName('surround_tree_cones');
  const trunks = root.getObjectByName('surround_tree_trunks');
  if (!crowns || !cones || !trunks) return 0;
  root.updateMatrixWorld(true);
  const m = new THREE.Matrix4();
  const w = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const col = new THREE.Color();
  const domes = [];
  // 캠퍼스 밖 인스턴스는 빼고 안쪽 것만 앞으로 당겨 개수를 줄임 (onOut: 뺀 나무의 자리·크기)
  const compact = (mesh, onOut) => {
    let k = 0;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      w.multiplyMatrices(mesh.matrixWorld, m).decompose(p, q, s);
      if (!inPoly(p.x, p.z, SURROUND_DATA.campus)) {
        if (onOut) onOut(p, s);
        continue;
      }
      if (k !== i) {
        mesh.setMatrixAt(k, m);
        if (mesh.instanceColor) {
          mesh.getColorAt(i, col);
          mesh.setColorAt(k, col);
        }
      }
      k++;
    }
    mesh.count = k;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  // 둥근 나무: 중심 높이 0.62h·세로 0.38h, 뾰족 나무: 바닥 0.16h·높이 0.84h → 둘 다 꼭대기 = 위치 + 세로 크기
  const keep = (pp, ss) => domes.push({ x: pp.x, z: pp.z, r: ss.x, h: pp.y + ss.y });
  compact(crowns, keep);
  compact(cones, keep);
  compact(trunks, null);
  const geo = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: OUTSIDE_TREE_GREEN, roughness: 1, envMapIntensity: 0.25 });
  const flatTrees = new THREE.InstancedMesh(geo, mat, Math.max(1, domes.length));
  domes.forEach((d, i) => {
    m.compose(p.set(d.x, 0, d.z), q.identity(), s.set(d.r * 1.08, Math.min(1.6, d.h * 0.2), d.r * 1.08));
    flatTrees.setMatrixAt(i, m);
  });
  flatTrees.count = domes.length;
  flatTrees.castShadow = false;
  flatTrees.receiveShadow = true;
  flatTrees.name = 'surround_tree_flat';
  root.add(flatTrees);
  return domes.length;
}
const flatTreeCount = params.get('trees') === 'full' ? 0 : simplifySurroundTrees(campusFlat);
const ctrlById = new Map(campus.buildings.map((c) => [c.data.id, c]));
const nameById = new Map(ALL_BUILDINGS.map((b) => [b.id, b.name]));

function makeFlagTexture() {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 400;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  if (emblemImg) {
    const h = 220;
    const w = (h * emblemImg.width) / emblemImg.height;
    g.drawImage(emblemImg, (c.width - w) / 2, 44, w, h);
  }
  if (wordmarkImg) {
    const w = 470;
    const h = (w * wordmarkImg.height) / wordmarkImg.width;
    g.drawImage(wordmarkImg, (c.width - w) / 2, 296, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
const flagTexture = makeFlagTexture();
const itemCtx = { building: (id) => ctrlById.get(id), flagTexture };

const decoGroup = new THREE.Group();
decoGroup.name = 'decorations';
scene.add(decoGroup);

// 밤 조명에서 창이 켜진 것처럼 보이게 할 유리 재질
const glassMats = ['windowGlass', 'windowTopGlass', 'glassTower', 'glassTowerInterior']
  .map((k) => campus.mats?.[k]).filter(Boolean)
  .map((m) => ({ m, emissive: m.emissive.clone(), intensity: m.emissiveIntensity }));

// ───────────────────────────────────────────────────────────────────────────
// 클릭 위치 판정용 보이지 않는 상자 (건물 층마다 하나 + 땅). 장식이 놓일 자리만 계산하므로 실제 모형보다 단순
// ───────────────────────────────────────────────────────────────────────────

const proxyGroup = new THREE.Group();
const proxyMat = new THREE.MeshBasicMaterial();
for (const c of campus.buildings) {
  const d = c.data;
  const setbacks = d.iacfFacade?.setbacks;
  c.floorGroups.forEach((fg, i) => {
    const isTop = i === c.floorGroups.length - 1;
    const sb = setbacks ? setbacks[i] || 0 : 0;
    const top = isTop ? roofTopY(c) : fg.baseY + fg.height;
    const h = top - fg.baseY;
    const box = new THREE.Mesh(new THREE.BoxGeometry(d.width, h, d.depth - sb), proxyMat);
    box.position.set(d.x, fg.baseY + h / 2, d.z + sb / 2);
    box.userData = { buildingId: d.id, roofY: top };
    proxyGroup.add(box);
  });
}
// 14차: 땅 판정은 모형 받침판 범위 안에서만 (받침판 바깥 흰 바닥은 5 m 아래)
const SB = SURROUND_DATA.base;
const groundProxy = new THREE.Mesh(new THREE.PlaneGeometry(SB.x1 - SB.x0, SB.z1 - SB.z0).rotateX(-Math.PI / 2), proxyMat);
groundProxy.position.set((SB.x0 + SB.x1) / 2, 0, (SB.z0 + SB.z1) / 2);
groundProxy.userData = { ground: true };
proxyGroup.add(groundProxy);
proxyGroup.updateMatrixWorld(true);
const proxies = proxyGroup.children;
const yard = SITE_DATA.iacfLowerYard;
const yardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), yard ? yard.depth : 0);

const raycaster = new THREE.Raycaster();
raycaster.params.Line.threshold = 0.35;
const ndc = new THREE.Vector2();

function setRay(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
}

// 반환: { kind: 'ground' | 'roof' | 'wall', point, normal, buildingId }
function pickSurface(clientX, clientY) {
  setRay(clientX, clientY);
  const hits = raycaster.intersectObjects(proxies, false);
  if (!hits.length) return null;
  const h = hits[0];
  if (h.object.userData.ground) {
    const p = h.point.clone();
    if (yard && p.x > yard.x0 && p.x < yard.x1 && p.z > yard.z0 && p.z < yard.z1) {
      const q = raycaster.ray.intersectPlane(yardPlane, new THREE.Vector3());
      if (q && q.x > yard.x0 && q.x < yard.x1 && q.z > yard.z0 && q.z < yard.z1) p.copy(q);
    }
    return { kind: 'ground', point: p, normal: new THREE.Vector3(0, 1, 0), buildingId: null };
  }
  const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
  const bid = h.object.userData.buildingId;
  if (n.y > 0.7) return { kind: 'roof', point: new THREE.Vector3(h.point.x, h.object.userData.roofY, h.point.z), normal: n, buildingId: bid };
  if (Math.abs(n.y) < 0.3) return { kind: 'wall', point: h.point.clone(), normal: n, buildingId: bid };
  return { kind: 'other', point: h.point.clone(), normal: n, buildingId: bid };
}

function isShown(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function pickDecoration(clientX, clientY) {
  setRay(clientX, clientY);
  const hits = raycaster.intersectObjects(decoGroup.children, true);
  for (const h of hits) {
    if (!isShown(h.object)) continue;
    let o = h.object;
    while (o.parent && o.parent !== decoGroup) o = o.parent;
    if (o.userData.decorId) return o.userData.decorId;
  }
  return null;
}

// ───────────────────────────────────────────────────────────────────────────
// 카메라·구도 (main.js의 맞춤 방식을 꾸미기 화면용으로 옮김)
// ───────────────────────────────────────────────────────────────────────────

const camera = new THREE.PerspectiveCamera(BASE_FOV, innerWidth / innerHeight, 1.5, 2400);

function collectCorners(list) {
  const pts = [];
  for (const b of list) {
    const bodyH = b.floorHeights.reduce((a, h) => a + h, 0);
    const topY = bodyH + (b.parapetHeight || 0) + (b.centerCrownExtra || 0);
    for (const x of [b.x - b.width / 2, b.x + b.width / 2]) {
      for (const z of [b.z - b.depth / 2, b.z + b.depth / 2]) {
        pts.push(new THREE.Vector3(x, 0, z), new THREE.Vector3(x, topY, z));
      }
    }
  }
  return pts;
}

function fitCornersPose({ corners, dir, fov, aspect, fillX, fillY, initTarget, initDist }) {
  const target = initTarget.clone();
  let dist = initDist;
  const cam = new THREE.PerspectiveCamera(fov, aspect, 1, 3000);
  const up = new THREE.Vector3(0, 1, 0);
  const p = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const camUp = new THREE.Vector3();
  for (let it = 0; it < 10; it++) {
    cam.position.copy(target).addScaledVector(dir, dist);
    cam.lookAt(target);
    cam.updateMatrixWorld(true);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of corners) {
      p.copy(c).project(cam);
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    dist *= Math.max((maxX - minX) / (fillX * 2), (maxY - minY) / (fillY * 2));
    cam.getWorldDirection(fwd);
    right.crossVectors(fwd, up).normalize();
    camUp.crossVectors(right, fwd).normalize();
    const halfH = dist * Math.tan(THREE.MathUtils.degToRad(fov / 2));
    target.addScaledVector(right, ((minX + maxX) / 2) * halfH * aspect);
    target.addScaledVector(camUp, ((minY + maxY) / 2) * halfH);
  }
  return { position: target.clone().addScaledVector(dir, dist), target };
}

const ALL_CORNERS = collectCorners(ALL_BUILDINGS);
const VIEWS = {
  // 동쪽 위에서 캠퍼스 전체 (모형 화면의 campus 구도와 같은 방향)
  campus: (aspect) => {
    const e = THREE.MathUtils.degToRad(36);
    return fitCornersPose({ corners: ALL_CORNERS, dir: new THREE.Vector3(Math.cos(e), Math.sin(e), 0.025).normalize(), fov: BASE_FOV, aspect, fillX: 0.9, fillY: 0.86, initTarget: new THREE.Vector3(-22, 8, -62), initDist: 320 });
  },
  // 운동장 쪽(북쪽)에서 남쪽 줄 정면 (사진 01 방향). 카메라가 북쪽 줄 건물 뒤로 넘어가지 않게 운동장 북쪽 끝(z -100)까지만 물러남
  front: (aspect) => {
    const dir = new THREE.Vector3(0.12, 0.3, -1).normalize();
    const pose = fitCornersPose({ corners: collectCorners(BUILDINGS), dir, fov: BASE_FOV, aspect, fillX: 0.92, fillY: 0.7, initTarget: new THREE.Vector3(0, 10, 0), initDist: 200 });
    const maxDist = (pose.target.z + 100) / -dir.z;
    if (pose.position.distanceTo(pose.target) > maxDist) pose.position.copy(pose.target).addScaledVector(dir, maxDist);
    return pose;
  },
  // 대학본부 북동쪽 위 (간판 쪽)
  hq: (aspect) => fitCornersPose({ corners: collectCorners(ALL_BUILDINGS.filter((b) => ['hq_main', 'hq_connector'].includes(b.id))), dir: new THREE.Vector3(0.62, 0.42, -0.85).normalize(), fov: BASE_FOV, aspect, fillX: 0.62, fillY: 0.62, initTarget: new THREE.Vector3(38, 9, 2), initDist: 120 }),
  // 거의 바로 위 (북쪽이 화면 위)
  top: (aspect) => fitCornersPose({ corners: ALL_CORNERS, dir: new THREE.Vector3(0, 1, 0.06).normalize(), fov: BASE_FOV, aspect, fillX: 0.9, fillY: 0.9, initTarget: new THREE.Vector3(-22, 0, -62), initDist: 380 }),
};

// 왼쪽 판(모바일은 아래 판)을 뺀 나머지 영역 가운데에 모형이 오도록 화면 중심을 옮김
const isCapture = params.has('capture');
function viewRect(full = false) {
  const w = innerWidth;
  const h = innerHeight;
  if (full || isCapture) return { x: 0, y: 0, w, h };
  const r = $('panel').getBoundingClientRect();
  if (w > 760) {
    const left = Math.min(r.right + 8, w * 0.5);
    return { x: left, y: 0, w: w - left, h };
  }
  const top = Math.max(h * 0.42, Math.min(r.top, h));
  return { x: 0, y: 0, w, h: top };
}

function applyViewOffset(rect) {
  const w = innerWidth;
  const h = innerHeight;
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const FW = 2 * Math.max(cx, w - cx);
  const FH = 2 * Math.max(cy, h - cy);
  camera.aspect = FW / FH;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * (FH / rect.h)));
  camera.setViewOffset(FW, FH, FW / 2 - cx, FH / 2 - cy, w, h);
  camera.updateProjectionMatrix();
}

let currentView = 'campus';
function poseFor(view) {
  const r = viewRect();
  return VIEWS[view](r.w / r.h);
}

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 14;
controls.maxDistance = 760;
controls.screenSpacePanning = true;

let fly = null;
function setView(view, animate = true) {
  currentView = view;
  const pose = poseFor(view);
  document.querySelectorAll('#views [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  if (!animate || reducedMotion.matches) {
    camera.position.copy(pose.position);
    controls.target.copy(pose.target);
    controls.update();
    return;
  }
  fly = { t0: performance.now(), dur: 900, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: pose.position, toT: pose.target };
}

// ───────────────────────────────────────────────────────────────────────────
// 후처리: GTAO(모형 화면과 같은 값, 저사양은 끔) + 밤 조명 번짐(Bloom)
// ───────────────────────────────────────────────────────────────────────────

let composer = null;
let bloomPass = null;
function initComposer() {
  try {
    const w = innerWidth;
    const h = innerHeight;
    const rt = new THREE.WebGLRenderTarget(w * pixelRatio, h * pixelRatio, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, camera));
    if (!lowPower) {
      const gtao = new GTAOPass(scene, camera, w * pixelRatio, h * pixelRatio);
      gtao.output = GTAOPass.OUTPUT.Default;
      gtao.blendIntensity = 0.78;
      gtao.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.5, thickness: 2.2, scale: 1.0, samples: 12, distanceFallOff: 1.0, screenSpaceRadius: false });
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, radiusExponent: 1, rings: 2, samples: 8 });
      composer.addPass(gtao);
    }
    bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.95, 0.55, 0.82);
    bloomPass.enabled = false;
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  } catch (err) {
    console.warn('후처리 초기화 실패, 기본 렌더로 대체:', err);
    composer = null;
  }
}
initComposer();
const renderScene = () => (composer ? composer.render() : renderer.render(scene, camera));
const markShadows = () => { renderer.shadowMap.needsUpdate = true; };

// ───────────────────────────────────────────────────────────────────────────
// 날리는 효과(시즌마다 눈·하트·벚꽃잎·색종이·반딧불이·낙엽)·별
// ───────────────────────────────────────────────────────────────────────────

function spriteTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#ffffff';
  draw(g, size);
  return new THREE.CanvasTexture(c);
}
const dotTex = spriteTexture(32, (g) => {
  const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.4, '#ffffff');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
});
// 회전해도 잘리지 않게 모양은 가운데 원(반지름 30) 안에만 그림
const PARTICLE_TEX = {
  dot: dotTex,
  heart: spriteTexture(64, (g) => {
    g.beginPath();
    g.moveTo(32, 52);
    g.bezierCurveTo(8, 36, 10, 14, 22, 14);
    g.bezierCurveTo(28, 14, 32, 19, 32, 23);
    g.bezierCurveTo(32, 19, 36, 14, 42, 14);
    g.bezierCurveTo(54, 14, 56, 36, 32, 52);
    g.fill();
  }),
  petal: spriteTexture(64, (g) => {
    g.beginPath();
    g.ellipse(32, 33, 11, 21, 0, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.moveTo(27, 10); g.lineTo(37, 10); g.lineTo(32, 18);
    g.fill();
  }),
  confetti: spriteTexture(64, (g) => { g.fillRect(19, 25, 26, 14); }),
  leaf: spriteTexture(64, (g) => {
    g.beginPath();
    g.moveTo(32, 8);
    g.quadraticCurveTo(56, 28, 32, 52);
    g.quadraticCurveTo(8, 28, 32, 8);
    g.fill();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(32, 50); g.lineTo(32, 59);
    g.stroke();
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.45;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(32, 14); g.lineTo(32, 48);
    g.stroke();
  }),
};
// fall: 떨어지는 빠르기 범위(m/s), sway: 옆 흔들림, spin: 회전(rad/s), wander: 떨어지지 않고 떠다님
const PARTICLE_KINDS = {
  snow: { count: 7000, size: 1.0, tex: 'dot', colors: ['#ffffff'], fall: [2.2, 5.4], sway: 0.7, spin: 0, maxPx: 7 },
  heart: { count: 1700, size: 2.0, tex: 'heart', colors: ['#ff5d8f', '#ff8fb1', '#e8406a', '#ffd1dc'], fall: [1.0, 2.2], sway: 1.3, spin: 0.7, maxPx: 12 },
  petal: { count: 3200, size: 1.3, tex: 'petal', colors: ['#f9c5d5', '#f6b0c6', '#ffe0ea', '#ffffff'], fall: [0.9, 2.0], sway: 1.8, spin: 2.0, maxPx: 10 },
  confetti: { count: 2800, size: 1.15, tex: 'confetti', colors: ['#ef4b4b', '#f6b93b', '#3c9ee6', '#53c27a', '#a46bf0', '#ff8ad1'], fall: [1.8, 3.4], sway: 1.0, spin: 4.0, maxPx: 10 },
  firefly: { count: 900, size: 1.1, tex: 'dot', colors: ['#f4ff8a', '#ffe76a', '#d6ff7a'], fall: [0, 0], sway: 1.1, spin: 0, wander: true, top: 22, maxPx: 7 },
  leaf: { count: 1700, size: 1.9, tex: 'leaf', colors: ['#e0662a', '#c9452b', '#f2a03c', '#a0522d'], fall: [1.1, 2.4], sway: 2.2, spin: 1.6, maxPx: 12 },
};
const AREA = { x0: -118, x1: 82, z0: -152, z1: 30, top: 78 };
const P_MAX = 7000;
const pPos = new Float32Array(P_MAX * 3);
const pCol = new Float32Array(P_MAX * 3);
const pRot = new Float32Array(P_MAX);
const pSpin = new Float32Array(P_MAX);
const pSpeed = new Float32Array(P_MAX);
const pGeo = new THREE.BufferGeometry();
const pAttr = new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage);
pGeo.setAttribute('position', pAttr);
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
pGeo.setAttribute('aRot', new THREE.BufferAttribute(pRot, 1));
pGeo.setAttribute('aSpin', new THREE.BufferAttribute(pSpin, 1));
const pUniforms = { uTime: { value: 0 }, uMaxSize: { value: 7 * pixelRatio } };
const pMat = new THREE.PointsMaterial({ size: 1.0, map: dotTex, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
// 점마다 돌아가는 모양 + 카메라 바로 앞 입자가 큰 얼룩처럼 보이지 않게 화면 크기 상한
pMat.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = pUniforms.uTime;
  shader.uniforms.uMaxSize = pUniforms.uMaxSize;
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'attribute float aRot;\nattribute float aSpin;\nuniform float uTime;\nuniform float uMaxSize;\nvarying float vAng;\nvoid main() {\n  vAng = aRot + aSpin * uTime;')
    .replace('#include <fog_vertex>', '#include <fog_vertex>\n  gl_PointSize = clamp(gl_PointSize, 1.2, uMaxSize);');
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'varying float vAng;\nvoid main() {')
    .replace('#include <map_particle_fragment>', `
#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
  vec2 pc = gl_PointCoord - 0.5;
  float cs = cos( vAng );
  float sn = sin( vAng );
  vec2 uv = vec2( cs * pc.x - sn * pc.y, sn * pc.x + cs * pc.y ) + 0.5;
  uv = ( uvTransform * vec3( uv.x, 1.0 - uv.y, 1 ) ).xy;
#endif
#ifdef USE_MAP
  diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
  diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif
`);
};
const particles = new THREE.Points(pGeo, pMat);
particles.frustumCulled = false;
particles.visible = false;
scene.add(particles);

let pKind = null;
let pCount = 0;
function setParticleKind(kind) {
  if (kind === pKind) return;
  const k = PARTICLE_KINDS[kind] || PARTICLE_KINDS.snow;
  pKind = kind;
  pCount = Math.min(P_MAX, lowPower ? Math.round(k.count / 2) : k.count);
  let s = 20261210 + kind.length * 7919;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const top = k.top || AREA.top;
  const y0 = k.wander ? 1 : 0;
  const col = new THREE.Color();
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = AREA.x0 + rnd() * (AREA.x1 - AREA.x0);
    pPos[i * 3 + 1] = y0 + rnd() * (top - y0);
    pPos[i * 3 + 2] = AREA.z0 + rnd() * (AREA.z1 - AREA.z0);
    pSpeed[i] = k.fall[0] + rnd() * (k.fall[1] - k.fall[0]);
    col.set(k.colors[Math.floor(rnd() * k.colors.length)]);
    pCol[i * 3] = col.r;
    pCol[i * 3 + 1] = col.g;
    pCol[i * 3 + 2] = col.b;
    pRot[i] = rnd() * Math.PI * 2;
    pSpin[i] = (rnd() - 0.5) * 2 * k.spin;
  }
  for (const name of ['position', 'color', 'aRot', 'aSpin']) pGeo.attributes[name].needsUpdate = true;
  pGeo.setDrawRange(0, pCount);
  pMat.size = k.size;
  pMat.map = PARTICLE_TEX[k.tex];
  pUniforms.uMaxSize.value = (k.maxPx || 7) * pixelRatio;
}

const starGeo = new THREE.BufferGeometry();
{
  const n = 900;
  const arr = new Float32Array(n * 3);
  let s = 7;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2;
    const y = 0.12 + rnd() * 0.88;
    const r = Math.sqrt(1 - y * y);
    arr.set([Math.cos(a) * r * 900 - 22, y * 900, Math.sin(a) * r * 900 - 62], i * 3);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
}
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 2.0, sizeAttenuation: false, map: dotTex, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
stars.visible = false;
scene.add(stars);

function updateParticles(dt, t) {
  const k = PARTICLE_KINDS[pKind] || PARTICLE_KINDS.snow;
  const top = k.top || AREA.top;
  pUniforms.uTime.value = t;
  for (let i = 0; i < pCount; i++) {
    const j = i * 3;
    if (k.wander) {
      pPos[j] += Math.sin(t * 0.5 + i * 1.7) * dt * k.sway;
      pPos[j + 1] = Math.min(top, Math.max(1, pPos[j + 1] + Math.sin(t * 0.8 + i * 0.9) * dt * 0.6));
      pPos[j + 2] += Math.cos(t * 0.45 + i * 1.3) * dt * k.sway;
    } else {
      pPos[j] += Math.sin(t * 0.35 + i) * dt * k.sway;
      pPos[j + 1] -= pSpeed[i] * dt;
      pPos[j + 2] += Math.cos(t * 0.27 + i * 0.7) * dt * k.sway * 0.45;
      if (pPos[j + 1] < 0.2) pPos[j + 1] = top;
    }
  }
  pAttr.needsUpdate = true;
}

// ───────────────────────────────────────────────────────────────────────────
// 상태·되돌리기·저장
// ───────────────────────────────────────────────────────────────────────────

const state = { items: [], snow: false, night: false }; // snow = 시즌의 날리는 효과 켬 (이름은 이전 저장값과 맞춤)
let season = 'christmas';
const seasonText = () => (SEASON_BY_KEY[season] || SEASON_BY_KEY.christmas).defaults.text;
const objects = new Map();
const history = [];
let selectedId = null;
let tool = null;
const toolOpts = { ...DEFAULT_OPTIONS, scale: 1 };
let idSeq = 0;
const newId = () => `d${Date.now().toString(36)}${(idSeq++).toString(36)}`;

function snapshot() {
  return JSON.stringify(state);
}
function pushHistory(snap = snapshot()) {
  history.push(snap);
  if (history.length > 60) history.shift();
  $('undoBtn').disabled = false;
}
function save() {
  try {
    localStorage.setItem(STORE_KEY, snapshot());
  } catch (e) { /* 저장 공간이 없으면 저장만 건너뜀 */ }
}

function addObject(rec) {
  const obj = buildItem(rec, itemCtx);
  decoGroup.add(obj);
  objects.set(rec.id, obj);
  return obj;
}
function removeObject(id) {
  const obj = objects.get(id);
  if (!obj) return;
  decoGroup.remove(obj);
  disposeItem(obj);
  objects.delete(id);
}
function rebuildObject(id) {
  const rec = state.items.find((r) => r.id === id);
  removeObject(id);
  if (rec) addObject(rec);
  if (selectedId === id) refreshSelectionBox();
  markShadows();
}
function rebuildAll() {
  for (const id of [...objects.keys()]) removeObject(id);
  for (const rec of state.items) addObject(rec);
  markShadows();
}

function applyEffects() {
  particles.visible = state.snow;
  const n = state.night;
  const P = n ? NIGHT : DAY;
  scene.background.copy(P.bg);
  scene.fog.color.copy(P.bg);
  scene.environmentIntensity = P.env;
  hemi.intensity = P.hemi;
  hemi.color.set(n ? 0x7d93d6 : 0xf8fafc);
  hemi.groundColor.set(n ? 0x1a2236 : 0xedece9);
  sun.intensity = P.sun;
  sun.color.set(P.sunColor);
  stars.visible = n;
  if (bloomPass) bloomPass.enabled = n;
  for (const g of glassMats) {
    if (n) {
      g.m.emissive.set('#ffc979');
      g.m.emissiveIntensity = 0.42;
    } else {
      g.m.emissive.copy(g.emissive);
      g.m.emissiveIntensity = g.intensity;
    }
  }
  setItemsNight(n, decoGroup);
  $('snowBtn').setAttribute('aria-pressed', String(state.snow));
  $('nightBtn').setAttribute('aria-pressed', String(n));
  document.body.dataset.night = String(n);
  markShadows();
}

function loadState(json) {
  try {
    const s = JSON.parse(json);
    state.items = Array.isArray(s.items) ? s.items.filter((r) => ITEM_BY_KEY[r.type]) : [];
    state.snow = Boolean(s.snow);
    state.night = Boolean(s.night);
  } catch (e) {
    state.items = [];
  }
  select(null);
  rebuildAll();
  applyEffects();
  updateCount();
}

function undo() {
  const snap = history.pop();
  if (!snap) return;
  loadState(snap);
  save();
  $('undoBtn').disabled = history.length === 0;
  showToast('되돌림');
}

function commit(mutate) {
  pushHistory();
  mutate();
  save();
  updateCount();
}

function updateCount() {
  $('count').textContent = String(state.items.length);
}

// ───────────────────────────────────────────────────────────────────────────
// 놓기
// ───────────────────────────────────────────────────────────────────────────

function validFor(type, pk) {
  if (!pk) return false;
  const t = ITEM_BY_KEY[type].target;
  if (t === 'surface') return pk.kind === 'ground' || pk.kind === 'roof';
  if (t === 'wall') return pk.kind === 'wall';
  return Boolean(pk.buildingId);
}

function facingCamera(point) {
  const v = camera.position.clone().sub(point);
  return Math.atan2(v.x, v.z);
}

function makeRecord(type, pk) {
  const spec = ITEM_BY_KEY[type];
  const rec = { id: newId(), type };
  for (const o of spec.options || []) rec[o] = toolOpts[o];
  if (spec.target === 'surface') {
    rec.pos = [pk.point.x, pk.point.y, pk.point.z].map((v) => +v.toFixed(3));
    rec.rotY = +facingCamera(pk.point).toFixed(3);
    rec.scale = toolOpts.scale;
  } else if (spec.target === 'wall') {
    const p = pk.point.clone().addScaledVector(pk.normal, 0.1);
    rec.pos = [p.x, p.y, p.z].map((v) => +v.toFixed(3));
    rec.rotY = +Math.atan2(pk.normal.x, pk.normal.z).toFixed(4);
    rec.scale = toolOpts.scale;
  } else {
    rec.buildingId = pk.buildingId;
    if (spec.rotatable) {
      const c = ctrlById.get(pk.buildingId).data;
      rec.rotY = +facingCamera(new THREE.Vector3(c.x, 0, c.z)).toFixed(3);
    }
  }
  return rec;
}

function place(pk) {
  if (!tool || !validFor(tool, pk)) return;
  const spec = ITEM_BY_KEY[tool];
  if (spec.unique) {
    const existing = state.items.find((r) => r.type === tool && r.buildingId === pk.buildingId);
    if (existing) {
      select(existing.id);
      showToast(`${nameById.get(pk.buildingId)}: ${spec.label} 이미 있음`);
      return;
    }
  }
  const rec = makeRecord(tool, pk);
  let obj = null;
  commit(() => {
    state.items.push(rec);
    obj = addObject(rec);
  });
  markShadows();
  startDrop(obj, rec);
}

// ───────────────────────────────────────────────────────────────────────────
// 놓기 효과: 위에서 떨어져 「쿵」 (2026-12-11 운영자 「클릭하면 쿵하면서 내리찍는 애니메이션 효과」)
// 바닥·지붕·건물 장식은 위에서 점점 빨라지며 떨어지고, 닿는 순간 납작해졌다가 튀어 오르며 제자리로 돌아옴.
// 벽 장식(현수막·리스)은 벽 바깥에서 날아와 벽에 박힘. 닿을 때 먼지 고리·먼지 뭉치·짧은 화면 흔들림·「쿵」 효과음.
// 효과음은 파일 없이 브라우저 소리 합성(Web Audio)으로 만들어 오프라인 한 파일판에서도 그대로 남.
// 움직임 줄이기 설정(prefers-reduced-motion)에서는 움직임 없이 효과음만. 효과음은 「효과」의 버튼으로 끄고 켬(저장됨).
// ───────────────────────────────────────────────────────────────────────────

const SOUND_KEY = 'ictCampusDecorate.sound';
let soundOn = (() => { try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { return true; } })();
const DROP = { fall: 0.26, settle: 0.5, dust: 0.7, shake: 0.32 };
const drops = [];
const dusts = [];
let shake = null;
let audioCtx = null;
const _dropBox = new THREE.Box3();
const _dropSize = new THREE.Vector3();
const _sq = new THREE.Vector3();
const _shakeOff = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

const puffTex = spriteTexture(64, (g, n) => {
  const gr = g.createRadialGradient(n / 2, n / 2, 1, n / 2, n / 2, n / 2 - 1);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.6)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, n, n);
});
const ringTex = spriteTexture(128, (g, n) => {
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2 - 1);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  gr.addColorStop(0.8, 'rgba(255,255,255,0.95)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, n, n);
});
const dustPlane = new THREE.PlaneGeometry(1, 1);

// 소리 장치는 클릭(사용자 동작) 안에서 깨워 둬야 브라우저가 소리를 막지 않음
function wakeAudio() {
  if (!soundOn) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {
    audioCtx = null;
  }
  return audioCtx;
}

// 「쿵」: 120 → 38 Hz로 떨어지는 낮은 사인파 + 낮은음만 남긴 짧은 잡음(부딪는 소리)
function thud(power = 1) {
  const ac = wakeAudio();
  if (!ac) return;
  try {
    const t = ac.currentTime + 0.003;
    const out = ac.createGain();
    out.gain.value = 0.5 + 0.4 * power;
    out.connect(ac.destination);
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120 - 20 * power, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.24);
    const og = ac.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(1, t + 0.005);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3 + 0.2 * power);
    osc.connect(og);
    og.connect(out);
    osc.start(t);
    osc.stop(t + 0.6);
    const len = Math.floor(ac.sampleRate * 0.14);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 650;
    const ng = ac.createGain();
    ng.gain.value = 0.55;
    src.connect(lp);
    lp.connect(ng);
    ng.connect(out);
    src.start(t);
  } catch (e) { /* 소리를 못 내는 환경이면 건너뜀 */ }
}

function startDrop(obj, rec) {
  if (!obj) return;
  const spec = ITEM_BY_KEY[rec.type];
  obj.updateMatrixWorld(true);
  _dropBox.setFromObject(obj);
  const size = _dropBox.isEmpty() ? 3 : Math.max(_dropBox.getSize(_dropSize).x, _dropSize.z, _dropSize.y * 0.6, 1.5);
  const power = THREE.MathUtils.clamp(size / 9, 0.45, 1);
  wakeAudio();
  if (reducedMotion.matches || _dropBox.isEmpty()) {
    thud(power);
    return;
  }
  const wall = spec.target === 'wall';
  const normal = wall ? new THREE.Vector3(Math.sin(obj.rotation.y), 0, Math.cos(obj.rotation.y)) : AXIS_Y.clone();
  // 납작해지는 기준점: 바닥 장식은 맨 아래 가운데, 벽 장식은 붙는 자리
  const pivot = wall
    ? obj.position.clone()
    : new THREE.Vector3((_dropBox.min.x + _dropBox.max.x) / 2, _dropBox.min.y, (_dropBox.min.z + _dropBox.max.z) / 2);
  finishDrop(rec.id);
  const d = {
    obj, id: rec.id, t0: performance.now(), wall, normal, pivot, size, power,
    basePos: obj.position.clone(), baseScale: obj.scale.clone(),
    height: wall ? 3 + size * 0.9 : 10 + size * 1.6,
    squash: spec.target === 'building' ? 0.12 : 0.3,
    landed: false,
  };
  drops.push(d);
  applyDrop(d, 0);
}

function applyDrop(d, el) {
  let off;
  let sy;
  let sxz;
  if (el < DROP.fall) {
    const u = el / DROP.fall;
    off = d.height * (1 - u * u); // 중력처럼 점점 빨라짐
    sy = 1 + 0.16 * u; // 떨어지며 살짝 길어짐
    sxz = 1 - 0.07 * u;
  } else {
    const v = Math.min(1, (el - DROP.fall) / DROP.settle);
    const s = d.squash * Math.exp(-4.5 * v) * Math.cos(Math.PI * 2 * 1.7 * v) * (1 - v);
    sy = 1 - s; // 닿는 순간 납작 → 튀어 오르며 길쭉 → 제자리
    sxz = 1 + 0.55 * s;
    off = v < 0.38 ? d.height * 0.045 * Math.sin((Math.PI * v) / 0.38) : 0;
  }
  const { obj } = d;
  if (d.wall) {
    // 벽 장식: 바깥(법선 방향)에서 벽으로, 부딪으면 앞뒤로 눌렸다가 퍼짐 (장식의 로컬 z = 벽 법선)
    obj.position.copy(d.basePos).addScaledVector(d.normal, off);
    obj.scale.set(d.baseScale.x * sxz, d.baseScale.y * sxz, d.baseScale.z * sy);
  } else {
    // 바닥·지붕·건물 장식: 기준점을 고정한 채 세로로 눌렀다 폄 (가로 x·z는 같은 비율이라 y축 회전과 무관)
    _sq.set(sxz, sy, sxz);
    obj.scale.copy(d.baseScale).multiply(_sq);
    obj.position.copy(d.basePos).sub(d.pivot).multiply(_sq).add(d.pivot);
    obj.position.y += off;
  }
}

function finishDrop(id) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    if (d.id !== id) continue;
    drops.splice(i, 1);
    if (objects.get(id) === d.obj) {
      d.obj.position.copy(d.basePos);
      d.obj.scale.copy(d.baseScale);
    }
    markShadows();
  }
}

function spawnDust(d) {
  const night = state.night;
  const color = night ? 0x9aa3b8 : 0xf3ecdc;
  const opacity = night ? 0.4 : 0.85;
  const at = (d.wall ? d.basePos.clone() : d.pivot.clone()).addScaledVector(d.normal, 0.06);
  const size = d.wall ? d.size * 0.45 : d.size; // 벽 장식은 가로로 길어 먼지 고리를 작게
  const q = new THREE.Quaternion().setFromUnitVectors(AXIS_Z, d.normal);
  const ring = new THREE.Mesh(dustPlane, new THREE.MeshBasicMaterial({ map: ringTex, color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
  ring.position.copy(at);
  ring.quaternion.copy(q);
  ring.renderOrder = 4;
  scene.add(ring);
  const puffs = [];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.45;
    const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0).applyQuaternion(q);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color, transparent: true, opacity, depthWrite: false }));
    sp.renderOrder = 5;
    scene.add(sp);
    puffs.push({ sp, dir, reach: size * (0.7 + Math.random() * 0.6), rise: size * (0.12 + Math.random() * 0.25), grow: 0.8 + Math.random() * 0.5 });
  }
  dusts.push({ t0: performance.now(), ring, puffs, at, size, opacity, normal: d.normal });
  updateDusts(performance.now());
}

function updateDusts(now) {
  for (let i = dusts.length - 1; i >= 0; i--) {
    const D = dusts[i];
    const u = (now - D.t0) / 1000 / DROP.dust;
    if (u >= 1) {
      scene.remove(D.ring);
      D.ring.material.dispose();
      for (const p of D.puffs) {
        scene.remove(p.sp);
        p.sp.material.dispose();
      }
      dusts.splice(i, 1);
      continue;
    }
    const e = 1 - Math.pow(1 - u, 3);
    D.ring.scale.setScalar(D.size * (0.9 + 2.6 * e));
    D.ring.material.opacity = D.opacity * (1 - u) * (1 - u);
    for (const p of D.puffs) {
      p.sp.position.copy(D.at).addScaledVector(p.dir, D.size * 0.3 + p.reach * e).addScaledVector(D.normal, p.rise * Math.sin(Math.PI * Math.min(1, u * 1.4)) + D.size * 0.1);
      const sc = D.size * p.grow * (0.3 + 0.5 * e);
      p.sp.scale.set(sc, sc, 1);
      p.sp.material.opacity = D.opacity * (1 - u);
    }
  }
}

function updateDrops(now) {
  if (!drops.length) return;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    if (objects.get(d.id) !== d.obj) { // 되돌리기·다시 만들기로 바뀐 장식은 효과 중단
      drops.splice(i, 1);
      continue;
    }
    const el = (now - d.t0) / 1000;
    if (!d.landed && el >= DROP.fall) {
      d.landed = true;
      spawnDust(d);
      thud(d.power);
      shake = { t0: now, amp: camera.position.distanceTo(controls.target) * 0.0055 * d.power };
    }
    if (el >= DROP.fall + DROP.settle) {
      finishDrop(d.id);
      if (selectedId === d.id) refreshSelectionBox();
      continue;
    }
    applyDrop(d, el);
  }
  markShadows();
}

// 화면 흔들림: 그리기 직전에만 카메라를 살짝 옮겼다가 그린 뒤 되돌림(시점 조작에는 영향 없음)
function shakeOffset(now) {
  if (!shake) return null;
  const u = (now - shake.t0) / 1000 / DROP.shake;
  if (u >= 1) {
    shake = null;
    return null;
  }
  const a = shake.amp * (1 - u) * (1 - u);
  camera.getWorldDirection(_camDir);
  _camRight.crossVectors(_camDir, camera.up).normalize();
  _shakeOff.copy(camera.up).multiplyScalar(Math.sin(u * 40) * a).addScaledVector(_camRight, Math.sin(u * 53 + 1.3) * a * 0.45);
  return _shakeOff;
}

let ghost = null;
let ghostKey = '';
function clearGhost() {
  if (ghost) {
    scene.remove(ghost);
    disposeItem(ghost);
  }
  ghost = null;
  ghostKey = '';
}

const hoverBox = new THREE.Box3Helper(new THREE.Box3(), 0xef6a32);
hoverBox.visible = false;
hoverBox.material.depthTest = false;
hoverBox.material.transparent = true;
hoverBox.renderOrder = 20;
scene.add(hoverBox);

function buildingBox(id, box) {
  const c = ctrlById.get(id);
  const d = c.data;
  box.min.set(d.x - d.width / 2 - 0.6, 0, d.z - d.depth / 2 - 0.6);
  box.max.set(d.x + d.width / 2 + 0.6, c.finalHeight + d.parapetHeight + 0.6, d.z + d.depth / 2 + 0.6);
  return box;
}

const tip = $('tip');
function updateHover(clientX, clientY) {
  hoverBox.visible = false;
  if (!tool) {
    clearGhost();
    tip.hidden = true;
    canvas.style.cursor = '';
    return;
  }
  const pk = pickSurface(clientX, clientY);
  const spec = ITEM_BY_KEY[tool];
  const ok = validFor(tool, pk);
  const where = pk ? (pk.buildingId ? nameById.get(pk.buildingId) : '캠퍼스 땅') : '';
  if (pk && where) {
    tip.hidden = false;
    tip.textContent = ok ? where : `${where} · ${spec.target === 'wall' ? '벽에만 부착' : spec.target === 'building' ? '건물에만 장식' : '땅·옥상에만 배치'}`;
    tip.style.transform = `translate(${clientX + 14}px, ${clientY + 16}px)`;
  } else {
    tip.hidden = true;
  }
  canvas.style.cursor = ok ? 'copy' : (pk ? 'not-allowed' : '');
  if (!ok) {
    if (ghost) ghost.visible = false;
    return;
  }
  if (spec.target === 'building') {
    buildingBox(pk.buildingId, hoverBox.box);
    hoverBox.visible = true;
  }
  const rec = makeRecord(tool, pk);
  const optKey = JSON.stringify((spec.options || []).map((o) => toolOpts[o]));
  const key = spec.target === 'building' ? `${tool}|${pk.buildingId}|${optKey}` : `${tool}|${optKey}`;
  const dup = spec.unique && state.items.some((r) => r.type === tool && r.buildingId === pk.buildingId);
  if (key !== ghostKey) {
    clearGhost();
    if (!dup) {
      ghost = toGhost(buildItem({ ...rec, id: 'ghost' }, itemCtx));
      scene.add(ghost);
      ghostKey = key;
    }
  }
  if (!ghost) return;
  ghost.visible = !dup;
  if (spec.target !== 'building') {
    ghost.position.fromArray(rec.pos);
    ghost.rotation.y = rec.rotY;
    ghost.scale.setScalar(rec.scale);
  }
}

// ───────────────────────────────────────────────────────────────────────────
// 선택·이동
// ───────────────────────────────────────────────────────────────────────────

const selBox = new THREE.BoxHelper(undefined, 0xffb020);
selBox.material.depthTest = false;
selBox.material.transparent = true;
selBox.renderOrder = 21;
selBox.visible = false;
scene.add(selBox);

function refreshSelectionBox() {
  const obj = selectedId && objects.get(selectedId);
  if (obj) {
    selBox.setFromObject(obj);
    selBox.visible = true;
  } else {
    selBox.visible = false;
  }
}

function select(id) {
  if (id) finishDrop(id);
  selectedId = id && objects.has(id) ? id : null;
  refreshSelectionBox();
  renderSelPanel();
  updateHint();
}

let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  downInfo = { x: e.clientX, y: e.clientY, t: performance.now() };
  if (tool) return;
  const id = pickDecoration(e.clientX, e.clientY);
  if (!id) return;
  select(id);
  const rec = state.items.find((r) => r.id === id);
  if (ITEM_BY_KEY[rec.type].target === 'building') return;
  drag = { id, before: snapshot(), moved: false };
  controls.enabled = false;
  canvas.setPointerCapture(e.pointerId);
  e.stopImmediatePropagation();
}, { capture: true });

let downInfo = null;
let hoverPending = null;
canvas.addEventListener('pointermove', (e) => {
  if (drag) {
    if (!drag.moved && downInfo && Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y) < 4) return;
    drag.moved = true;
    const rec = state.items.find((r) => r.id === drag.id);
    const pk = pickSurface(e.clientX, e.clientY);
    if (!validFor(rec.type, pk)) return;
    const obj = objects.get(drag.id);
    if (ITEM_BY_KEY[rec.type].target === 'wall') {
      const p = pk.point.clone().addScaledVector(pk.normal, 0.1);
      obj.position.copy(p);
      obj.rotation.y = Math.atan2(pk.normal.x, pk.normal.z);
    } else {
      obj.position.copy(pk.point);
    }
    refreshSelectionBox();
    markShadows();
    return;
  }
  hoverPending = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointerup', (e) => {
  if (drag) {
    const d = drag;
    drag = null;
    controls.enabled = true;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (d.moved) {
      const obj = objects.get(d.id);
      const rec = state.items.find((r) => r.id === d.id);
      pushHistory(d.before);
      rec.pos = obj.position.toArray().map((v) => +v.toFixed(3));
      rec.rotY = +obj.rotation.y.toFixed(4);
      save();
    }
    return;
  }
  if (!downInfo || e.button !== 0) return;
  const moved = Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y);
  downInfo = null;
  if (moved > 6) return;
  if (tool) {
    place(pickSurface(e.clientX, e.clientY));
    updateHover(e.clientX, e.clientY);
  } else if (selectedId) {
    select(null);
  }
});
canvas.addEventListener('pointerleave', () => {
  tip.hidden = true;
  if (ghost) ghost.visible = false;
  hoverBox.visible = false;
});

function rotateSelected(deg) {
  const rec = state.items.find((r) => r.id === selectedId);
  if (!rec || !ITEM_BY_KEY[rec.type].rotatable) return;
  commit(() => {
    rec.rotY = +((rec.rotY || 0) + THREE.MathUtils.degToRad(deg)).toFixed(4);
    objects.get(rec.id).rotation.y = rec.rotY;
  });
  refreshSelectionBox();
  markShadows();
}

function deleteSelected() {
  if (!selectedId) return;
  const id = selectedId;
  commit(() => {
    state.items = state.items.filter((r) => r.id !== id);
    removeObject(id);
  });
  select(null);
  markShadows();
}

// ───────────────────────────────────────────────────────────────────────────
// 화면 판 (장식 고르기·옵션·선택한 장식)
// ───────────────────────────────────────────────────────────────────────────

const SWATCHES = {
  giftColor: { label: '색', list: GIFT_COLORS.map((c) => ({ key: c.key, label: c.label, css: c.hex })) },
  bannerColor: { label: '색', list: BANNER_COLORS.map((c) => ({ key: c.key, label: c.label, css: c.bg, ring: c.fg })) },
  lightScheme: { label: '전구 색', list: LIGHT_SCHEMES.map((s) => ({ key: s.key, label: s.label, css: `linear-gradient(135deg, ${s.colors.join(', ')})` })) },
  balloonSet: { label: '풍선 색', list: BALLOON_SETS.map((s) => ({ key: s.key, label: s.label, css: `conic-gradient(${s.colors.join(', ')}, ${s.colors[0]})` })) },
};

function renderControls(box, spec, values, onChange, onCommit) {
  box.replaceChildren();
  for (const opt of spec.options || []) {
    const row = document.createElement('div');
    row.className = 'opt';
    if (opt === 'text') {
      const lab = document.createElement('label');
      lab.textContent = '문구';
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.maxLength = 24;
      inp.value = values.text || '';
      inp.placeholder = seasonText();
      inp.addEventListener('input', () => onChange('text', inp.value.trim() || seasonText(), false));
      inp.addEventListener('change', () => onCommit && onCommit());
      lab.append(inp);
      row.append(lab);
    } else {
      const sw = SWATCHES[opt];
      const lab = document.createElement('span');
      lab.className = 'optLabel';
      lab.textContent = sw.label;
      const group = document.createElement('div');
      group.className = 'swatches';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', sw.label);
      for (const s of sw.list) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'swatch';
        b.style.background = s.css;
        if (s.ring) b.style.boxShadow = `inset 0 0 0 3px ${s.css === '#ffffff' ? '#1d2f5c' : 'transparent'}`;
        b.title = s.label;
        b.setAttribute('aria-label', s.label);
        b.setAttribute('aria-pressed', String(values[opt] === s.key));
        b.addEventListener('click', () => {
          group.querySelectorAll('.swatch').forEach((x) => x.setAttribute('aria-pressed', 'false'));
          b.setAttribute('aria-pressed', 'true');
          onChange(opt, s.key, true);
        });
        group.append(b);
      }
      row.append(lab, group);
    }
    box.append(row);
  }
  if (spec.scalable) {
    const row = document.createElement('div');
    row.className = 'opt';
    const lab = document.createElement('label');
    lab.textContent = '크기';
    const inp = document.createElement('input');
    inp.type = 'range';
    inp.min = '0.5';
    inp.max = '2.5';
    inp.step = '0.1';
    inp.value = String(values.scale || 1);
    const out = document.createElement('output');
    out.textContent = `${Number(inp.value).toFixed(1)}배`;
    inp.addEventListener('input', () => {
      out.textContent = `${Number(inp.value).toFixed(1)}배`;
      onChange('scale', Number(inp.value), false);
    });
    inp.addEventListener('change', () => onCommit && onCommit());
    lab.append(inp, out);
    row.append(lab);
    box.append(row);
  }
}

const itemsBox = $('items');
let thumbs = {};
try {
  thumbs = renderThumbnails(flagTexture, 128);
} catch (err) {
  console.warn('장식 그림 만들기 실패:', err);
}
ITEMS.forEach((it, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'item';
  b.dataset.key = it.key;
  b.setAttribute('aria-pressed', 'false');
  b.title = `${it.label} (${(i + 1) % 10} 키)`;
  if (thumbs[it.key]) {
    const img = document.createElement('img');
    img.src = thumbs[it.key];
    img.alt = '';
    b.append(img);
  }
  const s = document.createElement('span');
  s.textContent = it.label;
  b.append(s);
  b.addEventListener('click', () => setTool(tool === it.key ? null : it.key));
  itemsBox.append(b);
});

// 시즌 고르기: 장식 칸·날리는 효과·현수막 문구와 색 기본값·한 번에 꾸미기가 함께 바뀜 (놓아 둔 장식은 그대로)
const seasonsBox = $('seasons');
for (const s of SEASONS) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'season';
  b.dataset.season = s.key;
  b.style.setProperty('--c', s.color);
  b.setAttribute('aria-pressed', 'false');
  const dot = document.createElement('i');
  dot.setAttribute('aria-hidden', 'true');
  b.append(dot, document.createTextNode(s.label));
  b.addEventListener('click', () => setSeason(s.key));
  seasonsBox.append(b);
}

function setSeason(key, { quiet = false } = {}) {
  const s = SEASON_BY_KEY[key];
  if (!s) return;
  season = key;
  seasonsBox.querySelectorAll('.season').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.season === key)));
  document.body.style.setProperty('--season', s.color);
  const list = seasonItems(key);
  itemsBox.querySelectorAll('.item').forEach((b) => {
    const idx = list.indexOf(b.dataset.key);
    b.hidden = idx < 0;
    b.style.order = String(idx < 0 ? 99 : idx);
    if (idx >= 0 && idx < 10) b.title = `${ITEM_BY_KEY[b.dataset.key].label} (${(idx + 1) % 10} 키)`;
  });
  Object.assign(toolOpts, s.defaults);
  if (tool && !list.includes(tool)) setTool(null);
  else if (tool) setTool(tool);
  $('snowBtn').textContent = s.effect;
  $('presetBtn').textContent = `${s.label} 배치`;
  setParticleKind(s.particle);
  try { localStorage.setItem(SEASON_KEY, key); } catch (e) { /* 저장 공간이 없으면 건너뜀 */ }
  if (!quiet) showToast(`${s.label} 장식 · 놓아 둔 장식은 그대로`);
}

function setTool(key) {
  tool = key;
  clearGhost();
  hoverBox.visible = false;
  if (key) select(null);
  itemsBox.querySelectorAll('.item').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === key)));
  const box = $('toolOpts');
  if (key) {
    const spec = ITEM_BY_KEY[key];
    $('toolTitle').textContent = `${spec.label} 놓기`;
    renderControls($('toolControls'), spec, toolOpts, (k, v) => {
      toolOpts[k] = v;
      ghostKey = '';
    });
    box.hidden = false;
  } else {
    box.hidden = true;
    canvas.style.cursor = '';
    tip.hidden = true;
  }
  updateHint();
}

function renderSelPanel() {
  const panel = $('selPanel');
  const rec = selectedId && state.items.find((r) => r.id === selectedId);
  if (!rec) {
    panel.hidden = true;
    return;
  }
  const spec = ITEM_BY_KEY[rec.type];
  $('selTitle').textContent = rec.buildingId ? `${spec.label} · ${nameById.get(rec.buildingId)}` : spec.label;
  $('rotL').hidden = $('rotR').hidden = !spec.rotatable;
  let before = null;
  renderControls($('selControls'), spec, rec, (k, v, instant) => {
    if (!before) before = snapshot();
    rec[k] = v;
    if (k === 'scale') {
      objects.get(rec.id).scale.setScalar(v);
      refreshSelectionBox();
      markShadows();
    } else {
      rebuildObject(rec.id);
    }
    if (instant) {
      pushHistory(before);
      before = null;
      save();
    }
  }, () => {
    if (before) {
      pushHistory(before);
      before = null;
      save();
    }
  });
  panel.hidden = false;
}

function updateHint() {
  const h = $('hint');
  if (tool) {
    const t = ITEM_BY_KEY[tool].target;
    h.textContent = t === 'wall' ? '건물 벽 클릭 → 부착 · Esc 취소' : t === 'building' ? '건물 클릭 → 장식 · Esc 취소' : '땅이나 옥상 클릭 → 배치 · Esc 취소';
  } else if (selectedId) {
    h.textContent = '드래그 → 이동 · Q/E 회전 · Delete 삭제 · 빈 곳 클릭 → 선택 해제';
  } else {
    h.textContent = '장식 선택 후 캠퍼스 클릭 → 배치 · 드래그 → 회전 · 휠 → 확대';
  }
}

let toastTimer = 0;
function showToast(text) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

// ───────────────────────────────────────────────────────────────────────────
// 한 번에 꾸미기 (미리 정한 배치)
// ───────────────────────────────────────────────────────────────────────────

const LIGHT_BUILDINGS = ['hq_main', 'hq_connector', 'eng1_east', 'eng1_center_tower', 'eng1_west', 'eng2_west', 'eng2_center', 'eng2_east', 'iacf', 'student_union', 'dorm1', 'dorm2'];
const PRESETS = {
  christmas: {
    label: '크리스마스',
    snow: true,
    night: false,
    items: [
      { type: 'hat', buildingId: 'hq_main', rotY: 2.21 },
      { type: 'hat', buildingId: 'student_union', rotY: 1.87 },
      ...LIGHT_BUILDINGS.map((b) => ({ type: 'lights', buildingId: b, lightScheme: 'multi' })),
      { type: 'tree', pos: [-16, 0, -66], rotY: 1.4, scale: 2.4 },
      ...[-42, -22, -4, 26].map((x) => ({ type: 'tree', pos: [x, 0, -12.3], rotY: 1.5, scale: 0.9 })),
      { type: 'gift', pos: [-7.5, 0, -62.5], rotY: 1.2, scale: 1.3, giftColor: 'red' },
      { type: 'gift', pos: [-24.5, 0, -60.5], rotY: 1.8, scale: 1.2, giftColor: 'blue' },
      { type: 'gift', pos: [-10, 0, -72.5], rotY: 0.8, scale: 1.1, giftColor: 'yellow' },
      { type: 'gift', pos: [-23, 0, -72], rotY: 2.2, scale: 1.3, giftColor: 'green' },
      { type: 'snowman', pos: [31, 0, -11.6], rotY: 1.3, scale: 1 },
      { type: 'snowman', pos: [-12, 0, -44], rotY: 1.5, scale: 1.2 },
      // 현수막은 1·2층 전구 줄 사이 빈 띠(높이 3.7~6.0 m)에 둠
      { type: 'banner', pos: [37.5, 4.82, -4.86], rotY: Math.PI, scale: 0.95, text: '메리 크리스마스', bannerColor: 'red' },
      { type: 'wreath', pos: [-12.75, 14.2, -9.12], rotY: Math.PI, scale: 1.5 },
    ],
  },
  welcome: {
    label: '입학 축하',
    snow: true,
    night: false,
    items: [
      { type: 'banner', pos: [37.5, 9.8, -4.86], rotY: Math.PI, scale: 1, text: '입학을 축하합니다', bannerColor: 'navy' },
      { type: 'banner', pos: [7.75, 9.8, -8.36], rotY: Math.PI, scale: 1, text: '신입생 환영', bannerColor: 'orange' },
      { type: 'balloons', pos: [33.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'school' },
      { type: 'balloons', pos: [46.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'party' },
      { type: 'balloons', pos: [-0.5, 0, -12.6], rotY: 1.2, scale: 1, balloonSet: 'school' },
      { type: 'balloons', pos: [11, 0, -12.6], rotY: 1.2, scale: 1, balloonSet: 'party' },
      ...[-44, -28, -12, 4, 20].map((x) => ({ type: 'flag', pos: [x, 0, -14.6], rotY: Math.PI * 0.5 + 0.9, scale: 1 })),
      { type: 'flag', pos: [-16, 0, -50.5], rotY: 1.6, scale: 1.6 },
      { type: 'lamp', pos: [24.5, 0, -11.8], rotY: 0, scale: 1 },
      { type: 'lamp', pos: [50.5, 0, -9.0], rotY: 0, scale: 1 },
      ...[-42, -22, -4].map((x, i) => ({ type: 'blossom', pos: [x, 0, -12.3], rotY: 0.8 + i, scale: 0.9 })),
      { type: 'blossom', pos: [-16, 0, -66], rotY: 0.4, scale: 1.7 },
      { type: 'tulip', pos: [-7.5, 0, -62.5], rotY: 1.57, scale: 1.1 },
      { type: 'tulip', pos: [-24.5, 0, -60.5], rotY: 1.57, scale: 1.1 },
    ],
  },
  // 아래 시즌 배치의 rotY: 캠퍼스 조감 카메라가 동쪽(+X)에서 서쪽을 보므로 앞면(+Z)이 있는 장식은 약 π/2
  newyear: {
    label: '설날',
    snow: true,
    night: false,
    items: [
      { type: 'banner', pos: [37.5, 9.8, -4.86], rotY: Math.PI, scale: 1, text: '새해 복 많이 받으세요', bannerColor: 'red' },
      { type: 'banner', pos: [7.75, 9.8, -8.36], rotY: Math.PI, scale: 1, text: '설 명절 잘 보내세요', bannerColor: 'navy' },
      ...LIGHT_BUILDINGS.map((b) => ({ type: 'lights', buildingId: b, lightScheme: 'warm' })),
      ...[-42, -22, -4, 26].map((x) => ({ type: 'lantern', pos: [x, 0, -12.3], rotY: 1.5, scale: 1 })),
      { type: 'lantern', pos: [24.5, 0, -11.8], rotY: 1.5, scale: 1 },
      { type: 'lantern', pos: [50.5, 0, -9.0], rotY: 1.5, scale: 1 },
      { type: 'pouch', pos: [-16, 0, -66], rotY: 1.7, scale: 2.4, giftColor: 'red' },
      { type: 'pouch', pos: [-7.5, 0, -62.5], rotY: 1.9, scale: 1.2, giftColor: 'blue' },
      { type: 'pouch', pos: [-24.5, 0, -60.5], rotY: 1.2, scale: 1.2, giftColor: 'yellow' },
      { type: 'pouch', pos: [-10, 0, -72.5], rotY: 1.6, scale: 1.1, giftColor: 'green' },
      { type: 'pouch', pos: [-23, 0, -72], rotY: 1.3, scale: 1.1, giftColor: 'purple' },
      { type: 'kite', pos: [-12, 0, -44], rotY: 1.2, scale: 1.8 },
      { type: 'kite', pos: [-30, 0, -78], rotY: 1.8, scale: 1.6 },
      { type: 'balloons', pos: [33.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'party' },
      { type: 'balloons', pos: [46.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'party' },
    ],
  },
  // 졸업 (2026-12-12): 학사모 2채(대학본부·학생회관), 남쪽 줄 앞 꽃다발, 운동장 가운데 큰 졸업장·꽃다발, 졸업 축하 현수막
  graduation: {
    label: '졸업 축하',
    snow: true,
    night: false,
    items: [
      { type: 'gradcap', buildingId: 'hq_main', rotY: 2.21 },
      { type: 'gradcap', buildingId: 'student_union', rotY: 1.87 },
      { type: 'banner', pos: [37.5, 9.8, -4.86], rotY: Math.PI, scale: 1, text: '졸업을 축하합니다', bannerColor: 'navy' },
      { type: 'banner', pos: [7.75, 9.8, -8.36], rotY: Math.PI, scale: 1, text: '빛나는 앞날을 응원합니다', bannerColor: 'orange' },
      ...LIGHT_BUILDINGS.map((b) => ({ type: 'lights', buildingId: b, lightScheme: 'warm' })),
      { type: 'diploma', pos: [-16, 0, -66], rotY: 1.2, scale: 2.4 },
      { type: 'bouquet', pos: [-7.5, 0, -62.5], rotY: 0.4, scale: 1.3 },
      { type: 'bouquet', pos: [-24.5, 0, -60.5], rotY: 1.6, scale: 1.2 },
      { type: 'diploma', pos: [-10, 0, -72.5], rotY: 0.6, scale: 1 },
      { type: 'diploma', pos: [-23, 0, -72], rotY: 2.3, scale: 1 },
      ...[-42, -22, -4, 26].map((x, i) => ({ type: 'bouquet', pos: [x, 0, -12.3], rotY: 0.6 + i, scale: 0.9 })),
      ...[-44, -28, -12, 4, 20].map((x) => ({ type: 'flag', pos: [x, 0, -14.6], rotY: Math.PI * 0.5 + 0.9, scale: 1 })),
      { type: 'balloons', pos: [33.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'school' },
      { type: 'balloons', pos: [46.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'party' },
    ],
  },
  valentine: {
    label: '발렌타인데이',
    snow: true,
    night: false,
    items: [
      { type: 'banner', pos: [37.5, 4.82, -4.86], rotY: Math.PI, scale: 0.95, text: '해피 발렌타인데이', bannerColor: 'pink' },
      ...LIGHT_BUILDINGS.map((b) => ({ type: 'lights', buildingId: b, lightScheme: 'love' })),
      { type: 'heart', pos: [-16, 0, -66], rotY: 1.57, scale: 2.0 },
      { type: 'heart', pos: [40, 0, -11.6], rotY: 1.57, scale: 1 },
      { type: 'choco', pos: [-7.5, 0, -62.5], rotY: 0.5, scale: 1.5 },
      { type: 'choco', pos: [-24.5, 0, -60.5], rotY: -0.5, scale: 1.4 },
      { type: 'rose', pos: [-10, 0, -72.5], rotY: 0.2, scale: 1.4 },
      { type: 'rose', pos: [-23, 0, -72], rotY: -0.2, scale: 1.4 },
      ...[-42, -22, -4, 26].map((x) => ({ type: 'rose', pos: [x, 0, -12.3], rotY: 0, scale: 1 })),
      { type: 'balloons', pos: [33.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'love' },
      { type: 'balloons', pos: [46.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'love' },
      { type: 'balloons', pos: [-0.5, 0, -12.6], rotY: 1.2, scale: 1, balloonSet: 'love' },
      { type: 'balloons', pos: [11, 0, -12.6], rotY: 1.2, scale: 1, balloonSet: 'love' },
    ],
  },
  children: {
    label: '어린이날',
    snow: true,
    night: false,
    items: [
      { type: 'banner', pos: [37.5, 9.8, -4.86], rotY: Math.PI, scale: 1, text: '즐거운 어린이날', bannerColor: 'orange' },
      { type: 'rainbow', pos: [-16, 0, -66], rotY: 1.57, scale: 1.6 },
      { type: 'hotair', pos: [-12, 0, -44], rotY: 0.4, scale: 1.2 },
      { type: 'hotair', pos: [-38, 0, -70], rotY: -0.6, scale: 1.0 },
      ...[-44, -28, -12, 4, 20].map((x) => ({ type: 'pinwheel', pos: [x, 0, -14.6], rotY: 1.4, scale: 1 })),
      ...[[-7.5, -62.5], [-24.5, -60.5], [-10, -72.5], [-23, -72]].map(([x, z]) => ({ type: 'pinwheel', pos: [x, 0, z], rotY: 1.6, scale: 0.9 })),
      { type: 'balloons', pos: [33.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'party' },
      { type: 'balloons', pos: [46.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'pastel' },
      { type: 'balloons', pos: [-0.5, 0, -12.6], rotY: 1.2, scale: 1, balloonSet: 'pastel' },
      { type: 'balloons', pos: [11, 0, -12.6], rotY: 1.2, scale: 1, balloonSet: 'party' },
      { type: 'flag', pos: [-16, 0, -50.5], rotY: 1.6, scale: 1.6 },
    ],
  },
  chuseok: {
    label: '추석',
    snow: true,
    night: true,
    items: [
      { type: 'moon', pos: [-20, 0, -100], rotY: 0, scale: 1.6 },
      { type: 'banner', pos: [37.5, 9.8, -4.86], rotY: Math.PI, scale: 1, text: '풍성한 한가위 보내세요', bannerColor: 'navy' },
      ...LIGHT_BUILDINGS.map((b) => ({ type: 'lights', buildingId: b, lightScheme: 'warm' })),
      ...[-42, -22, -4, 26].map((x) => ({ type: 'lantern', pos: [x, 0, -12.3], rotY: 1.5, scale: 1 })),
      { type: 'lantern', pos: [24.5, 0, -11.8], rotY: 1.5, scale: 1 },
      { type: 'lantern', pos: [50.5, 0, -9.0], rotY: 1.5, scale: 1 },
      { type: 'songpyeon', pos: [-16, 0, -66], rotY: 0, scale: 2.2 },
      { type: 'persimmon', pos: [-7.5, 0, -62.5], rotY: 0.6, scale: 1.2 },
      { type: 'persimmon', pos: [-24.5, 0, -60.5], rotY: 2.0, scale: 1.2 },
      { type: 'persimmon', pos: [-12, 0, -44], rotY: 1.1, scale: 1.4 },
    ],
  },
  halloween: {
    label: '할로윈',
    snow: true,
    night: true,
    items: [
      { type: 'witchhat', buildingId: 'hq_main', rotY: 2.21 },
      { type: 'witchhat', buildingId: 'student_union', rotY: 1.87 },
      { type: 'banner', pos: [37.5, 4.82, -4.86], rotY: Math.PI, scale: 0.95, text: '해피 할로윈', bannerColor: 'black' },
      ...LIGHT_BUILDINGS.map((b) => ({ type: 'lights', buildingId: b, lightScheme: 'halloween' })),
      { type: 'pumpkin', pos: [-16, 0, -66], rotY: 1.57, scale: 1.8 },
      ...[-42, -22, -4, 26].map((x) => ({ type: 'pumpkin', pos: [x, 0, -12.3], rotY: 1.5, scale: 0.7 })),
      { type: 'pumpkin', pos: [31, 0, -11.6], rotY: 1.5, scale: 0.7 },
      { type: 'ghost', pos: [-7.5, 0, -62.5], rotY: 1.8, scale: 1.2 },
      { type: 'ghost', pos: [-24.5, 0, -60.5], rotY: 1.2, scale: 1.1 },
      { type: 'ghost', pos: [-12, 0, -44], rotY: 1.6, scale: 1.3 },
      { type: 'bats', pos: [-16, 0, -58], rotY: 0, scale: 1.3 },
      { type: 'bats', pos: [40, 0, -14], rotY: 0, scale: 1.0 },
      { type: 'balloons', pos: [46.5, 0, -9.2], rotY: 1.2, scale: 1, balloonSet: 'halloween' },
      { type: 'balloons', pos: [-0.5, 0, -12.6], rotY: 1.2, scale: 1, balloonSet: 'halloween' },
    ],
  },
};

function applyPreset(key = season) {
  const p = PRESETS[key];
  if (!p) return;
  if (SEASON_BY_KEY[key] && key !== season) setSeason(key, { quiet: true });
  const base = { ...DEFAULT_OPTIONS, ...(SEASON_BY_KEY[key] ? SEASON_BY_KEY[key].defaults : {}) };
  commit(() => {
    state.items = p.items.map((r) => ({ ...base, ...r, id: newId() }));
    state.snow = p.snow;
    state.night = p.night;
  });
  select(null);
  rebuildAll();
  applyEffects();
  showToast(`${p.label} 배치 · 되돌리기로 이전 상태 복원`);
}

// ───────────────────────────────────────────────────────────────────────────
// 사진 저장 (화면 판 없이 모형을 가운데에 두고 한 장 그림)
// ───────────────────────────────────────────────────────────────────────────

function savePhoto() {
  const wasGhost = ghost && ghost.visible;
  if (ghost) ghost.visible = false;
  selBox.visible = false;
  hoverBox.visible = false;
  applyViewOffset(viewRect(true));
  renderScene();
  const src = renderer.domElement;
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const s = c.height / 1080;
  const label = 'ICT폴리텍대학 · 우리 학교 꾸미기';
  g.font = `600 ${Math.round(26 * s)}px 'Paperlogy', 'Malgun Gothic', sans-serif`;
  const tw = g.measureText(label).width;
  const pad = 14 * s;
  const ih = 40 * s;
  const iw = emblemImg ? (ih * emblemImg.width) / emblemImg.height : 0;
  const bw = pad * 3 + iw + tw;
  const bh = ih + pad * 1.4;
  const bx = c.width - bw - 24 * s;
  const by = c.height - bh - 24 * s;
  g.fillStyle = 'rgba(255,255,255,0.86)';
  g.beginPath();
  g.roundRect(bx, by, bw, bh, 12 * s);
  g.fill();
  if (emblemImg) g.drawImage(emblemImg, bx + pad, by + (bh - ih) / 2, iw, ih);
  g.fillStyle = '#1d2f5c';
  g.textBaseline = 'middle';
  g.fillText(label, bx + pad * 2 + iw, by + bh / 2 + 1);
  applyViewOffset(viewRect());
  if (ghost) ghost.visible = wasGhost;
  refreshSelectionBox();
  const d = new Date();
  const two = (n) => String(n).padStart(2, '0');
  const name = `우리학교꾸미기_${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.png`;
  c.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast(`사진 저장: ${name}`);
  }, 'image/png');
}

// ───────────────────────────────────────────────────────────────────────────
// 기념일 카드 (2026-12-12, 운영자 「장면 인쇄나 스크린샷을 떠서 각 기념일에 카드를 만드는 기능」)
// 지금 화면(왼쪽 판 뺀 영역)을 카드 사진 칸 비율로 다시 그리고, 시즌 색 틀·무늬·인사말·학교 로고를 얹어
// 엽서 크기(148 × 100 mm, 300 dpi = 1748 × 1181 px) PNG로 저장하거나 엽서 용지로 인쇄
// ───────────────────────────────────────────────────────────────────────────

const CARD_KEY = 'ictCampusDecorate.card';
const CARD_LONG = 1748;
const CARD_SHORT = 1181;
const CARD_LAYOUTS = ['full', 'frame', 'portrait'];
const CARD_FONT_HEAD = "'Gmarket Sans TTF', 'GmarketSansBold', 'Gmarket Sans', 'Paperlogy', 'Malgun Gothic', sans-serif";
const CARD_FONT = "'Paperlogy', '페이퍼로지', 'Pretendard', 'Malgun Gothic', sans-serif";
const cardPrefs = (() => { try { return JSON.parse(localStorage.getItem(CARD_KEY)) || {}; } catch (e) { return {}; } })();
if (!CARD_LAYOUTS.includes(cardPrefs.layout)) cardPrefs.layout = 'full';
const CARD_VIEWS = ['sign', 'front', 'campus', 'current', 'photo'];
if (!CARD_VIEWS.includes(cardPrefs.view)) cardPrefs.view = 'sign';
// 사진찍기에서 고른 포토존·포즈·위치 (카드 「포토존」 구도에 그대로 씀)
if (!cardPrefs.photo || typeof cardPrefs.photo !== 'object') cardPrefs.photo = {};
cardPrefs.logo = cardPrefs.logo !== false;
if (!cardPrefs.texts || typeof cardPrefs.texts !== 'object') cardPrefs.texts = {};
if (typeof cardPrefs.sender !== 'string') cardPrefs.sender = '';   // 학교 로고와 겹치지 않게 비워 둠
const saveCardPrefs = () => { try { localStorage.setItem(CARD_KEY, JSON.stringify(cardPrefs)); } catch (e) { /* 저장만 건너뜀 */ } };
const cardText = () => ({ ...SEASON_BY_KEY[season].card, ...(cardPrefs.texts[season] || {}) });
let cardShots = new Map();

const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixHex = (a, b, t) => {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const rgbaHex = (h, a) => { const [r, gg, b] = hexRgb(h); return `rgba(${r}, ${gg}, ${b}, ${a})`; };

function cardGeom(layout) {
  const m = 56;
  if (layout === 'portrait') {
    const W = CARD_SHORT;
    return { W, H: CARD_LONG, photo: { x: m, y: m, w: W - 2 * m, h: Math.round((W - 2 * m) * 0.9) } };
  }
  const W = CARD_LONG;
  const H = CARD_SHORT;
  if (layout === 'frame') return { W, H, photo: { x: m, y: m, w: W - 2 * m, h: H - m - 250 } };
  return { W, H, photo: { x: 0, y: 0, w: W, h: H } };
}

// 카드 「간판」 구도 (2026-12-12, 운영자 「구도가 너무 조감도같아 ICT폴리텍대학 간판이 나오게」)
// 운동장 쪽(북쪽, 사진 01 방향보다 조금 동쪽)에서 낮은 각도로 대학본부 북면 「ICT폴리텍대학」 간판과
// 남쪽 줄 앞 장식(현수막·트리·눈사람 자리 z ≈ -12)을 함께 담음. 넓은 틀은 제1공학관 동쪽 구간까지
const SIGN_DIR = new THREE.Vector3(0.22, 0.36, -1).normalize();
function signPose(aspect) {
  const wide = aspect >= 1.3;
  const ids = wide ? ['hq_main', 'hq_connector', 'glass_elevator_tower', 'eng1_east'] : ['hq_main', 'hq_connector', 'glass_elevator_tower'];
  const corners = collectCorners(ALL_BUILDINGS.filter((b) => ids.includes(b.id)));
  for (const x of wide ? [-2, 52] : [20, 52]) corners.push(new THREE.Vector3(x, 0, -24));
  return fitCornersPose({ corners, dir: SIGN_DIR, fov: BASE_FOV, aspect, fillX: 0.97, fillY: 0.9, initTarget: new THREE.Vector3(30, 8, 0), initDist: 90 });
}
// 카드 구도 3종 (운영자 「구도는 세 개 정도로 나누면 더 다양한 선택지」): 간판 · 정면 · 조감 (+ 지금 화면)
// 정면: 운동장 위에서 남쪽 줄(제1공학관~대학본부) 전체와 앞 운동장 일부, 대학본부 간판이 보이게 조금 동쪽에서
const FRONT_DIR = new THREE.Vector3(0.18, 0.42, -1).normalize();
const SOUTH_ROW = ['eng1_west', 'eng1_center_tower', 'eng1_east', 'glass_elevator_tower', 'hq_connector', 'hq_main'];
function frontCardPose(aspect) {
  const corners = collectCorners(ALL_BUILDINGS.filter((b) => SOUTH_ROW.includes(b.id)));
  for (const x of [-50, 50]) corners.push(new THREE.Vector3(x, 0, -34));
  return fitCornersPose({ corners, dir: FRONT_DIR, fov: BASE_FOV, aspect, fillX: 0.97, fillY: 0.9, initTarget: new THREE.Vector3(0, 8, -8), initDist: 200 });
}

// ───────────────────────────────────────────────────────────────────────────
// 포토존·캐릭터 그림 (2026-12-12, 운영자 「사진찍기 → 포토존 썸네일 선택 → 포즈·표정 선택 → 3·2·1 촬영 → 사진 저장 / 카드 만들기」,
// 「그냥 이미지를 삽입하는 느낌」) — 3D 캐릭터 대신 운영자 캐릭터 그림을 오려(tools/cut_chibi.py) 사진 앞쪽에 붙임.
// 포토존은 사람 눈높이에 가까운 낮은 시점(사진 찍는 자리), 캐릭터는 사진 아래 끝에 섬
// ───────────────────────────────────────────────────────────────────────────

// 2026-12-12 운영자 「포토존 중에 나무에 올라가거나 하는 불가능한 캐릭터 구도는 수정」 → 모든 포토존은 사람 눈높이(땅 위 2.6 m)
// 카메라를 운동장·코트 바닥 위에 두고, 화면 아래쪽(캐릭터 발 자리)은 가까운 바닥(인조잔디·코트)만 보이게 함.
// 하늘에서 내려다본 「캠퍼스 전체」는 발 디딜 자리가 없어 빼고 학생회관 앞으로 바꿈.
// 카메라는 수평으로 두고(세로선이 기울지 않게) 화면만 위로 옮김(건축 사진의 렌즈 이동, shift = 가상 화면 높이 배율).
// fovH: 가로 화각(도) — 세로 화각은 사진 비율로 계산(세로 카드에서도 건물 폭 유지). top: 담을 건물 꼭대기 높이(m)
// low: 화면 아래 끝이 적어도 이만큼 수평선 아래(기울기, 음수)까지 보이게 — 낮은 계단처럼 가까운 바닥을 담을 때
// subj: 찍는 대상(간판·탑 등)까지 거리와 반폭 — 촬영 때 카메라와 대상 사이 바닥 장식을 잠시 빼는 범위(clearBlockers)
// hz: 지평선 자리(화면 아래에서 비율). 주면 top 대신 이것으로 렌즈 이동을 정함(빈 잔디·차도를 줄이고 하늘 여백을 둘 때)
const eyeZone = ({ pos, look, fovH, top, low = null, subj = null, hz = null }) => (aspect) => {
  let tanV = Math.tan(THREE.MathUtils.degToRad(fovH / 2)) / aspect;
  const d = Math.hypot(look[0] - pos[0], look[1] - pos[2]);
  const T = (top - pos[1]) / d / 0.9;
  if (low != null && T - low > 2 * tanV) tanV = (T - low) / 2;   // 위아래를 다 담도록 넓힘
  const maxShift = low != null ? Math.max(1, 2 + low / tanV) : 1.7;
  const shift = hz != null ? 2 - 2 * hz : THREE.MathUtils.clamp(T / tanV, 1, Math.min(1.8, maxShift));
  const dir = new THREE.Vector2(look[0] - pos[0], look[1] - pos[2]).normalize();
  return {
    position: new THREE.Vector3(...pos),
    target: new THREE.Vector3(look[0], pos[1], look[1]),
    fov: THREE.MathUtils.radToDeg(2 * Math.atan(tanV)),
    shift,
    clear: { x: pos[0], z: pos[2], dx: dir.x, dz: dir.y, tanH: tanV * aspect, dist: subj ? subj.dist : d, halfW: subj ? subj.halfW : 10 },
  };
};
// 2026-12-12 운영자 「포토존 위치 체크해서 추가해줘」(졸업사진 추천 위치 지도 ref/졸업사진_추천위치_지도_20261212.png, 01~05)
// 지도 화소 → 모형 좌표: 운동장(x −48~16, z −107~−24.8)·농구장·족구장 테두리로 맞춤(가로 5.69 px/m, 세로 5.29 px/m).
// 번호 = 사진 찍는 사람 자리, 화살표 = 바라보는 방향. 지도의 「시험 촬영 후 조정」에 따라 화각·위아래 범위·캐릭터 위치는 촬영해 보고 정함
const PHOTO_ZONES = [
  // 전문 사진가 구도 메모(운영자 2026-12-12)에 맞춰 다시 정함. at = 캐릭터 발 자리(화면 가로 비율), scale = 캐릭터 크기, hz = 지평선 자리(아래에서), logo = 로고 구석 고정
  // npc = 함께 찍는 동물 기본값(n 마리 수, set season 시즌 동물 + 정보통신 동물 / ict 정보통신 동물). 2026-12-12 모형 인형 → 동물로 바꿈(이전 인형 목록은 out/npc/v_before_animal/app.js)). 03 「친구 2~4명」·04 학사모 던지기·05 「가족·친구와 걷기」
  // 01 대학본부 간판: 「졸업장·꽃다발을 든 인물 왼쪽 1/3, 학교명 오른쪽 위, 골대는 화면에서 최대한 덜어냄」
  //   지도 자리(18.3, −49)는 농구대 2개가 화면 양쪽에 걸림 → 농구장 북쪽 절반 서쪽(24, −36)으로 들어가 농구대 선을 등지고, 간판 쪽으로 돌려 학교명을 오른쪽 위에. 로고는 왼쪽 위(학교명 자리 비움)
  { key: 'sign', label: '대학본부 간판', side: 'left', at: { left: 0.33 }, prefer: 'diploma', logo: 'left', desc: '대표 졸업사진 · 인물 왼쪽 1/3, 학교명 오른쪽 위, 농구 골대 제외', title: '농구장 안 북서쪽에서 본 대학본부 「ICT폴리텍대학」 간판(지도 01)',
    pose: eyeZone({ pos: [24, 1.8, -36], look: [53.5, -4.75], fovH: 60, top: 27, subj: { dist: 36, halfW: 11 } }) },
  // 02 제1공학관 중앙 아치탑: 「아치 창과 출입구의 대칭, 중앙 깃대가 머리와 겹치지 않게」. 운동장 가운데에서 정남쪽 아치탑(x −12.75) 대칭축, 캐릭터는 가운데.
  //   시험 촬영: 지도 자리(z −72)·눈높이 2.6 m는 학사모가 아치 창 3개를 가림 → 6 m 앞·눈높이 1.6 m·탑 꼭대기를 화면 위 끝에 붙여 아치 창이 머리 위로.
  //   졸업·입학 배치의 가운데 깃발(−12, −14.6, 기둥 9.2 m)은 이 거리에서 깃발이 캐릭터 가슴 높이라 몸 뒤에 가려지고 머리 위로 솟지 않음
  //   2026-12-12 운영자 「제1공학관 꽃다발」: 꽃다발 포즈(입학 시즌 그림)를 시즌과 상관없이 먼저 고름(preferAll). 그 방향 그림이 없는 주인공(동물)은 그대로
  //   같은 날 「제1공학관에 축하 문구도」: caption 'banner' = 인물 반대쪽 날개 벽에 시즌 카드 문구 현수막(drawZoneBanner)
  { key: 'arch', label: '제1공학관 아치탑', side: 'center', prefer: 'bouquet', preferAll: true, caption: 'banner', desc: '정면 기념사진 · 아치 창과 출입구 대칭, 깃대와 머리 겹침 없음', title: '운동장 가운데에서 본 제1공학관 중앙 아치탑(지도 02)',
    pose: eyeZone({ pos: [-12.75, 1.6, -66], look: [-12.75, -9], fovH: 42, top: 24, low: -0.06, subj: { dist: 56, halfW: 9 } }) },
  // 03 남쪽 관람석 계단: 「낮은 계단이므로 가까이 접근해 인물과 표정을 크게」. 관람석(높이 0.1 m × 5단) 앞 8 m(z −31)로 다가가 캐릭터 1.2배,
  //   계단 띠가 캐릭터 뒤 화면 아래쪽에, 위는 제1공학관 서쪽 동 창(건물 위 끝은 잘림)
  { key: 'stands', label: '남쪽 관람석 계단', side: 'right', at: { right: 0.68 }, scale: 1.2, npc: { n: 2, set: 'season' }, desc: '친구 사진 · 근접 촬영, 인물과 표정 크게', title: '운동장 남쪽에서 가까이 본 관람석 계단과 제1공학관(지도 03)',
    pose: eyeZone({ pos: [-26, 1.6, -31], look: [-26, -8.25], fovH: 62, top: 23, hz: 0.4, subj: { dist: 9, halfW: 12 } }) },
  // 04 운동장 학사모: 「남동쪽 학교 건물을 배경으로 학사모 던지기·점프, 빈 잔디는 줄이고 모자 위 여백」
  //   지도 자리(−38, −92)는 건물이 멀어 화면 절반이 빈 잔디 → 운동장 북서쪽 안(−30, −80)·낮은 눈높이 1.2 m·화각 46°로 건물을 키우고 지평선을 아래 30 %에
  { key: 'capfield', label: '운동장 학사모', side: 'left', at: { left: 0.3 }, scale: 0.95, prefer: 'capthrow', preferAll: true, npc: { n: 2, set: 'season' }, desc: '학사모 던지기·점프 · 빈 잔디 축소, 모자 위 여백', title: '운동장 북서쪽에서 남동쪽으로 본 제1공학관(지도 04)',
    pose: eyeZone({ pos: [-30, 1.2, -80], look: [8, -7], fovH: 46, top: 20, hz: 0.3, subj: { dist: 30, halfW: 8 } }) },
  // 05 동쪽 가로수길: 「북쪽을 바라보며 걷거나 뒤돌아보는 사진, 길의 깊이를 살리고 전경 나무와 차도 비중을 줄임」
  //   가로수(도로 서쪽 가장자리, 6.6 m 간격, 가지 아래 끝이 눈높이 근처)는 인도에서는 바로 앞 1그루가 화면 위 절반을 덮음 → 차도 가운데(53.2, −36)에서
  //   가로수 줄과 4.7 m 떨어져 서고, 산학협력관 쪽으로 조금 왼쪽을 봄(차도·학교 밖 둔덕 비중 축소). 인도와 경계석 줄이 화면 가운데로 모여 길의 깊이
  //   2026-12-12 운영자 「가로수길 꽃잎 효과」: fx 'petal' = 사진 위 날리는 꽃잎(drawPetals)
  { key: 'eastwalk', label: '동쪽 가로수길', side: 'left', at: { left: 0.3 }, npc: { n: 2, set: 'season' }, fx: 'petal', desc: '가족·친구 동행 · 길의 깊이, 전경 나무와 차도 비중 축소', title: '동쪽 길에서 북쪽으로 본 가로수길과 산학협력관(지도 05)',
    pose: eyeZone({ pos: [53.2, 1.8, -36], look: [36, -105], fovH: 40, top: 30, hz: 0.46, subj: { dist: 20, halfW: 4 } }) },
  // 운동장 북쪽에서 남쪽 줄(제1공학관~대학본부) 전체
  { key: 'field', label: '운동장', side: 'right', desc: '남쪽 건물 줄 전체', title: '운동장에서 본 제1공학관~대학본부 건물 줄', pose: eyeZone({ pos: [2, 2.6, -94], look: [2, 0], fovH: 60, top: 30 }) },
  // 운동장 동쪽(족구장 옆)에서 북쪽 산학협력관(옥상 간판까지). 시즌 배치 장식 무리(운동장 가운데 x -30~-7)는 화면 밖
  { key: 'iacf', label: '산학협력관', side: 'left', desc: '옥상 「산학협력관」 글자까지', title: '운동장에서 본 산학협력관', pose: eyeZone({ pos: [6, 2.6, -56], look: [22, -117], fovH: 50, top: 33 }) },
  // 운동장 남서쪽에서 북서쪽 학생회관 동면. 시즌 배치 장식 무리는 화면 오른쪽 밖
  { key: 'union', label: '학생회관', side: 'right', desc: '학생회관 동면', title: '운동장에서 본 학생회관', pose: eyeZone({ pos: [-30, 2.6, -44], look: [-69, -75], fovH: 52, top: 27 }) },
];
const ZONE_BY_KEY = Object.fromEntries(PHOTO_ZONES.map((z) => [z.key, z]));
// 주인공 고르기(2026-12-12 운영자 「사진을 찍기 싫어하는 학생에게는 캐릭터 선택」 → 「둘 다」): 기본 캐릭터 + 학생 캐릭터(그림을 받으면) + 동물 12종.
// 포즈 키 하나로 주인공이 정해짐(hero). 학생 캐릭터는 CHIBI_POSES 항목에 hero: 'student1' 같은 이름을 붙이면 따로 묶이고 HERO_LABELS의 이름으로 나옴
// (그림 기준 학생캐릭터_그림_제작기준_20261212.md). 동물 주인공은 함께 찍는 동물 그림(4방향 + 추가 포즈)을 캐릭터 크기로 씀(fh 그대로, 함께 찍을 때만 × ANIMAL_SIZE)
const HERO_LABELS = { chibi: '기본 캐릭터' };
const heroOf = (p) => p?.hero || 'chibi';
// 2026-12-13 동물 공통 포즈(인사하기·양손 하트·점프·학사모 던지기, 앞모습)를 동물 주인공 포즈로도 씀. 포즈 키는 캐릭터 포즈 키와 같음
const ANIMAL_POSE_LABELS = { wave: '인사하기', heart: '양손 하트', jump: '점프', capthrow: '학사모 던지기' };
const ANIMAL_HERO_POSES = ANIMAL_POSES.map((a) => ({
  key: `hero_${a.key}`, hero: `animal:${a.animal}`, animal: a.animal, season: null, pose: a.pose || 'stand',
  label: ANIMAL_POSE_LABELS[a.pose] || '기본 자세', view: a.view, body: 'full', file: a.file,
  w: a.w, h: a.h, fh: a.fh, lift: a.lift || 0, fx: a.fx, fw: a.fw,
}));
const ALL_POSES = [...CHIBI_POSES, ...ANIMAL_HERO_POSES];
const POSE_BY_KEY = Object.fromEntries(ALL_POSES.map((p) => [p.key, p]));
const PHOTO_SIDES = ['left', 'center', 'right'];
// 방향 버튼: 2026-12-12 운영자 64장 묶음(16포즈 × 앞·뒤·옆 90도·옆 270도)부터 오른쪽·왼쪽을 보는 옆모습 추가(diag·side는 4 × 2 시트용)
const CHIBI_VIEWS = [['front', '앞모습'], ['left', '왼쪽 옆모습'], ['right', '오른쪽 옆모습'], ['diag', '비스듬히'], ['side', '옆모습'], ['back', '뒷모습']].filter(([v]) => CHIBI_POSES.some((p) => p.view === v));

// 그림은 처음 쓸 때 한 번만 불러 둠 (오프라인판은 파일 안에 든 그림)
const assetUrl = (rel) => new URL(rel, import.meta.url).href;
const chibiLoading = new Map();
const chibiLoaded = new Map();
function chibiImage(meta) {
  if (!chibiLoading.has(meta.key)) {
    chibiLoading.set(meta.key, loadImage(meta.file).then((img) => { if (img) chibiLoaded.set(meta.key, img); else chibiLoading.delete(meta.key); return img; }));   // 못 불러오면 다음에 다시 시도
  }
  return chibiLoading.get(meta.key);
}

// 캐릭터 자리: 전신은 사진 높이의 62 %로 발을 아래 끝 조금 위에, 그림 칸 아래에서 잘린 반신은 70 %로 아래 끝에 붙임
// 캐릭터 자리: 기준 키(01 인사하기 그림) = 사진 높이의 62%, 발은 사진 아래에서 3.5% 위의 땅 선.
// 포즈마다 그림 높이 배율(fh)·땅에서 뜬 높이(lift)·발 자리(fx·fw)를 chibi_poses.js에서 읽어 캐릭터 크기를 맞춤
// (풍선·트리처럼 소품이 큰 그림도 캐릭터 몸은 같은 크기). 위치 버튼은 발 자리를 사진 폭 20%·50%·80%에 둠
// zone: 포토존별 구도(at = 왼쪽·가운데·오른쪽 발 자리 비율, scale = 캐릭터 크기 배율)
const SIDE_AT = { left: 0.2, center: 0.5, right: 0.8 };
function chibiBox(meta, rect, side, flip = false, zone = null) {
  const full = meta.body === 'full';
  const base = rect.h * (full ? 0.62 : 0.7) * (zone?.scale || 1);
  const h = base * (meta.fh || 1);
  const w = (h * meta.w) / meta.h;
  const fx = flip ? 1 - (meta.fx ?? 0.5) : (meta.fx ?? 0.5);
  const cx = rect.x + rect.w * (zone?.at?.[side] ?? SIDE_AT[side] ?? 0.8);
  const x = Math.max(rect.x + rect.w * 0.02, Math.min(rect.x + rect.w * 0.98 - w, cx - w * fx));
  const ground = full ? rect.y + rect.h * 0.965 : rect.y + rect.h;
  const lift = full ? base * (meta.lift || 0) : 0;
  return { x, y: ground - lift - h, w, h, full, ground, lift, base, footX: x + w * fx, footW: w * (meta.fw ?? 0.6) };
}
function drawChibi(g, img, meta, rect, side, flip = false, zone = null) {
  const b = chibiBox(meta, rect, side, flip, zone);
  paintFigure(g, img, b, rect, flip);
  return b;
}
// 사람 그림 하나(캐릭터·NPC 공통): 발밑 그림자 → 그림(좌우 반전 가능)
function paintFigure(g, img, b, rect, flip = false) {
  g.save();
  g.beginPath();
  g.rect(rect.x, rect.y, rect.w, rect.h);
  g.clip();
  if (b.full) {   // 발밑 그림자(뛰어오른 포즈는 땅 선에 작고 옅게)
    const air = Math.min(1, b.lift / (b.base * 0.12));
    g.save();
    g.filter = `blur(${Math.max(2, Math.round(b.base * (0.012 + air * 0.01)))}px)`;
    g.fillStyle = `rgba(20, 24, 30, ${0.3 - air * 0.12})`;
    g.beginPath();
    const rx = Math.max(b.base * 0.1, Math.min(b.base * 0.42, b.footW * 0.62)) * (1 - air * 0.35);
    g.ellipse(b.footX, b.ground - b.base * 0.01, rx, b.base * 0.026 * (1 - air * 0.3), 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.shadowColor = 'rgba(0, 0, 0, 0.22)';
  g.shadowBlur = b.h * 0.03;
  g.shadowOffsetY = b.h * 0.008;
  if (flip) {   // 좌우 반전(그림자 방향은 그대로)
    g.translate(b.x + b.w, 0);
    g.scale(-1, 1);
    g.drawImage(img, 0, b.y, b.w, b.h);
  } else g.drawImage(img, b.x, b.y, b.w, b.h);
  g.restore();
}

// ── 함께 찍는 동물 ── 2026-12-12 운영자 「인형맞아?그냥 캐릭터로 하면 안돼?」 → 드라이브 「동물 NPC」에 동물 캐릭터 12종 × 4방향(앞·뒤·옆 90°·옆 270°)
// 시즌마다 그 시즌 동물 1종(설날 한복 토끼·발렌타인데이 하트 곰·입학 꽃다발 강아지·어린이날 풍선 판다·추석 달토끼·할로윈 검은 고양이·
// 크리스마스 순록·졸업 학사모 부엉이) + 정보통신 동물 4종(안테나 토끼·와이파이 고양이·로봇 강아지·UTP 여우). 그림은 tools/cut_animals.py가 오림.
// 이전 단계: 생성 그림 사람 8장(「AI가 만든 느낌」, ref/NPC·out/npc/보관) → 얼굴 없는 건축 모형 인형 18종(figures.js, 파일만 남김, 사본 out/npc/v_before_animal/)
// 자리는 원근대로: 캐릭터보다 한 걸음 뒤(NPC_DEPTH)에 서서 발과 머리가 모두 지평선 쪽으로 다가감(발 높이 = 지평선 + (캐릭터 발 − 지평선) × 깊이 배율).
// 방향: 캐릭터가 앞모습·뒷모습이면 동물도 같은 방향, 옆모습이면 동물은 캐릭터 쪽을 봄.
const NPC_MAX = 3;
const ICT_ANIMALS = ['antenna_rabbit', 'wifi_cat', 'robot_puppy', 'utp_fox'];
const NPC_SETS = {
  season: { label: '시즌 동물' },   // 지금 시즌 동물 + 정보통신 동물
  ict: { label: '정보통신 동물' },
};
const ANIMAL_BY_KEY = Object.fromEntries(ANIMAL_POSES.map((p) => [p.key, p]));
const ANIMAL_SIZE = 0.7;               // 동물 그림 키 = 서 있는 자리 키 × fh(캐릭터 기준 키 대비 원본 그림 높이) × 이 배율 → 캐릭터 옆 작은 동물
const NPC_DEPTH = [0.9, 0.86, 0.82];   // 캐릭터 대비 깊이 배율(가까운 동물부터)
// 정보통신 동물 4종은 무작위 순서(운영자 매니페스트 ref/캐릭터/animal-npc-manifest.js의 randomIctNpc와 같은 뜻, 2026-12-12).
// 사진찍기 창을 열 때와 구성 버튼을 누를 때만 새로 섞고 그 순서를 저장해 미리보기·촬영·카드가 같은 동물을 씀(섞기 전에는 기본 순서)
function shuffledIct() {
  const a = [...ICT_ANIMALS];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function ictOrder() {
  const o = cardPrefs.photo?.ictOrder;
  return Array.isArray(o) && o.length === ICT_ANIMALS.length && ICT_ANIMALS.every((k) => o.includes(k)) ? o : ICT_ANIMALS;
}
const animalLabel = (name) => ANIMAL_POSES.find((p) => p.animal === name)?.label || name;
// pose = 캐릭터 포즈 키: 같은 포즈 그림(추가 포즈, 예: 학사모 던지기 부엉이·안테나 토끼)이 있는 정보통신 동물을 먼저 뽑음
// exclude = 주인공으로 고른 동물(같은 동물이 함께 찍히지 않게)
function npcPicks(set, n, pose = null, exclude = null) {
  const own = ANIMAL_POSES.find((p) => !p.pose && p.season === season)?.animal;
  const has = (a) => (pose && ANIMAL_POSES.some((p) => p.animal === a && p.pose === pose) ? 1 : 0);
  const ict = pose ? [...ictOrder()].sort((a, b) => has(b) - has(a)) : ictOrder();
  const list = (set === 'ict' ? ict : [own, ...ict].filter(Boolean)).filter((a) => a !== exclude);
  return list.slice(0, Math.max(0, Math.min(NPC_MAX, n | 0)));
}
// 동물 그림은 처음 쓸 때 4방향을 한 번에 불러 둠
const animalLoading = new Map();
const animalLoaded = new Map();
function animalImages(names) {
  const metas = ANIMAL_POSES.filter((p) => names.includes(p.animal));
  return Promise.all(metas.map((m) => {
    if (!animalLoading.has(m.key)) animalLoading.set(m.key, loadImage(m.file).then((img) => { if (img) animalLoaded.set(m.key, img); return img; }));
    return animalLoading.get(m.key);
  }));
}
const animalReady = (names) => ANIMAL_POSES.filter((p) => names.includes(p.animal)).every((p) => animalLoaded.has(p.key));
// d = 캐릭터 기준 동물 자리(1 오른쪽, −1 왼쪽). 캐릭터 그림이 좌우 반전이면 옆모습 방향도 반대
function animalView(meta, d, flip = false) {
  const v = meta?.view;
  if (v === 'back') return 'back';
  if (v === 'left' || v === 'right' || v === 'side') return d > 0 ? 'left' : 'right';   // 캐릭터 쪽을 봄
  return 'front';
}
// 캐릭터와 같은 포즈·방향의 추가 그림이 있으면 그 그림(예: 캐릭터 학사모 던지기 앞모습 → 부엉이도 학사모 던지기), 없으면 기본 4방향.
// 2026-12-13부터 12종 모두 공통 포즈 4개(인사하기 wave·양손 하트 heart·점프 jump·학사모 던지기 capthrow, 앞모습)가 있음
function animalSprite(name, view, pose = null) {
  const m = (pose && ANIMAL_BY_KEY[`${name}_${pose}_${view[0]}`]) || ANIMAL_BY_KEY[`${name}_${view[0]}`] || ANIMAL_BY_KEY[`${name}_f`];
  const img = m && animalLoaded.get(m.key);
  return img ? { ...m, img } : null;
}
// 자리: 캐릭터가 왼쪽이면 오른쪽으로, 오른쪽이면 왼쪽으로, 가운데면 양쪽 번갈아. bounds: 동물이 설 수 있는 가로 범위(비율, 사진 가득 카드는 왼쪽 아래 글자 자리를 비움)
// 간격(2026-12-12 운영자 「겹침 줄이기」): 고정 간격(키 × 0.4, 사진 밖으로 나가면 0.2까지 좁힘) 대신 그림 폭 기준.
// 캐릭터 몸 가장자리(발 자리 ± 키 × 0.18)에서 시작해, 이웃 그림의 마주 보는 끝(발 자리에서 그림 끝까지 거리)을 NPC_GAP 비율로 띄움.
// 동물 그림은 몸에 꼭 맞게 잘려 있어 그림 끝이 맞닿는 1.0이 기본(첫 시험 0.8은 예전 고정 간격과 거의 같아 겹침이 그대로였음).
// 캐릭터 몸 반폭 키 × 0.18 = 운영자가 괜찮다고 한 아치탑 사진(캐릭터 그림과 첫 동물이 약 40화소 겹침)과 비슷하게, 포즈와 관계없이 같은 값(학사모 던지기·점프처럼 그림이나 발 폭이 달라도).
// 맨 끝 그림이 사진 밖으로 나가면 그 쪽 간격을 NPC_GAP_MIN까지 좁히고, 그래도 나가면 동물 크기를 NPC_SHRINK_MIN까지 함께 줄임
// (고치기 전 포토존 8곳 사진 out/photo/animal3/before/, 고친 뒤 after/)
const npcDirs = (side, n) => Array.from({ length: n }, (_, i) => (side === 'left' ? 1 : side === 'right' ? -1 : i % 2 ? -1 : 1));
const NPC_GAP = 1;            // 마주 보는 두 그림 끝 거리의 몇 배만큼 띄우는지(1 = 그림 끝이 맞닿음)
const NPC_GAP_MIN = 0.75;     // 자리가 모자랄 때 좁히는 한도
const NPC_SHRINK_MIN = 0.8;   // 그래도 모자랄 때 동물 크기를 줄이는 한도
function npcBoxes(mb, rect, side, sprites, zone = null, bounds = [0, 1], horizonY = null, animalMain = false) {
  const unit = rect.h * 0.62 * (zone?.scale || 1);   // 캐릭터 기준 키
  const headY = mb.full ? mb.ground - mb.base : rect.y + rect.h - mb.base;
  const footMain = headY + unit;   // 캐릭터 발 줄
  const hz = horizonY != null && horizonY < footMain - 4 ? horizonY : null;
  const dirs = npcDirs(side, sprites.length);
  const charHalf = unit * 0.18;   // 캐릭터 몸 반폭
  // 동물 주인공(2026-12-13): 캐릭터와 달리 그림 폭이 포즈마다 크게 달라(강아지 점프의 펼친 귀 등) 고정 반폭이면 옆 동물이 거의 가려짐
  // → 발 자리에서 그림 끝까지 거리의 0.8배(그림 끝이 조금 겹침)와 고정 반폭 중 큰 값
  const half = (d) => (animalMain ? Math.max(charHalf, (d > 0 ? mb.x + mb.w - mb.footX : mb.footX - mb.x) * 0.8) : charHalf);
  const limit = { 1: rect.x + rect.w * Math.min(0.99, bounds[1]), '-1': rect.x + rect.w * Math.max(0.01, bounds[0]) };
  const place = (gap, size) => {
    const edge = { 1: mb.footX + half(1), '-1': mb.footX - half(-1) };   // 쪽마다 앞 그림이 끝난 자리
    return sprites.map((m, i) => {
      const d = dirs[i];
      const stand = unit * NPC_DEPTH[i];
      const ground = hz != null ? hz + (footMain - hz) * NPC_DEPTH[i] : headY + stand;
      const unitA = stand * ANIMAL_SIZE * size;   // 이 동물 자리의 캐릭터 기준 키(fh·lift의 단위)
      const h = unitA * (m.fh || 1);
      const lift = unitA * (m.lift || 0);         // 점프 그림(2026-12-13 공통 포즈)은 땅에서 띄움 → 발밑 그림자가 작고 옅어짐
      const w = (h * m.w) / m.h;
      const fx = m.flip ? 1 - (m.fx ?? 0.5) : (m.fx ?? 0.5);
      const near = d > 0 ? w * fx : w * (1 - fx);   // 발 자리 → 캐릭터 쪽 그림 끝
      const cx = edge[d] + d * near * gap[d];
      edge[d] = cx + d * (w - near) * gap[d];
      return { x: cx - w * fx, y: ground - lift - h, w, h, full: true, ground, lift, base: unitA, footX: cx, footW: w * (m.fw ?? 0.6), dir: d };
    });
  };
  const over = (boxes, d) => {
    const ends = boxes.filter((b) => b.dir === d);
    if (!ends.length) return 0;
    return d > 0 ? Math.max(...ends.map((b) => b.x + b.w)) - limit[1] : limit['-1'] - Math.min(...ends.map((b) => b.x));
  };
  const gap = { 1: NPC_GAP, '-1': NPC_GAP };
  let size = 1;
  for (const d of [1, -1]) {
    while (gap[d] > NPC_GAP_MIN + 1e-6 && over(place(gap, size), d) > 0) gap[d] = Math.max(NPC_GAP_MIN, gap[d] - 0.05);
  }
  while (size > NPC_SHRINK_MIN + 1e-6 && [1, -1].some((d) => over(place(gap, size), d) > 0)) size = Math.max(NPC_SHRINK_MIN, size - 0.05);
  return place(gap, size);
}
// 캐릭터와 함께 찍는 동물: 먼 동물부터 그리고 캐릭터를 맨 앞에. names = 동물 이름(그림은 animalImages로 미리 불러 둠), main.look = 지평선을 따올 포토존(없으면 main.zone).
// 돌려주는 left·right = 무리 전체의 가로 범위
function drawPeople(g, rect, main, names = [], bounds = [0, 1]) {
  const mb = chibiBox(main.meta, rect, main.side, main.flip, main.zone);
  const look = main.look || main.zone;
  const dirs = npcDirs(main.side, names.length);
  // 추가 포즈 그림(학사모 던지기)은 캐릭터 왼쪽에 서면 좌우 반전: 던진 학사모가 캐릭터 머리 쪽이 아닌 바깥쪽으로 날아가게(2026-12-12 시험 촬영)
  const sprites = names.map((n, i) => {
    const s = animalSprite(n, animalView(main.meta, dirs[i], main.flip), main.meta?.pose);
    if (s) s.flip = s.pose === 'capthrow' && dirs[i] < 0;   // 2026-12-13 공통 포즈 중 학사모 던지기만(나머지는 원본 방향 그대로)
    return s;
  }).filter(Boolean);
  // 지평선: 사진 배경은 이 칸 크기로 찍은 포토존 사진(captureScene) — 수평 카메라 + 렌즈 이동이라 지평선 = 칸 위에서 높이 × shift / 2
  const pose = sprites.length && look?.pose ? look.pose(rect.w / rect.h) : null;
  const horizonY = pose ? rect.y + (rect.h * Math.max(1, pose.shift || 1)) / 2 : null;
  const boxes = sprites.length ? npcBoxes(mb, rect, main.side, sprites, main.zone, bounds, horizonY, !!main.meta?.animal) : [];
  for (let i = boxes.length - 1; i >= 0; i--) paintFigure(g, sprites[i].img, boxes[i], rect, !!sprites[i].flip);
  if (main.img) paintFigure(g, main.img, mb, rect, main.flip);
  const all = [mb, ...boxes];
  return { main: mb, npcs: boxes, left: Math.min(...all.map((b) => b.x)), right: Math.max(...all.map((b) => b.x + b.w)) };
}

const CARD_POSES = { sign: signPose, front: frontCardPose, campus: (aspect) => VIEWS.campus(aspect), photo: (aspect) => (ZONE_BY_KEY[cardPrefs.photo.zone] || PHOTO_ZONES[0]).pose(aspect) };

// 간판·정면·조감 구도면 정해 둔 시점, 「지금 화면」이면 지금 보이는 영역(가로·세로 모두)이 다 들어가도록 w × h 비율로 다시 그림
// (선택 상자·놓기 미리보기는 숨김, 그린 뒤 카메라는 원래대로)
// 포토존 촬영 때 카메라 앞을 가리는 바닥 장식(건물에 붙인 현수막·전구·모자 등은 빼지 않음)을 잠시 숨김.
// 가까운 것(15 m 안, 화면 안)과 카메라~찍는 대상 사이 좁은 길목(대상 반폭으로 넓어지는 사다리꼴)에 든 것
const blockBox = new THREE.Box3();
function clearBlockers(cl) {
  const out = [];
  for (const rec of state.items) {
    if (rec.buildingId) continue;
    const o = objects.get(rec.id);
    if (!o || !o.visible) continue;
    // 장식 크기(가로 반지름)까지 셈: 카메라 바로 옆 큰 트리처럼 중심은 화면 밖이어도 가지가 화면을 덮는 경우
    const box = blockBox.setFromObject(o);
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    const r = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    const vx = cx - cl.x, vz = cz - cl.z;
    const along = vx * cl.dx + vz * cl.dz;
    if (along + r <= 0.3) continue;
    const side = Math.abs(-vx * cl.dz + vz * cl.dx);
    const near = along - r < 15 && side - r < Math.max(along, 0.5) * cl.tanH + 3;
    // 찍는 건물 앞 8 m 안(현수막·풍선처럼 배경이 되는 장식)은 남김
    const lane = along < cl.dist - 8 && side - r < (Math.max(along, 0) * cl.halfW) / cl.dist + 2.5;
    if (near || lane) {
      o.visible = false;
      out.push(o);
    }
  }
  return out;
}
function captureScene(w, h, fixedPose = null) {
  for (const d of [...drops]) finishDrop(d.id);
  const wasGhost = ghost && ghost.visible;
  if (ghost) ghost.visible = false;
  selBox.visible = false;
  hoverBox.visible = false;
  const r = viewRect();
  const t0 = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
  const preset = fixedPose ? null : CARD_POSES[cardPrefs.view];
  const pose = fixedPose || (preset ? preset(w / h) : null);
  const tanV = pose ? Math.tan(THREE.MathUtils.degToRad((pose.fov || BASE_FOV) / 2)) : Math.max(t0, (t0 * (r.w / r.h)) / (w / h));
  const savedPos = camera.position.clone();
  const savedQuat = camera.quaternion.clone();
  if (pose) {
    camera.position.copy(pose.position);
    camera.lookAt(pose.target);
  }
  const hidden = pose && pose.clear && cardPrefs.photo?.clear !== false ? clearBlockers(pose.clear) : [];
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  if (composer) { composer.setPixelRatio(1); composer.setSize(w, h); }
  if (pose && pose.shift > 1) {
    // 수평 카메라 + 화면 위로 옮김: 세로 shift배 큰 가상 화면의 맨 위 w × h만 그림
    camera.aspect = w / (h * pose.shift);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanV * pose.shift));
    camera.setViewOffset(w, h * pose.shift, 0, 0, w, h);
  } else {
    camera.clearViewOffset();
    camera.aspect = w / h;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanV));
  }
  camera.updateProjectionMatrix();
  renderScene();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(renderer.domElement, 0, 0, w, h);
  c.hiddenCount = hidden.length;
  for (const o of hidden) o.visible = true;
  camera.position.copy(savedPos);
  camera.quaternion.copy(savedQuat);
  renderer.setPixelRatio(pixelRatio);
  if (composer) composer.setPixelRatio(pixelRatio);
  onResize();
  if (ghost) ghost.visible = wasGhost;
  refreshSelectionBox();
  return c;
}

function roundRectPath(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function wrapText(g, text, maxW) {
  const out = [];
  for (const para of String(text || '').split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      const t = line ? `${line} ${word}` : word;
      if (!line || g.measureText(t).width <= maxW) line = t;
      else { out.push(line); line = word; }
    }
    if (line) out.push(line);
  }
  return out;
}

// 글자 크기를 줄여 가며 maxLines 줄·maxW 폭 안에 맞춤
function fitText(g, text, family, weight, size, minSize, maxW, maxLines) {
  for (let sz = size; ; sz = Math.max(minSize, Math.floor(sz * 0.92))) {
    g.font = `${weight} ${sz}px ${family}`;
    const lines = wrapText(g, text, maxW);
    const ok = lines.length <= maxLines && lines.every((l) => g.measureText(l).width <= maxW);
    if (ok || sz === minSize) return { lines: lines.slice(0, maxLines), size: sz, font: g.font };
  }
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 시즌 무늬 (날리는 효과와 같은 종류: 눈·하트·벚꽃잎·색종이·반딧불이·낙엽)
function drawMotif(g, kind, x, y, r, rot, rnd) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  if (kind === 'snow') {
    g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    g.lineWidth = Math.max(2, r * 0.13);
    g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(-r, 0); g.lineTo(r, 0);
      for (const sx of [-1, 1]) {
        g.moveTo(sx * r * 0.55, 0); g.lineTo(sx * r * 0.8, r * 0.22);
        g.moveTo(sx * r * 0.55, 0); g.lineTo(sx * r * 0.8, -r * 0.22);
      }
      g.stroke();
    }
  } else if (kind === 'heart') {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 196, 214, 0.55)';
    g.beginPath();
    g.moveTo(0, r * 0.9);
    g.bezierCurveTo(-r * 1.3, 0, -r * 0.8, -r * 1.0, 0, -r * 0.35);
    g.bezierCurveTo(r * 0.8, -r * 1.0, r * 1.3, 0, 0, r * 0.9);
    g.fill();
  } else if (kind === 'petal') {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255, 236, 243, 0.75)' : 'rgba(255, 255, 255, 0.6)';
    g.beginPath();
    g.ellipse(0, 0, r * 0.5, r, 0, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'confetti') {
    const cols = ['#ffd23f', '#ffffff', '#ff7aa2', '#7ee0c3', '#ffa94d', '#b38cff'];
    g.fillStyle = cols[Math.floor(rnd() * cols.length)];
    g.globalAlpha = 0.85;
    g.fillRect(-r * 0.3, -r * 0.65, r * 0.6, r * 1.3);
  } else if (kind === 'firefly') {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, 'rgba(255, 244, 180, 0.95)');
    gr.addColorStop(0.25, 'rgba(255, 226, 120, 0.55)');
    gr.addColorStop(1, 'rgba(255, 226, 120, 0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
  } else if (kind === 'leaf') {
    const cols = ['#f2a33a', '#e0702c', '#f6c453', '#c9452b'];
    g.fillStyle = cols[Math.floor(rnd() * cols.length)];
    g.globalAlpha = 0.85;
    g.beginPath();
    g.moveTo(0, -r);
    g.quadraticCurveTo(r * 0.75, 0, 0, r);
    g.quadraticCurveTo(-r * 0.75, 0, 0, -r);
    g.fill();
    g.strokeStyle = 'rgba(90, 40, 20, 0.45)';
    g.lineWidth = Math.max(1.5, r * 0.07);
    g.beginPath();
    g.moveTo(0, -r * 0.85); g.lineTo(0, r * 1.15);
    g.stroke();
  }
  g.restore();
}

// keep: 무늬를 두지 않는 영역(사진·글자·로고) — 글자 뒤에 무늬가 겹쳐 읽기 어렵지 않게
function drawMotifs(g, kind, W, H, seed, count, keep = []) {
  const rnd = mulberry(seed);
  let placed = 0;
  for (let i = 0; i < count * 6 && placed < count; i++) {
    const r = 12 + rnd() * 24;
    const x = rnd() * W;
    const y = rnd() * H;
    const rot = rnd() * Math.PI * 2;
    if (keep.some((k) => x > k.x - r && x < k.x + k.w + r && y > k.y - r && y < k.y + k.h + r)) continue;
    drawMotif(g, kind, x, y, r, rot, rnd);
    placed++;
  }
}

// 흰 둥근 판 위 엠블럼 + 「ICT폴리텍대학」 글자 (학교 CI 원본 그림)
function logoPillMetrics(h) {
  const pad = h * 0.2;
  const ih = h - pad * 2;
  const ew = emblemImg ? (ih * emblemImg.width) / emblemImg.height : 0;
  const wh = ih * 0.5;
  const ww = wordmarkImg ? (wh * wordmarkImg.width) / wordmarkImg.height : 0;
  return { pad, ih, ew, wh, ww, w: pad * 2 + ew + (ww ? pad * 0.9 + ww : 0) + pad * 0.4 };
}
function drawLogoPill(g, x, y, h, align) {
  const { pad, ih, ew, wh, ww, w } = logoPillMetrics(h);
  const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  g.save();
  g.shadowColor = 'rgba(0, 0, 0, 0.18)';
  g.shadowBlur = h * 0.25;
  g.fillStyle = 'rgba(255, 255, 255, 0.95)';
  roundRectPath(g, x0, y, w, h, h / 2);
  g.fill();
  g.restore();
  if (emblemImg) g.drawImage(emblemImg, x0 + pad * 1.2, y + pad, ew, ih);
  if (wordmarkImg) g.drawImage(wordmarkImg, x0 + pad * 1.2 + ew + pad * 0.9, y + (h - wh) / 2, ww, wh);
  return w;
}

function drawPhotoFramed(g, shot, p, radius) {
  g.save();
  g.shadowColor = 'rgba(0, 0, 0, 0.28)';
  g.shadowBlur = 34;
  g.shadowOffsetY = 8;
  g.fillStyle = '#ffffff';
  roundRectPath(g, p.x - 10, p.y - 10, p.w + 20, p.h + 20, radius + 8);
  g.fill();
  g.restore();
  g.save();
  roundRectPath(g, p.x, p.y, p.w, p.h, radius);
  g.clip();
  g.drawImage(shot, p.x, p.y, p.w, p.h);
  g.restore();
}

function drawLines(g, fit, x, y, lineH, align, color, shadow) {
  g.save();
  g.font = fit.font;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  if (shadow) { g.shadowColor = 'rgba(0, 0, 0, 0.35)'; g.shadowBlur = 14; g.shadowOffsetY = 3; }
  fit.lines.forEach((l, i) => g.fillText(l, x, y + i * lineH));
  g.restore();
}

function drawCard() {
  const layout = cardPrefs.layout;
  const G = cardGeom(layout);
  const c = $('cardCanvas');
  if (c.width !== G.W) c.width = G.W;
  if (c.height !== G.H) c.height = G.H;
  const p = G.photo;
  const chibi = cardPrefs.view === 'photo' ? cardChibi() : null;
  const PP = cardPrefs.photo;
  const shotKey = `${cardPrefs.view}:${cardPrefs.view === 'photo' ? PP.zone : ''}:${p.w}x${p.h}`;
  if (!cardShots.has(shotKey)) cardShots.set(shotKey, captureScene(p.w, p.h));
  let shot = cardShots.get(shotKey);
  if (chibi && layout !== 'full') {
    // 테두리·세로 틀: 사진 칸 안에 고른 위치 그대로
    const withChibi = document.createElement('canvas');
    withChibi.width = shot.width;
    withChibi.height = shot.height;
    const wg = withChibi.getContext('2d');
    wg.drawImage(shot, 0, 0);
    drawPeopleFx(wg, { x: 0, y: 0, w: shot.width, h: shot.height }, chibi, chibi.npcs);   // 가로수길 꽃잎도 사진과 같게
    shot = withChibi;
  }
  const g = c.getContext('2d');
  const s = SEASON_BY_KEY[season];
  const txt = cardText();
  const title = (txt.title || '').trim();
  const msg = (txt.message || '').trim();
  const from = (cardPrefs.sender || '').trim();
  const dark = mixHex(s.color, '#000000', 0.45);
  const seed = SEASONS.findIndex((x) => x.key === season) * 7919 + 17;
  const white = '#ffffff';
  const soft = 'rgba(255, 255, 255, 0.94)';

  // 글자·로고는 먼저 자리만 잡고(ops), 무늬 금지 영역(keep)을 모은 뒤 무늬 → 글자 순서로 그림
  const ops = [];
  const keep = [];
  const addText = (fit, x, y, lh, align, color, shadow) => {
    g.font = fit.font;
    const w = Math.max(0, ...fit.lines.map((l) => g.measureText(l).width));
    const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    keep.push({ x: x0 - 20, y: y - fit.size - 12, w: w + 40, h: (fit.lines.length - 1) * lh + fit.size * 1.3 + 24 });
    ops.push(() => drawLines(g, fit, x, y, lh, align, color, shadow));
  };
  const addLogo = (x, y, h, align) => {
    const { w } = logoPillMetrics(h);
    const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    keep.push({ x: x0 - 16, y: y - 16, w: w + 32, h: h + 32 });
    ops.push(() => drawLogoPill(g, x, y, h, align));
    return w;
  };
  const one = (text, size, weight = 600, family = CARD_FONT) => ({ lines: [text], size, font: `${weight} ${size}px ${family}` });

  g.save();
  g.clearRect(0, 0, G.W, G.H);
  if (layout === 'full') {
    g.drawImage(shot, 0, 0, G.W, G.H);
    const y0 = G.H * 0.48;
    const gr = g.createLinearGradient(0, y0, 0, G.H);
    gr.addColorStop(0, rgbaHex(dark, 0));
    gr.addColorStop(0.5, rgbaHex(dark, 0.6));
    gr.addColorStop(1, rgbaHex(dark, 0.9));
    g.fillStyle = gr;
    g.fillRect(0, y0, G.W, G.H - y0);
    // 사진 가득 틀의 캐릭터: 글자(왼쪽 아래)를 피해 오른쪽에 세움(그라데이션 위에 그려 어두워지지 않게)
    // 함께 찍는 사람은 캐릭터 왼쪽으로 줄지음: 왼쪽 아래 글자를 가리지 않게 화면 오른쪽 58 % 안에 조금 작게(0.85배) 세우고,
    // 글자 오른쪽 끝은 무리 왼쪽 끝 기준(시험 카드에서 3명이 「Congratulations」 글자와 겹쳐서)
    const many = !!chibi?.npcs?.length;
    const sc = (chibi?.zone?.scale || 1) * (many ? 0.85 : 1);
    const grp = chibi ? drawPeople(g, { x: 0, y: 0, w: G.W, h: G.H }, { ...chibi, side: 'right', zone: { scale: sc }, look: chibi.zone }, chibi.npcs, [0.42, 1]) : null;
    const cb = grp && { ...grp.main, x: grp.left };
    g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    g.lineWidth = 4;
    roundRectPath(g, 28, 28, G.W - 56, G.H - 56, 22);
    g.stroke();
    if (cardPrefs.logo) addLogo(G.W - 64, 60, 84, 'right');
    const L = 84;
    const textR = cb ? Math.max(G.W * 0.45, cb.x - 36) : G.W - L;   // 글자 오른쪽 끝
    let base = G.H - 80;
    let senderW = 0;
    if (from) {
      const fs0 = fitText(g, from, CARD_FONT, 600, 36, 24, cb ? textR - L : G.W * 0.34, 1);
      g.font = fs0.font;
      senderW = g.measureText(fs0.lines[0] || '').width;
      if (cb) {   // 캐릭터가 오른쪽 아래를 차지하면 보내는 사람은 왼쪽 맨 아래 줄
        addText(fs0, L, base, 0, 'left', soft, true);
        base -= fs0.size * 1.6;
        senderW = 0;
      } else addText(fs0, G.W - L, base, 0, 'right', soft, true);
    }
    let top = base;   // 맨 아래 줄 기준선부터 위로 쌓음
    let lastSize = 0;
    if (msg) {
      const fm = fitText(g, msg, CARD_FONT, 600, 46, 30, textR - L - (senderW ? senderW + 48 : 0), 2);
      const lh = fm.size * 1.4;
      top = base - (fm.lines.length - 1) * lh;
      addText(fm, L, top, lh, 'left', white, true);
      lastSize = fm.size;
    }
    if (title) {
      const ft = fitText(g, title, CARD_FONT_HEAD, 700, 104, 56, textR - L, 2);
      const lh = ft.size * 1.12;
      const tb = msg ? top - (lastSize * 0.78 + ft.size * 0.42) : base - (from && !cb ? 70 : 0);
      addText(ft, L, tb - (ft.lines.length - 1) * lh, lh, 'left', white, true);
    }
    ops.forEach((f) => f());
  } else {
    // 시즌 색 바탕 + 흰 테 사진 + 무늬(사진·글자·로고 자리 피함)
    const gr = g.createLinearGradient(0, 0, G.W, G.H);
    gr.addColorStop(0, mixHex(s.color, '#ffffff', 0.12));
    gr.addColorStop(1, dark);
    g.fillStyle = gr;
    g.fillRect(0, 0, G.W, G.H);
    keep.push({ x: p.x - 14, y: p.y - 14, w: p.w + 28, h: p.h + 28 });
    const below = p.y + p.h + 10;
    if (layout === 'frame') {
      const L = 66;
      const bandTop = below;
      const bandH = G.H - bandTop;
      // 오른쪽: 로고 + 보내는 사람 (띠 가운데)
      let rightW = 0;
      const fs0 = from ? fitText(g, from, CARD_FONT, 600, 34, 24, G.W * 0.3, 1) : null;
      const logoH = cardPrefs.logo ? 76 : 0;
      const rightH = logoH + (fs0 ? (logoH ? 22 : 0) + fs0.size : 0);
      let ry = bandTop + (bandH - rightH) / 2;
      if (logoH) { rightW = addLogo(G.W - L, ry, logoH, 'right'); ry += logoH + 22; }
      if (fs0) {
        g.font = fs0.font;
        rightW = Math.max(rightW, g.measureText(fs0.lines[0]).width);
        addText(fs0, G.W - L, ry + fs0.size * 0.8, 0, 'right', soft, false);
      }
      // 왼쪽: 제목 + 인사말 (띠 가운데)
      const maxW = G.W - 2 * L - (rightW ? rightW + 56 : 0);
      const ft = title ? fitText(g, title, CARD_FONT_HEAD, 700, 80, 44, maxW, msg ? 1 : 2) : null;
      const fm = msg ? fitText(g, msg, CARD_FONT, 600, 42, 28, maxW, title ? 1 : 2) : null;
      const tH = ft ? ft.size + (ft.lines.length - 1) * ft.size * 1.12 : 0;
      const mH = fm ? fm.size + (fm.lines.length - 1) * fm.size * 1.4 : 0;
      const gap = ft && fm ? 26 : 0;
      let y = bandTop + (bandH - (tH + gap + mH)) / 2;
      if (ft) { addText(ft, L, y + ft.size * 0.8, ft.size * 1.12, 'left', white, false); y += tH + gap; }
      if (fm) addText(fm, L, y + fm.size * 0.8, fm.size * 1.4, 'left', soft, false);
    } else {
      const cx = G.W / 2;
      const maxW = G.W - 2 * 80;
      const logoH = cardPrefs.logo ? 84 : 0;
      const logoY = G.H - 66 - logoH;
      if (logoH) addLogo(cx, logoY, logoH, 'center');
      const ft = title ? fitText(g, title, CARD_FONT_HEAD, 700, 96, 52, maxW, 2) : null;
      const fm = msg ? fitText(g, msg, CARD_FONT, 600, 48, 30, maxW, 3) : null;
      const fs0 = from ? fitText(g, from, CARD_FONT, 600, 38, 26, maxW, 1) : null;
      const blocks = [];
      if (ft) blocks.push({ fit: ft, lh: ft.size * 1.15, color: white });
      if (fm) blocks.push({ fit: fm, lh: fm.size * 1.45, color: soft });
      if (fs0) blocks.push({ fit: fs0, lh: 0, color: 'rgba(255, 255, 255, 0.88)' });
      const gaps = [0, 34, 46];
      const hOf = (b) => b.fit.size + (b.fit.lines.length - 1) * b.lh;
      const total = blocks.reduce((sum, b, i) => sum + hOf(b) + (i ? gaps[Math.min(i, 2)] : 0), 0);
      const areaTop = below + 24;
      const areaBottom = (logoH ? logoY : G.H - 40) - 24;
      let y = areaTop + Math.max(0, (areaBottom - areaTop - total) / 2);
      blocks.forEach((b, i) => {
        if (i) y += gaps[Math.min(i, 2)];
        addText(b.fit, cx, y + b.fit.size * 0.8, b.lh, 'center', b.color, false);
        y += hOf(b);
      });
    }
    drawMotifs(g, s.particle, G.W, G.H, seed, layout === 'portrait' ? 70 : 60, keep);
    drawPhotoFramed(g, shot, p, 22);
    ops.forEach((f) => f());
  }
  g.restore();
}

function syncCardInputs() {
  const t = cardText();
  $('cardTitleIn').value = t.title || '';
  $('cardMsgIn').value = t.message || '';
  $('cardFromIn').value = cardPrefs.sender;
  $('cardLogoIn').checked = cardPrefs.logo;
  document.querySelectorAll('#cardDlg [data-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === cardPrefs.layout)));
  document.querySelectorAll('#cardDlg [data-cardview]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cardview === cardPrefs.view)));
  $('cardDlg').style.setProperty('--season', SEASON_BY_KEY[season].color);
}

function openCard() {
  if (tool) setTool(null);
  select(null);
  cardShots = new Map();
  syncCardInputs();
  $('cardStatus').textContent = `${SEASON_BY_KEY[season].label} 카드 · 시즌을 바꾸면 기본 문구도 바뀜`;
  $('cardDlg').showModal();
  drawCard();
}

function onCardText() {
  cardPrefs.texts[season] = { title: $('cardTitleIn').value, message: $('cardMsgIn').value };
  cardPrefs.sender = $('cardFromIn').value;
  saveCardPrefs();
  drawCard();
}

function stampNow() {
  const d = new Date();
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
}

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function saveCard() {
  const name = `우리학교카드_${SEASON_BY_KEY[season].label}_${stampNow()}.png`;
  $('cardCanvas').toBlob((blob) => {
    if (!blob) return;
    downloadBlob(blob, name);
    $('cardStatus').textContent = `저장: ${name}`;
  }, 'image/png');
}

function printCard() {
  const portrait = cardPrefs.layout === 'portrait';
  $('printPage').textContent = `@page { size: ${portrait ? '100mm 148mm' : '148mm 100mm'}; margin: 0; }`;
  $('cardStatus').textContent = `인쇄 용지 ${portrait ? '100 × 148' : '148 × 100'} mm(엽서) · 여백 없음 · 배율 100%`;
  const img = $('printImg');
  img.onload = () => {
    img.onload = null;
    setTimeout(() => window.print(), 30);
  };
  img.src = $('cardCanvas').toDataURL('image/png');
}

$('cardBtn').addEventListener('click', openCard);
$('cardClose').addEventListener('click', () => $('cardDlg').close());
$('cardDlg').addEventListener('click', (e) => { if (e.target === $('cardDlg')) $('cardDlg').close(); });
document.querySelectorAll('#cardDlg [data-layout]').forEach((b) => b.addEventListener('click', () => {
  cardPrefs.layout = b.dataset.layout;
  saveCardPrefs();
  syncCardInputs();
  drawCard();
}));
document.querySelectorAll('#cardDlg [data-cardview]').forEach((b) => b.addEventListener('click', () => {
  cardPrefs.view = b.dataset.cardview;
  saveCardPrefs();
  syncCardInputs();
  drawCard();
}));
for (const id of ['cardTitleIn', 'cardMsgIn', 'cardFromIn']) $(id).addEventListener('input', onCardText);
$('cardLogoIn').addEventListener('change', () => {
  cardPrefs.logo = $('cardLogoIn').checked;
  saveCardPrefs();
  drawCard();
});
$('cardReset').addEventListener('click', () => {
  delete cardPrefs.texts[season];
  saveCardPrefs();
  syncCardInputs();
  drawCard();
});
$('cardSave').addEventListener('click', saveCard);
$('cardPrint').addEventListener('click', printCard);

// 카드 「포토존」 구도의 캐릭터: 그림이 아직 안 불러졌으면 불러온 뒤 카드를 다시 그림
function cardChibi() {
  const meta = POSE_BY_KEY[cardPrefs.photo.pose] || defaultPose('front');
  if (!meta) return null;
  const img = chibiLoaded.get(meta.key);
  if (!img) {
    chibiImage(meta).then((im) => { if (im && $('cardDlg').open && cardPrefs.view === 'photo') drawCard(); });
    return null;
  }
  const zone = cardPrefs.view === 'photo' ? ZONE_BY_KEY[cardPrefs.photo.zone] : null;
  const npcs = zone ? npcPicks(npcSetKey(), npcCount(), meta.pose, meta.animal) : [];   // 함께 찍는 동물(이름)
  if (npcs.length && !animalReady(npcs)) animalImages(npcs).then(() => { if ($('cardDlg').open && cardPrefs.view === 'photo') drawCard(); });
  return { meta, img, side: cardPrefs.photo.side || 'right', flip: !!cardPrefs.photo.flip, zone, npcs };
}

// ───────────────────────────────────────────────────────────────────────────
// 사진찍기: 포토존 → 포즈·표정(앞·옆·뒷모습) → 위치 → 3·2·1 촬영 → 사진 저장 / 카드 만들기
// ───────────────────────────────────────────────────────────────────────────

const PHOTO_W = 1800;
const PHOTO_H = 1200;
const PP = cardPrefs.photo;
if (!ZONE_BY_KEY[PP.zone]) PP.zone = 'sign';
if (!PHOTO_SIDES.includes(PP.side)) PP.side = ZONE_BY_KEY[PP.zone].side;
if (!POSE_BY_KEY[PP.pose]) delete PP.pose;
const photoState = { view: 'front', bg: new Map(), thumbs: null, final: null, busy: false, tok: 0, run: 0 };   // run: 촬영 번호(창을 닫으면 바뀌어 진행 중 촬영이 멈춤)
// 함께 찍는 동물 수·구성: 고르지 않았으면 포토존 기본값(예전 저장값 friends·family는 시즌 동물로)
function npcCount() {
  return Number.isInteger(PP.npc) ? Math.max(0, Math.min(NPC_MAX, PP.npc)) : ZONE_BY_KEY[PP.zone]?.npc?.n ?? 0;
}
function npcSetKey() {
  return NPC_SETS[PP.npcSet] ? PP.npcSet : NPC_SETS[ZONE_BY_KEY[PP.zone]?.npc?.set] ? ZONE_BY_KEY[PP.zone].npc.set : 'season';
}
const npcNow = () => npcPicks(npcSetKey(), npcCount(), photoPose()?.pose, photoPose()?.animal);

// 포즈 순서: 지금 시즌 포즈 → 모든 시즌용(인사하기 등) → 다른 시즌(시즌 순서대로)
// 주인공 목록: 기본 캐릭터 → 학생 캐릭터(CHIBI_POSES의 hero 이름 순서) → 지금 시즌 동물 → 정보통신 동물 → 다른 시즌 동물
function heroList() {
  const out = [{ key: 'chibi', label: HERO_LABELS.chibi }];
  for (const p of CHIBI_POSES) if (p.hero && !out.some((h) => h.key === p.hero)) out.push({ key: p.hero, label: HERO_LABELS[p.hero] || p.hero });
  const animals = [];
  for (const a of ANIMAL_POSES) if (!a.pose && !animals.some((x) => x.animal === a.animal)) animals.push(a);
  const rank = (a) => (a.season === season ? 0 : a.season === 'ict' ? 1 : 2);
  animals.sort((a, b) => rank(a) - rank(b));
  for (const a of animals) out.push({ key: `animal:${a.animal}`, label: a.label, animal: a.animal });
  return out;
}
function currentHero() {
  const p = POSE_BY_KEY[PP.pose];
  if (p) return heroOf(p);
  return ALL_POSES.some((x) => heroOf(x) === PP.hero) ? PP.hero : 'chibi';
}
function posesFor(view, hero = currentHero()) {
  const order = (p) => (p.season === season ? 0 : p.season == null ? 1 : 2 + SEASONS.findIndex((x) => x.key === p.season));
  return ALL_POSES.filter((p) => heroOf(p) === hero && p.view === view).sort((a, b) => order(a) - order(b));
}
function defaultPose(view, hero = currentHero()) {
  return posesFor(view, hero)[0] || posesFor('front', hero)[0] || CHIBI_POSES[0] || null;
}
// 사진 아래 상태 줄의 이름(동물 주인공은 동물 이름까지)
const poseName = (m) => (m?.animal ? `${animalLabel(m.animal)} ${m.label}` : m?.label || '');
function photoPose() {
  return POSE_BY_KEY[PP.pose] || defaultPose(photoState.view);
}

function zoneBg(zone, w, h) {
  const key = `${zone.key}:${w}x${h}:${PP.clear !== false}`;
  if (!photoState.bg.has(key)) photoState.bg.set(key, captureScene(w, h, zone.pose(w / h)));
  return photoState.bg.get(key);
}

function renderZoneThumbs() {
  const box = $('zoneList');
  box.replaceChildren();
  for (const z of PHOTO_ZONES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zoneBtn';
    b.dataset.zone = z.key;
    b.title = z.title;
    b.setAttribute('aria-pressed', String(z.key === PP.zone));
    const img = document.createElement('img');
    img.alt = '';
    img.src = zoneBg(z, 360, 240).toDataURL('image/jpeg', 0.85);
    const span = document.createElement('span');
    span.textContent = z.label;
    b.append(img, span);
    b.addEventListener('click', () => {
      PP.zone = z.key;
      PP.side = z.side;
      PP.npc = z.npc?.n ?? 0;
      PP.npcSet = z.npc?.set ?? 'season';
      // 학사모처럼 자리에 맞는 포즈가 있으면 그 포즈로(같은 방향 그림 중). preferAll이 없으면 그 포즈의 시즌일 때만(간판 앞 졸업장은 졸업 시즌만)
      const pref = z.prefer && posesFor(photoState.view).find((p) => p.pose === z.prefer && (z.preferAll || p.season === season));
      if (pref) PP.pose = pref.key;
      saveCardPrefs();
      photoState.final = null;
      syncPhotoUI();
      drawPhotoPreview();
      setPhotoStep(2);
    });
    box.append(b);
  }
}

// 주인공 고르기 줄: 앞모습 그림 썸네일. 바꾸면 같은 방향·같은 포즈 그림이 있으면 그것, 없으면 그 방향 첫 포즈
function renderHeroList() {
  const box = $('heroList');
  box.replaceChildren();
  for (const h of heroList()) {
    const thumb = defaultPose('front', h.key);
    if (!thumb) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'poseBtn heroBtn';
    b.dataset.hero = h.key;
    b.title = h.label;
    b.setAttribute('aria-pressed', String(h.key === currentHero()));
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.src = assetUrl((h.key === 'chibi' && POSE_BY_KEY.wave?.file) || thumb.file);
    const span = document.createElement('span');
    span.textContent = h.label;
    b.append(img, span);
    b.addEventListener('click', () => {
      if (h.key === currentHero()) return;
      const cur = photoPose();
      PP.hero = h.key;
      if (!posesFor(photoState.view, h.key).length) photoState.view = 'front';
      const same = cur && posesFor(photoState.view, h.key).find((p) => p.pose === cur.pose && p.season === cur.season);
      PP.pose = (same || defaultPose(photoState.view, h.key))?.key;
      saveCardPrefs();
      photoState.final = null;
      renderPoseList();
      syncPhotoUI();
      drawPhotoPreview();
      setPhotoStep(2);
    });
    box.append(b);
  }
}

function renderPoseList() {
  const box = $('poseList');
  box.replaceChildren();
  for (const p of posesFor(photoState.view)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'poseBtn';
    b.dataset.pose = p.key;
    const seasonLabel = p.season ? SEASON_BY_KEY[p.season]?.label : '';
    b.title = seasonLabel ? `${seasonLabel} · ${p.label}` : p.label;
    b.setAttribute('aria-pressed', String(p.key === photoPose()?.key));
    if (p.season === season) b.classList.add('now');
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.src = assetUrl(p.file);
    const span = document.createElement('span');
    span.textContent = p.label;
    b.append(img, span);
    b.addEventListener('click', () => {
      PP.pose = p.key;
      saveCardPrefs();
      photoState.final = null;
      syncPhotoUI();
      drawPhotoPreview();
      setPhotoStep(3);
    });
    box.append(b);
  }
}

function syncPhotoUI() {
  document.querySelectorAll('#zoneList [data-zone]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.zone === PP.zone)));
  document.querySelectorAll('#poseList [data-pose]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pose === photoPose()?.key)));
  document.querySelectorAll('#heroList [data-hero]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hero === currentHero())));
  document.querySelectorAll('#photoDlg [data-pview]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.pview === photoState.view));
    b.disabled = !posesFor(b.dataset.pview).length;   // 그 주인공에 없는 방향
  });
  document.querySelectorAll('#photoDlg [data-pside]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pside === PP.side)));
  $('flipBtn').setAttribute('aria-pressed', String(!!PP.flip));
  document.querySelectorAll('#photoDlg [data-npc]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.npc) === npcCount())));
  document.querySelectorAll('#photoDlg [data-npcset]').forEach((b) => b.setAttribute('aria-pressed', String(npcCount() > 0 && b.dataset.npcset === npcSetKey())));
  $('blockBtn').setAttribute('aria-pressed', String(PP.clear !== false));
  const done = !!photoState.final;
  $('photoSave').disabled = !done;
  $('photoCard').disabled = !done;
  $('shootBtn').textContent = done ? '다시 찍기 3·2·1' : '3·2·1 촬영';
  $('photoDlg').style.setProperty('--season', SEASON_BY_KEY[season].color);
}

function setPhotoStep(n) {
  document.querySelectorAll('#photoSteps [data-step]').forEach((li) => {
    const k = Number(li.dataset.step);
    li.classList.toggle('on', k === n);
    li.classList.toggle('done', k < n);
  });
}

// 포토존 날리는 꽃잎(2026-12-12, 포토존 fx: 'petal'). 씨앗이 같아 미리보기(가로 900)와 촬영본(1800)의 꽃잎 자리가 같음.
// 뒤쪽 꽃잎(작고 조금 옅음)은 인물보다 먼저, 앞쪽 꽃잎(큼)은 인물 위에 그리되 인물 상자 위 45 %(얼굴 쪽)는 비움
const ZONE_FX_LABEL = { petal: '꽃잎 날림' };

// 포토존 축하 현수막(2026-12-12, 포토존 caption: 'banner'). 제1공학관 아치탑은 정면 사진이라 날개 벽이 화면과 나란함 →
// 평면 현수막을 벽에 건 모양으로 그려도 어색하지 않음. 문구는 시즌 카드 문구(카드에서 고친 문구 그대로, 졸업은 「졸업을 축하합니다」),
// 색은 시즌 현수막 기본색(3D 현수막과 같은 바탕·안쪽 테두리·글자). 자리는 인물 반대쪽 날개 벽(아치 창·간판·로고와 겹치지 않음),
// 인물보다 먼저 그려 벽에 걸린 것처럼 인물 뒤에 둠. 기념 카드는 카드 문구가 따로 있어 넣지 않음
const BANNER_PHOTO_FONT = "'Paperlogy', '페이퍼로지', 'Gmarket Sans TTF', 'GmarketSansBold', 'Malgun Gothic', sans-serif";
const zoneBannerText = () => (cardText().message || seasonText() || '').trim().slice(0, 24);
function drawZoneBanner(g, rect, zone, side) {
  if (zone?.caption !== 'banner') return;
  const text = zoneBannerText();
  if (!text) return;
  const sd = SEASON_BY_KEY[season] || SEASON_BY_KEY.christmas;
  const col = BANNER_COLORS.find((c) => c.key === sd.defaults?.bannerColor) || BANNER_COLORS.find((c) => c.key === 'navy');
  const k = rect.h / 1200;
  const w = rect.w * 0.27, h = rect.h * 0.072;
  const cx = rect.x + rect.w * (side === 'right' ? 0.156 : 0.844), cy = rect.y + rect.h * 0.355;
  const x0 = cx - w / 2, y0 = cy - h / 2;
  g.save();
  // 묶은 끈: 위 두 모서리에서 벽 고리까지
  g.strokeStyle = 'rgba(40, 40, 48, 0.75)';
  g.lineWidth = Math.max(1, 2.2 * k);
  g.fillStyle = 'rgba(40, 40, 48, 0.85)';
  for (const ex of [x0 + 10 * k, x0 + w - 10 * k]) {
    g.beginPath(); g.moveTo(ex, y0 + 4 * k); g.lineTo(ex, y0 - 20 * k); g.stroke();
    g.beginPath(); g.arc(ex, y0 - 21 * k, 3.2 * k, 0, Math.PI * 2); g.fill();
  }
  // 천: 그림자 → 바탕 → 안쪽 테두리 → 글자
  g.shadowColor = 'rgba(0, 0, 0, 0.28)';
  g.shadowBlur = 12 * k;
  g.shadowOffsetY = 6 * k;
  g.fillStyle = col.bg;
  g.fillRect(x0, y0, w, h);
  g.shadowColor = 'transparent';
  g.globalAlpha = 0.6;
  g.strokeStyle = col.fg;
  g.lineWidth = 2.4 * k;
  const ins = 6 * k;
  g.strokeRect(x0 + ins, y0 + ins, w - ins * 2, h - ins * 2);
  g.globalAlpha = 1;
  const ft = fitText(g, text, BANNER_PHOTO_FONT, 800, Math.round(50 * k), Math.max(10, Math.round(26 * k)), w - 44 * k, 1);
  g.font = ft.font;
  g.fillStyle = col.fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ft.lines[0] || text, cx, cy + h * 0.03);
  g.restore();
}
const PETAL_COLS = ['#f9c5d5', '#f6b0c6', '#ffd6e3', '#fff0f5'];
const PETAL_FIELD = (() => {
  const rnd = mulberry(1212);
  return Array.from({ length: 96 }, () => {
    const front = rnd() < 0.28;
    return {
      x: rnd(), y: rnd() * 0.96, front,
      r: front ? 0.012 + rnd() * 0.008 : 0.0045 + rnd() * 0.0055,
      rot: rnd() * Math.PI * 2, tilt: 0.35 + rnd() * 0.65,
      col: PETAL_COLS[Math.floor(rnd() * PETAL_COLS.length)], a: front ? 0.95 : 0.65 + rnd() * 0.25,
    };
  });
})();
function drawPetal(g, x, y, r, p) {
  g.save();
  g.translate(x, y);
  g.rotate(p.rot);
  g.scale(p.tilt, 1);   // 비스듬히 보이는 꽃잎
  g.globalAlpha = p.a;
  g.shadowColor = 'rgba(150, 60, 90, 0.22)';
  g.shadowBlur = r * 0.5;
  g.shadowOffsetY = r * 0.15;
  const gr = g.createLinearGradient(0, r, 0, -r);
  gr.addColorStop(0, '#ef9fb8');
  gr.addColorStop(0.55, p.col);
  gr.addColorStop(1, p.col);
  g.fillStyle = gr;
  // 벚꽃잎: 아래가 좁고 위 끝 가운데가 살짝 파인 모양
  g.beginPath();
  g.moveTo(0, r);
  g.bezierCurveTo(-r * 0.9, r * 0.3, -r * 0.78, -r * 0.88, -r * 0.2, -r * 0.95);
  g.lineTo(0, -r * 0.72);
  g.lineTo(r * 0.2, -r * 0.95);
  g.bezierCurveTo(r * 0.78, -r * 0.88, r * 0.9, r * 0.3, 0, r);
  g.fill();
  g.restore();
}
function drawPetals(g, rect, layer, boxes = []) {
  for (const p of PETAL_FIELD) {
    if (p.front !== (layer === 'front')) continue;
    const x = rect.x + p.x * rect.w, y = rect.y + p.y * rect.h, r = p.r * rect.h;
    if (p.front && boxes.some((b) => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h * 0.45 + r)) continue;
    drawPetal(g, x, y, r, p);
  }
}
// 포토존 효과를 넣어 인물 그리기: 뒤쪽 효과 → 인물 → 앞쪽 효과
function drawPeopleFx(g, rect, main, npcs) {
  const fx = main.zone?.fx;
  if (fx === 'petal') drawPetals(g, rect, 'back');
  const out = drawPeople(g, rect, main, npcs);
  if (fx === 'petal') drawPetals(g, rect, 'front', [out.main, ...out.npcs]);
  return out;
}

// 미리보기: 포토존 그림(가로 900) 위에 캐릭터. 촬영하면 1800 × 1200으로 다시 그림
async function drawPhotoPreview() {
  const c = $('photoCanvas');
  const g = c.getContext('2d');
  if (photoState.final) {
    g.drawImage(photoState.final, 0, 0, c.width, c.height);
    return;
  }
  const zone = ZONE_BY_KEY[PP.zone];
  const bg = zoneBg(zone, 900, 600);
  g.drawImage(bg, 0, 0, c.width, c.height);
  drawZoneBanner(g, { x: 0, y: 0, w: c.width, h: c.height }, zone, PP.side);
  if (zone.fx === 'petal') drawPetals(g, { x: 0, y: 0, w: c.width, h: c.height }, 'back');
  const n = npcCount();
  $('photoStatus').textContent = `${zone.label} · ${zone.desc}` + (ZONE_FX_LABEL[zone.fx] ? ` · ${ZONE_FX_LABEL[zone.fx]}` : '') + (zone.caption === 'banner' ? ` · 현수막 ${zoneBannerText()}` : '') + (n ? ` · ${NPC_SETS[npcSetKey()].label} ${n}마리 함께(${npcNow().map(animalLabel).join('·')})` : '') + (bg.hiddenCount ? ` · 앞을 가리는 장식 ${bg.hiddenCount}개 빼고 촬영` : '');
  const meta = photoPose();
  if (!meta) return;
  const tok = ++photoState.tok;
  const img = await chibiImage(meta);
  const npcs = npcNow();
  await animalImages(npcs);
  if (!img || photoState.final || tok !== photoState.tok || meta !== photoPose() || zone !== ZONE_BY_KEY[PP.zone]) return;
  g.drawImage(bg, 0, 0, c.width, c.height);   // 기다리는 사이 다른 그리기가 끼었으면 바탕부터 다시
  drawZoneBanner(g, { x: 0, y: 0, w: c.width, h: c.height }, zone, PP.side);
  drawPeopleFx(g, { x: 0, y: 0, w: c.width, h: c.height }, { img, meta, side: PP.side, flip: !!PP.flip, zone }, npcs);
}

// shot: 3·2·1을 누른 순간의 설정(포토존·포즈·위치·좌우 반전·동물). 없으면 지금 설정(확인기 zone_final.mjs)
async function composePhoto(shot = null) {
  const s = shot || { zone: ZONE_BY_KEY[PP.zone], meta: photoPose(), side: PP.side, flip: !!PP.flip, npcs: npcNow() };
  const { zone, meta, npcs } = s;
  const bg = captureScene(PHOTO_W, PHOTO_H, zone.pose(PHOTO_W / PHOTO_H));
  const c = document.createElement('canvas');
  c.width = PHOTO_W;
  c.height = PHOTO_H;
  const g = c.getContext('2d');
  g.drawImage(bg, 0, 0);
  drawZoneBanner(g, { x: 0, y: 0, w: PHOTO_W, h: PHOTO_H }, zone, s.side);
  const img = meta ? await chibiImage(meta) : null;
  await animalImages(npcs);
  if (img) drawPeopleFx(g, { x: 0, y: 0, w: PHOTO_W, h: PHOTO_H }, { img, meta, side: s.side, flip: s.flip, zone }, npcs);
  // 학교 로고: 캐릭터와 겹치지 않는 위쪽 구석
  // 간판처럼 위쪽 구석에 찍는 대상이 있는 포토존은 zone.logo로 로고 구석을 고정
  const lx = s.side === 'left' ? 'right' : 'left';
  const lxz = zone.logo || lx;
  drawLogoPill(g, lxz === 'right' ? PHOTO_W - 40 : 40, 36, 70, lxz);
  return c;
}

function beep(freq, dur = 0.12, vol = 0.25) {
  const ac = wakeAudio();
  if (!ac) return;
  try {
    const t = ac.currentTime + 0.003;
    const osc = ac.createOscillator();
    const og = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(og);
    og.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch (e) { /* 소리를 못 내는 환경이면 건너뜀 */ }
}
// 셔터: 높은음만 남긴 아주 짧은 잡음 2번
function shutterSound() {
  const ac = wakeAudio();
  if (!ac) return;
  try {
    for (const [dt, len] of [[0, 0.035], [0.07, 0.05]]) {
      const n = Math.floor(ac.sampleRate * len);
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      const gg = ac.createGain();
      gg.gain.value = 0.5;
      src.connect(hp);
      hp.connect(gg);
      gg.connect(ac.destination);
      src.start(ac.currentTime + 0.003 + dt);
    }
  } catch (e) { /* 소리를 못 내는 환경이면 건너뜀 */ }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// 3·2·1 촬영(2026-12-12 보강): 누른 순간의 포토존·포즈·위치·동물로 찍고, 3·2·1 동안 설정 칸을 잠금.
// 창을 닫으면(Esc·바깥 누르기 포함) 촬영을 멈춤. 캐릭터 그림을 못 불러오면 빈 사진을 만들지 않고 알림
const PHOTO_LOCK = '#zoneList, #blockBtn, #heroList, #poseViews, #poseList, #photoDlg .sideRow, #photoDlg .npcRow';
function setPhotoLock(on) {
  document.querySelectorAll(PHOTO_LOCK).forEach((el) => { el.inert = on; el.classList.toggle('locked', on); });
}
function stopShot() {
  photoState.run++;
  if (!photoState.busy) return;
  photoState.busy = false;
  $('photoCount').hidden = true;
  setPhotoLock(false);
  $('shootBtn').disabled = false;
  syncPhotoUI();
}
async function shootPhoto() {
  if (photoState.busy) return;
  const run = ++photoState.run;
  const alive = () => run === photoState.run && $('photoDlg').open;
  const shot = { zone: ZONE_BY_KEY[PP.zone], meta: photoPose(), side: PP.side, flip: !!PP.flip, npcs: npcNow() };
  photoState.busy = true;
  photoState.final = null;
  setPhotoLock(true);
  setPhotoStep(3);
  for (const id of ['shootBtn', 'photoSave', 'photoCard']) $(id).disabled = true;
  // 캐릭터·동물 그림을 3·2·1 전에 불러 둠
  const img = shot.meta ? await chibiImage(shot.meta) : null;
  await animalImages(shot.npcs);
  if (!alive()) return;
  if (shot.meta && !img) {
    stopShot();
    $('photoStatus').textContent = `캐릭터 그림(${poseName(shot.meta)}) 불러오기 실패 · 인터넷 연결 확인 후 3·2·1 촬영을 다시 누르면 다시 불러옴`;
    return;
  }
  await drawPhotoPreview();
  if (!alive()) return;
  const count = $('photoCount');
  const step = photoState.stepMs || 800;   // 확인기는 짧게
  for (const n of [3, 2, 1]) {
    count.textContent = String(n);
    count.hidden = false;
    count.classList.remove('pop');
    void count.offsetWidth;
    count.classList.add('pop');
    beep(n === 1 ? 880 : 660);
    await wait(step);
    if (!alive()) return;
  }
  count.hidden = true;
  shutterSound();
  const flash = $('photoFlash');
  flash.classList.remove('go');
  void flash.offsetWidth;
  flash.classList.add('go');
  const final = await composePhoto(shot);
  if (!alive()) return;
  photoState.final = final;
  await drawPhotoPreview();
  photoState.busy = false;
  setPhotoLock(false);
  $('shootBtn').disabled = false;
  syncPhotoUI();
  $('photoStatus').textContent = `${shot.zone.label} · ${poseName(shot.meta)} 촬영 완료 · ${PHOTO_W} × ${PHOTO_H}`;
}

function savePhotoShot() {
  if (!photoState.final) return;
  const name = `우리학교사진_${ZONE_BY_KEY[PP.zone].label.replace(/\s+/g, '')}_${stampNow()}.png`;
  photoState.final.toBlob((blob) => {
    if (!blob) return;
    downloadBlob(blob, name);
    $('photoStatus').textContent = `저장: ${name}`;
  }, 'image/png');
}

function photoToCard() {
  if (!photoState.final) return;
  PP.pose = photoPose()?.key;
  cardPrefs.view = 'photo';
  saveCardPrefs();
  $('photoDlg').close();
  openCard();
}

function openPhoto() {
  if (tool) setTool(null);
  select(null);
  photoState.bg = new Map();
  photoState.final = null;
  const cur = POSE_BY_KEY[PP.pose];
  photoState.view = cur ? cur.view : 'front';
  // 시즌이 바뀌었으면 그 시즌 첫 포즈로
  if (!cur || (cur.season && cur.season !== season && posesFor(photoState.view).some((p) => p.season === season))) delete PP.pose;
  $('photoStatus').textContent = `${SEASON_BY_KEY[season].label} 시즌 포즈가 앞에 나옴`;
  PP.ictOrder = shuffledIct();   // 함께 찍는 정보통신 동물: 창을 열 때마다 새로 뽑음
  saveCardPrefs();
  $('photoDlg').showModal();
  renderZoneThumbs();
  renderHeroList();
  renderPoseList();
  syncPhotoUI();
  setPhotoStep(1);
  drawPhotoPreview();
}

{
  const vbox = $('poseViews');
  for (const [v, label] of CHIBI_VIEWS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.dataset.pview = v;
    b.textContent = label;
    b.addEventListener('click', () => {
      photoState.view = v;
      const cur = POSE_BY_KEY[PP.pose];
      // 같은 포즈의 다른 방향 그림이 있으면 그것으로, 없으면 그 방향 첫 포즈
      const same = cur && posesFor(v, heroOf(cur)).find((p) => p.season === cur.season && p.pose === cur.pose);
      PP.pose = (same || defaultPose(v))?.key;
      saveCardPrefs();
      photoState.final = null;
      renderPoseList();
      syncPhotoUI();
      drawPhotoPreview();
    });
    vbox.append(b);
  }
  vbox.hidden = CHIBI_VIEWS.length < 2;
}
document.querySelectorAll('#photoDlg [data-pside]').forEach((b) => b.addEventListener('click', () => {
  PP.side = b.dataset.pside;
  saveCardPrefs();
  photoState.final = null;
  syncPhotoUI();
  drawPhotoPreview();
}));
$('flipBtn').addEventListener('click', () => {
  PP.flip = !PP.flip;
  saveCardPrefs();
  photoState.final = null;
  syncPhotoUI();
  drawPhotoPreview();
});
document.querySelectorAll('#photoDlg [data-npc]').forEach((b) => b.addEventListener('click', () => {
  PP.npc = Number(b.dataset.npc);
  if (!PP.npcSet) PP.npcSet = npcSetKey();
  saveCardPrefs();
  photoState.final = null;
  syncPhotoUI();
  drawPhotoPreview();
}));
document.querySelectorAll('#photoDlg [data-npcset]').forEach((b) => b.addEventListener('click', () => {
  PP.npcSet = b.dataset.npcset;
  PP.ictOrder = shuffledIct();   // 구성 버튼을 다시 누르면 정보통신 동물을 새로 뽑음
  if (!npcCount()) PP.npc = 2;   // 없음 상태에서 구성을 고르면 2마리
  saveCardPrefs();
  photoState.final = null;
  syncPhotoUI();
  drawPhotoPreview();
}));
$('blockBtn').addEventListener('click', () => {
  PP.clear = PP.clear === false;
  saveCardPrefs();
  photoState.final = null;
  renderZoneThumbs();
  syncPhotoUI();
  drawPhotoPreview();
});
$('takeBtn').addEventListener('click', openPhoto);
$('photoClose').addEventListener('click', () => $('photoDlg').close());
$('photoDlg').addEventListener('close', stopShot);   // 닫기 버튼·Esc·바깥 누르기 모두 촬영을 멈춤
// 3·2·1 동안 설정 칸 잠금: inert가 막지 못하는 스크립트 클릭도 여기서 막음(잡는 단계에서 멈춤)
$('photoDlg').addEventListener('click', (e) => {
  if (photoState.busy && e.target.closest?.(PHOTO_LOCK)) { e.stopImmediatePropagation(); e.preventDefault(); }
}, true);
$('photoDlg').addEventListener('click', (e) => { if (e.target === $('photoDlg')) $('photoDlg').close(); });
$('shootBtn').addEventListener('click', shootPhoto);
$('photoSave').addEventListener('click', savePhotoShot);
$('photoCard').addEventListener('click', photoToCard);

// ───────────────────────────────────────────────────────────────────────────
// 버튼·키보드
// ───────────────────────────────────────────────────────────────────────────

$('snowBtn').addEventListener('click', () => { commit(() => { state.snow = !state.snow; }); applyEffects(); });
$('nightBtn').addEventListener('click', () => { commit(() => { state.night = !state.night; }); applyEffects(); });
$('soundBtn').setAttribute('aria-pressed', String(soundOn));
$('soundBtn').addEventListener('click', () => {
  soundOn = !soundOn;
  try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch (e) { /* 저장만 건너뜀 */ }
  $('soundBtn').setAttribute('aria-pressed', String(soundOn));
  if (soundOn) thud(0.6);
  showToast(soundOn ? '효과음 켬' : '효과음 끔');
});
$('undoBtn').addEventListener('click', undo);
$('clearBtn').addEventListener('click', () => {
  if (!state.items.length) return;
  if (!confirm(`장식 ${state.items.length}개 전체 삭제? (되돌리기로 복원 가능)`)) return;
  commit(() => { state.items = []; });
  select(null);
  rebuildAll();
  showToast('전체 삭제 · 되돌리기로 복원 가능');
});
$('photoBtn').addEventListener('click', savePhoto);
$('rotL').addEventListener('click', () => rotateSelected(-15));
$('rotR').addEventListener('click', () => rotateSelected(15));
$('delBtn').addEventListener('click', deleteSelected);
$('selClose').addEventListener('click', () => select(null));
$('toolCancel').addEventListener('click', () => setTool(null));
$('presetBtn').addEventListener('click', () => applyPreset(season));
document.querySelectorAll('#views [data-view]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

addEventListener('keydown', (e) => {
  if ($('cardDlg').open || $('photoDlg').open) return; // 카드·사진찍기 창에서는 단축키 끔 (Esc는 창 닫기)
  const typing = (e.target instanceof HTMLInputElement && e.target.type === 'text') || e.target instanceof HTMLTextAreaElement;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    if (typing) return;
    e.preventDefault();
    undo();
    return;
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === 'Escape') {
    if (tool) setTool(null);
    else select(null);
  } else if (k === 'Delete' || k === 'Backspace') {
    if (selectedId) {
      e.preventDefault();
      deleteSelected();
    }
  } else if (k === 'q' || k === 'Q') rotateSelected(-15);
  else if (k === 'e' || k === 'E') rotateSelected(15);
  else if (k === 'n' || k === 'N') $('nightBtn').click();
  else if (k === 's' || k === 'S') $('snowBtn').click();
  else if (/^[0-9]$/.test(k)) {
    const key = seasonItems(season)[(Number(k) + 9) % 10];
    if (key) setTool(tool === key ? null : key);
  }
});

// ───────────────────────────────────────────────────────────────────────────
// 시작·창 크기·그리기 반복
// ───────────────────────────────────────────────────────────────────────────

function onResize() {
  renderer.setSize(innerWidth, innerHeight);
  if (composer) composer.setSize(innerWidth, innerHeight);
  applyViewOffset(viewRect());
}
addEventListener('resize', () => {
  onResize();
  setView(currentView, false);
});
new ResizeObserver(() => applyViewOffset(viewRect())).observe($('panel'));

// 시즌: ?season= → ?preset= → 저장된 시즌 → 오늘 날짜
const savedSeason = params.has('reset') ? null : (() => { try { return localStorage.getItem(SEASON_KEY); } catch (e) { return null; } })();
setSeason([params.get('season'), params.get('preset'), savedSeason].find((k) => SEASON_BY_KEY[k]) || seasonForDate(new Date()), { quiet: true });
const saved = params.has('reset') ? null : (() => { try { return localStorage.getItem(STORE_KEY); } catch (e) { return null; } })();
if (saved) loadState(saved);
else if (params.get('preset') && PRESETS[params.get('preset')]) {
  applyPreset(params.get('preset'));
  history.length = 0;
}
// 주소 매개변수: ?season=newyear|valentine|welcome|children|chuseok|halloween|christmas, ?preset=같은 값(저장된 장식이 없을 때 배치), ?reset(저장 무시), ?view=campus|front|hq|top, ?night, ?snow(날리는 효과)
if (params.has('night')) state.night = true;
if (params.has('snow')) state.snow = true;
applyEffects();
updateCount();
updateHint();
$('undoBtn').disabled = history.length === 0;
onResize();
setView(VIEWS[params.get('view')] ? params.get('view') : 'campus', false);
markShadows();
$('loading').hidden = true;

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;
  if (fly) {
    const u = Math.min(1, (performance.now() - fly.t0) / fly.dur);
    const k = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    camera.position.lerpVectors(fly.fromP, fly.toP, k);
    controls.target.lerpVectors(fly.fromT, fly.toT, k);
    if (u >= 1) fly = null;
  }
  controls.update();
  if (hoverPending && !drag) {
    updateHover(hoverPending.x, hoverPending.y);
    hoverPending = null;
  }
  const still = reducedMotion.matches;
  const now = performance.now();
  updateDrops(now);
  if (dusts.length) updateDusts(now);
  tickItems(t, still, decoGroup);
  if (state.snow && !still) updateParticles(dt, t);
  const off = shakeOffset(now);
  if (off) camera.position.add(off);
  renderScene();
  if (off) camera.position.sub(off);
}
requestAnimationFrame(animate);

// 캡처 약속 (tools/shot.mjs --page decorate.html): 프레임 번호 = 30분의 1초
window.__renderFrame = (n) => {
  const t = (Number(n) || 0) / 30;
  controls.update();
  tickItems(t, false, decoGroup);
  if (state.snow) updateParticles(1 / 30, t);
  renderScene();
};
window.__grab = () => renderer.domElement.toDataURL('image/png');

// 확인·디버그용 손잡이
window.__decorate = { photoState, PHOTO_ZONES, eyeZone, ANIMAL_POSES, npcNow, npcPicks, animalImages, drawPeopleForTest: drawPeople, captureScene, composePhoto, drawChibiForTest: drawChibi, CHIBI_POSES, ALL_POSES, heroList, currentHero, openPhoto, shootPhoto, flatTreeCount, state, drops, dusts, cardPrefs, drawCard, openCard, get soundOn() { return soundOn; }, get audioState() { return audioCtx ? audioCtx.state : 'none'; }, applyPreset, setTool, select, setView, pickSurface, place, objects, camera, controls, renderer, scene, renderScene, applyEffects, setSeason, get season() { return season; }, PRESETS };
// 포토존 바로 열기(2026-12-12): 주소 끝에 &zone=capfield처럼 포토존 이름을 붙이면 그 포토존을 고른 채로 사진찍기 창이 열림
// (현장 QR 안내판용. 이름: sign 대학본부 간판·arch 제1공학관 아치탑·stands 남쪽 관람석 계단·capfield 운동장 학사모·
//  eastwalk 동쪽 가로수길·field 운동장·iacf 산학협력관·union 학생회관)
if (ZONE_BY_KEY[params.get('zone')]) {
  openPhoto();
  document.querySelector(`#zoneList [data-zone="${params.get('zone')}"]`)?.click();
}
window.__READY = true;
