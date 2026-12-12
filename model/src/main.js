import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BUILDINGS,
  ALL_BUILDINGS,
  CAMPUS_PALETTE,
  S08_DURATION,
  buildCampus,
  applyGrowTime,
  applyS08Time,
  countSceneTriangles,
  preloadCampusAssets,
} from './campus.js';
import { simplifySurroundTrees } from './flat_trees.js';

// ───────────────────────────────────────────────────────────────────────────
// URL 매개변수 파싱 (?capture, &view=north|top|hero|east|campus|campustop|su|iacf|iacfe|hqs, &grow, &s08)
// ───────────────────────────────────────────────────────────────────────────

const params = new URLSearchParams(window.location.search);
const isCapture = params.has('capture');
const isS08 = params.has('s08');
const isGrow = !isS08 && params.has('grow');
const rawView = (params.get('view') || (isS08 ? 's08' : 'hero')).toLowerCase();
const VALID_VIEWS = ['north', 'top', 'hero', 'east', 'campus', 'campustop', 's08', 'su', 'iacf', 'iacfe', 'hqs'];
const activeView = VALID_VIEWS.includes(rawView) ? rawView : (isS08 ? 's08' : 'hero');

// ───────────────────────────────────────────────────────────────────────────
// 렌더러·장면·환경광(RoomEnvironment + PMREM)·조명 설정 (5차 확정 값 고정)
// ───────────────────────────────────────────────────────────────────────────

const canvas = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
const pixelRatio = isCapture ? 1 : Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);

// PCFShadowMap + 4096 + 큰 radius 로 부드러운 건축 모형 그림자 생성
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

// 5차 운영자 확정: NeutralToneMapping + exposure 1.12 (변경 금지)
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const studioBgColor = new THREE.Color(CAMPUS_PALETTE.background).multiplyScalar(1.85);
scene.background = studioBgColor;
scene.fog = new THREE.Fog(studioBgColor, 560, 1080);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.35;
pmremGenerator.dispose();

const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xedece9, 0.32);
hemiLight.position.set(0, 120, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 3.65);
sunLight.position.set(-90, 120, -50); // 5차 운영자 확정 (변경 금지)
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(4096, 4096);
sunLight.shadow.bias = -0.00025;
sunLight.shadow.normalBias = 0.035;
sunLight.shadow.radius = 7.0;
scene.add(sunLight);

function configureShadowFrustum(viewKey) {
  // 9·10차 확인 구도(su·iacf·iacfe)도 북쪽·서쪽 건물이 그림자 범위에 들도록 전체 캠퍼스 범위 사용
  const isFullCampus = isS08 || ['campus', 'campustop', 's08', 'su', 'iacf', 'iacfe'].includes(viewKey);
  if (isFullCampus) {
    sunLight.shadow.camera.left = -155;
    sunLight.shadow.camera.right = 155;
    sunLight.shadow.camera.top = 155;
    sunLight.shadow.camera.bottom = -155;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 430;
  } else {
    // 남쪽 줄 단독 뷰: 5차 확정 그림자 프러스텀 그대로 유지
    sunLight.shadow.camera.left = -74;
    sunLight.shadow.camera.right = 74;
    sunLight.shadow.camera.top = 54;
    sunLight.shadow.camera.bottom = -54;
    sunLight.shadow.camera.near = 30;
    sunLight.shadow.camera.far = 290;
  }
  sunLight.shadow.camera.updateProjectionMatrix();
}

configureShadowFrustum(activeView);

// ───────────────────────────────────────────────────────────────────────────
// 캠퍼스 모형 생성
// ───────────────────────────────────────────────────────────────────────────

// 12차: 간판 엠블럼 그림을 먼저 불러 둠 (캡처는 이 뒤에 __READY가 켜짐)
await preloadCampusAssets();
const campus = buildCampus();
scene.add(campus.root);
// 학교 밖 나무는 연초록 둔덕으로(2026-12-12 운영자 결정, src/flat_trees.js). 주소에 ?trees=full이면 원래 나무
if (params.get('trees') !== 'full') simplifySurroundTrees(campus.root);

