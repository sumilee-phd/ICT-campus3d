// 함께 찍는 사람 — 건축 모형 인형(2026-12-12)
// 운영자 「사람을 넣으니까 너무 AI가 만든 느낌이 강해져서」 → 생성 그림 NPC 대신 얼굴 없는 단색 축척 인형을 three.js로 만들어 씀.
// 사진에는 캐릭터 그림처럼 얹지만, 인형은 포토존 카메라와 같은 방향·높이에서 캠퍼스와 같은 해(북서쪽 위 (-90, 120, -50))·
// 같은 톤 매핑으로 그려 빛 받는 면과 땅 그림자 방향이 건물과 맞음.
// 크기 단위 m, 인형 정면 = +z. 관절은 Group 계층(어깨·팔꿈치·엉덩이·무릎), 각도는 도(°).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const D2R = Math.PI / 180;
// 몸 색: 밝은 하늘(가로수길·운동장)에 묻히지 않게 순백 대신 따뜻한 연회색·회색(첫 시험 촬영에서 흰 인형 머리가 하늘과 같은 색이라)
const COLORS = { white: 0xdcd8cf, gray: 0xb6b9be, cap: 0x34373d, roll: 0xf2e8d2, band: 0x8c2f39, wrap: 0xe9dcc4, flowers: [0xe58fa3, 0xf2c14e, 0xd9667c, 0xf6d8a8, 0xe58fa3] };
const mats = new Map();
function mat(color) {
  if (!mats.has(color)) mats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0 }));
  return mats.get(color);
}
function mesh(geo, color) {
  const m = new THREE.Mesh(geo, mat(color));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
// 관절 아래로 뻗는 마디: 위 관절(반지름 r0 구)과 아래 관절(r1 구)을 잇는 가늘어지는 캡슐.
// 두 구의 중심이 관절 자리라 다음 마디(같은 반지름 구)와 겹쳐 굽혀도 이음매가 보이지 않음(1차 인형은 마디가 끊겨 데생 인형처럼 보여서)
const segGeos = new Map();
function taperGeo(len, r0, r1) {
  const key = `${len}|${r0}|${r1}`;
  if (!segGeos.has(key)) {
    const at = Math.asin(THREE.MathUtils.clamp((r1 - r0) / len, -0.9, 0.9));   // 두 구에 함께 닿는 접선의 각
    const pts = [];
    const N = 8;
    for (let i = 0; i <= N; i++) {   // 아래 구: 아래 극 → 접점
      const a = -Math.PI / 2 + ((at + Math.PI / 2) * i) / N;
      pts.push(new THREE.Vector2(Math.max(0.0005, r1 * Math.cos(a)), -len + r1 * Math.sin(a)));
    }
    for (let i = 1; i <= N; i++) {   // 위 구: 접점 → 위 극
      const a = at + ((Math.PI / 2 - at) * i) / N;
      pts.push(new THREE.Vector2(Math.max(0.0005, r0 * Math.cos(a)), r0 * Math.sin(a)));
    }
    segGeos.set(key, new THREE.LatheGeometry(pts, 20));
  }
  return segGeos.get(key);
}
function segment(len, r0, r1, color) {
  const g = new THREE.Group();
  g.add(mesh(taperGeo(len, r0, r1), color));
  const end = new THREE.Group();
  end.position.y = -len;
  g.add(end);
  return { g, end };
}

// 포즈: 어깨 x(앞 −)·z(바깥 +)·비틀기 y(안쪽 +), 팔꿈치 x(앞으로 굽힘 −), 엉덩이 x(앞 −)·z(바깥 +), 무릎 x(뒤로 굽힘 +). [왼쪽, 오른쪽]
const POSES = {
  stand: { sh: [[2, 7, 0], [2, 7, 0]], el: [-8, -8], hip: [[0, 2], [0, 2]], kn: [0, 0] },
  walk: { sh: [[22, 5, 0], [-24, 5, 0]], el: [-12, -22], hip: [[-24, 1], [16, 1]], kn: [6, 30] },
  wave: { sh: [[2, 7, 0], [-6, 148, 0]], el: [-8, -28], hip: [[0, 3], [0, 3]], kn: [0, 0] },
  cheer: { sh: [[-8, 152, 0], [-8, 152, 0]], el: [-12, -12], hip: [[-10, 6], [6, 4]], kn: [26, 12] },
  hold: { sh: [[-26, 6, 34], [-26, 6, 34]], el: [-78, -78], hip: [[0, 2], [0, 2]], kn: [0, 0] },
  clap: { sh: [[-34, 4, 52], [-34, 4, 52]], el: [-96, -96], hip: [[0, 2], [0, 2]], kn: [0, 0] },
};

// spec: { pose, h(키 m), color: 'white'|'gray', cap(학사모), prop: 'roll'|'bouquet', coat(긴 외투), lift(뛰어오름 m), wide(몸 폭 배율) }
export function makeFigure(spec) {
  const P = POSES[spec.pose] || POSES.stand;
  const body = COLORS[spec.color] || COLORS.white;
  const wide = spec.wide || 1;
  const root = new THREE.Group();
  const fig = new THREE.Group();
  root.add(fig);
  // 몸통(허리~어깨, 앞뒤로 납작한 타원 단면)
  const pts = [[0.001, 0.835], [0.12, 0.85], [0.15, 0.9], [0.152, 0.95], [0.13, 1.06], [0.142, 1.18], [0.162, 1.3], [0.166, 1.36], [0.15, 1.41], [0.115, 1.442], [0.065, 1.462], [0.001, 1.47]]
    .map(([r, y]) => new THREE.Vector2(r * wide, y));
  const torso = mesh(new THREE.LatheGeometry(pts, 32), body);
  torso.scale.z = 0.6;
  fig.add(torso);
  if (spec.coat) {   // 무릎까지 내려오는 긴 외투 자락
    // 점 순서는 아래 → 위(몸통과 같게, 반대로 두면 면이 뒤집혀 옷이 비쳐 보임)
    const cp = [[0.001, 0.5], [0.19, 0.5], [0.2, 0.53], [0.188, 0.64], [0.168, 0.8], [0.152, 0.95], [0.13, 1.06]].map(([r, y]) => new THREE.Vector2(r * wide, y));
    const coat = mesh(new THREE.LatheGeometry(cp, 28), body);
    coat.scale.z = 0.7;
    fig.add(coat);
  }
  const neck = mesh(new THREE.CylinderGeometry(0.04, 0.047, 0.1, 16), body);
  neck.position.y = 1.49;
  fig.add(neck);
  const head = mesh(new THREE.SphereGeometry(0.112, 28, 20), body);
  head.scale.set(0.93, 1.1, 1);
  head.position.y = 1.598;
  fig.add(head);
  if (spec.cap) {   // 학사모: 머리 덮개 + 네모 판(45° 돌림) + 술
    const skull = mesh(new THREE.CylinderGeometry(0.098, 0.104, 0.07, 20), COLORS.cap);
    skull.position.y = 1.695;
    const board = mesh(new THREE.BoxGeometry(0.29, 0.016, 0.29), COLORS.cap);
    board.position.y = 1.738;
    board.rotation.y = Math.PI / 4;
    const tassel = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 6), COLORS.cap);
    tassel.position.set(0.14, 1.69, 0.02);
    fig.add(skull, board, tassel);
  }
  // 팔: 어깨 → 위팔 → 팔꿈치 → 아래팔 → 손
  const hands = [];
  for (const [i, s] of [[0, 1], [1, -1]]) {
    const sh = new THREE.Group();
    sh.position.set(s * 0.19 * wide, 1.39, 0);
    sh.rotation.order = 'XZY';
    const [ax, az, ay] = P.sh[i];
    sh.rotation.x = ax * D2R;
    sh.rotation.y = -s * ay * D2R;
    sh.rotation.z = s * az * D2R;
    const up = segment(0.29, 0.047, 0.033, body);
    sh.add(up.g);
    const el = up.end;
    el.rotation.x = P.el[i] * D2R;
    const lo = segment(0.245, 0.033, 0.026, body);
    el.add(lo.g);
    const hand = mesh(new THREE.SphereGeometry(0.042, 16, 12), body);
    hand.scale.set(0.8, 1.3, 0.62);
    hand.position.y = -0.045;
    lo.end.add(hand);
    hands.push(lo.end);
    fig.add(sh);
  }
  // 다리: 엉덩이 → 허벅지 → 무릎 → 정강이 → 발
  for (const [i, s] of [[0, 1], [1, -1]]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.083 * wide, 0.9, 0);
    hip.rotation.x = P.hip[i][0] * D2R;
    hip.rotation.z = s * P.hip[i][1] * D2R;
    const th = segment(0.42, 0.072, 0.049, body);
    hip.add(th.g);
    th.end.rotation.x = P.kn[i] * D2R;
    const sn = segment(0.41, 0.049, 0.033, body);
    th.end.add(sn.g);
    const foot = mesh(new THREE.CapsuleGeometry(0.04, 0.14, 8, 14), body);
    foot.rotation.x = Math.PI / 2;
    foot.scale.x = 1.15;
    foot.position.set(0, -0.032, 0.055);
    sn.end.add(foot);
    fig.add(hip);
  }
  // 손에 든 것: 졸업장(오른손) · 꽃다발(두 손 사이)
  if (spec.prop === 'roll') {
    const roll = new THREE.Group();
    const r = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.27, 16), COLORS.roll);
    r.rotation.z = Math.PI / 2;
    const band = mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.03, 16), COLORS.band);
    band.rotation.z = Math.PI / 2;
    roll.add(r, band);
    roll.position.set(0, -0.03, 0.02);
    roll.rotation.y = 0.5;
    hands[1].add(roll);
  } else if (spec.prop === 'bouquet') {
    const b = new THREE.Group();
    const wrap = mesh(new THREE.ConeGeometry(0.085, 0.24, 16, 1, true), COLORS.wrap);
    wrap.rotation.x = Math.PI;
    wrap.material.side = THREE.DoubleSide;
    b.add(wrap);
    COLORS.flowers.forEach((c, k) => {
      const f = mesh(new THREE.SphereGeometry(0.042, 12, 10), c);
      const a = (k / COLORS.flowers.length) * Math.PI * 2;
      f.position.set(Math.cos(a) * 0.05 * (k ? 1 : 0), 0.13 + (k ? 0 : 0.03), Math.sin(a) * 0.05 * (k ? 1 : 0));
      b.add(f);
    });
    b.rotation.x = -0.35;
    root.userData.bouquet = b;
    fig.add(b);
  }
  // 바닥에 맞춤(발바닥이 y = 0) → 키 맞춤 → 뛰어오름
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(fig);
  fig.position.y = -box.min.y;
  if (root.userData.bouquet) {   // 꽃다발은 두 손 가운데
    root.updateMatrixWorld(true);
    const a = new THREE.Vector3();
    const c = new THREE.Vector3();
    hands[0].getWorldPosition(a);
    hands[1].getWorldPosition(c);
    const mid = a.add(c).multiplyScalar(0.5);
    fig.worldToLocal(mid);
    root.userData.bouquet.position.copy(mid).add(new THREE.Vector3(0, 0.05, 0.05));
  }
  const k = (spec.h || 1.72) / (head.position.y + 0.112 * 1.1 + fig.position.y);   // 발바닥 ~ 머리 끝 = 키
  root.scale.setScalar(k);
  root.position.y = spec.lift || 0;
  return root;
}

