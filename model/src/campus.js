import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * ICT폴리텍대학 캠퍼스 남쪽 줄 (대학본부 + 제1공학관)
 * 좌표계: 1 = 1 m, +X = 동쪽, -Z = 북쪽, +Y = 위
 * 모든 건물 치수·층수·색·옥상 설비는 아래 데이터 배열 한곳에 정의하며,
 * 형상 생성 함수는 이 데이터를 읽기만 합니다.
 */

export const CAMPUS_PALETTE = {
  background: 0xf3f2ef,
  studioFloor: 0xffffff,
  // 사진 01·02 실측 색 관계 유지 + 흰 스튜디오 조명 기준 명도 보정
  // 12차(2026-12-10, 운영자 「벽 색도 사진처럼 베이지로」): 석재 타일 벽 세 가지를 같은 비율로 베이지 쪽으로 옮김
  // (11차까지 0xdce3e6·0xc8cbc8·0xd6dde0 = 흐린 날 사진 01 실측의 차가운 회색).
  // 근거: 사진 14(저녁 햇빛) 벽 #e1e6cd 크림, 사진 06(산란광) 산학 탑 벽 #bebeba·제2공학관 #b3bbb6, 사진 13(맑음) 대학본부 #a7aaa7 —
  // 같은 타일이 빛에 따라 따뜻한 밝은 회색~크림. 모형은 그 사이 밝은 베이지(질감 색 약 #e2dbc6, r/g 1.03·b/g 0.90).
  // 처음 고른 어두운 베이지(질감 #c7c2b1)는 북면 렌더가 #a2a090 카키로 보여 밝게 올림.
  // 타일 질감 함수가 한 단계 어둡게 칠하는 만큼 밝게 고른 값. 아치탑은 사진 01·13처럼 외벽보다 어둡고 덜 노란 회베이지
  wallMain: 0xf2eee4,       // 밝은 베이지 석재 타일 (질감 색 약 #e2dbc6)
  wallTower: 0xdcdbd4,      // 외벽보다 ~20% 어두운 회베이지 (질감 색 약 #b7b4a8)
  wallConnector: 0xebe8de,  // 외벽보다 조금 어두운 밝은 베이지 (질감 색 약 #d4ceba)
  wallAccent: 0xded6c4,     // 층간 몰딩·경사로·화단 밝은 베이지 (12차, 이전 0xc6ced2)
  // 11차: 산학협력관 동면 1~2층 분홍빛 베이지 패널 (사진 14, 옛 안내도는 진분홍)
  // 타일 질감(createTileTexture)이 선형 값을 그대로 칠해 한 단계 어둡게 보이므로 그만큼 밝게 고른 값.
  // 12차: 벽을 베이지로 바꾸며 사진 14의 패널:벽 관계(명도 0.93배, r/g 1.07배, b/g 0.97배)로 다시 맞춤 (질감 색 약 #decab1, 11차 #c8b2a6)
  panelRose: 0xf0e6d9,
  stripGlass: 0x6b98ae,     // 11차: 산학협력관 아치형 세로 유리 띠 밝은 청색 (사진 14·12)
  stripGlassDark: 0x28465d, // 11차: 산학협력관 남면 서쪽 끝 짙은 청색 세로 유리 띠
  signBlue: 0x2f3f86,       // 11차: 옥상 간판 글자 남색
  hqLetterBlue: 0x34559a,   // 12차: 대학본부 「ICT폴리텍대학」 글자 청색 (사진 01 흐린 날 실측 #385d86보다 채도 높게, 사진 13 맑은 날 기준)
  letterBronze: 0x8c7650,   // 11차: 남면 「산학협력관」 청동색 글자
  wallWhite: 0xe7ebed,      // 9차: 학생회관 흰 타일 외벽·비상계단 (공식 드론 사진, 제1공학관보다 밝음)
  parapetCap: 0xd9d7d1,     // 옥상 파라펫 윗면 밝은 무채 회색 테두리 (12차: 베이지 벽에 맞춰 푸른 기 뺌, 이전 0xcfd6da)
  roofGreen: 0x2f6b56,      // 제1공학관 옥상 녹색 (5차 운영자 조정: 위성 실측 #487d6d 방향, Neutral 톤 매핑 기준)
  roofGreenHQ: 0x5a8f74,    // 대학본부 옥상 바랜 녹색 (5차 운영자 조정: 위성 실측 #7ca78f 방향)
  windowGlass: 0x2f4c49,    // 띠창 짙은 청록 회색 (사진 실측 #264542 / 평균 #3b5453 계열)
  windowTopGlass: 0x4a6265, // 서쪽 6층 대형 유리 약간 밝은 회청록 (사진 실측 평균 #465a5c 계열)
  windowFrame: 0xcfd5d9,    // 밝은 회색 가는 창틀·세로 창살
  tealSpandrel: 0x78aea8,   // 중앙 아치탑 2~5층 청록 스팬드럴
  glassTower: 0x0f4c5c,     // 유리 엘리베이터 기둥 더 짙은 청록 (사진 실측 #0a3b48 계열)
  pergolaTeal: 0xc5d5dc,    // 퍼걸러 틀 채도 낮은 밝은 회청색 (사진 실측 #c0d1d7 계열)
  steelTower: 0x7c848a,
  hvacLight: 0xdfe4e7,
  hvacDark: 0x9fa9ae,
  canopyTop: 0x458f74,
  canopyFascia: 0xdce2e5,
  signPlate: 0xe9eef0,
  plaza: 0xe6e8ea,
  road: 0xd8dce0,           // 14차까지 교내 도로 옅은 회색 — 15차부터 안 씀(참고값)
  asphalt: 0x62676c,        // 15차(운영자 2026-12-11 「대학본부, 1공학관, 기숙사, 식당옆 도로는 아스콘느낌」): 교내 둘레 도로 아스콘. 사진 11 흐린 날 짙은 회색·14 맑은 날 중간 회색·10 북쪽 새 포장 검은색의 중간값(추정)
  walkConcrete: 0xd2d2cb,   // 15차: 동쪽 사잇길 인도 콘크리트 (밝은 회백색, 추정)
  curbYellow: 0xe0b232,     // 15차: 노랑·검정 줄무늬 경계석 (사진 14 경사로 서쪽 옹벽 밑 경계석 모양)
  curbBlack: 0x2e3033,
  goalFrame: 0xf2f3f3,      // 15차: 이동식 골대 흰 관 (사진 08·10·13)
  bleacher: 0xe1e4e6,
  turf: 0x82a37a,
  fieldDirt: 0xb3a586,      // 8차(운영자 2026-11-28): 북쪽 주 축구장은 흙 운동장(위성 03 실측 #7a7965 방향) — 14차부터 안 씀(참고값)
  fieldGrass: 0x8ea35e,     // 14차(운영자 2026-12-10 「Change to grass」): 북쪽 주 축구장은 천연 잔디(사진 08·10·13 노란빛 녹색, 사진 10 실측 #6f8230 흐린 날·13 #919a49 맑은 날)
  courtRed: 0xc48676,       // 16차까지 농구장·테니스장 분홍빛 빨강 — 17차부터 안 씀(참고값)
  // 17차(운영자 2026-12-11 「농구장 족구장도 사진처럼 빈곳이 없게 칠해지면」): 사진 09(2026-09-04, 새로 칠한 뒤) 맑은 날 중앙값
  // 초록 #549156, 농구장 #70221e, 족구장 #7e3439 → 모형 조명에서 비슷하게 보이도록 맞춘 값(렌더 대조)
  courtGreen: 0x317c47,
  courtRedBasket: 0x5e1c18,
  courtRedJokgu: 0x6c252b,
  courtOrange: 0xd88a2c,    // 족구장 안쪽 주황 선 (사진 09)
  courtLine: 0xf1f3f4,
  treeMaple: 0x7c403e,
  treeGreen: 0x59795a,
  treeCone: 0x4a6a4d,
  trunk: 0x6f5c4e,
  parasolBlue: 0x3275b0,
};

/**
 * 서쪽(-X) → 동쪽(+X) 순서의 건물 동 구성 (총 폭 102.0 m, X = -51.0 ~ +51.0)
 * 북쪽 정면 기준선: 제1공학관 북벽 Z = -8.25, 대학본부 북벽 Z = -4.75 (남쪽으로 3.5 m 물러남)
 * ※ 2차본의 위치·폭·깊이·층수·층고 그대로 유지
 */
export const BUILDINGS = [
  {
    id: 'eng1_west',
    name: '제1공학관 서쪽 구간',
    x: -36.0,
    z: 0.0,
    width: 30.0,
    depth: 16.5,
    floors: 6,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.4, 4.4],
    parapetHeight: 0.9,
    facadeStyle: 'ribbon_top_glass',
    windowCols: { north: 5, south: 5, west: 2, east: 0 },
    colors: {
      wall: CAMPUS_PALETTE.wallMain,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
      topGlass: CAMPUS_PALETTE.windowTopGlass,
    },
    entrance: {
      side: 'north',
      offsetX: -11.2,
      width: 4.8,
      depth: 0.4,
      height: 3.0,
      style: 'flush_lobby',
    },
    roofFeatures: [
      { type: 'hvac_row', offsetX: -9.5, offsetZ: 2.2, count: 4, width: 1.5, depth: 1.1, height: 1.2, gap: 0.7 },
      { type: 'hvac_row', offsetX: 5.5, offsetZ: 2.6, count: 3, width: 1.6, depth: 1.1, height: 1.3, gap: 0.7 },
      { type: 'hatch', offsetX: -2.0, offsetZ: 3.4, width: 3.2, depth: 2.6, height: 1.1 },
    ],
    growStagger: 0.0,
  },
  {
    id: 'eng1_center_tower',
    name: '제1공학관 중앙 아치탑',
    x: -12.75,
    z: -0.25,
    width: 16.5,
    depth: 17.5,
    floors: 6,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.4, 4.4],
    parapetHeight: 2.0,
    centerCrownExtra: 0.85,
    facadeStyle: 'arched_tower',
    windowCols: { north: 3, south: 3, west: 0, east: 0 },
    colors: {
      wall: CAMPUS_PALETTE.wallTower,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
      spandrel: CAMPUS_PALETTE.tealSpandrel,
    },
    entrance: {
      side: 'north',
      offsetX: 0.0,
      width: 7.4,
      depth: 3.2,
      height: 3.6,
      style: 'portico',
      hasRamps: true,
      hasFlagpoles: true,
    },
    roofFeatures: [
      { type: 'lattice_tower', offsetX: 0.0, offsetZ: 2.2, baseSize: 2.5, topSize: 1.2, height: 9.5 },
    ],
    growStagger: 0.08,
  },
  {
    id: 'eng1_east',
    name: '제1공학관 동쪽 구간',
    x: 7.75,
    z: 0.0,
    width: 24.5,
    depth: 16.5,
    floors: 5,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.4],
    parapetHeight: 0.85,
    facadeStyle: 'ribbon',
    windowCols: { north: 4, south: 4, west: 0, east: 0 },
    colors: {
      wall: CAMPUS_PALETTE.wallMain,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
      pergola: CAMPUS_PALETTE.pergolaTeal,
    },
    roofFeatures: [
      {
        type: 'pergola',
        offsetX: 0.0,
        offsetZ: -4.0,
        width: 24.0,
        depth: 8.2,
        height: 4.4,
        postCols: 5,
        rafterCount: 12,
      },
      { type: 'hvac_row', offsetX: -6.2, offsetZ: 3.6, count: 6, width: 1.4, depth: 1.3, height: 1.25, gap: 0.5 },
      { type: 'rooftop_garden', offsetX: 6.2, offsetZ: 3.8, width: 8.5, depth: 5.5, hasParasol: true },
    ],
    growStagger: 0.16,
  },
  {
    id: 'glass_elevator_tower',
    name: '유리 엘리베이터 탑',
    x: 22.0,
    z: -5.95,
    width: 4.0,
    depth: 6.5,
    floors: 6,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.4, 3.6],
    parapetHeight: 1.1,
    facadeStyle: 'glass_shaft',
    windowCols: { north: 1, south: 0, west: 0, east: 1 },
    colors: {
      wall: CAMPUS_PALETTE.wallMain,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.glassTower,
    },
    roofFeatures: [],
    growStagger: 0.24,
  },
  {
    id: 'hq_connector',
    name: '대학본부 연결부',
    x: 26.5,
    z: 0.0,
    width: 5.0,
    depth: 9.5,
    floors: 5,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.4],
    parapetHeight: 1.4,
    facadeStyle: 'connector_piloti',
    windowCols: { north: 1, south: 1, west: 0, east: 0 },
    colors: {
      wall: CAMPUS_PALETTE.wallConnector,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
    },
    roofFeatures: [
      { type: 'penthouse', offsetX: 0.2, offsetZ: 0.8, width: 4.8, depth: 5.8, height: 2.8 },
    ],
    growStagger: 0.32,
  },
  {
    id: 'hq_main',
    name: '대학본부',
    x: 40.0,
    z: 3.5,
    width: 22.0,
    depth: 16.5,
    floors: 5,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.4],
    parapetHeight: 1.5,
    facadeStyle: 'hq_punched',
    windowCols: { north: 6, south: 6, west: 0, east: 4 },
    colors: {
      wall: CAMPUS_PALETTE.wallMain,
      roof: CAMPUS_PALETTE.roofGreenHQ,
      glass: CAMPUS_PALETTE.windowGlass,
    },
    entrance: {
      side: 'north',
      offsetX: -8.0,
      width: 5.4,
      depth: 3.2,
      height: 3.5,
      style: 'portico',
      hasRamps: false,
      hasFlagpoles: false,
    },
    // 12차(2026-12-10): 북면 위 끝 띠의 엠블럼 + 「ICT폴리텍대학」 청색 글자 간판 (사진 01·13).
    // 13차(2026-12-10, 운영자 「폰트는 실제 CI 이미지를 붙여서 실제 배치와 동일하게」): 글자를 학교 CI 원본
    // (09 _학교홍보/기본형_워드마크.ai) 모양 그대로 잘라 사진 01에서 잰 글자별 자리에 놓은 그림(src/assets/hq_sign_ci.png)으로 바꿈.
    // 그림과 아래 값은 tools/make_hq_sign.py가 만듦: 동쪽 모서리에서 1.63 m부터 폭 16.65 m, 파라펫 위 끝에서 0.14 m 아래부터 높이 2.25 m
    // (글자 높이 약 1.94 m, 엠블럼은 CI보다 글자에 비해 0.74배로 작고 자간은 CI보다 넓음 = 실제 간판).
    // 남면은 운영자 지시(양면, 방향 그대로)로 같은 자리(동쪽 끝)에 둠 — 남면 사진은 없어 위치는 추정
    wallSign: {
      faces: ['north', 'south'], image: 'hqSign', x0FromEast: 1.634, widthM: 16.654, topBelowParapet: 0.14, heightM: 2.245,
    },
    roofFeatures: [
      { type: 'hvac_row', offsetX: 4.5, offsetZ: -1.5, count: 3, width: 1.5, depth: 1.2, height: 1.15, gap: 0.8 },
      { type: 'hatch', offsetX: -3.0, offsetZ: 1.8, width: 2.8, depth: 2.4, height: 1.1 },
      { type: 'parasol', offsetX: 6.5, offsetZ: -4.2, radius: 1.9, height: 2.4 },
    ],
    growStagger: 0.4,
  },
];

/**
 * 6차 추가 건물 데이터 (남쪽 줄을 +X 축에 맞춘 캠퍼스 좌표계, ref/03_위성_캠퍼스전체.png 기준 측정)
 * - 북쪽 줄: 제2공학관(서·중앙·동, 5층), 산학협력관(6층, 9차 정정)
 * - 서쪽 줄: 학생회관(5층), 제1행복관(3층), 제2행복관(5층)
 * 9차(2026-12-10 운영자): 학교 공식 시설현황(ict.ac.kr/content/campus_status02) 대조
 *   - 산학협력관 5층 → 6층 (공식 「6층 호실」 사진, 공식 외관 사진에서 출입구 층 포함 창 6줄)
 *   - 제2공학관 「6층 골프연습장」은 옥상 시설로 판단해 5층 유지 (외관 1층 + 2개 층 높이 유리 띠 2단)
 *   - 제1·2생활관(옛 안내도 표기) → 제1·2행복관 (공식 웹 표기, 현장 표지 「행복1관」「행복2관」), id는 dorm1·dorm2 유지
 *   - 학생회관 외관을 공식 「학생회관 전경」 드론 사진대로 교체 (buildStudentUnionFloor)
 */
export const CAMPUS_EXTRA_BUILDINGS = [
  {
    id: 'eng2_west',
    name: '제2공학관 서쪽',
    x: -31.5,
    z: -126.5,
    width: 27.0,
    depth: 15.0,
    floors: 5,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.6],
    parapetHeight: 1.0,
    facadeStyle: 'eng2_double_ribbon',
    windowCols: { north: 4, south: 4, west: 2, east: 0 },
    colors: {
      wall: CAMPUS_PALETTE.wallMain,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
    },
    roofFeatures: [
      // 사진 03·06: 옥상 돔 2개
      { type: 'dome', offsetX: -5.2, offsetZ: 0.2, radius: 3.1, height: 2.3 },
      { type: 'dome', offsetX: 3.6, offsetZ: 0.2, radius: 3.1, height: 2.3 },
      { type: 'hvac_row', offsetX: -10.8, offsetZ: -1.2, count: 2, width: 1.4, depth: 1.1, height: 1.1, gap: 0.6 },
    ],
    // 19차(2026-12-12 운영자 「2공학관 뒤에는 흡연실하고 엘리베이터 공간이 있고」): 북면 바깥 엘리베이터 탑.
    // 자리·크기는 추정(사진 없음): 중앙 유리탑 서쪽 옆(모형 x −23.3 ~ −19.7), 북면에서 3 m 나옴, 1층 북면에 출입문
    backElevator: { offsetX: 10.0, width: 3.6, depth: 3.0, capAbove: 1.4 },
    s08Group: 'eng2',
  },
  {
    id: 'eng2_center',
    name: '제2공학관 중앙 유리탑',
    x: -12.0,
    z: -126.0,
    width: 12.0,
    depth: 19.0,
    floors: 5,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.6],
    parapetHeight: 1.8,
    facadeStyle: 'eng2_glass_tower',
    windowCols: { north: 2, south: 1, west: 0, east: 0 },
    colors: {
      wall: CAMPUS_PALETTE.wallTower,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowTopGlass,
    },
    entrance: {
      side: 'south',
      offsetX: 0.0,
      width: 6.2,
      depth: 2.8,
      height: 3.6,
      style: 'portico',
      hasRamps: false,
      hasFlagpoles: false,
    },
    roofFeatures: [
      // 사진 03·06: 중앙 채광창
      { type: 'skylight', offsetX: 0.0, offsetZ: 0.5, width: 7.4, depth: 12.5, height: 1.4, stripes: 6 },
    ],
    s08Group: 'eng2',
  },
  {
    id: 'eng2_east',
    name: '제2공학관 동쪽',
    x: 5.0,
    z: -126.5,
    width: 22.0,
    depth: 15.0,
    floors: 5,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.6],
    parapetHeight: 1.0,
    facadeStyle: 'eng2_double_ribbon',
    windowCols: { north: 3, south: 3, west: 0, east: 0 },
    colors: {
      wall: CAMPUS_PALETTE.wallMain,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
    },
    roofFeatures: [
      { type: 'skylight', offsetX: 0.0, offsetZ: -2.6, width: 14.0, depth: 3.6, height: 0.9, stripes: 7 },
      { type: 'hvac_row', offsetX: 1.5, offsetZ: 2.8, count: 4, width: 1.4, depth: 1.1, height: 1.1, gap: 0.7 },
    ],
    s08Group: 'eng2',
  },
  {
    id: 'iacf',
    name: '산학협력관',
    x: 24.0,
    z: -117.0,
    width: 16.0,
    depth: 34.0,
    // 9차: 공식 시설현황 「산학협력관 6층 호실」 + 외관 사진 창 6줄 → 6층 (5층은 1층 적게 읽은 값)
    floors: 6,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.4, 3.4],
    parapetHeight: 1.1,
    // 10차(2026-12-10): 동쪽 진입로·주차 마당이 운동장 쪽 지면보다 한 층 낮음 → 그 높이만큼 필로티 주차층.
    // 현장 사진 14(동쪽 진입로)·09(고층)·옛 안내도: 동면 맨 아래 기둥 사이로 주차 공간, 그 위에 6개 층.
    // 운동장·제2공학관 쪽(서·북·남 대부분)은 땅에 묻힘
    // 11차: 주차 칸은 남쪽 계단실 기둥(z 11.2~17) 북쪽부터 (옛 안내도 칸 5개), 계단실 기둥 아래로 세로 유리 띠
    lowerLevel: {
      height: 3.8, openFace: 'east', bays: 5, bayTop: 2.9, bayDepth: 6.0, pierDepth: 0.9, pier: 1.0,
      bayZ0: 11.0, bayZ1: -16.0, strips: [{ z: 14.4, w: 1.8 }],
    },
    // 11차(2026-12-10): 동면·남면 외관 전용 생성기 (현장 사진 14·09·12, 옛 안내도 04·07 동면 입면)
    // 좌표: 건물 중심 기준, 동면 = +X, 남면 = +Z, 북쪽 = -Z
    facadeStyle: 'iacf',
    windowCols: { north: 2, south: 2, west: 5, east: 5 },
    iacfFacade: {
      // 북쪽 끝 위층 계단식 물러남 (안내도 동면 입면: 4·5·6층이 한 단씩, 사진 14: 5층 단에 난간)
      setbacks: [0, 0, 0, 1.75, 3.5, 5.25],
      southPierZ: 11.2,                          // 동면 남쪽 계단실 기둥 북쪽 끝 (동면 34 m 중 남쪽 5.8 m)
      eastStrip: { z: 14.4, w: 1.8 },            // 동면 계단실 아치형 세로 유리 띠
      southStrip: { x: -1.85, w: 1.8 },          // 남면 아치형 세로 유리 띠 (남면 폭의 30~47%)
      southDarkStrip: { x: -6.8, w: 1.2 },       // 남면 서쪽 끝 짙은 세로 유리 띠
      southWindow: { x: 3.65, w: 1.3 },          // 남면 작은 창 줄 (층마다 1개, 사진 6개)
      eastRows: {                                // 3~6층 동면 창 (z0 남쪽 끝 → z1 북쪽 끝)
        common: [
          { z0: 11.0, z1: 5.9, panes: 4 },
          { z0: 4.3, z1: 3.7, panes: 1 },
          { z0: 1.5, z1: 0.9, panes: 1 },
          { z0: -1.2, z1: -5.9, panes: 4 },
          { z0: -7.3, z1: -7.9, panes: 1 },
        ],
        byFloor: {
          2: [{ z0: -9.6, z1: -13.0, panes: 3 }, { z0: -15.2, z1: -15.7, panes: 1 }],
          3: [{ z0: -9.6, z1: -13.2, panes: 3 }],
          4: [{ z0: -9.8, z1: -11.1, panes: 2 }],
          5: [{ z0: -9.9, z1: -10.5, panes: 1 }],
        },
      },
      // 1~2층 패널(0.3 m 돌출) + 2개 층 높이 큰 유리, 위 끝은 3층 창턱
      panel: { z0: 11.2, z1: -6.3, top: 8.0, proj: 0.3, glass: { z0: 9.4, z1: -4.1, y0: 1.6, y1: 7.0, panesX: 8, panesY: 3 } },
      lowWide: { z0: -6.8, z1: -16.0, panes: 8 },  // 1~2층 패널 북쪽 넓은 창
      westWindows: [8.0, 2.0],                     // 서면 창 (사진 없음, 추정)
      northWindows: [-3.5, 3.5],                   // 북면 창 (사진 없음, 추정)
      // 옥상: 남쪽 계단실 탑 + 동쪽 끝 간판 틀
      // 높이는 사진 14 고해상도(층 간격 약 57 px = 3.4 m)·사진 06(층 간격 약 105 px)으로 잰 값:
      // 탑 6층 지붕 위 약 6~6.5 m(두 층 남짓), 아치 꼭대기 약 3 m, 간판 위 끝은 탑보다 약 1.5 m 높고 간판 면 약 4 m
      tower: { z0: 11.18, z1: 17.02, height: 6.2, archBase: 2.0, letters: '산학협력관', letterX: -0.5, letterW: 9.5, letterH: 0.95 },
      sign: {
        z0: 10.8, z1: -11.3, postH: 2.7, slabT: 0.35, canopyX0: 4.6, canopyX1: 8.8, postX: [5.0, 7.6], posts: 5,
        panelX: 8.28, panelT: 0.25, panelH: 4.2, line1: '취업에 강한', line2: '정부지원대학',
      },
    },
    // 6층 지붕은 북쪽이 5.25 m 물러나고 남쪽 끝은 계단실 탑이 차지 → z -11.75 ~ +11.18
    // (지붕 파라펫이 탑 안으로 들어가면 탑의 세로 유리 띠를 가림)
    roofFootprint: { depth: 22.93, offsetZ: -0.285 },
    extraTopHeight: 7.5,
    colors: {
      wall: CAMPUS_PALETTE.wallMain,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
    },
    roofFeatures: [
      // 사진 03 위성: 산학협력관 옥상 줄무늬 채광창/루버 (11차: 6층 지붕 크기·동쪽 간판 틀을 피해 서쪽으로)
      // 좌표는 6층 지붕 중심(건물 z -0.285) 기준
      { type: 'skylight', offsetX: -1.8, offsetZ: -3.19, width: 10.0, depth: 14.0, height: 1.2, stripes: 7 },
      { type: 'hvac_row', offsetX: -3.0, offsetZ: 7.51, count: 3, width: 1.6, depth: 1.2, height: 1.15, gap: 0.8 },
    ],
    s08Group: 'static',
  },
  {
    id: 'student_union',
    name: '학생회관',
    x: -69.0,
    z: -74.5,
    width: 24.0,
    depth: 23.0,
    floors: 5,
    floorHeights: [3.8, 3.4, 3.4, 3.4, 3.4],
    parapetHeight: 1.0,
    // 9차: 공식 「학생회관 전경」 드론 사진(북동쪽 위에서 동면·북면이 보임)대로 외관 전용 생성기 사용
    facadeStyle: 'student_union',
    windowCols: { north: 1, south: 4, west: 3, east: 6 },
    colors: {
      wall: CAMPUS_PALETTE.wallWhite,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
    },
    // 동면(운동장 쪽) 창 배치. z: 건물 중심 기준(+ = 남쪽). 사진 비례 판독값
    suFacade: {
      eastWide: { z: 7.4, w: 3.6, panes: 3 },                   // 남쪽 끝 넓은 창 1열 (사진 맨 아래 줄도 창)
      eastNarrowZ: [3.6, 1.1, -1.4, -3.9, -6.4],                 // 좁은 창 5열
      eastNarrowW: 1.5,
      tallFloors: [0, 1],                                        // 1~2층: 좁은 창 5열이 2개 층 높이 세로 창
      ventFloors: [2, 4],                                        // 3층·5층 창 위 작은 정사각 창 줄
      northWindows: [{ x: 9.6, w: 1.3 }, { x: 6.6, w: 0.35 }],   // 북면 동쪽 끝 창 1개 + 세로 틈창
      // 북면 바깥 지그재그 비상계단 (흰 벽 난간). 위치는 사진 비례 추정
      stair: { cx: -4.0, length: 7.2, projection: 3.0 },
    },
    // 출입구: 8차의 동면 가운데 포티코(옛 안내도 기반 추정)는 사진의 세로 창 자리와 겹쳐 뺌.
    // 드론 사진은 1층 아래가 잘려 출입구 위치 미확인 → 확인 전까지 출입구 없음
    roofFeatures: [
      // 사진: 비상계단 꼭대기와 이어진 옥상 흰 차양(기둥 위 평판)
      { type: 'canopy', offsetX: -4.0, offsetZ: -9.3, width: 12.0, depth: 4.2, height: 2.9 },
      { type: 'penthouse', offsetX: -4.5, offsetZ: -4.0, width: 5.5, depth: 5.0, height: 2.4 },
      { type: 'hvac_row', offsetX: 3.5, offsetZ: 4.5, count: 3, width: 1.5, depth: 1.1, height: 1.1, gap: 0.8 },
    ],
    s08Group: 'student_union',
  },
  {
    id: 'dorm1',
    name: '제1행복관',
    x: -66.75,
    z: -32.0,
    width: 17.5,
    depth: 52.0,
    floors: 3,
    floorHeights: [3.8, 3.6, 3.6],
    parapetHeight: 1.2,
    facadeStyle: 'dorm1_glass',
    windowCols: { north: 2, south: 2, west: 5, east: 5 },
    colors: {
      wall: CAMPUS_PALETTE.wallMain,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
    },
    entrance: {
      side: 'east',
      offsetX: 0.0,
      width: 5.4,
      depth: 2.5,
      height: 3.5,
      style: 'portico',
      hasRamps: false,
      hasFlagpoles: false,
    },
    roofFeatures: [
      { type: 'hatch', offsetX: -1.5, offsetZ: -12.0, width: 3.2, depth: 2.8, height: 1.1 },
      { type: 'hvac_row', offsetX: 0.0, offsetZ: 12.0, count: 3, width: 1.5, depth: 1.2, height: 1.1, gap: 0.9 },
    ],
    s08Group: 'static',
  },
  {
    id: 'dorm2',
    name: '제2행복관',
    x: -88.0,
    z: -35.5,
    width: 16.0,
    depth: 37.0,
    floors: 5,
    floorHeights: [3.6, 3.2, 3.2, 3.2, 3.2],
    parapetHeight: 1.0,
    facadeStyle: 'campus_punched',
    windowCols: { north: 2, south: 2, west: 5, east: 5 },
    colors: {
      wall: CAMPUS_PALETTE.wallConnector,
      roof: CAMPUS_PALETTE.roofGreen,
      glass: CAMPUS_PALETTE.windowGlass,
    },
    roofFeatures: [
      { type: 'penthouse', offsetX: 0.0, offsetZ: -6.0, width: 5.2, depth: 5.2, height: 2.3 },
      { type: 'hvac_row', offsetX: 0.0, offsetZ: 8.5, count: 3, width: 1.4, depth: 1.1, height: 1.05, gap: 0.7 },
    ],
    s08Group: 'static',
  },
];

export const ALL_BUILDINGS = [...BUILDINGS, ...CAMPUS_EXTRA_BUILDINGS];

/**
 * 전체 캠퍼스 도로·관람석 계단·운동장(축구장·인조잔디·농구장·테니스장)·단순 수목 배치 데이터
 */
