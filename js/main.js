import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { theme, classify, normName } from './theme.js';
import { user, hazards, regions, cctvs } from './data.js';
import { initUI, setActiveCard, setActiveRegion, showToast } from './ui.js';

const MODEL_URL = './models/anam-5ga.glb';
const mapEl = document.getElementById('map');

// ------------------------------------------------------------------
// 1. 렌더러 · 씬 · 카메라
// ------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0); // 배경은 CSS 하늘(.sky)이 보이도록 투명
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
mapEl.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = 'label-layer';
mapEl.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(theme.scene.cameraFov, 1, 0.5, 20000);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = theme.scene.cameraPolarMax;
controls.screenSpacePanning = false;

// 조명: 은은한 전체광 + 청록 하늘빛 + 그림자를 만드는 해
scene.add(new THREE.AmbientLight(0xffffff, theme.scene.ambientIntensity));
scene.add(new THREE.HemisphereLight(theme.color.mistTeal, theme.color.ground900, theme.scene.hemiIntensity));
const sun = new THREE.DirectionalLight(0xffffff, theme.scene.keyIntensity);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.6;
scene.add(sun, sun.target);

// ------------------------------------------------------------------
// 2. 크기 맞춤: 3D는 창 전체, UI는 Figma 프레임(1728×1117)을 비율 유지 확대/축소
// ------------------------------------------------------------------
const uiEl = document.getElementById('ui');
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  const s = Math.min(h / 1117, w / 1200);
  uiEl.style.transform = `scale(${s})`;
  uiEl.style.width = `${w / s}px`; // 오른쪽 정렬 요소(상태바·탭·카드 행)가 화면 오른쪽 끝에 붙도록
  uiEl.style.height = `${h / s}px`;
  uiEl.classList.toggle('is-narrow', w / s < 1560); // 탭이 헤드라인과 겹치지 않게
  drawStars();
}
window.addEventListener('resize', resize);

// ------------------------------------------------------------------
// 3. 모델 불러오기 + 디자인 시스템 재질 입히기
// ------------------------------------------------------------------
const buildingsByName = new Map(); // 이름 → [mesh, …]
const pickable = [];
let modelBox, modelSize, modelCenter;

showToast('Loading Anam-dong map…', '', 0);

new GLTFLoader().load(
  MODEL_URL,
  (gltf) => {
    const model = gltf.scene;
    applyTheme(model);
    scene.add(model);

    modelBox = new THREE.Box3();
    // 언덕(Natural 1·2)이 높아서 카메라 기준은 건물만으로 계산
    buildingsByName.forEach((meshes) => meshes.forEach((m) => modelBox.expandByObject(m)));
    modelCenter = modelBox.getCenter(new THREE.Vector3());
    modelSize = modelBox.getSize(new THREE.Vector3()).length();

    setupSun();
    setupFog();
    addHazardLabels();
    addCCTVs();

    controls.minDistance = modelSize * 0.05;
    controls.maxDistance = modelSize * 1.4;
    camera.near = modelSize / 2000;
    camera.far = modelSize * 10;
    camera.updateProjectionMatrix();

    // 시작 연출: 멀리서 동네 전체 시점으로 내려오기
    const start = viewFor(modelCenter, 1.1);
    camera.position.copy(start.position);
    controls.target.copy(start.target);
    flyToRegion('all', 2200);

    showToast(`Welcome back, ${user.name}.`, `${hazards.length} hazards reported in Anam-dong`, 3500);
  },
  (e) => {
    if (e.total) showToast('Loading Anam-dong map…', `${Math.round((e.loaded / e.total) * 100)}%`, 0);
  },
  (err) => {
    console.error(err);
    showToast('Could not load the 3D model.', 'index.html을 로컬 서버로 열었는지, models/anam-5ga.glb 경로가 맞는지 확인하세요.', 0);
  }
);

