// 우리 학교 꾸미기 — 장식 모형 (2026-12-10)
// 모든 장식은 코드로 만든 저폴리 모형이다. 1 단위 = 1 m. 캠퍼스 전체가 한 화면에 들어오는 조감에서도 보이도록
// 실제 크기보다 조금 크게(장난감 모형 비율) 만든다. 장식의 앞쪽은 로컬 +Z.
// 산타 모자와 전구 줄은 호서대 워크숍 데모(demo_우리학교3D/src/festive.js)의 방식을 캠퍼스 건물에 맞게 옮김.
import * as THREE from 'three';

// ───────────────────────────────────────────────────────────────────────────
// 선택지
// ───────────────────────────────────────────────────────────────────────────

export const BANNER_COLORS = [
  { key: 'red', bg: '#c62f3e', fg: '#ffffff', label: '빨강' },
  { key: 'navy', bg: '#1d2f5c', fg: '#ffffff', label: '남색' },
  { key: 'white', bg: '#ffffff', fg: '#1d2f5c', label: '흰색' },
  { key: 'green', bg: '#1f7a4a', fg: '#ffffff', label: '초록' },
  { key: 'orange', bg: '#ef6a32', fg: '#ffffff', label: '주황' },
  { key: 'pink', bg: '#e8507a', fg: '#ffffff', label: '분홍' },
  { key: 'black', bg: '#24202b', fg: '#ff9a3c', label: '검정' },
];
export const GIFT_COLORS = [
  { key: 'red', hex: '#d23b3b', label: '빨강' },
  { key: 'blue', hex: '#2f6fd6', label: '파랑' },
  { key: 'green', hex: '#2e9a5a', label: '초록' },
  { key: 'yellow', hex: '#f0b43c', label: '노랑' },
  { key: 'purple', hex: '#8a52d1', label: '보라' },
];
export const LIGHT_SCHEMES = [
  { key: 'multi', colors: ['#ff4b45', '#ffd36a', '#5fe3a8', '#e8f3ff'], label: '여러 색' },
  { key: 'warm', colors: ['#ffd27a', '#fff1cf', '#ffb84d', '#ffe6a8'], label: '따뜻한 색' },
  { key: 'blue', colors: ['#7fb8ff', '#e1f0ff', '#4f8dff', '#b5d8ff'], label: '푸른 색' },
  { key: 'love', colors: ['#ff5d8f', '#ffd1dc', '#e8406a', '#fff0f5'], label: '분홍 계열' },
  { key: 'halloween', colors: ['#ff8a2a', '#a46bf0', '#8bd450', '#ffb347'], label: '주황·보라' },
];
export const BALLOON_SETS = [
  { key: 'party', colors: ['#ef4b4b', '#f6b93b', '#3c9ee6', '#53c27a', '#f3f3f3'], label: '여러 색' },
  { key: 'school', colors: ['#1d2f5c', '#ef6a32', '#8fb3e0', '#ffffff', '#3d6fc0'], label: '학교 색' },
  { key: 'love', colors: ['#ff5d8f', '#e8406a', '#ffd1dc', '#ffffff', '#ff8fb1'], label: '분홍 계열' },
  { key: 'pastel', colors: ['#f9c5d5', '#bfe3c0', '#fff1a8', '#c7dcff', '#ffffff'], label: '파스텔' },
  { key: 'halloween', colors: ['#f07a1e', '#6b3fa0', '#2a2233', '#8bd450', '#ffb347'], label: '주황·보라' },
];

// target: surface = 땅·옥상, wall = 건물 벽, building = 건물 하나 전체
// 시즌 장식(2026-12-10 추가): 설날·발렌타인데이·입학·어린이날·추석·할로윈. 기존 10종은 크리스마스·공통 장식
export const ITEMS = [
  { key: 'tree', label: '트리', target: 'surface', scalable: true, rotatable: true },
  { key: 'snowman', label: '눈사람', target: 'surface', scalable: true, rotatable: true },
  { key: 'gift', label: '선물 상자', target: 'surface', scalable: true, rotatable: true, options: ['giftColor'] },
  { key: 'balloons', label: '풍선', target: 'surface', scalable: true, rotatable: true, options: ['balloonSet'] },
  { key: 'lamp', label: '조명 기둥', target: 'surface', scalable: true, rotatable: true },
  { key: 'flag', label: '학교 깃발', target: 'surface', scalable: true, rotatable: true },
  { key: 'hat', label: '산타 모자', target: 'building', scalable: false, rotatable: true, unique: true },
  { key: 'lights', label: '전구 줄', target: 'building', scalable: false, rotatable: false, unique: true, options: ['lightScheme'] },
  { key: 'banner', label: '현수막', target: 'wall', scalable: true, rotatable: false, options: ['text', 'bannerColor'] },
  { key: 'wreath', label: '리스', target: 'wall', scalable: true, rotatable: false },
  { key: 'lantern', label: '청사초롱', target: 'surface', scalable: true, rotatable: true },
  { key: 'pouch', label: '복주머니', target: 'surface', scalable: true, rotatable: true, options: ['giftColor'] },
  { key: 'kite', label: '방패연', target: 'surface', scalable: true, rotatable: true },
  { key: 'heart', label: '하트 조형물', target: 'surface', scalable: true, rotatable: true },
  { key: 'choco', label: '초콜릿 상자', target: 'surface', scalable: true, rotatable: true },
  { key: 'rose', label: '장미 꽃병', target: 'surface', scalable: true, rotatable: true },
  { key: 'blossom', label: '벚꽃나무', target: 'surface', scalable: true, rotatable: true },
  { key: 'tulip', label: '튤립 화단', target: 'surface', scalable: true, rotatable: true },
  { key: 'pinwheel', label: '바람개비', target: 'surface', scalable: true, rotatable: true },
  { key: 'rainbow', label: '무지개 아치', target: 'surface', scalable: true, rotatable: true },
  { key: 'hotair', label: '열기구', target: 'surface', scalable: true, rotatable: true },
  { key: 'moon', label: '보름달', target: 'surface', scalable: true, rotatable: false },
  { key: 'persimmon', label: '감나무', target: 'surface', scalable: true, rotatable: true },
  { key: 'songpyeon', label: '송편', target: 'surface', scalable: true, rotatable: true },
  { key: 'pumpkin', label: '호박 등불', target: 'surface', scalable: true, rotatable: true },
  { key: 'ghost', label: '유령', target: 'surface', scalable: true, rotatable: true },
  { key: 'bats', label: '박쥐 떼', target: 'surface', scalable: true, rotatable: true },
  { key: 'witchhat', label: '마녀 모자', target: 'building', scalable: false, rotatable: true, unique: true },
  { key: 'gradcap', label: '학사모', target: 'building', scalable: false, rotatable: true, unique: true },
  { key: 'diploma', label: '졸업장', target: 'surface', scalable: true, rotatable: true },
  { key: 'bouquet', label: '꽃다발', target: 'surface', scalable: true, rotatable: true },
];
export const ITEM_BY_KEY = Object.fromEntries(ITEMS.map((it) => [it.key, it]));

export const DEFAULT_OPTIONS = {
  giftColor: 'red',
  balloonSet: 'party',
  lightScheme: 'multi',
  bannerColor: 'red',
  text: '메리 크리스마스',
};

// ───────────────────────────────────────────────────────────────────────────
// 시즌: 고른 시즌의 장식 + 공통 장식이 장식 칸에 나오고, 날리는 효과·현수막 문구·색 기본값이 바뀜
// ───────────────────────────────────────────────────────────────────────────

export const COMMON_ITEMS = ['balloons', 'lights', 'banner', 'lamp', 'flag'];
export const SEASONS = [
  {
    key: 'newyear', label: '설날', color: '#c8283a', particle: 'snow', effect: '눈 내리기',
    items: ['lantern', 'pouch', 'kite'],
    card: { title: 'Happy New Year', message: '새해 복 많이 받으세요' },
    defaults: { text: '새해 복 많이 받으세요', bannerColor: 'red', balloonSet: 'party', lightScheme: 'warm', giftColor: 'red' },
  },
  {
    key: 'valentine', label: '발렌타인데이', color: '#e8507a', particle: 'heart', effect: '하트 날리기',
    items: ['heart', 'choco', 'rose'],
    card: { title: "Happy Valentine's Day", message: '행복한 발렌타인데이 보내세요' },
    defaults: { text: '해피 발렌타인데이', bannerColor: 'pink', balloonSet: 'love', lightScheme: 'love', giftColor: 'red' },
  },
  {
    // 2026-12-12 운영자 「졸업식에는 학사모·졸업장·꽃다발, 졸업 축하 현수막, 촬영 포즈와 카드 문구를 함께」
    key: 'graduation', label: '졸업', color: '#22346b', particle: 'confetti', effect: '색종이 날리기',
    items: ['gradcap', 'diploma', 'bouquet'],
    card: { title: 'Congratulations', message: '졸업을 축하합니다' },
    defaults: { text: '졸업을 축하합니다', bannerColor: 'navy', balloonSet: 'school', lightScheme: 'warm', giftColor: 'blue' },
  },
  {
    key: 'welcome', label: '입학', color: '#e97fa3', particle: 'petal', effect: '벚꽃잎 날리기',
    items: ['blossom', 'tulip'],
    card: { title: 'Welcome', message: '입학을 축하합니다' },
    defaults: { text: '입학을 축하합니다', bannerColor: 'navy', balloonSet: 'school', lightScheme: 'warm', giftColor: 'blue' },
  },
  {
    key: 'children', label: '어린이날', color: '#2f8fdc', particle: 'confetti', effect: '색종이 날리기',
    items: ['pinwheel', 'rainbow', 'hotair'],
    card: { title: "Happy Children's Day", message: '즐거운 어린이날 보내세요' },
    defaults: { text: '즐거운 어린이날', bannerColor: 'orange', balloonSet: 'party', lightScheme: 'multi', giftColor: 'yellow' },
  },
  {
    key: 'chuseok', label: '추석', color: '#d08a26', particle: 'firefly', effect: '반딧불이',
    items: ['moon', 'persimmon', 'songpyeon', 'lantern'],
    card: { title: 'Happy Chuseok', message: '풍성한 한가위 보내세요' },
    defaults: { text: '풍성한 한가위 보내세요', bannerColor: 'navy', balloonSet: 'party', lightScheme: 'warm', giftColor: 'red' },
  },
  {
    key: 'halloween', label: '할로윈', color: '#7b3fb0', particle: 'leaf', effect: '낙엽 날리기',
    items: ['pumpkin', 'ghost', 'bats', 'witchhat'],
    card: { title: 'Happy Halloween', message: '즐거운 할로윈 보내세요' },
    defaults: { text: '해피 할로윈', bannerColor: 'black', balloonSet: 'halloween', lightScheme: 'halloween', giftColor: 'purple' },
  },
  {
    key: 'christmas', label: '크리스마스', color: '#1f7a4a', particle: 'snow', effect: '눈 내리기',
    items: ['tree', 'snowman', 'gift', 'hat', 'wreath'],
    card: { title: 'Merry Christmas', message: '즐거운 성탄절 보내세요' },
    defaults: { ...DEFAULT_OPTIONS },
  },
];
export const SEASON_BY_KEY = Object.fromEntries(SEASONS.map((s) => [s.key, s]));
export const seasonItems = (key) => [...(SEASON_BY_KEY[key] || SEASON_BY_KEY.christmas).items, ...COMMON_ITEMS];