export const SITE_DATA = {
  plaza: { x: 2.0, z: -11.6, width: 114.0, depth: 7.2 },
  hqForecourt: { x: 37.5, z: -6.375, width: 27.0, depth: 3.25 },
  roadMain: { x: 5.0, z: -18.2, width: 118.0, depth: 6.0 },
  roadEastBend: { x: 59.0, z: 0.0, width: 6.2, depth: 30.4 },
  roadWest: { x: -53.5, z: -66.0, width: 5.6, depth: 96.0 },
  roadNorth: { x: -12.0, z: -114.0, width: 88.0, depth: 8.4 },
  bleachers: { x: -12.0, z: -21.56, width: 88.0, steps: 5, stepDepth: 0.72, stepHeight: 0.1 },
  bleachersNorth: { x: -16.0, z: -107.35, width: 64.0, steps: 4, stepDepth: 0.68, stepHeight: 0.1 },
  bleachersWest: { x: -48.35, z: -66.0, depth: 82.0, steps: 3, stepWidth: 0.72, stepHeight: 0.1 },
  // 16차(운영자 2026-12-11 「북쪽 계단 자리도 사진처럼 주차장으로」): 북쪽 관람석 계단 맨 위 연석과 그 위 포장면 주차 칸
  // 촬영일(EXIF): 사진 12 2026-08-04에는 계단 위가 옅은 보도블록 마당, 사진 10 09-02·사진 09 09-04에는 새 아스콘과 흰 주차 칸
  // 사진 09(09-04)에도 계단 4단은 그대로 있고 주차 칸은 계단 맨 위 연석을 따라 늘어섬 → 계단은 두고 위쪽 roadNorth에 칸을 그림
  // (사진 10은 주차장에 서서 찍어 계단이 연석 너머로 가려짐)
  // 칸: 흰 줄 3면(양옆 + 앞줄, 연석 쪽은 열림), 폭 8.6 m·깊이 5.0 m — 사진 10에서 카메라 높이 1.5~1.8 m로 잰 7.2~8.6 m × 4.5~5.4 m (추정)
  // 배치: 사진 09에서 계단 양 끝(x −48·16)과 가운데 계단 손잡이를 기준으로 비례 — 가운데 계단 서쪽 3칸 연속, 동쪽 1칸, 한 칸쯤 건너 1칸
  // 동쪽 끝 칸은 계단 동쪽 끝(x 16)에 맞춤(사진 비례로는 x 9.4부터, 끝은 나무에 가려 안 보임). 칸은 사진 09·10 모두 빈 칸이라 차는 두지 않음
  // 사진 10의 카메라(건물 모서리로 푼 x ≈ −3.7)는 동쪽 첫 칸(x −9.0~−0.4) 바로 뒤라 두 사진이 서로 맞음
  northLot: {
    curbDepth: 0.4, curbHeight: 0.2, boxWidth: 8.6, boxDepth: 5.0, line: 0.15,
    groups: [{ x0: -44.6, n: 3 }, { x0: -9.0, n: 1 }, { x0: 7.4, n: 1 }],
  },
  // 남쪽 인조잔디 보조 구장 + 북쪽 주 축구장 (총 X = -48..+16, Z = -24.8..-107.0)
  soccerSouth: { x: -16.0, z: -37.1, width: 64.0, depth: 24.6 },
  // 14차: 사진 08·10의 북쪽 천연 잔디 구장에는 흰 선이 보이지 않아 lines: false (true로 바꾸면 8차 선 그대로)
  soccerMain: { x: -16.0, z: -78.2, width: 64.0, depth: 57.6, lines: false },
  // 동쪽 체육 코트 존 (농구장 + 테니스장)
  eastCourtApron: { x: 31.5, z: -49.5, width: 31.0, depth: 49.4 },   // 16차까지 연녹색 바닥판 — 17차부터 courtZone이 대신함(참고값)
  // 17차(운영자 2026-12-11 「농구장 족구장도 사진처럼 빈곳이 없게 칠해지면」): 코트 구역 전체를 초록으로 칠함
  // 사진 09(2026-09-04): 운동장 동쪽 끝부터 동쪽 나무 띠까지, 농구장 남쪽부터 산학협력관 앞까지 빈틈없이 초록, 빨간 농구장·족구장, 흰 글자 3개
  // 사진 13(2026-08-04)은 다시 칠하기 전(바랜 연녹색·분홍 족구장)이라 색은 사진 09를 따름. 서쪽 끝은 배수 덮개 줄(사진 13)
  // 동쪽 끝은 동쪽 외곽 도로 서쪽 가장자리에서 plantStrip만큼 안쪽(그 사이는 나무 심은 화단 띠, 사진 09 오른쪽)
  // 북쪽 끝: x 16~25는 산학협력관 남면(z −100), x 25부터는 산학협력관 남면 앞 계단 마당 선(z −96)
  // 남쪽 끝: x 32까지는 남쪽 관람석 북쪽 끝(z −24.8), x 32부터는 제1공학관 앞 도로(z −21.2)
  courtZone: {
    x0: 16.0, xStair: 25.0, zNorthWest: -100.0, zNorth: -96.0,
    bleacherX1: 32.0, zSouth: -24.8, zRoad: -21.2, plantStrip: 2.8,
    // 바닥 글자 (사진 09: 족구장 북쪽 DREAM, 두 코트 사이 PASSION, 동쪽 가장자리 세로 「ICT 인재의 요람」 — 동쪽에서 읽는 방향)
    texts: [
      { text: 'DREAM', x: 29.0, z: -72.0, cap: 1.3, spacing: 0.45 },
      { text: 'PASSION', x: 28.5, z: -43.6, cap: 1.45, spacing: 0.4 },
      { text: 'ICT 인재의 요람', x: 40.2, z: -57.0, cap: 1.8, spacing: 0.06, rotY: Math.PI / 2 },
    ],
  },
  basketballCourt: { x: 31.0, z: -33.2, width: 26.0, depth: 16.0 },
  tennisCourt: { x: 25.0, z: -58.0, width: 13.0, depth: 24.0 },   // 17차: 족구장(사진 09 그물·주황 선, 운영자 「족구장」). 키 이름은 그대로
  // 동쪽 외곽 도로 (남쪽 순암로에서 테니스장·산학협력관 동쪽을 따라 북쪽으로 비스듬히, 북쪽 끝이 산학협력관 동면)
  roadEastDiag: { cx: 47.5, cz: -67.0, length: 104.0, width: 6.4, angleDeg: 11.5 },
  // 15차(운영자 2026-12-11 「1공학관과 2공학관 농구장 사잇길은 인도표시도 따로」): 동쪽 외곽 도로 서쪽(코트 쪽) 가장자리 인도
  // 근거: 운영자 요청. 현장 사진으로 인도가 확인된 것은 아님(위치·폭·높이 추정, 코트 쪽 서쪽에 둠)
  // 도로 폭 6.4 m 안에서 서쪽 1.6 m를 인도로 올림(차도 4.8 m). 경계석 노랑·검정 줄무늬는 사진 14의 경사로 옹벽 밑 경계석 모양을 따름
  // 경사로 구간(산학협력관 주차층으로 내려가는 길)은 사진 14대로 인도 없이 서쪽 옹벽 밑 줄무늬 경계석만 둠
  eastWalk: { width: 1.6, rise: 0.14, curbWidth: 0.2, rampCurbWidth: 0.25, stripe: 0.5, joint: 1.5 },
  // 15차(운영자 2026-12-11 「작은 이동식 골대도 사진처럼」): 이동식 골대 4개 (모두 위치·크기 추정)
  // 사진 10(촬영 2026-09-02)·13(2026-08-04)의 배치 기준(파일 이름의 20261210은 받은 날, 촬영일은 EXIF). 2개 사진에 함께 보이는 2개 자리는 한 달 사이 그대로. 사진 10 카메라 방향(중앙 아치탑이 화면 가운데)과 골대 화면 위치로 방위를 잡고,
  // 거리는 「북쪽 연석 안쪽 약 5 m」「서쪽 옹벽 앞」「남쪽 계단 앞」「이동식 농구대 옆」처럼 주변 시설과의 관계로 맞춤
  // futsal: 흰 관 3.0 × 2.0 m, 윗면 깊이 0.8 m·바닥 깊이 1.4 m의 옆면 경사 틀 (사진 10 먼 골대 3개·13 골대 2개의 폭:높이 약 1.5:1)
  // box: 흰 관 3.0 × 1.2 m, 깊이 1.0 m 상자형 (사진 10 앞쪽 골대, 폭:높이 약 2.5:1·앞뒤 기둥 모두 수직)
  // yaw: 골대 입구가 향하는 방향 (0 = 남쪽 +Z, π/2 = 동쪽 +X, -π/2 = 서쪽 -X, π = 북쪽 -Z)
  // 옛 사진 08(날짜 미상)에는 서쪽 가장자리 가운데쯤과 테니스(배구) 코트 남쪽 끝에도 골대가 있음 — 이동식이라 날마다 달라 넣지 않음
  mobileGoals: [
    { type: 'box', x: -16.0, z: -102.0, yaw: 0, src: '사진 10 앞쪽, 북쪽 주차장 연석 안쪽 약 5 m' },
    { type: 'futsal', x: -46.2, z: -47.0, yaw: Math.PI / 2, src: '사진 10 오른쪽 끝, 서쪽 옹벽·울타리 앞' },
    { type: 'futsal', x: -44.5, z: -28.0, yaw: Math.PI / 2, src: '사진 10 오른쪽·13 오른쪽, 남쪽 인조잔디 서쪽 끝 계단 앞(옆모습)' },
    { type: 'futsal', x: 14.2, z: -31.0, yaw: -Math.PI / 2, src: '사진 10 왼쪽·13 가운데, 농구장 서쪽 이동식 농구대 옆' },
  ],
  // 18차(운영자 2026-12-12 「사진처럼 이동식 농구 골대도」): 농구장 양 끝 이동식 농구대 2개
  // 사진 09(2026-09-04): 서쪽 골대는 받침이 서쪽 끝선 밖 운동장 쪽(풋살 골대 바로 남동쪽), 동쪽 골대는 받침이 동쪽 끝선 밖 초록 바닥, 둘 다 백보드가 코트 안쪽을 봄
  // 사진 09·13: 흰 관 바닥 틀(바퀴) + 뒤에서 앞으로 올라가는 트러스 팔 + 앞쪽 파란 보호대, 흰 백보드·검은 안쪽 사각형·빨간 림
  // 치수는 학교용 이동식 농구대 일반값으로 추정: 백보드 1.8 × 1.05 m(아래 끝 2.9 m), 림 3.05 m, 백보드 면은 끝선 안쪽 1.2 m,
  //   백보드에서 받침 앞까지 1.8 m, 받침 길이 2.4 m·폭 1.6 m
  // yaw: 백보드가 향하는 방향 (π/2 = 동쪽 +X, -π/2 = 서쪽 -X)
  mobileHoops: [
    { x: 20.0, z: -33.2, yaw: Math.PI / 2, src: '사진 09 왼쪽, 농구장 서쪽 끝(받침은 운동장 쪽)' },
    { x: 42.0, z: -33.2, yaw: -Math.PI / 2, src: '사진 09 오른쪽 아래, 농구장 동쪽 끝(받침은 초록 바닥)' },
  ],

  // 10차(2026-12-10): 산학협력관 동쪽 주차 마당 + 진입 경사로 (운동장 쪽 지면보다 한 층 낮음)
  // 근거: 현장 사진 14(진입로가 내려가 산학협력관 맨 아래 주차층에 닿음, 왼쪽 옹벽 위 울타리),
  //       09(고층에서 동면 맨 아래 주차층·동쪽 주차장 차량), 위성 03(동면 앞 주차장)
  iacfLowerYard: {
    depth: 3.8,                       // 운동장 쪽 지면 대비 깊이 = 산학협력관 주차층 높이
    x0: 32.0, x1: 46.5,               // 산학협력관 동면 ~ 마당 동쪽 옹벽 (추정)
    z0: -134.0, z1: -100.0,           // 산학협력관 북면 선 ~ 남면 선
    apronX0: 25.0, apronZ1: -96.0,    // 남면 앞 계단 마당 (사진 14 남면 아래 흰 계단)
    rampLength: 22.0,                 // 동쪽 외곽 도로를 따라 내려오는 경사로 길이 (추정)
    stair: { xTop: 25.0, xBottom: 31.6, width: 1.6, steps: 21 },
    parkingStalls: { x0: 41.6, x1: 46.2, z0: -131.5, z1: -101.5, pitch: 2.5 },
  },
  // 제1·2행복관 연결 통로교 (사진 03)
  dormBridge: { x: -77.75, y: 5.4, z: -33.0, width: 5.0, height: 3.0, depth: 3.4 },
  trees: [
    // 사진 01 기준 단풍나무 4그루 (대학본부 앞 1, 제1공학관 동쪽 앞 2, 서쪽 앞 1)
    { type: 'maple', x: 45.5, z: -9.5, scale: 1.15 },
    { type: 'cone', x: 36.6, z: -9.2, scale: 1.0 },
    { type: 'maple', x: 14.5, z: -11.5, scale: 1.18 },
    { type: 'maple', x: 5.2, z: -11.4, scale: 1.22 },
    { type: 'maple', x: -34.0, z: -11.6, scale: 1.2 },
    // 소량 단순 관목
    { type: 'shrub', x: 49.0, z: -8.6, scale: 0.9 },
    { type: 'shrub', x: 18.2, z: -10.8, scale: 0.75 },
    { type: 'shrub', x: -1.5, z: -10.8, scale: 0.8 },
    { type: 'shrub', x: -24.5, z: -10.8, scale: 0.85 },
    { type: 'shrub', x: -45.5, z: -11.2, scale: 0.95 },
    // 캠퍼스 북쪽·서쪽 소량 단순 수목
    { type: 'shrub', x: -55.0, z: -44.0, scale: 1.0 },
    { type: 'shrub', x: -55.0, z: -61.0, scale: 1.05 },
    { type: 'cone', x: -54.5, z: -88.0, scale: 1.05 },
    { type: 'shrub', x: -36.0, z: -115.5, scale: 0.95 },
    { type: 'shrub', x: 10.0, z: -115.5, scale: 0.95 },
    { type: 'maple', x: 49.0, z: -27.0, scale: 1.1 },
  ],
};

// 공통 창 깊이(벽면 안쪽으로 들어간 깊이) 및 외곽 모서리 반경
const WINDOW_RECESS = 0.22;
const CORNER_RADIUS = 0.15;

// ───────────────────────────────────────────────────────────────────────────
// 절차적 텍스처 (외부 파일 없이 코드로만 생성)
// ───────────────────────────────────────────────────────────────────────────

