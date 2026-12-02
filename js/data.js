// 화면에 보여줄 데이터. 여기만 고치면 카드·지도 라벨·탭이 같이 바뀝니다.

export const user = { name: 'Seojin', city: 'Seoul', tempC: 15 };

// 위험 리포트 = 하단 카드 1장 + 지도 위 라벨 1개
//   anchor: 3D 모델(.glb) 안의 객체 이름이 이 글자로 시작하면 그 위에 라벨을 띄웁니다.
//           모델 객체 이름은 브라우저 콘솔의 '객체 이름별 개수' 로그에서 확인할 수 있습니다.
//   level : 'high' | 'mid' | 'low'  → 배지 색 (빨강 / 연두 / 초록)
//   icon  : assets/icons 안의 위험 유형 아이콘
export const hazards = [
  {
    id: 'flooding',
    title: 'Flooding',
    place: 'Anam Station Exit 3, Anam-dong',
    people: 89, reports: 7, level: 'high',
    icon: 'hazard-flood.png', mapIcon: 'marker-flood-a.png', mapLabel: 'urban flooding',
    anchor: '고려대학교 안암병원 Korea Univ Medical Center', // 안암역 3번 출구와 가장 가까운 모델 객체
    keywords: ['flood', '침수', 'anam station', '안암역'],
  },
  {
    id: 'power-line',
    title: 'Power Line Hazards',
    place: 'Media Hall, Anam-dong',
    people: 3, reports: 3, level: 'mid',
    icon: 'hazard-power.png', mapIcon: 'hazard-power.png', mapLabel: 'power line hazard',
    anchor: '미디어관',
    keywords: ['power', 'line', '전선', 'media', '미디어'],
  },
  {
    id: 'potholes',
    title: 'Potholes',
    place: '145 Anam-ro, Anam-dong',
    people: 50, reports: 2, level: 'low',
    icon: 'hazard-pothole.png', mapIcon: 'marker-settlement.png', mapLabel: 'road settlement',
    anchor: '중앙광장', // 안암로 145 = 고려대 본교 주소
    keywords: ['pothole', '포트홀', 'road', '도로', 'anam-ro', '안암로'],
  },
  {
    id: 'manhole',
    title: 'Displaced manhole',
    place: 'LG-Posco Hall, Anam-dong',
    people: 24, reports: 8, level: 'high',
    icon: 'hazard-flood.png', mapIcon: 'marker-flood-b.png', mapLabel: 'displaced manhole',
    anchor: 'LG-POSCO',
    keywords: ['manhole', '맨홀', 'posco', '경영관'],
  },
];

// 상단 구역 탭: 누르면 카메라가 그 구역으로 이동합니다.
//   center: 모델 좌표(미터) — x 동서, z 남북. distance: 카메라 거리 배율(모델 전체 크기 대비)
export const regions = [
  { id: 'all',      label: 'Anam-dong',      center: null,              distance: 0.62 },
  { id: 'main',     label: 'Main Campus',    center: [-190, 0, 300],    distance: 0.3 },
  { id: 'science',  label: 'Science Campus', center: [520, 0, -450],    distance: 0.3 },
  { id: 'medical',  label: 'Medical Ctr.',   center: [520, 0, 120],     distance: 0.26 },
  { id: 'dorm',     label: 'Dormitory',      center: [300, 0, 620],     distance: 0.26 },
];

// CCTV 위치 (임의 배치). 사이드바 'CCTV map'을 누르면 지도에 표시됩니다.
//   anchor: 기준 건물 이름 앞부분, offset: 그 건물 중심에서 떨어진 거리 [동서 x, 남북 z] (m)
export const cctvs = [
  { id: 'CCTV-01', anchor: '미디어관',      offset: [-48, 10] },
  { id: 'CCTV-02', anchor: '중앙광장',      offset: [120, -90] },
  { id: 'CCTV-03', anchor: '중앙광장',      offset: [-110, 80] },
  { id: 'CCTV-04', anchor: '본관',          offset: [55, -40] },
  { id: 'CCTV-05', anchor: '학생회관',      offset: [-45, 30] },
  { id: 'CCTV-06', anchor: '정경대학',      offset: [52, 20] },
  { id: 'CCTV-07', anchor: 'LG-POSCO',      offset: [-50, -35] },
  { id: 'CCTV-08', anchor: '교육관',        offset: [60, 45] },
  { id: 'CCTV-09', anchor: '신공학관',      offset: [-50, 40] },
  { id: 'CCTV-10', anchor: '과학도서관',    offset: [-85, 10] },
  { id: 'CCTV-11', anchor: '고려대학교 안암병원 Korea Univ Medical Center', offset: [-125, -60] },
  { id: 'CCTV-12', anchor: '프런티어관',    offset: [0, -50] },
  { id: 'CCTV-13', anchor: '하나과학관',    offset: [-70, 50] },
  { id: 'CCTV-14', anchor: '스타벅스',      offset: [-60, -40] },
];