// ───────────────────────────────────────────────────────────────────────────
// 카메라 프리셋 (기존 4종 유지 + campustop / campus / s08 추가)
// ───────────────────────────────────────────────────────────────────────────

const camera = new THREE.PerspectiveCamera(
  34,
  window.innerWidth / window.innerHeight,
  2.0,
  1400
);

const VIEW_SPECS = {
  // 사진 01과 같은 방향: 북쪽 운동장 위 약 15 m 높이에서 남쪽을 바라봄
  north: {
    fov: 35,
    target: new THREE.Vector3(0, 11.2, 0),
    dir: new THREE.Vector3(0, 0, -1),
    fixedHeight: 15.0,
    fitHalfW: 57.5,
    fitHalfH: 19.5,
    up: new THREE.Vector3(0, 1, 0),
  },
  // 사진 02 비교용: 남쪽 줄 바로 위에서 내려다봄, 북쪽(-Z)이 화면 위
  top: {
    fov: 28,
    target: new THREE.Vector3(0, 0, -4.0),
    dir: new THREE.Vector3(0, 1, 0),
    fixedHeight: null,
    fitHalfW: 58.0,
    fitHalfH: 26.0,
    up: new THREE.Vector3(0, 0, -1),
  },
  // 북동쪽 위에서 비스듬히 내려다보는 건축 모형 구도 (가로 화면 1600×960 기준 유지)
  hero: {
    fov: 34,
    target: new THREE.Vector3(1.5, 8.5, 0.5),
    dir: new THREE.Vector3(0.62, 0.48, -0.62).normalize(),
    fixedHeight: null,
    fitHalfW: 50.0,
    fitHalfH: 23.5,
    up: new THREE.Vector3(0, 1, 0),
  },
  // 동쪽에서 대학본부 쪽을 바라보는 구도
  east: {
    fov: 34,
    target: new THREE.Vector3(14.0, 10.2, 1.5),
    dir: new THREE.Vector3(0.92, 0.24, -0.31).normalize(),
    fixedHeight: null,
    fitHalfW: 35.0,
    fitHalfH: 21.5,
    up: new THREE.Vector3(0, 1, 0),
  },
};

function collectCorners(buildingList, includeExtras = false) {
  const pts = [];
  for (const b of buildingList) {
    const bodyH = b.floorHeights.reduce((acc, h) => acc + h, 0);
    let topY = bodyH + (b.parapetHeight || 0) + (b.centerCrownExtra || 0);
    // 11차: 확인 구도에서만 옥상 탑·간판(extraTopHeight)까지 화면에 넣음 (campus·s08 구도는 그대로)
    if (includeExtras && b.extraTopHeight) topY = Math.max(topY, bodyH + b.extraTopHeight);
    for (const f of b.roofFeatures || []) {
      if (f.type === 'pergola' || f.type === 'penthouse' || f.type === 'dome' || f.type === 'skylight' || f.type === 'canopy') {
        topY = Math.max(topY, bodyH + f.height);
      } else if (f.type === 'lattice_tower') {
        topY = Math.max(topY, bodyH + f.height * 0.75);
      }
    }
    const x0 = b.x - b.width / 2;
    const x1 = b.x + b.width / 2;
    const z0 = b.z - b.depth / 2;
    const z1 = b.z + b.depth / 2;
    for (const x of [x0, x1]) {
      for (const z of [z0, z1]) {
        pts.push(new THREE.Vector3(x, 0, z));
        pts.push(new THREE.Vector3(x, topY, z));
      }
    }
  }
  return pts;
}

const SOUTH_ROW_CORNERS = collectCorners(BUILDINGS);
const ALL_CAMPUS_CORNERS = collectCorners(ALL_BUILDINGS);