// ── 인형 그리기: 포토존 카메라와 같은 방향·높이, 캠퍼스와 같은 해·톤 매핑 ──
let R = null;   // 인형 전용 렌더러(투명 바탕) — 큰 캠퍼스 렌더러와 따로
function rig() {
  if (R) return R;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const hemi = new THREE.HemisphereLight(0xf8fafc, 0xedece9, 0.32);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 3.65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.035;   // 1차 인형은 몸통에 사선 얼룩(자기 그림자 오차)이 생겨서
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 40 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.3 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  R = { renderer, scene, hemi, sun, camera, holder: new THREE.Group() };
  scene.add(R.holder);
  return R;
}

const PX_PER_M = 400;   // 그리는 해상도(사진 속 1.7 m 사람 ≈ 670화소 → 약 394 px/m)
const DIST = 4.5;       // 카메라 ~ 인형 거리(m)
// look: { dx, dz 포토존 카메라가 보는 가로 방향(단위 벡터), camY 카메라 높이 }, light: 캠퍼스 조명 값, turn: 인형이 몸을 돌린 각도(°, + = 화면 오른쪽을 봄)
// 반환: 잘라 낸 캔버스 + 발 자리(fx·fy 비율) + 그림 높이(m)
export function renderFigure(spec, look, light, turn = 0) {
  const { renderer, scene, hemi, sun, camera, holder } = rig();
  holder.clear();
  const fig = makeFigure(spec);
  fig.rotation.y = Math.atan2(-look.dx, -look.dz) + turn * D2R;   // 카메라를 마주 봄
  holder.add(fig);
  // 조명: 캠퍼스와 같은 해 방향(-90, 120, -50)·세기·색(밤 포함)
  hemi.color.set(light.hemiColor);
  hemi.groundColor.set(light.hemiGround);
  hemi.intensity = light.hemi;
  scene.environmentIntensity = light.env;
  sun.color.set(light.sunColor);
  sun.intensity = light.sun;
  sun.position.set(-90, 120, -50).normalize().multiplyScalar(20);
  sun.target.position.set(0, 0, 0);
  renderer.toneMapping = light.toneMapping;
  renderer.toneMappingExposure = light.exposure;
  // 카메라: 포토존과 같은 높이에서 수평으로(세로선이 서도록), 인형 앞 DIST m
  const camY = Math.max(0.8, look.camY || 1.6);
  const tanV = (Math.max(camY + 0.4, 2.55 - camY)) / DIST;
  const tanH = 2.0 / DIST;
  const W = Math.round(2 * tanH * DIST * PX_PER_M);
  const H = Math.round(2 * tanV * DIST * PX_PER_M);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.fov = 2 * Math.atan(tanV) / D2R;
  camera.position.set(-look.dx * DIST, camY, -look.dz * DIST);
  camera.lookAt(camera.position.x + look.dx, camY, camera.position.z + look.dz);
  camera.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  // 그린 범위만 잘라 냄(인형 + 그림자)
  const full = document.createElement('canvas');
  full.width = W;
  full.height = H;
  const fg = full.getContext('2d', { willReadFrequently: true });
  fg.drawImage(renderer.domElement, 0, 0);
  const d = fg.getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      if (d[(y * W + x) * 4 + 3] > 6) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(W - 1, x1 + 4); y1 = Math.min(H - 1, y1 + 4);
  const c = document.createElement('canvas');
  c.width = x1 - x0 + 1;
  c.height = y1 - y0 + 1;
  c.getContext('2d').drawImage(full, x0, y0, c.width, c.height, 0, 0, c.width, c.height);
  const foot = new THREE.Vector3(0, 0, 0).project(camera);
  const footX = ((foot.x + 1) / 2) * W - x0;
  const footY = ((1 - foot.y) / 2) * H - y0;
  holder.clear();
  return { img: c, w: c.width, h: c.height, fx: footX / c.width, fy: footY / c.height, imgM: c.height / PX_PER_M };
}

