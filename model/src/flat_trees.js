// 학교 밖 나무 단순화 공용 모듈 (2026-12-12)
// 운영자 결정 「학교 아닌 다른 곳의 나무는 그냥 초록색이나 평평하게」를 모형 화면(index.html → main.js)과
// 랜딩 렌더(tools/landing_shots.html)에도 적용. 꾸미기 화면(src/decorate/app.js)의 simplifySurroundTrees와 같은 처리:
// 주변 경관(campus.js buildSurroundings) 나무 중 캠퍼스 윤곽(SURROUND_DATA.campus) 밖 나무만
// 한 가지 연초록(#a9c496) 낮은 둔덕(높이 최대 1.6 m)으로 바꾸고 줄기·그림자를 뺌. 캠퍼스 안 나무는 그대로.
// 부르는 쪽에서 주소에 ?trees=full이면 부르지 않아 원래 나무를 보여 줌.
import * as THREE from 'three';
import { SURROUND_DATA } from './campus.js';

export const OUTSIDE_TREE_GREEN = 0xa9c496;

function inPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** root 안의 주변 경관 나무 중 캠퍼스 밖 나무를 둔덕으로 바꾸고, 바꾼 개수를 돌려줌 */
export function simplifySurroundTrees(root) {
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
  // 캠퍼스 밖 인스턴스는 빼고 안쪽 것만 앞으로 당겨 개수를 줄임 (onOut: 뺀 나무의 자리·크기, 월드 좌표)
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
  // 둔덕 자리는 월드 좌표(땅 y=0)로 계산하고, root에 변환이 있어도 맞게 root 기준으로 되돌림
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  domes.forEach((d, i) => {
    m.compose(p.set(d.x, 0, d.z), q.identity(), s.set(d.r * 1.08, Math.min(1.6, d.h * 0.2), d.r * 1.08));
    flatTrees.setMatrixAt(i, m.premultiply(toRoot));
  });
  flatTrees.count = domes.length;
  flatTrees.castShadow = false;
  flatTrees.receiveShadow = true;
  flatTrees.name = 'surround_tree_flat';
  root.add(flatTrees);
  return domes.length;
}
