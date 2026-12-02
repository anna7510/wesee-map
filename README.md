# WeSee · 안암동 인터랙티브 맵

Figma 「UI 시스템_Dashboard」 화면을 Three.js로 구현한 웹 프로토타입입니다.

## 실행하기

`index.html`을 더블클릭하면 3D 모델이 불러와지지 않습니다(브라우저 보안 정책). 아래 중 하나로 여세요.

- **VS Code:** 확장 프로그램 `Live Server` 설치 → `index.html` 우클릭 → *Open with Live Server*
- **터미널:** 이 폴더에서 `npx serve` 실행 → 나온 주소(예: http://localhost:3000)를 브라우저로 열기

인터넷 연결이 필요합니다(three.js와 Roboto Flex 폰트를 CDN에서 불러옴).

## 폴더 구조

```
index.html          화면 뼈대 (UI 요소 배치)
css/tokens.css      디자인 시스템 토큰 — 색·글자·간격 값은 여기서만 관리
css/style.css       대시보드 레이아웃 (Figma 1728×1117 좌표 기준)
js/data.js          ★ 위험 리포트·구역 탭 데이터 — 내용을 바꿀 땐 이 파일만 고치면 됨
js/theme.js         3D 톤 (건물·지면 색, 조명, 안개, 카메라)
js/main.js          3D 씬, 모델 불러오기, 라벨, 카메라 이동, 클릭 처리
js/ui.js            카드·탭·사이드바·입력창·토스트 동작
models/anam-5ga.glb 안암동 3D 모델 (Rhino .3dm에서 내보낸 것)
assets/             Figma에서 가져온 아이콘·로고
```

## 할 수 있는 것

- 마우스 드래그로 회전, 휠로 확대/축소, 우클릭 드래그로 이동
- **하단 카드** 또는 **지도 위 아이콘** 클릭 → 그 위치로 카메라 이동 + 건물 하이라이트 + 지도 위에 위험 카드 표시 (빈 곳 클릭이나 Esc로 닫기)
- **상단 구역 탭** (Anam-dong / Main Campus / Science Campus / Medical Ctr. / Dormitory) → 구역 이동
- **건물 클릭** → 건물 이름 표시
- **사이드바 Layer map** → 위험 라벨 켜기/끄기
- **사이드바 CCTV map** → 캠퍼스 곳곳에 CCTV 아이콘 표시 (위치는 임의 배치, `js/data.js`의 `cctvs`에서 수정)
- **입력창**에 "flooding", "power line", "맨홀" 등 입력 → 해당 위험 지점으로 이동

## 자주 고칠 곳

| 하고 싶은 것 | 파일 |
| --- | --- |
| 위험 리포트 추가·수정, 위치 바꾸기 | `js/data.js`의 `hazards` (`anchor`에 모델 객체 이름 앞부분) |
| 구역 탭 이름·위치 | `js/data.js`의 `regions` |
| 건물·지면 색, 조명 밝기, 안개 | `js/theme.js` |
| UI 위치·크기 | `css/style.css` |
| 색·모서리 등 디자인 토큰 | `css/tokens.css` |

모델 객체 이름은 페이지를 연 뒤 브라우저 개발자 도구(F12) → Console의 `객체 이름별 개수` 로그에서 볼 수 있습니다.

## 모델을 바꿀 때

Rhino에서 수정 → glTF Binary(.glb)로 내보내기 → `models/anam-5ga.glb`에 덮어쓰기. 객체 이름(레이어 이름)이 같으면 라벨 위치도 그대로 따라갑니다.