function createTileTexture(baseHex, groutHex = '#c5cdd1') {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const color = new THREE.Color(baseHex);
  ctx.fillStyle = `#${color.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  // 아주 미세한 무광 타일 명도 편차 (노란기 없는 깔끔한 건축 모형 질감)
  const cols = 8;
  const rows = 16;
  const cw = size / cols;
  const ch = size / rows;
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const delta = (rand() - 0.5) * 5;
      const cr = Math.min(255, Math.max(0, Math.round(color.r * 255 + delta)));
      const cg = Math.min(255, Math.max(0, Math.round(color.g * 255 + delta)));
      const cb = Math.min(255, Math.max(0, Math.round(color.b * 255 + delta)));
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(c * cw, r * ch, cw, ch);
    }
  }

  // 은은한 타일 줄눈선
  ctx.strokeStyle = groutHex;
  ctx.globalAlpha = 0.2;
  ctx.lineWidth = 1;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cw + 0.5, 0);
    ctx.lineTo(c * cw + 0.5, size);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * ch + 0.5);
    ctx.lineTo(size, r * ch + 0.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.anisotropy = 4;
  return tex;
}

// ───────────────────────────────────────────────────────────────────────────
// 공용 재질 팩토리 (RoomEnvironment PMREM 반사 + 무광 건축 모형 질감)
// ───────────────────────────────────────────────────────────────────────────

function createMaterials() {
  const tileMain = createTileTexture(CAMPUS_PALETTE.wallMain, '#d5cab6');
  const tileTower = createTileTexture(CAMPUS_PALETTE.wallTower, '#c1b39b');
  const tileConn = createTileTexture(CAMPUS_PALETTE.wallConnector, '#cfc4b1');
  const tileWhite = createTileTexture(CAMPUS_PALETTE.wallWhite, '#c9d0d3');
  const tilePanel = createTileTexture(CAMPUS_PALETTE.panelRose, '#c4a797');

  const wallCache = new Map();
  const getWallMat = (hex) => {
    if (wallCache.has(hex)) return wallCache.get(hex);
    let map = tileMain;
    if (hex === CAMPUS_PALETTE.wallTower) map = tileTower;
    else if (hex === CAMPUS_PALETTE.wallConnector) map = tileConn;
    else if (hex === CAMPUS_PALETTE.wallWhite) map = tileWhite;
    else if (hex === CAMPUS_PALETTE.panelRose) map = tilePanel;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.55,
    });
    wallCache.set(hex, mat);
    return mat;
  };

  return {
    getWallMat,
    wallPlain: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.wallMain,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.55,
    }),
    wallAccent: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.wallAccent,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.5,
    }),
    parapetCap: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.parapetCap,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: 0.55,
    }),
    roofGreen: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.roofGreen,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.48,
    }),
    roofGreenHQ: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.roofGreenHQ,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.48,
    }),
    // 띠창: 짙은 청록 회색 + 은은한 환경광 반사
    windowGlass: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.windowGlass,
      roughness: 0.2,
      metalness: 0.24,
      envMapIntensity: 1.45,
    }),
    // 서쪽 6층 대형 유리 & 아치 창: 약간 밝은 회청록 + 하늘 반사 느낌
    windowTopGlass: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.windowTopGlass,
      roughness: 0.14,
      metalness: 0.34,
      envMapIntensity: 1.75,
    }),
    // 밝은 회색 가는 창틀·세로 창살
    windowFrame: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.windowFrame,
      roughness: 0.46,
      metalness: 0.22,
      envMapIntensity: 0.85,
    }),
    tealSpandrel: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.tealSpandrel,
      roughness: 0.26,
      metalness: 0.16,
      envMapIntensity: 1.15,
    }),
    // 유리 엘리베이터 기둥: 더 짙은 청록 반투명 + 반사
    glassTower: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.glassTower,
      roughness: 0.12,
      metalness: 0.28,
      envMapIntensity: 1.65,
      transparent: true,
      opacity: 0.8,
    }),
    glassTowerInterior: new THREE.MeshStandardMaterial({
      color: 0x203b44,
      roughness: 0.85,
      metalness: 0.04,
      envMapIntensity: 0.35,
    }),
    pergolaTeal: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.pergolaTeal,
      roughness: 0.58,
      metalness: 0.14,
      envMapIntensity: 0.72,
    }),
    steelTower: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.steelTower,
      roughness: 0.5,
      metalness: 0.4,
      envMapIntensity: 0.9,
    }),
    hvacLight: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.hvacLight,
      roughness: 0.82,
      metalness: 0.04,
      envMapIntensity: 0.5,
    }),
    hvacDark: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.hvacDark,
      roughness: 0.74,
      metalness: 0.1,
      envMapIntensity: 0.55,
    }),
    canopyTop: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.canopyTop,
      roughness: 0.84,
      metalness: 0.0,
      envMapIntensity: 0.48,
    }),
    canopyFascia: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.canopyFascia,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.55,
    }),
    signPlate: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.signPlate,
      roughness: 0.78,
      metalness: 0.02,
      envMapIntensity: 0.55,
    }),
    darkInterior: new THREE.MeshStandardMaterial({
      color: 0x242a2e,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.2,
    }),
    parasolBlue: new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.parasolBlue,
      roughness: 0.74,
      metalness: 0.02,
      envMapIntensity: 0.45,
      side: THREE.DoubleSide,
    }),
  };
}

// ───────────────────────────────────────────────────────────────────────────
// 형상 헬퍼: 균일 타일 UV, 둥근 모서리 프리즘/박스, 깊이 있는 창 개구부
// ───────────────────────────────────────────────────────────────────────────

function applyWorldBoxUVs(geo, tileSize = 6.0) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  if (!pos || !norm || !uv) return geo;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    if (ny >= nx && ny >= nz) {
      uv.setXY(i, x / tileSize, z / tileSize);
    } else if (nx >= nz) {
      uv.setXY(i, z / tileSize, y / tileSize);
    } else {
      uv.setXY(i, x / tileSize, y / tileSize);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function makeBox(w, h, d, mat, cast = true, receive = true) {
  const geo = applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function makeRoundedBox(w, h, d, radius, mat, cast = true, receive = true, segments = 2) {
  const maxR = Math.min(w, h, d) * 0.42;
  const r = Math.min(radius, maxR);
  const geo = r > 0.01
    ? applyWorldBoxUVs(new RoundedBoxGeometry(w, h, d, segments, r))
    : applyWorldBoxUVs(new THREE.BoxGeometry(w, h, d));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/**
 * 선택된 외곽 수직 모서리만 반경 r(기본 0.15 m)로 둥글린 프리즘 생성 (Y축 0..h)
 * corners: { nw, ne, se, sw } — 각 모서리의 라운딩 여부
 * (층 스팬드럴·린텔·모서리 기둥을 틈 없이 정확히 맞물리게 함)
 */
function createRoundedRectShape(w, d, r, corners = { nw: true, ne: true, se: true, sw: true }) {
  const hw = w / 2;
  const hd = d / 2;
  const rad = Math.min(r, hw * 0.45, hd * 0.45);
  const s = new THREE.Shape();

  // Shape 2D: X = world X, Y = -world Z (rotation.x = -PI/2 적용 시 (x, y, z) -> (x, z, -y))
  // 따라서 Shape의 +Y = 북쪽(-Z), -Y = 남쪽(+Z), -X = 서쪽(-X), +X = 동쪽(+X)
  const rSW = corners.sw ? rad : 0;
  const rSE = corners.se ? rad : 0;
  const rNE = corners.ne ? rad : 0;
  const rNW = corners.nw ? rad : 0;

  s.moveTo(-hw + rSW, -hd);
  s.lineTo(hw - rSE, -hd);
  if (rSE > 0) s.absarc(hw - rSE, -hd + rSE, rSE, -Math.PI / 2, 0, false);

  s.lineTo(hw, hd - rNE);
  if (rNE > 0) s.absarc(hw - rNE, hd - rNE, rNE, 0, Math.PI / 2, false);

  s.lineTo(-hw + rNW, hd);
  if (rNW > 0) s.absarc(-hw + rNW, hd - rNW, rNW, Math.PI / 2, Math.PI, false);

  s.lineTo(-hw, -hd + rSW);
  if (rSW > 0) s.absarc(-hw + rSW, -hd + rSW, rSW, Math.PI, Math.PI * 1.5, false);

  return s;
}

function makeRoundedPrism(w, h, d, r, mat, corners, cast = true, receive = true) {
  const shape = createRoundedRectShape(w, d, r, corners);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: false,
    curveSegments: 3,
  });
  geo.rotateX(-Math.PI / 2); // Y = 0..h, Z = -d/2..+d/2
  geo.computeVertexNormals();
  applyWorldBoxUVs(geo);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/**
 * 0.22 m 깊이로 들어간 개구부 안에 유리판 + 밝은 회색 가는 창틀 + 세로/가로 창살 배치
 * outerFaceCoord: 외벽 기준 좌표 (북: -D/2, 남: +D/2, 동: +W/2, 서: -W/2)
 */
function addRecessedWindow(parent, {
  centerAlong, yBottom, yTop, outerFaceCoord, spanWidth,
  face = 'north', recess = WINDOW_RECESS,
  glassMat, frameMat, panesX = 3, panesY = 1,
  frameThick = 0.048, mulThick = 0.04,
}) {
  const winH = yTop - yBottom;
  const cy = (yBottom + yTop) / 2;
  const isNS = face === 'north' || face === 'south';
  // 외벽에서 안쪽(건물 중심)으로 들어가는 부호: north(+Z), south(-Z), east(-X), west(+X)
  const inward = (face === 'north' || face === 'west') ? 1 : -1;

  const group = new THREE.Group();

  // 1) 깊이 들어간 유리판 (외벽에서 recess - 0.02 안쪽)
  const glassInset = recess - 0.02;
  const glass = makeBox(spanWidth, winH, 0.03, glassMat, false, true);
  glass.position.z = inward * glassInset;
  group.add(glass);

  // 2) 밝은 회색 가는 외곽 창틀 (유리보다 약간 앞, 벽면보다는 안쪽에 위치)
  const frameDepth = 0.07;
  const frameZ = inward * (glassInset - 0.025);

  const topBar = makeBox(spanWidth, frameThick, frameDepth, frameMat, true, true);
  topBar.position.set(0, winH / 2 - frameThick / 2, frameZ);
  group.add(topBar);

  const botBar = makeBox(spanWidth, frameThick, frameDepth, frameMat, false, true);
  botBar.position.set(0, -winH / 2 + frameThick / 2, frameZ);
  group.add(botBar);

  const leftBar = makeBox(frameThick, winH - frameThick * 2, frameDepth, frameMat, false, true);
  leftBar.position.set(-spanWidth / 2 + frameThick / 2, 0, frameZ);
  group.add(leftBar);

  const rightBar = makeBox(frameThick, winH - frameThick * 2, frameDepth, frameMat, false, true);
  rightBar.position.set(spanWidth / 2 - frameThick / 2, 0, frameZ);
  group.add(rightBar);

  // 3) 창턱 얇은 물끊기/선반 (벽면 안쪽 전체 깊이를 덮어 하이라이트 생성)
  const sill = makeBox(spanWidth, 0.035, recess + 0.02, frameMat, false, true);
  sill.position.set(0, -winH / 2 + 0.0175, inward * (recess * 0.5 - 0.01));
  group.add(sill);

  // 4) 밝은 회색 가는 세로 창살
  const mulDepth = 0.055;
  const mulZ = inward * (glassInset - 0.02);
  for (let i = 1; i < panesX; i++) {
    const mx = -spanWidth / 2 + (spanWidth / panesX) * i;
    const mul = makeBox(mulThick, winH - frameThick * 2, mulDepth, frameMat, true, true);
    mul.position.set(mx, 0, mulZ);
    group.add(mul);
  }

  // 5) 밝은 회색 가는 가로 창살 (6층 대형 유리 등)
  for (let j = 1; j < panesY; j++) {
    const my = -winH / 2 + (winH / panesY) * j;
    const hmul = makeBox(spanWidth - frameThick * 2, mulThick, mulDepth, frameMat, false, true);
    hmul.position.set(0, my, mulZ);
    group.add(hmul);
  }

  if (isNS) {
    group.position.set(centerAlong, cy, outerFaceCoord);
  } else {
    group.rotation.y = Math.PI / 2;
    group.position.set(outerFaceCoord, cy, -centerAlong);
  }
  parent.add(group);
}

/**
 * 한 벽면의 창 개구부 목록(openings) 사이를 채우는 외벽 기둥(pier) 배치
 * openings: [{ start, end }] — span 축 기준 오름차순, [-halfSpan, +halfSpan] 범위
 */
function addFaceWallPiers(parent, {
  face, totalSpan, outerFaceCoord, yBottom, yTop, recess = WINDOW_RECESS,
  openings, wallMat, cornerRadius = CORNER_RADIUS,
}) {
  const winH = yTop - yBottom;
  const half = totalSpan / 2;
  const sorted = [...openings].sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = -half;
  for (const op of sorted) {
    if (op.start > cursor + 0.02) {
      segments.push({ start: cursor, end: op.start });
    }
    cursor = Math.max(cursor, op.end);
  }
  if (half > cursor + 0.02) {
    segments.push({ start: cursor, end: half });
  }

  const eps = 0.02;
  for (const seg of segments) {
    const segW = seg.end - seg.start;
    const segC = (seg.start + seg.end) / 2;
    const touchesNeg = seg.start <= -half + eps;
    const touchesPos = seg.end >= half - eps;

    if (face === 'north') {
      const corners = { nw: touchesNeg, ne: touchesPos, se: false, sw: false };
      const pier = makeRoundedPrism(segW, winH, recess, cornerRadius, wallMat, corners, true, true);
      pier.position.set(segC, yBottom, outerFaceCoord + recess / 2);
      parent.add(pier);
    } else if (face === 'south') {
      const corners = { nw: false, ne: false, se: touchesPos, sw: touchesNeg };
      const pier = makeRoundedPrism(segW, winH, recess, cornerRadius, wallMat, corners, true, true);
      pier.position.set(segC, yBottom, outerFaceCoord - recess / 2);
      parent.add(pier);
    } else if (face === 'east') {
      // seg 축은 world Z (-half = 북, +half = 남)
      const corners = { nw: false, ne: touchesNeg, se: touchesPos, sw: false };
      const pier = makeRoundedPrism(recess, winH, segW, cornerRadius, wallMat, corners, true, true);
      pier.position.set(outerFaceCoord - recess / 2, yBottom, segC);
      parent.add(pier);
    } else if (face === 'west') {
      const corners = { nw: touchesNeg, ne: false, se: false, sw: touchesPos };
      const pier = makeRoundedPrism(recess, winH, segW, cornerRadius, wallMat, corners, true, true);
      pier.position.set(outerFaceCoord + recess / 2, yBottom, segC);
      parent.add(pier);
    }
  }
}

/**
 * 0.22 m 깊이로 실제 파인 반원 아치 창 (제1공학관 중앙 아치탑 6층용)
 */
function addRecessedArchedWindow(parent, {
  x, y, zOuter, bayWidth, totalBayHeight, rectHeight, archRadius,
  recess = WINDOW_RECESS, wallMat, glassMat, frameMat,
}) {
  const group = new THREE.Group();
  const hw = bayWidth / 2;

  // 1) 아치 상부 석재 스팬드럴(반원 위쪽을 감싸는 실제 깊이 0.22 m 외벽)
  const archWallShape = new THREE.Shape();
  archWallShape.moveTo(-hw, rectHeight);
  archWallShape.absarc(0, rectHeight, archRadius, Math.PI, 0, true);
  archWallShape.lineTo(hw, totalBayHeight);
  archWallShape.lineTo(-hw, totalBayHeight);
  archWallShape.closePath();

  const archWallGeo = new THREE.ExtrudeGeometry(archWallShape, {
    depth: recess,
    bevelEnabled: false,
    curveSegments: 18,
  });
  archWallGeo.computeVertexNormals();
  applyWorldBoxUVs(archWallGeo);
  const archWallMesh = new THREE.Mesh(archWallGeo, wallMat);
  archWallMesh.position.z = 0; // z = 0..+recess (외벽에서 안쪽으로)
  archWallMesh.castShadow = true;
  archWallMesh.receiveShadow = true;
  group.add(archWallMesh);

  // 2) 안쪽(recess - 0.02)에 들어간 반원 아치 유리
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-hw, 0);
  glassShape.lineTo(hw, 0);
  glassShape.lineTo(hw, rectHeight);
  glassShape.absarc(0, rectHeight, archRadius, 0, Math.PI, false);
  glassShape.lineTo(-hw, 0);

  const glassGeo = new THREE.ShapeGeometry(glassShape, 18);
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.rotation.y = Math.PI; // -Z(북쪽)을 향하도록
  glassMesh.position.z = recess - 0.02;
  glassMesh.receiveShadow = true;
  group.add(glassMesh);

  // 3) 밝은 회색 가는 아치 테두리 프레임 (유리 바로 앞)
  const frameZ = recess - 0.05;
  const fPad = 0.055;
  const ringShape = new THREE.Shape();
  ringShape.moveTo(-hw, 0);
  ringShape.lineTo(hw, 0);
  ringShape.lineTo(hw, rectHeight);
  ringShape.absarc(0, rectHeight, archRadius, 0, Math.PI, false);
  ringShape.lineTo(-hw, 0);

  const innerHole = new THREE.Path();
  innerHole.moveTo(-hw + fPad, fPad);
  innerHole.lineTo(hw - fPad, fPad);
  innerHole.lineTo(hw - fPad, rectHeight);
  innerHole.absarc(0, rectHeight, archRadius - fPad, 0, Math.PI, false);
  innerHole.lineTo(-hw + fPad, fPad);
  ringShape.holes.push(innerHole);

  const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.05, bevelEnabled: false, curveSegments: 18 });
  const ringMesh = new THREE.Mesh(ringGeo, frameMat);
  ringMesh.position.z = frameZ;
  group.add(ringMesh);

  // 4) 밝은 회색 가는 수평·수직·방사형 창살
  const mulZ = recess - 0.04;
  const hBar1 = makeBox(bayWidth, 0.055, 0.05, frameMat, true, false);
  hBar1.position.set(0, rectHeight, mulZ);
  group.add(hBar1);

  const hBar2 = makeBox(bayWidth, 0.045, 0.05, frameMat, false, false);
  hBar2.position.set(0, rectHeight * 0.48, mulZ);
  group.add(hBar2);

  for (const frac of [-0.33, 0.0, 0.33]) {
    const mx = frac * bayWidth;
    const archH = Math.sqrt(Math.max(0, archRadius * archRadius - mx * mx));
    const totalH = rectHeight + archH;
    const vBar = makeBox(0.045, totalH, 0.05, frameMat, false, false);
    vBar.position.set(mx, totalH / 2, mulZ);
    group.add(vBar);
  }

  for (const ang of [Math.PI * 0.25, Math.PI * 0.75]) {
    const spoke = makeBox(archRadius, 0.04, 0.045, frameMat, false, false);
    spoke.position.set(
      Math.cos(ang) * archRadius * 0.5,
      rectHeight + Math.sin(ang) * archRadius * 0.5,
      mulZ
    );
    spoke.rotation.z = ang;
    group.add(spoke);
  }

  group.position.set(x, y, zOuter);
  parent.add(group);
}

/**
 * 주출입구 포티코(캐노피 + 빈 현판 + 경사로 + 국기게양대)
 * side: 'north' | 'south' | 'east' 지원
 */
function buildEntrance(ent, bData, mats) {
  const outer = new THREE.Group();
  if (ent.style === 'flush_lobby') {
    return outer;
  }

  // 로컬에서 -Z(북쪽) 방향으로 조립한 뒤 side에 따라 회전·배치
  const g = new THREE.Group();
  const cx = ent.offsetX || 0;
  const cz = -ent.depth / 2;
  const slabThick = 0.62;

  // 기단 바닥 (둥근 모서리)
  const basePad = makeRoundedBox(ent.width + 0.6, 0.28, ent.depth + 0.4, 0.08, mats.wallAccent, true, true);
  basePad.position.set(cx, 0.14, cz);
  g.add(basePad);

  // 기둥 2개 (둥근 모서리)
  const colSize = 0.52;
  const colH = ent.height - slabThick - 0.28;
  for (const sx of [-1, 1]) {
    const col = makeRoundedBox(colSize, colH, colSize, 0.08, mats.canopyFascia, true, true);
    col.position.set(cx + sx * (ent.width / 2 - 0.55), 0.28 + colH / 2, -ent.depth + 0.45);
    g.add(col);
  }

  // 캐노피 지붕 몸체 (반경 0.12 m 라운딩) + 녹색 상부 도장
  const slab = makeRoundedBox(ent.width, slabThick, ent.depth, 0.12, mats.canopyFascia, true, true);
  slab.position.set(cx, ent.height - slabThick / 2, cz);
  g.add(slab);

  const roofTop = makeBox(ent.width - 0.36, 0.06, ent.depth - 0.36, mats.canopyTop, false, true);
  roofTop.position.set(cx, ent.height + 0.02, cz);
  g.add(roofTop);

  // 현판 위치의 빈 판 (글자 없음 - 사실 규칙 준수)
  const signW = ent.width * 0.52;
  const signH = 0.34;
  const signBoard = makeRoundedBox(signW, signH, 0.08, 0.02, mats.signPlate, false, true);
  signBoard.position.set(cx, ent.height - slabThick * 0.5, -ent.depth - 0.03);
  g.add(signBoard);

  // 어두운 출입문 + 밝은 회색 문틀
  const doorW = ent.width * 0.64;
  const doorH = ent.height - slabThick - 0.25;
  const door = makeBox(doorW, doorH, 0.12, mats.darkInterior, false, true);
  door.position.set(cx, 0.28 + doorH / 2, -0.04);
  g.add(door);

  const doorFrameTop = makeBox(doorW + 0.14, 0.08, 0.16, mats.windowFrame, false, true);
  doorFrameTop.position.set(cx, 0.28 + doorH, -0.06);
  g.add(doorFrameTop);

  // 경사로 (제1공학관 중앙 출입구 양옆)
  if (ent.hasRamps) {
    for (const sx of [-1, 1]) {
      const ramp = makeRoundedBox(4.2, 0.32, 1.5, 0.06, mats.wallAccent, true, true);
      ramp.position.set(cx + sx * (ent.width / 2 + 2.1), 0.16, -1.5);
      ramp.rotation.z = -sx * 0.055;
      g.add(ramp);
    }
  }

  // 국기게양대 3개 (제1공학관 중앙 캐노피 앞)
  if (ent.hasFlagpoles) {
    for (const fx of [-1.25, 0.0, 1.25]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.045, 8.2, 6),
        mats.windowFrame
      );
      pole.position.set(cx + fx, 4.1, -ent.depth - 0.35);
      pole.castShadow = true;
      g.add(pole);
    }
  }

  const side = ent.side || 'north';
  if (side === 'south') {
    g.rotation.y = Math.PI;
    g.position.set(0, 0, bData.depth / 2);
  } else if (side === 'east') {
    g.rotation.y = -Math.PI / 2;
    g.position.set(bData.width / 2, 0, 0);
  } else {
    g.position.set(0, 0, -bData.depth / 2);
  }

  outer.add(g);
  return outer;
}

// ───────────────────────────────────────────────────────────────────────────
// 층별 형상 생성 (외곽 0.15 m 라운딩 + 0.22 m 깊이 창 개구부 + grow 대응)
// ───────────────────────────────────────────────────────────────────────────

function buildFloorGroup(bData, floorIdx, floorH, mats) {
  const fg = new THREE.Group();
  const { width, depth, facadeStyle, windowCols, colors } = bData;
  const wallMat = mats.getWallMat(colors.wall);
  const northZ = -depth / 2;
  const southZ = depth / 2;
  const eastX = width / 2;
  const westX = -width / 2;

  // ── 0) 학생회관: 공식 드론 사진 기준 전용 외관 (9차)
  if (facadeStyle === 'student_union') {
    return buildStudentUnionFloor(bData, floorIdx, floorH, mats);
  }
  // ── 0) 산학협력관: 현장 사진·옛 안내도 동면 입면 기준 전용 외관 (11차)
  if (facadeStyle === 'iacf') {
    return buildIacfFloor(bData, floorIdx, floorH, mats);
  }

  // ── 1) 유리 엘리베이터 탑 (짙은 청록 반투명 유리 기둥 + 둥근 외곽 프레임)
  if (facadeStyle === 'glass_shaft') {
    const isTopFloor = floorIdx === bData.floors - 1;
    const backWall = makeRoundedPrism(
      width, floorH, 0.8, CORNER_RADIUS, wallMat,
      { nw: false, ne: false, se: true, sw: true }, true, true
    );
    backWall.position.set(0, 0, depth / 2 - 0.4);
    fg.add(backWall);

    const westPier = makeRoundedPrism(
      0.75, floorH, depth, CORNER_RADIUS, wallMat,
      { nw: true, ne: false, se: false, sw: true }, true, true
    );
    westPier.position.set(-width / 2 + 0.375, 0, 0);
    fg.add(westPier);

    // 내부 코어 & 층 슬래브
    const innerCore = makeBox(width - 1.35, floorH - 0.2, depth - 1.55, mats.glassTowerInterior, false, true);
    innerCore.position.set(0.15, floorH / 2, 0.15);
    fg.add(innerCore);

    const slab = makeBox(width - 0.16, 0.22, depth - 0.16, mats.windowFrame, false, true);
    slab.position.set(0, floorH - 0.11, 0);
    fg.add(slab);

    // 북쪽·동쪽 더 짙은 청록 반투명 커튼월 유리 (미세하게 안쪽 배치)
    const glassH = isTopFloor ? floorH - 0.35 : floorH - 0.16;
    const northGlass = makeBox(width - 0.78, glassH, 0.08, mats.glassTower, false, false);
    northGlass.position.set(0.36, glassH / 2, northZ + 0.14);
    fg.add(northGlass);

    const eastGlass = makeBox(0.08, glassH, depth - 0.84, mats.glassTower, false, false);
    eastGlass.position.set(eastX - 0.14, glassH / 2, -0.39);
    fg.add(eastGlass);

    // 밝은 회색 가는 알루미늄 창살
    for (const mx of [-0.55, 0.72, 1.88]) {
      const vMul = makeBox(0.055, floorH, 0.08, mats.windowFrame, true, false);
      vMul.position.set(mx, floorH / 2, northZ + 0.1);
      fg.add(vMul);
    }
    const hMulN = makeBox(width - 0.65, 0.11, 0.12, mats.windowFrame, false, false);
    hMulN.position.set(0.32, floorH - 0.07, northZ + 0.08);
    fg.add(hMulN);

    const hMulE = makeBox(0.12, 0.11, depth - 0.65, mats.windowFrame, false, false);
    hMulE.position.set(eastX - 0.08, floorH - 0.07, -0.32);
    fg.add(hMulE);

    return fg;
  }

  // ── 2) 대학본부 연결부 1층 필로티 관통 통로 (깊은 그림자·오클루전 생성)
  if (facadeStyle === 'connector_piloti' && floorIdx === 0) {
    const sideW = 1.05;
    const westPier = makeRoundedPrism(
      sideW, floorH, depth, CORNER_RADIUS, wallMat,
      { nw: true, ne: false, se: false, sw: true }, true, true
    );
    westPier.position.set(-width / 2 + sideW / 2, 0, 0);
    fg.add(westPier);

    const eastPier = makeRoundedPrism(
      sideW, floorH, depth, CORNER_RADIUS, wallMat,
      { nw: false, ne: true, se: true, sw: false }, true, true
    );
    eastPier.position.set(width / 2 - sideW / 2, 0, 0);
    fg.add(eastPier);

    const lintelH = 0.72;
    const lintel = makeBox(width - sideW * 2, lintelH, depth, wallMat, true, true);
    lintel.position.set(0, floorH - lintelH / 2, 0);
    fg.add(lintel);

    const passageBack = makeBox(width - sideW * 2 - 0.04, floorH - lintelH, depth * 0.25, mats.darkInterior, false, true);
    passageBack.position.set(0, (floorH - lintelH) / 2, depth * 0.25);
    fg.add(passageBack);
    return fg;
  }

  // ── 3) 제1공학관 중앙 아치탑 (중성 회색 석재 기둥 돌출 + 0.22 m 깊이 창/아치)
  if (facadeStyle === 'arched_tower') {
    const bayPositions = [-4.6, 0.0, 4.6];
    const bayW = 2.85;
    const pierProtrude = 0.24;

    const southWinBot = floorH * 0.31;
    const southWinTop = floorH * 0.78;

    // 내부 본체 코어 (북·남면 각 0.22 m 안쪽, 전 층 높이)
    const towerCore = makeBox(width, floorH, depth - WINDOW_RECESS * 2, wallMat, true, true);
    towerCore.position.set(0, floorH / 2, 0);
    fg.add(towerCore);

    // 남면 스팬드럴(하부)·린텔(상부) + 3열 0.22 m 깊이 창 (SE/SW 외곽 모서리 0.15 m 라운딩)
    const southBot = makeRoundedPrism(
      width, southWinBot, WINDOW_RECESS, CORNER_RADIUS, wallMat,
      { nw: false, ne: false, se: true, sw: true }, true, true
    );
    southBot.position.set(0, 0, southZ - WINDOW_RECESS / 2);
    fg.add(southBot);

    const southTop = makeRoundedPrism(
      width, floorH - southWinTop, WINDOW_RECESS, CORNER_RADIUS, wallMat,
      { nw: false, ne: false, se: true, sw: true }, true, true
    );
    southTop.position.set(0, southWinTop, southZ - WINDOW_RECESS / 2);
    fg.add(southTop);

    // 북면 4개 굵은 돌출 석재 기둥 (3개 유리 베이 사이를 빈틈없이 구획, 둥근 모서리)
    const pierSpecs = [
      { x: -7.1375, w: 2.225 }, // 서쪽 외곽 기둥 (-8.25 .. -6.025)
      { x: -2.3, w: 1.75 },     // 내측 좌 기둥 (-3.175 .. -1.425)
      { x: 2.3, w: 1.75 },      // 내측 우 기둥 (+1.425 .. +3.175)
      { x: 7.1375, w: 2.225 },  // 동쪽 외곽 기둥 (+6.025 .. +8.25)
    ];
    for (const ps of pierSpecs) {
      const pier = makeRoundedBox(ps.w, floorH, pierProtrude + WINDOW_RECESS, 0.1, wallMat, true, true);
      pier.position.set(ps.x, floorH / 2, northZ - pierProtrude / 2 + WINDOW_RECESS / 2);
      fg.add(pier);
    }

    // 북면 3열 창·스팬드럴·6층 아치 (0.22 m 실제 깊이, 전 구간 개방)
    for (let i = 0; i < 3; i++) {
      const bx = bayPositions[i];
      const isCenter = i === 1;

      if (floorIdx === 0) {
        if (!isCenter) {
          const wBot = floorH * 0.3;
          const wTop = floorH * 0.78;
          const fillLow = makeBox(bayW, wBot, WINDOW_RECESS, wallMat, true, true);
          fillLow.position.set(bx, wBot / 2, northZ + WINDOW_RECESS / 2);
          fg.add(fillLow);
          const fillHi = makeBox(bayW, floorH - wTop, WINDOW_RECESS, wallMat, true, true);
          fillHi.position.set(bx, wTop + (floorH - wTop) / 2, northZ + WINDOW_RECESS / 2);
          fg.add(fillHi);

          addRecessedWindow(fg, {
            centerAlong: bx, yBottom: wBot, yTop: wTop, outerFaceCoord: northZ, spanWidth: bayW,
            face: 'north', recess: WINDOW_RECESS,
            glassMat: mats.windowGlass, frameMat: mats.windowFrame, panesX: 2, panesY: 1,
          });
        }
      } else if (floorIdx < bData.floors - 1) {
        // 2~5층: 하단 청록 스팬드럴(0.14 m 들어감) + 상단 창(0.22 m 들어감)
        const spandrelH = floorH * 0.45;
        const spandrel = makeBox(bayW, spandrelH, 0.1, mats.tealSpandrel, false, true);
        spandrel.position.set(bx, spandrelH / 2 + 0.04, northZ + 0.14);
        fg.add(spandrel);

        const winBot = spandrelH + 0.08;
        const winTop = floorH - 0.16;
        const lintelFill = makeBox(bayW, floorH - winTop, WINDOW_RECESS, wallMat, true, true);
        lintelFill.position.set(bx, winTop + (floorH - winTop) / 2, northZ + WINDOW_RECESS / 2);
        fg.add(lintelFill);

        addRecessedWindow(fg, {
          centerAlong: bx, yBottom: winBot, yTop: winTop, outerFaceCoord: northZ, spanWidth: bayW,
          face: 'north', recess: WINDOW_RECESS,
          glassMat: mats.windowGlass, frameMat: mats.windowFrame, panesX: 2, panesY: 1,
        });
      } else {
        // 6층: 하단 청록 스팬드럴 + 0.22 m 깊이로 실제 파인 반원 아치 창
        const spandrelH = isCenter ? 0.92 : 0.65;
        const spandrel = makeBox(bayW, spandrelH, 0.1, mats.tealSpandrel, false, true);
        spandrel.position.set(bx, spandrelH / 2 + 0.04, northZ + 0.14);
        fg.add(spandrel);

        const archStartY = spandrelH + 0.08;
        addRecessedArchedWindow(fg, {
          x: bx,
          y: archStartY,
          zOuter: northZ,
          bayWidth: bayW,
          totalBayHeight: floorH - archStartY,
          rectHeight: isCenter ? 1.85 : 1.58,
          archRadius: bayW / 2,
          recess: WINDOW_RECESS,
          wallMat,
          glassMat: mats.windowTopGlass,
          frameMat: mats.windowFrame,
        });
      }
    }

    // 남면 3열 0.22 m 깊이 창
    const southOpenings = [];
    for (const bx of bayPositions) {
      southOpenings.push({ start: bx - bayW / 2, end: bx + bayW / 2 });
      addRecessedWindow(fg, {
        centerAlong: bx, yBottom: southWinBot, yTop: southWinTop, outerFaceCoord: southZ, spanWidth: bayW,
        face: 'south', recess: WINDOW_RECESS,
        glassMat: mats.windowGlass, frameMat: mats.windowFrame, panesX: 2, panesY: 1,
      });
    }
    addFaceWallPiers(fg, {
      face: 'south', totalSpan: width, outerFaceCoord: southZ,
      yBottom: southWinBot, yTop: southWinTop, openings: southOpenings, wallMat,
    });

    return fg;
  }

  // ── 3b) 제2공학관 중앙 세로 유리 탑 (남쪽 운동장 방향 연속 수직 커튼월 + 좌우 중성 회색 기둥)
  if (facadeStyle === 'eng2_glass_tower') {
    const northWinBot = floorH * 0.31;
    const northWinTop = floorH * 0.78;
    const towerCore = makeBox(width, floorH, depth - WINDOW_RECESS * 2, wallMat, true, true);
    towerCore.position.set(0, floorH / 2, 0);
    fg.add(towerCore);

    // 북면 스팬드럴·린텔 + 2열 창
    const nBot = makeRoundedPrism(
      width, northWinBot, WINDOW_RECESS, CORNER_RADIUS, wallMat,
      { nw: true, ne: true, se: false, sw: false }, true, true
    );
    nBot.position.set(0, 0, northZ + WINDOW_RECESS / 2);
    fg.add(nBot);

    const nTop = makeRoundedPrism(
      width, floorH - northWinTop, WINDOW_RECESS, CORNER_RADIUS, wallMat,
      { nw: true, ne: true, se: false, sw: false }, true, true
    );
    nTop.position.set(0, northWinTop, northZ + WINDOW_RECESS / 2);
    fg.add(nTop);

    const nOpenings = [];
    for (const nx of [-2.8, 2.8]) {
      nOpenings.push({ start: nx - 1.4, end: nx + 1.4 });
      addRecessedWindow(fg, {
        centerAlong: nx, yBottom: northWinBot, yTop: northWinTop, outerFaceCoord: northZ, spanWidth: 2.8,
        face: 'north', recess: WINDOW_RECESS,
        glassMat: mats.windowGlass, frameMat: mats.windowFrame, panesX: 2, panesY: 1,
      });
    }
    addFaceWallPiers(fg, {
      face: 'north', totalSpan: width, outerFaceCoord: northZ,
      yBottom: northWinBot, yTop: northWinTop, openings: nOpenings, wallMat,
    });

    // 남면: 좌우 굵은 석재 기둥(2.6 m) + 가운데 6.8 m 연속 세로 유리 커튼월
    const pierW = 2.6;
    const glassW = width - pierW * 2;
    const pierProtrude = 0.22;
    for (const sx of [-1, 1]) {
      const pier = makeRoundedBox(pierW, floorH, pierProtrude + WINDOW_RECESS, 0.12, wallMat, true, true);
      pier.position.set(sx * (width / 2 - pierW / 2), floorH / 2, southZ + pierProtrude / 2 - WINDOW_RECESS / 2);
      fg.add(pier);
    }

    if (floorIdx > 0) {
      // 2~5층 연속 세로 유리 탑 + 층간 얇은 청록 스팬드럴
      const spH = 0.55;
      const sp = makeBox(glassW, spH, 0.08, mats.tealSpandrel, false, true);
      sp.position.set(0, spH / 2, southZ - 0.14);
      fg.add(sp);

      addRecessedWindow(fg, {
        centerAlong: 0, yBottom: spH, yTop: floorH - 0.06, outerFaceCoord: southZ, spanWidth: glassW,
        face: 'south', recess: WINDOW_RECESS,
        glassMat: mats.windowTopGlass, frameMat: mats.windowFrame, panesX: 4, panesY: 1,
        frameThick: 0.048, mulThick: 0.042,
      });
    } else {
      // 1층은 남쪽 포티코 출입구 상부 린텔
      const lintel = makeBox(glassW, 0.65, WINDOW_RECESS, wallMat, true, true);
      lintel.position.set(0, floorH - 0.325, southZ - WINDOW_RECESS / 2);
      fg.add(lintel);
    }

    return fg;
  }

  // ── 4) 일반 층 (제1공학관 서쪽·동쪽, 대학본부, 연결부 2~5층, 제2공학관 서/동, 산학협력관, 학생회관, 행복관)
  // 외곽 4모서리 0.15 m 라운딩 + 모든 창 0.22 m 실제 깊이 개구부
  const isTopGlass = facadeStyle === 'ribbon_top_glass' && floorIdx === bData.floors - 1;
  const isEng2Double = facadeStyle === 'eng2_double_ribbon' && floorIdx >= 1;
  const isDorm1Upper = facadeStyle === 'dorm1_glass' && floorIdx >= 1;

  let winBottom = isTopGlass ? 0.48 : floorH * 0.31;
  let winTop = isTopGlass ? floorH - 0.36 : floorH * 0.78;
  if (isEng2Double) {
    // 제2공학관 남면 2층 높이 유리 띠 2단: (2F+3F) 1단, (4F+5F) 2단
    const isLowerOfPair = floorIdx === 1 || floorIdx === 3;
    winBottom = isLowerOfPair ? 0.68 : 0.14;
    winTop = isLowerOfPair ? floorH - 0.14 : floorH - 0.56;
  } else if (isDorm1Upper) {
    // 제1행복관 2~3층 대형 청록 유리창 (사진 01·04)
    winBottom = floorIdx === 1 ? 0.55 : 0.16;
    winTop = floorIdx === 1 ? floorH - 0.16 : floorH - 0.55;
  }
  const winH = winTop - winBottom;

  const hasN = windowCols.north > 0;
  const hasS = windowCols.south > 0;
  const hasE = windowCols.east > 0;
  const hasW = windowCols.west > 0;

  // 제1공학관 서쪽 1층 서쪽 끝 보조 출입구: 하부 스팬드럴 북측 0.22 m만 비워 바닥까지 개방
  const hasWestLobbyCut = bData.id === 'eng1_west' && floorIdx === 0;
  if (hasWestLobbyCut) {
    const lowerCore = makeRoundedPrism(
      width, winBottom, depth - WINDOW_RECESS, CORNER_RADIUS, wallMat,
      { nw: false, ne: false, se: true, sw: true }, true, true
    );
    lowerCore.position.set(0, 0, WINDOW_RECESS / 2);
    fg.add(lowerCore);

    // 북측 하부 스팬드럴(서쪽 로비 구간 제외)
    const lobbyEnd = -width / 2 + 0.95 + (width - 1.9 - 0.56 * 4) / 5;
    const nwCorner = makeRoundedPrism(
      0.95, winBottom, WINDOW_RECESS, CORNER_RADIUS, wallMat,
      { nw: true, ne: false, se: false, sw: false }, true, true
    );
    nwCorner.position.set(-width / 2 + 0.475, 0, northZ + WINDOW_RECESS / 2);
    fg.add(nwCorner);

    const restW = width / 2 - lobbyEnd;
    const restFront = makeRoundedPrism(
      restW, winBottom, WINDOW_RECESS, CORNER_RADIUS, wallMat,
      { nw: false, ne: true, se: false, sw: false }, true, true
    );
    restFront.position.set(lobbyEnd + restW / 2, 0, northZ + WINDOW_RECESS / 2);
    fg.add(restFront);
  } else {
    const lowerWall = makeRoundedPrism(
      width, winBottom, depth, CORNER_RADIUS, wallMat,
      { nw: true, ne: true, se: true, sw: true }, true, true
    );
    lowerWall.position.set(0, 0, 0);
    fg.add(lowerWall);
  }

  const upperWall = makeRoundedPrism(
    width, floorH - winTop, depth, CORNER_RADIUS, wallMat,
    { nw: true, ne: true, se: true, sw: true }, true, true
  );
  upperWall.position.set(0, winTop, 0);
  fg.add(upperWall);

  // 창 높이 구간 내부 코어 (창이 있는 면마다 0.22 m 안쪽으로 들어감)
  const coreW = width - (hasE ? WINDOW_RECESS : 0) - (hasW ? WINDOW_RECESS : 0);
  const coreD = depth - (hasN ? WINDOW_RECESS : 0) - (hasS ? WINDOW_RECESS : 0);
  const coreX = ((hasW ? WINDOW_RECESS : 0) - (hasE ? WINDOW_RECESS : 0)) / 2;
  const coreZ = ((hasN ? WINDOW_RECESS : 0) - (hasS ? WINDOW_RECESS : 0)) / 2;

  const midCore = makeBox(coreW, winH, coreD, wallMat, true, true);
  midCore.position.set(coreX, winBottom + winH / 2, coreZ);
  fg.add(midCore);

  // ── 북면 개구부 구성
  const northOpenings = [];

  if (facadeStyle === 'ribbon' || facadeStyle === 'ribbon_top_glass') {
    const cols = windowCols.north;
    const margin = 0.95;
    const pierW = isTopGlass ? 0.68 : 0.56;
    const usableW = width - margin * 2 - pierW * (cols - 1);
    const bayW = usableW / cols;

    for (let i = 0; i < cols; i++) {
      const bx = -width / 2 + margin + bayW / 2 + i * (bayW + pierW);

      // 제1공학관 서쪽 1층 맨 서쪽(i=0): 보조 출입구 유리문
      if (bData.id === 'eng1_west' && floorIdx === 0 && i === 0) {
        northOpenings.push({ start: bx - bayW / 2, end: bx + bayW / 2 });
        addRecessedWindow(fg, {
          centerAlong: bx, yBottom: 0.15, yTop: winTop, outerFaceCoord: northZ, spanWidth: bayW,
          face: 'north', recess: WINDOW_RECESS,
          glassMat: mats.windowTopGlass, frameMat: mats.windowFrame, panesX: 4, panesY: 1,
        });
        continue;
      }

      northOpenings.push({ start: bx - bayW / 2, end: bx + bayW / 2 });
      addRecessedWindow(fg, {
        centerAlong: bx,
        yBottom: winBottom,
        yTop: winTop,
        outerFaceCoord: northZ,
        spanWidth: bayW,
        face: 'north',
        recess: WINDOW_RECESS,
        glassMat: isTopGlass ? mats.windowTopGlass : mats.windowGlass,
        frameMat: mats.windowFrame,
        panesX: isTopGlass ? 3 : 4,
        panesY: isTopGlass ? 2 : 1,
        frameThick: 0.045,
        mulThick: 0.038,
      });
    }
  } else if (facadeStyle === 'connector_piloti') {
    // 연결부 2~5층: 넓은 3분할 창 1열
    const bw = 2.95;
    northOpenings.push({ start: -bw / 2, end: bw / 2 });
    addRecessedWindow(fg, {
      centerAlong: 0, yBottom: winBottom, yTop: winTop, outerFaceCoord: northZ, spanWidth: bw,
      face: 'north', recess: WINDOW_RECESS,
      glassMat: mats.windowGlass, frameMat: mats.windowFrame, panesX: 3, panesY: 1,
    });
  } else if (facadeStyle === 'hq_punched') {
    // 대학본부 북면 6열 창 (서쪽 포티코 위 1열은 넓은 3분할 창)
    const hqBays = [
      { x: -8.0, w: 3.1, panes: 3 },
      { x: -4.2, w: 1.55, panes: 2 },
      { x: -1.7, w: 1.55, panes: 2 },
      { x: 1.3, w: 1.45, panes: 1 },
      { x: 4.5, w: 2.1, panes: 2 },
      { x: 8.1, w: 2.1, panes: 2 },
    ];
    for (let i = 0; i < hqBays.length; i++) {
      if (floorIdx === 0 && i === 0) continue; // 1층 대학본부 포티코 출입구 자리
      const bay = hqBays[i];
      northOpenings.push({ start: bay.x - bay.w / 2, end: bay.x + bay.w / 2 });
      addRecessedWindow(fg, {
        centerAlong: bay.x, yBottom: winBottom, yTop: winTop, outerFaceCoord: northZ, spanWidth: bay.w,
        face: 'north', recess: WINDOW_RECESS,
        glassMat: mats.windowGlass, frameMat: mats.windowFrame, panesX: bay.panes, panesY: 1,
      });
    }
  } else if (hasN) {
    // 추가 캠퍼스 건물 북면 창호 (균등 베이 배치)
    const cols = windowCols.north;
    const margin = 1.25;
    const gap = facadeStyle === 'campus_punched' ? 1.4 : 0.85;
    const bayW = (width - margin * 2 - gap * (cols - 1)) / cols;
    for (let i = 0; i < cols; i++) {
      const bx = -width / 2 + margin + bayW / 2 + i * (bayW + gap);
      northOpenings.push({ start: bx - bayW / 2, end: bx + bayW / 2 });
      addRecessedWindow(fg, {
        centerAlong: bx, yBottom: winBottom, yTop: winTop, outerFaceCoord: northZ, spanWidth: bayW,
        face: 'north', recess: WINDOW_RECESS,
        glassMat: isEng2Double ? mats.windowTopGlass : mats.windowGlass,
        frameMat: mats.windowFrame,
        panesX: Math.max(2, Math.round(bayW / 1.4)), panesY: 1,
      });
    }
  }

  if (hasN) {
    addFaceWallPiers(fg, {
      face: 'north', totalSpan: width, outerFaceCoord: northZ,
      yBottom: winBottom, yTop: winTop, openings: northOpenings, wallMat,
    });
  }

  // ── 남면 0.22 m 깊이 창 (제2공학관 남쪽 정면 2단 유리띠 포함)
  if (hasS) {
    const sCols = windowCols.south;
    const margin = isEng2Double ? 0.95 : 1.35;
    const gap = isEng2Double ? 0.62 : 1.1;
    const bayW = (width - margin * 2 - gap * (sCols - 1)) / sCols;
    const southOpenings = [];
    for (let i = 0; i < sCols; i++) {
      const bx = -width / 2 + margin + bayW / 2 + i * (bayW + gap);
      southOpenings.push({ start: bx - bayW / 2, end: bx + bayW / 2 });
      addRecessedWindow(fg, {
        centerAlong: bx, yBottom: winBottom, yTop: winTop, outerFaceCoord: southZ, spanWidth: bayW,
        face: 'south', recess: WINDOW_RECESS,
        glassMat: isEng2Double ? mats.windowTopGlass : mats.windowGlass,
        frameMat: mats.windowFrame,
        panesX: isEng2Double ? 4 : Math.max(2, Math.round(bayW / 1.4)),
        panesY: 1,
      });
    }
    addFaceWallPiers(fg, {
      face: 'south', totalSpan: width, outerFaceCoord: southZ,
      yBottom: winBottom, yTop: winTop, openings: southOpenings, wallMat,
    });
  }

  // ── 동면 0.22 m 깊이 창 (대학본부: 기존 2+2 4열 유지, 추가 건물: 동별 창 줄 수 자동 배치)
  if (hasE) {
    const sideSpan = depth - (hasN ? WINDOW_RECESS : 0) - (hasS ? WINDOW_RECESS : 0);
    const eastOpenings = [];
    if (facadeStyle === 'hq_punched') {
      const eastOffsets = [-4.8, -2.0, 2.0, 4.8];
      const bw = 1.5;
      for (const ez of eastOffsets) {
        eastOpenings.push({ start: ez - bw / 2, end: ez + bw / 2 });
        addRecessedWindow(fg, {
          centerAlong: -ez, yBottom: winBottom, yTop: winTop, outerFaceCoord: eastX, spanWidth: bw,
          face: 'east', recess: WINDOW_RECESS,
          glassMat: mats.windowGlass, frameMat: mats.windowFrame, panesX: 2, panesY: 1,
        });
      }
    } else {
      const eCols = windowCols.east;
      const margin = 1.8;
      const gap = facadeStyle === 'dorm1_glass' ? 1.6 : (facadeStyle === 'campus_punched' ? 1.8 : 1.1);
      const bayW = (sideSpan - margin * 2 - gap * (eCols - 1)) / eCols;
      const useReflectGlass = isDorm1Upper || facadeStyle === 'student_union';
      for (let i = 0; i < eCols; i++) {
        const ez = -sideSpan / 2 + margin + bayW / 2 + i * (bayW + gap);
        // 동쪽 1층 출입구 포티코 자리(중앙)는 건너뜀
        if (floorIdx === 0 && bData.entrance && bData.entrance.side === 'east' && Math.abs(ez) < bData.entrance.width * 0.55) {
          continue;
        }
        eastOpenings.push({ start: ez - bayW / 2, end: ez + bayW / 2 });
        addRecessedWindow(fg, {
          centerAlong: -ez, yBottom: winBottom, yTop: winTop, outerFaceCoord: eastX, spanWidth: bayW,
          face: 'east', recess: WINDOW_RECESS,
          glassMat: useReflectGlass ? mats.windowTopGlass : mats.windowGlass,
          frameMat: mats.windowFrame,
          panesX: Math.max(2, Math.round(bayW / 1.5)), panesY: 1,
        });
      }
    }
    addFaceWallPiers(fg, {
      face: 'east', totalSpan: sideSpan, outerFaceCoord: eastX,
      yBottom: winBottom, yTop: winTop, openings: eastOpenings, wallMat, cornerRadius: 0.0,
    });
  }

  // ── 서면 0.22 m 깊이 창 (제1공학관 서쪽: 기존 2열 유지, 추가 건물: 자동 배치)
  if (hasW) {
    const sideSpan = depth - (hasN ? WINDOW_RECESS : 0) - (hasS ? WINDOW_RECESS : 0);
    const westOpenings = [];
    if (bData.id === 'eng1_west') {
      const westOffsets = [-3.6, 3.6];
      const bw = 2.2;
      for (const wz of westOffsets) {
        westOpenings.push({ start: wz - bw / 2, end: wz + bw / 2 });
        addRecessedWindow(fg, {
          centerAlong: -wz, yBottom: winBottom, yTop: winTop, outerFaceCoord: westX, spanWidth: bw,
          face: 'west', recess: WINDOW_RECESS,
          glassMat: mats.windowGlass, frameMat: mats.windowFrame, panesX: 2, panesY: 1,
        });
      }
    } else {
      const wCols = windowCols.west;
      const margin = 1.6;
      const gap = facadeStyle === 'campus_punched' ? 1.8 : 1.1;
      const bayW = (sideSpan - margin * 2 - gap * (wCols - 1)) / wCols;
      for (let i = 0; i < wCols; i++) {
        const wz = -sideSpan / 2 + margin + bayW / 2 + i * (bayW + gap);
        westOpenings.push({ start: wz - bayW / 2, end: wz + bayW / 2 });
        addRecessedWindow(fg, {
          centerAlong: -wz, yBottom: winBottom, yTop: winTop, outerFaceCoord: westX, spanWidth: bayW,
          face: 'west', recess: WINDOW_RECESS,
          glassMat: mats.windowGlass, frameMat: mats.windowFrame,
          panesX: Math.max(2, Math.round(bayW / 1.5)), panesY: 1,
        });
      }
    }
    addFaceWallPiers(fg, {
      face: 'west', totalSpan: sideSpan, outerFaceCoord: westX,
      yBottom: winBottom, yTop: winTop, openings: westOpenings, wallMat, cornerRadius: 0.0,
    });
  }

  return fg;
}

// ───────────────────────────────────────────────────────────────────────────
// 9차: 학생회관 전용 층 생성 (공식 「학생회관 전경」 드론 사진, 2026-12-10)
// 벽면을 개구부 목록으로 잘라 남은 부분을 벽 조각으로 채우는 방식이라
// 면마다·층마다 창 높이가 달라도 됨 (1~2층 세로 창, 북면 출입문 등)
// ───────────────────────────────────────────────────────────────────────────

/**
 * 두께 recess 벽면 하나를 개구부 사각형만큼 비우고 나머지를 벽 조각으로 채움
 * face: north|south(span 축 = X), east|west(span 축 = world Z, - = 북)
 * openings: [{ a0, a1, y0, y1 }] — span 축 구간 × 높이 구간(층 바닥 기준)
 */
function addFaceWallWithOpenings(parent, {
  face, spanMin, spanMax, height, outerFaceCoord, openings, wallMat, recess = WINDOW_RECESS,
}) {
  const eps = 0.005;
  const cuts = new Set([spanMin, spanMax]);
  for (const o of openings) {
    cuts.add(Math.min(spanMax, Math.max(spanMin, o.a0)));
    cuts.add(Math.min(spanMax, Math.max(spanMin, o.a1)));
  }
  const xs = [...cuts].sort((a, b) => a - b);

  for (let i = 0; i < xs.length - 1; i++) {
    const s0 = xs[i];
    const s1 = xs[i + 1];
    if (s1 - s0 < eps) continue;

    // 이 세로 띠를 가로로 완전히 덮는 개구부들의 높이 구간을 빼고 남는 높이 구간 = 벽 조각
    const holes = openings
      .filter((o) => o.a0 <= s0 + eps && o.a1 >= s1 - eps)
      .map((o) => [Math.max(0, o.y0), Math.min(height, o.y1)])
      .sort((a, b) => a[0] - b[0]);
    const pieces = [];
    let cursor = 0;
    for (const [h0, h1] of holes) {
      if (h0 > cursor + eps) pieces.push([cursor, h0]);
      cursor = Math.max(cursor, h1);
    }
    if (height > cursor + eps) pieces.push([cursor, height]);

    const segW = s1 - s0;
    const segC = (s0 + s1) / 2;
    const touchesNeg = s0 <= spanMin + eps;
    const touchesPos = s1 >= spanMax - eps;
    for (const [y0, y1] of pieces) {
      const h = y1 - y0;
      let piece;
      if (face === 'north') {
        piece = makeRoundedPrism(segW, h, recess, CORNER_RADIUS, wallMat,
          { nw: touchesNeg, ne: touchesPos, se: false, sw: false }, true, true);
        piece.position.set(segC, y0, outerFaceCoord + recess / 2);
      } else if (face === 'south') {
        piece = makeRoundedPrism(segW, h, recess, CORNER_RADIUS, wallMat,
          { nw: false, ne: false, se: touchesPos, sw: touchesNeg }, true, true);
        piece.position.set(segC, y0, outerFaceCoord - recess / 2);
      } else if (face === 'east') {
        piece = makeBox(recess, h, segW, wallMat, true, true);
        piece.position.set(outerFaceCoord - recess / 2, y0 + h / 2, segC);
      } else {
        piece = makeBox(recess, h, segW, wallMat, true, true);
        piece.position.set(outerFaceCoord + recess / 2, y0 + h / 2, segC);
      }
      parent.add(piece);
    }
  }
}

/**
 * 북면 바깥 비상계단 한 층 분량 (층 그룹 안에 넣어 S08 층 쌓기 때 층과 함께 내려옴)
 * 안쪽 차로: 서 → 동으로 반 층 오름 → 동쪽 계단참 → 바깥 차로: 동 → 서로 반 층 오름 → 서쪽 계단참(다음 층 바닥)
 * 바깥 차로와 계단참 가장자리는 높이 1.1 m 흰 벽 난간 (사진의 지그재그 흰 띠)
 */
function buildExternalStairSegment(parent, { cx, length, projection, faceZ, floorH, wallMat, treadMat }) {
  const g = new THREE.Group();
  const landW = 1.4;   // 계단참 길이(X)
  const laneW = 1.3;   // 차로 폭(Z)
  const spineT = 0.22; // 가운데 벽 두께
  const railH = 1.1;
  const railT = 0.18;
  const slabT = 0.22;
  const xW = cx - length / 2;
  const xE = cx + length / 2;
  const run = length - landW * 2;
  const rise = floorH / 2;
  const ang = Math.atan2(rise, run);
  const slopeL = Math.hypot(run, rise);
  const zIn = faceZ - 0.02 - laneW / 2;
  const zSpine = faceZ - 0.02 - laneW - spineT / 2;
  const zOuterEdge = faceZ - projection;
  const zOut = zOuterEdge + railT + laneW / 2;

  // 가운데 벽 (차로 사이, 층 전체 높이)
  const spine = makeBox(run, floorH, spineT, wallMat, true, true);
  spine.position.set(cx, floorH / 2, zSpine);
  g.add(spine);

  // 안쪽 차로 계단판 (서 → 동, 0 → 반 층)
  const f1 = makeBox(slopeL, slabT, laneW, treadMat, true, true);
  f1.rotation.z = ang;
  f1.position.set(cx, rise / 2 - slabT / 2, zIn);
  g.add(f1);

  // 바깥 차로 계단판 (동 → 서, 반 층 → 다음 층)
  const f2 = makeBox(slopeL, slabT, laneW, treadMat, true, true);
  f2.rotation.z = -ang;
  f2.position.set(cx, rise * 1.5 - slabT / 2, zOut);
  g.add(f2);

  // 바깥 차로 경사 흰 벽 난간
  const rail2 = makeBox(slopeL, railH, railT, wallMat, true, true);
  rail2.rotation.z = -ang;
  rail2.position.set(cx, rise * 1.5 + railH / 2 - 0.04, zOuterEdge + railT / 2);
  g.add(rail2);

  // 동쪽 계단참 (반 층) + 북·동 난간
  const landE = makeBox(landW, slabT, projection, wallMat, true, true);
  landE.position.set(xE - landW / 2, rise - slabT / 2, faceZ - projection / 2);
  g.add(landE);
  const railEN = makeBox(landW, railH, railT, wallMat, true, true);
  railEN.position.set(xE - landW / 2, rise + railH / 2, zOuterEdge + railT / 2);
  g.add(railEN);
  const railEE = makeBox(railT, railH, projection, wallMat, true, true);
  railEE.position.set(xE - railT / 2, rise + railH / 2, faceZ - projection / 2);
  g.add(railEE);

  // 서쪽 계단참 (다음 층 바닥) + 북·서 난간
  const landWs = makeBox(landW, slabT, projection, wallMat, true, true);
  landWs.position.set(xW + landW / 2, floorH - slabT / 2, faceZ - projection / 2);
  g.add(landWs);
  const railWN = makeBox(landW, railH, railT, wallMat, true, true);
  railWN.position.set(xW + landW / 2, floorH + railH / 2, zOuterEdge + railT / 2);
  g.add(railWN);
  const railWW = makeBox(railT, railH, projection, wallMat, true, true);
  railWW.position.set(xW + railT / 2, floorH + railH / 2, faceZ - projection / 2);
  g.add(railWW);

  parent.add(g);
}

function buildStudentUnionFloor(bData, floorIdx, floorH, mats) {
  const fg = new THREE.Group();
  const { width, depth, windowCols, colors, suFacade: su } = bData;
  const wallMat = mats.getWallMat(colors.wall);
  const r = WINDOW_RECESS;
  const northZ = -depth / 2;
  const southZ = depth / 2;
  const eastX = width / 2;
  const westX = -width / 2;
  // 동·서면 벽 조각은 남·북면 벽 띠 사이만 채움 (모서리는 남·북면 띠가 덮음)
  const sideMin = northZ + r;
  const sideMax = southZ - r;
  const glass = mats.windowGlass;
  const frame = mats.windowFrame;

  // 일반 창 높이 (다른 건물과 같은 비율)
  const nb = floorH * 0.31;
  const nt = floorH * 0.78;
  // 2개 층 높이 세로 창: 아래층은 창턱부터 천장까지, 위층은 바닥부터 (층 경계는 가로 창살처럼 보임)
  const isTall = su.tallFloors.includes(floorIdx);
  const tb = isTall && floorIdx === Math.min(...su.tallFloors) ? floorH * 0.26 : 0.0;
  const tt = isTall && floorIdx === Math.max(...su.tallFloors) ? floorH * 0.86 : floorH;

  // 내부 코어 (모든 면 0.22 m 안쪽)
  const core = makeBox(width - r * 2, floorH, depth - r * 2, wallMat, true, true);
  core.position.set(0, floorH / 2, 0);
  fg.add(core);

  // ── 동면(운동장 쪽): 남쪽 끝 넓은 창 + 좁은 창 5열(1~2층은 세로 창) + 3·5층 창 위 작은 정사각 창
  const eastOps = [];
  const entranceHere = floorIdx === 0 && bData.entrance && bData.entrance.side === 'east';
  if (!entranceHere) {
    const wd = su.eastWide;
    eastOps.push({ a0: wd.z - wd.w / 2, a1: wd.z + wd.w / 2, y0: nb, y1: nt });
    addRecessedWindow(fg, {
      centerAlong: -wd.z, yBottom: nb, yTop: nt, outerFaceCoord: eastX, spanWidth: wd.w,
      face: 'east', recess: r, glassMat: glass, frameMat: frame, panesX: wd.panes, panesY: 1,
    });
  }
  for (const z of su.eastNarrowZ) {
    const w = su.eastNarrowW;
    const y0 = isTall ? tb : nb;
    const y1 = isTall ? tt : nt;
    eastOps.push({ a0: z - w / 2, a1: z + w / 2, y0, y1 });
    addRecessedWindow(fg, {
      centerAlong: -z, yBottom: y0, yTop: y1, outerFaceCoord: eastX, spanWidth: w,
      face: 'east', recess: r, glassMat: isTall ? mats.windowTopGlass : glass, frameMat: frame,
      panesX: 2, panesY: isTall ? 2 : 1,
    });
    if (su.ventFloors.includes(floorIdx)) {
      const vs = 0.45;
      const vy0 = floorH - 0.12 - vs;
      eastOps.push({ a0: z - vs / 2, a1: z + vs / 2, y0: vy0, y1: vy0 + vs });
      addRecessedWindow(fg, {
        centerAlong: -z, yBottom: vy0, yTop: vy0 + vs, outerFaceCoord: eastX, spanWidth: vs,
        face: 'east', recess: r, glassMat: mats.darkInterior, frameMat: frame, panesX: 1, panesY: 1,
        frameThick: 0.03,
      });
    }
  }
  addFaceWallWithOpenings(fg, {
    face: 'east', spanMin: sideMin, spanMax: sideMax, height: floorH,
    outerFaceCoord: eastX, openings: eastOps, wallMat,
  });

  // ── 북면: 동쪽 끝 창 + 세로 틈창, 비상계단 서쪽 계단참 쪽 층 출입문
  const northOps = [];
  for (const nw of su.northWindows) {
    northOps.push({ a0: nw.x - nw.w / 2, a1: nw.x + nw.w / 2, y0: nb, y1: nt });
    addRecessedWindow(fg, {
      centerAlong: nw.x, yBottom: nb, yTop: nt, outerFaceCoord: northZ, spanWidth: nw.w,
      face: 'north', recess: r, glassMat: glass, frameMat: frame,
      panesX: nw.w > 0.8 ? 2 : 1, panesY: 1,
    });
  }
  const st = su.stair;
  if (st) {
    const dx = st.cx - st.length / 2 + 0.75;
    const dw = 1.0;
    const dTop = Math.min(2.3, floorH - 0.3);
    northOps.push({ a0: dx - dw / 2, a1: dx + dw / 2, y0: 0.05, y1: dTop });
    addRecessedWindow(fg, {
      centerAlong: dx, yBottom: 0.05, yTop: dTop, outerFaceCoord: northZ, spanWidth: dw,
      face: 'north', recess: r, glassMat: mats.darkInterior, frameMat: frame, panesX: 1, panesY: 1,
    });
  }
  addFaceWallWithOpenings(fg, {
    face: 'north', spanMin: westX, spanMax: eastX, height: floorH,
    outerFaceCoord: northZ, openings: northOps, wallMat,
  });

  // ── 남면·서면: 사진에 보이지 않는 면 → 동면과 같은 폭 1.6 m 창을 균등 배치(추정)
  for (const face of ['south', 'west']) {
    const cols = windowCols[face];
    const isNS = face === 'south';
    const lo = isNS ? westX : sideMin;
    const hi = isNS ? eastX : sideMax;
    const outer = isNS ? southZ : westX;
    const bw = 1.6;
    const ops = [];
    for (let i = 0; i < cols; i++) {
      const c = lo + (hi - lo) * (i + 0.5) / cols;
      ops.push({ a0: c - bw / 2, a1: c + bw / 2, y0: nb, y1: nt });
      addRecessedWindow(fg, {
        centerAlong: isNS ? c : -c, yBottom: nb, yTop: nt, outerFaceCoord: outer, spanWidth: bw,
        face, recess: r, glassMat: glass, frameMat: frame, panesX: 2, panesY: 1,
      });
    }
    addFaceWallWithOpenings(fg, {
      face, spanMin: lo, spanMax: hi, height: floorH, outerFaceCoord: outer, openings: ops, wallMat,
    });
  }

  // ── 북면 바깥 비상계단 (이 층 바닥 → 다음 층 바닥)
  if (st) {
    buildExternalStairSegment(fg, {
      cx: st.cx, length: st.length, projection: st.projection, faceZ: northZ,
      floorH, wallMat, treadMat: mats.wallAccent,
    });
  }

  return fg;
}

/**
 * 10차: 산학협력관 아래 필로티 주차층 (동면만 드러남)
 * 동면: 끝 기둥·사이 기둥 사이로 주차 칸(깊이 bayDepth), 위는 위층 바닥 겸 보
 * 나머지 면: 땅에 묻히거나 계단 뒤 → 타일 벽
 */
function buildLowerParkingLevel(bData, mats) {
  const ll = bData.lowerLevel;
  const g = new THREE.Group();
  g.name = `${bData.id}_parking_level`;
  const { width, depth } = bData;
  const h = ll.height;
  const wallMat = mats.getWallMat(bData.colors.wall);
  const eastX = width / 2;
  const backX = eastX - ll.bayDepth;   // 주차 공간 안쪽 끝 (기둥 줄에서 bayDepth 안쪽)
  const frontX = eastX - ll.pierDepth; // 기둥 안쪽 면
  const zS = ll.bayZ0 !== undefined ? ll.bayZ0 : depth / 2 - 1.2;   // 주차 칸 남쪽 끝
  const zN = ll.bayZ1 !== undefined ? ll.bayZ1 : -depth / 2 + 1.2;  // 주차 칸 북쪽 끝

  // 안쪽 코어 (땅에 묻힌 쪽) + 주차 칸 밖(남·북 끝)은 기둥 줄 안쪽까지 채움
  const core = makeBox(backX + width / 2, h, depth, wallMat, true, true);
  core.position.set((backX - width / 2) / 2, h / 2, 0);
  g.add(core);
  for (const [a, b] of [[zS, depth / 2], [-depth / 2, zN]]) {
    if (b - a < 0.05) continue;
    const fill = makeBox(frontX - backX, h, b - a, wallMat, true, true);
    fill.position.set((frontX + backX) / 2, h / 2, (a + b) / 2);
    g.add(fill);
  }

  // 동면 기둥 줄 + 위 보 (얕은 기둥이라 비스듬히 봐도 주차 칸이 보임)
  const inner = zS - zN;
  const bayW = (inner - ll.pier * (ll.bays - 1)) / ll.bays;
  const ops = [];
  for (let i = 0; i < ll.bays; i++) {
    const a0 = zN + i * (bayW + ll.pier);
    ops.push({ a0, a1: a0 + bayW, y0: 0, y1: ll.bayTop });
  }
  // 계단실 세로 유리 띠 (위층 띠와 이어짐)
  for (const st of ll.strips || []) {
    ops.push({ a0: st.z - st.w / 2, a1: st.z + st.w / 2, y0: 0.35, y1: h });
    addRecessedWindow(g, {
      centerAlong: -st.z, yBottom: 0.35, yTop: h, outerFaceCoord: eastX, spanWidth: st.w,
      face: 'east', recess: WINDOW_RECESS, glassMat: iacfMaterials(mats).strip, frameMat: mats.windowFrame,
      panesX: 1, panesY: 3,
    });
  }
  addFaceWallWithOpenings(g, {
    face: 'east', spanMin: -depth / 2, spanMax: depth / 2, height: h,
    outerFaceCoord: eastX, openings: ops, wallMat, recess: ll.pierDepth,
  });

  // 주차 공간 천장(위층 바닥판)·남북 끝 벽·안쪽 어두운 벽
  const ceil = makeBox(frontX - backX + 0.02, h - ll.bayTop, inner, wallMat, true, true);
  ceil.position.set((frontX + backX) / 2, (ll.bayTop + h) / 2, (zS + zN) / 2);
  g.add(ceil);
  for (const zEnd of [zN + 0.15, zS - 0.15]) {
    const endWall = makeBox(frontX - backX + 0.02, ll.bayTop, 0.3, wallMat, true, true);
    endWall.position.set((frontX + backX) / 2, ll.bayTop / 2, zEnd);
    g.add(endWall);
  }
  const back = makeBox(0.04, ll.bayTop, inner - 0.6, mats.darkInterior, false, true);
  back.position.set(backX + 0.03, ll.bayTop / 2, (zS + zN) / 2);
  g.add(back);
  const ceilDark = makeBox(frontX - backX - 0.04, 0.03, inner - 0.62, mats.darkInterior, false, true);
  ceilDark.position.set((frontX + backX) / 2, ll.bayTop - 0.02, (zS + zN) / 2);
  g.add(ceilDark);
  return g;
}

// ───────────────────────────────────────────────────────────────────────────
// 11차: 산학협력관 전용 외관 (현장 사진 14·09·12, 옛 안내도 동면 입면)
// ───────────────────────────────────────────────────────────────────────────

let _iacfMats = null;
function iacfMaterials(mats) {
  if (_iacfMats) return _iacfMats;
  _iacfMats = {
    strip: new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.stripGlass, roughness: 0.22, metalness: 0.15, envMapIntensity: 1.1 }),
    darkStrip: new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.stripGlassDark, roughness: 0.2, metalness: 0.15, envMapIntensity: 1.0 }),
    panel: mats.getWallMat(CAMPUS_PALETTE.panelRose),
    rail: new THREE.MeshStandardMaterial({ color: 0x8b949a, roughness: 0.55, metalness: 0.25, envMapIntensity: 0.6 }),
    signFrame: new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.pergolaTeal, roughness: 0.6, metalness: 0.2, envMapIntensity: 0.6 }),
    paving: mats.parapetCap,
  };
  return _iacfMats;
}

/**
 * 아치형 유리 띠 꼭대기: 반원 유리 + 네 귀퉁이 벽(스팬드럴)
 * 벽 개구부는 yBase + width/2 까지 사각형으로 뚫어 두고 이 함수가 귀퉁이를 메움
 */
function addArchCap(parent, { face, center, yBase, width, outerFaceCoord, wallMat, glassMat, frameMat, recess = WINDOW_RECESS }) {
  const hw = width / 2;
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0);
  sh.absarc(0, 0, hw, Math.PI, 0, true);
  sh.lineTo(hw, hw + 0.02);
  sh.lineTo(-hw, hw + 0.02);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: recess, bevelEnabled: false, curveSegments: 16 });
  geo.computeVertexNormals();
  applyWorldBoxUVs(geo);
  const sp = new THREE.Mesh(geo, wallMat);
  sp.position.z = -recess;
  sp.castShadow = true;
  sp.receiveShadow = true;
  g.add(sp);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(hw, 20, 0, Math.PI), glassMat);
  disc.position.z = -(recess - 0.02);
  g.add(disc);
  const ring = new THREE.Mesh(new THREE.RingGeometry(hw - 0.05, hw, 20, 1, 0, Math.PI), frameMat);
  ring.position.z = -(recess - 0.045);
  g.add(ring);
  g.rotation.y = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 }[face];
  if (face === 'south' || face === 'north') g.position.set(center, yBase, outerFaceCoord);
  else g.position.set(outerFaceCoord, yBase, center);
  parent.add(g);
}

/**
 * 한 면의 창 하나: 벽 개구부 목록에 넣고 들어간 유리창을 붙임
 * face east·west는 a0·a1이 world Z, north·south는 X
 */
function iacfOpening(parent, ops, face, outer, a0, a1, y0, y1, glassMat, frameMat, panesX = 1, panesY = 1) {
  const lo = Math.min(a0, a1);
  const hi = Math.max(a0, a1);
  ops.push({ a0: lo, a1: hi, y0, y1 });
  const isNS = face === 'north' || face === 'south';
  addRecessedWindow(parent, {
    centerAlong: isNS ? (lo + hi) / 2 : -(lo + hi) / 2, yBottom: y0, yTop: y1, outerFaceCoord: outer,
    spanWidth: hi - lo, face, recess: WINDOW_RECESS, glassMat, frameMat, panesX, panesY,
  });
}

function buildIacfFloor(bData, floorIdx, floorH, mats) {
  const fg = new THREE.Group();
  const F = bData.iacfFacade;
  const { width, depth, colors } = bData;
  const wallMat = mats.getWallMat(colors.wall);
  const im = iacfMaterials(mats);
  const r = WINDOW_RECESS;
  const sb = F.setbacks[floorIdx] || 0;
  const northZ = -depth / 2 + sb;
  const southZ = depth / 2;
  const eastX = width / 2;
  const westX = -width / 2;
  const sideMin = northZ + r;
  const sideMax = southZ - r;
  const glass = mats.windowGlass;
  const frame = mats.windowFrame;
  const nb = floorH * 0.24;
  const nt = floorH * 0.86;

  const core = makeBox(width - r * 2, floorH, southZ - northZ - r * 2, wallMat, true, true);
  core.position.set(0, floorH / 2, (southZ + northZ) / 2);
  fg.add(core);

  // ── 동면
  const eastOps = [];
  const es = F.eastStrip;
  iacfOpening(fg, eastOps, 'east', eastX, es.z - es.w / 2, es.z + es.w / 2, 0, floorH, im.strip, frame, 1, 3);
  if (floorIdx <= 1) {
    const pg = F.panel.glass;
    const base = floorIdx === 0 ? 0 : bData.floorHeights[0];
    const y0 = Math.max(0, pg.y0 - base);
    const y1 = Math.min(floorH, pg.y1 - base);
    if (y1 > y0) eastOps.push({ a0: Math.min(pg.z0, pg.z1), a1: Math.max(pg.z0, pg.z1), y0, y1 });
    const lw = F.lowWide;
    iacfOpening(fg, eastOps, 'east', eastX, lw.z0, lw.z1, nb, nt, glass, frame, lw.panes, 1);
    if (floorIdx === 0) buildIacfPanel(fg, bData, mats, im);
  } else {
    const rows = [...F.eastRows.common, ...(F.eastRows.byFloor[floorIdx] || [])];
    for (const w of rows) {
      iacfOpening(fg, eastOps, 'east', eastX, w.z0, w.z1, nb, nt, glass, frame, w.panes, w.panes >= 3 ? 2 : 1);
    }
  }
  addFaceWallWithOpenings(fg, {
    face: 'east', spanMin: sideMin, spanMax: sideMax, height: floorH, outerFaceCoord: eastX, openings: eastOps, wallMat,
  });

  // ── 남면: 서쪽 끝 짙은 띠, 아치형 띠, 작은 창 줄
  const southOps = [];
  const ds = F.southDarkStrip;
  const ss = F.southStrip;
  const sw = F.southWindow;
  iacfOpening(fg, southOps, 'south', southZ, ds.x - ds.w / 2, ds.x + ds.w / 2, 0, floorH, im.darkStrip, frame, 1, 3);
  iacfOpening(fg, southOps, 'south', southZ, ss.x - ss.w / 2, ss.x + ss.w / 2, 0, floorH, im.strip, frame, 1, 3);
  iacfOpening(fg, southOps, 'south', southZ, sw.x - sw.w / 2, sw.x + sw.w / 2, floorH * 0.28, floorH * 0.85, glass, frame, 1, 2);
  addFaceWallWithOpenings(fg, {
    face: 'south', spanMin: westX, spanMax: eastX, height: floorH, outerFaceCoord: southZ, openings: southOps, wallMat,
  });

  // ── 북면·서면 (사진 없음: 단순 창, 추정)
  const northOps = [];
  for (const x of F.northWindows) {
    iacfOpening(fg, northOps, 'north', northZ, x - 1.2, x + 1.2, nb, nt, glass, frame, 3, 1);
  }
  addFaceWallWithOpenings(fg, {
    face: 'north', spanMin: westX, spanMax: eastX, height: floorH, outerFaceCoord: northZ, openings: northOps, wallMat,
  });
  const westOps = [];
  for (const z of F.westWindows) {
    if (z - 0.7 < sideMin || z + 0.7 > sideMax) continue;
    iacfOpening(fg, westOps, 'west', westX, z - 0.65, z + 0.65, floorH * 0.28, floorH * 0.85, glass, frame, 1, 2);
  }
  addFaceWallWithOpenings(fg, {
    face: 'west', spanMin: sideMin, spanMax: sideMax, height: floorH, outerFaceCoord: westX, openings: westOps, wallMat,
  });

  // ── 위층이 북쪽으로 더 물러나면 이 층 지붕 끝이 테라스 (바닥 + 낮은 벽 + 난간)
  const sbNext = F.setbacks[floorIdx + 1];
  if (sbNext !== undefined && sbNext > sb + 0.01) {
    const tz0 = northZ;
    const tz1 = -depth / 2 + sbNext;
    const td = tz1 - tz0;
    const pave = makeBox(width - 0.3, 0.06, td - 0.15, im.paving, false, true);
    pave.position.set(0, floorH + 0.03, (tz0 + tz1) / 2 + 0.075);
    fg.add(pave);
    const wallH = 0.45;
    const nWall = makeBox(width, wallH, 0.24, wallMat, true, true);
    nWall.position.set(0, floorH + wallH / 2, tz0 + 0.12);
    fg.add(nWall);
    for (const sx of [-1, 1]) {
      const sWall = makeBox(0.24, wallH, td, wallMat, true, true);
      sWall.position.set(sx * (width / 2 - 0.12), floorH + wallH / 2, (tz0 + tz1) / 2);
      fg.add(sWall);
    }
    const railY = floorH + 1.1;
    const topRail = makeBox(width - 0.1, 0.05, 0.05, im.rail, true, true);
    topRail.position.set(0, railY, tz0 + 0.12);
    fg.add(topRail);
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const post = makeBox(0.05, 1.1 - wallH, 0.05, im.rail, true, true);
      post.position.set(-width / 2 + 0.15 + (width - 0.3) * (i / n), floorH + wallH + (1.1 - wallH) / 2, tz0 + 0.12);
      fg.add(post);
    }
    for (const sx of [-1, 1]) {
      const sideRail = makeBox(0.05, 0.05, td, im.rail, true, true);
      sideRail.position.set(sx * (width / 2 - 0.12), railY, (tz0 + tz1) / 2);
      fg.add(sideRail);
    }
  }
  return fg;
}

/**
 * 동면 1~2층 돌출 패널(분홍빛 베이지 타일) + 2개 층 높이 큰 유리 (1층 그룹에 넣고 3층 창턱까지 올라감)
 */
function buildIacfPanel(fg, bData, mats, im) {
  const P = bData.iacfFacade.panel;
  const G = P.glass;
  const eastX = bData.width / 2;
  const zS = Math.max(P.z0, P.z1);
  const zN = Math.min(P.z0, P.z1);
  const gS = Math.max(G.z0, G.z1);
  const gN = Math.min(G.z0, G.z1);
  const x = eastX + P.proj / 2;
  const piece = (z0, z1, y0, y1) => {
    const b = makeBox(P.proj, y1 - y0, z1 - z0, im.panel, true, true);
    b.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
    fg.add(b);
  };
  piece(zN, zS, 0, G.y0);
  piece(zN, zS, G.y1, P.top);
  piece(gS, zS, G.y0, G.y1);
  piece(zN, gN, G.y0, G.y1);
  addRecessedWindow(fg, {
    centerAlong: -(gS + gN) / 2, yBottom: G.y0, yTop: G.y1, outerFaceCoord: eastX + P.proj,
    spanWidth: gS - gN, face: 'east', recess: P.proj + WINDOW_RECESS, glassMat: mats.windowGlass,
    frameMat: mats.windowFrame, panesX: G.panesX, panesY: G.panesY,
  });
}

/**
 * 글자 판 (캔버스 글자, 투명 바탕) — 간판·건물 이름
 */
function makeTextCanvas(widthPx, heightPx, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  draw(ctx, widthPx, heightPx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const KOREAN_FONT = '"Malgun Gothic", "맑은 고딕", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

function drawSpacedText(ctx, text, cx, cy, spanPx, sizePx, color) {
  ctx.font = `700 ${sizePx}px ${KOREAN_FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const n = [...text].length;
  const natural = ctx.measureText(text).width;
  const gap = spanPx && n > 1 ? Math.max(0, (spanPx - natural) / (n - 1)) : 0;
  // letterSpacing은 글자마다 뒤에 붙으므로 가운데 맞춤을 반 칸 보정
  ctx.letterSpacing = `${gap}px`;
  ctx.fillText(text, cx + gap / 2, cy);
  ctx.letterSpacing = '0px';
}

const hexCss = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

// ───────────────────────────────────────────────────────────────────────────
// 12차: 벽 글자 간판 (대학본부 「ICT폴리텍대학」)
// ───────────────────────────────────────────────────────────────────────────

const _campusAssets = {};
const CAMPUS_ASSET_URLS = {
  // 13차: 대학본부 간판 (학교 CI 글자를 사진 01 배치대로 놓은 그림, tools/make_hq_sign.py)
  hqSign: './assets/hq_sign_ci.png',
};

/**
 * 간판 그림을 장면을 만들기 전에 불러 둠 (main.js가 await). 그림이 없으면 그 간판만 빠짐
 */
export function preloadCampusAssets() {
  const load = ([key, rel]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      _campusAssets[key] = img;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = new URL(rel, import.meta.url).href;
  });
  return Promise.all(Object.entries(CAMPUS_ASSET_URLS).map(load));
}

