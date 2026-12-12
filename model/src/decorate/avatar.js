// 치비 캐릭터 「이수미 교수」 (2026-12-12, 운영자 캐릭터 그림 기준)
// 기준 그림: ref/캐릭터/01_치비_참고그림_20261212.webp(앞·손 인사), 02_8방향_턴어라운드_시트(0°~315°), 03_앞뒤_모습_시트, 04_뒤모습_로고티셔츠
// 캠퍼스 모형과 같은 방식으로 단순 도형을 코드에서 조립 (외부 모델 파일·로더 없음 → 오프라인판 그대로).
// 비율은 턴어라운드 0° 그림에서 잰 값(키 1 기준): 머리 위 1.0 · 눈 0.82 · 턱 0.71 · 깃 0.70 · 티셔츠 끝 0.37 · 바지 끝 0.05,
// 머리카락 폭 약 0.4, 뒤 머리카락 끝 약 0.6. 색은 같은 그림에서 뽑은 값(머리 #431a10 계열, 티셔츠 #2f2b31 등).
// 앞머리는 가운데 조금 오른쪽(보는 쪽) 가르마에서 보는 쪽 왼쪽 아래로 넘김, 안경은 얇은 금색 둥근 테,
// 가슴 엠블럼은 흰 글자 + 주황·파랑 점, 등은 엠블럼 + 「Information and Communication」 + 빨간 줄 + 「ICT Polytech Institute of Korea」
// 좌표: 발바닥 가운데가 원점, 앞(얼굴)이 +Z, 캐릭터 오른쪽이 -X(보는 쪽 왼쪽). height = 실제 키(m)
// v1(구슬 묶음 머리)은 out/avatar/v1/에 보관
import * as THREE from 'three';

export const CHIBI_COLORS = {
  hair: 0x4a1c11,
  hairTop: 0x3f170e,
  hairLock: [0x5b2516, 0x431910, 0x66301d],
  skin: 0xf8d8c6,
  blush: 0xf09a94,
  eye: 0x4a2716,
  eyeDeep: 0x1e0f08,
  lash: 0x24130c,
  mouth: 0xc9606c,
  tee: 0x29262c,
  shirt: 0xf5f2ef,
  pants: 0x393840,
  shoe: 0x141217,
  glasses: 0xbfa985,
};