// 처음 열 때의 시즌: 날짜에 가까운 행사 (설날은 해마다 달라 1월~2월 10일로 묶음)
export function seasonForDate(d = new Date()) {
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  if (md <= 210) return 'newyear';
  if (md <= 220) return 'valentine';
  if (md <= 229) return 'graduation';   // 2월 하순(졸업식 철) — 실제 졸업식 날짜와 다를 수 있음
  if (md <= 410) return 'welcome';
  if (md <= 630) return 'children';
  if (md <= 1010) return 'chuseok';
  if (md <= 1110) return 'halloween';
  return 'christmas';
}

// ───────────────────────────────────────────────────────────────────────────
// 재질·도형 공용 보관 (같은 색은 한 재질을 함께 씀)
// ───────────────────────────────────────────────────────────────────────────

const matCache = new Map();
function std(hex, roughness = 0.7, metalness = 0, extra = {}) {
  const key = `${hex}|${roughness}|${metalness}|${JSON.stringify(extra)}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color: hex, roughness, metalness, envMapIntensity: 0.6, ...extra }));
  }
  return matCache.get(key);
}

const geoCache = new Map();
function geo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}

// 빛나는 재질: 낮에는 은은하게, 밤 조명에서는 밝게. twinkle이면 천천히 밝기가 오르내림(빠른 깜박임 없음)
const glowList = [];
const glowCache = new Map();
let nightMode = false;
function glow(hex, { day = 0.45, night = 2.4, twinkle = false, phase = 0, side = THREE.FrontSide } = {}) {
  const key = `${hex}|${day}|${night}|${twinkle}|${phase.toFixed(2)}|${side}`;
  if (!glowCache.has(key)) {
    const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: day, roughness: 0.35, metalness: 0, side });
    glowCache.set(key, mat);
    glowList.push({ mat, day, night, twinkle, phase });
  }
  return glowCache.get(key);
}

export function setItemsNight(v, root) {
  nightMode = Boolean(v);
  if (root) root.traverse((o) => { if (o.userData.nightOnly) o.visible = nightMode; });
}

export function tickItems(t, still, root) {
  for (const g of glowList) {
    const base = nightMode ? g.night : g.day;
    g.mat.emissiveIntensity = g.twinkle && !still ? base * (0.5 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.7 + g.phase))) : base;
  }
  if (still || !root) return;
  for (const obj of root.children) {
    if (obj.userData.tick) obj.userData.tick(t);
  }
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

// 밤에만 보이는 바닥 빛 웅덩이 (조명 기둥·트리 아래)
let poolTexture = null;
function lightPool(radius, hex = '#ffcf7a', opacity = 0.55) {
  if (!poolTexture) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const gr = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 128, 128);
    poolTexture = new THREE.CanvasTexture(c);
    poolTexture.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(
    geo('pool', () => new THREE.CircleGeometry(1, 40)),
    new THREE.MeshBasicMaterial({ color: hex, map: poolTexture, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.06;
  m.scale.setScalar(radius);
  m.userData.nightOnly = true;
  m.userData.noShadow = true;
  m.visible = nightMode;
  return m;
}

// ───────────────────────────────────────────────────────────────────────────
// 땅·옥상 장식
// ───────────────────────────────────────────────────────────────────────────

function starGeometry(outer, inner, depth) {
  return geo(`star${outer}|${inner}|${depth}`, () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: depth * 0.25, bevelSegments: 1 });
    g.center();
    return g;
  });
}

function buildTree() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(geo('treeTrunk', () => new THREE.CylinderGeometry(0.45, 0.6, 1.8, 10)), std('#7a4b2a', 0.9));
  trunk.position.y = 0.9;
  g.add(trunk);
  const tiers = [
    { r: 3.6, h: 3.6, y: 1.4 },
    { r: 3.0, h: 3.2, y: 3.5 },
    { r: 2.3, h: 2.8, y: 5.3 },
    { r: 1.55, h: 2.4, y: 7.0 },
  ];
  const greens = ['#1d6a3c', '#237a47', '#1d6a3c', '#2a8550'];
  const baubleColors = ['#e8403c', '#ffd54a', '#4aa3ff', '#ffffff'];
  const rnd = seeded(20261210);
  const baubleGeo = geo('bauble', () => new THREE.SphereGeometry(0.3, 10, 8));
  tiers.forEach((t, i) => {
    const cone = new THREE.Mesh(geo(`cone${t.r}|${t.h}`, () => new THREE.ConeGeometry(t.r, t.h, 16)), std(greens[i], 0.85));
    cone.position.y = t.y + t.h / 2;
    g.add(cone);
    const n = 7 - i;
    for (let k = 0; k < n; k++) {
      const f = 0.12 + rnd() * 0.32;
      const a = (k / n) * Math.PI * 2 + i * 0.7 + rnd() * 0.4;
      const r = t.r * (1 - f) * 0.98;
      const ci = (k + i) % baubleColors.length;
      const b = new THREE.Mesh(baubleGeo, glow(baubleColors[ci], { day: 0.25, night: 2.2, twinkle: true, phase: ci * 1.3 }));
      b.position.set(Math.cos(a) * r, t.y + f * t.h, Math.sin(a) * r);
      g.add(b);
    }
  });
  const star = new THREE.Mesh(starGeometry(0.8, 0.34, 0.24), glow('#ffd54a', { day: 0.7, night: 3.0 }));
  star.position.y = 9.95;
  g.add(star);
  g.add(lightPool(5.5, '#ffd27a', 0.45));
  return g;
}

function buildSnowman() {
  const g = new THREE.Group();
  const snow = std('#f6f8fc', 0.92);
  const sGeo = geo('sphere24', () => new THREE.SphereGeometry(1, 24, 16));
  const parts = [
    { r: 1.55, y: 1.4 },
    { r: 1.12, y: 3.55 },
    { r: 0.82, y: 5.05 },
  ];
  for (const p of parts) {
    const m = new THREE.Mesh(sGeo, snow);
    m.scale.setScalar(p.r);
    m.position.y = p.y;
    g.add(m);
  }
  const coal = std('#1d1f22', 0.6);
  const small = geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6));
  for (const x of [-0.28, 0.28]) {
    const e = new THREE.Mesh(small, coal);
    e.scale.setScalar(0.1);
    e.position.set(x, 5.2, 0.72);
    g.add(e);
  }
  for (let i = 0; i < 3; i++) {
    const bt = new THREE.Mesh(small, coal);
    bt.scale.setScalar(0.12);
    bt.position.set(0, 3.15 + i * 0.42, 1.08 - Math.abs(i - 1) * 0.04);
    g.add(bt);
  }
  const nose = new THREE.Mesh(geo('nose', () => new THREE.ConeGeometry(0.13, 0.75, 10)), std('#f07a26', 0.6));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 5.0, 1.15);
  g.add(nose);
  const scarf = new THREE.Mesh(geo('scarf', () => new THREE.TorusGeometry(0.78, 0.2, 8, 24)), std('#c8283a', 0.85));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 4.35;
  g.add(scarf);
  const tail = new THREE.Mesh(geo('scarfTail', () => new THREE.BoxGeometry(0.34, 1.0, 0.14)), std('#c8283a', 0.85));
  tail.position.set(0.42, 3.9, 0.68);
  tail.rotation.z = 0.15;
  g.add(tail);
  const hatMat = std('#22252a', 0.55);
  const brim = new THREE.Mesh(geo('brim', () => new THREE.CylinderGeometry(0.85, 0.85, 0.1, 20)), hatMat);
  brim.position.y = 5.72;
  g.add(brim);
  const crown = new THREE.Mesh(geo('crown', () => new THREE.CylinderGeometry(0.52, 0.56, 0.95, 20)), hatMat);
  crown.position.y = 6.2;
  g.add(crown);
  const band = new THREE.Mesh(geo('hatBand', () => new THREE.CylinderGeometry(0.565, 0.565, 0.18, 20)), std('#c8283a', 0.7));
  band.position.y = 5.86;
  g.add(band);
  const armMat = std('#6b4428', 0.9);
  const armGeo = geo('arm', () => new THREE.CylinderGeometry(0.06, 0.08, 1.9, 6));
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.set(s * 1.75, 4.0, 0);
    arm.rotation.z = s * -1.0;
    g.add(arm);
  }
  return g;
}

function buildGift(rec) {
  const g = new THREE.Group();
  const color = (GIFT_COLORS.find((c) => c.key === rec.giftColor) || GIFT_COLORS[0]).hex;
  const box = new THREE.Mesh(geo('giftBox', () => new THREE.BoxGeometry(2.2, 1.9, 2.2)), std(color, 0.55));
  box.position.y = 0.95;
  g.add(box);
  const ribbon = std('#f4d27a', 0.35, 0.3);
  const r1 = new THREE.Mesh(geo('ribbonA', () => new THREE.BoxGeometry(0.34, 1.94, 2.25)), ribbon);
  r1.position.y = 0.95;
  g.add(r1);
  const r2 = new THREE.Mesh(geo('ribbonB', () => new THREE.BoxGeometry(2.25, 1.94, 0.34)), ribbon);
  r2.position.y = 0.95;
  g.add(r2);
  const loop = geo('bowLoop', () => new THREE.TorusGeometry(0.38, 0.12, 8, 18));
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(loop, ribbon);
    l.position.set(s * 0.34, 2.15, 0);
    l.rotation.set(0, Math.PI / 2, s * 0.6);
    g.add(l);
  }
  return g;
}

function buildBalloons(rec) {
  const g = new THREE.Group();
  const set = (BALLOON_SETS.find((s) => s.key === rec.balloonSet) || BALLOON_SETS[0]).colors;
  const weight = new THREE.Mesh(geo('balloonWeight', () => new THREE.BoxGeometry(0.6, 0.45, 0.6)), std('#5a6068', 0.6));
  weight.position.y = 0.22;
  g.add(weight);
  const cluster = new THREE.Group();
  const offsets = [
    [0, 7.7, 0], [1.15, 7.0, 0.35], [-1.05, 7.1, -0.3], [0.35, 8.55, -0.75], [-0.5, 6.45, 0.9],
  ];
  const bGeo = geo('balloon', () => new THREE.SphereGeometry(0.9, 18, 14));
  const knot = geo('knot', () => new THREE.ConeGeometry(0.16, 0.28, 8));
  const pts = [];
  offsets.forEach((o, i) => {
    const mat = std(set[i % set.length], 0.32, 0.05);
    const b = new THREE.Mesh(bGeo, mat);
    b.scale.set(1, 1.18, 1);
    b.position.set(o[0], o[1], o[2]);
    cluster.add(b);
    const k = new THREE.Mesh(knot, mat);
    k.position.set(o[0], o[1] - 1.1, o[2]);
    cluster.add(k);
    pts.push(0, 0.45, 0, o[0], o[1] - 1.2, o[2]);
  });
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const strings = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#6d737a' }));
  cluster.add(strings);
  g.add(cluster);
  const phase = Math.random() * Math.PI * 2;
  g.userData.tick = (t) => {
    cluster.position.y = Math.sin(t * 1.25 + phase) * 0.22;
    cluster.rotation.z = Math.sin(t * 0.8 + phase) * 0.035;
    cluster.rotation.x = Math.cos(t * 0.7 + phase) * 0.03;
  };
  g.userData.disposables = [lg, strings.material];
  g.userData.noShadowAll = true;
  return g;
}

function buildLamp() {
  const g = new THREE.Group();
  const dark = std('#353b42', 0.5, 0.4);
  const base = new THREE.Mesh(geo('lampBase', () => new THREE.CylinderGeometry(0.38, 0.45, 0.45, 12)), dark);
  base.position.y = 0.22;
  g.add(base);
  const pole = new THREE.Mesh(geo('lampPole', () => new THREE.CylinderGeometry(0.13, 0.17, 6.4, 10)), dark);
  pole.position.y = 3.4;
  g.add(pole);
  const arm = new THREE.Mesh(geo('lampArm', () => new THREE.BoxGeometry(0.14, 0.14, 1.4)), dark);
  arm.position.set(0, 6.45, 0.6);
  g.add(arm);
  const shade = new THREE.Mesh(geo('lampShade', () => new THREE.ConeGeometry(0.62, 0.45, 16, 1, true)), std('#2a3036', 0.45, 0.3, { side: THREE.DoubleSide }));
  shade.position.set(0, 6.3, 1.25);
  g.add(shade);
  const bulb = new THREE.Mesh(geo('lampBulb', () => new THREE.SphereGeometry(0.34, 14, 10)), glow('#ffe2a0', { day: 0.35, night: 3.4 }));
  bulb.position.set(0, 6.05, 1.25);
  g.add(bulb);
  const pool = lightPool(4.2, '#ffd58a', 0.6);
  pool.position.set(0, 0.06, 1.25);
  g.add(pool);
  return g;
}

function buildFlag(rec, ctx) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(geo('flagPole', () => new THREE.CylinderGeometry(0.09, 0.12, 9.2, 10)), std('#d9dee3', 0.35, 0.5));
  pole.position.y = 4.6;
  g.add(pole);
  const fin = new THREE.Mesh(geo('flagFin', () => new THREE.SphereGeometry(0.2, 12, 10)), std('#d8b04a', 0.3, 0.6));
  fin.position.y = 9.3;
  g.add(fin);
  const base = new THREE.Mesh(geo('flagBase', () => new THREE.CylinderGeometry(0.45, 0.55, 0.35, 12)), std('#9aa1a8', 0.6));
  base.position.y = 0.17;
  g.add(base);
  const W = 4.2;
  const H = 2.8;
  const tex = ctx?.flagTexture || null;
  const planeGeo = geo('flagPlane', () => new THREE.PlaneGeometry(W, H));
  const front = new THREE.Mesh(planeGeo, new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0xf4f4f4, roughness: 0.85 }));
  front.position.set(W / 2 + 0.1, 9.0 - H / 2, 0.012);
  g.add(front);
  const back = front.clone();
  back.rotation.y = Math.PI;
  back.position.z = -0.012;
  g.add(back);
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 건물 하나 전체 장식 (산타 모자·전구 줄)
// ───────────────────────────────────────────────────────────────────────────

export function roofTopY(b) {
  const d = b.data;
  if (d.facadeStyle === 'glass_shaft') return b.finalHeight + d.parapetHeight + 0.17;
  return b.finalHeight + 0.16;
}

function hatRadiusFor(b) {
  const d = b.data;
  const sb = d.iacfFacade?.setbacks ? d.iacfFacade.setbacks[d.iacfFacade.setbacks.length - 1] : 0;
  const depth = d.roofFootprint ? d.roofFootprint.depth : d.depth - sb;
  return THREE.MathUtils.clamp(Math.min(d.width, depth) * 0.36, 1.4, 6.5);
}

function buildHatMesh(radius) {
  const hat = new THREE.Group();
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, radius * 0.5, 0),
    new THREE.Vector3(radius * 0.15, radius * 0.92, 0),
    new THREE.Vector3(radius * 0.55, radius * 1.08, 0),
    new THREE.Vector3(radius * 0.9, radius * 0.8, 0),
  ]);
  const rings = 26;
  const slices = 40;
  const frames = path.computeFrenetFrames(rings, false);
  const positions = [];
  const indices = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const center = path.getPointAt(t);
    const r = radius * Math.pow(1 - t, 0.85);
    for (let j = 0; j <= slices; j++) {
      const angle = (j / slices) * Math.PI * 2;
      const p = center.clone()
        .addScaledVector(frames.normals[i], Math.cos(angle) * r)
        .addScaledVector(frames.binormals[i], Math.sin(angle) * r);
      positions.push(p.x, p.y, p.z);
      if (i < rings && j < slices) {
        const a = i * (slices + 1) + j;
        const b = a + slices + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cg.setIndex(indices);
  cg.computeVertexNormals();
  const cloth = new THREE.Mesh(cg, std('#bc1f34', 0.92, 0, { side: THREE.DoubleSide }));
  hat.add(cloth);
  const fur = std('#fff9ed', 1.0);
  const tube = radius * 0.15;
  const rimGeo = new THREE.TorusGeometry(radius, tube, 10, 48);
  const rim = new THREE.Mesh(rimGeo, fur);
  rim.rotation.x = Math.PI / 2;
  hat.add(rim);
  const bumps = new THREE.InstancedMesh(geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6)), fur, 36);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    dummy.scale.setScalar(tube * 1.18);
    dummy.updateMatrix();
    bumps.setMatrixAt(i, dummy.matrix);
  }
  bumps.instanceMatrix.needsUpdate = true;
  hat.add(bumps);
  const pom = new THREE.Mesh(geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6)), fur);
  pom.scale.setScalar(radius * 0.26);
  pom.position.copy(path.getPointAt(1));
  hat.add(pom);
  hat.userData.disposables = [cg, rimGeo];
  return hat;
}

function buildHat(rec, ctx) {
  const b = ctx.building(rec.buildingId);
  if (!b) return new THREE.Group();
  const radius = hatRadiusFor(b);
  const hat = buildHatMesh(radius);
  const d = b.data;
  const offZ = d.roofFootprint ? d.roofFootprint.offsetZ : (d.iacfFacade?.setbacks ? d.iacfFacade.setbacks.at(-1) / 2 : 0);
  hat.position.set(d.x, roofTopY(b) + radius * 0.12, d.z + offZ);
  hat.rotation.y = rec.rotY || 0;
  return hat;
}

function buildLights(rec, ctx) {
  const b = ctx.building(rec.buildingId);
  const g = new THREE.Group();
  if (!b) return g;
  const d = b.data;
  const scheme = (LIGHT_SCHEMES.find((s) => s.key === rec.lightScheme) || LIGHT_SCHEMES[0]).colors;
  const setbacks = d.iacfFacade?.setbacks;
  const wire = [];
  const bulbs = [[], [], [], []];
  const out = 0.38;
  const floors = b.floorGroups;
  floors.forEach((fg, fi) => {
    const isTop = fi === floors.length - 1;
    // 맨 위 줄은 파라펫 위 끝을 따라 곧게 (벽 위 끝 간판 글자를 가리지 않음), 나머지 층은 층 위 끝에서 늘어짐
    const yTop = isTop ? fg.baseY + fg.height + d.parapetHeight + 0.2 : fg.baseY + fg.height - 0.3;
    const sb = setbacks ? setbacks[fi] || 0 : 0;
    const x0 = -d.width / 2 - out;
    const x1 = d.width / 2 + out;
    const z0 = -d.depth / 2 + sb - out;
    const z1 = d.depth / 2 + out;
    const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    for (let e = 0; e < 4; e++) {
      const [ax, az] = corners[e];
      const [bx, bz] = corners[(e + 1) % 4];
      const len = Math.hypot(bx - ax, bz - az);
      const scallops = Math.max(2, Math.round(len / 4));
      const sag = isTop ? 0 : 0.45;
      const at = (t) => [ax + (bx - ax) * t, yTop - sag * Math.abs(Math.sin(Math.PI * scallops * t)), az + (bz - az) * t];
      const steps = scallops * 10;
      for (let j = 0; j < steps; j++) wire.push(...at(j / steps), ...at((j + 1) / steps));
      const count = Math.max(4, Math.floor(len / 1.3));
      for (let j = 0; j < count; j++) {
        const p = at((j + 0.5) / count);
        if (!isTop) p[1] -= 0.16;
        bulbs[(j + fi + e) % 4].push(p);
      }
    }
  });
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  const wm = new THREE.LineBasicMaterial({ color: '#24483b' });
  g.add(new THREE.LineSegments(wg, wm));
  const bulbGeo = geo('bulb', () => new THREE.SphereGeometry(0.26, 8, 6));
  const dummy = new THREE.Object3D();
  bulbs.forEach((pts, ci) => {
    if (!pts.length) return;
    const inst = new THREE.InstancedMesh(bulbGeo, glow(scheme[ci], { day: 0.9, night: 2.8, twinkle: true, phase: ci * 1.15 }), pts.length);
    pts.forEach((p, i) => {
      dummy.position.set(p[0], p[1], p[2]);
      dummy.scale.set(0.85, 1.25, 0.85);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    g.add(inst);
  });
  g.position.set(d.x, 0, d.z);
  g.userData.disposables = [wg, wm];
  g.userData.noShadowAll = true;
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 벽 장식 (현수막·리스)
// ───────────────────────────────────────────────────────────────────────────

const BANNER_FONT = "'Paperlogy', '페이퍼로지', 'Gmarket Sans TTF', 'GmarketSansBold', 'Malgun Gothic', sans-serif";

function buildBanner(rec) {
  const g = new THREE.Group();
  const text = (rec.text || DEFAULT_OPTIONS.text).slice(0, 24);
  const col = BANNER_COLORS.find((c) => c.key === rec.bannerColor) || BANNER_COLORS[0];
  const PX_H = 256;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = `800 ${Math.round(PX_H * 0.58)}px ${BANNER_FONT}`;
  ctx.font = font;
  const tw = Math.max(ctx.measureText(text).width, PX_H * 1.2);
  c.width = Math.ceil(tw + PX_H * 0.9);
  c.height = PX_H;
  ctx.fillStyle = col.bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = col.fg;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);
  ctx.globalAlpha = 1;
  ctx.font = font;
  ctx.fillStyle = col.fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height * 0.53);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const H = 2.2;
  const W = (H * c.width) / c.height;
  const pg = new THREE.PlaneGeometry(W, H);
  const pm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 });
  const plane = new THREE.Mesh(pg, pm);
  plane.position.z = 0.05;
  g.add(plane);
  const rodGeo = new THREE.CylinderGeometry(0.06, 0.06, W + 0.35, 8);
  const rodMat = std('#4a4f55', 0.45, 0.5);
  for (const y of [H / 2 + 0.04, -H / 2 - 0.04]) {
    const rod = new THREE.Mesh(rodGeo, rodMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, y, 0.07);
    g.add(rod);
  }
  g.userData.disposables = [pg, pm, tex, rodGeo];
  return g;
}

function buildWreath() {
  const g = new THREE.Group();
  const R = 1.05;
  const ring = new THREE.Mesh(geo('wreathRing', () => new THREE.TorusGeometry(R, 0.3, 10, 32)), std('#225e33', 0.9));
  ring.position.z = 0.32;
  g.add(ring);
  const leaf = new THREE.InstancedMesh(geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6)), std('#2c7a43', 0.88), 26);
  const berries = new THREE.InstancedMesh(geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6)), glow('#e0323a', { day: 0.15, night: 1.6 }), 12);
  const dummy = new THREE.Object3D();
  const rnd = seeded(77);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const rr = R + (rnd() - 0.5) * 0.25;
    dummy.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.42 + rnd() * 0.08);
    dummy.scale.setScalar(0.26 + rnd() * 0.08);
    dummy.updateMatrix();
    leaf.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const rr = R + (rnd() - 0.5) * 0.3;
    dummy.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.62);
    dummy.scale.setScalar(0.11);
    dummy.updateMatrix();
    berries.setMatrixAt(i, dummy.matrix);
  }
  leaf.instanceMatrix.needsUpdate = true;
  berries.instanceMatrix.needsUpdate = true;
  g.add(leaf, berries);
  const red = std('#c8283a', 0.7);
  const loop = geo('wreathBow', () => new THREE.TorusGeometry(0.26, 0.09, 8, 16));
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(loop, red);
    l.position.set(s * 0.26, -R, 0.7);
    l.rotation.z = s * 0.5;
    g.add(l);
  }
  const knot = new THREE.Mesh(geo('wreathKnot', () => new THREE.BoxGeometry(0.2, 0.2, 0.16)), red);
  knot.position.set(0, -R, 0.72);
  g.add(knot);
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 시즌 장식 공용 도구
// ───────────────────────────────────────────────────────────────────────────

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const _up = new THREE.Vector3(0, 1, 0);
// 두 점 사이 원기둥 (가지·줄기)
function rod(a, b, r, mat, seg = 6) {
  const m = new THREE.Mesh(geo(`rod${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg)), mat);
  const d = new THREE.Vector3().subVectors(b, a);
  m.scale.set(r, d.length(), r);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
  return m;
}
function lathe(key, pts, seg = 24) {
  return geo(key, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg));
}
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const texCache = new Map();
const tex = (key, w, h, draw) => {
  if (!texCache.has(key)) texCache.set(key, canvasTexture(w, h, draw));
  return texCache.get(key);
};
// 잎 덩어리: 각진 공 여러 개
function foliage(g, blobs, colors, rough = 0.85) {
  const ico = geo('ico1', () => new THREE.IcosahedronGeometry(1, 1));
  blobs.forEach(([x, y, z, r], i) => {
    const m = new THREE.Mesh(ico, std(colors[i % colors.length], rough, 0, { flatShading: true }));
    m.position.set(x, y, z);
    m.scale.setScalar(r);
    m.rotation.set(i * 0.7, i * 1.3, 0);
    g.add(m);
  });
}