/**
 * 벽 위 끝 띠의 글자 간판 (roofGroup 기준 좌표: y 0 = 지붕 바닥, 파라펫 위 끝 = parapetHeight)
 * 그림 한 장을 벽에서 0.06~0.15 m 떨어진 판 4장으로 겹쳐 글자 두께를 냄 (뒤 3장은 어둡게)
 */
function buildWallSign(bData, mats) {
  const S = bData.wallSign;
  const img = _campusAssets[S.image];
  const g = new THREE.Group();
  g.name = `${bData.id}_wall_sign`;
  if (!img) return g;
  const W = bData.width;
  const D = bData.depth;
  const cx = W / 2 - S.x0FromEast - S.widthM / 2;
  const cy = bData.parapetHeight - S.topBelowParapet - S.heightM / 2;
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  const front = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.7 });
  const side = new THREE.MeshStandardMaterial({ map: tex, color: 0x5c5c5c, alphaTest: 0.4, roughness: 0.6, metalness: 0.05, envMapIntensity: 0.5 });
  const geo = new THREE.PlaneGeometry(S.widthM, S.heightM);
  const offsets = [0.06, 0.09, 0.12, 0.15];
  for (const face of S.faces) {
    offsets.forEach((off, i) => {
      const m = new THREE.Mesh(geo, i === offsets.length - 1 ? front : side);
      m.receiveShadow = true;
      if (face === 'north') {
        m.rotation.y = Math.PI;
        m.position.set(cx, cy, -D / 2 - off);
      } else {
        m.position.set(cx, cy, D / 2 + off);
      }
      g.add(m);
    });
  }
  return g;
}

/**
 * 옥상 위 구조물: 남쪽 계단실 탑(아치형 띠 꼭대기·「산학협력관」 글자) + 동쪽 끝 간판 틀
 * 건물 좌표 그대로, 6층 지붕 높이(yBase)에 놓음
 */
function buildIacfTop(bData, mats) {
  const F = bData.iacfFacade;
  const T = F.tower;
  const S = F.sign;
  const g = new THREE.Group();
  g.name = 'iacf_top';
  const wallMat = mats.getWallMat(bData.colors.wall);
  const im = iacfMaterials(mats);
  const r = WINDOW_RECESS;
  const frame = mats.windowFrame;
  const W = bData.width + 0.04;
  const eastX = W / 2;
  const westX = -W / 2;
  const tz0 = T.z0;
  const tz1 = T.z1;
  const H = T.height;
  const hw = F.southStrip.w / 2;
  const archTop = T.archBase + hw + 0.02;

  // 탑 몸체
  const core = makeBox(W - r * 2, H, tz1 - tz0 - r * 2, wallMat, true, true);
  core.position.set(0, H / 2, (tz0 + tz1) / 2);
  g.add(core);
  // 남면 (아치형 띠)
  const southOps = [];
  const ss = F.southStrip;
  iacfOpening(g, southOps, 'south', tz1, ss.x - hw, ss.x + hw, 0, T.archBase, im.strip, frame, 1, 2);
  southOps[southOps.length - 1].y1 = archTop;
  addFaceWallWithOpenings(g, { face: 'south', spanMin: westX, spanMax: eastX, height: H, outerFaceCoord: tz1, openings: southOps, wallMat });
  addArchCap(g, { face: 'south', center: ss.x, yBase: T.archBase, width: ss.w, outerFaceCoord: tz1, wallMat, glassMat: im.strip, frameMat: frame });
  // 동면 (아치형 띠)
  const eastOps = [];
  const es = F.eastStrip;
  iacfOpening(g, eastOps, 'east', eastX, es.z - es.w / 2, es.z + es.w / 2, 0, T.archBase, im.strip, frame, 1, 2);
  eastOps[eastOps.length - 1].y1 = T.archBase + es.w / 2 + 0.02;
  addFaceWallWithOpenings(g, { face: 'east', spanMin: tz0 + r, spanMax: tz1 - r, height: H, outerFaceCoord: eastX, openings: eastOps, wallMat });
  addArchCap(g, { face: 'east', center: es.z, yBase: T.archBase, width: es.w, outerFaceCoord: eastX, wallMat, glassMat: im.strip, frameMat: frame });
  // 서면·북면 (막힌 벽)
  addFaceWallWithOpenings(g, { face: 'west', spanMin: tz0 + r, spanMax: tz1 - r, height: H, outerFaceCoord: westX, openings: [], wallMat });
  addFaceWallWithOpenings(g, { face: 'north', spanMin: westX, spanMax: eastX, height: H, outerFaceCoord: tz0, openings: [], wallMat });
  // 두겁
  const cap = makeBox(W + 0.08, 0.12, tz1 - tz0 + 0.08, mats.parapetCap, true, true);
  cap.position.set(0, H + 0.06, (tz0 + tz1) / 2);
  g.add(cap);

  // 「산학협력관」 청동색 글자 (남면 꼭대기, 사진 12·14·06)
  const lw = T.letterW;
  const lh = T.letterH;
  const ltex = makeTextCanvas(1024, Math.round((1024 * lh) / lw), (ctx, w, h) => {
    drawSpacedText(ctx, T.letters, w / 2, h * 0.54, w * 0.82, Math.round(h * 0.86), hexCss(CAMPUS_PALETTE.letterBronze));
  });
  const lmat = new THREE.MeshStandardMaterial({ map: ltex, transparent: true, alphaTest: 0.35, roughness: 0.45, metalness: 0.35 });
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh), lmat);
  letters.position.set(T.letterX, H - 0.35 - lh / 2, tz1 + 0.025);
  g.add(letters);

  // ── 동쪽 끝 간판 틀: 기둥 → 차양판 → 가로 루버 간판 (사진 14·09, 옛 안내도는 하늘색 퍼걸러 틀)
  const zA = Math.max(S.z0, S.z1);
  const zB = Math.min(S.z0, S.z1);
  const len = zA - zB;
  const deckY = 0.16;
  for (const px of S.postX) {
    for (let i = 0; i < S.posts; i++) {
      const pz = zA - 0.4 - ((len - 0.8) * i) / (S.posts - 1);
      const post = makeBox(0.28, S.postH - deckY, 0.28, im.signFrame, true, true);
      post.position.set(px, deckY + (S.postH - deckY) / 2, pz);
      g.add(post);
    }
  }
  const slab = makeBox(S.canopyX1 - S.canopyX0, S.slabT, len, im.signFrame, true, true);
  slab.position.set((S.canopyX0 + S.canopyX1) / 2, S.postH + S.slabT / 2, (zA + zB) / 2);
  g.add(slab);
  const panelY0 = S.postH + S.slabT;
  const plen = len - 0.4;
  const stex = makeTextCanvas(2048, Math.round((2048 * S.panelH) / plen), (ctx, w, h) => {
    const slats = 13;
    for (let i = 0; i < slats; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#d5dde2' : '#b9c5cc';
      ctx.fillRect(0, (h * i) / slats, w, h / slats + 1);
    }
    for (let i = 0; i < slats; i++) {
      ctx.fillStyle = 'rgba(120,135,145,0.55)';
      ctx.fillRect(0, (h * (i + 1)) / slats - 2, w, 2);
    }
    const blue = hexCss(CAMPUS_PALETTE.signBlue);
    drawSpacedText(ctx, S.line1, w * 0.5, h * 0.25, w * 0.46, Math.round(h * 0.3), blue);
    drawSpacedText(ctx, S.line2, w * 0.5, h * 0.68, w * 0.8, Math.round(h * 0.5), blue);
  });
  const panelFaceMat = new THREE.MeshStandardMaterial({ map: stex, roughness: 0.55, metalness: 0.2, envMapIntensity: 0.6 });
  const panelBack = makeBox(S.panelT, S.panelH, plen, im.signFrame, true, true);
  panelBack.position.set(S.panelX, panelY0 + S.panelH / 2, (zA + zB) / 2);
  g.add(panelBack);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(plen, S.panelH), panelFaceMat);
  face.rotation.y = Math.PI / 2;
  face.position.set(S.panelX + S.panelT / 2 + 0.01, panelY0 + S.panelH / 2, (zA + zB) / 2);
  g.add(face);
  const panelCap = makeBox(S.panelT + 0.1, 0.1, plen + 0.1, im.signFrame, true, true);
  panelCap.position.set(S.panelX, panelY0 + S.panelH + 0.05, (zA + zB) / 2);
  g.add(panelCap);
  return g;
}

/**
 * 옥상 흰 차양 (기둥 4개 위 평판) — 학생회관 비상계단 꼭대기 쪽
 */
function buildRoofCanopy(parent, f, wallMat) {
  const g = new THREE.Group();
  const slabT = 0.32;
  const slab = makeRoundedBox(f.width, slabT, f.depth, 0.06, wallMat, true, true);
  slab.position.set(0, f.height - slabT / 2, 0);
  g.add(slab);
  const postS = 0.36;
  const px = f.width / 2 - 0.5;
  const pz = f.depth / 2 - 0.5;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = makeBox(postS, f.height - slabT, postS, wallMat, true, true);
      post.position.set(sx * px, (f.height - slabT) / 2, sz * pz);
      g.add(post);
    }
  }
  g.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(g);
}

// ───────────────────────────────────────────────────────────────────────────
// 옥상(둥근 외곽 파라펫 + 밝은 회색 두겁 + 녹색 방수 도장 + 옥상 설비) 생성
// ───────────────────────────────────────────────────────────────────────────

function createHollowRoundedParapet(width, height, depth, thickness, radius, mat, bevel = false) {
  const outer = createRoundedRectShape(width, depth, radius, { nw: true, ne: true, se: true, sw: true });
  const iw = Math.max(0.4, width - thickness * 2);
  const id = Math.max(0.4, depth - thickness * 2);
  const hole = new THREE.Path();
  hole.moveTo(-iw / 2, -id / 2);
  hole.lineTo(iw / 2, -id / 2);
  hole.lineTo(iw / 2, id / 2);
  hole.lineTo(-iw / 2, id / 2);
  hole.closePath();
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: height,
    bevelEnabled: bevel,
    bevelSize: bevel ? 0.04 : 0,
    bevelThickness: bevel ? 0.04 : 0,
    bevelSegments: bevel ? 2 : 1,
    curveSegments: 3,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  applyWorldBoxUVs(geo);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildRoofGroup(bData, mats) {
  const rg = new THREE.Group();
  const { width, depth, parapetHeight, colors, roofFeatures } = bData;
  const wallMat = mats.getWallMat(colors.wall);
  const roofMat = colors.roof === CAMPUS_PALETTE.roofGreenHQ ? mats.roofGreenHQ : mats.roofGreen;
  const pThick = 0.36;

  // 유리 엘리베이터 탑은 속이 찬 둥근 상부 헤드 캡
  if (bData.facadeStyle === 'glass_shaft') {
    const capBox = makeRoundedBox(width, parapetHeight, depth, CORNER_RADIUS, wallMat, true, true);
    capBox.position.set(0, parapetHeight / 2, 0);
    rg.add(capBox);

    const capTrim = makeRoundedBox(width + 0.04, 0.1, depth + 0.04, 0.08, mats.parapetCap, true, true);
    capTrim.position.set(0, parapetHeight + 0.05, 0);
    rg.add(capTrim);

    const capRoof = makeBox(width - 0.55, 0.06, depth - 0.55, roofMat, false, true);
    capRoof.position.set(0, parapetHeight + 0.11, 0);
    rg.add(capRoof);
  } else {
    // 녹색 방수 옥상 바닥
    const deck = makeBox(width - pThick * 1.4, 0.16, depth - pThick * 1.4, roofMat, false, true);
    deck.position.set(0, 0.08, 0);
    rg.add(deck);

    // 외곽 0.15 m 둥근 연속 파라펫 + 밝은 회색 두겁(cap)
    const parapetWall = createHollowRoundedParapet(width, parapetHeight, depth, pThick, CORNER_RADIUS, wallMat, false);
    rg.add(parapetWall);

    const parapetCap = createHollowRoundedParapet(
      width + 0.04, 0.1, depth + 0.04, pThick + 0.04, CORNER_RADIUS, mats.parapetCap, true
    );
    parapetCap.position.y = parapetHeight;
    rg.add(parapetCap);

    // 중앙 아치탑의 가운데 돌출 크라운 (사진 01)
    if (bData.centerCrownExtra) {
      const crownW = 5.6;
      const crownH = bData.centerCrownExtra;
      const crownBaseY = parapetHeight + 0.12;
      const crown = makeRoundedBox(crownW, crownH, 0.46, 0.1, wallMat, true, true);
      crown.position.set(0, crownBaseY + crownH / 2, -depth / 2 + 0.23);
      rg.add(crown);

      const crownCap = makeRoundedBox(crownW + 0.08, 0.1, 0.52, 0.04, mats.parapetCap, true, true);
      crownCap.position.set(0, crownBaseY + crownH + 0.05, -depth / 2 + 0.23);
      rg.add(crownCap);
    }
  }

  // 옥상 설비들을 별도 서브그룹에 담아 grow 시 살짝 튀어오르게 함
  const featuresGroup = new THREE.Group();
  featuresGroup.position.y = 0.16;

  for (const feat of roofFeatures || []) {
    if (feat.type === 'pergola') {
      buildPergola(featuresGroup, feat, mats);
    } else if (feat.type === 'lattice_tower') {
      buildLatticeTower(featuresGroup, feat, mats);
    } else if (feat.type === 'penthouse') {
      buildPenthouse(featuresGroup, feat, wallMat, roofMat, mats);
    } else if (feat.type === 'hvac_row') {
      buildHvacRow(featuresGroup, feat, mats);
    } else if (feat.type === 'hatch') {
      buildHatch(featuresGroup, feat, mats);
    } else if (feat.type === 'rooftop_garden') {
      buildRooftopGarden(featuresGroup, feat, mats);
    } else if (feat.type === 'parasol') {
      buildParasol(featuresGroup, feat, mats);
    } else if (feat.type === 'dome') {
      buildRoofDome(featuresGroup, feat, mats);
    } else if (feat.type === 'skylight') {
      buildSkylight(featuresGroup, feat, mats);
    } else if (feat.type === 'canopy') {
      buildRoofCanopy(featuresGroup, feat, wallMat);
    }
  }

  rg.add(featuresGroup);
  return { roofGroup: rg, featuresGroup };
}

function buildPergola(parent, f, mats) {
  const pg = new THREE.Group();
  const postSize = 0.34;
  const beamH = 0.42;

  // 앞·뒤 기둥 열 (사진 01: 5개 수직 기둥)
  for (let i = 0; i < f.postCols; i++) {
    const px = -f.width / 2 + 0.4 + ((f.width - 0.8) / (f.postCols - 1)) * i;
    for (const sz of [-1, 1]) {
      const post = makeRoundedBox(postSize, f.height, postSize, 0.05, mats.pergolaTeal, true, true);
      post.position.set(px, f.height / 2, sz * (f.depth / 2 - 0.25));
      pg.add(post);
    }
  }

  // 상부 외곽 테두리 보
  for (const sz of [-1, 1]) {
    const longBeam = makeRoundedBox(f.width, beamH, 0.38, 0.06, mats.pergolaTeal, true, true);
    longBeam.position.set(0, f.height - beamH / 2, sz * (f.depth / 2 - 0.25));
    pg.add(longBeam);
  }
  for (const sx of [-1, 1]) {
    const endBeam = makeRoundedBox(0.38, beamH, f.depth, 0.06, mats.pergolaTeal, true, true);
    endBeam.position.set(sx * (f.width / 2 - 0.2), f.height - beamH / 2, 0);
    pg.add(endBeam);
  }

  // 남북 방향 가로 루버/서까래 12개 (사진 02 위성 줄무늬 구간 재현)
  for (let r = 0; r < f.rafterCount; r++) {
    const rx = -f.width / 2 + 0.9 + ((f.width - 1.8) / (f.rafterCount - 1)) * r;
    const rafter = makeRoundedBox(0.55, 0.26, f.depth - 0.5, 0.04, mats.pergolaTeal, true, true);
    rafter.position.set(rx, f.height - 0.14, 0);
    pg.add(rafter);
  }

  pg.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(pg);
}

function buildLatticeTower(parent, f, mats) {
  const tg = new THREE.Group();
  const mat = mats.steelTower;

  const pad = makeRoundedBox(f.baseSize + 0.8, 0.5, f.baseSize + 0.8, 0.08, mats.wallAccent, true, true);
  pad.position.set(0, 0.25, 0);
  tg.add(pad);

  const startY = 0.5;
  const mastH = f.height * 0.78;
  const levels = 5;
  const getHalf = (t) => (f.baseSize / 2) * (1 - t) + (f.topSize / 2) * t;

  const addStrut = (p1, p2, radius = 0.055) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), mat);
    cyl.position.copy(p1).add(p2).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    cyl.castShadow = true;
    tg.add(cyl);
  };

  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  for (const [cx, cz] of corners) {
    const bHalf = getHalf(0);
    const tHalf = getHalf(1);
    addStrut(
      new THREE.Vector3(cx * bHalf, startY, cz * bHalf),
      new THREE.Vector3(cx * tHalf, startY + mastH, cz * tHalf),
      0.075
    );
  }

  for (let lv = 0; lv < levels; lv++) {
    const t0 = lv / levels;
    const t1 = (lv + 1) / levels;
    const y0 = startY + mastH * t0;
    const y1 = startY + mastH * t1;
    const h0 = getHalf(t0);
    const h1 = getHalf(t1);

    for (let s = 0; s < 4; s++) {
      const [ax, az] = corners[s];
      const [bx, bz] = corners[(s + 1) % 4];
      const p00 = new THREE.Vector3(ax * h0, y0, az * h0);
      const p10 = new THREE.Vector3(bx * h0, y0, bz * h0);
      const p01 = new THREE.Vector3(ax * h1, y1, az * h1);
      const p11 = new THREE.Vector3(bx * h1, y1, bz * h1);

      addStrut(p01, p11, 0.05);
      addStrut(p00, p11, 0.04);
      addStrut(p10, p01, 0.04);
    }
  }

  const platY = startY + mastH;
  const platSize = f.topSize + 1.1;
  const platform = makeBox(platSize, 0.16, platSize, mat, true, true);
  platform.position.set(0, platY, 0);
  tg.add(platform);

  const railH = 0.95;
  for (const [cx, cz] of corners) {
    const rx = cx * (platSize / 2 - 0.06);
    const rz = cz * (platSize / 2 - 0.06);
    const post = makeBox(0.06, railH, 0.06, mat, false, false);
    post.position.set(rx, platY + railH / 2, rz);
    tg.add(post);
  }
  for (const sz of [-1, 1]) {
    const bar = makeBox(platSize, 0.06, 0.06, mat, false, false);
    bar.position.set(0, platY + railH, sz * (platSize / 2 - 0.06));
    tg.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = makeBox(0.06, 0.06, platSize, mat, false, false);
    bar.position.set(sx * (platSize / 2 - 0.06), platY + railH, 0);
    tg.add(bar);
  }

  const antOffsets = [
    [0, 0, f.height * 0.34],
    [-platSize * 0.42, 0, f.height * 0.24],
    [platSize * 0.42, 0, f.height * 0.22],
  ];
  for (const [ax, az, ah] of antOffsets) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, ah, 6), mat);
    rod.position.set(ax, platY + ah / 2, az);
    tg.add(rod);
  }

  tg.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(tg);
}