const mats = new Map();
function mat(color, o = {}) {
  const key = `${color}|${JSON.stringify({ ...o, map: o.map ? o.map.uuid : null })}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({
      color, roughness: o.roughness ?? 0.8, metalness: o.metalness ?? 0, envMapIntensity: o.env ?? 0.5,
      side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true, map: o.map ?? null,
    }));
  }
  return mats.get(key);
}
function mesh(geo, material, name) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  return m;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 납작한 관(머리카락 가닥): 경로 점 pts, 폭 w0→w1, 두께 th. up(p)는 그 자리의 바깥 방향(납작한 면이 향할 쪽)
function flatLock(pts, w0, w1, th, up, segs = 24) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const ring = 8;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const T = curve.getTangentAt(t);
    const N = up(p).sub(T.clone().multiplyScalar(up(p).dot(T))).normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    const w = (w0 + (w1 - w0) * t) * Math.min(1, 0.3 + t / 0.18) * (t > 0.85 ? 1 - (t - 0.85) * 4 : 1);
    for (let k = 0; k < ring; k++) {
      const a = (k / ring) * Math.PI * 2;
      pos.push(...p.clone().addScaledVector(B, Math.cos(a) * w).addScaledVector(N, Math.sin(a) * th * (1 - t * 0.5)).toArray());
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let k = 0; k < ring; k++) {
      const a = i * ring + k;
      const b = i * ring + ((k + 1) % ring);
      idx.push(a, a + ring, b, b, a + ring, b + ring);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// 티셔츠 등·가슴 그림: 몸통 타원(a = 좌우 반지름, b = 앞뒤 반지름)을 따라 휜 판
function curvedDecal(tex, w, h, a, b, side, cx = 0) {
  const g = new THREE.PlaneGeometry(w, h, 16, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + cx;
    const t = Math.min(0.999, Math.abs(x) / a);
    p.setX(i, side > 0 ? x : -x);
    p.setZ(i, side * (b * Math.sqrt(1 - t * t) + 0.003));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(0xffffff, { map: tex, transparent: true, roughness: 0.85, depthWrite: false }));
  m.renderOrder = 1;
  return m;
}

// 학교 엠블럼의 남색 부분만 흰색으로 (검은 티셔츠 위 인쇄, 주황·하늘색 점은 그대로)
function whiteEmblem(img) {
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const [r, gg, b] = [d.data[i], d.data[i + 1], d.data[i + 2]];
    if (d.data[i + 3] > 0 && r < 90 && gg < 110 && b > r + 15) d.data[i] = d.data[i + 1] = d.data[i + 2] = 250;
  }
  g.putImageData(d, 0, 0);
  return c;
}

function teeTextures(emblemImg) {
  const em = whiteEmblem(emblemImg);
  const mk = (w, h, draw) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const front = mk(128, 128, (g) => {
    if (em) g.drawImage(em, 14, 14, 100, (100 * em.height) / em.width);
  });
  const back = mk(512, 300, (g) => {
    if (em) {
      const eh = 112;
      const ew = (eh * em.width) / em.height;
      g.drawImage(em, (512 - ew) / 2, 10, ew, eh);
    }
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = '600 42px Arial, "Helvetica Neue", sans-serif';
    g.fillText('Information and Communication', 256, 180, 492);
    g.fillStyle = '#d23a3a';
    g.fillRect(44, 198, 424, 5);
    g.fillStyle = '#e6e6e6';
    g.font = '500 29px Arial, "Helvetica Neue", sans-serif';
    g.fillText('ICT Polytech Institute of Korea', 256, 244, 460);
  });
  return { front, back };
}

export function buildChibi({ height = 1.7, emblemImg = null, pose = 'idle' } = {}) {
  const C = CHIBI_COLORS;
  const root = new THREE.Group();
  root.name = 'chibi';
  const body = new THREE.Group();
  root.add(body);
  const J = {};

  // ── 다리(나팔바지·구두): 엉덩이 높이 0.40에서 돌아가는 관절
  const HIP = 0.43;
  const legProfile = [[0.0001, -0.4], [0.092, -0.4], [0.093, -0.378], [0.075, -0.29], [0.058, -0.19], [0.058, -0.09], [0.067, 0.0], [0.05, 0.028], [0.0001, 0.032]].map(([r, y]) => new THREE.Vector2(r, y));
  const legGeo = new THREE.LatheGeometry(legProfile, 24);
  const shoeGeo = new THREE.SphereGeometry(1, 20, 12);
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.064, HIP, 0);
    const pants = mesh(legGeo, mat(C.pants, { roughness: 0.92 }));
    pants.scale.z = 0.92;
    leg.add(pants);
    const shoe = mesh(shoeGeo, mat(C.shoe, { roughness: 0.3, env: 0.9 }));
    shoe.scale.set(0.058, 0.04, 0.094);
    shoe.position.set(0, 0.04 - HIP, 0.028);   // 구두 바닥 = 0
    leg.add(shoe);
    body.add(leg);
    J[side < 0 ? 'legR' : 'legL'] = leg;
  }
  const hip = mesh(new THREE.LatheGeometry([[0.0001, 0.37], [0.12, 0.37], [0.132, 0.405], [0.132, 0.46], [0.0001, 0.46]].map(([r, y]) => new THREE.Vector2(r, y)), 24), mat(C.pants, { roughness: 0.92 }));
  hip.scale.z = 0.72;
  body.add(hip);

  // ── 몸통(검은 반팔 티셔츠) — 허리 0.40 관절
  const torso = new THREE.Group();
  torso.position.y = HIP;
  body.add(torso);
  J.torso = torso;
  const teeProfile = [[0.0001, 0.395], [0.155, 0.395], [0.159, 0.415], [0.154, 0.49], [0.15, 0.58], [0.149, 0.63], [0.135, 0.675], [0.09, 0.698], [0.055, 0.708], [0.0001, 0.708]].map(([r, y]) => new THREE.Vector2(r, y - HIP));
  const tee = mesh(new THREE.LatheGeometry(teeProfile, 32), mat(C.tee, { roughness: 0.93 }));
  tee.scale.z = 0.66;
  torso.add(tee);
  const T = teeTextures(emblemImg);
  const chest = curvedDecal(T.front, 0.046, 0.046, 0.149, 0.149 * 0.66, 1, 0.045);
  chest.position.y = 0.625 - HIP;
  torso.add(chest);
  const backPrint = curvedDecal(T.back, 0.2, 0.117, 0.149, 0.149 * 0.66, -1);
  backPrint.position.y = 0.555 - HIP;
  torso.add(backPrint);
  const collar = mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 24), mat(C.shirt));
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1, 0.82, 1);
  collar.position.y = 0.705 - HIP;
  torso.add(collar);
  for (const side of [-1, 1]) {
    const flap = mesh(new THREE.BoxGeometry(0.038, 0.026, 0.006), mat(C.shirt));
    flap.position.set(side * 0.021, 0.698 - HIP, 0.049);
    flap.rotation.set(-0.35, side * 0.25, side * -0.55);
    torso.add(flap);
  }
  const neck = mesh(new THREE.CylinderGeometry(0.031, 0.034, 0.06, 14), mat(C.skin, { roughness: 0.7 }));
  neck.position.y = 0.72 - HIP;
  torso.add(neck);

  // ── 팔: 어깨(반팔 소매) → 흰 긴팔 셔츠 → 손목 접은 소매 → 손
  const handGeo = new THREE.SphereGeometry(1, 16, 10);
  const fingerGeo = new THREE.CapsuleGeometry(0.0068, 0.024, 3, 8);
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.147, 0.655 - HIP, 0);
    torso.add(shoulder);
    const sleeve = mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.1, 16), mat(C.tee, { roughness: 0.93 }));
    sleeve.position.y = -0.04;
    shoulder.add(sleeve);
    shoulder.add(mesh(new THREE.SphereGeometry(0.052, 16, 10), mat(C.tee, { roughness: 0.93 })));
    const upper = mesh(new THREE.CylinderGeometry(0.039, 0.04, 0.12, 14), mat(C.shirt));
    upper.position.y = -0.06;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.115;
    shoulder.add(elbow);
    elbow.add(mesh(new THREE.SphereGeometry(0.04, 12, 8), mat(C.shirt)));
    const fore = mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.11, 14), mat(C.shirt));
    fore.position.y = -0.055;
    elbow.add(fore);
    const cuff = mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.026, 16), mat(C.shirt));
    cuff.position.y = -0.1;
    elbow.add(cuff);
    const wrist = new THREE.Group();
    wrist.position.y = -0.112;
    elbow.add(wrist);
    const hand = new THREE.Group();
    wrist.add(hand);
    const palm = mesh(handGeo, mat(C.skin, { roughness: 0.7 }));
    palm.scale.set(0.031, 0.036, 0.018);
    palm.position.y = -0.03;
    hand.add(palm);
    const fingers = [];
    for (let i = 0; i < 4; i++) {
      const f = mesh(fingerGeo, mat(C.skin, { roughness: 0.7 }));
      f.position.set((i - 1.5) * 0.0145, -0.07, 0);
      f.rotation.z = (i - 1.5) * 0.12;
      hand.add(f);
      fingers.push(f);
    }
    const thumb = mesh(fingerGeo, mat(C.skin, { roughness: 0.7 }));
    thumb.position.set(-side * 0.03, -0.035, 0.008);
    thumb.rotation.z = side * 0.9;
    hand.add(thumb);
    const k = side < 0 ? 'R' : 'L';
    Object.assign(J, { [`shoulder${k}`]: shoulder, [`elbow${k}`]: elbow, [`hand${k}`]: hand, [`fingers${k}`]: fingers, [`thumb${k}`]: thumb });
  }

  // ── 머리: 목 위 0.70 관절, 얼굴 중심 0.845, 반지름 0.14
  const head = new THREE.Group();
  const neckY = 0.705;
  head.position.y = neckY - HIP;
  torso.add(head);
  J.head = head;
  const HC = new THREE.Vector3(0, 0.862 - neckY, 0);
  const R = 0.145;
  const SX = 1.02;
  const SZ = 0.96;
  const skull = mesh(new THREE.SphereGeometry(R, 36, 28), mat(C.skin, { roughness: 0.68 }));
  skull.position.copy(HC);
  skull.scale.set(SX, 1, SZ);
  head.add(skull);
  // 얼굴 위 한 점(u: 좌우 각, v: 위아래 각, 0이면 얼굴 가운데)과 그 자리의 바깥 방향
  const facePt = (u, v, lift = 0) => {
    const d = new THREE.Vector3(Math.sin(u) * Math.cos(v) * SX, Math.sin(v), Math.cos(u) * Math.cos(v) * SZ);
    return { p: HC.clone().addScaledVector(d, R * (1 + lift)), n: d.clone().normalize() };
  };
  const place = (m, u, v, lift) => {
    const { p, n } = facePt(u, v, lift);
    m.position.copy(p);
    m.lookAt(p.clone().add(n));
    head.add(m);
    return m;
  };
  const disc = new THREE.CircleGeometry(1, 32);
  const eyeV = Math.asin(-0.026 / R);
  const goldMat = mat(C.glasses, { metalness: 0.6, roughness: 0.3, env: 1 });
  for (const side of [-1, 1]) {
    const u = side * 0.33;
    const iris = new THREE.Mesh(disc, mat(C.eye, { roughness: 0.35 }));
    iris.scale.set(0.0255, 0.029, 1);
    place(iris, u, eyeV, 0.006);
    const pupil = new THREE.Mesh(disc, mat(C.eyeDeep, { roughness: 0.35 }));
    pupil.scale.set(0.013, 0.0155, 1);
    place(pupil, u, eyeV - 0.012, 0.009);
    const hi = new THREE.Mesh(disc, mat(0xffffff, { roughness: 0.2, env: 0 }));
    hi.scale.set(0.0065, 0.0065, 1);
    place(hi, u - 0.05, eyeV + 0.07, 0.012);
    const hi2 = new THREE.Mesh(disc, mat(0xffffff, { roughness: 0.2, env: 0 }));
    hi2.scale.set(0.003, 0.003, 1);
    place(hi2, u + 0.06, eyeV - 0.07, 0.012);
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0034, 6, 20, Math.PI * 0.86), mat(C.lash));
    place(lash, u, eyeV - 0.012, 0.01);
    lash.rotateZ(Math.PI * 0.07);
    const blush = new THREE.Mesh(disc, mat(C.blush, { transparent: true, opacity: 0.5, roughness: 0.8, depthWrite: false }));
    blush.scale.set(0.022, 0.012, 1);
    place(blush, side * 0.6, Math.asin(-0.07 / R), 0.006);
    // 안경: 눈보다 조금 크게, 얼굴에서 띄움
    const rim = mesh(new THREE.TorusGeometry(0.04, 0.0027, 8, 40), goldMat);
    const { p, n } = facePt(u * 1.04, eyeV + 0.025, 0.13);
    rim.position.copy(p);
    rim.lookAt(p.clone().add(new THREE.Vector3(n.x * 0.3, 0, 1)));
    head.add(rim);
    const t0 = facePt(side * 0.68, eyeV + 0.05, 0.1).p;
    const t1 = facePt(side * 1.5, eyeV + 0.09, 0.05).p;
    const temple = mesh(new THREE.CylinderGeometry(0.0025, 0.0025, t0.distanceTo(t1), 6), goldMat);
    temple.position.copy(t0).add(t1).multiplyScalar(0.5);
    temple.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t1.clone().sub(t0).normalize());
    head.add(temple);
  }
  {
    const a = facePt(-0.1, eyeV + 0.07, 0.13).p;
    const b = facePt(0.1, eyeV + 0.07, 0.13).p;
    const bridge = mesh(new THREE.CylinderGeometry(0.0026, 0.0026, a.distanceTo(b), 6), goldMat);
    bridge.position.copy(a).add(b).multiplyScalar(0.5);
    bridge.rotation.z = Math.PI / 2;
    head.add(bridge);
  }
  const nose = mesh(new THREE.SphereGeometry(0.0078, 10, 8), mat(C.skin, { roughness: 0.68 }));
  place(nose, 0, Math.asin(-0.066 / R), -0.025);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 6, 16, Math.PI * 0.6), mat(C.mouth, { roughness: 0.55 }));
  place(mouth, 0, Math.asin(-0.098 / R), 0.003);
  mouth.rotateZ(Math.PI + Math.PI * 0.2);

  // ── 머리카락 (모두 같은 갈색 계열, 가닥마다 조금씩 다른 색)
  const hairMat = mat(C.hair, { roughness: 0.5, env: 0.7, side: THREE.DoubleSide });
  const capMat = mat(C.hair, { roughness: 0.5, env: 0.7 });
  const topMat = mat(C.hairTop, { roughness: 0.48, env: 0.7 });
  const lockMats = C.hairLock.map((c) => mat(c, { roughness: 0.48, env: 0.7 }));
  // 1) 머리카락 한 겹(후드 모양): 정수리는 한 바퀴 다 덮고, 이마선(0.93) 아래로 내려오며 얼굴 앞 ±54°가 열림.
  //    턴어라운드 그림의 머리 윤곽(높이별 옆·뒤·앞 두께)을 표로 따라 그림. 귀 아래부터 물결·세로 골(가닥), 끝은 말려 올라감.
  //    v1~v4(구슬 묶음·덮개+가닥)는 out/avatar/v1~v4에 보관
  const tab = (rows, y) => {
    if (y >= rows[0][0]) return rows[0][1];
    for (let i = 1; i < rows.length; i++) {
      if (y >= rows[i][0]) {
        const t = (rows[i - 1][0] - y) / (rows[i - 1][0] - rows[i][0]);
        return rows[i - 1][1] + (rows[i][1] - rows[i - 1][1]) * t * t * (3 - 2 * t);
      }
    }
    return rows.at(-1)[1];
  };
  // [높이(몸 좌표), 반지름] — 옆(보는 쪽 좌우), 뒤(등 쪽), 앞(위: 이마 위 / 아래: 턱 아래 어깨 앞). 머리 가운데 z = -0.012
  const top = HC.y + neckY + R;
  const SIDE = [[top + 0.03, 0.0], [top + 0.02, 0.07], [top - 0.01, 0.125], [0.94, 0.158], [0.87, 0.18], [0.8, 0.19], [0.74, 0.2], [0.68, 0.21], [0.62, 0.218], [0.56, 0.212]];
  const BACK = [[top + 0.03, 0.0], [top + 0.02, 0.07], [top - 0.01, 0.13], [0.94, 0.178], [0.88, 0.196], [0.82, 0.192], [0.76, 0.175], [0.7, 0.15], [0.64, 0.142], [0.56, 0.14]];
  const FRONT = [[top + 0.03, 0.0], [top + 0.02, 0.07], [top - 0.01, 0.122], [0.94, 0.148], [0.9, 0.156], [0.8, 0.17], [0.75, 0.17], [0.71, 0.152], [0.67, 0.138], [0.56, 0.136]];
  const yTop = top + 0.03;
  const yEndAt = (phi) => 0.6 + 0.013 * Math.cos(phi * 9) - (Math.abs(Math.sin(phi)) > 0.6 ? 0.012 : 0);
  // 얼굴 앞 열림 각: 이마선 위는 0(다 덮음), 0.93 아래는 54°
  const gapAt = (y) => THREE.MathUtils.degToRad(54) * smooth(0.95, 0.9, y);
  const hairPt = (u, t, lift = 0) => {
    const yEnd = yEndAt(Math.PI);
    const y = yTop - (yTop - yEnd) * t;
    const g = gapAt(y);
    const phi = g + u * (Math.PI * 2 - 2 * g);
    const yE = yEndAt(phi);
    const yy = yTop - (yTop - yE) * t;
    const below = smooth(0.82, 0.72, yy);
    const w = phi + 0.05 * Math.sin(yy * 36 + phi * 3) * below;
    const a = tab(SIDE, yy);
    const bz = Math.cos(w) < 0 ? tab(BACK, yy) : tab(FRONT, yy);
    const ridge = 1 + 0.075 * Math.cos(w * 14 + 1.1 * Math.sin(yy * 30)) ** 2 * below - 0.03 * below;
    const tt = (yTop - yy) / (yTop - yE);
    const tip = tt > 0.84 ? 1 + 0.09 * Math.sin(((tt - 0.84) / 0.16) * Math.PI) : 1;
    const k = ridge * tip;
    const n = new THREE.Vector3(Math.sin(w) * a * k, 0, Math.cos(w) * bz * k);
    if (lift) n.addScaledVector(n.clone().normalize(), lift);
    return new THREE.Vector3(n.x, yy - neckY, n.z - 0.012);
  };
  {
    const nu = 144;
    const nv = 72;
    const pos = [];
    const idx = [];
    for (let j = 0; j <= nv; j++) {
      // 위쪽은 촘촘히(둥근 정수리), 아래는 고르게
      const t = j / nv;
      for (let i = 0; i <= nu; i++) pos.push(...hairPt(i / nu, t).toArray());
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    head.add(mesh(g, hairMat, 'chibi_hair'));
  }
  // 2) 끝 말림: 아래 끝을 따라 작은 둥근 말림 (뒤·옆)
  {
    const curlGeo = new THREE.TorusGeometry(0.016, 0.009, 8, 14);
    const n = 30;
    const im = new THREE.InstancedMesh(curlGeo, lockMats[0], n);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const u = 0.02 + (i / (n - 1)) * 0.96;
      const p = hairPt(u, 0.985, -0.004);
      const out = new THREE.Vector3(p.x, 0, p.z + 0.012).normalize();
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-out.z, 0, out.x));
      m4.compose(p, q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.9 + 0.25 * Math.sin(i * 2.3)));
      im.setMatrixAt(i, m4);
    }
    im.castShadow = true;
    im.name = 'chibi_hair_curls';
    head.add(im);
  }
  // 4) 앞머리: 가르마(보는 쪽 오른쪽 위)에서 보는 쪽 왼쪽 아래로 넓게 넘김 + 양옆 얼굴 감싸는 가닥
  const onHead = (u, v, k) => facePt(u, v, k - 1).p;
  const headOut = (p) => p.clone().sub(HC).normalize();
  const bangs = [
    { uv: [[0.22, 1.15], [0.04, 0.82], [-0.2, 0.52], [-0.44, 0.3], [-0.62, 0.12]], w: [0.05, 0.02], m: topMat },
    { uv: [[0.17, 1.12], [-0.02, 0.76], [-0.2, 0.46], [-0.36, 0.22]], w: [0.046, 0.018], m: capMat },
    { uv: [[0.26, 1.08], [0.12, 0.72], [-0.02, 0.44], [-0.14, 0.26]], w: [0.042, 0.016], m: topMat },
    { uv: [[0.3, 1.04], [0.22, 0.68], [0.12, 0.44], [0.04, 0.32]], w: [0.034, 0.013], m: capMat },
    { uv: [[0.4, 1.0], [0.62, 0.62], [0.76, 0.25], [0.84, -0.12], [0.88, -0.5]], w: [0.04, 0.024], m: capMat },
    { uv: [[-0.34, 1.04], [-0.6, 0.66], [-0.76, 0.3], [-0.84, -0.08], [-0.88, -0.5]], w: [0.04, 0.024], m: capMat },
  ];
  bangs.forEach((b) => {
    const pts = b.uv.map(([u, v], k) => onHead(u, v, 1.075 + 0.014 * (1 - k / b.uv.length)));
    head.add(mesh(flatLock(pts, b.w[0], b.w[1], 0.012, headOut, 28), b.m, 'chibi_bangs'));
  });

  // 키 맞춤: 차렷 자세의 머리 꼭대기가 height가 되도록
  setPose(J, 'idle', { pose: '' });
  body.updateMatrixWorld(true);
  const top = new THREE.Box3().setFromObject(body).max.y;
  body.scale.setScalar(height / top);

  const api = { root, joints: J, pose: 'idle', setPose: (name) => setPose(J, name, api) };
  api.setPose(pose);
  return api;
}

// 자세: idle(서 있기) · wave(오른손 인사, 그림 01) · v(오른손 브이)
export const CHIBI_POSES = ['idle', 'wave', 'v'];
function setPose(J, name, api) {
  ['shoulderR', 'shoulderL', 'elbowR', 'elbowL', 'handR', 'handL', 'head', 'torso', 'legR', 'legL'].forEach((k) => J[k].rotation.set(0, 0, 0));
  for (const k of ['R', 'L']) {
    J[`fingers${k}`].forEach((f, i) => {
      f.rotation.set(0, 0, (i - 1.5) * 0.12);
      f.position.y = -0.07;
    });
  }
  // 기본: 팔을 몸에서 조금 떼고 엄지는 앞
  J.shoulderR.rotation.z = -0.12;
  J.shoulderL.rotation.z = 0.12;
  J.elbowR.rotation.x = -0.12;
  J.elbowL.rotation.x = -0.12;
  J.handR.rotation.y = -Math.PI / 2;
  J.handL.rotation.y = Math.PI / 2;
  if (name === 'wave' || name === 'v') {
    // 오른팔: 위팔은 옆 아래(약 36°), 아래팔은 세워 얼굴 옆으로, 손바닥은 앞
    J.shoulderR.rotation.set(-0.28, 0, -0.62);
    J.elbowR.rotation.set(0, 0, -2.28);
    J.handR.rotation.set(0, 0, 0.1);
    J.head.rotation.z = 0.05;
  }
  if (name === 'v') {
    J.fingersR.forEach((f, i) => {
      if (i === 1 || i === 2) {
        f.rotation.z = i === 1 ? 0.22 : -0.22;
      } else {
        f.rotation.x = 1.6;
        f.position.y = -0.052;
      }
    });
    J.head.rotation.z = -0.05;
  }
  api.pose = name;
}