// 하트 모양 (아래 꼭짓점 (0,-1), 위 두 둥근 봉우리). 두 원에 접하는 직선으로 그림
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.lineTo(-0.879, 0.0245);
  s.absarc(-0.5, 0.35, 0.5, 3.8518, 0, true);
  s.absarc(0.5, 0.35, 0.5, Math.PI, -0.7102, true);
  s.lineTo(0, -1);
  return s;
}
// flat이면 바닥에 눕힌 하트(꼭짓점이 앞쪽 +Z), 아니면 세운 하트(가운데 원점)
function heartGeometry(depth, bevel, flat = false) {
  return geo(`heart|${depth}|${bevel}|${flat}`, () => {
    const g = new THREE.ExtrudeGeometry(heartShape(), { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3, curveSegments: 20 });
    g.translate(0, 0.075, -depth / 2);
    if (flat) {
      g.rotateX(-Math.PI / 2);
      g.translate(0, depth / 2 + bevel, 0);
    }
    return g;
  });
}

// ───────────────────────────────────────────────────────────────────────────
// 설날: 청사초롱·복주머니·방패연
// ───────────────────────────────────────────────────────────────────────────

function buildLantern() {
  const g = new THREE.Group();
  const wood = std('#6e4527', 0.85);
  const foot = new THREE.Mesh(geo('lanternFoot', () => new THREE.CylinderGeometry(0.42, 0.5, 0.3, 12)), std('#4a4f55', 0.7));
  foot.position.y = 0.15;
  g.add(foot);
  const post = new THREE.Mesh(geo('lanternPost', () => new THREE.CylinderGeometry(0.12, 0.16, 5.8, 10)), wood);
  post.position.y = 2.9;
  g.add(post);
  const arm = new THREE.Mesh(geo('lanternArm', () => new THREE.BoxGeometry(0.16, 0.16, 1.6)), wood);
  arm.position.set(0, 5.62, 0.66);
  g.add(arm);
  const hook = new THREE.Mesh(geo('lanternHook', () => new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6)), std('#2a2a2a', 0.5, 0.4));
  hook.position.set(0, 5.36, 1.3);
  g.add(hook);
  const lamp = new THREE.Group();
  lamp.position.set(0, 4.15, 1.3);
  const capMat = std('#2b2622', 0.55, 0.2);
  const capGeo = geo('lanternCap', () => new THREE.CylinderGeometry(0.5, 0.66, 0.16, 16));
  const top = new THREE.Mesh(capGeo, capMat);
  top.position.y = 0.94;
  lamp.add(top);
  const bot = new THREE.Mesh(capGeo, capMat);
  bot.position.y = -0.94;
  bot.rotation.x = Math.PI;
  lamp.add(bot);
  // 청사초롱: 위는 붉은 비단, 아래는 푸른 비단
  const bodyGeo = geo('lanternBody', () => new THREE.CylinderGeometry(0.64, 0.64, 0.86, 18));
  const red = new THREE.Mesh(bodyGeo, glow('#d8343a', { day: 0.2, night: 1.7 }));
  red.position.y = 0.43;
  lamp.add(red);
  const blue = new THREE.Mesh(bodyGeo, glow('#2f55c8', { day: 0.2, night: 1.6 }));
  blue.position.y = -0.43;
  lamp.add(blue);
  const rib = geo('lanternRib', () => new THREE.BoxGeometry(0.05, 1.74, 0.05));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const r = new THREE.Mesh(rib, capMat);
    r.position.set(Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65);
    lamp.add(r);
  }
  const tassel = new THREE.Mesh(geo('lanternTassel', () => new THREE.CylinderGeometry(0.05, 0.13, 0.75, 8)), std('#c8283a', 0.8));
  tassel.position.y = -1.4;
  lamp.add(tassel);
  g.add(lamp);
  const pool = lightPool(3.6, '#ffc27a', 0.5);
  pool.position.set(0, 0.06, 1.3);
  g.add(pool);
  return g;
}