// 여러 조각으로 된 객체는 three.js가 'mesh_12_1' 같은 이름을 붙이므로, 부모(원래 레이어 이름)까지 올라가서 이름을 찾는다
function nameOf(o, root) {
  let n = o;
  while (n.parent && n.parent !== root && (/^mesh_\d+/.test(n.name) || n.name === '')) n = n.parent;
  return /^mesh_\d+/.test(n.name) ? '' : n.name;
}

function applyTheme(root) {
  const mats = {};
  const matFor = (kind) => (mats[kind] ||= theme.material(kind));
  const names = {};

  root.traverse((o) => {
    if (!o.isMesh) return;
    const name = nameOf(o, root);
    o.userData.label = name;
    names[name] = (names[name] || 0) + 1;
    const kind = classify(name);
    o.userData.kind = kind;
    o.material = matFor(kind);
    o.receiveShadow = true;
    o.castShadow = kind === 'building';

    // 같은 높이에 겹친 바닥면(z-fighting) 정리: 종류별로 조금씩 띄움
    o.position.y += theme.layerLift[kind] || 0;
    o.renderOrder = theme.layerOrder[kind] || 0;

    if (kind === 'building') {
      if (!buildingsByName.has(name)) buildingsByName.set(name, []);
      buildingsByName.get(name).push(o);
      pickable.push(o);
    }
  });
  console.log('객체 이름별 개수', names);
}

function setupSun() {
  const r = modelSize * 0.5;
  sun.position.copy(modelCenter).add(new THREE.Vector3(-0.45, 0.8, 0.35).multiplyScalar(modelSize));
  sun.target.position.copy(modelCenter);
  const cam = sun.shadow.camera;
  cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r;
  cam.near = 1; cam.far = modelSize * 2.5;
  cam.updateProjectionMatrix();
}

function setupFog() {
  scene.fog = new THREE.Fog(theme.color.ground800, modelSize * theme.scene.fogNear, modelSize * theme.scene.fogFar);
}

// ------------------------------------------------------------------
// 4. 위험 지점 라벨 (지도 위 마커 + 알약 라벨)
// ------------------------------------------------------------------
const labels = new Map(); // hazard id → { obj, el, target }

function findMeshes(prefix) {
  const out = [];
  const p = normName(prefix);
  scene.traverse((o) => { if (o.isMesh && normName(o.userData.label).startsWith(p)) out.push(o); });
  return out;
}

function addHazardLabels() {
  hazards.forEach((h) => {
    const meshes = findMeshes(h.anchor);
    if (!meshes.length) {
      console.warn(`[WeSee] '${h.anchor}'로 시작하는 객체를 모델에서 찾지 못했습니다. data.js의 anchor를 확인하세요.`);
      return;
    }
    const box = new THREE.Box3();
    meshes.forEach((m) => box.expandByObject(m));
    const target = box.getCenter(new THREE.Vector3());
    const top = new THREE.Vector3(target.x, box.max.y + 6, target.z);

    const el = document.createElement('div');
    el.className = 'map-label';
    el.innerHTML = `<img src="./assets/icons/${h.mapIcon}" alt=""><span class="pill">${h.mapLabel}</span>`;
    el.addEventListener('click', () => focusHazard(h.id));

    const obj = new CSS2DObject(el);
    obj.center.set(0.5, 1); // 라벨 아래쪽 가운데가 건물 꼭대기에 오도록
    obj.position.copy(top);
    scene.add(obj);
    labels.set(h.id, { obj, el, target, meshes, top });
  });
}

// 지도 위에 뜨는 위험 카드 (하단 카드나 지도 아이콘을 누르면 그 위치에 표시)
// CSS2DRenderer가 바깥 요소의 transform을 매 프레임 덮어쓰므로, 애니메이션은 안쪽 카드에만 건다
const floatWrap = document.createElement('div');
const floatEl = document.createElement('div');
floatEl.className = 'float-card';
floatWrap.appendChild(floatEl);
const floatObj = new CSS2DObject(floatWrap);
floatObj.center.set(0.5, 1);
floatObj.visible = false;
scene.add(floatObj);
floatEl.addEventListener('pointerdown', (e) => e.stopPropagation());