/**
 * 3D 외곽 꼭짓점 집합이 목표 화면 비율(targetFillX, targetFillY)에 정확히 맞고
 * 화면 중앙에 놓이도록 카메라 거리와 타깃을 반복 수렴
 */
function fitCornersPose({ corners, dir, up, fov, aspect, targetFillX, targetFillY, initTarget, initDist }) {
  const target = initTarget.clone();
  let dist = initDist;
  const tempCam = new THREE.PerspectiveCamera(fov, aspect, 2.0, 1800);
  const proj = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const camUp = new THREE.Vector3();
  const camForward = new THREE.Vector3();

  for (let iter = 0; iter < 10; iter++) {
    tempCam.position.copy(target).addScaledVector(dir, dist);
    tempCam.up.copy(up);
    tempCam.lookAt(target);
    tempCam.updateMatrixWorld(true);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const p of corners) {
      proj.copy(p).project(tempCam);
      if (proj.x < minX) minX = proj.x;
      if (proj.x > maxX) maxX = proj.x;
      if (proj.y < minY) minY = proj.y;
      if (proj.y > maxY) maxY = proj.y;
    }

    const spanX = maxX - minX;
    const spanY = maxY - minY;
    const scaleX = spanX > 0.01 ? spanX / (targetFillX * 2) : 1;
    const scaleY = targetFillY && spanY > 0.01 ? spanY / (targetFillY * 2) : 0;
    const scale = Math.max(scaleX, scaleY);
    if (scale > 0.01) {
      dist *= scale;
    }

    const centerX = (minX + maxX) * 0.5;
    const centerY = (minY + maxY) * 0.5;

    tempCam.getWorldDirection(camForward);
    camRight.crossVectors(camForward, up).normalize();
    camUp.crossVectors(camRight, camForward).normalize();

    const halfH = dist * Math.tan(THREE.MathUtils.degToRad(fov * 0.5));
    const halfW = halfH * aspect;

    target.addScaledVector(camRight, centerX * halfW);
    target.addScaledVector(camUp, centerY * halfH);
  }

  return {
    fov,
    position: target.clone().addScaledVector(dir, dist),
    target,
    up: up.clone(),
  };
}

function computePortraitHeroPose(aspect) {
  return fitCornersPose({
    corners: SOUTH_ROW_CORNERS,
    dir: new THREE.Vector3(0.79, 0.43, -0.43).normalize(),
    up: new THREE.Vector3(0, 1, 0),
    fov: 34,
    aspect,
    targetFillX: 0.88,
    targetFillY: null,
    initTarget: new THREE.Vector3(0, 11.0, 0.5),
    initDist: 210,
  });
}

/**
 * 동쪽에서 서쪽을 보며 캠퍼스 전체를 37.5° 위에서 내려다보는 조감 구도
 * - 화면 가운데: 운동장, 왼쪽: 남쪽 줄(대학본부·제1공학관), 오른쪽: 제2공학관·산학협력관, 안쪽: 학생회관·행복관
 */
function computeCampusEastPose(aspect, isS08Mode = false) {
  // 7차(운영자): S08 세로 화면에서 캠퍼스가 크게 보이게 37.5° → 58°, 좌우 여백 0.92
  // 2026-12-12(운영자 「모바일 조감 구도도 고쳐 줘」): 대화형 세로 화면(폭/높이 0.8 미만: 휴대폰·세로 태블릿)의 조감도
  // 같은 세로 구도로. 낮은 각도로는 가로 폭에 맞춰 작아져 화면 위쪽이 비었음. 캡처(?capture)는 그대로
  const tall = isS08Mode || (!isCapture && aspect < 0.8);
  const elevRad = THREE.MathUtils.degToRad(tall ? 58 : 35.5);
  const dir = new THREE.Vector3(Math.cos(elevRad), Math.sin(elevRad), 0.025).normalize();
  return fitCornersPose({
    corners: ALL_CAMPUS_CORNERS,
    dir,
    up: new THREE.Vector3(0, 1, 0),
    fov: 34,
    aspect,
    targetFillX: tall ? 0.92 : 0.88,
    targetFillY: tall ? 0.97 : 0.86,
    initTarget: new THREE.Vector3(-22, 8, -62),
    initDist: 320,
  });
}