function buildPouch(rec) {
  const g = new THREE.Group();
  const color = (GIFT_COLORS.find((c) => c.key === rec.giftColor) || GIFT_COLORS[0]).hex;
  const silk = std(color, 0.5, 0.05);
  const body = new THREE.Mesh(lathe('pouchBody', [[0, 0], [0.85, 0.04], [1.32, 0.42], [1.5, 1.0], [1.42, 1.55], [1.08, 2.0], [0.6, 2.28], [0.5, 2.36]], 28), silk);
  g.add(body);
  const ruffle = new THREE.Mesh(geo('pouchRuffle', () => new THREE.CylinderGeometry(1.0, 0.5, 0.62, 20, 1, true)), std(color, 0.55, 0.05, { side: THREE.DoubleSide }));
  ruffle.position.y = 2.66;
  g.add(ruffle);
  const gold = std('#e3b341', 0.35, 0.55);
  const cord = new THREE.Mesh(geo('pouchCord', () => new THREE.TorusGeometry(0.56, 0.09, 8, 24)), gold);
  cord.rotation.x = Math.PI / 2;
  cord.position.y = 2.38;
  g.add(cord);
  const band = new THREE.Mesh(geo('pouchBand', () => new THREE.TorusGeometry(1.43, 0.06, 6, 40)), gold);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.55;
  g.add(band);
  const loop = geo('pouchLoop', () => new THREE.TorusGeometry(0.2, 0.06, 6, 14));
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(loop, gold);
    l.position.set(s * 0.2, 2.36, 0.62);
    l.rotation.z = s * 0.5;
    g.add(l);
  }
  // 앞면 「福」 무늬 (몸통 곡면에 붙인 조각)
  const emblem = tex('pouchEmblem', 256, 256, (ctx) => {
    ctx.fillStyle = '#e3b341';
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8761c';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 100, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#b8202c';
    ctx.font = "900 138px 'Malgun Gothic', 'Batang', serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('福', 128, 136);
  });
  const patch = new THREE.Mesh(
    geo('pouchPatch', () => new THREE.CylinderGeometry(1.5, 1.5, 0.92, 16, 1, true, -0.32, 0.64)),
    new THREE.MeshStandardMaterial({ map: emblem, transparent: true, alphaTest: 0.4, roughness: 0.45 }),
  );
  patch.position.y = 1.12;
  g.add(patch);
  return g;
}