function showFloatCard(h, at) {
  floatEl.innerHTML = `
    <button class="float-close" aria-label="닫기">×</button>
    <p class="float-kicker">Hazard Reported</p>
    <h3>${h.title}</h3>
    <p class="place">${h.place}</p>
    <span class="metric"><b>+ ${h.people}</b><span>People Detected Risk</span></span>
    <span class="badge badge--${h.level}" aria-label="${h.reports} reports">${h.reports}</span>`;
  floatEl.querySelector('.float-close').addEventListener('click', hideFloatCard);
  floatObj.position.copy(at);
  floatObj.visible = true;
  floatEl.classList.remove('is-in');
  requestAnimationFrame(() => floatEl.classList.add('is-in'));
}
function hideFloatCard() {
  floatObj.visible = false;
  labels.forEach((v) => v.el.classList.remove('is-active'));
  setActiveCard(null);
  highlight([]);
}
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideFloatCard(); });

// CCTV 마커 (사이드바 CCTV map으로 켜고 끔)
const cctvObjs = [];
function addCCTVs() {
  cctvs.forEach((c) => {
    const meshes = findMeshes(c.anchor);
    if (!meshes.length) { console.warn(`[WeSee] CCTV 기준 '${c.anchor}'을(를) 찾지 못했습니다.`); return; }
    const box = new THREE.Box3();
    meshes.forEach((m) => box.expandByObject(m));
    const center = box.getCenter(new THREE.Vector3());
    const el = document.createElement('button');
    el.className = 'cctv-marker';
    el.innerHTML = `<img src="./assets/icons/nav-cctv.png" alt=""><span class="cctv-tip">${c.id} · Live</span>`;
    el.setAttribute('aria-label', c.id);
    el.addEventListener('click', () => {
      cctvObjs.forEach((o) => o.element.classList.toggle('is-active', o.element === el));
      showToast(`${c.id} · Live`, `Near ${c.anchor.split(' ')[0]} — camera feed coming soon in this prototype.`, 3000);
    });
    const obj = new CSS2DObject(el);
    obj.center.set(0.5, 0.5);
    obj.position.set(center.x + c.offset[0], modelBox.min.y + 14, center.z + c.offset[1]);
    obj.visible = false;
    scene.add(obj);
    cctvObjs.push(obj);
  });
}
function setCCTVVisible(on) {
  cctvObjs.forEach((o) => { o.visible = on; o.element.classList.remove('is-active'); });
  if (on) { hideFloatCard(); flyToRegion('all'); }
}

// ------------------------------------------------------------------
// 5. 카메라 이동 · 하이라이트
// ------------------------------------------------------------------
const VIEW_DIR = new THREE.Vector3(0.45, 0.72, -0.95).normalize(); // Figma 시안처럼 비스듬한 조감 시점

function viewFor(target, distanceScale) {
  return {
    target: target.clone(),
    position: target.clone().add(VIEW_DIR.clone().multiplyScalar(modelSize * distanceScale)),
  };
}

let flight = null;
function flyTo({ position, target }, duration = 1200) {
  flight = {
    fromPos: camera.position.clone(), toPos: position,
    fromTarget: controls.target.clone(), toTarget: target,
    start: performance.now(), duration,
  };
}
function updateFlight(now) {
  if (!flight) return;
  const t = Math.min(1, (now - flight.start) / flight.duration);
  const k = 1 - Math.pow(1 - t, 3); // ease-out
  camera.position.lerpVectors(flight.fromPos, flight.toPos, k);
  controls.target.lerpVectors(flight.fromTarget, flight.toTarget, k);
  if (t === 1) flight = null;
}
controls.addEventListener('start', () => { flight = null; }); // 사용자가 끌면 이동 취소

function flyToRegion(id, duration) {
  const r = regions.find((x) => x.id === id) || regions[0];
  const center = r.center ? new THREE.Vector3(...r.center) : modelCenter;
  flyTo(viewFor(center, r.distance), duration);
  setActiveRegion(r.id);
}