/**
 * 캠퍼스 전체를 바로 위에서 내려다보는 구도 (북쪽이 화면 위, 위성 03 비교용)
 */
function computeCampusTopPose(aspect) {
  return fitCornersPose({
    corners: ALL_CAMPUS_CORNERS,
    dir: new THREE.Vector3(0, 1, 0),
    up: new THREE.Vector3(0, 0, -1),
    fov: 26,
    aspect,
    targetFillX: 0.88,
    targetFillY: 0.88,
    initTarget: new THREE.Vector3(-22, 0, -62),
    initDist: 380,
  });
}

/**
 * 9차(2026-12-10): 건물별 사진 대조용 확인 구도
 * - su: 학생회관·제1행복관을 북동쪽 위에서 (공식 「학생회관 전경」 드론 사진 방향)
 * - iacf: 산학협력관·제2공학관을 남남동쪽 위에서 (대학본부 5층 창에서 찍은 사진 방향)
 */
function computeBuildingCheckPose(aspect, ids, dir) {
  const list = ALL_BUILDINGS.filter((b) => ids.includes(b.id));
  const center = new THREE.Vector3();
  for (const b of list) center.add(new THREE.Vector3(b.x, 8, b.z));
  center.divideScalar(Math.max(1, list.length));
  return fitCornersPose({
    corners: collectCorners(list, true),
    dir: dir.clone().normalize(),
    up: new THREE.Vector3(0, 1, 0),
    fov: 30,
    aspect,
    targetFillX: 0.8,
    targetFillY: 0.8,
    initTarget: center,
    initDist: 140,
  });
}

function computeViewPose(viewKey, aspect) {
  if (viewKey === 's08') {
    return computeCampusEastPose(aspect, true);
  }
  if (viewKey === 'campus') {
    return computeCampusEastPose(aspect, false);
  }
  if (viewKey === 'campustop') {
    return computeCampusTopPose(aspect);
  }
  if (viewKey === 'su') {
    return computeBuildingCheckPose(aspect, ['student_union', 'dorm1'], new THREE.Vector3(1.0, 0.62, -0.8));
  }
  if (viewKey === 'iacf') {
    return computeBuildingCheckPose(aspect, ['iacf', 'eng2_east', 'eng2_center'], new THREE.Vector3(0.3, 0.42, 1.0));
  }
  // 10차: 산학협력관 동면·주차층·진입 경사로를 남동쪽 낮은 위치에서 (현장 사진 14 방향)
  if (viewKey === 'iacfe') {
    return computeBuildingCheckPose(aspect, ['iacf'], new THREE.Vector3(0.75, 0.22, 1.0));
  }
  // 12차: 대학본부 남면(남쪽 간판) 확인용, 남동쪽 위에서
  if (viewKey === 'hqs') {
    return computeBuildingCheckPose(aspect, ['hq_main'], new THREE.Vector3(0.45, 0.3, 1.0));
  }
  if (viewKey === 'hero' && aspect < 1.0) {
    return computePortraitHeroPose(aspect);
  }

  const spec = VIEW_SPECS[viewKey] || VIEW_SPECS.hero;
  const vFovRad = THREE.MathUtils.degToRad(spec.fov);
  const tanHalfV = Math.tan(vFovRad / 2);
  const dV = spec.fitHalfH / tanHalfV;
  const dH = spec.fitHalfW / (tanHalfV * Math.max(0.25, aspect));
  const dist = Math.max(dV, dH);

  const pos = spec.target.clone().addScaledVector(spec.dir, dist);
  if (spec.fixedHeight !== null) {
    pos.y = spec.fixedHeight;
  }

  return {
    fov: spec.fov,
    position: pos,
    target: spec.target.clone(),
    up: spec.up.clone(),
  };
}