function buildKite() {
  const g = new THREE.Group();
  const stake = new THREE.Mesh(geo('kiteStake', () => new THREE.CylinderGeometry(0.08, 0.1, 1.0, 8)), std('#6e4527', 0.85));
  stake.position.y = 0.5;
  g.add(stake);
  // 얼레
  const reel = new THREE.Mesh(geo('kiteReel', () => new THREE.CylinderGeometry(0.3, 0.3, 0.4, 12)), std('#c8283a', 0.6));
  reel.rotation.z = Math.PI / 2;
  reel.position.y = 0.9;
  g.add(reel);
  const swing = new THREE.Group();
  swing.position.y = 0.9;
  g.add(swing);
  const kite = new THREE.Group();
  kite.position.set(0, 13.5, -5.5);
  kite.rotation.x = -0.45; // 연 앞면이 띄우는 쪽(앞)과 위를 봄
  swing.add(kite);
  const W = 3.2;
  const H = 4.0;
  const face = tex('kiteFace', 260, 320, (ctx, w, h) => {
    ctx.fillStyle = '#fbf8ef';
    ctx.fillRect(0, 0, w, h);
    // 꼭지: 위 가운데 태극 원
    ctx.fillStyle = '#d23240';
    ctx.beginPath();
    ctx.arc(w / 2, 58, 40, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#2350b8';
    ctx.beginPath();
    ctx.arc(w / 2, 58, 40, 0, Math.PI);
    ctx.fill();
    // 아래 띠
    ctx.fillStyle = '#2350b8';
    ctx.fillRect(0, h - 26, w, 26);
    ctx.fillStyle = '#f2c230';
    ctx.fillRect(0, h - 34, w, 8);
    // 대나무 살
    ctx.strokeStyle = '#7a5a33';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, 6); ctx.lineTo(w, 6);
    ctx.moveTo(0, h * 0.52); ctx.lineTo(w, h * 0.52);
    ctx.moveTo(0, 0); ctx.lineTo(w, h);
    ctx.moveTo(w, 0); ctx.lineTo(0, h);
    ctx.stroke();
    // 가운데 방구멍
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.52, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  });
  const plane = new THREE.Mesh(geo('kitePlane', () => new THREE.PlaneGeometry(W, H)), new THREE.MeshStandardMaterial({ map: face, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.8 }));
  kite.add(plane);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 13.5, -5.5], 3));
  const lm = new THREE.LineBasicMaterial({ color: '#8a8f96' });
  swing.add(new THREE.LineSegments(lg, lm));
  const ph = Math.random() * Math.PI * 2;
  g.userData.tick = (t) => {
    swing.rotation.z = Math.sin(t * 0.9 + ph) * 0.05;
    swing.rotation.x = Math.cos(t * 0.7 + ph) * 0.03;
    kite.rotation.z = Math.sin(t * 1.3 + ph) * 0.08;
  };
  g.userData.disposables = [lg, lm];
  g.userData.noShadowAll = true;
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 발렌타인데이: 하트 조형물·초콜릿 상자·장미 꽃병
// ───────────────────────────────────────────────────────────────────────────

function buildHeart() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(geo('heartBase', () => new THREE.CylinderGeometry(1.1, 1.3, 0.5, 20)), std('#f4f1ee', 0.6));
  base.position.y = 0.25;
  g.add(base);
  const post = new THREE.Mesh(geo('heartPost', () => new THREE.CylinderGeometry(0.12, 0.12, 1.0, 8)), std('#d9dee3', 0.35, 0.5));
  post.position.y = 0.95;
  g.add(post);
  const heart = new THREE.Mesh(heartGeometry(0.7, 0.18), glow('#e8406a', { day: 0.24, night: 1.7 }));
  heart.scale.setScalar(1.9);
  heart.position.y = 1.3 + 0.95 * 1.9;
  g.add(heart);
  const pool = lightPool(4.0, '#ff7fa8', 0.5);
  g.add(pool);
  return g;
}

function buildChoco() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(heartGeometry(0.8, 0.05, true), std('#7d1326', 0.55));
  base.scale.set(1.3, 1, 1.3);
  g.add(base);
  const lid = new THREE.Mesh(heartGeometry(0.26, 0.06, true), std('#e2456a', 0.45));
  lid.scale.set(1.38, 1, 1.38);
  lid.position.y = 0.82;
  g.add(lid);
  const gold = std('#f2cf6a', 0.3, 0.45);
  const rx = new THREE.Mesh(geo('chocoRibbonX', () => new THREE.BoxGeometry(2.5, 0.06, 0.3)), gold);
  rx.position.set(0, 1.23, -0.42);
  g.add(rx);
  const rz = new THREE.Mesh(geo('chocoRibbonZ', () => new THREE.BoxGeometry(0.3, 0.06, 1.8)), gold);
  rz.position.set(0, 1.235, 0.38);
  g.add(rz);
  const loop = geo('chocoBow', () => new THREE.TorusGeometry(0.3, 0.09, 8, 16));
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(loop, gold);
    l.position.set(s * 0.3, 1.5, -0.42);
    l.rotation.set(0, Math.PI / 2, s * 0.6);
    g.add(l);
  }
  return g;
}

function buildRose() {
  const g = new THREE.Group();
  const vase = new THREE.Mesh(lathe('roseVase', [[0, 0], [0.55, 0], [0.72, 0.45], [0.62, 1.25], [0.38, 1.7], [0.42, 1.95], [0.5, 2.02]], 24), std('#f3f1ec', 0.3, 0.05, { side: THREE.DoubleSide }));
  g.add(vase);
  const stemMat = std('#3f7a3a', 0.8);
  const leafMat = std('#4f9a45', 0.75);
  const red = std('#d0213f', 0.55);
  const dark = std('#a3122e', 0.6);
  const headGeo = geo('roseHead', () => new THREE.SphereGeometry(0.32, 14, 10));
  const petalGeo = geo('rosePetal', () => new THREE.TorusGeometry(0.28, 0.11, 6, 14));
  const leafGeo = geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6));
  const rnd = seeded(214);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.4;
    const lean = i === 0 ? 0 : 0.3 + rnd() * 0.14;
    const len = 1.5 + rnd() * 0.45;
    const from = V3(0, 1.85, 0);
    const tip = V3(Math.cos(a) * Math.sin(lean) * len, 1.85 + Math.cos(lean) * len, Math.sin(a) * Math.sin(lean) * len);
    g.add(rod(from, tip, 0.045, stemMat));
    const head = new THREE.Mesh(headGeo, red);
    head.position.copy(tip).addScaledVector(_up, 0.12);
    g.add(head);
    const petal = new THREE.Mesh(petalGeo, dark);
    petal.position.copy(tip).addScaledVector(_up, 0.02);
    petal.rotation.x = Math.PI / 2 + Math.sin(a) * lean * 0.8;
    petal.rotation.y = -Math.cos(a) * lean * 0.8;
    g.add(petal);
    if (i % 2 === 0) {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(0.34, 0.06, 0.16);
      leaf.position.copy(from).lerp(tip, 0.55);
      leaf.rotation.set(0.3, a, 0.5);
      g.add(leaf);
    }
  }
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 입학: 벚꽃나무·튤립 화단
// ───────────────────────────────────────────────────────────────────────────

function buildBlossom() {
  const g = new THREE.Group();
  const bark = std('#5a3a2b', 0.9);
  const trunk = new THREE.Mesh(geo('blossomTrunk', () => new THREE.CylinderGeometry(0.36, 0.56, 3.4, 10)), bark);
  trunk.position.y = 1.7;
  g.add(trunk);
  g.add(rod(V3(0, 2.8, 0), V3(1.6, 4.5, 0.5), 0.17, bark));
  g.add(rod(V3(0, 3.0, 0), V3(-1.5, 4.6, -0.4), 0.17, bark));
  g.add(rod(V3(0, 3.2, 0), V3(0.3, 5.6, -1.1), 0.15, bark));
  foliage(g, [
    [0, 5.3, 0, 2.3], [1.8, 4.7, 0.6, 1.7], [-1.7, 4.8, -0.4, 1.8], [0.5, 6.5, -0.9, 1.6], [-0.6, 6.2, 1.1, 1.5],
    [1.2, 5.7, -1.6, 1.4], [-1.4, 5.6, 1.6, 1.3], [0.2, 4.3, 1.9, 1.3], [-0.3, 4.2, -1.9, 1.3],
  ], ['#f7c1d2', '#f4abc2', '#fbd6e2', '#f2a0ba']);
  const carpet = new THREE.Mesh(geo('blossomCarpet', () => new THREE.CircleGeometry(3.8, 32)), new THREE.MeshStandardMaterial({ color: '#f7c6d6', roughness: 0.95, transparent: true, opacity: 0.8, depthWrite: false }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.y = 0.05;
  carpet.userData.noShadow = true;
  g.add(carpet);
  return g;
}

function buildTulip() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(geo('tulipBox', () => new THREE.BoxGeometry(4.6, 0.8, 1.5)), std('#9b6b40', 0.85));
  box.position.y = 0.4;
  g.add(box);
  const soil = new THREE.Mesh(geo('tulipSoil', () => new THREE.BoxGeometry(4.36, 0.06, 1.26)), std('#5a3e2c', 1));
  soil.position.y = 0.8;
  g.add(soil);
  const cup = lathe('tulipCup', [[0, 0], [0.17, 0.04], [0.28, 0.2], [0.28, 0.42], [0.22, 0.6]], 12);
  const stemMat = std('#3f8a3c', 0.8);
  const leafMat = std('#4f9a45', 0.75);
  const leafGeo = geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6));
  const colors = ['#e8403c', '#ffd23f', '#ff7fb0', '#ffffff', '#a35bd6', '#ff8a2a'];
  const rnd = seeded(305);
  let k = 0;
  for (const row of [-0.33, 0.33]) {
    for (let c = 0; c < 6; c++) {
      const x = -1.85 + c * 0.74 + (row > 0 ? 0.3 : 0);
      const h = 1.0 + rnd() * 0.35;
      g.add(rod(V3(x, 0.8, row), V3(x, 0.8 + h, row), 0.05, stemMat));
      const flower = new THREE.Mesh(cup, std(colors[k % colors.length], 0.55, 0, { side: THREE.DoubleSide }));
      flower.position.set(x, 0.78 + h, row);
      g.add(flower);
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.scale.set(0.1, 0.42, 0.2);
      leaf.position.set(x + 0.12, 1.15, row);
      leaf.rotation.z = -0.35;
      g.add(leaf);
      k++;
    }
  }
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 어린이날: 바람개비·무지개 아치·열기구
// ───────────────────────────────────────────────────────────────────────────

function buildPinwheel() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(geo('pinPole', () => new THREE.CylinderGeometry(0.08, 0.1, 5.0, 8)), std('#f2f2f2', 0.5));
  pole.position.y = 2.5;
  g.add(pole);
  const rotor = new THREE.Group();
  rotor.position.set(0, 4.85, 0.18);
  g.add(rotor);
  const bladeGeo = geo('pinBlade', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.12, 1.5);
    s.quadraticCurveTo(0.95, 1.3, 1.3, 0.55);
    s.lineTo(0, 0);
    return new THREE.ShapeGeometry(s, 8);
  });
  ['#ef4b4b', '#f6c23b', '#3c9ee6', '#53c27a'].forEach((c, i) => {
    const holder = new THREE.Group();
    holder.rotation.z = (i * Math.PI) / 2;
    rotor.add(holder);
    const b = new THREE.Mesh(bladeGeo, std(c, 0.6, 0, { side: THREE.DoubleSide }));
    b.rotation.y = 0.35;
    b.userData.noShadow = true;
    holder.add(b);
  });
  const hub = new THREE.Mesh(geo('pinHub', () => new THREE.SphereGeometry(0.17, 10, 8)), std('#ffd23f', 0.4));
  hub.userData.noShadow = true;
  rotor.add(hub);
  const ph = Math.random() * 6;
  g.userData.tick = (t) => { rotor.rotation.z = -(t * 2.4 + ph); };
  return g;
}