let highlighted = [];
function highlight(meshes) {
  highlighted.forEach((m) => { m.material = m.userData.baseMaterial; });
  highlighted = meshes || [];
  highlighted.forEach((m) => {
    m.userData.baseMaterial ||= m.material;
    m.material = theme.highlightMaterial;
  });
}

function focusHazard(id) {
  const h = hazards.find((x) => x.id === id);
  const l = labels.get(id);
  labels.forEach((v, k) => v.el.classList.toggle('is-active', k === id));
  setActiveCard(id);
  setActiveRegion(null); // 특정 지점을 볼 때는 구역 탭 선택 해제
  if (!l) return;
  highlight(l.meshes.filter((m) => m.userData.kind === 'building'));
  // 지점이 화면 중앙보다 아래에 오도록 카메라가 보는 점을 지점 뒤쪽으로 옮김 → 위에 뜨는 카드가 헤드라인과 겹치지 않음
  const away = new THREE.Vector3(-VIEW_DIR.x, 0, -VIEW_DIR.z).normalize().multiplyScalar(modelSize * 0.055);
  const view = viewFor(l.target.clone().add(away), 0.2);
  flyTo(view);
  showFloatCard(h, l.top);
}

// 건물 클릭: 이름 표시 + 하이라이트
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tag = document.createElement('div');
tag.className = 'building-tag';
const tagObj = new CSS2DObject(tag);
tagObj.center.set(0.5, 1);
tagObj.visible = false;
scene.add(tagObj);

let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return; // 드래그는 무시
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickable, false)[0];
  if (!hit) { hideFloatCard(); tagObj.visible = false; return; }
  const name = hit.object.userData.label;
  highlight(buildingsByName.get(name));
  const box = new THREE.Box3();
  buildingsByName.get(name).forEach((m) => box.expandByObject(m));
  tagObj.position.set((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
  tag.textContent = name.replace(/_/g, ' ');
  tagObj.visible = true;
});

// ------------------------------------------------------------------
// 6. 배경 별 (Figma 배경의 미세한 점)
// ------------------------------------------------------------------
const starsCanvas = document.getElementById('stars');
function drawStars() {
  const dpr = Math.min(window.devicePixelRatio, 2);
  const w = window.innerWidth, h = window.innerHeight;
  starsCanvas.width = w * dpr; starsCanvas.height = h * dpr;
  const ctx = starsCanvas.getContext('2d');
  ctx.scale(dpr, dpr);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const count = Math.round((w * h) / 5200);
  for (let i = 0; i < count; i++) {
    const x = rand() * w, y = Math.pow(rand(), 1.6) * h * 0.7;
    ctx.fillStyle = `rgba(255,255,255,${0.15 + rand() * 0.45})`;
    ctx.fillRect(x, y, rand() < 0.9 ? 1 : 1.6, rand() < 0.9 ? 1 : 1.6);
  }
}

// ------------------------------------------------------------------
// 7. UI 연결 · 렌더 루프
// ------------------------------------------------------------------
initUI({
  onCard: focusHazard,
  onRegion: (id) => { hideFloatCard(); flyToRegion(id); },
  onToggleCCTV: setCCTVVisible,
  onToggleLabels: (visible) => mapEl.classList.toggle('map-labels-hidden', !visible),
  onAsk: (q) => {
    const text = q.toLowerCase();
    const hit = hazards.find((h) => h.keywords.some((k) => text.includes(k)));
    if (hit) { focusHazard(hit.id); return; }
    const top = [...hazards].sort((a, b) => b.people - a.people)[0];
    showToast(`${hazards.length} hazards reported in Anam-dong.`,
      `Most people detected risk at ${top.title} — ${top.place}. Try “flooding” or “power line”.`, 6000);
  },
});

resize();
renderer.setAnimationLoop((now) => {
  updateFlight(now);
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});