function buildPenthouse(parent, f, wallMat, roofMat, mats) {
  const g = new THREE.Group();
  const box = makeRoundedBox(f.width, f.height, f.depth, 0.14, wallMat, true, true);
  box.position.set(0, f.height / 2, 0);
  g.add(box);

  const cap = makeRoundedBox(f.width + 0.08, 0.1, f.depth + 0.08, 0.05, mats.parapetCap, true, true);
  cap.position.set(0, f.height + 0.05, 0);
  g.add(cap);

  const top = makeBox(f.width - 0.45, 0.05, f.depth - 0.45, roofMat, false, true);
  top.position.set(0, f.height + 0.11, 0);
  g.add(top);

  g.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(g);
}

function buildHvacRow(parent, f, mats) {
  const g = new THREE.Group();
  const totalW = f.count * f.width + (f.count - 1) * f.gap;
  for (let i = 0; i < f.count; i++) {
    const ux = -totalW / 2 + f.width / 2 + i * (f.width + f.gap);
    const box = makeRoundedBox(f.width, f.height, f.depth, 0.08, mats.hvacLight, true, true);
    box.position.set(ux, f.height / 2, 0);
    g.add(box);

    const grille = makeBox(f.width * 0.72, 0.05, f.depth * 0.72, mats.hvacDark, false, true);
    grille.position.set(ux, f.height + 0.025, 0);
    g.add(grille);
  }
  g.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(g);
}

function buildHatch(parent, f, mats) {
  const box = makeRoundedBox(f.width, f.height, f.depth, 0.1, mats.hvacLight, true, true);
  box.position.set(f.offsetX, f.height / 2, f.offsetZ);
  parent.add(box);

  const lid = makeRoundedBox(f.width + 0.1, 0.09, f.depth + 0.1, 0.04, mats.parapetCap, true, true);
  lid.position.set(f.offsetX, f.height + 0.045, f.offsetZ);
  parent.add(lid);
}

function buildParasol(parent, f, mats) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, f.height, 6),
    mats.hvacDark
  );
  pole.position.y = f.height / 2;
  g.add(pole);

  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(f.radius, 0.55, 8),
    mats.parasolBlue
  );
  canopy.position.y = f.height;
  canopy.castShadow = true;
  g.add(canopy);

  g.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(g);
}

function buildRooftopGarden(parent, f, mats) {
  const g = new THREE.Group();
  const planter = makeRoundedBox(f.width, 0.42, f.depth, 0.08, mats.wallAccent, true, true);
  planter.position.set(0, 0.21, 0);
  g.add(planter);

  const greenMat = new THREE.MeshStandardMaterial({
    color: CAMPUS_PALETTE.treeGreen,
    roughness: 0.92,
    envMapIntensity: 0.4,
  });
  for (const [sx, sz, r] of [[-2.4, -0.5, 1.05], [-0.2, 0.6, 0.9], [2.3, -0.4, 1.15]]) {
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), greenMat);
    bush.position.set(sx, 0.42 + r * 0.65, sz);
    bush.scale.set(1.15, 0.75, 1.05);
    bush.castShadow = true;
    bush.receiveShadow = true;
    g.add(bush);
  }

  if (f.hasParasol) {
    buildParasol(g, { offsetX: 2.2, offsetZ: -2.6, radius: 1.5, height: 2.3 }, mats);
  }

  g.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(g);
}

/**
 * 제2공학관 옥상 돔 (사진 03·06: 원형 드럼 기단 + 반구 돔)
 */
function buildRoofDome(parent, f, mats) {
  const g = new THREE.Group();
  const drumH = 0.45;
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(f.radius * 1.03, f.radius * 1.06, drumH, 20),
    mats.parapetCap
  );
  drum.position.y = drumH / 2;
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);

  const domeGeo = new THREE.SphereGeometry(f.radius, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const dome = new THREE.Mesh(domeGeo, mats.windowTopGlass);
  dome.position.y = drumH;
  dome.scale.set(1, f.height / f.radius, 1);
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  // 돔 상단 얇은 회청색 리브 링
  const capRing = new THREE.Mesh(
    new THREE.CylinderGeometry(f.radius * 0.24, f.radius * 0.28, 0.14, 12),
    mats.pergolaTeal
  );
  capRing.position.y = drumH + f.height - 0.04;
  g.add(capRing);

  g.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(g);
}

/**
 * 옥상 채광창 (제2공학관 중앙·동쪽, 산학협력관 줄무늬 채광창/루버)
 */
function buildSkylight(parent, f, mats) {
  const g = new THREE.Group();
  const baseH = f.height * 0.48;
  const curb = makeRoundedBox(f.width, baseH, f.depth, 0.08, mats.pergolaTeal, true, true);
  curb.position.y = baseH / 2;
  g.add(curb);

  const glass = makeBox(f.width - 0.36, 0.14, f.depth - 0.36, mats.windowTopGlass, false, true);
  glass.position.y = baseH + 0.07;
  g.add(glass);

  // 가로/세로 밝은 회청색 채광창 프레임 살 (위성 사진 줄무늬 재현)
  const stripes = f.stripes || 6;
  const alongZ = f.depth >= f.width;
  for (let i = 0; i < stripes; i++) {
    const frac = -0.45 + (0.9 / Math.max(1, stripes - 1)) * i;
    if (alongZ) {
      const bar = makeRoundedBox(f.width - 0.1, 0.22, 0.34, 0.04, mats.pergolaTeal, true, true);
      bar.position.set(0, baseH + 0.18, frac * f.depth);
      g.add(bar);
    } else {
      const bar = makeRoundedBox(0.34, 0.22, f.depth - 0.1, 0.04, mats.pergolaTeal, true, true);
      bar.position.set(frac * f.width, baseH + 0.18, 0);
      g.add(bar);
    }
  }

  g.position.set(f.offsetX, 0, f.offsetZ);
  parent.add(g);
}

// ───────────────────────────────────────────────────────────────────────────
// 전체 캠퍼스 도로·관람석 계단·축구장·농구장·테니스장·단순 수목 생성
// ───────────────────────────────────────────────────────────────────────────

// ── 15차(2026-12-11): 아스콘 도로·동쪽 사잇길 인도·이동식 골대 ──────────────────

// 아스콘 질감: 넓은 얼룩(보수 포장 자리, 1~3 m) + 골재 알갱이. 밝은 회색 그림을 재질 색(asphalt)에 곱함.
// 상자 UV가 6 m당 1이므로 repeat 0.5 = 그림 한 장이 12 m
let _asphaltTex = null;
function asphaltGrainTexture() {
  if (_asphaltTex) return _asphaltTex;
  const N = 512;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = N;
  const ctx = c.getContext('2d');
  const rnd = surroundRng(1511);
  ctx.fillStyle = '#e4e4e4';
  ctx.fillRect(0, 0, N, N);
  for (let i = 0; i < 30; i++) {
    const x = rnd() * N;
    const y = rnd() * N;
    const r = 24 + rnd() * 64;
    const v = Math.round(rnd() < 0.55 ? 196 + rnd() * 18 : 238 + rnd() * 14);
    for (const ox of [-N, 0, N]) {
      for (const oy of [-N, 0, N]) {
        const gr = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, `rgba(${v},${v},${v},0.6)`);
        gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
        ctx.fillStyle = gr;
        ctx.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
      }
    }
  }
  const img = ctx.getImageData(0, 0, N, N);
  const d = img.data;
  for (let p = 0; p < N * N; p++) {
    let k = (rnd() - 0.5) * 30;
    const q = rnd();
    if (q < 0.035) k += 34;            // 밝은 골재
    else if (q < 0.07) k -= 36;        // 어두운 틈
    for (let ch = 0; ch < 3; ch++) d[p * 4 + ch] = Math.max(0, Math.min(255, d[p * 4 + ch] + k));
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(0.5, 0.5);
  t.anisotropy = 4;
  _asphaltTex = t;
  return t;
}

let _roadAsphaltMat = null;
function roadAsphaltMat() {
  if (!_roadAsphaltMat) {
    _roadAsphaltMat = new THREE.MeshStandardMaterial({
      color: CAMPUS_PALETTE.asphalt,
      map: asphaltGrainTexture(),
      roughness: 0.96,
      envMapIntensity: 0.3,
    });
  }
  return _roadAsphaltMat;
}

// 인도 재질: 콘크리트 바닥(가로 줄눈 1.5 m마다) + 노랑·검정 경계석(0.5 m 줄무늬)
let _eastWalkMats = null;
function eastWalkMats() {
  if (_eastWalkMats) return _eastWalkMats;
  const ew = SITE_DATA.eastWalk;
  // 줄눈: 그림의 v 방향(상자 윗면 = 길이 방향 z)에 가는 선 하나
  const jc = document.createElement('canvas');
  jc.width = 8;
  jc.height = 64;
  const jx = jc.getContext('2d');
  jx.fillStyle = '#ffffff';
  jx.fillRect(0, 0, 8, 64);
  jx.fillStyle = '#c9c9c4';
  jx.fillRect(0, 0, 8, 3);
  const jt = new THREE.CanvasTexture(jc);
  jt.wrapS = jt.wrapT = THREE.RepeatWrapping;
  jt.colorSpace = THREE.SRGBColorSpace;
  jt.repeat.set(1, 6.0 / ew.joint);
  jt.anisotropy = 4;
  const walk = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.walkConcrete, map: jt, roughness: 0.93, envMapIntensity: 0.35 });
  // 줄무늬: 그림 가로 2칸(노랑·검정), 경계석 UV는 curbStripeUVs가 길이 방향으로 펴 줌
  const sc = document.createElement('canvas');
  sc.width = 2;
  sc.height = 1;
  const sx = sc.getContext('2d');
  sx.fillStyle = '#' + new THREE.Color(CAMPUS_PALETTE.curbYellow).getHexString();
  sx.fillRect(0, 0, 1, 1);
  sx.fillStyle = '#' + new THREE.Color(CAMPUS_PALETTE.curbBlack).getHexString();
  sx.fillRect(1, 0, 1, 1);
  const st = new THREE.CanvasTexture(sc);
  st.wrapS = st.wrapT = THREE.RepeatWrapping;
  st.colorSpace = THREE.SRGBColorSpace;
  st.magFilter = THREE.NearestFilter;
  const curb = new THREE.MeshStandardMaterial({ color: 0xffffff, map: st, roughness: 0.8, envMapIntensity: 0.35 });
  _eastWalkMats = { walk, curb };
  return _eastWalkMats;
}

// 경계석 상자: 모든 면의 u를 길이 방향(z)으로 → 윗면·옆면 모두 같은 줄무늬 (노랑+검정 한 쌍 = 2 × stripe)
function curbStripeUVs(mesh, length) {
  const pos = mesh.geometry.attributes.position;
  const uv = mesh.geometry.attributes.uv;
  const period = 2 * SITE_DATA.eastWalk.stripe;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getZ(i) + length / 2) / period, 0.5);
  uv.needsUpdate = true;
  return mesh;
}

// 인도 한 구간(상자 2개: 인도판 + 경계석)을 group 안 지역 좌표에 넣음. 지역 +z = 도로 길이 방향, -x = 서쪽
// baseY·height: 인도판 바닥 높이와 두께, off: 도로 중심선에서 인도 중심까지 (서쪽 음수)
// curbOnly: 인도판 없이 서쪽 옹벽(두께 0.3 m, 윤곽선 가운데) 안쪽 면에 붙은 줄무늬 경계석만 (경사로 구간, 사진 14)
function addEastWalkStrip(group, { length, cx = 0, baseY, height, cz = 0, rotX = 0, curbOnly = false }) {
  const ew = SITE_DATA.eastWalk;
  const m = eastWalkMats();
  const hw = SITE_DATA.roadEastDiag.width / 2;
  const off = -(hw - ew.width / 2) + 0.02;
  const strip = new THREE.Group();
  strip.position.set(cx, 0, cz);
  strip.rotation.x = rotX;
  if (curbOnly) {
    const cw = ew.rampCurbWidth;
    const curb = curbStripeUVs(makeBox(cw, height + 0.02, length, m.curb, false, true), length);
    curb.position.set(-hw + 0.15 + cw / 2, baseY + (height + 0.02) / 2, 0);
    strip.add(curb);
    group.add(strip);
    return strip;
  }
  const walk = makeBox(ew.width - 0.04, height, length, m.walk, false, true);
  walk.position.set(off, baseY + height / 2, 0);
  strip.add(walk);
  const curb = curbStripeUVs(makeBox(ew.curbWidth, height + 0.02, length, m.curb, false, true), length);
  curb.position.set(off + ew.width / 2 - ew.curbWidth / 2 - 0.02, baseY + (height + 0.02) / 2, 0);
  strip.add(curb);
  group.add(strip);
  return strip;
}

// 골대 그물 그림: 투명 바탕에 흰 그물코 선 (그물코 0.15 m)
let _goalNetTex = null;
function goalNetTexture() {
  if (_goalNetTex) return _goalNetTex;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillRect(0, 0, 3, 32);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  _goalNetTex = t;
  return t;
}

const GOAL_TYPES = {
  futsal: { width: 3.0, height: 2.0, topDepth: 0.8, baseDepth: 1.4 },
  box: { width: 3.0, height: 1.2, topDepth: 1.0, baseDepth: 1.0 },
};
const GOAL_NET_CELL = 0.15;
const GOAL_TUBE = 0.09;

// 이동식 골대: 흰 관(앞 기둥·가로대·윗면 틀·뒤 경사(상자형은 수직) 기둥·바닥 틀) + 반투명 그물(윗면·뒷면·양옆)
// 지역 좌표: 입구가 +z, 골대 앞면 z = 0, 뒤쪽이 -z
function buildMobileGoals(siteGroup) {
  const frameMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.goalFrame, roughness: 0.5, envMapIntensity: 0.55 });
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: goalNetTexture(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.9,
    envMapIntensity: 0.3,
  });
  const up = new THREE.Vector3(0, 1, 0);
  const tube = (g, a, b) => {
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    const m = makeBox(GOAL_TUBE, len + GOAL_TUBE, GOAL_TUBE, frameMat, true, false);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.setFromUnitVectors(up, dir.normalize());
    g.add(m);
  };
  const net = (g, pts) => {
    const p = pts.map((q) => new THREE.Vector3(...q));
    const e1 = p[1].clone().sub(p[0]).normalize();
    const n = e1.clone().cross(p[3].clone().sub(p[0])).normalize();
    const e2 = n.clone().cross(e1);
    const pos = [];
    const uv = [];
    for (const q of p) {
      pos.push(q.x, q.y, q.z);
      const r = q.clone().sub(p[0]);
      uv.push(r.dot(e1) / GOAL_NET_CELL, r.dot(e2) / GOAL_NET_CELL);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, netMat);
    m.castShadow = false;
    m.receiveShadow = false;
    g.add(m);
  };
  const goals = new THREE.Group();
  goals.name = 'mobile_goals';
  for (const spec of SITE_DATA.mobileGoals) {
    const t = GOAL_TYPES[spec.type];
    const hw = t.width / 2;
    const H = t.height;
    const r = GOAL_TUBE / 2;
    const dt = -t.topDepth;
    const db = -t.baseDepth;
    const g = new THREE.Group();
    g.name = `goal_${spec.type}`;
    // 앞 기둥 2개 + 가로대
    tube(g, [-hw, 0, 0], [-hw, H, 0]);
    tube(g, [hw, 0, 0], [hw, H, 0]);
    tube(g, [-hw, H, 0], [hw, H, 0]);
    // 윗면 틀 (옆 2개 + 뒤 1개)
    tube(g, [-hw, H, 0], [-hw, H, dt]);
    tube(g, [hw, H, 0], [hw, H, dt]);
    tube(g, [-hw, H, dt], [hw, H, dt]);
    // 뒤 기둥 (풋살형은 경사, 상자형은 수직)
    tube(g, [-hw, H, dt], [-hw, r, db]);
    tube(g, [hw, H, dt], [hw, r, db]);
    // 바닥 틀 (옆 2개 + 뒤 1개)
    tube(g, [-hw, r, 0], [-hw, r, db]);
    tube(g, [hw, r, 0], [hw, r, db]);
    tube(g, [-hw, r, db], [hw, r, db]);
    // 그물: 윗면, 뒷면, 왼쪽·오른쪽 옆면
    net(g, [[-hw, H, 0], [hw, H, 0], [hw, H, dt], [-hw, H, dt]]);
    net(g, [[-hw, H, dt], [hw, H, dt], [hw, 0.02, db], [-hw, 0.02, db]]);
    net(g, [[-hw, 0.02, 0], [-hw, H, 0], [-hw, H, dt], [-hw, 0.02, db]]);
    net(g, [[hw, 0.02, 0], [hw, H, 0], [hw, H, dt], [hw, 0.02, db]]);
    g.position.set(spec.x, spec.y ?? 0.06, spec.z);   // 구장 윗면 0.06, 코트 윗면 0.07
    g.rotation.y = spec.yaw;
    goals.add(g);
  }
  siteGroup.add(goals);
  return goals;
}

// 18차: 이동식 농구대 (사진 09·13). 지역 좌표: 백보드 앞면 z = 0이 +z를 봄, 받침·트러스는 -z 쪽
const HOOP = {
  tube: 0.08, boardW: 1.8, boardH: 1.05, boardBottom: 2.9, rimY: 3.05, rimR: 0.225,
  overhang: 1.8, baseLen: 2.4, baseHalfW: 0.8, trussHalfW: 0.35,
};
function buildMobileHoops(siteGroup) {
  const H = HOOP;
  const frameMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.goalFrame, roughness: 0.5, envMapIntensity: 0.55 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xfbfbfa, roughness: 0.35, envMapIntensity: 0.6 });
  const markMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.6, envMapIntensity: 0.3 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8402a, roughness: 0.45, metalness: 0.2, envMapIntensity: 0.5 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x2c4f93, roughness: 0.8, envMapIntensity: 0.35 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.8, envMapIntensity: 0.3 });
  const up = new THREE.Vector3(0, 1, 0);
  const tube = (g, a, b, w = H.tube) => {
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = dir.length();
    const m = makeBox(w, len + w, w, frameMat, true, false);
    m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    m.quaternion.setFromUnitVectors(up, dir.normalize());
    g.add(m);
  };
  const r = H.tube / 2;
  const zF = -H.overhang;                 // 받침 앞 (보호대 자리)
  const zR = -H.overhang - H.baseLen;     // 받침 뒤
  // 트러스 옆면 (지역 z, y): 위 현은 받침 뒤 기둥 꼭대기 → 백보드 뒤 윗부분, 아래 현은 받침 가운데 → 백보드 아래 끝
  const zA = zR + 0.2, yA = 0.95;
  const zTop = -0.12, yTop = 3.4;
  const zC = zF - 0.8, yC = r;
  const zD = -0.12, yD = H.boardBottom - 0.1;
  const upperY = (z) => yA + (z - zA) * (yTop - yA) / (zTop - zA);
  const lowerY = (z) => yC + (z - zC) * (yD - yC) / (zD - zC);
  const hoops = new THREE.Group();
  hoops.name = 'mobile_hoops';
  for (const spec of SITE_DATA.mobileHoops) {
    const g = new THREE.Group();
    g.name = 'hoop';
    // 백보드 + 안쪽 사각형(0.59 × 0.45 m, 아래 끝이 림 높이) + 림
    const board = makeBox(H.boardW, H.boardH, 0.05, boardMat, true, false);
    board.position.set(0, H.boardBottom + H.boardH / 2, -0.025);
    g.add(board);
    const sqW = 0.59, sqH = 0.45, lw = 0.05;
    for (const [w, h, x, y] of [
      [sqW, lw, 0, H.rimY], [sqW, lw, 0, H.rimY + sqH], [lw, sqH, -sqW / 2, H.rimY + sqH / 2], [lw, sqH, sqW / 2, H.rimY + sqH / 2],
    ]) {
      const m = makeBox(w, h, 0.006, markMat, false, false);
      m.position.set(x, y, 0.004);
      g.add(m);
    }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(H.rimR, 0.018, 6, 20), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, H.rimY, 0.15 + H.rimR);
    rim.castShadow = true;
    g.add(rim);
    const bracket = makeBox(0.12, 0.05, 0.16, rimMat, false, false);
    bracket.position.set(0, H.rimY - 0.02, 0.08);
    g.add(bracket);
    // 트러스 팔 2줄 (x = ±trussHalfW)
    const zs = [zC, zC + 0.55, zC + 1.1, zC + 1.65, zC + 2.2, zD];
    for (const sx of [-1, 1]) {
      const x = sx * H.trussHalfW;
      tube(g, [x, r, zA], [x, yA, zA]);                          // 뒤 기둥
      tube(g, [x, yA, zA], [x, yTop, zTop]);                     // 위 현
      tube(g, [x, yC, zC], [x, yD, zD]);                         // 아래 현
      tube(g, [x, r, zF], [x, lowerY(zF), zF]);                  // 앞 기둥 (보호대 안)
      tube(g, [x, upperY(zC), zC], [x, yC, zC], H.tube * 0.8);   // 첫 세로대
      for (let i = 0; i + 1 < zs.length; i++) {
        tube(g, [x, lowerY(zs[i]), zs[i]], [x, upperY(zs[i + 1]), zs[i + 1]], H.tube * 0.7);   // 빗대
        tube(g, [x, lowerY(zs[i + 1]), zs[i + 1]], [x, upperY(zs[i + 1]), zs[i + 1]], H.tube * 0.7); // 세로대
      }
    }
    // 두 트러스를 잇는 가로대
    for (const [y, z] of [[yA, zA], [yTop, zTop], [yD, zD], [upperY(zs[2]), zs[2]], [lowerY(zs[3]), zs[3]]]) {
      tube(g, [-H.trussHalfW, y, z], [H.trussHalfW, y, z]);
    }
    // 백보드 뒤 받침대 (트러스 위 현 끝 → 백보드 뒷면 양옆)
    for (const sx of [-1, 1]) tube(g, [sx * H.trussHalfW, yTop, zTop], [sx * 0.75, H.boardBottom + 0.85, -0.06], H.tube * 0.7);
    // 바닥 틀 (옆 레일 2개 + 가로대 3개) + 바퀴 4개
    for (const sx of [-1, 1]) tube(g, [sx * H.baseHalfW, r, zF], [sx * H.baseHalfW, r, zR]);
    for (const z of [zF, zC, zR]) tube(g, [-H.baseHalfW, r, z], [H.baseHalfW, r, z]);
    for (const sx of [-1, 1]) for (const z of [zF - 0.1, zR + 0.1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx * (H.baseHalfW + 0.06), 0.08, z);
      g.add(w);
    }
    // 앞쪽 파란 보호대 (사진 09 동쪽 골대·13)
    const pad = makeBox(1.0, 1.3, 0.35, padMat, true, true);
    pad.position.set(0, 0.65, zF + 0.05);
    g.add(pad);
    g.position.set(spec.x, spec.y ?? 0.06, spec.z);
    g.rotation.y = spec.yaw;
    hoops.add(g);
  }
  siteGroup.add(hoops);
  return hoops;
}