function buildRainbow() {
  const g = new THREE.Group();
  ['#ef4b4b', '#f5903a', '#f6d13b', '#53c27a', '#3c9ee6', '#3f5fd1', '#8a52d1'].forEach((c, i) => {
    const R = 6.2 - i * 0.48;
    g.add(new THREE.Mesh(geo(`rainbow${i}`, () => new THREE.TorusGeometry(R, 0.26, 8, 56, Math.PI)), glow(c, { day: 0.16, night: 1.1 })));
  });
  const cloud = std('#ffffff', 0.9);
  const sGeo = geo('sphere24', () => new THREE.SphereGeometry(1, 24, 16));
  for (const side of [-1, 1]) {
    for (const [x, y, z, r] of [[0, 0.55, 0, 1.15], [0.95, 0.4, 0.3, 0.85], [-0.95, 0.45, -0.2, 0.9], [0.2, 1.25, 0.1, 0.8], [0, 0.4, 0.9, 0.75]]) {
      const m = new THREE.Mesh(sGeo, cloud);
      m.position.set(side * 4.75 + x, y, z);
      m.scale.setScalar(r);
      g.add(m);
    }
  }
  return g;
}

function buildHotair() {
  const g = new THREE.Group();
  const stake = new THREE.Mesh(geo('kiteStake', () => new THREE.CylinderGeometry(0.08, 0.1, 1.0, 8)), std('#6e4527', 0.85));
  stake.position.y = 0.5;
  g.add(stake);
  const float = new THREE.Group();
  g.add(float);
  const stripes = tex('hotairStripes', 512, 8, (ctx, w, h) => {
    const cs = ['#ef4b4b', '#f6d13b', '#3c9ee6', '#ffffff', '#53c27a', '#f5903a', '#8a52d1', '#ffffff'];
    cs.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect((i * w) / cs.length, 0, w / cs.length + 1, h); });
  });
  const env = new THREE.Mesh(
    lathe('hotairEnv', [[0.75, 0], [1.4, 0.6], [2.5, 1.7], [3.15, 3.1], [3.25, 4.1], [2.95, 5.3], [2.2, 6.3], [1.1, 6.95], [0, 7.15]], 32),
    new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6, side: THREE.DoubleSide }),
  );
  env.position.y = 9.5;
  float.add(env);
  const basket = new THREE.Mesh(geo('hotairBasket', () => new THREE.BoxGeometry(1.5, 1.0, 1.5)), std('#a0703f', 0.9));
  basket.position.y = 7.3;
  float.add(basket);
  const pts = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pts.push(sx * 0.7, 7.8, sz * 0.7, sx * 0.53, 9.5, sz * 0.53);
  pts.push(0, -6.5, 0, 0, 6.8, 0); // 땅에 묶은 줄 (출렁임만큼 여유)
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lm = new THREE.LineBasicMaterial({ color: '#6d737a' });
  float.add(new THREE.LineSegments(lg, lm));
  const ph = Math.random() * Math.PI * 2;
  g.userData.tick = (t) => {
    float.position.y = Math.sin(t * 0.8 + ph) * 0.35;
    float.rotation.y = Math.sin(t * 0.3 + ph) * 0.15;
  };
  g.userData.disposables = [lg, lm];
  g.userData.noShadowAll = true;
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 추석: 보름달·감나무·송편 (청사초롱은 설날과 같이 씀)
// ───────────────────────────────────────────────────────────────────────────

function buildMoon() {
  const g = new THREE.Group();
  const moon = new THREE.Mesh(geo('moonBody', () => new THREE.SphereGeometry(4.2, 36, 24)), glow('#ffe7a8', { day: 0.45, night: 0.5 }));
  moon.position.y = 30; // 클릭한 곳 위 하늘에 뜸
  g.add(moon);
  const crater = glow('#dcb763', { day: 0.3, night: 0.32 });
  const sGeo = geo('sphere24', () => new THREE.SphereGeometry(1, 24, 16));
  const rnd = seeded(915);
  for (let i = 0; i < 8; i++) {
    const d = V3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    const r = 0.6 + rnd() * 0.6;
    const m = new THREE.Mesh(sGeo, crater);
    m.scale.setScalar(r);
    m.position.copy(d).multiplyScalar(4.2 - r * 0.8).add(moon.position);
    g.add(m);
  }
  g.userData.noShadowAll = true;
  return g;
}

function buildPersimmon() {
  const g = new THREE.Group();
  const bark = std('#4a3424', 0.9);
  const trunk = new THREE.Mesh(geo('persTrunk', () => new THREE.CylinderGeometry(0.32, 0.5, 3.0, 10)), bark);
  trunk.position.y = 1.5;
  g.add(trunk);
  g.add(rod(V3(0, 2.6, 0), V3(1.6, 4.6, 0.4), 0.16, bark));
  g.add(rod(V3(0, 2.8, 0), V3(-1.5, 4.8, -0.6), 0.16, bark));
  g.add(rod(V3(0, 3.0, 0), V3(0.3, 5.7, -1.1), 0.14, bark));
  const blobs = [[0, 5.4, 0, 2.0], [1.7, 4.9, 0.6, 1.5], [-1.6, 5.0, -0.5, 1.6], [0.4, 6.3, -0.8, 1.3], [-0.5, 5.9, 1.2, 1.3], [1.0, 4.4, -1.4, 1.2]];
  foliage(g, blobs, ['#7f8f3c', '#a3843a', '#8d9a45', '#b08a38']);
  const fruit = std('#f27a1d', 0.35);
  const fGeo = geo('persFruit', () => new THREE.SphereGeometry(0.3, 12, 10));
  const rnd = seeded(1003);
  for (let i = 0; i < 24; i++) {
    const [x, y, z, r] = blobs[i % blobs.length];
    const d = V3(rnd() - 0.5, rnd() * 0.9 - 0.3, rnd() - 0.5).normalize();
    const m = new THREE.Mesh(fGeo, fruit);
    m.position.set(x, y, z).addScaledVector(d, r * 0.98);
    m.scale.set(1, 0.85, 1);
    g.add(m);
  }
  return g;
}

function buildSongpyeon() {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(lathe('songPlate', [[0, 0.02], [1.5, 0.02], [1.85, 0.14], [2.05, 0.3], [2.1, 0.34]], 32), std('#b9d6c2', 0.35, 0.05, { side: THREE.DoubleSide }));
  g.add(plate);
  const foot = new THREE.Mesh(geo('songFoot', () => new THREE.CylinderGeometry(1.1, 1.2, 0.1, 24)), std('#a9c8b2', 0.4));
  foot.position.y = -0.03;
  g.add(foot);
  const pine = std('#2f5a2c', 0.8);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.add(rod(V3(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3), V3(Math.cos(a + 0.2) * 1.6, 0.16, Math.sin(a + 0.2) * 1.6), 0.025, pine, 4));
  }
  const colors = ['#f6f2e7', '#f3c3ce', '#a8c98c', '#f2dc8c', '#dcc0ea'];
  const sGeo = geo('sphere24', () => new THREE.SphereGeometry(1, 24, 16));
  const spots = [];
  for (let i = 0; i < 7; i++) spots.push([Math.cos((i / 7) * Math.PI * 2) * 1.15, Math.sin((i / 7) * Math.PI * 2) * 1.15, (i / 7) * Math.PI * 2 + 1.2]);
  spots.push([0.25, 0.2, 0.4], [-0.35, 0.1, 2.1], [0.05, -0.4, 1.0]);
  spots.forEach(([x, z, rot], i) => {
    const m = new THREE.Mesh(sGeo, std(colors[i % colors.length], 0.7));
    m.scale.set(0.5, 0.3, 0.31);
    m.position.set(x, 0.36 + (Math.abs(x) + Math.abs(z) < 0.6 ? 0.18 : 0), z);
    m.rotation.y = rot;
    g.add(m);
  });
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 할로윈: 호박 등불·유령·박쥐 떼·마녀 모자
// ───────────────────────────────────────────────────────────────────────────

function buildPumpkin() {
  const g = new THREE.Group();
  const shape = geo('pumpkinShape', () => {
    const sg = new THREE.SphereGeometry(1, 40, 24);
    const p = sg.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const s = 1 + 0.06 * Math.cos(10 * Math.atan2(v.z, v.x));
      p.setXYZ(i, v.x * s, v.y * 0.8, v.z * s);
    }
    sg.computeVertexNormals();
    return sg;
  });
  const A = 1.7;
  const C = V3(0, A * 0.8, 0);
  const body = new THREE.Mesh(shape, std('#f07a1e', 0.55));
  body.scale.setScalar(A);
  body.position.copy(C);
  g.add(body);
  const stem = new THREE.Mesh(geo('pumpkinStem', () => new THREE.CylinderGeometry(0.15, 0.24, 0.62, 8)), std('#5b6b2a', 0.8));
  stem.position.set(0.05, A * 1.6 + 0.2, 0);
  stem.rotation.z = -0.25;
  g.add(stem);
  // 얼굴: 몸통 겉면 위치·방향에 맞춰 붙이는 빛나는 조각
  const face = glow('#ffb03a', { day: 0.6, night: 2.8 });
  const put = (mesh, xr, yr) => {
    const zr = Math.sqrt(Math.max(0, 1 - xr * xr - yr * yr));
    const p = V3(xr * A * 1.04, yr * A * 0.8, zr * A * 1.04).add(C);
    const n = V3(xr / A, yr / (A * 0.8), zr / A).normalize();
    mesh.position.copy(p);
    mesh.lookAt(p.clone().add(n));
    g.add(mesh);
  };
  const tri = geo('pumpkinEye', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.32, -0.2); s.lineTo(0.32, -0.2); s.lineTo(0, 0.3); s.lineTo(-0.32, -0.2);
    return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false });
  });
  put(new THREE.Mesh(tri, face), -0.33, 0.3);
  put(new THREE.Mesh(tri, face), 0.33, 0.3);
  const nose = new THREE.Mesh(tri, face);
  nose.scale.setScalar(0.5);
  put(nose, 0, 0.02);
  const tooth = geo('pumpkinTooth', () => new THREE.BoxGeometry(0.24, 0.22, 0.1));
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) / 2.5;
    const m = new THREE.Mesh(tooth, face);
    m.scale.y = i % 2 === 0 ? 1 : 0.7;
    put(m, u * 0.42, -0.3 + u * u * 0.12);
  }
  const pool = lightPool(3.6, '#ff9a3c', 0.55);
  g.add(pool);
  return g;
}