let currentView = activeView;
let basePose = computeViewPose(currentView, window.innerWidth / window.innerHeight);

function applyPose(pose, orbitAngleRad = 0, distScale = 1.0) {
  camera.fov = pose.fov;
  camera.aspect = window.innerWidth / window.innerHeight;
  const w = window.innerWidth, h = window.innerHeight;
  // 7차(운영자): 화면 아래 키네틱 카드 자리(높이 60~74%)를 비우려고 캠퍼스를 화면 높이의 15%만큼 위로 올림(영상 캡처에서만)
  // 2026-12-12: 대화형 세로 화면은 아래쪽 시점 버튼 2줄(화면 높이 약 13%)의 절반만큼 7% 올림, 가로 화면은 가운데
  const shiftY = isCapture ? (isS08 ? 0.15 : 0) : (w / h < 0.8 ? 0.07 : 0);
  if (shiftY) {
    camera.setViewOffset(w, h, 0, Math.round(h * shiftY), w, h);
  } else {
    camera.clearViewOffset();
  }
  camera.updateProjectionMatrix();

  const offset = pose.position.clone().sub(pose.target).multiplyScalar(distScale);
  const upVec = pose.up.clone();

  if (orbitAngleRad !== 0) {
    const yAxis = new THREE.Vector3(0, 1, 0);
    offset.applyAxisAngle(yAxis, orbitAngleRad);
    upVec.applyAxisAngle(yAxis, orbitAngleRad);
  }

  camera.up.copy(upVec);
  camera.position.copy(pose.target).add(offset);
  camera.lookAt(pose.target);
}

applyPose(basePose, 0, 1.0);

// ───────────────────────────────────────────────────────────────────────────
// 후처리 파이프라인: EffectComposer + RenderPass + GTAOPass(시드 고정) + OutputPass
// ───────────────────────────────────────────────────────────────────────────

function createMulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function withSeededRandom(seed, fn) {
  const originalRandom = Math.random;
  Math.random = createMulberry32(seed);
  try {
    return fn();
  } finally {
    Math.random = originalRandom;
  }
}

let composer = null;
let gtaoPass = null;

function initPostProcessing(w, h) {
  try {
    const rt = new THREE.WebGLRenderTarget(w * pixelRatio, h * pixelRatio, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(w, h);

    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    withSeededRandom(0x1c79017, () => {
      gtaoPass = new GTAOPass(scene, camera, w * pixelRatio, h * pixelRatio);
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      gtaoPass.blendIntensity = 0.78;
      gtaoPass.updateGtaoMaterial({
        radius: 2.2,
        distanceExponent: 1.5,
        thickness: 2.2,
        scale: 1.0,
        samples: 12,
        distanceFallOff: 1.0,
        screenSpaceRadius: false,
      });
      gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 4,
        radiusExponent: 1,
        rings: 2,
        samples: 8,
      });
    });
    composer.addPass(gtaoPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);
  } catch (err) {
    console.warn('GTAOPass 초기화 실패, 기본 렌더러로 대체합니다:', err);
    composer = null;
    gtaoPass = null;
  }
}

initPostProcessing(window.innerWidth, window.innerHeight);