// 인형 목록: 이름 → 모양. 키는 캐릭터(기준 1.72 m)와 견줌. 흰색·연회색을 번갈아 써서 서로 구분
export const FIGURES = {
  f_wave: { label: '친구(손 흔들기)', pose: 'wave', h: 1.66, color: 'white' },
  f_stand: { label: '친구(서기)', pose: 'stand', h: 1.76, color: 'gray', wide: 1.06 },
  f_walk: { label: '친구(걷기)', pose: 'walk', h: 1.68, color: 'white' },
  f_walk2: { label: '친구(걷기)', pose: 'walk', h: 1.76, color: 'gray', wide: 1.06 },
  f_cheer: { label: '친구(만세 점프)', pose: 'cheer', h: 1.74, color: 'gray', lift: 0.14 },
  f_cheer2: { label: '친구(만세)', pose: 'cheer', h: 1.66, color: 'white' },
  g_wave: { label: '졸업 친구(손 흔들기)', pose: 'wave', h: 1.66, color: 'white', cap: true },
  g_roll: { label: '졸업 친구(졸업장)', pose: 'hold', h: 1.76, color: 'gray', cap: true, prop: 'roll', wide: 1.06 },
  g_stand: { label: '졸업 친구(서기)', pose: 'stand', h: 1.7, color: 'white', cap: true },
  g_cheer: { label: '졸업 친구(만세 점프)', pose: 'cheer', h: 1.74, color: 'gray', cap: true, lift: 0.14 },
  g_cheer2: { label: '졸업 친구(만세)', pose: 'cheer', h: 1.66, color: 'white', cap: true },
  p_bouquet: { label: '가족(꽃다발)', pose: 'hold', h: 1.62, color: 'white', coat: true, prop: 'bouquet' },
  p_clap: { label: '가족(박수)', pose: 'clap', h: 1.76, color: 'gray', wide: 1.08 },
  p_stand: { label: '가족(서기)', pose: 'stand', h: 1.62, color: 'white', coat: true },
  p_walk: { label: '가족(걷기)', pose: 'walk', h: 1.62, color: 'white', coat: true },
  p_walk2: { label: '가족(걷기)', pose: 'walk', h: 1.76, color: 'gray', wide: 1.08 },
  c_stand: { label: '어린 가족(서기)', pose: 'stand', h: 1.22, color: 'white', wide: 0.92 },
  c_wave: { label: '어린 가족(손 흔들기)', pose: 'wave', h: 1.22, color: 'gray', wide: 0.92 },
};