function buildGhost() {
  const g = new THREE.Group();
  const bodyGeo = geo('ghostBody', () => {
    const lg = new THREE.LatheGeometry([[1.6, 0.08], [1.45, 0.55], [1.32, 1.2], [1.25, 1.9], [1.18, 2.5], [0.95, 2.95], [0.55, 3.22], [0, 3.3]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
    const p = lg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < 0.1) p.setY(i, p.getY(i) + 0.18 * Math.sin(7 * Math.atan2(p.getZ(i), p.getX(i))));
    }
    lg.computeVertexNormals();
    return lg;
  });
  const float = new THREE.Group();
  float.position.y = 0.9;
  g.add(float);
  float.add(new THREE.Mesh(bodyGeo, glow('#eef2fb', { day: 0.1, night: 0.28, side: THREE.DoubleSide })));
  const black = std('#1d1f26', 0.5);
  const sGeo = geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6));
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(sGeo, black);
    eye.scale.set(0.16, 0.25, 0.08);
    eye.position.set(s * 0.38, 2.55, 1.1);
    float.add(eye);
  }
  const mouth = new THREE.Mesh(sGeo, black);
  mouth.scale.set(0.22, 0.3, 0.08);
  mouth.position.set(0, 2.0, 1.24);
  float.add(mouth);
  const ph = Math.random() * Math.PI * 2;
  g.userData.tick = (t) => {
    float.position.y = 0.9 + Math.sin(t * 1.1 + ph) * 0.35;
    float.rotation.z = Math.sin(t * 0.8 + ph) * 0.05;
  };
  g.userData.noShadowAll = true;
  return g;
}

function batMesh() {
  const b = new THREE.Group();
  const dark = std('#2b2433', 0.7);
  const body = new THREE.Mesh(geo('batBody', () => new THREE.SphereGeometry(0.32, 10, 8)), dark);
  body.scale.set(1.25, 0.9, 0.9);
  b.add(body);
  const head = new THREE.Mesh(geo('batHead', () => new THREE.SphereGeometry(0.22, 10, 8)), dark);
  head.position.set(0.42, 0.08, 0);
  b.add(head);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(geo('batEar', () => new THREE.ConeGeometry(0.07, 0.2, 6)), dark);
    ear.position.set(0.44, 0.32, s * 0.1);
    b.add(ear);
  }
  const wingGeo = geo('batWing', () => {
    const s = new THREE.Shape();
    s.moveTo(0.25, 0);
    s.lineTo(0.45, 1.7);
    s.quadraticCurveTo(0.2, 1.3, -0.05, 1.45);
    s.quadraticCurveTo(-0.05, 1.0, -0.3, 0.95);
    s.quadraticCurveTo(-0.15, 0.5, -0.35, 0.3);
    s.lineTo(-0.3, 0);
    s.lineTo(0.25, 0);
    const wg = new THREE.ShapeGeometry(s, 6);
    wg.rotateX(Math.PI / 2);
    return wg;
  });
  const wingMat = std('#3a3045', 0.7, 0, { side: THREE.DoubleSide });
  const left = new THREE.Mesh(wingGeo, wingMat);
  const right = new THREE.Mesh(wingGeo, wingMat);
  right.scale.z = -1;
  b.add(left, right);
  b.userData.wings = [left, right];
  return b;
}

function buildBats() {
  const g = new THREE.Group();
  const bats = [];
  const rnd = seeded(1031);
  for (let i = 0; i < 6; i++) {
    const bat = batMesh();
    bat.scale.setScalar(1.5);
    g.add(bat);
    bats.push({ bat, r: 3.5 + rnd() * 3.5, h: 11 + rnd() * 5, sp: 0.5 + rnd() * 0.35, ph: (i / 6) * Math.PI * 2, fl: rnd() * 6 });
  }
  const place = (t) => {
    for (const o of bats) {
      const a = t * o.sp + o.ph;
      o.bat.position.set(Math.cos(a) * o.r, o.h + Math.sin(t * 1.3 + o.ph) * 0.6, Math.sin(a) * o.r);
      o.bat.rotation.y = -(a + Math.PI / 2);
      const f = Math.sin(t * 9 + o.fl) * 0.7;
      o.bat.userData.wings[0].rotation.x = -f;
      o.bat.userData.wings[1].rotation.x = f;
    }
  };
  place(0);
  g.userData.tick = place;
  g.userData.noShadowAll = true;
  return g;
}

function buildWitchHatMesh(radius) {
  const hat = new THREE.Group();
  const r = radius * 0.78;
  const path = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(0, r * 0.9, 0), V3(r * 0.12, r * 1.75, 0), V3(r * 0.42, r * 2.35, 0), V3(r * 0.88, r * 2.42, 0)]);
  const rings = 28;
  const slices = 32;
  const frames = path.computeFrenetFrames(rings, false);
  const positions = [];
  const indices = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const center = path.getPointAt(t);
    const rr = r * Math.pow(1 - t, 1.05);
    for (let j = 0; j <= slices; j++) {
      const angle = (j / slices) * Math.PI * 2;
      const p = center.clone().addScaledVector(frames.normals[i], Math.cos(angle) * rr).addScaledVector(frames.binormals[i], Math.sin(angle) * rr);
      positions.push(p.x, p.y, p.z);
      if (i < rings && j < slices) {
        const a = i * (slices + 1) + j;
        const b = a + slices + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cg.setIndex(indices);
  cg.computeVertexNormals();
  const felt = std('#2c2438', 0.85, 0, { side: THREE.DoubleSide });
  hat.add(new THREE.Mesh(cg, felt));
  const brimGeo = new THREE.CylinderGeometry(radius * 1.5, radius * 1.5, radius * 0.07, 48);
  const brim = new THREE.Mesh(brimGeo, felt);
  brim.position.y = radius * 0.035;
  hat.add(brim);
  const bandGeo = new THREE.CylinderGeometry(r * 0.93, r * 1.01, r * 0.3, 32);
  const band = new THREE.Mesh(bandGeo, std('#7b3fb0', 0.6));
  band.position.y = r * 0.2;
  hat.add(band);
  const buckleGeo = new THREE.BoxGeometry(r * 0.42, r * 0.32, r * 0.06);
  const buckle = new THREE.Mesh(buckleGeo, std('#e3b341', 0.3, 0.6));
  buckle.position.set(0, r * 0.2, r * 0.99);
  hat.add(buckle);
  hat.userData.disposables = [cg, brimGeo, bandGeo, buckleGeo];
  return hat;
}

function buildWitchHat(rec, ctx) {
  const b = ctx.building(rec.buildingId);
  if (!b) return new THREE.Group();
  const radius = hatRadiusFor(b);
  const hat = buildWitchHatMesh(radius);
  const d = b.data;
  const offZ = d.roofFootprint ? d.roofFootprint.offsetZ : (d.iacfFacade?.setbacks ? d.iacfFacade.setbacks.at(-1) / 2 : 0);
  hat.position.set(d.x, roofTopY(b), d.z + offZ);
  hat.rotation.y = rec.rotY || 0;
  return hat;
}

// ───────────────────────────────────────────────────────────────────────────
// 졸업: 학사모(건물 지붕) · 졸업장 두루마리 · 꽃다발

// 학사모: 머리에 쓰는 둥근 통 + 위의 네모 판 + 가운데 버튼에서 판 모서리로 늘어진 금색 술
function buildGradCapMesh(radius) {
  const hat = new THREE.Group();
  const black = std('#1d1d24', 0.75);
  const r = radius * 0.82;
  const crownGeo = new THREE.CylinderGeometry(r, r * 1.04, r * 0.62, 40, 1, true);
  const crown = new THREE.Mesh(crownGeo, std('#1d1d24', 0.75, 0, { side: THREE.DoubleSide }));
  crown.position.y = r * 0.31;
  hat.add(crown);
  const side = r * 2.7;
  const boardGeo = new THREE.BoxGeometry(side, r * 0.1, side);
  const board = new THREE.Mesh(boardGeo, black);
  board.position.y = r * 0.66;
  board.rotation.y = Math.PI / 4;
  hat.add(board);
  const gold = std('#d8a73a', 0.35, 0.55);
  const btnGeo = new THREE.CylinderGeometry(r * 0.1, r * 0.1, r * 0.06, 16);
  const btn = new THREE.Mesh(btnGeo, gold);
  btn.position.y = r * 0.74;
  hat.add(btn);
  // 술: 버튼 → 판 모서리(+x 쪽 꼭짓점) → 아래로 늘어짐
  const corner = side / Math.SQRT2;
  const cordPts = [V3(0, r * 0.74, 0), V3(corner * 0.55, r * 0.74, 0), V3(corner * 0.97, r * 0.72, 0), V3(corner * 1.0, r * 0.4, 0), V3(corner * 1.0, r * 0.05, 0)];
  const cordGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 24, r * 0.025, 6, false);
  hat.add(new THREE.Mesh(cordGeo, gold));
  const tasselGeo = new THREE.ConeGeometry(r * 0.12, r * 0.42, 12);
  const tassel = new THREE.Mesh(tasselGeo, gold);
  tassel.position.set(corner, -r * 0.14, 0);
  hat.add(tassel);
  hat.userData.disposables = [crownGeo, boardGeo, btnGeo, cordGeo, tasselGeo];
  return hat;
}

function buildGradCap(rec, ctx) {
  const b = ctx.building(rec.buildingId);
  if (!b) return new THREE.Group();
  const radius = hatRadiusFor(b);
  const hat = buildGradCapMesh(radius);
  const d = b.data;
  const offZ = d.roofFootprint ? d.roofFootprint.offsetZ : (d.iacfFacade?.setbacks ? d.iacfFacade.setbacks.at(-1) / 2 : 0);
  hat.position.set(d.x, roofTopY(b), d.z + offZ);
  hat.rotation.y = rec.rotY || 0;
  return hat;
}

// 졸업장: 땅에 눕힌 큰 두루마리(끝은 말린 단면) + 가운데 빨간 띠와 리본
function buildDiploma() {
  const g = new THREE.Group();
  const R = 0.42;
  const L = 3.6;
  const paper = std('#f4ecd6', 0.8);
  const roll = new THREE.Mesh(geo('diplomaRoll', () => new THREE.CylinderGeometry(R, R, L, 28, 1, true)), std('#f4ecd6', 0.8, 0, { side: THREE.DoubleSide }));
  roll.rotation.z = Math.PI / 2;
  roll.position.y = R;
  g.add(roll);
  // 끝 단면: 말린 종이 결(겹 고리)
  const ringMat = std('#d9cba6', 0.85);
  for (const sx of [-1, 1]) {
    const cap = new THREE.Mesh(geo('diplomaCap', () => new THREE.CircleGeometry(R, 28)), paper);
    cap.position.set((sx * L) / 2, R, 0);
    cap.rotation.y = (sx * Math.PI) / 2;
    g.add(cap);
    for (const rr of [0.3, 0.19, 0.09]) {
      const ring = new THREE.Mesh(geo(`diplomaRing${rr}`, () => new THREE.TorusGeometry(rr * (R / 0.42), 0.012, 4, 28)), ringMat);
      ring.position.set((sx * L) / 2 + sx * 0.005, R, 0);
      ring.rotation.y = Math.PI / 2;
      g.add(ring);
    }
  }
  const red = std('#b8203a', 0.55);
  const band = new THREE.Mesh(geo('diplomaBand', () => new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.3, 28)), red);
  band.rotation.z = Math.PI / 2;
  band.position.y = R;
  g.add(band);
  const loopGeo = geo('diplomaLoop', () => new THREE.TorusGeometry(0.26, 0.07, 8, 18));
  for (const sz of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeo, red);
    loop.position.set(0, R * 2 + 0.12, sz * 0.24);
    loop.rotation.set(0, Math.PI / 2, sz * 0.5);
    loop.scale.set(1, 0.65, 1);
    g.add(loop);
  }
  const knot = new THREE.Mesh(geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6)), red);
  knot.scale.setScalar(0.11);
  knot.position.set(0, R * 2 + 0.06, 0);
  g.add(knot);
  for (const sz of [-1, 1]) {
    const tail = new THREE.Mesh(geo('diplomaTail', () => new THREE.BoxGeometry(0.14, 0.03, 0.7)), red);
    tail.position.set(0, R * 0.9, sz * 0.5);
    tail.rotation.x = sz * -1.05;
    g.add(tail);
  }
  return g;
}