function renderScene() {
  if (composer) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

// ───────────────────────────────────────────────────────────────────────────
// 대화형 모드 OrbitControls & 뷰 전환 HUD (?capture 에서는 숨김)
// ───────────────────────────────────────────────────────────────────────────

let controls = null;
if (!isCapture) {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 24;
  controls.maxDistance = 680;
  controls.target.copy(basePose.target);
  controls.update();

  const hud = document.getElementById('hud');
  if (hud) {
    hud.hidden = false;
    hud.querySelectorAll('[data-view]').forEach((btn) => {
      if (btn.dataset.view === currentView) btn.classList.add('active');
      btn.addEventListener('click', () => {
        currentView = btn.dataset.view;
        configureShadowFrustum(currentView);
        basePose = computeViewPose(currentView, window.innerWidth / window.innerHeight);
        applyPose(basePose, 0, 1.0);
        controls.target.copy(basePose.target);
        controls.update();
        hud.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });
  }
}

// ───────────────────────────────────────────────────────────────────────────
// 운영자 캡처 약속 (window.__READY, __INFO, __renderFrame, __grab)
// ───────────────────────────────────────────────────────────────────────────

const FPS = 30;
const ORBIT_FRAMES = 150;
const ORBIT_TOTAL_RAD = THREE.MathUtils.degToRad(15);
const S08_ORBIT_RAD = THREE.MathUtils.degToRad(6); // 10.336초 동안 약 6도 천천히 회전

let lastRenderedFrame = 0;

function renderFrame(frameNumber) {
  const n = Number.isFinite(frameNumber) ? frameNumber : 0;
  lastRenderedFrame = n;

  if (isS08) {
    const t = n / FPS; // n = 0~309 (0.000s ~ 10.300s, 총 10.336초)
    applyS08Time(campus, t);
    // 7차(운영자 조정 2026-11-28): 내레이션 중 카메라 드리프트는 멀미를 일으켜 고정(사용자 영상 기준).
    // 움직임은 층 착지의 눌림·튐만. 이전 값은 p * S08_ORBIT_RAD 회전 + 2.5% 다가감.
    applyPose(basePose, 0, 1.0);
  } else if (isGrow) {
    const t = n / FPS;
    applyGrowTime(campus, t);
    applyPose(basePose, 0, 1.0);
  } else {
    const progress = Math.min(Math.max(n, 0), ORBIT_FRAMES) / ORBIT_FRAMES;
    applyPose(basePose, progress * ORBIT_TOTAL_RAD, 1.0);
  }

  renderScene();
}

// 초기 프레임 설정
if (isS08) {
  applyS08Time(campus, 0);
} else if (isGrow) {
  applyGrowTime(campus, 0);
}
renderScene();

const totalTriangles = countSceneTriangles(scene);

window.__INFO = {
  buildings: ALL_BUILDINGS.map((b) => ({
    id: b.id,
    name: b.name,
    floors: b.floors,
  })),
  triangles: totalTriangles,
};

window.__renderFrame = renderFrame;
window.__grab = () => renderer.domElement.toDataURL('image/png');
window.__READY = true;

// ───────────────────────────────────────────────────────────────────────────
// 창 크기 변경 대응 (1600×960 / 1080×1920 등)
// ───────────────────────────────────────────────────────────────────────────

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  if (composer) {
    composer.setSize(w, h);
  }
  basePose = computeViewPose(currentView, w / h);

  if (isCapture) {
    renderFrame(lastRenderedFrame);
  } else {
    applyPose(basePose, 0, 1.0);
    if (controls) {
      controls.target.copy(basePose.target);
      controls.update();
    }
    renderScene();
  }
});

// ───────────────────────────────────────────────────────────────────────────
// 비캡처 대화형 렌더 루프 (?capture 일 때는 절대 돌리지 않음)
// ───────────────────────────────────────────────────────────────────────────

if (!isCapture) {
  const animStartMs = performance.now();
  const GROW_CYCLE_SEC = 6.0;
  const S08_CYCLE_SEC = S08_DURATION + 2.0;

  function animate(nowMs) {
    requestAnimationFrame(animate);
    if (isS08) {
      const elapsed = ((nowMs - animStartMs) / 1000) % S08_CYCLE_SEC;
      applyS08Time(campus, Math.min(elapsed, S08_DURATION));
    } else if (isGrow) {
      const elapsed = ((nowMs - animStartMs) / 1000) % GROW_CYCLE_SEC;
      applyGrowTime(campus, elapsed);
    }
    if (controls) controls.update();
    renderScene();
  }
  requestAnimationFrame(animate);
}
