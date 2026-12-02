// WeSee 디자인 시스템 → Three.js
// 색은 css/tokens.css와 같은 값입니다. 3D 톤을 바꾸고 싶으면 이 파일만 고치세요.
import * as THREE from 'three';

const color = {
  ground900: 0x202020,
  ground800: 0x282828, // 안개 색 = 배경 바닥색
  mistTeal: 0x4d6468,  // 하늘빛 (HemisphereLight)
  building: 0xd8d8d8,  // 건물: 모노톤 화이트 클레이
  hill: 0x343837,      // 언덕(개운산 등)
  natural: 0x323736,   // 녹지
  landuse: 0x363838,   // 토지 구역
  plaza: 0x474a4a,     // 광장·운동장·코트
  base: 0x2c2d2d,      // 바닥판
  brandCyan: 0x00c8ff, // 선택 하이라이트
};

export const theme = {
  color,
  scene: {
    // 안개 거리는 모델 크기(대각선 길이)에 대한 비율
    fogNear: 0.55,
    fogFar: 1.7,
    ambientIntensity: 0.55,
    hemiIntensity: 0.9,
    keyIntensity: 2.2,
    cameraFov: 40,
    cameraPolarMax: 1.25, // 라디안. 바닥 아래로 못 내려가게
  },

  // 겹친 바닥면 정리용: 종류별로 띄우는 높이(m)와 그리는 순서
  layerLift: { landuse: 0.3, natural: 0.6, plaza: 0.9 },
  layerOrder: { base: 0, landuse: 1, natural: 2, plaza: 3 },

  material(kind) {
    const c = color[kind] ?? color.landuse;
    if (kind === 'building') {
      return new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0 });
    }
    return new THREE.MeshStandardMaterial({ color: c, roughness: 1, metalness: 0 });
  },

  highlightMaterial: new THREE.MeshStandardMaterial({
    color: color.building, emissive: color.brandCyan, emissiveIntensity: 0.3, roughness: 0.7,
  }),
};

// three.js는 모델을 불러올 때 이름의 공백을 '_'로 바꾸고 : . / [ ] 를 지운다.
// 비교할 때는 양쪽을 같은 방식으로 바꿔서 비교한다.
export function normName(s = '') {
  return s.trim().replace(/\s+/g, '_').replace(/[\[\]\.:\/]/g, '');
}

// 모델 객체 이름 → 재질 종류
export function classify(name = '') {
  const n = normName(name);
  if (!n) return 'base';
  if (/^Areas_?landuse/i.test(n)) return 'landuse';
  if (/^Areas_?natural/i.test(n)) return 'natural';
  if (/^natural_\d/i.test(n)) return 'hill';
  if (/^Leisure/i.test(n) || /광장|Square|운동장|Ground|테니스장|Court/.test(n)) return 'plaza';
  return 'building';
}