// 꽃다발: 갈색 포장지 고깔(아래가 좁음) + 분홍·흰·살구색 꽃송이 + 잎 + 가운데 리본
function buildBouquet() {
  const g = new THREE.Group();
  const kraft = std('#c9a374', 0.85, 0, { side: THREE.DoubleSide });
  const wrap = new THREE.Mesh(lathe('bouquetWrap', [[0.18, 0], [0.26, 0.2], [0.7, 1.4], [1.15, 2.35], [1.28, 2.5]], 9), kraft);
  wrap.rotation.y = 0.2;
  g.add(wrap);
  const base = new THREE.Mesh(geo('bouquetBase', () => new THREE.CylinderGeometry(0.2, 0.24, 0.06, 16)), std('#a9835a', 0.9));
  base.position.y = 0.03;
  g.add(base);
  const leaf = std('#5d8f4e', 0.75);
  const cols = ['#f3a6b8', '#ffffff', '#f6c39b', '#e7809b', '#fbe3e8'];
  const head = geo('bouquetHead', () => new THREE.SphereGeometry(0.3, 14, 10));
  const petal = geo('bouquetPetal', () => new THREE.TorusGeometry(0.24, 0.1, 6, 14));
  const leafGeo = geo('sphere8', () => new THREE.SphereGeometry(1, 8, 6));
  const rnd = seeded(318);
  for (let i = 0; i < 15; i++) {
    const a = rnd() * Math.PI * 2;
    const rr = Math.sqrt(rnd()) * 0.85;
    const y = 2.55 + (0.85 - rr) * 0.45 + rnd() * 0.12;
    const m = std(cols[i % cols.length], 0.6);
    const h = new THREE.Mesh(head, m);
    h.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
    g.add(h);
    const p = new THREE.Mesh(petal, m);
    p.position.copy(h.position).addScaledVector(_up, -0.06);
    p.rotation.x = Math.PI / 2 + Math.sin(a) * rr * 0.5;
    p.rotation.y = -Math.cos(a) * rr * 0.5;
    g.add(p);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rnd() * 0.3;
    const l = new THREE.Mesh(leafGeo, leaf);
    l.scale.set(0.42, 0.07, 0.2);
    l.position.set(Math.cos(a) * 1.0, 2.45, Math.sin(a) * 1.0);
    l.rotation.set(0, -a, 0.45);
    g.add(l);
  }
  const ribbon = std('#e25d7e', 0.5);
  const band = new THREE.Mesh(geo('bouquetBand', () => new THREE.TorusGeometry(0.42, 0.06, 6, 24)), ribbon);
  band.position.y = 0.95;
  band.rotation.x = Math.PI / 2;
  g.add(band);
  for (const sx of [-1, 1]) {
    const loop = new THREE.Mesh(geo('bouquetLoop', () => new THREE.TorusGeometry(0.2, 0.055, 8, 16)), ribbon);
    loop.position.set(sx * 0.2, 1.0, 0.45);
    loop.rotation.set(0, 0, sx * 0.6);
    loop.scale.set(1, 0.6, 1);
    g.add(loop);
  }
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 기록 → 3D 장식
// rec = { id, type, pos:[x,y,z], rotY, scale, buildingId, text, giftColor, balloonSet, lightScheme, bannerColor }
// ctx = { building(id) → 캠퍼스 건물 제어 객체, flagTexture }
// ───────────────────────────────────────────────────────────────────────────

export function buildItem(rec, ctx) {
  let obj;
  switch (rec.type) {
    case 'tree': obj = buildTree(rec); break;
    case 'snowman': obj = buildSnowman(rec); break;
    case 'gift': obj = buildGift(rec); break;
    case 'balloons': obj = buildBalloons(rec); break;
    case 'lamp': obj = buildLamp(rec); break;
    case 'flag': obj = buildFlag(rec, ctx); break;
    case 'hat': obj = buildHat(rec, ctx); break;
    case 'lights': obj = buildLights(rec, ctx); break;
    case 'banner': obj = buildBanner(rec); break;
    case 'wreath': obj = buildWreath(rec); break;
    case 'lantern': obj = buildLantern(rec); break;
    case 'pouch': obj = buildPouch(rec); break;
    case 'kite': obj = buildKite(rec); break;
    case 'heart': obj = buildHeart(rec); break;
    case 'choco': obj = buildChoco(rec); break;
    case 'rose': obj = buildRose(rec); break;
    case 'blossom': obj = buildBlossom(rec); break;
    case 'tulip': obj = buildTulip(rec); break;
    case 'pinwheel': obj = buildPinwheel(rec); break;
    case 'rainbow': obj = buildRainbow(rec); break;
    case 'hotair': obj = buildHotair(rec); break;
    case 'moon': obj = buildMoon(rec); break;
    case 'persimmon': obj = buildPersimmon(rec); break;
    case 'songpyeon': obj = buildSongpyeon(rec); break;
    case 'pumpkin': obj = buildPumpkin(rec); break;
    case 'ghost': obj = buildGhost(rec); break;
    case 'bats': obj = buildBats(rec); break;
    case 'witchhat': obj = buildWitchHat(rec, ctx); break;
    case 'gradcap': obj = buildGradCap(rec, ctx); break;
    case 'diploma': obj = buildDiploma(rec); break;
    case 'bouquet': obj = buildBouquet(rec); break;
    default: obj = new THREE.Group();
  }
  const spec = ITEM_BY_KEY[rec.type];
  if (spec && spec.target !== 'building') {
    obj.position.fromArray(rec.pos || [0, 0, 0]);
    obj.rotation.y = rec.rotY || 0;
    obj.scale.setScalar(rec.scale || 1);
  }
  obj.userData.decorId = rec.id;
  obj.userData.type = rec.type;
  const noShadowAll = obj.userData.noShadowAll;
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !noShadowAll && !o.userData.noShadow;
      o.receiveShadow = !o.userData.noShadow;
    }
    if (o.userData.nightOnly) o.visible = nightMode;
  });
  return obj;
}

export function disposeItem(obj) {
  obj.traverse((o) => {
    for (const d of o.userData.disposables || []) d.dispose?.();
  });
}

// 놓기 전 미리보기용 반투명 사본 (재질은 원본별로 한 번만 복제)
const ghostMats = new WeakMap();
export function toGhost(obj) {
  const conv = (m) => {
    let gm = ghostMats.get(m);
    if (!gm) {
      gm = m.clone();
      gm.transparent = true;
      gm.opacity = 0.55;
      gm.depthWrite = false;
      ghostMats.set(m, gm);
    }
    return gm;
  };
  obj.traverse((o) => {
    if (o.material) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    o.castShadow = false;
    o.receiveShadow = false;
    o.raycast = () => {};
  });
  obj.userData.tick = null;
  return obj;
}

// ───────────────────────────────────────────────────────────────────────────
// 장식 고르기 버튼의 작은 그림 (장식 모형을 그대로 그림)
// ───────────────────────────────────────────────────────────────────────────

// 보이는 부품만으로 잰 범위 (밤에만 보이는 빛 웅덩이·땅에 묶은 줄 때문에 그림이 작아지지 않게)
function visibleBox(root) {
  const bb = new THREE.Box3();
  const tmp = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverseVisible((o) => {
    if (!o.isMesh) return;
    if (o.boundingBox !== undefined) {
      if (o.boundingBox === null) o.computeBoundingBox();
      tmp.copy(o.boundingBox);
    } else {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      tmp.copy(o.geometry.boundingBox);
    }
    bb.union(tmp.applyMatrix4(o.matrixWorld));
  });
  return bb;
}

export function renderThumbnails(flagTexture, size = 128) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(size, size);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4ca, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(-4, 8, 6);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 400);

  // 건물 장식용 작은 가짜 건물
  const dummyB = {
    data: { id: 'thumb', x: 0, z: 0, width: 9, depth: 7, parapetHeight: 0.7, floors: 2 },
    floorGroups: [{ baseY: 0, height: 3.4 }, { baseY: 3.4, height: 3.4 }],
    finalHeight: 6.8,
  };
  const ctx = { building: () => dummyB, flagTexture };
  const box = new THREE.Mesh(new THREE.BoxGeometry(9, 7.5, 7), new THREE.MeshStandardMaterial({ color: '#e6dfcc', roughness: 0.9 }));
  box.position.y = 3.75;

  const out = {};
  const opts = { ...DEFAULT_OPTIONS, text: '축하' };
  for (const item of ITEMS) {
    const obj = buildItem({ id: 't', type: item.key, pos: [0, 0, 0], rotY: 0, scale: 1, buildingId: 'thumb', ...opts }, ctx);
    const holder = new THREE.Group();
    holder.add(obj);
    if (item.target === 'building') holder.add(box);
    obj.traverse((o) => { if (o.userData.nightOnly) o.visible = false; });
    scene.add(holder);
    const bb = visibleBox(holder);
    const c = bb.getCenter(new THREE.Vector3());
    const s = bb.getSize(new THREE.Vector3());
    const dir = item.target === 'wall' ? new THREE.Vector3(0.25, 0.15, 1) : new THREE.Vector3(0.85, 0.55, 1.2);
    // 키 큰 장식(조명 기둥·깃발)도 칸을 채우도록 높이와 가로 중 큰 쪽에 맞춤
    const span = Math.max(s.y, Math.hypot(s.x, s.z) * 0.8);
    const dist = (span / 2) / Math.tan(THREE.MathUtils.degToRad(14)) * 1.18;
    cam.position.copy(c).addScaledVector(dir.normalize(), dist);
    cam.lookAt(c);
    r.render(scene, cam);
    out[item.key] = r.domElement.toDataURL('image/png');
    scene.remove(holder);
    holder.remove(box);
    disposeItem(obj);
  }
  box.geometry.dispose();
  box.material.dispose();
  r.dispose();
  r.forceContextLoss();
  return out;
}

export { hashString };