// 17차: 코트 바닥 흰 글자 (사진 09 DREAM·PASSION·ICT 인재의 요람). 글자 한 자씩 간격을 두고 캔버스에 그려 바닥 판에 붙임
// cap: 글자 높이(m), spacing: 글자 사이(글자 높이 비율), rotY: π/2면 동쪽에서 읽는 세로 방향(남→북으로 읽힘)
function courtFloorText({ text, x, z, cap, spacing = 0.1, rotY = 0 }) {
  const px = 160;
  const font = `800 ${px}px "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = font;
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const gap = spacing * px;
  const pad = px * 0.15;
  c.width = Math.ceil(widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1) + pad * 2);
  c.height = Math.ceil(px * 1.3);
  ctx.font = font;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  let cx = pad;
  chars.forEach((ch, i) => {
    ctx.fillText(ch, cx, c.height / 2);
    cx += widths[i] + gap;
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const h = cap * 1.3 * (c.height / (px * 1.3)) / 0.72;   // 캔버스 높이 ↔ 대문자 높이(글꼴 크기의 약 0.72)
  const w = h * (c.width / c.height);
  const geo = new THREE.PlaneGeometry(w, h);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, depthWrite: false, roughness: 0.85, envMapIntensity: 0.35,
    polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, 0.058, z);
  m.rotation.y = rotY;
  m.receiveShadow = true;
  m.name = 'court_text';
  return m;
}

let _yardLineMat = null;
function lineMatFor() {
  if (!_yardLineMat) {
    _yardLineMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.courtLine, roughness: 0.85, envMapIntensity: 0.35 });
  }
  return _yardLineMat;
}

/**
 * 10차: 산학협력관 동쪽 낮은 주차 마당의 평면 윤곽 (바닥판 구멍·옹벽 공용)
 * 동쪽 외곽 도로 중심선 위 거리 s(북쪽 끝 0 → 남쪽 끝 length)로 경사로 위치를 잡음
 */
function iacfLowerYardOutline() {
  const ly = SITE_DATA.iacfLowerYard;
  const rd = SITE_DATA.roadEastDiag;
  const angle = THREE.MathUtils.degToRad(rd.angleDeg);
  const sA = Math.sin(angle);
  const cA = Math.cos(angle);
  const north = { x: rd.cx - (rd.length / 2) * sA, z: rd.cz - (rd.length / 2) * cA };
  // off: 도로 중심선에서 동쪽(+)·서쪽(-)으로 떨어진 거리
  const roadPt = (sAlong, off) => ({ x: north.x + sAlong * sA + off * cA, z: north.z + sAlong * cA - off * sA });
  const hw = rd.width / 2;
  const s0 = (ly.apronZ1 - north.z) / cA;              // 경사로 시작(마당 남쪽 끝선)
  const s1 = s0 + ly.rampLength;                        // 경사로 끝(지면 높이)
  const edgeAtZ = (off, z) => roadPt((z - north.z + off * sA) / cA, off);
  const eastAtApron = edgeAtZ(hw, ly.apronZ1);
  const westAtApron = edgeAtZ(-hw, ly.apronZ1);
  const poly = [
    { x: ly.x0, z: ly.z0 },
    { x: ly.x1, z: ly.z0 },
    { x: ly.x1, z: ly.apronZ1 },
    eastAtApron,
    roadPt(s1, hw),
    roadPt(s1, -hw),
    westAtApron,
    { x: ly.apronX0, z: ly.apronZ1 },
    { x: ly.apronX0, z: ly.z1 },
    { x: ly.x0, z: ly.z1 },
  ];
  return { poly, roadPt, s0, s1, angle, hw, eastAtApron, westAtApron };
}

/**
 * 10차: 낮은 주차 마당 바닥·진입 경사로·옹벽·난간·남면 앞 계단·주차선
 */
function buildIacfLowerYard(siteGroup, mats, roadMat, lineMat, o) {
  const ly = SITE_DATA.iacfLowerYard;
  const D = ly.depth;
  const g = new THREE.Group();
  g.name = 'iacf_lower_yard';
  const concrete = new THREE.MeshStandardMaterial({ color: 0xc9ccc6, roughness: 0.93, envMapIntensity: 0.35 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x7d858b, roughness: 0.6, metalness: 0.2, envMapIntensity: 0.5 });
  const whiteMat = mats.getWallMat(CAMPUS_PALETTE.wallWhite);
  // 10차~14차: 지면 위 도로(옅은 회색)와 구분되게 마당·경사로만 진한 아스팔트 색(0x8f979d)이었음
  // 15차: 지면 도로도 아스콘이 되어 같은 재질(roadMat = roadAsphaltMat())을 그대로 씀

  // 1) 마당 바닥 (산학협력관 주차층 바닥 높이)
  const fx0 = ly.apronX0;
  const fx1 = ly.x1;
  const fz0 = ly.z0;
  const fz1 = ly.apronZ1;
  const floor = makeBox(fx1 - fx0 + 0.3, 0.1, fz1 - fz0 + 0.3, roadMat, false, true);
  floor.position.set((fx0 + fx1) / 2, -D - 0.05, (fz0 + fz1) / 2);
  g.add(floor);

  // 2) 진입 경사로 (동쪽 외곽 도로를 따라 지면 → 마당, 북쪽 끝 1 m는 마당 바닥 밑으로 묻어 틈 방지)
  const slope = Math.atan2(D, ly.rampLength);
  const mid = o.roadPt((o.s0 + o.s1) / 2, 0);
  const rampG = new THREE.Group();
  rampG.position.set(mid.x, 0, mid.z);
  rampG.rotation.y = o.angle;
  const slabT = 0.3;
  const extra = 1.0;
  const ramp = makeBox(SITE_DATA.roadEastDiag.width, slabT, ly.rampLength + extra, roadMat, false, true);
  ramp.rotation.x = -slope;
  const zc = -extra / 2;
  ramp.position.set(0, -D / 2 + zc * Math.tan(slope) - slabT / (2 * Math.cos(slope)), zc);
  rampG.add(ramp);
  // 15차: 경사로 서쪽 옹벽 밑 노랑·검정 줄무늬 경계석 (사진 14: 경사로에는 인도 없이 왼쪽 옹벽 밑에 줄무늬 경계석)
  // 경사로 판과 같은 기울기·바닥, 두께만 rise 더 큼 → 윗면이 경사로 윗면보다 rise 높음
  {
    const rise = SITE_DATA.eastWalk.rise;
    const nY = Math.cos(slope);
    const nZ = -Math.sin(slope);
    addEastWalkStrip(rampG, {
      length: ly.rampLength + extra,
      baseY: -(slabT + rise) / 2,
      height: slabT + rise,
      rotX: -slope,
      cz: ramp.position.z + nZ * (rise / 2),
      curbOnly: true,
    }).position.y = ramp.position.y + nY * (rise / 2);
  }
  g.add(rampG);

  // 3) 옹벽 (윤곽선 위에 두께 0.3 m, 지면보다 0.12 m 높은 두겁) + 난간
  const wallTop = 0.12;
  const addWall = (a, b, { rail = true } = {}) => {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(-dz, dx);
    const t = 0.3;
    const w = makeBox(len + t, D + wallTop + 0.05, t, concrete, true, true);
    w.position.set((a.x + b.x) / 2, (wallTop - D - 0.05) / 2, (a.z + b.z) / 2);
    w.rotation.y = ang;
    g.add(w);
    if (!rail) return;
    const railH = 1.0;
    const top = makeBox(len, 0.06, 0.06, railMat, true, true);
    top.position.set((a.x + b.x) / 2, wallTop + railH, (a.z + b.z) / 2);
    top.rotation.y = ang;
    g.add(top);
    const n = Math.max(1, Math.round(len / 2.2));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const post = makeBox(0.07, railH, 0.07, railMat, true, true);
      post.position.set(a.x + dx * u, wallTop + railH / 2, a.z + dz * u);
      g.add(post);
    }
  };
  const P = o.poly;
  addWall(P[0], P[1]);                         // 북쪽 (산학협력관 북면 선 연장)
  addWall(P[1], P[2]);                         // 동쪽 옹벽
  addWall(P[2], P[3]);                         // 경사로 동쪽 어깨
  addWall(P[3], P[4]);                         // 경사로 동쪽 옹벽
  addWall(P[5], P[6]);                         // 경사로 서쪽 옹벽 (사진 14 왼쪽 높은 옹벽)
  addWall(P[6], P[7]);                         // 계단 마당 남쪽 옹벽
  const st = ly.stair;
  addWall(P[7], { x: ly.apronX0, z: ly.z1 + st.width }); // 계단 마당 서쪽 (계단 꼭대기 자리는 비움)

  // 4) 남면 앞 흰 계단 (마당 → 운동장 쪽 지면, 서쪽으로 오름) + 경사 흰 벽 난간
  const rise = D / st.steps;
  const run = (st.xBottom - st.xTop) / st.steps;
  const zS = ly.z1 + st.width / 2;
  for (let i = 0; i < st.steps; i++) {
    const h = rise * (i + 1);
    const step = makeBox(run + 0.02, h, st.width, whiteMat, true, true);
    step.position.set(st.xBottom - run * (i + 0.5), -D + h / 2, zS);
    g.add(step);
  }
  const sLen = Math.hypot(st.xBottom - st.xTop, D);
  const sAng = Math.atan2(D, st.xBottom - st.xTop);
  const parapet = makeBox(sLen, 1.0, 0.18, whiteMat, true, true);
  parapet.rotation.z = -sAng;
  parapet.position.set((st.xTop + st.xBottom) / 2, -D / 2 + 0.5, ly.z1 + st.width - 0.09);
  g.add(parapet);

  // 5) 마당 동쪽 주차선 (위성 03: 동면 앞 주차장)
  const ps = ly.parkingStalls;
  for (let z = ps.z0; z <= ps.z1 + 0.01; z += ps.pitch) {
    const l = makeBox(ps.x1 - ps.x0, 0.02, 0.12, lineMat, false, true);
    l.position.set((ps.x0 + ps.x1) / 2, -D + 0.012, z);
    g.add(l);
  }
  const back = makeBox(0.12, 0.02, ps.z1 - ps.z0, lineMat, false, true);
  back.position.set(ps.x0, -D + 0.012, (ps.z0 + ps.z1) / 2);
  g.add(back);

  siteGroup.add(g);
}

// ───────────────────────────────────────────────────────────────────────────
// 14차(2026-12-10, 운영자 「아파트제외한 주변 경관도 동일하게 맞춰줘」): 캠퍼스 바깥 주변 경관
// 근거: 위성 03을 건물·운동장 귀퉁이 18곳으로 모형 좌표에 맞춰 편 그림
//       (tools/sat_to_model.py → out/build14/위성_모형좌표_정합.png) 위에서 읽은 값,
//       현장 사진 09·12(제2공학관 북쪽 낮은 건물·생울타리 비탈, 동쪽 코트 옆 큰 나무 줄), 11(서쪽 소나무), 14(동쪽 진입로 둘레 숲)
// 아파트(사진 뒤쪽 고층)는 넣지 않음. 모형의 동쪽 도로·마당이 위성보다 약 5 m 동쪽이라 동쪽 요소도 그만큼 옮김.
// 위치는 위성 1 px ≈ 0.26 m 판독값과 추정이 섞여 있음 (README_추정목록 9절).
// ───────────────────────────────────────────────────────────────────────────
export const SURROUND_DATA = {
  // 모형 받침판: 이 안에 주변 경관을 깔고, 바깥은 받침판 아래 흰 스튜디오 바닥
  base: { x0: -142, x1: 118, z0: -192, z1: 74, radius: 2.5, thickness: 5.0 },
  // 캠퍼스 안쪽(지금처럼 흰 바닥으로 두는 곳). 바깥 풀밭은 이 윤곽을 비우고 깖
  campus: [
    [-57.5, -121], [-46, -121], [-46, -136.5], [47.5, -136.5], [47.5, -96],
    [52.5, -60], [63, -16], [63, 13], [28, 13], [28, 10.5], [-52, 10.5],
    [-56, -4], [-77, -4], [-77.5, -16], [-97, -16], [-97, -57.5], [-83.5, -58],
    [-83.5, -87.5], [-57.5, -87.5],
  ],
  // 도로: 중심선(부드럽게 이음), 차로 폭, 양쪽 보도 폭, 표시선
  roads: [
    // 위성 03 왼쪽 위 대각선 큰길(지도 표기 순암로): 4차로 13 m + 보도 3 m, 서쪽 보도 옆 붉은 자전거길
    { id: 'west_big', width: 13, walk: 3, bike: true, marking: 'double', laneDash: 3.25,
      pts: [[-66, -194], [-72, -166], [-79, -140], [-95, -100], [-110, -70], [-120, -45], [-129, -22], [-136, -4], [-144, 10]],
      crosswalks: [-127] },
    // 정문 갈림길에서 북서쪽으로 가는 길 (위성 03 왼쪽 위 끝)
    { id: 'west_branch', width: 9, walk: 2.5, marking: 'single', pts: [[-84, -132], [-104, -139.5], [-144, -153]] },
    // 남서쪽 순암로 (위성 03 왼쪽 아래 벚나무 길, 북쪽 가장자리에 세운 차)
    { id: 'southwest', width: 7, walk: 2, marking: 'single',
      pts: [[-134, -3], [-118, 4], [-100, 13], [-80, 24], [-60, 35], [-40, 47], [-22, 59], [-8, 70], [-3, 76]] },
    // 북쪽 길: 제2공학관 북쪽 주차 줄 앞 → 동쪽 공원 북쪽 (위성 03 위쪽 두 줄 선)
    { id: 'north', width: 6, walk: 1.5, marking: 'single',
      pts: [[120, -179], [90, -166], [62, -154], [44, -147.5], [20, -146], [-20, -146], [-50, -148], [-64, -153], [-73, -163]] },
    // 정문 진입로: 서쪽 큰길 → 캠퍼스 북서쪽 모퉁이 (북쪽 도로·서쪽 도로가 만나는 곳)
    { id: 'gate', width: 6.5, walk: 1.5, marking: 'none', pts: [[-85, -125.5], [-74, -121.5], [-62, -117], [-54, -114]] },
    // 동쪽 순암로 남쪽 연장 (대학본부 동쪽 굽은 길 끝 → 받침판 남쪽 끝, 위성 03 오른쪽 아래)
    { id: 'east_south', width: 6.2, walk: 1.5, marking: 'single', pts: [[59, 13], [59.5, 30], [60.5, 50], [62, 76]] },
  ],
  // 바닥 구역 (나무는 forest·sparse·park 구역에 흩어 심음)
  zones: [
    // 서쪽 큰길과 행복관·학생회관 사이 비탈 숲 (위성 03, 사진 11 소나무)
    { type: 'forest', id: 'west', spacing: 5.6, pine: 0.3,
      pts: [[-66, -150], [-46, -142.5], [-46, -121], [-57.5, -121], [-57.5, -87.5], [-83.5, -87.5], [-83.5, -58], [-97, -57.5], [-97, -16], [-77.5, -16], [-77, -4], [-94, 6], [-118, 4], [-133, -2], [-129, -22], [-120, -45], [-110, -70], [-95, -100], [-79, -140], [-75, -155]] },
    // 제1공학관 남쪽 나무 띠 (위성 03 건물 남쪽 짙은 녹색 띠)
    { type: 'forest', id: 'south_belt', spacing: 7.5, pine: 0.15, hMax: 7.5,
      pts: [[-77, -4], [-56, -4], [-52, 10.5], [28, 10.5], [28, 13], [34, 13], [34, 19], [-58, 19], [-62, 24], [-94, 6]] },
    // 남쪽 밭 둘레 풀밭 (나무 드문드문)
    { type: 'sparse', id: 'south_field', spacing: 11, skip: 0.45,
      pts: [[-118, 4], [-94, 6], [-62, 24], [-58, 19], [34, 19], [34, 40], [28, 74], [-3, 74], [-8, 70], [-22, 59], [-40, 47], [-60, 35], [-80, 24], [-100, 13]] },
    // 남서쪽 순암로 남쪽 숲
    { type: 'forest', id: 'south', spacing: 6, pine: 0.1,
      pts: [[-142, 8], [-134, -3], [-118, 4], [-100, 13], [-80, 24], [-60, 35], [-40, 47], [-22, 59], [-8, 70], [-3, 74], [-142, 74]] },
    // 전기차충전소 남쪽 숲
    { type: 'forest', id: 'se', spacing: 6.2, pts: [[34, 40], [56.5, 40.5], [57.5, 74], [28, 74]] },
    // 동쪽 순암로 동쪽 숲 띠 (위성 03 오른쪽 도로와 공사장 사이)
    { type: 'forest', id: 'east', spacing: 5.8,
      pts: [[49.5, -84], [84, -88], [86, 0], [62.5, 0], [63, -16], [52.5, -60]] },
    // 남동쪽 끝 숲 (위성 03 바깥, 추정)
    { type: 'forest', id: 'far_se', spacing: 6.5, pts: [[80, 0], [86, 12], [118, 12], [118, 74], [64, 74], [63.5, 42], [80, 42]] },
    // 북쪽 길 북쪽 숲·학교 자리 (위성 03 바깥, 사진 09·12)
    { type: 'forest', id: 'north', spacing: 6.2, pine: 0.15,
      pts: [[-62, -192], [118, -192], [118, -182], [90, -169.5], [62, -157.5], [44, -151], [20, -149.5], [-20, -149.5], [-50, -151.5], [-63, -157]] },
    // 서쪽 큰길 건너 상가 쪽 포장 바닥 (위성 03 왼쪽 위)
    { type: 'urban', id: 'west_town',
      pts: [[-142, -192], [-76, -192], [-82, -166], [-89, -140], [-105, -100], [-120, -72], [-130, -46], [-139, -24], [-142, -17]] },
    // 동쪽 맨 끝 공사장 맨땅 (위성 03 오른쪽 끝)
    { type: 'bare', id: 'works', pts: [[84, -88], [118, -92], [118, 12], [86, 12]] },
  ],
  // 원형 공원 (위성 03 오른쪽 위: 둥근 산책로·가운데 잔디 원·남서쪽 계단식 단)
  park: {
    cx: 78, cz: -116, ringR: 26, ringW: 3.0, innerR: 13, innerW: 2.2,
    terraces: { r0: 16.5, r1: 23.2, count: 4, thetaStartDeg: 195, thetaLenDeg: 72 },
    pts: [[47.5, -136.5], [47.5, -96], [49.5, -84], [84, -88], [118, -92], [118, -175], [90, -162.5], [62, -150.5], [44, -144], [44, -136.5]],
    paths: [
      [[56.9, -133.7], [50, -140], [46, -145]],
      [[78, -143.5], [78, -151], [78, -159.5]],
      [[105.5, -116], [112, -115.5], [118.5, -115]],
      [[68.6, -90.2], [60, -84], [50.5, -78]],
    ],
    pergola: { x: 60.5, z: -121.5, w: 4.2, d: 3.2, h: 2.6 },
  },
  // 밭 (위성 03 제1공학관 남쪽 갈색 밭, 고랑 방향은 사진 판독)
  farms: [
    { pts: [[-56, 21], [-31, 21], [-31, 32], [-56, 30]], tone: 'soil', angleDeg: 0 },
    { pts: [[-27, 21], [5, 21], [5, 33], [-27, 35]], tone: 'crop', angleDeg: 90 },
    { pts: [[9, 22], [31, 22], [29, 35], [9, 38]], tone: 'soil', angleDeg: 35 },
    { pts: [[-18, 40], [4, 38], [8, 48], [-13, 53]], tone: 'soil', angleDeg: 100 },
  ],
  // 주차장 바닥과 주차 칸 줄 (p: 줄 시작, d: 줄 방향, f: 칸 깊이 방향, n: 칸 수, fill: 차 있는 비율)
  lots: [
    [[34, 14.5], [56.5, 14.5], [56.5, 40], [34, 40]],          // 대학본부 남동쪽 (전기차충전소)
    [[62.5, 0], [80, 0], [80, 42], [62.5, 42]],                 // 동쪽 순암로 동편 두 줄 주차
    [[-46, -142.5], [15, -142.5], [15, -136.5], [-46, -136.5]], // 제2공학관 북쪽 뒷마당 포장면 (19차, 2026-12-12 운영자: 주차장 아님, 위성 03의 P 표시와 다름)
    [[-140, -100], [-118, -94], [-121, -87], [-140, -92]],      // 서쪽 상가 앞
  ],
  stalls: [
    { p: [64.5, 1.5], d: [0, 1], f: [1, 0], n: 15, fill: 0.85 },
    { p: [79.5, 1.5], d: [0, 1], f: [-1, 0], n: 15, fill: 0.7 },
    { p: [36, 39.5], d: [1, 0], f: [0, -1], n: 7, fill: 0.55 },
    // 제2공학관 북쪽 줄: 19차(2026-12-12) 운영자 「주차장은 없어」 → 선·차를 그리지 않음(lines: false, fill 0).
    // 줄 자체는 남겨 다른 주차장 차의 뽑기 순서(색·빈 칸)가 바뀌지 않게 함. 이전 값 fill 0.5, 칸 23개
    { p: [-45, -142], d: [1, 0], f: [0, 1], n: 23, fill: 0, lines: false },
  ],
  // 산학협력관 낮은 마당 주차 칸에 세운 차 (위성 03: 동면 앞 차량)
  yardCars: { fill: 0.6 },
  // 남서쪽 순암로 북쪽 가장자리에 세운 차 (위성 03 왼쪽 아래 흰 차)
  roadsideCars: { road: 'southwest', from: 14, to: 42, every: 6.5, side: -1 },
  // 주변 낮은 건물 (아파트 제외)
  blocks: [
    // 전기차충전소 (위성 03 표기, 청록 지붕 1층 건물)
    { id: 'ev_station', x: 45, z: 25, w: 15, d: 6.5, rotDeg: -43, floors: 1, floorH: 3.8, wall: 0xeef0ef, roof: 0x3e8c84, win: 0x3f5a63, canopy: true },
    // 서쪽 큰길 건너 상가 (위성 03 표기 삼성영어·공인중개사사무소, 층수 추정)
    { id: 'shops_1', x: -127, z: -113, w: 16, d: 26, rotDeg: -21.8, floors: 3, floorH: 3.6, wall: 0xe6e1d6, roof: 0xbfc3c4, win: 0x4b5d68 },
    { id: 'shops_2', x: -130, z: -80, w: 12, d: 20, rotDeg: -21.8, floors: 2, floorH: 3.6, wall: 0xd9dde0, roof: 0xb7bcbd, win: 0x4b5d68 },
    // 북쪽 낮은 학교 건물 (사진 09·12: 벽돌색 4층·지붕 청색 태양광판, 노란 3층, 자리·크기 추정)
    { id: 'north_brick', x: -31, z: -176, w: 40, d: 15, rotDeg: 0, floors: 4, floorH: 3.6, wall: 0xc07a60, roof: 0x48679c, win: 0x40525c, solar: true },
    { id: 'north_yellow', x: 0, z: -172, w: 20, d: 13, rotDeg: 0, floors: 3, floorH: 3.6, wall: 0xe8c45f, roof: 0xd8d4ca, win: 0x40525c },
  ],
  // 북쪽 길과 학교 사이 생울타리 비탈 (사진 12 왼쪽 계단식 생울타리)
  hedges: { pts: [[-62, -161], [-14, -161], [-14, -152], [-58, -157]], rows: [-153.8, -156.6, -159.4], x0: -58, x1: -16 },
  // 공사장 흙더미 (위성 03 오른쪽 끝)
  mounds: [{ x: 100, z: -58, r: 7, h: 2.4 }, { x: 104, z: -18, r: 5, h: 1.7 }],
  // 동쪽 숲 안 짙은 녹색 울타리 구역 (위성 03, 용도 미확인)
  greenCourt: [[65, -45], [77, -45], [77, -31], [65, -31]],
  // 동쪽 코트와 동쪽 도로 사이 큰 나무 줄 (사진 09·13: 코트 동쪽 키 큰 나무)
  courtRow: { x: 45.6, z0: -72, z1: -32, every: 6.6, gap: 1.4 },   // gap: 15차, 동쪽 외곽 도로 서쪽 가장자리와 줄기 사이 최소 간격
  // 19차(2026-12-12 운영자 「2공학관 뒤에는 흡연실하고 엘리베이터 공간이 있고 왼쪽엔 후문이 있어. 그리고 오른쪽 풀밭쪽 사이드에
  // 아파트쪽으로 올라가는 계단이 있을뿐 주차장은 없어」). 왼쪽·오른쪽은 운영자 화면(북쪽에서 북면을 바라봄) 기준 → 왼쪽 = 동쪽, 오른쪽 = 서쪽 풀밭.
  // 사진이 없어 자리·크기는 모두 추정. 엘리베이터 탑은 건물 데이터(eng2_west.backElevator)에 있음
  eng2Back: {
    smoking: { x: -36.0, z: -139.4, w: 4.2, d: 2.4, h: 2.5 },       // 흡연실: 서쪽 동 북면 뒤 뒷마당 안 유리 부스
    fenceRuns: [[-45.6, 9.0], [16.4, 32.0]],                          // 북쪽 길 남쪽 보도 안쪽 선을 따라가는 흰 울타리 (x 구간)
    fenceReturn: { x: 32.0, z1: -134.2 },                              // 동쪽 끝: 산학협력관 낮은 마당 북쪽 옹벽 모서리까지
    gate: { x0: 9.0, x1: 16.4 },                                       // 후문: 동쪽 끝(운영자 화면 왼쪽), 미닫이 문은 열어 둠
    stairs: { xFoot: -46.8, zc: -139.5, width: 2.2, steps: 10, rise: 0.16, run: 0.38 },  // 서쪽 풀밭으로 오르는 계단
    bank: { halfTop: 2.2, side: 1.5, xEnd: -67.0 },                    // 계단 둔덕: 꼭대기에서 서쪽 큰길 보도 쪽으로 완만히 내려감
    pathTo: -69.8,                                                     // 둔덕 끝에서 서쪽 큰길 동쪽 보도까지 이어지는 길
    treeKeep: [[-71, -144.6], [-46.4, -144.6], [-46.4, -134.4], [-71, -134.4]],  // 계단·둔덕·길 자리 나무 빼기
  },
};

const SURROUND_COLORS = {
  baseSide: 0xd9d3c4,
  grass: 0xc3d2b0,
  forestFloor: 0xa3ba92,
  lawn: 0xb6cc9f,
  innerLawn: 0xa7c48f,
  soil: 0xbc9f79,
  soilLine: 0xa8885f,
  crop: 0xa9b67f,
  cropLine: 0x8f9f68,
  bare: 0xdccfb3,
  mound: 0xc9b38f,
  urban: 0xdddbd3,
  asphalt: 0xbdc2c6,
  lotAsphalt: 0xc6cacd,
  walk: 0xe5e4de,
  bike: 0xcca394,
  yellow: 0xe2b33d,
  line: 0xf4f5f3,
  path: 0xebe4d4,
  stone: 0xd8d3c7,
  hedge: 0x587d55,
  greenCourt: 0x557f63,
  crownGreens: [0x5f8a5c, 0x6c9562, 0x557e57, 0x78a06a, 0x668d58],
  cherry: 0xecd3d7,
  pine: 0x4b6b4e,
  carColors: [0xf2f2ef, 0xf2f2ef, 0xe8e9e9, 0xbcc0c4, 0xbcc0c4, 0x83898f, 0x33373d, 0x33373d, 0x3d4c6a, 0x9c4c45],
  carGlass: 0x36434d,
};

function surroundRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const ax = pts[i][0], az = pts[i][1], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az;
    const L2 = dx * dx + dz * dz;
    let t = L2 > 0 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

// 중심선 점을 부드러운 곡선으로 잇고 고른 간격으로 다시 뽑아, 점마다 진행 방향·옆 방향과 누적 거리를 붙임
function surroundPath(pts, step = 1.2) {
  let samples = pts;
  if (pts.length > 2) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const n = Math.max(2, Math.ceil(curve.getLength() / step));
    samples = curve.getSpacedPoints(n).map((v) => [v.x, v.z]);
  } else {
    const L = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
    const n = Math.max(1, Math.ceil(L / step));
    samples = [];
    for (let i = 0; i <= n; i++) samples.push([pts[0][0] + ((pts[1][0] - pts[0][0]) * i) / n, pts[0][1] + ((pts[1][1] - pts[0][1]) * i) / n]);
  }
  let s = 0;
  return samples.map((p, i) => {
    const a = samples[Math.max(0, i - 1)];
    const b = samples[Math.min(samples.length - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const l = Math.hypot(tx, tz) || 1;
    tx /= l; tz /= l;
    if (i > 0) s += Math.hypot(p[0] - samples[i - 1][0], p[1] - samples[i - 1][1]);
    return { x: p[0], z: p[1], tx, tz, nx: -tz, nz: tx, s };
  });
}

// 중심선 옆으로 o0 ~ o1 만큼 떨어진 띠 (ranges: 이어 그릴 표본 번호 구간들)
function surroundStrip(frames, o0, o1, y, ranges = null) {
  const pos = [];
  const idx = [];
  for (const [i0, i1] of ranges || [[0, frames.length - 1]]) {
    if (i1 <= i0) continue;
    const b = pos.length / 3;
    for (let i = i0; i <= i1; i++) {
      const f = frames[i];
      pos.push(f.x + f.nx * o0, y, f.z + f.nz * o0, f.x + f.nx * o1, y, f.z + f.nz * o1);
    }
    for (let k = 0; k < i1 - i0; k++) {
      const a = b + k * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // 윗면이 위를 보도록 (뒤집혀 있으면 감는 순서를 바꿈)
  if (pos.length && g.attributes.normal.getY(0) < 0) {
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    g.computeVertexNormals();
  }
  return g;
}

// 누적 거리 기준 점선 구간 (dash 길이, period 간격)
function dashRanges(frames, dash, period, s0 = 0, s1 = Infinity) {
  const out = [];
  let cur = null;
  frames.forEach((f, i) => {
    const on = f.s >= s0 && f.s <= s1 && ((f.s - s0) % period) < dash;
    if (on && !cur) cur = [i, i];
    else if (on) cur[1] = i;
    else if (cur) { out.push(cur); cur = null; }
  });
  if (cur) out.push(cur);
  return out;
}

function surroundFlatMat(color, offset) {
  return new THREE.MeshStandardMaterial({
    color, roughness: 0.95, metalness: 0, envMapIntensity: 0.32,
    polygonOffset: true, polygonOffsetFactor: -offset, polygonOffsetUnits: -offset,
  });
}

function surroundZoneMesh(pts, mat, y, holes = []) {
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

function surroundFurrowTexture(base, line, periodM, angleDeg) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + new THREE.Color(base).getHexString();
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#' + new THREE.Color(line).getHexString();
  for (let y = 0; y < 64; y += 16) ctx.fillRect(0, y, 64, 6);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / (periodM * 4), 1 / (periodM * 4));
  t.rotation = THREE.MathUtils.degToRad(angleDeg);
  return t;
}

// 단순 낮은 건물: 몸통 + 층마다 창 띠 + 지붕판 (+ 태양광판·차양)
function buildSurroundBlock(b) {
  const g = new THREE.Group();
  g.name = b.id;
  const H = b.floors * b.floorH;
  const wallMat = new THREE.MeshStandardMaterial({ color: b.wall, roughness: 0.9, envMapIntensity: 0.4 });
  const roofMat = new THREE.MeshStandardMaterial({ color: b.roof, roughness: 0.85, envMapIntensity: 0.4 });
  const winMat = new THREE.MeshStandardMaterial({ color: b.win, roughness: 0.35, metalness: 0.1, envMapIntensity: 0.6 });
  const body = makeBox(b.w, H, b.d, wallMat, true, true);
  body.position.y = H / 2;
  g.add(body);
  const roof = makeBox(b.w + 0.3, 0.45, b.d + 0.3, roofMat, true, true);
  roof.position.y = H + 0.22;
  g.add(roof);
  const bandH = Math.min(1.4, b.floorH * 0.42);
  for (let f = 0; f < b.floors; f++) {
    const yc = f * b.floorH + b.floorH * 0.55;
    for (const side of [-1, 1]) {
      const wx = makeBox(b.w - 2.0, bandH, 0.08, winMat, false, true);
      wx.position.set(0, yc, side * (b.d / 2 + 0.03));
      g.add(wx);
      const wz = makeBox(0.08, bandH, b.d - 2.0, winMat, false, true);
      wz.position.set(side * (b.w / 2 + 0.03), yc, 0);
      g.add(wz);
    }
  }
  if (b.solar) {
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x2f4f86, roughness: 0.3, metalness: 0.2, envMapIntensity: 0.7 });
    const rows = Math.max(2, Math.floor((b.d - 3) / 2.6));
    for (let r = 0; r < rows; r++) {
      const p = makeBox(b.w - 3, 0.12, 1.9, panelMat, true, true);
      p.position.set(0, H + 0.62, -b.d / 2 + 1.9 + r * 2.6);
      p.rotation.x = -0.18;
      g.add(p);
    }
  }
  if (b.canopy) {
    // 충전 구역 차양과 충전기 (한쪽 긴 면)
    const can = makeBox(b.w * 0.8, 0.25, 2.6, roofMat, true, true);
    can.position.set(0, 3.0, b.d / 2 + 1.3);
    g.add(can);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f5, roughness: 0.6, envMapIntensity: 0.5 });
    for (let i = 0; i < 4; i++) {
      const c = makeBox(0.5, 1.5, 0.35, postMat, true, true);
      c.position.set(-b.w * 0.3 + i * b.w * 0.2, 0.75, b.d / 2 + 2.3);
      g.add(c);
    }
  }
  g.position.set(b.x, 0, b.z);
  g.rotation.y = THREE.MathUtils.degToRad(b.rotDeg || 0);
  return g;
}

/**
 * 14차: 캠퍼스 바깥 주변 경관 (받침판 위 풀밭·숲·밭·공원·공사장·도로·주차장·낮은 건물·나무·차)
 * yardOutline: 산학협력관 낮은 마당 윤곽 (받침판·풀밭에서 비움)
 */
function buildSurroundings(siteGroup, mats, yardOutline) {
  const S = SURROUND_DATA;
  const C = SURROUND_COLORS;
  const g = new THREE.Group();
  g.name = 'surroundings';
  const rng = surroundRng(20261210);
  const base = S.base;
  const bx0 = base.x0, bx1 = base.x1, bz0 = base.z0, bz1 = base.z1;

  // 1) 풀밭 (캠퍼스 안쪽은 흰 바닥 그대로)
  g.add(surroundZoneMesh(surroundBaseOutline(), surroundFlatMat(C.grass, 1), 0.0, [S.campus]));

  // 2) 구역 바닥
  const zoneColor = { forest: C.forestFloor, sparse: C.grass, urban: C.urban, bare: C.bare };
  const zoneMats = {};
  for (const z of S.zones) {
    if (z.type === 'sparse') continue;
    zoneMats[z.type] = zoneMats[z.type] || surroundFlatMat(zoneColor[z.type], 2);
    g.add(surroundZoneMesh(z.pts, zoneMats[z.type], 0.02));
  }
  const P = S.park;
  g.add(surroundZoneMesh(P.pts, surroundFlatMat(C.lawn, 2), 0.02));

  // 3) 밭 (고랑 무늬)
  for (const f of S.farms) {
    const tex = f.tone === 'crop'
      ? surroundFurrowTexture(C.crop, C.cropLine, 1.6, f.angleDeg)
      : surroundFurrowTexture(C.soil, C.soilLine, 1.8, f.angleDeg);
    const mat = surroundFlatMat(0xffffff, 3);
    mat.map = tex;
    g.add(surroundZoneMesh(f.pts, mat, 0.04));
  }

  // 4) 주차장 바닥·주차 칸 선
  const lotMat = surroundFlatMat(C.lotAsphalt, 3);
  for (const l of S.lots) g.add(surroundZoneMesh(l, lotMat, 0.04));
  const lineMat = surroundFlatMat(C.line, 5);
  const stallSpots = [];
  for (const st of S.stalls) {
    const [px, pz] = st.p, [dx, dz] = st.d, [fx, fz] = st.f;
    for (let i = 0; i <= st.n; i++) {
      const ax = px + dx * i * 2.5, az = pz + dz * i * 2.5;
      if (st.lines !== false) {
        const ln = makeBox(Math.abs(fx) * 5 + Math.abs(dx) * 0.12, 0.02, Math.abs(fz) * 5 + Math.abs(dz) * 0.12, lineMat, false, true);
        ln.position.set(ax + fx * 2.5, 0.055, az + fz * 2.5);
        g.add(ln);
      }
      if (i < st.n) stallSpots.push({ x: ax + dx * 1.25 + fx * 2.6, z: az + dz * 1.25 + fz * 2.6, yaw: Math.atan2(-fz, fx), fill: st.fill, y: 0 });
    }
  }
  // 산학협력관 낮은 마당 주차 칸 (10차 주차선 자리)
  {
    const ps = SITE_DATA.iacfLowerYard.parkingStalls;
    for (let z = ps.z0 + ps.pitch / 2; z < ps.z1; z += ps.pitch) {
      stallSpots.push({ x: (ps.x0 + ps.x1) / 2 + 0.2, z, yaw: 0, fill: S.yardCars.fill, y: -SITE_DATA.iacfLowerYard.depth });
    }
  }

  // 5) 녹색 울타리 구역·공사장 흙더미·생울타리
  g.add(surroundZoneMesh(S.greenCourt, surroundFlatMat(C.greenCourt, 3), 0.04));
  {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x6f7a72, roughness: 0.7, envMapIntensity: 0.4 });
    const gc = S.greenCourt;
    for (let i = 0; i < gc.length; i++) {
      const a = gc[i], b = gc[(i + 1) % gc.length];
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let k = 0; k < n; k++) {
        const p = makeBox(0.12, 2.4, 0.12, postMat, true, true);
        p.position.set(a[0] + ((b[0] - a[0]) * k) / n, 1.2, a[1] + ((b[1] - a[1]) * k) / n);
        g.add(p);
      }
    }
  }
  const moundMat = new THREE.MeshStandardMaterial({ color: C.mound, roughness: 0.97, envMapIntensity: 0.3 });
  for (const m of S.mounds) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), moundMat);
    mesh.scale.set(m.r, m.h, m.r * 0.8);
    mesh.position.set(m.x, 0, m.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  {
    const H = S.hedges;
    g.add(surroundZoneMesh(H.pts, surroundFlatMat(C.forestFloor, 3), 0.04));
    const hedgeMat = new THREE.MeshStandardMaterial({ color: C.hedge, roughness: 0.92, envMapIntensity: 0.38 });
    for (const z of H.rows) {
      const hz = makeRoundedBox(H.x1 - H.x0, 0.9, 1.3, 0.3, hedgeMat, true, true);
      hz.position.set((H.x0 + H.x1) / 2, 0.45, z);
      g.add(hz);
    }
  }

  // 6) 원형 공원
  {
    const pathMat = surroundFlatMat(C.path, 4);
    const ring = (r0, r1, mat, y, t0 = 0, tl = Math.PI * 2) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 72, 1, t0, tl), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(P.cx, y, P.cz);
      m.receiveShadow = true;
      g.add(m);
    };
    ring(0, P.innerR, surroundFlatMat(C.innerLawn, 3), 0.04);
    ring(P.innerR, P.innerR + P.innerW, pathMat, 0.06);
    ring(P.ringR - P.ringW / 2, P.ringR + P.ringW / 2, pathMat, 0.06);
    const T = P.terraces;
    const stoneMat = new THREE.MeshStandardMaterial({ color: C.stone, roughness: 0.9, envMapIntensity: 0.38 });
    for (let i = 0; i < T.count; i++) {
      const r = T.r0 + ((T.r1 - T.r0) * i) / (T.count - 1);
      const step = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.45, r + 0.45, 48, 1, THREE.MathUtils.degToRad(T.thetaStartDeg), THREE.MathUtils.degToRad(T.thetaLenDeg)),
        stoneMat
      );
      step.rotation.x = -Math.PI / 2;
      step.position.set(P.cx, 0.08 + i * 0.12, P.cz);
      step.receiveShadow = true;
      g.add(step);
    }
    for (const pp of P.paths) g.add(new THREE.Mesh(surroundStrip(surroundPath(pp), -1.25, 1.25, 0.06), pathMat));
    // 안쪽 원 ↔ 바깥 원 잇는 짧은 길 (북쪽·남동쪽)
    for (const deg of [90, 320]) {
      const a = THREE.MathUtils.degToRad(deg);
      const p0 = [P.cx + Math.cos(a) * (P.innerR + P.innerW), P.cz - Math.sin(a) * (P.innerR + P.innerW)];
      const p1 = [P.cx + Math.cos(a) * (P.ringR - P.ringW / 2), P.cz - Math.sin(a) * (P.ringR - P.ringW / 2)];
      g.add(new THREE.Mesh(surroundStrip(surroundPath([p0, p1]), -1.1, 1.1, 0.06), pathMat));
    }
    const pg = P.pergola;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c8468, roughness: 0.85, envMapIntensity: 0.35 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = makeBox(0.22, pg.h, 0.22, woodMat, true, true);
      post.position.set(pg.x + sx * (pg.w / 2 - 0.2), pg.h / 2, pg.z + sz * (pg.d / 2 - 0.2));
      g.add(post);
    }
    const top = makeBox(pg.w + 0.4, 0.22, pg.d + 0.4, woodMat, true, true);
    top.position.set(pg.x, pg.h + 0.11, pg.z);
    g.add(top);
  }

  // 7) 도로 (보도 → 자전거길 → 차로 → 표시선 순으로 겹쳐 그림)
  const walkMat = surroundFlatMat(C.walk, 4);
  const asphaltMat = surroundFlatMat(C.asphalt, 6);
  const bikeMat = surroundFlatMat(C.bike, 5);
  const yellowMat = surroundFlatMat(C.yellow, 7);
  const whiteMat = surroundFlatMat(C.line, 7);
  const roadFrames = {};
  for (const r of S.roads) {
    const fr = surroundPath(r.pts);
    roadFrames[r.id] = fr;
    const hw = r.width / 2;
    g.add(new THREE.Mesh(surroundStrip(fr, -hw - r.walk, hw + r.walk, 0.06), walkMat));
    if (r.bike) {
      // 서쪽(바깥 x가 작은 쪽) 보도 안쪽 2 m를 붉은 자전거길로
      const mid = fr[Math.floor(fr.length / 2)];
      const sgn = mid.nx < 0 ? 1 : -1;
      const o0 = sgn * hw, o1 = sgn * (hw + 2.0);
      g.add(new THREE.Mesh(surroundStrip(fr, Math.min(o0, o1), Math.max(o0, o1), 0.07), bikeMat));
    }
    g.add(new THREE.Mesh(surroundStrip(fr, -hw, hw, 0.08), asphaltMat));
    if (r.marking === 'double') {
      g.add(new THREE.Mesh(surroundStrip(fr, -0.32, -0.16, 0.1), yellowMat));
      g.add(new THREE.Mesh(surroundStrip(fr, 0.16, 0.32, 0.1), yellowMat));
    } else if (r.marking === 'single') {
      g.add(new THREE.Mesh(surroundStrip(fr, -0.09, 0.09, 0.1), yellowMat));
    }
    if (r.laneDash) {
      const dr = dashRanges(fr, 3, 8);
      for (const o of [-r.laneDash, r.laneDash]) g.add(new THREE.Mesh(surroundStrip(fr, o - 0.08, o + 0.08, 0.1, dr), whiteMat));
    }
    // 횡단보도 (지정한 z 근처 표본에서 차로를 가로지르는 흰 막대)
    for (const cz of r.crosswalks || []) {
      let best = fr[0];
      for (const f of fr) if (Math.abs(f.z - cz) < Math.abs(best.z - cz)) best = f;
      const yaw = Math.atan2(-best.tz, best.tx);
      for (let o = -hw + 0.5; o <= hw - 0.4; o += 0.95) {
        const bar = makeBox(3.6, 0.02, 0.48, whiteMat, false, true);
        bar.position.set(best.x + best.nx * o, 0.1, best.z + best.nz * o);
        bar.rotation.y = yaw;
        g.add(bar);
      }
    }
  }

  // 8) 낮은 건물
  for (const b of S.blocks) g.add(buildSurroundBlock(b));

  // 9) 나무 (구역마다 흩어 심기 + 길가 줄나무)
  const roadsHW = S.roads.map((r) => ({ fr: roadFrames[r.id].map((f) => [f.x, f.z]), hw: r.width / 2 + r.walk }));
  const blockPolys = S.blocks.map((b) => {
    const a = THREE.MathUtils.degToRad(b.rotDeg || 0), c = Math.cos(a), s = Math.sin(a);
    const hw = b.w / 2 + 2.5, hd = b.d / 2 + (b.canopy ? 5 : 2.5);
    return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c]);
  });
  const parkKeep = (x, z) => {
    const r = Math.hypot(x - P.cx, z - P.cz);
    if (r < P.innerR + P.innerW + 2.5) return true;
    if (Math.abs(r - P.ringR) < P.ringW / 2 + 2.2) return true;
    let th = THREE.MathUtils.radToDeg(Math.atan2(-(z - P.cz), x - P.cx));
    if (th < 0) th += 360;
    const T = P.terraces;
    if (r > T.r0 - 1.5 && r < T.r1 + 1.5 && th > T.thetaStartDeg - 4 && th < T.thetaStartDeg + T.thetaLenDeg + 4) return true;
    for (const pp of P.paths) if (distToPolyline(x, z, pp) < 2.8) return true;
    return Math.hypot(x - P.pergola.x, z - P.pergola.z) < 4;
  };
  const keepOut = (x, z) => {
    if (x < bx0 + 1.5 || x > bx1 - 1.5 || z < bz0 + 1.5 || z > bz1 - 1.5) return true;
    if (pointInPoly(x, z, S.campus)) return true;
    for (const r of roadsHW) if (distToPolyline(x, z, r.fr) < r.hw + 1.4) return true;
    for (const l of S.lots) if (pointInPoly(x, z, l)) return true;
    for (const f of S.farms) if (pointInPoly(x, z, f.pts)) return true;
    for (const bp of blockPolys) if (pointInPoly(x, z, bp)) return true;
    if (pointInPoly(x, z, S.greenCourt) || pointInPoly(x, z, S.hedges.pts)) return true;
    for (const zn of S.zones) if (zn.type === 'bare' && pointInPoly(x, z, zn.pts)) return true;
    return false;
  };
  const trees = [];
  const addTree = (x, z, o = {}) => {
    const h = o.h ?? (5.8 + rng() * ((o.hMax ?? 9.0) - 5.8));
    const kind = o.kind ?? (rng() < (o.pine ?? 0) ? 'cone' : 'round');
    const color = o.color ?? (kind === 'cone' ? C.pine : C.crownGreens[Math.floor(rng() * C.crownGreens.length)]);
    trees.push({ x, z, h, r: o.r ?? (kind === 'cone' ? 1.5 + rng() * 0.6 : 2.0 + rng() * 1.2), kind, color, rot: rng() * Math.PI });
  };
  const scatter = (pts, spacing, o = {}) => {
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    for (let z = z0 + spacing / 2; z < z1; z += spacing) {
      for (let x = x0 + spacing / 2; x < x1; x += spacing) {
        const px = x + (rng() - 0.5) * spacing * 0.85, pz = z + (rng() - 0.5) * spacing * 0.85;
        if (!pointInPoly(px, pz, pts) || keepOut(px, pz)) continue;
        if (o.extraKeep && o.extraKeep(px, pz)) continue;
        if (o.skip && rng() < o.skip) continue;
        addTree(px, pz, o);
      }
    }
  };
  // 남서쪽 순암로 양쪽 벚나무 줄 (위성 03 흰 분홍 나무)
  const rowAlong = (fr, offset, every, s0, s1, o) => {
    for (let s = s0; s <= s1; s += every) {
      let f = fr[0];
      for (const q of fr) if (Math.abs(q.s - s) < Math.abs(f.s - s)) f = q;
      const x = f.x + f.nx * offset, z = f.z + f.nz * offset;
      if (pointInPoly(x, z, S.campus)) continue;
      addTree(x, z, o);
    }
  };
  {
    const sw = S.roads.find((r) => r.id === 'southwest');
    const fr = roadFrames.southwest;
    const off = sw.width / 2 + sw.walk + 1.6;
    rowAlong(fr, off, 7, 8, fr[fr.length - 1].s - 12, { kind: 'round', color: C.cherry, h: 6.2, r: 2.4 });
    rowAlong(fr, -off, 7, 11.5, fr[fr.length - 1].s - 12, { kind: 'round', color: C.cherry, h: 6.2, r: 2.4 });
    const wb = S.roads.find((r) => r.id === 'west_big');
    const fw = roadFrames.west_big;
    const offW = wb.width / 2 + wb.walk - 0.9;
    rowAlong(fw, offW, 10, 30, fw[fw.length - 1].s - 25, { kind: 'round', h: 6.5, r: 1.9 });
    rowAlong(fw, -offW, 10, 30, fw[fw.length - 1].s - 25, { kind: 'round', h: 6.5, r: 1.9 });
  }
  // 제2행복관 서쪽 벚나무 (위성 03 왼쪽 흰 분홍 줄)
  for (let z = -54; z <= -20; z += 6.5) addTree(-101 + rng() * 1.5, z, { kind: 'round', color: C.cherry, h: 6.6, r: 2.5 });
  // 동쪽 코트 옆 큰 나무 줄
  // 15차: 14차는 x 고정이라 비스듬한 동쪽 외곽 도로가 서쪽으로 다가오는 북쪽 끝(z < -54)에서 나무가 차도·인도 위에 섰음
  //       → 도로 서쪽 가장자리에서 gap만큼 바깥(코트 쪽)으로 물림, 남쪽 나무는 그대로
  {
    const rd = SITE_DATA.roadEastDiag;
    const a = THREE.MathUtils.degToRad(rd.angleDeg);
    for (let z = S.courtRow.z0; z <= S.courtRow.z1; z += S.courtRow.every) {
      const edge = rd.cx + (z - rd.cz) * Math.tan(a) - rd.width / 2 / Math.cos(a);
      // 17차: 코트 초록 바닥이 화단 띠(도로 서쪽 2.8 m)까지 오므로 모든 나무를 화단 띠 가운데(도로 가장자리에서 gap)로 (사진 09 오른쪽 나무 띠)
      addTree(edge - S.courtRow.gap, z, { kind: 'round', h: 8.5, r: 2.3 });
    }
  }
  // 공원 안쪽 잔디 둘레 나무 (계단 단 쪽은 비움)
  for (let deg = 0; deg < 360; deg += 30) {
    const T = P.terraces;
    if (deg > T.thetaStartDeg - 10 && deg < T.thetaStartDeg + T.thetaLenDeg + 10) continue;
    const a = THREE.MathUtils.degToRad(deg + 15), rr = (P.innerR + P.innerW + P.ringR - P.ringW / 2) / 2;
    addTree(P.cx + Math.cos(a) * rr, P.cz - Math.sin(a) * rr, { kind: 'round', h: 7, r: 2.2 });
  }
  for (const z of S.zones) {
    if (z.type === 'forest') scatter(z.pts, z.spacing, { pine: z.pine ?? 0.12, hMax: z.hMax });
    else if (z.type === 'sparse') scatter(z.pts, z.spacing, { skip: z.skip, hMax: 7.5 });
    else if (z.type === 'urban') scatter(z.pts, 16, { skip: 0.5, hMax: 6.5 });
  }
  scatter(P.pts, 7.5, { skip: 0.35, extraKeep: parkKeep });

  // 19차: 제2공학관 뒤쪽 (흡연실·울타리·후문·서쪽 계단 둔덕). 계단 자리 나무는 뽑은 뒤에 빼서 다른 나무·차 뽑기 순서는 그대로
  buildEng2Back(g, S, C, roadFrames, trees);

  {
    const crownGeo = new THREE.IcosahedronGeometry(1, 1);
    const coneGeo = new THREE.ConeGeometry(1, 1, 8);
    coneGeo.translate(0, 0.5, 0);
    const trunkGeo = new THREE.CylinderGeometry(0.15, 0.22, 1, 6);
    trunkGeo.translate(0, 0.5, 0);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, envMapIntensity: 0.38 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.trunk, roughness: 0.95, envMapIntensity: 0.3 });
    const rounds = trees.filter((t) => t.kind === 'round');
    const cones = trees.filter((t) => t.kind === 'cone');
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, Math.max(1, rounds.length));
    rounds.forEach((t, i) => {
      q.setFromAxisAngle(up, t.rot);
      m4.compose(p.set(t.x, t.h * 0.62, t.z), q, sc.set(t.r, t.h * 0.38, t.r * 0.92));
      crowns.setMatrixAt(i, m4);
      crowns.setColorAt(i, col.setHex(t.color));
    });
    crowns.count = rounds.length;
    const coneMesh = new THREE.InstancedMesh(coneGeo, crownMat, Math.max(1, cones.length));
    cones.forEach((t, i) => {
      q.setFromAxisAngle(up, t.rot);
      m4.compose(p.set(t.x, t.h * 0.16, t.z), q, sc.set(t.r, t.h * 0.84, t.r));
      coneMesh.setMatrixAt(i, m4);
      coneMesh.setColorAt(i, col.setHex(t.color));
    });
    coneMesh.count = cones.length;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, Math.max(1, trees.length));
    trees.forEach((t, i) => {
      const th = t.kind === 'cone' ? t.h * 0.2 : t.h * 0.34;
      const tw = t.kind === 'cone' ? 0.9 : 1.0 + t.r * 0.1;
      m4.compose(p.set(t.x, 0, t.z), q.identity(), sc.set(tw, th, tw));
      trunks.setMatrixAt(i, m4);
    });
    trunks.count = trees.length;
    for (const m of [crowns, coneMesh]) { m.castShadow = true; m.receiveShadow = true; }
    trunks.castShadow = false;
    trunks.receiveShadow = true;
    crowns.name = 'surround_tree_crowns';
    coneMesh.name = 'surround_tree_cones';
    trunks.name = 'surround_tree_trunks';
    g.add(crowns, coneMesh, trunks);
    g.userData.treeCount = trees.length;
  }

  // 10) 세워 둔 차 (주차 칸 + 길가)
  {
    const cars = [];
    for (const sp of stallSpots) if (rng() < sp.fill) cars.push({ x: sp.x, z: sp.z, yaw: sp.yaw + (rng() - 0.5) * 0.06, y: sp.y });
    const rc = S.roadsideCars;
    const fr = roadFrames[rc.road];
    const rw = S.roads.find((r) => r.id === rc.road).width;
    for (let s = rc.from; s <= rc.to; s += rc.every) {
      let f = fr[0];
      for (const q2 of fr) if (Math.abs(q2.s - s) < Math.abs(f.s - s)) f = q2;
      // 북쪽(z가 작은 쪽) 가장자리
      const sgn = f.nz < 0 ? 1 : -1;
      const o = sgn * (rw / 2 - 1.1);
      cars.push({ x: f.x + f.nx * o, z: f.z + f.nz * o, yaw: Math.atan2(-f.tz, f.tx), y: 0, along: true });
    }
    const bodyGeo = new THREE.BoxGeometry(4.5, 0.85, 1.8);
    bodyGeo.translate(0, 0.62, 0);
    const cabinGeo = new THREE.BoxGeometry(2.4, 0.62, 1.58);
    cabinGeo.translate(-0.25, 1.35, 0);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.15, envMapIntensity: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: C.carGlass, roughness: 0.25, metalness: 0.2, envMapIntensity: 0.8 });
    const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, Math.max(1, cars.length));
    const cabins = new THREE.InstancedMesh(cabinGeo, glassMat, Math.max(1, cars.length));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), col = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    cars.forEach((c, i) => {
      // 주차 칸 차는 칸 깊이 방향(yaw)으로, 길가 차는 도로 방향으로 길게 놓음
      q.setFromAxisAngle(up, c.yaw);
      m4.compose(p.set(c.x, c.y, c.z), q, one);
      bodies.setMatrixAt(i, m4);
      cabins.setMatrixAt(i, m4);
      bodies.setColorAt(i, col.setHex(C.carColors[Math.floor(rng() * C.carColors.length)]));
    });
    bodies.count = cabins.count = cars.length;
    for (const m of [bodies, cabins]) { m.castShadow = true; m.receiveShadow = true; }
    bodies.name = 'surround_car_bodies';
    cabins.name = 'surround_car_cabins';
    g.add(bodies, cabins);
    g.userData.carCount = cars.length;
  }

  siteGroup.add(g);
  return g;
}

/**
 * 19차(2026-12-12 운영자 설명, 사진 없음): 제2공학관 뒤쪽 뒷마당
 * - 흡연실: 유리 부스(기둥·지붕·환기 상자·재떨이·긴 의자·「흡연실」 표지)
 * - 울타리: 북쪽 길 남쪽 보도 안쪽 선을 따라 흰 살 울타리, 동쪽 끝은 산학협력관 낮은 마당 옹벽 모서리까지
 * - 후문: 동쪽 끝 문기둥 2개 + 열어 둔 미닫이 철문 + 「후문」 표지
 * - 계단: 뒷마당 서쪽 끝에서 서쪽 풀밭 둔덕으로 오르는 계단(옆벽·손잡이), 둔덕 꼭대기 길은 서쪽 큰길 보도까지 완만히 내려감
 */
function buildEng2Back(g, S, C, roadFrames, trees) {
  const E = S.eng2Back;
  const root = new THREE.Group();
  root.name = 'eng2_back';
  const steel = new THREE.MeshStandardMaterial({ color: 0x5f666b, roughness: 0.55, metalness: 0.35, envMapIntensity: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf1f2ef, roughness: 0.6, metalness: 0.1, envMapIntensity: 0.5 });
  const concrete = new THREE.MeshStandardMaterial({ color: C.stone, roughness: 0.9, envMapIntensity: 0.35 });
  const pathMat = new THREE.MeshStandardMaterial({ color: C.path, roughness: 0.92, envMapIntensity: 0.3 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xc4dade, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.4, depthWrite: false, envMapIntensity: 0.9,
  });
  const signTex = (text, bg) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 256, 96);
    x.fillStyle = '#ffffff';
    x.font = `700 58px ${KOREAN_FONT}`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 128, 52);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  // 앞뒤 두 면에 글자가 바로 읽히는 얇은 표지판 (가로 w, 세로 h, 가운데 x·y·z, yaw)
  const addSign = (text, bg, w, h, x, y, z, yaw = 0) => {
    const sg = new THREE.Group();
    const back = makeBox(w + 0.06, h + 0.06, 0.05, steel, true, true);
    sg.add(back);
    const mat = new THREE.MeshStandardMaterial({ map: signTex(text, bg), roughness: 0.6, envMapIntensity: 0.4 });
    for (const side of [1, -1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      pl.position.z = side * 0.03;
      if (side < 0) pl.rotation.y = Math.PI;
      sg.add(pl);
    }
    sg.position.set(x, y, z);
    sg.rotation.y = yaw;
    root.add(sg);
    return sg;
  };

  // 1) 흡연실 유리 부스
  {
    const b = E.smoking;
    const bg = new THREE.Group();
    bg.name = 'eng2_back_smoking_booth';
    bg.position.set(b.x, 0, b.z);
    const base = 0.1;
    const fl = makeBox(b.w + 0.3, base, b.d + 0.3, concrete, false, true);
    fl.position.y = base / 2;
    bg.add(fl);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = makeBox(0.1, b.h, 0.1, steel, true, true);
      post.position.set(sx * (b.w / 2 - 0.05), base + b.h / 2, sz * (b.d / 2 - 0.05));
      bg.add(post);
    }
    const roof = makeBox(b.w + 0.5, 0.16, b.d + 0.5, white, true, true);
    roof.position.y = base + b.h + 0.08;
    bg.add(roof);
    const fan = makeBox(0.9, 0.45, 0.9, steel, true, true);
    fan.position.set(b.w / 2 - 0.8, base + b.h + 0.16 + 0.22, 0);
    bg.add(fan);
    const gh = b.h - 0.3, gy = base + 0.15 + gh / 2;
    const gN = makeBox(b.w - 0.14, gh, 0.04, glass, false, false);
    gN.position.set(0, gy, -b.d / 2 + 0.05);
    bg.add(gN);
    for (const sx of [-1, 1]) {
      const gs = makeBox(0.04, gh, b.d - 0.14, glass, false, false);
      gs.position.set(sx * (b.w / 2 - 0.05), gy, 0);
      bg.add(gs);
      // 남면(건물 쪽)은 가운데 1.3 m 출입구, 양옆만 유리
      const pw = (b.w - 1.3) / 2 - 0.1;
      const gsS = makeBox(pw, gh, 0.04, glass, false, false);
      gsS.position.set(sx * (0.65 + pw / 2), gy, b.d / 2 - 0.05);
      bg.add(gsS);
    }
    const rail = makeBox(b.w - 0.1, 0.06, b.d - 0.1, steel, false, false);   // 유리 아래 띠
    rail.position.y = base + 0.15;
    bg.add(rail);
    const bench = makeBox(b.w - 0.8, 0.08, 0.45, steel, true, true);
    bench.position.set(0, base + 0.45, -b.d / 2 + 0.4);
    bg.add(bench);
    for (const sx of [-1, 1]) {
      const leg = makeBox(0.08, 0.45, 0.4, steel, true, true);
      leg.position.set(sx * (b.w / 2 - 0.7), base + 0.22, -b.d / 2 + 0.4);
      bg.add(leg);
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.9, 12), steel);
      tray.position.set(sx * 1.1, base + 0.45, 0.35);
      tray.castShadow = true;
      bg.add(tray);
    }
    root.add(bg);
    addSign('흡연실', '#2f6f5a', 1.7, 0.55, b.x, base + b.h + 0.16 + 0.42, b.z - b.d / 2 - 0.2);
  }

  // 2) 울타리 선: 북쪽 길 남쪽 보도 안쪽 선 (x로 보간)
  const rd = S.roads.find((r) => r.id === 'north');
  const off = rd.width / 2 + rd.walk + 0.3;
  const edge = roadFrames.north.map((f) => {
    const sg = f.nz > 0 ? 1 : -1;
    return [f.x + f.nx * sg * off, f.z + f.nz * sg * off];
  }).sort((a, b) => a[0] - b[0]);
  const edgeZ = (x) => {
    for (let i = 1; i < edge.length; i++) {
      if (edge[i][0] >= x) {
        const [x0, z0] = edge[i - 1], [x1, z1] = edge[i];
        return z0 + ((z1 - z0) * (x - x0)) / ((x1 - x0) || 1);
      }
    }
    return edge[edge.length - 1][1];
  };
  const fenceH = 1.5;
  const pickets = [];
  const addFence = (a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(-dz, dx);
    for (const y of [0.18, fenceH - 0.06]) {
      const r = makeBox(len, 0.06, 0.05, white, true, true);
      r.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
      r.rotation.y = ang;
      root.add(r);
    }
    const n = Math.max(1, Math.round(len / 0.3));
    for (let i = 0; i < n; i++) pickets.push([a[0] + (dx * (i + 0.5)) / n, a[1] + (dz * (i + 0.5)) / n, ang]);
  };
  const addPost = (x, z, h = fenceH + 0.1, w = 0.09) => {
    const p = makeBox(w, h, w, white, true, true);
    p.position.set(x, h / 2, z);
    root.add(p);
  };
  for (const [x0, x1] of E.fenceRuns) {
    const n = Math.max(1, Math.ceil((x1 - x0) / 2.4));
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const pt = [x, edgeZ(x)];
      addPost(pt[0], pt[1]);
      if (prev) addFence(prev, pt);
      prev = pt;
    }
  }
  {
    const R = E.fenceReturn;
    const a = [R.x, edgeZ(R.x)];
    const n = Math.max(1, Math.ceil(Math.abs(R.z1 - a[1]) / 2.4));
    let prev = a;
    for (let i = 1; i <= n; i++) {
      const pt = [R.x, a[1] + ((R.z1 - a[1]) * i) / n];
      addPost(pt[0], pt[1]);
      addFence(prev, pt);
      prev = pt;
    }
  }
  {
    const geo = new THREE.BoxGeometry(0.035, fenceH - 0.25, 0.035);
    const im = new THREE.InstancedMesh(geo, white, Math.max(1, pickets.length));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    pickets.forEach(([x, z, ang], i) => {
      q.setFromAxisAngle(up, ang);
      m4.compose(v.set(x, 0.18 + (fenceH - 0.25) / 2, z), q, one);
      im.setMatrixAt(i, m4);
    });
    im.count = pickets.length;
    im.castShadow = true;
    im.name = 'eng2_back_fence_pickets';
    root.add(im);
  }

  // 3) 후문: 문기둥 2개 + 열어 둔 미닫이 철문(동쪽 울타리 안쪽에 겹쳐 둠) + 「후문」 표지
  {
    const G = E.gate;
    const za = edgeZ(G.x0), zb = edgeZ(G.x1);
    const ang = Math.atan2(-(zb - za), G.x1 - G.x0);
    for (const [x, z] of [[G.x0, za], [G.x1, zb]]) {
      const pil = makeBox(0.7, 2.3, 0.7, concrete, true, true);
      pil.position.set(x, 1.15, z);
      root.add(pil);
      const cap = makeBox(0.84, 0.12, 0.84, steel, true, true);
      cap.position.set(x, 2.36, z);
      root.add(cap);
    }
    // 미닫이 문: 문 폭만큼, 동쪽 기둥에서 동쪽으로 열린 상태 (울타리보다 0.4 m 안쪽)
    const gw = G.x1 - G.x0 - 0.6, gh = 1.7;
    const gg = new THREE.Group();
    gg.name = 'eng2_back_gate_door';
    for (const y of [0.22, gh]) {
      const r = makeBox(gw, 0.08, 0.08, steel, true, true);
      r.position.set(gw / 2, y, 0);
      gg.add(r);
    }
    const nb = Math.round(gw / 0.22);
    for (let i = 0; i <= nb; i++) {
      const bar = makeBox(0.045, gh - 0.22, 0.045, steel, true, false);
      bar.position.set((gw * i) / nb, 0.22 + (gh - 0.22) / 2, 0);
      gg.add(bar);
    }
    for (const xw of [0.25, gw - 0.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), steel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(xw, 0.11, 0);
      gg.add(wheel);
    }
    gg.position.set(G.x1 + 0.4, 0, zb + 0.4);
    gg.rotation.y = ang;
    root.add(gg);
    addSign('후문', '#3c5770', 1.1, 0.42, G.x0, 1.75, za - 0.37);
    // 문 사이 바닥: 뒷마당 포장(x 15까지)을 문 동쪽 기둥까지 이음
    const zIn = -136.5, zOut = Math.min(za, zb);
    const pad = makeBox(G.x1 - 15 + 0.4, 0.04, zIn - zOut, new THREE.MeshStandardMaterial({ color: C.lotAsphalt, roughness: 0.95, envMapIntensity: 0.32 }), false, true);
    pad.position.set((15 + G.x1 + 0.4) / 2, 0.045, (zIn + zOut) / 2);
    root.add(pad);
  }

  // 4) 서쪽 풀밭 계단 + 둔덕 + 길
  {
    const st = E.stairs, bk = E.bank;
    const H = st.steps * st.rise;
    const xTop = st.xFoot - st.steps * st.run;
    const zc = st.zc;
    // 둔덕 단면 높이: 계단 발치(xFoot) 0 → 계단 꼭대기(xTop) H → 서쪽 끝(xEnd) 0
    const tAt = (x) => (x >= xTop ? (H * (st.xFoot - x)) / (st.xFoot - xTop) : Math.max(0, (H * (x - bk.xEnd)) / (xTop - bk.xEnd)));
    const xs = [st.xFoot];
    for (let x = xTop; x > bk.xEnd - 0.01; x -= 1.0) xs.push(x);
    if (xs[xs.length - 1] > bk.xEnd) xs.push(bk.xEnd);
    const pos = [], idx = [];
    xs.forEach((x) => {
      const t = tAt(x), y0 = 0.03;
      const hw = bk.halfTop + (bk.side * t) / H;
      pos.push(x, y0, zc - hw, x, t + y0, zc - bk.halfTop, x, t + y0, zc + bk.halfTop, x, y0, zc + hw);
    });
    for (let i = 0; i < xs.length - 1; i++) {
      const a = i * 4, b = (i + 1) * 4;
      for (let k = 0; k < 3; k++) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const bank = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: C.lawn, roughness: 0.95, envMapIntensity: 0.32, side: THREE.DoubleSide, flatShading: true }));
    bank.receiveShadow = true;
    bank.castShadow = true;
    bank.name = 'eng2_back_stair_bank';
    root.add(bank);
    // 계단 (발치 → 서쪽으로 오름)
    for (let i = 0; i < st.steps; i++) {
      const h = st.rise * (i + 1);
      const s1 = makeBox(st.run + 0.02, h, st.width, concrete, true, true);
      s1.position.set(st.xFoot - st.run * (i + 0.5), h / 2, zc);
      root.add(s1);
    }
    // 계단 옆벽 + 손잡이
    const sLen = Math.hypot(st.xFoot - xTop, H);
    const sAng = Math.atan2(H, st.xFoot - xTop);
    for (const sz of [-1, 1]) {
      const z = zc + sz * (st.width / 2 + 0.09);
      const cheek = makeBox(sLen + 0.2, 0.42, 0.18, concrete, true, true);
      cheek.rotation.z = -sAng;
      cheek.position.set((st.xFoot + xTop) / 2, H / 2 + 0.12, z);
      root.add(cheek);
      const hr = makeBox(sLen + 0.4, 0.05, 0.05, steel, true, false);
      hr.rotation.z = -sAng;
      hr.position.set((st.xFoot + xTop) / 2, H / 2 + 0.95, z);
      root.add(hr);
      for (const u of [0.08, 0.5, 0.92]) {
        const px = st.xFoot - (st.xFoot - xTop) * u;
        const ph = 0.95 - 0.12;
        const post = makeBox(0.05, ph, 0.05, steel, true, false);
        post.position.set(px, H * u + 0.33 + ph / 2 - 0.2, z);
        root.add(post);
      }
    }
    // 둔덕 꼭대기 길 (계단 꼭대기 → 서쪽 끝, 둔덕 경사를 따라 내려감) + 서쪽 큰길 보도까지 평지 길
    const pp = [], pi = [];
    const pxs = xs.slice(1);
    pxs.forEach((x) => {
      const y = tAt(x) + 0.06;
      pp.push(x, y, zc - st.width / 2, x, y, zc + st.width / 2);
    });
    for (let i = 0; i < pxs.length - 1; i++) {
      const a = i * 2, b = (i + 1) * 2;
      pi.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    pg.setIndex(pi);
    pg.computeVertexNormals();
    const top = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: C.path, roughness: 0.92, envMapIntensity: 0.3, side: THREE.DoubleSide }));
    top.receiveShadow = true;
    root.add(top);
    const flatLen = bk.xEnd - E.pathTo;
    const fp = makeBox(flatLen, 0.04, st.width, pathMat, false, true);
    fp.position.set((bk.xEnd + E.pathTo) / 2, 0.05, zc);
    root.add(fp);
    // 계단 발치와 뒷마당 사이 작은 포장 (뒷마당 서쪽 끝 x −46 ~ 계단 발치)
    const pad = makeBox(-46 - st.xFoot + 0.1, 0.04, st.width + 0.6, pathMat, false, true);
    pad.position.set((-46 + st.xFoot) / 2, 0.05, zc);
    root.add(pad);
  }

  // 5) 계단·둔덕·길 자리 나무 빼기 (뽑기가 끝난 뒤라 다른 나무 자리·색은 그대로)
  for (let i = trees.length - 1; i >= 0; i--) if (pointInPoly(trees[i].x, trees[i].z, E.treeKeep)) trees.splice(i, 1);

  g.add(root);
}

// 받침판 윤곽 (둥근 모서리 직사각형, 모형 좌표 [x, z] 점 목록)
function surroundBaseOutline(seg = 4) {
  const B = SURROUND_DATA.base;
  const r = B.radius;
  const corners = [[B.x1 - r, B.z0 + r, -90], [B.x1 - r, B.z1 - r, 0], [B.x0 + r, B.z1 - r, 90], [B.x0 + r, B.z0 + r, 180]];
  const pts = [];
  for (const [cx, cz, a0] of corners) {
    for (let k = 0; k <= seg; k++) {
      const a = THREE.MathUtils.degToRad(a0 + (90 * k) / seg);
      pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }
  return pts;
}

function buildSiteContext(mats) {
  const siteGroup = new THREE.Group();
  siteGroup.name = 'site_context';

  // 흰 무광 바닥 (GTAOPass가 건물-바닥 접지 오클루전을 자연스럽게 생성)
  // 10차: 산학협력관 동쪽 낮은 주차 마당 자리만 비운 바닥판
  // 14차: 주변 경관을 얹는 두께 5 m 모형 받침판으로 바꿈 (윗면은 지금과 같은 흰 바닥, 옆면 옅은 베이지).
  //       받침판 바깥은 받침판 바닥 높이의 흰 스튜디오 바닥
  const yardOutline = iacfLowerYardOutline();
  const floorMat = new THREE.MeshStandardMaterial({
    color: CAMPUS_PALETTE.studioFloor,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });
  {
    const B = SURROUND_DATA.base;
    const baseShape = new THREE.Shape(surroundBaseOutline(6).map(([x, z]) => new THREE.Vector2(x, -z)));
    baseShape.holes.push(new THREE.Path(yardOutline.poly.map((q) => new THREE.Vector2(q.x, -q.z))));
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, { depth: B.thickness, bevelEnabled: false, curveSegments: 4 });
    const sideMat = new THREE.MeshStandardMaterial({ color: SURROUND_COLORS.baseSide, roughness: 0.9, envMapIntensity: 0.35 });
    const baseMesh = new THREE.Mesh(baseGeo, [floorMat, sideMat]);
    baseMesh.name = 'model_base';
    baseMesh.rotation.x = -Math.PI / 2;
    baseMesh.position.y = -B.thickness - 0.02;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    siteGroup.add(baseMesh);

    const studioFloor = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), floorMat);
    studioFloor.name = 'studio_floor';
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -B.thickness - 0.04;
    studioFloor.receiveShadow = true;
    siteGroup.add(studioFloor);
  }

  // 건물 앞 광장/보도
  const plazaMat = new THREE.MeshStandardMaterial({
    color: CAMPUS_PALETTE.plaza,
    roughness: 0.94,
    envMapIntensity: 0.38,
  });
  const plaza = makeBox(SITE_DATA.plaza.width, 0.1, SITE_DATA.plaza.depth, plazaMat, false, true);
  plaza.position.set(SITE_DATA.plaza.x, 0.05, SITE_DATA.plaza.z);
  siteGroup.add(plaza);

  const hqFore = makeBox(SITE_DATA.hqForecourt.width, 0.1, SITE_DATA.hqForecourt.depth, plazaMat, false, true);
  hqFore.position.set(SITE_DATA.hqForecourt.x, 0.05, SITE_DATA.hqForecourt.z);
  siteGroup.add(hqFore);

  // 둘레 도로 (남쪽 순암로 + 동쪽 도로 + 서쪽 도로 + 북쪽 제2공학관 앞 도로)
  // 15차: 옅은 회색 판(CAMPUS_PALETTE.road) → 아스콘 질감 (제1공학관 앞·대학본부 옆·행복관·학생회관 식당 옆·제2공학관 앞·동쪽 사잇길 모두)
  const roadMat = roadAsphaltMat();
  const roadMain = makeBox(SITE_DATA.roadMain.width, 0.07, SITE_DATA.roadMain.depth, roadMat, false, true);
  roadMain.position.set(SITE_DATA.roadMain.x, 0.035, SITE_DATA.roadMain.z);
  siteGroup.add(roadMain);

  const roadEast = makeBox(SITE_DATA.roadEastBend.width, 0.07, SITE_DATA.roadEastBend.depth, roadMat, false, true);
  roadEast.position.set(SITE_DATA.roadEastBend.x, 0.035, SITE_DATA.roadEastBend.z);
  siteGroup.add(roadEast);

  // 동쪽 외곽 도로 (남쪽 순암로에서 테니스장·산학협력관 동쪽을 따라 북쪽으로 비스듬히 연결)
  // 10차: 북쪽 끝부분은 산학협력관 주차 마당으로 내려가는 경사로가 대신함 → 경사로 끝부터만 지면 위 도로
  {
    const rd = SITE_DATA.roadEastDiag;
    const keep = rd.length - yardOutline.s1;
    const roadEastDiag = makeBox(rd.width, 0.07, keep, roadMat, false, true);
    const c = yardOutline.roadPt(yardOutline.s1 + keep / 2, 0);
    roadEastDiag.position.set(c.x, 0.035, c.z);
    roadEastDiag.rotation.y = yardOutline.angle;
    siteGroup.add(roadEastDiag);
    // 15차: 서쪽(코트 쪽) 인도 — 도로 윗면(0.07)보다 rise만큼 높음
    const walkG = new THREE.Group();
    walkG.name = 'east_walk';
    walkG.position.set(c.x, 0, c.z);
    walkG.rotation.y = yardOutline.angle;
    addEastWalkStrip(walkG, { length: keep, baseY: 0.0, height: 0.07 + SITE_DATA.eastWalk.rise });
    siteGroup.add(walkG);
  }
  buildIacfLowerYard(siteGroup, mats, roadMat, lineMatFor(), yardOutline);

  const rw = SITE_DATA.roadWest;
  const roadWest = makeBox(rw.width, 0.07, rw.depth, roadMat, false, true);
  roadWest.position.set(rw.x, 0.035, rw.z);
  siteGroup.add(roadWest);

  const rn = SITE_DATA.roadNorth;
  const roadNorth = makeBox(rn.width, 0.07, rn.depth, roadMat, false, true);
  roadNorth.position.set(rn.x, 0.035, rn.z);
  siteGroup.add(roadNorth);

  // 관람석 계단 (남쪽 5단 + 북쪽 4단 + 서쪽 3단)
  const bleacherMat = new THREE.MeshStandardMaterial({
    color: CAMPUS_PALETTE.bleacher,
    roughness: 0.92,
    envMapIntensity: 0.4,
  });
  const bl = SITE_DATA.bleachers;
  for (let s = 0; s < bl.steps; s++) {
    const h = 0.12 + (bl.steps - 1 - s) * bl.stepHeight;
    const step = makeBox(bl.width, h, bl.stepDepth, bleacherMat, true, true);
    const sz = bl.z - s * bl.stepDepth;
    step.position.set(bl.x, h / 2, sz);
    siteGroup.add(step);
  }

  const blN = SITE_DATA.bleachersNorth;
  for (let s = 0; s < blN.steps; s++) {
    const h = 0.12 + s * blN.stepHeight;
    const step = makeBox(blN.width, h, blN.stepDepth, bleacherMat, true, true);
    const sz = blN.z - s * blN.stepDepth;
    step.position.set(blN.x, h / 2, sz);
    siteGroup.add(step);
  }

  // 16차: 북쪽 계단 맨 위 연석 + 위쪽 아스콘(roadNorth) 위 흰 주차 칸 (사진 09·10, SITE_DATA.northLot 설명)
  {
    const nl = SITE_DATA.northLot;
    const topN = blN.z - (blN.steps - 1) * blN.stepDepth - blN.stepDepth / 2;   // 계단 북쪽 끝 z
    const curb = makeBox(blN.width, nl.curbHeight, nl.curbDepth, bleacherMat, true, true);
    curb.position.set(blN.x, nl.curbHeight / 2, topN - nl.curbDepth / 2);
    curb.name = 'north_lot_curb';
    siteGroup.add(curb);
    const z0 = topN - nl.curbDepth;            // 칸 시작(연석 북쪽 면)
    const zF = z0 - nl.boxDepth;               // 칸 앞줄
    const lotLines = new THREE.Group();
    lotLines.name = 'north_lot_lines';
    const y = 0.07 + 0.01;
    for (const gp of nl.groups) {
      const len = gp.n * nl.boxWidth;
      const front = makeBox(len + nl.line, 0.02, nl.line, lineMatFor(), false, true);
      front.position.set(gp.x0 + len / 2, y, zF);
      lotLines.add(front);
      for (let i = 0; i <= gp.n; i++) {
        const side = makeBox(nl.line, 0.02, nl.boxDepth, lineMatFor(), false, true);
        side.position.set(gp.x0 + i * nl.boxWidth, y, (z0 + zF) / 2);
        lotLines.add(side);
      }
    }
    siteGroup.add(lotLines);
  }

  const blW = SITE_DATA.bleachersWest;
  for (let s = 0; s < blW.steps; s++) {
    const h = 0.12 + s * blW.stepHeight;
    const step = makeBox(blW.stepWidth, h, blW.depth, bleacherMat, true, true);
    const sx = blW.x - s * blW.stepWidth;
    step.position.set(sx, h / 2, blW.z);
    siteGroup.add(step);
  }

  const lineMat = new THREE.MeshStandardMaterial({
    color: CAMPUS_PALETTE.courtLine,
    roughness: 0.85,
    envMapIntensity: 0.35,
  });

  // 1) 남쪽 인조잔디 미니 축구장 (사진 03 하단 짙은 녹색 구장)
  const turfSouthMat = new THREE.MeshStandardMaterial({
    color: 0x6f966a,
    roughness: 0.94,
    envMapIntensity: 0.35,
  });
  const ss = SITE_DATA.soccerSouth;
  const soccerSouth = makeBox(ss.width, 0.06, ss.depth, turfSouthMat, false, true);
  soccerSouth.position.set(ss.x, 0.03, ss.z);
  siteGroup.add(soccerSouth);

  // 남쪽 구장 흰 라인 (외곽·중앙선·센터서클)
  const addLineRect = (cx, cz, w, d, y = 0.072, lw = 0.22) => {
    const topL = makeBox(w, 0.02, lw, lineMat, false, true);
    topL.position.set(cx, y, cz - d / 2);
    siteGroup.add(topL);
    const botL = makeBox(w, 0.02, lw, lineMat, false, true);
    botL.position.set(cx, y, cz + d / 2);
    siteGroup.add(botL);
    const leftL = makeBox(lw, 0.02, d, lineMat, false, true);
    leftL.position.set(cx - w / 2, y, cz);
    siteGroup.add(leftL);
    const rightL = makeBox(lw, 0.02, d, lineMat, false, true);
    rightL.position.set(cx + w / 2, y, cz);
    siteGroup.add(rightL);
  };

  addLineRect(ss.x, ss.z, ss.width - 3.6, ss.depth - 3.0);
  const ssMid = makeBox(0.22, 0.02, ss.depth - 3.0, lineMat, false, true);
  ssMid.position.set(ss.x, 0.072, ss.z);
  siteGroup.add(ssMid);
  const ssCircle = new THREE.Mesh(new THREE.RingGeometry(3.8, 4.05, 28), lineMat);
  ssCircle.rotation.x = -Math.PI / 2;
  ssCircle.position.set(ss.x, 0.075, ss.z);
  siteGroup.add(ssCircle);

  // 2) 북쪽 주 축구장 (천연 잔디, 단순 판) — 8차에는 위성 03을 따라 흙으로 했으나, 14차 운영자 「Change to grass」로
  //    현장 사진 08·10·13의 노란빛 녹색 잔디로 바꿈. 위성 03은 벚꽃 철 사진이라 잔디가 아직 누렇던 때로 추정.
  const turfMainMat = new THREE.MeshStandardMaterial({
    color: CAMPUS_PALETTE.fieldGrass,
    roughness: 0.96,
    envMapIntensity: 0.3,
  });
  const sm = SITE_DATA.soccerMain;
  const soccerMain = makeBox(sm.width, 0.06, sm.depth, turfMainMat, false, true);
  soccerMain.position.set(sm.x, 0.03, sm.z);
  siteGroup.add(soccerMain);

  if (sm.lines) {
    addLineRect(sm.x, sm.z, sm.width - 4.4, sm.depth - 4.4);
    const smMid = makeBox(sm.width - 4.4, 0.02, 0.24, lineMat, false, true);
    smMid.position.set(sm.x, 0.072, sm.z);
    siteGroup.add(smMid);
    const smCircle = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.08, 32), lineMat);
    smCircle.rotation.x = -Math.PI / 2;
    smCircle.position.set(sm.x, 0.075, sm.z);
    siteGroup.add(smCircle);
    // 남·북 페널티 박스
    addLineRect(sm.x, sm.z - (sm.depth - 4.4) / 2 + 5.5, 22.0, 11.0);
    addLineRect(sm.x, sm.z + (sm.depth - 4.4) / 2 - 5.5, 22.0, 11.0);
  }

  // 3) 동쪽 체육 코트 구역 (17차: 사진 09처럼 빈곳 없이 초록 바닥 + 빨간 농구장·족구장 + 바닥 글자, SITE_DATA.courtZone)
  {
    const cz = SITE_DATA.courtZone;
    const rd = SITE_DATA.roadEastDiag;
    const ra = THREE.MathUtils.degToRad(rd.angleDeg);
    const roadEdgeW = (z) => rd.cx + (z - rd.cz) * Math.tan(ra) - rd.width / 2 / Math.cos(ra);   // 동쪽 외곽 도로 서쪽 가장자리
    const greenE = (z) => roadEdgeW(z) - cz.plantStrip;
    const flatMat = (color, offset) => surroundFlatMat(color, offset);
    // 초록 바닥 (윗면 0.05 = 16차 바닥판 높이)
    const greenPts = [
      [cz.x0, cz.zNorthWest], [cz.xStair, cz.zNorthWest], [cz.xStair, cz.zNorth], [greenE(cz.zNorth), cz.zNorth],
      [greenE(cz.zRoad), cz.zRoad], [cz.bleacherX1, cz.zRoad], [cz.bleacherX1, cz.zSouth], [cz.x0, cz.zSouth],
    ];
    // 두 코트 자리는 구멍으로 비움 (초록 판의 polygonOffset이 코트 윗면을 덮지 않게)
    const holeOf = (c) => [[c.x - c.width / 2, c.z - c.depth / 2], [c.x + c.width / 2, c.z - c.depth / 2], [c.x + c.width / 2, c.z + c.depth / 2], [c.x - c.width / 2, c.z + c.depth / 2]];
    const greenMesh = surroundZoneMesh(greenPts, flatMat(CAMPUS_PALETTE.courtGreen, 2), 0.05, [holeOf(SITE_DATA.basketballCourt), holeOf(SITE_DATA.tennisCourt)]);
    greenMesh.name = 'court_zone_green';
    siteGroup.add(greenMesh);
    // 도로 쪽 화단 띠 (나무 줄이 서는 자리)
    const stripPts = [[greenE(cz.zNorth), cz.zNorth], [roadEdgeW(cz.zNorth), cz.zNorth], [roadEdgeW(cz.zRoad), cz.zRoad], [greenE(cz.zRoad), cz.zRoad]];
    siteGroup.add(surroundZoneMesh(stripPts, flatMat(SURROUND_COLORS.innerLawn, 2), 0.04));

    const orangeMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.courtOrange, roughness: 0.85, envMapIntensity: 0.35 });
    const seg = (mat, x, z, w, d, y = 0.08) => {
      const m = makeBox(w, 0.02, d, mat, false, true);
      m.position.set(x, y, z);
      siteGroup.add(m);
    };
    const rect = (mat, x, z, w, d, lw, y = 0.08) => {
      seg(mat, x, z - d / 2, w + lw, lw, y);
      seg(mat, x, z + d / 2, w + lw, lw, y);
      seg(mat, x - w / 2, z, lw, d, y);
      seg(mat, x + w / 2, z, lw, d, y);
    };
    const arc = (mat, x, z, r, lw, a0, a1, y = 0.082) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(r - lw / 2, r + lw / 2, 48, 1, a0, a1 - a0), mat);
      m.rotation.x = -Math.PI / 2;   // 고리 각도 φ → 바닥 방향 (cos φ, −sin φ)
      m.position.set(x, y, z);
      m.receiveShadow = true;
      siteGroup.add(m);
    };
    const LW = 0.15;

    // 농구장 (동서로 긴 정식 규격 선: 가운데 선·원, 양 끝 제한구역·자유투 원·3점 선)
    const bb = SITE_DATA.basketballCourt;
    const bbCourt = makeBox(bb.width, 0.06, bb.depth, new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.courtRedBasket, roughness: 0.9, envMapIntensity: 0.35 }), false, true);
    bbCourt.position.set(bb.x, 0.04, bb.z);
    siteGroup.add(bbCourt);
    const hl = (bb.width - 1.6) / 2;   // 경기 구역 반 길이 12.2
    const hw = (bb.depth - 1.6) / 2;   // 반 폭 7.2
    rect(lineMat, bb.x, bb.z, hl * 2, hw * 2, LW);
    seg(lineMat, bb.x, bb.z, LW, hw * 2);
    arc(lineMat, bb.x, bb.z, 1.8, LW, 0, Math.PI * 2);
    const th = Math.asin(6.6 / 6.75);
    for (const sgn of [-1, 1]) {
      const xb = bb.x + sgn * hl;                       // 끝선
      rect(lineMat, xb - sgn * 2.9, bb.z, 5.8, 4.9, LW); // 제한구역 5.8 × 4.9
      arc(lineMat, xb - sgn * 5.8, bb.z, 1.8, LW, 0, Math.PI * 2); // 자유투 원
      const xh = xb - sgn * 1.575;                      // 골대 중심
      const a0 = sgn < 0 ? -th : Math.PI - th;
      arc(lineMat, xh, bb.z, 6.75, LW, a0, a0 + 2 * th); // 3점 호
      const xe = xh - sgn * 6.75 * Math.cos(th);
      for (const sz of [-1, 1]) seg(lineMat, (xb + xe) / 2, bb.z + sz * 6.6, Math.abs(xe - xb), LW);
    }

    // 족구장 (남북으로 김, 가운데 동서 방향 그물 자리): 흰 바깥 선 + 주황 안쪽 선·가운데 선 (사진 09)
    const tn = SITE_DATA.tennisCourt;
    const tnCourt = makeBox(tn.width, 0.06, tn.depth, new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.courtRedJokgu, roughness: 0.9, envMapIntensity: 0.35 }), false, true);
    tnCourt.position.set(tn.x, 0.04, tn.z);
    siteGroup.add(tnCourt);
    rect(lineMat, tn.x, tn.z, tn.width - 0.4, tn.depth - 0.4, LW);
    rect(orangeMat, tn.x, tn.z, 10.0, 20.4, LW);
    seg(orangeMat, tn.x, tn.z, 10.0, LW);
    const tnNet = makeBox(tn.width - 0.8, 0.06, 0.14, lineMat, false, true);
    tnNet.position.set(tn.x, 0.1, tn.z);
    siteGroup.add(tnNet);
    // 그물 기둥 2개 + 그물 (사진 09·13: 흰 기둥, 높이는 족구 그물 높이 1.1 m 기준 추정)
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf2f3f3, roughness: 0.6, envMapIntensity: 0.4 });
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), postMat);
      post.position.set(tn.x + sx * (tn.width / 2 - 0.2), 0.6, tn.z);
      post.castShadow = true;
      siteGroup.add(post);
    }
    const netMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 });
    const netPanel = new THREE.Mesh(new THREE.PlaneGeometry(tn.width - 0.4, 0.5), netMat);
    netPanel.position.set(tn.x, 0.85, tn.z);
    siteGroup.add(netPanel);
    const netTop = makeBox(tn.width - 0.4, 0.05, 0.05, postMat, false, false);
    netTop.position.set(tn.x, 1.1, tn.z);
    siteGroup.add(netTop);

    // 운동장과 코트 구역 사이 배수 덮개 줄 (사진 13 왼쪽 아래 철 덮개, 사진 09 운동장 동쪽 끝 회색 줄)
    const grate = makeBox(0.4, 0.02, cz.zSouth - cz.zNorthWest, new THREE.MeshStandardMaterial({ color: 0x55595c, roughness: 0.7, envMapIntensity: 0.3 }), false, true);
    grate.position.set(cz.x0 + 0.2, 0.06, (cz.zSouth + cz.zNorthWest) / 2);
    siteGroup.add(grate);

    // 바닥 글자
    for (const t of cz.texts) siteGroup.add(courtFloorText(t));
  }

  // 15차: 이동식 골대 4개 (북쪽 잔디 구장·남쪽 인조잔디, 사진 10·13)
  buildMobileGoals(siteGroup);
  // 18차: 이동식 농구대 2개 (사진 09)
  buildMobileHoops(siteGroup);

  // 4) 제1·2행복관 연결 통로교 (사진 03)
  const br = SITE_DATA.dormBridge;
  const bridge = makeRoundedBox(br.width, br.height, br.depth, 0.1, mats.wallPlain, true, true);
  bridge.position.set(br.x, br.y, br.z);
  siteGroup.add(bridge);

  // 단순 형태 수목 (구·원뿔 소량)
  const mapleMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.treeMaple, roughness: 0.92, envMapIntensity: 0.38 });
  const greenMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.treeGreen, roughness: 0.92, envMapIntensity: 0.38 });
  const coneMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.treeCone, roughness: 0.9, envMapIntensity: 0.38 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: CAMPUS_PALETTE.trunk, roughness: 0.95, envMapIntensity: 0.3 });

  for (const t of SITE_DATA.trees) {
    const tg = new THREE.Group();
    const s = t.scale || 1.0;

    if (t.type === 'maple') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.2 * s, 7), trunkMat);
      trunk.position.y = 1.1 * s;
      trunk.castShadow = true;
      tg.add(trunk);

      const blobs = [
        [0, 3.0 * s, 0, 2.0 * s, 1.35 * s, 1.85 * s],
        [-1.15 * s, 2.65 * s, 0.35 * s, 1.35 * s, 1.05 * s, 1.25 * s],
        [1.15 * s, 2.75 * s, -0.3 * s, 1.4 * s, 1.1 * s, 1.3 * s],
      ];
      for (const [bx, by, bz, sx, sy, sz] of blobs) {
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), mapleMat);
        crown.position.set(bx, by, bz);
        crown.scale.set(sx, sy, sz);
        crown.castShadow = true;
        crown.receiveShadow = true;
        tg.add(crown);
      }
    } else if (t.type === 'cone') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.0 * s, 6), trunkMat);
      trunk.position.y = 0.5 * s;
      tg.add(trunk);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.35 * s, 3.8 * s, 8), coneMat);
      cone.position.y = 2.6 * s;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tg.add(cone);
    } else {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05 * s, 1), greenMat);
      bush.position.y = 0.65 * s;
      bush.scale.set(1.25, 0.72, 1.1);
      bush.castShadow = true;
      bush.receiveShadow = true;
      tg.add(bush);
    }

    tg.position.set(t.x, 0.1, t.z);
    siteGroup.add(tg);
  }

  // 14차: 캠퍼스 바깥 주변 경관 (아파트 제외)
  buildSurroundings(siteGroup, mats, yardOutline);

  return siteGroup;
}

// ───────────────────────────────────────────────────────────────────────────
// 전체 캠퍼스 모형 조립 + grow 애니메이션 상태 핸들 반환
// ───────────────────────────────────────────────────────────────────────────

/**
 * 19차(2026-12-12): 제2공학관 북면 바깥 엘리베이터 탑 한 층 분량
 * 탑 몸체(외벽 회베이지) + 층 띠 + 북면 세로 유리 띠(2층 이상) / 1층은 북면 유리 출입문과 작은 차양
 * 좌표는 건물 중심 기준(북쪽 = −Z), 북면 = −depth/2
 */
function buildBackElevatorFloor(bData, floorIdx, floorH, mats) {
  const e = bData.backElevator;
  const g = new THREE.Group();
  g.name = 'back_elevator_floor';
  const wallMat = mats.getWallMat(CAMPUS_PALETTE.wallTower);
  const zN = -bData.depth / 2 - e.depth;
  const zc = -bData.depth / 2 - e.depth / 2;
  const body = makeBox(e.width, floorH, e.depth, wallMat, true, true);
  body.position.set(e.offsetX, floorH / 2, zc);
  g.add(body);
  const band = makeBox(e.width + 0.1, 0.16, e.depth + 0.05, mats.parapetCap, true, true);
  band.position.set(e.offsetX, floorH - 0.08, zc - 0.025);
  g.add(band);
  if (floorIdx === 0) {
    const doorW = 1.8, doorH = 2.4;
    const frame = makeBox(doorW + 0.24, doorH + 0.12, 0.1, mats.windowFrame, false, true);
    frame.position.set(e.offsetX, (doorH + 0.12) / 2, zN - 0.03);
    g.add(frame);
    const door = makeBox(doorW, doorH, 0.1, mats.windowTopGlass, false, false);
    door.position.set(e.offsetX, doorH / 2, zN - 0.06);
    g.add(door);
    const mid = makeBox(0.05, doorH, 0.12, mats.windowFrame, false, false);
    mid.position.set(e.offsetX, doorH / 2, zN - 0.08);
    g.add(mid);
    const canopy = makeBox(e.width + 0.4, 0.14, 1.2, mats.parapetCap, true, true);
    canopy.position.set(e.offsetX, doorH + 0.45, zN - 0.6);
    g.add(canopy);
  } else {
    const glassH = floorH - 0.55;
    const strip = makeBox(1.5, glassH, 0.1, mats.glassTower, false, false);
    strip.position.set(e.offsetX, 0.2 + glassH / 2, zN - 0.04);
    g.add(strip);
  }
  return g;
}

/** 19차: 엘리베이터 탑 꼭대기 기계실 (파라펫보다 capAbove만큼 높음) */
function buildBackElevatorTop(bData, mats) {
  const e = bData.backElevator;
  const g = new THREE.Group();
  g.name = 'back_elevator_top';
  const wallMat = mats.getWallMat(CAMPUS_PALETTE.wallTower);
  const h = (bData.parapetHeight || 1.0) + e.capAbove;
  const zc = -bData.depth / 2 - e.depth / 2;
  const box = makeBox(e.width, h, e.depth, wallMat, true, true);
  box.position.set(e.offsetX, h / 2, zc);
  g.add(box);
  const cap = makeBox(e.width + 0.14, 0.12, e.depth + 0.14, mats.parapetCap, true, true);
  cap.position.set(e.offsetX, h + 0.06, zc);
  g.add(cap);
  return g;
}

export function buildCampus() {
  const mats = createMaterials();
  const root = new THREE.Group();
  root.name = 'ict_polytech_full_campus';

  root.add(buildSiteContext(mats));

  const buildingControllers = [];

  for (const bData of ALL_BUILDINGS) {
    const bGroup = new THREE.Group();
    bGroup.name = bData.id;
    bGroup.position.set(bData.x, 0, bData.z);

    const floorGroups = [];
    let yCursor = 0;
    let base3FHeight = 0;

    for (let f = 0; f < bData.floors; f++) {
      const fh = bData.floorHeights[f];
      const fg = buildFloorGroup(bData, f, fh, mats);
      // 19차: 북면 바깥 엘리베이터 탑 한 층 분량 (층 그룹 안에 넣어 S08 층 쌓기 때 층과 함께 내려옴)
      if (bData.backElevator) fg.add(buildBackElevatorFloor(bData, f, fh, mats));
      fg.position.y = yCursor;
      bGroup.add(fg);
      floorGroups.push({ group: fg, baseY: yCursor, height: fh, floorNumber: f + 1 });
      yCursor += fh;
      if (f < 3) base3FHeight = yCursor;
    }

    if (bData.entrance) {
      bGroup.add(buildEntrance(bData.entrance, bData, mats));
    }

    // 10차: 지면 아래 주차층 (산학협력관)
    if (bData.lowerLevel) {
      const b1 = buildLowerParkingLevel(bData, mats);
      b1.position.y = -bData.lowerLevel.height;
      bGroup.add(b1);
    }

    // 11차: 위층이 물러난 건물은 맨 위층 바닥 크기로 지붕을 만듦 (roofFootprint)
    const rf = bData.roofFootprint;
    const { roofGroup, featuresGroup } = buildRoofGroup(rf ? { ...bData, depth: rf.depth } : bData, mats);
    roofGroup.position.y = yCursor;
    if (rf) roofGroup.position.z = rf.offsetZ;
    bGroup.add(roofGroup);
    // 12차: 벽 위 끝 글자 간판은 지붕 그룹에 붙여 층 쌓기·S08에서 맨 위층과 함께 움직이게 함
    if (bData.wallSign) roofGroup.add(buildWallSign(bData, mats));
    // 19차: 엘리베이터 탑 꼭대기 기계실 (지붕 그룹에 붙여 맨 위층과 함께 움직임)
    if (bData.backElevator) roofGroup.add(buildBackElevatorTop(bData, mats));

    // 11차: 산학협력관 옥상 계단실 탑·간판 틀
    if (bData.facadeStyle === 'iacf') {
      const top = buildIacfTop(bData, mats);
      top.position.y = yCursor;
      bGroup.add(top);
    }

    root.add(bGroup);

    buildingControllers.push({
      data: bData,
      isSouthRow: BUILDINGS.includes(bData),
      group: bGroup,
      floorGroups,
      roofGroup,
      featuresGroup,
      base3FHeight,
      finalHeight: yCursor,
    });
  }

  return {
    root,
    buildings: buildingControllers,
    // 꾸미기 페이지(decorate.html)의 밤 조명이 창 유리 재질을 밝히는 데 씀 (기존 화면에는 영향 없음)
    mats,
  };
}

/**
 * 탄성 바운스 곡선 (살짝 눌렸다 튀어오르며 안착)
 */
function elasticSquashPop(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const c = 1 - Math.exp(-7.5 * u) * Math.cos(u * Math.PI * 2.5);
  return Math.max(0.05, c);
}

/**
 * 기존 &grow 층 쌓기 시연 시간표 (남쪽 줄 3층 → 5층/6층, 4초)
 * 추가 캠퍼스 건물은 최종 완성 상태를 유지
 */
export function applyGrowTime(campus, timeSeconds) {
  const t = Math.max(0, timeSeconds);

  for (const ctrl of campus.buildings) {
    ctrl.group.visible = true;
    ctrl.group.position.y = 0;
    ctrl.group.scale.set(1, 1, 1);

    if (!ctrl.isSouthRow) {
      for (const fg of ctrl.floorGroups) {
        fg.group.visible = true;
        fg.group.position.y = fg.baseY;
        fg.group.scale.set(1, 1, 1);
      }
      ctrl.roofGroup.position.y = ctrl.finalHeight;
      ctrl.featuresGroup.visible = true;
      ctrl.featuresGroup.position.y = 0.16;
      ctrl.featuresGroup.scale.set(1, 1, 1);
      continue;
    }

    const id = ctrl.data.id;
    const stagger = ctrl.data.growStagger || 0;
    let currentTopY = ctrl.base3FHeight;

    // 4층 (index 3)
    if (ctrl.floorGroups.length >= 4) {
      const f4 = ctrl.floorGroups[3];
      const start4 = 0.15 + stagger;
      const dur4 = 0.56;
      const u4 = (t - start4) / dur4;

      if (u4 <= 0) {
        f4.group.visible = false;
        f4.group.scale.set(1, 0.001, 1);
      } else {
        f4.group.visible = true;
        const sy = elasticSquashPop(Math.min(1, u4));
        const sz = 1 + (1 - sy) * 0.06;
        f4.group.scale.set(1, sy, sz);
        f4.group.position.y = currentTopY;
        currentTopY += f4.height * sy;
      }
    }

    // 5층 (index 4)
    if (ctrl.floorGroups.length >= 5) {
      const f5 = ctrl.floorGroups[4];
      const start5 = 1.05 + stagger;
      const dur5 = 0.58;
      const u5 = (t - start5) / dur5;

      if (u5 <= 0) {
        f5.group.visible = false;
        f5.group.scale.set(1, 0.001, 1);
      } else {
        f5.group.visible = true;
        const sy = elasticSquashPop(Math.min(1, u5));
        const sz = 1 + (1 - sy) * 0.06;
        f5.group.scale.set(1, sy, sz);
        f5.group.position.y = currentTopY;
        currentTopY += f5.height * sy;
      }
    }

    // 6층 (index 5) — 유리 탑 → 중앙 아치탑 → 서쪽 대형 유리층(맨 마지막)
    if (ctrl.floorGroups.length >= 6) {
      const f6 = ctrl.floorGroups[5];
      let start6 = 2.15;
      let dur6 = 0.64;
      if (id === 'glass_elevator_tower') {
        start6 = 2.0;
        dur6 = 0.6;
      } else if (id === 'eng1_center_tower') {
        start6 = 2.18;
        dur6 = 0.64;
      } else if (id === 'eng1_west') {
        start6 = 2.95;
        dur6 = 0.72;
      }

      const u6 = (t - start6) / dur6;
      if (u6 <= 0) {
        f6.group.visible = false;
        f6.group.scale.set(1, 0.001, 1);
      } else {
        f6.group.visible = true;
        const sy = elasticSquashPop(Math.min(1, u6));
        const sz = 1 + (1 - sy) * 0.06;
        f6.group.scale.set(1, sy, sz);
        f6.group.position.y = currentTopY;
        currentTopY += f6.height * sy;
      }
    }

    ctrl.roofGroup.position.y = currentTopY;

    let featStart = 1.75 + stagger * 0.6;
    let featDur = 0.56;
    if (id === 'eng1_center_tower') {
      featStart = 2.62;
      featDur = 0.58;
    } else if (id === 'eng1_west') {
      featStart = 3.36;
      featDur = 0.46;
    }

    const uf = (t - featStart) / featDur;
    if (uf <= 0) {
      ctrl.featuresGroup.visible = false;
      ctrl.featuresGroup.scale.set(1, 0.001, 1);
    } else {
      ctrl.featuresGroup.visible = true;
      ctrl.featuresGroup.position.y = 0.16;
      const sf = elasticSquashPop(Math.min(1, uf));
      ctrl.featuresGroup.scale.set(1, sf, 1);
    }
  }
}

// ───────────────────────────────────────────────────────────────────────────
// S08 변천사 쇼츠 증축 시연 (길이 10.336초, 30fps, n = 0~309)
// - 시작 상태(2008년): 대학본부·연결부 5층, 산학협력관·행복관 그대로,
//   제1공학관(서·중앙·동) 3층(유리 탑·퍼걸러·6층 유리·철탑 없음),
//   제2공학관 3층(옥상 돔·채광창 없음), 학생회관 3층
// - 각 층이 위에서 내려와 정확히 landT에 착지 후 살짝 눌렸다 튐
// - 마지막 착지: 제1공학관 2.229초, 제2공학관 5.982초, 학생회관 9.574초
// ───────────────────────────────────────────────────────────────────────────

export const S08_DURATION = 10.336;

export const S08_TIMELINE = {
  // 1) 제1공학관 (약 1.20초 구간: 1.030s → 최종 착지 2.229s)
  eng1_f4: { start: 1.03, land: 1.33 },
  eng1_f5: { start: 1.33, land: 1.63 },
  eng1_elevator: { start: 1.45, land: 1.83 },
  eng1_f6: { start: 1.63, land: 1.93 },
  eng1_roofFeatures: { start: 1.93, land: 2.229 },
  // 2) 제2공학관 (약 1.20초 구간: 4.780s → 최종 착지 5.982s)
  eng2_f4: { start: 4.78, land: 5.18 },
  eng2_f5: { start: 5.18, land: 5.58 },
  eng2_roofFeatures: { start: 5.58, land: 5.982 },
  // 3) 학생회관 (약 1.20초 구간: 8.374s → 최종 착지 9.574s, 이후 정지 상태)
  su_f4: { start: 8.374, land: 8.95 },
  su_f5: { start: 8.95, land: 9.45 },
  su_roofFeatures: { start: 9.3, land: 9.574 },
};

/**
 * 위에서 내려와 정확히 landT에 착지한 뒤 살짝 눌렸다 튀는 상태 계산
 * 반환: { visible, yOffset, scaleY, scaleZ, landed }
 */
function evalDropAndSquash(t, startT, landT, dropHeight = 14.0, settleDur = 0.14) {
  if (t < startT) {
    return { visible: false, yOffset: dropHeight, scaleY: 1, scaleZ: 1, landed: false };
  }
  if (t < landT) {
    const u = (t - startT) / Math.max(0.001, landT - startT);
    // 중력 가속 하강 (t = landT 에서 yOffset = 0 정확히 착지)
    const yOffset = dropHeight * (1 - u * u);
    const scaleY = 1 + 0.05 * u;
    return { visible: true, yOffset, scaleY, scaleZ: 1, landed: false };
  }
  const dt = t - landT;
  if (dt < settleDur) {
    const v = dt / settleDur;
    // 착지 순간 살짝 눌렸다(-14%) 반동(+3%) 후 안착
    const squash = -0.22 * Math.sin(v * Math.PI * 2.0) * Math.exp(-3.6 * v);
    const scaleY = Math.max(0.82, 1 + squash);
    const scaleZ = 1 - squash * 0.14;
    return { visible: true, yOffset: 0, scaleY, scaleZ, landed: true };
  }
  return { visible: true, yOffset: 0, scaleY: 1, scaleZ: 1, landed: true };
}

export function applyS08Time(campus, timeSeconds) {
  const t = Math.max(0, timeSeconds);

  for (const ctrl of campus.buildings) {
    const id = ctrl.data.id;

    // 1) 처음부터 끝까지 그대로 유지되는 건물: 대학본부·연결부(2007년 5층 완료), 산학협력관, 제1·2행복관
    if (
      id === 'hq_main' ||
      id === 'hq_connector' ||
      ctrl.data.s08Group === 'static'
    ) {
      ctrl.group.visible = true;
      ctrl.group.position.y = 0;
      ctrl.group.scale.set(1, 1, 1);
      for (const fg of ctrl.floorGroups) {
        fg.group.visible = true;
        fg.group.position.y = fg.baseY;
        fg.group.scale.set(1, 1, 1);
      }
      ctrl.roofGroup.position.y = ctrl.finalHeight;
      ctrl.featuresGroup.visible = true;
      ctrl.featuresGroup.position.y = 0.16;
      ctrl.featuresGroup.scale.set(1, 1, 1);
      continue;
    }

    // 2) 유리 엘리베이터 기둥: 2008년에는 없음 → 2015년 제1공학관 증축 시 통째로 내려와 착지
    if (id === 'glass_elevator_tower') {
      const st = evalDropAndSquash(t, S08_TIMELINE.eng1_elevator.start, S08_TIMELINE.eng1_elevator.land, 16.0, 0.16);
      ctrl.group.visible = st.visible;
      ctrl.group.position.y = st.yOffset;
      ctrl.group.scale.set(1, st.scaleY, st.scaleZ);
      for (const fg of ctrl.floorGroups) {
        fg.group.visible = true;
        fg.group.position.y = fg.baseY;
        fg.group.scale.set(1, 1, 1);
      }
      ctrl.roofGroup.position.y = ctrl.finalHeight;
      ctrl.featuresGroup.visible = true;
      continue;
    }

    // 3) 3층 → 5층/6층 증축 대상 건물: 제1공학관(서·중앙·동), 제2공학관(서·중앙·동), 학생회관
    ctrl.group.visible = true;
    ctrl.group.position.y = 0;
    ctrl.group.scale.set(1, 1, 1);

    let f4Slot = null;
    let f5Slot = null;
    let f6Slot = null;
    let featSlot = null;

    if (id === 'eng1_west' || id === 'eng1_center_tower' || id === 'eng1_east') {
      f4Slot = S08_TIMELINE.eng1_f4;
      f5Slot = S08_TIMELINE.eng1_f5;
      f6Slot = S08_TIMELINE.eng1_f6;
      featSlot = S08_TIMELINE.eng1_roofFeatures;
    } else if (ctrl.data.s08Group === 'eng2') {
      f4Slot = S08_TIMELINE.eng2_f4;
      f5Slot = S08_TIMELINE.eng2_f5;
      featSlot = S08_TIMELINE.eng2_roofFeatures;
    } else if (ctrl.data.s08Group === 'student_union') {
      f4Slot = S08_TIMELINE.su_f4;
      f5Slot = S08_TIMELINE.su_f5;
      featSlot = S08_TIMELINE.su_roofFeatures;
    }

    // 1~3층은 항상 고정
    for (let i = 0; i < Math.min(3, ctrl.floorGroups.length); i++) {
      const fg = ctrl.floorGroups[i];
      fg.group.visible = true;
      fg.group.position.y = fg.baseY;
      fg.group.scale.set(1, 1, 1);
    }

    let landedTopY = ctrl.base3FHeight;
    const upperSlots = [f4Slot, f5Slot, f6Slot];

    for (let idx = 3; idx < ctrl.floorGroups.length; idx++) {
      const fg = ctrl.floorGroups[idx];
      const slot = upperSlots[idx - 3];
      if (!slot) {
        fg.group.visible = true;
        fg.group.position.y = landedTopY;
        fg.group.scale.set(1, 1, 1);
        landedTopY += fg.height;
        continue;
      }

      // 학생회관 5층(9.45s 착지)은 0.124초 눌림 반동 후 9.574초에 완전 정지
      const settle = slot.land >= 9.4 ? Math.max(0, 9.574 - slot.land) : 0.14;
      const st = evalDropAndSquash(t, slot.start, slot.land, 14.0, settle);
      if (!st.visible) {
        fg.group.visible = false;
      } else {
        fg.group.visible = true;
        // 하강 중에는 목표 baseY 기준으로 낙하하고, 착지 후에는 누적 landedTopY에 밀착(수직 튐 방지)
        fg.group.position.y = st.landed ? landedTopY : fg.baseY + st.yOffset;
        fg.group.scale.set(1, st.scaleY, st.scaleZ);
        if (st.landed) {
          landedTopY += fg.height * st.scaleY;
        }
      }
    }

    // 옥상 바닥·파라펫은 현재 착지 완료된 최상층 위에 밀착
    ctrl.roofGroup.position.y = landedTopY;

    // 옥상 설비(퍼걸러·철탑·제2공학관 돔 2개·채광창·학생회관 옥탑)는 마지막 착지 시각에 위에서 내려와 안착
    if (featSlot) {
      const settle = featSlot.land >= 9.57 ? 0.0 : 0.15;
      const fst = evalDropAndSquash(t, featSlot.start, featSlot.land, 12.0, settle);
      if (!fst.visible) {
        ctrl.featuresGroup.visible = false;
      } else {
        ctrl.featuresGroup.visible = true;
        ctrl.featuresGroup.position.y = 0.16 + fst.yOffset;
        ctrl.featuresGroup.scale.set(1, fst.scaleY, fst.scaleZ);
      }
    }
  }
}

/**
 * 전체 삼각형 수 계산 (window.__INFO.triangles 용)
 */
export function countSceneTriangles(object) {
  let triangles = 0;
  object.traverse((child) => {
    if (child.isMesh && child.geometry) {
      const geom = child.geometry;
      if (geom.index) {
        triangles += geom.index.count / 3;
      } else if (geom.attributes.position) {
        triangles += geom.attributes.position.count / 3;
      }
    }
  });
  return Math.round(triangles);
}
